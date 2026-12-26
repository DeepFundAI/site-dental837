// Data constructors and party/address helpers for X12 837D (005010X224A2) parser.

export function emptyParty() {
  return {
    entityCode: '',
    entityType: '',
    lastOrOrg: '',
    first: '',
    middle: '',
    idQualifier: '',
    id: '',
    npi: '',
    taxId: '',
    taxIdType: '',
    address1: '',
    address2: '',
    city: '',
    state: '',
    zip: '',
    dob: '',
    gender: '',
    phone: ''
  };
}

export function cloneParty(p) {
  return { ...emptyParty(), ...(p || {}) };
}

export function formatPartyName(p) {
  if (!p) return '';
  const parts = [p.lastOrOrg, [p.first, p.middle].filter(Boolean).join(' ')].filter(Boolean);
  return parts.join(', ');
}

export function applyNm1(party, f) {
  party.entityCode = (f[1] || '').trim();
  party.entityType = (f[2] || '').trim();
  party.lastOrOrg = (f[3] || '').trim();
  party.first = (f[4] || '').trim();
  party.middle = (f[5] || '').trim();
  party.idQualifier = (f[8] || '').trim();
  party.id = (f[9] || '').trim();
  if (party.idQualifier === 'XX') party.npi = party.id;
}

export function applyAddress(party, tag, f) {
  if (!party) return;
  if (tag === 'N3') {
    party.address1 = (f[1] || '').trim();
    party.address2 = (f[2] || '').trim();
  } else if (tag === 'N4') {
    party.city = (f[1] || '').trim();
    party.state = (f[2] || '').trim();
    party.zip = (f[3] || '').trim();
  } else if (tag === 'DMG') {
    if ((f[1] || '').trim() === 'D8') party.dob = (f[2] || '').trim();
    party.gender = (f[3] || '').trim();
  } else if (tag === 'REF') {
    const q = (f[1] || '').trim();
    const v = (f[2] || '').trim();
    if (q === 'EI' || q === 'SY') {
      party.taxId = v;
      party.taxIdType = q === 'SY' ? 'SSN' : 'EIN';
    }
  } else if (tag === 'PER') {
    for (let i = 3; i < f.length - 1; i += 2) {
      if ((f[i] || '').trim() === 'TE' && f[i + 1]) {
        party.phone = f[i + 1].trim();
        break;
      }
    }
  }
}

export function createEmptyClaim({ billingProvider, subscriber, subscriberMeta, payer, patient, patientRelCode, segIndex, rawClm }) {
  const effectivePatient = patient && patient.lastOrOrg ? cloneParty(patient) : cloneParty(subscriber);
  return {
    segIndex,
    rawClm,
    claimControl: '',
    billedRaw: '',
    billedCents: null,
    posCode: '',
    frequencyCode: '1',
    providerSignature: 'Y',
    acceptAssignment: 'A',
    benefitsAssignment: 'Y',
    releaseOfInfo: 'Y',
    predetermination: false,
    priorAuthNumber: '',
    ortho: null,
    missingTeeth: [],
    notes: [],
    billingProvider: cloneParty(billingProvider),
    subscriber: cloneParty(subscriber),
    subscriberMeta: { ...(subscriberMeta || {}) },
    payer: cloneParty(payer),
    patient: effectivePatient,
    patientRelCode: patient && patient.lastOrOrg ? (patientRelCode || '19') : '18',
    patientName: formatPartyName(effectivePatient),
    renderingProvider: emptyParty(),
    serviceFacility: emptyParty(),
    services: []
  };
}

export function describeWrongTransaction(st01, implRef) {
  const ref = String(implRef || '').trim();
  if (st01 === '835' || ref === '005010X221A1') {
    return 'Detected X12 835 ERA Remittance Advice (005010X221A1), not Dental 837D. Use Clear835 (clear835.deepfundai.com) for 835 remittance files.';
  }
  if (ref === '005010X222A1') {
    return 'Detected X12 837P Professional Claim (005010X222A1), not Dental 837D. Use Claim1500 (claim1500.deepfundai.com) for 837P professional claims.';
  }
  if (ref === '005010X223A2') {
    return 'Detected X12 837I Institutional Claim (005010X223A2), not Dental 837D (005010X224A2). Use UB04Sheet (ub04.deepfundai.com) for 837I institutional claims.';
  }
  return `Expected X12 837D (ST01=837, Impl=005010X224A2) but received ST01="${st01 || 'blank'}", Impl="${ref || 'blank'}".`;
}
