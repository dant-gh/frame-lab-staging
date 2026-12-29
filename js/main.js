// Hero headline: every word rises into place, the same way on every page
(() => {
  const h = document.querySelector('main h1');
  if (!h) return;
  let i = 0;
  const walk = (node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType === 1) { walk(n); return; }
    if (n.nodeType !== 3 || !n.data.trim()) return;
    const f = document.createDocumentFragment();
    n.data.split(/(\s+)/).forEach((t) => {
      if (!t.trim()) { if (t) f.append(' '); return; }
      const o = document.createElement('span'), w = document.createElement('span');
      o.className = 'hw'; w.style.setProperty('--i', i++); w.textContent = t; o.append(w); f.append(o);
    });
    n.replaceWith(f);
  });
  walk(h); h.classList.add('is-split');
})();

// Header border on scroll
const header = document.querySelector('.site-header');
// (the solid background only appears while the header is shown again mid-page; see the hide/show block below)
const onScroll = () => { if (header && window.scrollY <= 8) header.classList.remove('is-scrolled'); };
onScroll();
if (header && window.scrollY > 8) header.classList.add('is-scrolled');
// Over a dark hero the header starts transparent and inverted
const darkHero = document.querySelector('.fx-hero');
if (header && darkHero) {
  header.classList.add('on-dark');
  darkHero.classList.add('under-header');
  const setH = () => document.documentElement.style.setProperty('--hh', header.offsetHeight + 'px');
  setH();
  window.addEventListener('resize', setH);
}
window.addEventListener('scroll', onScroll, { passive: true });

// Reveal elements as they enter the viewport
const items = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '100000px 0px 45% 0px' });
  items.forEach((el) => io.observe(el));
} else {
  items.forEach((el) => el.classList.add('is-in'));
}

// Current year
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// ---------- Image viewer: tap a project image to open it full screen, pinch / double-tap to zoom, drag to pan ----------
(() => {
  const touchUI = window.matchMedia('(max-width: 900px), (pointer: coarse)');
  const selector = 'main .case-section img, main .case-hero ~ section img, main .wall img';
  const imgs = [...document.querySelectorAll(selector)].filter((i) => !i.closest('a.card') && !i.closest('iframe'));
  if (!imgs.length) return;

  const lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Image viewer');
  lb.innerHTML = '<div class="lb-bar"><span>Pinch or double-tap to zoom</span><button type="button" aria-label="Close">×</button></div><div class="lb-stage"><img alt=""></div>';
  document.body.appendChild(lb);
  const stage = lb.querySelector('.lb-stage'), view = stage.querySelector('img'), closeBtn = lb.querySelector('button');

  let fit = 1, scale = 1, x = 0, y = 0, max = 4, lastFocus = null;
  const apply = () => { view.style.transform = `translate(${x}px, ${y}px) scale(${scale})`; };
  const clamp = () => {
    const w = view.naturalWidth * scale, h = view.naturalHeight * scale, W = stage.clientWidth, H = stage.clientHeight;
    x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x));
    y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y));
  };
  // fit to width (tall images scroll vertically); never start larger than 1:1
  const reset = () => {
    const W = stage.clientWidth, H = stage.clientHeight, nw = view.naturalWidth, nh = view.naturalHeight;
    fit = Math.min(W / nw, 1);
    if (nh * fit < H) fit = Math.min(W / nw, H / nh, 1);
    scale = fit; max = Math.max(fit * 4, 2); x = 0; y = 0; clamp(); apply();
  };
  const zoomAt = (s, cx, cy) => {
    s = Math.min(max, Math.max(fit, s));
    x = cx - (cx - x) * (s / scale); y = cy - (cy - y) * (s / scale); scale = s; clamp(); apply();
  };

  const open = (img) => {
    lastFocus = document.activeElement;
    // show the viewer first so the stage has real dimensions, then size the image
    lb.classList.add('is-open');
    document.body.classList.add('lb-lock');
    view.alt = img.alt || '';
    view.onload = () => requestAnimationFrame(reset);
    view.src = img.currentSrc || img.src;
    if (view.complete && view.naturalWidth) requestAnimationFrame(reset);
    history.pushState({ lb: true }, '');
    closeBtn.focus();
  };
  const close = (fromHistory) => {
    if (!lb.classList.contains('is-open')) return;
    lb.classList.remove('is-open');
    document.body.classList.remove('lb-lock');
    if (!fromHistory && history.state && history.state.lb) history.back();
    if (lastFocus) lastFocus.focus();
  };

  imgs.forEach((img) => {
    img.classList.add('zoomable');
    img.addEventListener('click', (e) => {
      if (!touchUI.matches) return;      // desktop keeps normal behaviour
      e.preventDefault();
      open(img);
    });
  });
  closeBtn.addEventListener('click', () => close(false));
  window.addEventListener('popstate', () => close(true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(false); });
  window.addEventListener('resize', () => { if (lb.classList.contains('is-open')) reset(); });

  // pointer gestures: one finger pans, two fingers pinch, double tap toggles zoom
  const pts = new Map();
  let startDist = 0, startScale = 1, lastTap = 0, moved = false;
  const rel = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, rel(e)); moved = false;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; startDist = Math.hypot(a[0] - b[0], a[1] - b[1]); startScale = scale; }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId), cur = rel(e); pts.set(e.pointerId, cur);
    if (pts.size === 1) { x += cur[0] - prev[0]; y += cur[1] - prev[1]; if (Math.abs(cur[0] - prev[0]) + Math.abs(cur[1] - prev[1]) > 2) moved = true; clamp(); apply(); }
    else if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = true; zoomAt(startScale * d / startDist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  });
  const up = (e) => {
    const p = pts.get(e.pointerId); pts.delete(e.pointerId);
    if (!p || moved || pts.size) return;
    const now = Date.now();
    if (now - lastTap < 300) { zoomAt(scale > fit * 1.05 ? fit : Math.min(max, fit * 2.5), p[0], p[1]); lastTap = 0; } else lastTap = now;
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
  stage.addEventListener('wheel', (e) => { e.preventDefault(); const [cx, cy] = rel(e); zoomAt(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), cx, cy); }, { passive: false });
})();

