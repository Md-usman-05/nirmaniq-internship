"use client";

import { useCallback, useState } from "react";
import { Keyboard, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { SearchDialog, type ShortcutProject } from "./SearchDialog";
import { NewProjectDialog } from "./NewProjectDialog";

const INITIAL_PROJECTS: ShortcutProject[] = [
  { id: "prj-1", code: "PRJ-01", name: "Skyline Residency", location: "Hyderabad, TS", towers: 4 },
  { id: "prj-2", code: "PRJ-02", name: "TechPark Commercial Hub", location: "Bengaluru, KA", towers: 3 },
  { id: "prj-3", code: "PRJ-03", name: "Marina Bay Towers", location: "Chennai, TN", towers: 5 },
];

type ActiveDialog = "search" | "new-project" | null;

export default function ExerciseFourPage() {
  const [projects, setProjects] = useState<ShortcutProject[]>(INITIAL_PROJECTS);
  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sandboxNote, setSandboxNote] = useState("");
  const [lastEvent, setLastEvent] = useState("Try pressing Ctrl+K, N, or Escape");

  const openSearch = useCallback(() => {
    setActiveDialog("search");
    setLastEvent("Triggered Ctrl+K → Opened Search Dialog");
  }, []);

  const openNewProject = useCallback(() => {
    setActiveDialog("new-project");
    setLastEvent("Triggered N → Opened New Project Dialog");
  }, []);

  const closeDialog = useCallback(() => {
    setActiveDialog(null);
    setLastEvent("Triggered Escape → Closed Dialog");
  }, []);

  // Wire all 3 global keyboard shortcuts
  useKeyboardShortcuts({
    onOpenSearch: openSearch,
    onOpenNewProject: openNewProject,
    onEscape: closeDialog,
    isDialogOpen: activeDialog !== null,
  });

  const handleCreateProject = (project: ShortcutProject) => {
    setProjects((prev) => [project, ...prev]);
    setSelectedId(project.id);
    setLastEvent(`Created ${project.name} (${project.code})`);
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      {/* Header with Discoverable Shortcut Badges */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Day 19: Exercise 4 — Keyboard Shortcuts
          </h1>
          <p className="text-sm text-muted-foreground">{lastEvent}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={openSearch}>
            <Search className="mr-2 h-4 w-4" aria-hidden="true" />
            Search
            <kbd className="ml-2 rounded border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              Ctrl K
            </kbd>
          </Button>

          <Button type="button" size="sm" onClick={openNewProject}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            New Project
            <kbd className="ml-2 rounded border border-primary-foreground/30 bg-primary-foreground/15 px-1.5 py-0.5 font-mono text-[11px]">
              N
            </kbd>
          </Button>
        </div>
      </header>

      {/* Input-Guard Test Box */}
      <section className="rounded-xl border bg-muted/30 p-4">
        <label htmlFor="sandbox-note" className="block text-sm font-medium">
          Input-Guard Test Field (try typing &ldquo;Nirman&rdquo; here)
        </label>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Pressing <kbd className="rounded border bg-background px-1 font-mono">N</kbd> inside this
          box types normally without opening the modal, while{" "}
          <kbd className="rounded border bg-background px-1 font-mono">Ctrl+K</kbd> still opens
          Search from anywhere.
        </p>
        <input
          id="sandbox-note"
          type="text"
          value={sandboxNote}
          onChange={(e) => setSandboxNote(e.target.value)}
          placeholder="Click here and type words containing the letter N..."
          className="mt-2 w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
        />
      </section>

      {/* Projects List */}
      <section className="rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          Projects ({projects.length})
        </h2>
        <ul className="divide-y rounded-lg border">
          {projects.map((project) => {
            const isSelected = project.id === selectedId;
            return (
              <li
                key={project.id}
                className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors ${
                  isSelected ? "bg-primary/5 ring-1 ring-inset ring-primary/30" : ""
                }`}
              >
                <div>
                  <p className="text-sm font-semibold">
                    {project.name}{" "}
                    <span className="font-mono text-xs font-normal text-muted-foreground">
                      ({project.code})
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">{project.location}</p>
                </div>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {project.towers} towers
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Shortcut Reference Card */}
      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold">Active Keyboard Shortcuts</h3>
        </div>
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-muted-foreground">Open Search</span>
            <kbd className="rounded border bg-muted px-2 py-0.5 font-mono text-xs">
              Ctrl + K
            </kbd>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-muted-foreground">New Project</span>
            <kbd className="rounded border bg-muted px-2 py-0.5 font-mono text-xs">
              N
            </kbd>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <span className="text-muted-foreground">Close Dialog</span>
            <kbd className="rounded border bg-muted px-2 py-0.5 font-mono text-xs">
              Esc
            </kbd>
          </div>
        </div>
      </section>

      {/* Dialogs */}
      <SearchDialog
        open={activeDialog === "search"}
        projects={projects}
        onClose={closeDialog}
        onSelectProject={(p) => {
          setSelectedId(p.id);
          setLastEvent(`Selected ${p.name} via Search`);
        }}
      />

      <NewProjectDialog
        open={activeDialog === "new-project"}
        nextCodeNumber={projects.length + 1}
        onClose={closeDialog}
        onCreate={handleCreateProject}
      />
    </main>
  );
}