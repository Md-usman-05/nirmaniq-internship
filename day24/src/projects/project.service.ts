import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { Project, ProjectStatus } from './entities/project.entity.js';

@Injectable()
export class ProjectService {
  constructor(
    @InjectRepository(Project)
    private readonly projectRepository: Repository<Project>,
  ) {}

  async create(dto: CreateProjectDto): Promise<Project> {
    const code = dto.code?.trim();
    const name = dto.name?.trim();
    const location = dto.location?.trim();

    if (!code || !name || !location) {
      throw new BadRequestException(
        'Project code, name, and location are required.',
      );
    }

    if (typeof dto.budget !== 'number' || dto.budget < 0) {
      throw new BadRequestException('Project budget must be 0 or greater.');
    }

    const existing = await this.projectRepository.findOne({ where: { code } });
    if (existing) {
      throw new ConflictException(`Project with code "${code}" already exists.`);
    }

    const project = this.projectRepository.create({
      ...dto,
      code,
      name,
      location,
      status: dto.status ?? ProjectStatus.PLANNING,
    });

    return this.projectRepository.save(project);
  }

  async findAll(status?: ProjectStatus): Promise<Project[]> {
    if (status && !Object.values(ProjectStatus).includes(status)) {
      throw new BadRequestException(`Invalid project status "${status}".`);
    }

    return this.projectRepository.find({
      where: status ? { status } : {},
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Project> {
    if (!id?.trim()) {
      throw new BadRequestException('Project ID is required.');
    }

    const project = await this.projectRepository.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project with ID "${id}" not found.`);
    }

    return project;
  }

  async update(id: string, dto: UpdateProjectDto): Promise<Project> {
    if (!dto || !Object.values(dto).some((v) => v !== undefined)) {
      throw new BadRequestException(
        'At least one field must be provided for update.',
      );
    }

    if (dto.budget !== undefined && dto.budget < 0) {
      throw new BadRequestException('Project budget must be 0 or greater.');
    }

    if (dto.name !== undefined && !dto.name.trim()) {
      throw new BadRequestException('Project name cannot be empty.');
    }

    const project = await this.findOne(id);

    if (dto.code !== undefined) {
      const trimmedCode = dto.code.trim();
      if (!trimmedCode) {
        throw new BadRequestException('Project code cannot be empty.');
      }

      if (trimmedCode !== project.code) {
        const duplicate = await this.projectRepository.findOne({
          where: { code: trimmedCode },
        });
        if (duplicate) {
          throw new ConflictException(
            `Project with code "${trimmedCode}" already exists.`,
          );
        }
        project.code = trimmedCode;
      }
    }

    if (dto.name !== undefined) project.name = dto.name.trim();
    if (dto.location !== undefined) project.location = dto.location.trim();
    if (dto.status !== undefined) project.status = dto.status;
    if (dto.budget !== undefined) project.budget = dto.budget;

    return this.projectRepository.save(project);
  }

  async delete(id: string): Promise<{ deleted: true; id: string }> {
    const project = await this.findOne(id);
    await this.projectRepository.remove(project);
    return { deleted: true, id: project.id };
  }
}

