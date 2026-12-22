'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';

export interface Project {
  id: string;
  code: string;
  name: string;
  location: string;
  status: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
  budget: string;
  createdAt: string;
}

export interface ProjectFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface PaginatedProjectsResponse {
  data: Project[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateProjectDto {
  code: string;
  name: string;
  location: string;
  status?: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
  budget: number;
}

export interface UpdateProjectDto {
  name?: string;
  location?: string;
  status?: 'PLANNING' | 'ACTIVE' | 'COMPLETED';
  budget?: number;
}

export const projectKeys = {
  all: ['projects'] as const,
  list: (filters: ProjectFilters) => ['projects', 'list', filters] as const,
  detail: (id: string) => ['projects', 'detail', id] as const,
};

export function useProjects(filters: ProjectFilters) {
  const params = new URLSearchParams();
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.search) params.set('search', filters.search);
  if (filters.status && filters.status !== 'ALL') {
    params.set('status', filters.status);
  }

  return useQuery({
    queryKey: projectKeys.list(filters),
    queryFn: () =>
      apiClient.get<PaginatedProjectsResponse>(
        `/projects?${params.toString()}`,
      ),
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: () => apiClient.get<Project>(`/projects/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectDto) =>
      apiClient.post<Project>('/projects', payload),
    onSuccess: (created) => {
      toast.success(`Project ${created.code} created!`);
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function useUpdateProject(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProjectDto) =>
      apiClient.patch<Project>(`/projects/${id}`, payload),
    onSuccess: (updated) => {
      toast.success(`Project ${updated.code} updated!`);
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      queryClient.invalidateQueries({ queryKey: projectKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete<{ deleted: boolean; id: string }>(`/projects/${id}`),
    onSuccess: () => {
      toast.success('Project deleted.');
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export interface TowerFloor {
  floorNumber: number;
  name: string;
  progress: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
}

export interface TowerOverview {
  projectId: string;
  towerCode: string;
  towerName: string;
  overallProgress: number;
  floors: TowerFloor[];
}

export function useTowerOverview(projectId: string) {
  return useQuery({
    queryKey: ['towers', projectId],
    queryFn: () => apiClient.get<TowerOverview>(`/projects/${projectId}/towers`),
    enabled: Boolean(projectId),
  });
}

export function useUpdateFloorProgress(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { floorNumber: number; progress: number }) =>
      apiClient.patch<TowerOverview>(
        `/projects/${projectId}/towers/floors/${payload.floorNumber}`,
        { progress: payload.progress },
      ),
    onSuccess: (updated) => {
      toast.success(`Updated tower progress to ${updated.overallProgress}%`);
      queryClient.setQueryData(['towers', projectId], updated);
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}