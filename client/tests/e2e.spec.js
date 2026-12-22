import { test, expect } from '@playwright/test';

test.describe('IronPulse Fitness E2E Browser Tests', () => {
  test('Public website navigation renders cleanly without errors', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('FORGE YOUR')).toBeVisible();
    await page.goto('/plans');
    await expect(page.getByRole('heading', { name: 'MEMBERSHIP PLANS' })).toBeVisible();
    await page.goto('/classes');
    await expect(page.getByRole('heading', { name: 'FITNESS CLASSES' })).toBeVisible();
    await page.goto('/contact');
    await expect(page.getByRole('heading', { name: 'CONTACT & GYM TOURS' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Admin portal login and all management tabs render', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Admin' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Admin Portal')).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: 'Members' }).click();
    await expect(page.getByPlaceholder('Search members by name, email, or ID...')).toBeVisible();
    await page.getByRole('button', { name: 'Edit' }).first().click();
    await page.getByPlaceholder('Fitness Goal').fill('Strength & Endurance');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Member updated successfully')).toBeVisible({ timeout: 5000 });

    await page.getByRole('button', { name: 'Staff & Trainers' }).click();
    await expect(page.getByRole('button', { name: 'Add Staff / Trainer' })).toBeVisible();

    await page.getByRole('button', { name: 'Financials' }).click();
    await expect(page.getByRole('button', { name: 'Export CSV Report' })).toBeVisible();

    await page.getByRole('button', { name: 'Equipment' }).click();
    await expect(page.getByRole('button', { name: 'Add Equipment' })).toBeVisible();

    await page.getByRole('button', { name: 'Audit Logs' }).click();
    await expect(page.getByText('Timestamp')).toBeVisible();
  });

  test('Receptionist portal login and tabs render', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Receptionist' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Receptionist Portal')).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: 'Record Payment' }).click();
    await expect(page.getByRole('button', { name: 'Record Payment' }).last()).toBeVisible();

    await page.getByRole('button', { name: 'Daily Attendance' }).click();
    await expect(page.getByText("Today's Attendance")).toBeVisible();
  });

  test('Trainer portal login and tabs render', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Trainer' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Trainer Portal')).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: 'Workout Plans' }).click();
    await expect(page.getByRole('button', { name: 'Create Plan' })).toBeVisible();

    await page.getByRole('button', { name: 'Messages' }).click();
    await expect(page.getByPlaceholder('Write a message...')).toBeVisible();
  });

  test('Member portal login, QR card, and interactive tabs', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Member' }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Member Portal')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Digital Membership Card')).toBeVisible();

    await page.getByRole('button', { name: 'Progress & Weight' }).click();
    await expect(page.getByPlaceholder('Weight (kg)')).toBeVisible();
    await page.getByPlaceholder('Weight (kg)').fill('74.5');
    await page.getByRole('button', { name: 'Log Weight' }).click();
    await expect(page.getByText('Weight logged')).toBeVisible({ timeout: 5000 });

    await page.getByRole('button', { name: 'Class Bookings' }).click();
    await expect(page.getByText('Available Fitness Classes')).toBeVisible();
  });

  test('Mobile (375x812) and Tablet (768x1024) responsiveness', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.getByLabel('Toggle navigation menu')).toBeVisible();

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await expect(page.getByText('FORGE YOUR')).toBeVisible();
  });
});
