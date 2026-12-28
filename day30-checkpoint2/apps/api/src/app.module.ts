import 'dotenv/config';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { PiiSafeLogger } from './common/logger/pii-safe.logger';
import { MinioService } from './common/storage/minio.service';
import { ALL_ENTITIES } from './database/entities';
import { SeedService } from './database/seed.service';
import { ActivityController } from './events/activity.controller';
import { ActivityEventListener } from './events/activity.listener';
import { HealthController } from './health/health.controller';
import { JobsController } from './jobs/jobs.controller';
import { PROGRESS_QUEUE, ProgressJobsProcessor } from './jobs/progress-jobs.processor';
import { ProjectsController } from './projects/projects.controller';
import { ProjectsService } from './projects/projects.service';
import { TusUploadService } from './uploads/tus-upload.service';
import { UploadsController } from './uploads/uploads.controller';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60_000,
        limit: process.env.NODE_ENV === 'test' ? 10_000 : 100,
      },
    ]),
    JwtModule.register({}),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'cpt_user',
      password: process.env.DB_PASSWORD ?? 'cpt_dev_password',
      database: process.env.DB_NAME ?? 'cpt_db',
      entities: ALL_ENTITIES,
      synchronize: process.env.NODE_ENV !== 'production',
    }),
    TypeOrmModule.forFeature(ALL_ENTITIES),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
    }),
    BullModule.registerQueue({ name: PROGRESS_QUEUE }),
  ],
  controllers: [
    HealthController,
    AuthController,
    ProjectsController,
    ActivityController,
    JobsController,
    UploadsController,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    PiiSafeLogger,
    MinioService,
    SeedService,
    JwtAuthGuard,
    RolesGuard,
    AuthService,
    ProjectsService,
    ActivityEventListener,
    ProgressJobsProcessor,
    TusUploadService,
  ],
})
export class AppModule {}
