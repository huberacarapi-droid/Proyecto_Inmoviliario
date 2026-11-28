import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { UnlockMethod } from '../../common/enums';
import { User } from '../users/user.entity';
import { Property } from './property.entity';

/** Registro de desbloqueo de detalles/contacto (anuncio recompensado o pase). */
@Entity('contact_unlocks')
@Unique(['userId', 'propertyId'])
export class ContactUnlock {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column()
  propertyId: string;

  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  property: Property;

  @Column({ type: 'enum', enum: UnlockMethod })
  method: UnlockMethod;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
