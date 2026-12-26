// 100% Pure-Code Vector ADA J430-Compatible Dental Claim Review PDF Generator (US Letter 612x792pt).
// Fixed 10 service lines per page with automatic continuation ("Page X of N"), zero scanned bitmaps.

import { formatUsd, formatIsoDate } from './cents.mjs';
import { getCdtDescription, maskMemberId } from './dental-spec.mjs';
import {
  lineCmd, rectCmd, txtCmd, rightTxtCmd, clipText, wrapTextLines, assemblePdf
} from './pdf-j430-primitives.mjs';

const L = 28;
const R = 584;
const W = R - L;
const MID = 306;
export const LINES_PER_PAGE = 10;

function formatAddr(p) {
  if (!p) return '-';
  const cityLine = [p.city, p.state, p.zip].filter(Boolean).join(' ');
  return [p.address1, cityLine].filter(Boolean).join(', ') || '-';
}

function drawHeaderAndFooter(c, claim, pageNum, totalPages, maskIds) {
  c.push('0.91 0.96 0.96 rg', rectCmd(L, 24, W, 52, true), '0.07 0.25 0.29 RG 0.9 w', rectCmd(L, 24, W, 52, false));
  c.push('0.6 w', lineCmd(436, 24, 436, 76));
  c.push('0.05 0.20 0.24 rg');
  c.push(txtCmd('F2', 11, L + 8, 39, 'ADA J430-Compatible Dental Claim Summary / Pre-Flight Review Copy'));
  c.push(txtCmd('F1', 7.2, L + 8, 52, 'NOT an Official ADA Form - NOT affiliated with ADA - NOT a HIPAA Clearinghouse Submission'));
  c.push(txtCmd('F1', 7.0, L + 8, 65, 'Dental837 Local (dental837.deepfundai.com) | X12 837D 005010X224A2 | Browser RAM Only'));

  const statusTxt = claim.audit?.pass ? 'AUDIT: CLEAN' : `AUDIT: ${claim.audit?.errorCount || 0} ERR`;
  c.push(txtCmd('F2', 9.2, 444, 41, clipText(statusTxt, 18)));
  c.push(txtCmd('F3', 7.4, 444, 54, clipText(`CLM: ${claim.claimControl || '-'}`, 22)));
  c.push(txtCmd('F2', 8.0, 444, 67, `Page ${pageNum} of ${totalPages}`));

  // Bottom compliance footer
  c.push('0.15 0.22 0.28 RG 0.15 0.22 0.28 rg 0.6 w', lineCmd(L, 738, R, 738));
  c.push(txtCmd('F2', 7.2, L, 750, 'ADA J430-Compatible Pre-Flight Review Copy - NOT an Official ADA Form - NOT a Clearinghouse Submission'));
  c.push(txtCmd('F1', 6.8, L, 762, 'NOT affiliated with or endorsed by the American Dental Association (ADA). Zero PHI uploaded - rendered 100% in local browser RAM.'));
  const idMode = maskIds ? 'Masked Member ID' : 'Full Member ID';
  c.push(txtCmd('F1', 6.8, L, 773, `Subscriber ID mode: ${idMode} | Claim ${clipText(claim.claimControl, 24)} | Page ${pageNum} of ${totalPages}`));
}

