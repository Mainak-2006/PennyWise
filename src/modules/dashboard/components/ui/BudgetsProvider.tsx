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
  createBudget,
  loadBudgets,
  persistBudgets,
  type Budget,
  type NewBudget,
} from '@services/budgets';

export type BudgetPatch = Partial<NewBudget>;

type BudgetsContextValue = {
  budgets: Budget[];
  loading: boolean;
  getBudget: (id: string) => Budget | undefined;
  addBudget: (input: NewBudget) => Promise<Budget>;
  updateBudget: (id: string, patch: BudgetPatch) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
};

const BudgetsContext = createContext<BudgetsContextValue | null>(null);

export function BudgetsProvider({ children }: PropsWithChildren) {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const budgetsRef = useRef<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void loadBudgets().then((stored) => {
      if (!mounted) return;
      budgetsRef.current = stored;
      setBudgets(stored);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const commit = useCallback(async (updated: Budget[]) => {
    const previous = budgetsRef.current;
    budgetsRef.current = updated;
    setBudgets(updated);
    try {
      await persistBudgets(updated);
    } catch {
      budgetsRef.current = previous;
      setBudgets(previous);
      throw new Error('Unable to save budgets');
    }
  }, []);

  const getBudget = useCallback(
    (id: string) => budgets.find((budget) => budget.id === id),
    [budgets]
  );

  const addBudget = useCallback(
    async (input: NewBudget) => {
      if (budgetsRef.current.some((budget) => budget.category === input.category)) {
        throw new Error('A budget for this category already exists');
      }
      const budget = createBudget(input);
      await commit([budget, ...budgetsRef.current]);
      return budget;
    },
    [commit]
  );

  const updateBudget = useCallback(
    async (id: string, patch: BudgetPatch) => {
      if (
        patch.category &&
        budgetsRef.current.some((budget) => budget.id !== id && budget.category === patch.category)
      ) {
        throw new Error('A budget for this category already exists');
      }

      const updated = budgetsRef.current.map((budget) =>
        budget.id === id ? { ...budget, ...patch, updatedAt: new Date().toISOString() } : budget
      );
      await commit(updated);
    },
    [commit]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      await commit(budgetsRef.current.filter((budget) => budget.id !== id));
    },
    [commit]
  );

  const value = useMemo(
    () => ({ budgets, loading, getBudget, addBudget, updateBudget, deleteBudget }),
    [budgets, loading, getBudget, addBudget, updateBudget, deleteBudget]
  );

  return <BudgetsContext.Provider value={value}>{children}</BudgetsContext.Provider>;
}

export function useBudgets(): BudgetsContextValue {
  const context = useContext(BudgetsContext);
  if (!context) {
    throw new Error('useBudgets must be used within BudgetsProvider');
  }
  return context;
}
