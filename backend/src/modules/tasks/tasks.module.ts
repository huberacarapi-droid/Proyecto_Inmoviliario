import { Injectable, Logger, Module } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Between, LessThan, Repository } from 'typeorm';
import { NotificationType, PaymentStatus, PropertyStatus } from '../../common/enums';
import { addDays } from '../../common/utils';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotificationsService } from '../notifications/notifications.service';
import { Payment } from '../payments/payment.entity';
import { Property } from '../properties/property.entity';

/** Tareas programadas: caducidad automática de publicaciones y limpieza de cobros. */
@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(Property) private readonly properties: Repository<Property>,
    @InjectRepository(Payment) private readonly payments: Repository<Payment>,
    private readonly notifications: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_30_MINUTES)
  async expirePublications() {
    const now = new Date();
    const expired = await this.properties.find({
      where: { status: PropertyStatus.ACTIVE, expiresAt: LessThan(now) },
    });
    for (const p of expired) {
      p.status = PropertyStatus.EXPIRED;
      await this.properties.save(p);
      await this.notifications.notify(p.ownerId, {
        type: NotificationType.PUBLICATION,
        title: 'Tu publicación venció',
        body: `«${p.title}» ya no es visible. Renuévala para seguir recibiendo interesados.`,
        link: `/owner/inmuebles/${p.id}/publicar`,
      });
    }
    if (expired.length) this.logger.log(`${expired.length} publicaciones vencidas`);
  }

  @Cron(CronExpression.EVERY_HOUR)
  async remindExpiring() {
    const now = new Date();
    const soon = await this.properties.find({
      where: {
        status: PropertyStatus.ACTIVE,
        expiryNotified: false,
        expiresAt: Between(now, addDays(now, 3)),
      },
    });
    for (const p of soon) {
      p.expiryNotified = true;
      await this.properties.save(p);
      await this.notifications.notify(p.ownerId, {
        type: NotificationType.PUBLICATION,
        title: 'Tu publicación vence pronto',
        body: `«${p.title}» vence el ${p.expiresAt.toLocaleDateString('es-BO')}. Renueva para no perder visibilidad.`,
        link: `/owner/inmuebles/${p.id}/publicar`,
      });
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async cancelStalePayments() {
    const res = await this.payments.update(
      { status: PaymentStatus.PENDING, expiresAt: LessThan(new Date()) },
      { status: PaymentStatus.CANCELLED },
    );
    if (res.affected) this.logger.log(`${res.affected} cobros QR expirados cancelados`);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Property, Payment]), NotificationsModule],
  providers: [TasksService],
})
export class TasksModule {}
