// Moti's teeth in his open mouths, as in the MotaMeet social videos (moti_kit riveMouthExtras), but drawn
// with the rig's own tooth design: the two teeth of his resting mouth (Rive shapes 101 and 109, flat on
// one side with a fully rounded end), always at that same size. Hanging from the top lip they are turned
// upside down, so the flat side is against the lip and the rounded end points down. The rig's open mouths (Smile 1,
// Smile 2, Delight / Laugh) render without visible teeth, so after each frame the two Rive teeth are
// moved to hang from the open mouth's top lip, kept inside the mouth's width, and clipped to the mouth
// (and to the face and head, so they follow turns and the 360° spin). A tiny mouth, like the small "o"
// of Surprised, shows no teeth. Call right after moti.render(), with the canvas in the same scale that
// was passed to render().
(() => {
  const TOOTH = '#FFFFFF';
  // [mouth group shown by a pose, its dark mouth shape]
  const OPEN_MOUTHS = [[117, 134], [152, 168], [190, 207], [227, 228]];
  const MOUTH_ROOT = 81;
  const FACE_PATCH = 326;
  const HEAD_MASK = 334;
  const TEETH = [101, 109]; // the resting mouth's two teeth
  const TINY_MOUTH = 14; // mouths narrower than this (mouth-root units) get no teeth
  const REST_GAP = 15; // half the distance between the resting teeth
  const EDGE = 4; // keep teeth this far in from the mouth corners

  const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

  window.motiTeeth = (ctx, moti, scale = 1) => {
    const c = moti.comps;
    for (const [group, mouthShape] of OPEN_MOUTHS) {
      if (!c[group] || moti.opac(c[group]) < 0.5) continue;
      const shape = c[mouthShape];
      const b = moti.localBounds(shape, c[MOUTH_ROOT]);
      const w = b.x1 - b.x0;
      if (w < TINY_MOUTH || b.y1 - b.y0 < 2) continue;
      const m = moti.world(c[MOUTH_ROOT]);
      const cx = (b.x0 + b.x1) / 2;
      ctx.save();
      ctx.scale(scale, scale);
      // the open mouth as a path, to find its top lip
      ctx.beginPath(); moti.pathFor(shape, ctx);
      const toDevice = ctx.getTransform();
      const inside = (x, y) => { const [wx, wy] = apply(m, x, y); const p = toDevice.transformPoint({ x: wx, y: wy }); return ctx.isPointInPath(p.x, p.y); };
      const lipAt = (x) => { for (let y = b.y0; y <= b.y1; y += 0.25) if (inside(x, y)) return y; return null; };
      const gap = Math.max(0, Math.min(REST_GAP, w / 2 - EDGE - 5));
      const moves = TEETH.map((id) => {
        const tb = moti.localBounds(c[id], c[MOUTH_ROOT]);
        const toothX = (tb.x0 + tb.x1) / 2;
        const targetX = cx + Math.sign(toothX) * gap;
        const lip = lipAt(targetX);
        return lip === null ? null : [id, targetX - toothX, lip - tb.y0, toothX, (tb.y0 + tb.y1) / 2];
      });
      ctx.beginPath(); moti.pathFor(c[FACE_PATCH], ctx); ctx.clip(); // stay on the face during turns
      ctx.beginPath(); moti.pathFor(c[HEAD_MASK], ctx); ctx.clip(); // and inside the head
      ctx.beginPath(); moti.pathFor(shape, ctx); ctx.clip(); // and inside the open mouth
      ctx.fillStyle = TOOTH;
      for (const move of moves) {
        if (!move) continue;
        const [id, dx, dy, tx, ty] = move;
        // hanging from the top lip the tooth is upside down: flat against the lip, rounded end at the bottom.
        // Mirror it across its own centre along the mouth's vertical axis (n), after moving it into place.
        const [px, py] = apply(m, tx + dx, ty + dy);
        const len = Math.hypot(m[2], m[3]) || 1, nx = m[2] / len, ny = m[3] / len;
        ctx.save();
        ctx.translate(px, py);
        ctx.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 0, 0);
        ctx.translate(-px, -py);
        ctx.translate(m[0] * dx + m[2] * dy, m[1] * dx + m[3] * dy); // along the mouth's own axes
        ctx.beginPath(); moti.pathFor(c[id], ctx); ctx.fill();
        // the tooth's root: the same shape repeated up past the lip, so it grows out of the gum line with
        // straight sides and no gap; everything outside the open mouth is masked away by the clip
        for (const up of [1.2, 2.4, 3.6, 4.8]) {
          ctx.save();
          ctx.translate(m[2] * up, m[3] * up); // applied before the mirror, so this moves it up towards the lip
          ctx.beginPath(); moti.pathFor(c[id], ctx); ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    }
  };
})();
