// Tells our own server that this page is open, for the "online" number of the owner. No name, no account, and an id that is
// drawn anew each time the page opens.
(() => {
  "use strict";
  if (location.hostname !== "yeazka.github.io") return;
  const POST = "https://grumptype-statistik.grumpnotch.workers.dev/hadir", DAY = "grumptype-hadir";
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  const loading = document.getElementById("loading"), corners = document.getElementById("corners");
  let active = Date.now(), played = 0, there = false;
  // The corner buttons are only in the menu and at the score, so without them someone plays.
  const playing = () => loading.classList.contains("done") && corners.hidden;
  new MutationObserver(() => { if (playing()) played = Date.now(); }).observe(corners, { attributes: true, attributeFilter: ["hidden"] });

  async function say(di) {
    const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    let told = [];
    try { const kept = (localStorage.getItem(DAY) || "").split(" "); if (kept[0] === today) told = kept.slice(1); } catch { /* Then this device may count twice. */ }
    const hari = di === "pergi" ? [] : ["orang", ...(di === "main" ? ["pemain"] : [])].filter((what) => !told.includes(what));
    there = di !== "pergi";
    try {
      const answer = await fetch(POST, { method: "POST", body: JSON.stringify({ id, di, hari }), keepalive: true });
      if (answer.ok && hari.length) localStorage.setItem(DAY, [today, ...told, ...hari].join(" "));
    } catch { /* If it fails, nobody needs to know. */ }
  }
  function hello() {
    // A page left open on a desk is not a visitor.
    if (document.hidden || Date.now() - active > 300000) { if (there) say("pergi"); return; }
    say(playing() || Date.now() - played < 60000 ? "main" : "menu");
  }
  for (const kind of ["keydown", "pointerdown", "pointermove", "wheel", "touchmove"]) addEventListener(kind, () => {
    const back = !there && !document.hidden && Date.now() - active > 300000;
    active = Date.now();
    if (back) hello();
  }, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) active = Date.now(); hello(); });
  addEventListener("pagehide", () => { if (there) say("pergi"); });
  setInterval(hello, 60000);
  hello();
})();
