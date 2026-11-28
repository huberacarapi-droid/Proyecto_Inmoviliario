export enum Role {
  TENANT = 'TENANT',
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
}

export enum Modality {
  ALQUILER = 'ALQUILER',
  ANTICRETICO = 'ANTICRETICO',
}

export enum PropertyType {
  DEPARTAMENTO = 'DEPARTAMENTO',
  CASA = 'CASA',
  CUARTO = 'CUARTO',
  MONOAMBIENTE = 'MONOAMBIENTE',
}

export enum Currency {
  BOB = 'BOB',
  USD = 'USD',
}

export enum PublicationPlan {
  SIMPLE = 'SIMPLE',
  TOUR360 = 'TOUR360',
  MODEL3D = 'MODEL3D',
}

export enum PropertyStatus {
  DRAFT = 'DRAFT',
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  EXPIRED = 'EXPIRED',
  RENTED = 'RENTED',
  BLOCKED = 'BLOCKED',
}

export enum MediaType {
  PHOTO = 'PHOTO',
  PANORAMA = 'PANORAMA',
  FLOOR_PLAN = 'FLOOR_PLAN',
  MODEL_3D = 'MODEL_3D',
}

export enum VerificationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  IN_REVIEW = 'IN_REVIEW',
  PAID = 'PAID',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentConcept {
  PUBLICATION = 'PUBLICATION',
  RENEWAL = 'RENEWAL',
  AD_FREE_PASS = 'AD_FREE_PASS',
}

export enum PlaceCategory {
  SCHOOL = 'SCHOOL',
  UNIVERSITY = 'UNIVERSITY',
  HEALTH = 'HEALTH',
  TRANSPORT = 'TRANSPORT',
  CABLE_CAR = 'CABLE_CAR',
  MARKET = 'MARKET',
  PARK = 'PARK',
  BANK = 'BANK',
}

export enum ReportReason {
  OCCUPIED = 'OCCUPIED',
  SUSPICIOUS = 'SUSPICIOUS',
  WRONG_INFO = 'WRONG_INFO',
  SCAM = 'SCAM',
  OTHER = 'OTHER',
}

export enum ReportStatus {
  OPEN = 'OPEN',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

export enum VisitStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
}

export enum UnlockMethod {
  AD = 'AD',
  PASS = 'PASS',
}

export enum NotificationType {
  ALERT_MATCH = 'ALERT_MATCH',
  VISIT = 'VISIT',
  PAYMENT = 'PAYMENT',
  VERIFICATION = 'VERIFICATION',
  PUBLICATION = 'PUBLICATION',
  REPORT = 'REPORT',
  SYSTEM = 'SYSTEM',
}
