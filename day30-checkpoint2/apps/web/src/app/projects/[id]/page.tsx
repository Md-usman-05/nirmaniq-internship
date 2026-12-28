'use client';

import { UploadStatus, UserRole, type FloorItem } from '@cpt/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppShell } from '@/components/layout/app-shell';
import { ProjectForm } from '@/components/projects/project-form';
import { TusPhotoUploader } from '@/components/projects/tus-uploader';
import {
  Badge,
  Button,
  Card,
  DialogModal,
  Input,
  Label,
  ProgressBar,
} from '@/components/ui/primitives';
import {
  useCreateTower,
  useProjectDetail,
  useProjectPhotos,
  useUpdateFloorProgress,
  useUpdateProject,
} from '@/hooks/use-cpt';
import {
  floorProgressSchema,
  towerSchema,
  type FloorProgressFormValues,
  type ProjectFormValues,
  type TowerFormValues,
} from '@/lib/schemas';
import { formatInr } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

function FloorUpdateForm({
  floor,
  isPending,
  onSave,
}: {
  floor: FloorItem;
  isPending: boolean;
  onSave: (data: FloorProgressFormValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FloorProgressFormValues>({
    resolver: zodResolver(floorProgressSchema),
    defaultValues: { progress: floor.progress, notes: floor.notes ?? '' },
  });

  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-4">
      <div>
        <Label htmlFor="fl-pct">Completion Percentage (0–100)</Label>
        <Input id="fl-pct" type="number" {...register('progress', { valueAsNumber: true })} />
        {errors.progress && (
          <p className="mt-1 text-xs text-rose-600">{errors.progress.message}</p>
        )}
      </div>
      <div>
        <Label htmlFor="fl-notes">Site Inspection Notes</Label>
        <Input id="fl-notes" placeholder="e.g., Slab curing completed" {...register('notes')} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Updating...' : 'Save Progress'}
        </Button>
      </div>
    </form>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const canManage = user?.role === UserRole.ADMIN || user?.role === UserRole.PM;

  const { data: project, isLoading, refetch } = useProjectDetail(id);
  const { data: photos, refetch: refetchPhotos } = useProjectPhotos(id);
  const updateProject = useUpdateProject(id);
  const createTower = useCreateTower(id);
  const updateFloor = useUpdateFloorProgress(id);

  const [editOpen, setEditOpen] = useState(false);
  const [towerOpen, setTowerOpen] = useState(false);
  const [selectedFloor, setSelectedFloor] = useState<FloorItem | null>(null);

  const towerForm = useForm<TowerFormValues>({
    resolver: zodResolver(towerSchema),
    defaultValues: { code: '', name: '', totalFloors: 4 },
  });

  const handleEditProject = async (values: ProjectFormValues) => {
    try {
      await updateProject.mutateAsync(values);
      setEditOpen(false);
    } catch {
      // toast shown in hook
    }
  };

  const handleCreateTower = async (values: TowerFormValues) => {
    try {
      await createTower.mutateAsync(values);
      towerForm.reset();
      setTowerOpen(false);
    } catch {
      // toast shown in hook
    }
  };

  const allFloors = (project?.towers ?? []).flatMap((t) => t.floors);

  return (
    <AppShell>
      {isLoading || !project ? (
        <p className="text-sm text-slate-500">Loading project details...</p>
      ) : (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-blue-600">{project.code}</span>
                <Badge tone="blue">{project.status}</Badge>
              </div>
              <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
              <p className="text-sm text-slate-500">
                {project.location} • Client: {project.clientName} • Budget:{' '}
                {formatInr(project.budget)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {canManage && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                    Edit Project
                  </Button>
                  <Button size="sm" onClick={() => setTowerOpen(true)}>
                    + Add Tower
                  </Button>
                </>
              )}
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {project.towers.map((tower) => (
              <Card key={tower.id} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-slate-900">{tower.name}</h2>
                    <p className="font-mono text-xs text-slate-500">{tower.code}</p>
                  </div>
                  <Badge tone="emerald">{tower.overallProgress}% overall</Badge>
                </div>
                <div className="space-y-3">
                  {tower.floors.map((floor) => (
                    <div key={floor.id} className="rounded-lg border border-slate-200 p-3">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-800">{floor.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-blue-700">
                            {floor.progress}%
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedFloor(floor)}
                          >
                            Update
                          </Button>
                        </div>
                      </div>
                      <ProgressBar value={floor.progress} />
                      {floor.notes && (
                        <p className="mt-1.5 text-xs text-slate-500">Note: {floor.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          <Card className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Site Progress Photos (tus.io → MinIO → BullMQ)
            </h2>
            <TusPhotoUploader
              projectId={project.id}
              floors={allFloors}
              onUploaded={() => {
                refetch();
                refetchPhotos();
              }}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(photos ?? project.photos).map((photo) => (
                <div key={photo.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-900">{photo.fileName}</span>
                    <Badge
                      tone={
                        photo.status === UploadStatus.PROCESSED
                          ? 'emerald'
                          : photo.status === UploadStatus.FAILED
                            ? 'rose'
                            : 'amber'
                      }
                    >
                      {photo.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {photo.mimeType} • {(photo.sizeBytes / 1024).toFixed(1)} KB
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <DialogModal open={editOpen} title="Edit Project" onClose={() => setEditOpen(false)}>
            <ProjectForm
              key={project.id}
              defaultValues={project}
              disableCode
              submitLabel="Save Changes"
              isPending={updateProject.isPending}
              onSubmit={handleEditProject}
            />
          </DialogModal>

          <DialogModal open={towerOpen} title="Add Tower" onClose={() => setTowerOpen(false)}>
            <form onSubmit={towerForm.handleSubmit(handleCreateTower)} className="space-y-4">
              <div>
                <Label htmlFor="tw-code">Tower Code</Label>
                <Input id="tw-code" placeholder="NRQ-101-T2" {...towerForm.register('code')} />
              </div>
              <div>
                <Label htmlFor="tw-name">Tower Name</Label>
                <Input
                  id="tw-name"
                  placeholder="Tower 2 — East Wing"
                  {...towerForm.register('name')}
                />
              </div>
              <div>
                <Label htmlFor="tw-floors">Total Floors</Label>
                <Input
                  id="tw-floors"
                  type="number"
                  {...towerForm.register('totalFloors', { valueAsNumber: true })}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={createTower.isPending}>
                  {createTower.isPending ? 'Creating...' : 'Add Tower'}
                </Button>
              </div>
            </form>
          </DialogModal>

          <DialogModal
            open={Boolean(selectedFloor)}
            title={`Update ${selectedFloor?.name ?? ''}`}
            onClose={() => setSelectedFloor(null)}
          >
            {selectedFloor && (
              <FloorUpdateForm
                key={selectedFloor.id}
                floor={selectedFloor}
                isPending={updateFloor.isPending}
                onSave={async (data) => {
                  try {
                    await updateFloor.mutateAsync({ floorId: selectedFloor.id, data });
                    setSelectedFloor(null);
                  } catch {
                    // toast shown in hook
                  }
                }}
              />
            )}
          </DialogModal>
        </div>
      )}
    </AppShell>
  );
}
