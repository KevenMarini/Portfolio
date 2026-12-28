/* ==========================================================================
   BOOT GATE v2 — Instant visible chip loader until /api/data hydrates DOM.
   - Never shows a blank black screen (HTML element sits at top of <body>)
   - Waits for /api/data response body + DOM render before fading out
   - Fast reveal on static preview / 404; safe 8s cap for Vercel cold starts
   ========================================================================== */
(function () {
  'use strict';

  var path = window.location.pathname.toLowerCase();
  if (path.includes('admin') || path.includes('auth') || path === '/' || path.endsWith('/index.html')) {
    return;
  }

  document.documentElement.classList.add('boot-pending');

  var apiStarted = false;
  var apiDone = false;
  var domReady = false;
  var revealed = false;

  function setStatus(text) {
    var el = document.getElementById('boot-chip-status');
    if (el) el.textContent = text;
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

  function finishApi(fast) {
    if (apiDone) return;
    apiDone = true;
    setStatus(fast ? 'OPENING PORTFOLIO...' : 'READY');
    setTimeout(tryReveal, fast ? 220 : 280);
  }

  function tryReveal() {
    if (!domReady || !apiDone) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(revealPage);
    });
  }

  // Intercept /api/data BEFORE script.js calls fetch()
  if (typeof window.fetch === 'function') {
    var origFetch = window.fetch.bind(window);
    window.fetch = function () {
      var args = arguments;
      var url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
      var isData = url.indexOf('/api/data') !== -1;
      if (isData) {
        apiStarted = true;
        setStatus('LOADING DATA...');
      }
      var p = origFetch.apply(window, args);
      if (isData) {
        p.then(function (res) {
          if (!res || !res.ok) {
            // Static preview / 404 — reveal quickly with fallback UI
            finishApi(true);
            return;
          }
          // Wait until response body finishes reading so script.js renders real data first
          try {
            res.clone().text().then(function () {
              // Give script.js one tick to paint hydrated DOM before fading curtain
              setTimeout(function () { finishApi(false); }, 180);
            }).catch(function () {
              setTimeout(function () { finishApi(false); }, 250);
            });
          } catch (e) {
            setTimeout(function () { finishApi(false); }, 250);
          }
        }).catch(function () {
          finishApi(true);
        });
      }
      return p;
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    domReady = true;
    // If no /api/data request fired shortly after DOMContentLoaded, reveal cleanly
    setTimeout(function () {
      if (!apiStarted && !apiDone) finishApi(true);
    }, 650);
    tryReveal();
  });

  // Safety cap for slow Vercel Postgres cold starts — never trap the user forever
  setTimeout(function () {
    apiDone = true;
    domReady = true;
    revealPage();
  }, 8000);
})();
