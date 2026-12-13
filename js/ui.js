// Small DOM helpers shared by the calculator pages.
import { FIGURE_SOURCES } from "./tax-2026.js";

const moneyFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const numFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const money = (n) => moneyFmt.format(Math.round(n));
export const num = (n) => numFmt.format(Math.round(n));
export const pct = (n, digits = 1) => `${(n * 100).toFixed(digits)}%`;

/** Read a number from an input by id. Empty or invalid input counts as 0. */
export function readNumber(id) {
  const el = document.getElementById(id);
  const v = parseFloat(String(el.value).replace(/[$,\s]/g, ""));
  return Number.isFinite(v) ? v : 0;
}

export function readValue(id) {
  return document.getElementById(id).value;
}

/** Escape text for safe insertion into HTML. */
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Run `compute` on submit and whenever an input changes. */
export function wire(formId, compute) {
  const form = document.getElementById(formId);
  const run = () => {
    try {
      compute();
    } catch (err) {
      const out = form.querySelector("[data-results]");
      if (out) out.innerHTML = `<p class="error">${esc(err.message)}</p>`;
    }
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    run();
  });
  form.addEventListener("input", run);
  form.addEventListener("change", run);
  run();
}

/** Fill a footnote list with the figures (by key) this page uses. */
export function renderFootnote(listId, keys) {
  const ul = document.getElementById(listId);
  if (!ul) return;
  ul.innerHTML = keys
    .map((k) => {
      const f = FIGURE_SOURCES[k];
      const tag = f.status === "TODO-VERIFY" ? ' <span class="tag-verify">TODO-VERIFY</span>' : "";
      return `<li>${esc(f.label)}.${tag} Source: <a href="${esc(f.url)}">${esc(f.url)}</a> (read ${esc(f.read)}).</li>`;
    })
    .join("");
}
