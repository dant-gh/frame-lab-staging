// Blueprint hero backgrounds: thin-line outlines of screens, components, flows and systems.
// <canvas class="fx-canvas" data-bp="sofascore"> picks a project set; without data-bp it uses the general set.
// Parts never overlap (placed with collision checks, labels included). Flows run along the connectors;
// the pointer or a touch lights nearby parts in red with selection corners and a measuring crosshair,
// and a click or tap sends a ring through the drawing.
// labels: draw "→" as a small drawn arrow (same shape as the site's arrow icon), never as a glyph
const arrowText = (ctx, txt, x, y) => {
  const parts = txt.split('→');
  if (parts.length < 2) { ctx.fillText(txt, x, y); return; }
  const fs = parseFloat(ctx.font.match(/(\d+(?:\.\d+)?)px/)?.[1] || 10), aw = fs * .9, gap = fs * .35;
  ctx.save(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1, fs / 10); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
  let cx = x;
  parts.forEach((p, i) => {
    const t = p.trim(); if (i && t === '' && i === parts.length - 1) return;
    if (t) { ctx.fillText(t, cx, y); cx += ctx.measureText(t).width; }
    if (i < parts.length - 1) {
      const ay = y - fs * .35, x0 = cx + gap, x1 = x0 + aw, h = aw * .38;
      ctx.beginPath(); ctx.moveTo(x0, ay); ctx.lineTo(x1, ay); ctx.moveTo(x1 - h, ay - h); ctx.lineTo(x1, ay); ctx.lineTo(x1 - h, ay + h); ctx.stroke();
      cx = x1 + gap;
    }
  });
  ctx.restore();
};
(() => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = () => new Path2D();
  const rr = (p, x, y, w, h, r) => { p.roundRect ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h); };
  const ln = (p, x1, y1, x2, y2) => { p.moveTo(x1, y1); p.lineTo(x2, y2); };
  const circ = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); };
  const poly = (p, pts, close) => { pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (close) p.closePath(); };
  const lines = (p, x, y, ws, gap = 10) => ws.forEach((w, i) => ln(p, x, y + i * gap, x + w, y + i * gap));
  const boxes = (m, d, names, w, h) => {      // simple 3-step flow: box → box → box
    const bw = (w - 40) / 3;
    names.forEach((_, i) => { rr(m, i * (bw + 20), h / 2 - 14, bw, 28, 6); lines(d, i * (bw + 20) + 8, h / 2, [bw - 16]); if (i) { ln(d, i * (bw + 20) - 20, h / 2, i * (bw + 20) - 2, h / 2); poly(d, [[i * (bw + 20) - 7, h / 2 - 4], [i * (bw + 20) - 2, h / 2], [i * (bw + 20) - 7, h / 2 + 4]]); } });
  };

  // ---------- Builders: each returns { m: main outline, d: fainter detail, w, h, label } ----------
  const B = {
    // general product parts
    phone(label = 'Screen · Feed') {
      const w = 112, h = 228, m = P(), d = P();
      rr(m, 0, 0, w, h, 16); ln(d, w / 2 - 14, 9, w / 2 + 14, 9); rr(d, 10, 22, w - 20, 26, 5);
      for (let i = 0; i < 4; i++) { const y = 58 + i * 34; circ(d, 22, y + 11, 8); ln(d, 36, y + 7, w - 18, y + 7); ln(d, 36, y + 15, w - 40, y + 15); }
      ln(m, 0, h - 30, w, h - 30); for (let i = 0; i < 4; i++) d.rect(16 + i * ((w - 32) / 3) - 4, h - 19, 8, 8);
      return { m, d, w, h, label };
    },
    browser(label = 'Web · Dashboard') {
      const w = 250, h = 160, m = P(), d = P();
      rr(m, 0, 0, w, h, 6); ln(m, 0, 18, w, 18); circ(d, 10, 9, 2.5); circ(d, 19, 9, 2.5); circ(d, 28, 9, 2.5); rr(d, 46, 5, w - 92, 8, 4);
      d.rect(8, 26, 50, h - 34); for (let i = 0; i < 4; i++) ln(d, 14, 36 + i * 12, 50, 36 + i * 12);
      d.rect(66, 26, w - 74, 52); d.rect(66, 86, (w - 82) / 2, h - 94); d.rect(74 + (w - 82) / 2, 86, (w - 82) / 2, h - 94);
      return { m, d, w, h, label };
    },
    card(label = 'Card / Default') {
      const w = 150, h = 128, m = P(), d = P();
      rr(m, 0, 0, w, h, 10); rr(d, 8, 8, w - 16, 54, 6); poly(d, [[8, 54], [40, 30], [62, 46]]);
      lines(d, 10, 76, [w - 40, w - 70], 12); rr(m, 10, h - 28, 64, 18, 9);
      return { m, d, w, h, label };
    },
    form(label = 'Form · Sign up') {
      const w = 150, h = 140, m = P(), d = P();
      for (let i = 0; i < 3; i++) { ln(d, 0, i * 36 + 4, 40, i * 36 + 4); rr(m, 0, i * 36 + 10, w, 20, 5); }
      rr(m, 0, h - 22, w, 22, 11);
      return { m, d, w, h, label };
    },
    chart(label = 'Metric · Growth') {
      const w = 170, h = 112, m = P(), d = P();
      ln(m, 0, h, w, h); ln(m, 0, 0, 0, h);
      const pts = [0.75, 0.6, 0.66, 0.42, 0.5, 0.28, 0.34, 0.16].map((v, i) => [10 + i * ((w - 20) / 7), v * h]);
      poly(m, pts); pts.forEach(([x, y]) => circ(d, x, y, 2));
      for (let i = 0; i < 7; i++) { const bh = (0.15 + ((i * 37) % 10) / 30) * h; d.rect(14 + i * 22, h - bh, 10, bh); }
      return { m, d, w, h, label };
    },
    hub(label = 'System · Services', n = 6) {
      const w = 150, h = 150, m = P(), d = P(), cx = w / 2, cy = h / 2;
      circ(m, cx, cy, 18); circ(d, cx, cy, 52);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - 0.3, x = cx + Math.cos(a) * 62, y = cy + Math.sin(a) * 62; circ(m, x, y, 8); ln(d, cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, x - Math.cos(a) * 8, y - Math.sin(a) * 8); }
      return { m, d, w, h, label };
    },
    spec(label = 'Button · 48 / 16') {
      const w = 160, h = 70, m = P(), d = P();
      rr(m, 20, 24, w - 40, 32, 16); ln(d, 20, 10, w - 20, 10); ln(d, 20, 6, 20, 14); ln(d, w - 20, 6, w - 20, 14);
      ln(d, w - 8, 24, w - 8, 56); ln(d, w - 12, 24, w - 4, 24); ln(d, w - 12, 56, w - 4, 56); ln(d, 36, 40, w - 36, 40);
      return { m, d, w, h, label };
    },
    tokens(label = 'Tokens · Colour') {
      const w = 150, h = 90, m = P(), d = P();
      for (let i = 0; i < 5; i++) { m.rect(i * 30, 0, 24, 24); ln(d, i * 30, 32, i * 30 + 20, 32); }
      for (let i = 0; i < 3; i++) rr(m, i * 50, 46, 40, 14, 7);
      rr(d, 0, 72, 24, 14, 7); circ(d, 17, 79, 5); rr(d, 34, 72, 24, 14, 7); circ(d, 41, 79, 5);
      return { m, d, w, h, label };
    },
    flow(label = 'Flow · Onboarding') {
      const w = 190, h = 96, m = P(), d = P();
      rr(m, 0, 34, 46, 28, 6); poly(m, [[95, 26], [117, 48], [95, 70], [73, 48]], true);
      rr(m, w - 46, 4, 46, 28, 6); rr(m, w - 46, 64, 46, 28, 6);
      ln(d, 46, 48, 73, 48); ln(d, 117, 48, 128, 48); ln(d, 128, 18, 128, 78); ln(d, 128, 18, w - 46, 18); ln(d, 128, 78, w - 46, 78);
      return { m, d, w, h, label };
    },
    steps(label = 'Flow · Steps') {
      const w = 210, h = 44, m = P(), d = P(); boxes(m, d, [1, 2, 3], w, h); return { m, d, w, h, label };
    },
    calendar(label = 'Schedule · Week') {
      const w = 170, h = 130, m = P(), d = P();
      rr(m, 0, 0, w, h, 8); ln(m, 0, 26, w, 26); lines(d, 10, 13, [60]);
      for (let c = 1; c < 7; c++) ln(d, c * w / 7, 26, c * w / 7, h);
      for (let r = 1; r < 5; r++) ln(d, 0, 26 + r * (h - 26) / 5, w, 26 + r * (h - 26) / 5);
      rr(m, w / 7 * 2 + 3, 26 + (h - 26) / 5 + 3, w / 7 - 6, (h - 26) / 5 * 2 - 6, 3); rr(m, w / 7 * 5 + 3, 26 + 3, w / 7 - 6, (h - 26) / 5 - 6, 3);
      return { m, d, w, h, label };
    },
    table(label = 'Table · Records', rows = 5) {
      const w = 190, h = 24 + rows * 20, m = P(), d = P();
      rr(m, 0, 0, w, h, 6); ln(m, 0, 24, w, 24); lines(d, 10, 12, [40]); ln(d, 80, 12, 110, 12); ln(d, 140, 12, 170, 12);
      for (let r = 0; r < rows; r++) { const y = 24 + r * 20; if (r) ln(d, 0, y, w, y); circ(d, 16, y + 10, 4); ln(d, 28, y + 10, 66, y + 10); ln(d, 80, y + 10, 118, y + 10); rr(d, 140, y + 5, 36, 10, 5); }
      return { m, d, w, h, label };
    },
    doc(label = 'Report · PDF') {
      const w = 110, h = 140, m = P(), d = P();
      poly(m, [[0, 0], [w - 24, 0], [w, 24], [w, h], [0, h]], true); poly(d, [[w - 24, 0], [w - 24, 24], [w, 24]]);
      lines(d, 12, 22, [50]); lines(d, 12, 44, [w - 24, w - 30, w - 40, w - 28, w - 50, w - 34, w - 60], 11);
      return { m, d, w, h, label };
    },
    pin(label = 'Map · Location') {
      const w = 150, h = 120, m = P(), d = P();
      rr(d, 0, 0, w, h, 8); poly(d, [[0, 80], [40, 60], [80, 74], [150, 40]]); poly(d, [[30, 0], [44, 120]]); poly(d, [[0, 30], [150, 18]]);
      const px = 92, py = 50; m.moveTo(px, py + 26); m.bezierCurveTo(px - 20, py + 4, px - 16, py - 16, px, py - 16); m.bezierCurveTo(px + 16, py - 16, px + 20, py + 4, px, py + 26); circ(m, px, py - 2, 6);
      circ(d, px, py + 26, 10);
      return { m, d, w, h, label };
    },
    chat(label = 'Chat · Direct') {
      const w = 150, h = 130, m = P(), d = P();
      rr(m, 0, 6, 92, 26, 13); rr(m, w - 100, 42, 100, 26, 13); rr(m, 0, 78, 74, 26, 13); rr(d, 0, h - 18, w, 18, 9);
      lines(d, 12, 19, [60]); lines(d, w - 88, 55, [70]); lines(d, 12, 91, [44]);
      return { m, d, w, h, label };
    },
    mail(label = 'Mail · New message') {
      const w = 150, h = 104, m = P(), d = P();
      rr(m, 0, 0, w, h, 8); poly(m, [[0, 6], [w / 2, 58], [w, 6]]);          // envelope and flap
      poly(d, [[0, h - 4], [58, 46]]); poly(d, [[w, h - 4], [w - 58, 46]]);   // folds
      circ(d, w, 0, 10); lines(d, 14, h - 18, [40]);                     // unread badge, address line
      return { m, d, w, h, label };
    },
    avatarRow(label = 'Group · Members') {
      const w = 160, h = 96, m = P(), d = P();
      rr(m, 0, 0, w, h, 10); for (let i = 0; i < 4; i++) circ(m, 24 + i * 22, 30, 13);
      lines(d, 12, 60, [100, 70], 11); rr(m, w - 52, h - 28, 42, 18, 9);
      return { m, d, w, h, label };
    },
    ring(label = 'Progress · 72%') {
      const w = 110, h = 110, m = P(), d = P();
      circ(d, 55, 55, 44); m.moveTo(55, 11); m.arc(55, 55, 44, -Math.PI / 2, Math.PI * 0.94); circ(d, 55, 55, 30); lines(d, 40, 55, [30]);
      return { m, d, w, h, label };
    },


    // Logo & identity design
    grid(label = 'Construction · Grid') {
      const w = 150, h = 150, m = P(), d = P();
      d.rect(0, 0, w, h); for (let i = 1; i < 6; i++) { ln(d, i * w / 6, 0, i * w / 6, h); ln(d, 0, i * h / 6, w, i * h / 6); }
      ln(d, 0, 0, w, h); ln(d, w, 0, 0, h); circ(d, w / 2, h / 2, w / 2); circ(m, w / 2, h / 2, w / 3);
      return { m, d, w, h, label };
    },
    golden(label = 'Geometry · 1 : 1.618') {
      const w = 190, h = 120, m = P(), d = P();
      [[60, 34], [37, 21], [23, 13], [14, 8]].forEach(([r], i) => circ(i % 2 ? d : m, 64 + [0, 58, 94, 116][i], 64, r));
      ln(d, 0, 64, w, 64); ln(d, 64, 0, 64, h);
      return { m, d, w, h, label };
    },
    clearspace(label = 'Safe space · x') {
      const w = 180, h = 110, m = P(), d = P();
      d.rect(0, 0, w, h); rr(m, 34, 30, w - 68, h - 60, 4);
      for (const [x, y] of [[0, 0], [w - 34, 0], [0, h - 30], [w - 34, h - 30]]) { d.rect(x + 4, y + 4, 26, 22); ln(d, x + 4, y + 4, x + 30, y + 26); }
      return { m, d, w, h, label, txt: [['x', 13, 21, 12]] };
    },
    lockups(label = 'Lockups · H / V') {
      const w = 200, h = 110, m = P(), d = P();
      m.rect(0, 30, 40, 40); lines(d, 52, 44, [60, 40], 14);
      m.rect(140, 0, 40, 40); lines(d, 130, 60, [60, 40], 14);
      ln(d, 112, 0, 112, h);
      return { m, d, w, h, label };
    },
    specimen(label = 'Type · Specimen') {
      const w = 170, h = 110, m = P(), d = P();
      ln(d, 0, 22, w, 22); ln(d, 0, 50, w, 50); ln(d, 0, 86, w, 86); lines(d, 0, 104, [120]);
      return { m, d, w, h, label, txt: [['Aa', 0, 86, 76]] };
    },
    appicon(label = 'App icon · 1024') {
      const w = 130, h = 130, m = P(), d = P();
      rr(m, 0, 0, w, h, 28); circ(d, w / 2, h / 2, 52); circ(d, w / 2, h / 2, 30); d.rect(20, 20, w - 40, h - 40);
      ln(d, 0, 0, w, h); ln(d, w, 0, 0, h); ln(d, w / 2, 0, w / 2, h); ln(d, 0, h / 2, w, h / 2);
      return { m, d, w, h, label };
    },
    sizes(label = 'Minimum size') {
      const w = 170, h = 80, m = P(), d = P();
      [[0, 64], [80, 40], [134, 24]].forEach(([x, s]) => { m.rect(x, h - s, s, s); ln(d, x, h - s - 8, x + s, h - s - 8); });
      return { m, d, w, h, label };
    },
    bezier(label = 'Vector · Curves') {
      const w = 190, h = 110, m = P(), d = P();
      m.moveTo(10, 90); m.bezierCurveTo(50, 0, 130, 0, 180, 70);
      ln(d, 10, 90, 50, 0); ln(d, 180, 70, 130, 0); circ(d, 50, 0, 4); circ(d, 130, 0, 4); d.rect(6, 86, 8, 8); d.rect(176, 66, 8, 8);
      return { m, d, w, h, label };
    },
    brackets(label = 'Mark · Frame') {
      const w = 120, h = 140, m = P(), d = P();
      poly(m, [[0, 30], [80, 30], [80, 46], [16, 46], [16, 140], [0, 140]], true); poly(m, [[104, 0], [120, 0], [120, 110], [40, 110], [40, 94], [104, 94]], true);
      for (let i = 1; i < 6; i++) ln(d, i * 20, 0, i * 20, h);
      return { m, d, w, h, label };
    },
    nmark(label = 'Mark · N on grid') {
      const w = 130, h = 130, m = P(), d = P();
      d.rect(0, 0, w, h); for (let i = 1; i < 5; i++) { ln(d, i * 26, 0, i * 26, h); ln(d, 0, i * 26, w, i * 26); }
      poly(m, [[26, 104], [26, 26], [52, 26], [78, 78], [78, 26], [104, 26], [104, 104], [78, 104], [52, 52], [52, 104]], true);
      return { m, d, w, h, label };
    },
    peaks(label = 'Mark · Velebit peaks') {
      const w = 180, h = 100, m = P(), d = P();
      poly(m, [[0, 96], [46, 30], [70, 58], [104, 8], [140, 60], [160, 44], [180, 96]]); ln(d, 0, 96, 180, 96);
      for (let i = 0; i < 4; i++) ln(d, 20, 70 + i * 7, 160, 70 + i * 7);
      return { m, d, w, h, label };
    },
    crown(label = 'Mark · Velebit crown') {          // five overlapping peaks, as in the OPG Balenović mark
      const w = 180, h = 96, m = P(), d = P(), base = 88;
      const tri = (cx, top, half) => [[cx - half, base], [cx, top], [cx + half, base]];
      [[34, 34, 34], [146, 34, 34], [62, 16, 40], [118, 16, 40]].forEach(([cx, t, hw]) => poly(d, tri(cx, t, hw), true));
      poly(m, [[0, base], [34, 34], [52, 50], [62, 16], [78, 36], [90, 2], [102, 36], [118, 16], [128, 50], [146, 34], [180, base]], true);
      ln(d, 0, base + 6, w, base + 6);
      return { m, d, w, h, label };
    },
    hive(label = 'Mark · Shield stripes') {          // crown + four rounded stripes + drop
      const w = 120, h = 150, m = P(), d = P();
      poly(m, [[10, 40], [24, 12], [42, 26], [60, 0], [78, 26], [96, 12], [110, 40]], true);
      [[6, 50, 108], [6, 74, 108], [9, 98, 102]].forEach(([x, y, bw]) => rr(m, x, y, bw, 16, 6));
      rr(d, 14, 122, 92, 14, 7); m.moveTo(30, 136); m.quadraticCurveTo(60, 156, 90, 136);
      for (let i = 0; i < 4; i++) ln(d, 20 + i * 26, 140, 44 + i * 26, 48);
      return { m, d, w, h, label };
    },
    chequer(label = 'Symbol · Croatian chequer') {   // the šahovnica shield the stripes grew from
      const w = 110, h = 132, m = P(), d = P(), s = 22;
      m.moveTo(0, 0); m.lineTo(w, 0); m.lineTo(w, 72); m.bezierCurveTo(w, 106, 84, 130, 55, 130); m.bezierCurveTo(26, 130, 0, 106, 0, 72); m.closePath();
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if ((r + c) % 2 === 0 && !(r === 4 && (c === 0 || c === 4))) (r === 2 && c === 2 ? m : d).rect(c * s, r * s, s, s);
      return { m, d, w, h, label };
    },
    labelPeaks(label = 'Graphic · Label peaks') {    // the layered corner peaks from the honey labels
      const w = 170, h = 110, m = P(), d = P();
      rr(d, 0, 0, w, h, 12);
      [[70, 40, 150], [100, 18, 170], [126, 52, 170]].forEach(([ax, ay, bx]) => poly(d, [[ax - 44, h], [ax, ay], [bx, ay + 40], [bx, h]], true));
      poly(m, [[96, h], [136, 30], [w, 62], [w, h]], true);
      return { m, d, w, h, label };
    },
    honey(label = 'Pattern · Honeycomb') {
      const w = 160, h = 110, m = P(), d = P(), r = 18;
      for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) {
        const cx = 20 + c * r * 1.75 + (row % 2) * r * 0.87, cy = 20 + row * r * 1.5;
        poly(row === 1 && c === 1 ? m : d, Array.from({ length: 6 }, (_, i) => [cx + Math.cos(i / 6 * Math.PI * 2 + Math.PI / 6) * r, cy + Math.sin(i / 6 * Math.PI * 2 + Math.PI / 6) * r]), true);
      }
      return { m, d, w, h, label };
    },
    drop(label = 'Mark · Honey drop') {
      const w = 90, h = 120, m = P(), d = P();
      m.moveTo(45, 4); m.bezierCurveTo(70, 44, 84, 64, 84, 80); m.bezierCurveTo(84, 104, 66, 116, 45, 116); m.bezierCurveTo(24, 116, 6, 104, 6, 80); m.bezierCurveTo(6, 64, 20, 44, 45, 4);
      circ(d, 45, 80, 36); ln(d, 45, 0, 45, h);
      return { m, d, w, h, label };
    },
    speed(label = 'Mark · Motion') {
      const w = 210, h = 90, m = P(), d = P();
      m.moveTo(40, 60); m.lineTo(60, 34); m.lineTo(130, 28); m.lineTo(170, 44); m.lineTo(196, 50); m.lineTo(196, 62); m.lineTo(40, 62);
      circ(m, 72, 64, 14); circ(m, 160, 64, 14);
      for (let i = 0; i < 4; i++) ln(d, 0, 30 + i * 10, 30 - i * 4, 30 + i * 10);
      return { m, d, w, h, label };
    },
    tooth(label = 'Mark · Tooth + bubble') {
      const w = 110, h = 130, m = P(), d = P();
      m.moveTo(14, 30); m.bezierCurveTo(14, 0, 54, 6, 55, 16); m.bezierCurveTo(56, 6, 96, 0, 96, 30); m.bezierCurveTo(96, 60, 82, 76, 78, 120); m.lineTo(60, 100); m.lineTo(50, 128); m.bezierCurveTo(40, 90, 14, 60, 14, 30);
      circ(d, 55, 44, 40);
      return { m, d, w, h, label };
    },
    monogram(label = 'Mark · 1T monogram') {
      const w = 120, h = 120, m = P(), d = P();
      circ(d, 60, 60, 56); poly(m, [[30, 30], [90, 30], [90, 44], [67, 44], [67, 96], [53, 96], [53, 44], [30, 44]], true); poly(m, [[40, 30], [53, 18], [53, 30]], true);
      d.rect(4, 4, 112, 112);
      return { m, d, w, h, label };
    },

    // About: the person behind the work
    rig(label = 'Character · Rig') {
      const w = 130, h = 150, m = P(), d = P();
      circ(m, 65, 34, 26); rr(m, 38, 64, 54, 50, 20);
      const J = [[65, 64], [40, 76], [18, 98], [90, 76], [112, 98], [52, 114], [50, 146], [78, 114], [80, 146]];
      [[0, 1], [1, 2], [0, 3], [3, 4], [0, 5], [5, 6], [0, 7], [7, 8]].forEach(([a, c]) => ln(d, ...J[a], ...J[c]));
      J.forEach(([x, y]) => circ(d, x, y, 3)); circ(d, 56, 30, 3); circ(d, 74, 30, 3);
      return { m, d, w, h, label };
    },
    keys(label = 'Animation · Keyframes') {
      const w = 220, h = 80, m = P(), d = P();
      for (let r = 0; r < 3; r++) { const y = 14 + r * 24; ln(d, 0, y, w, y); [20 + r * 14, 80 + r * 10, 150 - r * 8, 200].forEach((x) => poly(m, [[x, y - 5], [x + 5, y], [x, y + 5], [x - 5, y]], true)); }
      ln(m, 118, 0, 118, h); poly(m, [[112, 0], [124, 0], [118, 7]], true);
      return { m, d, w, h, label };
    },
    cvline(label = 'Career · 2010 → now') {
      const w = 220, h = 70, m = P(), d = P();
      ln(m, 0, 40, w, 40);
      [0, 38, 74, 112, 150, 186, 218].forEach((x, i) => { circ(i === 6 ? m : d, Math.min(x, 214), 40, i === 6 ? 6 : 4); ln(d, Math.min(x, 214), 18, Math.min(x, 214), 32); });
      lines(d, 0, 62, [50, 0], 0);
      return { m, d, w, h, label };
    },
    // MotaMeet
    motas(label = 'Motas · Picker') {
      const w = 190, h = 120, m = P(), d = P();
      [[30, 34, 26], [92, 28, 22], [152, 40, 26], [58, 90, 22], [122, 92, 24]].forEach(([x, y, r]) => { circ(m, x, y, r); circ(d, x, y, r * 0.42); });
      return { m, d, w, h, label };
    },
    match(label = 'Match · Shared motas') {
      const w = 170, h = 100, m = P(), d = P();
      circ(m, 58, 50, 38); circ(m, 112, 50, 38); circ(d, 85, 50, 12); circ(d, 58, 50, 18); circ(d, 112, 50, 18);
      return { m, d, w, h, label };
    },
    profile(label = 'Profile · Matched by') {
      const w = 140, h = 160, m = P(), d = P();
      rr(m, 0, 0, w, h, 12); rr(d, 8, 8, w - 16, 84, 8); circ(d, w / 2, 44, 18); lines(d, 12, 106, [80, 54], 12);
      for (let i = 0; i < 3; i++) circ(m, 22 + i * 26, h - 22, 9);
      return { m, d, w, h, label };
    },
    inbox(label = 'Inbox · For your motas') {
      const w = 180, h = 128, m = P(), d = P();
      rr(m, 0, 0, w, h, 10); rr(m, 10, 10, 70, 18, 9); rr(d, 88, 10, 50, 18, 9);
      for (let i = 0; i < 3; i++) { const y = 40 + i * 28; rr(d, 10, y, 22, 22, 6); lines(d, 40, y + 7, [100, 70], 9); if (i < 2) circ(m, w - 16, y + 11, 3); }
      return { m, d, w, h, label };
    },

    // Sofascore
    scores(label = 'Live · Scores') {
      const w = 200, h = 134, m = P(), d = P();
      rr(m, 0, 0, w, h, 8); ln(m, 0, 22, w, 22); lines(d, 10, 11, [70]);
      for (let i = 0; i < 4; i++) { const y = 22 + i * 28; if (i) ln(d, 0, y, w, y); lines(d, 12, y + 10, [16]); circ(d, 40, y + 9, 4); circ(d, 40, y + 19, 4); ln(d, 50, y + 9, 120, y + 9); ln(d, 50, y + 19, 108, y + 19); m.rect(w - 26, y + 5, 12, 18); }
      return { m, d, w, h, label };
    },
    pitch(label = 'Match · Tracker') {
      const w = 210, h = 136, m = P(), d = P();
      m.rect(0, 0, w, h); ln(m, w / 2, 0, w / 2, h); circ(m, w / 2, h / 2, 20);
      d.rect(0, h / 2 - 36, 30, 72); d.rect(w - 30, h / 2 - 36, 30, 72); d.rect(0, h / 2 - 16, 10, 32); d.rect(w - 10, h / 2 - 16, 10, 32);
      circ(d, w * 0.68, h * 0.38, 5); poly(d, [[w * 0.45, h * 0.6], [w * 0.58, h * 0.48], [w * 0.68, h * 0.38]]);
      return { m, d, w, h, label };
    },
    momentum(label = 'Attack · Momentum') {
      const w = 220, h = 90, m = P(), d = P();
      ln(m, 0, h / 2, w, h / 2);
      for (let i = 0; i < 22; i++) { const v = Math.sin(i * 0.7) * 0.6 + Math.sin(i * 1.9) * 0.35, bh = v * (h / 2 - 6); d.rect(i * 10 + 1, bh > 0 ? h / 2 - bh : h / 2, 6, Math.abs(bh)); }
      ln(m, w * 0.62, 4, w * 0.62, h - 4);
      return { m, d, w, h, label };
    },
    rating(label = 'Player · Rating') {
      const w = 140, h = 130, m = P(), d = P(), cx = 70, cy = 66;
      const hex = (r) => Array.from({ length: 6 }, (_, i) => [cx + Math.cos(i / 6 * Math.PI * 2 - Math.PI / 2) * r, cy + Math.sin(i / 6 * Math.PI * 2 - Math.PI / 2) * r]);
      poly(d, hex(54), true); poly(d, hex(36), true); poly(d, hex(18), true);
      const v = [0.9, 0.6, 0.8, 0.5, 0.75, 0.65]; poly(m, hex(54).map(([x, y], i) => [cx + (x - cx) * v[i], cy + (y - cy) * v[i]]), true);
      return { m, d, w, h, label };
    },
    bracket(label = 'Cup · Bracket') {
      const w = 200, h = 130, m = P(), d = P();
      const box = (x, y) => rr(m, x, y, 50, 18, 4);
      [0, 34, 74, 108].forEach((y) => box(0, y)); [17, 91].forEach((y) => box(74, y)); box(148, 54);
      [[50, 9, 50, 43, 74, 26], [50, 83, 50, 117, 74, 100], [124, 26, 124, 100, 148, 63]].forEach(([x, y1, , y2, x2, ym]) => { ln(d, x, y1, x + 12, y1); ln(d, x, y2, x + 12, y2); ln(d, x + 12, y1, x + 12, y2); ln(d, x + 12, ym, x2, ym); });
      return { m, d, w, h, label };
    },
    standings(label = 'League · Standings') { return B.table(label, 6); },

    // We-Dentify
    teeth(label = 'Work order · Teeth') {
      const w = 210, h = 92, m = P(), d = P();
      for (let i = 0; i < 8; i++) {
        const x = 4 + i * 26, tw = 20;
        m.moveTo(x, 14); m.bezierCurveTo(x, 2, x + tw, 2, x + tw, 14); m.lineTo(x + tw - 3, 38); m.lineTo(x + tw / 2 + 2, 30); m.lineTo(x + tw / 2 - 2, 30); m.lineTo(x + 3, 38); m.closePath();
        const y = 54; d.moveTo(x, y + 24); d.bezierCurveTo(x, y + 36, x + tw, y + 36, x + tw, y + 24); d.lineTo(x + tw - 3, y); d.lineTo(x + 3, y); d.closePath();
      }
      rr(m, 2 + 26 * 3, -2, 48, 44, 6);
      return { m, d, w, h, label };
    },
    labFlow(label = 'Practice → Lab → Patient') { return B.steps(label); },

    // Med Control Evaluation
    stepper(label = 'IME · Request') {
      const w = 210, h = 120, m = P(), d = P();
      for (let i = 0; i < 4; i++) { circ(m, 14 + i * 60, 14, 10); if (i) ln(d, i * 60 - 36, 14, i * 60 + 4, 14); }
      for (let i = 0; i < 2; i++) { lines(d, 0, 42 + i * 36, [50]); rr(m, 0, 48 + i * 36, w, 20, 5); }
      return { m, d, w, h, label };
    },
    lens(label = 'Review · Details') {
      const w = 120, h = 120, m = P(), d = P();
      circ(m, 50, 50, 34); ln(m, 74, 74, 108, 108); circ(d, 50, 50, 24); lines(d, 36, 44, [28, 20], 12);
      return { m, d, w, h, label };
    },

    // Domality
    router(label = 'Device · Router') {
      const w = 160, h = 100, m = P(), d = P();
      rr(m, 0, 50, w, 40, 8); ln(m, 30, 50, 22, 10); ln(m, w - 30, 50, w - 22, 10);
      for (let i = 0; i < 5; i++) circ(d, 22 + i * 14, 70, 3); lines(d, 100, 70, [40]);
      return { m, d, w, h, label };
    },
    shield(label = 'Security · Protected') {
      const w = 110, h = 126, m = P(), d = P();
      m.moveTo(55, 4); m.lineTo(100, 20); m.bezierCurveTo(100, 70, 82, 104, 55, 122); m.bezierCurveTo(28, 104, 10, 70, 10, 20); m.closePath();
      poly(d, [[36, 64], [50, 78], [76, 50]]); d.moveTo(55, 16); d.lineTo(88, 28); d.bezierCurveTo(88, 68, 74, 96, 55, 110);
      return { m, d, w, h, label };
    },
    wifi(label = 'Network · Signal') {
      const w = 130, h = 100, m = P(), d = P();
      [20, 40, 60].forEach((r, i) => { (i === 2 ? m : d).moveTo(65 + Math.cos(-Math.PI * 0.8) * r, 86 + Math.sin(-Math.PI * 0.8) * r); (i === 2 ? m : d).arc(65, 86, r, -Math.PI * 0.8, -Math.PI * 0.2); });
      circ(m, 65, 86, 5);
      return { m, d, w, h, label };
    },
    alert(label = 'Alert · New device') {
      const w = 180, h = 70, m = P(), d = P();
      rr(m, 0, 0, w, h, 10); poly(m, [[26, 16], [42, 46], [10, 46]], true); ln(d, 26, 26, 26, 36); lines(d, 56, 24, [100, 70], 14);
      return { m, d, w, h, label };
    },

    // Diamonds in Glass
    diamond(label = 'Product · Diamond') {
      const w = 130, h = 110, m = P(), d = P();
      poly(m, [[20, 30], [42, 6], [88, 6], [110, 30], [65, 100]], true); ln(m, 20, 30, 110, 30);
      poly(d, [[42, 6], [52, 30], [65, 100]]); poly(d, [[88, 6], [78, 30], [65, 100]]); poly(d, [[52, 30], [65, 6], [78, 30]]);
      return { m, d, w, h, label };
    },
    ringJewel(label = 'Product · Ring') {
      const w = 110, h = 120, m = P(), d = P();
      circ(m, 55, 76, 38); circ(d, 55, 76, 30); poly(m, [[42, 34], [48, 22], [62, 22], [68, 34], [55, 46]], true);
      return { m, d, w, h, label };
    },
    shop(label = 'Shop · Grid') {
      const w = 190, h = 150, m = P(), d = P();
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = c * 64, y = r * 76; rr(m, x, y, 58, 50, 6); lines(d, x + 2, y + 60, [44, 26], 8); }
      return { m, d, w, h, label };
    },
    cart(label = 'Bag → Checkout → Paid') { return B.steps(label); },

    // Temple GCSE
    quiz(label = 'Quiz · Question 3/10') {
      const w = 160, h = 150, m = P(), d = P();
      rr(m, 0, 0, w, h, 12); lines(d, 12, 20, [120, 90], 12);
      for (let i = 0; i < 4; i++) rr(i === 1 ? m : d, 12, 48 + i * 24, w - 24, 18, 9);
      return { m, d, w, h, label };
    },
    badge(label = 'Badge · Streak') {
      const w = 110, h = 110, m = P(), d = P(), cx = 55, cy = 55;
      circ(d, cx, cy, 46); poly(m, Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 14 : 32, a = i / 10 * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }), true);
      return { m, d, w, h, label };
    },
    path(label = 'Levels · Path') {
      const w = 200, h = 110, m = P(), d = P();
      const pts = [[14, 90], [60, 60], [104, 84], [146, 46], [186, 20]];
      poly(d, pts); pts.forEach(([x, y], i) => circ(i < 3 ? m : d, x, y, 10));
      return { m, d, w, h, label };
    },
    leaderboard(label = 'Leaderboard · Week') { return B.table(label, 5); },

    // Porthop
    boat(label = 'Vessel · 12 m') {
      const w = 170, h = 110, m = P(), d = P();
      poly(m, [[10, 70], [160, 70], [140, 96], [26, 96]], true); ln(m, 80, 70, 80, 6); poly(d, [[84, 10], [84, 64], [140, 64]], true); poly(d, [[76, 16], [76, 64], [30, 64]], true);
      d.moveTo(0, 104); for (let x = 0; x <= w; x += 20) d.quadraticCurveTo(x + 5, 98, x + 10, 104), d.quadraticCurveTo(x + 15, 110, x + 20, 104);
      return { m, d, w, h, label };
    },
    marina(label = 'Marina · Berths') {
      const w = 210, h = 130, m = P(), d = P();
      ln(m, 10, 64, w - 10, 64);
      for (let i = 0; i < 7; i++) { const x = 20 + i * 27; ln(d, x, 64, x, 20); ln(d, x, 64, x, 108); }
      rr(m, 20 + 2 * 27 + 4, 24, 19, 36, 8); rr(m, 20 + 4 * 27 + 4, 68, 19, 36, 8);
      return { m, d, w, h, label };
    },
    anchor(label = 'Port · Arrival') {
      const w = 100, h = 120, m = P(), d = P();
      circ(m, 50, 16, 9); ln(m, 50, 25, 50, 104); ln(m, 30, 44, 70, 44); m.moveTo(14, 78); m.quadraticCurveTo(20, 106, 50, 104); m.quadraticCurveTo(80, 106, 86, 78);
      poly(d, [[8, 84], [14, 76], [22, 82]]); poly(d, [[78, 82], [86, 76], [92, 84]]);
      return { m, d, w, h, label };
    },
    booking(label = 'Search → Berth → Pay') { return B.steps(label); },
  };

  const THEMES = {
    work: [['phone'], ['card'], ['browser'], ['spec'], ['chart'], ['flow'], ['hub'], ['form'], ['tokens']],
    'motameet-app': [['motas'], ['match'], ['phone', 'Screen · Discover'], ['chat', 'Chat · Group'], ['profile'], ['inbox'], ['avatarRow', 'Groups · Join'], ['steps', 'Business → Motas → Reach'], ['hub', 'Product map', 7], ['tokens', 'Design system']],
    motameet: [['motas', 'Interests'], ['match', 'Match · New'], ['phone', 'Screen · Profile'], ['chat'], ['profile', 'Profile · Card'], ['pin', 'Map · Nearby'], ['avatarRow', 'Friends'], ['spec', 'Button · Join']],
    sofascore: [['scores'], ['pitch'], ['momentum'], ['rating'], ['bracket'], ['standings'], ['phone', 'Screen · Match'], ['chart', 'Stats · xG'], ['hub', 'Sports · Data', 8], ['tokens', 'Design system']],
    'we-dentify': [['teeth'], ['calendar', 'Schedule · Practice'], ['table', 'Work orders'], ['labFlow'], ['browser', 'Web · Lab dashboard'], ['card', 'Patient · Card'], ['chat', 'Messages · Lab'], ['form', 'Form · New order']],
    'med-control-evaluation': [['stepper'], ['calendar', 'Booking · Exam date'], ['doc', 'Report · Review'], ['lens'], ['browser', 'Web · Cases'], ['table', 'Requests · Status'], ['phone', 'Screen · Dashboard'], ['tokens', 'Identity · Colour']],
    domality: [['router'], ['shield'], ['wifi'], ['alert'], ['hub', 'Network · Devices', 7], ['phone', 'Screen · Home'], ['chart', 'Traffic · 24 h'], ['spec', 'Toggle · Block']],
    'diamonds-in-glass': [['diamond'], ['ringJewel'], ['shop'], ['cart'], ['browser', 'Web · Store'], ['card', 'Product · Card'], ['phone', 'Screen · Product'], ['form', 'Checkout · Details']],
    'temple-gcse': [['quiz'], ['badge'], ['path'], ['ring'], ['leaderboard'], ['phone', 'Screen · Lesson'], ['card', 'Topic · Card'], ['chart', 'Progress · Term']],
    porthop: [['boat'], ['marina'], ['anchor'], ['booking'], ['calendar', 'Dates · Stay'], ['pin', 'Map · Marinas'], ['phone', 'Screen · Booking'], ['card', 'Berth · Card']],

    // logo & identity case studies
    'gt-sport-auto': [['speed', 'Mark · GT motion'], ['grid'], ['lockups'], ['bezier'], ['clearspace'], ['specimen'], ['tokens', 'Colour · Positive / negative'], ['sizes'], ['golden']],
    'motameet-identity': [['motas', 'Logomark · Motas'], ['appicon'], ['grid'], ['lockups'], ['golden'], ['specimen', 'Logotype'], ['tokens', 'Colour · Palette'], ['clearspace'], ['bezier']],
    'frame-lab-identity': [['brackets'], ['grid'], ['lockups'], ['clearspace'], ['specimen', 'Type · Lexend Giga'], ['tokens', 'Colour · Red / ink'], ['sizes'], ['appicon', 'Favicon · 32']],
    'opg-balenovic': [['crown'], ['chequer'], ['hive'], ['labelPeaks'], ['crown', 'Velebit · Peaks'], ['chequer', 'Shield · Šahovnica'], ['labelPeaks', 'Label · Peaks'], ['grid', 'Construction · Grid']],
    'we-dentify-identity': [['tooth'], ['chat', 'Bubble · Talk'], ['grid'], ['appicon'], ['lockups'], ['specimen'], ['tokens', 'Colour · Blue / teal'], ['clearspace']],
    onetech: [['monogram'], ['grid'], ['lockups'], ['golden'], ['specimen'], ['tokens', 'Colour · Red / graphite'], ['clearspace'], ['sizes'], ['bezier']],
    'nolte-identity': [['nmark'], ['grid'], ['lockups'], ['clearspace'], ['specimen', 'Type · Nexa Bold'], ['tokens', 'Colour · Crimson'], ['sizes'], ['honey', 'Pattern · Grid']],
    'mce-identity': [['lens', 'Mark · Lens in the c'], ['golden'], ['grid'], ['lockups'], ['specimen', 'Type · Montserrat'], ['tokens', 'Colour · Blue / pink'], ['clearspace'], ['sizes'], ['bezier']],
    contact: [['mail', 'Mail · New message'], ['chat', 'Chat · Let’s talk'], ['pin', 'Map · Zagreb, HR']],
    about: [['rig'], ['keys'], ['cvline'], ['phone', 'Screen · Product'], ['bezier', 'Vector · Logo'], ['chat', 'Let’s talk'], ['grid', 'Construction · Grid'], ['pin', 'Zagreb · HR'], ['flow', 'Flow · Idea → shipped'], ['tokens', 'Design system']],
    'other-logos': [['grid'], ['golden'], ['bezier'], ['lockups'], ['clearspace'], ['specimen'], ['appicon'], ['sizes'], ['tokens', 'Colour']],
  };

  document.querySelectorAll('.fx-canvas').forEach((cv) => {
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const host = cv.parentElement;
    const set = THEMES[cv.dataset.bp] || THEMES.work;
    // accent from the project palette (CSS --bp: "r,g,b" on the header), Frame Lab red by default
    const HOT = (getComputedStyle(host).getPropertyValue('--bp') || '').trim() || '244,0,48';
    let W = 0, H = 0, dpr = 1, els = [], links = [], raf = 0, visible = true, t = 0, small = false;
    const pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, on: false, k: 0 };
    const ripples = [];
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const hit = (a, b, pad = 0) => a.x - pad < b.x + b.w && b.x - pad < a.x + a.w && a.y - pad < b.y + b.h && b.y - pad < a.y + a.h;

    const resize = () => {
      const r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      small = W < 700;
      seed = 11; els = []; links = [];
      const sc = small ? 0.7 : 1, gapPad = small ? 22 : 34;
      // place parts at random spots, rejecting any spot that touches another part (label included)
      // keep clear of highlighted overlays such as the "under construction" frame
      const hr = host.getBoundingClientRect();
      const ap = cv.dataset.bp === 'contact' ? 28 : 50;   // clearance around overlays (contact is tight)
      const avoid = [...host.querySelectorAll('[data-bp-avoid]')].map((n) => n.getBoundingClientRect()).filter((r) => r.width)
        .map((r) => ({ x: r.left - hr.left - ap, y: r.top - hr.top - ap, w: r.width + 2 * ap, h: r.height + 2 * ap }));
      // desktop: drawings live on the right half; the left and centre only get a few stray grid lines
      const cut = small || cv.dataset.bp === 'contact' ? 0 : W * 0.5;   // contact: free spots around the copy, photo and map
      if (cv.dataset.bp === 'contact') { const hh = document.querySelector('.site-header'); avoid.push({ x: -100, y: -100, w: W + 200, h: (hh ? hh.offsetHeight : 80) + 124 }); }
      cv.style.maskImage = cv.style.webkitMaskImage = '';
      if (cut) avoid.push({ x: -100, y: -100, w: cut + 100, h: H + 200 });
      let fails = 0, k = 0;
      let cap = Math.round((W * H * (cut ? 0.6 : 1)) / (small ? 26000 : 52000));
      if (cv.dataset.bp === 'contact') cap = 0;   // contact: grid only, no drawings
      if (cv.closest('.fx-hero') || (small && cv.closest('.fx-case'))) cap = 0;   // every hero, and case studies on phones: grid only, no drawings
      const tries = cv.dataset.bp === 'contact' ? 3000 : 260;   // contact has only small free pockets
      while (fails < tries && els.length < cap) {
        const [kind, ...args] = set[k % set.length];
        const b = B[kind](...args);
        const lw = b.label.length * 6.2 + 4;
        const bw = Math.max(b.w * sc, lw), bh = b.h * sc + 20;
        const x = 8 + rnd() * Math.max(1, W - bw - 16), y = 22 + rnd() * Math.max(1, H - bh - 26);
        const box = { x, y: y - 20, w: bw, h: bh };
        if (els.some((e) => hit(e.box, box, gapPad)) || avoid.some((o) => hit(o, box))) { fails++; if (fails % 40 === 0) k++; continue; }
        els.push({ ...b, x, y, sc, box, z: 0.3 + rnd() * 0.7, ph: rnd() * 6.28, born: 0.15 + els.length * 0.08, a: 0 });
        k++; fails = 0;
      }
      // connectors to the nearest part on the right, only where the route crosses no other part
      const clear = (seg, a, b) => !els.some((e) => e !== a && e !== b && hit(e.box, seg, 6)) && !avoid.some((o) => hit(o, seg));
      for (const a of els) {
        const ar = a.x + a.w * a.sc, acy = a.y + a.h * a.sc / 2;
        let best = null, bd = small ? 260 : 420;
        for (const b of els) {
          if (b === a || b.x <= ar + 30) continue;
          const d = Math.hypot(b.x - ar, b.y + b.h * b.sc / 2 - acy);
          if (d < bd) { bd = d; best = b; }
        }
        if (!best) continue;
        const b = best, bcy = b.y + b.h * b.sc / 2, mx = Math.round((ar + b.x) / 2);
        const segs = [{ x: ar, y: acy - 1, w: mx - ar, h: 2 }, { x: mx - 1, y: Math.min(acy, bcy), w: 2, h: Math.abs(bcy - acy) }, { x: mx, y: bcy - 1, w: b.x - mx, h: 2 }];
        if (segs.every((s) => clear(s, a, b))) links.push([a, b, mx]);
      }
      cv.dataset.parts = els.length;
      cv._boxes = els.map((e) => e.box);
      draw();
    };

    const mono = '9px ui-monospace, SFMono-Regular, Menlo, monospace';
    const fade = (x) => (small ? 0.6 : 0.5 + 0.5 * Math.min(1, Math.max(0, (x / W - 0.35) / 0.3)));

    // plain blueprint grid (dark story bands outside the hero)
    const drawGrid = () => {
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(244,244,241,0.025)';
      ctx.beginPath();
      const gc = small ? 0 : W * 0.5;                 // full grid right of this; scattered lines left of it
      const hsh = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
      for (let x = 0.5, i = 0; x < W; x += 24, i++) {
        if (x >= gc) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        else if (hsh(i) < 0.16) { const y0 = hsh(i + 50) * H * 0.6; ctx.moveTo(x, y0); ctx.lineTo(x, y0 + H * (0.25 + hsh(i + 90) * 0.5)); }
      }
      for (let y = 0.5, i = 0; y < H; y += 24, i++) {
        if (!gc) { ctx.moveTo(0, y); ctx.lineTo(W, y); continue; }
        const x0 = hsh(i + 300) < 0.18 ? gc * hsh(i + 400) * 0.8 : gc;
        ctx.moveTo(x0, y); ctx.lineTo(W, y);
      }
      ctx.stroke();
    };

    // ---------- Hero: measuring stage ----------
    // A technical backdrop for the dotted 3D objects: a faint dot lattice with "+" marks and measuring
    // rulers on the right and bottom edges. Dots near the pointer (or a tap) turn the project accent,
    // and a click's ring sweeps through them.
    const topo = !!cv.closest('.fx-hero');
    // ---------- Project marks for the hero lattice ----------
    // Each project gets a tiny drawing of something it is about, about 16 px across, drawn in thin line.
    const ACC2 = (getComputedStyle(host).getPropertyValue('--bp2') || '').trim() || HOT;
    // hovered marks take the colour of the glow under them: the top-right colour fading into the
    // bottom-left one (swapped where the header swaps its glows), lifted a little so dark colours still read
    const rgbOf = (v) => v.split(',').map(Number);
    const swapped = host.classList.contains('fx-case--swap');
    const cTR = rgbOf(swapped ? ACC2 : HOT), cBL = rgbOf(swapped ? HOT : ACC2);
    const under = (x, y) => {
      const a = Math.hypot((W - x) / W, y / H), b = Math.hypot(x / W, (H - y) / H), k = a / (a + b || 1);
      return cTR.map((v, i) => Math.round((v + (cBL[i] - v) * k) * 0.78 + 255 * 0.22)).join(',');
    };
    const hs1 = (v) => { const r = Math.sin(v * 127.1 + 311.7) * 43758.5453; return r - Math.floor(r); };
    const S = (c, f) => { c.beginPath(); f(); c.stroke(); };
    let pSeed = 0; for (const ch of (cv.dataset.bp || location.pathname)) pSeed = (pSeed * 31 + ch.charCodeAt(0)) % 9973;
    const DOT = (c, x, y) => { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); };
    const DASH = (c, x, y) => S(c, () => { c.moveTo(x - 4, y); c.lineTo(x + 4, y); });
    const PLUS = (c, x, y) => S(c, () => { c.moveTo(x - 3.5, y); c.lineTo(x + 3.5, y); c.moveTo(x, y - 3.5); c.lineTo(x, y + 3.5); });
    const RING = (c, x, y) => S(c, () => c.arc(x, y, 3, 0, 7));
    const MOTIF = {
      plus: { draw: (c, x, y) => S(c, () => { c.moveTo(x - 3.5, y); c.lineTo(x + 3.5, y); c.moveTo(x, y - 3.5); c.lineTo(x, y + 3.5); }) },
      // MotaMeet: mota rings, an icon dot inside some, like interests on the picker
      mota: { draw: (c, x, y, n) => { S(c, () => c.arc(x, y, 6, 0, 7)); if (n > .5) { c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); } } },
      // Moti: keyframes on Rive timeline tracks, with a playhead running across
      moti: {
        rows: true,
        under: (c, W, H, t, side) => {
          for (let y = 96; y < H; y += 96) { c.fillStyle = `rgba(244,244,241,${.035})`; c.fillRect(0, y - .5, W, 1); }
          const px = ((t * 46) % (W + 200)) - 100;
          c.fillStyle = `rgba(${HOT},.22)`; c.fillRect(px, 0, 1, H);
          c.beginPath(); c.moveTo(px - 5, 0); c.lineTo(px + 6, 0); c.lineTo(px + .5, 8); c.closePath(); c.fill();
        },
        draw: (c, x, y, n) => { c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 5, y); c.lineTo(x, y + 5); c.lineTo(x - 5, y); c.closePath(); n > .45 ? c.fill() : c.stroke(); },
      },
      // Sofascore: attack momentum bars, up for home and down for away
      sofascore: { draw: (c, x, y, n, t) => { for (let k = -2; k <= 2; k++) { const v = hs1(n * 50 + k) * (.6 + .4 * Math.sin(t * .8 + n * 9 + k)); const h = 2 + v * 8, up = hs1(n * 80 + k) > .4; c.fillRect(x + k * 3 - 1, up ? y - h : y, 2, h); } } },
      // GT Sport Auto: slanted speed strokes
      gt: { draw: (c, x, y) => S(c, () => { for (let k = 0; k < 3; k++) { c.moveTo(x - 8 + k * 4, y + 5); c.lineTo(x - 2 + k * 4, y - 5); } }) },
      // OPG Balenović: honeycomb cells
      hive: { draw: (c, x, y, n) => { S(c, () => { for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; c[k ? 'lineTo' : 'moveTo'](x + 7 * Math.cos(a), y + 7 * Math.sin(a)); } c.closePath(); }); } },
      // We-Dentify: chat bubbles
      bubble: { draw: (c, x, y, n) => S(c, () => { c.roundRect ? c.roundRect(x - 7, y - 5, 14, 9, 4) : c.rect(x - 7, y - 5, 14, 9); const s = n > .5 ? 1 : -1; c.moveTo(x + s * 2, y + 4); c.lineTo(x + s * 4, y + 8); c.lineTo(x + s * 5, y + 4); }) },
      // LitPix: lightbox slides, photo frames with a lit centre
      slides: { draw: (c, x, y, n) => { S(c, () => c.rect(x - 7, y - 5, 14, 10)); if (n > .55) c.fillRect(x - 4, y - 2, 8, 4); } },
      // Porthop: waves
      wave: { draw: (c, x, y, n, t) => S(c, () => { for (let k = 0; k <= 16; k++) { const xx = x - 8 + k, yy = y + 2.5 * Math.sin(k * .8 + t * 1.4 + n * 6); k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } }) },
      // Domality: roofs, the home outline
      home: { draw: (c, x, y) => S(c, () => { c.moveTo(x - 7, y - 1); c.lineTo(x, y - 7); c.lineTo(x + 7, y - 1); c.moveTo(x - 5, y - 2.5); c.lineTo(x - 5, y + 6); c.lineTo(x + 5, y + 6); c.lineTo(x + 5, y - 2.5); }) },
      // Diamonds in Glass: faceted stones
      gem: { draw: (c, x, y) => S(c, () => { c.moveTo(x - 7, y - 2); c.lineTo(x - 4, y - 6); c.lineTo(x + 4, y - 6); c.lineTo(x + 7, y - 2); c.lineTo(x, y + 7); c.closePath(); c.moveTo(x - 7, y - 2); c.lineTo(x + 7, y - 2); c.moveTo(x - 2, y - 6); c.lineTo(x, y + 7); c.lineTo(x + 2, y - 6); }) },
      // Med Control Evaluation: a pulse line
      pulse: { wide: true, draw: (c, x, y) => S(c, () => { c.moveTo(x - 12, y); c.lineTo(x - 4, y); c.lineTo(x - 2, y - 6); c.lineTo(x + 1, y + 6); c.lineTo(x + 3, y - 2); c.lineTo(x + 5, y); c.lineTo(x + 12, y); }) },
      // MCE logo: the lens in the c
      lens: { draw: (c, x, y) => { S(c, () => c.arc(x, y, 6.5, .6, Math.PI * 2 - .6)); S(c, () => c.arc(x, y, 2.6, 0, 7)); } },
      // Nolte: the N on its grid
      nmark: { draw: (c, x, y) => S(c, () => { c.moveTo(x - 5, y + 6); c.lineTo(x - 5, y - 6); c.lineTo(x + 5, y + 6); c.lineTo(x + 5, y - 6); }) },
      // OneTech: circuit traces ending in a pad
      trace: { draw: (c, x, y, n) => { const s = n > .5 ? 1 : -1; S(c, () => { c.moveTo(x - 8, y + 5 * s); c.lineTo(x - 2, y + 5 * s); c.lineTo(x + 4, y - 1 * s); c.lineTo(x + 4, y - 4 * s); }); S(c, () => c.arc(x + 4, y - 6 * s, 2, 0, 7)); } },
      // Temple GCSE: exam ticks
      tick: { draw: (c, x, y) => S(c, () => { c.moveTo(x - 6, y); c.lineTo(x - 2, y + 4); c.lineTo(x + 6, y - 5); }) },
      // Other logos and Frame Lab identity: vector anchor points with their handles
      anchor: { draw: (c, x, y, n) => { const a = n * 3; S(c, () => { c.moveTo(x - 9 * Math.cos(a), y - 9 * Math.sin(a)); c.lineTo(x + 9 * Math.cos(a), y + 9 * Math.sin(a)); }); c.fillRect(x - 2, y - 2, 4, 4); S(c, () => { c.arc(x - 9 * Math.cos(a), y - 9 * Math.sin(a), 1.6, 0, 7); }); S(c, () => { c.arc(x + 9 * Math.cos(a), y + 9 * Math.sin(a), 1.6, 0, 7); }); } },
      // Design system: token swatches in a row
      swatch: { draw: (c, x, y, n) => { for (let k = -1; k <= 1; k++) { const on = hs1(n * 30 + k) > .55; S(c, () => (c.roundRect ? c.roundRect(x + k * 6 - 2.5, y - 2.5, 5, 5, 1) : c.rect(x + k * 6 - 2.5, y - 2.5, 5, 5))); if (on) c.fillRect(x + k * 6 - 2.5, y - 2.5, 5, 5); } } },
      // Frame Lab identity: the logomark's L strokes, turned in quarter steps, sitting between the grid dots
      ell: { draw: (c, x, y, n) => { const q = Math.floor(n * 4) * Math.PI / 2, cs = Math.cos(q), sn = Math.sin(q), R = (a, b) => [x + a * cs - b * sn, y + a * sn + b * cs];
        const p0 = R(6, -5), p1 = R(-5, -5), p2 = R(-5, 7); S(c, () => { c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); }); } },
      // Interceptor vs Pedestrian: little delta-wing ships
      ship: { draw: (c, x, y) => S(c, () => { c.moveTo(x - 7, y + 5); c.lineTo(x, y - 7); c.lineTo(x + 7, y + 5); c.lineTo(x, y + 2); c.closePath(); }) },
      // Možda dogodine: music notes
      note: { draw: (c, x, y) => { S(c, () => { c.moveTo(x + 2, y + 4); c.lineTo(x + 2, y - 7); c.lineTo(x + 7, y - 5); }); c.beginPath(); c.ellipse(x - 0.5, y + 4.5, 2.8, 2.1, -0.4, 0, 7); c.fill(); } },
      // Shots animated: play buttons
      play: { draw: (c, x, y, n) => { S(c, () => { c.moveTo(x - 1.9, y - 4); c.lineTo(x + 4.1, y); c.lineTo(x - 1.9, y + 4); c.closePath(); }); if (n > .6) S(c, () => c.arc(x, y, 8.5, 0, 7)); } },
      // Design to code: a tag
      code: { draw: (c, x, y) => S(c, () => { c.moveTo(x - 4, y - 5); c.lineTo(x - 9, y); c.lineTo(x - 4, y + 5); c.moveTo(x + 4, y - 5); c.lineTo(x + 9, y); c.lineTo(x + 4, y + 5); c.moveTo(x + 2, y - 6); c.lineTo(x - 2, y + 6); }) },
    };
    const companions = {
      mota: [DOT, RING], moti: [], sofascore: [DOT, DASH], gt: [DASH], hive: [DOT], bubble: [DOT, RING], slides: [DOT, DASH],
      wave: [DOT, DASH], home: [DOT, PLUS], gem: [DOT, PLUS], pulse: [PLUS, DOT], lens: [DOT, RING], nmark: [PLUS, DASH],
      trace: [DOT, DASH], tick: [PLUS, DOT], anchor: [PLUS, DOT], swatch: [RING, DOT], code: [DASH, DOT], plus: [DOT], ship: [DOT, DASH], note: [DOT, PLUS], play: [RING, DOT], ell: [DOT],
    };
    for (const k in companions) if (MOTIF[k]) MOTIF[k].alt = companions[k];
    MOTIF.ship.spin = true; MOTIF.gem.spin = false; MOTIF.hive.spin = true; MOTIF.trace.spin = true;
    Object.assign(MOTIF, {
      'design-system': MOTIF.swatch, 'design-to-code': MOTIF.code,
      motameet: MOTIF.mota, 'motameet-app': MOTIF.mota, 'motameet-identity': MOTIF.mota,
      'gt-sport-auto': MOTIF.gt, 'opg-balenovic': MOTIF.hive, 'we-dentify': MOTIF.bubble, 'we-dentify-identity': MOTIF.bubble,
      litpix: MOTIF.slides, porthop: MOTIF.wave, domality: MOTIF.home, 'diamonds-in-glass': MOTIF.gem,
      'med-control-evaluation': MOTIF.pulse, 'mce-identity': MOTIF.lens, 'nolte-identity': MOTIF.nmark, onetech: MOTIF.trace,
      'temple-gcse': MOTIF.tick, 'interceptor-vs-pedestrian': MOTIF.ship, 'mozda-dogodine': MOTIF.note, 'shots-animated': MOTIF.play, 'other-logos': MOTIF.anchor, 'frame-lab-identity': MOTIF.ell,
    });

    // text boxes in the hero (back link, title, label, lead), re-measured twice a second; the
    // pattern drops to a third of its strength behind them, with a soft 24 px edge
    let txt = [], txtT = -9;
    const measureTxt = () => {
      const o = cv.getBoundingClientRect();
      txt = [...host.querySelectorAll('.case-hero > :not(.case-meta)')].map((el) => {
        const r = el.getBoundingClientRect();
        return [r.left - o.left - 16, r.top - o.top - 12, r.right - o.left + 16, r.bottom - o.top + 12];
      });
    };
    const veil = (x, y) => {
      let d = 99;
      for (const b of txt) d = Math.min(d, Math.max(b[0] - x, x - b[2], b[1] - y, y - b[3]));
      return d <= 0 ? 0.32 : d >= 24 ? 1 : 0.32 + 0.68 * (d / 24);
    };
    const drawTopo = () => {
      if (t - txtT > 0.5) { measureTxt(); txtT = t; }
      const hot = (x, y) => {
        let a = 0;
        if (pointer.k > 0.02) a = Math.max(0, 1 - Math.hypot(x - pointer.sx, y - pointer.sy) / (small ? 150 : 220)) * pointer.k;
        for (const rp of ripples) {
          const age = t - rp.t0, band = 1 - Math.min(1, Math.abs(Math.hypot(x - rp.x, y - rp.y) - age * 420) / 70);
          if (band > 0) a = Math.max(a, band * (1 - age / 2.4));
        }
        return a;
      };
      const side = (x) => (small ? 0.75 : 0.35 + 0.65 * Math.min(1, Math.max(0, (x / W - 0.2) / 0.4)));
      // lattice: dots every 24 px; about four in ten of the 48 px crossings carry one of the project's
      // marks (its main mark most often, sometimes a smaller companion), nudged off the grid, sized and
      // ordered at random per page, with a slow wave of light running across them
      const g = 24, mk = MOTIF[cv.dataset.bp] || MOTIF.plus, alts = mk.alt || [];
      ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (mk.under) mk.under(ctx, W, H, t, side);
      for (let y = g, j = 1; y < H; y += g, j++) {
        const fy = Math.min(1, (H - y) / (H * 0.25)) * Math.min(1, y / (H * 0.2));
        for (let x = g, i = 1; x < W; x += g, i++) {
          const v = veil(x, y), base = 0.1 * side(x) * fy * v, h = hot(x, y) * v;
          if (base + h < 0.01) continue;
          const r = (k) => hs1(i * 7.13 + j * 3.71 + k * 1.618 + pSeed);
          const slot = mk.rows ? j % 4 === 0 && i % 2 === 0 && r(0) < 0.5 : i % 2 === 0 && j % 2 === 0 && r(0) < 0.42;
          if (!slot) {
            ctx.fillStyle = h > 0.04 ? `rgba(${under(x, y)},${Math.min(0.8, base + h * 0.7)})` : `rgba(244,244,241,${base * 0.5})`;
            ctx.fillRect(x - 0.5, y - 0.5, 1.2, 1.2);
            continue;
          }
          const n = r(1), wave = 0.75 + 0.25 * Math.sin(t * 0.7 - (x + y) * 0.006);
          const draw = alts.length && r(2) > 0.66 ? alts[Math.floor(r(3) * alts.length)] : mk.draw;
          const al = Math.min(0.75, base * 1.15 * wave + h * 0.8);
          const tint = r(4) < 0.14;
          const col = h > 0.04 ? under(x, y) : tint ? ACC2 : '244,244,241';
          ctx.strokeStyle = ctx.fillStyle = `rgba(${col},${tint && h <= 0.04 ? Math.min(0.6, al * 1.6) : al})`;
          const z = (small ? 1.2 : 1.45) * (0.72 + r(5) * 0.56);
          const jx = mk.rows ? 0 : (r(6) - 0.5) * 16, jy = mk.rows ? 0 : (r(7) - 0.5) * 16;
          ctx.save(); ctx.translate(x + jx, y + jy); ctx.scale(z, z); if (mk.spin) ctx.rotate(r(8) * Math.PI * 2);
          ctx.lineWidth = 1.1 / z;
          draw(ctx, 0, 0, n, t);
          ctx.restore();
        }
      }
      // rulers: right and bottom edges, a tick every 8 px, longer every 40, a mono label every 160
      if (!small) {
        ctx.fillStyle = 'rgba(244,244,241,0.16)'; ctx.font = mono; ctx.textAlign = 'right';
        for (let y = 0, n = 0; y < H; y += 8, n++) {
          const L = n % 20 === 0 ? 12 : n % 5 === 0 ? 7 : 3;
          ctx.fillRect(W - 1 - L, y, L, 1);
          if (n % 20 === 0 && y > 100 && y < H - 40) ctx.fillText(String(y).padStart(4, '0'), W - 18, y + 3);
        }
        ctx.textAlign = 'left';
        for (let x = 0, n = 0; x < W; x += 8, n++) {
          const L = n % 20 === 0 ? 12 : n % 5 === 0 ? 7 : 3;
          ctx.fillRect(x, H - 1 - L, 1, L);
          if (n % 20 === 0 && x > 40 && x < W - 80) ctx.fillText(String(x).padStart(4, '0'), x + 4, H - 6);
        }
      }
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      pointer.k += ((pointer.on ? 1 : 0) - pointer.k) * 0.08;
      pointer.sx += (pointer.x - pointer.sx) * 0.15; pointer.sy += (pointer.y - pointer.sy) * 0.15;
      for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t0 > 2.4) ripples.splice(i, 1);
      const R = small ? 150 : 230;
      const px = (pointer.sx - W / 2) * pointer.k, py = (pointer.sy - H / 2) * pointer.k;

      if (topo) drawTopo(); else drawGrid();

      for (const e of els) {
        // parallax stays well inside the gap between parts, so they never touch
        e.ox = -px * 0.012 * e.z; e.oy = -py * 0.012 * e.z;
        const cx = e.x + e.ox + e.w * e.sc / 2, cy = e.y + e.oy + e.h * e.sc / 2;
        let act = 0;
        if (pointer.k > 0.01) {
          const dx = Math.max(0, Math.abs(pointer.sx - cx) - e.w * e.sc / 2), dy = Math.max(0, Math.abs(pointer.sy - cy) - e.h * e.sc / 2);
          act = Math.max(0, 1 - Math.hypot(dx, dy) / R) * pointer.k;
        }
        for (const rp of ripples) {
          const age = t - rp.t0, d = Math.hypot(cx - rp.x, cy - rp.y);
          const band = 1 - Math.min(1, Math.abs(d - age * 420) / 120);
          if (band > 0) act = Math.max(act, band * (1 - age / 2.4));
        }
        e.a += (act - e.a) * 0.12;
      }

      ctx.lineDashOffset = -t * 14;
      for (const [a, b, mx0] of links) {
        const appear = Math.min(1, Math.max(0, (t - Math.max(a.born, b.born) - 0.6) / 1));
        if (appear <= 0) continue;
        const hot = Math.max(a.a, b.a);
        const al = (0.08 + hot * 0.35) * fade((a.x + b.x) / 2) * appear;
        ctx.strokeStyle = hot > 0.3 ? `rgba(${HOT},${al + 0.1})` : `rgba(244,244,241,${al})`;
        const x1 = a.x + a.ox + a.w * a.sc, y1 = a.y + a.oy + a.h * a.sc / 2, x2 = b.x + b.ox, y2 = b.y + b.oy + b.h * b.sc / 2, mx = mx0 + (a.ox + b.ox) / 2;
        ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.moveTo(x1 + 4, y1); ctx.lineTo(mx, y1); ctx.lineTo(mx, y2); ctx.lineTo(x2 - 4, y2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(x2 - 8, y2 - 3); ctx.lineTo(x2 - 4, y2); ctx.lineTo(x2 - 8, y2 + 3); ctx.stroke();
        ctx.beginPath(); circ(ctx, x1 + 4, y1, 1.5); ctx.stroke();
      }
      ctx.setLineDash([]);

      ctx.font = mono;
      for (const e of els) {
        const appear = Math.min(1, Math.max(0, (t - e.born) / 1.2));
        if (appear <= 0) continue;
        const breathe = 0.85 + 0.15 * Math.sin(t * 0.6 + e.ph);
        const f = fade(e.x) * appear;
        const col = e.a > 0.25 ? HOT : '244,244,241';
        ctx.save();
        ctx.translate(e.x + e.ox, e.y + e.oy);
        ctx.fillStyle = `rgba(${col},${Math.min(0.8, (0.16 + e.a * 0.5) * f)})`;
        arrowText(ctx, e.label.toUpperCase(), 0, -8);
        // selection corners, like a frame picked in Figma, when active
        if (e.a > 0.05) {
          const g = 8, x0 = -6, y0 = -20, x1 = e.w * e.sc + 6, y1 = e.h * e.sc + 6;
          ctx.strokeStyle = `rgba(${HOT},${Math.min(0.9, e.a) * f})`;
          ctx.beginPath();
          ctx.moveTo(x0, y0 + g); ctx.lineTo(x0, y0); ctx.lineTo(x0 + g, y0);
          ctx.moveTo(x1 - g, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + g);
          ctx.moveTo(x1, y1 - g); ctx.lineTo(x1, y1); ctx.lineTo(x1 - g, y1);
          ctx.moveTo(x0 + g, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - g);
          ctx.stroke();
        }
        ctx.scale(e.sc, e.sc);
        ctx.lineWidth = 1 / e.sc;
        ctx.strokeStyle = `rgba(${col},${Math.min(0.9, (0.13 * breathe + e.a * 0.6) * f)})`;
        ctx.stroke(e.m);
        ctx.strokeStyle = `rgba(${col},${Math.min(0.7, (0.065 * breathe + e.a * 0.4) * f)})`;
        ctx.stroke(e.d);
        if (e.txt) for (const [str, x, y, size] of e.txt) {
          ctx.font = `600 ${size}px ui-sans-serif, system-ui, sans-serif`;
          ctx.strokeStyle = `rgba(${col},${Math.min(0.9, (0.16 * breathe + e.a * 0.6) * f)})`;
          ctx.strokeText(str, x, y);
          ctx.font = mono;
        }
        ctx.restore();
      }

      if (pointer.k > 0.02) {
        ctx.strokeStyle = `rgba(${HOT},${0.2 * pointer.k})`;
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(0, pointer.sy + 0.5); ctx.lineTo(W, pointer.sy + 0.5);
        ctx.moveTo(pointer.sx + 0.5, 0); ctx.lineTo(pointer.sx + 0.5, H);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = `rgba(${HOT},${0.6 * pointer.k})`;
        ctx.fillText(`X ${Math.round(pointer.sx)}  Y ${Math.round(pointer.sy)}`, pointer.sx + 8, pointer.sy - 8);
      }
      for (const rp of ripples) {
        const age = t - rp.t0;
        ctx.strokeStyle = `rgba(${HOT},${0.35 * (1 - age / 2.4)})`;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, age * 420, 0, Math.PI * 2); ctx.stroke();
      }
    };

    const frame = () => { t += 1 / 60; draw(); raf = visible ? requestAnimationFrame(frame) : 0; };

    resize();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => resize());
    let rt, lastW = W;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const w = host.getBoundingClientRect().width; if (Math.abs(w - lastW) > 1 || Math.abs(host.getBoundingClientRect().height - H) > 60) { lastW = w; resize(); } }, 150); });
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    host.addEventListener('pointermove', (e) => { [pointer.x, pointer.y] = at(e); if (pointer.sx < -999) { pointer.sx = pointer.x; pointer.sy = pointer.y; } pointer.on = true; });
    host.addEventListener('pointerleave', () => { pointer.on = false; });
    host.addEventListener('pointerdown', (e) => {
      const [x, y] = at(e);
      ripples.push({ x, y, t0: t });
      if (ripples.length > 4) ripples.shift();
      if (e.pointerType !== 'mouse') { pointer.x = x; pointer.y = y; pointer.sx = x; pointer.sy = y; pointer.on = true; clearTimeout(pointer.tm); pointer.tm = setTimeout(() => { pointer.on = false; }, 1400); }
    });

    if (calm) { t = 6; draw(); return; }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(host);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible && !raf) raf = requestAnimationFrame(frame); });
  });
  // ---------- Case study cover rides up over the dark header while the blueprint drifts slower ----------
  const hero = document.querySelector('.fx-case--cover'), cover = hero && hero.nextElementSibling;
  if (hero && cover && cover.classList.contains('case-cover') && !calm) {
    const cv = hero.querySelector('.fx-canvas');
    let ticking = false;
    const update = () => {
      ticking = false;
      const h = hero.offsetHeight, y = Math.min(Math.max(window.scrollY, 0), h);
      cover.style.transform = `translate3d(0, ${(-y / h * 64).toFixed(1)}px, 0)`;
      if (cv) cv.style.transform = `translate3d(0, ${(y * 0.35).toFixed(1)}px, 0)`;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
})();
