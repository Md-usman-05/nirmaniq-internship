'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import {
  useDeleteProject,
  useProject,
  useUpdateProject,
} from '@/hooks/use-projects';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: project, isLoading } = useProject(id);
  const updateProject = useUpdateProject(id);
  const deleteProject = useDeleteProject();

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState<'PLANNING' | 'ACTIVE' | 'COMPLETED'>(
    'PLANNING',
  );
  const [budget, setBudget] = useState('0');
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setLocation(project.location);
      setStatus(project.status);
      setBudget(project.budget);
    }
  }, [project]);

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    await updateProject.mutateAsync({
      name,
      location,
      status,
      budget: Number(budget),
    });
  };

  const handleConfirmDelete = async () => {
    await deleteProject.mutateAsync(id);
    setConfirmOpen(false);
    router.push('/projects');
  };

  return (
    <ProtectedRoute>
      {isLoading || !project ? (
        <p className="text-sm text-slate-500">Loading project details...</p>
      ) : (
        <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-semibold text-blue-600">
                {project.code}
              </span>
              <h1 className="text-xl font-bold">{project.name}</h1>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={`/projects/${id}/towers`}
                className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                Tower Progress
              </Link>
              <button
                type="button"
                onClick={() => router.push('/projects')}
                className="text-sm text-slate-500 hover:text-slate-900"
              >
                ← Back to List
              </button>
            </div>
          </div>

          <form onSubmit={handleUpdate} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="edit-project-name"
                className="block text-sm font-medium"
              >
                Project Name
              </label>
              <input
                id="edit-project-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="edit-project-location"
                className="block text-sm font-medium"
              >
                Location
              </label>
              <input
                id="edit-project-location"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="edit-project-status"
                  className="block text-sm font-medium"
                >
                  Status
                </label>
                <select
                  id="edit-project-status"
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as 'PLANNING' | 'ACTIVE' | 'COMPLETED',
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="PLANNING">PLANNING</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="edit-project-budget"
                  className="block text-sm font-medium"
                >
                  Budget (INR)
                </label>
                <input
                  id="edit-project-budget"
                  type="number"
                  required
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="submit"
                disabled={updateProject.isPending}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {updateProject.isPending ? 'Saving...' : 'Save Changes'}
              </button>

              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
              >
                Delete Project
              </button>
            </div>
          </form>

          {confirmOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-dialog-title"
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            >
              <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                <h2
                  id="delete-dialog-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Confirm Project Deletion
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold">{project.code}</span>? This
                  action cannot be undone.
                </p>
                <div className="mt-5 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteProject.isPending}
                    onClick={handleConfirmDelete}
                    className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {deleteProject.isPending ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </ProtectedRoute>
  );
}