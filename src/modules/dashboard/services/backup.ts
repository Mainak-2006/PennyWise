import { isValidRecurringRule, RECURRING_STORAGE_KEY, type RecurringRule } from './recurring.ts';

type AsyncStorageLike = {
  multiGet(keys: string[]): Promise<readonly [string, string | null][]>;
  multiSet(entries: [string, string][]): Promise<void>;
  multiRemove(keys: string[]): Promise<void>;
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

async function getAsyncStorage(): Promise<AsyncStorageLike> {
  const mod = await import('@react-native-async-storage/async-storage');
  return (mod.default ?? mod) as unknown as AsyncStorageLike;
}

export const ACCOUNTS_STORAGE_KEY = 'pennywise_accounts';
export const TRANSACTIONS_STORAGE_KEY = 'pennywise_transactions';
export const BUDGETS_STORAGE_KEY = 'pennywise_budgets';
export const GOALS_STORAGE_KEY = 'pennywise_goals';

export const ACCOUNT_TYPES = ['cash', 'bank', 'card', 'savings', 'investment', 'other'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
};

export const TRANSACTION_TYPES = ['expense', 'income', 'transfer'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId?: string;
  category: string;
  note: string;
  date: string;
  createdAt: string;
};

export const BUDGET_CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Health',
  'Entertainment',
  'Other',
] as const;

export type Budget = {
  id: string;
  category: string;
  limit: number;
  createdAt: string;
  updatedAt: string;
};

export type AutoSaveFrequency = 'daily' | 'weekly' | 'monthly';
export type AutoSaveConfig = {
  enabled: boolean;
  amount: number;
  frequency: AutoSaveFrequency;
  nextRunDate: string;
  lastAppliedDate?: string;
  monthAnchorDay?: number;
};

export type Goal = {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
  note: string;
  createdAt: string;
  updatedAt: string;
  autoSave?: AutoSaveConfig;
};

function isAccountType(value: string): value is AccountType {
  return (ACCOUNT_TYPES as readonly string[]).includes(value);
}

function isTransactionType(value: string): value is TransactionType {
  return (TRANSACTION_TYPES as readonly string[]).includes(value);
}

function isBudgetCategory(category: string): boolean {
  return (BUDGET_CATEGORIES as readonly string[]).includes(category);
}

