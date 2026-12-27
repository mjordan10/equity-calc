// Builds the blog: /blog/ (index), /blog/<slug>.html (one page per post), /blog/feed.xml, and the blog
// entries in sitemap.xml. Same file in Vesting Math, STEM Gift Lab and AI Stack Review (edit all three together);
// the site is picked by CNAME. No packages needed.
//   node tools/build-blog.mjs        (fails loudly if a post breaks a rule below, and writes nothing)
//
// A post is blog-src/posts/<slug>.html. It starts with an HTML comment holding JSON front matter:
// <!--
// {"title": "Keyword-first title; with \" | Site name\" added it must be 65 characters or fewer",
//  "desc": "Meta description, 110 to 160 characters.",
//  "h1": "The page heading", "lead": "One or two sentences under the heading.",
//  "date": "YYYY-MM-DD", "updated": "YYYY-MM-DD (optional)", "category": "one of the site's categories",
//  "keyword": "the one search query this post targets", "keywords": ["secondary", "queries"],
//  "related": ["other-post-slug"], "cta": {"href": "/a-page.html", "label": "Button text", "text": "One sentence."},
//  "q": "The post's main question?", "answer": "Exactly two sentences that answer it directly.",
//  "faq": [["Follow-up question?", "One to three sentence answer the post supports."]],
//  "sources": [["Name of the page", "https://..."]]}
// -->
// Then the body: <h2>, <h3>, <p>, <ul>, <ol>, <table>, <div class="note">. No <h1> in the body.
// Put <!--cta--> where the mid-post call to action goes (one is also added at the end).
//
// Rules: one target query per post (no two posts share a "keyword"), 600 to 1,600 words, q + answer required,
// 2 to 5 faq entries, at least one link to a money page (calculator, gift guide or review) in the body.
// Every page carries the site's Google Tag Manager block (copied from the reference page, with page_type
// blog_post or blog_index) and the shared analytics.js, so scroll_depth, article_complete, faq_open and link
// clicks report from the blog like everywhere else.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim();
const ORIGIN = 'https://' + HOST;

const SITES = {
  'vestingmath.com': {
    name: 'Vesting Math', key: 'vesting_math', ref: 'form-3921.html', signup: true,
    author: 'Michael Jordan', authorUrl: '/about.html',
    blogTitle: 'Vesting Math blog: stock options, RSUs and ESPP taxes, explained',
    blogH1: 'The Vesting Math blog',
    blogDesc: 'Plain-English explainers on stock options, RSUs, ESPP and startup equity taxes, each paired with a free calculator that does the math.',
    blogLead: 'Short explainers for startup employees and founders. Each one links to the free calculator that runs your own numbers.',
    categories: { taxes: 'Taxes', options: 'Stock options', rsu: 'RSUs', espp: 'ESPP', offers: 'Job offers', founders: 'Founders' },
    note: '<p class="draft-note">Educational only, not tax advice. Figures follow 2026 federal rules and are pending review by a CPA.</p>',
    wrap: ['', ''], btn: 'cta-btn',
    signupFix: h => h.replace(/<h2 id="signup-heading">[^<]*<\/h2>/, '<h2 id="signup-heading">Get tax-deadline reminders</h2>'),
  },
  'stemgiftlab.com': {
    name: 'STEM Gift Lab', key: 'stem_gift_lab', ref: 'guides/stem-subscription-boxes.html', signup: true,
    author: 'Michael Jordan', authorUrl: '/about.html',
    blogTitle: 'STEM Gift Lab blog: STEM gift ideas and activities for kids',
    blogH1: 'The STEM Gift Lab blog',
    blogDesc: 'STEM gift ideas by age, coding toys explained, and simple science activities for kids, from a parent who tries them at home.',
    blogLead: 'Gift ideas, how-tos and at-home activities for curious kids. Our full gift guides are linked from every post.',
    categories: { gifts: 'Gift ideas', activities: 'Activities', coding: 'Coding for kids', parents: 'For parents' },
    note: '',
    wrap: ['<div class="wrap">', '</div>'], btn: 'cta-btn',
    disclosure: '<p class="disclosure-line">We may earn a commission from store links, at no extra cost to you. As an Amazon Associate I earn from qualifying purchases. <a href="/disclosure.html">How we make money</a>.</p>',
  },
  'aistackreview.ai': {
    name: 'AI Stack Review', key: 'ai_stack_review', ref: 'reviews/murf.html', signup: false,
    author: 'Michael Jordan', authorUrl: '/about.html',
    blogTitle: 'AI Stack Review blog: AI tools for small teams, tested',
    blogH1: 'The AI Stack Review blog',
    blogDesc: 'Roundups, how-tos and buying advice on AI tools for small teams and consultants, built only on tools we have tested hands-on.',
    blogLead: 'Roundups and how-tos built on our own hands-on tests. Every tool named here has a full review on the site.',
    categories: { roundups: 'Roundups', howto: 'How-tos', pricing: 'Pricing and plans' },
    note: '',
    wrap: ['', ''], btn: 'btn',
    disclosure: '<p class="disclosure-line">We may earn a commission if you buy through links on this page. It never changes our scores. <a href="/disclosure.html">How we make money</a>.</p>',
  },
};
const S = SITES[HOST];
if (!S) { console.error('Unknown site ' + HOST); process.exit(1); }

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = s => String(s ?? '').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const fmtDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const words = s => strip(s).split(' ').filter(Boolean).length;

