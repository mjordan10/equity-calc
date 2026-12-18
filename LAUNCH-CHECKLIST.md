# Launch checklist

Things only the owner can do before Vesting Math goes live. Work roughly top to bottom.

## Name and domain

- [x] Site name chosen: Vesting Math (Dec 14, 2026).
- [x] (Dec 16) Buy vestingmath.com (main site) and stockoptionmath.com (forwards to vestingmath.com), with domain privacy and auto-renew on.
- [x] (Dec 16) At the registrar, set stockoptionmath.com to forward (301) to https://vestingmath.com. GitHub Pages serves one custom domain per repo.
- [ ] Point the domain at GitHub Pages (custom domain setting plus DNS records at the registrar) and turn on "Enforce HTTPS".

## Hosting

- [ ] Enable GitHub Pages for this repo: Settings > Pages > Deploy from a branch > `main` / root.
- [ ] Note: GitHub Pages on a **private** repo needs a paid GitHub plan. On a free plan, make the repo public first.

## Content and review

- [x] (Dec 16) Name set to Michael Jordan. Still to do: bio and contact. Replace every `AUTHOR_NAME` placeholder (about.html) with the real author name, and add a short bio.
- [ ] Have a CPA review the tax pages: iso-amt.html, rsu-withholding.html, 83b-deadline.html, the assumptions on each, and `js/tax-2026.js`.
- [ ] Resolve every `TODO-VERIFY` item in `js/tax-2026.js` (search the repo for TODO-VERIFY). Currently: Inauguration Day date rule for the 83(b) calculator.
- [ ] Recheck the 50% AMT phase-out rate against the final 2026 Form 6251 instructions (it was read from the draft).
- [ ] After review, remove the "Figures pending review by a CPA" notes (the draft banner came off Dec 17), and update the review status on about.html.
- [x] (Dec 17) Removed `<meta name="robots" content="noindex">` from every page except 404.html; launched before CPA review by Michael's choice, with "Figures pending review by a CPA. Not tax advice." kept on.
- [x] (Dec 16) privacy.html added; update it before analytics or ads go on. Add a privacy policy page before adding analytics or ads (both set cookies), and a cookie consent banner if you will have EU or UK visitors.

## Measurement

- [ ] Add the site to Google Search Console and verify the domain.
- [ ] Submit sitemap.xml in Search Console (the file was added Dec 16).
- [x] (Dec 18) Add GA4 (Google Analytics 4). Property "Vesting Math", tag G-KTL1F5FL1K on every page, consent banner for EU/UK/CH.

## Revenue

- [ ] Apply to Google AdSense now (once the site is live and indexable).
- [ ] Apply to Journey by Mediavine after the domain is 4 months old and the site has 5,000 monthly sessions.
- [ ] Apply to finance affiliate programs (for example tax prep, equity management, brokerage or financial adviser referral programs). Label every referral link and add an affiliate disclosure.

## Each new tax year

- [ ] When the IRS publishes the next year's inflation adjustments, add a new figures file, update the worked examples and tests, and change the year on the pages.


## Added after launch

- Dec 18: espp-calculator.html, exercise-cost.html and form-3921.html went live, indexable, with the CPA note, by Michael's choice. Add them to the CPA review with the other tax pages. New figures (2026 Social Security wage base, Medicare and Additional Medicare rates, ESPP and ISO holding rules) are sourced in js/tax-2026.js.

SEO setup and the content queue are in SEO-PLAN.md.
