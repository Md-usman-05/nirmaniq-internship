export enum UserRole {
  ADMIN = 'ADMIN',
  PM = 'PM',
  SE = 'SE',
}

export enum ProjectStatus {
  PLANNING = 'PLANNING',
  ACTIVE = 'ACTIVE',
  ON_HOLD = 'ON_HOLD',
  COMPLETED = 'COMPLETED',
}

export enum FloorStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum UploadStatus {
  PENDING = 'PENDING',
  PROCESSED = 'PROCESSED',
  FAILED = 'FAILED',
}

export type JsonRecord = Record<string, string | number | boolean | null>;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthTokensResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface FloorItem {
  id: string;
  towerId: string;
  floorNumber: number;
  name: string;
  progress: number;
  status: FloorStatus;
  notes: string | null;
  updatedAt: string;
}

export interface TowerItem {
  id: string;
  projectId: string;
  code: string;
  name: string;
  totalFloors: number;
  overallProgress: number;
  floors: FloorItem[];
  createdAt: string;
}

export interface ProgressPhotoItem {
  id: string;
  projectId: string;
  floorId: string | null;
  tusUploadId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  objectKey: string;
  status: UploadStatus;
  metadata: JsonRecord | null;
  createdAt: string;
}

export interface ProjectItem {
  id: string;
  code: string;
  name: string;
  location: string;
  clientName: string;
  status: ProjectStatus;
  budget: number;
  overallProgress: number;
  towerCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDetail extends ProjectItem {
  towers: TowerItem[];
  photos: ProgressPhotoItem[];
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ActivityEventItem {
  id: string;
  eventType: string;
  entityType: string;
  entityId: string;
  actorId: string | null;
  actorName: string;
  summary: string;
  payload: JsonRecord | null;
  createdAt: string;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  planningProjects: number;
  onHoldProjects: number;
  completedProjects: number;
  totalTowers: number;
  totalBudget: number;
  averageProgress: number;
  totalPhotos: number;
  processedPhotos: number;
  statusBreakdown: Array<{ status: ProjectStatus; count: number }>;
  projectProgress: Array<{ code: string; name: string; progress: number; status: ProjectStatus }>;
}

export interface JobQueueStats {
  queue: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  recentCompleted: Array<{
    id: string;
    name: string;
    finishedOn: number | null;
  }>;
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  service: string;
  timestamp: string;
  dependencies: {
    database: { status: 'up' | 'down'; latencyMs: number };
    redis: { status: 'up' | 'down'; latencyMs: number };
    minio: { status: 'up' | 'down'; latencyMs: number };
  };
}
