import {
  AUTO_SAVE_FREQUENCY_LABELS,
  AUTO_SAVE_FREQUENCIES,
  isAutoSaveFrequency,
  isValidISODate,
  nextAutoSaveDate,
  skipDueDates,
  type AutoSaveFrequency,
} from './autoSave.ts';
import type { NewTransaction, TransactionType } from './transactions';

/**
 * Recurring transaction rules and their due-occurrence scheduler.
 * Uses only pure relative imports so it can run under `node --test`.
 */

export const RECURRING_STORAGE_KEY = 'pennywise_recurring';
export const RECURRING_FREQUENCIES = AUTO_SAVE_FREQUENCIES;
export const RECURRING_FREQUENCY_LABELS = AUTO_SAVE_FREQUENCY_LABELS;
export type RecurringFrequency = AutoSaveFrequency;

export type RecurringRule = {
  id: string;
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId?: string;
  category: string;
  note: string;
  frequency: RecurringFrequency;
  anchorDay: number; // 1-31, keeps the original day-of-month for monthly rules
  nextRunDate: string; // YYYY-MM-DD (local calendar date)
  lastAppliedDate: string; // YYYY-MM-DD or ''
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RecurringDraft = Pick<
  RecurringRule,
  'type' | 'amount' | 'accountId' | 'toAccountId' | 'category' | 'note' | 'frequency' | 'enabled'
> & { startDate?: string };

export type RecurringPatch = Partial<
  Pick<
    RecurringRule,
    'type' | 'amount' | 'accountId' | 'toAccountId' | 'category' | 'note' | 'frequency' | 'enabled'
  >
>;

export type DueOccurrence = {
  ruleId: string;
  dueDate: string;
  transaction: NewTransaction;
};

export type DueRecurringResult = {
  rules: RecurringRule[];
  due: DueOccurrence[];
};

/** Caps how many missed occurrences a single sync will create per rule. */
export const MAX_RECURRING_CATCH_UP = 5;

const RULE_TYPES = ['expense', 'income', 'transfer'] as const;

export function isRecurringType(value: unknown): value is TransactionType {
  return typeof value === 'string' && (RULE_TYPES as readonly string[]).includes(value);
}

export function isValidRecurringRule(value: unknown): value is RecurringRule {
  if (typeof value !== 'object' || value === null) return false;
  const rule = value as Record<string, unknown>;
  return (
    typeof rule.id === 'string' &&
    rule.id.trim().length > 0 &&
    isRecurringType(rule.type) &&
    typeof rule.amount === 'number' &&
    Number.isFinite(rule.amount) &&
    rule.amount > 0 &&
    typeof rule.accountId === 'string' &&
    rule.accountId.trim().length > 0 &&
    (rule.toAccountId === undefined ||
      (typeof rule.toAccountId === 'string' && rule.toAccountId.trim().length > 0)) &&
    typeof rule.category === 'string' &&
    typeof rule.note === 'string' &&
    isAutoSaveFrequency(rule.frequency) &&
    typeof rule.anchorDay === 'number' &&
    Number.isInteger(rule.anchorDay) &&
    rule.anchorDay >= 1 &&
    rule.anchorDay <= 31 &&
    isValidISODate(rule.nextRunDate) &&
    (rule.lastAppliedDate === '' || isValidISODate(rule.lastAppliedDate)) &&
    typeof rule.enabled === 'boolean' &&
    typeof rule.createdAt === 'string' &&
    typeof rule.updatedAt === 'string'
  );
}

export function makeRecurringTransactionId(ruleId: string, dueDate: string): string {
  return `rec-${ruleId}-${dueDate}`;
}

function anchorDayFor(today: string): number {
  return Number(today.slice(8, 10)) || 1;
}

export function createRecurringRule(input: RecurringDraft, today: string): RecurringRule {
  const startDate = isValidISODate(input.startDate) ? input.startDate : today;
  const now = new Date().toISOString();
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: input.type,
    amount: input.amount,
    accountId: input.accountId,
    toAccountId: input.type === 'transfer' ? input.toAccountId : undefined,
    category: input.type === 'transfer' ? '' : input.category,
    note: input.note.trim(),
    frequency: input.frequency,
    anchorDay: anchorDayFor(startDate),
    nextRunDate: startDate,
    lastAppliedDate: '',
    enabled: input.enabled,
    createdAt: now,
    updatedAt: now,
  };
}

