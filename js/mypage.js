/* マイページ：カード番号（例 3-7284）＋お電話番号の下4けたで入り、ご予約とスタンプを見る
   ※練習用の見本です。データはこのブラウザの localStorage にだけ保存します（サーバーには送りません）。

   ■ 予約ページとつなぐときのメモ
   予約（localStorage の hokuhoku.reservations の1件）に、次の項目を足すと、ここに出るようになります。
     memberNo: "3-7284"          … マイページのカード番号（hokuhoku.members の番号）
   ここで使う項目：no（予約番号）, date（"2026-12-24"）, time（"14:00"）,
     items（[{ name, qty, counter }]）, count, total, status（キャンセルしたら "cancelled"）, cancelledAt
   今の予約ページは memberNo をまだ保存しないので、予約は0件として表示します（こわれません）。 */
(function () {
  "use strict";
  var H = window.Hokuhoku;
  var MEMBERS_KEY = "hokuhoku.members";        // カードをつくるページと同じ
  var LOCK_KEY = "hokuhoku.mypage.lock";        // まちがえた回数と、入れない時間
  var SESSION_KEY = "hokuhoku.mypage.session";  // 入っているカード番号（タブを閉じたら消える）
  var SAMPLE_NO = "1-0001";                     // カードをつくるページの見本の番号
  var MAX_FAILS = 5;
  var LOCK_MS = 5 * 60 * 1000;                  // 5回まちがえたら5分入れない
  var CANCEL_LIMIT_MS = 60 * 60 * 1000;         // キャンセルは受け取りの1時間前まで
  var STAMPS = 20;

  var form, alertBox, noInput, telInput, loginBtn, cardNo, lockTimer = null;
  var member = null;

  // ---------- 入力をそろえる ----------
  function toHalf(s) {
    return String(s)
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[\s\u3000]/g, "");
  }
  function normalizeTel4(s) {
    return toHalf(s).replace(/[‐－―ー−‑–—-]/g, "");
  }
  function checkTel4(v) {
    if (!v) return "お電話番号の下4けたを入れてください（例：5678）。";
    if (/[^0-9]/.test(v)) return "お電話番号の下4けたは、数字で入れてください（例：5678）。";
    if (v.length !== 4) return "お電話番号の最後の4けただけを入れてください（今は" + v.length + "けた）。";
    return "";
  }
  function setErr(field, msg) {
    H.setError(field, msg);
    if (msg) H.phraseWrap(document.getElementById(field.getAttribute("data-error") || field.id + "-error"));
  }
  // カード番号（□ － □□□□）のまちがいを出す。まちがっている欄だけに印をつける
  function checkCardNo() {
    var r = cardNo.check(SAMPLE_NO);
    H.setError(cardNo.a, "");
    H.setError(cardNo.b, "");
    if (r.msg) setErr(r.el, r.msg);
    return r.msg;
  }
  function showAlert(msg) {
    H.showFormAlert(alertBox, msg);
    if (msg) H.phraseWrap(alertBox);
  }

  // ---------- 5回まちがえたら、少しの間入れない ----------
  function getLock() { return H.load(LOCK_KEY, { fails: 0, until: 0 }); }
  function lockLeft() {
    var l = getLock();
    return l.until > Date.now() ? l.until - Date.now() : 0;
  }
  function showLock() {
    var left = lockLeft();
    if (lockTimer) { clearTimeout(lockTimer); lockTimer = null; }
    if (!left) {
      loginBtn.disabled = false;
      if (alertBox.getAttribute("data-lock")) { alertBox.removeAttribute("data-lock"); showAlert(""); }
      return;
    }
    var sec = Math.ceil(left / 1000);
    var t = Math.floor(sec / 60) ? Math.floor(sec / 60) + "分" + H.pad2(sec % 60) + "秒" : sec + "秒";
    loginBtn.disabled = true;
    alertBox.setAttribute("data-lock", "1");
    showAlert(MAX_FAILS + "回まちがえたので、少しの間マイページに入れません。あと" + t + "たってから、もう一度ためしてください。");
    lockTimer = setTimeout(showLock, 1000);
  }

  // ---------- 予約 ----------
  // 受け取りの日時（日本時間）を、ミリ秒の時刻にする
  function pickupTime(r) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(r.date || "");
    var t = /^(\d{1,2}):(\d{2})$/.exec(r.time || "");
    if (!d || !t) return NaN;
    return Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1] - 9, +t[2]);
  }
  function reservationsFor(no) {
    var list = H.load(H.KEYS.reservations, []);
    if (!Array.isArray(list)) return [];
    return list.filter(function (r) { return r && r.memberNo === no && !isNaN(pickupTime(r)); });
  }
  function dateText(r) {
    var d = H.parseDateValue(r.date);
    return (d ? H.formatDateJa(d) : r.date) + " " + r.time;
  }
  function itemsText(r) {
    return (r.items || []).map(function (i) {
      return i.name + " × " + i.qty + (i.counter || "個");
    });
  }

  function renderNow(now) {
    var e = H.escapeHTML;
    var box = document.getElementById("now-list");
    var list = reservationsFor(member.no).filter(function (r) {
      return r.status !== "cancelled" && pickupTime(r) > now;
    }).sort(function (a, b) { return pickupTime(a) - pickupTime(b); });
    if (!list.length) {
      box.innerHTML = '<div class="mypage-empty"><p>今のご予約はありません。</p>' +
        '<p>コロッケの取り置きは、<a href="reserve.html">予約・取り置き</a>のページからどうぞ。</p></div>';
      return;
    }
    box.innerHTML = list.map(function (r) {
      var canCancel = pickupTime(r) - now >= CANCEL_LIMIT_MS;
      return '<article class="mypage-res" data-no="' + e(r.no) + '">' +
        '<p class="mypage-res__when"><small>受け取り</small>' + e(dateText(r)) + '</p>' +
        '<ul class="mypage-res__items">' + (r.items || []).map(function (i) {
          return "<li>" + e(i.name) + '<span class="nb qty-x">× ' + e(String(i.qty)) + e(i.counter || "個") + "</span></li>";
        }).join("") + "</ul>" +
        (r.total ? '<p class="mypage-res__total">' + (r.count ? r.count + "点　" : "") + e(H.yen(r.total)) + '<small>（お支払いは受け取りのときです）</small></p>' : "") +
        '<p class="mypage-res__no"><small>予約番号</small><strong>' + e(r.no) + "</strong></p>" +
        '<div class="res-qr"><div class="res-qr__code" data-qr="' + e(r.no) + '"></div>' +
        '<p class="res-qr__show">店頭でこの画面をお見せください</p></div>' +
        (canCancel
          ? '<div class="mypage-res__act"><button type="button" class="btn btn--ghost mypage-cancel">キャンセルする</button></div>'
          : '<p class="mypage-res__tel">受け取り1時間前を過ぎたので、キャンセルは<span class="nb">お電話でご連絡ください。</span><br>' +
            '<a href="tel:00000000000">TEL 000-0000-0000</a></p>') +
        "</article>";
    }).join("");
    // 予約番号の下に、予約番号だけを入れたQRコード（お名前・お電話番号は入れない）と「店頭でこの画面をお見せください」
    [].forEach.call(box.querySelectorAll("[data-qr]"), function (el) {
      var no = el.getAttribute("data-qr");
      H.renderQR(el, no, "予約番号 " + no + " のQRコード");
    });
  }

  function renderPast(now) {
    var e = H.escapeHTML;
    var box = document.getElementById("past-list");
    var list = reservationsFor(member.no).filter(function (r) {
      return r.status === "cancelled" || pickupTime(r) <= now;
    }).sort(function (a, b) { return pickupTime(b) - pickupTime(a); });
    if (!list.length) {
      box.innerHTML = '<p class="mypage-empty">まだありません。ご予約をすると、ここに残ります。</p>';
      return;
    }
    box.innerHTML = '<ul class="mypage-past">' + list.map(function (r) {
      var d = H.parseDateValue(r.date);
      return "<li>" +
        '<span class="mypage-past__date">' + e(d ? H.formatDateJa(d) : r.date) +
        (r.status === "cancelled" ? '<span class="mypage-past__tag">キャンセル</span>' : "") + "</span>" +
        '<span class="mypage-past__items">' + itemsText(r).map(function (t) { return '<span class="nb">' + e(t) + "</span>"; }).join("、") + "</span>" +
        "</li>";
    }).join("") + "</ul>";
  }

  function renderStamps() {
    var n = Math.max(0, Math.min(STAMPS, member.stamps || 0));
    document.getElementById("my-stamps").textContent = n;
    document.getElementById("my-remain").textContent = n >= STAMPS
      ? "（20個たまりました！コロッケ1個サービス）"
      : "（あと" + (STAMPS - n) + "個で1個サービス）";
    var bar = document.getElementById("my-stampbar");
    bar.innerHTML = "";
    for (var i = 1; i <= STAMPS; i++) {
      var li = document.createElement("li");
      li.className = "mypage-stampbar__dot" + (i <= n ? " is-stamped" : "");
      li.textContent = i;
      bar.appendChild(li);
    }
  }

  function renderAll() {
    var now = Date.now();
    renderNow(now);
    renderPast(now);
    renderStamps();
    H.phraseWrap(document.getElementById("my-view"));
  }

  // キャンセル：画面の中で「本当にキャンセルしますか？」をたずねる（alert は使わない）
  function askCancel(article) {
    var act = article.querySelector(".mypage-res__act");
    act.innerHTML = '<p class="mypage-res__ask">このご予約をキャンセルしますか？</p>' +
      '<div class="btn-row"><button type="button" class="btn mypage-cancel-yes">キャンセルする</button>' +
      '<button type="button" class="btn btn--ghost mypage-cancel-no">やめる</button></div>';
    H.phraseWrap(act);
    act.querySelector(".mypage-cancel-no").focus();
  }
  function doCancel(no) {
    var msg = document.getElementById("my-msg");
    var list = H.load(H.KEYS.reservations, []);
    var r = Array.isArray(list) && list.filter(function (x) { return x && x.no === no && x.memberNo === member.no; })[0];
    if (!r) return;
    if (pickupTime(r) - Date.now() < CANCEL_LIMIT_MS) {
      msg.textContent = "受け取り1時間前を過ぎたので、ここではキャンセルできません。お電話でご連絡ください。";
    } else {
      r.status = "cancelled";
      r.cancelledAt = new Date().toISOString();
      msg.textContent = H.save(H.KEYS.reservations, list)
        ? "予約番号 " + no + " をキャンセルしました。"
        : "キャンセルを保存できませんでした。もう一度ためしてください。";
    }
    msg.hidden = false;
    renderAll();
    msg.scrollIntoView({ block: "center" });
  }

  // ---------- 入る・出る ----------
  function enter(m, focus) {
    member = m;
    document.getElementById("login-view").hidden = true;
    document.getElementById("my-view").hidden = false;
    document.getElementById("my-name").textContent = m.name;
    document.getElementById("my-no").textContent = m.no;
    document.getElementById("my-msg").hidden = true;
    try { sessionStorage.setItem(SESSION_KEY, m.no); } catch (err) { /* 保存できなくても、この画面は使える */ }
    renderAll();
    if (focus) { window.scrollTo(0, 0); document.getElementById("my-title").focus(); }
  }
  function leave() {
    member = null;
    try { sessionStorage.removeItem(SESSION_KEY); } catch (err) { /* なにもしない */ }
    form.reset();
    document.getElementById("my-view").hidden = true;
    document.getElementById("login-view").hidden = false;
    window.scrollTo(0, 0);
    noInput.focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    form = document.getElementById("login-form");
    alertBox = document.getElementById("form-alert");
    noInput = document.getElementById("card-no");
    telInput = document.getElementById("tel4");
    loginBtn = document.getElementById("login-btn");
    // カード番号は「□ － □□□□」の2つの欄（1けた入れたら右へ、4けた入れたらお電話番号の下4けたへ）
    cardNo = H.cardNoBoxes(noInput, document.getElementById("card-no-b"), telInput);
    H.phraseWrap(document.getElementById("login-view"));

    // 同じタブで入ったままなら、そのままマイページを出す
    var members = H.load(MEMBERS_KEY, {});
    var saved = null;
    try { saved = sessionStorage.getItem(SESSION_KEY); } catch (err) { saved = null; }
    if (saved && members[saved]) enter(members[saved], false);

    showLock();

    // 「マイページに入る」を押したときは、ここではエラーを出さない（ボタンがずれて押せなくなるのを防ぐ）
    function toSubmit(e) { return e.relatedTarget && e.relatedTarget.type === "submit"; }
    [cardNo.a, cardNo.b].forEach(function (el) {
      el.addEventListener("blur", function (e) {
        // 2つの欄の間を移るときや、ボタンを押したときは、まだ出さない
        if (toSubmit(e) || e.relatedTarget === cardNo.a || e.relatedTarget === cardNo.b) return;
        if (cardNo.a.value || cardNo.b.value || cardNo.a.getAttribute("aria-invalid") || cardNo.b.getAttribute("aria-invalid")) checkCardNo();
      });
    });
    telInput.addEventListener("blur", function (e) {
      telInput.value = normalizeTel4(telInput.value);
      if (toSubmit(e)) return;
      if (telInput.value || telInput.getAttribute("aria-invalid")) setErr(telInput, checkTel4(telInput.value));
    });
    noInput.parentNode.addEventListener("cardno-change", function () {
      if (cardNo.a.getAttribute("aria-invalid") || cardNo.b.getAttribute("aria-invalid")) checkCardNo();
    });
    telInput.addEventListener("input", function () {
      if (telInput.getAttribute("aria-invalid")) setErr(telInput, checkTel4(normalizeTel4(telInput.value)));
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (lockLeft()) { showLock(); return; }
      var no = cardNo.value();
      telInput.value = normalizeTel4(telInput.value);
      var count = checkCardNo() ? 1 : 0;
      var e2 = checkTel4(telInput.value);
      setErr(telInput, e2);
      if (e2) count++;
      if (count) {
        showAlert("直してほしいところが " + count + " か所あります。赤い文字の説明を見てください。");
        H.focusFirstError(form);
        return;
      }
      var all = H.load(MEMBERS_KEY, {});
      var m = all[no];
      if (m && String(m.tel || "").slice(-4) === telInput.value) {
        H.save(LOCK_KEY, { fails: 0, until: 0 });
        showAlert("");
        enter(m, true);
        return;
      }
      // まちがい：どちらがちがうかは言わない（ほかの人のカードを当てられないように）
      var lock = getLock();
      lock.fails = (lock.fails || 0) + 1;
      if (lock.fails >= MAX_FAILS) {
        lock = { fails: 0, until: Date.now() + LOCK_MS };
        H.save(LOCK_KEY, lock);
        showLock();
      } else {
        H.save(LOCK_KEY, lock);
        showAlert("カード番号か、お電話番号の下4けたがちがうようです。たしかめて、もう一度入れてください（あと" +
          (MAX_FAILS - lock.fails) + "回まちがえると、少しの間入れなくなります）。");
      }
      alertBox.scrollIntoView({ block: "center" });
    });

    // 予約のキャンセル
    document.getElementById("now-list").addEventListener("click", function (e) {
      var art = e.target.closest(".mypage-res");
      if (!art) return;
      if (e.target.closest(".mypage-cancel")) askCancel(art);
      else if (e.target.closest(".mypage-cancel-yes")) doCancel(art.getAttribute("data-no"));
      else if (e.target.closest(".mypage-cancel-no")) { renderAll(); }
    });
    document.getElementById("logout").addEventListener("click", leave);
  });
})();
