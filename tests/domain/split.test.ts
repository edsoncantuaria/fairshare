import { computeSplit, distributeWithRemainder } from '../../src/domain/split';

const members = ['a', 'b', 'c', 'd'];

describe('distributeWithRemainder', () => {
  test('splits evenly when divisible', () => {
    const r = distributeWithRemainder(100, ['a', 'b', 'c', 'd']);
    expect(r.perMember).toEqual({ a: 25, b: 25, c: 25, d: 25 });
  });

  test('distributes remainder deterministically', () => {
    const r = distributeWithRemainder(101, ['a', 'b', 'c', 'd']);
    expect(r.perMember).toEqual({ a: 26, b: 25, c: 25, d: 25 });
    const total = Object.values(r.perMember).reduce((s, v) => s + v, 0);
    expect(total).toBe(101);
  });

  test('distributes remainder fairly across multiple splits using ledger', () => {
    let ledger = {};
    const r1 = distributeWithRemainder(10, ['a', 'b', 'c'], ledger); // 4,3,3 -> a gets extra
    ledger = r1.ledger;
    const r2 = distributeWithRemainder(10, ['a', 'b', 'c'], ledger); // b should get extra next
    ledger = r2.ledger;
    const r3 = distributeWithRemainder(10, ['a', 'b', 'c'], ledger); // c should get extra
    expect(r1.perMember).toEqual({ a: 4, b: 3, c: 3 });
    expect(r2.perMember).toEqual({ a: 3, b: 4, c: 3 });
    expect(r3.perMember).toEqual({ a: 3, b: 3, c: 4 });
  });

  test('is stable across executions with same input', () => {
    const a = distributeWithRemainder(100, ['x', 'y', 'z']);
    const b = distributeWithRemainder(100, ['x', 'y', 'z']);
    expect(a.perMember).toEqual(b.perMember);
  });

  test('handles zero total', () => {
    const r = distributeWithRemainder(0, ['a', 'b']);
    expect(r.perMember).toEqual({ a: 0, b: 0 });
  });

  test('throws for negative total', () => {
    expect(() => distributeWithRemainder(-1, ['a'])).toThrow();
  });
});

describe('computeSplit', () => {
  test('equal split', () => {
    const r = computeSplit(1000, ['a', 'b', 'c', 'd'], 'equal', [], members);
    expect(r.perMember).toEqual({ a: 250, b: 250, c: 250, d: 250 });
  });

  test('equal split with remainder (JPY-like integer)', () => {
    const r = computeSplit(1001, ['a', 'b', 'c'], 'equal', [], members);
    const values = Object.values(r.perMember).sort((x, y) => y - x);
    expect(values).toEqual([334, 334, 333]);
    expect(values.reduce((s, v) => s + v, 0)).toBe(1001);
  });

  test('parts/weights split', () => {
    const r = computeSplit(
      1000,
      ['a', 'b', 'c'],
      'parts',
      [
        { memberId: 'a', value: 2 },
        { memberId: 'b', value: 1 },
        { memberId: 'c', value: 1 },
      ],
      members,
    );
    expect(r.perMember).toEqual({ a: 500, b: 250, c: 250 });
  });

  test('parts split with remainder is deterministic', () => {
    const r = computeSplit(
      100,
      ['a', 'b', 'c'],
      'parts',
      [
        { memberId: 'a', value: 1 },
        { memberId: 'b', value: 1 },
        { memberId: 'c', value: 1 },
      ],
      members,
    );
    expect(Object.values(r.perMember).reduce((s, v) => s + v, 0)).toBe(100);
    expect(r.perMember.a).toBe(34); // gets remainder first by stable order
  });

  test('exact amounts split', () => {
    const r = computeSplit(
      1000,
      ['a', 'b'],
      'amounts',
      [
        { memberId: 'a', value: 600 },
        { memberId: 'b', value: 400 },
      ],
      members,
    );
    expect(r.perMember).toEqual({ a: 600, b: 400 });
  });

  test('exact amounts must sum to total', () => {
    expect(() =>
      computeSplit(
        1000,
        ['a', 'b'],
        'amounts',
        [
          { memberId: 'a', value: 600 },
          { memberId: 'b', value: 300 },
        ],
        members,
      ),
    ).toThrow(/does not equal total/);
  });

  test('percentages split', () => {
    const r = computeSplit(
      1000,
      ['a', 'b'],
      'percentages',
      [
        { memberId: 'a', value: 2500 },
        { memberId: 'b', value: 7500 },
      ],
      members,
    );
    expect(r.perMember).toEqual({ a: 250, b: 750 });
  });

  test('percentages that do not sum to 100% are rejected', () => {
    expect(() =>
      computeSplit(
        1000,
        ['a', 'b'],
        'percentages',
        [
          { memberId: 'a', value: 3000 },
          { memberId: 'b', value: 3000 },
        ],
        members,
      ),
    ).toThrow(/must sum to 100/);
  });

  test('percentages with rounding remainder distribute fairly', () => {
    const r = computeSplit(
      100,
      ['a', 'b', 'c'],
      'percentages',
      [
        { memberId: 'a', value: 3333 },
        { memberId: 'b', value: 3333 },
        { memberId: 'c', value: 3334 },
      ],
      members,
    );
    expect(Object.values(r.perMember).reduce((s, v) => s + v, 0)).toBe(100);
    expect(r.perMember.c).toBeGreaterThanOrEqual(r.perMember.a);
  });

  test('rejects unknown participant', () => {
    expect(() => computeSplit(100, ['z'], 'equal', [], members)).toThrow(/Unknown participant/);
  });

  test('rejects empty participants', () => {
    expect(() => computeSplit(100, [], 'equal', [], members)).toThrow(/At least one participant/);
  });

  test('rejects duplicate participant', () => {
    expect(() => computeSplit(100, ['a', 'a'], 'equal', [], members)).toThrow(
      /Duplicate participant/,
    );
  });

  test('rejects negative amount', () => {
    expect(() => computeSplit(-1, ['a'], 'equal', [], members)).toThrow();
  });

  test('works with 0-decimal currency amounts (JPY)', () => {
    const r = computeSplit(1000, ['a', 'b', 'c'], 'equal', [], members);
    expect(Object.values(r.perMember).reduce((s, v) => s + v, 0)).toBe(1000);
  });

  test('works with 3-decimal currency amounts (KWD minor units)', () => {
    const r = computeSplit(1001, ['a', 'b', 'c'], 'equal', [], members);
    expect(Object.values(r.perMember).reduce((s, v) => s + v, 0)).toBe(1001);
  });
});