function drawTopBlocks(c, claim, maskIds) {
  // Section 1: Header & Payer / Transaction Type (y 82..150)
  c.push('0.08 0.29 0.33 rg', rectCmd(L, 82, W, 15, true), '1 1 1 rg');
  c.push(txtCmd('F2', 8.0, L + 6, 92, 'HEADER, PAYER / PLAN INFORMATION & TRANSACTION METADATA'));
  c.push('0 0 0 rg 0.55 w', rectCmd(L, 97, W, 52, false), lineCmd(MID, 97, MID, 149));

  const payerNameLines = wrapTextLines(`${claim.payer?.lastOrOrg || '-'} (ID: ${claim.payer?.id || '-'})`, 44, 2);
  c.push(txtCmd('F1', 6.6, L + 5, 106, 'Payer / Dental Benefit Plan'));
  payerNameLines.forEach((ln, i) => c.push(txtCmd('F3', 7.2, L + 5, 116 + i * 9, ln)));
  c.push(txtCmd('F1', 6.6, L + 5, 136, 'Payer Address'));
  c.push(txtCmd('F3', 7.0, L + 5, 145, clipText(formatAddr(claim.payer), 46)));

  const txType = claim.predetermination ? 'Request for Predetermination / Preauthorization' : 'Statement of Actual Services (Original 837D)';
  c.push(txtCmd('F1', 6.6, MID + 5, 106, 'Transaction Type'));
  c.push(txtCmd('F3', 7.2, MID + 5, 116, clipText(txType, 45)));
  c.push(txtCmd('F1', 6.6, MID + 5, 128, 'Claim Control # / POS / Freq / Prior Auth'));
  const metaLine = `${claim.claimControl || '-'} | POS ${claim.posCode || '11'} | Freq ${claim.frequencyCode || '1'}${claim.priorAuthNumber ? ` | PA ${claim.priorAuthNumber}` : ''}`;
  c.push(txtCmd('F3', 7.1, MID + 5, 139, clipText(metaLine, 56)));

  // Section 2: Policyholder / Subscriber & Patient Info (y 155..241)
  c.push('0.08 0.29 0.33 rg', rectCmd(L, 155, W, 15, true), '1 1 1 rg');
  c.push(txtCmd('F2', 8.0, L + 6, 165, 'POLICYHOLDER / SUBSCRIBER (LEFT)  |  PATIENT INFORMATION (RIGHT)'));
  c.push('0 0 0 rg 0.55 w', rectCmd(L, 170, W, 68, false), lineCmd(MID, 170, MID, 238));

  const subName = `${claim.subscriber?.lastOrOrg || '-'}, ${claim.subscriber?.first || ''}`.replace(/,\s*$/, '');
  const subNameLines = wrapTextLines(subName, 44, 2);
  c.push(txtCmd('F1', 6.6, L + 5, 179, 'Policyholder / Subscriber Name'));
  subNameLines.forEach((ln, i) => c.push(txtCmd('F3', 7.2, L + 5, 189 + i * 9, ln)));
  c.push(txtCmd('F1', 6.6, L + 5, 209, 'Member ID / DOB / Group #'));
  const subMeta = `${maskMemberId(claim.subscriber?.id, maskIds)} | DOB ${formatIsoDate(claim.subscriber?.dob)} | Grp ${claim.subscriberMeta?.groupNumber || '-'}`;
  c.push(txtCmd('F3', 7.0, L + 5, 219, clipText(subMeta, 56)));
  c.push(txtCmd('F3', 6.8, L + 5, 232, clipText(formatAddr(claim.subscriber), 56)));

  const patNameLines = wrapTextLines(claim.patientName || subName, 44, 2);
  c.push(txtCmd('F1', 6.6, MID + 5, 179, 'Patient Name'));
  patNameLines.forEach((ln, i) => c.push(txtCmd('F3', 7.2, MID + 5, 189 + i * 9, ln)));
  c.push(txtCmd('F1', 6.6, MID + 5, 209, 'DOB / Gender / Relationship'));
  const patMeta = `DOB ${formatIsoDate(claim.patient?.dob)} | Sex ${claim.patient?.gender || 'U'} | Rel ${claim.patientRelCode || '18'}`;
  c.push(txtCmd('F3', 7.0, MID + 5, 219, clipText(patMeta, 56)));
  c.push(txtCmd('F3', 6.8, MID + 5, 232, clipText(formatAddr(claim.patient), 56)));
}

