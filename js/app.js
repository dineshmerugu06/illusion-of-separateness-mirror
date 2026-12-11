/* The Illusion of Separateness — mirror (own code, procedural)
   One fixed WebGL canvas + scroll-scrubbed particle systems.
   No original models, shaders, textures or fonts are used. */
(function () {
  'use strict';

  /* ---------- Loader ---------- */
  var loader = document.getElementById('loader');
  function hideLoader() { if (loader) loader.classList.add('done'); }
  window.addEventListener('load', function () { setTimeout(hideLoader, 900); });
  setTimeout(hideLoader, 3500); /* never trap the visitor */
  var reloadBtn = document.getElementById('loader-reload');
  if (reloadBtn) reloadBtn.addEventListener('click', function () { location.reload(); });

  /* ---------- Header / menu / sound ---------- */
  var menu = document.getElementById('chapters-menu');
  var menuBtn = document.getElementById('chapters-btn');
  var closeBtn = document.getElementById('chapters-close');
  function setMenu(open) {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
  closeBtn.addEventListener('click', function () { setMenu(false); });
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  var soundBtn = document.getElementById('sound-btn');
  soundBtn.addEventListener('click', function () {
    var on = soundBtn.getAttribute('aria-pressed') === 'true';
    soundBtn.setAttribute('aria-pressed', String(!on));
    soundBtn.textContent = on ? 'Sound off' : 'Sound on';
  });

  /* ---------- Scroll state (0..1 per chapter) ---------- */
  var S = { hero: 1, intro: 0, edge: 0, breath: 0, water: 0, stars: 0, web: 0, closing: 0, scrollY: 0 };
  var chapterLink = document.getElementById('chapter-link');
  var CHAPTER_NAMES = { intro: 'Intro', edge: 'The Edge', breath: 'Breathe', water: 'The Water', stars: 'The Stars', web: 'The Web' };

  /* ---------- Beat fades + chapter progress (GSAP, with fallback) ---------- */
  function fallbackVisible() {
    document.querySelectorAll('.beat').forEach(function (b) { b.style.opacity = '1'; });
  }
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('.beat').forEach(function (beat) {
      gsap.fromTo(beat, { opacity: 0, y: 34 }, {
        opacity: 1, y: 0, ease: 'none',
        scrollTrigger: { trigger: beat, start: 'top 82%', end: 'top 42%', scrub: true }
      });
      gsap.to(beat, {
        opacity: 0, y: -24, ease: 'none',
        scrollTrigger: { trigger: beat, start: 'bottom 58%', end: 'bottom 22%', scrub: true }
      });
    });
    /* Hero fades out as Intro arrives */
    gsap.to('#hero .hero-text, #hero .cta, #hero .scroll-cue', {
      opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '#intro', start: 'top 92%', end: 'top 55%', scrub: true }
    });
    Object.keys(CHAPTER_NAMES).forEach(function (id) {
      ScrollTrigger.create({
        trigger: '#' + id, start: 'top bottom', end: 'bottom top',
        onUpdate: function (self) { S[id] = self.progress; },
        onToggle: function (self) { if (self.isActive) chapterLink.textContent = CHAPTER_NAMES[id]; }
      });
    });
    ScrollTrigger.create({
      trigger: '#hero', start: 'top top', end: 'bottom top',
      onUpdate: function (self) { S.hero = 1 - self.progress; }
    });
    ScrollTrigger.create({
      trigger: '#closing', start: 'top bottom', end: 'bottom bottom',
      onUpdate: function (self) { S.closing = self.progress; }
    });
    /* Edge scan line */
    var scan = document.getElementById('scanline');
    ScrollTrigger.create({
      trigger: '#edge', start: 'top top', end: 'bottom bottom',
      onUpdate: function (self) {
        var p = self.progress;
        scan.style.opacity = (p > 0.12 && p < 0.62) ? '1' : '0';
        scan.style.top = (12 + p * 62) + '%';
      }
    });
  } else {
    fallbackVisible();
  }

  /* ---------- Breath controls ---------- */
  var paused = false, rotateOff = false;
  var pauseBtn = document.getElementById('pause-motion');
  var stopBtn = document.getElementById('stop-rotation');
  pauseBtn.addEventListener('click', function () {
    paused = !paused;
    pauseBtn.setAttribute('aria-pressed', String(paused));
    pauseBtn.textContent = paused ? 'Resume motion' : 'Pause motion';
  });
  stopBtn.addEventListener('click', function () {
    rotateOff = !rotateOff;
    stopBtn.setAttribute('aria-pressed', String(rotateOff));
    stopBtn.textContent = rotateOff ? 'Resume rotation' : 'Stop rotation';
  });

  /* ---------- Intro trace interaction ---------- */
  var trace = (function () {
    var cv = document.getElementById('trace-canvas');
    var hint = document.getElementById('trace-hint');
    var prog = document.getElementById('trace-progress');
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height, cx = W / 2, cy = H * 0.46, rx = W * 0.44, ry = H * 0.46;
    var SEG = 72, touched = new Array(SEG).fill(false), done = false, kb = false;
    var dot = { a: -Math.PI / 2 };
    function segPoint(i) {
      var a = (i / SEG) * Math.PI * 2 - Math.PI / 2;
      return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, a: a };
    }
    function drawGuide() {
      ctx.clearRect(0, 0, W, H);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(247,247,247,.18)';
      ctx.setLineDash([2, 7]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function drawTrace() {
      drawGuide();
      ctx.lineCap = 'round';
      for (var i = 0; i < SEG; i++) {
        if (!touched[i]) continue;
        var p = segPoint(i), q = segPoint((i + 1) % SEG);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
        ctx.strokeStyle = '#7ee787';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#7ee787'; ctx.shadowBlur = 10;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      var d = segPoint(Math.round(((dot.a + Math.PI / 2) / (Math.PI * 2)) * SEG) % SEG);
      ctx.beginPath(); ctx.arc(d.x, d.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#7ee787'; ctx.shadowColor = '#7ee787'; ctx.shadowBlur = 16; ctx.fill();
      ctx.shadowBlur = 0;
    }
    function markNear(x, y) {
      var hit = false;
      for (var i = 0; i < SEG; i++) {
        var p = segPoint(i);
        if (Math.hypot(p.x - x, p.y - y) < 46) { touched[i] = true; hit = true; }
      }
      if (hit) update();
    }
    function update() {
      var n = touched.filter(Boolean).length;
      var pct = Math.round((n / SEG) * 100);
      prog.textContent = pct + '% traced';
      drawTrace();
      if (pct >= 96 && !done) {
        done = true;
        hint.textContent = 'The line is drawn. Now — is it real?';
        prog.textContent = 'Line complete';
      }
    }
    function pos(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    }
    var drawing = false;
    cv.addEventListener('pointerdown', function (e) { drawing = true; var p = pos(e); markNear(p.x, p.y); });
    cv.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pos(e); markNear(p.x, p.y); });
    window.addEventListener('pointerup', function () { drawing = false; });
    document.getElementById('trace-reset').addEventListener('click', function () {
      touched.fill(false); done = false;
      hint.textContent = 'Trace around the face — or scroll to continue.';
      prog.textContent = '0% traced'; drawTrace();
    });
    var kbBtn = document.getElementById('trace-keyboard');
    var keysNote = document.getElementById('trace-keys');
    kbBtn.addEventListener('click', function () {
      kb = !kb; keysNote.hidden = !kb;
      kbBtn.textContent = kb ? 'Drawing with keyboard…' : 'Draw with keyboard';
      if (kb) cv.focus();
    });
    var spaceDown = false;
    window.addEventListener('keydown', function (e) {
      if (!kb) return;
      var step = 0.09;
      if (e.key === 'ArrowLeft') { dot.a -= step; e.preventDefault(); }
      else if (e.key === 'ArrowRight') { dot.a += step; e.preventDefault(); }
      else if (e.key === ' ') { spaceDown = true; e.preventDefault(); }
      else if (e.key === 'Enter') { touched.fill(true); update(); return; }
      else return;
      if (spaceDown) { var d = segPoint(Math.round(((dot.a + Math.PI / 2) / (Math.PI * 2)) * SEG) % SEG); markNear(d.x, d.y); }
      drawTrace();
    });
    window.addEventListener('keyup', function (e) { if (e.key === ' ') spaceDown = false; });
    /* Scroll fallback: scrolling past the trace completes it */
    if (window.ScrollTrigger) {
      ScrollTrigger.create({
        trigger: '.trace-beat', start: 'top 30%',
        onEnter: function () { if (!done) { touched.fill(true); update(); } }
      });
    }
    drawTrace();
    return { complete: function () { return done; } };
  })();

  /* ---------- Three.js particle systems (all procedural) ---------- */
  var canvas = document.getElementById('gl');
  if (!window.THREE) { canvas.style.display = 'none'; return; }
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  var scene = new THREE.Scene();
  var world = new THREE.Group(); /* scaled down on narrow screens so the hands/figure fit */
  scene.add(world);
  var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 8.2);

  function pointsGeo(positions, colors) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    if (colors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors), 3));
    return g;
  }
  function makePoints(positions, colors, size, opacity) {
    var m = new THREE.PointsMaterial({
      size: size, vertexColors: !!colors, transparent: true, opacity: opacity,
      depthWrite: false, blending: THREE.AdditiveBlending,
      color: colors ? 0xffffff : 0xffffff, sizeAttenuation: true
    });
    var p = new THREE.Points(pointsGeo(positions, colors), m);
    p.userData.base = new Float32Array(positions);
    world.add(p);
    return p;
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pushPt(arr, x, y, z) { arr.push(x, y, z); }
  function pushCol(arr, r, g, b) { arr.push(r, g, b); }

  /* Nebula: 2200 stars, blue left / orange right / bright top-right */
  var nebPos = [], nebCol = [];
  for (var i = 0; i < 2200; i++) {
    var th = rand(0, Math.PI * 2), ph = Math.acos(rand(-1, 1)), r = rand(4, 11);
    var x = r * Math.sin(ph) * Math.cos(th), y = r * Math.sin(ph) * Math.sin(th) * 0.62, z = rand(-4, -1);
    pushPt(nebPos, x, y, z);
    if (x < -1) pushCol(nebCol, 0.45, 0.6, 1);
    else if (x > 1.5) pushCol(nebCol, 1, 0.55, 0.25);
    else pushCol(nebCol, 0.9, 0.9, 1);
  }
  var nebula = makePoints(nebPos, nebCol, 0.045, 0.9);

  /* Hands: palm ellipsoid + 5 finger capsules each, reaching to centre */
  function handPoints(mirror, cr, cg, cb) {
    var pos = [], col = [];
    function blob(cx, cy, cz, sx, sy, sz, n) {
      for (var k = 0; k < n; k++) {
        var t = rand(0, Math.PI * 2), p = Math.acos(rand(-1, 1));
        pushPt(pos,
          cx + sx * Math.sin(p) * Math.cos(t),
          cy + sy * Math.sin(p) * Math.sin(t),
          cz + sz * Math.cos(p));
        pushCol(col, cr * rand(0.7, 1), cg * rand(0.7, 1), cb * rand(0.7, 1));
      }
    }
    function finger(bx, by, len, ang, n) {
      for (var k = 0; k < n; k++) {
        var t = k / n;
        var fx = bx + Math.cos(ang) * len * t * mirror;
        var fy = by + Math.sin(ang) * len * t;
        pushPt(pos, fx + rand(-0.05, 0.05), fy + rand(-0.05, 0.05), rand(-0.09, 0.09));
        pushCol(col, cr, cg, cb);
      }
    }
    var px = -1.9 * mirror;
    blob(px, -0.15, 0, 0.5, 0.8, 0.28, 700);           /* palm, elongated toward fingers */
    finger(px + 0.42 * mirror, 0.42, 1.5, 0.28, 280);  /* index */
    finger(px + 0.46 * mirror, 0.16, 1.65, 0.08, 320); /* middle — longest, tip near centre */
    finger(px + 0.44 * mirror, -0.1, 1.55, -0.14, 300);/* ring */
    finger(px + 0.38 * mirror, -0.36, 1.25, -0.36, 240);/* pinky */
    finger(px + 0.3 * mirror, -0.52, 0.85, -1.05, 200);/* thumb */
    return { pos: pos, col: col };
  }
  var hl = handPoints(1, 0.75, 0.85, 1);    /* blue-white, from left */
  var hr = handPoints(-1, 1, 0.72, 0.3);    /* gold, from right */
  var handL = makePoints(hl.pos, hl.col, 0.055, 1);
  var handR = makePoints(hr.pos, hr.col, 0.055, 1);
  /* Faint dotted thread between fingertips */
  var threadPos = [], threadCol = [];
  for (var d = 0; d < 26; d++) {
    var t = d / 25;
    pushPt(threadPos, -0.32 + t * 0.64, 0.28 + Math.sin(t * Math.PI) * 0.12, 0);
    pushCol(threadCol, 0.9, 0.9, 1);
  }
  var thread = makePoints(threadPos, threadCol, 0.05, 0.85);

  /* Bust: ellipsoid head with jaw taper */
  function headPositions() {
    var pos = [];
    for (var k = 0; k < 4200; k++) {
      var t = rand(0, Math.PI * 2), p = Math.acos(rand(-1, 1));
      var y = Math.cos(p) * 1.32;
      var taper = y < -0.4 ? 1 - (-0.4 - y) * 0.32 : 1;
      pushPt(pos,
        Math.sin(p) * Math.cos(t) * 1.08 * taper,
        y - 0.15,
        Math.sin(p) * Math.sin(t) * 0.95 * taper);
    }
    return pos;
  }
  var bustBase = headPositions();
  var bustCol = [];
  for (var b = 0; b < bustBase.length / 3; b++) pushCol(bustCol, 0.72, 0.74, 0.78);
  var bust = makePoints(bustBase, bustCol, 0.05, 0);
  var spherePos = [];
  for (var s = 0; s < bustBase.length / 3; s++) {
    var st = rand(0, Math.PI * 2), sp = Math.acos(rand(-1, 1));
    pushPt(spherePos, Math.sin(sp) * Math.cos(st) * 1.7, Math.cos(sp) * 1.7, Math.sin(sp) * Math.sin(st) * 1.7);
  }
  var cloudPos = [];
  for (var c = 0; c < bustBase.length / 3; c++) pushPt(cloudPos, rand(-3.4, 3.4), rand(-2.2, 2.2), rand(-1.5, 0.5));

  /* Lungs: two ellipsoids + branching bronchial tree */
  var lungPos = [], lungCol = [];
  function lung(cx) {
    for (var k = 0; k < 1300; k++) {
      var t = rand(0, Math.PI * 2), p = Math.acos(rand(-1, 1));
      pushPt(lungPos, cx + Math.sin(p) * Math.cos(t) * 0.62, Math.cos(p) * 1.15 - 0.2, Math.sin(p) * Math.sin(t) * 0.42);
      pushCol(lungCol, 0.35, 0.85, 0.8);
    }
  }
  lung(-0.78); lung(0.78);
  function branch(x, y, z, dx, dy, dz, len, depth) {
    if (depth === 0) return;
    var steps = 14;
    for (var k = 0; k < steps; k++) {
      var t = k / steps;
      pushPt(lungPos, x + dx * len * t + rand(-0.02, 0.02), y + dy * len * t, z + dz * len * t + rand(-0.02, 0.02));
      pushCol(lungCol, 0.5, 1, 0.9);
    }
    var nx = x + dx * len, ny = y + dy * len, nz = z + dz * len;
    branch(nx, ny, nz, dx * 0.7 - 0.45, dy * 0.7 - 0.25, dz, len * 0.62, depth - 1);
    branch(nx, ny, nz, dx * 0.7 + 0.45, dy * 0.7 - 0.25, dz, len * 0.62, depth - 1);
  }
  branch(0, 1.05, 0, -0.25, -1, 0, 0.85, 4);
  branch(0, 1.05, 0, 0.25, -1, 0, 0.85, 4);
  var lungs = makePoints(lungPos, lungCol, 0.05, 0);
  lungs.material.opacity = 0;

  /* Figure: capsule skeleton (head, torso, arms, legs) */
  var figBase = [], figCol = [], figArmIdx = [];
  function limb(x1, y1, x2, y2, n, arm, spread) {
    for (var k = 0; k < n; k++) {
      var t = k / n;
      if (arm) figArmIdx.push(figBase.length / 3);
      pushPt(figBase, x1 + (x2 - x1) * t + rand(-spread, spread), y1 + (y2 - y1) * t + rand(-spread, spread), rand(-0.14, 0.14));
      pushCol(figCol, 0.35, 0.85, 0.8);
    }
  }
  (function () { /* head */
    for (var k = 0; k < 500; k++) {
      var t = rand(0, Math.PI * 2), p = Math.acos(rand(-1, 1));
      pushPt(figBase, Math.sin(p) * Math.cos(t) * 0.4, 2.05 + Math.cos(p) * 0.44, Math.sin(p) * Math.sin(t) * 0.34);
      pushCol(figCol, 0.35, 0.85, 0.8);
    }
  })();
  limb(0, 1.7, 0, 0.1, 700, false, 0.17);         /* torso */
  limb(0, 1.55, -0.55, 0.75, 320, true, 0.13);    /* L arm down */
  limb(0, 1.55, 0.55, 0.75, 320, true, 0.13);     /* R arm down */
  limb(0, 0.1, -0.35, -1.7, 380, false, 0.13);    /* L leg */
  limb(0, 0.1, 0.35, -1.7, 380, false, 0.13);     /* R leg */
  var figure = makePoints(figBase, figCol, 0.055, 0);
  var figBaseArr = new Float32Array(figBase);
  var figOutArr = new Float32Array(figBase);   /* arms outstretched */
  figArmIdx.forEach(function (idx, j) {
    var isLeft = j < 320;
    var t = (j % 320) / 320;
    figOutArr[idx * 3] = (isLeft ? -1 : 1) * (0.15 + t * 1.5);
    figOutArr[idx * 3 + 1] = 1.55 + t * 0.3;
  });
  var figBurst = [];
  for (var f = 0; f < figBase.length / 3; f++) {
    var bt = rand(0, Math.PI * 2), bp = Math.acos(rand(-1, 1)), br = rand(2.5, 5);
    pushPt(figBurst, Math.sin(bp) * Math.cos(bt) * br, Math.cos(bp) * br * 0.7, Math.sin(bp) * Math.sin(bt) * br - 1);
  }
  var figBurstArr = new Float32Array(figBurst);

  /* Galaxy: spiral arms */
  var galPos = [], galCol = [];
  for (var g = 0; g < 6000; g++) {
    var arm = (g % 3) / 3 * Math.PI * 2;
    var rr = Math.pow(Math.random(), 0.6) * 3.4;
    var a = arm + rr * 0.85;
    var gx = Math.cos(a) * rr + rand(-0.22, 0.22) * (1 - rr / 4);
    var gy = Math.sin(a) * rr * 0.55 + rand(-0.16, 0.16) * (1 - rr / 4);
    pushPt(galPos, gx, gy, rand(-0.7, 0.3));
    var warm = Math.random();
    if (warm < 0.55) pushCol(galCol, 1, 0.75, 0.4);
    else if (warm < 0.85) pushCol(galCol, 1, 1, 1);
    else pushCol(galCol, 0.5, 0.65, 1);
  }
  var galaxy = makePoints(galPos, galCol, 0.05, 0);

  /* Waterline */
  var lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4, 0.9, 0), new THREE.Vector3(4, 0.9, 0)
  ]);
  var waterline = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x7fd4e8, transparent: true, opacity: 0 }));
  world.add(waterline);

  /* ---------- The Web: 2D morph canvas (neuron -> mycelium -> galaxy) ---------- */
  var morphCv = document.getElementById('morph');
  var mctx = morphCv.getContext('2d');
  function sizeMorph() {
    morphCv.width = window.innerWidth; morphCv.height = window.innerHeight;
  }
  sizeMorph();
  var NODES = 200, layouts = [[], [], []];
  (function buildLayouts() {
    for (var i = 0; i < NODES; i++) {
      /* neuron: central body + dendrite rays */
      var a = rand(0, Math.PI * 2), r = Math.pow(Math.random(), 0.5);
      layouts[0].push({ x: 0.5 + Math.cos(a) * r * 0.34, y: 0.5 + Math.sin(a) * r * 0.30 });
      /* mycelium: branching threads from bottom */
      layouts[1].push({ x: rand(0.06, 0.94), y: 0.12 + Math.pow(Math.random(), 1.6) * 0.76 });
      /* galaxy: spiral */
      var arm = (i % 3) / 3 * Math.PI * 2, rr = Math.pow(Math.random(), 0.6) * 0.36;
      var aa = arm + rr * 6;
      layouts[2].push({ x: 0.5 + Math.cos(aa) * rr, y: 0.5 + Math.sin(aa) * rr * 0.62 });
    }
  })();
  function drawMorph(t) {
    /* t: 0 neuron -> 0.5 mycelium -> 1 galaxy */
    var w = morphCv.width, h = morphCv.height, s = Math.min(w, h);
    mctx.clearRect(0, 0, w, h);
    var from = t < 0.5 ? 0 : 1, to = t < 0.5 ? 1 : 2, lt = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    function P(i) {
      var A = layouts[from][i], B = layouts[to][i];
      return { x: (A.x + (B.x - A.x) * lt) * w, y: (A.y + (B.y - A.y) * lt) * h };
    }
    var pts = [];
    for (var i = 0; i < NODES; i++) pts.push(P(i));
    /* proximity edges only — an organic network, never a scribble of long chords */
    var maxD = Math.min(w, h) * 0.085;
    mctx.lineWidth = 1;
    mctx.strokeStyle = 'rgba(237,236,235,.26)';
    for (var a = 0; a < NODES; a++) {
      for (var b = a + 1; b < NODES; b++) {
        var dx = pts[a].x - pts[b].x, dy = pts[a].y - pts[b].y;
        if (dx * dx + dy * dy < maxD * maxD) {
          mctx.beginPath(); mctx.moveTo(pts[a].x, pts[a].y); mctx.lineTo(pts[b].x, pts[b].y); mctx.stroke();
        }
      }
    }
    for (var i2 = 0; i2 < NODES; i2++) {
      var p = pts[i2];
      mctx.beginPath(); mctx.arc(p.x, p.y, 1.6 + (i2 % 3) * 0.7, 0, Math.PI * 2);
      mctx.fillStyle = i2 % 7 === 0 ? 'rgba(94,200,192,.9)' : 'rgba(237,236,235,.85)';
      mctx.fill();
    }
    /* mushroom silhouette hint in the mycelium phase */
    if (t > 0.25 && t < 0.75) {
      var alpha = 0.5 - Math.abs(t - 0.5);
      mctx.fillStyle = 'rgba(237,236,235,' + (alpha * 0.32).toFixed(2) + ')';
      mctx.beginPath();
      mctx.arc(w * 0.5, h * 0.42, s * 0.06, Math.PI, 0);
      mctx.fill();
      mctx.fillRect(w * 0.5 - s * 0.009, h * 0.42, s * 0.018, s * 0.055);
    }
  }

  /* ---------- Scroll -> visuals ---------- */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  var pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', function (e) {
    pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  var clock = new THREE.Clock();
  var animT = 0; /* advances only while motion is not paused */

  function tick() {
    requestAnimationFrame(tick);
    var dt = Math.min(clock.getDelta(), 0.05);
    var t = clock.elapsedTime;
    if (paused) dt = 0;
    animT += dt;

    var heroP = S.hero, introP = S.intro, edgeP = S.edge, breathP = S.breath,
        waterP = S.water, starsP = S.stars, webP = S.web, closeP = S.closing;

    /* Nebula: always present, dims slightly in the Web */
    nebula.material.opacity = lerp(0.9, 0.45, smooth(clamp01(webP)));
    nebula.rotation.y += dt * 0.008;
    nebula.rotation.x = pointer.y * 0.03;

    /* Hands: hero only */
    var handsO = clamp01(heroP * 1.4 - introP * 1.6);
    handL.material.opacity = handsO; handR.material.opacity = handsO;
    thread.material.opacity = handsO * 0.85;
    var handSway = Math.sin(t * 0.5) * 0.05;
    handL.position.y = handSway; handR.position.y = -handSway;
    handL.position.x = -introP * 1.2; handR.position.x = introP * 1.2;

    /* Bust: Intro blur->solid (stays hidden through the hero), Edge scan + dissolve to sphere */
    var bustVis = smooth(clamp01((introP - 0.05) / 0.35)) * (1 - smooth(clamp01((edgeP - 0.72) / 0.2)));
    bust.material.opacity = bustVis * (0.35 + 0.65 * smooth(clamp01(introP * 1.4)));
    bust.material.size = 0.075 - 0.025 * smooth(clamp01(introP));
    bust.rotation.y = lerp(-0.55, pointer.x * 0.35, smooth(clamp01(introP)));
    bust.rotation.x = pointer.y * 0.08;
    /* Edge: colour shifts grey -> orange as the scan passes; positions bust -> cloud -> sphere */
    var dissolve = smooth(clamp01((edgeP - 0.55) / 0.4));
    var scatter = Math.sin(clamp01((edgeP - 0.45) / 0.5) * Math.PI);
    var posAttr = bust.geometry.attributes.position;
    var colAttr = bust.geometry.attributes.color;
    for (var i = 0; i < posAttr.count; i++) {
      var bx = bustBase[i * 3], by = bustBase[i * 3 + 1], bz = bustBase[i * 3 + 2];
      var cx = cloudPos[i * 3], cy = cloudPos[i * 3 + 1], cz = cloudPos[i * 3 + 2];
      var sx = spherePos[i * 3], sy = spherePos[i * 3 + 1], sz = spherePos[i * 3 + 2];
      var mx = lerp(bx, cx, scatter), my = lerp(by, cy, scatter), mz = lerp(bz, cz, scatter);
      posAttr.array[i * 3] = lerp(mx, sx, dissolve);
      posAttr.array[i * 3 + 1] = lerp(my, sy, dissolve);
      posAttr.array[i * 3 + 2] = lerp(mz, sz, dissolve);
      var orange = smooth(clamp01((edgeP - 0.1) / 0.5));
      colAttr.array[i * 3] = lerp(0.72, 1, orange);
      colAttr.array[i * 3 + 1] = lerp(0.74, 0.48, orange);
      colAttr.array[i * 3 + 2] = lerp(0.78, 0.16, orange);
    }
    posAttr.needsUpdate = true; colAttr.needsUpdate = true;

    /* Lungs: Breath only; scroll expands, scroll back releases */
    var breathVis = clamp01(Math.min(breathP * 2, 1) - Math.max(0, breathP - 0.82) * 6);
    lungs.material.opacity = breathVis * 0.9;
    var expand = 1 + 0.28 * smooth(clamp01((breathP - 0.15) / 0.5));
    lungs.scale.setScalar(expand);
    lungs.rotation.y = rotateOff ? 0 : Math.sin(animT * 0.25) * 0.5;
    lungs.rotation.y += pointer.x * 0.12;
    lungs.rotation.x = pointer.y * 0.12;
    lungs.position.y = Math.sin(t * 0.9) * (paused ? 0 : 0.03);

    /* Figure: Water (teal, waterline) -> Stars (gradient, arms out, explode) */
    var figVis = clamp01(Math.min(waterP * 2, 1) + Math.min(starsP * 2, 1));
    figVis = clamp01(figVis - Math.max(0, starsP - 0.78) * 5);
    figure.material.opacity = figVis * 0.95;
    waterline.material.opacity = clamp01(waterP * 2) * (1 - smooth(clamp01(starsP * 1.6))) * 0.8;
    var armsOut = smooth(clamp01((starsP - 0.3) / 0.4));
    var explode = smooth(clamp01((starsP - 0.72) / 0.25));
    var fAttr = figure.geometry.attributes.position;
    var fCol = figure.geometry.attributes.color;
    for (var j = 0; j < fAttr.count; j++) {
      var fx = lerp(figBaseArr[j * 3], figOutArr[j * 3], armsOut);
      var fy = lerp(figBaseArr[j * 3 + 1], figOutArr[j * 3 + 1], armsOut);
      var fz = lerp(figBaseArr[j * 3 + 2], figOutArr[j * 3 + 2], armsOut);
      fAttr.array[j * 3] = lerp(fx, figBurstArr[j * 3], explode);
      fAttr.array[j * 3 + 1] = lerp(fy, figBurstArr[j * 3 + 1], explode);
      fAttr.array[j * 3 + 2] = lerp(fz, figBurstArr[j * 3 + 2], explode);
      /* teal -> orange gradient with height as Stars progresses */
      var gMix = smooth(clamp01((starsP - 0.15) / 0.5));
      fCol.array[j * 3] = lerp(0.35, 1, gMix);
      fCol.array[j * 3 + 1] = lerp(0.85, 0.55, gMix);
      fCol.array[j * 3 + 2] = lerp(0.8, 0.2, gMix);
    }
    fAttr.needsUpdate = true; fCol.needsUpdate = true;
    figure.position.y = Math.sin(t * 0.6) * 0.04;

    /* Galaxy: grows at the end of Stars, hides while the Web morph plays, returns for closing */
    var webActive = smooth(clamp01(webP * 1.6)) * (1 - closeP);
    var galVis = clamp01(Math.max((starsP - 0.7) * 3, closeP) - webActive * 0.95);
    galaxy.material.opacity = galVis * 0.95;
    galaxy.rotation.z += dt * (paused ? 0 : 0.03);
    galaxy.rotation.x = -0.5 + pointer.y * 0.1;
    var galScale = 0.7 + 0.5 * smooth(clamp01(galVis));
    galaxy.scale.setScalar(galScale);

    /* Web morph canvas */
    if (webP > 0.02 && webP < 0.995) {
      morphCv.style.opacity = '1';
      drawMorph(clamp01((webP - 0.08) / 0.84));
    } else {
      morphCv.style.opacity = '0';
    }

    /* Camera drift with scroll */
    camera.position.x = pointer.x * 0.25;
    camera.position.y = -pointer.y * 0.15;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    /* narrow screens: shrink the whole particle world so hands/figure fit the width,
       and lift it so the visuals sit above the bottom-anchored text instead of through it */
    var aspect = w / h;
    world.scale.setScalar(aspect < 0.9 ? Math.max(0.45, aspect * 1.25) : 1);
    world.position.y = aspect < 0.9 ? 1.25 : 0;
    sizeMorph();
  }
  window.addEventListener('resize', resize);
  resize();
  tick();
})();
