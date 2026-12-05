import type { Expense, Group, GroupRates } from './types';
import { computeSplit, type RemainderLedger } from './split';
import { convertToBaseMinor } from './money';
import { formatMinor } from './currencies';

export interface CategoryTotal {
  category: string;
  totalBaseMinor: number;
}

export interface DayTotal {
  date: string;
  totalBaseMinor: number;
}

export interface PersonReport {
  memberId: string;
  name: string;
  paidBaseMinor: number;
  owedBaseMinor: number;
  netBaseMinor: number;
}

export function reportByCategory(
  group: Group,
  expenses: Expense[],
  rates: GroupRates,
): CategoryTotal[] {
  const map = new Map<string, number>();
  const sorted = sortExpenses(expenses);
  let ledger: RemainderLedger = {};
  for (const exp of sorted) {
    if (exp.groupId !== group.id) continue;
    const { perMember, ledger: next } = computeSplit(
      exp.amountMinor,
      exp.participantIds,
      exp.splitMode,
      exp.shares,
      group.members.map((m) => m.id),
      ledger,
    );
    ledger = next;
    let expBase = 0;
    for (const shareMinor of Object.values(perMember)) {
      expBase += convertToBaseMinor(
        shareMinor,
        exp.currency,
        group.baseCurrency,
        rates[exp.currency],
      );
    }
    map.set(exp.category, (map.get(exp.category) ?? 0) + expBase);
  }
  return [...map.entries()]
    .map(([category, totalBaseMinor]) => ({ category, totalBaseMinor }))
    .sort((a, b) => b.totalBaseMinor - a.totalBaseMinor || a.category.localeCompare(b.category));
}

export function reportByDay(group: Group, expenses: Expense[], rates: GroupRates): DayTotal[] {
  const map = new Map<string, number>();
  const sorted = sortExpenses(expenses);
  let ledger: RemainderLedger = {};
  for (const exp of sorted) {
    if (exp.groupId !== group.id) continue;
    const { perMember, ledger: next } = computeSplit(
      exp.amountMinor,
      exp.participantIds,
      exp.splitMode,
      exp.shares,
      group.members.map((m) => m.id),
      ledger,
    );
    ledger = next;
    let expBase = 0;
    for (const shareMinor of Object.values(perMember)) {
      expBase += convertToBaseMinor(
        shareMinor,
        exp.currency,
        group.baseCurrency,
        rates[exp.currency],
      );
    }
    map.set(exp.date, (map.get(exp.date) ?? 0) + expBase);
  }
  return [...map.entries()]
    .map(([date, totalBaseMinor]) => ({ date, totalBaseMinor }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function reportPerPerson(
  group: Group,
  expenses: Expense[],
  settlements: {
    fromMemberId: string;
    toMemberId: string;
    amountMinor: number;
    currency: string;
    groupId: string;
  }[],
  rates: GroupRates,
): PersonReport[] {
  const byId = new Map<string, PersonReport>();
  for (const m of group.members) {
    byId.set(m.id, {
      memberId: m.id,
      name: m.name,
      paidBaseMinor: 0,
      owedBaseMinor: 0,
      netBaseMinor: 0,
    });
  }
  const sorted = sortExpenses(expenses);
  let ledger: RemainderLedger = {};
  for (const exp of sorted) {
    if (exp.groupId !== group.id) continue;
    const { perMember, ledger: next } = computeSplit(
      exp.amountMinor,
      exp.participantIds,
      exp.splitMode,
      exp.shares,
      group.members.map((m) => m.id),
      ledger,
    );
    ledger = next;
    let payerCredit = 0;
    for (const [memberId, shareMinor] of Object.entries(perMember)) {
      const shareBase = convertToBaseMinor(
        shareMinor,
        exp.currency,
        group.baseCurrency,
        rates[exp.currency],
      );
      const r = byId.get(memberId);
      if (r) r.owedBaseMinor += shareBase;
      payerCredit += shareBase;
    }
    const payer = byId.get(exp.payerId);
    if (payer) payer.paidBaseMinor += payerCredit;
  }
  for (const r of byId.values()) {
    r.netBaseMinor = r.paidBaseMinor - r.owedBaseMinor;
  }
  for (const s of settlements) {
    if (s.groupId !== group.id) continue;
    const from = byId.get(s.fromMemberId);
    const to = byId.get(s.toMemberId);
    const amt = convertToBaseMinor(
      s.amountMinor,
      s.currency,
      group.baseCurrency,
      rates[s.currency],
    );
    if (from) from.netBaseMinor += amt;
    if (to) to.netBaseMinor -= amt;
  }
  return group.members.map((m) => byId.get(m.id)!);
}

export function totalGroupBaseMinor(group: Group, expenses: Expense[], rates: GroupRates): number {
  const sorted = sortExpenses(expenses);
  let ledger: RemainderLedger = {};
  let total = 0;
  for (const exp of sorted) {
    if (exp.groupId !== group.id) continue;
    const { perMember, ledger: next } = computeSplit(
      exp.amountMinor,
      exp.participantIds,
      exp.splitMode,
      exp.shares,
      group.members.map((m) => m.id),
      ledger,
    );
    ledger = next;
    for (const shareMinor of Object.values(perMember)) {
      total += convertToBaseMinor(
        shareMinor,
        exp.currency,
        group.baseCurrency,
        rates[exp.currency],
      );
    }
  }
  return total;
}

export function exportExpensesCsv(
  group: Group,
  expenses: Expense[],
  rates: GroupRates,
  locale: string,
): string {
  const header = [
    'id',
    'date',
    'description',
    'category',
    'amount',
    'currency',
    'amount_base',
    'base_currency',
    'payer',
    'participants',
    'split_mode',
    'note',
  ];
  const memberName = (id: string) => group.members.find((m) => m.id === id)?.name ?? id;
  const rows = expenses
    .filter((e) => e.groupId === group.id)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
    .map((e) => {
      const baseAmount = convertToBaseMinor(
        e.amountMinor,
        e.currency,
        group.baseCurrency,
        rates[e.currency],
      );
      return [
        e.id,
        e.date,
        e.description,
        e.category,
        formatMinor(e.amountMinor, e.currency, locale),
        e.currency,
        formatMinor(baseAmount, group.baseCurrency, locale),
        group.baseCurrency,
        memberName(e.payerId),
        e.participantIds.map(memberName).join('|'),
        e.splitMode,
        e.note ?? '',
      ].map(csvCell);
    });
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function sortExpenses(expenses: Expense[]): Expense[] {
  return [...expenses].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}
