'use strict';
// Website demo only: the two pages Grump 2.0 has that this code base does not (Calendar, Calculator),
// the 2.0 page order, the visitor's language and the made-up sample content.
(() => {
  const ORDER = ['home', 'music', 'calendar', 'weather', 'todo', 'notes', 'timer', 'bookmarks', 'converter', 'calculator', 'water'];
  const isl = window.__island;
  const lang = () => {
    try { return parent.document.documentElement.lang.startsWith('id') ? 'id' : 'en'; } catch { return 'en'; }
  };
  const T = (id, en) => (lang() === 'id' ? id : en);

  // ----- the two pages -----
  const anchor = document.getElementById('v-bookmarks');
  const make = (name) => {
    const s = document.createElement('section');
    s.className = 'view grump-panel web-page';
    s.id = `v-${name}`;
    anchor.after(s);
    return s;
  };
  const calendar = make('calendar');
  const calculator = make('calculator');
  PAGE_OF.calendar = 'calendar'; PAGE_OF.calculator = 'calculator';
  SIZES.calendar = EXP_SIZE; SIZES.calculator = EXP_SIZE;
  pageList = () => ORDER.slice();

  let day = 0;
  const EVENTS = [
    ['Stand-up', '09:00', '#8b3cf6'],
    ['Design Meeting', '10:30', '#ec4899'],
    ['Product Meeting', '14:00', '#3b82f6'],
  ];
  function drawCalendar() {
    const date = new Date(Date.now() + day * 86400000);
    const locale = lang() === 'id' ? 'id-ID' : 'en-US';
    const events = day === 0 ? EVENTS : day === 1 ? EVENTS.slice(0, 1) : [];
    calendar.innerHTML = `<h3>${T('Kalender', 'Calendar')}</h3>
      <div class="cal-tile"><b>${date.toLocaleDateString(locale, { month: 'short', day: 'numeric' })}</b>
        <span>${date.toLocaleDateString(locale, { weekday: 'long' })}<br>${events.length ? `${events.length} ${T('acara', events.length > 1 ? 'events' : 'event')}` : T('Belum ada', 'No events')}</span>
        <button type="button" data-cal="today" aria-label="${T('Hari ini', 'Today')}">+</button></div>
      <p class="cal-up">${T('Mendatang', 'Upcoming')}</p>
      <button type="button" class="cal-arrow" style="left:305px" data-cal="-1" aria-label="${T('Hari sebelumnya', 'Previous day')}">‹</button>
      <button type="button" class="cal-arrow" style="left:336px" data-cal="1" aria-label="${T('Hari berikutnya', 'Next day')}">›</button>
      <ul>${events.map(([name, at, color]) => `<li style="--c:${color}"><b>${name}</b><span>${day === 1 ? `${T('Besok', 'Tomorrow')} · ` : ''}${at}</span></li>`).join('') || `<li class="none">${T('Belum ada rencana', 'Nothing planned')}</li>`}</ul>`;
  }
  calendar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cal]');
    if (!b) return;
    e.stopPropagation();
    day = b.dataset.cal === 'today' ? 0 : day + Number(b.dataset.cal);
    drawCalendar();
  });

  // ----- calculator -----
  let sum = '', copied = false;
  const KEYS = ['C', '←', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '( )', '0', ',', '='];
  function result() {
    // A small reader of sums: no eval, and "10%" after + or - means ten percent of what came before, as in the app.
    const tokens = sum.replace(/,/g, '.').match(/\d+\.?\d*|\.\d+|[+\-−×÷*/%()]/g) || [];
    let i = 0;
    const factor = () => {
      const t = tokens[i++];
      if (t === '-' || t === '−') return -factor();
      if (t === '(') { const v = expr(); i++; return v; }
      return t === undefined ? NaN : Number(t);
    };
    const term = () => {
      let v = factor(), percent = false;
      for (;;) {
        const t = tokens[i];
        if (t === '%') { i++; v /= 100; percent = true; } else if (t === '×' || t === '*') { i++; v *= factor(); percent = false; } else if (t === '÷' || t === '/') { i++; v /= factor(); percent = false; } else return { v, percent };
      }
    };
    const expr = () => {
      let v = term().v;
      while (tokens[i] === '+' || tokens[i] === '-' || tokens[i] === '−') {
        const minus = tokens[i++] !== '+';
        const next = term();
        const add = next.percent ? v * next.v : next.v;
        v = minus ? v - add : v + add;
      }
      return v;
    };
    let cut = sum;
    let value = expr();
    if (!Number.isFinite(value) && tokens.length > 1) { tokens.pop(); i = 0; value = expr(); cut = sum; }
    if (!cut) return '0';
    return Number.isFinite(value) ? String(Math.round(value * 1e8) / 1e8).replace('.', lang() === 'id' ? ',' : '.') : '0';
  }
  function press(k) {
    copied = false;
    if (k === 'C') sum = '';
    else if (k === '←') sum = sum.slice(0, -1);
    else if (k === '=') sum = result() === '0' ? '' : result();
    else if (k === '( )') sum += (sum.split('(').length > sum.split(')').length && /[\d)%]$/.test(sum)) ? ')' : '(';
    else if (sum.length < 28) sum += k;
    drawCalculator();
  }
  function drawCalculator() {
    calculator.innerHTML = `<h3>${T('Kalkulator', 'Calculator')}</h3>
      <output class="calc-sum">${sum}</output>
      <button type="button" class="calc-out" data-copy>${result()}</button>
      <p class="calc-hint">${copied ? T('Tersalin', 'Copied') : sum ? T('Klik hasil untuk salin', 'Click the answer to copy') : T('Klik di sini untuk mengetik', 'Click here to type')}</p>
      <div class="calc-keys">${KEYS.map((k) => `<button type="button" data-key="${k}" class="${k === '=' ? 'eq' : '÷×−+'.includes(k) ? 'op' : ''}">${k === ',' && lang() !== 'id' ? '.' : k}</button>`).join('')}</div>`;
  }
  calculator.tabIndex = 0;
  calculator.addEventListener('click', (e) => {
    const key = e.target.closest('[data-key]');
    if (key) { e.stopPropagation(); press(key.dataset.key); calculator.focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-copy]')) { navigator.clipboard?.writeText(result()).catch(() => {}); copied = true; drawCalculator(); }
    calculator.focus();
  });
  calculator.addEventListener('keydown', (e) => {
    const map = { Enter: '=', Backspace: '←', Escape: 'C', '*': '×', '/': '÷', '-': '−', '.': ',', '(': '( )', ')': '( )' };
    const k = map[e.key] || (/^[0-9+%,]$/.test(e.key) ? e.key : null);
    if (k) { e.preventDefault(); e.stopPropagation(); press(k); }
  });

  // ----- language and sample content -----
  let filled = '';
  function fill() {
    const l = lang();
    if (l === filled) return;
    filled = l;
    window.dynIsland.setSetting('language', l);
    // Sample tasks and a note in the visitor's language.
    const save = window.dynIsland.productivitySave.bind(window.dynIsland);
    save('clear-tasks');
    for (const text of l === 'id' ? ['Kirim tagihan', 'Telepon ibu', 'Minum air putih'] : ['Send the invoice', 'Call mom', 'Drink some water']) save('task', { text });
    window.dynIsland.productivityState().then((state) => {
      for (const n of [...state.notes]) save('delete-note', n.id);
      save('note', { text: l === 'id' ? 'Belanja\nTelur, roti, dan kopi' : 'Shopping\nEggs, bread and coffee' });
    });
    drawCalendar();
    drawCalculator();
  }
  fill();
  try { new MutationObserver(fill).observe(parent.document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch { /* not framed */ }

  // The pager's dots get names for the two new pages.
  let playing = false;
  const drawPager = renderPager;
  renderPager = () => {
    drawPager();
    // Arriving at the Music page with nothing playing: start the sample song.
    if (!playing && document.querySelector('#pager [data-p="music"].on')) { playing = true; setTimeout(() => window.dynIsland.mediaCmd('toggle'), 0); }
    for (const dot of document.querySelectorAll('#pager [data-p="calendar"], #pager [data-p="calculator"]')) {
      const name = dot.dataset.p === 'calendar' ? T('Kalender', 'Calendar') : T('Kalkulator', 'Calculator');
      dot.title = name; dot.setAttribute('aria-label', name);
    }
  };

  addEventListener('message', (e) => {
    if (e.source !== parent || e.origin !== location.origin || e.data?.type !== 'grump-demo') return;
    const mode = e.data.mode;
    if (mode === 'calendar' || mode === 'calculator' || mode === 'bookmarks' || mode === 'converter' || mode === 'weather') {
      isl.S.focusLock = true;
      isl.go(mode);
    }
  });
})();
