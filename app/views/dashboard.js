// Dashboard view: monthly KPI summary, category donut, over-budget alert, bills & goals snapshot, recent ledger.

import { renderCategoryDonut } from '../charts.js';
import { escapeHtml, formatDateShort, formatMonthLabel, formatPercent, formatRp } from '../format.js';
import {
  getCategoryMeta,
  getExpenseCategories,
  getMonthSummary,
  getMonthTransactions,
  getState,
} from '../store.js';

export function renderDashboard(container, ctx) {
  const state = getState();
  const summary = getMonthSummary(state.activeMonth);
  const recentTx = getMonthTransactions(state.activeMonth).slice(0, 6);
  const expenseCats = getExpenseCategories().filter((c) => c.id !== 'savings');

  const categoryRows = expenseCats
    .map((cat) => ({
      ...cat,
      amount: summary.byCategory[cat.id] || 0,
      budget: state.budgets[cat.id] || 0,
    }))
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const overBudgetList = expenseCats
    .map((cat) => ({
      label: cat.label,
      spent: summary.byCategory[cat.id] || 0,
      limit: state.budgets[cat.id] || 0,
    }))
    .filter((item) => item.limit > 0 && item.spent > item.limit);

  const unpaidBills = state.bills
    .filter((b) => !b.paid)
    .sort((a, b) => a.dueDay - b.dueDay);
  const unpaidTotal = unpaidBills.reduce((acc, b) => acc + b.amount, 0);

  const totalGoalSaved = state.goals.reduce((acc, g) => acc + g.saved, 0);
  const totalGoalTarget = state.goals.reduce((acc, g) => acc + g.target, 0);

  const alertHtml = overBudgetList.length
    ? `
      <div class="alert-banner" role="status">
        <div>
          <strong>${overBudgetList.length} ${overBudgetList.length === 1 ? 'category is' : 'categories are'} over budget in ${escapeHtml(formatMonthLabel(state.activeMonth))}:</strong>
          ${overBudgetList.map((o) => `${escapeHtml(o.label)} (+${escapeHtml(formatRp(o.spent - o.limit))})`).join(' · ')}
        </div>
        <a href="#/budgets" class="btn-danger btn-sm">Review Budgets</a>
      </div>
    `
    : '';

  container.innerHTML = `
    ${alertHtml}

    <section class="kpi-grid" aria-label="Monthly summary">
      <article class="kpi-card">
        <span class="kpi-label">Monthly Income</span>
        <span class="kpi-value positive num">${escapeHtml(formatRp(summary.income))}</span>
        <span class="kpi-sub">${escapeHtml(formatMonthLabel(state.activeMonth))} · Salary &amp; side</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Living Expenses</span>
        <span class="kpi-value expense num">${escapeHtml(formatRp(summary.livingExpenses))}</span>
        <span class="kpi-sub">+ ${escapeHtml(formatRp(summary.dedicatedSavings))} goal transfers</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Remaining Cash</span>
        <span class="kpi-value num ${summary.remaining < 0 ? 'danger' : ''}">${escapeHtml(formatRp(summary.remaining))}</span>
        <span class="kpi-sub">${unpaidBills.length} unpaid bills (${escapeHtml(formatRp(unpaidTotal))})</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Savings Ratio</span>
        <span class="kpi-value positive num">${escapeHtml(formatPercent(summary.savingsRate))}</span>
        <span class="kpi-sub">Net saved: ${escapeHtml(formatRp(summary.netSaved))}</span>
      </article>
    </section>

    <section class="grid-2">
      <article class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Spending by Category</h2>
            <p class="panel-subtitle">Living expenses for ${escapeHtml(formatMonthLabel(state.activeMonth))}</p>
          </div>
          <a href="#/budgets" class="link-more">View Budgets &rarr;</a>
        </div>
        <div class="donut-layout">
          <div>${renderCategoryDonut(categoryRows, summary.livingExpenses)}</div>
          <div class="legend-list">
            ${categoryRows
              .map((item) => {
                const pct = summary.livingExpenses > 0 ? (item.amount / summary.livingExpenses) * 100 : 0;
                const over = item.budget > 0 && item.amount > item.budget;
                return `
                  <div class="legend-row">
                    <span class="legend-swatch" style="background:${item.color}"></span>
                    <span class="legend-name">${escapeHtml(item.label)}${over ? ' <span class="badge badge-danger">Over</span>' : ''}</span>
                    <span class="legend-amount num">${escapeHtml(formatRp(item.amount))}<span class="legend-pct">${pct.toFixed(0)}%</span></span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </article>

      <div style="display:flex;flex-direction:column;gap:16px;">
        <article class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Upcoming Bills</h2>
              <p class="panel-subtitle">${unpaidBills.length} remaining this month</p>
            </div>
            <a href="#/bills" class="link-more">Manage Bills &rarr;</a>
          </div>
          ${
            unpaidBills.length
              ? `
                <div class="bill-list">
                  ${unpaidBills
                    .slice(0, 3)
                    .map(
                      (bill) => `
                        <div class="legend-row" style="grid-template-columns:46px minmax(0,1fr) auto;padding:6px 0;border-bottom:1px solid #F1ECE3;">
                          <span class="badge badge-warn">Day ${bill.dueDay}</span>
                          <div>
                            <div class="tx-desc" style="font-size:13.5px;">${escapeHtml(bill.name)}</div>
                            <div class="tx-meta">${escapeHtml(bill.vendor)}</div>
                          </div>
                          <span class="num" style="font-weight:700;">${escapeHtml(formatRp(bill.amount))}</span>
                        </div>
                      `,
                    )
                    .join('')}
                </div>
              `
              : '<p class="empty-note">All recurring monthly bills are paid for this month.</p>'
          }
        </article>

        <article class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Savings Goals Progress</h2>
              <p class="panel-subtitle">${escapeHtml(formatRp(totalGoalSaved))} of ${escapeHtml(formatRp(totalGoalTarget))}</p>
            </div>
            <a href="#/goals" class="link-more">All Goals &rarr;</a>
          </div>
          <div style="display:flex;flex-direction:column;gap:11px;">
            ${state.goals
              .slice(0, 3)
              .map((goal) => {
                const pct = goal.target > 0 ? Math.min(100, (goal.saved / goal.target) * 100) : 0;
                return `
                  <div>
                    <div class="budget-nums" style="margin-bottom:4px;">
                      <span style="font-weight:600;">${escapeHtml(goal.name)}</span>
                      <span class="num" style="color:var(--ink-muted);">${pct.toFixed(0)}%</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${pct.toFixed(1)}%"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </article>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Recent Transactions</h2>
          <p class="panel-subtitle">Latest entries recorded in ${escapeHtml(formatMonthLabel(state.activeMonth))}</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button type="button" class="btn-secondary btn-sm" id="dash-add-tx">+ Record</button>
          <a href="#/transactions" class="link-more">Full Ledger &rarr;</a>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th class="col-hide-mobile">Category</th>
              <th class="col-hide-mobile">Account</th>
              <th class="align-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${
              recentTx.length
                ? recentTx
                    .map((tx) => {
                      const cat = getCategoryMeta(tx.category);
                      const isIncome = tx.type === 'income';
                      return `
                        <tr>
                          <td class="num">${escapeHtml(formatDateShort(tx.date))}</td>
                          <td><div class="tx-desc">${escapeHtml(tx.description)}</div></td>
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
                        </tr>
                      `;
                    })
                    .join('')
                : '<tr><td colspan="5" class="empty-note">No transactions in this month yet.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </section>
  `;

  container.querySelector('#dash-add-tx')?.addEventListener('click', () => ctx.openTransactionModal());
}
