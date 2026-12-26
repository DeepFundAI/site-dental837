// CSV Codec for Tab 2 Service-Line Bulk Import & UTF-8 BOM Formula-Safe Audit/Claims CSV Export.

import { formatPlainDecimal, formatIsoDate } from './cents.mjs';

export const UTF8_BOM = '\uFEFF';
const FORMULA_PREFIX_RE = /^[\s]*[=+\-@\t\r]/;

export function sanitizeCsvCell(value, { numeric = false } = {}) {
  let str = String(value ?? '');
  if (!numeric && FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function parseCsvRows(text) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const LINE_HEADER_ALIASES = {
  serviceDate: ['service_date', 'date', 'dos', 'dtp_472'],
  areaCode: ['area_code', 'oral_cavity', 'cavity', 'area', 'sv304'],
  toothNumber: ['tooth_number', 'tooth', 'tooth_no', 'too02'],
  surfaces: ['surfaces', 'surface', 'tooth_surface', 'too03'],
  cdtCode: ['cdt_code', 'cdt', 'procedure_code', 'code', 'sv301'],
  qty: ['qty', 'quantity', 'units', 'sv306'],
  fee: ['fee', 'charge', 'amount', 'fee_usd', 'sv302'],
  description: ['description', 'desc', 'procedure_description', 'note']
};

function normHeader(h) {
  return String(h ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function parseDentalLinesCsv(csvText) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one CDT service line.');
  }
  const headers = rows[0].map(normHeader);
  const idx = {};
  for (const [key, aliases] of Object.entries(LINE_HEADER_ALIASES)) {
    const pos = headers.findIndex((h) => aliases.includes(h));
    if (pos !== -1) idx[key] = pos;
  }
  const required = ['cdtCode', 'fee'];
  const missing = required.filter((k) => idx[k] === undefined);
  if (missing.length > 0) {
    throw new Error(`Missing required CSV columns: ${missing.join(', ')} (expected at least cdt_code, fee).`);
  }

  const lines = [];
  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    const get = (k) => (idx[k] !== undefined ? String(r[idx[k]] ?? '').trim() : '');
    lines.push({
      serviceDate: get('serviceDate'),
      areaCode: get('areaCode'),
      toothNumber: get('toothNumber'),
      surfaces: get('surfaces'),
      cdtCode: get('cdtCode'),
      qty: get('qty') || '1',
      fee: get('fee'),
      description: get('description')
    });
  }
  return lines;
}

export function exportAuditClaimsCsv(validation) {
  const header = [
    'Claim Control #', 'Status', 'Errors', 'Warnings', 'Patient Name', 'Subscriber ID',
    'Payer Name', 'Billing NPI', 'Rendering NPI', 'Line #', 'Service Date',
    'Oral Cavity', 'Tooth Sys', 'Tooth No.', 'Surfaces', 'CDT Code', 'Qty',
    'Line Fee (USD)', 'Claim Total (USD)', 'Issue Summary'
  ];
  const rows = [header.map((h) => sanitizeCsvCell(h)).join(',')];

  for (const c of validation?.claims || []) {
    const status = c.audit?.pass ? 'CLEAN' : 'REJECTED';
    const issueSummary = (c.audit?.issues || [])
      .filter((i) => i.severity === 'error')
      .map((i) => `${i.code}: ${i.message}`)
      .join(' | ');
    const lines = c.services.length > 0 ? c.services : [{ lineNumber: 0 }];
    for (const line of lines) {
      const too = line.teeth?.[0] || {};
      const feeStr = line.feeCents !== null && line.feeCents !== undefined ? formatPlainDecimal(line.feeCents) : (line.feeRaw || '');
      const totalStr = c.billedCents !== null && c.billedCents !== undefined ? formatPlainDecimal(c.billedCents) : (c.billedRaw || '');
      rows.push([
        sanitizeCsvCell(c.claimControl),
        sanitizeCsvCell(status),
        sanitizeCsvCell(String(c.audit?.errorCount ?? 0), { numeric: true }),
        sanitizeCsvCell(String(c.audit?.warningCount ?? 0), { numeric: true }),
        sanitizeCsvCell(c.patientName),
        sanitizeCsvCell(c.subscriber?.id || ''),
        sanitizeCsvCell(c.payer?.lastOrOrg || ''),
        sanitizeCsvCell(c.billingProvider?.npi || ''),
        sanitizeCsvCell(c.renderingProvider?.npi || ''),
        sanitizeCsvCell(String(line.lineNumber ?? ''), { numeric: true }),
        sanitizeCsvCell(formatIsoDate(line.serviceDate || '')),
        sanitizeCsvCell((line.oralCavityCodes || []).join(':')),
        sanitizeCsvCell(too.system || ''),
        sanitizeCsvCell(too.toothNumber || ''),
        sanitizeCsvCell((too.surfaces || []).join('')),
        sanitizeCsvCell(line.cdtCode || ''),
        sanitizeCsvCell(line.qtyRaw || '1'),
        sanitizeCsvCell(feeStr, { numeric: /^\d+\.\d{2}$/.test(feeStr) }),
        sanitizeCsvCell(totalStr, { numeric: /^\d+\.\d{2}$/.test(totalStr) }),
        sanitizeCsvCell(issueSummary)
      ].join(','));
    }
  }
  return UTF8_BOM + rows.join('\r\n') + '\r\n';
}
