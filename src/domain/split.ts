import type { SplitShare, SplitMode } from './types';

export interface SplitResult {
  // amount in minor units per memberId (only participants, only those with >0)
  perMember: Record<string, number>;
}

export type RemainderLedger = Record<string, number>;

function emptyLedger(): RemainderLedger {
  return {};
}

function ledgerGet(ledger: RemainderLedger, id: string): number {
  return ledger[id] ?? 0;
}

function ledgerInc(ledger: RemainderLedger, id: string): RemainderLedger {
  return { ...ledger, [id]: ledgerGet(ledger, id) + 1 };
}

/**
 * Distributes `total` minor units among `memberIds` in integer shares.
 * Base = floor(total/n), remainder r = total - base*n goes to r members.
 * Remainder recipients are chosen deterministically: those who have received
 * the fewest remainder-units so far (from ledger), tie-broken by original
 * order in memberIds (stable). This makes the distribution fair across many
 * splits and stable across executions.
 */
export function distributeWithRemainder(
  total: number,
  memberIds: string[],
  ledger: RemainderLedger = emptyLedger(),
): { perMember: Record<string, number>; ledger: RemainderLedger } {
  if (memberIds.length === 0) {
    if (total !== 0) throw new Error('Cannot distribute non-zero amount among zero members');
    return { perMember: {}, ledger };
  }
  if (!Number.isInteger(total) || total < 0) {
    throw new Error('Total must be a non-negative integer minor-unit amount');
  }
  const n = memberIds.length;
  const base = Math.floor(total / n);
  const remainder = total - base * n; // 0 <= remainder < n

  // Pick remainder recipients: sort by (ledger count asc, original index asc)
  const indexed = memberIds.map((id, idx) => ({ id, idx, received: ledgerGet(ledger, id) }));
  indexed.sort((a, b) => a.received - b.received || a.idx - b.idx);
  const getsExtra = new Set(indexed.slice(0, remainder).map((x) => x.id));

  const perMember: Record<string, number> = {};
  let nextLedger = { ...ledger };
  for (const id of memberIds) {
    const extra = getsExtra.has(id) ? 1 : 0;
    perMember[id] = base + extra;
    if (extra) nextLedger = ledgerInc(nextLedger, id);
  }
  // Remove zero entries? keep them out - but zero is possible? base could be 0.
  // We keep explicit entries for participants (even 0) for clarity.
  return { perMember, ledger: nextLedger };
}

export function validateParticipants(participantIds: string[], memberIds: string[]): void {
  if (participantIds.length === 0) throw new Error('At least one participant is required');
  const memberSet = new Set(memberIds);
  const seen = new Set<string>();
  for (const id of participantIds) {
    if (!memberSet.has(id)) throw new Error(`Unknown participant: ${id}`);
    if (seen.has(id)) throw new Error(`Duplicate participant: ${id}`);
    seen.add(id);
  }
}

function sharesByMember(shares: SplitShare[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of shares) {
    if (map.has(s.memberId)) throw new Error(`Duplicate share for member: ${s.memberId}`);
    map.set(s.memberId, s.value ?? 0);
  }
  return map;
}

