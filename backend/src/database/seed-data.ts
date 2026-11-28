import { Currency, Modality, PlaceCategory, PropertyType, PublicationPlan } from '../common/enums';

/**
 * Datos de demostración. Las coordenadas son APROXIMADAS y sirven para el MVP;
 * en producción active OVERPASS_ENABLED=true para usar datos reales de OpenStreetMap.
 */
export const PLACES: { name: string; category: PlaceCategory; lat: number; lng: number }[] = [
  // Universidades
  { name: 'UMSA — Monoblock Central', category: PlaceCategory.UNIVERSITY, lat: -16.5045, lng: -68.1300 },
  { name: 'UMSA — Facultad de Medicina', category: PlaceCategory.UNIVERSITY, lat: -16.5012, lng: -68.1228 },
  { name: 'UMSA — Campus Cota Cota', category: PlaceCategory.UNIVERSITY, lat: -16.5385, lng: -68.0660 },
  { name: 'Universidad Católica Boliviana', category: PlaceCategory.UNIVERSITY, lat: -16.5235, lng: -68.1115 },
  { name: 'Escuela Militar de Ingeniería', category: PlaceCategory.UNIVERSITY, lat: -16.5215, lng: -68.0875 },
  { name: 'Universidad Pública de El Alto (UPEA)', category: PlaceCategory.UNIVERSITY, lat: -16.4920, lng: -68.1890 },
  // Teleférico
  { name: 'Teleférico — Estación Central (Línea Roja)', category: PlaceCategory.CABLE_CAR, lat: -16.4910, lng: -68.1440 },
  { name: 'Teleférico — Estación Prado (Línea Celeste)', category: PlaceCategory.CABLE_CAR, lat: -16.5030, lng: -68.1310 },
  { name: 'Teleférico — Estación Sopocachi (Línea Amarilla)', category: PlaceCategory.CABLE_CAR, lat: -16.5150, lng: -68.1285 },
  { name: 'Teleférico — Estación Libertador (Línea Amarilla/Verde)', category: PlaceCategory.CABLE_CAR, lat: -16.5250, lng: -68.1130 },
  { name: 'Teleférico — Estación Irpavi (Línea Verde)', category: PlaceCategory.CABLE_CAR, lat: -16.5300, lng: -68.0870 },
  { name: 'Teleférico — Estación Villarroel (Línea Blanca)', category: PlaceCategory.CABLE_CAR, lat: -16.4890, lng: -68.1150 },
  { name: 'Teleférico — Estación 16 de Julio (Línea Roja)', category: PlaceCategory.CABLE_CAR, lat: -16.4960, lng: -68.1660 },
  { name: 'Teleférico — Estación Ciudad Satélite (Línea Plateada)', category: PlaceCategory.CABLE_CAR, lat: -16.5260, lng: -68.1600 },
  // Salud
  { name: 'Hospital de Clínicas', category: PlaceCategory.HEALTH, lat: -16.5010, lng: -68.1205 },
  { name: 'Hospital del Niño', category: PlaceCategory.HEALTH, lat: -16.5003, lng: -68.1218 },
  { name: 'Hospital Obrero', category: PlaceCategory.HEALTH, lat: -16.4990, lng: -68.1180 },
  { name: 'Hospital Arco Iris', category: PlaceCategory.HEALTH, lat: -16.4870, lng: -68.1140 },
  { name: 'Centro de Salud Sopocachi', category: PlaceCategory.HEALTH, lat: -16.5095, lng: -68.1255 },
  { name: 'Clínica Zona Sur', category: PlaceCategory.HEALTH, lat: -16.5420, lng: -68.0800 },
  { name: 'Hospital Municipal Los Pinos', category: PlaceCategory.HEALTH, lat: -16.5470, lng: -68.0700 },
  { name: 'Centro de Salud Obrajes', category: PlaceCategory.HEALTH, lat: -16.5285, lng: -68.1050 },
  { name: 'Hospital Municipal Satélite', category: PlaceCategory.HEALTH, lat: -16.5290, lng: -68.1560 },
  { name: 'Centro de Salud Villa Adela', category: PlaceCategory.HEALTH, lat: -16.5185, lng: -68.1980 },
  // Colegios
  { name: 'Colegio San Calixto', category: PlaceCategory.SCHOOL, lat: -16.4975, lng: -68.1365 },
  { name: 'Unidad Educativa Ayacucho', category: PlaceCategory.SCHOOL, lat: -16.4982, lng: -68.1322 },
  { name: 'Colegio Don Bosco', category: PlaceCategory.SCHOOL, lat: -16.5070, lng: -68.1290 },
  { name: 'Unidad Educativa Sopocachi', category: PlaceCategory.SCHOOL, lat: -16.5118, lng: -68.1248 },
  { name: 'Unidad Educativa Miraflores', category: PlaceCategory.SCHOOL, lat: -16.4968, lng: -68.1195 },
  { name: 'Unidad Educativa Villa Fátima', category: PlaceCategory.SCHOOL, lat: -16.4850, lng: -68.1160 },
  { name: 'Colegio Alemán Mariscal Braun', category: PlaceCategory.SCHOOL, lat: -16.5450, lng: -68.0830 },
  { name: 'Unidad Educativa Calacoto', category: PlaceCategory.SCHOOL, lat: -16.5395, lng: -68.0770 },
  { name: 'Unidad Educativa Achumani', category: PlaceCategory.SCHOOL, lat: -16.5330, lng: -68.0715 },
  { name: 'Unidad Educativa Obrajes', category: PlaceCategory.SCHOOL, lat: -16.5268, lng: -68.1075 },
  { name: 'Unidad Educativa Ciudad Satélite', category: PlaceCategory.SCHOOL, lat: -16.5270, lng: -68.1570 },
  { name: 'Unidad Educativa Villa Adela', category: PlaceCategory.SCHOOL, lat: -16.5170, lng: -68.1995 },
  // Mercados
  { name: 'Mercado Rodríguez', category: PlaceCategory.MARKET, lat: -16.5040, lng: -68.1395 },
  { name: 'Mercado Camacho', category: PlaceCategory.MARKET, lat: -16.4985, lng: -68.1310 },
  { name: 'Mercado Lanza', category: PlaceCategory.MARKET, lat: -16.4955, lng: -68.1375 },
  { name: 'Mercado Sopocachi', category: PlaceCategory.MARKET, lat: -16.5105, lng: -68.1265 },
  { name: 'Mercado Miraflores', category: PlaceCategory.MARKET, lat: -16.4995, lng: -68.1225 },
  { name: 'Mercado Villa Fátima', category: PlaceCategory.MARKET, lat: -16.4845, lng: -68.1145 },
  { name: 'Mercado Achumani', category: PlaceCategory.MARKET, lat: -16.5345, lng: -68.0710 },
  { name: 'Supermercado Calacoto', category: PlaceCategory.MARKET, lat: -16.5410, lng: -68.0790 },
  { name: 'Feria 16 de Julio', category: PlaceCategory.MARKET, lat: -16.4950, lng: -68.1700 },
  { name: 'Mercado Satélite', category: PlaceCategory.MARKET, lat: -16.5275, lng: -68.1595 },
  // Transporte
  { name: 'Parada PumaKatari — Plaza Abaroa', category: PlaceCategory.TRANSPORT, lat: -16.5105, lng: -68.1285 },
  { name: 'Parada Av. Busch', category: PlaceCategory.TRANSPORT, lat: -16.4970, lng: -68.1200 },
  { name: 'Terminal de Buses La Paz', category: PlaceCategory.TRANSPORT, lat: -16.4895, lng: -68.1405 },
  { name: 'Parada Plaza San Pedro', category: PlaceCategory.TRANSPORT, lat: -16.5045, lng: -68.1365 },
  { name: 'Parada Villa Fátima', category: PlaceCategory.TRANSPORT, lat: -16.4835, lng: -68.1155 },
  { name: 'Parada Obrajes Calle 10', category: PlaceCategory.TRANSPORT, lat: -16.5275, lng: -68.1065 },
  { name: 'Parada Calacoto Calle 21', category: PlaceCategory.TRANSPORT, lat: -16.5420, lng: -68.0770 },
  { name: 'Parada Achumani', category: PlaceCategory.TRANSPORT, lat: -16.5335, lng: -68.0695 },
  { name: 'Parada Irpavi', category: PlaceCategory.TRANSPORT, lat: -16.5245, lng: -68.0855 },
  { name: 'Parada La Ceja', category: PlaceCategory.TRANSPORT, lat: -16.5035, lng: -68.1635 },
  { name: 'Parada Ciudad Satélite', category: PlaceCategory.TRANSPORT, lat: -16.5285, lng: -68.1585 },
  { name: 'Parada Villa Adela', category: PlaceCategory.TRANSPORT, lat: -16.5175, lng: -68.1985 },
  // Parques
  { name: 'Parque Urbano Central', category: PlaceCategory.PARK, lat: -16.5020, lng: -68.1250 },
  { name: 'Mirador Laikakota', category: PlaceCategory.PARK, lat: -16.5028, lng: -68.1238 },
  { name: 'Plaza Abaroa', category: PlaceCategory.PARK, lat: -16.5108, lng: -68.1278 },
  { name: 'Plaza Humboldt', category: PlaceCategory.PARK, lat: -16.5415, lng: -68.0790 },
  { name: 'Plaza Triangular', category: PlaceCategory.PARK, lat: -16.4985, lng: -68.1215 },
];

