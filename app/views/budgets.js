// Monthly Budgets view: per-category spending limits, progress bars, red over-budget warnings, and inline limit editor.

import { escapeHtml, formatMonthLabel, formatRp } from '../format.js';
import { getExpenseCategories, getMonthSummary, getState, updateBudget } from '../store.js';

export function renderBudgets(container, ctx) {
  const state = getState();
  const summary = getMonthSummary(state.activeMonth);
  const categories = getExpenseCategories();

  const rows = categories
    .map((cat) => {
      const limit = state.budgets[cat.id] || 0;
      const spent = summary.byCategory[cat.id] || 0;
      const pct = limit > 0 ? (spent / limit) * 100 : 0;
      const diff = limit - spent;
      const isOver = limit > 0 && spent > limit && cat.id !== 'savings';
      const isNear = !isOver && pct >= 80 && cat.id !== 'savings';
      return { cat, limit, spent, pct, diff, isOver, isNear };
    })
    .sort((a, b) => {
      if (a.cat.id === 'savings' && b.cat.id !== 'savings') return 1;
      if (b.cat.id === 'savings' && a.cat.id !== 'savings') return -1;
      return b.pct - a.pct;
    });

  const totalBudget = rows.reduce((s, r) => s + r.limit, 0);
  const totalUsed = rows.reduce((s, r) => s + r.spent, 0);
  const overCount = rows.filter((r) => r.isOver).length;
  const overallPct = totalBudget > 0 ? Math.min(100, (totalUsed / totalBudget) * 100) : 0;

  container.innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Monthly Budget Envelope — ${escapeHtml(formatMonthLabel(state.activeMonth))}</h2>
          <p class="panel-subtitle">
            Allocated ${escapeHtml(formatRp(totalBudget))} · Spent &amp; Saved ${escapeHtml(formatRp(totalUsed))}
            ${overCount ? ` · <strong style="color:var(--danger);">${overCount} categories over budget</strong>` : ' · All categories within target'}
          </p>
        </div>
        <span class="badge ${overCount ? 'badge-danger' : 'badge-ok'}">${overallPct.toFixed(0)}% of plan used</span>
      </div>
      <div class="progress-track" style="height:12px;">
        <div class="progress-fill ${totalUsed > totalBudget ? 'danger' : overallPct >= 85 ? 'warn' : ''}" style="width:${overallPct.toFixed(1)}%"></div>
      </div>
    </section>

    <section class="grid-cards">
      ${rows
        .map(({ cat, limit, spent, pct, diff, isOver, isNear }) => {
          const barClass = isOver ? 'danger' : isNear ? 'warn' : '';
          const barWidth = Math.min(100, pct);
          let statusBadge = `<span class="badge badge-ok">${escapeHtml(formatRp(Math.max(0, diff)))} left</span>`;
          if (cat.id === 'savings') {
            statusBadge =
              spent >= limit
                ? '<span class="badge badge-ok">Target funded</span>'
                : `<span class="badge badge-warn">${escapeHtml(formatRp(Math.max(0, diff)))} to target</span>`;
          } else if (isOver) {
            statusBadge = `<span class="badge badge-danger">Over by ${escapeHtml(formatRp(Math.abs(diff)))}</span>`;
          } else if (isNear) {
            statusBadge = `<span class="badge badge-warn">${pct.toFixed(0)}% used</span>`;
          }

          return `
            <article class="budget-card ${isOver ? 'is-over' : ''}">
              <div class="budget-top">
                <div>
                  <div class="budget-name">
                    <span class="cat-dot" style="background:${cat.color};display:inline-block;margin-right:6px;"></span>
                    ${escapeHtml(cat.label)}
                  </div>
                  <div class="budget-local">${escapeHtml(cat.local)}</div>
                </div>
                ${statusBadge}
              </div>

              <div class="budget-nums num">
                <span><strong>${escapeHtml(formatRp(spent))}</strong> spent</span>
                <span style="color:var(--ink-muted);">Limit ${escapeHtml(formatRp(limit))} (${pct.toFixed(0)}%)</span>
              </div>

              <div class="progress-track">
                <div class="progress-fill ${barClass}" style="width:${barWidth.toFixed(1)}%"></div>
              </div>

              <div class="budget-edit-row">
                <button type="button" class="btn-ghost btn-sm" data-edit-budget="${cat.id}">Adjust Limit</button>
                <button type="button" class="btn-secondary btn-sm" data-add-cat="${cat.id}">+ Log Expense</button>
              </div>
            </article>
          `;
        })
        .join('')}
    </section>
  `;

  container.querySelectorAll('[data-edit-budget]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const catId = btn.getAttribute('data-edit-budget');
      const cat = categories.find((c) => c.id === catId);
      const currentLimit = state.budgets[catId] || 0;
      ctx.openModal(
        `Edit Budget — ${cat.label}`,
        `
          <form class="form-grid" id="budget-edit-form">
            <label class="field">
              Monthly Limit (Rp)
              <input type="number" name="limit" class="input-control" min="0" step="50000" value="${currentLimit}" required>
            </label>
            <div class="form-actions">
              <button type="button" class="btn-ghost" data-cancel-budget>Cancel</button>
              <button type="submit" class="btn-primary">Update Limit</button>
            </div>
          </form>
        `,
        (root, close) => {
          root.querySelector('[data-cancel-budget]').addEventListener('click', close);
          root.querySelector('#budget-edit-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const val = new FormData(e.currentTarget).get('limit');
            updateBudget(catId, val);
            ctx.showToast(`Updated ${cat.label} budget.`);
            close();
          });
        },
      );
    });
  });

  container.querySelectorAll('[data-add-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.openTransactionModal(null, btn.getAttribute('data-add-cat'));
    });
  });
}
