import { Suspense } from "react";
import { WidgetErrorBoundary } from "@/components/error/WidgetErrorBoundary";
import { KpiCards, KpiCardsSkeleton } from "./KpiCards";
import { TowerGrid, TowerGridSkeleton } from "./TowerGrid";
import { InspectionsTable, InspectionsTableSkeleton } from "./InspectionsTable";
import { ReplayButton } from "./ReplayButton";

export default function ExerciseTwoPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Day 19: Exercise 2 — Layout-Matched Skeletons
          </h1>
          <p className="text-sm text-muted-foreground">
            Progressive Suspense streaming with zero layout shift (CLS).
          </p>
        </div>
        <ReplayButton />
      </header>

      <WidgetErrorBoundary widgetName="KPI Summary">
        <Suspense fallback={<KpiCardsSkeleton />}>
          <KpiCards />
        </Suspense>
      </WidgetErrorBoundary>

      <WidgetErrorBoundary widgetName="Tower Progress">
        <Suspense fallback={<TowerGridSkeleton />}>
          <TowerGrid />
        </Suspense>
      </WidgetErrorBoundary>

      <WidgetErrorBoundary widgetName="Floor Inspections">
        <Suspense fallback={<InspectionsTableSkeleton rows={4} />}>
          <InspectionsTable />
        </Suspense>
      </WidgetErrorBoundary>
    </main>
  );
}