function drawServiceTable(c, pageLines, startIndex, totalLineCount) {
  const topY = 244;
  c.push('0.08 0.29 0.33 rg', rectCmd(L, topY, W, 15, true), '1 1 1 rg');
  c.push(txtCmd('F2', 8.0, L + 6, topY + 10, `RECORD OF SERVICES PROVIDED (Lines ${startIndex + 1}-${startIndex + pageLines.length} of ${totalLineCount} | 10 Lines/Page)`));

  const tblY = topY + 15;
  const headH = 18;
  const rowH = 21;
  const tblH = headH + LINES_PER_PAGE * rowH;
  const cols = [L, 46, 102, 130, 154, 188, 232, 274, 298, 492, R];
  const headers = ['#', 'Date', 'Area', 'Sys', 'Tooth', 'Surf', 'CDT', 'Qty', 'Procedure Description', 'Fee (USD)'];

  c.push('0.93 0.96 0.97 rg', rectCmd(L, tblY, W, headH, true), '0 0 0 rg 0.55 w', rectCmd(L, tblY, W, tblH, false));
  c.push(lineCmd(L, tblY + headH, R, tblY + headH));
  for (let i = 1; i < cols.length - 1; i += 1) c.push(lineCmd(cols[i], tblY, cols[i], tblY + tblH));
  headers.forEach((h, i) => c.push(txtCmd('F2', 7.0, cols[i] + 3, tblY + 12, h)));

  for (let r = 0; r < LINES_PER_PAGE; r += 1) {
    const ry = tblY + headH + r * rowH;
    if (r > 0) c.push(lineCmd(L, ry, R, ry));
    const line = pageLines[r];
    if (!line) continue;
    const too = line.teeth?.[0] || {};
    const feeTxt = line.feeCents !== null && line.feeCents !== undefined ? formatUsd(line.feeCents) : clipText(line.feeRaw || '-', 14);
    const desc = line.description || getCdtDescription(line.cdtCode);
    const rowVals = [
      clipText(String(line.lineNumber || startIndex + r + 1), 3),
      clipText(formatIsoDate(line.serviceDate), 10),
      clipText((line.oralCavityCodes || []).join(':') || '-', 4),
      clipText(too.system || '-', 2),
      clipText(too.toothNumber || '-', 5),
      clipText((too.surfaces || []).join('') || '-', 5),
      clipText(line.cdtCode || '-', 5),
      clipText(String(line.qty || line.qtyRaw || 1), 3),
      clipText(desc, 44)
    ];
    rowVals.forEach((v, ci) => c.push(txtCmd('F3', 6.9, cols[ci] + 3, ry + 13, v)));
    c.push(rightTxtCmd('F3', 7.1, R - 4, ry + 13, clipText(feeTxt, 15)));
  }
}

