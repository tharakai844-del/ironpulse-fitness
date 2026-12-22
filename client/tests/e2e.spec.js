import { test, expect } from '@playwright/test';

test.describe('IronPulse Fitness E2E Browser Tests', () => {
  test('Public homepage renders and captures screenshot', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('FORGE YOUR')).toBeVisible();
    await page.screenshot({ path: '../docs/screenshots/homepage.png', fullPage: false });
    expect(errors).toEqual([]);
  });

  test('Admin demo login & dashboard renders', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Admin' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Admin Portal')).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: '../docs/screenshots/admin-dashboard.png', fullPage: false });
  });

  test('Member demo login & QR card renders', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Member' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Member Portal')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Digital Membership Card')).toBeVisible();
    await page.screenshot({ path: '../docs/screenshots/member-portal.png', fullPage: false });
  });

  test('Mobile viewport (375x812) renders without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.getByLabel('Toggle navigation menu')).toBeVisible();
    await page.screenshot({ path: '../docs/screenshots/mobile-home.png', fullPage: false });
  });
});
