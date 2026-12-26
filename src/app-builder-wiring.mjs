// Tab 2 (837D Builder) event wiring, CSV bulk line import, dirty lock & Tab 1 handoff.

import { $, el, clearNode, triggerDownload } from './dom-utils.mjs';
import { build837DFromForm } from './dental-builder.mjs';
import { parseDentalLinesCsv } from './csv-codec.mjs';
import {
  DEFAULT_BUILDER_LINES, setBuilderExportsEnabled,
  renderBuilderLines, readBuilderForm, resetBuilderFields
} from './ui-builder.mjs';

const BUILDER_FIELD_IDS = [
  'bBillingName', 'bBillingNpi', 'bBillingTin', 'bBillingAddr', 'bBillingCity',
  'bBillingState', 'bBillingZip', 'bRenderLast', 'bRenderFirst', 'bRenderNpi',
  'bPayerName', 'bPayerId', 'bSubLast', 'bSubFirst', 'bSubId', 'bSubDob',
  'bGroupNum', 'bClaimControl', 'bMissingTeeth', 'bRemarks'
];

export function initBuilderController(state, { onSendToAudit }) {
  const showErrors = (errs) => {
    const box = $('builderErrors');
    clearNode(box);
    if (!errs || errs.length === 0) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.className = 'notice notice-err';
    box.appendChild(el('strong', { textContent: `Generation blocked (${errs.length} issue(s)):` }));
    box.appendChild(el('ul', { className: 'mt-12' }, errs.map((m) => el('li', { textContent: m }))));
  };

  const markBuilderDirty = (msg = 'Builder inputs changed — click Generate 837D to unlock exports.') => {
    state.generatedEdi = '';
    const out = $('builderOutputPreview');
    if (out) out.value = '';
    setBuilderExportsEnabled(false, msg);
  };

  const redrawLines = () => {
    renderBuilderLines(state.builderLines, {
      onDirty: () => markBuilderDirty(),
      onRemove: (idx) => {
        state.builderLines.splice(idx, 1);
        redrawLines();
        markBuilderDirty();
      }
    });
  };

  const loadPreset = () => {
    resetBuilderFields(true);
    state.builderLines = DEFAULT_BUILDER_LINES.map((l) => ({ ...l }));
    redrawLines();
    showErrors([]);
    markBuilderDirty('');
  };

  for (const id of BUILDER_FIELD_IDS) {
    const node = $(id);
    if (node) node.addEventListener('input', () => markBuilderDirty());
  }

  $('addServiceLineBtn')?.addEventListener('click', () => {
    try {
      state.builderLines.push({
        serviceDate: '2026-12-26', areaCode: '', toothNumber: '', surfaces: '',
        cdtCode: '', qty: '1', fee: '', description: ''
      });
      redrawLines();
      markBuilderDirty();
    } catch (err) {
      showErrors([err.message || String(err)]);
    }
  });

  $('loadBuilderPresetBtn')?.addEventListener('click', () => {
    try { loadPreset(); } catch (err) { showErrors([err.message || String(err)]); }
  });

  $('builderCsvInput')?.addEventListener('change', async (ev) => {
    try {
      const file = ev.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const imported = parseDentalLinesCsv(text);
      state.builderLines = imported;
      redrawLines();
      showErrors([]);
      markBuilderDirty(`Imported ${imported.length} CDT line(s) from CSV — click Generate 837D to validate & build.`);
    } catch (err) {
      showErrors([`CSV import failed: ${err.message || String(err)}`]);
    } finally {
      ev.target.value = '';
    }
  });

  $('generate837Btn')?.addEventListener('click', () => {
    try {
      const payload = readBuilderForm(state.builderLines);
      const res = build837DFromForm(payload);
      if (!res.ok) {
        state.generatedEdi = '';
        if ($('builderOutputPreview')) $('builderOutputPreview').value = '';
        setBuilderExportsEnabled(false, '');
        showErrors(res.errors);
        return;
      }
      showErrors([]);
      state.generatedEdi = res.ediText;
      if ($('builderOutputPreview')) $('builderOutputPreview').value = res.ediText;
      setBuilderExportsEnabled(true, '');
    } catch (err) {
      state.generatedEdi = '';
      setBuilderExportsEnabled(false, '');
      showErrors([err.message || String(err)]);
    }
  });

  $('builderDownloadBtn')?.addEventListener('click', () => {
    try {
      if (!state.generatedEdi) return;
      const cid = ($('bClaimControl')?.value || 'claim').replace(/[^A-Za-z0-9_-]/g, '_');
      triggerDownload(state.generatedEdi, `dental837-${cid}.837d`, 'text/plain;charset=utf-8');
    } catch (err) {
      showErrors([err.message || String(err)]);
    }
  });

  $('builderSendToAuditBtn')?.addEventListener('click', () => {
    try {
      if (!state.generatedEdi) return;
      onSendToAudit(state.generatedEdi);
    } catch (err) {
      showErrors([err.message || String(err)]);
    }
  });

  loadPreset();

  return {
    wipeBuilder() {
      resetBuilderFields(false);
      state.builderLines = [];
      state.generatedEdi = '';
      redrawLines();
      showErrors([]);
      if ($('builderOutputPreview')) $('builderOutputPreview').value = '';
      if ($('builderCsvInput')) $('builderCsvInput').value = '';
      setBuilderExportsEnabled(false, '');
    }
  };
}
