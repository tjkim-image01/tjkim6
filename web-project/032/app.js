/* 기획안 032 · TJKIM SHOP (그림 쇼핑몰형) — 시안 스크립트
   - 008 소장품 목록과 공통 주문 서버 /__shop/ 을 사용한다.
   - 화면: #/ 홈 · #list?... 목록 · #item/품번 상세. 장바구니·찜은 localStorage.
   - 가격·순위·판매 상태·후기·공간 추천은 모두 "예시" 이다. */
(function () {
  'use strict';

  var RAW = (window.TJ_PHOTO_ITEMS || []).slice();
  var TP = window.TJPhoto || null;
  var MAPS = window.TMECCA_MAPS || [];

  /* ---------- 작은 도구 ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function fmt1(n) { return (Math.round(n * 10) / 10).toString(); }

  /* ---------- 분류표 ---------- */
  var CAT = {
    MAP: { ko: '옛 지도', en: 'Maps' },
    PRINT: { ko: '판화·포스터', en: 'Prints' },
    BOOK: { ko: '고서', en: 'Books' },
    OBJECT: { ko: '오브제', en: 'Objects' },
    REPRO: { ko: '프린트·액자 (복제)', en: 'Reproductions' }
  };
  // 가격대 등급 → 예시 범위 (실제 판매가 아님)
  var TIER = {
    A: { short: 'A', label: '10만 원 이하' },
    B: { short: 'B', label: '10~60만 원' },
    C: { short: 'C', label: '60~250만 원' },
    D: { short: 'D', label: '250만 원 이상·상담' },
    ask: { short: '', label: '가격 상담' }
  };
  var TIER_ORDER = { A: 0, B: 1, C: 2, D: 3 };
  function tierKey(it) { return TIER[it.tier] ? it.tier : 'ask'; }
  function priceLabel(it) { return TIER[it.tier] ? TIER[it.tier].label : '가격 상담'; }
  var FRAME = {
    none: { ko: '액자 없음', add: 0, note: '원본만 보내 드려요 (중성지 폴더 포함 · 예시)' },
    museum: { ko: '뮤지엄 프레임', add: 25, note: '중성 매트 + UV 차단 아크릴 · 예시 +25만 원' },
    wood: { ko: '우드 프레임', add: 12, note: '원목 얇은 틀 + 매트 · 예시 +12만 원' }
  };

  var ERA = [
    { k: '16', ko: '1600년 이전', test: function (y) { return y && y < 1600; } },
    { k: '17', ko: '17세기', test: function (y) { return y >= 1600 && y < 1700; } },
    { k: '18', ko: '18세기', test: function (y) { return y >= 1700 && y < 1800; } },
    { k: '19', ko: '19세기', test: function (y) { return y >= 1800 && y < 1900; } },
    { k: '20', ko: '20세기 이후', test: function (y) { return y >= 1900; } },
    { k: 'x', ko: '연도 미상', test: function (y) { return !y; } }
  ];
  function eraOf(it) { for (var i = 0; i < ERA.length; i++) if (ERA[i].test(it.yearNum)) return ERA[i]; return ERA[5]; }

  // 지역: 제목에 적힌 낱말로만 단순 판정 (설명문 속 언급은 보지 않음)
  var REGION = [
    { k: 'KR', ko: '한국', re: /kor[ea]a|corea|cor[ée]e|coree|chos[eoö]n|seoul|keijo|quelpaert|dok ?do|kau-li|조선|한국|대한|서울|경성|제주|독도|평양|朝鮮|韓/i },
    { k: 'JP', ko: '일본', re: /japan|japon|iapon|giapone|giappone|nippon|ukioe|ukiyo|일본|日本|동경|東京/i },
    { k: 'CN', ko: '중국', re: /china|chine\b|chinois|sinarum|sinensis|cina\b|tartar|peking|pekin|manchu|중국|청국|만주|北京|支那/i },
    { k: 'AS', ko: '아시아', re: /asia|asie|asien|indies|indien|east india|orient|pacific|동남아|아시아|태평양/i },
    { k: 'WD', ko: '세계', re: /world|orbis|mappemonde|planisph|hemisph|globe terrestre|globus|terrarum|세계|만국/i },
    { k: 'ET', ko: '기타', re: null }
  ];
  function regionsOf(it) {
    var t = it.title || '', out = [];
    REGION.forEach(function (r) { if (r.re && r.re.test(t)) out.push(r.k); });
    if (!out.length) out.push('ET');
    return out;
  }
  function regionKo(k) { for (var i = 0; i < REGION.length; i++) if (REGION[i].k === k) return REGION[i].ko; return ''; }

  var SUB = {
    ukiyo: { ko: '우키요에 · 목판화', re: /ukioe|ukiyo|우키요에|목판화|woodblock/i },
    news: { ko: '신문 화보', re: /petit journal|illustration|illustrated|london news|graphic|harper|journal|gazette|신문|화보/i },
    poster: { ko: '포스터', re: /poster|포스터|lobby card/i },
    photo: { ko: '사진 · 엽서', re: /photo|사진|postcard|엽서/i }
  };

  // 기획전 3개 — 데이터에 적힌 낱말로만 고른다
  var THEMES = [
    { k: 'sea', title: '동해 · 한국해 표기 지도',
      lead: '제목이나 설명에 ‘Sea of Corea’ · ‘Mer de Corée’ · ‘동해’ 같은 바다 이름이 적힌 옛 지도만 모았어요.',
      test: function (it) { return it.cat === 'MAP' && /east sea|sea of cor[eé]a|mer de cor[eé]e|mare di corea|mer orientale|oriental sea|동해|한국해/i.test(it.title + ' ' + it.desc); } },
    { k: 'joseon', title: '그림으로 남은 조선',
      lead: '제목에 ‘조선’ · ‘Corea’ · ‘Korea’ 가 들어간 1950년 이전 판화와 화보. 외국이 조선을 어떻게 그렸는지 볼 수 있어요.',
      cover: /ukioe/i,
      test: function (it) { return it.cat === 'PRINT' && it.yearNum && it.yearNum < 1950 && REGION[0].re.test(it.title); } },
    { k: 'news', title: '근대 신문 화보',
      lead: '‘Le Petit Journal’ · ‘L’Illustration’ 처럼 19~20세기 신문과 화보 지면. 액자에 넣으면 이야기가 있는 그림이 됩니다.',
      cover: /petit journal/i,
      test: function (it) { return it.cat === 'PRINT' && SUB.news.re.test(it.title); } }
  ];

  // 공간별 추천 — 크기·종류로 고른 가벼운 예시
  var SPACES = [
    { k: 'living', ko: '거실', hint: '긴 변 60cm 이상의 지도·판화', test: function (it) { return (it.cat === 'MAP' || it.cat === 'PRINT') && it._size && Math.max(it._size.w, it._size.h) >= 60; } },
    { k: 'study', ko: '서재', hint: '고서와 긴 변 45cm 이하의 작은 지도', test: function (it) { return it.cat === 'BOOK' || (it.cat === 'MAP' && it._size && Math.max(it._size.w, it._size.h) <= 45); } },
    { k: 'office', ko: '사무실', hint: '세계 · 아시아 지도', test: function (it) { return it.cat === 'MAP' && (it._reg.indexOf('WD') > -1 || it._reg.indexOf('AS') > -1); } },
    { k: 'cafe', ko: '카페', hint: '우키요에 · 신문 화보 · 포스터', test: function (it) { return it.cat === 'PRINT' && (SUB.ukiyo.re.test(it.title) || SUB.news.re.test(it.title) || SUB.poster.re.test(it.title)); } }
  ];

  /* ---------- 크기 읽기 (cm / mm 만) ---------- */
  function parseSize(s) {
    if (!s) return null;
    var t = String(s).replace(/(\d),(\d)/g, '$1.$2');
    var m = t.match(/(\d+(?:\.\d+)?)\s*(cm|mm)?\s*[x×X*]\s*(\d+(?:\.\d+)?)\s*(cm|mm)\b/i);
    if (!m) return null;
    var unit = (m[4] || m[2] || 'cm').toLowerCase();
    var k = unit === 'mm' ? 0.1 : 1;
    var a = parseFloat(m[1]) * k, b = parseFloat(m[3]) * k;
    if (!(a >= 3 && b >= 3 && a <= 900 && b <= 900)) return null;
    return { w: a, h: b };
  }

  /* ---------- 데이터 정리 ---------- */
  var BYNO = Object.create(null);
  RAW.forEach(function (it) {
    it.desc = it.desc || '';
    it._reg = regionsOf(it);
    it._era = eraOf(it);
    it._repro = /reproduction|복제|영인|facsimile|replica/i.test(it.title);
    it.nimg = it.img.length;
    it._pending = !it.nimg || !!it.ambiguous;
    it._sold = !it._pending && !it.added && hash(it.no) % 10 === 0;                // 지난 작품(판매 완료) — 예시 표시
    it._size = parseSize(it.size);
    it._hay = (it.title + ' ' + it.maker + ' ' + it.no).toLowerCase();
    it._rec = (it._reg[0] === 'KR' ? 3 : 0) + Math.min(it.nimg || 1, 4) * 0.5 + (it.tier === 'C' ? 1 : 0) + (hash('r' + it.no) % 100) / 100;
    if (!BYNO[it.no]) BYNO[it.no] = it;
  });
  // 제목이 같더라도 품번별로 보여 준다.
  var CATALOG = Object.values(BYNO);
  var BATCH = { recent: '12월 26일 신규 사진', added: '12월 27일 신규 품번', linked: '사진 연결됨', pending: '사진 연결 대기' };
  function kindOf(it) { return it._repro ? 'REPRO' : it.cat; }
  function badgeOf(it) {
    if (it._pending) return { cls: 'b-sold', ko: it.ambiguous ? '품번 확인 중' : '사진 연결 대기' };
    if (it._sold) return { cls: 'b-sold', ko: '지난 작품' };
    if (it._repro) return { cls: 'b-repro', ko: '프린트(복제)' };
    return { cls: 'b-orig', ko: '원본' };
  }

  /* ---------- 저장 (localStorage) ---------- */
  var LS = {
    get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 */ } }
  };
  var cart = LS.get('tj032.cart', []);   // [{no, frame}]
  var wish = LS.get('tj032.wish', []);   // [no]
  function inCart(no) { return cart.some(function (c) { return c.no === no; }); }
  function inWish(no) { return wish.indexOf(no) > -1; }
  function saveBag() {
    LS.set('tj032.cart', cart); LS.set('tj032.wish', wish);
    var cc = $('#cartCount'), wc = $('#wishCount');
    cc.textContent = cart.length; cc.hidden = !cart.length;
    wc.textContent = wish.length; wc.hidden = !wish.length;
    $('#bagCartN').textContent = cart.length; $('#bagWishN').textContent = wish.length;
    $$('[data-wish]').forEach(function (b) { var on = inWish(b.getAttribute('data-wish')); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  }
  function toggleWish(no) {
    var i = wish.indexOf(no);
    if (i > -1) { wish.splice(i, 1); toast('찜 목록에서 뺐어요'); } else { wish.unshift(no); toast('찜 목록에 담았어요'); }
    saveBag(); if (bagOpen) renderBag();
  }
  function addCart(no, frame) {
    var it = BYNO[no]; if (!it) return;
    if (it._pending) { toast('사진과 품번을 확인 중입니다'); return; }
    if (it._sold) { toast('지난 작품(판매 완료 · 예시)은 담을 수 없어요'); return; }
    var c = cart.filter(function (x) { return x.no === no; })[0];
    if (c) { c.frame = frame || c.frame; toast('이미 담긴 작품이에요 · 액자 옵션을 바꿨어요'); }
    else { cart.unshift({ no: no, frame: frame || 'none' }); toast('장바구니에 담았어요 · 원본은 한 점뿐이에요'); }
    saveBag(); openBag('cart');
  }

  /* ---------- 사진 ---------- */
  var ICON = {
    MAP: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M7 12l11-4 12 4 11-4v28l-11 4-12-4-11 4z"/><path d="M18 8v28M30 12v28"/></svg>',
    PRINT: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><rect x="10" y="7" width="28" height="34"/><path d="M15 30l7-8 5 5 4-4 3 3"/><circle cx="30" cy="15" r="2.5"/></svg>',
    BOOK: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M24 13c-5-4-11-4-16-2v26c5-2 11-2 16 2 5-4 11-4 16-2V11c-5-2-11-2-16 2z"/><path d="M24 13v26"/></svg>',
    OBJECT: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M18 8h12M20 8c0 6-8 9-8 19a12 12 0 0 0 24 0c0-10-8-13-8-19"/><path d="M13 27h22"/></svg>',
    REPRO: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><rect x="7" y="7" width="34" height="34"/><rect x="13" y="13" width="22" height="22"/><path d="M16 31l6-7 4 4 3-3 3 3"/></svg>',
    THEME: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M9 14h30v24H9z"/><path d="M14 9h20M18 20h12M18 26h12M18 32h7"/></svg>'
  };
  // 검토한 008 미리보기는 로컬 파일이고 나머지는 Drive 사진 ID다.
  function photoTag(id, opts) {
    if (!id.startsWith('photos/')) return TP.tag(id, opts);
    return '<img src="../008/' + esc(id) + '" alt="' + esc(opts.alt) + '" class="' + esc(opts.cls) +
      '" loading="' + (opts.eager ? 'eager' : 'lazy') + '" decoding="async" onerror="TJPhoto.onMissing(this)">';
  }
  function phBox(it, w, opts) {
    opts = opts || {};
    var id = it.img && it.img[opts.idx || 0];
    var img = (TP && id) ? photoTag(id, { w: w, alt: opts.alt != null ? opts.alt : '', cls: 'ph-img', eager: !!opts.eager }) : '';
    // 사진이 안 뜨면 글자 카드: 아이콘 + 품번만 (제목은 카드 본문에 이미 있으므로 두 번 쓰지 않음)
    return '<div class="ph' + (img ? '' : ' no-photo') + (opts.cls ? ' ' + opts.cls : '') + '">' + img +
      '<div class="ph-fb" aria-hidden="true">' + ICON[kindOf(it)] + '<span>' + esc(CAT[kindOf(it)].ko) + '</span><small>' + esc(it.no) + '</small></div></div>';
  }
  if (TP) TP.onMissing = function (img) {
    var rp = img.getAttribute('data-replica');
    if (rp) {                                    // 첫 화면 배너: 영인본 지도 이미지로 바꿔 끼움
      img.onerror = null; img.classList.remove('is-missing'); img.src = rp;
      var cap = $('#heroCap'); if (cap) cap.textContent = '사진을 불러오지 못해 영인본 지도 이미지로 대신 보여 드려요';
      return;
    }
    var box = img.closest('.ph'); if (box) box.classList.add('no-photo');
    var th = img.closest('.thumb'); if (th) th.hidden = true;
    var wv = img.closest('.wv-art'); if (wv) wv.classList.add('no-photo');
  };

  /* ---------- 카드 ---------- */
  function tagsOf(it) {   // 꼬리표는 2개까지: 시대 · 지역
    var t = [it._era.ko];
    if (it._reg[0] !== 'ET') t.push(regionKo(it._reg[0]));
    return t.slice(0, 2);
  }
  function card(it, o) {
    o = o || {};
    var b = badgeOf(it);
    return '<article class="card' + (it._sold ? ' is-sold' : '') + '">' +
      '<a class="card-link" href="#item/' + encodeURIComponent(it.no) + '">' +
        phBox(it, o.w || 480, { eager: o.eager }) +
        (o.rank ? '<span class="rank">' + o.rank + '</span>' : '') +
        '<div class="card-body">' +
          '<div class="tags">' + tagsOf(it).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
          '<h3 class="card-title">' + esc(it.title) + '</h3>' +
          '<p class="card-meta">' + esc(clean(it.maker) || '제작자 미상') + '</p>' +
          '<p class="card-price"><span class="ex">예시</span> ' + esc(priceLabel(it)) + '</p>' +
        '</div>' +
      '</a>' +
      '<span class="badge ' + b.cls + '">' + b.ko + '</span>' +
      '<button class="wish" data-wish="' + esc(it.no) + '" aria-pressed="false" aria-label="찜하기">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>' +
      '</button>' +
    '</article>';
  }

  /* ---------- 메뉴 (메가메뉴 · 모바일 서랍 공용 분류표) ---------- */
  var MENU = [
    { h: '베스트', links: [['TOP 100', '#list?top=1'], ['실시간 베스트 (예시 순위)', '#home/best'], ['새로 들어온 작품', '#home/new'], ['지난 작품', '#list?past=1']] },
    { h: '옛 지도', links: [['전체', '#list?cat=MAP'], ['한국 · 조선', '#list?cat=MAP&region=KR'], ['일본', '#list?cat=MAP&region=JP'], ['중국', '#list?cat=MAP&region=CN'], ['아시아', '#list?cat=MAP&region=AS'], ['세계', '#list?cat=MAP&region=WD']] },
    { h: '판화 · 포스터', links: [['전체', '#list?cat=PRINT'], ['우키요에 · 목판화', '#list?cat=PRINT&sub=ukiyo'], ['신문 화보', '#list?cat=PRINT&sub=news'], ['포스터', '#list?cat=PRINT&sub=poster'], ['사진 · 엽서', '#list?cat=PRINT&sub=photo']] },
    { h: '고서 · 오브제', links: [['고서 전체', '#list?cat=BOOK'], ['오브제 전체', '#list?cat=OBJECT'], ['프린트 · 액자 (복제)', '#list?cat=REPRO']] },
    { h: '테마 · 기획전', links: THEMES.map(function (t) { return [t.title, '#list?theme=' + t.k]; }) },
    { h: '공간별', links: SPACES.map(function (s) { return [s.ko + ' 추천 예시', '#list?space=' + s.k]; }) },
    { h: '가격대 (예시)', links: Object.keys(TIER).map(function (k) { return [TIER[k].label, '#list?tier=' + k]; }) }
  ];
  function menuHTML() {
    return MENU.map(function (c) {
      return '<div class="mega-col"><h4>' + esc(c.h) + '</h4><ul>' +
        c.links.map(function (l) { return '<li><a href="' + l[1] + '">' + esc(l[0]) + '</a></li>'; }).join('') + '</ul></div>';
    }).join('');
  }
  $('#megaGrid').innerHTML = menuHTML() + '<p class="mega-note">가격대는 예시입니다.</p>';
  $('#navDrawerBody').innerHTML = MENU.map(function (c, i) {
    return '<details class="dr-sec"' + (i < 2 ? ' open' : '') + '><summary>' + esc(c.h) + '</summary><ul>' +
      c.links.map(function (l) { return '<li><a href="' + l[1] + '">' + esc(l[0]) + '</a></li>'; }).join('') + '</ul></details>';
  }).join('');

  var mega = $('#mega'), megaTimer = null;
  function showMega() { clearTimeout(megaTimer); mega.hidden = false; }
  function hideMega(now) { clearTimeout(megaTimer); if (now) { mega.hidden = true; return; } megaTimer = setTimeout(function () { mega.hidden = true; }, 160); }
  // 큰 분류표는 상단 메뉴의 "전체 분류"에 붙는다. 메뉴 단추가 보이는 좁은 화면에서는 분류 서랍이 대신 열린다.
  function wideMenu() { return getComputedStyle($('.tjm-btn')).display === 'none'; }
  mega.addEventListener('mouseenter', showMega);
  mega.addEventListener('mouseleave', function () { hideMega(); });
  mega.addEventListener('focusout', function (e) { if (!mega.contains(e.relatedTarget)) hideMega(true); });
  mega.addEventListener('click', function (e) { if (e.target.closest('a')) hideMega(true); });

  /* ---------- 서랍 ---------- */
  var scrim = $('#scrim'), bagOpen = false, bagTab = 'cart', lastFocus = null;
  function openSide(el) {
    lastFocus = document.activeElement;
    closeSides(true);
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); scrim.hidden = false;
    document.body.classList.add('locked');
    var f = el.querySelector('button, a, input'); if (f) f.focus();
  }
  function closeSides(silent) {
    $$('.side.open').forEach(function (s) { s.classList.remove('open'); s.setAttribute('aria-hidden', 'true'); });
    scrim.hidden = true; bagOpen = false; document.body.classList.remove('locked');
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus();
    if (!silent && location.hash==='#checkout' && $('#editBag')) window.dispatchEvent(new Event('order-bag-closed'));
  }
  function openBag(tab) { bagTab = tab || bagTab; renderBag(); openSide($('#bag')); bagOpen = true; }
  // "전체 분류"를 누르면 넓은 화면에서는 큰 분류표, 좁은 화면에서는 분류 서랍이 열린다
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-open-menu]')) return;
    e.preventDefault();
    if (wideMenu()) {
      showMega();
      mega.querySelector('a').focus({ preventScroll: true });
    } else openSide($('#navDrawer'));
  });
  $('#cartOpen').addEventListener('click', function () { openBag('cart'); });
  $('#wishOpen').addEventListener('click', function () { openBag('wish'); });
  scrim.addEventListener('click', function () { closeSides(); });
  $$('[data-close-side]').forEach(function (b) { b.addEventListener('click', function () { closeSides(); }); });
  $('#navDrawer').addEventListener('click', function (e) { if (e.target.closest('a')) closeSides(true); });
  $$('[data-bagtab]').forEach(function (b) { b.addEventListener('click', function () { bagTab = b.getAttribute('data-bagtab'); renderBag(); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if ($('.side.open')) closeSides(); hideMega(true); }
  });

  function renderBag() {
    $$('[data-bagtab]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-bagtab') === bagTab ? 'true' : 'false'); });
    var body = $('#bagBody'), foot = $('#bagFoot');
    if (bagTab === 'cart') {
      if (!cart.length) { body.innerHTML = '<p class="empty">장바구니가 비어 있어요.<br><a href="#list?top=1">TOP 100 보러 가기</a></p>'; foot.innerHTML = ''; return; }
      var frameSum = 0;
      body.innerHTML = '<ul class="bag-list">' + cart.map(function (c) {
        var it = BYNO[c.no]; if (!it) return '';
        frameSum += FRAME[c.frame] ? FRAME[c.frame].add : 0;
        return '<li class="bag-item">' +
          '<a href="#item/' + encodeURIComponent(it.no) + '" class="bag-ph">' + phBox(it, 160) + '</a>' +
          '<div class="bag-info"><a href="#item/' + encodeURIComponent(it.no) + '" class="bag-title">' + esc(it.title) + '</a>' +
          '<p class="bag-meta">' + esc(it.no) + ' · <span class="ex">예시</span> ' + esc(priceLabel(it)) + '</p>' +
          (it.cat === 'MAP' || it.cat === 'PRINT' ?
            '<label class="bag-frame">액자 <select data-frame-of="' + esc(it.no) + '">' + Object.keys(FRAME).map(function (k) {
              return '<option value="' + k + '"' + (c.frame === k ? ' selected' : '') + '>' + FRAME[k].ko + (FRAME[k].add ? ' (+' + FRAME[k].add + '만 원 예시)' : '') + '</option>';
            }).join('') + '</select></label>' : '') +
          '<button class="link-btn" data-remove="' + esc(it.no) + '">빼기</button></div></li>';
      }).join('') + '</ul>';
      foot.innerHTML = '<div class="bag-sum"><span>작품 ' + cart.length + '점</span><span>액자 옵션 <b class="num">+' + frameSum + '만 원</b> <span class="ex">예시</span></span></div>' +
        '<p class="bag-note">사이트에서는 결제하지 않습니다. 문의를 남기시면 재고와 액자 비용을 확인해 이메일로 답변드립니다.</p>' +
        '<button class="btn btn-dark btn-block" id="checkout">주문 문의하기</button>';
      $('#checkout').addEventListener('click', function () { if (location.hash === '#checkout' && $('#editBag')) closeSides(); else if (location.hash === '#checkout') route(); else location.hash = '#checkout'; });
    } else {
      if (!wish.length) { body.innerHTML = '<p class="empty">찜한 작품이 없어요.<br>카드의 ♡ 를 눌러 모아 보세요.</p>'; foot.innerHTML = ''; return; }
      body.innerHTML = '<ul class="bag-list">' + wish.map(function (no) {
        var it = BYNO[no]; if (!it) return '';
        return '<li class="bag-item"><a href="#item/' + encodeURIComponent(it.no) + '" class="bag-ph">' + phBox(it, 160) + '</a>' +
          '<div class="bag-info"><a href="#item/' + encodeURIComponent(it.no) + '" class="bag-title">' + esc(it.title) + '</a>' +
          '<p class="bag-meta">' + esc(it.no) + ' · <span class="ex">예시</span> ' + esc(priceLabel(it)) + (it._sold ? ' · 지난 작품' : '') + '</p>' +
          (it._sold || it._pending ? '' : '<button class="link-btn" data-tocart="' + esc(it.no) + '">장바구니에 담기</button> ') +
          '<button class="link-btn" data-unwish="' + esc(it.no) + '">빼기</button></div></li>';
      }).join('') + '</ul>';
      foot.innerHTML = '<p class="bag-note">찜 목록은 이 브라우저에만 저장돼요 (localStorage).</p>';
    }
  }
  $('#bag').addEventListener('click', function (e) {
    var r = e.target.closest('[data-remove]'), u = e.target.closest('[data-unwish]'), tc = e.target.closest('[data-tocart]');
    if (r) { var no = r.getAttribute('data-remove'); cart = cart.filter(function (c) { return c.no !== no; }); saveBag(); renderBag(); }
    if (u) { toggleWish(u.getAttribute('data-unwish')); renderBag(); }
    if (tc) { addCart(tc.getAttribute('data-tocart')); }
    if (e.target.closest('a[href^="#"]')) closeSides(true);
  });
  $('#bag').addEventListener('change', function (e) {
    var s = e.target.closest('[data-frame-of]'); if (!s) return;
    cart.forEach(function (c) { if (c.no === s.getAttribute('data-frame-of')) c.frame = s.value; });
    saveBag(); renderBag();
  });

  /* ---------- 공용 클릭 ---------- */
  document.addEventListener('click', function (e) {
    var w = e.target.closest('[data-wish]');
    if (w && !e.target.closest('#bag')) { e.preventDefault(); toggleWish(w.getAttribute('data-wish')); }
  });
  $('#searchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var q = clean($('#q').value);
    location.hash = q ? '#list?q=' + encodeURIComponent(q) : '#list';
  });

  var toastT = null;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* =========================================================
     홈
     ========================================================= */
  function renderHome(anchor) {
    var used = {};
    function take(list, n) {
      var out = [];
      for (var i = 0; i < list.length && out.length < n; i++) { if (!used[list[i].no]) { used[list[i].no] = 1; out.push(list[i]); } }
      return out;
    }
    var avail = CATALOG.filter(function (it) { return !it._sold && !it._pending; });
    var fresh = take(CATALOG.filter(function (it) { return it.recent; }), 4);
    var addedCount = CATALOG.filter(function (it) { return it.added; }).length;
    var linkedCount = CATALOG.filter(function (it) { return it.nimg; }).length;
    var photoCount = CATALOG.reduce(function (n, it) { return n + it.nimg; }, 0);

    // 배너 1장 — 첫 기획전에서 사진 많은 지도
    var seaItems = avail.filter(THEMES[0].test).sort(function (a, b) { return (b.nimg || 0) - (a.nimg || 0) || a.yearNum - b.yearNum; });
    var hero = take(seaItems, 1)[0] || take(avail, 1)[0];
    var replica = MAPS[4] ? '../assets/img/' + MAPS[4].file : '';
    var heroImg = TP ? photoTag(hero.img[0], { w: 1400, alt: hero.title, cls: 'hero-img', eager: true }).replace('<img ', '<img data-replica="' + replica + '" ') : '';

    // 실시간 베스트 10 (예시 순위)
    // 지도 6점 + 판화(우키요에·신문 화보) 4점, 추천 점수 순 — 순위는 예시
    function bestPool(f) { return avail.filter(function (it) { return (it.tier === 'C' || it.tier === 'D') && (it.nimg || 0) >= 2 && !it._repro && f(it); }).sort(function (a, b) { return b._rec - a._rec; }); }
    var bMaps = take(bestPool(function (it) { return it.cat === 'MAP'; }), 6);
    var bPrints = take(bestPool(function (it) { return it.cat === 'PRINT' && (SUB.ukiyo.re.test(it.title) || SUB.news.re.test(it.title)); }), 4);
    var best = [];
    for (var bi = 0; bi < 6; bi++) { if (bMaps[bi]) best.push(bMaps[bi]); if (bi % 2 === 1 && bPrints[(bi - 1) / 2]) best.push(bPrints[(bi - 1) / 2]); }
    bPrints.slice(3).forEach(function (x) { best.push(x); });
    best = best.slice(0, 10);

    // 기획전 3개
    var themes = THEMES.map(function (t) {
      var list = avail.filter(t.test).sort(function (a, b) {
        var pa = t.cover && t.cover.test(a.title) ? 1 : 0, pb = t.cover && t.cover.test(b.title) ? 1 : 0;
        return pb - pa || (b.nimg || 0) - (a.nimg || 0);
      });
      var all = avail.filter(t.test).length;
      return { t: t, cover: take(list, 1)[0], count: all };
    });

    // 공간별 추천 (탭마다 4점, 서로 겹치지 않게)
    var spaces = SPACES.map(function (s) {
      return { s: s, items: take(avail.filter(s.test).sort(function (a, b) { return (hash(s.k + a.no) % 997) - (hash(s.k + b.no) % 997); }), 4) };
    });

    // 예시 설치 후기
    var revSrc = take(avail.filter(function (it) { return it.cat === 'MAP' && it._size && Math.max(it._size.w, it._size.h) >= 50; })
      .sort(function (a, b) { return (hash('v' + a.no) % 991) - (hash('v' + b.no) % 991); }), 3);
    var REV = [
      { who: '예시 고객 A · 거실', txt: '소파 위 벽이 비어 있었는데, 벽에 걸어 보기로 크기를 미리 봐서 고르기 쉬웠어요.' },
      { who: '예시 고객 B · 서재', txt: '뮤지엄 프레임으로 받았어요. 종이 색이 차분해서 책장 옆에 잘 어울립니다.' },
      { who: '예시 카페 C · 카운터 뒤', txt: '손님들이 지도 속 지명을 찾아보며 이야기를 나눠요. 보증서도 함께 왔어요.' }
    ];

    var cats = [
      ['MAP', '옛 지도', '#list?cat=MAP', avail.filter(function (i) { return i.cat === 'MAP' && !i._repro; }).length],
      ['PRINT', '판화·포스터', '#list?cat=PRINT', avail.filter(function (i) { return i.cat === 'PRINT' && !i._repro; }).length],
      ['BOOK', '고서', '#list?cat=BOOK', avail.filter(function (i) { return i.cat === 'BOOK' && !i._repro; }).length],
      ['REPRO', '프린트·액자', '#list?cat=REPRO', avail.filter(function (i) { return i._repro; }).length],
      ['OBJECT', '오브제', '#list?cat=OBJECT', avail.filter(function (i) { return i.cat === 'OBJECT' && !i._repro; }).length],
      ['THEME', '기획전', '#home/themes', THEMES.length]
    ];

    var html = '' +
    '<section class="hero">' +
      '<div class="wrap hero-grid">' +
        '<div class="hero-copy">' +
          '<p class="eyebrow">이달의 기획전 · ' + esc(THEMES[0].title) + '</p>' +
          '<h1>벽에 걸 수 있는<br>진짜 역사</h1>' +
          '<p class="lead">옛 지도와 판화, 고서를 공간과 주제에 맞춰 골라 보세요.<br><a href="#list?avail=0">전체 품번 ' + CATALOG.length.toLocaleString('ko-KR') + '개</a> · <a href="#list?batch=linked&avail=0">사진 연결 ' + linkedCount.toLocaleString('ko-KR') + '점</a> · 사진 ' + photoCount.toLocaleString('ko-KR') + '장</p>' +
          '<div class="hero-cta"><a class="btn btn-dark" href="#list?theme=sea">기획전 보기</a><a class="btn btn-line" href="#list?top=1">TOP 100</a></div>' +
        '</div>' +
        '<a class="hero-art" href="#item/' + encodeURIComponent(hero.no) + '">' +
          '<div class="hero-frame">' + heroImg + '</div>' +
          '<p class="hero-cap" id="heroCap">' + esc(hero.title) + ' · ' + esc(hero.year || '연도 미상') + '</p>' +
        '</a>' +
      '</div>' +
    '</section>' +

    '<section class="sec" id="new"><div class="wrap">' +
      '<div class="sec-head"><div><p class="eyebrow">새로 들어온 작품</p><h2>12월에 새로 올린 사진</h2></div>' +
        '<p class="sec-aside"><a href="#list?batch=recent&avail=0">신규 사진 보기</a> · <a href="#list?batch=added&avail=0">신규 품번 ' + addedCount + '개 보기 →</a></p></div>' +
      '<div class="grid grid-4">' + fresh.map(function (it) { return card(it); }).join('') + '</div>' +
    '</div></section>' +

    '<section class="sec cats-sec"><div class="wrap">' +
      '<ul class="cats">' + cats.map(function (c) {
        return '<li><a href="' + c[2] + '"><span class="cat-ic">' + ICON[c[0]] + '</span><b>' + c[1] + '</b><small class="num">' + c[3].toLocaleString('ko-KR') + (c[0] === 'THEME' ? '개' : '점') + '</small></a></li>';
      }).join('') + '</ul>' +
    '</div></section>' +

    '<section class="sec" id="best"><div class="wrap">' +
      '<div class="sec-head"><div><p class="eyebrow">실시간 베스트</p><h2>지금 많이 보는 10점</h2></div>' +
        '<p class="sec-aside"><span class="ex">예시 순위</span> 실제 판매·조회 데이터가 아니에요 · <a href="#list?top=1">TOP 100 →</a></p></div>' +
      '<ol class="best">' + best.map(function (it, i) {
        return '<li><a href="#item/' + encodeURIComponent(it.no) + '">' +
          '<span class="best-n num">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
          phBox(it, 240, { cls: 'best-ph' }) +
          '<span class="best-t"><b>' + esc(it.title) + '</b><small>' + esc(it._era.ko) + ' · <span class="ex">예시</span> ' + esc(priceLabel(it)) + '</small></span>' +
        '</a></li>';
      }).join('') + '</ol>' +
    '</div></section>' +

    '<section class="sec sec-paper" id="themes"><div class="wrap">' +
      '<div class="sec-head"><div><p class="eyebrow">기획전</p><h2>데이터에 적힌 이야기로 묶었어요</h2></div>' +
        '<p class="sec-aside">작품 제목·설명에 있는 낱말로만 골랐습니다.</p></div>' +
      '<div class="themes">' + themes.map(function (x) {
        return '<a class="theme" href="#list?theme=' + x.t.k + '">' +
          (x.cover ? phBox(x.cover, 720, { cls: 'theme-ph' }) : '') +
          '<div class="theme-body"><span class="num theme-n">' + x.count + '점</span><h3>' + esc(x.t.title) + '</h3><p>' + esc(x.t.lead) + '</p><span class="more">기획전 보기 →</span></div></a>';
      }).join('') + '</div>' +
    '</div></section>' +

    '<section class="sec" id="spaces"><div class="wrap">' +
      '<div class="sec-head"><div><p class="eyebrow">공간별 추천</p><h2>어디에 거실 건가요?</h2></div>' +
        '<p class="sec-aside"><span class="ex">추천 예시</span> 크기·종류로 가볍게 고른 것이에요</p></div>' +
      '<div class="space-tabs" role="tablist" aria-label="공간 고르기">' + spaces.map(function (x, i) {
        return '<button role="tab" id="sp-tab-' + x.s.k + '" aria-controls="sp-' + x.s.k + '" aria-selected="' + (i === 0) + '" data-space="' + x.s.k + '">' + x.s.ko + '</button>';
      }).join('') + '</div>' +
      spaces.map(function (x, i) {
        return '<div class="space-panel" role="tabpanel" id="sp-' + x.s.k + '" aria-labelledby="sp-tab-' + x.s.k + '"' + (i ? ' hidden' : '') + '>' +
          '<p class="space-hint">' + esc(x.s.ko) + ' — ' + esc(x.s.hint) + ' · <a href="#list?space=' + x.s.k + '">' + esc(x.s.ko) + ' 추천 전체 보기 →</a></p>' +
          '<div class="grid grid-4">' + x.items.map(function (it) { return card(it); }).join('') + '</div></div>';
      }).join('') +
    '</div></section>' +

    '<section class="sec sec-paper" id="reviews"><div class="wrap">' +
      '<div class="sec-head"><div><p class="eyebrow">설치 후기</p><h2>걸어 두니 이렇게</h2></div>' +
        '<p class="sec-aside"><span class="ex">예시 후기</span> 실제 고객 후기가 아니에요</p></div>' +
      '<div class="reviews">' + revSrc.map(function (it, i) {
        return '<figure class="review">' + phBox(it, 600, { cls: 'review-ph' }) +
          '<figcaption><p>“' + esc(REV[i].txt) + '”</p><span>' + esc(REV[i].who) + '</span>' +
          '<a href="#item/' + encodeURIComponent(it.no) + '">' + esc(it.title) + '</a></figcaption></figure>';
      }).join('') + '</div>' +
    '</div></section>' +

    '<section class="sec"><div class="wrap service">' +
      '<div><h3>벽에 걸어 보기</h3><p>상품마다 소파 · 책상 옆에 실제 크기 비율로 걸어 볼 수 있어요.</p></div>' +
      '<div><h3>진품 보증서</h3><p>보증서 발급 여부는 작품별로 문의해 주세요.</p></div>' +
      '<div><h3>맞춤 액자</h3><p>뮤지엄 · 우드 프레임 중 고르면 맞춰서 보내 드려요 (가격 예시).</p></div>' +
      '<div><h3>공간 · 기업 구매</h3><p>카페 · 사무실 여러 점 묶음 견적은 주문 문의에 적어 주세요.</p></div>' +
    '</div></section>';

    view.innerHTML = html;

    $$('[data-space]', view).forEach(function (b) {
      b.addEventListener('click', function () { selectSpace(b); });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var tabs = $$('[data-space]', view), i = tabs.indexOf(b);
        var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); selectSpace(n);
      });
    });
    function selectSpace(b) {
      $$('[data-space]', view).forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); x.tabIndex = x === b ? 0 : -1; });
      $$('.space-panel', view).forEach(function (p) { p.hidden = p.id !== 'sp-' + b.getAttribute('data-space'); });
    }
    $$('[data-space]', view).forEach(function (x, i) { x.tabIndex = i ? -1 : 0; });

    if (anchor) { var el = document.getElementById(anchor); if (el) setTimeout(function () { el.scrollIntoView(); }, 0); }
  }

  /* =========================================================
     목록
     ========================================================= */
  var PAGE = 24;
  var SORTS = [['rec', '추천 순'], ['old', '오래된 순'], ['newer', '최근 순'], ['low', '가격대 낮은 순'], ['high', '가격대 높은 순']];
  function parseQS(s) {
    var o = {};
    (s || '').split('&').forEach(function (p) { if (!p) return; var kv = p.split('='); o[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); });
    return o;
  }
  function toQS(o) {
    return Object.keys(o).filter(function (k) { return o[k] != null && o[k] !== ''; }).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&');
  }
  function themeOf(k) { return THEMES.filter(function (t) { return t.k === k; })[0]; }
  function spaceOf(k) { return SPACES.filter(function (t) { return t.k === k; })[0]; }

  // 한 조건씩 거르는 함수들 (개수 세기에 다시 쓰려고 나눔)
  function passes(it, f, skip) {
    if (skip !== 'cat' && f.cat && kindOf(it) !== f.cat) return false;
    if (skip !== 'era' && f.era && it._era.k !== f.era) return false;
    if (skip !== 'region' && f.region && it._reg.indexOf(f.region) < 0) return false;
    if (skip !== 'tier' && f.tier && tierKey(it) !== f.tier) return false;
    if (f.batch === 'added' && !it.added) return false;
    if (f.batch === 'recent' && !it.recent) return false;
    if (f.batch === 'linked' && !it.nimg) return false;
    if (f.batch === 'pending' && !it._pending) return false;
    if (f.sub && SUB[f.sub] && !SUB[f.sub].re.test(it.title)) return false;
    if (f.theme && themeOf(f.theme) && !themeOf(f.theme).test(it)) return false;
    if (f.space && spaceOf(f.space) && !spaceOf(f.space).test(it)) return false;
    if (f.past === '1') { if (!it._sold) return false; }
    else if (f.avail !== '0' && (it._sold || it._pending)) return false;
    if (f.q) {
      var words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (it._hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }
  function sortList(list, s) {
    var by = {
      rec: function (a, b) { return b._rec - a._rec; },
      old: function (a, b) { return (a.yearNum || 9999) - (b.yearNum || 9999); },
      newer: function (a, b) { return (b.yearNum || 0) - (a.yearNum || 0); },
      low: function (a, b) { return TIER_ORDER[tierKey(a)] - TIER_ORDER[tierKey(b)] || b._rec - a._rec; },
      high: function (a, b) { return TIER_ORDER[tierKey(b)] - TIER_ORDER[tierKey(a)] || b._rec - a._rec; }
    }[s] || function (a, b) { return b._rec - a._rec; };
    function rank(it) { return it.recent ? 0 : it._pending ? 2 : 1; }
    return list.slice().sort(function (a, b) {
      if (s === 'rec') return rank(a) - rank(b) || by(a, b);
      if ((s === 'high' || s === 'low') && (!a.tier || !b.tier)) {
        return Number(!a.tier) - Number(!b.tier) || b._rec - a._rec;
      }
      return by(a, b);
    });
  }

  var listState = { key: '', shown: PAGE };
  function renderList(qs) {
    var f = parseQS(qs);
    if (f.avail == null) f.avail = (!qs || f.q || f.batch) ? '0' : '1';
    var key = toQS(f);
    if (listState.key !== key) { listState = { key: key, shown: PAGE }; }

    var pool = CATALOG;
    var list = pool.filter(function (it) { return passes(it, f); });
    var isTop = f.top === '1';
    var sort = f.sort || 'rec';
    list = sortList(list, sort);
    if (isTop) list = list.slice(0, 100);

    var title = '전체 작품', lead = '';
    if (BATCH[f.batch]) title = BATCH[f.batch];
    if (isTop) { title = 'TOP 100'; lead = '추천 순으로 고른 100점입니다. 순위는 예시예요 (실제 판매 데이터 아님).'; }
    if (f.cat) title = CAT[f.cat] ? CAT[f.cat].ko : title;
    if (f.cat === 'REPRO') lead = '제목에 Reproduction · 영인 · 복제 표시가 있는 작품이에요. 굿즈 숍에서도 복제 프린트를 만날 수 있습니다.';
    if (f.sub && SUB[f.sub]) title = SUB[f.sub].ko;
    if (f.theme && themeOf(f.theme)) { title = '기획전 · ' + themeOf(f.theme).title; lead = themeOf(f.theme).lead; }
    if (f.space && spaceOf(f.space)) { title = spaceOf(f.space).ko + ' 추천'; lead = '추천 예시 — ' + spaceOf(f.space).hint + '. 크기·종류로 고른 것이라 실제 공간과 맞는지 꼭 확인해 주세요.'; }
    if (f.past === '1') { title = '지난 작품'; lead = '판매가 끝난 작품이에요. 판매 상태는 예시입니다.'; }
    if (f.q) { title = '“' + f.q + '” 검색 결과'; lead = '제목 · 제작자 · 품번에서 찾았어요.'; }

    function link(patch) { var o = {}; Object.keys(f).forEach(function (k) { o[k] = f[k]; }); Object.keys(patch).forEach(function (k) { o[k] = patch[k]; }); delete o.top; return '#list?' + toQS(o); }
    function count(skip, val) { var g = {}; Object.keys(f).forEach(function (k) { g[k] = f[k]; }); g[skip] = val; return pool.filter(function (it) { return passes(it, g); }).length; }

    function facet(name, label, opts) {
      return '<fieldset class="facet"><legend>' + label + '</legend><ul>' +
        '<li><a href="' + link(set(name, '')) + '"' + (!f[name] ? ' aria-current="true"' : '') + '>전체</a></li>' +
        opts.map(function (o) {
          var n = count(name, o[0]);
          return '<li><a href="' + link(set(name, o[0])) + '"' + (f[name] === o[0] ? ' aria-current="true"' : '') + (n ? '' : ' class="dim"') + '>' + esc(o[1]) + ' <small class="num">' + n + '</small></a></li>';
        }).join('') + '</ul></fieldset>';
    }
    function set(k, v) { var o = {}; o[k] = v; if (k === 'cat') o.sub = ''; return o; }

    var chips = [];
    if (BATCH[f.batch]) chips.push(['batch', BATCH[f.batch]]);
    if (f.cat) chips.push(['cat', CAT[f.cat] ? CAT[f.cat].ko : f.cat]);
    if (f.sub && SUB[f.sub]) chips.push(['sub', SUB[f.sub].ko]);
    if (f.era) chips.push(['era', (ERA.filter(function (e) { return e.k === f.era; })[0] || {}).ko]);
    if (f.region) chips.push(['region', regionKo(f.region)]);
    if (f.tier && TIER[f.tier]) chips.push(['tier', '예시 ' + TIER[f.tier].label]);
    if (f.theme && themeOf(f.theme)) chips.push(['theme', themeOf(f.theme).title]);
    if (f.space && spaceOf(f.space)) chips.push(['space', spaceOf(f.space).ko + ' 추천']);
    if (f.q) chips.push(['q', '검색: ' + f.q]);

    var past = f.past === '1';
    var shown = list.slice(0, listState.shown);
    view.innerHTML =
    '<div class="wrap list-page">' +
      '<nav class="crumb" aria-label="현재 위치"><a href="#/">홈</a><span>/</span><span>' + esc(title) + '</span></nav>' +
      '<header class="list-head"><h1>' + esc(title) + '</h1>' + (lead ? '<p>' + esc(lead) + '</p>' : '') + '</header>' +
      '<div class="tierbar" role="group" aria-label="가격대 (예시)"><span class="tierbar-l">가격대 <span class="ex">예시</span></span>' +
        '<a href="' + link({ tier: '' }) + '"' + (!f.tier ? ' aria-current="true"' : '') + '>전체</a>' +
        Object.keys(TIER).map(function (k) {
          return '<a href="' + link({ tier: k }) + '"' + (f.tier === k ? ' aria-current="true"' : '') + '><b>' + TIER[k].short + '</b> ' + TIER[k].label + ' <small class="num">' + count('tier', k) + '</small></a>';
        }).join('') +
      '</div>' +
      '<div class="list-grid">' +
        '<aside class="filters" id="filters">' +
          '<button class="btn btn-line filters-toggle only-m" id="filtersToggle" aria-expanded="false" aria-controls="filtersBody">자료 · 사진 · 종류 필터</button>' +
          '<div class="filters-body" id="filtersBody">' +
            facet('batch', '자료와 사진', Object.keys(BATCH).map(function (k) { return [k, BATCH[k]]; })) +
            facet('cat', '종류', [['MAP', '옛 지도'], ['PRINT', '판화·포스터'], ['BOOK', '고서'], ['OBJECT', '오브제'], ['REPRO', '프린트(복제)']]) +
            facet('era', '시대', ERA.map(function (e) { return [e.k, e.ko]; })) +
            facet('region', '지역 <small>제목 기준</small>', REGION.map(function (r) { return [r.k, r.ko]; })) +
            '<p class="facet-note">지역은 작품 제목에 적힌 지명(Korea · Corea · Japan · China · Asia · World 등)으로 단순하게 나눴어요. 한 작품이 여러 지역에 들어갈 수 있어요.</p>' +
          '</div>' +
        '</aside>' +
        '<section class="results" aria-label="작품 목록">' +
          '<div class="toolbar">' +
            '<p class="result-count" aria-live="polite"><b class="num">' + list.length.toLocaleString('ko-KR') + '</b>점' + (isTop ? ' (TOP 100)' : '') + '</p>' +
            '<div class="tool-r">' +
              (past ? '<a class="pill" href="' + link({ past: '' }) + '">← 판매 중인 작품 보기</a>' :
                '<label class="switch"><input type="checkbox" id="availToggle"' + (f.avail !== '0' ? ' checked' : '') + '><span class="sw" aria-hidden="true"></span>살 수 있는 것만</label>' +
                '<a class="pill" href="' + link({ past: '1', avail: '' }) + '">지난 작품</a>') +
              '<label class="sort"><span class="sr">정렬</span><select id="sortSel">' + SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === sort ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label>' +
            '</div>' +
          '</div>' +
          (chips.length ? '<div class="chips">' + chips.map(function (c) { return '<a class="chip" href="' + link(set(c[0], '')) + '" aria-label="' + esc(c[1]) + ' 조건 지우기">' + esc(c[1]) + ' <span aria-hidden="true">×</span></a>'; }).join('') + '<a class="chip chip-clear" href="#list">모두 지우기</a></div>' : '') +
          '<p class="status-note">판매 상태(살 수 있음 · 지난 작품)는 <span class="ex">예시</span>입니다. 사진 연결을 기다리는 작품은 장바구니에 담을 수 없어요.</p>' +
          (list.length ? '<div class="grid grid-list" id="grid">' + shown.map(function (it, i) { return card(it, { rank: isTop ? i + 1 : 0, eager: i < 8 }); }).join('') + '</div>' :
            '<div class="empty-big"><p>조건에 맞는 작품이 없어요.</p><a class="btn btn-line" href="#list">조건 모두 지우기</a></div>') +
          (list.length > shown.length ? '<div class="more-wrap"><p class="num">' + shown.length + ' / ' + list.length + '</p><button class="btn btn-line" id="moreBtn">더 보기</button></div>' : '') +
        '</section>' +
      '</div>' +
    '</div>';

    var at = $('#availToggle');
    if (at) at.addEventListener('change', function () { location.hash = link({ avail: at.checked ? '1' : '0' }); });
    $('#sortSel').addEventListener('change', function () { var o = parseQS(qs); o.avail = f.avail; o.sort = this.value === 'rec' ? '' : this.value; location.hash = '#list?' + toQS(o); });
    var mb = $('#moreBtn');
    if (mb) mb.addEventListener('click', function () {
      var from = listState.shown; listState.shown += PAGE;
      var add = list.slice(from, listState.shown);
      $('#grid').insertAdjacentHTML('beforeend', add.map(function (it, i) { return card(it, { rank: isTop ? from + i + 1 : 0 }); }).join(''));
      saveBag();
      var first = $$('#grid .card')[from]; if (first) { var a = first.querySelector('a'); if (a) a.focus({ preventScroll: true }); }
      if (listState.shown >= list.length) mb.parentNode.remove(); else mb.parentNode.querySelector('p').textContent = Math.min(listState.shown, list.length) + ' / ' + list.length;
    });
    var ft = $('#filtersToggle');
    ft.addEventListener('click', function () { var o = $('#filters').classList.toggle('open'); ft.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    if (f.q) $('#q').value = f.q;
  }

  /* =========================================================
     상세
     ========================================================= */
  function renderItem(no) {
    var it = BYNO[no];
    if (!it) { view.innerHTML = '<div class="wrap empty-big"><h1>작품을 찾지 못했어요</h1><p>품번 ' + esc(no) + '</p><a class="btn btn-line" href="#list">목록으로</a></div>'; return; }
    var kind = kindOf(it), b = badgeOf(it);
    var frameOK = it.cat === 'MAP' || it.cat === 'PRINT';
    var imgs = it.img;
    var cc = cart.filter(function (c) { return c.no === it.no; })[0];
    var frameSel = cc ? cc.frame : 'none';

    var rel = CATALOG.filter(function (x) { return x !== it && !x._pending && x.cat === it.cat && !x._sold && x._reg[0] === it._reg[0] && clean(x.title).toLowerCase() !== clean(it.title).toLowerCase(); })
      .sort(function (a, c) { return Math.abs((a.yearNum || 0) - (it.yearNum || 0)) - Math.abs((c.yearNum || 0) - (it.yearNum || 0)); }).slice(0, 4);

    var meta = [
      ['품번', it.no],
      ['제작자', clean(it.maker) || '미상'],
      ['제작 연도', it.year || '미상'],
      ['크기', it.size || '확인 중'],
      ['상태', clean(it.cond) || '확인 중 (상세 사진 참고)']
    ];

    view.innerHTML =
    '<div class="wrap item-page">' +
      '<nav class="crumb" aria-label="현재 위치"><a href="#/">홈</a><span>/</span><a href="#list?cat=' + kind + '">' + esc(CAT[kind].ko) + '</a><span>/</span><span>' + esc(it.no) + '</span></nav>' +
      '<div class="item-grid">' +
        '<div class="gallery">' +
          '<div class="gal-main" id="galMain">' + phBox(it, 1200, { eager: true, alt: it.title, cls: 'ph-main' }) + '</div>' +
          (imgs.length > 1 ? '<div class="thumbs" role="group" aria-label="사진 ' + imgs.length + '장">' + imgs.map(function (id, i) {
            return '<button class="thumb" data-idx="' + i + '" aria-label="사진 ' + (i + 1) + ' 보기" aria-pressed="' + (i === 0) + '">' + (TP ? photoTag(id, { w: 200, alt: '' }) : '') + '</button>';
          }).join('') + '</div>' : '') +
          '<p class="gal-note">' + (it._pending ? (it.ambiguous ? '같은 품번에 여러 자료가 있어 사진을 확인하고 있습니다.' : '아직 연결된 사진이 없습니다.') :
            (it.recent ? '12월 26일 신규 사진 ' : '10월 16일 기존 사진 ') + imgs.length + '장') + '</p>' +
        '</div>' +
        '<div class="info">' +
          '<div class="info-badges"><span class="badge static ' + b.cls + '">' + b.ko + '</span>' + (it._sold ? '<span class="badge static b-orig">' + (it._repro ? '프린트(복제)' : '원본') + '</span>' : '') +
            tagsOf(it).map(function (t) { return '<span class="tagline">' + esc(t) + '</span>'; }).join('') + '</div>' +
          '<h1 class="item-title">' + esc(it.title) + '</h1>' +
          '<p class="item-maker">' + esc(clean(it.maker) || '제작자 미상') + '</p>' +
          '<div class="pricebox">' +
            '<p class="pb-l">가격대 <b>' + esc(TIER[tierKey(it)].short) + '</b> <span class="ex">예시</span></p>' +
            '<p class="pb-v num">' + esc(priceLabel(it)) + '</p>' +
            '<p class="pb-n">실제 판매가는 품목별로 확정되면 표시돼요. 지금은 가격대 등급으로만 보여 드립니다.</p>' +
          '</div>' +
          (frameOK ? '<fieldset class="frames"><legend>액자 옵션 <span class="ex">가격 예시</span></legend>' + Object.keys(FRAME).map(function (k) {
            return '<label class="frame-opt"><input type="radio" name="frame" value="' + k + '"' + (k === frameSel ? ' checked' : '') + (it._sold || it._pending ? ' disabled' : '') + '>' +
              '<span class="fo-sw fo-' + k + '" aria-hidden="true"></span><span class="fo-t"><b>' + FRAME[k].ko + '</b><small>' + FRAME[k].note + '</small></span></label>';
          }).join('') + '</fieldset>' : '<p class="frames-na">이 작품은 액자 옵션이 없어요 (지도 · 판화만 해당).</p>') +
          '<div class="buy">' +
            (it._pending ? '<button class="btn btn-dark btn-block" disabled>' + b.ko + '</button>' :
              it._sold ? '<button class="btn btn-dark btn-block" disabled>지난 작품 · 판매 완료 (예시)</button>' :
              '<button class="btn btn-dark btn-block" id="addCart">' + (cc ? '장바구니에 담김 · 옵션 바꾸기' : '장바구니 담기') + '</button>') +
            '<button class="btn btn-line wish-big" data-wish="' + esc(it.no) + '" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg><span>찜</span></button>' +
          '</div>' +
          '<dl class="specs">' + meta.map(function (m) { return '<div><dt>' + m[0] + '</dt><dd>' + esc(m[1]) + '</dd></div>'; }).join('') + '</dl>' +
          '<div class="cert"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>' +
            '<div><b>진품 보증서 안내</b><p>' + (it._repro ? '이 작품은 복제(영인) 프린트예요. 진품 보증서 대신 원본 정보 카드가 함께 갑니다.' :
              '품번 <span class="num">' + esc(it.no) + '</span>을 알려 주시면 진품 보증서 발급 여부를 안내해 드립니다.') + '</p>' +
            '<p class="muted">반품 조건과 절차는 구매 전 문의해 주세요.</p></div></div>' +
        '</div>' +
      '</div>' +

      '<section class="desc-sec"><h2>작품 설명</h2><p class="desc-src">소장 목록에 적힌 그대로 옮겼어요' + (it.desc.length >= 400 ? ' (목록에서 400자까지만 제공돼 뒷부분이 잘려 있어요)' : '') + '.</p>' +
        '<p class="desc">' + (it.desc ? esc(it.desc) : '설명이 아직 없어요.') + '</p></section>' +

      '<section class="wall-sec" id="wall"><div class="wall-head"><div><p class="eyebrow">벽에 걸어 보기</p><h2>우리 집 벽에 걸면 이 정도 크기예요</h2></div>' +
        '<div class="wall-ctl" role="group" aria-label="가구 고르기">' +
          '<button class="pill" data-furn="sofa" aria-pressed="true">소파 (거실)</button>' +
          '<button class="pill" data-furn="desk" aria-pressed="false">책상 (서재)</button>' +
          '<button class="pill" id="wallSwap" aria-pressed="false">가로 · 세로 바꾸기</button>' +
        '</div></div>' +
        '<div id="wallView"></div></section>' +

      (rel.length ? '<section class="sec-rel"><div class="sec-head"><div><p class="eyebrow">관련 작품</p><h2>같은 종류 · 같은 지역, 가까운 시대</h2></div></div>' +
        '<div class="grid grid-4">' + rel.map(function (x) { return card(x); }).join('') + '</div></section>' : '') +
    '</div>';

    // 갤러리
    $$('.thumb', view).forEach(function (t) {
      t.addEventListener('click', function () {
        var i = +t.getAttribute('data-idx');
        $('#galMain').innerHTML = phBox(it, 1200, { eager: true, alt: it.title, cls: 'ph-main', idx: i });
        $$('.thumb', view).forEach(function (x) { x.setAttribute('aria-pressed', x === t ? 'true' : 'false'); });
      });
    });
    // 액자 · 장바구니
    $$('input[name=frame]', view).forEach(function (r) { r.addEventListener('change', function () { frameSel = r.value; drawWall(); }); });
    var ac = $('#addCart'); if (ac) ac.addEventListener('click', function () { addCart(it.no, frameSel); ac.textContent = '장바구니에 담김 · 옵션 바꾸기'; });

    // 벽에 걸어 보기
    var furn = 'sofa', swap = false;
    $$('[data-furn]', view).forEach(function (bt) {
      bt.addEventListener('click', function () { furn = bt.getAttribute('data-furn'); $$('[data-furn]', view).forEach(function (x) { x.setAttribute('aria-pressed', x === bt ? 'true' : 'false'); }); drawWall(); });
    });
    var sw = $('#wallSwap');
    if (!it._size) sw.hidden = true;
    sw.addEventListener('click', function () { swap = !swap; sw.setAttribute('aria-pressed', swap ? 'true' : 'false'); drawWall(); });

    function drawWall() {
      var box = $('#wallView');
      if (!it._size) {
        box.innerHTML = '<div class="wall-unknown"><p><b>크기를 알 수 없어요.</b> 소장 목록의 크기 칸이 ' + (it.size ? '‘' + esc(it.size) + '’ 로 적혀 있어 cm 로 읽지 못했어요.' : '비어 있어요.') + '</p><p>실제 크기는 상담으로 알려 드릴게요. (크기가 cm 로 적힌 작품만 비율대로 그립니다)</p></div>';
        return;
      }
      var w = swap ? it._size.h : it._size.w, h = swap ? it._size.w : it._size.h;
      var fr = frameOK ? frameSel : 'none';
      var pad = fr === 'museum' ? 8 : fr === 'wood' ? 6 : 0;          // 매트 + 틀 두께 (예시, cm)
      var ow = w + pad * 2, oh = h + pad * 2;
      var F = furn === 'sofa' ? { w: 210, h: 85, ko: '소파 폭 210cm' } : { w: 140, h: 75, ko: '책상 폭 140cm' };
      var gap = 25;                                                    // 가구 위 여백
      var WW = Math.max(400, ow + 120, F.w + 160);
      var WH = Math.max(270, F.h + gap + oh + 30);
      var floor = 0;                                                    // 바닥 = 아래쪽
      var artBottom = F.h + gap, artLeft = (WW - ow) / 2;
      function pc(v, tot) { return (v / tot * 100).toFixed(3) + '%'; }
      var furnSvg = furn === 'sofa' ?
        '<svg viewBox="0 0 210 85" preserveAspectRatio="none" aria-hidden="true"><path d="M8 34 Q8 22 20 22 H190 Q202 22 202 34 V48 H8z" fill="#CFC6B6"/><rect x="0" y="40" width="22" height="38" rx="8" fill="#BFB5A3"/><rect x="188" y="40" width="22" height="38" rx="8" fill="#BFB5A3"/><rect x="18" y="46" width="174" height="26" rx="5" fill="#D8D0C2"/><rect x="14" y="76" width="5" height="9" fill="#8B8170"/><rect x="191" y="76" width="5" height="9" fill="#8B8170"/></svg>' :
        '<svg viewBox="0 0 140 75" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="140" height="5" fill="#A89A82"/><rect x="4" y="5" width="4" height="70" fill="#8B7E68"/><rect x="132" y="5" width="4" height="70" fill="#8B7E68"/><rect x="92" y="5" width="40" height="22" fill="#B8AB94"/><rect x="18" y="-22" width="6" height="22" fill="#8B7E68"/><path d="M10 -22 h22 l-5 -10 h-12z" fill="#CFC6B6"/></svg>';
      // 사람 키 170cm 실루엣 (크기 감 잡기용)
      var person = '<svg viewBox="0 0 50 170" preserveAspectRatio="none" aria-hidden="true"><circle cx="25" cy="13" r="11" fill="#D9D2C5"/><path d="M8 34 Q8 27 16 27 H34 Q42 27 42 34 V95 H36 V170 H27 V100 H23 V170 H14 V95 H8z" fill="#D9D2C5"/></svg>';
      var art = '<div class="wv-art fr-' + fr + '" style="left:' + pc(artLeft, WW) + ';bottom:' + pc(artBottom, WH) + ';width:' + pc(ow, WW) + ';height:' + pc(oh, WH) + ';--pad-x:' + pc(pad, ow) + ';--pad-y:' + pc(pad, oh) + '">' +
        '<div class="wv-in">' + (TP && it.img[0] ? photoTag(it.img[0], { w: 800, alt: '' }) : '') + '<span class="wv-fb">' + ICON[kind] + '</span></div></div>';
      box.innerHTML =
        '<div class="wall" style="aspect-ratio:' + WW + ' / ' + WH + ';width:min(100%,' + Math.round(600 * WW / WH) + 'px)">' +
          '<div class="wv-floor"></div>' +
          '<div class="wv-furn" style="left:' + pc((WW - F.w) / 2 + (furn === 'desk' ? -10 : 0), WW) + ';bottom:' + pc(floor, WH) + ';width:' + pc(F.w, WW) + ';height:' + pc(F.h, WH) + '">' + furnSvg + '</div>' +
          '<div class="wv-person" style="right:' + pc(Math.max(6, ((WW - F.w) / 2 - 50) / 2), WW) + ';bottom:0;width:' + pc(50, WW) + ';height:' + pc(170, WH) + '">' + person + '</div>' +
          art +
          '<div class="wv-dim" style="left:' + pc(artLeft, WW) + ';bottom:' + pc(artBottom + oh + 4, WH) + ';width:' + pc(ow, WW) + '"><span class="num">' + fmt1(w) + ' × ' + fmt1(h) + ' cm' + (pad ? ' · 액자 포함 약 ' + fmt1(ow) + ' × ' + fmt1(oh) + ' cm' : '') + '</span></div>' +
        '</div>' +
        '<p class="wall-note">벽 너비 ' + Math.round(WW) + 'cm · ' + F.ko + ' · 사람 키 170cm 기준으로 같은 비율로 그렸어요. 크기 칸 ‘' + esc(it.size) + '’ 의 첫 숫자를 가로로 읽었는데, 소장 목록마다 순서가 달라 <b>가로 · 세로 바꾸기</b>로 확인해 주세요. 액자 두께는 예시예요.</p>';
    }
    drawWall();
  }

  /* =========================================================
     라우터
     ========================================================= */
  var view = $('#view');
  function route() {
    var h = location.hash || '#/';
    hideMega(true); closeSides(true);
    var m;
    var privateView = /^#(checkout|account|signup)(?:\?|$)/.test(h);
    document.body.classList.toggle('shop-private', privateView);
    if (privateView) {
      window.scrollTo(0, 0);
      window.shopPage({view, esc, cart: cart.slice(), getCart: function () { return cart; }, catalog: BYNO, photo: phBox, frames: FRAME, openBag: function () { openBag('cart'); },
        complete: function (ordered) {
          cart = cart.filter(function (item) { return !ordered.some(function (x) { return x.no === item.no && x.frame === item.frame; }); });
          saveBag();
        }
      });
    }
    else if ((m = h.match(/^#item\/(.+)$/))) { renderItem(decodeURIComponent(m[1])); window.scrollTo(0, 0); }
    else if ((m = h.match(/^#list\??(.*)$/))) { renderList(m[1]); window.scrollTo(0, 0); }
    else if ((m = h.match(/^#home\/(\w+)/))) { renderHome(m[1]); }
    else { renderHome(); window.scrollTo(0, 0); }
    if (!/^#list\?.*q=/.test(h)) $('#q').value = '';
    saveBag();
    $$('#siteMenu .tjm-sub a:not([data-open-menu])').forEach(function (a) {
      var on = h.indexOf(a.getAttribute('href')) === 0;
      a.classList.toggle('on', on);
      a.setAttribute('aria-current', on ? 'location' : 'false');
    });
  }
  window.addEventListener('hashchange', route);
  route();
})();
