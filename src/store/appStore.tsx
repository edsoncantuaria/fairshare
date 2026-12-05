import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Group, Expense, SettlementPayment, ExchangeRate, GroupRates } from '../domain/types';
import type { Repository } from '../storage/types';
import { MemoryRepository } from '../storage/memoryRepository';
import { getRepository } from '../storage';
import { createId, nowIso } from '../domain/id';

interface AppState {
  ready: boolean;
  groups: Group[];
  // cache per group
  expensesByGroup: Record<string, Expense[]>;
  settlementsByGroup: Record<string, SettlementPayment[]>;
  ratesByGroup: Record<string, GroupRates>;
}

interface AppActions {
  refreshGroups: () => Promise<void>;
  loadGroup: (groupId: string) => Promise<void>;
  createGroup: (name: string, baseCurrency: string, memberNames: string[]) => Promise<Group>;
  updateGroup: (group: Group) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  saveExpense: (expense: Expense) => Promise<void>;
  deleteExpense: (expenseId: string, groupId: string) => Promise<void>;
  saveSettlement: (settlement: SettlementPayment) => Promise<void>;
  deleteSettlement: (settlementId: string, groupId: string) => Promise<void>;
  saveRate: (groupId: string, rate: ExchangeRate) => Promise<void>;
  deleteRate: (groupId: string, currency: string) => Promise<void>;
  importNotebook: (data: {
    group: Group;
    expenses: Expense[];
    settlements: SettlementPayment[];
    rates: ExchangeRate[];
  }) => Promise<void>;
  getRepo: () => Repository;
}

interface AppContextValue extends AppState, AppActions {}

const AppContext = createContext<AppContextValue | null>(null);

const MEMBER_COLORS = [
  '#2E6F5E',
  '#C85A32',
  '#D98A3C',
  '#5B7B8A',
  '#7A6A9A',
  '#8A6A5A',
  '#4F7A5A',
  '#A05A6A',
];

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [repo, setRepo] = useState<Repository>(new MemoryRepository());
  const [ready, setReady] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [expensesByGroup, setExpensesByGroup] = useState<Record<string, Expense[]>>({});
  const [settlementsByGroup, setSettlementsByGroup] = useState<Record<string, SettlementPayment[]>>(
    {},
  );
  const [ratesByGroup, setRatesByGroup] = useState<Record<string, GroupRates>>({});

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const r = await getRepository();
      if (!mounted) return;
      setRepo(r);
      const gs = await r.listGroups();
      if (!mounted) return;
      setGroups(gs);
      setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const refreshGroups = useCallback(async () => {
    setGroups(await repo.listGroups());
  }, [repo]);

  const loadGroup = useCallback(
    async (groupId: string) => {
      const [expenses, settlements, rates] = await Promise.all([
        repo.listExpenses(groupId),
        repo.listSettlements(groupId),
        repo.getRates(groupId),
      ]);
      setExpensesByGroup((s) => ({ ...s, [groupId]: expenses }));
      setSettlementsByGroup((s) => ({ ...s, [groupId]: settlements }));
      setRatesByGroup((s) => ({ ...s, [groupId]: rates }));
    },
    [repo],
  );

  const createGroup = useCallback(
    async (name: string, baseCurrency: string, memberNames: string[]) => {
      const ts = nowIso();
      const group: Group = {
        id: createId(),
        name,
        baseCurrency,
        members: memberNames.map((n, i) => ({
          id: createId(),
          name: n,
          color: MEMBER_COLORS[i % MEMBER_COLORS.length],
        })),
        createdAt: ts,
        updatedAt: ts,
      };
      await repo.saveGroup(group);
      await refreshGroups();
      return group;
    },
    [repo, refreshGroups],
  );

  const updateGroup = useCallback(
    async (group: Group) => {
      await repo.saveGroup({ ...group, updatedAt: nowIso() });
      await refreshGroups();
    },
    [repo, refreshGroups],
  );

  const deleteGroup = useCallback(
    async (groupId: string) => {
      await repo.deleteGroup(groupId);
      await refreshGroups();
    },
    [repo, refreshGroups],
  );

  const saveExpense = useCallback(
    async (expense: Expense) => {
      await repo.saveExpense(expense);
      await loadGroup(expense.groupId);
    },
    [repo, loadGroup],
  );

  const deleteExpense = useCallback(
    async (expenseId: string, groupId: string) => {
      await repo.deleteExpense(expenseId);
      await loadGroup(groupId);
    },
    [repo, loadGroup],
  );

  const saveSettlement = useCallback(
    async (settlement: SettlementPayment) => {
      await repo.saveSettlement(settlement);
      await loadGroup(settlement.groupId);
    },
    [repo, loadGroup],
  );

  const deleteSettlement = useCallback(
    async (settlementId: string, groupId: string) => {
      await repo.deleteSettlement(settlementId);
      await loadGroup(groupId);
    },
    [repo, loadGroup],
  );

  const saveRate = useCallback(
    async (groupId: string, rate: ExchangeRate) => {
      await repo.saveRate(groupId, rate);
      await loadGroup(groupId);
    },
    [repo, loadGroup],
  );

  const deleteRate = useCallback(
    async (groupId: string, currency: string) => {
      await repo.deleteRate(groupId, currency);
      await loadGroup(groupId);
    },
    [repo, loadGroup],
  );

  const importNotebook = useCallback(
    async (data: {
      group: Group;
      expenses: Expense[];
      settlements: SettlementPayment[];
      rates: ExchangeRate[];
    }) => {
      await repo.importNotebookData(data);
      await refreshGroups();
      await loadGroup(data.group.id);
    },
    [repo, refreshGroups, loadGroup],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      groups,
      expensesByGroup,
      settlementsByGroup,
      ratesByGroup,
      refreshGroups,
      loadGroup,
      createGroup,
      updateGroup,
      deleteGroup,
      saveExpense,
      deleteExpense,
      saveSettlement,
      deleteSettlement,
      saveRate,
      deleteRate,
      importNotebook,
      getRepo: () => repo,
    }),
    [
      ready,
      groups,
      expensesByGroup,
      settlementsByGroup,
      ratesByGroup,
      refreshGroups,
      loadGroup,
      createGroup,
      updateGroup,
      deleteGroup,
      saveExpense,
      deleteExpense,
      saveSettlement,
      deleteSettlement,
      saveRate,
      deleteRate,
      importNotebook,
      repo,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used within AppStoreProvider');
  return ctx;
}
