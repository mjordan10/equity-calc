import { rsuWithholdingGap } from "../calc.js";
import { money, pct, readNumber, readValue, wire, renderFootnote, t } from "../ui.js";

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
    ? t("Enter RSU or bonus income to see the gap.")
    : owe ? t("Likely owed at filing") : t("Likely over-withheld (refund)");
  document.getElementById("results").innerHTML = `
    <h2>${headline}</h2>
    <p class="big ${owe ? "owe" : "refund"}">${money(Math.abs(r.gap))}</p>
    <dl class="summary">
      <dt>${t("Supplemental wages (RSUs + bonuses)")}</dt><dd>${money(r.supplementalWages)}</dd>
      <dt>${t("Federal income tax withheld at the flat rate")}</dt><dd>${money(r.withheld)}</dd>
      <dt>${t("Extra federal income tax these wages cause")}</dt><dd>${money(r.extraTax)}</dd>
      <dt>${t("Effective rate on these wages")}</dt><dd>${pct(r.effectiveRateOnSupplemental)}</dd>
      <dt>${t("Your top federal bracket")}</dt><dd>${pct(r.marginalRate, 0)}</dd>
      <dt>${t("Total taxable income")}</dt><dd>${money(r.totalTaxableIncome)}</dd>
    </dl>`;
});
