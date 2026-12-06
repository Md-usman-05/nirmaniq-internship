"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, CornerDownLeft } from "lucide-react";

export interface ShortcutProject {
  id: string;
  code: string;
  name: string;
  location: string;
  towers: number;
}

interface SearchDialogProps {
  open: boolean;
  projects: ShortcutProject[];
  onClose: () => void;
  onSelectProject: (project: ShortcutProject) => void;
}

export function SearchDialog({
  open,
  projects,
  onClose,
  onSelectProject,
}: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus search input and reset query whenever dialog opens
  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      // Slight defer ensures the DOM node is painted before focusing
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
    );
  }, [projects, query]);

  if (!open) return null;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = filtered[activeIndex] ?? filtered[0];
      if (chosen) {
        onSelectProject(chosen);
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        // Close only if clicking the dark backdrop itself
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-dialog-title"
        className="w-full max-w-lg overflow-hidden rounded-xl border bg-card shadow-xl"
      >
        <h2 id="search-dialog-title" className="sr-only">
          Search projects
        </h2>

        {/* Search Input Header */}
        <div className="flex items-center border-b px-4 py-3">
          <Search className="mr-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search projects by name, code, or city..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search dialog"
            className="ml-2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results List */}
        <ul className="max-h-72 divide-y overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-muted-foreground">
              No projects match &ldquo;{query}&rdquo;
            </li>
          ) : (
            filtered.map((project, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li key={project.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onSelectProject(project);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                      isActive ? "bg-muted text-foreground" : "hover:bg-muted/60"
                    }`}
                  >
                    <div>
                      <p className="font-medium">
                        {project.name}{" "}
                        <span className="font-mono text-xs text-muted-foreground">
                          ({project.code})
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {project.location} · {project.towers} towers
                      </p>
                    </div>
                    {isActive && (
                      <CornerDownLeft
                        className="h-3.5 w-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[11px]">
                ↑↓
              </kbd>{" "}
              Navigate
            </span>
            <span>
              <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[11px]">
                Enter
              </kbd>{" "}
              Select
            </span>
          </div>
          <span>
            <kbd className="rounded border bg-background px-1.5 py-0.5 font-mono text-[11px]">
              Esc
            </kbd>{" "}
            Close
          </span>
        </div>
      </div>
    </div>
  );
}