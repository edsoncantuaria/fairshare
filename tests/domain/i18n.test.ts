import en from '../../src/i18n/locales/en.json';
import ptBR from '../../src/i18n/locales/pt-BR.json';
import es from '../../src/i18n/locales/es.json';

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

function flatten(obj: Json, prefix = ''): Array<{ key: string; value: string }> {
  if (obj === null || obj === undefined) return [];
  if (typeof obj === 'string') return [{ key: prefix, value: obj }];
  if (typeof obj === 'number' || typeof obj === 'boolean')
    return [{ key: prefix, value: String(obj) }];
  if (Array.isArray(obj)) return obj.flatMap((v, i) => flatten(v, `${prefix}[${i}]`));
  return Object.entries(obj).flatMap(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k));
}

const locales: Record<string, Json> = { en, 'pt-BR': ptBR, es };

const KNOWN_SHORT = new Set([
  'OK',
  'No',
  'Sí',
  'Tú',
  '%',
  '·',
  '—',
  '-',
  'EUR',
  'USD',
  'BRL',
  'GBP',
  'JPY',
  'to',
  'To',
  'De',
  'de',
  'a',
  'A',
]);

describe('i18n locales', () => {
  test('all locale keys exist in every language', () => {
    const enKeys = flatten(en)
      .map((e) => e.key)
      .sort();
    for (const [name, locale] of Object.entries(locales)) {
      const keys = flatten(locale)
        .map((e) => e.key)
        .sort();
      expect({ locale: name, keys }).toEqual({ locale: name, keys: enKeys });
    }
  });

  test('no locale value is empty, suspiciously short, or contains unresolved plural suffix markers', () => {
    for (const [name, locale] of Object.entries(locales)) {
      for (const { key, value } of flatten(locale)) {
        expect(value.trim().length).toBeGreaterThan(0);
        // unresolved pluralization suffix leaked into rendered-like value
        expect(value).not.toMatch(/_(one|other|zero|few|many|two)\b/);
        // raw key path leaked as value (e.g. "group.total")
        expect(value).not.toMatch(/^[a-z]+\.[a-zA-Z.]+$/);
        // suspiciously short values (less than 3 letters) unless known
        const lettersOnly = value.replace(/[^A-Za-zÀ-ÿ]/g, '');
        if (lettersOnly.length > 0 && lettersOnly.length < 3 && !KNOWN_SHORT.has(value.trim())) {
          throw new Error(`${name}:${key} has suspiciously short value "${value}"`);
        }
      }
    }
  });
});
