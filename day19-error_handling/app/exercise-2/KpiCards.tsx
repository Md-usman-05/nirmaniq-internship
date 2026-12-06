import { getProjectKpis } from "./mock-api";
import { Skeleton } from "@/components/ui/skeleton";

export async function KpiCards() {
  const kpis = await getProjectKpis();

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="rounded-xl border bg-card p-5 shadow-sm">
          <p className="text-sm font-medium leading-5 text-muted-foreground">
            {kpi.label}
          </p>
          <p className="mt-2 text-3xl font-bold leading-9 tracking-tight">
            {kpi.value}
          </p>
          <p className="mt-2 text-xs font-medium leading-4 text-emerald-600">
            {kpi.delta}
          </p>
        </div>
      ))}
    </section>
  );
}

export function KpiCardsSkeleton() {
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label="Loading KPI summary cards"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      {Array.from({ length: 3 }).map((_, idx) => (
        <div key={idx} className="rounded-xl border bg-card p-5 shadow-sm">
          <Skeleton className="h-5 w-28 motion-reduce:animate-none" />
          <Skeleton className="mt-2 h-9 w-20 motion-reduce:animate-none" />
          <Skeleton className="mt-2 h-4 w-32 motion-reduce:animate-none" />
        </div>
      ))}
      <span className="sr-only">Loading KPI summary cards...</span>
    </section>
  );
}