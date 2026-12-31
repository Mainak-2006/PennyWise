import AsyncStorage from '@react-native-async-storage/async-storage';

export const ACCOUNTS_STORAGE_KEY = 'pennywise_accounts';
export const DEFAULT_CURRENCY = '₹';

export const ACCOUNT_TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'card', label: 'Card' },
  { value: 'savings', label: 'Savings' },
  { value: 'investment', label: 'Investment' },
  { value: 'other', label: 'Other' },
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number]['value'];

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
};

export type NewAccount = Pick<Account, 'name' | 'type' | 'balance'>;

export function isAccountType(value: string): value is AccountType {
  return ACCOUNT_TYPES.some((type) => type.value === value);
}

export function getAccountTypeLabel(type: AccountType): string {
  return ACCOUNT_TYPES.find((item) => item.value === type)?.label ?? 'Other';
}

export function formatAmount(amount: number, currency = DEFAULT_CURRENCY): string {
  const sign = amount < 0 ? '-' : '';
  const [whole, fraction] = Math.abs(amount).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${currency}${grouped}.${fraction}`;
}

export function createAccount(input: NewAccount): Account {
  const now = new Date().toISOString();
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: input.name.trim(),
    type: input.type,
    balance: input.balance,
    currency: DEFAULT_CURRENCY,
    createdAt: now,
    updatedAt: now,
  };
}

export async function loadAccounts(): Promise<Account[]> {
  try {
    const raw = await AsyncStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is Account =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.type === 'string' &&
        isAccountType(item.type) &&
        typeof item.balance === 'number' &&
        Number.isFinite(item.balance)
    );
  } catch {
    return [];
  }
}

export async function persistAccounts(accounts: Account[]): Promise<void> {
  await AsyncStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
}
