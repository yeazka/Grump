'use strict';
// Dock demo of the website: a copy of the Grump dock. The magnification wave sweeps once by itself, then follows the mouse.
(() => {
  const parentScreen = window.parent.document.getElementById('laptop-screen');
  if (parentScreen) {
    const alignWallpaper = () => {
      // The laptop screen paints the wallpaper as "center / cover"; this frame must paint the same piece of it, or a seam and a flat strip show at the edges.
      const frame = window.frameElement;
      const W = parentScreen.clientWidth, H = parentScreen.clientHeight;
      const k = Math.max(W / 1672, H / 941);   // wallpaper size: 1672 x 941
      const w = 1672 * k, h = 941 * k;
      const s = document.documentElement.style;
      s.backgroundSize = `${w}px ${h}px`;
      s.backgroundPosition = `${(W - w) / 2}px ${(H - h) / 2 - frame.offsetTop}px`;
    };
    alignWallpaper();
    new ResizeObserver(alignWallpaper).observe(parentScreen);
  }
  const dock = document.getElementById('dock');
  const fit = () => dock.style.setProperty('--k', Math.min(1.35, (window.innerWidth - 16) / 660).toFixed(3));   // 660: the bar at its widest
  fit(); window.addEventListener('resize', fit);

  const apps = [...dock.querySelectorAll('.app')].map((img) => {
    const x = Number(img.dataset.x);
    img.style.left = `${x - 14.5}px`;
    let dot = null;
    if (img.dataset.dot) { dot = document.createElement('i'); dot.className = `dot ${img.dataset.dot}`; dot.style.left = `${x}px`; dock.append(dot); }
    return { img, x, dot };
  });
  const MAX = 1.5, WIDTH = 220;   // the app's own wave
  function wave(at) {
    let grow = 0;
    for (const { img, x, dot } of apps) {
      const d = at === null ? WIDTH : Math.abs(x - at);
      const k = d < WIDTH / 2 ? 1 + ((1 + Math.cos((d / WIDTH) * 2 * Math.PI)) / 2) * (MAX - 1) : 1;
      const extra = (k - 1) * 29, shift = grow + extra / 2;   // room for the bigger icon, so neighbours never overlap
      img.style.transform = `translateX(${shift.toFixed(2)}px) scale(${k.toFixed(3)})`;
      if (dot) dot.style.transform = `translateX(${shift.toFixed(2)}px)`;
      grow += extra;
    }
    dock.style.setProperty('--grow', `${grow.toFixed(2)}px`);
  }
  let mouse = null;
  const t0 = performance.now(), SWEEP_MS = 3600;
  dock.addEventListener('mousemove', (e) => { const r = dock.getBoundingClientRect(); const at = (e.clientX - r.left) / (r.width / 588); mouse = at > 56 && at < 258 ? at : null; });
  dock.addEventListener('mouseleave', () => { mouse = null; });
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function loop(now) {
    if (mouse !== null) wave(mouse);
    else if (!reduced && now - t0 < SWEEP_MS) wave(40 + (Math.sin(((now - t0) / SWEEP_MS) * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5) * 232);
    else wave(null);
    requestAnimationFrame(loop);
  })(performance.now());

  const tick = () => {
    const d = new Date();
    document.getElementById('time').textContent = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('date').textContent = `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
  };
  tick(); setInterval(tick, 20000);
})();
