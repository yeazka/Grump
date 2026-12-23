// The page around the game: loads it with a bar, keeps the progress, and shows the link to Grump between rounds.
"use strict";
(() => {
  const el = (id) => document.getElementById(id);
  // web/bangun.py fills these in: the name changes with every version, so nobody plays an old copy.
  const GAME = "grumptype-7a1fa47f30.wasm", SIZE = 13229392;
  const KEY = "grumptype";
  const fingers = matchMedia("(pointer: coarse)").matches;

  // After a few rounds the player is asked for a review: at 5, once more at 15 after "Nanti saja", never again after sending.
  const COUNT = "grumptype-ulasan", POST = "https://grump-masukan.grumpnotch.workers.dev/feedback";
  // The address also has to be in connect-src of index.html.
  let plays = 0, askAt = 5, asking = 0;
  try {
    const kept = (localStorage.getItem(COUNT) || "").split(" ").map(Number);
    if (kept.length === 2 && kept.every(Number.isSafeInteger)) [plays, askAt] = kept;
  } catch { /* Then it counts from zero. */ }
  const keep = () => { try { localStorage.setItem(COUNT, `${plays} ${askAt}`); } catch { /* Forgotten after closing. */ } };
  // How many come and play, for the owner: a count per day and country on our own server, with nothing about the person.
  const seen = new Set();
  function count(what, first) {
    if (location.hostname !== "yeazka.github.io") return;
    if (what !== "round" && seen.has(what)) return;
    seen.add(what);
    const all = [what];
    try {
      if (first && !localStorage.getItem(`grumptype-${first}`)) {
        localStorage.setItem(`grumptype-${first}`, "1");
        all.push(first);
      }
    } catch { /* Then only the visit itself counts. */ }
    // As plain text it goes in one request. If it fails, nobody needs to know.
    fetch(POST.replace("feedback", "hit"), { method: "POST", body: JSON.stringify({ what: all }), keepalive: true }).catch(() => {});
  }
  count("visit", "visitor");
  function played() {
    count("round");
    plays++;
    keep();
    // The score gets its moment first; whoever starts the next round before that is asked after it.
    if (askAt && plays >= askAt) asking = setTimeout(() => {
      el("why").textContent = `Kamu sudah main ${plays} kali. Kasih bintang dan saranmu ya, biar gamenya makin seru!`;
      el("review").showModal();
      // Not on the first star: the space bar of someone still typing would pick it.
      el("review").focus();
    }, 2500);
  }
  el("review").onclose = () => {
    if (askAt) askAt = askAt === 5 ? 15 : 0;
    keep();
    canvas.focus();
  };
  el("later").onclick = el("back").onclick = () => el("review").close();
  el("stars").onchange = () => { el("problem").textContent = ""; };
  el("form").onsubmit = async (e) => {
    e.preventDefault();
    const star = document.querySelector("#stars input:checked")?.value, idea = el("idea").value.trim();
    if (!star) {
      el("problem").textContent = "Pilih bintangnya dulu ya.";
      document.querySelector("#stars input").focus();
      return;
    }
    el("problem").textContent = "";
    el("send").disabled = true;
    el("send").textContent = "Mengirim…";
    try {
      const answer = await fetch(POST, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: idea ? "idea" : "cheer", text: `GrumpType: ${star} dari 5 bintang${idea ? "\n" + idea : ""}`, contact: "" }),
        signal: AbortSignal.timeout(12000),
      });
      if (!answer.ok) throw answer.status;
      askAt = 0;
      keep();
      el("form").hidden = true;
      el("thanks").hidden = false;
      el("back").focus();
    } catch (status) {
      el("problem").textContent = status === 429 ? "Kirimanmu sudah banyak. Coba lagi sejam lagi ya!" : "Belum terkirim. Cek internetmu, terus coba lagi ya!";
    }
    el("send").disabled = false;
    el("send").textContent = "Kirim";
  };

  // Progress also lives with the Google account of whoever signed in on the website (../masuk.html): the server keeps the best of
  // every browser. Without a sign-in, or without internet, this browser's own copy is enough to play on.
  const SERVER = "https://grump-server.grumpnotch.workers.dev", SESSION = "grump-session", OWNER = "grumptype-akun";
  const read = (key) => { try { return localStorage.getItem(key) || ""; } catch { return ""; } };
  const write = (key, text) => { try { text ? localStorage.setItem(key, text) : localStorage.removeItem(key); } catch { /* Forgotten after closing. */ } };
  // Every number of the save only grows.
  const best = (a, b) => {
    const [x, y] = [a, b].map((text) => text.split(" ").filter(Boolean).map(Number));
    return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(x[i] || 0, y[i] || 0)).join(" ");
  };
  // `swapped`: the progress here was someone else's, and the game still has it in mind until it asks for the new one.
  let state = "", syncing = false, again = false, fresh = false, swapped = false, soon = 0;
  function show(next) {
    state = next;
    for (const link of document.querySelectorAll(".account")) {
      const [short, more] = { out: ["Login", " buat simpan progress"], busy: ["Menyimpan…"], saved: ["Progress tersimpan"], failed: ["Belum tersimpan", ", coba lagi"] }[state];
      // On a narrow screen only the first part shows.
      link.replaceChildren(short, Object.assign(document.createElement("span"), { textContent: more || "" }));
      link.href = state === "out" ? "../masuk.html?dari=grumptype" : "../masuk.html";
    }
  }
  async function sync() {
    if (syncing) { again = true; return; }
    const session = read(SESSION);
    if (!session) return show("out");
    syncing = true;
    show("busy");
    try {
      const owner = read(OWNER);
      const answer = await fetch(`${SERVER}/grumptype`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session}` },
        body: JSON.stringify({ save: read(KEY), ...(owner && { owner }) }),
        keepalive: true,
        signal: AbortSignal.timeout(10000),
      });
      // Signed out or changed to another account meanwhile: this answer is not for whoever plays now.
      if (read(SESSION) !== session) again = true;
      else if (answer.status === 401) {
        write(SESSION, "");
        write("grump-email", "");
        show("out");
      } else if (!answer.ok) throw answer.status;
      else {
        const mine = await answer.json(), other = Boolean(owner) && owner !== mine.owner, now = read(KEY);
        const next = other ? mine.save : best(now, mine.save);
        write(OWNER, mine.owner);
        if (next !== now) { write(KEY, next); fresh = true; }
        swapped = swapped || other;
        show("saved");
      }
    } catch { show("failed"); }
    syncing = false;
    if (again) { again = false; sync(); }
  }
  for (const link of document.querySelectorAll(".account")) link.addEventListener("click", (e) => {
    if (state !== "failed") return;
    e.preventDefault();
    sync();
  });
  addEventListener("online", () => state === "failed" && sync());
  addEventListener("storage", (e) => e.key === SESSION && sync());
  // The Back button can bring this page back as it was before the sign-in.
  addEventListener("pageshow", (e) => e.persisted && sync());
  sync();

  miniquad_add_plugin({
    name: "grumptype",
    version: 1,
    register_plugin(imports) {
      imports.env.grump_load = (to, room) => {
        let text = "";
        try { text = localStorage.getItem(KEY) || ""; } catch { /* Storage is blocked: start fresh. */ }
        const bytes = new TextEncoder().encode(text).slice(0, room);
        new Uint8Array(wasm_memory.buffer, to, bytes.length).set(bytes);
        return bytes.length;
      };
      imports.env.grump_store = (from, len) => {
        const text = new TextDecoder().decode(new Uint8Array(wasm_memory.buffer, from, len).slice());
        if (swapped) return;
        write(KEY, best(read(KEY), text));
        clearTimeout(soon);
        soon = setTimeout(sync, 600);
      };
      imports.env.grump_fresh = () => {
        if (!fresh) return 0;
        fresh = swapped = false;
        return 1;
      };
      // The game asks where it is and stays shut on another website, or in a frame of one.
      imports.env.grump_host = (to, room) => {
        const own = ["yeazka.github.io", "localhost", "127.0.0.1"].includes(location.hostname) && top === self;
        if (!own) {
          el("word").textContent = "GrumpType cuma bisa dimainkan di web Grump.";
          el("track").hidden = true;
          el("again").hidden = false;
          el("again").textContent = "Main di web Grump";
          el("again").onclick = () => window.open("https://yeazka.github.io/Grump/grumptype/", "_blank");
        }
        const bytes = new TextEncoder().encode(own ? location.hostname : "").slice(0, room);
        new Uint8Array(wasm_memory.buffer, to, bytes.length).set(bytes);
        return bytes.length;
      };
      imports.env.grump_ready = () => {
        el("loading").classList.add("done");
        canvas.focus();
      };
      imports.env.grump_front = (place) => {
        el("grump").hidden = el("small").hidden = el("safe").hidden = !place;
        clearTimeout(asking);
        if (place === 2) played();
        // The menu comes first, so 0 means someone started.
        if (!place) count("play", "player");
      };
      imports.env.grump_fingers = () => (fingers ? 1 : 0);
    },
  });

  // Keys go to the game wherever the page was clicked last, except on a button or link.
  addEventListener("keydown", (e) => {
    if (document.activeElement === document.body) canvas.focus();
    // Tab changes the language in the game; with Shift it still leaves the board.
    if (e.key === "Tab" && document.activeElement === canvas && !e.shiftKey) e.preventDefault();
  }, true);

  async function start() {
    el("again").hidden = true;
    el("track").hidden = false;
    el("word").textContent = "Sebentar, lagi nyiapin kapurnya";
    try {
      const answer = await fetch(GAME);
      if (!answer.ok) throw new Error(answer.status);
      const parts = [];
      let got = 0;
      for (const reader = answer.body.getReader(); ;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        el("bar").style.transform = `scaleX(${Math.min(got / SIZE, 1)})`;
      }
      el("word").textContent = "Dikit lagi, papannya dipasang";
      load(URL.createObjectURL(new Blob(parts, { type: "application/wasm" })));
    } catch (e) {
      console.error(e);
      el("word").textContent = "Gamenya gagal dimuat. Cek internetmu, terus coba lagi ya!";
      el("track").hidden = true;
      el("again").hidden = false;
    }
  }
  el("again").onclick = start;

  // Full screen shows the laptop's screen alone. Android turns itself with it; an iPhone has no such button, there turning it by hand does the same.
  if (document.documentElement.requestFullscreen) {
    el("full").onclick = () => el("screen").requestFullscreen().then(() => {
      canvas.focus();
      return fingers && screen.orientation?.lock?.("landscape");
    }).catch(() => {});
    el("small").onclick = () => document.exitFullscreen();
    document.onfullscreenchange = () => canvas.focus();
  } else el("full").hidden = true;
  // The site's typeface comes last, so a slow answer from Google never holds up the game.
  document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" }));
  start();
})();
