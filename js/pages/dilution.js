import { dilution } from "../calc.js";
import { money, num, pct, esc, readNumber, readValue, wire, t } from "../ui.js";

wire("calc-form", () => {
  const rounds = [1, 2, 3, 4]
    .map((i) => ({
      name: readValue(`r${i}-name`).trim() || t("Round {n}", { n: i }),
      investorPct: readNumber(`r${i}-inv`),
      poolPct: readNumber(`r${i}-pool`),
      postMoney: readNumber(`r${i}-post`),
    }))
    .filter((r) => r.investorPct > 0 || r.poolPct > 0);
  const r = dilution({ yourShares: readNumber("mine"), totalShares: readNumber("total"), rounds });
  const rows = r.steps
    .map(
      (s) => `<tr><th scope="row">${esc(t(s.name))}</th><td>${num(s.totalShares)}</td><td>${pct(s.ownership, 3)}</td><td>${s.stakeValue === null ? t("n/a") : money(s.stakeValue)}</td></tr>`
    )
    .join("");
  document.getElementById("results").innerHTML = `
    <h2>${rounds.length === 1 ? t("Your ownership after 1 round") : t("Your ownership after {n} rounds", { n: rounds.length })}</h2>
    <p class="big">${pct(r.finalOwnership, 3)}</p>
    <div class="table-wrap"><table>
      <caption>${t("Ownership by stage")}</caption>
      <thead><tr><th scope="col">${t("Stage")}</th><th scope="col">${t("Total shares")}</th><th scope="col">${t("Your ownership")}</th><th scope="col">${t("Paper value of your stake")}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
});
