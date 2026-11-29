// Transactions ledger view v2: category summary strip (hand-drawn mini bars + top-3 categories),
// search, month/category/type filters, and add/edit/delete entries.

import { renderMiniCategoryBars } from '../charts.js';
import { escapeHtml, formatDateShort, formatMonthLabel, formatRp } from '../format.js';
import { CATEGORIES } from '../seed.js';
import { deleteTransaction, getAvailableMonths, getCategoryMeta, getState } from '../store.js';

let filterState = {
  search: '',
  month: 'active',
  category: 'all',
  type: 'all',
};

export function renderTransactions(container, ctx) {
  const state = getState();
  const months = getAvailableMonths();
  const selectedMonth = filterState.month === 'active' ? state.activeMonth : filterState.month;

  const filtered = state.transactions
    .filter((tx) => {
      if (selectedMonth !== 'all' && !tx.date.startsWith(selectedMonth)) return false;
      if (filterState.category !== 'all' && tx.category !== filterState.category) return false;
      if (filterState.type !== 'all' && tx.type !== filterState.type) return false;
      if (filterState.search) {
        const q = filterState.search.toLowerCase();
        const cat = getCategoryMeta(tx.category);
        const hay = `${tx.description} ${tx.account} ${cat.label} ${cat.local}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));

  const totalIncome = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalOutflow = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const catTotals = new Map();
  for (const tx of filtered) {
    if (tx.type !== 'expense') continue;
    catTotals.set(tx.category, (catTotals.get(tx.category) || 0) + tx.amount);
  }
  const topCategories = [...catTotals.entries()]
    .map(([id, amount]) => {
      const meta = getCategoryMeta(id);
      return { id, label: meta.label, color: meta.color, amount };
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3);

  container.innerHTML = `
    <section class="panel sketch-panel">
      <div class="tx-summary-strip">
        <div>
          <div class="kpi-label" style="margin-bottom:4px;">Top 3 Outflow Categories (Filtered)</div>
          <div class="tx-top3-pills">
            ${
              topCategories.length
                ? topCategories
                    .map(
                      (c, idx) => `
                        <div class="top3-pill">
                          <span class="top3-rank">#${idx + 1}</span>
                          <span class="cat-dot" style="background:${c.color}"></span>
                          <span class="top3-name">${escapeHtml(c.label)}</span>
                          <strong class="num">${escapeHtml(formatRp(c.amount))}</strong>
                        </div>
                      `,
                    )
                    .join('')
                : '<span class="tx-meta">No expense entries in current filter.</span>'
            }
          </div>
        </div>
        <div class="tx-mini-chart">
          ${renderMiniCategoryBars(topCategories)}
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Filter &amp; Search Ledger</h2>
          <p class="panel-subtitle">Showing ${filtered.length} entries · Inflow ${escapeHtml(formatRp(totalIncome))} · Outflow ${escapeHtml(formatRp(totalOutflow))}</p>
        </div>
        <button type="button" class="btn-primary btn-sm" id="tx-add-btn">+ Add Transaction</button>
      </div>

      <div class="filter-bar">
        <input type="search" id="tx-search" class="input-control" placeholder="Search merchant, note, Pasar, PLN..." value="${escapeHtml(filterState.search)}" aria-label="Search transactions">
        <select id="tx-month-filter" class="select-control" aria-label="Filter by month">
          <option value="active" ${filterState.month === 'active' ? 'selected' : ''}>Active (${escapeHtml(formatMonthLabel(state.activeMonth))})</option>
          <option value="all" ${filterState.month === 'all' ? 'selected' : ''}>All 6 Months</option>
          ${months.map((m) => `<option value="${m}" ${filterState.month === m ? 'selected' : ''}>${escapeHtml(formatMonthLabel(m))}</option>`).join('')}
        </select>
        <select id="tx-cat-filter" class="select-control" aria-label="Filter by category">
          <option value="all" ${filterState.category === 'all' ? 'selected' : ''}>All Categories</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${filterState.category === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
        </select>
        <select id="tx-type-filter" class="select-control" aria-label="Filter by type">
          <option value="all" ${filterState.type === 'all' ? 'selected' : ''}>All Types</option>
          <option value="expense" ${filterState.type === 'expense' ? 'selected' : ''}>Expenses</option>
          <option value="income" ${filterState.type === 'income' ? 'selected' : ''}>Income</option>
        </select>
        <button type="button" class="btn-ghost btn-sm" id="tx-clear-filters">Reset</button>
      </div>
    </section>

    <section class="panel">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th class="col-hide-mobile">Category</th>
              <th class="col-hide-mobile">Account</th>
              <th class="align-right">Amount</th>
              <th class="align-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${
              filtered.length
                ? filtered
                    .map((tx) => {
                      const cat = getCategoryMeta(tx.category);
                      const isIncome = tx.type === 'income';
                      return `
                        <tr>
                          <td class="num">${escapeHtml(formatDateShort(tx.date))}</td>
                          <td>
                            <div class="tx-desc">${escapeHtml(tx.description)}</div>
                            <div class="tx-meta">${escapeHtml(cat.local)}</div>
                          </td>
                          <td class="col-hide-mobile">
                            <span class="cat-pill">
                              <span class="cat-dot" style="background:${cat.color}"></span>
                              ${escapeHtml(cat.label)}
                            </span>
                          </td>
                          <td class="tx-meta col-hide-mobile">${escapeHtml(tx.account)}</td>
                          <td class="align-right num ${isIncome ? 'amount-income' : 'amount-expense'}">
                            ${isIncome ? '+' : '-'}${escapeHtml(formatRp(tx.amount))}
                          </td>
                          <td class="align-right">
                            <div style="display:inline-flex;gap:6px;">
                              <button type="button" class="btn-ghost btn-sm" data-edit-tx="${tx.id}">Edit</button>
                              <button type="button" class="btn-danger btn-sm" data-delete-tx="${tx.id}">Delete</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')
                : '<tr><td colspan="6" class="empty-note">No matching transactions found. Try clearing filters or add a new entry.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </section>
  `;

  container.querySelector('#tx-add-btn').addEventListener('click', () => ctx.openTransactionModal());

  const searchInput = container.querySelector('#tx-search');
  searchInput.addEventListener('input', () => {
    filterState.search = searchInput.value;
    renderTransactions(container, ctx);
    const nextInput = container.querySelector('#tx-search');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
    }
  });

  container.querySelector('#tx-month-filter').addEventListener('change', (e) => {
    filterState.month = e.target.value;
    renderTransactions(container, ctx);
  });

  container.querySelector('#tx-cat-filter').addEventListener('change', (e) => {
    filterState.category = e.target.value;
    renderTransactions(container, ctx);
  });

  container.querySelector('#tx-type-filter').addEventListener('change', (e) => {
    filterState.type = e.target.value;
    renderTransactions(container, ctx);
  });

  container.querySelector('#tx-clear-filters').addEventListener('click', () => {
    filterState = { search: '', month: 'active', category: 'all', type: 'all' };
    renderTransactions(container, ctx);
  });

  container.querySelectorAll('[data-edit-tx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-edit-tx');
      const found = getState().transactions.find((t) => t.id === id);
      if (found) ctx.openTransactionModal(found);
    });
  });

  container.querySelectorAll('[data-delete-tx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-delete-tx');
      deleteTransaction(id);
      ctx.showToast('Transaction deleted.');
    });
  });
}
