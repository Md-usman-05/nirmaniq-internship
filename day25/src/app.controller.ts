import {
  Body,
  Controller,
  Delete,
  Get,
  InternalServerErrorException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AppService } from './app.service.js';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';

@Controller()
@UseGuards(JwtAuthGuard)
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('dashboard/stats')
  getDashboardStats() {
    return this.appService.getDashboardStats();
  }

  @Get('projects')
  getProjects(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.appService.findProjectsPaginated({
      page: Number(page),
      limit: Number(limit),
      search,
      status,
    });
  }

  @Get('projects/simulate-500')
  simulateServerError() {
    throw new InternalServerErrorException(
      'Simulated database deadlock on server (HTTP 500).',
    );
  }

  @Get('projects/:id')
  getProject(@Param('id') id: string) {
    return this.appService.findProjectById(id);
  }

  @Post('projects')
  createProject(
    @Body()
    body: {
      code: string;
      name: string;
      location: string;
      status?: string;
      budget: number;
    },
  ) {
    return this.appService.createProject(body);
  }

  @Patch('projects/:id')
  updateProject(
    @Param('id') id: string,
    @Body()
    body: { name?: string; location?: string; status?: string; budget?: number },
  ) {
    return this.appService.updateProject(id, body);
  }

  @Delete('projects/:id')
  deleteProject(@Param('id') id: string) {
    return this.appService.deleteProject(id);
  }

  @Get('projects/:id/towers')
  getTowerOverview(@Param('id') id: string) {
    return this.appService.getTowerOverview(id);
  }

  @Patch('projects/:id/towers/floors/:floorNumber')
  updateFloorProgress(
    @Param('id') id: string,
    @Param('floorNumber', ParseIntPipe) floorNumber: number,
    @Body() body: { progress: number },
  ) {
    return this.appService.updateFloorProgress(id, floorNumber, body.progress);
  }
}