// ---------- Animated shots: load and play each GIF only while it is on screen ----------
(() => {
  const imgs = document.querySelectorAll('img[data-gif]');
  if (!imgs.length || !('IntersectionObserver' in window)) { imgs.forEach((i) => { i.src = i.dataset.gif; }); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target: img, isIntersecting }) => {
      if (!img.dataset.still) img.dataset.still = img.getAttribute('src');
      const want = isIntersecting ? img.dataset.gif : img.dataset.still;
      if (img.getAttribute('src') !== want) img.src = want;
    });
  }, { rootMargin: '150px 0px' });
  imgs.forEach((i) => io.observe(i));
})();

// Creative wall: shuffle the tiles on every visit
(() => {
  const wall = document.querySelector('.wall--tiles');
  if (!wall) return;
  const tiles = [...wall.children];
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  tiles.forEach((t) => wall.appendChild(t));
})();

// Captions written as "Label|Detail" show the label bold above the detail
function setCap(el, txt) {
  const [b, rest] = String(txt).split('|');
  if (rest === undefined) { el.textContent = b; return; }
  el.textContent = '';
  const s = document.createElement('b'); s.textContent = b; el.append(s, rest);
}
document.querySelectorAll('.slideshow-cap').forEach((c) => { if (c.textContent.includes('|')) setCap(c, c.textContent); });
// Slideshows: show one frame at a time (data-interval in ms)
document.querySelectorAll('.slideshow').forEach((show) => {
  const slides = [...show.querySelectorAll('.slide')];
  const cap = show.querySelector('.slideshow-cap');
  const count = show.querySelector('.slideshow-count');
  if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let i = 0;
  // Keep the caption as tall as its longest text, so the page never changes height while it
  // plays (scroll anchoring would nudge the page and the hide-on-scroll header would jump)
  const box = cap && cap.closest('figcaption');
  if (box) {
    let lastW = 0;
    const reserve = () => {
      if (box.offsetWidth === lastW) return;
      lastW = box.offsetWidth; box.style.minHeight = '';
      let max = 0;
      slides.forEach((s) => { setCap(cap, s.dataset.cap || s.alt); max = Math.max(max, box.offsetHeight); });
      setCap(cap, slides[i].dataset.cap || slides[i].alt);
      box.style.minHeight = max + 'px';
    };
    reserve();
    window.addEventListener('resize', reserve);
    if (document.fonts) document.fonts.ready.then(() => { lastW = 0; reserve(); });
  }
  setInterval(() => {
    slides[i].classList.remove('is-active');
    i = (i + 1) % slides.length;
    slides[i].classList.add('is-active');
    if (cap) setCap(cap, slides[i].dataset.cap || slides[i].alt);
    if (count) count.textContent = `${i + 1} / ${slides.length}`;
  }, +show.dataset.interval || 500);
});

