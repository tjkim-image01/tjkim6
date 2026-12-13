/* 기획안 005 · 첫 번째 수집 — 시안 스크립트 (네트워크 사용 없음, file:// 에서 동작) */
(function () {
  'use strict';

  var ITEMS = (window.TJ_ITEMS || []).slice();            // 사진 없는 샘플 (예비)
  var PHOTO = (window.TJ_PHOTO_ITEMS || []).slice();      // 드라이브 사진이 있는 소장품 (우선)
  var POOL = PHOTO.length ? PHOTO : ITEMS;
  var STATS = window.TJ_STATS || null;
  var PSTATS = window.TJ_PHOTO_STATS || null;
  var TP = window.TJPhoto || null;
  var MAPS = window.TMECCA_MAPS || [];
  var YMIN = 1920, YMAX = 2010, YDEF = 1988;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return n.toLocaleString('ko-KR'); }

  /* ---------- 분류 · 가격 ---------- */
  var CAT = {
    MAP:    { ko: '옛 지도',      short: '지도',     blurb: '년에 그려진 진짜 지도예요',
              care: '직사광선을 피해 걸고, 중성지 매트와 자외선 차단 유리를 쓴 액자에 넣어 두세요. 습한 벽은 피해 주세요.' },
    BOOK:   { ko: '고서·잡지',    short: '책·잡지',  blurb: '년에 나온 진짜 책·잡지예요',
              care: '책장에 너무 빽빽하지 않게 세워 두고, 습기와 햇빛을 피하세요. 넘길 때는 손을 깨끗이 하고 천천히.' },
    PRINT:  { ko: '포스터·판화', short: '인쇄물',   blurb: '년에 나온 진짜 인쇄물이에요',
              care: '접힌 자국은 억지로 펴지 말고 평평하게 보관하세요. 걸어 둘 땐 중성지 매트와 UV 차단 액자를 권해요.' },
    OBJECT: { ko: '소품',         short: '소품',     blurb: '년에 만들어진 진짜 물건이에요',
              care: '먼지는 마른 부드러운 솔로 털고, 물이나 세제는 쓰지 마세요. 온도 변화가 적은 곳에 두세요.' }
  };
  var TIER = {
    A: { label: '10만 원 이하',  desc: '입문가 · 예시 ₩50,000~',   min: 50000 },
    B: { label: '10~30만 원',   desc: '빈티지 · 예시 ₩150,000~',  min: 150000 },
    C: { label: '30~100만 원',  desc: '희귀본 · 예시 ₩500,000~',  min: 500000 },
    D: { label: '100만 원 이상', desc: '귀한 자료 · 가격 문의',      min: null }
  };
  function priceOf(it) { var t = TIER[it.tier]; return t ? t.min : null; }
  function priceText(it) { var p = priceOf(it); return p ? '₩' + fmt(p) + '~' : '가격 문의'; }
  function tierRank(t) { return { A: 0, B: 1, C: 2, D: 3 }[t] != null ? { A: 0, B: 1, C: 2, D: 3 }[t] : 4; }

  /* ---------- 텍스트 다듬기 ---------- */
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function trim(s, n) {
    s = clean(s);
    if (s.length <= n) return s;
    var cut = s.slice(0, n);
    var sp = cut.lastIndexOf(' ');
    if (sp > n * 0.6) cut = cut.slice(0, sp);
    // 열린 괄호가 닫히지 않은 채 끝나면 괄호 앞에서 자른다
    var open = cut.lastIndexOf('('), close = cut.lastIndexOf(')');
    if (open > close && open > n * 0.45) cut = cut.slice(0, open);
    return cut.replace(/[\s,:;(\-–·/]+$/, '') + '…';
  }
  function hasHangul(s) { return /[가-힣]/.test(s || ''); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function dedupe(list) {
    var seen = {};
    return list.filter(function (it) {
      var k = clean(it.title).toLowerCase().slice(0, 60);
      if (seen[k]) return false; seen[k] = 1; return true;
    });
  }
  var byNo = {};
  ITEMS.forEach(function (it) { byNo[it.no] = it; });
  PHOTO.forEach(function (it) { byNo[it.no] = it; });   // 같은 번호면 사진 있는 쪽을 쓴다
  function hasPhoto(it) { return !!(TP && it.img && it.img.length); }
  function photoTag(id, w, alt, cls, eager) { return TP.tag(id, { w: w, alt: alt || '', cls: cls || 'ph', eager: !!eager }); }

  /* 사진이 안 뜨면(드라이브 비공개 등) 숨기고 아래의 글자 카드를 그대로 보여 준다 */
  if (TP) TP.onMissing = function (img) {
    var rp = img.getAttribute('data-replica');
    if (rp) {                                    // 첫 화면 콜라주: 영인본 지도로 바꿔 끼움
      img.onerror = null; img.classList.remove('is-missing');
      img.src = rp; img.alt = img.getAttribute('data-replica-alt') || '';
      var fig = img.closest('figure'); if (fig) { fig.setAttribute('data-cap', img.getAttribute('data-replica-alt') || ''); heroCaption(); }
      return;
    }
    var art = img.closest('.art'); if (art && !art.querySelector('img.ph:not(.is-missing)')) art.classList.add('no-photo');
    var th = img.closest('.thumbs');
    if (th && !th.querySelector('img:not(.is-missing)')) th.classList.add('all-missing');
  };

  /* ---------- 아이콘 · 오브젝트 카드 ---------- */
  var ICON = {
    MAP: '<svg class="icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 11l11-4 14 5 11-4v30l-11 4-14-5-11 4z"/><path d="M17 7v30M31 12v30" stroke-dasharray="3 3"/><circle cx="24" cy="22" r="3"/></svg>',
    BOOK: '<svg class="icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M24 12c-5-4-12-4-18-2v28c6-2 13-2 18 2 5-4 12-4 18-2V10c-6-2-13-2-18 2z"/><path d="M24 12v28"/><path d="M11 17h7M11 22h7M30 17h7M30 22h7" stroke-linecap="round"/></svg>',
    PRINT: '<svg class="icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="9" y="6" width="30" height="36" rx="1"/><rect x="14" y="11" width="20" height="17"/><path d="M14 23l6-6 5 5 3-3 6 6" stroke-linecap="round"/><path d="M14 33h20M14 37h12" stroke-linecap="round"/></svg>',
    OBJECT: '<svg class="icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M19 6h10M20 6v6c-6 3-10 9-10 16 0 8 6 14 14 14s14-6 14-14c0-7-4-13-10-16V6"/><path d="M12 27c8 3 16 3 24 0" stroke-linecap="round"/></svg>'
  };
  function artHTML(it, opt) {
    opt = opt || {};
    var cat = CAT[it.cat] ? it.cat : 'OBJECT';
    var y = it.yearNum;
    var label = trim(it.title.replace(/[^\x20-\x7E가-힣·]/g, ' '), 42);
    var ph = opt.photo !== false && hasPhoto(it);
    return '<div class="art ' + cat + (ph ? ' has-photo' : '') + '"' + (opt.main ? ' data-main="1"' : ' aria-hidden="true"') + '>' +
      '<div class="sheet">' + ICON[cat] + '<span class="label">' + esc(label) + '</span></div>' +
      '<span class="no">No. ' + esc(it.no) + '</span>' +
      (ph ? photoTag(it.img[0], opt.w || 480, opt.main ? trim(it.title, 80) : '', 'ph', opt.eager) : '') +
      (opt.badge ? '<span class="cat-ov">' + esc(CAT[cat].ko) + '</span>' : '') +
      '<div class="stamp' + (y ? '' : ' nodate') + '"><b>' + (y ? y : '연도<br>미상') + '</b><small>YEAR</small></div></div>';
  }
  function blurb(it) {
    var c = CAT[it.cat] || CAT.OBJECT;
    return it.yearNum ? it.yearNum + c.blurb : '연도는 확인 중인 ' + c.short + '이에요';
  }
  function cardHTML(it, opt) {
    opt = opt || {};
    var c = CAT[it.cat] || CAT.OBJECT;
    return '<button type="button" class="card" data-no="' + esc(it.no) + '">' + artHTML(it, { badge: true, w: 480 }) +
      '<div class="card-body">' +
        '<div class="card-meta"><span class="chip-cat">' + esc(c.ko) + '</span>' +
          '<span class="chip-year">' + (it.yearNum ? it.yearNum + '년' : '연도 미상') + '</span>' +
          (opt.near ? '<span class="chip-near">이웃한 해</span>' : '') +
          (it.kor ? '<span class="chip-kor">한국 관련</span>' : '') + '</div>' +
        '<h3 title="' + esc(clean(it.title)) + '">' + esc(trim(it.title, 54)) + '</h3>' +
        (it.maker ? '<p class="maker" title="' + esc(clean(it.maker)) + '">' + esc(trim(it.maker, 40)) + '</p>' : '') +
        '<p class="blurb">' + esc(blurb(it)) + '</p>' +
        '<div class="card-foot"><span class="price"><small>예시 가격</small>' + priceText(it) + '</span><span class="more">이야기 보기 ›</span></div>' +
      '</div></button>';
  }

  /* ---------- HERO ---------- */
  function heroCaption() {
    var cap = $('#collageCap'); if (!cap) return;
    cap.textContent = '사진: ' + $$('#heroCollage figure').map(function (f) { return f.getAttribute('data-cap'); }).join(' · ');
  }
  (function hero() {
    function mapBy(f) { return MAPS.filter(function (m) { return m.file === f; })[0]; }
    function repCap(m) { return '영인본 · ' + m.ko + ' (' + m.yearLabel + ')'; }
    var rep1 = mapBy('05-kingdom-of-korea.jpg'), rep2 = mapBy('07-japan-korea-1794.jpg'), rep3 = mapBy('16-doseongdo.jpg');
    // 사진 있는 소장품 2점 (걸어 두기 좋은 한국 관련 지도·인쇄물, 입문가)
    var cands = dedupe(PHOTO.filter(function (it) { return (it.cat === 'MAP' || it.cat === 'PRINT') && it.kor && (it.tier === 'A' || it.tier === 'B') && it.yearNum; }))
      .sort(function (a, b) { return hash('hero' + a.no) - hash('hero' + b.no); });
    var p1 = cands.filter(function (it) { return it.cat === 'MAP'; })[0], p2 = cands.filter(function (it) { return it.cat === 'PRINT'; })[0] || cands[1];
    function repFrame(cls, m) { return '<figure class="frame ' + cls + '" data-cap="' + esc(repCap(m)) + '"><img src="../assets/img/' + esc(m.file) + '" alt="' + esc(m.ko) + '" loading="eager"></figure>'; }
    function photoFrame(cls, it, rp) {
      if (!it || !TP) return repFrame(cls, rp);
      var img = TP.tag(it.img[0], { w: 900, alt: trim(it.title, 60), eager: true })
        .replace('<img ', '<img data-replica="../assets/img/' + esc(rp.file) + '" data-replica-alt="' + esc(repCap(rp)) + '" ');
      return '<figure class="frame ' + cls + '" data-cap="' + esc('소장품 · ' + trim(it.title, 28) + ' (' + it.yearNum + ')') + '">' + img + '</figure>';
    }
    $('#heroCollage').innerHTML = repFrame('f2', rep1) + photoFrame('f1', p1, rep2) + photoFrame('f3', p2, rep3) +
      '<span class="tape"></span><p class="collage-cap" id="collageCap"></p>';
    heroCaption();
    var years = {};
    POOL.forEach(function (it) { if (it.yearNum >= YMIN && it.yearNum <= YMAX && (it.tier === 'A' || it.tier === 'B')) years[it.yearNum] = 1; });
    var rows = [];
    if (STATS) rows.push(['전체 소장 목록', fmt(STATS.total) + '점']);
    if (PSTATS && PSTATS.withPhoto) rows.push(['사진 있는 소장품', fmt(PSTATS.withPhoto) + '점']);
    else if (STATS) rows.push(['한국 관련', fmt(STATS.korea) + '점']);
    rows.push(['입문가 물건이 있는 해', Object.keys(years).length + '개 연도']);
    $('#heroStats').innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
  })();

  /* ---------- 태어난 해 찾기 ---------- */
  var yearInput = $('#yearInput'), yearRange = $('#yearRange');
  var countBy = {}, abBy = {}, anyBy = {};
  ITEMS.forEach(function (it) { if (it.yearNum) anyBy[it.yearNum] = 1; });
  POOL.forEach(function (it) {
    if (!it.yearNum) return;
    countBy[it.yearNum] = (countBy[it.yearNum] || 0) + 1;
    if (it.tier === 'A' || it.tier === 'B') abBy[it.yearNum] = 1;
  });
  (function histo() {
    var max = 1, y, html = '';
    for (y = YMIN; y <= YMAX; y++) max = Math.max(max, countBy[y] || 0);
    for (y = YMIN; y <= YMAX; y++) {
      var h = countBy[y] ? Math.max(8, Math.round(Math.sqrt(countBy[y] / max) * 100)) : 4;
      html += '<i data-y="' + y + '" class="' + (abBy[y] ? 'ab' : '') + '" style="height:' + h + '%"></i>';
    }
    $('#histo').innerHTML = html;
  })();

  function pickForYear(y) {
    var list = dedupe(POOL.filter(function (it) { return it.yearNum === y; }));
    if (!list.length) list = dedupe(ITEMS.filter(function (it) { return it.yearNum === y; }));   // 사진 있는 물건이 없는 해만
    list.sort(function (a, b) { return tierRank(a.tier) - tierRank(b.tier) || (hash(a.no) - hash(b.no)); });
    // A/B 우선, 그 안에서 분류가 겹치지 않게
    var out = [], usedCat = {};
    list.forEach(function (it) { if (out.length < 4 && tierRank(it.tier) <= 1 && !usedCat[it.cat]) { out.push(it); usedCat[it.cat] = 1; } });
    list.forEach(function (it) { if (out.length < 4 && out.indexOf(it) < 0) out.push(it); });
    return out;
  }
  function renderYear(y) {
    y = Math.max(YMIN, Math.min(YMAX, Math.round(y) || YDEF));
    yearInput.value = y; yearRange.value = y;
    yearRange.style.setProperty('--p', ((y - YMIN) / (YMAX - YMIN) * 100) + '%');
    $$('#histo i').forEach(function (b) { b.classList.toggle('on', +b.dataset.y === y); });

    var exact = pickForYear(y), shown = exact.slice(), nearYear = null, note;
    if (!exact.length) {
      for (var d = 1; d <= 90 && nearYear == null; d++) {
        if ((countBy[y - d] || anyBy[y - d]) && y - d >= 1900) nearYear = y - d;
        else if (countBy[y + d] || anyBy[y + d]) nearYear = y + d;
      }
      shown = nearYear ? pickForYear(nearYear) : [];
      note = '<b>' + y + '년</b> 물건은 아직 없어요 · <span class="near">가장 가까운 ' + nearYear + '년의 물건</span>을 보여 드려요';
    } else {
      note = '<b>' + y + '년</b>에 만들어진 진짜 물건 ' + exact.length + '점' + (countBy[y] > exact.length ? ' (사진 있는 그해 물건 ' + countBy[y] + '점 중)' : '');
    }
    // 4칸이 다 안 차면 바로 옆 해(±1~3년)로 채우고 표시한다
    var nearFill = [];
    if (exact.length && shown.length < 4) {
      for (var k = 1; k <= 3 && shown.length + nearFill.length < 4; k++) {
        [y - k, y + k].forEach(function (yy) {
          pickForYear(yy).forEach(function (it) {
            if (shown.length + nearFill.length < 4 && tierRank(it.tier) <= 2) nearFill.push(it);
          });
        });
      }
      if (nearFill.length) note += ' · 옆 해 물건 ' + nearFill.length + '점 함께';
    }
    $('#finderNote').innerHTML = note;
    $('#finderGrid').innerHTML = shown.map(function (it) { return cardHTML(it); }).join('') +
      nearFill.map(function (it) { return cardHTML(it, { near: true }); }).join('');
  }
  yearRange.addEventListener('input', function () { renderYear(+yearRange.value); });
  yearInput.addEventListener('change', function () { renderYear(+yearInput.value); });
  yearInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') renderYear(+yearInput.value); });
  yearInput.addEventListener('input', function () { var v = +yearInput.value; if (v >= YMIN && v <= YMAX) renderYear(v); });
  $$('.year-step').forEach(function (b) { b.addEventListener('click', function () { renderYear(+yearInput.value + (+b.dataset.step)); }); });
  renderYear(YDEF);

  /* ---------- 가격대 · 주제 칩 ---------- */
  var filter = { tier: null, topic: null };
  var TOPICS = [
    { k: 'MAP', ko: '옛 지도' }, { k: 'BOOK', ko: '고서·잡지' }, { k: 'PRINT', ko: '포스터·판화' },
    { k: 'OBJECT', ko: '소품' }, { k: 'kor', ko: '한국 관련' }
  ];
  function topicMatch(it, k) { return k === 'kor' ? !!it.kor : it.cat === k; }
  function count(fn) { return POOL.filter(fn).length; }
  $('#priceChips').innerHTML = ['A', 'B', 'C', 'D'].map(function (t) {
    return '<button type="button" class="pchip" data-tier="' + t + '" aria-pressed="false"><span><strong>' + TIER[t].label + '</strong><span class="d">' + TIER[t].desc + '</span></span>' +
      '<span class="cnt">' + fmt(count(function (it) { return it.tier === t; })) + '점</span></button>';
  }).join('');
  $('#topicChips').innerHTML = TOPICS.map(function (t) {
    return '<button type="button" class="tchip" data-topic="' + t.k + '" aria-pressed="false">' + t.ko + ' <em>' + (t.k === 'kor' ? '' : t.k + ' · ') + fmt(count(function (it) { return topicMatch(it, t.k); })) + '</em></button>';
  }).join('');
  $('#priceChips').addEventListener('click', function (e) {
    var b = e.target.closest('.pchip'); if (!b) return;
    filter.tier = filter.tier === b.dataset.tier ? null : b.dataset.tier; renderNew(true);
  });
  $('#topicChips').addEventListener('click', function (e) {
    var b = e.target.closest('.tchip'); if (!b) return;
    filter.topic = filter.topic === b.dataset.topic ? null : b.dataset.topic; renderNew(true);
  });

  /* ---------- 이번 주 새로 걸린 12점 ---------- */
  function pickTwelve(pool) {
    pool = dedupe(pool).sort(function (a, b) { return hash('wk1' + a.no) - hash('wk1' + b.no); });
    var buckets = {}, order = ['MAP', 'PRINT', 'BOOK', 'OBJECT'];
    pool.forEach(function (it) { (buckets[it.cat] = buckets[it.cat] || []).push(it); });
    var out = [], progressed = true;
    while (out.length < 12 && progressed) {
      progressed = false;
      order.forEach(function (c) { if (out.length < 12 && buckets[c] && buckets[c].length) { out.push(buckets[c].shift()); progressed = true; } });
    }
    return { list: out, total: pool.length };
  }
  function renderNew(scroll) {
    $$('.pchip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tier === filter.tier)); });
    $$('.tchip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.topic === filter.topic)); });
    var pool = POOL.filter(function (it) {
      if (filter.tier && it.tier !== filter.tier) return false;
      if (filter.topic && !topicMatch(it, filter.topic)) return false;
      if (!filter.tier && !filter.topic && !(it.yearNum && (it.tier === 'A' || it.tier === 'B'))) return false; // 기본: 입문가 + 연도 있는 물건
      return true;
    });
    var r = pickTwelve(pool);
    var tags = [];
    if (filter.tier) tags.push(TIER[filter.tier].label);
    if (filter.topic) tags.push(TOPICS.filter(function (t) { return t.k === filter.topic; })[0].ko);
    $('#filterState').innerHTML = tags.length
      ? '고른 조건: ' + tags.map(function (t) { return '<span class="fs-tag">' + esc(t) + '</span>'; }).join('') +
        ' · 해당 ' + fmt(r.total) + '점 중 ' + r.list.length + '점 <button type="button" class="linkbtn" id="clearFilter">조건 지우기</button>'
      : '30만 원 이하 입문가 물건 중에서 고른 12점이에요. 위의 가격대·주제를 누르면 바뀌어요.';
    var cf = $('#clearFilter'); if (cf) cf.addEventListener('click', function () { filter.tier = filter.topic = null; renderNew(false); });
    $('#newGrid').innerHTML = r.list.length ? r.list.map(function (it) { return cardHTML(it); }).join('')
      : '<div class="empty">이 조건에 맞는 물건이 샘플 목록에 없어요. 조건을 하나 지워 보세요.</div>';
    if (scroll) {
      var top = $('#new').getBoundingClientRect().top;
      if (top > window.innerHeight * 0.6 || top < -200) $('#new').scrollIntoView({ behavior: 'smooth' });
    }
  }
  renderNew(false);

  /* ---------- 선물 ---------- */
  (function gifts() {
    function first(fn) {
      return dedupe(POOL.filter(fn)).sort(function (a, b) { return hash('gift' + a.no) - hash('gift' + b.no); })[0];
    }
    var G = [
      { occ: '집들이', h: '거실 벽에 걸 옛 지도', p: '새 집 첫 벽에 진짜 옛 지도 한 장. 액자에 넣어 오래 걸어 둘 수 있어요.',
        it: first(function (it) { return it.cat === 'MAP' && (it.tier === 'B' || it.tier === 'A') && it.kor; }) },
      { occ: '졸업·입학', h: '그해에 나온 책 한 권', p: '입학한 해, 졸업하는 해에 나온 책·잡지를 연도로 찾아 선물해 보세요.',
        it: first(function (it) { return it.cat === 'BOOK' && it.tier === 'A' && it.yearNum >= 1960; }), year: true },
      { occ: '은사님께', h: '한국을 기록한 옛 인쇄물', p: '한국과 관련된 옛 인쇄물에 감사 메시지 카드를 곁들여 보내세요.',
        it: first(function (it) { return it.cat === 'PRINT' && it.kor && (it.tier === 'B' || it.tier === 'A') && it.yearNum; }) }
    ];
    $('#giftGrid').innerHTML = G.map(function (g) {
      return '<article class="gift-card">' + (g.it ? artHTML(g.it, { badge: true, w: 640 }) : '') + '<div class="gbody"><span class="occ">' + g.occ + '</span><h3>' + g.h + '</h3><p>' + g.p + '</p>' +
        '<div class="pick">추천 예시' + (g.it ? '<br><button type="button" data-no="' + esc(g.it.no) + '">' + esc(trim(g.it.title, 46)) + ' · ' + priceText(g.it) + ' ›</button>' : '') +
        (g.year ? '<br><button type="button" data-goyear="1">연도로 찾아보기 ›</button>' : '') + '</div></div></article>';
    }).join('');
    $('#giftGrid').addEventListener('click', function (e) {
      if (e.target.closest('[data-goyear]')) { $('#birth').scrollIntoView({ behavior: 'smooth' }); setTimeout(function () { yearInput.focus(); }, 500); }
    });
  })();

  /* ---------- 상품 상세 모달 ---------- */
  var modal = $('#itemModal');
  var giftWrapPending = false;
  function firstSentence(s, n) {
    s = clean(s);
    var m = s.match(/^.+?(다\.|요\.|[.!?。](\s|$))/);
    return trim(m ? m[0] : s, n || 130);
  }
  function story(it) {
    var c = CAT[it.cat] || CAT.OBJECT;
    var what = (it.desc && hasHangul(it.desc)) ? firstSentence(it.desc)
      : '“' + trim(it.title, 60) + '”' + (it.maker ? ' — ' + trim(it.maker, 40) : '') + '. ' + (it.yearNum ? it.yearNum + c.blurb : '연도는 확인 중인 ' + c.short + '이에요') + '.';
    var why = [];
    if (it.kor) why.push('제목이나 설명에 한국(조선)과 관련된 내용이 들어 있어요.');
    if (it.yearNum) why.push(it.yearNum + '년 무렵에 실제로 만들어진 물건을 직접 손에 쥘 수 있어요.');
    if (it.year && it.yearNum && clean(it.year) !== String(it.yearNum)) why.push('(목록에 적힌 연도: ' + clean(it.year) + ')');
    if (!why.length) why.push('TJKIM 소장 목록에 Item No. ' + it.no + '로 올라 있는 물건이에요.');
    return [['이게 뭐예요?', what], ['왜 특별해요?', why.join(' ')], ['어떻게 보관해요?', c.care]];
  }
  function galleryHTML(it) {
    var html = '<div class="gallery">' + artHTML(it, { main: true, w: 1000, eager: true, badge: true });
    if (hasPhoto(it) && it.img.length > 1) {
      html += '<div class="thumbs">' + it.img.map(function (id, i) {
        return '<button type="button" class="thumb' + (i ? '' : ' on') + '" data-pid="' + esc(id) + '" aria-label="사진 ' + (i + 1) + '">' +
          TP.tag(id, { w: 160, cls: 'tph' }) + '<span>' + (i + 1) + '</span></button>';
      }).join('') + '</div>';
    }
    if (hasPhoto(it)) html += '<p class="g-note">' + (it.nimg > it.img.length ? '사진 ' + it.nimg + '장 중 ' + it.img.length + '장 미리 보기 · ' : '') + '소장품 실물 사진</p>';
    return html + '</div>';
  }
  function bindGallery(it) {
    $$('#modalBody .thumb').forEach(function (b) {
      b.addEventListener('click', function () {
        var art = $('#modalBody .gallery .art');
        $$('#modalBody .thumb').forEach(function (x) { x.classList.toggle('on', x === b); });
        var old = art.querySelector('img.ph'); if (old) old.remove();
        art.classList.remove('no-photo');
        art.querySelector('.no').insertAdjacentHTML('afterend', TP.tag(b.dataset.pid, { w: 1000, cls: 'ph', eager: true, alt: trim(it.title, 80) }));
      });
    });
  }
  function openItem(no) {
    var it = byNo[no]; if (!it) return;
    var c = CAT[it.cat] || CAT.OBJECT;
    giftWrapPending = false;
    var st = story(it);
    $('#modalBody').innerHTML =
      '<div class="m-left">' + galleryHTML(it) +
        '<p class="cert-label">진품 보증서 미리 보기</p>' +
        '<div class="cert"><span class="sample">견본</span>' +
          '<div class="c-top"><div><div class="c-kicker">CERTIFICATE OF AUTHENTICITY</div><div class="c-title">TJKIM COLLECTION 진품 확인</div></div></div>' +
          '<dl><dt>Item No.</dt><dd>' + esc(it.no) + '</dd><dt>이름</dt><dd class="t">' + esc(trim(it.title, 48)) + '</dd>' +
          '<dt>연도</dt><dd class="t">' + esc(clean(it.year) || '미상') + '</dd><dt>분류</dt><dd class="t">' + esc(c.ko) + '</dd></dl>' +
          '<div class="c-sign"><span>수집가 서명</span><div class="seal">TJKIM<br>견본</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="m-right">' +
        '<div class="card-meta"><span class="chip-cat">' + esc(c.ko) + '</span><span class="chip-year">' + (it.yearNum ? it.yearNum + '년' : '연도 미상') + '</span>' + (it.kor ? '<span class="chip-kor">한국 관련</span>' : '') + '</div>' +
        '<h2 id="mTitle">' + esc(trim(it.title, 120)) + '</h2>' +
        (it.maker ? '<p class="m-maker">' + esc(clean(it.maker)) + '</p>' : '') +
        '<dl class="spec"><dt>Item No.</dt><dd>' + esc(it.no) + '</dd><dt>연도</dt><dd>' + esc(clean(it.year) || '미상') + '</dd>' +
          '<dt>크기</dt><dd>' + esc(clean(it.size) || '확인 중') + '</dd><dt>상태</dt><dd>' + esc(clean(it.cond) || '확인 중') + '</dd></dl>' +
        (it.desc ? '<p class="desc">' + esc(clean(it.desc)) + '</p>' : '') +
        '<div class="story"><h3>이야기 카드</h3><ol>' + st.map(function (s) { return '<li><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></li>'; }).join('') + '</ol>' +
          '<p class="auto">시안용으로 목록 정보에서 자동으로 만든 문장이에요. 실제 카드는 수집가가 씁니다.</p></div>' +
        '<div class="m-price"><span class="price"><small>예시 가격</small>' + priceText(it) + '</span><span class="price-note">가격은 시안용 예시입니다</span></div>' +
        '<div class="m-actions"><button type="button" class="btn btn-ghost" id="mGift">선물 포장 추가</button><button type="button" class="btn btn-primary" id="mAdd">장바구니 담기</button></div>' +
      '</div>';
    $('#mGift').addEventListener('click', function () {
      giftWrapPending = !giftWrapPending;
      this.classList.toggle('on', giftWrapPending);
      this.textContent = giftWrapPending ? '✓ 선물 포장 · 메시지 카드' : '선물 포장 추가';
      if (inCart(it.no)) { setGift(it.no, giftWrapPending); toast(giftWrapPending ? '선물 포장을 더했어요' : '선물 포장을 뺐어요'); }
    });
    $('#mAdd').addEventListener('click', function () { addToCart(it.no, giftWrapPending); modal.close(); });
    bindGallery(it);
    var ci = inCart(it.no);
    if (ci) { $('#mAdd').textContent = '장바구니에 있어요 · 열기'; giftWrapPending = !!ci.gift; if (ci.gift) { $('#mGift').classList.add('on'); $('#mGift').textContent = '✓ 선물 포장 · 메시지 카드'; } }
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-no]');
    if (t && !t.closest('.drawer')) openItem(t.dataset.no);
  });
  modal.addEventListener('click', function (e) {
    if (e.target === modal || e.target.closest('[data-close]')) modal.close();
  });

  /* ---------- 장바구니 (localStorage) ---------- */
  var KEY = 'tj005-cart';
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (c) { return byNo[c.no]; }); } catch (e) { cart = []; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} updateBadge(); }
  function inCart(no) { return cart.filter(function (c) { return c.no === no; })[0]; }
  function setGift(no, on) { var c = inCart(no); if (c) { c.gift = on; save(); renderDrawer(); } }
  function updateBadge() {
    var b = $('#cartCount'); b.textContent = cart.length;
    b.classList.add('bump'); setTimeout(function () { b.classList.remove('bump'); }, 200);
  }
  function addToCart(no, gift) {
    if (inCart(no)) { if (gift) setGift(no, true); openDrawer(); return; }
    cart.push({ no: no, gift: !!gift }); save();
    toast('장바구니에 담았어요' + (gift ? ' · 선물 포장 포함' : ''));
    openDrawer();
  }
  var drawer = $('#drawer'), overlay = $('#drawerOverlay');
  function openDrawer() { renderDrawer(); overlay.hidden = false; drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); $('#cartClose').focus(); }
  function closeDrawer() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); overlay.hidden = true; }
  $('#cartOpen').addEventListener('click', openDrawer);
  $('#cartClose').addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer(); });

  function renderDrawer(doneHTML) {
    var body = $('#drawerBody');
    if (doneHTML) { body.innerHTML = doneHTML; return; }
    if (!cart.length) {
      body.innerHTML = '<div class="drawer-empty"><p>장바구니가 비어 있어요.</p><p>내가 태어난 해의 물건부터 찾아볼까요?</p><a class="btn btn-ghost" href="#birth" id="goBirth">생일 연도 찾기</a></div>';
      $('#goBirth').addEventListener('click', closeDrawer);
      return;
    }
    var sum = 0, ask = 0, gifts = 0;
    var rows = cart.map(function (c) {
      var it = byNo[c.no], p = priceOf(it);
      if (p) sum += p; else ask++;
      if (c.gift) gifts++;
      return '<div class="ci">' + artHTML(it, { w: 160 }) + '<div><h4>' + esc(trim(it.title, 50)) + '</h4><p>' + (it.yearNum || '연도 미상') + ' · ' + esc((CAT[it.cat] || CAT.OBJECT).ko) + '</p>' +
        '<p><label><input type="checkbox" data-gift="' + esc(c.no) + '"' + (c.gift ? ' checked' : '') + '> <span class="' + (c.gift ? 'gift-on' : '') + '">선물 포장 · 메시지 카드</span></label></p>' +
        '<button type="button" class="rm" data-rm="' + esc(c.no) + '">빼기</button></div><span class="p">' + priceText(it) + '</span></div>';
    }).join('');
    body.innerHTML = rows +
      '<div class="sum"><div class="row"><span>담은 물건</span><span>' + cart.length + '점</span></div>' +
        (ask ? '<div class="row"><span>가격 문의 물건</span><span>' + ask + '점 (별도 안내)</span></div>' : '') +
        (gifts ? '<div class="row"><span>선물 포장</span><span>' + gifts + '점 (비용은 안내 예정)</span></div>' : '') +
        '<div class="row total"><span>소계</span><span>' + (sum ? '₩' + fmt(sum) + '~' : '가격 문의') + '</span></div>' +
        '<p class="price-note" style="margin-top:8px">가격은 시안용 예시입니다</p></div>' +
      '<form class="order-form" id="orderForm" novalidate><h3>주문서 (계좌이체)</h3>' +
        '<label>이름<input name="name" required autocomplete="name" placeholder="홍길동"></label>' +
        '<label>연락처<input name="tel" required inputmode="tel" autocomplete="tel" placeholder="010-0000-0000"></label>' +
        '<label>입금자명<input name="payer" required placeholder="입금하실 분 이름"></label>' +
        '<p class="fine">시안 화면이에요. 실제 주문·결제·전송은 이루어지지 않습니다.</p>' +
        '<button class="btn btn-primary" type="submit">주문서 보내기</button></form>';
    $$('[data-rm]', body).forEach(function (b) { b.addEventListener('click', function () { cart = cart.filter(function (c) { return c.no !== b.dataset.rm; }); save(); renderDrawer(); }); });
    $$('[data-gift]', body).forEach(function (b) { b.addEventListener('change', function () { setGift(b.dataset.gift, b.checked); }); });
    $('#orderForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, bad = null;
      ['name', 'tel', 'payer'].forEach(function (n) { var v = clean(f[n].value); f[n].style.borderColor = v ? '' : '#E8703A'; if (!v && !bad) bad = f[n]; });
      if (!bad && !/^[0-9\-+\s]{9,}$/.test(f.tel.value.trim())) { bad = f.tel; f.tel.style.borderColor = '#E8703A'; }
      if (bad) { bad.focus(); toast('이름 · 연락처 · 입금자명을 확인해 주세요'); return; }
      var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var id = 'TJ005-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + String(hash(cart.map(function (c) { return c.no; }).join() + d.getTime()) % 10000).padStart(4, '0');
      var n = cart.length, name = clean(f.name.value);
      cart = []; save();
      renderDrawer('<div class="done"><div class="ok">✓</div><h3>주문서가 접수되었어요 (시안)</h3>' +
        '<p>' + esc(name) + '님, 물건 ' + n + '점의 주문서를 받았어요.</p><p>주문 번호 <code>' + id + '</code></p>' +
        '<p>실제 서비스에서는 입금 계좌와 확정 금액을 문자로 안내해요.</p>' +
        '<p class="price-note" style="margin-top:10px">시안: 실제 주문·결제는 이루어지지 않았습니다</p>' +
        '<p style="margin-top:16px"><button type="button" class="btn btn-ghost" id="doneClose">계속 둘러보기</button></p></div>');
      $('#doneClose').addEventListener('click', closeDrawer);
    });
  }
  updateBadge();

  /* ---------- 소식 메일 · 토스트 ---------- */
  $('#newsForm').addEventListener('submit', function (e) { e.preventDefault(); $('#newsDone').hidden = false; e.target.querySelector('input').value = ''; });
  var tt;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 2200); }
})();
