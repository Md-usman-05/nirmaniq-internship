import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { Project, ProjectStatus } from './entities/project.entity.js';
import { ProjectService } from './project.service.js';

describe('ProjectService', () => {
  let service: ProjectService;

  const mockProjectRepo = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const sampleProject: Project = {
    id: 'proj-uuid-001',
    code: 'NRQ-101',
    name: 'Skyline Tower Residences',
    location: 'Whitefield, Bangalore',
    status: ProjectStatus.ACTIVE,
    budget: 50000000,
    createdAt: new Date('2026-01-10T09:00:00.000Z'),
    updatedAt: new Date('2026-01-10T09:00:00.000Z'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectService,
        {
          provide: getRepositoryToken(Project),
          useValue: mockProjectRepo,
        },
      ],
    }).compile();

    service = module.get<ProjectService>(ProjectService);
    jest.clearAllMocks();
  });

  // ---------------------------------------------------------------------------
  // create()
  // ---------------------------------------------------------------------------
  describe('create', () => {
    const validDto: CreateProjectDto = {
      code: 'NRQ-101',
      name: 'Skyline Tower Residences',
      location: 'Whitefield, Bangalore',
      status: ProjectStatus.ACTIVE,
      budget: 50000000,
    };

    it('should create project when valid DTO is provided', async () => {
      mockProjectRepo.findOne.mockResolvedValue(null);
      mockProjectRepo.create.mockReturnValue(sampleProject);
      mockProjectRepo.save.mockResolvedValue(sampleProject);

      const result = await service.create(validDto);

      expect(result).toEqual(sampleProject);
      expect(mockProjectRepo.findOne).toHaveBeenCalledWith({
        where: { code: 'NRQ-101' },
      });
      expect(mockProjectRepo.create).toHaveBeenCalledWith({
        ...validDto,
        status: ProjectStatus.ACTIVE,
      });
      expect(mockProjectRepo.save).toHaveBeenCalledWith(sampleProject);
    });

    it('should default status to PLANNING when status is omitted', async () => {
      const dtoWithoutStatus: CreateProjectDto = {
        code: 'NRQ-102',
        name: 'Emerald Plaza',
        location: 'Hyderabad',
        budget: 12000000,
      };
      const created = {
        ...sampleProject,
        ...dtoWithoutStatus,
        status: ProjectStatus.PLANNING,
      };

      mockProjectRepo.findOne.mockResolvedValue(null);
      mockProjectRepo.create.mockReturnValue(created);
      mockProjectRepo.save.mockResolvedValue(created);

      const result = await service.create(dtoWithoutStatus);

      expect(result.status).toBe(ProjectStatus.PLANNING);
      expect(mockProjectRepo.create).toHaveBeenCalledWith({
        ...dtoWithoutStatus,
        status: ProjectStatus.PLANNING,
      });
    });

    it('should throw BadRequestException when required text fields are blank', async () => {
      await expect(
        service.create({ ...validDto, name: '   ' }),
      ).rejects.toThrow(BadRequestException);

      expect(mockProjectRepo.findOne).not.toHaveBeenCalled();
      expect(mockProjectRepo.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when budget is negative', async () => {
      await expect(
        service.create({ ...validDto, budget: -500 }),
      ).rejects.toThrow(BadRequestException);

      expect(mockProjectRepo.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when project code already exists', async () => {
      mockProjectRepo.findOne.mockResolvedValue(sampleProject);

      await expect(service.create(validDto)).rejects.toThrow(ConflictException);
      expect(mockProjectRepo.save).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // findAll()
  // ---------------------------------------------------------------------------
  describe('findAll', () => {
    it('should return all projects ordered by createdAt DESC', async () => {
      const projects = [sampleProject];
      mockProjectRepo.find.mockResolvedValue(projects);

      const result = await service.findAll();

      expect(result).toEqual(projects);
      expect(mockProjectRepo.find).toHaveBeenCalledWith({
        where: {},
        order: { createdAt: 'DESC' },
      });
    });

    it('should filter projects by status when status is provided', async () => {
      mockProjectRepo.find.mockResolvedValue([sampleProject]);

      const result = await service.findAll(ProjectStatus.ACTIVE);

      expect(result).toHaveLength(1);
      expect(mockProjectRepo.find).toHaveBeenCalledWith({
        where: { status: ProjectStatus.ACTIVE },
        order: { createdAt: 'DESC' },
      });
    });

    it('should return empty array when no projects exist', async () => {
      mockProjectRepo.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });

    it('should throw BadRequestException when invalid status filter is provided', async () => {
      await expect(
        service.findAll('INVALID_STATUS' as ProjectStatus),
      ).rejects.toThrow(BadRequestException);

      expect(mockProjectRepo.find).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // findOne()
  // ---------------------------------------------------------------------------
  describe('findOne', () => {
    it('should return project when ID exists', async () => {
      mockProjectRepo.findOne.mockResolvedValue(sampleProject);

      const result = await service.findOne('proj-uuid-001');

      expect(result).toEqual(sampleProject);
      expect(mockProjectRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'proj-uuid-001' },
      });
    });

    it('should throw NotFoundException when project does not exist', async () => {
      mockProjectRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne('missing-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when ID is empty', async () => {
      await expect(service.findOne('   ')).rejects.toThrow(BadRequestException);
      expect(mockProjectRepo.findOne).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // update()
  // ---------------------------------------------------------------------------
  describe('update', () => {
    it('should update project fields when valid DTO is provided', async () => {
      const existing = { ...sampleProject };
      const dto: UpdateProjectDto = {
        name: 'Skyline Tower Phase 2',
        status: ProjectStatus.COMPLETED,
        budget: 65000000,
      };
      const updated = { ...existing, ...dto };

      mockProjectRepo.findOne.mockResolvedValue(existing);
      mockProjectRepo.save.mockResolvedValue(updated);

      const result = await service.update(existing.id, dto);

      expect(result.name).toBe('Skyline Tower Phase 2');
      expect(result.status).toBe(ProjectStatus.COMPLETED);
      expect(result.budget).toBe(65000000);
      expect(mockProjectRepo.save).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when updating a non-existent project', async () => {
      mockProjectRepo.findOne.mockResolvedValue(null);

      await expect(
        service.update('missing-id', { name: 'Updated Name' }),
      ).rejects.toThrow(NotFoundException);

      expect(mockProjectRepo.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when update payload is empty', async () => {
      await expect(service.update('proj-uuid-001', {})).rejects.toThrow(
        BadRequestException,
      );

      expect(mockProjectRepo.findOne).not.toHaveBeenCalled();
      expect(mockProjectRepo.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when updated budget is negative', async () => {
      await expect(
        service.update('proj-uuid-001', { budget: -100 }),
      ).rejects.toThrow(BadRequestException);

      expect(mockProjectRepo.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when changing code to an already existing code', async () => {
      const existing = { ...sampleProject };
      const anotherProject = { ...sampleProject, id: 'proj-uuid-999', code: 'NRQ-999' };

      mockProjectRepo.findOne
        .mockResolvedValueOnce(existing)        // 1st call: findOne(id)
        .mockResolvedValueOnce(anotherProject); // 2nd call: duplicate code check

      await expect(
        service.update(existing.id, { code: 'NRQ-999' }),
      ).rejects.toThrow(ConflictException);

      expect(mockProjectRepo.save).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // delete()
  // ---------------------------------------------------------------------------
  describe('delete', () => {
    it('should delete project and return confirmation when ID exists', async () => {
      mockProjectRepo.findOne.mockResolvedValue(sampleProject);
      mockProjectRepo.remove.mockResolvedValue(sampleProject);

      const result = await service.delete('proj-uuid-001');

      expect(result).toEqual({ deleted: true, id: 'proj-uuid-001' });
      expect(mockProjectRepo.remove).toHaveBeenCalledWith(sampleProject);
    });

    it('should throw NotFoundException when deleting a non-existent project', async () => {
      mockProjectRepo.findOne.mockResolvedValue(null);

      await expect(service.delete('missing-id')).rejects.toThrow(
        NotFoundException,
      );

      expect(mockProjectRepo.remove).not.toHaveBeenCalled();
    });
  });
});

