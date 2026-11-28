import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { PlaceCategory } from '../../common/enums';

/** Punto de interés (POI) usado para calcular los beneficios del entorno. */
@Entity('places')
@Index(['latitude', 'longitude'])
export class Place {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 160 })
  name: string;

  @Index()
  @Column({ type: 'enum', enum: PlaceCategory })
  category: PlaceCategory;

  @Column({ type: 'double precision' })
  latitude: number;

  @Column({ type: 'double precision' })
  longitude: number;

  @Column({ nullable: true })
  address: string;

  @Column({ default: 'catalog' })
  source: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
