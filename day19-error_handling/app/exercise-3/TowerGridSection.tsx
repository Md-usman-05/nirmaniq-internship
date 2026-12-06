"use client";

import { Building2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty/EmptyState";
import { TowersEmptyIllustration } from "./Illustrations";

export interface TowerItem {
  id: string;
  name: string;
  floors: number;
  progress: number;
}

interface TowerGridSectionProps {
  towers: TowerItem[];
  onAddTower: () => void;
  onClearTowers: () => void;
}

export function TowerGridSection({
  towers,
  onAddTower,
  onClearTowers,
}: TowerGridSectionProps) {
  return (
    <section className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Tower Grid</h2>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {towers.length}
          </span>
        </div>

        {towers.length > 0 && (
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" onClick={onAddTower}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Add Tower
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onClearTowers}
            >
              <Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        )}
      </div>

      {towers.length === 0 ? (
        <EmptyState
          illustration={<TowersEmptyIllustration />}
          title="No towers added yet"
          description="Add a tower block to configure total floors, assign site engineers, and monitor completion progress."
          actionLabel="Add First Tower"
          actionIcon={<Plus className="mr-2 h-4 w-4" aria-hidden="true" />}
          onAction={onAddTower}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {towers.map((tower) => (
            <div key={tower.id} className="rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{tower.name}</h3>
                <span className="text-xs font-medium text-muted-foreground">
                  {tower.floors} floors
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${tower.progress}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {tower.progress}% structural completion
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}