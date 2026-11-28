import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Currency, Modality, PropertyType } from '../../common/enums';
import { User } from '../users/user.entity';

export interface AlertFilters {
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
}

/** Alerta proactiva: notifica al cliente cuando se publica un inmueble compatible. */
@Entity('saved_searches')
export class SavedSearch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column({ length: 80 })
  name: string;

  @Column({ type: 'jsonb' })
  filters: AlertFilters;

  @Column({ default: true })
  active: boolean;

  @Column({ type: 'int', default: 0 })
  matchesCount: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastMatchAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
