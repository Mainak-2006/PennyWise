import AsyncStorage from '@react-native-async-storage/async-storage';

import { getMonthKey } from '@services/analytics';
import { CATEGORIES, type Transaction } from '@services/transactions';

export type BudgetProgress = {
  budget: Budget;
  spent: number;
  remaining: number;
  percent: number;
  overBudget: boolean;
};

export const BUDGETS_STORAGE_KEY = 'pennywise_budgets';
export const BUDGET_CATEGORIES = CATEGORIES.expense;

export type Budget = {
  id: string;
  category: string;
  limit: number;
  createdAt: string;
  updatedAt: string;
};

export type NewBudget = Pick<Budget, 'category' | 'limit'>;

export function isBudgetCategory(category: string): boolean {
  return BUDGET_CATEGORIES.includes(category);
}

export function createBudget(input: NewBudget): Budget {
  const now = new Date().toISOString();
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category: input.category,
    limit: input.limit,
    createdAt: now,
    updatedAt: now,
  };
}

export async function loadBudgets(): Promise<Budget[]> {
  try {
    const raw = await AsyncStorage.getItem(BUDGETS_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is Budget =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.category === 'string' &&
        isBudgetCategory(item.category) &&
        typeof item.limit === 'number' &&
        Number.isFinite(item.limit) &&
        item.limit > 0 &&
        typeof item.createdAt === 'string' &&
        typeof item.updatedAt === 'string'
    );
  } catch {
    return [];
  }
}

export async function persistBudgets(budgets: Budget[]): Promise<void> {
  await AsyncStorage.setItem(BUDGETS_STORAGE_KEY, JSON.stringify(budgets));
}

export function getBudgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  month: string
): BudgetProgress[] {
  return budgets
    .map((budget) => {
      const spent = transactions
        .filter(
          (item) =>
            item.type === 'expense' &&
            getMonthKey(item.date) === month &&
            (item.category || 'Other') === budget.category
        )
        .reduce((sum, item) => sum + item.amount, 0);

      return {
        budget,
        spent,
        remaining: budget.limit - spent,
        percent: budget.limit > 0 ? (spent / budget.limit) * 100 : 0,
        overBudget: spent > budget.limit,
      };
    })
    .sort((a, b) => b.percent - a.percent);
}
