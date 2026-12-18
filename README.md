# Vesting Math

Free calculators for startup employees and founders:

1. ISO exercise AMT estimator (2026 federal AMT vs regular tax)
2. RSU withholding gap (22% flat supplemental rate vs your actual bracket)
3. Offer comparison (up to 3 offers, 4 years, vesting with cliff)
4. Dilution (up to 4 rounds with option pool top-ups)
5. 83(b) election deadline (30 days, moved past weekends and legal holidays)

This is a **draft**. Every page carries `<meta name="robots" content="noindex">`, and the tax pages are pending review by a CPA. There is no ad code, analytics or affiliate links yet. See `LAUNCH-CHECKLIST.md` for what has to happen before launch.

Plain HTML, CSS and vanilla JavaScript. No build step, no dependencies, no external fonts; the only external script is the Google Analytics tag (G-KTL1F5FL1K).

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
