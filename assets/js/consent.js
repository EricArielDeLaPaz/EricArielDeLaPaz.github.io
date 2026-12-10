/**
 * Cookie & analytics consent
 *
 * What this does
 * - Microsoft Clarity (session recordings + heatmaps) is the only tracker on
 *   the site. It is NOT loaded until the visitor clicks "Accept".
 * - "Reject" and "Accept" are the same size and weight, side by side.
 * - A browser Global Privacy Control signal (navigator.globalPrivacyControl)
 *   counts as "Reject" automatically and the banner is not shown. Texas
 *   (TDPSA) and California expect universal opt-out signals to be honoured.
 * - The choice is stored in localStorage for 12 months, then we ask again.
 * - Every footer gets a "Privacy" link and a "Cookie settings" button so the
 *   choice can be changed at any time. Any element with [data-consent-open]
 *   also reopens the panel.
 * - If a page still has the old inline Clarity snippet (the locked
 *   devtective.html), Clarity is told consent is denied right away, which
 *   makes it delete its cookies and run without them until "Accept".
 *
 * Styles are injected from here so the banner looks the same on every page,
 * including pages whose HTML can't be edited. Spacing follows the 4-point
 * scale (4, 8, 12, 16, 20, 24, 32). Colours meet WCAG AA on white.
 *
 * Public API: window.ericConsent.open(), .get(), .set('granted'|'denied')
 */
