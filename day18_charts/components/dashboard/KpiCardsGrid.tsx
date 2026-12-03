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
  weeklyChange: number;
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

export function KpiCardsGrid() {
  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {KPI_DATA.map((metric) => {
        const Icon = metric.icon;
        const isPositive = metric.weeklyChange >= 0;
        const TrendIcon = isPositive ? TrendingUp : TrendingDown;

        return (
          <div
            key={metric.id}
            className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                {metric.title}
              </p>
              <div className="rounded-md bg-zinc-100 p-2 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>

            <div className="mt-3">
              <p className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                {metric.value.toLocaleString()}
              </p>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                  isPositive
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                }`}
              >
                <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {isPositive
                  ? `+${metric.weeklyChange}%`
                  : `${metric.weeklyChange}%`}
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                from last week
              </span>
            </div>
          </div>
        );
      })}
    </section>
  );
}