import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { VerificationStatus } from '../../common/enums';
import { User } from '../users/user.entity';

/**
 * Solicitud de verificación de identidad del propietario (sello «Propietario Verificado»).
 * Los archivos se guardan en almacenamiento privado; aquí solo se guardan sus claves.
 */
@Entity('verification_requests')
export class VerificationRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column({ length: 20 })
  documentNumber: string;

  @Column({ length: 10, default: 'LP' })
  documentIssuer: string;

  @Column()
  documentFrontKey: string;

  @Column()
  documentBackKey: string;

  @Column({ nullable: true })
  selfieKey: string;

  /** Factura de servicio básico, folio real o documento del inmueble */
  @Column()
  supportDocKey: string;

  @Column({ length: 40, default: 'SERVICIO_BASICO' })
  supportDocType: string;

  @Index()
  @Column({ type: 'enum', enum: VerificationStatus, default: VerificationStatus.PENDING })
  status: VerificationStatus;

  @Column({ type: 'text', nullable: true })
  reviewNotes: string;

  @Column({ nullable: true })
  reviewedById: string;

  @Column({ type: 'timestamptz', nullable: true })
  reviewedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