// Carousels: arrows scroll the track by one slide
document.querySelectorAll('.carousel').forEach((c) => {
  const track = c.querySelector('.carousel-track');
  c.querySelectorAll('.carousel-btn').forEach((b) => b.addEventListener('click', () => {
    const slide = track.firstElementChild;
    const step = slide ? slide.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : 300;
    track.scrollBy({ left: step * +b.dataset.dir, behavior: 'smooth' });
  }));
});


// ---------- Resume timeline: rail fills with scroll, active company, counting numbers ----------
(() => {
  const tl = document.querySelector('.cv-timeline');
  if (!tl) return;
  const items = [...tl.querySelectorAll('.cv-item')];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = tl.getBoundingClientRect();
    const mid = window.innerHeight * 0.55;
    tl.style.setProperty('--p', Math.min(1, Math.max(0, (mid - r.top) / r.height)).toFixed(4));
    let active = null;
    items.forEach((it) => { const b = it.getBoundingClientRect(); if (b.top < mid && b.bottom > mid * 0.4) active = it; });
    items.forEach((it) => it.classList.toggle('is-active', it === active));
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  update();

  const nums = document.querySelectorAll('.cv-stats [data-count]');
  if (calm || !('IntersectionObserver' in window)) return;
  nums.forEach((n) => { n.textContent = '0'; });
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const n = e.target, to = +n.dataset.count, t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
      n.textContent = Math.round(to * ease);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  nums.forEach((n) => io.observe(n));
})();

