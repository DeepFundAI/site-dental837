// X12 837D (005010X224A2) Dental Specification: NPI 80840-Luhn, Oral Cavity, Tooth & Surface rules, CDT catalog.

export const EXPECTED_IMPL_REF = '005010X224A2';

export const ORAL_CAVITY_CODES = Object.freeze({
  '00': 'Entire Oral Cavity',
  '01': 'Maxillary Arch (Upper)',
  '02': 'Mandibular Arch (Lower)',
  '10': 'Upper Right Quadrant',
  '20': 'Upper Left Quadrant',
  '30': 'Lower Left Quadrant',
  '40': 'Lower Right Quadrant'
});

export const VALID_SURFACE_CHARS = new Set(['M', 'O', 'D', 'B', 'L', 'I', 'F']);
const PRIMARY_ANTERIOR = new Set(['C', 'D', 'E', 'F', 'G', 'H', 'M', 'N', 'O', 'P', 'Q', 'R']);

export const CDT_DESCRIPTIONS = Object.freeze({
  D0120: 'Periodic oral evaluation - established patient',
  D0140: 'Limited oral evaluation - problem focused',
  D0150: 'Comprehensive oral evaluation - new/est patient',
  D0210: 'Intraoral - comprehensive series of radiographs',
  D0220: 'Intraoral - periapical first radiographic image',
  D0274: 'Bitewings - four radiographic images',
  D1110: 'Prophylaxis - adult',
  D1120: 'Prophylaxis - child',
  D1206: 'Topical application of fluoride varnish',
  D2140: 'Amalgam - one surface, primary or permanent',
  D2150: 'Amalgam - two surfaces, primary or permanent',
  D2160: 'Amalgam - three surfaces, primary or permanent',
  D2161: 'Amalgam - four or more surfaces',
  D2330: 'Resin-based composite - one surface, anterior',
  D2331: 'Resin-based composite - two surfaces, anterior',
  D2332: 'Resin-based composite - three surfaces, anterior',
  D2335: 'Resin-based composite - four+ surfaces, anterior',
  D2391: 'Resin-based composite - one surface, posterior',
  D2392: 'Resin-based composite - two surfaces, posterior',
  D2393: 'Resin-based composite - three surfaces, posterior',
  D2394: 'Resin-based composite - four+ surfaces, posterior',
  D2740: 'Crown - porcelain/ceramic',
  D2750: 'Crown - porcelain fused to high noble metal',
  D2790: 'Crown - full cast high noble metal',
  D2950: 'Core buildup, including any pins when required',
  D3310: 'Endodontic therapy, anterior tooth',
  D3330: 'Endodontic therapy, molar tooth',
  D4341: 'Periodontal scaling & root planing - 4+ teeth/quad',
  D7140: 'Extraction, erupted tooth or exposed root',
  D7210: 'Extraction, erupted tooth requiring bone removal',
  D8080: 'Comprehensive orthodontic treatment - adolescent',
  D9110: 'Palliative treatment of dental pain'
});

