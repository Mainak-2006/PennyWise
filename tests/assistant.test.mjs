import assert from 'node:assert/strict';
import test from 'node:test';

import {
  askAssistant,
  parseAmount,
  parseTransactionDate,
} from '../src/modules/dashboard/services/assistant.ts';

const NOW = new Date(2026, 11, 29, 12, 0, 0); // Tue 29 Dec 2026 local time

function makeContext(overrides = {}) {
  return {
    accounts: [
      { id: 'acc-cash', name: 'Cash', type: 'cash', balance: 5000 },
      { id: 'acc-sbi', name: 'SBI Savings', type: 'bank', balance: 45000 },
    ],
    transactions: [
      {
        id: 't1',
        type: 'expense',
        amount: 300,
        accountId: 'acc-sbi',
        category: 'Food',
        note: 'Lunch',
        date: '2026-12-20',
      },
      {
        id: 't2',
        type: 'expense',
        amount: 200,
        accountId: 'acc-cash',
        category: 'Food',
        note: 'Snacks',
        date: '2026-12-25',
      },
      {
        id: 't3',
        type: 'expense',
        amount: 800,
        accountId: 'acc-sbi',
        category: 'Transport',
        note: 'Uber',
        date: '2026-12-26',
      },
      {
        id: 't4',
        type: 'income',
        amount: 40000,
        accountId: 'acc-sbi',
        category: 'Salary',
        note: 'Salary',
        date: '2026-12-01',
      },
      {
        id: 't5',
        type: 'expense',
        amount: 900,
        accountId: 'acc-sbi',
        category: 'Food',
        note: 'Nov groceries',
        date: '2026-11-15',
      },
    ],
    budgets: [
      { id: 'b1', category: 'Food', limit: 1000 },
      { id: 'b2', category: 'Transport', limit: 2000 },
    ],
    goals: [
      {
        id: 'g1',
        name: 'Emergency Fund',
        targetAmount: 10000,
        savedAmount: 4000,
        targetDate: '',
        autoSave: {
          enabled: true,
          amount: 500,
          frequency: 'weekly',
          nextRunDate: '2027-01-01',
        },
      },
    ],
    now: NOW,
    ...overrides,
  };
}

test('parseAmount handles currency symbols, commas, decimals, and k suffix', () => {
  assert.equal(parseAmount('spent ₹1,250.50 on lunch'), 1250.5);
  assert.equal(parseAmount('paid Rs 1,200 for bill'), 1200);
  assert.equal(parseAmount('INR 800 groceries'), 800);
  assert.equal(parseAmount('bought shoes for 1.5k'), 1500);
  assert.equal(parseAmount('spent 5k on shopping'), 5000);
  assert.equal(parseAmount('coffee 180'), 180);
  assert.equal(parseAmount('no numbers here'), 0);
});

test('parseAmount ignores numbers that belong to dates', () => {
  assert.equal(parseAmount('spent 300 on lunch on 2026-12-25'), 300);
  assert.equal(parseAmount('paid 450 for cab 2 days ago'), 450);
  assert.equal(parseAmount('lunch 250 on 25/12/2026'), 250);
});

test('parseTransactionDate handles relative, weekday, ISO, slash, and month-name dates', () => {
  assert.equal(parseTransactionDate('lunch', '2026-12-29'), '2026-12-29');
  assert.equal(parseTransactionDate('lunch yesterday', '2026-12-29'), '2026-12-28');
  assert.equal(parseTransactionDate('day before yesterday cab', '2026-12-29'), '2026-12-27');
  assert.equal(parseTransactionDate('3 days ago dinner', '2026-12-29'), '2026-12-26');
  assert.equal(parseTransactionDate('lunch last friday', '2026-12-29'), '2026-12-25');
  assert.equal(parseTransactionDate('lunch on monday', '2026-12-29'), '2026-12-28');
  assert.equal(parseTransactionDate('cab on 2026-12-24', '2026-12-29'), '2026-12-24');
  assert.equal(parseTransactionDate('cab on 25/12/2026', '2026-12-29'), '2026-12-25');
  assert.equal(parseTransactionDate('15 dec groceries', '2026-12-29'), '2026-12-15');
  assert.equal(parseTransactionDate('groceries dec 14', '2026-12-29'), '2026-12-14');
  assert.equal(parseTransactionDate('invalid date 2026-02-30', '2026-12-29'), '2026-12-29');
});

