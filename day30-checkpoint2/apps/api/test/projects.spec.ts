import { FloorStatus, ProjectStatus, UploadStatus, UserRole } from '@cpt/types';
import { BadRequestException, HttpStatus, NotFoundException, type ArgumentsHost } from '@nestjs/common';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { QueryFailedError, type Repository } from 'typeorm';
import type { JwtPayload } from '../src/auth/jwt-auth.guard';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter';
import type { PiiSafeLogger } from '../src/common/logger/pii-safe.logger';
import type {
  FloorEntity,
  ProgressPhotoEntity,
  ProjectEntity,
  TowerEntity,
} from '../src/database/entities';
import { ProjectsController } from '../src/projects/projects.controller';
import {
  deriveFloorStatus,
  escapeLikeWildcards,
  ProjectsService,
} from '../src/projects/projects.service';

describe('ProjectsService, Controller & GlobalExceptionFilter', () => {
  const actor: JwtPayload = {
    sub: 'u-pm',
    email: 'pm@nirmaniq.com',
    name: 'Priya Manager',
    role: UserRole.PM,
    type: 'access',
  };

  it('escapes SQL LIKE wildcards and derives floor status accurately', () => {
    expect(escapeLikeWildcards('50%_test\\a')).toBe('50\\%\\_test\\\\a');
    expect(deriveFloorStatus(0)).toBe(FloorStatus.NOT_STARTED);
    expect(deriveFloorStatus(55)).toBe(FloorStatus.IN_PROGRESS);
    expect(deriveFloorStatus(100)).toBe(FloorStatus.COMPLETED);
  });

  it('executes full project, tower, floor, dashboard, and NotFound workflows', async () => {
    const now = new Date();
    const floor: FloorEntity = {
      id: 'f-1',
      towerId: 't-1',
      tower: { id: 't-1', projectId: 'p-1' } as TowerEntity,
      floorNumber: 1,
      name: 'Floor 1',
      progress: 40,
      status: FloorStatus.IN_PROGRESS,
      notes: null,
      updatedAt: now,
    };
    const tower: TowerEntity = {
      id: 't-1',
      projectId: 'p-1',
      project: {} as ProjectEntity,
      code: 'NRQ-101-T1',
      name: 'Tower 1',
      totalFloors: 1,
      floors: [floor],
      createdAt: now,
    };
    const project: ProjectEntity = {
      id: 'p-1',
      code: 'NRQ-101',
      name: 'Skyline',
      location: 'Bengaluru',
      clientName: 'Prestige',
      status: ProjectStatus.ACTIVE,
      budget: '50000000',
      towers: [tower],
      photos: [
        {
          id: 'ph-1',
          projectId: 'p-1',
          floorId: 'f-1',
          tusUploadId: 'tus-1',
          fileName: 'site.png',
          mimeType: 'image/png',
          sizeBytes: 1200,
          objectKey: 'tus-1',
          status: UploadStatus.PROCESSED,
          metadata: null,
          createdAt: now,
        } as ProgressPhotoEntity,
      ],
      createdAt: now,
      updatedAt: now,
    };

    const qb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[project], 1]),
    };

    const projectRepo = {
      createQueryBuilder: jest.fn(() => qb),
      findOne: jest.fn().mockResolvedValue(project),
      find: jest.fn().mockResolvedValue([project]),
      create: jest.fn((d: Partial<ProjectEntity>) => ({ ...project, ...d })),
      save: jest.fn(async (d: ProjectEntity) => d),
      remove: jest.fn(async () => project),
    } as unknown as Repository<ProjectEntity>;

    const towerRepo = {
      create: jest.fn((d: Partial<TowerEntity>) => ({ ...tower, ...d })),
      save: jest.fn(async (d: TowerEntity) => d),
    } as unknown as Repository<TowerEntity>;

    const floorRepo = {
      findOne: jest.fn().mockResolvedValue(floor),
      create: jest.fn((d: Partial<FloorEntity>) => ({ ...floor, ...d })),
      save: jest.fn(async (d: FloorEntity | FloorEntity[]) => d),
    } as unknown as Repository<FloorEntity>;

    const photoRepo = {
      find: jest.fn().mockResolvedValue(project.photos),
    } as unknown as Repository<ProgressPhotoEntity>;

    const events = { emit: jest.fn() } as unknown as EventEmitter2;

    const service = new ProjectsService(projectRepo, towerRepo, floorRepo, photoRepo, events);
    const controller = new ProjectsController(service);

    const list = await controller.findAll({
      page: 1,
      limit: 5,
      search: 'Sky',
      status: ProjectStatus.ACTIVE,
    });
    expect(list.meta.total).toBe(1);
    expect(list.data[0].overallProgress).toBe(40);

    const listDefault = await controller.findAll({});
    expect(listDefault.meta.page).toBe(1);

    const detail = await controller.findOne('p-1');
    expect(detail.towers).toHaveLength(1);
    expect(detail.photos).toHaveLength(1);

    const created = await controller.create(
      { code: 'nrq-200', name: 'New Tower', location: 'Hyd', clientName: 'Client', budget: 1000 },
      { user: actor } as never,
    );
    expect(created.code).toBe('NRQ-200');

    const updated = await controller.update(
      'p-1',
      { name: 'Skyline II', location: 'BLR', clientName: 'P2', status: ProjectStatus.COMPLETED, budget: 60000000 },
      { user: actor } as never,
    );
    expect(updated.status).toBe(ProjectStatus.COMPLETED);

    const createdTower = await controller.createTower(
      'p-1',
      { code: 't2', name: 'East Wing', totalFloors: 2 },
      { user: actor } as never,
    );
    expect(createdTower.floors).toHaveLength(2);

    const updatedFloor = await controller.updateFloorProgress(
      'f-1',
      { progress: 100, notes: 'Done' },
      { user: actor } as never,
    );
    expect(updatedFloor.status).toBe(FloorStatus.COMPLETED);

    const stats = await controller.getDashboardStats();
    expect(stats.totalProjects).toBe(1);
    expect(stats.processedPhotos).toBe(1);

    (projectRepo.find as jest.Mock).mockResolvedValueOnce([]);
    const emptyStats = await controller.getDashboardStats();
    expect(emptyStats.averageProgress).toBe(0);

    const deleted = await controller.remove('p-1', { user: actor } as never);
    expect(deleted.deleted).toBe(true);
    expect(events.emit).toHaveBeenCalledTimes(5);

    (projectRepo.findOne as jest.Mock).mockResolvedValue(null);
    (floorRepo.findOne as jest.Mock).mockResolvedValue(null);
    await expect(controller.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
    await expect(controller.update('missing', { name: 'X' }, { user: actor } as never)).rejects.toBeInstanceOf(NotFoundException);
    await expect(controller.remove('missing', { user: actor } as never)).rejects.toBeInstanceOf(NotFoundException);
    await expect(controller.createTower('missing', { code: 'T', name: 'N', totalFloors: 1 }, { user: actor } as never)).rejects.toBeInstanceOf(NotFoundException);
    await expect(controller.updateFloorProgress('missing', { progress: 10 }, { user: actor } as never)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('maps HttpException, Postgres 23505, 22P02, and unknown errors in GlobalExceptionFilter', () => {
    const logger = { error: jest.fn() } as unknown as PiiSafeLogger;
    const filter = new GlobalExceptionFilter(logger);
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ url: '/projects', method: 'POST' }),
      }),
    } as unknown as ArgumentsHost;

    filter.catch(new BadRequestException('Bad input'), host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.BAD_REQUEST);

    const dupErr = new QueryFailedError('INSERT', [], Object.assign(new Error('dup'), { code: '23505' }));
    filter.catch(dupErr, host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.CONFLICT);

    const uuidErr = new QueryFailedError('SELECT', [], Object.assign(new Error('bad'), { code: '22P02' }));
    filter.catch(uuidErr, host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.BAD_REQUEST);

    filter.catch(new Error('boom'), host);
    expect(status).toHaveBeenLastCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(logger.error).toHaveBeenCalledTimes(1);
  });
});
