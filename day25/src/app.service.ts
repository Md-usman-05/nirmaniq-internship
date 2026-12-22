import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './projects/entities/project.entity.js';

export interface TowerFloor {
  floorNumber: number;
  name: string;
  progress: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
}

export interface TowerOverview {
  projectId: string;
  towerCode: string;
  towerName: string;
  overallProgress: number;
  floors: TowerFloor[];
}

@Injectable()
export class AppService {
  private readonly towerFloorsByProject = new Map<string, TowerFloor[]>();

  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
  ) {}

  async findProjectsPaginated(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }) {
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

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findProjectById(id: string): Promise<Project> {
    const project = await this.projectRepository.findOne({ where: { id } });
    if (!project) throw new NotFoundException(`Project "${id}" not found.`);
    return project;
  }

  async createProject(dto: {
    code: string;
    name: string;
    location: string;
    status?: string;
    budget: number;
  }): Promise<Project> {
    const created = this.projectRepository.create({
      code: dto.code.trim().toUpperCase(),
      name: dto.name.trim(),
      location: dto.location.trim(),
      status: dto.status ?? 'PLANNING',
      budget: String(dto.budget ?? 0),
    });
    return this.projectRepository.save(created);
  }

  async updateProject(
    id: string,
    dto: { name?: string; location?: string; status?: string; budget?: number },
  ): Promise<Project> {
    const project = await this.findProjectById(id);
    if (dto.name !== undefined) project.name = dto.name.trim();
    if (dto.location !== undefined) project.location = dto.location.trim();
    if (dto.status !== undefined) project.status = dto.status;
    if (dto.budget !== undefined) project.budget = String(dto.budget);
    return this.projectRepository.save(project);
  }

  async deleteProject(id: string): Promise<{ deleted: true; id: string }> {
    const project = await this.findProjectById(id);
    await this.projectRepository.remove(project);
    this.towerFloorsByProject.delete(id);
    return { deleted: true, id };
  }

  async getDashboardStats() {
    const all = await this.projectRepository.find({
      order: { createdAt: 'DESC' },
    });

    const totalBudget = all.reduce((sum, p) => sum + Number(p.budget || 0), 0);

    return {
      totalProjects: all.length,
      activeProjects: all.filter((p) => p.status === 'ACTIVE').length,
      planningProjects: all.filter((p) => p.status === 'PLANNING').length,
      completedProjects: all.filter((p) => p.status === 'COMPLETED').length,
      totalBudget,
      recentProjects: all.slice(0, 4),
    };
  }

  async getTowerOverview(projectId: string): Promise<TowerOverview> {
    const project = await this.findProjectById(projectId);

    if (!this.towerFloorsByProject.has(projectId)) {
      this.towerFloorsByProject.set(projectId, [
        { floorNumber: 1, name: 'Floor 1 — Foundation & Podium', progress: 100, status: 'COMPLETED' },
        { floorNumber: 2, name: 'Floor 2 — Structural Slab', progress: 75, status: 'IN_PROGRESS' },
        { floorNumber: 3, name: 'Floor 3 — Core Columns', progress: 40, status: 'IN_PROGRESS' },
        { floorNumber: 4, name: 'Floor 4 — Roof Deck', progress: 0, status: 'NOT_STARTED' },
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
    const clamped = Math.max(0, Math.min(100, Math.round(Number(progress))));

    const updatedFloors = overview.floors.map((floor) => {
      if (floor.floorNumber !== floorNumber) return floor;
      const status: TowerFloor['status'] =
        clamped === 0
          ? 'NOT_STARTED'
          : clamped === 100
            ? 'COMPLETED'
            : 'IN_PROGRESS';
      return { ...floor, progress: clamped, status };
    });

    this.towerFloorsByProject.set(projectId, updatedFloors);
    return this.getTowerOverview(projectId);
  }
}