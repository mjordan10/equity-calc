// Pure calculation functions. No DOM access here, so they run in Node tests
// and in the browser. All tax figures come from tax-2026.js.

import { TAX_2026, LEGAL_HOLIDAYS, INAUGURATION_DAY } from "./tax-2026.js";

const STATUSES = ["single", "mfj"];

function checkStatus(status) {
  if (!STATUSES.includes(status)) {
    throw new Error(`Unknown filing status "${status}". Use "single" or "mfj".`);
  }
}

function nonNegative(n) {
  const x = Number(n);
  return Number.isFinite(x) && x > 0 ? x : 0;
}

// ---------------------------------------------------------------------------
// Ordinary income tax
// ---------------------------------------------------------------------------

/** Federal income tax on taxable income (after deductions), 2026 brackets. */
export function incomeTax(taxableIncome, status, tables = TAX_2026) {
  checkStatus(status);
  const income = nonNegative(taxableIncome);
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of tables.brackets[status]) {
    if (income <= lower) break;
    tax += (Math.min(income, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

/** Marginal ordinary rate that applies to the next dollar of taxable income. */
export function marginalRate(taxableIncome, status, tables = TAX_2026) {
  checkStatus(status);
  const income = nonNegative(taxableIncome);
  for (const [upper, rate] of tables.brackets[status]) {
    if (income < upper) return rate;
  }
  return tables.brackets[status].at(-1)[1];
}

/** Taxable income after the standard deduction. */
export function taxableAfterStandardDeduction(grossIncome, status, tables = TAX_2026) {
  checkStatus(status);
  return Math.max(0, nonNegative(grossIncome) - tables.standardDeduction[status]);
}

// ---------------------------------------------------------------------------
// 1. ISO exercise AMT estimator
// ---------------------------------------------------------------------------

/** Bargain element (spread) of an ISO exercise: shares x (FMV - strike), never below 0. */
export function bargainElement(shares, strike, fmv) {
  return nonNegative(shares) * Math.max(0, Number(fmv) - Number(strike) || 0);
}

/** AMT exemption after the phase-out. */
export function amtExemption(amti, status, tables = TAX_2026) {
  checkStatus(status);
  const a = tables.amt;
  const reduction = Math.max(0, nonNegative(amti) - a.phaseOutThreshold[status]) * a.phaseOutRate;
  return Math.max(0, a.exemption[status] - reduction);
}

/** Tentative minimum tax on the taxable excess (26% up to the breakpoint, 28% above). */
export function tentativeMinimumTax(taxableExcess, tables = TAX_2026) {
  const a = tables.amt;
  const x = nonNegative(taxableExcess);
  const low = Math.min(x, a.rateBreakpoint);
  const high = Math.max(0, x - a.rateBreakpoint);
  return low * a.lowRate + high * a.highRate;
}

/**
 * Simplified 2026 federal AMT estimate for an ISO exercise held past year end.
 * Assumes: all income is ordinary (wages etc.), standard deduction for regular tax,
 * no other AMT adjustments, no credits, no capital gains.
 */
export function isoAmt({ status, ordinaryIncome, shares, strike, fmv }, tables = TAX_2026) {
  checkStatus(status);
  const income = nonNegative(ordinaryIncome);
  const spread = bargainElement(shares, strike, fmv);
  const taxableIncome = taxableAfterStandardDeduction(income, status, tables);
  const regularTax = incomeTax(taxableIncome, status, tables);
  // AMTI: regular taxable income, add back the standard deduction (not allowed
  // for AMT), plus the ISO bargain element. That equals income + spread.
  const amti = income + spread;
  const exemption = amtExemption(amti, status, tables);
  const taxableExcess = Math.max(0, amti - exemption);
  const tmt = tentativeMinimumTax(taxableExcess, tables);
  const amt = Math.max(0, tmt - regularTax);
  return {
    bargainElement: spread,
    exerciseCost: nonNegative(shares) * nonNegative(strike),
    taxableIncome,
    regularTax,
    amti,
    exemption,
    taxableExcess,
    tentativeMinimumTax: tmt,
    amt,
    totalFederalTax: regularTax + amt,
  };
}

/**
 * Largest bargain element you could add before any AMT is due, holding other
 * income fixed. Found by bisection to within $1.
 */
export function amtFreeSpread({ status, ordinaryIncome }, tables = TAX_2026) {
  const amtFor = (spread) => isoAmt({ status, ordinaryIncome, shares: 1, strike: 0, fmv: spread }, tables).amt;
  if (amtFor(0) > 0) return 0;
  let lo = 0;
  let hi = 1;
  while (amtFor(hi) <= 0 && hi < 1e10) hi *= 2;
  while (hi - lo > 1) {
    const mid = (lo + hi) / 2;
    if (amtFor(mid) > 0) hi = mid;
    else lo = mid;
  }
  return Math.floor(lo);
}

// ---------------------------------------------------------------------------
// 2. RSU withholding gap
// ---------------------------------------------------------------------------

/** Federal income tax withheld on supplemental wages with the flat-rate method. */
export function supplementalWithholding(supplementalWages, tables = TAX_2026) {
  const s = tables.supplemental;
  const w = nonNegative(supplementalWages);
  const under = Math.min(w, s.millionThreshold);
  const over = Math.max(0, w - s.millionThreshold);
  return under * s.flatRate + over * s.overMillionRate;
}

/**
 * Compare flat-rate withholding on RSU vests (and cash bonuses) with the extra
 * federal income tax those wages actually cause. Assumes withholding on regular
 * salary covers the tax on salary, and the standard deduction.
 */
export function rsuWithholdingGap({ status, salary, bonus = 0, rsuIncome }, tables = TAX_2026) {
  checkStatus(status);
  const base = nonNegative(salary);
  const supplemental = nonNegative(bonus) + nonNegative(rsuIncome);
  const taxableWithout = taxableAfterStandardDeduction(base, status, tables);
  const taxableWith = taxableAfterStandardDeduction(base + supplemental, status, tables);
  const taxWithout = incomeTax(taxableWithout, status, tables);
  const taxWith = incomeTax(taxableWith, status, tables);
  const extraTax = taxWith - taxWithout;
  const withheld = supplementalWithholding(supplemental, tables);
  return {
    supplementalWages: supplemental,
    withheld,
    extraTax,
    gap: extraTax - withheld, // positive: likely owed at filing; negative: likely refund
    effectiveRateOnSupplemental: supplemental > 0 ? extraTax / supplemental : 0,
    marginalRate: marginalRate(taxableWith, status, tables),
    totalTaxableIncome: taxableWith,
    totalTax: taxWith,
  };
}

// ---------------------------------------------------------------------------
// 3. Offer comparison
// ---------------------------------------------------------------------------

/**
 * Fraction of a grant vested after `months`, for a standard schedule:
 * nothing before the cliff, the cliff amount at the cliff, then equal
 * installments every `frequencyMonths` until `vestYears` are done.
 */
export function vestedFraction(months, { vestYears = 4, cliffMonths = 12, frequencyMonths = 1 } = {}) {
  const total = Math.max(1, Math.round(nonNegative(vestYears) * 12));
  const freq = Math.max(1, Math.round(nonNegative(frequencyMonths)) || 1);
  const cliff = Math.min(total, Math.round(nonNegative(cliffMonths)));
  const m = nonNegative(months);
  if (m < cliff) return 0;
  const vestedMonths = Math.min(total, Math.max(cliff, Math.floor(m / freq) * freq));
  return vestedMonths / total;
}

/** Year-by-year compensation for one offer. Equity valued at today's grant value. */
export function offerByYear(offer, years = 4) {
  const salary = nonNegative(offer.salary);
  const bonus = nonNegative(offer.bonus);
  const signing = nonNegative(offer.signingBonus);
  const grant = nonNegative(offer.equityValue);
  const schedule = {
    vestYears: offer.vestYears ?? 4,
    cliffMonths: offer.cliffMonths ?? 12,
    frequencyMonths: offer.frequencyMonths ?? 1,
  };
  const rows = [];
  for (let y = 1; y <= years; y++) {
    const equity = grant * (vestedFraction(12 * y, schedule) - vestedFraction(12 * (y - 1), schedule));
    const cash = salary + bonus + (y === 1 ? signing : 0);
    rows.push({ year: y, salary, bonus, signingBonus: y === 1 ? signing : 0, equity, total: cash + equity });
  }
  const total = rows.reduce((sum, r) => sum + r.total, 0);
  return { name: offer.name || "Offer", rows, total };
}

/** Compare up to 3 offers over 4 years. */
export function compareOffers(offers, years = 4) {
  const list = offers.slice(0, 3).map((o) => offerByYear(o, years));
  let best = null;
  for (const o of list) if (!best || o.total > best.total) best = o;
  return { offers: list, bestName: best ? best.name : null };
}

// ---------------------------------------------------------------------------
// 4. Dilution
// ---------------------------------------------------------------------------

/**
 * Ownership through up to 4 rounds. Each round issues new shares to investors
 * (investorPct of the post-round total) and to the option pool (poolPct of the
 * post-round total). Percentages are given as numbers like 20 for 20%.
 * Optional postMoney (valuation after the round) gives the value of your stake.
 */
export function dilution({ yourShares, totalShares, rounds }) {
  const mine = nonNegative(yourShares);
  let total = nonNegative(totalShares);
  if (total <= 0) throw new Error("Total shares must be more than zero.");
  if (mine > total) throw new Error("Your shares cannot be more than total shares.");
  const steps = [{ name: "Today", totalShares: total, ownership: mine / total, newInvestorShares: 0, newPoolShares: 0, stakeValue: null }];
  for (const [i, r] of rounds.slice(0, 4).entries()) {
    const inv = nonNegative(r.investorPct) / 100;
    const pool = nonNegative(r.poolPct) / 100;
    if (inv + pool >= 1) throw new Error(`Round ${i + 1}: investor % plus pool % must be under 100%.`);
    const post = total / (1 - inv - pool);
    const ownership = mine / post;
    const postMoney = nonNegative(r.postMoney);
    steps.push({
      name: r.name || `Round ${i + 1}`,
      totalShares: post,
      ownership,
      newInvestorShares: post * inv,
      newPoolShares: post * pool,
      stakeValue: postMoney > 0 ? ownership * postMoney : null,
    });
    total = post;
  }
  return { steps, finalOwnership: steps.at(-1).ownership };
}

// ---------------------------------------------------------------------------
// 5. 83(b) deadline
// ---------------------------------------------------------------------------

// Dates are handled as UTC midnight to avoid time zone shifts.
export function parseDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
  if (!m) throw new Error(`Invalid date "${iso}". Use YYYY-MM-DD.`);
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCMonth() !== +m[2] - 1) throw new Error(`Invalid date "${iso}".`);
  return d;
}

export function formatISO(d) {
  return d.toISOString().slice(0, 10);
}

export function addDays(d, n) {
  return new Date(d.getTime() + n * 86400000);
}

function nthWeekday(year, month, weekday, n) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return new Date(Date.UTC(year, month - 1, 1 + offset + 7 * (n - 1)));
}

