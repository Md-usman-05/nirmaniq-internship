import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Floor } from '../exercise1-entities/floor.entity.js';
import { ProgressEntry } from '../exercise1-entities/progress-entry.entity.js';
import { Project } from '../exercise1-entities/project.entity.js';
import { Tower } from '../exercise1-entities/tower.entity.js';
import { User } from '../exercise1-entities/user.entity.js';
import { DashboardCacheController } from './dashboard-cache.controller.js';
import { DashboardCacheService } from './dashboard-cache.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Project, Tower, Floor, ProgressEntry, User])],
  controllers: [DashboardCacheController],
  providers: [DashboardCacheService],
})
export class Day22Ex3CacheModule {}