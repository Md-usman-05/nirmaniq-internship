"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

export interface CreateProjectPayload {
  name: string;
  location: string;
}

interface CreateProjectFormProps {
  onSuccess?: () => void;
}

async function createProjectApi(payload: CreateProjectPayload) {
  const res = await fetch("http://localhost:3000/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create project");
  return res.json();
}

export function CreateProjectForm({ onSuccess }: CreateProjectFormProps) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [errors, setErrors] = useState<{ name?: string; location?: string }>(
    {}
  );

  const mutation = useMutation({
    mutationFn: createProjectApi,
    onSuccess: () => {
      setName("");
      setLocation("");
      onSuccess?.();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: { name?: string; location?: string } = {};
    if (!name.trim()) {
      nextErrors.name = "Project name is required";
    } else if (name.trim().length < 3) {
      nextErrors.name = "Project name must be at least 3 characters";
    }

    if (!location.trim()) {
      nextErrors.location = "Location is required";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    mutation.mutate({ name: name.trim(), location: location.trim() });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="project-name" className="block text-sm font-medium">
          Project Name
        </label>
        <input
          id="project-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={mutation.isPending}
          className="w-full rounded border px-3 py-2 text-sm"
        />
        {errors.name && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="project-location" className="block text-sm font-medium">
          Location
        </label>
        <input
          id="project-location"
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          disabled={mutation.isPending}
          className="w-full rounded border px-3 py-2 text-sm"
        />
        {errors.location && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {errors.location}
          </p>
        )}
      </div>

      {mutation.isError && (
        <p role="alert" className="text-sm text-red-600">
          Failed to create project. Please try again.
        </p>
      )}

      <button
        type="submit"
        disabled={mutation.isPending}
        className="rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {mutation.isPending ? "Creating..." : "Create Project"}
      </button>
    </form>
  );
}