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

export function getHealthMetrics(ym = state.activeMonth) {
  const summary = getMonthSummary(ym);
  const emergencyGoal = state.goals.find((g) => g.id === 'goal-emergency') || state.goals[0];
  const monthlyExpenseBase = Math.max(1, summary.livingExpenses);
  const emergencySaved = emergencyGoal ? emergencyGoal.saved : 0;
  const emergencyTarget = emergencyGoal ? emergencyGoal.target : monthlyExpenseBase * 6;
  const emergencyMonths = emergencySaved / monthlyExpenseBase;

  const expenseCats = CATEGORIES.filter((c) => c.type === 'expense' && c.id !== 'savings');
  const budgetedCount = expenseCats.length;
  let onTrackCount = 0;
  const overruns = [];
  for (const cat of expenseCats) {
    const limit = state.budgets[cat.id] || 0;
    const spent = summary.byCategory[cat.id] || 0;
    if (limit > 0 && spent > limit) {
      overruns.push({ id: cat.id, label: cat.label, local: cat.local, spent, limit, over: spent - limit });
    } else {
      onTrackCount += 1;
    }
  }
  overruns.sort((a, b) => b.over - a.over);

  // Component scores: Saving Rate (0-35), Emergency Coverage (0-35), Budget Discipline (0-30)
  const savingScore = Math.min(35, Math.round((summary.savingsRate / 0.3) * 35));
  const emergencyScore = Math.min(35, Math.round((emergencyMonths / 6) * 35));
  const disciplineScore = budgetedCount > 0 ? Math.round((onTrackCount / budgetedCount) * 30) : 30;
  const totalScore = Math.min(100, savingScore + emergencyScore + disciplineScore);

  const diningSpent = summary.byCategory.leisure || 0;
  const groceriesSpent = summary.byCategory.groceries || 0;
  const transportSpent = summary.byCategory.transport || 0;
  const topOver = overruns[0];

  const fixes = [
    {
      title: 'Potong makan di luar 20%',
      detail: 'Masak di rumah 2 akhir pekan/bulan → ke Dana Darurat',
      annualImpact: Math.round(diningSpent * 0.2) * 12,
    },
    {
      title: 'Belanja pasar & meal-prep 10% lebih hemat',
      detail: 'Kurangi belanja impulsif supermarket mingguan',
      annualImpact: Math.round(groceriesSpent * 0.1) * 12,
    },
    {
      title: topOver ? `Tutup overrun ${topOver.label}` : 'Jaga disiplin amplop kategori',
      detail: topOver ? `Kembalikan ke batas Rp ${Math.round(topOver.limit / 1000)}rb/bln` : 'Semua kategori sudah dalam batas',
      annualImpact: topOver ? topOver.over * 12 : Math.round(transportSpent * 0.1) * 12,
    },
    {
      title: 'Auto-sweep 25% sisa kas ke RDPU',
      detail: 'Kunci sisa saldo sebelum tanggal gajian 25',
      annualImpact: Math.round(Math.max(0, summary.remaining) * 0.25) * 12,
    },
  ].sort((a, b) => b.annualImpact - a.annualImpact);

  return {
    totalScore,
    grade: totalScore >= 80 ? 'Sehat & Terkendali' : totalScore >= 65 ? 'Cukup Sehat' : 'Perlu Penyesuaian',
    components: [
      { id: 'saving', label: 'Saving Rate', valueText: `${(summary.savingsRate * 100).toFixed(1)}%`, score: savingScore, max: 35 },
      { id: 'emergency', label: 'Emergency Fund', valueText: `${emergencyMonths.toFixed(1)} mo`, score: emergencyScore, max: 35 },
      { id: 'discipline', label: 'Budget Discipline', valueText: `${onTrackCount}/${budgetedCount} on-track`, score: disciplineScore, max: 30 },
    ],
    overruns,
    fixes,
    emergencySaved,
    emergencyTarget,
    emergencyMonths,
  };
}

export function getDecemberPlan() {
  const trend = getSixMonthTrend();
  const avgIncome = Math.round(trend.reduce((s, m) => s + m.income, 0) / Math.max(1, trend.length));
  const activeSummary = getMonthSummary(state.activeMonth);
  const livingBudgetTotal = CATEGORIES
    .filter((c) => c.type === 'expense' && c.id !== 'savings')
    .reduce((s, c) => s + (state.budgets[c.id] || 0), 0);
  const plannedSavings = state.budgets.savings || 3500000;
  const projectedIncome = Math.max(avgIncome, 20200000);
  const projectedEndBalance = Math.max(0, activeSummary.remaining) + projectedIncome - livingBudgetTotal - plannedSavings;
  const projectedNetSaved = Math.max(0, projectedIncome - livingBudgetTotal);

  return {
    monthLabel: 'December 2026',
    projectedIncome,
    plannedSpending: livingBudgetTotal,
    plannedSavings,
    startingCash: Math.max(0, activeSummary.remaining),
    projectedEndBalance,
    projectedNetSaved,
    projectedRate: projectedIncome > 0 ? projectedNetSaved / projectedIncome : 0,
  };
}

export function getTwelveMonthProjection(extraMonthly = 0) {
  const emergencyGoal = state.goals.find((g) => g.id === 'goal-emergency') || state.goals[0];
  const baseEmergencySaved = emergencyGoal ? emergencyGoal.saved : 68500000;
  const emergencyTarget = emergencyGoal ? emergencyGoal.target : 90000000;
  const baseEmergencyPace = (emergencyGoal ? emergencyGoal.monthlyPlan : 2000000) + Math.max(0, extraMonthly);
  const totalGoalSavedStart = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalMonthlyGoalPace = state.goals.reduce((s, g) => s + (g.monthlyPlan || 0), 0) + Math.max(0, extraMonthly);

  const monthNames = ['Dec \'26', 'Jan \'27', 'Feb \'27', 'Mar \'27', 'Apr \'27', 'May \'27', 'Jun \'27', 'Jul \'27', 'Aug \'27', 'Sep \'27', 'Oct \'27', 'Nov \'27'];
  const fullMonthNames = ['December 2026', 'January 2027', 'February 2027', 'March 2027', 'April 2027', 'May 2027', 'June 2027', 'July 2027', 'August 2027', 'September 2027', 'October 2027', 'November 2027'];

  const points = [];
  let reachedIndex = -1;

  for (let i = 0; i < 12; i++) {
    const emergencyBal = baseEmergencySaved + baseEmergencyPace * (i + 1);
    const totalBal = totalGoalSavedStart + totalMonthlyGoalPace * (i + 1);
    if (reachedIndex === -1 && emergencyBal >= emergencyTarget) {
      reachedIndex = i;
    }
    points.push({
      index: i + 1,
      shortLabel: monthNames[i],
      fullLabel: fullMonthNames[i],
      emergencyBal,
      totalBal,
      monthlyAdd: baseEmergencyPace,
    });
  }

  const remainingToTarget = Math.max(0, emergencyTarget - baseEmergencySaved);
  const monthsToTarget = baseEmergencyPace > 0 ? Math.ceil(remainingToTarget / baseEmergencyPace) : 0;
  const targetMonthLabel =
    reachedIndex !== -1
      ? fullMonthNames[reachedIndex]
      : monthsToTarget > 0
        ? `${monthsToTarget} months from now`
        : 'Already reached';

  return {
    points,
    emergencyTarget,
    baseEmergencySaved,
    baseEmergencyPace,
    monthsToTarget,
    reachedIndex,
    targetMonthLabel,
    projectedTotal12m: points[11].totalBal,
    projectedEmergency12m: points[11].emergencyBal,
  };
}

