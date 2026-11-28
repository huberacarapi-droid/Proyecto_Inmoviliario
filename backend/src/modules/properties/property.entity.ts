import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  Currency,
  Modality,
  PropertyStatus,
  PropertyType,
  PublicationPlan,
} from '../../common/enums';
import { decimal } from '../../common/utils';
import type { BenefitItem } from '../places/places.service';
import { User } from '../users/user.entity';
import { PropertyMedia } from './property-media.entity';

@Entity('properties')
@Index(['status', 'modality'])
@Index(['latitude', 'longitude'])
export class Property {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  ownerId: string;

  @ManyToOne(() => User, (u) => u.properties, { onDelete: 'CASCADE' })
  owner: User;

  @Column({ length: 140 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'enum', enum: Modality })
  modality: Modality;

  @Column({ type: 'enum', enum: PropertyType, default: PropertyType.DEPARTAMENTO })
  propertyType: PropertyType;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: decimal })
  price: number;

  @Column({ type: 'enum', enum: Currency, default: Currency.BOB })
  currency: Currency;

  @Column({ length: 40, default: 'La Paz' })
  city: string;

  @Index()
  @Column({ length: 80 })
  zone: string;

  @Column({ length: 200 })
  address: string;

  @Column({ type: 'double precision' })
  latitude: number;

  @Column({ type: 'double precision' })
  longitude: number;

  @Column({ type: 'smallint', default: 1 })
  bedrooms: number;

  @Column({ type: 'smallint', default: 1 })
  bathrooms: number;

  @Column({ type: 'numeric', precision: 8, scale: 2, nullable: true, transformer: decimal })
  areaM2: number;

  @Column({ type: 'smallint', nullable: true })
  floor: number;

  @Column({ default: false })
  petsAllowed: boolean;

  @Column({ default: false })
  hasGarage: boolean;

  @Column({ default: false })
  furnished: boolean;

  @Column({ default: false })
  servicesIncluded: boolean;

  @Column({ type: 'text', array: true, default: '{}' })
  amenities: string[];

  @Column({ type: 'enum', enum: PublicationPlan, default: PublicationPlan.SIMPLE })
  plan: PublicationPlan;

  @Index()
  @Column({ type: 'enum', enum: PropertyStatus, default: PropertyStatus.DRAFT })
  status: PropertyStatus;

  @Column({ nullable: true })
  coverUrl: string;

  @OneToMany(() => PropertyMedia, (m) => m.property, { cascade: true })
  media: PropertyMedia[];

  /** Beneficios del entorno calculados (colegios, salud, transporte, etc.) */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  nearbyBenefits: BenefitItem[];

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true, transformer: decimal })
  aiSuggestedPrice: number;

  @Column({ type: 'timestamptz', nullable: true })
  publishedAt: Date | null;

  @Index()
  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ default: false })
  expiryNotified: boolean;

  @Column({ type: 'int', default: 0 })
  viewsCount: number;

  @Column({ type: 'int', default: 0 })
  unlocksCount: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
