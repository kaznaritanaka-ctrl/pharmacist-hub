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

  // 画面下の広告帯: 閉じるとそのタブを閉じるまで出さない
  var bar = document.querySelector('.bottom-strip');
  if (bar) {
    // 候補（template）から1つを選んで表示する。選ばれなかった方は読み込まない
    var alts = bar.querySelectorAll('template[data-pick]');
    var media = bar.querySelector('.pick-media');
    if (alts.length && media) {
      var pick = alts[Math.floor(Math.random() * alts.length)];
      media.innerHTML = '';
      media.appendChild(pick.content.cloneNode(true));
      bar.setAttribute('data-pick', pick.getAttribute('data-pick'));
    }
    var KEY = 'ph-anchor-closed';
    var closed = false;
    try { closed = sessionStorage.getItem(KEY) === '1'; } catch (err) {}
    if (closed) { bar.hidden = true; document.body.classList.remove('has-anchor'); }
    var btn = bar.querySelector('.strip-close');
    if (btn) btn.addEventListener('click', function () {
      bar.hidden = true; document.body.classList.remove('has-anchor');
      try { sessionStorage.setItem(KEY, '1'); } catch (err) {}
    });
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
})();
