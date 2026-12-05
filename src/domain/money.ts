import type { ExchangeRate } from './types';
import { getCurrency, minorUnitFactor } from './currencies';

export function assertInteger(name: string, value: number): void {
  if (!Number.isInteger(value)) throw new Error(`${name} must be an integer`);
}

export function assertSafeInteger(name: string, value: number): void {
  if (!Number.isSafeInteger(value)) throw new Error(`${name} must be a safe integer`);
}

/**
 * Rounding: half-up, applied ONLY when converting between currencies.
 * For positive numbers, half-up means .5 rounds away from zero (up).
 * For negative numbers, symmetric half-up rounds away from zero.
 */
export function roundHalfUp(numerator: number, denominator: number): number {
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
    throw new Error('roundHalfUp requires integer numerator and denominator');
  }
  if (denominator === 0) throw new Error('Division by zero');
  // Normalize sign to denominator positive
  let n = numerator;
  let d = denominator;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (n >= 0) {
    return Math.floor((n + Math.floor(d / 2)) / d);
  }
  // negative: symmetric half-up (away from zero)
  const abs = -n;
  return -Math.floor((abs + Math.floor(d / 2)) / d);
}

/**
 * Converts an amount in minor units of `currency` to minor units of `baseCurrency`.
 * Rounding: half-up, applied ONLY at this conversion boundary. Documented.
 * Uses BigInt for intermediate arithmetic to avoid floating point and overflow.
 */
export function convertToBaseMinor(
  amountMinor: number,
  currency: string,
  baseCurrency: string,
  rate: ExchangeRate | undefined,
): number {
  assertInteger('amountMinor', amountMinor);
  assertSafeInteger('amountMinor', amountMinor);
  if (currency === baseCurrency) return amountMinor;
  if (!rate) {
    throw new Error(`Missing exchange rate for ${currency} -> ${baseCurrency}`);
  }
  if (rate.currency !== currency) {
    throw new Error(`Rate currency mismatch: expected ${currency}, got ${rate.currency}`);
  }
  if (!Number.isInteger(rate.numerator) || !Number.isInteger(rate.denominator)) {
    throw new Error('Rate numerator/denominator must be integers');
  }
  if (rate.numerator <= 0 || rate.denominator <= 0) {
    throw new Error('Rate must be positive');
  }

  const from = getCurrency(currency);
  const to = getCurrency(baseCurrency);
  const fromFactor = BigInt(minorUnitFactor(from.decimals));
  const toFactor = BigInt(minorUnitFactor(to.decimals));

  // amountMinor (from minor) * (numerator/denominator) (major base per major from) * (toFactor/fromFactor)
  // = amountMinor * numerator * toFactor / (denominator * fromFactor)
  const num = BigInt(amountMinor) * BigInt(rate.numerator) * toFactor;
  const den = BigInt(rate.denominator) * fromFactor;
  const result = roundHalfUpBigInt(num, den);
  if (!Number.isSafeInteger(result)) {
    throw new Error('Conversion result exceeds safe integer range');
  }
  return result;
}

export function roundHalfUpBigInt(numerator: bigint, denominator: bigint): number {
  if (denominator === 0n) throw new Error('Division by zero');
  let n = numerator;
  let d = denominator;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const half = d / 2n;
  if (n >= 0n) {
    return Number((n + half) / d);
  }
  const abs = -n;
  return -Number((abs + half) / d);
}
