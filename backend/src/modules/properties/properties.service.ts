import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuthUser } from '../../common/decorators';
import {
  MediaType,
  NotificationType,
  PropertyStatus,
  PublicationPlan,
  Role,
  UnlockMethod,
} from '../../common/enums';
import { ZONE_GROUPS } from '../../common/zones';
import { SQL_DISTANCE_KM, addDays, haversineM, paginate } from '../../common/utils';
import { NotificationsService } from '../notifications/notifications.service';
import { PLANS } from '../payments/plans';
import { PlacesService } from '../places/places.service';
import { User } from '../users/user.entity';
import { ContactUnlock } from './contact-unlock.entity';
import { PriceService } from './price.service';
import {
  AdminChangeStatusDto,
  AdminPropertiesQueryDto,
  ChangeStatusDto,
  CreatePropertyDto,
  MediaItemDto,
  SearchPropertiesDto,
  UnlockDto,
  UpdatePropertyDto,
} from './properties.dto';
import { PropertyMedia } from './property-media.entity';
import { Property } from './property.entity';

const SPONSORS = [
  { brand: 'Mudanzas Illimani Express', text: 'Tu mudanza segura en La Paz y El Alto. ¡Cotiza gratis!', color: '#E86A17' },
  { brand: 'FibraNet Andina', text: 'Internet de fibra óptica instalado el mismo día de tu mudanza.', color: '#1598B5' },
  { brand: 'Muebles Altiplano', text: 'Amobla tu nuevo hogar con 20% de descuento usando InmoMind.', color: '#0D2240' },
  { brand: 'Seguros Hogar Andino', text: 'Protege tu alquiler o anticrético desde Bs 39 al mes.', color: '#16A34A' },
];

