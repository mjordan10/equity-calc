import { deadline83b, legalHolidays, parseDate, dayName } from "../calc.js";
import { esc, readValue, wire, renderFootnote } from "../ui.js";

renderFootnote("sources", ["election83b", "weekendRule", "legalHolidayDefinition", "dcHolidays", "federalHolidays", "inaugurationDay"]);

const longDate = (iso) => {
  const d = parseDate(iso);
  const text = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }).format(d);
  return `${dayName(d)}, ${text}`;
};

function renderHolidays(years) {
  const rows = years
    .flatMap((y) => legalHolidays(y))
    .map((h) => `<tr><td>${esc(longDate(h.date))}</td><td>${esc(h.name)}</td></tr>`)
    .join("");
  document.getElementById("holidays").innerHTML = `
    <table>
      <caption>Legal holidays for ${years.join(" and ")}</caption>
      <thead><tr><th scope="col">Date</th><th scope="col">Holiday</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

wire("calc-form", () => {
  const value = readValue("transfer");
  const out = document.getElementById("results");
  if (!value) {
    out.innerHTML = "<p>Enter the transfer date.</p>";
    return;
  }
  const r = deadline83b(value);
  const skipped = r.skipped.length
    ? `<p>The 30th day could not be used, so the deadline moved past:</p><ul>${r.skipped
        .map((s) => `<li>${esc(longDate(s.date))}: ${esc(s.reason)}</li>`)
        .join("")}</ul>`
    : "<p>The 30th day is a business day, so no adjustment is needed.</p>";
  out.innerHTML = `
    <h2>Last day to file your 83(b) election</h2>
    <p class="big">${esc(longDate(r.deadline))}</p>
    <dl class="summary">
      <dt>Transfer date</dt><dd>${esc(longDate(r.transferDate))}</dd>
      <dt>30 days after transfer</dt><dd>${esc(longDate(r.thirtiethDay))}</dd>
    </dl>
    ${skipped}
    <p>File well before this date. The deadline cannot be extended.</p>`;
  const years = [...new Set([r.transferDate, r.deadline].map((d) => Number(d.slice(0, 4))))];
  renderHolidays(years);
});
