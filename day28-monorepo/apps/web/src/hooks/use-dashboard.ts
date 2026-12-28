'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { Project } from './use-projects';

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  planningProjects: number;
  completedProjects: number;
  totalBudget: number;
  recentProjects: Project[];
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => apiClient.get<DashboardStats>('/dashboard/stats'),
  });
}
