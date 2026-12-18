// Contact map: the dotted continent redrawn on a canvas so it can react.
// - Pointer: dots near the cursor lift, brighten and push gently away; a thin readout follows the cursor.
// The original SVG <img> stays as the no-JS / reduced-data fallback.
(() => {
  const maps = document.querySelectorAll('.fx-contact .map-canvas');
  if (!maps.length || !window.fetch) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img0 = maps[0].querySelector('img');
  if (!img0) return;

  fetch(img0.getAttribute('src')).then((r) => r.text()).then((txt) => {
    const vb = (txt.match(/viewBox="([^"]+)"/) || [])[1];
    if (!vb) return;
    const [, , VW, VH] = vb.split(/\s+/).map(Number);
    const dots = [];
    txt.replace(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g, (_, x, y, r) => { dots.push({ x: +x, y: +y, r: +r }); return ''; });
    if (!dots.length) return;
    // a stable per-dot seed for flicker
    dots.forEach((d, i) => { d.s = (Math.sin(i * 12.9898) * 43758.5453) % 1; if (d.s < 0) d.s += 1; });
    maps.forEach((m) => init(m, dots, VW, VH));
  }).catch(() => {});

  function init(host, dots, VW, VH) {
    const img = host.querySelector('img');
    const pin = host.querySelector('.map-pin');
    const px = parseFloat(pin ? pin.style.left : 50) / 100 * VW, py = parseFloat(pin ? pin.style.top : 50) / 100 * VH;
    const cv = document.createElement('canvas');
    cv.className = 'map-dots';
    cv.setAttribute('aria-hidden', 'true');
    img.after(cv);
    host.classList.add('has-dots');
    const hud = document.createElement('span');
    hud.className = 'map-readout';
    hud.setAttribute('aria-hidden', 'true');
    host.appendChild(hud);

    const ctx = cv.getContext('2d');
    let W = 0, H = 0, k = 1, dpr = 1, raf = 0, on = true, t0 = performance.now();
    const ptr = { x: -1e3, y: -1e3, sx: -1e3, sy: -1e3, a: 0, in: false };

    const size = () => {
      const r = host.getBoundingClientRect();
      if (!r.width) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.width * VH / VW; k = W / VW;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.height = H + 'px';
      draw(performance.now());
    };

    const draw = (now) => {
      if (!W) return;
      const t = (now - t0) / 1000;
      ptr.sx += (ptr.x - ptr.sx) * 0.22; ptr.sy += (ptr.y - ptr.sy) * 0.22;
      ptr.a += ((ptr.in ? 1 : 0) - ptr.a) * 0.12;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const R = 70 * k;                                  // hover radius in map units → px
      for (const d of dots) {
        let x = d.x * k, y = d.y * k, r = d.r * k, lift = 0, hot = 0;
        // hover: lift, brighten, push away
        if (ptr.a > 0.01) {
          const dx = x - ptr.sx, dy = y - ptr.sy, dist = Math.hypot(dx, dy);
          if (dist < R) {
            const f = (1 - dist / R) * ptr.a, e = f * f * (3 - 2 * f);
            lift = e; hot = e;
            if (dist > 0.1) { x += dx / dist * e * 6 * k; y += dy / dist * e * 6 * k; }
          }
        }
        const a = 0.25 + lift * 0.75;   // resting dots: white at 25%
        const rr = r * (1 + lift * 0.75);
        if (hot > 0.04) {
          // white core turning red at the hottest point
          const cr = Math.round(255 - hot * 11), g = Math.round(255 - hot * 255), b = Math.round(255 - hot * 207);
          ctx.fillStyle = `rgba(${cr},${g},${b},${Math.min(1, a)})`;
        } else {
          ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a)})`;
        }
        ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832); ctx.fill();
      }
      // cursor reticle + readout
      if (ptr.a > 0.02) {
        ctx.strokeStyle = `rgba(244,0,48,${0.55 * ptr.a})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(ptr.sx, ptr.sy, R, 0, 6.2832); ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]);
        const c = 7;
        ctx.beginPath();
        ctx.moveTo(ptr.sx - c, ptr.sy); ctx.lineTo(ptr.sx + c, ptr.sy);
        ctx.moveTo(ptr.sx, ptr.sy - c); ctx.lineTo(ptr.sx, ptr.sy + c);
        ctx.stroke();
      }
      raf = on && (ptr.in || ptr.a > 0.01) ? requestAnimationFrame(draw) : 0;
    };

    const kick = () => { if (!raf && on) raf = requestAnimationFrame(draw); };
    let hideT = 0;
    const show = (e, touch) => {
      const r = host.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.in = true;
      if (ptr.sx < -100 || touch && !host.classList.contains('is-hover')) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
      // readout in map grid units, Zagreb at 0/0
      const gx = Math.round((ptr.x / k - px) / 6.2), gy = Math.round((py - ptr.y / k) / 6.2);
      hud.textContent = `ZG ${gx >= 0 ? '+' : ''}${gx} · ${gy >= 0 ? '+' : ''}${gy}`;
      // on touch the finger covers the area below the point, so the readout sits above it, kept inside the map
      let tx = ptr.x + 14, ty = ptr.y + 14;
      if (touch) {
        // keep the label clear of a fingertip (~60px around the press point): above it, or beside it near the top edge
        const w = hud.offsetWidth || 90, h = hud.offsetHeight || 20, gap = 62;
        if (ptr.y - gap - h >= 0) { tx = Math.max(0, Math.min(r.width - w, ptr.x - w / 2)); ty = ptr.y - gap - h; }
        else { tx = ptr.x + gap + w <= r.width ? ptr.x + gap : Math.max(0, ptr.x - gap - w); ty = Math.max(0, ptr.y - h / 2); }
      }
      hud.style.transform = `translate(${tx}px, ${ty}px)`;
      host.classList.add('is-hover');
      clearTimeout(hideT);
      kick();
    };
    const hide = () => { ptr.in = false; host.classList.remove('is-hover'); kick(); };
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || e.buttons) show(e, e.pointerType !== 'mouse');
    });
    host.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') show(e, true); });
    // touch: the effect stays after the finger lifts, then fades; a tap elsewhere hides it sooner
    const release = (e) => { if (e.pointerType !== 'mouse') { clearTimeout(hideT); hideT = setTimeout(hide, 2600); } };
    host.addEventListener('pointerup', release);
    host.addEventListener('pointercancel', release);
    host.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
    document.addEventListener('pointerdown', (e) => { if (!host.contains(e.target) && host.classList.contains('is-hover')) { clearTimeout(hideT); hide(); } });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { on = es[0].isIntersecting; if (on) kick(); }).observe(host);
    }
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(host); else window.addEventListener('resize', size);
    size();
    kick();
  }
})();
