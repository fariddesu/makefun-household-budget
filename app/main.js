// RumahKas application bootstrap, hash router, modal host, and lazy view loader.

import { escapeHtml, formatMonthLabel } from './format.js';
import {
  addTransaction,
  getAvailableMonths,
  getExpenseCategories,
  getIncomeCategories,
  getState,
  resetDemoData,
  setActiveMonth,
  subscribe,
  updateTransaction,
} from './store.js';
import { renderDashboard } from './views/dashboard.js';

const ROUTE_TITLES = {
  dashboard: 'Household Dashboard',
  transactions: 'Transactions Ledger',
  budgets: 'Monthly Budgets',
  bills: 'Recurring Bills',
  goals: 'Savings Goals',
  plan: 'Rencana & Proyeksi',
  reports: 'Monthly Reports',
};

const viewRoot = document.getElementById('view-root');
const pageTitle = document.getElementById('page-title');
const monthSelect = document.getElementById('global-month');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');
const quickAddBtn = document.getElementById('btn-quick-add');
const resetDemoBtn = document.getElementById('btn-reset-demo');

let currentRoute = 'dashboard';
let renderToken = 0;

export function showToast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  toastRoot.appendChild(node);
  window.setTimeout(() => node.remove(), 2600);
}

export function openModal(title, bodyHtml, onBind) {
  modalRoot.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-heading">
      <div class="modal-header">
        <h2 class="modal-title" id="modal-heading">${escapeHtml(title)}</h2>
        <button type="button" class="btn-ghost btn-sm" data-close-modal aria-label="Close modal">Close</button>
      </div>
      ${bodyHtml}
    </div>
  `;
  modalRoot.hidden = false;

  const close = () => {
    modalRoot.hidden = true;
    modalRoot.innerHTML = '';
  };

  modalRoot.querySelector('[data-close-modal]')?.addEventListener('click', close);
  modalRoot.onclick = (event) => {
    if (event.target === modalRoot) close();
  };

  if (onBind) onBind(modalRoot, close);
}

export function openTransactionModal(existing = null, defaultCategory = 'groceries') {
  const activeMonth = getState().activeMonth;
  const isEdit = Boolean(existing);
  const type = existing?.type ?? 'expense';
  const defaultDate = existing?.date ?? `${activeMonth}-28`;

  const renderCategoryOptions = (selectedType, selectedCat) => {
    const list = selectedType === 'income' ? getIncomeCategories() : getExpenseCategories();
    return list
      .map(
        (cat) =>
          `<option value="${cat.id}" ${cat.id === selectedCat ? 'selected' : ''}>${escapeHtml(cat.label)} (${escapeHtml(cat.local)})</option>`,
      )
      .join('');
  };

  const formHtml = `
    <form class="form-grid" id="tx-modal-form">
      <div class="form-row-2">
        <label class="field">
          Type
          <select name="type" class="select-control" id="tx-type-select">
            <option value="expense" ${type === 'expense' ? 'selected' : ''}>Expense</option>
            <option value="income" ${type === 'income' ? 'selected' : ''}>Income</option>
          </select>
        </label>
        <label class="field">
          Date
          <input type="date" name="date" class="input-control" value="${escapeHtml(defaultDate)}" required>
        </label>
      </div>
      <label class="field">
        Category
        <select name="category" class="select-control" id="tx-cat-select">
          ${renderCategoryOptions(type, existing?.category ?? defaultCategory)}
        </select>
      </label>
      <label class="field">
        Description
        <input type="text" name="description" class="input-control" placeholder="e.g. Pasar Minggu fresh produce" value="${escapeHtml(existing?.description ?? '')}" required maxlength="90">
      </label>
      <div class="form-row-2">
        <label class="field">
          Amount (Rp)
          <input type="number" name="amount" class="input-control" min="1000" step="1000" placeholder="250000" value="${existing ? existing.amount : ''}" required>
        </label>
        <label class="field">
          Account / Method
          <input type="text" name="account" class="input-control" placeholder="BCA Main / QRIS" value="${escapeHtml(existing?.account ?? 'BCA Main')}" maxlength="40">
        </label>
      </div>
      <div class="form-actions">
        <button type="button" class="btn-ghost" data-cancel-form>Cancel</button>
        <button type="submit" class="btn-primary">${isEdit ? 'Save Changes' : 'Add Transaction'}</button>
      </div>
    </form>
  `;

  openModal(isEdit ? 'Edit Transaction' : 'Add Household Transaction', formHtml, (root, close) => {
    const form = root.querySelector('#tx-modal-form');
    const typeSelect = root.querySelector('#tx-type-select');
    const catSelect = root.querySelector('#tx-cat-select');

    typeSelect.addEventListener('change', () => {
      const nextType = typeSelect.value;
      const fallback = nextType === 'income' ? 'salary' : 'groceries';
      catSelect.innerHTML = renderCategoryOptions(nextType, fallback);
    });

    root.querySelector('[data-cancel-form]').addEventListener('click', close);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      if (isEdit) {
        updateTransaction(existing.id, data);
        showToast('Transaction updated.');
      } else {
        addTransaction(data);
        showToast('Transaction saved to ledger.');
      }
      close();
    });
  });
}

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
  return ROUTE_TITLES[raw] ? raw : 'dashboard';
}

function syncNavigation(route) {
  pageTitle.textContent = ROUTE_TITLES[route] ?? 'Household Dashboard';
  document.querySelectorAll('[data-route]').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('data-route') === route);
  });
}

function syncMonthDropdown() {
  const months = getAvailableMonths();
  const active = getState().activeMonth;
  monthSelect.innerHTML = months
    .map((ym) => `<option value="${ym}" ${ym === active ? 'selected' : ''}>${escapeHtml(formatMonthLabel(ym))}</option>`)
    .join('');
}

async function loadViewRenderer(route) {
  switch (route) {
    case 'transactions':
      return (await import('./views/transactions.js')).renderTransactions;
    case 'budgets':
      return (await import('./views/budgets.js')).renderBudgets;
    case 'bills':
      return (await import('./views/bills.js')).renderBills;
    case 'goals':
      return (await import('./views/goals.js')).renderGoals;
    case 'plan':
      return (await import('./views/plan.js')).renderPlan;
    case 'reports':
      return (await import('./views/reports.js')).renderReports;
    default:
      return renderDashboard;
  }
}

async function renderCurrentView() {
  const token = ++renderToken;
  currentRoute = parseRoute();
  syncNavigation(currentRoute);
  syncMonthDropdown();

  const renderer = await loadViewRenderer(currentRoute);
  if (token !== renderToken) return;

  renderer(viewRoot, {
    openModal,
    openTransactionModal,
    showToast,
  });
}

monthSelect.addEventListener('change', () => {
  setActiveMonth(monthSelect.value);
});

quickAddBtn.addEventListener('click', () => openTransactionModal());

resetDemoBtn.addEventListener('click', () => {
  resetDemoData();
  showToast('Restored Keluarga Santoso sample data.');
});

window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  renderCurrentView();
});

subscribe(() => {
  renderCurrentView();
});

if (!window.location.hash) {
  window.location.replace('#/dashboard');
} else {
  renderCurrentView();
}
