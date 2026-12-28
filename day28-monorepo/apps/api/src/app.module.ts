import 'dotenv/config';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthController } from './auth/auth.controller.js';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
import { RolesGuard } from './auth/roles.guard.js';
import { CreateProjectsTable1734336000000 } from './database/migrations/1734336000000-CreateProjectsTable.js';
import { SeedService } from './database/seed.service.js';
import { HealthController } from './health/health.controller.js';
import { HealthService } from './health/health.service.js';
import { Project } from './projects/entities/project.entity.js';
import { UploadsController } from './uploads/uploads.controller.js';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET must be set.');
}

@Module({
  imports: [
    JwtModule.register({
      secret: jwtSecret,
    }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }]),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DATABASE_HOST ?? 'postgres',
      port: Number(process.env.DATABASE_PORT ?? 5432),
      username: process.env.DATABASE_USER ?? 'nirmaniq',
      password: process.env.DATABASE_PASSWORD ?? 'nirmaniq_secret',
      database: process.env.DATABASE_NAME ?? 'nirmaniq_dev',
      entities: [Project],
      migrations: [CreateProjectsTable1734336000000],
      migrationsRun: true,
      synchronize: false,
    }),
    TypeOrmModule.forFeature([Project]),
  ],
  controllers: [
    AppController,
    AuthController,
    HealthController,
    UploadsController,
  ],
  providers: [
    AppService,
    SeedService,
    HealthService,
    JwtAuthGuard,
    RolesGuard,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
