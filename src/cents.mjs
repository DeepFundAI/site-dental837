// Strict BigInt integer-cent money arithmetic & Gregorian CCYYMMDD validation.
// Never silently coerces blank, negative, currency-formatted, or malformed amounts to zero.

export const MAX_LINE_TYPICAL_CENTS = 9999999n;     // $99,999.99 single-line reference cap
export const MAX_CLAIM_TOTAL_CENTS = 9999999999n;   // $99,999,999.99 claim total cap

export function parseStrictPositiveCents(raw, { maxCents = MAX_CLAIM_TOTAL_CENTS, label = 'Amount' } = {}) {
  if (typeof raw === 'bigint') {
    if (raw <= 0n) return { ok: false, cents: null, error: `${label} must be strictly greater than $0.00.` };
    if (raw > maxCents) return { ok: false, cents: null, error: `${label} exceeds maximum ${formatUsd(maxCents)}.` };
    return { ok: true, cents: raw, error: null };
  }
  const s = String(raw ?? '').trim();
  if (!s) {
    return { ok: false, cents: null, error: `${label} is blank or missing.` };
  }
  if (/[\$,]/.test(s)) {
    return { ok: false, cents: null, error: `${label} "${s}" must be a plain decimal without "$" or commas.` };
  }
  if (s.startsWith('-')) {
    return { ok: false, cents: null, error: `${label} "${s}" cannot be negative.` };
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) {
    return {
      ok: false,
      cents: null,
      error: `${label} "${s}" is invalid (expected positive decimal with at most 2 decimal places).`
    };
  }
  const [whole, frac = ''] = s.split('.');
  const cents = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
  if (cents <= 0n) {
    return { ok: false, cents: null, error: `${label} "${s}" must be strictly greater than $0.00.` };
  }
  if (cents > maxCents) {
    return { ok: false, cents: null, error: `${label} "${s}" exceeds maximum ${formatUsd(maxCents)}.` };
  }
  return { ok: true, cents, error: null };
}

export function formatUsd(cents) {
  if (cents === null || cents === undefined) return 'INVALID';
  const val = typeof cents === 'bigint' ? cents : BigInt(cents);
  const neg = val < 0n;
  const abs = neg ? -val : val;
  const dollars = abs / 100n;
  const rem = (abs % 100n).toString().padStart(2, '0');
  const withCommas = dollars.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-$' : '$'}${withCommas}.${rem}`;
}

export function formatPlainDecimal(cents) {
  if (cents === null || cents === undefined) return '';
  const val = typeof cents === 'bigint' ? cents : BigInt(cents);
  const neg = val < 0n;
  const abs = neg ? -val : val;
  const dollars = abs / 100n;
  const rem = (abs % 100n).toString().padStart(2, '0');
  return `${neg ? '-' : ''}${dollars.toString()}.${rem}`;
}

export function isValidYmd(raw) {
  const s = String(raw ?? '').trim();
  if (!/^\d{8}$/.test(s)) return false;
  const y = Number.parseInt(s.slice(0, 4), 10);
  const m = Number.parseInt(s.slice(4, 6), 10);
  const d = Number.parseInt(s.slice(6, 8), 10);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function formatIsoDate(raw) {
  const s = String(raw ?? '').trim();
  if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  return s || '-';
}

export function normalizeDateInput(raw) {
  const s = String(raw ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.replace(/-/g, '');
  return s;
}
