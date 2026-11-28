import { Currency, Modality, PlaceCategory, PropertyType } from '../../common/enums';
import { normalize } from '../../common/utils';
import { findZone } from '../../common/zones';

export interface SearchIntent {
  modality?: Modality;
  propertyType?: PropertyType;
  zone?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  currency?: Currency;
  bedrooms?: number;
  petsAllowed?: boolean;
  hasGarage?: boolean;
  furnished?: boolean;
  nearCategory?: PlaceCategory;
}

export interface ParsedMessage extends SearchIntent {
  wantsResults?: boolean;
  reset?: boolean;
}

const NUM_WORDS: Record<string, number> = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6,
};

const ROOM_WORDS = '(dormitorios?|habitaciones?|cuartos?|recamaras?|piezas?)';

/**
 * Motor de reglas en español (boliviano) para extraer la intención de búsqueda.
 * Funciona sin conexión; si existe OPENAI_API_KEY se complementa con un LLM.
 */
export function parseMessage(raw: string): ParsedMessage {
  const t = normalize(raw);
  const out: ParsedMessage = {};

  if (/(empezar de nuevo|nueva busqueda|reiniciar|olvida (todo|lo anterior)|desde cero)/.test(t)) {
    out.reset = true;
  }

  // Modalidad
  if (/anticretic/.test(t)) out.modality = Modality.ANTICRETICO;
  else if (/(alquil|arriend|rentar|\brenta\b|mensualidad|por mes)/.test(t)) out.modality = Modality.ALQUILER;

  // Tipo de inmueble
  if (/(monoambiente|garzonier|mono ambiente)/.test(t)) out.propertyType = PropertyType.MONOAMBIENTE;
  else if (/\bcasa\b/.test(t)) out.propertyType = PropertyType.CASA;
  else if (/(departamento|\bdepa\b|\bdpto\b|\bdepto\b)/.test(t)) out.propertyType = PropertyType.DEPARTAMENTO;
  else if (/(^|busco |quiero |necesito |un |una )(cuarto|habitacion|pieza)( |$|,|\.)/.test(t) && !new RegExp(`\\d+\\s*${ROOM_WORDS}`).test(t)) {
    out.propertyType = PropertyType.CUARTO;
  }

  // Dormitorios
  const rooms = t.match(new RegExp(`(\\d+|un|una|uno|dos|tres|cuatro|cinco|seis)\\s*${ROOM_WORDS}`));
  if (rooms && out.propertyType !== PropertyType.CUARTO) {
    const n = NUM_WORDS[rooms[1]] ?? parseInt(rooms[1], 10);
    if (n > 0 && n < 15) out.bedrooms = n;
  }

  // Moneda explícita
  if (/(\$us|us\$|\busd\b|dolar|\$)/.test(t)) out.currency = Currency.USD;
  else if (/(\bbs\b|\bbs\.|boliviano)/.test(t)) out.currency = Currency.BOB;

  // Presupuesto
  const range = t.match(/entre\s*(?:\$us|\$|bs\.?|usd)?\s*([\d.,]+)\s*(mil|k)?\s*(?:y|a)\s*(?:\$us|\$|bs\.?|usd)?\s*([\d.,]+)\s*(mil|k)?/);
  if (range) {
    const a = toNumber(range[1], range[2]);
    const b = toNumber(range[3], range[4]);
    if (a >= 100 && b >= 100) {
      out.minPrice = Math.min(a, b);
      out.maxPrice = Math.max(a, b);
    }
  } else {
    const re = /(\$us|us\$|\$|usd|bs\.?)?\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)(?![\d])\s*(mil|k(?![a-z]))?(?!\s*(?:dormitorio|habitacion|cuarto|recamara|pieza|m2|metros|mts|minutos|min|cuadras|personas|anos|meses))/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const value = toNumber(m[2], m[3]);
      if (value < 100) continue;
      const before = t.slice(Math.max(0, m.index - 18), m.index);
      if (/(desde|mas de|minimo|por lo menos|arriba de)\s*$/.test(before)) out.minPrice = value;
      else out.maxPrice = value;
    }
  }

  // Mascotas
  if (/(mascota|perr|gat|michi|\bpet)/.test(t)) {
    out.petsAllowed = !/(sin|no tengo|no necesito|no hace falta|ninguna?)\s*(una\s*)?(mascota|perr|gat)/.test(t);
  }
  // Garaje
  if (/(garaje|garage|parqueo|estacionamiento|\bauto\b|carro|vehiculo|movilidad|vagoneta)/.test(t)) {
    out.hasGarage = !/(sin|no tengo|no necesito|no hace falta)\s*(un\s*)?(garaje|garage|parqueo|estacionamiento|auto|carro|vehiculo|movilidad)/.test(t);
  }
  if (/(amoblad|amueblad|con muebles)/.test(t)) out.furnished = !/(sin muebles|no amoblad)/.test(t);

  // Cercanía
  if (/(universidad|\bumsa\b|\bucb\b|\bemi\b|\bupea\b|facultad|monoblock|\bu\b)/.test(t)) out.nearCategory = PlaceCategory.UNIVERSITY;
  else if (/(teleferico|linea (roja|amarilla|verde|azul|naranja|blanca|celeste|morada|cafe|plateada))/.test(t)) out.nearCategory = PlaceCategory.CABLE_CAR;
  else if (/(colegio|escuela|kinder|guarderia|unidad educativa)/.test(t)) out.nearCategory = PlaceCategory.SCHOOL;
  else if (/(hospital|clinica|centro de salud|salud|farmacia|posta)/.test(t)) out.nearCategory = PlaceCategory.HEALTH;
  else if (/(mercado|supermercado|feria)/.test(t)) out.nearCategory = PlaceCategory.MARKET;
  else if (/(parada|minibus|\bmicro\b|pumakatari|transporte|\bbus\b|trufi)/.test(t)) out.nearCategory = PlaceCategory.TRANSPORT;
  else if (/(parque|area verde|plaza)/.test(t)) out.nearCategory = PlaceCategory.PARK;

  // Zona / ciudad
  const zone = findZone(raw);
  if (/(zona sur|la sur\b|\bsur\b de la paz)/.test(t) && !zone) {
    out.zone = 'Zona Sur';
    out.city = 'La Paz';
  } else if (zone) {
    out.zone = zone.name;
    out.city = zone.city;
  } else if (/el alto/.test(t)) {
    out.city = 'El Alto';
  } else if (/(cualquier zona|donde sea|no importa la zona|toda la paz)/.test(t)) {
    out.city = 'La Paz';
  }

  if (/(muestra|mostrar|muestrame|ver opciones|ver resultados|resultados|busca ya|buscar ya|listo|eso es todo|nada mas|asi esta bien|dale|ok busca|ensename)/.test(t)) {
    out.wantsResults = true;
  }
  return out;
}

function toNumber(num: string, mult?: string): number {
  let s = num;
  // "2.500" o "2,500" → miles; "2,5" o "2.5" con "mil" → decimal
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
  else s = s.replace(',', '.');
  let v = parseFloat(s);
  if (mult) v *= 1000;
  return Number.isFinite(v) ? Math.round(v) : 0;
}

export function mergeIntent(base: SearchIntent, next: ParsedMessage): SearchIntent {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { wantsResults, reset, ...rest } = next;
  const merged: SearchIntent = reset ? {} : { ...base };
  for (const [k, v] of Object.entries(rest)) {
    if (v !== undefined) (merged as any)[k] = v;
  }
  if (rest.zone && !rest.city) delete merged.city;
  return merged;
}
