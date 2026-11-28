import { Controller, Get, Query } from '@nestjs/common';
import { ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsInt, IsLatitude, IsLongitude, IsOptional, Max, Min } from 'class-validator';
import { Public } from '../../common/decorators';
import { PlaceCategory } from '../../common/enums';
import { ZONES } from '../../common/zones';
import { PlacesService } from './places.service';

class NearbyQuery {
  @IsLatitude()
  lat: number;

  @IsLongitude()
  lng: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(5000)
  radius?: number;
}

class PlacesQuery {
  @ApiPropertyOptional({ enum: PlaceCategory })
  @IsOptional()
  @IsEnum(PlaceCategory)
  category?: PlaceCategory;
}

@ApiTags('Entorno y zonas')
@Controller('places')
export class PlacesController {
  constructor(private readonly places: PlacesService) {}

  @Public()
  @Get('nearby')
  nearby(@Query() q: NearbyQuery) {
    return this.places.computeBenefits(q.lat, q.lng, q.radius);
  }

  @Public()
  @Get()
  list(@Query() q: PlacesQuery) {
    return this.places.list(q.category);
  }

  @Public()
  @Get('zones')
  zones() {
    return ZONES.map(({ name, city, lat, lng }) => ({ name, city, lat, lng }));
  }
}
