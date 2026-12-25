// The page around the game: loads it with a bar, keeps the progress, and shows the link to Grump between rounds.
"use strict";
(() => {
  const el = (id) => document.getElementById(id);
  // web/bangun.py fills these in: the name changes with every version, so nobody plays an old copy.
  const GAME = "grumptype-060799d7e7.wasm", SIZE = 13827204;
  // web/versi.py fills this in and writes the same into versi.json.
  const VERSION = "26029d7517";
  const KEY = "grumptype";
  const fingers = matchMedia("(pointer: coarse)").matches;

  // Ends a request that takes too long. Phones from before 2022 do not know AbortSignal.timeout.
  const giveUp = (ms) => { const end = new AbortController(); setTimeout(() => end.abort(), ms); return end.signal; };

  // iPhones before iOS 15.4 have no dialogs: without this the game never got past its loading bar there.
  for (const box of document.querySelectorAll("dialog")) if (!box.showModal) {
    box.classList.add("plain");
    Object.defineProperty(box, "open", { get: () => box.hasAttribute("open") });
    box.showModal = () => box.setAttribute("open", "");
    box.close = () => {
      if (!box.open) return;
      box.removeAttribute("open");
      box.onclose?.();
    };
  }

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
  function count(what, first, more) {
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
    fetch(POST.replace("feedback", "hit"), { method: "POST", body: JSON.stringify({ what: all, ...more }), keepalive: true }).catch(() => {});
  }
  // A page that loaded a newer version by itself (see `turn`) is not another visit.
  const RENEWED = "grumptype-baru";
  let renewed = false;
  try { renewed = Boolean(sessionStorage.getItem(RENEWED)); sessionStorage.removeItem(RENEWED); } catch { /* Then it counts. */ }
  if (!renewed) count("visit", "visitor");
  // `outcome` is the level, below zero if it was not passed.
  function played(outcome) {
    count("round", "", outcome ? { level: Math.abs(outcome), lolos: outcome > 0 } : {});
    plays++;
    keep();
    // The score gets its moment first; whoever starts the next round before that is asked after it.
    if (askAt && plays >= askAt) asking = setTimeout(() => {
      // Not over the QRIS: the next round asks again.
      if (support.open) return;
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
        signal: giveUp(12000),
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
  const SERVER = "https://grump-server.grumpnotch.workers.dev", SESSION = "grump-session", OWNER = "grumptype-akun", NAME = "grumptype-nama", GUEST = "grumptype-tamu", SPARE = "grumptype-cadangan", THEME = "grumptype-tema", LANG = "grumptype-bahasa", TUNE = "grumptype-setelan";
  const read = (key) => { try { return localStorage.getItem(key) || ""; } catch { return ""; } };
  const write = (key, text) => { try { text ? localStorage.setItem(key, text) : localStorage.removeItem(key); } catch { /* Forgotten after closing. */ } };
  // Every number of the save only grows.
  const best = (a, b) => {
    const [x, y] = [a, b].map((text) => text.split(" ").filter(Boolean).map(Number));
    return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(x[i] || 0, y[i] || 0)).join(" ");
  };
  // `swapped`: the progress here was someone else's, and the game still has it in mind until it asks for the new one.
  let state = "", syncing = false, again = false, fresh = false, swapped = false, soon = 0;
  // A phone's bar has room for one word.
  const narrow = matchMedia("(max-width: 600px)");
  narrow.onchange = () => state && show(state);
  function show(next) {
    state = next;
    for (const link of document.querySelectorAll(".account")) {
      const [short, more] = { out: ["Login", " buat simpan progress"], busy: ["Menyimpan…"], saved: ["Account"], failed: ["Belum tersimpan", ", coba lagi"] }[state];
      const word = narrow.matches && { busy: "Sebentar…", failed: "Coba lagi" }[state];
      // On a narrow screen only the first part shows.
      link.querySelector("b").textContent = word || short;
      link.querySelector("span").textContent = (!word && more) || "";
      link.dataset.state = state;
      link.href = state === "out" ? "../masuk.html?dari=grumptype" : "../masuk.html";
    }
  }
  const reach = (path, options) => fetch(SERVER + path, { ...options, signal: giveUp(10000) });
  const ask = (path, body, session) => reach(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(session && { Authorization: `Bearer ${session}` }) },
    body: JSON.stringify(body),
    keepalive: true,
  });
  // `me`: the player's own line on the leaderboard, null without one.
  let me = null;
  async function known(line) {
    me = line;
    if (me) {
      write(NAME, me.name);
      if (missing) { missing = false; who.close(); }
    }
    else if (read(NAME)) {
      // Typed without internet, or run out after a long time: ask for it again before bothering the player.
      const problem = await claim(read(NAME));
      if (problem && problem !== "net") {
        write(NAME, "");
        askName(problem);
      } else if (!problem) again = true;
    } else askName();
    drawBoard();
  }
  /** Takes a username. Gives back what is wrong with it: "taken", "bad", "often", "net", or nothing. */
  async function claim(name) {
    const session = read(SESSION);
    if (!session && !read(GUEST)) write(GUEST, btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
    try {
      const answer = await ask("/grumptype/name", { name, ...(!session && { guest: read(GUEST) }) }, session);
      if (!answer.ok) return { 400: "bad", 409: "taken", 429: "often" }[answer.status] || "net";
      me = (await answer.json()).me;
      write(NAME, me.name);
      return "";
    } catch { return "net"; }
  }
  async function sync() {
    if (syncing) { again = true; return; }
    again = false;
    const session = read(SESSION), guest = read(GUEST);
    if (!session) {
      show("out");
      // Signed out: the name went with the account.
      if (!guest && read(OWNER)) write(NAME, "");
      if (!guest) {
        // The board does not wait for the name.
        loadBoard();
        await known(null);
        if (again) { again = false; sync(); }
        return;
      }
    }
    syncing = true;
    if (session) show("busy");
    try {
      const owner = read(OWNER);
      const answer = await ask("/grumptype", { save: read(KEY), ...(session && owner && { owner }), ...(guest && { guest }) }, session);
      // Signed out or changed to another account meanwhile: this answer is not for whoever plays now.
      if (read(SESSION) !== session) again = true;
      else if (!session) {
        if (!answer.ok) throw answer.status;
        await known((await answer.json()).me);
      }
      else if (answer.status === 401) {
        write(SESSION, "");
        write("grump-email", "");
        again = true;
      } else if (!answer.ok) throw answer.status;
      else {
        const mine = await answer.json(), other = Boolean(owner) && owner !== mine.owner, now = read(KEY);
        let next = other ? mine.save : best(now, mine.save);
        // Progress put aside when a guest took over this browser (see below) comes back to its account.
        const [whose, spare] = read(SPARE).split("|");
        if (whose === mine.owner) {
          next = best(next, spare);
          write(SPARE, "");
          if (best(mine.save, spare) !== best(mine.save, "")) again = true;
        }
        write(OWNER, mine.owner);
        // The guest's name went along to the account, if it had none yet.
        write(GUEST, "");
        if (other && !mine.me) write(NAME, "");
        if (next !== now) { write(KEY, next); fresh = true; }
        swapped = swapped || other;
        show("saved");
        await known(mine.me);
      }
    } catch {
      if (session) show("failed");
      // Without internet a name is still asked for; it is checked later.
      if (!read(NAME)) askName();
    }
    loadBoard();
    syncing = false;
    if (again) { again = false; sync(); }
  }
  for (const link of document.querySelectorAll(".account")) link.addEventListener("click", (e) => {
    if (state !== "failed") return;
    e.preventDefault();
    sync();
  });
  addEventListener("online", () => sync());
  addEventListener("storage", (e) => e.key === SESSION && sync());
  // The Back button can bring this page back as it was before the sign-in.
  addEventListener("pageshow", (e) => e.persisted && sync());

  // Whoever has no username is asked for one in the menu, before a round.
  const who = el("who"), support = el("support");
  let place = 0, missing = false, changing = false;
  const PROBLEMS = { bad: "Nama itu nggak bisa dipakai. Coba yang lain ya.", taken: "Nama itu sudah dipakai orang lain. Coba yang lain ya.", often: "Kamu sudah sering ganti nama. Coba lagi sejam lagi ya." };
  function askName(problem = "", change = false) {
    [missing, changing] = [!change, change];
    el("name-problem").textContent = PROBLEMS[problem] || "";
    openName();
  }
  function openName() {
    if (who.open || support.open || !(missing || changing) || (missing && place !== 1)) return;
    el("who-google").hidden = Boolean(read(SESSION)) || changing;
    el("who-title").textContent = changing ? "Ganti username" : "Mau main pakai nama apa?";
    el("name-later").hidden = !changing;
    el("name-go").textContent = changing ? "Simpan" : "Main";
    el("name").value = changing ? read(NAME) : "";
    who.showModal();
    el("name").focus();
  }
  who.oncancel = (e) => { if (missing) e.preventDefault(); };
  // Some browsers let a second Esc through.
  who.onclose = () => { changing = false; if (missing) openName(); else canvas.focus({ preventScroll: true }); };
  el("name-later").onclick = () => who.close();
  el("name").oninput = () => { el("name-problem").textContent = ""; el("name").removeAttribute("aria-invalid"); };
  el("who-form").onsubmit = async (e) => {
    e.preventDefault();
    const name = el("name").value.trim(), go = el("name-go"), say = go.textContent;
    const wrong = (text) => {
      el("name-problem").textContent = text;
      el("name").setAttribute("aria-invalid", "true");
      el("name").focus();
    };
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return wrong("Pakai 3 sampai 16 huruf, angka, atau garis bawah ya.");
    go.disabled = true;
    go.textContent = "Sebentar…";
    // The progress here may belong to an account that signed out: it is put aside for it, and the guest starts fresh.
    if (!read(SESSION) && read(OWNER)) {
      write(SPARE, `${read(OWNER)}|${read(KEY)}`);
      for (const key of [OWNER, KEY, GUEST]) write(key, "");
      fresh = swapped = true;
    }
    const problem = await claim(name);
    go.disabled = false;
    go.textContent = say;
    if (problem && (problem !== "net" || changing)) return wrong(PROBLEMS[problem] || "Belum tersambung. Cek internetmu, terus coba lagi ya!");
    write(NAME, name);
    missing = changing = false;
    who.close();
    sync();
  };

  // The leaderboard under the laptop.
  let list = null, all = false, boardFailed = false, players = 0, page = 1;
  const PAGE = 50, pages = new Map(), track = el("pages");
  const digits = new Intl.NumberFormat("id-ID");
  const places = (() => { try { return new Intl.DisplayNames(["id"], { type: "region" }); } catch { return null; } })();
  /** The flag and the name of a country. Windows has no flags of its own, so they are pictures. */
  function country(code) {
    if (!/^[A-Z]{2}$/.test(code || "")) return ["\u2013"];
    let name = code;
    try { name = places?.of(code) || code; } catch { /* The code will do. */ }
    const flag = Object.assign(document.createElement("img"), { src: `bendera/${code.toLowerCase()}.svg`, alt: name, title: name, width: 28, height: 21, loading: "lazy" });
    flag.onerror = () => flag.remove();
    const label = Object.assign(document.createElement("span"), { textContent: name });
    label.setAttribute("aria-hidden", "true");
    return [flag, label];
  }
  function row(line, className = "") {
    const tr = document.createElement("tr");
    if (className) tr.className = className;
    const cells = line ? [[Object.assign(document.createElement("span"), { className: "place", textContent: line.rank })], [line.name], country(line.country), [line.level], [line.wpm], [digits.format(line.score)]] : Array(6).fill([]);
    for (const cell of cells) {
      const td = document.createElement("td");
      td.append(...cell);
      tr.append(td);
    }
    return tr;
  }
  const ranked = (line) => row(line, [["", "gold", "silver", "bronze"][line.rank], me && line.name === me.name && "mine"].filter(Boolean).join(" "));
  /** Every rank, 50 to a page, side by side. Only the page in view and the ones beside it are loaded. */
  function drawPages() {
    track.hidden = el("turner").hidden = !all;
    if (!all) return;
    const count = Math.max(1, Math.ceil(players / PAGE)), head = el("rows").parentElement.tHead;
    while (track.children.length > count) track.lastElementChild.remove();
    while (track.children.length < count) {
      const table = document.createElement("table");
      table.append(head.cloneNode(true), document.createElement("tbody"));
      track.append(table);
    }
    page = Math.min(page, count);
    [...track.children].forEach((table, i) => {
      const near = Math.abs(i + 1 - page) < 2, lines = pages.get(i + 1);
      table.inert = i + 1 !== page;
      if (near) table.tBodies[0].replaceChildren(...(lines ? lines.map(ranked) : Array.from({ length: 5 }, () => row(null, "wait"))));
      else table.tBodies[0].replaceChildren();
    });
    const first = (page - 1) * PAGE + 1;
    el("range").textContent = `${digits.format(first)}\u2013${digits.format(Math.min(first + PAGE - 1, players))} dari ${digits.format(players)}`;
    el("before").disabled = page === 1;
    el("after").disabled = page === count;
    fitPages();
  }
  // As tall as the page in view: the last one is often short.
  const fitPages = () => { if (all) track.style.height = `${track.children[page - 1].offsetHeight}px`; };
  const turnTo = (to) => track.scrollTo({ left: track.children[to - 1].offsetLeft - track.children[0].offsetLeft, behavior: calm.matches ? "auto" : "smooth" });
  /** After a swipe or a button: the next 50 are read from their first line. */
  function turned() {
    const now = Math.round(track.scrollLeft / (track.clientWidth + 24)) + 1;
    if (!all || now === page) return;
    page = now;
    drawBoard();
    loadBoard(page);
    if (el("turner").getBoundingClientRect().top <= 0) scrollBy({ top: el("you").getBoundingClientRect().bottom + 14, behavior: "instant" });
  }
  function drawBoard() {
    const name = read(NAME), rows = [], shown = (list || []).slice(0, 10);
    if (!list && !boardFailed) for (let i = 0; i < 5; i++) rows.push(row(null, "wait"));
    for (const line of shown) rows.push(ranked(line));
    if (list && me?.rank && !shown.some((line) => line.name === me.name)) rows.push(row(null, "gap"), row(me, "mine apart"));
    el("rows").replaceChildren(...rows);
    el("rows").parentElement.hidden = all || !rows.length;
    drawPages();
    el("live").hidden = !list || boardFailed;
    el("board-note").textContent = boardFailed && !(all ? pages.has(page) : list) ? "Leaderboardnya belum bisa dimuat. Cek internetmu, terus coba lagi ya!" : list && !list.length ? "Belum ada yang masuk. Selesaikan satu ronde buat jadi yang pertama." : "";
    el("more").hidden = boardFailed && !list ? false : !list || players <= 10;
    el("more").textContent = !list ? "Coba lagi" : all ? "Lihat 10 besar" : `Lihat semua ${digits.format(players)} pemain`;
    const change = Object.assign(document.createElement("button"), { type: "button", textContent: "Ganti nama", onclick: () => askName("", true) });
    el("you").replaceChildren(...(!name ? ["Total skor terbaik dari semua level."] : [me?.rank ? `Kamu di nomor ${me.rank} sebagai ${name}.` : `Kamu main sebagai ${name}. Selesaikan satu ronde buat masuk.`, " ", change]));
  }
  async function loadBoard(which = all ? page : 1) {
    try {
      const answer = await reach(`/grumptype/board${which > 1 ? `?page=${which}` : ""}`);
      if (!answer.ok) throw answer.status;
      const got = await answer.json();
      players = got.players;
      pages.set(which, got.entries);
      if (which === 1) list = got.entries;
      boardFailed = false;
    } catch { boardFailed = true; }
    drawBoard();
    if (!all || boardFailed || which !== page) return;
    for (const beside of [page + 1, page - 1]) if (beside > 0 && beside <= track.children.length && !pages.has(beside)) loadBoard(beside);
  }
  el("more").onclick = () => {
    if (list) {
      all = !all;
      page = 1;
      drawBoard();
      track.scrollLeft = 0;
      if (all) loadBoard();
      else if (el("you").getBoundingClientRect().top < 0) slide(el("board"));
    } else { boardFailed = false; drawBoard(); loadBoard(); }
  };
  el("before").onclick = () => turnTo(page - 1);
  el("after").onclick = () => turnTo(page + 1);
  let resting = 0;
  if ("onscrollend" in window) track.addEventListener("scrollend", turned);
  else track.addEventListener("scroll", () => { clearTimeout(resting); resting = setTimeout(turned, 140); }, { passive: true });
  addEventListener("resize", fitPages);
  for (const it of document.querySelectorAll(".give")) it.onclick = () => { support.showModal(); support.focus(); };
  el("support-close").onclick = () => support.close();
  support.onclick = (e) => {
    const box = support.getBoundingClientRect();
    if (e.target === support && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)) support.close();
  };
  // The name may have been waiting behind it.
  support.onclose = () => { openName(); if (!who.open) canvas.focus({ preventScroll: true }); };

  // Live while someone is looking at it.
  let watched = false;
  new IntersectionObserver((entries) => { watched = entries[entries.length - 1].isIntersecting; }).observe(el("sheet"));
  setInterval(() => { if (watched && document.visibilityState === "visible" && list) loadBoard(); }, 20000);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const slide = (to) => to.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth", block: "start" });
  for (const link of document.querySelectorAll(".rank")) link.addEventListener("click", async (e) => {
    e.preventDefault();
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    slide(el("board"));
    el("board-title").focus({ preventScroll: true });
    loadBoard();
  });
  el("up").onclick = (e) => { e.preventDefault(); slide(el("laptop")); canvas.focus({ preventScroll: true }); };
  // The engine keeps the wheel for itself, but here it scrolls to the leaderboard.
  addEventListener("wheel", (e) => e.target === canvas && e.stopImmediatePropagation(), { capture: true, passive: true });

  drawBoard();
  sync();


  // The line to another player, and what came in since the game last looked. "buka" and "tutup" say that it opened or broke.
  const ROOMS = "wss://grumptype-ruang.grumpnotch.workers.dev";
  let line = null, inbox = [], invited = (new URLSearchParams(location.search).get("main") || "").toLowerCase();
  if (!/^[bcdfghjkmnpqrstvwxyz]{4}$/.test(invited)) invited = "";
  if (location.search.includes("main=")) history.replaceState(null, "", location.pathname + location.hash);
  function openLine(path) {
    const old = line;
    line = null;
    inbox = [];
    old?.close();
    if (!path) return;
    let ws;
    try { ws = new WebSocket(ROOMS + path); } catch { inbox.push("tutup"); return; }
    line = ws;
    const late = setTimeout(() => ws.readyState === 0 && ws.close(), 10000), beat = setInterval(() => ws.readyState === 1 && ws.send("ping"), 25000);
    ws.onopen = () => { if (line === ws) inbox.push("buka"); };
    ws.onmessage = ({ data }) => {
      if (line !== ws || typeof data !== "string" || data === "pong") return;
      // Of the other's numbers only the newest matter, for a page that was hidden.
      if (data.startsWith("s ") && inbox.at(-1)?.startsWith("s ")) inbox.pop();
      inbox.push(data);
    };
    ws.onclose = () => {
      clearTimeout(late);
      clearInterval(beat);
      if (line !== ws) return;
      line = null;
      inbox.push("tutup");
    };
  }
  /** A link that leads straight to the room: into the phone's own share sheet, or copied. */
  async function share(code) {
    const url = `${location.origin}${location.pathname}?main=${code}`;
    try {
      if (fingers && navigator.share) {
        await navigator.share({ title: "GrumpType", text: `Main GrumpType bareng aku yuk! Kodenya ${code.toUpperCase()}`, url });
        return;
      }
    } catch (e) { if (e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); inbox.push("salin 1"); } catch { inbox.push("salin 0"); }
  }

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
      // The chosen theme, language and sounds stay on this device, apart from the progress.
      imports.env.grump_chosen = () => parseInt(read(THEME), 10) || 0;
      imports.env.grump_choose = (theme) => write(THEME, theme ? String(theme) : "");
      imports.env.grump_spoken = () => parseInt(read(LANG), 10) || 0;
      imports.env.grump_speak = (lang) => write(LANG, lang ? String(lang) : "");
      imports.env.grump_tuned = () => parseInt(read(TUNE), 10) || 0;
      imports.env.grump_tune = (number) => write(TUNE, String(number));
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
        if (!who.open && !support.open) canvas.focus({ preventScroll: true });
      };
      imports.env.grump_front = (now, outcome) => {
        place = now;
        still = Date.now();
        // In the setting, at a gift and with someone else the game has the whole picture.
        el("corners").hidden = el("safe").hidden = !place || place > 2;
        openName();
        clearTimeout(asking);
        if (place === 2) played(outcome);
        // The menu comes first, so 0 means someone started.
        if (!place) count("play", "player");
      };
      imports.env.grump_fingers = () => (fingers ? 1 : 0);
      imports.env.grump_upright = () => (document.documentElement.classList.contains("upright") ? 1 : 0);
      imports.env.grump_keyboard = (wanted) => { if (!wanted) typed.blur(); };

      // Rounds for two: src/duel.rs talks to web/ruang through here.
      const take = (from, len) => new TextDecoder().decode(new Uint8Array(wasm_memory.buffer, from, len).slice());
      const give = (text, to, room) => {
        const bytes = new TextEncoder().encode(text);
        if (bytes.length > room) return 0;
        new Uint8Array(wasm_memory.buffer, to, bytes.length).set(bytes);
        return bytes.length;
      };
      // Whoever comes by a link chooses a username first.
      imports.env.grump_invited = (to, room) => {
        if (!invited || missing || who.open || support.open) return 0;
        const code = invited;
        invited = "";
        return give(code, to, room);
      };
      imports.env.grump_net_open = (from, len) => openLine(take(from, len));
      imports.env.grump_net_close = () => { openLine(""); };
      imports.env.grump_net_send = (from, len) => {
        const text = take(from, len);
        if (line?.readyState === 1) line.send(text.startsWith("halo ") ? `${text} ${read(NAME) || "Pemain"}` : text);
      };
      imports.env.grump_net_read = (to, room) => (inbox.length ? give(inbox.shift(), to, room) : 0);
      imports.env.grump_share = (from, len) => share(take(from, len));
    },
  });

  // A page left open looks for a newer version now and then, and loads it at a quiet moment: never in a round, in a window that is
  // open, or while the progress is on its way.
  const TRIED = "grumptype-versi";
  let newer = null, still = Date.now(), turning = false;
  async function look() {
    if (!VERSION || newer) return;
    try {
      const answer = await fetch(`versi.json?t=${Date.now()}`, { cache: "no-store", signal: giveUp(10000) });
      const { versi, mulai } = await answer.json();
      // Once per version: if the old files come back all the same, the page stays as it is.
      if (versi && versi !== VERSION && sessionStorage.getItem(TRIED) !== versi) newer = { versi, from: Date.parse(mulai) || 0 };
    } catch { /* No internet, or no storage: later. */ }
  }
  async function turn() {
    const quiet = () => (place === 1 || place === 2) && Date.now() - still > (document.hidden ? 0 : scrollY > 200 ? 60000 : 8000) && !document.querySelector("dialog[open]") && !syncing && !swapped && !line;
    if (!newer || turning || Date.now() < newer.from || !quiet()) return;
    turning = true;
    try {
      // The browser may keep the old files for ten minutes, so they are fetched past its cache first.
      const files = await Promise.all(["./", "main.js", "halaman.css", "kaca.js", "mesin.js"].map((file) => fetch(file, { cache: "reload", signal: giveUp(15000) })));
      if (files.every((file) => file.ok) && quiet()) {
        sessionStorage.setItem(TRIED, newer.versi);
        sessionStorage.setItem(RENEWED, "1");
        location.reload();
        return;
      }
    } catch { /* Tried again at the next look. */ }
    turning = false;
  }
  setInterval(look, 120000);
  setInterval(turn, 2000);
  document.addEventListener("visibilitychange", () => document.hidden || look());
  for (const kind of ["keydown", "pointerdown", "wheel", "touchmove"]) addEventListener(kind, () => { still = Date.now(); }, { capture: true, passive: true });

  // An upright phone types with its own keyboard, into a field nobody sees. Browsers only bring a keyboard up during a touch,
  // so the page asks the game right then whether this touch leads to typing.
  const typed = el("typed"), root = document.documentElement, eye = window.visualViewport;
  const isUpright = () => fingers && (screen.orientation?.type ? screen.orientation.type.startsWith("portrait") : "orientation" in window ? window.orientation % 180 === 0 : matchMedia("(orientation: portrait)").matches);
  let before = "", highest = 0, lifted = false;
  const engine = () => (typeof wasm_exports === "object" && wasm_exports?.grumptype_types ? wasm_exports : null);
  /** The game gets what the keyboard leaves. */
  function fitScreen() {
    if (eye) {
      root.style.setProperty("--seen", `${eye.height}px`);
      root.style.setProperty("--seen-top", `${eye.offsetTop}px`);
      highest = Math.max(highest, eye.height);
      // Put away with the phone's Back button: the field keeps the focus, but nobody can type.
      if (root.classList.contains("typing")) {
        if (eye.height < highest - 120) lifted = true;
        else if (lifted) typed.blur();
      }
    }
    if (engine()) window.onresize?.();
  }
  function turnPhone() {
    const upright = isUpright();
    if (upright !== root.classList.contains("upright")) {
      root.classList.toggle("upright", upright);
      typed.hidden = !upright;
      [highest, lifted] = [0, false];
      if (!upright) stopTyping();
    }
    fitScreen();
  }
  function stopTyping() {
    lifted = false;
    if (document.activeElement === typed) typed.blur();
    if (!root.classList.contains("typing")) return;
    root.classList.remove("typing");
    engine()?.grumptype_away();
    scrollTo(0, 0);
    if (engine()) window.onresize?.();
  }
  turnPhone();
  eye?.addEventListener("resize", fitScreen);
  eye?.addEventListener("scroll", fitScreen);
  addEventListener("resize", turnPhone);
  screen.orientation?.addEventListener?.("change", turnPhone);
  addEventListener("orientationchange", () => setTimeout(turnPhone, 60));
  // The touch must not take the focus from the field, or the keyboard would jump.
  el("screen").addEventListener("mousedown", (e) => { if (root.classList.contains("typing")) e.preventDefault(); });
  el("screen").addEventListener("touchmove", (e) => { if (root.classList.contains("typing") && e.cancelable) e.preventDefault(); }, { passive: false });
  el("screen").addEventListener("click", (e) => {
    const game = engine(), box = canvas.getBoundingClientRect();
    if (!game || !root.classList.contains("upright") || e.target.closest("a, button, #loading:not(.done)")) return;
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    if (y > box.height) return;
    const types = game.grumptype_types(x / box.width, y / box.height);
    if (types) { typed.focus({ preventScroll: true }); before = typed.value = ""; }
    // The engine counts in real pixels: a finger that comes down and goes up again.
    const [across, down] = [x * canvas.width / box.width, y * canvas.height / box.height];
    game.touch(10, 7, across, down);
    game.touch(12, 7, across, down);
    // The game sees the touch in its next picture, and only then may the screen change its shape.
    if (types) requestAnimationFrame(() => requestAnimationFrame(() => {
      if (document.activeElement !== typed || root.classList.contains("typing")) return;
      root.classList.add("typing");
      fitScreen();
    }));
  });
  // In the menu a finger pulls the levels along. Up and down still moves the page.
  let pull = null;
  const send = (kind, touch) => {
    const game = engine(), box = canvas.getBoundingClientRect();
    game?.touch(kind, 8, (touch.x - box.left) * canvas.width / box.width, (touch.y - box.top) * canvas.height / box.height);
  };
  const spot = (e) => ({ x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY });
  el("screen").addEventListener("touchstart", (e) => {
    pull = root.classList.contains("upright") && place === 1 && e.touches.length === 1 && !e.target.closest("a, button") ? { from: spot(e), on: false } : null;
  }, { passive: true });
  el("screen").addEventListener("touchmove", (e) => {
    if (!pull) return;
    const now = spot(e), [x, y] = [Math.abs(now.x - pull.from.x), Math.abs(now.y - pull.from.y)];
    if (!pull.on) {
      if (y > 10 && y >= x) { pull = null; return; }
      if (x < 8 || !e.cancelable) return;
      pull.on = true;
      send(10, pull.from);
    }
    e.preventDefault();
    send(11, now);
  }, { passive: false });
  for (const kind of ["touchend", "touchcancel"]) el("screen").addEventListener(kind, (e) => {
    if (pull?.on) send(12, spot(e));
    pull = null;
  });
  typed.onblur = () => setTimeout(() => { if (document.activeElement !== typed) stopTyping(); }, 120);
  typed.addEventListener("input", () => {
    const now = typed.value, game = engine();
    // Only what came on top counts: a keyboard that corrects an earlier word types nothing.
    const more = now.length > before.length ? [...now.slice(before.length)] : [];
    const keys = more.filter((c) => /[a-z ]/i.test(c));
    before = now;
    if (game && keys.length) {
      game.key_press(keys[0].toLowerCase().charCodeAt(0));
      // A whole word at once was swiped or picked from a list.
      if (keys.filter((c) => c !== " ").length > 1) game.key_press("~".charCodeAt(0));
    }
    // Emptied now and then, between two words, as some keyboards lose their place otherwise.
    if (now.length > 80 && now.endsWith(" ")) before = typed.value = "";
  });
  typed.addEventListener("keydown", (e) => {
    const code = { Enter: 257, Escape: 256 }[e.key], game = engine();
    if (!code || !game) return;
    e.preventDefault();
    game.key_down(code, 0, false);
    requestAnimationFrame(() => requestAnimationFrame(() => game.key_up(code, 0)));
  });

  // Keys go to the game wherever the page was clicked last, except on a button or link.
  addEventListener("keydown", (e) => {
    if (document.activeElement === document.body) canvas.focus({ preventScroll: true });
    // Typing brings the game back into view.
    if (document.activeElement === canvas && scrollY > 120 && !e.ctrlKey && !e.metaKey && !e.altKey) scrollTo(0, 0);
    // Tab changes the language in the game; with Shift it still leaves the board.
    if (e.key === "Tab" && document.activeElement === canvas && !e.shiftKey) e.preventDefault();
  }, true);

  async function start() {
    el("again").hidden = true;
    el("track").hidden = false;
    el("word").textContent = renewed ? "Ada versi baru, lagi dipasang" : "Sebentar, lagi nyiapin kapurnya";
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
