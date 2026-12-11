/* site.js — 演出だけを担当する小さなスクリプト。
   これが読み込めなくても、すべての文章・リンク・ツールはそのまま使える（AIエージェントや読み上げ環境を含む）。 */
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  // 確認用: ?theme=dark / ?theme=light で配色を固定（保存はしない）
  var themeQ = /[?&]theme=(dark|light)\b/.exec(location.search);
  if (themeQ) doc.setAttribute('data-theme', themeQ[1]);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 出現アニメーション
  var targets = document.querySelectorAll('.reveal, .hero');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('is-in'); });
  }

  // 目次の現在地
  var tocLinks = document.querySelectorAll('.toc a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && map[e.target.id]) {
          tocLinks.forEach(function (a) { a.classList.remove('is-active'); });
          map[e.target.id].classList.add('is-active');
        }
      });
    }, { rootMargin: '0px 0px -70% 0px' });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
  }

  // 画面下の広告帯: 候補（template）をすべて帯に入れ、幅に入る数（スマホは2つ）だけ並べる。
  // 候補のほうが多いときは、6秒ごとに次の組へ入れ替える（3つなら ①② → ③① → ②③）。閉じるボタンは置かない
  var bar = document.querySelector('.bottom-strip');
  if (bar) {
    var alts = bar.querySelectorAll('template[data-pick]');
    var media = bar.querySelector('.pick-media');
    if (alts.length && media) {
      media.innerHTML = '';
      var units = Array.prototype.map.call(alts, function (t) {
        var u = document.createElement('span');
        u.className = 'strip-unit';
        u.setAttribute('data-pick', t.getAttribute('data-pick'));
        u.appendChild(t.content.cloneNode(true));
        u.hidden = true;
        media.appendChild(u);
        return u;
      });
      var n = units.length;
      var wide3 = window.matchMedia('(min-width: 780px)'), wide4 = window.matchMedia('(min-width: 1020px)');
      var perView = function () { return Math.min(n, wide4.matches ? 4 : (wide3.matches ? 3 : 2)); };
      var start = Math.floor(Math.random() * n);
      var show = function () {
        var k = perView();
        units.forEach(function (u) { u.hidden = true; });
        for (var j = 0; j < k; j++) { var u = units[(start + j) % n]; u.hidden = false; u.style.order = j; }
      };
      show();
      var swap = function () {
        if (document.hidden || perView() >= n) return;
        if (reduce) { start = (start + perView()) % n; show(); return; }
        media.classList.add('is-swap');
        setTimeout(function () { start = (start + perView()) % n; show(); media.classList.remove('is-swap'); }, 350);
      };
      if (!reduce) setInterval(swap, 6000);
      [wide3, wide4].forEach(function (mq) { if (mq.addEventListener) mq.addEventListener('change', show); });
    }
  }

  // スマホ上部の「記事」「ツール」: 1つ開くと他は閉じる。外側のタップや Esc でも閉じる
  var menus = document.querySelectorAll('.topnav-menu');
  function closeMenus(except) { menus.forEach(function (m) { if (m !== except) m.open = false; }); }
  menus.forEach(function (m) {
    m.addEventListener('toggle', function () { if (m.open) closeMenus(m); });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.topnav-menu')) closeMenus(null);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(null); });
  // メニューの中のページ内リンク（#work など）を押したら閉じる
  document.querySelectorAll('.topnav-panel a').forEach(function (a) { a.addEventListener('click', function () { closeMenus(null); }); });

  // スマホ上部のメニュー: 下へ読み進めると隠し、上へ戻すと出す（本文を広く見せるため）
  var topbar = document.querySelector('.topbar');
  if (topbar && !reduce) {
    var lastY = window.scrollY, ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var y = window.scrollY;
        var anyOpen = Array.prototype.some.call(menus, function (m) { return m.open; });
        if (anyOpen || y < 80 || y < lastY - 4) topbar.classList.remove('is-hidden');
        else if (y > lastY + 4) topbar.classList.add('is-hidden');
        lastY = y; ticking = false;
      });
    }, { passive: true });
  }

  // シミュレータ（PC）: 埋め込み先は内側の幅が1024px以上のときに条件と結果を横に並べる。
  // 枠がそれより狭いPCでは、1024px幅で描いて枠の幅に縮小し、横並びのまま見せる。
  var fitFrame = document.querySelector('.tool-frame[data-fit-min]');
  var fitBox = fitFrame && fitFrame.querySelector('.tool-fit');
  var fitIframe = fitBox && fitBox.querySelector('iframe');
  if (fitIframe) {
    var fitMin = parseInt(fitFrame.getAttribute('data-fit-min'), 10) || 1024;
    var fitPc = window.matchMedia('(min-width: 1024px)');
    var fitLast = -1;
    var fitLayout = function () {
      var w = fitPc.matches ? fitBox.clientWidth : 0;
      if (w === fitLast) return;
      fitLast = w;
      fitIframe.style.width = ''; fitIframe.style.height = ''; fitIframe.style.transform = ''; fitBox.style.height = '';
      if (!w || w >= fitMin) return;
      var h = fitIframe.offsetHeight, s = w / fitMin;
      fitIframe.style.width = fitMin + 'px';
      fitIframe.style.height = Math.round(h / s) + 'px';
      fitIframe.style.transform = 'scale(' + s + ')';
      fitBox.style.height = h + 'px';
    };
    var fitQueued = false;
    window.addEventListener('resize', function () {
      if (fitQueued) return;
      fitQueued = true;
      window.requestAnimationFrame(function () { fitQueued = false; fitLast = -1; fitLayout(); });
    });
    fitLayout();
  }
})();
