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
    // Slowed-down diagonal volumetric rays
    const beamDefs = [
      { x: w * 0.12, width: w * 0.24, a: 0.085, drift: Math.sin(t * 0.09) * 35 },
      { x: w * 0.42, width: w * 0.18, a: 0.06, drift: Math.cos(t * 0.07) * 28 },
      { x: w * 0.72, width: w * 0.22, a: 0.055, drift: Math.sin(t * 0.06 + 1) * 30 },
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
    const rx = 1.08 + state.smy * 0.18 + Math.sin(state.time * 0.1) * 0.06;
    const ry = state.smx * 0.24 + state.time * 0.04;
    const rz = -0.16;

    // Fine glowing inner circle track
    drawProjectedPath(circlePts, rBase * (1 + state.warpBoost * 0.9), tx, ty, tz, rx, ry, rz, fov, ox, oy, rgba(state.curRgb, 0.22), 1.1);
    drawProjectedPath(circlePts, rBase * 1.22, tx, ty, tz, rx - 0.14, -ry * 0.6, rz + 0.2, fov, ox, oy, rgba(state.curRgb2, 0.12), 0.9);

    // Sparkling particle halo ring
    for (let i = 0; i < haloPts.length; i++) {
      const hp = haloPts[i];
      const ang = hp.a + state.time * 0.075 + state.smoothScroll * 0.0009;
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
    const explode = 0.18 + 0.2 * (0.5 + 0.5 * Math.sin(state.time * 0.26 + scrollFrac * 4.5));
    const rx = state.time * 0.11 + state.smy * 0.38 + scrollFrac * 3.0;
    const ry = state.time * 0.15 + state.smx * 0.5 + scrollFrac * 3.6;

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

    drawProjectedPath(circlePts, r, tx, ty, tz, 1.25 + state.smy * 0.2, state.time * 0.16 + state.smx * 0.3, -0.35, fov, ox, oy, rgba(state.curRgb, 0.42), 1.5);
    drawProjectedPath(circlePts, r * 0.78, tx, ty, tz, 0.7 + state.smy * 0.16, -state.time * 0.2, 0.45, fov, ox, oy, rgba(state.curRgb2, 0.25), 1.1);
  }

  // ACT MODE 4: 3D Gyroscope Lattice (Skills / Toolkit)
  function renderGyro(fov, ox, oy) {
    const r = Math.min(state.width, state.height) * 0.25;
    const tx = isMobile ? 0 : state.width * 0.2;
    const tz = 240;
    const t = state.time * 0.45;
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

  function updateScrollChoreography() {
    // Use heavily smoothed scroll position so every section feels weighty & deliberate
    const sy = state.smoothScroll;
    const vh = state.height;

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
        dot.classList.toggle('is-active', r.top <= vh * 0.48 && r.bottom >= vh * 0.2);
      });
    }

    if (prefersReduced) return;

    // Dramatic Hero 3D "dive-through / fly-away" scroll exit (weighted inertia)
    if (heroTextEl && heroAvatarEl) {
      const hp = clamp(sy / (vh * 1.05), 0, 1);
      const he = hp * hp * (3 - 2 * hp);
      heroTextEl.style.transformOrigin = 'center center';
      heroTextEl.style.transform = `perspective(1200px) translate3d(0, ${(he * -75).toFixed(1)}px, ${(-he * 260).toFixed(1)}px) rotateX(${(he * 16).toFixed(2)}deg) scale(${(1 - he * 0.16).toFixed(4)})`;
      heroTextEl.style.opacity = clamp(1 - he * 1.15, 0, 1).toFixed(3);

      const avRy = state.smx * 12 + he * 26;
      const avRx = -state.smy * 10 - he * 10;
      heroAvatarEl.style.transformOrigin = 'center center';
      heroAvatarEl.style.transform = `perspective(1200px) translate3d(${(he * 35).toFixed(1)}px, ${(he * -55).toFixed(1)}px, ${(-he * 200).toFixed(1)}px) rotateX(${avRx.toFixed(2)}deg) rotateY(${avRy.toFixed(2)}deg) scale(${(1 - he * 0.22).toFixed(4)})`;
      heroAvatarEl.style.opacity = clamp(1 - he * 1.05, 0, 1).toFixed(3);
    }

    // Dramatic Cinema "Page Going In & Going Out" 3D scroll transitions on EVERY portfolio page
    const secs = document.querySelectorAll(
      'body.portfolio-mode main > section, body.portfolio-mode .achievement-section, body.portfolio-mode .contact-grid, body.portfolio-mode .projects-list-wrapper'
    );
    const scrollLag = state.scrollY - state.smoothScroll;
    for (const el of secs) {
      if (el.classList.contains('hero')) continue;
      // Avoid double-animating a wrapper nested inside an already-animated section
      if (el.parentElement && el.parentElement.closest('main > section') && !el.classList.contains('achievement-section')) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top > vh * 1.8 || rect.bottom < -vh * 1.0) continue;

      const secCenter = rect.top + scrollLag + rect.height * 0.5;
      const rel = (secCenter - vh * 0.5) / vh;

      const isHomeStage = document.body.classList.contains('home-cinema-3d');
      let enterT, leaveT;
      if (isHomeStage) {
        enterT = clamp((rel - 0.14) / 1.05, 0, 1);
        leaveT = clamp((-rel - 0.14) / 1.05, 0, 1);
      } else {
        enterT = clamp(((rect.top + scrollLag) - vh * 0.34) / (vh * 0.88), 0, 1);
        leaveT = clamp((vh * 0.32 - (rect.bottom + scrollLag)) / (vh * 0.82), 0, 1);
      }

      const eIn = enterT * enterT * (3 - 2 * enterT);
      const eOut = leaveT * leaveT * (3 - 2 * leaveT);

      const rx = isMobile
        ? eIn * 14 - eOut * 12
        : eIn * 24 - eOut * 20;
      const tz = isMobile
        ? -eIn * 150 - eOut * 120
        : -eIn * 320 - eOut * 280;
      const ty = eIn * 90 - eOut * 80;
      const sc = isMobile
        ? 1 - eIn * 0.1 - eOut * 0.09
        : 1 - eIn * 0.18 - eOut * 0.16;
      const op = clamp(1 - eIn * 0.92 - eOut * 0.92, 0.06, 1);

      el.style.transformOrigin = eOut > eIn ? 'center bottom' : 'center top';
      el.style.transform = `perspective(1400px) translate3d(0, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      el.style.opacity = op.toFixed(3);

      // Parallax drift on the giant ghosted outline numeral ("01", "02"...)
      const ghost = el.querySelector('.ghost-num-3d');
      if (ghost) {
        const gShift = eIn * 90 - eOut * 100;
        ghost.style.transform = `translate3d(0, ${gShift.toFixed(1)}px, 0)`;
      }

      // Subtle counter-parallax on section heading so title leads the transition
      const title = el.querySelector('.section-title');
      if (title) {
        const tY = eIn * 28 - eOut * 22;
        title.style.translate = `0px ${tY.toFixed(1)}px`;
      }

      // Staggered domino cascade on ALL inner cards across every page
      const cards = el.querySelectorAll(
        '.bento-grid > .card, .edu-grid > .card, .projects-grid > .proj-card, .projects-list > .proj-card, .contact-grid > .card, .about-flow-container > .flow-section'
      );
      cards.forEach((card, idx) => {
        const capped = Math.min(idx, 6);
        const delay = capped * 0.13;
        const cIn = clamp((eIn - delay * 0.32) / Math.max(0.32, 1 - delay * 0.32), 0, 1);
        const cOut = clamp((eOut - delay * 0.25) / Math.max(0.38, 1 - delay * 0.25), 0, 1);
        const cY = cIn * (58 + capped * 14) - cOut * (38 + capped * 9);
        const cX = isMobile ? 0 : (idx % 2 === 0 ? -1 : 1) * cIn * 24;
        const cSc = 1 - cIn * 0.09 - cOut * 0.06;
        const cOp = clamp(1 - cIn * 0.78 - cOut * 0.72, 0.12, 1);
        card.style.translate = `${cX.toFixed(1)}px ${cY.toFixed(1)}px`;
        card.style.scale = cSc.toFixed(4);
        card.style.opacity = cOp.toFixed(3);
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
      // Heavier, slower glass-slab inertia when tilting cards with the mouse
      cx = lerp(cx, tx, 0.04);
      cy = lerp(cy, ty, 0.04);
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
     11. Main Animation Loop
     ------------------------------------------------------------------------ */
  let lastScroll = state.scrollY;

  function animate(now) {
    if (!state.paused) {
      state.time = now * 0.001;
      state.scrollY = window.scrollY || 0;
      const rawVel = state.scrollY - lastScroll;
      lastScroll = state.scrollY;
      // Extra-slow weighted inertia across the entire site
      state.scrollVel = lerp(state.scrollVel, rawVel, 0.048);
      state.smoothScroll = lerp(state.smoothScroll, state.scrollY, 0.026);
      state.warpBoost = lerp(state.warpBoost, 0, 0.02);

      state.smx = lerp(state.smx, state.mx, 0.022);
      state.smy = lerp(state.smy, state.my, 0.022);

      // Update adaptive color act smoothly
      const detected = detectActiveAct();
      applyActColor(detected);
      for (let i = 0; i < 3; i++) {
        state.curRgb[i] = lerp(state.curRgb[i], state.tgtRgb[i], 0.018);
        state.curRgb2[i] = lerp(state.curRgb2[i], state.tgtRgb2[i], 0.018);
      }

      const scrollFrac = clamp(state.smoothScroll / Math.max(1, state.maxScroll), 0, 1);
      const fov = 560 + clamp(Math.abs(state.scrollVel) * 2, 0, 130) - state.warpBoost * 150;
      const ox = state.width * 0.5 + state.smx * 24;
      const oy = state.height * 0.5 + state.smy * 16;

      ctx.clearRect(0, 0, state.width, state.height);

      if (!prefersReduced) {
        renderLightBeams(state.time);
        renderDust(fov, ox, oy);

        const mode = (ACTS[state.activeActKey] || ACTS.hero).mode;
        if (mode === 'halo') {
          renderHalo(fov, ox, oy, isIntro || state.activeActKey === 'contact');
        } else if (mode === 'ring') {
          renderAboutGridRing(fov, ox, oy);
        } else if (mode === 'cube') {
          renderFracturingCube(fov, ox, oy, scrollFrac);
        } else if (mode === 'gyro') {
          renderGyro(fov, ox, oy);
        } else if (mode === 'wave') {
          renderWaveforms();
        } else if (mode === 'ribbon') {
          renderRibbon();
        } else if (mode === 'helix') {
          renderHelix(fov, ox, oy);
        }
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
      const delay = Math.min(staggerIdx * 160, 1400);
      staggerIdx++;
      el.style.setProperty('--data-delay', delay + 'ms');
      el.classList.add('data-load-3d');
      // Remove class after animation finishes so scroll/tilt styles stay pure
      setTimeout(() => {
        el.classList.remove('data-load-3d');
      }, 2150 + delay);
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

  // Weighted desktop mouse-wheel damping on EVERY portfolio page (tactile, lingering resistance)
  if (!isTouch && !prefersReduced && !isIntro && document.body.classList.contains('portfolio-mode')) {
    let targetY = window.scrollY || 0;
    let currentY = targetY;
    let wheelActive = false;

    const wheelStep = () => {
      const diff = targetY - currentY;
      currentY += diff * 0.036; // Extra-smooth, lingering inertial glide
      window.scrollTo({ top: currentY, behavior: 'instant' });
      if (Math.abs(diff) > 0.5) {
        requestAnimationFrame(wheelStep);
      } else {
        currentY = targetY;
        wheelActive = false;
      }
    };

    window.addEventListener(
      'wheel',
      (e) => {
        // Respect pinch-zoom, sidebar, modals, and horizontal/scrollable inner containers
        if (e.ctrlKey || e.metaKey) return;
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
        // Stronger resistance (0.30) so pushing pages in and out takes deliberate effort
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        targetY = clamp(targetY + e.deltaY * 0.30, 0, maxY);
        if (!wheelActive) {
          wheelActive = true;
          requestAnimationFrame(wheelStep);
        }
      },
      { passive: false }
    );

    // Keep target synced when clicking nav/anchor links or dragging scrollbar
    window.addEventListener('scroll', () => {
      if (!wheelActive) {
        currentY = window.scrollY || 0;
        targetY = currentY;
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     13. Live Navbar Greeting + Optional Welcome Popup (replaces /auth gate)
     ------------------------------------------------------------------------ */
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
      if (!greet) {
        greet = document.createElement('span');
        greet.className = 'navbar-greeting';
        greet.title = 'Click to personalize your name';
        navRight.appendChild(greet);
      }
      greet.innerHTML = `Hi, ${escapeHtml(name)} <span style="font-size:1.1rem;">👋</span>`;
      greet.style.cursor = 'pointer';
      if (!greet.dataset.popupBound) {
        greet.dataset.popupBound = '1';
        greet.addEventListener('click', () => openWelcomePopup(true));
      }
      if (pulse) {
        greet.classList.remove('greet-pulse');
        void greet.offsetWidth;
        greet.classList.add('greet-pulse');
      }
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  let welcomeModal = null;
  function closeWelcomePopup(markDismissed) {
    if (markDismissed) {
      localStorage.setItem('visitorPopupDone', '1');
    }
    if (welcomeModal) {
      welcomeModal.classList.remove('is-open');
      setTimeout(() => {
        if (welcomeModal) {
          welcomeModal.remove();
          welcomeModal = null;
        }
      }, 360);
    }
    document.removeEventListener('keydown', onPopupEsc);
  }

  function onPopupEsc(e) {
    if (e.key === 'Escape') closeWelcomePopup(true);
  }

  function openWelcomePopup(forceOpen) {
    if (welcomeModal || isIntro) return;
    if (!forceOpen && localStorage.getItem('visitorPopupDone') === '1') return;

    let saved = { name: '', email: '', role: '' };
    try {
      const raw = JSON.parse(localStorage.getItem('visitorAuth') || '{}');
      saved = {
        name: raw.name || '',
        email: raw.email && raw.email !== 'Not provided' ? raw.email : '',
        role: raw.role && raw.role !== 'Guest' ? raw.role : '',
      };
    } catch {}

    welcomeModal = document.createElement('div');
    welcomeModal.id = 'welcome-popup-3d';
    welcomeModal.setAttribute('role', 'dialog');
    welcomeModal.setAttribute('aria-modal', 'true');
    welcomeModal.setAttribute('aria-labelledby', 'wp-title');
    welcomeModal.innerHTML = `
      <div class="wp-card">
        <button type="button" class="wp-close" id="wp-close" aria-label="Close popup">&times;</button>
        <span class="wp-eyebrow">Personalize your visit &bull; All optional</span>
        <h3 id="wp-title" class="wp-title">Welcome<span>.</span></h3>
        <p class="wp-sub">Drop your name if you'd like a personal greeting in the top bar — or close this anytime.</p>
        <form id="wp-form" class="wp-form" novalidate>
          <div class="wp-field">
            <label for="wp-name">Your Name (Optional)</label>
            <input type="text" id="wp-name" placeholder="e.g., Arjun Kumar" value="${escapeHtml(saved.name)}" autocomplete="name">
          </div>
          <div class="wp-field">
            <label for="wp-email">Email ID (Optional)</label>
            <input type="email" id="wp-email" placeholder="e.g., you@example.com" value="${escapeHtml(saved.email)}" autocomplete="email">
          </div>
          <div class="wp-field">
            <label>You are a... (Optional)</label>
            <div class="wp-roles">
              ${['Student', 'Recruiter', 'Professor', 'Other'].map((r) => `
                <button type="button" class="wp-role-pill ${saved.role === r ? 'is-selected' : ''}" data-role="${r}">${r}</button>
              `).join('')}
            </div>
          </div>
          <div class="wp-actions">
            <button type="button" id="wp-skip" class="wp-btn-skip">Skip</button>
            <button type="submit" class="wp-btn-save">Continue ↗</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(welcomeModal);
    requestAnimationFrame(() => welcomeModal && welcomeModal.classList.add('is-open'));

    let selectedRole = saved.role || '';
    welcomeModal.querySelectorAll('.wp-role-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const role = btn.dataset.role;
        selectedRole = selectedRole === role ? '' : role;
        welcomeModal.querySelectorAll('.wp-role-pill').forEach((b) =>
          b.classList.toggle('is-selected', b.dataset.role === selectedRole)
        );
      });
    });

    welcomeModal.addEventListener('click', (e) => {
      if (e.target === welcomeModal) closeWelcomePopup(true);
    });
    welcomeModal.querySelector('#wp-close').addEventListener('click', () => closeWelcomePopup(true));
    welcomeModal.querySelector('#wp-skip').addEventListener('click', () => closeWelcomePopup(true));
    document.addEventListener('keydown', onPopupEsc);

    welcomeModal.querySelector('#wp-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = (welcomeModal.querySelector('#wp-name').value || '').trim();
      const emailVal = (welcomeModal.querySelector('#wp-email').value || '').trim();
      const payload = {
        name: nameVal,
        email: emailVal || 'Not provided',
        role: selectedRole || 'Guest',
        context: 'Home Welcome Popup',
      };
      localStorage.setItem('visitorAuth', JSON.stringify(payload));
      localStorage.setItem('visitorPopupDone', '1');
      syncNavbarGreeting(true);

      // Silently log to existing Formspree endpoint only if the user provided something
      if (nameVal || emailVal || selectedRole) {
        try {
          fetch('https://formspree.io/f/xqejpvol', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              subject: 'New Portfolio Visitor',
              name: nameVal || 'Anonymous',
              email: emailVal || 'Not provided',
              role: selectedRole || 'Unspecified',
              _replyto: emailVal || 'visitor@kevenportfolio.com',
            }),
          }).catch(() => {});
        } catch {}
      }
      closeWelcomePopup(true);
    });
  }

  /* ------------------------------------------------------------------------
     14. ECE Animated Interludes Between Every Section on /home
     ------------------------------------------------------------------------ */
  function injectEceDividers() {
    if (!document.body.classList.contains('home-cinema-3d')) return;
    const defs = [
      {
        after: 'home',
        label: 'CH1 // 100 MHz OSCILLOSCOPE',
        kind: 'scope',
        html: `<svg viewBox="0 0 600 48" preserveAspectRatio="none" aria-hidden="true">
          <path class="ece-wave" d="M0,24 Q25,4 50,24 T100,24 T150,24 T200,24 T250,24 T300,24 T350,24 T400,24 T450,24 T500,24 T550,24 T600,24"/>
          <path class="ece-wave ece-wave-alt" d="M0,24 Q25,42 50,24 T100,24 T150,24 T200,24 T250,24 T300,24 T350,24 T400,24 T450,24 T500,24 T550,24 T600,24"/>
        </svg>`,
      },
      {
        after: 'about',
        label: 'BUS // I²C · SPI · UART TRACE',
        kind: 'bus',
        html: `<div class="ece-bus-track" aria-hidden="true">
          <span class="ece-via"></span><span class="ece-line"><i class="ece-pkt"></i><i class="ece-pkt p2"></i></span>
          <span class="ece-node">IC</span><span class="ece-line"><i class="ece-pkt p3"></i></span><span class="ece-via"></span>
        </div>`,
      },
      {
        after: 'projects',
        label: 'CLK // DIGITAL TIMING DIAGRAM',
        kind: 'timing',
        html: `<svg viewBox="0 0 600 48" preserveAspectRatio="none" aria-hidden="true">
          <path class="ece-sq" d="M0,36 L40,36 L40,12 L80,12 L80,36 L120,36 L120,12 L160,12 L160,36 L200,36 L200,12 L240,12 L240,36 L280,36 L280,12 L320,12 L320,36 L360,36 L360,12 L400,12 L400,36 L440,36 L440,12 L480,12 L480,36 L520,36 L520,12 L560,12 L560,36 L600,36"/>
        </svg>`,
      },
      {
        after: 'skills',
        label: 'VDD 1.8V // CMOS LOGIC GATE',
        kind: 'cmos',
        html: `<div class="ece-cmos-bar" aria-hidden="true">
          <span class="ece-gate">AND</span><span class="ece-gate-wire"></span>
          <span class="ece-gate">NAND</span><span class="ece-gate-wire"></span>
          <span class="ece-gate">XOR</span><span class="ece-gate-wire"></span>
          <span class="ece-gate">DFF</span>
        </div>`,
      },
      {
        after: 'education',
        label: 'RF // 2.4 GHz SPECTRUM FFT',
        kind: 'fft',
        html: `<div class="ece-fft" aria-hidden="true">${'<i></i>'.repeat(18)}</div>`,
      },
      {
        after: 'home-achievements',
        label: 'RTL // VERILOG BITSTREAM LOCK',
        kind: 'rtl',
        html: `<div class="ece-rtl-strip" aria-hidden="true">
          <span>01001011 01001101 // ALWAYS @(POSEDGE CLK) &bull; OUT &lt;= READY &bull; 10110010 01101110 &bull; 01001011 01001101 //</span>
        </div>`,
      },
    ];

    defs.forEach(({ after, label, kind, html }) => {
      const sec = document.getElementById(after);
      if (!sec || sec.nextElementSibling?.classList.contains('ece-bridge')) return;
      const bridge = document.createElement('div');
      bridge.className = `ece-bridge ece-kind-${kind}`;
      bridge.setAttribute('aria-hidden', 'true');
      bridge.innerHTML = `<span class="ece-label">${label}</span><div class="ece-anim">${html}</div>`;
      sec.insertAdjacentElement('afterend', bridge);
    });
  }

  /* ------------------------------------------------------------------------
     15. Event Listeners & Init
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
  injectEceDividers();
  initActRail();
  syncNavbarGreeting(false);
  scanCards();
  animateHydratedItems();

  // Show the optional Welcome Popup once when landing on /home
  if (document.body.classList.contains('home-cinema-3d') && localStorage.getItem('visitorPopupDone') !== '1') {
    setTimeout(() => openWelcomePopup(false), 900);
  }

  const mo = new MutationObserver(() => {
    scanCards();
    animateHydratedItems();
    syncNavbarGreeting(false);
    updateMaxScroll();
  });
  mo.observe(document.body, { childList: true, subtree: true });

  requestAnimationFrame(animate);
})();
