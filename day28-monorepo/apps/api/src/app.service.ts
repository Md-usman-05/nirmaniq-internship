import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ProjectStatus,
  TowerFloorStatus,
  type CreateProjectInput,
  type DashboardStats,
  type DeleteProjectResponse,
  type PaginatedProjectsResponse,
  type Project,
  type ProjectFilters,
  type TowerFloor,
  type TowerOverview,
  type UpdateProjectInput,
} from '@training/types';
import { QueryFailedError, Repository } from 'typeorm';
import { Project as ProjectEntity } from './projects/entities/project.entity.js';

@Injectable()
export class AppService {
  private readonly towerFloorsByProject = new Map<string, TowerFloor[]>();

  constructor(
    @InjectRepository(ProjectEntity)
    private readonly projectRepository: Repository<ProjectEntity>,
  ) {}

  private toProjectResponse(entity: ProjectEntity): Project {
    return {
      id: entity.id,
      code: entity.code,
      name: entity.name,
      location: entity.location,
      status: entity.status,
      budget: entity.budget,
      createdAt:
        entity.createdAt instanceof Date
          ? entity.createdAt.toISOString()
          : String(entity.createdAt),
    };
  }

  async findProjectsPaginated(
    params: ProjectFilters,
  ): Promise<PaginatedProjectsResponse> {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(params.limit) || 5));

    const qb = this.projectRepository
      .createQueryBuilder('p')
      .orderBy('p.createdAt', 'DESC');

    if (params.status && params.status !== 'ALL') {
      qb.andWhere('p.status = :status', { status: params.status });
    }

    if (params.search?.trim()) {
      qb.andWhere(
        '(p.name ILIKE :q OR p.code ILIKE :q OR p.location ILIKE :q)',
        { q: `%${params.search.trim()}%` },
      );
    }

    const [entities, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: entities.map((item) => this.toProjectResponse(item)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  private async findEntityOrThrow(id: string): Promise<ProjectEntity> {
    const entity = await this.projectRepository.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException(`Project "${id}" not found.`);
    }
    return entity;
  }

  async findProjectById(id: string): Promise<Project> {
    const entity = await this.findEntityOrThrow(id);
    return this.toProjectResponse(entity);
  }

  async createProject(dto: CreateProjectInput): Promise<Project> {
    const normalizedCode = dto.code.trim().toUpperCase();
    const created = this.projectRepository.create({
      code: normalizedCode,
      name: dto.name.trim(),
      location: dto.location.trim(),
      status: dto.status ?? ProjectStatus.PLANNING,
      budget: String(dto.budget ?? 0),
    });

    try {
      const saved = await this.projectRepository.save(created);
      return this.toProjectResponse(saved);
    } catch (err: unknown) {
      const pgCode =
        err instanceof QueryFailedError
          ? (err.driverError as { code?: string })?.code
          : undefined;
      if (pgCode === '23505') {
        throw new ConflictException(
          `Project code "${normalizedCode}" already exists.`,
        );
      }
      throw err;
    }
  }

  async updateProject(id: string, dto: UpdateProjectInput): Promise<Project> {
    const project = await this.findEntityOrThrow(id);
    if (dto.name !== undefined) project.name = dto.name.trim();
    if (dto.location !== undefined) project.location = dto.location.trim();
    if (dto.status !== undefined) project.status = dto.status;
    if (dto.budget !== undefined) project.budget = String(dto.budget);
    const saved = await this.projectRepository.save(project);
    return this.toProjectResponse(saved);
  }

  async deleteProject(id: string): Promise<DeleteProjectResponse> {
    const project = await this.findEntityOrThrow(id);
    await this.projectRepository.remove(project);
    this.towerFloorsByProject.delete(id);
    return { deleted: true, id };
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const all = await this.projectRepository.find({
      order: { createdAt: 'DESC' },
    });

    const totalBudget = all.reduce((sum, p) => sum + Number(p.budget || 0), 0);

    return {
      totalProjects: all.length,
      activeProjects: all.filter((p) => p.status === ProjectStatus.ACTIVE)
        .length,
      planningProjects: all.filter((p) => p.status === ProjectStatus.PLANNING)
        .length,
      completedProjects: all.filter((p) => p.status === ProjectStatus.COMPLETED)
        .length,
      totalBudget,
      recentProjects: all.slice(0, 4).map((p) => this.toProjectResponse(p)),
    };
  }

  async getTowerOverview(projectId: string): Promise<TowerOverview> {
    const project = await this.findEntityOrThrow(projectId);

    if (!this.towerFloorsByProject.has(projectId)) {
      this.towerFloorsByProject.set(projectId, [
        {
          floorNumber: 1,
          name: 'Floor 1 — Foundation & Podium',
          progress: 100,
          status: TowerFloorStatus.COMPLETED,
        },
        {
          floorNumber: 2,
          name: 'Floor 2 — Structural Slab',
          progress: 75,
          status: TowerFloorStatus.IN_PROGRESS,
        },
        {
          floorNumber: 3,
          name: 'Floor 3 — Core Columns',
          progress: 40,
          status: TowerFloorStatus.IN_PROGRESS,
        },
        {
          floorNumber: 4,
          name: 'Floor 4 — Roof Deck',
          progress: 0,
          status: TowerFloorStatus.NOT_STARTED,
        },
      ]);
    }

    const floors = this.towerFloorsByProject.get(projectId)!;
    const overallProgress = Math.round(
      floors.reduce((sum, f) => sum + f.progress, 0) / floors.length,
    );

    return {
      projectId,
      towerCode: `${project.code}-T1`,
      towerName: `${project.name} — Tower 1`,
      overallProgress,
      floors,
    };
  }

  async updateFloorProgress(
    projectId: string,
    floorNumber: number,
    progress: number,
  ): Promise<TowerOverview> {
    const overview = await this.getTowerOverview(projectId);
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));

    const updatedFloors = overview.floors.map((floor) => {
      if (floor.floorNumber !== floorNumber) return floor;
      const status: TowerFloorStatus =
        clamped === 0
          ? TowerFloorStatus.NOT_STARTED
          : clamped === 100
            ? TowerFloorStatus.COMPLETED
            : TowerFloorStatus.IN_PROGRESS;
      return { ...floor, progress: clamped, status };
    });

    this.towerFloorsByProject.set(projectId, updatedFloors);
    return this.getTowerOverview(projectId);
  }
}
