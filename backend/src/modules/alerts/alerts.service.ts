import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Currency, NotificationType } from '../../common/enums';
import { normalize } from '../../common/utils';
import { ZONE_GROUPS } from '../../common/zones';
import { NotificationsService } from '../notifications/notifications.service';
import { Property } from '../properties/property.entity';
import { CreateAlertDto, UpdateAlertDto } from './alerts.dto';
import { AlertFilters, SavedSearch } from './saved-search.entity';

const MAX_ALERTS = 10;

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(SavedSearch) private readonly repo: Repository<SavedSearch>,
    private readonly notifications: NotificationsService,
  ) {}

  list(userId: string) {
    return this.repo.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  async create(userId: string, dto: CreateAlertDto) {
    if ((await this.repo.count({ where: { userId } })) >= MAX_ALERTS) {
      throw new BadRequestException(`Puedes tener hasta ${MAX_ALERTS} alertas`);
    }
    return this.repo.save(this.repo.create({ userId, name: dto.name, filters: { ...dto.filters } }));
  }

  async update(userId: string, id: string, dto: UpdateAlertDto) {
    const a = await this.repo.findOne({ where: { id, userId } });
    if (!a) throw new NotFoundException('Alerta no encontrada');
    if (dto.name !== undefined) a.name = dto.name;
    if (dto.filters !== undefined) a.filters = { ...dto.filters };
    if (dto.active !== undefined) a.active = dto.active;
    return this.repo.save(a);
  }

  async remove(userId: string, id: string) {
    await this.repo.delete({ id, userId });
    return { ok: true };
  }

  static matches(f: AlertFilters, p: Property): boolean {
    if (f.modality && f.modality !== p.modality) return false;
    if (f.propertyType && f.propertyType !== p.propertyType) return false;
    if (f.city && f.city !== p.city) return false;
    if (f.zone) {
      const group = ZONE_GROUPS[f.zone];
      if (group ? !group.includes(p.zone) : !normalize(p.zone).includes(normalize(f.zone))) return false;
    }
    if (f.currency && (f.minPrice || f.maxPrice) && f.currency !== p.currency) return false;
    if (f.minPrice && p.price < f.minPrice) return false;
    if (f.maxPrice && p.price > f.maxPrice) return false;
    if (f.bedrooms && p.bedrooms < f.bedrooms) return false;
    if (f.petsAllowed && !p.petsAllowed) return false;
    if (f.hasGarage && !p.hasGarage) return false;
    return true;
  }

  /** Se ejecuta cuando un inmueble se activa: envía alertas proactivas. */
  async matchProperty(p: Property) {
    const alerts = await this.repo.find({ where: { active: true } });
    const matched = alerts.filter((a) => a.userId !== p.ownerId && AlertsService.matches(a.filters, p));
    for (const a of matched) {
      a.matchesCount += 1;
      a.lastMatchAt = new Date();
      await this.notifications.notify(a.userId, {
        type: NotificationType.ALERT_MATCH,
        title: `Nuevo inmueble para tu alerta «${a.name}»`,
        body: `${p.title} · ${p.zone} · ${p.currency === Currency.USD ? '$us' : 'Bs'} ${p.price.toLocaleString('es-BO')}`,
        link: `/app/inmueble/${p.id}`,
      });
    }
    if (matched.length) await this.repo.save(matched);
    return matched.length;
  }
}
