/* Website analytics only. No third-party analytics requests before opt-in. */
(function () {
  'use strict';
  var host = location.hostname;
  var production = host === 'adservatory.com';
  var legacy = host === 'adservatory.github.io' && location.pathname.indexOf('/adservatory/website/') === 0;
  if (!production && !legacy) return;
  var key = 'adservatory-analytics-consent-v1';
  var gaId = 'G-YBM0RL0Z5Q';
  var maxAge = 180 * 24 * 60 * 60 * 1000;
  var active = false;
  var choice = null;
  try {
    var saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved && (saved.choice === 'accepted' || saved.choice === 'declined') &&
        Date.now() >= saved.time && Date.now() - saved.time < maxAge) choice = saved.choice;
  } catch (_) {}
  function startAnalytics() {
    if (active || choice !== 'accepted') return;
    active = true;
    window['ga-disable-' + gaId] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('consent', 'update', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', gaId, {allow_google_signals: false, allow_ad_personalization_signals: false});
    var google = document.createElement('script');
    google.async = true;
    google.src = 'https://www.googletagmanager.com/gtag/js?id=' + gaId;
    document.head.appendChild(google);
    if (production) {
      var beacon = document.createElement('script');
      beacon.type = 'module';
      beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
      beacon.setAttribute('data-cf-beacon', JSON.stringify({token: 'ceb1a0fc3e7341f7bb02cfbf1bc14e31'}));
      document.head.appendChild(beacon);
    }
  }
  function clearAnalyticsCookies() {
    var paths = ['/', '/adservatory/website', '/adservatory/website/'];
    var domains = ['', '; Domain=' + host, '; Domain=.' + host];
    document.cookie.split(';').forEach(function (entry) {
      var name = entry.split('=')[0].trim();
      if (!/^_ga(?:_|$)/.test(name)) return;
      paths.forEach(function (path) {
        domains.forEach(function (domain) {
          document.cookie = name + '=; Max-Age=0; Path=' + path + domain + '; Secure; SameSite=Lax';
        });
      });
    });
  }
  if (choice === 'accepted') startAnalytics();
  else {
    window['ga-disable-' + gaId] = true;
    clearAnalyticsCookies();
  }
  function init() {
    var settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'as-cookie-settings';
    settings.textContent = 'Cookie preferences';
    settings.setAttribute('aria-controls', 'as-consent-banner');
    settings.setAttribute('aria-expanded', 'false');
    var footer = document.querySelector('.site-footer-bottom');
    (footer || document.querySelector('footer') || document.body).appendChild(settings);
    var banner = document.createElement('section');
    banner.id = 'as-consent-banner';
    banner.className = 'as-consent-banner';
    banner.hidden = true;
    banner.setAttribute('aria-labelledby', 'as-consent-title');
    banner.innerHTML = '<div class="as-consent-copy"><h2 id="as-consent-title">Your privacy choices</h2><p>We use optional analytics to understand visits and improve AdServatory. Google Analytics uses cookies' + (production ? '; Cloudflare Web Analytics measures website performance without analytics cookies' : '') + '. You can accept or decline. <a href="' + (production ? '/' : '/adservatory/website/') + 'privacy/">Privacy Policy</a>.</p></div><div class="as-consent-actions"><button type="button" data-choice="declined">Decline analytics</button><button type="button" data-choice="accepted">Accept analytics</button></div>';
    document.body.appendChild(banner);
    function show(focus) {
      banner.hidden = false;
      settings.setAttribute('aria-expanded', 'true');
      if (focus) banner.querySelector('button').focus();
    }
    function hide() {
      banner.hidden = true;
      settings.setAttribute('aria-expanded', 'false');
    }
    settings.addEventListener('click', function () {
      if (banner.hidden) show(true);
      else hide();
    });
    banner.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-choice]');
      if (!button) return;
      var wasActive = active;
      choice = button.dataset.choice;
      try { localStorage.setItem(key, JSON.stringify({choice: choice, time: Date.now()})); } catch (_) {}
      hide();
      settings.focus({preventScroll: true});
      if (choice === 'accepted') startAnalytics();
      else {
        window['ga-disable-' + gaId] = true;
        window.gtag = undefined;
        clearAnalyticsCookies();
        // Reload to remove the already-running Cloudflare beacon and Google tag.
        if (wasActive) location.reload();
      }
    });
    if (!choice) show(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
