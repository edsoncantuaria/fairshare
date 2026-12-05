import type { SQLiteDatabase } from 'expo-sqlite';
import type { Repository } from './types';
import type { Group, Expense, SettlementPayment, ExchangeRate, GroupRates } from '../domain/types';

export class SqliteRepository implements Repository {
  constructor(private db: SQLiteDatabase) {}

  async init(): Promise<void> {
    await this.db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS groups (
        id TEXT PRIMARY KEY NOT NULL,
        data TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY NOT NULL,
        groupId TEXT NOT NULL,
        date TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        data TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_expenses_group ON expenses(groupId);
      CREATE TABLE IF NOT EXISTS settlements (
        id TEXT PRIMARY KEY NOT NULL,
        groupId TEXT NOT NULL,
        date TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        data TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_settlements_group ON settlements(groupId);
      CREATE TABLE IF NOT EXISTS rates (
        groupId TEXT NOT NULL,
        currency TEXT NOT NULL,
        data TEXT NOT NULL,
        PRIMARY KEY (groupId, currency)
      );
    `);
  }

  async listGroups(): Promise<Group[]> {
    const rows = await this.db.getAllAsync<{ data: string }>(
      'SELECT data FROM groups ORDER BY updatedAt DESC',
    );
    return rows.map((r) => JSON.parse(r.data) as Group);
  }
  async getGroup(id: string): Promise<Group | null> {
    const row = await this.db.getFirstAsync<{ data: string }>(
      'SELECT data FROM groups WHERE id = ?',
      [id],
    );
    return row ? (JSON.parse(row.data) as Group) : null;
  }
  async saveGroup(group: Group): Promise<void> {
    await this.db.runAsync('INSERT OR REPLACE INTO groups (id, data, updatedAt) VALUES (?, ?, ?)', [
      group.id,
      JSON.stringify(group),
      group.updatedAt,
    ]);
  }
  async deleteGroup(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM groups WHERE id = ?', [id]);
    await this.db.runAsync('DELETE FROM expenses WHERE groupId = ?', [id]);
    await this.db.runAsync('DELETE FROM settlements WHERE groupId = ?', [id]);
    await this.db.runAsync('DELETE FROM rates WHERE groupId = ?', [id]);
  }

  async listExpenses(groupId: string): Promise<Expense[]> {
    const rows = await this.db.getAllAsync<{ data: string }>(
      'SELECT data FROM expenses WHERE groupId = ? ORDER BY date ASC, createdAt ASC',
      [groupId],
    );
    return rows.map((r) => JSON.parse(r.data) as Expense);
  }
  async getExpense(id: string): Promise<Expense | null> {
    const row = await this.db.getFirstAsync<{ data: string }>(
      'SELECT data FROM expenses WHERE id = ?',
      [id],
    );
    return row ? (JSON.parse(row.data) as Expense) : null;
  }
  async saveExpense(expense: Expense): Promise<void> {
    await this.db.runAsync(
      'INSERT OR REPLACE INTO expenses (id, groupId, date, createdAt, data) VALUES (?, ?, ?, ?, ?)',
      [expense.id, expense.groupId, expense.date, expense.createdAt, JSON.stringify(expense)],
    );
  }
  async deleteExpense(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM expenses WHERE id = ?', [id]);
  }

  async listSettlements(groupId: string): Promise<SettlementPayment[]> {
    const rows = await this.db.getAllAsync<{ data: string }>(
      'SELECT data FROM settlements WHERE groupId = ? ORDER BY date ASC, createdAt ASC',
      [groupId],
    );
    return rows.map((r) => JSON.parse(r.data) as SettlementPayment);
  }
  async saveSettlement(settlement: SettlementPayment): Promise<void> {
    await this.db.runAsync(
      'INSERT OR REPLACE INTO settlements (id, groupId, date, createdAt, data) VALUES (?, ?, ?, ?, ?)',
      [
        settlement.id,
        settlement.groupId,
        settlement.date,
        settlement.createdAt,
        JSON.stringify(settlement),
      ],
    );
  }
  async deleteSettlement(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM settlements WHERE id = ?', [id]);
  }

  async getRates(groupId: string): Promise<GroupRates> {
    const rows = await this.db.getAllAsync<{ currency: string; data: string }>(
      'SELECT currency, data FROM rates WHERE groupId = ?',
      [groupId],
    );
    const out: GroupRates = {};
    for (const r of rows) out[r.currency] = JSON.parse(r.data) as ExchangeRate;
    return out;
  }
  async saveRate(groupId: string, rate: ExchangeRate): Promise<void> {
    await this.db.runAsync(
      'INSERT OR REPLACE INTO rates (groupId, currency, data) VALUES (?, ?, ?)',
      [groupId, rate.currency, JSON.stringify(rate)],
    );
  }
  async deleteRate(groupId: string, currency: string): Promise<void> {
    await this.db.runAsync('DELETE FROM rates WHERE groupId = ? AND currency = ?', [
      groupId,
      currency,
    ]);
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