function drawBottomBlocks(c, claim, isLastPage) {
  // Missing Teeth (DN2), Orthodontics (DN1) & Total Fee box (y 493..553)
  const y1 = 493;
  c.push('0 0 0 rg 0.55 w', rectCmd(L, y1, W, 56, false), lineCmd(386, y1, 386, y1 + 56));
  const missingTxt = (claim.missingTeeth || []).length
    ? claim.missingTeeth.map((m) => `${m.tooth}(${m.status})`).join(', ')
    : 'None reported';
  const orthoTxt = claim.ortho?.monthsTotal
    ? `Total Months: ${claim.ortho.monthsTotal} | Remaining: ${claim.ortho.monthsRemaining || '-'}`
    : 'No orthodontic treatment reported';
  c.push(txtCmd('F2', 7.0, L + 5, y1 + 11, 'MISSING TEETH (DN2)'));
  c.push(txtCmd('F3', 7.0, L + 5, y1 + 22, clipText(missingTxt, 56)));
  c.push(txtCmd('F2', 7.0, L + 5, y1 + 36, 'ORTHODONTICS (DN1)'));
  c.push(txtCmd('F3', 7.0, L + 5, y1 + 47, clipText(orthoTxt, 56)));

  c.push('0.91 0.96 0.96 rg', rectCmd(386, y1, R - 386, 56, true), '0 0 0 rg 0.55 w', rectCmd(386, y1, R - 386, 56, false));
  c.push(txtCmd('F2', 7.6, 394, y1 + 14, isLastPage ? 'TOTAL CLAIM FEE (CLM02)' : 'TOTAL CLAIM FEE (ALL PAGES)'));
  const totalTxt = claim.billedCents !== null ? formatUsd(claim.billedCents) : clipText(claim.billedRaw || 'INVALID', 16);
  c.push(rightTxtCmd('F4', 11.0, R - 8, y1 + 35, clipText(totalTxt, 16)));
  const sumTxt = claim.audit?.sumLinesCents !== undefined ? `Sum(SV302): ${formatUsd(claim.audit.sumLinesCents)}` : '';
  c.push(rightTxtCmd('F3', 6.8, R - 8, y1 + 49, clipText(sumTxt, 28)));

  // Remarks (NTE) (y 555..613)
  const y2 = 555;
  c.push('0 0 0 rg 0.55 w', rectCmd(L, y2, W, 56, false));
  c.push(txtCmd('F2', 7.0, L + 5, y2 + 11, 'REMARKS (LOOP 2300 NTE)'));
  const remarkStr = (claim.notes || []).join(' | ') || 'None';
  const remarkLines = wrapTextLines(remarkStr, 90, 3);
  remarkLines.forEach((ln, i) => c.push(txtCmd('F3', 7.0, L + 5, y2 + 23 + i * 11, ln)));

  // Billing Dentist & Treating Dentist (y 617..726)
  const y3 = 617;
  c.push('0.08 0.29 0.33 rg', rectCmd(L, y3, W, 15, true), '1 1 1 rg');
  c.push(txtCmd('F2', 8.0, L + 6, y3 + 10, 'BILLING DENTIST / ENTITY (2010AA)  |  TREATING / RENDERING DENTIST (2310B)'));
  c.push('0 0 0 rg 0.55 w', rectCmd(L, y3 + 15, W, 92, false), lineCmd(MID, y3 + 15, MID, y3 + 107));

  const bp = claim.billingProvider || {};
  const bpNameLines = wrapTextLines(bp.lastOrOrg || '-', 44, 2);
  c.push(txtCmd('F1', 6.6, L + 5, y3 + 25, 'Billing Dentist / Practice Name'));
  bpNameLines.forEach((ln, i) => c.push(txtCmd('F3', 7.2, L + 5, y3 + 35 + i * 9, ln)));
  const bpAddrLines = wrapTextLines(formatAddr(bp), 44, 2);
  c.push(txtCmd('F1', 6.6, L + 5, y3 + 56, 'Address'));
  bpAddrLines.forEach((ln, i) => c.push(txtCmd('F3', 7.0, L + 5, y3 + 66 + i * 9, ln)));
  c.push(txtCmd('F2', 7.2, L + 5, y3 + 90, clipText(`NPI: ${bp.npi || '-'}   TIN (${bp.taxIdType || 'EIN'}): ${bp.taxId || '-'}`, 44)));
  if (bp.phone) c.push(txtCmd('F3', 6.8, L + 5, y3 + 101, clipText(`Tel: ${bp.phone}`, 44)));

  const rp = claim.renderingProvider || {};
  const rpName = rp.lastOrOrg ? `${rp.lastOrOrg}${rp.first ? `, ${rp.first}` : ''}` : `${bp.lastOrOrg || '-'} (Same as Billing)`;
  const rpNameLines = wrapTextLines(rpName, 44, 2);
  c.push(txtCmd('F1', 6.6, MID + 5, y3 + 25, 'Treating / Rendering Dentist'));
  rpNameLines.forEach((ln, i) => c.push(txtCmd('F3', 7.2, MID + 5, y3 + 35 + i * 9, ln)));
  c.push(txtCmd('F2', 7.2, MID + 5, y3 + 66, clipText(`Treating NPI: ${rp.npi || bp.npi || '-'}`, 44)));
  c.push(txtCmd('F1', 6.8, MID + 5, y3 + 82, `Signature on File: ${claim.providerSignature || '-'}  |  Assignment of Benefits: ${claim.benefitsAssignment || '-'}`));
  c.push(txtCmd('F1', 6.8, MID + 5, y3 + 95, 'For pre-flight dental billing review only; not for paper mail-in.'));
}

export function buildJ430Pdf(claims, { maskIds = true } = {}) {
  const list = Array.isArray(claims) ? claims : [];
  if (list.length === 0) {
    throw new Error('Cannot render ADA J430-Compatible PDF with zero claims.');
  }

  const pageSpecs = [];
  for (const claim of list) {
    const lines = claim.services || [];
    const totalClaimPages = Math.max(1, Math.ceil(Math.max(1, lines.length) / LINES_PER_PAGE));
    for (let p = 0; p < totalClaimPages; p += 1) {
      pageSpecs.push({
        claim,
        pageLines: lines.slice(p * LINES_PER_PAGE, (p + 1) * LINES_PER_PAGE),
        startIndex: p * LINES_PER_PAGE,
        isLastPage: p === totalClaimPages - 1
      });
    }
  }

  const totalPages = pageSpecs.length;
  const streams = pageSpecs.map((spec, idx) => {
    const c = ['0 0 0 RG 0 0 0 rg 0.6 w'];
    drawHeaderAndFooter(c, spec.claim, idx + 1, totalPages, maskIds);
    drawTopBlocks(c, spec.claim, maskIds);
    drawServiceTable(c, spec.pageLines, spec.startIndex, spec.claim.services.length);
    drawBottomBlocks(c, spec.claim, spec.isLastPage);
    return c.join('\n');
  });

  return assemblePdf(streams);
}
