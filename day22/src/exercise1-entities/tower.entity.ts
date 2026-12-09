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
import { Project } from './project.entity.js';
import { Floor } from './floor.entity.js';
import { User } from './user.entity.js';

@Entity('towers')
@Index(['projectId'])
export class Tower {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'project_id' })
  projectId: string;

  @Column({ name: 'assigned_pe_id', nullable: true })
  assignedPeId: string | null;

  @Column()
  name: string;

  @Column({ type: 'int', default: 0 })
  totalFloors: number;

  @Column({ type: 'float', default: 0 })
  completionPercentage: number;

  @ManyToOne(() => Project, (project) => project.towers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Relation<Project>;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assigned_pe_id' })
  assignedPe: Relation<User | null>;

  @OneToMany(() => Floor, (floor) => floor.tower)
  floors: Relation<Floor[]>;
}