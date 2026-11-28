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
import { IsEnum, IsIn, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, CurrentUser, Roles } from '../../common/decorators';
import { NotificationType, Role, VerificationStatus } from '../../common/enums';
import { PaginationDto } from '../../common/pagination.dto';
import { paginate } from '../../common/utils';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersModule } from '../users/users.module';
import { UsersService } from '../users/users.service';
import { VerificationRequest } from './verification.entity';

const PRIVATE_KEY = /^private\/[a-zA-Z0-9._-]+$/;

class SubmitVerificationDto {
  @Matches(/^[0-9]{5,10}(-?[0-9A-Z]{1,3})?$/, { message: 'Número de C.I. inválido' })
  documentNumber: string;

  @IsIn(['LP', 'CB', 'SC', 'OR', 'PT', 'CH', 'TJ', 'BE', 'PD'])
  documentIssuer: string;

  @Matches(PRIVATE_KEY, { message: 'Archivo inválido' })
  documentFrontKey: string;

  @Matches(PRIVATE_KEY, { message: 'Archivo inválido' })
  documentBackKey: string;

  @IsOptional()
  @Matches(PRIVATE_KEY, { message: 'Archivo inválido' })
  selfieKey?: string;

  @Matches(PRIVATE_KEY, { message: 'Archivo inválido' })
  supportDocKey: string;

  @IsIn(['SERVICIO_BASICO', 'FOLIO_REAL', 'IMPUESTOS', 'OTRO'])
  supportDocType: string;
}

class ReviewVerificationDto {
  @IsIn([VerificationStatus.APPROVED, VerificationStatus.REJECTED])
  status: VerificationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

class VerificationQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: VerificationStatus })
  @IsOptional()
  @IsEnum(VerificationStatus)
  status?: VerificationStatus;
}

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(VerificationRequest) private readonly repo: Repository<VerificationRequest>,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
  ) {}

  async submit(user: AuthUser, dto: SubmitVerificationDto) {
    const u = await this.users.findById(user.id);
    if (u.isVerified) throw new BadRequestException('Tu cuenta ya está verificada');
    const pending = await this.repo.count({ where: { userId: user.id, status: VerificationStatus.PENDING } });
    if (pending) throw new BadRequestException('Ya tienes una solicitud en revisión');
    const req = await this.repo.save(this.repo.create({ ...dto, userId: user.id }));
    await this.notifications.notifyAdmins({
      type: NotificationType.VERIFICATION,
      title: 'Nueva verificación pendiente',
      body: `${u.fullName} (C.I. ${dto.documentNumber} ${dto.documentIssuer})`,
      link: '/admin/verificaciones',
    });
    return req;
  }

  async mine(user: AuthUser) {
    const u = await this.users.findById(user.id);
    const last = await this.repo.findOne({ where: { userId: user.id }, order: { createdAt: 'DESC' } });
    return { isVerified: u.isVerified, request: last ?? null };
  }

  async list(q: VerificationQueryDto) {
    const { page = 1, limit = 12 } = q;
    const qb = this.repo
      .createQueryBuilder('v')
      .leftJoin('v.user', 'u')
      .addSelect(['u.id', 'u.fullName', 'u.email', 'u.phone', 'u.createdAt'])
      .orderBy('v.createdAt', 'DESC');
    if (q.status) qb.andWhere('v.status = :s', { s: q.status });
    if (q.q) qb.andWhere('(u.fullName ILIKE :q OR v.documentNumber ILIKE :q)', { q: `%${q.q}%` });
    const [items, total] = await qb.offset((page - 1) * limit).limit(limit).getManyAndCount();
    return paginate(items, total, page, limit);
  }

  async review(admin: AuthUser, id: string, dto: ReviewVerificationDto) {
    const v = await this.repo.findOne({ where: { id } });
    if (!v) throw new NotFoundException('Solicitud no encontrada');
    if (v.status !== VerificationStatus.PENDING) throw new BadRequestException('La solicitud ya fue revisada');
    v.status = dto.status;
    v.reviewNotes = dto.notes;
    v.reviewedById = admin.id;
    v.reviewedAt = new Date();
    await this.repo.save(v);

    const approved = dto.status === VerificationStatus.APPROVED;
    await this.users.setVerified(v.userId, approved);
    await this.notifications.notify(v.userId, {
      type: NotificationType.VERIFICATION,
      title: approved ? '¡Ya eres Propietario Verificado! ✅' : 'Verificación rechazada',
      body: approved
        ? 'Tus publicaciones mostrarán el sello de confianza. Ya puedes publicar.'
        : dto.notes ?? 'Revisa que los documentos sean legibles y vuelve a enviarlos.',
      link: '/owner/verificacion',
    });
    return v;
  }
}

@ApiTags('Verificación de identidad')
@ApiBearerAuth()
@Controller('verification')
export class VerificationController {
  constructor(private readonly service: VerificationService) {}

  @Roles(Role.OWNER)
  @Post()
  submit(@CurrentUser() user: AuthUser, @Body() dto: SubmitVerificationDto) {
    return this.service.submit(user, dto);
  }

  @Roles(Role.OWNER)
  @Get('me')
  mine(@CurrentUser() user: AuthUser) {
    return this.service.mine(user);
  }

  @Roles(Role.ADMIN)
  @Get()
  list(@Query() q: VerificationQueryDto) {
    return this.service.list(q);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/review')
  review(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReviewVerificationDto) {
    return this.service.review(user, id, dto);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([VerificationRequest]), UsersModule, NotificationsModule],
  controllers: [VerificationController],
  providers: [VerificationService],
})
export class VerificationModule {}
