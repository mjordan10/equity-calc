import { exerciseCost } from "../calc.js";
import { money, readNumber, readValue, wire, renderFootnote, t } from "../ui.js";

renderFootnote("sources", ["nsoExercise", "supplemental", "socialSecurity", "additionalMedicare", "brackets", "standardDeduction", "amtExemption", "isoRules"]);

wire("calc-form", () => {
  const r = exerciseCost({
    type: readValue("type"),
    status: readValue("status"),
    salary: readNumber("salary"),
    shares: readNumber("shares"),
    strike: readNumber("strike"),
    fmv: readNumber("fmv"),
  });
  const w = r.withheld;
  const rows = r.type === "nso"
    ? `<dt>${t("Strike cost")}</dt><dd>${money(r.exerciseCost)}</dd>
      <dt>${t("Spread (taxed as wages)")}</dt><dd>${money(r.spread)}</dd>
      <dt>${t("Federal income tax withheld (flat rate)")}</dt><dd>${money(w.federal)}</dd>
      <dt>${t("Social Security withheld")}</dt><dd>${money(w.socialSecurity)}</dd>
      <dt>${t("Medicare withheld")}</dt><dd>${money(w.medicare + w.additionalMedicare)}</dd>
      <dt>${t("Extra federal income tax the spread causes")}</dt><dd>${money(r.extraIncomeTax)}</dd>
      <dt>${r.dueAtFiling >= 0 ? t("Likely still owed when you file") : t("Likely refund when you file")}</dt><dd>${money(Math.abs(r.dueAtFiling))}</dd>
      <dt>${t("Total cash, now and at filing")}</dt><dd>${money(r.totalCash)}</dd>`
    : `<dt>${t("Strike cost")}</dt><dd>${money(r.exerciseCost)}</dd>
      <dt>${t("Spread (counts for AMT only)")}</dt><dd>${money(r.spread)}</dd>
      <dt>${t("Withheld at exercise")}</dt><dd>${money(0)}</dd>
      <dt>${t("Estimated AMT due when you file")}</dt><dd>${money(r.amt)}</dd>
      <dt>${t("Total cash, now and at filing")}</dt><dd>${money(r.totalCash)}</dd>`;
  document.getElementById("results").innerHTML = `
    <h2>${t("Cash needed at exercise")}</h2>
    <p class="big owe">${money(r.cashAtExercise)}</p>
    <dl class="summary">
      ${rows}
    </dl>`;
});
