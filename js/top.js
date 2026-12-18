/* トップページ：揚げたて時間・今日の営業・メニュー・QRコード */
(function () {
  "use strict";
  var H = window.Hokuhoku;

  // ---------- 今日の揚げたて時間（黒板） ----------
  // 確認用：アドレスの後ろに ?time=14:30 のように付けると、その時刻として表示する
  function nowMinutes() {
    var q = new URLSearchParams(location.search).get("time");
    var m = /^(\d{1,2}):(\d{2})$/.exec(q || "");
    if (m && +m[1] < 24 && +m[2] < 60) return { min: +m[1] * 60 + +m[2], test: true };
    var d = new Date();
    return { min: d.getHours() * 60 + d.getMinutes(), test: false };
  }

  // チョークで描いたレ点と、手書きの丸
  var CHECK_SVG = '<svg class="chalk-check" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M3.5,12.5 L9,19 L21,4.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CIRCLE_SVG = '<svg class="chalk-circle" viewBox="0 0 120 50" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
    '<path d="M20,9 C44,1 96,2 111,16 C123,30 98,46 58,46 C22,46 4,37 7,23 C10,13 26,6 44,5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

  function renderFry() {
    var clock = nowMinutes();
    var nowMin = clock.min;
    var isClosedDay = !clock.test && new Date().getDay() === H.SHOP.closedDay;
    var list = document.getElementById("fry-list");
    var nextIndex = -1;
    list.innerHTML = "";

    H.FRY_TIMES.forEach(function (t, i) {
      var m = H.toMinutes(t);
      // その時刻を過ぎたら「おわり」。10:00より前なら10:00が次
      var past = !isClosedDay && nowMin > m;
      var isNext = !past && !isClosedDay && nextIndex === -1;
      if (isNext) nextIndex = i;
      var li = document.createElement("li");
      li.className = "chalk-item" + (past ? " is-past" : "") + (isNext ? " is-next" : "");
      li.innerHTML =
        '<span class="chalk-arrow" aria-hidden="true">→</span>' +
        '<span class="chalk-item__time">' + t + (isNext ? CIRCLE_SVG : "") + "</span>" +
        (past ? CHECK_SVG : "") +
        '<span class="visually-hidden">' + (past ? "（終わりました）" : isNext ? "（次の揚げたて）" : "") + "</span>";
      list.appendChild(li);
    });

    var now = document.querySelector(".chalk-now");
    var label = document.getElementById("fry-label");
    var next = document.getElementById("fry-next");

    if (isClosedDay) {
      now.classList.add("is-done");
      label.textContent = "今日は定休日です。また明日どうぞ。";
      next.textContent = "";
      return;
    }
    if (nextIndex === -1) {
      // 18:00を過ぎたら、大きな時刻は出さずに一言だけ
      now.classList.add("is-done");
      label.textContent = "本日の揚げたては終了しました。また明日どうぞ。";
      next.textContent = "";
      return;
    }
    now.classList.remove("is-done");
    var t = H.FRY_TIMES[nextIndex];
    label.textContent = H.toMinutes(t) === nowMin ? "いま揚げたて！" : "次の揚げたては";
    next.textContent = t;
  }

  function renderStatus() {
    var el = document.getElementById("today-status");
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    if (now.getDay() === H.SHOP.closedDay) {
      el.textContent = "今日は定休日です";
      el.className = "today-status is-closed";
    } else if (nowMin >= H.toMinutes(H.SHOP.openTime) && nowMin < H.toMinutes(H.SHOP.closeTime)) {
      el.textContent = "ただいま営業中";
      el.className = "today-status is-open";
    } else {
      el.textContent = "ただいま営業時間外です";
      el.className = "today-status is-closed";
    }
  }

  // ---- メニューの絵：黒板と同じチョークの線で描いた小さなコロッケ ----
  // コロッケ（卵色）は全部同じ。右上の小さな絵（白）で中身がわかるようにする
  var CROQUETTE =
    '<path class="ck-egg" d="M13,38 C11,26 26,17 44,17 C62,17 77,25 76,38 C75,50 60,55 43,54 C26,53 14,48 13,38 Z"/>' +
    '<path class="ck-egg" d="M22,31 C26,25 33,22 40,21.5"/>' +
    '<path class="ck-dot" d="M30,40 l2,1 M40,33 l1.5,-1.5 M50,42 l2,0.5 M58,34 l1,1.8 M36,47 l2,-0.5 M47,26 l1.6,1 M62,44 l1.4,-1.4 M24,42 l1.2,1.6"/>';
  var ACCENT = {
    // じゃがいも（芽の点つき）
    danshaku: '<path d="M73,15 C76,7 91,6 94,14 C97,22 87,28 79,26 C73,24 71,20 73,15 Z"/><path class="ck-dot" d="M80,14 l1,1 M88,19 l1,1 M85,11 l1,1"/>',
    // ステーキの形の牛肉と、脂の線
    gyu: '<path d="M73,21 C71,13 80,9 87,12 C93,15 92,24 85,27 C79,29 74,26 73,21 Z"/><path d="M78,17 C80,15 83,14 85,15"/><path d="M87,13 L92,7"/><path d="M91,8 C89,5 91,2 93,3 C94,1 97,2 96,5 C99,5 99,8 96,9 C95,11 92,10 92,8"/>',
    // ふわっと立つ湯気（スパイスの香り）
    curry: '<path d="M76,26 C72,22 80,19 76,14 C73,10 79,8 77,4"/><path d="M85,26 C81,22 89,19 85,14 C82,10 88,8 86,4"/><path d="M94,26 C90,22 98,19 94,14"/>',
    // カニのはさみ
    crab: '<path d="M75,27 C70,19 74,8 85,7 C92,6 96,10 95,14 L87,14 C85,17 89,20 95,19 C94,25 84,29 75,27 Z"/><path class="ck-dot" d="M78,22 l1,1 M82,25 l1,0"/>',
    // 新じゃが（小さなじゃがいもと、芽の葉っぱ）
    shinjaga: '<path d="M74,19 C76,12 88,11 90,18 C92,25 84,29 78,27 C74,26 73,23 74,19 Z"/><path d="M84,12 C84,8 86,5 88,4"/><path d="M88,4 C92,2 96,4 96,7 C93,9 90,8 88,4 Z"/><path d="M86,7 C83,4 79,5 79,8 C82,10 85,9 86,7 Z"/>',
    // とうもろこし
    corn: '<path d="M77,27 C73,20 77,9 86,5 C92,3 95,8 93,14 C91,21 84,28 77,27 Z"/><path d="M80,23 L89,9 M83,25 L92,13 M78,18 L86,6 M79,14 L90,20 M81,10 L91,15"/><path d="M77,27 C80,20 85,18 88,20"/>',
    // かぼちゃ（すじと、へた）
    kabocha: '<path d="M72,19 C72,11 79,9 84,11 C89,9 96,11 96,19 C96,27 89,29 84,27 C79,29 72,27 72,19 Z"/><path d="M80,11.5 C77,16 77,22 80,27.5 M88,11.5 C91,16 91,22 88,27.5"/><path d="M84,11 C84,8 85,6 87,5"/>',
    // きのこ
    kinoko: '<path d="M71,18 C71,7 97,7 97,18 Z"/><path d="M80,18 L79,27 C83,28.5 86,28.5 89,27 L88,18"/><path class="ck-dot" d="M78,12 l1.5,0.5 M88,11 l1.5,0 M84,15 l1,1"/>'
  };
  function chalkArt(id) {
    return '<svg class="menu-art" viewBox="0 0 100 60" aria-hidden="true" focusable="false">' +
      '<g class="ck-white" transform="translate(-21 0) scale(1.2)">' + (ACCENT[id] || "") + "</g>" + '<g transform="translate(-9 2)">' + CROQUETTE + "</g>" + "</svg>";
  }

  function renderMenu() {
    var ul = document.getElementById("menu-list");
    var day = H.currentDay();
    var season = H.pickSeason(day.m);
    var q = H.dateFromQuery();
    // ?date= で確かめているときは、予約ページにも同じ日付を引きつぐ
    var dateParam = q.ok ? "&date=" + encodeURIComponent(q.text) : "";
    ul.innerHTML = H.menuFor(day.m).map(function (item) {
      var isSeason = !!item.season;
      var kind = isSeason
        ? '<p class="menu-card__kind">季節の1品・' + season.label + "（" + season.months + "）</p>"
        : '<p class="menu-card__kind">定番</p>';
      return '<li class="menu-card' + (isSeason ? " menu-card--season" : "") + '">' +
        '<span class="menu-card__art">' + chalkArt(item.id) + "</span>" +
        '<div class="menu-card__body">' + kind +
        "<h3>" + H.escapeHTML(item.name) + "</h3>" +
        '<p class="menu-card__price">' + H.yen(item.price) + "</p>" +
        '<p class="menu-card__desc">' + H.escapeHTML(item.desc) + "</p>" +
        '<a class="btn btn--small" href="reserve.html?item=' + encodeURIComponent(item.id) + dateParam + '">' +
        'これを取り置き<span class="visually-hidden">（' + H.escapeHTML(item.name) + "）</span></a>" +
        "</div></li>";
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderFry();
    renderStatus();
    renderMenu();
    H.renderQR(document.getElementById("site-qr"), H.SHOP.siteUrl,
      "このサイトのアドレス " + H.SHOP.siteUrl + " のQRコード");
    // 1分ごとに揚げたて表示を新しくする
    setInterval(function () { renderFry(); renderStatus(); }, 60000);
  });
})();
