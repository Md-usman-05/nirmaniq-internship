import { expect, test } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';
import { LoginPage } from './pages/login.page';

test.describe('@P0 Tower Progress Update', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    await loginPage.goto();
    await loginPage.login(process.env.E2E_ADMIN_EMAIL ?? '', process.env.E2E_ADMIN_PASSWORD ?? '');
    await dashboardPage.expectLoaded();
  });

  test('navigates to tower, updates floor progress, and verifies chart updates', async ({
    page,
  }) => {
    const dashboardPage = new DashboardPage(page);

    // 1. Navigate from Dashboard -> Project Detail -> Tower Progress
    await dashboardPage.openRecentProject('NRQ-101');
    await page.getByRole('link', { name: 'Tower Progress' }).click();
    await expect(page).toHaveURL(/\/projects\/[0-9a-f-]+\/towers/);

    const chart = page.getByTestId('tower-progress-chart');
    const overallProgress = page.getByTestId('overall-tower-progress');
    const floor3Bar = page.getByTestId('chart-bar-floor-3');
    const floor3Percent = page.getByTestId('floor-percent-3');

    await expect(chart).toBeVisible();
    await expect(overallProgress).toHaveText('54%');
    await expect(floor3Bar).toHaveAttribute('aria-valuenow', '40');

    // 2. Select Floor 3 and update progress from 40% -> 100%
    await page.getByLabel('Floor', { exact: true }).selectOption('3');
    await page.getByLabel('Completion (%)').fill('100');
    await page.getByRole('button', { name: 'Update Floor Progress' }).click();

    // 3. Verify chart bar attributes, percentage label, and overall tower progress update
    await expect(floor3Bar).toHaveAttribute('aria-valuenow', '100');
    await expect(floor3Percent).toHaveText('100%');
    await expect(overallProgress).toHaveText('69%');
  });
});