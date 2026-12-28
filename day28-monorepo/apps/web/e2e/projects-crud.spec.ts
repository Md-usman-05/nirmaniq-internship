import { expect, test } from '@playwright/test';
import { DashboardPage } from './pages/dashboard.page';
import { LoginPage } from './pages/login.page';

test.describe('@P0 Project CRUD Lifecycle', () => {
  const testCode = 'NRQ-901';
  const initialName = 'Lotus Tech Tower';
  const updatedName = 'Lotus Tech Tower Phase II';

  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    await loginPage.goto();
    await loginPage.login(process.env.E2E_ADMIN_EMAIL ?? '', process.env.E2E_ADMIN_PASSWORD ?? '');
    await dashboardPage.expectLoaded();
  });

  test('creates a project, edits it, and deletes it with confirmation', async ({
    page,
  }) => {
    const dashboardPage = new DashboardPage(page);

    // 1. CREATE: Navigate from Dashboard -> fill form -> submit -> verify in list
    await dashboardPage.goToNewProject();

    await page.getByPlaceholder('NRQ-104').fill(testCode);
    await page.getByPlaceholder('Horizon Tech Park').fill(initialName);
    await page
      .getByPlaceholder('Electronic City, Bangalore')
      .fill('Gachibowli, Hyderabad');
    await page.getByRole('combobox').selectOption('ACTIVE');
    await page.locator('input[type="number"]').fill('55000000');
    await page.getByRole('button', { name: 'Save Project' }).click();

    await expect(page).toHaveURL(/\/projects$/);
    await page
      .getByPlaceholder('Search code, name, or location...')
      .fill(testCode);
    await expect(page.getByRole('link', { name: testCode })).toBeVisible();
    await expect(page.getByText(initialName)).toBeVisible();

    // 2. EDIT: Open project detail -> update name & status -> save -> verify
    await page.getByRole('link', { name: testCode }).click();
    await expect(page).toHaveURL(/\/projects\/[0-9a-f-]+/);

    await page.getByLabel('Project Name').fill(updatedName);
    await page.getByLabel('Status').selectOption('COMPLETED');
    await page.getByRole('button', { name: 'Save Changes' }).click();

    await expect(
      page.getByRole('heading', { name: updatedName }),
    ).toBeVisible();

    // 3. DELETE: Trigger delete -> confirm in modal -> verify removed from list
    await page.getByRole('button', { name: 'Delete Project' }).click();

    const confirmDialog = page.getByRole('dialog', {
      name: 'Confirm Project Deletion',
    });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog
      .getByRole('button', { name: 'Confirm Delete' })
      .click();

    await expect(page).toHaveURL(/\/projects$/);
    await page
      .getByPlaceholder('Search code, name, or location...')
      .fill(testCode);
    await expect(page.getByRole('link', { name: testCode })).toHaveCount(0);
  });
});