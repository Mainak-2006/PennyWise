/**
 * Offline, rule-based assistant engine for PennyWise.
 *
 * Intentionally has zero runtime imports so it can run both inside React Native
 * and directly under `node --test` (see tests/assistant.test.mjs).
 */

export type AssistantAccount = {
  id: string;
  name: string;
  type: string;
  balance: number;
};

export type AssistantTransaction = {
  id: string;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  accountId: string;
  toAccountId?: string;
  category: string;
  note: string;
  date: string; // YYYY-MM-DD
};

export type AssistantBudget = {
  id: string;
  category: string;
  limit: number;
};

export type AssistantGoal = {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
  autoSave?: {
    enabled: boolean;
    amount: number;
    frequency: string;
    nextRunDate: string;
  };
};

export type AssistantContext = {
  accounts: AssistantAccount[];
  transactions: AssistantTransaction[];
  budgets: AssistantBudget[];
  goals: AssistantGoal[];
  now?: Date;
};

export type TransactionDraft = {
  type: 'expense' | 'income';
  amount: number;
  accountId: string;
  category: string;
  note: string;
  date: string;
};

export type AssistantAction = {
  label: string;
  route: string;
  params?: Record<string, string>;
};

export type AssistantReply = {
  text: string;
  bullets?: string[];
  draft?: TransactionDraft;
  actions?: AssistantAction[];
  suggestions?: string[];
  /** Optional structured metadata for UI clients (backward compatible). */
  meta?: {
    intent?: string;
    confidence?: number; // 0-1
    month?: string;
  };
};

export const ASSISTANT_EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Health',
  'Entertainment',
  'Other',
] as const;

export const ASSISTANT_INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Gift',
  'Refund',
  'Other',
] as const;

export const ASSISTANT_SUGGESTIONS: readonly string[] = [
  'Spent ₹240 on lunch',
  'Am I over budget?',
  'How much did I spend on Food?',
  'This month summary',
  'Can I afford ₹5,000?',
  'How are my goals?',
  'How much can I spend today?',
  'Compare to last month',
  'Show recent transactions',
];

export const ASSISTANT_QUICK_PROMPTS: readonly string[] = [
  'Spent ₹240 on lunch',
  'Am I over budget?',
  'This month summary',
  'Balance',
  'How are my goals?',
  'Biggest expenses',
  'Spend today?',
  'Compare months',
];

const CURRENCY = '₹';
const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_ALIASES: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const EXPENSE_KEYWORDS: { category: string; words: string[] }[] = [
  {
    category: 'Food',
    words: [
      'food',
      'lunch',
      'dinner',
      'breakfast',
      'coffee',
      'tea',
      'snack',
      'snacks',
      'restaurant',
      'pizza',
      'burger',
      'groceries',
      'grocery',
      'zomato',
      'swiggy',
      'meal',
      'meals',
      'cafe',
      'milk',
      'vegetables',
      'fruits',
      'biryani',
      'chai',
    ],
  },
  {
    category: 'Transport',
    words: [
      'transport',
      'cab',
      'uber',
      'ola',
      'petrol',
      'diesel',
      'fuel',
      'auto',
      'bus',
      'train',
      'metro',
      'flight',
      'flights',
      'parking',
      'toll',
      'rickshaw',
    ],
  },
  {
    category: 'Shopping',
    words: [
      'shopping',
      'clothes',
      'clothing',
      'dress',
      'shirt',
      'tshirt',
      'shoes',
      'amazon',
      'flipkart',
      'myntra',
      'mall',
      'bag',
      'watch',
      'gadget',
      'electronics',
    ],
  },
  {
    category: 'Bills',
    words: [
      'bill',
      'bills',
      'electricity',
      'rent',
      'wifi',
      'internet',
      'broadband',
      'recharge',
      'mobile',
      'water',
      'gas',
      'utility',
      'utilities',
      'emi',
      'insurance',
      'subscription',
      'netflix',
      'spotify',
    ],
  },
  {
    category: 'Health',
    words: [
      'health',
      'doctor',
      'medicine',
      'medicines',
      'pharmacy',
      'hospital',
      'medical',
      'gym',
      'fitness',
      'chemist',
    ],
  },
  {
    category: 'Entertainment',
    words: [
      'movie',
      'movies',
      'cinema',
      'entertainment',
      'concert',
      'game',
      'games',
      'gaming',
      'outing',
      'tickets',
      'show',
      'party',
    ],
  },
];

const INCOME_KEYWORDS: { category: string; words: string[] }[] = [
  { category: 'Salary', words: ['salary', 'paycheck', 'wages', 'bonus', 'payroll'] },
  {
    category: 'Freelance',
    words: ['freelance', 'freelancing', 'client', 'project', 'gig', 'consulting'],
  },
  { category: 'Gift', words: ['gift', 'present'] },
  { category: 'Refund', words: ['refund', 'refunded', 'cashback', 'returned'] },
];

const INCOME_TRIGGER =
  /\b(received|receive|income|earned|earn|salary|freelance|refund|refunded|cashback|credited|credit|got paid|paid me|allowance|interest|deposit)\b/i;
const EXPENSE_TRIGGER = /\b(spent|spend|paid|pay|bought|buy|purchase|purchased|expense|cost)\b/i;
const CURRENCY_TOKEN = /(?:₹\s*\d|\brs\.?\s*\d|\binr\s+\d)/i;

// ---------------------------------------------------------------------------
// Formatting & date helpers (pure, local-time based)
// ---------------------------------------------------------------------------

function formatMoney(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const [whole, fraction] = Math.abs(amount).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${CURRENCY}${grouped}.${fraction}`;
}

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isRealISODate(y: number, m: number, d: number): boolean {
  if (y < 1970 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const check = new Date(y, m - 1, d);
  return check.getFullYear() === y && check.getMonth() === m - 1 && check.getDate() === d;
}

function parseISOParts(iso: string): [number, number, number] {
  const [y, m, d] = iso.split('-').map(Number);
  return [y, m, d];
}

function shiftDays(iso: string, days: number): string {
  const [y, m, d] = parseISOParts(iso);
  return toISODate(new Date(y, m - 1, d + days));
}

function monthKeyOf(iso: string): string {
  return iso.slice(0, 7);
}

function shiftMonth(month: string, offset: number): string {
  const [y, m] = month.split('-').map(Number);
  const total = y * 12 + (m - 1) + offset;
  const nextY = Math.floor(total / 12);
  const nextM = (total % 12) + 1;
  return `${nextY}-${String(nextM).padStart(2, '0')}`;
}

function formatMonthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS_SHORT[m - 1] ?? month} ${y}`;
}

