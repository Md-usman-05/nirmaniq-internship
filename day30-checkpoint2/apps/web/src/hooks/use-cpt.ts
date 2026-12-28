'use client';

import type {
  ActivityEventItem,
  DashboardStats,
  FloorItem,
  JobQueueStats,
  PaginatedResponse,
  ProgressPhotoItem,
  ProjectDetail,
  ProjectItem,
  ProjectStatus,
  TowerItem,
} from '@cpt/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '@/lib/api-client';
import type { FloorProgressFormValues, ProjectFormValues, TowerFormValues } from '@/lib/schemas';

export interface ProjectListParams {
  page: number;
  limit: number;
  search: string;
  status: ProjectStatus | 'ALL';
  sortBy: 'createdAt' | 'name' | 'budget' | 'code' | 'status';
  sortOrder: 'ASC' | 'DESC';
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiClient.get<DashboardStats>('/dashboard/stats'),
  });
}

export function useActivityFeed() {
  return useQuery({
    queryKey: ['activity'],
    queryFn: () => apiClient.get<ActivityEventItem[]>('/activity'),
  });
}

export function useJobStats(enabled: boolean) {
  return useQuery({
    queryKey: ['jobs-stats'],
    queryFn: () => apiClient.get<JobQueueStats>('/jobs/stats'),
    enabled,
    refetchInterval: 10_000,
  });
}

export function useProjects(params: ProjectListParams) {
  const qs = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  });
  if (params.search.trim()) qs.set('search', params.search.trim());
  if (params.status !== 'ALL') qs.set('status', params.status);

  return useQuery({
    queryKey: ['projects', 'list', params],
    queryFn: () => apiClient.get<PaginatedResponse<ProjectItem>>(`/projects?${qs.toString()}`),
  });
}

export function useProjectDetail(id: string) {
  return useQuery({
    queryKey: ['projects', 'detail', id],
    queryFn: () => apiClient.get<ProjectDetail>(`/projects/${id}`),
    enabled: Boolean(id),
  });
}

export function useProjectPhotos(id: string) {
  return useQuery({
    queryKey: ['projects', 'photos', id],
    queryFn: () => apiClient.get<ProgressPhotoItem[]>(`/projects/${id}/photos`),
    enabled: Boolean(id),
    refetchInterval: 4_000,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProjectFormValues) => apiClient.post<ProjectItem>('/projects', payload),
    onSuccess: (created) => {
      toast.success(`Project ${created.code} created`);
      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['activity'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateProject(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<ProjectFormValues>) =>
      apiClient.patch<ProjectItem>(`/projects/${id}`, payload),
    onSuccess: (updated) => {
      toast.success(`Project ${updated.code} updated`);
      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['activity'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete<{ deleted: boolean; id: string }>(`/projects/${id}`),
    onSuccess: () => {
      toast.success('Project deleted');
      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['activity'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCreateTower(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: TowerFormValues) =>
      apiClient.post<TowerItem>(`/projects/${projectId}/towers`, payload),
    onSuccess: (tower) => {
      toast.success(`Added ${tower.name}`);
      qc.invalidateQueries({ queryKey: ['projects', 'detail', projectId] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['activity'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateFloorProgress(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ floorId, data }: { floorId: string; data: FloorProgressFormValues }) =>
      apiClient.patch<FloorItem>(`/floors/${floorId}/progress`, data),
    onSuccess: (floor) => {
      toast.success(`${floor.name} updated to ${floor.progress}%`);
      qc.invalidateQueries({ queryKey: ['projects', 'detail', projectId] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['activity'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
