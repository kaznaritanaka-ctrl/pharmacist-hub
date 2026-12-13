// 不動産三軸分類（realestate-axes.html）の3D分布図。Canvas だけで描き、外部ライブラリは使わない。
// 手法: [名前, 資金, 目利き, 運営労働, 型(0投資型/1労働型/2プロジェクト型), 借入への依存(1低/2中/3高), 主な利益の源]
(function () {
  var P = [
    ["REIT", 1, 0, 0, 0, 1, "市場全体の値動き"],
    ["クラファン・小口化", 1, 1, 0, 0, 1, "市場全体の値動き（手数料を差し引く）"],
    ["新築区分ワンルーム", 2, 0, 1, 0, 3, "市場全体の値動き（業者のマージンを差し引く）"],
    ["中古区分（現金）", 3, 2, 2, 0, 1, "市場全体の値動き"],
    ["新築アパート（業者パッケージ）", 7, 2, 2, 0, 3, "市場全体の値動き（業者のマージンを差し引く）"],
    ["中古一棟RC", 8, 5, 2, 0, 3, "市場全体の値動きと、安く仕入れる力"],
    ["競売", 4, 7, 5, 1, 2, "安く仕入れる力"],
    ["ボロ戸建", 2, 7, 8, 1, 1, "安く仕入れる力と、直して価値を上げる手間"],
    ["民泊・シェアハウス", 3, 4, 10, 1, 2, "運営の手間"],
    ["底地・借地", 5, 8, 4, 2, 1, "権利の歪みを見抜いて仕入れる力"],
    ["コンバージョン", 8, 8, 6, 2, 2, "用途を変えて価値を作ること"],
    ["土地から新築", 10, 9, 6, 2, 3, "建てて価値を作ること（開発利益）"]
  ];
  var TYPES = ["投資型", "労働型", "プロジェクト型"], LEV = ["", "低", "中", "高"];
  var VIEWS = [[-0.62, 0.42], [0, 0], [0, -Math.PI / 2], [Math.PI / 2, 0]];

  var cv = document.getElementById("axes-canvas");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d"), info = document.getElementById("axes-info");
  var yaw = VIEWS[0][0], pitch = VIEWS[0][1], anim = null, sel = -1, pts = [];

  function css(name, fb) { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fb; }
  function dark() { return matchMedia("(prefers-color-scheme: dark)").matches; }
  function cols() { return dark() ? ["#5b9cf0", "#f0824f", "#3cc391"] : ["#2a78d6", "#e0612c", "#159b6c"]; }

  function size() {
    var r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return r;
  }
  function proj(x, y, z, w, h) {
    // 0〜10 の座標を中心 0 に寄せ、Y軸回り(yaw)→X軸回り(pitch)の順に回す
    var X = x - 5, Y = y - 5, Z = z - 5;
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = X * cy + Z * sy, z1 = -X * sy + Z * cy;
    var y2 = Y * cp - z1 * sp, z2 = Y * sp + z1 * cp;
    var s = Math.min(w, h) / 17, f = 28 / (28 + z2);
    return [w / 2 + x1 * s * f, h / 2 - y2 * s * f, z2, f];
  }
  function draw() {
    var r = size(), w = r.width, h = r.height, ink = css("--text", "#111"), soft = css("--text-faint", "#888"), line = css("--line-strong", "#ccc");
    var C = cols();
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1; ctx.font = "12px sans-serif";
    // 床と奥の格子
    ctx.strokeStyle = line; ctx.globalAlpha = 0.6;
    for (var i = 0; i <= 10; i += 2) {
      seg(i, 0, 0, i, 0, 10); seg(0, 0, i, 10, 0, i);
      seg(i, 0, 0, i, 10, 0); seg(0, i, 0, 10, i, 0);
    }
    ctx.globalAlpha = 1;
    // 軸
    ctx.strokeStyle = soft; ctx.lineWidth = 1.4;
    seg(0, 0, 0, 10.6, 0, 0); seg(0, 0, 0, 0, 10.6, 0); seg(0, 0, 0, 0, 0, 10.6);
    ctx.fillStyle = ink; ctx.font = "bold 13px sans-serif";
    lab("資金 →", 11.4, 0, 0); lab("目利き ↑", 0, 11.4, 0); lab("運営労働 →", 0, 0, 11.6);
    // 点（奥から描く）
    pts = P.map(function (p, k) { var q = proj(p[1], p[2], p[3], w, h); return { k: k, x: q[0], y: q[1], z: q[2], r: (4 + p[5] * 2.6) * q[3] }; });
    pts.slice().sort(function (a, b) { return b.z - a.z; }).forEach(function (q) {
      var p = P[q.k];
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
      ctx.fillStyle = C[p[4]]; ctx.globalAlpha = sel < 0 || sel === q.k ? 0.9 : 0.35; ctx.fill();
      ctx.globalAlpha = 1;
      if (sel === q.k) { ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.stroke(); }
      ctx.fillStyle = ink; ctx.font = (sel === q.k ? "bold " : "") + "11.5px sans-serif";
      ctx.fillText(p[0], q.x + q.r + 3, q.y + 4);
    });
    function seg(a, b, c, d, e, f) { var p1 = proj(a, b, c, w, h), p2 = proj(d, e, f, w, h); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke(); }
    function lab(t, a, b, c) { var q = proj(a, b, c, w, h); ctx.textAlign = "center"; ctx.fillText(t, q[0], q[1]); ctx.textAlign = "start"; }
  }
  function show(k) {
    sel = k;
    if (k < 0) { info.textContent = "ドラッグで回せます。点を押すと、その手法の説明が出ます。"; }
    else {
      var p = P[k];
      info.innerHTML = "<strong>" + p[0] + "</strong>（" + TYPES[p[4]] + "）　資金 " + p[1] + "・目利き " + p[2] + "・運営労働 " + p[3] + "、借入への依存は" + LEV[p[5]] + "。主な利益の源は" + p[6] + "。";
    }
    draw();
  }
  function goTo(v) {
    var y0 = yaw, p0 = pitch, y1 = VIEWS[v][0], p1 = VIEWS[v][1], t0 = performance.now();
    cancelAnimationFrame(anim);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { yaw = y1; pitch = p1; draw(); return; }
    (function step(t) {
      var u = Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - u, 3);
      yaw = y0 + (y1 - y0) * e; pitch = p0 + (p1 - p0) * e; draw();
      if (u < 1) anim = requestAnimationFrame(step);
    })(t0);
  }
  var drag = null;
  cv.addEventListener("pointerdown", function (e) { drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    yaw = drag.yaw - dx * 0.01; pitch = Math.max(-1.5, Math.min(1.5, drag.pitch + dy * 0.01)); draw();
  });
  cv.addEventListener("pointerup", function (e) {
    if (drag && !drag.moved) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, hit = -1, best = 1e9;
      pts.forEach(function (q) { var d = Math.hypot(q.x - x, q.y - y); if (d < q.r + 10 && d < best) { best = d; hit = q.k; } });
      show(hit === sel ? -1 : hit);
    }
    drag = null;
  });
  document.querySelectorAll("#axes-chart [data-view]").forEach(function (b) {
    b.addEventListener("click", function () { goTo(+b.getAttribute("data-view")); });
  });
  window.addEventListener("resize", draw);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
  draw();
})();
