import en from '../../src/i18n/locales/en.json';
import ptBR from '../../src/i18n/locales/pt-BR.json';
import es from '../../src/i18n/locales/es.json';
import { formatMinor } from '../../src/domain/currencies';
import { normalizeLanguage } from '../../src/i18n';

function flatten(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flatten(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe('i18n parity', () => {
  const enKeys = flatten(en as Record<string, unknown>);
  const ptKeys = flatten(ptBR as Record<string, unknown>);
  const esKeys = flatten(es as Record<string, unknown>);

  test('pt-BR has same keys as en', () => {
    expect(ptKeys).toEqual(enKeys);
  });

  test('es has same keys as en', () => {
    expect(esKeys).toEqual(enKeys);
  });

  test('no empty values', () => {
    for (const locale of [en, ptBR, es]) {
      const keys = flatten(locale as Record<string, unknown>);
      for (const key of keys) {
        const parts = key.split('.');
        let cur: unknown = locale;
        for (const p of parts) cur = (cur as Record<string, unknown>)[p];
        expect(typeof cur === 'string' && cur.length > 0).toBe(true);
      }
    }
  });
});

describe('formatting by language/currency', () => {
  test('formats USD in en-US', () => {
    expect(formatMinor(123456, 'USD', 'en-US')).toBe('$ 1,234.56');
  });

  test('formats BRL in pt-BR', () => {
    expect(formatMinor(123456, 'BRL', 'pt-BR')).toBe('R$ 1.234,56');
  });

  test('formats EUR in es-ES', () => {
    expect(formatMinor(123456, 'EUR', 'es-ES')).toContain('1.234,56');
  });

  test('formats JPY (0 decimals)', () => {
    expect(formatMinor(123456, 'JPY', 'ja-JP')).toContain('123');
  });

  test('formats KWD (3 decimals)', () => {
    expect(formatMinor(1234, 'KWD', 'en-US')).toBe('KD 1.234');
  });
});

describe('normalizeLanguage', () => {
  test('detects supported languages', () => {
    expect(normalizeLanguage('pt-BR')).toBe('pt-BR');
    expect(normalizeLanguage('pt')).toBe('pt-BR');
    expect(normalizeLanguage('es-MX')).toBe('es');
    expect(normalizeLanguage('en-US')).toBe('en');
    expect(normalizeLanguage('fr-FR')).toBe('en');
    expect(normalizeLanguage(null)).toBe('en');
  });
});
