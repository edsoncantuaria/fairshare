import type { Expense, Group, MemberBalance, SettlementPayment, GroupRates } from './types';
import { computeSplit, type RemainderLedger } from './split';
import { convertToBaseMinor } from './money';

export interface BalanceResult {
  balances: MemberBalance[];
  totalBaseMinor: number;
}

function emptyBalance(memberId: string): MemberBalance {
  return { memberId, paidMinor: 0, owedMinor: 0, netMinor: 0 };
}

/**
 * Computes balances in the group's base currency.
 *
 * Rounding policy (documented): splits are computed in the expense currency's
 * minor units (integer). Each participant's share is converted to base-currency
 * minor units individually (half-up). The payer is credited with the SUM of
 * converted shares (not the independently converted total) so that
 * sum(netMinor) == 0 always holds, even when per-share rounding differs from
 * total rounding. The maximum drift vs. converting the total directly is
 * at most (participantCount) base-minor-units, which is the unavoidable cost
 * of integer rounding across currencies.
 */
export function computeBalances(
  group: Group,
  expenses: Expense[],
  settlements: SettlementPayment[],
  rates: GroupRates,
): BalanceResult {
  const byId = new Map<string, MemberBalance>();
  for (const m of group.members) byId.set(m.id, emptyBalance(m.id));

  const get = (id: string): MemberBalance => {
    const b = byId.get(id);
    if (!b) throw new Error(`Unknown member: ${id}`);
    return b;
  };

  // Sort expenses deterministically for stable remainder ledger
  const sorted = [...expenses].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  let ledger: RemainderLedger = {};
  let totalBaseMinor = 0;

  for (const exp of sorted) {
    if (exp.groupId !== group.id) continue;
    const { perMember, ledger: nextLedger } = computeSplit(
      exp.amountMinor,
      exp.participantIds,
      exp.splitMode,
      exp.shares,
      group.members.map((m) => m.id),
      ledger,
    );
    ledger = nextLedger;

    // Convert each share to base; credit payer with sum of converted shares.
    let payerCredit = 0;
    for (const [memberId, shareMinor] of Object.entries(perMember)) {
      const shareBase = convertToBaseMinor(
        shareMinor,
        exp.currency,
        group.baseCurrency,
        rates[exp.currency],
      );
      const b = get(memberId);
      b.owedMinor += shareBase;
      b.netMinor -= shareBase;
      payerCredit += shareBase;
    }
    const payer = get(exp.payerId);
    payer.paidMinor += payerCredit;
    payer.netMinor += payerCredit;
    totalBaseMinor += payerCredit;
  }

  // Apply settlements. Amount is converted to base currency if needed.
  // A payment from A to B means A paid B: increases A's net, decreases B's net.
  for (const b of byId.values()) {
    b.netMinor = b.paidMinor - b.owedMinor;
  }
  for (const s of settlements) {
    if (s.groupId !== group.id) continue;
    const from = get(s.fromMemberId);
    const to = get(s.toMemberId);
    const amt = convertToBaseMinor(
      s.amountMinor,
      s.currency,
      group.baseCurrency,
      rates[s.currency],
    );
    if (!Number.isInteger(amt) || amt < 0)
      throw new Error('Settlement amount must be non-negative integer');
    from.netMinor += amt;
    to.netMinor -= amt;
  }

  return {
    balances: group.members.map((m) => get(m.id)),
    totalBaseMinor,
  };
}
