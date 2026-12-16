# Vesting Math SEO plan

Goal from the growth plan: 50,000 monthly visits by the end of 2027 (gate 1), 150,000 by the end of 2028. Free calculators earn the traffic; Vesting Math Pro turns it into revenue.

Search volumes below are not checked yet. Check them in Search Console once the site has impressions, and re-rank this list each quarter.

## Done in the repo (Dec 16, 2026)
- Canonical tag, Open Graph and X share cards, and a share image (og-image.png) on every page.
- Structured data: Organization, WebSite, WebPage and breadcrumbs on every page; WebApplication (free FinanceApplication) on each calculator.
- sitemap.xml, robots.txt, llms.txt, privacy.html and 404.html.
- IndexNow: `.github/workflows/indexnow.yml` tells Bing and others about changed pages after every Pages deploy. It skips any page that still has a noindex tag.

## Before indexing (go-live switch)
1. CPA review of iso-amt, rsu-withholding, 83b-deadline and `js/tax-2026.js` (see LAUNCH-CHECKLIST.md), or Michael decides to launch with the "pending CPA review, not tax advice" note kept on.
2. Remove `<meta name="robots" content="noindex">` from every page and the draft banner.
3. Search Console: add a Domain property for vestingmath.com and verify with the DNS TXT record (added in Porkbun). Submit sitemap.xml. Request indexing for the home page and each calculator.
4. Bing Webmaster Tools: import the site from Search Console.
5. GA4 through Google Tag Manager, the same setup as whewbiks.com, with a consent banner for EU and UK visitors. Update privacy.html first.

## On-page rules for every new page
- One target query per page, in the title (under 60 characters), the H1 and the first sentence.
- Answer the question in the first two sentences, then the calculator or the worked example.
- Every figure links to its official source with the date read. Tax pages carry the reviewer and review date once a CPA has reviewed them.
- Link each explainer to the calculator that does the math, and each calculator to two related explainers.
- Add a FAQ block only for questions people actually ask (from Search Console queries), with FAQPage data.

## Content queue (next 12 pages, in order)
| # | Page | Type | Why |
|---|------|------|-----|
| 1 | NSO exercise tax calculator | calculator | Pairs with the ISO page; every NSO holder needs it |
| 2 | Should I exercise my stock options? | decision guide | Top-of-funnel question that leads to every calculator |
| 3 | ISO vs NSO: how each is taxed | explainer | Comparison query with steady demand |
| 4 | Leaving a startup: the 90-day exercise window | explainer + deadline tool | High stakes, time-bound, strong Pro reminder hook |
| 5 | ESPP tax calculator (qualifying vs disqualifying sale) | calculator | Large audience at public companies |
| 6 | Early exercise and the 83(b) election | explainer | Links to the 83(b) deadline tool |
| 7 | What is a 409A valuation? | explainer | Explains the number every calculator asks for |
| 8 | Tender offer taxes | explainer + calculator | Timely each time a big startup runs one |
| 9 | QSBS (Section 1202) eligibility checklist | checklist | High value to founders; needs CPA review |
| 10 | What is my startup equity worth? (exit scenarios) | calculator | Feeds the Teams offer-letter product |
| 11 | RSU vs stock options in an offer | explainer | Links to offer comparison |
| 12 | Startup equity glossary | glossary hub | Internal links and long-tail terms |

Every tax page waits for CPA review before its noindex tag comes off.

## Earning links
- Offer the calculators as free embeds (an iframe with a credit link) to startup newsletters, communities and people-ops blogs.
- Share worked examples on founder and engineer forums where they answer a real question.
- Each January, publish the new tax-year figures page first; it is the page others cite.

## Measurement (checked quarterly against the growth plan's gates)
- Search Console: clicks, impressions and the queries each calculator ranks for.
- GA4: calculator completions and Pro waitlist signups.
