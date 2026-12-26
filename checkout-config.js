// Dental837 Local v1.0.1 Free Preview configuration.
// Strictly locked to "free_preview" with checkoutEnabled: false and zero external network calls.
window.DENTAL837_CHECKOUT_CONFIG = Object.freeze({
  version: '1.0.1',
  launchPhase: 'free_preview',
  productName: 'Dental837 Local',
  tagline: '100% Browser-Local X12 837D (005010X224A2) Dental Claim Scrubber, Splitter, Builder & ADA J430-Compatible Vector PDF Workbench',
  domain: 'https://dental837.deepfundai.com',
  supportEmail: 'support@deepfundai.com',
  checkoutEnabled: false,
  freeTier: {
    name: 'Free Preview Access',
    priceUsd: 0,
    description: 'Full browser-local X12 837D (005010X224A2) pre-flight validation, SV3/TOO tooth-surface checking, Clean/Rejected splitting, Builder, Audit CSV & ADA J430-Compatible vector PDF unlocked while checkout is paused.',
    allowValidate: true,
    allowSplit: true,
    allowBuilder: true,
    allowCsvExport: true,
    allowPdfExport: true
  },
  plannedPricing: {
    soloLifetime: {
      name: 'Solo Practice Lifetime License',
      priceUsd: 29,
      billing: 'one_time_lifetime',
      checkoutUrl: '',
      includes: [
        'Unlimited X12 837D (005010X224A2) dental claim batches in browser RAM (zero PHI upload)',
        'Strict Loop 2400 SV3 + TOO tooth/surface anatomy checks, 80840-Luhn NPI & exact-cent BigInt balancing',
        'Clean vs. Rejected .837D claim splitter with recalculated SE01/GE01/IEA01 & round-trip self-check',
        '100% vector ADA J430-Compatible review PDF with automatic 10-line continuation pagination',
        'One-time purchase — no $99-$350/month clearinghouse or desktop license subscription'
      ]
    },
    firmLifetime: {
      name: 'Dental Billing Firm License',
      priceUsd: 59,
      billing: 'one_time_lifetime',
      checkoutUrl: '',
      includes: [
        'Everything in Solo Practice Lifetime License',
        'Unlimited multi-office Billing NPIs, Treating Dentist NPIs & multi-payer 837D batch runs',
        'Offline workstation workflow with instant Clear RAM memory wipe for shared billing desks'
      ]
    },
    competitorAnchorNote:
      'Planned one-time $29 Solo ($59 Billing Firm) lifetime license vs. $99-$350/month clearinghouse portals and legacy desktop EDI suites.'
  },
  legalDisclaimer:
    '100% browser-local processing enforced via CSP connect-src none. Patient PHI, subscriber IDs, and dental claims stay strictly in browser RAM and never leave your device. NOT affiliated with or endorsed by the American Dental Association (ADA). NOT a HIPAA clearinghouse, covered entity, or Business Associate (no BAA required because zero PHI leaves your browser RAM). Output PDFs are ADA J430-Compatible Dental Claim Summary / Pre-Flight Review Copies rendered purely in code, not official ADA forms.'
});
