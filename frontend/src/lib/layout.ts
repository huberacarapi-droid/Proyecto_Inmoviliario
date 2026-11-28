import type { PropertyType } from '@/types';

export interface Room {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'living' | 'kitchen' | 'bedroom' | 'bath' | 'hall' | 'garage';
}

export interface Layout {
  width: number;
  depth: number;
  rooms: Room[];
}

/**
 * Genera un plano esquemático proporcional a partir de las características
 * del inmueble (dormitorios, baños, superficie). Se usa como plano del sitio
 * y como base del modelo 3D cuando el propietario no sube archivos propios.
 */
export function generateLayout(opts: {
  bedrooms: number;
  bathrooms: number;
  areaM2?: number;
  type: PropertyType;
  hasGarage?: boolean;
}): Layout {
  const beds = Math.max(1, Math.min(opts.bedrooms || 1, 5));
  const baths = Math.max(1, Math.min(opts.bathrooms || 1, 3));
  const area = opts.areaM2 && opts.areaM2 > 10 ? opts.areaM2 : 40 + beds * 18;

  if (opts.type === 'CUARTO') {
    const s = Math.sqrt(area);
    return {
      width: s,
      depth: s,
      rooms: [
        { name: 'Dormitorio', x: 0, y: 0, w: s * 0.72, h: s, kind: 'bedroom' },
        { name: 'Baño', x: s * 0.72, y: 0, w: s * 0.28, h: s * 0.5, kind: 'bath' },
        { name: 'Ingreso', x: s * 0.72, y: s * 0.5, w: s * 0.28, h: s * 0.5, kind: 'hall' },
      ],
    };
  }

  const width = Math.sqrt(area * 1.35);
  const depth = area / width;
  const rooms: Room[] = [];
  const frontH = depth * 0.45;
  const backH = depth - frontH;

  // Zona social (frente): sala-comedor + cocina (+ garaje)
  const kitchenW = width * 0.32;
  if (opts.type === 'MONOAMBIENTE') {
    rooms.push({ name: 'Ambiente integrado', x: 0, y: 0, w: width - kitchenW, h: depth * 0.7, kind: 'living' });
    rooms.push({ name: 'Cocineta', x: width - kitchenW, y: 0, w: kitchenW, h: depth * 0.4, kind: 'kitchen' });
    rooms.push({ name: 'Baño', x: width - kitchenW, y: depth * 0.4, w: kitchenW, h: depth * 0.3, kind: 'bath' });
    rooms.push({ name: 'Balcón', x: 0, y: depth * 0.7, w: width, h: depth * 0.3, kind: 'hall' });
    return { width, depth, rooms };
  }
  rooms.push({ name: 'Sala - Comedor', x: 0, y: 0, w: width - kitchenW, h: frontH, kind: 'living' });
  rooms.push({ name: 'Cocina', x: width - kitchenW, y: 0, w: kitchenW, h: frontH, kind: 'kitchen' });

  // Zona privada (fondo): pasillo + dormitorios + baños
  const hallH = backH * 0.18;
  rooms.push({ name: 'Pasillo', x: 0, y: frontH, w: width, h: hallH, kind: 'hall' });
  const privY = frontH + hallH;
  const privH = backH - hallH;
  const units = beds * 2 + baths;
  const unitW = width / units;
  let x = 0;
  for (let i = 0; i < beds; i++) {
    rooms.push({ name: i === 0 ? 'Dormitorio principal' : `Dormitorio ${i + 1}`, x, y: privY, w: unitW * 2, h: privH, kind: 'bedroom' });
    x += unitW * 2;
    if (i < baths) {
      rooms.push({ name: i === 0 ? 'Baño' : `Baño ${i + 1}`, x, y: privY, w: unitW, h: privH, kind: 'bath' });
      x += unitW;
    }
  }
  for (let j = beds; j < baths; j++) {
    rooms.push({ name: `Baño ${j + 1}`, x, y: privY, w: unitW, h: privH, kind: 'bath' });
    x += unitW;
  }
  return { width, depth, rooms };
}

export const ROOM_COLORS: Record<Room['kind'], string> = {
  living: '#FDE2CF',
  kitchen: '#CDEFF6',
  bedroom: '#D6DFEC',
  bath: '#E0F2FE',
  hall: '#F1F5F9',
  garage: '#E5E7EB',
};
