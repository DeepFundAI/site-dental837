// Compliant X12 837D (005010X224A2) Claim Splitter & Strict Zero-Fallback Builder with Round-Trip Check.

import { EXPECTED_IMPL_REF, ORAL_CAVITY_CODES, isValidNpiLuhn, isValidTaxId, isValidCdtCode, getCdtToothRequirement, classifyToothNumber, validateToothSurfaces } from './dental-spec.mjs';
import { parseStrictPositiveCents, formatPlainDecimal, isValidYmd, normalizeDateInput, MAX_CLAIM_TOTAL_CENTS } from './cents.mjs';
import { validate837DText } from './dental-validator.mjs';

function cleanEdi(str) {
  return String(str ?? '').replace(/[*~:|\r\n]/g, ' ').trim();
}

function padRight(str, len) {
  const s = cleanEdi(str);
  return s.length >= len ? s.slice(0, len) : s.padEnd(len, ' ');
}

export function build837DFromClaims(claims, { senderId = 'DENTAL837LOCAL', receiverId = 'DENTALPAYER', verify = true } = {}) {
  const list = Array.isArray(claims) ? claims : [];
  if (list.length === 0) {
    throw new Error('Cannot export .837D with zero claims.');
  }
  const nowDate = '20261226';
  const shortDate = '261226';
  const isaCtrl = '000000101';
  const gsCtrl = '101';
  const segs = [];

  segs.push(`ISA*00*          *00*          *ZZ*${padRight(senderId, 15)}*ZZ*${padRight(receiverId, 15)}*${shortDate}*0800*^*00501*${isaCtrl}*0*P*:`);
  segs.push(`GS*HC*${cleanEdi(senderId)}*${cleanEdi(receiverId)}*${nowDate}*0800*${gsCtrl}*X*${EXPECTED_IMPL_REF}`);

  const chargeClaims = list.filter((c) => !c.predetermination);
  const predetClaims = list.filter((c) => Boolean(c.predetermination));
  const txGroups = [];
  if (chargeClaims.length > 0) txGroups.push({ bht06: 'CH', items: chargeClaims });
  if (predetClaims.length > 0) txGroups.push({ bht06: 'RP', items: predetClaims });

  txGroups.forEach((group, gIdx) => {
    const stCtrl = String(gIdx + 1).padStart(4, '0');
    const txStart = segs.length;
    segs.push(`ST*837*${stCtrl}*${EXPECTED_IMPL_REF}`);
    segs.push(`BHT*0019*00*D837-${isaCtrl}${txGroups.length > 1 ? `-${gIdx + 1}` : ''}*${nowDate}*0800*${group.bht06}`);
    segs.push(`NM1*41*2*${cleanEdi(group.items[0].billingProvider?.lastOrOrg || 'DENTAL SUBMITTER')}*****46*${cleanEdi(senderId)}`);
    segs.push(`NM1*40*2*${cleanEdi(group.items[0].payer?.lastOrOrg || 'DENTAL RECEIVER')}*****46*${cleanEdi(receiverId)}`);

    let hl = 0;
    for (const c of group.items) {
      hl += 1;
      const provHl = hl;
      segs.push(`HL*${provHl}**20*1`);
      segs.push(`NM1*85*2*${cleanEdi(c.billingProvider.lastOrOrg)}*****XX*${cleanEdi(c.billingProvider.npi)}`);
      if (c.billingProvider.address1) segs.push(`N3*${cleanEdi(c.billingProvider.address1)}`);
      if (c.billingProvider.city) segs.push(`N4*${cleanEdi(c.billingProvider.city)}*${cleanEdi(c.billingProvider.state)}*${cleanEdi(c.billingProvider.zip)}`);
      if (c.billingProvider.taxId) segs.push(`REF*${c.billingProvider.taxIdType === 'SSN' ? 'SY' : 'EI'}*${cleanEdi(c.billingProvider.taxId)}`);
      if (c.billingProvider.phone) segs.push(`PER*IC*BILLING*TE*${cleanEdi(c.billingProvider.phone)}`);

      const sepPatient = c.patientRelCode && c.patientRelCode !== '18' && c.patient?.lastOrOrg;
      hl += 1;
      const subHl = hl;
      segs.push(`HL*${subHl}*${provHl}*22*${sepPatient ? '1' : '0'}`);
      segs.push(`SBR*${cleanEdi(c.subscriberMeta?.payerSeq || 'P')}*${sepPatient ? '' : cleanEdi(c.subscriberMeta?.relCode || '18')}*${cleanEdi(c.subscriberMeta?.groupNumber || '')}*${cleanEdi(c.subscriberMeta?.groupName || '')}*****${cleanEdi(c.subscriberMeta?.filingIndicator || 'CI')}`);
      segs.push(`NM1*IL*1*${cleanEdi(c.subscriber.lastOrOrg)}*${cleanEdi(c.subscriber.first)}*${cleanEdi(c.subscriber.middle || '')}***MI*${cleanEdi(c.subscriber.id)}`);
      if (c.subscriber.address1) segs.push(`N3*${cleanEdi(c.subscriber.address1)}`);
      if (c.subscriber.city) segs.push(`N4*${cleanEdi(c.subscriber.city)}*${cleanEdi(c.subscriber.state)}*${cleanEdi(c.subscriber.zip)}`);
      if (c.subscriber.dob) segs.push(`DMG*D8*${cleanEdi(c.subscriber.dob)}*${cleanEdi(c.subscriber.gender || 'U')}`);
      segs.push(`NM1*PR*2*${cleanEdi(c.payer.lastOrOrg)}*****PI*${cleanEdi(c.payer.id || 'DENTAL01')}`);
      if (c.payer.address1) segs.push(`N3*${cleanEdi(c.payer.address1)}`);
      if (c.payer.city) segs.push(`N4*${cleanEdi(c.payer.city)}*${cleanEdi(c.payer.state)}*${cleanEdi(c.payer.zip)}`);

      if (sepPatient) {
        hl += 1;
        segs.push(`HL*${hl}*${subHl}*23*0`);
        segs.push(`PAT*${cleanEdi(c.patientRelCode)}`);
        segs.push(`NM1*QC*1*${cleanEdi(c.patient.lastOrOrg)}*${cleanEdi(c.patient.first)}*${cleanEdi(c.patient.middle || '')}`);
        if (c.patient.address1) segs.push(`N3*${cleanEdi(c.patient.address1)}`);
        if (c.patient.city) segs.push(`N4*${cleanEdi(c.patient.city)}*${cleanEdi(c.patient.state)}*${cleanEdi(c.patient.zip)}`);
        if (c.patient.dob) segs.push(`DMG*D8*${cleanEdi(c.patient.dob)}*${cleanEdi(c.patient.gender || 'U')}`);
      }

      const totalDec = c.billedCents !== null ? formatPlainDecimal(c.billedCents) : cleanEdi(c.billedRaw);
      segs.push(`CLM*${cleanEdi(c.claimControl)}*${totalDec}***${cleanEdi(c.posCode || '11')}:B:${cleanEdi(c.frequencyCode || '1')}*${cleanEdi(c.providerSignature || 'Y')}*${cleanEdi(c.acceptAssignment || 'A')}*${cleanEdi(c.benefitsAssignment || 'Y')}*${cleanEdi(c.releaseOfInfo || 'Y')}`);
      if (c.priorAuthNumber) segs.push(`REF*G1*${cleanEdi(c.priorAuthNumber)}`);
      if (c.ortho?.monthsTotal) segs.push(`DN1*${cleanEdi(c.ortho.monthsTotal)}*${cleanEdi(c.ortho.monthsRemaining || '')}`);
      for (const mt of c.missingTeeth || []) {
        if (mt.tooth) segs.push(`DN2*${cleanEdi(mt.tooth)}*${cleanEdi(mt.status || 'M')}`);
      }
      for (const note of c.notes || []) {
        if (note) segs.push(`NTE*ADD*${cleanEdi(note)}`);
      }
      if (c.renderingProvider?.lastOrOrg) {
        const rNpi = cleanEdi(c.renderingProvider.npi || '');
        const rSuffix = rNpi ? `****XX*${rNpi}` : '';
        segs.push(`NM1*82*1*${cleanEdi(c.renderingProvider.lastOrOrg)}*${cleanEdi(c.renderingProvider.first || '')}${rSuffix}`);
      }

      (c.services || []).forEach((line, idx) => {
        segs.push(`LX*${idx + 1}`);
        const feeDec = line.feeCents !== null ? formatPlainDecimal(line.feeCents) : cleanEdi(line.feeRaw);
        const pos3 = cleanEdi(line.posCode || '');
        const cav = (line.oralCavityCodes || []).map(cleanEdi).join(':');
        const qty = line.qtyRaw || String(line.qty || 1);
        segs.push(`SV3*${cleanEdi(line.procQualifier || 'AD')}:${cleanEdi(line.cdtCode)}*${feeDec}*${pos3}*${cav}**${cleanEdi(qty)}`);
        for (const too of line.teeth || []) {
          const surf = (too.surfaces || []).map(cleanEdi).join(':');
          segs.push(surf ? `TOO*${cleanEdi(too.system || 'JP')}*${cleanEdi(too.toothNumber)}*${surf}` : `TOO*${cleanEdi(too.system || 'JP')}*${cleanEdi(too.toothNumber)}`);
        }
        if (line.serviceDate) segs.push(`DTP*472*D8*${cleanEdi(line.serviceDate)}`);
        if (line.controlNumber) segs.push(`REF*6R*${cleanEdi(line.controlNumber)}`);
      });
    }

    const seCount = segs.length - txStart + 1;
    segs.push(`SE*${seCount}*${stCtrl}`);
  });

  segs.push(`GE*${txGroups.length}*${gsCtrl}`);
  segs.push(`IEA*1*${isaCtrl}`);
  const ediText = `${segs.join('~\n')}~\n`;

  if (verify) {
    const check = validate837DText(ediText);
    if (check.envelopeFatal) {
      throw new Error(`Exported .837D failed internal envelope self-check: ${check.allIssues[0]?.message || 'Unknown error'}`);
    }
  }
  return ediText;
}