export function isValidNpiLuhn(npi) {
  const s = String(npi ?? '').trim();
  if (!/^\d{10}$/.test(s)) return false;
  if (s[0] !== '1' && s[0] !== '2') return false;
  const digits = `80840${s}`;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let v = Number.parseInt(digits[i], 10);
    if (alt) {
      v *= 2;
      if (v > 9) v -= 9;
    }
    sum += v;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function isValidTaxId(tin) {
  return /^\d{9}$/.test(String(tin ?? '').trim());
}

export function isValidCdtCode(code) {
  return /^D\d{4}$/.test(String(code ?? '').trim());
}

export function getCdtDescription(code) {
  const c = String(code ?? '').trim().toUpperCase();
  return CDT_DESCRIPTIONS[c] || `Dental Procedure (${c || 'N/A'})`;
}

export function getCdtToothRequirement(code) {
  const c = String(code ?? '').trim().toUpperCase();
  if (!/^D\d{4}$/.test(c)) return { requireTooth: false, requireSurface: false, category: 'unknown' };
  const num = Number.parseInt(c.slice(1), 10);
  if (num >= 2140 && num <= 2394) {
    return { requireTooth: true, requireSurface: true, category: 'restoration' };
  }
  if ((num >= 2710 && num <= 2794) || c === 'D7140' || c === 'D7210') {
    return { requireTooth: true, requireSurface: false, category: num >= 7000 ? 'extraction' : 'crown' };
  }
  return { requireTooth: false, requireSurface: false, category: 'general' };
}

export function classifyToothNumber(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return { valid: false, raw: s, kind: 'empty', region: null, normalized: '' };

  if (/^(?:0?[1-9]|[12]\d|3[0-2])$/.test(s)) {
    const n = Number.parseInt(s, 10);
    const isAnterior = (n >= 6 && n <= 11) || (n >= 22 && n <= 27);
    return { valid: true, raw: s, kind: 'permanent', region: isAnterior ? 'anterior' : 'posterior', normalized: String(n) };
  }
  if (/^[A-T]$/.test(s)) {
    return { valid: true, raw: s, kind: 'primary', region: PRIMARY_ANTERIOR.has(s) ? 'anterior' : 'posterior', normalized: s };
  }
  if (/^(?:5[1-9]|[67]\d|8[0-2])$/.test(s)) {
    const base = Number.parseInt(s, 10) - 50;
    const isAnterior = (base >= 6 && base <= 11) || (base >= 22 && base <= 27);
    return { valid: true, raw: s, kind: 'supernumerary_permanent', region: isAnterior ? 'anterior' : 'posterior', normalized: s };
  }
  if (/^[A-T]S$/.test(s)) {
    return { valid: true, raw: s, kind: 'supernumerary_primary', region: PRIMARY_ANTERIOR.has(s[0]) ? 'anterior' : 'posterior', normalized: s };
  }
  return { valid: false, raw: s, kind: 'invalid', region: null, normalized: '' };
}

export function validateToothSurfaces(surfaces, toothInfo) {
  const list = Array.isArray(surfaces) ? surfaces.map((x) => String(x ?? '').trim()).filter((x) => x.length > 0) : [];
  const errors = [];
  if (list.length === 0) return { ok: true, surfaces: list, errors };

  if (list.length > 5) {
    errors.push({ code: 'TOO03_MAX_SURFACES', message: `Tooth surfaces "${list.join(':')}" exceed maximum of 5 surfaces.` });
  }
  const seen = new Set();
  for (const s of list) {
    if (!VALID_SURFACE_CHARS.has(s)) {
      errors.push({ code: 'TOO03_INVALID_SURFACE', message: `Surface code "${s}" is invalid (allowed: M, O, D, B, L, I, F).` });
      continue;
    }
    if (seen.has(s)) {
      errors.push({ code: 'TOO03_DUPLICATE_SURFACE', message: `Duplicate tooth surface "${s}" is not permitted in TOO03.` });
    }
    seen.add(s);
    if (toothInfo && toothInfo.valid) {
      if (toothInfo.region === 'anterior' && (s === 'O' || s === 'B')) {
        errors.push({
          code: 'TOO03_ANTERIOR_SURFACE_CONFLICT',
          message: `Anterior tooth ${toothInfo.raw} cannot use "${s}" surface (use I/F instead of O/B).`
        });
      }
      if (toothInfo.region === 'posterior' && s === 'I') {
        errors.push({
          code: 'TOO03_POSTERIOR_SURFACE_CONFLICT',
          message: `Posterior tooth ${toothInfo.raw} cannot use incisal surface "I" (use "O" occlusal instead).`
        });
      }
    }
  }
  return { ok: errors.length === 0, surfaces: list, errors };
}

export function maskMemberId(id, masked = true) {
  const s = String(id ?? '').trim();
  if (!s) return '-';
  if (!masked) return s;
  if (s.length <= 4) return '****';
  return `${'*'.repeat(Math.min(6, s.length - 4))}${s.slice(-4)}`;
}
