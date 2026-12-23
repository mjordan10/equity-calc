// Weekly site check: catches the SEO mistakes that quietly cost traffic.
// Run by .github/workflows/site-check.yml every Monday and on every push to main. Can also be run by hand:
//   node tools/site-check.mjs
// It fails (exit 1) when a page is broken, so GitHub emails the repo owner. No packages needed.
// Checks every published page for: a title (warns over 65 characters), a meta description, a canonical
// tag that matches its own address, exactly one H1, JSON-LD that parses, and internal links that lead to
// a real file. Also checks that sitemap.xml lists every indexable page and nothing that is noindex or missing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim();
const ORIGIN = 'https://' + HOST;
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'tests', 'templates', 'tools', 'blog-src']);

const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) out.push(...walk(path.join(dir, e.name))); }
    else if (e.name.endsWith('.html')) out.push(path.relative(ROOT, path.join(dir, e.name)).split(path.sep).join('/'));
  }
  return out;
}

// Search Console verification files (googleXXXX.html) are not pages.
const pages = walk(ROOT).filter(f => !/(^|\/)google[0-9a-f]+\.html$/.test(f)).sort();
// A folder's index.html is served (and canonical) at the folder address, e.g. blog/index.html -> /blog/.
const urlFor = f => ORIGIN + '/' + f.replace(/(^|\/)index\.html$/, '$1');
const isNoindex = html => /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html);

const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const listed = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim()));

function resolveLink(fromFile, href) {
  let p = href.split('#')[0].split('?')[0];
  if (!p) return null;
  if (p.startsWith(ORIGIN)) p = p.slice(ORIGIN.length) || '/';
  else if (/^[a-z]+:/i.test(p) || p.startsWith('//')) return null; // other sites, mailto:, tel:
  let rel = p.startsWith('/') ? p.slice(1) : path.posix.join(path.posix.dirname(fromFile), p);
  rel = path.posix.normalize(rel);
  if (rel === '.' || rel === '') rel = 'index.html';
  if (rel.endsWith('/')) rel += 'index.html';
  return rel;
}

for (const file of pages) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const noindex = isNoindex(html);
  const is404 = file === '404.html';

  if (!noindex && !is404) {
    const title = html.match(/<title>([^<]*)<\/title>/i)?.[1].trim();
    if (!title) err(file, 'no <title>');
    else if (title.length > 65) warn(file, `title is ${title.length} characters, Google may cut it: "${title}"`);
    const desc = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1].trim();
    if (!desc) err(file, 'no meta description');
    else if (desc.length > 170) warn(file, `meta description is ${desc.length} characters`);
    const canon = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1];
    if (!canon) err(file, 'no canonical tag');
    else if (canon !== urlFor(file)) err(file, `canonical is ${canon}, expected ${urlFor(file)}`);
    const h1s = (html.match(/<h1[\s>]/gi) || []).length;
    if (h1s !== 1) err(file, `has ${h1s} H1 headings, expected 1`);
    if (!listed.has(urlFor(file))) err(file, 'indexable page missing from sitemap.xml');
  }

  for (const m of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(m[1]); } catch (e) { err(file, 'structured data (JSON-LD) does not parse: ' + e.message); }
  }

  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/gi)) {
    const target = resolveLink(file, m[1]);
    if (target && !fs.existsSync(path.join(ROOT, target))) err(file, `link to ${m[1]} leads to a missing file`);
  }
}

for (const url of listed) {
  if (!url.startsWith(ORIGIN + '/')) { err('sitemap.xml', `${url} is not on ${HOST}`); continue; }
  let rel = url.slice(ORIGIN.length + 1) || 'index.html';
  if (rel.endsWith('/')) rel += 'index.html';
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) err('sitemap.xml', `${url} has no file`);
  else if (isNoindex(fs.readFileSync(full, 'utf8'))) err('sitemap.xml', `${url} is listed but noindex`);
}

const robots = fs.existsSync(path.join(ROOT, 'robots.txt')) ? fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8') : '';
if (!robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) err('robots.txt', 'does not point to the sitemap');
if (/^Disallow:\s*\/\s*$/m.test(robots)) err('robots.txt', 'blocks the whole site');

console.log(`Checked ${pages.length} pages on ${HOST}.`);
for (const w of warnings) console.log('warning: ' + w);
for (const e of errors) console.log('ERROR: ' + e);
if (errors.length) { console.log(`${errors.length} problem(s) to fix.`); process.exit(1); }
console.log('No problems found.');
