/* カード番号入力 → ポイント確認ページへ */
(function () {
  "use strict";
  var H = window.Hokuhoku;

  function check(raw) {
    var no = H.normalizeCardNo(raw);
    if (!no) return { msg: "カード番号を入れてください。" };
    if (/\D/.test(no)) return { msg: "カード番号は数字だけです。数字以外の文字を消してください。" };
    if (no.length !== 12) return { msg: "カード番号は12けたです。（今は" + no.length + "けた）" };
    if (!H.isValidCardNo(no)) return { msg: "カード番号がちがうようです。数字をもう一度たしかめてください。" };
    if (!H.getCards()[no]) return { msg: "このブラウザでは、このカードが見つかりません。カードをつくったのと同じスマホ・ブラウザで開いてください。" };
    return { no: no, msg: "" };
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("login-form");
    var input = document.getElementById("card-no");

    input.addEventListener("input", function () {
      if (input.getAttribute("aria-invalid")) H.setError(input, check(input.value).msg);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var r = check(input.value);
      H.setError(input, r.msg);
      if (r.msg) { input.focus(); return; }
      location.href = "card.html?no=" + encodeURIComponent(r.no);
    });

    // このブラウザでつくったカードを一覧にする（練習用に便利なように）
    var cards = H.getCards();
    var nos = Object.keys(cards);
    if (nos.length) {
      var ul = document.getElementById("recent-list");
      ul.innerHTML = nos.map(function (no) {
        return '<li><a href="card.html?no=' + encodeURIComponent(no) + '">' +
          H.escapeHTML(cards[no].name) + " さん（" + H.formatCardNo(no) + "）</a></li>";
      }).join("");
      document.getElementById("recent").hidden = false;
    }
  });
})();
