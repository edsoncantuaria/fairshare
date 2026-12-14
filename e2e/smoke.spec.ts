import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('home loads and shows language selector', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Fairshare')).toBeVisible();
  await expect(page.getByRole('button', { name: 'EN English' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'PT-BR Português (Brasil)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'ES Español' })).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
});

test('can create a trip and view empty route', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create first trip' }).click();
  await page.getByLabel('Trip name').fill('Trip to Lisbon');
  await page.getByLabel('Person name 1').fill('Alice');
  await page.getByLabel('Person name 2').fill('Bob');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Add first stop' })).toBeVisible();
});
