// Three 100% synthetic zero-PHI X12 837D (005010X224A2) samples for immediate testing & stress verification.
// Valid 80840-Luhn test NPIs used: 1234567893, 1987654328, 1555555550 (invalid test NPI: 1234567890).

function wrapTx(bodySegments, ctrl = '000000101', gsCtrl = '101', stCtrl = '0001') {
  const isa = `ISA*00*          *00*          *ZZ*HARBORDENTAL   *ZZ*DELTADENTALUS  *261226*0830*^*00501*${ctrl}*0*P*:`;
  const gs = `GS*HC*HARBORDENTAL*DELTADENTALUS*20261226*0830*${gsCtrl}*X*005010X224A2`;
  const st = `ST*837*${stCtrl}*005010X224A2`;
  const bht = `BHT*0019*00*D837-${ctrl}*20261226*0830*CH`;
  const txSegs = [st, bht, ...bodySegments];
  const se = `SE*${txSegs.length + 1}*${stCtrl}`;
  const ge = `GE*1*${gsCtrl}`;
  const iea = `IEA*1*${ctrl}`;
  return `${[isa, gs, ...txSegs, se, ge, iea].join('~\n')}~\n`;
}

export const SAMPLE_CLEAN_837D = wrapTx([
  'NM1*41*2*HARBOR FAMILY DENTAL LLC*****46*HARBORDENTAL',
  'NM1*40*2*DELTA DENTAL SYNTHETIC PLAN*****46*DELTADENTALUS',
  'HL*1**20*1',
  'NM1*85*2*HARBOR FAMILY DENTAL LLC*****XX*1234567893',
  'N3*410 MARINA BLVD SUITE 200',
  'N4*SEATTLE*WA*98109',
  'REF*EI*912345678',
  'PER*IC*BILLING DESK*TE*2065550199',
  'HL*2*1*22*0',
  'SBR*P*18*GRP-88412*CASCADE TECH PLAN*****CI',
  'NM1*IL*1*CARTER*ELENA*M***MI*MEM884120099',
  'N3*742 EVERGREEN TER',
  'N4*SEATTLE*WA*98103',
  'DMG*D8*19880415*F',
  'NM1*PR*2*DELTA DENTAL SYNTHETIC PLAN*****PI*DDWA01',
  'N3*PO BOX 75983',
  'N4*SEATTLE*WA*98175',
  'CLM*DCLM-2026-001*1745.00***11:B:1*Y*A*Y*Y',
  'REF*G1*PA-994120',
  'DN1*24*12',
  'DN2*1*M',
  'DN2*16*M',
  'NTE*ADD*Synthetic multi-tooth restorative and ceramic crown pre-flight sample.',
  'NM1*82*1*NGUYEN*LINDA****XX*1987654328',
  'LX*1',
  'SV3*AD:D0120*85.00**00**1',
  'DTP*472*D8*20261215',
  'LX*2',
  'SV3*AD:D2332*245.00****1',
  'TOO*JP*8*M:I:F',
  'DTP*472*D8*20261215',
  'LX*3',
  'SV3*AD:D2393*315.00****1',
  'TOO*JP*14*M:O:D',
  'DTP*472*D8*20261215',
  'LX*4',
  'SV3*AD:D2740*1100.00****1',
  'TOO*JP*19',
  'DTP*472*D8*20261215',
  'HL*3*1*22*1',
  'SBR*P**GRP-88412*CASCADE TECH PLAN*****CI',
  'NM1*IL*1*CARTER*ELENA*M***MI*MEM884120099',
  'NM1*PR*2*DELTA DENTAL SYNTHETIC PLAN*****PI*DDWA01',
  'HL*4*3*23*0',
  'PAT*19',
  'NM1*QC*1*CARTER*LEO*',
  'DMG*D8*20180910*M',
  'CLM*DCLM-2026-002*290.00***11:B:1*Y*A*Y*Y',
  'NTE*ADD*Primary tooth pediatric composite restoration sample.',
  'NM1*82*1*NGUYEN*LINDA****XX*1987654328',
  'LX*1',
  'SV3*AD:D1120*95.00**00**1',
  'DTP*472*D8*20261215',
  'LX*2',
  'SV3*AD:D2391*195.00****1',
  'TOO*JP*A*O',
  'DTP*472*D8*20261215'
], '000000101', '101', '0001');

