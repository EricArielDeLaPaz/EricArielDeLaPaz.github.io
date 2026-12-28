/**
 * Loads the animated card/case demos only when one is about to be seen.
 * Markup: <div class="stageshow-mount" data-lazy="NAME">
 *         <link rel="stylesheet" href="..." media="print" onload="this.media='all'"
 *               data-demo-css="NAME" data-js="...">
 * The stylesheet loads without blocking paint and keeps its place in <head>;
 * only the heavy script waits until the demo is near the screen.
 * With Data Saver / 2G, a demo that has a still image keeps the still.
 */
(function () {
  'use strict';
  var mounts = [].slice.call(document.querySelectorAll('.stageshow-mount[data-lazy]'));
  if (!mounts.length) return;
  var net = navigator.connection || {};
  var lowData = !!net.saveData || /(^|-)2g$/.test(net.effectiveType || '');
  var started = {};

  function hasStill(m) {
    return !!m.parentElement.querySelector('img[class*="fallback"], .sx-cover-fallback');
  }

  function load(name) {
    if (started[name]) return;
    started[name] = true;
    var link = document.querySelector('link[data-demo-css="' + name + '"]');
    if (!link) return;
    link.media = 'all';   // styles first, even if a font inside them never arrived
    var s = document.createElement('script');
    s.src = link.getAttribute('data-js');
    s.async = true;
    document.body.appendChild(s);
  }

  var wanted = mounts.filter(function (m) { return !(lowData && hasStill(m)); });
  if (!('IntersectionObserver' in window)) {
    wanted.forEach(function (m) { load(m.getAttribute('data-lazy')); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var name = e.target.getAttribute('data-lazy');
      // Let the page paint and settle first, then fetch the demo.
      var go = function () { load(name); };
      var idle = function () { window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 1500 }) : window.setTimeout(go, 200); };
      if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
    });
  }, { rootMargin: '300px 0px' });
  wanted.forEach(function (m) { io.observe(m); });
})();
