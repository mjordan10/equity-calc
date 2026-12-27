// Small DOM helpers shared by the calculator pages.
import { FIGURE_SOURCES } from "./tax-2026.js";

// Translated pages (/de/, /es/ ...) set window.I18N_LANG and window.I18N_STRINGS (written by tools/i18n.mjs).
// t("English text", { name: value }) returns the page language's text, with {name} filled in. English pages get English.
const W = typeof window === "undefined" ? {} : window;
const STRINGS = W.I18N_STRINGS || {};
export const LOCALE = W.I18N_LANG ? `${W.I18N_LANG}-u-nu-latn` : "en-US";
export function t(s, vars) {
  const out = Object.prototype.hasOwnProperty.call(STRINGS, s) ? STRINGS[s] : s;
  return vars ? out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : out;
}

const moneyFmt = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const money2Fmt = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const numFmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

export const money = (n) => moneyFmt.format(Math.round(n));
export const money2 = (n) => money2Fmt.format(n);
export const num = (n) => numFmt.format(Math.round(n));
export const pct = (n, digits = 1) => new Intl.NumberFormat(LOCALE, { style: "percent", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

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
      if (out) out.innerHTML = `<p class="error">${esc(t(err.message))}</p>`;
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
      return `<li>${esc(t(f.label))}.${tag} ${t("Source: {link} (read {date}).", { link: `<a href="${esc(f.url)}">${esc(f.url)}</a>`, date: esc(f.read) })}</li>`;
    })
    .join("");
}
