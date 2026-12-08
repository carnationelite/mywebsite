/*
 * CarNation Elite — Google Analytics 4 base tag (G-3HL7JENB2E)
 * Exactly one per page, in the <head>:
 *   <script src="/assets/js/analytics.js"></script>
 * Event tracking lives in /assets/js/ga4-events.js.
 *
 * Google Ads (account 882-402-7041) is handled by Google Tag Manager container
 * GTM-N3S38GB5, which this file also loads. The container holds the Google tag
 * AW-16493067201, the website-call conversion and the Calendly booking conversion.
 * GA4 stays here: do NOT add a GA4 tag in GTM, and do NOT add Ads tags to the site
 * code, or events will be counted twice.
 */
(function () {
  'use strict';

  var GA4_ID = 'G-3HL7JENB2E';

  if (window.__ceGa4TagLoaded) return; // never load the tag twice
  window.__ceGa4TagLoaded = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());

  // ?ga_debug=1 also sends events to GA4 DebugView for this browser session.
  var debug = false;
  try {
    if (/[?&]ga_debug=1(&|$)/.test(location.search)) sessionStorage.setItem('ce_ga_debug', '1');
    debug = sessionStorage.getItem('ce_ga_debug') === '1';
  } catch (e) { /* storage blocked */ }

  window.gtag('config', GA4_ID, debug ? { debug_mode: true } : {});

  var tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
  (document.head || document.documentElement).appendChild(tag);

  // ---- Google Tag Manager (advertising tags only) --------------------------------
  if (window.__ceGtmLoaded) return;
  window.__ceGtmLoaded = true;
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var gtm = document.createElement('script');
  gtm.async = true;
  gtm.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-N3S38GB5';
  (document.head || document.documentElement).appendChild(gtm);
})();

/*
 * Google's website-call tag swaps the number only in links that show it. Buttons such
 * as "Call Now" would keep the main number and their calls would not be measured, so
 * copy the swapped number to every other link that dialled the main number.
 */
(function () {
  'use strict';
  if (window.__ceTelSync || !window.MutationObserver) return;
  window.__ceTelSync = true;

  function isMain(href) { return /^1?2145974922$/.test(String(href).replace(/^tel:/i, '').replace(/\D/g, '')); }

  function start() {
    var links = Array.prototype.filter.call(document.querySelectorAll('a[href^="tel:"]'), function (a) {
      return isMain(a.getAttribute('href'));
    });
    if (!links.length) return;
    var observer = new MutationObserver(function (changes) {
      for (var i = 0; i < changes.length; i++) {
        var href = changes[i].target.getAttribute('href') || '';
        if (!/^tel:/i.test(href) || isMain(href)) continue;
        observer.disconnect();
        links.forEach(function (a) { a.setAttribute('href', href); });
        return;
      }
    });
    links.forEach(function (a) { observer.observe(a, { attributes: true, attributeFilter: ['href'] }); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
