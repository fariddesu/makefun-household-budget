// Dashboard v2: November-at-a-glance verdict, payday pace, Money Flow Map (Sankey),
// Kas Health Score + Cek Keuangan fixes, sorted budget pace watch, upcoming bills, recent ledger.

import { renderHealthGauge, renderMoneyFlowSankey } from '../charts.js';
import { escapeHtml, formatDateShort, formatMonthLabel, formatPercent, formatRp } from '../format.js';
import {
  getCategoryMeta,
  getExpenseCategories,
  getHealthMetrics,
  getMonthSummary,
  getMonthTransactions,
  getState,
} from '../store.js';

export function renderDashboard(container, ctx) {
  const state = getState();
  const summary = getMonthSummary(state.activeMonth);
  const health = getHealthMetrics(state.activeMonth);
  const recentTx = getMonthTransactions(state.activeMonth).slice(0, 5);
  const expenseCats = getExpenseCategories().filter((c) => c.id !== 'savings');

  const daysUntilPayday = 26; // Nov 29 -> Dec 25 payday
  const dailySafeSpend = Math.max(0, Math.round(summary.remaining / daysUntilPayday));

  const sortedBudgetWatch = expenseCats
    .map((cat) => {
      const limit = state.budgets[cat.id] || 0;
      const spent = summary.byCategory[cat.id] || 0;
      const pct = limit > 0 ? (spent / limit) * 100 : 0;
      return { cat, limit, spent, pct, over: limit > 0 && spent > limit };
    })
    .sort((a, b) => b.pct - a.pct);

  const unpaidBills = state.bills
    .filter((b) => !b.paid)
    .sort((a, b) => a.dueDay - b.dueDay);
  const unpaidTotal = unpaidBills.reduce((acc, b) => acc + b.amount, 0);

  const topOver = health.overruns[0];
  const monthLabel = formatMonthLabel(state.activeMonth);
  const verdictText = topOver
    ? `<strong>${escapeHtml(monthLabel)} at a glance:</strong> Keluarga Santoso is saving <strong>${escapeHtml(formatPercent(summary.savingsRate))}</strong> of household income with <strong>${escapeHtml(formatRp(summary.remaining))}</strong> cash left until payday on the <strong>25th (25 Des)</strong>. The month's main overrun is <strong>${escapeHtml(topOver.label)} (+${escapeHtml(formatRp(topOver.over))})</strong>, comfortably covered by your remaining surplus and side income.`
    : `<strong>${escapeHtml(monthLabel)} at a glance:</strong> Keluarga Santoso is saving <strong>${escapeHtml(formatPercent(summary.savingsRate))}</strong> with every category on budget and <strong>${escapeHtml(formatRp(summary.remaining))}</strong> remaining until payday on the <strong>25th (25 Des)</strong>.`;

  const alertHtml = health.overruns.length
    ? `
      <div class="alert-banner alert-compact" role="status">
        <div>
          <strong>${health.overruns.length} kategori melewati anggaran:</strong>
          ${health.overruns.map((o) => `${escapeHtml(o.label)} (+${escapeHtml(formatRp(o.over))})`).join(' · ')}
        </div>
        <a href="#/budgets" class="btn-danger btn-sm">Cek Anggaran</a>
      </div>
    `
    : '';

  container.innerHTML = `
    ${alertHtml}

    <section class="verdict-card">
      <div class="verdict-copy">${verdictText}</div>
      <div class="pace-pill num">
        <span class="pace-dot" aria-hidden="true"></span>
        <span>Sisa <strong>${escapeHtml(formatRp(summary.remaining))}</strong> — <strong>${escapeHtml(formatRp(dailySafeSpend))}/hari</strong> sampai gajian (25 Des)</span>
      </div>
    </section>

    <section class="kpi-grid kpi-compact" aria-label="Monthly summary">
      <article class="kpi-card">
        <span class="kpi-label">Monthly Income</span>
        <span class="kpi-value positive num">${escapeHtml(formatRp(summary.income))}</span>
        <span class="kpi-sub">${escapeHtml(monthLabel)} · Salary &amp; side</span>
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

    <section class="hero-split">
      <article class="panel sketch-panel">
        <div class="panel-header" style="margin-bottom:8px;">
          <div>
            <h2 class="panel-title">Money Flow Map</h2>
            <p class="panel-subtitle">Pemasukan &rarr; Kebutuhan, Keinginan &amp; Tabungan (${escapeHtml(monthLabel)})</p>
          </div>
          <a href="#/plan" class="link-more">Rencana 12 Bln &rarr;</a>
        </div>
        ${renderMoneyFlowSankey(summary, expenseCats, state.budgets)}
      </article>

      <article class="panel sketch-panel health-panel">
        <div class="panel-header" style="margin-bottom:10px;">
          <div>
            <h2 class="panel-title">Kas Health Score</h2>
            <p class="panel-subtitle">${escapeHtml(health.grade)}</p>
          </div>
          <span class="badge ${health.totalScore >= 80 ? 'badge-ok' : 'badge-warn'}">${health.totalScore}/100</span>
        </div>

        <div class="health-top">
          ${renderHealthGauge(health.totalScore)}
          <div class="health-components">
            ${health.components
              .map((c) => {
                const pct = Math.round((c.score / c.max) * 100);
                return `
                  <div class="health-comp-row">
                    <div class="health-comp-head">
                      <span>${escapeHtml(c.label)} <em class="tx-meta">(${escapeHtml(c.valueText)})</em></span>
                      <strong class="num">${c.score}/${c.max}</strong>
                    </div>
                    <div class="progress-track" style="height:6px;">
                      <div class="progress-fill ${pct < 60 ? 'danger' : pct < 80 ? 'warn' : ''}" style="width:${pct}%"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="cek-keuangan">
          <div class="cek-head">Cek Keuangan — Top Fixes (Rp/tahun)</div>
          <ul class="cek-list">
            ${health.fixes
              .slice(0, 3)
              .map(
                (fix) => `
                  <li class="cek-item">
                    <div>
                      <div class="cek-title">${escapeHtml(fix.title)}</div>
                      <div class="tx-meta">${escapeHtml(fix.detail)}</div>
                    </div>
                    <span class="cek-impact num">+${escapeHtml(formatRp(fix.annualImpact))}/thn</span>
                  </li>
                `,
              )
              .join('')}
          </ul>
        </div>
      </article>
    </section>

    <section class="grid-2">
      <article class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Budget Pace Watch</h2>
            <p class="panel-subtitle">Sorted closest-to-limit first (over-budget in red)</p>
          </div>
          <a href="#/budgets" class="link-more">All Budgets &rarr;</a>
        </div>
        <div class="pace-watch-list">
          ${sortedBudgetWatch
            .map(({ cat, limit, spent, pct, over }) => {
              const barClass = over ? 'danger' : pct >= 80 ? 'warn' : '';
              return `
                <div class="pace-watch-row">
                  <div class="budget-nums">
                    <span style="font-weight:600;">${escapeHtml(cat.label)}</span>
                    <span class="num ${over ? 'text-danger' : 'tx-meta'}">
                      ${escapeHtml(formatRp(spent))} / ${escapeHtml(formatRp(limit))} (${pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div class="progress-track" style="height:8px;">
                    <div class="progress-fill ${barClass}" style="width:${Math.min(100, pct).toFixed(1)}%"></div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </article>

      <article class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Upcoming Bills</h2>
            <p class="panel-subtitle">${unpaidBills.length} remaining before month-end</p>
          </div>
          <a href="#/bills" class="link-more">Bill Calendar &rarr;</a>
        </div>
        ${
          unpaidBills.length
            ? `
              <div class="bill-list">
                ${unpaidBills
                  .slice(0, 4)
                  .map(
                    (bill) => `
                      <div class="legend-row" style="grid-template-columns:54px minmax(0,1fr) auto;padding:7px 0;border-bottom:1px solid #F1ECE3;">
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
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Recent Transactions</h2>
          <p class="panel-subtitle">Latest entries recorded in ${escapeHtml(monthLabel)}</p>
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
