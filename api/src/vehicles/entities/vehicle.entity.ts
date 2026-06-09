import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Model } from '../../models/entities/model.entity';

@Entity('vehicles')
export class Vehicle {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 20, unique: true })
  license_plate: string;

  @Column({ length: 50, unique: true })
  chassis: string;

  @Column({ length: 50, unique: true })
  renavam: string;

  @Column()
  year: number;

  @Column()
  model_id: number;

  @ManyToOne(() => Model, (model) => model.vehicles, { nullable: false })
  @JoinColumn({ name: 'model_id' })
  model: Model;

  @Column({ length: 200, nullable: true })
  created_by: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
