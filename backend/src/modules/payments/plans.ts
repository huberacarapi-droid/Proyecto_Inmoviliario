import { PublicationPlan } from '../../common/enums';

export interface PlanInfo {
  code: PublicationPlan;
  name: string;
  price: number;
  currency: 'BOB';
  days: number;
  maxPhotos: number;
  maxPanoramas: number;
  floorPlan: boolean;
  model3d: boolean;
  featured: boolean;
  features: string[];
}

/** Tarifas referenciales del modelo de negocio (documento del proyecto, sección 6). */
export const PLANS: Record<PublicationPlan, PlanInfo> = {
  [PublicationPlan.SIMPLE]: {
    code: PublicationPlan.SIMPLE,
    name: 'Publicación Simple',
    price: 20,
    currency: 'BOB',
    days: 30,
    maxPhotos: 8,
    maxPanoramas: 0,
    floorPlan: false,
    model3d: false,
    featured: false,
    features: ['Hasta 8 fotos', 'Pin en el mapa', 'Beneficios del entorno con IA', 'Vigencia 30 días'],
  },
  [PublicationPlan.TOUR360]: {
    code: PublicationPlan.TOUR360,
    name: 'Recorrido 360° + Plano',
    price: 50,
    currency: 'BOB',
    days: 45,
    maxPhotos: 15,
    maxPanoramas: 6,
    floorPlan: true,
    model3d: false,
    featured: false,
    features: ['Hasta 15 fotos', 'Hasta 6 fotos 360°', 'Plano esquemático del sitio', 'Vigencia 45 días'],
  },
  [PublicationPlan.MODEL3D]: {
    code: PublicationPlan.MODEL3D,
    name: 'Modelo 3D Premium',
    price: 95,
    currency: 'BOB',
    days: 60,
    maxPhotos: 25,
    maxPanoramas: 10,
    floorPlan: true,
    model3d: true,
    featured: true,
    features: [
      'Hasta 25 fotos',
      'Hasta 10 fotos 360°',
      'Plano + modelo 3D interactivo',
      'Destacado en resultados',
      'Vigencia 60 días',
    ],
  },
};

export const AD_FREE_PASS = { name: 'Pase sin anuncios', price: 10, currency: 'BOB' as const, days: 7 };
