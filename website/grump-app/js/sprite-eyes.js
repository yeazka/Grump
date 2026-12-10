'use strict';
// Glow eyes of the web preview: Grump's face is a set of pictures rendered from the 3D model (eyes/eyes3d.webp),
// 21 looks from left to right by 7 from level to down. The picture nearest to the pointer is shown; nothing is blended, so it stays sharp.
// A blink squeezes the picture shut for a moment. The whole pair also glides with the pointer through --look-x/--look-y (system.js).
(() => {
  const island = document.getElementById('island');
  const hosts = [...document.querySelectorAll('canvas.sprite-eyes')];
  if (!island || !hosts.length) return;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const active = () => island.dataset.eyeStyle === 'sprite';

  const COLS = 21, ROWS = 7, CW = 174, CH = 60;
  const atlas = new Image();
  let loaded = false;
  atlas.onload = () => { loaded = true; sizeCanvases(); paint(true); };
  atlas.src = 'eyes/eyes3d.webp';

  // Each canvas is sized to the pixels it really covers on screen (CSS size x device pixel ratio), so it is shown 1:1 and stays sharp.
  function sizeCanvases() {
    const dpr = window.devicePixelRatio || 1;
    for (const cv of hosts) {
      const css = cv.id === 'pk-sprite' ? [42, 14.5] : [67.2, 23.1];
      const w = Math.max(1, Math.round(css[0] * dpr)), h = Math.max(1, Math.round(css[1] * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    }
    g.key = '';
  }
  window.addEventListener('resize', () => { sizeCanvases(); paint(true); });

  // gaze: x in -1..1 (far left to far right), y in 0..1 (level to looking down); the glide below follows the targets
  const g = { x: 0, y: 0, tx: 0, ty: 0, shut: 0, raf: 0, last: 0, key: '', angry: false };

  function paint(force) {
    if (!loaded) return;
    const col = Math.round((clamp(g.x, -1, 1) + 1) / 2 * (COLS - 1)), row = Math.round(clamp(g.y, 0, 1) * (ROWS - 1));
    const key = col + '|' + row + '|' + g.shut;
    if (!force && key === g.key) return;
    g.key = key;
    for (const cv of hosts) {
      if (!cv.offsetParent) continue;
      const W = cv.width, H = cv.height, h = g.shut ? H * 0.1 : H;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(atlas, col * CW, row * CH, CW, CH, 0, (H - h) / 2, W, h);
    }
  }

  function step(ts) {
    g.raf = 0;
    const dt = clamp((ts - (g.last || ts - 16.7)) / 1000, 0.001, 0.05); g.last = ts;
    const a = 1 - Math.exp(-dt / 0.05);                       // the pupils follow with a short glide
    g.x += (g.tx - g.x) * a; g.y += (g.ty - g.y) * a;
    paint(false);
    if (Math.abs(g.tx - g.x) > 0.0006 || Math.abs(g.ty - g.y) > 0.0006) g.raf = requestAnimationFrame(step); else g.last = 0;
  }
  const kick = () => { if (!g.raf) g.raf = requestAnimationFrame(step); };

  function look(dx, dy, angry) {
    if (!active() || g.greeting) return;
    g.tx = clamp(dx / 230, -1, 1);
    g.ty = clamp((dy - 20) / 160, 0, 1);
    if (angry !== g.angry) { g.angry = angry; for (const c of hosts) c.dataset.angry = angry ? '1' : '0'; }
    kick();
  }
  function rest() { if (g.greeting) return; g.tx = 0; g.ty = 0; g.angry = false; for (const c of hosts) c.dataset.angry = '0'; kick(); }

  // blink: the closed eyes for a moment (a click, not a slow lid): open or shut, nothing in between
  function blink() {
    if (!active() || reduced() || g.shut) return;
    g.shut = 1; paint(false);
    setTimeout(() => { g.shut = 0; paint(false); }, 95);
  }
  (function schedule() {
    setTimeout(() => {
      if (active() && !g.angry && hosts.some((c) => c.offsetParent)) blink();
      schedule();
    }, 2600 + Math.random() * 4200);
  })();

  // a short pop when the eyes come back or a notice arrives
  let lastKey = island.dataset.key;
  new MutationObserver(() => {
    const key = island.dataset.key;
    if (key !== lastKey && (key === 'idle' || key === 'notice') && active() && !reduced()) {
      for (const c of hosts) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
      setTimeout(() => { for (const c of hosts) c.classList.remove('pop'); }, 520);
    }
    lastKey = key;
  }).observe(island, { attributes: true, attributeFilter: ['data-key'] });
  new MutationObserver(() => { sizeCanvases(); paint(true); }).observe(island, { attributes: true, attributeFilter: ['data-eye-style', 'data-key'] });


  // The welcome greeting after the first run of an upgrade: the eyes wake up, look around, blink twice and pop with a warm glow.
  function greet(onEnd) {
    if (!active() || reduced()) { if (onEnd) onEnd(); return true; }
    if (!hosts.some((c) => c.offsetParent)) return false;
    g.greeting = true; g.shut = 1; g.tx = 0; g.ty = 0; paint(true);
    const main = hosts[0], at = (ms, fn) => setTimeout(fn, ms);
    main.classList.add('greet');
    at(450, () => { g.shut = 0; main.classList.remove('pop'); void main.offsetWidth; main.classList.add('pop'); g.tx = -0.9; g.ty = 0.25; kick(); paint(true); });
    at(1050, () => { g.tx = 0.9; g.ty = 0.1; kick(); });
    at(1650, () => { g.tx = 0; g.ty = 0.5; kick(); });
    at(2150, () => { g.shut = 1; paint(true); at(110, () => { g.shut = 0; paint(true); at(110, () => { g.shut = 1; paint(true); at(110, () => { g.shut = 0; paint(true); }); }); }); });
    at(2700, () => { main.classList.remove('pop'); void main.offsetWidth; main.classList.add('pop'); g.ty = 0; kick(); });
    at(3500, () => { main.classList.remove('greet', 'pop'); g.greeting = false; if (onEnd) onEnd(); });
    return true;
  }
  if (window.dynIsland && window.dynIsland.onWelcomeGreet) {
    window.dynIsland.onWelcomeGreet(() => {
      // Music, an AI status or a notice may own the notch right now: show the idle page (the one with the eyes) for the greeting.
      const hasState = typeof S !== 'undefined';
      const prev = hasState ? S.glancePreviewActive : false;
      const prevStyle = island.dataset.eyeStyle;   // the greeting is always Grump Eyes, whatever reaction style is picked
      const restore = () => { island.dataset.eyeStyle = prevStyle; if (hasState) { S.glancePreviewActive = prev; if (typeof layout === 'function') layout(); } };
      island.dataset.eyeStyle = 'sprite';
      if (hasState) { S.glancePreviewActive = true; if (typeof layout === 'function') layout(); }
      let tries = 0;
      (function go() {
        if (greet(restore)) return;
        if (++tries < 10) setTimeout(go, 300); else restore();
      })();
    });
  }

  window.spriteEyes = { active, look, rest, blink, greet, pairWidth: 80, eyeHeight: 28, state: g };
})();
