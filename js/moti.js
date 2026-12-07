// Live Moti: the app's Rive file, driven by the same triggers as iOS and Android.
// Reactions play instantly, even over each other. Cutting a reaction short can leave a
// little of its pose behind (parts that the idle animation never keys). So whenever the
// state machine is back in idle, each frame, before the state machine applies idle,
// Moti is eased toward the rest pose his reaction animations end on. Idle still drives
// breathing, blinking and head tilt on top; leftovers melt away with no cut or fade.
(() => {
  const canvas = document.getElementById('moti-canvas');
  if (!canvas || !window.rive) return;
  rive.RuntimeLoader.setWasmUrl('../js/vendor/rive.wasm');
  const buttons = [...document.querySelectorAll('.moti-btn')];
  const EASE_MS = 140;   // time constant: about 95% home after roughly 0.4 s
  const EASE_FOR = 2500; // keep easing this long after idle starts
  let moti, idleSince = -1;
  const isIdle = (names) => names.some((n) => /^idle/i.test(n));

  // rest pose = the last frame of every reaction animation, applied with a small mix
  const installHoming = () => {
    try {
      const rt = moti.runtime, ab = moti.artboard;
      const sm = moti.animator.stateMachines[0].instance;
      const rests = [];
      for (let i = 0; i < ab.animationCount(); i++) {
        const a = ab.animationByIndex(i);
        if (/^idle/i.test(a.name)) continue;
        const inst = new rt.LinearAnimationInstance(a, ab);
        inst.time = a.duration / a.fps;
        rests.push(inst);
      }
      const home = (dt) => {
        if (idleSince < 0) return;
        if (performance.now() - idleSince > EASE_FOR) { idleSince = -1; return; }
        const mix = 1 - Math.exp(-(dt * 1000) / EASE_MS);
        for (const r of rests) r.apply(mix);
      };
      // the renderer advances the state machine through one of these, depending on version
      ['advanceAndApply', 'advance'].forEach((k) => {
        if (typeof sm[k] !== 'function') return;
        const orig = sm[k].bind(sm);
        sm[k] = (dt, ...rest) => { home(dt); return orig(dt, ...rest); };
      });
    } catch (e) { /* runtime internals changed: Moti still works, just without homing */ }
  };

  const fire = (name) => {
    const t = moti && moti.viewModelInstance && moti.viewModelInstance.trigger(name);
    if (!t) return;
    idleSince = -1;
    t.trigger();
  };

  const start = () => {
    moti = new rive.Rive({
      src: '../assets/projects/motameet-app/moti/moti.riv',
      canvas,
      autoplay: true,
      autoBind: true,
      stateMachine: 'State Machine 1',
      layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
      onLoad: () => { moti.resizeDrawingSurfaceToCanvas(); installHoming(); fire('motiWave'); },
      onStateChange: (e) => {
        const idle = isIdle([].concat(e.data || []));
        if (!idle) idleSince = -1;
        else if (idleSince < 0) idleSince = performance.now();
      },
    });
    window.__moti = moti;
  };
  buttons.forEach((b) => b.addEventListener('click', () => fire(b.dataset.trigger)));
  canvas.addEventListener('click', () => fire(buttons[Math.floor(Math.random() * buttons.length)].dataset.trigger));
  window.addEventListener('resize', () => moti && moti.resizeDrawingSurfaceToCanvas());
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { start(); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(canvas);
  } else start();
})();
