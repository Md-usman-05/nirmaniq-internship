'use client';

import { ProjectStatus } from '@cpt/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input, Label } from '@/components/ui/primitives';
import { projectSchema, type ProjectFormValues } from '@/lib/schemas';

export function ProjectForm({
  defaultValues,
  submitLabel,
  isPending,
  disableCode = false,
  onSubmit,
}: {
  defaultValues?: Partial<ProjectFormValues>;
  submitLabel: string;
  isPending?: boolean;
  disableCode?: boolean;
  onSubmit: (values: ProjectFormValues) => Promise<void> | void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      code: defaultValues?.code ?? '',
      name: defaultValues?.name ?? '',
      location: defaultValues?.location ?? '',
      clientName: defaultValues?.clientName ?? '',
      status: defaultValues?.status ?? ProjectStatus.PLANNING,
      budget: defaultValues?.budget ?? 0,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="pf-code">Project Code</Label>
          <Input id="pf-code" disabled={disableCode} placeholder="NRQ-201" {...register('code')} />
          {errors.code && <p className="mt-1 text-xs text-rose-600">{errors.code.message}</p>}
        </div>
        <div>
          <Label htmlFor="pf-status">Status</Label>
          <select
            id="pf-status"
            {...register('status')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {Object.values(ProjectStatus).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <Label htmlFor="pf-name">Project Name</Label>
        <Input id="pf-name" placeholder="Apex Commercial Tower" {...register('name')} />
        {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="pf-location">Site Location</Label>
          <Input id="pf-location" placeholder="Whitefield, Bengaluru" {...register('location')} />
          {errors.location && (
            <p className="mt-1 text-xs text-rose-600">{errors.location.message}</p>
          )}
        </div>
        <div>
          <Label htmlFor="pf-client">Client Name</Label>
          <Input id="pf-client" placeholder="Prestige Group" {...register('clientName')} />
          {errors.clientName && (
            <p className="mt-1 text-xs text-rose-600">{errors.clientName.message}</p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="pf-budget">Budget (INR)</Label>
        <Input id="pf-budget" type="number" {...register('budget', { valueAsNumber: true })} />
        {errors.budget && <p className="mt-1 text-xs text-rose-600">{errors.budget.message}</p>}
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
