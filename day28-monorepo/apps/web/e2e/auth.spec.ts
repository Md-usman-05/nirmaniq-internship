import { expect, test } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';
import { LoginPage } from './pages/login.page';

test.describe('@P0 Authentication Flow', () => {
  test('redirects unauthenticated user from /dashboard to /login', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('logs in with valid credentials, redirects to dashboard, and shows user name in header', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    await loginPage.goto();
    await loginPage.login(process.env.E2E_ADMIN_EMAIL ?? '', process.env.E2E_ADMIN_PASSWORD ?? '');

    await dashboardPage.expectLoaded('Md. Usman');
    await expect(dashboardPage.headerUserBadge).toBeVisible();
  });
});