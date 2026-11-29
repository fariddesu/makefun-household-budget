// Recurring Bills view v2: Month Calendar Grid with due dates pinned to their dates + interactive bill list below.

import { escapeHtml, formatMonthLabel, formatRp, formatRpCompact } from '../format.js';
import { addBill, deleteBill, getCategoryMeta, getExpenseCategories, getState, toggleBillPaid } from '../store.js';

let billTab = 'all';

function renderMonthCalendar(ym, bills) {
  const [year, month] = String(ym).split('-').map(Number);
  const firstDow = new Date(year, month - 1, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month, 0).getDate();
  const byDay = new Map();
  for (const b of bills) {
    const d = Math.min(daysInMonth, Math.max(1, Number(b.dueDay) || 1));
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(b);
  }

  const cells = [];
  for (let i = 0; i < firstDow; i++) {
    cells.push('<div class="cal-cell cal-empty" aria-hidden="true"></div>');
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dayBills = byDay.get(day) || [];
    const isPayday = day === 25;
    cells.push(`
      <div class="cal-cell ${dayBills.length ? 'cal-has-bill' : ''} ${isPayday ? 'cal-payday' : ''}">
        <div class="cal-day-head">
          <span class="cal-day-num">${day}</span>
          ${isPayday ? '<span class="cal-payday-tag">Gajian</span>' : ''}
        </div>
        <div class="cal-pills">
          ${dayBills
            .map(
              (b) => `
                <div class="cal-bill-chip ${b.paid ? 'is-paid' : 'is-unpaid'}" title="${escapeHtml(b.name)} — ${escapeHtml(formatRp(b.amount))}">
                  <span>${escapeHtml(b.vendor.split(' ')[0])}</span>
                  <strong class="num">${escapeHtml(formatRpCompact(b.amount))}</strong>
                </div>
              `,
            )
            .join('')}
        </div>
      </div>
    `);
  }

  const headers = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    .map((d) => `<div class="cal-dow">${d}</div>`)
    .join('');

  return `
    <div class="cal-grid">
      ${headers}
      ${cells.join('')}
    </div>
  `;
}

