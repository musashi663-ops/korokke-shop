/* 予約・取り置き：入力 → 確認 → 完了 */
(function () {
  "use strict";
  var H = window.Hokuhoku;
  var MAX_QTY = 20;
  var DAYS_AHEAD = 7;
  var qty = {};
  var pending = null; // 確認中の内容

  // 今日（アドレスに ?date=2027-04-10 のように付けると、その日として試せる。確認用）
  var DAY = H.currentDay();
  var SEASON = H.pickSeason(DAY.m);
  // 選べる品：定番5品と、今の季節の1品
  var menu = H.menuFor(DAY.m);

  var form, alertBox, dateInput, timeSelect, nameInput, telInput, cardInput;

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
      var next = qty[id] + Number(btn.getAttribute("data-step"));
      if (next < 0 || next > MAX_QTY) return;
      qty[id] = next;
      updateItem(id);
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
    plus.disabled = qty[id] >= MAX_QTY;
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

  // ---------- 入力チェック ----------
  function toHalfWidth(s) {
    return String(s).replace(/[０-９－]/g, function (c) {
      return c === "－" ? "-" : String.fromCharCode(c.charCodeAt(0) - 0xfee0);
    });
  }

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
    var v = nameInput.value.trim();
    if (!v) return "お名前を入れてください。";
    if (v.length > 30) return "お名前は30文字までで入れてください。";
    return "";
  }
  function checkTel() {
    var v = toHalfWidth(telInput.value.trim());
    if (!v) return "";
    if (!/^[0-9-]+$/.test(v)) return "電話番号は数字とハイフンだけで入れてください。";
    var digits = v.replace(/-/g, "");
    if (digits.length < 10 || digits.length > 11) return "電話番号は10けたか11けたで入れてください。";
    return "";
  }
  function checkCard() {
    var raw = cardInput.value.trim();
    if (!raw) return "";
    var no = H.normalizeCardNo(raw);
    if (!/^\d{12}$/.test(no)) return "カード番号は12けたの数字です。（今は" + no.replace(/\D/g, "").length + "けた）";
    if (!H.isValidCardNo(no)) return "カード番号がちがうようです。もう一度たしかめてください。";
    if (!H.getCards()[no]) return "このブラウザでは、このカードが見つかりません。空欄のままでも予約できます。";
    return "";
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
      H.setError(c.field, msg);
      if (msg) count++;
    });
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
    document.getElementById("confirm-view").hidden = n !== 2;
    document.getElementById("done-view").hidden = n !== 3;
    window.scrollTo(0, 0);
  }

  function buildPending() {
    var items = menu.filter(function (m) { return qty[m.id] > 0; }).map(function (m) {
      return { id: m.id, name: m.name, price: m.price, qty: qty[m.id], counter: m.counter || "個" };
    });
    var cardNo = cardInput.value.trim() ? H.normalizeCardNo(cardInput.value) : "";
    return {
      items: items,
      count: totalCount(),
      total: totalPrice(),
      date: dateInput.value,
      time: timeSelect.value,
      name: nameInput.value.trim(),
      tel: toHalfWidth(telInput.value.trim()),
      cardNo: cardNo
    };
  }

  function showConfirm() {
    var p = pending;
    var d = H.parseDateValue(p.date);
    var e = H.escapeHTML;
    var itemsHtml = "<ul>" + p.items.map(function (i) {
      return "<li>" + e(i.name) + " × " + i.qty + e(i.counter || "個") + "（" + H.yen(i.price * i.qty) + "）</li>";
    }).join("") + "</ul>";
    document.getElementById("confirm-list").innerHTML =
      "<div><dt>商品</dt><dd>" + itemsHtml + "</dd></div>" +
      "<div><dt>合計</dt><dd><strong>" + p.count + "点　" + H.yen(p.total) + "</strong><br><small>お支払いは受け取りのときです</small></dd></div>" +
      "<div><dt>受け取り</dt><dd>" + H.formatDateJa(d) + " " + e(p.time) + "</dd></div>" +
      "<div><dt>お名前</dt><dd>" + e(p.name) + "</dd></div>" +
      "<div><dt>電話番号</dt><dd>" + (p.tel ? e(p.tel) : "（なし）") + "</dd></div>" +
      "<div><dt>ポイントカード</dt><dd>" + (p.cardNo ? e(H.formatCardNo(p.cardNo)) + "<br><small>" + p.count + "ポイントたまります</small>" : "（なし）") + "</dd></div>";
    setStep(2);
    document.getElementById("confirm-title").focus();
  }

  function makeReserveNo() {
    var d = new Date();
    return "R" + String(d.getFullYear()).slice(2) + H.pad2(d.getMonth() + 1) + H.pad2(d.getDate()) +
      "-" + String(Math.floor(1000 + Math.random() * 9000));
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
    var rec = Object.assign({ no: makeReserveNo(), createdAt: new Date().toISOString() }, p);
    var list = H.load(H.KEYS.reservations, []);
    list.push(rec);
    var saved = H.save(H.KEYS.reservations, list);

    var pointMsg = "";
    if (p.cardNo) {
      var cards = H.getCards();
      var card = cards[p.cardNo];
      if (card) {
        card.points += p.count;
        card.history = card.history || [];
        card.history.push({ at: rec.createdAt, add: p.count, memo: "予約 " + rec.no });
        H.saveCards(cards);
        pointMsg = "ポイントカードに " + p.count + "ポイント足しました（今 " + card.points + "ポイント）。";
      }
    }

    document.getElementById("done-no").textContent = rec.no;
    document.getElementById("done-when").textContent =
      H.formatDateJa(d) + " " + p.time + " に、お店でお名前をお伝えください。";
    var pointEl = document.getElementById("done-point");
    if (pointMsg) {
      pointEl.innerHTML = H.escapeHTML(pointMsg) + ' <a href="card.html?no=' + encodeURIComponent(p.cardNo) + '">ポイントを見る</a>';
    } else {
      pointEl.textContent = saved ? "" : "※このブラウザでは保存できませんでした（プライベートモードなど）。";
    }
    pending = null;
    setStep(3);
    document.getElementById("done-title").focus();
  }

  // ---------- はじめに ----------
  document.addEventListener("DOMContentLoaded", function () {
    form = document.getElementById("reserve-form");
    alertBox = document.getElementById("form-alert");
    dateInput = document.getElementById("pickup-date");
    timeSelect = document.getElementById("pickup-time");
    nameInput = document.getElementById("name");
    telInput = document.getElementById("tel");
    cardInput = document.getElementById("card-no");

    checks = [
      { field: dateInput, fn: checkDate },
      { field: timeSelect, fn: checkTime },
      { field: nameInput, fn: checkName },
      { field: telInput, fn: checkTel },
      { field: cardInput, fn: checkCard }
    ];

    renderItems();
    updateTotal();

    var t0 = today0();
    dateInput.min = H.toDateValue(t0);
    dateInput.max = H.toDateValue(addDays(t0, DAYS_AHEAD));
    fillTimes();

    // カードページから来たときは番号を入れておく
    var qs = new URLSearchParams(location.search);
    if (qs.get("card")) cardInput.value = H.normalizeCardNo(qs.get("card"));

    // アドレスに ?item=kabocha のように付けて来たときは、その品を1個選んでおく
    var notice = document.getElementById("items-notice");
    var notes = [];
    if (DAY.has) notes.push("確認用の表示：" + DAY.y + "年" + DAY.m + "月" + DAY.d + "日として表示しています。");
    var wanted = qs.get("item");
    if (wanted && Object.prototype.hasOwnProperty.call(qty, wanted)) {
      qty[wanted] = 1;
      updateItem(wanted);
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

    // 入力中にまちがいが直ったら、すぐにエラーの表示を消す
    checks.forEach(function (c) {
      var ev = c.field.tagName === "SELECT" ? "change" : "input";
      c.field.addEventListener(ev, function () {
        if (c.field.getAttribute("aria-invalid")) H.setError(c.field, c.fn());
      });
      c.field.addEventListener("blur", function () {
        if (c.field.value) H.setError(c.field, c.fn());
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = validateAll();
      if (n > 0) {
        H.showFormAlert(alertBox, "入力が足りないところが " + n + " か所あります。赤い文字の説明を見て直してください。");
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
