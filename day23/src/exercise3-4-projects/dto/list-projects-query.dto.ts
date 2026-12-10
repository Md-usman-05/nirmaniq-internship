import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export enum ProjectStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  ON_HOLD = 'ON_HOLD',
  PLANNING = 'PLANNING',
}

export enum ProjectSortField {
  CREATED_AT = 'createdAt',
  START_DATE = 'startDate',
  NAME = 'name',
  COMPLETION_PERCENTAGE = 'completionPercentage',
  TOWER_COUNT = 'towerCount',
}

export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

export class ListProjectsQueryDto {
  // Exercise 3: Offset Pagination & Sorting
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;

  @IsOptional()
  @IsEnum(ProjectSortField)
  sort: ProjectSortField = ProjectSortField.CREATED_AT;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toLowerCase() : value,
  )
  @IsEnum(SortOrder)
  order: SortOrder = SortOrder.DESC;

  // Exercise 4: Search & Filters
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;

  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @IsOptional()
  @IsISO8601()
  endDate?: string;
}