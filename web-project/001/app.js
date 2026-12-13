/* 001 · 수집가를 만나는 집 — 샘플 동작
   데이터: ../assets/maps.js (window.TMECCA_MAPS)
          ../assets/items-sample.js (window.TJ_ITEMS, window.TJ_STATS)
          ../assets/items-photo.js (window.TJ_PHOTO_ITEMS, window.TJ_PHOTO_STATS)
          ../assets/photo.js (window.TJPhoto — 드라이브 사진 주소 · 실패 처리)
   file:// 로 열어도 되도록 fetch 를 쓰지 않아요.
   드라이브 사진은 소장자 계정으로 로그인한 브라우저에서만 보여요. 안 뜨면 글자 카드가 그 자리를 지켜요. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var MAPS = window.TMECCA_MAPS || [];
  var ITEMS = window.TJ_ITEMS || [];
  var PHOTO_ITEMS = window.TJ_PHOTO_ITEMS || [];
  var STATS = window.TJ_STATS || { total: 9136, byCat: { MAP: 2369, BOOK: 2168, PRINT: 3491, OBJECT: 1108 }, korea: 3187 };
  var PSTATS = window.TJ_PHOTO_STATS || null;
  var Photo = window.TJPhoto || null;
  var IMG = "../assets/img/";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(n) { return Number(n).toLocaleString("ko-KR"); }
  function mapById(id) { for (var i = 0; i < MAPS.length; i++) if (MAPS[i].id === Number(id)) return MAPS[i]; return null; }

  /* 품번으로 찾기: 사진 있는 목록을 먼저 봐요 */
  var byNoIndex = {};
  ITEMS.forEach(function (it) { byNoIndex[it.no] = it; });
  PHOTO_ITEMS.forEach(function (it) { if (it.img && it.img.length) byNoIndex[it.no] = it; });
  function byNo(no) { return byNoIndex[no] || null; }

  var CAT_KO = { MAP: "옛 지도", BOOK: "고서", PRINT: "판화·인쇄물", OBJECT: "물건" };
  var CAT_EN = { MAP: "MAPS", BOOK: "BOOKS", PRINT: "PRINTS", OBJECT: "OTHERS" };

  /* ── 긴 제목 다듬기 ── */
  var PREFIX = /^(ukioe|ukiyoe|postcard|postcards korea|도자기|포스터|족자|인장함|조선본목판본|삐라 및 분석자료|medal)\s*[:\-–]\s*/i;
  function trimTitle(t, max) {
    max = max || 40;
    var s = String(t || "").replace(/\s+/g, " ").trim();
    s = s.replace(PREFIX, "");
    s = s.split(" / ")[0].replace(/(\s*\.){2,}/g, "");
    var noParen = s.replace(/\s*[\(（\[][^\)）\]]*[\)）\]]/g, "").replace(/\s+/g, " ").trim();
    noParen = noParen.replace(/\s*[\(（\[].*$/, "").replace(/[\)）\]]/g, "").trim();
    if (noParen.length >= 5) s = noParen;
    var colon = s.search(/\s*[:：]\s/);
    if (colon >= 3) s = s.slice(0, colon);
    if (s.length > max) {
      var comma = s.indexOf(", ");
      if (comma >= 12 && comma <= max) s = s.slice(0, comma);
    }
    s = s.replace(/^[\s\-–:,]+|[\s\-–:,;.]+$/g, "");
    if (s.length > max) {
      var cut = s.lastIndexOf(" ", max);
      s = s.slice(0, cut > max * 0.6 ? cut : max).replace(/[\s,:;\-–(]+$/g, "") + "…";
    }
    return s || String(t || "").slice(0, max);
  }
  function yearShort(it) {
    if (!it) return "";
    if (it.yearNum) return String(it.yearNum);
    var y = String(it.year || "").trim();
    var c = y.match(/^(\d{1,2})\s*C$/i);
    return c ? c[1] + "세기" : (y || "—");
  }
  function hasHangul(s) { return /[가-힣]/.test(s || ""); }
  /* 목록의 한글 설명을 그대로 쓰되, 한글이 대부분일 때만 짧게 */
  function plainDesc(it, max) {
    var d = String(it && it.desc || "").replace(/\s+/g, " ").trim();
    if (!d || d.length < 15) return "";
    var han = (d.match(/[가-힣]/g) || []).length;
    if (han < d.length * 0.3) return "";
    max = max || 160;
    return d.length > max ? d.slice(0, max).replace(/[\s,.]+\S*$/, "") + "…" : d;
  }

  /* ── 네 개의 방 ── */
  var ROOMS = [
    {
      key: "MAP", name: "지도의 방", sub: "옛 지도", base: { img: "04-coree-yellow.jpg", w: 1024, h: 1451, alt: "1737년 당빌의 조선왕국전도 (영인본)", cls: "map" },
      intro: "16세기부터 20세기까지, 서양과 동양 사람들이 그린 지도를 모은 방이에요. 한반도가 섬으로, 길쭉한 반도로, 지금 모습으로 바뀌어 가는 과정을 볼 수 있어요.",
      picks: [
        { no: "AM1503020035U", short: "아시아 지도", note: "동해가 'Mer de Corée(한국의 바다)'로 적혀 있어요." },
        { no: "AM20130628194", short: "제주도·울릉도 탐사 지도", note: "프랑스 탐험가 라페루즈가 1787년 탐사한 제주도와 울릉도를 담았어요." },
        { no: "AMKC190404018", short: "조선여지도", note: "김옥균이 일본에 가져간 조선 지도를 바탕으로 일본에서 만든 조선 전도예요." },
        { no: "AMAC230508033", short: "한국 공식 전쟁 지도", note: "미국에서 만들어 미군에게 나눠 준 한국 지도예요." }
      ]
    },
    {
      key: "BOOK", name: "책의 방", sub: "고서 · 도서", base: { img: "book2.jpg", w: 1400, h: 1120, alt: "마블 무늬 표지의 옛 책 (시안용 사진)", cls: "book" },
      intro: "외국 사람들이 조선과 한국에 대해 쓴 여행기, 보고서, 연구서가 모인 방이에요. 그 시절 바깥에서 본 한국의 모습이 담겨 있어요.",
      picks: [
        { no: "ABKC210620087", short: "하멜 표류기 프랑스어판", note: "제주에 표류한 네덜란드 선원 하멜의 기록을 파리에서 프랑스어로 펴낸 책이에요." },
        { no: "ABKC170629099B", short: "조선, 고요한 아침의 나라", note: "미국인 로웰이 쓴 책으로, 고종 황제의 사진이 처음 실린 책으로 알려져 있어요." },
        { no: "ABAP220206037", short: "대한제국 멸망사 (The Passing of Korea)", note: "고종의 고문이었던 미국인 헐버트가 쓴 책의 미국 초판본이에요." },
        { no: "ABKC230520041", short: "닫힌 나라, 조선 여행기", note: "오페르트의 책 독일어 초판이에요. 목판화와 접는 지도 2장이 들어 있어요." }
      ]
    },
    {
      key: "PRINT", name: "그림의 방", sub: "판화 · 포스터 · 삐라",
      intro: "판화, 신문 삽화, 영화 포스터, 전쟁 때 뿌린 삐라(전단)까지. 종이 한 장에 찍힌 그 시대의 표정을 모은 방이에요.",
      picks: [
        { no: "APKW150425463", short: "양피지 성가 악보", note: "양피지에 손으로 쓴 성가 악보예요. 컬렉션에서 가장 오래된 자료 가운데 하나예요." },
        { no: "APKC180403059", short: "조선궁중연회도 (우키요에)", note: "일본 다색 목판화(우키요에)로, 세 장이 이어지는 그림이에요." },
        { no: "AP20150325277", short: "정조대왕 능행도", note: "정조가 아버지의 능으로 가는 행렬을 담은 채색 석판화 10장 한 벌이에요." },
        { no: "APKC191023141", short: "대괴수 용가리 포스터", note: "1967년에 개봉한 한국 공상과학 영화의 포스터예요." }
      ]
    },
    {
      key: "OBJECT", name: "보물상자", sub: "도자기 · 모형 · 기념품",
      intro: "종이가 아닌 것들을 모은 방이에요. 도자기, 목판, 메달, 군용품처럼 손에 쥐어 볼 수 있는 역사가 들어 있어요.",
      picks: [
        { no: "AOAC200129015", short: "복숭아 모양 백자 연적", note: "먹을 갈 때 물을 따르던 작은 그릇(연적)이에요. 고친 자국이 있어요." },
        { no: "AOKC231029162", short: "한국 춤 무용수 도자기 인형", note: "독일 로젠탈 회사가 만든 아르데코 도자기 인형이에요." },
        { no: "AOKC160529010", short: "조선 문집 목판", note: "19세기 조선에서 문집을 찍던 나무 판(목판)이에요." },
        { no: "AO20111231001", short: "한국전쟁 유엔 참전 메달", note: "한국전쟁에 참전한 군인에게 준 유엔 메달이에요." }
      ]
    }
  ];

  var PICK = {};
  ROOMS.forEach(function (r) { r.picks.forEach(function (p) { PICK[p.no] = p; }); });
  function displayTitle(it) { var p = PICK[it.no]; return p ? p.short : trimTitle(it.title); }
  function friendlyNote(it) { var p = PICK[it.no]; return p ? p.note : ""; }

  /* ── 방마다 사진 있는 소장품 고르기 (대표작 먼저, 그다음 한국 관련·한글 설명·오래된 순) ── */
  function score(it) {
    var s = 0;
    if (it.kor) s += 3;
    if (plainDesc(it)) s += 2;
    if (it.yearNum && it.yearNum < 1960) s += 1;
    if (it.yearNum && it.yearNum < 1900) s += 1;
    if ((it.img || []).length >= 3) s += 1;
    if (/^(19|20|21)\s*C$|^2\d{3}/.test(String(it.year || "")) && !(it.yearNum && it.yearNum < 1960)) s -= 3;
    return s;
  }
  function selectPhotos(cat, n) {
    var seenNo = {}, seenTitle = {}, out = [];
    function push(it) {
      if (!it || !it.img || !it.img.length || seenNo[it.no]) return;
      var norm = trimTitle(it.title, 200).toLowerCase().replace(/[^a-z가-힣0-9]/g, "");
      var key = /^[가-힣]/.test(norm) ? norm.slice(0, 4) : norm.slice(0, 10);
      if (seenTitle[key]) return;
      seenNo[it.no] = 1; seenTitle[key] = 1; out.push(it);
    }
    ROOMS.forEach(function (r) { if (r.key === cat) r.picks.forEach(function (p) { var it = byNo(p.no); if (it && it.img) push(it); }); });
    PHOTO_ITEMS.filter(function (it) { return it.cat === cat; })
      .map(function (it, i) { return { it: it, s: score(it), i: i }; })
      .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
      .forEach(function (o) { if (out.length < n) push(o.it); });
    return out.slice(0, n);
  }
  ROOMS.forEach(function (r) { r.photos = selectPhotos(r.key, 16); });

  /* ── 사진 자리: 글자 카드를 먼저 깔고, 사진이 뜨면 그 위를 덮어요 ── */
  function fallbackTile(it, mode) {
    var y = yearShort(it);
    var t = mode === "full" ? '<span class="fb-title">' + esc(displayTitle(it)) + "</span>" : "";
    return '<span class="ph-fb ' + (mode || "") + '" aria-hidden="true"><span class="fb-cat">' + CAT_EN[it.cat] + '</span><span class="fb-year">' + esc(y) + "</span>" + t + "</span>";
  }
  function photoSlot(it, id, o) {
    o = o || {};
    var img = Photo && id ? Photo.tag(id, { w: o.w || 480, alt: o.alt != null ? o.alt : displayTitle(it), cls: "ph-img", eager: o.eager }) : "";
    return '<span class="ph-slot ' + (o.cls || "") + '">' + fallbackTile(it, o.fb) + img + "</span>";
  }
  function groupCheck(el) {
    var g = el.closest("[data-ph-group]");
    if (!g) return;
    var slots = g.querySelectorAll(".ph-slot");
    var missing = g.querySelectorAll(".ph-slot.is-missing");
    if (slots.length && missing.length === slots.length) g.classList.add("all-missing");
  }
  function markLoaded(img) {
    if (img.classList.contains("is-loaded")) return;
    img.classList.add("is-loaded");
    var g = img.closest("[data-ph-group]");
    if (g) g.classList.add("has-photo");
  }
  if (Photo) {
    Photo.onMissing = function (img) {
      var slot = img.closest(".ph-slot");
      if (slot) slot.classList.add("is-missing");
      groupCheck(img);
    };
  }
  document.addEventListener("load", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && t.classList.contains("ph-img") && t.naturalWidth > 1) markLoaded(t);
  }, true);
  function sweepLoaded(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll("img.ph-img"), function (img) {
      if (img.complete && img.naturalWidth > 1) markLoaded(img);
    });
  }

  /* ── 방 카드 ── */
  function renderRooms() {
    var grid = document.getElementById("room-grid");
    if (!grid) return;
    grid.innerHTML = ROOMS.map(function (r, idx) {
      var count = STATS.byCat && STATS.byCat[r.key];
      var base;
      if (r.base) {
        base = '<img class="room-base" src="' + IMG + r.base.img + '" width="' + r.base.w + '" height="' + r.base.h + '" alt="' + esc(r.base.alt) + '" loading="lazy">';
      } else {
        var lis = r.photos.slice(0, 3).map(function (it) {
          return "<li><b>" + esc(yearShort(it)) + "</b><span>" + esc(displayTitle(it)) + "</span></li>";
        }).join("");
        base = '<div class="index-card"><p class="ic-head">' + CAT_EN[r.key] + ' · 이 방에서</p><ul>' + lis + "</ul></div>";
      }
      var mosaic = '<span class="mosaic" data-ph-group aria-hidden="true">' + r.photos.slice(0, 4).map(function (it) {
        return photoSlot(it, it.img[0], { w: 320, alt: "" });
      }).join("") + "</span>";
      return '<button type="button" class="room reveal" data-room="' + idx + '">' +
        '<div class="room-visual ' + (r.base ? r.base.cls : "") + '">' + base + mosaic + "</div>" +
        '<div class="room-body"><div class="room-head"><span class="room-name">' + r.name + '</span><span class="room-count">' + fmt(count) + '점</span></div>' +
        '<p class="room-sub">' + r.sub + '</p><span class="room-more">방 들어가 보기 →</span></div></button>';
    }).join("");
  }

  /* ── 서랍에서 꺼낸 열 점 (여러 방에서 골고루) ── */
  function renderStrip() {
    var track = document.getElementById("strip-track");
    if (!track) return;
    var picks = [], used = {};
    ROOMS.forEach(function (r) { r.photos.slice(0, 4).forEach(function (it) { used[it.no] = 1; }); });
    var pos = 4;
    while (picks.length < 10 && pos < 16) {
      ROOMS.forEach(function (r) {
        var it = r.photos[pos];
        if (it && !used[it.no] && picks.length < 10) { used[it.no] = 1; picks.push(it); }
      });
      pos++;
    }
    track.innerHTML = picks.map(function (it) {
      return '<li><button type="button" class="strip-card" data-item="' + esc(it.no) + '">' +
        photoSlot(it, it.img[0], { w: 480, fb: "full", cls: "strip-photo" }) +
        '<span class="strip-meta"><span class="strip-cat">' + CAT_KO[it.cat] + " · " + esc(yearShort(it)) + '</span><span class="strip-title">' + esc(displayTitle(it)) + "</span></span></button></li>";
    }).join("");
  }

  /* ── 이름표 창 ── */
  var modal = document.getElementById("modal");
  var content = document.getElementById("modal-content");
  var lastFocus = null;

  function openModal(html) {
    content.innerHTML = html;
    if (!modal.open) {
      lastFocus = document.activeElement;
      if (typeof modal.showModal === "function") modal.showModal(); else modal.setAttribute("open", "");
    }
    modal.scrollTop = 0;
    sweepLoaded(content);
    var first = modal.querySelector(".modal-close");
    if (first) first.focus();
  }
  function closeModal() {
    if (typeof modal.close === "function") modal.close(); else modal.removeAttribute("open");
  }
  modal.addEventListener("close", function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });
  modal.querySelector(".modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", function (e) {
    e.stopPropagation(); // 내용이 바뀐 뒤 바깥 클릭 처리기가 다시 반응하지 않도록
    if (e.target === modal) { closeModal(); return; }
    var t = e.target.closest("[data-map],[data-item],[data-room],[data-photo],a[href^='#']");
    if (!t) return;
    if (t.matches("a[href^='#']")) { closeModal(); return; }
    if (t.hasAttribute("data-photo")) swapMain(t);
    else if (t.hasAttribute("data-map")) showMap(t.getAttribute("data-map"), t.getAttribute("data-from"));
    else if (t.hasAttribute("data-item")) showItem(t.getAttribute("data-item"), t.getAttribute("data-from"));
    else if (t.hasAttribute("data-room")) showRoom(Number(t.getAttribute("data-room")));
  });

  var INQUIRE = '<div class="m-actions"><a class="btn btn-red" href="#contact">이 작품 문의하기</a><span class="price-chip">가격 문의</span></div>';
  function backBtn(from) {
    if (from == null || from === "") return "";
    var r = ROOMS[Number(from)];
    return r ? '<button type="button" class="m-back" data-room="' + from + '">← ' + r.name + "으로 돌아가기</button>" : "";
  }

  function showMap(id, from) {
    var m = mapById(id);
    if (!m) return;
    var html = backBtn(from) +
      '<div class="m-split"><div class="m-photo"><img src="' + IMG + esc(m.file) + '" alt="' + esc(m.ko + " (" + m.latin + ")") + '"><span class="replica">영인본</span></div>' +
      '<div><div class="label"><p class="label-kicker">옛 지도 · 영인본</p><h3 id="modal-title">' + esc(m.ko) + "</h3>" +
      '<p class="label-orig">' + esc(m.latin) + "</p><dl>" +
      "<dt>만든 사람</dt><dd>" + esc(m.maker) + (m.makerEn ? " (" + esc(m.makerEn) + ")" : "") + "</dd>" +
      "<dt>연도</dt><dd>" + esc(m.yearLabel || m.year) + "</dd>" +
      "<dt>크기</dt><dd>" + esc(m.size) + "</dd>" +
      (m.color ? "<dt>채색</dt><dd>" + esc(m.color) + "</dd>" : "") +
      "</dl></div>" +
      '<p class="m-desc">' + esc(m.desc) + "</p>" +
      '<p class="m-replica-note">이 사진은 원본을 다시 찍어 인쇄한 <b>영인본</b>(복제본)이에요. 원본 소장 여부는 문의해 주세요.</p>' +
      INQUIRE + "</div></div>";
    openModal(html);
  }

  var currentItem = null;
  function swapMain(btn) {
    var id = btn.getAttribute("data-photo");
    var main = content.querySelector(".m-main");
    if (!main || !currentItem) return;
    main.outerHTML = mainSlot(currentItem, id);
    Array.prototype.forEach.call(content.querySelectorAll(".m-thumbs-photo button"), function (b) {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
    sweepLoaded(content);
  }
  function mainSlot(it, id) {
    return '<div class="m-main" data-ph-group>' + photoSlot(it, id, { w: 1000, fb: "big", cls: "main-photo", eager: true }) +
      '<p class="m-photo-note">사진을 불러오지 못했어요. 소장품 사진은 소장자 계정에서만 보여요 (시안).</p></div>';
  }

  function showItem(no, from) {
    var it = byNo(no);
    if (!it) return;
    currentItem = it;
    var ids = (it.img || []).slice(0, 4);
    var gallery;
    if (ids.length) {
      gallery = '<div class="m-gallery">' + mainSlot(it, ids[0]) +
        (ids.length > 1 ? '<div class="m-thumbs-photo" data-ph-group>' + ids.map(function (id, i) {
          return '<button type="button" data-photo="' + esc(id) + '" aria-pressed="' + (i === 0) + '" aria-label="사진 ' + (i + 1) + '">' +
            photoSlot(it, id, { w: 200, alt: "", eager: true }) + "</button>";
        }).join("") + "</div>" : "") +
        (it.nimg ? '<p class="m-count">사진 ' + fmt(it.nimg) + "장으로 정리된 소장품이에요.</p>" : "") + "</div>";
    } else {
      gallery = '<div class="m-placeholder" role="img" aria-label="사진 준비 중"><span class="ph-cat">' + CAT_EN[it.cat] + "</span>" +
        '<span class="ph-year">' + esc(yearShort(it)) + '</span><span class="ph-note">사진은 준비 중이에요</span></div>';
    }
    var note = friendlyNote(it);
    var desc = note ? "" : plainDesc(it, 170);
    var title = displayTitle(it);
    var html = backBtn(from) +
      '<div class="m-split">' + gallery +
      '<div><div class="label"><p class="label-kicker">' + CAT_KO[it.cat] + '</p><h3 id="modal-title">' + esc(title) + "</h3>" +
      (title !== it.title ? '<p class="label-orig">' + esc(it.title) + "</p>" : "") + "<dl>" +
      "<dt>만든 사람</dt><dd>" + esc(it.maker || "알 수 없음") + "</dd>" +
      "<dt>연도</dt><dd>" + esc(it.year || "알 수 없음") + "</dd>" +
      "<dt>크기</dt><dd>" + esc(it.size || "문의") + "</dd>" +
      "<dt>소장 번호</dt><dd>" + esc(it.no) + "</dd>" +
      "</dl></div>" +
      (note ? '<p class="m-desc">' + esc(note) + "</p>" : "") +
      (desc ? '<p class="m-desc"><span class="m-desc-label">목록 설명</span>' + esc(desc) + "</p>" : "") +
      INQUIRE + "</div></div>";
    openModal(html);
  }

  function showRoom(idx) {
    var r = ROOMS[idx];
    if (!r) return;
    var count = STATS.byCat && STATS.byCat[r.key];
    var withPhoto = PSTATS && PSTATS.byCat && PSTATS.byCat[r.key];
    var cards = r.photos.slice(0, 12).map(function (it) {
      return '<button type="button" class="m-pcard" data-item="' + esc(it.no) + '" data-from="' + idx + '">' +
        photoSlot(it, it.img[0], { w: 400, cls: "pcard-photo" }) +
        '<span class="pc-year">' + esc(yearShort(it)) + '</span><span class="pc-title">' + esc(displayTitle(it)) + "</span></button>";
    }).join("");
    var thumbs = "";
    if (r.key === "MAP" && MAPS.length) {
      thumbs = '<h4 class="m-section-title">영인본으로 보는 옛 지도 ' + MAPS.length + "장</h4>" +
        '<div class="m-thumbs">' + MAPS.map(function (m) {
          return '<button type="button" class="m-thumb" data-map="' + m.id + '" data-from="' + idx + '"><img src="' + IMG + esc(m.file) + '" alt="" width="' + m.w + '" height="' + m.h + '" loading="lazy">' +
            "<span>" + esc(m.ko) + "<small>" + esc(m.yearLabel) + " · 영인본</small></span></button>";
        }).join("") + "</div>";
    }
    var html = '<div class="m-room-head"><h3 id="modal-title">' + r.name + '<span class="m-room-count">' + fmt(count) + "점</span></h3>" +
      "<p>" + esc(r.intro) + "</p>" +
      (withPhoto ? '<p class="m-room-photo">이 가운데 <b>' + fmt(withPhoto) + "점</b>은 사진으로 정리돼 있어요.</p>" : "") + "</div>" +
      '<h4 class="m-section-title">이 방에서 꺼내 본 ' + r.photos.slice(0, 12).length + "점</h4>" +
      '<div class="m-pgrid">' + cards + "</div>" + thumbs +
      '<p class="m-desc" style="color:var(--ink-soft)">이 방에는 ' + fmt(count) + '점이 있어요. 더 보고 싶다면 <a href="#contact" style="color:var(--red)">문의해 주세요</a>.</p>';
    openModal(html);
  }

  /* 페이지 안의 클릭 (방, 지도 사진, 꺼낸 물건) */
  document.addEventListener("click", function (e) {
    if (modal.contains(e.target)) return;
    var t = e.target.closest("[data-map],[data-room],[data-item]");
    if (!t) return;
    if (t.hasAttribute("data-map")) showMap(t.getAttribute("data-map"));
    else if (t.hasAttribute("data-item")) showItem(t.getAttribute("data-item"));
    else showRoom(Number(t.getAttribute("data-room")));
  });

  /* 꺼낸 물건 띠 넘기기 */
  var track = document.getElementById("strip-track");
  Array.prototype.forEach.call(document.querySelectorAll("[data-strip]"), function (b) {
    b.addEventListener("click", function () {
      if (!track) return;
      var dir = b.getAttribute("data-strip") === "next" ? 1 : -1;
      track.scrollBy({ left: dir * Math.max(260, track.clientWidth * 0.8), behavior: reduceMotion ? "auto" : "smooth" });
    });
  });

  /* 메뉴 (작은 화면) */
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  menuBtn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
  });

  /* 샘플 단추 */
  var toast = document.getElementById("toast");
  Array.prototype.forEach.call(document.querySelectorAll(".js-sample"), function (b) {
    b.addEventListener("click", function () {
      toast.textContent = "샘플 페이지예요. '" + b.textContent + "'는 실제 사이트에서 연결돼요.";
    });
  });

  /* 숫자 올라가기 */
  function countUp(el) {
    var to = Number(el.getAttribute("data-to"));
    var plain = el.hasAttribute("data-plain");
    var from = plain ? Math.max(0, to - 520) : 0;
    var dur = 1400, start = null;
    function step(ts) {
      if (!start) start = ts;
      var k = Math.min(1, (ts - start) / dur);
      var v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      el.textContent = plain ? String(v) : fmt(v);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* 실제 숫자로 채우기 */
  var kc = document.getElementById("korea-count");
  if (kc && STATS.korea) kc.textContent = fmt(STATS.korea);
  var totalEl = document.querySelector('.count[data-to="9136"]');
  if (totalEl && STATS.total) totalEl.setAttribute("data-to", STATS.total);
  var pn = document.getElementById("photo-note");
  if (pn && PSTATS) {
    pn.innerHTML = "사진으로 정리된 소장품 <b>" + fmt(PSTATS.withPhoto) + "점</b> · 사진 <b>" + fmt(PSTATS.photos) + "장</b>";
    pn.hidden = false;
  }
  if (Photo && Photo.demo) document.documentElement.classList.add("photos-demo");

  renderRooms();
  renderStrip();
  sweepLoaded();

  var counters = document.querySelectorAll(".count");
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    Array.prototype.forEach.call(counters, function (c) {
      var plain = c.hasAttribute("data-plain");
      c.textContent = plain ? String(Math.max(0, Number(c.getAttribute("data-to")) - 520)) : "0";
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        if (en.target.classList.contains("count")) countUp(en.target);
        else en.target.classList.add("is-in");
      });
    }, { threshold: 0.15 });
    Array.prototype.forEach.call(counters, function (c) { io.observe(c); });
    Array.prototype.forEach.call(reveals, function (r) { io.observe(r); });
  } else {
    Array.prototype.forEach.call(reveals, function (r) { r.classList.add("is-in"); });
  }
})();
