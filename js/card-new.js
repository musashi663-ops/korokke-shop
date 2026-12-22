/* ポイントカードをつくる：お名前とお電話番号 → カード番号（例 3-7284）を出して、二つ折りのカードを見せる
   ※練習用の見本です。データはこのブラウザの localStorage にだけ保存します（サーバーには送りません）。 */
(function () {
  "use strict";
  var H = window.Hokuhoku;
  var MEMBERS_KEY = "hokuhoku.members"; // カード番号 → { no, name, tel, stamps, createdAt }
  // 入力前に見せる見本のカード。1-0001 は見本だけに使い、本物のカード番号としては出さない
  var SAMPLE = { name: "じいじ", no: "1-0001", stamps: 0 };
  var STAMPS = 20;
  var NAME_MAX = 20;

  // ---------- 入力をそろえる ----------
  // お名前：半角の英数字・記号・カタカナ・スペースを、全角に直す（エラーにはしない）
  function toFullWidthName(s) {
    return String(s)
      .replace(/[\uFF61-\uFF9F]+/g, function (m) { return m.normalize("NFKC"); }) // 半角カタカナ → 全角
      .replace(/[\u0021-\u007E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0xFEE0); })
      .replace(/ /g, "\u3000")            // 半角スペース → 全角スペース
      .replace(/\u3000{2,}/g, "\u3000")   // スペースが続いたら1つに
      .replace(/^\u3000+|\u3000+$/g, ""); // 前後のスペースはとる
  }
  // お電話番号：全角数字・ハイフン・すき間をとって、半角の数字だけにする
  function toTelDigits(s) {
    return String(s)
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[\s\u3000\-‐－―ー−()（）]/g, "");
  }

  function checkName(v) {
    if (!v) return "お名前を入れてください。ニックネームでも大丈夫です。";
    if (v.length > NAME_MAX) return "お名前は" + NAME_MAX + "文字までで入れてください（今は" + v.length + "文字）。";
    return "";
  }
  function checkTel(v) {
    if (!v) return "お電話番号を入れてください。";
    if (/[^0-9]/.test(v)) return "お電話番号は数字で入れてください（例：090-1234-5678）。";
    if (v.charAt(0) !== "0") return "お電話番号は「0」から始まる番号で入れてください（例：090-1234-5678）。";
    if (v.length < 10) return "お電話番号のけた数が足りません（今は" + v.length + "けた）。市外局番から10けたか11けたで入れてください。";
    if (v.length > 11) return "お電話番号のけた数が多いようです（今は" + v.length + "けた）。10けたか11けたで入れてください。";
    return "";
  }

  // ---------- カード番号：数字1けた-数字4けた（例 3-7284）。連番にせず、ほかと重ならないように ----------
  function randomInt(max) {
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] % max;
    }
    return Math.floor(Math.random() * max);
  }
  function newMemberNo(members) {
    var no;
    do {
      no = (1 + randomInt(9)) + "-" + H.pad2(randomInt(100)) + H.pad2(randomInt(100)); // 1けた目は1〜9
    } while (members[no] || no === SAMPLE.no || H.RESERVED_MEMBER_NOS.indexOf(no) >= 0); // 見本・確認用の番号は出さない
    return no;
  }

  // エラーを出す（言葉のまとまりで折り返して、最後の1〜2文字がこぼれないように）
  function setErr(field, msg) {
    H.setError(field, msg);
    if (msg) H.phraseWrap(document.getElementById(field.id + "-error"));
  }

  // ---------- カードを描く ----------
  function renderStamps(ol, from, to, filled) {
    ol.innerHTML = "";
    for (var i = from; i <= to; i++) {
      var li = document.createElement("li");
      li.className = "pcard__stamp" + (i <= filled ? " is-stamped" : "");
      li.innerHTML = '<span aria-hidden="true">' + i + "</span>" +
        '<span class="visually-hidden">' + i + "個目" + (i <= filled ? "（押してあります）" : "") + "</span>";
      ol.appendChild(li);
    }
  }
  // 長いお名前は、1行に入るように字を小さくする
  function fitName(el) {
    var box = el.parentElement;
    el.style.fontSize = "";
    var size = parseFloat(getComputedStyle(el).fontSize);
    var min = size * 0.55;
    while (el.scrollWidth > box.clientWidth && size > min) {
      size -= 0.5;
      el.style.fontSize = size + "px";
    }
  }
  function showCard(m) {
    document.getElementById("done-name").textContent = m.name;
    document.getElementById("done-no").textContent = m.no;
    document.getElementById("pc-name").textContent = m.name;
    document.getElementById("pc-no").textContent = m.no;
    H.renderQR(document.getElementById("pc-qr"), H.SHOP.siteUrl, "ばぁばのコロッケ屋のサイト " + H.SHOP.siteUrl + " のQRコード");
    renderStamps(document.getElementById("stamps-left"), 1, 10, m.stamps || 0);
    renderStamps(document.getElementById("stamps-right"), 11, STAMPS, m.stamps || 0);
    fitName(document.querySelector(".pcard__name"));
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("card-form");
    var alertBox = document.getElementById("form-alert");
    var nameInput = document.getElementById("name");
    var telInput = document.getElementById("tel");
    // 説明の文が、最後に1〜2文字だけ次の行にこぼれないようにする（js/common.js）
    H.phraseWrap(document.querySelector("main .narrow"));

    // 入力前は、見本のカードを出しておく（PCは入力欄の横、スマホは入力欄の下）
    showCard(SAMPLE);
    window.addEventListener("resize", function () { fitName(document.querySelector(".pcard__name")); });

    // 入力欄からはなれたときに、そろえた形に書きかえる（打っている途中は、日本語の変換をじゃましないよう何もしない）
    // 「カードをつくる」ボタンを押したときは、ここではエラーを出さない
    // （先にエラーが出るとボタンが下にずれて、押したのに何も起きなくなるため。チェックは送るときにまとめて行う）
    function toSubmit(e) { return e.relatedTarget && e.relatedTarget.type === "submit"; }
    nameInput.addEventListener("blur", function (e) {
      nameInput.value = toFullWidthName(nameInput.value);
      if (toSubmit(e)) return;
      if (nameInput.value || nameInput.getAttribute("aria-invalid")) setErr(nameInput, checkName(nameInput.value));
    });
    telInput.addEventListener("blur", function (e) {
      telInput.value = toTelDigits(telInput.value);
      if (toSubmit(e)) return;
      if (telInput.value || telInput.getAttribute("aria-invalid")) setErr(telInput, checkTel(telInput.value));
    });
    // まちがいが直ったら、すぐにエラーの表示を消す
    nameInput.addEventListener("input", function () {
      if (nameInput.getAttribute("aria-invalid")) setErr(nameInput, checkName(toFullWidthName(nameInput.value)));
    });
    telInput.addEventListener("input", function () {
      if (telInput.getAttribute("aria-invalid")) setErr(telInput, checkTel(toTelDigits(telInput.value)));
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      nameInput.value = toFullWidthName(nameInput.value);
      telInput.value = toTelDigits(telInput.value);
      var errs = [[nameInput, checkName(nameInput.value)], [telInput, checkTel(telInput.value)]];
      var count = 0;
      errs.forEach(function (x) { setErr(x[0], x[1]); if (x[1]) count++; });
      if (count) {
        H.showFormAlert(alertBox, "直してほしいところが " + count + " か所あります。赤い文字の説明を見てください。");
        H.phraseWrap(alertBox);
        H.focusFirstError(form);
        return;
      }
      H.showFormAlert(alertBox, "");

      var members = H.load(MEMBERS_KEY, {});
      var no = newMemberNo(members);
      var m = { no: no, name: nameInput.value, tel: telInput.value, stamps: 0, createdAt: new Date().toISOString() };
      members[no] = m;
      if (!H.save(MEMBERS_KEY, members)) {
        H.showFormAlert(alertBox, "このブラウザでは保存できませんでした。プライベートモードなどを止めて、もう一度ためしてください。");
        alertBox.scrollIntoView({ block: "center" });
        return;
      }

      // 入力欄をしまい、見本を本物のカードに切りかえる（「見本」の表示も消す）
      document.getElementById("form-view").hidden = true;
      document.getElementById("pcard-layout").classList.add("is-done");
      var done = document.getElementById("done-view");
      done.classList.remove("is-sample");
      document.getElementById("sample-title").hidden = true;
      document.getElementById("done-head").hidden = false;
      document.getElementById("done-btns").hidden = false;
      done.setAttribute("aria-labelledby", "done-title");
      showCard(m);
      H.phraseWrap(done.querySelector(".pcard-done__head"));
      window.scrollTo(0, 0);
      document.getElementById("done-title").focus();
    });
  });
})();
