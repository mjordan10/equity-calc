// Translated versions of the site: /<lang>/<same path> for every language in LANGS.
// Same file in Vesting Math, STEM Gift Lab and AI Stack Review (edit all three together); the site is picked
// by CNAME. No packages needed. Languages match whewbiks.com (plus German).
//
//   node tools/i18n.mjs extract   writes i18n/strings.json: every piece of English text on the pages, by id
//   node tools/i18n.mjs status    how much of each language is translated, page by page
//   node tools/i18n.mjs build     writes /<lang>/ pages, language links, switcher, sitemap and llms.txt entries
//
// English pages at the site root stay the source. Translations live in i18n/<lang>.json as
// {"<id>": {"en": "<English it was made from>", "t": "<translation>"}}. A page is built in a language only when
// every piece of its text has a translation made from the current English, so an edited English page drops out
// of a language (and keeps its English version) until its new text is translated. build also runs at the end of
// tools/build-blog.mjs, so a new English post never breaks anything; it just has no translations yet.
//
// Every page (English too) pushes page_language to the dataLayer with the other page facts, so GA4 events split
// by language; page views split by the /<lang>/ path prefix. The switcher's clicks report as internal_link_click
// with link_location "language_switcher".
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim();
const ORIGIN = 'https://' + HOST;
const I18N = path.join(ROOT, 'i18n');

// Order and codes as on whewbiks.com, then German. path = folder, tag = hreflang/html lang, og = og:locale.
export const LANGS = [
  { path: 'zh', tag: 'zh-Hans', og: 'zh_CN', name: '中文', label: '语言' },
  { path: 'hi', tag: 'hi', og: 'hi_IN', name: 'हिन्दी', label: 'भाषा' },
  { path: 'es', tag: 'es', og: 'es_ES', name: 'Español', label: 'Idioma' },
  { path: 'ar', tag: 'ar', og: 'ar_AR', name: 'العربية', label: 'اللغة', rtl: true },
  { path: 'fr', tag: 'fr', og: 'fr_FR', name: 'Français', label: 'Langue' },
  { path: 'bn', tag: 'bn', og: 'bn_BD', name: 'বাংলা', label: 'ভাষা' },
  { path: 'pt', tag: 'pt', og: 'pt_BR', name: 'Português', label: 'Idioma' },
  { path: 'ru', tag: 'ru', og: 'ru_RU', name: 'Русский', label: 'Язык' },
  { path: 'id', tag: 'id', og: 'id_ID', name: 'Bahasa Indonesia', label: 'Bahasa' },
  { path: 'de', tag: 'de', og: 'de_DE', name: 'Deutsch', label: 'Sprache' },
];
const EN = { path: '', tag: 'en', og: 'en_US', name: 'English', label: 'Language' };

// Pages that are not translated: not real pages, or reached only from English systems (Kit's confirmation link).
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'tests', 'templates', 'tools', 'blog-src', 'i18n', ...LANGS.map(l => l.path)]);
const SKIP_FILES = new Set(['404.html', 'confirmed.html']);
// Blog pages list the newest posts, so each new English post changes them: they are built when most of their text
// is translated (the new entries stay in English and link to the English post), so a new post never takes the
// blog out of a language. Every other page needs all of its text translated.
const PARTIAL_OK = f => f === 'blog/index.html' ? 0.6 : f.startsWith('blog/') ? 0.85 : 0; // share of pieces needed

// ---------- a small HTML parser that keeps every character's position ----------
const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const INLINE = new Set('a abbr b bdi bdo br cite code data dfn em i img input kbd label mark q s samp small span strong sub sup time u var wbr'.split(' '));
const NO_TEXT = new Set(['script', 'style', 'svg', 'math', 'code', 'pre', 'template', 'iframe', 'head']);
const ATTRS = new Set(['alt', 'title', 'aria-label', 'placeholder']);
const META_TEXT = new Set(['description', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt']);

function parseAttrs(src, offset) {
  const out = [];
  const re = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(src))) {
    const name = m[1].toLowerCase();
    let value = null, vs = -1, ve = -1;
    const v = m[2] ?? m[3] ?? m[4];
    if (v !== undefined) {
      const rel = m[0].lastIndexOf(v === '' ? (m[2] !== undefined ? '""' : "''") : v);
      vs = offset + m.index + rel + (v === '' ? 1 : 0); ve = vs + v.length; value = v;
    }
    out.push({ name, value, vs, ve });
  }
  return out;
}

