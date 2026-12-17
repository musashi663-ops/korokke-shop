/* ポイント確認：登録内容・今のポイント・あと何ポイントで無料か・QRコード */
(function () {
  "use strict";
  var H = window.Hokuhoku;
  var cardNo = "";

  function notFound(msg) {
    document.getElementById("not-found-msg").textContent = msg;
    document.getElementById("not-found").hidden = false;
    document.getElementById("card-view").hidden = true;
  }

  function render() {
    var cards = H.getCards();
    var c = cards[cardNo];
    var e = H.escapeHTML;
    var goal = H.POINTS_FOR_FREE;

    document.getElementById("c-name").textContent = c.name;
    document.getElementById("c-no").textContent = H.formatCardNo(c.no);
    document.getElementById("c-points").textContent = c.points;

    var inRound = c.points % goal;           // 今の1枚分の中でたまっている数
    var remain = goal - inRound;             // 次の無料まであと
    var coupons = Math.floor(c.points / goal);

    var stamps = document.getElementById("stamps");
    stamps.innerHTML = "";
    for (var i = 1; i <= goal; i++) {
      var li = document.createElement("li");
      if (i <= inRound) {
        li.className = "is-filled";
        li.innerHTML = '<span class="visually-hidden">' + i + "ポイント目 たまっています</span>";
      } else {
        li.textContent = i === goal ? "無料" : String(i);
      }
      stamps.appendChild(li);
    }

    document.getElementById("c-remain").innerHTML =
      "あと <strong>" + remain + "</strong> ポイントでコロッケ1個無料";
    document.getElementById("c-coupons").innerHTML = coupons > 0
      ? "🎉 いま <strong>無料券 " + coupons + " 枚分</strong> たまっています（10ポイントで1枚）。"
      : "";

    var birth = c.birthMonth ? c.birthMonth + "月" : "（登録なし）";
    var created = new Date(c.createdAt);
    document.getElementById("c-info").innerHTML =
      "<div><dt>お名前</dt><dd>" + e(c.name) + (c.kana ? "<br><small>" + e(c.kana) + "</small>" : "") + "</dd></div>" +
      "<div><dt>カード番号</dt><dd>" + e(H.formatCardNo(c.no)) + "</dd></div>" +
      "<div><dt>電話番号</dt><dd>" + (c.tel ? e(c.tel) : "（登録なし）") + "</dd></div>" +
      "<div><dt>誕生月</dt><dd>" + e(birth) + "</dd></div>" +
      "<div><dt>つくった日</dt><dd>" + (isNaN(created) ? "-" : H.formatDateJa(created)) + "</dd></div>";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var raw = new URLSearchParams(location.search).get("no") || "";
    cardNo = H.normalizeCardNo(raw);
    if (!cardNo) return notFound("カード番号が指定されていません。カード番号を入れてください。");
    if (!H.isValidCardNo(cardNo)) return notFound("カード番号が正しくありません。もう一度入れてください。");
    if (!H.getCards()[cardNo]) return notFound("このブラウザでは、このカードが見つかりません。カードをつくったのと同じスマホ・ブラウザで開いてください。");

    document.getElementById("card-view").hidden = false;
    render();
    H.renderQR(document.getElementById("card-qr"), cardNo, "カード番号 " + H.formatCardNo(cardNo) + " のQRコード");

    document.querySelector('a[href="reserve.html"].btn').href = "reserve.html?card=" + encodeURIComponent(cardNo);

    document.getElementById("add-point").addEventListener("click", function () {
      var cards = H.getCards();
      var c = cards[cardNo];
      c.points += 1;
      c.history = c.history || [];
      c.history.push({ at: new Date().toISOString(), add: 1, memo: "来店（練習用）" });
      H.saveCards(cards);
      render();
      var msg = "1ポイント足しました。今 " + c.points + " ポイントです。";
      if (c.points % H.POINTS_FOR_FREE === 0) msg += " 10ポイントたまりました！コロッケ1個無料です。";
      document.getElementById("add-msg").textContent = msg;
    });
  });
})();
