import { rsuWithholdingGap } from "../calc.js";
import { money, pct, readNumber, readValue, wire, renderFootnote } from "../ui.js";

renderFootnote("sources", ["supplemental", "brackets", "standardDeduction"]);

wire("calc-form", () => {
  const r = rsuWithholdingGap({
    status: readValue("status"),
    salary: readNumber("salary"),
    bonus: readNumber("bonus"),
    rsuIncome: readNumber("rsu"),
  });
  const owe = r.gap > 0;
  const headline = r.supplementalWages === 0
    ? "Enter RSU or bonus income to see the gap."
    : owe ? "Likely owed at filing" : "Likely over-withheld (refund)";
  document.getElementById("results").innerHTML = `
    <h2>${headline}</h2>
    <p class="big ${owe ? "owe" : "refund"}">${money(Math.abs(r.gap))}</p>
    <dl class="summary">
      <dt>Supplemental wages (RSUs + bonuses)</dt><dd>${money(r.supplementalWages)}</dd>
      <dt>Federal income tax withheld at the flat rate</dt><dd>${money(r.withheld)}</dd>
      <dt>Extra federal income tax these wages cause</dt><dd>${money(r.extraTax)}</dd>
      <dt>Effective rate on these wages</dt><dd>${pct(r.effectiveRateOnSupplemental)}</dd>
      <dt>Your top federal bracket</dt><dd>${pct(r.marginalRate, 0)}</dd>
      <dt>Total taxable income</dt><dd>${money(r.totalTaxableIncome)}</dd>
    </dl>`;
});
