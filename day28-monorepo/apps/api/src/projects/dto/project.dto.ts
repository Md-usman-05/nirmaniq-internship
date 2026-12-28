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
import {
  ProjectStatus,
  type CreateProjectInput,
  type DeleteProjectResponse,
  type PaginatedProjectsResponse,
  type PaginationMeta,
  type Project,
  type ProjectFilters,
  type UpdateProjectInput,
} from '@training/types';

export class ProjectQueryDto implements ProjectFilters {
  @ApiPropertyOptional({ example: 1, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 5, default: 5, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional({
    example: 'Tower',
    description: 'Matches code, name, or location',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: ['ALL', ...Object.values(ProjectStatus)],
    example: ProjectStatus.ACTIVE,
  })
  @IsOptional()
  @IsIn(['ALL', ...Object.values(ProjectStatus)])
  status?: ProjectStatus | 'ALL';
}

export class CreateProjectDto implements CreateProjectInput {
  @ApiProperty({ example: 'NRQ-104' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'Horizon Tech Park' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'Electronic City, Bangalore' })
  @IsString()
  @IsNotEmpty()
  location!: string;

  @ApiPropertyOptional({ enum: ProjectStatus, default: ProjectStatus.PLANNING })
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @ApiProperty({ example: 25000000, description: 'Budget in INR', minimum: 0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  budget!: number;
}

export class UpdateProjectDto implements UpdateProjectInput {
  @ApiPropertyOptional({ example: 'Horizon Tech Park Phase II' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ example: 'Whitefield, Bangalore' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  location?: string;

  @ApiPropertyOptional({
    enum: ProjectStatus,
    example: ProjectStatus.COMPLETED,
  })
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @ApiPropertyOptional({ example: 35000000, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  budget?: number;
}

export class ProjectResponseDto implements Project {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: 'NRQ-101' })
  code!: string;

  @ApiProperty({ example: 'Skyline Tower A' })
  name!: string;

  @ApiProperty({ example: 'Whitefield, Bangalore' })
  location!: string;

  @ApiProperty({ enum: ProjectStatus, example: ProjectStatus.ACTIVE })
  status!: ProjectStatus;

  @ApiProperty({ example: '55000000' })
  budget!: string;

  @ApiProperty({ example: '2026-12-16T09:00:00.000Z' })
  createdAt!: string;
}

export class PaginationMetaDto implements PaginationMeta {
  @ApiProperty({ example: 3 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 5 })
  limit!: number;

  @ApiProperty({ example: 1 })
  totalPages!: number;
}

export class PaginatedProjectsResponseDto implements PaginatedProjectsResponse {
  @ApiProperty({ type: [ProjectResponseDto] })
  data!: ProjectResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class DeleteProjectResponseDto implements DeleteProjectResponse {
  @ApiProperty({ example: true })
  deleted!: boolean;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;
}
