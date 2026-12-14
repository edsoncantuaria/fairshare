export type CurrencyCode = string;

export interface CurrencyInfo {
  code: CurrencyCode;
  decimals: number; // minor unit exponent (0,2,3)
  symbol: string;
  name: string;
}

export interface Member {
  id: string;
  name: string;
  color: string; // hex
  pixKey?: string;
}

export interface Group {
  id: string;
  name: string;
  startDate?: string; // ISO date YYYY-MM-DD
  endDate?: string;
  baseCurrency: CurrencyCode;
  members: Member[];
  createdAt: string;
  updatedAt: string;
}

export type SplitMode = 'equal' | 'parts' | 'amounts' | 'percentages';

export interface SplitShare {
  memberId: string;
  // For 'parts': integer weight/parts (>=0). For 'amounts': minor units in expense currency.
  // For 'percentages': integer basis points? Or percentage as integer hundredths? We'll use integer hundredths (e.g. 3333 = 33.33%)
  // For 'equal': ignored.
  value?: number;
}

export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amountMinor: number; // integer minor units in expense currency
  currency: CurrencyCode;
  date: string; // YYYY-MM-DD
  payerId: string;
  participantIds: string[];
  splitMode: SplitMode;
  shares: SplitShare[]; // per participant; meaning depends on mode
  category: string;
  note?: string;
  photoUri?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SettlementPayment {
  id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number; // in base currency minor units
  currency: CurrencyCode; // base currency
  date: string;
  note?: string;
  createdAt: string;
}

export interface ExchangeRate {
  currency: CurrencyCode;
  // Rate represented as rational: 1 major unit of `currency` equals
  // (numerator / denominator) major units of the group's base currency.
  // Integer-only to avoid floating point.
  numerator: number; // integer > 0
  denominator: number; // integer > 0
  updatedAt: string;
}

export interface GroupRates {
  [currencyCode: string]: ExchangeRate;
}

export interface MemberBalance {
  memberId: string;
  paidMinor: number; // in base currency minor units
  owedMinor: number; // in base currency minor units
  netMinor: number; // paid - owed (positive = receives)
}

export interface Transfer {
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number; // positive, in base currency minor units
}
