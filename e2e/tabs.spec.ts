import { test, expect } from '@playwright/test';

test.describe('tab bar', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('shows 5 distinct tab icons and correct tab semantics', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Create a group' }).click();
    await page.getByLabel('Group name').fill('Icon Test');
    await page.getByLabel('Member name 1').fill('A');
    await page.getByLabel('Member name 2').fill('B');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForURL(/\/group\//);

    // 5 tabs with role=tab and selected state
    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(5);

    // 5 distinct icon testIDs
    const ids = [
      'tab-icon-group',
      'tab-icon-add',
      'tab-icon-settle',
      'tab-icon-reports',
      'tab-icon-settings',
    ];
    for (const id of ids) {
      await expect(page.getByTestId(id).first()).toBeVisible();
    }

    // Verify they are distinct elements (different testIDs/structure)
    const found = await page.evaluate((wanted) => {
      return wanted.map((id) => {
        const els = Array.from(document.querySelectorAll(`[data-testid="${id}"]`));
        return { id, count: els.length, html: (els[0]?.outerHTML ?? '').slice(0, 120) };
      });
    }, ids);
    expect(found.every((f) => f.count >= 1)).toBe(true);
    const htmls = found.map((f) => f.html);
    expect(new Set(htmls).size).toBe(5);

    // selected state changes with navigation
    const groupTab = page.getByRole('tab', { name: /Group/i }).first();
    await expect(groupTab).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: /Add/i }).first().click();
    await expect(page.getByRole('tab', { name: /Add/i }).first()).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(groupTab).toHaveAttribute('aria-selected', 'false');

    // labels visible
    for (const label of ['Group', 'Add', 'Settle', 'Reports', 'Settings']) {
      await expect(page.getByRole('tab', { name: new RegExp(label, 'i') }).first()).toBeVisible();
    }
  });
});
