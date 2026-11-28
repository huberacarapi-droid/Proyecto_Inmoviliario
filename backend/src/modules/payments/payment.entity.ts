import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PaymentConcept, PaymentStatus, PublicationPlan } from '../../common/enums';
import { decimal } from '../../common/utils';
import { Property } from '../properties/property.entity';
import { User } from '../users/user.entity';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 20 })
  reference: string;

  @Index()
  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column({ nullable: true })
  propertyId: string | null;

  @ManyToOne(() => Property, { onDelete: 'SET NULL', nullable: true })
  property: Property;

  @Column({ type: 'enum', enum: PaymentConcept })
  concept: PaymentConcept;

  @Column({ type: 'enum', enum: PublicationPlan, nullable: true })
  plan: PublicationPlan | null;

  @Column({ type: 'numeric', precision: 10, scale: 2, transformer: decimal })
  amount: number;

  @Column({ length: 3, default: 'BOB' })
  currency: string;

  @Index()
  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  /** Contenido codificado en el QR de cobro */
  @Column({ type: 'text' })
  qrPayload: string;

  @Column({ nullable: true })
  receiptKey: string;

  @Column({ type: 'text', nullable: true })
  reviewNotes: string;

  @Column({ nullable: true })
  reviewedById: string;

  @Column({ type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
