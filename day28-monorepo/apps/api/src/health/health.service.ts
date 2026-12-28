import { HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { Redis } from 'ioredis';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';

export interface DependencyHealth {
  status: 'up' | 'down';
  latencyMs: number;
  details?: Record<string, unknown>;
  error?: string;
}

export interface SystemHealthReport {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  uptime: {
    seconds: number;
    formatted: string;
  };
  timestamp: string;
  dependencies: {
    database: DependencyHealth;
    redis: DependencyHealth;
    minio: DependencyHealth;
  };
}

@Injectable()
export class HealthService {
  private readonly appVersion: string;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {
    this.appVersion = this.loadPackageVersion();
  }

  async getHealthReport(): Promise<SystemHealthReport> {
    const [database, redis, minio] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkMinio(),
    ]);

    const allHealthy =
      database.status === 'up' &&
      redis.status === 'up' &&
      minio.status === 'up';

    const uptimeSeconds = Math.floor(process.uptime());

    return {
      status: allHealthy ? 'ok' : 'degraded',
      service: 'nirmaniq-api',
      version: this.appVersion,
      environment: process.env.NODE_ENV ?? 'development',
      uptime: {
        seconds: uptimeSeconds,
        formatted: this.formatUptime(uptimeSeconds),
      },
      timestamp: new Date().toISOString(),
      dependencies: {
        database,
        redis,
        minio,
      },
    };
  }

  private async checkDatabase(): Promise<DependencyHealth> {
    const start = performance.now();
    try {
      const [dbInfo] = await this.dataSource.query(
        'SELECT current_database() AS database;',
      );
      const [migrationInfo] = await this.dataSource.query(
        'SELECT COUNT(*)::int AS count FROM migrations;',
      );

      return {
        status: 'up',
        latencyMs: Math.round(performance.now() - start),
        details: {
          host: process.env.DATABASE_HOST ?? 'postgres',
          database: dbInfo?.database ?? 'nirmaniq_dev',
          migrationsApplied: migrationInfo?.count ?? 0,
        },
      };
    } catch (err: unknown) {
      return {
        status: 'down',
        latencyMs: Math.round(performance.now() - start),
        error: err instanceof Error ? err.message : 'Database check failed',
      };
    }
  }

  private async checkRedis(): Promise<DependencyHealth> {
    const start = performance.now();
    const redis = new Redis({
      host: process.env.REDIS_HOST ?? 'redis',
      port: Number(process.env.REDIS_PORT ?? 6379),
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
    });

    try {
      const pong = await redis.ping();
      return {
        status: pong === 'PONG' ? 'up' : 'down',
        latencyMs: Math.round(performance.now() - start),
        details: {
          host: process.env.REDIS_HOST ?? 'redis',
          response: pong,
        },
      };
    } catch (err: unknown) {
      return {
        status: 'down',
        latencyMs: Math.round(performance.now() - start),
        error: err instanceof Error ? err.message : 'Redis check failed',
      };
    } finally {
      redis.disconnect();
    }
  }

  private async checkMinio(): Promise<DependencyHealth> {
    const start = performance.now();
    const endpoint = process.env.MINIO_ENDPOINT ?? 'http://minio:9000';
    const bucket = process.env.MINIO_BUCKET ?? 'nirmaniq-uploads';

    const s3 = new S3Client({
      region: 'us-east-1',
      endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
        secretAccessKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin123',
      },
    });

    try {
      await s3.send(new HeadBucketCommand({ Bucket: bucket }));
      return {
        status: 'up',
        latencyMs: Math.round(performance.now() - start),
        details: {
          endpoint,
          bucket,
        },
      };
    } catch (err: unknown) {
      return {
        status: 'down',
        latencyMs: Math.round(performance.now() - start),
        error: err instanceof Error ? err.message : 'MinIO check failed',
      };
    } finally {
      s3.destroy();
    }
  }

  private loadPackageVersion(): string {
    try {
      const pkgPath = resolve(process.cwd(), 'package.json');
      if (existsSync(pkgPath)) {
        const parsed = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
          version?: string;
        };
        return parsed.version ?? '0.0.1';
      }
    } catch {
      // Fallback below
    }
    return process.env.npm_package_version ?? '0.0.1';
  }

  private formatUptime(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours}h ${minutes}m ${seconds}s`;
  }
}
