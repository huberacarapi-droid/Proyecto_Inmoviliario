import {
  Bus,
  CableCar,
  GraduationCap,
  Hospital,
  Landmark,
  School,
  ShoppingBasket,
  Trees,
  type LucideIcon,
} from 'lucide-react';
import type { MediaType, Modality, PaymentStatus, PlaceCategory, Plan, PropertyStatus, PropertyType, VisitStatus } from '@/types';

export const MODALITY_LABEL: Record<Modality, string> = {
  ALQUILER: 'Alquiler',
  ANTICRETICO: 'Anticrético',
};

export const TYPE_LABEL: Record<PropertyType, string> = {
  DEPARTAMENTO: 'Departamento',
  CASA: 'Casa',
  CUARTO: 'Cuarto',
  MONOAMBIENTE: 'Monoambiente',
};

export const PLAN_LABEL: Record<Plan, string> = {
  SIMPLE: 'Simple',
  TOUR360: '360° + Plano',
  MODEL3D: 'Modelo 3D',
};

export const STATUS_META: Record<PropertyStatus, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Borrador', tone: 'slate' },
  PENDING_PAYMENT: { label: 'Pago pendiente', tone: 'amber' },
  ACTIVE: { label: 'Publicado', tone: 'green' },
  PAUSED: { label: 'Pausado', tone: 'blue' },
  EXPIRED: { label: 'Vencido', tone: 'red' },
  RENTED: { label: 'Ocupado', tone: 'navy' },
  BLOCKED: { label: 'Bloqueado', tone: 'red' },
};

export const PAYMENT_META: Record<PaymentStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Pendiente', tone: 'amber' },
  IN_REVIEW: { label: 'En revisión', tone: 'blue' },
  PAID: { label: 'Pagado', tone: 'green' },
  REJECTED: { label: 'Rechazado', tone: 'red' },
  CANCELLED: { label: 'Cancelado', tone: 'slate' },
};

export const VISIT_META: Record<VisitStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Pendiente', tone: 'amber' },
  ACCEPTED: { label: 'Confirmada', tone: 'green' },
  REJECTED: { label: 'Rechazada', tone: 'red' },
  CANCELLED: { label: 'Cancelada', tone: 'slate' },
  COMPLETED: { label: 'Realizada', tone: 'navy' },
};

export type Tone = 'slate' | 'green' | 'amber' | 'red' | 'blue' | 'navy' | 'orange' | 'cyan';

export const PLACE_META: Record<PlaceCategory, { label: string; icon: LucideIcon; color: string }> = {
  UNIVERSITY: { label: 'Universidades', icon: GraduationCap, color: '#7C3AED' },
  SCHOOL: { label: 'Colegios', icon: School, color: '#2563EB' },
  HEALTH: { label: 'Salud', icon: Hospital, color: '#DC2626' },
  CABLE_CAR: { label: 'Teleférico', icon: CableCar, color: '#1598B5' },
  TRANSPORT: { label: 'Transporte', icon: Bus, color: '#0D9488' },
  MARKET: { label: 'Mercados', icon: ShoppingBasket, color: '#E86A17' },
  PARK: { label: 'Parques', icon: Trees, color: '#16A34A' },
  BANK: { label: 'Bancos', icon: Landmark, color: '#475569' },
};

export const MEDIA_LABEL: Record<MediaType, string> = {
  PHOTO: 'Foto',
  PANORAMA: 'Foto 360°',
  FLOOR_PLAN: 'Plano',
  MODEL_3D: 'Modelo 3D',
};

export const ZONES: { name: string; city: 'La Paz' | 'El Alto'; lat: number; lng: number }[] = [
  { name: 'Centro', city: 'La Paz', lat: -16.499, lng: -68.134 },
  { name: 'San Pedro', city: 'La Paz', lat: -16.504, lng: -68.137 },
  { name: 'Sopocachi', city: 'La Paz', lat: -16.51, lng: -68.127 },
  { name: 'Miraflores', city: 'La Paz', lat: -16.498, lng: -68.121 },
  { name: 'Villa Fátima', city: 'La Paz', lat: -16.484, lng: -68.115 },
  { name: 'Villa Copacabana', city: 'La Paz', lat: -16.494, lng: -68.109 },
  { name: 'San Jorge', city: 'La Paz', lat: -16.516, lng: -68.122 },
  { name: 'Alto Obrajes', city: 'La Paz', lat: -16.523, lng: -68.114 },
  { name: 'Obrajes', city: 'La Paz', lat: -16.528, lng: -68.106 },
  { name: 'Bolognia', city: 'La Paz', lat: -16.529, lng: -68.096 },
  { name: 'Irpavi', city: 'La Paz', lat: -16.525, lng: -68.085 },
  { name: 'Següencoma', city: 'La Paz', lat: -16.537, lng: -68.092 },
  { name: 'Calacoto', city: 'La Paz', lat: -16.541, lng: -68.078 },
  { name: 'San Miguel', city: 'La Paz', lat: -16.5405, lng: -68.0755 },
  { name: 'Achumani', city: 'La Paz', lat: -16.534, lng: -68.07 },
  { name: 'Los Pinos', city: 'La Paz', lat: -16.546, lng: -68.071 },
  { name: 'Cota Cota', city: 'La Paz', lat: -16.539, lng: -68.065 },
  { name: 'Pura Pura', city: 'La Paz', lat: -16.487, lng: -68.143 },
  { name: 'Max Paredes', city: 'La Paz', lat: -16.49, lng: -68.145 },
  { name: 'Tembladerani', city: 'La Paz', lat: -16.507, lng: -68.143 },
  { name: 'Ciudad Satélite', city: 'El Alto', lat: -16.528, lng: -68.158 },
  { name: 'Ceja', city: 'El Alto', lat: -16.503, lng: -68.164 },
  { name: 'Villa Dolores', city: 'El Alto', lat: -16.508, lng: -68.167 },
  { name: 'Villa Adela', city: 'El Alto', lat: -16.518, lng: -68.199 },
  { name: 'Río Seco', city: 'El Alto', lat: -16.487, lng: -68.198 },
];

export const MAP_CENTER: [number, number] = [
  Number(import.meta.env.VITE_MAP_LAT ?? -16.51),
  Number(import.meta.env.VITE_MAP_LNG ?? -68.125),
];

export const AMENITIES = [
  'Balcón', 'Terraza', 'Ascensor', 'Portero', 'Seguridad 24h', 'Cocina equipada', 'Lavandería',
  'Calefacción', 'Jardín', 'Parrillero', 'Gimnasio', 'Internet', 'Depósito', 'Vista panorámica',
];
