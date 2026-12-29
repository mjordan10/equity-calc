/* Site activity tracking for Google Tag Manager -> GA4.
 * Shared by Vesting Math, STEM Gift Lab and AI Stack Review (same file in each repo; edit all three together).
 * The page head pushes the page facts (site_name, page_type, content_group, calculator_name, page_language) and loads GTM.
 * This file pushes events to window.dataLayer; GTM sends each one to GA4 with its parameters.
 * Nothing a visitor types goes out (calculator numbers and email addresses stay on the page): only event
 * names, labels, link addresses and page paths. Opted-out browsers (?notrack=1) and automated browsers send nothing.
 * Events: affiliate_click, outbound_click, internal_link_click, generate_lead (signup form sent), sign_up
 * (confirmed page), signup_view, product_view, calculator_start, calculator_result, scroll_depth,
 * article_complete, faq_open. The GTM container's variables list the same parameter KEYS below.
 */
(function () {
  'use strict';
  if (window.siteNoTrack) return;
  var dl = window.dataLayer = window.dataLayer || [];
  var KEYS = ['link_text', 'link_url', 'link_domain', 'link_location', 'affiliate_program', 'product_name',
    'form_id', 'form_location', 'method', 'calculator_name', 'inputs_changed', 'seconds_to_result',
    'percent_scrolled', 'seconds_on_page', 'faq_question'];
  // Every event this file sends (the GTM trigger matches this list).
  var EVENTS = ['affiliate_click', 'outbound_click', 'internal_link_click', 'generate_lead', 'sign_up', 'signup_view',
    'product_view', 'calculator_start', 'calculator_result', 'scroll_depth', 'article_complete', 'faq_open'];
  var once = {};
  var start = Date.now();
  function send(event, params) {
    if (EVENTS.indexOf(event) < 0) return;
    var o = { event: event };
    KEYS.forEach(function (k) { o[k] = undefined; });
    params = params || {};
    for (var k in params) if (params[k] !== undefined && params[k] !== null && params[k] !== '') o[k] = params[k];
    dl.push(o);
  }
  function sendOnce(key, event, params) { if (once[key]) return; once[key] = 1; send(event, params); }
  function text(el) { return ((el && (el.innerText || el.textContent)) || '').replace(/\s+/g, ' ').trim().slice(0, 100); }
  function secs() { return Math.round((Date.now() - start) / 1000); }

  // Where on the page an element sits, as a short label.
  function area(el) {
    if (el.closest('.lang-switch')) return 'language_switcher';
    if (el.closest('.site-header')) return el.closest('nav') ? 'top_nav' : 'header';
    if (el.closest('.site-footer')) return 'footer';
    if (el.closest('.signup')) return 'signup_box';
    if (el.closest('[aria-labelledby="quick-picks"]')) return 'quick_picks';
    if (el.closest('article.product')) return 'product_card';
    if (el.closest('[aria-labelledby="verdict-h"]')) return 'verdict';
    if (el.closest('[aria-labelledby="score-h"]')) return 'scorecard';
    if (el.closest('.sources, .footnote, [aria-labelledby="sources-h"]')) return 'sources';
    if (el.closest('[aria-labelledby="more-guides"]')) return 'more_guides';
    if (el.closest('.calc, [data-results]')) return 'calculator';
    if (el.closest('.blog-cta')) return 'blog_cta';
    if (el.closest('[aria-labelledby="related-h"]')) return 'related_posts';
    if (el.closest('.quick-answer')) return 'quick_answer';
    if (el.closest('main')) {
      // first screen of the page vs further down
      var r = el.getBoundingClientRect();
      return (r.top + window.scrollY) < window.innerHeight ? 'body_top' : 'body';
    }
    return 'other';
  }
  // Product name for an affiliate link, so affiliate_click names the tool or product and never a page section
  // ("Verdict", "Short answer") or nothing. Order: data-product,
  // hidden "for X" text, its product card's heading, a known link address, "Try X" style wording, the link text, then the
  // link's site. tools/i18n.mjs names translated links the same way. Add new programs to PRODUCTS: [host, path start, name].
  var PRODUCTS = [
    ["turbotax.intuit.com", "", "TurboTax"],
    ["taxact.com", "", "TaxAct"],
    ["empower.com", "", "Empower"]
  ];
  var PRODUCTS_FIRST = false;
  var WORDING = /^(?:Try|Get|Visit|Start with|Start an?|See(?: the)?|Shop|Check out)\s+(.+?)(?:\s+(?:for free|free trial|free|trial|on the maker's site|on Amazon))?$/i;
  function knownProduct(a) {
    var host = (a.hostname || '').replace(/^www\./, '').toLowerCase(), p = a.pathname || '/';
    for (var i = 0; i < PRODUCTS.length; i++) {
      var r = PRODUCTS[i];
      if ((host === r[0] || host.slice(-r[0].length - 1) === '.' + r[0]) && p.indexOf(r[1]) === 0) return r[2];
    }
    return '';
  }
  function productName(a) {
    var known = knownProduct(a);
    if (PRODUCTS_FIRST && known) return known;
    if (a.getAttribute('data-product')) return a.getAttribute('data-product');
    var hidden = a.querySelector('.visually-hidden');
    if (hidden && text(hidden)) return text(hidden).replace(/^for\s+/i, '');
    var card = a.closest('article.product');
    var h = card && card.querySelector('h2, h3, h4');
    if (h && text(h)) return text(h);
    if (known) return known;
    var m = text(a).match(WORDING);
    if (m) return m[1];
    return text(a) || (a.hostname || '').replace(/^www\./, '');
  }

  // ---------- Links ----------
  function onLink(e) {
    if (e.type === 'auxclick' && e.button !== 1) return; // middle-click opens a new tab without a click event
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href)) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    var rel = (a.getAttribute('rel') || '').toLowerCase();
    var base = { link_text: text(a), link_url: url.origin + url.pathname, link_domain: url.hostname.replace(/^www\./, ''), link_location: area(a) };
    if (a.hasAttribute('data-affiliate') || /\bsponsored\b/.test(rel)) {
      base.affiliate_program = a.getAttribute('data-affiliate') || 'sponsored';
      base.product_name = productName(a);
      send('affiliate_click', base);
    } else if (url.origin !== location.origin) {
      send('outbound_click', base);
    } else {
      send('internal_link_click', base);
    }
  }
  document.addEventListener('click', onLink, true);
  document.addEventListener('auxclick', onLink, true);

  // ---------- Email signup (Kit forms) ----------
  function formInfo(f) {
    var m = (f.getAttribute('action') || '').match(/forms\/(\d+)/);
    return { form_id: m ? m[1] : (f.id || 'form'), form_location: area(f) };
  }
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.matches || !f.matches('form.signup-form, form[action*="kit.com"], form[action*="convertkit"]')) return;
    var info = formInfo(f);
    info.method = 'kit';
    send('generate_lead', info);
  }, true);
  if (/\/confirmed(\.html)?$/.test(location.pathname)) sendOnce('signup_confirmed', 'sign_up', { method: 'kit' });

  // ---------- Seen on screen: signup box and product cards ----------
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        io.unobserve(el);
        if (el.matches('form.signup-form')) sendOnce('sv', 'signup_view', formInfo(el));
        else sendOnce('pv' + el.__pid, 'product_view', { product_name: el.__pname, link_location: area(el) });
      });
    }, { threshold: 0.5 });
    var start2 = function () {
      Array.prototype.forEach.call(document.querySelectorAll('form.signup-form'), function (f) { io.observe(f); });
      Array.prototype.forEach.call(document.querySelectorAll('article.product'), function (p, i) {
        var link = p.querySelector('a[data-affiliate]');
        p.__pid = i; p.__pname = link ? productName(link) : text(p.querySelector('h2, h3'));
        io.observe(p);
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start2); else start2();
  }

  // ---------- Calculators (Vesting Math) ----------
  // Only real typing or picking counts (the page also computes once on load with the example numbers).
  var calc = null, changed = 0, timer = null, firstAt = 0, resultSent = false;
  function calcName() {
    for (var i = dl.length - 1; i >= 0; i--) if (dl[i] && dl[i].calculator_name) return dl[i].calculator_name;
    return location.pathname.replace(/^\/|\.html$/g, '') || 'home';
  }
  function onCalcInput(e) {
    if (!e.isTrusted) return;
    var f = e.target.closest && e.target.closest('form.calc, #calc-form');
    if (!f) return;
    calc = calc || calcName();
    changed++;
    if (!firstAt) { firstAt = Date.now(); send('calculator_start', { calculator_name: calc }); }
    clearTimeout(timer);
    timer = setTimeout(result, 2500); // settled for 2.5 seconds = they have a result to read
  }
  function result() {
    if (resultSent || !firstAt) return;
    var f = document.querySelector('form.calc, #calc-form');
    if (f && f.querySelector('[data-results] .error')) return;
    resultSent = true;
    send('calculator_result', { calculator_name: calc, inputs_changed: changed, seconds_to_result: Math.round((Date.now() - firstAt) / 1000) });
  }
  document.addEventListener('input', onCalcInput, true);
  document.addEventListener('change', onCalcInput, true);
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.matches && e.target.matches('form.calc, #calc-form') && e.isTrusted) {
      calc = calc || calcName();
      if (!firstAt) { firstAt = Date.now(); send('calculator_start', { calculator_name: calc }); }
      clearTimeout(timer); result();
    }
  }, true);

  // ---------- Reading: scroll depth, finishing the page, FAQ ----------
  var marks = [25, 50, 75, 90];
  function onScroll() {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (max <= 0) return;
    var pct = (h.scrollTop || document.body.scrollTop) / max * 100;
    marks.forEach(function (m) { if (pct >= m) sendOnce('s' + m, 'scroll_depth', { percent_scrolled: m, seconds_on_page: secs() }); });
    if (pct >= 90 && secs() >= 30) sendOnce('done', 'article_complete', { seconds_on_page: secs() });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d && d.tagName === 'DETAILS' && d.open) {
      var s = d.querySelector('summary');
      send('faq_open', { faq_question: text(s) });
    }
  }, true);
})();