function formatShortDate(iso: string, todayISO: string): string {
  if (iso === todayISO) return 'Today';
  if (iso === shiftDays(todayISO, -1)) return 'Yesterday';
  const [y, m, d] = parseISOParts(iso);
  return `${d} ${MONTHS_SHORT[m - 1]}${y !== parseISOParts(todayISO)[0] ? ` ${y}` : ''}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------------------------------------------------------------------------
// Input parsing: amounts, dates, categories, accounts, notes
// ---------------------------------------------------------------------------

/** Masks date/time fragments so their numbers are never mistaken for amounts. */
function maskDates(text: string): string {
  return text
    .replace(/\b\d{4}-\d{1,2}-\d{1,2}\b/g, ' ')
    .replace(/\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g, ' ')
    .replace(/\b\d+\s+days?\s+ago\b/gi, ' ')
    .replace(/\b\d{1,2}(?:st|nd|rd|th)\b/gi, ' ')
    .replace(/\b\d{1,2}\s*(?:am|pm)\b/gi, ' ')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ');
}

function toAmount(raw: string, hasK: boolean): number {
  const value = Number(raw.replace(/,/g, '')) * (hasK ? 1000 : 1);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0;
}

export function parseAmount(input: string): number {
  const masked = maskDates(input);

  // 1. Explicit currency amount: ₹1,200 / Rs 500 / INR 45.50 / ₹5k
  const currencyMatch =
    /(?:₹\s*|\brs\.?\s+|\binr\s+)(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/i.exec(masked) ??
    /(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(?:rupees|rs\b|inr\b)/i.exec(masked);
  if (currencyMatch) return toAmount(currencyMatch[1], Boolean(currencyMatch[2]));

  // 2. Amount right after an action verb or "for": "spent 240 on lunch", "groceries for 850"
  const verbMatch =
    /\b(?:spent|spend|paid|pay|bought|buy|purchased|cost|expense|received|income|earned|salary)\s+(?:of\s+)?(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/i.exec(
      masked
    ) ?? /\bfor\s+(?:rs\.?\s+|₹\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/i.exec(masked);
  if (verbMatch) return toAmount(verbMatch[1], Boolean(verbMatch[2]));

  // 3. Any standalone number ("coffee 180", "lunch 120")
  const plain = /(?:^|\s)(\d[\d,]*(?:\.\d+)?)\s*(k)?(?:\s|$|[.,!?])/i.exec(masked);
  if (plain) return toAmount(plain[1], Boolean(plain[2]));

  return 0;
}

export function parseTransactionDate(input: string, todayISO: string): string {
  const lower = input.toLowerCase();

  if (/\bday before yesterday\b/.test(lower)) return shiftDays(todayISO, -2);
  if (/\byesterday\b/.test(lower)) return shiftDays(todayISO, -1);
  if (/\blast week\b/.test(lower)) return shiftDays(todayISO, -7);

  const daysAgo = /\b(\d+)\s+days?\s+ago\b/.exec(lower);
  if (daysAgo) return shiftDays(todayISO, -Number(daysAgo[1]));

  const weekdayMatch =
    /\b(?:last\s+|past\s+)?(sun(?:day)?|mon(?:day)?|tue(?:sday|s)?|wed(?:nesday)?|thu(?:rsday|rs|r)?|fri(?:day)?|sat(?:urday)?)\b/.exec(
      lower
    );
  if (weekdayMatch) {
    const targetDay = WEEKDAYS[weekdayMatch[1]];
    if (targetDay !== undefined) {
      const [y, m, d] = parseISOParts(todayISO);
      const currentDay = new Date(y, m - 1, d).getDay();
      const diff = (currentDay - targetDay + 7) % 7 || 7;
      return shiftDays(todayISO, -diff);
    }
  }

  const isoMatch = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(lower);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isRealISODate(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  const slashMatch = /\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/.exec(lower);
  if (slashMatch) {
    const d = Number(slashMatch[1]);
    const m = Number(slashMatch[2]);
    let y = slashMatch[3] ? Number(slashMatch[3]) : parseISOParts(todayISO)[0];
    if (y < 100) y += 2000;
    if (isRealISODate(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  const dayMonthMatch = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)(?:\s+(\d{4}))?\b/.exec(lower);
  const monthDayMatch = /\b([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?\b/.exec(lower);
  const monthCandidate = dayMonthMatch
    ? { d: Number(dayMonthMatch[1]), name: dayMonthMatch[2], y: dayMonthMatch[3] }
    : monthDayMatch
      ? { d: Number(monthDayMatch[2]), name: monthDayMatch[1], y: monthDayMatch[3] }
      : null;
  if (monthCandidate && MONTH_ALIASES[monthCandidate.name] !== undefined) {
    const m = MONTH_ALIASES[monthCandidate.name] + 1;
    const d = monthCandidate.d;
    const y = monthCandidate.y ? Number(monthCandidate.y) : parseISOParts(todayISO)[0];
    if (isRealISODate(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  return todayISO;
}

function matchWordList(
  lower: string,
  entries: { category: string; words: string[] }[]
): string | null {
  for (const entry of entries) {
    for (const word of entry.words) {
      if (new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i').test(lower)) return entry.category;
    }
  }
  return null;
}

function matchCategory(lower: string, type: 'expense' | 'income'): string {
  if (type === 'income') {
    return matchWordList(lower, INCOME_KEYWORDS) ?? 'Other';
  }
  return matchWordList(lower, EXPENSE_KEYWORDS) ?? 'Other';
}

function accountTokens(account: AssistantAccount): string[] {
  return account.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3);
}

function matchAccount(input: string, accounts: AssistantAccount[]): AssistantAccount | undefined {
  if (accounts.length === 0) return undefined;
  const lower = input.toLowerCase();

  // 1. Full account name mentioned anywhere in the sentence (longest first).
  const named = [...accounts]
    .filter((account) => account.name.trim().length > 0)
    .sort((a, b) => b.name.length - a.name.length)
    .find((account) => lower.includes(account.name.trim().toLowerCase()));
  if (named) return named;

  // 2. A significant token of an account name ("from SBI" for "SBI Savings").
  const tokenCandidates: { account: AssistantAccount; token: string }[] = [];
  for (const account of accounts) {
    for (const token of accountTokens(account)) {
      tokenCandidates.push({ account, token });
    }
  }
  tokenCandidates.sort((a, b) => b.token.length - a.token.length);
  const tokenMatch = tokenCandidates.find(({ token }) =>
    new RegExp(`\\b${escapeRegExp(token)}\\b`, 'i').test(input)
  );
  if (tokenMatch) return tokenMatch.account;

  // 3. Payment-method hints: "in cash", "from bank", "via card".
  const typeHints: [RegExp, string][] = [
    [/\b(?:cash|upi)\b/i, 'cash'],
    [/\b(?:bank|account)\b/i, 'bank'],
    [/\b(?:card|credit card)\b/i, 'card'],
    [/\bsavings\b/i, 'savings'],
  ];
  for (const [pattern, accountType] of typeHints) {
    if (pattern.test(lower)) {
      const found = accounts.find((account) => account.type === accountType);
      if (found) return found;
    }
  }

  return accounts[0];
}

function extractNote(
  input: string,
  amount: number,
  type: 'expense' | 'income',
  category: string,
  accounts: AssistantAccount[]
): string {
  let text = input.trim();

  const prepositionMatches = [...text.matchAll(/\b(?:on|for|at)\s+/gi)];
  if (prepositionMatches.length > 0) {
    const last = prepositionMatches[prepositionMatches.length - 1];
    const after = text.slice((last.index ?? 0) + last[0].length);
    // If the preposition precedes the amount ("groceries for 850"), the note is before it.
    text = /^\s*(?:₹|rs\.?\b|inr\b|\d)/i.test(after) ? text.slice(0, last.index) : after;
  }

  // Strip action verbs/filler and the parsed amount (both grouped and plain digits).
  const grouped = Math.abs(amount).toFixed(2).replace(/\.00$/, '').split('.');
  grouped[0] = grouped[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const amountPattern = escapeRegExp(grouped.join('.'));
  const plainPattern = escapeRegExp(String(amount));
  text = text
    .replace(
      /\b(?:please|add|log|record|spent|spend|paid|pay|bought|buy|purchased|purchase|expense|received|receive|income|earned|earn|got|get|a|an)\b/gi,
      ' '
    )
    .replace(
      new RegExp(`(?:₹\\s*|rs\\.?\\s+|inr\\s+)?(?:${amountPattern}|${plainPattern})\\b`, 'gi'),
      ' '
    )
    .replace(/₹\s*|\brs\.?\s*|\binr\s*/gi, ' ');

  // Strip trailing date expressions.
  text = text
    .replace(/\b(?:day before yesterday|yesterday|today|last week)\b.*$/i, ' ')
    .replace(
      /\b(?:last\s+|past\s+)?(?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)[a-z]*\b.*$/i,
      ' '
    )
    .replace(/\b\d+\s+days?\s+ago\b.*$/i, ' ')
    .replace(/\b\d{4}-\d{1,2}-\d{1,2}\b.*$/g, ' ')
    .replace(/\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b.*$/g, ' ')
    .replace(
      /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b.*$/i,
      ' '
    )
    .replace(
      /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}\b.*$/i,
      ' '
    );

  // Strip trailing payment-source phrases ("from cash", "via SBI", "in cash").
  const sourceMatch = /\s+(?:from|via|using|into|in)\s+(?:my\s+)?([a-z0-9 ]{1,30})$/i.exec(text);
  if (sourceMatch) {
    const sourceLower = sourceMatch[1].toLowerCase();
    const isPaymentSource =
      /\b(cash|upi|card|credit card|bank|gpay|phonepe|paytm|wallet|account)\b/i.test(sourceLower) ||
      accounts.some((a) => {
        const full = a.name.trim().toLowerCase();
        return (
          (full && sourceLower.includes(full)) ||
          accountTokens(a).some((token) =>
            new RegExp(`\\b${escapeRegExp(token)}\\b`, 'i').test(sourceLower)
          )
        );
      });
    if (isPaymentSource) {
      text = text.slice(0, sourceMatch.index);
    }
  }

  text = text
    .replace(/[.,!?;:\-–—]+$/g, '')
    .replace(/^[.,!?;:\-–—\s]+/g, '')
    .replace(/^to\s+/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!text || Number(text) === amount) {
    return category === 'Other' ? (type === 'income' ? 'Income' : 'Expense') : category;
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------------------------------------------------------------------------
// Transaction draft builder
// ---------------------------------------------------------------------------

function categoryFromDraft(draft: TransactionDraft): string {
  return draft.category || 'Other';
}

function buildDraft(
  input: string,
  type: 'expense' | 'income',
  amount: number,
  ctx: AssistantContext,
  todayISO: string
): TransactionDraft {
  const lower = input.toLowerCase();
  const category = matchCategory(lower, type);
  const account = matchAccount(input, ctx.accounts);
  const date = parseTransactionDate(input, todayISO);
  const note = extractNote(input, amount, type, category, ctx.accounts);

  return {
    type,
    amount,
    accountId: account?.id ?? '',
    category,
    note,
    date,
  };
}

// ---------------------------------------------------------------------------
// Data queries
// ---------------------------------------------------------------------------

type BudgetLine = {
  category: string;
  limit: number;
  spent: number;
  remaining: number;
  percent: number;
};

function getBudgetLines(
  budgets: AssistantBudget[],
  transactions: AssistantTransaction[],
  month: string
): BudgetLine[] {
  return budgets
    .map((budget) => {
      const spent = transactions
        .filter(
          (t) =>
            t.type === 'expense' &&
            t.date.startsWith(month) &&
            (t.category || 'Other') === budget.category
        )
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        category: budget.category,
        limit: budget.limit,
        spent,
        remaining: budget.limit - spent,
        percent: budget.limit > 0 ? (spent / budget.limit) * 100 : 0,
      };
    })
    .sort((a, b) => b.percent - a.percent);
}

function sumByTypeAndCategory(
  transactions: AssistantTransaction[],
  month: string,
  type: 'expense' | 'income',
  category?: string
): { total: number; count: number } {
  let total = 0;
  let count = 0;
  for (const t of transactions) {
    if (t.type !== type || !t.date.startsWith(month)) continue;
    if (category && (t.category || 'Other') !== category) continue;
    total += t.amount;
    count += 1;
  }
  return { total, count };
}

function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

function dayOfMonthFromISO(iso: string): number {
  return Number(iso.slice(8, 10)) || 1;
}

function remainingDaysInMonth(todayISO: string): number {
  const month = monthKeyOf(todayISO);
  const dim = daysInMonth(month);
  const day = dayOfMonthFromISO(todayISO);
  return Math.max(1, dim - day + 1);
}

function sumExpensesInRange(transactions: AssistantTransaction[], startISO: string, endISO: string): number {
  let total = 0;
  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    if (t.date >= startISO && t.date <= endISO) total += t.amount;
  }
  return total;
}

function buildSpendingInsights(ctx: AssistantContext, month: string, todayISO: string): string[] {
  const lines = getBudgetLines(ctx.budgets, ctx.transactions, month);
  const insights: string[] = [];
  const over = lines.filter((l) => l.remaining < 0);
  if (over.length > 0) {
    insights.push(`Over budget in ${over.slice(0, 2).map((l) => l.category).join(', ')}.`);
  } else if (lines.length > 0) {
    const tight = lines.filter((l) => l.remaining >= 0 && l.percent >= 80).sort((a, b) => b.percent - a.percent)[0];
    if (tight) insights.push(`${tight.category} is at ${Math.round(tight.percent)}% of its limit.`);
  }

  const monthExpenses = ctx.transactions.filter((t) => t.type === 'expense' && t.date.startsWith(month));
  if (monthExpenses.length > 0) {
    const totals = new Map<string, number>();
    for (const t of monthExpenses) totals.set(t.category || 'Other', (totals.get(t.category || 'Other') ?? 0) + t.amount);
    const top = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
    if (top) insights.push(`Top category this month: ${top[0]} (${formatMoney(top[1])}).`);
  }

  const prevMonth = shiftMonth(month, -1);
  const prev = sumByTypeAndCategory(ctx.transactions, prevMonth, 'expense').total;
  const curr = sumByTypeAndCategory(ctx.transactions, month, 'expense').total;
  if (prev > 0) {
    const diff = ((curr - prev) / prev) * 100;
    if (Math.abs(diff) >= 10) {
      insights.push(`${diff > 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(diff))}% vs ${formatMonthLabel(prevMonth)}.`);
    }
  }

  const last7Start = shiftDays(todayISO, -6);
  const last7 = sumExpensesInRange(ctx.transactions, last7Start, todayISO);
  if (last7 > 0 && month === monthKeyOf(todayISO)) {
    insights.push(`Last 7 days spending: ${formatMoney(last7)}.`);
  }
  return insights.slice(0, 3);
}

function answerDailySafeSpend(ctx: AssistantContext, todayISO: string): AssistantReply {
  const month = monthKeyOf(todayISO);
  const label = formatMonthLabel(month);
  const lines = getBudgetLines(ctx.budgets, ctx.transactions, month);
  const daysLeft = remainingDaysInMonth(todayISO);

  if (lines.length > 0) {
    const remaining = lines.reduce((s, l) => s + l.remaining, 0);
    const safePerDay = remaining / daysLeft;
    const tight = lines.filter((l) => l.remaining > 0).sort((a, b) => a.remaining / a.limit - b.remaining / b.limit)[0];
    const bullets = [
      `Budget remaining (all categories): ${formatMoney(remaining)} over ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`,
    ];
    if (tight) {
      bullets.push(`Tightest category: ${tight.category} (${formatMoney(Math.max(0, tight.remaining))} left).`);
    }
    const over = lines.filter((l) => l.remaining < 0);
    if (over.length > 0) bullets.push(`Already over in: ${over.map((l) => l.category).join(', ')}.`);
    return {
      text:
        remaining <= 0
          ? `You've used up your budget buffer for ${label}. Best to pause non-essential spending today.`
          : `You can spend about ${formatMoney(Math.max(0, safePerDay))} per day for the rest of ${label} and stay within budget.`,
      bullets,
      actions: [{ label: 'Open budgets', route: '/budgets' }],
      meta: { intent: 'daily_safe_spend', confidence: 0.9, month },
    };
  }

  const totalBalance = ctx.accounts.reduce((s, a) => s + a.balance, 0);
  if (ctx.accounts.length === 0) {
    return {
      text: 'Add accounts and/or budgets first so I can estimate a safe daily spend.',
      actions: [
        { label: 'Add an account', route: '/accounts/add' },
        { label: 'Create a budget', route: '/budgets/add' },
      ],
      meta: { intent: 'daily_safe_spend', confidence: 0.7, month },
    };
  }
  const safePerDay = totalBalance / daysLeft;
  return {
    text: `No budgets set. Based on your current balance (${formatMoney(totalBalance)}) and ${daysLeft} day${daysLeft === 1 ? '' : 's'} left in ${label}, a cautious pace is about ${formatMoney(safePerDay)} per day.`,
    bullets: ['Tip: set category budgets for a more accurate daily limit.'],
    actions: [
      { label: 'Create a budget', route: '/budgets/add' },
      { label: 'Open wallets', route: '/(tabs)/wallets' },
    ],
    meta: { intent: 'daily_safe_spend', confidence: 0.65, month },
  };
}