// ---------- shell from the reference page ----------
const REF = fs.readFileSync(path.join(ROOT, S.ref), 'utf8');
const refDir = path.posix.dirname('/' + S.ref);
// Make relative links in copied markup absolute, so they work from /blog/.
function absolutize(html) {
  return html.replace(/\s(href|src|action)="([^"]+)"/g, (m, a, u) => {
    if (/^([a-z]+:|\/|#)/i.test(u)) return m;
    return ` ${a}="${path.posix.normalize(path.posix.join(refDir, u))}"`;
  });
}
const pick = (re, what) => { const m = REF.match(re); if (!m) { console.error(`Reference page ${S.ref}: no ${what}`); process.exit(1); } return m[0]; };
const TAG = pick(/<!-- Google tag[^\n]*-->\s*<script>\(function\(w,d\)\{var ID='GTM-[\s\S]*?<\/script>/, 'Google Tag Manager block');
const GTM_ID = TAG.match(/GTM-[A-Z0-9]+/)[0];
if (!/dataLayer\.push\(\{'site_name':'[^)]*\}\)/.test(TAG)) { console.error('Tag block has no page-facts push'); process.exit(1); }
const tagFor = (pageType) => TAG.replace(/dataLayer\.push\(\{'site_name':'[^)]*\}\)/, `dataLayer.push({'site_name':'${S.key}','page_type':'${pageType}','content_group':'blog'})`);
const HEAD_EXTRA = [...REF.matchAll(/<link rel="stylesheet"[^>]*>/g)].map(m => absolutize(' ' + m[0]).trim())
  .concat([...REF.matchAll(/<script src="[^"]*(?:site|main)\.js" defer><\/script>/g)].map(m => absolutize(' ' + m[0]).trim()));
const HEADER = absolutize(pick(/<a class="skip-link"[\s\S]*?<\/header>/, 'header'));
const FOOTER = absolutize(pick(/<footer class="site-footer">[\s\S]*?<\/footer>/, 'footer'));
const SIGNUP = S.signup ? absolutize(pick(/<section class="signup[^"]*"[\s\S]*?<\/section>/, 'signup box')).replace(/class="signup after-result"/, 'class="signup"') : '';
const SIGNUP_BOX = S.signupFix ? S.signupFix(SIGNUP) : SIGNUP;
const ANALYTICS = pick(/<script src="\/(?:js|assets(?:\/js)?)\/analytics\.js" defer><\/script>/, 'analytics.js tag');
const ORG = { '@type': 'Organization', '@id': ORIGIN + '/#org', name: S.name, url: ORIGIN + '/', logo: ORIGIN + '/og-image.png' };
const SITE = { '@type': 'WebSite', '@id': ORIGIN + '/#website', name: S.name, url: ORIGIN + '/', publisher: { '@id': ORIGIN + '/#org' }, inLanguage: 'en' };

function page({ pageType, title, desc, url, ogType, ld, main, noindex }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
${tagFor(pageType)}
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
${noindex ? '  <meta name="robots" content="noindex">\n' : ''}  <link rel="canonical" href="${url}">
  <link rel="alternate" type="application/rss+xml" title="${esc(S.name)} blog" href="${ORIGIN}/blog/feed.xml">
  <meta name="theme-color" content="#0b5cad">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="${esc(S.name)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${ORIGIN}/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${ORIGIN}/og-image.png">
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [ORG, SITE, ...ld] })}</script>
  ${HEAD_EXTRA.join('\n  ')}
  <style>.post-meta{color:#555;font-size:.95em;margin:.25em 0 1em}.quick-answer{border-left:4px solid #0b5cad;background:#f3f7fc;padding:12px 16px;margin:1em 0 1.5em;border-radius:4px}.quick-answer p{margin:.3em 0}.blog-cta{border:1px solid #cfd8e3;border-radius:8px;padding:14px 16px;margin:1.5em 0;background:#fafcff}.blog-cta a.cta-btn{display:inline-block;margin-top:6px;background:#0b5cad;color:#fff;padding:.6rem 1.1rem;border-radius:6px;text-decoration:none;font-weight:600}.blog-cta a.cta-btn:hover{filter:brightness(1.1)}.post-list{list-style:none;padding:0}.post-list li{margin:0 0 1.4em}.post-list h2{font-size:1.15em;margin:.1em 0}.post-list p{margin:.2em 0}.post-tag{font-size:.8em;text-transform:uppercase;letter-spacing:.04em;color:#0b5cad}.faq details{margin:.5em 0}.faq summary{cursor:pointer;font-weight:600}</style>
</head>
<body>
  ${HEADER}
  <main id="main">
${main}
  </main>
  ${FOOTER}
  ${ANALYTICS}
</body>
</html>
`;
}

// ---------- load + check posts ----------
const SRC = path.join(ROOT, 'blog-src', 'posts');
const OUT = path.join(ROOT, 'blog');
const errors = [];
const files = fs.existsSync(SRC) ? fs.readdirSync(SRC).filter(f => f.endsWith('.html')).sort() : [];
const posts = files.map(f => {
  const slug = f.replace(/\.html$/, '');
  const raw = fs.readFileSync(path.join(SRC, f), 'utf8');
  const m = raw.match(/^\s*<!--([\s\S]*?)-->\s*([\s\S]*)$/);
  const err = s => errors.push(`${slug}: ${s}`);
  if (!m) { err('missing front matter comment'); return null; }
  let meta; try { meta = JSON.parse(m[1]); } catch (e) { err('front matter JSON: ' + e.message); return null; }
  const p = { slug, ...meta, body: m[2].trim(), url: `${ORIGIN}/blog/${slug}.html`, href: `/blog/${slug}.html` };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) err('slug must be lowercase-with-dashes');
  for (const k of ['title', 'desc', 'h1', 'lead', 'date', 'category', 'keyword', 'q', 'answer', 'cta']) if (!p[k]) err('missing ' + k);
  if (p.title && (p.title + ' | ' + S.name).length > 65) err(`title is ${(p.title + ' | ' + S.name).length} characters with the site name (65 max)`);
  if (p.desc && (p.desc.length < 110 || p.desc.length > 160)) err(`desc is ${p.desc.length} characters (110 to 160)`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date || '')) err('date must be YYYY-MM-DD');
  if (p.category && !S.categories[p.category]) err('category must be one of ' + Object.keys(S.categories).join(', '));
  if (/<h1[\s>]/i.test(p.body)) err('body must not contain <h1>');
  const n = words(p.body.replace(/<!--[\s\S]*?-->/g, '')) + words(p.lead);
  p.words = n;
  if (n < 600 || n > 1600) err(`word count ${n} outside 600 to 1,600`);
  const sentences = (p.answer || '').split(/(?<=[.!?])\s+/).filter(Boolean).length;
  if (sentences !== 2) err(`answer must be exactly two sentences (has ${sentences})`);
  if (!Array.isArray(p.faq) || p.faq.length < 2 || p.faq.length > 5 || p.faq.some(x => !Array.isArray(x) || x.length !== 2 || !/\?$/.test(x[0].trim()))) err('faq must hold 2 to 5 ["Question?", "Answer"] pairs');
  if (!/<!--cta-->/.test(p.body)) err('body needs a <!--cta--> marker');
  if (!/href="\/(?!blog\/)[^"]+"/.test(p.body)) err('body must link to at least one money page on the site');
  if (/\u2014/.test(raw)) err('no em dashes');
  if (p.date > new Date().toISOString().slice(0, 10) && !process.env.ALLOW_FUTURE) err('date is in the future');
  return p;
}).filter(Boolean);
const bySlug = Object.fromEntries(posts.map(p => [p.slug, p]));
const seen = {};
for (const p of posts) {
  for (const r of p.related || []) if (!bySlug[r]) errors.push(`${p.slug}: related post "${r}" not found`);
  const k = (p.keyword || '').toLowerCase();
  if (seen[k]) errors.push(`${p.slug}: targets the same keyword as ${seen[k]}`);
  seen[k] = p.slug;
}
if (errors.length) { console.error('Blog build failed:\n - ' + errors.join('\n - ')); process.exit(1); }
posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

// ---------- pieces ----------
const cta = (c, where) => `<aside class="blog-cta" data-cta="${where}"><p><strong>${esc(c.text)}</strong></p><p><a class="${S.btn}" href="${esc(c.href)}">${esc(c.label)}</a></p></aside>`;
function relatedOf(p) {
  const out = (p.related || []).map(s => bySlug[s]);
  for (const q of posts) if (out.length < 3 && q !== p && !out.includes(q) && q.category === p.category) out.push(q);
  for (const q of posts) if (out.length < 3 && q !== p && !out.includes(q)) out.push(q);
  return out;
}
const item = p => `<li><span class="post-tag">${esc(S.categories[p.category])}</span><h2><a href="${p.href}">${esc(p.h1)}</a></h2><p>${esc(p.desc)}</p><p class="post-meta"><time datetime="${p.date}">${fmtDate(p.date)}</time></p></li>`;

fs.mkdirSync(OUT, { recursive: true });
// remove pages of posts that no longer exist
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html') && f !== 'index.html' && !bySlug[f.replace(/\.html$/, '')]) fs.unlinkSync(path.join(OUT, f));

for (const p of posts) {
  const rel = relatedOf(p);
  const body = p.body.replace('<!--cta-->', cta(p.cta, 'mid_post'));
  const faqHtml = `<section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">Quick questions</h2>${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
  const sources = (p.sources || []).length ? `<section aria-labelledby="sources-h"><h2 id="sources-h">Sources</h2><ol class="sources">${p.sources.map(([n, u]) => `<li><a href="${esc(u)}" rel="nofollow">${esc(n)}</a></li>`).join('')}</ol></section>` : '';
  const related = rel.length ? `<section aria-labelledby="related-h"><h2 id="related-h">Keep reading</h2><ul>${rel.map(q => `<li><a href="${q.href}">${esc(q.h1)}</a></li>`).join('')}</ul></section>` : '';
  const updated = p.updated && p.updated !== p.date ? ` &middot; Updated <time datetime="${p.updated}">${fmtDate(p.updated)}</time>` : '';
  const main = `    ${S.wrap[0]}<article class="prose">
      <p class="post-tag"><a href="/blog/">Blog</a> &middot; ${esc(S.categories[p.category])}</p>
      <h1>${esc(p.h1)}</h1>
      <p class="post-meta">By <a href="${S.authorUrl}">${esc(S.author)}</a> &middot; <time datetime="${p.date}">${fmtDate(p.date)}</time>${updated}</p>
      ${/data-affiliate=/.test(p.body) && S.disclosure ? S.disclosure : ''}
      <p class="lede">${esc(p.lead)}</p>
      ${S.note}
      <div class="quick-answer"><p><strong>Quick answer: ${esc(p.q)}</strong></p><p>${esc(p.answer)}</p></div>
${body}
      ${cta(p.cta, 'end_of_post')}
      ${faqHtml}
      ${sources}
      ${related}
      ${SIGNUP_BOX}
    </article>${S.wrap[1]}`;
  const ld = [
    { '@type': 'BlogPosting', '@id': p.url + '#article', headline: p.h1, description: p.desc, author: { '@type': 'Person', name: S.author, url: ORIGIN + S.authorUrl }, publisher: { '@id': ORIGIN + '/#org' }, datePublished: p.date, dateModified: p.updated || p.date, mainEntityOfPage: p.url, inLanguage: 'en', keywords: [p.keyword, ...(p.keywords || [])].join(', '), image: ORIGIN + '/og-image.png' },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: S.name, item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Blog', item: ORIGIN + '/blog/' }, { '@type': 'ListItem', position: 3, name: p.h1, item: p.url }] },
    { '@type': 'FAQPage', mainEntity: [[p.q, p.answer], ...p.faq].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  fs.writeFileSync(path.join(OUT, p.slug + '.html'), page({ pageType: 'blog_post', title: `${p.title} | ${S.name}`, desc: p.desc, url: p.url, ogType: 'article', ld, main }));
}

// index
{
  const url = ORIGIN + '/blog/';
  const main = `    ${S.wrap[0]}<div class="prose">
      <h1>${esc(S.blogH1)}</h1>
      <p class="lede">${esc(S.blogLead)}</p>
      <ul class="post-list">
${posts.map(item).join('\n')}
      </ul>
      <p><a href="/blog/feed.xml">RSS feed</a></p>
      ${SIGNUP_BOX}
    </div>${S.wrap[1]}`;
  const ld = [
    { '@type': 'Blog', '@id': url + '#blog', name: S.blogH1, url, publisher: { '@id': ORIGIN + '/#org' }, blogPost: posts.map(p => ({ '@type': 'BlogPosting', headline: p.h1, url: p.url, datePublished: p.date })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: S.name, item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name: 'Blog', item: url }] },
  ];
  fs.writeFileSync(path.join(OUT, 'index.html'), page({ pageType: 'blog_index', title: S.blogTitle, desc: S.blogDesc, url, ogType: 'website', ld, main }));
}

// feed
fs.writeFileSync(path.join(OUT, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(S.name)} blog</title>
<link>${ORIGIN}/blog/</link>
<atom:link href="${ORIGIN}/blog/feed.xml" rel="self" type="application/rss+xml"/>
<description>${esc(S.blogDesc)}</description>
<language>en-us</language>
${posts.slice(0, 30).map(p => `<item><title>${esc(p.h1)}</title><link>${p.url}</link><guid>${p.url}</guid><pubDate>${new Date(p.date + 'T16:00:00Z').toUTCString()}</pubDate><description>${esc(p.desc)}</description></item>`).join('\n')}
</channel>
</rss>
`);

// sitemap: replace the blog entries, keep everything else as it is
{
  const file = path.join(ROOT, 'sitemap.xml');
  let xml = fs.readFileSync(file, 'utf8');
  xml = xml.replace(/\s*<url><loc>https:\/\/[^<]+\/blog\/[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
  const newest = posts[0] ? (posts[0].updated && posts[0].updated > posts[0].date ? posts[0].updated : posts[0].date) : new Date().toISOString().slice(0, 10);
  const entries = [`  <url><loc>${ORIGIN}/blog/</loc><lastmod>${newest}</lastmod></url>`]
    .concat(posts.map(p => `  <url><loc>${p.url}</loc><lastmod>${p.updated || p.date}</lastmod></url>`));
  xml = xml.replace(/\s*<\/urlset>\s*$/, '\n' + entries.join('\n') + '\n</urlset>\n');
  fs.writeFileSync(file, xml);
}
console.log(`Built ${posts.length} post(s) on ${HOST} (GTM ${GTM_ID}): ${posts.map(p => `${p.slug} (${p.words} words)`).join(', ')}`);

// Translated pages: refresh language links, the switcher and translated versions (tools/i18n.mjs).
if (fs.existsSync(path.join(ROOT, 'tools', 'i18n.mjs'))) (await import('./i18n.mjs')).build();
