import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const el = document.documentElement;
    return el.scrollWidth - el.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}

async function createGroup(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create first trip' }).click();
  await page.getByLabel('Trip name').fill('Trip to Lisbon');
  await page.getByRole('button', { name: 'EUR', exact: true }).click();
  await page.getByLabel('Person name 1').fill('Alice');
  await page.getByLabel('Person name 2').fill('Bob');
  await page.getByRole('button', { name: 'Add person' }).click();
  await page.getByLabel('Person name 3').fill('Cara');
  await page.getByRole('button', { name: 'Add person' }).click();
  await page.getByLabel('Person name 4').fill('Dan');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForURL(/\/group\//);
  await expect(page.getByRole('button', { name: 'Add first stop' })).toBeVisible();
}

async function goTab(page: Page, name: string) {
  await page
    .getByRole('tab', { name: new RegExp(name, 'i') })
    .first()
    .click();
}

async function addExpense(
  page: Page,
  data: {
    description: string;
    amount: string;
    currency?: string;
    payer: string;
    category?: string;
    split: 'Equal' | 'Parts' | 'Amounts' | '%';
    participants?: string[];
    values?: Record<string, string>;
  },
) {
  await goTab(page, 'New expense');
  const form = page.getByTestId('add-expense-screen');
  await form.getByLabel('Description').fill(data.description);
  await form.getByRole('textbox', { name: 'Amount', exact: true }).fill(data.amount);
  if (data.currency) {
    await form.getByRole('button', { name: data.currency, exact: true }).click();
  }
  if (data.category) {
    await form.getByRole('button', { name: data.category, exact: true }).click();
  }
  await form.getByRole('button', { name: '2. Split', exact: true }).click();
  await form.getByRole('button', { name: data.payer, exact: true }).click();
  if (data.participants) {
    const all = ['Alice', 'Bob', 'Cara', 'Dan'];
    for (const name of all) {
      const shouldBeOn = data.participants.includes(name);
      const cb = form.getByRole('checkbox', { name, exact: true });
      const checked = await cb.getAttribute('aria-checked');
      const isOn = checked === 'true';
      if (shouldBeOn !== isOn) await cb.click();
    }
  }
  await form.getByRole('button', { name: data.split, exact: true }).click();
  if (data.values) {
    for (const [person, value] of Object.entries(data.values)) {
      const label =
        data.split === 'Parts'
          ? `${person} parts`
          : data.split === 'Amounts'
            ? `${person} amounts`
            : `${person} percentages`;
      await form.getByLabel(label).fill(value);
    }
  }
  await form.getByRole('button', { name: 'Save to route', exact: true }).click();
  await expect(page.getByText(data.description).first()).toBeVisible();
}

test.describe('Pario full flow', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('complete trip flow: expenses, balances, settlement, export/import, i18n, theme', async ({
    page,
  }) => {
    await createGroup(page);

    await addExpense(page, {
      description: 'Dinner',
      amount: '120.00',
      currency: 'EUR',
      payer: 'Alice',
      category: 'Food',
      split: 'Equal',
    });
    await addExpense(page, {
      description: 'Taxi',
      amount: '40.00',
      currency: 'EUR',
      payer: 'Bob',
      category: 'Transport',
      split: 'Equal',
    });

    await goTab(page, 'Settings');
    await page.getByRole('tab', { name: 'Members & Rates' }).click();
    await page.getByLabel('Currency', { exact: true }).fill('USD');
    await page.getByLabel('1 USD = ? EUR').fill('0.9');
    await page.getByRole('button', { name: 'Save', exact: true }).first().click();
    await expect(page.getByText('1 USD = 0.9 EUR')).toBeVisible();

    await addExpense(page, {
      description: 'Museum',
      amount: '60.00',
      currency: 'USD',
      payer: 'Cara',
      category: 'Activities',
      split: 'Equal',
    });
    await addExpense(page, {
      description: 'Groceries',
      amount: '90.00',
      currency: 'EUR',
      payer: 'Dan',
      category: 'Groceries',
      split: 'Parts',
      values: { Alice: '2', Bob: '1', Cara: '1', Dan: '2' },
    });
    await addExpense(page, {
      description: 'Coffee',
      amount: '20.00',
      currency: 'EUR',
      payer: 'Alice',
      category: 'Food',
      split: 'Amounts',
      values: { Alice: '5', Bob: '5', Cara: '5', Dan: '5' },
    });
    await addExpense(page, {
      description: 'Boat',
      amount: '100.00',
      currency: 'EUR',
      payer: 'Bob',
      category: 'Activities',
      split: '%',
      values: { Alice: '25', Bob: '25', Cara: '25', Dan: '25' },
    });

    // Balances (computed in domain, verified in All balances view)
    await goTab(page, 'Trips');
    await expect(page.getByText(/Group total:\s*€\s*424\.00/)).toBeVisible();
    await page.getByRole('button', { name: 'All balances', exact: true }).click();
    await expect(page.getByText(/€\s*26\.50/).last()).toBeVisible();
    await expect(page.getByText(/€\s*41\.50/).last()).toBeVisible();
    await expect(page.getByText(/-€\s*44\.50/).last()).toBeVisible();
    await expect(page.getByText(/-€\s*23\.50/).last()).toBeVisible();

    // Settlement suggestions: Cara->Bob 41.50, Cara->Alice 3.00, Dan->Alice 23.50
    await goTab(page, 'Settle');
    await expect(page.getByText('Suggested transfers')).toBeVisible();
    await expect(page.getByText(/€\s*41\.50/).first()).toBeVisible();
    await expect(page.getByText(/€\s*3\.00/).first()).toBeVisible();
    await expect(page.getByText(/€\s*23\.50/).first()).toBeVisible();

    // Mark one as paid via payment modal
    await page.getByRole('button', { name: /Mark as paid Cara Bob/i }).click();
    await expect(page.getByText('Record payment')).toBeVisible();
    await page.getByRole('button', { name: 'Confirm payment', exact: true }).click();
    await expect(page.getByText('Recorded payments')).toBeVisible();
    await expect(page.getByText(/Cara/).first()).toBeVisible();

    // Export JSON
    await goTab(page, 'Settings');
    await page.getByRole('tab', { name: 'Backup' }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export notebook (JSON)' }).click(),
    ]);
    const suggested = download.suggestedFilename();
    expect(suggested).toContain('pario');
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();

    // Import JSON back (merge should skip duplicates)
    const fs = await import('node:fs/promises');
    const json = await fs.readFile(downloadPath!, 'utf8');
    await page.getByRole('button', { name: 'Import notebook (JSON)' }).click();
    await page.getByRole('textbox', { name: 'Import notebook (JSON)' }).fill(json);
    await expect(page.getByTestId('import-preview')).toContainText(/PR-[0-9A-F]{4}-[0-9A-F]{4}/);
    await page.getByRole('button', { name: 'Confirm & import', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Import notebook (JSON)' })).not.toBeVisible();
    await expect(page.getByText('Notebook imported')).toBeVisible();

    // Language switch
    await page.getByRole('tab', { name: 'General', exact: true }).click();
    await page.getByRole('button', { name: 'Português (Brasil)' }).click();
    await expect(page.getByText('Ajustes').first()).toBeVisible();
    await page.getByRole('button', { name: 'Español' }).click();
    await expect(page.getByText('Ajustes').first()).toBeVisible();
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.getByText('Settings').first()).toBeVisible();

    // Theme toggle (dark then light)
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(page.getByText('Settings').first()).toBeVisible();
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(page.getByText('Settings').first()).toBeVisible();

    // Axe (color-contrast active)
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);

    await expectNoOverflow(page);
  });

  test('delete expense asks for confirmation', async ({ page }) => {
    await createGroup(page);
    await addExpense(page, {
      description: 'Snacks',
      amount: '10.00',
      currency: 'EUR',
      payer: 'Alice',
      category: 'Food',
      split: 'Equal',
    });
    await goTab(page, 'Trips');
    await page.getByRole('button', { name: 'Delete Snacks', exact: true }).click();
    await expect(page.getByText('Delete expense')).toBeVisible();
    await expect(
      page.getByText(
        'This will remove the expense and recalculate balances. This cannot be undone.',
      ),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.getByText('Snacks').first()).toBeVisible();
    await page.getByRole('button', { name: 'Delete Snacks', exact: true }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(
      page.getByText(
        'This will remove the expense and recalculate balances. This cannot be undone.',
      ),
    ).not.toBeVisible();
    await expect(page.getByRole('button', { name: 'Add first stop' })).toBeVisible();
  });
});
