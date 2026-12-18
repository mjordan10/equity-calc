// All tax and legal figures used by the calculators live in this one file.
// Every figure carries the source URL and the date it was read.
// Status "confirmed" means the figure was read on an official page (IRS,
// U.S. Code, or the D.C. Code). Status "TODO-VERIFY" means it is a best value
// that still needs to be checked against an official page.
// Draft: figures pending review by a CPA.

const RP_2025_32 = "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf";
const I6251_2026_DRAFT = "https://www.irs.gov/pub/irs-dft/i6251--dft.pdf";
const PUB_15_2026 = "https://www.irs.gov/publications/p15";
const FORM_15620 = "https://www.irs.gov/pub/irs-pdf/f15620.pdf";
const USC_26_7503 = "https://www.law.cornell.edu/uscode/text/26/7503";
const CFR_301_7503_1 = "https://www.law.cornell.edu/cfr/text/26/301.7503-1";
const DC_CODE_28_2701 = "https://code.dccouncil.gov/us/dc/council/code/sections/28-2701";
const USC_5_6103 = "https://law.cornell.edu/uscode/text/5/6103";
const SSA_CBB = "https://www.ssa.gov/oact/COLA/cbb.html";
const IRS_ADMT_FAQ = "https://www.irs.gov/ADMTfaqs";
const IRS_ESPP_FAQ = "https://www.irs.gov/help-resources/tools-faqs/faqs-for-individuals/frequently-asked-tax-questions-answers/capital-gains-losses-and-sale-of-home/stocks-options-splits-traders/stocks-options-splits-traders-5";
const I3921 = "https://www.irs.gov/instructions/i3921";
const I6251_2025 = "https://www.irs.gov/instructions/i6251";
const CFR_1_422_1 = "https://www.law.cornell.edu/cfr/text/26/1.422-1";
const IRS_TOPIC_427 = "https://www.irs.gov/taxtopics/tc427";

const READ_ON = "2026-12-13";
const READ_ON_DEC18 = "2026-12-18";

