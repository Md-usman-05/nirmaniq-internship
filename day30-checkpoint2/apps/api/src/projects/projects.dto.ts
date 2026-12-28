import { ProjectStatus } from '@cpt/types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class ProjectQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 5, default: 5, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional({ example: 'Skyline' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ['ALL', ...Object.values(ProjectStatus)] })
  @IsOptional()
  @IsIn(['ALL', ...Object.values(ProjectStatus)])
  status?: ProjectStatus | 'ALL';

  @ApiPropertyOptional({ enum: ['createdAt', 'name', 'budget', 'code', 'status'] })
  @IsOptional()
  @IsIn(['createdAt', 'name', 'budget', 'code', 'status'])
  sortBy?: 'createdAt' | 'name' | 'budget' | 'code' | 'status';

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'DESC' })
  @IsOptional()
  @IsIn(['ASC', 'DESC'])
  sortOrder?: 'ASC' | 'DESC';
}

export class CreateProjectDto {
  @ApiProperty({ example: 'NRQ-201' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'Apex Commercial Tower' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'Koramangala, Bengaluru' })
  @IsString()
  @IsNotEmpty()
  location!: string;

  @ApiProperty({ example: 'Prestige Group' })
  @IsString()
  @IsNotEmpty()
  clientName!: string;

  @ApiPropertyOptional({ enum: ProjectStatus, default: ProjectStatus.PLANNING })
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @ApiProperty({ example: 45000000, minimum: 0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  budget!: number;
}

export class UpdateProjectDto {
  @ApiPropertyOptional({ example: 'Apex Commercial Tower Phase II' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ example: 'Indiranagar, Bengaluru' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  location?: string;

  @ApiPropertyOptional({ example: 'Brigade Group' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  clientName?: string;

  @ApiPropertyOptional({ enum: ProjectStatus })
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @ApiPropertyOptional({ example: 52000000, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  budget?: number;
}

export class CreateTowerDto {
  @ApiProperty({ example: 'NRQ-101-T2' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'Tower 2 — East Wing' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 5, minimum: 1, maximum: 60 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  totalFloors!: number;
}

export class UpdateFloorProgressDto {
  @ApiProperty({ example: 85, minimum: 0, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  progress!: number;

  @ApiPropertyOptional({ example: 'Rebar inspection passed' })
  @IsOptional()
  @IsString()
  notes?: string;
}
