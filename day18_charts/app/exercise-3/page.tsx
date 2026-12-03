"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type RiskLevel = "on-track" | "at-risk" | "high-risk" | "critical";

interface RiskMeta {
  label: string;
  color: string;
  badgeClass: string;
}

const RISK_CONFIG: Record<RiskLevel, RiskMeta> = {
  "on-track": {
    label: "On Track",
    color: "#10b981",
    badgeClass:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  "at-risk": {
    label: "At Risk",
    color: "#f59e0b",
    badgeClass:
      "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  "high-risk": {
    label: "High Risk",
    color: "#ef4444",
    badgeClass: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  },
  critical: {
    label: "Critical",
    color: "#dc2626",
    badgeClass:
      "bg-red-200 text-red-950 ring-1 ring-red-500/40 dark:bg-red-950 dark:text-red-200",
  },
};

interface TowerProgress {
  tower: string;
  progress: number;
  completedFloors: number;
  totalFloors: number;
  risk: RiskLevel;
}

interface TowerChartItem extends TowerProgress {
  barLabel: string;
}

const TOWER_DATA: TowerProgress[] = [
  {
    tower: "Tower Alpha",
    progress: 92,
    completedFloors: 23,
    totalFloors: 25,
    risk: "on-track",
  },
  {
    tower: "Tower Beta",
    progress: 78,
    completedFloors: 14,
    totalFloors: 18,
    risk: "on-track",
  },
  {
    tower: "Tower Gamma",
    progress: 64,
    completedFloors: 16,
    totalFloors: 25,
    risk: "at-risk",
  },
  {
    tower: "Tower Delta",
    progress: 48,
    completedFloors: 12,
    totalFloors: 25,
    risk: "high-risk",
  },
  {
    tower: "Tower Epsilon",
    progress: 28,
    completedFloors: 7,
    totalFloors: 25,
    risk: "critical",
  },
];

// Pre-format direct bar labels so risk level is visible without relying on color alone
const CHART_DATA: TowerChartItem[] = TOWER_DATA.map((item) => ({
  ...item,
  barLabel: `${item.progress}% · ${RISK_CONFIG[item.risk].label}`,
}));

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: TowerChartItem }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  const tower = payload?.[0]?.payload;
  if (!active || !tower) return null;

  const riskMeta = RISK_CONFIG[tower.risk];

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3 text-sm shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
      <div className="mb-2 flex items-center justify-between gap-4">
        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
          {tower.tower}
        </p>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${riskMeta.badgeClass}`}
        >
          {riskMeta.label}
        </span>
      </div>

      <div className="space-y-1 text-xs">
        <div className="flex justify-between gap-6">
          <span className="text-zinc-500 dark:text-zinc-400">Progress</span>
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {tower.progress}%
          </span>
        </div>
        <div className="flex justify-between gap-6">
          <span className="text-zinc-500 dark:text-zinc-400">Floors</span>
          <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
            {tower.completedFloors} / {tower.totalFloors}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function TowerComparisonPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <main className="container mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Tower Comparison</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Side-by-side structural progress across active towers, color-coded by
          schedule risk level.
        </p>
      </div>

      <figure className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <figcaption className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">
              Tower Progress by Risk Level (%)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Hover any bar—or press Tab and arrow keys—to inspect floor counts
            </p>
          </div>
          <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-800 dark:bg-red-950 dark:text-red-300">
            2 towers need attention
          </span>
        </figcaption>

        <div
          className="h-[340px] w-full"
          role="img"
          aria-label="Horizontal bar chart comparing tower progress: Tower Alpha 92% On Track, Tower Beta 78% On Track, Tower Gamma 64% At Risk, Tower Delta 48% High Risk, Tower Epsilon 28% Critical."
        >
          {mounted && (
            <ResponsiveContainer width="100%" height={340} minWidth={0}>
              <BarChart
                data={CHART_DATA}
                layout="vertical"
                margin={{ top: 10, right: 125, left: 10, bottom: 10 }}
                accessibilityLayer
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#27272a"
                />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "#3f3f46" }}
                />
                <YAxis
                  type="category"
                  dataKey="tower"
                  width={105}
                  tick={{ fill: "#e4e4e7", fontSize: 13 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "rgba(161, 161, 170, 0.08)" }}
                />
                <Bar
                  dataKey="progress"
                  name="Completion %"
                  radius={[0, 6, 6, 0]}
                  barSize={28}
                >
                  {CHART_DATA.map((entry) => (
                    <Cell
                      key={entry.tower}
                      fill={RISK_CONFIG[entry.risk].color}
                    />
                  ))}
                  <LabelList
                    dataKey="barLabel"
                    position="right"
                    fill="#a1a1aa"
                    fontSize={12}
                    offset={8}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Custom Mobile-Friendly Risk Legend */}
        <div
          className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-zinc-200 pt-4 text-xs dark:border-zinc-800"
          aria-label="Risk level legend"
        >
          {(Object.entries(RISK_CONFIG) as [RiskLevel, RiskMeta][]).map(
            ([key, meta]) => (
              <div key={key} className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-sm"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden="true"
                />
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  {meta.label}
                </span>
              </div>
            )
          )}
        </div>
      </figure>
    </main>
  );
}