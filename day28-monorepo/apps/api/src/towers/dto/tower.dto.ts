import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';
import {
  TowerFloorStatus,
  type TowerFloor,
  type TowerOverview,
  type UpdateFloorProgressInput,
} from '@training/types';

export class UpdateFloorProgressDto implements UpdateFloorProgressInput {
  @ApiProperty({ example: 100, minimum: 0, maximum: 100 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  progress!: number;
}

export class TowerFloorResponseDto implements TowerFloor {
  @ApiProperty({ example: 3 })
  floorNumber!: number;

  @ApiProperty({ example: 'Floor 3 — Core Columns' })
  name!: string;

  @ApiProperty({ example: 40, minimum: 0, maximum: 100 })
  progress!: number;

  @ApiProperty({
    enum: TowerFloorStatus,
    example: TowerFloorStatus.IN_PROGRESS,
  })
  status!: TowerFloorStatus;
}

export class TowerOverviewResponseDto implements TowerOverview {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  projectId!: string;

  @ApiProperty({ example: 'NRQ-101-T1' })
  towerCode!: string;

  @ApiProperty({ example: 'Skyline Tower A — Tower 1' })
  towerName!: string;

  @ApiProperty({ example: 54, minimum: 0, maximum: 100 })
  overallProgress!: number;

  @ApiProperty({ type: [TowerFloorResponseDto] })
  floors!: TowerFloorResponseDto[];
}
