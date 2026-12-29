# Vesting Math

Free calculators for startup employees and founders:

1. ISO exercise AMT estimator (2026 federal AMT vs regular tax)
2. RSU withholding gap (22% flat supplemental rate vs your actual bracket)
3. Offer comparison (up to 3 offers, 4 years, vesting with cliff)
4. Dilution (up to 4 rounds with option pool top-ups)
5. 83(b) election deadline (30 days, moved past weekends and legal holidays)

This is a **draft**. Every page carries `<meta name="robots" content="noindex">`, and the tax pages are pending review by a CPA. There is no ad code, analytics or affiliate links yet. See `LAUNCH-CHECKLIST.md` for what has to happen before launch.

Plain HTML, CSS and vanilla JavaScript. No build step, no dependencies, no external fonts; the only external script is Google Tag Manager (GTM-NRLQQQL4), which loads Google Analytics (G-KTL1F5FL1K). See Analytics below.

## File layout

```
index.html                Home page, lists the calculators
iso-amt.html              1. ISO exercise AMT estimator
rsu-withholding.html      2. RSU withholding gap
offer-comparison.html     3. Offer comparison
dilution.html             4. Dilution
83b-deadline.html         5. 83(b) deadline
about.html                Who writes it (AUTHOR_NAME placeholder), how AI was used, review status
disclaimer.html           Educational only, federal US only, state taxes not modeled
css/style.css             All styles
js/tax-2026.js            Every tax figure and legal holiday rule, each with source URL and read date
js/calc.js                Pure calculation functions (no DOM), used by the pages and the tests
js/ui.js                  Small DOM helpers: number parsing, formatting, footnote rendering
js/pages/*.js             One script per calculator page that wires the form to calc.js
tests/calc.test.mjs       Unit tests for calc.js (node:test)
tests/index.js            Entry point so `node --test tests/` works on Node 22
package.json              Marks the JS as ES modules and defines `npm test`; no dependencies
.nojekyll                 Tells GitHub Pages to serve files as is
```

## Tax figures

All figures are in `js/tax-2026.js`. Each one has a comment with the source URL, the date it was read, and a status:

- `confirmed`: read on an official page (IRS, U.S. Code, Code of Federal Regulations, D.C. Code).
- `TODO-VERIFY`: best value, not yet confirmed. These also show with a TODO-VERIFY tag in the page footnote.

The pages build their "Figures and sources" footnote from `FIGURE_SOURCES` in the same file, so updating a figure there updates the page. When you update a figure, also update the worked example text on that page and the expected values in the tests.

## Run the tests

Requires Node 22 or newer. No install step.

```
node --test tests/
```

or `npm test`. The tests cover every calculator and also check that the bracket tables reproduce the dollar amounts printed in Rev. Proc. 2025-32.

## Preview locally

The pages use ES modules, which browsers will not load from `file://`. Serve the folder instead:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/ in a browser.

## Deploy

The site is ready for GitHub Pages from the repository root (`index.html` is at the root). See `LAUNCH-CHECKLIST.md` first.

## Analytics

Every page's head pushes the page facts (`site_name`, `page_type`, `content_group`, `page_language`, and `calculator_name` on calculators) to the dataLayer and loads Google Tag Manager container GTM-NRLQQQL4 (GTM account "Whewbiks"). The container's Google tag sends to GA4 G-KTL1F5FL1K; consent defaults (ads off everywhere, analytics off in the EU/UK/CH until they agree) are set before GTM loads. Every custom event carries the page facts, so event reports can be split by `page_type`. GA4's automatic `page_view` arrives without them (tested Dec 22, 2026), so split page views by page path. `?notrack=1` turns tracking off for a browser (`?notrack=0` turns it back on), and automated browsers (`navigator.webdriver`) are never counted.

`js/analytics.js` (same file on Vesting Math, STEM Gift Lab and AI Stack Review; change all three together) pushes these events: `affiliate_click` (store or partner link: `affiliate_program`, `product_name`, `link_domain`, `link_location`), `outbound_click`, `internal_link_click`, `generate_lead` (Kit signup form sent), `sign_up` (confirmed page), `signup_view`, `product_view`, `calculator_start`, `calculator_result`, `scroll_depth` (25/50/75/90), `article_complete` and `faq_open`. It never sends what a visitor types. `product_name` comes from, in order: the `PRODUCTS` list of known link addresses at the top of `productName()` (checked first on AI Stack Review, where each site is one tool), `data-product`, a hidden "for X" label, the heading of the link's `article.product` card, the `PRODUCTS` list, "Try X" style wording, then the link text. It never uses a section heading such as "Verdict" or "Short answer". Add each new affiliate program's address to `PRODUCTS`; `tools/i18n.mjs` reads the same list.

