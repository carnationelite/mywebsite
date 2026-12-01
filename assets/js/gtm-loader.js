/*
 * CarNation Elite: Google Tag Manager loader. SWITCHED OFF.
 *
 * Nothing loads until ENABLED is changed to true, which Sam must approve after
 * the GTM container has been reviewed and published. While off, this file
 * does nothing, so there is no tracking change.
 *
 * Rules for the GTM container when this is switched on:
 *  - GA4 stays in /assets/js/analytics.js. Do NOT add a GA4 configuration tag in GTM
 *    (that would count page views twice).
 *  - GTM holds: the Google Ads tag (AW-16493067201), the Conversion Linker, the
 *    website-call-conversion snippet, and Ads conversion tags that fire on the
 *    dataLayer events from /assets/js/lp.js (see the implementation guide).
 */
(function () {
  'use strict';
  var GTM_ID = 'GTM-N3S38GB5';
  var ENABLED = false;

  if (!ENABLED || window.__ceGtmLoaded) return;
  window.__ceGtmLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
  (document.head || document.documentElement).appendChild(s);
})();
