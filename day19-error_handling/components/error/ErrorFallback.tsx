"use client";

import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorFallbackProps {
  title?: string;
  description?: string;
  errorMessage?: string;
  digest?: string;          // Next.js server error reference ID (optional)
  variant?: "widget" | "page";
  onRetry: () => void;
  onGoHome?: () => void;
}

export function ErrorFallback({
  title = "Something went wrong",
  description = "An unexpected error occurred while rendering this section.",
  errorMessage,
  digest,
  variant = "widget",
  onRetry,
  onGoHome,
}: ErrorFallbackProps) {
  const isPage = variant === "page";

  return (
    <div
      role="alert"
      className={
        isPage
          ? "mx-auto my-12 max-w-md rounded-xl border border-destructive/30 bg-card p-8 text-center shadow-sm"
          : "flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center"
      }
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>

      <h3 className={isPage ? "text-xl font-bold" : "text-base font-semibold"}>
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        {description}
      </p>

      {/* Show raw error message only in development, never leak internals in prod */}
      {process.env.NODE_ENV === "development" && errorMessage && (
        <p className="mt-3 w-full truncate rounded bg-muted px-3 py-1.5 font-mono text-xs text-destructive">
          {errorMessage}
        </p>
      )}

      {/* Safe support ticket reference for Next.js production server errors */}
      {digest && (
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          Reference ID: {digest}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button type="button" size={isPage ? "default" : "sm"} onClick={onRetry}>
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
          Try Again
        </Button>

        {isPage && onGoHome && (
          <Button type="button" variant="outline" onClick={onGoHome}>
            <Home className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to Home
          </Button>
        )}
      </div>
    </div>
  );
}