/* 予約・取り置き：入力 → 確認 → 完了
   ・カードをお持ちの方は、カード番号（例 3-7284）＋お電話番号の下4けたで「カードNo参照」→ お名前とお電話番号が入る
   ・カードNo参照で入れた予約には memberNo を保存する → マイページの「今のご予約」「これまでのご予約」に出る
   ※練習用の見本です。データはこのブラウザの localStorage にだけ保存します（サーバーには送りません）。 */
(function () {
  "use strict";
  var H = window.Hokuhoku;
  var MAX_QTY = 20;              // 1回のご予約は、合わせて20個まで
  var NAME_MAX = 20;
  var MEMBERS_KEY = "hokuhoku.members";      // カードをつくるページと同じ
  var LOCK_KEY = "hokuhoku.mypage.lock";     // マイページと同じ数え方（どちらでまちがえても合わせて5回）
  var MAX_FAILS = 5;
  var LOCK_MS = 5 * 60 * 1000;
  var SAMPLE_NO = "1-0001";
  var member = null;             // カードNo参照で見つかったカード
  var DAYS_AHEAD = 7;
  var qty = {};
  var pending = null; // 確認中の内容

  // 今日（アドレスに ?date=2027-04-10 のように付けると、その日として試せる。確認用）
  var DAY = H.currentDay();
  var SEASON = H.pickSeason(DAY.m);
  // 選べる品：定番5品と、今の季節の1品
  var menu = H.menuFor(DAY.m);

  var form, alertBox, dateInput, timeSelect, nameInput, phone, lkPhone;

  // ---------- 商品と個数 ----------
  function renderItems() {
    var ul = document.getElementById("qty-list");
    ul.innerHTML = "";
    menu.forEach(function (item) {
      qty[item.id] = 0;
      var li = document.createElement("li");
      li.className = "qty-item";
      li.innerHTML =
        '<span class="qty-item__name" id="nm-' + item.id + '">' +
        (item.season ? '<span class="qty-item__kind">季節の1品・' + SEASON.label + "（" + SEASON.months + "）だけ</span>" : "") +
        H.escapeHTML(item.name) +
        '<span class="qty-item__price">' + (item.unit ? item.unit + " " : "") + H.yen(item.price) + "</span></span>" +
        '<span class="stepper" role="group" aria-labelledby="nm-' + item.id + '">' +
        '<button type="button" data-id="' + item.id + '" data-step="-1" aria-label="' + H.escapeHTML(item.name) + 'を1個へらす" disabled>－</button>' +
        '<output id="q-' + item.id + '" aria-live="polite">0</output>' +
        '<button type="button" data-id="' + item.id + '" data-step="1" aria-label="' + H.escapeHTML(item.name) + 'を1個ふやす">＋</button>' +
        "</span>";
      ul.appendChild(li);
    });
    ul.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-id]");
      if (!btn) return;
      var id = btn.getAttribute("data-id");
      var step = Number(btn.getAttribute("data-step"));
      var next = qty[id] + step;
      if (next < 0 || (step > 0 && totalCount() >= MAX_QTY)) return;
      qty[id] = next;
      updateAllItems();
      updateTotal();
      if (totalCount() > 0) clearItemsError();
      // 季節の品をふやしたりへらしたりしたら、受け取り日の確認もやり直す
      if (dateInput.value) H.setError(dateInput, checkDate());
    });
  }

  function updateItem(id) {
    document.getElementById("q-" + id).textContent = qty[id];
    var minus = document.querySelector('button[data-id="' + id + '"][data-step="-1"]');
    var plus = document.querySelector('button[data-id="' + id + '"][data-step="1"]');
    minus.disabled = qty[id] <= 0;
    plus.disabled = totalCount() >= MAX_QTY;
  }
  function updateAllItems() {
    menu.forEach(function (m) { updateItem(m.id); });
  }

  function totalCount() {
    return menu.reduce(function (s, m) { return s + qty[m.id]; }, 0);
  }
  function totalPrice() {
    return menu.reduce(function (s, m) { return s + qty[m.id] * m.price; }, 0);
  }
  function updateTotal() {
    document.getElementById("total-count").textContent = totalCount();
    document.getElementById("total-price").textContent = H.yen(totalPrice());
  }

  function showItemsError(msg) {
    var el = document.getElementById("items-error");
    el.textContent = msg;
    el.hidden = false;
  }
  function clearItemsError() {
    var el = document.getElementById("items-error");
    el.textContent = "";
    el.hidden = true;
  }

  // ---------- 受け取り日時 ----------
  function today0() {
    if (DAY.has) return new Date(DAY.y, DAY.m - 1, DAY.d); // ?date= で試しているとき
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function addDays(d, n) {
    var x = new Date(d.getTime());
    x.setDate(x.getDate() + n);
    return x;
  }

  function slotsFor(dateObj) {
    var slots = [];
    var open = H.toMinutes(H.SHOP.openTime);
    var last = H.toMinutes(H.SHOP.closeTime); // 閉店の時刻（19:00）まで選べる
    var isToday = dateObj && dateObj.getTime() === today0().getTime();
    var now = new Date();
    var earliest = isToday ? now.getHours() * 60 + now.getMinutes() + 30 : 0;
    for (var m = open; m <= last; m += 30) {
      if (m < earliest) continue;
      var t = H.pad2(Math.floor(m / 60)) + ":" + H.pad2(m % 60);
      slots.push(t);
    }
    return slots;
  }

  function fillTimes() {
    var d = H.parseDateValue(dateInput.value);
    var keep = timeSelect.value;
    timeSelect.innerHTML = "";
    var first = document.createElement("option");
    first.value = "";
    if (!d) {
      first.textContent = "先に受け取り日を選んでください";
      timeSelect.appendChild(first);
      return;
    }
    var slots = d.getDay() === H.SHOP.closedDay ? [] : slotsFor(d);
    first.textContent = slots.length ? "選んでください" : "この日は選べる時間がありません";
    timeSelect.appendChild(first);
    slots.forEach(function (t) {
      var o = document.createElement("option");
      o.value = t;
      o.textContent = H.FRY_TIMES.indexOf(t) >= 0 ? t + " ★揚げたて" : t;
      if (t === keep) o.selected = true;
      timeSelect.appendChild(o);
    });
  }

  // ---------- 入力をそろえる（カードをつくるページと同じ） ----------
  // お名前：半角の英数字・記号・カタカナ・スペースを、全角に直す（エラーにはしない）
  function toFullWidthName(v) {
    return String(v)
      .replace(/[\uFF61-\uFF9F]+/g, function (m) { return m.normalize("NFKC"); })
      .replace(/[\u0021-\u007E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 0xFEE0); })
      .replace(/ /g, "\u3000")
      .replace(/\u3000{2,}/g, "\u3000")
      .replace(/^\u3000+|\u3000+$/g, "");
  }
  // お電話番号：全角数字・ハイフン・すき間をとって、半角の数字だけにする
  function toDigits(v) {
    return String(v)
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[\s\u3000\-‐－―ー−‑–—()（）]/g, "");
  }
  // ---------- 入力チェック ----------
  function checkDate() {
    var v = dateInput.value;
    if (!v) return "受け取り日を選んでください。";
    var d = H.parseDateValue(v);
    if (!d) return "日付の形が正しくありません。カレンダーから選んでください。";
    var t0 = today0();
    if (d < t0) return "過ぎた日は選べません。今日以降の日を選んでください。";
    if (d > addDays(t0, DAYS_AHEAD)) return "予約できるのは" + DAYS_AHEAD + "日先（" + H.formatDateJa(addDays(t0, DAYS_AHEAD)) + "）までです。";
    if (d.getDay() === H.SHOP.closedDay) return "水曜日は定休日です。ほかの日を選んでください。";
    // 季節の1品は、その季節の日にだけ受け取れる
    var seasonItem = menu.filter(function (m) { return m.season && qty[m.id] > 0; })[0];
    if (seasonItem && H.pickSeason(d.getMonth() + 1).id !== seasonItem.season) {
      var last = lastDayOfSeason();
      return seasonItem.name + "は" + SEASON.label + "（" + SEASON.months + "）だけの品です。" +
        H.formatDateJa(last) + "までの日を選ぶか、" + seasonItem.name + "を0個にしてください。";
    }
    return "";
  }
  // 今の季節の最後の日（例：冬なら2月の最後の日）
  function lastDayOfSeason() {
    var t0 = today0();
    var y = t0.getFullYear();
    if (SEASON.endMonth < t0.getMonth() + 1) y++; // 12月に見たときの冬の終わりは、次の年の2月
    return new Date(y, SEASON.endMonth, 0);
  }

  function checkTime() {
    if (!timeSelect.value) return "受け取り時間を選んでください。";
    var d = H.parseDateValue(dateInput.value);
    if (d && slotsFor(d).indexOf(timeSelect.value) < 0) {
      return "この時間はもう選べません。30分より後の時間を選んでください。";
    }
    return "";
  }
  function checkName() {
    var v = nameInput.value;
    if (!v) return "お名前を入れてください。ニックネームでも大丈夫です。";
    if (v.length > NAME_MAX) return "お名前は" + NAME_MAX + "文字までで入れてください（今は" + v.length + "文字）。";
    return "";
  }
  // お電話番号の四角11こ：まちがっている四角だけに印をつけて、説明を出す
  function markPhone(boxes) {
    var r = boxes.check();
    boxes.all.forEach(function (el) { H.setError(el, ""); });
    if (r.msg) setErr(r.el, r.msg);
    return r.msg;
  }

  // エラーを出す（言葉のまとまりで折り返して、最後の1〜2文字がこぼれないように）
  function setErr(field, msg) {
    H.setError(field, msg);
    if (msg) H.phraseWrap(document.getElementById(field.getAttribute("data-error") || field.id + "-error"));
  }
  function showAlert(el, msg) {
    H.showFormAlert(el, msg);
    if (msg) H.phraseWrap(el);
  }

  var checks = [];

  function validateAll() {
    var count = 0;
    if (totalCount() === 0) {
      showItemsError("商品を1つ以上選んでください。");
      count++;
    } else {
      clearItemsError();
    }
    checks.forEach(function (c) {
      var msg = c.fn();
      setErr(c.field, msg);
      if (msg) count++;
    });
    if (markPhone(phone)) count++;
    return count;
  }

  // ---------- 画面の切り替え ----------
  function setStep(n) {
    [1, 2, 3].forEach(function (i) {
      var el = document.getElementById("step-" + i);
      if (i === n) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    form.hidden = n !== 1;
    document.getElementById("lookup").hidden = n !== 1;
    document.getElementById("mine").hidden = n !== 1 || !document.getElementById("mine-list").children.length;
    document.getElementById("confirm-view").hidden = n !== 2;
    document.getElementById("done-view").hidden = n !== 3;
    window.scrollTo(0, 0);
  }

  function buildPending() {
    var items = menu.filter(function (m) { return qty[m.id] > 0; }).map(function (m) {
      return { id: m.id, name: m.name, price: m.price, qty: qty[m.id], counter: m.counter || "個" };
    });
    return {
      items: items,
      count: totalCount(),
      total: totalPrice(),
      date: dateInput.value,
      time: timeSelect.value,
      name: nameInput.value,
      tel: phone.value(),
      memberNo: member ? member.no : ""
    };
  }

  function showConfirm() {
    var p = pending;
    var d = H.parseDateValue(p.date);
    var e = H.escapeHTML;
    var itemsHtml = "<ul>" + p.items.map(function (i) {
      return "<li>" + e(i.name) + '<span class="nb qty-x">× ' + i.qty + e(i.counter || "個") + "（" + H.yen(i.price * i.qty) + "）</span></li>";
    }).join("") + "</ul>";
    document.getElementById("confirm-list").innerHTML =
      "<div><dt>商品</dt><dd>" + itemsHtml + "</dd></div>" +
      "<div><dt>合計</dt><dd><strong>" + p.count + "点　" + H.yen(p.total) + "</strong><br><small>お支払いは受け取りのときです</small></dd></div>" +
      "<div><dt>受け取り</dt><dd>" + H.formatDateJa(d) + " " + e(p.time) + "</dd></div>" +
      "<div><dt>お名前</dt><dd>" + e(p.name) + " さま</dd></div>" +
      "<div><dt>お電話番号</dt><dd>" + e(p.tel) + "</dd></div>" +
      "<div><dt>ポイントカード</dt><dd>" + (p.memberNo ? e(p.memberNo) + "<br><small>マイページで確認・キャンセルができます</small>" : "（なし）") + "</dd></div>";
    H.phraseWrap(document.getElementById("confirm-list"));
    setStep(2);
    document.getElementById("confirm-title").focus();
  }

  // 予約番号：受け取り日の月日4けた＋まぎらわしい字（0/O、1/I/L、2/Z、5/S、8/B など）を使わない英数字4つ（例 1222-K7M3）
  var CODE_CHARS = "ACDEFGHJKMNPQRTUVWXY34679";
  function randomInt(max) {
    if (window.crypto && window.crypto.getRandomValues) {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] % max;
    }
    return Math.floor(Math.random() * max);
  }
  function makeReserveNo(dateValue, list) {
    var md = dateValue.slice(5, 7) + dateValue.slice(8, 10);
    var used = {};
    list.forEach(function (r) { if (r && r.no) used[r.no] = true; });
    var no;
    do {
      no = md + "-";
      for (var i = 0; i < 4; i++) no += CODE_CHARS.charAt(randomInt(CODE_CHARS.length));
    } while (used[no]);
    return no;
  }

  function complete() {
    var p = pending;
    // 確認画面にいる間に時間が過ぎた場合などに備えて、もう一度確認する
    var d = H.parseDateValue(p.date);
    if (checkDate() || slotsFor(d).indexOf(p.time) < 0) {
      setStep(1);
      validateAll();
      H.showFormAlert(alertBox, "受け取り時間が選べなくなりました。もう一度選んでください。");
      H.focusFirstError(form);
      return;
    }
    var list = H.load(H.KEYS.reservations, []);
    if (!Array.isArray(list)) list = [];
    var rec = Object.assign({ no: makeReserveNo(p.date, list), createdAt: new Date().toISOString() }, p);
    if (!rec.memberNo) delete rec.memberNo;
    list.push(rec);
    var saved = H.save(H.KEYS.reservations, list);

    var e = H.escapeHTML;
    document.getElementById("done-no").textContent = rec.no;
    // QRコードには予約番号だけを入れる（お名前・お電話番号は入れない）
    H.renderQR(document.getElementById("done-qr"), rec.no, "予約番号 " + rec.no + " のQRコード");
    document.getElementById("done-list").innerHTML =
      "<div><dt>受け取り</dt><dd><strong>" + e(H.formatDateJa(d) + " " + p.time) + "</strong></dd></div>" +
      "<div><dt>中身</dt><dd><ul>" + p.items.map(function (i) {
        return "<li>" + e(i.name) + '<span class="nb qty-x">× ' + i.qty + e(i.counter || "個") + "</span></li>";
      }).join("") + "</ul>" + p.count + "点　" + e(H.yen(p.total)) + "<br><small>お支払いは受け取りのときです</small></dd></div>";
    H.phraseWrap(document.getElementById("done-list"));
    document.getElementById("done-note").textContent = saved
      ? (p.memberNo ? "カード " + p.memberNo + " のマイページでも、このご予約を確認・キャンセルできます。" : "")
      : "※このブラウザでは保存できませんでした（プライベートモードなど）。予約番号を必ず控えてください。";
    H.phraseWrap(document.getElementById("done-note"));
    pending = null;
    setStep(3);
    document.getElementById("done-title").focus();
  }

  // ---------- 予約の受け取り日時（日本時間） ----------
  function pickupTime(r) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec((r && r.date) || "");
    var t = /^(\d{1,2}):(\d{2})$/.exec((r && r.time) || "");
    if (!d || !t) return NaN;
    return Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1] - 9, +t[2]);
  }
  // 受け取りがまだ先で、キャンセルしていない予約（早い順）
  function upcoming(filter) {
    var list = H.load(H.KEYS.reservations, []);
    if (!Array.isArray(list)) return [];
    var now = Date.now();
    return list.filter(function (r) {
      return r && r.no && r.status !== "cancelled" && pickupTime(r) > now && (!filter || filter(r));
    }).sort(function (a, b) { return pickupTime(a) - pickupTime(b); });
  }
  function resItemHTML(r) {
    var e = H.escapeHTML;
    var d = H.parseDateValue(r.date);
    return '<li><span class="reserve-list__no"><small>予約番号</small>' + e(r.no) + "</span>" +
      '<span class="reserve-list__when"><small>受け取り</small>' + e((d ? H.formatDateJa(d) : r.date) + " " + r.time) + "</span></li>";
  }
  // あなたのご予約：予約番号の下に、予約番号だけを入れたQRコード（お名前・お電話番号は入れない）と「店頭でこの画面をお見せください」
  function mineItemHTML(r) {
    var e = H.escapeHTML;
    var d = H.parseDateValue(r.date);
    return '<li><span class="reserve-list__no"><small>予約番号</small>' + e(r.no) + "</span>" +
      '<div class="res-qr"><div class="res-qr__code" data-qr="' + e(r.no) + '"></div>' +
      '<p class="res-qr__show">店頭でこの画面をお見せください</p></div>' +
      '<span class="reserve-list__when"><small>受け取り</small>' + e((d ? H.formatDateJa(d) : r.date) + " " + r.time) + "</span></li>";
  }
  function renderMine() {
    var list = upcoming();
    var ul = document.getElementById("mine-list");
    ul.innerHTML = list.map(mineItemHTML).join("");
    [].forEach.call(ul.querySelectorAll("[data-qr]"), function (el) {
      var no = el.getAttribute("data-qr");
      H.renderQR(el, no, "予約番号 " + no + " のQRコード");
    });
    H.phraseWrap(ul);
    document.getElementById("mine").hidden = !list.length || form.hidden;
  }

  // ---------- カードNo参照（5回まちがえたら、少しの間止める） ----------
  var digits = null; // カード番号5つ（□ － □□□□）とお電話番号の下4けた4つの四角
  // 四角のまちがいを出す。まちがっている四角だけに印をつける
  function markDigits(list, r) {
    list.forEach(function (el) { H.setError(el, ""); });
    if (r.msg) setErr(r.el, r.msg);
    return r.msg;
  }
  function checkCardNo() { return markDigits(digits.card, digits.checkCard(SAMPLE_NO)); }
  function checkTel4() { return markDigits(digits.tel, digits.checkTel()); }
  function anyInvalid(list) { return list.some(function (el) { return el.getAttribute("aria-invalid"); }); }
  var lockTimer = null;
  function lockLeft() {
    var l = H.load(LOCK_KEY, { fails: 0, until: 0 });
    return l && l.until > Date.now() ? l.until - Date.now() : 0;
  }
  function showLock() {
    var btn = document.getElementById("member-btn");
    var box = document.getElementById("member-alert");
    if (lockTimer) { clearTimeout(lockTimer); lockTimer = null; }
    var left = lockLeft();
    if (!left) {
      btn.disabled = false;
      if (box.getAttribute("data-lock")) { box.removeAttribute("data-lock"); showAlert(box, ""); }
      return;
    }
    var sec = Math.ceil(left / 1000);
    var t = Math.floor(sec / 60) ? Math.floor(sec / 60) + "分" + H.pad2(sec % 60) + "秒" : sec + "秒";
    btn.disabled = true;
    box.setAttribute("data-lock", "1");
    showAlert(box, MAX_FAILS + "回まちがえたので、少しの間カードNo参照を止めています。あと" + t +
      "たってから、もう一度ためしてください。カードを使わずに、そのまま予約することもできます。");
    lockTimer = setTimeout(showLock, 1000);
  }
  function memberLookup() {
    var box = document.getElementById("member-alert");
    if (lockLeft()) { showLock(); return; }
    var no = digits.cardNo();
    var t4 = digits.tel4();
    var e1 = checkCardNo();
    var e2 = checkTel4();
    if (e1 || e2) { showAlert(box, ""); H.focusFirstError(document.getElementById("member-inputs")); return; }
    var members = H.load(MEMBERS_KEY, {});
    var m = members && members[no];
    if (m && String(m.tel || "").slice(-4) === t4) {
      H.save(LOCK_KEY, { fails: 0, until: 0 });
      showAlert(box, "");
      useMember(m);
      return;
    }
    // まちがい：番号と電話のどちらがちがうかは言わない
    var lock = H.load(LOCK_KEY, { fails: 0, until: 0 }) || { fails: 0, until: 0 };
    lock.fails = (lock.fails || 0) + 1;
    if (lock.fails >= MAX_FAILS) {
      H.save(LOCK_KEY, { fails: 0, until: Date.now() + LOCK_MS });
      showLock();
    } else {
      H.save(LOCK_KEY, lock);
      showAlert(box, "カード番号か、お電話番号の下4けたがちがうようです。たしかめて、もう一度入れてください（あと" +
        (MAX_FAILS - lock.fails) + "回まちがえると、少しの間止まります）。");
    }
  }
  function useMember(m) {
    member = m;
    nameInput.value = m.name || "";
    phone.set(m.tel || ""); // カードNo参照：お電話番号の四角に入れる
    setErr(nameInput, "");
    phone.all.forEach(function (el) { H.setError(el, ""); });
    document.getElementById("member-inputs").hidden = true;
    var ok = document.getElementById("member-ok");
    var msg = document.getElementById("member-ok-msg");
    msg.innerHTML = '<span class="nb">カード ' + H.escapeHTML(m.no) + "</span>の" +
      '<span class="nb">' + H.escapeHTML(m.name) + " さま</span>で<span class=\"nb\">ご予約します。</span>" +
      "お名前とお電話番号を入れました。このご予約は<span class=\"nb\">マイページにも</span>出ます。";
    ok.hidden = false;
    H.phraseWrap(msg);
  }
  function clearMember() {
    member = null;
    document.getElementById("member-ok").hidden = true;
    document.getElementById("member-inputs").hidden = false;
    digits.clear();
    digits.all[0].focus();
  }

  // ---------- 予約を確かめる（お名前＋お電話番号） ----------
  function lookupReservations(e) {
    e.preventDefault();
    var nm = document.getElementById("lk-name");
    nm.value = toFullWidthName(nm.value);
    var tel = lkPhone.value();
    var e1 = nm.value ? "" : "ご予約のときのお名前を入れてください。";
    setErr(nm, e1);
    var e2 = markPhone(lkPhone);
    var out = document.getElementById("lookup-result");
    if (e1 || e2) { out.innerHTML = ""; H.focusFirstError(document.getElementById("lookup-form")); return; }
    var key = function (v) { return toFullWidthName(v || "").replace(/\u3000/g, ""); };
    var list = upcoming(function (r) { return key(r.name) === key(nm.value) && toDigits(r.tel || "") === tel; });
    out.innerHTML = list.length
      ? '<p class="reserve-lookup__found">受け取りがまだ先のご予約が ' + list.length + " 件あります。</p>" +
        '<ul class="reserve-list">' + list.map(resItemHTML).join("") + "</ul>"
      : '<p class="reserve-lookup__none">受け取りがまだ先のご予約は見つかりませんでした。お名前とお電話番号を、ご予約のときと同じに入れているか、たしかめてください。</p>';
    H.phraseWrap(out);
  }

  // ---------- はじめに ----------
  document.addEventListener("DOMContentLoaded", function () {
    form = document.getElementById("reserve-form");
    alertBox = document.getElementById("form-alert");
    dateInput = document.getElementById("pickup-date");
    timeSelect = document.getElementById("pickup-time");
    nameInput = document.getElementById("name");
    // お電話番号は「□□□ － □□□□ － □□□□」の四角11こ（予約のお電話番号と、予約を確かめるのお電話番号）
    phone = H.phoneBoxes(document.getElementById("tel-area"));
    lkPhone = H.phoneBoxes(document.getElementById("lk-tel-area"));
    [phone, lkPhone].forEach(function (boxes) {
      var area = boxes.all[0].closest(".phone-area");
      // まちがいが直ったら、すぐに印を消す
      area.addEventListener("digits-change", function () {
        if (boxes.all.some(function (el) { return el.getAttribute("aria-invalid"); })) markPhone(boxes);
      });
      // 四角のまとまりからはなれたら、まちがいを出す（四角の間やボタンへ移るとき、送るボタンを押したときは出さない）
      boxes.all.forEach(function (el) {
        el.addEventListener("blur", function (e) {
          var to = e.relatedTarget;
          if (to && (to.type === "submit" || area.contains(to))) return;
          if (boxes.value() || boxes.all.some(function (x) { return x.getAttribute("aria-invalid"); })) markPhone(boxes);
        });
      });
    });

    checks = [
      { field: dateInput, fn: checkDate },
      { field: timeSelect, fn: checkTime },
      { field: nameInput, fn: checkName }
    ];
    H.phraseWrap(document.querySelector("main .narrow"));

    renderItems();
    updateTotal();

    var t0 = today0();
    dateInput.min = H.toDateValue(t0);
    dateInput.max = H.toDateValue(addDays(t0, DAYS_AHEAD));
    fillTimes();

    var qs = new URLSearchParams(location.search);

    // アドレスに ?item=kabocha のように付けて来たときは、その品を1個選んでおく
    var notice = document.getElementById("items-notice");
    var notes = [];
    if (DAY.has) notes.push("確認用の表示：" + DAY.y + "年" + DAY.m + "月" + DAY.d + "日として表示しています。");
    var wanted = qs.get("item");
    if (wanted && Object.prototype.hasOwnProperty.call(qty, wanted)) {
      qty[wanted] = 1;
      updateAllItems();
      updateTotal();
      notes.push(H.findMenu(wanted).name + "を1" + (H.findMenu(wanted).counter || "個") + "選んであります。個数は「＋」「－」で変えられます。");
    } else if (wanted && H.findMenu(wanted)) {
      var it = H.findMenu(wanted);
      var ss = H.SEASONS[it.season];
      notes.push(it.name + "は" + ss.label + "（" + ss.months + "）だけの品なので、今は選べません。");
    }
    if (notes.length) {
      notice.textContent = notes.join("");
      notice.hidden = false;
    }

    dateInput.addEventListener("change", function () {
      fillTimes();
      H.setError(dateInput, checkDate());
      if (timeSelect.getAttribute("aria-invalid")) H.setError(timeSelect, checkTime());
    });

    // 入力欄からはなれたら、お名前は全角に、お電話番号は半角数字だけにそろえる
    nameInput.addEventListener("blur", function () { nameInput.value = toFullWidthName(nameInput.value); });
    // 入力中にまちがいが直ったら、すぐにエラーの表示を消す
    // （「確認へ進む」を押したときは、ここではエラーを出さない。先にエラーが出るとボタンがずれて押せなくなるため）
    checks.forEach(function (c) {
      var ev = c.field.tagName === "SELECT" ? "change" : "input";
      c.field.addEventListener(ev, function () {
        if (c.field.getAttribute("aria-invalid")) setErr(c.field, c.fn());
      });
      c.field.addEventListener("blur", function (e) {
        if (e.relatedTarget && e.relatedTarget.type === "submit") return;
        if (c.field.value) setErr(c.field, c.fn());
      });
    });
    // カードNo参照
    document.getElementById("member-btn").addEventListener("click", memberLookup);
    // カード番号は「□ － □□□□」の2つの欄（1けた入れたら右へ、4けた入れたらお電話番号の下4けたへ）
    digits = H.digitBoxes(document.getElementById("m-no-area"));
    // まちがいが直ったら、すぐに印を消す
    document.getElementById("m-no-area").addEventListener("digits-change", function () {
      if (anyInvalid(digits.card)) checkCardNo();
      if (anyInvalid(digits.tel)) checkTel4();
    });
    // 四角でEnterを押したら「カードNo参照」（予約フォームの送信にはしない）
    digits.all.forEach(function (el) {
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); memberLookup(); }
      });
    });
    document.getElementById("member-clear").addEventListener("click", clearMember);
    showLock();
    // あなたのご予約・予約を確かめる
    renderMine();
    document.getElementById("lookup-form").addEventListener("submit", lookupReservations);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      nameInput.value = toFullWidthName(nameInput.value);
      var n = validateAll();
      if (n > 0) {
        showAlert(alertBox, "入力が足りないところが " + n + " か所あります。赤い文字の説明を見て直してください。");
        if (totalCount() === 0) {
          document.getElementById("items-title").scrollIntoView({ block: "start" });
          document.querySelector('#qty-list button[data-step="1"]').focus({ preventScroll: true });
        } else {
          H.focusFirstError(form);
        }
        return;
      }
      H.showFormAlert(alertBox, "");
      pending = buildPending();
      showConfirm();
    });

    document.getElementById("back-btn").addEventListener("click", function () {
      setStep(1);
      form.querySelector('button[type="submit"]').focus({ preventScroll: true });
    });

    document.getElementById("submit-btn").addEventListener("click", function () {
      if (pending) complete();
    });
  });
})();
