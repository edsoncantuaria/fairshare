import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const el = document.documentElement;
    return {
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      diff: el.scrollWidth - el.clientWidth,
    };
  });
  expect(overflow.diff, JSON.stringify(overflow)).toBeLessThanOrEqual(1);
}

async function checkInteractiveContrast(page: Page) {
  const failures = await page.evaluate(() => {
    function parseRgb(input: string): { r: number; g: number; b: number; a: number } | null {
      const m = input.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : parseFloat(m[4]) };
    }
    function toHex(c: { r: number; g: number; b: number }) {
      const h = (n: number) => n.toString(16).padStart(2, '0');
      return `#${h(c.r)}${h(c.g)}${h(c.b)}`;
    }
    function luminance(hex: string): number {
      const m = hex.replace('#', '');
      const full =
        m.length === 3
          ? m
              .split('')
              .map((c) => c + c)
              .join('')
          : m;
      const r = parseInt(full.slice(0, 2), 16) / 255;
      const g = parseInt(full.slice(2, 4), 16) / 255;
      const b = parseInt(full.slice(4, 6), 16) / 255;
      const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    }
    function ratio(fg: string, bg: string): number {
      const L1 = luminance(fg);
      const L2 = luminance(bg);
      const lighter = Math.max(L1, L2);
      const darker = Math.min(L1, L2);
      return (lighter + 0.05) / (darker + 0.05);
    }
    function effectiveBg(el: Element): string {
      let cur: Element | null = el;
      while (cur) {
        const bg = parseRgb(getComputedStyle(cur).backgroundColor || '');
        if (bg && bg.a > 0) return toHex(bg);
        cur = cur.parentElement;
      }
      return '#ffffff';
    }
    function isVisible(el: Element): boolean {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      const s = getComputedStyle(el);
      if (s.visibility === 'hidden' || s.display === 'none') return false;
      if (parseFloat(s.opacity || '1') === 0) return false;
      return true;
    }
    function isLargeText(s: CSSStyleDeclaration): boolean {
      const size = parseFloat(s.fontSize || '16');
      const weight = parseInt(s.fontWeight || '400', 10) || 400;
      return size >= 24 || (size >= 18.66 && weight >= 700);
    }

    const selectors = 'button, [role="button"], [role="checkbox"], [role="tab"], a';
    const nodes = Array.from(document.querySelectorAll(selectors));
    const bad: Array<{
      text: string;
      fg: string;
      bg: string;
      ratio: number;
      min: number;
      tag: string;
    }> = [];

    for (const el of nodes) {
      if (!isVisible(el)) continue;
      // collect text-bearing leaf elements inside the interactive element
      const candidates = Array.from(el.querySelectorAll('*')).filter((n) => {
        if (!isVisible(n)) return false;
        const t = (n.textContent || '').trim();
        if (!t) return false;
        // prefer leaves (no child elements with text)
        const childWithText = Array.from(n.children).some(
          (c) => (c.textContent || '').trim().length > 0,
        );
        return !childWithText;
      });
      const targets = candidates.length > 0 ? candidates : [el];
      for (const target of targets) {
        const s = getComputedStyle(target);
        const fg = parseRgb(s.color || '');
        if (!fg) continue;
        const text = (target.textContent || '').trim();
        if (!text) continue;
        const bg = effectiveBg(target);
        const fgHex = toHex(fg);
        const r = ratio(fgHex, bg);
        const min = isLargeText(s) ? 3 : 4.5;
        if (r < min) {
          bad.push({
            text: text.slice(0, 40),
            fg: fgHex,
            bg,
            ratio: Number(r.toFixed(2)),
            min,
            tag: el.tagName.toLowerCase(),
          });
        }
      }
    }
    return bad;
  });
  expect(failures, `contrast failures: ${JSON.stringify(failures, null, 2)}`).toEqual([]);
}

const viewports = [
  { name: '360x800', width: 360, height: 800 },
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
];

for (const vp of viewports) {
  test.describe(`viewport ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test(`home has no overflow and passes contrast (${vp.name})`, async ({ page }) => {
      await page.goto('/');
      await expect(page.getByText('Fairshare')).toBeVisible();
      await expectNoOverflow(page);
      await checkInteractiveContrast(page);

      // dark mode
      await page.getByRole('button', { name: 'Dark' }).click();
      await expectNoOverflow(page);
      await checkInteractiveContrast(page);

      // axe
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
    });
  });
}
