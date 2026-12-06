"use client";

import { useRef, useState } from "react";
import { CheckCircle2, ShieldAlert, Play, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuditViolation {
  id: string;
  impact?: string | null;
  help: string;
  nodes: { html: string; failureSummary?: string }[];
}

export default function ExerciseFivePage() {
  const [mode, setMode] = useState<"fixed" | "broken">("fixed");
  const [violations, setViolations] = useState<AuditViolation[] | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const auditContainerRef = useRef<HTMLDivElement>(null);

  const runLiveAxeAudit = async () => {
    if (!auditContainerRef.current) return;
    setIsScanning(true);

    try {
      // Load axe-core dynamically on the client
      const axe = (await import("axe-core")).default;
      const results = await axe.run(auditContainerRef.current, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"],
        },
      });

      setViolations(
        results.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodes: v.nodes.map((n) => ({
            html: n.html,
            failureSummary: n.failureSummary,
          })),
        }))
      );
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Day 19: Exercise 5 — Axe-Core Accessibility Audit
          </h1>
          <p className="text-sm text-muted-foreground">
            Compare broken vs. fixed components using live axe-core scanning.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={mode === "broken" ? "destructive" : "outline"}
            size="sm"
            onClick={() => {
              setMode("broken");
              setViolations(null);
            }}
          >
            Broken Version
          </Button>
          <Button
            type="button"
            variant={mode === "fixed" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setMode("fixed");
              setViolations(null);
            }}
          >
            Fixed Version
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isScanning}
            onClick={runLiveAxeAudit}
          >
            <Play className="mr-1.5 h-4 w-4" aria-hidden="true" />
            {isScanning ? "Scanning..." : "Run axe-core"}
          </Button>
        </div>
      </header>

      {/* Target UI Region Scanned by axe-core */}
      <section
        ref={auditContainerRef}
        aria-label="Audit target component"
        className="rounded-xl border bg-card p-6 shadow-sm"
      >
        {mode === "broken" ? (
          <div className="space-y-4">
            {/* VIOLATION 1: Skipped heading level (jumps from h1 -> h4) */}
            <h4 className="text-lg font-semibold">Tower Inspection Quick Filter</h4>

            {/* VIOLATION 2: Low color contrast (#9ca3af gray on white = 2.5:1, fails 4.5:1) */}
            <p className="text-sm text-gray-400">
              Filter active floor safety checklists by tower code.
            </p>

            <div className="flex items-center gap-3">
              {/* VIOLATION 3: Input without a <label> or aria-label */}
              <input
                type="text"
                placeholder="Enter tower code..."
                className="rounded-md border px-3 py-2 text-sm"
              />

              {/* VIOLATION 4: Icon-only button without accessible name */}
              <button
                type="button"
                className="rounded-md border p-2 hover:bg-muted"
              >
                <Bell className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* FIX 1: Proper sequential heading level (h2 right under h1) */}
            <h2 className="text-lg font-semibold">Tower Inspection Quick Filter</h2>

            {/* FIX 2: High-contrast readable text (>= 4.5:1 contrast ratio) */}
            <p className="text-sm text-slate-700">
              Filter active floor safety checklists by tower code.
            </p>

            <div className="flex flex-wrap items-end gap-3">
              {/* FIX 3: Explicit <label htmlFor> bound to input id */}
              <div>
                <label
                  htmlFor="tower-code-filter"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Tower Code
                </label>
                <input
                  id="tower-code-filter"
                  type="text"
                  placeholder="e.g. TWR-A"
                  className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>

              {/* FIX 4: Accessible name via aria-label + decorative icon hidden */}
              <button
                type="button"
                aria-label="Enable safety alert notifications"
                className="rounded-md border p-2.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Live Audit Results Panel */}
      {violations !== null && (
        <section
          aria-live="polite"
          className="rounded-xl border bg-card p-6 shadow-sm"
        >
          {violations.length === 0 ? (
            <div className="flex items-center gap-3 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold">0 Violations Found</h2>
                <p className="text-sm text-slate-700">
                  This component passed all WCAG 2.1 AA and best-practice axe-core checks.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-red-700">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-base font-semibold">
                  {violations.length} Accessibility Violation(s) Detected
                </h2>
              </div>

              <ul className="space-y-3">
                {violations.map((v) => (
                  <li
                    key={v.id}
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-red-900">
                        {v.id}
                      </span>
                      <span className="rounded-full bg-red-200 px-2 py-0.5 text-xs font-semibold uppercase text-red-900">
                        {v.impact ?? "moderate"}
                      </span>
                    </div>
                    <p className="mt-1 text-red-900">{v.help}</p>
                    {v.nodes[0] && (
                      <code className="mt-2 block overflow-x-auto rounded bg-white/80 p-2 font-mono text-xs text-slate-800">
                        {v.nodes[0].html}
                      </code>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </main>
  );
}