import { z } from 'zod';
import type { Group, Expense, SettlementPayment, GroupRates } from './types';

export const SCHEMA_VERSION = 1;

const memberSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.string().min(1),
  pixKey: z.string().optional(),
});

const groupSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  baseCurrency: z.string().min(1),
  members: z.array(memberSchema).min(2).max(30),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

const shareSchema = z.object({
  memberId: z.string().min(1),
  value: z.number().int().optional(),
});

const expenseSchema = z.object({
  id: z.string().min(1),
  groupId: z.string().min(1),
  description: z.string().min(1),
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().min(1),
  date: z.string().min(1),
  payerId: z.string().min(1),
  participantIds: z.array(z.string().min(1)).min(1),
  splitMode: z.enum(['equal', 'parts', 'amounts', 'percentages']),
  shares: z.array(shareSchema),
  category: z.string().min(1),
  note: z.string().optional(),
  photoUri: z.string().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

const settlementSchema = z.object({
  id: z.string().min(1),
  groupId: z.string().min(1),
  fromMemberId: z.string().min(1),
  toMemberId: z.string().min(1),
  amountMinor: z.number().int().nonnegative(),
  currency: z.string().min(1),
  date: z.string().min(1),
  note: z.string().optional(),
  createdAt: z.string().min(1),
});

const rateSchema = z.object({
  currency: z.string().min(1),
  numerator: z.number().int().positive(),
  denominator: z.number().int().positive(),
  updatedAt: z.string().min(1),
});

export const notebookSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  exportedAt: z.string().min(1),
  group: groupSchema,
  expenses: z.array(expenseSchema),
  settlements: z.array(settlementSchema),
  rates: z.array(rateSchema),
});

export type Notebook = z.infer<typeof notebookSchema>;

export function exportNotebook(
  group: Group,
  expenses: Expense[],
  settlements: SettlementPayment[],
  rates: GroupRates,
  exportedAt: string,
): Notebook {
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    group,
    expenses: expenses.filter((e) => e.groupId === group.id),
    settlements: settlements.filter((s) => s.groupId === group.id),
    rates: Object.values(rates),
  };
}

export function serializeNotebook(notebook: Notebook): string {
  return JSON.stringify(notebook, null, 2);
}

export type ImportResult =
  { ok: true; notebook: Notebook; warnings: string[] } | { ok: false; error: string };

export function parseNotebook(json: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, error: 'Invalid JSON' };
  }
  const parsed = notebookSchema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    return { ok: false, error: `Invalid notebook: ${msg}` };
  }
  const notebook = parsed.data;
  const warnings: string[] = [];

  // Detect duplicates within the file
  const expenseIds = new Set<string>();
  for (const e of notebook.expenses) {
    if (expenseIds.has(e.id)) warnings.push(`Duplicate expense id: ${e.id}`);
    expenseIds.add(e.id);
  }
  const settlementIds = new Set<string>();
  for (const s of notebook.settlements) {
    if (settlementIds.has(s.id)) warnings.push(`Duplicate settlement id: ${s.id}`);
    settlementIds.add(s.id);
  }

  // Referential integrity
  const memberIds = new Set(notebook.group.members.map((m) => m.id));
  for (const e of notebook.expenses) {
    if (e.groupId !== notebook.group.id) {
      return { ok: false, error: `Expense ${e.id} has mismatched groupId` };
    }
    if (!memberIds.has(e.payerId)) {
      return { ok: false, error: `Expense ${e.id} references unknown payer ${e.payerId}` };
    }
    for (const pid of e.participantIds) {
      if (!memberIds.has(pid)) {
        return { ok: false, error: `Expense ${e.id} references unknown participant ${pid}` };
      }
    }
  }
  for (const s of notebook.settlements) {
    if (s.groupId !== notebook.group.id) {
      return { ok: false, error: `Settlement ${s.id} has mismatched groupId` };
    }
    if (!memberIds.has(s.fromMemberId) || !memberIds.has(s.toMemberId)) {
      return { ok: false, error: `Settlement ${s.id} references unknown member` };
    }
  }

  return { ok: true, notebook, warnings };
}

export function detectImportDuplicates(
  notebook: Notebook,
  existingExpenseIds: string[],
  existingSettlementIds: string[],
): { duplicateExpenseIds: string[]; duplicateSettlementIds: string[] } {
  const eSet = new Set(existingExpenseIds);
  const sSet = new Set(existingSettlementIds);
  return {
    duplicateExpenseIds: notebook.expenses.filter((e) => eSet.has(e.id)).map((e) => e.id),
    duplicateSettlementIds: notebook.settlements.filter((s) => sSet.has(s.id)).map((s) => s.id),
  };
}

export function mergeImported(
  notebook: Notebook,
  existingExpenses: Expense[],
  existingSettlements: SettlementPayment[],
): {
  expenses: Expense[];
  settlements: SettlementPayment[];
  addedExpenses: number;
  addedSettlements: number;
} {
  const eIds = new Set(existingExpenses.map((e) => e.id));
  const sIds = new Set(existingSettlements.map((s) => s.id));
  const newExpenses = notebook.expenses.filter((e) => !eIds.has(e.id));
  const newSettlements = notebook.settlements.filter((s) => !sIds.has(s.id));
  return {
    expenses: [...existingExpenses, ...newExpenses],
    settlements: [...existingSettlements, ...newSettlements],
    addedExpenses: newExpenses.length,
    addedSettlements: newSettlements.length,
  };
}

export function formatSummaryText(
  group: Group,
  balances: { memberId: string; name: string; netMinor: number }[],
  transfers: { fromName: string; toName: string; amount: string }[],
  _locale: string,
): string {
  const lines: string[] = [];
  lines.push(`${group.name}`);
  lines.push('');
  for (const b of balances) {
    const status = b.netMinor > 0 ? 'receives' : b.netMinor < 0 ? 'owes' : 'settled';
    lines.push(`${b.name}: ${status} (${b.netMinor})`);
  }
  if (transfers.length > 0) {
    lines.push('');
    for (const t of transfers) {
      lines.push(`${t.fromName} -> ${t.toName}: ${t.amount}`);
    }
  }
  return lines.join('\n');
}
