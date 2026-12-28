/* ==========================================================================
   CHIP ACTIVATION ENTRY LOADER (index.html)
   Matches the Obsidian & Warm Amber-Gold (#ffb45e) Cinematic Prism theme:
   1. A 3D dark silicon chip (KM-01) descends cleanly into a gold socket
   2. On lock, an amber shockwave & circuit traces radiate outward
   3. The chip activates and "KEVEN MARINI" reveals smoothly -> /home
   ========================================================================== */
(function () {
  'use strict';

  const stage = document.getElementById('chip-stage');
  const canvas = document.getElementById('chip-trace-canvas');
  const skipBtn = document.getElementById('chip-skip');
  const overlay = document.getElementById('page-transition');
  const statusEl = document.getElementById('chip-status');

  if (!stage || !canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, dpr = 1;
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Build orthogonal circuit traces radiating from the central chip socket
  const tracePaths = [];
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, 1], [1, -1], [-1, -1],
  ];
  for (let i = 0; i < 24; i++) {
    const baseDir = dirs[i % dirs.length];
    const spread = (Math.floor(i / dirs.length) - 1) * 28;
    const isHoriz = Math.abs(baseDir[0]) >= Math.abs(baseDir[1]);
    tracePaths.push({
      dx: baseDir[0],
      dy: baseDir[1],
      spread,
      isHoriz,
      len: 0.24 + (i % 4) * 0.085,
      bend: 0.38 + (i % 3) * 0.12,
      delay: (i % 6) * 0.06,
    });
  }

  // Soft warm amber floating dust motes
  const motes = [];
  for (let i = 0; i < 55; i++) {
    motes.push({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.8 + 0.5,
      vy: -(Math.random() * 0.00018 + 0.00005),
      a: Math.random() * 0.45 + 0.12,
      ph: Math.random() * Math.PI * 2,
    });
  }

  let phase = 0; // 0: descending, 1: locked & activating, 2: name reveal
  let shockwave = 0;
  let traceProg = 0;
  let leaving = false;
  const start = performance.now();

  function goHome() {
    if (leaving) return;
    leaving = true;
    stage.classList.add('phase-exit');
    if (overlay) overlay.classList.add('active');
    setTimeout(() => {
      window.location.href = '/home';
    }, 600);
  }

  if (skipBtn) skipBtn.addEventListener('click', goHome);

  function frame(now) {
    const elapsed = (now - start) / 1000;
    const cx = W * 0.5;
    const cy = H * 0.46;

    // Phase timeline
    if (elapsed >= 1.15 && phase < 1) {
      phase = 1;
      stage.classList.add('phase-seated');
      if (statusEl) statusEl.textContent = 'POWERING ON • ACTIVATING SYSTEM';
    }
    if (elapsed >= 2.25 && phase < 2) {
      phase = 2;
      stage.classList.add('phase-name');
      if (statusEl) statusEl.textContent = 'SYSTEM ACTIVE';
    }
    if (elapsed >= 4.25 && !leaving) {
      goHome();
    }

    if (phase >= 1) {
      shockwave = Math.min(1, shockwave + 0.022);
      traceProg = Math.min(1.4, traceProg + 0.018);
    }

    ctx.clearRect(0, 0, W, H);

    // Subtle warm diagonal volumetric rays matching the site theme
    const rayGrad = ctx.createLinearGradient(W * 0.15, 0, W * 0.72, H);
    rayGrad.addColorStop(0, `rgba(255, 180, 94, ${phase >= 1 ? 0.085 : 0.045})`);
    rayGrad.addColorStop(0.5, 'rgba(217, 130, 54, 0.025)');
    rayGrad.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(W * 0.05, 0);
    ctx.lineTo(W * 0.42, 0);
    ctx.lineTo(W * 0.85, H);
    ctx.lineTo(W * 0.35, H);
    ctx.closePath();
    ctx.fill();

    // Soft center ambient spotlight (zero hard circular edge)
    const glowR = Math.max(W, H) * 0.65;
    const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
    spot.addColorStop(0, `rgba(255, 180, 94, ${phase >= 1 ? 0.16 : 0.06})`);
    spot.addColorStop(0.35, 'rgba(217, 130, 54, 0.045)');
    spot.addColorStop(0.7, 'rgba(217, 130, 54, 0.01)');
    spot.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    // Ambient warm amber motes
    for (const m of motes) {
      m.y += m.vy * (phase >= 1 ? 2.2 : 1);
      if (m.y < -0.02) m.y = 1.02;
      const tw = 0.6 + 0.4 * Math.sin(elapsed * 2 + m.ph);
      ctx.fillStyle = `rgba(255, 198, 130, ${m.a * tw})`;
      ctx.beginPath();
      ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Circuit traces lighting outward once the chip locks in
    const maxSpan = Math.min(W, H) * 0.62;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const tr of tracePaths) {
      const p = Math.max(0, Math.min(1, traceProg - tr.delay));
      const len = maxSpan * tr.len * 1.45;
      const sx = cx + (tr.isHoriz ? tr.dx * 78 : tr.spread);
      const sy = cy + (tr.isHoriz ? tr.spread : tr.dy * 78);
      const midX = sx + tr.dx * len * tr.bend;
      const midY = sy + tr.dy * len * tr.bend;
      const ex = midX + (tr.isHoriz ? tr.dx * len * (1 - tr.bend) : tr.spread * 0.5);
      const ey = midY + (tr.isHoriz ? tr.spread * 0.5 : tr.dy * len * (1 - tr.bend));

      // Dim etched copper trace (always subtly visible)
      ctx.strokeStyle = 'rgba(255, 180, 94, 0.09)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(midX, midY);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Energized glowing pulse wave on activation
      if (p > 0) {
        const px1 = sx + (midX - sx) * Math.min(1, p * 2);
        const py1 = sy + (midY - sy) * Math.min(1, p * 2);
        ctx.strokeStyle = `rgba(255, 190, 108, ${0.25 + (1 - p * 0.4) * 0.55})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(px1, py1);
        if (p > 0.5) {
          const u = (p - 0.5) * 2;
          ctx.lineTo(midX + (ex - midX) * u, midY + (ey - midY) * u);
        }
        ctx.stroke();

        // Via pad glow at endpoint
        if (p > 0.96) {
          ctx.fillStyle = 'rgba(255, 210, 145, 0.85)';
          ctx.beginPath();
          ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Crisp amber lock-in shockwave rings
    if (shockwave > 0 && shockwave < 1) {
      const r1 = 60 + shockwave * Math.min(W, H) * 0.48;
      ctx.strokeStyle = `rgba(255, 190, 108, ${(1 - shockwave) * 0.55})`;
      ctx.lineWidth = 2.2 * (1 - shockwave);
      ctx.beginPath();
      ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      ctx.stroke();

      if (shockwave > 0.12) {
        const s2 = (shockwave - 0.12) / 0.88;
        ctx.strokeStyle = `rgba(255, 224, 178, ${(1 - s2) * 0.3})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 40 + s2 * Math.min(W, H) * 0.36, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (elapsed < 5.2) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
})();
