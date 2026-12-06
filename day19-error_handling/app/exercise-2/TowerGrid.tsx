import { getTowerSummaries } from "./mock-api";
import { Skeleton } from "@/components/ui/skeleton";

export async function TowerGrid() {
  const towers = await getTowerSummaries();

  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {towers.map((tower) => (
        <div key={tower.id} className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold leading-7">{tower.name}</h3>
            <span
              className={
                tower.status === "On Track"
                  ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                  : "rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800"
              }
            >
              {tower.status}
            </span>
          </div>

          <p className="mt-2 text-sm leading-5 text-muted-foreground">
            {tower.floorsCompleted} of {tower.totalFloors} floors completed ({tower.progress}%)
          </p>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${tower.progress}%` }}
            />
          </div>

          <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs leading-4 text-muted-foreground">
            <span>Lead: {tower.leadEngineer}</span>
            <span>ID: {tower.id.toUpperCase()}</span>
          </div>
        </div>
      ))}
    </section>
  );
}

export function TowerGridSkeleton() {
  return (
    <section
      role="status"
      aria-busy="true"
      aria-label="Loading tower progress cards"
      className="grid grid-cols-1 gap-6 md:grid-cols-2"
    >
      {Array.from({ length: 2 }).map((_, idx) => (
        <div key={idx} className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <Skeleton className="h-7 w-32 motion-reduce:animate-none" />
            <Skeleton className="h-5 w-20 rounded-full motion-reduce:animate-none" />
          </div>
          <Skeleton className="mt-2 h-5 w-52 motion-reduce:animate-none" />
          <Skeleton className="mt-4 h-2.5 w-full rounded-full motion-reduce:animate-none" />
          <div className="mt-5 flex items-center justify-between border-t pt-4">
            <Skeleton className="h-4 w-28 motion-reduce:animate-none" />
            <Skeleton className="h-4 w-14 motion-reduce:animate-none" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading tower progress cards...</span>
    </section>
  );
}