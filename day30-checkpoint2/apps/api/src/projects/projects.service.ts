import {
  FloorStatus,
  ProjectStatus,
  UploadStatus,
  type DashboardStats,
  type FloorItem,
  type PaginatedResponse,
  type ProgressPhotoItem,
  type ProjectDetail,
  type ProjectItem,
  type TowerItem,
} from '@cpt/types';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { JwtPayload } from '../auth/jwt-auth.guard';
import {
  FloorEntity,
  ProgressPhotoEntity,
  ProjectEntity,
  TowerEntity,
} from '../database/entities';
import {
  CreateProjectDto,
  CreateTowerDto,
  ProjectQueryDto,
  UpdateFloorProgressDto,
  UpdateProjectDto,
} from './projects.dto';

export function escapeLikeWildcards(input: string): string {
  return input.replace(/[\\%_]/g, '\\$&');
}

export function deriveFloorStatus(progress: number): FloorStatus {
  if (progress <= 0) return FloorStatus.NOT_STARTED;
  if (progress >= 100) return FloorStatus.COMPLETED;
  return FloorStatus.IN_PROGRESS;
}

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(ProjectEntity) private readonly projects: Repository<ProjectEntity>,
    @InjectRepository(TowerEntity) private readonly towers: Repository<TowerEntity>,
    @InjectRepository(FloorEntity) private readonly floors: Repository<FloorEntity>,
    @InjectRepository(ProgressPhotoEntity) private readonly photos: Repository<ProgressPhotoEntity>,
    private readonly events: EventEmitter2,
  ) {}

  private mapFloor(floor: FloorEntity): FloorItem {
    return {
      id: floor.id,
      towerId: floor.towerId,
      floorNumber: floor.floorNumber,
      name: floor.name,
      progress: floor.progress,
      status: floor.status,
      notes: floor.notes ?? null,
      updatedAt: floor.updatedAt.toISOString(),
    };
  }

  private mapTower(tower: TowerEntity): TowerItem {
    const sortedFloors = [...(tower.floors ?? [])].sort((a, b) => a.floorNumber - b.floorNumber);
    const overallProgress =
      sortedFloors.length === 0
        ? 0
        : Math.round(sortedFloors.reduce((acc, f) => acc + f.progress, 0) / sortedFloors.length);

    return {
      id: tower.id,
      projectId: tower.projectId,
      code: tower.code,
      name: tower.name,
      totalFloors: tower.totalFloors,
      overallProgress,
      floors: sortedFloors.map((f) => this.mapFloor(f)),
      createdAt: tower.createdAt.toISOString(),
    };
  }

  private mapPhoto(photo: ProgressPhotoEntity): ProgressPhotoItem {
    return {
      id: photo.id,
      projectId: photo.projectId,
      floorId: photo.floorId,
      tusUploadId: photo.tusUploadId,
      fileName: photo.fileName,
      mimeType: photo.mimeType,
      sizeBytes: photo.sizeBytes,
      objectKey: photo.objectKey,
      status: photo.status,
      metadata: photo.metadata,
      createdAt: photo.createdAt.toISOString(),
    };
  }

  private computeProjectProgress(towers: TowerEntity[] = []): number {
    const allFloors = towers.flatMap((t) => t.floors ?? []);
    if (allFloors.length === 0) return 0;
    return Math.round(allFloors.reduce((sum, f) => sum + f.progress, 0) / allFloors.length);
  }

  private mapProjectSummary(project: ProjectEntity): ProjectItem {
    const towers = project.towers ?? [];
    return {
      id: project.id,
      code: project.code,
      name: project.name,
      location: project.location,
      clientName: project.clientName,
      status: project.status,
      budget: Number(project.budget),
      overallProgress: this.computeProjectProgress(towers),
      towerCount: towers.length,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
    };
  }

  async findAll(query: ProjectQueryDto): Promise<PaginatedResponse<ProjectItem>> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 5));
    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'DESC';

    const qb = this.projects
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.towers', 't')
      .leftJoinAndSelect('t.floors', 'f');

    if (query.status && query.status !== 'ALL') {
      qb.andWhere('p.status = :status', { status: query.status });
    }
    if (query.search?.trim()) {
      const q = `%${escapeLikeWildcards(query.search.trim())}%`;
      qb.andWhere(
        "(p.code ILIKE :q ESCAPE '\\' OR p.name ILIKE :q ESCAPE '\\' OR p.location ILIKE :q ESCAPE '\\' OR p.clientName ILIKE :q ESCAPE '\\')",
        { q },
      );
    }

    qb.orderBy(`p.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [entities, total] = await qb.getManyAndCount();
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      data: entities.map((item) => this.mapProjectSummary(item)),
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async findOne(id: string): Promise<ProjectDetail> {
    const project = await this.projects.findOne({
      where: { id },
      relations: { towers: { floors: true }, photos: true },
    });
    if (!project) {
      throw new NotFoundException(`Project "${id}" not found.`);
    }

    const towers = (project.towers ?? []).map((t) => this.mapTower(t));
    const photos = [...(project.photos ?? [])]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((p) => this.mapPhoto(p));

    return {
      ...this.mapProjectSummary(project),
      towers,
      photos,
    };
  }

  async create(dto: CreateProjectDto, actor: JwtPayload): Promise<ProjectItem> {
    const saved = await this.projects.save(
      this.projects.create({
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        location: dto.location.trim(),
        clientName: dto.clientName.trim(),
        status: dto.status ?? ProjectStatus.PLANNING,
        budget: String(dto.budget),
      }),
    );

    this.events.emit('project.created', {
      entityType: 'project',
      entityId: saved.id,
      actorId: actor.sub,
      actorName: actor.name,
      summary: `Created project ${saved.code} (${saved.name})`,
      payload: { code: saved.code, status: saved.status },
    });

    return this.mapProjectSummary({ ...saved, towers: [] });
  }

  async update(id: string, dto: UpdateProjectDto, actor: JwtPayload): Promise<ProjectItem> {
    const project = await this.projects.findOne({
      where: { id },
      relations: { towers: { floors: true } },
    });
    if (!project) {
      throw new NotFoundException(`Project "${id}" not found.`);
    }

    if (dto.name !== undefined) project.name = dto.name.trim();
    if (dto.location !== undefined) project.location = dto.location.trim();
    if (dto.clientName !== undefined) project.clientName = dto.clientName.trim();
    if (dto.status !== undefined) project.status = dto.status;
    if (dto.budget !== undefined) project.budget = String(dto.budget);

    const saved = await this.projects.save(project);

    this.events.emit('project.updated', {
      entityType: 'project',
      entityId: saved.id,
      actorId: actor.sub,
      actorName: actor.name,
      summary: `Updated project ${saved.code} (${saved.status})`,
      payload: { code: saved.code, status: saved.status },
    });

    return this.mapProjectSummary(saved);
  }

  async remove(id: string, actor: JwtPayload): Promise<{ deleted: true; id: string }> {
    const project = await this.projects.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project "${id}" not found.`);
    }
    const code = project.code;
    await this.projects.remove(project);

    this.events.emit('project.deleted', {
      entityType: 'project',
      entityId: id,
      actorId: actor.sub,
      actorName: actor.name,
      summary: `Deleted project ${code}`,
      payload: { code },
    });

    return { deleted: true, id };
  }

  async createTower(
    projectId: string,
    dto: CreateTowerDto,
    actor: JwtPayload,
  ): Promise<TowerItem> {
    const project = await this.projects.findOne({ where: { id: projectId } });
    if (!project) {
      throw new NotFoundException(`Project "${projectId}" not found.`);
    }

    const savedTower = await this.towers.save(
      this.towers.create({
        projectId,
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        totalFloors: dto.totalFloors,
      }),
    );

    const floorEntities = Array.from({ length: dto.totalFloors }, (_, i) =>
      this.floors.create({
        towerId: savedTower.id,
        floorNumber: i + 1,
        name: `Floor ${i + 1}`,
        progress: 0,
        status: FloorStatus.NOT_STARTED,
        notes: null,
      }),
    );
    const savedFloors = await this.floors.save(floorEntities);

    this.events.emit('tower.created', {
      entityType: 'tower',
      entityId: savedTower.id,
      actorId: actor.sub,
      actorName: actor.name,
      summary: `Added ${savedTower.name} (${dto.totalFloors} floors) to ${project.code}`,
      payload: { projectId, towerCode: savedTower.code, totalFloors: dto.totalFloors },
    });

    return this.mapTower({ ...savedTower, floors: savedFloors });
  }

  async updateFloorProgress(
    floorId: string,
    dto: UpdateFloorProgressDto,
    actor: JwtPayload,
  ): Promise<FloorItem> {
    const floor = await this.floors.findOne({
      where: { id: floorId },
      relations: { tower: true },
    });
    if (!floor) {
      throw new NotFoundException(`Floor "${floorId}" not found.`);
    }

    floor.progress = dto.progress;
    floor.status = deriveFloorStatus(dto.progress);
    if (dto.notes !== undefined) {
      floor.notes = dto.notes.trim() || null;
    }

    const saved = await this.floors.save(floor);

    this.events.emit('floor.progress.updated', {
      entityType: 'floor',
      entityId: saved.id,
      actorId: actor.sub,
      actorName: actor.name,
      summary: `Updated ${saved.name} to ${saved.progress}%`,
      payload: {
        projectId: floor.tower.projectId,
        towerId: floor.towerId,
        floorNumber: saved.floorNumber,
        progress: saved.progress,
      },
    });

    return this.mapFloor(saved);
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const allProjects = await this.projects.find({
      relations: { towers: { floors: true } },
      order: { createdAt: 'DESC' },
    });
    const allPhotos = await this.photos.find();

    const summaries = allProjects.map((p) => this.mapProjectSummary(p));
    const totalProjects = summaries.length;
    const totalTowers = summaries.reduce((sum, p) => sum + p.towerCount, 0);
    const totalBudget = summaries.reduce((sum, p) => sum + p.budget, 0);
    const averageProgress =
      totalProjects === 0
        ? 0
        : Math.round(summaries.reduce((sum, p) => sum + p.overallProgress, 0) / totalProjects);

    const counts: Record<ProjectStatus, number> = {
      [ProjectStatus.PLANNING]: 0,
      [ProjectStatus.ACTIVE]: 0,
      [ProjectStatus.ON_HOLD]: 0,
      [ProjectStatus.COMPLETED]: 0,
    };
    for (const p of summaries) {
      counts[p.status] += 1;
    }

    return {
      totalProjects,
      activeProjects: counts[ProjectStatus.ACTIVE],
      planningProjects: counts[ProjectStatus.PLANNING],
      onHoldProjects: counts[ProjectStatus.ON_HOLD],
      completedProjects: counts[ProjectStatus.COMPLETED],
      totalTowers,
      totalBudget,
      averageProgress,
      totalPhotos: allPhotos.length,
      processedPhotos: allPhotos.filter((ph) => ph.status === UploadStatus.PROCESSED).length,
      statusBreakdown: Object.values(ProjectStatus).map((status) => ({
        status,
        count: counts[status],
      })),
      projectProgress: summaries.slice(0, 8).map((p) => ({
        code: p.code,
        name: p.name,
        progress: p.overallProgress,
        status: p.status,
      })),
    };
  }
}
