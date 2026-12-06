"use client";

import { useState } from "react";
import { Database, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WidgetErrorBoundary } from "@/components/error/WidgetErrorBoundary";
import { ProjectListSection, type ProjectItem } from "./ProjectListSection";
import { TowerGridSection, type TowerItem } from "./TowerGridSection";
import { ActivityLogSection, type ActivityEntry } from "./ActivityLogSection";

export default function ExerciseThreePage() {
  // Start all 3 lists empty so every empty state is visible immediately
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [towers, setTowers] = useState<TowerItem[]>([]);
  const [entries, setEntries] = useState<ActivityEntry[]>([]);

  const handleCreateProject = () => {
    const nextNum = projects.length + 1;
    setProjects((prev) => [
      {
        id: `prj-${Date.now()}`,
        code: `PRJ-0${nextNum}`,
        name: `Skyline Residency Phase ${nextNum}`,
        location: "Hyderabad, TS",
        status: "Active",
      },
      ...prev,
    ]);
  };

  const handleAddTower = () => {
    const letters = ["Alpha", "Beta", "Gamma", "Delta"];
    const label = letters[towers.length % letters.length];
    setTowers((prev) => [
      ...prev,
      {
        id: `twr-${Date.now()}`,
        name: `Tower ${label}`,
        floors: 20 + prev.length * 4,
        progress: 35 + ((prev.length * 17) % 55),
      },
    ]);
  };

  const handleLogEntry = () => {
    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    setEntries((prev) => [
      {
        id: `act-${Date.now()}`,
        message: `Site inspection note #${prev.length + 1} recorded`,
        actor: "Site Engineer",
        timestamp: now,
      },
      ...prev,
    ]);
  };

  const handleSeedAll = () => {
    setProjects([
      {
        id: "prj-1",
        code: "PRJ-01",
        name: "Skyline Residency Phase 1",
        location: "Hyderabad, TS",
        status: "Active",
      },
      {
        id: "prj-2",
        code: "PRJ-02",
        name: "TechPark Commercial Hub",
        location: "Bengaluru, KA",
        status: "Planning",
      },
    ]);
    setTowers([
      { id: "twr-1", name: "Tower Alpha", floors: 25, progress: 72 },
      { id: "twr-2", name: "Tower Beta", floors: 20, progress: 45 },
    ]);
    setEntries([
      {
        id: "act-1",
        message: "Floor 18 concrete slab approved on Tower Alpha",
        actor: "K. Rao",
        timestamp: "Just now",
      },
      {
        id: "act-2",
        message: "Tower Beta structural steel inspection scheduled",
        actor: "R. Nair",
        timestamp: "10 mins ago",
      },
    ]);
  };

  const handleEmptyAll = () => {
    setProjects([]);
    setTowers([]);
    setEntries([]);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Day 19: Exercise 3 — Empty States
          </h1>
          <p className="text-sm text-muted-foreground">
            Custom SVG illustrations and actionable CTAs for zero-data views.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleSeedAll}>
            <Database className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Load Sample Data
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleEmptyAll}>
            <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Empty All
          </Button>
        </div>
      </header>

      {/* Section 1: Project List */}
      <WidgetErrorBoundary widgetName="Project List">
        <ProjectListSection
          projects={projects}
          onCreateProject={handleCreateProject}
          onClearProjects={() => setProjects([])}
        />
      </WidgetErrorBoundary>

      {/* Sections 2 & 3: Tower Grid (wide) + Activity Log (companion column) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <WidgetErrorBoundary widgetName="Tower Grid">
            <TowerGridSection
              towers={towers}
              onAddTower={handleAddTower}
              onClearTowers={() => setTowers([])}
            />
          </WidgetErrorBoundary>
        </div>

        <div className="lg:col-span-5">
          <WidgetErrorBoundary widgetName="Activity Log">
            <ActivityLogSection
              entries={entries}
              onLogEntry={handleLogEntry}
              onClearEntries={() => setEntries([])}
            />
          </WidgetErrorBoundary>
        </div>
      </div>
    </main>
  );
}