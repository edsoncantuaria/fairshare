import { computeSettlements, applyTransfers, type BalanceEntry } from '../../src/domain/settle';

function bruteForceMinTransfers(items: BalanceEntry[]): number {
  const n = items.length;
  const sums = new Array(1 << n).fill(0);
  for (let mask = 1; mask < 1 << n; mask++) {
    const lsb = mask & -mask;
    const bit = Math.log2(lsb);
    sums[mask] = sums[mask ^ lsb] + items[bit].netMinor;
  }
  const memo = new Array<number>(1 << n).fill(-2);
  function maxGroups(mask: number): number {
    if (mask === 0) return 0;
    if (memo[mask] !== -2) return memo[mask];
    if (sums[mask] !== 0) {
      memo[mask] = -1;
      return -1;
    }
    const lsb = mask & -mask;
    let best = -1;
    for (let sub = mask; sub > 0; sub = (sub - 1) & mask) {
      if ((sub & lsb) === 0) continue;
      if (sums[sub] !== 0) continue;
      const rest = mask ^ sub;
      const rg = rest === 0 ? 0 : maxGroups(rest);
      if (rg < 0) continue;
      best = Math.max(best, 1 + rg);
    }
    memo[mask] = best;
    return best;
  }
  const groups = maxGroups((1 << n) - 1);
  if (groups < 0) return n - 1;
  return n - groups;
}

function assertSettlementProperties(balances: BalanceEntry[], _label: string) {
  const transfers = computeSettlements(balances);
  // no negative transfer
  for (const t of transfers) {
    expect(t.amountMinor).toBeGreaterThan(0);
  }
  // applying transfers zeros all balances
  const result = applyTransfers(balances, transfers);
  for (const r of result) {
    expect(r.netMinor).toBe(0);
  }
  // <= n-1 for non-zero participants
  const nonZero = balances.filter((b) => b.netMinor !== 0).length;
  if (nonZero > 0) {
    expect(transfers.length).toBeLessThanOrEqual(nonZero - 1);
  }
  // deterministic
  const transfers2 = computeSettlements(balances);
  expect(transfers2).toEqual(transfers);
  // optimal for small cases
  const nz = balances.filter((b) => b.netMinor !== 0);
  if (nz.length <= 10) {
    const optimal = bruteForceMinTransfers(nz);
    expect(transfers.length).toBe(optimal);
  }
  return transfers;
}

describe('computeSettlements', () => {
  test('empty balances', () => {
    expect(computeSettlements([])).toEqual([]);
  });

  test('all zero', () => {
    expect(
      computeSettlements([
        { memberId: 'a', netMinor: 0 },
        { memberId: 'b', netMinor: 0 },
      ]),
    ).toEqual([]);
  });

  test('one debtor one creditor', () => {
    const t = assertSettlementProperties(
      [
        { memberId: 'a', netMinor: 500 },
        { memberId: 'b', netMinor: -500 },
      ],
      'simple',
    );
    expect(t).toEqual([{ fromMemberId: 'b', toMemberId: 'a', amountMinor: 500 }]);
  });

  test('three people simple', () => {
    const t = assertSettlementProperties(
      [
        { memberId: 'a', netMinor: 300 },
        { memberId: 'b', netMinor: -100 },
        { memberId: 'c', netMinor: -200 },
      ],
      'three',
    );
    expect(t.length).toBe(2);
  });

  test('four people with a zero-sum pair (optimal should find it)', () => {
    // a+b = 0, c+d = 0 => 2 transfers instead of 3
    const balances = [
      { memberId: 'a', netMinor: 100 },
      { memberId: 'b', netMinor: -100 },
      { memberId: 'c', netMinor: 50 },
      { memberId: 'd', netMinor: -50 },
    ];
    const t = assertSettlementProperties(balances, 'two pairs');
    expect(t.length).toBe(2);
  });

  test('cycle-like case that benefits from subset partition', () => {
    // Two independent zero-sum groups of 3
    const balances = [
      { memberId: 'a', netMinor: 10 },
      { memberId: 'b', netMinor: -4 },
      { memberId: 'c', netMinor: -6 },
      { memberId: 'd', netMinor: 20 },
      { memberId: 'e', netMinor: -15 },
      { memberId: 'f', netMinor: -5 },
    ];
    const t = assertSettlementProperties(balances, 'two groups');
    expect(t.length).toBe(4); // 6 people - 2 groups = 4
  });

  test('one person pays for everyone (single debtor)', () => {
    const balances = [
      { memberId: 'a', netMinor: 300 },
      { memberId: 'b', netMinor: -100 },
      { memberId: 'c', netMinor: -100 },
      { memberId: 'd', netMinor: -100 },
    ];
    const t = assertSettlementProperties(balances, 'one debtor');
    expect(t.length).toBe(3);
  });

  test('one creditor many debtors', () => {
    const balances = [
      { memberId: 'a', netMinor: -50 },
      { memberId: 'b', netMinor: -30 },
      { memberId: 'c', netMinor: -20 },
      { memberId: 'd', netMinor: 100 },
    ];
    assertSettlementProperties(balances, 'one creditor');
  });

  test('amounts do not balance throws', () => {
    expect(() =>
      computeSettlements([
        { memberId: 'a', netMinor: 100 },
        { memberId: 'b', netMinor: -50 },
      ]),
    ).toThrow(/do not sum to zero/);
  });

  test('deterministic output order', () => {
    const balances = [
      { memberId: 'c', netMinor: -200 },
      { memberId: 'a', netMinor: 300 },
      { memberId: 'b', netMinor: -100 },
    ];
    const t1 = computeSettlements(balances);
    const t2 = computeSettlements([...balances].reverse());
    expect(t1).toEqual(t2);
  });

  test('larger case (8 people) matches brute force optimum', () => {
    const balances = [
      { memberId: 'p1', netMinor: 120 },
      { memberId: 'p2', netMinor: -30 },
      { memberId: 'p3', netMinor: -90 },
      { memberId: 'p4', netMinor: 80 },
      { memberId: 'p5', netMinor: -50 },
      { memberId: 'p6', netMinor: -30 },
      { memberId: 'p7', netMinor: 40 },
      { memberId: 'p8', netMinor: -40 },
    ];
    assertSettlementProperties(balances, '8 people');
  });

  test('9 people mixed case', () => {
    const balances = [
      { memberId: 'a', netMinor: 500 },
      { memberId: 'b', netMinor: -200 },
      { memberId: 'c', netMinor: -300 },
      { memberId: 'd', netMinor: 100 },
      { memberId: 'e', netMinor: -100 },
      { memberId: 'f', netMinor: 250 },
      { memberId: 'g', netMinor: -150 },
      { memberId: 'h', netMinor: -50 },
      { memberId: 'i', netMinor: -50 },
    ];
    assertSettlementProperties(balances, '9 people');
  });

  test('pathological: single non-zero impossible (throws)', () => {
    expect(() => computeSettlements([{ memberId: 'a', netMinor: 5 }])).toThrow();
  });
});
