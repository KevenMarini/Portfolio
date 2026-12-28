/* ==========================================================================
   PAGE LOADER 3D — Theme-matched 3D Gyro + Cube cycling phrase overlay
   - Always shows "Welcome, Guest" until the visitor actually enters a name
   - Dynamically colored to match each destination page's exact 3D act theme
   - Dismisses cleanly on 'portfolio:data-loaded' from fetchData()'s finally block
   ========================================================================== */
(function () {
  'use strict';

  var el = document.getElementById('page-preloader-3d');
  if (!el) return;

  var path = window.location.pathname.toLowerCase();
  var themes = [
    { match: 'about',       hex: '#34d399', rgb: '52, 211, 153',  label: 'ABOUT' },
    { match: 'project',     hex: '#4f8eff', rgb: '79, 142, 255',  label: 'PROJECTS' },
    { match: 'skill',       hex: '#5bdcff', rgb: '91, 220, 255',  label: 'TOOLKIT' },
    { match: 'education',   hex: '#f59e0b', rgb: '245, 158, 11',  label: 'ACADEMICS' },
    { match: 'achievement', hex: '#818cf8', rgb: '129, 140, 248', label: 'ACHIEVEMENTS' },
    { match: 'announc',     hex: '#818cf8', rgb: '129, 140, 248', label: 'ANNOUNCEMENTS' },
    { match: 'certif',      hex: '#93c5fd', rgb: '147, 197, 253', label: 'CREDENTIALS' },
    { match: 'resume',      hex: '#93c5fd', rgb: '147, 197, 253', label: 'RESUME' },
    { match: 'contact',     hex: '#ffb45e', rgb: '255, 180, 94',  label: 'CONTACT' },
  ];
  var theme = { hex: '#ffb45e', rgb: '255, 180, 94', label: 'PORTFOLIO' };
  for (var i = 0; i < themes.length; i++) {
    if (path.indexOf(themes[i].match) !== -1) {
      theme = themes[i];
      break;
    }
  }

  el.style.setProperty('--pl-accent', theme.hex);
  el.style.setProperty('--pl-rgb', theme.rgb);
  el.style.background =
    'radial-gradient(ellipse 78% 68% at 50% 45%, rgba(' + theme.rgb + ', 0.16) 0%, #070709 68%)';

  var msgEl = el.querySelector('.pl-msg');
  var subEl = el.querySelector('.pl-sub');
  if (subEl) subEl.textContent = 'LOADING ' + theme.label;

  var startTime = Date.now();
  var MIN_SHOW_MS = 1050;
  var MAX_WAIT_MS = 6000;

  // Show "Page Loading..." initially (or "Welcome, <Name>" only once they enter a name)
  var firstMsg = 'Page Loading...';
  try {
    var raw = localStorage.getItem('visitorAuth');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed.name === 'string' && parsed.name.trim() !== '') {
        firstMsg = 'Welcome, ' + parsed.name.trim();
      }
    }
  } catch (e) {}

  var messages = [
    firstMsg,
    'Just a min...',
    'Setting up your experience...',
    'Loading ' + theme.label.toLowerCase() + '...',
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
  }, 1200);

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
      var hero = document.querySelector('.hero');
      if (hero) {
        setTimeout(function () {
          hero.classList.add('hero-entered');
        }, 120);
      }
      window.dispatchEvent(new CustomEvent('portfolio:loader-done'));
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 650);
    }, wait);
  }

  window.addEventListener('portfolio:data-loaded', function () {
    requestAnimationFrame(function () {
      dismiss(true);
    });
  }, { once: true });

  setTimeout(function () {
    dismiss(false);
  }, MAX_WAIT_MS);
})();
