/* 027 월간 TJKIM (레트로 잡지판) — 003 과 같은 데이터 · 언어 전환 · 목차 메뉴 · 상담 폼 (네트워크 전송 없음) */
(function () {
  "use strict";

  var fmt = function (n) { return Number(n).toLocaleString("en-US"); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  /* 1. 숫자 띠 · 분류별 점수 (TJ_STATS · TJ_PHOTO_STATS) */
  var stats = window.TJ_STATS;
  if (stats) {
    var t = document.getElementById("statTotal");
    var k = document.getElementById("statKorea");
    if (t && stats.total) t.textContent = fmt(stats.total);
    if (k && stats.korea) k.textContent = fmt(stats.korea);
    var c = stats.byCat || {};
    var strip = document.getElementById("catStrip");
    if (strip && c.MAP) {
      var rows = [[c.MAP, "고지도"], [c.BOOK, "고서·도서"], [c.PRINT, "판화·포스터"], [c.OBJECT, "도자기·모형 등"]];
      strip.innerHTML = rows.map(function (r) {
        return "<div><b>" + fmt(r[0]) + "</b><span>" + r[1] + "</span></div>";
      }).join("");
    }
  }
  var pstats = window.TJ_PHOTO_STATS;
  var sp = document.getElementById("statPhoto");
  if (sp && pstats && pstats.withPhoto) sp.textContent = fmt(pstats.withPhoto);

  /* 2. 화보 — 분야별 탭 (TJ_PHOTO_ITEMS + 영인본 TMECCA_MAPS) */
  var P = window.TJPhoto;
  var ICON = {
    MAP: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    BOOK: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0V5.5Z"/><path d="M12 5.5V19"/>',
    PRINT: '<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="m3.5 16 5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="8.5" r="1.4"/>',
    OBJECT: '<path d="M8 3h8l-1 4a6 6 0 1 1-6 0L8 3Z"/>'
  };
  var hasKo = function (s) { return /[가-힣]/.test(s || ""); };

  // 사진이 안 열리면 품번 카드로 바꾼다 (제목은 캡션에만 한 번 나온다)
  if (P) {
    P.onMissing = function (img) {
      var box = img.closest(".photo");
      if (box) box.classList.add("missing");
    };
  }
  function photoBox(x, w, extraCls) {
    var ph = '<div class="photo-ph" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3">' +
      (ICON[x.cat] || ICON.MAP) + '</svg><b>' + esc(x.no) + '</b><span>사진은 열람 요청 시 제공</span></div>';
    var img = P && x.img && x.img.length ? P.tag(x.img[0], { w: w || 480, alt: x.title }) : "";
    return '<div class="photo' + (img ? "" : " missing") + (extraCls ? " " + extraCls : "") + '">' + img + ph + "</div>";
  }

  // 중복 품번 · 재제작(영인·복제) 제외
  var seenNo = {};
  var items = (window.TJ_PHOTO_ITEMS || []).filter(function (x) {
    if (seenNo[x.no] || /reproduction|replica|facsimile|복제|영인/i.test(x.title)) return false;
    seenNo[x.no] = 1; return true;
  });
  var score = function (x) {
    return (x.yearNum && x.yearNum < 1900 ? 4 : 0) + (x.kor ? 3 : 0) + (hasKo(x.desc) ? 2 : 0) +
      (x.size ? 1 : 0) + (x.yearNum ? 1 : 0) - (x.yearNum >= 1950 ? 3 : 0);
  };
  var byScore = function (a, b) { return score(b) - score(a) || (a.yearNum || 9999) - (b.yearNum || 9999); };
  function uniqTitles(list) {
    var seen = {};
    return list.filter(function (x) {
      var key = x.title.toLowerCase().replace(/[^a-z가-힣]/g, "").slice(0, 24);
      if (seen[key]) return false; seen[key] = 1; return true;
    });
  }
  function pickCat(cat, n) {
    var l = items.filter(function (x) { return x.cat === cat && (cat !== "OBJECT" || x.kor); }).sort(byScore);
    return uniqTitles(l).slice(0, n);
  }

  function itemCard(x, i) {
    return '<figure class="plate' + (i === 0 ? " plate--lead" : "") + '">' +
      '<div class="plate-media halftone">' + photoBox(x, i === 0 ? 900 : 480) + "</div>" +
      '<figcaption class="plate-cap">' +
        '<span class="plate-no">사진 ' + (i + 1) + " · 품번 " + esc(x.no) + "</span>" +
        '<h3 title="' + esc(x.title) + '">' + esc(x.title) + "</h3>" +
        '<dl class="plate-dl">' +
          (x.maker ? "<dt>제작</dt><dd>" + esc(x.maker) + "</dd>" : "") +
          "<dt>연도</dt><dd>" + esc(x.year || "미상") + "</dd>" +
          (x.size ? "<dt>크기</dt><dd>" + esc(x.size) + "</dd>" : "") +
        "</dl>" +
      "</figcaption></figure>";
  }
  function replicaCard(m, i) {
    var first = (m.desc || "").split(/(?<=다\.)\s/)[0];
    return '<figure class="plate' + (i === 0 ? " plate--lead" : "") + '">' +
      '<div class="plate-media halftone"><div class="photo"><img src="../assets/img/' + esc(m.file) + '" alt="' + esc(m.ko) + " (" + esc(m.yearLabel) + ', 영인본)" loading="lazy"></div>' +
        '<span class="badge">영인본</span></div>' +
      '<figcaption class="plate-cap">' +
        '<span class="plate-no">사진 ' + (i + 1) + " · " + esc(m.latin) + "</span>" +
        "<h3>" + esc(m.ko) + "</h3>" +
        (i === 0 ? '<p class="plate-desc">' + esc(first) + "</p>" : "") +
        '<dl class="plate-dl"><dt>제작</dt><dd>' + esc(m.maker) + " · " + esc(m.makerEn) + "</dd><dt>연도</dt><dd>" + esc(m.yearLabel) + "</dd><dt>크기</dt><dd>" + esc(m.size) + "</dd></dl>" +
      "</figcaption></figure>";
  }

  var tabsEl = document.getElementById("showTabs");
  var panelsEl = document.getElementById("showPanels");
  if (tabsEl && panelsEl) {
    var maps = window.TMECCA_MAPS || [];
    var tabs = [
      { key: "MAP", label: "고지도", en: "Maps", html: pickCat("MAP", 9).map(itemCard) },
      { key: "BOOK", label: "고서", en: "Books", html: pickCat("BOOK", 9).map(itemCard) },
      { key: "PRINT", label: "판화·인쇄물", en: "Prints", html: pickCat("PRINT", 9).map(itemCard) },
      { key: "OBJECT", label: "기타", en: "Objects", html: pickCat("OBJECT", 9).map(itemCard) },
      { key: "REPLICA", label: "영인본 지도", en: "Replica Maps", html: [1, 7, 9, 12, 16, 5, 6, 8, 3].map(function (id) {
        return maps.filter(function (x) { return x.id === id; })[0];
      }).filter(Boolean).map(replicaCard) }
    ];
    tabsEl.innerHTML = tabs.map(function (tb, i) {
      return '<button type="button" role="tab" class="tab tab--' + i + '" id="tab-' + tb.key + '" aria-controls="panel-' + tb.key + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' +
        '<span data-en="' + tb.en + '">' + tb.label + "</span> <small>" + tb.html.length + "점</small></button>";
    }).join("");
    panelsEl.innerHTML = tabs.map(function (tb, i) {
      return '<div class="spread" role="tabpanel" tabindex="0" id="panel-' + tb.key + '" aria-labelledby="tab-' + tb.key + '"' + (i ? " hidden" : "") + ">" + tb.html.join("") + "</div>";
    }).join("");
    var btns = Array.prototype.slice.call(tabsEl.querySelectorAll("[role=tab]"));
    var select = function (btn) {
      btns.forEach(function (b) {
        var on = b === btn;
        b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
        document.getElementById(b.getAttribute("aria-controls")).hidden = !on;
      });
    };
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () { select(b); });
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        var nb = e.key === "Home" ? btns[0] : e.key === "End" ? btns[btns.length - 1] : d ? btns[(i + d + btns.length) % btns.length] : null;
        if (!nb) return;
        e.preventDefault(); select(nb); nb.focus();
      });
    });
  }

  /* 2-b. 기획 특집 — 기관 제안 사례 (예시 구성) */
  var setsEl = document.getElementById("propSets");
  if (setsEl && items.length) {
    var western = function (x) { return !/^[가-힣]/.test(x.title); };
    var sets = [
      {
        tag: "고지도 · 전시용", color: "red",
        title: "동해 표기 서양 고지도 — Mer de Corée · Mare Orientale",
        who: "지도·영토 주제 전시를 준비하는 박물관·기념관",
        list: uniqTitles(items.filter(function (x) {
          return x.cat === "MAP" && x.yearNum && x.yearNum < 1900 &&
            /mer de cor|sea of cor|sea of kor|mare di cor|corean sea|동해|한국바다|조선해|mare orientale/i.test(x.title + " " + x.desc);
        }).sort(function (a, b) { return a.yearNum - b.yearNum; })).slice(0, 6)
      },
      {
        tag: "판화 · 근대사", color: "teal",
        title: "개항기·청일전쟁기 판화와 화보",
        who: "근대사 교육·전시를 기획하는 기념관·대학 박물관",
        list: uniqTitles(items.filter(function (x) {
          return x.cat === "PRINT" && x.kor && x.yearNum >= 1876 && x.yearNum <= 1910;
        }).sort(byScore)).slice(0, 6).sort(function (a, b) { return a.yearNum - b.yearNum; })
      },
      {
        tag: "고서 · 연구용", color: "navy",
        title: "서양인이 기록한 조선 — 18–19세기 고서",
        who: "한국학 자료를 구축하는 대학·국공립 도서관",
        list: uniqTitles(items.filter(function (x) {
          return x.cat === "BOOK" && x.kor && x.yearNum >= 1700 && x.yearNum < 1910 && western(x);
        }).sort(byScore)).slice(0, 5).sort(function (a, b) { return a.yearNum - b.yearNum; })
      }
    ];
    setsEl.innerHTML = sets.filter(function (s) { return s.list.length; }).map(function (s, i) {
      var yrs = s.list.map(function (x) { return x.yearNum; });
      var range = Math.min.apply(null, yrs) + "–" + Math.max.apply(null, yrs);
      return '<article class="set set--' + s.color + '">' +
        '<div class="set-head">' +
          '<span class="set-label">예시 구성 ' + (i + 1) + " · " + s.tag + "</span>" +
          "<h3>" + esc(s.title).replace(/ — (.+)$/, ' <span class="set-sub">— $1</span>') + ' <span class="set-count">' + s.list.length + "점</span></h3>" +
          '<p class="set-who">대상 예: ' + esc(s.who) + " · 제작 연도 " + range + "</p>" +
        "</div>" +
        '<div class="set-thumbs halftone-soft">' + s.list.slice(0, 3).map(function (x) { return photoBox(x, 320, "thumb"); }).join("") + "</div>" +
        '<ol class="set-list">' + s.list.map(function (x) {
          return '<li><span class="set-year">' + esc(x.year) + '</span><span class="set-title">' + esc(x.title) + '</span><span class="set-no">' + esc(x.no) + "</span></li>";
        }).join("") + "</ol>" +
        '<p class="set-foot">제안 시 함께 드리는 서류: 감정서 · 출처 기록 · 상태 보고서</p>' +
      "</article>";
    }).join("");
  }

  /* 3. KOR | ENG 전환 — data-en 이 있는 머리글 · 제목 · 버튼만 바꾼다 */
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

  /* 4. 휴대폰 목차 메뉴 */
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("mainNav");
  if (menuBtn && nav) {
    var closeMenu = function () { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); };
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
      if (open) { var first = nav.querySelector("a"); if (first) first.focus(); }
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { closeMenu(); menuBtn.focus(); }
    });
  }

  /* 5. 카탈로그 요청 링크 → 관심 분야 "컬렉션 카탈로그 요청" 미리 고르기 */
  var catRadio = document.getElementById("topicCatalog");
  document.querySelectorAll("[data-catalog]").forEach(function (a) {
    a.addEventListener("click", function () {
      if (catRadio) { catRadio.checked = true; var f = catRadio.closest(".field"); if (f) f.classList.remove("invalid"); }
    });
  });

  /* 6. 상담 신청서 — 검증 후 접수증 (전송 없음) */
  var form = document.getElementById("consultForm");
  var box = document.getElementById("confirmBox");
  var list = document.getElementById("confirmList");
  if (form && box) {
    var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
    var topicVal = function () { var r = form.querySelector("input[name=topic]:checked"); return r ? r.value : ""; };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = null;
      var mark = function (el, invalid, focusEl) {
        var f = el.closest(".field");
        f.classList.toggle("invalid", invalid);
        (focusEl || el).setAttribute("aria-invalid", String(invalid));
        if (invalid && !bad) bad = focusEl || el;
      };
      ["org", "person", "email"].forEach(function (name) {
        var el = form.elements[name];
        var v = el.value.trim();
        mark(el, !v || (name === "email" && !emailOk(v)));
      });
      var firstRadio = form.querySelector("input[name=topic]");
      mark(document.getElementById("topicSet"), !topicVal(), firstRadio);
      var agree = form.elements.agree;
      mark(agree, !agree.checked);
      if (bad) { bad.focus(); return; }
      var rowsC = [
        ["기관명", form.elements.org.value],
        ["담당자", form.elements.person.value],
        ["이메일", form.elements.email.value],
        ["전화", form.elements.phone.value || "—"],
        ["관심 분야", topicVal()],
        ["내용", form.elements.msg.value || "—"]
      ];
      list.innerHTML = rowsC.map(function (r) {
        return "<dt>" + r[0] + "</dt><dd>" + esc(r[1].trim()) + "</dd>";
      }).join("");
      form.hidden = true;
      box.classList.add("show");
      box.focus();
    });
    form.addEventListener("input", function (e) { var f = e.target.closest(".field"); if (f) f.classList.remove("invalid"); });
    form.addEventListener("change", function (e) { var f = e.target.closest(".field"); if (f) f.classList.remove("invalid"); });
    document.getElementById("resetForm").addEventListener("click", function () {
      form.reset();
      box.classList.remove("show");
      form.hidden = false;
      form.elements.org.focus();
    });
  }
})();
