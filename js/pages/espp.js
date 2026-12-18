import { esppSale } from "../calc.js";
import { money, readNumber, readValue, wire, renderFootnote, esc } from "../ui.js";

renderFootnote("sources", ["esppRules"]);

const longDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

wire("calc-form", () => {
  const r = esppSale({
    grantDate: readValue("grant-date"),
    purchaseDate: readValue("purchase-date"),
    saleDate: readValue("sale-date"),
    grantFmv: readNumber("grant-fmv"),
    purchaseFmv: readNumber("purchase-fmv"),
    salePrice: readNumber("sale-price"),
    shares: readNumber("shares"),
    discountPct: readNumber("discount"),
    lookback: readValue("lookback") === "yes",
    ordinaryRate: readNumber("ord-rate"),
    capitalGainsRate: readNumber("cg-rate"),
  });
  const a = r.actual;
  const q = r.ifQualifying;
  const gainLabel = a.longTerm ? "Long-term capital gain (or loss)" : "Short-term capital gain (or loss)";
  const compare = a.qualifying
    ? ""
    : `<h3>If you wait until ${esc(longDate(r.firstQualifyingDay))} and sell at the same price</h3>
    <dl class="summary">
      <dt>Ordinary income</dt><dd>${money(q.ordinaryIncome)}</dd>
      <dt>Long-term capital gain (or loss)</dt><dd>${money(q.capitalGain)}</dd>
      <dt>Estimated tax</dt><dd>${money(q.estimatedTax)}</dd>
      <dt>${r.taxSavedByWaiting >= 0 ? "Estimated tax saved by waiting" : "Estimated extra tax from waiting"}</dt><dd>${money(Math.abs(r.taxSavedByWaiting))}</dd>
    </dl>
    <p>The share price can move while you wait, so this only holds if the price stays the same.</p>`;
  document.getElementById("results").innerHTML = `
    <h2>${a.qualifying ? "Qualifying sale" : "Disqualifying sale"}: estimated tax</h2>
    <p class="big ${a.estimatedTax > 0 ? "owe" : "refund"}">${money(a.estimatedTax)}</p>
    <dl class="summary">
      <dt>Your purchase price per share</dt><dd>$${r.purchasePrice.toFixed(2)}</dd>
      <dt>Paid for these shares</dt><dd>${money(r.cost)}</dd>
      <dt>Sale proceeds</dt><dd>${money(r.proceeds)}</dd>
      <dt>Ordinary income</dt><dd>${money(a.ordinaryIncome)}</dd>
      <dt>${gainLabel}</dt><dd>${money(a.capitalGain)}</dd>
      <dt>Adjusted cost basis to report</dt><dd>${money(a.adjustedBasis)}</dd>
      <dt>First qualifying sale day</dt><dd>${esc(longDate(r.firstQualifyingDay))}</dd>
    </dl>
    ${compare}`;
});
