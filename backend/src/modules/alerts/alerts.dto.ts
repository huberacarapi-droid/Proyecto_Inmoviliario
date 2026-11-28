import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { ToBoolean } from '../../common/decorators';
import { Currency, Modality, PropertyType } from '../../common/enums';

export class AlertFiltersDto {
  @IsOptional() @IsEnum(Modality) modality?: Modality;
  @IsOptional() @IsEnum(PropertyType) propertyType?: PropertyType;
  @IsOptional() @IsString() zone?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsNumber() minPrice?: number;
  @IsOptional() @IsNumber() maxPrice?: number;
  @IsOptional() @IsEnum(Currency) currency?: Currency;
  @IsOptional() @IsInt() @Min(0) bedrooms?: number;
  @IsOptional() @ToBoolean() @IsBoolean() petsAllowed?: boolean;
  @IsOptional() @ToBoolean() @IsBoolean() hasGarage?: boolean;
}

export class CreateAlertDto {
  @IsString()
  @Length(2, 80)
  name: string;

  @ValidateNested()
  @Type(() => AlertFiltersDto)
  filters: AlertFiltersDto;
}

export class UpdateAlertDto extends PartialType(CreateAlertDto) {
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  active?: boolean;
}
