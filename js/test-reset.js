/* =========================================================
   ▼テスト用リセットボタン（テスト中だけ使う。できあがったら、このファイルごと消す）
   - 上のメニューの「テスト用リセットボタン」を押すと、画面の中で確かめてから、
     このブラウザの hokuhoku.* のデータ（つくったカード、予約、まちがいの回数、止まっている時間など）を消す
   - 確認用カード 2-2222（にせい）は、消したあとすぐ足し直す
   - 消したら「消しました」と出して、そのページを読み込み直す
   ========================================================= */
(function () {
  "use strict";

  var PREFIX = "hokuhoku.";
  var DEMO = { no: "2-2222", name: "にせい", tel: "22222222222", stamps: 0 };

  function clearAll() {
    [window.localStorage, window.sessionStorage].forEach(function (store) {
      try {
        var keys = [];
        for (var i = 0; i < store.length; i++) {
          var k = store.key(i);
          if (k && k.indexOf(PREFIX) === 0) keys.push(k);
        }
        keys.forEach(function (k) { store.removeItem(k); });
      } catch (e) { /* 使えないときは何もしない */ }
    });
    // 確認用カードを足し直す（js/common.js の内容と同じ）
    var d = (window.Hokuhoku && window.Hokuhoku.DEMO_MEMBER) || DEMO;
    var members = {};
    members[d.no] = { no: d.no, name: d.name, tel: d.tel, stamps: d.stamps || 0, demo: true, createdAt: new Date().toISOString() };
    try { window.localStorage.setItem(PREFIX + "members", JSON.stringify(members)); } catch (e) { /* 何もしない */ }
  }

  function buildDialog() {
    var dlg = document.createElement("div");
    dlg.className = "test-reset";
    dlg.hidden = true;
    dlg.innerHTML =
      '<div class="test-reset__box" role="alertdialog" aria-modal="true" aria-labelledby="test-reset-title" aria-describedby="test-reset-msg">' +
      '<p class="test-reset__tag">テスト用</p>' +
      '<p class="test-reset__title" id="test-reset-title">テスト用リセット</p>' +
      '<p class="test-reset__msg" id="test-reset-msg">テスト用のデータをすべて消します。よろしいですか？</p>' +
      '<p class="test-reset__note">このブラウザの、つくったカード・予約・まちがいの回数・止まっている時間などを消します。確認用カード <span class="nb">2-2222（にせい）</span>は残ります。</p>' +
      '<div class="test-reset__btns">' +
      '<button type="button" class="btn btn--ghost" data-act="no">やめる</button>' +
      '<button type="button" class="btn test-reset__ok" data-act="yes">消す</button>' +
      '</div></div>';
    document.body.appendChild(dlg);
    return dlg;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("test-reset-btn");
    if (!btn) return;
    var dlg = null;
    var busy = false;

    function close() {
      if (busy) return;
      dlg.hidden = true;
      document.removeEventListener("keydown", onKey);
      btn.focus();
    }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") { // 確かめる画面の中だけを行き来する
        var f = dlg.querySelectorAll("button:not([disabled])");
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    btn.addEventListener("click", function () {
      if (!dlg) {
        dlg = buildDialog();
        if (window.Hokuhoku && window.Hokuhoku.phraseWrap) window.Hokuhoku.phraseWrap(dlg);
        dlg.addEventListener("click", function (e) {
          if (e.target === dlg) { close(); return; }
          var b = e.target.closest("[data-act]");
          if (!b) return;
          if (b.getAttribute("data-act") === "no") { close(); return; }
          busy = true;
          clearAll();
          var box = dlg.querySelector(".test-reset__box");
          box.innerHTML = '<p class="test-reset__tag">テスト用</p><p class="test-reset__title" id="test-reset-title" role="status" tabindex="-1">消しました</p>' +
            '<p class="test-reset__msg">ページを読み込み直します。</p>';
          box.querySelector(".test-reset__title").focus();
          setTimeout(function () { window.location.reload(); }, 1200);
        });
      }
      dlg.hidden = false;
      document.addEventListener("keydown", onKey);
      dlg.querySelector('[data-act="no"]').focus();
    });
  });
})();
