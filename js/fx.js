// FX: dark story bands — card glow, scroll triggers, count-ups (hero canvas lives in blueprint.js)
(() => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Scroll triggers ----------
  const targets = document.querySelectorAll('.fx-cards, .fx-ch, .fx-head, .fx-ladder, .fx-nums, .fx-flow, .fx-hub');
  if ('IntersectionObserver' in window && !calm) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '100000px 0px 45% 0px' });
    targets.forEach((t) => io.observe(t));
  } else {
    targets.forEach((t) => t.classList.add('is-in'));
  }

  // SVG paths that draw themselves need their length
  document.querySelectorAll('.fx-draw, .fx-loop-draw').forEach((p) => {
    if (p.getTotalLength) p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1);
  });

  // ---------- Card glow follows the pointer ----------
  document.querySelectorAll('.fx-card').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // ---------- Count-up numbers ----------
  document.querySelectorAll('.fx-nums').forEach((wrap) => {
    const nums = wrap.querySelectorAll('[data-to]');
    if (calm) return;
    const run = () => nums.forEach((n) => {
      const from = parseFloat(n.dataset.from || 0), to = parseFloat(n.dataset.to), dec = (n.dataset.to.split('.')[1] || '').length, t0 = performance.now(), dur = 1500;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
        n.textContent = (from + (to - from) * ease).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const mo = new MutationObserver(() => { if (wrap.classList.contains('is-in')) { mo.disconnect(); run(); } });
    mo.observe(wrap, { attributes: true, attributeFilter: ['class'] });
  });

})();
