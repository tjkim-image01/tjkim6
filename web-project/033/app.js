/* 기획안 033 · 촬영 소품 대여소 (TJKIM PROP RENTAL) — 샘플
   - 데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS) · 사진: ../assets/photo.js (TJPhoto)
   - 라우팅: #home · #list?… · #item/품번 · #set/ID · #sets · #guide (+ 대여 바구니 서랍)
   - 대여료 · 보증금 · 예약 상태는 모두 "예시" (기획서 4장 표). 구입가 · 원가는 쓰지 않는다. */
(function () {
  'use strict';

  var TP = window.TJPhoto;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function man(n) { return n % 10000 === 0 ? (n / 10000) + '만 원' : won(n); }
  var EX = '<span class="ex">예시</span>';
  var TBD = '<span class="tbd-tag">정할 것</span>';
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ================= 1. 데이터 준비 ================= */
  // 공용 데이터에 같은 품번이 몇 개 겹쳐 있어 첫 번째만 쓴다
  var seenNo = {};
  var ITEMS = (window.TJ_PHOTO_ITEMS || []).filter(function (it) { if (seenNo[it.no]) return false; seenNo[it.no] = 1; return true; });
  var BY = {}; ITEMS.forEach(function (it) { BY[it.no] = it; });

  var KIND = {
    MAP: { k: 'map', ko: '지도 · 액자' },
    PRINT: { k: 'print', ko: '판화 · 포스터' },
    BOOK: { k: 'book', ko: '책 · 고서' },
    OBJECT: { k: 'obj', ko: '지구본 · 오브제' }
  };
  var KIND_OPTS = [['map', '지도 · 액자', 'MAP'], ['print', '판화 · 포스터', 'PRINT'], ['book', '책 · 고서', 'BOOK'], ['obj', '지구본 · 오브제', 'OBJECT']];
  var ERA_OPTS = [
    ['e1', '~1800', function (y) { return y <= 1800; }],
    ['e2', '1801–1875', function (y) { return y >= 1801 && y <= 1875; }],
    ['e3', '개항기 1876–1896', function (y) { return y >= 1876 && y <= 1896; }],
    ['e4', '대한제국 1897–1910', function (y) { return y >= 1897 && y <= 1910; }],
    ['e5', '1910–1945', function (y) { return y >= 1911 && y <= 1945; }],
    ['e6', '1945 이후', function (y) { return y >= 1946; }],
    ['e0', '연도 미상', null]
  ];
  function eraOf(it) {
    var y = it.yearNum;
    if (y == null) return 'e0';
    for (var i = 0; i < ERA_OPTS.length - 1; i++) if (ERA_OPTS[i][2](y)) return ERA_OPTS[i][0];
    return 'e0';
  }

  /* --- 크기 읽기: "41 x 53cm", "212 x 103.5 cm", "20 3/4\" by 15\"", "H2.9cm; L7.3cm" …
     cm · mm 가 있으면 그 숫자, 없으면 인치(″)를 cm 로, 단위가 아예 없으면 cm 로 보고 "확인 필요" 표시 */
  function nums(seg, inch) {
    var out = [], m;
    var re = inch ? /(\d+(?:\.\d+)?)(?:[\s-]+(\d+)\/(\d+))?|(\d+)\/(\d+)/g : /\d+(?:\.\d+)?/g;
    while ((m = re.exec(seg))) {
      if (inch) out.push(m[4] ? +m[4] / +m[5] : +m[1] + (m[2] ? +m[2] / +m[3] : 0));
      else out.push(+m[0]);
    }
    return out.filter(function (x) { return x > 0; });
  }
  function parseSize(raw) {
    var s = String(raw || '').replace(/(\d),(\d)/g, '$1.$2').replace(/½/g, ' 1/2').replace(/¾/g, ' 3/4').replace(/¼/g, ' 1/4');
    if (!s.trim() || /vary|varies|varis/i.test(s)) return null;
    if (/cm|㎝|mm/i.test(s)) {
      var segs = s.split(/[();]|,\s/);
      for (var k = 0; k < segs.length; k++) {
        var m = segs[k].match(/((?:\d+(?:\.\d+)?\s*(?:[x×X*]\s*)?)+)\s*(cm|㎝|mm)/i);
        if (m) {
          var n = nums(m[1]);
          if (/mm/i.test(m[2])) n = n.map(function (x) { return x / 10; });
          if (n.length) return { d: n.slice(0, 3) };
        }
      }
    }
    if (/"|”|inch|\bin\b/i.test(s)) {
      var cut = s.search(/\bframed|w\/\s?frame|\bframe:|\(|;|,|O\.D/i);
      var n2 = nums(cut > 0 ? s.slice(0, cut) : s, true);
      if (!n2.length) n2 = nums(s, true);
      if (n2.length) return { d: n2.slice(0, 3).map(function (x) { return Math.round(x * 25.4) / 10; }), inch: true };
    }
    var u = s.match(/^\s*(?:approx\.?\s*)?(\d+(?:\.\d+)?)\s*[x×X]\s*(\d+(?:\.\d+)?)(?:\s*[x×X]\s*(\d+(?:\.\d+)?))?/i);
    if (u) return { d: [+u[1], +u[2]].concat(u[3] ? [+u[3]] : []), guess: true };
    return null;
  }
  // 크기 등급: S = 긴 변 42cm · 짧은 변 30cm 이하 (A3 이하), M = 긴 변 84cm 이하 (A1 이하), L = 그보다 큼
  function sizeClass(p) {
    if (!p) return 'M';
    var d = p.d.slice().sort(function (a, b) { return b - a; });
    var L = d[0], S = d[1] != null ? d[1] : d[0];
    if (L <= 42 && S <= 30) return 'S';
    if (L <= 84) return 'M';
    return 'L';
  }

  /* --- 대여료 (기획서 4장, 모두 예시) --- */
  var REP_DAY = { S: 10000, M: 20000, L: 40000 };      // 복제 1일
  var ORIG_DAY = { A: 30000, B: 60000 };                // 원본 오브제 A · B 1일
  var REP_L_DEPOSIT = 100000;                           // 복제 L 보증금
  var FRAME_DAY = 5000;                                 // 액자 · 무반사 (복제 M · L), 하루 정액
  var SET_OFF = 0.15, CREDIT_OFF = 0.10, INSTALL_FEE = 150000;
  var MAX_DAYS = 30;
  // 날짜별 비율: 1일째 100%, 2~3일째 80%, 4~7일째 60%, 8~30일째 50% — 하루씩 쌓아서 계산
  function dayRate(d) { return d <= 1 ? 1 : d <= 3 ? 0.8 : d <= 7 ? 0.6 : 0.5; }
  function factor(n) { var f = 0; for (var d = 1; d <= n; d++) f += dayRate(d); return Math.round(f * 10) / 10; }

  // 민감한 소재 (기획서 9장): 제목·설명에 아래 낱말이 있으면 "맥락 설명 필요". 단순 낱말 규칙 — 사람이 다시 확인할 것
  // "선전" 은 "조선전도(朝鮮全圖)" 에 걸리므로 앞 글자가 "조" 이면 뺀다
  var SENS_RE = /전쟁|戰|(?<!조)선전|軍|천황|天皇|帝國|propaganda|\bwar\b/i;

  ITEMS.forEach(function (it) {
    it._kind = KIND[it.cat] || KIND.OBJECT;
    it._era = eraOf(it);
    it._sz = parseSize(it.size);
    it._cls = sizeClass(it._sz);
    it._szCheck = !it._sz || !!it._sz.guess;          // 크기를 못 읽었거나 단위가 없어서 짐작한 것
    if (it.cat === 'OBJECT') it._mode = (it.tier === 'A' || it.tier === 'B') ? 'orig' : 'consult';
    else it._mode = 'rep';                             // 지도 · 판화 · 책은 기본이 복제 (원본은 상담)
    it._rights = it.yearNum != null && it.yearNum >= 1900;
    it._sens = SENS_RE.test((it.title || '') + ' ' + (it.desc || ''));
    it._h = hash(it.no);
  });

  function canForm(it, form) { return form === 'rep' ? it._mode === 'rep' : it._mode === 'orig'; }
  function defForm(it) { return it._mode === 'orig' ? 'orig' : it._mode === 'rep' ? 'rep' : null; }
  function dayBase(it, form) {
    if (form === 'rep' && it._mode === 'rep') return REP_DAY[it._cls];
    if (form === 'orig' && it._mode === 'orig') return ORIG_DAY[it.tier];
    return null;
  }
  function frameOk(it, form) { return form === 'rep' && it._mode === 'rep' && (it._cls === 'M' || it._cls === 'L'); }
  function linePrice(it, form, frame, qty, n) {
    var b = dayBase(it, form); if (b == null) return null;
    var p = Math.round(b * factor(n));
    if (frame && frameOk(it, form)) p += FRAME_DAY * n;
    return p * (qty || 1);
  }
  function depositOf(it, form, qty) {
    if (form === 'rep' && it._mode === 'rep') return it._cls === 'L' ? REP_L_DEPOSIT * (qty || 1) : 0;
    if (form === 'orig' && it._mode === 'orig') return ORIG_DAY[it.tier] * 10;
    return 0;
  }

  /* ================= 2. 날짜 ================= */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function dnum(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  var TODAY = (function () { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); })();
  var T0 = dnum(TODAY);
  function addDays(d, k) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k); }
  function md(s) { var d = parseISO(s); return d ? (d.getMonth() + 1) + '.' + d.getDate() : ''; }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  var KEY_D = 'tj033.dates', KEY_B = 'tj033.bag';
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 화면은 동작 */ } }

  var dates = load(KEY_D, { start: '', end: '' });
  // 검사: 받는 날은 오늘 이후, 반납일 ≥ 받는 날, 최대 30일. 기간은 받는 날부터 반납일까지 (둘 다 셈)
  function period() {
    var s = parseISO(dates.start), e = parseISO(dates.end);
    if (!s && !e) return { ok: false, empty: true };
    if (!s) return { ok: false, msg: '받는 날(촬영 시작일)을 넣어 주세요.' };
    if (dnum(s) < T0) return { ok: false, msg: '받는 날이 이미 지났어요. 오늘(' + md(iso(TODAY)) + ') 이후로 골라 주세요.' };
    if (!e) return { ok: false, msg: '반납일을 넣어 주세요.' };
    if (dnum(e) < dnum(s)) return { ok: false, msg: '반납일이 받는 날보다 앞이에요.' };
    var n = dnum(e) - dnum(s) + 1;
    if (n > MAX_DAYS) return { ok: false, msg: '한 번에 최대 30일까지 빌릴 수 있어요 (지금 ' + n + '일). 더 길면 004 장기 대여로 문의해 주세요.' };
    return { ok: true, s: dnum(s) - T0, e: dnum(e) - T0, n: n };
  }

  /* 가짜 예약 (시안용): 품번 해시로 정해서 늘 같게. 오늘부터 60일 안에 2~5일짜리 예약 1~3개 */
  function booked(it) {
    if (it._bk) return it._bk;
    var r = rng(it._h), set = {}, k = 1 + Math.floor(r() * 3);
    for (var i = 0; i < k; i++) {
      var st = Math.floor(r() * 58), len = 2 + Math.floor(r() * 4);
      for (var j = 0; j < len; j++) if (st + j < 60) set[st + j] = 1;
    }
    it._bk = set; return set;
  }
  function freeIn(it, p) { var b = booked(it); for (var o = p.s; o <= p.e; o++) if (b[o]) return false; return true; }

  /* ================= 3. 바구니 상태 ================= */
  var bag = load(KEY_B, { lines: [], credit: false, ship: 'pickup' });
  bag.lines = (bag.lines || []).filter(function (l) { return BY[l.no] && canForm(BY[l.no], l.form); });
  function saveBag() { save(KEY_B, bag); renderBagCount(); }
  function lineOf(no) { for (var i = 0; i < bag.lines.length; i++) if (bag.lines[i].no === no) return bag.lines[i]; return null; }
  function addLine(it, form, frame, qty, setId) {
    form = form || defForm(it);
    if (!form || !canForm(it, form)) return false;
    var l = lineOf(it.no);
    if (l) { l.form = form; l.frame = !!frame && frameOk(it, form); l.qty = form === 'orig' ? 1 : (qty || l.qty || 1); if (setId) l.set = setId; }
    else bag.lines.push({ no: it.no, form: form, frame: !!frame && frameOk(it, form), qty: form === 'orig' ? 1 : (qty || 1), set: setId || null });
    saveBag(); return true;
  }

  // 합계 계산 (모두 예시). 세트로 담은 품목이 같은 세트에서 3점 이상 남아 있으면 그 품목 합계에서 15% 할인.
  // 크레딧 표기는 (소계 − 세트 할인)에서 10% 할인. 설치 · 회수 15만 원은 할인 대상이 아님. 보증금은 별도.
  function totals(n) {
    var lines = bag.lines.map(function (l) {
      var it = BY[l.no], p = period();
      var avail = p.ok ? freeIn(it, p) : true;
      return { l: l, it: it, avail: avail, price: linePrice(it, l.form, l.frame, l.qty, n), dep: depositOf(it, l.form, l.qty) };
    });
    var live = lines.filter(function (x) { return x.avail; });
    var sub = 0, dep = 0, setCnt = {}, setSum = {};
    live.forEach(function (x) { sub += x.price; dep += x.dep; if (x.l.set) { setCnt[x.l.set] = (setCnt[x.l.set] || 0) + 1; setSum[x.l.set] = (setSum[x.l.set] || 0) + x.price; } });
    var setDisc = 0, setNotes = [];
    Object.keys(setCnt).forEach(function (s) {
      if (setCnt[s] >= 3) { var d = Math.round(setSum[s] * SET_OFF); setDisc += d; setNotes.push({ id: s, n: setCnt[s], sum: setSum[s], disc: d }); }
    });
    var credit = bag.credit ? Math.round((sub - setDisc) * CREDIT_OFF) : 0;
    var ship = bag.ship === 'install' ? INSTALL_FEE : 0;
    return { lines: lines, sub: sub, setDisc: setDisc, setNotes: setNotes, credit: credit, ship: ship, total: sub - setDisc - credit + ship, dep: dep, blocked: lines.length - live.length };
  }

  /* ================= 4. 세트 (데이터 낱말로 묶음, 한 품목은 한 세트에만) ================= */
  var SETS = [
    { id: 'explorer', name: '탐험가의 책상', en: "EXPLORER'S DESK", lead: '세계지도 · 반구도 몇 장과 항해기 책, 아틀라스 표제지. 책상 위에 펼쳐 놓는 장면용.',
      rule: '지도: 제목에 world · mappemonde · hemisphere · orbis · planiglob · discover · cook (1860년 이전) / 책: voyage · travels · voyageur (1860년 이전) / 판화: 아틀라스 표제지(Title Page, 1800년 이전)',
      parts: [{ cat: 'MAP', re: /world|mappe ?monde|hemisph|orbis terr|planiglob|discover|cook/i, y: [1500, 1860], n: 4 },
              { cat: 'BOOK', re: /voyage|travels|voyageur/i, y: [1600, 1860], n: 3, uniq: true },
              { cat: 'PRINT', re: /^title page/i, y: [1500, 1800], n: 1 }] },
    { id: 'missionary', name: '선교사의 서재', en: "MISSIONARY'S STUDY", lead: '선교 지도와 성지 지도, 선교 관련 책과 인쇄물. 서재 벽과 책장 장면용.',
      rule: '지도: mission · bible lands (1850~1950) / 책: mission · église · catholi · jesuit · lost tribes / 인쇄물: mission · martyr · bienheureux · 천주',
      parts: [{ cat: 'MAP', re: /mission/i, y: [1850, 1950], n: 3, uniq: true },
              { cat: 'MAP', re: /bible lands/i, y: [1850, 1950], n: 1 },
              { cat: 'BOOK', re: /mission|[ée]glise|catholi|jesuit|lost tribes/i, y: [1600, 1950], n: 2 },
              { cat: 'PRINT', re: /mission|martyr|bienheureux|천주/i, y: [1600, 1950], n: 2 }] },
    { id: 'port', name: '개항장 무역상', en: 'TREATY PORT TRADER', lead: '해도 · 항구 지도, 조약 · 무역 관련 인쇄물, 수로지 책과 옛 동전. 무역상 사무실 책상용.',
      rule: '지도: harbour · chart · 해도 · commercial (1860~1912, 전쟁 낱말 제외) / 인쇄물: treaty · 조약 · settlement · currency · 화폐 / 책: pilot · trade / 오브제: coin (1860~1912, 원본 A · B)',
      parts: [{ cat: 'MAP', re: /harbou?r|chart|해도|commercial/i, ex: /war|operation|전쟁|戰/i, y: [1860, 1912], n: 4 },
              { cat: 'PRINT', re: /treaty|tratie|조약|settlement|currency|화폐/i, y: [1860, 1912], n: 2, uniq: true },
              { cat: 'BOOK', re: /pilot|trade|commerce/i, y: [1850, 1912], n: 1 },
              { cat: 'OBJECT', re: /coin/i, y: [1860, 1912], n: 1 }] },
    { id: 'news', name: '근대 신문 가판대', en: 'NEWSSTAND 1890s', lead: '19세기 말~20세기 초 화보 신문 표지와 지면. 같은 호는 한 번만.',
      rule: '판화·인쇄물: petit journal · l\'illustration · illustrée · leslie · harper · graphic · independent · petit parisien · national geographic magazine (1850~1945). 같은 신문 같은 해는 한 점만',
      parts: [{ cat: 'PRINT', re: /petit journal|l'illustration|illustr[ée]e journal|leslie|harper|\bgraphic\b|independent|petit parisien|national geographic magazine/i, ex: /ukioe/i, y: [1850, 1945], n: 8, uniq: 'paper' }] },
    { id: 'school', name: '옛 교실 벽', en: 'OLD CLASSROOM WALL', lead: '기후 · 바람 · 강수 같은 괘도풍 세계지도, 학교 지도책, 교과서와 자모표.',
      rule: '지도: isotherm · rain map · currents of air · geographical games · school atlas (1800~1900) / 책: 교과서 · 독본 · textbook / 인쇄물: alphabet · school · 학교',
      parts: [{ cat: 'MAP', re: /isotherm|rain map|currents of air|geographical games|school atlas/i, y: [1800, 1900], n: 4, uniq: true },
              { cat: 'BOOK', re: /교과서|독본|textbook/i, y: [1850, 1965], n: 2 },
              { cat: 'PRINT', re: /alphabet/i, y: [1850, 1970], n: 1, uniq: true },
              { cat: 'PRINT', re: /school|학교/i, y: [1850, 1970], n: 1 }] },
    { id: 'postcard', name: '여행 가방 속 엽서', en: 'POSTCARDS IN A SUITCASE', lead: '그림엽서 묶음과 여행 안내 지도 · 안내서, 항공권. 가방을 여는 장면용.',
      rule: '인쇄물: postcard · 엽서 (1900~1960, 같은 묶음 한 번) / 지도: 여행안내 · tourist · guide / 책: guide / 인쇄물: ticket · airline',
      parts: [{ cat: 'PRINT', re: /postcard|posrcard|엽서/i, y: [1900, 1960], n: 5, uniq: true },
              { cat: 'MAP', re: /여행안내|tourist|guide/i, y: [1900, 1970], n: 1 },
              { cat: 'BOOK', re: /guide/i, y: [1900, 1970], n: 1 },
              { cat: 'PRINT', re: /ticket|airline/i, y: [1900, 1970], n: 1 }] }
  ];
  (function buildSets() {
    var used = {};
    SETS.forEach(function (s) {
      s.items = [];
      s.parts.forEach(function (p) {
        var keys = {}, k = 0;
        ITEMS.forEach(function (it) {
          if (k >= p.n || s.items.length >= 8 || used[it.no] || it._mode === 'consult') return;
          if (it.cat !== p.cat || !p.re.test(it.title) || (p.ex && p.ex.test(it.title))) return;
          if (it.yearNum == null || it.yearNum < p.y[0] || it.yearNum > p.y[1]) return;
          if (p.uniq) {
            var t = it.title.toLowerCase().replace(/[^a-z0-9가-힣]/g, '');
            var key = p.uniq === 'paper' ? t.slice(0, 10) + it.yearNum : t.slice(0, 18);
            if (keys[key]) return; keys[key] = 1;
          }
          used[it.no] = s.id; s.items.push(it); k++;
        });
      });
    });
  })();
  var SET_BY = {}; SETS.forEach(function (s) { SET_BY[s.id] = s; });

  // 자주 빌리는 소품 (예시) — 세트에 없는 것 중 규칙으로 고름. 실제 대여 순위가 아님
  var POPULAR = (function () {
    var inSet = {}; SETS.forEach(function (s) { s.items.forEach(function (it) { inSet[it.no] = 1; }); });
    var picks = [
      function (it) { return it.cat === 'MAP' && /cor[ée]e|korea/i.test(it.title) && it.yearNum >= 1700 && it.yearNum <= 1880 && it._cls === 'M'; },
      function (it) { return it.cat === 'MAP' && /japan|japon|iapon/i.test(it.title) && it.yearNum < 1850 && !it._szCheck; },
      function (it) { return it.cat === 'PRINT' && /poster/i.test(it.title) && !it._sens; },
      function (it) { return it.cat === 'OBJECT' && it._mode === 'orig' && /먹통|yatate/i.test(it.title); },
      function (it) { return it.cat === 'MAP' && /chin[ae]/i.test(it.title) && it._cls === 'L' && !it._szCheck; },
      function (it) { return it.cat === 'BOOK' && it.yearNum >= 1850 && it.yearNum <= 1910 && it._cls === 'S' && !it._szCheck; },
      function (it) { return it.cat === 'OBJECT' && it._mode === 'orig' && /연적|dropper/i.test(it.title); },
      function (it) { return it.cat === 'PRINT' && /ukio|浮世/i.test(it.title) && !it._sens; }
    ];
    var out = [];
    picks.forEach(function (f) { for (var i = 0; i < ITEMS.length; i++) { var it = ITEMS[i]; if (!inSet[it.no] && out.indexOf(it) < 0 && f(it)) { out.push(it); return; } } });
    return out;
  })();

  /* ================= 5. 사진 ================= */
  var ICON = {
    map: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 11l12-4 12 4 12-4v30l-12 4-12-4-12 4z"/><path d="M18 7v30M30 11v30"/></svg>',
    print: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="9" y="6" width="30" height="36"/><path d="M14 32l7-9 5 6 4-4 5 7"/></svg>',
    book: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M8 9h13a3 3 0 0 1 3 3v28a3 3 0 0 0-3-3H8zM40 9H27a3 3 0 0 0-3 3v28a3 3 0 0 1 3-3h13z"/></svg>',
    obj: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="24" cy="21" r="12"/><path d="M12 21h24M24 9c-5 6-5 18 0 24M24 9c5 6 5 18 0 24M15 39h18M24 33v6"/></svg>'
  };
  function phBox(it, w, opt) {
    opt = opt || {};
    var id = it.img && it.img[opt.idx || 0];
    var img = TP && id ? TP.tag(id, { w: w, alt: opt.alt || '', cls: 'ph-img', eager: !!opt.eager }) : '';
    // 사진이 안 뜨면: 종류 아이콘 + 종류 이름 + 품번만 (제목은 카드 본문에 이미 있으므로 다시 쓰지 않음)
    return '<div class="ph' + (img ? '' : ' no-photo') + '">' + img +
      '<div class="ph-fb" aria-hidden="true">' + ICON[it._kind.k] + '<span>' + esc(it._kind.ko) + '</span><small class="mono">' + esc(it.no) + '</small></div></div>';
  }
  if (TP) TP.onMissing = function (img) {
    var box = img.closest('.ph'); if (box) box.classList.add('no-photo');
    var th = img.closest('.thumb'); if (th) th.hidden = true;
  };

  /* ================= 6. 작은 조각 ================= */
  function formBadge(it) {
    if (it._mode === 'rep') return '<span class="badge b-rep">복제</span>';
    if (it._mode === 'orig') return '<span class="badge b-orig">원본</span>';
    return '<span class="badge b-consult">원본 · 상담</span>';
  }
  function sizeTag(it) {
    return '<span class="sz sz-' + it._cls + (it._szCheck ? ' sz-q' : '') + '" title="' + (it._szCheck ? '크기 확인 필요 (M으로 계산)' : '크기 ' + it._cls) + '">' + it._cls + (it._szCheck ? '<i>?</i>' : '') + '</span>';
  }
  function availHtml(it, p) {
    if (it._mode === 'consult') return '<span class="av av-consult">상담 필요</span>';
    if (!p.ok) return '<span class="av av-none">날짜를 넣으면 예약 확인</span>';
    return freeIn(it, p) ? '<span class="av av-ok">가능</span>' : '<span class="av av-no">이 기간 예약됨</span>';
  }
  function priceHtml(it, p) {
    var f = defForm(it);
    if (!f) return '<span class="pr pr-consult">상담</span>';
    var n = p.ok ? p.n : 1;
    return '<span class="pr"><small>' + (p.ok ? n + '일' : '1일 기준') + '</small> <b class="num">' + won(linePrice(it, f, false, 1, n)) + '</b>' + EX + '</span>';
  }
  function yearTxt(it) { return it.year ? String(it.year) : '연도 미상'; }

  function card(it, p) {
    var f = defForm(it), inBag = !!lineOf(it.no);
    var btn = f
      ? '<button type="button" class="add' + (inBag ? ' in' : '') + '" data-add="' + esc(it.no) + '">' + (inBag ? '담김 ✓' : '담기') + '</button>'
      : '<a class="add add-consult" href="../017/index.html">017 상담</a>';
    return '<article class="card' + (p.ok && f && !freeIn(it, p) ? ' is-booked' : '') + '">' +
      '<a class="card-ph" href="#item/' + encodeURIComponent(it.no) + '" tabindex="-1" aria-hidden="true">' + phBox(it, 400) + '</a>' +
      sizeTag(it) +
      '<div class="card-body">' +
        '<div class="card-top">' + formBadge(it) + '<span class="mono no">' + esc(it.no) + '</span></div>' +
        '<h3 class="card-title"><a href="#item/' + encodeURIComponent(it.no) + '">' + esc(it.title) + '</a></h3>' +
        '<p class="card-meta"><span class="num">' + esc(yearTxt(it)) + '</span> · ' + esc(it._kind.ko) + '</p>' +
        '<div class="card-foot">' + availHtml(it, p) + priceHtml(it, p) + '</div>' +
        btn +
      '</div></article>';
  }
  function clap() { return '<div class="clap" aria-hidden="true"></div>'; }

  /* ================= 7. 날짜 바 ================= */
  var dS = $('#dStart'), dE = $('#dEnd'), dDays = $('#dDays'), dMsg = $('#dMsg');
  var MAXD = iso(addDays(TODAY, 365));
  dS.min = iso(TODAY); dS.max = MAXD; dE.min = iso(TODAY); dE.max = MAXD;
  function syncBar() {
    dS.value = dates.start || ''; dE.value = dates.end || '';
    if (dates.start) dE.min = dates.start; else dE.min = iso(TODAY);
    var p = period();
    dDays.textContent = p.ok ? p.n + '일 대여' : '1일 기준';
    dDays.classList.toggle('on', !!p.ok);
    dMsg.textContent = p.msg || '';
    dMsg.hidden = !p.msg;
    $('#datebar').classList.toggle('has-err', !!p.msg);
    $('#datebar').classList.toggle('has-dates', !!p.ok);
  }
  function setDates(s, e, silent) {
    dates = { start: s || '', end: e || '' };
    save(KEY_D, dates); syncBar();
    if (!silent) rerender();
  }
  dS.addEventListener('change', function () {
    var s = dS.value, e = dates.end;
    if (s && !e) e = s;                                  // 받는 날만 넣으면 반납일도 같은 날(1일)로
    setDates(s, e);
  });
  dE.addEventListener('change', function () { setDates(dates.start, dE.value); });
  $('#dClear').addEventListener('click', function () { setDates('', ''); });

  /* ================= 8. 화면들 ================= */
  var view = $('#view');
  function rerender() { route(true); renderBagIfOpen(); }

  // ---- 홈
  function setCard(s, p) {
    var sum = 0, cnt = 0, n = p.ok ? p.n : 1;
    s.items.forEach(function (it) { if (!p.ok || freeIn(it, p)) { sum += linePrice(it, defForm(it), false, 1, n); cnt++; } });
    return '<a class="set-card" href="#set/' + s.id + '">' +
      '<div class="set-ph">' + s.items.slice(0, 3).map(function (it) { return phBox(it, 300); }).join('') + '</div>' +
      '<div class="set-b"><span class="set-en">' + esc(s.en) + '</span><h3>' + esc(s.name) + '</h3><p>' + esc(s.lead) + '</p>' +
      '<p class="set-sum"><span class="num">' + s.items.length + '점</span> · ' + (p.ok ? n + '일 · 가능한 ' + cnt + '점' : '1일 기준') +
      ' <b class="num">' + won(Math.round(sum * (1 - SET_OFF))) + '</b>' + EX + '<small>세트 15% 할인 적용</small></p></div></a>';
  }
  function renderHome() {
    var p = period();
    return '' +
      '<section class="hero wrap">' +
        '<div class="hero-t">' +
          '<p class="eyebrow"><span class="tape">PROP RENTAL</span> 광고 · MV · 유튜브 · 화보 소품팀용 셀프 대여</p>' +
          '<h1>촬영 날짜부터<br>넣으세요.</h1>' +
          '<p class="lead">날짜를 넣으면 그 기간에 빌릴 수 있는 옛 지도 · 포스터 · 책 · 오브제와 대여료가 바로 보입니다. 담아서 예약 요청까지 한 번에. 촬영장에는 기본으로 <b>복제 소품</b>이 나갑니다.</p>' +
          '<div class="hero-cta"><button type="button" class="btn btn-ink" id="heroDate">' + (p.ok ? '날짜 바꾸기' : '날짜 넣기') + '</button><a class="btn btn-line" href="#list">소품 찾기</a></div>' +
        '</div>' +
        '<div class="hero-slate" aria-hidden="true">' +
          '<div class="slate-top"></div>' +
          '<dl class="slate-body">' +
            '<div><dt>PROD.</dt><dd>소품 대여</dd></div>' +
            '<div><dt>SCENE</dt><dd>' + (p.ok ? md(dates.start) + ' → ' + md(dates.end) : '— → —') + '</dd></div>' +
            '<div><dt>DAYS</dt><dd class="num">' + (p.ok ? p.n : '1') + '</dd></div>' +
            '<div><dt>ITEMS</dt><dd class="num">' + ITEMS.length.toLocaleString() + '</dd></div>' +
          '</dl>' +
        '</div>' +
      '</section>' +
      '<section class="wrap kinds">' + KIND_OPTS.map(function (k) {
        var c = ITEMS.filter(function (it) { return it.cat === k[2]; }).length;
        return '<a href="#list?kind=' + k[0] + '" class="kind"><span class="kind-ico" aria-hidden="true">' + ICON[k[0]] + '</span><b>' + esc(k[1]) + '</b><small class="num">' + c + '점</small></a>';
      }).join('') + '</section>' +
      clap() +
      '<section class="wrap sec" id="sets">' +
        '<div class="sec-h"><h2>장면별 세트 <small>5~8점 · 세트로 담으면 15% 할인 ' + EX + '</small></h2><a href="#sets" class="more">세트 전체 →</a></div>' +
        '<div class="set-grid">' + SETS.map(function (s) { return setCard(s, p); }).join('') + '</div>' +
      '</section>' +
      clap() +
      '<section class="wrap sec">' +
        '<div class="sec-h"><h2>자주 빌리는 소품 <small>' + EX + ' 실제 대여 순위가 아니라 시안용으로 고른 것</small></h2><a href="#list" class="more">전체 보기 →</a></div>' +
        '<div class="grid">' + POPULAR.map(function (it) { return card(it, p); }).join('') + '</div>' +
      '</section>' +
      clap() +
      '<section class="wrap sec steps-sec">' +
        '<div class="sec-h"><h2>이용 순서</h2><a href="#guide" class="more">이용 안내 · 요금표 →</a></div>' +
        '<ol class="steps">' +
          '<li><span class="num">01</span><b>날짜 넣기</b><p>받는 날(촬영 시작일)과 반납일. 받는 날부터 반납일까지 셉니다.</p></li>' +
          '<li><span class="num">02</span><b>고르기</b><p>종류 · 시대 · 크기로 찾거나 장면별 세트를 통째로.</p></li>' +
          '<li><span class="num">03</span><b>바구니 · 예약 요청</b><p>형태 · 액자 · 수량, 받는 방법, 크레딧 표기 할인까지 계산.</p></li>' +
          '<li><span class="num">04</span><b>확인 전화 · 수령</b><p>담당자가 확인 후 계약 · 결제. 대여 전 상태 사진을 같이 찍습니다.</p></li>' +
        '</ol>' +
      '</section>' +
      '<section class="wrap sec">' +
        '<a class="door" href="../017/index.html">' +
          '<span class="door-q">연도까지 맞춰야 하나요?</span>' +
          '<span class="door-a">사극 · 시대극처럼 연도가 맞아야 하면 대본을 보고 맞춰 드리는 <b>017 고증 상담</b>으로 →</span>' +
        '</a>' +
      '</section>';
  }

  // ---- 세트 목록 / 세트 상세
  function renderSets() {
    var p = period();
    return '<section class="wrap page-h"><p class="crumb"><a href="#home">홈</a> / 세트</p><h1>장면별 세트</h1>' +
      '<p class="lead">데이터의 낱말 · 종류 · 연도 규칙으로 묶은 세트입니다 (시안). 한 소품은 한 세트에만 들어갑니다. 세트로 담고 3점 이상 남아 있으면 그 품목 합계에서 15% 할인 ' + EX + '.</p></section>' +
      '<section class="wrap sec"><div class="set-grid">' + SETS.map(function (s) { return setCard(s, p); }).join('') + '</div></section>';
  }
  var setSkip = {};   // 세트 화면에서 "빼기" 한 품목 (담기 전)
  function renderSet(id) {
    var s = SET_BY[id]; if (!s) return notFound();
    var p = period(), n = p.ok ? p.n : 1, sum = 0, cnt = 0, blocked = 0;
    var sk = setSkip[id] || (setSkip[id] = {});
    var rows = s.items.map(function (it) {
      var f = defForm(it), free = !p.ok || freeIn(it, p), price = linePrice(it, f, false, 1, n), skip = !!sk[it.no];
      if (!skip && free) { sum += price; cnt++; }
      if (!free) blocked++;
      return '<li class="set-row' + (skip ? ' skip' : '') + (free ? '' : ' booked') + '">' +
        '<a class="set-row-ph" href="#item/' + encodeURIComponent(it.no) + '" tabindex="-1" aria-hidden="true">' + phBox(it, 200) + '</a>' +
        '<div class="set-row-b"><div class="card-top">' + formBadge(it) + sizeTag(it) + '<span class="mono no">' + esc(it.no) + '</span></div>' +
        '<a class="set-row-t" href="#item/' + encodeURIComponent(it.no) + '">' + esc(it.title) + '</a>' +
        '<p class="card-meta"><span class="num">' + esc(yearTxt(it)) + '</span> · ' + esc(it._kind.ko) + (it._rights ? ' · <span class="flag">권리 확인 필요</span>' : '') + (it._sens ? ' · <span class="flag flag-s">맥락 설명 필요</span>' : '') + '</p></div>' +
        '<div class="set-row-r">' + availHtml(it, p) + '<span class="pr"><b class="num">' + won(price) + '</b>' + EX + '</span>' +
        '<button type="button" class="link-btn" data-skip="' + esc(it.no) + '" aria-pressed="' + skip + '">' + (skip ? '다시 넣기' : '빼기') + '</button></div></li>';
    }).join('');
    var disc = cnt >= 3 ? Math.round(sum * SET_OFF) : 0;
    return '<section class="wrap page-h set-h"><p class="crumb"><a href="#home">홈</a> / <a href="#sets">세트</a> / ' + esc(s.name) + '</p>' +
      '<p class="set-en">' + esc(s.en) + '</p><h1>' + esc(s.name) + '</h1><p class="lead">' + esc(s.lead) + '</p>' +
      '<details class="rule"><summary>이 세트를 묶은 규칙 (데이터 낱말)</summary><p>' + esc(s.rule) + '. 상담 대상(원본 C · D 오브제)은 넣지 않습니다. 세트 구성은 시안용 자동 묶음이라 사람이 다시 고를 것.</p></details></section>' +
      '<section class="wrap set-layout">' +
        '<ol class="set-list">' + rows + '</ol>' +
        '<aside class="set-side"><div class="box">' +
          '<h2>세트 대여료 ' + EX + '</h2>' +
          (p.ok ? '<p class="mono">' + esc(dates.start) + ' → ' + esc(dates.end) + ' · ' + n + '일</p>' : '<p class="warn-line">날짜가 없어 1일 기준으로 계산했어요.</p>') +
          '<table class="sum-t"><tr><th>낱개 합계 (' + cnt + '점)</th><td class="num">' + won(sum) + '</td></tr>' +
          '<tr><th>세트 할인 15%' + (cnt < 3 ? ' <small>(3점 이상일 때)</small>' : '') + '</th><td class="num">−' + won(disc) + '</td></tr>' +
          '<tr class="tot"><th>세트 대여료</th><td class="num">' + won(sum - disc) + '</td></tr></table>' +
          (blocked ? '<p class="warn-line">이 기간에 예약된 ' + blocked + '점은 빼고 계산했어요.</p>' : '') +
          '<button type="button" class="btn btn-tape btn-wide" id="addSet"' + (cnt ? '' : ' disabled') + '>세트 통째로 담기 (' + cnt + '점)</button>' +
          '<p class="fine">보증금 · 액자 · 받는 방법은 바구니에서 정합니다.</p>' +
        '</div></aside>' +
      '</section>';
  }

  // ---- 목록
  var PAGE = 24, listState = null;
  function parseQ(h) {
    var o = {}; (h.split('?')[1] || '').split('&').forEach(function (kv) { if (!kv) return; var a = kv.split('='); o[decodeURIComponent(a[0])] = decodeURIComponent((a[1] || '').replace(/\+/g, ' ')); });
    return o;
  }
  function qs(o) {
    var k = Object.keys(o).filter(function (x) { return o[x] !== '' && o[x] != null; });
    return '#list' + (k.length ? '?' + k.map(function (x) { return encodeURIComponent(x) + '=' + encodeURIComponent(o[x]); }).join('&') : '');
  }
  function matches(it, f, skip, p) {
    if (skip !== 'kind' && f.kind && it._kind.k !== f.kind) return false;
    if (skip !== 'era' && f.era && it._era !== f.era) return false;
    if (skip !== 'size' && f.size && it._cls !== f.size) return false;
    if (skip !== 'form' && f.form && (f.form === 'rep' ? it._mode !== 'rep' : it._mode === 'rep')) return false;
    if (skip !== 'avail' && f.avail && p.ok && (it._mode === 'consult' || !freeIn(it, p))) return false;
    if (f.q) {
      var q = f.q.toLowerCase();
      if ((it.title + ' ' + (it.maker || '') + ' ' + it.no).toLowerCase().indexOf(q) < 0) return false;
    }
    return true;
  }
  function recScore(it) { return (it._mode !== 'consult' ? 1000 : 0) + (it._szCheck ? 0 : 200) + (it.cat === 'MAP' ? 60 : it.cat === 'PRINT' ? 40 : 0) + (it._h % 300); }
  function renderList(h) {
    var f = parseQ(h), p = period();
    var facets = [
      ['kind', '종류', KIND_OPTS.map(function (k) { return [k[0], k[1]]; })],
      ['era', '시대', ERA_OPTS.map(function (e) { return [e[0], e[1]]; })],
      ['size', '크기', [['S', 'S · A3 이하'], ['M', 'M · A1 이하'], ['L', 'L · 그보다 큼']]],
      ['form', '형태', [['rep', '복제'], ['orig', '원본 (오브제)']]]
    ];
    var res = ITEMS.filter(function (it) { return matches(it, f, null, p); });
    var sort = f.sort || 'rec';
    res.sort(sort === 'old' ? function (a, b) { return (a.yearNum == null ? 9999 : a.yearNum) - (b.yearNum == null ? 9999 : b.yearNum); }
      : sort === 'price' ? function (a, b) {
        var n = p.ok ? p.n : 1, fa = defForm(a), fb = defForm(b);
        var pa = fa ? linePrice(a, fa, false, 1, n) : 1e12, pb = fb ? linePrice(b, fb, false, 1, n) : 1e12;
        return pa - pb || recScore(b) - recScore(a);
      } : function (a, b) { return recScore(b) - recScore(a); });
    listState = { res: res, shown: Math.min(PAGE, res.length), p: p };

    var chips = [];
    facets.forEach(function (fc) { if (f[fc[0]]) { var o = fc[2].filter(function (x) { return x[0] === f[fc[0]]; })[0]; if (o) chips.push([fc[0], o[1]]); } });
    if (f.avail) chips.push(['avail', '이 기간 가능한 것만']);
    if (f.q) chips.push(['q', '“' + f.q + '”']);

    var panel = facets.map(function (fc) {
      var name = fc[0];
      return '<fieldset class="fc"><legend>' + fc[1] + '</legend><ul>' +
        '<li><a href="' + qs(Object.assign({}, f, (function () { var o = {}; o[name] = ''; return o; })())) + '"' + (!f[name] ? ' aria-current="true"' : '') + '>전체</a></li>' +
        fc[2].map(function (o) {
          var cnt = ITEMS.filter(function (it) { return matches(it, f, name, p) && (name === 'kind' ? it._kind.k === o[0] : name === 'era' ? it._era === o[0] : name === 'size' ? it._cls === o[0] : (o[0] === 'rep' ? it._mode === 'rep' : it._mode !== 'rep')); }).length;
          var nf = Object.assign({}, f); nf[name] = f[name] === o[0] ? '' : o[0];
          return '<li><a href="' + qs(nf) + '"' + (f[name] === o[0] ? ' aria-current="true"' : '') + (cnt ? '' : ' class="dim"') + '>' + esc(o[1]) + ' <small class="num">' + cnt + '</small></a></li>';
        }).join('') + '</ul></fieldset>';
    }).join('');
    var availCnt = p.ok ? ITEMS.filter(function (it) { return matches(it, f, 'avail', p) && it._mode !== 'consult' && freeIn(it, p); }).length : 0;
    var nfA = Object.assign({}, f); nfA.avail = f.avail ? '' : '1';
    var availSw = '<div class="fc fc-av">' + (p.ok
      ? '<a class="switch" role="switch" aria-checked="' + !!f.avail + '" href="' + qs(nfA) + '"><span class="sw" aria-hidden="true"></span>이 기간 가능한 것만 <small class="num">' + availCnt + '</small></a>'
      : '<span class="switch off" aria-disabled="true"><span class="sw" aria-hidden="true"></span>이 기간 가능한 것만</span><p class="fine">날짜를 먼저 넣으면 켤 수 있어요.</p>') + '</div>';

    return '<section class="wrap page-h list-h"><p class="crumb"><a href="#home">홈</a> / 소품 찾기</p>' +
        '<div class="list-top"><h1>소품 찾기</h1>' +
        '<form class="lsearch" id="listSearch" role="search"><label class="sr" for="lq">제목 · 제작자 · 품번으로 찾기</label><input id="lq" type="search" value="' + esc(f.q || '') + '" placeholder="제목 · 제작자 · 품번"><button type="submit">찾기</button></form></div>' +
      '</section>' +
      '<section class="wrap list-layout">' +
        '<aside class="filters" id="filters" aria-label="필터"><div class="filters-h only-m"><b>필터</b><button type="button" class="x-btn" id="fClose">닫기</button></div>' + availSw + panel +
          '<p class="fine">크기를 못 읽은 소품은 M 으로 셉니다 (크기 확인 필요). 형태 “원본”은 오브제만 — 지도 · 판화 · 책 원본은 017 상담.</p></aside>' +
        '<div class="list-main">' +
          '<div class="list-bar"><p class="result-count"><b class="num">' + res.length.toLocaleString() + '</b>점' + (p.ok ? ' · ' + p.n + '일 대여료 표시' : ' · 1일 기준') + '</p>' +
            '<button type="button" class="btn btn-line btn-sm only-m" id="fOpen" aria-controls="filters">필터' + (chips.length ? ' <span class="num">' + chips.length + '</span>' : '') + '</button>' +
            '<label class="sort"><span class="sr">정렬</span><select id="sortSel">' +
              [['rec', '추천'], ['old', '오래된 순'], ['price', '대여료 낮은 순']].map(function (o) { return '<option value="' + o[0] + '"' + (sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
            '</select></label></div>' +
          (chips.length ? '<div class="chips">' + chips.map(function (c) { var nf = Object.assign({}, f); nf[c[0]] = ''; return '<a href="' + qs(nf) + '" class="chip">' + esc(c[1]) + ' <span aria-hidden="true">×</span><span class="sr">빼기</span></a>'; }).join('') + '<a href="#list" class="chip chip-clear">모두 지우기</a></div>' : '') +
          (res.length ? '<div class="grid grid-list" id="grid">' + res.slice(0, listState.shown).map(function (it) { return card(it, p); }).join('') + '</div>'
            : '<div class="empty"><p>조건에 맞는 소품이 없어요.</p><a href="#list" class="btn btn-line">조건 지우기</a></div>') +
          (res.length > listState.shown ? '<div class="more-wrap"><button type="button" class="btn btn-ink" id="moreBtn">더 보기 <span class="num" id="moreN">(' + listState.shown + ' / ' + res.length + ')</span></button></div>' : '') +
        '</div>' +
      '</section>';
  }
  function moreList() {
    if (!listState) return;
    var from = listState.shown, to = Math.min(from + PAGE, listState.res.length);
    $('#grid').insertAdjacentHTML('beforeend', listState.res.slice(from, to).map(function (it) { return card(it, listState.p); }).join(''));
    listState.shown = to;
    if (to >= listState.res.length) $('.more-wrap').remove(); else $('#moreN').textContent = '(' + to + ' / ' + listState.res.length + ')';
  }

  // ---- 상세
  var calBase = null, calPending = false;
  function handling(it, form) {
    if (form === 'rep') return ['ok', '만져도 됨', '복제 소품 — 배우가 들고 펼치는 장면에 써도 됩니다. 뒷면 “복제 · 품번 · TJKIM” 표시는 지우지 않기.'];
    if (form === 'orig') return ['glove', '장갑 필요', '원본 오브제 — 장갑을 끼고 다루고, 떨어뜨릴 수 있는 동작은 피합니다. 직원 확인 후 출고.'];
    return ['no', '손대지 않음', '원본 상담 대상 — 셀프 대여하지 않습니다. 017 원본 인서트(직원 입회)로 상담.'];
  }
  function screenNotes(it, form) {
    var a = [];
    if (form === 'rep' && it._cls !== 'S') a.push('액자 유리는 조명에 비칠 수 있어요. 정면 조명이 세면 “액자 · 무반사” 옵션을 고르세요 (+5천 원/일 ' + EX + ').');
    if (form === 'rep') a.push('복제는 고해상도 스캔 인쇄라 아주 가까운 인서트 컷에서는 종이 질감이 원본과 다를 수 있어요. 클로즈업이 많으면 017 상담.');
    if (form === 'rep' && it.cat === 'BOOK') a.push('책 복제는 표지와 펼친 면 위주로 만듭니다 (어떤 면을 만들지는 정할 것).');
    if (form === 'orig') a.push('입체 오브제는 금속 · 유약 면이 조명을 반사할 수 있어요. 촬영 전 테스트 컷 권장.');
    if (it._szCheck) a.push('목록에 적힌 크기를 읽지 못했거나 단위가 없어요. 화면 비율을 맞추려면 실측 확인을 요청하세요.');
    a.push('불 · 물 · 음식 장면, 구기기 · 자르기가 있으면 대여 대신 복제 S · M 구매로 안내합니다.');
    return a;
  }
  function sizeCompare(it) {
    if (!it._sz) return '<div class="cmp cmp-none"><p><b>크기를 읽을 수 없어요.</b> 목록 크기: <span class="mono">' + esc(it.size || '없음') + '</span><br>실제 크기는 예약 요청 때 확인해 드려요 (대여료는 M 으로 계산).</p></div>';
    var d = it._sz.d, w = d[0], h = d[1] != null ? d[1] : d[0];
    // 실제 비율(1cm = 1단위)로 나란히: 손(약 19×9cm) · A4(21×29.7cm) · 책상 윗면(120×60cm) · 소품
    var gap = 14, xs = 0, els = [], H = Math.max(h, 60, 29.7);
    function lab(x, wd, t) { return '<text x="' + (x + wd / 2) + '" y="' + (H + 2) + '" dy="1em" text-anchor="middle">' + t + '</text>'; }
    // 책상
    els.push('<rect x="' + xs + '" y="' + (H - 60) + '" width="120" height="60" class="c-desk"/>' + lab(xs, 120, '책상 120×60'));
    var deskX = xs; xs += 120 + gap;
    // A4
    els.push('<rect x="' + xs + '" y="' + (H - 29.7) + '" width="21" height="29.7" class="c-a4"/>' + lab(xs, 21, 'A4'));
    xs += 21 + gap;
    // 손
    els.push('<g transform="translate(' + xs + ',' + (H - 19) + ')" class="c-hand"><path d="M2.2 19 L2.2 11 Q1 8.5 0.4 6.2 Q0.2 5 1.3 4.8 Q2.3 4.7 2.8 6.3 L3.6 8.6 L3.6 2.2 Q3.6 1 4.6 1 Q5.6 1 5.6 2.2 L5.7 7.6 L6 0.9 Q6.1 0 7.1 0 Q8.1 0 8.1 0.9 L8.1 7.6 L8.6 1.6 Q8.7 0.7 9.6 0.8 Q10.5 0.9 10.4 1.9 L10.1 8.2 L10.9 3.7 Q11.1 2.9 11.9 3 Q12.7 3.2 12.5 4.1 L11.6 12 Q11.2 15.5 10.2 17 L10.2 19 Z"/></g>' + lab(xs, 12.8, '손'));
    xs += 13 + gap;
    // 소품
    els.push('<rect x="' + xs + '" y="' + (H - h) + '" width="' + w + '" height="' + h + '" class="c-item"/>' + lab(xs, w, '이 소품 ' + w + '×' + h));
    xs += w;
    var vbW = xs, vbH = H + Math.max(13, vbW / 42 * 1.5 + 3);
    var fs = Math.max(4, Math.round(vbW / 42 * 10) / 10);
    return '<div class="cmp"><svg style="font-size:' + fs + 'px" viewBox="-2 -2 ' + (vbW + 4) + ' ' + (vbH + 4) + '" role="img" aria-label="크기 비교: 이 소품 ' + w + '×' + h + 'cm, 손, A4 용지, 책상 120×60cm">' + els.join('') + '<line x1="-2" x2="' + (vbW + 2) + '" y1="' + H + '" y2="' + H + '" class="c-base"/></svg>' +
      '<p class="fine">실제 비율 · 목록 크기 <span class="mono">' + esc(it.size) + '</span>' + (it._sz.inch ? ' (인치를 cm 로 바꿈)' : '') + (it._sz.guess ? ' (단위가 없어 cm 로 봄 · 크기 확인 필요)' : '') + (d.length > 2 ? ' · 앞의 두 치수만 그림' : '') + '</p></div>';
  }
  function calendar(it, p) {
    var base = calBase || (p.ok ? parseISO(dates.start) : TODAY);
    base = new Date(base.getFullYear(), base.getMonth(), 1);
    var minM = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
    if (base < minM) base = minM;
    var b = it._mode === 'consult' ? {} : booked(it);
    function month(m0) {
      var y = m0.getFullYear(), m = m0.getMonth(), first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
      var cells = '';
      for (var i = 0; i < first; i++) cells += '<span class="cd blank"></span>';
      for (var d = 1; d <= dim; d++) {
        var dt = new Date(y, m, d), o = dnum(dt) - T0, cls = 'cd', dis = false, lbl = (m + 1) + '월 ' + d + '일';
        if (o < 0) { cls += ' past'; dis = true; }
        if (b[o]) { cls += ' bk'; lbl += ' 예약됨'; }
        if (p.ok && o >= p.s && o <= p.e) { cls += ' sel'; if (o === p.s) cls += ' s0'; if (o === p.e) cls += ' s1'; lbl += ' 선택한 기간'; }
        if (o === 0) cls += ' today';
        cells += '<button type="button" class="' + cls + '" data-day="' + iso(dt) + '"' + (dis ? ' disabled' : '') + ' aria-label="' + lbl + '"><span class="num">' + d + '</span></button>';
      }
      return '<div class="cal-m"><p class="cal-t num">' + y + '. ' + (m + 1) + '</p><div class="cal-g">' + WD.map(function (w) { return '<span class="cw">' + w + '</span>'; }).join('') + cells + '</div></div>';
    }
    var m2 = new Date(base.getFullYear(), base.getMonth() + 1, 1);
    return '<div class="cal" id="cal"><div class="cal-nav"><button type="button" class="link-btn" data-cal="-1"' + (base <= minM ? ' disabled' : '') + '>← 이전 달</button>' +
      '<span class="cal-hint">' + (calPending ? '이제 <b>반납일</b>을 누르세요' : '날짜를 눌러 <b>받는 날</b> → <b>반납일</b> 순서로 고르기') + '</span>' +
      '<button type="button" class="link-btn" data-cal="1">다음 달 →</button></div>' +
      '<div class="cal-ms">' + month(base) + month(m2) + '</div>' +
      '<p class="cal-leg"><span class="lg lg-bk"></span>예약됨 (시안용 가짜 예약) <span class="lg lg-sel"></span>선택한 기간 <span class="lg lg-ok"></span>가능</p></div>';
  }
  var detailForm = {};   // 품번별로 고른 형태 · 액자 · 수량 (화면 안에서만)
  function renderItem(no) {
    var it = BY[no]; if (!it) return notFound();
    var p = period(), n = p.ok ? p.n : 1;
    var st = detailForm[no] || (detailForm[no] = (function () { var l = lineOf(no); return l ? { form: l.form, frame: l.frame, qty: l.qty } : { form: defForm(it), frame: false, qty: 1 }; })());
    var form = st.form, free = p.ok && form ? freeIn(it, p) : true;
    var hd = handling(it, form || 'consult');
    var imgs = (it.img || []).slice(0, 4);
    var desc = it.desc || '';
    var cut = desc.length >= 395;
    var rel = ITEMS.filter(function (x) { return x !== it && x.cat === it.cat && x._mode !== 'consult' && x.yearNum != null && it.yearNum != null && Math.abs(x.yearNum - it.yearNum) <= 15; })
      .sort(function (a, b) { return Math.abs(a.yearNum - it.yearNum) - Math.abs(b.yearNum - it.yearNum) || a._h - b._h; }).slice(0, 4);
    if (rel.length < 4) rel = rel.concat(ITEMS.filter(function (x) { return x !== it && x.cat === it.cat && x._mode !== 'consult' && rel.indexOf(x) < 0; }).slice(0, 4 - rel.length));

    var formOpts = [
      ['rep', '복제', it._mode === 'rep' ? '고해상도 스캔 복제 · ' + it._cls : (it.cat === 'OBJECT' ? '입체 오브제는 복제 안 함' : '')],
      ['orig', '원본', it._mode === 'orig' ? '오브제 ' + it.tier + ' 등급 · 셀프 대여' : '상담 필요 (017 원본 인서트)']
    ];
    var priceRows = [1, 2, 3, 5, 7, 10, 14, 30];
    if (p.ok && priceRows.indexOf(p.n) < 0) { priceRows.push(p.n); priceRows.sort(function (a, b) { return a - b; }); }
    var bdy = form ? dayBase(it, form) : null;

    return '<section class="wrap page-h item-crumb"><p class="crumb"><a href="#home">홈</a> / <a href="#list?kind=' + it._kind.k + '">' + esc(it._kind.ko) + '</a> / <span class="mono">' + esc(it.no) + '</span></p></section>' +
      '<section class="wrap item">' +
        '<div class="item-media">' +
          '<div class="gal" id="gal">' + phBox(it, 1000, { eager: true, alt: it.title }) + sizeTag(it) + '</div>' +
          (imgs.length > 1 ? '<div class="thumbs">' + imgs.map(function (id, i) {
            return '<button type="button" class="thumb' + (i === 0 ? ' on' : '') + '" data-thumb="' + i + '" aria-label="사진 ' + (i + 1) + '">' + TP.tag(id, { w: 160, alt: '' }) + '</button>';
          }).join('') + '</div>' : '') +
          '<p class="fine">사진 ' + imgs.length + '장' + (it.nimg > imgs.length ? ' (목록에는 ' + it.nimg + '장, 앞의 4장만)' : '') + (it._mode === 'rep' ? ' · 사진은 원본 기준. 복제는 같은 그림을 인쇄한 것.' : '') + '</p>' +
          '<h2 class="h-sm">크기 비교</h2>' + sizeCompare(it) +
        '</div>' +
        '<div class="item-info">' +
          '<div class="card-top">' + formBadge(it) + '<span class="mono no">' + esc(it.no) + '</span></div>' +
          '<h1 class="item-title">' + esc(it.title) + '</h1>' +
          '<dl class="spec">' +
            '<div><dt>품번</dt><dd class="mono">' + esc(it.no) + '</dd></div>' +
            '<div><dt>연도</dt><dd class="num">' + esc(yearTxt(it)) + '</dd></div>' +
            '<div><dt>크기</dt><dd>' + esc(it.size || '기록 없음') + ' ' + sizeTag(it) + (it._szCheck ? ' <span class="flag">크기 확인 필요</span>' : '') + '</dd></div>' +
            '<div><dt>제작자</dt><dd>' + esc(it.maker || '기록 없음') + '</dd></div>' +
            '<div><dt>상태</dt><dd>' + esc(it.cond || '기록 없음') + '</dd></div>' +
          '</dl>' +
          ((it._rights || it._sens) ? '<div class="flags">' +
            (it._rights ? '<p class="flag-box"><b>권리 확인 필요</b> 1900년 이후 자료 — 작가 · 사진가 확인. 광고에 크게 나오면 저작권 · 초상권 문제가 될 수 있어요.</p>' : '') +
            (it._sens ? '<p class="flag-box flag-s"><b>맥락 설명 필요</b> 제목 · 설명에 전쟁 · 선전 관련 낱말이 있어요. 광고에 쓰면 논란이 될 수 있으니 미리 상의해 주세요.</p>' : '') + '</div>' : '') +

          '<div class="rent box">' +
            '<div class="rent-h"><h2>빌리기</h2>' + (p.ok ? '<span class="mono">' + md(dates.start) + ' → ' + md(dates.end) + ' · ' + n + '일</span>' : '<button type="button" class="link-btn" id="needDate">날짜 넣기 ↑</button>') + '</div>' +
            '<div class="rent-av">' + (form ? (p.ok ? (free ? '<span class="av av-ok">이 기간 가능</span>' : '<span class="av av-no">이 기간 예약됨 — 아래 달력에서 빈 날을 고르세요</span>') : '<span class="av av-none">날짜를 넣으면 예약 여부를 보여 드려요 · 지금은 1일 기준</span>') : '<span class="av av-consult">상담 필요</span>') + '</div>' +
            '<fieldset class="forms"><legend>형태</legend>' + formOpts.map(function (o) {
              var ok = canForm(it, o[0]);
              return '<label class="fopt' + (ok ? '' : ' dis') + '"><input type="radio" name="form" value="' + o[0] + '"' + (form === o[0] ? ' checked' : '') + (ok ? '' : ' disabled') + '><span><b>' + o[1] + '</b><small>' + esc(o[2]) + '</small></span></label>';
            }).join('') + '</fieldset>' +
            (form ? (
              (frameOk(it, form) ? '<label class="chk"><input type="checkbox" id="optFrame"' + (st.frame ? ' checked' : '') + '> 액자 · 무반사 유리 <span class="num">+5,000원/일</span> ' + EX + (it._cls === 'L' ? ' <small>(L 은 일반 액자 기본 포함, 무반사로 바꿈)</small>' : '') + '</label>' : '') +
              (form === 'rep' ? '<label class="qty">수량 <select id="optQty">' + [1, 2, 3, 4, 5].map(function (q) { return '<option' + (st.qty === q ? ' selected' : '') + '>' + q + '</option>'; }).join('') + '</select> <small>복제는 여러 벌 가능</small></label>' : '') +
              '<table class="sum-t"><tr><th>' + n + '일 대여료' + (st.qty > 1 && form === 'rep' ? ' × ' + st.qty : '') + (st.frame && frameOk(it, form) ? ' (액자 포함)' : '') + '</th><td class="num big">' + won(linePrice(it, form, st.frame, form === 'rep' ? st.qty : 1, n)) + ' ' + EX + '</td></tr>' +
              '<tr><th>보증금</th><td class="num">' + (depositOf(it, form, form === 'rep' ? st.qty : 1) ? won(depositOf(it, form, form === 'rep' ? st.qty : 1)) : '없음') + ' ' + EX + '</td></tr></table>' +
              '<button type="button" class="btn btn-tape btn-wide" id="addItem">' + (lineOf(no) ? '바구니 내용 바꾸기' : '바구니에 담기') + '</button>' +
              (p.ok && !free ? '<p class="warn-line">이 기간에 예약돼 있어요. 담아 둘 수는 있지만 바구니에서 “예약됨”으로 표시되고 합계에서 빠집니다.</p>' : '')
            ) : '<p>이 소품은 셀프 대여하지 않습니다. 원본은 직원 입회 · 보험이 필요해 <a href="../017/index.html" class="ul">017 고증 상담</a>으로 연결해 드려요.</p><a class="btn btn-ink btn-wide" href="../017/index.html">017 상담으로 →</a>') +
          '</div>' +

          '<div class="hand hand-' + hd[0] + '"><span class="hand-badge">' + hd[1] + '</span><p><b>취급 등급</b> ' + esc(hd[2]) + '</p></div>' +

          '<h2 class="h-sm">가능일 달력</h2>' + calendar(it, p) +

          (form ? '<h2 class="h-sm">기간별 대여료 ' + EX + '</h2>' +
            '<table class="rate-t"><thead><tr><th>기간</th><th>날짜별 비율</th><th>합계</th><th>하루 평균</th></tr></thead><tbody>' +
            priceRows.map(function (d) {
              var tot = linePrice(it, form, false, 1, d);
              return '<tr' + (p.ok && d === p.n ? ' class="on"' : '') + '><td class="num">' + d + '일</td><td class="num">×' + factor(d) + '</td><td class="num">' + won(tot) + '</td><td class="num">' + won(Math.round(tot / d)) + '</td></tr>';
            }).join('') + '</tbody></table>' +
            '<p class="fine">1일 ' + won(bdy) + ' 기준. 1일째 100% · 2~3일째 80% · 4~7일째 60% · 8~30일째 50% 를 하루씩 더함. 액자 옵션 · 수량 제외.</p>' : '') +

          '<h2 class="h-sm">화면 메모</h2><ul class="notes">' + screenNotes(it, form).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '</div>' +
      '</section>' +
      '<section class="wrap sec">' +
        '<h2 class="h-sm">소장 목록 설명</h2>' +
        '<div class="desc"><p>' + (desc ? esc(desc) + (cut ? '…' : '') : '설명 없음') + '</p>' +
        (cut ? '<p class="fine">목록 원문을 그대로 옮겼어요. 공용 데이터에 400자까지만 들어 있어 뒷부분이 잘려 있습니다.</p>' : '<p class="fine">목록 원문 그대로 (번역 · 보충 없음).</p>') + '</div>' +
      '</section>' +
      clap() +
      '<section class="wrap sec"><div class="sec-h"><h2>비슷한 시대 · 종류</h2><a class="more" href="#list?kind=' + it._kind.k + '&era=' + it._era + '">더 보기 →</a></div>' +
        '<div class="grid">' + rel.map(function (x) { return card(x, p); }).join('') + '</div></section>';
  }

  // ---- 이용 안내
  function renderGuide() {
    function row(a) { return '<tr>' + a.map(function (c, i) { return (i ? '<td>' : '<th>') + c + (i ? '</td>' : '</th>'); }).join('') + '</tr>'; }
    return '<section class="wrap page-h"><p class="crumb"><a href="#home">홈</a> / 이용 안내</p><h1>이용 안내</h1>' +
      '<p class="lead">아래 금액 · 규칙은 기획 초안입니다. 모두 <b>예시</b>이고 사장님 확정 전까지 <b>정할 것</b>.</p></section>' +
      '<section class="wrap guide">' +
        '<nav class="g-toc" aria-label="이용 안내 목차"><a href="#guide" data-jump="g-fee">요금표</a><a href="#guide" data-jump="g-dep">보증금</a><a href="#guide" data-jump="g-ship">받는 방법</a><a href="#guide" data-jump="g-ret">반납</a><a href="#guide" data-jump="g-dmg">파손 · 분실</a><a href="#guide" data-jump="g-law">권리 · 민감 소재</a><a href="#guide" data-jump="g-faq">자주 묻는 질문</a></nav>' +
        '<div class="g-body">' +
          '<h2 id="g-fee">요금표 ' + EX + ' ' + TBD + '</h2>' +
          '<p>복제는 <b>크기</b>로, 원본 오브제는 소장 목록의 <b>가격대 등급(A~D)</b>으로 정합니다. 구입가 · 원가로 계산하지 않습니다.</p>' +
          '<div class="tscroll"><table class="g-t"><thead><tr><th>구분</th><th>기준</th><th>1일 대여료</th><th>보증금</th></tr></thead><tbody>' +
            row(['복제 S', '짧은 변 30cm · 긴 변 42cm 이하 (A3 이하)', '1만 원', '없음']) +
            row(['복제 M', '긴 변 84cm 이하 (A1 이하)', '2만 원', '없음']) +
            row(['복제 L', '그보다 큼 · 액자 포함', '4만 원', '10만 원']) +
            row(['원본 오브제 A · B', '지구본 · 소품 중 등급 A · B', '3만 / 6만 원', '1일 대여료 × 10']) +
            row(['원본 C · D · 지도 · 고서 원본', '—', '<b>상담</b> (017 원본 인서트 입회)', '계약']) +
          '</tbody></table></div>' +
          '<div class="tscroll"><table class="g-t g-t-s"><thead><tr><th>며칠째</th><th>그날 값</th><th>예: 복제 M (1일 2만 원)</th></tr></thead><tbody>' +
            row(['1일째', '100%', '1일 대여 ' + won(20000 * factor(1))]) +
            row(['2~3일째', '80%', '3일 대여 ' + won(20000 * factor(3))]) +
            row(['4~7일째', '60%', '7일 대여 ' + won(20000 * factor(7))]) +
            row(['8~30일째', '50%', '14일 대여 ' + won(20000 * factor(14))]) +
          '</tbody></table></div>' +
          '<ul class="g-list"><li>액자 · 무반사 유리 (복제 M · L): 하루 5천 원 추가 ' + EX + '</li><li>세트 대여: 세트로 담은 품목이 3점 이상이면 그 합계에서 15% 할인 ' + EX + '</li><li>크레딧 표기 “소품 협조 TJKIM COLLECTION”: 대여료 10% 할인 ' + EX + '</li><li>대여 기간은 <b>받는 날부터 반납하는 날까지</b> 셉니다. 한 번에 최대 30일. 더 길면 <a class="ul" href="../004/">004 장기 대여</a>.</li></ul>' +

          '<h2 id="g-dep">보증금 ' + TBD + '</h2>' +
          '<ul class="g-list"><li>복제 L 한 점당 10만 원, 원본 오브제는 1일 대여료의 10배 ' + EX + '.</li><li>카드 가승인 또는 계좌 입금 중 하나 (정할 것). 반납 후 상태 점검이 끝나면 돌려드립니다.</li></ul>' +

          '<h2 id="g-ship">받는 방법 ' + TBD + '</h2>' +
          '<div class="tscroll"><table class="g-t"><tbody>' +
            row(['연희동 매장 픽업', '무료 · 매장 위치 정할 것 (<a class="ul" href="../021/">021 매장</a>)']) +
            row(['서울 왕복 퀵', '실비 별도 (퀵 협력사 정할 것)']) +
            row(['촬영장 설치 · 회수', '반일 15만 원 ' + EX + ' · 기사가 설치하고 회수']) +
          '</tbody></table></div>' +

          '<h2 id="g-ret">반납 ' + TBD + '</h2>' +
          '<ul class="g-list"><li>반납은 반납일 오후 6시까지 ' + EX + '.</li><li>대여 전 · 후로 <b>같은 각도에서 상태 사진</b>을 찍어 서로 보관합니다. 원래 있던 손상과 대여 중 생긴 손상을 구분하기 위해서입니다.</li><li>날짜 변경은 촬영 2일 전까지 무료 ' + EX + '.</li></ul>' +

          '<h2 id="g-dmg">파손 · 분실 ' + TBD + '</h2>' +
          '<ul class="g-list"><li>복제 소품: 다시 만드는 비용 (크기별 정액 ' + EX + ').</li><li>원본: 계약서의 배상 기준과 보험. 원본은 직원 동행 · 보험, 국외 촬영 반출은 하지 않습니다.</li><li>복제 소품 뒷면의 <b>“복제 · 품번 · TJKIM”</b> 표시는 지우지 않습니다.</li><li>불 · 물 · 음식 장면, 구기기 · 자르기는 대여가 아니라 <b>복제 S · M 구매</b>로 안내합니다 (<a class="ul" href="../032/">032 쇼핑몰</a>).</li></ul>' +

          '<h2 id="g-law">권리 · 민감 소재</h2>' +
          '<ul class="g-list"><li><b>권리 확인 필요</b>: 1900년 이후 포스터 · 사진 · 신문은 작가 · 사진가가 언제 사망했는지 확인합니다. 광고에 크게 나오면 저작권 · 초상권 문제가 될 수 있어요. 사진 파일 사용권은 <a class="ul" href="../008/">008</a>.</li>' +
          '<li><b>맥락 설명 필요</b>: 선전 포스터 · 전쟁 화보 · 군국주의 상징이 있는 자료. 이 시안은 제목 · 설명의 낱말(전쟁 · 戰 · 선전 · 軍 · 천황 · 帝國 · propaganda · war)로만 표시하므로 사람이 다시 봐야 합니다.</li></ul>' +

          '<h2 id="g-faq">자주 묻는 질문</h2>' +
          '<div class="faq">' +
            '<details><summary>내일 촬영인데 빌릴 수 있나요?</summary><p>날짜 바에 내일 날짜를 넣고 “이 기간 가능한 것만”을 켜면 바로 보입니다. 예약 요청 후 확인 전화가 가야 확정이에요 (응답 시간 정할 것).</p></details>' +
            '<details><summary>원본을 빌리고 싶어요.</summary><p>셀프 대여 원본은 오브제 A · B 등급만입니다. 지도 · 판화 · 고서 원본과 C · D 등급 오브제는 <a class="ul" href="../017/index.html">017 고증 상담</a>에서 직원 입회로 진행합니다.</p></details>' +
            '<details><summary>배우가 만지거나 펼쳐도 되나요?</summary><p>복제는 “만져도 됨”, 원본 오브제는 “장갑 필요”입니다. 구기거나 자르거나 물에 닿는 장면은 대여 대신 복제 구매로 안내해요.</p></details>' +
            '<details><summary>크레딧 표기 할인은 어떻게 받나요?</summary><p>바구니에서 “크레딧 표기” 를 체크하면 대여료에서 10% 빠집니다 ' + EX + '. 엔딩 크레딧이나 영상 설명란에 “소품 협조 TJKIM COLLECTION”을 넣어 주세요.</p></details>' +
            '<details><summary>연도를 정확히 맞춰야 해요.</summary><p>이 대여소는 “옛날 느낌”을 빠르게 고르는 곳입니다. 사극 · 시대극처럼 연도가 맞아야 하면 <a class="ul" href="../017/index.html">017</a>에서 대본을 보고 맞춰 드려요.</p></details>' +
          '</div>' +
        '</div>' +
      '</section>';
  }
  function notFound() { return '<section class="wrap page-h"><h1>찾을 수 없어요</h1><p class="lead">주소가 바뀌었거나 없는 품번입니다.</p><p><a class="btn btn-ink" href="#list">소품 찾기로</a></p></section>'; }

  /* ================= 9. 라우터 ================= */
  var lastRoute = '';
  function route(keepScroll) {
    var h = location.hash.replace(/^#\/?/, '') || 'home';
    var y = window.scrollY;
    var html, nav = '';
    if (h === 'home') html = renderHome();
    else if (h === 'list' || h.indexOf('list?') === 0) { html = renderList(h); nav = 'list'; }
    else if (h.indexOf('item/') === 0) { var no = decodeURIComponent(h.slice(5)); if (lastRoute !== h) { calBase = null; calPending = false; } html = renderItem(no); nav = 'list'; }
    else if (h === 'sets') { html = renderSets(); nav = 'sets'; }
    else if (h.indexOf('set/') === 0) { html = renderSet(h.slice(4)); nav = 'sets'; }
    else if (h === 'guide') { html = renderGuide(); nav = 'guide'; }
    else html = notFound();
    view.innerHTML = html;
    $$('.gnb a[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === nav); });
    var q = parseQ(h); $('#q').value = (h.indexOf('list') === 0 && q.q) || '';
    document.body.classList.remove('f-open');
    if (keepScroll) window.scrollTo(0, y);
    else if (lastRoute !== h) window.scrollTo(0, 0);
    lastRoute = h;
  }
  window.addEventListener('hashchange', function () { route(false); });

  /* ================= 10. 바구니 서랍 ================= */
  var bagEl = $('#bag'), scrim = $('#scrim'), lastFocus = null, formMsg = '', formMsgCls = '';
  function renderBagCount() {
    var n = bag.lines.length; $('#bagCount').textContent = n;
    $('#bagOpen').classList.toggle('has', n > 0);
  }
  function openBag() {
    lastFocus = document.activeElement;
    renderBag();
    bagEl.classList.add('open'); bagEl.setAttribute('aria-hidden', 'false'); scrim.hidden = false;
    document.body.classList.add('locked'); $('#bagOpen').setAttribute('aria-expanded', 'true');
    setTimeout(function () { bagEl.focus(); }, 30);
  }
  function closeBag() {
    bagEl.classList.remove('open'); bagEl.setAttribute('aria-hidden', 'true'); scrim.hidden = true;
    document.body.classList.remove('locked'); $('#bagOpen').setAttribute('aria-expanded', 'false');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function renderBagIfOpen() { if (bagEl.classList.contains('open')) renderBag(); }
  var bagForm = { co: '', who: '', tel: '', work: '', loc: '', memo: '' };
  function renderBag() {
    var p = period(), body = $('#bagBody');
    if (!bag.lines.length) {
      body.innerHTML = '<div class="bag-empty"><p>바구니가 비어 있어요.</p><a class="btn btn-ink" href="#list" data-closebag>소품 찾기</a> <a class="btn btn-line" href="#sets" data-closebag>세트 보기</a></div>';
      return;
    }
    var dateBox = '<div class="bag-dates">' + (p.ok
      ? '<span class="mono">' + esc(dates.start) + ' → ' + esc(dates.end) + '</span><b class="num">' + p.n + '일</b><button type="button" class="link-btn" data-goto-date>바꾸기</button>'
      : '<div class="bag-needdate"><b>날짜부터 넣어 주세요.</b><p>' + esc(p.msg || '받는 날과 반납일이 있어야 대여료 · 예약 여부를 계산할 수 있어요.') + '</p>' +
        '<div class="bd-row"><label>받는 날 <input type="date" id="bdS" min="' + iso(TODAY) + '" max="' + MAXD + '" value="' + esc(dates.start) + '"></label><label>반납일 <input type="date" id="bdE" min="' + iso(TODAY) + '" max="' + MAXD + '" value="' + esc(dates.end) + '"></label></div></div>') + '</div>';
    var n = p.ok ? p.n : 1, t = totals(n);
    var items = '<ul class="bag-list">' + t.lines.map(function (x) {
      var it = x.it, l = x.l;
      return '<li class="bl' + (x.avail ? '' : ' bl-no') + '">' +
        '<a class="bl-ph" href="#item/' + encodeURIComponent(it.no) + '" data-closebag tabindex="-1" aria-hidden="true">' + phBox(it, 160) + '</a>' +
        '<div class="bl-b"><a class="bl-t" href="#item/' + encodeURIComponent(it.no) + '" data-closebag>' + esc(it.title) + '</a>' +
          '<p class="bl-m"><span class="mono">' + esc(it.no) + '</span> · ' + (l.form === 'rep' ? '복제 ' + it._cls : '원본 ' + it.tier) + (l.set && SET_BY[l.set] ? ' · <span class="bl-set">' + esc(SET_BY[l.set].name) + '</span>' : '') + '</p>' +
          (x.avail ? '' : '<p class="bl-warn">이 기간 예약됨 — 합계에서 뺐어요. 날짜를 바꾸거나 빼 주세요.</p>') +
          '<div class="bl-opts">' +
            (frameOk(it, l.form) ? '<label class="chk sm"><input type="checkbox" data-frame="' + esc(it.no) + '"' + (l.frame ? ' checked' : '') + '> 액자·무반사</label>' : '') +
            (l.form === 'rep' ? '<label class="sm">수량 <select data-qty="' + esc(it.no) + '">' + [1, 2, 3, 4, 5].map(function (q) { return '<option' + (l.qty === q ? ' selected' : '') + '>' + q + '</option>'; }).join('') + '</select></label>' : '<span class="sm">수량 1 (원본)</span>') +
            '<button type="button" class="link-btn" data-remove="' + esc(it.no) + '">빼기</button>' +
          '</div></div>' +
        '<div class="bl-p"><b class="num">' + won(x.price) + '</b><small>' + (p.ok ? n + '일' : '1일 기준') + '</small>' + (x.dep ? '<small class="num">보증금 ' + won(x.dep) + '</small>' : '') + '</div></li>';
    }).join('') + '</ul>';

    var sum = p.ok ? '<div class="bag-opts">' +
        '<label class="chk"><input type="checkbox" id="bCredit"' + (bag.credit ? ' checked' : '') + '> 크레딧 표기 “소품 협조 TJKIM COLLECTION” — 대여료 10% 할인 ' + EX + '</label>' +
        '<fieldset class="ship"><legend>받는 방법</legend>' +
          [['pickup', '연희동 매장 픽업', '무료'], ['quick', '서울 왕복 퀵', '실비 별도 (합계에 안 넣음)'], ['install', '촬영장 설치 · 회수', '반일 15만 원 예시']].map(function (o) {
            return '<label class="fopt"><input type="radio" name="ship" value="' + o[0] + '"' + (bag.ship === o[0] ? ' checked' : '') + '><span><b>' + o[1] + '</b><small>' + o[2] + '</small></span></label>';
          }).join('') + '</fieldset></div>' +
      '<table class="sum-t bag-sum" id="bagSum">' +
        '<tr><th>소계 (' + (t.lines.length - t.blocked) + '점 · ' + n + '일)</th><td class="num" data-k="sub">' + won(t.sub) + '</td></tr>' +
        '<tr><th>세트 할인 15%' + (t.setNotes.length ? ' <small>' + t.setNotes.map(function (s) { return esc(SET_BY[s.id].name) + ' ' + s.n + '점'; }).join(', ') + '</small>' : ' <small>(세트로 담은 품목 3점 이상일 때)</small>') + '</th><td class="num" data-k="set">−' + won(t.setDisc) + '</td></tr>' +
        '<tr><th>크레딧 표기 10%</th><td class="num" data-k="credit">−' + won(t.credit) + '</td></tr>' +
        '<tr><th>받는 방법</th><td class="num" data-k="ship">' + (bag.ship === 'install' ? won(t.ship) : bag.ship === 'quick' ? '실비 별도' : '무료') + '</td></tr>' +
        '<tr class="tot"><th>대여료 합계 ' + EX + '</th><td class="num" data-k="total">' + won(t.total) + '</td></tr>' +
        '<tr class="dep"><th>보증금 합계 <small>(반납 후 돌려받음)</small></th><td class="num" data-k="dep">' + won(t.dep) + '</td></tr>' +
      '</table>' +
      (t.blocked ? '<p class="warn-line">예약된 ' + t.blocked + '점은 합계에서 뺐어요.</p>' : '') : '';

    var f = bagForm;
    var form = p.ok ? '<form class="req" id="reqForm" novalidate><h3>예약 요청</h3>' +
      [['co', '제작사', 'organization', '예: ○○필름 (가명)'], ['who', '담당자', 'name', '이름'], ['tel', '연락처', 'tel', '010-0000-0000'], ['work', '작품명', 'off', '광고 · MV · 영상 제목'], ['loc', '촬영 장소', 'off', '예: 서울 성수동 스튜디오']].map(function (r) {
        return '<label class="fld"><span>' + r[1] + ' <i>필수</i></span><input name="' + r[0] + '" id="f_' + r[0] + '" autocomplete="' + r[2] + '"' + (r[0] === 'tel' ? ' type="tel" inputmode="tel"' : '') + ' value="' + esc(f[r[0]]) + '" placeholder="' + esc(r[3]) + '"><em class="err" id="e_' + r[0] + '"></em></label>';
      }).join('') +
      '<label class="fld"><span>메모</span><textarea name="memo" id="f_memo" rows="2" placeholder="장면 설명 · 필요한 분위기 (선택)">' + esc(f.memo) + '</textarea></label>' +
      '<button type="submit" class="btn btn-tape btn-wide">예약 요청 보내기</button>' +
      '<p class="form-msg ' + formMsgCls + '" id="formMsg" role="status">' + esc(formMsg) + '</p>' +
      '<p class="fine">요청 후 담당자가 재고 · 상태를 확인하고 전화 · 문자로 확정합니다. 계약 · 결제 · 보증금은 그다음 (정할 것).</p></form>' : '';
    body.innerHTML = dateBox + items + sum + form;
  }
  function validateReq() {
    var p = period(), ok = true, firstBad = null;
    var rules = {
      co: function (v) { return v.trim().length >= 2 || '제작사 이름을 2자 이상 넣어 주세요.'; },
      who: function (v) { return v.trim().length >= 2 || '담당자 이름을 넣어 주세요.'; },
      tel: function (v) { return /^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(v.replace(/\s/g, '')) || '연락처를 010-1234-5678 처럼 넣어 주세요.'; },
      work: function (v) { return v.trim().length >= 1 || '작품명을 넣어 주세요 (가제도 괜찮아요).'; },
      loc: function (v) { return v.trim().length >= 2 || '촬영 장소를 넣어 주세요.'; }
    };
    Object.keys(rules).forEach(function (k) {
      var inp = $('#f_' + k), r = rules[k](inp.value);
      bagForm[k] = inp.value;
      $('#e_' + k).textContent = r === true ? '' : r;
      inp.setAttribute('aria-invalid', r === true ? 'false' : 'true');
      if (r !== true) { ok = false; if (!firstBad) firstBad = inp; }
    });
    bagForm.memo = $('#f_memo').value;
    var t = totals(p.ok ? p.n : 1);
    var msg = '';
    if (!p.ok) { ok = false; msg = '날짜를 먼저 넣어 주세요.'; }
    else if (t.blocked) { ok = false; msg = '이 기간에 예약된 소품 ' + t.blocked + '점이 있어요. 빼거나 날짜를 바꿔 주세요.'; }
    if (firstBad) firstBad.focus();
    return { ok: ok, msg: msg, t: t, p: p };
  }

  /* ================= 11. 이벤트 ================= */
  var toastT;
  function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 2200); }
  function focusDate() { window.scrollTo(0, Math.min(window.scrollY, 0)); dS.focus(); try { dS.showPicker && dS.showPicker(); } catch (e) { /* 일부 브라우저는 막음 */ } }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a, [data-skip]'); if (!t) return;
    if (t.id === 'bagOpen') { openBag(); return; }
    if (t.id === 'bagClose') { closeBag(); return; }
    if (t.hasAttribute('data-closebag')) { closeBag(); return; }
    if (t.hasAttribute('data-goto-date')) { closeBag(); focusDate(); return; }
    if (t.id === 'heroDate' || t.id === 'needDate') { focusDate(); return; }
    if (t.hasAttribute('data-add')) {
      var it = BY[t.getAttribute('data-add')];
      if (lineOf(it.no)) { openBag(); return; }
      if (addLine(it)) {
        t.classList.add('in'); t.textContent = '담김 ✓';
        var p = period();
        toast('담았어요 · ' + (p.ok && !freeIn(it, p) ? '이 기간엔 예약돼 있어요' : '바구니 ' + bag.lines.length + '점'));
      }
      return;
    }
    if (t.id === 'addItem') {
      var no = decodeURIComponent(location.hash.slice(6)), st = detailForm[no], it2 = BY[no];
      if (addLine(it2, st.form, st.frame, st.qty)) { toast('바구니에 담았어요'); route(true); openBag(); }
      return;
    }
    if (t.id === 'addSet') {
      var sid = location.hash.slice(5), s = SET_BY[sid], sk = setSkip[sid] || {}, pp = period(), c = 0;
      s.items.forEach(function (x) { if (!sk[x.no] && (!pp.ok || freeIn(x, pp))) { addLine(x, defForm(x), false, 1, sid); c++; } });
      toast(s.name + ' ' + c + '점을 담았어요'); route(true); openBag();
      return;
    }
    if (t.hasAttribute('data-skip')) {
      var sid2 = location.hash.slice(5), no2 = t.getAttribute('data-skip'), m = setSkip[sid2] || (setSkip[sid2] = {});
      m[no2] = !m[no2]; route(true); return;
    }
    if (t.hasAttribute('data-remove')) {
      var rn = t.getAttribute('data-remove');
      bag.lines = bag.lines.filter(function (l) { return l.no !== rn; }); saveBag(); renderBag();
      if (/^#(item|list|home|set)/.test(location.hash) || !location.hash) route(true);
      return;
    }
    if (t.hasAttribute('data-thumb')) {
      var i = +t.getAttribute('data-thumb'), itn = BY[decodeURIComponent(location.hash.slice(6))];
      var g = $('#gal'); var old = g.querySelector('.ph'); old.outerHTML = phBox(itn, 1000, { idx: i, eager: true, alt: itn.title });
      $$('.thumb').forEach(function (b) { b.classList.toggle('on', b === t); });
      return;
    }
    if (t.hasAttribute('data-cal')) {
      var p2 = period(), b0 = calBase || (p2.ok ? parseISO(dates.start) : TODAY);
      calBase = new Date(b0.getFullYear(), b0.getMonth() + +t.getAttribute('data-cal'), 1);
      var itc = BY[decodeURIComponent(location.hash.slice(6))]; $('#cal').outerHTML = calendar(itc, p2);
      return;
    }
    if (t.hasAttribute('data-day')) {
      var d = t.getAttribute('data-day'), y0 = window.scrollY;
      if (!calPending || !dates.start || d < dates.start) { calPending = true; calBase = calBase || new Date(parseISO(d).getFullYear(), parseISO(d).getMonth(), 1); setDates(d, d); }
      else { calPending = false; setDates(dates.start, d); }
      window.scrollTo(0, y0);
      return;
    }
    if (t.hasAttribute('data-jump')) { e.preventDefault(); var el = document.getElementById(t.getAttribute('data-jump')); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (t.id === 'moreBtn') { moreList(); return; }
    if (t.id === 'fOpen') { document.body.classList.add('f-open'); $('#fClose').focus(); return; }
    if (t.id === 'fClose') { document.body.classList.remove('f-open'); $('#fOpen').focus(); return; }
  });
  scrim.addEventListener('click', closeBag);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (bagEl.classList.contains('open')) closeBag(); else if (document.body.classList.contains('f-open')) document.body.classList.remove('f-open'); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'form' && t.closest('.rent')) { var no = decodeURIComponent(location.hash.slice(6)); detailForm[no].form = t.value; route(true); return; }
    if (t.id === 'optFrame') { detailForm[decodeURIComponent(location.hash.slice(6))].frame = t.checked; route(true); return; }
    if (t.id === 'optQty') { detailForm[decodeURIComponent(location.hash.slice(6))].qty = +t.value; route(true); return; }
    if (t.id === 'sortSel') { var f = parseQ(location.hash); f.sort = t.value === 'rec' ? '' : t.value; location.hash = qs(f); return; }
    if (t.hasAttribute('data-frame')) { var l = lineOf(t.getAttribute('data-frame')); l.frame = t.checked; saveBag(); renderBag(); return; }
    if (t.hasAttribute('data-qty')) { var l2 = lineOf(t.getAttribute('data-qty')); l2.qty = +t.value; saveBag(); renderBag(); return; }
    if (t.id === 'bCredit') { bag.credit = t.checked; saveBag(); renderBag(); return; }
    if (t.name === 'ship') { bag.ship = t.value; saveBag(); renderBag(); return; }
    if (t.id === 'bdS') { setDates(t.value, dates.end || t.value); return; }
    if (t.id === 'bdE') { setDates(dates.start, t.value); return; }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (t.form && t.form.id === 'reqForm' && bagForm.hasOwnProperty(t.name)) bagForm[t.name] = t.value;
  });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.id === 'searchForm' || f.id === 'listSearch') {
      e.preventDefault();
      var q = (f.id === 'searchForm' ? $('#q') : $('#lq')).value.trim();
      var o = f.id === 'listSearch' ? parseQ(location.hash) : {};
      o.q = q; location.hash = qs(o);
      return;
    }
    if (f.id === 'reqForm') {
      e.preventDefault();
      var r = validateReq();
      var m = $('#formMsg');
      if (!r.ok) { formMsg = r.msg || '빨간 칸을 확인해 주세요.'; formMsgCls = 'bad'; m.className = 'form-msg bad'; m.textContent = formMsg; return; }
      formMsgCls = 'good';
      formMsg = '시안이라 전송되지 않아요. 실제라면 ' + bagForm.co + ' ' + bagForm.who + '님께 ' + md(dates.start) + '–' + md(dates.end) + ' (' + r.p.n + '일) · ' + (r.t.lines.length) + '점 · 대여료 ' + won(r.t.total) + ' (예시) 요청이 접수됩니다.';
      m.className = 'form-msg good'; m.textContent = formMsg;
    }
  });

  /* ================= 시작 ================= */
  syncBar(); renderBagCount(); route(false);

  // 테스트용 (읽기 전용 계산 노출 — 화면에는 영향 없음)
  window.TJ033 = { period: period, factor: factor, linePrice: linePrice, totals: function () { var p = period(); return totals(p.ok ? p.n : 1); }, sets: SETS.map(function (s) { return { id: s.id, n: s.items.length, nos: s.items.map(function (i) { return i.no; }) }; }), items: ITEMS, booked: booked };
})();
