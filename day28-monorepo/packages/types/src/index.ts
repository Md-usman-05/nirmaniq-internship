export enum ProjectStatus {
  PLANNING = 'PLANNING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
}

export enum TowerFloorStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export interface Project {
  id: string;
  code: string;
  name: string;
  location: string;
  status: ProjectStatus;
  budget: string;
  createdAt: string;
}

export interface ProjectFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProjectStatus | 'ALL';
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedProjectsResponse {
  data: Project[];
  meta: PaginationMeta;
}

export interface CreateProjectInput {
  code: string;
  name: string;
  location: string;
  status?: ProjectStatus;
  budget: number;
}

export interface UpdateProjectInput {
  name?: string;
  location?: string;
  status?: ProjectStatus;
  budget?: number;
}

export interface DeleteProjectResponse {
  deleted: boolean;
  id: string;
}

export interface TowerFloor {
  floorNumber: number;
  name: string;
  progress: number;
  status: TowerFloorStatus;
}

export interface TowerOverview {
  projectId: string;
  towerCode: string;
  towerName: string;
  overallProgress: number;
  floors: TowerFloor[];
}

export interface UpdateFloorProgressInput {
  progress: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthLoginResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshTokenInput {
  refreshToken: string;
}

export interface AuthRefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  planningProjects: number;
  completedProjects: number;
  totalBudget: number;
  recentProjects: Project[];
}

export interface HealthDependencyStatus {
  status: 'up' | 'down';
  latencyMs: number;
  details?: Record<string, unknown>;
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  uptime: {
    seconds: number;
    formatted: string;
  };
  timestamp: string;
  dependencies: {
    database: HealthDependencyStatus;
    redis: HealthDependencyStatus;
    minio: HealthDependencyStatus;
  };
}
export const unusedLintDemo = 123;
