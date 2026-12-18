/* =========================================================
   トップの木の看板：季節・イベントの飾り
   - 開いた日の日付（日本時間）で、飾りを自動で切り替えます。
   - アドレスの後ろに ?date=2027-04-01 のように付けると、その日の飾りで表示します（確認用）。
   - 飾りは店名の字に重ならない「置き場所」だけに置きます。
   ========================================================= */
(function () {
  "use strict";

  // ---------- 飾りの置き場所（看板 600×270 の中の座標。字に重ならない所） ----------
  var SLOT = {
    TL: [142, 33],   // 左上
    TR: [462, 33],   // 右上
    BL: [72, 228],   // 左下
    BC: [300, 234],  // 下のまん中
    BR: [540, 228]   // 右下
  };

  // ---------- 飾りの絵（それぞれ 0,0 を中心に、だいたい ±30 の大きさ） ----------
  function star(n, outer, inner) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) {
      var r = i % 2 ? inner : outer;
      var a = -Math.PI / 2 + (Math.PI * i) / n;
      pts.push((r * Math.cos(a)).toFixed(1) + "," + (r * Math.sin(a)).toFixed(1));
    }
    return pts.join(" ");
  }

  var DRAW = {
    // 桜の花びら
    petal: function () {
      return '<path d="M0,16 C-13,8 -13,-8 -5,-15 L0,-9 L5,-15 C13,-8 13,8 0,16 Z" fill="#f7bccd" stroke="#e0829f" stroke-width="1.5"/>' +
        '<path d="M0,12 L0,-4" stroke="#ec9db5" stroke-width="1.2"/>';
    },
    // 青葉
    leaf: function () {
      return '<path d="M0,-26 C15,-14 15,14 0,26 C-15,14 -15,-14 0,-26 Z" fill="#6aa84f" stroke="#3f7a2e" stroke-width="1.5"/>' +
        '<path d="M0,-22 L0,30 M0,-8 L8,-14 M0,2 L9,-4 M0,12 L8,6 M0,-8 L-8,-14 M0,2 L-9,-4 M0,12 L-8,6" stroke="#3f7a2e" stroke-width="1.3" fill="none"/>';
    },
    // 紅葉（もみじ）
    momiji: function () {
      return '<path d="M0,10 L0,30" stroke="#a5321a" stroke-width="2.5"/>' +
        '<polygon points="' + star(5, 25, 10) + '" fill="#d64a2a" stroke="#a5321a" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M0,0 L0,-22 M0,0 L21,-7 M0,0 L13,18 M0,0 L-13,18 M0,0 L-21,-7" stroke="#a5321a" stroke-width="1"/>';
    },
    // いちょう
    icho: function () {
      return '<path d="M0,16 L0,30" stroke="#a37812" stroke-width="2.5"/>' +
        '<path d="M0,16 L-22,-6 Q-13,-21 -2,-17 L0,-10 L2,-17 Q13,-21 22,-6 Z" fill="#f0c02f" stroke="#c4961a" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M0,14 L-12,-10 M0,14 L-5,-13 M0,14 L5,-13 M0,14 L12,-10" stroke="#d8a81f" stroke-width="1"/>';
    },
    // 椿
    tsubaki: function () {
      var s = '<path d="M6,10 C22,6 30,18 26,26 C16,26 8,20 6,10 Z" fill="#2f6b34" stroke="#1f4a23"/>' +
        '<path d="M-6,10 C-22,8 -28,20 -24,27 C-14,27 -8,20 -6,10 Z" fill="#2f6b34" stroke="#1f4a23"/>';
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + (2 * Math.PI * i) / 5;
        s += '<circle cx="' + (10 * Math.cos(a)).toFixed(1) + '" cy="' + (10 * Math.sin(a)).toFixed(1) + '" r="11" fill="#c8233a" stroke="#941628" stroke-width="1.2"/>';
      }
      return s + '<circle r="7" fill="#f6d04d" stroke="#d4a72a"/>';
    },
    // 雪
    snow: function () {
      function flake(x, y, r) {
        var d = "";
        for (var i = 0; i < 3; i++) {
          var a = (Math.PI * i) / 3;
          d += "M" + (x - r * Math.cos(a)).toFixed(1) + "," + (y - r * Math.sin(a)).toFixed(1) +
            " L" + (x + r * Math.cos(a)).toFixed(1) + "," + (y + r * Math.sin(a)).toFixed(1) + " ";
        }
        return '<path d="' + d + '" stroke="#6f9cc4" stroke-width="5" stroke-linecap="round"/>' +
          '<path d="' + d + '" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>';
      }
      return flake(-10, -8, 13) + flake(14, 12, 9) +
        '<circle cx="16" cy="-16" r="4" fill="#fff" stroke="#6f9cc4" stroke-width="1.5"/>' +
        '<circle cx="-16" cy="18" r="3.5" fill="#fff" stroke="#6f9cc4" stroke-width="1.5"/>';
    },
    // 鏡もち
    kagami: function () {
      return '<path d="M-26,18 L26,18 L22,30 L-22,30 Z" fill="#d9b07a" stroke="#8a5a2b" stroke-width="1.5"/>' +
        '<rect x="-28" y="13" width="56" height="6" rx="2" fill="#f1e2c4" stroke="#8a5a2b"/>' +
        '<ellipse cy="5" rx="25" ry="10" fill="#fffdf6" stroke="#b8a68a" stroke-width="1.5"/>' +
        '<ellipse cy="-8" rx="18" ry="8.5" fill="#fffdf6" stroke="#b8a68a" stroke-width="1.5"/>' +
        '<circle cy="-20" r="8" fill="#f08a24" stroke="#c4661a" stroke-width="1.5"/>' +
        '<path d="M2,-27 C8,-33 14,-31 15,-27 C10,-25 6,-25 2,-27 Z" fill="#3f8a3a" stroke="#2a5f27"/>';
    },
    // 松
    matsu: function () {
      var s = '<path d="M-24,24 C-8,10 4,0 22,-20" stroke="#7a4a24" stroke-width="4" fill="none" stroke-linecap="round"/>';
      [[-10, 10], [6, -4], [20, -18]].forEach(function (c) {
        for (var i = 0; i < 9; i++) {
          var a = -Math.PI + (Math.PI * i) / 8;
          s += '<path d="M' + c[0] + "," + c[1] + " L" + (c[0] + 14 * Math.cos(a)).toFixed(1) + "," + (c[1] + 14 * Math.sin(a)).toFixed(1) + '" stroke="#2f7a3a" stroke-width="2" stroke-linecap="round"/>';
        }
      });
      return s;
    },
    // 豆（ますに入った豆）
    mame: function () {
      var s = "";
      [[-12, -6], [-2, -9], [9, -6], [-7, -1], [4, -2], [14, -1], [24, 14], [-26, 16]].forEach(function (b) {
        s += '<ellipse cx="' + b[0] + '" cy="' + b[1] + '" rx="5" ry="4" fill="#f0d99a" stroke="#b8954a" stroke-width="1.2"/>';
      });
      return '<path d="M-20,0 L20,0 L17,24 L-17,24 Z" fill="#d9b07a" stroke="#7a4a24" stroke-width="1.8"/>' +
        '<path d="M-20,0 L20,0" stroke="#7a4a24" stroke-width="3"/>' + s;
    },
    // 鬼のお面
    oni: function () {
      return '<path d="M-15,-14 L-20,-32 L-6,-19 Z M15,-14 L20,-32 L6,-19 Z" fill="#f3e3b0" stroke="#8a6a2b" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<circle r="22" fill="#d6402e" stroke="#8f2418" stroke-width="2"/>' +
        '<path d="M-20,-8 C-14,-24 14,-24 20,-8 C12,-14 -12,-14 -20,-8 Z" fill="#3b2414"/>' +
        '<path d="M-14,-3 L-4,-6 M14,-3 L4,-6" stroke="#3b2414" stroke-width="2.5" stroke-linecap="round"/>' +
        '<circle cx="-8" cy="2" r="4.5" fill="#fff" stroke="#3b2414"/><circle cx="8" cy="2" r="4.5" fill="#fff" stroke="#3b2414"/>' +
        '<circle cx="-8" cy="2.5" r="2" fill="#3b2414"/><circle cx="8" cy="2.5" r="2" fill="#3b2414"/>' +
        '<path d="M-10,11 Q0,18 10,11 Z" fill="#7a1a12"/>' +
        '<path d="M-7,11 L-5,15 L-3,11 Z M7,11 L5,15 L3,11 Z" fill="#fff"/>';
    },
    // 桃の花
    momo: function () {
      var s = '<path d="M-28,22 C-12,14 2,10 26,-4" stroke="#7a4a24" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + (2 * Math.PI * i) / 5;
        s += '<ellipse cx="' + (9 * Math.cos(a)).toFixed(1) + '" cy="' + (9 * Math.sin(a)).toFixed(1) +
          '" rx="9" ry="8" transform="rotate(' + (i * 72) + " " + (9 * Math.cos(a)).toFixed(1) + " " + (9 * Math.sin(a)).toFixed(1) + ')" fill="#f59ab5" stroke="#d9668a" stroke-width="1.2"/>';
      }
      s += '<circle r="5" fill="#c94a6e"/>';
      for (var j = 0; j < 6; j++) {
        var b = (2 * Math.PI * j) / 6;
        s += '<circle cx="' + (6 * Math.cos(b)).toFixed(1) + '" cy="' + (6 * Math.sin(b)).toFixed(1) + '" r="1.4" fill="#f6d04d"/>';
      }
      return s + '<ellipse cx="20" cy="2" rx="5" ry="4" fill="#f59ab5" stroke="#d9668a"/>';
    },
    // ちょうちん
    chochin: function () {
      var s = '<path d="M0,-34 L0,-26" stroke="#3b2414" stroke-width="2"/>' +
        '<rect x="-10" y="-27" width="20" height="6" rx="1.5" fill="#2b2b2b"/>' +
        '<ellipse rx="17" ry="22" fill="#e8463a" stroke="#9e231b" stroke-width="1.5"/>';
      [-14, -7, 0, 7, 14].forEach(function (y) {
        var w = 17 * Math.sqrt(1 - (y * y) / (22 * 22));
        s += '<path d="M' + (-w).toFixed(1) + "," + y + " Q0," + (y + 3) + " " + w.toFixed(1) + "," + y + '" stroke="#9e231b" stroke-width="1" fill="none"/>';
      });
      return s + '<ellipse rx="6" ry="16" fill="#ffffff" fill-opacity="0.25"/>' +
        '<rect x="-10" y="21" width="20" height="6" rx="1.5" fill="#2b2b2b"/>';
    },
    // こいのぼり
    koinobori: function () {
      function carp(y, body, belly, s) {
        return '<g transform="translate(-24,' + y + ") scale(" + s + ')">' +
          '<path d="M0,0 C14,-11 38,-11 48,-3 L57,-11 L53,0 L57,11 L48,3 C38,11 14,11 0,0 Z" fill="' + body + '" stroke="#3b2414" stroke-width="1.4" stroke-linejoin="round"/>' +
          '<path d="M14,-5 Q18,0 14,5 M22,-6 Q26,0 22,6 M30,-6 Q34,0 30,6 M38,-5 Q42,0 38,5" stroke="' + belly + '" stroke-width="1.5" fill="none"/>' +
          '<circle cx="8" cy="-1" r="3.5" fill="#fff" stroke="#3b2414"/><circle cx="8" cy="-1" r="1.5" fill="#3b2414"/></g>';
      }
      return '<path d="M-26,-30 L-26,34" stroke="#7a4a24" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="-26" cy="-31" r="3" fill="#f2b544" stroke="#8a5a2b"/>' +
        carp(-16, "#3b5ba9", "#a9c1f0", 0.95) + carp(10, "#d6402e", "#f7b3a8", 0.8);
    },
    // 笹飾り（七夕）
    sasa: function () {
      var s = '<path d="M-22,32 C-14,6 -4,-14 14,-32" stroke="#4f8a3a" stroke-width="3" fill="none" stroke-linecap="round"/>';
      [[-14, 6, -40], [-6, -10, 30], [4, -22, -30], [-18, 18, 40], [8, -14, 60]].forEach(function (l) {
        s += '<path d="M0,0 C6,-4 16,-3 22,0 C16,3 6,4 0,0 Z" transform="translate(' + l[0] + "," + l[1] + ") rotate(" + l[2] + ')" fill="#6aa84f" stroke="#3f7a2e" stroke-width="1"/>';
      });
      [[-2, -4, "#e8463a"], [10, -18, "#f2c230"], [-12, 12, "#4a7bd0"]].forEach(function (t) {
        s += '<path d="M' + t[0] + "," + t[1] + " L" + t[0] + "," + (t[1] + 4) + '" stroke="#3b2414" stroke-width="1"/>' +
          '<rect x="' + (t[0] - 3.5) + '" y="' + (t[1] + 4) + '" width="7" height="18" fill="' + t[2] + '" stroke="#3b2414" stroke-width="0.8"/>';
      });
      return s;
    },
    // かぼちゃ（ハロウィン）
    pumpkin: function () {
      return '<path d="M0,-18 C1,-24 4,-27 8,-28" stroke="#3f7a2e" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="-12" cy="2" rx="14" ry="19" fill="#ec8a1f" stroke="#a9520e" stroke-width="1.5"/>' +
        '<ellipse cx="12" cy="2" rx="14" ry="19" fill="#ec8a1f" stroke="#a9520e" stroke-width="1.5"/>' +
        '<ellipse cx="0" cy="2" rx="12" ry="20" fill="#f39a2c" stroke="#a9520e" stroke-width="1.5"/>' +
        '<path d="M-14,-4 L-8,-10 L-4,-2 Z M14,-4 L8,-10 L4,-2 Z" fill="#3b2414"/>' +
        '<path d="M-14,7 L-9,10 L-5,7 L0,11 L5,7 L9,10 L14,7 L9,15 L0,13 L-9,15 Z" fill="#3b2414"/>';
    },
    // ヒイラギ
    holly: function () {
      var leaf = "M0,0 L5,-6 L10,-3 L14,-10 L20,-6 L25,-11 L30,-2 L25,2 L20,6 L14,3 L10,10 L5,6 Z";
      return '<path d="' + leaf + '" transform="rotate(-25)" fill="#2f7a3a" stroke="#1f4a23" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="' + leaf + '" transform="scale(-1,1) rotate(-25)" fill="#3b8a45" stroke="#1f4a23" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<circle cx="-4" cy="4" r="5" fill="#d0202e" stroke="#8f1420"/><circle cx="5" cy="5" r="5" fill="#d0202e" stroke="#8f1420"/>' +
        '<circle cx="0" cy="-3" r="5" fill="#e0303c" stroke="#8f1420"/>' +
        '<circle cx="-1.5" cy="-4.5" r="1.4" fill="#fff" fill-opacity="0.7"/>';
    },
    // サンタの帽子
    santa: function () {
      return '<path d="M-22,14 C-18,-8 0,-26 20,-24 C22,-16 18,-8 12,-6 C16,0 18,8 20,14 Z" fill="#d0202e" stroke="#8f1420" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<rect x="-26" y="10" width="50" height="12" rx="6" fill="#fffdf6" stroke="#c9b9a0" stroke-width="1.5"/>' +
        '<circle cx="22" cy="-22" r="6.5" fill="#fffdf6" stroke="#c9b9a0" stroke-width="1.5"/>';
    }
  };

  // ---------- 飾りの組み合わせ（k=絵, at=置き場所 or [x,y], r=向き(度), s=大きさ） ----------
  var THEMES = {
    spring: { label: "春（桜の花びら）", items: [
      { k: "petal", at: "TL", r: -25 }, { k: "petal", at: "TR", r: 40, s: 0.85 }, { k: "petal", at: "BR", r: 15, s: 1.1 }] },
    summer: { label: "夏（青葉）", items: [
      { k: "leaf", at: "TL", r: -40 }, { k: "leaf", at: "TR", r: 35, s: 0.9 }, { k: "leaf", at: "BL", r: 70, s: 0.85 }] },
    autumn: { label: "秋（紅葉といちょう）", items: [
      { k: "momiji", at: "TL", r: -15 }, { k: "icho", at: "TR", r: 25 }, { k: "momiji", at: "BR", r: 40, s: 0.8 }] },
    winter: { label: "冬（椿と雪）", items: [
      { k: "tsubaki", at: "TL", r: -12 }, { k: "snow", at: "TR", r: 15 }, { k: "snow", at: "BL", r: -20, s: 0.8 }] },
    shogatsu: { label: "お正月（鏡もちと松）", items: [
      { k: "matsu", at: "TL", r: -10 }, { k: "kagami", at: "BR", r: 4 }, { k: "matsu", at: "TR", r: 160, s: 0.8 }] },
    setsubun: { label: "節分（豆と鬼のお面）", items: [
      { k: "oni", at: "TR", r: 12 }, { k: "mame", at: "BL", r: -8 }, { k: "mame", at: "BR", r: 10, s: 0.75 }] },
    hina: { label: "ひな祭り（桃の花）", items: [
      { k: "momo", at: "TL", r: -15 }, { k: "momo", at: "TR", r: 160, s: 0.85 }, { k: "momo", at: "BR", r: 20, s: 0.9 }] },
    hanami: { label: "花見（桜の花びら多め＋ちょうちん）", items: [
      { k: "chochin", at: "TR", r: 6 },
      { k: "petal", at: "TL", r: -20 }, { k: "petal", at: [200, 24], r: 50, s: 0.65 },
      { k: "petal", at: [40, 84], r: -60, s: 0.75 }, { k: "petal", at: [525, 92], r: 25, s: 0.7 },
      { k: "petal", at: "BL", r: 30, s: 0.9 }, { k: "petal", at: "BC", r: -35, s: 0.8 },
      { k: "petal", at: "BR", r: 75 }] },
    kodomo: { label: "こどもの日（こいのぼり）", items: [
      { k: "koinobori", at: "TR", r: -6 }, { k: "koinobori", at: "TL", r: 5, s: 0.8 }] },
    tanabata: { label: "七夕（笹飾り）", items: [
      { k: "sasa", at: "TR", r: 8 }, { k: "sasa", at: "BL", r: -12, s: 0.85 }] },
    halloween: { label: "ハロウィン（かぼちゃ）", items: [
      { k: "pumpkin", at: "TR", r: 10, s: 0.9 }, { k: "pumpkin", at: "BL", r: -8 }, { k: "pumpkin", at: "BR", r: 14, s: 0.75 }] },
    xmas: { label: "クリスマス（ヒイラギとサンタの帽子）", items: [
      { k: "holly", at: "TL", r: -15 }, { k: "santa", at: "TR", r: 18 }, { k: "holly", at: "BR", r: 25, s: 0.85 }] }
  };

  // ---------- 日付から飾りを選ぶ ----------
  // イベントの期間（月*100+日 で比べる）。イベント中は季節の飾りの代わりに出す
  var EVENTS = [
    { id: "shogatsu", from: 1226, to: 101 },  // 年をまたぐ
    { id: "setsubun", from: 127, to: 203 },
    { id: "hina", from: 224, to: 303 },
    { id: "hanami", from: 325, to: 401 },
    { id: "kodomo", from: 428, to: 505 },
    { id: "tanabata", from: 630, to: 707 },
    { id: "halloween", from: 1024, to: 1031 },
    { id: "xmas", from: 1218, to: 1225 }
  ];

  function pickTheme(month, day) {
    var md = month * 100 + day;
    for (var i = 0; i < EVENTS.length; i++) {
      var e = EVENTS[i];
      var hit = e.from <= e.to ? (md >= e.from && md <= e.to) : (md >= e.from || md <= e.to);
      if (hit) return e.id;
    }
    if (month >= 3 && month <= 5) return "spring";
    if (month >= 6 && month <= 8) return "summer";
    if (month >= 9 && month <= 11) return "autumn";
    return "winter";
  }

  // 日本時間の今日（端末の時刻設定が海外でも、日本の日付にする）
  function pickSeason(month) {
    if (month >= 3 && month <= 5) return { id: "spring", label: "春" };
    if (month >= 6 && month <= 8) return { id: "summer", label: "夏" };
    if (month >= 9 && month <= 11) return { id: "autumn", label: "秋" };
    return { id: "winter", label: "冬" };
  }

  function todayJST() {
    var t = new Date(Date.now() + 9 * 60 * 60 * 1000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }

  // ?date=2027-04-01 を読む（正しい日付のときだけ使う）
  function dateFromQuery() {
    var v = new URLSearchParams(location.search).get("date");
    if (v === null) return { has: false };
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v.trim());
    if (m) {
      var y = +m[1], mo = +m[2], d = +m[3];
      var check = new Date(Date.UTC(y, mo - 1, d));
      if (check.getUTCMonth() === mo - 1 && check.getUTCDate() === d) {
        return { has: true, ok: true, y: y, m: mo, d: d, text: v.trim() };
      }
    }
    return { has: true, ok: false, text: v };
  }

  function render() {
    var g = document.getElementById("sign-deco");
    if (!g) return;
    var q = dateFromQuery();
    var day = q.ok ? q : todayJST();
    var id = pickTheme(day.m, day.d);
    var theme = THEMES[id];

    // トップの背景の写真も季節で切りかえる（3〜5月 春、6〜8月 夏、9〜11月 秋、12〜2月 冬）
    var season = pickSeason(day.m);
    var hero = document.querySelector(".top-hero");
    if (hero) {
      hero.classList.remove("season-spring", "season-summer", "season-autumn", "season-winter");
      hero.classList.add("season-" + season.id);
    }

    g.innerHTML = theme.items.map(function (it) {
      var p = typeof it.at === "string" ? SLOT[it.at] : it.at;
      return '<g class="deco deco--' + it.k + '" transform="translate(' + p[0] + "," + p[1] + ") rotate(" + (it.r || 0) + ") scale(" + (1.3 * (it.s || 1)).toFixed(2) + ')">' +
        DRAW[it.k]() + "</g>";
    }).join("");
    g.setAttribute("data-theme", id);

    var title = document.getElementById("sign-title");
    if (title) title.textContent = "木の看板「ばぁばのコロッケ屋」。飾り：" + theme.label;

    var note = document.getElementById("sign-check");
    if (note && q.has) {
      note.hidden = false;
      note.textContent = q.ok
        ? "確認用の表示：" + day.y + "年" + day.m + "月" + day.d + "日の飾り（" + theme.label + "）・背景（" + season.label + "）"
        : "?date= の形がちがうので、今日の飾りを出しています（例：?date=2027-04-01）";
    }
  }

  // ---------- 店名の字を「5歳の子が書いたような」字にする ----------
  // 1文字ずつ <tspan>（SVGの中の span）に分けて、傾き・上下のずれ・大きさをばらばらにする。
  // 乱数は「種（seed）」を決めた並びなので、開くたびに同じ形になる。
  function seededRandom(seed) {
    // mulberry32：同じ種からは、いつも同じ数の並びが出る小さな乱数のしくみ
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var KIDS_SEED = 20261217; // 固定の種（変えると字の並びの形が変わる）
  var TILT = 11;            // 傾き ±11度
  var SHIFT = 4;            // 上下のずれ ±4px
  var SIZE_MIN = 0.85, SIZE_MAX = 1.15; // 大きさ 0.85〜1.15倍

  function kidsLettering() {
    var rand = seededRandom(KIDS_SEED);
    var between = function (a, b) { return a + (b - a) * rand(); };
    var NS = "http://www.w3.org/2000/svg";
    document.querySelectorAll(".signboard__text[data-kids]").forEach(function (text) {
      var chars = Array.from(text.textContent.trim());
      var base = parseFloat(text.getAttribute("font-size")) || 40;
      var prevShift = 0;
      text.textContent = "";
      chars.forEach(function (ch) {
        var tspan = document.createElementNS(NS, "tspan");
        var shift = between(-SHIFT, SHIFT);
        tspan.textContent = ch;
        tspan.setAttribute("rotate", between(-TILT, TILT).toFixed(1));
        tspan.setAttribute("dy", (shift - prevShift).toFixed(1)); // dy は前の字からのずれなので差をとる
        tspan.setAttribute("font-size", (base * between(SIZE_MIN, SIZE_MAX)).toFixed(1));
        prevShift = shift;
        text.appendChild(tspan);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    kidsLettering();
    render();
  });
})();
