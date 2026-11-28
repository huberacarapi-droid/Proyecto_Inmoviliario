import { api, cleanParams } from './api';
import type {
  Alert,
  ChatMessage,
  ChatResponse,
  MapPin,
  Notification,
  Paginated,
  Payment,
  PlanInfo,
  PriceSuggestion,
  PropertyCard,
  PropertyDetail,
  SearchFilters,
  User,
  Visit,
} from '@/types';

const d = <T,>(p: Promise<{ data: T }>) => p.then((r) => r.data);

export const AuthApi = {
  login: (email: string, password: string) =>
    d<{ accessToken: string; user: User }>(api.post('/auth/login', { email, password })),
  register: (body: { fullName: string; email: string; phone?: string; password: string; role: 'TENANT' | 'OWNER' }) =>
    d<{ accessToken: string; user: User }>(api.post('/auth/register', body)),
  me: () => d<User>(api.get('/auth/me')),
  updateProfile: (body: Partial<Pick<User, 'fullName' | 'phone' | 'avatarUrl'>>) => d<User>(api.patch('/users/me', body)),
  changePassword: (currentPassword: string, newPassword: string) =>
    d(api.patch('/users/me/password', { currentPassword, newPassword })),
};

export const PropertiesApi = {
  search: (f: SearchFilters) => d<Paginated<PropertyCard>>(api.get('/properties', { params: cleanParams(f) })),
  map: (f: SearchFilters) => d<MapPin[]>(api.get('/properties/map', { params: cleanParams(f) })),
  featured: () => d<PropertyCard[]>(api.get('/properties/featured')),
  plans: () => d<PlanInfo[]>(api.get('/properties/plans')),
  detail: (id: string) => d<PropertyDetail>(api.get(`/properties/${id}`)),
  adSession: (propertyId: string) =>
    d<{ adToken: string; minSeconds: number; sponsor: { brand: string; text: string; color: string } }>(
      api.post('/properties/ads/session', { propertyId }),
    ),
  unlock: (id: string, adToken?: string) => d<PropertyDetail>(api.post(`/properties/${id}/unlock`, { adToken })),
  // Propietario
  mine: () => d<PropertyCard[]>(api.get('/properties/mine')),
  stats: () => d<any>(api.get('/properties/mine/stats')),
  getForEdit: (id: string) => d<PropertyDetail>(api.get(`/properties/mine/${id}`)),
  create: (body: any) => d<PropertyDetail>(api.post('/properties', body)),
  update: (id: string, body: any) => d<PropertyDetail>(api.patch(`/properties/${id}`, body)),
  setStatus: (id: string, status: string) => d(api.patch(`/properties/${id}/status`, { status })),
  remove: (id: string) => d(api.delete(`/properties/${id}`)),
  // Admin
  adminAll: (params: any) => d<Paginated<PropertyCard>>(api.get('/properties/admin/all', { params: cleanParams(params) })),
  adminStatus: (id: string, status: string, reason?: string) =>
    d(api.patch(`/properties/admin/${id}/status`, { status, reason })),
};

export const AiApi = {
  chat: (messages: ChatMessage[]) => d<ChatResponse>(api.post('/ai/chat', { messages })),
  price: (body: any) => d<PriceSuggestion>(api.post('/ai/price-suggestion', body)),
};

export const PlacesApi = {
  nearby: (lat: number, lng: number) => d<any[]>(api.get('/places/nearby', { params: { lat, lng } })),
};

export const PaymentsApi = {
  pricing: () => d<{ plans: PlanInfo[]; adFreePass: { name: string; price: number; days: number } }>(api.get('/payments/pricing')),
  publication: (propertyId: string, plan: string) => d<Payment>(api.post('/payments/publication', { propertyId, plan })),
  adFreePass: () => d<Payment>(api.post('/payments/ad-free-pass')),
  confirm: (id: string, receiptKey?: string) => d<Payment>(api.post(`/payments/${id}/confirm`, { receiptKey })),
  mine: () => d<Payment[]>(api.get('/payments/mine')),
  adminAll: (params: any) => d<Paginated<Payment>>(api.get('/payments/admin/all', { params: cleanParams(params) })),
  approve: (id: string, notes?: string) => d(api.patch(`/payments/${id}/approve`, { notes })),
  reject: (id: string, notes?: string) => d(api.patch(`/payments/${id}/reject`, { notes })),
};

export const FavoritesApi = {
  list: () => d<PropertyCard[]>(api.get('/favorites')),
  ids: () => d<string[]>(api.get('/favorites/ids')),
  toggle: (propertyId: string) => d<{ favorite: boolean }>(api.post(`/favorites/${propertyId}`)),
};

export const AlertsApi = {
  list: () => d<Alert[]>(api.get('/alerts')),
  create: (name: string, filters: SearchFilters) => d<Alert>(api.post('/alerts', { name, filters })),
  update: (id: string, body: Partial<Alert>) => d<Alert>(api.patch(`/alerts/${id}`, body)),
  remove: (id: string) => d(api.delete(`/alerts/${id}`)),
};

export const VisitsApi = {
  create: (propertyId: string, preferredDate: string, message?: string) =>
    d(api.post('/visits', { propertyId, preferredDate, message })),
  mine: () => d<Visit[]>(api.get('/visits/mine')),
  owner: () => d<Visit[]>(api.get('/visits/owner')),
  update: (id: string, status: string, ownerReply?: string) => d(api.patch(`/visits/${id}`, { status, ownerReply })),
};

export const NotificationsApi = {
  list: () => d<{ items: Notification[]; unread: number }>(api.get('/notifications')),
  read: (id: string) => d(api.patch(`/notifications/${id}/read`)),
  readAll: () => d(api.patch('/notifications/read-all')),
};

export const ReportsApi = {
  create: (propertyId: string, reason: string, details?: string) => d(api.post('/reports', { propertyId, reason, details })),
  list: (params: any) => d<Paginated<any>>(api.get('/reports', { params: cleanParams(params) })),
  resolve: (id: string, body: { status: string; resolution?: string; blockProperty?: boolean }) =>
    d(api.patch(`/reports/${id}`, body)),
};

export const VerificationApi = {
  me: () => d<{ isVerified: boolean; request: any | null }>(api.get('/verification/me')),
  submit: (body: any) => d(api.post('/verification', body)),
  list: (params: any) => d<Paginated<any>>(api.get('/verification', { params: cleanParams(params) })),
  review: (id: string, status: string, notes?: string) => d(api.patch(`/verification/${id}/review`, { status, notes })),
};

export const AdminApi = {
  stats: () => d<any>(api.get('/admin/stats')),
  users: (params: any) => d<Paginated<User>>(api.get('/users', { params: cleanParams(params) })),
  updateUser: (id: string, body: any) => d<User>(api.patch(`/users/${id}`, body)),
};
