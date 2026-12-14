/* global process */
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const brand = path.join(root, 'assets/brand');
const out = path.join(root, 'assets');

const lightSvg = await fs.readFile(path.join(brand, 'logo.svg'), 'utf8');

function page(svg, size, bg) {
  return `<!doctype html><html><head><meta charset="utf-8">
  <style>html,body{margin:0;padding:0;width:${size}px;height:${size}px;background:${bg};overflow:hidden}
  svg{width:${size}px;height:${size}px;display:block}</style></head>
  <body>${svg}</body></html>`;
}

function splashPage(svg, w, h) {
  return `<!doctype html><html><head><meta charset="utf-8">
  <style>html,body{margin:0;padding:0;width:${w}px;height:${h}px;background:#F5F3FA;display:flex;align-items:center;justify-content:center;overflow:hidden}
  .wrap{width:420px;height:420px} svg{width:420px;height:420px;display:block}</style></head>
  <body><div class="wrap">${svg}</div></body></html>`;
}

async function render(browser, html, w, h, file) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: 1,
  });
  const p = await context.newPage();
  await p.setContent(html, { waitUntil: 'load' });
  await p.screenshot({ path: file, omitBackground: false });
  await context.close();
  process.stdout.write(`wrote ${path.relative(root, file)}\n`);
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await fs.mkdir(out, { recursive: true });
  await render(browser, page(lightSvg, 1024, '#F5F3FA'), 1024, 1024, path.join(out, 'icon.png'));
  await render(
    browser,
    page(lightSvg, 1024, '#F5F3FA'),
    1024,
    1024,
    path.join(out, 'android-icon-foreground.png'),
  );
  await render(
    browser,
    page(lightSvg, 1024, '#F5F3FA'),
    1024,
    1024,
    path.join(out, 'ios-icon.png'),
  );
  const monoSvg = lightSvg
    .replace(/#6D28D9/g, '#000000')
    .replace(/#B7A8F0/g, '#000000')
    .replace(/#4ADE80/g, '#000000')
    .replace(/#FDBA74/g, '#000000');
  await render(
    browser,
    page(monoSvg, 1024, '#FFFFFF'),
    1024,
    1024,
    path.join(out, 'android-icon-monochrome.png'),
  );
  await render(
    browser,
    `<!doctype html><html><body style="margin:0;width:1024px;height:1024px;background:#F5F3FA"></body></html>`,
    1024,
    1024,
    path.join(out, 'android-icon-background.png'),
  );
  await render(browser, page(lightSvg, 48, '#F5F3FA'), 48, 48, path.join(out, 'favicon.png'));
  await render(
    browser,
    splashPage(lightSvg, 1284, 2778),
    1284,
    2778,
    path.join(out, 'splash-icon.png'),
  );
  const og = `<!doctype html><html><head><meta charset="utf-8">
  <style>html,body{margin:0;width:1200px;height:630px;background:#F5F3FA;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif}
  .row{display:flex;align-items:center;gap:48px}
  .logo{width:220px;height:220px}
  .title{font-size:96px;color:#1E1B2E;margin:0;font-weight:700}
  .tag{font-size:28px;color:#5F5975;margin-top:12px;font-family:monospace;letter-spacing:2px}
  </style></head><body>
  <div class="row">
    <div class="logo">${lightSvg.replace('width="512" height="512"', 'width="220" height="220"')}</div>
    <div><p class="title">Fairshare</p><p class="tag">SPLIT. SETTLE. MOVE ON.</p></div>
  </div></body></html>`;
  await render(browser, og, 1200, 630, path.join(root, 'docs/og.png'));
} finally {
  await browser.close();
}
