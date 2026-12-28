// Hi page capability graphs: crosshair + live coordinates on every graph, plus one hover trick per graph
(() => {
  const AR = { '→': 'M4 12h16M13 5l7 7-7 7', '↑': 'M12 20V4M5 11l7-7 7 7', '↔': 'M3 12h18M7 7l-5 5 5 5M17 7l5 5-5 5' };
  const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  // text with arrows drawn as the site's arrow icon, not glyphs
  const setTxt = (el, t) => { el.innerHTML = esc(t).replace(/[→↑↔]/g, (c) => `<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="${AR[c]}"/></svg>`); };
  const vizzes = document.querySelectorAll('.fx-viz[data-viz]');
  if (!vizzes.length) return;
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); if (parent) parent.appendChild(el); return el; };
  const pad = (n) => String(Math.round(n)).padStart(3, '0');

  // tooltip helper (svg <g class="fx-tip">)
  const tipAt = (tip, x, y, text) => {
    if (!tip) return;
    const t = tip.querySelector('text'), r = tip.querySelector('rect');
    t.textContent = text; t.setAttribute('x', 8);
    const w = t.getComputedTextLength() + 16;
    const tx = Math.max(6, Math.min(394 - w, x - w / 2)), ty = Math.max(30, y - 32);
    r.setAttribute('width', w); tip.setAttribute('transform', `translate(${tx} ${ty})`); tip.classList.add('is-on');
  };

  vizzes.forEach((viz) => {
    const kind = viz.dataset.viz;
    const svg = viz.querySelector('svg');
    const hud = document.createElement('span'); hud.className = 'fx-hud'; viz.appendChild(hud);
    const idle = { roadmap: 'Q1 → Q4', untangle: 'drag ↔', revenue: 'UX ↑ · REV ↑', tokens: '128 → 3', spec: 'v3 · 8 LN', pipeline: '4 STEPS', output: '12 TYPES' }[kind] || '';
    setTxt(hud, idle);
    let xh = null, xv, xhz, xc;
    if (svg && kind !== 'untangle') {
      xh = mk('g', { class: 'fx-xh' }, svg);
      xv = mk('line', { y1: 0, y2: 300 }, xh); xhz = mk('line', { x1: 0, x2: 400 }, xh); xc = mk('circle', { r: 5 }, xh);
    }
    const tip = svg && svg.querySelector('.fx-tip');
    const toVB = (e) => { const r = (svg || viz).getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 400, y: (e.clientY - r.top) / r.height * 300, r }; };

    // per-graph state
    const nodes = kind === 'roadmap' ? [...viz.querySelectorAll('.fx-node')] : [];
    const cols = kind === 'revenue' ? [...viz.querySelectorAll('.fx-col')] : [];
    const colhi = viz.querySelector('.fx-colhi');
    const ut = kind === 'untangle' ? { l: viz.querySelector('.fx-ut-l'), r: viz.querySelector('.fx-ut-r'), cut: viz.querySelector('.fx-ut-cut'), x: viz.querySelector('.fx-ut-x'), ent: viz.querySelector('.fx-ut-ent') } : null;
    const lines = kind === 'spec' ? [...viz.querySelectorAll('.fx-code > span')] : [];
    const specNotes = ['comment · ignored at build', 'component · MotaMatch.tsx · iOS + Android', 'motas → shared interests · pink → green', 'shared → count chip · max 99', 'matchedBy → "Matched by" label on profile', 'mota.green → #0CC19E · on dark #2B1F46', 'self-closing · no children', 'states covered · 3 / 3 · QA passed'];
    let note = null;
    if (kind === 'spec') { note = document.createElement('span'); note.className = 'fx-spec-note'; note.textContent = '// hover a line to resolve tokens'; viz.appendChild(note); }
    const pnodes = kind === 'pipeline' ? [...viz.querySelectorAll('.fx-pnode')] : [];
    const pring = viz.querySelector('.fx-pring');
    const t1 = viz.querySelector('.fx-term1'), t2 = viz.querySelector('.fx-term2');
    const t1d = t1 && t1.textContent, t2d = t2 && t2.textContent;
    let cur = null;
    if (t1) { cur = mk('rect', { class: 'fx-pcur', width: 6, height: 11, fill: '#F40030', y: 205 }, svg); }
    const placeCur = () => { if (cur && t1) cur.setAttribute('x', 56 + t1.getComputedTextLength() + 4); };
    placeCur();
    const cells = kind === 'output' ? [...viz.querySelectorAll('.fx-out li')] : [];

    const setCut = (x) => {
      x = Math.max(24, Math.min(370, x));
      ut.l.setAttribute('width', x); ut.r.setAttribute('x', x); ut.r.setAttribute('width', 400 - x);
      ut.cut.setAttribute('transform', `translate(${x - 250} 0)`);
      ut.x.textContent = 'x ' + Math.round(x);
      ut.ent.textContent = 'ENTROPY ' + (0.06 + (x - 24) / 346 * 0.76).toFixed(2);
    };

    const move = (e) => {
      const p = toVB(e);
      viz.classList.add('is-hover');
      hud.textContent = `X ${pad(p.x)} · Y ${pad(p.y)}`;
      if (xh) { xv.setAttribute('x1', p.x); xv.setAttribute('x2', p.x); xhz.setAttribute('y1', p.y); xhz.setAttribute('y2', p.y); xc.setAttribute('cx', p.x); xc.setAttribute('cy', p.y); }

      if (kind === 'roadmap') {
        let best = null, bd = 1e9;
        nodes.forEach((n) => { const d = Math.hypot(n.dataset.x - p.x, n.dataset.y - p.y); if (d < bd) { bd = d; best = n; } });
        nodes.forEach((n) => n.classList.toggle('is-hot', n === best && bd < 60));
        if (best && bd < 60) tipAt(tip, +best.dataset.x, +best.dataset.y, best.dataset.tip); else tip.classList.remove('is-on');
      } else if (kind === 'untangle') {
        setCut(p.x);
      } else if (kind === 'revenue') {
        let best = null, bd = 1e9;
        cols.forEach((c) => { const d = Math.abs(c.dataset.x - p.x); if (d < bd) { bd = d; best = c; } });
        cols.forEach((c) => c.classList.toggle('is-hot', c === best));
        colhi.setAttribute('x', best.dataset.x - 22);
        tipAt(tip, +best.dataset.x, 92, best.dataset.tip);
      } else if (kind === 'spec') {
        const pre = viz.querySelector('.fx-code'), r = pre.getBoundingClientRect();
        const lh = r.height ? parseFloat(getComputedStyle(pre).lineHeight) : 0;
        const i = lh ? Math.floor((e.clientY - r.top) / lh) : -1;
        lines.forEach((l, k) => l.classList.toggle('is-hot', k === i));
        setTxt(note, i >= 0 && i < lines.length ? `L${String(i + 1).padStart(2, '0')} → ${specNotes[i]}` : '// hover a line to resolve tokens');
        setTxt(hud, i >= 0 && i < lines.length ? `LN ${i + 1} · COL ${Math.max(1, Math.round((e.clientX - r.left) / r.width * 44))}` : idle);
      } else if (kind === 'pipeline') {
        let best = null, bd = 1e9;
        pnodes.forEach((n) => { const d = Math.abs(n.dataset.x - p.x); if (d < bd) { bd = d; best = n; } });
        pring.setAttribute('x', best.dataset.x - 30);
        t1.textContent = best.dataset.a.replace('&gt;', '>'); t2.textContent = best.dataset.b; t2.style.opacity = 1; placeCur();
      } else if (kind === 'output') {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const li = el && el.closest('.fx-out li');
        const cs = getComputedStyle(viz.querySelector('.fx-out')).gridTemplateColumns.split(' ').length;
        const i = cells.indexOf(li);
        cells.forEach((c, k) => {
          c.classList.toggle('is-hot-h', k === i);
          c.classList.toggle('is-row', i >= 0 && k !== i && Math.floor(k / cs) === Math.floor(i / cs));
          c.classList.toggle('is-colm', i >= 0 && k !== i && k % cs === i % cs);
        });
        if (i >= 0) hud.textContent = `[R${Math.floor(i / cs) + 1}:C${i % cs + 1}] ${li.textContent.trim().toUpperCase()}`;
      }
    };
    const leave = () => {
      viz.classList.remove('is-hover'); setTxt(hud, idle);
      if (tip) tip.classList.remove('is-on');
      nodes.forEach((n) => n.classList.remove('is-hot')); cols.forEach((c) => c.classList.remove('is-hot'));
      if (ut) setCut(250);
      lines.forEach((l) => l.classList.remove('is-hot')); if (note) note.textContent = '// hover a line to resolve tokens';
      if (t1) { t1.textContent = t1d; t2.textContent = t2d; t2.style.opacity = ''; placeCur(); }
      cells.forEach((c) => c.classList.remove('is-hot-h', 'is-row', 'is-colm'));
    };
    let touchT;
    viz.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen' || e.buttons) move(e); });
    viz.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { clearTimeout(touchT); move(e); } });
    viz.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { clearTimeout(touchT); touchT = setTimeout(leave, 2600); } });
    viz.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave(); });
  });
})();
