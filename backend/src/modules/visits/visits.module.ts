import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, CurrentUser, Roles } from '../../common/decorators';
import { NotificationType, PropertyStatus, Role, VisitStatus } from '../../common/enums';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotificationsService } from '../notifications/notifications.service';
import { Property } from '../properties/property.entity';
import { VisitRequest } from './visit.entity';

class CreateVisitDto {
  @IsUUID()
  propertyId: string;

  @Type(() => Date)
  @IsDate()
  preferredDate: Date;

  @IsOptional()
  @IsString()
  @MaxLength(800)
  message?: string;
}

class UpdateVisitDto {
  @IsEnum(VisitStatus)
  status: VisitStatus;

  @IsOptional()
  @IsString()
  @MaxLength(800)
  ownerReply?: string;
}

const fmt = (d: Date) =>
  new Date(d).toLocaleString('es-BO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/La_Paz' });

@Injectable()
export class VisitsService {
  constructor(
    @InjectRepository(VisitRequest) private readonly repo: Repository<VisitRequest>,
    @InjectRepository(Property) private readonly properties: Repository<Property>,
    private readonly notifications: NotificationsService,
  ) {}

  async create(user: AuthUser, dto: CreateVisitDto) {
    const p = await this.properties.findOne({ where: { id: dto.propertyId } });
    if (!p || p.status !== PropertyStatus.ACTIVE) throw new NotFoundException('Inmueble no disponible');
    if (p.ownerId === user.id) throw new BadRequestException('No puedes solicitar visita a tu propio inmueble');
    if (new Date(dto.preferredDate) < new Date()) throw new BadRequestException('Elige una fecha futura');
    const pending = await this.repo.count({
      where: { tenantId: user.id, propertyId: p.id, status: VisitStatus.PENDING },
    });
    if (pending) throw new BadRequestException('Ya tienes una solicitud pendiente para este inmueble');

    const v = await this.repo.save(this.repo.create({ ...dto, tenantId: user.id }));
    await this.notifications.notify(p.ownerId, {
      type: NotificationType.VISIT,
      title: 'Nueva solicitud de visita',
      body: `${user.fullName} quiere visitar «${p.title}» el ${fmt(dto.preferredDate)}.`,
      link: '/owner/visitas',
    });
    return v;
  }

  mineAsTenant(user: AuthUser) {
    return this.repo
      .createQueryBuilder('v')
      .leftJoin('v.property', 'p')
      .addSelect(['p.id', 'p.title', 'p.zone', 'p.coverUrl', 'p.price', 'p.currency', 'p.modality'])
      .where('v.tenantId = :id', { id: user.id })
      .orderBy('v.preferredDate', 'DESC')
      .getMany();
  }

  mineAsOwner(user: AuthUser) {
    return this.repo
      .createQueryBuilder('v')
      .innerJoin('v.property', 'p')
      .addSelect(['p.id', 'p.title', 'p.zone', 'p.coverUrl'])
      .leftJoin('v.tenant', 't')
      .addSelect(['t.id', 't.fullName', 't.phone', 't.email'])
      .where('p.ownerId = :id', { id: user.id })
      .orderBy('v.createdAt', 'DESC')
      .getMany();
  }

  async update(user: AuthUser, id: string, dto: UpdateVisitDto) {
    const v = await this.repo.findOne({ where: { id }, relations: { property: true } });
    if (!v) throw new NotFoundException('Solicitud no encontrada');
    const isOwner = v.property.ownerId === user.id;
    const isTenant = v.tenantId === user.id;

    if (isTenant && !isOwner) {
      if (dto.status !== VisitStatus.CANCELLED) throw new ForbiddenException('Solo puedes cancelar tu solicitud');
    } else if (isOwner) {
      if (![VisitStatus.ACCEPTED, VisitStatus.REJECTED, VisitStatus.COMPLETED].includes(dto.status)) {
        throw new BadRequestException('Estado inválido');
      }
    } else if (user.role !== Role.ADMIN) {
      throw new ForbiddenException();
    }

    v.status = dto.status;
    if (dto.ownerReply !== undefined) v.ownerReply = dto.ownerReply;
    await this.repo.save(v);

    const labels: Record<string, string> = {
      ACCEPTED: 'aceptó',
      REJECTED: 'rechazó',
      COMPLETED: 'marcó como realizada',
      CANCELLED: 'canceló',
    };
    await this.notifications.notify(isOwner ? v.tenantId : v.property.ownerId, {
      type: NotificationType.VISIT,
      title: `${isOwner ? 'El propietario' : 'El cliente'} ${labels[dto.status] ?? 'actualizó'} la visita`,
      body: `«${v.property.title}» · ${fmt(v.preferredDate)}${dto.ownerReply ? ` — ${dto.ownerReply}` : ''}`,
      link: isOwner ? '/app/visitas' : '/owner/visitas',
    });
    return v;
  }
}

@ApiTags('Visitas')
@ApiBearerAuth()
@Controller('visits')
export class VisitsController {
  constructor(private readonly service: VisitsService) {}

  @Roles(Role.TENANT)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateVisitDto) {
    return this.service.create(user, dto);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.service.mineAsTenant(user);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('owner')
  owner(@CurrentUser() user: AuthUser) {
    return this.service.mineAsOwner(user);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateVisitDto) {
    return this.service.update(user, id, dto);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([VisitRequest, Property]), NotificationsModule],
  controllers: [VisitsController],
  providers: [VisitsService],
})
export class VisitsModule {}
