"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  illustration: ReactNode;
  title: string;
  description: string;
  actionLabel: string;
  actionIcon?: ReactNode;
  onAction: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

export function EmptyState({
  illustration,
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={
        compact
          ? "flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-4 py-8 text-center"
          : "flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center"
      }
    >
      {/* Decorative SVG illustration hidden from screen readers */}
      <div className="mb-4" aria-hidden="true">
        {illustration}
      </div>

      <h3 className="text-base font-semibold tracking-tight">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        {description}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button type="button" size={compact ? "sm" : "default"} onClick={onAction}>
          {actionIcon}
          {actionLabel}
        </Button>

        {secondaryActionLabel && onSecondaryAction && (
          <Button
            type="button"
            variant="outline"
            size={compact ? "sm" : "default"}
            onClick={onSecondaryAction}
          >
            {secondaryActionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}