import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  HealthCheckResponse,
  HealthDependencyStatus,
} from '@training/types';

export class HealthDependencyDto implements HealthDependencyStatus {
  @ApiProperty({ enum: ['up', 'down'], example: 'up' })
  status!: 'up' | 'down';

  @ApiProperty({ example: 6 })
  latencyMs!: number;

  @ApiPropertyOptional({ example: { host: 'postgres', migrationsApplied: 1 } })
  details?: Record<string, unknown>;
}

export class UptimeDto {
  @ApiProperty({ example: 42 })
  seconds!: number;

  @ApiProperty({ example: '0h 0m 42s' })
  formatted!: string;
}

export class HealthDependenciesMapDto {
  @ApiProperty({ type: HealthDependencyDto })
  database!: HealthDependencyDto;

  @ApiProperty({ type: HealthDependencyDto })
  redis!: HealthDependencyDto;

  @ApiProperty({ type: HealthDependencyDto })
  minio!: HealthDependencyDto;
}

export class HealthCheckResponseDto implements HealthCheckResponse {
  @ApiProperty({ enum: ['ok', 'degraded'], example: 'ok' })
  status!: 'ok' | 'degraded';

  @ApiProperty({ example: 'nirmaniq-api' })
  service!: string;

  @ApiProperty({ example: '0.0.1' })
  version!: string;

  @ApiProperty({ example: 'development' })
  environment!: string;

  @ApiProperty({ type: UptimeDto })
  uptime!: UptimeDto;

  @ApiProperty({ example: '2026-12-21T07:55:00.000Z' })
  timestamp!: string;

  @ApiProperty({ type: HealthDependenciesMapDto })
  dependencies!: HealthDependenciesMapDto;
}
