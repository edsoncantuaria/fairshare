import { test, expect } from '@playwright/test';

test.describe('route stop card & night mode', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('expenses render as route stops with colored pins and adapt to night mode', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Create first trip' }).click();
    await page.getByLabel('Trip name').fill('Route Test');
    await page.getByRole('button', { name: 'EUR', exact: true }).click();
    await page.getByLabel('Person name 1').fill('Alice');
    await page.getByLabel('Person name 2').fill('Bob');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForURL(/\/group\//);

    // Add an expense via numeric keypad + description
    await page
      .getByRole('tab', { name: /New expense/i })
      .first()
      .click();
    await page.getByLabel('Description').fill('Dinner');
    await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('50.00');
    await page.getByRole('button', { name: '2. Split', exact: true }).click();
    await page.getByRole('button', { name: 'Alice', exact: true }).click();
    await page.getByRole('button', { name: 'Save to route', exact: true }).click();
    await expect(page.getByText('Dinner').first()).toBeVisible();

    // Expense renders as a route stop with pin
    await page.getByRole('tab', { name: /Trips/i }).first().click();
    await expect(page.locator('[data-testid^="expense-"]').first()).toBeVisible();
    await expect(page.getByTestId('route-stop-pin').first()).toBeVisible();

    // Suggested transfers visible on Settle
    await page
      .getByRole('tab', { name: /Settle/i })
      .first()
      .click();
    await expect(page.getByTestId('suggested-transfer-0')).toBeVisible();

    // Night mode: pin inner fill matches dark surface (#1D1A17 => rgb(29,26,23))
    await page
      .getByRole('tab', { name: /Settings/i })
      .first()
      .click();
    await page.getByRole('button', { name: 'Dark', exact: true }).click();

    await page.getByRole('tab', { name: /Trips/i }).first().click();
    const pin = page.getByTestId('route-stop-pin').first();
    await expect(pin).toBeVisible();
    const bg = await pin.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    expect(bg.replace(/\s/g, '')).toMatch(/rgb\(29,26,23\)/);
  });
});
