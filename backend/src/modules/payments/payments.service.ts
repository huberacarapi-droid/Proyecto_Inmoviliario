import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { AuthUser } from '../../common/decorators';
import {
  MediaType,
  NotificationType,
  PaymentConcept,
  PaymentStatus,
  PropertyStatus,
  Role,
} from '../../common/enums';
import { addDays, paginate, shortCode } from '../../common/utils';
import { AlertsService } from '../alerts/alerts.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PropertiesService } from '../properties/properties.service';
import { UsersService } from '../users/users.service';
import { Payment } from './payment.entity';
import {
  AdminPaymentsQueryDto,
  ConfirmPaymentDto,
  CreatePublicationPaymentDto,
  ReviewPaymentDto,
} from './payments.dto';
import { AD_FREE_PASS, PLANS } from './plans';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment) private readonly repo: Repository<Payment>,
    private readonly properties: PropertiesService,
    private readonly users: UsersService,
    private readonly alerts: AlertsService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  private buildQr(reference: string, amount: number, concept: string) {
    const merchant = this.config.get<string>('payments.merchantName');
    const account = this.config.get<string>('payments.account');
    // Payload genérico listo para reemplazar por el estándar QR interoperable del banco elegido.
    return [
      'INMOMIND-QR/1',
      `COMERCIO:${merchant}`,
      `CUENTA:${account}`,
      `REF:${reference}`,
      `MONTO:${amount.toFixed(2)}`,
      'MONEDA:BOB',
      `GLOSA:${concept}`,
    ].join('|');
  }

  private async newReference() {
    for (let i = 0; i < 5; i++) {
      const ref = shortCode('IM', 7);
      if ((await this.repo.count({ where: { reference: ref } })) === 0) return ref;
    }
    return shortCode('IM', 10);
  }

  async createPublication(user: AuthUser, dto: CreatePublicationPaymentDto) {
    const p = await this.properties.findRaw(dto.propertyId);
    if (p.ownerId !== user.id) throw new ForbiddenException('No eres propietario de este inmueble');
    if (p.status === PropertyStatus.BLOCKED) throw new BadRequestException('El inmueble está bloqueado por moderación');
    if (p.status === PropertyStatus.RENTED) throw new BadRequestException('El inmueble está marcado como ocupado');

    if (this.config.get<boolean>('payments.requireVerification')) {
      const owner = await this.users.findById(user.id);
      if (!owner.isVerified) {
        throw new BadRequestException(
          'Debes completar la verificación de identidad («Propietario Verificado») antes de publicar.',
        );
      }
    }
    if (!p.coverUrl) throw new BadRequestException('Agrega al menos una foto antes de publicar');

    const plan = PLANS[dto.plan];
    const media = p.media ?? [];
    const panoramas = media.filter((m) => m.type === MediaType.PANORAMA).length;
    if (panoramas > plan.maxPanoramas) {
      throw new BadRequestException(`El plan ${plan.name} no admite ${panoramas} fotos 360°. Elige un plan superior.`);
    }

    // Cancela cobros pendientes previos del mismo inmueble
    await this.repo.update(
      { propertyId: p.id, status: In([PaymentStatus.PENDING, PaymentStatus.IN_REVIEW]) },
      { status: PaymentStatus.CANCELLED },
    );

    const concept = p.publishedAt ? PaymentConcept.RENEWAL : PaymentConcept.PUBLICATION;
    const reference = await this.newReference();
    const payment = await this.repo.save(
      this.repo.create({
        reference,
        userId: user.id,
        propertyId: p.id,
        concept,
        plan: dto.plan,
        amount: plan.price,
        currency: 'BOB',
        status: PaymentStatus.PENDING,
        qrPayload: this.buildQr(reference, plan.price, `${plan.name} - ${p.title.slice(0, 40)}`),
        expiresAt: addDays(new Date(), 1),
      }),
    );
    if (p.status !== PropertyStatus.ACTIVE && p.status !== PropertyStatus.PAUSED) {
      await this.properties.markPendingPayment(p.id, dto.plan);
    }
    return this.withMeta(payment);
  }

  async createAdFreePass(user: AuthUser) {
    const reference = await this.newReference();
    const payment = await this.repo.save(
      this.repo.create({
        reference,
        userId: user.id,
        concept: PaymentConcept.AD_FREE_PASS,
        amount: AD_FREE_PASS.price,
        currency: 'BOB',
        status: PaymentStatus.PENDING,
        qrPayload: this.buildQr(reference, AD_FREE_PASS.price, `${AD_FREE_PASS.name} ${AD_FREE_PASS.days} días`),
        expiresAt: addDays(new Date(), 1),
      }),
    );
    return this.withMeta(payment);
  }

  private withMeta(p: Payment) {
    return {
      ...p,
      planInfo: p.plan ? PLANS[p.plan] : null,
      autoApprove: this.config.get<boolean>('payments.autoApprove'),
      merchant: this.config.get<string>('payments.merchantName'),
    };
  }

  async confirm(user: AuthUser, id: string, dto: ConfirmPaymentDto) {
    const p = await this.repo.findOne({ where: { id } });
    if (!p || p.userId !== user.id) throw new NotFoundException('Pago no encontrado');
    if (p.status !== PaymentStatus.PENDING) throw new BadRequestException('Este pago ya fue procesado');
    if (p.expiresAt < new Date()) {
      p.status = PaymentStatus.CANCELLED;
      await this.repo.save(p);
      throw new BadRequestException('El código QR expiró. Genera uno nuevo.');
    }
    p.receiptKey = dto.receiptKey ?? p.receiptKey;
    p.status = PaymentStatus.IN_REVIEW;
    await this.repo.save(p);

    if (this.config.get<boolean>('payments.autoApprove')) {
      return this.approve(p.id, null, { notes: 'Aprobado automáticamente (modo sandbox)' });
    }
    await this.notifications.notifyAdmins({
      type: NotificationType.PAYMENT,
      title: `Pago por revisar ${p.reference}`,
      body: `Bs ${p.amount} · ${p.concept}`,
      link: '/admin/pagos',
    });
    return this.withMeta(p);
  }

  async approve(id: string, adminId: string | null, dto: ReviewPaymentDto) {
    const p = await this.repo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Pago no encontrado');
    if (![PaymentStatus.PENDING, PaymentStatus.IN_REVIEW].includes(p.status)) {
      throw new BadRequestException('El pago ya fue procesado');
    }
    p.status = PaymentStatus.PAID;
    p.paidAt = new Date();
    p.reviewedById = adminId;
    p.reviewNotes = dto.notes ?? null;
    await this.repo.save(p);

    if (p.concept === PaymentConcept.AD_FREE_PASS) {
      const until = await this.users.extendAdFree(p.userId, AD_FREE_PASS.days);
      await this.notifications.notify(p.userId, {
        type: NotificationType.PAYMENT,
        title: '¡Pase sin anuncios activado!',
        body: `Disfruta detalles y contactos sin anuncios hasta el ${until.toLocaleDateString('es-BO')}.`,
        link: '/app',
      });
    } else if (p.propertyId && p.plan) {
      const prop = await this.properties.activate(p.propertyId, p.plan);
      await this.notifications.notify(p.userId, {
        type: NotificationType.PUBLICATION,
        title: 'Tu inmueble ya está publicado 🎉',
        body: `«${prop.title}» estará visible hasta el ${prop.expiresAt.toLocaleDateString('es-BO')}.`,
        link: `/owner/inmuebles`,
      });
      try {
        await this.alerts.matchProperty(prop);
      } catch (e) {
        this.logger.warn(`Error al enviar alertas: ${(e as Error).message}`);
      }
    }
    return this.withMeta(p);
  }

  async reject(id: string, adminId: string, dto: ReviewPaymentDto) {
    const p = await this.repo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Pago no encontrado');
    if (![PaymentStatus.PENDING, PaymentStatus.IN_REVIEW].includes(p.status)) {
      throw new BadRequestException('El pago ya fue procesado');
    }
    p.status = PaymentStatus.REJECTED;
    p.reviewedById = adminId;
    p.reviewNotes = dto.notes ?? 'Comprobante no válido';
    await this.repo.save(p);
    await this.notifications.notify(p.userId, {
      type: NotificationType.PAYMENT,
      title: `Pago ${p.reference} rechazado`,
      body: p.reviewNotes,
      link: '/owner/pagos',
    });
    return this.withMeta(p);
  }

  async mine(user: AuthUser) {
    const items = await this.repo.find({
      where: { userId: user.id },
      relations: { property: true },
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return items.map((p) => ({
      ...this.withMeta(p),
      property: p.property ? { id: p.property.id, title: p.property.title } : null,
    }));
  }

  async findOne(user: AuthUser, id: string) {
    const p = await this.repo.findOne({ where: { id }, relations: { property: true } });
    if (!p || (p.userId !== user.id && user.role !== Role.ADMIN)) throw new NotFoundException('Pago no encontrado');
    return {
      ...this.withMeta(p),
      property: p.property ? { id: p.property.id, title: p.property.title } : null,
    };
  }

  async adminList(q: AdminPaymentsQueryDto) {
    const { page = 1, limit = 12 } = q;
    const qb = this.repo
      .createQueryBuilder('pay')
      .leftJoin('pay.user', 'u')
      .addSelect(['u.id', 'u.fullName', 'u.email'])
      .leftJoin('pay.property', 'p')
      .addSelect(['p.id', 'p.title'])
      .orderBy('pay.createdAt', 'DESC');
    if (q.status) qb.andWhere('pay.status = :s', { s: q.status });
    if (q.q) qb.andWhere('(pay.reference ILIKE :q OR u.fullName ILIKE :q OR u.email ILIKE :q)', { q: `%${q.q}%` });
    const [items, total] = await qb.offset((page - 1) * limit).limit(limit).getManyAndCount();
    return paginate(items, total, page, limit);
  }
}
