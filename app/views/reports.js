// Reports view: 6-month trend chart, monthly comparison table, category share, and print/CSV export.

import { renderCategoryDonut, renderTrendChart } from '../charts.js';
import { csvEscape, escapeHtml, formatMonthLabel, formatPercent, formatRp } from '../format.js';
import { getExpenseCategories, getMonthSummary, getSixMonthTrend, getState } from '../store.js';

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderReports(container, ctx) {
  const state = getState();
  const trend = getSixMonthTrend();
  const activeSummary = getMonthSummary(state.activeMonth);
  const avgIncome = trend.reduce((s, m) => s + m.income, 0) / Math.max(1, trend.length);
  const avgExpense = trend.reduce((s, m) => s + m.livingExpenses, 0) / Math.max(1, trend.length);
  const avgSavingsRate = trend.reduce((s, m) => s + m.savingsRate, 0) / Math.max(1, trend.length);

  const livingCats = getExpenseCategories()
    .filter((c) => c.id !== 'savings')
    .map((c) => ({
      ...c,
      spent: activeSummary.byCategory[c.id] || 0,
      budget: state.budgets[c.id] || 0,
    }))
    .sort((a, b) => b.spent - a.spent);

  const topCat = livingCats[0];

  container.innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Household Financial Report — Keluarga Santoso</h2>
          <p class="panel-subtitle">6-month cash flow overview and printable summary (${escapeHtml(formatMonthLabel(state.activeMonth))})</p>
        </div>
        <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-secondary btn-sm" id="btn-export-csv">Export CSV</button>
          <button type="button" class="btn-primary btn-sm" id="btn-print-report">Print / Save PDF</button>
        </div>
      </div>

      <div class="insight-list">
        <div class="insight-box">
          <strong>6-Month Avg. Income</strong>
          <p class="num" style="font-size:16px;font-weight:700;color:var(--primary);">${escapeHtml(formatRp(avgIncome))}</p>
          <p>Avg. living spend: ${escapeHtml(formatRp(avgExpense))}</p>
        </div>
        <div class="insight-box">
          <strong>Average Savings Ratio</strong>
          <p class="num" style="font-size:16px;font-weight:700;color:var(--primary);">${escapeHtml(formatPercent(avgSavingsRate))}</p>
          <p>Healthy benchmark for Indonesian families is 20%+.</p>
        </div>
        <div class="insight-box">
          <strong>Top Category (${escapeHtml(formatMonthLabel(state.activeMonth))})</strong>
          <p style="font-size:15px;font-weight:700;color:var(--ink);">${topCat ? escapeHtml(topCat.label) : 'None'}</p>
          <p class="num">${topCat ? `${escapeHtml(formatRp(topCat.spent))} (${formatPercent(activeSummary.livingExpenses > 0 ? topCat.spent / activeSummary.livingExpenses : 0)} of spend)` : ''}</p>
        </div>
      </div>
    </section>

    <section class="panel sketch-panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">6-Month Cash Flow &amp; Savings Trend</h2>
          <p class="panel-subtitle">Monthly income vs. living expenses (bars) with net savings trend line</p>
        </div>
      </div>
      ${renderTrendChart(trend)}
      <div class="chart-legend">
        <span class="chart-legend-item"><span class="legend-swatch" style="background:#1B5E4B"></span>Monthly Income</span>
        <span class="chart-legend-item"><span class="legend-swatch" style="background:#D96B43"></span>Living Expenses</span>
        <span class="chart-legend-item"><span class="legend-swatch" style="background:#E09F3E"></span>Net Saved (Income &minus; Living Expenses)</span>
      </div>
    </section>

    <section class="panel sketch-panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Category Breakdown — ${escapeHtml(formatMonthLabel(state.activeMonth))}</h2>
          <p class="panel-subtitle">Share of living expenses across household categories</p>
        </div>
      </div>
      <div class="donut-layout">
        <div>${renderCategoryDonut(livingCats.filter((c) => c.spent > 0).map((c) => ({ ...c, amount: c.spent })), activeSummary.livingExpenses)}</div>
        <div class="legend-list">
          ${livingCats
            .filter((c) => c.spent > 0)
            .map((item) => {
              const pct = activeSummary.livingExpenses > 0 ? (item.spent / activeSummary.livingExpenses) * 100 : 0;
              return `
                <div class="legend-row">
                  <span class="legend-swatch" style="background:${item.color}"></span>
                  <span class="legend-name">${escapeHtml(item.label)}</span>
                  <span class="legend-amount num">${escapeHtml(formatRp(item.spent))}<span class="legend-pct">${pct.toFixed(0)}%</span></span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Monthly Comparison Table</h2>
          <p class="panel-subtitle">Six-month household ledger totals in Rupiah (IDR)</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Month</th>
              <th class="align-right">Income</th>
              <th class="align-right">Living Expenses</th>
              <th class="align-right">Goal Transfers</th>
              <th class="align-right">Net Saved</th>
              <th class="align-right">Savings Rate</th>
            </tr>
          </thead>
          <tbody>
            ${[...trend]
              .reverse()
              .map(
                (m) => `
                  <tr>
                    <td style="font-weight:${m.ym === state.activeMonth ? '700' : '500'};">
                      ${escapeHtml(formatMonthLabel(m.ym))}${m.ym === state.activeMonth ? ' <span class="badge badge-ok">Active</span>' : ''}
                    </td>
                    <td class="align-right num amount-income">${escapeHtml(formatRp(m.income))}</td>
                    <td class="align-right num">${escapeHtml(formatRp(m.livingExpenses))}</td>
                    <td class="align-right num">${escapeHtml(formatRp(m.dedicatedSavings))}</td>
                    <td class="align-right num" style="font-weight:700;">${escapeHtml(formatRp(m.netSaved))}</td>
                    <td class="align-right num"><span class="badge ${m.savingsRate >= 0.25 ? 'badge-ok' : 'badge-warn'}">${escapeHtml(formatPercent(m.savingsRate))}</span></td>
                  </tr>
                `,
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;

  container.querySelector('#btn-print-report').addEventListener('click', () => {
    window.print();
  });

  container.querySelector('#btn-export-csv').addEventListener('click', () => {
    const header = ['Date', 'Type', 'Category', 'Description', 'Account', 'Amount_IDR'];
    const lines = [
      header.join(','),
      ...state.transactions.map((t) =>
        [t.date, t.type, t.category, t.description, t.account, t.amount].map(csvEscape).join(','),
      ),
    ];
    downloadTextFile(`rumahkas-${state.activeMonth}.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
    ctx.showToast('Exported household transactions CSV.');
  });
}
