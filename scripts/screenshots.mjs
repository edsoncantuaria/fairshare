/* global process, fetch */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'docs/screenshots');
const port = 4175;
const baseURL = `http://127.0.0.1:${port}`;

await fs.mkdir(outDir, { recursive: true });

const server = spawn(
  'python3',
  ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', 'dist'],
  {
    cwd: root,
    stdio: 'ignore',
  },
);
process.on('exit', () => server.kill());

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(baseURL);
      if (res.ok) return;
    } catch {
      /* wait */
    }
    await delay(200);
  }
  throw new Error('server did not start');
}
await waitForServer();

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
const page = await context.newPage();

async function snap(name) {
  await page.waitForTimeout(350);
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  process.stdout.write(`shot ${path.relative(root, file)}\n`);
}

async function goTab(name) {
  await page
    .getByRole('tab', { name: new RegExp(name, 'i') })
    .first()
    .click();
  await page.waitForTimeout(200);
}

try {
  // Home screenshots first (no data needed; avoids reload losing in-memory data)
  await page.goto(baseURL + '/');
  await page.waitForTimeout(900);
  await snap('en-light-home');
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('en-dark-home');
  await page.getByRole('button', { name: 'PT-BR Português (Brasil)', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('pt-BR-dark-home');
  await page.getByRole('button', { name: 'Claro', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('pt-BR-light-home');
  await page.getByRole('button', { name: 'ES Español', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('es-light-home');
  await page.getByRole('button', { name: 'Oscuro', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('es-dark-home');

  // Reset to EN light for the data creation flow
  await page.getByRole('button', { name: 'EN English', exact: true }).click();
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.waitForTimeout(200);

  // Create demo group
  await page.getByRole('button', { name: 'Create a group' }).click();
  await page.getByLabel('Group name').fill('Lisbon weekend');
  await page.getByRole('button', { name: 'EUR', exact: true }).click();
  await page.getByLabel('Member name 1').fill('Alice');
  await page.getByLabel('Member name 2').fill('Bob');
  await page.getByRole('button', { name: 'Add member' }).click();
  await page.getByLabel('Member name 3').fill('Cara');
  await page.getByRole('button', { name: 'Add member' }).click();
  await page.getByLabel('Member name 4').fill('Dan');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForURL(/\/group\//);
  await page.waitForTimeout(400);

  // Add USD rate
  await goTab('Settings');
  await page.getByLabel('Currency', { exact: true }).fill('USD');
  await page.getByLabel('1 USD = ? EUR').fill('0.9');
  await page.getByRole('button', { name: 'Save', exact: true }).last().click();
  await page.waitForTimeout(300);

  const add = async (desc, amount, currency, payer, category, split, values) => {
    await goTab('Add');
    await page.getByLabel('What was it for?').fill(desc);
    await page.getByRole('textbox', { name: 'Amount', exact: true }).fill(amount);
    await page.getByRole('button', { name: currency, exact: true }).click();
    await page.getByRole('button', { name: category, exact: true }).click();
    await page.getByRole('button', { name: payer, exact: true }).click();
    await page.getByRole('button', { name: split, exact: true }).click();
    if (values) {
      for (const [person, value] of Object.entries(values)) {
        const field =
          split === 'By parts'
            ? `${person} parts`
            : split === 'By amounts'
              ? `${person} amounts`
              : `${person} percentages`;
        await page.getByLabel(field).fill(value);
      }
    }
    await page.getByRole('button', { name: 'Save', exact: true }).first().click();
    await page.waitForTimeout(350);
  };

  await add('Dinner', '120.00', 'EUR', 'Alice', 'Food', 'Equal');
  await add('Taxi', '40.00', 'EUR', 'Bob', 'Transport', 'Equal');
  await add('Museum tickets', '60.00', 'USD', 'Cara', 'Entertainment', 'Equal');
  await add('Groceries', '90.00', 'EUR', 'Dan', 'Groceries', 'By parts', {
    Alice: '2',
    Bob: '1',
    Cara: '1',
    Dan: '2',
  });
  await add('Coffee', '20.00', 'EUR', 'Alice', 'Food', 'By amounts', {
    Alice: '5.00',
    Bob: '5.00',
    Cara: '5.00',
    Dan: '5.00',
  });
  await add('Boat tour', '100.00', 'EUR', 'Bob', 'Entertainment', 'By percentages', {
    Alice: '25',
    Bob: '25',
    Cara: '25',
    Dan: '25',
  });

  // EN light
  await goTab('Group');
  await snap('en-light-group');
  await goTab('Add');
  await page.getByLabel('What was it for?').fill('Pastel de nata');
  await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('12.00');
  await snap('en-light-add-expense');
  await goTab('Settle');
  await snap('en-light-settle');
  await goTab('Reports');
  await snap('en-light-reports');
  await goTab('Settings');
  await snap('en-light-settings');

  // EN dark
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('en-dark-settings');
  await goTab('Group');
  await snap('en-dark-group');
  await goTab('Add');
  await snap('en-dark-add-expense');
  await goTab('Settle');
  await snap('en-dark-settle');
  await goTab('Reports');
  await snap('en-dark-reports');

  // PT-BR dark
  await goTab('Settings');
  await page.getByRole('button', { name: 'Português (Brasil)', exact: true }).click();
  await page.waitForTimeout(300);
  await snap('pt-BR-dark-settings');
  await goTab('Grupo');
  await snap('pt-BR-dark-group');
  await goTab('Adicionar');
  await snap('pt-BR-dark-add-expense');
  await goTab('Acerto');
  await snap('pt-BR-dark-settle');
  await goTab('Relatórios');
  await snap('pt-BR-dark-reports');

  // PT-BR light
  await goTab('Ajustes');
  await page.getByRole('button', { name: 'Claro', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('pt-BR-light-settings');
  await goTab('Grupo');
  await snap('pt-BR-light-group');
  await goTab('Adicionar');
  await snap('pt-BR-light-add-expense');
  await goTab('Acerto');
  await snap('pt-BR-light-settle');
  await goTab('Relatórios');
  await snap('pt-BR-light-reports');

  // ES light
  await goTab('Ajustes');
  await page.getByRole('button', { name: 'Español', exact: true }).click();
  await page.waitForTimeout(300);
  await snap('es-light-settings');
  await goTab('Grupo');
  await snap('es-light-group');
  await goTab('Agregar');
  await snap('es-light-add-expense');
  await goTab('Saldar');
  await snap('es-light-settle');
  await goTab('Informes');
  await snap('es-light-reports');

  // ES dark
  await goTab('Ajustes');
  await page.getByRole('button', { name: 'Oscuro', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('es-dark-settings');
  await goTab('Grupo');
  await snap('es-dark-group');
  await goTab('Agregar');
  await snap('es-dark-add-expense');
  await goTab('Saldar');
  await snap('es-dark-settle');
  await goTab('Informes');
  await snap('es-dark-reports');

  process.stdout.write('screenshots done\n');
} finally {
  await context.close();
  await browser.close();
  server.kill();
}
