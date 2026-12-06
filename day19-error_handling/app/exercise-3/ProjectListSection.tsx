"use client";

import { FolderKanban, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty/EmptyState";
import { ProjectsEmptyIllustration } from "./Illustrations";

export interface ProjectItem {
  id: string;
  code: string;
  name: string;
  location: string;
  status: "Active" | "Planning";
}

interface ProjectListSectionProps {
  projects: ProjectItem[];
  onCreateProject: () => void;
  onClearProjects: () => void;
}

export function ProjectListSection({
  projects,
  onCreateProject,
  onClearProjects,
}: ProjectListSectionProps) {
  return (
    <section className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FolderKanban className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Project List</h2>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {projects.length}
          </span>
        </div>

        {projects.length > 0 && (
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" onClick={onCreateProject}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              New Project
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onClearProjects}
            >
              <Trash2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        )}
      </div>

      {projects.length === 0 ? (
        <EmptyState
          illustration={<ProjectsEmptyIllustration />}
          title="No projects yet"
          description="Create your first construction project to start tracking towers, floors, and inspection milestones."
          actionLabel="Create First Project"
          actionIcon={<Plus className="mr-2 h-4 w-4" aria-hidden="true" />}
          onAction={onCreateProject}
        />
      ) : (
        <ul className="divide-y rounded-lg border">
          {projects.map((project) => (
            <li
              key={project.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold">
                  {project.name}{" "}
                  <span className="ml-1 font-mono text-xs font-normal text-muted-foreground">
                    ({project.code})
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">{project.location}</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                {project.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}