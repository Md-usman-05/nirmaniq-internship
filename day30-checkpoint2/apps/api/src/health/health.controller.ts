import type { HealthCheckResponse } from '@cpt/types';
import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import Redis from 'ioredis';
import { DataSource } from 'typeorm';
import { MinioService } from '../common/storage/minio.service';

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly minio: MinioService,
  ) {}

  private async probe(
    fn: () => Promise<unknown>,
  ): Promise<{ status: 'up' | 'down'; latencyMs: number }> {
    const start = Date.now();
    try {
      await fn();
      return { status: 'up', latencyMs: Date.now() - start };
    } catch {
      return { status: 'down', latencyMs: Date.now() - start };
    }
  }

  @Get()
  @ApiOperation({ summary: 'Deep health probe for PostgreSQL, Redis, and MinIO' })
  @ApiOkResponse({ description: 'Dependency statuses and latencies.' })
  async check(): Promise<HealthCheckResponse> {
    const database = await this.probe(() => this.dataSource.query('SELECT 1'));
    const redis = await this.probe(async () => {
      const client = new Redis({
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
        maxRetriesPerRequest: 1,
        connectTimeout: 2000,
      });
      try {
        await client.ping();
      } finally {
        client.disconnect();
      }
    });
    const minio = await this.probe(() => this.minio.ping());

    const allUp =
      database.status === 'up' && redis.status === 'up' && minio.status === 'up';

    return {
      status: allUp ? 'ok' : 'degraded',
      service: 'construction-progress-tracker-api',
      timestamp: new Date().toISOString(),
      dependencies: { database, redis, minio },
    };
  }
}
