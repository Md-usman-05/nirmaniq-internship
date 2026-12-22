'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import { useCreateProject } from '@/hooks/use-projects';

export default function NewProjectPage() {
  const router = useRouter();
  const createProject = useCreateProject();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState<'PLANNING' | 'ACTIVE' | 'COMPLETED'>(
    'PLANNING',
  );
  const [budget, setBudget] = useState('25000000');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await createProject.mutateAsync({
      code,
      name,
      location,
      status,
      budget: Number(budget),
    });
    router.push('/projects');
  };

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-6">
        <h1 className="text-xl font-bold">Create New Project</h1>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium">Project Code</label>
            <input
              required
              placeholder="NRQ-104"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Project Name</label>
            <input
              required
              placeholder="Horizon Tech Park"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Location</label>
            <input
              required
              placeholder="Electronic City, Bangalore"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Status</label>
              <select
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
              <label className="block text-sm font-medium">Budget (INR)</label>
              <input
                type="number"
                required
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={createProject.isPending}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {createProject.isPending ? 'Creating...' : 'Save Project'}
          </button>
        </form>
      </div>
    </ProtectedRoute>
  );
}