export const AUTO_SAVE_FREQUENCIES = ['daily', 'weekly', 'monthly'] as const;

export type AutoSaveFrequency = (typeof AUTO_SAVE_FREQUENCIES)[number];

export const AUTO_SAVE_FREQUENCY_LABELS: Record<AutoSaveFrequency, string> = {
  daily: 'day',
  weekly: 'week',
  monthly: 'month',
};

export type AutoSaveConfig = {
  enabled: boolean;
  amount: number;
  frequency: AutoSaveFrequency;
  anchorDay: number; // 1-31, keeps the original day-of-month for monthly plans
  nextRunDate: string; // YYYY-MM-DD (local calendar date)
  lastAppliedDate: string; // YYYY-MM-DD or ''
};

export type AutoSaveInput = Pick<AutoSaveConfig, 'enabled' | 'amount' | 'frequency'>;

/** Caps how many missed contributions a single sync will apply after long inactivity. */
export const MAX_AUTO_SAVE_CATCH_UP = 5;

export type AutoSaveTarget = {
  targetAmount: number;
  savedAmount: number;
  autoSave?: AutoSaveConfig | null;
};

export type AutoContributionResult<T extends AutoSaveTarget> = {
  goals: T[];
  count: number;
  total: number;
};

export function isAutoSaveFrequency(value: unknown): value is AutoSaveFrequency {
  return AUTO_SAVE_FREQUENCIES.some((item) => item === value);
}

export function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day, 12);
  return (
    parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day
  );
}

export function isValidAutoSaveConfig(value: unknown): value is AutoSaveConfig {
  if (typeof value !== 'object' || value === null) return false;
  const config = value as Record<string, unknown>;
  return (
    typeof config.enabled === 'boolean' &&
    typeof config.amount === 'number' &&
    Number.isFinite(config.amount) &&
    config.amount > 0 &&
    isAutoSaveFrequency(config.frequency) &&
    typeof config.anchorDay === 'number' &&
    Number.isInteger(config.anchorDay) &&
    config.anchorDay >= 1 &&
    config.anchorDay <= 31 &&
    isValidISODate(config.nextRunDate) &&
    (config.lastAppliedDate === '' || isValidISODate(config.lastAppliedDate))
  );
}

function toISODate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseDateParts(date: string): { year: number; month: number; day: number } | null {
  if (!isValidISODate(date)) return null;
  const [year, month, day] = date.split('-').map(Number);
  return { year, month, day };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0, 12).getDate();
}

export function addDays(date: string, days: number): string {
  const parts = parseDateParts(date);
  if (!parts) return date;
  const parsed = new Date(parts.year, parts.month - 1, parts.day + days, 12);
  return toISODate(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate());
}

/** First scheduled date strictly after `fromDate`, preserving the monthly anchor day. */
export function nextAutoSaveDate(
  fromDate: string,
  frequency: AutoSaveFrequency,
  anchorDay?: number
): string {
  const parts = parseDateParts(fromDate);
  if (!parts) return fromDate;

  if (frequency === 'daily') return addDays(fromDate, 1);
  if (frequency === 'weekly') return addDays(fromDate, 7);

  const targetDay = Math.min(Math.max(1, anchorDay ?? parts.day), 31);
  let year = parts.year;
  let month = parts.month + 1;
  if (month > 12) {
    year += 1;
    month = 1;
  }
  return toISODate(year, month, Math.min(targetDay, daysInMonth(year, month)));
}

export function buildAutoSaveConfig(
  input: AutoSaveInput,
  today: string,
  existing?: AutoSaveConfig | null
): AutoSaveConfig {
  const parts = parseDateParts(today);
  return {
    enabled: input.enabled,
    amount: input.amount,
    frequency: input.frequency,
    anchorDay: existing?.anchorDay ?? parts?.day ?? 1,
    nextRunDate: today,
    lastAppliedDate: existing?.lastAppliedDate ?? '',
  };
}

