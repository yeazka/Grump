"use strict";
// Liquid glass for the dialogs: the game behind them bends at the edge, is soft in the middle, and the edge catches the light.
// Bending needs a filter on what is behind, which only Chromium has. Elsewhere the glass is just soft (halaman.css).
(() => {
  const RADIUS = 28, BEZEL = 40, PULL = 20, NS = "http://www.w3.org/2000/svg";
  const bends = Boolean(navigator.userAgentData?.brands.some((b) => b.brand === "Chromium"));
  const node = (name, attributes, parent) => {
    const made = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attributes)) made.setAttribute(key, value);
    parent.append(made);
    return made;
  };
  const svg = node("svg", { width: 0, height: 0, "aria-hidden": "true" }, document.body);
  svg.style.position = "absolute";

  for (const card of document.querySelectorAll(".card")) {
    const id = `kaca-${card.id}`;
    const filter = node("filter", { id, filterUnits: "userSpaceOnUse", x: 0, y: 0, "color-interpolation-filters": "sRGB" }, svg);
    const map = node("feImage", { x: 0, y: 0, preserveAspectRatio: "none", result: "map" }, filter);
    node("feGaussianBlur", { in: "SourceGraphic", stdDeviation: 1.5, result: "clear" }, filter);
    node("feDisplacementMap", { in: "clear", in2: "map", scale: PULL * 2, xChannelSelector: "R", yChannelSelector: "G", result: "bent" }, filter);
    // Blue in the map says how much of the bent, clear picture is seen: all of it at the edge, none in the middle.
    node("feColorMatrix", { in: "map", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0", result: "edge" }, filter);
    node("feComposite", { in: "bent", in2: "edge", operator: "in", result: "rim" }, filter);
    node("feGaussianBlur", { in: "SourceGraphic", stdDeviation: 14, result: "soft" }, filter);
    const merge = node("feMerge", { result: "both" }, filter);
    node("feMergeNode", { in: "soft" }, merge);
    node("feMergeNode", { in: "rim" }, merge);
    node("feColorMatrix", { in: "both", type: "saturate", values: 1.2 }, filter);

    let last = "";
    new ResizeObserver(() => {
      const w = card.offsetWidth, h = card.offsetHeight, size = `${w}x${h}`;
      if (!w || !h || size === last) return;
      last = size;
      const pictures = [0, 1].map(() => Object.assign(document.createElement("canvas"), { width: w, height: h }));
      const [bend, light] = pictures.map((c) => c.getContext("2d")), [a, b] = [bend.createImageData(w, h), light.createImageData(w, h)];
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        // Distance to the edge of the rounded box, and which way is out.
        const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2, qx = Math.abs(px) - w / 2 + RADIUS, qy = Math.abs(py) - h / 2 + RADIUS;
        const cx = Math.max(qx, 0), cy = Math.max(qy, 0), long = Math.hypot(cx, cy);
        const deep = RADIUS - long - Math.min(Math.max(qx, qy), 0);
        const nx = Math.sign(px) * (long ? cx / long : qx > qy ? 1 : 0), ny = Math.sign(py) * (long ? cy / long : qx > qy ? 0 : 1);
        const near = Math.max(0, 1 - Math.max(deep, 0) / BEZEL), pull = near * near;
        a.data[i] = 128 - 127 * nx * pull;
        a.data[i + 1] = 128 - 127 * ny * pull;
        a.data[i + 2] = 255 * near * near * (3 - 2 * near);
        a.data[i + 3] = 255;
        // Light from the top left, and a fainter echo at the bottom right.
        const facing = -(nx * 0.6 + ny * 0.8), shine = facing > 0 ? 0.3 + 0.6 * facing : 0.3 - 0.3 * facing;
        const line = Math.min(1, Math.max(0, deep + 0.5)) * Math.max(0, 1 - Math.max(0, deep - 0.7) / 1.1);
        b.data[i] = b.data[i + 1] = b.data[i + 2] = 255;
        b.data[i + 3] = 255 * Math.min(1, shine * line + 0.1 * near * near * near * Math.abs(facing));
      }
      light.putImageData(b, 0, 0);
      card.style.backgroundImage = `url(${pictures[1].toDataURL()})`;
      if (!bends) return;
      bend.putImageData(a, 0, 0);
      for (const it of [filter, map]) { it.setAttribute("width", w); it.setAttribute("height", h); }
      map.setAttribute("href", pictures[0].toDataURL());
      card.style.backdropFilter = `url(#${id})`;
    }).observe(card);
  }
})();
