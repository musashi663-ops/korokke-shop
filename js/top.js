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

  function renderMenu() {
    var ul = document.getElementById("menu-list");
    ul.innerHTML = H.MENU.map(function (item) {
      return '<li class="menu-item">' +
        '<span class="menu-item__pic" aria-hidden="true" style="--c1:' + item.c1 + ';--c2:' + item.c2 + '"></span>' +
        "<div><h3>" + H.escapeHTML(item.name) +
        (item.tag ? '<span class="tag">' + H.escapeHTML(item.tag) + "</span>" : "") +
        '</h3><p class="price">' + H.yen(item.price) + "</p>" +
        "<p>" + H.escapeHTML(item.desc) + "</p></div></li>";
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
