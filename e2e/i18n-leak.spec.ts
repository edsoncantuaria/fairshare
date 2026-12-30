import { test, expect, type Page } from '@playwright/test';
import en from '../src/i18n/locales/en.json';
import ptBR from '../src/i18n/locales/pt-BR.json';
import es from '../src/i18n/locales/es.json';

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
function flatten(obj: Json, prefix = ''): Array<{ key: string; value: string }> {
  if (obj === null || obj === undefined) return [];
  if (typeof obj === 'string') return [{ key: prefix, value: obj }];
  if (typeof obj === 'number' || typeof obj === 'boolean')
    return [{ key: prefix, value: String(obj) }];
  if (Array.isArray(obj)) return obj.flatMap((v, i) => flatten(v, `${prefix}[${i}]`));
  return Object.entries(obj).flatMap(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k));
}

const allKeys = Array.from(
  new Set([
    ...flatten(en).map((e) => e.key),
    ...flatten(ptBR).map((e) => e.key),
    ...flatten(es).map((e) => e.key),
  ]),
);

async function collectVisibleText(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const t = (node.textContent || '').trim();
      if (!t) continue;
      const el = node.parentElement as HTMLElement | null;
      if (!el) continue;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      out.push(t);
    }
    return out;
  });
}

function assertNoLeaks(texts: string[], context: string) {
  for (const text of texts) {
    for (const key of allKeys) {
      if (text === key) {
        throw new Error(`[${context}] raw i18n key leaked as visible text: "${text}"`);
      }
    }
    if (/_(one|other|zero|few|many|two)\b/.test(text) && /\{\{/.test(text) === false) {
      throw new Error(`[${context}] unresolved pluralization suffix in visible text: "${text}"`);
    }
    if (/^\d+ (add|exp|itm|cnt)\b/.test(text)) {
      throw new Error(`[${context}] truncated count label leaked: "${text}"`);
    }
    if (/^[a-z][a-zA-Z0-9]*\.[a-zA-Z][a-zA-Z0-9.]*$/.test(text)) {
      throw new Error(`[${context}] raw key-like token leaked: "${text}"`);
    }
  }
}

async function createGroupWithExpense(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create first trip' }).click();
  await page.getByLabel('Trip name').fill('Trip to Lisbon');
  await page.getByRole('button', { name: 'EUR', exact: true }).click();
  await page.getByLabel('Person name 1').fill('Alice');
  await page.getByLabel('Person name 2').fill('Bob');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForURL(/\/group\//);
  await page
    .getByRole('tab', { name: /New expense/i })
    .first()
    .click();
  await page.getByLabel('Description').fill('Dinner');
  await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('120.00');
  await page.getByRole('button', { name: '2. Split', exact: true }).click();
  await page.getByRole('button', { name: 'Alice', exact: true }).click();
  await page.getByRole('button', { name: 'Save to route', exact: true }).click();
  await expect(page.getByText('Dinner').first()).toBeVisible();
}

test('no raw i18n keys or unresolved pluralization leak on any main screen', async ({ page }) => {
  await createGroupWithExpense(page);

  const screens = [
    {
      name: 'route',
      action: async () => {
        await page.getByRole('tab', { name: /Trips/i }).first().click();
        await expect(
          page.getByTestId('screen-content-start').filter({ hasText: 'Trip to Lisbon' }),
        ).toBeVisible();
      },
    },
    {
      name: 'add',
      action: async () => {
        await page
          .getByRole('tab', { name: /New expense/i })
          .first()
          .click();
        await expect(
          page.getByTestId('screen-content-start').filter({ hasText: 'New expense' }),
        ).toBeVisible();
      },
    },
    {
      name: 'settle',
      action: async () => {
        await page
          .getByRole('tab', { name: /Settle/i })
          .first()
          .click();
        await expect(
          page.getByTestId('screen-content-start').filter({ hasText: 'Who owes whom' }),
        ).toBeVisible();
      },
    },
    {
      name: 'reports',
      action: async () => {
        await page
          .getByRole('tab', { name: /Summary/i })
          .first()
          .click();
        await expect(
          page.getByTestId('screen-content-start').filter({ hasText: 'Trip summary' }),
        ).toBeVisible();
      },
    },
    {
      name: 'settings',
      action: async () => {
        await page
          .getByRole('tab', { name: /Settings/i })
          .first()
          .click();
        await expect(
          page.getByTestId('screen-content-start').filter({ hasText: 'Settings' }),
        ).toBeVisible();
      },
    },
  ];

  for (const screen of screens) {
    await screen.action();
    const texts = await collectVisibleText(page);
    assertNoLeaks(texts, screen.name);
  }

  await page.getByRole('tab', { name: /Trips/i }).first().click();
  await expect(page.getByText(/1 stop/i)).toBeVisible();
  await expect(page.getByText(/add ·/i)).toHaveCount(0);
});
