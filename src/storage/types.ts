import type { Group, Expense, SettlementPayment, ExchangeRate, GroupRates } from '../domain/types';

export interface Repository {
  listGroups(): Promise<Group[]>;
  getGroup(id: string): Promise<Group | null>;
  saveGroup(group: Group): Promise<void>;
  deleteGroup(id: string): Promise<void>;

  listExpenses(groupId: string): Promise<Expense[]>;
  getExpense(id: string): Promise<Expense | null>;
  saveExpense(expense: Expense): Promise<void>;
  deleteExpense(id: string): Promise<void>;

  listSettlements(groupId: string): Promise<SettlementPayment[]>;
  saveSettlement(settlement: SettlementPayment): Promise<void>;
  deleteSettlement(id: string): Promise<void>;

  getRates(groupId: string): Promise<GroupRates>;
  saveRate(groupId: string, rate: ExchangeRate): Promise<void>;
  deleteRate(groupId: string, currency: string): Promise<void>;

  exportGroupNotebook(groupId: string): Promise<{
    group: Group;
    expenses: Expense[];
    settlements: SettlementPayment[];
    rates: GroupRates;
  } | null>;

  importNotebookData(data: {
    group: Group;
    expenses: Expense[];
    settlements: SettlementPayment[];
    rates: ExchangeRate[];
  }): Promise<void>;
}