test('quick-add parses a simple expense with category, account default, and note', () => {
  const reply = askAssistant('Spent ₹240 on lunch', makeContext());
  assert.ok(reply.draft);
  assert.equal(reply.draft.type, 'expense');
  assert.equal(reply.draft.amount, 240);
  assert.equal(reply.draft.category, 'Food');
  assert.equal(reply.draft.note, 'Lunch');
  assert.equal(reply.draft.accountId, 'acc-cash');
  assert.equal(reply.draft.date, '2026-12-29');
});

test('quick-add parses bills, explicit account, yesterday, and currency formatting', () => {
  const reply = askAssistant('paid 1,200 for electricity bill from SBI yesterday', makeContext());
  assert.ok(reply.draft);
  assert.equal(reply.draft.amount, 1200);
  assert.equal(reply.draft.category, 'Bills');
  assert.equal(reply.draft.accountId, 'acc-sbi');
  assert.equal(reply.draft.date, '2026-12-28');
  assert.equal(reply.draft.note, 'Electricity bill');
});

test('quick-add parses income with freelance keyword and account', () => {
  const reply = askAssistant('Received ₹15,000 freelance into SBI Savings', makeContext());
  assert.ok(reply.draft);
  assert.equal(reply.draft.type, 'income');
  assert.equal(reply.draft.amount, 15000);
  assert.equal(reply.draft.category, 'Freelance');
  assert.equal(reply.draft.accountId, 'acc-sbi');
  assert.equal(reply.draft.note, 'Freelance');
});

test('quick-add uses cash type hint when account name is not mentioned', () => {
  const reply = askAssistant('bought groceries for 850 in cash', makeContext());
  assert.ok(reply.draft);
  assert.equal(reply.draft.category, 'Food');
  assert.equal(reply.draft.accountId, 'acc-cash');
  assert.equal(reply.draft.note, 'Groceries');
});

test('quick-add defaults unknown category to Other with a clean note', () => {
  const reply = askAssistant('spent 99 on haircut', makeContext());
  assert.ok(reply.draft);
  assert.equal(reply.draft.category, 'Other');
  assert.equal(reply.draft.note, 'Haircut');
});

test('missing or zero amount prompts for a valid amount instead of returning a draft', () => {
  for (const input of ['spent zero on lunch', 'spent 0 on lunch', 'paid rs. on food']) {
    const reply = askAssistant(input, makeContext());
    assert.equal(reply.draft, undefined);
    assert.ok(reply.suggestions && reply.suggestions.length > 0);
  }
});

test('missing accounts returns an add-account action instead of a savable draft', () => {
  const reply = askAssistant('spent 240 on lunch', makeContext({ accounts: [] }));
  assert.equal(reply.draft, undefined);
  assert.ok(reply.actions.some((a) => a.route === '/accounts/add'));
});

test('questions containing numbers are not mistaken for quick-add drafts', () => {
  const afford = askAssistant('Can I afford ₹5,000?', makeContext());
  assert.equal(afford.draft, undefined);
  assert.match(afford.text, /can afford/i);

  const spend = askAssistant('How much did I spend on Food?', makeContext());
  assert.equal(spend.draft, undefined);
  assert.match(spend.text, /500\.00/);

  const count = askAssistant('Did I spend 1000 on transport?', makeContext());
  assert.equal(count.draft, undefined);
});

test('category spend reports totals, budget remaining, and prior-month comparison', () => {
  const reply = askAssistant('How much did I spend on Food?', makeContext());
  assert.match(reply.text, /₹500\.00/);
  const joined = (reply.bullets ?? []).join('\n');
  assert.match(joined, /₹500\.00 left of ₹1,000\.00 budget/);
  assert.match(joined, /vs Nov 2026/);
});

test('category spend supports last month and month names', () => {
  const reply = askAssistant('Food spending last month', makeContext());
  assert.match(reply.text, /Nov 2026/);
  assert.match(reply.text, /₹900\.00/);
});

test('budget status reports over-budget and remaining categories', () => {
  const overCtx = makeContext({
    budgets: [{ id: 'b1', category: 'Food', limit: 400 }],
  });
  const reply = askAssistant('Am I over budget?', overCtx);
  assert.match(reply.text, /over budget in Food/i);

  const okReply = askAssistant('Am I over budget?', makeContext());
  assert.match(okReply.text, /within budget/i);

  const none = askAssistant('Am I over budget?', makeContext({ budgets: [] }));
  assert.ok(none.actions.some((a) => a.route === '/budgets/add'));
});

