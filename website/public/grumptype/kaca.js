"use strict";
// Liquid glass for the buttons on the silver dialogs: the silver folds behind them bend at the edge.
// Bending needs a filter on what is behind, which only Chromium has. Elsewhere the glass is just soft (halaman.css).
(() => {
  const PULL = 34, NS = "http://www.w3.org/2000/svg", buttons = document.querySelectorAll(".card :is(button, .pill)");

  // A soft light under the pointer.
  for (const it of buttons) it.addEventListener("pointermove", (e) => {
    const box = it.getBoundingClientRect();
    it.style.setProperty("--x", `${e.clientX - box.x}px`);
    it.style.setProperty("--y", `${e.clientY - box.y}px`);
  });
  if (!navigator.userAgentData?.brands.some((b) => b.brand === "Chromium")) return;

  const node = (name, attributes, parent) => {
    const made = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attributes)) made.setAttribute(key, value);
    parent.append(made);
    return made;
  };
  const svg = node("svg", { width: 0, height: 0, "aria-hidden": "true" }, document.body);
  svg.style.position = "absolute";

  buttons.forEach((it, n) => {
    const id = `kaca-${n}`;
    const filter = node("filter", { id, filterUnits: "userSpaceOnUse", x: 0, y: 0, "color-interpolation-filters": "sRGB" }, svg);
    const map = node("feImage", { x: 0, y: 0, preserveAspectRatio: "none", result: "map" }, filter);
    node("feGaussianBlur", { in: "SourceGraphic", stdDeviation: 2, result: "soft" }, filter);
    node("feDisplacementMap", { in: "soft", in2: "map", scale: PULL * 2, xChannelSelector: "R", yChannelSelector: "G", result: "bent" }, filter);
    node("feColorMatrix", { in: "bent", type: "saturate", values: 1.2 }, filter);

    let last = "";
    new ResizeObserver(() => {
      const w = it.offsetWidth, h = it.offsetHeight, size = `${w}x${h}`;
      if (!w || !h || size === last) return;
      last = size;
      const picture = Object.assign(document.createElement("canvas"), { width: w, height: h }), pen = picture.getContext("2d"), image = pen.createImageData(w, h);
      const round = Math.min(w, h) / 2;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        // How deep inside the pill, and which way is out.
        const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2, cx = Math.max(Math.abs(px) - w / 2 + round, 0) * Math.sign(px);
        const long = Math.hypot(cx, py) || 1, near = Math.min(1, long / round), pull = near ** 3;
        image.data[i] = 128 - 127 * (cx / long) * pull;
        image.data[i + 1] = 128 - 127 * (py / long) * pull;
        image.data[i + 3] = 255;
      }
      pen.putImageData(image, 0, 0);
      for (const part of [filter, map]) { part.setAttribute("width", w); part.setAttribute("height", h); }
      map.setAttribute("href", picture.toDataURL());
      it.style.backdropFilter = `url(#${id})`;
    }).observe(it);
  });
})();