export const TAX_2026 = {
  taxYear: 2026,

  // Ordinary income tax brackets for tax year 2026.
  // Source: Rev. Proc. 2025-32, section 4.01, Tables 1 and 3.
  // URL: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf (read 2026-12-13). Status: confirmed.
  // Each entry: [upper limit of bracket, rate]. The last bracket has no upper limit.
  brackets: {
    single: [
      [12400, 0.10],
      [50400, 0.12],
      [105700, 0.22],
      [201775, 0.24],
      [256225, 0.32],
      [640600, 0.35],
      [Infinity, 0.37],
    ],
    mfj: [
      [24800, 0.10],
      [100800, 0.12],
      [211400, 0.22],
      [403550, 0.24],
      [512450, 0.32],
      [768700, 0.35],
      [Infinity, 0.37],
    ],
  },

  // Standard deduction for tax year 2026.
  // Source: Rev. Proc. 2025-32, section 4.14(1).
  // URL: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf (read 2026-12-13). Status: confirmed.
  standardDeduction: {
    single: 16100,
    mfj: 32200,
  },

  amt: {
    // AMT exemption amounts for tax year 2026.
    // Source: Rev. Proc. 2025-32, section 4.10 (IRC 55(d)(1)).
    // URL: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf (read 2026-12-13). Status: confirmed.
    exemption: { single: 90100, mfj: 140200 },

    // AMTI level where the exemption starts to phase out, tax year 2026.
    // Source: Rev. Proc. 2025-32, section 4.10 (IRC 55(d)(2)).
    // URL: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf (read 2026-12-13). Status: confirmed.
    phaseOutThreshold: { single: 500000, mfj: 1000000 },

    // Exemption phase-out rate: 50 cents of exemption lost per dollar of AMTI
    // above the threshold, for tax years beginning after 2025 (P.L. 119-21, sec. 70107).
    // Source: 2026 Instructions for Form 6251 (DRAFT), exemption worksheet line 5
    // "Multiply line 4 by 50% (0.50)".
    // URL: https://www.irs.gov/pub/irs-dft/i6251--dft.pdf (read 2026-12-13).
    // Cross-check: Rev. Proc. 2025-32 section 4.10 gives complete phase-out at
    // $680,200 single and $1,280,400 joint, which equals threshold + 2 x exemption,
    // which only works at a 50% rate. Status: confirmed (draft form; recheck the final form).
    phaseOutRate: 0.5,

    // Taxable excess above which the 28% AMT rate applies (26% below it), tax year 2026.
    // Same amount for single and married filing jointly ("all other taxpayers").
    // Source: Rev. Proc. 2025-32, section 4.10 (IRC 55(b)(1)).
    // URL: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf (read 2026-12-13). Status: confirmed.
    rateBreakpoint: 244500,

    // AMT rates. Source: Rev. Proc. 2025-32 section 4.10 (28%) and 2026 Form 6251
    // instructions draft (26% below the breakpoint, 28% above it, less $4,890).
    // URL: https://www.irs.gov/pub/irs-dft/i6251--dft.pdf (read 2026-12-13). Status: confirmed.
    lowRate: 0.26,
    highRate: 0.28,
  },

  supplemental: {
    // Optional flat rate for supplemental wages (bonuses, RSU vests) up to $1 million
    // in a calendar year, and the mandatory rate on the excess over $1 million.
    // Source: Publication 15 (2026), What's New: "The withholding rate on supplemental
    // wages remains 22%" (37% if supplemental wages paid to an employee during the
    // calendar year exceed $1 million).
    // URL: https://www.irs.gov/publications/p15 (read 2026-12-13). Status: confirmed.
    flatRate: 0.22,
    // Source: same as above. Status: confirmed.
    overMillionRate: 0.37,
    // Source: same as above. Status: confirmed.
    millionThreshold: 1000000,
  },

  election83b: {
    // An 83(b) election must be filed no later than 30 days after the date the
    // property was transferred.
    // Source: IRS Form 15620 (Rev. 4-2025), instructions.
    // URL: https://www.irs.gov/pub/irs-pdf/f15620.pdf (read 2026-12-13). Status: confirmed.
    daysAfterTransfer: 30,
    // When the last day falls on a Saturday, Sunday or legal holiday, the act is
    // timely if performed on the next day that is not a Saturday, Sunday or legal
    // holiday. "Legal holiday" means a legal holiday in the District of Columbia
    // (plus statewide holidays where a document is filed at an IRS office outside D.C.).
    // Source: 26 U.S.C. 7503 and 26 CFR 301.7503-1(b).
    // URLs: https://www.law.cornell.edu/uscode/text/26/7503 and
    // https://www.law.cornell.edu/cfr/text/26/301.7503-1 (read 2026-12-13). Status: confirmed.
    weekendHolidayRollForward: true,
  },

  fica: {
    // Employee Social Security (OASDI) tax rate and the 2026 wage base, and the
    // employee Medicare (HI) rate.
    // Source: SSA, Contribution and benefit base, 2026 row ($184,500), and the
    // employee rates 6.2% OASDI and 1.45% HI on the same page.
    // URL: https://www.ssa.gov/oact/COLA/cbb.html (read 2026-12-18). Status: confirmed.
    socialSecurityRate: 0.062,
    socialSecurityWageBase: 184500,
    medicareRate: 0.0145,
    // Additional Medicare Tax: 0.9%. Employers must withhold it on wages paid
    // over $200,000 in a calendar year, whatever the filing status.
    // Source: IRS, Questions and answers for the Additional Medicare Tax.
    // URL: https://www.irs.gov/ADMTfaqs (read 2026-12-18). Status: confirmed.
    additionalMedicareRate: 0.009,
    additionalMedicareWithholdingThreshold: 200000,
  },

  espp: {
    // Section 423 ESPP holding period: no sale until after the later of 2 years
    // from the grant (offering) date and 1 year from the purchase (transfer) date.
    // In a qualifying sale, ordinary income is the lesser of (1) FMV at grant
    // minus the option price and (2) FMV at sale minus the purchase price.
    // In a disqualifying sale, ordinary income is FMV at purchase minus the
    // purchase price; the rest is capital gain or loss.
    // Source: IRS FAQ "Stocks (options, splits, traders) 5" (ESPP).
    // URL: see IRS_ESPP_FAQ (read 2026-12-18). Status: confirmed.
    yearsFromGrant: 2,
    yearsFromPurchase: 1,
  },

  iso: {
    // ISO holding period: later of 2 years from grant and 1 year from transfer.
    // Employment: employed from grant until 3 months before exercise.
    // Source: 26 CFR 1.422-1(a)(1)(i). URL: https://www.law.cornell.edu/cfr/text/26/1.422-1
    // (read 2026-12-18). Status: confirmed.
    yearsFromGrant: 2,
    yearsFromExercise: 1,
    monthsAfterLeaving: 3,
  },
};

