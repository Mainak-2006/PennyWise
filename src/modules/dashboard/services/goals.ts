import AsyncStorage from '@react-native-async-storage/async-storage';

import { isValidAutoSaveConfig, type AutoSaveConfig, type AutoSaveInput } from './autoSave.ts';
import { isValidISODate } from '@services/transactions';

export const GOALS_STORAGE_KEY = 'pennywise_goals';

export type Goal = {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string; // YYYY-MM-DD or empty
  note: string;
  createdAt: string;
  updatedAt: string;
  autoSave?: AutoSaveConfig;
};

export type NewGoal = Pick<Goal, 'name' | 'targetAmount' | 'savedAmount' | 'targetDate' | 'note'>;
export type GoalDraft = NewGoal & { autoSave?: AutoSaveInput };
export type GoalPatch = Partial<GoalDraft>;

export type GoalProgress = {
  percent: number;
  remaining: number;
  completed: boolean;
};

export function getGoalProgress(goal: Pick<Goal, 'targetAmount' | 'savedAmount'>): GoalProgress {
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
  return {
    percent:
      goal.targetAmount > 0 ? Math.min(100, (goal.savedAmount / goal.targetAmount) * 100) : 0,
    remaining,
    completed: goal.savedAmount >= goal.targetAmount,
  };
}

export function createGoal(input: NewGoal & { autoSave?: AutoSaveConfig }): Goal {
  const now = new Date().toISOString();
  return {
    ...input,
    name: input.name.trim(),
    note: input.note.trim(),
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now,
    updatedAt: now,
  };
}

export async function loadGoals(): Promise<Goal[]> {
  try {
    const raw = await AsyncStorage.getItem(GOALS_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (item): item is Goal =>
          typeof item === 'object' &&
          item !== null &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.targetAmount === 'number' &&
          Number.isFinite(item.targetAmount) &&
          item.targetAmount > 0 &&
          typeof item.savedAmount === 'number' &&
          Number.isFinite(item.savedAmount) &&
          typeof item.targetDate === 'string' &&
          (item.targetDate === '' || isValidISODate(item.targetDate)) &&
          typeof item.note === 'string' &&
          typeof item.createdAt === 'string' &&
          typeof item.updatedAt === 'string'
      )
      .map((goal) => {
        // Keep the goal even if its stored auto-save settings are malformed.
        const autoSave = (goal as { autoSave?: unknown }).autoSave;
        if (autoSave === undefined) return goal;
        return isValidAutoSaveConfig(autoSave) ? goal : { ...goal, autoSave: undefined };
      });
  } catch {
    return [];
  }
}

export async function persistGoals(goals: Goal[]): Promise<void> {
  await AsyncStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
}
