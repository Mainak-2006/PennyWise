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

import {
  applyDueAutoContributions,
  buildAutoSaveConfig,
  mergeAutoSaveConfig,
  type AutoSaveInput,
} from '@services/autoSave';
import {
  createGoal,
  loadGoals,
  persistGoals,
  type Goal,
  type GoalDraft,
  type GoalPatch,
} from '@services/goals';
import { todayISODate } from '@services/transactions';

export type { GoalPatch };

type AutoContributionNotice = { count: number; total: number };

type GoalsContextValue = {
  goals: Goal[];
  loading: boolean;
  getGoal: (id: string) => Goal | undefined;
  addGoal: (input: GoalDraft) => Promise<Goal>;
  updateGoal: (id: string, patch: GoalPatch) => Promise<void>;
  adjustGoalSavings: (id: string, delta: number) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  setAutoSave: (id: string, input: AutoSaveInput | null) => Promise<void>;
  syncAutoContributions: () => Promise<void>;
  autoNotice: AutoContributionNotice | null;
  clearAutoNotice: () => void;
};

const GoalsContext = createContext<GoalsContextValue | null>(null);

export function GoalsProvider({ children }: PropsWithChildren) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const goalsRef = useRef<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const hydratedRef = useRef(false);
  const syncingRef = useRef(false);
  const [autoNotice, setAutoNotice] = useState<AutoContributionNotice | null>(null);

  const commit = useCallback(async (updated: Goal[]) => {
    const previous = goalsRef.current;
    goalsRef.current = updated;
    setGoals(updated);
    try {
      await persistGoals(updated);
    } catch {
      goalsRef.current = previous;
      setGoals(previous);
      throw new Error('Unable to save goals');
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    void loadGoals().then((stored) => {
      if (!mounted) return;
      const result = applyDueAutoContributions(stored, todayISODate());
      goalsRef.current = stored;
      setGoals(stored);
      setLoading(false);
      hydratedRef.current = true;
      if (result.count > 0) {
        void commit(result.goals)
          .then(() => {
            if (mounted) setAutoNotice({ count: result.count, total: result.total });
          })
          .catch(() => {});
      }
    });

    return () => {
      mounted = false;
    };
  }, [commit]);

  const syncAutoContributions = useCallback(async () => {
    if (!hydratedRef.current || syncingRef.current) return;
    syncingRef.current = true;
    try {
      const result = applyDueAutoContributions(goalsRef.current, todayISODate());
      if (result.count > 0) {
        await commit(result.goals);
        setAutoNotice({ count: result.count, total: result.total });
      }
    } catch {
      // Background sync failures leave stored goals unchanged; retry on next foreground.
    } finally {
      syncingRef.current = false;
    }
  }, [commit]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') void syncAutoContributions();
    });
    return () => subscription.remove();
  }, [syncAutoContributions]);

  const getGoal = useCallback((id: string) => goals.find((goal) => goal.id === id), [goals]);

  const addGoal = useCallback(
    async (input: GoalDraft) => {
      const today = todayISODate();
      const autoSave = input.autoSave ? buildAutoSaveConfig(input.autoSave, today) : undefined;
      const goal = createGoal({ ...input, autoSave });
      const result = applyDueAutoContributions([goal, ...goalsRef.current], today);
      await commit(result.goals);
      if (result.count > 0) setAutoNotice({ count: result.count, total: result.total });
      return result.goals.find((item) => item.id === goal.id) ?? goal;
    },
    [commit]
  );

  const updateGoal = useCallback(
    async (id: string, patch: GoalPatch) => {
      const today = todayISODate();
      const updated = goalsRef.current.map((goal) => {
        if (goal.id !== id) return goal;
        const { autoSave, ...fields } = patch;
        const nextAutoSave = autoSave
          ? mergeAutoSaveConfig(goal.autoSave, autoSave, today)
          : goal.autoSave;
        return {
          ...goal,
          ...fields,
          autoSave: nextAutoSave,
          updatedAt: new Date().toISOString(),
        };
      });
      const result = applyDueAutoContributions(updated, today);
      await commit(result.goals);
      if (result.count > 0) setAutoNotice({ count: result.count, total: result.total });
    },
    [commit]
  );

  const adjustGoalSavings = useCallback(
    async (id: string, delta: number) => {
      const updated = goalsRef.current.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              savedAmount: Math.max(0, goal.savedAmount + delta),
              updatedAt: new Date().toISOString(),
            }
          : goal
      );
      await commit(updated);
    },
    [commit]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      await commit(goalsRef.current.filter((goal) => goal.id !== id));
    },
    [commit]
  );

  const setAutoSave = useCallback(
    async (id: string, input: AutoSaveInput | null) => {
      const today = todayISODate();
      const updated = goalsRef.current.map((goal) => {
        if (goal.id !== id) return goal;
        let nextAutoSave = goal.autoSave;
        if (input === null) {
          nextAutoSave = goal.autoSave ? { ...goal.autoSave, enabled: false } : undefined;
        } else {
          nextAutoSave = mergeAutoSaveConfig(goal.autoSave, input, today);
        }
        return {
          ...goal,
          autoSave: nextAutoSave,
          updatedAt: new Date().toISOString(),
        };
      });
      const result = applyDueAutoContributions(updated, today);
      await commit(result.goals);
      if (result.count > 0) setAutoNotice({ count: result.count, total: result.total });
    },
    [commit]
  );

  const clearAutoNotice = useCallback(() => setAutoNotice(null), []);

  const value = useMemo(
    () => ({
      goals,
      loading,
      getGoal,
      addGoal,
      updateGoal,
      adjustGoalSavings,
      deleteGoal,
      setAutoSave,
      syncAutoContributions,
      autoNotice,
      clearAutoNotice,
    }),
    [
      goals,
      loading,
      getGoal,
      addGoal,
      updateGoal,
      adjustGoalSavings,
      deleteGoal,
      setAutoSave,
      syncAutoContributions,
      autoNotice,
      clearAutoNotice,
    ]
  );

  return <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>;
}

export function useGoals(): GoalsContextValue {
  const context = useContext(GoalsContext);
  if (!context) {
    throw new Error('useGoals must be used within GoalsProvider');
  }
  return context;
}
