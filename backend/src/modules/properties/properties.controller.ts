import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';
import { AuthUser, CurrentUser, Public, Roles } from '../../common/decorators';
import { Role } from '../../common/enums';
import { PLANS } from '../payments/plans';
import {
  AdminChangeStatusDto,
  AdminPropertiesQueryDto,
  ChangeStatusDto,
  CreatePropertyDto,
  SearchPropertiesDto,
  UnlockDto,
  UpdatePropertyDto,
} from './properties.dto';
import { PropertiesService } from './properties.service';

class AdSessionDto {
  @IsUUID()
  propertyId: string;
}

@ApiTags('Inmuebles')
@ApiBearerAuth()
@Controller('properties')
export class PropertiesController {
  constructor(private readonly service: PropertiesService) {}

  // ── Público ──
  @Public()
  @Get()
  search(@Query() q: SearchPropertiesDto) {
    return this.service.search(q);
  }

  @Public()
  @Get('map')
  map(@Query() q: SearchPropertiesDto) {
    return this.service.mapPins(q);
  }

  @Public()
  @Get('featured')
  featured() {
    return this.service.featured();
  }

  @Public()
  @Get('plans')
  plans() {
    return Object.values(PLANS);
  }

  // ── Propietario ──
  @Roles(Role.OWNER, Role.ADMIN)
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.service.mine(user);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('mine/stats')
  stats(@CurrentUser() user: AuthUser) {
    return this.service.ownerStats(user);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Get('mine/:id')
  getForEdit(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.getForEdit(id, user);
  }

  @Roles(Role.OWNER)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePropertyDto) {
    return this.service.create(user, dto);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePropertyDto,
  ) {
    return this.service.update(id, user, dto);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Patch(':id/status')
  status(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeStatusDto,
  ) {
    return this.service.changeStatus(id, user, dto);
  }

  @Roles(Role.OWNER, Role.ADMIN)
  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id, user);
  }

  // ── Monetización: anuncio recompensado ──
  @Post('ads/session')
  adSession(@CurrentUser() user: AuthUser, @Body() dto: AdSessionDto) {
    return this.service.createAdSession(user, dto.propertyId);
  }

  @Post(':id/unlock')
  unlock(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UnlockDto,
  ) {
    return this.service.unlock(id, user, dto);
  }

  // ── Administración ──
  @Roles(Role.ADMIN)
  @Get('admin/all')
  adminList(@Query() q: AdminPropertiesQueryDto) {
    return this.service.adminList(q);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/:id/status')
  adminStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AdminChangeStatusDto) {
    return this.service.adminChangeStatus(id, dto);
  }

  // ── Detalle (al final para no capturar rutas estáticas) ──
  @Public()
  @Get(':id')
  detail(@CurrentUser() user: AuthUser | null, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOneForViewer(id, user);
  }
}
