import { UserRole } from '@cpt/types';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { type AuthenticatedRequest, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  CreateProjectDto,
  CreateTowerDto,
  ProjectQueryDto,
  UpdateFloorProgressDto,
  UpdateProjectDto,
} from './projects.dto';
import { ProjectsService } from './projects.service';

@ApiBearerAuth('JWT-auth')
@ApiUnauthorizedResponse({ description: 'Missing or invalid Bearer token.' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @ApiTags('Dashboard')
  @Get('dashboard/stats')
  @ApiOperation({ summary: 'Get aggregated dashboard KPIs and chart datasets' })
  @ApiOkResponse({ description: 'Dashboard summary metrics.' })
  getDashboardStats() {
    return this.projectsService.getDashboardStats();
  }

  @ApiTags('Projects')
  @Get('projects')
  @ApiOperation({ summary: 'List projects with pagination, search, status filter, and sorting' })
  @ApiOkResponse({ description: 'Paginated project list.' })
  findAll(@Query() query: ProjectQueryDto) {
    return this.projectsService.findAll(query);
  }

  @ApiTags('Projects')
  @Get('projects/:id')
  @ApiOperation({ summary: 'Get full project details with towers, floors, and photos' })
  @ApiOkResponse({ description: 'Project details.' })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.findOne(id);
  }

  @ApiTags('Projects')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @Post('projects')
  @ApiOperation({ summary: 'Create a new construction project (ADMIN/PM only)' })
  @ApiCreatedResponse({ description: 'Project created.' })
  @ApiForbiddenResponse({ description: 'Requires ADMIN or PM role.' })
  @ApiConflictResponse({ description: 'Project code already exists.' })
  create(@Body() dto: CreateProjectDto, @Req() req: AuthenticatedRequest) {
    return this.projectsService.create(dto, req.user!);
  }

  @ApiTags('Projects')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @Patch('projects/:id')
  @ApiOperation({ summary: 'Update project details (ADMIN/PM only)' })
  @ApiOkResponse({ description: 'Project updated.' })
  @ApiForbiddenResponse({ description: 'Requires ADMIN or PM role.' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProjectDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.projectsService.update(id, dto, req.user!);
  }

  @ApiTags('Projects')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @Delete('projects/:id')
  @ApiOperation({ summary: 'Delete a project and its towers/floors (ADMIN/PM only)' })
  @ApiOkResponse({ description: 'Project deleted.' })
  @ApiForbiddenResponse({ description: 'Requires ADMIN or PM role.' })
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.projectsService.remove(id, req.user!);
  }

  @ApiTags('Towers')
  @Roles(UserRole.ADMIN, UserRole.PM)
  @Post('projects/:id/towers')
  @ApiOperation({ summary: 'Add a tower and auto-generate its floors (ADMIN/PM only)' })
  @ApiCreatedResponse({ description: 'Tower created with floors.' })
  @ApiForbiddenResponse({ description: 'Requires ADMIN or PM role.' })
  createTower(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateTowerDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.projectsService.createTower(id, dto, req.user!);
  }

  @ApiTags('Floors')
  @Roles(UserRole.ADMIN, UserRole.PM, UserRole.SE)
  @Patch('floors/:id/progress')
  @ApiOperation({ summary: 'Update floor completion percentage and notes (ADMIN/PM/SE)' })
  @ApiOkResponse({ description: 'Floor progress updated.' })
  updateFloorProgress(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateFloorProgressDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.projectsService.updateFloorProgress(id, dto, req.user!);
  }
}