@Injectable()
export class PropertiesService {
  constructor(
    @InjectRepository(Property) private readonly repo: Repository<Property>,
    @InjectRepository(PropertyMedia) private readonly mediaRepo: Repository<PropertyMedia>,
    @InjectRepository(ContactUnlock) private readonly unlocks: Repository<ContactUnlock>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectDataSource() private readonly ds: DataSource,
    private readonly places: PlacesService,
    private readonly prices: PriceService,
    private readonly notifications: NotificationsService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ───────────────────────────── Serialización ─────────────────────────────

  toCard(p: Property, origin?: { lat: number; lng: number }) {
    const categories = Array.from(new Set((p.nearbyBenefits ?? []).map((b) => b.category)));
    return {
      id: p.id,
      title: p.title,
      modality: p.modality,
      propertyType: p.propertyType,
      price: p.price,
      currency: p.currency,
      city: p.city,
      zone: p.zone,
      latitude: p.latitude,
      longitude: p.longitude,
      bedrooms: p.bedrooms,
      bathrooms: p.bathrooms,
      areaM2: p.areaM2,
      petsAllowed: p.petsAllowed,
      hasGarage: p.hasGarage,
      furnished: p.furnished,
      plan: p.plan,
      status: p.status,
      coverUrl: p.coverUrl,
      publishedAt: p.publishedAt,
      expiresAt: p.expiresAt,
      viewsCount: p.viewsCount,
      unlocksCount: p.unlocksCount,
      benefitCategories: categories,
      owner: p.owner
        ? { id: p.owner.id, fullName: p.owner.fullName, isVerified: p.owner.isVerified }
        : undefined,
      distanceKm: origin
        ? Math.round(haversineM(origin.lat, origin.lng, p.latitude, p.longitude) / 100) / 10
        : undefined,
    };
  }

  private toDetail(p: Property, unlocked: boolean, isOwner: boolean) {
    const media = (p.media ?? []).sort((a, b) => a.sortOrder - b.sortOrder);
    const byType = (t: MediaType) => media.filter((m) => m.type === t);
    const panoramas = byType(MediaType.PANORAMA);
    const floorPlans = byType(MediaType.FLOOR_PLAN);
    const models = byType(MediaType.MODEL_3D);
    const planInfo = PLANS[p.plan];
    return {
      ...this.toCard(p),
      description: p.description,
      amenities: p.amenities,
      servicesIncluded: p.servicesIncluded,
      floor: p.floor,
      nearbyBenefits: p.nearbyBenefits ?? [],
      photos: byType(MediaType.PHOTO),
      unlocked,
      isOwner,
      address: unlocked ? p.address : `${p.zone}, ${p.city}`,
      contact: unlocked && p.owner
        ? { fullName: p.owner.fullName, phone: p.owner.phone, email: p.owner.email }
        : null,
      immersive: {
        hasPanoramas: panoramas.length > 0,
        hasFloorPlan: planInfo.floorPlan,
        hasModel3d: planInfo.model3d,
        panoramas: unlocked ? panoramas : [],
        floorPlans: unlocked ? floorPlans : [],
        models: unlocked ? models : [],
      },
      ...(isOwner ? { media, aiSuggestedPrice: p.aiSuggestedPrice, createdAt: p.createdAt } : {}),
    };
  }

  // ───────────────────────────── Búsqueda pública ─────────────────────────────

  async search(dto: SearchPropertiesDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 12;
    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoin('p.owner', 'o')
      .addSelect(['o.id', 'o.fullName', 'o.isVerified'])
      .where('p.status = :status', { status: PropertyStatus.ACTIVE });

    if (dto.modality) qb.andWhere('p.modality = :modality', { modality: dto.modality });
    if (dto.propertyType) qb.andWhere('p.propertyType = :pt', { pt: dto.propertyType });
    if (dto.city) qb.andWhere('p.city = :city', { city: dto.city });
    if (dto.zone && ZONE_GROUPS[dto.zone]) qb.andWhere('p.zone IN (:...zoneGroup)', { zoneGroup: ZONE_GROUPS[dto.zone] });
    else if (dto.zone) qb.andWhere('p.zone ILIKE :zone', { zone: `%${dto.zone}%` });
    if (dto.currency) qb.andWhere('p.currency = :cur', { cur: dto.currency });
    if (dto.minPrice !== undefined) qb.andWhere('p.price >= :minP', { minP: dto.minPrice });
    if (dto.maxPrice !== undefined) qb.andWhere('p.price <= :maxP', { maxP: dto.maxPrice });
    if (dto.bedrooms) qb.andWhere('p.bedrooms >= :bed', { bed: dto.bedrooms });
    if (dto.petsAllowed) qb.andWhere('p.petsAllowed = true');
    if (dto.hasGarage) qb.andWhere('p.hasGarage = true');
    if (dto.furnished) qb.andWhere('p.furnished = true');
    if (dto.verifiedOnly) qb.andWhere('o.isVerified = true');
    if (dto.nearCategory) {
      qb.andWhere(`p."nearbyBenefits" @> CAST(:nc AS jsonb)`, {
        nc: JSON.stringify([{ category: dto.nearCategory }]),
      });
    }
    if (dto.q) {
      qb.andWhere('(p.title ILIKE :q OR p.zone ILIKE :q OR p.description ILIKE :q)', {
        q: `%${dto.q}%`,
      });
    }
    if (dto.bounds) {
      const [s, w, n, e] = dto.bounds.split(',').map(Number);
      if ([s, w, n, e].every((v) => Number.isFinite(v))) {
        qb.andWhere('p.latitude BETWEEN :s AND :n AND p.longitude BETWEEN :w AND :e', { s, n, w, e });
      }
    }

    const hasOrigin = dto.lat !== undefined && dto.lng !== undefined;
    if (hasOrigin) {
      qb.setParameters({ lat: dto.lat, lng: dto.lng });
      if (dto.radiusKm) qb.andWhere(`${SQL_DISTANCE_KM('p')} <= :radius`, { radius: dto.radiusKm });
    }

    switch (dto.sort) {
      case 'price_asc':
        qb.orderBy('p.price', 'ASC');
        break;
      case 'price_desc':
        qb.orderBy('p.price', 'DESC');
        break;
      case 'distance':
        if (hasOrigin) qb.orderBy(SQL_DISTANCE_KM('p'), 'ASC');
        else qb.orderBy('p.publishedAt', 'DESC', 'NULLS LAST');
        break;
      case 'recent':
        qb.orderBy('p.publishedAt', 'DESC', 'NULLS LAST');
        break;
      default:
        qb.orderBy(`CASE p.plan WHEN 'MODEL3D' THEN 0 WHEN 'TOUR360' THEN 1 ELSE 2 END`, 'ASC').addOrderBy(
          'p.publishedAt',
          'DESC',
          'NULLS LAST',
        );
    }

    const [items, total] = await qb
      .offset((page - 1) * limit)
      .limit(limit)
      .getManyAndCount();
    const origin = hasOrigin ? { lat: dto.lat, lng: dto.lng } : undefined;
    return paginate(
      items.map((p) => this.toCard(p, origin)),
      total,
      page,
      limit,
    );
  }

  /** Inmuebles para el mapa (sin paginación, campos ligeros). */
  async mapPins(dto: SearchPropertiesDto) {
    const res = await this.search({ ...dto, page: 1, limit: 100 });
    return res.items.map((i) => ({
      id: i.id,
      latitude: i.latitude,
      longitude: i.longitude,
      price: i.price,
      currency: i.currency,
      modality: i.modality,
      title: i.title,
      coverUrl: i.coverUrl,
      plan: i.plan,
      verified: i.owner?.isVerified ?? false,
    }));
  }

  async featured() {
    return (await this.search({ sort: 'featured', limit: 8, page: 1 })).items;
  }

  // ───────────────────────────── Detalle y desbloqueo ─────────────────────────────

  private async loadFull(id: string) {
    const p = await this.repo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.media', 'm')
      .leftJoin('p.owner', 'o')
      .addSelect(['o.id', 'o.fullName', 'o.isVerified', 'o.phone', 'o.email'])
      .where('p.id = :id', { id })
      .getOne();
    if (!p) throw new NotFoundException('Inmueble no encontrado');
    return p;
  }

  private async isUnlocked(p: Property, user: AuthUser | null): Promise<boolean> {
    if (!user) return false;
    if (user.role === Role.ADMIN || p.ownerId === user.id) return true;
    const u = await this.users.findOne({ where: { id: user.id }, select: { id: true, adFreeUntil: true } });
    if (u?.adFreeUntil && new Date(u.adFreeUntil) > new Date()) return true;
    return (await this.unlocks.count({ where: { userId: user.id, propertyId: p.id } })) > 0;
  }

  async findOneForViewer(id: string, user: AuthUser | null, countView = true) {
    const p = await this.loadFull(id);
    const isOwner = !!user && (p.ownerId === user.id || user.role === Role.ADMIN);
    if (p.status !== PropertyStatus.ACTIVE && !isOwner) {
      throw new NotFoundException('Este inmueble ya no está disponible');
    }
    if (countView && !isOwner) {
      await this.repo.increment({ id }, 'viewsCount', 1);
      p.viewsCount += 1;
    }
    return this.toDetail(p, await this.isUnlocked(p, user), isOwner);
  }

  createAdSession(user: AuthUser, propertyId: string) {
    const minSeconds = this.config.get<number>('ads.minSeconds');
    const adToken = this.jwt.sign(
      { sub: user.id, pid: propertyId, typ: 'ad' },
      { expiresIn: '15m' },
    );
    return { adToken, minSeconds, sponsor: SPONSORS[Math.floor(Math.random() * SPONSORS.length)] };
  }

  async unlock(id: string, user: AuthUser, dto: UnlockDto) {
    const p = await this.loadFull(id);
    if (p.status !== PropertyStatus.ACTIVE) throw new NotFoundException('Inmueble no disponible');

    if (!(await this.isUnlocked(p, user))) {
      if (!dto.adToken) throw new BadRequestException('Debes ver el anuncio para desbloquear el contacto');
      let payload: any;
      try {
        payload = this.jwt.verify(dto.adToken);
      } catch {
        throw new BadRequestException('El anuncio expiró, vuelve a intentarlo');
      }
      if (payload.typ !== 'ad' || payload.sub !== user.id || payload.pid !== id) {
        throw new BadRequestException('Token de anuncio inválido');
      }
      const elapsed = Date.now() / 1000 - payload.iat;
      if (elapsed < this.config.get<number>('ads.minSeconds')) {
        throw new BadRequestException('Mira el anuncio completo para continuar');
      }
      await this.unlocks
        .createQueryBuilder()
        .insert()
        .values({ userId: user.id, propertyId: id, method: UnlockMethod.AD })
        .orIgnore()
        .execute();
      await this.repo.increment({ id }, 'unlocksCount', 1);
    } else if (p.ownerId !== user.id && user.role !== Role.ADMIN) {
      const res = await this.unlocks
        .createQueryBuilder()
        .insert()
        .values({ userId: user.id, propertyId: id, method: UnlockMethod.PASS })
        .orIgnore()
        .execute();
      if (res.identifiers?.length && res.raw?.length) await this.repo.increment({ id }, 'unlocksCount', 1);
    }
    return this.findOneForViewer(id, user, false);
  }

  // ───────────────────────────── Propietario ─────────────────────────────

  private async ownedOrFail(id: string, user: AuthUser) {
    const p = await this.repo.findOne({ where: { id }, relations: { media: true } });
    if (!p) throw new NotFoundException('Inmueble no encontrado');
    if (p.ownerId !== user.id && user.role !== Role.ADMIN) {
      throw new ForbiddenException('No eres propietario de este inmueble');
    }
    return p;
  }

  private validateMedia(plan: PublicationPlan, media: MediaItemDto[] = []) {
    const info = PLANS[plan];
    const count = (t: MediaType) => media.filter((m) => m.type === t).length;
    if (count(MediaType.PHOTO) > info.maxPhotos) {
      throw new BadRequestException(`El plan ${info.name} permite hasta ${info.maxPhotos} fotos`);
    }
    if (count(MediaType.PANORAMA) > info.maxPanoramas) {
      throw new BadRequestException(
        info.maxPanoramas === 0
          ? `El plan ${info.name} no incluye fotos 360°. Elige «Recorrido 360° + Plano» o superior.`
          : `El plan ${info.name} permite hasta ${info.maxPanoramas} fotos 360°`,
      );
    }
    if (count(MediaType.FLOOR_PLAN) && !info.floorPlan) {
      throw new BadRequestException(`El plan ${info.name} no incluye plano del sitio`);
    }
    if (count(MediaType.MODEL_3D) && !info.model3d) {
      throw new BadRequestException(`El modelo 3D requiere el plan «Modelo 3D Premium»`);
    }
  }

  private buildMedia(items: MediaItemDto[]) {
    return items.map((m, i) =>
      this.mediaRepo.create({ type: m.type, url: m.url, caption: m.caption, sortOrder: i }),
    );
  }

  async mine(user: AuthUser) {
    const items = await this.repo.find({
      where: { ownerId: user.id },
      order: { updatedAt: 'DESC' },
    });
    return items.map((p) => this.toCard(p));
  }

  async getForEdit(id: string, user: AuthUser) {
    await this.ownedOrFail(id, user);
    return this.findOneForViewer(id, user, false);
  }

  async create(user: AuthUser, dto: CreatePropertyDto) {
    const plan = dto.plan ?? PublicationPlan.SIMPLE;
    this.validateMedia(plan, dto.media);
    const { media = [], ...data } = dto;
    const p = this.repo.create({
      ...data,
      plan,
      ownerId: user.id,
      status: PropertyStatus.DRAFT,
      amenities: dto.amenities ?? [],
      media: this.buildMedia(media),
      coverUrl: media.find((m) => m.type === MediaType.PHOTO)?.url ?? null,
    });
    p.nearbyBenefits = await this.places.computeBenefits(p.latitude, p.longitude);
    p.aiSuggestedPrice = (
      await this.prices.suggest({
        zone: p.zone,
        modality: p.modality,
        propertyType: p.propertyType,
        bedrooms: p.bedrooms,
        areaM2: p.areaM2,
        hasGarage: p.hasGarage,
        furnished: p.furnished,
        currency: p.currency,
      })
    ).suggested;
    const saved = await this.repo.save(p);
    return this.getForEdit(saved.id, user);
  }

  async update(id: string, user: AuthUser, dto: UpdatePropertyDto) {
    const p = await this.ownedOrFail(id, user);
    const plan = dto.plan ?? p.plan;
    const { media, ...data } = dto;
    const locationChanged =
      (data.latitude !== undefined && data.latitude !== p.latitude) ||
      (data.longitude !== undefined && data.longitude !== p.longitude);

    // Un inmueble activo no puede cambiar de plan sin pagar la diferencia
    if (dto.plan && dto.plan !== p.plan && p.status === PropertyStatus.ACTIVE) {
      throw new BadRequestException('Para cambiar de plan en un inmueble activo realiza una renovación');
    }

    Object.assign(p, data, { plan });

    if (media) {
      this.validateMedia(plan, media);
      await this.mediaRepo.delete({ propertyId: id });
      p.media = this.buildMedia(media);
      p.coverUrl = media.find((m) => m.type === MediaType.PHOTO)?.url ?? null;
    } else {
      this.validateMedia(plan, p.media as any);
    }
    if (locationChanged) {
      p.nearbyBenefits = await this.places.computeBenefits(p.latitude, p.longitude);
    }
    p.aiSuggestedPrice = (
      await this.prices.suggest({
        zone: p.zone,
        modality: p.modality,
        propertyType: p.propertyType,
        bedrooms: p.bedrooms,
        areaM2: p.areaM2,
        hasGarage: p.hasGarage,
        furnished: p.furnished,
        currency: p.currency,
      })
    ).suggested;
    await this.repo.save(p);
    return this.getForEdit(id, user);
  }

  async changeStatus(id: string, user: AuthUser, dto: ChangeStatusDto) {
    const p = await this.ownedOrFail(id, user);
    const now = new Date();
    if (dto.status === PropertyStatus.ACTIVE) {
      if (p.status !== PropertyStatus.PAUSED) throw new BadRequestException('Solo puedes reactivar inmuebles pausados');
      if (!p.expiresAt || p.expiresAt < now) throw new BadRequestException('La publicación venció. Renuévala para reactivarla.');
    }
    if (dto.status === PropertyStatus.PAUSED && p.status !== PropertyStatus.ACTIVE) {
      throw new BadRequestException('Solo puedes pausar inmuebles activos');
    }
    if (dto.status === PropertyStatus.RENTED && ![PropertyStatus.ACTIVE, PropertyStatus.PAUSED].includes(p.status)) {
      throw new BadRequestException('Solo puedes marcar como ocupado un inmueble publicado');
    }
    await this.repo.update(id, { status: dto.status });
    return { id, status: dto.status };
  }

  async remove(id: string, user: AuthUser) {
    const p = await this.ownedOrFail(id, user);
    await this.repo.remove(p);
    return { ok: true };
  }

  async ownerStats(user: AuthUser) {
    const [byStatus, totals, favs, visits, top] = await Promise.all([
      this.repo
        .createQueryBuilder('p')
        .select('p.status', 'status')
        .addSelect('COUNT(*)::int', 'count')
        .where('p.ownerId = :id', { id: user.id })
        .groupBy('p.status')
        .getRawMany(),
      this.repo
        .createQueryBuilder('p')
        .select('COALESCE(SUM(p."viewsCount"),0)::int', 'views')
        .addSelect('COALESCE(SUM(p."unlocksCount"),0)::int', 'unlocks')
        .where('p.ownerId = :id', { id: user.id })
        .getRawOne(),
      this.ds.query(
        `SELECT COUNT(*)::int AS c FROM favorites f JOIN properties p ON p.id = f."propertyId" WHERE p."ownerId" = $1`,
        [user.id],
      ),
      this.ds.query(
        `SELECT COUNT(*)::int AS c FROM visit_requests v JOIN properties p ON p.id = v."propertyId" WHERE p."ownerId" = $1 AND v.status = 'PENDING'`,
        [user.id],
      ),
      this.repo.find({
        where: { ownerId: user.id },
        order: { viewsCount: 'DESC' },
        take: 6,
        select: { id: true, title: true, viewsCount: true, unlocksCount: true },
      }),
    ]);
    const statusMap = Object.fromEntries(byStatus.map((r) => [r.status, r.count]));
    return {
      byStatus: statusMap,
      active: statusMap[PropertyStatus.ACTIVE] ?? 0,
      total: byStatus.reduce((a, r) => a + r.count, 0),
      views: totals.views,
      unlocks: totals.unlocks,
      favorites: favs[0]?.c ?? 0,
      pendingVisits: visits[0]?.c ?? 0,
      top,
    };
  }

  /** Activa la publicación tras un pago aprobado. */
  async activate(id: string, plan: PublicationPlan) {
    const p = await this.repo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Inmueble no encontrado');
    const now = new Date();
    const base =
      p.status === PropertyStatus.ACTIVE && p.expiresAt && p.expiresAt > now ? p.expiresAt : now;
    p.plan = plan;
    p.status = PropertyStatus.ACTIVE;
    p.publishedAt = p.publishedAt ?? now;
    p.expiresAt = addDays(base, PLANS[plan].days);
    p.expiryNotified = false;
    return this.repo.save(p);
  }

  async markPendingPayment(id: string, plan: PublicationPlan) {
    const p = await this.repo.findOne({ where: { id } });
    if (p && [PropertyStatus.DRAFT, PropertyStatus.EXPIRED].includes(p.status)) {
      await this.repo.update(id, { status: PropertyStatus.PENDING_PAYMENT, plan });
    }
  }

  async findRaw(id: string) {
    const p = await this.repo.findOne({ where: { id }, relations: { media: true } });
    if (!p) throw new NotFoundException('Inmueble no encontrado');
    return p;
  }

  // ───────────────────────────── Administración ─────────────────────────────

  async adminList(q: AdminPropertiesQueryDto) {
    const { page = 1, limit = 12 } = q;
    const qb = this.repo
      .createQueryBuilder('p')
      .leftJoin('p.owner', 'o')
      .addSelect(['o.id', 'o.fullName', 'o.isVerified', 'o.email'])
      .orderBy('p.createdAt', 'DESC');
    if (q.status) qb.andWhere('p.status = :s', { s: q.status });
    if (q.q) qb.andWhere('(p.title ILIKE :q OR p.zone ILIKE :q OR o.fullName ILIKE :q)', { q: `%${q.q}%` });
    const [items, total] = await qb.offset((page - 1) * limit).limit(limit).getManyAndCount();
    return paginate(
      items.map((p) => ({ ...this.toCard(p), ownerEmail: p.owner?.email })),
      total,
      page,
      limit,
    );
  }

  async adminChangeStatus(id: string, dto: AdminChangeStatusDto) {
    const p = await this.findRaw(id);
    await this.repo.update(id, { status: dto.status });
    await this.notifications.notify(p.ownerId, {
      type: NotificationType.PUBLICATION,
      title:
        dto.status === PropertyStatus.BLOCKED
          ? 'Publicación bloqueada por moderación'
          : `Tu publicación cambió a ${dto.status}`,
      body: dto.reason ?? `«${p.title}»`,
      link: `/owner/inmuebles`,
    });
    return { id, status: dto.status };
  }
}
