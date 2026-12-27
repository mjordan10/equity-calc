import { isoAmt, amtFreeSpread } from "../calc.js";
import { money, num, readNumber, readValue, wire, renderFootnote, t } from "../ui.js";

renderFootnote("sources", ["brackets", "standardDeduction", "amtExemption", "amtPhaseOut", "amtPhaseOutRate", "amtBreakpoint"]);

wire("calc-form", () => {
  const input = {
    status: readValue("status"),
    ordinaryIncome: readNumber("income"),
    shares: readNumber("shares"),
    strike: readNumber("strike"),
    fmv: readNumber("fmv"),
  };
  const r = isoAmt(input);
  const room = amtFreeSpread(input);
  const perShare = Math.max(0, input.fmv - input.strike);
  const roomShares = perShare > 0 ? Math.floor(room / perShare) : null;
  const out = document.getElementById("results");
  out.innerHTML = `
    <h2>${t("Estimated 2026 federal AMT")}</h2>
    <p class="big ${r.amt > 0 ? "owe" : "refund"}">${money(r.amt)}</p>
    <dl class="summary">
      <dt>${t("Bargain element (spread)")}</dt><dd>${money(r.bargainElement)}</dd>
      <dt>${t("Cash to exercise")}</dt><dd>${money(r.exerciseCost)}</dd>
      <dt>${t("Regular taxable income")}</dt><dd>${money(r.taxableIncome)}</dd>
      <dt>${t("Regular federal income tax")}</dt><dd>${money(r.regularTax)}</dd>
      <dt>${t("AMT income")}</dt><dd>${money(r.amti)}</dd>
      <dt>${t("AMT exemption after phase-out")}</dt><dd>${money(r.exemption)}</dd>
      <dt>${t("Taxable excess")}</dt><dd>${money(r.taxableExcess)}</dd>
      <dt>${t("Tentative minimum tax")}</dt><dd>${money(r.tentativeMinimumTax)}</dd>
      <dt>${t("Total federal income tax (regular + AMT)")}</dt><dd>${money(r.totalFederalTax)}</dd>
    </dl>
    <p>${roomShares !== null
      ? t("With this income, you could exercise about {amount} of spread before any AMT is due, or about {shares} shares at this price.", { amount: `<strong>${money(room)}</strong>`, shares: num(roomShares) })
      : t("With this income, you could exercise about {amount} of spread before any AMT is due.", { amount: `<strong>${money(room)}</strong>` })}</p>`;
});
