// Home page quick ISO estimate. Same math as the full ISO AMT page.
import { isoAmt, amtFreeSpread } from "../calc.js";
import { money, readNumber, readValue, wire, t } from "../ui.js";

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
  document.getElementById("results").innerHTML = `
    <p class="result-label">${t("Estimated 2026 federal AMT")}</p>
    <p class="result-number">${money(r.amt)}</p>
    <dl class="result-rows">
      <dt>${t("Cash to exercise")}</dt><dd>${money(r.exerciseCost)}</dd>
      <dt>${t("Spread you could exercise before AMT")}</dt><dd>${money(room)}</dd>
    </dl>
    <p class="result-foot">${t('<a href="iso-amt.html">See the full breakdown</a>. Federal only, pending review by a CPA. Not tax advice.')}</p>`;
});
