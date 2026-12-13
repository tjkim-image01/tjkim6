/* 기획안 023 · 판매 대행 — 샘플 동작
   데이터: window.TJ_PHOTO_ITEMS (읽기만). 진행 상태 · 문의 · 판매가 · 정산은 정해진 씨앗(23)으로 만든 예시 데이터.
   보드 상태만 localStorage 에 저장. 신청 폼은 아무것도 전송 · 저장하지 않는다. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clip(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function num(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function won(n) { // 예: 3.5만 원 · 152만 원 · 8,000원
    var neg = n < 0; n = Math.abs(Math.round(n));
    var s;
    if (n >= 10000) { var m = n / 10000; s = (m >= 100 ? num(m) : (Math.round(m * 10) / 10).toLocaleString('ko-KR')) + '만 원'; }
    else s = num(n) + '원';
    return (neg ? '−' : '') + s;
  }
  function r10k(n) { return Math.round(n / 10000) * 10000; }

  var ITEMS = (window.TJ_PHOTO_ITEMS || []).filter(function (it) { return it && it.no && it.title; });
  var BY_NO = {};
  ITEMS.forEach(function (it) { if (!BY_NO[it.no]) BY_NO[it.no] = it; });
  var CAT = { MAP: '지도', PRINT: '판화 · 인쇄물', BOOK: '책', OBJECT: '물건' };

  /* ───────── 씨앗 난수 (새로 고쳐도 같게) ───────── */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, rnd) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  function rint(rnd, a, b) { return a + Math.floor(rnd() * (b - a + 1)); }

  /* ───────── 단계 · 흐름 ───────── */
  var STAGES = [
    { id: 'in', name: '입고', color: '#8E959D', task: '검수 일정 잡기 · 상태 기록' },
    { id: 'photo', name: '촬영', color: '#A39C88', task: '대표 · 세부 사진 찍기' },
    { id: 'desc', name: '설명', color: '#B9A06B', task: '한글 · 영문 설명, 이름표 쓰기' },
    { id: 'approve', name: '채널 승인 대기', color: '#C8913D', task: '소장자에게 채널 · 최저가 승인 요청' },
    { id: 'listed', name: '등록', color: '#A8963E', task: '채널 등록 확인 · 홍보 글' },
    { id: 'inquiry', name: '문의 중', color: '#7D9246', task: '문의 답하기 · 제안 정리' },
    { id: 'sold', name: '판매', color: '#5A8A4C', task: '결제 확인 · 포장 · 배송' },
    { id: 'settled', name: '정산', color: '#3D7650', task: '정산서 보내기' }
  ];
  var STAGE_IX = {}; STAGES.forEach(function (s, i) { STAGE_IX[s.id] = i; });

  var FLOW = [
    ['맡기기', '목록 · 사진 받기, 방문 수거 또는 입고', '소장자 → 팀'],
    ['검수 · 촬영', '상태 확인, 대표 사진 · 세부 사진', '팀'],
    ['설명 쓰기', '한글 · 영문 설명, 이름표(022)', '팀'],
    ['채널 고르기', '물건 성격 · 가격대 · 대상에 맞춰 1~3개 채널', '팀 제안 → 소장자 승인'],
    ['가격 정하기', '제안 가격 범위 + 소장자 최저가', '팀 제안 → 소장자 승인'],
    ['등록 · 홍보', '채널별 등록, 014 이야기 · 인스타', '팀'],
    ['문의 · 협상', '질문 응대, 가격 제안 받기 (최저가 아래는 소장자에게 물음)', '팀'],
    ['판매 · 포장 · 배송', '결제 확인, 022 포장, 국내 · 해외 배송', '팀'],
    ['정산 · 리포트', '판매가 − 채널 수수료 − 대행 수수료 = 소장자 몫, 월간 리포트', '팀 → 소장자'],
    ['안 팔리면', '기간 뒤 채널 바꾸기 · 가격 조정 제안 · 돌려주기', '팀 제안 → 소장자 결정']
  ];

  /* ───────── 가격대 등급 (예시) ───────── */
  // 등급 기준은 소장품 데이터: A < $100 · B < $500 · C < $2,000 · D ≥ $2,000. 원화는 예시 환율로 바꾼 범위.
  var TIERS = {
    A: { usd: '$100 미만', lo: 30000, hi: 130000, fee: 0.30, name: '가격대 A' },
    B: { usd: '$100–500', lo: 140000, hi: 650000, fee: 0.25, name: '가격대 B' },
    C: { usd: '$500–2,000', lo: 700000, hi: 2600000, fee: 0.18, name: '가격대 C' },
    D: { usd: '$2,000 이상', lo: 2700000, hi: 9000000, fee: 0.12, name: '가격대 D', open: true }
  };
  var INTERNAL_FEE = 0.10;
  function tierOfPrice(p) { return p < 135000 ? 'A' : p < 675000 ? 'B' : p < 2700000 ? 'C' : 'D'; }
  function midPrice(t) { var x = TIERS[t]; return r10k(Math.sqrt(x.lo * x.hi)); }

  /* ───────── 채널 (예시) ───────── */
  var CHANNELS = [
    { id: 'c021', code: '021', own: true, name: '매장 (연희우체국 2층)', short: '매장 021', href: '../021/index.html', tiers: 'AB',
      fit: '엽서 · 작은 판화 · 손에 들고 볼 물건', who: '지나가다 · 찾아오는 손님, 첫 수집', cost: '매장 운영비 8% + 카드 2%', pct: 0.10, fixed: 0, factor: 0.95, time: '2~8주' },
    { id: 'c018', code: '018', own: true, name: '자체 숍 (위탁 판매 장터)', short: '자체 숍 018', href: '../018/index.html', tiers: 'ABC',
      fit: '설명이 붙으면 팔리는 물건 대부분', who: '국내 수집가 · 선물', cost: '결제 3.3% + 국내 배송 6,000원', pct: 0.033, fixed: 6000, factor: 1.0, time: '2~12주' },
    { id: 'c016', code: '016', own: true, name: '월간 진품 상자', short: '진품 상자 016', href: '../016/index.html', tiers: 'A',
      fit: '주제가 맞는 저가 판화 · 인쇄물', who: '구독자', cost: '상자 구성 · 포장 15%', pct: 0.15, fixed: 0, factor: 0.85, time: '다음 달 주제가 맞을 때' },
    { id: 'c010', code: '010', own: true, name: '월간 경매', short: '월간 경매 010', href: '../010/index.html', tiers: 'BCD',
      fit: '찾는 사람이 여럿인 물건, 시세가 애매한 물건', who: '경쟁하는 수집가 · 딜러', cost: '판매자 수수료 10% (010 규칙)', pct: 0.10, fixed: 0, factor: 1.05, time: '다음 회차, 4~6주' },
    { id: 'c020', code: '020', own: true, name: 'Korea Abroad 해외 숍', short: '해외 숍 020', href: '../020/index.html', tiers: 'BCD',
      fit: '한국 관련 고지도 · 서양인 여행기 · 판화', who: '해외 수집가 · 도서관', cost: '해외 결제 4.5% + 해외 배송 · 보험 45,000원', pct: 0.045, fixed: 45000, factor: 1.15, time: '1~3개월' },
    { id: 'c013', code: '013', own: true, name: '기관 컬렉션 제안실', short: '기관 제안 013', href: '../013/index.html', tiers: 'CD',
      fit: '같은 주제 여러 점, 연구 가치 큰 물건', who: '박물관 · 도서관 · 대학 (예시)', cost: '해제 · 서류 준비 5%', pct: 0.05, fixed: 0, factor: 1.0, time: '3~12개월' },
    { id: 'consult', code: '팀', own: true, name: '개별 상담 판매', short: '개별 상담', href: '', tiers: 'D',
      fit: '값이 큰 한 점, 등급 미정 물건', who: '알고 찾아오는 수집가 · 딜러', cost: '감정 · 상담 실비 50,000원', pct: 0, fixed: 50000, factor: 1.0, time: '1~6개월' },
    { id: 'xAuc', code: '외부', own: false, name: '국내 고서 경매사 위탁', short: '고서 경매 위탁(예시)', tiers: 'C',
      fit: '국내 수요가 큰 고서 · 고지도', who: '경매사 고객', cost: '판매자 수수료 15% + 사진 · 도록비 30,000원', pct: 0.15, fixed: 30000, factor: 1.05, time: '2~3개월' },
    { id: 'xBig', code: '외부', own: false, name: '대형 경매 위탁', short: '대형 경매 위탁(예시)', tiers: 'D',
      fit: '값이 아주 크고 이름난 물건', who: '국내외 큰손 · 기관', cost: '판매자 수수료 15% + 보험 1%', pct: 0.16, fixed: 0, factor: 1.1, time: '3~6개월' },
    { id: 'xMkt', code: '외부', own: false, name: '국내 오픈마켓', short: '오픈마켓(예시)', tiers: 'AB',
      fit: '엽서 · 소품 · 같은 물건이 여럿', who: '일반 구매자', cost: '판매 수수료 12% + 배송 4,000원', pct: 0.12, fixed: 4000, factor: 0.95, time: '1~8주' },
    { id: 'xIntl', code: '외부', own: false, name: '해외 마켓플레이스', short: '해외 마켓(예시)', tiers: 'BC',
      fit: '해외에서 찾는 판화 · 책', who: '해외 일반 구매자', cost: '판매 수수료 13% + 해외 배송 45,000원', pct: 0.13, fixed: 45000, factor: 1.05, time: '1~3개월' }
  ];
  var CH = {}; CHANNELS.forEach(function (c) { CH[c.id] = c; });

  function calc(price, ch, internal) {
    var sale = r10k(price * ch.factor);
    var chCost = Math.round(sale * ch.pct + ch.fixed);
    var t = tierOfPrice(sale);
    var rate = internal ? INTERNAL_FEE : TIERS[t].fee;
    var fee = Math.round(sale * rate);
    return { sale: sale, chCost: chCost, fee: fee, rate: rate, tier: t, owner: sale - chCost - fee };
  }

  /* ───────── 물건 성격 판별 ───────── */
  var RE_KOREA = /kor(ea|ee|ée)|corea|cor[eé]e|corai|조선|한국|대한|경성|한성|서울|seoul|keijo|chosen|quelpaert|제주|평양|한양|한반도|고려/i;
  var RE_TRAVEL = /voyage|travel|journey|reise|narrative|expedition|account of|journal|notes|여행|기행/i;
  var STOP = { the: 1, and: 1, des: 1, del: 1, von: 1, map: 1, carte: 1, 'with': 1, der: 1, une: 1, 'for': 1 };
  function themeKey(it) {
    var w = it.title.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z가-힣0-9 ]/g, ' ').split(/\s+/)
      .filter(function (x) { return x.length > 2 && !STOP[x]; }).slice(0, 2);
    return w.length < 2 ? '' : it.cat + ':' + w.join(' ');
  }
  var THEME_COUNT = {};
  ITEMS.forEach(function (it) { var k = themeKey(it); if (k) THEME_COUNT[k] = (THEME_COUNT[k] || 0) + 1; });

  var INFO_CACHE = {};
  function info(it) {
    if (INFO_CACHE[it.no]) return INFO_CACHE[it.no];
    var korea = RE_KOREA.test(it.title);
    var travel = it.cat === 'BOOK' && RE_TRAVEL.test(it.title);
    var k = themeKey(it);
    var nimg = it.nimg || (it.img ? it.img.length : 0);
    return (INFO_CACHE[it.no] = {
      tier: it.tier || null, korea: korea, travel: travel,
      koreaRule: (it.cat === 'MAP' && korea) || (it.cat === 'BOOK' && (travel || korea)),
      theme: k, themeN: k ? THEME_COUNT[k] : 0, nimg: nimg, hold: nimg < 2
    });
  }

  var TIER_RULE = { A: ['c021', 'c018', 'c016'], B: ['c018', 'c010'], C: ['c010', 'c020', 'xAuc'], D: ['c013', 'consult', 'xBig'] };
  var THEME_MIN = 4;

  function recommend(it) {
    var f = info(it), score = {}, why = {}, rules = [];
    function add(id, s, reason) { score[id] = (score[id] || 0) + s; (why[id] = why[id] || []).push(reason); }
    if (f.tier) {
      TIER_RULE[f.tier].forEach(function (id, i) { add(id, 3 - i * 0.1, '가격대 ' + f.tier); });
      rules.push({ on: true, label: '가격대 ' + f.tier + ' (' + TIERS[f.tier].usd + ')', out: TIER_RULE[f.tier].map(function (id) { return CH[id].short; }).join(' · ') });
    } else {
      add('consult', 3, '등급 미정');
      rules.push({ on: true, label: '가격대 등급 없음', out: '개별 상담 — 감정 먼저' });
    }
    var krLabel = f.travel ? '서양인 여행기' : (it.cat === 'MAP' ? '한국 관련 지도' : '한국 관련 책');
    if (f.koreaRule) {
      add('c020', 2, krLabel); add('c013', 1.8, krLabel);
      rules.push({ on: true, label: krLabel, out: '+ 해외 숍 020 · 기관 제안 013' });
    } else {
      rules.push({ on: false, label: '한국 관련 지도 · 서양인 여행기', out: f.korea ? '한국 관련이지만 지도 · 여행기가 아님' : '해당 없음' });
    }
    if (f.themeN >= THEME_MIN) {
      add('c013', 1.5, '같은 주제 ' + f.themeN + '점');
      rules.push({ on: true, label: '같은 주제가 여러 점 (' + f.themeN + '점)', out: '세트로 묶어 기관 제안 013' });
    } else {
      rules.push({ on: false, label: '같은 주제가 여러 점', out: f.themeN > 1 ? '비슷한 물건 ' + f.themeN + '점 — 세트로는 적음' : '해당 없음' });
    }
    rules.push({ on: f.hold, warn: f.hold, label: '사진 2장 미만', out: f.hold ? '사진 ' + f.nimg + '장 — 먼저 재촬영 (등록 보류)' : '사진 ' + f.nimg + '장 — 통과' });
    var list = Object.keys(score).map(function (id) { return { ch: CH[id], score: score[id], why: why[id] }; })
      .sort(function (a, b) { return b.score - a.score; });
    return { info: f, rules: rules, list: list, top: list.slice(0, 3), extra: list.slice(3) };
  }

  /* ───────── 사진 + 글자 카드 대체 (제목은 다시 쓰지 않는다) ───────── */
  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) { var ph = img.closest('.ph'); if (ph) ph.classList.add('no-photo'); };
  }
  function ph(it, o) {
    o = o || {};
    var id = it.img && it.img[0];
    var img = id && window.TJPhoto ? TJPhoto.tag(id, { w: o.w || 400, alt: '', cls: 'ph-img', eager: o.eager }) : '';
    return '<div class="ph' + (o.cls ? ' ' + o.cls : '') + (img ? '' : ' no-photo') + '">' +
      '<div class="ph-fb" aria-hidden="true"><span class="fb-cat">' + esc(CAT[it.cat] || it.cat) + '</span>' +
      (o.mini ? '' : '<span class="fb-no mono">' + esc(it.no) + '</span><span class="fb-note">사진 준비 중</span>') + '</div>' + img + '</div>';
  }
  function tierChip(t) { return '<span class="tier tier--' + (t || 'X') + ' mono" title="' + (t ? TIERS[t].name + ' · ' + TIERS[t].usd : '등급 미정') + '">' + (t || '?') + '</span>'; }
  function exTag(txt) { return '<span class="tag tag--ex">' + (txt || '예시') + '</span>'; }

  /* ───────── 예시 데이터: 맡긴 물건 120점 ───────── */
  var SEED = 23;
  var DATA = (function () {
    var rnd = mulberry32(SEED);
    var seen = {}, pool = [];
    ITEMS.forEach(function (it) { if (it.tier && !seen[it.title]) { seen[it.title] = 1; pool.push(it); } });
    shuffle(pool, rnd);
    var picked = pool.slice(0, 120);
    var counts = [8, 10, 12, 8, 28, 22, 10, 22];
    var stages = [];
    counts.forEach(function (n, i) { for (var k = 0; k < n; k++) stages.push(STAGES[i].id); });
    shuffle(stages, rnd);
    var rows = picked.map(function (it, i) {
      var rec = recommend(it), st = stages[i], six = STAGE_IX[st];
      var top = rec.top.length ? rec.top : [{ ch: CH.c018 }];
      var ch = top[Math.floor(rnd() * Math.min(2, top.length))].ch;
      var r = { it: it, no: it.no, stage: st, ch: ch, rec: rec, days: rint(rnd, 1, 14), inq: 0, listedDays: 0, price: 0, monthAgo: -1, saleDays: 0 };
      if (st === 'listed') { r.listedDays = rint(rnd, 5, 175); r.inq = rnd() < 0.55 ? 0 : rint(rnd, 1, 2); }
      if (st === 'inquiry') { r.listedDays = rint(rnd, 8, 120); r.inq = rint(rnd, 1, 7); }
      if (six >= 6) {
        var t = TIERS[it.tier];
        var p = Math.exp(Math.log(t.lo) + rnd() * (Math.log(t.open ? t.lo * 2.2 : t.hi) - Math.log(t.lo)));
        r.price = r10k(p);
        r.inq = rint(rnd, 1, 9);
        r.saleDays = rint(rnd, 12, 120);
        r.monthAgo = st === 'sold' ? (rnd() < 0.6 ? 0 : 1) : (rnd() < 0.3 ? 0 : rint(rnd, 1, 5));
        r.calc = calc(r.price / ch.factor, ch, false);
      }
      return r;
    });
    // 최저가 아래 제안 (문의 중 2점)
    var offers = rows.filter(function (r) { return r.stage === 'inquiry'; }).slice(0, 2).map(function (r) {
      var ask = midPrice(r.it.tier);
      return { r: r, ask: ask, min: r10k(ask * 0.8), offer: r10k(ask * 0.68) || 10000 };
    });
    return { rows: rows, offers: offers };
  })();
  var ROWS = DATA.rows;

  function stageCounts(rows) {
    var c = {}; STAGES.forEach(function (s) { c[s.id] = 0; });
    rows.forEach(function (r) { c[r.stage]++; }); return c;
  }
  var REP = (function () {
    var sc = stageCounts(ROWS);
    var soldRows = ROWS.filter(function (r) { return STAGE_IX[r.stage] >= 6; });
    var avgDays = Math.round(soldRows.reduce(function (a, r) { return a + r.saleDays; }, 0) / (soldRows.length || 1));
    var month = soldRows.filter(function (r) { return r.stage === 'settled' && r.monthAgo === 0; });
    var tot = month.reduce(function (a, r) { a.sale += r.calc.sale; a.ch += r.calc.chCost; a.fee += r.calc.fee; a.owner += r.calc.owner; return a; }, { sale: 0, ch: 0, fee: 0, owner: 0 });
    var trend = [0, 0, 0, 0, 0, 0];
    soldRows.forEach(function (r) { if (r.monthAgo >= 0 && r.monthAgo < 6) trend[5 - r.monthAgo]++; });
    var listedPlus = ROWS.filter(function (r) { return STAGE_IX[r.stage] >= 4; });
    return { sc: sc, sold: soldRows.length, avgDays: avgDays, month: month, tot: tot, trend: trend, live: listedPlus.length - soldRows.length, inq: listedPlus.reduce(function (a, r) { return a + r.inq; }, 0) };
  })();

  /* ═════════ 홈 ═════════ */
  function kpi(label, val, unit, note) {
    return '<div class="kpi"><span class="kpi-l">' + label + '</span><span class="kpi-v mono">' + val + '<small>' + unit + '</small></span>' + (note ? '<span class="kpi-n">' + note + '</span>' : '') + '</div>';
  }
  function pipeBar(sc, total, labels) {
    return STAGES.map(function (s) {
      var n = sc[s.id]; if (!n) return '';
      return '<span class="seg" style="flex:' + n + ';background:' + s.color + '" title="' + s.name + ' ' + n + '점">' + (labels ? '<b class="mono">' + n + '</b>' : '') + '</span>';
    }).join('');
  }
  function renderHome() {
    if (window.TJ_PHOTO_STATS && TJ_PHOTO_STATS.total) $('#statTotal').textContent = num(TJ_PHOTO_STATS.total);
    $('#homeKpis').innerHTML =
      kpi('맡은 물건', num(ROWS.length), '점', '예시') +
      kpi('판매 완료', num(REP.sold), '점', '예시') +
      kpi('평균 판매 기간', REP.avgDays, '일', '예시') +
      kpi('운영 채널', CHANNELS.length, '곳', '외부 4곳은 예시');
    $('#homePipe').innerHTML = pipeBar(REP.sc, ROWS.length, true);
    $('#homePipeLegend').innerHTML = STAGES.map(function (s) {
      return '<li><i style="background:' + s.color + '"></i>' + s.name + ' <b class="mono">' + REP.sc[s.id] + '</b></li>';
    }).join('');
    var recent = ROWS.filter(function (r) { return r.stage === 'in' || r.stage === 'photo'; }).slice(0, 4);
    $('#homeRecent').innerHTML = recent.map(function (r) {
      return '<figure class="recent">' + ph(r.it, { w: 240, cls: 'ph--sq', mini: true }) +
        '<figcaption><span class="mono">' + esc(r.no) + '</span>' + esc(clip(r.it.title, 34)) + '</figcaption></figure>';
    }).join('');
    $('#flowList').innerHTML = FLOW.map(function (f, i) {
      var c = i < 8 ? STAGES[Math.min(7, Math.round(i * 7 / 9))].color : STAGES[7].color;
      var owner = /소장자/.test(f[2]);
      return '<li class="flow-step' + (owner ? ' is-owner' : '') + '" style="--c:' + c + '"><span class="flow-n mono">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<h3>' + f[0] + '</h3><p>' + esc(f[1]) + '</p><span class="who">' + f[2] + '</span></li>';
    }).join('');
    var rows = [
      ['A', '엽서 · 작은 판화', TIER_RULE.A], ['B', '설명이 붙으면 팔리는 중간 가격', TIER_RULE.B],
      ['C', '고지도 · 고서 중간 이상', TIER_RULE.C], ['D', '값이 큰 한 점', TIER_RULE.D]
    ];
    $('#homeTierMap').innerHTML = rows.map(function (r) {
      return '<div class="tm-row">' + tierChip(r[0]) + '<div class="tm-what"><b>가격대 ' + r[0] + '</b><span>' + r[1] + ' · ' + TIERS[r[0]].usd + '</span></div>' +
        '<div class="tm-ch">' + r[2].map(chPill).join('') + '</div></div>';
    }).join('') +
      '<div class="tm-row tm-row--plus"><span class="tier tier--K mono">+</span><div class="tm-what"><b>한국 관련 지도 · 서양인 여행기</b><span>해외 수집가 · 기관이 찾는 물건</span></div><div class="tm-ch">' + chPill('c020') + chPill('c013') + '</div></div>' +
      '<div class="tm-row tm-row--plus"><span class="tier tier--K mono">Σ</span><div class="tm-what"><b>같은 주제가 여러 점</b><span>세트로 묶으면 값이 커진다</span></div><div class="tm-ch">' + chPill('c013') + '</div></div>' +
      '<div class="tm-row tm-row--hold"><span class="tier tier--H mono">!</span><div class="tm-what"><b>사진 2장 미만</b><span>먼저 재촬영 — 등록 보류</span></div><div class="tm-ch"><span class="pill pill--hold">재촬영</span></div></div>';
  }
  function chPill(id) {
    var c = CH[id];
    return '<span class="pill ' + (c.own ? 'pill--own' : 'pill--ext') + '">' + (c.own && /^\d/.test(c.code) ? '<b class="mono">' + c.code + '</b> ' : '') + esc(c.own ? c.name.replace(/ \(.*\)/, '') : c.name) + (c.own ? '' : ' <small>예시</small>') + '</span>';
  }

  /* ═════════ 채널 지도 ═════════ */
  function chCard(c) {
    var link = c.own && c.href ? '<a class="ch-link" href="' + c.href + '">기획안 ' + c.code + ' 보기 →</a>' :
      (c.own ? '<span class="ch-link muted">대행 팀이 직접</span>' : '<span class="ch-link muted">실제로 쓸 곳은 정할 것</span>');
    return '<article class="ch-card' + (c.own ? '' : ' is-ext') + '">' +
      '<div class="ch-top"><span class="ch-code mono">' + esc(c.code) + '</span>' + (c.own ? '' : '<span class="tag tag--ext">예시 · 제휴 아님</span>') +
      '<span class="ch-tiers">' + c.tiers.split('').map(tierChip).join('') + '</span></div>' +
      '<h3>' + esc(c.name) + '</h3>' +
      '<dl><dt>맞는 물건</dt><dd>' + esc(c.fit) + '</dd><dt>대상</dt><dd>' + esc(c.who) + '</dd>' +
      '<dt>비용 구조</dt><dd>' + esc(c.cost) + ' <small class="ex">예시</small></dd><dt>걸리는 시간</dt><dd>' + esc(c.time) + ' <small class="ex">예시</small></dd></dl>' +
      link + '</article>';
  }
  function renderChannels() {
    $('#chOwn').innerHTML = CHANNELS.filter(function (c) { return c.own; }).map(chCard).join('');
    $('#chExt').innerHTML = CHANNELS.filter(function (c) { return !c.own; }).map(chCard).join('');
    var rows = [
      ['가격대 A (엽서 · 작은 판화)', TIER_RULE.A], ['가격대 B', TIER_RULE.B], ['가격대 C', TIER_RULE.C], ['가격대 D', TIER_RULE.D],
      ['한국 관련 지도 · 서양인 여행기', ['c020', 'c013'], '+ '], ['같은 주제가 여러 점', ['c013'], '세트로 묶어 ']
    ];
    $('#ruleTable tbody').innerHTML = rows.map(function (r) {
      return '<tr><th scope="row">' + r[0] + '</th><td>' + (r[2] || '') + r[1].map(chPill).join(' ') + '</td></tr>';
    }).join('') + '<tr><th scope="row">사진 2장 미만</th><td><span class="pill pill--hold">먼저 재촬영 (등록 보류)</span></td></tr>';
  }

  /* ═════════ 판매 시뮬레이터 ═════════ */
  var SIM = { it: null, price: 0, min: 0 };
  var SUGGEST = (function () {
    var tests = [
      ['A 등급 · 작은 물건', function (it, f) { return f.tier === 'A' && !f.hold && !f.koreaRule; }],
      ['B 등급', function (it, f) { return f.tier === 'B' && !f.hold && !f.koreaRule && f.themeN < THEME_MIN; }],
      ['C 등급 고서', function (it, f) { return f.tier === 'C' && it.cat === 'BOOK' && !f.hold && !f.koreaRule; }],
      ['D 등급 한 점', function (it, f) { return f.tier === 'D' && !f.hold && !f.koreaRule && f.themeN < THEME_MIN; }],
      ['한국 관련 지도', function (it, f) { return it.cat === 'MAP' && f.korea && f.tier === 'C' && !f.hold; }],
      ['서양인 여행기', function (it, f) { return f.travel && !f.hold; }],
      ['같은 주제 여러 점', function (it, f) { return f.themeN >= 10 && !f.hold && f.tier === 'B'; }],
      ['사진 1장뿐', function (it, f) { return f.hold && f.tier; }]
    ];
    return tests.map(function (t) { var it = ITEMS.filter(function (x) { return t[1](x, info(x)); })[0]; return it ? { label: t[0], it: it } : null; }).filter(Boolean);
  })();

  function renderSimPicker() {
    $('#simSuggest').innerHTML = SUGGEST.map(function (s) {
      return '<button type="button" class="chip" data-pick="' + esc(s.it.no) + '">' + tierChip(s.it.tier) + ' ' + esc(s.label) + '</button>';
    }).join('');
    var inp = $('#simSearch');
    inp.addEventListener('input', function () { searchSim(inp.value); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { var b = $('#simResults button'); if (b) { e.preventDefault(); b.focus(); } }
    });
    $('#simResults').addEventListener('keydown', function (e) {
      var bs = $$('#simResults button'), i = bs.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && i < bs.length - 1) { e.preventDefault(); bs[i + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? bs[i - 1] : inp).focus(); }
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick]');
      if (b) { e.preventDefault(); location.hash = '#simulator/' + encodeURIComponent(b.getAttribute('data-pick')); }
    });
    searchSim('');
  }
  function searchSim(q) {
    q = q.trim().toLowerCase();
    var out = [], seen = {};
    if (q.length >= 1) {
      for (var i = 0; i < ITEMS.length && out.length < 10; i++) {
        var it = ITEMS[i];
        if (seen[it.title]) continue;
        if ((it.title + ' ' + it.no + ' ' + (it.maker || '')).toLowerCase().indexOf(q) >= 0) { seen[it.title] = 1; out.push(it); }
      }
    }
    var box = $('#simResults');
    if (!q) { box.innerHTML = '<p class="muted small">한 글자 이상 넣으면 찾아 드립니다. 아래 예에서 골라도 됩니다.</p>'; return; }
    box.innerHTML = out.length ? out.map(function (it) {
      return '<button type="button" role="option" class="res" data-pick="' + esc(it.no) + '">' + ph(it, { w: 120, cls: 'ph--xs', mini: true }) +
        '<span class="res-t"><span class="mono muted">' + esc(it.no) + '</span>' + esc(clip(it.title, 70)) + '</span>' + tierChip(it.tier) + '</button>';
    }).join('') : '<p class="muted small">찾는 물건이 없어요. 다른 말로 찾아보세요.</p>';
  }

  function pickSim(no) {
    var it = BY_NO[no] || (SUGGEST[0] && SUGGEST[0].it);
    if (!it) return;
    $$('#simSuggest .chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pick') === it.no)); });
    if (SIM.it === it) return;
    SIM.it = it;
    var t = it.tier || 'D';
    SIM.price = midPrice(t);
    SIM.min = r10k(SIM.price * 0.8);
    renderSimOut();
  }

  function renderSimOut() {
    var it = SIM.it, rec = recommend(it), f = rec.info, t = it.tier || 'D', T = TIERS[t];
    var hi = T.open ? T.hi : T.hi;
    var html = '<article class="card sim-item">' + ph(it, { w: 480, cls: 'ph--sim', eager: true }) +
      '<div class="sim-meta"><div class="meta-row"><span class="mono">' + esc(it.no) + '</span><span>' + esc(CAT[it.cat] || it.cat) + '</span><span class="mono">' + esc(it.year || '연도 미상') + '</span>' +
      tierChip(it.tier) + '<span class="mono">사진 ' + f.nimg + '장</span>' + (f.korea ? '<span class="pill pill--k">한국 관련</span>' : '') + '</div>' +
      '<h2>' + esc(it.title) + '</h2>' + (it.maker ? '<p class="muted small">' + esc(clip(it.maker, 120)) + '</p>' : '') +
      (it.desc ? '<p class="sim-desc">' + esc(clip(it.desc, 220)) + '</p>' : '') + '</div></article>';
    if (f.hold) html += '<div class="alert alert--hold" role="note"><b>등록 보류 — 먼저 재촬영</b> 사진이 ' + f.nimg + '장뿐입니다. 대표 사진 · 세부 사진을 더 찍은 뒤에 채널에 올립니다. 아래 비교는 재촬영 뒤를 가정한 예시입니다.</div>';
    html += '<div class="sim-two">' +
      '<div class="card"><h3 class="card-h">적용된 규칙</h3><ul class="rules">' + rec.rules.map(function (r) {
        return '<li class="' + (r.warn ? 'is-warn' : r.on ? 'is-on' : 'is-off') + '"><span class="mk" aria-hidden="true">' + (r.warn ? '!' : r.on ? '✓' : '–') + '</span><span><span class="sr-only">' + (r.on ? '규칙 적용: ' : '규칙 미적용: ') + '</span><b>' + esc(r.label) + '</b><br><small>' + esc(r.out) + '</small></span></li>';
      }).join('') + '</ul></div>' +
      '<div class="card"><h3 class="card-h">추천 채널 <small class="muted">팀 제안 → 소장자 승인</small></h3><ol class="rec-list">' + rec.top.map(function (x, i) {
        return '<li><span class="rec-n mono">' + (i + 1) + '</span><span class="rec-b"><b>' + esc(x.ch.name) + '</b>' + (x.ch.own ? '' : ' <span class="tag tag--ext">예시 · 제휴 아님</span>') +
          '<small>' + x.why.map(esc).join(' · ') + ' · ' + esc(x.ch.time) + '</small></span></li>';
      }).join('') + '</ol>' + (rec.extra.length ? '<p class="small muted">추가 후보: ' + rec.extra.map(function (x) { return esc(x.ch.short) + ' (' + x.why.map(esc).join(' · ') + ')'; }).join(', ') + '</p>' : '') + '</div></div>';
    html += '<div class="card price-card"><h3 class="card-h">제안 가격 범위 ' + exTag() + '</h3>' +
      '<p class="small muted">가격대 등급 ' + t + (it.tier ? '' : '(등급 미정 → D로 가정)') + ' · ' + T.usd + ' 를 예시 환율로 바꾼 범위입니다. 실제 가격은 팀이 따로 정합니다.</p>' +
      '<div class="tier-scale" aria-hidden="true">' + ['A', 'B', 'C', 'D'].map(function (k) { return '<span class="ts' + (k === t ? ' is-on' : '') + '"><b class="mono">' + k + '</b><small>' + won(TIERS[k].lo) + (TIERS[k].open ? '~' : '–' + won(TIERS[k].hi)) + '</small></span>'; }).join('') + '</div>' +
      '<div class="price-big"><span class="mono">' + won(T.lo) + ' – ' + (T.open ? won(T.lo * 2.2) + ' 이상 (개별 감정)' : won(hi)) + '</span> <span class="tag tag--ex">예시</span></div>' +
      '<div class="row2">' +
      '<label>제안 가격 (예시) <output class="mono" id="simPriceOut">' + won(SIM.price) + '</output><input type="range" id="simPrice" min="' + T.lo + '" max="' + (T.open ? r10k(T.lo * 2.2) : hi) + '" step="10000" value="' + SIM.price + '"></label>' +
      '<label>소장자 최저가 (원, 예시) <input type="number" id="simMin" min="0" step="10000" value="' + SIM.min + '" inputmode="numeric"><small class="muted"><b class="mono" id="simMinOut">' + won(SIM.min) + '</b> — 이 금액보다 소장자 몫이 적으면 표시합니다</small></label>' +
      '</div></div>';
    html += '<div class="card"><h3 class="card-h">채널별 소장자 몫 비교 ' + exTag('모두 예시') + '</h3>' +
      '<p class="small muted">소장자 몫 = 예상 판매가 − 채널 비용 − 대행 수수료. 예상 판매가는 채널마다 예시 계수를 곱했습니다.</p>' +
      '<div class="table-scroll"><table class="tbl tbl--cmp"><thead><tr><th scope="col">채널</th><th scope="col" class="num">예상 판매가</th><th scope="col" class="num">채널 비용</th><th scope="col" class="num">대행 수수료</th><th scope="col" class="num">소장자 몫</th><th scope="col">걸리는 시간</th><th scope="col">최저가</th></tr></thead><tbody id="cmpBody"></tbody></table></div>' +
      '<p class="small" id="cmpNote"></p></div>';
    $('#simOut').innerHTML = html;
    var rng = $('#simPrice'), mi = $('#simMin');
    rng.addEventListener('input', function () { SIM.price = +rng.value; $('#simPriceOut').textContent = won(SIM.price); renderCmp(); });
    mi.addEventListener('input', function () { SIM.min = Math.max(0, +mi.value || 0); $('#simMinOut').textContent = won(SIM.min); renderCmp(); });
    renderCmp();
  }
  function renderCmp() {
    var it = SIM.it, rec = recommend(it), t = it.tier || 'D';
    var recIds = {}; rec.top.forEach(function (x) { recIds[x.ch.id] = 1; });
    var list = rec.list.map(function (x) { return x.ch; });
    CHANNELS.forEach(function (c) { if (c.tiers.indexOf(t) >= 0 && list.indexOf(c) < 0) list.push(c); });
    var below = 0;
    var rows = list.map(function (c) {
      var k = calc(SIM.price, c, false), low = SIM.min > 0 && k.owner < SIM.min;
      if (low) below++;
      var share = Math.max(0, k.owner / k.sale);
      return '<tr class="' + (recIds[c.id] ? 'is-rec' : '') + (low ? ' is-low' : '') + '"><th scope="row">' + (recIds[c.id] ? '<span class="badge">추천</span> ' : '') + esc(c.short) +
        '</th><td class="num mono">' + won(k.sale) + '</td><td class="num mono">−' + won(k.chCost) + '</td><td class="num mono">−' + won(k.fee) + ' <small>' + Math.round(k.rate * 100) + '%</small></td>' +
        '<td class="num mono owner"><b>' + won(k.owner) + '</b><span class="share" aria-hidden="true"><i style="width:' + Math.round(share * 100) + '%"></i></span></td><td>' + esc(c.time) + '</td>' +
        '<td>' + (low ? '<span class="flag">최저가 아래</span>' : '<span class="ok">통과</span>') + '</td></tr>';
    });
    $('#cmpBody').innerHTML = rows.join('');
    $('#cmpNote').innerHTML = below ? '<span class="flag">' + below + '개 채널</span> 은 소장자 몫이 최저가(' + won(SIM.min) + ')보다 적습니다 — 이 채널로 낼 때는 소장자에게 먼저 묻습니다.' : '모든 채널이 최저가 이상입니다.';
  }

  /* ═════════ 소장자 리포트 ═════════ */
  var DECISIONS = {};
  function renderReport() {
    var sc = REP.sc, total = ROWS.length;
    var chStats = CHANNELS.map(function (c) {
      var rs = ROWS.filter(function (r) { return r.ch === c && STAGE_IX[r.stage] >= 4; });
      return { c: c, listed: rs.length, inq: rs.reduce(function (a, r) { return a + r.inq; }, 0), sold: rs.filter(function (r) { return STAGE_IX[r.stage] >= 6; }).length };
    }).filter(function (s) { return s.listed; }).sort(function (a, b) { return b.listed - a.listed; });
    var maxL = Math.max.apply(null, chStats.map(function (s) { return Math.max(s.listed, s.inq); }));
    var tot = REP.tot;
    var unsold = ROWS.filter(function (r) { return r.stage === 'listed' && r.listedDays >= 90 && r.inq <= 1; })
      .sort(function (a, b) { return b.listedDays - a.listedDays; }).slice(0, 8).map(function (r) {
        var alt = r.rec.list.filter(function (x) { return x.ch !== r.ch; })[0];
        var s;
        if (r.listedDays >= 150) s = { k: 'return', t: '돌려주기 또는 기관 세트 후보', d: r.listedDays + '일 동안 문의 ' + r.inq + '건 — 소장자께 돌려드리거나 세트 제안에 넣는 것을 권합니다' };
        else if (alt) s = { k: 'move', t: '채널 바꾸기 → ' + alt.ch.short, d: alt.why.join(' · ') + ' 이유로 더 맞을 수 있습니다' };
        else s = { k: 'price', t: '가격 조정 −10% (예시)', d: '같은 채널에서 제안 가격을 낮춰 다시 올립니다' };
        return { r: r, s: s };
      });
    var trendMax = Math.max.apply(null, REP.trend.concat([1]));
    var months = ['7월', '8월', '9월', '10월', '11월', '12월'];

    var html = '';
    html += '<div class="rep-banner"><span class="tag tag--ex">예시 데이터</span> 이 리포트의 진행 상태 · 문의 수 · 판매가 · 정산은 정해진 씨앗으로 만든 예시입니다. 새로 고쳐도 같게 나옵니다. 물건은 실제 TJ 소장품(공개 정보)입니다.</div>';
    html += '<div class="rep-meta card"><dl>' +
      '<div><dt>소장자</dt><dd>TJ Kim (내부 대행 · 예시)</dd></div><div><dt>보고 기간</dt><dd class="mono">2026-12 (예시)</dd></div>' +
      '<div><dt>담당</dt><dd>판매 대행 팀 (예시)</dd></div><div><dt>계약</dt><dd>전부 대행 · 최저가 점마다 승인</dd></div></dl></div>';
    html += '<div class="rep-kpis">' +
      kpi('맡긴 물건', total, '점', '예시') + kpi('등록 · 판매 중', REP.live, '점', '예시') + kpi('누적 판매', REP.sold, '점', '예시') +
      kpi('평균 판매 기간', REP.avgDays, '일', '예시') + kpi('이번 달 소장자 몫', won(tot.owner).replace(' 원', ''), '원', '예시') + '</div>';
    // 파이프라인
    html += '<section class="card rep-sec" aria-labelledby="h-pipe"><h2 class="card-h" id="h-pipe">단계별 현황 <small class="muted">파이프라인 · ' + total + '점</small> ' + exTag('예시 데이터') + '</h2>' +
      '<div class="pipe-bar pipe-bar--big">' + pipeBar(sc, total, true) + '</div>' +
      '<ol class="pipe-cols">' + STAGES.map(function (s, i) {
        return '<li style="--c:' + s.color + '"><span class="pc-n mono">' + (i + 1) + '</span><span class="pc-name">' + s.name + '</span><b class="mono">' + sc[s.id] + '</b><span class="pc-bar"><i style="height:' + Math.round(sc[s.id] / 28 * 100) + '%"></i></span></li>';
      }).join('') + '</ol></section>';
    // 채널별
    html += '<div class="rep-two"><section class="card rep-sec" aria-labelledby="h-chs"><h2 class="card-h" id="h-chs">채널별 등록 · 문의 · 판매 ' + exTag('예시 데이터') + '</h2>' +
      '<div class="legend-row small"><span><i class="lg lg--l"></i>등록</span><span><i class="lg lg--q"></i>문의</span><span><i class="lg lg--s"></i>판매</span></div>' +
      '<div class="ch-bars">' + chStats.map(function (s) {
        function bar(cls, v) { return '<span class="hb ' + cls + '"><i style="width:' + Math.max(2, Math.round(v / maxL * 100)) + '%"></i><b class="mono">' + v + '</b></span>'; }
        return '<div class="chb"><span class="chb-name">' + esc(s.c.short) + '</span><span class="chb-bars">' + bar('hb--l', s.listed) + bar('hb--q', s.inq) + bar('hb--s', s.sold) + '</span></div>';
      }).join('') + '</div></section>';
    // 월별 판매 SVG
    var W = 320, H = 150, bw = 34, gap = (W - 6 * bw) / 7;
    var svg = '<svg class="trend" viewBox="0 0 ' + W + ' ' + (H + 26) + '" role="img" aria-label="최근 6개월 판매 수 (예시): ' + REP.trend.map(function (v, i) { return months[i] + ' ' + v + '점'; }).join(', ') + '">' +
      '<line x1="0" x2="' + W + '" y1="' + H + '" y2="' + H + '" stroke="#C9C2B2"/>' +
      REP.trend.map(function (v, i) {
        var h = Math.round(v / trendMax * (H - 24)), x = gap + i * (bw + gap);
        return '<rect x="' + x + '" y="' + (H - h) + '" width="' + bw + '" height="' + h + '" fill="' + (i === 5 ? '#E07A2E' : '#1F3A5F') + '" rx="2"/>' +
          '<text x="' + (x + bw / 2) + '" y="' + (H - h - 6) + '" text-anchor="middle" class="tv">' + v + '</text>' +
          '<text x="' + (x + bw / 2) + '" y="' + (H + 18) + '" text-anchor="middle" class="tl">' + months[i] + '</text>';
      }).join('') + '</svg>';
    html += '<section class="card rep-sec" aria-labelledby="h-trend"><h2 class="card-h" id="h-trend">월별 판매 <small class="muted">최근 6개월</small> ' + exTag('예시 데이터') + '</h2>' + svg +
      '<p class="small muted">판매 문의 합계 <b class="mono">' + REP.inq + '</b>건 · 이번 달(12월)은 강조색.</p></section></div>';
    // 이번 달 정산
    var sh = function (v) { return Math.round(v / tot.sale * 1000) / 10; };
    html += '<section class="card rep-sec" aria-labelledby="h-settle"><h2 class="card-h" id="h-settle">이번 달 정산 <small class="muted">' + REP.month.length + '점</small> ' + exTag('예시 데이터') + '</h2>' +
      '<div class="settle-bar" role="img" aria-label="판매가 합계 ' + won(tot.sale) + ' 중 소장자 몫 ' + sh(tot.owner) + '%, 대행 수수료 ' + sh(tot.fee) + '%, 채널 비용 ' + sh(tot.ch) + '%">' +
      '<span class="sb sb--o" style="flex:' + tot.owner + '">소장자 몫 ' + sh(tot.owner) + '%</span><span class="sb sb--f" style="flex:' + tot.fee + '">대행 ' + sh(tot.fee) + '%</span><span class="sb sb--c" style="flex:' + tot.ch + '">채널 ' + sh(tot.ch) + '%</span></div>' +
      '<div class="table-scroll"><table class="tbl tbl--settle"><thead><tr><th scope="col">품번</th><th scope="col">물건</th><th scope="col">채널</th><th scope="col" class="num">판매가</th><th scope="col" class="num">채널 비용</th><th scope="col" class="num">대행 수수료</th><th scope="col" class="num">소장자 몫</th></tr></thead><tbody>' +
      REP.month.map(function (r) {
        return '<tr><td class="mono">' + esc(r.no) + '</td><td>' + esc(clip(r.it.title, 48)) + '</td><td>' + esc(r.ch.short) + '</td><td class="num mono">' + won(r.calc.sale) + '</td><td class="num mono">−' + won(r.calc.chCost) + '</td><td class="num mono">−' + won(r.calc.fee) + '</td><td class="num mono"><b>' + won(r.calc.owner) + '</b></td></tr>';
      }).join('') + '</tbody><tfoot><tr><th scope="row" colspan="3">합계 (예시)</th><td class="num mono">' + won(tot.sale) + '</td><td class="num mono">−' + won(tot.ch) + '</td><td class="num mono">−' + won(tot.fee) + '</td><td class="num mono"><b>' + won(tot.owner) + '</b></td></tr></tfoot></table></div>' +
      '<p class="small muted">정산일 · 정산서 형식은 정할 것. TJ 본인 소장품은 수수료 대신 운영비로 계산할 수 있습니다(정할 것).</p></section>';
    // 최저가 아래 제안
    html += '<section class="card rep-sec" aria-labelledby="h-offer"><h2 class="card-h" id="h-offer">답이 필요한 일 <small class="muted">최저가 아래 가격 제안</small> ' + exTag('예시 데이터') + '</h2><ul class="offers">' +
      DATA.offers.map(function (o, i) {
        return '<li class="offer" data-offer="' + i + '">' + ph(o.r.it, { w: 160, cls: 'ph--xs', mini: true }) + '<div><span class="mono muted">' + esc(o.r.no) + ' · ' + esc(o.r.ch.short) + '</span><b>' + esc(clip(o.r.it.title, 60)) + '</b>' +
          '<span class="small">제안 <b class="mono">' + won(o.offer) + '</b> · 최저가 <b class="mono">' + won(o.min) + '</b> · 답변 기한 24시간 (예시)</span></div>' +
          '<div class="offer-act no-print" role="group" aria-label="답하기"><button type="button" class="btn btn--sm btn--ghost" data-dec="offer:' + i + ':받아들이기">받아들이기</button><button type="button" class="btn btn--sm btn--ghost" data-dec="offer:' + i + ':거절">거절</button></div><span class="dec" id="dec-offer-' + i + '"></span></li>';
      }).join('') + '</ul></section>';
    // 안 팔린 물건
    html += '<section class="card rep-sec" aria-labelledby="h-unsold"><h2 class="card-h" id="h-unsold">안 팔린 물건 · 다음 제안 <small class="muted">등록 90일 넘고 문의 1건 이하 · ' + unsold.length + '점</small> ' + exTag('예시 데이터') + '</h2>' +
      '<div class="table-scroll"><table class="tbl tbl--unsold"><thead><tr><th scope="col">물건</th><th scope="col">지금 채널</th><th scope="col" class="num">등록 일수</th><th scope="col" class="num">문의</th><th scope="col">팀 제안</th><th scope="col" class="no-print">소장자 결정</th></tr></thead><tbody>' +
      unsold.map(function (u, i) {
        return '<tr><td><span class="mono muted small">' + esc(u.r.no) + '</span><br>' + esc(clip(u.r.it.title, 52)) + '</td><td>' + esc(u.r.ch.short) + '</td><td class="num mono">' + u.r.listedDays + '일</td><td class="num mono">' + u.r.inq + '</td>' +
          '<td><span class="sug sug--' + u.s.k + '">' + esc(u.s.t) + '</span><br><small class="muted">' + esc(u.s.d) + '</small></td>' +
          '<td class="no-print"><div class="dec-row"><button type="button" class="btn btn--sm btn--ghost" data-dec="un:' + i + ':승인">승인</button><button type="button" class="btn btn--sm btn--ghost" data-dec="un:' + i + ':그대로">그대로</button><button type="button" class="btn btn--sm btn--ghost" data-dec="un:' + i + ':돌려받기">돌려받기</button></div><span class="dec" id="dec-un-' + i + '"></span>' +
          '<a class="small" href="#simulator/' + encodeURIComponent(u.r.no) + '">시뮬레이터로 →</a></td></tr>';
      }).join('') + '</tbody></table></div></section>';
    html += '<p class="rep-foot small muted">이 리포트는 기획안 023 샘플의 예시입니다. 수수료 · 가격 · 성과 숫자는 실제가 아니며, 외부 채널은 예시로 특정 회사와의 제휴를 뜻하지 않습니다. 원가 · 구입가 · 구매처 · 실제 판매 내역은 쓰지 않습니다.</p>';
    $('#report').innerHTML = html;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dec]'); if (!b) return;
    var p = b.getAttribute('data-dec').split(':'), key = p[0] + '-' + p[1];
    DECISIONS[key] = p[2];
    var out = document.getElementById('dec-' + key);
    if (out) out.textContent = '결정: ' + p[2] + ' (시안 · 저장 안 함)';
    $$('[data-dec^="' + p[0] + ':' + p[1] + ':"]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  });
  $('#printBtn').addEventListener('click', function () { window.print(); });

  /* ═════════ 실무 보드 ═════════ */
  var BKEY = 'tj023-board-v1';
  var BOARD_ROWS = ROWS.slice(0, 40);
  var BINFO = {}; BOARD_ROWS.forEach(function (r) { BINFO[r.no] = r; });
  function defaultBoard() { return BOARD_ROWS.map(function (r) { return { no: r.no, stage: r.stage }; }); }
  var board = (function () {
    try {
      var s = JSON.parse(localStorage.getItem(BKEY) || 'null');
      if (s && Array.isArray(s.cards) && s.cards.every(function (c) { return BINFO[c.no] && STAGE_IX[c.stage] != null; }) && s.cards.length === BOARD_ROWS.length) return s.cards;
    } catch (e) { /* 저장소 없음 */ }
    return defaultBoard();
  })();
  function saveBoard() { try { localStorage.setItem(BKEY, JSON.stringify({ v: 1, cards: board })); } catch (e) { /* 무시 */ } }

  function cardHTML(c) {
    var r = BINFO[c.no], it = r.it, ix = STAGE_IX[c.stage], f = info(it);
    var prev = STAGES[ix - 1], next = STAGES[ix + 1];
    var sub = c.stage === 'inquiry' || c.stage === 'listed' ? '문의 ' + r.inq + '건' : c.stage === 'approve' ? r.days + '일째 대기' : c.stage === 'photo' ? '사진 ' + f.nimg + '장' : r.days + '일째';
    return '<li class="kcard' + (f.hold && ix <= 1 ? ' is-hold' : '') + '" data-no="' + esc(c.no) + '" tabindex="-1">' +
      '<span class="drag-handle" aria-hidden="true" title="끌어서 옮기기">⠿</span>' +
      ph(it, { w: 120, cls: 'ph--k', mini: true }) +
      '<div class="kc-body"><span class="kc-no mono">' + esc(it.no) + '</span><span class="kc-t">' + esc(clip(it.title, 46)) + '</span>' +
      '<span class="kc-meta">' + tierChip(it.tier) + '<span class="kc-ch">' + esc(r.ch.short) + '</span><span class="mono kc-sub">' + sub + '</span></span></div>' +
      '<div class="kc-move"><button type="button" class="mv" data-mv="-1"' + (prev ? ' aria-label="' + esc(clip(it.title, 30)) + ' — 이전 단계(' + prev.name + ')로"' : ' disabled aria-label="이전 단계 없음"') + '>◀</button>' +
      '<button type="button" class="mv" data-mv="1"' + (next ? ' aria-label="' + esc(clip(it.title, 30)) + ' — 다음 단계(' + next.name + ')로"' : ' disabled aria-label="다음 단계 없음"') + '>▶</button></div></li>';
  }
  function renderBoard() {
    $('#boardCount').textContent = board.length;
    $('#board').innerHTML = STAGES.map(function (s) {
      var cs = board.filter(function (c) { return c.stage === s.id; });
      return '<section class="kcol" data-stage="' + s.id + '" style="--c:' + s.color + '" aria-label="' + s.name + ' ' + cs.length + '장">' +
        '<header class="kcol-h"><span class="kdot"></span><h3>' + s.name + '</h3><b class="mono">' + cs.length + '</b></header>' +
        '<ol class="kcol-list">' + cs.map(cardHTML).join('') + '</ol>' + (cs.length ? '' : '<p class="kempty">여기로 끌어 놓기</p>') + '</section>';
    }).join('');
    renderToday();
  }
  function moveCard(no, stage, how) {
    var c = board.filter(function (x) { return x.no === no; })[0];
    if (!c || c.stage === stage || STAGE_IX[stage] == null) return false;
    board.splice(board.indexOf(c), 1);
    c.stage = stage; board.push(c);
    saveBoard(); renderBoard();
    var st = STAGES[STAGE_IX[stage]];
    $('#boardLive').textContent = clip(BINFO[no].it.title, 40) + ' → ' + st.name + ' 단계로 옮겼습니다';
    toast('<b>' + st.name + '</b> 단계로 옮김' + (how ? ' · ' + how : ''));
    return true;
  }
  function renderToday() {
    var pr = { approve: 0, inquiry: 1, sold: 2, photo: 3, in: 4, desc: 5, settled: 6, listed: 7 };
    var tasks = board.map(function (c) {
      var r = BINFO[c.no], f = info(r.it), s = STAGES[STAGE_IX[c.stage]], t = s.task, urgent = false;
      if (c.stage === 'approve') { t = '소장자에게 승인 다시 요청 (' + r.days + '일째)'; urgent = r.days >= 3; }
      if (c.stage === 'inquiry') { t = '문의 ' + r.inq + '건 답하기'; urgent = r.inq >= 4; }
      if (c.stage === 'photo' && f.hold) { t = '재촬영 — 사진 ' + f.nimg + '장뿐'; urgent = true; }
      if (c.stage === 'listed') { t = '채널 등록 확인 · 홍보 (문의 ' + r.inq + '건)'; }
      return { c: c, r: r, s: s, t: t, urgent: urgent, p: pr[c.stage] - (urgent ? 10 : 0) };
    }).filter(function (x) { return x.c.stage !== 'settled' || x.r.days < 6; })
      .sort(function (a, b) { return a.p - b.p || b.r.days - a.r.days; });
    $('#todayCount').textContent = tasks.length + '건';
    var show = tasks.slice(0, 9);
    $('#todayList').innerHTML = show.map(function (x) {
      var last = STAGE_IX[x.c.stage] === STAGES.length - 1;
      return '<li class="' + (x.urgent ? 'is-urgent' : '') + '" style="--c:' + x.s.color + '"><span class="td-stage">' + x.s.name + '</span>' +
        '<span class="td-t">' + esc(x.t) + '</span><span class="td-item"><span class="mono">' + esc(x.c.no) + '</span> ' + esc(clip(x.r.it.title, 34)) + '</span>' +
        (last ? '<span class="td-done muted small">끝나면 보관</span>' : '<button type="button" class="btn btn--sm btn--ghost td-btn" data-done="' + esc(x.c.no) + '">끝냄 → ' + STAGES[STAGE_IX[x.c.stage] + 1].name + '</button>') + '</li>';
    }).join('') + (tasks.length > show.length ? '<li class="td-more muted small">그 밖에 ' + (tasks.length - show.length) + '건은 보드에서</li>' : '');
  }
  function initBoard() {
    var el = $('#board');
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.mv'); if (!b || b.disabled) return;
      var card = b.closest('.kcard'), no = card.getAttribute('data-no'), dir = +b.getAttribute('data-mv');
      var c = board.filter(function (x) { return x.no === no; })[0];
      var to = STAGES[STAGE_IX[c.stage] + dir];
      if (to && moveCard(no, to.id, '단추')) {
        var nc = $('.kcard[data-no="' + cssEsc(no) + '"]');
        var nb = nc && nc.querySelector('.mv[data-mv="' + dir + '"]:not([disabled])') || nc && nc.querySelector('.mv:not([disabled])');
        if (nb) nb.focus();
      }
    });
    $('#todayList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-done]'); if (!b) return;
      var no = b.getAttribute('data-done'), c = board.filter(function (x) { return x.no === no; })[0];
      var to = STAGES[STAGE_IX[c.stage] + 1];
      if (to) { moveCard(no, to.id, '오늘 할 일'); var f = $('#todayList button'); if (f) f.focus(); }
    });
    $('#boardReset').addEventListener('click', function () {
      board = defaultBoard(); try { localStorage.removeItem(BKEY); } catch (e) { /* 무시 */ }
      renderBoard(); toast('보드를 처음 상태로 돌렸습니다');
    });
    // 끌어 옮기기 — 마우스는 카드 어디서나, 터치 · 펜은 ⠿ 손잡이에서
    var drag = null;
    el.addEventListener('pointerdown', function (e) {
      var card = e.target.closest('.kcard'); if (!card || e.target.closest('button')) return;
      if (e.pointerType !== 'mouse' && !e.target.closest('.drag-handle')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { card: card, no: card.getAttribute('data-no'), x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
      if (e.pointerType !== 'mouse') e.preventDefault();
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.on) {
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 6) return;
        drag.on = true;
        var r = drag.card.getBoundingClientRect();
        drag.dx = drag.x - r.left; drag.dy = drag.y - r.top;
        drag.ghost = drag.card.cloneNode(true);
        drag.ghost.className += ' kghost'; drag.ghost.style.width = r.width + 'px';
        document.body.appendChild(drag.ghost);
        drag.card.classList.add('is-dragging');
        document.body.classList.add('is-drag');
      }
      e.preventDefault();
      drag.ghost.style.transform = 'translate(' + (e.clientX - drag.dx) + 'px,' + (e.clientY - drag.dy) + 'px) rotate(1.5deg)';
      var col = colAt(e.clientX, e.clientY);
      $$('.kcol.is-over').forEach(function (k) { if (k !== col) k.classList.remove('is-over'); });
      if (col) col.classList.add('is-over');
      drag.col = col;
      autoScroll(e.clientX, e.clientY);
    }, { passive: false });
    function end(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      stopScroll();
      if (!d.on) return;
      if (d.ghost) d.ghost.remove();
      document.body.classList.remove('is-drag');
      $$('.kcol.is-over').forEach(function (k) { k.classList.remove('is-over'); });
      d.card.classList.remove('is-dragging');
      if (d.col && e && e.type === 'pointerup') moveCard(d.no, d.col.getAttribute('data-stage'), '끌어 옮김');
    }
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    function colAt(x, y) { var t = document.elementFromPoint(x, y); return t && t.closest ? t.closest('.kcol') : null; }
    var scrollT = null, sv = { x: 0, y: 0 };
    function autoScroll(x, y) {
      var sc = $('.board-scroll'), r = sc.getBoundingClientRect(), E = 48;
      sv.x = x < r.left + E ? -12 : x > r.right - E ? 12 : 0;
      sv.y = y < E ? -14 : y > window.innerHeight - E ? 14 : 0;
      if ((sv.x || sv.y) && !scrollT) scrollT = setInterval(function () { if (sv.x) sc.scrollLeft += sv.x; if (sv.y) window.scrollBy(0, sv.y); }, 16);
      if (!sv.x && !sv.y) stopScroll();
    }
    function stopScroll() { if (scrollT) { clearInterval(scrollT); scrollT = null; } }
    renderBoard();
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"'); }

  /* ═════════ 맡기기 신청 ═════════ */
  function initConsign() {
    var form = $('#consignForm'), ta = form.elements.list, urls = [];
    function parseList() {
      var lines = ta.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      var kinds = { '지도': /지도|map|carte|karte/i, '책': /책|book|권|여행기|voyage/i, '판화 · 인쇄물': /판화|print|엽서|잡지|포스터|사진/i };
      var by = {}; lines.forEach(function (l) { var k = '기타'; for (var n in kinds) { if (kinds[n].test(l)) { k = n; break; } } by[k] = (by[k] || 0) + 1; });
      return { lines: lines, by: by };
    }
    ta.addEventListener('input', function () {
      var p = parseList();
      $('#listPreview').innerHTML = p.lines.length ? '<p><b class="mono">' + p.lines.length + '</b>점 읽음 · ' + Object.keys(p.by).map(function (k) { return k + ' ' + p.by[k]; }).join(' · ') + ' <span class="muted small">(글자로 대충 나눈 것)</span></p>' +
        '<ol>' + p.lines.slice(0, 6).map(function (l) { return '<li>' + esc(clip(l, 80)) + '</li>'; }).join('') + (p.lines.length > 6 ? '<li class="muted">… 그 밖에 ' + (p.lines.length - 6) + '줄</li>' : '') + '</ol>' : '';
    });
    $('#photoInput').addEventListener('change', function () {
      urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = [];
      var files = Array.prototype.slice.call(this.files || []).filter(function (f) { return /^image\//.test(f.type); });
      $('#photoPreviews').innerHTML = files.slice(0, 12).map(function (f) {
        var u = URL.createObjectURL(f); urls.push(u);
        return '<figure><img src="' + u + '" alt=""><figcaption>' + esc(clip(f.name, 22)) + '</figcaption></figure>';
      }).join('') + (files.length > 12 ? '<p class="muted small">그 밖에 ' + (files.length - 12) + '장</p>' : '');
    });
    $$('input[name="mode"]', form).forEach(function (r) { r.addEventListener('change', function () { $('#partialBox').hidden = form.elements.mode.value !== 'partial'; }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = [];
      if (!form.elements.name.value.trim()) err.push('이름');
      if (!form.elements.contact.value.trim()) err.push('연락 방법');
      if (!form.elements.agree.checked) err.push('확인 체크');
      var mode = form.elements.mode.value, parts = $$('input[name="part"]:checked', form).map(function (x) { return x.value; });
      if (mode === 'partial' && !parts.length) err.push('일부 대행할 일');
      var fe = $('#formErr');
      if (err.length) { fe.hidden = false; fe.textContent = '빠진 것: ' + err.join(', '); return; }
      fe.hidden = true;
      var p = parseList(), nPhotos = $$('#photoPreviews img').length;
      var s = $('#consignSummary');
      s.hidden = false; $('#consignNote').hidden = true;
      s.innerHTML = '<p class="notice">시안이라 전송되지 않아요</p><h2 class="sub-h">신청 내용 확인</h2>' +
        '<dl class="sum"><dt>소장자</dt><dd>' + esc(form.elements.ownerType.value) + ' · 이름 · 연락처 입력됨 <small class="muted">(저장 안 함)</small></dd>' +
        '<dt>물건 목록</dt><dd><b class="mono">' + p.lines.length + '</b>점' + (p.lines.length ? ' (' + Object.keys(p.by).map(function (k) { return k + ' ' + p.by[k]; }).join(' · ') + ')' : ' — 상담 때 받기') + '</dd>' +
        '<dt>사진</dt><dd><b class="mono">' + nPhotos + '</b>장 미리 봄 <small class="muted">(올라가지 않음)</small></dd>' +
        '<dt>방식</dt><dd>' + (mode === 'full' ? '전부 대행' : '일부 — ' + parts.map(esc).join(', ')) + '</dd>' +
        '<dt>받는 방법</dt><dd>' + esc(form.elements.pickup.value) + '</dd><dt>최저가</dt><dd>' + esc(form.elements.minPolicy.value) + '</dd></dl>' +
        '<p class="small">실제 서비스라면 팀이 목록을 보고 맞는 채널을 먼저 확인한 뒤 연락드립니다. 수수료 · 기간 · 최저가는 상담 뒤 계약서로 정합니다.</p>' +
        '<button type="button" class="btn btn--ghost btn--sm" id="consignAgain">다시 고치기</button>';
      $('#consignAgain').addEventListener('click', function () { s.hidden = true; $('#consignNote').hidden = false; form.elements.name.focus(); });
      s.setAttribute('tabindex', '-1'); s.focus();
      if (window.matchMedia('(max-width: 900px)').matches) s.scrollIntoView({ block: 'start' });
    });
  }

  /* ═════════ 요금 · 계약 · FAQ ═════════ */
  function initFees() {
    $('#feeTable tbody').innerHTML = ['A', 'B', 'C', 'D'].map(function (t) {
      var T = TIERS[t];
      return '<tr><th scope="row">' + tierChip(t) + ' <span class="small muted">' + T.usd + '</span></th><td class="mono">' + won(T.lo) + (T.open ? ' 이상' : ' – ' + won(T.hi)) + '</td><td class="num mono">' + Math.round(T.fee * 100) + '%</td></tr>';
    }).join('') + '<tr><th scope="row">내부 대행</th><td class="small">TJ 본인 소장품 (정할 것)</td><td class="num mono">운영비 ' + INTERNAL_FEE * 100 + '%</td></tr>';
    $('#chCostTable tbody').innerHTML = CHANNELS.map(function (c) { return '<tr><th scope="row">' + esc(c.short) + '</th><td>' + esc(c.cost) + '</td></tr>'; }).join('');
    var sel = $('#calcChannel');
    sel.innerHTML = CHANNELS.map(function (c) { return '<option value="' + c.id + '">' + esc(c.short) + '</option>'; }).join('');
    sel.value = 'c010';
    function upd() {
      var p = Math.max(0, +$('#calcPrice').value || 0), c = CH[sel.value], internal = $('#calcInternal').checked;
      // 계산기는 입력한 판매가를 그대로 쓴다 (채널 계수 없음)
      var k = { sale: Math.round(p) }, t = tierOfPrice(k.sale);
      k.chCost = Math.round(k.sale * c.pct + c.fixed);
      k.rate = internal ? INTERNAL_FEE : TIERS[t].fee;
      k.fee = Math.round(k.sale * k.rate);
      k.owner = k.sale - k.chCost - k.fee;
      var pos = Math.max(0, k.owner);
      $('#calcOut').innerHTML = '<dl class="calc-dl"><dt>판매가</dt><dd class="mono">' + won(k.sale) + ' <small>가격대 ' + t + '</small></dd>' +
        '<dt>채널 비용 <small>' + esc(c.cost) + '</small></dt><dd class="mono">−' + won(k.chCost) + '</dd>' +
        '<dt>' + (internal ? '내부 대행 운영비' : '대행 수수료') + ' <small>' + Math.round(k.rate * 100) + '%</small></dt><dd class="mono">−' + won(k.fee) + '</dd>' +
        '<dt class="tot">소장자 몫</dt><dd class="mono tot">' + won(k.owner) + '</dd></dl>' +
        (k.sale > 0 ? '<div class="settle-bar settle-bar--sm" aria-hidden="true"><span class="sb sb--o" style="flex:' + pos + '"></span><span class="sb sb--f" style="flex:' + k.fee + '"></span><span class="sb sb--c" style="flex:' + k.chCost + '"></span></div>' : '') +
        (k.owner < 0 ? '<p class="flag">비용이 판매가보다 큽니다 — 이 채널은 맞지 않아요</p>' : '') +
        '<p class="small muted">모두 예시. 실제 요율은 정할 것.</p>';
    }
    ['#calcPrice', '#calcChannel', '#calcInternal'].forEach(function (s) { $(s).addEventListener('input', upd); $(s).addEventListener('change', upd); });
    upd();

    var contract = [
      ['대행 기간', '6개월, 서로 동의하면 연장', '정할 것'],
      ['채널 승인', '팀이 1~3개 채널을 제안하고, 소장자가 승인해야 등록', '규칙'],
      ['최저가', '물건마다 소장자가 정함. 최저가 아래 제안은 반드시 소장자에게 물음', '규칙'],
      ['답변 시간', '최저가 아래 제안이 오면 24시간 안에 답', '정할 것'],
      ['정산', '판매 확정 뒤 매달 한 번, 정산서와 함께', '정할 것'],
      ['안 팔리면', '90일 뒤 채널 바꾸기 · 가격 조정 제안, 150일 뒤 돌려주기 제안', '정할 것'],
      ['철회', '등록 전에는 언제든, 등록 뒤에는 반송 실비만', '예시'],
      ['파손 · 분실', '보관 · 운송 중 사고는 보험으로 — 범위는 확인 필요', '확인 필요']
    ];
    $('#contractList').innerHTML = contract.map(function (c) { return '<div class="ct"><span class="tag ' + (c[2] === '규칙' ? 'tag--own' : 'tag--ex') + '">' + c[2] + '</span><h3>' + c[0] + '</h3><p>' + c[1] + '</p></div>'; }).join('');
    var legal = [
      ['위탁매매 vs 중개', '대행 팀 이름으로 파는지, 소장자 이름으로 파는지 — 세금 · 책임이 달라진다 (018 과 같은 쟁점)'],
      ['신고 · 세금', '통신판매업 · 통신판매중개업 신고, 부가세 · 소득 신고, 소장자에게 주는 정산서 형식'],
      ['외부 채널 약관', '외부 플랫폼 · 경매사 이용 약관이 대리 판매를 허용하는지'],
      ['해외 판매', '문화유산 국외 반출, 통관, 해외 결제'],
      ['출처 · 사고', '도난 · 출처 확인 절차, 파손 · 분실 책임과 보험'],
      ['개인정보 · 계약서', '소장자 개인정보, 계약서 (대행 기간 · 최저가 · 철회 조건)']
    ];
    $('#legalList').innerHTML = legal.map(function (l) { return '<li><b>' + l[0] + '</b> — ' + l[1] + '</li>'; }).join('');
    var faq = [
      ['몇 점부터 맡길 수 있나요?', '한 점도 됩니다. 다만 가격대 A(작은 판화 · 엽서)는 여러 점을 묶어 맡기시는 편이 소장자 몫이 남습니다. 기준은 정할 것.'],
      ['어느 채널에서 팔지 제가 고르나요?', '팀이 물건마다 1~3개 채널을 제안하고, 소장자가 승인해야 등록합니다. 원하지 않는 채널은 빼실 수 있습니다.'],
      ['최저가보다 낮은 제안이 오면요?', '팀이 마음대로 받지 않습니다. 소장자에게 먼저 묻고, 정한 시간(예: 24시간) 안에 답을 받습니다.'],
      ['수수료는 얼마인가요?', '아직 정하지 않았습니다. 화면의 비율은 모두 예시이며, 가격대가 높을수록 낮은 비율로 할 계획입니다.'],
      ['안 팔리면 어떻게 되나요?', '기간이 지나면 채널 바꾸기 · 가격 조정 · 돌려주기 중 하나를 제안하고, 소장자가 정합니다.'],
      ['해외로도 파나요?', '한국 관련 고지도 · 여행기는 해외 숍(020) 같은 채널을 씁니다. 문화유산 국외 반출 · 통관은 먼저 확인합니다.'],
      ['외부 경매사 · 오픈마켓과 제휴했나요?', '아니요. 화면의 외부 채널은 종류를 보여 주는 예시입니다. 실제로 쓸 곳은 약관을 확인한 뒤 정합니다.'],
      ['리포트는 어떻게 받나요?', '매달 한 장으로 드립니다. 화면에서 보거나 인쇄 · PDF로 저장할 수 있습니다.']
    ];
    $('#faqList').innerHTML = faq.map(function (q) { return '<details><summary>' + q[0] + '</summary><p>' + q[1] + '</p></details>'; }).join('');
  }

  /* ═════════ 공통: 토스트 · 메뉴 · 라우팅 ═════════ */
  var toastT;
  function toast(h) { var t = $('#toast'); t.innerHTML = h; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2200); }

  var navBtn = $('.nav-toggle'), nav = $('#mainNav');
  navBtn.addEventListener('click', function () { var o = navBtn.getAttribute('aria-expanded') !== 'true'; navBtn.setAttribute('aria-expanded', String(o)); nav.classList.toggle('is-open', o); });

  var current = null, rendered = {};
  function route() {
    var h = decodeURIComponent(location.hash.replace(/^#/, ''));
    var parts = h.split('/'), view = parts[0] || 'home';
    if (!$('[data-view="' + view + '"]')) view = 'home';
    var changed = view !== current;
    $$('.view').forEach(function (v) { v.hidden = v.getAttribute('data-view') !== view; });
    $$('[data-nav]').forEach(function (a) { if (a.getAttribute('data-nav') === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    navBtn.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open');
    if (!rendered[view]) {
      rendered[view] = 1;
      if (view === 'report') renderReport();
    }
    if (view === 'simulator') pickSim(parts[1] || (SIM.it ? SIM.it.no : ''));
    document.title = (view === 'home' ? '' : $('[data-view="' + view + '"] h1').textContent + ' · ') + 'TJKIM 판매 대행 — 기획안 023 샘플';
    if (changed) {
      current = view;
      window.scrollTo(0, 0);
      if (location.hash) { var hd = $('[data-view="' + view + '"] h1'); if (hd) hd.focus({ preventScroll: true }); }
    }
  }

  renderHome();
  renderChannels();
  renderSimPicker();
  initBoard();
  initConsign();
  initFees();
  window.addEventListener('hashchange', route);
  route();

  window.TJ023 = { rows: ROWS, rep: REP, recommend: recommend, calc: calc, board: function () { return board; } }; // 점검용
})();
