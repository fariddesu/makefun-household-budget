// Hand-drawn editorial SVG charts for RumahKas (zero external libraries or network assets).
// Deterministic organic wobble gives a warm notebook/sketchbook feel while staying crisp & readable.

import { escapeHtml, formatMonthShort, formatRpCompact } from './format.js';

function jitter(seed, amp = 1.2) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return ((x - Math.floor(x)) * 2 - 1) * amp;
}

function sketchLinePath(x1, y1, x2, y2, seed = 1) {
  const mx = (x1 + x2) / 2 + jitter(seed + 1, 1.1);
  const my = (y1 + y2) / 2 + jitter(seed + 2, 1.1);
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function sketchRectPath(x, y, w, h, seed = 1) {
  const j = (k) => jitter(seed + k, 0.85);
  return [
    `M ${(x + j(1)).toFixed(1)} ${(y + j(2)).toFixed(1)}`,
    `Q ${(x + w / 2 + j(3)).toFixed(1)} ${(y + j(4)).toFixed(1)} ${(x + w + j(5)).toFixed(1)} ${(y + j(6)).toFixed(1)}`,
    `Q ${(x + w + j(7)).toFixed(1)} ${(y + h / 2 + j(8)).toFixed(1)} ${(x + w + j(9)).toFixed(1)} ${(y + h + j(10)).toFixed(1)}`,
    `Q ${(x + w / 2 + j(11)).toFixed(1)} ${(y + h + j(12)).toFixed(1)} ${(x + j(13)).toFixed(1)} ${(y + h + j(14)).toFixed(1)}`,
    `Q ${(x + j(15)).toFixed(1)} ${(y + h / 2 + j(16)).toFixed(1)} ${(x + j(1)).toFixed(1)} ${(y + j(2)).toFixed(1)} Z`,
  ].join(' ');
}

function flowRibbonPath(x0, y0Top, y0Bot, x1, y1Top, y1Bot) {
  const cx = (x0 + x1) / 2;
  return [
    `M ${x0.toFixed(1)} ${y0Top.toFixed(1)}`,
    `C ${cx.toFixed(1)} ${y0Top.toFixed(1)}, ${cx.toFixed(1)} ${y1Top.toFixed(1)}, ${x1.toFixed(1)} ${y1Top.toFixed(1)}`,
    `L ${x1.toFixed(1)} ${y1Bot.toFixed(1)}`,
    `C ${cx.toFixed(1)} ${y1Bot.toFixed(1)}, ${cx.toFixed(1)} ${y0Bot.toFixed(1)}, ${x0.toFixed(1)} ${y0Bot.toFixed(1)}`,
    'Z',
  ].join(' ');
}

/**
 * Signature Visual: Hand-drawn Sankey Money Flow Map
 * Column 1: Gaji & Pemasukan -> Column 2: Kebutuhan / Keinginan / Tabungan -> Column 3: Individual Categories
 */
export function renderMoneyFlowSankey(summary, categories, budgets) {
  const W = 680;
  const H = 310;
  const totalIn = Math.max(1, summary.income);

  const needsIds = ['groceries', 'education', 'utilities', 'transport', 'housing', 'health'];
  const wantsIds = ['leisure'];

  const needsItems = needsIds
    .map((id) => {
      const cat = categories.find((c) => c.id === id);
      const amt = summary.byCategory[id] || 0;
      const over = (budgets[id] || 0) > 0 && amt > budgets[id];
      return { id, label: cat?.label || id, color: cat?.color || '#1B5E4B', amount: amt, over };
    })
    .filter((i) => i.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const wantsItems = wantsIds
    .map((id) => {
      const cat = categories.find((c) => c.id === id);
      const amt = summary.byCategory[id] || 0;
      const over = (budgets[id] || 0) > 0 && amt > budgets[id];
      return { id, label: 'Dining & Leisure', color: cat?.color || '#9C528B', amount: amt, over };
    })
    .filter((i) => i.amount > 0);

  const savingsItems = [
    { id: 'savings', label: 'Goal Transfers', color: '#0E7C7B', amount: summary.dedicatedSavings, over: false },
    { id: 'remaining', label: 'Cash Surplus', color: '#3E8E6E', amount: Math.max(0, summary.remaining), over: false },
  ].filter((i) => i.amount > 0);

  const needsTotal = needsItems.reduce((s, i) => s + i.amount, 0);
  const wantsTotal = wantsItems.reduce((s, i) => s + i.amount, 0);
  const savingsTotal = savingsItems.reduce((s, i) => s + i.amount, 0);

  const buckets = [
    { id: 'needs', label: 'Kebutuhan', sub: 'Needs', amount: needsTotal, color: '#1B5E4B', items: needsItems },
    { id: 'wants', label: 'Keinginan', sub: 'Wants', amount: wantsTotal, color: '#D96B43', items: wantsItems },
    { id: 'save', label: 'Tabungan', sub: 'Savings', amount: savingsTotal, color: '#0E7C7B', items: savingsItems },
  ].filter((b) => b.amount > 0);

  const topPad = 36;
  const usableH = H - topPad - 22;
  const col1X = 14;
  const col1W = 114;
  const col2X = 230;
  const col2W = 104;
  const col3X = 442;
  const col3W = 12;

  const bucketGap = 12;
  const minBucketH = 34;
  const rawBucketHeights = buckets.map((b) => Math.max(minBucketH, (b.amount / totalIn) * (usableH - Math.max(0, buckets.length - 1) * bucketGap)));
  const rawBucketSum = rawBucketHeights.reduce((s, h) => s + h, 0) + Math.max(0, buckets.length - 1) * bucketGap;
  const bucketCompress = rawBucketSum > usableH ? (usableH - Math.max(0, buckets.length - 1) * bucketGap) / rawBucketHeights.reduce((s, h) => s + h, 0) : 1;

  const allLeafCount = buckets.reduce((s, b) => s + b.items.length, 0);
  const leafGap = 6;
  const totalLeafGap = Math.max(0, allLeafCount - 1) * leafGap;
  const leafScale = (usableH - totalLeafGap) / totalIn;

  // Source node (Income)
  const srcH = usableH;
  const srcY = topPad;

  const ribbons1 = [];
  const ribbons2 = [];
  const bucketNodes = [];
  const leafNodes = [];

  let srcCursor = srcY;
  let bucketY = topPad;
  let leafY = topPad;

  buckets.forEach((b, bIdx) => {
    const bH = Math.max(30, rawBucketHeights[bIdx] * bucketCompress);
    const srcSliceH = (b.amount / totalIn) * srcH;

    ribbons1.push(`
      <path d="${flowRibbonPath(col1X + col1W, srcCursor, srcCursor + srcSliceH, col2X, bucketY, bucketY + bH)}"
        fill="${b.color}" fill-opacity="0.22" stroke="${b.color}" stroke-opacity="0.55" stroke-width="1.2">
        <title>${escapeHtml(b.label)}: ${escapeHtml(formatRpCompact(b.amount))} (${((b.amount / totalIn) * 100).toFixed(0)}%)</title>
      </path>
    `);

    const titleY = bH <= 38 ? bucketY + 13 : bucketY + 18;
    const valY = bH <= 38 ? bucketY + 25 : bucketY + 32;
    bucketNodes.push(`
      <path d="${sketchRectPath(col2X, bucketY, col2W, bH, 20 + bIdx * 7)}"
        fill="${b.color}" fill-opacity="0.14" stroke="${b.color}" stroke-width="1.7"/>
      <text x="${col2X + 8}" y="${titleY}" class="sankey-node-title" fill="#1D2420">${escapeHtml(b.label)}</text>
      <text x="${col2X + 8}" y="${valY}" class="sankey-node-val" fill="${b.color}">${escapeHtml(formatRpCompact(b.amount))} (${((b.amount / totalIn) * 100).toFixed(0)}%)</text>
    `);

    let bCursor = bucketY;
    b.items.forEach((item, iIdx) => {
      const lH = Math.max(16, item.amount * leafScale);
      const bSliceH = (item.amount / Math.max(1, b.amount)) * bH;

      ribbons2.push(`
        <path d="${flowRibbonPath(col2X + col2W, bCursor, bCursor + bSliceH, col3X, leafY, leafY + lH)}"
          fill="${item.color}" fill-opacity="0.24" stroke="${item.color}" stroke-opacity="0.55" stroke-width="1.1">
          <title>${escapeHtml(item.label)}: ${escapeHtml(formatRpCompact(item.amount))}</title>
        </path>
      `);

      const midY = leafY + lH / 2 + 4;
      leafNodes.push(`
        <path d="${sketchRectPath(col3X, leafY, col3W, lH, 60 + bIdx * 13 + iIdx * 5)}"
          fill="${item.color}" stroke="#1D2420" stroke-width="1.1"/>
        <text x="${col3X + col3W + 8}" y="${midY}" class="sankey-leaf-label">${escapeHtml(item.label)}</text>
        <text x="${W - 8}" y="${midY}" text-anchor="end" class="sankey-leaf-val ${item.over ? 'is-over' : ''}">${escapeHtml(formatRpCompact(item.amount))}${item.over ? ' !' : ''}</text>
      `);

      bCursor += bSliceH;
      leafY += lH + leafGap;
    });

    srcCursor += srcSliceH;
    bucketY += bH + bucketGap;
  });

  // Doodle annotation arrow pointing to Savings bucket
  const savePct = ((savingsTotal / totalIn) * 100).toFixed(0);

  return `
    <svg class="sankey-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Money Flow Map from income to needs, wants, savings, and categories">
      <text x="${col1X}" y="18" class="sankey-col-head">1. PEMASUKAN</text>
      <text x="${col2X}" y="18" class="sankey-col-head">2. ALOKASI</text>
      <text x="${col3X}" y="18" class="sankey-col-head">3. KATEGORI (${escapeHtml(formatRpCompact(totalIn))})</text>
      <path d="${sketchLinePath(col1X, 24, W - 8, 24, 3)}" stroke="#D8CFC0" stroke-width="1.2" stroke-dasharray="4 3" fill="none"/>

      ${ribbons1.join('')}
      ${ribbons2.join('')}

      <path d="${sketchRectPath(col1X, srcY, col1W, srcH, 5)}" fill="#1B5E4B" fill-opacity="0.13" stroke="#1B5E4B" stroke-width="1.9"/>
      <text x="${col1X + 10}" y="${srcY + 28}" class="sankey-node-title" fill="#173F34">Gaji &amp;</text>
      <text x="${col1X + 10}" y="${srcY + 45}" class="sankey-node-title" fill="#173F34">Pemasukan</text>
      <text x="${col1X + 10}" y="${srcY + 68}" class="sankey-hero-amt" fill="#1B5E4B">${escapeHtml(formatRpCompact(totalIn))}</text>
      <text x="${col1X + 10}" y="${srcY + 86}" class="sankey-sub-note">100% inflow</text>

      <path d="M ${col1X + 20} ${srcY + srcH - 42} Q ${col1X + 55} ${srcY + srcH - 18} ${col1X + 94} ${srcY + srcH - 28}" fill="none" stroke="#D96B43" stroke-width="1.4" stroke-dasharray="3 2"/>
      <text x="${col1X + 10}" y="${srcY + srcH - 12}" class="sankey-doodle" fill="#1B5E4B">★ ${savePct}% saved!</text>

      ${bucketNodes.join('')}
      ${leafNodes.join('')}
    </svg>
  `;
}

/**
 * Hand-drawn Kas Health Score circular gauge (0-100)
 */
export function renderHealthGauge(score) {
  const size = 104;
  const r = 40;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score)) / 100;
  const color = score >= 80 ? '#1B5E4B' : score >= 65 ? '#C9821E' : '#C53838';
  return `
    <svg class="health-gauge-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Kas Health Score ${score} out of 100">
      <circle cx="52" cy="52" r="${r}" fill="none" stroke="#EAE2D5" stroke-width="9" stroke-dasharray="6 3"/>
      <circle cx="52" cy="52" r="${r}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"
        stroke-dasharray="${(pct * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 52 52)"/>
      <circle cx="52" cy="52" r="${r + 5}" fill="none" stroke="#1D2420" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="3 4"/>
      <text x="52" y="50" text-anchor="middle" class="health-score-num" fill="${color}">${score}</text>
      <text x="52" y="65" text-anchor="middle" class="health-score-sub">/ 100</text>
    </svg>
  `;
}

