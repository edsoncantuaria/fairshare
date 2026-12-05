import { computeBalances } from '../../src/domain/balances';
import type { Group, Expense } from '../../src/domain/types';

const group: Group = {
  id: 'g1',
  name: 'Trip',
  baseCurrency: 'USD',
  members: [
    { id: 'a', name: 'Alice', color: '#f00' },
    { id: 'b', name: 'Bob', color: '#0f0' },
    { id: 'c', name: 'Carol', color: '#00f' },
  ],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('computeBalances', () => {
  test('equal split single expense', () => {
    const expenses: Expense[] = [
      {
        id: 'e1',
        groupId: 'g1',
        description: 'Dinner',
        amountMinor: 9000,
        currency: 'USD',
        date: '2026-01-02',
        payerId: 'a',
        participantIds: ['a', 'b', 'c'],
        splitMode: 'equal',
        shares: [],
        category: 'food',
        createdAt: '2026-01-02T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
      },
    ];
    const r = computeBalances(group, expenses, [], {});
    const a = r.balances.find((b) => b.memberId === 'a')!;
    const b = r.balances.find((b) => b.memberId === 'b')!;
    const c = r.balances.find((b) => b.memberId === 'c')!;
    expect(a.paidMinor).toBe(9000);
    expect(a.owedMinor).toBe(3000);
    expect(a.netMinor).toBe(6000);
    expect(b.netMinor).toBe(-3000);
    expect(c.netMinor).toBe(-3000);
    expect(r.totalBaseMinor).toBe(9000);
    expect(r.balances.reduce((s, x) => s + x.netMinor, 0)).toBe(0);
  });

  test('multi-currency with conversion', () => {
    const expenses: Expense[] = [
      {
        id: 'e1',
        groupId: 'g1',
        description: 'Taxi',
        amountMinor: 10000,
        currency: 'BRL',
        date: '2026-01-02',
        payerId: 'b',
        participantIds: ['a', 'b', 'c'],
        splitMode: 'equal',
        shares: [],
        category: 'transport',
        createdAt: '2026-01-02T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
      },
    ];
    // 1 BRL = 0.2 USD => numerator 20, denominator 100
    const rates = {
      BRL: { currency: 'BRL', numerator: 20, denominator: 100, updatedAt: '2026-01-01' },
    };
    const r = computeBalances(group, expenses, [], rates);
    // Each share (3334,3333,3333 BRL minor) is converted individually (half-up):
    // 3334*20/100=666.8->667, 3333*20/100=666.6->667, 3333->667, sum=2001.
    // Payer credited with sum of converted shares (rounding policy: sum of nets stays zero).
    expect(r.totalBaseMinor).toBe(2001);
    const b = r.balances.find((x) => x.memberId === 'b')!;
    expect(b.netMinor).toBe(1334); // paid 2001, owed 667
    expect(r.balances.reduce((s, x) => s + x.netMinor, 0)).toBe(0);
  });

  test('settlement payment adjusts net', () => {
    const expenses: Expense[] = [
      {
        id: 'e1',
        groupId: 'g1',
        description: 'Dinner',
        amountMinor: 9000,
        currency: 'USD',
        date: '2026-01-02',
        payerId: 'a',
        participantIds: ['a', 'b', 'c'],
        splitMode: 'equal',
        shares: [],
        category: 'food',
        createdAt: '2026-01-02T00:00:00Z',
        updatedAt: '2026-01-02T00:00:00Z',
      },
    ];
    const settlements = [
      {
        id: 's1',
        groupId: 'g1',
        fromMemberId: 'b',
        toMemberId: 'a',
        amountMinor: 3000,
        currency: 'USD',
        date: '2026-01-03',
        createdAt: '2026-01-03T00:00:00Z',
      },
    ];
    const r = computeBalances(group, expenses, settlements, {});
    const a = r.balances.find((x) => x.memberId === 'a')!;
    const b = r.balances.find((x) => x.memberId === 'b')!;
    expect(a.netMinor).toBe(3000);
    expect(b.netMinor).toBe(0);
  });
});
