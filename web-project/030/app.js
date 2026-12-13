/* 030 전시 도록 — 데이터 채우기 · 전시 벽 + 라이트박스 · 지도 위 연혁 · 언어 전환 · 메뉴 · 방명록 폼 (네트워크 전송 없음) */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return Number(n).toLocaleString("en-US"); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var hasKo = function (t) { return /[가-힣]/.test(t || ""); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. 숫자 띠 · 분류별 점수 (TJ_STATS · TJ_PHOTO_STATS) */
  var stats = window.TJ_STATS;
  if (stats) {
    if (stats.total) $("#statTotal").textContent = fmt(stats.total);
    if (stats.korea) $("#statKorea").textContent = fmt(stats.korea);
    var c = stats.byCat || {};
    if (c.MAP) {
      var rows = [[c.MAP, "고지도"], [c.BOOK, "고서·도서"], [c.PRINT, "판화·포스터"], [c.OBJECT, "도자기·모형 등"]];
      $("#catStrip").innerHTML = rows.map(function (r) {
        return "<div><dt>" + r[1] + "</dt><dd>" + fmt(r[0]) + "</dd></div>";
      }).join("");
    }
  }
  var pstats = window.TJ_PHOTO_STATS;
  if (pstats && pstats.withPhoto) $("#statPhoto").textContent = fmt(pstats.withPhoto);

  /* 2. 사진 상자 — 실패하면 품번 카드 (제목은 아래 설명 카드에만 한 번) */
  var P = window.TJPhoto;
  var ICON = {
    MAP: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    BOOK: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0V5.5Z"/><path d="M12 5.5V19"/>',
    PRINT: '<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="m3.5 16 5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="8.5" r="1.4"/>',
    OBJECT: '<path d="M8 3h8l-1 4a6 6 0 1 1-6 0L8 3Z"/>'
  };
  if (P) {
    P.onMissing = function (img) {
      var box = img.closest(".photo");
      if (box) box.classList.add("missing");
    };
  }
  function photoBox(x, w, opts) {
    opts = opts || {};
    var ph = '<div class="photo-ph" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3">' +
      (ICON[x.cat] || ICON.MAP) + "</svg><b>" + esc(x.no) + "</b><span>사진은 열람 요청 시 제공</span></div>";
    var img = "";
    if (x.file) {
      img = '<img src="../assets/img/' + esc(x.file) + '" alt="' + esc(x.alt) + '" loading="' + (opts.eager ? "eager" : "lazy") + '" decoding="async">';
    } else if (P && x.img && x.img.length) {
      img = P.tag(x.img[0], { w: w || 600, alt: x.title, eager: opts.eager });
    }
    return '<div class="photo' + (img ? "" : " missing") + '">' + img + ph + "</div>";
  }

  /* 3. 소장품 고르기 — 003 과 같은 규칙: 중복 품번 · 재제작(영인·복제) 제외, 1900년 이전 · 한국 관련 우선 */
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
      var k = x.title.toLowerCase().replace(/[^a-z가-힣]/g, "").slice(0, 24);
      if (seen[k]) return false; seen[k] = 1; return true;
    });
  }
  function pickCat(cat, n) {
    var l = items.filter(function (x) { return x.cat === cat && (cat !== "OBJECT" || x.kor); }).sort(byScore);
    return uniqTitles(l).slice(0, n);
  }

  // 영인본 지도를 같은 모양의 자료로
  var maps = window.TMECCA_MAPS || [];
  var replicas = [1, 7, 9, 12, 16, 5, 6, 8].map(function (id) {
    var m = maps.filter(function (x) { return x.id === id; })[0];
    if (!m) return null;
    return {
      replica: true, cat: "MAP", no: m.latin, file: m.file, alt: m.ko + " (" + m.yearLabel + ", 영인본)",
      title: m.ko, latin: m.latin, maker: m.maker + " · " + m.makerEn, year: m.yearLabel, size: m.size, desc: m.desc
    };
  }).filter(Boolean);

  var FRAMES = ["a", "b", "c", "d", "c", "a", "d", "b"];   // 살롱식 걸기: 액자 모양을 번갈아
  var tabs = [
    { key: "MAP", label: "고지도", en: "Maps", list: pickCat("MAP", 10) },
    { key: "BOOK", label: "고서", en: "Books", list: pickCat("BOOK", 8) },
    { key: "PRINT", label: "판화·인쇄물", en: "Prints", list: pickCat("PRINT", 10) },
    { key: "OBJECT", label: "기타", en: "Objects", list: pickCat("OBJECT", 8) },
    { key: "REPLICA", label: "영인본 지도", en: "Replica Maps", list: replicas }
  ];

  function pieceHtml(x, i, key) {
    var meta = [x.maker, x.year || "연도 미상", x.size].filter(Boolean).map(esc).join(" · ");
    var titleCls = hasKo(x.title) ? ' class="ko"' : "";
    return '<figure class="piece piece--' + FRAMES[i % FRAMES.length] + ' reveal">' +
      '<button type="button" class="piece-frame" data-tab="' + key + '" data-i="' + i + '" aria-label="크게 보기: ' + esc(x.title) + '">' +
        photoBox(x, 600) + "</button>" +
      '<figcaption class="label"><span class="cat-no">Cat. ' + pad(i + 1) + "</span>" +
        "<h3" + titleCls + ' title="' + esc(x.title) + '">' + esc(x.title) + "</h3>" +
        '<span class="meta">' + meta + "</span>" +
        (x.replica ? '<br><span class="badge">영인본</span>' : "") +
      "</figcaption></figure>";
  }

  var tabsEl = $("#showTabs"), panelsEl = $("#showPanels");
  var TAB = {};
  tabs.forEach(function (t) { TAB[t.key] = t; });
  tabsEl.innerHTML = tabs.map(function (t, i) {
    return '<button type="button" role="tab" id="tab-' + t.key + '" aria-controls="panel-' + t.key + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' +
      '<span data-en="' + t.en + '">' + t.label + "</span><small>" + t.list.length + "</small></button>";
  }).join("");
  panelsEl.innerHTML = tabs.map(function (t, i) {
    return '<div class="wall" role="tabpanel" tabindex="0" id="panel-' + t.key + '" aria-labelledby="tab-' + t.key + '"' + (i ? " hidden" : "") + ">" +
      t.list.map(function (x, j) { return pieceHtml(x, j, t.key); }).join("") + "</div>";
  }).join("");
  var tabBtns = $$("[role=tab]", tabsEl);
  function selectTab(btn) {
    tabBtns.forEach(function (b) {
      var on = b === btn;
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(b.getAttribute("aria-controls"));
      panel.hidden = !on;
      if (on) $$(".reveal", panel).forEach(function (el) { el.classList.add("is-in"); });
    });
  }
  tabBtns.forEach(function (b, i) {
    b.addEventListener("click", function () { selectTab(b); });
    b.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      var nb = null;
      if (d) nb = tabBtns[(i + d + tabBtns.length) % tabBtns.length];
      if (e.key === "Home") nb = tabBtns[0];
      if (e.key === "End") nb = tabBtns[tabBtns.length - 1];
      if (!nb) return;
      e.preventDefault(); selectTab(nb); nb.focus();
    });
  });

  /* 4. 라이트박스 — 설명 카드 · Esc · ← → */
  var lb = $("#lightbox"), lbStage = $("#lbStage"), lbTitle = $("#lbTitle"), lbMeta = $("#lbMeta"),
      lbDesc = $("#lbDesc"), lbCount = $("#lbCount"), lbAsk = $("#lbAsk");
  var cur = { tab: null, i: 0, opener: null };
  function renderLb() {
    var list = TAB[cur.tab].list, x = list[cur.i];
    lbStage.innerHTML = photoBox(x, 1600, { eager: true });
    lbCount.textContent = "Cat. " + pad(cur.i + 1) + " / " + pad(list.length) + " · " + TAB[cur.tab].label;
    lbTitle.textContent = x.title;
    lbTitle.className = hasKo(x.title) ? "ko" : "";
    var rows = [];
    if (x.latin) rows.push(["원제", x.latin]);
    rows.push(["제작자", x.maker || "미상"]);
    rows.push(["연도", x.year || "미상"]);
    if (x.size) rows.push(["크기", x.size]);
    rows.push(["소장", x.replica ? "티메카 영인본" : "TJKIM COLLECTION · 품번 " + x.no]);
    lbMeta.innerHTML = rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
    lbDesc.textContent = x.desc || "";
    lbDesc.hidden = !x.desc;
    lbAsk.dataset.no = x.replica ? "영인본 " + x.latin : "품번 " + x.no;
    lbAsk.dataset.title = x.title;
  }
  function openLb(tab, i, opener) {
    cur = { tab: tab, i: i, opener: opener };
    renderLb();
    if (typeof lb.showModal === "function") lb.showModal(); else lb.setAttribute("open", "");
    document.body.classList.add("lb-open");
    $("#lbClose").focus();
  }
  function closeLb() {
    if (lb.open) { if (typeof lb.close === "function") lb.close(); else lb.removeAttribute("open"); }
  }
  function step(d) {
    var n = TAB[cur.tab].list.length;
    cur.i = (cur.i + d + n) % n;
    renderLb();
  }
  lb.addEventListener("close", function () {
    document.body.classList.remove("lb-open");
    lbStage.innerHTML = "";
    if (cur.opener) cur.opener.focus();
  });
  lb.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target === lbStage) closeLb(); });
  $("#lbClose").addEventListener("click", closeLb);
  $("#lbPrev").addEventListener("click", function () { step(-1); });
  $("#lbNext").addEventListener("click", function () { step(1); });
  panelsEl.addEventListener("click", function (e) {
    var b = e.target.closest(".piece-frame");
    if (b) openLb(b.dataset.tab, +b.dataset.i, b);
  });
  lbAsk.addEventListener("click", function () {
    var msg = $("#msg");
    var line = "문의 자료: " + lbAsk.dataset.no + " — " + lbAsk.dataset.title;
    if (msg.value.indexOf(line) < 0) msg.value = (msg.value ? msg.value + "\n" : "") + line;
    cur.opener = null;
    closeLb();
  });

  /* 5. 기관 제안 사례 (예시 구성) */
  var setsEl = $("#propSets");
  if (setsEl && items.length) {
    var western = function (x) { return !/^[가-힣]/.test(x.title); };
    var sets = [
      {
        tag: "고지도 · 전시용", title: "동해 표기 서양 고지도 — Mer de Corée · Mare Orientale",
        who: "지도·영토 주제 전시를 준비하는 박물관·기념관",
        list: uniqTitles(items.filter(function (x) {
          return x.cat === "MAP" && x.yearNum && x.yearNum < 1900 &&
            /mer de cor|sea of cor|sea of kor|mare di cor|corean sea|동해|한국바다|조선해|mare orientale/i.test(x.title + " " + x.desc);
        }).sort(function (a, b) { return a.yearNum - b.yearNum; })).slice(0, 6)
      },
      {
        tag: "판화 · 근대사", title: "개항기·청일전쟁기 판화와 화보",
        who: "근대사 교육·전시를 기획하는 기념관·대학 박물관",
        list: uniqTitles(items.filter(function (x) {
          return x.cat === "PRINT" && x.kor && x.yearNum >= 1876 && x.yearNum <= 1910;
        }).sort(byScore)).slice(0, 6).sort(function (a, b) { return a.yearNum - b.yearNum; })
      },
      {
        tag: "고서 · 연구용", title: "서양인이 기록한 조선 — 18–19세기 고서",
        who: "한국학 자료를 구축하는 대학·국공립 도서관",
        list: uniqTitles(items.filter(function (x) {
          return x.cat === "BOOK" && x.kor && x.yearNum >= 1700 && x.yearNum < 1910 && western(x);
        }).sort(byScore)).slice(0, 6).sort(function (a, b) { return a.yearNum - b.yearNum; })
      }
    ];
    setsEl.innerHTML = sets.filter(function (s) { return s.list.length; }).map(function (s, i) {
      var yrs = s.list.map(function (x) { return x.yearNum; });
      var range = Math.min.apply(null, yrs) + "–" + Math.max.apply(null, yrs);
      return '<article class="set reveal">' +
        "<div>" +
          '<span class="set-label">예시 구성 ' + (i + 1) + " · " + s.tag + "</span>" +
          "<h3>" + esc(s.title) + '<span class="set-count">' + s.list.length + "점</span></h3>" +
          '<p class="set-who">대상 예: ' + esc(s.who) + " · 제작 연도 " + range + "</p>" +
          '<ol class="set-list">' + s.list.map(function (x) {
            return '<li><span class="set-year">' + esc(x.year) + '</span><span class="set-title" title="' + esc(x.title) + '">' + esc(x.title) + "</span></li>";
          }).join("") + "</ol>" +
          '<p class="set-foot">제안 시 함께 드리는 서류: 감정서 · 출처 기록 · 상태 보고서</p>' +
        "</div>" +
        '<div class="set-thumbs">' + s.list.slice(0, 4).map(function (x) { return photoBox(x, 400); }).join("") + "</div>" +
      "</article>";
    }).join("");
  }

  /* 6. 지도 위 연혁 — 연도를 고르면 그 곳의 표시에 불이 켜진다 */
  var tl = $("#timeline");
  var pins = { us: $(".pin--us"), kr: $(".pin--kr") };
  var pinDefault = { us: "뉴저지 · 미국", kr: "서울 · 한국" };
  var tlBtns = $$(".tl-item", tl);
  function activateYear(btn) {
    tlBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
    var li = btn.parentNode, place = li.dataset.place;
    Object.keys(pins).forEach(function (k) {
      pins[k].classList.toggle("is-active", k === place);
      $("b", pins[k]).textContent = k === place && li.dataset.pin ? li.dataset.pin : pinDefault[k];
    });
  }
  tlBtns.forEach(function (b) {
    b.addEventListener("click", function () { activateYear(b); });
    b.addEventListener("focus", function () { activateYear(b); });
    b.addEventListener("mouseenter", function () { activateYear(b); });
  });
  if (tlBtns.length) activateYear(tlBtns[0]);
  var tlWrap = $(".timeline-wrap");
  var tlEdge = function () { tlWrap.classList.toggle("at-end", tl.scrollLeft + tl.clientWidth >= tl.scrollWidth - 4); };
  tl.addEventListener("scroll", tlEdge, { passive: true }); window.addEventListener("resize", tlEdge); tlEdge();
  $$(".tl-arrow").forEach(function (a) {
    a.addEventListener("click", function () {
      tl.scrollBy({ left: +a.dataset.dir * 232 * 2, behavior: reduceMotion ? "auto" : "smooth" });
    });
  });

  /* 7. 천천히 나타나기 */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* 8. 머리글 — 스크롤하면 가는 선 */
  var header = $("#siteHeader");
  var onScroll = function () { header.classList.toggle("is-stuck", window.scrollY > 40); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* 9. KOR | ENG — data-en 이 있는 주요 제목·라벨·버튼 */
  var i18n = $$("[data-en]");
  i18n.forEach(function (el) { el.setAttribute("data-ko", el.innerHTML); });
  function setLang(lang) {
    document.documentElement.lang = lang;
    i18n.forEach(function (el) { el.innerHTML = lang === "en" ? el.getAttribute("data-en") : el.getAttribute("data-ko"); });
    $$(".lang-toggle button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === lang)); });
  }
  $$(".lang-toggle button").forEach(function (b) { b.addEventListener("click", function () { setLang(b.dataset.lang); }); });

  /* 10. 휴대폰 메뉴 */
  var menuBtn = $(".menu-btn"), nav = $("#mainNav");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  }
  menuBtn.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
  });

  /* 11. 연희동 매장 영상 — 화면에 보일 때만 재생, 멈춤 버튼 */
  var video = $("#shopVideo"), vbtn = $("#videoToggle");
  if (video && vbtn) {
    var userPaused = reduceMotion;
    var syncBtn = function () {
      var playing = !video.paused;
      vbtn.textContent = playing ? "❚❚" : "▶";
      vbtn.setAttribute("aria-pressed", String(playing));
      vbtn.setAttribute("aria-label", playing ? "영상 멈춤" : "영상 재생");
    };
    video.addEventListener("play", syncBtn); video.addEventListener("pause", syncBtn);
    vbtn.addEventListener("click", function () {
      if (video.paused) { userPaused = false; video.play().catch(function () {}); }
      else { userPaused = true; video.pause(); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (x.isIntersecting && !userPaused) video.play().catch(function () {});
          else if (!x.isIntersecting) video.pause();
        });
      }, { threshold: 0.35 }).observe(video);
    }
  }

  /* 12. 카탈로그 요청 버튼 → 관심 분야 "컬렉션 카탈로그 요청" 미리 고름 */
  var form = $("#consultForm"), hint = $("#catalogHint");
  var syncHint = function () {
    var v = form.elements.topic.value;
    hint.hidden = v !== "catalog";
  };
  $$("[data-catalog]").forEach(function (a) {
    a.addEventListener("click", function () {
      var r = form.querySelector('input[name="topic"][value="catalog"]');
      if (r) r.checked = true;
      $("#topicField").classList.remove("invalid");
      syncHint();
    });
  });

  /* 13. 방명록(상담 신청) — 검증 후 확인 화면, 전송 없음 */
  var box = $("#confirmBox"), list = $("#confirmList");
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
  function setInvalid(fieldEl, input, bad) {
    fieldEl.classList.toggle("invalid", bad);
    if (input) input.setAttribute("aria-invalid", String(bad));
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var first = null;
    ["org", "person", "email"].forEach(function (name) {
      var el = form.elements[name], v = el.value.trim();
      var bad = !v || (name === "email" && !emailOk(v));
      setInvalid(el.closest(".field"), el, bad);
      if (bad && !first) first = el;
    });
    var topicBad = !form.elements.topic.value;
    setInvalid($("#topicField"), null, topicBad);
    if (topicBad && !first) first = form.querySelector('input[name="topic"]');
    var agree = $("#agree");
    setInvalid(agree.closest(".field"), agree, !agree.checked);
    if (!agree.checked && !first) first = agree;
    if (first) { first.focus(); return; }

    var checked = form.querySelector('input[name="topic"]:checked');
    var rows = [
      ["기관명", form.elements.org.value],
      ["담당자", form.elements.person.value],
      ["이메일", form.elements.email.value],
      ["전화", form.elements.phone.value || "—"],
      ["관심 분야", checked ? checked.nextElementSibling.textContent : ""],
      ["내용", form.elements.msg.value || "—"]
    ];
    list.innerHTML = rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(r[1].trim()) + "</dd>"; }).join("");
    form.hidden = true;
    box.classList.add("show");
    box.focus();
  });
  form.addEventListener("input", function (e) {
    var f = e.target.closest(".field");
    if (f) { f.classList.remove("invalid"); e.target.removeAttribute("aria-invalid"); }
  });
  form.addEventListener("change", syncHint);
  $("#resetForm").addEventListener("click", function () {
    form.reset(); syncHint();
    box.classList.remove("show");
    form.hidden = false;
    form.elements.org.focus();
  });
})();
