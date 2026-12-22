/* Frame Lab logo in motion — 1.05 s, then a hold. Positive colour: red mark, ink type on white.
   The two L shapes are point-mirrored around the mark's centre (12, 14), so every step
   of one is the other rotated 180°: they draw a square frame, slide one bar apart and
   snap to the logomark. The wordmark then steps in letter by letter.
   Geometry in grid units: the mark is 24 × 28 (assets/brand/framelab-mark.svg − 8, 6). */
(() => {
  const svg = document.querySelector('[data-fl-motion]');
  if (!svg) return;
  const $ = (s) => svg.querySelector(s);
  const L1 = { t: $('#flT'), l: $('#flL') };
  const L2 = { t: $('#flB'), l: $('#flR') };   // L2 = L1 rotated 180°
  const word = $('.flm-word'), clip = $('#flClipR'), mark = $('.flm-mark');

  // L1's bars [x, y, w, h]: square frame → slid apart → logomark
  const FRAME = { t: [0, 2, 20, 4], l: [0, 2, 4, 24] };
  const SHIFT = { t: [0, 6, 20, 4], l: [0, 6, 4, 24] };
  const MARK  = { t: [0, 6, 18, 4], l: [0, 6, 4, 22] };

  const clamp = (v) => Math.min(1, Math.max(0, v));
  // easing curves: expo out for the draw, quint in-out for the slide, back out (a small overshoot) to settle
  const E = {
    expoOut: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    quintInOut: (t) => (t < .5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
    backOut: (t, c = 1.9) => 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2),
  };
  const seg = (t, a, b, e = E.quintInOut) => { const k = clamp((t - a) / (b - a)); return k <= 0 ? 0 : k >= 1 ? 1 : e(k); };
  const mix = (A, B, k) => A.map((v, i) => v + (B[i] - v) * k);
  const mirror = ([x, y, w, h]) => [24 - x - w, 28 - y - h, w, h];
  const set = (el, [x, y, w, h]) => { el.setAttribute('x', x); el.setAttribute('y', y); el.setAttribute('width', Math.max(0, w)); el.setAttribute('height', Math.max(0, h)); };

  let ends = [], x0 = 0;
  const measure = () => {
    const bb = word.getBBox();
    x0 = bb.x - 2;
    clip.setAttribute('x', x0); clip.setAttribute('y', bb.y - 2); clip.setAttribute('height', bb.height + 4);
    ends = [];
    for (let i = 0; i < word.getNumberOfChars(); i++) {
      if (!word.textContent[i].trim()) continue;
      const e = word.getExtentOfChar(i);
      ends.push(e.x + e.width + .4);
    }
  };

  const RUN = 1050, LOOP = 4000;
  const draw = (ms) => {
    const t = ms % LOOP;
    // the frame grows in and draws (0–380), slides apart (360–600), snaps with a settle (580–800)
    const kt = seg(t, 0, 260, E.expoOut), kl = seg(t, 90, 380, E.expoOut);
    const ks = seg(t, 360, 600, E.quintInOut), km = seg(t, 580, 800, E.backOut);
    const kr = seg(t, 0, 520, E.backOut);
    mark.setAttribute('transform', `translate(12 14) scale(${.55 + .45 * kr}) translate(-12 -14)`);
    const f = { t: [FRAME.t[0], FRAME.t[1], FRAME.t[2] * kt, FRAME.t[3]], l: [FRAME.l[0], FRAME.l[1], FRAME.l[2], FRAME.l[3] * kl] };
    for (const k of ['t', 'l']) {
      const r = ks < 1 ? mix(f[k], SHIFT[k], ks) : mix(SHIFT[k], MARK[k], km);
      set(L1[k], r); set(L2[k], mirror(r));
    }
    // wordmark steps in one letter at a time (700–1050)
    const n = Math.min(ends.length, Math.floor(clamp((t - 700) / (RUN - 700)) * ends.length + (t >= RUN ? 1 : 0)));
    clip.setAttribute('width', n ? ends[n - 1] - x0 : 0);
    // quick fade before the next loop
    const out = 1 - clamp((t - (LOOP - 250)) / 250);
    mark.style.opacity = out; word.style.opacity = out;
  };

  const still = () => { mark.removeAttribute('transform'); for (const k of ['t', 'l']) { set(L1[k], MARK[k]); set(L2[k], mirror(MARK[k])); } clip.setAttribute('width', 400); };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let start = null, raf = 0, on = false;
  const tick = (now) => { if (start === null) start = now; draw(now - start); raf = requestAnimationFrame(tick); };
  const play = () => { if (on || reduce) return; on = true; start = null; raf = requestAnimationFrame(tick); };
  const stop = () => { on = false; cancelAnimationFrame(raf); };

  (document.fonts ? document.fonts.load('600 10px "Lexend Giga"').then(() => document.fonts.ready) : Promise.resolve()).then(() => {
    measure();
    if (reduce) return still();
    draw(0);
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? play() : stop())), { threshold: .35 }).observe(svg);
  });
})();
