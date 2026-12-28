/* ==========================================================================
   BOOT GATE — Eliminates flash of old/static content before data & 3D ready.
   Loads synchronously in <head> before script.js executes /api/data.
   ========================================================================== */
(function () {
  'use strict';

  var path = window.location.pathname.toLowerCase();
  if (path.includes('admin') || path.includes('auth') || path === '/' || path.endsWith('/index.html')) {
    return;
  }

  document.documentElement.classList.add('boot-pending');

  var apiSettled = false;
  var domReady = false;
  var revealed = false;

  // Intercept /api/data BEFORE script.js calls fetch()
  if (typeof window.fetch === 'function') {
    var origFetch = window.fetch.bind(window);
    window.fetch = function () {
      var args = arguments;
      var url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
      var isData = url.indexOf('/api/data') !== -1;
      var p = origFetch.apply(window, args);
      if (isData) {
        p.then(function () {
          setTimeout(function () { apiSettled = true; tryReveal(); }, 180);
        }).catch(function () {
          apiSettled = true; tryReveal();
        });
      }
      return p;
    };
  }

  function revealPage() {
    if (revealed) return;
    revealed = true;
    document.documentElement.classList.remove('boot-pending');
    document.documentElement.classList.add('boot-done');
    var curtain = document.getElementById('site-boot-loader');
    if (curtain) {
      curtain.classList.add('is-hidden');
      setTimeout(function () {
        if (curtain.parentNode) curtain.parentNode.removeChild(curtain);
      }, 650);
    }
    window.dispatchEvent(new CustomEvent('portfolio:ready'));
  }

  function tryReveal() {
    if (!domReady) return;
    if (apiSettled) {
      requestAnimationFrame(function () {
        requestAnimationFrame(revealPage);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    domReady = true;
    // Inject sleek matching obsidian-amber loading curtain if not already present
    if (!document.getElementById('site-boot-loader')) {
      var el = document.createElement('div');
      el.id = 'site-boot-loader';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML =
        '<div class="boot-chip-wrap">' +
          '<div class="boot-chip-ring"></div>' +
          '<span class="boot-chip-code">KM</span>' +
        '</div>' +
        '<span class="boot-chip-label">LOADING PORTFOLIO</span>';
      document.body.prepend(el);
    }
    tryReveal();
  });

  // Safety fallback (e.g., offline or static preview where /api/data returns 404)
  setTimeout(function () {
    apiSettled = true;
    domReady = true;
    revealPage();
  }, 2400);
})();
