import { Controller, Get, Query } from '@nestjs/common';
import { ListProjectsQueryDto } from './dto/list-projects-query.dto.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // GET /projects?page=1&limit=10&sort=createdAt&order=desc&search=tower&status=ACTIVE&startDate=2024-01-01
  @Get()
  findAll(@Query() query: ListProjectsQueryDto) {
    return this.projectsService.findAll(query);
  }
}