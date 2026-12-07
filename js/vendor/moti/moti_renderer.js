// Minimal Rive renderer for Moti_v002.riv (subset: nodes, shapes, points paths,
// ellipses, solid fills, clipping, draw rules, linear animations with mixing).
(function () {
  const KEYMAP = {13: 'x', 14: 'y', 15: 'rotation', 16: 'scaleX', 17: 'scaleY', 18: 'opacity', 24: 'x', 25: 'y', 37: 'colorValue', 121: 'drawTargetId'};
  const DEF = {x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, opacity: 1, originX: 0.5, originY: 0.5,
    inRotation: 0, inDistance: 0, outRotation: 0, outDistance: 0, fillRule: 0, isVisible: 1, placementValue: 0,
    x1: 0.42, y1: 0, x2: 0.58, y2: 1};

  function bezierSolver(x1, x2) {
    // returns t for given x along cubic bezier (0,x1,x2,1)
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const fx = t => ((ax * t + bx) * t + cx) * t;
    const dfx = t => (3 * ax * t + 2 * bx) * t + cx;
    return function (x) {
      let t = x;
      for (let i = 0; i < 8; i++) { const e = fx(t) - x; const d = dfx(t); if (Math.abs(e) < 1e-6) return t; if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 40; i++) { const v = fx(t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return t;
    };
  }
  function cubicY(y1, y2, t) { const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by; return ((ay * t + by) * t + cy) * t; }

  class Moti {
    constructor(data) {
      this.comps = data.comps.map((o, id) => Object.assign({id, children: []}, o));
      this.setup = this.comps.map(c => Object.assign({}, c));
      for (const c of this.comps) if (c.parentId !== undefined && c.id !== 0) { c.parent = this.comps[c.parentId]; c.parent.children.push(c); }
      this.anims = {};
      for (const a of data.anims) this.anims[a.name] = a;
      // interpolators
      for (const c of this.comps) if (c._t === 'CubicEaseInterpolator' || c._t === 'CubicValueInterpolator') {
        c.solve = bezierSolver(c.x1 ?? DEF.x1, c.x2 ?? DEF.x2);
      }
      this.drawables = this.comps.filter(c => c._t === 'Shape');
      this.clips = this.comps.filter(c => c._t === 'ClippingShape');
      this.drawTargets = this.comps.filter(c => c._t === 'DrawTarget');
      // flattened draw rules
      for (const d of this.drawables) {
        for (let p = d; p; p = p.parent) { const r = p.children.find(ch => ch._t === 'DrawRules'); if (r) { d.rules = r; break; } }
      }
      // clipping per drawable
      for (const cs of this.clips) {
        const holder = this.comps[cs.parentId];
        cs.shapes = [];
        const walk = n => { if (n._t === 'Shape') cs.shapes.push(n); n.children.forEach(walk); };
        walk(this.comps[cs.sourceId]);
        cs.holder = holder;
      }
      for (const d of this.drawables) {
        d.clips = [];
        for (let p = d; p; p = p.parent) for (const cs of this.clips) if (cs.holder === p) d.clips.push(cs);
      }
    }
    get(c, k) { return c[k] !== undefined ? c[k] : DEF[k]; }
    reset() {
      for (let i = 0; i < this.comps.length; i++) {
        const c = this.comps[i], s = this.setup[i];
        for (const k of ['x', 'y', 'rotation', 'scaleX', 'scaleY', 'opacity', 'colorValue', 'drawTargetId']) {
          if (s[k] === undefined) delete c[k]; else c[k] = s[k];
        }
      }
    }
    interp(kf, next, frame, mixFrom) {
      // returns value at frame between kf and next
      const span = next.f - kf.f;
      let f = span > 0 ? (frame - kf.f) / span : 1;
      if (kf.it === 0) return kf.v;
      if (kf.type === 'KeyFrameColor') {
        if (kf.it === 2 && kf.ip != null) { const ip = this.comps[kf.ip]; f = cubicY(this.get(ip, 'y1'), this.get(ip, 'y2'), ip.solve(f)); }
        return lerpColor(kf.v, next.v, f);
      }
      if (kf.it === 2 && kf.ip != null) {
        const ip = this.comps[kf.ip];
        if (ip._t === 'CubicValueInterpolator') {
          const t = ip.solve(f); const y1 = kf.v, y2 = this.get(ip, 'y1'), y3 = this.get(ip, 'y2'), y4 = next.v;
          const A = y4 + 3 * (y2 - y3) - y1, B = 3 * (y3 - y2 * 2 + y1), C = 3 * (y2 - y1);
          return ((A * t + B) * t + C) * t + y1;
        }
        f = cubicY(this.get(ip, 'y1'), this.get(ip, 'y2'), ip.solve(f));
      }
      return kf.v + (next.v - kf.v) * f;
    }
    apply(name, seconds, mix) {
      const a = this.anims[name]; if (!a) throw new Error('no anim ' + name);
      const dur = a.duration / a.fps;
      let t = seconds;
      if (a.loop === 1) t = ((t % dur) + dur) % dur; else t = Math.min(Math.max(t, 0), dur);
      const frame = t * a.fps;
      for (const ko of a.objects) {
        const c = this.comps[ko.id];
        for (const kp of ko.props) {
          const key = KEYMAP[kp.key]; if (!key) continue;
          const fr = kp.frames; let v;
          if (frame <= fr[0].f) v = fr[0].v;
          else if (frame >= fr[fr.length - 1].f) v = fr[fr.length - 1].v;
          else { let i = 0; while (fr[i + 1].f <= frame) i++; v = this.interp(fr[i], fr[i + 1], frame); }
          if (fr[0].type === 'KeyFrameId' || key === 'opacity') { if (key === 'opacity') { if (mix >= 0.5) c[key] = v; continue; } if (mix >= 0.5 || c[key] === undefined) c[key] = v; continue; }
          if (fr[0].type === 'KeyFrameColor') { c[key] = mix >= 1 ? v : lerpColor(c[key] ?? 0, v, mix); continue; }
          const cur = this.get(c, key);
          // Frame Lab: a mirror flip (scale changing sign, like the hair on Point Left) snaps at mix 0.5 the way it
          // does in Turn Left, instead of squeezing through zero while a pose blends in or out
          if ((key === 'scaleX' || key === 'scaleY') && mix < 1 && cur * v < 0) {
            c[key] = (mix >= 0.5 ? Math.sign(v) : Math.sign(cur)) * (Math.abs(cur) + (Math.abs(v) - Math.abs(cur)) * mix);
            continue;
          }
          c[key] = mix === 1 ? v : cur + (v - cur) * mix;
        }
      }
    }
    world(c) {
      if (c._w && c._wf === this.frameNo) return c._w;
      let m;
      const local = (c._t === 'Artboard') ? [1, 0, 0, 1, 0, 0] : composeLocal(this.get(c, 'x'), this.get(c, 'y'), this.get(c, 'rotation'), this.get(c, 'scaleX'), this.get(c, 'scaleY'));
      if (c.parent && c._t !== 'Artboard') m = mul(this.world(c.parent), local); else m = local;
      c._w = m; c._wf = this.frameNo; return m;
    }
    opac(c) {
      let o = 1; for (let p = c; p; p = p.parent) if (p._t !== 'Artboard' && p._t !== 'LayoutComponentStyle') o *= this.get(p, 'opacity');
      return o;
    }
    pathFor(shape, ctx) {
      // add all paths of shape (world space) to ctx current path
      for (const p of shape.children) {
        const m = this.world(p);
        if (p._t === 'Ellipse') {
          const w = p.width, h = p.height, ox = this.get(p, 'originX'), oy = this.get(p, 'originY');
          const cx = w * (0.5 - ox), cy = h * (0.5 - oy), rx = w / 2, ry = h / 2, k = 0.5519150244935105707435627;
          const P = (x, y) => tx(m, x, y);
          const s = P(cx + rx, cy); ctx.moveTo(s[0], s[1]);
          const seg = (c1x, c1y, c2x, c2y, ex, ey) => { const a = P(c1x, c1y), b = P(c2x, c2y), e = P(ex, ey); ctx.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]); };
          seg(cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry);
          seg(cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy);
          seg(cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry);
          seg(cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy);
          ctx.closePath();
        } else if (p._t === 'PointsPath') {
          const vs = p.children.filter(v => v._t === 'StraightVertex' || v._t === 'CubicDetachedVertex');
          if (!vs.length) continue;
          const pts = vs.map(v => {
            const x = this.get(v, 'x'), y = this.get(v, 'y');
            if (v._t === 'CubicDetachedVertex') {
              return {cubic: true, p: [x, y],
                in: [x + Math.cos(this.get(v, 'inRotation')) * this.get(v, 'inDistance'), y + Math.sin(this.get(v, 'inRotation')) * this.get(v, 'inDistance')],
                out: [x + Math.cos(this.get(v, 'outRotation')) * this.get(v, 'outDistance'), y + Math.sin(this.get(v, 'outRotation')) * this.get(v, 'outDistance')]};
            }
            return {cubic: false, p: [x, y], in: [x, y], out: [x, y]};
          });
          const W = q => tx(m, q[0], q[1]);
          let s = W(pts[0].p); ctx.moveTo(s[0], s[1]);
          const n = pts.length, last = p.isClosed ? n : n - 1;
          for (let i = 0; i < last; i++) {
            const a = pts[i], b = pts[(i + 1) % n];
            if (a.cubic || b.cubic) { const c1 = W(a.out), c2 = W(b.in), e = W(b.p); ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], e[0], e[1]); }
            else { const e = W(b.p); ctx.lineTo(e[0], e[1]); }
          }
          if (p.isClosed) ctx.closePath();
        }
      }
    }
    // bounds of a shape's path points, expressed in the local space of node `ref`
    localBounds(shape, ref) {
      const inv = invert(this.world(ref)); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const addP = (m, x, y) => { const w = tx(m, x, y), l = tx(inv, w[0], w[1]); x0 = Math.min(x0, l[0]); x1 = Math.max(x1, l[0]); y0 = Math.min(y0, l[1]); y1 = Math.max(y1, l[1]); };
      for (const p of shape.children) {
        const m = this.world(p);
        if (p._t === 'Ellipse') { const w = p.width, h = p.height, ox = this.get(p, 'originX'), oy = this.get(p, 'originY');
          const cx = w * (0.5 - ox), cy = h * (0.5 - oy); for (const a of [0, 1, 2, 3]) addP(m, cx + Math.cos(a * Math.PI / 2) * w / 2, cy + Math.sin(a * Math.PI / 2) * h / 2); }
        else if (p._t === 'PointsPath') for (const v of p.children) if (v._t === 'StraightVertex' || v._t === 'CubicDetachedVertex') addP(m, this.get(v, 'x'), this.get(v, 'y'));
      }
      return {x0, y0, x1, y1};
    }
    drawOrder() {
      // replicate Artboard::sortDrawOrder
      const list = [];
      const targets = new Map();
      for (const t of this.drawTargets) targets.set(t.id, []);
      for (const d of this.drawables) {
        const r = d.rules; const tid = r ? r.drawTargetId : undefined;
        if (r && tid !== undefined && tid !== null && targets.has(tid)) targets.get(tid).push(d); else list.push(d);
      }
      for (const t of this.drawTargets) {
        const grp = targets.get(t.id); if (!grp.length) continue;
        const target = this.comps[t.drawableId]; const idx = list.indexOf(target); if (idx < 0) continue;
        if (this.get(t, 'placementValue') === 0) list.splice(idx, 0, ...grp); else list.splice(idx + 1, 0, ...grp);
      }
      return list.reverse(); // painter order: last in list first
    }
    render(ctx, layers, scale, frameNo, post) {
      this.frameNo = frameNo;
      this.reset();
      for (const L of layers) if (L.mix > 0) this.apply(L.anim, L.t, L.mix);
      if (post) post(this);
      ctx.save(); ctx.scale(scale, scale);
      for (const d of this.drawOrder()) {
        const o = this.opac(d); if (o <= 0.001) continue;
        const fills = d.children.filter(c => c._t === 'Fill' && this.get(c, 'isVisible'));
        if (!fills.length) continue;
        ctx.save();
        for (const cs of d.clips) {
          if (cs.isVisible === 0) continue;
          ctx.beginPath(); for (const s of cs.shapes) this.pathFor(s, ctx); ctx.clip(cs.fillRule ? 'evenodd' : 'nonzero');
          // nested masks: if the clip source is itself clipped (face patch inside head), inherit that clip too
          for (const s of cs.shapes) for (const cs2 of (s.clips || [])) { if (cs2.isVisible === 0 || cs2 === cs) continue;
            ctx.beginPath(); for (const s2 of cs2.shapes) this.pathFor(s2, ctx); ctx.clip(cs2.fillRule ? 'evenodd' : 'nonzero'); }
        }
        for (const f of fills) {
          const sc = f.children.find(c => c._t === 'SolidColor'); if (!sc) continue;
          const col = this.get(sc, 'colorValue') >>> 0;
          const a = ((col >>> 24) & 255) / 255 * o;
          if (a <= 0.001) continue;
          ctx.fillStyle = `rgba(${(col >>> 16) & 255},${(col >>> 8) & 255},${col & 255},${a})`;
          ctx.beginPath(); this.pathFor(d, ctx); ctx.fill(this.get(f, 'fillRule') ? 'evenodd' : 'nonzero');
        }
        ctx.restore();
      }
      ctx.restore();
    }
  }
  function lerpColor(a, b, f) {
    a >>>= 0; b >>>= 0; let out = 0;
    for (let s = 0; s < 32; s += 8) { const ca = (a >>> s) & 255, cb = (b >>> s) & 255; out += Math.round(ca + (cb - ca) * f) * Math.pow(2, s); }
    return out;
  }
  function composeLocal(x, y, r, sx, sy) { const c = Math.cos(r), s = Math.sin(r); return [c * sx, s * sx, -s * sy, c * sy, x, y]; }
  function mul(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
  function invert(m) { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; }
  function tx(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  window.Moti = Moti;
})();
