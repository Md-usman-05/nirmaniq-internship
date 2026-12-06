import { Skeleton } from "@/components/ui/skeleton";
import { KpiCardsSkeleton } from "./KpiCards";
import { TowerGridSkeleton } from "./TowerGrid";
import { InspectionsTableSkeleton } from "./InspectionsTable";

export default function ExerciseTwoLoading() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-[165px] rounded-md" />
      </header>

      <KpiCardsSkeleton />
      <TowerGridSkeleton />
      <InspectionsTableSkeleton rows={4} />
    </main>
  );
}