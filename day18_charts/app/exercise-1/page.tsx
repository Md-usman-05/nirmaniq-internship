import {
  Building2,
  FolderKanban,
  Layers,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

interface KpiMetric {
  id: string;
  title: string;
  value: number;
  unit?: string;
  weeklyChange: number; // Positive = up, Negative = down
  icon: LucideIcon;
}

const KPI_DATA: KpiMetric[] = [
  {
    id: "total-projects",
    title: "Total Projects",
    value: 24,
    weeklyChange: 8.3,
    icon: FolderKanban,
  },
  {
    id: "active-towers",
    title: "Active Towers",
    value: 18,
    weeklyChange: -2.5,
    icon: Building2,
  },
  {
    id: "floors-completed",
    title: "Floors Completed",
    value: 142,
    weeklyChange: 14.2,
    icon: Layers,
  },
];

function KpiCard({ metric }: { metric: KpiMetric }) {
  const Icon = metric.icon;
  const isPositive = metric.weeklyChange >= 0;
  const TrendIcon = isPositive ? TrendingUp : TrendingDown;

  return (
    <div className="rounded-xl border bg-card p-6 text-card-foreground shadow-sm">
      {/* Top Row: Label + Category Icon */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">
          {metric.title}
        </p>
        <div className="rounded-md bg-muted p-2 text-muted-foreground">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      {/* Middle Row: Big Headline Number */}
      <div className="mt-3">
        <p className="text-3xl font-bold tracking-tight">
          {metric.value.toLocaleString()}
        </p>
      </div>

      {/* Bottom Row: Weekly % Change Badge + Comparison Text */}
      <div className="mt-4 flex items-center gap-2 text-xs">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
            isPositive
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
          }`}
        >
          <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {isPositive ? `+${metric.weeklyChange}%` : `${metric.weeklyChange}%`}
        </span>
        <span className="text-muted-foreground">from last week</span>
      </div>
    </div>
  );
}

export default function KpiDashboardPage() {
  return (
    <main className="container mx-auto max-w-5xl py-10 px-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Project Overview</h1>
        <p className="text-sm text-muted-foreground">
          Real-time construction progress compared against last week.
        </p>
      </div>

      {/* Responsive Grid: 1 column on mobile, 3 columns on desktop */}
      <section
        aria-label="Key Performance Indicators"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {KPI_DATA.map((metric) => (
          <KpiCard key={metric.id} metric={metric} />
        ))}
      </section>
    </main>
  );
}