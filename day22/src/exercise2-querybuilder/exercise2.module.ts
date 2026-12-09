import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../exercise1-entities/user.entity.js';
import { Project } from '../exercise1-entities/project.entity.js';
import { Tower } from '../exercise1-entities/tower.entity.js';
import { Floor } from '../exercise1-entities/floor.entity.js';
import { ProgressEntry } from '../exercise1-entities/progress-entry.entity.js';
import { ProjectQueryService } from './project-query.service.js';
import { ProjectQueryController } from './project-query.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Project, Tower, Floor, ProgressEntry]),
  ],
  controllers: [ProjectQueryController],
  providers: [ProjectQueryService],
})
export class Exercise2Module {}