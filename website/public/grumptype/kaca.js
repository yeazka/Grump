"use strict";
let bendGlass;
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

  bendGlass = (it, id, pull, blur, finish) => {
    const filter = node("filter", { id, filterUnits: "userSpaceOnUse", x: 0, y: 0, "color-interpolation-filters": "sRGB" }, svg);
    const map = node("feImage", { x: 0, y: 0, preserveAspectRatio: "none", result: "map" }, filter);
    node("feGaussianBlur", { in: "SourceGraphic", stdDeviation: blur, result: "soft" }, filter);
    node("feDisplacementMap", { in: "soft", in2: "map", scale: pull * 2, xChannelSelector: "R", yChannelSelector: "G", result: "bent" }, filter);
    finish(filter);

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
        const long = Math.hypot(cx, py) || 1, near = Math.min(1, long / round), much = near ** 3;
        image.data[i] = 128 - 127 * (cx / long) * much;
        image.data[i + 1] = 128 - 127 * (py / long) * much;
        image.data[i + 3] = 255;
      }
      pen.putImageData(image, 0, 0);
      for (const part of [filter, map]) { part.setAttribute("width", w); part.setAttribute("height", h); }
      map.setAttribute("href", picture.toDataURL());
      it.style.backdropFilter = `url(#${id})`;
    }).observe(it);
  };
  buttons.forEach((it, n) => bendGlass(it, `kaca-${n}`, PULL, 2, (filter) => node("feColorMatrix", { in: "bent", type: "saturate", values: 1.2 }, filter)));
})();

