/* ==========================================================================
   PAGE LOADER 3D — Clean obsidian & amber-gold cycling phrase overlay
   Dismisses cleanly when script.js dispatches 'portfolio:data-loaded'
   (inside fetchData()'s finally block) — NO fetch wrapping, NO res.clone().
   ========================================================================== */
(function () {
  'use strict';

  var el = document.getElementById('page-preloader-3d');
  if (!el) return;

  var msgEl = el.querySelector('.pl-msg');
  var subEl = el.querySelector('.pl-sub');
  var startTime = Date.now();
  var MIN_SHOW_MS = 900;   // Brief smooth beat so it feels intentional, never flickery
  var MAX_WAIT_MS = 6000;  // Failsafe so slow networks can never trap the visitor

  var visitorName = 'Guest';
  try {
    var raw = localStorage.getItem('visitorAuth');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.name && parsed.name.trim()) {
        visitorName = parsed.name.trim();
      }
    }
  } catch (e) {}

  var messages = [
    'Welcome, ' + visitorName,
    'Just a min...',
    'Setting up your experience...',
    'Loading portfolio data...',
    'Almost there...',
  ];

  var idx = 0;
  if (msgEl) msgEl.textContent = messages[0];

  var interval = setInterval(function () {
    idx++;
    if (idx >= messages.length) {
      clearInterval(interval);
      return;
    }
    if (!msgEl) return;
    msgEl.classList.add('is-swapping');
    setTimeout(function () {
      msgEl.textContent = messages[idx];
      msgEl.classList.remove('is-swapping');
    }, 240);
  }, 1250);

  var dismissed = false;
  function dismiss(isReady) {
    if (dismissed) return;
    dismissed = true;
    clearInterval(interval);
    if (subEl && isReady) subEl.textContent = 'READY';
    var elapsed = Date.now() - startTime;
    var wait = Math.max(0, MIN_SHOW_MS - elapsed);
    setTimeout(function () {
      el.classList.add('is-hidden');
      // Kick off the staggered Hero display animation right as the loader fades away!
      var hero = document.querySelector('.hero');
      if (hero) {
        setTimeout(function () {
          hero.classList.add('hero-entered');
        }, 120);
      }
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 650);
    }, wait);
  }

  window.addEventListener('portfolio:data-loaded', function () {
    // Wait one animation frame after DOM updates so rendered cards are painted behind curtain
    requestAnimationFrame(function () {
      dismiss(true);
    });
  }, { once: true });

  // Safety timeout (never get stuck forever)
  setTimeout(function () {
    dismiss(false);
  }, MAX_WAIT_MS);
})();
