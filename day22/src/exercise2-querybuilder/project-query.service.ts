import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../exercise1-entities/user.entity.js';
import { Project } from '../exercise1-entities/project.entity.js';
import { Tower } from '../exercise1-entities/tower.entity.js';
import { Floor } from '../exercise1-entities/floor.entity.js';
import { ProgressEntry } from '../exercise1-entities/progress-entry.entity.js';

@Injectable()
export class ProjectQueryService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Tower)
    private readonly towerRepo: Repository<Tower>,
    @InjectRepository(Floor)
    private readonly floorRepo: Repository<Floor>,
    @InjectRepository(ProgressEntry)
    private readonly progressRepo: Repository<ProgressEntry>,
  ) {}

  /**
   * Single QueryBuilder query (0 N+1 queries):
   * Fetches all projects for a tenant with:
   *  1. Tower count
   *  2. Assigned PE name (role = 'PE')
   *  3. Latest progress entry per tower
   */
  async getTenantProjectsOverview(tenantId: string) {
    const projects = await this.projectRepo
      .createQueryBuilder('project')
      // 1. Join only assigned users who have role = 'PE'
      .leftJoinAndSelect(
        'project.assignedUsers',
        'peUser',
        'peUser.role = :peRole',
        { peRole: 'PE' },
      )
      // 2. Join all towers belonging to each project
      .leftJoinAndSelect('project.towers', 'tower')
      // 3. Join only the floor that holds the single latest progress entry for that tower
      .leftJoinAndSelect(
        'tower.floors',
        'floor',
        `floor.id = (
          SELECT pe.floor_id
          FROM progress_entries pe
          INNER JOIN floors f ON f.id = pe.floor_id
          WHERE f.tower_id = tower.id
          ORDER BY pe."createdAt" DESC, pe.id DESC
          LIMIT 1
        )`,
      )
      // 4. Join only that single latest progress entry per tower
      .leftJoinAndSelect(
        'floor.progressEntries',
        'latestEntry',
        `latestEntry.id = (
          SELECT pe.id
          FROM progress_entries pe
          INNER JOIN floors f ON f.id = pe.floor_id
          WHERE f.tower_id = tower.id
          ORDER BY pe."createdAt" DESC, pe.id DESC
          LIMIT 1
        )`,
      )
      // 5. Join the engineer who reported that latest entry
      .leftJoinAndSelect('latestEntry.reportedBy', 'reporter')
      .where('project.tenantId = :tenantId', { tenantId })
      .orderBy('project.createdAt', 'DESC')
      .addOrderBy('tower.name', 'ASC')
      .getMany();

    return projects.map((project) => ({
      projectId: project.id,
      projectName: project.name,
      location: project.location,
      status: project.status,
      towerCount: project.towers?.length ?? 0,
      assignedPeName: project.assignedUsers?.[0]?.name ?? 'Unassigned',
      assignedPeNames: project.assignedUsers?.map((u) => u.name) ?? [],
      towers: (project.towers ?? []).map((tower) => {
        const latestFloor = tower.floors?.[0];
        const latestEntry = latestFloor?.progressEntries?.[0];

        return {
          towerId: tower.id,
          towerName: tower.name,
          completionPercentage: tower.completionPercentage,
          latestProgress: latestEntry
            ? {
                entryId: latestEntry.id,
                floorNumber: latestFloor.floorNumber,
                activity: latestEntry.activity,
                percentage: latestEntry.percentage,
                status: latestEntry.status,
                reportedBy: latestEntry.reportedBy?.name ?? null,
                createdAt: latestEntry.createdAt,
              }
            : null,
        };
      }),
    }));
  }

  /**
   * Idempotent helper to seed realistic test data for demoing Exercise 2
   */
  async seedSampleData() {
    const tenantId = 'nirman-corp';
    const existing = await this.projectRepo.count({ where: { tenantId } });
    if (existing > 0) {
      return { message: 'Sample data already seeded for nirman-corp.' };
    }

    const pe1 = await this.userRepo.save(
      this.userRepo.create({
        tenantId,
        name: 'Ravi Kumar',
        email: 'ravi.pe@nirmaniq.com',
        role: 'PE',
      }),
    );

    const pe2 = await this.userRepo.save(
      this.userRepo.create({
        tenantId,
        name: 'Ananya Sharma',
        email: 'ananya.pe@nirmaniq.com',
        role: 'PE',
      }),
    );

    const se = await this.userRepo.save(
      this.userRepo.create({
        tenantId,
        name: 'Md Usman',
        email: 'usman.se@nirmaniq.com',
        role: 'SE',
      }),
    );

    const project1 = await this.projectRepo.save(
      this.projectRepo.create({
        tenantId,
        name: 'Skyline Residency',
        location: 'Bengaluru',
        status: 'ACTIVE',
        assignedUsers: [pe1, se],
      }),
    );

    const project2 = await this.projectRepo.save(
      this.projectRepo.create({
        tenantId,
        name: 'Nirman Tech Park',
        location: 'Hyderabad',
        status: 'ACTIVE',
        assignedUsers: [pe2],
      }),
    );

    const towerA = await this.towerRepo.save(
      this.towerRepo.create({
        projectId: project1.id,
        name: 'Tower A',
        totalFloors: 15,
        completionPercentage: 65,
      }),
    );

    const towerB = await this.towerRepo.save(
      this.towerRepo.create({
        projectId: project1.id,
        name: 'Tower B',
        totalFloors: 12,
        completionPercentage: 40,
      }),
    );

    const towerC = await this.towerRepo.save(
      this.towerRepo.create({
        projectId: project2.id,
        name: 'Tower C',
        totalFloors: 20,
        completionPercentage: 25,
      }),
    );

    const floorA4 = await this.floorRepo.save(
      this.floorRepo.create({ towerId: towerA.id, floorNumber: 4, completionPercentage: 100 }),
    );
    const floorA5 = await this.floorRepo.save(
      this.floorRepo.create({ towerId: towerA.id, floorNumber: 5, completionPercentage: 80 }),
    );
    const floorB2 = await this.floorRepo.save(
      this.floorRepo.create({ towerId: towerB.id, floorNumber: 2, completionPercentage: 55 }),
    );
    const floorC1 = await this.floorRepo.save(
      this.floorRepo.create({ towerId: towerC.id, floorNumber: 1, completionPercentage: 90 }),
    );

    // Older entry on Tower A (should NOT be returned as latest)
    await this.progressRepo.save(
      this.progressRepo.create({
        floorId: floorA4.id,
        reportedById: se.id,
        activity: 'Column Concreting',
        percentage: 100,
        status: 'APPROVED',
        createdAt: new Date('2026-12-08T10:00:00Z'),
      }),
    );

    // Latest entry on Tower A (SHOULD be returned)
    await this.progressRepo.save(
      this.progressRepo.create({
        floorId: floorA5.id,
        reportedById: se.id,
        activity: 'Slab Casting',
        percentage: 80,
        status: 'PENDING',
        createdAt: new Date('2026-12-09T14:30:00Z'),
      }),
    );

    // Latest entry on Tower B
    await this.progressRepo.save(
      this.progressRepo.create({
        floorId: floorB2.id,
        reportedById: se.id,
        activity: 'Brickwork & Masonry',
        percentage: 55,
        status: 'APPROVED',
        createdAt: new Date('2026-12-09T11:00:00Z'),
      }),
    );

    // Latest entry on Tower C
    await this.progressRepo.save(
      this.progressRepo.create({
        floorId: floorC1.id,
        reportedById: pe2.id,
        activity: 'Foundation Waterproofing',
        percentage: 90,
        status: 'APPROVED',
        createdAt: new Date('2026-12-09T16:00:00Z'),
      }),
    );

    return {
      message: 'Seeded 2 projects, 3 towers, 4 floors, and 4 progress entries for nirman-corp.',
    };
  }
}