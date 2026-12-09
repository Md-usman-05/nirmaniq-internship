import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Cache } from 'cache-manager';
import { performance } from 'node:perf_hooks';
import { Repository } from 'typeorm';
import { Floor } from '../exercise1-entities/floor.entity.js';
import { ProgressEntry } from '../exercise1-entities/progress-entry.entity.js';
import { Project } from '../exercise1-entities/project.entity.js';
import { Tower } from '../exercise1-entities/tower.entity.js';
import { User } from '../exercise1-entities/user.entity.js';
import { CacheKeys, DASHBOARD_TTL_MS } from './cache-keys.js';

export interface DashboardStats {
  tenantId: string;
  totalProjects: number;
  totalTowers: number;
  averageCompletionPercentage: number;
  totalProgressEntries: number;
  computedAt: string;
}

@Injectable()
export class DashboardCacheService {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @InjectRepository(Project) private readonly projectRepo: Repository<Project>,
    @InjectRepository(Tower) private readonly towerRepo: Repository<Tower>,
    @InjectRepository(Floor) private readonly floorRepo: Repository<Floor>,
    @InjectRepository(ProgressEntry)
    private readonly progressRepo: Repository<ProgressEntry>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  /**
   * Checks Redis first. On cache miss, aggregates stats in PostgreSQL
   * and stores the result in Redis with a 5-minute TTL.
   */
  async getDashboardStats(tenantId: string) {
    const start = performance.now();
    const cacheKey = CacheKeys.dashboardStats(tenantId);

    const cached = await this.cacheManager.get<DashboardStats>(cacheKey);
    if (cached) {
      const responseTimeMs = Number((performance.now() - start).toFixed(2));
      return {
        source: 'REDIS_CACHE',
        cacheKey,
        ttlSeconds: DASHBOARD_TTL_MS / 1000,
        responseTimeMs,
        stats: cached,
      };
    }

    const [projectAgg, towerAgg, entryAgg] = await Promise.all([
      this.projectRepo
        .createQueryBuilder('p')
        .select('COUNT(p.id)', 'totalProjects')
        .where('p.tenantId = :tenantId', { tenantId })
        .getRawOne<{ totalProjects: string }>(),

      this.towerRepo
        .createQueryBuilder('t')
        .innerJoin('t.project', 'p')
        .select('COUNT(t.id)', 'totalTowers')
        .addSelect('COALESCE(AVG(t.completionPercentage), 0)', 'avgCompletion')
        .where('p.tenantId = :tenantId', { tenantId })
        .getRawOne<{ totalTowers: string; avgCompletion: string }>(),

      this.progressRepo
        .createQueryBuilder('pe')
        .innerJoin('pe.floor', 'f')
        .innerJoin('f.tower', 't')
        .innerJoin('t.project', 'p')
        .select('COUNT(pe.id)', 'totalEntries')
        .where('p.tenantId = :tenantId', { tenantId })
        .getRawOne<{ totalEntries: string }>(),
    ]);

    const stats: DashboardStats = {
      tenantId,
      totalProjects: Number(projectAgg?.totalProjects ?? 0),
      totalTowers: Number(towerAgg?.totalTowers ?? 0),
      averageCompletionPercentage: Number(
        Number(towerAgg?.avgCompletion ?? 0).toFixed(2),
      ),
      totalProgressEntries: Number(entryAgg?.totalEntries ?? 0),
      computedAt: new Date().toISOString(),
    };

    await this.cacheManager.set(cacheKey, stats, DASHBOARD_TTL_MS);

    const responseTimeMs = Number((performance.now() - start).toFixed(2));
    return {
      source: 'POSTGRES_DB',
      cacheKey,
      ttlSeconds: DASHBOARD_TTL_MS / 1000,
      responseTimeMs,
      stats,
    };
  }

  /**
   * Creates a progress entry, updates floor/tower completion %,
   * and immediately invalidates the tenant's Redis dashboard cache.
   */
  async createProgressEntry(dto: {
    floorId: string;
    reportedById: string;
    activity: string;
    percentage: number;
  }) {
    const floor = await this.floorRepo.findOne({
      where: { id: dto.floorId },
      relations: { tower: { project: true } },
    });
    if (!floor) {
      throw new NotFoundException(`Floor ${dto.floorId} not found`);
    }

    const entry = await this.progressRepo.save(
      this.progressRepo.create({
        floorId: floor.id,
        reportedById: dto.reportedById,
        activity: dto.activity,
        percentage: dto.percentage,
        status: 'PENDING',
      }),
    );

    // Recalculate floor & tower completion
    await this.floorRepo.update(floor.id, {
      completionPercentage: dto.percentage,
    });

    const avgRaw = await this.floorRepo
      .createQueryBuilder('f')
      .select('AVG(f.completionPercentage)', 'avg')
      .where('f.tower_id = :towerId', { towerId: floor.towerId })
      .getRawOne<{ avg: string }>();

    await this.towerRepo.update(floor.towerId, {
      completionPercentage: Number(
        Number(avgRaw?.avg ?? dto.percentage).toFixed(2),
      ),
    });

    // Invalidate stale Redis cache entries
    const tenantId = floor.tower.project.tenantId;
    const keysToInvalidate = [
      CacheKeys.dashboardStats(tenantId),
      CacheKeys.projectOverview(tenantId),
      CacheKeys.projectDetail(floor.tower.projectId),
    ];

    await Promise.all(keysToInvalidate.map((k) => this.cacheManager.del(k)));

    return {
      message: 'Progress entry created and dashboard cache invalidated.',
      entry,
      invalidatedKeys: keysToInvalidate,
    };
  }

  /**
   * Helper endpoint to inspect seeded IDs (floors, projects, PEs) for quick demos
   */
  async getDemoIds(tenantId: string) {
    const [projects, floors, users] = await Promise.all([
      this.projectRepo.find({
        where: { tenantId },
        relations: { towers: true, assignedUsers: true },
      }),
      this.floorRepo.find({ take: 5, relations: { tower: true } }),
      this.userRepo.find({ where: { tenantId } }),
    ]);

    return {
      projects: projects.map((p) => ({
        projectId: p.id,
        name: p.name,
        towerCount: p.towers.length,
        assignedUsers: p.assignedUsers.map((u) => ({
          id: u.id,
          name: u.name,
          role: u.role,
        })),
      })),
      sampleFloors: floors.map((f) => ({
        floorId: f.id,
        towerName: f.tower?.name,
        floorNumber: f.floorNumber,
      })),
      users: users.map((u) => ({ userId: u.id, name: u.name, role: u.role })),
    };
  }
}