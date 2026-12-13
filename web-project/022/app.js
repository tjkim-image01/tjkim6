/* 기획안 022 · 포장 · 브랜드 굿즈 — 샘플 동작
   데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS, 읽기만) · 사진: ../assets/photo.js (TJPhoto)
   그림: stampart.js (TJ022Art) · 도면 목록: print/manifest.js (TJ022_DIELINES) */
(function () {
  'use strict';
  var ART = window.TJ022Art;
  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = 0;
  var WALNUT = '#3B2A1E', PINK = '#FF3E8A';

  /* ───────── 사진 엽서: 실패하면 종이색 카드 (제목은 넣지 않는다 → 두 번 안 나옴) ───────── */
  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var b = document.createElement('span');
      b.className = 'pc-blank';
      b.setAttribute('aria-hidden', 'true');
      if (img.parentNode) img.parentNode.replaceChild(b, img);
    };
  }
  function photoHTML(item, w) {
    if (!item || !item.img || !item.img.length || !window.TJPhoto) return '<span class="pc-blank" aria-hidden="true"></span>';
    return TJPhoto.tag(item.img[0], { w: w || 640, alt: '' });
  }

  // 엽서: PRINT 중 제목에 엽서 / postcard / 그림엽서 가 있는 것 (사진 있는 것만)
  var PC = ITEMS.filter(function (i) { return i.cat === 'PRINT' && /엽서|postcard|그림엽서/i.test(i.title) && i.img && i.img.length; });
  if (!PC.length) PC = ITEMS.filter(function (i) { return i.cat === 'PRINT' && i.img && i.img.length; });
  function pc(n) { return PC.length ? PC[n % PC.length] : null; }
  // 서로 다른 장면이 되게 고른 순서 (엽서 목록 안 번호)
  var PICK = [13, 11, 9, 7, 15, 30, 8, 27, 10];
  function pick(k) { return pc(PICK[k % PICK.length]); }

  /* ───────── 지도 무늬 (시안용) → CSS 변수 ───────── */
  var mapSvg = ART.mapTileSVG({ w: 320, h: 240, seed: 7, stroke: WALNUT, sw: 0.9, op: 0.55 });
  document.documentElement.style.setProperty('--map', 'url("data:image/svg+xml,' + encodeURIComponent(mapSvg) + '")');

  /* ───────── 사진 자리 채우기 ───────── */
  $$('[data-photo]').forEach(function (el) { el.innerHTML = photoHTML(pick(+el.dataset.photo), 720); });

  /* ───────── 스티커 ───────── */
  function stickerSVG(no) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' + ART.sticker({ id: 'stk' + (++uid), no: no, hand: "'Nanum Pen Script', cursive" }) + '</svg>';
  }
  $$('[data-sticker]').forEach(function (el) { el.innerHTML = stickerSVG(el.dataset.no); });

  /* ───────── 소인 자국 (잉크 질감 + 기울기) ───────── */
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function impressionSVG(o) {
    var id = 'imp' + (++uid), R = rng(o.seed || (Date.now() + uid));
    var s1 = Math.floor(R() * 999), s2 = Math.floor(R() * 999), ang = Math.floor(R() * 360), lo = (0.3 + R() * 0.35).toFixed(2);
    return '<svg viewBox="-6 -6 112 112" aria-hidden="true"><defs>' +
      '<filter id="' + id + 'f" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">' +
        '<feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="' + s1 + '" result="n"/>' +
        '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.45" result="speck"/>' +
        '<feComposite in="SourceGraphic" in2="speck" operator="in" result="ink"/>' +
        '<feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="' + s2 + '" result="w"/>' +
        '<feDisplacementMap in="ink" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>' +
      '<linearGradient id="' + id + 'g" gradientTransform="rotate(' + ang + ' .5 .5)"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".92"/><stop offset="1" stop-color="#fff" stop-opacity="' + lo + '"/></linearGradient>' +
      '<mask id="' + id + 'm" maskUnits="userSpaceOnUse" x="-6" y="-6" width="112" height="112"><rect x="-6" y="-6" width="112" height="112" fill="url(#' + id + 'g)"/></mask>' +
      '</defs><g mask="url(#' + id + 'm)"><g class="ink-g" filter="url(#' + id + 'f)" color="' + (o.color || WALNUT) + '" style="color:' + (o.color || WALNUT) + '">' +
      ART.postmark({ id: id + 'p', season: o.season, date: o.date }) + '</g></g></svg>';
  }

  /* ───────── 글라신 봉투 ───────── */
  // 160 × 115 기준 선: 옆 날개 · 밑 날개(뒷면) · 위 날개. 반투명이라 앞에서도 겹친 자리가 비친다.
  function envLines(back) {
    var a = back ? 1 : 0.55;
    return '<svg class="env-lines" viewBox="0 0 160 115" preserveAspectRatio="none" aria-hidden="true">' +
      '<g fill="#fff" stroke="rgba(255,255,255,.75)" stroke-width=".35">' +
        '<path d="M0 0L18 8V107L0 115Z" fill-opacity="' + (0.16 * a) + '"/>' +
        '<path d="M160 0L142 8V107L160 115Z" fill-opacity="' + (0.16 * a) + '"/>' +
        '<path d="M0 115H160L155 15H92A12 12 0 0 1 68 15H5Z" fill-opacity="' + (0.15 * a) + '"/>' +
        (back ? '<path d="M0 0H160L152 30H8Z" fill-opacity=".38" stroke="rgba(255,255,255,.95)" stroke-width=".5"/>' : '<path d="M0 0H160L152 30H8Z" fill-opacity=".08" stroke-opacity=".4"/>') +
      '</g>' +
      '<path d="M0 .3H160" stroke="rgba(255,255,255,.9)" stroke-width=".6"/>' +
      '</svg>';
  }
  var envPhotos = [3, 4, 3, 5];
  $$('[data-env]').forEach(function (env, i) {
    var back = env.classList.contains('env--back');
    var html = '<span class="pc">' + photoHTML(pick(envPhotos[i % envPhotos.length]), 720) + '</span>' +
      '<span class="env-frost" aria-hidden="true"></span>' + envLines(back);
    if (!back) html += '<span class="env-logo" aria-hidden="true">TJKIM COLLECTION<span>연희동 2층</span></span>';
    if (back) html += '<span class="sticker sticker--kraft" aria-hidden="true">' + stickerSVG() + '</span>';
    env.insertAdjacentHTML('afterbegin', html);
    // 첫 화면 봉투에는 호두색 소인 하나 (끈이 분홍이라 도장은 호두색)
    if (env.closest('.desk')) {
      var imp = document.createElement('span');
      imp.className = 'imp';
      imp.style.cssText = 'left:76%;top:70%;--rot:-14deg;--op:.85;animation:none;mix-blend-mode:multiply';
      imp.innerHTML = impressionSVG({ season: ART.seasonOf(), date: ART.fmtDate(), color: WALNUT, seed: 42 });
      env.appendChild(imp);
    }
  });

  /* ───────── 띠지 묶음 ───────── */
  var stackPhotos = [6, 7];
  $$('[data-stack]').forEach(function (el, i) {
    el.innerHTML = '<span class="sk-card k1"></span><span class="sk-card k2"></span>' +
      '<span class="pc">' + photoHTML(pick(stackPhotos[i % 2]), 720) + '</span>' +
      '<span class="band"><span class="sticker sticker--cream">' + stickerSVG() + '</span>' +
      '<b>TJKIM<br>COLLECTION</b><i>연희동 2층</i><small>서대문구 증가로 12<br>연희우체국 2층</small></span>';
  });

  /* ───────── 고무 도장 옆모습 ───────── */
  function rubberSVG() {
    var g = 'rw' + (++uid);
    return '<defs><linearGradient id="' + g + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A6A4C"/><stop offset=".45" stop-color="#6E513A"/><stop offset="1" stop-color="#4A3526"/></linearGradient>' +
      '<linearGradient id="' + g + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A4433"/><stop offset=".5" stop-color="#3B2A1E"/><stop offset="1" stop-color="#2A1D14"/></linearGradient></defs>' +
      '<ellipse cx="13" cy="23" rx="11" ry="12" fill="url(#' + g + 'a)"/>' +
      '<ellipse cx="10" cy="18" rx="4" ry="3" fill="#fff" opacity=".18"/>' +
      '<path d="M22 17Q30 19 36 12V34Q30 27 22 29Z" fill="url(#' + g + 'a)"/>' +
      '<rect x="36" y="4" width="36" height="38" rx="2" fill="url(#' + g + 'b)"/>' +
      '<rect x="40" y="19" width="26" height="8" rx="1" fill="#EFE6D4" opacity=".9"/>' +
      '<text x="53" y="25" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="5" font-weight="700" fill="#3B2A1E">' + ART.fmtDate().slice(2) + '</text>' +
      '<rect x="72" y="5" width="3" height="36" fill="#8D7558"/>' +
      '<rect x="75" y="6" width="4.5" height="34" rx="1" fill="#2B2B2B"/>' +
      '<path d="M36 6H72" stroke="#fff" stroke-opacity=".12"/>';
  }
  $$('[data-rubber]').forEach(function (el) { el.innerHTML = rubberSVG(); });
  $$('[data-impression]').forEach(function (el) { el.innerHTML = impressionSVG({ season: ART.seasonOf(), date: ART.fmtDate(), color: WALNUT, seed: 7 }); });

  /* ───────── 이름표 카드 ───────── */
  var REP = /영인본|reproduction|replica|\bafter\b/i;
  function isRep(it) { return REP.test(it.title || ''); }
  var CAT = { MAP: '지도', PRINT: '판화 · 엽서', BOOK: '고서', OBJECT: '물건' };
  function labelHTML(it) {
    if (!it) return '';
    var rep = isRep(it), t = it.title || '';
    var cls = t.length > 110 ? ' xs' : t.length > 62 ? ' s' : '';
    return '<div class="lc-in">' +
      '<div class="lc-top"><span>TJKIM COLLECTION · 연희동 2층</span><span>No. 9,136 중 1</span></div>' +
      '<div class="lc-meta"><span class="no">' + esc(it.no) + '</span><span class="y">' + esc(it.year || '연도 미상') + '</span></div>' +
      '<p class="lc-title' + cls + '">' + esc(t) + '</p>' +
      '<p class="lc-maker">' + (it.maker ? '만든 이 · ' + esc(it.maker) : '만든 이 · 미상') + '</p>' +
      '<div class="lc-foot"><span class="lc-box ' + (rep ? 'off' : 'on') + '">진품</span><span class="lc-box ' + (rep ? 'on' : 'off') + '">복제</span>' +
      '<span class="lc-cat">' + esc(CAT[it.cat] || it.cat || '') + '</span></div></div>';
  }
  $$('[data-lc]').forEach(function (el) { el.innerHTML = labelHTML(pick(0)); });

  /* ───────── ④ 서랍 상자 열고 닫기 ───────── */
  var dbox = $('#dbox'), dboxBtn = $('#dboxBtn');
  function setBox(open) {
    dbox.classList.toggle('is-open', open);
    dboxBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
    dboxBtn.textContent = open ? '서랍 닫기' : '서랍 열기';
  }
  if (dbox) {
    dboxBtn.addEventListener('click', function () { setBox(!dbox.classList.contains('is-open')); });
    $('.dbox-stage').addEventListener('click', function () { setBox(!dbox.classList.contains('is-open')); });
  }

  /* ───────── 포장 고르기 ───────── */
  var ICO = {
    1: '<svg viewBox="0 0 64 46"><rect x="4" y="6" width="56" height="38" fill="#F6F0E3" stroke="#3B2A1E" stroke-width="1.5"/><path d="M4 6l28 16L60 6" fill="none" stroke="#3B2A1E" stroke-width="1.5"/><rect x="10" y="14" width="44" height="26" fill="#C8A97E" opacity=".35"/></svg>',
    2: '<svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="19" fill="#C8A97E" stroke="#3B2A1E" stroke-width="1.5"/><circle cx="23" cy="23" r="12" fill="none" stroke="#3B2A1E" stroke-width="1"/><text x="23" y="27" text-anchor="middle" font-family="IBM Plex Mono" font-size="9" fill="#3B2A1E">No.</text></svg>',
    3: '<svg viewBox="0 0 64 46"><rect x="4" y="8" width="56" height="34" fill="#F6F0E3" stroke="#3B2A1E" stroke-width="1.5"/><rect x="22" y="5" width="16" height="40" fill="#C8A97E" stroke="#3B2A1E" stroke-width="1.2"/></svg>',
    4: '<svg viewBox="0 0 64 46"><path d="M4 16h40v26H4z" fill="#3B2A1E"/><path d="M4 16l12-10h40L44 16z" fill="#5A4433"/><path d="M44 16l12-10v26L44 42z" fill="#2A1D14"/><rect x="18" y="24" width="12" height="6" fill="#EFE6D4"/></svg>',
    5: '<svg viewBox="0 0 64 46"><rect x="6" y="8" width="52" height="32" fill="#FBF7EE" stroke="#3B2A1E" stroke-width="1.5"/><path d="M11 15h42M11 22h30M11 28h36" stroke="#3B2A1E" stroke-width="1.4"/><rect x="11" y="32" width="4" height="4" fill="#3B2A1E"/></svg>',
    6: '<svg viewBox="0 0 64 46"><ellipse cx="14" cy="23" rx="9" ry="10" fill="#7A5B40"/><path d="M22 18q5 2 9-3v16q-4-5-9-3z" fill="#7A5B40"/><rect x="31" y="6" width="22" height="34" rx="2" fill="#3B2A1E"/><rect x="53" y="7" width="4" height="32" fill="#2B2B2B"/></svg>',
    7: '<svg viewBox="0 0 64 46"><path d="M14 14h30v30H14z" fill="#C8A97E" stroke="#3B2A1E" stroke-width="1.3"/><path d="M44 14l8-4v30l-8 4z" fill="#A88A60"/><path d="M22 14q7-12 14 0" fill="none" stroke="#3B2A1E" stroke-width="1.6"/></svg>',
    8: '<svg viewBox="0 0 64 46"><rect x="8" y="10" width="48" height="30" fill="#F6F0E3" stroke="#3B2A1E" stroke-width="1.2"/><rect x="34" y="10" width="5" height="30" fill="#FF3E8A"/><rect x="8" y="22" width="48" height="5" fill="#FF3E8A"/><path d="M36 24c-6-9-14-8-12-3s8 5 12 3c6-9 14-8 12-3s-8 5-12 3" fill="#FF3E8A" stroke="#C81E62"/></svg>'
  };
  var NAMES = { 1: '글라신 봉투', 2: '봉인 스티커', 3: '세트 띠지', 4: '엽서 서랍 상자', 5: '진품 이름표 카드', 6: '방문 소인 도장', 7: '쇼핑백', 8: '분홍 끈' };
  var CIRC = ['', '①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
  var coTiles = $('#coTiles');
  coTiles.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(function (k) {
    return '<li class="co-tile" data-k="' + k + '"><span class="co-ico" aria-hidden="true">' + ICO[k] + '</span><b>' + CIRC[k] + ' ' + NAMES[k] + '</b><span class="mono state">안 나감</span></li>';
  }).join('');
  var qty = $('#qty'), real = $('#real'), gift = $('#gift');
  var PER_BOX = 60;
  function choose() {
    var n = Math.max(1, Math.min(99, parseInt(qty.value, 10) || 1));
    var r = real.checked, g = gift.checked;
    var on = {}, why = [], sum;
    if (g) {
      on[4] = on[8] = on[7] = 1;
      var boxes = Math.ceil(n / PER_BOX);
      sum = '선물 포장: 엽서 서랍 상자' + (boxes > 1 ? ' ' + boxes + '개' : '') + ' + 분홍 끈';
      why.push('<b>선물</b>이라 ④ 서랍 상자에 담고 ⑧ 분홍 끈을 묶어요 (장수와 상관없이).');
      why.push('⑦ 쇼핑백에 넣어 들고 가기 편하게.');
    } else if (n >= 11) {
      on[4] = on[7] = 1;
      var bx = Math.ceil(n / PER_BOX);
      sum = '많이 산 손님: 엽서 서랍 상자' + (bx > 1 ? ' ' + bx + '개' : '') + ' + 쇼핑백';
      why.push('엽서 <b class="mono">' + n + '</b>장 — 10장이 넘어서 ④ 서랍 상자 (상자 하나에 약 ' + PER_BOX + '장, 예시).');
      why.push('⑦ 쇼핑백에 넣어 드려요. 끈은 선물일 때만.');
    } else if (n >= 3) {
      on[3] = on[2] = 1;
      sum = '세트: 크라프트 띠지 묶음';
      why.push('엽서 <b class="mono">' + n + '</b>장 — 3~10장은 ③ 띠지로 묶고, 겹치는 곳을 ② 스티커로 봉인.');
    } else {
      on[1] = on[2] = 1;
      sum = '기본: 글라신 봉투 + 봉인 스티커';
      why.push('엽서 <b class="mono">' + n + '</b>장 — 1~2장은 ① 글라신 봉투에 넣고 ② 스티커로 날개를 닫아요.');
    }
    on[6] = 1;
    why.push('⑥ 방문 소인 도장은 손님이 직접 — ' + (on[1] ? '봉투' : on[3] ? '띠지' : '상자 이름표 · 봉투') + '에 오늘 날짜를 찍어요.');
    if (r) {
      on[5] = 1;
      sum += ' + 이름표 카드';
      why.push('<span class="extra">진품</span>이 있어서 무산성 슬리브 + 보드에 끼우고 ⑤ 이름표 카드를 함께 넣어요 (슬리브 · 보드는 기성품).');
    }
    var accentRibbon = !!on[8];
    $$('.co-tile', coTiles).forEach(function (t) {
      var k = +t.dataset.k, isOn = !!on[k];
      t.classList.toggle('on', isOn);
      t.classList.toggle('accent', isOn && ((k === 8 && accentRibbon) || (k === 6 && !accentRibbon)));
      $('.state', t).textContent = isOn ? '나감' : '안 나감';
    });
    $('#coSum').innerHTML = '<span class="mono">' + n + '장</span>' + (r ? ' · 진품' : '') + (g ? ' · 선물' : '') + ' → ' + esc(sum);
    $('#coWhy').innerHTML = why.map(function (w) { return '<li>' + w + '</li>'; }).join('');
    $('#coAccent').innerHTML = '<span class="dot" aria-hidden="true"></span>' + (accentRibbon
      ? '이 포장의 강조색은 <b>분홍 끈</b>. 도장 잉크는 호두색으로 — 한 포장 = 한 강조색.'
      : '이 포장의 강조색은 <b>분홍 도장 잉크</b> (손님이 고르면). 끈은 묶지 않아요 — 한 포장 = 한 강조색.');
    $$('.quick button').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.q === n ? 'true' : 'false'); });
    if (String(n) !== qty.value) qty.value = n;
  }
  qty.addEventListener('input', choose);
  qty.addEventListener('change', choose);
  real.addEventListener('change', choose);
  gift.addEventListener('change', choose);
  $$('.qty-btn').forEach(function (b) { b.addEventListener('click', function () { qty.value = Math.max(1, Math.min(99, (parseInt(qty.value, 10) || 1) + (+b.dataset.step))); choose(); }); });
  $$('.quick button').forEach(function (b) { b.addEventListener('click', function () { qty.value = b.dataset.q; choose(); }); });
  choose();

  /* ───────── 도장 찍어 보기 ───────── */
  var stampEnv = $('#stampEnv'), layer = $('#impLayer');
  var state = { season: ART.seasonOf(), ink: 'walnut', count: 0 };
  var TODAY = ART.fmtDate();
  $('#todayTxt').textContent = TODAY;
  var seasonBtns = $('#seasonBtns');
  seasonBtns.innerHTML = ['spring', 'summer', 'autumn', 'winter'].map(function (s) {
    return '<button type="button" class="season" data-season="' + s + '" aria-pressed="' + (s === state.season ? 'true' : 'false') + '">' +
      '<svg viewBox="0 0 16 16" aria-hidden="true" color="currentColor">' + ART.motifG(s, 0, 0, 16) + '</svg>' + ART.MOTIFS[s].ko + '</button>';
  }).join('');
  $$('.season', seasonBtns).forEach(function (b) {
    b.addEventListener('click', function () {
      state.season = b.dataset.season;
      $$('.season', seasonBtns).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    });
  });
  function inkColor() { return state.ink === 'pink' ? PINK : WALNUT; }
  function inkRule() {
    $('#inkRule').textContent = state.ink === 'pink'
      ? '분홍 잉크를 쓰면 이 봉투의 강조색은 도장 — 분홍 끈은 묶지 않아요. 이 봉투의 도장은 모두 같은 색으로 바뀝니다.'
      : '호두색 잉크: 분홍은 선물 끈에 남겨 둡니다. 한 포장 = 한 강조색.';
  }
  $$('.ink').forEach(function (b) {
    b.addEventListener('click', function () {
      state.ink = b.dataset.ink;
      $$('.ink').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var c = inkColor();
      $$('.ink-g', layer).forEach(function (g) { g.setAttribute('color', c); g.style.color = c; });
      inkRule();
    });
  });
  inkRule();
  function updCount() { $('#stampCount').textContent = '찍은 도장 ' + state.count + '개' + (state.count ? ' · ' + TODAY : ''); }
  function stampAt(px, py) {
    var R = Math.random;
    var el = document.createElement('span');
    el.className = 'imp';
    el.style.left = px.toFixed(2) + '%';
    el.style.top = py.toFixed(2) + '%';
    el.style.setProperty('--rot', ((R() - 0.5) * 36).toFixed(1) + 'deg');
    el.style.setProperty('--op', (0.72 + R() * 0.22).toFixed(2));
    el.innerHTML = impressionSVG({ season: state.season, date: TODAY, color: inkColor(), seed: Math.floor(R() * 1e9) });
    layer.appendChild(el);
    var all = layer.children;
    while (all.length > 60) layer.removeChild(all[0]);
    state.count++;
    updCount();
  }
  stampEnv.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    var r = stampEnv.getBoundingClientRect();
    // 봉투가 살짝 돌아가 있어도 상자 기준 비율이면 충분
    stampAt((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
  });
  stampEnv.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stampAt(15 + Math.random() * 70, 18 + Math.random() * 64); }
  });
  $('#stampRandom').addEventListener('click', function () { stampAt(15 + Math.random() * 70, 18 + Math.random() * 64); });
  $('#stampReset').addEventListener('click', function () { layer.innerHTML = ''; state.count = 0; updCount(); });
  updCount();

  /* ───────── 이름표 카드 만들기 ───────── */
  var lcSearch = $('#lcSearch'), lcResults = $('#lcResults'), lcBig = $('#lcBig'), lcPhoto = $('#lcPhoto');
  var current = null;
  function byNo(no) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].no === no) return ITEMS[i]; return null; }
  var SUG = [pick(0), byNo('APKC240815151'), byNo('APKC240606093'), byNo('APKC240612115'), byNo('AM20130530125'), byNo('APKC210222103')]
    .filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  $('#lcSug').innerHTML = SUG.map(function (it, i) {
    return '<button type="button" data-i="' + i + '" title="' + esc(it.title) + '">' + (isRep(it) ? '복제 · ' : '') + esc(it.title.replace(/^Postcards?:\s*/i, '').slice(0, 26)) + '</button>';
  }).join('');
  $$('#lcSug button').forEach(function (b) { b.addEventListener('click', function () { select(SUG[+b.dataset.i]); }); });

  function select(it) {
    current = it;
    lcBig.innerHTML = labelHTML(it);
    lcPhoto.innerHTML = photoHTML(it, 640);
    var rep = isRep(it), m = (it.title.match(REP) || [])[0];
    $('#lcAuth').innerHTML = rep
      ? '<b>복제</b> — 제목에 "' + esc(m) + '" 이 있어서 복제로 표시했어요. 카드를 내기 전에 사람이 한 번 더 확인합니다.'
      : '<b>진품</b> — 제목에 영인본 · Reproduction · replica · after 표시가 없어요. 카드를 내기 전에 사람이 한 번 더 확인합니다.';
    $$('.lc-res', lcResults).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.no === it.no ? 'true' : 'false'); });
  }
  function search() {
    var q = lcSearch.value.trim().toLowerCase(), list;
    if (!q) list = PC.slice(0, 8);
    else {
      var words = q.split(/\s+/);
      list = ITEMS.filter(function (it) {
        var hay = (it.title + ' ' + it.no + ' ' + (it.maker || '') + ' ' + (it.year || '')).toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) >= 0; });
      });
    }
    var total = list.length;
    list = list.slice(0, 12);
    $('#lcCount').textContent = q ? ('"' + lcSearch.value.trim() + '" ' + total.toLocaleString('ko-KR') + '건' + (total > 12 ? ' · 앞 12건' : '')) : '소장 엽서 ' + PC.length + '점 중 8점';
    lcResults.innerHTML = list.length ? list.map(function (it) {
      return '<li><button type="button" class="lc-res" data-no="' + esc(it.no) + '" aria-pressed="' + (current && current.no === it.no ? 'true' : 'false') + '">' +
        '<span class="pc">' + photoHTML(it, 120) + '</span><span><b>' + esc(it.title) + '</b><span>' + esc(it.no) + ' · ' + esc(it.year || '연도 미상') + (isRep(it) ? ' · <em class="rep">복제</em>' : '') + '</span></span></button></li>';
    }).join('') : '<li class="fine">찾는 물건이 없어요. 다른 낱말로 찾아 보세요.</li>';
    $$('.lc-res', lcResults).forEach(function (b) { b.addEventListener('click', function () { select(byNo(b.dataset.no)); }); });
  }
  var st;
  lcSearch.addEventListener('input', function () { clearTimeout(st); st = setTimeout(search, 120); });
  search();
  select(pick(0));

  $('#lcPrint').addEventListener('click', function () {
    if (!current) return;
    var sheet = $('#printSheet');
    sheet.innerHTML = '<p class="ps-head">TJKIM COLLECTION · 진품 이름표 카드 90 × 55 mm (실제 크기) · ' + esc(current.no) + ' · 재단 표시 안쪽을 자르세요 · 인쇄 배율 100%</p>' +
      '<div class="ps-crop"><div class="lc">' + labelHTML(current) + '</div>' +
      '<i class="h" style="left:-8mm;top:0"></i><i class="h" style="right:-8mm;top:0"></i><i class="h" style="left:-8mm;bottom:0"></i><i class="h" style="right:-8mm;bottom:0"></i>' +
      '<i class="v" style="top:-8mm;left:0"></i><i class="v" style="top:-8mm;right:0"></i><i class="v" style="bottom:-8mm;left:0"></i><i class="v" style="bottom:-8mm;right:0"></i></div>';
    document.documentElement.classList.add('print-label');
    setTimeout(function () { window.print(); }, 50);
  });
  window.addEventListener('afterprint', function () { document.documentElement.classList.remove('print-label'); });

  /* ───────── 칼선 도면 목록 ───────── */
  var DIES = [
    { f: 'envelope-glassine.svg', n: '① 글라신 봉투', d: '완성 160 × 115 · 날개 30 · 옆 · 밑 풀 날개' },
    { f: 'sticker-postmark-40.svg', n: '② 봉인 스티커', d: '지름 40 · 반칼' },
    { f: 'bellyband-45x230.svg', n: '③ 세트 띠지', d: '45 × 230 · 바깥 면 + 안쪽 지도 무늬' },
    { f: 'drawer-box-sleeve.svg', n: '④ 서랍 상자 — 슬리브', d: '바깥 115 × 30.5 × 155 · 판지 1.5' },
    { f: 'drawer-box-tray.svg', n: '④ 서랍 상자 — 서랍', d: '안쪽 152 × 108 × 25 · 손잡이 구멍' },
    { f: 'label-card-90x55.svg', n: '⑤ 진품 이름표 카드', d: '90 × 55 · 안전선 4' },
    { f: 'stamp-35.svg', n: '⑥ 방문 소인 도장', d: '지름 35 · 고무판용 반전 + 미리보기' }
  ];
  var sheets = {};
  (window.TJ022_DIELINES || []).forEach(function (d) { sheets[d.file] = d; });
  $('#dieGrid').innerHTML = DIES.map(function (d) {
    var s = sheets[d.f];
    return '<li class="die"><a class="die-img" href="print/' + d.f + '" target="_blank" rel="noopener" aria-label="' + esc(d.n) + ' 도면 크게 보기"><img src="print/' + d.f + '" alt="' + esc(d.n) + ' 칼선 도면 미리보기"></a>' +
      '<div class="die-body"><b>' + esc(d.n) + '</b><span>' + esc(d.d) + '</span><span class="mono">' + d.f + (s ? ' · 도면 ' + s.W + ' × ' + s.H + ' mm' : '') + '</span>' +
      '<div class="die-links"><a href="print/' + d.f + '" target="_blank" rel="noopener">열기</a><a href="print/' + d.f + '" download>내려받기</a></div></div></li>';
  }).join('');
  if (window.TJ022_DIELINES) $('#pdfMeta').textContent = window.TJ022_DIELINES.length + '쪽 · 쪽마다 실제 크기';
})();
