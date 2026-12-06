"use client";

import { useState } from "react";
import { WidgetErrorBoundary } from "@/components/error/WidgetErrorBoundary";
import { TowerWidget } from "./TowerWidget";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const [crashWholePage, setCrashWholePage] = useState(false);
  const [activePhase, setActivePhase] = useState<"phase-1" | "phase-2">("phase-1");

  // Uncaught inside page.tsx -> bubbles up to app/dashboard/error.tsx!
  if (crashWholePage) {
    throw new Error("Simulated critical page-level dashboard crash");
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Day 19: Error Boundaries Demo
          </h1>
          <p className="text-sm text-muted-foreground">
            Compare isolated widget crashes against a full page-level crash.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Switching phase changes resetKeys -> auto-recovers crashed widgets */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setActivePhase((p) => (p === "phase-1" ? "phase-2" : "phase-1"))
            }
          >
            Switch Phase ({activePhase})
          </Button>

          {/* Triggers app/dashboard/error.tsx */}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setCrashWholePage(true)}
          >
            Simulate Page Crash
          </Button>
        </div>
      </header>

      {/* Two isolated widgets: crashing Tower Alpha leaves Tower Beta alive */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <WidgetErrorBoundary widgetName="Tower Alpha" resetKeys={[activePhase]}>
          <TowerWidget
            name={`Tower Alpha (${activePhase})`}
            progress={72}
            floorsCompleted={18}
            totalFloors={25}
          />
        </WidgetErrorBoundary>

        <WidgetErrorBoundary widgetName="Tower Beta" resetKeys={[activePhase]}>
          <TowerWidget
            name={`Tower Beta (${activePhase})`}
            progress={45}
            floorsCompleted={9}
            totalFloors={20}
          />
        </WidgetErrorBoundary>
      </section>
    </main>
  );
}