import { roundHalfUp, roundHalfUpBigInt, convertToBaseMinor } from '../../src/domain/money';
import {
  formatMinor,
  parseAmountToMinor,
  getCurrency,
  minorUnitFactor,
} from '../../src/domain/currencies';

describe('currencies', () => {
  test('supports 0-decimal currencies', () => {
    expect(getCurrency('JPY').decimals).toBe(0);
    expect(getCurrency('KRW').decimals).toBe(0);
    expect(minorUnitFactor(0)).toBe(1);
  });

  test('supports 3-decimal currencies', () => {
    expect(getCurrency('KWD').decimals).toBe(3);
    expect(getCurrency('BHD').decimals).toBe(3);
    expect(minorUnitFactor(3)).toBe(1000);
  });

  test('formatMinor formats 2-decimal USD in en-US', () => {
    expect(formatMinor(12345, 'USD', 'en-US')).toBe('$ 123.45');
  });

  test('formatMinor formats 0-decimal JPY', () => {
    expect(formatMinor(12345, 'JPY', 'en-US')).toBe('¥ 12,345');
  });

  test('formatMinor formats 3-decimal KWD', () => {
    expect(formatMinor(12345, 'KWD', 'en-US')).toBe('KD 12.345');
  });

  test('formatMinor formats pt-BR locale', () => {
    expect(formatMinor(12345, 'BRL', 'pt-BR')).toBe('R$ 123,45');
  });

  test('formatMinor formats negative values', () => {
    expect(formatMinor(-500, 'EUR', 'en-US')).toBe('-€ 5.00');
  });

  test('parseAmountToMinor parses decimal amounts', () => {
    expect(parseAmountToMinor('123.45', 'USD')).toBe(12345);
    expect(parseAmountToMinor('123,45', 'BRL')).toBe(12345);
  });

  test('parseAmountToMinor handles 0-decimal currencies', () => {
    expect(parseAmountToMinor('12345', 'JPY')).toBe(12345);
    expect(parseAmountToMinor('12345.0', 'JPY')).toBeNull();
  });

  test('parseAmountToMinor handles 3-decimal currencies', () => {
    expect(parseAmountToMinor('12.345', 'KWD')).toBe(12345);
    expect(parseAmountToMinor('12.34', 'KWD')).toBe(12340);
    expect(parseAmountToMinor('12.3456', 'KWD')).toBeNull();
  });

  test('parseAmountToMinor rejects invalid input', () => {
    expect(parseAmountToMinor('', 'USD')).toBeNull();
    expect(parseAmountToMinor('abc', 'USD')).toBeNull();
    expect(parseAmountToMinor('-', 'USD')).toBeNull();
  });
});

describe('roundHalfUp', () => {
  test('rounds half up for positive numbers', () => {
    expect(roundHalfUp(5, 2)).toBe(3); // 2.5 -> 3
    expect(roundHalfUp(4, 2)).toBe(2);
    expect(roundHalfUp(1, 3)).toBe(0);
    expect(roundHalfUp(2, 3)).toBe(1); // 0.666 -> 1
  });

  test('rounds half up symmetrically for negative numbers', () => {
    expect(roundHalfUp(-5, 2)).toBe(-3);
    expect(roundHalfUp(-4, 2)).toBe(-2);
  });

  test('bigint version matches', () => {
    expect(roundHalfUpBigInt(5n, 2n)).toBe(3);
    expect(roundHalfUpBigInt(-5n, 2n)).toBe(-3);
  });
});

describe('convertToBaseMinor', () => {
  test('same currency returns identity', () => {
    expect(convertToBaseMinor(1234, 'USD', 'USD', undefined)).toBe(1234);
  });

  test('converts using rate (1 USD = 5 BRL)', () => {
    const rate = { currency: 'USD', numerator: 5, denominator: 1, updatedAt: '2026-01-01' };
    // 100 USD cents = 1 USD = 5 BRL = 500 BRL cents
    expect(convertToBaseMinor(100, 'USD', 'BRL', rate)).toBe(500);
  });

  test('converts with fractional rate and rounds half-up', () => {
    const rate = { currency: 'USD', numerator: 512, denominator: 100, updatedAt: '2026-01-01' }; // 5.12
    // 1 USD cent = 5.12 BRL cents
    expect(convertToBaseMinor(1, 'USD', 'BRL', rate)).toBe(5); // 5.12 -> 5
    expect(convertToBaseMinor(10, 'USD', 'BRL', rate)).toBe(51); // 51.2 -> 51
    expect(convertToBaseMinor(100, 'USD', 'BRL', rate)).toBe(512);
  });

  test('converts between different decimal currencies (JPY 0 -> USD 2)', () => {
    // 1 JPY = 0.0067 USD => numerator 67, denominator 10000
    const rate = { currency: 'JPY', numerator: 67, denominator: 10000, updatedAt: '2026-01-01' };
    // 1000 JPY = 6.7 USD = 670 cents
    expect(convertToBaseMinor(1000, 'JPY', 'USD', rate)).toBe(670);
  });

  test('converts KWD (3 decimals) to USD (2 decimals)', () => {
    // 1 KWD = 3.26 USD
    const rate = { currency: 'KWD', numerator: 326, denominator: 100, updatedAt: '2026-01-01' };
    // 1000 KWD minor (1.000 KWD) = 326 USD cents
    expect(convertToBaseMinor(1000, 'KWD', 'USD', rate)).toBe(326);
    // 1 KWD minor (0.001 KWD) = 0.326 USD cents -> rounds to 0
    expect(convertToBaseMinor(1, 'KWD', 'USD', rate)).toBe(0);
    // 2 KWD minor = 0.652 -> 1
    expect(convertToBaseMinor(2, 'KWD', 'USD', rate)).toBe(1);
  });

  test('throws when rate is missing', () => {
    expect(() => convertToBaseMinor(100, 'USD', 'BRL', undefined)).toThrow(/Missing exchange rate/);
  });

  test('throws on invalid rate', () => {
    expect(() =>
      convertToBaseMinor(100, 'USD', 'BRL', {
        currency: 'USD',
        numerator: 0,
        denominator: 1,
        updatedAt: 'x',
      }),
    ).toThrow();
  });
});
