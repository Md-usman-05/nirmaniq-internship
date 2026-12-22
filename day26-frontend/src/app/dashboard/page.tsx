'use client';

import Link from 'next/link';
import { ProtectedRoute } from '@/components/protected-route';
import { useDashboardStats } from '@/hooks/use-dashboard';

export default function DashboardPage() {
  const { data, isLoading } = useDashboardStats();

  return (
    <ProtectedRoute>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Executive Dashboard</h1>
        <Link
          href="/projects/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + New Project
        </Link>
      </div>

      {isLoading || !data ? (
        <p className="mt-6 text-sm text-slate-500">Loading live stats...</p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium uppercase text-slate-500">
                Total Projects
              </p>
              <p className="mt-2 text-3xl font-bold">{data.totalProjects}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium uppercase text-slate-500">
                Active
              </p>
              <p className="mt-2 text-3xl font-bold text-emerald-600">
                {data.activeProjects}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium uppercase text-slate-500">
                Planning
              </p>
              <p className="mt-2 text-3xl font-bold text-amber-600">
                {data.planningProjects}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium uppercase text-slate-500">
                Total Budget
              </p>
              <p className="mt-2 text-2xl font-bold text-blue-600">
                ₹{(data.totalBudget / 10_000_000).toFixed(2)} Cr
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Recent Projects</h2>
            <div className="mt-4 divide-y divide-slate-100">
              {data.recentProjects.map((project) => (
                <div
                  key={project.id}
                  className="flex items-center justify-between py-3"
                >
                  <div>
                    <Link
                      href={`/projects/${project.id}`}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      {project.code} — {project.name}
                    </Link>
                    <p className="text-xs text-slate-500">{project.location}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">
                    {project.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </ProtectedRoute>
  );
}