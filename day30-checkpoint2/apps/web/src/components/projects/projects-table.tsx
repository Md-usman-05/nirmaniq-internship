'use client';

import { ProjectStatus, UserRole, type PaginationMeta, type ProjectItem } from '@cpt/types';
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table';
import Link from 'next/link';
import { Badge, Button, ProgressBar } from '@/components/ui/primitives';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatInr } from '@/lib/utils';
import type { TableDensity } from '@/store/ui.store';

const STATUS_TONE: Record<ProjectStatus, 'slate' | 'blue' | 'amber' | 'emerald'> = {
  [ProjectStatus.PLANNING]: 'slate',
  [ProjectStatus.ACTIVE]: 'blue',
  [ProjectStatus.ON_HOLD]: 'amber',
  [ProjectStatus.COMPLETED]: 'emerald',
};

export function ProjectsTable({
  data,
  meta,
  userRole,
  density,
  onPageChange,
  onDeleteRequest,
}: {
  data: ProjectItem[];
  meta: PaginationMeta;
  userRole: UserRole;
  density: TableDensity;
  onPageChange: (page: number) => void;
  onDeleteRequest: (project: ProjectItem) => void;
}) {
  const canManage = userRole === UserRole.ADMIN || userRole === UserRole.PM;

  const columns: ColumnDef<ProjectItem>[] = [
    {
      accessorKey: 'code',
      header: 'Code',
      cell: ({ row }) => (
        <Link
          href={`/projects/${row.original.id}`}
          className="font-mono font-semibold text-blue-600 hover:underline"
        >
          {row.original.code}
        </Link>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Project',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-900">{row.original.name}</p>
          <p className="text-xs text-slate-500">{row.original.clientName}</p>
        </div>
      ),
    },
    { accessorKey: 'location', header: 'Location' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge tone={STATUS_TONE[row.original.status]}>{row.original.status}</Badge>
      ),
    },
    {
      accessorKey: 'overallProgress',
      header: 'Progress',
      cell: ({ row }) => (
        <div className="w-28 space-y-1">
          <ProgressBar value={row.original.overallProgress} />
          <span className="text-xs font-medium text-slate-600">
            {row.original.overallProgress}% ({row.original.towerCount}T)
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'budget',
      header: 'Budget',
      cell: ({ row }) => <span className="font-mono">{formatInr(row.original.budget)}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Link
            href={`/projects/${row.original.id}`}
            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Open
          </Link>
          {canManage && (
            <Button variant="danger" size="sm" onClick={() => onDeleteRequest(row.original)}>
              Delete
            </Button>
          )}
        </div>
      ),
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const cellPad = density === 'compact' ? 'py-2 px-3' : 'p-4';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id}>
              {hg.headers.map((header) => (
                <TableHead key={header.id}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="py-10 text-center text-slate-500">
                No projects match your current filters.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className={cellPad}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm">
        <span className="text-slate-500">
          Page {meta.page} of {meta.totalPages} ({meta.total} projects)
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!meta.hasPrev}
            onClick={() => onPageChange(meta.page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!meta.hasNext}
            onClick={() => onPageChange(meta.page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
