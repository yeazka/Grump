// The account button in the top right corner. It stands in for the "Login" link while this browser holds a sign-in.
(function () {
  var SERVER = 'https://grump-server.grumpnotch.workers.dev';
  var words = { id: { me: 'Akunmu', profile: 'Lihat profil', out: 'Keluar' }, en: { me: 'Your account', profile: 'View profile', out: 'Sign out' } };
  var read = function (key) { try { return localStorage.getItem(key); } catch (e) { return null; } };
  var css = '.akun{position:relative;flex:none;text-shadow:none}'
    + '.akun summary{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#f57a12;color:#1d0c00;font-weight:800;font-size:17px;cursor:pointer;list-style:none;box-shadow:inset 0 0 0 2px rgba(255,255,255,.65)}'
    + '.akun summary::-webkit-details-marker{display:none}'
    + '.akun summary:focus-visible,.akun-menu a:focus-visible,.akun-menu button:focus-visible{outline:2px solid #f57a12;outline-offset:2px}'
    + '.akun-menu{position:absolute;top:52px;right:0;z-index:60;width:240px;padding:8px;border-radius:18px;background:#fff;color:#141518;text-align:left;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 8px 8px rgba(0,0,0,.08),0 24px 40px -12px rgba(0,0,0,.45)}'
    + '.akun-menu p{margin:0;padding:8px 12px 10px;font-size:13px;line-height:1.45;overflow-wrap:anywhere;border-bottom:1px solid #e4e5e9;color:#141518}'
    + '.akun-menu a,.akun-menu button{display:flex;align-items:center;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:10px;background:transparent;color:#141518;font:inherit;font-size:14px;font-weight:700;text-decoration:none;cursor:pointer}'
    + '.akun-menu a:hover,.akun-menu button:hover{background:#f2f2f4}'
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
    var box = document.createElement('details');
    box.className = 'akun';
    box.innerHTML = '<summary></summary><div class="akun-menu"><p></p><a href="masuk.html"></a><button type="button"></button></div>';
    box.querySelector('summary').textContent = (email[0] || 'G').toUpperCase();
    box.querySelector('summary').setAttribute('aria-label', t.me);
    box.querySelector('p').textContent = email.replace('@', '\u200B@') || t.me;
    box.querySelector('a').textContent = t.profile;
    var out = box.querySelector('button');
    out.textContent = t.out;
    out.addEventListener('click', function () {
      fetch(SERVER + '/auth/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + session }, keepalive: true }).catch(function () {});
      try { localStorage.removeItem('grump-session'); localStorage.removeItem('grump-email'); } catch (e) { /* storage is off */ }
      render();
      dispatchEvent(new Event('grump-signout'));
    });
    link.after(box);
  }

  document.addEventListener('click', function (e) {
    var box = document.querySelector('.akun[open]');
    if (box && !box.contains(e.target)) box.open = false;
  });
  document.addEventListener('keydown', function (e) {
    var box = document.querySelector('.akun[open]');
    if (box && e.key === 'Escape') { box.open = false; box.querySelector('summary').focus(); }
  });
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  addEventListener('storage', render);
  addEventListener('grump-account', render);
  render();
})();