// The buttons on top of the game (full screen, and a phone on its side): clear liquid glass with a hairline rim. The game shows
// through, soft, and bends at the edge. A bubble grows and
// squares off into the button, and the light at its ends breaks into colours under the pointer and after a press.
(() => {
  const NS = "http://www.w3.org/2000/svg", LONG = 1.25, PAD = 12, RIM = 0.6;
  const still = matchMedia("(prefers-reduced-motion: reduce)"), mouse = matchMedia("(hover: hover)");
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k;
  const soft = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), over = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
  const node = (name, attributes, parent) => {
    const made = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attributes)) made.setAttribute(key, value);
    parent.append(made);
    return made;
  };
  const pill = (w, h, r) => {
    const x = -w / 2, y = -h / 2;
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  };

  // The light, once for all of them.
  const shared = node("svg", { width: 0, height: 0, "aria-hidden": "true" }, document.body), defs = node("defs", {}, shared);
  shared.style.position = "absolute";
  const ramp = (kind, id, set, stops) => { const it = node(kind, { id, ...set }, defs); for (const [offset, color, opacity = 1] of stops) node("stop", { offset, "stop-color": color, "stop-opacity": opacity }, it); };
  ramp("linearGradient", "gelas-tepi", { x1: 0, y1: 0, x2: 0.35, y2: 1 }, [[0, "#fff", 0.95], [0.35, "#c9d6ff", 0.5], [0.7, "#a9bcff", 0.45], [1, "#dfe8ff", 0.85]]);
  ramp("linearGradient", "gelas-kilap", { x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, "#fff", 0.16], [0.45, "#fff", 0]]);
  ramp("linearGradient", "gelas-ujung", {}, [[0, "#fff"], [0.2, "#fff"], [0.34, "#fff", 0.12], [0.66, "#fff", 0.12], [0.8, "#fff"], [1, "#fff"]]);

  const all = [...document.querySelectorAll(".corner")].map((it, n) => {
    const svg = node("svg", { class: "gelas", "aria-hidden": "true" }, it), shell = node("g", {}, svg);
    it.prepend(svg);
    it.classList.add("kaca");
    const lens = Object.assign(document.createElement("i"), { className: "lensa" });
    it.prepend(lens);
    // Bright keys are held back and dark ones stay as they are, so the white word reads on both.
    bendGlass?.(lens, `lensa-${n}`, 36, 1.6, (filter) => {
      const tone = node("feComponentTransfer", { in: "bent" }, filter);
      for (const channel of ["R", "G", "B"]) node(`feFunc${channel}`, { type: "table", tableValues: "0 .17 .3 .4 .47" }, tone);
      node("feColorMatrix", { type: "saturate", values: 1.8 }, filter);
    });
    // The colours stay at the two ends, so they never run behind the word.
    const mask = node("mask", { id: `gelas-${n}`, maskUnits: "userSpaceOnUse" }, svg), light = node("rect", { fill: "url(#gelas-ujung)" }, mask);
    const rim = node("path", { fill: "url(#gelas-kilap)", stroke: "url(#gelas-tepi)", "stroke-width": RIM }, shell);
    const ends = node("g", { mask: `url(#gelas-${n})` }, shell), colors = ["#ff2a55", "#2affa0", "#3d63ff"].map((stroke) => node("path", { fill: "none", stroke, class: "warna" }, ends));
    let w = 0, h = 0, start = -1, hover = 0, burst = 0, frame = 0, last = 0;

    function paint(now) {
      frame = 0;
      if (!w) return;
      const quiet = still.matches, t = quiet || start < 0 ? LONG : (now - start) / 1000, step = Math.min(3, (now - last) / 16.7 || 1);
      last = now;
      const wanted = !quiet && mouse.matches && it.matches(":hover") ? 1 : 0;
      hover += (wanted - hover) * (1 - 0.88 ** step);
      burst *= 0.93 ** step;
      if (Math.abs(wanted - hover) < 0.01) hover = wanted;
      if (burst < 0.01) burst = 0;
      const round = mix(0.32, 1, over(seg(t, 0, 0.3))) * h, morph = soft(seg(t, 0.24, 0.48)), wide = mix(round, w, morph), tall = mix(round, h, morph);
      const since = t - 0.46, wobble = since > 0 && t < LONG ? Math.sin(since * 19) * Math.exp(-since * 5) * 0.045 : 0;
      const glow = quiet ? 0 : Math.min(1, (start < 0 ? 0 : seg(t, 0, 0.08) * (1 - soft(seg(t, 0.68, LONG)))) + hover * 0.22 + burst);
      const out = pill(wide - RIM, tall - RIM, tall / 2);
      shell.setAttribute("transform", `scale(${1 + wobble} ${1 - wobble})`);
      rim.setAttribute("d", out);
      lens.style.clipPath = t < LONG ? `inset(${Math.max(0, (h - tall * (1 - wobble)) / 2)}px ${Math.max(0, (w - wide * (1 + wobble)) / 2)}px round ${tall / 2}px)` : "";
      colors.forEach((c, i) => {
        c.setAttribute("d", out);
        c.setAttribute("transform", `translate(${(i - 1) * glow * 3} ${i === 1 ? glow * -1 : 0})`);
        c.setAttribute("stroke-width", 1.6);
        c.style.opacity = Math.min(1, glow * 1.2);
      });
      it.style.setProperty("--word", seg(t, 0.4, 0.62));
      it.style.setProperty("--split", glow.toFixed(3));
      if (t >= LONG) start = -1;
      if (start >= 0 || hover !== wanted || burst) frame = requestAnimationFrame(paint);
    }
    const kick = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(paint); } };
    const form = () => { start = performance.now(); it.style.setProperty("--word", still.matches ? 1 : 0); kick(); };
    let formed = false;
    new ResizeObserver(() => {
      const [a, b] = [it.offsetWidth, it.offsetHeight];
      if (a === w && b === h) return;
      [w, h] = [a, b];
      if (!w) return;
      const box = { x: -w / 2 - PAD, y: -h / 2 - PAD, width: w + PAD * 2, height: h + PAD * 2 };
      svg.setAttribute("viewBox", `${box.x} ${box.y} ${box.width} ${box.height}`);
      for (const part of [mask, light]) for (const key in box) part.setAttribute(key, box[key]);
      if (!formed) { formed = true; form(); }
      // At once, so a word that grew never sticks out of its glass.
      if (!frame) last = performance.now();
      cancelAnimationFrame(frame);
      paint(performance.now());
    }).observe(it);
    it.addEventListener("pointerenter", kick);
    it.addEventListener("pointerleave", kick);
    it.addEventListener("click", () => { if (!still.matches) { burst = 0.85; kick(); } });
    return () => { formed = false; if (w) { formed = true; form(); } };
  });
  // They form when the game takes the whole screen, not after every round.
  document.addEventListener("fullscreenchange", () => { if (document.fullscreenElement) for (const again of all) again(); });
})();
