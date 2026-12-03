import { KpiCardsGrid } from "@/components/dashboard/KpiCardsGrid";
import { ProjectProgressChart } from "@/components/dashboard/ProjectProgressChart";
import { TowerComparisonChart } from "@/components/dashboard/TowerComparisonChart";

export default function DashboardPage() {
  return (
    <main className="container mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Dashboard Header */}
      <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-3xl">
            Construction Progress Dashboard
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Executive summary of active projects, weekly schedule variance, and
            tower risk status.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
          <span
            className="h-2 w-2 rounded-full bg-emerald-500"
            aria-hidden="true"
          />
          Week 10 · Live Overview
        </div>
      </header>

      {/* Responsive 12-Column Grid Layout: Top -> Middle -> Below */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Top Row: KPI Stat Cards */}
        <div className="lg:col-span-12">
          <KpiCardsGrid />
        </div>

        {/* Middle Row: Planned vs Actual Trend Line Chart */}
        <section
          aria-label="Project progress trend"
          className="lg:col-span-12"
        >
          <ProjectProgressChart />
        </section>

        {/* Bottom Row: Tower Comparison Horizontal Bar Chart */}
        <section
          aria-label="Tower comparison by risk level"
          className="lg:col-span-12"
        >
          <TowerComparisonChart />
        </section>
      </div>
    </main>
  );
}