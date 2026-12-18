import { test } from "node:test";
import assert from "node:assert/strict";

import { TAX_2026, FIGURE_SOURCES } from "../js/tax-2026.js";
import {
  incomeTax,
  marginalRate,
  bargainElement,
  amtExemption,
  tentativeMinimumTax,
  isoAmt,
  amtFreeSpread,
  supplementalWithholding,
  rsuWithholdingGap,
  vestedFraction,
  offerByYear,
  compareOffers,
  dilution,
  legalHolidays,
  deadline83b,
  parseDate,
  esppSale,
  esppSplit,
  form3921,
  ficaOnExtraWages,
  exerciseCost,
} from "../js/calc.js";

const close = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);

// --- Data sanity: base amounts printed in Rev. Proc. 2025-32 -----------------

test("bracket tables reproduce the base amounts printed in Rev. Proc. 2025-32", () => {
  // Tax at the top of each bracket, from the "plus" amounts in the IRS tables.
  const single = [[12400, 1240], [50400, 5800], [105700, 17966], [201775, 41024], [256225, 58448], [640600, 192979.25]];
  const mfj = [[24800, 2480], [100800, 11600], [211400, 35932], [403550, 82048], [512450, 116896], [768700, 206583.5]];
  for (const [ti, tax] of single) close(incomeTax(ti, "single"), tax);
  for (const [ti, tax] of mfj) close(incomeTax(ti, "mfj"), tax);
});

test("AMT phase-out figures are consistent with a 50% rate", () => {
  const a = TAX_2026.amt;
  // Rev. Proc. 2025-32: complete phase-out at $680,200 single, $1,280,400 joint.
  assert.equal(a.phaseOutThreshold.single + a.exemption.single / a.phaseOutRate, 680200);
  assert.equal(a.phaseOutThreshold.mfj + a.exemption.mfj / a.phaseOutRate, 1280400);
});