export const SAMPLE_MIXED_DEFECTS_837D = wrapTx([
  'NM1*41*2*HARBOR FAMILY DENTAL LLC*****46*HARBORDENTAL',
  'NM1*40*2*METLIFE DENTAL SYNTHETIC*****46*METDENTAL',
  'HL*1**20*1',
  'NM1*85*2*HARBOR FAMILY DENTAL LLC*****XX*1234567893',
  'N3*410 MARINA BLVD SUITE 200',
  'N4*SEATTLE*WA*98109',
  'REF*EI*912345678',
  'HL*2*1*22*0',
  'SBR*P*18*GRP-5501*PACIFIC PLAN*****CI',
  'NM1*IL*1*BROOKS*HANNAH****MI*ML55010011',
  'DMG*D8*19910620*F',
  'NM1*PR*2*METLIFE DENTAL SYNTHETIC*****PI*MET001',
  'CLM*CLEAN-PASS-01*330.00***11:B:1*Y*A*Y*Y',
  'NM1*82*1*PATEL*RAJ****XX*1555555550',
  'LX*1',
  'SV3*AD:D0150*110.00**00**1',
  'DTP*472*D8*20261218',
  'LX*2',
  'SV3*AD:D2392*220.00****1',
  'TOO*JP*18*M:O',
  'DTP*472*D8*20261218',
  'HL*3**20*1',
  'NM1*85*2*BROKEN NPI CLINIC LLC*****XX*1234567890',
  'REF*EI*912345678',
  'HL*4*3*22*0',
  'SBR*P*18*GRP-5501*PACIFIC PLAN*****CI',
  'NM1*IL*1*REYES*MARCUS****MI*ML55010022',
  'DMG*D8*19840312*M',
  'NM1*PR*2*METLIFE DENTAL SYNTHETIC*****PI*MET001',
  'CLM*REJECT-FAIL-02*999.00***11:B:1*Y*A*Y*Y',
  'NM1*82*1*INVALID*DENTIST****XX*1234567890',
  'LX*1',
  'SV3*AD:D2331*210.00****1',
  'TOO*JP*8*M:O',
  'DTP*472*D8*20261218',
  'LX*2',
  'SV3*AD:D2392*250.00****1',
  'TOO*JP*14*M:I',
  'DTP*472*D8*20261218',
  'LX*3',
  'SV3*AD:D2740*950.00**99**1',
  'TOO*JP*33',
  'DTP*472*D8*20261218',
  'LX*4',
  'SV3*AD:D2392*240.00****1',
  'DTP*472*D8*20261218'
], '000000202', '202', '0002');

