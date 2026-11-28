// Persistent localStorage state store and domain selectors for RumahKas.

import { ACTIVE_DEFAULT_MONTH, CATEGORIES, CATEGORY_MAP, createSeedData } from './seed.js';

const STORAGE_KEY = 'rumahkas_household_budget_v1';

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions) || !parsed.budgets) {
      return createSeedData();
    }
    return parsed;
  } catch {
    return createSeedData();
  }
}

let state = loadInitialState();
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in private browsing modes.
  }
}

function notify() {
  persist();
  for (const fn of listeners) fn(state);
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getState() {
  return state;
}

export function setActiveMonth(ym) {
  state = { ...state, activeMonth: ym };
  notify();
}

export function resetDemoData() {
  state = createSeedData();
  notify();
}

export function getAvailableMonths() {
  const set = new Set([ACTIVE_DEFAULT_MONTH, state.activeMonth]);
  for (const tx of state.transactions) {
    if (tx.date && tx.date.length >= 7) {
      set.add(tx.date.slice(0, 7));
    }
  }
  return [...set].sort().reverse();
}

export function getMonthTransactions(ym = state.activeMonth) {
  return state.transactions
    .filter((tx) => tx.date.startsWith(ym))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
}

export function getMonthSummary(ym = state.activeMonth) {
  const list = getMonthTransactions(ym);
  let income = 0;
  let livingExpenses = 0;
  let dedicatedSavings = 0;
  const byCategory = {};

  for (const tx of list) {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      income += amt;
    } else if (tx.category === 'savings') {
      dedicatedSavings += amt;
      byCategory.savings = (byCategory.savings || 0) + amt;
    } else {
      livingExpenses += amt;
      byCategory[tx.category] = (byCategory[tx.category] || 0) + amt;
    }
  }

  const totalOutflow = livingExpenses + dedicatedSavings;
  const remaining = income - totalOutflow;
  const netSaved = Math.max(0, income - livingExpenses);
  const savingsRate = income > 0 ? netSaved / income : 0;

  return {
    ym,
    income,
    livingExpenses,
    dedicatedSavings,
    totalOutflow,
    remaining,
    netSaved,
    savingsRate,
    byCategory,
    count: list.length,
  };
}

export function getSixMonthTrend() {
  const months = getAvailableMonths().slice(0, 6).reverse();
  return months.map((ym) => getMonthSummary(ym));
}

export function getExpenseCategories() {
  return CATEGORIES.filter((c) => c.type === 'expense');
}

export function getIncomeCategories() {
  return CATEGORIES.filter((c) => c.type === 'income');
}

export function getCategoryMeta(id) {
  return CATEGORY_MAP[id] ?? { id, label: id, local: '', color: '#6B7280', type: 'expense' };
}

export function addTransaction(payload) {
  const id = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    id,
    date: payload.date,
    type: payload.type === 'income' ? 'income' : 'expense',
    category: payload.category,
    description: payload.description.trim(),
    amount: Math.max(0, Math.round(Number(payload.amount) || 0)),
    account: payload.account?.trim() || 'BCA Main',
  };
  state = { ...state, transactions: [entry, ...state.transactions] };
  notify();
  return entry;
}

export function updateTransaction(id, payload) {
  state = {
    ...state,
    transactions: state.transactions.map((tx) =>
      tx.id === id
        ? {
            ...tx,
            date: payload.date,
            type: payload.type === 'income' ? 'income' : 'expense',
            category: payload.category,
            description: payload.description.trim(),
            amount: Math.max(0, Math.round(Number(payload.amount) || 0)),
            account: payload.account?.trim() || tx.account || 'BCA Main',
          }
        : tx,
    ),
  };
  notify();
}

export function deleteTransaction(id) {
  state = {
    ...state,
    transactions: state.transactions.filter((tx) => tx.id !== id),
  };
  notify();
}

export function updateBudget(categoryId, amount) {
  const limit = Math.max(0, Math.round(Number(amount) || 0));
  state = {
    ...state,
    budgets: { ...state.budgets, [categoryId]: limit },
  };
  notify();
}

export function toggleBillPaid(billId, logTransaction = false) {
  let toggledBill = null;
  const today = `${state.activeMonth}-28`;
  const bills = state.bills.map((bill) => {
    if (bill.id !== billId) return bill;
    const nextPaid = !bill.paid;
    toggledBill = { ...bill, paid: nextPaid, paidDate: nextPaid ? today : null };
    return toggledBill;
  });

  let transactions = state.transactions;
  if (logTransaction && toggledBill && toggledBill.paid) {
    const entry = {
      id: `tx-bill-${Date.now()}`,
      date: today,
      type: 'expense',
      category: toggledBill.category,
      description: `Bill Paid: ${toggledBill.name}`,
      amount: toggledBill.amount,
      account: 'BCA Main',
    };
    transactions = [entry, ...transactions];
  }

  state = { ...state, bills, transactions };
  notify();
  return toggledBill;
}

export function addBill(payload) {
  const entry = {
    id: `bill-${Date.now()}`,
    name: payload.name.trim(),
    category: payload.category,
    amount: Math.max(0, Math.round(Number(payload.amount) || 0)),
    dueDay: Math.min(31, Math.max(1, Math.round(Number(payload.dueDay) || 1))),
    paid: false,
    paidDate: null,
    vendor: payload.vendor?.trim() || 'Monthly Provider',
  };
  state = { ...state, bills: [...state.bills, entry] };
  notify();
  return entry;
}

export function deleteBill(billId) {
  state = { ...state, bills: state.bills.filter((b) => b.id !== billId) };
  notify();
}

export function contributeGoal(goalId, amount, alsoLogTx = true) {
  const addAmt = Math.max(0, Math.round(Number(amount) || 0));
  if (!addAmt) return;
  let targetGoal = null;
  const goals = state.goals.map((g) => {
    if (g.id !== goalId) return g;
    targetGoal = { ...g, saved: g.saved + addAmt };
    return targetGoal;
  });

  let transactions = state.transactions;
  if (alsoLogTx && targetGoal) {
    transactions = [
      {
        id: `tx-goal-${Date.now()}`,
        date: `${state.activeMonth}-28`,
        type: 'expense',
        category: 'savings',
        description: `Goal Deposit: ${targetGoal.name}`,
        amount: addAmt,
        account: 'BCA Main',
      },
      ...transactions,
    ];
  }

  state = { ...state, goals, transactions };
  notify();
}

export function addGoal(payload) {
  const entry = {
    id: `goal-${Date.now()}`,
    name: payload.name.trim(),
    local: payload.local?.trim() || 'Target Tabungan',
    target: Math.max(100000, Math.round(Number(payload.target) || 1000000)),
    saved: Math.max(0, Math.round(Number(payload.saved) || 0)),
    monthlyPlan: Math.max(0, Math.round(Number(payload.monthlyPlan) || 500000)),
    deadline: payload.deadline || '2027-12-31',
    note: payload.note?.trim() || 'Household savings milestone.',
  };
  state = { ...state, goals: [...state.goals, entry] };
  notify();
  return entry;
}

export function deleteGoal(goalId) {
  state = { ...state, goals: state.goals.filter((g) => g.id !== goalId) };
  notify();
}
