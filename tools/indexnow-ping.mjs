// Sends changed pages of this site to IndexNow (Bing, Yandex, Seznam, Naver and Yep share one endpoint),
// so they recrawl within hours instead of days. ChatGPT search leans on Bing's index.
// Docs: https://www.indexnow.org/documentation
// Run by .github/workflows/indexnow.yml after every GitHub Pages deploy. Can also be run by hand.
// Usage: node tools/indexnow-ping.mjs --since <git sha> [--dry-run]   pages whose files changed since that commit
//        node tools/indexnow-ping.mjs --all [--dry-run]               every page in sitemap.xml
// Only URLs in sitemap.xml are sent, and never a page that still carries a noindex tag.
// The key is public by design: <KEY>.txt at the site root proves we own the domain.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim();
const ORIGIN = 'https://' + HOST;
const KEY = fs.readdirSync(ROOT).find(f => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, 32);
const ENDPOINT = 'https://api.indexnow.org/indexnow';
if (!KEY) { console.error('No IndexNow key file at the site root.'); process.exit(2); }

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const since = args.includes('--since') ? args[args.indexOf('--since') + 1] : null;
const all = args.includes('--all');
if (!all && !since) { console.error('usage: --all | --since <sha> [--dry-run]'); process.exit(2); }

const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const urlToFile = u => { const p = u.slice(ORIGIN.length + 1); return p === '' || p.endsWith('/') ? p + 'index.html' : p; };
const indexable = u => { try { return !/name="robots" content="[^"]*noindex/.test(fs.readFileSync(path.join(ROOT, urlToFile(u)), 'utf8')); } catch { return false; } };
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).filter(indexable);

function changedUrls() {
  const files = execFileSync('git', ['diff', '--name-only', since, 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  if (files.includes(KEY + '.txt') || files.some(f => /noindex|robots/.test(f))) return listed;
  const set = new Set(files);
  return listed.filter(u => set.has(urlToFile(u)));
}

async function keyIsLive() {
  // GitHub Pages can take a minute to serve a fresh deploy; IndexNow rejects pings whose key file isn't live.
  for (let i = 0; i < 10; i++) {
    try { const r = await fetch(`${ORIGIN}/${KEY}.txt`, { cache: 'no-store' }); if (r.ok && (await r.text()).trim() === KEY) return true; } catch {}
    await new Promise(r => setTimeout(r, 30000));
  }
  return false;
}

const urls = all ? listed : changedUrls();
console.log(`${urls.length} indexable page(s) to send${dry ? ' (dry run)' : ''}:\n  ` + urls.join('\n  '));
if (!urls.length || dry) process.exit(0);
if (!(await keyIsLive())) { console.log(`Key file ${ORIGIN}/${KEY}.txt is not live yet; skipping.`); process.exit(0); }
const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${ORIGIN}/${KEY}.txt`, urlList: urls.slice(0, 10000) }) });
console.log(`IndexNow answered ${res.status} ${res.statusText}`, (await res.text()).slice(0, 300));
// 200 = sent, 202 = received (key check pending), 429 = slow down.
if (![200, 202, 429].includes(res.status)) process.exit(1);
