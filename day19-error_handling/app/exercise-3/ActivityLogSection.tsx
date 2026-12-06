"use client";

import { Clock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty/EmptyState";
import { ActivityEmptyIllustration } from "./Illustrations";

export interface ActivityEntry {
  id: string;
  message: string;
  actor: string;
  timestamp: string;
}

interface ActivityLogSectionProps {
  entries: ActivityEntry[];
  onLogEntry: () => void;
  onClearEntries: () => void;
}

export function ActivityLogSection({
  entries,
  onLogEntry,
  onClearEntries,
}: ActivityLogSectionProps) {
  return (
    <section className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Activity Log</h2>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {entries.length}
          </span>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" onClick={onLogEntry}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Log Entry
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onClearEntries}
            >
              <Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <EmptyState
          compact
          illustration={<ActivityEmptyIllustration />}
          title="No activity recorded yet"
          description="Updates appear here whenever floors are inspected, towers are added, or engineers post site notes."
          actionLabel="Log First Entry"
          actionIcon={<Plus className="mr-2 h-4 w-4" aria-hidden="true" />}
          onAction={onLogEntry}
        />
      ) : (
        <ol className="space-y-3 border-l-2 border-muted pl-4">
          {entries.map((entry) => (
            <li key={entry.id} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary"
              />
              <p className="text-sm font-medium">{entry.message}</p>
              <p className="text-xs text-muted-foreground">
                {entry.actor} · {entry.timestamp}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}