/* OPG Balenović logo in motion — 1.5 s for the mark, 0.5 s for the type, then a hold.
   Geometry comes straight from the vertical positive lockup in the logo PDF (page 19).
   1. The four honey bars drop in one by one, top to bottom, expanding from the centre.
   2. Three diagonal cuts slice down through them; left of each cut the bar turns a shade darker.
   3. The Velebit peaks fan open from the centre as a set of transparent triangles.
   4. "OPG Balenović" and then "med s velebitskih pašnjaka" rise out of a horizontal mask. */
(() => {
  const svg = document.querySelector('[data-opg-motion]');
  if (!svg) return;
  const $$ = (s) => [...svg.querySelectorAll(s)];

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const E = {
    expoOut: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    cubicOut: (t) => 1 - Math.pow(1 - t, 3),
    quintInOut: (t) => (t < .5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
    backOut: (t, c = 1.6) => 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2),
  };
  const seg = (t, a, b, e = E.quintInOut) => { const k = clamp((t - a) / (b - a)); return k <= 0 ? 0 : k >= 1 ? 1 : e(k); };

  // 1 · bars: centre x of the mark, and each bar's vertical middle
  const CX = 420.9;
  const bars = $$('.opgm-bars .opgm-bar');
  const BAR_Y = [238.2, 259.45, 280.7, 302];

  // 2 · cuts: three straight lines across the bars, x = x0 + m (y - y0)
  const CUTS = [
    { x0: 418.4, y0: 231.1, m: -37.2 / 35.2 },   // dark | mid
    { x0: 447.5, y0: 231.1, m: -31 / 35.4 },     // mid | light
    { x0: 458.1, y0: 252.4, m: -10.6 / 14.1 },   // light | honey yellow
  ];
  const Y_TOP = 228, Y_BOT = 312, LEFT = 360;
  const polys = [1, 2, 3].map((i) => svg.querySelector(`#opgK${i} polygon`));
  const lines = $$('.opgm-lines line');
  const xAt = (c, y) => c.x0 + c.m * (y - c.y0);

  // 3 · crown: five see-through triangles rise out of the base line and fan open from the centre
  //     (centre first, then the inner pair, then the outer pair); where they overlap the greys deepen
  const PIV = [420.9, 262];   // fan pivot below the base line, like a fan handle
  const tris = $$('.opgm-tri').map((el) => ({ el, o: +el.dataset.o, a: +el.dataset.a }));

  // 4 · type
  const name = svg.querySelector('.opgm-name'), tag = svg.querySelector('.opgm-tag');

  const LOOP = 5200;
  const draw = (ms) => {
    const t = ms % LOOP;

    // bars: 0–640 ms, 110 ms apart
    bars.forEach((el, i) => {
      const a = i * 110;
      const kd = seg(t, a, a + 340, E.backOut), ks = seg(t, a, a + 300, E.expoOut);
      el.style.opacity = seg(t, a, a + 120, E.cubicOut);
      el.setAttribute('transform', `translate(0 ${(-16 * (1 - kd)).toFixed(2)}) translate(${CX} ${BAR_Y[i]}) scale(${(.18 + .82 * ks).toFixed(3)} 1) translate(${-CX} ${-BAR_Y[i]})`);
    });

    // cuts: 600–1020 ms, left to right; the colour follows the tip of each line
    CUTS.forEach((c, i) => {
      const a = 600 + i * 110, k = seg(t, a, a + 300, E.quintInOut);
      const y = Y_TOP + (Y_BOT - Y_TOP) * k;
      polys[i].setAttribute('points', k ? `${LEFT},${Y_TOP} ${xAt(c, Y_TOP)},${Y_TOP} ${xAt(c, y)},${y} ${LEFT},${y}` : '');
      lines[i].setAttribute('x1', xAt(c, Y_TOP)); lines[i].setAttribute('y1', Y_TOP);
      lines[i].setAttribute('x2', xAt(c, y)); lines[i].setAttribute('y2', y);
      lines[i].style.opacity = k ? 1 - seg(t, a + 300, a + 460, E.cubicOut) : 0;
    });

    // crown: 950–1500 ms in three waves, 130 ms apart
    tris.forEach((p) => {
      const a = 950 + p.o * 130;
      const kr = seg(t, a, a + 260, E.expoOut);          // rise out of the base line
      const kf = seg(t, a + 40, a + 290, E.quintInOut);  // fan out from the centre
      p.el.style.opacity = seg(t, a, a + 120, E.cubicOut);
      p.el.setAttribute('transform', `translate(0 ${(38 * (1 - kr)).toFixed(2)}) rotate(${(-p.a * (1 - kf)).toFixed(2)} ${PIV[0]} ${PIV[1]})`);
    });

    // type: 1500–2000 ms, each line rises out of an invisible horizontal cut
    const kn = seg(t, 1500, 1800, E.expoOut), kt = seg(t, 1700, 2000, E.expoOut);
    name.setAttribute('transform', `translate(0 ${(34 * (1 - kn)).toFixed(2)})`); name.style.opacity = kn;
    tag.setAttribute('transform', `translate(0 ${(22 * (1 - kt)).toFixed(2)})`); tag.style.opacity = kt;

    // quick fade before the next loop
    svg.style.opacity = 1 - clamp((t - (LOOP - 260)) / 260);
  };

  const still = () => draw(2400);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return still();
  let start = null, raf = 0, on = false;
  const tick = (now) => { if (start === null) start = now; draw(now - start); raf = requestAnimationFrame(tick); };
  const play = () => { if (on) return; on = true; start = null; raf = requestAnimationFrame(tick); };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  draw(0);
  new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? play() : stop())), { threshold: .35 }).observe(svg);
})();
