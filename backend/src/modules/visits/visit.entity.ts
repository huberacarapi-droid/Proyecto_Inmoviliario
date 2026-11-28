import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { VisitStatus } from '../../common/enums';
import { Property } from '../properties/property.entity';
import { User } from '../users/user.entity';

/** Solicitud de visita de un cliente a un inmueble. */
@Entity('visit_requests')
export class VisitRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  tenantId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  tenant: User;

  @Index()
  @Column()
  propertyId: string;

  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  property: Property;

  @Column({ type: 'timestamptz' })
  preferredDate: Date;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'enum', enum: VisitStatus, default: VisitStatus.PENDING })
  status: VisitStatus;

  @Column({ type: 'text', nullable: true })
  ownerReply: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
