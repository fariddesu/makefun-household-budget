// Savings Goals view: family targets with progress rings, deposit contributions, and goal creation.

import { renderGoalRing } from '../charts.js';
import { escapeHtml, formatDateShort, formatRp } from '../format.js';
import { addGoal, contributeGoal, deleteGoal, getState } from '../store.js';

export function renderGoals(container, ctx) {
  const state = getState();
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const monthlyCommit = state.goals.reduce((s, g) => s + (g.monthlyPlan || 0), 0);
  const overallPct = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

  container.innerHTML = `
    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Family Savings Milestones</h2>
          <p class="panel-subtitle">
            Total Saved <strong>${escapeHtml(formatRp(totalSaved))}</strong> of ${escapeHtml(formatRp(totalTarget))} (${overallPct.toFixed(1)}%)
            · Planned contribution ${escapeHtml(formatRp(monthlyCommit))}/month
          </p>
        </div>
        <button type="button" class="btn-primary btn-sm" id="btn-add-goal">+ New Goal</button>
      </div>
      <div class="progress-track" style="height:12px;">
        <div class="progress-fill" style="width:${Math.min(100, overallPct).toFixed(1)}%"></div>
      </div>
    </section>

    <section class="grid-cards">
      ${state.goals
        .map((goal) => {
          const remaining = Math.max(0, goal.target - goal.saved);
          const monthsLeft = goal.monthlyPlan > 0 ? Math.ceil(remaining / goal.monthlyPlan) : 0;
          const reached = remaining === 0;
          return `
            <article class="goal-card">
              <div class="goal-header">
                ${renderGoalRing(goal.saved, goal.target)}
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <h3 class="panel-title" style="font-size:15.5px;">${escapeHtml(goal.name)}</h3>
                    ${reached ? '<span class="badge badge-ok">Funded</span>' : `<span class="badge badge-neutral">~${monthsLeft} mo left</span>`}
                  </div>
                  <div class="budget-local">${escapeHtml(goal.local)} · Target ${escapeHtml(formatDateShort(goal.deadline))}</div>
                  <p class="tx-meta" style="margin:5px 0 0;">${escapeHtml(goal.note)}</p>
                </div>
              </div>

              <div class="goal-meta-grid num">
                <div>
                  Saved
                  <strong>${escapeHtml(formatRp(goal.saved))}</strong>
                </div>
                <div>
                  Target
                  <strong>${escapeHtml(formatRp(goal.target))}</strong>
                </div>
                <div>
                  Remaining
                  <strong>${escapeHtml(formatRp(remaining))}</strong>
                </div>
              </div>

              <div class="goal-actions">
                <button type="button" class="btn-primary btn-sm" data-deposit-goal="${goal.id}">+ Add Deposit</button>
                <button type="button" class="btn-ghost btn-sm" data-delete-goal="${goal.id}">Remove</button>
              </div>
            </article>
          `;
        })
        .join('')}
    </section>
  `;

  container.querySelectorAll('[data-deposit-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-deposit-goal');
      const goal = getState().goals.find((g) => g.id === id);
      if (!goal) return;
      ctx.openModal(
        `Deposit to ${goal.name}`,
        `
          <form class="form-grid" id="goal-deposit-form">
            <label class="field">
              Deposit Amount (Rp)
              <input type="number" name="amount" class="input-control" min="50000" step="50000" value="${goal.monthlyPlan || 500000}" required>
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;">
              <input type="checkbox" name="logTx" checked>
              Also record as a Savings transaction in the active month
            </label>
            <div class="form-actions">
              <button type="button" class="btn-ghost" data-cancel-deposit>Cancel</button>
              <button type="submit" class="btn-primary">Confirm Deposit</button>
            </div>
          </form>
        `,
        (root, close) => {
          root.querySelector('[data-cancel-deposit]').addEventListener('click', close);
          root.querySelector('#goal-deposit-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const amount = Number(fd.get('amount')) || 0;
            const logTx = fd.get('logTx') === 'on';
            contributeGoal(id, amount, logTx);
            ctx.showToast(`Added ${formatRp(amount)} to ${goal.name}.`);
            close();
          });
        },
      );
    });
  });

  container.querySelectorAll('[data-delete-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deleteGoal(btn.getAttribute('data-delete-goal'));
      ctx.showToast('Savings goal removed.');
    });
  });

  container.querySelector('#btn-add-goal').addEventListener('click', () => {
    ctx.openModal(
      'Create Savings Goal',
      `
        <form class="form-grid" id="new-goal-form">
          <label class="field">
            Goal Name
            <input type="text" name="name" class="input-control" placeholder="e.g. Home Solar Inverter" required maxlength="60">
          </label>
          <div class="form-row-2">
            <label class="field">
              Indonesian Label
              <input type="text" name="local" class="input-control" placeholder="e.g. Dana Renovasi" maxlength="50">
            </label>
            <label class="field">
              Target Date
              <input type="date" name="deadline" class="input-control" value="2027-12-31" required>
            </label>
          </div>
          <div class="form-row-2">
            <label class="field">
              Target Amount (Rp)
              <input type="number" name="target" class="input-control" min="500000" step="100000" placeholder="15000000" required>
            </label>
            <label class="field">
              Starting Saved (Rp)
              <input type="number" name="saved" class="input-control" min="0" step="100000" value="0">
            </label>
          </div>
          <label class="field">
            Planned Monthly Deposit (Rp)
            <input type="number" name="monthlyPlan" class="input-control" min="100000" step="50000" value="500000" required>
          </label>
          <label class="field">
            Notes
            <input type="text" name="note" class="input-control" placeholder="Short description of where funds are kept" maxlength="100">
          </label>
          <div class="form-actions">
            <button type="button" class="btn-ghost" data-cancel-goal>Cancel</button>
            <button type="submit" class="btn-primary">Create Goal</button>
          </div>
        </form>
      `,
      (root, close) => {
        root.querySelector('[data-cancel-goal]').addEventListener('click', close);
        root.querySelector('#new-goal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget).entries());
          addGoal(data);
          ctx.showToast('New savings goal created.');
          close();
        });
      },
    );
  });
}
