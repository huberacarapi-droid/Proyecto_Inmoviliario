import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ToBoolean } from '../../common/decorators';
import {
  Currency,
  MediaType,
  Modality,
  PlaceCategory,
  PropertyStatus,
  PropertyType,
  PublicationPlan,
} from '../../common/enums';
import { PaginationDto } from '../../common/pagination.dto';

export class MediaItemDto {
  @IsEnum(MediaType)
  type: MediaType;

  @IsString()
  @MaxLength(500)
  url: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  caption?: string;
}

export class CreatePropertyDto {
  @ApiProperty({ example: 'Departamento luminoso a 2 cuadras de la Plaza Abaroa' })
  @IsString()
  @Length(8, 140)
  title: string;

  @IsString()
  @Length(20, 4000)
  description: string;

  @IsEnum(Modality)
  modality: Modality;

  @IsEnum(PropertyType)
  propertyType: PropertyType;

  @IsNumber()
  @IsPositive()
  price: number;

  @IsEnum(Currency)
  currency: Currency;

  @IsIn(['La Paz', 'El Alto'])
  city: string;

  @IsString()
  @Length(2, 80)
  zone: string;

  @IsString()
  @Length(4, 200)
  address: string;

  @IsLatitude()
  latitude: number;

  @IsLongitude()
  longitude: number;

  @IsInt()
  @Min(0)
  @Max(20)
  bedrooms: number;

  @IsInt()
  @Min(0)
  @Max(20)
  bathrooms: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  areaM2?: number;

  @IsOptional()
  @IsInt()
  @Min(-3)
  @Max(60)
  floor?: number;

  @ToBoolean()
  @IsBoolean()
  petsAllowed: boolean;

  @ToBoolean()
  @IsBoolean()
  hasGarage: boolean;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  furnished?: boolean;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  servicesIncluded?: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  amenities?: string[];

  @IsOptional()
  @IsEnum(PublicationPlan)
  plan?: PublicationPlan;

  @ApiPropertyOptional({ type: [MediaItemDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => MediaItemDto)
  media?: MediaItemDto[];
}

export class UpdatePropertyDto extends PartialType(CreatePropertyDto) {}

export class ChangeStatusDto {
  @ApiProperty({ enum: [PropertyStatus.ACTIVE, PropertyStatus.PAUSED, PropertyStatus.RENTED] })
  @IsIn([PropertyStatus.ACTIVE, PropertyStatus.PAUSED, PropertyStatus.RENTED])
  status: PropertyStatus;
}

export class AdminChangeStatusDto {
  @IsEnum(PropertyStatus)
  status: PropertyStatus;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class SearchPropertiesDto extends PaginationDto {
  @ApiPropertyOptional({ enum: Modality })
  @IsOptional()
  @IsEnum(Modality)
  modality?: Modality;

  @ApiPropertyOptional({ enum: PropertyType })
  @IsOptional()
  @IsEnum(PropertyType)
  propertyType?: PropertyType;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  zone?: string;

  @IsOptional()
  @IsNumber()
  minPrice?: number;

  @IsOptional()
  @IsNumber()
  maxPrice?: number;

  @ApiPropertyOptional({ enum: Currency })
  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @IsOptional()
  @IsInt()
  @Min(0)
  bedrooms?: number;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  petsAllowed?: boolean;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  hasGarage?: boolean;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  furnished?: boolean;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  verifiedOnly?: boolean;

  @ApiPropertyOptional({ enum: PlaceCategory, description: 'Requiere un lugar de esta categoría cerca' })
  @IsOptional()
  @IsEnum(PlaceCategory)
  nearCategory?: PlaceCategory;

  @IsOptional()
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @IsLongitude()
  lng?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(50)
  radiusKm?: number;

  @ApiPropertyOptional({ description: 'Límites del mapa: south,west,north,east' })
  @IsOptional()
  @IsString()
  bounds?: string;

  @ApiPropertyOptional({ enum: ['recent', 'price_asc', 'price_desc', 'distance', 'featured'] })
  @IsOptional()
  @IsIn(['recent', 'price_asc', 'price_desc', 'distance', 'featured'])
  sort?: string;
}

export class UnlockDto {
  @ApiPropertyOptional({ description: 'Token emitido por /properties/ads/session tras ver el anuncio' })
  @IsOptional()
  @IsString()
  adToken?: string;
}

export class AdminPropertiesQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: PropertyStatus })
  @IsOptional()
  @IsEnum(PropertyStatus)
  status?: PropertyStatus;
}
