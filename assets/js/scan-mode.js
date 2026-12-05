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
  root.setAttribute('data-view-mode', mode);
  // Hide <main> until tagging is done so scan loads never flash the long page.
  if (mode === SCAN) root.setAttribute('data-scan-pending', '');
  window.setTimeout(function () { root.removeAttribute('data-scan-pending'); }, 1500);

  /* ------------------------------------------------------ quick facts */
  // Every line restates something already on the page it summarises.
  var CASES = {
    'Study Buddy': {
      line: 'A desktop focus companion, shipped on 3 operating systems.',
      img: 'study-buddy.png',
      alt: 'Study Buddy desktop focus companion',
      problem: 'I kept drifting to YouTube mid-study and wanted gentle help with focus and breaks, not a screen lock.',
      result: 'Working installers for Windows, Mac and Linux, used daily to find edge cases.',
      metrics: [['~14 hrs', 'build time'], ['40+', 'commits'], ['3', 'OS installers']]
    },
    'SecureID': {
      line: 'One token system for a mobile ID flow and an analyst dashboard.',
      img: 'secureid.png',
      alt: 'SecureID identity verification platform',
      problem: 'The first analyst screen showed every action at once, slowing edge-case review, while end users needed one calm job per screen.',
      result: 'Review cut to three actions (Reject, Escalate, Approve) on one shared system.',
      metrics: [['2', 'interfaces'], ['3', 'review actions'], ['4', 'personas']]
    },
    'DevTective': {
      line: 'A gamified coding-education concept that treats every bug as a case.',
      img: 'devtective.png',
      alt: 'DevTective gamified coding education app',
      problem: '5–15% of people who start a free coding course never finish it.',
      result: 'Three personas and hi-fi wireframes, ready for usability testing.',
      metrics: [['5–15%', 'never finish'], ['3', 'personas'], ['Hi-fi', 'wireframes']]
    },
    'Vextaro': {
      line: 'A luxury formalwear rental app with a fit-confirmation step.',
      img: 'vextaro.png',
      alt: 'Vextaro formalwear rental app',
      problem: "Renters can't try garments on before they ship, so fit uncertainty blocks booking.",
      result: 'A fit-confirmation checkpoint in booking; all 15 WCAG 2.2 AA checks pass.',
      metrics: [['15/15', 'WCAG AA checks'], ['7', 'IA sections'], ['35', 'component variants']]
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
      c.classList.remove('sx-btn-primary');
      wrap.appendChild(c);
    });
    var first = wrap.querySelector('a');
    if (first) first.classList.add('sx-btn-primary');
  }

  function projectRow(o) {
    var li = el('li');
    var a = el('a', 'scan-work-row');
    a.href = o.href;
    if (o.external) { a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('data-cursor-label', 'Open Website'); }
    var thumb;
    if (o.video && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Live screen recording of the site; the poster shows until it loads.
      thumb = el('video', 'scan-thumb-img');
      thumb.poster = o.img; thumb.muted = true; thumb.loop = true; thumb.autoplay = true;
      thumb.setAttribute('muted', ''); thumb.setAttribute('playsinline', ''); thumb.setAttribute('aria-label', o.alt);
      thumb.preload = 'metadata';
      o.video.forEach(function (v) { var src = el('source'); src.src = v[0]; src.type = v[1]; thumb.appendChild(src); });
    } else {
      thumb = el('img', 'scan-thumb-img');
      thumb.src = o.img; thumb.alt = o.alt; thumb.loading = 'lazy';
    }
    thumb.width = 160; thumb.height = 90;
    if (o.slug) thumb.classList.add('is-' + o.slug);
    a.appendChild(thumb);
    var main = el('div', 'scan-work-main');
    main.appendChild(el('h3', null, o.title));
    main.appendChild(el('p', null, o.line));
    a.appendChild(main);
    var arrow = el('span', 'scan-arrow', o.external ? '↗' : '→');
    arrow.setAttribute('aria-hidden', 'true');
    a.appendChild(arrow);
    li.appendChild(a);
    return li;
  }


  /* Experience: the very same cards as Deep Dive (copied, so they can never drift). */
  function buildExperience() {
    var cards = [].slice.call(document.querySelectorAll('#experience .exp-row-card'));
    if (!cards.length) return null;
    var block = section(txt('#experience-title') || 'Experience');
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
    img.src = 'assets/images/mini-eric-thumbsup.png'; img.alt = 'Mini Eric chibi avatar'; img.width = 80; img.height = 120;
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
    cloneLinks([].slice.call(document.querySelectorAll('.sx-hero .sx-cta a')), cta);
    head.appendChild(cta);
    brief.appendChild(head);

    var work = section('Selected work');
    var list = el('ul', 'scan-work');
    list.appendChild(projectRow({ title: 'Mambo Database', line: '4,000+ tested token hierarchies, font pairings and prompts.',
      img: 'assets/images/mambo-tour-poster.jpg', alt: 'Mambo Database site tour', slug: 'mambo', video: [['assets/video/mambo-tour.webm', 'video/webm'], ['assets/video/mambo-tour.mp4', 'video/mp4']], href: MAMBO_URL, external: true }));
    [['Study Buddy', 'study-buddy'], ['SecureID', 'secureid'], ['Vextaro', 'vextaro']].forEach(function (p) {
      var c = CASES[p[0]];
      list.appendChild(projectRow({ title: p[0], line: c.line, img: 'assets/images/' + (p[1] === 'study-buddy' ? 'study-buddy-scan.jpg' : c.img), alt: c.alt, slug: p[1], href: 'case-studies/' + p[1] + '.html' }));
    });
    work.appendChild(list);
    brief.appendChild(work);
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
    box.appendChild(back);
    box.appendChild(figure(data));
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
  }

  function tagSitePages() {
    document.querySelectorAll('.mini-eric-banner').forEach(deepOnly);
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
      // How I Work stays visible in both modes; everything else condenses into the brief.
      document.querySelectorAll('.sx-hero, #work, #experience, #contact, .sx-wrap > section:not(#how-i-work)').forEach(deepOnly);
    } else if (page === 'about') {
      // About keeps its professional summary; the personal sections are deep-dive only.
      document.querySelectorAll('.about-section').forEach(deepOnly);
    } else if (page === 'playground') {
      // Playground keeps Mambo Database only.
      document.querySelectorAll('.about-section').forEach(function (s) { if (s.id !== 'lab-ai-teaser') deepOnly(s); });
      document.querySelectorAll('#lab-ai-teaser .sb-showcase-frame').forEach(deepOnly);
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

  var BOLT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>';

  function buildToggle() {
    toggle = el('div', 'scan-toggle');
    toggle.setAttribute('role', 'group');
    toggle.setAttribute('aria-label', 'Reading mode');
    toggle.setAttribute('data-xray-ignore', '');
    toggle.appendChild(el('span', 'scan-thumb'));
    toggle.lastChild.setAttribute('aria-hidden', 'true');

    var a = el('a', 'sx-nav-link scan-opt');
    a.href = '#'; a.setAttribute('role', 'button');
    a.setAttribute('data-mode', SCAN);
    a.title = 'Condensed view for a quick scan';
    a.innerHTML = BOLT + '<span>Quick Scan</span>';

    var b = el('a', 'sx-nav-link scan-opt');
    b.href = '#'; b.setAttribute('role', 'button');
    b.setAttribute('data-mode', DEEP);
    b.title = 'Full case studies and process';
    b.innerHTML = '<span>Deep Dive</span>';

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
        window.location.href = (inCase ? '../index.html' : 'index.html') + '?mode=scan';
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

  /* ------------------------------------------------------- mode switch */
  function setMode(next, quiet) {
    if (next !== SCAN && next !== DEEP) return;
    if (next === mode && root.getAttribute('data-view-mode') === next) { syncToggle(); return; }

    var anchor = findAnchor();
    mode = next;
    store(false, mode);
    root.setAttribute('data-view-mode', mode);
    if (document.body) document.body.setAttribute('data-view-mode', mode);
    syncToggle();
    place();

    // Keep the reader's place: re-anchor to the same heading after reflow.
    if (anchor && visible(anchor.node)) {
      var delta = anchor.node.getBoundingClientRect().top - anchor.top;
      if (delta) window.scrollTo({ top: window.pageYOffset + delta, behavior: 'instant' });
    }

    if (!quiet) {
      root.classList.add('scan-switching');
      window.setTimeout(function () { root.classList.remove('scan-switching'); }, 360);
      if (toggle) {
        toggle.classList.remove('is-pulse');
        void toggle.offsetWidth;                  // restart the pulse
        toggle.classList.add('is-pulse');
      }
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
      if (mq.addEventListener) mq.addEventListener('change', place);
      else if (mq.addListener) mq.addListener(place);
    }

    root.removeAttribute('data-scan-pending');
    window.dispatchEvent(new CustomEvent('viewmodechange', { detail: { mode: mode } }));
  }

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
    if (rm) { vids.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); }); return; }
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var p = e.target.play && (e.isIntersecting ? e.target.play() : e.target.pause()); if (p && p.catch) p.catch(function () {}); });
    }, { threshold: 0.25 });
    vids.forEach(function (v) { io.observe(v); });
  }
  window.addEventListener('viewmodechange', function () { window.setTimeout(coverVideos, 60); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { window.setTimeout(coverVideos, 200); });
  else window.setTimeout(coverVideos, 200);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
