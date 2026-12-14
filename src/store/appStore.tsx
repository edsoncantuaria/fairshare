import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Group,
  Expense,
  SettlementPayment,
  ExchangeRate,
  GroupRates,
  SplitMode,
} from '../domain/types';
import type { Repository } from '../storage/types';
import { MemoryRepository } from '../storage/memoryRepository';
import { getRepository } from '../storage';
import { createId, nowIso } from '../domain/id';
import { MEMBER_PIN_COLORS } from '../theme/theme';

export interface CreateGroupMemberInput {
  name: string;
  color?: string;
  pixKey?: string;
}

export interface CreateGroupOptions {
  startDate?: string;
  endDate?: string;
}

interface AppState {
  ready: boolean;
  groups: Group[];
  expensesByGroup: Record<string, Expense[]>;
  settlementsByGroup: Record<string, SettlementPayment[]>;
  ratesByGroup: Record<string, GroupRates>;
  rememberSplit: boolean;
  lastSplitMode: SplitMode;
}

interface AppActions {
  refreshGroups: () => Promise<void>;
  loadGroup: (groupId: string) => Promise<void>;
  createGroup: (
    name: string,
    baseCurrency: string,
    members: (string | CreateGroupMemberInput)[],
    options?: CreateGroupOptions,
  ) => Promise<Group>;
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
  setRememberSplit: (remember: boolean) => void;
  setLastSplitMode: (mode: SplitMode) => void;
  getRepo: () => Repository;
}

interface AppContextValue extends AppState, AppActions {}

const AppContext = createContext<AppContextValue | null>(null);

const REMEMBER_SPLIT_KEY = 'fairshare_remember_split';
const LAST_SPLIT_MODE_KEY = 'fairshare_last_split_mode';

function readStoredBool(key: string, fallback: boolean): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const v = window.localStorage.getItem(key);
      if (v === '1') return true;
      if (v === '0') return false;
    }
  } catch {
    // ignore
  }
  return fallback;
}

function readStoredSplitMode(): SplitMode {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const v = window.localStorage.getItem(LAST_SPLIT_MODE_KEY);
      if (v === 'equal' || v === 'parts' || v === 'amounts' || v === 'percentages') return v;
    }
  } catch {
    // ignore
  }
  return 'equal';
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [repo, setRepo] = useState<Repository>(new MemoryRepository());
  const [ready, setReady] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [expensesByGroup, setExpensesByGroup] = useState<Record<string, Expense[]>>({});
  const [settlementsByGroup, setSettlementsByGroup] = useState<Record<string, SettlementPayment[]>>(
    {},
  );
  const [ratesByGroup, setRatesByGroup] = useState<Record<string, GroupRates>>({});
  const [rememberSplit, setRememberSplitState] = useState<boolean>(() =>
    readStoredBool(REMEMBER_SPLIT_KEY, true),
  );
  const [lastSplitMode, setLastSplitModeState] = useState<SplitMode>(() => readStoredSplitMode());

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const r = await getRepository();
      if (!mounted) return;
      setRepo(r);
      const gs = await r.listGroups();
      if (!mounted) return;
      setGroups(gs);
      if (gs.length > 0) {
        const loaded = await Promise.all(
          gs.map(async (g) => {
            const [expenses, settlements, rates] = await Promise.all([
              r.listExpenses(g.id),
              r.listSettlements(g.id),
              r.getRates(g.id),
            ]);
            return { id: g.id, expenses, settlements, rates };
          }),
        );
        if (!mounted) return;
        const expMap: Record<string, Expense[]> = {};
        const setMap: Record<string, SettlementPayment[]> = {};
        const rateMap: Record<string, GroupRates> = {};
        for (const item of loaded) {
          expMap[item.id] = item.expenses;
          setMap[item.id] = item.settlements;
          rateMap[item.id] = item.rates;
        }
        setExpensesByGroup(expMap);
        setSettlementsByGroup(setMap);
        setRatesByGroup(rateMap);
      }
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
    async (
      name: string,
      baseCurrency: string,
      members: (string | CreateGroupMemberInput)[],
      options?: CreateGroupOptions,
    ) => {
      const ts = nowIso();
      const group: Group = {
        id: createId(),
        name,
        startDate: options?.startDate || undefined,
        endDate: options?.endDate || undefined,
        baseCurrency,
        members: members.map((item, i) => {
          const parsed = typeof item === 'string' ? { name: item } : item;
          const pixKey = parsed.pixKey?.trim() || undefined;
          return {
            id: createId(),
            name: parsed.name,
            color: parsed.color ?? MEMBER_PIN_COLORS[i % MEMBER_PIN_COLORS.length],
            ...(pixKey ? { pixKey } : {}),
          };
        }),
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

  const setRememberSplit = useCallback((remember: boolean) => {
    setRememberSplitState(remember);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(REMEMBER_SPLIT_KEY, remember ? '1' : '0');
      }
    } catch {
      // ignore
    }
  }, []);

  const setLastSplitMode = useCallback((mode: SplitMode) => {
    setLastSplitModeState(mode);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LAST_SPLIT_MODE_KEY, mode);
      }
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      groups,
      expensesByGroup,
      settlementsByGroup,
      ratesByGroup,
      rememberSplit,
      lastSplitMode,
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
      setRememberSplit,
      setLastSplitMode,
      getRepo: () => repo,
    }),
    [
      ready,
      groups,
      expensesByGroup,
      settlementsByGroup,
      ratesByGroup,
      rememberSplit,
      lastSplitMode,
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
      setRememberSplit,
      setLastSplitMode,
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