export function parse(html) {
  const root = { type: 'el', name: '#root', children: [], attrs: [], start: 0, innerStart: 0, innerEnd: html.length, end: html.length, parent: null };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<![^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>/g;
  let last = 0, m;
  const cur = () => stack[stack.length - 1];
  const text = (s, e) => { if (e > s) cur().children.push({ type: 'text', start: s, end: e, parent: cur() }); };
  while ((m = re.exec(html))) {
    text(last, m.index);
    last = re.lastIndex;
    if (m[0].startsWith('<!')) { cur().children.push({ type: 'comment', start: m.index, end: last, parent: cur() }); continue; }
    if (m[1]) { // closing tag
      const name = m[1].toLowerCase();
      const at = stack.map(n => n.name).lastIndexOf(name);
      if (at > 0) while (stack.length > at) { const n = stack.pop(); n.innerEnd = m.index; n.end = n.name === name ? last : m.index; }
      continue;
    }
    const name = m[2].toLowerCase();
    const attrStart = m.index + 1 + m[2].length;
    const el = { type: 'el', name, children: [], attrs: parseAttrs(m[3] || '', attrStart), start: m.index, innerStart: last, tagEnd: last, parent: cur() };
    cur().children.push(el);
    if (VOID.has(name) || m[4]) { el.innerEnd = last; el.end = last; continue; }
    if (RAW.has(name)) {
      const close = html.toLowerCase().indexOf('</' + name, last);
      const ce = close < 0 ? html.length : html.indexOf('>', close) + 1;
      el.innerEnd = close < 0 ? html.length : close; el.end = ce;
      if (el.innerEnd > last) el.children.push({ type: 'text', start: last, end: el.innerEnd, parent: el });
      re.lastIndex = last = ce;
      continue;
    }
    stack.push(el);
  }
  text(last, html.length);
  while (stack.length > 1) { const n = stack.pop(); n.innerEnd = html.length; n.end = html.length; }
  return root;
}

const attr = (el, n) => el.attrs && el.attrs.find(a => a.name === n);
const attrVal = (el, n) => { const a = attr(el, n); return a ? a.value : null; };
const decode = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&[a-z]+;|&#\d+;/g, ' ');
const hasLetters = s => /\p{L}/u.test(decode(s.replace(/<[^>]*>/g, ' ')));
const norm = s => s.replace(/\s+/g, ' ').trim();
export const idFor = s => crypto.createHash('sha1').update(norm(s)).digest('hex').slice(0, 12);

function skipEl(el) {
  if (NO_TEXT.has(el.name)) return true;
  if (attrVal(el, 'translate') === 'no') return true;
  if (/(^|\s)notranslate(\s|$)/.test(attrVal(el, 'class') || '')) return true;
  return false;
}
function inlineOnly(el) {
  return el.children.every(c => c.type !== 'el' || (INLINE.has(c.name) && !skipEl(c) && inlineOnly(c)));
}
// Pieces of English to translate on one page, each as a range of the file.
function units(html, tree) {
  const out = [];
  const add = (kind, s, e) => {
    const raw = html.slice(s, e);
    if (!hasLetters(raw)) return;
    const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    out.push({ kind, s: s + lead.length, e: e - trail.length, src: norm(raw) });
  };
  const attrsOf = el => {
    for (const a of el.attrs) {
      if (a.value === null || !a.value.trim()) continue;
      if (ATTRS.has(a.name)) add('attr', a.vs, a.ve);
      if (el.name === 'input' && a.name === 'value' && /^(submit|button)$/i.test(attrVal(el, 'type') || '')) add('attr', a.vs, a.ve);
    }
    if (el.name === 'meta' && META_TEXT.has(attrVal(el, 'name') || attrVal(el, 'property') || '')) { const c = attr(el, 'content'); if (c && c.value) add('attr', c.vs, c.ve); }
  };
  const attrsDeep = el => { attrsOf(el); for (const c of el.children) if (c.type === 'el') attrsDeep(c); };
  (function walk(el) {
    for (const c of el.children) {
      if (c.type === 'text') { if (el.name !== '#root') add('html', c.start, c.end); continue; }
      if (c.type !== 'el') continue;
      if (c.name === 'title') { add('html', c.innerStart, c.innerEnd); continue; }
      if (c.name === 'head') { (function heads(h) { for (const x of h.children) if (x.type === 'el') { if (x.name === 'title') add('html', x.innerStart, x.innerEnd); else { attrsOf(x); heads(x); } } })(c); continue; }
      if (skipEl(c)) continue;
      if (inlineOnly(c) && hasLetters(html.slice(c.innerStart, c.innerEnd))) {
        // the element's whole content is one piece (tags inside it travel with the text); its own attributes too
        attrsOf(c); add('html', c.innerStart, c.innerEnd);
        continue;
      }
      if (inlineOnly(c)) { attrsDeep(c); continue; } // e.g. an <img> alone, or an icon link with aria-label
      attrsOf(c); walk(c);
    }
  })(tree);
  return out;
}

// JSON-LD: these string fields are text for people; names of products, sites and people stay as they are.
const LD_TEXT = new Set(['headline', 'description', 'text', 'alternativeHeadline', 'abstract', 'reviewBody', 'disambiguatingDescription']);
const LD_NAME_TYPES = new Set(['Question', 'Answer', 'ListItem', 'HowToStep', 'HowToSection', 'WebPage', 'FAQPage', 'Article', 'BlogPosting', 'CollectionPage', 'ItemList', 'AboutPage', 'HowTo', 'Blog']);
function ldWalk(node, fn, parentType) {
  if (Array.isArray(node)) return node.map(n => ldWalk(n, fn, parentType));
  if (!node || typeof node !== 'object') return node;
  const type = [].concat(node['@type'] || [])[0] || parentType;
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (typeof v === 'string' && (LD_TEXT.has(k) || (k === 'name' && LD_NAME_TYPES.has(type))) && hasLetters(v)) out[k] = fn(v, k);
    else if (typeof v === 'string' && /^(url|@id|item|mainEntityOfPage)$/.test(k) && LD_NAME_TYPES.has(type)) out[k] = fn(v, '#url');
    else out[k] = ldWalk(v, fn, type);
  }
  return out;
}
function ldScripts(tree) {
  const out = [];
  (function walk(el) { for (const c of el.children) if (c.type === 'el') { if (c.name === 'script' && attrVal(c, 'type') === 'application/ld+json') out.push(c); else walk(c); } })(tree);
  return out;
}

