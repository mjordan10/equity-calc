import { compareOffers } from "../calc.js";
import { money, esc, readNumber, readValue, wire, t } from "../ui.js";

function readOffer(i) {
  return {
    name: readValue(`o${i}-name`).trim() || t("Offer {n}", { n: i }),
    salary: readNumber(`o${i}-salary`),
    bonus: readNumber(`o${i}-bonus`),
    signingBonus: readNumber(`o${i}-signing`),
    equityValue: readNumber(`o${i}-equity`),
    vestYears: readNumber(`o${i}-years`) || 4,
    cliffMonths: readNumber(`o${i}-cliff`),
    frequencyMonths: Number(readValue(`o${i}-freq`)),
  };
}

const isEmpty = (o) => !o.salary && !o.bonus && !o.signingBonus && !o.equityValue;

wire("calc-form", () => {
  const offers = [1, 2, 3].map(readOffer).filter((o) => !isEmpty(o));
  const out = document.getElementById("results");
  if (offers.length === 0) {
    out.innerHTML = `<p>${t("Enter at least one offer.")}</p>`;
    return;
  }
  const r = compareOffers(offers);
  const head = r.offers.map((o) => `<th scope="col">${esc(o.name)}</th>`).join("");
  const body = [1, 2, 3, 4]
    .map((y) => `<tr><th scope="row">${t("Year {n}", { n: y })}</th>${r.offers.map((o) => `<td>${money(o.rows[y - 1].total)}</td>`).join("")}</tr>`)
    .join("");
  const foot = `<tr><th scope="row">${t("4-year total")}</th>${r.offers.map((o) => `<td>${money(o.total)}</td>`).join("")}</tr>`;
  const details = r.offers
    .map(
      (o) => `
      <details>
        <summary>${t("{name}: year by year", { name: esc(o.name) })}</summary>
        <div class="table-wrap"><table>
          <thead><tr><th scope="col">${t("Year")}</th><th scope="col">${t("Salary")}</th><th scope="col">${t("Bonus")}</th><th scope="col">${t("Signing")}</th><th scope="col">${t("Equity vested")}</th><th scope="col">${t("Total")}</th></tr></thead>
          <tbody>${o.rows
            .map((x) => `<tr><th scope="row">${x.year}</th><td>${money(x.salary)}</td><td>${money(x.bonus)}</td><td>${money(x.signingBonus)}</td><td>${money(x.equity)}</td><td>${money(x.total)}</td></tr>`)
            .join("")}</tbody>
        </table></div>
      </details>`
    )
    .join("");
  out.innerHTML = `
    <h2>${t("Total pay by year, before tax")}</h2>
    <div class="table-wrap"><table>
      <caption>${t("Salary, bonus, signing bonus and vested equity")}</caption>
      <thead><tr><th scope="col">${t("Year")}</th>${head}</tr></thead>
      <tbody>${body}</tbody>
      <tfoot>${foot}</tfoot>
    </table></div>
    ${r.offers.length > 1 ? `<p>${t("Highest 4-year total: {name}.", { name: `<strong>${esc(r.bestName)}</strong>` })}</p>` : ""}
    ${details}`;
});