test("every figure source has a URL, a read date and a status", () => {
  for (const [key, f] of Object.entries(FIGURE_SOURCES)) {
    assert.match(f.url, /^https:\/\//, key);
    assert.match(f.read, /^\d{4}-\d{2}-\d{2}$/, key);
    assert.ok(["confirmed", "TODO-VERIFY"].includes(f.status), key);
  }
});

// --- Ordinary tax ---------------------------------------------------------------

test("incomeTax: simple cases", () => {
  assert.equal(incomeTax(0, "single"), 0);
  assert.equal(incomeTax(-500, "single"), 0);
  close(incomeTax(100000, "single"), 5800 + 0.22 * (100000 - 50400));
  close(incomeTax(1000000, "mfj"), 206583.5 + 0.37 * (1000000 - 768700));
  assert.throws(() => incomeTax(1000, "hoh"));
});

test("marginalRate", () => {
  assert.equal(marginalRate(0, "single"), 0.1);
  assert.equal(marginalRate(12400, "single"), 0.12);
  assert.equal(marginalRate(150000, "mfj"), 0.22);
  assert.equal(marginalRate(5e6, "mfj"), 0.37);
});

// --- ISO / AMT ----------------------------------------------------------------

test("bargainElement never goes negative", () => {
  assert.equal(bargainElement(1000, 1, 21), 20000);
  assert.equal(bargainElement(1000, 5, 3), 0);
});

test("amtExemption phases out at 50 cents per dollar", () => {
  assert.equal(amtExemption(400000, "single"), 90100);
  assert.equal(amtExemption(600000, "single"), 90100 - 50000);
  assert.equal(amtExemption(700000, "single"), 0);
  assert.equal(amtExemption(1100000, "mfj"), 140200 - 50000);
});

test("tentativeMinimumTax matches the 28% less $4,890 shortcut above the breakpoint", () => {
  close(tentativeMinimumTax(100000), 26000);
  close(tentativeMinimumTax(309900), 0.28 * 309900 - 4890);
});

test("isoAmt worked example (single, $200k wages, 10,000 ISOs at $1 strike, $21 FMV)", () => {
  const r = isoAmt({ status: "single", ordinaryIncome: 200000, shares: 10000, strike: 1, fmv: 21 });
  assert.equal(r.bargainElement, 200000);
  assert.equal(r.exerciseCost, 10000);
  assert.equal(r.taxableIncome, 183900);
  close(r.regularTax, 36734);
  assert.equal(r.amti, 400000);
  assert.equal(r.exemption, 90100);
  assert.equal(r.taxableExcess, 309900);
  close(r.tentativeMinimumTax, 81882);
  close(r.amt, 45148);
});

test("isoAmt: no exercise usually means no AMT for a W-2 earner", () => {
  const r = isoAmt({ status: "mfj", ordinaryIncome: 250000, shares: 0, strike: 0, fmv: 0 });
  assert.equal(r.amt, 0);
});

test("amtFreeSpread finds the edge where AMT starts", () => {
  const input = { status: "single", ordinaryIncome: 200000 };
  const edge = amtFreeSpread(input);
  assert.ok(edge > 0);
  const at = isoAmt({ ...input, shares: 1, strike: 0, fmv: edge });
  const past = isoAmt({ ...input, shares: 1, strike: 0, fmv: edge + 2 });
  assert.equal(at.amt, 0);
  assert.ok(past.amt > 0);
});

// --- RSU withholding ---------------------------------------------------------------

test("supplementalWithholding: 22% up to $1M, 37% above", () => {
  close(supplementalWithholding(100000), 22000);
  close(supplementalWithholding(1500000), 220000 + 0.37 * 500000);
});

test("rsuWithholdingGap worked example (single, $200k salary, $150k RSUs)", () => {
  const r = rsuWithholdingGap({ status: "single", salary: 200000, bonus: 0, rsuIncome: 150000 });
  // Tax on $333,900 taxable minus tax on $183,900 taxable.
  const expectedExtra = (58448 + 0.35 * (333900 - 256225)) - (17966 + 0.24 * (183900 - 105700));
  close(r.extraTax, expectedExtra);
  close(r.withheld, 33000);
  close(r.gap, expectedExtra - 33000);
  assert.equal(r.marginalRate, 0.35);
  assert.ok(r.gap > 0);
});

test("rsuWithholdingGap can be negative (over-withheld) at low incomes", () => {
  const r = rsuWithholdingGap({ status: "mfj", salary: 60000, rsuIncome: 10000 });
  assert.ok(r.gap < 0);
});

// --- Vesting and offers -------------------------------------------------------------

test("vestedFraction: 4 year, 1 year cliff, monthly", () => {
  const s = { vestYears: 4, cliffMonths: 12, frequencyMonths: 1 };
  assert.equal(vestedFraction(11, s), 0);
  assert.equal(vestedFraction(12, s), 0.25);
  assert.equal(vestedFraction(13, s), 13 / 48);
  assert.equal(vestedFraction(48, s), 1);
  assert.equal(vestedFraction(60, s), 1);
});

test("vestedFraction: quarterly after cliff and no cliff", () => {
  assert.equal(vestedFraction(14, { vestYears: 4, cliffMonths: 12, frequencyMonths: 3 }), 0.25);
  assert.equal(vestedFraction(15, { vestYears: 4, cliffMonths: 12, frequencyMonths: 3 }), 15 / 48);
  assert.equal(vestedFraction(5, { vestYears: 4, cliffMonths: 0, frequencyMonths: 3 }), 3 / 48);
});

test("offerByYear: standard 4 year grant splits evenly", () => {
  const r = offerByYear({ name: "A", salary: 150000, bonus: 15000, signingBonus: 10000, equityValue: 200000 });
  assert.deepEqual(r.rows.map((x) => x.equity), [50000, 50000, 50000, 50000]);
  assert.equal(r.rows[0].total, 150000 + 15000 + 10000 + 50000);
  assert.equal(r.rows[1].total, 150000 + 15000 + 50000);
  assert.equal(r.total, 4 * 215000 + 10000);
});

test("offerByYear: 3 year vest puts nothing in year 4", () => {
  const r = offerByYear({ salary: 0, equityValue: 90000, vestYears: 3, cliffMonths: 12, frequencyMonths: 1 });
  assert.deepEqual(r.rows.map((x) => Math.round(x.equity)), [30000, 30000, 30000, 0]);
});

test("compareOffers picks the highest 4-year total and caps at 3 offers", () => {
  const r = compareOffers([
    { name: "A", salary: 100 },
    { name: "B", salary: 300 },
    { name: "C", salary: 200 },
    { name: "D", salary: 999 },
  ]);
  assert.equal(r.offers.length, 3);
  assert.equal(r.bestName, "B");
});

// --- Dilution -----------------------------------------------------------------

test("dilution through two rounds", () => {
  const r = dilution({
    yourShares: 1000000,
    totalShares: 10000000,
    rounds: [
      { name: "Seed", investorPct: 20, poolPct: 10, postMoney: 10000000 },
      { name: "Series A", investorPct: 20, poolPct: 5 },
    ],
  });
  close(r.steps[1].ownership, 0.1 * 0.7, 1e-12);
  close(r.steps[1].stakeValue, 0.07 * 10000000, 1e-6);
  close(r.finalOwnership, 0.1 * 0.7 * 0.75, 1e-12);
  assert.equal(r.steps[2].stakeValue, null);
});

test("dilution rejects impossible rounds", () => {
  assert.throws(() => dilution({ yourShares: 1, totalShares: 10, rounds: [{ investorPct: 80, poolPct: 20 }] }));
  assert.throws(() => dilution({ yourShares: 11, totalShares: 10, rounds: [] }));
});

// --- 83(b) deadline -------------------------------------------------------------

test("parseDate rejects bad dates", () => {
  assert.throws(() => parseDate("2026-02-30"));
  assert.throws(() => parseDate("03/01/2026"));
});

test("legalHolidays 2026 includes observed days", () => {
  const dates = legalHolidays(2026).map((h) => h.date);
  // July 4, 2026 is a Saturday, so Friday July 3 is observed.
  assert.ok(dates.includes("2026-07-03"));
  // D.C. Emancipation Day, Thursday April 16, 2026.
  assert.ok(dates.includes("2026-04-16"));
  // Thanksgiving: fourth Thursday of November 2026 is Nov 26.
  assert.ok(dates.includes("2026-11-26"));
  // Memorial Day: last Monday of May 2026 is May 25.
  assert.ok(dates.includes("2026-05-25"));
});

test("legalHolidays: Saturday New Year's Day makes Dec 31 a holiday", () => {
  // Jan 1, 2028 is a Saturday.
  assert.ok(legalHolidays(2027).some((h) => h.date === "2027-12-31"));
});

test("deadline83b: plain weekday", () => {
  const r = deadline83b("2026-03-02"); // + 30 days = Wed April 1, 2026
  assert.equal(r.thirtiethDay, "2026-04-01");
  assert.equal(r.deadline, "2026-04-01");
  assert.equal(r.moved, false);
});

test("deadline83b: 30th day on a Saturday moves to Monday", () => {
  const r = deadline83b("2026-01-01"); // + 30 = Sat Jan 31, 2026
  assert.equal(r.thirtiethDay, "2026-01-31");
  assert.equal(r.thirtiethDayName, "Saturday");
  assert.equal(r.deadline, "2026-02-02");
  assert.equal(r.moved, true);
});

test("deadline83b: 30th day on a holiday moves past it", () => {
  // Nov 26, 2026 is Thanksgiving. Transfer Oct 27 + 30 = Nov 26 -> Fri Nov 27.
  const r = deadline83b("2026-10-27");
  assert.equal(r.thirtiethDay, "2026-11-26");
  assert.equal(r.deadline, "2026-11-27");
});

test("deadline83b: observed Friday holiday then weekend", () => {
  // July 3, 2026 (Fri) is observed for Independence Day. June 3 + 30 = July 3.
  const r = deadline83b("2026-06-03");
  assert.equal(r.thirtiethDay, "2026-07-03");
  assert.equal(r.deadline, "2026-07-06");
  assert.equal(r.skipped.length, 3);
});

test("deadline83b: D.C. Emancipation Day counts", () => {
  // March 17, 2026 + 30 = Thu April 16, 2026.
  const r = deadline83b("2026-03-17");
  assert.equal(r.deadline, "2026-04-17");
});

// --- ESPP ---------------------------------------------------------------------

const esppBase = { grantDate: "2025-01-02", purchaseDate: "2025-06-30", grantFmv: 40, purchaseFmv: 60, salePrice: 70, shares: 100, ordinaryRate: 32, capitalGainsRate: 15 };

test("esppSale: lookback price is 85% of the lower of the two prices", () => {
  const r = esppSale({ ...esppBase, saleDate: "2026-03-02" });
  close(r.purchasePrice, 34);
  close(r.discountAtPurchase, 2600);
});

test("esppSale: disqualifying sale makes the whole discount at purchase ordinary income", () => {
  const r = esppSale({ ...esppBase, saleDate: "2026-03-02" });
  assert.equal(r.actual.qualifying, false);
  assert.equal(r.actual.longTerm, false);
  close(r.actual.ordinaryIncome, 2600); // (60 - 34) x 100
  close(r.actual.capitalGain, 1000); // (70 - 60) x 100
  close(r.actual.adjustedBasis, 6000);
  close(r.actual.estimatedTax, 2600 * 0.32 + 1000 * 0.32);
});

test("esppSale: qualifying sale caps ordinary income at the grant-date discount", () => {
  const r = esppSale({ ...esppBase, saleDate: "2027-01-04" });
  assert.equal(r.firstQualifyingDay, "2027-01-03");
  assert.equal(r.actual.qualifying, true);
  close(r.actual.ordinaryIncome, 600); // (40 - 34) x 100
  close(r.actual.capitalGain, 3000);
  close(r.actual.estimatedTax, 600 * 0.32 + 3000 * 0.15);
});

test("esppSale: the day the holding period ends is still disqualifying", () => {
  assert.equal(esppSale({ ...esppBase, saleDate: "2027-01-02" }).actual.qualifying, false);
});

test("esppSplit: a qualifying sale below the purchase price has no ordinary income", () => {
  const r = esppSplit({ qualifying: true, grantFmv: 40, purchaseFmv: 60, purchasePrice: 34, optionPriceAtGrant: 34, salePrice: 30 });
  assert.equal(r.ordinary, 0);
  close(r.capital, -4);
});

test("esppSplit: a qualifying sale with a small gain makes only that gain ordinary", () => {
  const r = esppSplit({ qualifying: true, grantFmv: 40, purchaseFmv: 60, purchasePrice: 34, optionPriceAtGrant: 34, salePrice: 37 });
  close(r.ordinary, 3);
  close(r.capital, 0);
});

test("esppSale: rejects a sale before the purchase", () => {
  assert.throws(() => esppSale({ ...esppBase, saleDate: "2025-06-01" }));
});

// --- Form 3921 ------------------------------------------------------------------

test("form3921: AMT adjustment matches the Form 6251 instructions example", () => {
  // Instructions for Form 6251 (2025), line 2i: 100 shares, $25 FMV, $10 price -> $1,500.
  const r = form3921({ grantDate: "2024-01-10", exerciseDate: "2026-02-01", box3: 10, box4: 25, box5: 100 });
  close(r.amtAdjustment, 1500);
  close(r.regularBasis, 1000);
  close(r.amtBasis, 2500);
  assert.equal(r.firstQualifyingDay, "2027-02-02");
});

// --- Exercise cost --------------------------------------------------------------

test("ficaOnExtraWages: Social Security stops at the 2026 wage base", () => {
  const r = ficaOnExtraWages(100000, 180000);
  close(r.socialSecurity, 4500 * 0.062);
  close(r.medicare, 1450);
  close(r.additionalMedicare, 80000 * 0.009);
});

test("ficaOnExtraWages: nothing extra above the wage base, no Additional Medicare below $200k", () => {
  assert.equal(ficaOnExtraWages(10000, 190000).socialSecurity, 0);
  assert.equal(ficaOnExtraWages(10000, 50000).additionalMedicare, 0);
});

test("exerciseCost: NSO spread is withheld at 22% plus FICA", () => {
  const r = exerciseCost({ type: "nso", status: "single", salary: 180000, shares: 10000, strike: 2, fmv: 12 });
  close(r.spread, 100000);
  close(r.withheld.federal, 22000);
  close(r.cashAtExercise, 20000 + 22000 + 279 + 1450 + 720);
  // Taxable 163,900 -> 263,900 single.
  close(r.extraIncomeTax, 29200.25);
  close(r.dueAtFiling, 7200.25);
});

test("exerciseCost: ISO has no withholding and uses the AMT estimate", () => {
  const r = exerciseCost({ type: "iso", status: "single", salary: 180000, shares: 10000, strike: 2, fmv: 12 });
  close(r.cashAtExercise, 20000);
  close(r.amt, isoAmt({ status: "single", ordinaryIncome: 180000, shares: 10000, strike: 2, fmv: 12 }).amt);
  close(r.amt, 17440);
});
