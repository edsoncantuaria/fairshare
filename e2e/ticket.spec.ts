import { test, expect } from '@playwright/test';

test.describe('ticket component usage', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('recent expenses and suggested transfers use Ticket; dark notches match paper', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Create a group' }).click();
    await page.getByLabel('Group name').fill('Ticket Test');
    await page.getByRole('button', { name: 'EUR' }).click();
    await page.getByLabel('Member name 1').fill('Alice');
    await page.getByLabel('Member name 2').fill('Bob');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForURL(/\/group\//);

    // Add an expense so recent expenses list renders tickets
    await page.getByRole('tab', { name: /Add/i }).first().click();
    await page.getByLabel('What was it for?').fill('Dinner');
    await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('50.00');
    await page.getByRole('button', { name: 'Alice', exact: true }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).first().click();
    await expect(page.getByText('Dinner').first()).toBeVisible();

    // Recent expense is rendered as a Ticket (has testID expense-*)
    await page.getByRole('tab', { name: /Group/i }).first().click();
    const expenseTicket = page.locator('[data-testid^="expense-"]').first();
    await expect(expenseTicket).toBeVisible();

    // Ticket with stub has perforation/notches
    await expect(page.getByTestId('ticket-notch-left').first()).toBeVisible();
    await expect(page.getByTestId('ticket-notch-right').first()).toBeVisible();
    await expect(page.getByTestId('ticket-dash').first()).toBeAttached();

    // Suggested transfers are also Tickets
    await page
      .getByRole('tab', { name: /Settle/i })
      .first()
      .click();
    await expect(page.getByTestId('suggested-transfer-0')).toBeVisible();

    // Dark mode: notches background must match dark paper color (#17140F => rgb(23, 20, 15))
    await page
      .getByRole('tab', { name: /Settings/i })
      .first()
      .click();
    await page.getByRole('button', { name: 'Dark' }).click();

    await page.getByRole('tab', { name: /Group/i }).first().click();
    const notch = page.getByTestId('ticket-notch-left').first();
    await expect(notch).toBeVisible();
    const bg = await notch.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    // #17140F
    expect(bg.replace(/\s/g, '')).toMatch(/rgb\(23,20,15\)/);
  });
});
