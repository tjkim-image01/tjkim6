/* 026 · 과거를 걷다 AR — 홍보 페이지 (시안)
   데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS) · 사진: ../assets/photo.js (TJPhoto)
   아무것도 전송하지 않는다. 도장 · 대기 명단은 localStorage 에만. */
(function () {
  'use strict';
  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var byNo = {};
  ITEMS.forEach(function (it) { byNo[it.no] = it; });
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* ---------- 소장품 (품번 → 데이터) ---------- */
  // 제목 앞의 분류 꼬리표만 떼어 낸다 (내용은 데이터 그대로)
  function cleanTitle(t) { return String(t || '').replace(/^(Postcards?( Korea)?|Stereoview|Stereoviewer|Korea Posrcards)\s*:\s*/i, '').replace(/^그림엽서\s*:\s*/, ''); }
  function item(no, extra) {
    var it = byNo[no];
    var o = { no: no, ok: !!it, title: it ? cleanTitle(it.title) : no, year: it ? (it.year || '연도 미상') : '', maker: it ? it.maker : '', img: it && it.img ? it.img : [], cat: it ? it.cat : '' };
    for (var k in extra) o[k] = extra[k];
    return o;
  }
  // 경성 A 코스 정류장 (예시 — 현장 확인 필요). x,y 는 개념도 좌표
  var STOPS = [
    item('APKC260401191', { place: '서대문 자리', kind: '입체사진', x: 196, y: 300, pick: 0 }),
    item('APKC240608098', { place: '광화문 앞', kind: '그림엽서', x: 372, y: 228, pick: 2 }),
    item('APKC240608100', { place: '경복궁 담장길', kind: '그림엽서', x: 432, y: 150, pick: 2 }),
    item('APKC240601086', { place: '옛 도심 큰길', kind: '사진엽서', x: 560, y: 300, pick: 0 }),
    item('AOKC240905087B', { place: '남대문', kind: '부채', x: 352, y: 438, pick: 0 })
  ];
  var SHOP = [item('AOKC251029053', { place: '연희우체국 2층', kind: '입체경', pick: 2 }), item('APKC240815151', { place: '연희우체국 2층', kind: '그림엽서', pick: 0 })];
  var MAPS = {
    A: item('AMKC240404035', { pick: 3 }), A2: item('AMKC250605782', { pick: 1 }),
    B: item('AMKC211125135', { pick: 1 }), C: item('AMKC231012153', { pick: 0 }), D: item('AMKC260419019F', { pick: 1 })
  };
  var DEX = [
    { it: STOPS[0], course: 'A', label: 'STOP 1' }, { it: STOPS[1], course: 'A', label: 'STOP 2' }, { it: STOPS[2], course: 'A', label: 'STOP 3' },
    { it: STOPS[3], course: 'A', label: 'STOP 4' }, { it: STOPS[4], course: 'A', label: 'STOP 5' },
    { it: SHOP[0], course: 'S', label: '매장 STAMP 6' }, { it: SHOP[1], course: 'S', label: '매장' },
    { it: item('APKC260508309', { kind: '입체사진', pick: 1 }), course: 'A', label: '보너스' },
    { it: item('APKC260209028', { kind: '그림엽서 30점', pick: 0 }), course: 'A', label: '보너스' },
    { it: item('AP20150325277', { kind: '석인본', pick: 0 }), course: 'C', label: '수원' },
    { it: item('ABKC150615671', { kind: '도록', pick: 0 }), course: 'D', label: '경주' },
    { it: item('AMKC251228860', { kind: '지도', pick: 0 }), course: 'B', label: '부산 후보' }
  ];
  var COURSE_NAME = { A: '경성', B: '부산', C: '수원', D: '경주', S: '매장' };

  /* ---------- 사진 실패 → 글자 카드 (제목은 넣지 않는다: 옆에 이미 있음) ---------- */
  TJPhoto.onMissing = function (img) {
    var box = document.createElement('div');
    box.className = 'ph-missing';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', '사진을 불러오지 못함');
    box.innerHTML = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M4 4h56v32H4z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 28l16-12 12 9 10-7 18 12" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span>사진 준비 중</span>';
    img.replaceWith(box);
  };
  function photo(it, w, cls, eager) {
    if (!it.img.length) return '<div class="ph-missing" role="img" aria-label="사진 없음"><span>사진 준비 중</span></div>';
    var id = it.img[Math.min(it.pick || 0, it.img.length - 1)];
    return TJPhoto.tag(id, { w: w, alt: '', cls: cls, eager: eager });
  }

  /* ---------- 메뉴 (모바일) ---------- */
  var navBtn = $('.nav-toggle'), nav = $('#mainNav');
  navBtn.addEventListener('click', function () { var o = nav.classList.toggle('is-open'); navBtn.setAttribute('aria-expanded', o); });
  $$('#mainNav a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('is-open'); navBtn.setAttribute('aria-expanded', 'false'); }); });

  /* ---------- 영상: 움직임 줄이기면 포스터만 ---------- */
  var video = $('#promo'), poster = $('#promoPoster'), toggle = $('#playToggle');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    video.pause(); video.removeAttribute('autoplay'); video.preload = 'none'; video.hidden = true;
    poster.hidden = false; $('#motionNote').hidden = false;
    toggle.textContent = '영상 재생'; toggle.setAttribute('aria-pressed', 'true');
  }
  toggle.addEventListener('click', function () {
    if (video.hidden) { video.hidden = false; poster.hidden = true; }
    if (video.paused) { video.play().catch(function () {}); toggle.textContent = '일시정지'; toggle.setAttribute('aria-pressed', 'false'); }
    else { video.pause(); toggle.textContent = '재생'; toggle.setAttribute('aria-pressed', 'true'); }
  });

  /* ---------- 도장 (localStorage) ---------- */
  var SKEY = 'tj026.stamps';
  var stamps = store(SKEY) || [];
  function hasStamp(no) { return stamps.indexOf(no) >= 0; }
  function addStamp(no) { if (!hasStamp(no)) { stamps.push(no); store(SKEY, stamps); } renderStamps(); }
  function routeStampCount() { return STOPS.filter(function (s) { return hasStamp(s.no); }).length; }

  /* ---------- 경로 개념도 ---------- */
  var svg = $('#routeSvg');
  var era = '1928', cur = 0;
  var NS = 'http://www.w3.org/2000/svg';
  var routeD = 'M196 300 C 250 280, 330 260, 372 228 S 420 170, 432 150 C 470 175, 520 240, 560 300 C 520 360, 420 400, 352 438';
  function drawMap() {
    var old = era === '1928';
    var s = '';
    s += '<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="8" stroke="' + (old ? '#7a8a5a' : '#28474b') + '" stroke-width="1.4"/></pattern>' +
      '<filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    s += '<rect width="800" height="560" fill="' + (old ? '#EFE6D4' : '#0c2226') + '"/>';
    // 산 (개념)
    s += '<path d="M120 0 C 200 90, 300 40, 360 90 S 520 40, 600 100 L 800 40 V0Z" fill="url(#hatch)" opacity="' + (old ? '.75' : '.6') + '"/>';
    s += '<path d="M0 360 C 60 330, 80 420, 140 470 L 0 560Z" fill="url(#hatch)" opacity=".55"/>';
    // 물길 (개념)
    s += '<path d="M150 330 C 300 322, 460 300, 800 316" fill="none" stroke="' + (old ? '#6f9fb0' : '#1d5f6a') + '" stroke-width="' + (old ? 5 : 3) + '"/>';
    if (old) {
      // 성곽 (점선) · 옛 골목 · 전차길 (개념)
      s += '<path d="M180 120 C 240 60, 360 40, 470 70 C 600 90, 690 170, 680 300 C 670 420, 560 500, 420 500 C 300 500, 190 460, 160 360 C 140 260, 140 180, 180 120Z" fill="none" stroke="#7b5a32" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>';
      var r = 7; for (var i = 0; i < 26; i++) { var x = 170 + (i * 97) % 520, y = 120 + (i * 61) % 360; s += '<path d="M' + x + ' ' + y + ' l ' + (30 + (i % 5) * 9) + ' ' + ((i % 3) - 1) * 14 + ' l ' + ((i % 4) - 2) * 8 + ' ' + (22 + (i % 3) * 8) + '" fill="none" stroke="#9c8462" stroke-width="1.6" opacity=".7"/>'; }
      s += '<path d="M140 296 H 720 M 372 228 V 520 M 560 300 V 520" fill="none" stroke="#b88f5a" stroke-width="7" opacity=".55"/>';
      s += '<path d="M140 296 H 720 M 372 228 V 520" fill="none" stroke="#5b4630" stroke-width="1.6" stroke-dasharray="6 4"/>';
      s += '<text x="24" y="40" class="era-t" fill="#5b4630">1928 · 개념도</text><text x="24" y="62" class="era-s" fill="#7b5a32">옛 지도 사진을 단순하게 다시 그린 그림 — 실제 지도·축척 아님</text>';
      s += '<g class="legend" fill="#5b4630"><text x="590" y="535">┄ 성곽 · ━ 큰길 · ╌ 전차길 (개념)</text></g>';
    } else {
      // 지금 (개념): 넓은 도로, 빌딩 블록
      for (var j = 0; j < 40; j++) { var bx = 150 + (j * 83) % 560, by = 100 + (j * 47) % 380; s += '<rect x="' + bx + '" y="' + by + '" width="' + (18 + (j % 4) * 8) + '" height="' + (14 + (j % 3) * 9) + '" fill="#163a3f" rx="2"/>'; }
      s += '<path d="M120 296 H 760 M 372 140 V 540 M 560 280 V 540 M 200 296 L 120 200 M 352 438 L 760 470" fill="none" stroke="#2f5d62" stroke-width="16"/>';
      s += '<path d="M120 296 H 760 M 372 140 V 540" fill="none" stroke="#6c9497" stroke-width="1.5" stroke-dasharray="10 8"/>';
      s += '<text x="24" y="40" class="era-t" fill="#cfe9ea">지금 · 개념도</text><text x="24" y="62" class="era-s" fill="#8fb7b9">지금 길을 단순하게 그린 그림 — 실제 지도·축척 아님</text>';
    }
    // 매장으로 (대중교통)
    s += '<path d="M196 300 C 150 270, 110 230, 60 200" fill="none" stroke="#F2A541" stroke-width="2.4" stroke-dasharray="3 7" stroke-linecap="round"/>';
    s += '<g class="shop-pin" transform="translate(50,190)"><rect x="-8" y="-40" width="150" height="34" rx="4" fill="' + (old ? '#0E7C86' : '#0E7C86') + '"/><text x="6" y="-17" fill="#fff" class="pin-t">연희우체국 2층 ↗</text><circle r="9" fill="#F2A541" stroke="#fff" stroke-width="2"/></g>';
    // 경로
    s += '<path d="' + routeD + '" fill="none" stroke="#3FD0D6" stroke-width="7" stroke-linecap="round" filter="url(#gl)" class="route-line"/>';
    s += '<path d="' + routeD + '" fill="none" stroke="#e9ffff" stroke-width="2" stroke-linecap="round"/>';
    STOPS.forEach(function (st, i) {
      var on = i === cur, done = hasStamp(st.no);
      s += '<g class="stop' + (on ? ' is-on' : '') + (done ? ' is-done' : '') + '" data-i="' + i + '" transform="translate(' + st.x + ',' + st.y + ')" tabindex="0" role="button" aria-label="정류장 ' + (i + 1) + ' ' + esc(st.place) + (done ? ' (도장 찍음)' : '') + '" aria-pressed="' + on + '">' +
        '<circle r="30" class="hit" fill="transparent"/><circle r="22" class="ring" fill="none" stroke="#F2A541" stroke-width="3"/>' +
        '<circle r="14" class="dot" fill="#F2A541"/><text y="5" text-anchor="middle" class="stop-n">' + (i + 1) + '</text>' +
        '<text y="-32" text-anchor="middle" class="stop-l" fill="' + (old ? '#2a2117' : '#EFE6D4') + '">' + esc(st.place) + '</text></g>';
    });
    svg.innerHTML = '<title id="routeSvgT">경성 A 코스 개념도 (' + (old ? '1928' : '지금') + ') — 정류장 5곳과 매장</title>' + s;
    svg.classList.toggle('is-now', !old);
    $$('.stop', svg).forEach(function (g) {
      g.addEventListener('click', function () { select(+g.dataset.i); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(+g.dataset.i); } });
    });
    $('#mapSrc').textContent = old ? '바탕: ' + MAPS.A.no + ' ' + MAPS.A.title + ' ' + MAPS.A.year + ' (소장품)을 보고 단순화 · 비교층 ' + MAPS.A2.no + ' (' + MAPS.A2.year + ')' : '지금 길도 손으로 단순하게 그린 개념도 (지도 타일 사용 안 함)';
  }
  $$('.seg-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      era = b.dataset.era;
      $$('.seg-btn').forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
      drawMap();
    });
  });

  function renderPanel() {
    var st = STOPS[cur], done = hasStamp(st.no);
    var more = st.img.length > 1 ? '<span class="mono more">사진 ' + (st.img.length) + '장 중 1장</span>' : '';
    $('#stopPanel').innerHTML =
      '<p class="mono panel-k">STOP 0' + (cur + 1) + ' · ' + esc(st.place) + ' <span class="ex">예시</span></p>' +
      '<div class="panel-ph" data-no="' + esc(st.no) + '">' + photo(st, 900, 'panel-img', true) + '</div>' +
      '<div class="panel-meta"><span class="mono">' + esc(st.no) + '</span><b class="mono">' + esc(st.year) + '</b></div>' +
      '<h3 class="panel-title">' + esc(st.title) + '</h3>' +
      '<p class="panel-sub">' + esc(st.kind) + (st.maker ? ' · ' + esc(st.maker) : '') + ' ' + more + '</p>' +
      '<p class="panel-note">이 정류장에서 멈추면 이 물건이 AR 카드로 떠올라요. 카드 속 연도는 물건의 연도예요 (지도는 1928년).</p>' +
      '<div class="panel-act"><button type="button" class="btn ' + (done ? 'btn-done' : 'btn-amber') + '" id="stampBtn"' + (done ? ' disabled' : '') + '>' + (done ? '도장 찍음 ✓' : '도장 찍기 (미리보기)') + '</button>' +
      '<button type="button" class="btn btn-line" id="nextStop">' + (cur < STOPS.length - 1 ? '다음 정류장 →' : '처음으로 ↺') + '</button></div>' +
      '<p class="mono panel-count">도장 ' + routeStampCount() + ' / 5 · 6번째는 매장에서만</p>';
    $('#stampBtn').addEventListener('click', function () { addStamp(st.no); renderPanel(); drawMap(); });
    $('#nextStop').addEventListener('click', function () { select((cur + 1) % STOPS.length); });
  }
  function renderList() {
    $('#stopList').innerHTML = STOPS.map(function (st, i) {
      return '<button type="button" role="listitem" class="stop-chip' + (i === cur ? ' is-on' : '') + (hasStamp(st.no) ? ' is-done' : '') + '" data-i="' + i + '" aria-pressed="' + (i === cur) + '"><span class="mono">' + (i + 1) + '</span>' + esc(st.place) + '</button>';
    }).join('') + '<span class="stop-chip stop-shop" role="listitem"><span class="mono">6</span>연희우체국 2층 · 매장</span>';
    $$('.stop-chip[data-i]').forEach(function (b) { b.addEventListener('click', function () { select(+b.dataset.i); }); });
  }
  function select(i) { cur = i; drawMap(); renderPanel(); renderList(); }

  /* ---------- 도감 ---------- */
  var filter = 'all';
  var FILTERS = [['all', '전체'], ['A', '경성'], ['S', '매장'], ['C', '수원'], ['D', '경주'], ['B', '부산']];
  $('#dexFilters').innerHTML = FILTERS.map(function (f) { return '<button type="button" class="seg-btn' + (f[0] === filter ? ' is-on' : '') + '" data-f="' + f[0] + '" aria-pressed="' + (f[0] === filter) + '">' + f[1] + '</button>'; }).join('');
  $$('#dexFilters .seg-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      filter = b.dataset.f;
      $$('#dexFilters .seg-btn').forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
      renderDex();
    });
  });
  function renderDex() {
    var seen = {};
    var list = DEX.filter(function (d) { if (seen[d.it.no]) return false; seen[d.it.no] = 1; return filter === 'all' || d.course === filter; });
    $('#dexGrid').innerHTML = list.map(function (d) {
      var it = d.it, done = hasStamp(it.no);
      return '<li class="dex-card' + (done ? ' is-done' : '') + '" data-no="' + esc(it.no) + '">' +
        '<div class="dex-ph">' + photo(it, 600, 'dex-img') + (done ? '<span class="dex-stamp mono" aria-label="도장 찍음">STAMP</span>' : '') + '</div>' +
        '<div class="dex-body"><p class="mono dex-k"><span class="course c-' + d.course + '">' + COURSE_NAME[d.course] + '</span> ' + esc(d.label) + '</p>' +
        '<h3>' + esc(it.title) + '</h3><p class="mono dex-m">' + esc(it.no) + ' · ' + esc(it.year) + '</p><p class="dex-kind">' + esc(it.kind || '') + '</p></div></li>';
    }).join('');
  }
  function renderStamps() {
    $('#dexCount').textContent = '내 도장 ' + routeStampCount() + ' / 6';
    renderDex();
  }

  /* ---------- 도시 코스 ---------- */
  var COURSES = [
    { code: 'A', city: '경성(서울)', map: MAPS.A, extra: MAPS.A2, time: '2시간 30분 · 약 4km', state: '1단계 첫 코스', cls: 'ok', stops: '정류장 5 + 매장 · 서대문 입체사진, 광화문 · 경회루 엽서, 남대문 부채' },
    { code: 'B', city: '부산', map: MAPS.B, time: '2시간 · 약 3.5km', state: '물건 찾는 중', cls: 'far', stops: '지금 데이터에선 장소 물건이 적어요 → 2단계. 부산해도(1955년 인쇄본)는 AR 소재에서 제외' },
    { code: 'C', city: '수원', map: MAPS.C, time: '2시간 · 약 3.5km', state: '2단계 후보', cls: 'mid', stops: '정조대왕능행도(수원행성) 석인본 AP20150325277 (1926)' },
    { code: 'D', city: '경주', map: MAPS.D, time: '2시간 · 약 3km', state: '2단계 후보', cls: 'mid', stops: '신라구도 경주고적도휘 ABKC150615671 (1926)' }
  ];
  $('#courseGrid').innerHTML = COURSES.map(function (c) {
    var m = c.map;
    return '<article class="course-card" data-no="' + esc(m.no) + '">' +
      '<div class="course-ph">' + photo(m, 700, 'course-img', true) + '<span class="code mono">' + c.code + '</span></div>' +
      '<div class="course-body"><p class="mono course-top"><span class="pill ' + c.cls + '">' + c.state + '</span> ' + c.time + ' <span class="ex">예시</span></p>' +
      '<h3>' + c.city + '</h3>' +
      '<p class="course-map"><span class="mono">' + esc(m.no) + '</span> ' + esc(m.title) + ' · ' + esc(m.year) + (m.maker ? ' · ' + esc(m.maker) : '') + '</p>' +
      (c.extra ? '<p class="course-map sub">비교층 <span class="mono">' + esc(c.extra.no) + '</span> ' + esc(c.extra.title) + ' · ' + esc(c.extra.year) + '</p>' : '') +
      '<p class="course-stops">' + esc(c.stops) + '</p></div></article>';
  }).join('');

  /* ---------- 대기 명단 (전송 없음) ---------- */
  var WKEY = 'tj026.waitlist';
  var form = $('#waitForm'), msg = $('#formMsg');
  function showSaved() {
    var w = store(WKEY);
    msg.textContent = w ? '저장됨 — ' + w.name + ' · ' + COURSE_NAME[w.course] + ' 코스 · ' + w.savedAt + ' (이 브라우저에만, 전송 안 됨)' : '';
    msg.classList.toggle('ok', !!w);
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.name.value.trim(), email = form.email.value.trim();
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = '이름과 메일 주소를 확인해 주세요.'; msg.classList.remove('ok'); (name ? form.email : form.name).focus(); return; }
    var modes = $$('input[name=mode]:checked', form).map(function (x) { return x.value; });
    store(WKEY, { name: name, email: email, course: form.course.value, modes: modes, savedAt: new Date().toLocaleDateString('ko-KR') });
    showSaved();
  });
  $('#clearWait').addEventListener('click', function () { try { localStorage.removeItem(WKEY); } catch (e) {} form.reset(); msg.textContent = '지웠어요.'; msg.classList.remove('ok'); });

  /* ---------- 시작 ---------- */
  select(0);
  renderStamps();
  showSaved();
  window.__tj026 = { stops: STOPS.length, dex: DEX.length };
})();