// Legal holidays in the District of Columbia used for the 83(b) deadline.
// Source: D.C. Code 28-2701 (holidays designated), which 26 CFR 301.7503-1(b)
// points to. URL: https://code.dccouncil.gov/us/dc/council/code/sections/28-2701
// (read 2026-12-13). Status: confirmed. The federal list in 5 U.S.C. 6103(a)
// (https://law.cornell.edu/uscode/text/5/6103, read 2026-12-13) matches, except
// that it does not include D.C. Emancipation Day.
// Rules from D.C. Code 28-2701: a holiday on a Sunday makes the next day (Monday)
// a holiday; a holiday on a Saturday makes the day before (Friday) a holiday,
// except Inauguration Day.
// Types: "fixed" (month, day), "nth" (month, weekday 0=Sun, n), "last" (month, weekday).
export const LEGAL_HOLIDAYS = [
  { name: "New Year's Day", type: "fixed", month: 1, day: 1 },
  { name: "Dr. Martin Luther King, Jr.'s Birthday", type: "nth", month: 1, weekday: 1, n: 3 },
  { name: "Washington's Birthday", type: "nth", month: 2, weekday: 1, n: 3 },
  { name: "District of Columbia Emancipation Day", type: "fixed", month: 4, day: 16 },
  { name: "Memorial Day", type: "last", month: 5, weekday: 1 },
  { name: "Juneteenth National Independence Day", type: "fixed", month: 6, day: 19 },
  { name: "Independence Day", type: "fixed", month: 7, day: 4 },
  { name: "Labor Day", type: "nth", month: 9, weekday: 1, n: 1 },
  { name: "Columbus Day / Indigenous Peoples' Day", type: "nth", month: 10, weekday: 1, n: 2 },
  { name: "Veterans Day", type: "fixed", month: 11, day: 11 },
  { name: "Thanksgiving Day", type: "nth", month: 11, weekday: 4, n: 4 },
  { name: "Christmas Day", type: "fixed", month: 12, day: 25 },
];

// Inauguration Day: D.C. Code 28-2701 makes "the day of the inauguration of the
// President, in every fourth year" a holiday. This site assumes January 20 of each
// year after a presidential election year (2029, 2033, ...), moved to Monday if it
// falls on a Sunday, and not moved back if it falls on a Saturday.
// TODO-VERIFY: the January 20 date comes from the 20th Amendment, which was not
// read for this draft. Not relevant until January 2029.
export const INAUGURATION_DAY = { month: 1, day: 20, firstYear: 2029, everyYears: 4, status: "TODO-VERIFY" };

