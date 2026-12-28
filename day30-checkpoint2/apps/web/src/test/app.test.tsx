import '@testing-library/jest-dom/vitest';
import { ProjectStatus, UserRole, type DashboardStats, type ProjectItem } from '@cpt/types';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DashboardCharts } from '@/components/dashboard/dashboard-charts';
import { ProjectForm } from '@/components/projects/project-form';
import { ProjectsTable } from '@/components/projects/projects-table';
import { floorProgressSchema, loginSchema, projectSchema } from '@/lib/schemas';
import { useAuthStore } from '@/store/auth.store';
import { useUiStore } from '@/store/ui.store';

vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div style={{ width: 600, height: 300 }}>{children}</div>
    ),
  };
});

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

describe('Zod Schemas & Zustand Stores', () => {
  it('validates login, project, and floor progress schemas', () => {
    expect(loginSchema.safeParse({ email: 'bad', password: '123' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'pm@nirmaniq.com', password: 'Manager@123' }).success).toBe(
      true,
    );
    expect(floorProgressSchema.safeParse({ progress: 150 }).success).toBe(false);
    expect(
      projectSchema.safeParse({
        code: 'NRQ-301',
        name: 'Nova Tower',
        location: 'Bengaluru',
        clientName: 'Client',
        status: ProjectStatus.ACTIVE,
        budget: 1000000,
      }).success,
    ).toBe(true);
  });

  it('toggles UI density/sidebar and updates auth session cleanly', () => {
    const ui = useUiStore.getState();
    ui.setTableDensity('compact');
    ui.toggleSidebar();
    expect(useUiStore.getState().tableDensity).toBe('compact');
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);

    useAuthStore.getState().setSession({
      user: { id: 'u1', name: 'Priya', email: 'pm@nirmaniq.com', role: UserRole.PM },
      accessToken: 'acc',
      refreshToken: 'ref',
    });
    expect(useAuthStore.getState().user?.role).toBe(UserRole.PM);
    useAuthStore.getState().logout();
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});

describe('ProjectForm, ProjectsTable RBAC & DashboardCharts', () => {
  it('shows inline Zod errors on empty submit and submits valid data', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ProjectForm submitLabel="Create Project" onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Create Project' }));
    expect(await screen.findByText(/Project code is required/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Project Code'), 'NRQ-500');
    await user.type(screen.getByLabelText('Project Name'), 'Horizon Park');
    await user.type(screen.getByLabelText('Site Location'), 'Whitefield');
    await user.type(screen.getByLabelText('Client Name'), 'Prestige');
    await user.clear(screen.getByLabelText('Budget (INR)'));
    await user.type(screen.getByLabelText('Budget (INR)'), '5000000');
    await user.click(screen.getByRole('button', { name: 'Create Project' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it('shows Delete button for PM and hides it for Site Engineer (SE)', () => {
    const sample: ProjectItem = {
      id: 'p-1',
      code: 'NRQ-101',
      name: 'Skyline Tower A',
      location: 'Bengaluru',
      clientName: 'Prestige',
      status: ProjectStatus.ACTIVE,
      budget: 55000000,
      overallProgress: 66,
      towerCount: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const meta = { total: 1, page: 1, limit: 5, totalPages: 1, hasNext: false, hasPrev: false };

    const { rerender } = render(
      <ProjectsTable
        data={[sample]}
        meta={meta}
        userRole={UserRole.PM}
        density="comfortable"
        onPageChange={vi.fn()}
        onDeleteRequest={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();

    rerender(
      <ProjectsTable
        data={[sample]}
        meta={meta}
        userRole={UserRole.SE}
        density="compact"
        onPageChange={vi.fn()}
        onDeleteRequest={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('renders Recharts dashboard charts without errors', () => {
    const stats: DashboardStats = {
      totalProjects: 2,
      activeProjects: 1,
      planningProjects: 1,
      onHoldProjects: 0,
      completedProjects: 0,
      totalTowers: 2,
      totalBudget: 97000000,
      averageProgress: 52,
      totalPhotos: 3,
      processedPhotos: 3,
      statusBreakdown: [
        { status: ProjectStatus.PLANNING, count: 1 },
        { status: ProjectStatus.ACTIVE, count: 1 },
      ],
      projectProgress: [
        { code: 'NRQ-101', name: 'Skyline', progress: 66, status: ProjectStatus.ACTIVE },
      ],
    };

    render(<DashboardCharts stats={stats} />);
    expect(screen.getByText('Overall Completion (%) by Project')).toBeInTheDocument();
    expect(screen.getByText('Projects by Status')).toBeInTheDocument();
  });
});
