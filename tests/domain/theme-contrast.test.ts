import { lightTheme, darkTheme, MEMBER_PIN_COLORS, type Theme } from '../../src/theme/theme';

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
    ['ink on bg', c.ink, c.bg],
    ['ink on surface', c.ink, c.surface],
    ['ink on recess', c.ink, c.recess],
    ['muted on bg', c.muted, c.bg],
    ['muted on surface', c.muted, c.surface],
    ['muted on recess', c.muted, c.recess],
    ['receiveText on bg', c.receiveText, c.bg],
    ['receiveText on surface', c.receiveText, c.surface],
    ['receiveText on recess', c.receiveText, c.recess],
    ['receive on receiveSoft', c.receive, c.receiveSoft],
    ['oweText on bg', c.oweText, c.bg],
    ['oweText on surface', c.oweText, c.surface],
    ['oweText on recess', c.oweText, c.recess],
    ['owe on oweSoft', c.owe, c.oweSoft],
    ['onAccent on accent', c.onAccent, c.accent],
    ['onDanger on danger', c.onDanger, c.danger],
    ['accent (as text) on bg', c.accent, c.bg],
    ['accent (as text) on surface', c.accent, c.surface],
    ['accentDeep on accentSoft', c.accentDeep, c.accentSoft],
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

  test('action accent is visible against bg (non-text indicator, >= 3:1)', () => {
    expectContrast('light/accent on bg', lightTheme.colors.accent, lightTheme.colors.bg, 3);
    expectContrast('dark/accent on bg', darkTheme.colors.accent, darkTheme.colors.bg, 3);
  });

  test('route line and decorative borders are distinguishable', () => {
    expectContrast('light/route on bg', lightTheme.colors.route, lightTheme.colors.bg, 1.5);
    expectContrast('dark/route on bg', darkTheme.colors.route, darkTheme.colors.bg, 1.5);
    expectContrast('light/line on surface', lightTheme.colors.line, lightTheme.colors.surface, 1.3);
    expectContrast('dark/line on bg', darkTheme.colors.line, darkTheme.colors.bg, 1.3);
  });

  test('all member pin colors meet AA contrast with white initials (4.5:1)', () => {
    for (const pin of MEMBER_PIN_COLORS) {
      expectContrast(`white on pin ${pin}`, '#FFFFFF', pin, 4.5);
    }
  });
});
