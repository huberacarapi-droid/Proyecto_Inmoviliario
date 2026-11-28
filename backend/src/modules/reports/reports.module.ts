import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { IsBoolean, IsEnum, IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, CurrentUser, Roles, ToBoolean } from '../../common/decorators';
import { NotificationType, PropertyStatus, ReportReason, ReportStatus, Role } from '../../common/enums';
import { PaginationDto } from '../../common/pagination.dto';
import { paginate } from '../../common/utils';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotificationsService } from '../notifications/notifications.service';
import { Property } from '../properties/property.entity';
import { Report } from './report.entity';

const AUTO_PAUSE_THRESHOLD = 3;

class CreateReportDto {
  @IsUUID()
  propertyId: string;

  @IsEnum(ReportReason)
  reason: ReportReason;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  details?: string;
}

class ResolveReportDto {
  @IsIn([ReportStatus.RESOLVED, ReportStatus.DISMISSED])
  status: ReportStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  resolution?: string;

  @ApiPropertyOptional({ description: 'Bloquear el inmueble reportado' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  blockProperty?: boolean;
}

class ReportsQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: ReportStatus })
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report) private readonly repo: Repository<Report>,
    @InjectRepository(Property) private readonly properties: Repository<Property>,
    private readonly notifications: NotificationsService,
  ) {}

  async create(user: AuthUser, dto: CreateReportDto) {
    const p = await this.properties.findOne({ where: { id: dto.propertyId } });
    if (!p) throw new NotFoundException('Inmueble no encontrado');
    if (p.ownerId === user.id) throw new BadRequestException('No puedes reportar tu propio inmueble');
    const dup = await this.repo.count({
      where: { reporterId: user.id, propertyId: p.id, status: ReportStatus.OPEN },
    });
    if (dup) throw new BadRequestException('Ya reportaste este inmueble. Nuestro equipo lo está revisando.');

    const report = await this.repo.save(this.repo.create({ ...dto, reporterId: user.id }));
    const open = await this.repo.count({ where: { propertyId: p.id, status: ReportStatus.OPEN } });
    if (open >= AUTO_PAUSE_THRESHOLD && p.status === PropertyStatus.ACTIVE) {
      await this.properties.update(p.id, { status: PropertyStatus.PAUSED });
      await this.notifications.notify(p.ownerId, {
        type: NotificationType.REPORT,
        title: 'Publicación pausada por reportes',
        body: `«${p.title}» recibió varios reportes y quedó en revisión.`,
        link: '/owner/inmuebles',
      });
    }
    await this.notifications.notifyAdmins({
      type: NotificationType.REPORT,
      title: `Nuevo reporte: ${dto.reason}`,
      body: p.title,
      link: '/admin/reportes',
    });
    return report;
  }

  async list(q: ReportsQueryDto) {
    const { page = 1, limit = 12 } = q;
    const qb = this.repo
      .createQueryBuilder('r')
      .leftJoin('r.reporter', 'u')
      .addSelect(['u.id', 'u.fullName', 'u.email'])
      .leftJoin('r.property', 'p')
      .addSelect(['p.id', 'p.title', 'p.status', 'p.zone', 'p.ownerId'])
      .orderBy('r.createdAt', 'DESC');
    if (q.status) qb.andWhere('r.status = :s', { s: q.status });
    const [items, total] = await qb.offset((page - 1) * limit).limit(limit).getManyAndCount();
    return paginate(items, total, page, limit);
  }

  async resolve(id: string, dto: ResolveReportDto) {
    const r = await this.repo.findOne({ where: { id }, relations: { property: true } });
    if (!r) throw new NotFoundException('Reporte no encontrado');
    r.status = dto.status;
    r.resolution = dto.resolution;
    await this.repo.save(r);
    if (dto.blockProperty && r.property) {
      await this.properties.update(r.propertyId, { status: PropertyStatus.BLOCKED });
      await this.repo.update(
        { propertyId: r.propertyId, status: ReportStatus.OPEN },
        { status: ReportStatus.RESOLVED, resolution: 'Inmueble bloqueado' },
      );
      await this.notifications.notify(r.property.ownerId, {
        type: NotificationType.REPORT,
        title: 'Publicación bloqueada',
        body: dto.resolution ?? `«${r.property.title}» fue bloqueada tras la revisión de reportes.`,
        link: '/owner/inmuebles',
      });
    }
    return r;
  }
}

@ApiTags('Reportes')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateReportDto) {
    return this.service.create(user, dto);
  }

  @Roles(Role.ADMIN)
  @Get()
  list(@Query() q: ReportsQueryDto) {
    return this.service.list(q);
  }

  @Roles(Role.ADMIN)
  @Patch(':id')
  resolve(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ResolveReportDto) {
    return this.service.resolve(id, dto);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Report, Property]), NotificationsModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