test('month summary handles current month, last month, and income focus', () => {
  const summary = askAssistant('This month summary', makeContext());
  assert.match(summary.text, /40,000\.00/);
  assert.match(summary.text, /1,300\.00/);

  const lastMonth = askAssistant('summary last month', makeContext());
  assert.match(lastMonth.text, /Nov 2026/);
  assert.match(lastMonth.text, /900\.00/);

  const income = askAssistant('How much income did I get this month?', makeContext());
  assert.match(income.text, /40,000\.00/);
});

test('goals, balance, and biggest-expense answers use live context', () => {
  const goals = askAssistant('How are my goals?', makeContext());
  assert.match(goals.text, /4,000\.00/);
  assert.ok(goals.bullets.some((b) => b.includes('Emergency Fund')));

  const balance = askAssistant('What is my total balance?', makeContext());
  assert.match(balance.text, /50,000\.00/);

  const top = askAssistant('Biggest expenses this month', makeContext());
  assert.ok(top.bullets.length === 3);
  assert.match(top.bullets[0], /Uber.*800\.00/);
});

test('affordability warns when exceeding total account balance', () => {
  const reply = askAssistant('Can I afford ₹75,000?', makeContext());
  assert.match(reply.text, /exceed your total account balance/i);
});

test('empty and fallback inputs return helpful suggestions without throwing', () => {
  assert.ok(askAssistant('', makeContext()).suggestions.length > 0);
  assert.ok(askAssistant('hello', makeContext()).bullets.length > 0);
  const fallback = askAssistant('xyzzy plugh 123', makeContext());
  assert.ok(fallback.suggestions.length > 0);
  assert.equal(fallback.meta?.intent, 'fallback');
  assert.ok(
    askAssistant('open budgets', makeContext()).actions.some((a) => a.route === '/budgets')
  );
});

test('daily safe spend uses budget remaining and days left in month', () => {
  const reply = askAssistant('How much can I spend today?', makeContext());
  assert.equal(reply.meta?.intent, 'daily_safe_spend');
  assert.match(reply.text, /per day/i);
  assert.ok((reply.bullets ?? []).some((b) => /Budget remaining/i.test(b)));
});

test('daily safe spend falls back to balance pacing when no budgets exist', () => {
  const reply = askAssistant('safe to spend today', makeContext({ budgets: [] }));
  assert.equal(reply.meta?.intent, 'daily_safe_spend');
  assert.match(reply.text, /No budgets set/i);
  assert.match(reply.text, /₹/);
});

test('month comparison reports deltas vs previous month', () => {
  const reply = askAssistant('Compare to last month', makeContext());
  assert.equal(reply.meta?.intent, 'month_comparison');
  assert.match(reply.text, /Dec 2026 vs Nov 2026/);
  const joined = (reply.bullets ?? []).join('\n');
  assert.match(joined, /Expenses:/);
  assert.match(joined, /Income:/);
  assert.match(joined, /Biggest change/);
});

test('recent transactions returns latest items with activity action', () => {
  const reply = askAssistant('show recent transactions', makeContext());
  assert.equal(reply.meta?.intent, 'recent_transactions');
  assert.ok((reply.bullets ?? []).length >= 3);
  assert.ok(reply.actions.some((a) => a.route === '/(tabs)/activity'));
});

test('search finds transactions by note/category keyword', () => {
  const reply = askAssistant('find uber', makeContext());
  assert.equal(reply.meta?.intent, 'search');
  assert.match(reply.text, /uber/i);
  assert.ok((reply.bullets ?? []).some((b) => /Uber/i.test(b)));
});

test('insights surfaces actionable observations', () => {
  const reply = askAssistant('any insights?', makeContext());
  assert.equal(reply.meta?.intent, 'insights');
  assert.ok((reply.bullets ?? []).length > 0);
});

test('quick-add reply includes intent metadata', () => {
  const reply = askAssistant('Spent ₹240 on lunch', makeContext());
  assert.ok(reply.draft);
  assert.equal(reply.meta?.intent, 'quick_add');
  assert.ok(reply.meta.confidence >= 0.7);
});
