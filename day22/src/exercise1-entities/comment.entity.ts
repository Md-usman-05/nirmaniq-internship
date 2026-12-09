import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  type Relation,
} from 'typeorm';
import { ProgressEntry } from './progress-entry.entity.js';
import { User } from './user.entity.js';

@Entity('comments')
@Index(['progressEntryId'])
export class Comment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'progress_entry_id' })
  progressEntryId: string;

  @Column({ name: 'author_id' })
  authorId: string;

  @Column({ type: 'text' })
  body: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => ProgressEntry, (entry) => entry.comments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'progress_entry_id' })
  progressEntry: Relation<ProgressEntry>;

  @ManyToOne(() => User, (user) => user.comments, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_id' })
  author: Relation<User>;
}