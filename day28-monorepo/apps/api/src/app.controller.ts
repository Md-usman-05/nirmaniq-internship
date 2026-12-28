import {
  Body,
  Controller,
  Delete,
  Get,
  InternalServerErrorException,
  NotFoundException,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AppService } from './app.service.js';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
import { Roles } from './auth/roles.decorator.js';
import { RolesGuard } from './auth/roles.guard.js';
import { DashboardStatsResponseDto } from './dashboard/dto/dashboard.dto.js';
import {
  CreateProjectDto,
  DeleteProjectResponseDto,
  PaginatedProjectsResponseDto,
  ProjectQueryDto,
  ProjectResponseDto,
  UpdateProjectDto,
} from './projects/dto/project.dto.js';
import {
  TowerOverviewResponseDto,
  UpdateFloorProgressDto,
} from './towers/dto/tower.dto.js';

@ApiBearerAuth('JWT-auth')
@ApiUnauthorizedResponse({ description: 'Missing or invalid Bearer token.' })
@ApiResponse({
  status: 451,
  description: 'Access token expired — call POST /auth/refresh.',
})
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class AppController {
  constructor(private readonly appService: AppService) {}

  @ApiTags('Dashboard')
  @Get('dashboard/stats')
  @ApiOperation({
    summary: 'Get executive dashboard KPI counts and recent projects',
  })
  @ApiOkResponse({ type: DashboardStatsResponseDto })
  getDashboardStats(): Promise<DashboardStatsResponseDto> {
    return this.appService.getDashboardStats();
  }

  @ApiTags('Projects')
  @Get('projects')
  @ApiOperation({
    summary: 'List projects with pagination, search, and status filter',
  })
  @ApiOkResponse({ type: PaginatedProjectsResponseDto })
  getProjects(
    @Query() query: ProjectQueryDto,
  ): Promise<PaginatedProjectsResponseDto> {
    return this.appService.findProjectsPaginated(query);
  }

  @ApiTags('Projects')
  @Get('projects/simulate-500')
  @ApiOperation({
    summary: 'Dev-only endpoint to trigger a simulated HTTP 500 error',
  })
  @ApiInternalServerErrorResponse({
    description: 'Simulated server error for testing Sonner toast handling.',
  })
  simulateServerError() {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }
    throw new InternalServerErrorException(
      'Simulated database deadlock on server (HTTP 500).',
    );
  }

  @ApiTags('Projects')
  @Get('projects/:id')
  @ApiOperation({ summary: 'Get a single project by ID' })
  @ApiParam({ name: 'id', description: 'Project UUID' })
  @ApiOkResponse({ type: ProjectResponseDto })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  getProject(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProjectResponseDto> {
    return this.appService.findProjectById(id);
  }

  @ApiTags('Projects')
  @Post('projects')
  @ApiOperation({ summary: 'Create a new construction project' })
  @ApiCreatedResponse({ type: ProjectResponseDto })
  @ApiConflictResponse({ description: 'Project code already exists.' })
  createProject(@Body() body: CreateProjectDto): Promise<ProjectResponseDto> {
    return this.appService.createProject(body);
  }

  @ApiTags('Projects')
  @Patch('projects/:id')
  @ApiOperation({ summary: 'Update an existing project' })
  @ApiParam({ name: 'id', description: 'Project UUID' })
  @ApiOkResponse({ type: ProjectResponseDto })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  updateProject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateProjectDto,
  ): Promise<ProjectResponseDto> {
    return this.appService.updateProject(id, body);
  }

  @ApiTags('Projects')
  @Delete('projects/:id')
  @ApiOperation({ summary: 'Delete a project by ID' })
  @ApiParam({ name: 'id', description: 'Project UUID' })
  @ApiOkResponse({ type: DeleteProjectResponseDto })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  @ApiForbiddenResponse({ description: 'Requires PM role.' })
  @Roles('PM')
  deleteProject(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<DeleteProjectResponseDto> {
    return this.appService.deleteProject(id);
  }

  @ApiTags('Towers')
  @Get('projects/:id/towers')
  @ApiOperation({ summary: 'Get tower floor progress overview for a project' })
  @ApiParam({ name: 'id', description: 'Project UUID' })
  @ApiOkResponse({ type: TowerOverviewResponseDto })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  getTowerOverview(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TowerOverviewResponseDto> {
    return this.appService.getTowerOverview(id);
  }

  @ApiTags('Towers')
  @Patch('projects/:id/towers/floors/:floorNumber')
  @ApiOperation({ summary: 'Update completion percentage for a tower floor' })
  @ApiParam({ name: 'id', description: 'Project UUID' })
  @ApiParam({ name: 'floorNumber', type: Number, example: 3 })
  @ApiOkResponse({ type: TowerOverviewResponseDto })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  updateFloorProgress(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('floorNumber', ParseIntPipe) floorNumber: number,
    @Body() body: UpdateFloorProgressDto,
  ): Promise<TowerOverviewResponseDto> {
    return this.appService.updateFloorProgress(id, floorNumber, body.progress);
  }
}