// Hide the header while scrolling down (it slides out as it is, no background first),
// bring it back on any scroll up — then with its solid background
(() => {
  if (!header) return;
  let lastY = window.scrollY, ticking = false, t;
  const update = () => {
    const y = window.scrollY, dy = y - lastY;
    if (y <= 8) { header.classList.remove('is-hidden', 'is-scrolled'); clearTimeout(t); }
    else if (dy > 4 && !header.contains(document.activeElement)) {
      if (!header.classList.contains('is-hidden')) {
        header.classList.add('is-hidden');
        clearTimeout(t);   // swap to the solid look only once it is out of view
        t = setTimeout(() => header.classList.contains('is-hidden') && header.classList.add('is-scrolled'), 460);
      }
    } else if (dy < -4) { clearTimeout(t); header.classList.add('is-scrolled'); header.classList.remove('is-hidden'); }
    if (Math.abs(dy) > 4 || y <= 8) lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  header.addEventListener('focusin', () => { header.classList.remove('is-hidden'); if (window.scrollY > 8) header.classList.add('is-scrolled'); });
})();

// Work page: floating "See work" button — on once "From strategy to design" scrolls in, off again when the work sections are reached
(() => {
  const btn = document.querySelector('.float-work');
  const start = document.getElementById('how-i-work');
  const work = document.getElementById('product-design') || document.querySelector('.hi-next');   // Hi page: hide at the closing "See work" row
  if (!btn || !start || !work) return;
  const update = () => {
    const vh = innerHeight;
    const on = start.getBoundingClientRect().top < vh * 0.6 && work.getBoundingClientRect().top > vh * 0.85;
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-hidden', on ? 'false' : 'true');
    btn.tabIndex = on ? 0 : -1;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();

// Mobile: tabs move into a drawer behind a menu button on the right
(() => {
  if (!header) return;
  const nav = header.querySelector('.nav'), wrap = header.querySelector('.wrap');
  if (!nav || !wrap) return;
  nav.id = nav.id || 'site-nav';
  nav.querySelectorAll('a').forEach((a, i) => a.style.setProperty('--i', i));
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'menu-btn';
  btn.setAttribute('aria-controls', nav.id); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Menu');
  btn.innerHTML = '<span aria-hidden="true"></span>';
  wrap.appendChild(btn);
  const mq = window.matchMedia('(max-width: 720px)');
  const set = (open) => {
    header.classList.toggle('menu-open', open);
    document.documentElement.classList.toggle('menu-lock', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    if (open) header.classList.remove('is-hidden');
  };
  btn.addEventListener('click', () => set(!header.classList.contains('menu-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('menu-open')) { set(false); btn.focus(); } });
  mq.addEventListener('change', () => set(false));
})();

// Skills ticker: keep enough copies of the list that the loop never shows a gap, at any screen width
(() => {
  document.querySelectorAll('.fx-ticker-track').forEach((track) => {
    const box = track.parentElement;
    const set = [...track.children].slice(0, track.children.length);
    // one "unit" = the first full list (items up to the first repeat)
    const first = set[0].textContent;
    let n = 1; while (n < set.length && set[n].textContent !== first) n++;
    const unit = set.slice(0, n).map((el) => el.cloneNode(true));
    const fill = () => {
      track.textContent = '';
      unit.forEach((el) => track.appendChild(el.cloneNode(true)));
      const uw = track.scrollWidth || 1;
      const half = Math.max(1, Math.ceil((box.clientWidth + uw) / uw));   // copies per half: wider than the screen plus one list
      track.textContent = '';
      for (let i = 0; i < half * 2; i++) unit.forEach((el) => track.appendChild(el.cloneNode(true)));
      track.style.animationDuration = Math.round((uw * half) / 40) + 's';  // constant speed: 40px per second
    };
    fill();
    let w = box.clientWidth;
    window.addEventListener('resize', () => { if (Math.abs(box.clientWidth - w) > 40) { w = box.clientWidth; fill(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fill);
  });
})();

// Hi hero: project carousel — slow endless auto-scroll, plus drag (mouse), swipe (touch) and trackpad scrolling
(() => {
  const track = document.querySelector('.hi-projects-track');
  if (!track) return;
  // random order on every visit, alternating dark and light covers
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const all = [...track.children];
  let darks = shuffle(all.filter((c) => c.dataset.tone === 'dark')), lights = shuffle(all.filter((c) => c.dataset.tone !== 'dark'));
  if (lights.length > darks.length) [darks, lights] = [lights, darks];   // start with the bigger group
  const cards = [];
  while (darks.length || lights.length) { if (darks.length) cards.push(darks.shift()); if (lights.length) cards.push(lights.shift()); }
  cards.forEach((c) => track.appendChild(c));
  const originals = [...track.children];
  // two extra copies so the loop never runs out of cards
  for (let r = 0; r < 2; r++) originals.forEach((el) => {
    const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; track.appendChild(c);
  });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let stopped = false;
  const pb = document.createElement('button');
  pb.type = 'button'; pb.className = 'hi-pause';
  const paint = () => { pb.setAttribute('aria-label', stopped ? 'Play project carousel' : 'Pause project carousel'); pb.innerHTML = stopped ? '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1l10 6-10 6z"/></svg>' : '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 1h3.5v12H2zM8.500 1H12v12H8.500z"/></svg>'; };
  paint(); pb.addEventListener('click', () => { stopped = !stopped; paint(); });
  if (!reduce) track.parentElement.appendChild(pb);
  let setW = 0, pos = 0, last = 0, pausedUntil = 0, hover = false, inView = true, drag = null;
  const measure = () => { setW = originals[originals.length - 1].getBoundingClientRect().right - originals[0].getBoundingClientRect().left + parseFloat(getComputedStyle(track).columnGap || 0); };
  const wrap = () => {
    if (!setW) return;
    if (track.scrollLeft >= setW * 2) track.scrollLeft -= setW;
    else if (track.scrollLeft < setW * 0.5) track.scrollLeft += setW;
    pos = track.scrollLeft;
  };
  const start = () => { measure(); track.scrollLeft = setW; pos = setW; };
  const hold = (ms = 1800) => { pausedUntil = performance.now() + ms; };
  const tick = (t) => {
    const dt = last ? Math.min(64, t - last) : 16; last = t;
    if (!reduce && !stopped && inView && !hover && !drag && t > pausedUntil && setW) {
      pos += dt * 0.035;                         // ~35 px per second
      track.scrollLeft = pos;
      if (pos >= setW * 2) { pos -= setW; track.scrollLeft = pos; }
    }
    if (centreMq.matches && t - lastC > 80) { lastC = t; centre(); }
    requestAnimationFrame(tick);
  };
  // phones and touch screens: the cover nearest the middle of the screen drops its red shade
  const centreMq = window.matchMedia('(max-width: 1099px), (hover: none)');
  let lastC = 0, cur = null;
  const centre = () => {
    const mid = window.innerWidth / 2; let best = null, bd = Infinity;
    for (const c of track.children) { const r = c.getBoundingClientRect(); if (r.right < 0 || r.left > window.innerWidth) continue; const d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = c; } }
    if (best !== cur) { if (cur) cur.classList.remove('is-center'); if (best) best.classList.add('is-center'); cur = best; }
  };
  centreMq.addEventListener('change', () => { if (!centreMq.matches && cur) { cur.classList.remove('is-center'); cur = null; } });
  track.addEventListener('scroll', () => { if (!drag && Math.abs(track.scrollLeft - pos) > 2) { hold(); wrap(); } }, { passive: true });
  track.addEventListener('wheel', () => hold(), { passive: true });
  track.addEventListener('touchstart', () => hold(4000), { passive: true });
  track.addEventListener('touchend', () => hold(), { passive: true });
  track.addEventListener('focusin', () => hold(6000));
  track.addEventListener('mouseenter', () => { hover = true; });
  track.addEventListener('mouseleave', () => { hover = false; });
  // mouse drag
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, s: track.scrollLeft, moved: false, id: e.pointerId };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; track.classList.add('is-dragging'); }
    if (drag.moved) { track.scrollLeft = drag.s - dx; wrap(); drag.s = track.scrollLeft + dx; }
  });
  const end = () => {
    if (!drag) return;
    const moved = drag.moved; drag = null; track.classList.remove('is-dragging'); hold();
    if (moved) { justDragged = true; setTimeout(() => { justDragged = false; }, 0); }
  };
  let justDragged = false;
  track.addEventListener('click', (ev) => { if (justDragged) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { inView = es[0].isIntersecting; }).observe(track);
  let rw = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - rw) > 40) { rw = window.innerWidth; const off = setW ? (track.scrollLeft % setW) / setW : 0; measure(); track.scrollLeft = setW + off * setW; pos = track.scrollLeft; } });
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  requestAnimationFrame(tick);
})();

// Hi hero on phones: shrink the headline (whole pixels) until the hero, including the project covers, fits the screen
(() => {
  const hero = document.querySelector('.fx-hero--hi');
  const title = hero && hero.querySelector('.fx-title');
  if (!title) return;
  const mq = window.matchMedia('(max-width: 720px)');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  const fit = () => {
    title.style.fontSize = '';
    if (!mq.matches || true) return;   // phones now use one headline size on every page (CSS); the hero graphic flexes instead
    const target = probe.offsetHeight;
    let fs = Math.ceil(parseFloat(getComputedStyle(title).fontSize));
    for (let n = 0; hero.offsetHeight > target && fs > 34 && n < 80; n++) { fs -= 1; title.style.fontSize = fs + 'px'; }
  };
  let w = window.innerWidth;
  fit();
  window.addEventListener('load', fit);
  window.addEventListener('resize', () => { if (window.innerWidth !== w) { w = window.innerWidth; fit(); } });
  window.addEventListener('orientationchange', () => setTimeout(fit, 200));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();

// Creative wall clips: load and play only while on screen; leave them still for visitors who prefer less motion
(() => {
  const vids = document.querySelectorAll('video[data-auto]');
  if (!vids.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { vids.forEach((v) => { v.controls = true; }); return; }
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) { const p = v.play(); if (p) p.catch(() => {}); } else v.pause();
  }), { rootMargin: '100px 0px' });
  vids.forEach((v) => io.observe(v));
})();

// Case studies: section nav sticks to the top, sits under the header when that is showing, and marks the current section
(() => {
  const nav = document.querySelector('.case-nav');
  if (!nav) return;
  const row = nav.firstElementChild, links = [...nav.querySelectorAll('a')], secs = links.map((a) => document.getElementById(a.hash.slice(1)));
  let cur = null, ticking = false, hh = 0;
  // the bar rides with the header as one piece: it sits right under it, and when the header slides away
  // it slides up by the same height, with the same timing, in the same frame
  const place = () => {
    if (!header) { nav.style.top = '0px'; return; }
    const hidden = header.classList.contains('is-hidden');
    // tuck 1 px under the header so fractional heights (3x phones) and its hairline never show a gap
    if (!hidden || !hh) hh = Math.max(0, Math.floor(header.getBoundingClientRect().height) - 1);
    nav.style.top = hh + 'px';
    nav.style.transform = hidden ? `translateY(${-hh}px)` : '';
  };
  const update = () => {
    ticking = false;
    place();
    let on = null;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.35) on = links[i]; });
    if (on === cur) return;
    links.forEach((a) => { a.classList.toggle('is-on', a === on); if (a === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (on) row.scrollTo({ left: on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' });
    cur = on;
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  if (header) new MutationObserver(() => { place(); req(); }).observe(header, { attributes: true, attributeFilter: ['class'] });
  update();
})();

// Design to code: one set of values drives the card, the code, the spec and the diff
(() => {
  const root = document.querySelector('[data-loop]');
  if (!root) return;
  const form = root.querySelector('form'), card = root.querySelector('.loop-card'), o = (k) => root.querySelector(`[data-o="${k}"]`);
  const hex = { green: '#2DD4A7', pink: '#FF4670', purple: '#8B7FF0' }, label = { join: 'Join', joined: 'Joined', full: 'Full' };
  const says = { join: 'Tap joins the group and opens the chat.', joined: 'Tap opens the group. Outline button.', full: 'Button is disabled. The card still opens the group.' };
  const base = { title: 'Weekend hikers', color: 'green', state: 'join' };
  const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const line = { title: (v) => `title="${v.title}"`, color: (v) => `color="mota.${v.color}"`, state: (v) => `action="${v.state}"` };
  const draw = () => {
    const v = { title: form.elements.title.value.trim() || 'Untitled group', color: form.elements.color.value, state: form.elements.state.value };
    o('title').textContent = v.title; o('btn').textContent = label[v.state];
    card.style.setProperty('--c', hex[v.color]); card.className = `loop-card is-${v.state}`;
    o('code').innerHTML = '<b>&lt;GroupCard</b>\n' + Object.values(line).map((f) => '  ' + esc(f(v)).replace(/(&quot;.*&quot;)/, '<em>$1</em>')).join('\n') + '\n<b>/&gt;</b>';
    o('spec').innerHTML = [`Title: ${esc(v.title)}, wraps when long`, `Colour: mota.${v.color} (${hex[v.color]})`, `State: ${label[v.state]}. ${says[v.state]}`].map((t) => `<li>${t}</li>`).join('');
    const ch = Object.keys(line).filter((k) => v[k] !== base[k]);
    o('diff').innerHTML = ch.length ? ch.map((k) => `<b>- ${esc(line[k](base))}</b>\n<em>+ ${esc(line[k](v))}</em>`).join('\n') : 'No changes yet. Edit the card to open one.';
  };
  form.addEventListener('input', draw); draw();
})();

// Hi: problem, prototype, test, design, code, live product. Loops by itself; hover wipes back half of the previous stage, a click shows the next one
(() => {
  const root = document.querySelector('.stg');
  if (!root) return;
  const box = root.querySelector('.bp-stamp-frame'), view = root.querySelector('.st-view'), L = [...root.querySelectorAll('.st-l')], steps = [...root.querySelectorAll('.st-steps button')], edge = root.querySelector('.st-edge');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 1100px)'), N = L.length, HOLD = 800, WIPE = 420;
  let cur = still ? N - 1 : 0, z = 1, raf = 0, timer = 0, held = false, seen = true;
  const p = L.map(() => 100);
  const put = (i, v) => { p[i] = v; L[i].style.clipPath = v >= 100 ? 'none' : `inset(0 ${100 - v}% 0 0)`; };
  const mark = () => steps.forEach((s, i) => { s.classList.toggle('is-on', i === cur); s.setAttribute('aria-pressed', i === cur); });
  const line = (v) => { edge.style.left = v + '%'; edge.classList.toggle('is-on', v > 0 && v < 100); };
  // move layers to new reveal widths together; the last one carries the red edge
  const run = (moves, ms, done) => {
    cancelAnimationFrame(raf);
    const from = moves.map(([i]) => p[i]), t0 = performance.now();
    const step = (now) => {
      const k = still ? 1 : Math.min(1, Math.max(0, (now - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      moves.forEach(([i, to], m) => { put(i, from[m] + (to - from[m]) * e); });
      line(p[moves[moves.length - 1][0]]);
      if (k < 1) raf = requestAnimationFrame(step); else if (done) done();
    };
    step(t0);
  };
  const go = (to, wait) => {
    if (to === cur) { run([[cur, 100]], 200, () => queue(wait)); return; }
    const old = cur; cur = to; reset();
    L[cur].style.zIndex = ++z; put(cur, 0); mark();
    run([[old, 100], [cur, 100]], WIPE, () => queue(wait));
  };
  const next = () => go((cur + 1) % N);
  function queue(wait) { clearTimeout(timer); if (!held && !still && seen && wide.matches && !document.hidden) timer = setTimeout(next, wait > 0 ? wait : HOLD); }
  const half = () => {
    const prev = (cur + N - 1) % N;
    L[prev].style.zIndex = ++z; put(prev, 100); L[cur].style.zIndex = ++z;
    run([[cur, 50]], 320);
  };
  const hold = () => { held = true; clearTimeout(timer); };
  const free = () => { held = false; run([[cur, 100]], 260, queue); };
  const mouse = (fn) => (e) => { if (e.pointerType !== 'touch') fn(); };
  // the loop waits while the pointer or keyboard focus is anywhere on the panel
  box.addEventListener('pointerenter', mouse(hold));
  box.addEventListener('pointerleave', mouse(() => { if (!box.querySelector(':focus-visible')) free(); }));
  box.addEventListener('focusin', () => { if (box.querySelector(':focus-visible')) hold(); });
  box.addEventListener('focusout', (e) => { if (held && !box.contains(e.relatedTarget) && !box.matches(':hover')) free(); });
  view.addEventListener('pointerenter', mouse(half));
  view.addEventListener('pointerleave', mouse(() => run([[cur, 100]], 260, queue)));
  // the Prototype stage is a working one: taps inside its phone act there instead of moving to the next stage
  const pr = root.querySelector('.st-proto'), $ = (q) => pr.querySelector(q);
  const OFFER = { camping: 'Tents for the weekend', cooking: 'Weekend cooking class', hiking: 'Boots for the trail' };
  let taps = [], waits = [], used = false;
  const later = (fn, ms) => waits.push(setTimeout(fn, ms));
  const log = (t) => { taps = [...taps, '✓ ' + t].slice(-3); [...pr.querySelectorAll('.lg tspan')].forEach((s, i) => { s.textContent = taps[i] || ''; }); };
  const pick = (v) => { pr.querySelectorAll('.mo').forEach((g) => g.classList.toggle('on', g.dataset.v === v)); $('.of-t').textContent = OFFER[v]; };
  const chat = (on) => { waits.forEach(clearTimeout); waits = []; pr.querySelectorAll('.b2, .b3, .b4').forEach((b) => b.classList.remove('on')); pr.classList.toggle('is-chat', on); if (on) later(() => $('.b2').classList.add('on'), 700); };
  const reset = () => { if (!used) return; used = false; chat(false); pick('camping'); $('.sr').classList.remove('on'); taps = []; [...pr.querySelectorAll('.lg tspan')].forEach((s, i) => { s.textContent = i ? '' : 'None yet. Tap the phone.'; }); };
  const tap = (el) => {
    const { p: what, v } = el.dataset;
    used = true;
    if (what === 'mota') { pick(v); log(v[0].toUpperCase() + v.slice(1) + ' offer shown'); }
    if (what === 'star') log(el.classList.toggle('on') ? 'Samantha saved' : 'Samantha removed');
    if (what === 'send') { chat(true); log('Chat opened'); }
    if (what === 'back') { chat(false); log('Back to match'); }
    if (what === 'day') { $('.b2').classList.add('on'); $('.b3-t').textContent = v; $('.b3').classList.add('on'); $('.b4').classList.remove('on'); later(() => $('.b4').classList.add('on'), 700); log(v.replace('?', '') + ' suggested'); }
    run([[cur, 100]], 200, () => queue(8000));
  };
  view.addEventListener('click', (e) => {
    const inPhone = L[cur] === pr && e.target.closest('.ph'), el = inPhone && e.target.closest('[data-p]');
    if (el) tap(el); else if (inPhone) run([[cur, 100]], 200, () => queue(8000)); else go((cur + 1) % N, 4000);
  });
  steps.forEach((s, i) => s.addEventListener('click', () => go(i, 4000)));
  document.addEventListener('visibilitychange', () => queue()); wide.addEventListener('change', () => queue());
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; queue(); }).observe(root);
  L.forEach((l, i) => { l.style.zIndex = i === cur ? ++z : 0; }); mark(); queue();
})();

// Project cards (Hi featured + Work): on desktop each card floats on the scroll at its own speed, so rows drift apart unevenly
(() => {
  const cards = [...document.querySelectorAll('.feats > .feat, .grid > .card, .imp > li, .fx-cards:not(.fx-pillars) > .fx-card, .minis > .mini, .fx-viz:not(.fx-pillar .fx-viz)')];
  if (!cards.length) return;
  const wide = matchMedia('(min-width: 1100px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const SPEED = [-.07, .05, -.03, .08, .02, -.06];
  // cards in a grid's first row only drift down, so the title above stays clear; the range stays under half the row gap
  cards.forEach((c) => {
    const i = [...c.parentElement.children].indexOf(c);
    c._k = c.matches('.card--wide, .feat--wide') ? .025 : c.matches('.fx-viz') ? -.05 : SPEED[i % SPEED.length];
    c._max = c.parentElement.matches('.grid--3, .fx-cards, .minis') ? 32 : 46;
    // single-row sets (What changed, expertise, more work, roadmap) may also rise a little
    c._up = c.matches('.feats > .feat, .grid > .card') ? 0 : 22;
  });
  const firstRow = (c) => c.offsetTop - c.parentElement.firstElementChild.offsetTop < 8;
  // only single-row sets drift; cards in a grid with more than one row never move, so containers never overlap or offset
  const measure = () => {
    for (const c of cards) {
      const p = c.parentElement, kids = [...p.children];
      const rows = new Set(kids.map((k) => Math.round(k.offsetTop))).size;
      const gap = parseFloat(getComputedStyle(p).rowGap) || 0;
      const lim = rows > 1 ? 0 : Infinity; // grids with more than one row stay still
      c._lim = Math.min(c._max, lim); c._upLim = Math.min(c._up, lim);
    }
  };
  let raf = 0, dirty = true;
  const run = () => {
    raf = 0;
    const on = wide.matches && !calm.matches, mid = innerHeight / 2;
    if (on && dirty) { for (const c of cards) c.style.translate = ''; measure(); dirty = false; }
    for (const c of cards) {
      if (!on) { c.style.translate = ''; continue; }
      const r = c.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      let y = Math.max(-c._lim, Math.min(c._lim, (r.top + r.height / 2 - mid) * c._k));
      if (y < 0 && firstRow(c)) y = Math.max(y, -c._upLim);
      c.style.translate = `0 ${y.toFixed(1)}px`;
    }
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(run); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { dirty = true; ask(); });
  addEventListener('load', () => { dirty = true; ask(); });
  wide.addEventListener('change', () => { dirty = true; ask(); }); calm.addEventListener('change', ask);
  run();
})();

// ---------- Phones: the hero is the whole first screen ----------
// The dotted graphic takes whatever height the text leaves, so the title, text and actions (or chips) sit on the
// bottom edge of the screen. On load they build upwards: actions first, then the text, then the title.
(() => {
  const mq = matchMedia('(max-width: 759px)');
  const SETS = [
    ['.fx-hero--hi', '.fx-hero--hi > .fx-hero-inner > .hx', ['.fx-hero--hi .fx-cta', '.fx-hero--hi .hi-lead', '.fx-hero--hi .fx-title']],
    ['.fx-hero--work', '.fx-hero--work .hx', ['.fx-hero--work .chips', '.fx-hero--work .fx-title']],
    ['.fx-about', '.fx-about .about-intro > .hx', ['.about-intro-txt .fx-cta', '.about-intro-txt .fx-lead', '.about-intro-txt h1']],
    ['.fx-contact', '.fx-contact .hx', ['.fx-contact .mail-row', '.fx-contact .contact-body > .lead', '.fx-contact .contact-body > h1']],
  ];
  const set = SETS.find(([h]) => document.querySelector(h));
  if (!set) return;
  const hx = document.querySelector(set[1]);
  const items = set[2].map((s) => document.querySelector(s)).filter(Boolean);
  if (!hx || !items.length) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastW = 0;
  const fit = () => {
    if (!mq.matches) { hx.style.removeProperty('--hx-fold'); document.documentElement.classList.remove('hero-fold'); return; }
    if (innerWidth === lastW && hx.style.getPropertyValue('--hx-fold')) return;   // ignore the address bar sliding
    lastW = innerWidth;
    document.documentElement.classList.add('hero-fold');
    hx.style.setProperty('--hx-fold', '200px');
    let first = items[0].offsetHeight, n = items[0];                            // the lowest thing on the first screen
    while (n) { first += n.offsetTop; n = n.offsetParent; }                     // (offsets ignore the build-up animation)
    const room = innerHeight - first - 24;                                     // 24px breathing space at the bottom
    hx.style.setProperty('--hx-fold', Math.max(170, Math.round(200 + room)) + 'px');
    window.dispatchEvent(new Event('resize'));                                 // let the graphic redraw at its new size
  };
  if (!calm && mq.matches) items.forEach((el, k) => { el.classList.add('hb-up'); el.style.setProperty('--hb', k); });
  fit();
  addEventListener('load', fit);
  let t; addEventListener('resize', (e) => { if (!e.isTrusted) return; clearTimeout(t); t = setTimeout(fit, 150); });
})();
