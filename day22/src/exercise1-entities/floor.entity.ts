import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  type Relation,
} from 'typeorm';
import { Tower } from './tower.entity.js';
import { ProgressEntry } from './progress-entry.entity.js';

@Entity('floors')
@Index(['towerId', 'floorNumber'], { unique: true })
export class Floor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'tower_id' })
  towerId: string;

  @Column({ type: 'int' })
  floorNumber: number;

  @Column({ type: 'float', default: 0 })
  completionPercentage: number;

  @ManyToOne(() => Tower, (tower) => tower.floors, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tower_id' })
  tower: Relation<Tower>;

  @OneToMany(() => ProgressEntry, (entry) => entry.floor)
  progressEntries: Relation<ProgressEntry[]>;
}