export function build837DFromForm(input) {
  const errors = [];
  const reqStr = (val, label) => {
    const s = String(val ?? '').trim();
    if (!s) errors.push(`${label} is required.`);
    return s;
  };

  const billingName = reqStr(input.billingName, 'Billing Provider Name');
  const billingNpi = reqStr(input.billingNpi, 'Billing NPI');
  if (billingNpi && !isValidNpiLuhn(billingNpi)) errors.push(`Billing NPI "${billingNpi}" fails 80840-Luhn validation.`);
  const billingTin = reqStr(input.billingTin, 'Billing Tax ID (EIN)');
  if (billingTin && !isValidTaxId(billingTin)) errors.push(`Billing Tax ID "${billingTin}" must be exactly 9 digits.`);

  const renderingNpi = String(input.renderingNpi ?? '').trim();
  const renderingLast = String(input.renderingLast ?? '').trim();
  if (renderingLast && !renderingNpi) errors.push('Treating Dentist NPI is required when Treating Dentist Last Name is entered.');
  if (renderingNpi && !renderingLast) errors.push('Treating Dentist Last Name is required when Treating Dentist NPI is entered.');
  if (renderingNpi && !isValidNpiLuhn(renderingNpi)) errors.push(`Rendering Dentist NPI "${renderingNpi}" fails 80840-Luhn validation.`);

  const payerName = reqStr(input.payerName, 'Payer Name');
  const payerId = reqStr(input.payerId, 'Payer ID');
  const subLast = reqStr(input.subscriberLast, 'Subscriber Last Name');
  const subFirst = reqStr(input.subscriberFirst, 'Subscriber First Name');
  const subId = reqStr(input.subscriberId, 'Subscriber Member ID');
  const subDob = normalizeDateInput(input.subscriberDob);
  if (subDob && !isValidYmd(subDob)) errors.push(`Subscriber DOB "${input.subscriberDob}" must be a valid YYYY-MM-DD or CCYYMMDD date.`);

  const claimId = reqStr(input.claimControl, 'Claim Control ID');
  const rawLines = Array.isArray(input.lines) ? input.lines : [];
  if (rawLines.length === 0) errors.push('At least one CDT service line is required.');

  const services = [];
  let sumCents = 0n;
  rawLines.forEach((row, idx) => {
    const num = idx + 1;
    const cdt = String(row.cdtCode ?? '').trim().toUpperCase();
    if (!isValidCdtCode(cdt)) errors.push(`Line ${num}: CDT code "${row.cdtCode || ''}" must match Dxxxx.`);
    const feeRes = parseStrictPositiveCents(row.fee, { maxCents: MAX_CLAIM_TOTAL_CENTS, label: `Line ${num} Fee` });
    if (!feeRes.ok) errors.push(feeRes.error);
    else sumCents += feeRes.cents;

    const qtyRaw = String(row.qty ?? '1').trim() || '1';
    if (!/^[1-9]\d*$/.test(qtyRaw)) errors.push(`Line ${num}: Qty "${qtyRaw}" must be a positive integer.`);

    const dos = normalizeDateInput(row.serviceDate);
    if (!dos || !isValidYmd(dos)) errors.push(`Line ${num}: Service Date "${row.serviceDate || ''}" must be a valid date.`);

    const area = String(row.areaCode ?? '').trim();
    if (area && !Object.prototype.hasOwnProperty.call(ORAL_CAVITY_CODES, area)) {
      errors.push(`Line ${num}: Oral Cavity code "${area}" is invalid (00, 01, 02, 10, 20, 30, 40).`);
    }

    const toothRaw = String(row.toothNumber ?? '').trim().toUpperCase();
    const surfRaw = String(row.surfaces ?? '').trim().toUpperCase();
    const surfList = surfRaw ? (surfRaw.includes(':') ? surfRaw.split(':').map((s) => s.trim()) : surfRaw.split('')) : [];
    const req = getCdtToothRequirement(cdt);
    const teeth = [];

    if (toothRaw) {
      const info = classifyToothNumber(toothRaw);
      if (!info.valid) errors.push(`Line ${num}: Tooth "${toothRaw}" is invalid (1-32, A-T, 51-82, AS-TS).`);
      const sCheck = validateToothSurfaces(surfList, info);
      for (const se of sCheck.errors) errors.push(`Line ${num}: ${se.message}`);
      teeth.push({ system: 'JP', toothNumber: toothRaw, surfaces: surfList });
    } else if (req.requireTooth) {
      errors.push(`Line ${num}: CDT ${cdt} requires a valid Tooth Number.`);
    } else if (surfList.length > 0) {
      errors.push(`Line ${num}: Tooth surfaces provided without a Tooth Number.`);
    }
    if (req.requireSurface && surfList.length === 0) {
      errors.push(`Line ${num}: Restorative CDT ${cdt} requires at least one Tooth Surface.`);
    }

    services.push({
      lineNumber: String(num), procQualifier: 'AD', cdtCode: cdt, feeCents: feeRes.cents, feeRaw: String(row.fee ?? ''),
      oralCavityCodes: area ? [area] : [], qtyRaw, qty: Number.parseInt(qtyRaw, 10) || 1,
      serviceDate: dos, teeth, description: String(row.description ?? '').trim()
    });
  });

  const missingTeeth = [];
  const missingRaw = String(input.missingTeeth ?? '').trim();
  if (missingRaw) {
    for (const tok of missingRaw.split(/[,\s]+/).filter(Boolean)) {
      const t = tok.toUpperCase();
      if (!classifyToothNumber(t).valid) {
        errors.push(`Missing Teeth (DN2): "${t}" is not a valid Universal tooth number (1-32, A-T, 51-82, AS-TS).`);
      } else {
        missingTeeth.push({ tooth: t, status: 'M' });
      }
    }
  }

  if (sumCents > MAX_CLAIM_TOTAL_CENTS) {
    errors.push(`Total claim amount exceeds $99,999,999.99 limit.`);
  }
  if (errors.length > 0) return { ok: false, errors, ediText: '', claim: null };

  const claim = {
    claimControl: claimId, billedCents: sumCents, posCode: '11', frequencyCode: '1',
    notes: String(input.remarks ?? '').trim() ? [String(input.remarks).trim()] : [],
    missingTeeth,
    billingProvider: {
      lastOrOrg: billingName, npi: billingNpi, taxId: billingTin, taxIdType: 'EIN',
      address1: String(input.billingAddress ?? '').trim(), city: String(input.billingCity ?? '').trim(),
      state: String(input.billingState ?? '').trim(), zip: String(input.billingZip ?? '').trim()
    },
    renderingProvider: renderingLast ? { lastOrOrg: renderingLast, first: String(input.renderingFirst ?? '').trim(), npi: renderingNpi } : {},
    payer: { lastOrOrg: payerName, id: payerId, address1: String(input.payerAddress ?? '').trim() },
    subscriber: { lastOrOrg: subLast, first: subFirst, id: subId, dob: subDob, gender: String(input.subscriberGender ?? 'U').trim() || 'U' },
    subscriberMeta: { payerSeq: 'P', relCode: '18', groupNumber: String(input.groupNumber ?? '').trim(), filingIndicator: 'CI' },
    patientRelCode: '18',
    services
  };

  const ediText = build837DFromClaims([claim], { verify: true });
  return { ok: true, errors: [], ediText, claim };
}
