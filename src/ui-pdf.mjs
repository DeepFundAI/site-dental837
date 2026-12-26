// Tab 3 (ADA J430-Compatible PDF Preview & Export) DOM renderer.

import { $, el, clearNode } from './dom-utils.mjs';
import { formatUsd, formatIsoDate } from './cents.mjs';
import { getCdtDescription, maskMemberId } from './dental-spec.mjs';
import { LINES_PER_PAGE } from './pdf-j430.mjs';

export function clearPdfPreview(message = 'Validate an 837D file in Tab 1 to preview and download ADA J430-Compatible vector PDFs.') {
  const sel = $('pdfClaimSelect');
  clearNode(sel);
  const sheet = $('j430PreviewStage');
  clearNode(sheet);
  sheet.appendChild(el('div', { className: 'notice', textContent: message }));
  const singleBtn = $('downloadSinglePdfBtn');
  const allBtn = $('downloadAllPdfBtn');
  if (singleBtn) singleBtn.disabled = true;
  if (allBtn) allBtn.disabled = true;
}

export function renderPdfPreview(claims, { selectedIndex = 0, maskIds = true } = {}) {
  const list = Array.isArray(claims) ? claims : [];
  const sel = $('pdfClaimSelect');
  const singleBtn = $('downloadSinglePdfBtn');
  const allBtn = $('downloadAllPdfBtn');

  if (list.length === 0) {
    clearPdfPreview();
    return;
  }

  const safeIdx = Math.max(0, Math.min(selectedIndex, list.length - 1));
  clearNode(sel);
  list.forEach((c, idx) => {
    const opt = el('option', {
      value: String(idx),
      textContent: `${c.claimControl || `Claim #${idx + 1}`} — ${c.patientName || 'Patient'} (${c.services.length} lines, ${c.pageCount}p)`
    });
    if (idx === safeIdx) opt.selected = true;
    sel.appendChild(opt);
  });

  if (singleBtn) singleBtn.disabled = false;
  if (allBtn) allBtn.disabled = false;

  const claim = list[safeIdx];
  const stage = $('j430PreviewStage');
  clearNode(stage);

  const totalPages = Math.max(1, Math.ceil(Math.max(1, claim.services.length) / LINES_PER_PAGE));
  const firstTen = claim.services.slice(0, LINES_PER_PAGE);

  const sheet = el('div', { className: 'j430-sheet' }, [
    el('div', { className: 'j430-banner' }, [
      el('span', { textContent: 'ADA J430-Compatible Dental Claim Summary / Pre-Flight Review Copy (NOT an Official ADA Form)' }),
      el('span', { textContent: `Claim ${claim.claimControl || '-'} · ${totalPages} PDF Page(s)` })
    ]),
    el('div', { className: 'j430-grid' }, [
      el('div', { className: 'j430-box' }, [
        el('strong', { textContent: 'Payer / Plan & Policyholder' }),
        el('div', { textContent: `Payer: ${claim.payer?.lastOrOrg || '-'} (${claim.payer?.id || '-'})` }),
        el('div', { textContent: `Subscriber: ${claim.subscriber?.lastOrOrg || '-'}, ${claim.subscriber?.first || ''}` }),
        el('div', { textContent: `Member ID: ${maskMemberId(claim.subscriber?.id, maskIds)} · Group: ${claim.subscriberMeta?.groupNumber || '-'}` })
      ]),
      el('div', { className: 'j430-box' }, [
        el('strong', { textContent: 'Patient & Claim Totals' }),
        el('div', { textContent: `Patient: ${claim.patientName || '-'} · DOB: ${formatIsoDate(claim.patient?.dob)}` }),
        el('div', { textContent: `Billing NPI: ${claim.billingProvider?.npi || '-'} · TIN: ${claim.billingProvider?.taxId || '-'}` }),
        el('div', { textContent: `Total Fee (CLM02): ${formatUsd(claim.billedCents)} · Audit: ${claim.audit?.pass ? 'CLEAN' : `${claim.audit?.errorCount || 0} ERROR(S)`}` })
      ])
    ])
  ]);

  const tblWrap = el('div', { className: 'table-wrap' });
  const tbody = el('tbody');
  firstTen.forEach((line) => {
    const too = line.teeth?.[0] || {};
    tbody.appendChild(el('tr', {}, [
      el('td', { className: 'mono', 'data-label': '#', textContent: String(line.lineNumber) }),
      el('td', { className: 'mono', 'data-label': 'Date', textContent: formatIsoDate(line.serviceDate) }),
      el('td', { className: 'mono', 'data-label': 'Area', textContent: (line.oralCavityCodes || []).join(':') || '-' }),
      el('td', { className: 'mono', 'data-label': 'Tooth', textContent: too.toothNumber ? `${too.system || 'JP'} #${too.toothNumber}` : '-' }),
      el('td', { className: 'mono', 'data-label': 'Surf', textContent: (too.surfaces || []).join('') || '-' }),
      el('td', { className: 'mono', 'data-label': 'CDT', textContent: line.cdtCode || '-' }),
      el('td', { 'data-label': 'Description', textContent: line.description || getCdtDescription(line.cdtCode) }),
      el('td', { className: 'num', 'data-label': 'Fee', textContent: formatUsd(line.feeCents) })
    ]));
  });
  const tbl = el('table', { className: 'stack-mobile' }, [
    el('thead', {}, [el('tr', {}, [
      el('th', { textContent: '#' }),
      el('th', { textContent: 'Date' }),
      el('th', { textContent: 'Area' }),
      el('th', { textContent: 'Tooth' }),
      el('th', { textContent: 'Surf' }),
      el('th', { textContent: 'CDT' }),
      el('th', { textContent: 'Description' }),
      el('th', { className: 'num', textContent: 'Fee (USD)' })
    ])]),
    tbody
  ]);
  tblWrap.appendChild(tbl);
  sheet.appendChild(tblWrap);

  if (claim.services.length > LINES_PER_PAGE) {
    sheet.appendChild(el('div', {
      className: 'mt-12',
      textContent: `Showing Page 1 (lines 1-10). Export PDF to view all ${claim.services.length} lines across ${totalPages} continuation pages.`
    }));
  }
  sheet.appendChild(el('div', {
    className: 'mt-12',
    textContent: `Missing Teeth (DN2): ${(claim.missingTeeth || []).map((m) => m.tooth).join(', ') || 'None'} | Ortho (DN1): ${claim.ortho?.monthsTotal ? `${claim.ortho.monthsTotal} mo` : 'None'} | Remarks: ${(claim.notes || []).join(' | ') || 'None'}`
  }));

  stage.appendChild(sheet);
}
