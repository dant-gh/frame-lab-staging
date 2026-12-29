// Hero graphic, one engine for every page: "mess to form".
// Points scatter into a cloud, then snap into a form; neighbour edges turn into a mesh as they settle.
// Hover bends the mesh away from the pointer, drag spins it, a click scrambles it.
// Each page picks its forms with data-hx: hi (default), work, about (portrait from the photo), contact (Europe map).
(() => {
  const TAU = Math.PI * 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sp = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e);
  let rs = 7;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; };

  // ---------- forms on a u×v grid (Hi and Work) ----------
  const gridBase = (U, V, shapes) => {
    const N = U * V, un = new Float32Array(N), vn = new Float32Array(N), w = new Float32Array(N).fill(1), pairs = [];
    for (let i = 0; i < N; i++) { un[i] = (i % U) / U; vn[i] = Math.floor(i / U) / V; }
    for (let j = 0; j < V; j++) for (let u = 0; u < U; u++) { const i = j * U + u; pairs.push(i, j * U + ((u + 1) % U), i, j < V - 1 ? i + U : u); }
    const tabs = {};
    for (const k in shapes) { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set(shapes[k](i % U / U, Math.floor(i / U), V), i * 3); tabs[k] = a; }
    return { N, un, vn, w, pairs: new Uint32Array(pairs), tabs };
  };
  const knotC = (t) => { const r = 2 + Math.cos(3 * t); return [r * Math.cos(2 * t) / 3, -Math.sin(3 * t) / 3, r * Math.sin(2 * t) / 3]; };

  // ---------- helpers for forms built from a picture or an outline ----------
  // fill a region with a hex grid of at least n cells; inside(x, y) in model units, box = [x0, y0, x1, y1]
  // fill a region with a hex grid of at most n cells (as close to n as possible), so every cell gets a point and nothing has holes
  const hexFill = (inside, box, n) => {
    const run = (s) => { const out = []; for (let r = 0, y = box[1]; y < box[3]; y += s * .866, r++) for (let x = box[0] + (r % 2) * s / 2; x < box[2]; x += s) if (inside(x, y)) out.push(x, y); return out; };
    let s = .2, c = run(s), best = { cells: c, s };
    for (let k = 0; k < 160; k++) { s *= .985; c = run(s); if (c.length / 2 > n) break; best = { cells: c, s }; }
    return best;
  };
  // neighbours closer than lim (x, y read with the given stride)
  const near = (P, n, lim, st = 3) => {
    const out = [], cell = new Map(), key = (a, b) => a * 65536 + b;
    for (let i = 0; i < n; i++) { const kk = key(Math.floor(P[i * st] / lim) + 999, Math.floor(P[i * st + 1] / lim) + 999); const cl = cell.get(kk); if (cl) cl.push(i); else cell.set(kk, [i]); }
    for (let i = 0; i < n; i++) {
      const a = Math.floor(P[i * st] / lim) + 999, b = Math.floor(P[i * st + 1] / lim) + 999;
      for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) {
        const cl = cell.get(key(a + da, b + db)); if (!cl) continue;
        for (const j of cl) if (j > i && Math.hypot(P[j * st] - P[i * st], P[j * st + 1] - P[i * st + 1]) < lim) out.push(i, j);
      }
    }
    return new Uint32Array(out);
  };
  // give each of the n points one cell, keeping neighbours roughly together (both sorted along a diagonal)
  const assign = (from, n, cells, z) => {
    const M = cells.length / 2, take = [], out = new Float32Array(n * 3), key = (x, y) => x + y * .37;
    for (let q = 0; q < n; q++) take.push(Math.floor(q * M / n));
    take.sort((a, b) => key(cells[a * 2], cells[a * 2 + 1]) - key(cells[b * 2], cells[b * 2 + 1]));
    const ord = [...Array(n).keys()].sort((a, b) => key(from[a * 3], from[a * 3 + 1]) - key(from[b * 3], from[b * 3 + 1]));
    ord.forEach((i, q) => { const c = take[q]; out[i * 3] = cells[c * 2]; out[i * 3 + 1] = cells[c * 2 + 1]; out[i * 3 + 2] = z ? z(c, q) : 0; });
    return out;
  };
  const loadImg = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

  // a square-ish tube that runs along open polylines (model units), points spaced evenly by length
  const tubeAlong = (paths, r, e = .35) => {
    const segs = []; let L = 0;
    paths.forEach((pts, pi) => { for (let q = 0; q < pts.length - 1; q++) { const [ax, ay] = pts[q], [bx, by] = pts[q + 1], l = Math.hypot(bx - ax, by - ay); segs.push({ pi, ax, ay, bx, by, l, d0: L }); L += l; } });
    const at = (d, pi) => {
      let sg = segs.find((g) => g.pi === pi && d >= g.d0 && d <= g.d0 + g.l);
      if (!sg) { const own = segs.filter((g) => g.pi === pi); sg = d < own[0].d0 ? own[0] : own[own.length - 1]; }
      const k = Math.min(1, Math.max(0, (d - sg.d0) / sg.l)); return [sg.ax + (sg.bx - sg.ax) * k, sg.ay + (sg.by - sg.ay) * k];
    };
    return (u, j, V) => {
      const d = u * L * .9999, sg = segs.find((g) => d >= g.d0 && d < g.d0 + g.l) || segs[segs.length - 1];
      const own = segs.filter((g) => g.pi === sg.pi), lo = own[0].d0, hi = own[own.length - 1].d0 + own[own.length - 1].l;
      const c = at(d, sg.pi), a = at(Math.max(lo, d - r * 1.6), sg.pi), b = at(Math.min(hi, d + r * 1.6), sg.pi);
      let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const p = (j / V) * TAU, cn = sp(Math.cos(p), e) * r, sn = sp(Math.sin(p), e) * r;
      return [c[0] - ty * cn, c[1] + tx * cn, sn];
    };
  };
  // like tubeAlong, but with sharp mitred corners, so the Frame reads exactly like the flat logomark.
  // Samples are shared out per segment so one lands exactly on every corner (the square tip is a real point).
  const tubeSquare = (paths, r, U, e = .35) => {
    const segs = []; let L = 0;
    paths.forEach((pts, pi) => { for (let q = 0; q < pts.length - 1; q++) { const [ax, ay] = pts[q], [bx, by] = pts[q + 1], l = Math.hypot(bx - ax, by - ay); segs.push({ pi, ax, ay, bx, by, l, tx: (bx - ax) / l, ty: (by - ay) / l }); L += l; } });
    let left = U; segs.forEach((g, i) => { g.n = i === segs.length - 1 ? left : Math.max(2, Math.round(g.l / L * U)); left -= g.n; });
    let c0 = 0; segs.forEach((g) => { g.i0 = c0; c0 += g.n; });
    return (u, j, V) => {
      const i = Math.round(u * U), si = Math.max(0, segs.findIndex((g) => i >= g.i0 && i < g.i0 + g.n)), g = segs[si];
      const p = (j / V) * TAU, cn = sp(Math.cos(p), e) * r, sn = sp(Math.sin(p), e) * r;
      const w = Math.min(2 * r, g.l / 2), nxt = segs[si + 1] && segs[si + 1].pi === g.pi ? segs[si + 1] : null, prv = segs[si - 1] && segs[si - 1].pi === g.pi ? segs[si - 1] : null;
      let s = (i - g.i0) / g.n * g.l;
      if (nxt && s > g.l - w) { const a = cn * (-nxt.ty * g.tx + nxt.tx * g.ty); s = g.l - w + (s - (g.l - w)) / w * (w + a); }
      else if (prv && s < w) { const b = cn * (-prv.ty * g.tx + prv.tx * g.ty); s = b + s / w * (w - b); }
      return [g.ax + g.tx * s - g.ty * cn, g.ay + g.ty * s + g.tx * cn, sn];
    };
  };
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // a soft raised box on a flat panel: 1 inside, easing to 0 over `soft` at the edges
  const bump = (x, y, cx, cy, w, h, soft = .05) => sstep(w + soft, w, Math.abs(x - cx)) * sstep(h + soft, h, Math.abs(y - cy));
  // a rounded panel on the grid: u across, j down, corners pulled in so points never bunch
  const panel = (u, j, U, V, W2, H2, rc) => {
    let x = (u / (1 - 1 / U) - .5) * 2 * W2, y = (.5 - j / (V - 1)) * 2 * H2;
    const qx = Math.abs(x) - (W2 - rc), qy = Math.abs(y) - (H2 - rc);
    if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); if (l > rc) { x = Math.sign(x) * (W2 - rc + qx / l * rc); y = Math.sign(y) * (H2 - rc + qy / l * rc); } }
    return [x, y];
  };

  const MODES = {
    // Hi: the things Danko makes. The Frame Lab mark, an app, a website, design to code, and design components.
    // Every form is drawn on the same u×v grid, so each point glides to its twin in the next form.
    hi: () => {
      const U = 56, V = 24;
      const k = 2.05 / 28, P = (X, Y) => [(X - 20) * k, (20 - Y) * k];
      const mark = tubeSquare([[P(26, 14), P(10, 14), P(10, 34)], [P(30, 6), P(30, 26), P(14, 26)]], 2 * k, U);
      const code = tubeAlong([[[-.5, .46], [-.98, 0], [-.5, -.46]], [[.2, .64], [-.2, -.64]], [[.5, .46], [.98, 0], [.5, -.46]]], .085);
      const m = gridBase(U, V, {
        frame: (u, j) => mark(u, j, V),
        // an app screen: photo, name, three rows and a tab bar, raised softly from the phone face
        app(u, j) {
          const [x, y] = panel(u, j, U, V, .54, 1.04, .2);
          const ph = Math.max(0, 1 - Math.hypot(x, y - .48) / .27);
          const z = -.08 * Math.cos(x / .54 * 1.57) * Math.cos(y / 1.04 * 1.57)
            - .17 * Math.sqrt(ph * (2 - ph)) * (ph > 0 ? 1 : 0)
            - .08 * (bump(x, y, 0, .08, .3, .03) + bump(x, y, 0, -.2, .38, .07) + bump(x, y, 0, -.44, .38, .07))
            - .06 * bump(x, y, 0, -.88, .4, .03);
          return [x, y, z];
        },
        // a website: browser bar, a headline block, a picture, three cards
        web(u, j) {
          const [x, y] = panel(u, j, U, V, 1.12, .74, .1);
          const z = .05 * Math.cos(x / 1.12 * 1.57)
            - .05 * bump(x, y, 0, .66, 1.1, .03, .03)
            - .06 * bump(x, y, -.48, .3, .42, .16)
            - .1 * bump(x, y, .58, .26, .34, .2, .08)
            - .05 * (bump(x, y, -.72, -.42, .26, .18) + bump(x, y, 0, -.42, .26, .18) + bump(x, y, .72, -.42, .26, .18));
          return [x, y, z];
        },
        code: (u, j) => code(u, j, V),
        // design system: a fanned deck of swatch cards, like a colour fan, opening from one pivot
        system(u, j) {
          const c = Math.floor(j / 4), r = (j % 4) / 3, t = u / (1 - 1 / U);
          const ang = (c - 2.5) * .26, sAl = t * 1.62, w = (r - .5) * .3;
          const dx = Math.sin(ang), dy = Math.cos(ang), nx = Math.cos(ang), ny = -Math.sin(ang);
          return [dx * sAl + nx * w, -.86 + dy * sAl + ny * w, (c - 2.5) * .07 - .04 * Math.sin(t * Math.PI)];
        },
        // design components: three layers pulled apart, like an exploded component (base, card, button)
        parts(u, j) {
          const layer = Math.floor(j / 8), r = (j % 8) / 7;
          const [x, y] = panel(u, r * (V - 1), U, V, .62, .62, .16);
          const top = layer === 2 ? .07 * bump(x, y, 0, -.24, .36, .1) + .06 * Math.max(0, 1 - Math.hypot(x, y - .16) / .22) : layer === 1 ? .04 * bump(x, y, 0, 0, .44, .44) : 0;
          return [x * (1 - layer * .08), y * (1 - layer * .08), (layer - 1) * .46 - top];
        },
      });
      m.seq = [['mess', 1.1], ['frame', 2.8], ['app', 2.6], ['web', 2.6], ['mess', .9], ['code', 2.6], ['system', 2.8], ['parts', 2.8]];
      m.label = { frame: 'Frame', app: 'App', web: 'Website', code: 'Code', system: 'Design system', parts: 'Components' };
      m.rest = 'frame';
      m.face = ['frame'];
      return m;
    },

    // Work: a product (phone slab), a brand (the square frame), motion (a twisting ribbon)
    work: () => {
      const U = 56, V = 24;
      const m = gridBase(U, V, {
        // a phone slab: rounded panel, points spread evenly (no bunching in the corners), the screen bulging softly
        product(u, j) {
          const W2 = .52, H2 = 1, rc = .2;
          let x = (u / (1 - 1 / U) - .5) * 2 * W2, y = (.5 - j / (V - 1)) * 2 * H2;
          const qx = Math.abs(x) - (W2 - rc), qy = Math.abs(y) - (H2 - rc);
          if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); if (l > rc) { x = Math.sign(x) * (W2 - rc + qx / l * rc); y = Math.sign(y) * (H2 - rc + qy / l * rc); } }
          return [x, y, -.09 * Math.cos(x / W2 * 1.57) * Math.cos(y / H2 * 1.57)];
        },
        // the brand frame: a tube around a rounded square, spaced by arc length so the ring stays even
        brand(u, j) {
          const A = .74, rc = .3, S = A - rc, side = 2 * S, arc = rc * Math.PI / 2, P = 4 * (side + arc);
          let d = u * P, cx, cy, nx, ny; const q = Math.floor(d / (side + arc)); d -= q * (side + arc);
          const rot = (x, y) => { for (let k = 0; k < q; k++) { const t = x; x = -y; y = t; } return [x, y]; };
          if (d < side) { cx = A; cy = -S + d; nx = 1; ny = 0; }
          else { const a = (d - side) / rc; cx = S + rc * Math.cos(a); cy = S + rc * Math.sin(a); nx = Math.cos(a); ny = Math.sin(a); }
          [cx, cy] = rot(cx, cy); [nx, ny] = rot(nx, ny);
          const p = (j / V) * TAU, r = .14;
          return [cx + nx * r * Math.cos(p), cy + ny * r * Math.cos(p), r * Math.sin(p)];
        },
      });
      m.live = (k, i, t, o) => {
        if (k !== 'motion') return false;
        const x = (m.un[i] - .5) * 2.5, s = (m.vn[i] * V / (V - 1) - .5) * .62, a = x * 1.7 - t * 1.3;
        o[0] = x; o[1] = s * Math.cos(a) + .16 * Math.sin(x * 2.2 + t * 1.4); o[2] = s * Math.sin(a);
        return true;
      };
      m.seq = [['mess', 1.1], ['product', 2.8], ['brand', 2.8], ['mess', .9], ['motion', 3.2]];
      m.label = { product: 'Product', brand: 'Brand', motion: 'Motion' };
      m.rest = 'product';
      return m;
    },

    // About: two photos as dot portraits; the head turns in 3D from one to the other and back.
    // Each photo is cut out with a traced silhouette (head, hair, beard, shirt); the busy background is dropped.
    about: (host) => {
      const imgs = [...host.querySelectorAll('img')];
      if (!imgs.length) return Promise.resolve(null);
      const SIL = [
        [[0, 800], [0, 596], [52, 548], [128, 516], [214, 500], [246, 496], [214, 470], [180, 430], [160, 380], [150, 320], [148, 262], [160, 214], [190, 170], [236, 132], [294, 104], [360, 88], [428, 86], [486, 98], [530, 124], [552, 160], [556, 204], [550, 240], [556, 280], [566, 318], [578, 352], [598, 384], [606, 404], [596, 420], [586, 432], [594, 452], [584, 470], [572, 486], [594, 496], [640, 500], [690, 526], [742, 580], [784, 650], [800, 700], [800, 800]],
        [[0, 800], [0, 600], [30, 560], [80, 525], [150, 505], [214, 500], [204, 470], [196, 420], [178, 380], [168, 320], [164, 260], [174, 200], [200, 160], [240, 124], [290, 100], [350, 88], [420, 92], [480, 108], [522, 140], [546, 190], [552, 245], [566, 290], [578, 340], [588, 390], [590, 440], [592, 490], [600, 505], [650, 500], [720, 515], [775, 550], [800, 590], [800, 800]],
      ];
      return Promise.all(imgs.map((im) => loadImg(im.currentSrc || im.src))).then((ims) => {
        ims = ims.filter(Boolean);
        if (!ims.length) return null;
        // the photo is read on a fine grid, then rebuilt like the other heroes: even dots inside the silhouette,
        // brightness sets each dot's size and glow, neighbours linked into a mesh, a light relief for depth
        const G = 320, im = ims[0];
        const c = document.createElement('canvas'); c.width = c.height = G;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(im, 0, 0, G, G); const d = g.getImageData(0, 0, G, G).data;
        // a soft copy of the photo: the difference to it is the local detail (hair, eyes, beard, folds)
        g.filter = 'blur(7px)'; g.drawImage(im, 0, 0, G, G); const db = g.getImageData(0, 0, G, G).data;
        g.clearRect(0, 0, G, G); g.filter = 'blur(1px)'; g.fillStyle = '#fff'; g.beginPath();
        SIL[0].forEach(([x, y], k) => (k ? g.lineTo : g.moveTo).call(g, x / 800 * G, y / 800 * G)); g.closePath(); g.fill();
        const mk = g.getImageData(0, 0, G, G).data;
        const at = (x, y) => { const px = Math.round((x / 2.2 + .5) * (G - 1)), py = Math.round((.5 - y / 2.2) * (G - 1)); return px < 0 || py < 0 || px >= G || py >= G ? -1 : py * G + px; };
        const lum = (a, o) => (a[o * 4] * .3 + a[o * 4 + 1] * .59 + a[o * 4 + 2] * .11) / 255;
        // tone: local contrast boost, then levels from the 2nd–98th percentile inside the silhouette
        const T = new Float32Array(G * G), inS = [];
        for (let o = 0; o < G * G; o++) { const l = lum(d, o); T[o] = l + 1.4 * (l - lum(db, o)); if (mk[o * 4 + 3] > 128) inS.push(T[o]); }
        inS.sort((a, b) => a - b);
        const lo = inS[Math.floor(inS.length * .02)] || 0, hi = inS[Math.floor(inS.length * .98)] || 1;
        const Lum = (o) => T[o];
        const hf = hexFill((x, y) => { const o = at(x, y); return o >= 0 && mk[o * 4 + 3] > 128; }, [-1.1, -1.1, 1.1, 1.1], 9000);
        const N = hf.cells.length / 2, un = new Float32Array(N), vn = new Float32Array(N), w = new Float32Array(N), face = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) {
          const x = hf.cells[i * 2], y = hf.cells[i * 2 + 1], o = at(x, y), l = Math.min(1, Math.max(0, (Lum(o) - lo) / (hi - lo || 1)));
          un[i] = x / 2.2 + .5; vn[i] = .5 - y / 2.2;
          const sc = l * l * (3 - 2 * l);              // gentle S-curve keeps shadows dark and highlights bright
          w[i] = .05 + .95 * (sc * .7 + l * .3);
          face[i * 3] = x; face[i * 3 + 1] = y; face[i * 3 + 2] = -(l - .5) * .1 - .06 * Math.max(0, 1 - (x * x) / .6);
        }
        return {
          N, un, vn, w, pairs: near(face, N, hf.s * 1.2), tabs: { face },
          seq: [['mess', 1.1], ['face', 6]],
          label: { face: 'Danko' },
          rest: 'face', sway: .22, tilt: .06, edgeMin: .45,
        };
      });
    },

    // Contact: a 3D globe turns into the dotted map of Europe, then zooms into Croatia, then back to the globe.
    // Zagreb is pinned and labelled in every state.
    contact: (host) => {
      const src = host.dataset.map;
      if (!src || !window.fetch) return Promise.resolve(null);
      return fetch(src).then((r) => r.text()).then((txt) => {
        const vb = (txt.match(/viewBox="([^"]+)"/) || [])[1];
        if (!vb) return null;
        const [, , VW, VH] = vb.split(/\s+/).map(Number), pts = [];
        txt.replace(/<circle cx="([\d.]+)" cy="([\d.]+)"/g, (_, x, y) => { pts.push(+x, +y); return ''; });
        const N = pts.length / 2, un = new Float32Array(N), vn = new Float32Array(N), w = new Float32Array(N).fill(.9), tint = new Float32Array(N);
        const map = new Float32Array(N * 3), globe = new Float32Array(N * 3), k = 2.3 / Math.max(VW, VH);
        const px = VW * .4997, py = VH * .6851;
        let pin = 0, best = 1e9;
        const cell = new Map(), key = (a, b) => a * 4096 + b, C = 7.5;
        for (let i = 0; i < N; i++) {
          const cx = pts[i * 2], cy = pts[i * 2 + 1];
          un[i] = cx / VW; vn[i] = cy / VH;
          const x = (cx - VW / 2) * k, y = (VH / 2 - cy) * k;
          map[i * 3] = x; map[i * 3 + 1] = y; map[i * 3 + 2] = (x * x + y * y) * .1;
          // Europe laid on a large sphere: same size as the map, only gently curved
          const GR = 1.9, lon = x / GR, lat = y / GR;
          globe[i * 3] = Math.sin(lon) * Math.cos(lat) * GR; globe[i * 3 + 1] = Math.sin(lat) * GR; globe[i * 3 + 2] = (1 - Math.cos(lon) * Math.cos(lat)) * GR - .12;
          const dd = Math.hypot(cx - px, cy - py);
          if (dd < best) { best = dd; pin = i; }
          tint[i] = Math.max(0, 1 - dd / 46);
          const a = Math.floor(cx / C), b = Math.floor(cy / C);
          const cl = cell.get(key(a, b)); if (cl) cl.push(i); else cell.set(key(a, b), [i]);
        }
        const pairs = [];
        for (let i = 0; i < N; i++) {
          const cx = pts[i * 2], cy = pts[i * 2 + 1], a = Math.floor(cx / C), b = Math.floor(cy / C);
          for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) {
            const cl = cell.get(key(a + da, b + db)); if (!cl) continue;
            for (const j of cl) if (j > i && Math.hypot(pts[j * 2] - cx, pts[j * 2 + 1] - cy) < 7) pairs.push(i, j);
          }
        }
        const m = { N, un, vn, w, tint, pin, pairs: new Uint32Array(pairs), tabs: { map, globe } };
        // a ripple spreading out from Zagreb
        m.live = (kk, i, t, o) => {
          if (kk !== 'ripple') return false;
          const x = map[i * 3], y = map[i * 3 + 1], r = Math.hypot(x - map[pin * 3], y - map[pin * 3 + 1]);
          o[0] = x; o[1] = y; o[2] = map[i * 3 + 2] - .09 * Math.sin(r * 10 - t * 3.4) * Math.max(0, 1 - r * .55);
          return true;
        };
        m.seq = [['mess', 1.1], ['map', 3.6], ['globe', 2.8], ['ripple', 3.4]];
        m.label = { map: 'Zagreb', globe: 'Zagreb', ripple: 'Zagreb' };
        m.pinLabel = 'Zagreb';
        m.rest = 'map'; m.sway = .42; m.tilt = .28; m.size = .9; m.scale = 1;
        return m;
      }).catch(() => null);
    },
  };

  // ---------- the engine ----------
  const run = (host, M) => {
    const cv = host.querySelector('canvas'), ctx = cv.getContext('2d');
    if (!ctx) return;
    host.classList.add('is-live');
    const cap = host.querySelector('.hx-cap b');
    const { N, un, vn, pairs, tabs, seq: SEQ, label: LABEL } = M;
    const sway = M.sway || 0, tilt = M.tilt == null ? .42 : M.tilt, sizeK = M.size || 1, scaleK = M.scale || 1;
    const tint = M.tint, pin = M.pin == null ? -1 : M.pin, half = !!M.halftone, edgeMin = M.edgeMin || 0, pairsBy = M.pairsBy || {}, wBy = M.wBy || {}, yaw = M.yaw || {};
    const seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      let x, y, z; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; } while (x * x + y * y + z * z > 1);
      seed[i * 4] = x * 1.35; seed[i * 4 + 1] = y * 1.35; seed[i * 4 + 2] = z * 1.35; seed[i * 4 + 3] = rnd() * TAU;
    }
    const live = (k, i, t, o) => {
      if (k === 'mess') {
        const ph = seed[i * 4 + 3];
        o[0] = seed[i * 4] + .07 * Math.sin(t * .8 + ph); o[1] = seed[i * 4 + 1] + .07 * Math.cos(t * .7 + ph * 1.3); o[2] = seed[i * 4 + 2] + .07 * Math.sin(t * .6 + ph * .7);
      } else if (!(M.live && M.live(k, i, t, o))) { const a = tabs[k]; o[0] = a[i * 3]; o[1] = a[i * 3 + 1]; o[2] = a[i * 3 + 2]; }
    };
    const MORPH = 1.25, SPREAD = .7;
    const P = new Float32Array(N * 3), F = new Float32Array(N * 3), SX = new Float32Array(N), SY = new Float32Array(N), SZ = new Float32Array(N), HOT = new Float32Array(N);
    P.set(tabs[M.rest]);
    if (!still) for (let i = 0; i < N; i++) { P[i * 3] = seed[i * 4]; P[i * 3 + 1] = seed[i * 4 + 1]; P[i * 3 + 2] = seed[i * 4 + 2]; }
    let step = still ? Math.max(0, SEQ.findIndex((s) => s[0] === M.rest)) : 0, cur = SEQ[step][0], t = 0, t0 = 0, holdUntil = 0, morphing = false;
    const delay = new Float32Array(N);
    const go = (k, fast) => {
      F.set(P); cur = k; t0 = t; morphing = true;
      const dir = rnd() < .5;
      for (let i = 0; i < N; i++) delay[i] = (fast ? .15 : SPREAD) * ((dir ? un[i] : 1 - un[i]) * .7 + vn[i] * .3);
      holdUntil = t + (fast ? .5 : MORPH + SPREAD) + SEQ[step][1];
      if (cap && LABEL[k]) cap.textContent = LABEL[k];
    };

    let W = 0, H = 0, S = 0, dpr = 1;
    const size = () => {
      // the canvas overhangs the box (see CSS), so shapes and scattered points are never clipped
      const r = host.getBoundingClientRect(), c = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, c.width); H = Math.max(1, c.height); S = Math.min(r.width, r.height) * .36 * scaleK;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    };

    const ptr = { x: -9999, y: -9999, sx: -9999, sy: -9999, on: 0, k: 0, h0: 0, hold: 0, held: false, ht: 0 };
    let ay = sway ? 0 : .6, ax = tilt, spin = sway ? 0 : .32, dragging = false, moved = 0, lx = 0, ly = 0, vy = 0, vx = 0;
    const rings = [];
    const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const o = [0, 0, 0];
    let lastDt = 0, rot = [1, 0, 1, 0];
    // project a model point with the current turn (used by overlays)
    const proj = (x, y, z) => { const [cy, sy, cx, sx] = rot, x1 = x * cy - z * sy, z1 = x * sy + z * cy, y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx, f = 3.4 / (3.4 + z2); return [W / 2 + x1 * f * S, H / 2 - y2 * f * S, z2]; };

    const frame = (dt) => {
      t += dt;
      if (!still && !morphing && t > holdUntil) { step = step + 1 >= SEQ.length ? (M.loopFrom || 0) : step + 1; go(SEQ[step][0]); }
      lastDt = dt;
      // touch hold: the push grows and opens wider the longer a finger stays down
      ptr.hold = ptr.h0 ? Math.min(1, (performance.now() - ptr.h0) / 900) : ptr.hold * .9;
      ptr.k += ((ptr.on ? 1 + ptr.hold * 1.3 : 0) - ptr.k) * .1;
      ptr.sx += (ptr.x - ptr.sx) * .2; ptr.sy += (ptr.y - ptr.sy) * .2;
      if (!dragging) {
        // flat forms (portrait, map) sway and drift back to face the viewer; round forms keep spinning
        // forms that must read like the real thing (the Frame Lab mark) turn to face the viewer and only sway,
        // so they are never seen from behind, mirrored
        const face = M.face && M.face.includes(cur);
        if (sway) ay += ((yaw[cur] || 0) + Math.sin(t * .45) * sway - ay) * .03 + vy * dt;
        else if (face && !dragging) ay += (Math.round(ay / TAU) * TAU + Math.sin(t * .5) * .3 - ay) * .04 + vy * dt;
        else ay += (spin + vy) * dt;
        ax += vx * dt; vy *= .95; vx *= .95; ax += ((face ? .12 : tilt) + (sway ? Math.sin(t * .31) * .03 : 0) - ax) * .02;
      }
      const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
      rot = [cy, sy, cx, sx];
      const R = S * (.6 + ptr.hold * .35);
      let done = true;
      for (let i = 0; i < N; i++) {
        live(cur, i, t, o);
        let x, y, z; const j = i * 3;
        if (morphing) {
          const e = ease((t - t0 - delay[i]) / MORPH);
          if (e < 1) done = false;
          x = F[j] + (o[0] - F[j]) * e; y = F[j + 1] + (o[1] - F[j + 1]) * e; z = F[j + 2] + (o[2] - F[j + 2]) * e;
        } else { x = o[0]; y = o[1]; z = o[2]; }
        P[j] = x; P[j + 1] = y; P[j + 2] = z;
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
        const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
        const f = 3.4 / (3.4 + z2);
        let px = W / 2 + x1 * f * S, py = H / 2 - y2 * f * S, h = 0;
        if (ptr.k > .01) {
          const dx = px - ptr.sx, dy = py - ptr.sy, d = Math.hypot(dx, dy);
          if (d < R) { const q = (1 - d / R); h = q * q * ptr.k; const push = h * S * .32 / (d || 1); px += dx * push; py += dy * push; }
        }
        for (const rg of rings) {
          const age = t - rg.t, dx = px - rg.x, dy = py - rg.y, d = Math.hypot(dx, dy), band = 1 - Math.min(1, Math.abs(d - age * S * 2.4) / (S * .35));
          if (band > 0) { const k = band * (1 - age / 1.2); h = Math.max(h, k); px += (dx / (d || 1)) * k * S * .12; py += (dy / (d || 1)) * k * S * .12; }
        }
        SX[i] = px; SY[i] = py; SZ[i] = z2; HOT[i] = HOT[i] + (h - HOT[i]) * .25;
      }
      if (morphing && done) morphing = false;
      for (let r = rings.length - 1; r >= 0; r--) if (t - rings[r].t > 1.2) rings.splice(r, 1);
      draw();
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (M.overlay) M.overlay(ctx, proj, cur, lastDt);
      const maxL = S * .21, B = [new Path2D(), new Path2D(), new Path2D()], red = new Path2D(), EP = pairsBy[cur] || pairs, tOn = tint && (!M.tintOn || M.tintOn(cur)), w = (M.wLive && M.wLive(cur, t)) || wBy[cur] || M.w;
      for (let e = 0; e < EP.length; e += 2) {
        const a = EP[e], b = EP[e + 1];
        const dx = SX[a] - SX[b], dy = SY[a] - SY[b], l = Math.hypot(dx, dy);
        if (l > maxL || (edgeMin && HOT[a] + HOT[b] < .5 && Math.min(w[a], w[b]) < edgeMin)) continue;
        if (HOT[a] + HOT[b] > .5) { red.moveTo(SX[a], SY[a]); red.lineTo(SX[b], SY[b]); continue; }
        const dep = 1 - ((SZ[a] + SZ[b]) / 2 + 1.3) / 2.6, q = (1 - l / maxL) * dep * Math.min(w[a], w[b]);
        const p = q > .45 ? B[2] : q > .22 ? B[1] : B[0];
        p.moveTo(SX[a], SY[a]); p.lineTo(SX[b], SY[b]);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(244,244,241,.07)'; ctx.stroke(B[0]);
      ctx.strokeStyle = 'rgba(244,244,241,.16)'; ctx.stroke(B[1]);
      ctx.strokeStyle = 'rgba(244,244,241,.3)'; ctx.stroke(B[2]);
      ctx.strokeStyle = 'rgba(244,0,48,.75)'; ctx.stroke(red);
      for (let i = 0; i < N; i++) {
        const dep = 1 - (SZ[i] + 1.3) / 2.6, hot = HOT[i], wi = w[i], tn = tOn ? tint[i] : 0;
        if (M.hideZero && wi === 0 && hot < .2) continue;
        // halftone (portrait): brightness sets the dot size; otherwise depth does
        const s = half ? (.4 + wi * S * .024 + hot * 2.2) : ((.9 + dep * 1.5) * (.35 + .65 * wi) + hot * 2.2) * sizeK;
        const a = half ? .14 + wi * .86 : (.22 + dep * .7) * (.12 + .88 * wi);
        ctx.fillStyle = hot > .2 ? `rgba(244,0,48,${.55 + hot * .45})` : tn > .05 ? `rgba(244,${Math.round(244 * (1 - tn))},${Math.round(48 + 193 * (1 - tn))},${Math.min(1, a + tn * .5)})` : `rgba(244,244,241,${a})`;
        ctx.fillRect(SX[i] - s / 2, SY[i] - s / 2, s, s);
      }
      if (pin >= 0) {
        const x = SX[pin], y = SY[pin], ph = (t * .7) % 1;
        // fade the pin out while its point turns to the back of the globe
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (.55 - SZ[pin]) / .3));
        ctx.strokeStyle = `rgba(244,0,48,${.6 * (1 - ph)})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, 6 + ph * S * .22, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#F40030'; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
        ctx.fillStyle = '#0B0B0C'; ctx.beginPath(); ctx.arc(x, y, 2, 0, TAU); ctx.fill();
        if (M.pinLabel) {
          ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          const tx = M.pinLabel.toUpperCase().split('').join(String.fromCharCode(8202)), tw = ctx.measureText(tx).width;
          ctx.fillStyle = 'rgba(11,11,12,.85)'; ctx.fillRect(x + 12, y - 9, tw + 14, 18);
          ctx.strokeStyle = 'rgba(244,0,48,.8)'; ctx.lineWidth = 1; ctx.strokeRect(x + 12.5, y - 8.5, tw + 13, 17);
          ctx.fillStyle = '#F4F4F1'; ctx.textBaseline = 'middle'; ctx.fillText(tx, x + 19, y + .5);
        }
        ctx.restore();
      }
      for (const rg of rings) {
        const age = t - rg.t;
        ctx.strokeStyle = `rgba(244,0,48,${.5 * (1 - age / 1.2)})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(rg.x, rg.y, age * S * 2.4, 0, TAU); ctx.stroke();
      }
    };

    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    host.addEventListener('pointermove', (e) => {
      const [x, y] = at(e); ptr.x = x; ptr.y = y; if (ptr.sx < -999) { ptr.sx = x; ptr.sy = y; } ptr.on = 1;
      if (e.pointerType !== 'mouse' && ptr.h0) { const dx = x - lx; moved += Math.abs(dx) + Math.abs(y - ly); ay += dx * .01; vy = dx * .6; lx = x; ly = y; }  // finger: swipe sideways to spin
      if (dragging) { const dx = x - lx, dy = y - ly; moved += Math.abs(dx) + Math.abs(dy); ay += dx * .01; ax = Math.max(-1.2, Math.min(1.2, ax + dy * .01)); vy = dx * .6; vx = dy * .3; lx = x; ly = y; }
      if (still) frame(0);
    });
    host.addEventListener('pointerleave', () => { ptr.on = 0; dragging = false; host.classList.remove('is-drag'); if (still) frame(0); });
    host.addEventListener('pointerdown', (e) => {
      const [x, y] = at(e); lx = x; ly = y; moved = 0;
      if (e.pointerType === 'mouse') { dragging = true; host.classList.add('is-drag'); }
      else {
        ptr.x = x; ptr.y = y; ptr.sx = x; ptr.sy = y; ptr.on = 1; ptr.h0 = performance.now(); ptr.held = false;
        clearTimeout(ptr.ht); ptr.ht = setTimeout(() => { ptr.held = true; rings.push({ x: ptr.x, y: ptr.y, t }); if (navigator.vibrate) navigator.vibrate(8); }, 320);
      }
    });
    const endTouch = () => { clearTimeout(ptr.ht); const held = ptr.held; ptr.h0 = 0; ptr.held = false; ptr.on = 0; return held; };
    host.addEventListener('pointercancel', (e) => { if (e.pointerType !== 'mouse') endTouch(); });
    window.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse' && ptr.h0) {
        const held = endTouch();
        // let go after a hold: a burst and a flick of spin, no scramble
        if (held) { rings.push({ x: ptr.x, y: ptr.y, t }); vy += 18; if (still) frame(0); return; }
      }
      const was = dragging; dragging = false; host.classList.remove('is-drag');
      if (!host.contains(e.target) || moved > 6) return;
      if (!was && e.pointerType === 'mouse') return;
      // a click: shock ring, scramble, then the next form
      const [x, y] = at(e);
      rings.push({ x, y, t }); if (rings.length > 3) rings.shift();
      step = (step + 1) % SEQ.length; if (SEQ[step][0] === 'mess') step = (step + 1) % SEQ.length;
      const next = SEQ[step][0];
      go('mess', true); holdUntil = t + .45;  // a click always scrambles first
      setTimeout(() => { go(next); if (still) settle(); }, still ? 0 : 450);
      if (still) settle();
    });
    const settle = () => { morphing = false; for (let i = 0; i < N; i++) delay[i] = 0; t0 = t - 99; frame(0); };

    size();
    let raf = 0, last = 0, visible = true;
    const loop = (now) => {
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      frame(dt);
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
      if (!raf) last = 0;
    };
    const wake = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); };
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (still) frame(0); }, 120); });
    if (still) { cur = M.rest; if (M.face && M.face.includes(cur)) { ay = 0; ax = .12; } if (cap && LABEL[cur]) cap.textContent = LABEL[cur]; frame(0); return; }
    go(SEQ[0][0]);
    host.hxShow = (k) => { const n = SEQ.findIndex((q) => q[0] === k); if (n >= 0) { step = n; go(k); holdUntil = t + 60; } };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; wake(); }).observe(host);
    document.addEventListener('visibilitychange', wake);
    wake();
  };

  document.querySelectorAll('.hx').forEach((host) => {
    const mk = MODES[host.dataset.hx] || MODES.hi;
    Promise.resolve(mk(host)).then((m) => { if (m) run(host, m); });
  });
})();
