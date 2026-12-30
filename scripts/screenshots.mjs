/* global process, fetch, document, window */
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
  await page.evaluate(() => {
    const scrollers = Array.from(document.querySelectorAll('div, main, section')).filter((el) => {
      const s = window.getComputedStyle(el);
      return (s.overflowY === 'auto' || s.overflowY === 'scroll') && el.scrollTop > 0;
    });
    for (const el of scrollers) el.scrollTop = 0;
    window.scrollTo(0, 0);
  });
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
  await page.waitForTimeout(250);
}

try {
  // Home onboarding screenshots first (no data needed)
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

  // Create demo trip (BRL so Pix copia e cola also appears on Settle)
  await page.getByRole('button', { name: 'Create first trip' }).click();
  await page.getByLabel('Trip name').fill('Lençóis Maranhenses');
  await page.getByRole('button', { name: 'BRL', exact: true }).click();
  await page.getByLabel('Start').fill('2026-12-12');
  await page.getByLabel('End').fill('2026-12-18');
  await page.getByLabel('Person name 1').fill('Alex');
  await page.getByLabel('Person name 2').fill('Ana');
  await page.getByRole('button', { name: 'Add person' }).click();
  await page.getByLabel('Person name 3').fill('Bruno');
  await page.getByRole('button', { name: 'Add person' }).click();
  await page.getByLabel('Person name 4').fill('Carla');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForURL(/\/group\//);
  await page.waitForTimeout(400);

  // Add USD rate and Pix key for Eu in Settings
  await goTab('Settings');
  await page.getByRole('tab', { name: 'Members & Rates' }).click();
  await page.getByLabel('Currency', { exact: true }).fill('USD');
  await page.getByLabel('1 USD = ? BRL').fill('5.4');
  await page.getByRole('button', { name: 'Save', exact: true }).first().click();
  await page.waitForTimeout(250);

  await page.getByLabel('Pix key (optional) Alex').fill('demo@example.com');
  await page.getByRole('button', { name: 'Save key Alex' }).click();
  await page.waitForTimeout(250);
  await page.getByRole('tab', { name: 'General', exact: true }).click();

  const add = async (desc, amount, currency, payer, category, split, values) => {
    await goTab('New expense');
    const form = page.getByTestId('add-expense-screen');
    await form.getByLabel('Description').fill(desc);
    await form.getByRole('textbox', { name: 'Amount', exact: true }).fill(amount);
    await form.getByRole('button', { name: currency, exact: true }).click();
    await form.getByRole('button', { name: category, exact: true }).click();
    await form.getByRole('button', { name: '2. Split', exact: true }).click();
    await form.getByRole('button', { name: payer, exact: true }).click();
    await form.getByRole('button', { name: split, exact: true }).click();
    if (values) {
      for (const [person, value] of Object.entries(values)) {
        const field =
          split === 'Parts'
            ? `${person} parts`
            : split === 'Amounts'
              ? `${person} amounts`
              : `${person} percentages`;
        await form.getByLabel(field).fill(value);
      }
    }
    await form.getByRole('button', { name: 'Save to route', exact: true }).click();
    // espera o toast sair para não aparecer nas capturas
    await page.waitForTimeout(3500);
  };

  await add('Pousada · 3 nights', '1200.00', 'BRL', 'Alex', 'Lodging', 'Equal');
  await add('Airport taxi', '200.00', 'BRL', 'Alex', 'Transport', 'Equal');
  await add('Dinner downtown', '320.00', 'BRL', 'Ana', 'Food', 'Equal');
  await add('Boat tour', '480.00', 'BRL', 'Bruno', 'Activities', 'Equal');
  await add('Groceries', '156.00', 'BRL', 'Carla', 'Groceries', 'Equal');
  await add('Ice cream', '40.00', 'USD', 'Bruno', 'Other', 'Equal');

  // EN light
  await goTab('Trips');
  await snap('en-light-group');
  await goTab('New expense');
  await page.getByLabel('Description').fill('Beach lunch');
  await page.getByRole('textbox', { name: 'Amount', exact: true }).fill('240.00');
  await snap('en-light-add-expense');
  await goTab('Settle');
  await snap('en-light-settle');
  await goTab('Summary');
  await snap('en-light-reports');
  await goTab('Settings');
  await snap('en-light-settings');

  // EN dark
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('en-dark-settings');
  await goTab('Trips');
  await snap('en-dark-group');
  await goTab('New expense');
  await snap('en-dark-add-expense');
  await goTab('Settle');
  await snap('en-dark-settle');
  await goTab('Summary');
  await snap('en-dark-reports');

  // PT-BR dark
  await goTab('Settings');
  await page.getByRole('button', { name: 'Português (Brasil)', exact: true }).click();
  await page.waitForTimeout(300);
  await snap('pt-BR-dark-settings');
  await goTab('Viagens');
  await snap('pt-BR-dark-group');
  await goTab('Nova despesa');
  await snap('pt-BR-dark-add-expense');
  await goTab('Acerto');
  await snap('pt-BR-dark-settle');
  await goTab('Resumo');
  await snap('pt-BR-dark-reports');

  // PT-BR light
  await goTab('Ajustes');
  await page.getByRole('button', { name: 'Claro', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('pt-BR-light-settings');
  await goTab('Viagens');
  await snap('pt-BR-light-group');
  await goTab('Nova despesa');
  await snap('pt-BR-light-add-expense');
  await goTab('Acerto');
  await snap('pt-BR-light-settle');
  await goTab('Resumo');
  await snap('pt-BR-light-reports');

  // ES light
  await goTab('Ajustes');
  await page.getByRole('button', { name: 'Español', exact: true }).click();
  await page.waitForTimeout(300);
  await snap('es-light-settings');
  await goTab('Viajes');
  await snap('es-light-group');
  await goTab('Nuevo gasto');
  await snap('es-light-add-expense');
  await goTab('Saldar');
  await snap('es-light-settle');
  await goTab('Resumen');
  await snap('es-light-reports');

  // ES dark
  await goTab('Ajustes');
  await page.getByRole('button', { name: 'Oscuro', exact: true }).click();
  await page.waitForTimeout(200);
  await snap('es-dark-settings');
  await goTab('Viajes');
  await snap('es-dark-group');
  await goTab('Nuevo gasto');
  await snap('es-dark-add-expense');
  await goTab('Saldar');
  await snap('es-dark-settle');
  await goTab('Resumen');
  await snap('es-dark-reports');

  // Copy hero from pt-BR-light-group and en-light-group for README/OG
  await fs.copyFile(path.join(outDir, 'pt-BR-light-group.png'), path.join(outDir, 'hero.png'));
  // imagens servidas pela landing
  for (const [from, to] of [
    ['en-light-group', 'en-light-group'],
    ['en-light-add-expense', 'en-light-add'],
    ['en-dark-settle', 'en-dark-settle'],
    ['hero', 'hero'],
  ]) {
    await fs.copyFile(path.join(outDir, `${from}.png`), path.join(root, 'site', `${to}.png`));
  }
  process.stdout.write('screenshots done\n');
} finally {
  await context.close();
  await browser.close();
  server.kill();
}
