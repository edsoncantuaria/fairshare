import type { Transfer } from './types';

export interface BalanceEntry {
  memberId: string;
  netMinor: number;
}

/**
 * Computes the minimum set of transfers to settle all balances.
 *
 * Algorithm:
 * - Remove zero balances.
 * - If > 10 non-zero balances: greedy (largest creditor / largest debtor).
 * - If <= 10: exact minimum transfers by finding a partition of balances into
 *   the maximum number of zero-sum subsets. For a subset of size m, m-1
 *   transfers suffice (and are necessary when the subset cannot be split into
 *   smaller zero-sum subsets). Total transfers = n - k where k is the number
 *   of zero-sum subsets, so maximizing k minimizes transfers.
 *
 * Properties (verified by tests):
 * - sum of balances is zero (precondition; throws otherwise)
 * - no negative transfer
 * - applying transfers zeros all balances
 * - deterministic
 * - number of transfers <= n-1
 * - equal to optimal in small cases (brute force verified in tests)
 */
export function computeSettlements(balances: BalanceEntry[]): Transfer[] {
  // Validate sum is zero
  const sum = balances.reduce((s, b) => s + b.netMinor, 0);
  if (sum !== 0) {
    throw new Error(`Balances do not sum to zero (sum=${sum})`);
  }
  for (const b of balances) {
    if (!Number.isInteger(b.netMinor)) throw new Error('Balance must be integer');
  }

  const nonZero = balances
    .filter((b) => b.netMinor !== 0)
    .map((b) => ({ memberId: b.memberId, netMinor: b.netMinor }));

  if (nonZero.length === 0) return [];
  if (nonZero.length === 1) {
    // Should not happen if sum is zero, but be safe
    throw new Error('Single non-zero balance cannot sum to zero');
  }

  // Deterministic ordering: by amount desc then id asc for stability
  nonZero.sort((a, b) => {
    if (b.netMinor !== a.netMinor) return b.netMinor - a.netMinor;
    return a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0;
  });

  if (nonZero.length > 10) {
    return greedySettle(nonZero);
  }
  return exactSettle(nonZero);
}

function greedySettle(items: BalanceEntry[]): Transfer[] {
  // Greedy largest-creditor/largest-debtor.
  const creditors: { memberId: string; amount: number }[] = [];
  const debtors: { memberId: string; amount: number }[] = [];
  for (const it of items) {
    if (it.netMinor > 0) creditors.push({ memberId: it.memberId, amount: it.netMinor });
    else if (it.netMinor < 0) debtors.push({ memberId: it.memberId, amount: -it.netMinor });
  }
  // Sort desc by amount, tie-break by id for determinism
  creditors.sort(
    (a, b) =>
      b.amount - a.amount || (a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0),
  );
  debtors.sort(
    (a, b) =>
      b.amount - a.amount || (a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0),
  );

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < creditors.length && j < debtors.length) {
    const c = creditors[i];
    const d = debtors[j];
    const amt = Math.min(c.amount, d.amount);
    if (amt > 0) {
      transfers.push({ fromMemberId: d.memberId, toMemberId: c.memberId, amountMinor: amt });
    }
    c.amount -= amt;
    d.amount -= amt;
    if (c.amount === 0) i++;
    if (d.amount === 0) j++;
  }
  // deterministic output order
  transfers.sort(transferCmp);
  return transfers;
}

function transferCmp(a: Transfer, b: Transfer): number {
  if (a.fromMemberId !== b.fromMemberId) return a.fromMemberId < b.fromMemberId ? -1 : 1;
  if (a.toMemberId !== b.toMemberId) return a.toMemberId < b.toMemberId ? -1 : 1;
  return a.amountMinor - b.amountMinor;
}

/**
 * Exact minimum transfers for small n (<= 10).
 * Finds maximum number of zero-sum subsets (partition of the full set).
 */
