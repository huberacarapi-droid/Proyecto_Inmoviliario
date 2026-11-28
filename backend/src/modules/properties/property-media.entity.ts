import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { MediaType } from '../../common/enums';
import { Property } from './property.entity';

@Entity('property_media')
export class PropertyMedia {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  propertyId: string;

  @ManyToOne(() => Property, (p) => p.media, { onDelete: 'CASCADE' })
  property: Property;

  @Column({ type: 'enum', enum: MediaType, default: MediaType.PHOTO })
  type: MediaType;

  @Column()
  url: string;

  @Column({ length: 120, nullable: true })
  caption: string;

  @Column({ type: 'smallint', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