const U = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=70`;

export const PHOTO_SETS: string[][] = [
  [U('1502672260266-1c1ef2d93688'), U('1484154218962-a197022b5858'), U('1505691938895-1758d7feb511'), U('1552321554-5fefe8c9ef14')],
  [U('1522708323590-d24dbb6b0267'), U('1556909114-f6e7ad7d3136'), U('1540518614846-7eded433c457'), U('1507089947368-19c1da9775ae')],
  [U('1560448204-e02f11c3d0e2'), U('1493809842364-78817add7ffb'), U('1595526114035-0d45ed16cfbf'), U('1584622650111-993a426fbf0a')],
  [U('1512917774080-9991f1c4c750'), U('1600607687939-ce8a6c25118c'), U('1586023492125-27b2c045efd7'), U('1600585154340-be6161a56a0c')],
  [U('1568605114967-8130f3a36994'), U('1554995207-c18c203602cb'), U('1616594039964-ae9021a400a0'), U('1600596542815-ffad4c1539a9')],
  [U('1570129477492-45c003edd2be'), U('1536376072261-38c75010e6c9'), U('1513694203232-719a280e022f'), U('1600566753190-17f0baa2a6c3')],
];

export const PANORAMAS = ['/demo/pano-sala.jpg', '/demo/pano-dormitorio.jpg', '/demo/pano-cocina.jpg'];

export interface SeedProperty {
  title: string;
  zone: string;
  street: string;
  modality: Modality;
  type: PropertyType;
  price: number;
  currency: Currency;
  bedrooms: number;
  bathrooms: number;
  area: number;
  pets: boolean;
  garage: boolean;
  furnished?: boolean;
  services?: boolean;
  plan: PublicationPlan;
  owner: number;
  amenities: string[];
  highlight: string;
}

const A = Modality.ALQUILER;
const X = Modality.ANTICRETICO;
const D = PropertyType.DEPARTAMENTO;
const C = PropertyType.CASA;
const Q = PropertyType.CUARTO;
const M = PropertyType.MONOAMBIENTE;
const S = PublicationPlan.SIMPLE;
const T = PublicationPlan.TOUR360;
const P = PublicationPlan.MODEL3D;

export const PROPERTIES: SeedProperty[] = [
  { title: 'Departamento luminoso a pasos de la Plaza Abaroa', zone: 'Sopocachi', street: 'Calle Belisario Salinas', modality: A, type: D, price: 3200, currency: Currency.BOB, bedrooms: 2, bathrooms: 2, area: 85, pets: true, garage: true, plan: P, owner: 0, amenities: ['Balcón', 'Cocina equipada', 'Ascensor', 'Portero'], highlight: 'vista a la ciudad y mucha luz natural todo el día' },
  { title: 'Monoambiente moderno ideal para estudiantes UMSA', zone: 'Sopocachi', street: 'Av. 20 de Octubre', modality: A, type: M, price: 1600, currency: Currency.BOB, bedrooms: 1, bathrooms: 1, area: 34, pets: false, garage: false, furnished: true, services: true, plan: T, owner: 1, amenities: ['Amoblado', 'Internet incluido', 'Lavandería'], highlight: 'a 8 minutos caminando del Monoblock Central' },
  { title: 'Anticrético amplio con garaje en Sopocachi Alto', zone: 'Sopocachi', street: 'Calle Rosendo Gutiérrez', modality: X, type: D, price: 42000, currency: Currency.USD, bedrooms: 3, bathrooms: 2, area: 110, pets: true, garage: true, plan: T, owner: 0, amenities: ['Garaje cubierto', 'Terraza', 'Depósito'], highlight: 'edificio seguro con portería 24 horas' },
  { title: 'Cuarto independiente con baño privado en Miraflores', zone: 'Miraflores', street: 'Av. Saavedra', modality: A, type: Q, price: 750, currency: Currency.BOB, bedrooms: 1, bathrooms: 1, area: 18, pets: false, garage: false, services: true, plan: S, owner: 1, amenities: ['Baño privado', 'Agua caliente'], highlight: 'cerca de la Facultad de Medicina y el Hospital de Clínicas' },
  { title: 'Departamento familiar frente al Estadio', zone: 'Miraflores', street: 'Av. Busch', modality: A, type: D, price: 2800, currency: Currency.BOB, bedrooms: 3, bathrooms: 2, area: 95, pets: true, garage: false, plan: T, owner: 0, amenities: ['Sala comedor amplia', 'Lavandería', 'Ascensor'], highlight: 'colegios, mercado y transporte a una cuadra' },
  { title: 'Anticrético en Miraflores cerca del Parque Urbano', zone: 'Miraflores', street: 'Calle Díaz Romero', modality: X, type: D, price: 30000, currency: Currency.USD, bedrooms: 2, bathrooms: 1, area: 72, pets: false, garage: true, plan: S, owner: 1, amenities: ['Garaje', 'Cocina amoblada'], highlight: 'zona tranquila y bien iluminada' },
  { title: 'Monoambiente equipado en el Centro', zone: 'Centro', street: 'Calle Comercio', modality: A, type: M, price: 1400, currency: Currency.BOB, bedrooms: 1, bathrooms: 1, area: 30, pets: false, garage: false, furnished: true, plan: S, owner: 0, amenities: ['Amoblado', 'Seguridad 24h'], highlight: 'a dos cuadras del Prado y de la Línea Celeste' },
  { title: 'Departamento clásico restaurado en San Pedro', zone: 'San Pedro', street: 'Calle Colombia', modality: A, type: D, price: 2200, currency: Currency.BOB, bedrooms: 2, bathrooms: 1, area: 70, pets: true, garage: false, plan: S, owner: 1, amenities: ['Techos altos', 'Patio compartido'], highlight: 'frente al Mercado Rodríguez con todo a mano' },
  { title: 'Casa con jardín en Calacoto para familia', zone: 'Calacoto', street: 'Calle 18', modality: A, type: C, price: 7500, currency: Currency.BOB, bedrooms: 4, bathrooms: 3, area: 220, pets: true, garage: true, plan: P, owner: 0, amenities: ['Jardín', 'Parrillero', 'Garaje doble', 'Calefacción'], highlight: 'barrio residencial cerca del Colegio Alemán' },
  { title: 'Departamento ejecutivo en San Miguel', zone: 'San Miguel', street: 'Calle Montenegro', modality: A, type: D, price: 5200, currency: Currency.BOB, bedrooms: 2, bathrooms: 2, area: 92, pets: false, garage: true, furnished: true, plan: P, owner: 1, amenities: ['Gimnasio', 'Amoblado', 'Ascensor', 'Churrasquera'], highlight: 'a pasos de restaurantes, bancos y supermercados' },
  { title: 'Anticrético premium con vista al Illimani', zone: 'Achumani', street: 'Calle 12 de Achumani', modality: X, type: D, price: 65000, currency: Currency.USD, bedrooms: 3, bathrooms: 3, area: 140, pets: true, garage: true, plan: P, owner: 0, amenities: ['Vista panorámica', 'Garaje', 'Áreas verdes'], highlight: 'condominio cerrado con áreas verdes' },
  { title: 'Departamento acogedor en Los Pinos', zone: 'Los Pinos', street: 'Av. José Aguirre Acha', modality: A, type: D, price: 3800, currency: Currency.BOB, bedrooms: 2, bathrooms: 2, area: 78, pets: true, garage: true, plan: T, owner: 1, amenities: ['Balcón', 'Garaje'], highlight: 'cerca del Hospital Municipal Los Pinos' },
  { title: 'Cuarto para universitario cerca del Campus Cota Cota', zone: 'Cota Cota', street: 'Calle 27 de Cota Cota', modality: A, type: Q, price: 850, currency: Currency.BOB, bedrooms: 1, bathrooms: 1, area: 16, pets: false, garage: false, furnished: true, services: true, plan: S, owner: 0, amenities: ['Amoblado', 'Internet', 'Servicios incluidos'], highlight: 'a 5 minutos del Campus UMSA Cota Cota' },
  { title: 'Departamento nuevo en Obrajes con garaje', zone: 'Obrajes', street: 'Calle 9 de Obrajes', modality: A, type: D, price: 3500, currency: Currency.BOB, bedrooms: 2, bathrooms: 2, area: 80, pets: false, garage: true, plan: T, owner: 1, amenities: ['Estreno', 'Garaje', 'Ascensor'], highlight: 'a minutos de la Universidad Católica' },
  { title: 'Anticrético en Obrajes, ideal para pareja', zone: 'Obrajes', street: 'Av. Hernando Siles', modality: X, type: D, price: 35000, currency: Currency.USD, bedrooms: 2, bathrooms: 1, area: 68, pets: true, garage: false, plan: S, owner: 0, amenities: ['Lavandería', 'Seguridad'], highlight: 'transporte directo al centro y la zona sur' },
  { title: 'Casa amplia en Irpavi con patio', zone: 'Irpavi', street: 'Calle 2 de Irpavi', modality: X, type: C, price: 80000, currency: Currency.USD, bedrooms: 4, bathrooms: 3, area: 200, pets: true, garage: true, plan: T, owner: 1, amenities: ['Patio', 'Garaje', 'Depósito'], highlight: 'cerca de la estación Irpavi de la Línea Verde' },
  { title: 'Departamento económico en Villa Fátima', zone: 'Villa Fátima', street: 'Av. de las Américas', modality: A, type: D, price: 1900, currency: Currency.BOB, bedrooms: 2, bathrooms: 1, area: 65, pets: true, garage: false, plan: S, owner: 0, amenities: ['Lavandería', 'Terraza compartida'], highlight: 'mercado, colegio y hospital Arco Iris cercanos' },
  { title: 'Anticrético accesible en Villa Fátima', zone: 'Villa Fátima', street: 'Calle Tumusla', modality: X, type: D, price: 18000, currency: Currency.USD, bedrooms: 2, bathrooms: 1, area: 60, pets: false, garage: true, plan: S, owner: 1, amenities: ['Garaje'], highlight: 'excelente opción para primera vivienda' },
  { title: 'Departamento en Ciudad Satélite con garaje', zone: 'Ciudad Satélite', street: 'Av. Satélite', modality: A, type: D, price: 1500, currency: Currency.BOB, bedrooms: 2, bathrooms: 1, area: 75, pets: true, garage: true, plan: T, owner: 0, amenities: ['Garaje', 'Patio'], highlight: 'cerca de la Línea Plateada del teleférico' },
  { title: 'Anticrético de casa en Ciudad Satélite', zone: 'Ciudad Satélite', street: 'Calle 5 de Satélite', modality: X, type: C, price: 25000, currency: Currency.USD, bedrooms: 3, bathrooms: 2, area: 150, pets: true, garage: true, plan: S, owner: 1, amenities: ['Patio', 'Garaje', 'Lavandería'], highlight: 'zona residencial tranquila de El Alto' },
  { title: 'Cuarto económico en Villa Adela', zone: 'Villa Adela', street: 'Av. Bolivia', modality: A, type: Q, price: 450, currency: Currency.BOB, bedrooms: 1, bathrooms: 1, area: 15, pets: false, garage: false, services: true, plan: S, owner: 0, amenities: ['Servicios incluidos'], highlight: 'cerca de paradas de minibús y centro de salud' },
  { title: 'Departamento en La Ceja cerca del teleférico', zone: 'Ceja', street: 'Av. 6 de Marzo', modality: A, type: D, price: 1700, currency: Currency.BOB, bedrooms: 2, bathrooms: 1, area: 62, pets: false, garage: false, plan: S, owner: 1, amenities: ['Ascensor', 'Seguridad'], highlight: 'a pasos de la estación 16 de Julio' },
  { title: 'Departamento en Alto Obrajes con vista', zone: 'Alto Obrajes', street: 'Calle Las Retamas', modality: A, type: D, price: 2400, currency: Currency.BOB, bedrooms: 2, bathrooms: 1, area: 70, pets: true, garage: true, plan: T, owner: 0, amenities: ['Vista panorámica', 'Garaje'], highlight: 'acceso rápido a la Línea Amarilla' },
  { title: 'Monoambiente en Bolognia con servicios', zone: 'Bolognia', street: 'Calle 4 de Bolognia', modality: A, type: M, price: 1800, currency: Currency.BOB, bedrooms: 1, bathrooms: 1, area: 36, pets: true, garage: false, services: true, plan: S, owner: 1, amenities: ['Servicios incluidos', 'Jardín compartido'], highlight: 'ambiente tranquilo y seguro' },
];
