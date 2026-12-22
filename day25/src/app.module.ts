import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthController } from './auth/auth.controller.js';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
import { CreateProjectsTable1734336000000 } from './database/migrations/1734336000000-CreateProjectsTable.js';
import { SeedService } from './database/seed.service.js';
import { HealthController } from './health/health.controller.js';
import { HealthService } from './health/health.service.js';
import { Project } from './projects/entities/project.entity.js';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'nirmaniq-dev-jwt-secret-2026',
    }),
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
  controllers: [AppController, AuthController, HealthController],
  providers: [AppService, SeedService, HealthService, JwtAuthGuard],
})
export class AppModule {}