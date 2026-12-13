/* 015 TJKIM PRESS — 도록 · 그림책 출판 샘플
   데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS) — 책에 싣는 소장품은 아래 BOOKS 의 품번으로만 고른다.
   원칙: 1950년 이전 원본만 (영인본 X). 설명은 데이터(desc)에 있는 그대로, 없으면 이름표만. */
(function () {
  'use strict';

  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var byNo = new Map();
  ITEMS.forEach(function (x) { if (!byNo.has(x.no)) byNo.set(x.no, x); });

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 책 5종 (정가 · 쪽수 · 시기는 예시) ---------- */
  // pi = 그 소장품 사진 중 몇 번째를 쓸지 (판매자 화면 캡처 · 뒷면 사진은 피해서 골랐다)
  var ATLAS_ITEMS = [
    { no: 'AMKC260306015', pi: 3 }, { no: 'AMKC160207009', pi: 0 }, { no: 'AMKC191109099', pi: 0 },
    { no: 'AMAC241101147', pi: 0 }, { no: 'AMKC240513075', pi: 1 }, { no: 'AMAC231105138', pi: 0 },
    { no: 'AM20130530132', pi: 0 }, { no: 'AMKC260505028', pi: 0 }, { no: 'AM20150225216', pi: 0 },
    { no: 'AMAC260620041', pi: 0 }, { no: 'AM20130628194', pi: 0 }, { no: 'AMKC250707794', pi: 3 }
  ];

  // 그림책 글: 새 역사 주장 없이, 데이터(제목 · 설명 · 크기)에 있는 것만 + "찾아보세요" 질문
  var ISLAND_ITEMS = [
    { no: 'AMKC260306015', pi: 3, kid: '400년쯤 전, 네덜란드 배들이 동쪽 바다를 다녀와서 그린 바다 지도예요. 기록에는 이 지도에서 코리아가 <b>섬으로</b> 그려져 있다고 적혀 있어요. 어디 있는지 찾아볼까요?' },
    { no: 'AMKC160207009', pi: 0, kid: '이 지도의 이름표에는 <b>“California and Corea Island”</b> 라고 적혀 있어요. 큰 바다 양쪽 끝에서 캘리포니아와 코레아를 찾아보세요. 어떤 모양인가요?' },
    { no: 'AMKC191109099', pi: 0, kid: '중국 산둥 지방을 그린 지도예요. 이름표에 <b>“With Korea”</b>, 코리아도 함께 그려져 있대요. 앞 장의 코리아와 모양을 견주어 보세요.' },
    { no: 'AMAC231105138', pi: 0, kid: '프랑스 사람 벨랭이 그린 지도예요. 제목은 “랴오둥 지방과 <b>고려 또는 조선 왕국</b>(Kau-Li ou Corée)”. 이제 코리아는 섬일까요, 땅에 붙어 있을까요?' },
    { no: 'AMAC260620041', pi: 0, kid: '영국에서 펴낸 “일본 제국과 <b>코리아 왕국</b>” 지도예요. 처음부터 손으로 색을 칠했대요. 코리아는 무슨 색으로 칠해져 있나요?' },
    { no: 'AM20130628194', pi: 0, kid: '프랑스 탐험가 라페루즈가 루이 16세의 명을 받아 탐험한 <b>제주도(Quelpaert)</b>와 <b>울릉도(Dagelet)</b> 지도예요. 섬 이름을 소리 내어 읽어 볼까요?' },
    { no: 'AMKC250707794', pi: 3, kid: '파리외방전교회가 펴낸 <b>조선 선교 지도</b>예요. 첫 장에서 섬으로 그려졌던 코리아와 비교해 보세요. 무엇이 달라졌나요?' },
    { no: 'AMKC240105001', pi: 1, kid: '프랑스 육군이 만든 커다란 한국 컬러 지도예요. 크기가 <b>175 × 142cm</b>, 어른 키쯤 돼요. 지금 우리가 아는 한반도 모양과 닮았나요?' }
  ];

  var COLOR_ITEMS = [
    { no: 'APKC250519076', pi: 0 }, { no: 'APKC260209077', pi: 0 }, { no: 'APKC250519079', pi: 0 },
    { no: 'APKC250519080', pi: 0 }, { no: 'APKC250519075', pi: 0 }, { no: 'APKC260209046', pi: 0 },
    { no: 'APAC250616101', pi: 3 }, { no: 'APAC210722510', pi: 0 }
  ];

  var POSTCARD_ITEMS = [
    { no: 'APKC240606093', pi: 0 }, { no: 'APKC240606093', pi: 2 }, { no: 'APKC230615122J', pi: 0 },
    { no: 'APKC240221024', pi: 0 }, { no: 'APKC240221024', pi: 3 }, { no: 'APAP150824924', pi: 3 },
    { no: 'AP20130430090', pi: 0 }, { no: 'APKC171120167', pi: 0 }
  ];

  var BOOKS = [
    {
      id: 'island', kind: '그림책', title: '코리아는 섬이었대요', sub: '옛 지도 여덟 장으로 보는 한반도 모양',
      color: '#1F3D3B', cover: { no: 'AMKC160207009', pi: 0 }, items: ISLAND_ITEMS, mode: 'kid',
      form: '양장 · 250×250mm', pages: '40쪽', price: 18000, who: '4~9세 · 가족 · 학교 도서관',
      status: '사전 예약 중', statusKey: 'funding',
      blurb: '400년 전 서양 지도 속 코리아는 섬이었어요. 지도 여덟 장을 넘기며 한반도의 모양이 어떻게 바뀌었는지 아이와 함께 찾아보는 그림책.',
      related: [{ href: '../006/index.html', label: '006 지도 위의 코레아 — 같은 이야기를 화면으로' }]
    },
    {
      id: 'atlas', kind: '도록', title: '서양 고지도 속 한국', sub: 'TJKIM COLLECTION 소장 지도 12선',
      color: '#8C2F39', cover: { no: 'AMAC231105138', pi: 0 }, items: ATLAS_ITEMS, mode: 'atlas',
      form: '양장 · 240×310mm', pages: '176쪽', price: 48000, who: '연구자 · 학예사 · 수집가 · 도서관',
      status: '2027 출간 예정', statusKey: 'soon',
      blurb: '1600년 무렵의 포르톨란 해도부터 1889년 조선 선교 지도까지. 소장 지도 12점을 품번 · 크기 · 제작자 · 소장 기록 원문과 함께 싣는 도록.',
      related: [{ href: '../008/index.html', label: '008 이미지 라이선스 — 도판 사용권' }, { href: '../006/index.html', label: '006 지도 위의 코레아' }]
    },
    {
      id: 'coloring', kind: '색칠책', title: '200년 전 사람들', sub: '옛 판화 색칠 그림책',
      color: '#A8742C', cover: { no: 'APKC260209077', pi: 0 }, items: COLOR_ITEMS, mode: 'color',
      form: '무선 · 210×297mm', pages: '24쪽', price: 12000, who: '어린이 · 어른 · 박물관 체험',
      status: '기획 중', statusKey: 'plan',
      blurb: '1817년부터 1930년대까지 서양 사람들이 판화로 남긴 한국 사람들. 왼쪽엔 원본, 오른쪽엔 색칠할 수 있는 선 그림.',
      related: [{ href: '../007/index.html', label: '007 수집인문학 교실 — 수업 키트에 넣기' }]
    },
    {
      id: 'postcard', kind: '엽서책', title: '작은 엽서책 · 금강산', sub: '1917–1931 사진첩과 그림엽서에서',
      color: '#4F5D3A', cover: { no: 'APKC240606093', pi: 0 }, items: POSTCARD_ITEMS, mode: 'postcard',
      form: '손바닥 크기 · 105×148mm · 떼어 쓰는 엽서 16장', pages: '16장', price: 15000, who: '선물 · 여행 · 박물관 숍',
      status: '기획 중', statusKey: 'plan',
      blurb: '100년 전 금강산 사진첩과 그림엽서를 작은 책으로. 한 장씩 떼어 실제 엽서로 보낼 수 있어요.',
      related: [{ href: '../009/index.html', label: '009 아트프린트 · 굿즈 — 낱장 엽서 세트' }]
    },
    {
      id: 'ebook', kind: '전자책', title: '서양 고지도 속 한국 · 전자판', sub: '확대해서 보는 도록 · 읽어 주는 그림책',
      color: '#2B2622', cover: { no: 'AMAC260620041', pi: 0 }, items: ATLAS_ITEMS, mode: 'atlas', thin: true,
      form: 'EPUB 3 (고정 배치) · 태블릿 권장', pages: '도판 12점', price: 9900, who: '해외 독자 · 연구자 · 학교 태블릿',
      status: '종이책과 함께', statusKey: 'soon',
      blurb: '도록과 같은 내용을 전자책으로. 지도를 손가락으로 크게 펼쳐 보고, 그림책판은 소리 내어 읽어 줘요.',
      related: [{ href: '../008/index.html', label: '008 이미지 라이선스' }]
    }
  ];
  var bookById = {};
  BOOKS.forEach(function (b) { bookById[b.id] = b; });

  function item(ref) { return byNo.get(ref.no) || null; }
  function pid(ref) { var x = item(ref); if (!x || !x.img || !x.img.length) return null; return x.img[ref.pi] || x.img[0]; }

  /* ---------- 사진: 실패하면 글자 카드 (제목은 넣지 않음 — 제목은 옆 글에 이미 있다) ---------- */
  TJPhoto.onMissing = function (img) {
    var box = img.closest('[data-ph]');
    if (box) box.classList.add('ph-missing');
    img.remove();
  };
  function photo(ref, w, o) {
    o = o || {};
    var id = pid(ref);
    var x = item(ref);
    var label = '사진 준비 중 · ' + (x ? x.no : ref.no);
    if (!id) return '<div class="ph ph-missing ' + (o.cls || '') + '" data-ph data-label="' + esc(label) + '"></div>';
    return '<div class="ph ' + (o.cls || '') + '" data-ph data-label="' + esc(label) + '">' +
      TJPhoto.tag(id, { w: w, alt: o.alt || '', eager: o.eager }) + '</div>';
  }

  /* ---------- 3D 표지 ---------- */
  function cover(b, size) {
    return '<div class="b3d b3d-' + size + (b.thin ? ' is-thin' : '') + '" style="--c:' + b.color + '">' +
      '<div class="b3d-inner">' +
        '<div class="b3d-front">' +
          '<span class="b3d-kind">' + esc(b.kind) + '</span>' +
          photo(b.cover, size === 'lg' ? 700 : 420, { cls: 'b3d-photo', eager: true }) +
          '<span class="b3d-title">' + esc(b.title) + '</span>' +
          '<span class="b3d-press">TJKIM PRESS</span>' +
        '</div>' +
        '<div class="b3d-spine" aria-hidden="true"><span>' + esc(b.title) + '</span></div>' +
        '<div class="b3d-pages" aria-hidden="true"></div>' +
      '</div></div>';
  }

  /* ---------- 홈 ---------- */
  function renderShelf() {
    $('#shelf').innerHTML = '<div class="shelf-row">' + BOOKS.map(function (b, i) {
      return '<a class="shelf-book" href="#/book/' + b.id + '" style="--i:' + i + '" aria-label="' + esc(b.kind + ' 『' + b.title + '』 미리보기') + '">' + cover(b, 'sm') + '</a>';
    }).join('') + '</div><div class="shelf-board" aria-hidden="true"></div>';
  }

  function renderList() {
    $('#bookList').innerHTML = BOOKS.map(function (b) {
      return '<article class="bcard">' +
        '<a class="bcard-cover" href="#/book/' + b.id + '" tabindex="-1" aria-hidden="true">' + cover(b, 'md') + '</a>' +
        '<div class="bcard-body">' +
          '<p class="bcard-meta"><span class="kind">' + esc(b.kind) + '</span><span class="status st-' + b.statusKey + '">' + esc(b.status) + (b.statusKey === 'funding' ? '' : ' <i>예시</i>') + '</span></p>' +
          '<h3><a href="#/book/' + b.id + '">' + esc(b.title) + '</a></h3>' +
          '<p class="bcard-sub">' + esc(b.sub) + '</p>' +
          '<p class="bcard-blurb">' + esc(b.blurb) + '</p>' +
          '<dl class="bcard-dl"><div><dt>대상</dt><dd>' + esc(b.who) + '</dd></div>' +
          '<div><dt>정가</dt><dd>' + won(b.price) + ' <span class="ex">예시</span></dd></div>' +
          '<div><dt>실린 소장품</dt><dd>' + uniqCount(b.items) + '점 (모두 1950년 이전 원본)</dd></div></dl>' +
          '<a class="link" href="#/book/' + b.id + '">안을 넘겨 보기 →</a>' +
        '</div></article>';
    }).join('');
  }
  function uniqCount(list) { return new Set(list.map(function (r) { return r.no; })).size; }

  /* ---------- 펀딩 (숫자는 예시) ---------- */
  var FUND = { goal: 400, base: 263, backers: 211, daysLeft: 18 };
  var REWARDS = [
    { id: 'r1', name: '그림책 1권', price: 16000, books: 1, note: '정가 18,000원 (예시)' },
    { id: 'r2', name: '그림책 + 색칠책', price: 27000, books: 1, note: '색칠책은 2차 펀딩 때 함께 발송 (예시)' },
    { id: 'r3', name: '그림책 + 후원자 명단에 이름 싣기', price: 30000, books: 1, note: '책 뒤 판권면 옆 쪽 (예시)' },
    { id: 'r4', name: '학급 세트 10권', price: 150000, books: 10, note: '학교 · 작은도서관용 (예시)' }
  ];
  var LS_FUND = 'tj015-fund';
  function myPledges() { try { return JSON.parse(localStorage.getItem(LS_FUND) || '[]'); } catch (e) { return []; } }

  function renderFunding() {
    var b = bookById.island;
    var mine = myPledges();
    var myBooks = mine.reduce(function (s, p) { return s + p.books; }, 0);
    var total = FUND.base + myBooks;
    var pct = Math.round(total / FUND.goal * 100);
    $('#fundingBox').innerHTML =
      '<div class="fund-grid">' +
        '<a class="fund-cover" href="#/book/island" aria-label="그림책 미리보기">' + cover(b, 'md') + '</a>' +
        '<div class="fund-main">' +
          '<p class="eyebrow">CROWDFUNDING · 첫 책</p>' +
          '<h2 id="funding-h">『' + esc(b.title) + '』 사전 예약</h2>' +
          '<p class="fund-lead">목표 부수가 모이면 인쇄를 시작해요. 아래 숫자는 모두 화면 시안용 <span class="ex">예시</span>예요.</p>' +
          '<div class="fund-bar" role="progressbar" aria-label="사전 예약 진행률 (예시)" aria-valuemin="0" aria-valuemax="' + FUND.goal + '" aria-valuenow="' + total + '" aria-valuetext="' + total + '권 / 목표 ' + FUND.goal + '권 (예시)">' +
            '<span class="fund-fill" style="width:' + Math.min(100, pct) + '%"></span>' +
            (pct > 100 ? '<span class="fund-over" style="width:' + Math.min(100, pct - 100) + '%"></span>' : '') +
          '</div>' +
          '<dl class="fund-nums">' +
            '<div><dt>모인 예약</dt><dd><b>' + total.toLocaleString() + '</b>권 <span class="ex">예시</span></dd></div>' +
            '<div><dt>목표</dt><dd><b>' + FUND.goal + '</b>권 <span class="ex">예시</span></dd></div>' +
            '<div><dt>달성</dt><dd><b>' + pct + '</b>% <span class="ex">예시</span></dd></div>' +
            '<div><dt>남은 날</dt><dd><b>' + FUND.daysLeft + '</b>일 <span class="ex">예시</span></dd></div>' +
            '<div><dt>후원자</dt><dd><b>' + (FUND.backers + mine.length) + '</b>명 <span class="ex">예시</span></dd></div>' +
          '</dl>' +
          (myBooks ? '<p class="fund-mine">이 브라우저에서 누른 예약 <b>' + myBooks + '권</b>이 더해졌어요. <button type="button" class="linkbtn" id="fundReset">되돌리기</button></p>' : '') +
        '</div>' +
      '</div>' +
      '<form class="rewards" id="rewardForm">' +
        '<fieldset><legend>후원 선물 고르기 <span class="ex">예시</span></legend>' +
        '<div class="reward-list">' + REWARDS.map(function (r, i) {
          return '<label class="reward"><input type="radio" name="reward" value="' + r.id + '"' + (i === 0 ? ' checked' : '') + '>' +
            '<span class="r-name">' + esc(r.name) + '</span><span class="r-price">' + won(r.price) + '</span><span class="r-note">' + esc(r.note) + '</span></label>';
        }).join('') + '</div></fieldset>' +
        '<div class="reward-act"><button class="btn btn-primary" type="submit">예약해 보기</button>' +
        '<p class="fine">결제 · 전송 없음. 진행 막대에 이 브라우저의 예약만 더해 보여 줘요. 실제 펀딩은 리워드형 플랫폼에서 열며, 그 플랫폼의 심사 · 수수료 · 환불 규정과 도서정가제는 <em>확인 필요</em>.</p>' +
        '<p class="fund-msg" id="fundMsg" role="status" aria-live="polite"></p></div>' +
      '</form>';

    $('#rewardForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var id = (new FormData(e.target)).get('reward');
      var r = REWARDS.filter(function (x) { return x.id === id; })[0];
      var list = myPledges(); list.push({ id: r.id, books: r.books, at: Date.now() });
      localStorage.setItem(LS_FUND, JSON.stringify(list));
      renderFunding();
      $('#fundMsg').textContent = '「' + r.name + '」 예약을 이 브라우저에 저장했어요 (시안 — 결제되지 않아요).';
      $('#rewardForm button[type=submit]').focus();
    });
    var reset = $('#fundReset');
    if (reset) reset.addEventListener('click', function () {
      localStorage.removeItem(LS_FUND); renderFunding();
      $('#fundMsg').textContent = '예약을 되돌렸어요.';
    });
  }

  /* ---------- 단체 주문 ---------- */
  var LS_ORDER = 'tj015-orders';
  function savedOrders() { try { return JSON.parse(localStorage.getItem(LS_ORDER) || '[]'); } catch (e) { return []; } }
  function discount(n) { return n >= 100 ? 0.20 : n >= 30 ? 0.15 : n >= 10 ? 0.10 : 0; }

  function renderOrderForm() {
    $('#qtyList').innerHTML = BOOKS.map(function (b) {
      return '<div class="qty"><label for="q-' + b.id + '"><span class="q-kind" style="--c:' + b.color + '">' + esc(b.kind) + '</span> ' + esc(b.title) +
        '<small>' + won(b.price) + ' (예시)</small></label>' +
        '<input id="q-' + b.id + '" name="q-' + b.id + '" type="number" min="0" max="999" step="1" value="0" inputmode="numeric"></div>';
    }).join('');
    var form = $('#orderForm');
    form.addEventListener('input', updateEstimate);
    form.addEventListener('submit', onOrderSubmit);
    updateEstimate();
    renderSaved();
  }
  function readQty() {
    return BOOKS.map(function (b) {
      var v = parseInt($('#q-' + b.id).value, 10);
      return { id: b.id, title: b.title, price: b.price, n: isFinite(v) && v > 0 ? Math.min(v, 999) : 0 };
    });
  }
  function updateEstimate() {
    var q = readQty();
    var n = q.reduce(function (s, x) { return s + x.n; }, 0);
    var sum = q.reduce(function (s, x) { return s + x.n * x.price; }, 0);
    var d = discount(n);
    var next = n < 10 ? 10 - n : n < 30 ? 30 - n : n < 100 ? 100 - n : 0;
    $('#estimate').innerHTML = n ?
      '<div class="est-row"><span>모두</span><b>' + n + '권</b></div>' +
      '<div class="est-row"><span>정가 합계</span><b>' + won(sum) + '</b></div>' +
      '<div class="est-row"><span>묶음 할인</span><b>' + Math.round(d * 100) + '%</b></div>' +
      '<div class="est-row est-total"><span>예상 금액 <span class="ex">예시</span></span><b>' + won(Math.round(sum * (1 - d))) + '</b></div>' +
      (next ? '<p class="est-tip">' + next + '권 더 담으면 다음 할인 단계예요.</p>' : '')
      : '<p class="est-empty">책 수량을 넣으면 예상 금액(예시)이 나와요.</p>';
  }
  function onOrderSubmit(e) {
    e.preventDefault();
    var f = e.target, err = $('#formError');
    var miss = [];
    ['orgType', 'orgName', 'person', 'email'].forEach(function (k) {
      var el = f.elements[k];
      var bad = !el.value.trim() || (k === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value.trim()));
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad) miss.push(el);
    });
    var q = readQty();
    var n = q.reduce(function (s, x) { return s + x.n; }, 0);
    if (miss.length || !n) {
      err.hidden = false;
      err.textContent = miss.length ? '빠졌거나 잘못된 칸이 있어요: ' + miss.map(function (el) { return el.closest('label').firstChild.textContent.trim(); }).join(', ') + (n ? '' : ' · 책 수량') : '책을 한 권 이상 담아 주세요.';
      (miss[0] || $('#q-' + BOOKS[0].id)).focus();
      return;
    }
    err.hidden = true;
    var docs = $$('input[name=docs]:checked', f).map(function (c) { return c.value; });
    var list = savedOrders();
    list.unshift({
      at: new Date().toISOString(), orgType: f.elements.orgType.value, orgName: f.elements.orgName.value.trim(),
      person: f.elements.person.value.trim(), when: f.elements.when.value, use: f.elements.use.value,
      docs: docs, qty: q.filter(function (x) { return x.n; }).map(function (x) { return { title: x.title, n: x.n }; }), total: n
    });
    localStorage.setItem(LS_ORDER, JSON.stringify(list.slice(0, 5)));
    renderSaved(true);
  }
  function renderSaved(justSaved) {
    var list = savedOrders();
    var box = $('#savedOrders');
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = (justSaved ? '<p class="saved-ok" role="status">저장했어요. 시안이라 전송되지 않아요 — 실제로는 담당자가 견적서를 메일로 보내요.</p>' : '') +
      '<h3 class="saved-h">이 브라우저에 저장된 견적 요청</h3><ul>' + list.map(function (o, i) {
        return '<li><div><b>' + esc(o.orgName) + '</b> <span class="muted">' + esc(o.orgType) + ' · ' + esc(o.person) + '</span><br>' +
          o.qty.map(function (q) { return esc(q.title) + ' ' + q.n + '권'; }).join(' · ') + ' <span class="muted">(모두 ' + o.total + '권' + (o.docs.length ? ' · ' + esc(o.docs.join(', ')) : '') + ')</span></div>' +
          '<button type="button" class="linkbtn" data-del="' + i + '" aria-label="' + esc(o.orgName) + ' 견적 요청 지우기">지우기</button></li>';
      }).join('') + '</ul>';
    $$('[data-del]', box).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var l = savedOrders(); l.splice(+btn.dataset.del, 1);
        localStorage.setItem(LS_ORDER, JSON.stringify(l)); renderSaved();
        $('#orderForm button[type=submit]').focus();
      });
    });
  }

  /* ---------- 책 상세 + 넘겨 보기 ---------- */
  function shortDesc(d, max) {
    d = (d || '').replace(/\s+/g, ' ').trim();
    if (d.length <= max) return d;
    var cut = d.slice(0, max);
    var dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('다.'));
    return (dot > max * 0.5 ? cut.slice(0, dot + (cut.charAt(dot) === '다' ? 2 : 1)) : cut) + ' …';
  }
  // 연도 표기: 데이터의 "1600 C", "1655 c.", "vers 1900" 같은 '무렵' 표시는 "○○○○년경"으로, "1850s" 는 "1850년대"로
  function yearOf(x) {
    var y = (x.year || String(x.yearNum || '')).trim();
    if (/^\d{4}s$/.test(y)) return y.slice(0, 4) + '년대';
    if (x.yearNum && (/^(c\.?|ca\.?|vers)\s*\d{4}$/i.test(y) || /^\d{4}\s*(c\.?|C)$/.test(y))) return x.yearNum + '년경';
    return y;
  }
  function catKo(c) { return { MAP: '지도', PRINT: '판화 · 인쇄물', BOOK: '책', OBJECT: '물건' }[c] || c; }

  // 한 소장품 = 펼침면 하나 (왼쪽 · 오른쪽 HTML)
  function spreadFor(b, ref, idx) {
    var x = item(ref);
    if (!x) return null;
    var num = String(idx + 1).padStart(2, '0');
    var tag = '<span class="pg-no">' + esc(x.no) + '</span>';
    var left, right, cap;
    if (b.mode === 'kid') {
      left = '<div class="pg pg-photo pg-kid-photo">' + photo(ref, 900, { alt: '지도 사진', eager: idx < 2 }) + '</div>';
      right = '<div class="pg pg-text pg-kid"><span class="pg-folio">' + num + '</span><p class="kid-text">' + ref.kid + '</p>' +
        '<p class="pg-cap">' + esc(yearOf(x)) + ' · ' + esc(x.maker.slice(0, 60)) + '<br>' + tag + '</p></div>';
      cap = '<p class="cap-kid">' + ref.kid + '</p>';
    } else if (b.mode === 'color') {
      left = '<div class="pg pg-photo pg-orig">' + photo(ref, 800, { alt: '원본 판화 사진', eager: idx < 2 }) + '<span class="pg-badge">원본</span></div>';
      right = '<div class="pg pg-photo pg-line">' + photo(ref, 800, { alt: '색칠용 선 그림 시안', cls: 'line-art', eager: idx < 2 }) + '<span class="pg-badge">색칠해요</span>' +
        '<p class="pg-cap pg-cap-float">' + esc(yearOf(x)) + ' · ' + tag + '</p></div>';
      cap = '<p class="muted">오른쪽 “색칠해요” 쪽은 화면 필터로 흉내 낸 시안이에요. 실제 책은 그림 작가가 원본을 보고 선을 다시 그려요.</p>';
    } else if (b.mode === 'postcard') {
      left = '<div class="pg pg-photo pg-pc">' + photo(ref, 800, { alt: '엽서 · 사진첩 사진', eager: idx < 2 }) + '</div>';
      right = '<div class="pg pg-pcback"><span class="pc-stamp" aria-hidden="true"></span><span class="pc-label">POST CARD · 우편엽서</span>' +
        '<span class="pc-lines" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
        '<p class="pg-cap">' + esc(yearOf(x)) + ' · ' + esc(x.maker.slice(0, 40)) + '<br>' + tag + '</p></div>';
      cap = x.desc ? '<p class="cap-desc">소장 기록: ' + esc(shortDesc(x.desc, 260)) + '</p>' : '';
    } else {
      left = '<div class="pg pg-photo pg-plate">' + photo(ref, 900, { alt: '도판 사진', eager: idx < 2 }) + '<span class="pg-plate-no">도판 ' + num + '</span></div>';
      right = '<div class="pg pg-text pg-entry"><span class="pg-folio">' + num + '</span>' +
        '<p class="pg-year">' + esc(yearOf(x)) + '</p>' +
        '<h4 class="pg-title">' + esc(x.title) + '</h4>' +
        '<p class="pg-maker">' + esc(x.maker.slice(0, 90)) + '</p>' +
        '<p class="pg-desc">' + (x.desc ? esc(shortDesc(x.desc, 360)) : '<span class="pg-pending">해설: 전문가 감수 후 추가 (소장 기록에 설명 없음)</span>') + '</p>' +
        '<p class="pg-cap">' + (x.size ? esc(x.size) + ' · ' : '') + tag + '</p></div>';
      cap = x.desc ? '<p class="cap-desc">소장 기록 원문: ' + esc(shortDesc(x.desc, 420)) + '</p>' : '<p class="muted">소장 기록에 설명이 없어 이름표만 실어요.</p>';
    }
    return {
      left: left, right: right,
      caption: '<p class="cap-head"><b>' + (b.mode === 'atlas' ? '도판 ' + num : num + '장') + '</b> · ' + esc(yearOf(x)) + ' · ' + esc(catKo(x.cat)) + ' · 품번 <code>' + esc(x.no) + '</code></p>' +
        '<p class="cap-title">' + esc(x.title) + '</p>' + cap
    };
  }

  function buildPages(b) {
    var spreads = [];
    spreads.push({
      left: '<div class="pg pg-endpaper" style="--c:' + b.color + '"></div>',
      right: '<div class="pg pg-titlepage"><span class="tp-kind">' + esc(b.kind) + '</span><h4>' + esc(b.title) + '</h4><p>' + esc(b.sub) + '</p>' +
        '<p class="tp-by">엮은이 TJ Kim</p><p class="tp-press">TJKIM PRESS</p></div>',
      caption: '<p class="cap-head"><b>속표지</b></p><p>' + esc(b.blurb) + '</p>'
    });
    b.items.forEach(function (ref, i) { var s = spreadFor(b, ref, i); if (s) spreads.push(s); });
    spreads.push({
      left: '<div class="pg pg-colophon"><h5>판권</h5><dl>' +
        '<div><dt>책 이름</dt><dd>' + esc(b.title) + '</dd></div>' +
        '<div><dt>엮은이</dt><dd>TJ Kim</dd></div>' +
        '<div><dt>펴낸 곳</dt><dd>TJKIM PRESS (출판사 신고 전)</dd></div>' +
        '<div><dt>ISBN</dt><dd>발급 전 — 확인 필요</dd></div>' +
        '<div><dt>도판</dt><dd>TJKIM COLLECTION 소장품 ' + uniqCount(b.items) + '점. 모두 1950년 이전 원본</dd></div>' +
        '</dl></div>',
      right: '<div class="pg pg-endpaper" style="--c:' + b.color + '"></div>',
      caption: '<p class="cap-head"><b>판권면</b></p><p>도판은 모두 TJKIM COLLECTION 소장품이고 1950년 이전에 만든 원본이에요. ISBN · 출판사 신고는 아직이에요 (확인 필요).</p>' +
        (b.related || []).map(function (r) { return '<a class="link" href="' + r.href + '">' + esc(r.label) + ' →</a>'; }).join(' ')
    });
    return spreads;
  }

  var flip = null;
  function renderBook(id) {
    var b = bookById[id];
    var v = $('#view-book');
    if (!b) { v.innerHTML = '<div class="wrap sec"><p>책을 찾을 수 없어요. <a href="#books">책 목록으로</a></p></div>'; return; }
    var spreads = buildPages(b);
    var refs = [];
    var seen = new Set();
    b.items.forEach(function (r) { if (!seen.has(r.no)) { seen.add(r.no); refs.push(r); } });

    v.innerHTML =
      '<div class="wrap detail">' +
        '<p class="crumb"><a href="#books">← 책 목록</a></p>' +
        '<div class="detail-top">' +
          '<div class="detail-cover">' + cover(b, 'lg') + '</div>' +
          '<div class="detail-info">' +
            '<p class="bcard-meta"><span class="kind">' + esc(b.kind) + '</span><span class="status st-' + b.statusKey + '">' + esc(b.status) + (b.statusKey === 'funding' ? '' : ' <i>예시</i>') + '</span></p>' +
            '<h1 class="detail-title">' + esc(b.title) + '</h1>' +
            '<p class="detail-sub">' + esc(b.sub) + '</p>' +
            '<p class="detail-blurb">' + esc(b.blurb) + '</p>' +
            '<dl class="spec">' +
              '<div><dt>엮은이</dt><dd>TJ Kim</dd></div>' +
              '<div><dt>대상</dt><dd>' + esc(b.who) + '</dd></div>' +
              '<div><dt>형태</dt><dd>' + esc(b.form) + ' <span class="ex">예시</span></dd></div>' +
              '<div><dt>분량</dt><dd>' + esc(b.pages) + ' <span class="ex">예시</span></dd></div>' +
              '<div><dt>정가</dt><dd>' + won(b.price) + ' <span class="ex">예시</span></dd></div>' +
              '<div><dt>ISBN</dt><dd>발급 전 <span class="muted">(확인 필요)</span></dd></div>' +
            '</dl>' +
            '<div class="detail-cta">' +
              (b.statusKey === 'funding' ? '<a class="btn btn-primary" href="#funding">사전 예약하러 가기</a>' : '<button class="btn btn-primary" type="button" id="notifyBtn">출간 알림 받기</button>') +
              '<a class="btn btn-ghost" href="#order">단체 주문</a>' +
            '</div>' +
            '<p class="fund-msg" id="notifyMsg" role="status" aria-live="polite"></p>' +
          '</div>' +
        '</div>' +

        '<section class="preview" aria-labelledby="pv-h">' +
          '<div class="pv-head"><h2 id="pv-h">안을 넘겨 보기</h2><p class="muted">펼침면마다 왼쪽은 소장품 사진, 오른쪽은 소장 기록의 이름표와 설명이에요. ← → 방향키로도 넘겨요.</p></div>' +
          '<div class="flip-wrap">' +
            '<div class="flip" id="flip" tabindex="0" role="group" aria-roledescription="넘겨 보는 책" aria-label="『' + esc(b.title) + '』 미리보기"></div>' +
          '</div>' +
          '<div class="flip-ctrl">' +
            '<button type="button" class="fbtn" id="fPrev" aria-label="앞 펼침면">‹</button>' +
            '<div class="fdots" id="fDots" role="group" aria-label="펼침면 바로 가기"></div>' +
            '<button type="button" class="fbtn" id="fNext" aria-label="다음 펼침면">›</button>' +
          '</div>' +
          '<div class="flip-cap" id="fCap" aria-live="polite"></div>' +
        '</section>' +

        '<section class="in-book" aria-labelledby="ib-h">' +
          '<h2 id="ib-h">이 책에 실린 소장품 <span class="muted">' + refs.length + '점 · 모두 1950년 이전 원본</span></h2>' +
          '<ol class="ib-list">' + refs.map(function (r) {
            var x = item(r); if (!x) return '';
            return '<li>' + photo(r, 240, { cls: 'ib-ph', alt: '' }) +
              '<div><p class="ib-y">' + esc(yearOf(x)) + ' · ' + esc(catKo(x.cat)) + '</p><p class="ib-t">' + esc(x.title) + '</p><p class="ib-no"><code>' + esc(x.no) + '</code></p></div></li>';
          }).join('') + '</ol>' +
          '<p class="fine">사진은 소장품 사진 보관함(드라이브)의 사진이에요. 책에 실을 때는 직접 찍은 사진만 쓰고, 평면 작품 사진의 권리는 확인 후 써요 (확인 필요).</p>' +
          (b.related && b.related.length ? '<div class="related">' + b.related.map(function (r) { return '<a class="link" href="' + r.href + '">' + esc(r.label) + ' →</a>'; }).join('') + '</div>' : '') +
        '</section>' +
      '</div>';

    var nb = $('#notifyBtn');
    if (nb) nb.addEventListener('click', function () {
      var k = 'tj015-notify'; var l = []; try { l = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { }
      if (l.indexOf(b.id) < 0) l.push(b.id);
      localStorage.setItem(k, JSON.stringify(l));
      $('#notifyMsg').textContent = '출간 알림을 이 브라우저에 저장했어요 (시안 — 메일은 가지 않아요).';
    });
    flip = makeFlip($('#flip'), spreads);
  }

  function makeFlip(root, spreads) {
    var S = spreads.length;
    var pages = [];
    spreads.forEach(function (s) { pages.push(s.left, s.right); });
    var html = '<div class="leaf-base base-l">' + pages[0] + '</div><div class="leaf-base base-r">' + pages[2 * S - 1] + '</div>';
    for (var j = 0; j < S - 1; j++) {
      html += '<div class="leaf" data-j="' + j + '"><div class="face front">' + pages[2 * j + 1] + '</div><div class="face back">' + pages[2 * j + 2] + '</div></div>';
    }
    root.innerHTML = html + '<div class="gutter" aria-hidden="true"></div>';
    var leaves = $$('.leaf', root);
    var dots = $('#fDots');
    dots.innerHTML = spreads.map(function (_, i) {
      return '<button type="button" class="fdot" data-s="' + i + '" aria-label="' + (i === 0 ? '속표지' : i === S - 1 ? '판권면' : i + '번째 펼침면') + '"></button>';
    }).join('');
    var cur = 0;

    function set(s, animate) {
      s = Math.max(0, Math.min(S - 1, s));
      var prev = cur; cur = s;
      leaves.forEach(function (lf, j) {
        var flipped = j < s;
        var moving = animate && !reduceMotion && ((prev <= j && j < s) || (s <= j && j < prev));
        lf.classList.toggle('is-flipped', flipped);
        lf.style.zIndex = moving ? String(200 + (flipped ? j : S - j)) : String(flipped ? j + 1 : S - j + 1);
        // 보이지 않는 면은 키보드 · 화면 읽기에서 숨긴다
        var front = lf.children[0], back = lf.children[1];
        var showFront = !flipped && j === s, showBack = flipped && j === s - 1;
        front.setAttribute('aria-hidden', showFront ? 'false' : 'true');
        back.setAttribute('aria-hidden', showBack ? 'false' : 'true');
        if (moving) setTimeout(function () { lf.style.zIndex = String(lf.classList.contains('is-flipped') ? j + 1 : S - j + 1); }, 750);
      });
      root.querySelector('.base-l').setAttribute('aria-hidden', s === 0 ? 'false' : 'true');
      root.querySelector('.base-r').setAttribute('aria-hidden', s === S - 1 ? 'false' : 'true');
      $$('.fdot', dots).forEach(function (d, i) { d.setAttribute('aria-current', i === s ? 'true' : 'false'); });
      $('#fPrev').disabled = s === 0;
      $('#fNext').disabled = s === S - 1;
      $('#fCap').innerHTML = '<p class="cap-count">펼침면 ' + (s + 1) + ' / ' + S + '</p>' + spreads[s].caption;
      root.classList.toggle('at-start', s === 0);
      root.classList.toggle('at-end', s === S - 1);
    }
    $('#fPrev').addEventListener('click', function () { set(cur - 1, true); });
    $('#fNext').addEventListener('click', function () { set(cur + 1, true); });
    dots.addEventListener('click', function (e) { var d = e.target.closest('.fdot'); if (d) set(+d.dataset.s, true); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { set(cur + 1, true); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { set(cur - 1, true); e.preventDefault(); }
      else if (e.key === 'Home') { set(0, true); e.preventDefault(); }
      else if (e.key === 'End') { set(S - 1, true); e.preventDefault(); }
    });
    // 책장 넘기듯: 오른쪽 반을 누르면 다음, 왼쪽 반을 누르면 앞
    root.addEventListener('click', function (e) {
      if (e.target.closest('a,button')) return;
      var r = root.getBoundingClientRect();
      set(cur + (e.clientX - r.left > r.width / 2 ? 1 : -1), true);
    });
    set(0, false);
    return { set: function (s) { set(s, true); }, get: function () { return cur; }, count: S };
  }

  /* ---------- 라우팅 ---------- */
  function route() {
    var m = location.hash.match(/^#\/book\/([\w-]+)/);
    var home = $('#view-home'), book = $('#view-book');
    if (m) {
      home.hidden = true; book.hidden = false;
      renderBook(m[1]);
      document.title = (bookById[m[1]] ? '『' + bookById[m[1]].title + '』 — ' : '') + 'TJKIM PRESS — 기획안 015 샘플';
      window.scrollTo(0, 0);
      var h = $('.detail-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    } else {
      var wasBook = !book.hidden;
      book.hidden = true; home.hidden = false; book.innerHTML = '';
      document.title = 'TJKIM PRESS — 기획안 015 샘플 (도록 · 그림책 출판)';
      var id = location.hash.replace(/^#\/?/, '');
      var target = id && document.getElementById(id);
      if (target) target.scrollIntoView();
      else if (wasBook) window.scrollTo(0, 0);
    }
  }

  if (TJPhoto.demo) $('#demoNote').hidden = false;
  renderShelf();
  renderList();
  renderFunding();
  renderOrderForm();
  window.addEventListener('hashchange', route);
  route();

  // 검사용 (헤드리스 테스트에서 씀)
  window.TJ015 = { BOOKS: BOOKS, item: item, flip: function () { return flip; } };
})();
