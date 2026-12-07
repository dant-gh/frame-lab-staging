// Live Moti, on MotaMeet's own Moti renderer (the engine behind motameet.com and the social reels),
// drawing the rig and animations from the app's Rive file. Every frame starts from the rig's rest pose,
// so reactions can overlap freely and he always lands back in a perfect idle.
// Run is the motameet.com walk-in (the approved cycle, 50% faster); Walk is the reel kit's walk cycle:
// side-on, every curve eased, body bob on the upper body so the feet stay on the shadow.
(() => {
  const canvas = document.getElementById('moti-canvas');
  if (!canvas) return;
  const stageEl = canvas.closest('.moti-stage') || canvas.parentElement;
  const buttons = [...document.querySelectorAll('.moti-btn')];
  const ARTBOARD = 500;
  const FADE = 0.2; // s, poses blend in and out
  const SPEED = 1.5; // website speed-up for jump, turn and run
  const SIDE = 230; // artboard units from Moti's centre to fully off-canvas
  const POSE = {
    motiWave: 'Wave', motiJump: 'Jump', motiLaugh: 'Laugh', motiDelight: 'Delight', motiSurprised: 'Surprised',
    motiShrug: 'Shrug', motiPointLeft: 'Point Left', motiPointRight: 'Point Right', motiSmile1: 'Smile 1', motiSmile2: 'Smile 2',
  };
  const GAITS = {
    run: { cycle: 0.38 / SPEED, speed: 560, kit: false }, // motameet.com
    walk: { cycle: 0.38, speed: 230, kit: true }, // reel kit
  };

  const now = () => performance.now() / 1000;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeInOut = (p) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(p));
  const S = {
    moti: null, ctx: null, dur: {}, scale: 1, frame: 0, ready: false, gestures: [], timers: [],
    turn: { anim: null, p: 0, target: 0, rate: SPEED, pending: null, last: 0 },
    walk: { from: 0, to: 0, t0: 0, dur: 0.3 },
    gait: GAITS.walk, x: 0, last: 0,
    loco: null, // { dir, gait, wrapped, arriving }
  };
  const later = (ms, fn) => S.timers.push(setTimeout(fn, ms));
  const clearLater = () => { S.timers.forEach(clearTimeout); S.timers = []; };

  // --- turning: the rig's Turn Right / Turn Left scrubbed forward (side-on) and back (front) ---
  const TURN_ANIM = { 1: 'Turn Right', '-1': 'Turn Left' };
  function face(dir, rate = SPEED) {
    const tr = S.turn;
    if (dir === 0) { tr.pending = null; tr.target = 0; tr.rate = rate; return; }
    const anim = TURN_ANIM[dir];
    if (tr.anim === anim || tr.p <= 0) { tr.anim = anim; tr.pending = null; tr.target = S.dur[anim]; tr.rate = rate; }
    else { tr.pending = dir; tr.target = 0; tr.rate = SPEED; tr.nextRate = rate; }
  }
  function updateTurn(t) {
    const tr = S.turn, dt = Math.min(0.1, Math.max(0, t - tr.last)); tr.last = t;
    const step = dt * tr.rate;
    tr.p = tr.p < tr.target ? Math.min(tr.target, tr.p + step) : Math.max(tr.target, tr.p - step);
    if (tr.p <= 0 && tr.pending) { tr.anim = TURN_ANIM[tr.pending]; tr.target = S.dur[tr.anim]; tr.rate = tr.nextRate || SPEED; tr.pending = null; }
  }
  const facingDir = () => (S.turn.pending ?? (S.turn.target > 0 ? (S.turn.anim === 'Turn Left' ? -1 : 1) : 0));
  const TRANSFORM_KEYS = { 13: 'x', 14: 'y', 15: 'rotation', 16: 'scaleX', 17: 'scaleY', 24: 'x', 25: 'y' };
  function applyTurn(m, t) {
    updateTurn(t);
    const tr = S.turn;
    if (!tr.anim || tr.p <= 0) return;
    const before = [];
    for (const o of m.anims[tr.anim].objects) for (const p of o.props) {
      const key = TRANSFORM_KEYS[p.key];
      if (key) before.push([m.comps[o.id], m.setup[o.id], key, m.get(m.comps[o.id], key)]);
    }
    m.apply(tr.anim, Math.min(tr.p, S.dur[tr.anim] - 1e-3), 1);
    for (const [c, setup, key, cur] of before) c[key] = cur + (c[key] - m.get(setup, key));
  }

  // --- reactions: layered on idle, the newest hands off from the previous one on the same frame ---
  function gesture(name, rate = 1, blendIn = true) {
    if (!S.dur[name]) return;
    const t = now();
    S.gestures.forEach((g) => { g.end = Math.min(g.end, t); });
    S.gestures.push({ name, rate, t0: t, blendIn, end: t + S.dur[name] / rate });
  }
  function layersAt(t) {
    const d = S.dur;
    const layers = ['Idle Breath', 'Idle Blink', 'Idle Head Tilt'].map((a) => ({ anim: a, t: t % d[a], mix: 1 }));
    S.gestures = S.gestures.filter((g) => t < g.end + FADE);
    for (const g of S.gestures) {
      const mix = clamp01(Math.min(g.blendIn ? (t - g.t0) / FADE : 1, 1 - (t - g.end) / FADE));
      layers.push({ anim: g.name, t: Math.min((t - g.t0) * g.rate, d[g.name] - 1e-3), mix });
    }
    return layers;
  }

  // --- moving: run / walk off one side, come back in from the other, stop in the middle and face us ---
  const walkNow = () => { const w = S.walk; return w.from + (w.to - w.from) * easeInOut((now() - w.t0) / w.dur); };
  const setWalking = (on, dur = 0.3) => { S.walk = { from: walkNow(), to: on ? 1 : 0, t0: now(), dur }; };
  const edge = () => (canvas.width / 2) / S.scale + SIDE;
  function move(dir, kind) {
    clearLater();
    const gait = GAITS[kind];
    S.gait = gait;
    face(dir);
    setWalking(true, kind === 'run' ? 0.3 / SPEED : 0.4);
    S.loco = { dir, gait, wrapped: Math.abs(S.x) > 1 && Math.sign(S.x) !== dir ? 1 : 0, v: S.loco ? S.loco.v : 0 };
  }
  function updateLoco(t, dt) {
    const L = S.loco;
    if (!L) return;
    const accel = L.gait.kit ? 0.45 : 0.25; // s to full speed when setting off
    L.v = Math.min(1, L.v + dt / accel);
    // full stride all the way in: no braking slide, he stops on the spot when he reaches the middle
    S.x += L.dir * L.gait.speed * easeInOut(L.v) * dt;
    if (!L.wrapped && L.dir * S.x > edge()) { S.x = -L.dir * edge(); L.wrapped = 1; }
    if (L.wrapped && L.dir * S.x >= 0) {
      S.x = 0; S.loco = null;
      setWalking(false, 0.18); // feet settle under him in place
      face(0); // then turn to look at us
    }
  }

  // Procedural layer: idle sway always, plus the walk / run cycle.
  function addMotion(m, t) {
    const add = (id, key, v) => { const c = m.comps[id]; if (c) c[key] = m.get(c, key) + v; };
    add(42, 'rotation', 0.025 * Math.sin(t * 1.4));
    add(302, 'rotation', 0.05 * Math.sin(t * 1.4 - 0.9));
    add(268, 'rotation', 0.04 * Math.sin(t * 1.4 - 0.7));
    add(285, 'rotation', -0.04 * Math.sin(t * 1.4 - 0.7));
    const w = walkNow();
    if (w <= 0.001) return;
    const g = S.gait, dir = facingDir() || (S.loco ? S.loco.dir : 1);
    const ph = (t / g.cycle) * 2 * Math.PI;
    // run (website): bounce |sin|; walk (kit): the same rhythm on a smooth curve, no corners
    const b = g.kit ? 0.5 - 0.5 * Math.cos(2 * ph) : Math.abs(Math.sin(ph));
    const lift = (p) => (g.kit ? Math.pow(Math.max(0, Math.sin(p)), 1.5) : Math.max(0, Math.sin(p)));
    const stride = g.kit ? 13 : 16, step = g.kit ? 14 : 20;
    for (const [foot, inner, p] of [[6, 7, ph], [25, 26, ph + Math.PI]]) {
      add(foot, 'x', w * dir * -stride * Math.cos(p));
      add(foot, 'y', w * -step * lift(p));
      add(inner, 'rotation', w * dir * -0.35 * lift(p) * Math.cos(p));
    }
    if (g.kit) {
      // kit rule: bob the upper body (node 42), never the root, so his feet stay on the shadow
      add(42, 'y', w * (-7 * b + 2));
      add(42, 'rotation', w * dir * (0.05 + 0.04 * Math.sin(ph - 0.4)));
      add(372, 'scaleY', w * (0.04 * b - 0.02));
      add(372, 'scaleX', w * (-0.03 * b + 0.015));
      add(45, 'x', w * dir * 14 * Math.cos(ph)); add(53, 'x', w * dir * -14 * Math.cos(ph));
      add(45, 'y', w * -5 * b); add(53, 'y', w * -5 * b);
      add(60, 'y', w * 3 * Math.sin(2 * ph - 0.9));
      add(60, 'rotation', w * dir * -0.05 * Math.sin(ph - 0.7));
      add(302, 'rotation', w * 0.18 * Math.sin(2 * ph - 1.6));
      add(268, 'y', w * 3 * Math.sin(2 * ph - 1.3)); add(285, 'y', w * 3 * Math.sin(2 * ph - 1.3));
      add(268, 'rotation', w * 0.08 * Math.sin(2 * ph - 1.5)); add(285, 'rotation', w * -0.08 * Math.sin(2 * ph - 1.5));
      add(390, 'scaleX', w * -0.06 * b);
    } else {
      add(4, 'y', w * (-13 * b + 3));
      add(4, 'rotation', w * dir * 0.09 * Math.sin(ph));
      add(372, 'scaleY', w * (0.08 * b - 0.05));
      add(372, 'scaleX', w * (-0.06 * b + 0.04));
      add(42, 'rotation', w * dir * (0.08 + 0.07 * Math.sin(ph - 0.4)));
      add(45, 'x', w * dir * 18.4 * Math.cos(ph)); add(53, 'x', w * dir * -18.4 * Math.cos(ph));
      add(45, 'y', w * -9 * b); add(53, 'y', w * -9 * b);
      add(60, 'y', w * 5 * Math.sin(2 * ph - 0.9));
      add(60, 'rotation', w * dir * -0.09 * Math.sin(ph - 0.7));
      add(302, 'rotation', w * 0.28 * Math.sin(2 * ph - 1.6));
      add(268, 'y', w * 5 * Math.sin(2 * ph - 1.3)); add(285, 'y', w * 5 * Math.sin(2 * ph - 1.3));
      add(268, 'rotation', w * 0.12 * Math.sin(2 * ph - 1.5)); add(285, 'rotation', w * -0.12 * Math.sin(2 * ph - 1.5));
      add(390, 'scaleX', w * -0.14 * b);
    }
  }

  function resize() {
    if (!S.ctx) return;
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    S.scale = h / ARTBOARD;
  }

  function draw() {
    requestAnimationFrame(draw);
    const t = now(), dt = Math.min(0.05, Math.max(0, t - S.last)); S.last = t;
    updateLoco(t, dt);
    const ctx = S.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2 + (S.x - ARTBOARD / 2) * S.scale, 0);
    S.moti.render(ctx, layersAt(t), S.scale, S.frame++, (m) => { applyTurn(m, t); addMotion(m, t); });
    if (window.motiTeeth) window.motiTeeth(ctx, S.moti, S.scale);
  }

  const ACTIONS = {
    motiTurnLeft: () => { if (S.loco) return; clearLater(); face(-1); later(1300, () => face(0)); },
    motiTurnRight: () => { if (S.loco) return; clearLater(); face(1); later(1300, () => face(0)); },
    motiJump: () => gesture('Jump', 1, false),
    runLeft: () => move(-1, 'run'),
    runRight: () => move(1, 'run'),
    walkLeft: () => move(-1, 'walk'),
    walkRight: () => move(1, 'walk'),
  };
  const fire = (name) => {
    if (!S.ready || !name) return;
    if (ACTIONS[name]) ACTIONS[name](); else if (POSE[name]) gesture(POSE[name]);
  };

  const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const start = async () => {
    try {
      await load('../js/vendor/moti/moti_data.js');
      await load('../js/vendor/moti/moti_renderer.js');
      await load('../js/vendor/moti/moti_teeth.js').catch(() => {});
    } catch (e) { return; }
    S.moti = new window.Moti(window.MOTI_DATA);
    for (const name of Object.keys(S.moti.anims)) { const a = S.moti.anims[name]; S.dur[name] = a.duration / a.fps; }
    S.ctx = canvas.getContext('2d');
    resize();
    S.ready = true;
    S.last = now();
    requestAnimationFrame(draw);
    gesture('Wave');
    window.__moti = S;
  };

  const reactions = buttons.filter((b) => POSE[b.dataset.trigger] || /^motiTurn|motiJump/.test(b.dataset.trigger));
  buttons.forEach((b) => b.addEventListener('click', () => fire(b.dataset.trigger)));
  canvas.addEventListener('click', () => { if (reactions.length) fire(reactions[Math.floor(Math.random() * reactions.length)].dataset.trigger); });
  window.addEventListener('resize', resize);
  if (stageEl && 'ResizeObserver' in window) new ResizeObserver(resize).observe(stageEl);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { start(); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(canvas);
  } else start();
})();
