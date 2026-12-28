/* ==========================================================================
   4D VLSI SILICON DIE ENTRY LOADER (index.html)
   Projects a real rotating 4D Tesseract (16 vertices, 32 edges)
   through 4D -> 3D -> 2D perspective over an etched silicon wafer grid,
   with travelling clock-signal packets and live EDA synthesis telemetry.
   ========================================================================== */
(function () {
  'use strict';

  const canvas = document.getElementById('vlsi-4d-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const statusEl = document.getElementById('vlsi-status');
  const pctEl = document.getElementById('vlsi-pct');
  const segWrap = document.getElementById('vlsi-segments');
  const skipBtn = document.getElementById('vlsi-skip');
  const overlay = document.getElementById('page-transition');
  const loaderRoot = document.getElementById('loading-screen');

  // Build 24 segmented LED wafer progress blocks
  const SEG_COUNT = 24;
  const segEls = [];
  if (segWrap) {
    segWrap.innerHTML = '';
    for (let i = 0; i < SEG_COUNT; i++) {
      const s = document.createElement('span');
      s.className = 'vlsi-seg';
      segWrap.appendChild(s);
      segEls.push(s);
    }
  }

  const telemetrySteps = [
    'DIE_INIT // 7nm FinFET WAFER READY',
    'RTL_SYNTH // VERILOG → GATE NETLIST',
    'PNR_ROUTE // METAL LAYERS M1–M7',
    'STA_CHECK // TIMING CLOSURE [0.00 ns]',
    'PLL_LOCK // 3.40 GHz CLOCK STABLE',
  ];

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

  // Build 4D Hypercube (Tesseract): 16 vertices in {-1, +1}^4, 32 edges (Hamming distance 1)
  const verts4 = [];
  for (let i = 0; i < 16; i++) {
    verts4.push([
      (i & 1) ? 1 : -1,
      (i & 2) ? 1 : -1,
      (i & 4) ? 1 : -1,
      (i & 8) ? 1 : -1,
    ]);
  }
  const edges4 = [];
  for (let i = 0; i < 16; i++) {
    for (let j = i + 1; j < 16; j++) {
      const diff = i ^ j;
      if (diff && (diff & (diff - 1)) === 0) {
        edges4.push([i, j, Math.random()]);
      }
    }
  }

  // Orthogonal silicon die trace paths fanning from center
  const traces = [];
  const traceCount = 16;
  for (let i = 0; i < traceCount; i++) {
    const a = (i / traceCount) * Math.PI * 2;
    traces.push({ a, len: 0.42 + (i % 3) * 0.14, speed: 0.35 + (i % 4) * 0.15, phase: i * 0.4 });
  }

  function rot4D(v, aXW, aYW, aZW, aXY) {
    let [x, y, z, w] = v;
    let c, s, t;
    // XW plane
    c = Math.cos(aXW); s = Math.sin(aXW);
    t = x * c - w * s; w = x * s + w * c; x = t;
    // YW plane
    c = Math.cos(aYW); s = Math.sin(aYW);
    t = y * c - w * s; w = y * s + w * c; y = t;
    // ZW plane
    c = Math.cos(aZW); s = Math.sin(aZW);
    t = z * c - w * s; w = z * s + w * c; z = t;
    // XY plane
    c = Math.cos(aXY); s = Math.sin(aXY);
    t = x * c - y * s; y = x * s + y * c; x = t;
    return [x, y, z, w];
  }

  function project4to2(v4, scale, cx, cy, warp) {
    const [x, y, z, w] = v4;
    // 4D -> 3D stereographic-style perspective
    const dist4 = 3.2 - warp * 1.1;
    const p4 = 1 / Math.max(0.45, dist4 - w);
    const x3 = x * p4 * 1.8;
    const y3 = y * p4 * 1.8;
    const z3 = z * p4 * 1.8;
    // 3D -> 2D perspective
    const dist3 = 4.0 - warp * 1.3;
    const p3 = 1 / Math.max(0.45, dist3 - z3);
    return {
      x: cx + x3 * p3 * scale * 2.1,
      y: cy + y3 * p3 * scale * 2.1,
      depth: (w + z * 0.5),
      s: p3 * p4,
    };
  }

  const DURATION = 3800; // ms
  const start = performance.now();
  let warp = 0;
  let leaving = false;

  function goHome() {
    if (leaving) return;
    leaving = true;
    if (loaderRoot) loaderRoot.classList.add('vlsi-exit');
    if (overlay) overlay.classList.add('active');
    setTimeout(() => {
      window.location.href = '/home';
    }, 680);
  }

  if (skipBtn) skipBtn.addEventListener('click', goHome);

  function frame(now) {
    const elapsed = now - start;
    const t = elapsed * 0.001;
    const progress = Math.min(1, elapsed / DURATION);
    if (leaving) warp = Math.min(1, warp + 0.06);

    // Update telemetry & segmented LED bar
    const stepIdx = Math.min(telemetrySteps.length - 1, Math.floor(progress * telemetrySteps.length));
    if (statusEl) statusEl.textContent = telemetrySteps[stepIdx];
    if (pctEl) pctEl.textContent = String(Math.round(progress * 100)).padStart(3, '0') + '%';
    const lit = Math.round(progress * SEG_COUNT);
    for (let i = 0; i < segEls.length; i++) {
      segEls[i].classList.toggle('lit', i < lit);
    }

    ctx.clearRect(0, 0, W, H);
    const cx = W * 0.5;
    const cy = H * 0.45;
    const baseR = Math.min(W, H) * (0.28 + warp * 0.35);

    // Soft radial silicon die glow
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.6);
    bg.addColorStop(0, 'rgba(255, 180, 94, 0.09)');
    bg.addColorStop(0.35, 'rgba(91, 220, 255, 0.035)');
    bg.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle orthogonal die wafer grid
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 180, 94, 0.045)';
    ctx.lineWidth = 1;
    const grid = 48;
    for (let x = (cx % grid); x < W; x += grid) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = (cy % grid); y < H; y += grid) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();

    // Concentric wafer die rings + radial micro-ticks
    ctx.save();
    const waferR = baseR * 1.18;
    ctx.strokeStyle = 'rgba(255, 180, 94, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, waferR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(91, 220, 255, 0.16)';
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, waferR * 1.16, t * 0.18, t * 0.18 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Degree tick marks rotating slowly
    const ticks = 48;
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2 - t * 0.08;
      const major = i % 4 === 0;
      const r1 = waferR * 1.03;
      const r2 = waferR * (major ? 1.11 : 1.065);
      ctx.strokeStyle = major ? 'rgba(255, 180, 94, 0.45)' : 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Fanning PCB signal traces with pulsing clock packets
    for (const tr of traces) {
      const rStart = waferR * 1.18;
      const rEnd = Math.max(W, H) * tr.len;
      const x1 = cx + Math.cos(tr.a) * rStart;
      const y1 = cy + Math.sin(tr.a) * rStart;
      const x2 = cx + Math.cos(tr.a) * rEnd;
      const y2 = cy + Math.sin(tr.a) * rEnd;
      ctx.strokeStyle = 'rgba(255, 180, 94, 0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

      const u = (t * tr.speed + tr.phase) % 1;
      const px = x1 + (x2 - x1) * u;
      const py = y1 + (y2 - y1) * u;
      ctx.fillStyle = tr.phase % 0.8 < 0.4 ? 'rgba(255, 180, 94, 0.7)' : 'rgba(91, 220, 255, 0.75)';
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Rotate and project the 4D Tesseract!
    const aXW = t * 0.55 + warp * 1.4;
    const aYW = t * 0.38;
    const aZW = t * 0.27;
    const aXY = t * 0.16;

    const proj = verts4.map((v) =>
      project4to2(rot4D(v, aXW, aYW, aZW, aXY), baseR, cx, cy, warp)
    );

    // Draw 32 hypercube edges with W-depth color blend (amber <-> cyan) + signal packets
    ctx.lineCap = 'round';
    for (const [i, j, seed] of edges4) {
      const a = proj[i], b = proj[j];
      const depth = Math.max(0, Math.min(1, (a.depth + b.depth) * 0.28 + 0.5));
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, `rgba(255, 180, 94, ${0.22 + depth * 0.58})`);
      grad.addColorStop(1, `rgba(91, 220, 255, ${0.18 + (1 - depth) * 0.55})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 0.9 + depth * 1.7;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Travelling clock pulse along edges
      if (seed > 0.45) {
        const u = (t * (0.45 + seed * 0.5) + seed * 5) % 1;
        const px = a.x + (b.x - a.x) * u;
        const py = a.y + (b.y - a.y) * u;
        ctx.fillStyle = seed > 0.72 ? '#5bdcff' : '#ffd59a';
        ctx.beginPath();
        ctx.arc(px, py, 1.9 + depth * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw 16 glowing logic-gate vertices
    for (const p of proj) {
      const d = Math.max(0, Math.min(1, p.depth * 0.4 + 0.5));
      ctx.fillStyle = d > 0.55 ? 'rgba(255, 224, 178, 0.95)' : 'rgba(91, 220, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2 + d * 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (progress >= 1 && !leaving) {
      goHome();
    }
    if (elapsed < DURATION + 900) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
})();
