/*
 * CarNation Elite — Google Analytics 4 base tag (G-3HL7JENB2E)
 * Exactly one per page, in the <head>:
 *   <script src="/assets/js/analytics.js"></script>
 * Event tracking lives in /assets/js/ga4-events.js.
 *
 * Google Ads (account 882-402-7041, tag AW-16493067201) also runs from this one
 * gtag.js instance, so there is a single tag and no Tag Manager container to
 * duplicate it. gtag.js sets the first-party click-ID cookie (Conversion Linker
 * behaviour) automatically once the AW id is configured.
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

  // ---- Google Ads ----------------------------------------------------------------
  var ADS_ID = 'AW-16493067201';
  window.gtag('config', ADS_ID);
  // Website calls (60 s minimum is set on the conversion action in Google Ads).
  // Swaps the displayed number for a Google forwarding number for ad visitors only.
  window.gtag('config', ADS_ID + '/bR39CMit2MIdEMH3wLg9', { phone_conversion_number: '(214) 597-4922' });
  // Completed Calendly appointment; called from ga4-events.js, once per booking.
  window.ceAdsBookingConversion = function (bookingId) {
    var p = { send_to: ADS_ID + '/k-UHCL382MIdEMH3wLg9', value: 1.0, currency: 'USD' };
    if (bookingId) p.transaction_id = String(bookingId);
    window.gtag('event', 'conversion', p);
  };

  var tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
  (document.head || document.documentElement).appendChild(tag);
})();
