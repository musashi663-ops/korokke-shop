/* トップページ：揚げたて時間・今日の営業・メニュー・QRコード */
(function () {
  "use strict";
  var H = window.Hokuhoku;

  function renderFry() {
    var now = new Date();
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var isClosedDay = now.getDay() === H.SHOP.closedDay;
    var list = document.getElementById("fry-list");
    var nextIndex = -1;
    list.innerHTML = "";

    H.FRY_TIMES.forEach(function (t, i) {
      var li = document.createElement("li");
      var m = H.toMinutes(t);
      // 揚げてから15分間は「揚げたて」とみなす
      var past = !isClosedDay && m + 15 <= nowMin;
      if (!past && nextIndex === -1 && !isClosedDay) nextIndex = i;
      li.textContent = t;
      if (past) {
        li.classList.add("is-past");
        var s = document.createElement("small");
        s.textContent = "おわり";
        li.appendChild(s);
      }
      list.appendChild(li);
    });

    var label = document.getElementById("fry-label");
    var next = document.getElementById("fry-next");
    var sub = document.getElementById("fry-sub");

    if (isClosedDay) {
      label.textContent = "今日は";
      next.textContent = "定休日です";
      sub.textContent = "水曜日はお休みです。明日の11:00から揚げはじめます。";
      return;
    }
    if (nextIndex === -1) {
      label.textContent = "今日の揚げたては";
      next.textContent = "おわりました";
      sub.textContent = "また明日、11:00から揚げはじめます。";
      return;
    }
    var li = list.children[nextIndex];
    li.classList.add("is-next");
    var t = H.FRY_TIMES[nextIndex];
    var diff = H.toMinutes(t) - nowMin;
    next.textContent = t;
    if (diff <= 0) {
      label.textContent = "いま揚げたて！";
      sub.textContent = t + "に揚がったばかりです。お早めにどうぞ。";
    } else {
      label.textContent = "次の揚げたては";
      var h = Math.floor(diff / 60), m2 = diff % 60;
      sub.textContent = "あと" + (h ? h + "時間" : "") + (m2 || !h ? m2 + "分" : "") + "で揚がります。";
    }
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
