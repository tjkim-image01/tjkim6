/* 029 TJKIM 포털 — 확장 사이트 판 · 목적별 길찾기 · 통합 검색 · 오늘의 한 점 · 연결 구조 · 상담 폼 (네트워크 전송 없음) */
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
  var DOMAIN = "tjkimcollection.com";

  /* ------------------------------------------------------------------
     1. 확장 사이트 25곳 — 이름 · 대상 · 색은 luncher/build.py TITLES 와 README 에서.
        sub = 서브도메인 제안. g = 연결 구조 그림에서 들어가는 묶음.
     ------------------------------------------------------------------ */
  var SITES = [
    { n: "001", name: "수집가를 만나는 집", short: "수집가의 집", sub: "collector", g: "learn", color: "#C8452D", icon: "home", who: "처음 오는 일반인", one: "수집가는 어떤 사람일까? 이야기로 만나는 첫 방문", kw: "수집가 tj kim 이야기 방문 예약 전시장 처음 소개" },
    { n: "002", name: "TJKIM ARCHIVE", short: "아카이브", sub: "archive", g: "buy", color: "#D9B26F", icon: "archive", who: "딜러·학예사·연구자", one: "9,136점에서 찾고 비교하고 견적 요청", kw: "검색 탐색 전문가 목록 견적 딜러 학예사 연구자 archive 소장품 전체" },
    { n: "004", name: "작품 대여 · 전시 공간", short: "대여·전시", sub: "rental", g: "org", color: "#2E5E4E", icon: "frame", who: "카페·호텔·사무실·촬영팀", one: "벽 하나에 300년 — 월 대여 · 전시 패키지 · 대관", kw: "대여 렌탈 전시 패키지 대관 카페 호텔 사무실 인테리어 로비" },
    { n: "005", name: "첫 번째 수집", short: "첫 수집", sub: "first", g: "buy", color: "#E8703A", icon: "star", who: "선물·입문자", one: "내가 태어난 해의 진짜 물건 찾기", kw: "입문 선물 태어난 해 생일 연도 상점 구매 쇼핑 보증서" },
    { n: "006", name: "지도 위의 코레아", short: "지도 속 코레아", sub: "corea", g: "learn", color: "#E5533A", icon: "map", who: "학생·교사·일반인·언론", one: "섬에서 반도로 — 연대 슬라이더로 보는 지도 속 한반도", kw: "지도 한반도 섬 반도 연대 코레아 corea 역사 학생 교사 언론" },
    { n: "007", name: "수집인문학 교실", short: "수집인문학 교실", sub: "class", g: "learn", color: "#2D4A3E", icon: "school", who: "학교·도서관·박물관 교육팀", one: "진품 교구 키트 대여와 출강 수업", kw: "교육 수업 키트 학교 출강 교구 지도안 교실 도서관" },
    { n: "008", name: "이미지 라이선스", short: "이미지 라이선스", sub: "images", g: "org", color: "#2563EB", icon: "camera", who: "출판·방송·교과서·굿즈 회사", one: "소장품 사진 20,888장을 사용권으로", kw: "사진 이미지 사용권 라이선스 저작권 출판 방송 교과서 굿즈" },
    { n: "009", name: "아트프린트 · 굿즈", short: "아트프린트", sub: "prints", g: "buy", color: "#C46A4A", icon: "print", who: "선물·인테리어 고객", one: "300년 된 지도를 우리 집에 — 복제 프린트 · 액자 · 엽서", kw: "프린트 복제 액자 엽서 달력 퍼즐 굿즈 인테리어 선물 포스터" },
    { n: "010", name: "월간 경매", short: "월간 경매", sub: "auction", g: "buy", color: "#D7263D", icon: "gavel", who: "수집가·딜러·입문자", one: "매달 30점, 마감 카운트다운 온라인 경매", kw: "경매 응찰 낙찰 입찰 auction 마감 수집가" },
    { n: "011", name: "진품 감정 · 보존 상담소", short: "감정 상담소", sub: "appraisal", g: "consign", color: "#6B4F3A", icon: "loupe", who: "옛 물건을 가진 일반인·유족", one: "우리 집 옛 물건, 사진으로 먼저 물어보기", kw: "감정 진품 진위 보존 액자 소견서 유품 상속 상담" },
    { n: "012", name: "옛 지도 따라 걷기", short: "옛 지도 걷기", sub: "walk", g: "visit", color: "#3A6EA5", icon: "walk", who: "여행자·동호회·학교", one: "경성·부산·수원·경주 옛 지도로 짠 답사 코스", kw: "답사 투어 여행 걷기 경성 부산 수원 경주 코스 산책" },
    { n: "013", name: "기관 컬렉션 제안실", short: "기관 제안실", sub: "proposal", g: "org", color: "#4B3F72", icon: "building", who: "박물관·도서관·지자체·대학", one: "주제·지역별 세트를 골라 제안서를 바로 인쇄", kw: "기관 박물관 도서관 지자체 대학 일괄 구입 제안서 납품 세트" },
    { n: "014", name: "한 점의 이야기", short: "한 점의 이야기", sub: "story", g: "learn", color: "#C99A06", icon: "mail", who: "구독자·후원자", one: "매주 한 점, 뉴스레터와 영상", kw: "뉴스레터 구독 영상 블로그 이야기 매주 후원 멤버십 연재" },
    { n: "015", name: "도록 · 그림책 출판", short: "TJKIM PRESS", sub: "press", g: "learn", color: "#8C2F39", icon: "book", who: "독자·서점·도서관", one: "소장품으로 만드는 도록 · 그림책 · 색칠책", kw: "책 도록 그림책 색칠책 엽서책 전자책 출판 press" },
    { n: "016", name: "월간 진품 상자", short: "진품 상자", sub: "box", g: "buy", color: "#7A3E65", icon: "box", who: "입문 수집가", one: "매달 진품 한 점이 이야기 카드와 함께 집으로", kw: "구독 상자 정기 매달 진품 박스 입문" },
    { n: "017", name: "시대 고증 · 촬영 소품", short: "고증·소품", sub: "props", g: "org", color: "#E0A100", icon: "film", who: "방송·영화·광고 제작사", one: "시대 × 장면으로 찾는 고증과 복제 소품", kw: "고증 소품 촬영 사극 근대극 영화 드라마 광고 방송 제작사" },
    { n: "018", name: "위탁 판매 장터", short: "위탁 장터", sub: "consign", g: "consign", color: "#0F766E", icon: "hand", who: "다른 수집가·유족·작은 딜러", one: "맡기면 검수 · 촬영 · 판매 · 정산까지", kw: "위탁 판매 팔기 팔고 매입 정산 유족 맡기기" },
    { n: "019", name: "기업 기념 선물", short: "기업 선물", sub: "gift", g: "org", color: "#C9A227", icon: "gift", who: "기업 총무·HR·기관", one: "창립연도 맞춤 진품과 명판 · 보증서", kw: "기업 선물 창립 기념 명판 보증서 단체 vip 회사" },
    { n: "020", name: "Korea Abroad", short: "Korea Abroad", sub: "abroad", g: "abroad", color: "#0047A0", icon: "globe", who: "해외 교포·외국 수집가·해외 도서관", one: "영문 숍 — 세계가 처음 그린 한국", kw: "해외 영어 english 교포 외국 수출 배송 abroad overseas" },
    { n: "021", name: "연희우체국 2층, 오래된 물건의 방", short: "연희동 매장", sub: "store", g: "visit", color: "#3B2A1E", icon: "store", who: "홍대·연남동 나들이객", one: "증가로 12 연희우체국 2층 — 매장 영상으로 둘러보기", kw: "매장 연희동 연남동 홍대 방문 오프라인 우체국 엽서 영상" },
    { n: "022", name: "포장 · 브랜드 굿즈", short: "포장·굿즈", sub: "goods", g: "visit", color: "#C8A97E", icon: "package", who: "매장 손님", one: "엽서 한 장도 선물처럼 — 봉투 · 띠지 · 상자 · 소인 도장", kw: "포장 봉투 띠지 상자 스티커 도장 쇼핑백 브랜드 굿즈" },
    { n: "023", name: "판매 대행", short: "판매 대행", sub: "agency", g: "consign", color: "#1F3A5F", icon: "chart", who: "소장자·수집가", one: "여러 판매 채널에 대신 내놓고 정산 리포트까지", kw: "판매 대행 채널 오픈마켓 정산 리포트 소장자 팔기" },
    { n: "024", name: "매장을 바꾼다면", short: "매장 개선안", sub: "lab", g: "visit", internal: true, color: "#5B6B4E", icon: "layout", who: "매장 운영자 (내부용)", one: "영상으로 본 지금 매장과 바꿀 방향 3단계", kw: "매장 개선 배치 진열 운영 내부" },
    { n: "025", name: "수집인문학자 강의 · 책", short: "강의·책", sub: "lecture", g: "learn", color: "#7C3A2D", icon: "play", who: "배우고 싶은 사람", one: "29강 강의와 책 『수집인문학자』", kw: "강의 영상 책 수집인문학자 배우기 29강 수업" },
    { n: "026", name: "과거를 걷다 AR", short: "과거를 걷다 AR", sub: "ar", g: "visit", color: "#0E7C86", icon: "ar", who: "여행자·학생", one: "옛 지도를 펼치고 AR 안경으로 그 시대 길 걷기", kw: "ar 증강현실 안경 체험 경성 1928 거리 걷기" }
  ];
  var byN = {};
  SITES.forEach(function (s) { byN[s.n] = s; s.url = "../" + s.n + "/index.html"; s.host = s.sub + "." + DOMAIN; });

  var ICON = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
    frame: '<rect x="4" y="3" width="16" height="18" rx="1"/><rect x="7.5" y="6.5" width="9" height="11"/>',
    star: '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6-4.5-4.1 6-.7L12 3Z"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    school: '<path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3v12H4V7Z"/><circle cx="12" cy="13" r="3.5"/>',
    print: '<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="m3.5 16 5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="8.5" r="1.4"/>',
    gavel: '<path d="m13 3 8 8-3 3-8-8 3-3Z"/><path d="m11.5 9.5-8 8 2 2 8-8"/><path d="M13 21h8"/>',
    loupe: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5M8.5 11l1.8 1.8L14 9.2"/>',
    walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m9 21 2.5-6.5L9 11.5l1.5-4 4 1.5 2 3h3"/><path d="m11.5 14.5 3 2 1 4.5"/>',
    building: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 6 8.5 7 8.5-7"/>',
    book: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0V5.5Z"/><path d="M12 5.5V19"/>',
    box: '<path d="m3 7.5 9-4 9 4-9 4-9-4Z"/><path d="M3 7.5V17l9 4 9-4V7.5M12 11.5V21"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    hand: '<path d="M2.5 11.5 6.5 8l4 1.5 3-1.5 4 1 4 3"/><path d="m6.5 13.5 4.5 4.5c.9.9 2.3.9 3.2 0l4.8-4.8"/><path d="m10.5 9.5-2 2.5c-.6.8.6 1.9 1.4 1.3L12.5 11"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>',
    store: '<path d="M4 9h16l-1.5-5h-13L4 9Z"/><path d="M5 9v11h14V9M9.5 20v-6h5v6"/>',
    "package": '<rect x="3" y="8" width="18" height="12" rx="1"/><path d="M3 8l2-4h14l2 4M12 8v12M9 4l3 4 3-4"/>',
    chart: '<path d="M4 20V4M4 20h16"/><path d="m7 15 4-4 3 3 5-6"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M10 10v10"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3V9Z"/>',
    ar: '<rect x="2.5" y="8" width="8" height="7" rx="2.5"/><rect x="13.5" y="8" width="8" height="7" rx="2.5"/><path d="M10.5 11h3"/>',
    gift: '<rect x="3" y="9" width="18" height="11" rx="1"/><path d="M3 13h18M12 9v11"/><path d="M12 9c-1.5-3.5-5-4-5-1.5C7 9 12 9 12 9Zm0 0c1.5-3.5 5-4 5-1.5C17 9 12 9 12 9Z"/>',
    tj: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>'
  };
  // 밝은 색 칸은 아이콘을 검정으로 (대비)
  function lum(hex) {
    var c = hex.replace("#", "");
    var rgb = [0, 2, 4].map(function (i) {
      var v = parseInt(c.substr(i, 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  function icon(s, size) {
    var fg = lum(s.color) > 0.3 ? "#1d2533" : "#fff";
    return '<span class="ico" style="background:' + s.color + ";color:" + fg + '" aria-hidden="true"><svg width="' + (size || 20) +
      '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      ICON[s.icon] + "</svg></span>";
  }
  var HOME = { n: "TJ", short: "회사 상담", color: "#13294B", icon: "tj", host: "www." + DOMAIN, url: "#consult" };

  /* 2. 숫자 띠 */
  var st = window.TJ_STATS, ps = window.TJ_PHOTO_STATS;
  if (st) {
    if (st.total) $("#statTotal").textContent = fmt(st.total);
    if (st.korea) $("#statKorea").textContent = fmt(st.korea);
  }
  if (ps && ps.withPhoto) $("#statPhoto").textContent = fmt(ps.withPhoto);
  $("#siteCount").textContent = SITES.length;

  /* ------------------------------------------------------------------
     3. 서비스 바로가기 판 (C17 ①)
     ------------------------------------------------------------------ */
  var tilesEl = $("#tiles");
  tilesEl.innerHTML = SITES.map(function (s) {
    return '<li class="tile' + (s.internal ? " is-internal" : "") + '" style="--c:' + s.color + '">' +
      '<a href="' + s.url + '" data-site="' + s.n + '">' +
        '<span class="tile-top">' + icon(s) + '<span class="tile-no">' + s.n + "</span>" +
          (s.internal ? '<span class="tile-int">내부용</span>' : "") + "</span>" +
        '<b class="tile-name">' + esc(s.short) + "</b>" +
        '<span class="tile-one">' + esc(s.one) + "</span>" +
        '<span class="tile-who">' + esc(s.who) + "</span>" +
        '<span class="tile-host" title="' + esc(s.host) + ' (제안 주소)"><i class="tag-prop">제안</i>' + esc(s.sub) + '<span class="dom">.' + DOMAIN + "</span></span>" +
      "</a></li>";
  }).join("");
  $("#boardCount").textContent = SITES.length + "곳";
  $$(".seg button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".seg button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      tilesEl.classList.toggle("is-list", b.getAttribute("data-view") === "list");
    });
  });

  /* ------------------------------------------------------------------
     4. 목적별 길찾기 (C17 ②) — 003/01.구성요소.md C17 의 묶음
     ------------------------------------------------------------------ */
  var GUIDE = [
    { key: "buy", label: "사고 싶어요", en: "Buy", q: "어떤 물건을, 어떻게 사고 싶으세요?", rows: [
      ["선물·입문 — 내가 태어난 해의 진짜 물건", "005"],
      ["진품이 아니어도 좋아요 — 걸어 둘 복제 프린트 · 엽서", "009"],
      ["매달 한 점씩 받아 보고 싶어요", "016"],
      ["경매로 응찰해 보고 싶어요", "010"],
      ["전문가 — 전체 소장품에서 찾아 견적 요청", "002"]
    ] },
    { key: "learn", label: "배우고 싶어요", en: "Learn", q: "얼마나, 어떤 방식으로 알고 싶으세요?", rows: [
      ["지도 속 한반도가 어떻게 바뀌었나 가볍게", "006"],
      ["매주 한 점씩 메일로 읽기", "014"],
      ["29강 강의와 책으로 제대로", "025"],
      ["우리 학교 · 도서관에 수업으로", "007"],
      ["도록 · 그림책으로 보기", "015"],
      ["수집가는 어떤 사람일까", "001"]
    ] },
    { key: "consign", label: "맡기고 싶어요", en: "Consign", q: "가지고 계신 옛 물건, 무엇이 궁금하세요?", rows: [
      ["무엇인지 모르겠어요 — 먼저 감정 · 보존 상담", "011"],
      ["팔고 싶어요 — 검수 · 촬영 · 판매 · 정산을 맡기기", "018"],
      ["여러 판매 채널에 대신 내놓고 리포트 받기", "023"]
    ], chain: ["011", "018", "010"], chainNote: "감정 → 위탁 → 경매 출품으로 이어질 수 있습니다 (011 · 018 기획서)" },
    { key: "org", label: "기관·기업", en: "Institutions", q: "기관 · 기업에서 필요한 것은?", rows: [
      ["박물관 · 도서관 · 대학 — 회사에 직접 납품 상담", "HOME"],
      ["주제 · 지역별 세트를 골라 제안서 인쇄", "013"],
      ["방송 · 영화 · 광고 — 시대 고증과 촬영 소품", "017"],
      ["창립연도 맞춤 기업 기념 선물", "019"],
      ["로비 · 사무실 벽에 작품 대여", "004"],
      ["출판 · 교과서 — 소장품 사진 사용권", "008"]
    ] },
    { key: "visit", label: "매장·체험", en: "Visit", q: "직접 보고, 걷고, 만져 보고 싶다면", rows: [
      ["연희동 매장에 가 보기 (증가로 12 연희우체국 2층)", "021"],
      ["옛 지도 들고 도시 답사", "012"],
      ["AR 안경으로 그 시대 길 걷기", "026"],
      ["매장의 포장 · 브랜드 굿즈", "022"],
      ["전시 공간 대관 · 전시 패키지", "004"]
    ] },
    { key: "abroad", label: "해외", en: "Abroad", q: "From overseas? 해외에서 찾으신다면", rows: [
      ["해외 교포 · 외국 수집가 · 해외 도서관 — 영문 숍", "020"],
      ["해외 경매 · 고서점 구매대행 (회사 사업분야)", "HOME"],
      ["딜러 · 연구자용 소장품 탐색기", "002"]
    ] }
  ];
  function routeRow(r) {
    var s = r[1] === "HOME" ? HOME : byN[r[1]];
    return '<li><a class="route" href="' + s.url + '" style="--c:' + s.color + '">' + icon(s, 18) +
      '<span class="route-if">' + esc(r[0]) + "</span>" +
      '<span class="route-to"><b>' + (s.n === "TJ" ? "" : s.n + " ") + esc(s.short) + "</b><small>" + esc(s.host) + "</small></span>" +
      '<span class="route-go" aria-hidden="true">→</span></a></li>';
  }
  $("#guideTabs").innerHTML = GUIDE.map(function (g, i) {
    return '<button type="button" role="tab" id="gt-' + g.key + '" aria-controls="gp-' + g.key + '" aria-selected="' + (i === 0) + '" tabindex="' + (i ? -1 : 0) + '">' +
      '<span data-en="' + g.en + '">' + g.label + "</span><small>" + g.rows.length + "</small></button>";
  }).join("");
  $("#guidePanels").innerHTML = GUIDE.map(function (g, i) {
    var chain = g.chain ? '<p class="chain"><span class="chain-label">이어지는 길</span>' + g.chain.map(function (n) {
      var s = byN[n]; return '<a href="' + s.url + '" style="--c:' + s.color + '">' + s.n + " " + esc(s.short) + "</a>";
    }).join('<span aria-hidden="true">→</span>') + "<small>" + esc(g.chainNote) + "</small></p>" : "";
    return '<div class="gpanel" role="tabpanel" id="gp-' + g.key + '" aria-labelledby="gt-' + g.key + '" tabindex="0"' + (i ? " hidden" : "") + ">" +
      '<p class="gq">' + esc(g.q) + "</p><ul class=\"routes\">" + g.rows.map(routeRow).join("") + "</ul>" + chain + "</div>";
  }).join("");
  function tabs(listSel) {
    var btns = $$(listSel + " [role=tab]");
    function select(btn, focus) {
      btns.forEach(function (b) {
        var on = b === btn;
        b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
        document.getElementById(b.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) btn.focus();
    }
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () { select(b); });
      b.addEventListener("keydown", function (e) {
        var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : null;
        if (j === null) return;
        e.preventDefault();
        select(btns[(j + btns.length) % btns.length], true);
      });
    });
  }
  tabs("#guideTabs");

  /* ------------------------------------------------------------------
     5. 소장품 (C10 · C11) — 003 샘플과 같은 고르기
     ------------------------------------------------------------------ */
  var P = window.TJPhoto;
  var CAT = { MAP: "고지도", BOOK: "고서", PRINT: "판화·인쇄물", OBJECT: "기타" };
  var CAT_S = { MAP: "지도", BOOK: "고서", PRINT: "판화", OBJECT: "기타" };
  var CICON = { MAP: ICON.map, BOOK: ICON.book, PRINT: ICON.print, OBJECT: '<path d="M8 3h8l-1 4a6 6 0 1 1-6 0L8 3Z"/>' };
  var hasKo = function (t) { return /[가-힣]/.test(t || ""); };
  if (P) {
    P.onMissing = function (img) {
      var box = img.closest(".photo");
      if (box) box.classList.add("missing");
    };
  }
  function photoBox(x, w, eager) {
    var ph = '<span class="photo-ph" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3">' +
      (CICON[x.cat] || ICON.map) + "</svg><b>" + esc(x.no) + "</b><span>사진은 열람 요청 시 제공</span></span>";
    var img = P && x.img && x.img.length ? P.tag(x.img[0], { w: w || 480, alt: x.title, eager: eager }) : "";
    return '<span class="photo' + (img ? "" : " missing") + '">' + img + ph + "</span>";
  }
  var seenNo = {};
  var ALL = (window.TJ_PHOTO_ITEMS || []).filter(function (x) {
    if (seenNo[x.no]) return false;
    seenNo[x.no] = 1; return true;
  });
  var items = ALL.filter(function (x) { return !/reproduction|replica|facsimile|복제|영인/i.test(x.title); });
  var byNo = {};
  ALL.forEach(function (x) { byNo[x.no] = x; });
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
    return uniqTitles(items.filter(function (x) { return x.cat === cat && (cat !== "OBJECT" || x.kor); }).sort(byScore)).slice(0, n);
  }
  function itemCard(x) {
    return '<li><button type="button" class="icard" data-no="' + esc(x.no) + '">' + photoBox(x, 420) +
      '<span class="icard-body"><span class="icard-no">' + esc(x.no) + "</span>" +
      '<b class="icard-title">' + esc(x.title) + "</b>" +
      '<span class="icard-meta">' + esc(x.year || "연도 미상") + (x.size ? " · " + esc(x.size) : "") + "</span></span></button></li>";
  }
  function replicaCard(m) {
    return '<li><div class="icard icard--rep"><span class="photo"><img src="../assets/img/' + esc(m.file) + '" alt="' + esc(m.ko) + " (" + esc(m.yearLabel) + ', 영인본)" loading="lazy"></span>' +
      '<span class="icard-body"><span class="icard-no">영인본 · ' + esc(m.latin) + "</span>" +
      '<b class="icard-title">' + esc(m.ko) + "</b>" +
      '<span class="icard-meta">' + esc(m.maker) + " · " + esc(m.yearLabel) + " · " + esc(m.size) + "</span></span></div></li>";
  }
  var maps = window.TMECCA_MAPS || [];
  var CTABS = [
    { key: "MAP", label: "고지도", en: "Maps", list: pickCat("MAP", 8).map(itemCard) },
    { key: "BOOK", label: "고서", en: "Books", list: pickCat("BOOK", 8).map(itemCard) },
    { key: "PRINT", label: "판화·인쇄물", en: "Prints", list: pickCat("PRINT", 8).map(itemCard) },
    { key: "OBJECT", label: "기타", en: "Objects", list: pickCat("OBJECT", 8).map(itemCard) },
    { key: "REPLICA", label: "영인본 지도", en: "Replica Maps", list: [1, 7, 9, 12, 16, 5, 3, 10].map(function (id) {
      var m = maps.filter(function (x) { return x.id === id; })[0]; return m ? replicaCard(m) : "";
    }) }
  ];
  $("#colTabs").innerHTML = CTABS.map(function (t, i) {
    return '<button type="button" role="tab" id="ct-' + t.key + '" aria-controls="cp-' + t.key + '" aria-selected="' + (i === 0) + '" tabindex="' + (i ? -1 : 0) + '">' +
      '<span data-en="' + t.en + '">' + t.label + "</span> <small>" + t.list.length + "</small></button>";
  }).join("");
  $("#colPanels").innerHTML = CTABS.map(function (t, i) {
    return '<ul class="igrid" role="tabpanel" id="cp-' + t.key + '" aria-labelledby="ct-' + t.key + '"' + (i ? " hidden" : "") + ">" + t.list.join("") + "</ul>";
  }).join("");
  tabs("#colTabs");

  // C11 기관 제안 사례 (예시 구성)
  var western = function (x) { return !/^[가-힣]/.test(x.title); };
  var SETS = [
    { tag: "고지도 · 전시용", title: "동해 표기 서양 고지도 — Mer de Corée · Mare Orientale", who: "지도·영토 주제 전시를 준비하는 박물관·기념관",
      list: uniqTitles(items.filter(function (x) {
        return x.cat === "MAP" && x.yearNum && x.yearNum < 1900 &&
          /mer de cor|sea of cor|sea of kor|mare di cor|corean sea|동해|한국바다|조선해|mare orientale/i.test(x.title + " " + x.desc);
      }).sort(function (a, b) { return a.yearNum - b.yearNum; })).slice(0, 10) },
    { tag: "판화 · 근대사", title: "개항기·청일전쟁기 판화와 화보", who: "근대사 교육·전시를 기획하는 기념관·대학 박물관",
      list: uniqTitles(items.filter(function (x) { return x.cat === "PRINT" && x.kor && x.yearNum >= 1876 && x.yearNum <= 1910; })
        .sort(byScore)).slice(0, 8).sort(function (a, b) { return a.yearNum - b.yearNum; }) },
    { tag: "고서 · 연구용", title: "서양인이 기록한 조선 — 18–19세기 고서", who: "한국학 자료를 구축하는 대학·국공립 도서관",
      list: uniqTitles(items.filter(function (x) { return x.cat === "BOOK" && x.kor && x.yearNum >= 1700 && x.yearNum < 1910 && western(x); })
        .sort(byScore)).slice(0, 6).sort(function (a, b) { return a.yearNum - b.yearNum; }) }
  ];
  $("#propSets").innerHTML = SETS.filter(function (s) { return s.list.length; }).map(function (s, i) {
    var yrs = s.list.map(function (x) { return x.yearNum; });
    return '<article class="set">' +
      '<div class="set-thumbs">' + s.list.slice(0, 3).map(function (x) {
        return '<button type="button" class="set-th" data-no="' + esc(x.no) + '" aria-label="' + esc(x.title) + ' 자세히">' + photoBox(x, 240) + "</button>";
      }).join("") + "</div>" +
      '<div class="set-text"><span class="set-label">예시 구성 ' + (i + 1) + " · " + esc(s.tag) + "</span>" +
      "<h3>" + esc(s.title) + "</h3>" +
      '<p>대상 예: ' + esc(s.who) + "<br>" + s.list.length + "점 · 제작 연도 " + Math.min.apply(null, yrs) + "–" + Math.max.apply(null, yrs) + " · 감정서 · 출처 기록 · 상태 보고서 포함</p></div>" +
      "</article>";
  }).join("");

  /* ------------------------------------------------------------------
     6. 소장품 상세 창 (검색 · 카드 · 오늘의 한 점에서 공용)
     ------------------------------------------------------------------ */
  var dlg = $("#itemDlg"), dlgBody = $("#dlgBody"), lastFocus = null;
  function descOf(x) {
    var d = (x.desc || "").trim();
    if (!d) return "";
    return d.length > 260 ? d.slice(0, 260) + "…" : d;
  }
  function openItem(no) {
    var x = byNo[no]; if (!x) return;
    lastFocus = document.activeElement;
    dlgBody.innerHTML =
      '<button type="button" class="dlg-x" aria-label="닫기">×</button>' +
      '<div class="dlg-media">' + photoBox(x, 900, true) + "</div>" +
      '<div class="dlg-text"><span class="icard-no">' + esc(CAT[x.cat] || "") + " · Item No. " + esc(x.no) + "</span>" +
      '<h2 id="dlgTitle">' + esc(x.title) + "</h2>" +
      '<dl class="dlg-dl">' + (x.maker ? "<dt>제작</dt><dd>" + esc(x.maker) + "</dd>" : "") +
      "<dt>연도</dt><dd>" + esc(x.year || "미상") + "</dd>" + (x.size ? "<dt>크기</dt><dd>" + esc(x.size) + "</dd>" : "") +
      (x.cond ? "<dt>상태</dt><dd>" + esc(x.cond) + "</dd>" : "") + "<dt>가격</dt><dd>상담으로 안내</dd></dl>" +
      (descOf(x) ? '<p class="dlg-desc">' + esc(descOf(x)) + "</p>" : "") +
      '<div class="dlg-actions"><button type="button" class="btn btn--navy btn--sm" data-ask="' + esc(x.no) + '">이 자료 문의</button>' +
      '<a class="btn btn--line btn--sm" href="../002/index.html">002 아카이브에서 더 찾기</a></div>' +
      '<p class="note">소장품 설명은 소장 목록에 적힌 그대로입니다 (일부만 표시).</p></div>';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    $(".dlg-x", dlg).focus();
  }
  function closeItem() {
    if (dlg.close) dlg.close(); else dlg.removeAttribute("open");
  }
  dlg.addEventListener("close", function () {
    if (lastFocus && lastFocus.focus) { if (lastFocus.id === "q") quietFocus = true; lastFocus.focus(); }
    if (lastFocus && lastFocus.id === "q") setTimeout(function () { quietFocus = false; closePop(); }, 0);
  });
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg || e.target.closest(".dlg-x")) closeItem();
    var ask = e.target.closest("[data-ask]");
    if (ask) { closeItem(); askAbout(byNo[ask.getAttribute("data-ask")]); }
  });
  document.addEventListener("click", function (e) {
    var c = e.target.closest(".icard[data-no], .set-th[data-no], .pick-open[data-no]");
    if (c) openItem(c.getAttribute("data-no"));
  });
  function askAbout(x) {
    var topic = $("#topic"), msg = $("#msg");
    topic.value = "buy";
    msg.value = "문의 자료: Item No. " + x.no + " — " + x.title + (x.year ? " (" + x.year + ")" : "") + "\n";
    location.hash = "#consult";
    $("#consult").scrollIntoView({ behavior: "smooth" });
    setTimeout(function () { $("#org").focus({ preventScroll: true }); }, 400);
  }

  /* ------------------------------------------------------------------
     7. 오늘의 한 점 — 1900년 이전 · 한국 관련 · 사진 있음 30점, 날짜로 시작
     ------------------------------------------------------------------ */
  var PICKS = uniqTitles(items.filter(function (x) {
    return x.yearNum && x.yearNum < 1900 && x.kor && x.img && x.img.length;
  }).sort(byScore)).slice(0, 30);
  var now = new Date();
  var doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  var pickI = PICKS.length ? doy % PICKS.length : 0;
  function renderPick() {
    var x = PICKS[pickI]; if (!x) return;
    $("#pickBody").innerHTML = '<button type="button" class="pick-open" data-no="' + esc(x.no) + '">' + photoBox(x, 640, true) +
      '<span class="pick-cap"><span class="icard-no">' + esc(CAT[x.cat]) + " · " + esc(x.no) + "</span>" +
      "<b>" + esc(x.title) + "</b><span>" + esc(x.year || "") + (x.size ? " · " + esc(x.size) : "") + "</span></span></button>" +
      '<p class="note">날마다 바뀝니다 · 가격은 상담으로</p>';
    $("#pickPos").textContent = (pickI + 1) + " / " + PICKS.length;
  }
  $("#pickPrev").addEventListener("click", function () { pickI = (pickI - 1 + PICKS.length) % PICKS.length; renderPick(); });
  $("#pickNext").addEventListener("click", function () { pickI = (pickI + 1) % PICKS.length; renderPick(); });
  renderPick();

  /* ------------------------------------------------------------------
     8. 통합 검색 — 확장 사이트 · 소장품 · 회사 안내를 묶어 바로 보여 준다
     ------------------------------------------------------------------ */
  var SYN = {
    "지도": ["map", "carte", "karte", "chart", "mappa"], "고지도": ["map", "carte", "karte"], "해도": ["chart"],
    "책": ["book"], "고서": ["book"], "판화": ["print", "woodblock", "ukiyo"], "우키요에": ["ukiyo", "woodblock"],
    "포스터": ["poster"], "엽서": ["postcard", "post card"], "사진": ["photo"], "삐라": ["leaflet", "propaganda"],
    "하멜": ["hamel", "quelpaert"], "조선": ["korea", "corea", "coree", "corée", "chosen", "조선"], "한국": ["korea", "corea", "coree", "corée"],
    "코레아": ["corea", "coree", "corée"], "코리아": ["korea", "corea"], "동해": ["sea of korea", "sea of corea", "mer de cor", "corean sea", "east sea", "mare orientale"],
    "일본": ["japan", "japon", "giappone", "iapon"], "중국": ["china", "chine", "sinarum"], "서울": ["seoul", "keijo", "séoul"], "경성": ["keijo", "seoul"],
    "부산": ["fusan", "busan", "pusan"], "제주": ["quelpaert", "quelpart", "jeju", "cheju"], "청일전쟁": ["sino-japanese", "日清"], "러일전쟁": ["russo-japanese"],
    "전쟁": ["war"], "올림픽": ["olympic"], "도자기": ["ceramic", "porcelain", "celadon"], "연적": ["water dropper"], "지구본": ["globe"], "세계": ["world", "orbis"]
  };
  var CO = [
    { t: "사업분야 · 원본 판매 · 기관 납품 · 해외 구매대행 · 감정", href: "#services", kw: "사업분야 원본 판매 기관 납품 해외 구매대행 감정 자문 전시 기획 services" },
    { t: "진행 절차 5단계 · 제공 서류 (감정서 · 출처 기록 · 상태 보고서)", href: "#process", kw: "절차 서류 감정서 출처 기록 상태 보고서 provenance 계약 배송" },
    { t: "회사 소개 · 연혁 1998–2026", href: "#about", kw: "회사 소개 연혁 티메카 tmecca imcos 1998 1999 뉴저지 history" },
    { t: "언론보도 3건", href: "#press", kw: "언론 보도 kbs 지구본 기증 press" },
    { t: "오피스 · 연희동 매장", href: "#offices", kw: "오피스 서울 뉴저지 매장 연희동 주소 위치 오시는 길 연락처" },
    { t: "상담 신청 · 컬렉션 카탈로그 요청", href: "#consult", kw: "상담 신청 문의 카탈로그 견적 연락 contact catalog" }
  ];
  function terms(tok) { return [tok].concat(SYN[tok] || []); }
  function matchAll(hay, toks) {
    return toks.every(function (t) { return terms(t).some(function (v) { return hay.indexOf(v) >= 0; }); });
  }
  ALL.forEach(function (x) {
    x._h = (x.no + " " + x.title + " " + x.maker + " " + x.year + " " + (CAT[x.cat] || "") + " " + (x.desc || "")).toLowerCase();
  });
  SITES.forEach(function (s) { s._h = (s.n + " " + s.name + " " + s.short + " " + s.one + " " + s.who + " " + s.kw + " " + s.sub).toLowerCase(); });
  CO.forEach(function (c) { c._h = (c.t + " " + c.kw).toLowerCase(); });

  var q = $("#q"), pop = $("#searchPop"), list = $("#searchList"), live = $("#searchLive");
  var opts = [], active = -1;
  var SUGGEST = ["하멜", "동해", "조선 지도", "청일전쟁", "감정", "선물", "경매", "강의", "매장", "카탈로그"];

  function hl(text, toks) {
    var list = toks.filter(Boolean).slice().sort(function (x, y) { return y.length - x.length; })
      .map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); });
    if (!list.length) return esc(text);
    var re = new RegExp("(" + list.join("|") + ")", "ig"), out = "", last = 0, m;
    text = String(text || "");
    while ((m = re.exec(text))) { out += esc(text.slice(last, m.index)) + "<mark>" + esc(m[0]) + "</mark>"; last = m.index + m[0].length; if (!m[0].length) re.lastIndex++; }
    return out + esc(text.slice(last));
  }
  function render() {
    var v = q.value.trim().toLowerCase();
    var html = "", n = 0;
    opts = [];
    if (!v) {
      html = '<div class="sg"><p class="sg-h">추천 검색어</p><div class="sg-chips">' + SUGGEST.map(function (w, i) {
        opts.push({ type: "sug", v: w });
        return '<span role="option" id="so-' + i + '" class="chip" data-i="' + i + '" aria-selected="false">' + esc(w) + "</span>";
      }).join("") + "</div></div>";
      list.innerHTML = html; setActive(-1); return;
    }
    var toks = v.split(/\s+/).filter(Boolean);
    var hlToks = [];
    toks.forEach(function (t) { terms(t).forEach(function (w) { if (hlToks.indexOf(w) < 0) hlToks.push(w); }); });
    var sites = SITES.filter(function (s) { return matchAll(s._h, toks); });
    var cos = CO.filter(function (c) { return matchAll(c._h, toks); });
    var its = ALL.filter(function (x) { return matchAll(x._h, toks); });
    its.sort(function (a, b) {
      var ta = matchAll(a.title.toLowerCase(), toks) ? 0 : 1, tb = matchAll(b.title.toLowerCase(), toks) ? 0 : 1;
      return ta - tb || byScore(a, b);
    });
    function group(title, count, rows) {
      if (!rows.length) return "";
      return '<div class="sg" role="group" aria-label="' + title + '"><p class="sg-h" aria-hidden="true">' + title + " <b>" + count + "</b></p>" + rows.join("") + "</div>";
    }
    html += group("확장 사이트", sites.length, sites.slice(0, 6).map(function (s) {
      var i = opts.push({ type: "site", s: s }) - 1;
      return '<div role="option" id="so-' + i + '" data-i="' + i + '" class="sr sr--site" aria-selected="false">' + icon(s, 16) +
        '<span class="sr-main"><b>' + s.n + " " + hl(s.name, hlToks) + "</b><small>" + hl(s.one, hlToks) + "</small></span>" +
        '<span class="sr-side">' + esc(s.host) + "</span></div>";
    }));
    html += group("소장품", its.length + "점", its.slice(0, 6).map(function (x) {
      var i = opts.push({ type: "item", x: x }) - 1;
      return '<div role="option" id="so-' + i + '" data-i="' + i + '" class="sr sr--item" aria-selected="false">' +
        '<span class="sr-cat">' + esc(CAT_S[x.cat]) + "</span>" +
        '<span class="sr-main"><b>' + hl(x.title, hlToks) + "</b><small>" + hl([x.maker, x.year].filter(Boolean).join(" · ").slice(0, 90), hlToks) + "</small></span>" +
        '<span class="sr-side">' + hl(x.no, hlToks) + "</span></div>";
    }));
    if (its.length > 6) {
      var i2 = opts.push({ type: "more" }) - 1;
      html += '<div role="option" id="so-' + i2 + '" data-i="' + i2 + '" class="sr sr--more" aria-selected="false">소장품 ' + fmt(its.length) + "점 모두 보기 → 002 TJKIM ARCHIVE (9,136점 전체 탐색)</div>";
    }
    html += group("회사 안내", cos.length, cos.map(function (c) {
      var i = opts.push({ type: "co", c: c }) - 1;
      return '<div role="option" id="so-' + i + '" data-i="' + i + '" class="sr sr--co" aria-selected="false"><span class="sr-cat sr-cat--co">회사</span><span class="sr-main"><b>' + hl(c.t, hlToks) + "</b></span></div>";
    }));
    n = sites.length + its.length + cos.length;
    if (!n) html = '<p class="sr-none">“' + esc(q.value.trim()) + '” 에 맞는 결과가 없습니다. 영어 제목도 찾아보세요 (예: Corea, Hamel). <a href="#consult">상담으로 문의 →</a></p>';
    list.innerHTML = html;
    live.textContent = n ? "확장 사이트 " + sites.length + "곳, 소장품 " + its.length + "점, 회사 안내 " + cos.length + "건" : "결과 없음";
    setActive(opts.length ? 0 : -1);
  }
  function setActive(i) {
    active = i;
    $$("[role=option]", list).forEach(function (el) {
      var on = +el.getAttribute("data-i") === i;
      el.setAttribute("aria-selected", String(on));
      el.classList.toggle("is-active", on);
      if (on) el.scrollIntoView({ block: "nearest" });
    });
    if (i >= 0) q.setAttribute("aria-activedescendant", "so-" + i); else q.removeAttribute("aria-activedescendant");
  }
  function openPop() { pop.hidden = false; q.setAttribute("aria-expanded", "true"); }
  function closePop() { pop.hidden = true; q.setAttribute("aria-expanded", "false"); setActive(-1); }
  function choose(i) {
    var o = opts[i]; if (!o) return;
    if (o.type === "sug") { q.value = o.v; render(); q.focus(); return; }
    closePop();
    if (o.type === "site") location.href = o.s.url;
    else if (o.type === "item") openItem(o.x.no);
    else if (o.type === "more") location.href = "../002/index.html";
    else if (o.type === "co") { location.hash = o.c.href; }
  }
  var quietFocus = false; // 상세 창을 닫고 검색칸으로 초점이 돌아올 때는 결과를 다시 펼치지 않는다
  q.addEventListener("focus", function () { if (quietFocus) { quietFocus = false; return; } render(); openPop(); });
  q.addEventListener("input", function () { render(); openPop(); });
  q.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); openPop(); setActive(Math.min(active + 1, opts.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(Math.max(active - 1, 0)); }
    else if (e.key === "Escape") { if (!pop.hidden) { e.preventDefault(); closePop(); } else q.value = ""; }
    else if (e.key === "Enter") { if (active >= 0 && !pop.hidden) { e.preventDefault(); choose(active); } }
  });
  $("#searchForm").addEventListener("submit", function (e) { e.preventDefault(); render(); openPop(); if (opts.length && active < 0) setActive(0); });
  list.addEventListener("mousedown", function (e) { e.preventDefault(); });
  list.addEventListener("click", function (e) {
    var o = e.target.closest("[role=option]"); if (o) choose(+o.getAttribute("data-i"));
  });
  document.addEventListener("click", function (e) { if (!e.target.closest("#search")) closePop(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !(dlg.open)) { e.preventDefault(); q.focus(); }
  });

  /* ------------------------------------------------------------------
     9. 연결 구조 (C17 ③) — 묶음 열 + 이어지는 길(각 기획서에 적힌 연결)
     ------------------------------------------------------------------ */
  var GROUPS = [
    // 이어지는 길이 가장 많이 모이는 "사고 싶어요"를 가운데 두어 선이 덜 엉키게 한다
    { key: "visit", label: "매장·체험" }, { key: "learn", label: "배우고 싶어요" }, { key: "buy", label: "사고 싶어요" },
    { key: "consign", label: "맡기고 싶어요" }, { key: "org", label: "기관·기업" }, { key: "abroad", label: "해외" }
  ];
  var HANDOFFS = [
    ["011", "018", "감정 뒤 팔고 싶으면 위탁으로"],
    ["011", "010", "감정한 물건을 월간 경매에"],
    ["018", "010", "위탁품을 경매에 출품"],
    ["023", "018", "판매 대행이 쓰는 채널 중 하나"],
    ["006", "001", "지도를 직접 보고 싶다면 수집가 방문 예약"],
    ["006", "007", "학교용 수업 자료"],
    ["001", "005", "이야기 끝에 입문 상점으로"],
    ["014", "009", "이번 호 물건의 프린트"],
    ["014", "016", "비슷한 물건이 든 상자"],
    ["016", "005", "구독자가 상점에서 더 고르기"],
    ["025", "007", "강의를 학교 출강 수업으로"],
    ["015", "008", "책에 쓴 사진은 사용권 상담으로"],
    ["002", "008", "아카이브 상세에 “이미지 사용권” 단추"],
    ["017", "004", "촬영 소품 · 원본 대여"],
    ["019", "009", "대표 진품 + 복제 프린트 섞기"],
    ["012", "009", "답사 기념 지도 인쇄본"],
    ["026", "012", "AR 코스는 답사 코스와 같은 지도"],
    ["021", "022", "매장에서 쓰는 포장 · 굿즈"],
    ["021", "005", "입문 · 선물 손님을 상점으로"],
    ["020", "010", "해외 응찰 열기 (3단계)"]
  ];
  $("#smapCols").innerHTML = GROUPS.map(function (g) {
    var ss = SITES.filter(function (s) { return s.g === g.key; });
    return '<div class="smap-col" data-g="' + g.key + '"><p class="smap-gh">' + g.label + " <small>" + ss.length + "</small></p><ul>" +
      ss.map(function (s) {
        return '<li><a class="node" href="' + s.url + '" data-node="' + s.n + '" style="--c:' + s.color + '"><span class="dot" aria-hidden="true"></span>' +
          '<b>' + s.n + "</b> " + esc(s.short) + (s.internal ? " <i>내부</i>" : "") + "</a></li>";
      }).join("") + "</ul></div>";
  }).join("");
  $("#handoffs").innerHTML = HANDOFFS.map(function (h) {
    var a = byN[h[0]], b = byN[h[1]];
    return '<li data-from="' + a.n + '" data-to="' + b.n + '"><a href="' + a.url + '" style="--c:' + a.color + '">' + a.n + " " + esc(a.short) + "</a>" +
      '<span class="ho-arrow" aria-label="에서">→</span><a href="' + b.url + '" style="--c:' + b.color + '">' + b.n + " " + esc(b.short) + "</a>" +
      "<small>" + esc(h[2]) + "</small></li>";
  }).join("");

  var smap = $("#smap"), svg = $("#smapSvg"), NS = "http://www.w3.org/2000/svg";
  function drawMap() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var box = smap.getBoundingClientRect();
    if (window.innerWidth < 900) return; // 휴대폰 · 좁은 화면은 목록으로
    svg.setAttribute("width", box.width); svg.setAttribute("height", box.height);
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    var rel = function (el) { var r = el.getBoundingClientRect(); return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, cx: (r.left + r.right) / 2 - box.left, cy: (r.top + r.bottom) / 2 - box.top }; };
    var hub = rel($("#smapHub"));
    var busY = hub.b + 22;
    function path(d, cls, attrs) {
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", d); p.setAttribute("class", cls);
      for (var k in attrs || {}) p.setAttribute(k, attrs[k]);
      svg.appendChild(p); return p;
    }
    // 포털 → 묶음 머리 (나무 모양)
    var heads = $$(".smap-gh", smap).map(rel);
    path("M" + hub.cx + " " + hub.b + " V" + busY, "trunk");
    path("M" + heads[0].cx + " " + busY + " H" + heads[heads.length - 1].cx, "trunk");
    heads.forEach(function (h) { path("M" + h.cx + " " + busY + " V" + (h.t - 2), "trunk"); });
    // 이어지는 길
    var defs = document.createElementNS(NS, "defs");
    defs.innerHTML = '<marker id="arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill="#B08D57"/></marker>' +
      '<marker id="arrOn" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill="#8A6D3F"/></marker>';
    svg.appendChild(defs);
    HANDOFFS.forEach(function (h) {
      var A = smap.querySelector('[data-node="' + h[0] + '"]'), B = smap.querySelector('[data-node="' + h[1] + '"]');
      if (!A || !B) return;
      var a = rel(A), b = rel(B), d;
      if (Math.abs(a.cx - b.cx) < 20) { // 같은 열: 오른쪽으로 둥글게
        var x = Math.max(a.r, b.r) + 4, bend = 26 + Math.abs(a.cy - b.cy) * 0.15;
        d = "M" + a.r + " " + a.cy + " C" + (x + bend) + " " + a.cy + " " + (x + bend) + " " + b.cy + " " + (b.r + 2) + " " + b.cy;
      } else {
        var right = b.cx > a.cx;
        var sx = right ? a.r : a.l, ex = right ? b.l - 2 : b.r + 2, dx = Math.abs(ex - sx) * 0.45;
        d = "M" + sx + " " + a.cy + " C" + (sx + (right ? dx : -dx)) + " " + a.cy + " " + (ex - (right ? dx : -dx)) + " " + b.cy + " " + ex + " " + b.cy;
      }
      path(d, "hand", { "data-from": h[0], "data-to": h[1], "marker-end": "url(#arr)" });
    });
  }
  function focusNode(n) {
    smap.classList.toggle("is-focus", !!n);
    $$("path.hand", svg).forEach(function (p) {
      var on = n && (p.getAttribute("data-from") === n || p.getAttribute("data-to") === n);
      p.classList.toggle("on", !!on);
      p.setAttribute("marker-end", on ? "url(#arrOn)" : "url(#arr)");
    });
    var linked = {};
    if (n) HANDOFFS.forEach(function (h) { if (h[0] === n) linked[h[1]] = 1; if (h[1] === n) linked[h[0]] = 1; });
    $$(".node", smap).forEach(function (el) {
      var k = el.getAttribute("data-node");
      el.classList.toggle("is-on", k === n);
      el.classList.toggle("is-linked", !!linked[k]);
    });
    $$("#handoffs li").forEach(function (li) {
      li.classList.toggle("is-on", !!n && (li.getAttribute("data-from") === n || li.getAttribute("data-to") === n));
    });
  }
  smap.addEventListener("mouseover", function (e) { var a = e.target.closest(".node"); focusNode(a ? a.getAttribute("data-node") : null); });
  smap.addEventListener("mouseleave", function () { focusNode(null); });
  smap.addEventListener("focusin", function (e) { var a = e.target.closest(".node"); if (a) focusNode(a.getAttribute("data-node")); });
  smap.addEventListener("focusout", function () { focusNode(null); });
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(drawMap, 120); });
  window.addEventListener("load", drawMap);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawMap);
  drawMap();

  /* 10. 바닥글 패밀리 사이트 */
  var fam = $("#familySel");
  fam.innerHTML = '<option value="">확장 사이트 선택</option>' + GROUPS.map(function (g) {
    return '<optgroup label="' + g.label + '">' + SITES.filter(function (s) { return s.g === g.key; }).map(function (s) {
      return '<option value="' + s.url + '">' + s.n + " " + esc(s.name) + "</option>";
    }).join("") + "</optgroup>";
  }).join("");
  $("#familyGo").addEventListener("click", function () { if (fam.value) location.href = fam.value; else fam.focus(); });

  /* 11. KOR | ENG — data-en 이 있는 머리글 · 제목 · 버튼 */
  var i18n = $$("[data-en]");
  i18n.forEach(function (el) { el.setAttribute("data-ko", el.innerHTML); });
  function setLang(lang) {
    document.documentElement.lang = lang;
    i18n.forEach(function (el) { el.innerHTML = lang === "en" ? el.getAttribute("data-en") : el.getAttribute("data-ko"); });
    $$(".lang-toggle button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    curLang = lang; setPlaceholder();
    setTimeout(drawMap, 50);
  }
  $$(".lang-toggle button").forEach(function (b) { b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); }); });

  var curLang = "ko", narrow = window.matchMedia("(max-width: 640px)");
  function setPlaceholder() {
    q.placeholder = curLang === "en" ? (narrow.matches ? "Search collection & sites" : "Search the collection and extension sites (e.g. Hamel, Corea)")
      : (narrow.matches ? "소장품 · 확장 사이트 검색" : "소장품 · 확장 사이트 통합 검색 (예: 하멜, 동해, 감정, 선물)");
  }
  if (narrow.addEventListener) narrow.addEventListener("change", setPlaceholder);
  setPlaceholder();

  /* 12. 휴대폰 메뉴 */
  var menuBtn = $(".menu-btn"), nav = $("#mainNav");
  menuBtn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); menuBtn.setAttribute("aria-label", "메뉴 열기"); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); menuBtn.focus(); }
  });

  /* 13. 카탈로그 요청 → 관심 분야 미리 선택 (C16) */
  $$("[data-catalog]").forEach(function (a) {
    a.addEventListener("click", function () { $("#topic").value = "catalog"; });
  });

  /* 14. 상담 폼 — 검증 후 확인 화면 (전송 없음) */
  var form = $("#consultForm"), cbox = $("#confirmBox"), clist = $("#confirmList");
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var bad = null;
    ["org", "person", "email", "topic", "agree"].forEach(function (name) {
      var el = form.elements[name];
      var invalid = el.type === "checkbox" ? !el.checked : (!el.value.trim() || (name === "email" && !emailOk(el.value.trim())));
      el.closest(".field").classList.toggle("invalid", invalid);
      el.setAttribute("aria-invalid", String(invalid));
      if (invalid && !bad) bad = el;
    });
    if (bad) { bad.focus(); return; }
    var sel = form.elements.topic;
    var rows = [["기관명", form.elements.org.value], ["담당자", form.elements.person.value], ["이메일", form.elements.email.value],
      ["전화", form.elements.phone.value || "—"], ["관심 분야", sel.options[sel.selectedIndex].text], ["내용", form.elements.msg.value || "—"]];
    clist.innerHTML = rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(String(r[1]).trim()) + "</dd>"; }).join("");
    form.hidden = true;
    cbox.classList.add("show");
    cbox.focus();
  });
  form.addEventListener("input", function (e) {
    var f = e.target.closest(".field");
    if (f) { f.classList.remove("invalid"); e.target.removeAttribute("aria-invalid"); }
  });
  form.addEventListener("change", function (e) {
    var f = e.target.closest(".field");
    if (f) f.classList.remove("invalid");
  });
  $("#resetForm").addEventListener("click", function () {
    form.reset(); cbox.classList.remove("show"); form.hidden = false; $("#org").focus();
  });
})();
