'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ProtectedRoute } from '@/components/protected-route';
import {
  useTowerOverview,
  useUpdateFloorProgress,
} from '@/hooks/use-projects';

export default function TowerProgressPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: tower, isLoading } = useTowerOverview(id);
  const updateFloor = useUpdateFloorProgress(id);

  const [selectedFloor, setSelectedFloor] = useState(3);
  const [progressInput, setProgressInput] = useState('100');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await updateFloor.mutateAsync({
      floorNumber: Number(selectedFloor),
      progress: Number(progressInput),
    });
  };

  return (
    <ProtectedRoute>
      {isLoading || !tower ? (
        <p className="text-sm text-slate-500">Loading tower progress...</p>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-semibold text-blue-600">
                {tower.towerCode}
              </span>
              <h1 className="text-2xl font-bold">{tower.towerName}</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-right">
                <p className="text-xs font-medium text-blue-700">
                  Overall Completion
                </p>
                <p
                  data-testid="overall-tower-progress"
                  className="text-2xl font-bold text-blue-900"
                >
                  {tower.overallProgress}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push(`/projects/${id}`)}
                className="text-sm text-slate-500 hover:text-slate-900"
              >
                ← Back to Project
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Visual Floor Progress Bar Chart */}
            <section
              aria-label="Tower Floor Progress Chart"
              data-testid="tower-progress-chart"
              className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2"
            >
              <h2 className="text-lg font-semibold">
                Floor-by-Floor Progress Chart
              </h2>
              <div className="mt-5 space-y-4">
                {tower.floors.map((floor) => (
                  <div key={floor.floorNumber}>
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{floor.name}</span>
                      <span
                        data-testid={`floor-percent-${floor.floorNumber}`}
                        className="font-mono font-semibold text-slate-700"
                      >
                        {floor.progress}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-4 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        role="progressbar"
                        aria-label={`${floor.name} progress`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={floor.progress}
                        data-testid={`chart-bar-floor-${floor.floorNumber}`}
                        style={{ width: `${floor.progress}%` }}
                        className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Floor Progress Update Form */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold">Update Floor Progress</h2>
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="tower-floor-select"
                    className="block text-sm font-medium"
                  >
                    Floor
                  </label>
                  <select
                    id="tower-floor-select"
                    value={selectedFloor}
                    onChange={(e) => {
                      const num = Number(e.target.value);
                      setSelectedFloor(num);
                      const found = tower.floors.find(
                        (f) => f.floorNumber === num,
                      );
                      if (found) setProgressInput(String(found.progress));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {tower.floors.map((f) => (
                      <option key={f.floorNumber} value={f.floorNumber}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="floor-progress-input"
                    className="block text-sm font-medium"
                  >
                    Completion (%)
                  </label>
                  <input
                    id="floor-progress-input"
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={progressInput}
                    onChange={(e) => setProgressInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updateFloor.isPending}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {updateFloor.isPending
                    ? 'Updating...'
                    : 'Update Floor Progress'}
                </button>
              </form>
            </section>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}