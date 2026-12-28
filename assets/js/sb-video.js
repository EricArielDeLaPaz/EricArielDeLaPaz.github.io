/**
 * Study Buddy showcase videos: play while on screen, with a pause button.
 * Under prefers-reduced-motion they stay on the first frame (the #t=0.001
 * source fragment) until the visitor presses Play.
 * To update a recording, overwrite the matching .mp4 in assets/video/.
 */
/* Runs on DOMContentLoaded, after scan-mode.js has built the Quick Scan copy. */
document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.sbv').forEach(function (fig) {
    var v = fig.querySelector('video'), btn = fig.querySelector('.sbv-toggle');
    var stopped = reduce, onScreen = false;
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); v.load(); }

    function label() {
      var paused = v.paused;
      btn.textContent = paused ? 'Play' : 'Pause';
      btn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    }
    function play() { var p = v.play(); if (p && p.catch) p.catch(label); }
    function ready() { btn.hidden = false; label(); }

    if (v.readyState >= 1) ready(); else v.addEventListener('loadedmetadata', ready);
    v.addEventListener('play', label);
    v.addEventListener('pause', label);
    if (!('IntersectionObserver' in window)) { v.preload = 'metadata'; v.load(); }
    btn.addEventListener('click', function () {
      stopped = !v.paused;
      if (stopped) v.pause(); else play();
    });

    // Switching Quick Scan / Deep Dive moves the cover, which pauses it: resume if it is on screen.
    window.addEventListener('viewmodechange', function () {
      window.setTimeout(function () {
        var r = v.getBoundingClientRect();
        if (!stopped && r.height && r.top < window.innerHeight && r.bottom > 0) play();
      }, 60);
    });

    if ('IntersectionObserver' in window) {
      // Fetch the first frame only when the video is close; nothing downloads before that.
      new IntersectionObserver(function (entries, near) {
        if (!entries[0].isIntersecting) return;
        near.disconnect();
        if (v.readyState === 0 && v.paused) { v.preload = 'metadata'; v.load(); }
      }, { rootMargin: '600px 0px' }).observe(v);
      if (navigator.connection && navigator.connection.saveData) stopped = true;
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (!onScreen) v.pause(); else if (!stopped) play();
      }, { threshold: 0.25 }).observe(v);
    }
  });
});