/**
 * Hand-drawn 12-Month Projection Area Chart for Rencana (Plan) page
 */
export function renderProjectionAreaChart(projection) {
  const { points, emergencyTarget, reachedIndex, targetMonthLabel } = projection;
  const W = 720;
  const H = 285;
  const pad = { top: 34, right: 26, bottom: 44, left: 72 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxVal = Math.max(emergencyTarget * 1.12, ...points.map((p) => p.totalBal));
  const niceMax = Math.ceil(maxVal / 25_000_000) * 25_000_000;

  const xPos = (idx) => pad.left + (idx / Math.max(1, points.length - 1)) * plotW;
  const yPos = (val) => pad.top + plotH - (val / niceMax) * plotH;

  const grid = [0, 0.25, 0.5, 0.75, 1].map((t, i) => {
    const val = niceMax * t;
    const y = yPos(val);
    return `
      <path d="${sketchLinePath(pad.left, y, W - pad.right, y, 30 + i)}" stroke="#E4DCCE" stroke-width="1" stroke-dasharray="${t === 0 ? 'none' : '4 4'}" fill="none"/>
      <text x="${pad.left - 10}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${escapeHtml(formatRpCompact(val))}</text>
    `;
  });

  const totalCoords = points.map((p, i) => ({ x: xPos(i), y: yPos(p.totalBal), p }));
  const emCoords = points.map((p, i) => ({ x: xPos(i), y: yPos(p.emergencyBal), p }));

  const areaPath = (coords) => {
    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const base = pad.top + plotH;
    return `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${base} L ${coords[0].x.toFixed(1)} ${base} Z`;
  };

  const linePath = (coords) =>
    coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${(c.y + jitter(i + 9, 0.9)).toFixed(1)}`).join(' ');

  const targetY = yPos(emergencyTarget);

  const milestoneMarker =
    reachedIndex >= 0
      ? (() => {
          const m = emCoords[reachedIndex];
          const labelRightX = Math.min(W - 18, m.x + 18);
          return `
            <circle cx="${m.x.toFixed(1)}" cy="${m.y.toFixed(1)}" r="6" fill="#D96B43" stroke="#FFFFFF" stroke-width="2"/>
            <path d="M ${(m.x - 2).toFixed(1)} ${(m.y - 9).toFixed(1)} Q ${(m.x - 14).toFixed(1)} ${(m.y - 26).toFixed(1)} ${(labelRightX - 42).toFixed(1)} ${(m.y - 32).toFixed(1)}"
              fill="none" stroke="#D96B43" stroke-width="1.5" stroke-dasharray="3 2"/>
            <text x="${labelRightX.toFixed(1)}" y="${(m.y - 38).toFixed(1)}" text-anchor="end" class="sankey-doodle" fill="#B84A24">Target tercapai: ${escapeHtml(targetMonthLabel)}!</text>
          `;
        })()
      : '';

  const xLabels = points
    .map((p, i) =>
      i % 2 === 0 || i === points.length - 1
        ? `<text x="${xPos(i).toFixed(1)}" y="${H - 14}" text-anchor="middle" class="chart-axis-text">${escapeHtml(p.shortLabel)}</text>`
        : '',
    )
    .join('');

  return `
    <svg class="trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="12-month savings and emergency fund projection">
      ${grid.join('')}
      <path d="${areaPath(totalCoords)}" fill="#1B5E4B" fill-opacity="0.11"/>
      <path d="${areaPath(emCoords)}" fill="#0E7C7B" fill-opacity="0.18"/>
      <path d="${linePath(totalCoords)}" fill="none" stroke="#1B5E4B" stroke-width="2.4" stroke-linecap="round"/>
      <path d="${linePath(emCoords)}" fill="none" stroke="#0E7C7B" stroke-width="2.6" stroke-linecap="round"/>

      <path d="${sketchLinePath(pad.left, targetY, W - pad.right, targetY, 99)}" stroke="#D96B43" stroke-width="1.6" stroke-dasharray="6 4" fill="none"/>
      <text x="${pad.left + 6}" y="${targetY - 6}" class="sankey-doodle" fill="#B84A24">Target Dana Darurat (${escapeHtml(formatRpCompact(emergencyTarget))})</text>

      ${emCoords
        .map(
          (c) => `
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.5" fill="#0E7C7B" stroke="#FFFFFF" stroke-width="1.5">
              <title>${escapeHtml(c.p.fullLabel)} — Dana Darurat: ${escapeHtml(formatRpCompact(c.p.emergencyBal))}</title>
            </circle>
          `,
        )
        .join('')}
      ${milestoneMarker}
      ${xLabels}
    </svg>
  `;
}

/**
 * Hand-drawn mini horizontal bar chart for Transactions top-3 summary strip
 */
export function renderMiniCategoryBars(items) {
  if (!items.length) return '';
  const max = Math.max(1, items[0].amount);
  const W = 320;
  const rowH = 26;
  const H = items.length * rowH + 8;

  const rows = items.map((item, idx) => {
    const y = idx * rowH + 4;
    const barW = Math.max(12, (item.amount / max) * 145);
    return `
      <text x="0" y="${y + 15}" class="mini-bar-label">${escapeHtml(item.label)}</text>
      <path d="${sketchRectPath(122, y + 4, barW, 14, 10 + idx * 5)}" fill="${item.color}" fill-opacity="0.82" stroke="#1D2420" stroke-width="1"/>
      <text x="${122 + barW + 6}" y="${y + 15}" class="mini-bar-val">${escapeHtml(formatRpCompact(item.amount))}</text>
    `;
  });

  return `<svg class="mini-bars-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Top spending categories">${rows.join('')}</svg>`;
}

/**
 * Hand-drawn Category Donut (used on Reports page)
 */
export function renderCategoryDonut(items, totalAmount) {
  const size = 216;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 78;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  if (!items.length || totalAmount <= 0) {
    return `
      <svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="No spending data for this month">
        <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#E7E0D6" stroke-width="${strokeWidth}" stroke-dasharray="6 3"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" class="donut-center-sub">No expenses yet</text>
      </svg>
    `;
  }

  let offset = 0;
  const segments = items.map((item) => {
    const fraction = item.amount / totalAmount;
    const segLen = Math.max(2, fraction * circumference);
    const dashArray = `${Math.max(0, segLen - 2.5)} ${circumference}`;
    const dashOffset = -offset;
    offset += segLen;
    return `
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${item.color}"
        stroke-width="${strokeWidth}" stroke-dasharray="${dashArray}" stroke-dashoffset="${dashOffset}"
        transform="rotate(-90 ${cx} ${cy})">
        <title>${escapeHtml(item.label)}: ${escapeHtml(formatRpCompact(item.amount))} (${(fraction * 100).toFixed(1)}%)</title>
      </circle>
    `;
  });

  return `
    <svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Monthly spending by category">
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#F0EAE0" stroke-width="${strokeWidth}"/>
      ${segments.join('')}
      <circle cx="${cx}" cy="${cy}" r="${radius + 14}" fill="none" stroke="#1D2420" stroke-opacity="0.14" stroke-width="1.1" stroke-dasharray="4 4"/>
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" class="donut-center-label">Living Spend</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" class="donut-center-value">${escapeHtml(formatRpCompact(totalAmount))}</text>
    </svg>
  `;
}

/**
 * Hand-drawn 6-Month Cash Flow & Savings Trend Chart (Reports)
 */
export function renderTrendChart(series) {
  if (!series.length) {
    return '<p class="empty-note">Add transactions across multiple months to view the 6-month trend.</p>';
  }

  const width = 680;
  const height = 270;
  const pad = { top: 24, right: 20, bottom: 42, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(1_000_000, ...series.map((d) => Math.max(d.income, d.livingExpenses, d.netSaved)));
  const niceMax = Math.ceil(maxVal / 5_000_000) * 5_000_000;

  const yPos = (val) => pad.top + plotH - (val / niceMax) * plotH;
  const groupW = plotW / series.length;
  const barW = Math.min(24, Math.max(12, groupW * 0.24));

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t, i) => {
    const value = niceMax * t;
    const y = yPos(value);
    return `
      <path d="${sketchLinePath(pad.left, y, width - pad.right, y, 50 + i)}" stroke="#E6DFD4" stroke-dasharray="${t === 0 ? 'none' : '4 4'}" fill="none"/>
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
      <path d="${sketchRectPath(center - barW - 2, incY, barW, Math.max(4, pad.top + plotH - incY), 70 + idx * 3)}" fill="#1B5E4B" stroke="#143D31" stroke-width="1.2">
        <title>${escapeHtml(formatMonthShort(d.ym))} Income: ${escapeHtml(formatRpCompact(d.income))}</title>
      </path>
      <path d="${sketchRectPath(center + 2, expY, barW, Math.max(4, pad.top + plotH - expY), 90 + idx * 3)}" fill="#D96B43" stroke="#9B4424" stroke-width="1.2">
        <title>${escapeHtml(formatMonthShort(d.ym))} Expenses: ${escapeHtml(formatRpCompact(d.livingExpenses))}</title>
      </path>
      <text x="${center}" y="${height - 14}" text-anchor="middle" class="chart-axis-text">${escapeHtml(formatMonthShort(d.ym))}</text>
    `);

    linePoints.push({ x: center, y: savY, ym: d.ym, val: d.netSaved, rate: d.savingsRate });
  });

  const polylinePath = linePoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dots = linePoints.map(
    (p) => `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#E09F3E" stroke="#1D2420" stroke-width="1.4">
        <title>${escapeHtml(formatMonthShort(p.ym))} Net Saved: ${escapeHtml(formatRpCompact(p.val))} (${(p.rate * 100).toFixed(1)}%)</title>
      </circle>
    `,
  );

  return `
    <svg class="trend-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="6-month household income, expenses, and net savings trend">
      ${gridLines.join('')}
      ${bars.join('')}
      <polyline points="${polylinePath}" fill="none" stroke="#E09F3E" stroke-width="2.6" stroke-dasharray="6 3" stroke-linecap="round" stroke-linejoin="round"/>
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
      <circle cx="34" cy="34" r="${r}" fill="none" stroke="#ECE6DC" stroke-width="7" stroke-dasharray="5 2"/>
      <circle cx="34" cy="34" r="${r}" fill="none" stroke="#1B5E4B" stroke-width="7" stroke-linecap="round"
        stroke-dasharray="${dash}" transform="rotate(-90 34 34)"/>
      <text x="34" y="38" text-anchor="middle" class="goal-ring-text">${Math.round(pct * 100)}%</text>
    </svg>
  `;
}