/** Re-anchors the schedule when enabling or changing frequency; otherwise keeps the cadence. */
export function updateRecurringRule(
  rule: RecurringRule,
  patch: RecurringPatch,
  today: string
): RecurringRule {
  const nextType = patch.type ?? rule.type;
  const next: RecurringRule = {
    ...rule,
    amount: patch.amount ?? rule.amount,
    type: nextType,
    accountId: patch.accountId ?? rule.accountId,
    toAccountId: nextType === 'transfer' ? (patch.toAccountId ?? rule.toAccountId) : undefined,
    category: nextType === 'transfer' ? '' : (patch.category ?? rule.category),
    note: patch.note !== undefined ? patch.note.trim() : rule.note,
    frequency: patch.frequency ?? rule.frequency,
    enabled: patch.enabled ?? rule.enabled,
    updatedAt: new Date().toISOString(),
  };

  const reanchor =
    (!rule.enabled && patch.enabled === true) ||
    (patch.frequency !== undefined && patch.frequency !== rule.frequency);

  if (reanchor) {
    next.anchorDay = anchorDayFor(today);
    next.nextRunDate = today;
    next.lastAppliedDate = '';
  }

  return next;
}

/**
 * Computes due occurrences and advances each rule's schedule.
 * `existingIds` and `validAccountIds` provide idempotency and protect against orphaned rules.
 */
export function getDueRecurringTransactions(
  rules: readonly RecurringRule[],
  today: string,
  options: {
    existingIds?: ReadonlySet<string>;
    validAccountIds?: ReadonlySet<string>;
  } = {}
): DueRecurringResult {
  if (!isValidISODate(today)) return { rules: [...rules], due: [] };

  const due: DueOccurrence[] = [];
  const updatedRules = rules.map((rule) => {
    if (
      !rule.enabled ||
      rule.amount <= 0 ||
      !isValidISODate(rule.nextRunDate) ||
      (options.validAccountIds &&
        (!options.validAccountIds.has(rule.accountId) ||
          (rule.type === 'transfer' &&
            (!rule.toAccountId || !options.validAccountIds.has(rule.toAccountId)))))
    ) {
      return rule;
    }

    let nextRunDate = rule.nextRunDate;
    let lastAppliedDate = rule.lastAppliedDate;
    let applied = 0;

    while (nextRunDate <= today && applied < MAX_RECURRING_CATCH_UP) {
      const id = makeRecurringTransactionId(rule.id, nextRunDate);
      if (!options.existingIds?.has(id)) {
        due.push({
          ruleId: rule.id,
          dueDate: nextRunDate,
          transaction: {
            id,
            type: rule.type,
            amount: rule.amount,
            accountId: rule.accountId,
            toAccountId: rule.type === 'transfer' ? rule.toAccountId : undefined,
            category: rule.type === 'transfer' ? '' : rule.category,
            note: rule.note,
            date: nextRunDate,
          },
        });
      }
      applied += 1;
      lastAppliedDate = nextRunDate;
      nextRunDate = nextAutoSaveDate(nextRunDate, rule.frequency, rule.anchorDay);
    }

    // Skip any remaining backlog so old dates never bunch up on the next launch.
    if (nextRunDate <= today) {
      nextRunDate = skipDueDates(nextRunDate, today, rule.frequency, rule.anchorDay);
    }

    if (applied === 0) return rule;
    return { ...rule, nextRunDate, lastAppliedDate };
  });

  return { rules: updatedRules, due };
}

async function getAsyncStorage() {
  const mod = await import('@react-native-async-storage/async-storage');
  return (mod.default ?? mod) as {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
  };
}

export async function loadRecurringRules(): Promise<RecurringRule[]> {
  try {
    const AsyncStorage = await getAsyncStorage();
    const raw = await AsyncStorage.getItem(RECURRING_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecurringRule);
  } catch {
    return [];
  }
}

export async function persistRecurringRules(rules: RecurringRule[]): Promise<void> {
  const AsyncStorage = await getAsyncStorage();
  await AsyncStorage.setItem(RECURRING_STORAGE_KEY, JSON.stringify(rules));
}