function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${parsed.getFullYear()}-${month}-${day}` === value;
}

function isAutoSaveFrequency(value: unknown): value is AutoSaveFrequency {
  return value === 'daily' || value === 'weekly' || value === 'monthly';
}

function isValidAutoSaveConfig(value: unknown): value is AutoSaveConfig {
  if (typeof value !== 'object' || value === null) return false;
  const config = value as Record<string, unknown>;
  if (typeof config.enabled !== 'boolean') return false;
  if (typeof config.amount !== 'number' || !Number.isFinite(config.amount) || config.amount <= 0) {
    return false;
  }
  if (!isAutoSaveFrequency(config.frequency)) return false;
  if (!isValidISODate(config.nextRunDate)) return false;
  if (config.lastAppliedDate !== undefined && !isValidISODate(config.lastAppliedDate)) return false;
  if (
    config.monthAnchorDay !== undefined &&
    (typeof config.monthAnchorDay !== 'number' ||
      !Number.isInteger(config.monthAnchorDay) ||
      config.monthAnchorDay < 1 ||
      config.monthAnchorDay > 31)
  ) {
    return false;
  }
  return true;
}

export const BACKUP_APP = 'pennywise';
export const BACKUP_SCHEMA_VERSION = 2;
export const LEGACY_BACKUP_SCHEMA_VERSIONS = [1] as const;
export const LAST_BACKUP_AT_KEY = 'pennywise_last_backup_at';

export const BACKUP_DATA_KEYS = [
  ACCOUNTS_STORAGE_KEY,
  TRANSACTIONS_STORAGE_KEY,
  BUDGETS_STORAGE_KEY,
  GOALS_STORAGE_KEY,
  RECURRING_STORAGE_KEY,
] as const;

/** All app-managed AsyncStorage keys removed by "Erase all data". PIN lives in SecureStore. */
export const APP_DATA_KEYS = [...BACKUP_DATA_KEYS, LAST_BACKUP_AT_KEY] as const;

export type BackupDataKey = (typeof BACKUP_DATA_KEYS)[number];

export type BackupData = {
  [ACCOUNTS_STORAGE_KEY]: Account[];
  [TRANSACTIONS_STORAGE_KEY]: Transaction[];
  [BUDGETS_STORAGE_KEY]: Budget[];
  [GOALS_STORAGE_KEY]: Goal[];
  [RECURRING_STORAGE_KEY]: RecurringRule[];
};

export type BackupPayload = {
  app: typeof BACKUP_APP;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  data: BackupData;
};

export type BackupCounts = {
  accounts: number;
  transactions: number;
  budgets: number;
  goals: number;
  recurring: number;
};

export type BackupValidationResult =
  { ok: true; data: BackupData; counts: BackupCounts } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function parseAccount(item: unknown): Account | null {
  if (!isRecord(item)) return null;
  if (
    !isNonEmptyString(item.id) ||
    !isNonEmptyString(item.name) ||
    !isString(item.type) ||
    !isAccountType(item.type) ||
    !isFiniteNumber(item.balance) ||
    !isNonEmptyString(item.currency) ||
    !isString(item.createdAt) ||
    !isString(item.updatedAt)
  ) {
    return null;
  }
  return {
    id: item.id,
    name: item.name,
    type: item.type,
    balance: item.balance,
    currency: item.currency,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function parseTransaction(item: unknown): Transaction | null {
  if (!isRecord(item)) return null;
  if (
    !isNonEmptyString(item.id) ||
    !isString(item.type) ||
    !isTransactionType(item.type) ||
    !isFiniteNumber(item.amount) ||
    item.amount < 0 ||
    !isNonEmptyString(item.accountId) ||
    !isString(item.category) ||
    !isString(item.note) ||
    !isString(item.date) ||
    !isValidISODate(item.date) ||
    !isString(item.createdAt)
  ) {
    return null;
  }

  const toAccountId =
    item.toAccountId === undefined
      ? undefined
      : typeof item.toAccountId === 'string'
        ? item.toAccountId
        : null;
  if (toAccountId === null) return null;

  if (item.type === 'transfer') {
    if (!toAccountId || toAccountId === item.accountId) return null;
  }

  return {
    id: item.id,
    type: item.type,
    amount: item.amount,
    accountId: item.accountId,
    ...(toAccountId ? { toAccountId } : {}),
    category: item.type === 'transfer' ? '' : item.category,
    note: item.note,
    date: item.date,
    createdAt: item.createdAt,
  };
}

function parseBudget(item: unknown): Budget | null {
  if (!isRecord(item)) return null;
  if (
    !isNonEmptyString(item.id) ||
    !isString(item.category) ||
    !isBudgetCategory(item.category) ||
    !isFiniteNumber(item.limit) ||
    item.limit <= 0 ||
    !isString(item.createdAt) ||
    !isString(item.updatedAt)
  ) {
    return null;
  }
  return {
    id: item.id,
    category: item.category,
    limit: item.limit,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function parseGoal(item: unknown): Goal | null {
  if (!isRecord(item)) return null;
  if (
    !isNonEmptyString(item.id) ||
    !isString(item.name) ||
    !isFiniteNumber(item.targetAmount) ||
    item.targetAmount <= 0 ||
    !isFiniteNumber(item.savedAmount) ||
    item.savedAmount < 0 ||
    !isString(item.targetDate) ||
    (item.targetDate !== '' && !isValidISODate(item.targetDate)) ||
    !isString(item.note) ||
    !isString(item.createdAt) ||
    !isString(item.updatedAt)
  ) {
    return null;
  }

  const goal: Goal = {
    id: item.id,
    name: item.name,
    targetAmount: item.targetAmount,
    savedAmount: item.savedAmount,
    targetDate: item.targetDate,
    note: item.note,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };

  const autoSave = item.autoSave;
  if (autoSave !== undefined) {
    if (isValidAutoSaveConfig(autoSave)) {
      goal.autoSave = autoSave;
    }
    // Malformed autoSave is dropped (matches loadGoals behavior) rather than rejecting the backup.
  }

  return goal;
}

function uniqueIds(items: { id: string }[]): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}

export function buildBackupPayload(
  data: BackupData,
  exportedAt = new Date().toISOString()
): BackupPayload {
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt,
    data: {
      [ACCOUNTS_STORAGE_KEY]: data[ACCOUNTS_STORAGE_KEY],
      [TRANSACTIONS_STORAGE_KEY]: data[TRANSACTIONS_STORAGE_KEY],
      [BUDGETS_STORAGE_KEY]: data[BUDGETS_STORAGE_KEY],
      [GOALS_STORAGE_KEY]: data[GOALS_STORAGE_KEY],
      [RECURRING_STORAGE_KEY]: data[RECURRING_STORAGE_KEY],
    },
  };
}

export function parseBackupPayload(raw: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  return validateBackupPayload(parsed);
}

export function validateBackupPayload(value: unknown): BackupValidationResult {
  if (!isRecord(value)) {
    return { ok: false, error: 'Backup file format is not recognized.' };
  }
  if (value.app !== BACKUP_APP) {
    return { ok: false, error: 'This file is not a PennyWise backup.' };
  }
  const isLegacyV1 = LEGACY_BACKUP_SCHEMA_VERSIONS.includes(
    value.schemaVersion as (typeof LEGACY_BACKUP_SCHEMA_VERSIONS)[number]
  );
  if (value.schemaVersion !== BACKUP_SCHEMA_VERSION && !isLegacyV1) {
    return { ok: false, error: 'This backup version is not supported by this app.' };
  }
  if (!isRecord(value.data)) {
    return { ok: false, error: 'Backup data is missing or invalid.' };
  }

  const rawAccounts = value.data[ACCOUNTS_STORAGE_KEY];
  const rawTransactions = value.data[TRANSACTIONS_STORAGE_KEY];
  const rawBudgets = value.data[BUDGETS_STORAGE_KEY];
  const rawGoals = value.data[GOALS_STORAGE_KEY];
  const rawRecurring = value.data[RECURRING_STORAGE_KEY];

  if (
    !Array.isArray(rawAccounts) ||
    !Array.isArray(rawTransactions) ||
    !Array.isArray(rawBudgets) ||
    !Array.isArray(rawGoals) ||
    (!isLegacyV1 && !Array.isArray(rawRecurring))
  ) {
    return { ok: false, error: 'Backup data is missing one or more required sections.' };
  }

  const accounts: Account[] = [];
  for (const item of rawAccounts) {
    const parsed = parseAccount(item);
    if (!parsed) return { ok: false, error: 'An account entry in this backup is invalid.' };
    accounts.push(parsed);
  }
  if (!uniqueIds(accounts)) return { ok: false, error: 'Backup contains duplicate account IDs.' };

  const accountIds = new Set(accounts.map((a) => a.id));

  const transactions: Transaction[] = [];
  for (const item of rawTransactions) {
    const parsed = parseTransaction(item);
    if (!parsed) return { ok: false, error: 'A transaction entry in this backup is invalid.' };
    if (!accountIds.has(parsed.accountId)) {
      return {
        ok: false,
        error: 'A transaction references an account that is missing from the backup.',
      };
    }
    if (parsed.toAccountId && !accountIds.has(parsed.toAccountId)) {
      return {
        ok: false,
        error: 'A transfer references an account that is missing from the backup.',
      };
    }
    transactions.push(parsed);
  }
  if (!uniqueIds(transactions))
    return { ok: false, error: 'Backup contains duplicate transaction IDs.' };

  const budgets: Budget[] = [];
  for (const item of rawBudgets) {
    const parsed = parseBudget(item);
    if (!parsed) return { ok: false, error: 'A budget entry in this backup is invalid.' };
    budgets.push(parsed);
  }
  if (!uniqueIds(budgets)) return { ok: false, error: 'Backup contains duplicate budget IDs.' };
  const budgetCategories = new Set<string>();
  for (const budget of budgets) {
    if (budgetCategories.has(budget.category)) {
      return { ok: false, error: 'Backup contains duplicate budget categories.' };
    }
    budgetCategories.add(budget.category);
  }

  const goals: Goal[] = [];
  for (const item of rawGoals) {
    const parsed = parseGoal(item);
    if (!parsed) return { ok: false, error: 'A goal entry in this backup is invalid.' };
    goals.push(parsed);
  }
  if (!uniqueIds(goals)) return { ok: false, error: 'Backup contains duplicate goal IDs.' };

  const recurring: RecurringRule[] = [];
  if (Array.isArray(rawRecurring)) {
    for (const item of rawRecurring) {
      const parsed: unknown = item;
      if (!isValidRecurringRule(parsed)) {
        return { ok: false, error: 'A recurring rule in this backup is invalid.' };
      }
      if (!accountIds.has(parsed.accountId)) {
        return {
          ok: false,
          error: 'A recurring rule references an account missing from the backup.',
        };
      }
      if (
        parsed.type === 'transfer' &&
        (!parsed.toAccountId || !accountIds.has(parsed.toAccountId))
      ) {
        return {
          ok: false,
          error: 'A recurring transfer references an account missing from the backup.',
        };
      }
      recurring.push(parsed);
    }
  }
  if (!uniqueIds(recurring))
    return { ok: false, error: 'Backup contains duplicate recurring rule IDs.' };

  const data: BackupData = {
    [ACCOUNTS_STORAGE_KEY]: accounts,
    [TRANSACTIONS_STORAGE_KEY]: transactions,
    [BUDGETS_STORAGE_KEY]: budgets,
    [GOALS_STORAGE_KEY]: goals,
    [RECURRING_STORAGE_KEY]: recurring,
  };

  return {
    ok: true,
    data,
    counts: {
      accounts: accounts.length,
      transactions: transactions.length,
      budgets: budgets.length,
      goals: goals.length,
      recurring: recurring.length,
    },
  };
}

export function getBackupCounts(data: BackupData): BackupCounts {
  return {
    accounts: data[ACCOUNTS_STORAGE_KEY].length,
    transactions: data[TRANSACTIONS_STORAGE_KEY].length,
    budgets: data[BUDGETS_STORAGE_KEY].length,
    goals: data[GOALS_STORAGE_KEY].length,
    recurring: data[RECURRING_STORAGE_KEY]?.length ?? 0,
  };
}

export function formatBackupDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function buildBackupFileName(exportedAt: string): string {
  const day = exportedAt.slice(0, 10);
  const safeDay = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : 'backup';
  return `pennywise-backup-${safeDay}.json`;
}

export async function readBackupDataFromStorage(): Promise<BackupData> {
  const AsyncStorage = await getAsyncStorage();
  const pairs = await AsyncStorage.multiGet([...BACKUP_DATA_KEYS]);
  const map = new Map(pairs);
  const readArray = (key: BackupDataKey): unknown[] => {
    const raw = map.get(key);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  // Reuse the same shape the app stores; validation happens on restore, not export.
  return {
    [ACCOUNTS_STORAGE_KEY]: readArray(ACCOUNTS_STORAGE_KEY) as Account[],
    [TRANSACTIONS_STORAGE_KEY]: readArray(TRANSACTIONS_STORAGE_KEY) as Transaction[],
    [BUDGETS_STORAGE_KEY]: readArray(BUDGETS_STORAGE_KEY) as Budget[],
    [GOALS_STORAGE_KEY]: readArray(GOALS_STORAGE_KEY) as Goal[],
    [RECURRING_STORAGE_KEY]: readArray(RECURRING_STORAGE_KEY) as RecurringRule[],
  };
}

export async function getLastBackupAt(): Promise<string | null> {
  try {
    const AsyncStorage = await getAsyncStorage();
    return await AsyncStorage.getItem(LAST_BACKUP_AT_KEY);
  } catch {
    return null;
  }
}

export async function setLastBackupAt(value: string): Promise<void> {
  const AsyncStorage = await getAsyncStorage();
  await AsyncStorage.setItem(LAST_BACKUP_AT_KEY, value);
}

export async function exportBackupFile(): Promise<{ fileName: string; exportedAt: string }> {
  const { Directory, File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');

  const exportedAt = new Date().toISOString();
  const data = await readBackupDataFromStorage();
  const payload = buildBackupPayload(data, exportedAt);
  const fileName = buildBackupFileName(exportedAt);

  const backupDir = new Directory(Paths.cache, 'backups');
  if (!backupDir.exists) {
    backupDir.create({ intermediates: true, idempotent: true });
  }

  // Clean up old export files to avoid cache buildup.
  try {
    for (const entry of backupDir.list()) {
      if (entry instanceof File && entry.name.startsWith('pennywise-backup-')) {
        entry.delete();
      }
    }
  } catch {
    // Best-effort cleanup.
  }

  const file = new File(backupDir, fileName);
  file.create({ intermediates: true, overwrite: true });
  file.write(JSON.stringify(payload, null, 2));

  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      throw new Error('Sharing is not available on this device.');
    }
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Save PennyWise backup',
      UTI: 'public.json',
    });
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {
      // Best-effort cleanup.
    }
  }

  await setLastBackupAt(exportedAt);
  return { fileName, exportedAt };
}

export async function readBackupFile(uri: string): Promise<BackupValidationResult> {
  let raw: string | null = null;
  const errors: string[] = [];

  // 1) Legacy API handles content:// and file:// URIs reliably on native.
  try {
    const Legacy = await import('expo-file-system/legacy');
    raw = await Legacy.readAsStringAsync(uri, { encoding: Legacy.EncodingType.UTF8 });
  } catch (e) {
    errors.push(e instanceof Error ? e.message : String(e));
  }

  // 1b) Legacy retry without options (some platforms reject the options shape).
  if (raw == null) {
    try {
      const Legacy = await import('expo-file-system/legacy');
      raw = await Legacy.readAsStringAsync(uri);
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }

  // 2) New File API fallback.
  if (raw == null) {
    try {
      const { File } = await import('expo-file-system');
      raw = await new File(uri).text();
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }

  // 3) fetch fallback (works for blob:/file:/http: on some platforms).
  if (raw == null) {
    try {
      const res = await fetch(uri);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      raw = await res.text();
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }

  if (raw == null) {
    const detail = errors.filter(Boolean)[0];
    return {
      ok: false,
      error: detail
        ? `Unable to read the selected file. ${detail}`
        : 'Unable to read the selected file.',
    };
  }

  return parseBackupPayload(raw);
}

export async function applyBackupData(data: BackupData): Promise<void> {
  const AsyncStorage = await getAsyncStorage();
  const entries: [string, string][] = BACKUP_DATA_KEYS.map((key) => [
    key,
    JSON.stringify(data[key]),
  ]);
  const snapshot = await AsyncStorage.multiGet([...BACKUP_DATA_KEYS]);

  try {
    await AsyncStorage.multiSet(entries);
  } catch (error) {
    // Roll back to the previous state if the write fails partway.
    try {
      const restoreEntries: [string, string][] = snapshot
        .filter((pair): pair is [string, string] => typeof pair[1] === 'string')
        .map(([key, value]) => [key, value]);
      const missingKeys = snapshot.filter((pair) => pair[1] == null).map(([key]) => key);
      if (restoreEntries.length > 0) await AsyncStorage.multiSet(restoreEntries);
      if (missingKeys.length > 0) await AsyncStorage.multiRemove(missingKeys);
    } catch {
      // Rollback is best-effort; surface the original failure.
    }
    throw error;
  }
}

/** Removes all local PennyWise data from AsyncStorage (does not touch the SecureStore PIN). */
export async function clearAppData(): Promise<void> {
  const AsyncStorage = await getAsyncStorage();
  await AsyncStorage.multiRemove([...APP_DATA_KEYS]);
}
