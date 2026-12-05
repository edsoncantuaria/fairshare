import { lightTheme, darkTheme, type Theme } from '../../src/theme/theme';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function expectContrast(name: string, fg: string, bg: string, min: number) {
  const ratio = contrastRatio(fg, bg);
  if (ratio < min) {
    throw new Error(`${name}: contrast ${ratio.toFixed(2)} < ${min} (fg=${fg} bg=${bg})`);
  }
  expect(ratio).toBeGreaterThanOrEqual(min);
}

function themePairs(theme: Theme) {
  const c = theme.colors;
  return [
    ['ink on paper', c.ink, c.paper],
    ['ink on ticket', c.ink, c.ticket],
    ['ink on recess', c.ink, c.recess],
    ['inkSecondary on paper', c.inkSecondary, c.paper],
    ['inkSecondary on ticket', c.inkSecondary, c.ticket],
    ['inkSecondary on recess', c.inkSecondary, c.recess],
    ['receiveText on paper', c.receiveText, c.paper],
    ['receiveText on ticket', c.receiveText, c.ticket],
    ['receiveText on recess', c.receiveText, c.recess],
    ['oweText on paper', c.oweText, c.paper],
    ['oweText on ticket', c.oweText, c.ticket],
    ['oweText on recess', c.oweText, c.recess],
    ['onPrimary on primary', c.onPrimary, c.primary],
    ['onDanger on danger', c.onDanger, c.danger],
    ['amberText on paper', c.amberText, c.paper],
    ['amberText on recess', c.amberText, c.recess],
    ['primary (as text) on paper', c.primary, c.paper],
  ] as const;
}

describe('theme contrast (real theme pairs)', () => {
  test('light theme meets AA for normal text (4.5:1)', () => {
    for (const [name, fg, bg] of themePairs(lightTheme)) {
      expectContrast(`light/${name}`, fg, bg, 4.5);
    }
  });

  test('dark theme meets AA for normal text (4.5:1)', () => {
    for (const [name, fg, bg] of themePairs(darkTheme)) {
      expectContrast(`dark/${name}`, fg, bg, 4.5);
    }
  });

  test('focus amber is visible against paper (non-text indicator, >= 3:1)', () => {
    expectContrast('light/amber on paper', lightTheme.colors.amber, lightTheme.colors.paper, 3);
    expectContrast('dark/amber on paper', darkTheme.colors.amber, darkTheme.colors.paper, 3);
  });

  test('decorative borders/hairlines are distinguishable (>= 1.3:1)', () => {
    expectContrast('light/border on paper', lightTheme.colors.border, lightTheme.colors.paper, 1.3);
    expectContrast('dark/border on paper', darkTheme.colors.border, darkTheme.colors.paper, 1.3);
  });
});
