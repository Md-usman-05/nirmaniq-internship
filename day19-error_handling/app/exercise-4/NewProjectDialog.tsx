"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ShortcutProject } from "./SearchDialog";

interface NewProjectDialogProps {
  open: boolean;
  nextCodeNumber: number;
  onClose: () => void;
  onCreate: (project: ShortcutProject) => void;
}

export function NewProjectDialog({
  open,
  nextCodeNumber,
  onClose,
  onCreate,
}: NewProjectDialogProps) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [towers, setTowers] = useState("2");
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName("");
      setLocation("");
      setTowers("2");
      requestAnimationFrame(() => nameInputRef.current?.focus());
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onCreate({
      id: `prj-${Date.now()}`,
      code: `PRJ-${String(nextCodeNumber).padStart(2, "0")}`,
      name: name.trim(),
      location: location.trim() || "Hyderabad, TS",
      towers: Math.max(1, Number(towers) || 1),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-project-dialog-title"
        className="w-full max-w-md rounded-xl border bg-card p-6 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 id="new-project-dialog-title" className="text-lg font-semibold">
              Create New Project
            </h2>
            <p className="text-xs text-muted-foreground">
              Press{" "}
              <kbd className="rounded border bg-muted px-1 py-0.5 font-mono text-[11px]">
                Esc
              </kbd>{" "}
              anytime to cancel.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new project dialog"
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="project-name" className="mb-1 block text-sm font-medium">
              Project Name
            </label>
            <input
              ref={nameInputRef}
              id="project-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nirman Heights"
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="project-location" className="mb-1 block text-sm font-medium">
                Location
              </label>
              <input
                id="project-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Chennai, TN"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label htmlFor="project-towers" className="mb-1 block text-sm font-medium">
                Towers
              </label>
              <input
                id="project-towers"
                type="number"
                min={1}
                max={20}
                value={towers}
                onChange={(e) => setTowers(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Create Project</Button>
          </div>
        </form>
      </div>
    </div>
  );
}