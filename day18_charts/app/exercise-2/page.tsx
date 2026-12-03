"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface WeeklyProgress {
  week: string;
  planned: number;
  actual: number;
}

const PROGRESS_DATA: WeeklyProgress[] = [
  { week: "Week 1", planned: 10, actual: 8 },
  { week: "Week 2", planned: 20, actual: 16 },
  { week: "Week 3", planned: 30, actual: 25 },
  { week: "Week 4", planned: 42, actual: 36 },
  { week: "Week 5", planned: 54, actual: 49 },
  { week: "Week 6", planned: 65, actual: 62 },
  { week: "Week 7", planned: 75, actual: 74 },
  { week: "Week 8", planned: 85, actual: 82 },
  { week: "Week 9", planned: 94, actual: 89 },
  { week: "Week 10", planned: 100, actual: 95 },
];

interface TooltipItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipItem[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const planned = payload.find((p) => p.dataKey === "planned")?.value ?? 0;
  const actual = payload.find((p) => p.dataKey === "actual")?.value ?? 0;
  const variance = actual - planned;

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3 text-sm shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
      <p className="mb-2 font-semibold text-zinc-900 dark:text-zinc-100">
        {label}
      </p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.dataKey}
            className="flex items-center justify-between gap-6"
          >
            <span className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              {entry.value}%
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 border-t border-zinc-200 pt-2 text-xs dark:border-zinc-700">
        <span className="text-zinc-500 dark:text-zinc-400">Variance: </span>
        <span
          className={`font-semibold ${
            variance >= 0 ? "text-emerald-500" : "text-amber-500"
          }`}
        >
          {variance >= 0 ? `+${variance}% ahead` : `${variance}% behind`}
        </span>
      </div>
    </div>
  );
}

export default function ProjectProgressPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <main className="container mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Project Progress</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Weekly completion rate comparing planned baseline against actual site
          progress.
        </p>
      </div>

      <figure className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">
              Planned vs. Actual Completion (%)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Hover over any week—or focus the chart and press Left/Right arrows
            </p>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
            Week 10: 5% behind schedule
          </span>
        </figcaption>

        <div
          className="h-[360px] w-full"
          role="img"
          aria-label="Line chart comparing planned vs actual weekly project completion from Week 1 to Week 10, ending at 100% planned and 95% actual."
        >
          {mounted && (
            <ResponsiveContainer width="100%" height={360} minWidth={0}>
              <LineChart
                data={PROGRESS_DATA}
                margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                accessibilityLayer
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#27272a"
                />
                <XAxis
                  dataKey="week"
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "#3f3f46" }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend verticalAlign="bottom" height={36} />

                {/* Planned Line: Orange + Dashed */}
                <Line
                  type="monotone"
                  dataKey="planned"
                  name="Planned %"
                  stroke="#f97316"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={{ r: 3, fill: "#f97316" }}
                  activeDot={{ r: 6 }}
                />

                {/* Actual Line: Blue + Solid */}
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Actual %"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#3b82f6" }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </figure>
    </main>
  );
}