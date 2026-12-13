/* 006 지도 위의 코레아 — 샘플 스크립트 (빌드 없음, file:// 에서 동작) */
(function () {
  'use strict';

  var MAPS = window.TMECCA_MAPS || [];
  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var TP = window.TJPhoto || null;
  var IMG = '../assets/img/';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var byId = {};
  MAPS.forEach(function (m) { byId[m.id] = m; });

  /* ------------------------------------------------------------------
     지도별 위치 정보 (그림 크기에 대한 비율).
     reg  = 장면에서 다가갈 범위 [x, y, w, h]
     mark = 코레아 둘레 타원 [cx, cy, rx, ry]
     sea  = 바다 이름 둘레 타원 (1794)
     ------------------------------------------------------------------ */
  var WHOLE = [0, 0, 1, 1];
  var GEO = {
    14: { reg: [0.58, 0.22, 0.36, 0.52] },
    15: { reg: [0.58, 0.22, 0.36, 0.52] },
    6: { reg: [0.74, 0.18, 0.22, 0.34], mark: [0.862, 0.346, 0.012, 0.034], kbox: [0.79, 0.24, 0.15, 0.22] },
    13: { reg: [0.06, 0.02, 0.48, 0.70], mark: [0.29, 0.33, 0.05, 0.29] },
    10: { reg: [0.02, 0.05, 0.44, 0.64], mark: [0.20, 0.355, 0.07, 0.19] },
    11: { reg: [0.40, 0.08, 0.32, 0.44], mark: [0.55, 0.31, 0.05, 0.11] },
    9: { reg: [0.03, 0.05, 0.42, 0.60], mark: [0.175, 0.355, 0.10, 0.23] },
    1: { reg: [0.06, 0.08, 0.88, 0.84], portrait: true },
    2: { reg: [0.06, 0.08, 0.88, 0.84], portrait: true },
    3: { reg: [0.06, 0.08, 0.88, 0.84], portrait: true },
    4: { reg: [0.06, 0.08, 0.88, 0.84], portrait: true },
    5: { reg: [0.06, 0.08, 0.88, 0.84], portrait: true },
    8: { reg: [0.52, 0.0, 0.38, 0.40], mark: [0.675, 0.16, 0.06, 0.115] },
    7: { reg: [0.04, 0.0, 0.62, 0.66], mark: [0.195, 0.38, 0.12, 0.30], sea: [0.425, 0.292, 0.17, 0.045] },
    12: { reg: [0.06, 0.06, 0.62, 0.72], mark: [0.28, 0.47, 0.11, 0.23] },
    16: { reg: WHOLE }
  };

  /* "이 지도에서 볼 것" — maps.js 의 원문 설명에서만 뽑았다 (지도에 적힌 글자는 그렇다고 밝힘) */
  var LOOK = {
    14: ['네 모서리의 장식 그림 — 불의 신, 바람의 신, 바다의 신, 대지의 신', '150년경 프톨레마이오스의 <지리학>에 바탕해 메르카토르가 제작한 지도'],
    15: ['가장자리의 12풍신 — 볼을 부풀려 바람을 부는 얼굴 12개', '세계를 원반으로 보던 때의 세계상'],
    6: ['오른쪽 위, 적색으로 표시된 코리아 — 반도가 아닌 섬', '북서 항로에 대한 정보와 비교적 상세한 동아시아 표현'],
    13: ['왼쪽의 길쭉한 땅 — 지도에 적힌 글자 COREA INSULA', '원문: “일본이 단독으로 등장하는 최초의 지도”'],
    10: ['왼쪽 위의 반도 — 지도에 적힌 글자 Corea Peninsula', '원문: “한반도가 제대로 나타난 최초의 지도이기도 하다”'],
    11: ['좁고 긴 반도를 따라 쓰인 Regno e Penisola Di Corea (조선반도왕국)', '마르티니의 지도를 참고한 장식적인 동아시아'],
    9: ['굴곡으로 표현된 조선반도의 남부 해안선', '타원형 제목 틀의 IHS 십자가', '동해의 배 — 원문: “언뜻 우리나라의 거북선과 비슷하다”'],
    3: ['예수회 선교사들이 측량한 황여전람도(1708~1717)가 바탕', '지도 조각가 콘데가 동판에 새겨 인쇄한 뒤 채색'],
    1: ['제목 밑의 조선 사람 — 중국식 복장, 손에 든 담비', '만주어 지명을 프랑스어로 표기'],
    2: ['제목 밑의 조선 사람 — 중국식 복장, 손에 든 담비', '만주어 지명을 프랑스어로 표기'],
    4: ['만주어 지명을 프랑스어로 표기', '지도 조각가 콘데가 동판에 새겨 채색'],
    5: ['동해안의 두 섬 — Fang ling tau(울릉도), Chyan shan tau(우산도)', '원문: “유일한 영어판 조선왕국전도”'],
    8: ['오른쪽 위의 조선반도', '포모사(타이완)·하이난 섬과 일본의 서부', '제목을 둘러싼 전설·역사 그림'],
    7: ['동해에 크게 적힌 COREAN SEA (한국해)', '팔도로 나눈 조선 — 가장자리는 진하게, 안은 옅게'],
    12: ['원문: “동해에 바다 명칭이 없는 것이 특징”', 'Corea · Nipon · Jeso-Gasima 표기'],
    16: ['수송동의 덕국부(德國府) — 1890년 이전 제작으로 추정하는 근거', '플랑시 수집본(프랑스국립도서관)과 매우 흡사']
  };
  var SHORT = { 14: '메르카토르', 15: '메르카토르', 6: '플란시오', 13: '오르텔리우스', 10: '블라우', 11: '칸텔리', 9: '코로넬리', 3: '당빌', 2: '뒤 알드', 1: '뒤 알드', 4: '당빌', 5: '영어판', 8: '세우터', 7: '로리 앤 휘틀', 12: '카시니', 16: '도성도' };
  var PRIMARY = [14, 6, 13, 10, 11, 9, 3, 1, 5, 8, 7, 12, 16];

  function short(t, n) {
    t = String(t || '');
    var cut = t.search(/\s\(|\s:\s/);
    if (cut > 12) t = t.slice(0, cut);
    if (t.length <= n) return t;
    t = t.slice(0, n); var sp = t.lastIndexOf(' ');
    return (sp > n * 0.6 ? t.slice(0, sp) : t) + '…';
  }
  var yLabel = function (m) { return m.yearLabel || String(m.year); };
  var aspect = function (m) { return m.w / m.h; };

  /* 대표 장면 (연도별 하나 + 같은 해 다른 판) */
  var SCENES = PRIMARY.map(function (id) {
    var m = byId[id];
    return { year: m.year, id: id, variants: MAPS.filter(function (o) { return o.year === m.year && o.id !== id; }).map(function (o) { return o.id; }) };
  }).filter(function (s) { return byId[s.id]; });

  /* ------------------------------------------------------------------
     소장 지도 (사진 있음): cat=MAP && kor, 같은 번호는 하나만
     ------------------------------------------------------------------ */
  var seen = {};
  var KMAPS = ITEMS.filter(function (it) {
    if (it.cat !== 'MAP' || !it.kor || seen[it.no]) return false;
    seen[it.no] = 1; return true;
  });
  KMAPS.forEach(function (it) {
    it._repro = /reproduction|복제|영인|facsimile/i.test(it.title);
    it._t = it.title.replace(/^\s*reproduction\s*[-:–]\s*/i, '').trim();
    it._c = country(it);
    it._ko = /[가-힣]/.test(it.desc || '');
  });
  KMAPS.sort(function (a, b) { return (a.yearNum || 9999) - (b.yearNum || 9999); });
  var DATED = KMAPS.filter(function (it) { return it.yearNum; });

  function country(it) {
    var mk = (it.maker || ''), t = it.title || '', s = mk + ' ' + t;
    if (/대한민국|국방부|국토지리|건설부|조선시대|서울|평양|수로국|^\s*조선\s*$/.test(mk)) return 'KR';
    if (/미국|united states|u\.\s?s\.|army map|national geographic|new york|rand mc ?nally|washington|geographia map|american|chicago|boston|philadelphia/i.test(mk)) return 'US';
    if (/gotha|perthes|stieler|leipzig|berlin|homann|seutter|lotter|german|deutsch|nürnberg|nuremberg|augsburg|weimar|fle?m+ing|glogau|kiepert|andree|ostindisch|\bund\b/i.test(s)) return 'DE';
    if (/amsterdam|blaeu|hondius|jansson|nederland|netherland|dutch|leiden|doedsz|van der aa|mortier|covens|ottens|schenk|visscher|linschoten|plancius/i.test(s)) return 'NL';
    if (/italy|ital|venezia|venice|venetia|ventia|\broma\b|rome|coronelli|cornnelli|zatta|cassini|camerale|cantelli|rossi|santini|dudley/i.test(s)) return 'IT';
    if (/london|\buk\b|british|england|english|bowen|kitchin|laurie|whittle|thomson|arrowsmith|cary|wyld|johnston|edinburgh|stanford|tallis|bartholomew|norie|pennant|barbut|admiralty/i.test(s)) return 'UK';
    if (/paris|france|french|anville|danville|당빌|bellin|belling|vaugondy|vaugndy|bonne|janvier|de l.?isle|brion|perouse|pérouse|levasseur|lapie|du ?halde|chatelain|launay|launey|missions etrang|charlevoix|chambon|garn[ie]+r|andriveau|hachette|migeon|poir/i.test(s)) return 'FR';
    if (/united states|u\.\s?s\.|army map|national geographic|new york|rand mc ?nally|washington|geographia map|american|chicago|boston|philadelphia/i.test(s)) return 'US';
    if (/일본|日本|japan|japanese|tokyo|東京|명치|대정|소화|昭和|大正|明治|총독부|総督|朝鮮總督|중앙기상대|大阪|오사카/i.test(mk) || /명치|대정|소화|昭和|大正|明治|총독부|大日本|대일본/.test(t)) return 'JP';
    if (/조선|한국|대한|朝鮮|韓國|korea/i.test(mk)) return 'KR';
    return 'ETC';
  }
  var COUNTRIES = [['all', '전체'], ['FR', '프랑스'], ['NL', '네덜란드'], ['UK', '영국'], ['IT', '이탈리아'], ['DE', '독일어권'], ['JP', '일본'], ['US', '미국'], ['KR', '한국'], ['ETC', '모름·기타']];
  var ERAS = [
    ['all', '전체', function () { return true; }],
    ['e1', '1600년대까지', function (y) { return y && y < 1700; }],
    ['e2', '1700년대', function (y) { return y >= 1700 && y < 1800; }],
    ['e3', '1800년대', function (y) { return y >= 1800 && y < 1900; }],
    ['e4', '1900–1945', function (y) { return y >= 1900 && y <= 1945; }],
    ['e5', '1946 이후', function (y) { return y > 1945; }],
    ['e0', '연도 모름', function (y) { return !y; }]
  ];
  function eraOf(y) { for (var i = 1; i < ERAS.length; i++) if (ERAS[i][2](y)) return ERAS[i][0]; return 'all'; }

  /* ------------------------------------------------------------------
     사진 카드: 글자 카드를 먼저 깔고, 드라이브 사진이 뜨면 그 위를 덮는다
     ------------------------------------------------------------------ */
  document.addEventListener('load', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('ph')) t.classList.add('is-in');
  }, true);
  if (TP) TP.onMissing = function (img) { img.classList.add('is-missing'); img.removeAttribute('src'); };

  function phCard(it) {
    return '<div class="ph__card" aria-hidden="true"><span class="ph__t">' + esc(it._t || it.title) + '</span>' +
      '<span class="ph__foot"><span><span class="ph__m">' + esc(it.maker || '제작자 미상') + '</span>' +
      '<span class="ph__note">' + (it._repro ? '복제본' : '원본') + ' · 사진 ' + (it.nimg || 0) + '장</span></span>' +
      (it.yearNum ? '<span class="ph__y">' + it.yearNum + '</span>' : '') + '</span></div>';
  }
  function ph(it, w, k, eager) {
    var id = it.img && it.img[k || 0];
    var img = id && TP ? TP.tag(id, { w: w || 360, alt: it._t, eager: eager }) : '';
    return '<div class="ph">' + phCard(it) + img + '</div>';
  }
  function itemCard(it, w) {
    return '<button class="item" type="button" data-no="' + esc(it.no) + '">' + ph(it, w) +
      '<div class="meta">' + (it.yearNum ? '<span class="meta__y">' + it.yearNum + '</span>' : '') +
      '<span class="meta__b">' + (it._repro ? '복제본' : '원본') + ' · 사진 ' + (it.nimg || 0) + '장</span>' +
      '<p class="meta__t">' + esc(it._t) + '</p><p class="meta__m">' + esc(it.maker || '제작자 미상') + '</p></div></button>';
  }
  var itemByNo = {};
  KMAPS.forEach(function (it) { itemByNo[it.no] = it; });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.item[data-no]');
    if (b && itemByNo[b.dataset.no]) openItem(itemByNo[b.dataset.no]);
  });

  /* ------------------------------------------------------------------
     그림 맞춤: 상자 안에 지도의 한 영역이 꼭 들어오도록 transform 계산
     ------------------------------------------------------------------ */
  // 스캔 가장자리의 흰 여백은 확대했을 때 보이지 않게 한다
  var CROP = { 6: [0.02, 0.03, 0.972, 0.97] };
  var CROP_DEF = [0.015, 0.015, 0.985, 0.985];
  function fit(box, img, asp, reg, opt) {
    var W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return null;
    opt = opt || {};
    var bw = W, bh = W / asp;
    img.style.width = bw + 'px'; img.style.height = bh + 'px';
    var rx = reg[0] * bw, ry = reg[1] * bh, rw = reg[2] * bw, rh = reg[3] * bh;
    var k = Math.min(W / rw, H / rh);
    var sw = bw * k, sh = bh * k;
    var tx = W / 2 - (rx + rw / 2) * k, ty = H / 2 - (ry + rh / 2) * k;
    if (!opt.free) {
      var c = (opt.id && CROP[opt.id]) || CROP_DEF;
      var x0 = c[0] * sw, x1 = c[2] * sw, y0 = c[1] * sh, y1 = c[3] * sh;
      tx = x1 - x0 <= W ? (sw <= W ? (W - sw) / 2 : W / 2 - (x0 + x1) / 2) : clamp(tx, W - x1, -x0);
      ty = y1 - y0 <= H ? (sh <= H ? (H - sh) / 2 : H / 2 - (y0 + y1) / 2) : clamp(ty, H - y1, -y0);
    }
    img.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' + k.toFixed(4) + ')';
    return { k: k, tx: tx, ty: ty, bw: bw, bh: bh, W: W, H: H };
  }
  function ringAt(svg, g, mark, grow) {
    if (!svg) return;
    var el = svg.firstElementChild;
    svg.classList.remove('is-on');
    if (!g || !mark) return;
    grow = grow || 1.3;
    el.setAttribute('cx', g.tx + mark[0] * g.bw * g.k);
    el.setAttribute('cy', g.ty + mark[1] * g.bh * g.k);
    el.setAttribute('rx', Math.max(14, mark[2] * g.bw * g.k * grow));
    el.setAttribute('ry', Math.max(14, mark[3] * g.bh * g.k * grow));
    void svg.getBoundingClientRect();
    svg.classList.add('is-on');
  }
  function onResize(fn) {
    var t = 0;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(fn, 120); });
  }

  /* ------------------------------------------------------------------
     1. 첫 화면
     ------------------------------------------------------------------ */
  function initHero() {
    var view = $('#heroView'), img = $('img', view), ring = $('.ring', view), pin = $('#heroPin');
    var m = byId[6], g6 = GEO[6], start = [0.6, 0.02, 0.4, 0.66], hreg = [0.77, 0.2, 0.18, 0.3];
    function pinAt(g) {
      if (!g) return;
      var cx = g.tx + g6.mark[0] * g.bw * g.k, cy = g.ty + g6.mark[1] * g.bh * g.k;
      var rx = Math.max(14, g6.mark[2] * g.bw * g.k * 1.5), ry = Math.max(14, g6.mark[3] * g.bh * g.k * 1.5);
      pin.innerHTML = '<b>붉은 섬, 코리아</b>';
      pin.classList.remove('is-left', 'is-below');
      pin.style.left = pin.style.right = 'auto';
      var pw = pin.offsetWidth;
      if (cx + rx + 6 + pw <= g.W - 4) { pin.style.left = (cx + rx + 6) + 'px'; pin.style.top = (cy - 14) + 'px'; }
      else if (cx - rx - 6 - pw >= 4) { pin.style.left = (cx - rx - 6 - pw) + 'px'; pin.style.top = (cy - 14) + 'px'; pin.classList.add('is-left'); }
      else { pin.classList.add('is-below'); pin.style.left = clamp(cx - pw / 2, 4, g.W - pw - 4) + 'px'; pin.style.top = (cy + ry + 6) + 'px'; }
      pin.classList.add('is-on');
    }
    function final() { var g = fit(view, img, aspect(m), hreg, { id: 6 }); ringAt(ring, g, g6.mark, 1.5); pinAt(g); }
    if (reduce) { final(); }
    else {
      fit(view, img, aspect(m), start, { id: 6 });
      void view.offsetWidth;
      setTimeout(function () {
        view.classList.add('is-anim');
        var g = fit(view, img, aspect(m), hreg, { id: 6 });
        setTimeout(function () { ringAt(ring, g, g6.mark, 1.5); pinAt(g); }, 5200);
      }, 300);
    }
    onResize(function () { view.classList.remove('is-anim'); final(); });

    var n = KMAPS.length;
    $('#heroStats').innerHTML =
      '<div><dt>소장 목록 속 한국 관련 지도</dt><dd>597</dd></div>' +
      '<div><dt>그중 사진이 연결된 지도</dt><dd>' + n + '</dd></div>' +
      '<div><dt>이야기의 대표 지도 (영인본)</dt><dd>' + MAPS.length + '</dd></div>';
  }

  /* ------------------------------------------------------------------
     2. 연대 슬라이더
     ------------------------------------------------------------------ */
  var TL = { min: 1500, max: 1950, cur: -1, zoom: false, mapId: 0, g: null };
  function pct(y) { return (y - TL.min) / (TL.max - TL.min) * 100; }

  function initTimeline() {
    var range = $('#tlRange'), view = $('#tlView'), img = $('#tlImg'), ring = $('.ring', view), veil = $('#tlVeil');
    $('#sceneCount').textContent = SCENES.length;

    // 10년 단위 막대
    var counts = {}, max = 0;
    DATED.forEach(function (it) {
      if (it.yearNum < TL.min || it.yearNum >= TL.max) return;
      var d = Math.floor(it.yearNum / 10) * 10; counts[d] = (counts[d] || 0) + 1;
    });
    Object.keys(counts).forEach(function (d) { max = Math.max(max, counts[d]); });
    var bars = '';
    for (var d = TL.min; d < TL.max; d += 10) {
      var c = counts[d] || 0;
      bars += '<i data-d="' + d + '" title="' + d + '년대 ' + c + '점" style="left:calc(' + pct(d) + '% + 1px);width:calc(' + (10 / (TL.max - TL.min) * 100) + '% - 2px);height:' + (c ? Math.max(3, c / max * 100) : 0) + '%"></i>';
    }
    $('#tlBars').innerHTML = bars;
    var axis = '';
    for (var a = TL.min; a <= TL.max; a += 50) axis += '<span style="left:' + pct(a) + '%">' + a + '</span>';
    $('#tlAxis').innerHTML = axis;
    $('#tlMarks').innerHTML = SCENES.map(function (s, i) {
      return '<button class="tl__mark" type="button" tabindex="-1" data-i="' + i + '" style="left:' + pct(s.year) + '%" aria-label="' + s.year + '년 ' + esc(byId[s.id].ko) + '"><span>' + s.year + '</span></button>';
    }).join('');

    function nearest(y) {
      var best = 0, bd = 1e9;
      SCENES.forEach(function (s, i) { var dd = Math.abs(s.year - y); if (dd < bd) { bd = dd; best = i; } });
      return best;
    }
    var stripT = 0;
    function update(y, fromKey) {
      y = clamp(Math.round(y), TL.min, TL.max);
      range.value = y;
      $('#tlYear').textContent = y;
      var i = nearest(y), s = SCENES[i], m = byId[s.id];
      $('#tlNear').textContent = (s.year === y ? '대표 지도 · ' : '가장 가까운 대표 지도 · ' + yLabel(m) + ' ') + SHORT[s.id];
      range.setAttribute('aria-valuetext', y + '년 — 가장 가까운 지도: ' + yLabel(m) + '년 ' + m.ko + ', ' + m.maker);
      $$('#tlBars i').forEach(function (b) { var d = +b.dataset.d; b.classList.toggle('is-near', y >= d - 20 && y < d + 30); });
      if (i !== TL.cur) showScene(i, s.id);
      clearTimeout(stripT);
      stripT = setTimeout(function () { renderStrip(y); }, fromKey ? 0 : 160);
    }

    function place(animate) {
      var m = byId[TL.mapId], geo = GEO[TL.mapId] || {};
      view.classList.toggle('is-anim', !!animate && !reduce);
      var reg = TL.zoom ? (geo.portrait ? geo.reg : (geo.mark ? kbox(TL.mapId, 1.5) : geo.reg)) : WHOLE;
      TL.g = fit(view, img, aspect(m), reg, { id: TL.mapId });
      if (geo.mark) setTimeout(function () { ringAt(ring, TL.g, geo.mark, 1.35); }, animate && !reduce ? 1300 : 0);
      else ringAt(ring, null);
    }

    var swapT = 0;
    function showScene(i, id) {
      var first = TL.cur < 0;
      TL.cur = i;
      $$('.tl__mark').forEach(function (b, k) { b.classList.toggle('is-on', k === i); });
      setMap(id, first);
      var s = SCENES[i];
      $('#tlPrev').disabled = i === 0;
      $('#tlNext').disabled = i === SCENES.length - 1;
      $('#tlPrevT').textContent = i > 0 ? SCENES[i - 1].year + ' ' + SHORT[SCENES[i - 1].id] : '처음';
      $('#tlNextT').textContent = i < SCENES.length - 1 ? yLabel(byId[SCENES[i + 1].id]) + ' ' + SHORT[SCENES[i + 1].id] : '끝';
      $('#cVar').innerHTML = s.variants.length ? [s.id].concat(s.variants).map(function (vid) {
        var v = byId[vid];
        return '<button class="chip" type="button" data-var="' + vid + '" aria-pressed="' + (vid === id) + '">' + esc(v.ko.replace(/^조선왕국전도\s*/, '') || v.ko) + ' · ' + esc(v.maker) + '</button>';
      }).join('') : '';
    }

    function setMap(id, instant) {
      var m = byId[id];
      TL.mapId = id;
      fillCard(m);
      $$('#cVar .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(+c.dataset.var === id)); });
      clearTimeout(swapT);
      if (instant || reduce) {
        img.src = IMG + m.file; img.alt = m.ko + ', ' + m.maker + ', ' + yLabel(m) + '년 (영인본)';
        place(false); return;
      }
      veil.classList.add('is-on');
      ringAt(ring, null);
      swapT = setTimeout(function () {
        var done = false;
        var go = function () {
          if (done) return; done = true;
          view.classList.remove('is-anim');
          // 살짝 멀리서 시작해 천천히 제자리로
          var g = fit(view, img, aspect(m), TL.zoom ? WHOLE : [-0.03, -0.03, 1.06, 1.06]);
          void view.offsetWidth;
          veil.classList.remove('is-on');
          requestAnimationFrame(function () { place(true); });
        };
        img.onload = go;
        img.src = IMG + m.file; img.alt = m.ko + ', ' + m.maker + ', ' + yLabel(m) + '년 (영인본)';
        if (img.complete) go();
        setTimeout(go, 900);
      }, 260);
    }

    function fillCard(m) {
      $('#cYear').textContent = yLabel(m);
      $('#cKo').textContent = m.ko;
      $('#cLatin').textContent = m.latin;
      $('#cMaker').textContent = m.maker + ' · ' + m.makerEn + ' · ' + m.color;
      $('#cDesc').textContent = m.desc;
      $('#cDesc').classList.remove('is-open');
      $('#cMore').setAttribute('aria-expanded', 'false');
      $('#cMore').textContent = '설명 전문 펼치기';
      $('#cSize').textContent = m.size;
      $('#cLook').innerHTML = (LOOK[m.id] || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
      var geo = GEO[m.id] || {};
      $('#tlZoom').hidden = !geo.mark && !geo.portrait;
    }

    function step(dir) {
      var y = +range.value, idx = -1;
      if (dir > 0) { for (var i = 0; i < SCENES.length; i++) if (SCENES[i].year > y) { idx = i; break; } }
      else { for (var j = SCENES.length - 1; j >= 0; j--) if (SCENES[j].year < y) { idx = j; break; } }
      if (idx >= 0) update(SCENES[idx].year, true);
    }

    range.addEventListener('input', function () { update(+range.value); });
    range.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); step(1); }
      else if (k === 'ArrowLeft' || k === 'ArrowDown') { e.preventDefault(); step(-1); }
      else if (k === 'PageUp') { e.preventDefault(); update(+range.value + 10, true); }
      else if (k === 'PageDown') { e.preventDefault(); update(+range.value - 10, true); }
      else if (k === 'Home') { e.preventDefault(); update(TL.min, true); }
      else if (k === 'End') { e.preventDefault(); update(TL.max, true); }
    });
    $('#tlMarks').addEventListener('click', function (e) {
      var b = e.target.closest('.tl__mark'); if (!b) return;
      update(SCENES[+b.dataset.i].year, true); range.focus({ preventScroll: true });
    });
    $('#tlPrev').addEventListener('click', function () { step(-1); });
    $('#tlNext').addEventListener('click', function () { step(1); });
    $('#cVar').addEventListener('click', function (e) {
      var b = e.target.closest('[data-var]'); if (b) setMap(+b.dataset.var);
    });
    $('#cMore').addEventListener('click', function () {
      var open = $('#cDesc').classList.toggle('is-open');
      this.setAttribute('aria-expanded', String(open));
      this.textContent = open ? '설명 접기' : '설명 전문 펼치기';
    });
    $('#tlZoom').addEventListener('click', function () {
      TL.zoom = !TL.zoom;
      this.setAttribute('aria-pressed', String(TL.zoom));
      this.textContent = TL.zoom ? '지도 전체 보기' : '코레아 부분 확대';
      place(true);
    });
    var openMap = function () { openMapDlg(byId[TL.mapId]); };
    $('#tlOpen').addEventListener('click', openMap);
    view.addEventListener('click', openMap);
    $$('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () {
        update(+b.dataset.goto, true);
        $('#timeline').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    $('#stripMore').addEventListener('click', function () { setEra(eraOf(+range.value)); });

    // 돋보기
    var loupe = $('#loupe'), Z = 2.6;
    if (canHover) {
      view.addEventListener('pointermove', function (e) {
        var g = TL.g; if (!g) return;
        var r = view.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
        var sw = g.bw * g.k, sh = g.bh * g.k;
        if (px < g.tx || py < g.ty || px > g.tx + sw || py > g.ty + sh) { loupe.classList.remove('is-on'); return; }
        var R = loupe.offsetWidth / 2;
        loupe.style.left = (px - R) + 'px'; loupe.style.top = (py - R) + 'px';
        loupe.style.backgroundImage = 'url("' + img.src + '")';
        loupe.style.backgroundSize = (sw * Z) + 'px ' + (sh * Z) + 'px';
        loupe.style.backgroundPosition = (R - (px - g.tx) * Z) + 'px ' + (R - (py - g.ty) * Z) + 'px';
        loupe.classList.add('is-on');
      });
      view.addEventListener('pointerleave', function () { loupe.classList.remove('is-on'); });
    }

    onResize(function () { place(false); });
    update(1594, true);
  }

  // 코레아 둘레 상자 (비교·확대용)
  function kbox(id, pad) {
    var g = GEO[id] || {};
    if (g.kbox) return g.kbox;
    if (g.portrait) return [0.03, 0.02, 0.94, 0.96];
    if (!g.mark) return g.reg || WHOLE;
    pad = pad || 1.2;
    var mk = g.mark, w = mk[2] * 2 * pad, h = mk[3] * 2 * pad;
    return [mk[0] - w / 2, mk[1] - h / 2, w, h];
  }

  /* 시대 썸네일 줄 */
  var stripYear = 0;
  function renderStrip(y) {
    if (y === stripYear) return;
    stripYear = y;
    var win = 25, list;
    for (;;) {
      list = DATED.filter(function (it) { return Math.abs(it.yearNum - y) <= win; });
      if (list.length >= 6 || win >= 100) break;
      win += 25;
    }
    list.sort(function (a, b) { return Math.abs(a.yearNum - y) - Math.abs(b.yearNum - y) || a.yearNum - b.yearNum; });
    var total = list.length;
    list = list.slice(0, 16).sort(function (a, b) { return a.yearNum - b.yearNum; });
    $('#stripTitle').innerHTML = '<span class="yr">' + y + '</span>년 앞뒤 ' + win + '년의 소장 지도';
    $('#stripSub').textContent = total ? '사진이 있는 한국 관련 원본 지도 ' + total + '점' + (total > 16 ? ' 중 가까운 16점' : '') + ' · 누르면 목록 설명' : '이 시대에는 사진이 연결된 소장 지도가 아직 없습니다.';
    $('#stripRow').innerHTML = list.map(function (it) { return itemCard(it, 320); }).join('');
    $('#stripRow').scrollLeft = 0;
  }

  /* ------------------------------------------------------------------
     3. 네 장면 (스크롤에 따라 다가가기)
     ------------------------------------------------------------------ */
  function initScenes() {
    var view = $('#scView'), layers = $$('.scenes__layer', view), ring = $('#scRing'), veil = $('#scVeil');
    var chapters = $$('.chapter'), cap = $('#scCap'), active = -1, timers = [];
    var REG = [[0.74, 0.17, 0.23, 0.36], [0.03, 0.06, 0.42, 0.62], [0.08, 0.10, 0.84, 0.80], [0.06, 0.0, 0.58, 0.58]];

    function geoFor(i) {
      var l = layers[i], id = +l.dataset.map, g = GEO[id] || {};
      return { id: id, m: byId[id], reg: REG[i], mark: l.dataset.focus === 'sea' ? g.sea : g.mark };
    }
    function show(i, instant) {
      if (i === active) return;
      active = i;
      timers.forEach(clearTimeout); timers = [];
      chapters.forEach(function (c, k) { c.classList.toggle('is-on', k === i); });
      var o = geoFor(i), l = layers[i], img = $('img', l);
      cap.innerHTML = '<em>' + esc(o.m.makerEn) + '</em>, <b class="yr">' + esc(yLabel(o.m)) + '</b> · ' + esc(o.m.ko) + ' · 영인본';
      ringAt(ring, null);
      if (!instant && !reduce) { veil.classList.add('is-on'); timers.push(setTimeout(function () { veil.classList.remove('is-on'); }, 320)); }
      layers.forEach(function (x, k) { x.classList.toggle('is-on', k === i); });
      l.classList.remove('is-anim');
      if (instant || reduce) {
        var g0 = fit(l, img, aspect(o.m), o.reg, { id: o.id });
        ringAt(ring, g0, o.mark, o.id === 6 ? 1.6 : 1.3);
        return;
      }
      fit(l, img, aspect(o.m), WHOLE);
      void l.offsetWidth;
      timers.push(setTimeout(function () {
        l.classList.add('is-anim');
        var g = fit(l, img, aspect(o.m), o.reg, { id: o.id });
        timers.push(setTimeout(function () { ringAt(ring, g, o.mark, o.id === 6 ? 1.6 : 1.3); }, 2300));
      }, 380));
    }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) show(+en.target.dataset.i); });
    }, { rootMargin: '-42% 0px -42% 0px' });
    chapters.forEach(function (c) { io.observe(c); });
    show(0, true);
    onResize(function () { var k = active; active = -1; show(k, true); });

    // ④ 바다 이름이 목록 설명에 적힌 소장 원본
    var SEA = ['AM20130530132', 'AMKC260505028', 'AMAC220616038', 'AMAC220305010', 'AM20150225216'];
    $('#seaNames').innerHTML = SEA.map(function (no) {
      var it = itemByNo[no]; if (!it) return '';
      var sent = (it.desc || '').split(/(?<=\.)\s+/).filter(function (s) { return /Mer de|Mare|동해/.test(s); })[0] || it.desc;
      return '<li>' + itemCard(it, 200).replace('<div class="meta">', '<div class="meta" hidden>') +
        '<div><strong><span class="yr">' + it.yearNum + '</span> ' + esc(short(it._t, 54)) + '</strong><q>' + esc(sent.trim()) + '</q></div></li>';
    }).join('');
  }

  /* ------------------------------------------------------------------
     4. 전/후 비교
     ------------------------------------------------------------------ */
  function initCompare() {
    var ids = [6, 13, 10, 11, 9, 3, 2, 1, 4, 5, 8, 7, 12];
    var view = $('#cmpView'), selA = $('#cmpA'), selB = $('#cmpB'), range = $('#cmpRange');
    var la = $('#cmpLayerA'), lb = $('#cmpLayerB'), ia = $('#cmpImgA'), ib = $('#cmpImgB');
    var opts = ids.map(function (id) { var m = byId[id]; return '<option value="' + id + '">' + esc(yLabel(m) + ' · ' + m.maker + ' — ' + m.ko) + '</option>'; }).join('');
    selA.innerHTML = opts; selB.innerHTML = opts;
    var PRE = [[13, 10, '섬 → 반도 (1595 ↔ 1655)'], [10, 3, '반도 → 실측 (1655 ↔ 1735)'], [11, 7, '길쭉한 반도 → 팔도 (1682 ↔ 1794)'], [7, 12, '바다 이름 (1794 ↔ 1797)']];
    $('#cmpPresets').innerHTML = PRE.map(function (p, i) { return '<button class="chip" type="button" data-p="' + i + '" aria-pressed="false">' + p[2] + '</button>'; }).join('');

    function label(m) { return '<span class="yr">' + esc(yLabel(m)) + '</span>' + esc(m.ko) + '<br><span style="color:var(--muted)">' + esc(m.maker) + '</span>'; }
    function draw() {
      var a = byId[+selA.value], b = byId[+selB.value];
      if (ia.dataset.id !== String(a.id)) { ia.src = IMG + a.file; ia.dataset.id = a.id; ia.alt = a.ko + ' ' + yLabel(a) + '년 (영인본)'; }
      if (ib.dataset.id !== String(b.id)) { ib.src = IMG + b.file; ib.dataset.id = b.id; ib.alt = b.ko + ' ' + yLabel(b) + '년 (영인본)'; }
      fit(la, ia, aspect(a), kbox(a.id, 1.25), { free: true });
      fit(lb, ib, aspect(b), kbox(b.id, 1.25), { free: true });
      $('#cmpLabA').innerHTML = label(a); $('#cmpLabB').innerHTML = label(b);
      $('#cmpCap').innerHTML = '왼쪽 <em>' + esc(a.makerEn) + '</em> <b class="yr">' + esc(yLabel(a)) + '</b> · 오른쪽 <em>' + esc(b.makerEn) + '</em> <b class="yr">' + esc(yLabel(b)) + '</b> — 둘 다 영인본, 설명 출처 tmecca.com';
      $$('#cmpPresets .chip').forEach(function (c) { var p = PRE[+c.dataset.p]; c.setAttribute('aria-pressed', String(p[0] === a.id && p[1] === b.id)); });
    }
    function setCut(v) {
      v = clamp(v, 0, 100);
      range.value = Math.round(v);
      view.style.setProperty('--cut', v + '%');
      range.setAttribute('aria-valuetext', '왼쪽 지도 ' + Math.round(v) + '%');
    }
    selA.value = 13; selB.value = 10;
    selA.addEventListener('change', draw); selB.addEventListener('change', draw);
    $('#cmpPresets').addEventListener('click', function (e) {
      var c = e.target.closest('[data-p]'); if (!c) return;
      var p = PRE[+c.dataset.p]; selA.value = p[0]; selB.value = p[1]; draw(); setCut(50);
    });
    range.addEventListener('input', function () { setCut(+range.value); });
    var drag = false;
    function at(e) { var r = view.getBoundingClientRect(); setCut((e.clientX - r.left) / r.width * 100); }
    view.addEventListener('pointerdown', function (e) {
      drag = true; at(e);
      try { view.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      range.focus({ preventScroll: true });
    });
    view.addEventListener('pointermove', function (e) { if (drag) at(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { view.addEventListener(t, function () { drag = false; }); });
    view.tabIndex = -1;
    setCut(50);
    draw();
    onResize(draw);
    // 처음 보일 때 다시 맞춘다 (글꼴·스크롤바로 폭이 바뀌는 경우)
    new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { draw(); ob.disconnect(); } }).observe(view);
  }

  /* ------------------------------------------------------------------
     5. 지도 서랍
     ------------------------------------------------------------------ */
  var DR = { era: 'all', c: 'all', ko: false, shown: 0, list: [] };
  var PAGE = 24;
  function initDrawer() {
    var eraBox = $('#drEra'), cBox = $('#drCountry');
    function chips(box, defs, key, test) {
      box.innerHTML = defs.map(function (d) {
        var n = KMAPS.filter(function (it) { return test(it, d); }).length;
        if (!n && d[0] !== 'all') return '';
        return '<button class="chip" type="button" data-v="' + d[0] + '" aria-pressed="' + (DR[key] === d[0]) + '">' + d[1] + '<span class="n">' + n + '</span></button>';
      }).join('');
    }
    chips(eraBox, ERAS, 'era', function (it, d) { return d[2](it.yearNum); });
    chips(cBox, COUNTRIES, 'c', function (it, d) { return d[0] === 'all' || it._c === d[0]; });
    eraBox.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) setEra(b.dataset.v); });
    cBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return;
      DR.c = b.dataset.v; $$('.chip', cBox).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); renderDrawer();
    });
    $('#drKo').addEventListener('change', function () { DR.ko = this.checked; renderDrawer(); });
    $('#drMore').addEventListener('click', function () { more(); });
    renderDrawer();
  }
  function setEra(v) {
    DR.era = v;
    $$('#drEra .chip').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.v === v)); });
    renderDrawer();
  }
  function renderDrawer() {
    var era = ERAS.filter(function (e) { return e[0] === DR.era; })[0] || ERAS[0];
    DR.list = KMAPS.filter(function (it) {
      return era[2](it.yearNum) && (DR.c === 'all' || it._c === DR.c) && (!DR.ko || it._ko);
    });
    DR.shown = 0;
    $('#drGrid').innerHTML = '';
    more();
  }
  function more() {
    var next = DR.list.slice(DR.shown, DR.shown + PAGE);
    $('#drGrid').insertAdjacentHTML('beforeend', next.map(function (it) { return '<li>' + itemCard(it, 360) + '</li>'; }).join(''));
    DR.shown += next.length;
    var rep = DR.list.filter(function (it) { return it._repro; }).length;
    $('#drCount').textContent = DR.list.length ? DR.list.length + '점 (원본 ' + (DR.list.length - rep) + ' · 복제본 ' + rep + ') — ' + DR.shown + '점 보는 중' : '조건에 맞는 지도가 없습니다.';
    $('#drMore').parentNode.hidden = DR.shown >= DR.list.length;
    $('#drMore').textContent = '더 보기 (' + (DR.list.length - DR.shown) + '점 남음)';
  }

  /* ------------------------------------------------------------------
     대화상자
     ------------------------------------------------------------------ */
  var dlg = $('#dlg'), dlgBody = $('#dlgBody'), lastFocus = null;
  function openDlg(html) {
    lastFocus = document.activeElement;
    dlgBody.innerHTML = html;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.scrollTop = 0;
  }
  $('#dlgClose').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { dlgBody.innerHTML = ''; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); });

  function openMapDlg(m) {
    openDlg('<div class="dlg__img"><img src="' + IMG + m.file + '" alt="' + esc(m.ko + ', ' + m.maker + ', ' + yLabel(m)) + '"></div>' +
      '<div class="dlg__info"><p class="badge badge--rep">영인본 · 복제 지도</p><span class="dlg__year yr">' + esc(yLabel(m)) + '</span>' +
      '<h3 id="dlgTitle">' + esc(m.ko) + '</h3><p class="latin">' + esc(m.latin) + '</p>' +
      '<dl><dt>제작</dt><dd>' + esc(m.maker) + ' (' + esc(m.makerEn) + ')</dd><dt>크기</dt><dd>' + esc(m.size) + '</dd><dt>채색</dt><dd>' + esc(m.color) + '</dd></dl>' +
      '<p class="dlg__desc">' + esc(m.desc) + '</p><p class="src">설명 출처: tmecca.com (2015년 게시물)</p></div>');
  }
  function openItem(it) {
    var thumbs = (it.img || []).map(function (id, k) {
      return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === 0) + '" aria-label="사진 ' + (k + 1) + '">' + ph(it, 160, k) + '</button>';
    }).join('');
    openDlg('<div><div class="dlg__img" id="dlgMain">' + ph(it, 1000, 0, true) + '</div>' + (it.img && it.img.length > 1 ? '<div class="dlg__thumbs" id="dlgThumbs">' + thumbs + '</div>' : '') + '</div>' +
      '<div class="dlg__info"><p class="badge badge--orig">' + (it._repro ? '복제본 (소장)' : '원본 · TJKIM COLLECTION 소장') + '</p>' +
      (it.yearNum ? '<span class="dlg__year yr">' + it.yearNum + '</span>' : '') +
      '<h3 id="dlgTitle">' + esc(it._t) + '</h3>' +
      '<dl><dt>번호</dt><dd>' + esc(it.no) + '</dd><dt>제작</dt><dd>' + esc(it.maker || '—') + '</dd><dt>연도</dt><dd>' + esc(it.year || '모름') + '</dd>' +
      (it.size ? '<dt>크기</dt><dd>' + esc(it.size) + '</dd>' : '') + (it.cond ? '<dt>상태</dt><dd>' + esc(it.cond) + '</dd>' : '') +
      '<dt>사진</dt><dd>' + (it.nimg || 0) + '장</dd></dl>' +
      (it.desc ? '<p class="dlg__desc">' + esc(it.desc) + '</p><p class="src">설명 출처: 소장 목록(엑셀) 작품설명</p>' : '<p class="dlg__desc dlg__desc--empty">목록에 아직 설명이 없습니다.</p>') +
      '<p class="src">보러 가기·대여 문의는 <a href="../001/index.html">001 방문 예약</a> · <a href="../004/index.html">004 전시 패키지</a></p></div>');
    var tb = $('#dlgThumbs');
    if (tb) tb.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      $$('button', tb).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('#dlgMain').innerHTML = ph(it, 1000, +b.dataset.k, true);
    });
  }

  /* ------------------------------------------------------------------ */
  initHero();
  initTimeline();
  initScenes();
  initCompare();
  initDrawer();
})();
