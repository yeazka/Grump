// The Christmas dress of the page. It takes itself off when the year ends; without this file the page is its usual self.
"use strict";
(() => {
  if (Date.now() >= Date.parse("2027-01-01T00:00:00+07:00")) return;
  const root = document.documentElement, laptop = document.getElementById("laptop"), board = document.getElementById("glcanvas");
  const make = (tag, set) => Object.assign(document.createElement(tag), set), calm = matchMedia("(prefers-reduced-motion: reduce)");
  root.classList.add("natal");

  // The string of lights along the top of the page.
  const lamps = make("div", { id: "lampu" }), PAINT = [["#ffb347", "#f57a12"], ["#ff8d7e", "#d9342b"], ["#fff6e3", "#ecd2a4"], ["#9be08a", "#3f9a4b"]], SWAG = 228, EACH = 6;
  lamps.setAttribute("aria-hidden", "true");
  let bulbs = [], hung = 0;
  const hang = () => {
    const wide = root.clientWidth, swags = Math.max(2, Math.round(wide / SWAG)), step = wide / swags;
    if (wide === hung) return;
    hung = wide;
    let cord = "M0 -2", lights = "";
    for (let s = 0; s < swags; s++) {
      cord += `Q${(s + .5) * step} 14 ${(s + 1) * step} -2`;
      for (let i = 0; i < EACH; i++) {
        const t = (i + .5) / EACH, x = (s + t) * step, y = -2 * (1 - t) ** 2 + 28 * t * (1 - t) - 2 * t * t, c = (s * EACH + i) % PAINT.length;
        lights += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((t - .5) * 26).toFixed(1)})"><circle class="halo" cy="8" r="17" fill="url(#h${c})"/><rect x="-2.6" y="-1.5" width="5.2" height="5" rx="1.4" fill="#4a5a4c"/><path d="M-3 3.2C-6.6 7-5 13.6 0 15.4 5 13.6 6.6 7 3 3.2z" fill="url(#b${c})"/><path d="M-2.4 6.2c-1.2 1.8-1 3.6-.4 4.8" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/></g>`;
      }
    }
    const inks = PAINT.map(([a, b], i) => `<radialGradient id="b${i}" cx=".4" cy=".35" r=".75"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient><radialGradient id="h${i}"><stop stop-color="${a}" stop-opacity=".62"/><stop offset=".45" stop-color="${b}" stop-opacity=".22"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>`).join("");
    lamps.innerHTML = `<svg width="${wide}" height="34" viewBox="0 0 ${wide} 34"><defs>${inks}</defs><path d="${cord}" fill="none" stroke="#3d4a3f" stroke-width="2"/>${lights}</svg>`;
    bulbs = [...lamps.querySelectorAll("g")];
  };
  document.body.prepend(lamps);
  hang();
  addEventListener("resize", hang);

  // Each letter typed lights the next lamp.
  let next = 0, rest = 0;
  const flash = () => {
    root.classList.add("mengetik");
    clearTimeout(rest);
    rest = setTimeout(() => root.classList.remove("mengetik"), 5000);
    if (calm.matches || !bulbs.length) return;
    const lamp = bulbs[next++ % bulbs.length];
    lamp.classList.add("nyala");
    setTimeout(() => lamp.classList.remove("nyala"), 110);
  };
  const playing = (e) => !document.querySelector("dialog[open]") && (e.target === board || e.target === document.body || e.target.id === "typed");
  addEventListener("keydown", (e) => { if (e.target.id !== "typed" && e.key.length === 1 && e.key !== " " && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && playing(e)) flash(); }, { capture: true, passive: true });
  addEventListener("input", (e) => { if (e.target.id === "typed") flash(); }, { capture: true, passive: true });

  // Snow that lies on the laptop.
  const drift = (cls, w, h, d) => { const s = make("div", { className: "salju " + cls }); s.setAttribute("aria-hidden", "true"); s.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><linearGradient id="s-${cls}" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#eef3f8"/><stop offset="1" stop-color="#b9c9da"/></linearGradient></defs><path d="${d}" fill="url(#s-${cls})"/></svg>`; laptop.append(s); };
  let top = "M12 15C18 10 28 8 44 8", under = "C1222 18 1206 16 1180 16";
  const HIGH = [5, 8, 4, 9, 6, 3, 8, 5, 9, 4, 7, 8], LOW = [17, 21, 16, 23, 18, 16, 22, 17, 19, 23, 16, 20, 17, 22, 16, 21, 18, 23, 17, 20];
  HIGH.forEach((y, i) => { const x = 44 + (i + 1) * 96; top += `S${x - 40} ${y} ${x} ${y}`; });
  top += "C1210 8 1222 10 1228 15";
  LOW.forEach((y, i) => { const x = 1180 - (i + 1) * 56; under += `C${x + 46} ${y + 1} ${x + 36} ${y + 1} ${x + 30} ${y}S${x + 14} 15.5 ${x} 16`; });
  under += "C44 16 22 18 12 15";
  drift("atap", 1240, 26, top + under + "z");
  drift("kiri", 60, 22, "M0 22C4 12 14 13 20 8S38 0 48 6S59 16 60 22z");
  drift("kanan", 60, 22, "M0 22C2 13 8 8 18 7S34 9 40 13S56 14 60 22z");

  // Snow that falls behind it, and Grump, who would rather have none of it. One press stops it.
  const sky = make("div", { id: "langit" }), grump = make("button", { id: "topi", type: "button" }), word = make("span", {}), KEEP = "grumptype-salju";
  sky.setAttribute("aria-hidden", "true");
  for (const [count, small, big, dim] of [[20, 1.6, 3.2, .85], [34, .8, 1.7, .5]]) {
    const tile = make("canvas", { width: 1200, height: 1200 }), g = tile.getContext("2d"), layer = make("i", {});
    g.scale(2, 2);
    for (let i = 0; i < count; i++) {
      const x = 8 + Math.random() * 584, y = 8 + Math.random() * 584, r = small + Math.random() * (big - small), soft = g.createRadialGradient(x, y, 0, x, y, r * 1.5);
      soft.addColorStop(0, `rgba(255,255,255,${dim})`); soft.addColorStop(.55, `rgba(240,246,252,${dim * .8})`); soft.addColorStop(1, "rgba(240,246,252,0)");
      g.fillStyle = soft; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill();
    }
    layer.style.backgroundImage = `url(${tile.toDataURL()})`;
    sky.append(layer);
  }
  // The game loads first: until it is ready no snow falls.
  const loading = document.getElementById("loading");
  let snow = true;
  try { snow = localStorage.getItem(KEEP) !== "mati"; } catch {}
  const dress = () => {
    root.classList.toggle("turun", snow);
    root.classList.toggle("siap", loading.classList.contains("done"));
    word.textContent = snow ? "Grump nggak suka salju. Klik biar berhenti." : "Klik biar saljunya turun lagi.";
    grump.setAttribute("aria-label", word.textContent);
  };
  word.setAttribute("aria-hidden", "true");
  for (const face of ["senyum", "kesal"]) grump.append(make("img", { className: face, src: `natal-${face}.webp`, alt: "", width: 186, height: 251, draggable: false }));
  grump.append(word);
  grump.addEventListener("click", (e) => {
    snow = !snow;
    try { localStorage.setItem(KEEP, snow ? "turun" : "mati"); } catch {}
    dress();
    // After a click the keys belong to the game again; someone who came here by keyboard stays here.
    if (e.detail) board.focus({ preventScroll: true });
  });
  dress();
  new MutationObserver(dress).observe(loading, { attributeFilter: ["class"] });
  document.body.prepend(sky);
  laptop.prepend(grump);
  // A phone has no room for him up there: he sits on the leaderboard.
  document.getElementById("up").after(make("img", { id: "duduk", src: "natal-kesal.webp", alt: "", width: 186, height: 251, loading: "lazy" }));
})();
