import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { Cache } from 'cache-manager';
import { DataSource } from 'typeorm';
import { Comment } from '../exercise1-entities/comment.entity.js';
import { ProgressEntry } from '../exercise1-entities/progress-entry.entity.js';
import { Project } from '../exercise1-entities/project.entity.js';
import { Tower } from '../exercise1-entities/tower.entity.js';
import { User } from '../exercise1-entities/user.entity.js';
import { CacheKeys } from '../day22-ex3-redis-cache/cache-keys.js';

@Injectable()
export class ProjectTransferService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  /**
   * POST /projects/:id/transfer
   * Atomically reassigns a project, all its towers, and its PE-owned progress entries
   * to a new PE using QueryRunner, then invalidates all affected Redis caches.
   * Pass simulateFailure: true to test full automatic rollback.
   */
  async transferProjectToNewPe(
    projectId: string,
    newPeId: string,
    simulateFailure = false,
  ) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let tenantId = '';
    let previousPeIds: string[] = [];
    let updatedTowersCount = 0;
    let updatedEntriesCount = 0;
    let projectName = '';
    let newPeName = '';

    try {
      const project = await queryRunner.manager.findOne(Project, {
        where: { id: projectId },
        relations: { assignedUsers: true, towers: true },
      });
      if (!project) {
        throw new NotFoundException(`Project ${projectId} not found`);
      }

      const newPe = await queryRunner.manager.findOne(User, {
        where: { id: newPeId },
      });
      if (!newPe) {
        throw new NotFoundException(`Target user ${newPeId} not found`);
      }
      if (newPe.role !== 'PE') {
        throw new BadRequestException(
          `Target user "${newPe.name}" has role "${newPe.role}", but must have role "PE".`,
        );
      }

      tenantId = project.tenantId;
      projectName = project.name;
      newPeName = newPe.name;

      // 1. Replace old PE(s) in project_users join table while keeping non-PE members (e.g. SE)
      previousPeIds = project.assignedUsers
        .filter((u) => u.role === 'PE')
        .map((u) => u.id);

      const nonPeMembers = project.assignedUsers.filter((u) => u.role !== 'PE');
      project.assignedUsers = [...nonPeMembers, newPe];
      await queryRunner.manager.save(Project, project);

      // 2. Reassign all towers in this project to the new PE
      const towerUpdate = await queryRunner.manager
        .createQueryBuilder()
        .update(Tower)
        .set({ assignedPeId: newPe.id })
        .where('project_id = :projectId', { projectId: project.id })
        .execute();
      updatedTowersCount = towerUpdate.affected ?? 0;

      // 3. Reassign progress entries & comments owned by the previous PE(s) on this project's towers
      const towerIds = project.towers.map((t) => t.id);
      if (towerIds.length > 0 && previousPeIds.length > 0) {
        const entryUpdate = await queryRunner.manager
          .createQueryBuilder()
          .update(ProgressEntry)
          .set({ reportedById: newPe.id })
          .where('reported_by_id IN (:...oldPeIds)', { oldPeIds: previousPeIds })
          .andWhere(
            `floor_id IN (SELECT id FROM floors WHERE tower_id IN (:...towerIds))`,
            { towerIds },
          )
          .execute();
        updatedEntriesCount = entryUpdate.affected ?? 0;

        await queryRunner.manager
          .createQueryBuilder()
          .update(Comment)
          .set({ authorId: newPe.id })
          .where('author_id IN (:...oldPeIds)', { oldPeIds: previousPeIds })
          .andWhere(
            `progress_entry_id IN (
              SELECT pe.id FROM progress_entries pe
              INNER JOIN floors f ON f.id = pe.floor_id
              WHERE f.tower_id IN (:...towerIds)
            )`,
            { towerIds },
          )
          .execute();
      }

      // Optional fault injection for live rollback demonstration
      if (simulateFailure) {
        throw new InternalServerErrorException(
          'Simulated DB crash mid-transfer — rolling back all changes!',
        );
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    // 4. Invalidate all relevant caches ONLY AFTER successful commit
    const keysToInvalidate = [
      CacheKeys.dashboardStats(tenantId),
      CacheKeys.projectOverview(tenantId),
      CacheKeys.projectDetail(projectId),
      CacheKeys.peProjects(newPeId),
      ...previousPeIds.map((id) => CacheKeys.peProjects(id)),
    ];

    await Promise.all(keysToInvalidate.map((key) => this.cacheManager.del(key)));

    return {
      status: 'COMMITTED',
      projectId,
      projectName,
      previousPeIds,
      newPe: { id: newPeId, name: newPeName },
      reassignedTowers: updatedTowersCount,
      reassignedProgressEntries: updatedEntriesCount,
      invalidatedCacheKeys: keysToInvalidate,
    };
  }
}