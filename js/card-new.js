/* ポイントカード新規作成 */
(function () {
  "use strict";
  var H = window.Hokuhoku;

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("card-form");
    var alertBox = document.getElementById("form-alert");
    var nameInput = document.getElementById("name");
    var kanaInput = document.getElementById("kana");
    var telInput = document.getElementById("tel");
    var monthSelect = document.getElementById("birth-month");
    var agree = document.getElementById("agree");

    for (var m = 1; m <= 12; m++) {
      var o = document.createElement("option");
      o.value = String(m);
      o.textContent = m + "月";
      monthSelect.appendChild(o);
    }

    function toHalfWidth(s) {
      return String(s).replace(/[０-９－]/g, function (c) {
        return c === "－" ? "-" : String.fromCharCode(c.charCodeAt(0) - 0xfee0);
      });
    }

    var checks = [
      { field: nameInput, fn: function () {
        var v = nameInput.value.trim();
        if (!v) return "お名前を入れてください。";
        if (v.length > 30) return "お名前は30文字までで入れてください。";
        return "";
      } },
      { field: kanaInput, fn: function () {
        var v = kanaInput.value.trim();
        if (!v) return "";
        if (!/^[ぁ-ゖー\s　]+$/.test(v)) return "ふりがなは、ひらがなで入れてください。";
        return "";
      } },
      { field: telInput, fn: function () {
        var v = toHalfWidth(telInput.value.trim());
        if (!v) return "";
        if (!/^[0-9-]+$/.test(v)) return "電話番号は数字とハイフンだけで入れてください。";
        var d = v.replace(/-/g, "");
        if (d.length < 10 || d.length > 11) return "電話番号は10けたか11けたで入れてください。";
        return "";
      } },
      { field: agree, fn: function () {
        return agree.checked ? "" : "内容を読んで、チェックを入れてください。";
      } }
    ];

    checks.forEach(function (c) {
      var ev = c.field.type === "checkbox" ? "change" : "input";
      c.field.addEventListener(ev, function () {
        if (c.field.getAttribute("aria-invalid")) H.setError(c.field, c.fn());
      });
      if (c.field.type !== "checkbox") {
        c.field.addEventListener("blur", function () {
          if (c.field.value) H.setError(c.field, c.fn());
        });
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var count = 0;
      checks.forEach(function (c) {
        var msg = c.fn();
        H.setError(c.field, msg);
        if (msg) count++;
      });
      if (count) {
        H.showFormAlert(alertBox, "入力が足りないところが " + count + " か所あります。赤い文字の説明を見て直してください。");
        H.focusFirstError(form);
        return;
      }
      H.showFormAlert(alertBox, "");

      var cards = H.getCards();
      var no = H.newCardNo(cards);
      var now = new Date().toISOString();
      cards[no] = {
        no: no,
        name: nameInput.value.trim(),
        kana: kanaInput.value.trim(),
        tel: toHalfWidth(telInput.value.trim()),
        birthMonth: monthSelect.value,
        points: 1,
        createdAt: now,
        history: [{ at: now, add: 1, memo: "登録のお礼" }]
      };
      if (!H.saveCards(cards)) {
        H.showFormAlert(alertBox, "このブラウザでは保存できませんでした。プライベートモードなどを止めて、もう一度ためしてください。");
        alertBox.scrollIntoView({ block: "center" });
        return;
      }

      document.getElementById("done-name").textContent = cards[no].name;
      document.getElementById("done-no").textContent = H.formatCardNo(no);
      document.getElementById("go-card").href = "card.html?no=" + encodeURIComponent(no);
      form.hidden = true;
      var done = document.getElementById("done-view");
      done.hidden = false;
      window.scrollTo(0, 0);
      document.getElementById("done-title").focus();
    });
  });
})();
