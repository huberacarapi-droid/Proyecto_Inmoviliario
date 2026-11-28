import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Currency, Modality, PropertyStatus, PropertyType } from '../../common/enums';
import { median } from '../../common/utils';
import { DEFAULT_ZONE_REF, findZone } from '../../common/zones';
import { Property } from './property.entity';

export interface PriceInput {
  zone: string;
  modality: Modality;
  propertyType?: PropertyType;
  bedrooms?: number;
  areaM2?: number;
  hasGarage?: boolean;
  furnished?: boolean;
  currency?: Currency;
}

export interface PriceSuggestion {
  min: number;
  suggested: number;
  max: number;
  currency: Currency;
  basis: 'market' | 'reference';
  comparables: number;
  explanation: string;
}

const USD_TO_BOB = 6.96;
const TYPE_DEFAULT_AREA: Record<PropertyType, number> = {
  [PropertyType.CUARTO]: 16,
  [PropertyType.MONOAMBIENTE]: 32,
  [PropertyType.DEPARTAMENTO]: 80,
  [PropertyType.CASA]: 160,
};

/**
 * Motor de recomendación de precios: usa la mediana de precio/m² de inmuebles
 * comparables activos en la zona y, si no hay suficientes, una tabla de referencia.
 */
@Injectable()
export class PriceService {
  constructor(@InjectRepository(Property) private readonly repo: Repository<Property>) {}

  async suggest(input: PriceInput): Promise<PriceSuggestion> {
    const currency =
      input.currency ?? (input.modality === Modality.ANTICRETICO ? Currency.USD : Currency.BOB);
    const type = input.propertyType ?? PropertyType.DEPARTAMENTO;
    const area =
      input.areaM2 && input.areaM2 > 0
        ? input.areaM2
        : TYPE_DEFAULT_AREA[type] + Math.max(0, (input.bedrooms ?? 1) - 2) * 14;

    const comps = await this.repo
      .createQueryBuilder('p')
      .select(['p.id', 'p.price','p.currency', 'p.areaM2', 'p.propertyType'])
      .where('p.status IN (:...st)', { st: [PropertyStatus.ACTIVE, PropertyStatus.RENTED] })
      .andWhere('p.modality = :m', { m: input.modality })
      .andWhere('p.zone ILIKE :z', { z: input.zone })
      .andWhere('p.areaM2 IS NOT NULL AND p.areaM2 > 0')
      .getMany();

    let perM2: number;
    let basis: PriceSuggestion['basis'];
    if (comps.length >= 3) {
      perM2 = median(comps.map((c) => this.convert(c.price, c.currency, currency) / c.areaM2));
      basis = 'market';
    } else {
      const ref = findZone(input.zone) ?? DEFAULT_ZONE_REF;
      perM2 =
        input.modality === Modality.ANTICRETICO
          ? this.convert(ref.anticreticoUsdM2, Currency.USD, currency)
          : this.convert(ref.rentBobM2, Currency.BOB, currency);
      basis = 'reference';
    }

    let factor = 1;
    if (input.hasGarage) factor += 0.08;
    if (input.furnished) factor += 0.12;
    if (type === PropertyType.CUARTO) factor -= 0.1;

    const round = (v: number) => {
      const step = currency === Currency.USD ? 500 : v > 3000 ? 100 : 50;
      return Math.max(step, Math.round(v / step) * step);
    };
    const suggested = round(perM2 * area * factor);
    return {
      min: round(suggested * 0.9),
      suggested,
      max: round(suggested * 1.1),
      currency,
      basis,
      comparables: comps.length,
      explanation:
        basis === 'market'
          ? `Calculado con la mediana de ${comps.length} inmuebles comparables en ${input.zone} (≈ ${perM2.toFixed(0)} ${currency}/m²).`
          : `Calculado con precios de referencia de ${input.zone} (≈ ${perM2.toFixed(0)} ${currency}/m²) por falta de comparables suficientes.`,
    };
  }

  private convert(value: number, from: Currency, to: Currency) {
    if (from === to) return value;
    return from === Currency.USD ? value * USD_TO_BOB : value / USD_TO_BOB;
  }
}
