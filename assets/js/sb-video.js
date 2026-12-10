/**
 * Study Buddy showcase videos: play while on screen, pause button, and a still
 * poster under prefers-reduced-motion. To add a recording, overwrite the
 * matching .mp4, .webm and .webp in assets/video/. No code changes needed.
 * Clips under 1.5s are treated as still placeholders (no button).
 */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.sbv').forEach(function (fig) {
    var v = fig.querySelector('video'), btn = fig.querySelector('.sbv-toggle');
    var stopped = reduce, onScreen = false;
    if (reduce) { v.removeAttribute('autoplay'); v.preload = 'metadata'; v.pause(); v.load(); }

    function label() {
      var paused = v.paused;
      btn.textContent = paused ? 'Play' : 'Pause';
      btn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    }
    function play() { var p = v.play(); if (p && p.catch) p.catch(label); }
    function ready() { if (v.duration >= 1.5) { btn.hidden = false; label(); } }

    if (v.readyState >= 1) ready(); else v.addEventListener('loadedmetadata', ready);
    v.addEventListener('play', label);
    v.addEventListener('pause', label);
    btn.addEventListener('click', function () {
      stopped = !v.paused;
      if (stopped) v.pause(); else play();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (!onScreen) v.pause(); else if (!stopped) play();
      }, { threshold: 0.25 }).observe(v);
    }
  });
})();
