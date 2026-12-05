import type { CurrencyInfo } from './types';

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'USD', decimals: 2, symbol: '$', name: 'US Dollar' },
  { code: 'EUR', decimals: 2, symbol: '€', name: 'Euro' },
  { code: 'BRL', decimals: 2, symbol: 'R$', name: 'Brazilian Real' },
  { code: 'GBP', decimals: 2, symbol: '£', name: 'British Pound' },
  { code: 'JPY', decimals: 0, symbol: '¥', name: 'Japanese Yen' },
  { code: 'ARS', decimals: 2, symbol: '$', name: 'Argentine Peso' },
  { code: 'MXN', decimals: 2, symbol: '$', name: 'Mexican Peso' },
  { code: 'CLP', decimals: 0, symbol: '$', name: 'Chilean Peso' },
  { code: 'COP', decimals: 2, symbol: '$', name: 'Colombian Peso' },
  { code: 'PEN', decimals: 2, symbol: 'S/', name: 'Peruvian Sol' },
  { code: 'UYU', decimals: 2, symbol: '$U', name: 'Uruguayan Peso' },
  { code: 'CAD', decimals: 2, symbol: 'CA$', name: 'Canadian Dollar' },
  { code: 'AUD', decimals: 2, symbol: 'A$', name: 'Australian Dollar' },
  { code: 'CHF', decimals: 2, symbol: 'CHF', name: 'Swiss Franc' },
  { code: 'CNY', decimals: 2, symbol: '¥', name: 'Chinese Yuan' },
  { code: 'KRW', decimals: 0, symbol: '₩', name: 'South Korean Won' },
  { code: 'INR', decimals: 2, symbol: '₹', name: 'Indian Rupee' },
  { code: 'KWD', decimals: 3, symbol: 'KD', name: 'Kuwaiti Dinar' },
  { code: 'BHD', decimals: 3, symbol: 'BD', name: 'Bahraini Dinar' },
  { code: 'OMR', decimals: 3, symbol: 'OMR', name: 'Omani Rial' },
];

export const CURRENCY_BY_CODE: Record<string, CurrencyInfo> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c]),
);

export function getCurrency(code: string): CurrencyInfo {
  const c = CURRENCY_BY_CODE[code];
  if (!c) {
    // Unknown currency defaults to 2 decimals; keeps system working for user-entered codes.
    return { code, decimals: 2, symbol: code, name: code };
  }
  return c;
}

export function minorUnitFactor(decimals: number): number {
  let f = 1;
  for (let i = 0; i < decimals; i++) f *= 10;
  return f;
}

export function formatMinor(
  amountMinor: number,
  currencyCode: string,
  locale: string,
): string {
  const info = getCurrency(currencyCode);
  const factor = minorUnitFactor(info.decimals);
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(amountMinor);
  const whole = Math.floor(abs / factor);
  const frac = abs % factor;
  const fracStr = info.decimals > 0 ? String(frac).padStart(info.decimals, '0') : '';

  // Format the whole part with locale grouping
  const wholeFormatted = new Intl.NumberFormat(locale, {
    useGrouping: true,
    maximumFractionDigits: 0,
  }).format(whole);

  const decimalSep = getDecimalSeparator(locale);
  const numberStr = info.decimals > 0 ? `${wholeFormatted}${decimalSep}${fracStr}` : wholeFormatted;
  return `${sign}${info.symbol} ${numberStr}`;
}

export function getDecimalSeparator(locale: string): string {
  const parts = new Intl.NumberFormat(locale).formatToParts(1.1);
  const dec = parts.find((p) => p.type === 'decimal');
  return dec?.value ?? '.';
}

export function parseAmountToMinor(input: string, currencyCode: string): number | null {
  const info = getCurrency(currencyCode);
  const trimmed = input.trim().replace(/\s/g, '');
  if (!trimmed) return null;
  // Accept both . and , as decimal separator; if both present, last one is decimal.
  const cleaned = trimmed.replace(/[^\d.,-]/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === ',') return null;
  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');
  let normalized: string;
  if (lastDot !== -1 && lastComma !== -1) {
    // Both present: last is decimal separator
    if (lastDot > lastComma) {
      normalized = cleaned.replace(/,/g, '');
    } else {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    }
  } else if (lastComma !== -1) {
    // Only comma: treat as decimal if it looks like decimal (digits after <= decimals or single comma)
    const parts = cleaned.split(',');
    if (parts.length === 2 && parts[1].length <= info.decimals) {
      normalized = cleaned.replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else {
    normalized = cleaned;
  }
  const negative = normalized.startsWith('-');
  const abs = negative ? normalized.slice(1) : normalized;
  if (!/^\d+(\.\d+)?$/.test(abs)) return null;
  const [wholeStr, fracStr = ''] = abs.split('.');
  if (fracStr.length > info.decimals) {
    // too many decimal places for this currency
    return null;
  }
  const factor = minorUnitFactor(info.decimals);
  const whole = parseInt(wholeStr, 10);
  const frac = parseInt((fracStr + '0'.repeat(info.decimals)).slice(0, info.decimals), 10);
  const minor = whole * factor + (info.decimals > 0 ? frac : 0);
  const result = negative ? -minor : minor;
  if (!Number.isSafeInteger(result)) return null;
  return result;
}
