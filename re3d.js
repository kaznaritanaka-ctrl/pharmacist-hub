// re3d.js — 不動産投資の手法を3軸（資金・目利き・運営労働）に置いた3D分布図（realestate-map.html）。
// 手書きの Canvas。データは本文の表（#re3d-table）と同じ。JS が無くても表で全部読める。
// 色は style.css の役割名（--text など）から読み、白/ダークの切り替えに追従する。
(() => {
  const root = document.getElementById('re3d');
  if (!root) return;
  const P = [
    ['REIT', 1, 0, 0, 0, '低', 'ベータ'],
    ['クラファン・小口化', 1, 1, 0, 0, '低', 'ベータ−手数料'],
    ['新築区分ワンルーム', 2, 0, 1, 0, '高', 'ベータ−業者マージン'],
    ['中古区分（現金）', 3, 2, 2, 0, '低', 'ベータ'],
    ['戸建賃貸', 3, 3, 1, 0, '低', 'ベータ＋仕入れ'],
    ['新築アパート（業者パッケージ）', 7, 2, 2, 0, '高', 'ベータ−業者マージン'],
    ['中古一棟RC', 8, 5, 2, 0, '高', 'ベータ＋仕入れ'],
    ['木造アパート一棟', 5, 5, 5, 1, '中', '仕入れ＋運営改善'],
    ['競売', 4, 7, 5, 1, '中', '仕入れ'],
    ['ボロ戸建', 2, 7, 8, 1, '低', '仕入れ＋価値創造'],
    ['民泊・シェアハウス', 3, 4, 10, 1, '中', '運営労働'],
    ['底地・借地', 5, 8, 4, 2, '低', '仕入れ（権利の歪み）'],
    ['コンバージョン', 8, 8, 6, 2, '中', '価値創造'],
    ['土地から新築', 10, 9, 6, 2, '高', '価値創造（開発利益）'],
  ];
  const CAT = ['投資型', '労働型', 'プロジェクト型'];
  const COL = ['#2a78d6', '#eb6834', '#1baf7a'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = root.querySelector('.re3d-stage');
  const cv = root.querySelector('canvas');
  const info = root.querySelector('.re3d-info');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, yaw = -0.6, pitch = 0.35, auto = !reduce, tY = null, tP = null;
  let show = [1, 1, 1], hullOn = true, ortho = false, pts = [], intro = reduce ? 1 : 0, introStart = 0;
  const seed = P.map((p, i) => { const a = i * 2.399, r = 7 + ((i * 37) % 5); return [5 + Math.cos(a) * r, 5 + ((i * 53) % 11) - 1, 5 + Math.sin(a) * r]; });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  function size() {
    const r = stage.getBoundingClientRect(), d = devicePixelRatio || 1;
    W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function pr(x, y, z) {
    const X = (x - 5) / 5, Y = (y - 5) / 5, Z = (z - 5) / 5;
    const c = Math.cos(yaw), s = Math.sin(yaw), x1 = X * c + Z * s, z1 = -X * s + Z * c;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), y2 = Y * cp - z1 * sp, z2 = Y * sp + z1 * cp;
    const k = ortho ? 0.92 : 4.5 / (4.5 + z2), R = Math.min(W, H) * 0.33;
    return [W / 2 + x1 * k * R, H / 2 - y2 * k * R + 8, z2, k];
  }
  function seg(a, b, col) { const p = pr(...a), q = pr(...b); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
  function head(x0, y0, x1, y1, col) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 6) return;
    const ux = dx / L, uy = dy / L; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * 9 - uy * 4.5, y1 - uy * 9 + ux * 4.5); ctx.lineTo(x1 - ux * 9 + uy * 4.5, y1 - uy * 9 - ux * 4.5); ctx.closePath(); ctx.fill();
  }
  function hull(ps) {
    ps = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const p of ps) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    up.pop(); lo.pop(); return lo.concat(up);
  }
  function shape(c, x, y, r) {
    ctx.beginPath();
    if (c === 0) ctx.arc(x, y, r, 0, 7);
    else if (c === 1) { const s = r * 0.9; ctx.rect(x - s, y - s, 2 * s, 2 * s); }
    else { const s = r * 1.25; ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.95, y + s * 0.65); ctx.lineTo(x - s * 0.95, y + s * 0.65); ctx.closePath(); }
  }
  const ease = (t) => 1 - (1 - t) ** 3;
  function posOf(i) {
    const p = P[i], s = seed[i], e = ease(Math.min(1, Math.max(0, intro * 1.25 - i * 0.018)));
    return [s[0] + (p[1] - s[0]) * e, s[1] + (p[2] - s[1]) * e, s[2] + (p[3] - s[2]) * e];
  }
  function draw() {
    const INK = v('--text'), MUT = v('--text-faint'), GRID = v('--line-strong'), SURF = v('--bg-soft');
    const dark = getComputedStyle(document.documentElement).colorScheme === 'dark' || INK.toLowerCase() === '#e7e9ea';
    const SH = dark ? 'rgba(0,0,0,.4)' : 'rgba(15,20,25,.10)';
    const font = v('--f-sans') || 'sans-serif';
    ctx.clearRect(0, 0, W, H);
    const ga = Math.min(1, intro * 1.6);
    ctx.globalAlpha = ga;
    for (let i = 0; i <= 10; i += 5) { seg([i, 0, 0], [i, 0, 10], GRID); seg([0, 0, i], [10, 0, i], GRID); seg([0, i, 0], [10, i, 0], GRID); seg([0, 0, i], [0, 10, i], GRID); }
    [[[1, 0, 0], '資金'], [[0, 1, 0], '目利き'], [[0, 0, 1], '運営労働']].forEach(([e, l]) => {
      const a = pr(0, 0, 0), b = pr(...e.map((x) => x * 11)), q = pr(...e.map((x) => x * 12.7));
      ctx.strokeStyle = MUT; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      head(a[0], a[1], b[0], b[1], MUT);
      ctx.fillStyle = MUT; ctx.font = `700 13px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(l, q[0], q[1]);
    });
    ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    pts = P.map((p, i) => { const w = posOf(i), q = pr(...w); return { i, w, x: q[0], y: q[1], z: q[2], r: 7 * (ortho ? 1 : q[3]) }; }).filter((o) => show[P[o.i][4]]);
    const fog = (z) => Math.max(0.38, Math.min(1, 0.72 - z * 0.32));
    const settled = intro >= 1;
    if (hullOn && settled) {
      for (let c = 0; c < 3; c++) {
        if (!show[c]) continue;
        const cl = [];
        for (const o of pts) { if (P[o.i][4] !== c) continue; for (let a = 0; a < 12; a++) { const t = (a / 12) * 6.283; cl.push([o.x + Math.cos(t) * (o.r + 11), o.y + Math.sin(t) * (o.r + 11)]); } }
        if (cl.length < 3) continue;
        const h = hull(cl); ctx.beginPath(); h.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
        ctx.fillStyle = COL[c] + '1c'; ctx.fill(); ctx.strokeStyle = COL[c] + '66'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    for (const o of pts) {
      const g = pr(o.w[0], 0, o.w[2]);
      ctx.globalAlpha = fog(o.z) * ga; ctx.fillStyle = SH; ctx.beginPath(); ctx.ellipse(g[0], g[1], o.r * 0.9, o.r * 0.38, 0, 0, 7); ctx.fill();
      ctx.setLineDash([2, 3]); ctx.strokeStyle = GRID; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(g[0], g[1]); ctx.stroke(); ctx.setLineDash([]);
    }
    const order = pts.slice().sort((a, b) => b.z - a.z);
    for (const o of order) { ctx.globalAlpha = fog(o.z); shape(P[o.i][4], o.x, o.y, o.r); ctx.fillStyle = COL[P[o.i][4]]; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = SURF; ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (intro < 0.85) return;
    const la = Math.min(1, (intro - 0.85) / 0.15);
    ctx.font = `500 11px ${font}`;
    const boxes = pts.map((o) => [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r]);
    const hit = (b) => boxes.some((c) => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]) || b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H;
    for (const o of order.slice().reverse()) {
      const t = P[o.i][0].replace(/（.*）/, ''), w = ctx.measureText(t).width, r = o.r;
      const cand = [[o.x + r + 4, o.y - 6], [o.x - r - 4 - w, o.y - 6], [o.x - w / 2, o.y - r - 16], [o.x - w / 2, o.y + r + 3], [o.x + r + 2, o.y - r - 12], [o.x + r + 2, o.y + r]];
      let pk = cand[0];
      for (const c of cand) { if (!hit([c[0], c[1], c[0] + w, c[1] + 13])) { pk = c; break; } }
      boxes.push([pk[0], pk[1], pk[0] + w, pk[1] + 13]);
      ctx.globalAlpha = la * fog(o.z) * 0.85; ctx.fillStyle = SURF; ctx.fillRect(pk[0] - 2, pk[1], w + 4, 14);
      ctx.globalAlpha = la * Math.max(0.6, fog(o.z)); ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(t, pk[0], pk[1] + 1);
    }
    ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
  }

  let running = false, visible = false;
  function loop(ts) {
    if (intro < 1 && introStart) intro = Math.min(1, (ts - introStart) / 1800);
    if (tY !== null) {
      yaw += (tY - yaw) * 0.15; pitch += (tP - pitch) * 0.15;
      if (Math.abs(tY - yaw) < 0.002 && Math.abs(tP - pitch) < 0.002) { yaw = tY; pitch = tP; tY = null; }
    } else if (auto) yaw += intro < 1 ? 0.012 : 0.003;
    draw();
    const moving = auto || tY !== null || intro < 1;
    if (visible && moving) requestAnimationFrame(loop); else running = false;
  }
  function kick() { if (!running && visible) { running = true; requestAnimationFrame(loop); } }

  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !introStart && !reduce) introStart = performance.now();
    kick();
  }).observe(stage);

  let dn = null, mv = 0;
  cv.addEventListener('pointerdown', (e) => { dn = [e.clientX, e.clientY]; mv = 0; auto = false; tY = null; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!dn) return;
    const dx = e.clientX - dn[0], dy = e.clientY - dn[1]; mv += Math.abs(dx) + Math.abs(dy);
    yaw += dx * 0.01; pitch = Math.max(-1.57, Math.min(1.57, pitch + dy * 0.01)); dn = [e.clientX, e.clientY]; draw();
  });
  const up = (e) => {
    if (dn && mv < 6) {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = null, bd = 24;
      for (const o of pts) { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o; } }
      if (best) {
        const p = P[best.i];
        info.innerHTML = `<b>${esc(p[0])}</b>（${CAT[p[4]]}）<br>資金 ${p[1]} ／ 目利き ${p[2]} ／ 運営労働 ${p[3]}<br>リターンの源泉：${esc(p[6])} ／ レバレッジ依存：${p[5]}`;
      }
    }
    dn = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', () => { dn = null; });

  const VIEWS = { iso: [-0.6, 0.35], front: [0, 0], top: [0, -1.5708], side: [-1.5708, 0] };
  const press = (b, on) => b.setAttribute('aria-pressed', on ? 'true' : 'false');
  root.querySelector('.re3d-ctl').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.view) { auto = false; [tY, tP] = VIEWS[d.view]; root.querySelectorAll('[data-view]').forEach((x) => press(x, x === b)); }
    else if (d.type) { const c = +d.type; show[c] = show[c] ? 0 : 1; press(b, show[c]); }
    else if (d.act === 'hull') { hullOn = !hullOn; press(b, hullOn); }
    else if (d.act === 'ortho') { ortho = !ortho; press(b, ortho); }
    else if (d.act === 'replay') { intro = 0; introStart = performance.now(); auto = !reduce; tY = null; if (reduce) intro = 1; }
    if (!running) draw();
    kick();
  });

  new ResizeObserver(() => { size(); draw(); kick(); }).observe(stage);
  const redraw = () => { draw(); kick(); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  root.classList.add('is-ready');
  size(); draw();
})();
