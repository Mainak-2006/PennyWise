import type { Account } from './accounts.ts';
import type { Transaction } from './transactions.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type MonthSummary = {
  income: number;
  expense: number;
  net: number;
  count: number;
};

export type CategoryTotal = {
  category: string;
  amount: number;
  percent: number;
  count: number;
};

export type TrendPoint = {
  month: string;
  label: string;
  income: number;
  expense: number;
};

export function getMonthKey(date: string): string {
  return date.slice(0, 7);
}

export function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Shifts a YYYY-MM month key by `offset` months (positive or negative). */
export function shiftMonth(month: string, offset: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const index = year * 12 + (monthNumber - 1) + offset;
  const nextYear = Math.floor(index / 12);
  const nextMonth = index % 12;
  return `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(month: string, short = false): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const name = MONTHS[monthNumber - 1] ?? month;
  return short ? name : `${name} ${year}`;
}

export function availableMonths(transactions: Transaction[]): string[] {
  const months = new Set<string>([currentMonthKey()]);
  for (const transaction of transactions) {
    months.add(getMonthKey(transaction.date));
  }
  return [...months].sort((a, b) => (a < b ? 1 : -1));
}

export function filterTransactionsByMonth(
  transactions: Transaction[],
  month: string
): Transaction[] {
  return transactions.filter((transaction) => getMonthKey(transaction.date) === month);
}

export function getMonthSummary(transactions: Transaction[], month: string): MonthSummary {
  let income = 0;
  let expense = 0;
  let count = 0;

  for (const transaction of filterTransactionsByMonth(transactions, month)) {
    count += 1;
    if (transaction.type === 'income') income += transaction.amount;
    if (transaction.type === 'expense') expense += transaction.amount;
  }

  return { income, expense, net: income - expense, count };
}

export function getCategoryTotals(
  transactions: Transaction[],
  month: string,
  type: 'expense' | 'income'
): CategoryTotal[] {
  const totals = new Map<string, { amount: number; count: number }>();

  for (const transaction of filterTransactionsByMonth(transactions, month)) {
    if (transaction.type !== type) continue;
    const category = transaction.category || 'Other';
    const current = totals.get(category) ?? { amount: 0, count: 0 };
    current.amount += transaction.amount;
    current.count += 1;
    totals.set(category, current);
  }

  const sum = [...totals.values()].reduce((total, item) => total + item.amount, 0);
  return [...totals.entries()]
    .map(([category, item]) => ({
      category,
      amount: item.amount,
      count: item.count,
      percent: sum > 0 ? (item.amount / sum) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/** Chronological monthly income/expense series ending at `endMonth`. */
export function getMonthlyTrend(
  transactions: Transaction[],
  endMonth: string,
  count = 6
): TrendPoint[] {
  const points: TrendPoint[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const month = shiftMonth(endMonth, -offset);
    const summary = getMonthSummary(transactions, month);
    points.push({
      month,
      label: formatMonthLabel(month, true),
      income: summary.income,
      expense: summary.expense,
    });
  }
  return points;
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildTransactionsCsv(transactions: Transaction[], accounts: Account[]): string {
  const names = new Map(accounts.map((account) => [account.id, account.name]));
  const header = ['Date', 'Type', 'Amount', 'Category', 'Account', 'To Account', 'Note'];
  const rows = [...transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .map((transaction) =>
      [
        transaction.date,
        transaction.type,
        transaction.amount.toFixed(2),
        transaction.category,
        names.get(transaction.accountId) ?? '',
        transaction.toAccountId ? (names.get(transaction.toAccountId) ?? '') : '',
        transaction.note,
      ]
        .map(csvCell)
        .join(',')
    );

  return [header.join(','), ...rows].join('\n');
}

export function formatPercent(percent: number): string {
  return `${Math.round(percent)}%`;
}

export function buildReportFileName(month: string): string {
  const safe = /^\d{4}-\d{2}$/.test(month) ? month : 'report';
  return `pennywise-report-${safe}.csv`;
}

export async function exportTransactionsCsvFile(
  transactions: Transaction[],
  accounts: Account[],
  month: string
): Promise<{ fileName: string }> {
  const { Directory, File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');

  const csv = buildTransactionsCsv(transactions, accounts);
  const fileName = buildReportFileName(month);
  const reportDir = new Directory(Paths.cache, 'reports');
  if (!reportDir.exists) {
    reportDir.create({ intermediates: true, idempotent: true });
  }

  try {
    for (const entry of reportDir.list()) {
      if (entry instanceof File && entry.name.startsWith('pennywise-report-')) {
        entry.delete();
      }
    }
  } catch {
    // Best-effort cleanup.
  }

  const file = new File(reportDir, fileName);
  file.create({ intermediates: true, overwrite: true });
  file.write(csv);

  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      throw new Error('Sharing is not available on this device.');
    }
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Share PennyWise CSV report',
      UTI: 'public.comma-separated-values-text',
    });
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {
      // Best-effort cleanup.
    }
  }

  return { fileName };
}
