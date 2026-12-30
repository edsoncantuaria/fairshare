import { test, expect } from '@playwright/test';

test.describe('tab bar', () => {
  test.use({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });

  test('shows 5 distinct tab icons with central Burgundy + and accent indicator and correct tab semantics', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Create first trip' }).click();
    await page.getByLabel('Trip name').fill('Icon Test');
    await page.getByLabel('Person name 1').fill('A');
    await page.getByLabel('Person name 2').fill('B');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForURL(/\/group\//);

    // 5 tabs with role=tab
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(5);

    // 5 distinct icon testIDs in "A Rota" order (Trips, Settle, +, Summary, Settings)
    const ids = [
      'tab-icon-group',
      'tab-icon-settle',
      'tab-icon-add',
      'tab-icon-reports',
      'tab-icon-settings',
    ];
    for (const id of ids) {
      await expect(page.getByTestId(id).first()).toBeVisible();
    }
    await expect(page.getByTestId('tab-add-fab').first()).toBeVisible();

    await expect(page.getByTestId('tab-add-fab').first()).toHaveCSS(
      'background-color',
      'rgb(136, 33, 68)',
    );
    const indicator = page.locator('[data-testid="tab-indicator"]:visible').first();
    await expect(indicator).toHaveCSS('background-color', 'rgb(136, 33, 68)');
    await expect(indicator).toHaveCSS('height', '2px');

    const found = await page.evaluate((wanted) => {
      return wanted.map((id) => {
        const els = Array.from(document.querySelectorAll(`[data-testid="${id}"]`));
        return { id, count: els.length, html: (els[0]?.outerHTML ?? '').slice(0, 120) };
      });
    }, ids);
    expect(found.every((f) => f.count >= 1)).toBe(true);
    expect(new Set(found.map((f) => f.html)).size).toBe(5);

    // selected state changes with navigation
    const tripsTab = page.getByRole('tab', { name: /Trips/i }).first();
    await expect(tripsTab).toHaveAttribute('aria-selected', 'true');
    const addTab = page.getByRole('tab', { name: /New expense/i }).first();
    await addTab.click();
    await expect(addTab).toHaveAttribute('aria-selected', 'true');
    await expect(tripsTab).toHaveAttribute('aria-selected', 'false');

    for (const label of ['Trips', 'Settle', 'New expense', 'Summary', 'Settings']) {
      await expect(page.getByRole('tab', { name: new RegExp(label, 'i') }).first()).toBeVisible();
    }
  });
});