(function () {
  'use strict';
  if (window.ericConsent) return; // loaded twice (static tag + scroll.js bootstrap)

  var CLARITY_ID = 'zfal3nttme';
  var KEY = 'eric_consent';
  var VERSION = 1;
  var MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

  var script = document.currentScript || document.querySelector('script[src*="consent.js"]');
  var ROOT = new URL('../../', script ? script.src : location.href).href;
  var PRIVACY_URL = ROOT + 'privacy.html';

  var gpc = navigator.globalPrivacyControl === true;
  var clarityInjected = false;
  var memoryChoice = null; // fallback when storage is blocked

  /* ------------------------------------------------------------ storage */
  function readChoice() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = memoryChoice; }
    if (!raw || raw.v !== VERSION) return null;
    if (!raw.at || Date.now() - raw.at > MAX_AGE_MS) return null;
    return raw.analytics === 'granted' ? 'granted' : 'denied';
  }
  function saveChoice(value) {
    var rec = { v: VERSION, analytics: value, at: Date.now(), gpc: gpc };
    memoryChoice = rec;
    try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) { /* private mode */ }
  }
  function current() {
    if (gpc) return 'denied';
    return readChoice(); // 'granted' | 'denied' | null (not asked yet)
  }

  /* ------------------------------------------------------------ Clarity */
  function claritySignal(granted) {
    if (typeof window.clarity !== 'function') return;
    window.clarity('consentv2', {
      ad_Storage: 'denied', // never used for ads
      analytics_Storage: granted ? 'granted' : 'denied'
    });
  }
  function loadClarity() {
    if (typeof window.clarity !== 'function' && !clarityInjected) {
      clarityInjected = true;
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', CLARITY_ID);
    }
    claritySignal(true);
  }
  function clearClarityCookies() {
    var names = ['_clck', '_clsk', 'CLID', 'ANONCHK', 'MR', 'MUID', 'SM'];
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
    names.forEach(function (n) {
      domains.forEach(function (d) {
        document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }
  function apply(choice) {
    if (choice === 'granted') {
      loadClarity();
    } else {
      claritySignal(false); // only does something if Clarity is already on the page
      clearClarityCookies();
    }
  }

  /* ------------------------------------------------------------ styles */
  var CSS = '' +
    '.ec-banner{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:420px;box-sizing:border-box;' +
      'padding:20px;border-radius:14px;background:#ffffff;color:#171512;border:1px solid #d9d4ca;' +
      'box-shadow:0 24px 48px -12px rgba(35,25,10,.22),0 4px 12px rgba(0,0,0,.06);' +
      'font:400 14px/1.5 var(--font-body,Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif);text-align:left}' +
    '.ec-banner[hidden]{display:none}' +
    '.ec-banner *{box-sizing:border-box}' +
    '.ec-title{margin:0 0 8px;font:700 16px/1.3 var(--font-display,"Plus Jakarta Sans",Inter,sans-serif);color:#171512;letter-spacing:0}' +
    '.ec-text{margin:0 0 12px;color:#544f46;font-size:14px;line-height:1.5;max-width:none}' +
    '.ec-status{margin:0 0 16px;padding:8px 12px;border-radius:8px;background:#f3f1ec;color:#3d3933;font-size:13px;line-height:1.4}' +
    '.ec-status[hidden]{display:none}' +
    '.ec-actions{display:flex;gap:8px;margin:0 0 12px}' +
    '.ec-btn{flex:1 1 0;min-height:44px;padding:12px 16px;border-radius:999px;border:1.5px solid #171512;background:#ffffff;color:#171512;' +
      'font:700 14px/1 var(--font-body,Inter,sans-serif);cursor:pointer;transition:background-color .16s ease,color .16s ease}' +
    '.ec-btn:hover{background:#f3f1ec}' +
    '.ec-btn[aria-pressed="true"]{background:#171512;color:#ffffff}' +
    '.ec-btn:focus-visible,.ec-link:focus-visible,.ec-footer-btn:focus-visible{outline:2px solid #7a5b1c;outline-offset:2px}' +
    '.ec-btn[hidden]{display:none}' +
    '.ec-link{color:#7a5b1c;font-size:13px;font-weight:600;text-decoration:underline;text-underline-offset:2px}' +
    '.ec-link:hover{color:#171512}' +
    '.ec-footer-btn{display:inline-flex;align-items:center;gap:6px;padding:0;margin:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer}' +
    '.ec-footer-btn:hover{color:var(--gold,#997324)}' +
    '.sx-footer>div,footer .foot-links{flex-wrap:wrap;row-gap:8px!important}' +
    '.sx-case>footer.container .foot-links .ec-footer-btn:hover{color:var(--accent,var(--gold,#997324))}' +
    '@media (min-width:600px){.ec-banner{right:auto;left:24px;bottom:24px}}' +
    '@media (prefers-reduced-motion:no-preference){.ec-banner.ec-in{animation:ec-rise .28s cubic-bezier(.16,1,.3,1)}}' +
    '@keyframes ec-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}' +
    '@media print{.ec-banner{display:none!important}}';

  function injectStyles() {
    if (document.getElementById('ec-styles')) return;
    var s = document.createElement('style');
    s.id = 'ec-styles';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------ banner */
  var banner, statusEl, acceptBtn, rejectBtn, returnFocus = null;

  function buildBanner() {
    banner = document.createElement('section');
    banner.className = 'ec-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-labelledby', 'ec-title');
    banner.hidden = true;
    banner.innerHTML =
      '<h2 class="ec-title" id="ec-title">Cookies &amp; analytics</h2>' +
      '<p class="ec-text">With your OK, I use Microsoft Clarity to see how people move through this portfolio ' +
        '(clicks, scrolling, anonymous session replays) so I can make it better. It stays off unless you accept. ' +
        'No ads, and I never sell your data.</p>' +
      '<p class="ec-status" id="ec-status" hidden></p>' +
      '<div class="ec-actions">' +
        '<button type="button" class="ec-btn" data-ec="denied">Reject</button>' +
        '<button type="button" class="ec-btn" data-ec="granted">Accept</button>' +
      '</div>' +
      '<a class="ec-link" href="' + PRIVACY_URL + '">Read the privacy policy</a>';

    statusEl = banner.querySelector('#ec-status');
    rejectBtn = banner.querySelector('[data-ec="denied"]');
    acceptBtn = banner.querySelector('[data-ec="granted"]');

    banner.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-ec]');
      if (!btn) return;
      choose(btn.getAttribute('data-ec'));
    });
    banner.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && current() !== null) close();
    });

    // First in the DOM so keyboard users reach it right away; it's fixed to the bottom visually.
    document.body.insertBefore(banner, document.body.firstChild);
  }

  function render() {
    var c = current();
    rejectBtn.setAttribute('aria-pressed', c === 'denied' ? 'true' : 'false');
    acceptBtn.setAttribute('aria-pressed', c === 'granted' ? 'true' : 'false');
    acceptBtn.hidden = gpc;
    if (gpc) {
      statusEl.textContent = 'Your browser is sending a Global Privacy Control signal, so analytics is off and will stay off.';
      statusEl.hidden = false;
    } else if (c) {
      statusEl.textContent = c === 'granted' ? 'Current choice: analytics on.' : 'Current choice: analytics off.';
      statusEl.hidden = false;
    } else {
      statusEl.hidden = true;
    }
  }

  function show(focus) {
    if (!banner) buildBanner();
    render();
    banner.hidden = false;
    banner.classList.add('ec-in');
    if (focus) {
      var target = banner.querySelector('.ec-btn[aria-pressed="true"]') || rejectBtn;
      target.focus();
    }
  }
  function close() {
    if (!banner) return;
    banner.hidden = true;
    banner.classList.remove('ec-in');
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
    returnFocus = null;
  }
  function open(trigger) {
    returnFocus = trigger || document.activeElement;
    show(true);
  }

  function choose(value) {
    if (gpc && value === 'granted') return;
    var before = current();
    saveChoice(value);
    apply(value);
    close();
    try {
      window.dispatchEvent(new CustomEvent('consentchange', { detail: { analytics: value, previous: before } }));
    } catch (e) { /* old browser */ }
  }

  /* ------------------------------------------------------------ footer */
  function footerHost() {
    return document.querySelector('.sx-footer > div') ||
           document.querySelector('footer .foot-links') ||
           document.querySelector('footer');
  }
  function enhanceFooter() {
    var host = footerHost();
    if (!host) return;
    if (!host.querySelector('a[href$="privacy.html"]')) {
      var a = document.createElement('a');
      a.href = PRIVACY_URL;
      a.textContent = 'Privacy';
      host.appendChild(a);
    }
    if (!(host.closest('footer') || host).querySelector('[data-consent-open]')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ec-footer-btn';
      b.setAttribute('data-consent-open', '');
      b.textContent = 'Cookie settings';
      host.appendChild(b);
    }
    Array.prototype.forEach.call(document.querySelectorAll('footer button[data-consent-open]'), function (el) {
      el.classList.add('ec-footer-btn');
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-consent-open]');
    if (!t) return;
    e.preventDefault();
    open(t);
  });

  /* ------------------------------------------------------------ boot */
  // Act on Clarity before the DOM is ready, so a page that already loaded it
  // (devtective.html) is switched to cookieless mode as early as possible.
  apply(current() === 'granted' ? 'granted' : 'denied');

  function ready() {
    injectStyles();
    enhanceFooter();
    if (current() === null) show(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();

  window.ericConsent = {
    open: function () { open(); },
    get: current,
    set: function (v) { choose(v === 'granted' ? 'granted' : 'denied'); }
  };
})();
