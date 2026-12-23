// Home page quick ISO estimate. Same math as the full ISO AMT page.
import { isoAmt, amtFreeSpread } from "../calc.js";
import { money, readNumber, readValue, wire } from "../ui.js";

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
    <p class="result-label">Estimated 2026 federal AMT</p>
    <p class="result-number">${money(r.amt)}</p>
    <dl class="result-rows">
      <dt>Cash to exercise</dt><dd>${money(r.exerciseCost)}</dd>
      <dt>Spread you could exercise before AMT</dt><dd>${money(room)}</dd>
    </dl>
    <p class="result-foot"><a href="iso-amt.html">See the full breakdown</a>. Federal only, pending review by a CPA. Not tax advice.</p>`;
});
