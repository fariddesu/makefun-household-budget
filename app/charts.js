// Inline SVG chart builders for RumahKas (zero external libraries or network assets).

import { escapeHtml, formatMonthShort, formatRpCompact } from './format.js';

export function renderCategoryDonut(items, totalAmount) {
  const size = 216;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 78;
  const strokeWidth = 26;
  const circumference = 2 * Math.PI * radius;

  if (!items.length || totalAmount <= 0) {
    return `
      <svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="No spending data for this month">
        <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#E7E0D6" stroke-width="${strokeWidth}"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" class="donut-center-sub">No expenses yet</text>
      </svg>
    `;
  }

  let offset = 0;
  const segments = items.map((item) => {
    const fraction = item.amount / totalAmount;
    const segLen = Math.max(2, fraction * circumference);
    const dashArray = `${Math.max(0, segLen - 2)} ${circumference}`;
    const dashOffset = -offset;
    offset += segLen;
    return `
      <circle
        cx="${cx}"
        cy="${cy}"
        r="${radius}"
        fill="none"
        stroke="${item.color}"
        stroke-width="${strokeWidth}"
        stroke-dasharray="${dashArray}"
        stroke-dashoffset="${dashOffset}"
        transform="rotate(-90 ${cx} ${cy})"
      >
        <title>${escapeHtml(item.label)}: ${escapeHtml(formatRpCompact(item.amount))} (${(fraction * 100).toFixed(1)}%)</title>
      </circle>
    `;
  });

  return `
    <svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Monthly spending by category">
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#F0EAE0" stroke-width="${strokeWidth}"/>
      ${segments.join('')}
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" class="donut-center-label">Living Spend</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="donut-center-value">${escapeHtml(formatRpCompact(totalAmount))}</text>
    </svg>
  `;
}

export function renderTrendChart(series) {
  if (!series.length) {
    return '<p class="empty-note">Add transactions across multiple months to view the 6-month trend.</p>';
  }

  const width = 680;
  const height = 270;
  const pad = { top: 24, right: 20, bottom: 42, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    1_000_000,
    ...series.map((d) => Math.max(d.income, d.livingExpenses, d.netSaved)),
  );
  const niceMax = Math.ceil(maxVal / 5_000_000) * 5_000_000;

  const yPos = (val) => pad.top + plotH - (val / niceMax) * plotH;
  const groupW = plotW / series.length;
  const barW = Math.min(24, Math.max(12, groupW * 0.24));

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const value = niceMax * t;
    const y = yPos(value);
    return `
      <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" stroke="#E6DFD4" stroke-dasharray="${t === 0 ? 'none' : '3 4'}"/>
      <text x="${pad.left - 10}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${escapeHtml(formatRpCompact(value))}</text>
    `;
  });

  const bars = [];
  const linePoints = [];

  series.forEach((d, idx) => {
    const center = pad.left + idx * groupW + groupW / 2;
    const incY = yPos(d.income);
    const expY = yPos(d.livingExpenses);
    const savY = yPos(d.netSaved);

    bars.push(`
      <rect x="${center - barW - 2}" y="${incY}" width="${barW}" height="${Math.max(2, pad.top + plotH - incY)}" rx="4" fill="#1B5E4B">
        <title>${escapeHtml(formatMonthShort(d.ym))} Income: ${escapeHtml(formatRpCompact(d.income))}</title>
      </rect>
      <rect x="${center + 2}" y="${expY}" width="${barW}" height="${Math.max(2, pad.top + plotH - expY)}" rx="4" fill="#D96B43">
        <title>${escapeHtml(formatMonthShort(d.ym))} Expenses: ${escapeHtml(formatRpCompact(d.livingExpenses))}</title>
      </rect>
      <text x="${center}" y="${height - 14}" text-anchor="middle" class="chart-axis-text">${escapeHtml(formatMonthShort(d.ym))}</text>
    `);

    linePoints.push({ x: center, y: savY, ym: d.ym, val: d.netSaved, rate: d.savingsRate });
  });

  const polylinePath = linePoints.map((p) => `${p.x},${p.y}`).join(' ');
  const dots = linePoints.map(
    (p) => `
      <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#E09F3E" stroke="#FFFFFF" stroke-width="2">
        <title>${escapeHtml(formatMonthShort(p.ym))} Net Saved: ${escapeHtml(formatRpCompact(p.val))} (${(p.rate * 100).toFixed(1)}%)</title>
      </circle>
    `,
  );

  return `
    <svg class="trend-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="6-month household income, expenses, and net savings trend">
      ${gridLines.join('')}
      ${bars.join('')}
      <polyline points="${polylinePath}" fill="none" stroke="#E09F3E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots.join('')}
    </svg>
  `;
}

export function renderGoalRing(saved, target) {
  const pct = target > 0 ? Math.min(1, saved / target) : 0;
  const size = 68;
  const r = 27;
  const c = 2 * Math.PI * r;
  const dash = `${pct * c} ${c}`;
  return `
    <svg class="goal-ring" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="34" cy="34" r="${r}" fill="none" stroke="#ECE6DC" stroke-width="7"/>
      <circle cx="34" cy="34" r="${r}" fill="none" stroke="#1B5E4B" stroke-width="7" stroke-linecap="round"
        stroke-dasharray="${dash}" transform="rotate(-90 34 34)"/>
      <text x="34" y="38" text-anchor="middle" class="goal-ring-text">${Math.round(pct * 100)}%</text>
    </svg>
  `;
}
