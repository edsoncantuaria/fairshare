import type { Repository } from './types';
import type { Group, Expense, SettlementPayment, ExchangeRate, GroupRates } from '../domain/types';

export class MemoryRepository implements Repository {
  private groups = new Map<string, Group>();
  private expenses = new Map<string, Expense>();
  private settlements = new Map<string, SettlementPayment>();
  private rates = new Map<string, ExchangeRate>(); // key: groupId::currency

  private rateKey(groupId: string, currency: string): string {
    return `${groupId}::${currency}`;
  }

  async listGroups(): Promise<Group[]> {
    return [...this.groups.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getGroup(id: string): Promise<Group | null> {
    return this.groups.get(id) ?? null;
  }

  async saveGroup(group: Group): Promise<void> {
    this.groups.set(group.id, { ...group, members: group.members.map((m) => ({ ...m })) });
  }

  async deleteGroup(id: string): Promise<void> {
    this.groups.delete(id);
    for (const [k, e] of this.expenses) if (e.groupId === id) this.expenses.delete(k);
    for (const [k, s] of this.settlements) if (s.groupId === id) this.settlements.delete(k);
    for (const [k] of this.rates) if (k.startsWith(`${id}::`)) this.rates.delete(k);
  }

  async listExpenses(groupId: string): Promise<Expense[]> {
    return [...this.expenses.values()]
      .filter((e) => e.groupId === groupId)
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  }

  async getExpense(id: string): Promise<Expense | null> {
    return this.expenses.get(id) ?? null;
  }

  async saveExpense(expense: Expense): Promise<void> {
    this.expenses.set(expense.id, {
      ...expense,
      participantIds: [...expense.participantIds],
      shares: expense.shares.map((s) => ({ ...s })),
    });
  }

  async deleteExpense(id: string): Promise<void> {
    this.expenses.delete(id);
  }

  async listSettlements(groupId: string): Promise<SettlementPayment[]> {
    return [...this.settlements.values()]
      .filter((s) => s.groupId === groupId)
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  }

  async saveSettlement(settlement: SettlementPayment): Promise<void> {
    this.settlements.set(settlement.id, { ...settlement });
  }

  async deleteSettlement(id: string): Promise<void> {
    this.settlements.delete(id);
  }

  async getRates(groupId: string): Promise<GroupRates> {
    const out: GroupRates = {};
    for (const [k, v] of this.rates) {
      if (k.startsWith(`${groupId}::`)) out[v.currency] = { ...v };
    }
    return out;
  }

  async saveRate(groupId: string, rate: ExchangeRate): Promise<void> {
    this.rates.set(this.rateKey(groupId, rate.currency), { ...rate });
  }

  async deleteRate(groupId: string, currency: string): Promise<void> {
    this.rates.delete(this.rateKey(groupId, currency));
  }

  async exportGroupNotebook(groupId: string) {
    const group = await this.getGroup(groupId);
    if (!group) return null;
    return {
      group,
      expenses: await this.listExpenses(groupId),
      settlements: await this.listSettlements(groupId),
      rates: await this.getRates(groupId),
    };
  }

  async importNotebookData(data: {
    group: Group;
    expenses: Expense[];
    settlements: SettlementPayment[];
    rates: ExchangeRate[];
  }): Promise<void> {
    await this.saveGroup(data.group);
    for (const e of data.expenses) await this.saveExpense(e);
    for (const s of data.settlements) await this.saveSettlement(s);
    for (const r of data.rates) await this.saveRate(data.group.id, r);
  }
}
