// Tab 2 (837D Builder) UI helpers: dynamic CDT line table, default preset, form reader & dirty lock.

import { $, el, clearNode } from './dom-utils.mjs';

export const DEFAULT_BUILDER_LINES = [
  { serviceDate: '2026-12-26', areaCode: '00', toothNumber: '', surfaces: '', cdtCode: 'D0120', qty: '1', fee: '85.00', description: 'Periodic oral evaluation' },
  { serviceDate: '2026-12-26', areaCode: '', toothNumber: '8', surfaces: 'MIF', cdtCode: 'D2332', qty: '1', fee: '245.00', description: 'Anterior 3-surface composite' },
  { serviceDate: '2026-12-26', areaCode: '', toothNumber: '14', surfaces: 'MOD', cdtCode: 'D2393', qty: '1', fee: '315.00', description: 'Posterior 3-surface composite' }
];

export function setBuilderExportsEnabled(enabled, dirtyMsg = '') {
  const dl = $('builderDownloadBtn');
  const send = $('builderSendToAuditBtn');
  const note = $('builderDirtyBanner');
  if (dl) dl.disabled = !enabled;
  if (send) send.disabled = !enabled;
  if (note) {
    if (dirtyMsg) {
      note.textContent = dirtyMsg;
      note.hidden = false;
    } else {
      note.textContent = '';
      note.hidden = true;
    }
  }
}

export function renderBuilderLines(lines, { onDirty, onRemove } = {}) {
  const tbody = $('builderLinesBody');
  clearNode(tbody);
  lines.forEach((line, idx) => {
    const mkInput = (field, val, placeholder, cls = 'line-input') => {
      const inp = el('input', {
        type: 'text',
        className: cls,
        value: val ?? '',
        placeholder,
        'data-line-idx': String(idx),
        'data-field': field,
        'aria-label': `Line ${idx + 1} ${field}`
      });
      inp.addEventListener('input', () => {
        lines[idx][field] = inp.value;
        if (onDirty) onDirty();
      });
      return inp;
    };

    const rmBtn = el('button', { type: 'button', className: 'btn-danger', textContent: 'Remove' });
    rmBtn.addEventListener('click', () => {
      if (onRemove) onRemove(idx);
    });

    tbody.appendChild(el('tr', {}, [
      el('td', { 'data-label': 'Date' }, [mkInput('serviceDate', line.serviceDate, '2026-12-26', 'line-input w-date')]),
      el('td', { 'data-label': 'Area' }, [mkInput('areaCode', line.areaCode, '00/10')]),
      el('td', { 'data-label': 'Tooth' }, [mkInput('toothNumber', line.toothNumber, '14 / A')]),
      el('td', { 'data-label': 'Surfaces' }, [mkInput('surfaces', line.surfaces, 'MOD / MIF')]),
      el('td', { 'data-label': 'CDT' }, [mkInput('cdtCode', line.cdtCode, 'D2392')]),
      el('td', { 'data-label': 'Qty' }, [mkInput('qty', line.qty, '1')]),
      el('td', { 'data-label': 'Fee (USD)' }, [mkInput('fee', line.fee, '245.00')]),
      el('td', { 'data-label': 'Action' }, [rmBtn])
    ]));
  });
}

export function readBuilderForm(lines) {
  const v = (id) => ($(id)?.value ?? '').trim();
  return {
    billingName: v('bBillingName'),
    billingNpi: v('bBillingNpi'),
    billingTin: v('bBillingTin'),
    billingAddress: v('bBillingAddr'),
    billingCity: v('bBillingCity'),
    billingState: v('bBillingState'),
    billingZip: v('bBillingZip'),
    renderingLast: v('bRenderLast'),
    renderingFirst: v('bRenderFirst'),
    renderingNpi: v('bRenderNpi'),
    payerName: v('bPayerName'),
    payerId: v('bPayerId'),
    subscriberLast: v('bSubLast'),
    subscriberFirst: v('bSubFirst'),
    subscriberId: v('bSubId'),
    subscriberDob: v('bSubDob'),
    groupNumber: v('bGroupNum'),
    claimControl: v('bClaimControl'),
    missingTeeth: v('bMissingTeeth'),
    remarks: v('bRemarks'),
    lines: lines.map((l) => ({ ...l }))
  };
}

export function resetBuilderFields(preset = false) {
  const vals = preset
    ? {
      bBillingName: 'HARBOR FAMILY DENTAL LLC',
      bBillingNpi: '1234567893',
      bBillingTin: '912345678',
      bBillingAddr: '410 MARINA BLVD SUITE 200',
      bBillingCity: 'SEATTLE',
      bBillingState: 'WA',
      bBillingZip: '98109',
      bRenderLast: 'NGUYEN',
      bRenderFirst: 'LINDA',
      bRenderNpi: '1987654328',
      bPayerName: 'DELTA DENTAL SYNTHETIC PLAN',
      bPayerId: 'DDWA01',
      bSubLast: 'CARTER',
      bSubFirst: 'ELENA',
      bSubId: 'MEM884120099',
      bSubDob: '1988-04-15',
      bGroupNum: 'GRP-88412',
      bClaimControl: 'BLD-2026-001',
      bMissingTeeth: '1,16',
      bRemarks: 'Synthetic dental builder pre-flight claim.'
    }
    : {
      bBillingName: '', bBillingNpi: '', bBillingTin: '', bBillingAddr: '', bBillingCity: '',
      bBillingState: '', bBillingZip: '', bRenderLast: '', bRenderFirst: '', bRenderNpi: '',
      bPayerName: '', bPayerId: '', bSubLast: '', bSubFirst: '', bSubId: '', bSubDob: '',
      bGroupNum: '', bClaimControl: '', bMissingTeeth: '', bRemarks: ''
    };
  for (const [id, val] of Object.entries(vals)) {
    const node = $(id);
    if (node) node.value = val;
  }
}
