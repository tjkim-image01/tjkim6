/* 003 회사 사이트 샘플 v0.3 — 언어 전환 · 메뉴 · 상담 폼 (네트워크 없음). 실적 · 전시 · 언론은 index.html 에 직접 적음 */
(function () {
  "use strict";

    var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  /* 3. KOR | ENG 전환 — data-en 이 있는 주요 제목·라벨만 바꾼다 */
  var i18n = Array.prototype.slice.call(document.querySelectorAll("[data-en]"));
  i18n.forEach(function (el) { el.setAttribute("data-ko", el.innerHTML); });
  function setLang(lang) {
    document.documentElement.lang = lang;
    i18n.forEach(function (el) {
      el.innerHTML = lang === "en" ? el.getAttribute("data-en") : el.getAttribute("data-ko");
    });
    document.querySelectorAll(".lang-toggle button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
    document.body.classList.toggle("is-en", lang === "en");
  }
  document.querySelectorAll(".lang-toggle button").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
  });

  /* 4. 모바일 메뉴 */
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("mainNav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
    });
  }

  /* 5. 카탈로그 요청 링크 → 관심 분야 미리 선택 */
  var topic = document.getElementById("topic");
  document.querySelectorAll("[data-catalog]").forEach(function (a) {
    a.addEventListener("click", function () { if (topic) topic.value = "catalog"; });
  });

  /* 6. 상담 폼 — 검증 후 확인 화면 (전송 없음) */
  var form = document.getElementById("consultForm");
  var box = document.getElementById("confirmBox");
  var list = document.getElementById("confirmList");
  if (form && box) {
    var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = null;
      ["org", "person", "email", "topic"].forEach(function (name) {
        var el = form.elements[name];
        var v = el.value.trim();
        var invalid = !v || (name === "email" && !emailOk(v));
        el.closest(".field").classList.toggle("invalid", invalid);
        if (invalid && !bad) bad = el;
      });
      if (bad) { bad.focus(); return; }
      var sel = form.elements.topic;
      var rows = [
        ["기관명", form.elements.org.value],
        ["담당자", form.elements.person.value],
        ["이메일", form.elements.email.value],
        ["관심 분야", sel.options[sel.selectedIndex].text],
        ["내용", form.elements.msg.value || "—"]
      ];
      list.innerHTML = rows.map(function (r) {
        return "<dt>" + r[0] + "</dt><dd>" + esc(r[1].trim()) + "</dd>";
      }).join("");
      form.style.display = "none";
      box.classList.add("show");
    });
    form.addEventListener("input", function (e) {
      var f = e.target.closest(".field");
      if (f) f.classList.remove("invalid");
    });
    document.getElementById("resetForm").addEventListener("click", function () {
      form.reset();
      box.classList.remove("show");
      form.style.display = "";
    });
  }
})();
