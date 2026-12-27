import { deadline83b, legalHolidays, parseDate, dayName } from "../calc.js";
import { esc, readValue, wire, renderFootnote, t, LOCALE } from "../ui.js";

renderFootnote("sources", ["election83b", "weekendRule", "legalHolidayDefinition", "dcHolidays", "federalHolidays", "inaugurationDay"]);

// Holiday and weekday names come from calc.js in English. Listed here so tools/i18n.mjs finds them:
// t("Inauguration Day") t("Sunday") t("Monday") t("Tuesday") t("Wednesday") t("Thursday") t("Friday") t("Saturday")
const tName = (n) => (n.endsWith(" (observed)") ? t("{name} (observed)", { name: t(n.slice(0, -11)) }) : t(n));

const longDate = (iso) => {
  const d = parseDate(iso);
  const text = new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }).format(d);
  return LOCALE === "en-US" ? `${dayName(d)}, ${text}` : new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(d);
};

function renderHolidays(years) {
  const rows = years
    .flatMap((y) => legalHolidays(y))
    .map((h) => `<tr><td>${esc(longDate(h.date))}</td>${t("<td>${esc(tName(h.name))}</td>")}</tr>`)
    .join("");
  document.getElementById("holidays").innerHTML = `
    <table>
      <caption>${t("Legal holidays for {years}", { years: years.join(t(" and ")) })}</caption>
      <thead><tr><th scope="col">${t("Date")}</th><th scope="col">${t("Holiday")}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

wire("calc-form", () => {
  const value = readValue("transfer");
  const out = document.getElementById("results");
  if (!value) {
    out.innerHTML = `<p>${t("Enter the transfer date.")}</p>`;
    return;
  }
  const r = deadline83b(value);
  const skipped = r.skipped.length
    ? `<p>${t("The 30th day could not be used, so the deadline moved past:")}</p><ul>${r.skipped
        .map((s) => `<li>${esc(longDate(s.date))}: ${esc(tName(s.reason))}</li>`)
        .join("")}</ul>`
    : `<p>${t("The 30th day is a business day, so no adjustment is needed.")}</p>`;
  out.innerHTML = `
    <h2>${t("Last day to file your 83(b) election")}</h2>
    <p class="big">${esc(longDate(r.deadline))}</p>
    <dl class="summary">
      <dt>${t("Transfer date")}</dt><dd>${esc(longDate(r.transferDate))}</dd>
      <dt>${t("30 days after transfer")}</dt><dd>${esc(longDate(r.thirtiethDay))}</dd>
    </dl>
    ${skipped}
    <p>${t("File well before this date. The deadline cannot be extended.")}</p>`;
  const years = [...new Set([r.transferDate, r.deadline].map((d) => Number(d.slice(0, 4))))];
  renderHolidays(years);
});
