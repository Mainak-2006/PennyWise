import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useAccounts } from '@components/ui/AccountsProvider';
import { useTransactions } from '@components/ui/TransactionsProvider';
import {
  createRecurringRule,
  getDueRecurringTransactions,
  loadRecurringRules,
  persistRecurringRules,
  updateRecurringRule,
  type RecurringDraft,
  type RecurringPatch,
  type RecurringRule,
} from '@services/recurring';
import { todayISODate } from '@services/transactions';

export type RecurringNotice = { count: number };

type RecurringContextValue = {
  rules: RecurringRule[];
  loading: boolean;
  getRule: (id: string) => RecurringRule | undefined;
  addRule: (input: RecurringDraft) => Promise<RecurringRule>;
  updateRule: (id: string, patch: RecurringPatch) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  syncDueRules: () => Promise<void>;
  notice: RecurringNotice | null;
  clearNotice: () => void;
};

const RecurringContext = createContext<RecurringContextValue | null>(null);

export function RecurringProvider({ children }: PropsWithChildren) {
  const { transactions, loading: transactionsLoading, addTransaction } = useTransactions();
  const { accounts, loading: accountsLoading } = useAccounts();

  const [rules, setRules] = useState<RecurringRule[]>([]);
  const rulesRef = useRef<RecurringRule[]>([]);
  const [loading, setLoading] = useState(true);
  const hydratedRef = useRef(false);
  const syncingRef = useRef(false);
  const [notice, setNotice] = useState<RecurringNotice | null>(null);

  const commit = useCallback(async (updated: RecurringRule[]) => {
    const previous = rulesRef.current;
    rulesRef.current = updated;
    setRules(updated);
    try {
      await persistRecurringRules(updated);
    } catch {
      rulesRef.current = previous;
      setRules(previous);
      throw new Error('Unable to save recurring rules');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void loadRecurringRules().then((stored) => {
      if (!mounted) return;
      rulesRef.current = stored;
      setRules(stored);
      setLoading(false);
      hydratedRef.current = true;
    });
    return () => {
      mounted = false;
    };
  }, []);

  const syncDueRules = useCallback(async () => {
    if (!hydratedRef.current || syncingRef.current || transactionsLoading || accountsLoading) {
      return;
    }
    syncingRef.current = true;
    try {
      const result = getDueRecurringTransactions(rulesRef.current, todayISODate(), {
        existingIds: new Set(transactions.map((item) => item.id)),
        validAccountIds: new Set(accounts.map((item) => item.id)),
      });

      for (const item of result.due) {
        await addTransaction(item.transaction);
      }

      const changed = result.rules.some((rule, index) => rule !== rulesRef.current[index]);
      if (changed) await commit(result.rules);
      if (result.due.length > 0) setNotice({ count: result.due.length });
    } catch {
      // Background sync failures leave stored rules unchanged; retry on next foreground.
    } finally {
      syncingRef.current = false;
    }
  }, [accounts, accountsLoading, addTransaction, commit, transactions, transactionsLoading]);

  useEffect(() => {
    if (loading || transactionsLoading || accountsLoading) return;
    void syncDueRules();
  }, [loading, transactionsLoading, accountsLoading, syncDueRules]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') void syncDueRules();
    });
    return () => subscription.remove();
  }, [syncDueRules]);

  const getRule = useCallback((id: string) => rules.find((rule) => rule.id === id), [rules]);

  const addRule = useCallback(
    async (input: RecurringDraft) => {
      const rule = createRecurringRule(input, todayISODate());
      await commit([rule, ...rulesRef.current]);
      await syncDueRules();
      return rule;
    },
    [commit, syncDueRules]
  );

  const updateRule = useCallback(
    async (id: string, patch: RecurringPatch) => {
      const today = todayISODate();
      const updated = rulesRef.current.map((rule) =>
        rule.id === id ? updateRecurringRule(rule, patch, today) : rule
      );
      await commit(updated);
      await syncDueRules();
    },
    [commit, syncDueRules]
  );

  const deleteRule = useCallback(
    async (id: string) => {
      await commit(rulesRef.current.filter((rule) => rule.id !== id));
    },
    [commit]
  );

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo(
    () => ({
      rules,
      loading,
      getRule,
      addRule,
      updateRule,
      deleteRule,
      syncDueRules,
      notice,
      clearNotice,
    }),
    [rules, loading, getRule, addRule, updateRule, deleteRule, syncDueRules, notice, clearNotice]
  );

  return <RecurringContext.Provider value={value}>{children}</RecurringContext.Provider>;
}

export function useRecurring(): RecurringContextValue {
  const context = useContext(RecurringContext);
  if (!context) {
    throw new Error('useRecurring must be used within RecurringProvider');
  }
  return context;
}
