'use client';

import { ProjectStatus, UserRole, type ProjectItem } from '@cpt/types';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { ProjectForm } from '@/components/projects/project-form';
import { ProjectsTable } from '@/components/projects/projects-table';
import { Button, DialogModal, Input } from '@/components/ui/primitives';
import { useCreateProject, useDeleteProject, useProjects } from '@/hooks/use-cpt';
import type { ProjectFormValues } from '@/lib/schemas';
import { useAuthStore } from '@/store/auth.store';
import { useUiStore } from '@/store/ui.store';

export default function ProjectsPage() {
  const user = useAuthStore((s) => s.user);
  const { tableDensity, setTableDensity } = useUiStore();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ProjectStatus | 'ALL'>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);

  const canManage = user?.role === UserRole.ADMIN || user?.role === UserRole.PM;

  const { data, isLoading } = useProjects({
    page,
    limit: 5,
    search,
    status,
    sortBy: 'createdAt',
    sortOrder: 'DESC',
  });
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();

  const handleCreate = async (values: ProjectFormValues) => {
    try {
      await createProject.mutateAsync(values);
      setCreateOpen(false);
    } catch {
      // handled by mutation onError toast
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProject.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // handled by mutation onError toast
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setTableDensity(tableDensity === 'compact' ? 'comfortable' : 'compact')
              }
            >
              Density: {tableDensity}
            </Button>
            {canManage && (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" /> New Project
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Input
            placeholder="Search code, name, location, or client..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="max-w-sm"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ProjectStatus | 'ALL');
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Statuses</option>
            {Object.values(ProjectStatus).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {isLoading || !data || !user ? (
          <p className="text-sm text-slate-500">Loading projects...</p>
        ) : (
          <ProjectsTable
            data={data.data}
            meta={data.meta}
            userRole={user.role}
            density={tableDensity}
            onPageChange={setPage}
            onDeleteRequest={setDeleteTarget}
          />
        )}
      </div>

      <DialogModal
        open={createOpen}
        title="Create Construction Project"
        onClose={() => setCreateOpen(false)}
      >
        <ProjectForm
          submitLabel="Create Project"
          isPending={createProject.isPending}
          onSubmit={handleCreate}
        />
      </DialogModal>

      <DialogModal
        open={Boolean(deleteTarget)}
        title="Confirm Project Deletion"
        onClose={() => setDeleteTarget(null)}
      >
        <p className="text-sm text-slate-600">
          Delete <strong>{deleteTarget?.code}</strong> ({deleteTarget?.name}) and all its towers and
          floors?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" disabled={deleteProject.isPending} onClick={handleDelete}>
            {deleteProject.isPending ? 'Deleting...' : 'Confirm Delete'}
          </Button>
        </div>
      </DialogModal>
    </AppShell>
  );
}
