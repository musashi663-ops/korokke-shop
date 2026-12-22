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

  // ---- 確認用のカード：どのブラウザでもすぐ試せるように、最初から入れておく ----
  // マイページ・予約ページの「カードNo参照」で「2－2222」と「2222」を入れると使える
  var DEMO_MEMBER = { no: "2-2222", name: "にせい", tel: "22222222222", stamps: 0, demo: true };
  // 本物のカード番号としては出さない番号（1-0001 は見本、2-2222 は確認用）
  var RESERVED_MEMBER_NOS = ["1-0001", DEMO_MEMBER.no];
  (function addDemoMember() {
    var members = load("hokuhoku.members", {});
    if (!members || typeof members !== "object" || Array.isArray(members)) return; // こわれたデータには手をつけない
    if (members[DEMO_MEMBER.no]) return; // もうあれば、そのまま（ほかのカードや予約も消さない）
    members[DEMO_MEMBER.no] = {
      no: DEMO_MEMBER.no, name: DEMO_MEMBER.name, tel: DEMO_MEMBER.tel, stamps: DEMO_MEMBER.stamps,
      demo: true, createdAt: new Date().toISOString()
    };
    save("hokuhoku.members", members);
  })();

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

  // ---- 日本語の文章を、言葉のまとまりごとに折り返す ----
  // ブラウザによっては「ソー／スなし」「〜ま／す。」のように1〜2文字だけ次の行にこぼれるので、
  // Intl.Segmenter で単語に分け、ひらがなの短い語（助詞など）や1文字の語を前の語にくっつけて、
  // まとまりを <span class="ph">（中では折り返さない）で囲む。最後のまとまりも3文字以上にする。
  var SKIP = "svg, code, .nb, .ph, .visually-hidden, .url-text, script, style";
  var AUTO_PHRASE = !!(window.CSS && CSS.supports && CSS.supports("word-break", "auto-phrase"));
  function phraseWrap(root) {
    if (!root || !window.Intl || !Intl.Segmenter) return; // 使えないブラウザでは何もしない
    var seg = new Intl.Segmenter("ja", { granularity: "word" });
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) {
      var t = walker.currentNode;
      if (!/[\u3040-\u30ff\u4e00-\u9fff]/.test(t.data)) continue; // 日本語がない文字列はそのまま
      if (t.parentElement.closest(SKIP)) continue;
      nodes.push(t);
    }
    nodes.forEach(function (t) {
      var chunks = [];
      Array.from(seg.segment(t.data)).forEach(function (s) {
        var w = s.segment;
        var last = chunks.length ? chunks[chunks.length - 1] : null;
        var ok = last !== null && !/^\s+$/.test(w) && !/\s$/.test(last);
        // 句読点・閉じかっこは行の頭に来ないよう、長さにかかわらず前にくっつける
        var prefix = /^[新小大真お]$/;
        if (ok && prefix.test(last)) { chunks[chunks.length - 1] += w; return; } // 「新」+「じゃが」など、前につく1文字
        var attach = ok && !prefix.test(w) && (/^[、。，．！？」』）)・〜ー]/.test(w) || (
          (!s.isWordLike || /^[\u3041-\u309f]{1,3}$/.test(w) || w.length === 1) && (last + w).length <= 7));
        // 「（」「「」などの開きかっこは、次の語の前にくっつける
        if (last !== null && /^[（「『(]+$/.test(last)) attach = true;
        if (attach) chunks[chunks.length - 1] += w;
        else chunks.push(w);
      });
      // 最後のまとまりが2文字以下なら、前のまとまりとくっつける
      if (chunks.length > 1 && chunks[chunks.length - 1].trim().length <= 2) {
        var tail = chunks.pop();
        chunks[chunks.length - 1] += tail;
      }
      if (chunks.length === 1 && chunks[0].trim().length > 12) return; // 長い1語はそのまま
      // 言葉の切れ目で改行できるブラウザ（word-break: auto-phrase）では、途中はブラウザにまかせて、
      // 最後のまとまり（4文字以上）だけを1かたまりにする
      if (AUTO_PHRASE && chunks.length > 1) {
        var tailText = chunks.pop();
        while (chunks.length && tailText.trim().length < 4) tailText = chunks.pop() + tailText;
        chunks = chunks.length ? [chunks.join(""), tailText] : [tailText];
      }
      // 全体を1つの span に入れる（見出しが flex のときも、1かたまりのまま並ぶように）
      var frag = document.createElement("span");
      chunks.forEach(function (c, i) {
        if (/^\s+$/.test(c) || (AUTO_PHRASE && i < chunks.length - 1)) { frag.appendChild(document.createTextNode(c)); return; }
        var span = document.createElement("span");
        span.className = "ph";
        span.textContent = c;
        frag.appendChild(span);
      });
      t.parentNode.replaceChild(frag, t);
    });
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---------- カード番号の2つの欄（□ － □□□□）：マイページと予約ページの「カードNo参照」で使う ----------
  // a：1けた目の欄、b：後ろ4けたの欄、next：その次の欄（お電話番号の下4けた）
  function halfDigits(v) {
    return String(v || "")
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[^0-9]/g, "");
  }
  function cardNoBoxes(a, b, next) {
    function caretEnd(el) {
      el.focus();
      try { el.setSelectionRange(el.value.length, el.value.length); } catch (err) { /* なにもしない */ }
    }
    // 「3-7284」「37284」「３－７２８４」などを、2つの欄に分けて入れる
    function putAll(text) {
      var d = halfDigits(text);
      a.value = d.charAt(0);
      b.value = d.slice(1, 5);
      if (b.value.length === 4 && next) caretEnd(next);
      else caretEnd(a.value ? b : a);
      fire();
    }
    function fire() {
      [a, b].forEach(function (el) { el.dispatchEvent(new CustomEvent("cardno-change", { bubbles: true })); });
    }
    function onA(e) {
      if (e && e.isComposing) return; // 日本語の変換中は待つ
      var d = halfDigits(a.value);
      if (d.length > 1) { putAll(d + b.value); return; }
      a.value = d;
      if (d) caretEnd(b);
      fire();
    }
    function onB(e) {
      if (e && e.isComposing) return;
      var d = halfDigits(b.value);
      b.value = d.slice(0, 4);
      if (d.length >= 4 && next && document.activeElement === b) caretEnd(next);
      fire();
    }
    a.addEventListener("input", onA);
    b.addEventListener("input", onB);
    a.addEventListener("compositionend", function () { onA(); });
    b.addEventListener("compositionend", function () { onB(); });
    [a, b].forEach(function (el) {
      el.addEventListener("paste", function (e) {
        var t = (e.clipboardData || window.clipboardData).getData("text");
        if (halfDigits(t).length >= 2) { e.preventDefault(); putAll(t); }
      });
    });
    // 空の欄で消すキー（Backspace）を押すと、前の欄へもどる
    function back(from, to) {
      from.addEventListener("keydown", function (e) {
        if (e.key === "Backspace" && from.value === "" && !e.isComposing) { e.preventDefault(); caretEnd(to); }
      });
    }
    back(b, a);
    if (next) back(next, b);
    return {
      value: function () {
        a.value = halfDigits(a.value).slice(0, 1);
        b.value = halfDigits(b.value).slice(0, 4);
        return a.value + "-" + b.value;
      },
      // まちがいの説明と、まちがっている欄を返す（まちがいがなければ msg は ""）
      check: function (sampleNo) {
        var x = a.value, y = b.value;
        if (!x && !y) return { msg: "カード番号を入れてください（例：3-7284）。", el: a };
        if (!x) return { msg: "カード番号の左の欄に、1けた目の数字を入れてください（例：3-7284 の「3」）。", el: a };
        if (x === "0") return { msg: "カード番号の1けた目は、1〜9の数字です。", el: a };
        if (y.length !== 4) return { msg: "カード番号の右の欄には、4けたの数字を入れてください（今は" + y.length + "けた）。", el: b };
        if (sampleNo && x + "-" + y === sampleNo) return { msg: sampleNo + " は見本の番号です。お手元のカードの番号を入れてください。", el: a };
        return { msg: "", el: null };
      },
      clear: function () { a.value = ""; b.value = ""; },
      a: a,
      b: b
    };
  }

  window.Hokuhoku = {
    DEMO_MEMBER: DEMO_MEMBER,
    RESERVED_MEMBER_NOS: RESERVED_MEMBER_NOS,
    cardNoBoxes: cardNoBoxes,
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
    phraseWrap: phraseWrap,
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
