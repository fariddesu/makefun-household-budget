// Rencana (Plan) view: December cash-flow projection, 12-month hand-drawn savings area chart,
// and exact month when Keluarga Santoso's Emergency Fund reaches its Rp 90 jt target.

import { renderProjectionAreaChart } from '../charts.js';
import { escapeHtml, formatPercent, formatRp } from '../format.js';
import { getDecemberPlan, getTwelveMonthProjection } from '../store.js';

export function renderPlan(container) {
  const dec = getDecemberPlan();
  const proj = getTwelveMonthProjection(0);
  const gapToTarget = Math.max(0, proj.emergencyTarget - proj.baseEmergencySaved);

  container.innerHTML = `
    <section class="verdict-card">
      <div class="verdict-copy">
        <strong>Rencana Desember 2026:</strong> With projected income of <strong>${escapeHtml(formatRp(dec.projectedIncome))}</strong> and planned spending of <strong>${escapeHtml(formatRp(dec.plannedSpending))}</strong>, Keluarga Santoso stays on track for a <strong>${escapeHtml(formatPercent(dec.projectedRate))}</strong> saving rate and an estimated end-of-December cash balance of <strong>${escapeHtml(formatRp(dec.projectedEndBalance))}</strong>.
      </div>
      <div class="pace-pill num">
        <span class="pace-dot" aria-hidden="true"></span>
        <span>Dana Darurat tercapai: <strong>${escapeHtml(proj.targetMonthLabel)}</strong> (${proj.monthsToTarget} bulan lagi)</span>
      </div>
    </section>

    <section class="kpi-grid kpi-compact">
      <article class="kpi-card">
        <span class="kpi-label">Projected Dec Income</span>
        <span class="kpi-value positive num">${escapeHtml(formatRp(dec.projectedIncome))}</span>
        <span class="kpi-sub">Based on 6-mo salary &amp; side avg</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Planned Dec Spending</span>
        <span class="kpi-value expense num">${escapeHtml(formatRp(dec.plannedSpending))}</span>
        <span class="kpi-sub">Active category envelopes</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Projected End-Dec Balance</span>
        <span class="kpi-value num">${escapeHtml(formatRp(dec.projectedEndBalance))}</span>
        <span class="kpi-sub">Includes ${escapeHtml(formatRp(dec.startingCash))} carry-over</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Emergency Fund Target</span>
        <span class="kpi-value positive">${escapeHtml(proj.targetMonthLabel)}</span>
        <span class="kpi-sub">Gap ${escapeHtml(formatRp(gapToTarget))} @ ${escapeHtml(formatRp(proj.baseEmergencyPace))}/bln</span>
      </article>
    </section>

    <section class="panel sketch-panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">12-Month Savings &amp; Emergency Fund Projection</h2>
          <p class="panel-subtitle">Projected growth from December 2026 to November 2027 at current monthly pace</p>
        </div>
        <a href="#/goals" class="btn-secondary btn-sm">Simulasi What-If &rarr;</a>
      </div>

      ${renderProjectionAreaChart(proj)}

      <div class="chart-legend">
        <span class="chart-legend-item"><span class="legend-swatch" style="background:#1B5E4B"></span>Total Family Savings (${escapeHtml(formatRp(proj.projectedTotal12m))} in 12 mo)</span>
        <span class="chart-legend-item"><span class="legend-swatch" style="background:#0E7C7B"></span>6-Month Emergency Fund (${escapeHtml(formatRp(proj.projectedEmergency12m))} in 12 mo)</span>
        <span class="chart-legend-item"><span class="legend-swatch" style="background:#D96B43"></span>Target Line (${escapeHtml(formatRp(proj.emergencyTarget))})</span>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">12-Month Milestone Schedule</h2>
          <p class="panel-subtitle">Month-by-month Emergency Fund &amp; Total Savings trajectory</p>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Month</th>
              <th class="align-right">Monthly Emergency Add</th>
              <th class="align-right">Projected Dana Darurat</th>
              <th class="align-right">Total Family Savings</th>
              <th class="align-right">Status</th>
            </tr>
          </thead>
          <tbody>
            ${proj.points
              .map((p, idx) => {
                const isMilestone = idx === proj.reachedIndex;
                const reached = p.emergencyBal >= proj.emergencyTarget;
                return `
                  <tr class="${isMilestone ? 'row-highlight' : ''}">
                    <td style="font-weight:${isMilestone ? '700' : '500'};">${escapeHtml(p.fullLabel)}</td>
                    <td class="align-right num">+${escapeHtml(formatRp(p.monthlyAdd))}</td>
                    <td class="align-right num" style="font-weight:700;">${escapeHtml(formatRp(p.emergencyBal))}</td>
                    <td class="align-right num">${escapeHtml(formatRp(p.totalBal))}</td>
                    <td class="align-right">
                      ${
                        isMilestone
                          ? '<span class="badge badge-ok">Target Tercapai!</span>'
                          : reached
                            ? '<span class="badge badge-ok">Surplus</span>'
                            : `<span class="badge badge-neutral">${Math.round((p.emergencyBal / proj.emergencyTarget) * 100)}%</span>`
                      }
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}
