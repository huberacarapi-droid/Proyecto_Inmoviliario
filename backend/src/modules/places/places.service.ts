import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { PlaceCategory } from '../../common/enums';
import { haversineM } from '../../common/utils';
import { Place } from './place.entity';

export interface BenefitItem {
  category: PlaceCategory;
  name: string;
  distanceM: number;
  walkMin: number;
  latitude: number;
  longitude: number;
}

const OSM_TAGS: Record<PlaceCategory, string[]> = {
  [PlaceCategory.SCHOOL]: ['amenity=school', 'amenity=kindergarten'],
  [PlaceCategory.UNIVERSITY]: ['amenity=university', 'amenity=college'],
  [PlaceCategory.HEALTH]: ['amenity=hospital', 'amenity=clinic', 'amenity=pharmacy'],
  [PlaceCategory.TRANSPORT]: ['highway=bus_stop', 'amenity=bus_station'],
  [PlaceCategory.CABLE_CAR]: ['aerialway=station'],
  [PlaceCategory.MARKET]: ['amenity=marketplace', 'shop=supermarket'],
  [PlaceCategory.PARK]: ['leisure=park'],
  [PlaceCategory.BANK]: ['amenity=bank'],
};

@Injectable()
export class PlacesService {
  private readonly logger = new Logger(PlacesService.name);

  constructor(
    @InjectRepository(Place) private readonly repo: Repository<Place>,
    private readonly config: ConfigService,
  ) {}

  /**
   * Analiza el entorno de una coordenada y devuelve, por categoría, los
   * puntos de interés más cercanos (máx. 3 por categoría).
   */
  async computeBenefits(lat: number, lng: number, radiusM?: number): Promise<BenefitItem[]> {
    const radius = radiusM ?? this.config.get<number>('places.radius');
    let places: Pick<Place, 'name' | 'category' | 'latitude' | 'longitude'>[] = await this.fromCatalog(lat, lng, radius);

    if (this.config.get<boolean>('places.overpassEnabled')) {
      try {
        places = places.concat(await this.fromOverpass(lat, lng, radius));
      } catch (e) {
        this.logger.warn(`Overpass no disponible: ${(e as Error).message}`);
      }
    }

    const seen = new Set<string>();
    const items: BenefitItem[] = places
      .map((p) => {
        const distanceM = haversineM(lat, lng, p.latitude, p.longitude);
        return {
          category: p.category,
          name: p.name,
          distanceM,
          walkMin: Math.max(1, Math.round(distanceM / 80)),
          latitude: p.latitude,
          longitude: p.longitude,
        };
      })
      .filter((p) => p.distanceM <= radius)
      .filter((p) => {
        const key = `${p.category}:${p.name.toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.distanceM - b.distanceM);

    const perCat = new Map<PlaceCategory, number>();
    return items.filter((i) => {
      const n = perCat.get(i.category) ?? 0;
      if (n >= 3) return false;
      perCat.set(i.category, n + 1);
      return true;
    });
  }

  private fromCatalog(lat: number, lng: number, radiusM: number) {
    const dLat = radiusM / 111_320;
    const dLng = radiusM / (111_320 * Math.cos((lat * Math.PI) / 180));
    return this.repo.find({
      where: {
        latitude: Between(lat - dLat, lat + dLat),
        longitude: Between(lng - dLng, lng + dLng),
      },
    });
  }

  private async fromOverpass(lat: number, lng: number, radiusM: number) {
    const parts = Object.values(OSM_TAGS)
      .flat()
      .map((t) => {
        const [k, v] = t.split('=');
        return `nwr["${k}"="${v}"](around:${radiusM},${lat},${lng});`;
      })
      .join('');
    const query = `[out:json][timeout:15];(${parts});out center 120;`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15_000);
    const res = await fetch(this.config.get<string>('places.overpassUrl'), {
      method: 'POST',
      body: new URLSearchParams({ data: query }),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(timer));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json: any = await res.json();
    const out: Pick<Place, 'name' | 'category' | 'latitude' | 'longitude'>[] = [];
    for (const el of json.elements ?? []) {
      const tags = el.tags ?? {};
      if (!tags.name) continue;
      const cat = (Object.keys(OSM_TAGS) as PlaceCategory[]).find((c) =>
        OSM_TAGS[c].some((t) => {
          const [k, v] = t.split('=');
          return tags[k] === v;
        }),
      );
      if (!cat) continue;
      out.push({
        name: tags.name,
        category: cat,
        latitude: el.lat ?? el.center?.lat,
        longitude: el.lon ?? el.center?.lon,
      });
    }
    return out;
  }

  list(category?: PlaceCategory) {
    return this.repo.find({ where: category ? { category } : {}, order: { name: 'ASC' } });
  }
}