Key events in GA4: `affiliate_click`, `generate_lead`, `sign_up` (and `calculator_result` on Vesting Math).

New page: copy the head tag block from an existing page and set its `page_type`, and keep `<script src="/js/analytics.js" defer></script>` before `</body>`.

New event or parameter: add it to `EVENTS`/`KEYS` in the analytics file, run `node tools/make-gtm-container.cjs vestingmath.com G-KTL1F5FL1K js/analytics.js tools/gtm-container.json`, then in Tag Manager use Admin > Import container (Merge) and publish.


## Blog
Posts live in `blog-src/posts/<slug>.html` (JSON front matter, then the body). Run `node tools/build-blog.mjs` after adding or editing one: it writes `/blog/<slug>.html`, the `/blog/` index, `/blog/feed.xml` and the blog entries in `sitemap.xml`, and fails without writing anything if a post breaks a rule (see the top of `tools/build-blog.mjs`). Then run `node tools/site-check.mjs`. `tools/build-blog.mjs` is the same file on Vesting Math, STEM Gift Lab and AI Stack Review; edit all three together.
- Tracking: every blog page copies this site's GTM block with `page_type` `blog_post` (or `blog_index`) and `content_group` `blog`, and loads the shared analytics file. Clicks on the post's call-to-action boxes report `link_location` `blog_cta`, related-post links `related_posts`.
- One target query per post (`keyword`); the build refuses two posts with the same one. Each post links to at least one money page and carries two call-to-action boxes.

## IndexNow (Bing, Copilot, DuckDuckGo, Yandex and others)
New and changed pages are sent to IndexNow automatically. There is nothing to run by hand after a publish.
- `.github/workflows/indexnow.yml` runs after every successful GitHub Pages deploy (about a minute after a push to `main`). It runs `node tools/indexnow-ping.mjs --since <sha of the previous deploy>`, which sends every page listed in `sitemap.xml` whose file changed in that push. Pages with a noindex tag are never sent.
- The key file is `/c8643dea033902ce8101a56cfb90816f.txt` at the site root. Keep it there: IndexNow checks it on every submission. If it changes, every page is resent.
- Check a publish: Actions > IndexNow ping > the newest run should end with `IndexNow answered 200 OK` (202 is also fine). `0 indexable page(s)` means nothing in the sitemap changed.
- Resend everything: Actions > IndexNow ping > Run workflow, tick "all". Or locally: `node tools/indexnow-ping.mjs --all` (add `--dry-run` to see the list without sending).
- `tools/indexnow-ping.mjs` and the workflow are the same files on Vesting Math, STEM Gift Lab and AI Stack Review; edit all three together.

## Languages

The site is published in English plus 10 languages, the same list as whewbiks.com with German added: Chinese (`/zh/`, hreflang `zh-Hans`), Hindi (`/hi/`), Spanish (`/es/`), Arabic (`/ar/`, right to left), French (`/fr/`), Bengali (`/bn/`), Portuguese (`/pt/`, Brazilian), Russian (`/ru/`), Indonesian (`/id/`) and German (`/de/`). Each translated page has the English page's path under its language folder.

English pages at the root are the source. `tools/i18n.mjs` (same file on all three sites) does the rest:

- `node tools/i18n.mjs extract` writes `i18n/strings.json`, every piece of English on the pages and in the scripts, by id.
- Translations live in `i18n/<lang>.json` as `{"<id>": {"en": "<English it was made from>", "t": "<translation>"}}`.
- `node tools/i18n.mjs status` shows which pages are fully translated in each language.
- `node tools/i18n.mjs build` writes the `/<lang>/` folders (never edit them by hand), the hreflang links and language switcher on every page, the language alternates in `sitemap.xml` and the "Other languages" block in `llms.txt`. `tools/build-blog.mjs` runs it at the end, so the daily post needs no extra step.

A page is built in a language only when all of its text has a translation made from the current English, so editing an English page takes it out of the other languages (their links fall back to English) until its new text is translated: run extract, translate the new ids, then build. Blog pages are the exception: they're built when most of their text is translated, and a new post's entry stays in English and links to the English post.

Analytics: every page pushes `page_language` (`en`, `de`, `zh-Hans`...) with the other page facts, so every GA4 event can be split by language (custom dimension "Page language"). Page views split by the `/<lang>/` path prefix. Clicks in the switcher report `internal_link_click` with `link_location` `language_switcher`. Affiliate links on translated pages carry `data-product` with the English product name, so `product_name` is the same in every language. Calculator and score text that scripts write goes through `t()` and `window.I18N_STRINGS`.
