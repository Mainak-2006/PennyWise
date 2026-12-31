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

import {
  createAccount,
  loadAccounts,
  persistAccounts,
  type Account,
  type NewAccount,
} from '@services/accounts';
import type { BalanceDelta } from '@services/transactions';

export type AccountPatch = Partial<Pick<Account, 'name' | 'type' | 'balance'>>;

type AccountsContextValue = {
  accounts: Account[];
  loading: boolean;
  getAccount: (id: string) => Account | undefined;
  addAccount: (input: NewAccount) => Promise<Account>;
  updateAccount: (id: string, patch: AccountPatch) => Promise<void>;
  applyBalanceDeltas: (deltas: BalanceDelta[]) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
};

const AccountsContext = createContext<AccountsContextValue | null>(null);

export function AccountsProvider({ children }: PropsWithChildren) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const accountsRef = useRef<Account[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void loadAccounts().then((stored) => {
      if (!mounted) return;
      accountsRef.current = stored;
      setAccounts(stored);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  /** Applies an update optimistically and rolls back if persistence fails. */
  const commit = useCallback(async (updated: Account[]) => {
    const previous = accountsRef.current;
    accountsRef.current = updated;
    setAccounts(updated);
    try {
      await persistAccounts(updated);
    } catch {
      accountsRef.current = previous;
      setAccounts(previous);
      throw new Error('Unable to save accounts');
    }
  }, []);

  const getAccount = useCallback(
    (id: string) => accounts.find((account) => account.id === id),
    [accounts]
  );

  const addAccount = useCallback(
    async (input: NewAccount) => {
      const account = createAccount(input);
      await commit([account, ...accountsRef.current]);
      return account;
    },
    [commit]
  );

  const updateAccount = useCallback(
    async (id: string, patch: AccountPatch) => {
      const updated = accountsRef.current.map((account) =>
        account.id === id ? { ...account, ...patch, updatedAt: new Date().toISOString() } : account
      );
      await commit(updated);
    },
    [commit]
  );

  const applyBalanceDeltas = useCallback(
    async (deltas: BalanceDelta[]) => {
      const changes = new Map<string, number>();
      for (const { accountId, delta } of deltas) {
        changes.set(accountId, (changes.get(accountId) ?? 0) + delta);
      }

      const updated = accountsRef.current.map((account) => {
        const change = changes.get(account.id);
        if (!change) return account;
        return {
          ...account,
          balance: account.balance + change,
          updatedAt: new Date().toISOString(),
        };
      });

      await commit(updated);
    },
    [commit]
  );

  const deleteAccount = useCallback(
    async (id: string) => {
      await commit(accountsRef.current.filter((account) => account.id !== id));
    },
    [commit]
  );

  const value = useMemo(
    () => ({
      accounts,
      loading,
      getAccount,
      addAccount,
      updateAccount,
      applyBalanceDeltas,
      deleteAccount,
    }),
    [accounts, loading, getAccount, addAccount, updateAccount, applyBalanceDeltas, deleteAccount]
  );

  return <AccountsContext.Provider value={value}>{children}</AccountsContext.Provider>;
}

export function useAccounts(): AccountsContextValue {
  const context = useContext(AccountsContext);
  if (!context) {
    throw new Error('useAccounts must be used within AccountsProvider');
  }
  return context;
}
