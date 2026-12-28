import { FloorStatus, ProjectStatus, UploadStatus, UserRole, type JsonRecord } from '@cpt/types';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 180 })
  email!: string;

  @Column({ length: 120 })
  name!: string;

  @Column({ name: 'password_hash', type: 'text' })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 20, default: UserRole.SE })
  role!: UserRole;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

@Entity('projects')
export class ProjectEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 32 })
  code!: string;

  @Column({ length: 160 })
  name!: string;

  @Column({ length: 160 })
  location!: string;

  @Column({ name: 'client_name', length: 160, default: 'NirmanIQ Infra' })
  clientName!: string;

  @Column({ type: 'varchar', length: 24, default: ProjectStatus.PLANNING })
  status!: ProjectStatus;

  @Column({ type: 'numeric', precision: 15, scale: 2, default: 0 })
  budget!: string;

  @OneToMany(() => TowerEntity, (tower) => tower.project, { cascade: true })
  towers!: TowerEntity[];

  @OneToMany(() => ProgressPhotoEntity, (photo) => photo.project, { cascade: true })
  photos!: ProgressPhotoEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}

@Entity('towers')
export class TowerEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId!: string;

  @ManyToOne(() => ProjectEntity, (project) => project.towers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project!: ProjectEntity;

  @Column({ length: 40 })
  code!: string;

  @Column({ length: 140 })
  name!: string;

  @Column({ name: 'total_floors', type: 'int', default: 4 })
  totalFloors!: number;

  @OneToMany(() => FloorEntity, (floor) => floor.tower, { cascade: true })
  floors!: FloorEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

@Entity('floors')
@Index(['towerId', 'floorNumber'], { unique: true })
export class FloorEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'tower_id', type: 'uuid' })
  towerId!: string;

  @ManyToOne(() => TowerEntity, (tower) => tower.floors, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tower_id' })
  tower!: TowerEntity;

  @Column({ name: 'floor_number', type: 'int' })
  floorNumber!: number;

  @Column({ length: 140 })
  name!: string;

  @Column({ type: 'int', default: 0 })
  progress!: number;

  @Column({ type: 'varchar', length: 24, default: FloorStatus.NOT_STARTED })
  status!: FloorStatus;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}

@Entity('progress_photos')
export class ProgressPhotoEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'project_id', type: 'uuid' })
  projectId!: string;

  @ManyToOne(() => ProjectEntity, (project) => project.photos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project!: ProjectEntity;

  @Column({ name: 'floor_id', type: 'uuid', nullable: true })
  floorId!: string | null;

  @Column({ name: 'tus_upload_id', unique: true, length: 160 })
  tusUploadId!: string;

  @Column({ name: 'file_name', length: 255 })
  fileName!: string;

  @Column({ name: 'mime_type', length: 100 })
  mimeType!: string;

  @Column({ name: 'size_bytes', type: 'int' })
  sizeBytes!: number;

  @Column({ name: 'object_key', length: 255 })
  objectKey!: string;

  @Column({ type: 'varchar', length: 24, default: UploadStatus.PENDING })
  status!: UploadStatus;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: JsonRecord | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

@Entity('activity_events')
export class ActivityEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'event_type', length: 80 })
  eventType!: string;

  @Column({ name: 'entity_type', length: 40 })
  entityType!: string;

  @Column({ name: 'entity_id', length: 120 })
  entityId!: string;

  @Column({ name: 'actor_id', type: 'varchar', length: 80, nullable: true })
  actorId!: string | null;

  @Column({ name: 'actor_name', length: 120 })
  actorName!: string;

  @Column({ length: 280 })
  summary!: string;

  @Column({ type: 'jsonb', nullable: true })
  payload!: JsonRecord | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

export const ALL_ENTITIES = [
  UserEntity,
  ProjectEntity,
  TowerEntity,
  FloorEntity,
  ProgressPhotoEntity,
  ActivityEventEntity,
];
