import { expect, type Locator, type Page } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly headerUserBadge: Locator;
  readonly dashboardNavLink: Locator;
  readonly projectsNavLink: Locator;
  readonly newProjectLink: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Executive Dashboard' });
    this.headerUserBadge = page.locator('header').getByText(/Md\. Usman/);
    this.dashboardNavLink = page.getByRole('link', { name: 'Dashboard' });
    this.projectsNavLink = page.getByRole('link', { name: 'Projects' });
    this.newProjectLink = page.getByRole('link', { name: '+ New Project' });
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
  }

  async goto() {
    await this.page.goto('/dashboard');
  }

  async expectLoaded(expectedUserName = 'Md. Usman') {
    await expect(this.page).toHaveURL(/\/dashboard/);
    await expect(this.heading).toBeVisible();
    await expect(this.page.locator('header')).toContainText(expectedUserName);
  }

  async goToProjects() {
    await this.projectsNavLink.click();
    await expect(this.page).toHaveURL(/\/projects$/);
  }

  async goToNewProject() {
    await this.newProjectLink.click();
    await expect(this.page).toHaveURL(/\/projects\/new/);
  }

  async openRecentProject(code: string) {
    await this.page.getByRole('link', { name: new RegExp(`^${code}`) }).click();
    await expect(this.page).toHaveURL(/\/projects\/[0-9a-f-]+/);
  }

  async logout() {
    await this.logoutButton.click();
    await expect(this.page).toHaveURL(/\/login/);
  }
}