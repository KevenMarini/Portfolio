/* ==========================================================================
   FX-3D ENGINE v2 — Cinematic Adaptive 3D Portfolio Stage
   Inspired by modern pinned/morphing cinema portfolios:
   - Single persistent full-viewport 3D canvas morphing across scroll acts
   - Section-adaptive color palette synced live to CSS custom properties
   - Diagonal volumetric light beams + particles + morphing 3D geometry:
       Hero (Amber Gold)        -> Glowing Orbital Halo & Ember Dust
       About (Emerald)          -> Technical Grid & Kinetic Ring
       Projects (Cobalt/Cyan)   -> Fracturing 3D Glass Cube
       Skills (Glacier Cyan)    -> 3D Gyroscope Atom Lattice
       Education (Terracotta)   -> Flowing Horizontal Circuit Waveforms
       Achievements (Indigo)    -> Sweeping 3D Particle Ribbon
       Certifications (Silver)  -> Starlight Vault Helix
       Contact (Amber Gold)     -> Full-Circle Golden Orbital Ring
   - Smooth 3D scroll unfolding for sections & spring 3D tilt for cards
   - Zero external dependencies, zero backend/API changes.
   ========================================================================== */
(function () {
  'use strict';

  // Never interfere with the Admin Dashboard
  if (
    window.location.pathname.includes('admin') ||
    document.querySelector('.dashboard-wrapper')
  ) {
    return;
  }

  document.body.classList.add('fx3d-active');
  if (document.querySelector('main > section.hero')) {
    document.body.classList.add('home-cinema-3d');
  }

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch =
    window.matchMedia && window.matchMedia('(hover: none)').matches;
  const isIntro = document.body.classList.contains('intro-mode');
  const isMobile = window.innerWidth < 768;
  const path = window.location.pathname.toLowerCase();

  // Identify page default act for standalone subpages
  const pageActMap = {
    about: 'about',
    project: 'projects',
    skill: 'skills',
    education: 'education',
    achievement: 'achievements',
    certif: 'certifications',
    contact: 'contact',
    resume: 'certifications',
    announcement: 'achievements',
    auth: 'hero',
  };
  let defaultPageAct = 'hero';
  for (const key of Object.keys(pageActMap)) {
    if (path.includes(key)) {
      defaultPageAct = pageActMap[key];
      break;
    }
  }

  /* ------------------------------------------------------------------------
     1. Section-Adaptive Palette Acts (matches itzsudan mood transitions)
     ------------------------------------------------------------------------ */
  const ACTS = {
    hero: {
      hex: '#ffb45e',
      rgb: [255, 180, 94],
      rgb2: [217, 130, 54],
      mode: 'halo',
      label: 'PORTFOLIO',
    },
    about: {
      hex: '#34d399',
      rgb: [52, 211, 153],
      rgb2: [91, 220, 255],
      mode: 'ring',
      label: 'ABOUT',
    },
    projects: {
      hex: '#4f8eff',
      rgb: [79, 142, 255],
      rgb2: [91, 220, 255],
      mode: 'cube',
      label: 'WORK',
    },
    skills: {
      hex: '#5bdcff',
      rgb: [91, 220, 255],
      rgb2: [170, 200, 255],
      mode: 'gyro',
      label: 'TOOLKIT',
    },
    education: {
      hex: '#f59e0b',
      rgb: [245, 158, 11],
      rgb2: [251, 113, 60],
      mode: 'wave',
      label: 'ACADEMICS',
    },
    achievements: {
      hex: '#818cf8',
      rgb: [129, 140, 248],
      rgb2: [124, 175, 255],
      mode: 'ribbon',
      label: 'HONORS',
    },
    certifications: {
      hex: '#93c5fd',
      rgb: [147, 197, 253],
      rgb2: [226, 232, 240],
      mode: 'helix',
      label: 'CREDENTIALS',
    },
    contact: {
      hex: '#ffb45e',
      rgb: [255, 180, 94],
      rgb2: [255, 215, 160],
      mode: 'halo',
      label: 'CONTACT',
    },
  };

  function resolveActForSection(sec) {
    const id = (sec && sec.id ? sec.id : '').toLowerCase();
    if (id.includes('home') && !id.includes('achiev') && !id.includes('cert')) return 'hero';
    if (id.includes('about')) return 'about';
    if (id.includes('project')) return 'projects';
    if (id.includes('skill')) return 'skills';
    if (id.includes('educat')) return 'education';
    if (id.includes('achiev') || id.includes('announc')) return 'achievements';
    if (id.includes('certif') || id.includes('resume')) return 'certifications';
    if (id.includes('contact')) return 'contact';
    return defaultPageAct;
  }

  /* ------------------------------------------------------------------------
     2. Utilities & State
     ------------------------------------------------------------------------ */
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rgba = (rgb, a) => `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${a})`;

  const initialAct = ACTS[defaultPageAct] || ACTS.hero;
  const state = {
    mx: 0,
    my: 0,
    smx: 0,
    smy: 0,
    scrollY: window.scrollY || 0,
    smoothScroll: window.scrollY || 0,
    scrollVel: 0,
    maxScroll: Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    time: 0,
    paused: false,
    warpBoost: 0,
    activeActKey: defaultPageAct,
    curRgb: [...initialAct.rgb],
    curRgb2: [...initialAct.rgb2],
    tgtRgb: [...initialAct.rgb],
    tgtRgb2: [...initialAct.rgb2],
    lastCssHex: '',
  };

  /* ------------------------------------------------------------------------
     3. Canvas & Atmospheric Layers Setup
     ------------------------------------------------------------------------ */
  let canvas = document.getElementById('bg-3d-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'bg-3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
  }
  const ctx = canvas.getContext('2d', { alpha: true });

  // Subtle film-grain overlay (tactile cinema texture)
  if (!document.getElementById('cinema-grain')) {
    const grain = document.createElement('div');
    grain.id = 'cinema-grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.prepend(grain);
  }

  function resizeCanvas() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = state.width + 'px';
    canvas.style.height = state.height + 'px';
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    updateMaxScroll();
  }

  function updateMaxScroll() {
    state.maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
  }

  /* ------------------------------------------------------------------------
     4. 3D Math Helpers
     ------------------------------------------------------------------------ */
  function rotate3D(v, rx, ry, rz) {
    let x = v[0], y = v[1], z = v[2];
    const cx = Math.cos(rx), sx = Math.sin(rx);
    let y1 = y * cx - z * sx, z1 = y * sx + z * cx;
    y = y1; z = z1;
    const cy = Math.cos(ry), sy = Math.sin(ry);
    let x2 = x * cy + z * sy, z2 = -x * sy + z * cy;
    x = x2; z = z2;
    const cz = Math.cos(rz), sz = Math.sin(rz);
    return [x * cz - y * sz, x * sz + y * cz, z];
  }

  function project(x, y, z, fov, ox, oy) {
    const depth = z + fov;
    if (depth <= 25) return null;
    const s = fov / depth;
    return { x: ox + x * s, y: oy + y * s, s, z };
  }

  /* ------------------------------------------------------------------------
     5. Geometry Data (Fracturing Cube, Particle Dust, Rings, Waveforms)
     ------------------------------------------------------------------------ */
  // 8 sub-cube centers for fracturing 3D glass cube in Projects Act
  const cubeShards = [];
  for (let ix = -1; ix <= 1; ix += 2) {
    for (let iy = -1; iy <= 1; iy += 2) {
      for (let iz = -1; iz <= 1; iz += 2) {
        cubeShards.push({
          ox: ix * 0.52,
          oy: iy * 0.52,
          oz: iz * 0.52,
          phase: Math.random() * Math.PI * 2,
          half: 0.36,
        });
      }
    }
  }
  const unitBoxVerts = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ];
  const unitBoxEdges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  // Ambient floating dust / ember motes
  const dustCount = isMobile ? 65 : 140;
  const dust = [];
  for (let i = 0; i < dustCount; i++) {
    dust.push({
      x: (Math.random() - 0.5) * 2000,
      y: (Math.random() - 0.5) * 1200,
      z: Math.random() * 1300 - 150,
      size: Math.random() * 2.0 + 0.6,
      speed: Math.random() * 0.25 + 0.06,
      phase: Math.random() * Math.PI * 2,
      bright: Math.random() > 0.72,
    });
  }

  // Ring points for glowing orbital halo (Hero / Contact / About)
  const haloPts = [];
  const haloCount = isMobile ? 120 : 240;
  for (let i = 0; i < haloCount; i++) {
    const a = (i / haloCount) * Math.PI * 2;
    const jitterR = (Math.random() - 0.5) * 0.16;
    const jitterY = (Math.random() - 0.5) * 0.09;
    haloPts.push({
      a,
      r: 1.0 + jitterR,
      y: jitterY,
      size: Math.random() * 2.0 + 0.7,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function makeCircle(radius, segs) {
    const arr = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      arr.push([Math.cos(a) * radius, 0, Math.sin(a) * radius]);
    }
    return arr;
  }
  const circlePts = makeCircle(1, 72);

  /* ------------------------------------------------------------------------
     6. Cinematic Canvas Renderers (Adaptive Per Act)
     ------------------------------------------------------------------------ */
  function renderLightBeams(t) {
    const w = state.width, h = state.height;
    ctx.save();
    // Diagonal volumetric rays (top-left sweeping down-right)
    const beamDefs = [
      { x: w * 0.12, width: w * 0.24, a: 0.085, drift: Math.sin(t * 0.18) * 35 },
      { x: w * 0.42, width: w * 0.18, a: 0.06, drift: Math.cos(t * 0.14) * 28 },
      { x: w * 0.72, width: w * 0.22, a: 0.055, drift: Math.sin(t * 0.12 + 1) * 30 },
    ];
    for (const b of beamDefs) {
      const gx = b.x + b.drift + state.smx * 30;
      const grad = ctx.createLinearGradient(gx, -80, gx + w * 0.22, h * 0.9);
      grad.addColorStop(0, rgba(state.curRgb, b.a * 1.4));
      grad.addColorStop(0.55, rgba(state.curRgb2, b.a * 0.45));
      grad.addColorStop(1, rgba(state.curRgb, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(gx - b.width * 0.5, -60);
      ctx.lineTo(gx + b.width * 0.5, -60);
      ctx.lineTo(gx + b.width * 1.15 + w * 0.18, h + 60);
      ctx.lineTo(gx - b.width * 0.15 + w * 0.18, h + 60);
      ctx.closePath();
      ctx.fill();
    }

    // Soft centered volumetric spotlight behind centerpiece
    const cx = isIntro || state.activeActKey === 'contact' ? w * 0.5 : w * 0.65;
    const cy = h * 0.48;
    const rad = Math.max(w, h) * 0.72;
    const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    spot.addColorStop(0, rgba(state.curRgb, 0.11));
    spot.addColorStop(0.32, rgba(state.curRgb2, 0.045));
    spot.addColorStop(0.65, rgba(state.curRgb2, 0.012));
    spot.addColorStop(1, 'rgba(7, 7, 9, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function renderDust(fov, ox, oy) {
    const vel = clamp(Math.abs(state.scrollVel) + state.warpBoost * 42, 0, 110);
    const zPush = state.scrollVel * 2.4 + state.warpBoost * 28;

    for (let i = 0; i < dust.length; i++) {
      const p = dust[i];
      p.z -= p.speed + zPush;
      if (p.z < -150) p.z += 1300;
      if (p.z > 1150) p.z -= 1300;

      const x = p.x + Math.sin(state.time * 0.25 + p.phase) * 22 - state.smx * 65;
      const y = p.y + Math.cos(state.time * 0.2 + p.phase) * 16 - state.smy * 40;
      const pr = project(x, y, p.z, fov, ox, oy);
      if (!pr || pr.x < -40 || pr.x > state.width + 40 || pr.y < -40 || pr.y > state.height + 40) continue;

      const depthA = clamp(1 - p.z / 1150, 0, 1);
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * 1.6 + p.phase);
      const a = depthA * twinkle * (p.bright ? 0.85 : 0.48);
      const col = p.bright ? state.curRgb : state.curRgb2;

      if (vel > 2.2) {
        const prev = project(x, y, p.z + vel * 2.8, fov, ox, oy);
        if (prev) {
          ctx.strokeStyle = rgba(col, a * 0.58);
          ctx.lineWidth = Math.max(0.8, p.size * pr.s * 0.85);
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(pr.x, pr.y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = rgba(col, a);
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, Math.max(0.6, p.size * pr.s * 1.25), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ACT MODE 1: Glowing Golden Particle Orbital Halo (Hero / Contact / Intro)
  function renderHalo(fov, ox, oy, centered) {
    const rBase = Math.min(state.width, state.height) * (centered ? 0.31 : 0.27);
    const tx = centered || isMobile ? 0 : state.width * 0.2;
    const ty = centered ? 10 : -15;
    const tz = 180 - state.warpBoost * 220;
    const rx = 1.08 + state.smy * 0.22 + Math.sin(state.time * 0.2) * 0.08;
    const ry = state.smx * 0.32 + state.time * 0.09;
    const rz = -0.16;

    // Fine glowing inner circle track
    drawProjectedPath(circlePts, rBase * (1 + state.warpBoost * 0.9), tx, ty, tz, rx, ry, rz, fov, ox, oy, rgba(state.curRgb, 0.22), 1.1);
    drawProjectedPath(circlePts, rBase * 1.22, tx, ty, tz, rx - 0.14, -ry * 0.6, rz + 0.2, fov, ox, oy, rgba(state.curRgb2, 0.12), 0.9);

    // Sparkling particle halo ring
    for (let i = 0; i < haloPts.length; i++) {
      const hp = haloPts[i];
      const ang = hp.a + state.time * 0.16 + state.smoothScroll * 0.0012;
      const rad = rBase * hp.r * (1 + state.warpBoost * 1.2);
      const local = [
        Math.cos(ang) * rad,
        hp.y * rBase + Math.sin(ang * 3 + state.time) * 6,
        Math.sin(ang) * rad,
      ];
      const v = rotate3D(local, rx, ry, rz);
      const p = project(tx + v[0], ty + v[1], tz + v[2], fov, ox, oy);
      if (!p) continue;
      const depthA = clamp(1 - (p.z - (tz - rad)) / (rad * 2.2), 0.18, 1);
      const col = i % 3 === 0 ? state.curRgb2 : state.curRgb;
      ctx.fillStyle = rgba(col, depthA * 0.72);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.7, hp.size * p.s * 1.05), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ACT MODE 2: Fracturing 3D Cobalt/Cyan Glass Cube (Projects / Work)
  function renderFracturingCube(fov, ox, oy, scrollFrac) {
    const base = Math.min(state.width, state.height) * 0.21;
    const tx = isMobile ? 0 : state.width * 0.22;
    const ty = -10;
    const tz = 240;
    const explode = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(state.time * 0.55 + scrollFrac * 5));
    const rx = state.time * 0.26 + state.smy * 0.5 + scrollFrac * 3.5;
    const ry = state.time * 0.34 + state.smx * 0.7 + scrollFrac * 4.2;

    for (const s of cubeShards) {
      const drift = Math.sin(state.time * 0.8 + s.phase) * 0.08 + explode;
      const sx = s.ox * (1 + drift) * base;
      const sy = s.oy * (1 + drift) * base;
      const sz = s.oz * (1 + drift) * base;
      const h = s.half * base;

      const pts = unitBoxVerts.map((v) => {
        const local = [sx + v[0] * h, sy + v[1] * h, sz + v[2] * h];
        const r = rotate3D(local, rx, ry, 0.2);
        return project(tx + r[0], ty + r[1], tz + r[2], fov, ox, oy);
      });

      ctx.strokeStyle = rgba(state.curRgb, 0.34);
      ctx.lineWidth = 1.05;
      for (const [a, b] of unitBoxEdges) {
        const p1 = pts[a], p2 = pts[b];
        if (!p1 || !p2) continue;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      // Subtle cyan corner glint
      for (const p of pts) {
        if (!p) continue;
        ctx.fillStyle = rgba(state.curRgb2, 0.5);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.8, 1.8 * p.s), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ACT MODE 3: Technical Grid & Kinetic Emerald Ring (About)
  function renderAboutGridRing(fov, ox, oy) {
    const r = Math.min(state.width, state.height) * 0.26;
    const tx = isMobile ? 0 : state.width * 0.24;
    const ty = 0;
    const tz = 220;

    // Subtle flat architectural dot-grid behind
    ctx.save();
    ctx.strokeStyle = rgba(state.curRgb, 0.065);
    ctx.lineWidth = 1;
    const step = 68;
    const offX = ((state.smx * -18) % step);
    const offY = (((-state.smoothScroll * 0.15) + state.smy * -12) % step);
    for (let x = offX; x < state.width; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, state.height); ctx.stroke();
    }
    for (let y = offY; y < state.height; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(state.width, y); ctx.stroke();
    }
    ctx.restore();

    drawProjectedPath(circlePts, r, tx, ty, tz, 1.25 + state.smy * 0.25, state.time * 0.35 + state.smx * 0.4, -0.35, fov, ox, oy, rgba(state.curRgb, 0.42), 1.5);
    drawProjectedPath(circlePts, r * 0.78, tx, ty, tz, 0.7 + state.smy * 0.2, -state.time * 0.42, 0.45, fov, ox, oy, rgba(state.curRgb2, 0.25), 1.1);
  }

  // ACT MODE 4: 3D Gyroscope Lattice (Skills / Toolkit)
  function renderGyro(fov, ox, oy) {
    const r = Math.min(state.width, state.height) * 0.25;
    const tx = isMobile ? 0 : state.width * 0.2;
    const tz = 240;
    const t = state.time;
    drawProjectedPath(circlePts, r, tx, 0, tz, t * 0.35 + state.smy * 0.3, t * 0.22 + state.smx * 0.4, 0, fov, ox, oy, rgba(state.curRgb, 0.42), 1.5);
    drawProjectedPath(circlePts, r * 0.84, tx, 0, tz, -t * 0.28 + 1.0, t * 0.48, 0.6, fov, ox, oy, rgba(state.curRgb2, 0.34), 1.3);
    drawProjectedPath(circlePts, r * 0.66, tx, 0, tz, t * 0.55 + 0.5, -t * 0.35, -0.8, fov, ox, oy, rgba(state.curRgb, 0.28), 1.1);
  }

  // ACT MODE 5: Horizontal Particle Circuit Waveforms (Education)
  function renderWaveforms() {
    const lines = 6;
    const segs = isMobile ? 48 : 88;
    const baseY = state.height * 0.55;
    for (let l = 0; l < lines; l++) {
      const yOff = (l - (lines - 1) / 2) * 34;
      const amp = 18 + l * 6;
      const freq = 0.006 + l * 0.0012;
      const speed = state.time * (0.9 + l * 0.14) + state.smoothScroll * 0.003;
      ctx.strokeStyle = rgba(l % 2 === 0 ? state.curRgb : state.curRgb2, 0.14 + (l === 2 ? 0.12 : 0));
      ctx.lineWidth = l === 2 ? 1.6 : 1;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const x = (i / segs) * state.width;
        const y = baseY + yOff + Math.sin(x * freq + speed) * amp + Math.cos(x * freq * 2.1 - speed * 0.7) * (amp * 0.35);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // ACT MODE 6: Sweeping 3D Particle Ribbon (Achievements)
  function renderRibbon() {
    const strands = 9;
    const segs = isMobile ? 44 : 80;
    for (let s = 0; s < strands; s++) {
      const tOff = s * 0.18;
      ctx.strokeStyle = rgba(s % 2 === 0 ? state.curRgb : state.curRgb2, 0.1 + (1 - s / strands) * 0.16);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const x = u * state.width;
        const y =
          state.height * 0.52 +
          Math.sin(u * Math.PI * 2.4 + state.time * 0.65 + tOff) * 110 +
          (s - strands / 2) * 12 +
          state.smy * 30;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // ACT MODE 7: Double Helix Starlight Vault (Certifications)
  function renderHelix(fov, ox, oy) {
    const tx = isMobile ? 0 : state.width * 0.24;
    const tz = 240;
    const count = isMobile ? 28 : 42;
    const heightSpan = state.height * 0.9;
    const r = Math.min(state.width, state.height) * 0.13;

    for (let i = 0; i < count; i++) {
      const u = i / count;
      const y = (u - 0.5) * heightSpan;
      const a = u * Math.PI * 4.5 + state.time * 0.45 + state.smoothScroll * 0.0025;
      const p1 = project(tx + Math.cos(a) * r, y, tz + Math.sin(a) * r, fov, ox, oy);
      const p2 = project(tx + Math.cos(a + Math.PI) * r, y, tz + Math.sin(a + Math.PI) * r, fov, ox, oy);
      if (!p1 || !p2) continue;

      ctx.strokeStyle = rgba(state.curRgb2, 0.14);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

      ctx.fillStyle = rgba(state.curRgb, 0.55);
      ctx.beginPath(); ctx.arc(p1.x, p1.y, Math.max(1.2, 2.8 * p1.s), 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = rgba(state.curRgb2, 0.55);
      ctx.beginPath(); ctx.arc(p2.x, p2.y, Math.max(1.2, 2.8 * p2.s), 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawProjectedPath(pts, radius, tx, ty, tz, rx, ry, rz, fov, ox, oy, stroke, lineW) {
    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= pts.length; i++) {
      const v = pts[i % pts.length];
      const r = rotate3D([v[0] * radius, v[1] * radius, v[2] * radius], rx, ry, rz);
      const p = project(tx + r[0], ty + r[1], tz + r[2], fov, ox, oy);
      if (!p) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; }
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     7. Editorial Details Injection (Ghosted Numerals, Eyebrows, Scroll Cue)
     ------------------------------------------------------------------------ */
  function injectEditorialDetails() {
    if (isIntro) return;

    // Add ghosted outline section numerals ("01", "02", ...) on scrollable sections
    const sections = [...document.querySelectorAll('main > section')];
    let idx = 1;
    sections.forEach((sec) => {
      if (sec.classList.contains('hero')) return;
      if (sec.id === 'home-resume-section') return;
      if (!sec.querySelector('.ghost-num-3d')) {
        const ghost = document.createElement('span');
        ghost.className = 'ghost-num-3d';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.textContent = String(idx).padStart(2, '0');
        sec.prepend(ghost);
        idx++;
      }
    });

    // Add subtle tilted brush script "HEY, I'M" above Hero name + Scroll Cue
    const heroText = document.querySelector('.hero-text');
    if (heroText && !heroText.querySelector('.marker-eyebrow')) {
      const h1 = heroText.querySelector('h1');
      if (h1) {
        const marker = document.createElement('span');
        marker.className = 'marker-eyebrow';
        marker.textContent = "Hey, I'm";
        h1.parentNode.insertBefore(marker, h1);
      }
    }

    const hero = document.querySelector('.hero');
    if (hero && !hero.querySelector('.hero-scroll-cue')) {
      const cue = document.createElement('a');
      cue.className = 'hero-scroll-cue';
      cue.href = '#about';
      cue.innerHTML = '<span>SCROLL TO EXPLORE</span><i>↓</i>';
      hero.appendChild(cue);
    }
  }

  /* ------------------------------------------------------------------------
     8. Right-Edge Act Progress Rail (Minimalist Cinema Style)
     ------------------------------------------------------------------------ */
  let railEl = null;
  let railFill = null;
  let railActLabel = null;
  let railPct = null;
  let railDots = [];

  function initActRail() {
    if (isIntro || isMobile || document.getElementById('depth-hud-3d')) return;
    railEl = document.createElement('aside');
    railEl.id = 'depth-hud-3d';
    railEl.setAttribute('aria-label', 'Scroll act navigation');
    railEl.innerHTML = `
      <span class="depth-hud-tag">${initialAct.label}</span>
      <div class="depth-hud-track">
        <div class="depth-hud-fill"></div>
        <div class="depth-hud-bead"></div>
      </div>
      <span class="depth-hud-pct">00%</span>
    `;
    document.body.appendChild(railEl);
    railActLabel = railEl.querySelector('.depth-hud-tag');
    railFill = railEl.querySelector('.depth-hud-fill');
    railPct = railEl.querySelector('.depth-hud-pct');
    const track = railEl.querySelector('.depth-hud-track');
    const bead = railEl.querySelector('.depth-hud-bead');
    railEl._bead = bead;

    const secs = [...document.querySelectorAll('main > section[id]')].filter(
      (s) => s.id !== 'home-resume-section'
    );
    if (secs.length > 1) {
      railDots = secs.map((sec) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'depth-hud-dot';
        dot.title = sec.id.replace(/[-_]/g, ' ').toUpperCase();
        dot.addEventListener('click', () => {
          sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        track.appendChild(dot);
        return { sec, dot };
      });
    }
  }

  /* ------------------------------------------------------------------------
     9. Scroll Choreography & Dynamic Act Palette Sync
     ------------------------------------------------------------------------ */
  const heroTextEl = document.querySelector('.hero-text');
  const heroAvatarEl = document.querySelector('.avatar-wrap');
  const navEl = document.querySelector('nav');

  function detectActiveAct() {
    if (isIntro || defaultPageAct !== 'hero') {
      return defaultPageAct;
    }
    const vh = state.height;
    const sections = document.querySelectorAll('main > section[id]');
    let chosen = 'hero';
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= vh * 0.48 && rect.bottom >= vh * 0.15) {
        chosen = resolveActForSection(sec);
      }
    }
    return chosen;
  }

  function applyActColor(actKey) {
    const act = ACTS[actKey] || ACTS.hero;
    if (state.activeActKey !== actKey) {
      state.activeActKey = actKey;
      state.tgtRgb = [...act.rgb];
      state.tgtRgb2 = [...act.rgb2];
      if (railActLabel) railActLabel.textContent = act.label;
    }
    const r = Math.round(state.curRgb[0]);
    const g = Math.round(state.curRgb[1]);
    const b = Math.round(state.curRgb[2]);
    const hex = `${r},${g},${b}`;
    if (hex !== state.lastCssHex) {
      state.lastCssHex = hex;
      document.documentElement.style.setProperty('--act-rgb', hex);
      document.documentElement.style.setProperty('--act-accent', `rgb(${hex})`);
      const r2 = Math.round(state.curRgb2[0]);
      const g2 = Math.round(state.curRgb2[1]);
      const b2 = Math.round(state.curRgb2[2]);
      document.documentElement.style.setProperty('--act-rgb2', `${r2},${g2},${b2}`);
      document.documentElement.style.setProperty('--act-accent2', `rgb(${r2},${g2},${b2})`);
    }
  }

  // Quintic smootherstep (C2 continuous: zero acceleration jerk at start/end!)
  const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);

  function updateScrollChoreography() {
    // Use heavily smoothed scroll so every transition glides smoothly with zero wheel-notch jitter
    const sy = state.smoothScroll;
    const vh = state.height;
    const scrollLag = state.scrollY - state.smoothScroll;

    if (navEl) navEl.classList.toggle('nav-scrolled', state.scrollY > 36);

    const pct = clamp((sy / Math.max(1, state.maxScroll)) * 100, 0, 100);
    if (railFill && railPct && railEl && railEl._bead) {
      railFill.style.height = pct + '%';
      railEl._bead.style.top = pct + '%';
      railPct.textContent = String(Math.round(pct)).padStart(2, '0') + '%';
    }
    if (railDots.length) {
      const denom = Math.max(1, document.documentElement.scrollHeight - vh);
      railDots.forEach(({ sec, dot }) => {
        dot.style.top = clamp(sec.offsetTop / denom, 0, 1) * 100 + '%';
        const r = sec.getBoundingClientRect();
        const rTop = r.top + scrollLag;
        const rBot = r.bottom + scrollLag;
        dot.classList.toggle('is-active', rTop <= vh * 0.48 && rBot >= vh * 0.2);
      });
    }

    if (prefersReduced) return;

    // Dramatic, silky Hero 3D "deep dive-away" exit over a longer drag distance
    if (heroTextEl && heroAvatarEl) {
      const hp = clamp(sy / (vh * 1.12), 0, 1);
      const he = smootherstep(hp);
      heroTextEl.style.transformOrigin = 'center center';
      heroTextEl.style.transform = `perspective(1400px) translate3d(0, ${(he * -95).toFixed(1)}px, ${(-he * 420).toFixed(1)}px) rotateX(${(he * 18).toFixed(2)}deg) scale(${(1 - he * 0.26).toFixed(4)})`;
      heroTextEl.style.opacity = clamp(1 - he * 1.1, 0, 1).toFixed(3);

      const avRy = state.smx * 12 + he * 28;
      const avRx = -state.smy * 10 - he * 12;
      heroAvatarEl.style.transformOrigin = 'center center';
      heroAvatarEl.style.transform = `perspective(1400px) translate3d(${(he * 40).toFixed(1)}px, ${(he * -70).toFixed(1)}px, ${(-he * 380).toFixed(1)}px) rotateX(${avRx.toFixed(2)}deg) rotateY(${avRy.toFixed(2)}deg) scale(${(1 - he * 0.28).toFixed(4)})`;
      heroAvatarEl.style.opacity = clamp(1 - he * 1.05, 0, 1).toFixed(3);
    }

    // Ultra-smooth Cinema Deep-Z "Page Goes Deep In & Soars Out" 3D scroll choreography
    const secs = document.querySelectorAll('body.portfolio-mode main > section, body.portfolio-mode .achievement-section');
    for (const el of secs) {
      if (el.classList.contains('hero')) continue;
      const rect = el.getBoundingClientRect();
      const sTop = rect.top + scrollLag;
      const sBot = rect.bottom + scrollLag;
      if (sTop > vh * 1.9 || sBot < -vh * 1.1) continue;

      const secCenter = sTop + rect.height * 0.5;
      const rel = (secCenter - vh * 0.5) / vh;

      const isHomeStage = document.body.classList.contains('home-cinema-3d');
      let enterT, leaveT;
      if (isHomeStage) {
        // Wider drag distance (1.08) + gentle center focus zone (0.12) = long buttery dive-in/out!
        enterT = clamp((rel - 0.12) / 1.08, 0, 1);
        leaveT = clamp((-rel - 0.12) / 1.08, 0, 1);
      } else {
        enterT = clamp((sTop - vh * 0.34) / (vh * 0.85), 0, 1);
        leaveT = clamp((vh * 0.3 - sBot) / (vh * 0.8), 0, 1);
      }

      // Quintic smootherstep: zero snapping between entering, center focus, and exiting
      const eIn = smootherstep(enterT);
      const eOut = smootherstep(leaveT);

      const rx = isMobile
        ? eIn * 15 - eOut * 13
        : eIn * 26 - eOut * 22;
      const tz = isMobile
        ? -eIn * 210 - eOut * 180
        : -eIn * 480 - eOut * 420;
      const ty = eIn * 105 - eOut * 95;
      const sc = isMobile
        ? 1 - eIn * 0.14 - eOut * 0.12
        : 1 - eIn * 0.28 - eOut * 0.26;
      const op = clamp(1 - eIn * 0.9 - eOut * 0.9, 0.05, 1);

      // Fixed 'center center' origin eliminates the jarring mid-scroll pivot snap!
      el.style.transformOrigin = 'center center';
      el.style.transform = `perspective(1500px) translate3d(0, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      el.style.opacity = op.toFixed(3);

      // Parallax drift on giant ghosted outline numeral ("01", "02"...)
      const ghost = el.querySelector('.ghost-num-3d');
      if (ghost) {
        const gShift = eIn * 110 - eOut * 120;
        ghost.style.transform = `translate3d(0, ${gShift.toFixed(1)}px, 0)`;
      }

      // Smooth counter-parallax on section heading
      const title = el.querySelector('.section-title');
      if (title) {
        const tY = eIn * 34 - eOut * 28;
        title.style.translate = `0px ${tY.toFixed(1)}px`;
      }

      // Staggered domino cascade on ALL inner cards (home + EVERY subpage!)
      const cards = el.querySelectorAll(
        '.bento-grid > .card, .edu-grid > .card, .projects-grid > .proj-card, .projects-list > .proj-card, .contact-grid > .card, .about-flow-container > .flow-section, .desktop-only-preview'
      );
      cards.forEach((card, idx) => {
        const capped = Math.min(idx, 5);
        const delay = capped * 0.1;
        const cIn = smootherstep(clamp((eIn - delay * 0.32) / Math.max(0.38, 1 - delay * 0.32), 0, 1));
        const cOut = smootherstep(clamp((eOut - delay * 0.26) / Math.max(0.42, 1 - delay * 0.26), 0, 1));
        const cY = cIn * (64 + capped * 14) - cOut * (42 + capped * 10);
        const cX = isMobile ? 0 : (idx % 2 === 0 ? -1 : 1) * cIn * 26;
        const cSc = 1 - cIn * 0.1 - cOut * 0.08;
        const cOp = clamp(1 - cIn * 0.78 - cOut * 0.74, 0.12, 1);
        card.style.translate = `${cX.toFixed(1)}px ${cY.toFixed(1)}px`;
        card.style.scale = cSc.toFixed(4);
        card.style.opacity = cOp.toFixed(3);
      });
    }

    // Also animate standalone subpage cards directly so EVERY subpage has smooth 3D scroll depth!
    if (!document.body.classList.contains('home-cinema-3d')) {
      const subCards = document.querySelectorAll(
        'body.portfolio-mode .about-flow-container > .flow-section, body.portfolio-mode .projects-list > .proj-card, body.portfolio-mode .contact-grid > .card, body.portfolio-mode .desktop-only-preview'
      );
      subCards.forEach((card) => {
        const cr = card.getBoundingClientRect();
        const cTop = cr.top + scrollLag;
        const cBot = cr.bottom + scrollLag;
        if (cTop > vh * 1.5 || cBot < -vh * 0.6) return;
        const cIn = smootherstep(clamp((cTop - vh * 0.42) / (vh * 0.68), 0, 1));
        const cOut = smootherstep(clamp((vh * 0.16 - cBot) / (vh * 0.62), 0, 1));
        const cy = cIn * 56 - cOut * 38;
        const csc = 1 - cIn * 0.1 - cOut * 0.08;
        const cop = clamp(1 - cIn * 0.72 - cOut * 0.68, 0.15, 1);
        card.style.translate = `0px ${cy.toFixed(1)}px`;
        card.style.scale = csc.toFixed(4);
        card.style.opacity = cop.toFixed(3);
      });
    }

    // Intro/Auth floating 3D depth
    if (isIntro && !isTouch) {
      const term = document.querySelector('.terminal-window');
      const box = document.getElementById('main-content');
      if (term) {
        term.style.transform = `perspective(1200px) rotateX(${(-state.smy * 6).toFixed(2)}deg) rotateY(${(state.smx * 8).toFixed(2)}deg)`;
      }
      if (box && box.style.display !== 'none') {
        box.style.transform = `perspective(1200px) rotateX(${(-state.smy * 5).toFixed(2)}deg) rotateY(${(state.smx * 7).toFixed(2)}deg) translateZ(18px)`;
      }
    }
  }

  /* ------------------------------------------------------------------------
     10. Interactive 3D Tilt + Iridescent Glare Cards
     ------------------------------------------------------------------------ */
  const TILT_SELECTOR = '.card, .proj-card, .edu-card, .flow-section, .desktop-only-preview';
  const boundCards = new WeakSet();

  function bindTiltCard(card) {
    if (boundCards.has(card) || isTouch || prefersReduced) return;
    boundCards.add(card);
    card.classList.add('card-3d');

    if (!card.querySelector('.card-3d-glare')) {
      const glare = document.createElement('span');
      glare.className = 'card-3d-glare';
      glare.setAttribute('aria-hidden', 'true');
      card.appendChild(glare);
    }

    let rafId = null, tx = 0, ty = 0, cx = 0, cy = 0, active = false;
    const tick = () => {
      cx = lerp(cx, tx, 0.14);
      cy = lerp(cy, ty, 0.14);
      if (active) {
        card.style.transform = `perspective(1000px) rotateX(${cx.toFixed(2)}deg) rotateY(${cy.toFixed(2)}deg) translate3d(0, -5px, 12px)`;
        rafId = requestAnimationFrame(tick);
      } else if (Math.abs(cx) > 0.05 || Math.abs(cy) > 0.05) {
        card.style.transform = `perspective(1000px) rotateX(${cx.toFixed(2)}deg) rotateY(${cy.toFixed(2)}deg)`;
        rafId = requestAnimationFrame(tick);
      } else {
        card.style.transform = '';
        rafId = null;
      }
    };

    card.addEventListener('pointerenter', () => {
      active = true;
      card.classList.add('is-tilting');
      if (!rafId) rafId = requestAnimationFrame(tick);
    });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = (e.clientX - r.left) / r.width;
      const ny = (e.clientY - r.top) / r.height;
      const maxDeg = r.height > 520 ? 4 : r.width > 650 ? 5.5 : 8.5;
      tx = (0.5 - ny) * maxDeg * 2;
      ty = (nx - 0.5) * maxDeg * 2;
      card.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => {
      active = false; tx = 0; ty = 0;
      card.classList.remove('is-tilting');
      if (!rafId) rafId = requestAnimationFrame(tick);
    });
  }

  function scanCards() {
    document.querySelectorAll(TILT_SELECTOR).forEach(bindTiltCard);
  }

  /* ------------------------------------------------------------------------
     11. Unified 3D Continuous Shape Morph Engine (ZERO hard cuts!)
     Every particle flies & curls smoothly from one 3D object into the next
     as you scroll across sections on /home AND across scroll depth on subpages.
     ------------------------------------------------------------------------ */
  const MORPH_COUNT = isMobile ? 140 : 250;
  const MORPH_SEEDS = [];
  for (let i = 0; i < MORPH_COUNT; i++) {
    MORPH_SEEDS.push({
      u: i / MORPH_COUNT,
      a: (i / MORPH_COUNT) * Math.PI * 2,
      r1: ((i * 37) % 100) / 100,
      r2: ((i * 73 + 19) % 100) / 100,
      phase: (i * 0.41) % (Math.PI * 2),
      size: 1.0 + (((i * 29) % 100) / 100) * 1.9,
    });
  }

  // Build normalized 3D coordinates (roughly -1.2 .. +1.2) for each object shape
  function sampleShape(mode, s, t) {
    const u = s.u;
    const a = s.a;
    if (mode === 'halo') {
      // Glowing tilted orbital halo ring with fine sparkle band
      const rad = 1.05 + (s.r1 - 0.5) * 0.18;
      const y = (s.r2 - 0.5) * 0.11 + Math.sin(a * 3 + t * 0.5) * 0.04;
      return rotate3D([Math.cos(a + t * 0.12) * rad, y, Math.sin(a + t * 0.12) * rad], 1.06, t * 0.08, -0.14);
    }
    if (mode === 'ring') {
      // Double-band concentric torus / orbital ring
      const inner = s.r1 > 0.52;
      const rad = inner ? 0.72 : 1.12;
      const ang = a * (inner ? 2 : 1) + t * (inner ? -0.22 : 0.16);
      const tiltX = inner ? 0.72 : 1.24;
      const tiltZ = inner ? 0.42 : -0.34;
      return rotate3D([Math.cos(ang) * rad, (s.r2 - 0.5) * 0.09, Math.sin(ang) * rad], tiltX, t * 0.18, tiltZ);
    }
    if (mode === 'cube') {
      // 3D hollow cube sampled along all 12 edges + gentle breathing fracture offset
      const idx = Math.floor(u * 12);
      const edge = unitBoxEdges[Math.min(11, idx)];
      const segT = (u * 12) % 1;
      const v0 = unitBoxVerts[edge[0]];
      const v1 = unitBoxVerts[edge[1]];
      const breath = 0.72 + Math.sin(t * 0.55) * 0.06;
      const ex = (v0[0] + (v1[0] - v0[0]) * segT) * breath;
      const ey = (v0[1] + (v1[1] - v0[1]) * segT) * breath;
      const ez = (v0[2] + (v1[2] - v0[2]) * segT) * breath;
      // Subtle shard dispersion on alternating vertices
      const disp = 1 + Math.sin(t * 0.8 + s.phase) * 0.08 + (s.r1 > 0.65 ? 0.14 : 0);
      return rotate3D([ex * disp, ey * disp, ez * disp], t * 0.22 + 0.35, t * 0.31 + 0.25, 0.12);
    }
    if (mode === 'gyro') {
      // 3 orthogonal intersecting gyroscope rings forming a 3D atom
      const ringIdx = Math.floor(u * 3);
      const ang = (u * 3 - ringIdx) * Math.PI * 2;
      const r = ringIdx === 0 ? 1.05 : ringIdx === 1 ? 0.88 : 0.7;
      let pt = [Math.cos(ang) * r, 0, Math.sin(ang) * r];
      if (ringIdx === 0) pt = rotate3D(pt, t * 0.32, t * 0.18, 0);
      else if (ringIdx === 1) pt = rotate3D(pt, -t * 0.26 + 1.05, t * 0.4, 0.6);
      else pt = rotate3D(pt, t * 0.44 + 0.5, -t * 0.3, -0.8);
      return pt;
    }
    if (mode === 'wave') {
      // Multi-layer 3D horizontal circuit sine-waveform matrix
      const rows = 5;
      const row = Math.floor(u * rows);
      const xU = (u * rows - row) * 2 - 1;
      const yBase = (row - (rows - 1) / 2) * 0.32;
      const y = yBase + Math.sin(xU * 4.5 + t * 0.85 + row * 0.7) * 0.18;
      const z = Math.cos(xU * 3.0 - t * 0.6 + row * 0.5) * 0.35;
      return rotate3D([xU * 1.45, y, z], 0.24, Math.sin(t * 0.2) * 0.18, 0);
    }
    if (mode === 'ribbon') {
      // Sweeping 3D twisted Möbius-like particle ribbon
      const strands = 5;
      const st = Math.floor(u * strands);
      const xU = (u * strands - st) * 2 - 1;
      const twist = xU * Math.PI * 1.2 + t * 0.55;
      const spread = (st - (strands - 1) / 2) * 0.14;
      const x = xU * 1.4;
      const y = Math.sin(xU * Math.PI * 1.8 + t * 0.6) * 0.45 + Math.cos(twist) * spread;
      const z = Math.sin(twist) * (spread + 0.28);
      return [x, y, z];
    }
    // 'helix': 3D double helix vault spiral
    const strand = (Math.floor(u * MORPH_COUNT) % 2 === 0) ? 0 : Math.PI;
    const yU = u * 2 - 1;
    const ang = u * Math.PI * 5.2 + t * 0.45 + strand;
    return [Math.cos(ang) * 0.58, yU * 1.22, Math.sin(ang) * 0.58];
  }

  // Subpage curated 3-shape journeys so EVERY subpage morphs smoothly as you scroll!
  const SUBPAGE_JOURNEY = {
    about:          ['ring', 'gyro', 'helix'],
    projects:       ['cube', 'gyro', 'wave'],
    skills:         ['gyro', 'cube', 'ribbon'],
    education:      ['wave', 'helix', 'ring'],
    achievements:   ['ribbon', 'halo', 'helix'],
    certifications: ['helix', 'ring', 'cube'],
    contact:        ['halo', 'ring', 'halo'],
    hero:           ['halo', 'ring', 'cube'],
  };

  function getMorphState(scrollFrac) {
    // On /home with multiple sections: morph continuously between exact adjacent sections
    if (document.body.classList.contains('home-cinema-3d')) {
      const secs = [...document.querySelectorAll('main > section[id]')].filter(
        (s) => s.id !== 'home-resume-section'
      );
      if (secs.length >= 2) {
        const viewMid = state.smoothScroll + state.height * 0.5;
        let idxA = 0;
        for (let i = 0; i < secs.length; i++) {
          const mid = secs[i].offsetTop + secs[i].offsetHeight * 0.5;
          if (viewMid >= mid) idxA = i;
        }
        const idxB = Math.min(secs.length - 1, idxA + 1);
        const midA = secs[idxA].offsetTop + secs[idxA].offsetHeight * 0.5;
        const midB = secs[idxB].offsetTop + secs[idxB].offsetHeight * 0.5;
        const rawU = idxB > idxA ? clamp((viewMid - midA) / Math.max(1, midB - midA), 0, 1) : 0;
        const u = smootherstep(rawU);
        const actA = ACTS[resolveActForSection(secs[idxA])] || ACTS.hero;
        const actB = ACTS[resolveActForSection(secs[idxB])] || actA;
        return {
          modeA: actA.mode,
          modeB: actB.mode,
          u,
          rgb1: [lerp(actA.rgb[0], actB.rgb[0], u), lerp(actA.rgb[1], actB.rgb[1], u), lerp(actA.rgb[2], actB.rgb[2], u)],
          rgb2: [lerp(actA.rgb2[0], actB.rgb2[0], u), lerp(actA.rgb2[1], actB.rgb2[1], u), lerp(actA.rgb2[2], actB.rgb2[2], u)],
          centered: (idxA === 0 && u < 0.35),
        };
      }
    }

    // On subpages & intro: morph smoothly across curated 3-shape journey using scrollFrac!
    const journey = SUBPAGE_JOURNEY[defaultPageAct] || ['halo', 'ring', 'cube'];
    const segPos = clamp(scrollFrac, 0, 1) * (journey.length - 1);
    const iA = Math.min(journey.length - 2, Math.floor(segPos));
    const u = smootherstep(segPos - iA);
    const base = ACTS[defaultPageAct] || ACTS.hero;
    return {
      modeA: journey[iA],
      modeB: journey[iA + 1],
      u,
      rgb1: base.rgb,
      rgb2: base.rgb2,
      centered: isIntro || defaultPageAct === 'contact',
    };
  }

  function renderMorphCloud(morph, fov, ox, oy) {
    const { modeA, modeB, u, centered } = morph;
    const baseR = Math.min(state.width, state.height) * (centered ? 0.3 : 0.255);
    const swirl = Math.sin(u * Math.PI); // 0 at exact shapes, 1 peak mid-morph
    const tx = centered || isMobile ? 0 : lerp(state.width * 0.21, state.width * 0.14, swirl);
    const ty = centered ? 4 : -10 + Math.sin(state.time * 0.25) * 14;
    const tz = 210 - state.warpBoost * 220 + swirl * 90;

    // Subtle soft aura backing
    const cProj = project(tx, ty, tz, fov, ox, oy);
    if (cProj) {
      const gr = baseR * cProj.s * 1.65;
      const g = ctx.createRadialGradient(cProj.x, cProj.y, 0, cProj.x, cProj.y, gr);
      g.addColorStop(0, rgba(state.curRgb, 0.14));
      g.addColorStop(0.5, rgba(state.curRgb2, 0.04));
      g.addColorStop(1, 'rgba(7,7,9,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cProj.x, cProj.y, gr, 0, Math.PI * 2); ctx.fill();
    }

    const pts = [];
    const mouseRx = state.smy * 0.26;
    const mouseRy = state.smx * 0.34;

    for (let i = 0; i < MORPH_COUNT; i++) {
      const s = MORPH_SEEDS[i];
      const pA = sampleShape(modeA, s, state.time);
      const pB = sampleShape(modeB, s, state.time);

      // Continuous interpolation with smooth curl vortex mid-morph!
      let x = lerp(pA[0], pB[0], u);
      let y = lerp(pA[1], pB[1], u);
      let z = lerp(pA[2], pB[2], u);

      if (swirl > 0.005) {
        const ang = s.phase + swirl * 1.45;
        const spread = swirl * 0.28 * (0.4 + s.r1);
        x += Math.cos(ang) * spread;
        y += Math.sin(ang * 1.3) * spread * 0.7;
        z += Math.sin(ang) * spread;
      }

      const rot = rotate3D([x * baseR, y * baseR, z * baseR], mouseRx, mouseRy, 0);
      const pr = project(tx + rot[0], ty + rot[1], tz + rot[2], fov, ox, oy);
      if (!pr) continue;

      const depthA = clamp(1 - (pr.z - (tz - baseR * 1.2)) / (baseR * 2.5), 0.18, 1);
      const col = i % 3 === 0 ? state.curRgb2 : state.curRgb;
      const rad = Math.max(0.8, s.size * pr.s * 1.15);

      ctx.fillStyle = rgba(col, depthA * (0.78 - swirl * 0.12));
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, rad, 0, Math.PI * 2);
      ctx.fill();

      pts.push({ x: pr.x, y: pr.y, a: depthA, i });
    }

    // Dynamic connecting wireframe strands between neighboring particles (crisper when settled, softer mid-morph)
    const maxDist = (isMobile ? 42 : 56) * (1 - swirl * 0.25);
    const edgeBaseAlpha = (0.34 - swirl * 0.18);
    ctx.lineWidth = 0.85;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      // Connect immediate sequence neighbor for clean structure (cube, wave, helix, ring)
      if (i + 1 < pts.length) {
        const b = pts[i + 1];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < maxDist * 1.35) {
          ctx.strokeStyle = rgba(state.curRgb, (1 - d / (maxDist * 1.35)) * Math.min(a.a, b.a) * edgeBaseAlpha);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      // Subtle proximity lattice lines
      const step = isMobile ? 6 : 4;
      for (let j = i + step; j < Math.min(pts.length, i + step * 5); j += step) {
        const b = pts[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < maxDist) {
          ctx.strokeStyle = rgba(state.curRgb2, (1 - d / maxDist) * Math.min(a.a, b.a) * edgeBaseAlpha * 0.65);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     12. Main Animation Loop
     ------------------------------------------------------------------------ */
  let lastScroll = state.scrollY;

  function animate(now) {
    if (!state.paused) {
      state.time = now * 0.001;
      state.scrollY = window.scrollY || 0;
      const rawVel = state.scrollY - lastScroll;
      lastScroll = state.scrollY;
      state.scrollVel = lerp(state.scrollVel, rawVel, 0.085);
      state.smoothScroll = lerp(state.smoothScroll, state.scrollY, 0.042);
      state.warpBoost = lerp(state.warpBoost, 0, 0.028);

      state.smx = lerp(state.smx, state.mx, 0.045);
      state.smy = lerp(state.smy, state.my, 0.045);

      const scrollFrac = clamp(state.smoothScroll / Math.max(1, state.maxScroll), 0, 1);
      const morph = getMorphState(scrollFrac);

      // Smoothly blend active act color with exact morph fraction (zero color cuts!)
      state.tgtRgb = morph.rgb1;
      state.tgtRgb2 = morph.rgb2;
      const detected = detectActiveAct();
      if (state.activeActKey !== detected) {
        state.activeActKey = detected;
        if (railActLabel) railActLabel.textContent = (ACTS[detected] || ACTS.hero).label;
      }
      for (let i = 0; i < 3; i++) {
        state.curRgb[i] = lerp(state.curRgb[i], state.tgtRgb[i], 0.045);
        state.curRgb2[i] = lerp(state.curRgb2[i], state.tgtRgb2[i], 0.045);
      }
      applyActColor(detected);

      const fov = 560 + clamp(Math.abs(state.scrollVel) * 2, 0, 130) - state.warpBoost * 150;
      const ox = state.width * 0.5 + state.smx * 24;
      const oy = state.height * 0.5 + state.smy * 16;

      ctx.clearRect(0, 0, state.width, state.height);

      if (!prefersReduced) {
        renderLightBeams(state.time);
        renderDust(fov, ox, oy);
        renderMorphCloud(morph, fov, ox, oy);
      }

      updateScrollChoreography();
    }

    requestAnimationFrame(animate);
  }

  /* ------------------------------------------------------------------------
     12. Backend Data-Load 3D Entrance Animation + Non-Intrusive Sync HUD
     ------------------------------------------------------------------------ */
  const animatedNodes = new WeakSet();
  const DATA_ITEM_SELECTOR =
    '#home-projects-grid > *, #home-achievements-grid > *, #home-certs-grid > *, .projects-list > *, #dynamic-achievements-container > *, #dynamic-announcements-container > *, .timeline > .tl-item, .edu-grid > .card, .skill-chips > .chip';

  function animateHydratedItems() {
    if (prefersReduced) return;
    const candidates = document.querySelectorAll(DATA_ITEM_SELECTOR);
    let staggerIdx = 0;
    candidates.forEach((el) => {
      if (animatedNodes.has(el)) return;
      animatedNodes.add(el);
      const delay = Math.min(staggerIdx * 70, 560);
      staggerIdx++;
      el.style.setProperty('--data-delay', delay + 'ms');
      el.classList.add('data-load-3d');
      // Remove class after animation finishes so scroll/tilt styles stay pure
      setTimeout(() => {
        el.classList.remove('data-load-3d');
      }, 950 + delay);
    });
  }

  // Non-intrusive corner status pill when /api/data is fetched (read-only wrapper)
  let syncPill = null;
  function showSyncPill(text, stateClass) {
    if (!syncPill) {
      syncPill = document.createElement('div');
      syncPill.id = 'sync-hud-3d';
      syncPill.setAttribute('role', 'status');
      syncPill.setAttribute('aria-live', 'polite');
      syncPill.innerHTML = '<span class="sync-dot"></span><span class="sync-text"></span>';
      document.body.appendChild(syncPill);
    }
    syncPill.classList.remove('is-syncing', 'is-done', 'is-hide');
    if (stateClass) syncPill.classList.add(stateClass);
    syncPill.querySelector('.sync-text').textContent = text;
  }

  if (typeof window.fetch === 'function' && !isIntro) {
    const origFetch = window.fetch.bind(window);
    window.fetch = function (...args) {
      const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
      const isDataApi = url.includes('/api/data');
      if (isDataApi) {
        showSyncPill('SYNCING LIVE DATA', 'is-syncing');
      }
      const p = origFetch(...args);
      if (isDataApi) {
        p.then((res) => {
          if (res && res.ok) {
            showSyncPill('LIVE DATA SYNCED', 'is-done');
            setTimeout(() => { if (syncPill) syncPill.classList.add('is-hide'); }, 1800);
          } else if (syncPill) {
            syncPill.classList.add('is-hide');
          }
        }).catch(() => {
          if (syncPill) syncPill.classList.add('is-hide');
        });
      }
      return p;
    };
  }

  /* ------------------------------------------------------------------------
     13. "Wanna say hi?" Quick Popup + Live Top Navbar Greeting
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  function getVisitorName() {
    try {
      const raw = localStorage.getItem('visitorAuth');
      if (!raw) return 'Guest';
      const parsed = JSON.parse(raw);
      return parsed && parsed.name && parsed.name.trim() ? parsed.name.trim() : 'Guest';
    } catch {
      return 'Guest';
    }
  }

  function syncNavbarGreeting(pulse) {
    const name = getVisitorName();
    document.querySelectorAll('.nav-right').forEach((navRight) => {
      let greet = navRight.querySelector('.navbar-greeting');
      let created = false;
      if (!greet) {
        greet = document.createElement('span');
        greet.className = 'navbar-greeting';
        greet.title = 'Click to say hi or update your name';
        navRight.appendChild(greet);
        created = true;
      }
      // Only mutate innerHTML when the name actually changes (prevents MutationObserver infinite loop!)
      if (created || greet.dataset.currentName !== name) {
        greet.dataset.currentName = name;
        greet.innerHTML = `Hi, ${escapeHtml(name)} <span style="font-size:1.1rem;">👋</span>`;
      }
      greet.style.cursor = 'pointer';
      if (!greet.dataset.sayHiBound) {
        greet.dataset.sayHiBound = '1';
        greet.addEventListener('click', () => openSayHiPopup(true));
      }
      if (pulse) {
        greet.classList.remove('greet-pulse');
        void greet.offsetWidth;
        greet.classList.add('greet-pulse');
      }
    });
  }

  let sayHiModal = null;
  function closeSayHiPopup(markDone) {
    if (markDone) localStorage.setItem('sayHiPopupDone', '1');
    if (sayHiModal) {
      sayHiModal.classList.remove('is-open');
      setTimeout(() => {
        if (sayHiModal) {
          sayHiModal.remove();
          sayHiModal = null;
        }
      }, 360);
    }
    document.removeEventListener('keydown', onSayHiEsc);
  }

  function onSayHiEsc(e) {
    if (e.key === 'Escape') closeSayHiPopup(true);
  }

  function openSayHiPopup(forceOpen) {
    if (sayHiModal || isIntro) return;
    if (!forceOpen && localStorage.getItem('sayHiPopupDone') === '1') return;

    let saved = { name: '', role: '', email: '', context: '' };
    try {
      const raw = JSON.parse(localStorage.getItem('visitorAuth') || '{}');
      saved = {
        name: raw.name || '',
        role: raw.role && raw.role !== 'Guest' ? raw.role : '',
        email: raw.email && raw.email !== 'Not provided' ? raw.email : '',
        context: raw.context && raw.context !== 'Not provided' ? raw.context : '',
      };
    } catch {}

    sayHiModal = document.createElement('div');
    sayHiModal.id = 'say-hi-popup';
    sayHiModal.setAttribute('role', 'dialog');
    sayHiModal.setAttribute('aria-modal', 'true');
    sayHiModal.setAttribute('aria-labelledby', 'sh-title');
    sayHiModal.innerHTML = `
      <div class="sh-card">
        <button type="button" class="sh-close" id="sh-close" aria-label="Close popup">&times;</button>
        <span class="sh-eyebrow">Quick intro &bull; All optional</span>
        <h3 id="sh-title" class="sh-title">Wanna say <span>hi?</span></h3>
        <p class="sh-sub">Drop your name so I can greet you properly up top — or skip anytime.</p>
        <form id="sh-form" class="sh-form" novalidate>
          <div class="sh-field">
            <label for="sh-name">Your Name</label>
            <input type="text" id="sh-name" placeholder="e.g., Arjun Kumar" value="${escapeHtml(saved.name)}" autocomplete="name">
          </div>
          <div class="sh-field">
            <label for="sh-role">I am a</label>
            <select id="sh-role">
              <option value="">Select role (optional)</option>
              <option value="Student" ${saved.role === 'Student' ? 'selected' : ''}>Student</option>
              <option value="Professor" ${saved.role === 'Professor' ? 'selected' : ''}>Professor</option>
              <option value="Recruiter" ${saved.role === 'Recruiter' ? 'selected' : ''}>Recruiter</option>
              <option value="Other" ${saved.role === 'Other' ? 'selected' : ''}>Other</option>
            </select>
          </div>
          <div class="sh-field">
            <label for="sh-email">Email ID</label>
            <input type="email" id="sh-email" placeholder="e.g., you@example.com" value="${escapeHtml(saved.email)}" autocomplete="email">
          </div>
          <div class="sh-field">
            <label for="sh-inst">Institution / Company</label>
            <input type="text" id="sh-inst" placeholder="e.g., VIT Vellore, Intel..." value="${escapeHtml(saved.context)}" autocomplete="organization">
          </div>
          <div class="sh-actions">
            <button type="button" id="sh-skip" class="sh-btn-skip">Skip</button>
            <button type="submit" class="sh-btn-submit">Say Hi ↗</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(sayHiModal);
    requestAnimationFrame(() => sayHiModal && sayHiModal.classList.add('is-open'));

    sayHiModal.addEventListener('click', (e) => {
      if (e.target === sayHiModal) closeSayHiPopup(true);
    });
    sayHiModal.querySelector('#sh-close').addEventListener('click', () => closeSayHiPopup(true));
    sayHiModal.querySelector('#sh-skip').addEventListener('click', () => closeSayHiPopup(true));
    document.addEventListener('keydown', onSayHiEsc);

    sayHiModal.querySelector('#sh-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = (sayHiModal.querySelector('#sh-name').value || '').trim();
      const roleVal = (sayHiModal.querySelector('#sh-role').value || '').trim();
      const emailVal = (sayHiModal.querySelector('#sh-email').value || '').trim();
      const instVal = (sayHiModal.querySelector('#sh-inst').value || '').trim();

      const payload = {
        name: nameVal,
        role: roleVal || 'Guest',
        email: emailVal || 'Not provided',
        context: instVal || 'Not provided',
      };
      localStorage.setItem('visitorAuth', JSON.stringify(payload));
      localStorage.setItem('sayHiPopupDone', '1');
      syncNavbarGreeting(true);

      // Silently send to existing Formspree endpoint only if the user filled at least one field
      if (nameVal || roleVal || emailVal || instVal) {
        try {
          fetch('https://formspree.io/f/xqejpvol', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              subject: 'New Portfolio Visitor (Say Hi)',
              name: nameVal || 'Anonymous',
              role: roleVal || 'Unspecified',
              email: emailVal || 'Not provided',
              institution: instVal || 'Not provided',
              _replyto: emailVal || 'visitor@kevenportfolio.com',
            }),
          }).catch(() => {});
        } catch {}
      }
      closeSayHiPopup(true);
    });
  }

  // Silky weighted desktop wheel drag on /home so every section glides deep in and out smoothly
  if (!isTouch && !prefersReduced && !isIntro && document.body.classList.contains('home-cinema-3d')) {
    let targetY = window.scrollY || 0;
    let currentY = targetY;
    let wheelActive = false;

    const wheelStep = () => {
      const diff = targetY - currentY;
      currentY += diff * 0.052; // Smooth, weighted drag settle
      window.scrollTo({ top: currentY, behavior: 'instant' });
      if (Math.abs(diff) > 0.4) {
        requestAnimationFrame(wheelStep);
      } else {
        currentY = targetY;
        wheelActive = false;
      }
    };

    window.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || e.metaKey) return;
        if (document.getElementById('say-hi-popup')) return;
        const sidebar = document.getElementById('premium-sidebar');
        if (sidebar && sidebar.classList.contains('active')) return;
        if (e.target.closest('#project-details-modal, #achievement-details-modal, #image-lightbox')) return;
        const horiz = e.target.closest('.projects-grid, .home-projects-grid');
        if (horiz && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

        e.preventDefault();
        if (!wheelActive) {
          currentY = window.scrollY || 0;
          targetY = currentY;
        }
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        // Resistance factor 0.40: long, weighted drag between sections
        targetY = clamp(targetY + e.deltaY * 0.40, 0, maxY);
        if (!wheelActive) {
          wheelActive = true;
          requestAnimationFrame(wheelStep);
        }
      },
      { passive: false }
    );

    window.addEventListener('scroll', () => {
      if (!wheelActive) {
        currentY = window.scrollY || 0;
        targetY = currentY;
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     14. Event Listeners & Init
     ------------------------------------------------------------------------ */
  window.addEventListener('resize', resizeCanvas, { passive: true });
  window.addEventListener('load', updateMaxScroll, { passive: true });
  document.addEventListener('visibilitychange', () => { state.paused = document.hidden; });

  if (!isTouch) {
    window.addEventListener(
      'pointermove',
      (e) => {
        state.mx = (e.clientX / Math.max(1, state.width)) * 2 - 1;
        state.my = (e.clientY / Math.max(1, state.height)) * 2 - 1;
      },
      { passive: true }
    );
  }

  const enterBtn = document.getElementById('enter-btn');
  if (enterBtn) {
    enterBtn.addEventListener('click', () => { state.warpBoost = 1.65; });
  }

  resizeCanvas();
  applyActColor(defaultPageAct);
  injectEditorialDetails();
  initActRail();
  syncNavbarGreeting(false);
  scanCards();
  animateHydratedItems();

  // Show "Wanna say hi?" popup only AFTER the visitor scrolls past the main Hero section
  if (document.querySelector('main > section.hero') && localStorage.getItem('sayHiPopupDone') !== '1') {
    let openedOnce = false;
    const onScrollPastHero = () => {
      if (openedOnce || localStorage.getItem('sayHiPopupDone') === '1') {
        window.removeEventListener('scroll', onScrollPastHero);
        return;
      }
      const heroEl = document.querySelector('main > section.hero');
      const threshold = heroEl ? Math.max(360, heroEl.offsetHeight * 0.68) : 500;
      if (window.scrollY >= threshold) {
        openedOnce = true;
        window.removeEventListener('scroll', onScrollPastHero);
        openSayHiPopup(false);
      }
    };
    window.addEventListener('scroll', onScrollPastHero, { passive: true });
  }

  // Debounced MutationObserver so DOM hydration never stalls or loops the main thread
  let moScheduled = false;
  const mo = new MutationObserver(() => {
    if (moScheduled) return;
    moScheduled = true;
    requestAnimationFrame(() => {
      moScheduled = false;
      scanCards();
      animateHydratedItems();
      syncNavbarGreeting(false);
      updateMaxScroll();
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });

  requestAnimationFrame(animate);
})();
