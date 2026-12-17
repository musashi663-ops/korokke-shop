/* =========================================================
   トップページ：上の4つのボタン（ナビ）を、スクロールしてもついてくるようにする
   - ボタンが画面の上はしに来たら、画面の上に固定する（is-stuck）
   - 田んぼの写真より下までスクロールしたら、うしろにうすい白の帯を付ける（is-banded）
   - JavaScript が動かないときは、ふつうにいっしょにスクロールするだけ
   ========================================================= */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var nav = document.querySelector(".site-header--photo .site-nav");
    var hero = document.querySelector(".top-hero");
    if (!nav || !hero) return;

    // 固定したときにページがガクッと上にずれないよう、同じ高さの「場所取り」を入れる
    var spacer = document.createElement("div");
    spacer.setAttribute("aria-hidden", "true");
    nav.parentNode.insertBefore(spacer, nav.nextSibling);

    var ticking = false;

    function update() {
      ticking = false;
      var stuck = nav.classList.contains("is-stuck");
      // ボタンがもともとあった位置（固定中は場所取りの位置）
      var home = (stuck ? spacer : nav).getBoundingClientRect().top;
      var shouldStick = home <= 0;

      if (shouldStick !== stuck) {
        spacer.style.height = shouldStick ? nav.offsetHeight + "px" : "";
        nav.classList.toggle("is-stuck", shouldStick);
      }
      // 写真のいちばん下が、ボタンの帯より上に行ったら白い帯を付ける
      var banded = shouldStick && hero.getBoundingClientRect().bottom <= nav.offsetHeight;
      nav.classList.toggle("is-banded", banded);
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  });
})();
