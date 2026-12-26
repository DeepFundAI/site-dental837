// Full X12 837D (005010X224A2) Dental Scrubber: Envelope, NPI 80840-Luhn, BigInt cents, SV3 & TOO anatomy.

import { parse837D } from './x12-837d-parser.mjs';
import { formatUsd, isValidYmd, MAX_LINE_TYPICAL_CENTS } from './cents.mjs';
import {
  ORAL_CAVITY_CODES, isValidNpiLuhn, isValidTaxId, isValidCdtCode,
  getCdtToothRequirement, classifyToothNumber, validateToothSurfaces
} from './dental-spec.mjs';

export function validateDentalClaim(claim) {
  const issues = [];
  const push = (severity, code, field, segIndex, message) => {
    issues.push({ severity, code, field, segIndex: segIndex || claim.segIndex, claimControl: claim.claimControl || '(blank)', message });
  };

  if (!claim.claimControl) {
    push('error', 'EMPTY_CLM01', 'CLM01', claim.segIndex, 'Claim Control Number (CLM01) is blank.');
  }
  if (claim.billedCents === null) {
    push('error', 'INVALID_CLM02', 'CLM02', claim.segIndex, claim.billedError || `Invalid CLM02 total charge "${claim.billedRaw}".`);
  }

  // Billing & Rendering Providers
  if (!claim.billingProvider?.lastOrOrg) {
    push('error', 'MISSING_BILLING_NAME', '2010AA NM1*85', claim.segIndex, 'Billing Provider organization/dentist name is missing.');
  }
  if (!claim.billingProvider?.npi) {
    push('error', 'MISSING_BILLING_NPI', '2010AA NM109', claim.segIndex, 'Billing Provider 10-digit NPI is missing.');
  } else if (!isValidNpiLuhn(claim.billingProvider.npi)) {
    push('error', 'INVALID_BILLING_NPI', '2010AA NM109', claim.segIndex, `Billing NPI "${claim.billingProvider.npi}" fails CMS 80840-Luhn check.`);
  }
  if (!claim.billingProvider?.taxId) {
    push('error', 'MISSING_TAX_ID', '2010AA REF*EI', claim.segIndex, 'Billing Provider 9-digit Tax ID (REF*EI/SY) is missing.');
  } else if (!isValidTaxId(claim.billingProvider.taxId)) {
    push('error', 'INVALID_TAX_ID', '2010AA REF*EI', claim.segIndex, `Billing Tax ID "${claim.billingProvider.taxId}" must be exactly 9 digits.`);
  }
  if (claim.renderingProvider?.npi && !isValidNpiLuhn(claim.renderingProvider.npi)) {
    push('error', 'INVALID_RENDERING_NPI', '2310B NM109', claim.segIndex, `Rendering Dentist NPI "${claim.renderingProvider.npi}" fails CMS 80840-Luhn check.`);
  }

  // Subscriber / Patient / Payer
  if (!claim.subscriber?.lastOrOrg) {
    push('error', 'MISSING_SUBSCRIBER', '2010BA NM1*IL', claim.segIndex, 'Subscriber last name is missing.');
  }
  if (!claim.subscriber?.id) {
    push('error', 'MISSING_SUBSCRIBER_ID', '2010BA NM109', claim.segIndex, 'Subscriber Member ID is missing.');
  }
  if (!claim.payer?.lastOrOrg) {
    push('error', 'MISSING_PAYER', '2010BB NM1*PR', claim.segIndex, 'Destination Dental Payer name is missing.');
  }
  if (claim.patient?.dob && !isValidYmd(claim.patient.dob)) {
    push('error', 'INVALID_PATIENT_DOB', 'DMG02', claim.segIndex, `Patient DOB "${claim.patient.dob}" is not a valid Gregorian CCYYMMDD date.`);
  }

  // Loop 2400 SV3 + TOO checks
  if (!claim.services || claim.services.length === 0) {
    push('error', 'NO_SERVICE_LINES', '2400 SV3', claim.segIndex, 'Claim contains zero SV3 dental service lines.');
  }

  let sumLinesCents = 0n;
  let allLineFeesValid = true;

  for (const line of claim.services || []) {
    const tag = `Line ${line.lineNumber}`;
    const lineSeg = line.sv3SegIndex || line.segIndex || claim.segIndex;

    // SV301: AD:Dxxxx
    if (line.procQualifier !== 'AD') {
      const hint = line.procQualifier === 'HC' ? ' (HC is for 837P medical CPT, dental 837D requires AD)' : '';
      push('error', 'INVALID_SV301_QUAL', `SV301 ${tag}`, lineSeg, `SV301 qualifier "${line.procQualifier || 'blank'}" must be "AD"${hint}.`);
    }
    if (!isValidCdtCode(line.cdtCode)) {
      push('error', 'INVALID_CDT_CODE', `SV301 ${tag}`, lineSeg, `CDT code "${line.cdtCode || 'blank'}" must match Dxxxx (e.g. D2392).`);
    }

    // SV302: positive BigInt cents
    if (line.feeCents === null) {
      allLineFeesValid = false;
      push('error', 'INVALID_SV302_FEE', `SV302 ${tag}`, lineSeg, line.feeError || `Invalid SV302 fee "${line.feeRaw}".`);
    } else {
      sumLinesCents += line.feeCents;
      if (line.feeCents > MAX_LINE_TYPICAL_CENTS) {
        push('warning', 'HIGH_LINE_FEE', `SV302 ${tag}`, lineSeg, `Single-line fee ${formatUsd(line.feeCents)} exceeds standard $99,999.99 single-line reference.`);
      }
    }

    // SV304: oral cavity codes
    for (const cav of line.oralCavityCodes || []) {
      if (!Object.prototype.hasOwnProperty.call(ORAL_CAVITY_CODES, cav)) {
        push('error', 'INVALID_ORAL_CAVITY', `SV304 ${tag}`, lineSeg, `Oral cavity code "${cav}" is invalid (allowed: 00, 01, 02, 10, 20, 30, 40).`);
      }
    }

    // SV306: quantity (blank -> default 1, non-blank must be positive integer)
    if (line.qtyRaw) {
      if (!/^[1-9]\d*$/.test(line.qtyRaw)) {
        push('error', 'INVALID_SV306_QTY', `SV306 ${tag}`, lineSeg, `SV306 procedure count "${line.qtyRaw}" must be a positive integer.`);
      } else {
        line.qty = Number.parseInt(line.qtyRaw, 10);
      }
    } else {
      line.qty = 1;
    }

    // DTP*472 service date
    if (line.serviceDate && !isValidYmd(line.serviceDate)) {
      push('error', 'INVALID_SERVICE_DATE', `DTP*472 ${tag}`, lineSeg, `Service date "${line.serviceDate}" is not a valid CCYYMMDD date.`);
    }

    // TOO segments
    let hasValidTooth = false;
    let hasAnySurface = false;
    for (const too of line.teeth || []) {
      if (too.system === 'JO') {
        push('warning', 'TOO01_JO_NON_US', `TOO01 ${tag}`, too.segIndex, 'TOO01 uses "JO" (ANSI/ISO); US dental payers require "JP" (Universal/National Tooth System).');
      } else if (too.system !== 'JP') {
        push('error', 'INVALID_TOO01_SYS', `TOO01 ${tag}`, too.segIndex, `TOO01 tooth system "${too.system || 'blank'}" must be "JP" (or "JO" with warning).`);
      }

      const toothInfo = classifyToothNumber(too.toothNumber);
      if (!toothInfo.valid) {
        push('error', 'INVALID_TOOTH_NUMBER', `TOO02 ${tag}`, too.segIndex, `Tooth number "${too.toothNumber || 'blank'}" is invalid (allowed: 1-32 / 01-32, A-T, 51-82, AS-TS).`);
      } else {
        hasValidTooth = true;
      }

      const surfCheck = validateToothSurfaces(too.surfaces, toothInfo);
      if (surfCheck.surfaces.length > 0) hasAnySurface = true;
      for (const se of surfCheck.errors) {
        push('error', se.code, `TOO03 ${tag}`, too.segIndex, se.message);
      }
    }

    // CDT required tooth/surface cross-check
    const req = getCdtToothRequirement(line.cdtCode);
    if (req.requireTooth && (!line.teeth || line.teeth.length === 0)) {
      push('error', 'MISSING_REQUIRED_TOO', `TOO ${tag}`, lineSeg, `CDT ${line.cdtCode} (${req.category}) requires a TOO tooth designation segment.`);
    } else if (req.requireTooth && !hasValidTooth && line.teeth.length > 0) {
      // already flagged by INVALID_TOOTH_NUMBER
    }
    if (req.requireSurface && line.teeth && line.teeth.length > 0 && !hasAnySurface) {
      push('error', 'MISSING_REQUIRED_SURFACE', `TOO03 ${tag}`, lineSeg, `Restorative CDT ${line.cdtCode} requires at least one valid tooth surface in TOO03.`);
    }
  }

  // Exact BigInt cent balancing: CLM02 === Sum(SV302)
  let varianceCents = null;
  if (claim.billedCents !== null && allLineFeesValid) {
    varianceCents = claim.billedCents - sumLinesCents;
    if (varianceCents !== 0n) {
      push(
        'error',
        'CLM02_BALANCE_MISMATCH',
        'CLM02 vs Sum(SV302)',
        claim.segIndex,
        `Claim total CLM02 (${formatUsd(claim.billedCents)}) does not equal Sum(SV302) (${formatUsd(sumLinesCents)}); variance ${formatUsd(varianceCents)}.`
      );
    }
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  return {
    claimControl: claim.claimControl,
    sumLinesCents,
    varianceCents,
    errorCount,
    warningCount,
    pass: errorCount === 0,
    issues
  };
}

export function validate837DText(rawText) {
  const parsed = parse837D(rawText);
  const claims = [];
  const cleanClaims = [];
  const rejectedClaims = [];
  let totalBilledCents = 0n;
  let totalServiceLines = 0;

  for (const claim of parsed.claims) {
    const audit = validateDentalClaim(claim);
    const enriched = { ...claim, audit, pageCount: Math.max(1, Math.ceil(Math.max(1, claim.services.length) / 10)) };
    claims.push(enriched);
    if (!parsed.envelopeFatal && audit.pass) cleanClaims.push(enriched);
    else rejectedClaims.push(enriched);
    if (claim.billedCents !== null) totalBilledCents += claim.billedCents;
    totalServiceLines += claim.services.length;
  }

  const allIssues = [
    ...parsed.envelopeIssues.map((i) => ({ ...i, claimControl: 'ENVELOPE' })),
    ...claims.flatMap((c) => c.audit.issues)
  ];
  const errorCount = allIssues.filter((i) => i.severity === 'error').length;
  const warningCount = allIssues.filter((i) => i.severity === 'warning').length;

  return {
    ok: !parsed.envelopeFatal && errorCount === 0 && claims.length > 0,
    envelopeFatal: parsed.envelopeFatal,
    wrongTransaction: Boolean(parsed.wrongTransaction),
    delimiters: parsed.delimiters,
    segments: parsed.segments,
    claims,
    cleanClaims,
    rejectedClaims,
    allIssues,
    totals: {
      claimCount: claims.length,
      cleanCount: cleanClaims.length,
      rejectedCount: rejectedClaims.length,
      serviceLineCount: totalServiceLines,
      totalBilledCents,
      errorCount,
      warningCount
    }
  };
}