function lastWeekday(year, month, weekday) {
  const last = new Date(Date.UTC(year, month, 0));
  const offset = (last.getUTCDay() - weekday + 7) % 7;
  return new Date(Date.UTC(year, month - 1, last.getUTCDate() - offset));
}

/**
 * D.C. legal holidays for a year, including observed days:
 * Sunday holiday -> Monday after is also a holiday; Saturday holiday -> Friday
 * before is also a holiday (not for Inauguration Day).
 * Returns [{ date: "YYYY-MM-DD", name, observed }] sorted by date.
 */
export function legalHolidays(year) {
  const out = [];
  const add = (d, name, allowSaturdayShift = true) => {
    out.push({ date: formatISO(d), name, observed: false });
    const dow = d.getUTCDay();
    if (dow === 0) out.push({ date: formatISO(addDays(d, 1)), name: `${name} (observed)`, observed: true });
    if (dow === 6 && allowSaturdayShift) out.push({ date: formatISO(addDays(d, -1)), name: `${name} (observed)`, observed: true });
  };
  for (const h of LEGAL_HOLIDAYS) {
    let d;
    if (h.type === "fixed") d = new Date(Date.UTC(year, h.month - 1, h.day));
    else if (h.type === "nth") d = nthWeekday(year, h.month, h.weekday, h.n);
    else d = lastWeekday(year, h.month, h.weekday);
    add(d, h.name);
  }
  const inaug = INAUGURATION_DAY;
  if (year >= inaug.firstYear && (year - inaug.firstYear) % inaug.everyYears === 0) {
    add(new Date(Date.UTC(year, inaug.month - 1, inaug.day)), "Inauguration Day", false);
  }
  // New Year's Day on a Saturday makes Dec 31 of the prior year a holiday.
  const nextNewYear = new Date(Date.UTC(year + 1, 0, 1));
  if (nextNewYear.getUTCDay() === 6) {
    out.push({ date: `${year}-12-31`, name: "New Year's Day (observed)", observed: true });
  }
  return out
    .filter((h) => h.date.startsWith(String(year)))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function holidayName(d) {
  const iso = formatISO(d);
  const hit = legalHolidays(d.getUTCFullYear()).find((h) => h.date === iso);
  return hit ? hit.name : null;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function dayName(d) {
  return DAY_NAMES[d.getUTCDay()];
}

/**
 * 83(b) filing deadline: 30 days after the transfer date, moved forward past
 * Saturdays, Sundays and D.C. legal holidays (26 U.S.C. 7503).
 */
export function deadline83b(transferDate, tables = TAX_2026) {
  const start = parseDate(transferDate);
  const raw = addDays(start, tables.election83b.daysAfterTransfer);
  let d = raw;
  const skipped = [];
  for (;;) {
    const dow = d.getUTCDay();
    const holiday = holidayName(d);
    if (dow === 0 || dow === 6) skipped.push({ date: formatISO(d), reason: dayName(d) });
    else if (holiday) skipped.push({ date: formatISO(d), reason: holiday });
    else break;
    d = addDays(d, 1);
  }
  return {
    transferDate: formatISO(start),
    thirtiethDay: formatISO(raw),
    thirtiethDayName: dayName(raw),
    deadline: formatISO(d),
    deadlineDayName: dayName(d),
    moved: skipped.length > 0,
    skipped,
  };
}