// Human-readable list of figures for the page footnotes.
export const FIGURE_SOURCES = {
  brackets: { label: "2026 ordinary income tax brackets (single, married filing jointly)", url: RP_2025_32, read: READ_ON, status: "confirmed" },
  standardDeduction: { label: "2026 standard deduction: $16,100 single, $32,200 married filing jointly", url: RP_2025_32, read: READ_ON, status: "confirmed" },
  amtExemption: { label: "2026 AMT exemption: $90,100 single, $140,200 married filing jointly", url: RP_2025_32, read: READ_ON, status: "confirmed" },
  amtPhaseOut: { label: "2026 AMT exemption phase-out starts at $500,000 single, $1,000,000 married filing jointly", url: RP_2025_32, read: READ_ON, status: "confirmed" },
  amtPhaseOutRate: { label: "AMT exemption phase-out rate: 50% (from the draft 2026 Form 6251 instructions)", url: I6251_2026_DRAFT, read: READ_ON, status: "confirmed" },
  amtBreakpoint: { label: "2026 AMT 26%/28% breakpoint: $244,500 of taxable excess", url: RP_2025_32, read: READ_ON, status: "confirmed" },
  supplemental: { label: "Supplemental wage withholding: 22% flat rate, 37% above $1 million", url: PUB_15_2026, read: READ_ON, status: "confirmed" },
  election83b: { label: "83(b) election: file no later than 30 days after the transfer", url: FORM_15620, read: READ_ON, status: "confirmed" },
  weekendRule: { label: "Deadline on a Saturday, Sunday or legal holiday moves to the next business day (26 U.S.C. 7503)", url: USC_26_7503, read: READ_ON, status: "confirmed" },
  legalHolidayDefinition: { label: "Legal holiday means a D.C. legal holiday (26 CFR 301.7503-1(b))", url: CFR_301_7503_1, read: READ_ON, status: "confirmed" },
  dcHolidays: { label: "D.C. legal holidays and Saturday/Sunday observance rules (D.C. Code 28-2701)", url: DC_CODE_28_2701, read: READ_ON, status: "confirmed" },
  federalHolidays: { label: "Federal legal public holidays (5 U.S.C. 6103)", url: USC_5_6103, read: READ_ON, status: "confirmed" },
  socialSecurity: { label: "Social Security: 6.2% employee rate on wages up to the 2026 wage base of $184,500; Medicare: 1.45%", url: SSA_CBB, read: READ_ON_DEC18, status: "confirmed" },
  additionalMedicare: { label: "Additional Medicare Tax: 0.9%, withheld by the employer on wages over $200,000 in a year", url: IRS_ADMT_FAQ, read: READ_ON_DEC18, status: "confirmed" },
  esppRules: { label: "ESPP holding period and how a qualifying or disqualifying sale is taxed", url: IRS_ESPP_FAQ, read: READ_ON_DEC18, status: "confirmed" },
  form3921Boxes: { label: "Form 3921 boxes 1 to 6 (Instructions for Forms 3921 and 3922, Rev. 04/2025)", url: I3921, read: READ_ON_DEC18, status: "confirmed" },
  form6251Line2i: { label: "AMT adjustment for ISOs goes on Form 6251, line 2i (2025 instructions)", url: I6251_2025, read: READ_ON_DEC18, status: "confirmed" },
  isoRules: { label: "ISO holding period (2 years from grant, 1 year from exercise) and 3-month employment rule (26 CFR 1.422-1)", url: CFR_1_422_1, read: READ_ON_DEC18, status: "confirmed" },
  nsoExercise: { label: "Nonstatutory options: the spread at exercise is income; ISOs: no regular income at exercise, AMT may apply (IRS Topic 427)", url: IRS_TOPIC_427, read: READ_ON_DEC18, status: "confirmed" },
  inaugurationDay: { label: "Inauguration Day assumed to be January 20 every fourth year starting 2029", url: DC_CODE_28_2701, read: READ_ON, status: "TODO-VERIFY" },
};
