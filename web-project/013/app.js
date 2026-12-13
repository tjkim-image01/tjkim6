/* 기획안 013 · 기관 컬렉션 제안실 — 샘플 동작
   데이터: window.TJ_PHOTO_ITEMS (읽기만). 바구니 · 입력값은 localStorage 에만 저장, 전송 없음. */
(function () {
  'use strict';

  var RAW = window.TJ_PHOTO_ITEMS || [];
  var P = window.TJPhoto;
  var LS_BASKET = 'tj013.basket', LS_FORM = 'tj013.form';

  /* ---------- 데이터 준비 ---------- */
  // 같은 자료번호가 두 번 나오는 행이 있어 화면용 key 를 따로 만든다
  var seen = {};
  var ITEMS = RAW.map(function (x, i) {
    var k = x.no || ('item' + i);
    seen[k] = (seen[k] || 0) + 1;
    var key = seen[k] > 1 ? k + '~' + seen[k] : k;
    return Object.assign({}, x, { key: key, hay: (x.title + ' ' + (x.desc || '') + ' ' + (x.maker || '')).toLowerCase() });
  });
  var BY_KEY = {};
  ITEMS.forEach(function (x) { BY_KEY[x.key] = x; });

  var CAT = { MAP: '지도', PRINT: '판화 · 인쇄물', BOOK: '고서 · 도서', OBJECT: '물건' };
  var CAT_SHORT = { MAP: '지도', PRINT: '판화', BOOK: '고서', OBJECT: '물건' };
  var TIER_RANK = { A: 1, B: 2, C: 3, D: 4 };
  // 가격대 등급 → 원화 범위 (예시, 1달러 = 1,400원 가정, 만 원 단위)
  var TIER_KRW = { A: [3, 14], B: [14, 70], C: [70, 280], D: [280, null] };
  var TIER_LABEL = { A: '10만 원대 이하', B: '14만~70만 원', C: '70만~280만 원', D: '280만 원 이상' };

  var KOREA = /cor[eé]e|corea|korea|kau-?li|조선|한국|朝鮮|韓國|대한/i;
  var THEMES = [
    { id: 'all', name: '전체 주제', test: function () { return true; } },
    { id: 'westmap', name: '서양 고지도 속 코레아', test: function (x) {
      return x.cat === 'MAP' && KOREA.test(x.hay) && !/reproduction|영인/i.test(x.title) && /^[A-Za-z"'‘(]/.test(x.title.trim());
    } },
    { id: 'sea', name: '바다 이름이 적힌 지도', test: function (x) {
      return x.cat === 'MAP' && /sea of korea|corean sea|mer de cor|east sea|동해|sea of japan|mer du japon|조선해/i.test(x.hay);
    } },
    { id: 'print', name: '판화 · 신문 삽화', test: function (x) {
      return x.cat === 'PRINT' && /ukio|ukiyo|woodblock|목판|engrav|lith|판화|wood ?cut|journal|illustr|graphic|news/i.test(x.hay);
    } },
    { id: 'travel', name: '서양인의 여행기 · 견문록', test: function (x) {
      return x.cat === 'BOOK' && x.yearNum && x.yearNum < 1946 &&
        /travel|journey|voyage|reise|sommerreise|hermit|land of|morgen|narrative|sketch|en cor[ée]e|souvenir|impressions|day in and day out/i.test(x.title) &&
        (KOREA.test(x.hay) || /morgen/i.test(x.title)) && !/guatemala/i.test(x.title);
    } },
    { id: 'mission', name: '선교 기록', test: function (x) { return /mission|선교|catholic|church|martyr|천주교/i.test(x.hay); } },
    { id: 'war', name: '전쟁 기록 (청일 · 러일 · 한국전쟁)', test: function (x) { return /war|전쟁|russo|sino|청일|러일|division|marines|삐라|전단/i.test(x.hay); } },
    { id: 'postcard', name: '그림엽서', test: function (x) { return /postcard|엽서/i.test(x.title); } },
    { id: 'topo', name: '근대 지형도 · 시가지도', test: function (x) {
      return x.cat === 'MAP' && /측도|지형도|시가|만분|地形|안내|시가지|市街|부관내도/i.test(x.title);
    } }
  ];
  var THEME = {};
  THEMES.forEach(function (t) { THEME[t.id] = t; });

  var REGIONS = {
    '서울': ['서울', 'seoul', '경성', '한양', 'keijo', 'keizyo', '京城', '漢陽', '도성'],
    '부산': ['부산', 'pusan', 'fusan', 'busan', '釜山'],
    '인천': ['인천', 'chemulpo', '제물포', '仁川', 'jinsen'],
    '제주': ['제주', 'quelpa', 'cheju', 'jeju', 'saishu', '濟州'],
    '평양': ['평양', 'ping-yang', 'pyeng', 'pyong', '平壤', '平壌', 'heijo'],
    '울릉 · 독도': ['울릉', '독도', 'dagelet', 'ullung', 'liancourt', 'argonaut'],
    '원산': ['원산', 'wonsan', 'gensan', '元山', 'lazareff'],
    '강화': ['강화', 'kanghwa', 'kang-hoa', '江華']
  };

  var PERIODS = [
    { id: 'all', name: '전체', test: function () { return true; } },
    { id: 'p1', name: '~1875 개항 이전', test: function (x) { return x.yearNum && x.yearNum <= 1875; } },
    { id: 'p2', name: '1876~1910 개항기', test: function (x) { return x.yearNum >= 1876 && x.yearNum <= 1910; } },
    { id: 'p3', name: '1911~1945', test: function (x) { return x.yearNum >= 1911 && x.yearNum <= 1945; } },
    { id: 'p4', name: '1946~1960', test: function (x) { return x.yearNum >= 1946 && x.yearNum <= 1960; } },
    { id: 'p5', name: '1961~', test: function (x) { return x.yearNum >= 1961; } },
    { id: 'unk', name: '연도 미상', test: function (x) { return !x.yearNum; } }
  ];
  var PERIOD = {};
  PERIODS.forEach(function (p) { PERIOD[p.id] = p; });

  var SETS = [
    { id: 's1', name: '서양 고지도 속 코레아', sub: '개항 이전 서양에서 만든 지도',
      note: '1875년 이전 지도 가운데 제목 · 설명에 Corea · Coree · Korea 등이 나오는 원본 (영인본 제외)',
      f: { theme: 'westmap', period: 'p1', cats: ['MAP'] } },
    { id: 's2', name: '우리 지역이 나오는 옛 지도 · 서울 편', sub: '서울 · 경성 · 한양이 적힌 지도',
      note: '지역 낱말 "서울" (경성 · 한양 · Seoul · 京城 포함)로 거른 지도. 다른 지역도 같은 방식으로 만들 수 있어요',
      f: { region: '서울', cats: ['MAP'] } },
    { id: 's3', name: '개항기 조선을 그린 판화', sub: '1876~1910 판화 · 신문 삽화',
      note: '우키요에 목판화, 서양 신문의 석판 · 목판 삽화 등 개항기 인쇄 그림',
      f: { theme: 'print', period: 'p2', cats: ['PRINT'] } },
    { id: 's4', name: '서양인이 쓴 한국 여행기', sub: '1945년 이전 여행기 · 견문록',
      note: '제목에 여행 · 항해 · 견문이 들어간 1945년 이전 서양 책 (한국 관련)',
      f: { theme: 'travel', cats: ['BOOK'] } },
    { id: 's5', name: '바다 이름이 적힌 지도', sub: 'Sea of Korea · Mer de Corée · 동해',
      note: '지도 설명에 바다 이름 표기가 적힌 자료. 지도에 쓰인 글자를 그대로 보여 주는 세트',
      f: { theme: 'sea', cats: ['MAP'] } },
    { id: 's6', name: '선교 기록 속의 한국', sub: '선교 지도 · 책 · 간행물',
      note: '선교회 지도첩, 선교 간행물, 순교 기록 등 선교와 관련된 자료',
      f: { theme: 'mission' } },
    { id: 's7', name: '한국전쟁 전후 1946~1960', sub: '전쟁 지도 · 전단 · 부대사',
      note: '1946~1960년 자료 가운데 전쟁과 관련된 지도 · 인쇄물 · 책',
      f: { theme: 'war', period: 'p4' } },
    { id: 's8', name: '그림엽서로 본 도시와 풍속', sub: '박람회 · 도시 · 풍속 엽서',
      note: '그림엽서 묶음 (세트 엽서 포함). 지역 · 풍속 전시 보조 자료',
      f: { theme: 'postcard' } }
  ];

  /* ---------- 도우미 ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).normalize('NFC').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
  function yearText(x) { return x.yearNum ? String(x.yearNum) : (x.year || '연도 미상'); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 동작 */ } }

  function regionTerms(q) {
    q = (q || '').trim().toLowerCase();
    if (!q) return null;
    var terms = [q];
    Object.keys(REGIONS).forEach(function (name) {
      var list = REGIONS[name];
      if (name.toLowerCase().indexOf(q) >= 0 || list.some(function (t) { return t.toLowerCase() === q; })) {
        terms = terms.concat(list.map(function (t) { return t.toLowerCase(); }));
      }
    });
    return terms;
  }

  function filterItems(f) {
    var th = THEME[f.theme || 'all'] || THEME.all;
    var pe = PERIOD[f.period || 'all'] || PERIOD.all;
    var cats = f.cats && f.cats.length ? f.cats : null;
    var terms = regionTerms(f.region);
    return ITEMS.filter(function (x) {
      if (cats && cats.indexOf(x.cat) < 0) return false;
      if (f.kor && !x.kor) return false;
      if (!pe.test(x)) return false;
      if (!th.test(x)) return false;
      if (terms && !terms.some(function (t) { return x.hay.indexOf(t) >= 0; })) return false;
      return true;
    });
  }

  function sortItems(arr, how) {
    var a = arr.slice();
    var y = function (x) { return x.yearNum || 9999; };
    if (how === 'yearDesc') a.sort(function (p, q) { return (q.yearNum || 0) - (p.yearNum || 0); });
    else if (how === 'tierDesc') a.sort(function (p, q) { return (TIER_RANK[q.tier] || 0) - (TIER_RANK[p.tier] || 0) || y(p) - y(q); });
    else if (how === 'title') a.sort(function (p, q) { return p.title.localeCompare(q.title); });
    else a.sort(function (p, q) { return y(p) - y(q); });
    return a;
  }

  // 대표 12점: 한글 설명 · 높은 등급 우선, 같은 제목은 한 번만, 연도순으로 정리
  function pickRep(list, n) {
    var titles = {};
    var a = list.slice().sort(function (p, q) {
      return (q.kor - p.kor) || (TIER_RANK[q.tier] || 0) - (TIER_RANK[p.tier] || 0) || (p.yearNum || 9999) - (q.yearNum || 9999);
    }).filter(function (x) {
      var t = x.title.slice(0, 40);
      if (titles[t]) return false;
      titles[t] = 1; return true;
    }).slice(0, n || 12);
    return sortItems(a, 'year');
  }

  function shortDesc(x, max) {
    max = max || 150;
    var d = (x.desc || '').replace(/\s+/g, ' ').trim();
    if (!d) return '';
    if (d.length <= max) return d;
    var cut = d.slice(0, max);
    var dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('다.'));
    if (dot > max * 0.5) return cut.slice(0, dot + (cut.charAt(dot) === '다' ? 2 : 1));
    return cut.replace(/\s+\S*$/, '') + ' …';
  }

  function budget(list) {
    var lo = 0, hi = 0, d = 0, unk = 0, tiers = { A: 0, B: 0, C: 0, D: 0 };
    list.forEach(function (x) {
      if (!x.tier || !TIER_KRW[x.tier]) { unk++; return; }
      tiers[x.tier]++;
      var r = TIER_KRW[x.tier];
      lo += r[0];
      if (r[1] == null) d++; else hi += r[1];
    });
    return { lo: lo, hi: hi + d * 280, d: d, unk: unk, tiers: tiers };
  }
  function manwon(n) {
    if (n >= 10000) {
      var eok = Math.floor(n / 10000), rest = n % 10000;
      return eok + '억' + (rest ? ' ' + fmt(rest) + '만' : '') + ' 원';
    }
    return fmt(n) + '만 원';
  }
  function budgetText(b) {
    if (!b.lo && !b.d) return '—';
    var s = '약 ' + manwon(b.lo) + ' ~ ' + manwon(b.hi);
    if (b.d) s += ' 이상';
    return s;
  }

  function catCounts(list) {
    var c = {};
    list.forEach(function (x) { c[x.cat] = (c[x.cat] || 0) + 1; });
    return c;
  }
  function yearSpan(list) {
    var ys = list.map(function (x) { return x.yearNum; }).filter(Boolean);
    if (!ys.length) return '연도 미상';
    var a = Math.min.apply(null, ys), b = Math.max.apply(null, ys);
    return a === b ? a + '년' : a + '~' + b + '년';
  }

  /* ---------- 사진 (실패하면 글자 카드) ---------- */
  P.onMissing = function (img) {
    var box = img.closest('.ph');
    if (box) box.classList.add('missing');
  };
  function photo(x, w, cls, eager) {
    var id = x.img && x.img[0];
    var fb = '<span class="ph-fb" aria-hidden="true"><b>' + esc(CAT_SHORT[x.cat] || '자료') + '</b><span class="mono">' + esc(yearText(x)) + '</span><small>사진 준비 중</small></span>';
    if (!id) return '<span class="ph missing ' + (cls || '') + '">' + fb + '</span>';
    return '<span class="ph ' + (cls || '') + '">' + P.tag(id, { w: w || 400, alt: '', eager: eager }) + fb + '</span>';
  }

  /* ---------- 바구니 ---------- */
  var basket = load(LS_BASKET, []).filter(function (k) { return BY_KEY[k]; });
  function inBasket(k) { return basket.indexOf(k) >= 0; }
  function addKeys(keys) {
    var n = 0;
    keys.forEach(function (k) { if (!inBasket(k)) { basket.push(k); n++; } });
    changed();
    return n;
  }
  function toggle(k) {
    var i = basket.indexOf(k);
    if (i >= 0) basket.splice(i, 1); else basket.push(k);
    changed();
  }
  function changed() {
    save(LS_BASKET, basket);
    renderBasket();
    syncButtons();
    renderDoc();
    renderSetButtons();
  }
  function basketItems() { return sortItems(basket.map(function (k) { return BY_KEY[k]; }).filter(Boolean), 'year'); }

  function syncButtons() {
    $$('[data-basket-count]').forEach(function (el) { el.textContent = basket.length; });
    $$('.add-btn[data-key]').forEach(function (b) {
      var on = inBasket(b.dataset.key);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? '담김 ✓' : '+ 담기';
      var card = b.closest('.item');
      if (card) card.classList.toggle('is-in', on);
    });
    var fb = $('#floatBasket');
    if (fb) fb.classList.toggle('has', basket.length > 0);
  }

  function renderBasket() {
    var list = basketItems();
    var ul = $('#basketList'), sum = $('#basketSummary');
    if (!list.length) {
      sum.innerHTML = '<p class="empty">아직 비어 있어요. 준비된 세트를 담거나 왼쪽 결과에서 <b>+ 담기</b>를 누르세요.</p>';
      ul.innerHTML = '';
      return;
    }
    var b = budget(list), c = catCounts(list);
    var bar = ['A', 'B', 'C', 'D'].map(function (t) {
      var n = b.tiers[t]; if (!n) return '';
      return '<span class="tb tb-' + t + '" style="flex:' + n + '" title="등급 ' + t + ' ' + n + '점">' + t + '</span>';
    }).join('');
    sum.innerHTML =
      '<dl class="mini-dl">' +
        '<div><dt>구성</dt><dd>' + Object.keys(CAT).filter(function (k) { return c[k]; }).map(function (k) { return CAT_SHORT[k] + ' ' + c[k]; }).join(' · ') + '</dd></div>' +
        '<div><dt>시대</dt><dd>' + yearSpan(list) + '</dd></div>' +
        '<div><dt>예산 범위 <span class="tag-ex">예시</span></dt><dd class="mono budget">' + budgetText(b) + '</dd></div>' +
      '</dl>' +
      '<div class="tier-bar" aria-label="가격대 등급 분포">' + bar + '</div>';
    ul.innerHTML = list.map(function (x) {
      return '<li>' + photo(x, 120, 'ph-s') +
        '<span class="bl-text"><span class="bl-title">' + esc(x.title) + '</span><span class="bl-meta mono">' + esc(yearText(x)) + ' · ' + esc(CAT_SHORT[x.cat]) + ' · ' + (x.tier || '-') + '</span></span>' +
        '<button type="button" class="bl-del" data-del="' + esc(x.key) + '" aria-label="바구니에서 빼기: ' + esc(x.title.slice(0, 40)) + '">×</button></li>';
    }).join('');
  }

  /* ---------- 준비된 세트 ---------- */
  var SET_DATA = SETS.map(function (s) {
    var list = sortItems(filterItems(s.f), 'year');
    return { s: s, list: list, rep: pickRep(list, 12) };
  });

  function renderSets() {
    $('#setGrid').innerHTML = SET_DATA.map(function (d, i) {
      var s = d.s, list = d.list, b = budget(d.list), c = catCounts(list);
      var mosaic = d.rep.slice(0, 4).map(function (x) { return photo(x, 360); }).join('');
      var tiers = ['A', 'B', 'C', 'D'].map(function (t) {
        return b.tiers[t] ? '<span class="tb tb-' + t + '" style="flex:' + b.tiers[t] + '">' + t + '</span>' : '';
      }).join('');
      return '<article class="set-card">' +
        '<div class="set-mosaic" aria-hidden="true">' + mosaic + '</div>' +
        '<div class="set-body">' +
          '<p class="set-no mono">SET ' + String(i + 1).padStart(2, '0') + '</p>' +
          '<h3>' + esc(s.name) + '</h3>' +
          '<p class="set-sub">' + esc(s.sub) + '</p>' +
          '<p class="set-count"><b class="mono">' + list.length + '</b>점 <span>· ' + yearSpan(list) + '</span></p>' +
          '<p class="set-cats">' + Object.keys(CAT).filter(function (k) { return c[k]; }).map(function (k) { return '<span>' + CAT_SHORT[k] + ' ' + c[k] + '</span>'; }).join('') + '</p>' +
          '<div class="tier-bar" title="가격대 등급 분포">' + tiers + '</div>' +
          '<p class="set-note">' + esc(s.note) + '</p>' +
          '<div class="set-actions">' +
            '<button type="button" class="btn btn-small btn-ghost" data-view-set="' + s.id + '">목록 보기</button>' +
            '<button type="button" class="btn btn-small" data-add-rep="' + s.id + '">대표 ' + d.rep.length + '점 담기</button>' +
            '<button type="button" class="btn btn-small btn-primary" data-add-set="' + s.id + '">전체 담기</button>' +
          '</div>' +
        '</div></article>';
    }).join('');
    renderSetButtons();
  }
  function renderSetButtons() {
    SET_DATA.forEach(function (d) {
      var all = d.list.every(function (x) { return inBasket(x.key); });
      var rep = d.rep.every(function (x) { return inBasket(x.key); });
      var a = $('[data-add-set="' + d.s.id + '"]'), r = $('[data-add-rep="' + d.s.id + '"]');
      if (a) { a.textContent = all ? '모두 담김 ✓' : '전체 ' + d.list.length + '점 담기'; a.disabled = all; }
      if (r) { r.textContent = rep ? '대표 담김 ✓' : '대표 ' + d.rep.length + '점 담기'; r.disabled = rep; }
    });
  }

  /* ---------- 세트 빌더 ---------- */
  var F = { theme: 'all', region: '', period: 'all', cats: [], kor: false, sort: 'year' };
  var PAGE = window.matchMedia && window.matchMedia('(max-width: 860px)').matches ? 12 : 24;
  var shown = PAGE, current = [];

  function buildFilters() {
    $('#fTheme').innerHTML = THEMES.map(function (t) {
      var n = t.id === 'all' ? ITEMS.length : ITEMS.filter(t.test).length;
      return '<option value="' + t.id + '">' + esc(t.name) + ' (' + n + ')</option>';
    }).join('');
    $('#regionChips').innerHTML = Object.keys(REGIONS).map(function (r) {
      return '<button type="button" class="chip" data-region="' + esc(r) + '" aria-pressed="false">' + esc(r) + '</button>';
    }).join('');
    $('#fPeriod').innerHTML = PERIODS.map(function (p, i) {
      return '<label class="seg-opt"><input type="radio" name="period" value="' + p.id + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(p.name) + '</span></label>';
    }).join('');
    var cc = catCounts(ITEMS);
    $('#fCat').innerHTML = Object.keys(CAT).map(function (k) {
      return '<label class="check"><input type="checkbox" value="' + k + '"> ' + CAT[k] + ' <small class="mono">' + (cc[k] || 0) + '</small></label>';
    }).join('');
  }

  function readFilters() {
    F.theme = $('#fTheme').value;
    F.region = $('#fRegion').value;
    var p = $('#fPeriod input:checked'); F.period = p ? p.value : 'all';
    F.cats = $$('#fCat input:checked').map(function (i) { return i.value; });
    F.kor = $('#fKor').checked;
    F.sort = $('#fSort').value;
  }
  function writeFilters() {
    $('#fTheme').value = F.theme || 'all';
    $('#fRegion').value = F.region || '';
    $$('#fPeriod input').forEach(function (i) { i.checked = i.value === (F.period || 'all'); });
    $$('#fCat input').forEach(function (i) { i.checked = (F.cats || []).indexOf(i.value) >= 0; });
    $('#fKor').checked = !!F.kor;
    $('#fSort').value = F.sort || 'year';
  }

  function itemCard(x) {
    var on = inBasket(x.key);
    return '<article class="item' + (on ? ' is-in' : '') + '">' +
      '<button type="button" class="item-photo" data-open="' + esc(x.key) + '" aria-label="자세히 보기: ' + esc(x.title.slice(0, 60)) + '">' + photo(x, 400) + '</button>' +
      '<div class="item-body">' +
        '<p class="item-meta"><span class="cat cat-' + x.cat + '">' + CAT_SHORT[x.cat] + '</span><span class="mono">' + esc(yearText(x)) + '</span>' +
          (x.tier ? '<span class="tier tier-' + x.tier + '" title="가격대 등급 (예시)">' + x.tier + '</span>' : '') +
          (x.kor ? '<span class="kor">한글 설명</span>' : '') + '</p>' +
        '<h4 class="item-title">' + esc(x.title) + '</h4>' +
        (x.maker ? '<p class="item-maker">' + esc(x.maker) + '</p>' : '') +
      '</div>' +
      '<button type="button" class="add-btn" data-key="' + esc(x.key) + '" aria-pressed="' + on + '">' + (on ? '담김 ✓' : '+ 담기') + '</button>' +
    '</article>';
  }

  function renderResults(keepShown) {
    readFilters();
    current = sortItems(filterItems(F), F.sort);
    if (!keepShown) shown = PAGE;
    var grid = $('#itemGrid');
    if (!current.length) {
      grid.innerHTML = '<p class="empty empty-wide">조건에 맞는 자료가 없어요. 지역 낱말이나 시대를 넓혀 보세요.</p>';
    } else {
      grid.innerHTML = current.slice(0, shown).map(itemCard).join('');
    }
    var parts = [];
    if (F.theme !== 'all') parts.push(THEME[F.theme].name);
    if (F.region) parts.push('"' + F.region.trim() + '"');
    if (F.period !== 'all') parts.push(PERIOD[F.period].name);
    if (F.cats.length) parts.push(F.cats.map(function (c) { return CAT_SHORT[c]; }).join(' · '));
    if (F.kor) parts.push('한글 설명');
    $('#resultInfo').innerHTML = '<b class="mono">' + fmt(current.length) + '</b>점' + (parts.length ? ' <span class="crumbs">' + parts.map(esc).join(' / ') + '</span>' : ' <span class="crumbs">조건 없음 — 전체</span>') +
      (current.length > shown ? ' <span class="muted">· ' + Math.min(shown, current.length) + '점 표시 중</span>' : '');
    $('#moreBtn').hidden = current.length <= shown;
    var notIn = current.filter(function (x) { return !inBasket(x.key); }).length;
    var add = $('#addAllShown');
    add.textContent = notIn ? '걸러진 ' + fmt(notIn) + '점 모두 담기' : '모두 담겨 있어요';
    add.disabled = !notIn || notIn > 200;
    if (notIn > 200) add.textContent = '200점이 넘으면 조건을 더 좁혀 주세요';
    $$('#regionChips .chip').forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.region === F.region.trim() ? 'true' : 'false'); });
  }

  function applySet(id) {
    var s = SETS.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    F = Object.assign({ theme: 'all', region: '', period: 'all', cats: [], kor: false, sort: 'year' }, s.f);
    writeFilters();
    renderResults();
    document.getElementById('builder').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- 자세히 보기 ---------- */
  var dlg = $('#itemDialog');
  function openItem(k) {
    var x = BY_KEY[k]; if (!x) return;
    var thumbs = (x.img || []).slice(0, 4).map(function (id, i) {
      return '<span class="ph">' + P.tag(id, { w: i ? 240 : 900, alt: '', eager: true }) + '<span class="ph-fb" aria-hidden="true"><b>' + esc(CAT_SHORT[x.cat]) + '</b><small>사진 준비 중</small></span></span>';
    });
    var rows = [['자료번호', x.no], ['분류', CAT[x.cat]], ['제작', x.maker], ['연도', yearText(x)], ['크기', x.size], ['상태', x.cond],
      ['가격대 등급', x.tier ? x.tier + ' — ' + TIER_LABEL[x.tier] + ' (예시)' : '미정']];
    $('#dlgBody').innerHTML =
      '<div class="dlg-photos"><div class="dlg-main">' + (thumbs[0] || photo(x, 900)) + '</div>' +
        (thumbs.length > 1 ? '<div class="dlg-thumbs">' + thumbs.slice(1).join('') + '</div>' : '') + '</div>' +
      '<div class="dlg-info">' +
        '<p class="item-meta"><span class="cat cat-' + x.cat + '">' + CAT_SHORT[x.cat] + '</span><span class="mono">' + esc(yearText(x)) + '</span></p>' +
        '<h3 id="dlgTitle">' + esc(x.title) + '</h3>' +
        '<dl class="dlg-dl">' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
        (x.desc ? '<p class="dlg-desc">' + esc(x.desc) + (x.desc.length >= 395 ? ' …' : '') + '</p>' : '<p class="dlg-desc muted">데이터에 설명 원문이 없어요. 제안서에는 제작 · 연도 · 크기만 들어가요.</p>') +
        '<button type="button" class="btn btn-primary add-btn" data-key="' + esc(x.key) + '" aria-pressed="' + inBasket(x.key) + '">' + (inBasket(x.key) ? '담김 ✓' : '+ 담기') + '</button>' +
      '</div>';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  /* ---------- 제안서 ---------- */
  var form = load(LS_FORM, {});
  var FORM_IDS = ['pType', 'pOrg', 'pTitle', 'pUse', 'pWhen'];
  function readForm() {
    FORM_IDS.forEach(function (id) { form[id] = $('#' + id).value; });
    save(LS_FORM, form);
  }
  function writeForm() {
    FORM_IDS.forEach(function (id) { if (form[id] != null) $('#' + id).value = form[id]; });
  }

  var PROCESS = [
    { t: '상담 · 세트 확정', w: '1~2주', d: '제안서를 바탕으로 점수와 구성을 맞춰요. 필요하면 실물 열람 일정을 잡아요.',
      docs: ['구입 제안서 (이 문서)', '자료 목록 엑셀', '고화질 사진'] },
    { t: '구입 심의', w: '기관 일정', d: '기관 안의 자료 수집 심의에 올려요. 수집 목적과 자료 가치를 설명하는 서류가 필요해요.',
      docs: ['자료 해제 (설명서)', '상태 보고서', '가격 근거 자료'] },
    { t: '감정평가', w: '2~4주', d: '외부 평가위원이 실물을 보고 금액을 평가해요. 평가액이 제안가와 다르면 다시 협의해요.',
      docs: ['실물 제공 (방문 · 반입)', '제작 정보 · 출처 기록', '판본 · 상태 비교 자료'] },
    { t: '계약', w: '1~2주', d: '기관의 계약 방식(수의계약 · 공개 구입 등)에 맞춰 서류를 내요.',
      docs: ['견적서', '사업자등록증 · 매매업 신고증', '기관 양식 서류'] },
    { t: '납품 · 등록', w: '1~2주', d: '포장 · 운송 · 검수 뒤 소장품 등록에 쓸 자료를 함께 넘겨요.',
      docs: ['납품서 · 물품 명세', '납품 시점 상태 보고서', '사진 원본 · 등록용 데이터', '세금계산서'] }
  ];
  var DOCS = [
    ['구입 제안서', '표지 · 자료 목록 · 예산 범위 · 절차', '상담'],
    ['자료 해제', '자료마다 제작 · 연도 · 크기 · 설명 (데이터 원문 기준)', '구입 심의'],
    ['상태 보고서', '얼룩 · 접힘 · 보수 흔적 등 사진과 함께', '심의 · 납품'],
    ['출처 기록', '제작 정보와 입수 시기. 구매처 · 구입가는 적지 않음', '감정평가'],
    ['견적서 · 계약 서류', '사업자등록증, 매매업 신고증 (확인 필요), 기관 양식', '계약'],
    ['납품 자료', '물품 명세, 사진 원본, 소장품 등록용 엑셀', '납품']
  ];

  function renderDoc() {
    var list = basketItems();
    var example = false;
    if (!list.length) { list = SET_DATA[2].rep; example = true; }
    var org = (form.pOrg || '').trim() || '예: ○○시립박물관';
    var title = (form.pTitle || '').trim() || (example ? SET_DATA[2].s.name : '소장품 일괄 구입 제안');
    var use = form.pUse || '기획전시', type = form.pType || '박물관', when = form.pWhen || '올해 안';
    var b = budget(list), c = catCounts(list);
    var today = new Date();
    var dateStr = today.getFullYear() + '. ' + (today.getMonth() + 1) + '. ' + today.getDate() + '.';
    var docNo = 'TJ-P-' + today.getFullYear() + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(list.length).padStart(3, '0');
    var cover = list.slice(0, 6);

    var periodRows = PERIODS.slice(1).map(function (p) {
      var n = list.filter(p.test).length;
      return n ? '<tr><td>' + esc(p.name) + '</td><td class="num">' + n + '</td></tr>' : '';
    }).join('');
    var catRows = Object.keys(CAT).map(function (k) {
      return c[k] ? '<tr><td>' + CAT[k] + '</td><td class="num">' + c[k] + '</td></tr>' : '';
    }).join('');
    var tierRows = ['A', 'B', 'C', 'D'].map(function (t) {
      var n = b.tiers[t]; if (!n) return '';
      var r = TIER_KRW[t];
      return '<tr><td>' + t + '</td><td>' + TIER_LABEL[t] + '</td><td class="num">' + n + '</td><td class="num">' +
        (r[1] == null ? manwon(r[0] * n) + ' 이상' : manwon(r[0] * n) + ' ~ ' + manwon(r[1] * n)) + '</td></tr>';
    }).join('') + (b.unk ? '<tr><td>—</td><td>등급 미정</td><td class="num">' + b.unk + '</td><td class="num">별도 견적</td></tr>' : '');

    var rows = list.map(function (x, i) {
      var d = shortDesc(x, 160);
      var cut = function (v, n) { v = String(v || '').trim(); return v.length > n ? v.slice(0, n).replace(/\s+\S*$/, '') + ' …' : v; };
      var facts = [cut(x.maker, 70), x.size, x.cond ? '상태 ' + cut(x.cond, 40) : ''].filter(Boolean).map(esc).join(' · ');
      return '<tr>' +
        '<td class="num">' + (i + 1) + '</td>' +
        '<td class="doc-ph">' + photo(x, 300, 'ph-doc', true) + '</td>' +
        '<td><p class="d-title">' + esc(x.title) + '</p>' +
          '<p class="d-facts">' + facts + '</p>' +
          (d ? '<p class="d-desc">' + esc(d) + '</p>' : '<p class="d-desc muted">설명 원문 없음 — 상담 때 해제를 따로 드려요.</p>') +
          '<p class="d-no mono">' + esc(x.no) + '<span class="d-mob"> · ' + esc(yearText(x)) + ' · ' + CAT_SHORT[x.cat] + ' · 등급 ' + (x.tier || '—') + '</span></p></td>' +
        '<td class="num">' + esc(yearText(x)) + '</td>' +
        '<td class="nw">' + CAT_SHORT[x.cat] + '</td>' +
        '<td class="num">' + (x.tier || '—') + '</td>' +
      '</tr>';
    }).join('');

    var html =
      (example ? '<p class="doc-example screen-only">바구니가 비어 있어 <b>준비된 세트 03 · 대표 12점</b>으로 만든 예시 제안서예요. 자료를 담으면 바로 바뀌어요.</p>' : '') +
      // 1쪽 표지
      '<section class="page page-cover">' +
        '<div class="cv-top"><span class="mono">' + docNo + '</span><span>시안 · 예시 문서</span></div>' +
        '<p class="cv-kicker">소장품 일괄 구입 제안서</p>' +
        '<h1 class="cv-title">' + esc(title) + '</h1>' +
        '<p class="cv-sub">' + esc(yearSpan(list)) + ' · ' + list.length + '점 · ' +
          Object.keys(CAT).filter(function (k) { return c[k]; }).map(function (k) { return CAT_SHORT[k] + ' ' + c[k]; }).join(' / ') + '</p>' +
        '<div class="cv-mosaic n' + cover.length + '">' + cover.map(function (x) { return photo(x, 500, 'ph-cv', true); }).join('') + '</div>' +
        '<dl class="cv-meta">' +
          '<div><dt>받는 곳</dt><dd>' + esc(org) + ' <small>(' + esc(type) + ')</small></dd></div>' +
          '<div><dt>쓰임</dt><dd>' + esc(use) + '</dd></div>' +
          '<div><dt>납품 희망</dt><dd>' + esc(when) + '</dd></div>' +
          '<div><dt>제안</dt><dd>TJKIM COLLECTION · ㈜티메카코리아</dd></div>' +
          '<div><dt>작성일</dt><dd>' + dateStr + '</dd></div>' +
        '</dl>' +
      '</section>' +
      // 2쪽 요약
      '<section class="page">' +
        '<h2 class="pg-h"><span class="mono">1</span> 제안 요약</h2>' +
        '<p class="pg-lead">이 제안은 ' + esc((form.pOrg || '').trim().replace(/^예:\s*/, '') || '귀 기관') + '의 <b>' + esc(use) + '</b>을(를) 위해 TJKIM COLLECTION 소장 자료 <b>' + list.length + '점</b>을 한 세트로 묶은 것입니다. ' +
          '자료는 ' + esc(yearSpan(list)) + ' 사이에 만들어졌고, 아래 목록의 설명은 소장 기록에 있는 내용을 그대로 옮겼습니다.</p>' +
        '<div class="pg-cols">' +
          '<table class="dt"><caption>분류별</caption><thead><tr><th>분류</th><th class="num">점수</th></tr></thead><tbody>' + catRows + '</tbody></table>' +
          '<table class="dt"><caption>시대별</caption><thead><tr><th>시대</th><th class="num">점수</th></tr></thead><tbody>' + periodRows + '</tbody></table>' +
        '</div>' +
        '<h3 class="pg-h3">예산 범위 <span class="tag-ex">예시</span></h3>' +
        '<table class="dt dt-wide dt-budget"><thead><tr><th>등급</th><th>점당 범위 (예시)</th><th class="num">점수</th><th class="num">소계 (예시)</th></tr></thead><tbody>' + tierRows + '</tbody>' +
          '<tfoot><tr><td colspan="3">합계 범위 (예시)</td><td class="num"><b>' + budgetText(b) + '</b></td></tr></tfoot></table>' +
        '<p class="pg-note">※ 금액은 소장 자료의 가격대 등급(A~D)을 1달러 = 1,400원으로 단순 환산한 <b>예시 범위</b>입니다. 실제 견적이 아니며, 정식 견적은 실물 확인과 감정평가 뒤에 드립니다.' +
          (b.d ? ' D 등급 ' + b.d + '점은 점당 280만 원 이상으로 개별 견적 대상입니다.' : '') + '</p>' +
        '<h3 class="pg-h3">진행 일정 <span class="tag-ex">예시</span></h3>' +
        '<ol class="pg-steps">' + PROCESS.map(function (p) { return '<li><b>' + p.t + '</b><span>' + p.w + '</span></li>'; }).join('') + '</ol>' +
      '</section>' +
      // 3쪽~ 목록
      '<section class="page page-list">' +
        '<h2 class="pg-h"><span class="mono">2</span> 자료 목록 <small>' + list.length + '점 · 연도순</small></h2>' +
        '<table class="dt dt-items"><thead><tr><th class="num">#</th><th>사진</th><th>자료명 · 제작 · 설명</th><th class="num">연도</th><th class="nw">분류</th><th class="num">등급</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '</section>' +
      // 마지막 쪽 절차
      '<section class="page">' +
        '<h2 class="pg-h"><span class="mono">3</span> 구입 절차와 제공 서류</h2>' +
        '<table class="dt dt-wide"><thead><tr><th>단계</th><th>내용</th><th>저희가 드리는 것</th></tr></thead><tbody>' +
          PROCESS.map(function (p, i) { return '<tr><td><b>' + (i + 1) + '. ' + p.t + '</b><br><small>' + p.w + ' (예시)</small></td><td>' + p.d + '</td><td>' + p.docs.join('<br>') + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<h3 class="pg-h3">확인이 필요한 사항</h3>' +
        '<ul class="pg-list">' +
          '<li>공공 조달 규정(국가계약법 · 지방계약법)의 계약 방식과 한도 — <b>확인 필요</b></li>' +
          '<li>기관 자료 수집 심의 · 감정평가위원회 절차 — <b>확인 필요</b></li>' +
          '<li>문화유산 매매업 관련 서류와 일반동산문화유산 해당 여부 — <b>확인 필요</b></li>' +
        '</ul>' +
        '<div class="pg-sign"><p>TJKIM COLLECTION · ㈜티메카코리아</p><p class="muted">이 문서는 기획안 013 샘플에서 자동으로 만든 시안입니다. 금액 · 일정은 모두 예시입니다.</p></div>' +
      '</section>';
    $('#doc').innerHTML = html;
  }

  /* ---------- 절차 · 사례 ---------- */
  function renderProcess() {
    $('#processList').innerHTML = PROCESS.map(function (p, i) {
      return '<li class="proc">' +
        '<p class="proc-no mono">' + String(i + 1).padStart(2, '0') + '</p>' +
        '<h3>' + p.t + '</h3><p class="proc-w">' + p.w + ' <span class="tag-ex">예시</span></p>' +
        '<p>' + p.d + '</p>' +
        '<ul>' + p.docs.map(function (d) { return '<li>' + d + '</li>'; }).join('') + '</ul></li>';
    }).join('');
    $('#docsTable').innerHTML = DOCS.map(function (d) {
      return '<tr><th scope="row">' + d[0] + '</th><td>' + d[1] + '</td><td>' + d[2] + '</td></tr>';
    }).join('');
  }

  var CASES = [
    { org: '예: ○○시립박물관', type: '박물관', use: '기획전시', title: '개항기 특별전 — 판화로 본 조선', set: 's3',
      text: '개항기 판화 세트에서 대표 자료를 골라 전시 1실 분량으로.' },
    { org: '예: △△대학교 도서관', type: '대학 · 연구소', use: '장서 · 아카이브 구축', title: '서양인의 한국 기록 장서', set: 's4',
      text: '여행기 · 견문록을 판본별로 모아 연구용 장서로.' },
    { org: '예: □□구 향토사료관', type: '지방자치단체', use: '연구 · 교육 자료', title: '우리 동네가 나오는 옛 지도', set: 's2',
      text: '지역 낱말로 거른 지도를 교육 · 전시 자료로.' }
  ];
  function renderCases() {
    $('#caseGrid').innerHTML = CASES.map(function (c, i) {
      var d = SET_DATA.filter(function (x) { return x.s.id === c.set; })[0];
      return '<article class="case">' +
        '<p class="case-org">' + esc(c.org) + ' <span class="tag-ex">가명</span></p>' +
        '<h3>' + esc(c.title) + '</h3>' +
        '<p>' + esc(c.text) + '</p>' +
        '<p class="case-meta mono">' + d.rep.length + '점 · ' + yearSpan(d.rep) + ' · ' + budgetText(budget(d.rep)) + ' (예시)</p>' +
        '<button type="button" class="btn btn-small" data-case="' + i + '">이 구성으로 제안서 만들기</button>' +
      '</article>';
    }).join('');
  }

  /* ---------- 이벤트 ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('button, a');
      if (!t) return;
      if (t.dataset.key && t.classList.contains('add-btn')) { toggle(t.dataset.key); return; }
      if (t.dataset.open) { openItem(t.dataset.open); return; }
      if (t.dataset.del) { toggle(t.dataset.del); return; }
      if (t.dataset.viewSet) { applySet(t.dataset.viewSet); return; }
      if (t.dataset.addSet || t.dataset.addRep) {
        var d = SET_DATA.filter(function (x) { return x.s.id === (t.dataset.addSet || t.dataset.addRep); })[0];
        var list = t.dataset.addSet ? d.list : d.rep;
        addKeys(list.map(function (x) { return x.key; }));
        if (!$('#pTitle').value) { $('#pTitle').value = d.s.name; readForm(); renderDoc(); }
        flash('“' + d.s.name + '” ' + list.length + '점을 바구니에 담았어요');
        return;
      }
      if (t.dataset.region) {
        var same = $('#fRegion').value.trim() === t.dataset.region;
        $('#fRegion').value = same ? '' : t.dataset.region;
        renderResults();
        return;
      }
      if (t.dataset.case) {
        var c = CASES[+t.dataset.case];
        var cd = SET_DATA.filter(function (x) { return x.s.id === c.set; })[0];
        if (basket.length && !window.confirm('바구니를 비우고 이 예시 구성(' + cd.rep.length + '점)으로 바꿀까요?')) return;
        basket = []; addKeys(cd.rep.map(function (x) { return x.key; }));
        renderResults(true);
        form.pOrg = c.org; form.pType = c.type; form.pUse = c.use; form.pTitle = c.title;
        writeForm(); save(LS_FORM, form); renderDoc();
        document.getElementById('proposal').scrollIntoView({ behavior: 'smooth' });
        return;
      }
    });

    $('#filters').addEventListener('change', function () { renderResults(); });
    var tm;
    $('#fRegion').addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { renderResults(); }, 200); });
    $('#fReset').addEventListener('click', function () {
      F = { theme: 'all', region: '', period: 'all', cats: [], kor: false, sort: 'year' };
      writeFilters(); renderResults();
    });
    $('#moreBtn').addEventListener('click', function () { shown += PAGE; renderResults(true); });
    $('#addAllShown').addEventListener('click', function () {
      var n = addKeys(current.map(function (x) { return x.key; }));
      flash(n + '점을 바구니에 담았어요');
      renderResults(true);
    });
    $('#clearBasket').addEventListener('click', function () {
      if (!basket.length) return;
      if (!window.confirm('바구니의 ' + basket.length + '점을 모두 뺄까요?')) return;
      basket = []; changed(); renderResults(true);
    });
    FORM_IDS.forEach(function (id) {
      $('#' + id).addEventListener('input', function () { readForm(); renderDoc(); });
      $('#' + id).addEventListener('change', function () { readForm(); renderDoc(); });
    });
    var fbEl = $('#floatBasket');
    var onScroll = function () { fbEl.classList.toggle('past', window.scrollY > 700); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    $('#printBtn').addEventListener('click', function () { window.print(); });
    $('#dlgClose').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  var flashEl;
  function flash(msg) {
    if (!flashEl) {
      flashEl = document.createElement('div');
      flashEl.className = 'flash screen-only';
      flashEl.setAttribute('role', 'status');
      document.body.appendChild(flashEl);
    }
    flashEl.textContent = msg;
    flashEl.classList.add('on');
    clearTimeout(flash.t);
    flash.t = setTimeout(function () { flashEl.classList.remove('on'); }, 2200);
  }

  /* ---------- 시작 ---------- */
  $('#heroCount').textContent = fmt(ITEMS.length);
  buildFilters();
  writeForm();
  renderSets();
  renderResults();
  renderBasket();
  renderProcess();
  renderCases();
  renderDoc();
  syncButtons();
  bind();
})();
