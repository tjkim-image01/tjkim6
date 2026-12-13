/* 기획안 012 · 옛 지도 따라 걷기 — 샘플 동작
   데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS) 에서 실제 있는 지도만 품번으로 꺼낸다.
   일정 · 남은 자리 · 참가비는 모두 "예시". 예약 · 문의는 이 브라우저(localStorage)에만 저장, 전송 없음. */
(function () {
  'use strict';

  var ITEMS = {};
  (window.TJ_PHOTO_ITEMS || []).forEach(function (it) { ITEMS[it.no] = it; });

  var PRINT_PRICE = 15000;     // 기념 지도 인쇄본 (009 연계) — 예시
  var MAX_SEATS = 15;          // 1회 최대 인원 — 예시
  var MAX_PERSONAL = 6;        // 개인 예약 1건 최대 인원, 넘으면 단체 문의

  /* ---------- 코스 (소장품에 실제 있는 지도만) ---------- */
  var COURSES = [
    {
      code: 'A', city: '서울', region: 'metro', title: '경성시가도 들고 옛 도심 걷기',
      lead: '1920년대 조선총독부가 펴낸 시가도 두 판을 들고, 서울 옛 도심의 큰길과 물길을 따라 걷습니다.',
      maps: [
        { no: 'AMKC240404035', role: '들고 걷는 지도' },
        { no: 'AMKC250605782', role: '비교용 (3년 앞선 판)' },
        { no: 'AMKC230705120', role: '참고 · 영인본' }
      ],
      rule: { kind: 'weekly', dow: 6, time: '10:00' }, ruleText: '매주 토요일 10:00',
      level: 2, hours: '3시간', km: '약 5km', price: 35000,
      steps: [
        ['집결 · 복제 지도 받기', '참가자마다 경성시가도(1928) A3 복제본 1장과 연필을 받습니다.'],
        ['지도 방향 맞추기', '지도에 그려진 산과 물길로 북쪽을 찾고, 지금 서 있는 곳과 맞춰 봅니다.'],
        ['지도 속 큰길 따라 걷기', '해설사가 지도에 적힌 표기와 기호를 읽어 줍니다. 그대로 남은 길과 사라진 길을 견줍니다.'],
        ['1925년판과 나란히 보기', '3년 먼저 나온 판(AMKC250605782)을 함께 펼쳐, 두 판 사이에 달라진 곳이 있는지 찾아봅니다.'],
        ['마무리 · 내 지도에 그리기', '오늘 걸은 길을 복제 지도 위에 연필로 그려 가져갑니다.']
      ],
      look: ['지도 가장자리의 제목 · 축척 · 펴낸 곳 표기', '산 · 물길 · 큰길처럼 지금도 기준이 되는 것', '지도에는 있는데 지금은 찾기 어려운 것'],
      sketch: 'seoul'
    },
    {
      code: 'B', city: '부산', region: 'south', title: '부산시가전도로 걷는 항구',
      lead: '1911년 부산에서 펴낸 조선전지도 뒷면의 「부산시가전도」와 영국 해군 해도를 함께 들고 항구 쪽을 걷습니다.',
      maps: [
        { no: 'AMKC211125135', role: '들고 걷는 지도' },
        { no: 'AMKC240613063', role: '참고 · 바다 쪽 해도' }
      ],
      rule: { kind: 'nth', dow: 0, nth: [2, 4], time: '10:00' }, ruleText: '둘째 · 넷째 일요일 10:00',
      level: 2, hours: '2시간 30분', km: '약 4km', price: 35000,
      steps: [
        ['집결 · 복제 지도 받기', '조선전지도 뒷면의 부산시가전도를 A3로 옮긴 복제본을 받습니다.'],
        ['바다와 땅의 경계 찾기', '지도에 그려진 해안선과 지금의 바닷가를 견주어 봅니다.'],
        ['해도의 숫자 · 기호 읽기', '해도(AMKC240613063)에 적힌 숫자와 기호가 무엇을 뜻하는지 해설사와 함께 읽습니다.'],
        ['언덕길 오르기', '오르막 구간이 있어요. 지도에서 높은 곳을 먼저 짐작해 보고 걸어 봅니다.'],
        ['마무리 · 내 지도에 그리기', '오늘 걸은 길을 지도 위에 그리고, 지도 뒷면의 다른 정보도 살펴봅니다.']
      ],
      look: ['지도 뒷면에 함께 실린 정보 (데이터 설명: 수산물 정보 기입)', '해안선 · 부두처럼 물가에 그려진 것', '해도와 시가도가 같은 곳을 어떻게 다르게 그렸는지'],
      sketch: 'busan'
    },
    {
      code: 'C', city: '수원', region: 'metro', title: '1937년 지형도로 걷는 수원',
      lead: '조선총독부 · 육지측량부의 수원 지형도(1937)를 들고, 등고선을 읽으며 걷습니다.',
      maps: [
        { no: 'AMKC231012153', role: '들고 걷는 지도' }
      ],
      rule: { kind: 'nth', dow: 6, nth: [1, 3], time: '14:00' }, ruleText: '첫째 · 셋째 토요일 14:00',
      level: 2, hours: '2시간 30분', km: '약 4km', price: 30000,
      steps: [
        ['집결 · 복제 지도 받기', '수원 지형도 A3 복제본과 등고선 읽는 법 카드를 받습니다.'],
        ['등고선 읽기', '선이 촘촘하면 가파르고 넓으면 완만해요. 오르막을 지도에서 먼저 맞혀 봅니다.'],
        ['지도 속 길 · 철길 기호 찾기', '지도 제목에 적힌 "철도보입(철도를 보충해 넣음)"이 지도에서 어떻게 보이는지 찾아봅니다.'],
        ['지금 풍경과 견주기', '지도의 기호 하나를 골라 지금 그 자리에서 무엇이 보이는지 적어 봅니다.'],
        ['마무리 · 내 지도에 그리기', '오늘 걸은 길과 오르막을 지도 위에 표시합니다.']
      ],
      look: ['지도 제목에 적힌 측도 · 수정 연도', '등고선 간격 (가파른 곳 · 완만한 곳)', '길 · 철길 · 물길 기호'],
      sketch: 'suwon'
    },
    {
      code: 'D', city: '경주', region: 'south', title: '경주도회 펼치고 걷기',
      lead: '1929년 조선총독부철도국이 펴낸 접이식 그림지도 「경주도회」를 펼쳐 들고 천천히 걷습니다.',
      maps: [
        { no: 'AMKC260419019F', role: '들고 걷는 지도' }
      ],
      rule: { kind: 'last', dows: [6, 0], time: '10:00' }, ruleText: '마지막 주 토 · 일 10:00',
      level: 1, hours: '2시간', km: '약 3km', price: 30000,
      steps: [
        ['집결 · 복제 지도 받기', '길게 펼쳐지는 접이식 지도(펼치면 약 98cm)를 걷기 좋게 나눈 복제본을 받습니다.'],
        ['그림지도 보는 법', '실측 지도와 달리 그림으로 그린 지도예요. 무엇을 크게, 무엇을 작게 그렸는지 봅니다.'],
        ['평지 걷기', '오르막이 적은 쉬운 길이에요. 아이와 함께 걷기 좋습니다 (예시).'],
        ['그림 속 풍경 찾기', '지도에 그려진 풍경 하나를 골라 지금의 풍경과 견줍니다.'],
        ['마무리 · 내 지도에 그리기', '오늘 걸은 길을 그림지도 위에 그려 넣습니다.']
      ],
      look: ['펴낸 곳(철도국)과 펴낸 해', '그림으로 크게 강조한 것', '지도에 그려진 길과 탈것'],
      sketch: 'gyeongju'
    }
  ];
  var BY_CODE = {};
  COURSES.forEach(function (c) { BY_CODE[c.code] = c; });
  var LEVEL = { 1: '쉬움', 2: '보통', 3: '조금 힘듦' };

  /* ---------- 작은 도구 ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtDate(s) { var d = new Date(s + 'T00:00:00'); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; }
  function load(k, def) { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 시안은 계속 */ } }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 3200); }

  var TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);

  /* ---------- 사진 (실패하면 글자 카드, 제목은 넣지 않음 → 제목 두 번 안 나옴) ---------- */
  TJPhoto.onMissing = function (img) {
    var fig = img.closest('.ph');
    var box = document.createElement('div');
    box.className = 'ph-missing';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', '사진을 불러오지 못함');
    box.innerHTML = '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M10 60c20-18 32 6 50-12s32-8 50-22" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10 70c22-16 34 4 52-12s30-6 48-18" fill="none" stroke="currentColor" stroke-width="1" opacity=".6"/><path d="M10 48c18-14 30 4 46-10s34-10 54-20" fill="none" stroke="currentColor" stroke-width="1" opacity=".4"/></svg>' +
      '<span>지도 사진 준비 중</span>' + (fig && fig.dataset.no ? '<small>' + esc(fig.dataset.no) + '</small>' : '');
    img.replaceWith(box);
    if (fig) fig.classList.add('is-missing');
  };
  function photo(no, idx, w, cls, eager) {
    var it = ITEMS[no];
    var id = it && it.img && it.img[idx || 0];
    if (!id) return '<figure class="ph is-missing ' + (cls || '') + '" data-no="' + esc(no) + '"><div class="ph-missing"><span>지도 사진 준비 중</span><small>' + esc(no) + '</small></div></figure>';
    return '<figure class="ph ' + (cls || '') + '" data-no="' + esc(no) + '">' +
      TJPhoto.tag(id, { w: w || 600, alt: (it.title || '') + ' — 소장품 사진', eager: !!eager }) + '</figure>';
  }
  function shortTitle(it) { return it ? it.title.replace(/\s*\(.*$/, '').replace(/^Reproduction:\s*/, '') : ''; }

  /* ---------- 일정 (예시) ---------- */
  function sessionsInMonth(course, y, m) {
    var out = [], r = course.rule;
    var days = new Date(y, m + 1, 0).getDate();
    for (var d = 1; d <= days; d++) {
      var dt = new Date(y, m, d), dow = dt.getDay(), ok = false;
      if (r.kind === 'weekly') ok = dow === r.dow;
      else if (r.kind === 'nth') ok = dow === r.dow && r.nth.indexOf(Math.ceil(d / 7)) >= 0;
      else if (r.kind === 'last') {
        // 그 달의 마지막 토요일과 바로 다음 날(일요일, 같은 달일 때)
        var lastSat = days; while (new Date(y, m, lastSat).getDay() !== 6) lastSat--;
        ok = d === lastSat || (d === lastSat + 1);
      }
      if (ok) out.push({ code: course.code, date: ymd(dt), time: r.time });
    }
    return out;
  }
  var BOOK_KEY = 'tj012-bookings', INQ_KEY = 'tj012-inquiries';
  function myBookings() { return load(BOOK_KEY, []); }
  function seatsLeft(s) {
    var base = [0, 2, 3, 5, 6, 8, 9, 11, 12, 14][hash(s.code + s.date) % 10];
    if (hash(s.date + s.code + 'x') % 7 === 0) base = 0; // 가끔 마감
    var mine = myBookings().filter(function (b) { return b.code === s.code && b.date === s.date; })
      .reduce(function (a, b) { return a + b.people; }, 0);
    return Math.max(0, Math.min(MAX_SEATS, base) - mine);
  }
  function isPast(s) { return new Date(s.date + 'T00:00:00') < TODAY; }
  function nextSession(course) {
    var base = TODAY.getFullYear() * 12 + TODAY.getMonth();
    for (var k = 0; k < 4; k++) {
      var n = base + k, list = sessionsInMonth(course, Math.floor(n / 12), n % 12);
      for (var i = 0; i < list.length; i++) if (!isPast(list[i]) && seatsLeft(list[i]) > 0) return list[i];
    }
    return null;
  }

  /* ---------- 손그림 약도 (모식도 — 실제 위치 · 거리와 다름) ---------- */
  var SK = {
    paper: '#FBF8F0', ink: '#1E2733', blue: '#3A6EA5', route: '#E0803A', soft: '#C9D6E4', green: '#9DB39A'
  };
  function stop(x, y, n) {
    return '<g class="sk-stop" data-step="' + n + '"><circle cx="' + x + '" cy="' + y + '" r="11" fill="' + SK.paper + '" stroke="' + SK.route + '" stroke-width="2.4"/>' +
      '<text x="' + x + '" y="' + (y + 4.5) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + SK.ink + '">' + n + '</text></g>';
  }
  function label(x, y, t, opt) {
    opt = opt || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (opt.size || 12) + '" fill="' + (opt.fill || SK.ink) + '" ' + (opt.anchor ? 'text-anchor="' + opt.anchor + '" ' : '') + 'class="sk-label">' + t + '</text>';
  }
  function compass(x, y) {
    return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 -16 L6 6 L0 2 L-6 6 Z" fill="' + SK.ink + '"/><text x="0" y="-21" text-anchor="middle" font-size="11" font-weight="700" fill="' + SK.ink + '">N</text></g>';
  }
  function mountain(x, y, s) { s = s || 1; return '<path d="M' + (x - 26 * s) + ' ' + y + ' L' + x + ' ' + (y - 30 * s) + ' L' + (x + 26 * s) + ' ' + y + '" fill="none" stroke="' + SK.ink + '" stroke-width="1.8" stroke-linejoin="round"/><path d="M' + (x - 9 * s) + ' ' + (y - 19 * s) + ' l9 6 l8 -7" fill="none" stroke="' + SK.ink + '" stroke-width="1.2"/>'; }
  function sketchSVG(kind) {
    var g = '';
    var route, stops;
    if (kind === 'seoul') {
      g += mountain(110, 70) + mountain(160, 60, 1.3) + mountain(215, 72) + label(160, 90, '북쪽 산', { anchor: 'middle' });
      g += '<path d="M20 170 C90 160 140 182 210 170 S330 160 390 176" fill="none" stroke="' + SK.blue + '" stroke-width="5" stroke-linecap="round" opacity=".75"/>' + label(330, 158, '물길', { fill: SK.blue });
      g += '<path d="M30 220 H380 M60 120 H360 M140 105 V280 M270 110 V280" stroke="' + SK.soft + '" stroke-width="9" stroke-linecap="round" fill="none"/>' + label(46, 238, '큰길') + label(282, 270, '큰길');
      route = 'M80 255 C110 225 130 210 150 190 S175 140 205 130 S275 140 290 175 S300 230 250 250';
      stops = [[80, 255], [150, 190], [205, 130], [290, 175], [250, 250]];
    } else if (kind === 'busan') {
      g += '<path d="M230 300 C240 250 270 230 300 200 S360 150 400 140 V300 Z" fill="' + SK.soft + '" opacity=".7"/>';
      g += '<path d="M230 300 C240 250 270 230 300 200 S360 150 400 140" fill="none" stroke="' + SK.blue + '" stroke-width="3"/>' + label(340, 250, '바다', { fill: SK.blue, size: 14 });
      g += '<rect x="292" y="196" width="46" height="12" transform="rotate(-28 292 196)" fill="none" stroke="' + SK.ink + '" stroke-width="1.6"/><rect x="325" y="170" width="40" height="11" transform="rotate(-28 325 170)" fill="none" stroke="' + SK.ink + '" stroke-width="1.6"/>' + label(352, 196, '부두');
      for (var i = 0; i < 4; i++) g += '<ellipse cx="110" cy="95" rx="' + (80 - i * 18) + '" ry="' + (48 - i * 11) + '" fill="none" stroke="' + SK.green + '" stroke-width="1.4"/>';
      g += label(110, 100, '언덕', { anchor: 'middle' });
      g += '<path d="M20 230 C120 220 200 210 290 160" stroke="' + SK.soft + '" stroke-width="9" stroke-linecap="round" fill="none"/>' + label(40, 250, '큰길');
      route = 'M60 265 C100 240 150 225 190 205 S240 160 200 120 S120 120 120 150 S200 200 270 215';
      stops = [[60, 265], [190, 205], [200, 120], [120, 150], [270, 215]];
    } else if (kind === 'suwon') {
      for (var j = 0; j < 5; j++) g += '<path d="M' + (200 - j * 16) + ' 40 C' + (300 - j * 10) + ' ' + (40 + j * 8) + ' ' + (330 - j * 6) + ' ' + (140 + j * 12) + ' ' + (220 + j * 6) + ' ' + (150 + j * 14) + ' S' + (140 - j * 14) + ' ' + (70 + j * 6) + ' ' + (200 - j * 16) + ' 40Z" fill="none" stroke="' + SK.green + '" stroke-width="1.3"/>';
      g += label(240, 98, '언덕', { anchor: 'middle' });
      g += '<path d="M20 250 C120 230 220 250 390 210" stroke="' + SK.soft + '" stroke-width="9" stroke-linecap="round" fill="none"/>' + label(30, 270, '큰길');
      g += '<path d="M40 40 L60 300" stroke="' + SK.ink + '" stroke-width="3" fill="none"/><path d="M40 40 L60 300" stroke="' + SK.paper + '" stroke-width="1.6" stroke-dasharray="8 8" fill="none"/>' + label(68, 60, '철길');
      g += '<path d="M330 30 C320 100 350 160 330 300" stroke="' + SK.blue + '" stroke-width="4" fill="none" opacity=".7"/>' + label(338, 290, '물길', { fill: SK.blue });
      route = 'M110 240 C140 200 160 180 170 150 S220 80 270 110 S300 190 250 230';
      stops = [[110, 240], [170, 150], [230, 88], [290, 160], [250, 230]];
    } else {
      for (var k = 0; k < 5; k++) { var cx = 90 + k * 60, cy = 90 + (k % 2) * 30; g += '<path d="M' + (cx - 22) + ' ' + cy + ' Q' + cx + ' ' + (cy - 26) + ' ' + (cx + 22) + ' ' + cy + '" fill="' + SK.green + '" opacity=".45" stroke="' + SK.ink + '" stroke-width="1.2"/>'; }
      g += label(210, 150, '낮은 언덕', { anchor: 'middle' });
      for (var f = 0; f < 6; f++) g += '<path d="M' + (40 + f * 14) + ' 190 v60" stroke="' + SK.green + '" stroke-width="1" opacity=".7"/>';
      g += label(56, 272, '들');
      g += '<path d="M10 300 C120 260 200 280 260 230 S360 200 400 210" stroke="' + SK.blue + '" stroke-width="5" fill="none" opacity=".7"/>' + label(330, 230, '물길', { fill: SK.blue });
      g += '<path d="M150 30 V300" stroke="' + SK.soft + '" stroke-width="9" stroke-linecap="round"/>' + label(158, 50, '큰길');
      route = 'M150 250 C170 220 190 210 220 200 S300 170 300 130 S240 80 200 110 S150 160 150 190';
      stops = [[150, 250], [220, 200], [300, 130], [200, 110], [150, 190]];
    }
    var stopSvg = stops.map(function (p, i) { return stop(p[0], p[1], i + 1); }).join('');
    return '<svg class="sketch" viewBox="0 0 400 300" role="img" aria-label="손그림 약도: 산 · 물길 · 큰길과 걷는 순서 1~5 (실제 위치와 다름)">' +
      '<rect width="400" height="300" fill="' + SK.paper + '"/>' + g +
      '<path class="sk-route" d="' + route + '" fill="none" stroke="' + SK.route + '" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="2 7"/>' +
      stopSvg + compass(370, 46) +
      '<text x="12" y="290" font-size="10" fill="#6B7684">모식도 · 축척 없음</text></svg>';
  }

  /* ---------- 화면: 홈 (코스 목록) ---------- */
  var filter = 'all';
  function levelIcons(n) {
    var s = '';
    for (var i = 1; i <= 3; i++) s += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return '<span class="lv" aria-label="난이도 ' + LEVEL[n] + '">' + s + '<b>' + LEVEL[n] + '</b></span>';
  }
  function courseCard(c) {
    var main = ITEMS[c.maps[0].no];
    var nx = nextSession(c);
    var seats = nx ? seatsLeft(nx) : 0;
    return '<article class="c-card" data-code="' + c.code + '">' +
      '<a class="c-photo" href="#/course/' + c.code + '" tabindex="-1" aria-hidden="true">' + photo(c.maps[0].no, 0, 640) +
      '<span class="code-badge">' + c.code + '</span></a>' +
      '<div class="c-body">' +
      '<p class="c-city">' + esc(c.city) + ' · <span class="mono">' + esc(c.maps[0].no) + '</span></p>' +
      '<h3><a href="#/course/' + c.code + '">' + esc(c.title) + '</a></h3>' +
      '<p class="c-map">들고 걷는 지도: ' + esc(shortTitle(main)) + ' (' + esc(main ? main.year.replace(/\s*\(.*\)/, '') : '') + ')</p>' +
      '<dl class="c-facts">' +
      '<div><dt>일정</dt><dd>' + esc(c.ruleText) + '</dd></div>' +
      '<div><dt>시간</dt><dd class="mono">' + esc(c.hours) + '</dd></div>' +
      '<div><dt>거리</dt><dd class="mono">' + esc(c.km) + '</dd></div>' +
      '<div><dt>난이도</dt><dd>' + levelIcons(c.level) + '</dd></div>' +
      '</dl>' +
      '<p class="c-next">' + (nx ? '다음 회차 <b>' + fmtDate(nx.date) + ' ' + nx.time + '</b> · <span class="' + (seats <= 3 ? 'few' : '') + '">남은 ' + seats + '석</span> <em>(예시)</em>' : '다가오는 회차 없음') + '</p>' +
      '<p class="c-price"><span>참가비 <b class="mono">' + won(c.price) + '</b> <em>예시</em></span><a class="btn btn-sm" href="#/course/' + c.code + '">코스 보기</a></p>' +
      '<p class="ex-tag">답사 코스 예시 — 현장 확인 필요</p>' +
      '</div></article>';
  }
  function renderHome() {
    var hero = ITEMS.AMKC240404035;
    return '' +
      '<section class="hero">' +
      '<div class="wrap hero-grid">' +
      '<div class="hero-text">' +
      '<p class="eyebrow">TJKIM COLLECTION 의 옛 지도로 하는 답사</p>' +
      '<h1>지도 한 장 들고,<br>그 길을 <span class="u-route">걷다</span></h1>' +
      '<p class="hero-lead">수집가 TJ Kim 이 가진 옛 시가지도 · 지형도를 <b>복제본으로 한 장씩</b> 나눠 드려요. 해설사와 2~3시간, 그때의 지도와 지금의 거리를 견주며 걷습니다.</p>' +
      '<div class="hero-cta"><a class="btn" href="#courses">코스 4개 보기</a><a class="btn btn-ghost" href="#/group">학교 · 단체 문의</a></div>' +
      '<ul class="hero-meta"><li><b class="mono">4</b> 코스</li><li><b class="mono">15</b>명 이하 소규모 <em>예시</em></li><li><b class="mono">A3</b> 복제 지도 포함</li></ul>' +
      '</div>' +
      '<div class="hero-map">' +
      '<div class="fold">' + photo('AMKC240404035', 0, 1000, 'hero-ph', true) + '<span class="fold-lines" aria-hidden="true"></span></div>' +
      '<p class="hero-cap"><span class="code-badge sm">A</span> 경성시가도 · ' + esc(hero ? hero.maker : '') + ' · ' + esc(hero ? hero.year : '') + ' · <span class="mono">AMKC240404035</span></p>' +
      '</div></div></section>' +

      '<section class="how wrap" aria-labelledby="howH">' +
      '<h2 id="howH" class="sec-h">이렇게 걸어요</h2>' +
      '<ol class="how-list">' +
      '<li><span class="how-n mono">01</span><h3>예약</h3><p>코스와 날짜를 고르고 남은 자리를 확인해요.</p></li>' +
      '<li><span class="how-n mono">02</span><h3>지도 받기</h3><p>집결 장소에서 옛 지도 A3 복제본과 연필을 받아요.</p></li>' +
      '<li><span class="how-n mono">03</span><h3>그때 / 지금</h3><p>해설사와 지도를 읽으며 걷고, 지금 거리와 견줘요.</p></li>' +
      '<li><span class="how-n mono">04</span><h3>내 지도로</h3><p>걸은 길을 그려 가져가요. 좋은 종이 기념본도 있어요 (009).</p></li>' +
      '</ol></section>' +

      '<section class="courses wrap" id="courses" aria-labelledby="cH" tabindex="-1">' +
      '<div class="sec-row"><h2 id="cH" class="sec-h">코스</h2>' +
      '<div class="chips" role="group" aria-label="코스 거르기">' +
      [['all', '전체'], ['1', '쉬움'], ['2', '보통'], ['metro', '서울 · 경기'], ['south', '영남']].map(function (f) {
        return '<button type="button" class="chip" data-filter="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '</button>';
      }).join('') + '</div></div>' +
      '<p class="sec-note">모든 코스는 소장품에 실제로 있는 지도로만 짰어요. 걷는 길은 <b>답사 코스 예시 — 현장 확인 필요</b>. 옛 지도의 길과 지금 길이 정확히 맞는다고 말하지 않아요.</p>' +
      '<div class="c-grid" id="cGrid"></div></section>' +

      '<section class="who wrap" aria-labelledby="whoH">' +
      '<h2 id="whoH" class="sec-h">누가 걷나요</h2>' +
      '<div class="who-grid">' +
      '<div class="who-card"><h3>여행자 · 산책하는 사람</h3><p>정기 코스에 1명부터. 주말 아침 색다른 걷기.</p><a href="#/book">일정 보기 →</a></div>' +
      '<div class="who-card"><h3>동호회</h3><p>사진 · 역사 · 걷기 모임 전용 회차를 잡아 드려요.</p><a href="#/group?type=club">동호회 문의 →</a></div>' +
      '<div class="who-card"><h3>학교 현장체험학습</h3><p>학년에 맞춘 해설과 활동지. 007 수집인문학 교실과 이어져요.</p><a href="#/group?type=school">학교 문의 →</a></div>' +
      '<div class="who-card"><h3>회사 워크숍</h3><p>조별로 "옛 지명 찾기" 미션을 하는 반나절 팀 활동.</p><a href="#/group?type=company">회사 문의 →</a></div>' +
      '</div></section>' +

      '<section class="fee wrap" aria-labelledby="feeH">' +
      '<h2 id="feeH" class="sec-h">참가비 <em class="ex">모두 예시</em></h2>' +
      '<div class="fee-grid">' +
      '<div class="fee-card"><p class="fee-k">정기 코스 1인</p><p class="fee-v mono">30,000~35,000원</p><p>해설 + A3 복제 지도 1장 포함</p></div>' +
      '<div class="fee-card"><p class="fee-k">기념 지도 인쇄본</p><p class="fee-v mono">+' + won(PRINT_PRICE) + '</p><p>걸은 코스의 지도를 좋은 종이로 · <a href="../009/index.html">009 숍</a> 상품</p></div>' +
      '<div class="fee-card"><p class="fee-k">단체 전용 회차</p><p class="fee-v">견적</p><p>학교 · 동호회 · 회사, 날짜 · 코스 맞춤</p></div>' +
      '</div></section>';
  }
  function drawGrid() {
    var list = COURSES.filter(function (c) {
      if (filter === 'all') return true;
      if (filter === '1' || filter === '2') return String(c.level) === filter;
      return c.region === filter;
    });
    $('#cGrid').innerHTML = list.length ? list.map(courseCard).join('') : '<p class="empty">조건에 맞는 코스가 없어요.</p>';
  }
  function bindHome() {
    drawGrid();
    $$('.chip').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.dataset.filter;
        $$('.chip').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        drawGrid();
      });
    });
  }

  /* ---------- 화면: 코스 상세 ---------- */
  var detailState = { map: 0, img: 0 };
  function renderDetail(code) {
    var c = BY_CODE[code];
    if (!c) return '<section class="wrap pad"><h1 class="page-h">코스를 찾을 수 없어요</h1><p><a href="#/">코스 목록으로</a></p></section>';
    detailState = { map: 0, img: 0 };
    var mapsInfo = c.maps.map(function (m) {
      var it = ITEMS[m.no];
      if (!it) return '';
      return '<li><span class="role">' + esc(m.role) + '</span><b>' + esc(it.title) + '</b>' +
        '<span class="meta"><span class="mono">' + esc(it.no) + '</span> · ' + esc(it.maker) + ' · ' + esc(it.year) + (it.size ? ' · ' + esc(it.size) : '') + '</span>' +
        (it.desc ? '<span class="desc">데이터 설명: ' + esc(it.desc) + '</span>' : '') + '</li>';
    }).join('');
    return '' +
      '<section class="detail-top"><div class="wrap">' +
      '<p class="crumb"><a href="#/">코스</a> / ' + esc(c.city) + '</p>' +
      '<div class="d-head"><span class="code-badge lg">' + c.code + '</span><div><p class="c-city">' + esc(c.city) + ' · ' + esc(c.ruleText) + '</p><h1 class="page-h">' + esc(c.title) + '</h1></div></div>' +
      '<p class="d-lead">' + esc(c.lead) + '</p>' +
      '<ul class="d-facts">' +
      '<li><span>시간</span><b class="mono">' + esc(c.hours) + '</b></li>' +
      '<li><span>거리</span><b class="mono">' + esc(c.km) + '</b></li>' +
      '<li><span>난이도</span>' + levelIcons(c.level) + '</li>' +
      '<li><span>참가비</span><b class="mono">' + won(c.price) + '</b><em>예시</em></li>' +
      '<li><span>정원</span><b class="mono">' + MAX_SEATS + '명</b><em>예시</em></li>' +
      '</ul>' +
      '<p class="ex-tag big">답사 코스 예시 — 현장 확인 필요 · 집결 장소는 확정 후 안내</p>' +
      '</div></section>' +

      '<section class="wrap d-maps" aria-labelledby="mapsH">' +
      '<h2 id="mapsH" class="sec-h">들고 걷는 지도 <small>소장품</small></h2>' +
      '<ul class="map-info">' + mapsInfo + '</ul>' +
      '</section>' +

      '<section class="wrap thennow" aria-labelledby="tnH">' +
      '<h2 id="tnH" class="sec-h">그때 / 지금</h2>' +
      '<p class="sec-note">왼쪽은 소장 지도 사진, 오른쪽은 걷는 순서를 설명하려고 <b>손으로 그린 약도</b>예요. 약도는 실제 길 · 거리 · 위치와 다르고, 옛 지도와 겹쳐지지 않아요. 지도 서비스 화면이나 지도 타일은 쓰지 않았어요.</p>' +
      '<div class="tn-grid">' +
      '<div class="tn-panel tn-then"><div class="tn-tag"><b>그때</b> <span id="tnThenCap"></span></div>' +
      '<div class="tn-photo" id="tnPhoto"></div>' +
      '<div class="tn-pick" id="tnPick"></div>' +
      '</div>' +
      '<div class="tn-panel tn-now"><div class="tn-tag"><b>지금</b> <span>손그림 약도 · 걷는 순서 1~5</span></div>' +
      '<div class="tn-sketch">' + sketchSVG(c.sketch) + '</div>' +
      '<ol class="steps" id="steps">' + c.steps.map(function (s, i) {
        return '<li><button type="button" class="step-btn" data-step="' + (i + 1) + '" aria-pressed="false"><span class="sn mono">' + (i + 1) + '</span><span><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></span></button></li>';
      }).join('') + '</ol>' +
      '</div></div>' +
      '<div class="look"><h3>걸으며 견주어 볼 것</h3><ul>' + c.look.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>' +
      '</section>' +

      '<section class="wrap" aria-labelledby="bkH" id="book">' +
      '<h2 id="bkH" class="sec-h">이 코스 예약 <em class="ex">일정 · 남은 자리 예시</em></h2>' +
      '<div id="cal" data-course="' + c.code + '"></div>' +
      '</section>' +

      '<section class="wrap d-more">' +
      '<div class="more-card"><h3>준비물</h3><ul><li>편한 신발, 물</li><li>필기구 (연필은 드려요)</li><li>비 · 햇빛 대비</li></ul></div>' +
      '<div class="more-card"><h3>6명 넘게 함께 오시나요?</h3><p>동호회 · 학교 · 회사는 전용 회차로 잡아 드려요.</p><a class="btn btn-sm" href="#/group?course=' + c.code + '">단체 문의</a></div>' +
      '<div class="more-card"><h3>이 지도를 집에 걸고 싶다면</h3><p>기념 인쇄본은 예약할 때 함께 고를 수 있어요. 지도 이야기는 006 에서.</p><a href="../006/index.html">006 지도 위의 코레아 →</a></div>' +
      '</section>';
  }
  function drawThen(c) {
    var m = c.maps[detailState.map], it = ITEMS[m.no];
    var imgs = (it && it.img) || [];
    $('#tnPhoto').innerHTML = photo(m.no, detailState.img, 1000, 'tn-ph', true);
    $('#tnThenCap').innerHTML = esc(shortTitle(it)) + ' · ' + esc(it ? it.year.replace(/\s*\(.*\)/, '') : '') + ' · <span class="mono">' + esc(m.no) + '</span>';
    var pick = '';
    if (c.maps.length > 1) {
      pick += '<div class="pick-row" role="group" aria-label="지도 고르기">' + c.maps.map(function (mm, i) {
        var t = ITEMS[mm.no];
        return '<button type="button" class="pick-map" data-map="' + i + '" aria-pressed="' + (i === detailState.map) + '">' + esc(mm.role) + '<small>' + esc(t ? t.year.replace(/\s*\(.*\)/, '').replace(/\s.*$/, '') : '') + '</small></button>';
      }).join('') + '</div>';
    }
    if (imgs.length > 1) {
      pick += '<div class="pick-row thumbs" role="group" aria-label="사진 고르기">' + imgs.map(function (id, i) {
        return '<button type="button" class="pick-img" data-img="' + i + '" aria-pressed="' + (i === detailState.img) + '" aria-label="사진 ' + (i + 1) + '">' + photo(m.no, i, 160) + '</button>';
      }).join('') + (it.nimg > imgs.length ? '<span class="more-n">전체 사진 ' + it.nimg + '장 중 ' + imgs.length + '장</span>' : '') + '</div>';
    }
    $('#tnPick').innerHTML = pick;
    $$('.pick-map').forEach(function (b) { b.addEventListener('click', function () { detailState.map = +b.dataset.map; detailState.img = 0; drawThen(c); }); });
    $$('.pick-img').forEach(function (b) { b.addEventListener('click', function () { detailState.img = +b.dataset.img; drawThen(c); }); });
  }
  function bindDetail(code) {
    var c = BY_CODE[code]; if (!c) return;
    drawThen(c);
    $$('.step-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        $$('.step-btn').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        $$('.sk-stop').forEach(function (s) { s.classList.remove('hi'); });
        if (on) {
          b.setAttribute('aria-pressed', 'true');
          var s = $('.sk-stop[data-step="' + b.dataset.step + '"]'); if (s) s.classList.add('hi');
        }
      });
    });
    mountCalendar($('#cal'), c.code);
  }

  /* ---------- 예약 달력 ---------- */
  var cal = { y: TODAY.getFullYear(), m: TODAY.getMonth(), course: 'all', sel: null, people: 1, prints: 0 };
  var MIN_MONTH = TODAY.getFullYear() * 12 + TODAY.getMonth(), MAX_MONTH = MIN_MONTH + 3;
  function mountCalendar(root, fixedCourse) {
    cal.sel = null; cal.people = 1; cal.prints = 0;
    cal.fixed = fixedCourse || null;
    cal.course = fixedCourse || cal.course || 'all';
    cal.root = root;
    drawCalendar();
  }
  function drawCalendar() {
    var root = cal.root; if (!root) return;
    var y = cal.y, m = cal.m;
    var list = (cal.course === 'all' ? COURSES : [BY_CODE[cal.course]]);
    var sessions = {};
    list.forEach(function (c) { sessionsInMonth(c, y, m).forEach(function (s) { (sessions[s.date] = sessions[s.date] || []).push(s); }); });
    var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    var cells = '';
    for (var i = 0; i < first; i++) cells += '<div class="cd empty" aria-hidden="true"></div>';
    for (var d = 1; d <= days; d++) {
      var key = y + '-' + pad(m + 1) + '-' + pad(d);
      var dt = new Date(y, m, d);
      var ss = sessions[key] || [];
      var cls = 'cd' + (dt < TODAY ? ' past' : '') + (+dt === +TODAY ? ' today' : '') + (dt.getDay() === 0 ? ' sun' : '') + (dt.getDay() === 6 ? ' sat' : '');
      cells += '<div class="' + cls + '"><span class="dn">' + d + '</span>' + ss.map(function (s) {
        var left = seatsLeft(s), past = isPast(s), full = left === 0;
        var selected = cal.sel && cal.sel.code === s.code && cal.sel.date === s.date;
        var st = past ? '지난 회차' : full ? '마감' : '남은 ' + left + '석';
        return '<button type="button" class="sess' + (full ? ' full' : '') + (left > 0 && left <= 3 && !past ? ' few' : '') + (selected ? ' sel' : '') + '"' +
          ' data-code="' + s.code + '" data-date="' + s.date + '"' + (past || full ? ' disabled' : '') +
          ' aria-label="' + esc(BY_CODE[s.code].city + ' 코스 ' + s.code + ', ' + fmtDate(s.date) + ' ' + s.time + ', ' + st) + '"' + (selected ? ' aria-pressed="true"' : '') + '>' +
          '<b>' + s.code + '</b><span>' + (past ? '—' : full ? '마감' : left + '석') + '</span></button>';
      }).join('') + '</div>';
    }
    var mi = y * 12 + m;
    var tabs = cal.fixed ? '' : '<div class="chips cal-tabs" role="group" aria-label="코스 고르기">' +
      [['all', '전체']].concat(COURSES.map(function (c) { return [c.code, c.code + ' ' + c.city]; })).map(function (t) {
        return '<button type="button" class="chip" data-ccourse="' + t[0] + '" aria-pressed="' + (cal.course === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div>';
    root.innerHTML = '<div class="cal-wrap">' +
      '<div class="cal-main">' + tabs +
      '<div class="cal-head"><button type="button" class="nav-m" data-dm="-1" aria-label="이전 달"' + (mi <= MIN_MONTH ? ' disabled' : '') + '>‹</button>' +
      '<h3 class="mono" aria-live="polite">' + y + '. ' + pad(m + 1) + '</h3>' +
      '<button type="button" class="nav-m" data-dm="1" aria-label="다음 달"' + (mi >= MAX_MONTH ? ' disabled' : '') + '>›</button></div>' +
      '<div class="cal-grid" role="grid" aria-label="' + y + '년 ' + (m + 1) + '월 회차">' + DOW.map(function (w, i) { return '<div class="dw' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '">' + w + '</div>'; }).join('') + cells + '</div>' +
      '<p class="cal-legend"><span class="lg-a">회차 · 남은 자리</span><span class="lg-few">3석 이하</span><span class="lg-full">마감</span><em>일정 · 남은 자리는 예시</em></p>' +
      '</div>' +
      '<aside class="cal-panel" id="calPanel" aria-live="polite"></aside>' +
      '</div>';
    $$('.nav-m', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var n = cal.y * 12 + cal.m + (+b.dataset.dm);
        n = Math.max(MIN_MONTH, Math.min(MAX_MONTH, n));
        cal.y = Math.floor(n / 12); cal.m = n % 12; drawCalendar();
        var again = $('.nav-m[data-dm="' + b.dataset.dm + '"]', root); if (again && !again.disabled) again.focus();
      });
    });
    $$('[data-ccourse]', root).forEach(function (b) {
      b.addEventListener('click', function () { cal.course = b.dataset.ccourse; cal.sel = null; drawCalendar(); });
    });
    $$('.sess', root).forEach(function (b) {
      b.addEventListener('click', function () {
        cal.sel = { code: b.dataset.code, date: b.dataset.date, time: BY_CODE[b.dataset.code].rule.time };
        cal.people = 1; cal.prints = 0;
        drawCalendar();
        var p = $('#calPanel'); if (p) { var f = $('.stepper button', p); if (f) f.focus({ preventScroll: true }); if (window.innerWidth < 900) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    });
    drawPanel();
  }
  function drawPanel() {
    var p = $('#calPanel'); if (!p) return;
    var mine = myBookings();
    var myList = mine.length ? '<div class="my-bk"><h4>내 예약 <small>이 브라우저에만 저장</small></h4><ul>' + mine.map(function (b, i) {
      return '<li><span><b>' + b.code + '</b> ' + esc(BY_CODE[b.code] ? BY_CODE[b.code].city : '') + ' · ' + fmtDate(b.date) + ' ' + b.time + ' · ' + b.people + '명' + (b.prints ? ' · 인쇄본 ' + b.prints : '') + '</span>' +
        '<button type="button" class="link-btn" data-cancel="' + i + '">취소</button></li>';
    }).join('') + '</ul></div>' : '';
    if (!cal.sel) {
      p.innerHTML = '<div class="panel-empty"><svg viewBox="0 0 60 40" aria-hidden="true"><path d="M4 32c10-10 18 4 26-8s16-12 26-16" fill="none" stroke="#E0803A" stroke-width="2.4" stroke-dasharray="1 5" stroke-linecap="round"/><circle cx="56" cy="8" r="3.5" fill="#3A6EA5"/></svg>' +
        '<p>달력에서 회차를 고르세요.<br><small>코드 글자(A~D)가 코스, 숫자가 남은 자리예요.</small></p></div>' + myList;
    } else {
      var c = BY_CODE[cal.sel.code], left = seatsLeft(cal.sel);
      var maxP = Math.min(left, MAX_PERSONAL);
      cal.people = Math.min(cal.people, maxP);
      var total = c.price * cal.people + PRINT_PRICE * cal.prints;
      p.innerHTML = '<div class="bk">' +
        '<p class="bk-code"><span class="code-badge sm">' + c.code + '</span> ' + esc(c.city) + '</p>' +
        '<h4>' + esc(c.title) + '</h4>' +
        '<p class="bk-when mono">' + fmtDate(cal.sel.date) + ' ' + cal.sel.time + ' · ' + esc(c.hours) + '</p>' +
        '<p class="bk-left ' + (left <= 3 ? 'few' : '') + '">남은 자리 ' + left + '석 / ' + MAX_SEATS + '석 <em>예시</em></p>' +
        '<div class="bk-row"><span id="pplL">인원</span><div class="stepper" role="group" aria-labelledby="pplL">' +
        '<button type="button" data-p="-1" aria-label="인원 줄이기"' + (cal.people <= 1 ? ' disabled' : '') + '>−</button><output class="mono" aria-live="polite">' + cal.people + '명</output>' +
        '<button type="button" data-p="1" aria-label="인원 늘리기"' + (cal.people >= maxP ? ' disabled' : '') + '>+</button></div></div>' +
        (maxP === MAX_PERSONAL && cal.people >= MAX_PERSONAL ? '<p class="bk-hint">7명부터는 <a href="#/group?course=' + c.code + '">단체 문의</a>로 받아요.</p>' : '') +
        '<div class="bk-row"><span id="prL">기념 지도 인쇄본 <small>+' + won(PRINT_PRICE) + ' · 009</small></span><div class="stepper" role="group" aria-labelledby="prL">' +
        '<button type="button" data-r="-1" aria-label="인쇄본 줄이기"' + (cal.prints <= 0 ? ' disabled' : '') + '>−</button><output class="mono" aria-live="polite">' + cal.prints + '장</output>' +
        '<button type="button" data-r="1" aria-label="인쇄본 늘리기"' + (cal.prints >= cal.people ? ' disabled' : '') + '>+</button></div></div>' +
        '<p class="bk-total"><span>합계 <em>예시</em></span><b class="mono">' + won(total) + '</b></p>' +
        '<button type="button" class="btn btn-block" id="doBook"' + (left <= 0 ? ' disabled' : '') + '>이 회차 예약하기</button>' +
        '<p class="bk-note">시안이라 결제 · 전송은 없어요. 예약은 이 브라우저에만 저장돼요.</p>' +
        '</div>' + myList;
      $$('[data-p]', p).forEach(function (b) { b.addEventListener('click', function () { cal.people = Math.max(1, Math.min(maxP, cal.people + (+b.dataset.p))); cal.prints = Math.min(cal.prints, cal.people); drawPanel(); var again = $('[data-p="' + b.dataset.p + '"]', p); if (again && !again.disabled) again.focus(); }); });
      $$('[data-r]', p).forEach(function (b) { b.addEventListener('click', function () { cal.prints = Math.max(0, Math.min(cal.people, cal.prints + (+b.dataset.r))); drawPanel(); var again = $('[data-r="' + b.dataset.r + '"]', p); if (again && !again.disabled) again.focus(); }); });
      $('#doBook', p).addEventListener('click', function () {
        var list = myBookings();
        list.push({ code: c.code, date: cal.sel.date, time: cal.sel.time, people: cal.people, prints: cal.prints, at: new Date().toISOString() });
        save(BOOK_KEY, list);
        toast(c.code + ' 코스 ' + fmtDate(cal.sel.date) + ' ' + cal.people + '명 예약됨 (시안 — 전송 안 됨)');
        cal.sel = null; drawCalendar();
      });
    }
    $$('[data-cancel]', p).forEach(function (b) {
      b.addEventListener('click', function () {
        var list = myBookings(); list.splice(+b.dataset.cancel, 1); save(BOOK_KEY, list);
        toast('예약을 취소했어요'); drawCalendar();
      });
    });
  }

  function renderBook() {
    return '<section class="wrap pad">' +
      '<h1 class="page-h">일정 · 예약</h1>' +
      '<p class="sec-note">정기 회차를 달력에서 고르세요. 7명 이상은 <a href="#/group">단체 문의</a>로 전용 회차를 잡아 드려요. <b>일정 · 남은 자리 · 참가비는 모두 예시</b>예요.</p>' +
      '<div id="cal"></div>' +
      '<div class="rule-list">' + COURSES.map(function (c) {
        return '<a href="#/course/' + c.code + '"><span class="code-badge sm">' + c.code + '</span><b>' + esc(c.city) + '</b> ' + esc(c.title) + '<span class="mono">' + esc(c.ruleText) + '</span></a>';
      }).join('') + '</div></section>';
  }

  /* ---------- 단체 문의 ---------- */
  var GTYPES = [['school', '학교 현장체험학습'], ['club', '동호회'], ['company', '회사 워크숍'], ['etc', '기타']];
  function renderGroup(q) {
    var type = q.type || 'school', course = q.course || '';
    var d0 = new Date(TODAY.getTime() + 14 * 864e5);
    return '<section class="wrap pad group">' +
      '<div class="g-intro"><h1 class="page-h">단체 문의</h1>' +
      '<p class="d-lead">학교 · 동호회 · 회사 전용 회차를 잡아 드려요. 코스 · 날짜 · 해설 수준을 맞춥니다.</p>' +
      '<ul class="g-points"><li>10~40명 (조를 나눠 해설사 2명 이상) <em>예시</em></li><li>학교: 학년별 활동지, 사전 수업 (<a href="../007/index.html">007</a> 연계)</li><li>회사: 조별 "옛 지명 찾기" 미션</li><li>참가비: 견적 (기본료 + 인원) <em>예시</em></li></ul>' +
      '<p class="g-warn">여행업 등록 · 참가자 보험은 <b>확인 필요</b> (시안 단계). 확정 전에는 실제 모객을 하지 않아요.</p>' +
      '</div>' +
      '<form class="g-form" id="gForm" novalidate>' +
      '<fieldset class="g-types"><legend>어떤 단체인가요?</legend>' + GTYPES.map(function (t) {
        return '<label class="g-type"><input type="radio" name="type" value="' + t[0] + '"' + (t[0] === type ? ' checked' : '') + '><span>' + t[1] + '</span></label>';
      }).join('') + '</fieldset>' +
      '<div class="f-row two">' +
      '<label class="f">코스<select name="course"><option value="">추천해 주세요</option>' + COURSES.map(function (c) { return '<option value="' + c.code + '"' + (c.code === course ? ' selected' : '') + '>' + c.code + ' · ' + c.city + ' — ' + c.title + '</option>'; }).join('') + '</select></label>' +
      '<label class="f">인원 <span class="req">필수</span><input type="number" name="people" min="7" max="200" inputmode="numeric" placeholder="예: 30" required><span class="err" data-err="people"></span></label>' +
      '</div>' +
      '<div class="f-row two">' +
      '<label class="f">희망 날짜 <span class="req">필수</span><input type="date" name="date" min="' + ymd(TODAY) + '" value="' + ymd(d0) + '" required><span class="err" data-err="date"></span></label>' +
      '<label class="f">시간대<select name="slot"><option>오전 (10시 전후)</option><option>오후 (14시 전후)</option><option>상관없음</option></select></label>' +
      '</div>' +
      '<div class="cond" data-for="school"><label class="f">학년<select name="grade"><option>초등 3~4학년</option><option>초등 5~6학년</option><option>중학교</option><option>고등학교</option></select></label>' +
      '<label class="chk"><input type="checkbox" name="pre"> 사전 교실 수업(007)도 함께 알아보고 싶어요</label></div>' +
      '<div class="cond" data-for="company"><label class="chk"><input type="checkbox" name="mission" checked> 조별 미션형으로 진행하고 싶어요</label>' +
      '<label class="chk"><input type="checkbox" name="gift"> 참가자 기념 인쇄본(009)을 단체로 맞추고 싶어요</label></div>' +
      '<div class="cond" data-for="club"><label class="f">모임 성격<select name="clubkind"><option>걷기 · 등산</option><option>사진</option><option>역사 · 답사</option><option>기타</option></select></label></div>' +
      '<div class="f-row two">' +
      '<label class="f">단체 이름 <span class="req">필수</span><input type="text" name="org" placeholder="예: ○○초등학교 5학년, ○○걷기모임" required><span class="err" data-err="org"></span></label>' +
      '<label class="f">담당자 이메일 <span class="req">필수</span><input type="email" name="email" placeholder="name@example.com" required><span class="err" data-err="email"></span></label>' +
      '</div>' +
      '<label class="f">하고 싶은 말<textarea name="memo" rows="3" placeholder="예: 휠체어 이용 학생이 있어요 / 비 오면 실내로 바꾸고 싶어요"></textarea></label>' +
      '<button type="submit" class="btn">문의 남기기</button>' +
      '<p class="bk-note">시안이라 전송되지 않아요. 이 브라우저에만 저장돼요.</p>' +
      '<div id="gDone" class="g-done" hidden></div>' +
      '</form></section>';
  }
  function bindGroup() {
    var f = $('#gForm');
    function cond() {
      var t = f.querySelector('input[name="type"]:checked').value;
      $$('.cond', f).forEach(function (c) { c.hidden = c.dataset.for !== t; });
    }
    cond();
    $$('input[name="type"]', f).forEach(function (r) { r.addEventListener('change', cond); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {}; new FormData(f).forEach(function (val, k) { v[k] = val; });
      var errs = {};
      var n = parseInt(v.people, 10);
      if (!n) errs.people = '인원을 적어 주세요.'; else if (n < 7) errs.people = '6명까지는 일반 예약으로 받아요.'; else if (n > 200) errs.people = '200명 넘게는 따로 상담해요.';
      if (!v.date) errs.date = '날짜를 골라 주세요.'; else if (new Date(v.date + 'T00:00:00') < TODAY) errs.date = '오늘 이후 날짜로 골라 주세요.';
      if (!String(v.org || '').trim()) errs.org = '단체 이름을 적어 주세요.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v.email || ''))) errs.email = '이메일 형식을 확인해 주세요.';
      $$('.err', f).forEach(function (s) { s.textContent = errs[s.dataset.err] || ''; });
      $$('input, select', f).forEach(function (i) { if (i.name) i.setAttribute('aria-invalid', errs[i.name] ? 'true' : 'false'); });
      var firstBad = Object.keys(errs)[0];
      if (firstBad) { var el = f.querySelector('[name="' + firstBad + '"]'); if (el) el.focus(); return; }
      var list = load(INQ_KEY, []);
      // 연락처는 저장하지 않고 "있음" 표시만 남긴다
      list.push({ type: v.type, course: v.course, people: n, date: v.date, slot: v.slot, org: v.org, at: new Date().toISOString() });
      save(INQ_KEY, list);
      var t = GTYPES.filter(function (x) { return x[0] === v.type; })[0];
      var done = $('#gDone');
      done.hidden = false;
      done.innerHTML = '<h3>문의가 접수된 것처럼 보여 드려요 (시안)</h3><dl>' +
        '<div><dt>단체</dt><dd>' + esc(t ? t[1] : '') + ' · ' + esc(v.org) + '</dd></div>' +
        '<div><dt>코스</dt><dd>' + esc(v.course ? v.course + ' · ' + BY_CODE[v.course].title : '추천 요청') + '</dd></div>' +
        '<div><dt>인원 · 날짜</dt><dd>' + n + '명 · ' + fmtDate(v.date) + ' ' + esc(v.slot) + '</dd></div></dl>' +
        '<p>실제 서비스라면 담당자가 2일 안에 이메일로 견적을 보내요 (예시). 지금은 <b>아무 데도 전송되지 않았어요</b>.</p>';
      done.setAttribute('tabindex', '-1'); done.focus();
    });
  }

  /* ---------- 안내 ---------- */
  function renderGuide() {
    return '<section class="wrap pad guide">' +
      '<h1 class="page-h">안내</h1>' +
      '<div class="guide-grid">' +
      '<div class="g-card"><h2>준비물</h2><ul><li>편한 신발 · 물</li><li>비 · 햇빛 대비 (모자, 우산)</li><li>지도 · 연필 · 지도 받침판은 드려요</li></ul></div>' +
      '<div class="g-card"><h2>비 오는 날</h2><p>3일 전에 정해 알려 드려요. 실내 지도 강의로 바꾸거나 전액 환불 (예시 규정).</p></div>' +
      '<div class="g-card"><h2>안전</h2><ul><li>15명 이하 소규모, 해설사 1명 + 보조 1명 (예시)</li><li>찻길 건널 때는 해설을 멈춰요</li><li>어린이는 보호자와 함께</li></ul></div>' +
      '<div class="g-card"><h2>취소 · 환불 <em class="ex">예시</em></h2><ul><li>3일 전까지 전액</li><li>1~2일 전 50%</li><li>당일 · 불참 환불 없음</li></ul></div>' +
      '<div class="g-card"><h2>사진</h2><p>후기 사진에 얼굴이 나오는 분은 동의를 받은 경우에만 올려요.</p></div>' +
      '<div class="g-card"><h2>지도와 해설</h2><p>소장품 설명은 데이터에 있는 그대로만 써요. 옛 지도의 길과 지금 길의 대응은 현장 답사로 확인한 뒤 확정해요.</p></div>' +
      '</div>' +
      '<div class="legal"><h2>운영 전에 확인할 것 <em class="ex">시안 단계</em></h2><ul>' +
      '<li><b>여행업 등록</b> — 참가비를 받고 모객하는 형태에 국내여행업 등록이 필요한지: <span class="chk-tag">확인 필요</span></li>' +
      '<li><b>보험</b> — 참가자 상해보험 · 영업배상책임보험: <span class="chk-tag">확인 필요</span></li>' +
      '<li><b>통신판매업 신고 · 환불 규정</b> — 온라인 결제를 받을 때: <span class="chk-tag">확인 필요</span></li>' +
      '<li><b>복제 지도 권리</b> — 영인본(예: 규장각 도성도 영인본)은 복제 · 배포 권리: <span class="chk-tag">확인 필요</span>. 원본 소장 지도부터 쓴다.</li>' +
      '</ul></div></section>';
  }

  /* ---------- 길잡이 (hash 라우터) ---------- */
  function parse() {
    var h = location.hash.replace(/^#/, '') || '/';
    if (h.charAt(0) !== '/') return null; // #courses 같은 페이지 안 이동
    var qs = {}, parts = h.split('?');
    (parts[1] || '').split('&').forEach(function (kv) { if (kv) { var a = kv.split('='); qs[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); } });
    return { path: parts[0].split('/').filter(Boolean), q: qs };
  }
  var current = '';
  function route() {
    var r = parse();
    if (!r) { // 홈 안의 앵커
      var id = location.hash.slice(1);
      if (current !== 'home') { render({ path: [], q: {} }); }
      var t = document.getElementById(id); if (t) { t.scrollIntoView({ behavior: 'smooth' }); t.focus({ preventScroll: true }); }
      return;
    }
    render(r);
  }
  function render(r) {
    var v = $('#view'), p = r.path, nav = 'home';
    if (!p.length) { v.innerHTML = renderHome(); bindHome(); current = 'home'; }
    else if (p[0] === 'course') { v.innerHTML = renderDetail((p[1] || '').toUpperCase()); bindDetail((p[1] || '').toUpperCase()); current = 'course'; }
    else if (p[0] === 'book') { v.innerHTML = renderBook(); cal.course = r.q.course || 'all'; mountCalendar($('#cal'), null); nav = 'book'; current = 'book'; }
    else if (p[0] === 'group') { v.innerHTML = renderGroup(r.q); bindGroup(); nav = 'group'; current = 'group'; }
    else if (p[0] === 'guide') { v.innerHTML = renderGuide(); nav = 'guide'; current = 'guide'; }
    else { v.innerHTML = renderHome(); bindHome(); current = 'home'; }
    $$('.main-nav a').forEach(function (a) { if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (route.started) $('#main').focus({ preventScroll: true });
    route.started = true;
  }
  window.addEventListener('hashchange', route);
  route();
})();
