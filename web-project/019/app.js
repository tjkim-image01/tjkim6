/* 기획안 019 · 기업 기념 선물 — 샘플 동작
   데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS), ../assets/maps.js (TMECCA_MAPS)
   가격 · 포장 단가 · 납기는 모두 예시. 폼은 전송하지 않고 localStorage 에만 저장. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  var THIS_YEAR = 2026;
  var CAT = { MAP: '옛 지도', PRINT: '판화 · 포스터', BOOK: '고서 · 책', OBJECT: '기념물 · 물건' };
  var TIER = { A: '실속', B: '표준', C: '프리미엄', D: '기념작' };

  /* ───────── 데이터 준비 ───────── */
  var RAW = window.TJ_PHOTO_ITEMS || [];
  var REPRO = /reproduction|replica|영인본|복제|facsimile|faksimile|reprint|\(after/i;
  var ALL = RAW.map(function (it, i) {
    return {
      i: i, no: it.no, cat: it.cat, title: String(it.title || '').trim(), maker: it.maker || '', year: it.year || '',
      y: it.yearNum || null, size: it.size || '', cond: it.cond || '', tier: it.tier || null, kor: !!it.kor,
      img: it.img || [], nimg: it.nimg || 0,
      lt: String(it.title || '').toLowerCase(),
      lx: (String(it.title || '') + ' ' + (it.desc || '') + ' ' + (it.maker || '')).toLowerCase()
    };
  });
  var POOL = ALL.filter(function (it) { return it.img.length && !REPRO.test(it.title); });
  var BYNO = {}; ALL.forEach(function (it) { if (!BYNO[it.no]) BYNO[it.no] = it; });
  var MAPS = window.TMECCA_MAPS || [];

  /* ───────── 설정값 (모두 예시) ───────── */
  var OCC = [
    { k: 'found', label: '창립 기념', en: 'ANNIVERSARY', yearLab: '창립연도', hint: '창립 30주년이면 1996. 그 해 → ±2년 → ±5년 순서로 찾아요.',
      desc: '회사가 태어난 해에 나온 판화 · 지도 · 잡지. 대표작 한 점은 로비에.', ex: { year: 1996, key: '', band: '', qty: 120 } },
    { k: 'vip', label: 'VIP · 해외 파트너', en: 'PARTNERS', yearLab: '의미 있는 해 (선택)', hint: '비워도 돼요. 상대 나라 낱말이 더 중요해요.',
      desc: '상대 나라와 한국이 함께 그려진 옛 지도 · 판화. 영문 보증서.', ex: { year: '', key: '일본', band: 'C', qty: 5, abroad: true } },
    { k: 'retire', label: '퇴임 · 장기근속', en: 'SERVICE AWARD', yearLab: '입사연도', hint: '입사한 해 물건 + 이름을 새긴 명판. 비우면 연도는 보지 않아요.',
      desc: '입사한 해의 물건에 이름과 근속 연수를 새긴 명판.', ex: { year: 1991, key: '', band: '', qty: 12 } },
    { k: 'city', label: '도시 · 행사', en: 'CITY & EVENTS', yearLab: '행사와 관련된 해 (선택)', hint: '비워도 돼요. 도시 이름으로 찾아요.',
      desc: '도시 이름이 나오는 지도 · 포스터. 국제행사 · 지역 기념품.', ex: { year: '', key: '부산', band: '', qty: 50 } }
  ];
  var OCCK = {}; OCC.forEach(function (o) { OCCK[o.k] = o; });

  var REGIONS = [
    { label: '일본', terms: ['japan', 'japon', 'giapon', 'iapon', 'nippon', '일본', '日本'], foreign: true, maps: ['japan', 'korea-japan'] },
    { label: '중국', terms: ['china', 'chine', 'chinois', 'sinarum', '중국', '中國', '中国', '清國'], foreign: true, maps: ['asia'] },
    { label: '프랑스', terms: ['france', 'français', 'francais', 'française', 'paris', '프랑스'], foreign: true, maps: ['korea'] },
    { label: '미국', terms: ['america', 'american', 'united states', 'u.s.a', '미국'], foreign: true, maps: ['world'] },
    { label: '영국', terms: ['england', 'english', 'britain', 'british', 'london', '영국'], foreign: true, maps: ['korea', 'world'] },
    { label: '독일', terms: ['germany', 'german', 'deutsch', 'berlin', '독일'], foreign: true, maps: ['world'] },
    { label: '러시아', terms: ['russia', 'russian', 'russe', 'russici', '러시아'], foreign: true, maps: ['asia'] },
    { label: '네덜란드', terms: ['netherland', 'holland', 'dutch', 'amsterdam', '네덜란드', '네델란드'], foreign: true, maps: ['japan'] },
    { label: '이탈리아', terms: ['italy', 'italia', 'venezia', 'venice', '이탈리아'], foreign: true, maps: ['korea-japan'] },
    { label: '대만', terms: ['taiwan', 'formosa', '대만'], foreign: true, maps: ['asia'] },
    { label: '서울', terms: ['seoul', '서울', '경성', '한양', 'keijo', '京城'], foreign: false, maps: ['korea'] },
    { label: '부산', terms: ['busan', 'pusan', 'fusan', '부산', '釜山'], foreign: false, maps: ['korea'] },
    { label: '인천', terms: ['incheon', 'chemulpo', '인천', '제물포'], foreign: false, maps: ['korea'] },
    { label: '평양', terms: ['pyeng', 'pyong', '평양'], foreign: false, maps: ['korea'] },
    { label: '제주', terms: ['jeju', 'cheju', 'quelpa', '제주'], foreign: false, maps: ['korea'] },
    { label: '울릉 · 독도', terms: ['dagelet', 'ulleung', '울릉', '독도'], foreign: false, maps: ['korea'] },
    { label: '한국 전체', terms: ['korea', 'corea', 'coree', 'corée', '조선', '한국', '朝鮮'], foreign: false, maps: ['korea'] }
  ];
  var QUICK = ['일본', '중국', '프랑스', '미국', '러시아', '서울', '부산', '인천', '제주'];

  var BANDS = [
    { k: '', label: '상관없음' },
    { k: 'P', label: '기념품 · 복제 프린트 (5만 원 미만)', fit: '복제 엽서 · 소형 프린트 세트, 슬리브 포장', tierTxt: '진품 없음 (009 복제)' },
    { k: 'A', label: '실속 · A (10만 원대 이하)', fit: '잡지 · 우표 · 소형 판화 진품 + 기본 액자', tierTxt: 'A' },
    { k: 'B', label: '표준 · B (10~60만 원대)', fit: '근현대 지도 · 포스터 진품 + 원목 액자 + 명판', tierTxt: 'B' },
    { k: 'C', label: '프리미엄 · C (60~250만 원대)', fit: '18~19세기 지도 · 판화 + 오동나무 상자 + 보증서', tierTxt: 'C' },
    { k: 'D', label: '기념작 · D (250만 원 이상)', fit: '대표작 한 점 — 로비 · 기념관 · 최고 VIP', tierTxt: 'D' }
  ];
  var BANDK = {}; BANDS.forEach(function (b) { BANDK[b.k] = b; });

  var OPT = {
    frame: [
      { k: 'none', label: '액자 없음', cost: 0 },
      { k: 'black', label: '블랙 무광', cost: 60000, c1: '#17191d', c2: '#30343b' },
      { k: 'oak', label: '화이트 오크', cost: 90000, c1: '#bfa077', c2: '#e2cda8' },
      { k: 'walnut', label: '월넛 원목', cost: 120000, c1: '#3e2a1d', c2: '#6d4b33' },
      { k: 'gold', label: '골드 라인 블랙', cost: 150000, c1: '#17191d', c2: '#30343b', line: '#C9A227' }
    ],
    mat: [
      { k: 'ivory', label: '아이보리', cost: 20000, c: '#F3EEE2' },
      { k: 'charcoal', label: '차콜', cost: 20000, c: '#3a414c' },
      { k: 'none', label: '매트 없음', cost: 0, c: '' }
    ],
    box: [
      { k: 'sleeve', label: '크라프트 슬리브', cost: 10000, days: 0 },
      { k: 'hard', label: '차콜 하드박스 · 금박', cost: 40000, days: 0 },
      { k: 'kiri', label: '오동나무 상자', cost: 90000, days: 5 },
      { k: 'leather', label: '가죽 포트폴리오', cost: 70000, days: 3 }
    ],
    plate: [
      { k: 'brass', label: '황동', cost: 30000 },
      { k: 'nickel', label: '니켈 실버', cost: 30000 },
      { k: 'black', label: '블랙 · 금색 각인', cost: 40000 }
    ],
    font: [
      { k: 'serif', label: '명조', cost: 0 },
      { k: 'sans', label: '고딕', cost: 0 },
      { k: 'latin', label: '영문 각인체', cost: 0 }
    ]
  };
  var CERT_EN = 10000;
  function optOf(k, v) { return OPT[k].filter(function (o) { return o.k === v; })[0] || OPT[k][0]; }
  function discount(q) { return q >= 100 ? 0.15 : q >= 30 ? 0.10 : q >= 10 ? 0.05 : 0; }

  /* ───────── 상태 ───────── */
  var HERO_NO = 'AMAC241101147';
  var heroItem = BYNO[HERO_NO] || POOL[0];
  var S = {
    occ: 'found', last: null, shown: 12, under50: false, plan: null,
    tray: (store('tj019.tray') || []).filter(function (i) { return ALL[i]; }),
    pack: { item: heroItem ? heroItem.i : 0, frame: 'walnut', mat: 'ivory', box: 'kiri', plate: 'brass', font: 'serif', view: 'frame' }
  };

  /* ───────── 사진 / 글자 카드 ───────── */
  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var ph = img.closest('.ph'); if (ph) ph.classList.add('no-photo');
    };
  }
  // 사진 실패 시 보이는 글자 카드 — 제목은 넣지 않는다 (아래 설명에 이미 제목이 있음)
  function photo(it, o) {
    o = o || {};
    if (!it) return '<div class="ph no-photo"><div class="ph-card" aria-hidden="true"><span class="pc-mono">TJ</span></div></div>';
    var id = it.img[0];
    var img = id && window.TJPhoto ? TJPhoto.tag(id, { w: o.w || 480, alt: o.alt === false ? '' : it.title, cls: 'ph-img', eager: o.eager }) : '';
    return '<div class="ph' + (o.cls ? ' ' + o.cls : '') + (img ? '' : ' no-photo') + '">' +
      '<div class="ph-card" aria-hidden="true"><span class="pc-mono">TJ</span><span class="pc-cat">' + esc(CAT[it.cat] || it.cat) + '</span>' +
      '<span class="pc-year">' + esc(it.y || '연도 미상') + '</span><span class="pc-no">' + esc(it.no) + '</span><span class="pc-note">사진 준비 중</span></div>' +
      img + '</div>';
  }
  function shortTitle(t, n) { t = String(t).replace(/\s+/g, ' '); n = n || 80; return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function shortMaker(m) { m = String(m || '').replace(/\s+/g, ' ').trim(); return m.length > 70 ? m.slice(0, 68) + '…' : m; }
  function tierLabel(t) { return t ? t + ' · ' + TIER[t] : '가격 문의'; }
  function oldFor(it) { return !it.y || (THIS_YEAR - it.y) >= 50; }

  var PAGE = window.matchMedia && window.matchMedia('(max-width: 640px)').matches ? 6 : 12;

  /* ───────── 첫 화면 ───────── */
  function initHero() {
    $('#heroPhoto').innerHTML = photo(heroItem, { w: 900, eager: true });
    $('#heroCap').innerHTML = '구성 예시 · 사진은 실제 소장품 <b>' + esc(shortTitle(heroItem.title, 60)) + '</b> (' + esc(heroItem.year) + ')';
    var withYear = POOL.filter(function (it) { return it.y; });
    var oldest = withYear.reduce(function (a, b) { return a.y <= b.y ? a : b; });
    $('#heroFacts').innerHTML =
      '<div><dt>진품 후보</dt><dd>' + POOL.length.toLocaleString() + '<small>점</small></dd></div>' +
      '<div><dt>연도가 적힌 물건</dt><dd>' + withYear.length.toLocaleString() + '<small>점 · ' + oldest.y + '년부터</small></dd></div>' +
      '<div><dt>주문</dt><dd class="dd-s">1점부터 · 세금계산서<small>납기 3~6주 <i class="ex">예시</i></small></dd></div>';
    $('#poolN').textContent = POOL.length.toLocaleString();
  }

  function initOcc() {
    $('#occGrid').innerHTML = OCC.map(function (o, n) {
      return '<button type="button" class="occ" data-occ="' + o.k + '"><span class="occ-n">0' + (n + 1) + '</span><span class="occ-en">' + o.en + '</span>' +
        '<b>' + esc(o.label) + '</b><span class="occ-d">' + esc(o.desc) + '</span><span class="occ-go">예시로 찾아보기 →</span></button>';
    }).join('');
    $('#occGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-occ]'); if (!b) return;
      var o = OCCK[b.dataset.occ];
      setOcc(o.k);
      $('#fYear').value = o.ex.year; $('#fKey').value = o.ex.key; $('#fBand').value = o.ex.band; $('#fQty').value = o.ex.qty;
      $('#fAbroad').checked = !!o.ex.abroad; $('#fGraft').checked = false;
      runSearch();
      $('#finder').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* ───────── 선물 찾기 ───────── */
  function initFinder() {
    $('#occSeg').innerHTML = OCC.map(function (o) {
      return '<label><input type="radio" name="occ" value="' + o.k + '"' + (o.k === S.occ ? ' checked' : '') + '><span>' + esc(o.label) + '</span></label>';
    }).join('');
    var bandOpts = BANDS.map(function (b) { return '<option value="' + b.k + '">' + esc(b.label) + '</option>'; }).join('');
    $('#fBand').innerHTML = bandOpts; $('#qBand').innerHTML = bandOpts;
    $('#qOcc').innerHTML = OCC.map(function (o) { return '<option value="' + o.k + '">' + esc(o.label) + '</option>'; }).join('');
    $('#keyList').innerHTML = REGIONS.map(function (r) { return '<option value="' + esc(r.label) + '">'; }).join('');
    $('#keyChips').innerHTML = QUICK.map(function (k) { return '<button type="button" class="chip" data-key="' + esc(k) + '">' + esc(k) + '</button>'; }).join('');

    $('#occSeg').addEventListener('change', function (e) { if (e.target.name === 'occ') setOcc(e.target.value); });
    $('#keyChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-key]'); if (!b) return;
      $('#fKey').value = $('#fKey').value === b.dataset.key ? '' : b.dataset.key;
      autoAbroad(); syncChips(); runSearch();
    });
    $('#fKey').addEventListener('input', function () { syncChips(); });
    $('#fKey').addEventListener('change', autoAbroad);
    $('#fform').addEventListener('submit', function (e) { e.preventDefault(); runSearch(); });
    $('#fres').addEventListener('click', onResultClick);
  }
  function setOcc(k) {
    S.occ = k;
    var o = OCCK[k];
    $$('#occSeg input').forEach(function (r) { r.checked = r.value === k; });
    $('#fYearLab').textContent = o.yearLab;
    $('#fYearHint').textContent = o.hint;
    if (k === 'vip') $('#fAbroad').checked = true;
  }
  function syncChips() {
    var v = $('#fKey').value.trim();
    $$('#keyChips .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.key === v ? 'true' : 'false'); });
  }
  function resolveRegion(s) {
    s = String(s || '').trim(); if (!s) return null;
    var l = s.toLowerCase();
    var r = REGIONS.filter(function (r) { return r.label === s || r.label.replace(/\s/g, '') === s.replace(/\s/g, '') || r.terms.indexOf(l) >= 0; })[0];
    if (r) return r;
    return { label: s, terms: l.split(/[\s,]+/).filter(Boolean), foreign: null, maps: ['korea'], free: true };
  }
  function autoAbroad() { var r = resolveRegion($('#fKey').value); if (r && r.foreign) $('#fAbroad').checked = true; }

  var reCache = {};
  function hit(text, term) {
    if (/^[a-z]/.test(term)) {
      var re = reCache[term] || (reCache[term] = new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
      return re.test(text);
    }
    return text.indexOf(term) >= 0;
  }

  function params() {
    var y = parseInt($('#fYear').value, 10);
    var q = parseInt($('#fQty').value, 10);
    return {
      occ: S.occ, year: y >= 1400 && y <= THIS_YEAR ? y : null, yearRaw: $('#fYear').value.trim(),
      key: $('#fKey').value.trim(), band: $('#fBand').value, qty: q > 0 ? Math.min(q, 2000) : 1,
      graft: $('#fGraft').checked, abroad: $('#fAbroad').checked
    };
  }

  function match(p, opt) {
    opt = opt || {};
    var region = resolveRegion(p.key);
    var span = opt.span || 5;
    var out = [];
    POOL.forEach(function (it) {
      var ys = 0, yb = '', ks = 0;
      if (p.year) {
        if (!it.y) return;
        var d = Math.abs(it.y - p.year);
        if (d === 0) { ys = 100; yb = '그 해 ' + it.y; }
        else if (d <= 2) { ys = 72; yb = '±2년 · ' + it.y; }
        else if (d <= span) { ys = 48 - d; yb = (span > 5 ? '±' + span + '년' : '±5년') + ' · ' + it.y; }
        else return;
      }
      if (region) {
        var inT = region.terms.some(function (t) { return hit(it.lt, t); });
        var inX = inT || region.terms.some(function (t) { return hit(it.lx, t); });
        if (!inX) return;
        ks = inT ? 60 : 30;
      }
      out.push({ it: it, s: ys + ks + (it.kor ? 4 : 0) + Math.min(it.nimg, 6) / 2 + (it.cat === 'MAP' && region ? 6 : 0), yb: yb, kb: region ? (ks === 60 ? '제목에 ‘' + region.label + '’' : '설명에 ‘' + region.label + '’') : '' });
    });
    out.sort(function (a, b) { return b.s - a.s || (a.it.y || 9999) - (b.it.y || 9999); });
    return { all: out, region: region };
  }

  function runSearch() {
    var p = params();
    S.shown = PAGE; S.plan = null;
    if (!p.year && !p.key) {
      S.last = { p: p, empty: true };
      renderResults();
      return;
    }
    if (p.yearRaw && !p.year) { S.last = { p: p, badYear: true }; renderResults(); return; }
    var m = match(p);
    var inBand = (p.band && p.band !== 'P') ? m.all.filter(function (r) { return r.it.tier === p.band; }) : m.all;
    var wider = p.year ? match(p, { span: 10 }).all.length : 0;
    S.last = { p: p, all: m.all, list: inBand, region: m.region, wider: wider };
    syncQuoteFromFinder(p);
    renderResults();
  }

  function visibleList() {
    var L = S.last.list;
    if (S.last.p.abroad && S.under50) L = L.filter(function (r) { return !oldFor(r.it); });
    return L;
  }

  function renderResults() {
    var L = S.last;
    var head = $('#fresHead'), alerts = $('#alerts'), plans = $('#plans'), grid = $('#rgrid'), more = $('#rmore');
    $('#oldest').innerHTML = '';
    if (L.empty || L.badYear) {
      head.innerHTML = '<p class="fres-q">' + (L.badYear ? '연도는 1400 ~ ' + THIS_YEAR + ' 사이 숫자로 넣어 주세요.' : '연도나 나라 · 도시 낱말 중 하나는 넣어 주세요.') + '</p>';
      alerts.innerHTML = plans.innerHTML = grid.innerHTML = more.innerHTML = '';
      return;
    }
    var p = L.p, list = visibleList(), N = L.list.length, Q = p.qty;
    var cond = [];
    cond.push(OCCK[p.occ].label);
    if (p.year) cond.push(p.year + '년');
    if (p.key) cond.push('‘' + p.key + '’');
    cond.push(p.band ? BANDK[p.band].label.split(' (')[0] : '예산대 상관없음');
    cond.push(Q + '점');
    head.innerHTML = '<p class="fres-q">' + cond.map(esc).join(' <i>·</i> ') + '</p>' +
      '<p class="fres-n"><b>' + N + '</b>점의 진품을 찾았어요' +
      (p.band && p.band !== 'P' && L.all.length > N ? ' <span class="muted">(다른 예산대까지 보면 ' + L.all.length + '점)</span>' : '') + '</p>';

    // 법 · 확인 알림
    var a = '';
    if (p.graft) {
      a += '<div class="alert alert-graft"><span class="tag-check">확인 필요</span><div><b>청탁금지법</b> — 받는 분이 공직자 · 교원 · 언론인 등이면 선물 가액 한도(시행령에 정한 금액)와 직무 관련성 제한이 있어요. ' +
        '직무와 관련 있으면 금액과 상관없이 안 될 수 있어요. 그래서 <b>복제 엽서 · 소형 프린트 구성</b>을 먼저 보여 드려요. 기준은 주문 시점에 꼭 확인하세요.</div></div>';
    }
    if (p.abroad) {
      var old = L.list.filter(function (r) { return oldFor(r.it); }).length;
      a += '<div class="alert alert-export"><span class="tag-check">확인 필요</span><div><b>해외 반출</b> — 찾은 진품 중 <b>' + old + '점</b>이 제작 50년이 넘었거나 연도가 분명하지 않아요. ' +
        '나라 밖으로 보낼 때 국가유산청 확인 절차가 필요할 수 있어요.' +
        '<label class="chk chk-inline"><input type="checkbox" id="under50"' + (S.under50 ? ' checked' : '') + '> <span>50년 미만 물건만 보기 (' + (N - old) + '점)</span></label></div></div>';
    }
    alerts.innerHTML = a;

    // 구성안
    plans.innerHTML = renderPlans(p, N, L);

    // 결과 격자
    if (!list.length) {
      grid.innerHTML = '<div class="empty"><b>조건에 맞는 진품이 없어요.</b><p>연도를 넓히거나 예산대를 ‘상관없음’으로 바꿔 보세요. 위 구성안처럼 복제 프린트로도 만들 수 있어요.</p></div>';
      more.innerHTML = '';
    } else {
      grid.innerHTML = list.slice(0, S.shown).map(card).join('');
      var rest = list.length - S.shown;
      more.innerHTML = rest > 0 ? '<button type="button" class="btn btn-line-dark" data-more>더 보기 <small>(' + rest + '점 남음)</small></button>' : '';
    }

    // 창립 기념: 대표작 후보 (가장 오래된 물건)
    if (p.occ === 'found') renderOldest();
  }

  function printSource(region) {
    var keys = (region && region.maps) || ['korea'];
    var m = MAPS.filter(function (x) { return keys.indexOf(x.region) >= 0; })[0] || MAPS[0];
    return m;
  }

  function renderPlans(p, N, L) {
    var Q = p.qty, out = [];
    var src = printSource(L.region);
    if (p.graft || p.band === 'P') out.push({ k: 'print-only', t: '기념품 구성', main: '복제 엽서 · 소형 프린트 ' + Q + '세트', sub: '낮은 예산 · 슬리브 포장 · 원본 이야기 카드. 청탁금지법 대상이면 이 구성부터 검토', tag: '5만 원 미만 예시' });
    if (p.band !== 'P' && N >= Q) out.push({ k: 'genuine', t: '진품만으로', main: '진품 ' + Q + '점', sub: '받는 분마다 서로 다른 물건이에요 (진품은 한 점씩뿐). 같은 액자 · 명판으로 통일', ok: true });
    if (p.band !== 'P' && N > 0 && N < Q) out.push({ k: 'mix', t: '진품 + 복제 프린트', main: '진품 ' + N + '점 + 복제 프린트 ' + (Q - N) + '점', sub: '진품은 임원 · VIP용, 나머지는 같은 액자 · 명판의 009 복제 프린트', warn: '진품이 ' + (Q - N) + '점 모자라요' });
    if (Q >= 2 && N > 0 && p.band !== 'P') out.push({ k: 'hero', t: '대표 진품 1점 + 전원 프린트', main: '대표 진품 1점 + 복제 프린트 ' + Q + '점', sub: '대표작은 로비 · 기념관에 걸고, 모두에게 같은 디자인 프린트' });
    if (N === 0 && p.band !== 'P' && !p.graft) out.push({ k: 'print', t: '복제 프린트로', main: '복제 프린트 ' + Q + '점', sub: '맞는 진품이 없을 때. 영인본 지도 16종에서 골라요' });
    var widen = '';
    if (N < Q) {
      var w = [];
      if (p.band && p.band !== 'P' && L.all.length > N) w.push('<button type="button" class="link" data-widen="band">예산대 상관없이 보기 → ' + L.all.length + '점</button>');
      if (p.year && L.wider > L.all.length) w.push('<button type="button" class="link" data-widen="year">연도 ±10년으로 넓히기 → ' + L.wider + '점</button>');
      if (w.length) widen = '<p class="widen">진품만으로 맞추려면: ' + w.join(' ') + '</p>';
    }
    var hasPrint = out.some(function (x) { return x.k !== 'genuine'; });
    return '<div class="plan-row">' + out.map(function (x) {
      return '<article class="plan' + (x.ok ? ' plan-ok' : '') + '"><p class="plan-t">' + esc(x.t) + (x.tag ? ' <i class="ex">' + esc(x.tag) + '</i>' : '') + '</p>' +
        '<p class="plan-m">' + esc(x.main) + '</p><p class="plan-s">' + esc(x.sub) + '</p>' + (x.warn ? '<p class="plan-w">' + esc(x.warn) + '</p>' : '') +
        '<button type="button" class="btn btn-sm btn-dark" data-plan="' + x.k + '" data-plan-txt="' + esc(x.main) + '">이 구성으로 견적</button></article>';
    }).join('') + '</div>' + widen +
      (hasPrint && src ? '<div class="psrc"><img src="../assets/img/' + esc(src.file) + '" alt="" loading="lazy"><p><b>복제 프린트 원본 예</b> ' + esc(src.ko) + ' (' + esc(src.yearLabel) + ', ' + esc(src.makerEn) + ') · 영인본 지도 16종 중' +
        '<br><span class="muted">복제 프린트는 저작권이 끝난 옛 지도 · 판화로만 만들어요 (009 기준). 그래서 원본이 고른 해의 물건과 다를 수 있어요.</span></p></div>' : '');
  }

  function card(r) {
    var it = r.it, inTray = S.tray.indexOf(it.i) >= 0, p = S.last.p;
    var badges = '';
    if (r.yb) badges += '<span class="b b-match">' + esc(r.yb) + '</span>';
    if (r.kb) badges += '<span class="b b-key">' + esc(r.kb) + '</span>';
    badges += '<span class="b b-tier">' + esc(tierLabel(it.tier)) + ' <i>예시</i></span>';
    if (p.abroad && oldFor(it)) badges += '<span class="b b-exp">반출 확인 필요</span>';
    return '<article class="rc">' + photo(it, { w: 480 }) +
      '<div class="rc-b"><div class="badges">' + badges + '</div>' +
      '<h3 class="rc-t" title="' + esc(it.title) + '">' + esc(shortTitle(it.title, 110)) + '</h3>' +
      '<p class="rc-m">' + esc(CAT[it.cat] || it.cat) + ' · ' + esc(it.year || '연도 미상') + (it.size ? ' · ' + esc(shortTitle(it.size, 26)) : '') + '</p>' +
      '<div class="rc-act"><button type="button" class="btn btn-sm ' + (inTray ? 'btn-gold' : 'btn-line-dark') + '" data-add="' + it.i + '" aria-pressed="' + inTray + '">' + (inTray ? '✓ 견적함에 있음' : '견적에 담기') + '</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-pack="' + it.i + '">포장 미리보기</button></div></div></article>';
  }

  function renderOldest() {
    var o = POOL.filter(function (it) { return it.y; }).sort(function (a, b) { return a.y - b.y; }).slice(0, 3);
    $('#oldest').innerHTML = '<div class="old-h"><p class="kicker">FOR THE LOBBY</p><h3>회사 소장용 대표작 후보 — 컬렉션에서 가장 오래된 진품</h3>' +
      '<p class="muted">창립 기념 대표작은 그 해 물건이 아니어도 돼요. “가장 오래된 물건”도 이야기가 됩니다.</p></div>' +
      '<div class="old-row">' + o.map(function (it) {
        return '<article class="oc">' + photo(it, { w: 360 }) + '<div><b>' + esc(it.year) + '</b><p>' + esc(shortTitle(it.title, 70)) + '</p>' +
          '<span class="b b-tier">' + esc(tierLabel(it.tier)) + ' <i>예시</i></span>' +
          '<div class="rc-act"><button type="button" class="btn btn-sm btn-ghost" data-add="' + it.i + '" aria-pressed="' + (S.tray.indexOf(it.i) >= 0) + '">' + (S.tray.indexOf(it.i) >= 0 ? '✓ 견적함에 있음' : '견적에 담기') + '</button>' +
          '<button type="button" class="btn btn-sm btn-ghost" data-pack="' + it.i + '">포장 미리보기</button></div></div></article>';
      }).join('') + '</div>';
  }

  function onResultClick(e) {
    var t = e.target;
    var add = t.closest('[data-add]');
    if (add) { toggleTray(+add.dataset.add); return; }
    var pk = t.closest('[data-pack]');
    if (pk) { S.pack.item = +pk.dataset.pack; renderPack(); $('#pack').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (t.closest('[data-more]')) { S.shown += PAGE; renderResults(); return; }
    var w = t.closest('[data-widen]');
    if (w) {
      if (w.dataset.widen === 'band') { $('#fBand').value = ''; runSearch(); }
      else { widenYear(); }
      return;
    }
    var pl = t.closest('[data-plan]');
    if (pl) {
      S.plan = pl.dataset.planTxt;
      syncQuoteFromFinder(S.last.p);
      renderQuote();
      $('#quote').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (t.id === 'under50') { S.under50 = t.checked; S.shown = PAGE; renderResults(); }
  }
  function widenYear() {
    var p = params();
    var m = match(p, { span: 10 });
    var inBand = (p.band && p.band !== 'P') ? m.all.filter(function (r) { return r.it.tier === p.band; }) : m.all;
    S.shown = PAGE;
    S.last = { p: p, all: m.all, list: inBand, region: m.region, wider: m.all.length };
    renderResults();
  }

  /* ───────── 견적함 ───────── */
  function toggleTray(i) {
    var k = S.tray.indexOf(i);
    if (k >= 0) S.tray.splice(k, 1); else S.tray.push(i);
    store('tj019.tray', S.tray);
    $$('[data-add="' + i + '"]').forEach(function (b) {
      var on = S.tray.indexOf(i) >= 0;
      b.setAttribute('aria-pressed', on);
      b.textContent = on ? '✓ 견적함에 있음' : '견적에 담기';
      if (b.closest('.rc')) { b.classList.toggle('btn-gold', on); b.classList.toggle('btn-line-dark', !on); }
    });
    renderTray(); renderQuote();
  }
  function renderTray() {
    var n = S.tray.length;
    $('#tray').hidden = n === 0;
    $('#trayN').textContent = n;
    var t = $('#trayTop'); t.hidden = n === 0; t.textContent = n;
  }

  /* ───────── 포장 구성 ───────── */
  function initPack() {
    $$('#pctl .opts').forEach(function (box) {
      var k = box.dataset.k;
      box.setAttribute('role', 'radiogroup');
      if (!box.getAttribute('aria-label')) box.setAttribute('aria-label', box.closest('fieldset').querySelector('legend').textContent);
      box.innerHTML = OPT[k].map(function (o) {
        return '<label class="opt opt-' + k + '-' + o.k + '"><input type="radio" name="pk-' + k + '" value="' + o.k + '"' + (S.pack[k] === o.k ? ' checked' : '') + '>' +
          '<span><i class="sw" aria-hidden="true"></i>' + esc(o.label) + (o.cost ? '<small>+' + (o.cost / 10000) + '만</small>' : '') + '</span></label>';
      }).join('');
    });
    $('#pctl').addEventListener('change', function (e) {
      var m = /^pk-(\w+)$/.exec(e.target.name || '');
      if (m) S.pack[m[1]] = e.target.value;
      renderPack();
    });
    $('#pctl').addEventListener('input', function (e) { if (/^pl\d$/.test(e.target.id)) renderPack(); });
    $('#pctl').addEventListener('submit', function (e) { e.preventDefault(); });
    $$('.stage-tabs [role=tab]').forEach(function (t) {
      t.addEventListener('click', function () { setView(t.dataset.view); });
      t.addEventListener('keydown', function (e) {
        var tabs = $$('.stage-tabs [role=tab]'), i = tabs.indexOf(t);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
          n.focus(); setView(n.dataset.view);
        }
      });
    });
    $('#printCert').addEventListener('click', function () { window.print(); });
  }
  function setView(v) {
    S.pack.view = v;
    $$('.stage-tabs [role=tab]').forEach(function (t) {
      var on = t.dataset.view === v; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      if (on) $('#stage').setAttribute('aria-labelledby', t.id);
    });
    $('#stage').dataset.view = v;
  }
  function lines() { return [$('#pl1').value.trim(), $('#pl2').value.trim(), $('#pl3').value.trim()]; }

  function renderPack() {
    var pk = S.pack, it = ALL[pk.item] || heroItem;
    var fr = optOf('frame', pk.frame), mt = optOf('mat', pk.mat);
    var st = $('#stage');
    st.style.setProperty('--fr1', fr.c1 || 'transparent');
    st.style.setProperty('--fr2', fr.c2 || 'transparent');
    st.style.setProperty('--frline', fr.line || 'transparent');
    st.style.setProperty('--mat', mt.c || '#fbfaf6');
    st.dataset.frame = pk.frame; st.dataset.mat = pk.mat; st.dataset.box = pk.box; st.dataset.plate = pk.plate; st.dataset.font = pk.font;
    var cur = $('#pvPhoto').dataset.item;
    if (cur !== String(it.i)) {
      $('#pvPhoto').innerHTML = photo(it, { w: 800, alt: false });
      $('#boxThumb').innerHTML = photo(it, { w: 240, alt: false });
      $('#pvPhoto').dataset.item = it.i;
    }
    var L = lines(), ph = ['회사 · 보내는 분', '행사', '날짜 · 받는 분'];
    $$('#pvPlate [data-l]').forEach(function (el, n) { el.textContent = L[n] || ph[n]; el.classList.toggle('ph-text', !L[n]); });
    $('#lidL1').textContent = L[0] || '';
    $$('#pctl .cnt').forEach(function (c) { var inp = $('#' + c.dataset.for); c.textContent = inp.value.length + '/' + inp.maxLength; });
    $('#pvCap').innerHTML = '미리보기 물건: <b>' + esc(shortTitle(it.title, 70)) + '</b> · ' + esc(it.year || '연도 미상') + ' · ' + esc(it.no) +
      ' <span class="muted">(색 · 비율은 설명용 그림)</span>';
    renderCost();
    renderCert();
    renderQuote();
  }

  function packUnit() {
    var pk = S.pack;
    var parts = [
      ['액자 · ' + optOf('frame', pk.frame).label, optOf('frame', pk.frame).cost],
      ['매트 · ' + optOf('mat', pk.mat).label, pk.frame === 'none' ? 0 : optOf('mat', pk.mat).cost],
      ['상자 · ' + optOf('box', pk.box).label, optOf('box', pk.box).cost],
      ['명판 · ' + optOf('plate', pk.plate).label, optOf('plate', pk.plate).cost]
    ];
    if ($('#pkCertEn').checked) parts.push(['영문 보증서', CERT_EN]);
    var unit = parts.reduce(function (s, x) { return s + x[1]; }, 0);
    return { parts: parts, unit: unit };
  }
  function qtyNow() { var q = parseInt($('#qQty').value, 10); return q > 0 ? Math.min(q, 2000) : 1; }
  function renderCost() {
    var u = packUnit(), q = qtyNow(), d = discount(q);
    $('#pcost').innerHTML = '<p class="pc-h">포장 · 가공비 <i class="ex">예시</i></p><ul>' +
      u.parts.map(function (x) { return '<li><span>' + esc(x[0]) + '</span><b>' + (x[1] ? won(x[1]) : '—') + '</b></li>'; }).join('') +
      '</ul><p class="pc-t"><span>1점</span><b>' + won(u.unit) + '</b></p>' +
      '<p class="pc-t pc-q"><span>× ' + q + '점' + (d ? ' · 수량 할인 ' + Math.round(d * 100) + '%' : '') + '</span><b>' + won(u.unit * q * (1 - d)) + '</b></p>' +
      '<p class="muted">물건값(진품 · 복제 프린트)은 따로예요. 수량은 견적 요청의 수량을 따라요.</p>';
  }

  /* ───────── 보증서 견본 ───────── */
  function todayStr() { var d = new Date(); return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }
  function renderCert() {
    var it = ALL[S.pack.item] || heroItem, L = lines();
    var rows = [['소장 번호', it.no], ['분류', CAT[it.cat] || it.cat], ['제목', it.title], ['제작', shortMaker(it.maker)], ['연도', it.year || '연도 미상'], ['크기', it.size]];
    if (it.cond && it.cond.length <= 40) rows.push(['상태', it.cond]);
    var gift = L.filter(Boolean).join(' · ');
    $('#certDoc').innerHTML =
      '<div class="c-in"><span class="c-wm" aria-hidden="true">SPECIMEN</span>' +
      '<p class="c-en">CERTIFICATE OF AUTHENTICITY</p><h3 class="c-h">진품 보증서</h3><p class="c-sub">TJKIM COLLECTION · 견본</p>' +
      '<div class="c-body"><div class="c-ph">' + photo(it, { w: 480, alt: false }) + '</div>' +
      '<dl class="c-dl">' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(shortTitle(r[1], 140)) + '</dd></div>'; }).join('') + '</dl></div>' +
      (gift ? '<p class="c-gift"><span>증정</span>' + esc(gift) + '</p>' : '') +
      '<p class="c-st">위 물건은 TJKIM COLLECTION 의 소장 목록에 등록된 물건이며, 이 보증서와 함께 전해 드립니다.<br><small>(견본 문구 — 실제 보증 문구는 확정 전)</small></p>' +
      '<div class="c-foot"><div><span>발행일</span><b>' + todayStr() + '</b></div><div class="c-sign"><span>수집가 서명 자리</span><b>TJ Kim</b></div><div class="c-seal" aria-hidden="true">TJ<br>KIM</div></div></div>';
  }

  /* ───────── 주문 안내 표 · 포트폴리오 ───────── */
  function renderTerms() {
    $('#bandTbl tbody').innerHTML = BANDS.filter(function (b) { return b.k; }).map(function (b) {
      return '<tr><th scope="row">' + esc(b.label) + '</th><td>' + esc(b.fit) + '</td><td>' + esc(b.tierTxt) + '</td></tr>';
    }).join('');
  }
  var CASES = [
    { no: 'APAC190101072', org: '주식회사 한빛정밀', kind: '기업', occ: '창립 30주년 · 1996년 창립', qty: '임직원 120명',
      mix: '1996년 진품 1점(로비 대표작) + 같은 액자의 복제 지도 프린트 120점', plate: ['주식회사 한빛정밀', '창립 30주년 기념', '1996 — 2026'], note: '그 해 물건은 대표작으로, 직원 선물은 프린트로 통일.' },
    { no: 'AM20110225011', org: '누리해운 주식회사', kind: '기업', occ: '일본 파트너사 VIP 선물', qty: '5점',
      mix: '일본과 한국이 함께 나오는 옛 지도 진품 · 오동나무 상자 · 영문 보증서', plate: ['NURI SHIPPING', 'In Partnership', '2016 — 2026'], note: '제작 50년이 넘은 물건이라 반출 확인부터 일정에 넣음 (확인 필요).' },
    { no: 'AMKC211125135', org: '가람시 국제교류재단', kind: '공공 · 재단', occ: '국제행사 참가자 기념품', qty: '80점',
      mix: '부산이 나오는 진품 지도 1점(행사장 전시) + 소형 복제 프린트 80점', plate: ['가람시 국제교류재단', '국제도시포럼', '2026'], note: '참가자 중 공직자가 있어 기념품 가액을 낮게 (청탁금지법 확인 필요).' },
    { no: 'AOAC200308023B', org: '한결은행', kind: '금융', occ: '장기근속 35년 시상 · 1991년 입사', qty: '12명',
      mix: '입사연도 ±2년 진품 12점 · 이름 각인 명판 · 차콜 하드박스', plate: ['홍○○ 님', '35년 근속을 감사드리며', '1991 — 2026'], note: '받는 분마다 다른 물건, 명판만 같은 디자인.' }
  ];
  function renderCases() {
    $('#casesGrid').innerHTML = CASES.map(function (c) {
      var it = BYNO[c.no];
      return '<article class="case"><div class="case-ph">' + photo(it, { w: 600, alt: false }) + '<span class="case-ex">예시 · 가상 사례</span></div>' +
        '<div class="case-b"><p class="case-k">' + esc(c.kind) + ' · ' + esc(c.qty) + '</p><h3>' + esc(c.org) + ' <small>(가상)</small></h3>' +
        '<p class="case-o">' + esc(c.occ) + '</p><p>' + esc(c.mix) + '</p>' +
        '<div class="mini-plate"><span>' + esc(c.plate[0]) + '</span><b>' + esc(c.plate[1]) + '</b><small>' + esc(c.plate[2]) + '</small></div>' +
        (c.note ? '<p class="case-n">' + esc(c.note) + '</p>' : '') +
        (it ? '<p class="case-src">사용한 소장품 · ' + esc(shortTitle(it.title, 70)) + ' (' + esc(it.year) + ')</p>' : '') + '</div></article>';
    }).join('');
  }

  /* ───────── 견적 요청 ───────── */
  function syncQuoteFromFinder(p) {
    $('#qOcc').value = p.occ; $('#qQty').value = p.qty; $('#qBand').value = p.band;
    $('#qGraftQ').checked = p.graft;
    if (p.abroad) $$('#qform [name=ship]').forEach(function (r) { r.checked = r.value === 'abroad'; });
    renderCost();
  }
  function addBiz(d, n) {
    var x = new Date(d.getTime());
    while (n > 0) { x.setDate(x.getDate() + 1); var w = x.getDay(); if (w !== 0 && w !== 6) n--; }
    return x;
  }
  function fmt(d) { return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }
  function timeline() {
    var q = qtyNow(), ship = ($('#qform [name=ship]:checked') || {}).value, bx = optOf('box', S.pack.box);
    var st = [{ l: '상담 · 제안', d: 5 }, { l: '시안 확인', d: 3 }, { l: '액자 · 각인 제작', d: 10 }];
    if (bx.days) st.push({ l: bx.label, d: bx.days });
    if (q >= 200) st.push({ l: '대량 제작 (200점+)', d: 10 }); else if (q >= 50) st.push({ l: '대량 제작 (50점+)', d: 5 });
    if (ship === 'each') st.push({ l: '수령인별 발송', d: 3 });
    if (ship === 'abroad') st.push({ l: '해외 반출 확인', d: 10, unsure: true });
    var total = st.reduce(function (s, x) { return s + x.d; }, 0);
    return { steps: st, total: total, earliest: addBiz(new Date(), total) };
  }
  function renderQuote() {
    var q = qtyNow(), occ = OCCK[$('#qOcc').value] || OCC[0], band = BANDK[$('#qBand').value] || BANDS[0];
    var u = packUnit(), d = discount(q), tl = timeline(), L = lines();
    var items = S.tray.map(function (i) { return ALL[i]; }).filter(Boolean);
    var want = $('#qDate').value ? new Date($('#qDate').value + 'T00:00:00') : null;
    var late = want && want < tl.earliest;
    var tiers = {}; items.forEach(function (it) { var k = it.tier || '?'; tiers[k] = (tiers[k] || 0) + 1; });
    var tierTxt = Object.keys(tiers).sort().map(function (k) { return (k === '?' ? '가격 문의' : k) + ' ' + tiers[k] + '점'; }).join(' · ');

    $('#qsum').innerHTML =
      '<h3>견적 요약 <i class="ex">예시</i></h3>' +
      '<dl class="qs-dl"><div><dt>행사</dt><dd>' + esc(occ.label) + '</dd></div><div><dt>수량</dt><dd>' + q + '점</dd></div>' +
      '<div><dt>예산대</dt><dd>' + esc(band.label) + '</dd></div>' +
      (S.plan ? '<div><dt>구성안</dt><dd>' + esc(S.plan) + '</dd></div>' : '') + '</dl>' +
      '<div class="qs-blk"><p class="qs-h">견적함 진품 <b>' + items.length + '</b>점' + (tierTxt ? ' <span class="muted">· ' + esc(tierTxt) + '</span>' : '') + '</p>' +
      (items.length ? '<ul class="qs-items">' + items.map(function (it) {
        return '<li><span>' + esc(shortTitle(it.title, 46)) + ' <small>' + esc(it.year) + '</small></span><button type="button" class="x" data-rm="' + it.i + '" aria-label="' + esc(shortTitle(it.title, 30)) + ' 빼기">×</button></li>';
      }).join('') + '</ul>' : '<p class="muted">선물 찾기 결과에서 “견적에 담기”를 누르면 여기 모여요. 비워 두면 상담 때 골라 드려요.</p>') + '</div>' +
      '<div class="qs-blk"><p class="qs-h">포장</p><p>' + esc(optOf('frame', S.pack.frame).label) + ' · ' + esc(optOf('box', S.pack.box).label) + ' · ' + esc(optOf('plate', S.pack.plate).label) + ' 명판</p>' +
      (L.filter(Boolean).length ? '<p class="qs-plate">“' + esc(L.filter(Boolean).join(' / ')) + '”</p>' : '') +
      '<p class="qs-sum"><span>포장 · 가공비</span><b>' + won(u.unit * q * (1 - d)) + '</b></p><p class="muted">1점 ' + won(u.unit) + (d ? ' · 수량 할인 ' + Math.round(d * 100) + '%' : '') + ' · 물건값 별도</p></div>' +
      '<div class="qs-blk"><p class="qs-h">납기 <span class="muted">영업일 ' + tl.total + '일 안팎</span></p>' +
      '<div class="tl" role="img" aria-label="납기 단계 ' + tl.steps.map(function (s) { return s.l + ' ' + s.d + '일'; }).join(', ') + '">' +
      tl.steps.map(function (s) { return '<span class="tl-s' + (s.unsure ? ' tl-u' : '') + '" style="flex:' + s.d + '" title="' + esc(s.l) + ' ' + s.d + '일"></span>'; }).join('') + '</div>' +
      '<ul class="tl-l">' + tl.steps.map(function (s) { return '<li' + (s.unsure ? ' class="tl-u"' : '') + '><span>' + esc(s.l) + (s.unsure ? ' (확인 필요)' : '') + '</span><b>' + s.d + '일</b></li>'; }).join('') + '</ul>' +
      '<p class="qs-ear">가장 빠른 납품 <b>' + fmt(tl.earliest) + '</b></p>' +
      (late ? '<p class="qs-late">희망일(' + fmt(want) + ')이 빠듯해요. 상자를 하드박스로 바꾸거나 복제 프린트 비중을 늘리면 줄어들 수 있어요.</p>' : '') +
      ($('#qGraftQ').checked ? '<p class="qs-late">공직자 등 수령 — 청탁금지법 가액 기준 확인 필요</p>' : '') + '</div>';
  }
  function initQuote() {
    var f = $('#qform');
    f.addEventListener('input', function () { renderCost(); renderQuote(); });
    f.addEventListener('change', function () { renderCost(); renderQuote(); });
    $('#pkCertEn').addEventListener('change', renderPack);
    $('#qsum').addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) toggleTray(+b.dataset.rm); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var miss = [];
      [['qOrg', '회사 · 기관명'], ['qName', '담당자 이름'], ['qMail', '이메일']].forEach(function (x) {
        var el = $('#' + x[0]), ok = el.value.trim() && el.checkValidity();
        el.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok) miss.push(x[1]);
      });
      if (!$('#qAgree').checked) miss.push('수집 동의');
      if (miss.length) { $('#qErr').textContent = '확인해 주세요: ' + miss.join(', '); var first = $('#qform [aria-invalid=true]') || $('#qAgree'); first.focus(); return; }
      $('#qErr').textContent = '';
      var d = new Date(), id = 'Q019-' + String(d.getFullYear()).slice(2) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + Math.floor(100 + Math.random() * 900);
      var rec = {
        id: id, at: d.toISOString(), org: $('#qOrg').value.trim(), type: $('#qType').value, name: $('#qName').value.trim(), occ: $('#qOcc').value, qty: qtyNow(), band: $('#qBand').value,
        plan: S.plan, items: S.tray.map(function (i) { return ALL[i].no; }), pack: { frame: S.pack.frame, mat: S.pack.mat, box: S.pack.box, plate: S.pack.plate, lines: lines() },
        date: $('#qDate').value, ship: ($('#qform [name=ship]:checked') || {}).value, tax: $('#qTax').checked
      };
      var all = store('tj019.quotes') || []; all.push(rec); store('tj019.quotes', all);
      var tl = timeline();
      var done = $('#qdone');
      done.innerHTML = '<div class="done-in"><p class="kicker">SAVED · NOT SENT</p><h3>견적 요청이 이 브라우저에 저장됐어요</h3>' +
        '<p>요청 번호 <b class="mono">' + esc(id) + '</b> <i class="ex">시안</i></p>' +
        '<p>' + esc(rec.org) + ' · ' + esc(OCCK[rec.occ].label) + ' · ' + rec.qty + '점 · 견적함 ' + rec.items.length + '점 · 가장 빠른 납품 ' + fmt(tl.earliest) + '</p>' +
        '<p class="muted">시안이라 실제로 전송되지 않아요. 실제 서비스에서는 담당자가 2영업일 안에 견적서와 구성안을 보내는 흐름이에요 (예시).</p>' +
        '<div class="done-act"><button type="button" class="btn btn-gold btn-sm" data-new>새로 쓰기</button><button type="button" class="btn btn-line btn-sm" data-wipe>저장한 요청 지우기 (' + all.length + '건)</button></div></div>';
      done.hidden = false; done.focus();
    });
    $('#qdone').addEventListener('click', function (e) {
      if (e.target.closest('[data-new]')) { $('#qdone').hidden = true; $('#qOrg').focus(); }
      if (e.target.closest('[data-wipe]')) { try { localStorage.removeItem('tj019.quotes'); } catch (x) {} e.target.closest('[data-wipe]').textContent = '지웠어요'; }
    });
  }

  /* ───────── 시작 ───────── */
  initHero();
  initOcc();
  initFinder();
  initPack();
  initQuote();
  renderTerms();
  renderCases();
  setView('frame');
  // 첫 화면 예시: 창립 기념 1996, 30점
  setOcc('found');
  $('#fYear').value = 1996; $('#fQty').value = 120;
  runSearch();
  renderPack();
  renderTray();
})();
