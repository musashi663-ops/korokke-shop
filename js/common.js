/* =========================================================
   全ページ共通：お店の情報・メニュー・保存・QR・入力チェック
   ※練習用の見本です。データはこのブラウザの localStorage にだけ保存します。
   ========================================================= */
(function () {
  "use strict";

  // ---- お店の情報（すべて架空） ----
  var SHOP = {
    name: "ばぁばのコロッケ屋",
    address: "〒000-0000 架空県ころも市あげたて町1-2-3（架空の住所です）",
    tel: "000-0000-0000（架空の番号です）",
    openTime: "10:00",
    closeTime: "19:00",
    closedDay: 3, // 0=日曜 … 3=水曜
    closedDayLabel: "毎週水曜日",
    siteUrl: "https://musashi663-ops.github.io/korokke-shop/"
  };

  // 揚げたての時間（毎日このとおりに揚げる設定）
  var FRY_TIMES = ["10:00", "12:00", "14:00", "16:00", "18:00"]; // 2時間おき

  // ---- メニュー ----
  // 定番：いつでもある5品
  var REGULAR = [
    { id: "danshaku", name: "男爵いものほくほくコロッケ", price: 150,
      desc: "いちばん人気。じゃがいもと玉ねぎだけの、まっすぐな味。" },
    { id: "gyu", name: "牛肉コロッケ", price: 190,
      desc: "甘辛く炒めた牛肉がたっぷり。ソースなしでもおいしい。" },
    { id: "curry", name: "カレーコロッケ", price: 170,
      desc: "スパイスがふわっと香る、少し大人の味。" },
    { id: "crab", name: "カニクリームコロッケ", price: 240,
      desc: "とろっとしたクリーム。やけどに気をつけて。" },
    { id: "ebi", name: "エビフライ", price: 200, unit: "1本", counter: "本",
      desc: "ぷりっとしたエビを、さくさくの衣で。" }
  ];
  // 季節の1品：トップの背景と同じ月の区切りで入れかわる
  var SEASONAL = {
    spring: { id: "shinjaga", name: "新じゃがコロッケ", price: 170,
      desc: "皮のうすい新じゃがを、皮ごとつぶしました。春のみずみずしい味。" },
    summer: { id: "corn", name: "とうもろこしコロッケ", price: 170,
      desc: "甘いとうもろこしが、ぷちぷちはじけます。" },
    autumn: { id: "kabocha", name: "かぼちゃコロッケ", price: 170,
      desc: "やさしい甘さ。小さなお子さまにも。" },
    winter: { id: "kinoko", name: "きのこクリームコロッケ", price: 230,
      desc: "冬だけの味。3種のきのこを使っています。" }
  };
  var SEASONS = {
    spring: { id: "spring", label: "春", months: "3〜5月", endMonth: 5 },
    summer: { id: "summer", label: "夏", months: "6〜8月", endMonth: 8 },
    autumn: { id: "autumn", label: "秋", months: "9〜11月", endMonth: 11 },
    winter: { id: "winter", label: "冬", months: "12〜2月", endMonth: 2 }
  };
  Object.keys(SEASONAL).forEach(function (k) { SEASONAL[k].season = k; });

  // 月（1〜12）から季節を決める：3〜5月 春、6〜8月 夏、9〜11月 秋、12〜2月 冬
  function pickSeason(month) {
    if (month >= 3 && month <= 5) return SEASONS.spring;
    if (month >= 6 && month <= 8) return SEASONS.summer;
    if (month >= 9 && month <= 11) return SEASONS.autumn;
    return SEASONS.winter;
  }

  // 今日の日付（日本時間）
  function todayJST() {
    var t = new Date(Date.now() + 9 * 60 * 60 * 1000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }
  // アドレスの ?date=2027-04-01 を読む（正しい日付のときだけ使う。確認用）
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
  // 表示に使う「今日」：?date= が正しければその日、なければ本当の今日
  function currentDay() {
    var q = dateFromQuery();
    return q.ok ? q : todayJST();
  }

  // その月に出すメニュー（定番5品＋季節の1品）
  function menuFor(month) {
    return REGULAR.concat([SEASONAL[pickSeason(month).id]]);
  }
  // 全部の品（前の予約の表示などに使う）
  var MENU = REGULAR.concat([SEASONAL.spring, SEASONAL.summer, SEASONAL.autumn, SEASONAL.winter]);

  var POINTS_FOR_FREE = 10; // 10ポイントでコロッケ1個無料

  // ---- 保存（localStorage） ----
  var KEYS = {
    reservations: "hokuhoku.reservations",
    cards: "hokuhoku.cards"
  };

  function load(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---- 表示の手伝い ----
  function yen(n) {
    return n.toLocaleString("ja-JP") + "円";
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function toDateValue(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function parseDateValue(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d.getTime()) ? null : d;
  }
  var WEEK = ["日", "月", "火", "水", "木", "金", "土"];
  function formatDateJa(d) {
    return (d.getMonth() + 1) + "月" + d.getDate() + "日（" + WEEK[d.getDay()] + "）";
  }
  function toMinutes(hhmm) {
    var p = hhmm.split(":");
    return (+p[0]) * 60 + (+p[1]);
  }

  function findMenu(id) {
    for (var i = 0; i < MENU.length; i++) if (MENU[i].id === id) return MENU[i];
    return null;
  }

  // ---- カード番号（12けた。最後の1けたは打ちまちがい確認用のチェック数字） ----
  function luhnCheckDigit(body) {
    var sum = 0;
    var double = true;
    for (var i = body.length - 1; i >= 0; i--) {
      var n = +body.charAt(i);
      if (double) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
      double = !double;
    }
    return String((10 - (sum % 10)) % 10);
  }
  function isValidCardNo(no) {
    return /^\d{12}$/.test(no) && luhnCheckDigit(no.slice(0, 11)) === no.charAt(11);
  }
  function normalizeCardNo(input) {
    // 全角数字を半角に、空白やハイフンを取りのぞく
    return String(input || "")
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); })
      .replace(/[\s\-‐－ー―]/g, "");
  }
  function formatCardNo(no) {
    return no.replace(/(\d{4})(?=\d)/g, "$1 ");
  }
  function newCardNo(existing) {
    var no;
    do {
      var body = "8"; // ばぁばのコロッケ屋のカードは8から始まる
      var arr = new Uint32Array(10);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(arr);
      } else {
        for (var k = 0; k < 10; k++) arr[k] = Math.floor(Math.random() * 10);
      }
      for (var i = 0; i < 10; i++) body += String(arr[i] % 10);
      no = body + luhnCheckDigit(body);
    } while (existing && existing[no]);
    return no;
  }

  function getCards() { return load(KEYS.cards, {}); }
  function saveCards(cards) { return save(KEYS.cards, cards); }

  // ---- QRコード（qrcode-generator を使用） ----
  function renderQR(container, text, label) {
    if (!container) return;
    if (typeof window.qrcode !== "function") {
      container.textContent = "QRコードを表示できませんでした。";
      return;
    }
    var qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    container.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
    var svg = container.querySelector("svg");
    if (svg) {
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", label || ("QRコード：" + text));
    }
  }

  // ---- 入力チェックの表示（alert は使わない） ----
  function setError(field, message) {
    var errId = field.getAttribute("data-error") || (field.id + "-error");
    var el = document.getElementById(errId);
    if (message) {
      field.setAttribute("aria-invalid", "true");
      if (el) { el.textContent = message; el.hidden = false; }
    } else {
      field.removeAttribute("aria-invalid");
      if (el) { el.textContent = ""; el.hidden = true; }
    }
  }
  function focusFirstError(form) {
    var first = form.querySelector('[aria-invalid="true"]');
    if (first) {
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: "center" });
    }
  }
  function showFormAlert(el, message) {
    if (!el) return;
    if (message) { el.textContent = message; el.hidden = false; }
    else { el.textContent = ""; el.hidden = true; }
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.Hokuhoku = {
    SHOP: SHOP,
    FRY_TIMES: FRY_TIMES,
    MENU: MENU,
    REGULAR: REGULAR,
    SEASONAL: SEASONAL,
    SEASONS: SEASONS,
    pickSeason: pickSeason,
    todayJST: todayJST,
    dateFromQuery: dateFromQuery,
    currentDay: currentDay,
    menuFor: menuFor,
    POINTS_FOR_FREE: POINTS_FOR_FREE,
    KEYS: KEYS,
    load: load,
    save: save,
    yen: yen,
    pad2: pad2,
    toDateValue: toDateValue,
    parseDateValue: parseDateValue,
    formatDateJa: formatDateJa,
    toMinutes: toMinutes,
    findMenu: findMenu,
    isValidCardNo: isValidCardNo,
    normalizeCardNo: normalizeCardNo,
    formatCardNo: formatCardNo,
    newCardNo: newCardNo,
    getCards: getCards,
    saveCards: saveCards,
    renderQR: renderQR,
    setError: setError,
    focusFirstError: focusFirstError,
    showFormAlert: showFormAlert,
    escapeHTML: escapeHTML
  };
})();
