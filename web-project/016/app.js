/* 016 월간 진품 상자 — 샘플 동작
   데이터: window.TJ_PHOTO_ITEMS (읽기만). 전송 없음, 저장은 localStorage 만. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* ---------- 1. 후보 물건 고르기 ----------
     A·B 등급, MAP/PRINT/BOOK, 사진 있음.
     빼는 것: 영인본·복제·재판, 현대 작가 에디션(Banksy 등), 춘화, Lot 표기(구매 기록), 제목 없는 것 */
  var RAW = window.TJ_PHOTO_ITEMS || [];
  var BAD = /reproduc|reprint|영인|복제|facsimile|replica|banksy|basquiat|hockney|춘화|shunga|\blot\b|can't see|\(after\)/i;
  var seen = {};
  var BASE = RAW.filter(function (x) {
    if (x.tier !== 'A' && x.tier !== 'B') return false;
    if (x.cat === 'OBJECT' || !x.img || !x.img.length) return false;
    if (BAD.test([x.title, x.maker, x.desc].join(' '))) return false;
    if (seen[x.no]) return false;
    seen[x.no] = 1;
    return true;
  });
  var BY_NO = {};
  BASE.forEach(function (x) { BY_NO[x.no] = x; });

  var CAT = { MAP: '지도', PRINT: '판화·인쇄물', BOOK: '책' };
  var SEASON = ['겨울', '겨울', '봄', '봄', '봄', '여름', '여름', '여름', '가을', '가을', '가을', '겨울'];
  var y = function (x) { return x.yearNum || 0; };
  var T = function (x) { return x.title || ''; };

  // 12달 주제. test = 이 주제 후보인가. tags = 취향 질문 점수용
  var THEMES = [
    { name: '아틀라스 표지의 달', en: 'Atlas title pages', blurb: '1600~1700년대 지도책의 첫 장(표제지). 새해 첫 상자로 벽에 걸기 좋은 장식 판화.',
      tags: { wall: 2, world: 2, deco: 2 }, test: function (x) { return /^title page/i.test(T(x)); } },
    { name: '코레아가 그려진 지도', en: 'Corea on western maps', blurb: '1600~1800년대 서양 지도책에서 한반도가 나오는 지도 낱장.',
      tags: { map: 2, korea: 2, wall: 1 }, test: function (x) { return x.cat === 'MAP' && y(x) && y(x) < 1900 && /cor[eé]e|corea|korea|kau-li/i.test(T(x)); } },
    { name: '꽃과 동물의 달', en: 'Flowers & animals', blurb: '꽃 판화와 동물·식물 지도. 사진 있는 A·B 중 새 그림은 1~2점뿐이라 "새의 달" 대신 묶었어요.',
      tags: { nature: 3, kids: 2, wall: 1 }, test: function (x) { return /^flowers|animals|plants|with birds/i.test(T(x)); } },
    { name: '금강산의 달', en: 'Diamond Mountain', blurb: '1910~40년대 금강산 사진첩·그림엽서·조감도. 봄 나들이 철의 상자.',
      tags: { landscape: 3, korea: 2, desk: 1 }, test: function (x) { return y(x) && y(x) < 1990 && /금강산|kongo|keum gang|diamond mountain/i.test(T(x)); } },
    { name: '서양 화가가 그린 조선 사람', en: 'Koreans in western prints', blurb: '1800년대 서양 항해기·여행기에 실린 조선 사람 그림. 가정의 달 상자.',
      tags: { people: 3, korea: 2, wall: 1 }, test: function (x) { return x.cat === 'PRINT' && y(x) && y(x) < 1900 && !/tipi/i.test(T(x)) && /fischer|pecheur|fisher|islanders|quelpart|mandarin|corean chief|chef coreen|koorai|siebolt|general coreen|portrait/i.test(T(x)); } },
    { name: '바다의 달', en: 'Sea charts & oceans', blurb: '해도, 바다와 군도 지도, 신호 깃발표. 여름 바다로 가는 상자.',
      tags: { sea: 3, map: 2, kids: 1, world: 1 }, test: function (x) { return x.cat !== 'BOOK' && /ocean|archipel|entr[ée]e de canton|antarctic|pacific islands|pilot signals|해도/i.test(T(x)); } },
    { name: '여행 지도의 달', en: 'Travel maps, 1920s–60s', blurb: '1920~60년대 잡지 부록 세계 지도들. 여름휴가 철의 여행 지도.',
      tags: { map: 2, world: 3, kids: 1, desk: 1 }, test: function (x) { return x.cat === 'MAP' && /^AMKC230720125-/.test(x.no); } },
    { name: '그림 신문 속 코레아', en: 'Korea in illustrated papers', blurb: '1880~1920년대 프랑스·미국 그림 신문에 실린 한국 기사 지면.',
      tags: { news: 3, korea: 2, desk: 1 }, test: function (x) { return /petit journal|univers illustr|l'illustration|monde illustr|france illustr|frank leslie|petit parisien|pelerin|republique illustr/i.test(T(x)); } },
    { name: '옛 지형도의 달', en: 'Topographic sheets', blurb: '1:25,000·1:50,000 지형도 낱장. 우리 동네의 40~50년 전 모습.',
      tags: { map: 2, korea: 2, desk: 2 }, test: function (x) { return x.cat === 'MAP' && /지형도|地形圖/.test(T(x)); } },
    { name: '옛 잡지의 달', en: 'The Korean Repository', blurb: '1896~1898년 영문 월간지 The Korean Repository 낱권. 독서의 계절 상자.',
      tags: { news: 3, korea: 2, desk: 2 }, test: function (x) { return /korean repository/i.test(T(x)); } },
    { name: '19세기 아시아 지도', en: 'Asia in 19th-c. atlases', blurb: '1700~1800년대 독일·프랑스 지도책의 중국·일본·동인도 지도.',
      tags: { map: 3, world: 2, wall: 2 }, test: function (x) { return x.cat === 'MAP' && y(x) && y(x) < 1900 && !/cor[eé]e|corea|korea/i.test(T(x)); } },
    { name: '목판화와 그림엽서', en: 'Woodblocks & postcards', blurb: '폴 자쿨레 목판화와 1920~30년대 그림엽서. 연말 선물 같은 마지막 상자.',
      tags: { people: 1, landscape: 2, desk: 2, gift: 2 }, test: function (x) { return !/war|attack|격전/i.test(T(x)) && /jacoulet|postcard|엽서/i.test(T(x)); } }
  ];

  // 한 물건은 한 주제에만 (앞 달이 먼저 가져감). 설명 있는 것을 앞으로
  var used = {};
  THEMES.forEach(function (th, i) {
    th.m = i + 1;
    th.season = SEASON[i];
    th.pool = BASE.filter(function (x) { return !used[x.no] && th.test(x); });
    th.pool.forEach(function (x) { used[x.no] = 1; });
    th.pool.sort(function (a, b) { return (cleanDesc(b) ? 1 : 0) - (cleanDesc(a) ? 1 : 0) || y(a) - y(b); });
    th.a = th.pool.filter(function (x) { return x.tier === 'A'; }).length;
    th.b = th.pool.length - th.a;
    th.maps = th.pool.filter(function (x) { return x.cat === 'MAP'; }).length;
    th.prints = th.pool.filter(function (x) { return x.cat === 'PRINT'; }).length;
    var ys = th.pool.map(y).filter(Boolean);
    th.yr = ys.length ? Math.min.apply(null, ys) + '–' + Math.max.apply(null, ys) : '';
    // 시대 비율 (취향 질문용, 데이터에서 계산)
    th.era = { old: 0, c19: 0, modern: 0 };
    ys.forEach(function (v) { th.era[v < 1800 ? 'old' : v < 1900 ? 'c19' : 'modern'] += 1 / ys.length; });
  });
  var POOL_TOTAL = THEMES.reduce(function (s, t) { return s + t.pool.length; }, 0);
  window.TJ016 = { THEMES: THEMES, BASE: BASE }; // 점검용

  /* ---------- 2. 사진 / 글자 카드 ---------- */
  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var ph = img.closest('.ph');
      if (ph) ph.classList.add('no-photo');
    };
  }
  // 사진 실패 시 .ph 가 "종류 · 연도" 글자 카드가 된다 (제목은 옆 캡션에만 → 두 번 안 나옴)
  function ph(x, w, cls, eager) {
    var lbl = (CAT[x.cat] || '') + (x.year ? ' · ' + x.year : '');
    var img = window.TJPhoto ? TJPhoto.tag(x.img[0], { w: w || 480, alt: x.title, eager: eager }) : '';
    return '<div class="ph ' + (cls || '') + '" data-label="' + esc(lbl) + '">' + img + '</div>';
  }
  function setPh(el, x, w) {
    el.classList.remove('no-photo');
    el.setAttribute('data-label', (CAT[x.cat] || '') + (x.year ? ' · ' + x.year : ''));
    el.innerHTML = window.TJPhoto ? TJPhoto.tag(x.img[0], { w: w || 640, alt: x.title, eager: true }) : '';
  }

  // 설명: 데이터 그대로. 구매처·출처 메모로 보이는 것은 쓰지 않는다
  function cleanDesc(x) {
    var d = String(x.desc || '').replace(/\s+/g, ' ').trim();
    if (d.length < 12) return '';
    if (/ebay|invaluable|catawiki|saleroom|구입|구매|낙찰|박물관\s?\d/i.test(d)) return '';
    return d;
  }
  function cut(s, n) { if (s.length <= n) return s; var c = s.slice(0, n); var sp = c.lastIndexOf(' '); return (sp > n * 0.7 ? c.slice(0, sp) : c) + '…'; }
  function shortTitle(x, n) { return cut(String(x.title || ''), n || 60); }

  /* ---------- 3. 첫 화면 ---------- */
  var NOW = new Date();
  var NEXT = (NOW.getMonth() + 1) % 12; // 다음 상자 = 다음 달 (0-based)
  $('#factPool').textContent = POOL_TOTAL + '점';
  (function hero() {
    var th = THEMES[NEXT];
    $('#heroMonth').textContent = th.m + '월 상자';
    $('#heroTheme').textContent = th.name;
    if (th.pool[0]) $('#heroPeek').innerHTML = ph(th.pool[0], 400, '', true);
  })();

  /* ---------- 4. 주제 달력 ---------- */
  var cap = 10;
  var monthsEl = $('#months');
  function renderMonths() {
    monthsEl.innerHTML = THEMES.map(function (th, i) {
      var ok = th.pool.length >= cap;
      var pct = Math.min(100, Math.round(th.pool.length / Math.max(cap, 1) * 100));
      var cover = th.pool[0];
      return '<div role="listitem" class="m-cell' + (i === NEXT ? ' is-next' : '') + '">' +
        '<button type="button" class="m-tile s-' + th.season + '" data-m="' + i + '" aria-expanded="false" aria-controls="monthPanel">' +
        '<span class="m-top"><span class="m-num">' + th.m + '<small>월</small></span><span class="m-season">' + th.season + (i === NEXT ? ' · 다음 상자' : '') + '</span></span>' +
        (cover ? ph(cover, 360, 'm-ph') : '<div class="ph m-ph no-photo" data-label="후보 없음"></div>') +
        '<span class="m-name">' + esc(th.name) + '</span>' +
        '<span class="m-en">' + esc(th.en) + '</span>' +
        '<span class="m-count"><b>' + th.pool.length + '</b>점 후보 <small>A ' + th.a + ' · B ' + th.b + '</small></span>' +
        '<span class="m-meter" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
        '<span class="m-status ' + (ok ? 'ok' : 'low') + '">' + (ok ? '정원 ' + cap + '명 충분' : '보충 필요 (' + (cap - th.pool.length) + '점 부족)') + '</span>' +
        '</button></div>';
    }).join('');
    var low = THEMES.filter(function (t) { return t.pool.length < cap; });
    $('#capSum').textContent = '정원 ' + cap + '명이면 12달 중 ' + (12 - low.length) + '달 충분' + (low.length ? ', ' + low.map(function (t) { return t.m + '월'; }).join('·') + ' 보충 필요' : '');
  }
  renderMonths();
  $('#capSeg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-cap]'); if (!b) return;
    cap = +b.dataset.cap;
    $$('#capSeg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var open = $('#monthPanel').hidden ? -1 : +$('#monthPanel').dataset.m;
    renderMonths();
    if (open >= 0) markOpen(open);
  });

  var panel = $('#monthPanel');
  function markOpen(i) {
    $$('.m-tile', monthsEl).forEach(function (b) { var on = +b.dataset.m === i; b.classList.toggle('is-open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); });
  }
  monthsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.m-tile'); if (!b) return;
    var i = +b.dataset.m;
    if (!panel.hidden && +panel.dataset.m === i) { panel.hidden = true; markOpen(-1); return; }
    showPanel(i);
    var r = panel.getBoundingClientRect();
    if (r.top > window.innerHeight - 120) panel.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' });
  });
  function showPanel(i) {
    var th = THEMES[i];
    panel.dataset.m = i;
    var list = th.pool.slice(0, 10);
    panel.innerHTML =
      '<div class="mp-head"><div><p class="mp-k">' + th.m + '월 · ' + th.season + ' · ' + esc(th.en) + '</p><h3>' + esc(th.name) + '</h3><p>' + esc(th.blurb) + '</p></div>' +
      '<ul class="mp-stats"><li><b>' + th.pool.length + '</b>후보</li><li><b>' + th.maps + '</b>지도</li><li><b>' + th.prints + '</b>판화·인쇄물</li><li><b>' + esc(th.yr || '—') + '</b>연도</li></ul></div>' +
      '<ul class="mp-items">' + list.map(function (x) {
        return '<li>' + ph(x, 320, 'mp-ph') + '<span class="mp-t">' + esc(shortTitle(x, 54)) + '</span><span class="mp-m">' + esc(x.year || '연도 미상') + ' · ' + x.tier + '등급</span></li>';
      }).join('') + '</ul>' +
      (th.pool.length > list.length ? '<p class="mp-more">외 ' + (th.pool.length - list.length) + '점</p>' : '') +
      '<div class="mp-act"><button type="button" class="btn btn-plum sm" data-unbox="' + i + '">이 달 상자 열어 보기</button>' +
      '<button type="button" class="btn btn-line sm" data-start="' + i + '">' + th.m + '월부터 구독하기</button>' +
      '<button type="button" class="btn btn-text sm" data-close>닫기</button></div>';
    panel.hidden = false;
    markOpen(i);
  }
  panel.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-close')) { panel.hidden = true; markOpen(-1); var tile = $('.m-tile[data-m="' + panel.dataset.m + '"]'); if (tile) tile.focus(); }
    if (t.dataset.unbox != null) goUnbox(+t.dataset.unbox);
    if (t.dataset.start != null) goStart(+t.dataset.start);
  });

  /* ---------- 5. 상자 열기 ---------- */
  var stage = $('#stage'), openBtn = $('#openBtn'), monthSel = $('#unboxMonth');
  var cur = { m: NEXT, idx: 0 };
  monthSel.innerHTML = THEMES.map(function (th, i) { return '<option value="' + i + '">' + th.m + '월 · ' + esc(th.name) + ' (' + th.pool.length + '점)</option>'; }).join('');
  monthSel.value = NEXT;

  function curItem() { var p = THEMES[cur.m].pool; return p.length ? p[cur.idx % p.length] : null; }
  function loadBox() {
    var th = THEMES[cur.m], x = curItem();
    closeBox();
    $('#boxStamp').textContent = th.m + '월 · ' + th.name;
    if (!x) return;
    setPh($('#sleevePh'), x, 640);
    setPh($('#certPh'), x, 240);
    $('#storyTitle').textContent = shortTitle(x, 90);
    $('#storyLatin').textContent = cut(String(x.maker || '').replace(/\s+/g, ' ').trim(), 80);
    var facts = [['종류', CAT[x.cat]], ['연도', x.year || '미상'], ['크기', x.size || '기록 없음']];
    if (x.cond) facts.push(['상태', x.cond]);
    $('#storyFacts').innerHTML = facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('');
    var d = cleanDesc(x);
    $('#storyBody').textContent = d ? cut(d, 300) : '이 물건의 이야기 카드는 수집가가 새로 씁니다. 지금은 소장 기록의 이름표만 옮겨 두었어요.';
    $('#storyBody').classList.toggle('is-empty', !d);
    $('#storySrc').textContent = d ? '소장 기록 설명 원문 그대로 (길면 줄임)' : '설명 준비 중 · 지어내지 않습니다';
    $('#certFacts').innerHTML = [['소장 번호', x.no], ['이름', shortTitle(x, 64)], ['연도', x.year || '미상'], ['크기', x.size || '—'], ['상자', th.m + '월 · ' + th.name]]
      .map(function (f) { return '<div><dt>' + f[0] + '</dt><dd' + (f[0] === '소장 번호' ? ' class="mono"' : '') + '>' + esc(f[1]) + '</dd></div>'; }).join('');
  }
  function openBox() {
    stage.classList.add('is-open');
    openBtn.textContent = '상자 닫기';
    openBtn.setAttribute('aria-pressed', 'true');
    $('#albumAddBtn').disabled = !curItem();
    var x = curItem();
    $('#unboxMsg').textContent = x ? THEMES[cur.m].m + '월 상자를 열었어요: ' + shortTitle(x, 40) : '';
  }
  function closeBox() {
    stage.classList.remove('is-open');
    openBtn.textContent = '상자 열기';
    openBtn.setAttribute('aria-pressed', 'false');
    $('#albumAddBtn').disabled = true;
  }
  openBtn.addEventListener('click', function () { stage.classList.contains('is-open') ? closeBox() : openBox(); });
  $('#box3d').addEventListener('click', function () { if (!stage.classList.contains('is-open')) openBox(); });
  monthSel.addEventListener('change', function () { cur.m = +monthSel.value; cur.idx = 0; loadBox(); $('#unboxMsg').textContent = ''; });
  $('#shuffleBtn').addEventListener('click', function () {
    var n = THEMES[cur.m].pool.length; if (n < 2) { $('#unboxMsg').textContent = '이 달은 후보가 1점뿐이에요.'; return; }
    var was = stage.classList.contains('is-open');
    cur.idx = (cur.idx + 1) % n; loadBox();
    if (was) setTimeout(openBox, 380);
  });
  $('#albumAddBtn').addEventListener('click', function () {
    var x = curItem(); if (!x) return;
    var al = album(); var m = THEMES[cur.m].m;
    var replaced = al[m] && al[m] !== x.no;
    al[m] = x.no; store('tj016.album', al); renderAlbum();
    $('#unboxMsg').textContent = m + '월 칸에 넣었어요' + (replaced ? ' (전에 있던 물건과 바꿈)' : '') + '. 아래 "내 컬렉션 앨범"에서 볼 수 있어요.';
  });
  function goUnbox(i) {
    cur.m = i; cur.idx = 0; monthSel.value = i; loadBox();
    $('#unbox').scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () { openBtn.focus({ preventScroll: true }); }, 400);
  }
  function reduce() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  loadBox();

  /* ---------- 6. 취향 질문 ---------- */
  var QS = [
    { k: 'place', q: '받은 물건을 어디에 둘까요?', a: [
      ['wall', '벽에 걸고 싶어요', { wall: 2, deco: 1 }], ['desk', '서랍·앨범에 모아 볼래요', { desk: 2, news: 1 }], ['any', '아직 모르겠어요', {}]] },
    { k: 'pic', q: '먼저 눈이 가는 그림은?', a: [
      ['map', '지도와 바다', { map: 2, sea: 2 }], ['people', '사람과 풍경', { people: 2, landscape: 2 }], ['nature', '꽃과 동물', { nature: 3 }], ['news', '글자와 신문', { news: 3 }]] },
    { k: 'era', q: '가장 궁금한 시대는?', a: [
      ['old', '1600~1700년대', { era_old: 4 }], ['c19', '1800년대', { era_c19: 4 }], ['modern', '1900년대', { era_modern: 4 }], ['any', '상관없어요', {}]] },
    { k: 'who', q: '누구와 함께 볼까요?', a: [
      ['me', '나 혼자 천천히', { desk: 1, korea: 1 }], ['kids', '아이와 함께', { kids: 3, nature: 1, sea: 1 }], ['gift', '선물할 거예요', { gift: 2, wall: 1, deco: 1 }], ['world', '여행 좋아하는 사람', { world: 3 }]] }
  ];
  var qWrap = $('#quizQs');
  qWrap.innerHTML = QS.map(function (q, qi) {
    return '<fieldset class="q"><legend><span class="q-n">' + (qi + 1) + '</span>' + esc(q.q) + '</legend><div class="q-opts">' +
      q.a.map(function (a) { return '<label class="chip"><input type="radio" name="' + q.k + '" value="' + a[0] + '"><span>' + esc(a[1]) + '</span></label>'; }).join('') +
      '</div></fieldset>';
  }).join('');
  var qForm = $('#quizForm');
  function quizProgress() { var n = QS.filter(function (q) { return qForm.querySelector('input[name="' + q.k + '"]:checked'); }).length; $('#quizBar').style.width = (n / QS.length * 100) + '%'; return n; }
  qForm.addEventListener('change', function () { quizProgress(); $('#quizErr').textContent = ''; });
  qForm.addEventListener('reset', function () { setTimeout(function () { quizProgress(); $('#quizResult').hidden = true; $('#quizErr').textContent = ''; }, 0); });
  qForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (quizProgress() < QS.length) { $('#quizErr').textContent = '네 질문에 모두 답해 주세요 (' + quizProgress() + '/4).'; return; }
    var w = {};
    QS.forEach(function (q) {
      var v = qForm.querySelector('input[name="' + q.k + '"]:checked').value;
      var a = q.a.filter(function (o) { return o[0] === v; })[0];
      Object.keys(a[2]).forEach(function (t) { w[t] = (w[t] || 0) + a[2][t]; });
    });
    var scored = THEMES.map(function (th, i) {
      var s = 0;
      Object.keys(w).forEach(function (t) {
        if (t.indexOf('era_') === 0) s += w[t] * th.era[t.slice(4)];
        else s += w[t] * (th.tags[t] || 0);
      });
      s += Math.min(th.pool.length, 20) / 40; // 후보가 많은 달을 조금 우대
      return { i: i, s: s };
    }).sort(function (a, b) { return b.s - a.s; });
    var top = THEMES[scored[0].i], alts = [THEMES[scored[1].i], THEMES[scored[2].i]];
    var r = $('#quizResult');
    r.innerHTML = '<p class="qr-k">추천 주제</p>' +
      '<div class="qr-main">' + (top.pool[0] ? ph(top.pool[0], 480, 'qr-ph') : '') +
      '<div><h3>' + top.m + '월 · ' + esc(top.name) + '</h3><p>' + esc(top.blurb) + '</p>' +
      '<p class="qr-n">후보 ' + top.pool.length + '점 · ' + esc(top.yr) + '</p>' +
      '<div class="qr-act"><button type="button" class="btn btn-plum sm" data-start="' + top.m + '">' + top.m + '월부터 시작하기</button>' +
      '<button type="button" class="btn btn-line sm" data-unbox="' + (top.m - 1) + '">이 주제 상자 열어 보기</button></div></div></div>' +
      '<p class="qr-alt">이것도 어울려요: ' + alts.map(function (t) { return '<button type="button" class="btn-text" data-unbox="' + (t.m - 1) + '">' + t.m + '월 ' + esc(t.name) + '</button>'; }).join(' · ') + '</p>';
    r.hidden = false;
    r.focus();
  });
  $('#quizResult').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.start) goStart(+b.dataset.start - 1);
    if (b.dataset.unbox != null) goUnbox(+b.dataset.unbox);
  });

  /* ---------- 7. 요금 · 선물 ---------- */
  var PRICE = { 1: 69000, 6: 62000, 12: 55000 }, FRAME = 39000;
  var pForm = $('#planForm'), startSel = $('#startMonth'), frameSel = $('#frameCount');
  startSel.innerHTML = THEMES.map(function (th, i) { return '<option value="' + i + '">' + th.m + '월 · ' + esc(th.name) + '</option>'; }).join('');
  startSel.value = NEXT;
  function val(n) { var el = pForm.querySelector('[name="' + n + '"]:checked') || pForm.elements[n]; return el ? el.value : ''; }
  function fillFrames() {
    var n = +val('plan'), keep = +frameSel.value || 0;
    var o = '<option value="0">액자 없음</option>';
    for (var k = 1; k <= n; k++) o += '<option value="' + k + '">' + (n === 1 ? '액자에 넣어 받기' : k + '번 (원하는 달 고르기)') + '</option>';
    frameSel.innerHTML = o; frameSel.value = Math.min(keep, n);
  }
  function summary() {
    var n = +val('plan'), s = +startSel.value, f = +frameSel.value || 0, gift = val('who') === 'gift';
    var base = PRICE[n] * n, total = base + f * FRAME;
    var months = []; for (var k = 0; k < n; k++) months.push(THEMES[(s + k) % 12]);
    var lines = [
      ['기간', n === 1 ? '한 달 상자' : n + '개월 구독'],
      ['상자', won(PRICE[n]) + ' × ' + n + ' = ' + won(base)],
      ['액자', f ? f + '회 × ' + won(FRAME) + ' = ' + won(f * FRAME) : '없음'],
      ['받는 방법', gift ? '선물 (일시불, 예시)' : '나에게 (매달 결제, 예시)']
    ];
    $('#sumLines').innerHTML = '<dl>' + lines.map(function (l) { return '<div><dt>' + l[0] + '</dt><dd>' + esc(l[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<p class="sum-k">받게 될 주제</p><ol class="sum-months">' + months.map(function (t) { return '<li><b>' + t.m + '월</b> ' + esc(t.name) + '</li>'; }).join('') + '</ol>';
    $('#sumTotal').textContent = won(total);
    $('#gcPlan').textContent = (n === 1 ? '한 달' : n + '개월') + ' · ' + THEMES[s].m + '월부터';
  }
  function giftUI() {
    var gift = val('who') === 'gift';
    $('#giftBox').hidden = !gift;
    var one = pForm.querySelector('input[name="plan"][value="1"]');
    one.disabled = gift;
    one.closest('.plan-card').classList.toggle('is-off', gift);
    if (gift && one.checked) { pForm.querySelector('input[name="plan"][value="6"]').checked = true; fillFrames(); }
  }
  function giftCard() {
    $('#gcTo').textContent = pForm.elements.to.value.trim() || '받는 분';
    $('#gcFrom').textContent = pForm.elements.from.value.trim() || '보내는 사람';
    $('#gcMsg').textContent = pForm.elements.msg.value.trim() || '매달 작은 옛날이 도착하길.';
  }
  pForm.addEventListener('change', function (e) {
    if (e.target.name === 'plan') fillFrames();
    if (e.target.name === 'who') giftUI();
    summary(); $('#sumMsg').textContent = '';
  });
  pForm.addEventListener('input', function (e) { if (/^(to|from|msg)$/.test(e.target.name)) giftCard(); });
  pForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var gift = val('who') === 'gift';
    if (gift && !pForm.elements.to.value.trim()) { $('#sumMsg').textContent = '선물 카드에 적을 받는 분 이름을 넣어 주세요.'; pForm.elements.to.focus(); return; }
    var o = { plan: +val('plan'), start: +startSel.value, frames: +frameSel.value || 0, who: val('who'), savedAt: new Date().toISOString() };
    if (gift) { o.to = pForm.elements.to.value.trim(); o.from = pForm.elements.from.value.trim(); o.msg = pForm.elements.msg.value.trim(); }
    store('tj016.order', o);
    $('#sumMsg').textContent = '이 기기에 저장했어요. 시안이라 전송·결제되지 않아요.';
  });
  function goStart(i) {
    startSel.value = i; summary();
    $('#plans').scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () { startSel.focus({ preventScroll: true }); }, 400);
  }
  (function restore() {
    var o = store('tj016.order');
    if (o && PRICE[o.plan]) {
      var r = pForm.querySelector('input[name="plan"][value="' + o.plan + '"]'); if (r) r.checked = true;
      startSel.value = o.start; var w = pForm.querySelector('input[name="who"][value="' + o.who + '"]'); if (w) w.checked = true;
      if (o.who === 'gift') { pForm.elements.to.value = o.to || ''; pForm.elements.from.value = o.from || ''; pForm.elements.msg.value = o.msg || ''; }
      fillFrames(); frameSel.value = Math.min(o.frames || 0, o.plan);
      $('#sumMsg').textContent = '전에 저장한 구성을 불러왔어요 (이 기기).';
    } else fillFrames();
    giftUI(); giftCard(); summary();
  })();

  /* ---------- 8. 내 컬렉션 앨범 ---------- */
  function album() { var a = store('tj016.album'); return a && typeof a === 'object' ? a : {}; }
  function renderAlbum() {
    var al = album(), n = 0;
    $('#albumGrid').innerHTML = THEMES.map(function (th) {
      var x = al[th.m] && BY_NO[al[th.m]];
      if (x) n++;
      return '<div role="listitem" class="slot' + (x ? ' is-full' : '') + '">' +
        '<p class="slot-m"><b>' + th.m + '월</b> ' + esc(th.name) + '</p>' +
        (x ? '<div class="slot-photo">' + ph(x, 360, 'slot-ph') + '<i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i></div>' +
          '<p class="slot-t">' + esc(shortTitle(x, 48)) + '</p><p class="slot-y">' + esc(x.year || '연도 미상') + ' · <span class="mono">' + esc(x.no) + '</span></p>' +
          '<button type="button" class="btn-text slot-x" data-rm="' + th.m + '" aria-label="' + th.m + '월 칸 비우기">빼기</button>'
          : '<div class="slot-empty"><span>아직 비어 있어요</span><button type="button" class="btn-text" data-unbox="' + (th.m - 1) + '">' + th.m + '월 상자 열어 보기</button></div>') +
        '</div>';
    }).join('');
    $('#albumN').textContent = n;
    $('#navAlbum').textContent = n;
    return n;
  }
  $('#albumGrid').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rm) { var al = album(); delete al[b.dataset.rm]; store('tj016.album', al); renderAlbum(); $('#albumMsg').textContent = b.dataset.rm + '월 칸을 비웠어요.'; }
    if (b.dataset.unbox != null) goUnbox(+b.dataset.unbox);
  });
  $('#albumDemo').addEventListener('click', function () {
    var al = album();
    for (var k = 0; k < 4; k++) { var th = THEMES[(NEXT + k) % 12]; if (th.pool[0]) al[th.m] = th.pool[0].no; }
    store('tj016.album', al); renderAlbum();
    $('#albumMsg').textContent = '다음 달부터 넉 달 치 상자를 받은 것처럼 채웠어요 (데모).';
  });
  $('#albumClear').addEventListener('click', function () { store('tj016.album', {}); renderAlbum(); $('#albumMsg').textContent = '앨범을 비웠어요.'; });
  renderAlbum();
})();
