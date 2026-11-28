import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaymentStatus, PublicationPlan } from '../../common/enums';
import { PaginationDto } from '../../common/pagination.dto';

export class CreatePublicationPaymentDto {
  @IsUUID()
  propertyId: string;

  @IsEnum(PublicationPlan)
  plan: PublicationPlan;
}

export class ConfirmPaymentDto {
  @ApiPropertyOptional({ description: 'Clave del comprobante subido a /uploads/private' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  receiptKey?: string;
}

export class ReviewPaymentDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class AdminPaymentsQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: PaymentStatus })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;
}
