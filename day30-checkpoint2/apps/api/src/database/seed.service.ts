import { FloorStatus, ProjectStatus, UserRole } from '@cpt/types';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hashPassword } from '../auth/password.util';
import { PiiSafeLogger } from '../common/logger/pii-safe.logger';
import { MinioService } from '../common/storage/minio.service';
import { FloorEntity, ProjectEntity, TowerEntity, UserEntity } from './entities';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(ProjectEntity) private readonly projects: Repository<ProjectEntity>,
    @InjectRepository(TowerEntity) private readonly towers: Repository<TowerEntity>,
    @InjectRepository(FloorEntity) private readonly floors: Repository<FloorEntity>,
    private readonly minio: MinioService,
    private readonly logger: PiiSafeLogger,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.minio.ensureBucket();
    } catch (err: unknown) {
      this.logger.warn({ msg: 'MinIO bucket init warning', err }, 'SeedService');
    }

    const userCount = await this.users.count();
    if (userCount === 0) {
      await this.users.save([
        this.users.create({
          email: 'admin@nirmaniq.com',
          name: 'Usman Admin',
          passwordHash: hashPassword('Admin@123'),
          role: UserRole.ADMIN,
        }),
        this.users.create({
          email: 'pm@nirmaniq.com',
          name: 'Priya Manager',
          passwordHash: hashPassword('Manager@123'),
          role: UserRole.PM,
        }),
        this.users.create({
          email: 'se@nirmaniq.com',
          name: 'Ravi Site Engineer',
          passwordHash: hashPassword('Engineer@123'),
          role: UserRole.SE,
        }),
      ]);
      this.logger.log('Seeded 3 default RBAC users (ADMIN, PM, SE)', 'SeedService');
    }

    if (process.env.NODE_ENV === 'test') return;

    const projectCount = await this.projects.count();
    if (projectCount > 0) return;

    const seedSpecs = [
      {
        code: 'NRQ-101',
        name: 'Skyline Tower A',
        location: 'Whitefield, Bengaluru',
        clientName: 'Prestige BuildTech',
        status: ProjectStatus.ACTIVE,
        budget: '55000000',
        progresses: [100, 85, 60, 20],
      },
      {
        code: 'NRQ-102',
        name: 'Emerald Commercial Hub',
        location: 'Electronic City, Bengaluru',
        clientName: 'Brigade Commercial',
        status: ProjectStatus.PLANNING,
        budget: '42000000',
        progresses: [40, 10, 0, 0],
      },
      {
        code: 'NRQ-103',
        name: 'Marina Residency Phase II',
        location: 'Sarjapur Road, Bengaluru',
        clientName: 'Sobha Urban',
        status: ProjectStatus.ACTIVE,
        budget: '68000000',
        progresses: [100, 100, 75, 45],
      },
      {
        code: 'NRQ-104',
        name: 'Orion Logistics Park',
        location: 'Devanahalli, Bengaluru',
        clientName: 'Embassy Industrial',
        status: ProjectStatus.ON_HOLD,
        budget: '31000000',
        progresses: [100, 50, 0, 0],
      },
      {
        code: 'NRQ-105',
        name: 'Vertex Tech Campus',
        location: 'Hebbal, Bengaluru',
        clientName: 'RMZ Corp',
        status: ProjectStatus.COMPLETED,
        budget: '84000000',
        progresses: [100, 100, 100, 100],
      },
    ];

    for (const spec of seedSpecs) {
      const project = await this.projects.save(
        this.projects.create({
          code: spec.code,
          name: spec.name,
          location: spec.location,
          clientName: spec.clientName,
          status: spec.status,
          budget: spec.budget,
        }),
      );

      const tower = await this.towers.save(
        this.towers.create({
          projectId: project.id,
          code: `${spec.code}-T1`,
          name: `${spec.name} — Tower 1`,
          totalFloors: spec.progresses.length,
        }),
      );

      const labels = ['Foundation & Podium', 'Structural Slab', 'Core Columns', 'Roof Deck'];
      const floorEntities = spec.progresses.map((progress, idx) =>
        this.floors.create({
          towerId: tower.id,
          floorNumber: idx + 1,
          name: `Floor ${idx + 1} — ${labels[idx]}`,
          progress,
          status:
            progress === 0
              ? FloorStatus.NOT_STARTED
              : progress === 100
                ? FloorStatus.COMPLETED
                : FloorStatus.IN_PROGRESS,
          notes: progress === 100 ? 'QA signed off' : null,
        }),
      );
      await this.floors.save(floorEntities);
    }

    this.logger.log('Seeded 5 sample construction projects with towers and floors', 'SeedService');
  }
}