export function renderBills(container, ctx) {
  const state = getState();
  const sortedBills = [...state.bills].sort((a, b) => a.dueDay - b.dueDay);

  const totalMonthly = sortedBills.reduce((s, b) => s + b.amount, 0);
  const paidBills = sortedBills.filter((b) => b.paid);
  const unpaidBills = sortedBills.filter((b) => !b.paid);
  const paidTotal = paidBills.reduce((s, b) => s + b.amount, 0);
  const unpaidTotal = unpaidBills.reduce((s, b) => s + b.amount, 0);

  const visibleBills =
    billTab === 'unpaid' ? unpaidBills : billTab === 'paid' ? paidBills : sortedBills;

  container.innerHTML = `
    <section class="kpi-grid kpi-compact">
      <article class="kpi-card">
        <span class="kpi-label">Total Monthly Bills</span>
        <span class="kpi-value num">${escapeHtml(formatRp(totalMonthly))}</span>
        <span class="kpi-sub">${sortedBills.length} recurring items</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Paid This Month</span>
        <span class="kpi-value positive num">${escapeHtml(formatRp(paidTotal))}</span>
        <span class="kpi-sub">${paidBills.length} bills settled</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Unpaid Remaining</span>
        <span class="kpi-value expense num">${escapeHtml(formatRp(unpaidTotal))}</span>
        <span class="kpi-sub">${unpaidBills.length} due before month-end</span>
      </article>
      <article class="kpi-card">
        <span class="kpi-label">Next Due Date</span>
        <span class="kpi-value">${unpaidBills.length ? `Day ${unpaidBills[0].dueDay}` : 'All Clear'}</span>
        <span class="kpi-sub">${unpaidBills.length ? escapeHtml(unpaidBills[0].name) : 'No pending obligations'}</span>
      </article>
    </section>

    <section class="panel sketch-panel">
      <div class="panel-header" style="margin-bottom:10px;">
        <div>
          <h2 class="panel-title">Bill Calendar — ${escapeHtml(formatMonthLabel(state.activeMonth))}</h2>
          <p class="panel-subtitle">Due dates placed on calendar · Payday marked on the 25th</p>
        </div>
        <div class="chart-legend" style="margin-top:0;">
          <span class="chart-legend-item"><span class="legend-swatch" style="background:#1D7A56"></span>Paid</span>
          <span class="chart-legend-item"><span class="legend-swatch" style="background:#D96B43"></span>Unpaid</span>
        </div>
      </div>
      ${renderMonthCalendar(state.activeMonth, sortedBills)}
    </section>

    <section class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Monthly Bill Schedule</h2>
          <p class="panel-subtitle">Toggle a bill to mark it paid and log it to your ledger</p>
        </div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
          <div class="tabs" role="tablist">
            <button type="button" class="tab-btn ${billTab === 'all' ? 'active' : ''}" data-bill-tab="all">All (${sortedBills.length})</button>
            <button type="button" class="tab-btn ${billTab === 'unpaid' ? 'active' : ''}" data-bill-tab="unpaid">Unpaid (${unpaidBills.length})</button>
            <button type="button" class="tab-btn ${billTab === 'paid' ? 'active' : ''}" data-bill-tab="paid">Paid (${paidBills.length})</button>
          </div>
          <button type="button" class="btn-primary btn-sm" id="btn-add-bill">+ New Bill</button>
        </div>
      </div>

      <div class="bill-list">
        ${
          visibleBills.length
            ? visibleBills
                .map((bill) => {
                  const cat = getCategoryMeta(bill.category);
                  const statusBadge = bill.paid
                    ? '<span class="badge badge-ok">Paid</span>'
                    : bill.dueDay <= 25
                      ? '<span class="badge badge-danger">Due Soon</span>'
                      : '<span class="badge badge-warn">Upcoming</span>';
                  return `
                    <div class="bill-row ${bill.paid ? 'is-paid' : ''}">
                      <div class="due-box">
                        <span>Day</span>
                        <strong>${bill.dueDay}</strong>
                      </div>
                      <div>
                        <div class="tx-desc">${escapeHtml(bill.name)}</div>
                        <div class="tx-meta">${escapeHtml(bill.vendor)} · ${escapeHtml(cat.label)}</div>
                      </div>
                      <div style="text-align:right;">
                        <div class="num" style="font-weight:700;font-size:15px;">${escapeHtml(formatRp(bill.amount))}</div>
                        ${statusBadge}
                      </div>
                      <div class="bill-actions">
                        <button type="button" class="${bill.paid ? 'btn-ghost' : 'btn-primary'} btn-sm" data-toggle-bill="${bill.id}">
                          ${bill.paid ? 'Mark Unpaid' : 'Mark Paid'}
                        </button>
                        <button type="button" class="btn-danger btn-sm" data-delete-bill="${bill.id}" aria-label="Remove bill">Remove</button>
                      </div>
                    </div>
                  `;
                })
                .join('')
            : '<p class="empty-note">No bills in this filter.</p>'
        }
      </div>
    </section>
  `;

  container.querySelectorAll('[data-bill-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      billTab = btn.getAttribute('data-bill-tab');
      renderBills(container, ctx);
    });
  });

  container.querySelectorAll('[data-toggle-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-bill');
      const existing = getState().bills.find((b) => b.id === id);
      const willBePaid = existing && !existing.paid;
      toggleBillPaid(id, willBePaid);
      ctx.showToast(willBePaid ? `Marked "${existing.name}" paid & logged expense.` : `Marked "${existing.name}" unpaid.`);
    });
  });

  container.querySelectorAll('[data-delete-bill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deleteBill(btn.getAttribute('data-delete-bill'));
      ctx.showToast('Recurring bill removed.');
    });
  });

  container.querySelector('#btn-add-bill').addEventListener('click', () => {
    const cats = getExpenseCategories().filter((c) => c.id !== 'savings');
    ctx.openModal(
      'Add Recurring Monthly Bill',
      `
        <form class="form-grid" id="add-bill-form">
          <label class="field">
            Bill Name
            <input type="text" name="name" class="input-control" placeholder="e.g. IndiHome Fiber or BPJS" required maxlength="80">
          </label>
          <div class="form-row-2">
            <label class="field">
              Amount (Rp)
              <input type="number" name="amount" class="input-control" min="1000" step="5000" placeholder="350000" required>
            </label>
            <label class="field">
              Due Day (1–31)
              <input type="number" name="dueDay" class="input-control" min="1" max="31" value="15" required>
            </label>
          </div>
          <div class="form-row-2">
            <label class="field">
              Category
              <select name="category" class="select-control">
                ${cats.map((c) => `<option value="${c.id}">${escapeHtml(c.label)}</option>`).join('')}
              </select>
            </label>
            <label class="field">
              Provider / Vendor
              <input type="text" name="vendor" class="input-control" placeholder="e.g. PLN / RT 04" maxlength="50">
            </label>
          </div>
          <div class="form-actions">
            <button type="button" class="btn-ghost" data-cancel-bill>Cancel</button>
            <button type="submit" class="btn-primary">Save Bill</button>
          </div>
        </form>
      `,
      (root, close) => {
        root.querySelector('[data-cancel-bill]').addEventListener('click', close);
        root.querySelector('#add-bill-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget).entries());
          addBill(data);
          ctx.showToast('Recurring bill added.');
          close();
        });
      },
    );
  });
}