function answerRecentTransactions(ctx: AssistantContext, todayISO: string, limit = 5): AssistantReply {
  const items = [...ctx.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, limit);
  if (items.length === 0) {
    return {
      text: 'No transactions recorded yet. You can log one by typing something like "Spent ₹240 on lunch".',
      suggestions: ['Spent ₹240 on lunch', 'Received ₹5,000 freelance'],
      meta: { intent: 'recent_transactions', confidence: 0.9 },
    };
  }
  const accountNames = new Map(ctx.accounts.map((a) => [a.id, a.name]));
  return {
    text: `Your ${items.length} most recent transactions:`,
    bullets: items.map((t) => {
      const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '-' : '';
      const label = t.note || t.category || (t.type === 'income' ? 'Income' : 'Expense');
      const acct = accountNames.get(t.accountId);
      return `${formatShortDate(t.date, todayISO)} • ${label}: ${sign}${formatMoney(t.amount)}${acct ? ` • ${acct}` : ''}`;
    }),
    actions: [{ label: 'Open activity', route: '/(tabs)/activity' }],
    meta: { intent: 'recent_transactions', confidence: 0.95 },
  };
}

function answerMonthComparison(ctx: AssistantContext, month: string): AssistantReply {
  const prev = shiftMonth(month, -1);
  const currExpense = sumByTypeAndCategory(ctx.transactions, month, 'expense').total;
  const prevExpense = sumByTypeAndCategory(ctx.transactions, prev, 'expense').total;
  const currIncome = sumByTypeAndCategory(ctx.transactions, month, 'income').total;
  const prevIncome = sumByTypeAndCategory(ctx.transactions, prev, 'income').total;

  const bullets: string[] = [];
  const expenseDelta = currExpense - prevExpense;
  const incomeDelta = currIncome - prevIncome;
  bullets.push(
    `Expenses: ${formatMoney(currExpense)} (${expenseDelta >= 0 ? '+' : ''}${formatMoney(expenseDelta)} vs ${formatMonthLabel(prev)})`
  );
  bullets.push(
    `Income: ${formatMoney(currIncome)} (${incomeDelta >= 0 ? '+' : ''}${formatMoney(incomeDelta)} vs ${formatMonthLabel(prev)})`
  );

  // biggest category change
  const currCats = topCategories(ctx.transactions, month, 'expense', 10);
  const prevMap = new Map(topCategories(ctx.transactions, prev, 'expense', 20).map((c) => [c.category, c.amount]));
  let biggest: { category: string; delta: number } | null = null;
  for (const c of currCats) {
    const delta = c.amount - (prevMap.get(c.category) ?? 0);
    if (!biggest || Math.abs(delta) > Math.abs(biggest.delta)) biggest = { category: c.category, delta };
  }
  if (biggest && Math.abs(biggest.delta) >= 1) {
    bullets.push(
      `Biggest change: ${biggest.category} ${biggest.delta >= 0 ? 'up' : 'down'} ${formatMoney(Math.abs(biggest.delta))}.`
    );
  }

  const trend =
    prevExpense === 0
      ? currExpense > 0
        ? 'Spending started this month (no expenses recorded last month).'
        : 'No expense data for either month yet.'
      : expenseDelta > 0
        ? `You're spending ${Math.round((expenseDelta / prevExpense) * 100)}% more than last month.`
        : expenseDelta < 0
          ? `You're spending ${Math.round((Math.abs(expenseDelta) / prevExpense) * 100)}% less than last month.`
          : 'Your spending matches last month exactly.';

  return {
    text: `${formatMonthLabel(month)} vs ${formatMonthLabel(prev)}: ${trend}`,
    bullets,
    actions: [{ label: 'Open reports', route: '/reports' }],
    meta: { intent: 'month_comparison', confidence: 0.9, month },
  };
}

