import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  type Relation,
} from 'typeorm';
import { Floor } from './floor.entity.js';
import { User } from './user.entity.js';
import { Comment } from './comment.entity.js';

@Entity('progress_entries')
@Index(['floorId', 'createdAt'])
export class ProgressEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'floor_id' })
  floorId: string;

  @Column({ name: 'reported_by_id' })
  reportedById: string;

  @Column()
  activity: string; // e.g., "Slab Casting", "Brickwork"

  @Column({ type: 'float' })
  percentage: number;

  @Column({ default: 'PENDING' })
  status: string; // PENDING, APPROVED, REJECTED

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Floor, (floor) => floor.progressEntries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'floor_id' })
  floor: Relation<Floor>;

  @ManyToOne(() => User, (user) => user.progressEntries, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reported_by_id' })
  reportedBy: Relation<User>;

  @OneToMany(() => Comment, (comment) => comment.progressEntry)
  comments: Relation<Comment[]>;
}