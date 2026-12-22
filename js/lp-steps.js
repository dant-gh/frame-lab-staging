/* LitPix "How it works": light up the step that matches the scene playing in the GIF.
   data-lp-steps holds the scene start times in ms, ending with the loop length.
   The GIF is restarted when the panel first comes into view, so the clock and the animation start together. */
(() => {
  const box = document.querySelector('[data-lp-steps]');
  if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const T = box.dataset.lpSteps.split(',').map(Number);
  const LOOP = T.pop();
  const items = [...box.querySelectorAll('.lp-steps li')];
  const img = box.querySelector('img');
  if (!img || items.length !== T.length) return;

  let start = 0, raf = 0, on = false;
  const tick = (now) => {
    const t = (now - start) % LOOP;
    let i = T.length - 1;
    while (i > 0 && t < T[i]) i--;
    const end = i + 1 < T.length ? T[i + 1] : LOOP;
    items.forEach((li, k) => {
      li.classList.toggle('is-on', k === i);
      li.style.setProperty('--p', k === i ? ((t - T[i]) / (end - T[i])).toFixed(3) : 0);
    });
    raf = requestAnimationFrame(tick);
  };
  const begin = () => {
    // restart the GIF from its first frame, then start the clock once it has loaded again
    const src = img.src.split('#')[0];
    img.addEventListener('load', () => { start = performance.now(); }, { once: true });
    img.src = src + '#play';
    start = performance.now();
    box.classList.add('is-playing');
  };
  let started = false;
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) {
      if (!started) { started = true; begin(); }
      if (!on) { on = true; raf = requestAnimationFrame(tick); }
    } else if (on) { on = false; cancelAnimationFrame(raf); }
  }), { threshold: .3 }).observe(box);
})();