function answerInsights(ctx: AssistantContext, month: string, todayISO: string): AssistantReply {
  const insights = buildSpendingInsights(ctx, month, todayISO);
  const summary = answerMonthSummary(ctx, month, 'all');
  return {
    text: insights.length > 0 ? `Here are a few things I noticed for ${formatMonthLabel(month)}:` : summary.text,
    bullets: insights.length > 0 ? insights : summary.bullets,
    actions: summary.actions,
    meta: { intent: 'insights', confidence: 0.75, month },
  };
}

function answerSearchTransactions(input: string, ctx: AssistantContext, todayISO: string): AssistantReply | null {
  const lower = input.toLowerCase();
  const m = /\b(?:find|search|show|list)\s+(?:transactions?\s+)?(?:for\s+)?["']?([a-z0-9 ]{2,30})["']?/.exec(lower);
  if (!m) return null;
  const term = m[1].trim().replace(/\b(transactions?|expenses?|payments?)\b/g, '').trim();
  if (!term || term.length < 2) return null;
  // avoid stealing normal intents
  if (/\b(budget|goal|balance|summary|report|afford|recent|biggest|top|compare)\b/.test(term)) return null;

  const matches = ctx.transactions
    .filter((t) => {
      const hay = `${t.note} ${t.category}`.toLowerCase();
      return hay.includes(term);
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6);
  if (matches.length === 0) {
    return {
      text: `I couldn't find transactions matching "${term}".`,
      suggestions: ['Show recent transactions', 'This month summary'],
      meta: { intent: 'search', confidence: 0.6 },
    };
  }
  const total = matches.reduce((s, t) => s + (t.type === 'expense' ? t.amount : 0), 0);
  const accountNames = new Map(ctx.accounts.map((a) => [a.id, a.name]));
  return {
    text: `Found ${matches.length} transaction${matches.length === 1 ? '' : 's'} matching "${term}"${total > 0 ? ` (expenses: ${formatMoney(total)})` : ''}:`,
    bullets: matches.map((t) => {
      const sign = t.type === 'income' ? '+' : t.type === 'expense' ? '-' : '';
      const label = t.note || t.category || 'Transaction';
      const acct = accountNames.get(t.accountId);
      return `${formatShortDate(t.date, todayISO)} • ${label}: ${sign}${formatMoney(t.amount)}${acct ? ` • ${acct}` : ''}`;
    }),
    actions: [{ label: 'Open activity', route: '/(tabs)/activity' }],
    meta: { intent: 'search', confidence: 0.8 },
  };
}

function pickContextualSuggestions(ctx: AssistantContext, month: string, todayISO: string): string[] {
  const suggestions: string[] = [];
  const lines = getBudgetLines(ctx.budgets, ctx.transactions, month);
  const over = lines.filter((l) => l.remaining < 0);
  if (over.length > 0) suggestions.push('Am I over budget?');
  if (ctx.accounts.length === 0) suggestions.push('Add an account');
  if (ctx.budgets.length === 0) suggestions.push('Create a budget');
  if (ctx.goals.length > 0) suggestions.push('How are my goals?');
  const recent = [...ctx.transactions].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  if (recent?.category && recent.type === 'expense') suggestions.push(`How much did I spend on ${recent.category}?`);
  suggestions.push('How much can I spend today?');
  suggestions.push('Compare to last month');
  suggestions.push('Show recent transactions');
  // de-dupe while preserving order, limit 4
  return [...new Set(suggestions)].slice(0, 4);
}

function parseTargetMonth(lower: string, currentMonth: string): string {
  if (/\blast month\b/.test(lower)) return shiftMonth(currentMonth, -1);
  if (/\bthis month\b/.test(lower)) return currentMonth;

  const monthToken = Object.keys(MONTH_ALIASES).find((name) =>
    new RegExp(`\\b${name}\\b`, 'i').test(lower)
  );
  if (monthToken !== undefined) {
    const targetM = MONTH_ALIASES[monthToken] + 1;
    const [curY, curM] = currentMonth.split('-').map(Number);
    const yearMatch = new RegExp(`\\b${monthToken}\\b\\s+(\\d{4})`, 'i').exec(lower);
    let year = yearMatch ? Number(yearMatch[1]) : curY;
    if (!yearMatch && targetM > curM) year -= 1;
    return `${year}-${String(targetM).padStart(2, '0')}`;
  }

  return currentMonth;
}

function answerBudgetStatus(ctx: AssistantContext, month: string): AssistantReply {
  const label = formatMonthLabel(month);
  if (ctx.budgets.length === 0) {
    return {
      text: `You haven't set any budgets yet. Adding a monthly limit per category helps catch overspending early.`,
      actions: [
        { label: 'Create a budget', route: '/budgets/add' },
        { label: 'Open budgets', route: '/budgets' },
      ],
    };
  }

  const lines = getBudgetLines(ctx.budgets, ctx.transactions, month);
  const totalLimit = lines.reduce((s, l) => s + l.limit, 0);
  const totalSpent = lines.reduce((s, l) => s + l.spent, 0);
  const over = lines.filter((l) => l.remaining < 0);
  const near = lines.filter((l) => l.remaining >= 0 && l.percent >= 80);

  let summary: string;
  if (over.length > 0) {
    summary = `You're over budget in ${over.map((l) => l.category).join(', ')} for ${label}. Total budgets: ${formatMoney(totalLimit)}, spent ${formatMoney(totalSpent)}.`;
  } else {
    summary = `You're within budget for ${label}. You've spent ${formatMoney(totalSpent)} of ${formatMoney(totalLimit)} (${Math.round((totalSpent / totalLimit) * 100)}%).`;
  }

  const bullets = lines
    .slice(0, 5)
    .map((l) =>
      l.remaining < 0
        ? `${l.category}: ${formatMoney(-l.remaining)} over (${formatMoney(l.spent)} of ${formatMoney(l.limit)})`
        : `${l.category}: ${formatMoney(l.remaining)} left (${Math.round(l.percent)}% used)`
    );

  if (near.length > 0) {
    bullets.push(`Close to limit: ${near.map((l) => l.category).join(', ')} (80%+ used)`);
  }

  return {
    text: summary,
    bullets,
    actions: [
      { label: 'Open budgets', route: '/budgets' },
      { label: 'Add budget', route: '/budgets/add' },
    ],
  };
}

function answerCategorySpend(
  categories: string[],
  ctx: AssistantContext,
  month: string
): AssistantReply {
  const label = formatMonthLabel(month);
  const previousMonth = shiftMonth(month, -1);

  const parts: string[] = [];
  const bullets: string[] = [];
  const budgetsByCategory = new Map(ctx.budgets.map((b) => [b.category, b.limit]));

  for (const category of categories) {
    const current = sumByTypeAndCategory(ctx.transactions, month, 'expense', category);
    const previous = sumByTypeAndCategory(ctx.transactions, previousMonth, 'expense', category);
    parts.push(`${category}: ${formatMoney(current.total)}`);
    let bullet = `${current.count} ${current.count === 1 ? 'transaction' : 'transactions'}`;
    if (previous.total > 0) {
      const diff = ((current.total - previous.total) / previous.total) * 100;
      bullet += ` • ${diff >= 0 ? '+' : ''}${Math.round(diff)}% vs ${formatMonthLabel(previousMonth)}`;
    }
    const limit = budgetsByCategory.get(category);
    if (limit !== undefined) {
      const remaining = limit - current.total;
      bullet +=
        remaining >= 0
          ? ` • ${formatMoney(remaining)} left of ${formatMoney(limit)} budget`
          : ` • ${formatMoney(-remaining)} over ${formatMoney(limit)} budget`;
    }
    bullets.push(bullet);
  }

  return {
    text: `Here's what you spent on ${categories.join(' & ')} in ${label}: ${parts.join(', ')}.`,
    bullets,
    actions: [
      {
        label: categories.length === 1 ? `View ${categories[0]} activity` : 'View activity',
        route: '/(tabs)/activity',
        params: categories.length === 1 ? { category: categories[0], month } : { month },
      },
    ],
  };
}

function answerMonthSummary(
  ctx: AssistantContext,
  month: string,
  focus: 'all' | 'income' | 'expense'
): AssistantReply {
  const label = formatMonthLabel(month);
  const monthTx = ctx.transactions.filter((t) => t.date.startsWith(month));
  let income = 0;
  let expense = 0;
  for (const t of monthTx) {
    if (t.type === 'income') income += t.amount;
    if (t.type === 'expense') expense += t.amount;
  }
  const net = income - expense;

  if (focus === 'income') {
    return {
      text:
        income === 0
          ? `No income recorded in ${label} yet.`
          : `Your income in ${label} is ${formatMoney(income)}.`,
      bullets:
        income > 0
          ? topCategories(ctx.transactions, month, 'income', 3).map(
              (c) => `${c.category}: ${formatMoney(c.amount)}`
            )
          : undefined,
      actions: [{ label: 'Open activity', route: '/(tabs)/activity', params: { month } }],
    };
  }

  if (focus === 'expense') {
    return {
      text:
        expense === 0
          ? `No expenses recorded in ${label} yet.`
          : `You spent ${formatMoney(expense)} in ${label} across ${
              monthTx.filter((t) => t.type === 'expense').length
            } transactions.`,
      bullets: topCategories(ctx.transactions, month, 'expense', 3).map(
        (c) => `${c.category}: ${formatMoney(c.amount)} (${Math.round(c.percent)}%)`
      ),
      actions: [{ label: 'Open activity', route: '/(tabs)/activity', params: { month } }],
    };
  }

  return {
    text:
      income === 0 && expense === 0
        ? `There are no transactions recorded in ${label} yet. You can log one right here by typing something like "Spent ₹240 on lunch".`
        : `In ${label}, you earned ${formatMoney(income)} and spent ${formatMoney(expense)} — net ${
            net >= 0 ? 'saved' : 'overspent'
          } ${formatMoney(Math.abs(net))}.`,
    bullets: topCategories(ctx.transactions, month, 'expense', 3).map(
      (c) => `Top spend • ${c.category}: ${formatMoney(c.amount)}`
    ),
    actions: [
      { label: 'Open reports', route: '/reports' },
      { label: 'Open activity', route: '/(tabs)/activity', params: { month } },
    ],
  };
}

function topCategories(
  transactions: AssistantTransaction[],
  month: string,
  type: 'expense' | 'income',
  count: number
): { category: string; amount: number; percent: number }[] {
  const totals = new Map<string, number>();
  let sum = 0;
  for (const t of transactions) {
    if (t.type !== type || !t.date.startsWith(month)) continue;
    const category = t.category || 'Other';
    totals.set(category, (totals.get(category) ?? 0) + t.amount);
    sum += t.amount;
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({
      category,
      amount,
      percent: sum > 0 ? (amount / sum) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, count);
}

function answerAfford(input: string, ctx: AssistantContext, month: string): AssistantReply {
  const amount = parseAmount(input);
  if (amount <= 0) {
    return {
      text: 'Tell me the amount you want to check, like "Can I afford ₹5,000?".',
      suggestions: ['Can I afford ₹5,000?', 'Can I afford ₹2,000 on food?'],
    };
  }

  const totalBalance = ctx.accounts.reduce((s, a) => s + a.balance, 0);
  const lower = input.toLowerCase();
  const category = matchWordList(lower, EXPENSE_KEYWORDS);
  const lines = getBudgetLines(ctx.budgets, ctx.transactions, month);

  const relevantBudget = category ? lines.find((l) => l.category === category) : undefined;
  const budgetRemaining = relevantBudget
    ? relevantBudget.remaining
    : lines.length > 0
      ? lines.reduce((s, l) => s + Math.max(0, l.remaining), 0)
      : null;

  const afterBalance = totalBalance - amount;
  const canAffordBalance = afterBalance >= 0;
  let text: string;
  if (ctx.accounts.length === 0) {
    text = `Add an account and its balance first so I can check what you can afford.`;
  } else if (!canAffordBalance) {
    text = `That would exceed your total account balance of ${formatMoney(totalBalance)} by ${formatMoney(-afterBalance)}.`;
  } else {
    text = `Yes, you can afford ${formatMoney(amount)} based on cash balance — your accounts hold ${formatMoney(totalBalance)} and would have ${formatMoney(afterBalance)} left.`;
  }

  const bullets: string[] = [];
  if (category && relevantBudget) {
    bullets.push(
      relevantBudget.remaining >= amount
        ? `Within your ${category} budget: ${formatMoney(relevantBudget.remaining)} left before this purchase.`
        : `Careful: only ${formatMoney(Math.max(0, relevantBudget.remaining))} left in your ${category} budget.`
    );
  } else if (budgetRemaining !== null && !category) {
    bullets.push(`Unspent budget buffer across categories: ${formatMoney(budgetRemaining)}.`);
  }

  return {
    text,
    bullets: bullets.length > 0 ? bullets : undefined,
    actions:
      ctx.accounts.length === 0
        ? [{ label: 'Add an account', route: '/accounts/add' }]
        : [{ label: 'View wallets', route: '/(tabs)/wallets' }],
  };
}

function answerBalance(ctx: AssistantContext): AssistantReply {
  if (ctx.accounts.length === 0) {
    return {
      text: 'You have no accounts yet. Add a bank, cash, or card account to track balances.',
      actions: [{ label: 'Add an account', route: '/accounts/add' }],
    };
  }
  const total = ctx.accounts.reduce((s, a) => s + a.balance, 0);
  const bullets = [...ctx.accounts]
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 5)
    .map((a) => `${a.name}: ${formatMoney(a.balance)}`);

  return {
    text: `Your total balance across ${ctx.accounts.length} ${ctx.accounts.length === 1 ? 'account' : 'accounts'} is ${formatMoney(total)}.`,
    bullets,
    actions: [{ label: 'Open wallets', route: '/(tabs)/wallets' }],
  };
}

function answerGoals(ctx: AssistantContext): AssistantReply {
  if (ctx.goals.length === 0) {
    return {
      text: 'You have no savings goals yet. Creating a goal with auto-save makes saving automatic.',
      actions: [{ label: 'Create a goal', route: '/goals/add' }],
    };
  }

  const totalSaved = ctx.goals.reduce((s, g) => s + g.savedAmount, 0);
  const totalTarget = ctx.goals.reduce((s, g) => s + g.targetAmount, 0);
  const percent = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  const bullets = [...ctx.goals]
    .sort((a, b) => b.savedAmount / (b.targetAmount || 1) - a.savedAmount / (a.targetAmount || 1))
    .slice(0, 4)
    .map((g) => {
      const p = g.targetAmount > 0 ? Math.round((g.savedAmount / g.targetAmount) * 100) : 0;
      const remaining = Math.max(0, g.targetAmount - g.savedAmount);
      return p >= 100
        ? `${g.name}: completed (${formatMoney(g.savedAmount)})`
        : `${g.name}: ${p}% • ${formatMoney(remaining)} to go${
            g.autoSave?.enabled
              ? ` • auto-save ${formatMoney(g.autoSave.amount)} (${g.autoSave.frequency})`
              : ''
          }`;
    });

  return {
    text: `You've saved ${formatMoney(totalSaved)} of ${formatMoney(totalTarget)} across your goals (${percent}%).`,
    bullets,
    actions: [
      { label: 'Open goals', route: '/goals' },
      { label: 'Add goal', route: '/goals/add' },
    ],
  };
}

function answerTopExpenses(ctx: AssistantContext, month: string): AssistantReply {
  const expenses = ctx.transactions
    .filter((t) => t.type === 'expense' && t.date.startsWith(month))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3);

  if (expenses.length === 0) {
    return {
      text: `No expenses recorded in ${formatMonthLabel(month)} yet.`,
      actions: [{ label: 'Open activity', route: '/(tabs)/activity', params: { month } }],
    };
  }

  const todayISO =
    monthKeyOf(month) === monthKeyOf(toISODate(ctx.now ?? new Date()))
      ? toISODate(ctx.now ?? new Date())
      : '';
  const accountNames = new Map(ctx.accounts.map((a) => [a.id, a.name]));

  return {
    text: `Your biggest expenses in ${formatMonthLabel(month)}:`,
    bullets: expenses.map((t) => {
      const label = t.note || t.category || 'Expense';
      const dateLabel = todayISO ? formatShortDate(t.date, todayISO) : t.date;
      return `${label} (${t.category || 'Other'}): ${formatMoney(t.amount)} • ${dateLabel}${
        accountNames.get(t.accountId) ? ` • ${accountNames.get(t.accountId)}` : ''
      }`;
    }),
    actions: [{ label: 'Open activity', route: '/(tabs)/activity', params: { month } }],
  };
}

function helpReply(): AssistantReply {
  return {
    text: 'I run entirely on your device — no internet or account needed. I can log transactions, answer money questions, and surface quick insights from your data.',
    bullets: [
      'Log: "Spent ₹240 on lunch yesterday" / "Received ₹15,000 freelance"',
      'Budgets: "Am I over budget?" • "How much can I spend today?"',
      'Spending: "Food spending last month" • "Biggest expenses"',
      'Trends: "Compare to last month" • "Any insights?"',
      'Find: "Show recent transactions" • "Find uber"',
      'Balances, goals, affordability, and monthly summaries',
    ],
    suggestions: ['Spent ₹240 on lunch', 'How much can I spend today?', 'Compare to last month', 'Any insights?'],
    meta: { intent: 'help', confidence: 1 },
  };
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

function extractMentionedExpenseCategories(lower: string): string[] {
  const found = new Set<string>();
  for (const entry of EXPENSE_KEYWORDS) {
    if (entry.category === 'Other') continue;
    for (const word of entry.words) {
      if (new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i').test(lower)) {
        found.add(entry.category);
        break;
      }
    }
  }
  // Also match explicit category names (e.g. "other").
  for (const category of ASSISTANT_EXPENSE_CATEGORIES) {
    if (category !== 'Other' && new RegExp(`\\b${category.toLowerCase()}\\b`, 'i').test(lower)) {
      found.add(category);
    }
  }
  return [...found];
}

export function askAssistant(rawInput: string, ctx: AssistantContext): AssistantReply {
  const input = rawInput.trim();
  if (!input) {
    return {
      text: 'Type a question or a transaction to get started.',
      suggestions: [...ASSISTANT_SUGGESTIONS.slice(0, 3)],
    };
  }

  const lower = input.toLowerCase();
  const now = ctx.now ?? new Date();
  const todayISO = toISODate(now);
  const currentMonth = monthKeyOf(todayISO);
  const targetMonth = parseTargetMonth(lower, currentMonth);

  const isQuestion =
    input.includes('?') ||
    /\b(how much|how many|am i|are we|can i|could i|should i|did i|do i|does|what|whats|what's|which|show me|tell me|is my|are my)\b/i.test(
      lower
    );

  // 1. Greetings & help
  if (
    /^(hi|hello|hey|yo|namaste|help)[!.\s?]*$/i.test(input) ||
    /what can you do|how do you work/.test(lower)
  ) {
    return helpReply();
  }

  // 2. Direct navigation requests ("open budgets", "go to goals", "add budget")
  if (/^(?:open|go to|show)\s+(budgets?|goals?|reports?|settings|wallets?|activity)/.test(lower)) {
    if (/budget/.test(lower)) {
      return {
        text: 'Here is a shortcut to your budgets.',
        actions: [
          { label: 'Open budgets', route: '/budgets' },
          { label: 'Add budget', route: '/budgets/add' },
        ],
        meta: { intent: 'navigate', confidence: 0.95 },
      };
    }
    if (/goal/.test(lower)) {
      return {
        text: 'Jump straight to your goals:',
        actions: [{ label: 'Open goals', route: '/goals' }],
        meta: { intent: 'navigate', confidence: 0.95 },
      };
    }
    if (/report/.test(lower)) {
      return {
        text: 'Open your full financial reports:',
        actions: [{ label: 'Open reports', route: '/reports' }],
        meta: { intent: 'navigate', confidence: 0.95 },
      };
    }
    if (/wallet/.test(lower)) {
      return {
        text: 'View all your accounts and balances:',
        actions: [{ label: 'Open wallets', route: '/(tabs)/wallets' }],
        meta: { intent: 'navigate', confidence: 0.95 },
      };
    }
    if (/activity/.test(lower)) {
      return {
        text: 'View your transaction history:',
        actions: [{ label: 'Open activity', route: '/(tabs)/activity' }],
        meta: { intent: 'navigate', confidence: 0.95 },
      };
    }
  }

  // 3. Affordability checks ("Can I afford ₹5,000?") — before quick-add
  if (
    /\b(can i|could i|should i)\s+(?:afford|buy|spend)\b/.test(lower) &&
    (parseAmount(input) > 0 || /afford/.test(lower))
  ) {
    return { ...answerAfford(input, ctx, currentMonth), meta: { intent: 'affordability', confidence: 0.9, month: currentMonth } };
  }

  // 4. Budget status ("Am I over budget?", "budget status", "add a budget")
  if (/^(add|create|new|set)\s+(?:a\s+)?budget/.test(lower) && !isQuestion) {
    return {
      text: 'You can set a monthly category limit on the Add Budget screen:',
      actions: [{ label: 'Add budget', route: '/budgets/add' }],
    };
  }
  if (
    /\bbudgets?\b/.test(lower) &&
    (isQuestion || /status|over|left|remaining|summary|limits|how/.test(lower))
  ) {
    return { ...answerBudgetStatus(ctx, targetMonth), meta: { intent: 'budget_status', confidence: 0.95, month: targetMonth } };
  }

  // 5. Category-specific spending ("How much did I spend on Food?", "food spending last month")
  const mentionedCategories = extractMentionedExpenseCategories(lower);
  if (mentionedCategories.length > 0 && (isQuestion || /\b(spending|total)\b/.test(lower))) {
    return { ...answerCategorySpend(mentionedCategories, ctx, targetMonth), meta: { intent: 'category_spend', confidence: 0.9, month: targetMonth } };
  }

  // 6. Biggest / top expenses
  if (
    /\b(biggest|largest|highest|most expensive|top)\b/.test(lower) &&
    /\b(expense|expenses|spend|spending|purchase|purchases|transaction)/.test(lower)
  ) {
    return { ...answerTopExpenses(ctx, targetMonth), meta: { intent: 'top_expenses', confidence: 0.9, month: targetMonth } };
  }

  // 6b. Recent transactions / history
  if ((/\b(recent|latest|last)\b/.test(lower) && /\b(transactions?|payments?|expenses?|activity|history)\b/.test(lower)) || /^recent$/.test(lower)) {
    return answerRecentTransactions(ctx, todayISO, 6);
  }

  // 6c. Daily safe spend / "how much can I spend today"
  if (
    (/\b(how much|what)\b/.test(lower) && /\b(spend|safe|left)\b/.test(lower) && /\b(today|daily|day|per day)\b/.test(lower)) ||
    /\b(daily limit|safe to spend|spend today)\b/.test(lower)
  ) {
    return answerDailySafeSpend(ctx, todayISO);
  }

  // 6d. Month comparison / trend
  if (/\b(compare|comparison|vs|versus|trend|more than last|less than last)\b/.test(lower) && /\b(month|last month|spending|expense|income)\b/.test(lower)) {
    // "compare to last month" should compare current month vs previous by default.
    const explicitMonth = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december)\b/.test(lower)
      ? targetMonth
      : currentMonth;
    return answerMonthComparison(ctx, explicitMonth);
  }
  if (/\bcompare\b/.test(lower) && /\b(last month|previous month)\b/.test(lower)) {
    return answerMonthComparison(ctx, currentMonth);
  }

  // 6e. Insights / advice / warnings
  if (/\b(insight|insights|advice|tips?|warning|warnings|alert|alerts|anything i should know|how am i doing|financial health)\b/.test(lower)) {
    return answerInsights(ctx, targetMonth, todayISO);
  }

  // 6f. Search transactions by free-text term
  const searchReply = answerSearchTransactions(input, ctx, todayISO);
  if (searchReply) return searchReply;

  // 7. Month summary / income / expense totals
  if (
    (isQuestion || /\b(summary|overview|spending|this month|last month)\b/.test(lower)) &&
    /\b(spend|spent|spending|expense|expenses|income|earn|earned|summary|overview|net|saved|this month|last month)\b/.test(
      lower
    )
  ) {
    const focus =
      /\b(income|earn|earned)\b/.test(lower) && !/\b(expense|spent|spend|spending)\b/.test(lower)
        ? 'income'
        : /\b(expense|expenses)\b/.test(lower) && !/\b(income|summary|overview)\b/.test(lower)
          ? 'expense'
          : 'all';
    return { ...answerMonthSummary(ctx, targetMonth, focus), meta: { intent: 'month_summary', confidence: 0.9, month: targetMonth } };
  }

  // 8. Goals
  if (/\bgoals?\b/.test(lower)) {
    return { ...answerGoals(ctx), meta: { intent: 'goals', confidence: 0.95 } };
  }

  // 9. Balance / net worth
  if (/\b(balance|net worth|wallets?)\b/.test(lower) || (/accounts?/.test(lower) && isQuestion)) {
    return { ...answerBalance(ctx), meta: { intent: 'balance', confidence: 0.95 } };
  }

  // 10. Quick-add transaction logging (statements only, not questions)
  const incomeSignal = INCOME_TRIGGER.test(lower);
  const expenseSignal = EXPENSE_TRIGGER.test(lower);
  const currencySignal = CURRENCY_TOKEN.test(input);
  if (!isQuestion && (incomeSignal || expenseSignal || currencySignal)) {
    const amount = parseAmount(input);
    const type: 'expense' | 'income' =
      incomeSignal && !expenseSignal
        ? 'income'
        : expenseSignal && !incomeSignal
          ? 'expense'
          : incomeSignal
            ? 'income'
            : 'expense';

    if (amount <= 0) {
      return {
        text: `I couldn't find a valid amount greater than zero. Try something like "${
          type === 'income' ? 'Received ₹5,000 freelance' : 'Spent ₹240 on lunch'
        }".`,
        suggestions:
          type === 'income'
            ? ['Received ₹5,000 freelance', 'Salary ₹45,000']
            : ['Spent ₹240 on lunch', 'Paid ₹1,200 for electricity yesterday'],
        meta: { intent: 'quick_add', confidence: 0.4 },
      };
    }

    const draft = buildDraft(input, type, amount, ctx, todayISO);

    if (ctx.accounts.length === 0 || !draft.accountId) {
      return {
        text: `I understood ${type} of ${formatMoney(amount)}, but you need an account before I can save transactions.`,
        actions: [{ label: 'Add an account', route: '/accounts/add' }],
        meta: { intent: 'quick_add', confidence: 0.7 },
      };
    }

    const account = ctx.accounts.find((a) => a.id === draft.accountId);
    const dateLabel = formatShortDate(draft.date, todayISO);
    const confidence = (categoryFromDraft(draft) !== 'Other' ? 0.9 : 0.72);
    return {
      text: `Looks like ${type === 'income' ? 'an income' : 'an expense'} of ${formatMoney(amount)} under ${
        draft.category
      } (${dateLabel}${account ? ` • ${account.name}` : ''}). Check the details below and tap Save:`,
      draft,
      meta: { intent: 'quick_add', confidence },
    };
  }

  // 11. Graceful fallback (context-aware suggestions)
  const fallbackSuggestions = pickContextualSuggestions(ctx, targetMonth, todayISO);
  return {
    text: "I didn't quite catch that. I work offline using patterns, so try phrasing it as a transaction or one of these:",
    suggestions: fallbackSuggestions.length > 0 ? fallbackSuggestions : ASSISTANT_SUGGESTIONS.slice(0, 4),
    meta: { intent: 'fallback', confidence: 0.2 },
  };
}
