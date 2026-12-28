/**
 * Quick Scan vs Deep Dive: a global reading-density toggle.
 *
 * Source of truth: body[data-view-mode="deep-dive" | "quick-scan"]
 * (mirrored on <html> so CSS can apply before <body> exists). Fires
 * window "viewmodechange" {detail:{mode}} so cursor.js can switch reticles.
 *
 * Load this file synchronously in <head> so a visitor who arrives with
 * ?mode=scan, or who switched on the previous page, never sees a flash of
 * the long version. Works on desktop and mobile. No dependencies.
 */
(function () {
  'use strict';

  var KEY = 'eric_view_mode';
  var DEEP = 'deep-dive';
  var SCAN = 'quick-scan';
  var root = document.documentElement;

  /* ----------------------------------------------------------- state */
  function store(get, val) {
    try {
      if (get) return window.sessionStorage.getItem(KEY);
      window.sessionStorage.setItem(KEY, val);
    } catch (e) { /* private mode / blocked storage: fall back to in-memory */ }
    return null;
  }

  function initialMode() {
    var q = null;
    try { q = new URLSearchParams(window.location.search).get('mode'); } catch (e) { /* old browser */ }
    if (q) {
      q = q.toLowerCase();
      if (q === 'scan' || q === 'quick' || q === 'recruiter' || q === 'quick-scan') { store(false, SCAN); return SCAN; }
      if (q === 'deep' || q === 'deep-dive') { store(false, DEEP); return DEEP; }
    }
    var s = store(true);
    if (s === DEEP || s === SCAN) return s;   // whatever they were last in sticks while they move between pages
    // First arrival (e.g. from a shared link): Home opens in Quick Scan, About and Playground in Deep Dive.
    var first = /\/(about|playground)(\.html)?\/?$/i.test(window.location.pathname) ? DEEP : SCAN;
    store(false, first);                       // remember it so the next page matches instead of resetting
    return first;
  }

  var mode = initialMode();

  // Where the sliding pill was on the page we came from (nothing extra is stored for this).
  var lastSeen = { page: null, mode: null };
  try {
    if (new URLSearchParams(window.location.search).get('from') === 'deep') lastSeen.mode = DEEP;
    if (document.referrer) {
      var ref = new URL(document.referrer);
      if (ref.origin === window.location.origin) lastSeen.page = ref.pathname.replace(/^.*\//, '') || 'index.html';
    }
  } catch (e) { /* old browser: the pill just appears in place */ }

  // ?mode= is a one-time instruction. Left in the address bar it would override a later choice on Back or refresh.
  (function () {
    try {
      var url = new URL(window.location.href);
      if (!url.searchParams.has('mode') && !url.searchParams.has('from')) return;
      url.searchParams.delete('mode');
      url.searchParams.delete('from');
      window.history.replaceState(window.history.state, '', url.href);
    } catch (e) { /* old browser or file:// */ }
  })();
  root.setAttribute('data-view-mode', mode);
  // Hide <main> until tagging is done so scan loads never flash the long page.
  if (mode === SCAN) root.setAttribute('data-scan-pending', '');
  window.setTimeout(function () { root.removeAttribute('data-scan-pending'); }, 1500);

  /* ------------------------------------------------------ quick facts */
  // Every line restates something already on the page it summarises.
  var CASES = {
    'Study Buddy': {
      line: 'A desktop focus companion with installers for 3 operating systems.',
      img: 'study-buddy.png',
      alt: 'Study Buddy desktop focus companion',
      problem: 'I kept drifting to YouTube mid-study and wanted gentle help with focus and breaks, not a screen lock.',
      result: 'Working installers for Windows, Mac and Linux, used daily to find edge cases. Designed in Figma; built with AI-assisted React, TypeScript and Electron.',
      metrics: [['~14 hrs', 'build time'], ['40+', 'commits'], ['3', 'OS installers']]
    },
    'SecureID': {
      line: 'One token system for a mobile ID flow and an analyst dashboard.',
      img: 'secureid.png',
      alt: 'SecureID identity verification platform',
      problem: 'The first analyst screen showed every action at once, slowing edge-case review, while end users needed one calm job per screen.',
      result: 'Review cut to three actions (Reject, Escalate, Approve) on one shared system.',
      metrics: [['2', 'interfaces'], ['1', 'token system'], ['3', 'review actions']]
    },
    'Vextaro': {
      line: 'A luxury formalwear rental app with a fit-confirmation step.',
      img: 'vextaro.png',
      alt: 'Vextaro formalwear rental app',
      problem: "Renters can't try garments on before they ship, so fit uncertainty blocks booking.",
      result: 'A fit-confirmation checkpoint in booking. 15 WCAG 2.2 AA checks audited: 7 passed initially, 5 failures fixed (secondary text went from 4.29:1 to 8.31:1 at the token level), 3 notes documented.',
      metrics: [['7 + 5 + 3', 'AA checks: passed, fixed, noted'], ['9', 'components'], ['35', 'variants']]
    },
    'Honda of Clear Lake': {
      line: 'A heuristic usability audit with a ranked fix list.',
      img: 'honda.png',
      alt: 'Honda of Clear Lake website audit',
      problem: 'Inconsistent navigation, unclear pricing and weak error recovery eroded shopper trust.',
      result: '31 rated findings turned into a phased engineering punch list.',
      metrics: [['31', 'findings'], ['3', 'catastrophic'], ['10', 'heuristics']]
    }
  };

  var MAMBO_URL = 'https://ericarieldelapaz.tech/mambo-database/';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ------------------------------------------------- the one-page brief */
  // Built from the page's own content (cards, roles, links) so it can never
  // drift out of sync with the long version.
  function txt(sel, scope) {
    var n = (scope || document).querySelector(sel);
    return n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function section(label) {
    var s = el('section', 'scan-block');
    s.appendChild(el('h2', 'scan-label', label));
    return s;
  }

  function cloneLinks(list, wrap) {
    list.forEach(function (a) {
      if ((a.getAttribute('href') || '').charAt(0) === '#') return;
      var c = a.cloneNode(true);
      wrap.appendChild(c);   // the Copy Email clone keeps data-copy-email, so the shared handler covers it
    });
  }

  /* Experience: the very same cards as Deep Dive (copied, so they can never drift). */
  function buildExperience() {
    var cards = [].slice.call(document.querySelectorAll('#experience .exp-row-card, #about-experience .exp-row-card'));
    if (!cards.length) return null;
    var block = section(txt('#experience .sx-kicker') || 'Experience');
    var list = el('div', 'experience-list');
    cards.forEach(function (c) { list.appendChild(c.cloneNode(true)); });
    block.appendChild(list);
    return block;
  }

  /* About: Mini Eric introduces me, the same words as the About page. */
  var ABOUT = 'I am a Product Designer with a background in tokenized design systems, clickable high-fidelity prototyping, and engineering handoffs. Born and raised in Texas of Mexican heritage, my foundation is built on discipline, craft, and an obsession with how complex software fits together.';

  function buildAbout() {
    var block = section('About me');
    var aside = el('aside', 'mini-eric-banner is-footer no-rule');
    aside.setAttribute('aria-label', 'Mini Eric introduction');
    aside.setAttribute('data-static', '');
    var ch = el('div', 'mini-eric-char');
    var img = el('img', 'mini-eric-img');
    img.src = 'assets/images/mini-eric-thumbsup.webp'; img.alt = 'Mini Eric chibi avatar'; img.width = 80; img.height = 120;
    ch.appendChild(img);
    var bub = el('div', 'mini-eric-bubble');
    bub.appendChild(el('div', 'mini-eric-name', 'Mini Eric'));
    bub.appendChild(el('p', 'mini-eric-text', ABOUT));
    aside.appendChild(ch); aside.appendChild(bub);
    block.appendChild(aside);
    return block;
  }

  function buildBrief() {
    var brief = el('div', 'scan-brief');
    brief.setAttribute('data-scan-only', '');

    var head = el('header', 'scan-head');
    head.appendChild(el('h1', 'scan-name', txt('.info-name') || 'Eric Ariel De La Paz'));
    head.appendChild(el('p', 'scan-role', txt('.info-role') || 'Product Designer'));
    var cta = el('div', 'scan-cta');
    cloneLinks([].slice.call(document.querySelectorAll('.sx-hero .sx-cta > *')), cta);
    var resume = document.querySelector('.info-actions a[href$=".pdf"]');
    if (resume) {
      var r = el('a', 'sx-btn');
      r.href = resume.getAttribute('href'); r.target = '_blank'; r.rel = 'noopener';
      r.textContent = 'Resume';
      cta.appendChild(r);
    }
    head.appendChild(cta);
    brief.appendChild(head);

    // Selected work is the real #work section, shown condensed in Quick Scan (see scan-mode.css).
    return brief;
  }

  /* Second half of the brief. "How I Work" (a real, always-visible section) sits between the two halves. */
  function buildBriefB() {
    var brief = el('div', 'scan-brief scan-brief-b');
    brief.setAttribute('data-scan-only', '');
    var exp = buildExperience();
    if (exp) brief.appendChild(exp);
    brief.appendChild(buildAbout());
    return brief;
  }

  function refreshQuickScanBriefs() {
    if (!document.body || document.body.getAttribute('data-nav') !== 'home') return;
    var brief = document.querySelector('.scan-brief:not(.scan-brief-b)');
    var briefB = document.querySelector('.scan-brief-b');
    if (brief) brief.replaceWith(buildBrief());
    if (briefB) briefB.replaceWith(buildBriefB());
  }

  // Mini Eric opens the Quick Scan page too, with the same greeting as Deep Dive.
  function greeting() {
    var aside = document.querySelector('.mini-eric-banner.is-header');
    if (!aside) return null;
    var copy = aside.cloneNode(true);
    copy.setAttribute('data-static', '');
    copy.removeAttribute('data-deep-only');
    var face = copy.querySelector('.mini-eric-char');
    if (face) face.removeAttribute('title');
    return copy;
  }

  function figure(data) {
    var fig = el('figure', 'scan-figure');
    var img = el('img');
    img.src = '../assets/images/' + data.img; img.alt = data.alt; img.width = 1200; img.height = 675;
    fig.appendChild(img);
    return fig;
  }

  /* One short page per case study: the app, the problem, the outcome. */
  function buildCase(name, data) {
    var box = el('article', 'scan-case');
    box.setAttribute('data-scan-only', '');
    var back = el('a', 'scan-back', '← Home');
    back.href = '../index.html';
    var fold = el('div', 'case-fold');   // first screen: back link, cover, Mini Eric
    fold.appendChild(back);
    if (!document.querySelector('main .container > .case-fold > .case-media')) {   // no Deep Dive cover to share
      var media = figure(data);
      media.classList.add('case-media');
      fold.appendChild(media);
    }
    var hello = greeting();
    if (hello) fold.appendChild(hello);
    box.appendChild(fold);
    box.appendChild(el('h1', 'scan-name', name));
    box.appendChild(el('p', 'scan-lede', data.line));

    var card = el('dl', 'scan-card');
    var p = el('div', 'scan-card-row');
    p.appendChild(el('dt', null, 'The problem'));
    p.appendChild(el('dd', null, data.problem));
    card.appendChild(p);
    var o = el('div', 'scan-card-row');
    o.appendChild(el('dt', null, 'The outcome'));
    var dd = el('dd');
    var ul = el('ul', 'scan-metrics');
    data.metrics.forEach(function (m) {
      var li = el('li');
      li.setAttribute('data-cursor-metric', '');
      li.appendChild(el('b', null, m[0]));
      li.appendChild(el('span', null, m[1]));
      ul.appendChild(li);
    });
    dd.appendChild(ul);
    dd.appendChild(el('p', 'scan-result', data.result));
    o.appendChild(dd);
    card.appendChild(o);
    box.appendChild(card);

    var link = document.querySelector('.cs-action-row a[href^="http"]');
    if (link) {
      var cta = el('div', 'scan-cta');
      var c = link.cloneNode(true);
      c.className = 'sx-btn sx-btn-primary';
      cta.appendChild(c);
      box.appendChild(cta);
    }
    return box;
  }

  /* Quick Scan shows the very same cover as Deep Dive: one element, moved between the two views,
     so the animation or video is identical and only ever runs once. */
  var cover = null, coverHome = null;

  function placeCover() {
    var fold = document.querySelector('.scan-case .case-fold');
    if (!fold) return;
    if (!cover) {
      cover = document.querySelector('main .container > .case-fold > .case-media');
      if (!cover) return;
      coverHome = cover.parentNode;
    }
    var host = mode === SCAN ? fold : coverHome;
    if (cover.parentNode !== host) host.insertBefore(cover, host.children[1] || null);   // under the back link / breadcrumb
  }

  /* --------------------------------------------------------- tagging */
  // Quick Scan = quick reads, minimal images. Interactive replicas, covers and
  // long process sections are hidden; the summary card and outcomes stay.
  function deepOnly(n) { if (!n.hasAttribute('data-deep-only')) n.setAttribute('data-deep-only', ''); }

  function tagCaseStudy() {
    var main = document.querySelector('main');
    var name = document.body.getAttribute('data-case-study');
    if (!main || !name || !CASES[name] || main.querySelector('.scan-case')) return;
    [].slice.call(main.children).forEach(deepOnly);
    main.insertBefore(buildCase(name, CASES[name]), main.firstChild);
    placeCover();
  }

  function tagSitePages() {
    document.querySelectorAll('.mini-eric-banner').forEach(function (m) { if (!m.closest('.scan-case')) deepOnly(m); });
    var page = document.body.getAttribute('data-nav');

    if (page === 'home') {
      // The whole home page condenses into one brief.
      var wrap = document.querySelector('.sx-wrap');
      if (wrap && !document.querySelector('.scan-brief')) {
        var brief = buildBrief();
        wrap.insertBefore(brief, wrap.firstChild);
        var how = document.getElementById('how-i-work');
        var briefB = buildBriefB();
        if (how && how.parentNode === wrap) wrap.insertBefore(briefB, how.nextSibling);
        else wrap.appendChild(briefB);
      }
      // How I Work and Selected Works stay visible in both modes (Selected Works is condensed in Quick Scan); everything else condenses into the brief.
      document.querySelectorAll('.sx-hero, #experience, #contact, .sx-wrap > section:not(#how-i-work):not(#work)').forEach(deepOnly);
    } else if (page === 'about') {
      // About keeps its professional summary; the personal sections are deep-dive only.
      document.querySelectorAll('.about-section').forEach(deepOnly);
    } else if (page === 'playground') {
      // Playground keeps the Mythic Dungeon project (cover included) only.
      document.querySelectorAll('.about-section').forEach(function (s) { if (s.id !== 'lab-birthday-dungeon') deepOnly(s); });
    }
  }

  function tagMetrics() {
    document.querySelectorAll('.impact-stat, .featured-outcome-banner').forEach(function (n) {
      if (!n.hasAttribute('data-cursor-metric')) n.setAttribute('data-cursor-metric', '');
    });
  }

  function tagAll() {
    if (document.body.hasAttribute('data-case-study')) tagCaseStudy();
    tagSitePages();
    tagMetrics();
    var main = document.querySelector('main');
    if (main) {
      main.querySelectorAll('h1, h2').forEach(function (h) {
        if (!h.hasAttribute('data-section-anchor')) h.setAttribute('data-section-anchor', '');
      });
    }
  }

  /* ---------------------------------------------------- scroll anchor */
  function visible(n) { return n.getClientRects().length > 0; }

  function findAnchor() {
    var list = document.querySelectorAll('[data-section-anchor]');
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (!visible(n)) continue;
      var r = n.getBoundingClientRect();
      if (r.bottom > 0) return { node: n, top: r.top };
    }
    return null;
  }

  /* ----------------------------------------------------------- toggle */
  var toggle = null, live = null, mq = null;

  function buildToggle() {
    toggle = el('div', 'scan-toggle');
    toggle.setAttribute('role', 'group');
    toggle.setAttribute('aria-label', 'Reading mode');
    toggle.appendChild(el('span', 'scan-thumb glide-pill'));
    toggle.lastChild.setAttribute('aria-hidden', 'true');

    var a = el('a', 'sx-nav-link scan-opt');
    a.href = '#'; a.setAttribute('role', 'button');
    a.setAttribute('data-mode', SCAN);
    a.title = 'Condensed view for a quick scan';
    a.innerHTML = '<span>Quick Scan</span>';

    var b = el('a', 'sx-nav-link scan-opt');
    b.href = '#'; b.setAttribute('role', 'button');
    b.setAttribute('data-mode', DEEP);
    b.title = 'Full case studies and process';
    b.innerHTML = '<span>Deep Dive</span>';
    a.setAttribute('data-glide-id', SCAN);
    b.setAttribute('data-glide-id', DEEP);

    toggle.appendChild(a);
    toggle.appendChild(b);
    toggle.addEventListener('keydown', function (e) {
      if (e.key === ' ' && e.target.closest && e.target.closest('.scan-opt')) { e.preventDefault(); e.target.click(); }
    });
    toggle.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.scan-opt') : null;
      if (!btn) return;
      e.preventDefault();
      var next = btn.getAttribute('data-mode');
      // Quick Scan is the one-page home brief: from any other page, go there.
      if (next === SCAN && document.body.getAttribute('data-nav') !== 'home') {
        store(false, SCAN);
        var inCase = /\/case-studies\//.test(window.location.pathname);
        window.location.href = (inCase ? '../index.html' : 'index.html') + '?mode=scan&from=deep';
        return;
      }
      setMode(next);
    });

    live = el('div', 'scan-live');
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);
  }

  // Desktop: lives in the nav pill. Under 900px the nav scrolls sideways,
  // so the toggle docks as a thumb-reachable pill at the bottom of the screen.
  function place() {
    if (!toggle) return;
    var nav = document.querySelector('.sx-nav');
    // Desktop always; on phones the nav is only a toggle + Info in Quick Scan, so it sits there too.
    if (nav && (mq.matches || mode === SCAN)) {
      var info = nav.querySelector('.sx-nav-info-btn');
      toggle.setAttribute('data-placement', 'nav');
      if (toggle.parentNode !== nav) nav.insertBefore(toggle, info || null);
      document.body.classList.remove('has-scan-dock');
    } else {
      toggle.setAttribute('data-placement', 'dock');
      if (toggle.parentNode !== document.body) document.body.appendChild(toggle);
      document.body.classList.add('has-scan-dock');
    }
  }

  function syncToggle() {
    if (!toggle) return;
    toggle.setAttribute('data-mode', mode);
    toggle.querySelectorAll('.scan-opt').forEach(function (b) {
      var on = b.getAttribute('data-mode') === mode;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-active', on);
    });
  }

  /* ---------------------------------------------------- sliding pill */
  // Same motion as the How I Work toggle. The last selection is remembered, so the pill
  // also slides after a full page load or when the toggle moves between nav and dock.
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var navPill = null;

  function put(pill, item) {
    pill.style.width = item.offsetWidth + 'px';
    pill.style.height = item.offsetHeight + 'px';
    pill.style.transform = 'translate(' + item.offsetLeft + 'px, ' + item.offsetTop + 'px)';
  }

  function glide(box, pill, item, key) {
    var on = !!(item && item.offsetWidth);
    box.classList.toggle('has-glide', on);
    if (!on) { pill.classList.remove('is-on'); return; }
    var id = item.getAttribute('data-glide-id');
    var last = lastSeen[key];
    lastSeen[key] = id;
    var from = last && last !== id ? box.querySelector('[data-glide-id="' + last + '"]') : null;
    if (from && from.offsetWidth && !still.matches) {
      pill.classList.add('no-anim', 'is-on');
      put(pill, from);
      pill.glideTo = item;
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          pill.classList.remove('no-anim');
          if (pill.glideTo) put(pill, pill.glideTo);
          pill.glideTo = null;
        });
      });
      return;
    }
    if (pill.glideTo) { pill.glideTo = item; return; }   // a slide is about to start
    if (!pill.classList.contains('is-on')) {
      pill.classList.add('no-anim', 'is-on');
      put(pill, item);
      void pill.offsetWidth;
      pill.classList.remove('no-anim');
    } else {
      put(pill, item);
    }
  }

  function syncPills() {
    if (!toggle) return;
    glide(toggle, toggle.querySelector('.glide-pill'), toggle.querySelector('.scan-opt.is-active'), 'mode');
    var nav = document.querySelector('.sx-nav');
    if (nav && navPill) glide(nav, navPill, nav.querySelector(':scope > a.is-active[data-glide-id]'), 'page');
  }

  function buildPills() {
    var nav = document.querySelector('.sx-nav');
    var links = [].slice.call(nav.querySelectorAll(':scope > a.sx-nav-link'));
    links.forEach(function (a) { a.setAttribute('data-glide-id', a.getAttribute('href').split(/[?#]/)[0].replace(/^.*\//, '')); });
    navPill = el('span', 'glide-pill');
    navPill.setAttribute('aria-hidden', 'true');
    navPill.setAttribute('data-xray-ignore', '');
    nav.insertBefore(navPill, nav.firstChild);
    syncPills();
    // Web fonts, the X-Ray button and breakpoints all resize the nav: follow them.
    if ('ResizeObserver' in window) {
      var watch = new ResizeObserver(syncPills);
      [nav, toggle].concat(links, [].slice.call(toggle.querySelectorAll('.scan-opt'))).forEach(function (n) { watch.observe(n); });
    }
    window.addEventListener('load', syncPills);
  }

  /* ------------------------------------------------------- mode switch */
  function setMode(next, quiet) {
    if (next !== SCAN && next !== DEEP) return;
    if (next === SCAN) refreshQuickScanBriefs();
    if (next === mode && root.getAttribute('data-view-mode') === next) { syncToggle(); return; }

    var anchor = findAnchor();
    mode = next;
    store(false, mode);
    root.setAttribute('data-view-mode', mode);
    if (document.body) document.body.setAttribute('data-view-mode', mode);
    syncToggle();
    place();
    placeCover();
    syncPills();

    // Keep the reader's place: re-anchor to the same heading after reflow.
    if (anchor && visible(anchor.node)) {
      var delta = anchor.node.getBoundingClientRect().top - anchor.top;
      if (delta) window.scrollTo({ top: window.pageYOffset + delta, behavior: 'instant' });
    }

    if (!quiet) {
      root.classList.add('scan-switching');
      window.setTimeout(function () { root.classList.remove('scan-switching'); }, 360);
      if (live) live.textContent = mode === SCAN ? 'Quick scan view on' : 'Deep dive view on';
    }
    window.dispatchEvent(new CustomEvent('viewmodechange', { detail: { mode: mode } }));
  }

  /* --------------------------------------------------------------- init */
  function init() {
    try { tagAll(); } catch (e) { /* never block the page on tagging */ }
    document.body.setAttribute('data-view-mode', mode);

    if (document.querySelector('.sx-nav')) {       // 404 has no nav: no toggle
      mq = window.matchMedia('(min-width: 900px)');
      buildToggle();
      place();
      syncToggle();
      buildPills();
      var relayout = function () { place(); syncPills(); };
      if (mq.addEventListener) mq.addEventListener('change', relayout);
      else if (mq.addListener) mq.addListener(relayout);
    }

    root.removeAttribute('data-scan-pending');
    window.dispatchEvent(new CustomEvent('viewmodechange', { detail: { mode: mode } }));
  }

  /* New tabs do not reliably inherit sessionStorage, so internal page links carry the current mode with them. */
  function carryMode(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.getAttribute('href').charAt(0) === '#') return;
    try {
      var url = new URL(a.href);
      if (url.origin !== window.location.origin || !/(\.html|\/)$/.test(url.pathname) || /\/mambo-database\//.test(url.pathname)) return;
      // A mode written into the link itself ("Read the case study") wins over the current one.
      if (url.searchParams.has('mode') && !a.hasAttribute('data-mode-carried')) return;
      url.searchParams.set('mode', mode === SCAN ? 'scan' : 'deep');
      a.setAttribute('data-mode-carried', '');
      a.href = url.href;
    } catch (err) { /* leave the link as it is */ }
  }
  ['pointerdown', 'keydown', 'contextmenu', 'click'].forEach(function (type) {
    document.addEventListener(type, carryMode, true);
  });

  // A page restored by the Back button keeps its old view; bring it up to the latest choice.
  window.addEventListener('pageshow', function (e) {
    var s = e.persisted ? store(true) : null;
    if (s) setMode(s, true);
  });

  window.PortfolioScan = {
    setMode: function (m) { setMode(m); },
    getMode: function () { return mode; },
    toggle: function () { setMode(mode === SCAN ? DEEP : SCAN); }
  };

  /* Cover videos: play only while visible; reduced motion keeps the still poster. */
  function coverVideos() {
    var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var vids = [].slice.call(document.querySelectorAll('video.featured-card-img, video.scan-thumb-img, video[data-play-in-view]'));
    if (!vids.length) return;
    var saver = navigator.connection && navigator.connection.saveData;
    if (rm || saver) { vids.forEach(function (v) { v.pause(); }); return; }   // poster stays
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var p = e.target.play && (e.isIntersecting ? e.target.play() : e.target.pause()); if (p && p.catch) p.catch(function () {}); });
    }, { threshold: 0.25 });
    vids.forEach(function (v) { if (!v.dataset.watched) { v.dataset.watched = '1'; io.observe(v); } });
  }
  window.addEventListener('viewmodechange', function () { window.setTimeout(coverVideos, 60); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { window.setTimeout(coverVideos, 200); });
  else window.setTimeout(coverVideos, 200);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