function exactSettle(items: BalanceEntry[]): Transfer[] {
  const n = items.length;
  // bitmask DP/memo: for a subset mask, what is the max number of zero-sum groups
  // we can form from it? Answer gives partition.
  const totalMasks = 1 << n;
  const sums: number[] = new Array(totalMasks).fill(0);
  for (let mask = 1; mask < totalMasks; mask++) {
    // compute sum using lowest set bit
    const lsb = mask & -mask;
    const bit = Math.log2(lsb);
    const rest = mask ^ lsb;
    sums[mask] = sums[rest] + items[bit].netMinor;
  }

  // memo[mask] = max number of zero-sum subgroups partitioning mask, or -1 if impossible
  const memo = new Array<number>(totalMasks).fill(-2);
  // choice[mask] = first zero-sum subgroup chosen (bitmask) for optimal partition
  const choice = new Array<number>(totalMasks).fill(0);

  function maxGroups(mask: number): number {
    if (mask === 0) return 0;
    if (memo[mask] !== -2) return memo[mask];
    // If the whole mask doesn't sum to zero, impossible (shouldn't happen for full set)
    if (sums[mask] !== 0) {
      memo[mask] = -1;
      return -1;
    }
    // Try to peel off one zero-sum subgroup; we want to maximize (1 + maxGroups(mask ^ sub))
    // To be deterministic and efficient, iterate submasks.
    // We must pick a submask that includes a fixed bit to avoid duplicates.
    const lsb = mask & -mask;
    let best = -1;
    let bestSub = 0;

    // Iterate all submasks of mask that include lsb
    for (let sub = mask; sub > 0; sub = (sub - 1) & mask) {
      if ((sub & lsb) === 0) continue;
      if (sums[sub] !== 0) continue;
      const rest = mask ^ sub;
      const restGroups = rest === 0 ? 0 : maxGroups(rest);
      if (restGroups < 0) continue;
      const total = 1 + restGroups;
      if (total > best) {
        best = total;
        bestSub = sub;
        // Can't do better than number of elements (each singleton? no, singletons not zero unless 0)
        // max groups is at most mask bitcount / 2
      }
    }

    memo[mask] = best;
    choice[mask] = bestSub;
    return best;
  }

  const fullMask = totalMasks - 1;
  const groups = maxGroups(fullMask);
  if (groups < 0) {
    // Fallback (should not happen)
    return greedySettle(items);
  }

  // Reconstruct partition
  const subsets: number[][] = [];
  let remaining = fullMask;
  while (remaining > 0) {
    let sub = choice[remaining];
    if (sub === 0 || (sub & remaining) !== sub) {
      // fallback: take whole remaining as one group
      sub = remaining;
    }
    const indices: number[] = [];
    for (let bit = 0; bit < n; bit++) {
      if (sub & (1 << bit)) indices.push(bit);
    }
    subsets.push(indices);
    remaining = remaining ^ sub;
  }

  // For each subset, produce m-1 transfers
  const transfers: Transfer[] = [];
  for (const idxs of subsets) {
    const group = idxs.map((i) => ({ memberId: items[i].memberId, netMinor: items[i].netMinor }));
    const subTransfers = settleGroup(group);
    transfers.push(...subTransfers);
  }

  transfers.sort(transferCmp);
  return transfers;
}

/**
 * Settle a single zero-sum group with exactly m-1 transfers.
 * Greedy within the group is optimal for a non-splittable group and always valid.
 */
function settleGroup(group: BalanceEntry[]): Transfer[] {
  const sum = group.reduce((s, b) => s + b.netMinor, 0);
  if (sum !== 0) throw new Error('Group does not sum to zero');
  const creditors = group
    .filter((g) => g.netMinor > 0)
    .map((g) => ({ memberId: g.memberId, amount: g.netMinor }));
  const debtors = group
    .filter((g) => g.netMinor < 0)
    .map((g) => ({ memberId: g.memberId, amount: -g.netMinor }));
  creditors.sort(
    (a, b) =>
      b.amount - a.amount || (a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0),
  );
  debtors.sort(
    (a, b) =>
      b.amount - a.amount || (a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0),
  );

  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < creditors.length && j < debtors.length) {
    const c = creditors[i];
    const d = debtors[j];
    const amt = Math.min(c.amount, d.amount);
    if (amt > 0) out.push({ fromMemberId: d.memberId, toMemberId: c.memberId, amountMinor: amt });
    c.amount -= amt;
    d.amount -= amt;
    if (c.amount === 0) i++;
    if (d.amount === 0) j++;
  }
  return out;
}

export function applyTransfers(balances: BalanceEntry[], transfers: Transfer[]): BalanceEntry[] {
  const map = new Map<string, number>();
  for (const b of balances) map.set(b.memberId, b.netMinor);
  for (const t of transfers) {
    if (t.amountMinor < 0) throw new Error('Negative transfer');
    if (!map.has(t.fromMemberId) || !map.has(t.toMemberId))
      throw new Error('Unknown member in transfer');
    map.set(t.fromMemberId, (map.get(t.fromMemberId) ?? 0) + t.amountMinor);
    map.set(t.toMemberId, (map.get(t.toMemberId) ?? 0) - t.amountMinor);
  }
  return [...map.entries()].map(([memberId, netMinor]) => ({ memberId, netMinor }));
}
