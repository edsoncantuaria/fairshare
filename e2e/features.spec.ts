import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });

async function createGroup(page: Page, currency = 'BRL') {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create first trip' }).click();
  await page.getByLabel('Trip name').fill('Feature Trip');
  await page.getByRole('button', { name: currency, exact: true }).click();
  await page.getByLabel('Person name 1').fill('Alice');
  await page.getByLabel('Person name 2').fill('Bob');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForURL(/\/group\//);
}

async function openTab(page: Page, name: RegExp) {
  await page.getByRole('tab', { name }).first().click();
}

async function addDinner(page: Page) {
  await openTab(page, /New expense/i);
  await page.getByLabel('Description').fill('Dinner');
  await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('50.00');
  await page.getByRole('button', { name: '2. Split', exact: true }).click();
  await page.getByRole('button', { name: 'Save to route', exact: true }).click();
  await expect(page.getByText('Dinner').first()).toBeVisible();
}

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
}

test('wizard keeps the draft and adds a member without losing it', async ({ page }) => {
  await createGroup(page);
  await openTab(page, /New expense/i);
  await page.getByLabel('Description').fill('Boat');
  await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('90.00');
  await page.getByRole('button', { name: 'Continue to split' }).click();
  await page.getByRole('button', { name: '1. Details', exact: true }).click();
  await expect(page.getByLabel('Description')).toHaveValue('Boat');
  await page.getByRole('button', { name: '2. Split', exact: true }).click();

  await page.getByRole('button', { name: '+ Add member · Split between' }).click();
  // o HTML do Expo já traz overflow no CSS; o hook escreve no estilo inline
  await expect(page.locator('body')).toHaveAttribute('style', /overflow: hidden/);
  await page.getByLabel('Name', { exact: true }).fill('Cara');
  const pix = page.getByLabel('Pix key (optional)', { exact: true });
  await pix.fill('11987654321');
  await pix.blur();
  await expect(pix).toHaveValue('(11) 98765-4321');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Add', exact: true }).click();

  await expect(page.getByText('Member added')).toBeVisible();
  await expect(page.locator('body')).not.toHaveAttribute('style', /overflow: hidden/);
  await expect(page.getByRole('checkbox', { name: 'Cara', exact: true })).toBeChecked();
  await expect(page.getByText('R$ 30.00').first()).toBeVisible();
});

test('searches expenses by description and clears the search', async ({ page }) => {
  await createGroup(page);
  await addDinner(page);
  await page.getByLabel('Search expenses').fill('taxi');
  await expect(page.getByText('No stops match this filter')).toBeVisible();
  await page.getByRole('button', { name: 'Clear expense search' }).click();
  await expect(page.getByText('Dinner').first()).toBeVisible();
});

test('releases the receipt copy only after confirming the receiver', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await createGroup(page);
  await addDinner(page);
  await openTab(page, /Settle/i);
  await page.getByRole('button', { name: 'Verify & share Bob Alice' }).click();
  const receipt = page.getByTestId('receipt');
  await expect(receipt).toContainText('Feature Trip');
  await expect(receipt).toContainText(/PR-[0-9A-F]{4}-[0-9A-F]{4}/);
  const copy = page.getByRole('button', { name: 'Copy receipt' });
  await expect(copy).toBeDisabled();
  await page.getByLabel('Type the receiver name (Alice) to confirm.').fill('alice');
  await expect(copy).toBeEnabled();
  await expectAccessible(page);
  await copy.click();
  await expect(page.getByText('Receipt copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Payer: Bob');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: /Mark as paid/ }).click();
  await page.getByRole('button', { name: 'Confirm payment' }).click();
  await expect(page.getByTestId('settled-stamp').first()).toBeVisible();
});

test('previews a notebook before importing it from the home screen', async ({ page }) => {
  const stamp = '2026-01-01T00:00:00Z';
  const notebook = {
    schemaVersion: 1,
    exportedAt: stamp,
    group: {
      id: 'imported-1',
      name: 'Imported Trip',
      baseCurrency: 'EUR',
      members: [
        { id: 'a', name: 'Ana', color: '#882144' },
        { id: 'b', name: 'Bia', color: '#0369A1' },
      ],
      createdAt: stamp,
      updatedAt: stamp,
    },
    expenses: [],
    settlements: [],
    rates: [],
  };
  await page.goto('/');
  await page.getByRole('button', { name: 'Import notebook (JSON)' }).click();
  const confirm = page.getByRole('button', { name: 'Confirm & import' });
  await expect(confirm).toBeDisabled();
  await page
    .getByRole('textbox', { name: 'Import notebook (JSON)' })
    .fill(JSON.stringify(notebook));
  await expect(page.getByTestId('import-preview')).toContainText('Imported Trip');
  expect(page.url()).not.toContain('/group/');
  await confirm.click();
  await page.waitForURL(/\/group\/imported-1/);
});
