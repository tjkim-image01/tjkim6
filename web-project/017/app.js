/* 기획안 017 · 시대 고증 · 촬영 소품 — 샘플 동작
   데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS) — 읽기만. 요금은 모두 예시, 폼은 전송하지 않음. */
(function () {
  'use strict';

  var ALL = (window.TJ_PHOTO_ITEMS || []).filter(function (x) { return x.yearNum >= 1850 && x.yearNum <= 1949; });
  var BY_NO = {};
  ALL.forEach(function (x) { BY_NO[x.no] = x; });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  var CAT = { MAP: '지도', PRINT: '판화 · 인쇄물', BOOK: '책', OBJECT: '물건' };

  /* ---------- 연대 · 시대 구분 ---------- */
  var DECADES = [1850, 1860, 1870, 1880, 1890, 1900, 1910, 1920, 1930, 1940];
  var ERAS = [
    { ko: '조선 후기', a: 1850, b: 1875 },
    { ko: '개항 · 개화기', a: 1876, b: 1896 },
    { ko: '대한제국', a: 1897, b: 1910 },
    { ko: '일제강점기', a: 1910, b: 1945 },
    { ko: '해방 뒤', a: 1945, b: 1949 }
  ];
  function eraOf(y) {
    for (var i = ERAS.length - 1; i >= 0; i--) if (y >= ERAS[i].a && y <= ERAS[i].b) return ERAS[i].ko;
    return '';
  }

  /* ---------- 장면 : 낱말 · 종류 가중치 (고증이 아니라 "어울릴 만한 종류" 정렬용) ---------- */
  var SCENES = [
    { id: 'study', ko: '서재', en: 'STUDY', icon: 'M4 18h16M6 18V8l6-3 6 3v10M9 11h6M9 14h6',
      cats: { BOOK: 3, PRINT: 1, MAP: 1, OBJECT: 1 },
      kw: ['족자', '화보', '도보', '읍지', '춘향', '초상', 'novel', 'roman', 'scholar', 'history', 'histoire', 'sketches', 'travel', 'reise', 'journey', 'telescope', 'alphabet', '개자원', '도록', '화폐고', 'souvenir', 'atlas', 'notes'] },
    { id: 'office', ko: '관청', en: 'GOV. OFFICE', icon: 'M3 20h18M5 20V10M19 20V10M9 20v-6h6v6M3 10l9-6 9 6',
      cats: { MAP: 3, BOOK: 1, PRINT: 1 },
      kw: ['측도', '총독부', '조약', 'traite', 'tratie', '보고서', 'government', '철도', 'railway', '교통', '지질', 'geolog', '천기도', '기상', '시가도', '도별', '현세', 'military', 'armee', 'service geographique', '삼림', '은행', '부기', '경제', '사단', '사정'] },
    { id: 'mission', ko: '선교사 집', en: 'MISSION HOUSE', icon: 'M12 3v6M9 6h6M5 21V12l7-4 7 4v9M10 21v-4h4v4',
      cats: { BOOK: 2, PRINT: 2, MAP: 1, OBJECT: 1 },
      kw: ['mission', 'church', 'eglise', 'catholi', '천주교', '기독교', 'presbyterian', 'repository', 'bible', '미사', 'gale', 'bishop', 'neighbors', 'morning calm', 'morgenstille', 'first fruits', 'sketches', 'independent', '독립신문', 'messbuch', 'mesbuch'] },
    { id: 'port', ko: '개항장 상점', en: 'TREATY-PORT SHOP', icon: 'M3 9l2-5h14l2 5M4 9h16v11H4zM9 20v-5h6v5M3 9c0 2 4 2 4 0 0 2 5 2 5 0 0 2 5 2 5 0 0 2 4 2 4 0',
      cats: { PRINT: 3, MAP: 2, OBJECT: 2, BOOK: 1 },
      kw: ['postcard', '엽서', 'poster', '광고', 'trade', 'commercial', 'chart', '해도', 'pilot', 'flags', 'maritime', '신문', 'journal', 'newspaper', 'news', 'illustr', 'bank', '은행', 'stamps', '우표', '박람회', 'exhibition', 'calendar', 'stereo', '인천', '부산', '진해', '원산', 'plaque', 'course indicator', '주권'] },
    { id: 'school', ko: '학교 교실', en: 'CLASSROOM', icon: 'M3 5h18v11H3zM7 20h10M12 16v4M6 9h6M6 12h9',
      cats: { MAP: 3, BOOK: 2, PRINT: 1 },
      kw: ['초등', '지리', '교과', '독본', '학교', 'school', '사회생활', '지리전공', 'alphabet', '삼재도', 'atlas', '조선전도', '전도', 'geograph', '지지', '사생과', '3년', 'orograph'] }
  ];
  var SCENE_BY = {};
  SCENES.forEach(function (s) { SCENE_BY[s.id] = s; });

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  ALL.forEach(function (x) { x._hay = norm(x.title + ' ' + (x.maker || '')); });

  function score(x, sc) {
    var hits = [];
    sc.kw.forEach(function (k) { if (x._hay.indexOf(norm(k)) >= 0 && hits.indexOf(k) < 0) hits.push(k); });
    return { s: hits.length * 3 + (sc.cats[x.cat] || 0), hits: hits };
  }

  /* ---------- 원본 / 복제 판정 (시안 규칙) ---------- */
  var RIGHTS = ['jacoulet', 'elizabeth keith', 'hasui', 'lilian may miller', 'siegler', 'hemingway', 'horace bristol', 'holzer'];
  function flags(x) {
    var h = x._hay, f = {};
    var isRepro = /영인본|reproduction|reprint|영인/i.test(x.title);
    var rights = RIGHTS.some(function (r) { return h.indexOf(r) >= 0; });
    f.repro = rights ? { k: 'warn', t: '복제: 권리 확인 필요' } : { k: 'ok', t: '복제 가능' };
    if (isRepro) f.orig = { k: 'na', t: '이 품목 자체가 영인본' };
    else if (!x.tier) f.orig = { k: 'warn', t: '원본: 등급 확인 필요' };
    else if (x.tier === 'D') f.orig = { k: 'warn', t: '원본: 스튜디오 촬영만 (협의)' };
    else f.orig = { k: 'ok', t: '원본 인서트 가능 · 직원 동반' };
    f.rights = rights; f.isRepro = isRepro;
    return f;
  }
  function flagHTML(f) {
    return '<span class="pill pill-' + f.repro.k + '">' + esc(f.repro.t) + '</span>' +
      '<span class="pill pill-' + f.orig.k + '">' + esc(f.orig.t) + '</span>';
  }

  /* ---------- 크기 ---------- */
  function parseSize(s) {
    if (!s || /["”]|inch/i.test(s)) return null;
    var m = String(s).replace(/,/g, '.').match(/(\d+(?:\.\d+)?)\s*[x×X]\s*(\d+(?:\.\d+)?)/);
    if (!m || !/cm|㎝/i.test(s)) return null;
    var w = +m[1], h = +m[2];
    if (!(w > 0 && h > 0) || w > 400 || h > 400) return null;
    return { w: w, h: h };
  }
  function sizeClass(d) {
    if (!d) return '실측 필요';
    var mx = Math.max(d.w, d.h);
    return mx <= 30 ? '소형 (A4 안팎)' : mx <= 60 ? '중형' : mx <= 100 ? '대형' : '특대형 (2인 운반)';
  }
  function scaleSVG(d) {
    if (!d) return '<p class="scale-none">크기 정보가 없거나 읽을 수 없어요 — 실측 필요</p>';
    var A4 = { w: 21, h: 29.7 };
    var maxH = Math.max(d.h, A4.h), totalW = d.w + A4.w + 10;
    var k = Math.min(260 / totalW, 150 / maxH);
    var W = 300, H = Math.round(maxH * k) + 34;
    var iw = d.w * k, ih = d.h * k, aw = A4.w * k, ah = A4.h * k;
    var base = H - 22;
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="소장품 ' + d.w + ' × ' + d.h + ' cm 를 A4 종이와 견준 그림">' +
      '<line x1="0" y1="' + base + '" x2="' + W + '" y2="' + base + '" class="sc-base"/>' +
      '<rect x="8" y="' + (base - ih) + '" width="' + iw + '" height="' + ih + '" class="sc-item"/>' +
      '<rect x="' + (8 + iw + 10 * k + 6) + '" y="' + (base - ah) + '" width="' + aw + '" height="' + ah + '" class="sc-a4"/>' +
      '<text x="8" y="' + (H - 6) + '" class="sc-t">소장품 ' + d.w + '×' + d.h + '</text>' +
      '<text x="' + (8 + iw + 10 * k + 6) + '" y="' + (H - 6) + '" class="sc-t sc-t2">A4</text></svg>';
  }

  /* ---------- 취급 메모 (시안 기본값) ---------- */
  function handling(x, d) {
    var n = [];
    if (x.cat === 'MAP') n.push('접힌 선을 따라서만 펼치기 — 반대로 접지 않기', '펼쳐 둘 때는 천으로 싼 문진 사용 (테이프 금지)');
    if (x.cat === 'BOOK') n.push('펼침 각도 120° 이하, 책 받침대 위에서만', '책장은 모서리 말고 가운데를 받쳐 넘기기');
    if (x.cat === 'PRINT') n.push('보호 슬리브 · 매트째로 다루기', '표면 문지르기 · 접기 금지');
    if (x.cat === 'OBJECT') n.push('본체를 받쳐 들기 — 손잡이 · 끈만 잡지 않기');
    if (d && Math.max(d.w, d.h) > 90) n.push('큰 물건 — 2인 이동, 말아서 옮기지 않기');
    if (x.yearNum < 1900) n.push('100년 넘은 종이 — 열 나는 조명을 가까이 두지 않기');
    n.push('원본은 직원만 만짐 · 배우 동작은 복제본으로 리허설', '음료 · 음식은 2m 밖');
    return n;
  }

  /* ---------- 저장 ---------- */
  var LS_CART = 'tj017.cart', LS_REQ = 'tj017.request';
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 화면은 동작 */ } }
  var cart = load(LS_CART, []).filter(function (c) { return BY_NO[c.no]; });

  /* ---------- 상태 ---------- */
  var state = { decade: 1890, scene: 'mission', year: '', older: false, shown: 12, rest: false, sel: null };
  var lastList = [], lastRest = [];

  /* ---------- 사진 실패 → 글자 카드 ---------- */
  TJPhoto.onMissing = function (img) {
    var box = img.closest('[data-ph]');
    if (!box) { img.style.display = 'none'; return; }
    var div = document.createElement('div');
    div.className = 'ph-missing';
    div.setAttribute('aria-hidden', 'true');
    div.innerHTML = '<span class="mono">' + esc(box.dataset.cat || '') + '</span><b class="mono">' + esc(box.dataset.year || '') +
      '</b><small>사진 준비 중</small>';
    img.replaceWith(div);
  };
  function photo(x, w, cls, eager) {
    var id = x.img && x.img[0];
    var inner = id ? TJPhoto.tag(id, { w: w, alt: '', cls: cls, eager: eager }) :
      '<div class="ph-missing" aria-hidden="true"><span class="mono">' + esc(CAT[x.cat]) + '</span><b class="mono">' + esc(x.yearNum) + '</b><small>사진 준비 중</small></div>';
    return '<div class="ph" data-ph data-cat="' + esc(CAT[x.cat]) + '" data-year="' + esc(x.yearNum) + '">' + inner + '</div>';
  }

  /* ---------- 히어로 ---------- */
  function hero() {
    var dist = { MAP: 0, PRINT: 0, BOOK: 0, OBJECT: 0 };
    ALL.forEach(function (x) { dist[x.cat]++; });
    $('#heroStats').innerHTML =
      '<div><dt>1850–1949 제작 · 사진 있음</dt><dd class="mono">' + ALL.length.toLocaleString() + '<small>점</small></dd></div>' +
      '<div><dt>지도 · 인쇄물 · 책</dt><dd class="mono">' + dist.MAP + ' · ' + dist.PRINT + ' · ' + dist.BOOK + '</dd></div>' +
      '<div><dt>원본을 내놓는 컷</dt><dd>클로즈업 인서트만</dd></div>';
    var pick = BY_NO['AMKC240307017'] || ALL.filter(function (x) { return x.cat === 'MAP' && x.yearNum === 1894; })[0] || ALL[0];
    if (pick) {
      $('#slatePhoto').innerHTML = photo(pick, 640, 'slate-img', true);
      $('#slNo').textContent = pick.no;
      $('#slEra').textContent = pick.yearNum + ' · ' + eraOf(pick.yearNum);
      $('#slCap').textContent = '예시 화면 — 소품: ' + pick.title.split('(')[0].trim() + ' · 실제 제작 사례가 아닙니다.';
    }
  }

  /* ---------- 찾기 컨트롤 ---------- */
  function buildControls() {
    var cnt = {};
    ALL.forEach(function (x) { var d = Math.floor(x.yearNum / 10) * 10; cnt[d] = (cnt[d] || 0) + 1; });
    $('#decades').innerHTML = DECADES.map(function (d) {
      return '<button type="button" class="chip dec" data-dec="' + d + '" aria-pressed="false"><b class="mono">' + d + 's</b><small>' + (cnt[d] || 0) + '점</small></button>';
    }).join('');
    var span = 1950 - 1850;
    $('#eraRuler').innerHTML = ERAS.map(function (e) {
      var l = (e.a - 1850) / span * 100, w = (Math.min(e.b + 1, 1950) - e.a) / span * 100;
      return '<span style="left:' + l + '%;width:' + w + '%"><i>' + e.ko + '</i></span>';
    }).join('');
    $('#scenes').innerHTML = SCENES.map(function (s) {
      return '<button type="button" class="chip scn" data-scene="' + s.id + '" aria-pressed="false">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + s.icon + '"/></svg><span><b>' + s.ko + '</b><small class="mono">' + s.en + '</small></span></button>';
    }).join('');

    $('#decades').addEventListener('click', function (e) {
      var b = e.target.closest('[data-dec]'); if (!b) return;
      state.decade = +b.dataset.dec; state.year = ''; state.shown = 12; state.rest = false; render(true);
    });
    $('#scenes').addEventListener('click', function (e) {
      var b = e.target.closest('[data-scene]'); if (!b) return;
      state.scene = b.dataset.scene; state.shown = 12; state.rest = false; render(true);
    });
    $('#sceneYear').addEventListener('change', function () { state.year = this.value; state.shown = 12; render(true); });
    $('#older').addEventListener('change', function () { state.older = this.checked; state.shown = 12; render(true); });
    $('#moreBtn').addEventListener('click', function () { state.shown += 12; render(false); });
    $('#restBtn').addEventListener('click', function () { state.rest = !state.rest; render(false); });

    // 폼의 연대 · 장면 선택
    $('#fDecade').innerHTML = DECADES.map(function (d) { return '<option value="' + d + '">' + d + '년대</option>'; }).join('');
    $('#fScene').innerHTML = SCENES.map(function (s) { return '<option value="' + s.id + '">' + s.ko + '</option>'; }).join('') + '<option value="other">기타</option>';
  }

  function compute() {
    var sc = SCENE_BY[state.scene];
    var hi = state.year ? +state.year : state.decade + 9;
    var lo = state.older ? state.decade - 20 : state.decade;
    var pool = ALL.filter(function (x) { return x.yearNum >= lo && x.yearNum <= hi; });
    var scored = pool.map(function (x) { var r = score(x, sc); return { x: x, s: r.s, hits: r.hits }; });
    scored.sort(function (a, b) {
      return b.s - a.s || (b.x.img.length - a.x.img.length) || Math.abs(a.x.yearNum - hi) - Math.abs(b.x.yearNum - hi);
    });
    // 같은 연재물 · 같은 책이 줄줄이 나오지 않게, 제목 앞부분이 겹치면 뒤로 미룬다
    var seen = {}, first = [], later = [];
    scored.forEach(function (r) {
      var key = norm(r.x.title).replace(/[^a-z0-9가-힣]/g, '').slice(0, 14);
      (seen[key] ? later : first).push(r); seen[key] = 1;
    });
    scored = first.filter(function (r) { return r.hits.length; }).concat(later.filter(function (r) { return r.hits.length; }),
      first.filter(function (r) { return !r.hits.length; }), later.filter(function (r) { return !r.hits.length; }));
    return {
      lo: lo, hi: hi, pool: pool,
      list: scored.filter(function (r) { return r.hits.length; }),
      rest: scored.filter(function (r) { return !r.hits.length; })
    };
  }

  function card(r, i) {
    var x = r.x, f = flags(x);
    var why = r.hits.length ? '낱말 “' + esc(r.hits.slice(0, 2).join('”, “')) + '”' : '연도만 맞음 · ' + esc(CAT[x.cat]);
    var inCart = cart.some(function (c) { return c.no === x.no; });
    return '<article class="frame' + (state.sel === x.no ? ' is-sel' : '') + '">' +
      '<p class="fr-no mono"><span>' + String(i + 1).padStart(2, '0') + '</span><span>' + esc(x.no) + '</span></p>' +
      photo(x, 480, 'fr-img') +
      '<div class="fr-body">' +
        '<p class="fr-meta mono"><b>' + x.yearNum + '</b> · ' + esc(CAT[x.cat]) + (x.size ? ' · ' + esc(x.size.slice(0, 22)) : '') + '</p>' +
        '<h3 class="fr-title">' + esc(x.title) + '</h3>' +
        '<p class="fr-why">추천 이유: 제작 ' + x.yearNum + ' · ' + why + '</p>' +
        '<div class="fr-flags">' + flagHTML(f) + '</div>' +
        '<div class="fr-btns">' +
          '<button type="button" class="btn btn-sm btn-amber" data-sheet="' + esc(x.no) + '">프롭 시트</button>' +
          '<button type="button" class="btn btn-sm btn-line" data-add="' + esc(x.no) + '"' + (inCart ? ' aria-pressed="true"' : '') + '>' + (inCart ? '담김 ✓' : '+ 담기') + '</button>' +
        '</div>' +
      '</div></article>';
  }

  function render(resetSheet) {
    document.querySelectorAll('[data-dec]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.dec === state.decade)); });
    document.querySelectorAll('[data-scene]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.scene === state.scene)); });
    var ys = $('#sceneYear');
    var opts = '<option value="">' + state.decade + '년대 전체</option>';
    for (var y = state.decade; y <= state.decade + 9; y++) opts += '<option value="' + y + '"' + (String(y) === state.year ? ' selected' : '') + '>' + y + '년 장면 (그 뒤 제작품 빼기)</option>';
    ys.innerHTML = opts;
    $('#older').checked = state.older;

    var c = compute(), sc = SCENE_BY[state.scene];
    lastList = c.list; lastRest = c.rest;
    var list = c.list.slice(0, state.shown);
    var html = list.map(card).join('');
    if (state.rest && c.rest.length) {
      html += '<p class="rest-sep mono">연도만 맞는 다른 소장품 — 장면 낱말 없음</p>' +
        c.rest.slice(0, 24).map(function (r, i) { return card(r, list.length + i); }).join('');
    }
    if (!html) html = '<p class="empty">장면 낱말이 맞는 소장품이 없어요. 아래 "연도만 맞는 다른 소장품"을 펼치거나, "앞선 20년"을 켜거나, 다른 연대를 골라 보세요.</p>';
    $('#results').innerHTML = html;

    $('#resSummary').innerHTML = '<b class="mono">' + c.lo + '–' + c.hi + '</b> 제작 · <b>' + sc.ko + '</b> — 장면 낱말이 맞는 소장품 <b class="mono">' + c.list.length +
      '</b>점 <span class="muted">/ 같은 연도 범위 전체 ' + c.pool.length + '점</span>';
    var more = $('#moreBtn');
    more.hidden = c.list.length <= state.shown;
    more.textContent = '더 보기 (' + Math.max(0, c.list.length - state.shown) + '점 남음)';
    var rb = $('#restBtn');
    rb.hidden = !c.rest.length;
    rb.textContent = state.rest ? '연도만 맞는 것 접기' : '연도만 맞는 다른 소장품 ' + c.rest.length + '점 보기';

    // 폼 기본값 연동
    $('#fDecade').value = String(state.decade);
    $('#fScene').value = state.scene;

    if (resetSheet || !state.sel) {
      var first = (c.list[0] || c.rest[0]);
      if (first) { state.sel = first.x.no; renderSheet(); }
    }
  }

  /* ---------- 프롭 시트 ---------- */
  function renderSheet() {
    var x = BY_NO[state.sel]; if (!x) return;
    var f = flags(x), d = parseSize(x.size), sc = SCENE_BY[state.scene];
    var imgs = (x.img || []).slice(0, 4);
    var desc = (x.desc || '').trim();
    if (desc.length > 360) desc = desc.slice(0, 360) + '…';
    var inCart = cart.filter(function (c) { return c.no === x.no; })[0];
    var main = photo(x, 1000, 'sh-img', true);
    $('#propSheet').innerHTML =
      '<header class="sh-head">' +
        '<p class="mono">PROP SHEET · 017 · <b>' + esc(x.no) + '</b></p>' +
        '<p class="sh-note">시대가 맞는 소장품 — 장면 고증 주장 아님 · ' + sc.ko + ' · ' + state.decade + 's</p>' +
      '</header>' +
      '<div class="sh-grid">' +
        '<div class="sh-media">' +
          '<div class="sh-main" id="shMain">' + main + '</div>' +
          (imgs.length > 1 ? '<div class="sh-thumbs" role="group" aria-label="다른 사진">' + imgs.map(function (id, i) {
            return '<button type="button" class="sh-th" data-th="' + esc(id) + '" aria-label="사진 ' + (i + 1) + ' 보기" aria-pressed="' + (i === 0) + '">' +
              '<span class="ph" data-ph data-cat="' + esc(CAT[x.cat]) + '" data-year="' + x.yearNum + '">' + TJPhoto.tag(id, { w: 160, alt: '' }) + '</span></button>';
          }).join('') + '</div>' : '') +
        '</div>' +
        '<div class="sh-info">' +
          '<h3 class="sh-title">' + esc(x.title) + '</h3>' +
          '<div class="sh-flags">' + flagHTML(f) + '</div>' +
          '<dl class="sh-table">' +
            '<div><dt>품번</dt><dd class="mono">' + esc(x.no) + '</dd></div>' +
            '<div><dt>종류</dt><dd>' + esc(CAT[x.cat]) + '</dd></div>' +
            '<div><dt>제작 연도</dt><dd class="mono">' + esc(x.year || x.yearNum) + ' <span class="muted">· ' + eraOf(x.yearNum) + '</span></dd></div>' +
            '<div><dt>제작 · 출처</dt><dd>' + esc(x.maker || '—') + '</dd></div>' +
            '<div><dt>크기</dt><dd class="mono">' + esc(x.size || '—') + ' <span class="muted">· ' + sizeClass(d) + '</span></dd></div>' +
            '<div><dt>상태 (데이터)</dt><dd>' + esc(x.cond || '기록 없음 — 출고 전 점검') + '</dd></div>' +
            '<div><dt>가격대 등급</dt><dd class="mono">' + esc(x.tier || '—') + ' <span class="muted">· 원본 인서트 배수에 씀 (예시)</span></dd></div>' +
          '</dl>' +
          '<div class="sh-scale"><p class="mono">크기 비교</p>' + scaleSVG(d) + '</div>' +
          '<div class="sh-handle"><p class="mono">취급 메모 <span class="muted">— 시안 기본값, 원본 점검 뒤 확정</span></p><ul>' +
            handling(x, d).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
          (desc ? '<details class="sh-desc"><summary>소장품 설명 (데이터 원문)</summary><p>' + esc(desc) + '</p></details>' : '') +
          '<div class="sh-actions">' +
            '<button type="button" class="btn btn-amber" data-add-mode="repro" data-no="' + esc(x.no) + '"' + (f.rights ? ' disabled title="권리 확인 뒤 가능"' : '') + '>' +
              (inCart && inCart.mode === 'repro' ? '복제로 담김 ✓' : '복제 소품으로 담기') + '</button>' +
            '<button type="button" class="btn btn-line" data-add-mode="insert" data-no="' + esc(x.no) + '"' + (f.isRepro ? ' disabled title="영인본이라 원본 인서트 없음"' : '') + '>' +
              (inCart && inCart.mode === 'insert' ? '원본 인서트로 담김 ✓' : '원본 인서트로 담기') + '</button>' +
            '<button type="button" class="btn btn-ghost" id="printBtn">시트 인쇄</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  $('#propSheet').addEventListener('click', function (e) {
    var th = e.target.closest('[data-th]');
    if (th) {
      var x = BY_NO[state.sel];
      $('#shMain').innerHTML = '<div class="ph" data-ph data-cat="' + esc(CAT[x.cat]) + '" data-year="' + x.yearNum + '">' + TJPhoto.tag(th.dataset.th, { w: 1000, alt: '', cls: 'sh-img', eager: true }) + '</div>';
      document.querySelectorAll('.sh-th').forEach(function (b) { b.setAttribute('aria-pressed', String(b === th)); });
      return;
    }
    var add = e.target.closest('[data-add-mode]');
    if (add) { setCart(add.dataset.no, add.dataset.addMode); renderSheet(); return; }
    if (e.target.closest('#printBtn')) window.print();
  });

  $('#results').addEventListener('click', function (e) {
    var s = e.target.closest('[data-sheet]');
    if (s) {
      state.sel = s.dataset.sheet; renderSheet();
      document.querySelectorAll('.frame').forEach(function (fr) { fr.classList.toggle('is-sel', !!fr.querySelector('[data-sheet="' + state.sel + '"]')); });
      var sh = $('#propSheet');
      sh.scrollIntoView({ behavior: 'smooth', block: 'start' });
      sh.focus({ preventScroll: true });
      return;
    }
    var a = e.target.closest('[data-add]');
    if (a) {
      var no = a.dataset.add;
      var has = cart.some(function (c) { return c.no === no; });
      if (has) removeCart(no); else setCart(no, flags(BY_NO[no]).rights ? 'insert' : 'repro');
      var now = cart.some(function (c) { return c.no === no; });
      a.textContent = now ? '담김 ✓' : '+ 담기';
      a.setAttribute('aria-pressed', String(now));
      if (state.sel === no) renderSheet();
    }
  });

  /* ---------- 담은 소품 ---------- */
  function setCart(no, mode) {
    var ex = cart.filter(function (c) { return c.no === no; })[0];
    if (ex) ex.mode = mode; else cart.push({ no: no, mode: mode });
    save(LS_CART, cart); renderCart();
  }
  function removeCart(no) {
    cart = cart.filter(function (c) { return c.no !== no; });
    save(LS_CART, cart); renderCart();
  }
  function renderCart() {
    $('#cartCount').textContent = cart.length;
    $('#navCount').textContent = cart.length;
    var ul = $('#cartList');
    if (!cart.length) {
      ul.innerHTML = '<li class="cart-empty">아직 없어요. 장면 찾기에서 “+ 담기”를 눌러 보세요.</li>';
      $('#cartSum').textContent = '';
      return;
    }
    ul.innerHTML = cart.map(function (c) {
      var x = BY_NO[c.no], f = flags(x);
      return '<li><div class="ci-top"><span class="mono">' + esc(x.no) + ' · ' + x.yearNum + '</span>' +
        '<button type="button" class="ci-x" data-rm="' + esc(x.no) + '" aria-label="' + esc(x.no) + ' 빼기">×</button></div>' +
        '<p class="ci-title">' + esc(x.title) + '</p>' +
        '<div class="ci-mode" role="group" aria-label="' + esc(x.no) + ' 공급 방식">' +
          '<button type="button" data-mode="repro" data-no="' + esc(x.no) + '" aria-pressed="' + (c.mode === 'repro') + '"' + (f.rights ? ' disabled' : '') + '>복제</button>' +
          '<button type="button" data-mode="insert" data-no="' + esc(x.no) + '" aria-pressed="' + (c.mode === 'insert') + '"' + (f.isRepro ? ' disabled' : '') + '>원본 인서트</button>' +
        '</div></li>';
    }).join('');
    var r = cart.filter(function (c) { return c.mode === 'repro'; }).length;
    $('#cartSum').textContent = '복제 ' + r + '점 · 원본 인서트 ' + (cart.length - r) + '점';
    leadTime();
  }
  $('#cartList').addEventListener('click', function (e) {
    var rm = e.target.closest('[data-rm]');
    if (rm) { removeCart(rm.dataset.rm); syncFrames(); if (state.sel) renderSheet(); return; }
    var m = e.target.closest('[data-mode]');
    if (m && !m.disabled) { setCart(m.dataset.no, m.dataset.mode); if (state.sel === m.dataset.no) renderSheet(); }
  });
  function syncFrames() {
    document.querySelectorAll('[data-add]').forEach(function (a) {
      var now = cart.some(function (c) { return c.no === a.dataset.add; });
      a.textContent = now ? '담김 ✓' : '+ 담기'; a.setAttribute('aria-pressed', String(now));
    });
  }

  /* ---------- 요금표 (예시) ---------- */
  var RATES = [
    { no: 'A-1', t: '고증 상담', d: '대본 · 미술 설정 검토, 1시간 (대면 · 화상)', p: '30만 원', u: '회' },
    { no: 'A-2', t: '장면 소품 리스트', d: '장면 1개당 후보 10~20점 + 프롭 시트 PDF', p: '50만 원', u: '장면' },
    { no: 'B-1', t: '복제 소품 · 소형', d: 'A4 이하 · 종이 질감 출력 · 뒷면 복제 표시', p: '판매 5만 원 / 대여 주 2만 원', u: '점' },
    { no: 'B-2', t: '복제 소품 · 대형', d: 'A2~A0 · 접힘 · 노화 처리 선택', p: '판매 15만 원 / 대여 주 6만 원', u: '점' },
    { no: 'C-1', t: '원본 인서트 입회', d: '직원 1인 동행, 원본 직접 취급 · 반일 4시간', p: '40만 원 × 등급 배수', u: '반일' },
    { no: 'C-2', t: '원본 인서트 입회 · 종일', d: '8시간, 장비(장갑 · 받침대 · 문진) 포함', p: '70만 원 × 등급 배수', u: '일' },
    { no: 'D', t: '크레딧 표기', d: '"자료 협조 TJKIM COLLECTION" 엔딩 크레딧', p: '상담료 20% 할인', u: '작품' },
    { no: 'E', t: '보증금 · 보험', d: '대여 · 원본 인서트 때 보증금과 파손 보험을 누가 드는지', p: '계약 때 정함', u: '건', chk: true }
  ];
  var TIERS = [['A', '× 1.0'], ['B', '× 1.2'], ['C', '× 1.5'], ['D', '스튜디오 촬영만 · 협의']];
  function rates() {
    $('#rateGrid').innerHTML = RATES.map(function (r) {
      return '<div class="rate' + (r.chk ? ' rate-chk' : '') + '"><p class="rate-no mono">' + r.no + '</p><h3>' + r.t + '</h3><p class="rate-d">' + r.d + '</p>' +
        '<p class="rate-p"><b>' + r.p + '</b> <span class="mono">/ ' + r.u + '</span></p><span class="ex-tag sm">예시</span></div>';
    }).join('');
    $('#tierList').innerHTML = TIERS.map(function (t) { return '<li><b class="mono">' + t[0] + '</b><span>' + t[1] + '</span></li>'; }).join('');
  }

  /* ---------- 진행 순서 ---------- */
  var STEPS = [
    ['D-28', '문의', '촬영일 · 장소 · 장면 연도 · 대본 일부'],
    ['D-25', '고증 상담', '장면별로 연대와 필요한 종이 소품 정리'],
    ['D-21', '후보 리스트', '연도 맞는 소장품 + 프롭 시트 전달'],
    ['D-18', '견적 · 계약', '보험 · 복제 표시 · 크레딧 확인'],
    ['D-14', '복제 제작', '견본 1장 확인 → 본 제작 (5~10일)'],
    ['D-3', '납품', '복제 소품 택배 · 직접 전달'],
    ['D-day', '인서트 입회', '원본은 직원이 현장에서 직접 취급'],
    ['D+7', '회수 · 점검', '대여품 회수, 원본 상태 기록 · 크레딧 확인']
  ];
  function timeline() {
    $('#timeline').innerHTML = STEPS.map(function (s, i) {
      return '<li class="tl"><p class="tl-d mono">' + s[0] + '</p><p class="tl-n mono">' + String(i + 1).padStart(2, '0') + '</p><h3>' + s[1] + '</h3><p>' + s[2] + '</p></li>';
    }).join('');
  }

  /* ---------- 문의 폼 ---------- */
  var form = $('#reqForm');
  function dayDiff(a, b) { return Math.round((b - a) / 86400000); }
  function parseD(v) { if (!v) return null; var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
  function leadTime() {
    var el = $('#leadTime');
    var s = parseD(form.shootStart.value), e = parseD(form.shootEnd.value), dl = parseD(form.deadline.value);
    var msg = [], warn = false;
    if (s && e) {
      if (e < s) { msg.push('촬영 종료일이 시작일보다 앞서요.'); warn = true; }
      else msg.push('촬영 ' + (dayDiff(s, e) + 1) + '일');
    }
    if (dl) {
      var lead = dayDiff(today(), dl);
      msg.push('납품까지 ' + lead + '일');
      if (s && dl > s) { msg.push('납품 마감이 촬영 시작보다 늦어요.'); warn = true; }
      var needRepro = form.querySelector('[name=need][value=repro]').checked || cart.some(function (c) { return c.mode === 'repro'; });
      if (needRepro && lead < 10) { msg.push('복제 제작은 보통 10일 이상 필요해요 (예시 기준) — 급행 견적으로 안내'); warn = true; }
      if (lead < 0) { msg.push('마감일이 이미 지났어요.'); warn = true; }
    }
    el.textContent = msg.join(' · ');
    el.classList.toggle('is-warn', warn);
    return !warn;
  }
  ['shootStart', 'shootEnd', 'deadline'].forEach(function (n) { form[n].addEventListener('change', leadTime); });
  form.addEventListener('change', function (e) { if (e.target.name === 'need') leadTime(); });

  // 이전에 저장한 값 복원
  (function restore() {
    var r = load(LS_REQ, null); if (!r) return;
    ['title', 'kind', 'company', 'email', 'shootStart', 'shootEnd', 'deadline', 'locType', 'region', 'memo'].forEach(function (k) { if (r[k] != null && form[k]) form[k].value = r[k]; });
  })();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var err = [];
    var req = ['title', 'kind', 'email', 'shootStart', 'shootEnd', 'deadline', 'locType'];
    var names = { title: '작품 제목', kind: '제작 형태', email: '이메일', shootStart: '촬영 시작일', shootEnd: '촬영 종료일', deadline: '납품 마감', locType: '촬영 장소' };
    req.forEach(function (k) {
      var el = form[k], bad = !el.value.trim() || (k === 'email' && !el.checkValidity());
      el.setAttribute('aria-invalid', String(bad));
      if (bad) err.push(names[k]);
    });
    var timeOk = leadTime();
    var s = parseD(form.shootStart.value), en = parseD(form.shootEnd.value), dl = parseD(form.deadline.value);
    var hard = (s && en && en < s) || (s && dl && dl > s);
    if (err.length || hard) {
      $('#formErr').textContent = err.length ? '빠진 칸: ' + err.join(', ') : '날짜를 확인해 주세요 — ' + $('#leadTime').textContent;
      var firstBad = form.querySelector('[aria-invalid=true]') || form.shootStart;
      firstBad.focus();
      return;
    }
    $('#formErr').textContent = '';
    var data = {};
    ['title', 'kind', 'company', 'email', 'shootStart', 'shootEnd', 'deadline', 'locType', 'region', 'decade', 'scene', 'memo'].forEach(function (k) { data[k] = form[k].value; });
    data.need = Array.prototype.map.call(form.querySelectorAll('[name=need]:checked'), function (c) { return c.parentNode.textContent.trim(); });
    data.items = cart.slice();
    data.savedAt = new Date().toISOString();
    save(LS_REQ, data);
    var box = $('#saved');
    box.hidden = false;
    box.innerHTML = '<p class="mono saved-k">REQUEST SAVED · 로컬 저장</p>' +
      '<h3>시안이라 전송되지 않았어요</h3>' +
      '<p>이 브라우저에만 저장했습니다. 실제 서비스라면 담당자가 영업일 1일 안에 연락하는 흐름이에요 (예시).</p>' +
      '<dl class="saved-dl">' +
        '<div><dt>작품</dt><dd>' + esc(data.title) + ' · ' + esc(data.kind) + '</dd></div>' +
        '<div><dt>촬영</dt><dd class="mono">' + esc(data.shootStart) + ' → ' + esc(data.shootEnd) + '</dd></div>' +
        '<div><dt>납품 마감</dt><dd class="mono">' + esc(data.deadline) + '</dd></div>' +
        '<div><dt>장소</dt><dd>' + esc(data.locType) + (data.region ? ' · ' + esc(data.region) : '') + '</dd></div>' +
        '<div><dt>장면</dt><dd>' + esc(data.decade) + '년대 · ' + esc((SCENE_BY[data.scene] || { ko: '기타' }).ko) + '</dd></div>' +
        '<div><dt>요청</dt><dd>' + esc(data.need.join(', ') || '—') + '</dd></div>' +
        '<div><dt>담은 소품</dt><dd>' + data.items.length + '점</dd></div>' +
      '</dl>' + (timeOk ? '' : '<p class="saved-warn">일정 주의: ' + esc($('#leadTime').textContent) + '</p>');
    box.focus();
  });
  $('#formReset').addEventListener('click', function () {
    form.reset();
    form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
    $('#formErr').textContent = ''; $('#leadTime').textContent = ''; $('#saved').hidden = true;
    try { localStorage.removeItem(LS_REQ); } catch (e) { /* 무시 */ }
    $('#fDecade').value = String(state.decade); $('#fScene').value = state.scene;
  });

  /* ---------- 시작 ---------- */
  hero();
  buildControls();
  rates();
  timeline();
  render(true);
  renderCart();
  leadTime();
})();
