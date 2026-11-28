import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Public, Roles } from '../../common/decorators';
import { Role } from '../../common/enums';
import {
  AdminPaymentsQueryDto,
  ConfirmPaymentDto,
  CreatePublicationPaymentDto,
  ReviewPaymentDto,
} from './payments.dto';
import { PaymentsService } from './payments.service';
import { AD_FREE_PASS, PLANS } from './plans';

@ApiTags('Pagos QR')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  @Public()
  @Get('pricing')
  pricing() {
    return { plans: Object.values(PLANS), adFreePass: AD_FREE_PASS };
  }

  @Roles(Role.OWNER)
  @Post('publication')
  publication(@CurrentUser() user: AuthUser, @Body() dto: CreatePublicationPaymentDto) {
    return this.service.createPublication(user, dto);
  }

  @Roles(Role.TENANT)
  @Post('ad-free-pass')
  adFree(@CurrentUser() user: AuthUser) {
    return this.service.createAdFreePass(user);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    return this.service.mine(user);
  }

  @Roles(Role.ADMIN)
  @Get('admin/all')
  adminList(@Query() q: AdminPaymentsQueryDto) {
    return this.service.adminList(q);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/approve')
  approve(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReviewPaymentDto) {
    return this.service.approve(id, user.id, dto);
  }

  @Roles(Role.ADMIN)
  @Patch(':id/reject')
  reject(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReviewPaymentDto) {
    return this.service.reject(id, user.id, dto);
  }

  @Post(':id/confirm')
  confirm(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ConfirmPaymentDto) {
    return this.service.confirm(user, id, dto);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(user, id);
  }
}
