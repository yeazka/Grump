// Tema Natal dan libur akhir tahun. Mati sendiri setelah 26 Desember 2026 pukul 23.59 WIB:
// sesudah itu berkas ini tidak mengubah apa pun. Lihat tanpa tema: tambahkan ?natal=0 di alamat.
(function () {
  'use strict';
  var base = document.currentScript.src.replace(/natal\.js.*$/, '');
  var q = location.search;
  if (/[?&]natal=0/.test(q) || (!/[?&]natal=1/.test(q) && Date.now() > Date.parse('2026-12-26T23:59:59+07:00'))) return;

  var root = document.documentElement;
  root.classList.add('natal');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var off = false;
  try { off = localStorage.getItem('natal-diam') === '1'; } catch (e) {}

  var css = document.createElement('style');
  css.textContent = [
    'html.natal{--bg:#071029;--surface:#0e1a3d;--surface-elevated:#15254f;--line:rgba(190,215,255,.16);--muted:#b9c6e4;--amber:#d92d3f;--amber-bright:#e8485a}',
    'html.natal body{background-color:#071029;background-image:radial-gradient(120% 40rem at 50% 0,#14296a 0,rgba(7,16,41,0) 100%)}',
    'html.natal body:not(:has(>img.bg)) a:not([class]){color:#ffd98a}',

    /* layar pertama: langit malam di atas, pemandangan salju di bawah */
    /* --s = tinggi gambar. Dihitung dari lebar dan tinggi layar supaya Grump dan pohon selalu muat utuh dalam satu layar */
    'html.natal .soon-hero{--s:max(40vw,min(46vw,82svh));min-height:100svh;padding-top:clamp(84px,11svh,128px);padding-bottom:16px;background:#0a1a48}',
    'html.natal .soon-hero>.natal-latar{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none}',
    'html.natal .natal-latar i{position:absolute;inset:0;transform-origin:50% 100%;animation:natal-dekat 16s ease-in-out infinite alternate;background:linear-gradient(180deg,#0a1a48 0,#0a1a48 calc(100% - var(--s)*.93),rgba(10,26,72,0) calc(100% - var(--s)*.76)),url("' + base + 'natal/salju-grump-lebar.webp") center bottom calc(var(--s)*-.06)/auto var(--s) no-repeat,#0a1a48}',
    '@keyframes natal-dekat{from{transform:scale(1)}to{transform:scale(1.07)}}',
    'html.natal-diam .natal-latar i{animation-play-state:paused}',
    '@media (prefers-reduced-motion:reduce){.natal-latar i{animation:none!important}}',
    'html.natal .soon-hero .release-title{font-size:clamp(46px,min(9vw,12svh),120px);margin:8px 0 10px}',
    'html.natal .soon-hero .release-sub{max-width:none;font-size:clamp(16px,min(1.5vw,2.4svh),22px)}',
    'html.natal .soon-hero .countdown{margin-top:clamp(12px,2.2svh,24px)}',
    'html.natal .soon-hero>.soon-bg,html.natal .soon-hero::before{display:none}',
    'html.natal .soon-hero::after{height:48px;background:linear-gradient(180deg,rgba(7,16,41,0),#071029)}',
    'html.natal .soon-hero .scroll-cue{margin-top:auto;margin-bottom:8px}',
    '@media (max-width:700px){html.natal .soon-hero{--s:min(440px,54svh);min-height:max(100svh,600px);padding-top:clamp(92px,15svh,150px)}html.natal .natal-latar i{background-position:0 0,69% calc(100% + var(--s)*.06)}html.natal .soon-hero .mouse{display:none}}',
    '@media (min-width:701px) and (orientation:portrait){html.natal .soon-hero{--s:min(70vw,60svh)}html.natal .natal-latar i{background-position:0 0,42% calc(100% + var(--s)*.06)}}',

    /* bagian-bagian lain ikut malam bersalju */
    'html.natal .hero-section,html.natal main>section:not(.soon-hero):not(.intro),html.natal footer{background-color:#071029}',
    'html.natal .hero-bottom-fade,html.natal .hero-pointer-glow{display:none}',
    /* gambar musim semi diganti salju */
    'html.natal #overview.hero-section{background:linear-gradient(180deg,rgba(7,16,41,0) 55%,#071029 98%),radial-gradient(54% 50% at 50% 46%,rgba(7,16,41,.7) 0%,rgba(7,16,41,.45) 55%,rgba(7,16,41,.1) 100%),url("' + base + 'natal/bukit-salju.webp") center/cover #071029}',
    'html.natal .screen{background-image:url("' + base + 'natal/bukit-salju.webp")}',
    'html.natal footer{border-top:0}',

    /* lampu natal di paling atas */
    '.natal-lampu{position:absolute;left:0;right:0;top:0;height:26px;z-index:60;pointer-events:none;overflow:hidden}',
    '.natal-lampu i{position:absolute;inset:0;background-repeat:repeat-x;background-size:168px 26px}',
    '.natal-lampu i+i{animation:natal-kedip 2.4s ease-in-out infinite alternate}',
    '@keyframes natal-kedip{from{opacity:.25}to{opacity:1}}',

    '.natal-salju{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9990}',
    /* tombol gaya permen, merah dan hijau berselang-seling (hitung mundur tetap liquid glass) */
    'html.natal .natal-permen{color:#fff!important;border:2px solid rgba(255,255,255,.75)!important;text-shadow:0 1px 1px rgba(0,0,0,.35);backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,.07) 40%,rgba(255,255,255,0) 41%),repeating-linear-gradient(115deg,rgba(0,0,0,.2) 0 13px,rgba(0,0,0,0) 13px 28px),var(--permen)!important;overflow:visible!important;box-shadow:inset 0 -3px 6px rgba(0,0,0,.22),0 5px 0 var(--permen-tepi),0 10px 18px rgba(0,0,0,.32)!important;transition:transform .12s ease,box-shadow .12s ease,filter .15s ease!important}',
    'html.natal .natal-permen::before,html.natal .natal-permen::after{display:none!important}',
    'html.natal .natal-permen .natal-gundukan{position:absolute;left:-5px;top:-11px;width:calc(100% + 10px);height:26px;pointer-events:none;overflow:visible;z-index:2;max-width:none;margin:0;filter:drop-shadow(0 2px 1px rgba(20,10,40,.35))}',
    'html.natal .natal-merah{--permen:#d01f35;--permen-tepi:#7d0e1e}',
    'html.natal .natal-hijau{--permen:#12783f;--permen-tepi:#084524}',
    'html.natal .natal-permen svg:not([class*="google"]){color:#fff}',
    '@media (hover:hover){html.natal .natal-permen:hover{filter:brightness(1.1)}}',
    'html.natal .natal-permen:active{transform:translateY(4px)!important;box-shadow:inset 0 -2px 4px rgba(0,0,0,.22),0 1px 0 var(--permen-tepi),0 4px 8px rgba(0,0,0,.3)!important}',
    'html.natal .natal-permen:focus-visible{outline:3px solid #ffd98a!important;outline-offset:3px}',
    'html.natal .try-btn.natal-permen[aria-pressed="true"],html.natal .try-btn.natal-permen.active{border-color:#ffd45e!important;outline:2px solid #ffd45e;outline-offset:1px}',
    '@media (prefers-reduced-motion:reduce){html.natal .natal-permen{transition:none!important}}',
    '.natal-tombol{position:fixed;left:14px;bottom:14px;z-index:9991;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.34);background:rgba(10,22,58,.86);color:#fff;font:700 13px/1 "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer}',
    /* di HP tombolnya tinggal di layar pertama, tidak ikut menutupi isi halaman */
    '@media (max-width:700px){.natal-tombol{position:absolute;bottom:auto;top:calc(100svh - 58px)}}',
    'html.natal .natal-tombol.natal-baris{position:relative;left:0;top:0;display:block;width:max-content;margin:20px auto 0}',
    'html.natal .natal-salam .natal-tombol{position:relative;left:0;top:0;display:block;margin:20px auto 0}',
    '.natal-tombol:hover{background:#1b2f6b}',
    '.natal-tombol:active{transform:scale(.97)}',
    '.natal-tombol:focus-visible{outline:2px solid #fff;outline-offset:2px}',
    '.natal-salam{position:relative;margin:0;padding:96px 20px 76px;text-align:center;color:#0c1a44;font:800 clamp(20px,3vw,30px)/1.3 "Plus Jakarta Sans",system-ui,sans-serif;background:#eaf2ff;text-wrap:balance}',
    /* hiasan 3D: di sudut kartu paket, di atas judul bagian, dan di atas ucapan */
    '.natal-hias{pointer-events:none;border:0;border-radius:0;box-shadow:none;max-width:none;object-fit:contain;filter:drop-shadow(0 10px 12px rgba(0,0,0,.35))}',
    '.natal-hias.sudut{position:absolute;right:-14px;top:-40px;width:104px;height:104px;z-index:3;transform:rotate(8deg)}',
    '.natal-hias.judul{display:block;width:76px;height:76px;margin:0 0 12px}',
    '.natal-deret{display:flex;justify-content:center;gap:clamp(8px,2vw,22px);margin:0 0 18px}',
    '.natal-deret .natal-hias{width:clamp(48px,11vw,84px);height:auto;aspect-ratio:1}',
    '@media (max-width:700px){.natal-hias.sudut{right:4px;top:-34px;width:84px;height:84px}.natal-hias.judul{width:60px;height:60px}}',
    'html.natal .plan,html.natal .pl-card{overflow:visible}',
    'html.natal .plan.free,html.natal .pl-card.pl-free{background:linear-gradient(165deg,#2b6a33 0,#14512f 45%,#0a3320 100%);--muted:#e6f1e4;--amber:#ffd98a;--lit:#ffd98a}',
    'html.natal .features-section .try-btn.natal-permen{margin-top:6px}',
    '.natal-salam svg{position:absolute;left:0;top:-1px;width:100%;height:56px;display:block}',
    'html.natal-diam .natal-lampu i{animation:none}',
    '@media (prefers-reduced-motion:reduce){.natal-lampu i{animation:none!important}.natal-salju,.natal-tombol{display:none}}'
  ].join('\n');
  document.head.appendChild(css);

  function lampu(half) {
    var warna = ['#ff5a64', '#ffd45e', '#5fd58a', '#6fb8ff'];
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="168" height="26"><path d="M0 3Q21 13 42 3T84 3T126 3T168 3" fill="none" stroke="#1d4a37" stroke-width="2"/>';
    for (var i = half; i < 4; i += 2) {
      var x = 21 + i * 42;
      s += '<circle cx="' + x + '" cy="15" r="9" fill="' + warna[i] + '" opacity=".25"/><ellipse cx="' + x + '" cy="15" rx="4" ry="6" fill="' + warna[i] + '"/>';
    }
    return 'url("data:image/svg+xml,' + encodeURIComponent(s + '</svg>') + '")';
  }

  // logo Grump bertopi, juga di ikon tab
  function pasangLogo() {
    document.querySelectorAll('img[src$="grump-logo.jpg"]').forEach(function (img) {
      if (!img.closest('.mt-item')) img.src = base + 'natal/logo-topi.webp';
    });
    document.querySelectorAll('link[rel~="icon"]').forEach(function (l) {
      l.removeAttribute('sizes'); l.type = 'image/png'; l.href = base + 'natal/favicon-topi.png';
    });
  }

  // tombol yang berdampingan mendapat warna bergantian
  function permen() {
    var semua = '.liquid-glass-btn,.pl-btn,.btn,.login-link,a.signin,button.signin,.try-btn,.support-pay-btn,.fb-support-btn,.fb-grand-submit-btn,.wp-dl,.mt-btn';
    var urut = new Map();
    document.querySelectorAll(semua).forEach(function (el) {
      if (el.closest('.countdown') || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      // kalau sendirian di wadahnya (misalnya satu tombol per kartu), hitung bergantian dengan kartu lain
      var sendiri = el.parentElement.querySelectorAll(':scope>:is(' + semua + ')').length < 2;
      var kunci = sendiri ? 'sendiri' : el.parentElement;
      var n = urut.get(kunci) || 0;
      urut.set(kunci, n + 1);
      if (el.classList.contains('natal-permen')) { salju(el, el.natalKe); return; }
      el.natalKe = kunci === 'sendiri' ? 0 : n;
      if (window.ResizeObserver) new ResizeObserver(function () { salju(el, el.natalKe); }).observe(el);
      el.classList.add('natal-permen', n % 2 ? 'natal-hijau' : 'natal-merah');
    });
  }

  // salju di atas tombol, digambar mengikuti lebar tombol. pola 0: penuh, 1: miring ke kiri, 2: dua gundukan
  function gundukan(x0, x1, benih) {
    var acak = function () { benih = (benih * 16807) % 2147483647; return benih / 2147483647; };
    var n = Math.max(2, Math.round((x1 - x0) / 26)), l = (x1 - x0) / n, x = x0;
    var d = 'M' + x0 + ' 14';
    for (var i = 0; i < n; i++, x += l) {
      var t = 2 + acak() * 5;
      d += 'C' + (x + (i ? l * .25 : 0)) + ' ' + t + ' ' + (x + l * .75) + ' ' + t + ' ' + (x + l) + ' ' + (i === n - 1 ? 14 : 6 + acak() * 2);
    }
    for (i = 0; i < n; i++, x -= l) {
      var b = 14 + (i % 2 ? 1 : 4 + acak() * 5);
      d += 'C' + (x - l * .1) + ' ' + (b + 1) + ' ' + (x - l * .55) + ' ' + (b + 1) + ' ' + (x - l * .62) + ' 14.5S' + (x - l * .9) + ' 13 ' + (x - l) + ' 14';
    }
    return d + 'z';
  }
  function salju(el, i) {
    var svg = el.querySelector(':scope>.natal-gundukan');
    if (!svg) {
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'natal-gundukan');
      svg.setAttribute('aria-hidden', 'true');
      el.appendChild(svg);
    }
    var w = el.offsetWidth + 10, benih = 101 + i * 37;
    if (w < 40) return;
    var d = i % 3 === 1 ? gundukan(2, w * .66, benih) : i % 3 === 2 ? gundukan(w * .07, w * .46, benih) + gundukan(w * .62, w * .9, benih + 9) : gundukan(1, w - 1, benih);
    svg.innerHTML = '<path d="' + d + '" fill="#c9d8f4" transform="translate(0 1.6)"/><path d="' + d + '" fill="#fff"/>';
  }

  function gambar(nama, kelas) {
    var i = document.createElement('img');
    i.src = base + 'natal/hias-' + nama + '.webp'; i.alt = ''; i.width = i.height = 320;
    i.className = 'natal-hias ' + kelas; i.decoding = 'async';
    return i;
  }
  function pasangHias() {
    [['.plan.free,.pl-card.pl-free', 'permen'], ['.plan.pro,.pl-card.pl-pro', 'lonceng'], ['.plan.ultra,.pl-card.pl-ultra', 'kado']].forEach(function (k) {
      document.querySelectorAll(k[0]).forEach(function (el) {
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        el.appendChild(gambar(k[1], 'sudut'));
      });
    });
    [['#demo-heading', 'holly'], ['#os-title', 'bintang'], ['#wp-title', 'bola'], ['#wait-h', 'lonceng']].forEach(function (k) {
      var h = document.querySelector(k[0]);
      if (!h) return;
      var g = gambar(k[1], 'judul'), atas = h.previousElementSibling;
      if (getComputedStyle(h).textAlign === 'center') g.style.marginInline = 'auto';
      h.parentElement.insertBefore(g, atas && /kicker|eyebrow|label/.test(atas.className) ? atas : h);
    });
  }

  function mulai() {
    var strip = document.createElement('div');
    strip.className = 'natal-lampu';
    strip.setAttribute('aria-hidden', 'true');
    strip.innerHTML = '<i></i><i></i>';
    strip.firstChild.style.backgroundImage = lampu(0);
    strip.lastChild.style.backgroundImage = lampu(1);
    document.body.appendChild(strip);

    var salam = document.createElement('div');
    salam.className = 'natal-salam';
    salam.innerHTML = '<svg viewBox="0 0 1200 56" preserveAspectRatio="none" aria-hidden="true"><path fill="#071029" d="M0 0h1200v22c-90 26-170-14-290 6s-170 30-300 8-190-26-300-4S90 52 0 30z"/></svg><span></span>';
    var deret = document.createElement('div');
    deret.className = 'natal-deret';
    ['permen', 'bola', 'kado', 'lonceng', 'bintang'].forEach(function (n) { deret.appendChild(gambar(n, '')); });
    salam.insertBefore(deret, salam.lastChild);
    // halaman masuk hanya satu layar, tanpa salam di bawah
    if (!document.querySelector('body > img.bg')) document.body.appendChild(salam);

    var canvas = document.createElement('canvas');
    canvas.className = 'natal-salju';
    canvas.setAttribute('aria-hidden', 'true');
    var tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.className = 'natal-tombol natal-permen natal-hijau';
    document.body.append(canvas, tombol);
    // halaman lain di HP: tombolnya di bawah ucapan, supaya tidak menutupi tulisan
    if (window.innerWidth <= 700 && !document.querySelector('.soon-hero')) {
      if (salam.isConnected) salam.appendChild(tombol);
      else {
        // halaman masuk tidak punya ucapan: tombolnya jadi baris terakhir di kartu
        var kaki = document.querySelector('main a[href*="privacy"]');
        if (kaki) { tombol.classList.add('natal-baris'); kaki.parentElement.insertAdjacentElement('afterend', tombol); }
      }
    }

    function tulis() {
      var id = (root.lang || 'en').slice(0, 2) === 'id';
      var a = id ? 'Selamat liburan akhir tahun dari Grump!' : 'Happy holidays from Grump!';
      var b = off ? (id ? 'Nyalakan salju' : 'Turn snow on') : (id ? 'Matikan salju' : 'Turn snow off');
      var span = salam.querySelector('span');
      if (span.textContent !== a) span.textContent = a;
      if (tombol.textContent !== b) tombol.textContent = b;
    }
    // ganti bahasa menulis ulang isi tombol, jadi saljunya dipasang lagi
    new MutationObserver(function () { tulis(); setTimeout(permen, 60); setTimeout(permen, 600); }).observe(root, { attributes: true, attributeFilter: ['lang'] });

    var ctx = canvas.getContext('2d'), butir = [], lalu = 0, jalan = 0, w = 0, h = 0;
    // satu butir lembut digambar sekali, lalu dicap untuk semua butir
    var cap = document.createElement('canvas'), c2 = cap.getContext('2d');
    cap.width = cap.height = 64;
    var halus = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
    halus.addColorStop(0, '#fff'); halus.addColorStop(.4, 'rgba(255,255,255,.8)'); halus.addColorStop(1, 'rgba(255,255,255,0)');
    c2.fillStyle = halus; c2.fillRect(0, 0, 64, 64);
    var acak = function (a, b) { return a + Math.random() * (b - a); };
    var putar = function (v) { return ((v + 1000) % 2000 + 2000) % 2000 - 1000; };
    var tuju = { x: 0, y: 0 }, mata = { x: 0, y: 0 };
    window.addEventListener('pointermove', function (e) { tuju.x = e.clientX - w / 2; tuju.y = e.clientY - h / 2; }, { passive: true });

    function ukur() {
      var d = Math.min(window.devicePixelRatio || 1, 2), n = window.innerWidth < 700 ? 110 : 260;
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * d; canvas.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      while (butir.length < n) butir.push({ x: acak(-1000, 1000), y: acak(-1000, 1000), z: acak(-1000, 1000), vx: acak(-1.2, 1.2), vy: acak(3, 7), vz: acak(-1.2, 1.2), r: acak(6, 13) });
      butir.length = n;
    }
    function turun(t) {
      // dt 1 = satu bingkai di 60 fps, jadi lajunya sama di layar 120 Hz
      var dt = Math.min(3, (t - lalu) / 16.67 || 0), ikut = 1 - Math.pow(.95, dt), jauh = Math.max(h, w * .55) * .65; lalu = t;
      mata.x += (tuju.x - mata.x) * ikut; mata.y += (tuju.y - mata.y) * ikut;
      ctx.clearRect(0, 0, w, h);
      butir.forEach(function (b) {
        b.x = putar(b.x + b.vx * .5 * dt); b.y = putar(b.y + b.vy * .5 * dt); b.z = putar(b.z + b.vz * .5 * dt);
        var dalam = 1000 - b.z;
        if (dalam < 60) return;
        var k = jauh / dalam, geser = (1 - dalam / 1000) * .22, u = Math.min(b.r * k, 20);
        ctx.globalAlpha = Math.min(.9, Math.max(.25, k * 1.1));
        ctx.drawImage(cap, w / 2 + b.x * k + mata.x * geser - u / 2, h / 2 + b.y * k + mata.y * geser - u / 2, u, u);
      });
      jalan = requestAnimationFrame(turun);
    }
    function atur() {
      cancelAnimationFrame(jalan);
      root.classList.toggle('natal-diam', off);
      canvas.hidden = off;
      if (!off && !still.matches) jalan = requestAnimationFrame(turun);
      tulis();
    }
    tombol.addEventListener('click', function () {
      off = !off;
      try { localStorage.setItem('natal-diam', off ? '1' : '0'); } catch (e) {}
      atur();
    });
    window.addEventListener('resize', ukur);
    ukur(); atur(); pasangLogo(); permen(); pasangHias();
    window.addEventListener('load', permen);
    var latar = document.querySelector('header > img[src*="red-hills"], body > img.bg');
    if (latar) latar.src = base + 'natal/malam-salju.webp';
    var v = document.querySelector('.soon-bg');
    if (v) {
      var latarNatal = document.createElement('div');
      latarNatal.className = 'natal-latar';
      latarNatal.setAttribute('aria-hidden', 'true');
      latarNatal.innerHTML = '<i></i>';
      v.parentElement.insertBefore(latarNatal, v);
    }
    if (v) { v.removeAttribute('autoplay'); v.addEventListener('play', function () { v.pause(); }); v.pause(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
