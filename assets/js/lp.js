/*
 * CarNation Elite: landing page behavior (services/auto-repair-dallas.html)
 *
 *  1. Remember ad-click parameters (gclid, gbraid, wbraid, utm_*) for this browser
 *     session only. No names, emails or phone numbers are stored.
 *  2. "Book" buttons scroll to #book. The Calendly widget loads only when the
 *     visitor asks for times, so it stays off the first page load.
 *  3. Push Google Tag Manager dataLayer events (prefix "ce_"). These do nothing
 *     until the GTM container is switched on in gtm-loader.js. GA4 events are
 *     still sent by ga4-events.js, so GTM must NOT add its own GA4 event tags
 *     for these, or each click would be counted twice.
 *
 *  ce_phone_click, ce_booking_click, ce_directions_click   secondary events
 *  ce_booking_complete                                     fires once per booking
 */
(function () {
  'use strict';
  if (window.__ceLpLoaded) return;
  window.__ceLpLoaded = true;

  var dl = (window.dataLayer = window.dataLayer || []);
  var KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  // 1. ad-click parameters ----------------------------------------------------
  var attr = {};
  try {
    var q = new URLSearchParams(location.search);
    KEYS.forEach(function (k) { if (q.get(k)) attr[k] = q.get(k).slice(0, 200); });
    if (Object.keys(attr).length) sessionStorage.setItem('ce_attr', JSON.stringify(attr));
    else attr = JSON.parse(sessionStorage.getItem('ce_attr') || '{}');
  } catch (e) { /* storage blocked: carry on without it */ }

  function where(el) {
    if (el.closest('.lp-bar')) return 'sticky_bar';
    return el.getAttribute('data-where') || (el.closest('header') ? 'header' : el.closest('footer') ? 'footer' : 'body');
  }
  function push(name, extra) {
    var o = { event: name, page_path: location.pathname };
    for (var k in extra) o[k] = extra[k];
    dl.push(o);
  }

  // 2. Calendly on demand -------------------------------------------------------
  var box = document.getElementById('lp-calendly');
  var openBtn = document.querySelector('[data-book-open]');
  var loading = false;

  function utmForCalendly() {
    // Calendly's embed names these utmSource, utmMedium, utmCampaign, utmTerm, utmContent.
    var m = {};
    if (attr.utm_source) m.utmSource = attr.utm_source;
    if (attr.utm_medium) m.utmMedium = attr.utm_medium;
    if (attr.utm_campaign) m.utmCampaign = attr.utm_campaign;
    if (attr.utm_term) m.utmTerm = attr.utm_term;
    if (attr.utm_content) m.utmContent = attr.utm_content;
    return m;
  }

  function showCalendly() {
    if (!box || loading) return;
    loading = true;
    box.hidden = false;
    if (openBtn) { openBtn.setAttribute('aria-expanded', 'true'); openBtn.hidden = true; }
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://assets.calendly.com/assets/external/widget.css';
    document.head.appendChild(css);
    var s = document.createElement('script');
    s.src = 'https://assets.calendly.com/assets/external/widget.js';
    s.async = true;
    s.onload = function () {
      if (window.Calendly && window.Calendly.initInlineWidget) {
        window.Calendly.initInlineWidget({ url: box.getAttribute('data-url'), parentElement: box, utm: utmForCalendly() });
      }
    };
    s.onerror = function () { box.innerHTML = '<p style="padding:24px">The booking calendar could not load. Please use the link below or call (214) 597-4922.</p>'; };
    document.body.appendChild(s);
  }

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a,button') : null;
    if (!el) return;
    var href = el.tagName === 'A' ? (el.getAttribute('href') || '') : '';

    if (/^tel:/i.test(href)) { push('ce_phone_click', { click_location: where(el) }); return; }
    if (/google\.com\/maps\/dir/i.test(href)) { push('ce_directions_click', { click_location: where(el) }); return; }

    if (el.hasAttribute('data-book') || el.hasAttribute('data-book-open')) {
      push('ce_booking_click', { click_location: where(el) });
      if (el.hasAttribute('data-book')) {
        e.preventDefault();
        var target = document.getElementById('book');
        if (target) target.scrollIntoView({ block: 'start' });
        if (history.replaceState) history.replaceState(null, '', '#book');
        showCalendly();
      } else {
        showCalendly();
      }
    }
  });

  if (location.hash === '#book') showCalendly();

  // Map on demand.
  var mapBox = document.getElementById('lp-map');
  var mapBtn = document.querySelector('[data-map-open]');
  if (mapBox && mapBtn) mapBtn.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = mapBox.getAttribute('data-src');
    f.title = 'Map to CarNation Elite, 13610 Floyd Circle, Dallas';
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    mapBox.innerHTML = '';
    mapBox.appendChild(f);
  });

  // 3. completed booking (inline widget only), once per booking -------------------
  var seen = {};
  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://calendly.com') return;
    var d = e.data;
    if (!d || d.event !== 'calendly.event_scheduled') return;
    var id = (d.payload && d.payload.event && d.payload.event.uri) || ('t' + Math.floor(Date.now() / 5000));
    if (seen[id]) return;
    seen[id] = true;
    push('ce_booking_complete', {});
  });
})();