// ---------- the site's pages ----------
function walkFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !(dir === ROOT && LANGS.some(l => l.path === e.name))) out.push(...walkFiles(path.join(dir, e.name))); }
    else if (e.name.endsWith('.html')) out.push(path.relative(ROOT, path.join(dir, e.name)).split(path.sep).join('/'));
  }
  return out;
}
const isNoindex = html => /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html);
export function sourcePages() {
  return walkFiles(ROOT).filter(f => !SKIP_FILES.has(f) && !/(^|\/)google[0-9a-f]+\.html$/.test(f))
    .filter(f => !isNoindex(fs.readFileSync(path.join(ROOT, f), 'utf8'))).sort();
}
const urlPath = f => '/' + f.replace(/(^|\/)index\.html$/, '$1');
const fileFor = p => { p = p.replace(/^\//, ''); return p === '' || p.endsWith('/') ? p + 'index.html' : p; };

// Text the site's scripts write into pages (results, errors, buttons). Lists of plain strings; t() in the
// scripts looks them up in window.I18N_STRINGS, which the build writes into each translated page.
const SCRIPT_STRINGS = ['js', 'assets'].map(d => path.join(ROOT, d)).filter(d => fs.existsSync(d));
function scriptStrings() {
  const out = new Set();
  const lit = '(["\'])((?:\\\\.|(?!\\1)[^\\\\\\n])*)\\1';
  const res = [new RegExp('\\bt\\(\\s*' + lit, 'g'), new RegExp('\\bError\\(\\s*' + lit + '\\s*\\)', 'g'), new RegExp('\\b(?:name|label):\\s*' + lit, 'g')];
  const walkJs = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walkJs(p);
      else if (e.name.endsWith('.js') && e.name !== 'analytics.js') {
        const src = fs.readFileSync(p, 'utf8');
        for (const re of res) for (const m of src.matchAll(re)) if (/\p{L}/u.test(m[2])) out.add(m[2].replace(/\\(["'`\\])/g, '$1'));
      }
    }
  };
  SCRIPT_STRINGS.forEach(walkJs);
  CONSENT.forEach(s => out.add(s));
  return [...out];
}
// The cookie choice box in each page's head script (shown in the EU, UK and Switzerland).
const CONSENT = ['We\u2019d like to use Google Analytics cookies to count visits. No ads, nothing that names you.', 'Privacy policy', 'Allow', 'No thanks', 'Analytics is on for this browser.', 'Analytics is off for this browser.', 'Cookie choice'];

function loadLang(l) { const f = path.join(I18N, l.path + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; }
const tOf = (tr, src) => { const x = tr[idFor(src)]; return x && norm(x.en) === norm(src) ? x.t : null; };

// The tags in a piece and in its translation must match (same tags, same links), whatever order the words take.
function tagSig(s) { return (s.match(/<[^>]+>/g) || []).map(t => t.replace(/\s(alt|title|aria-label)="[^"]*"/g, '').replace(/\s+/g, ' ')).sort().join('|'); }
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join('|');
function goodTranslation(src, t, kind) {
  if (typeof t !== 'string' || !t.trim() || /\n/.test(t)) return false;
  if (tagSig(src) !== tagSig(t)) return false;
  if (kind === 'js' && holes(src) !== holes(t)) return false;
  return true;
}

function pageData(file) {
  // the language links and switcher are written by build, so they are not part of the English text
  const html = strip(strip(fs.readFileSync(path.join(ROOT, file), 'utf8'), 'alternates'), 'switch');
  const tree = parse(html);
  const us = units(html, tree);
  const ld = [];
  for (const s of ldScripts(tree)) {
    try { ldWalk(JSON.parse(html.slice(s.innerStart, s.innerEnd)), (v, k) => { if (k !== '#url') ld.push(norm(v)); return v; }); } catch { }
  }
  return { file, html, tree, units: us, ld };
}


// Affiliate links name their product the way the site's analytics.js does on English pages, written out as data-product on
// translated pages, so affiliate_click reports the same product_name in every language. The known-address list
// (PRODUCTS, PRODUCTS_FIRST) is read from analytics.js, so the two never drift apart.
const ANALYTICS_JS = ['assets/js/analytics.js', 'js/analytics.js', 'assets/analytics.js'].map(f => path.join(ROOT, f)).find(f => fs.existsSync(f));
const ANALYTICS_SRC = ANALYTICS_JS ? fs.readFileSync(ANALYTICS_JS, 'utf8') : '';
const PRODUCTS = JSON.parse(((ANALYTICS_SRC.match(/var PRODUCTS = (\[[\s\S]*?\n  \]);/) || [])[1] || '[]').replace(/,\s*\]$/, ']'));
const PRODUCTS_FIRST = /var PRODUCTS_FIRST = true;/.test(ANALYTICS_SRC);
const WORDING = /^(?:Try|Get|Visit|Start with|Start an?|See(?: the)?|Shop|Check out)\s+(.+?)(?:\s+(?:for free|free trial|free|trial|on the maker's site|on Amazon))?$/i;
function knownProduct(href) {
  let u; try { u = new URL(decode(href), ORIGIN + '/'); } catch { return ''; }
  const host = u.hostname.replace(/^www\./, '').toLowerCase();
  for (const [h, p, n] of PRODUCTS) if ((host === h || host.endsWith('.' + h)) && u.pathname.startsWith(p)) return n;
  return '';
}
function affiliateProducts(html, tree) {
  const out = new Map();
  const textOf = el => norm(decode(html.slice(el.innerStart, el.innerEnd).replace(/<[^>]*>/g, ' ')));
  const find = (el, test) => { for (const c of el.children) if (c.type === 'el') { if (test(c)) return c; const r = find(c, test); if (r) return r; } return null; };
  const hasClass = (el, k) => new RegExp('(^|\\s)' + k + '(\\s|$)').test(attrVal(el, 'class') || '');
  (function walk(el) {
    for (const c of el.children) {
      if (c.type !== 'el') continue;
      if (c.name === 'a' && attrVal(c, 'href') && !attrVal(c, 'data-product') && (attr(c, 'data-affiliate') || /\bsponsored\b/i.test(attrVal(c, 'rel') || ''))) {
        const known = knownProduct(attrVal(c, 'href'));
        let name = PRODUCTS_FIRST ? known : '';
        if (!name) { const hidden = find(c, x => hasClass(x, 'visually-hidden')); if (hidden) name = textOf(hidden).replace(/^for\s+/i, ''); }
        if (!name) {
          let card = c.parent; while (card && !(card.name === 'article' && hasClass(card, 'product'))) card = card.parent;
          const h = card && find(card, x => /^h[234]$/.test(x.name));
          if (h) name = textOf(h);
        }
        if (!name) name = known;
        if (!name) { const m = textOf(c).match(WORDING); if (m) name = m[1]; }
        if (!name) { let h = ''; try { h = new URL(decode(attrVal(c, 'href')), ORIGIN + '/').hostname.replace(/^www\./, ''); } catch {} name = textOf(c) || h; }
        if (name) out.set(c.start, { href: attrVal(c, 'href'), name: name.slice(0, 100) });
      }
      walk(c);
    }
  })(tree);
  return out;
}

// ---------- extract ----------
function extract() {
  const pages = sourcePages().map(pageData);
  const strings = {};
  const put = (src, kind, file) => { const id = idFor(src); (strings[id] ||= { en: src, kind, pages: [] }); if (!strings[id].pages.includes(file)) strings[id].pages.push(file); };
  for (const p of pages) { for (const u of p.units) put(u.src, u.kind, p.file); for (const s of p.ld) put(s, 'ld', p.file); }
  for (const s of scriptStrings()) put(s, 'js', 'scripts');
  fs.mkdirSync(I18N, { recursive: true });
  fs.writeFileSync(path.join(I18N, 'strings.json'), JSON.stringify(strings, null, 1) + '\n');
  const words = Object.values(strings).reduce((n, s) => n + decode(s.en.replace(/<[^>]*>/g, ' ')).split(/\s+/).filter(Boolean).length, 0);
  console.log(`i18n/strings.json: ${Object.keys(strings).length} pieces, about ${words} words, from ${pages.length} pages`);
}

// ---------- build ----------
function readyPages(pages, tr) {
  const done = p => p.units.filter(u => goodTranslation(u.src, tOf(tr, u.src), u.kind)).length;
  return new Set(pages.filter(p => (PARTIAL_OK(p.file) && done(p) >= p.units.length * PARTIAL_OK(p.file)) ||
    (p.units.every(u => goodTranslation(u.src, tOf(tr, u.src), u.kind)) && p.ld.every(s => tOf(tr, s)))).map(p => p.file));
}

function langLinks(file, avail) {
  const en = ORIGIN + urlPath(file);
  return [`<link rel="alternate" hreflang="en" href="${en}">`]
    .concat(LANGS.filter(l => avail.has(l.path)).map(l => `<link rel="alternate" hreflang="${l.tag}" href="${ORIGIN}/${l.path}${urlPath(file)}">`))
    .concat(`<link rel="alternate" hreflang="x-default" href="${en}">`);
}
function switcher(file, avail, cur) {
  const items = [EN, ...LANGS.filter(l => avail.has(l.path))].map(l => {
    const href = (l.path ? '/' + l.path : '') + urlPath(file);
    return `<li><a href="${href}" hreflang="${l.tag}" lang="${l.tag}"${l === cur ? ' aria-current="true"' : ''}>${l.name}</a></li>`;
  }).join('');
  return `<div class="lang-switch"><details><summary><span class="lang-switch-label">${cur.label}:</span> ${cur.name}</summary><ul>${items}</ul></details></div>`;
}
const block = (name, body) => `<!-- i18n:${name} -->${body}<!-- /i18n:${name} -->`;
const strip = (html, name) => html.replace(new RegExp(`\\s*<!-- i18n:${name} -->[\\s\\S]*?<!-- /i18n:${name} -->`, 'g'), '');

// Language links, switcher and page_language on any page, English or translated.
function decorate(html, file, avail, lang) {
  html = strip(strip(html, 'alternates'), 'switch');
  html = html.replace(/,'page_language':'[^']*'/g, '').replace(/(dataLayer\.push\(\{'site_name':'[^']*')/, `$1,'page_language':'${lang.tag}'`);
  if (!avail.size) return html;
  html = html.replace(/(<link rel="canonical"[^>]*>)/, `$1\n  ${block('alternates', '\n  ' + langLinks(file, avail).join('\n  ') + '\n  ')}`);
  const sw = block('switch', switcher(file, avail, lang));
  const h = html.indexOf('<header class="site-header"');
  if (h >= 0) {
    const navEnd = html.indexOf('</nav>', h), headEnd = html.indexOf('</header>', h);
    const at = navEnd >= 0 && navEnd < headEnd ? navEnd + 6 : html.lastIndexOf('</div>', headEnd);
    html = html.slice(0, at) + '\n      ' + sw + html.slice(at);
  }
  return html;
}

function translatePage(p, lang, tr, ready) {
  const { html, tree, file } = p;
  const edits = [];
  const pageUrl = ORIGIN + urlPath(file);
  const linkTo = v => {
    if (!v || /^(#|mailto:|tel:|javascript:|data:)/i.test(v)) return v;
    let u; try { u = new URL(v, pageUrl); } catch { return v; }
    if (u.host !== HOST) return v;
    const f = fileFor(u.pathname);
    const local = ready.has(f) ? '/' + lang.path + urlPath(f) : (/\.html$|\/$/.test(u.pathname) ? urlPath(f) : u.pathname);
    return (/^https?:/i.test(v) ? ORIGIN : '') + local + u.search + u.hash;
  };
  const inUnit = pos => p.units.some(u => u.kind === 'html' && pos >= u.s && pos < u.e);
  const tr0 = tr; // a page in PARTIAL_OK keeps English for pieces not translated yet
  const tx = src => { const v = tOf(tr0, src); return v && goodTranslation(src, v, 'html') ? v : src; };
  for (const u of p.units) edits.push({ s: u.s, e: u.e, v: u.kind === 'html' ? tx(u.src).replace(/\b(href|src)="([^"]*)"/g, (m, a, v) => `${a}="${linkTo(v)}"`) : tx(u.src).replace(/"/g, '&quot;') });
  (function walk(el) {
    for (const c of el.children) {
      if (c.type !== 'el') continue;
      if (inUnit(c.start)) continue;
      for (const a of c.attrs) {
        if (a.value === null) continue;
        if (a.name === 'href' || a.name === 'src' || (a.name === 'action' && c.name === 'form')) {
          if (c.name === 'link' && /^(alternate|canonical)$/.test(attrVal(c, 'rel') || '')) continue;
          const v = linkTo(a.value);
          if (v !== a.value) edits.push({ s: a.vs, e: a.ve, v });
        }
        if (c.name === 'meta' && a.name === 'content' && /^og:url$/.test(attrVal(c, 'property') || '')) edits.push({ s: a.vs, e: a.ve, v: `${ORIGIN}/${lang.path}${urlPath(file)}` });
        if (c.name === 'meta' && a.name === 'content' && attrVal(c, 'property') === 'og:locale') edits.push({ s: a.vs, e: a.ve, v: lang.og });
        if (c.name === 'html' && a.name === 'lang') edits.push({ s: a.vs, e: a.ve, v: lang.rtl ? lang.tag + '" dir="rtl' : lang.tag });
      }
      if (c.name === 'link' && attrVal(c, 'rel') === 'canonical') { const a = attr(c, 'href'); edits.push({ s: a.vs, e: a.ve, v: `${ORIGIN}/${lang.path}${urlPath(file)}` }); }
      if (c.name === 'script' && attrVal(c, 'type') === 'application/ld+json') {
        try {
          const data = ldWalk(JSON.parse(html.slice(c.innerStart, c.innerEnd)), (v, k) => k === '#url' ? linkTo(v) : (tOf(tr0, v) || v));
          if (data['@context'] && !data.inLanguage) data.inLanguage = lang.tag;
          (data['@graph'] || []).forEach(n => { if (/WebPage|Article|BlogPosting|FAQPage|CollectionPage|AboutPage/.test([].concat(n['@type'])[0])) n.inLanguage = lang.tag; });
          edits.push({ s: c.innerStart, e: c.innerEnd, v: JSON.stringify(data) });
        } catch { }
        continue;
      }
      walk(c);
    }
  })(tree);
  // affiliate links keep their English product name for analytics (see affiliateProducts)
  const byHref = new Map();
  for (const { href, name } of affiliateProducts(html, tree).values()) if (!byHref.has(href)) byHref.set(href, name);
  edits.sort((a, b) => b.s - a.s);
  let out = html, lastStart = Infinity;
  for (const ed of edits) { if (ed.e > lastStart) continue; out = out.slice(0, ed.s) + ed.v + out.slice(ed.e); lastStart = ed.s; }
  if (byHref.size) out = out.replace(/<a\s[^>]*>/g, tag => {
    if (/\sdata-product=/.test(tag) || !(/\sdata-affiliate/.test(tag) || /rel="[^"]*sponsored/.test(tag))) return tag;
    const href = (tag.match(/\shref="([^"]*)"/) || [])[1];
    const name = href !== undefined && byHref.get(href);
    return name ? tag.replace(/^<a/, `<a data-product="${name.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`) : tag;
  });
  // strings the site's scripts write, for this page's language
  const js = {};
  for (const s of scriptStrings()) { const t = tOf(tr, s); if (t) js[s] = t; }
  const jsEsc = x => x.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\u2019/g, '\\u2019');
  out = out.replace(/<script>\(function\(w,d\)\{var ID='GTM-[\s\S]*?<\/script>/, m => {
    CONSENT.forEach((c, i) => {
      const v = tOf(tr, c);
      if (!v) return;
      const [a, b] = i === 0 ? ['', ''] : /^(Privacy policy|Allow|No thanks)$/.test(c) ? ['>', '<'] : ["'", "'"];
      m = m.split(a + jsEsc(c) + b).join(a + jsEsc(v) + b);
    });
    return m.replace('href="/privacy.html"', `href="${linkTo('/privacy.html')}"`);
  });
  const inject = `<script>window.I18N_LANG=${JSON.stringify(lang.tag)};window.I18N_STRINGS=${JSON.stringify(js).replace(/</g, '\\u003c')};</script>`;
  out = out.replace(/<script>window\.I18N_LANG=[^\n]*?<\/script>\s*/g, '').replace(/(\s*)<\/head>/, (m, ws) => `${ws}  ${inject}${ws}</head>`);
  return out;
}

function build() {
  const pages = sourcePages().map(pageData);
  const trs = Object.fromEntries(LANGS.map(l => [l.path, loadLang(l)]));
  const ready = Object.fromEntries(LANGS.map(l => [l.path, readyPages(pages, trs[l.path])]));
  const availFor = file => new Set(LANGS.filter(l => ready[l.path].has(file)).map(l => l.path));
  // clear old translated pages, then write
  for (const l of LANGS) fs.rmSync(path.join(ROOT, l.path), { recursive: true, force: true });
  let n = 0;
  for (const p of pages) {
    const avail = availFor(p.file);
    const en = decorate(p.html, p.file, avail, EN);
    if (en !== p.html) fs.writeFileSync(path.join(ROOT, p.file), en);
    for (const l of LANGS) {
      if (!avail.has(l.path)) continue;
      const out = decorate(translatePage(p, l, trs[l.path], ready[l.path]), p.file, avail, l);
      const f = path.join(ROOT, l.path, p.file);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, out);
      n++;
    }
  }
  sitemap(pages, availFor);
  llms(availFor);
  console.log(`i18n: ${n} translated page(s): ` + LANGS.map(l => `${l.path} ${ready[l.path].size}/${pages.length}`).join(', '));
}

function sitemap(pages, availFor) {
  const file = path.join(ROOT, 'sitemap.xml');
  let xml = fs.readFileSync(file, 'utf8');
  const langRe = new RegExp(`\\s*<url><loc>${ORIGIN.replace(/\./g, '\\.')}/(${LANGS.map(l => l.path).join('|')})/[^<]*</loc>[\\s\\S]*?</url>`, 'g');
  xml = xml.replace(langRe, '').replace(/\s*<xhtml:link [^>]*\/>/g, '');
  if (!xml.includes('xmlns:xhtml')) xml = xml.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"');
  const addList = [];
  xml = xml.replace(/<url><loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g, (all, loc, rest) => {
    if (!loc.startsWith(ORIGIN)) return all;
    const f = fileFor(loc.slice(ORIGIN.length));
    const avail = availFor(f);
    if (!avail.size) return all;
    const alts = langLinks(f, avail).map(l => l.replace(/^<link rel="alternate" (hreflang="[^"]+") (href="[^"]+")>$/, '<xhtml:link rel="alternate" $1 $2/>')).join('');
    for (const l of LANGS) if (avail.has(l.path)) addList.push(`  <url><loc>${ORIGIN}/${l.path}${urlPath(f)}</loc>${rest.trim()}${alts}</url>`);
    return `<url><loc>${loc}</loc>${rest.trim()}${alts}</url>`;
  });
  if (addList.length) xml = xml.replace(/\s*<\/urlset>\s*$/, '\n' + addList.join('\n') + '\n</urlset>\n');
  fs.writeFileSync(file, xml);
}

function llms(availFor) {
  const file = path.join(ROOT, 'llms.txt');
  if (!fs.existsSync(file)) return;
  let txt = strip(fs.readFileSync(file, 'utf8'), 'languages').replace(/\s*$/, '\n');
  const home = availFor('index.html');
  if (home.size) {
    const lines = LANGS.filter(l => home.has(l.path)).map(l => `- [${l.name}](${ORIGIN}/${l.path}/): ${l.tag}`);
    txt += `\n${block('languages', `\n## Other languages\n\nThe site is also published in these languages. Each page has the same path under the language folder (for example ${ORIGIN}/de${urlPath('index.html')}), and every page lists its versions in hreflang links.\n\n${lines.join('\n')}\n`)}\n`;
  }
  fs.writeFileSync(file, txt);
}

function status() {
  const pages = sourcePages().map(pageData);
  for (const l of LANGS) {
    const tr = loadLang(l);
    const r = readyPages(pages, tr);
    const missing = pages.filter(p => !r.has(p.file)).map(p => `${p.file} (${p.units.filter(u => !goodTranslation(u.src, tOf(tr, u.src), u.kind)).length + p.ld.filter(s => !tOf(tr, s)).length} missing)`);
    console.log(`${l.path}: ${r.size}/${pages.length} pages ready${missing.length ? '; not yet: ' + missing.join(', ') : ''}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const cmd = process.argv[2];
  if (cmd === 'extract') extract();
  else if (cmd === 'build') build();
  else if (cmd === 'status') status();
  else { console.error('usage: node tools/i18n.mjs extract | status | build'); process.exit(2); }
}
export { extract, build, status };
