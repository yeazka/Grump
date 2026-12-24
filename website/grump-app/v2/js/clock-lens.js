(() => {
  let request, expires = 0;
  const installed = new WeakMap();
  async function paint(host, face, preview = false) {
    if (!window.dynIsland?.clockWallpaper || host.hidden || !host.clientWidth) return;
    if (Date.now() >= expires) {
      expires = Date.now() + 60000;
      request = window.dynIsland.clockWallpaper().catch(() => null);
    }
    const image = await request;
    if (!image) {
      host.style.removeProperty('--clock-wallpaper');
      installed.delete(host);
      return;
    }
    if (image !== installed.get(host)) {
      host.style.setProperty('--clock-wallpaper', 'url("' + image.url + '")');
      installed.set(host, image);
    }
    const bounds = face.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scene = preview ? host.getBoundingClientRect() : image.display;
    const zoom = Math.max(scene.width / image.width, scene.height / image.height);
    const width = image.width * zoom, height = image.height * zoom;
    const x = bounds.left + (preview ? 0 : window.screenX) - scene.x;
    const y = bounds.top + (preview ? 0 : window.screenY) - scene.y;
    // Magnify the wallpaper about the center of the digits, in pre-transform coordinates.
    const lens = 1.055;
    const scaleX = bounds.width / face.offsetWidth || 1;
    const scaleY = bounds.height / face.offsetHeight || 1;
    const left = ((scene.width - width) / 2 - x - bounds.width / 2) * lens + bounds.width / 2;
    const top = ((scene.height - height) / 2 - y - bounds.height / 2) * lens + bounds.height / 2;
    face.style.setProperty('--lens-size', (width * lens / scaleX) + 'px ' + (height * lens / scaleY) + 'px');
    face.style.setProperty('--lens-position', (left / scaleX) + 'px ' + (top / scaleY) + 'px');
  }
  window.paintClockLens = paint;
  const demo = document.querySelector('.desktop-clock-demo');
  if (demo) new ResizeObserver(() => paint(demo, demo.querySelector('.desktop-clock-demo-time'), true)).observe(demo);
})();
