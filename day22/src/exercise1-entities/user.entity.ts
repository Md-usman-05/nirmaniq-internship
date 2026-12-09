import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToMany,
  OneToMany,
  Index,
  type Relation,
} from 'typeorm';
import { Project } from './project.entity.js';
import { ProgressEntry } from './progress-entry.entity.js';
import { Comment } from './comment.entity.js';

@Entity('users')
@Index(['tenantId', 'email'], { unique: true })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tenantId: string;

  @Column()
  name: string;

  @Column()
  email: string;

  @Column({ default: 'SE' })
  role: string; // SA, TA, PD, CXO, PM, PE, SE

  @CreateDateColumn()
  createdAt: Date;

  @ManyToMany(() => Project, (project) => project.assignedUsers)
  projects: Relation<Project[]>;

  @OneToMany(() => ProgressEntry, (entry) => entry.reportedBy)
  progressEntries: Relation<ProgressEntry[]>;

  @OneToMany(() => Comment, (comment) => comment.author)
  comments: Relation<Comment[]>;
}