function buildStressSample() {
  const segs = [
    'NM1*41*2*PACIFIC NORTHWEST PROSTHODONTICS AND ORAL SURGERY ASSOCIATES PLLC*****46*PNWDENTAL',
    'NM1*40*2*AETNA DENTAL SYNTHETIC BENEFIT ADMINISTRATORS CORPORATION*****46*AETNADENT',
    'HL*1**20*1',
    'NM1*85*2*PACIFIC NORTHWEST PROSTHODONTICS AND ORAL SURGERY ASSOCIATES PLLC*****XX*1234567893',
    'N3*14500 INTERNATIONAL BOULEVARD SOUTH MEDICAL TOWER B SUITE 1420',
    'N4*SEATTLE*WA*98168',
    'REF*EI*987654321',
    'PER*IC*BILLING*TE*2065550144',
    'HL*2*1*22*0',
    'SBR*P*18*GRP-STRESS-99*MULTI-PAGE STRESS TEST PLAN*****CI',
    'NM1*IL*1*MONTGOMERY-HENDERSON*ALEXANDRIA*ELIZABETH***MI*STRESS9988776655',
    'N3*88200 LONGVIEW HIGHLAND CREST PARKWAY APARTMENT BUILDING WEST 405',
    'N4*BELLEVUE*WA*98004',
    'DMG*D8*19791103*F',
    'NM1*PR*2*AETNA DENTAL SYNTHETIC BENEFIT ADMINISTRATORS CORPORATION*****PI*AET999',
    'N3*PO BOX 14094 LEXINGTON PROCESSING CENTER',
    'N4*LEXINGTON*KY*40512'
  ];

  // Claim 1: 15 lines spanning 2 J430 pages + single-line $99,999.99 + long remarks
  const fifteenFees = [
    ['D0150', '125.00', '00', '', ''],
    ['D0210', '165.00', '00', '', ''],
    ['D1110', '115.00', '00', '', ''],
    ['D2330', '210.00', '', '6', 'M'],
    ['D2331', '245.00', '', '7', 'M:I'],
    ['D2332', '285.00', '', '8', 'M:I:F'],
    ['D2335', '340.00', '', '9', 'M:I:D:F'],
    ['D2391', '220.00', '', '12', 'O'],
    ['D2392', '265.00', '', '13', 'M:O'],
    ['D2393', '310.00', '', '14', 'M:O:D'],
    ['D2394', '365.00', '', '15', 'M:O:D:B'],
    ['D2740', '1250.00', '', '18', ''],
    ['D2750', '1320.00', '', '19', ''],
    ['D7140', '285.00', '', '32', ''],
    ['D8080', '99999.99', '00', '', '']
  ];
  const claim1Total = '105499.99';
  segs.push(`CLM*STRESS-15LN-001*${claim1Total}***11:B:1*Y*A*Y*Y`);
  segs.push('DN1*36*24');
  segs.push('DN2*1*M', 'DN2*16*M', 'DN2*17*M', 'DN2*32*M');
  segs.push('NTE*ADD*Long remarks stress test: full-mouth reconstruction spanning 15 CDT lines across 2 ADA J430 continuation sheets with extended names, addresses, and $99,999.99 maximum single-line fee verification.');
  segs.push('NM1*82*1*VANDERBILT-SCHMIDT*CHRISTOPHER****XX*1987654328');
  fifteenFees.forEach(([cdt, fee, cav, tooth, surf], i) => {
    segs.push(`LX*${i + 1}`);
    segs.push(`SV3*AD:${cdt}*${fee}**${cav}**1`);
    if (tooth) segs.push(surf ? `TOO*JP*${tooth}*${surf}` : `TOO*JP*${tooth}`);
    segs.push('DTP*472*D8*20261220');
  });

  // Claim 2: Extreme $99,999,999.99 claim total formatting & BigInt exact-cent verification
  segs.push('CLM*STRESS-MAX-99M*99999999.99***11:B:1*Y*A*Y*Y');
  segs.push('NTE*ADD*Extreme $99,999,999.99 BigInt exact-cent total claim formatting verification.');
  segs.push('NM1*82*1*NGUYEN*LINDA****XX*1987654328');
  segs.push('LX*1', 'SV3*AD:D8080*50000000.00**00**1', 'DTP*472*D8*20261220');
  segs.push('LX*2', 'SV3*AD:D2740*49999999.99****1', 'TOO*JP*19', 'DTP*472*D8*20261220');

  return wrapTx(segs, '000000303', '303', '0003');
}

export const SAMPLE_STRESS_837D = buildStressSample();

export const SAMPLES = Object.freeze({
  clean: {
    id: 'clean',
    label: 'Clean Multi-Tooth (2 Claims)',
    description: '2 compliant 005010X224A2 dental claims (anterior/posterior/crown/primary teeth, DN1/DN2, valid 80840-Luhn NPIs).',
    edi: SAMPLE_CLEAN_837D
  },
  mixed: {
    id: 'mixed',
    label: 'Mixed Defects (1 Clean / 1 Rejected)',
    description: '1 clean claim + 1 defective claim (anterior O, posterior I, tooth 33, cavity 99, missing TOO, bad NPI, CLM02 mismatch).',
    edi: SAMPLE_MIXED_DEFECTS_837D
  },
  stress: {
    id: 'stress',
    label: '15-Line Pagination + $99,999,999.99 Stress',
    description: '15-line 2-page claim with long names/remarks & $99,999.99 line + $99,999,999.99 BigInt total claim.',
    edi: SAMPLE_STRESS_837D
  }
});
