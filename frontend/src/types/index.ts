export type Role = 'TENANT' | 'OWNER' | 'ADMIN';
export type Modality = 'ALQUILER' | 'ANTICRETICO';
export type PropertyType = 'DEPARTAMENTO' | 'CASA' | 'CUARTO' | 'MONOAMBIENTE';
export type Currency = 'BOB' | 'USD';
export type Plan = 'SIMPLE' | 'TOUR360' | 'MODEL3D';
export type PropertyStatus = 'DRAFT' | 'PENDING_PAYMENT' | 'ACTIVE' | 'PAUSED' | 'EXPIRED' | 'RENTED' | 'BLOCKED';
export type MediaType = 'PHOTO' | 'PANORAMA' | 'FLOOR_PLAN' | 'MODEL_3D';
export type PlaceCategory = 'SCHOOL' | 'UNIVERSITY' | 'HEALTH' | 'TRANSPORT' | 'CABLE_CAR' | 'MARKET' | 'PARK' | 'BANK';
export type PaymentStatus = 'PENDING' | 'IN_REVIEW' | 'PAID' | 'REJECTED' | 'CANCELLED';
export type VisitStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  avatarUrl?: string;
  isVerified: boolean;
  isActive: boolean;
  adFreeUntil?: string | null;
  hasAdFreePass: boolean;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface Benefit {
  category: PlaceCategory;
  name: string;
  distanceM: number;
  walkMin: number;
  latitude: number;
  longitude: number;
}

export interface MediaItem {
  id?: string;
  type: MediaType;
  url: string;
  caption?: string;
  sortOrder?: number;
}

export interface PropertyCard {
  id: string;
  title: string;
  modality: Modality;
  propertyType: PropertyType;
  price: number;
  currency: Currency;
  city: string;
  zone: string;
  latitude: number;
  longitude: number;
  bedrooms: number;
  bathrooms: number;
  areaM2?: number;
  petsAllowed: boolean;
  hasGarage: boolean;
  furnished: boolean;
  plan: Plan;
  status: PropertyStatus;
  coverUrl?: string;
  publishedAt?: string;
  expiresAt?: string;
  viewsCount: number;
  unlocksCount: number;
  benefitCategories: PlaceCategory[];
  owner?: { id: string; fullName: string; isVerified: boolean };
  distanceKm?: number;
  ownerEmail?: string;
}

export interface PropertyDetail extends PropertyCard {
  description: string;
  amenities: string[];
  servicesIncluded: boolean;
  floor?: number;
  nearbyBenefits: Benefit[];
  photos: MediaItem[];
  unlocked: boolean;
  isOwner: boolean;
  address: string;
  contact: { fullName: string; phone?: string; email: string } | null;
  immersive: {
    hasPanoramas: boolean;
    hasFloorPlan: boolean;
    hasModel3d: boolean;
    panoramas: MediaItem[];
    floorPlans: MediaItem[];
    models: MediaItem[];
  };
  media?: MediaItem[];
  aiSuggestedPrice?: number;
}

export interface MapPin {
  id: string;
  latitude: number;
  longitude: number;
  price: number;
  currency: Currency;
  modality: Modality;
  title: string;
  coverUrl?: string;
  plan: Plan;
  verified: boolean;
}

export interface PlanInfo {
  code: Plan;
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

export interface Payment {
  id: string;
  reference: string;
  concept: 'PUBLICATION' | 'RENEWAL' | 'AD_FREE_PASS';
  plan?: Plan | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  qrPayload: string;
  receiptKey?: string;
  reviewNotes?: string;
  paidAt?: string;
  expiresAt: string;
  createdAt: string;
  planInfo?: PlanInfo | null;
  autoApprove?: boolean;
  merchant?: string;
  property?: { id: string; title: string } | null;
  user?: { id: string; fullName: string; email: string };
}

export interface SearchFilters {
  q?: string;
  modality?: Modality;
  propertyType?: PropertyType;
  city?: string;
  zone?: string;
  minPrice?: number;
  maxPrice?: number;
  currency?: Currency;
  bedrooms?: number;
  petsAllowed?: boolean;
  hasGarage?: boolean;
  furnished?: boolean;
  verifiedOnly?: boolean;
  nearCategory?: PlaceCategory;
  sort?: string;
  page?: number;
  limit?: number;
  bounds?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  reply: string;
  intent: SearchFilters;
  ready: boolean;
  quickReplies: string[];
  results: PropertyCard[];
  total: number;
  relaxedNote?: string;
  engine: 'rules' | 'llm';
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface Visit {
  id: string;
  preferredDate: string;
  message?: string;
  status: VisitStatus;
  ownerReply?: string;
  createdAt: string;
  property: { id: string; title: string; zone: string; coverUrl?: string; price?: number; currency?: Currency; modality?: Modality };
  tenant?: { id: string; fullName: string; phone?: string; email: string };
}

export interface Alert {
  id: string;
  name: string;
  filters: SearchFilters;
  active: boolean;
  matchesCount: number;
  lastMatchAt?: string;
  createdAt: string;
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
