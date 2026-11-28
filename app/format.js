// Formatting and safe rendering utilities for RumahKas (Indonesian Rupiah).

const idrFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

export function formatRp(amount) {
  const value = Math.round(Number(amount) || 0);
  const sign = value < 0 ? '-' : '';
  return `${sign}Rp ${idrFormatter.format(Math.abs(value))}`;
}

export function formatRpCompact(amount) {
  const value = Number(amount) || 0;
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const jt = abs / 1_000_000;
    const label = jt >= 10 ? jt.toFixed(1) : jt.toFixed(2);
    return `${sign}Rp ${label.replace('.', ',')} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)} rb`;
  }
  return formatRp(value);
}

export function formatPercent(ratio) {
  const pct = Number.isFinite(ratio) ? ratio * 100 : 0;
  return `${pct.toFixed(1)}%`;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatMonthLabel(ym) {
  const [year, month] = String(ym).split('-').map(Number);
  if (!year || !month) return ym;
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export function formatMonthShort(ym) {
  const [year, month] = String(ym).split('-').map(Number);
  if (!year || !month) return ym;
  return `${SHORT_MONTHS[month - 1]} '${String(year).slice(-2)}`;
}

export function formatDateShort(isoDate) {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${SHORT_MONTHS[m - 1]} ${y}`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function csvEscape(value) {
  const text = String(value ?? '');
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}
