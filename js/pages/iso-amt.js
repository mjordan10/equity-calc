import { isoAmt, amtFreeSpread } from "../calc.js";
import { money, num, readNumber, readValue, wire, renderFootnote } from "../ui.js";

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
    <h2>Estimated 2026 federal AMT</h2>
    <p class="big ${r.amt > 0 ? "owe" : "refund"}">${money(r.amt)}</p>
    <dl class="summary">
      <dt>Bargain element (spread)</dt><dd>${money(r.bargainElement)}</dd>
      <dt>Cash to exercise</dt><dd>${money(r.exerciseCost)}</dd>
      <dt>Regular taxable income</dt><dd>${money(r.taxableIncome)}</dd>
      <dt>Regular federal income tax</dt><dd>${money(r.regularTax)}</dd>
      <dt>AMT income</dt><dd>${money(r.amti)}</dd>
      <dt>AMT exemption after phase-out</dt><dd>${money(r.exemption)}</dd>
      <dt>Taxable excess</dt><dd>${money(r.taxableExcess)}</dd>
      <dt>Tentative minimum tax</dt><dd>${money(r.tentativeMinimumTax)}</dd>
      <dt>Total federal income tax (regular + AMT)</dt><dd>${money(r.totalFederalTax)}</dd>
    </dl>
    <p>With this income, you could exercise about <strong>${money(room)}</strong> of spread before any AMT is due${
      roomShares !== null ? `, or about ${num(roomShares)} shares at this price` : ""
    }.</p>`;
});
