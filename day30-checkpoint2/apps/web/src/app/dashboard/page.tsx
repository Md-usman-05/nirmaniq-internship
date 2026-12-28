'use client';

import { UserRole } from '@cpt/types';
import { DashboardCharts } from '@/components/dashboard/dashboard-charts';
import { AppShell } from '@/components/layout/app-shell';
import { Badge, Card } from '@/components/ui/primitives';
import { useActivityFeed, useDashboardStats, useJobStats } from '@/hooks/use-cpt';
import { formatInr } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const canViewJobs = user?.role === UserRole.ADMIN || user?.role === UserRole.PM;

  const { data: stats, isLoading } = useDashboardStats();
  const { data: activity } = useActivityFeed();
  const { data: jobs } = useJobStats(canViewJobs);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-slate-900">Executive Dashboard</h1>
          <Badge tone="emerald">Live PostgreSQL + BullMQ + EventEmitter</Badge>
        </div>

        {isLoading || !stats ? (
          <p className="text-sm text-slate-500">Loading KPI metrics...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <p className="text-xs font-medium uppercase text-slate-500">Total Projects</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stats.totalProjects}</p>
                <p className="mt-1 text-xs text-slate-500">{stats.activeProjects} active</p>
              </Card>
              <Card>
                <p className="text-xs font-medium uppercase text-slate-500">Average Completion</p>
                <p className="mt-2 text-3xl font-bold text-blue-600">{stats.averageProgress}%</p>
                <p className="mt-1 text-xs text-slate-500">{stats.totalTowers} tracked towers</p>
              </Card>
              <Card>
                <p className="text-xs font-medium uppercase text-slate-500">Portfolio Budget</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {formatInr(stats.totalBudget)}
                </p>
                <p className="mt-1 text-xs text-slate-500">{stats.completedProjects} completed</p>
              </Card>
              <Card>
                <p className="text-xs font-medium uppercase text-slate-500">
                  Processed Site Photos
                </p>
                <p className="mt-2 text-3xl font-bold text-emerald-600">
                  {stats.processedPhotos}/{stats.totalPhotos}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {jobs ? `BullMQ completed: ${jobs.completed}` : 'Verified in MinIO'}
                </p>
              </Card>
            </div>

            <DashboardCharts stats={stats} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <h2 className="mb-3 text-base font-semibold text-slate-900">
                  Recent Audit Activity (EventEmitter)
                </h2>
                {!activity || activity.length === 0 ? (
                  <p className="text-sm text-slate-500">No activity recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {activity.slice(0, 8).map((ev) => (
                      <li
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                      >
                        <div>
                          <span className="font-medium text-slate-900">{ev.summary}</span>
                          <span className="ml-2 text-xs text-slate-500">by {ev.actorName}</span>
                        </div>
                        <Badge tone="slate">{ev.eventType}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {canViewJobs && jobs && (
                <Card>
                  <h2 className="mb-3 text-base font-semibold text-slate-900">
                    BullMQ Queue Health
                  </h2>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Queue</dt>
                      <dd className="font-mono font-semibold">{jobs.queue}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Completed</dt>
                      <dd className="font-semibold text-emerald-600">{jobs.completed}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Waiting / Active</dt>
                      <dd className="font-semibold">
                        {jobs.waiting} / {jobs.active}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-500">Failed</dt>
                      <dd className="font-semibold text-rose-600">{jobs.failed}</dd>
                    </div>
                  </dl>
                </Card>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
