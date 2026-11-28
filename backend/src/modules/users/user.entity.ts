import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Role } from '../../common/enums';
import { Property } from '../properties/property.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 120 })
  fullName: string;

  @Index({ unique: true })
  @Column({ length: 160 })
  email: string;

  @Column({ length: 30, nullable: true })
  phone: string;

  @Column({ select: false })
  passwordHash: string;

  @Column({ type: 'enum', enum: Role, default: Role.TENANT })
  role: Role;

  @Column({ nullable: true })
  avatarUrl: string;

  /** Sello «Propietario Verificado» */
  @Column({ default: false })
  isVerified: boolean;

  @Column({ default: true })
  isActive: boolean;

  /** Pase sin anuncios (clientes) */
  @Column({ type: 'timestamptz', nullable: true })
  adFreeUntil: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastLoginAt: Date | null;

  @OneToMany(() => Property, (p) => p.owner)
  properties: Property[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  get hasAdFreePass(): boolean {
    return !!this.adFreeUntil && new Date(this.adFreeUntil).getTime() > Date.now();
  }
}