export function computeSplit(
  amountMinor: number,
  participantIds: string[],
  mode: SplitMode,
  shares: SplitShare[],
  memberIds: string[],
  ledger: RemainderLedger = {},
): { perMember: Record<string, number>; ledger: RemainderLedger } {
  if (!Number.isInteger(amountMinor) || amountMinor < 0) {
    throw new Error('Amount must be a non-negative integer minor-unit amount');
  }
  validateParticipants(participantIds, memberIds);
  const shareMap = sharesByMember(shares);

  // Ensure shares only reference participants
  for (const id of shareMap.keys()) {
    if (!participantIds.includes(id)) {
      throw new Error(`Share references non-participant: ${id}`);
    }
  }

  switch (mode) {
    case 'equal': {
      return distributeWithRemainder(amountMinor, participantIds, ledger);
    }
    case 'amounts': {
      // Every participant must have an exact amount; sum must equal total.
      let sum = 0;
      const perMember: Record<string, number> = {};
      for (const id of participantIds) {
        const v = shareMap.get(id);
        if (v === undefined) throw new Error(`Missing amount for participant: ${id}`);
        if (!Number.isInteger(v) || v < 0)
          throw new Error('Share amount must be a non-negative integer');
        perMember[id] = v;
        sum += v;
      }
      if (sum !== amountMinor) {
        throw new Error(`Exact amounts sum (${sum}) does not equal total (${amountMinor})`);
      }
      return { perMember, ledger };
    }
    case 'parts': {
      // Integer weights/parts >= 0; sum of weights must be > 0.
      const weights: { id: string; weight: number }[] = [];
      let totalWeight = 0;
      for (const id of participantIds) {
        const w = shareMap.get(id);
        if (w === undefined) throw new Error(`Missing parts for participant: ${id}`);
        if (!Number.isInteger(w) || w < 0) throw new Error('Parts must be a non-negative integer');
        weights.push({ id, weight: w });
        totalWeight += w;
      }
      if (totalWeight <= 0) throw new Error('Total parts must be greater than zero');
      return distributeProportional(amountMinor, weights, ledger);
    }
    case 'percentages': {
      // Percentages stored as integer hundredths (10000 = 100.00%). Must sum to 10000.
      const weights: { id: string; weight: number }[] = [];
      let total = 0;
      for (const id of participantIds) {
        const p = shareMap.get(id);
        if (p === undefined) throw new Error(`Missing percentage for participant: ${id}`);
        if (!Number.isInteger(p) || p < 0)
          throw new Error('Percentage must be a non-negative integer (hundredths)');
        weights.push({ id, weight: p });
        total += p;
      }
      if (total !== 10000) {
        throw new Error(`Percentages must sum to 100.00% (got ${(total / 100).toFixed(2)}%)`);
      }
      return distributeProportional(amountMinor, weights, ledger);
    }
    default: {
      const _exhaustive: never = mode;
      throw new Error(`Unknown split mode: ${String(_exhaustive)}`);
    }
  }
}

function distributeProportional(
  total: number,
  weights: { id: string; weight: number }[],
  ledger: RemainderLedger,
): { perMember: Record<string, number>; ledger: RemainderLedger } {
  const totalWeight = weights.reduce((s, w) => s + w.weight, 0);
  if (totalWeight <= 0) throw new Error('Total weight must be positive');
  // floor shares
  const floors: { id: string; weight: number; floor: number; frac: number; idx: number }[] = [];
  let allocated = 0;
  weights.forEach((w, idx) => {
    const raw = total * w.weight; // numerator
    const f = Math.floor(raw / totalWeight);
    const rem = raw - f * totalWeight; // remainder numerator (for fractional part)
    floors.push({ id: w.id, weight: w.weight, floor: f, frac: rem, idx });
    allocated += f;
  });
  let remainder = total - allocated;
  // Distribute remainder by largest fractional part, tie-broken by "least received remainder so far" then original index.
  // This keeps fairness across expenses while being deterministic.
  const order = [...floors].sort((a, b) => {
    if (b.frac !== a.frac) return b.frac - a.frac;
    const la = ledgerGet(ledger, a.id);
    const lb = ledgerGet(ledger, b.id);
    if (la !== lb) return la - lb;
    return a.idx - b.idx;
  });
  const getsExtra = new Set<string>();
  for (const item of order) {
    if (remainder <= 0) break;
    if (item.weight === 0) continue; // don't give remainder to zero-weight participant
    getsExtra.add(item.id);
    remainder--;
  }
  // If remainder still left (all zero-weight except maybe none) - shouldn't happen since totalWeight>0
  if (remainder > 0) {
    for (const item of order) {
      if (remainder <= 0) break;
      if (getsExtra.has(item.id)) continue;
      getsExtra.add(item.id);
      remainder--;
    }
  }
  const perMember: Record<string, number> = {};
  let nextLedger = { ...ledger };
  for (const item of floors) {
    const extra = getsExtra.has(item.id) ? 1 : 0;
    perMember[item.id] = item.floor + extra;
    if (extra) nextLedger = ledgerInc(nextLedger, item.id);
  }
  return { perMember, ledger: nextLedger };
}
