// The account button in the top right corner. It stands in for the "Login" link while this browser holds a sign-in.
(function () {
  var SERVER = 'https://grump-server.grumpnotch.workers.dev';
  var words = { id: { me: 'Akunmu', profile: 'Lihat profil', out: 'Keluar' }, en: { me: 'Your account', profile: 'View profile', out: 'Sign out' } };
  var read = function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } };
  var css = '.akun{flex:none;text-shadow:none}.akun-box{position:relative}'
    + '.akun summary{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#f57a12;color:#1d0c00;font-weight:800;font-size:17px;cursor:pointer;list-style:none;box-shadow:inset 0 0 0 2px rgba(255,255,255,.65)}'
    + '.akun summary::-webkit-details-marker{display:none}'
    + '.akun summary:focus-visible,.akun-menu a:focus-visible,.akun-menu button:focus-visible{outline:2px solid #f57a12;outline-offset:2px}'
    + '.akun-menu{position:absolute;top:52px;right:0;z-index:60;width:240px;padding:8px;border-radius:18px;background:#fff;color:#141518;text-align:left;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 8px 8px rgba(0,0,0,.08),0 24px 40px -12px rgba(0,0,0,.45)}'
    + '.akun-menu p{margin:0;padding:8px 12px 10px;font-size:13px;line-height:1.45;overflow-wrap:anywhere;border-bottom:1px solid #e4e5e9;color:#141518}'
    + '.akun-menu a,.akun-menu button{display:flex;align-items:center;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:10px;background:transparent;color:#141518;font:inherit;font-size:14px;font-weight:700;text-decoration:none;cursor:pointer}'
    + '.akun-menu a:hover,.akun-menu button:hover{background:#f2f2f4}'
    + '.akun{display:flex;align-items:center;gap:8px}'
    + '.akun-plan{padding:3px 10px;border-radius:999px;font-size:12px;line-height:1.5;font-weight:800;white-space:nowrap}'
    + '.akun-plan.pro{background:#6d3fd1;color:#fff}'
    + '.akun-plan.ultra{background:#f57a12;color:#1d0c00}'
    + '[data-login][hidden]{display:none!important}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function render() {
    var link = document.querySelector('[data-login]');
    if (!link) return;
    var old = document.querySelector('.akun');
    if (old) old.remove();
    var session = read('grump-session');
    link.hidden = !!session;
    if (!session) return;
    var email = read('grump-email') || '';
    var t = words[document.documentElement.lang === 'id' ? 'id' : 'en'];
    var wrap = document.createElement('div');
    wrap.className = 'akun';
    var box = document.createElement('details');
    box.className = 'akun-box';
    box.innerHTML = '<summary></summary><div class="akun-menu"><p></p><a href="masuk.html"></a><button type="button"></button></div>';
    var plan = { cranky: 'Pro', pro: 'Ultra' }[read('grump-plan')];
    if (plan) {
      var label = document.createElement('span');
      label.className = 'akun-plan ' + plan.toLowerCase();
      label.textContent = plan;
      wrap.prepend(label);
    }
    box.querySelector('summary').textContent = (email[0] || 'G').toUpperCase();
    box.querySelector('summary').setAttribute('aria-label', t.me);
    box.querySelector('p').textContent = email.replace('@', '\u200B@') || t.me;
    box.querySelector('a').textContent = t.profile;
    var out = box.querySelector('button');
    out.textContent = t.out;
    out.addEventListener('click', function () {
      fetch(SERVER + '/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + session }, keepalive: true }).catch(function () {});
      try { localStorage.removeItem('grump-session'); localStorage.removeItem('grump-email'); localStorage.removeItem('grump-plan'); } catch (e) { /* storage is off */ }
      render();
      dispatchEvent(new Event('grump-signout'));
    });
    wrap.appendChild(box);
    link.after(wrap);
  }

  // "Login" opens the sign-in window over the page, which stays behind it, blurred. It is masuk.html itself, in a frame.
  var modal = null, frame = null;
  function close() { if (modal) modal.close(); }
  function open() {
    var id = document.documentElement.lang === 'id';
    if (!modal) {
      var look = document.createElement('style');
      look.textContent = '.masuk-pop{width:min(900px,calc(100% - 24px));max-width:none;max-height:calc(100svh - 24px);padding:0;border:0;border-radius:28px;overflow:hidden;background:#fff;box-shadow:0 32px 80px -16px rgba(0,0,0,.65)}'
        + '.masuk-pop::backdrop{background:rgba(14,7,6,.45);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}'
        + '.masuk-pop iframe{display:block;width:100%;height:568px;max-height:calc(100svh - 24px);border:0;background:#fff}'
        + '.masuk-pop button{position:absolute;top:18px;right:18px;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;background:rgba(20,8,6,.6);color:#fff;cursor:pointer}'
        + '.masuk-pop button:focus-visible{outline:2px solid #f57a12;outline-offset:2px}'
        + '@media (max-width:420px){.masuk-pop{width:calc(100% - 16px)}}'
        + 'html.masuk-open{overflow:hidden}';
      document.head.appendChild(look);
      modal = document.createElement('dialog');
      modal.className = 'masuk-pop';
      modal.innerHTML = '<iframe></iframe><button type="button"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';
      document.body.appendChild(modal);
      frame = modal.querySelector('iframe');
      modal.querySelector('button').addEventListener('click', close);
      modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
      // The frame is emptied on close, so the film stops and the next opening starts clean.
      modal.addEventListener('close', function () { document.documentElement.classList.remove('masuk-open'); frame.removeAttribute('src'); });
    }
    modal.setAttribute('aria-label', 'Login Grump');
    modal.querySelector('button').setAttribute('aria-label', id ? 'Tutup' : 'Close');
    frame.title = 'Login Grump';
    frame.src = 'masuk.html?embed=1' + (id ? '' : '&lang=en');
    document.documentElement.classList.add('masuk-open');
    modal.showModal();
  }
  addEventListener('message', function (e) {
    if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.grump === 'close') close();
    if (e.data.grump === 'height') frame.style.height = e.data.height + 'px';
  });
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[data-login]');
    if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || !window.HTMLDialogElement) return;
    e.preventDefault();
    open();
  });

  document.addEventListener('click', function (e) {
    var box = document.querySelector('.akun-box[open]');
    if (box && !box.contains(e.target)) box.open = false;
  });
  document.addEventListener('keydown', function (e) {
    var box = document.querySelector('.akun-box[open]');
    if (box && e.key === 'Escape') { box.open = false; box.querySelector('summary').focus(); }
  });
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  addEventListener('storage', render);
  addEventListener('grump-account', render);
  render();

  // The plan can change after a purchase, so it is asked for once on every page.
  var held = read('grump-session');
  if (held) {
    fetch(SERVER + '/account', { headers: { Authorization: 'Bearer ' + held } }).then(function (res) {
      if (res.status === 401) {
        ['grump-session', 'grump-email', 'grump-plan'].forEach(function (key) { localStorage.removeItem(key); });
        return render();
      }
      return res.ok && res.json().then(function (body) {
        if (!body.account || read('grump-session') !== held) return;
        localStorage.setItem('grump-email', body.account.email);
        localStorage.setItem('grump-plan', body.account.plan);
        render();
      });
    }).catch(function () { /* offline: what is stored stays */ });
  }
})();