/** Preserves the schedule on amount edits; re-anchors when enabling or changing frequency. */
export function mergeAutoSaveConfig(
  existing: AutoSaveConfig | undefined,
  input: AutoSaveInput,
  today: string
): AutoSaveConfig {
  if (!existing) return buildAutoSaveConfig(input, today);
  if ((!existing.enabled && input.enabled) || existing.frequency !== input.frequency) {
    return buildAutoSaveConfig(input, today, existing);
  }
  return {
    ...existing,
    enabled: input.enabled,
    amount: input.amount,
    frequency: input.frequency,
  };
}

function toDayNumber(date: string): number {
  const parts = parseDateParts(date);
  if (!parts) return 0;
  return Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000);
}

/** Moves a due date past `today` while preserving the plan's cadence and anchor day. */
export function skipDueDates(
  fromDate: string,
  today: string,
  frequency: AutoSaveFrequency,
  anchorDay: number
): string {
  const diffDays = Math.max(0, toDayNumber(today) - toDayNumber(fromDate));
  let candidate: string;

  if (frequency === 'daily') {
    candidate = addDays(fromDate, diffDays);
  } else if (frequency === 'weekly') {
    candidate = addDays(fromDate, Math.floor(diffDays / 7) * 7);
  } else {
    const from = parseDateParts(fromDate);
    const to = parseDateParts(today);
    if (!from || !to) return addDays(today, 1);
    const monthsAhead = Math.max(0, (to.year - from.year) * 12 + (to.month - from.month) - 1);
    candidate = nextAutoSaveDate(fromDate, 'monthly', anchorDay);
    for (let i = 0; i < monthsAhead; i += 1) {
      candidate = nextAutoSaveDate(candidate, 'monthly', anchorDay);
    }
  }

  while (candidate <= today) {
    candidate = nextAutoSaveDate(candidate, frequency, anchorDay);
  }
  return candidate;
}

function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/** Applies all due contributions once, bounded by MAX_AUTO_SAVE_CATCH_UP per goal. */
export function applyDueAutoContributions<T extends AutoSaveTarget>(
  goals: T[],
  today: string
): AutoContributionResult<T> {
  if (!isValidISODate(today)) return { goals, count: 0, total: 0 };

  let count = 0;
  let total = 0;

  const updatedGoals = goals.map((goal) => {
    const plan = goal.autoSave;
    if (
      !plan ||
      !plan.enabled ||
      plan.amount <= 0 ||
      !isValidISODate(plan.nextRunDate) ||
      goal.savedAmount >= goal.targetAmount
    ) {
      return goal;
    }

    let savedAmount = goal.savedAmount;
    let nextRunDate = plan.nextRunDate;
    let lastAppliedDate = plan.lastAppliedDate;
    let applied = 0;

    while (nextRunDate <= today && applied < MAX_AUTO_SAVE_CATCH_UP) {
      const remaining = Math.max(0, goal.targetAmount - savedAmount);
      if (remaining <= 0) break;
      const contribution = Math.min(plan.amount, remaining);
      savedAmount = roundMoney(savedAmount + contribution);
      total = roundMoney(total + contribution);
      count += 1;
      applied += 1;
      lastAppliedDate = nextRunDate;
      nextRunDate = nextAutoSaveDate(nextRunDate, plan.frequency, plan.anchorDay);
    }

    // Skip any remaining backlog so old dates never bunch up on the next launch.
    if (nextRunDate <= today) {
      nextRunDate = skipDueDates(nextRunDate, today, plan.frequency, plan.anchorDay);
    }

    if (applied === 0) return goal;

    return {
      ...goal,
      savedAmount,
      autoSave: { ...plan, nextRunDate, lastAppliedDate },
    };
  });

  return { goals: updatedGoals, count, total };
}

export function parseAmountInput(value: string): number | null {
  const cleaned = value.trim().replace(/,/g, '');
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateAutoSaveInput(
  amountText: string,
  frequency: AutoSaveFrequency,
  targetAmount: number
): { input: AutoSaveInput; error: '' } | { input: null; error: string } {
  const amount = parseAmountInput(amountText);
  if (amount === null || amount <= 0) {
    return { input: null, error: 'Enter an auto-save amount greater than zero.' };
  }
  if (amount > targetAmount) {
    return { input: null, error: 'Auto-save amount cannot exceed the target amount.' };
  }
  return { input: { enabled: true, amount, frequency }, error: '' };
}
