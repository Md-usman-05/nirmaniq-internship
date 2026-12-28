import { ApiProperty } from '@nestjs/swagger';
import type { DashboardStats } from '@training/types';
import { ProjectResponseDto } from '../../projects/dto/project.dto.js';

export class DashboardStatsResponseDto implements DashboardStats {
  @ApiProperty({ example: 3 })
  totalProjects!: number;

  @ApiProperty({ example: 2 })
  activeProjects!: number;

  @ApiProperty({ example: 1 })
  planningProjects!: number;

  @ApiProperty({ example: 0 })
  completedProjects!: number;

  @ApiProperty({ example: 138500000, description: 'Aggregated budget in INR' })
  totalBudget!: number;

  @ApiProperty({ type: [ProjectResponseDto] })
  recentProjects!: ProjectResponseDto[];
}
