"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

interface TowerWidgetProps {
  name: string;
  progress: number;
  floorsCompleted: number;
  totalFloors: number;
}

export function TowerWidget({
  name,
  progress,
  floorsCompleted,
  totalFloors,
}: TowerWidgetProps) {
  const [shouldCrash, setShouldCrash] = useState(false);

  // Throws during React's RENDER phase so WidgetErrorBoundary catches it
  if (shouldCrash) {
    throw new Error(`Corrupted floor payload received for ${name}`);
  }

  return (
    <div className="flex h-full min-h-[220px] flex-col justify-between rounded-xl border bg-card p-6 shadow-sm">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{name}</h3>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
            {progress}% Done
          </span>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {floorsCompleted} of {totalFloors} floors completed
        </p>

        {/* Simple progress bar */}
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mt-6 flex justify-end border-t pt-4">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => setShouldCrash(true)}
        >
          Simulate Widget Crash
        </Button>
      </div>
    </div>
  );
}