/**
 * Catálogo de zonas de La Paz y El Alto con centroides aproximados y
 * precios de referencia por m² (usados cuando no hay suficientes comparables).
 *  - rentBobM2: alquiler mensual en Bs por m²
 *  - anticreticoUsdM2: anticrético en USD por m²
 */
export interface ZoneInfo {
  name: string;
  city: 'La Paz' | 'El Alto';
  lat: number;
  lng: number;
  aliases: string[];
  rentBobM2: number;
  anticreticoUsdM2: number;
}

export const ZONES: ZoneInfo[] = [
  { name: 'Centro', city: 'La Paz', lat: -16.4990, lng: -68.1340, aliases: ['centro', 'casco viejo', 'el prado', 'prado', 'plaza murillo'], rentBobM2: 35, anticreticoUsdM2: 420 },
  { name: 'San Pedro', city: 'La Paz', lat: -16.5040, lng: -68.1370, aliases: ['san pedro'], rentBobM2: 32, anticreticoUsdM2: 400 },
  { name: 'Sopocachi', city: 'La Paz', lat: -16.5100, lng: -68.1270, aliases: ['sopocachi', 'plaza abaroa', 'av 6 de agosto', '20 de octubre'], rentBobM2: 45, anticreticoUsdM2: 550 },
  { name: 'Miraflores', city: 'La Paz', lat: -16.4980, lng: -68.1210, aliases: ['miraflores', 'estadio', 'av busch', 'hospital de clinicas'], rentBobM2: 38, anticreticoUsdM2: 460 },
  { name: 'Villa Fátima', city: 'La Paz', lat: -16.4840, lng: -68.1150, aliases: ['villa fatima', 'fatima'], rentBobM2: 28, anticreticoUsdM2: 330 },
  { name: 'Villa Copacabana', city: 'La Paz', lat: -16.4940, lng: -68.1090, aliases: ['villa copacabana', 'copacabana'], rentBobM2: 26, anticreticoUsdM2: 310 },
  { name: 'San Jorge', city: 'La Paz', lat: -16.5160, lng: -68.1220, aliases: ['san jorge'], rentBobM2: 48, anticreticoUsdM2: 580 },
  { name: 'Alto Obrajes', city: 'La Paz', lat: -16.5230, lng: -68.1140, aliases: ['alto obrajes'], rentBobM2: 30, anticreticoUsdM2: 360 },
  { name: 'Obrajes', city: 'La Paz', lat: -16.5280, lng: -68.1060, aliases: ['obrajes'], rentBobM2: 42, anticreticoUsdM2: 520 },
  { name: 'Bolognia', city: 'La Paz', lat: -16.5290, lng: -68.0960, aliases: ['bolognia'], rentBobM2: 38, anticreticoUsdM2: 470 },
  { name: 'Irpavi', city: 'La Paz', lat: -16.5250, lng: -68.0850, aliases: ['irpavi'], rentBobM2: 44, anticreticoUsdM2: 560 },
  { name: 'Següencoma', city: 'La Paz', lat: -16.5370, lng: -68.0920, aliases: ['seguencoma'], rentBobM2: 46, anticreticoUsdM2: 600 },
  { name: 'Calacoto', city: 'La Paz', lat: -16.5410, lng: -68.0780, aliases: ['calacoto'], rentBobM2: 60, anticreticoUsdM2: 750 },
  { name: 'San Miguel', city: 'La Paz', lat: -16.5405, lng: -68.0755, aliases: ['san miguel'], rentBobM2: 62, anticreticoUsdM2: 780 },
  { name: 'Achumani', city: 'La Paz', lat: -16.5340, lng: -68.0700, aliases: ['achumani'], rentBobM2: 55, anticreticoUsdM2: 700 },
  { name: 'Los Pinos', city: 'La Paz', lat: -16.5460, lng: -68.0710, aliases: ['los pinos'], rentBobM2: 52, anticreticoUsdM2: 650 },
  { name: 'Cota Cota', city: 'La Paz', lat: -16.5390, lng: -68.0650, aliases: ['cota cota', 'campus umsa cota cota'], rentBobM2: 45, anticreticoUsdM2: 560 },
  { name: 'Pura Pura', city: 'La Paz', lat: -16.4870, lng: -68.1430, aliases: ['pura pura'], rentBobM2: 24, anticreticoUsdM2: 290 },
  { name: 'Max Paredes', city: 'La Paz', lat: -16.4900, lng: -68.1450, aliases: ['max paredes', 'gran poder', 'el tejar', 'tejar'], rentBobM2: 26, anticreticoUsdM2: 300 },
  { name: 'Tembladerani', city: 'La Paz', lat: -16.5070, lng: -68.1430, aliases: ['tembladerani'], rentBobM2: 25, anticreticoUsdM2: 290 },
  { name: 'Ciudad Satélite', city: 'El Alto', lat: -16.5280, lng: -68.1580, aliases: ['ciudad satelite', 'satelite'], rentBobM2: 20, anticreticoUsdM2: 230 },
  { name: 'Ceja', city: 'El Alto', lat: -16.5030, lng: -68.1640, aliases: ['ceja', 'la ceja', 'ceja de el alto'], rentBobM2: 19, anticreticoUsdM2: 220 },
  { name: 'Villa Dolores', city: 'El Alto', lat: -16.5080, lng: -68.1670, aliases: ['villa dolores'], rentBobM2: 18, anticreticoUsdM2: 210 },
  { name: 'Villa Adela', city: 'El Alto', lat: -16.5180, lng: -68.1990, aliases: ['villa adela', 'adela'], rentBobM2: 16, anticreticoUsdM2: 190 },
  { name: 'Río Seco', city: 'El Alto', lat: -16.4870, lng: -68.1980, aliases: ['rio seco'], rentBobM2: 14, anticreticoUsdM2: 170 },
];

/** Agrupaciones coloquiales de zonas ("Zona Sur"). */
export const ZONE_GROUPS: Record<string, string[]> = {
  'Zona Sur': ['Calacoto', 'San Miguel', 'Achumani', 'Los Pinos', 'Cota Cota', 'Irpavi', 'Obrajes', 'Següencoma', 'Bolognia'],
};

export const DEFAULT_ZONE_REF = { rentBobM2: 30, anticreticoUsdM2: 360 };

export function findZone(text: string): ZoneInfo | undefined {
  const t = (text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  // Prioriza alias más largos ("alto obrajes" antes que "obrajes")
  const candidates = ZONES.flatMap((z) => z.aliases.map((a) => ({ z, a }))).sort(
    (x, y) => y.a.length - x.a.length,
  );
  return candidates.find(({ a }) => new RegExp(`(^|[^a-z])${a}([^a-z]|$)`).test(t))?.z;
}
