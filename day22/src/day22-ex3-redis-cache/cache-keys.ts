export const DASHBOARD_TTL_MS = 5 * 60 * 1000; // 5 minutes in milliseconds

export const CacheKeys = {
  dashboardStats: (tenantId: string) => `dashboard:stats:${tenantId}`,
  projectOverview: (tenantId: string) => `projects:overview:${tenantId}`,
  projectDetail: (projectId: string) => `project:detail:${projectId}`,
  peProjects: (peId: string) => `pe:projects:${peId}`,
};