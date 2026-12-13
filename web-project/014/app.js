/* 014 · 한 점의 이야기 — 샘플
   - 호(issue) 목록: 소장품 번호 + 편집부 제목만 여기서 정한다. 본문은 TJ_PHOTO_ITEMS 의 한글 설명(desc)에서 그대로 가져온다.
   - 구독 · 문의 · 멤버십 선택은 localStorage 에만 저장 (전송 없음). */
(function () {
  'use strict';

  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var BY_NO = {};
  ITEMS.forEach(function (it) { BY_NO[it.no] = it; });

  // 호 목록 (최신 → 과거). 제목은 편집부가 지었고, 자료 설명에 없는 사실은 넣지 않았다.
  var PLAN = [
    { no: 'AMAC241101147', head: '팔도의 이름이 적힌 프랑스의 조선 지도' },
    { no: 'AP20150325277', head: '열 장에 이어 그린 임금의 행차' },
    { no: 'ABKC200319030', head: '라이덴에서 찍은 천자문' },
    { no: 'AOKC231029162', head: '1920년, 독일 도자기 속 한국 춤' },
    { no: 'AMKC260306015', head: '섬으로 그려진 한국' },
    { no: 'APKC191023141', head: '괴수 영화 포스터에 실린 공군기' },
    { no: 'APKC260412281', head: '1764년, 사절단을 적은 22장의 종이' },
    { no: 'ABKC260206014', head: '두 나라의 한자음을 한 책에' },
    { no: 'AMKC260505028', head: '두 개의 원으로 그린 세계, 그리고 Mer de Corée' },
    { no: 'ABKC250411080', head: '실크 표지의 책 『KOREA』' },
    { no: 'AMKC240307017', head: '紹隆三寶, 네 글자가 적힌 지도' },
    { no: 'APKC240614117', head: '가로 9.5cm, 관청의 산림 수첩' },
    { no: 'ABKC161126383', head: '영어로 다시 그린 조선전도' },
    { no: 'AOKC250729797B', head: '나무 상자 속 대동여지도 앨범과 인장 한 쌍' },
    { no: 'AMKC191023114', head: '한지에 그린 채색 [중국지도]' },
    { no: 'APKC251118155', head: '칠기 표지 앨범 속 행사 사진 100여 장' }
  ];

  var CAT = { MAP: '지도', PRINT: '판화 · 문서', BOOK: '고서 · 책', OBJECT: '물건' };
  var FIRST_DATE = new Date(2026, 11, 10); // 최신 호 발행일 (예시) — 목요일
  var LS = { sub: 'tj014.subscribe', ask: 'tj014.inquiries', tier: 'tj014.tier' };

  var ISSUES = PLAN.map(function (p, i) {
    var it = BY_NO[p.no];
    if (!it) return null;
    var d = new Date(FIRST_DATE.getTime() - i * 7 * 864e5);
    return { n: PLAN.length - i, item: it, head: p.head, date: d, story: excerpt(it.desc) };
  }).filter(Boolean);
  var BY_N = {};
  ISSUES.forEach(function (s) { BY_N[s.n] = s; });

  /* ---------- 도우미 ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtDate(d) { return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.'; }
  function clip(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function load(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  // 자료 설명 → 문단. 띄어쓰기(마침표 뒤)와 문단 나누기만 한다. 문장은 고치지 않는다.
  function excerpt(desc) {
    var raw = String(desc || '');
    var cut = raw.length >= 399;
    var s = raw.replace(/\s+/g, ' ').trim().replace(/([.])(?=[가-힣"“\[])/g, '$1 ');
    var sents = s.split(/(?<=[.])\s+(?=[가-힣"“\[《『0-9])/);
    var paras = [], cur = '';
    sents.forEach(function (x) {
      cur = cur ? cur + ' ' + x : x;
      if (cur.length > 150) { paras.push(cur); cur = ''; }
    });
    if (cur) paras.push(cur);
    if (cut) paras[paras.length - 1] = paras[paras.length - 1].replace(/[\s,.]+$/, '') + ' …';
    var first = sents[0] || s;
    return { paras: paras, cut: cut, lead: first.length > 120 ? clip(first, 118) : first, superlative: /최초|처음|유일|가장|희귀/.test(s) };
  }

  function photo(it, o) {
    o = o || {};
    var id = it.img && it.img[o.idx || 0];
    var img = id && window.TJPhoto ? TJPhoto.tag(id, { w: o.w || 600, alt: o.alt != null ? o.alt : '', cls: 'ph-img', eager: o.eager }) : '';
    return '<div class="ph' + (o.cls ? ' ' + o.cls : '') + (img ? '' : ' no-photo') + '">' + img +
      '<div class="ph-fallback" aria-hidden="true"><span class="ph-fb-cat">' + esc(CAT[it.cat] || '') + '</span>' +
      '<span class="ph-fb-year">' + esc(yearOf(it)) + '</span><span class="ph-fb-note">사진 준비 중</span></div></div>';
  }
  function yearOf(it) { var y = String(it.year || '').trim(); return y.length > 18 ? String(it.yearNum || '') : y; }

  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var ph = img.closest('.ph'); if (ph) ph.classList.add('no-photo');
      var th = img.closest('.thumb'); if (th) th.hidden = true;
    };
  }

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 3200);
  }

  var ICON = {
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3.5 6l8.5 7 8.5-7"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9l5 3-5 3z" class="fill"/></svg>',
    page: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 14.5h7M9 18h4"/></svg>',
    tri: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>'
  };

  /* ---------- 홈 ---------- */
  function renderHome() {
    var cur = ISSUES[0], it = cur.item;
    var html = '';

    // 제호 (masthead)
    html += '<section class="mast" id="cover" aria-labelledby="mastTitle">' +
      '<div class="wrap mast-row">' +
        '<h1 id="mastTitle" class="mast-title">한 점의 <span>이야기</span></h1>' +
        '<p class="mast-meta"><span class="mast-no">No.' + cur.n + '</span><span>' + fmtDate(cur.date) + ' 목요일</span><span class="ex">발행일 예시</span></p>' +
      '</div>' +
      '<div class="wrap"><p class="mast-tag">매주 한 점. 소장품 한 점의 사진과 설명을 뉴스레터 · 짧은 영상 · 블로그 글로 보내 드려요.</p></div>' +
    '</section>';

    // 표지 이야기
    html += '<section class="cover" aria-labelledby="coverHead">' +
      '<div class="wrap cover-grid">' +
        '<a class="cover-photo" href="#/issue/' + cur.n + '" aria-label="이번 주 이야기 읽기">' + photo(it, { w: 1200, eager: true, cls: 'ph-cover' }) +
          '<span class="cover-num" aria-hidden="true">' + pad(cur.n) + '</span></a>' +
        '<div class="cover-text">' +
          '<p class="kicker">이번 주의 한 점 · ' + esc(CAT[it.cat]) + '</p>' +
          '<h2 id="coverHead" class="cover-head"><a href="#/issue/' + cur.n + '">' + esc(cur.head) + '</a></h2>' +
          '<blockquote class="lead"><p>' + esc(cur.story.lead) + '</p><cite>자료 설명 발췌</cite></blockquote>' +
          '<dl class="mini-label">' +
            '<div><dt>원제</dt><dd>' + esc(clip(it.title, 90)) + '</dd></div>' +
            '<div><dt>연도</dt><dd>' + esc(yearOf(it)) + '</dd></div>' +
            (it.size ? '<div><dt>크기</dt><dd>' + esc(clip(it.size, 40)) + '</dd></div>' : '') +
          '</dl>' +
          '<div class="cover-cta"><a class="btn btn-ink" href="#/issue/' + cur.n + '">이야기 읽기</a>' +
          '<button type="button" class="btn btn-line" data-go="video">영상 자리 보기</button></div>' +
        '</div>' +
      '</div>' +
    '</section>';

    // 세 갈래
    html += '<section class="three wrap" aria-label="받아 보는 세 가지 방법">' +
      '<div class="three-item"><span class="ico">' + ICON.mail + '</span><div><h3>뉴스레터</h3><p>목요일 아침 메일 한 통. 사진 4장과 이야기 3분.</p></div></div>' +
      '<div class="three-item"><span class="ico">' + ICON.play + '</span><div><h3>짧은 영상</h3><p>쇼츠 1분, 한 달에 한 번은 긴 영상으로 물건을 돌려 봅니다.</p></div></div>' +
      '<div class="three-item"><span class="ico">' + ICON.page + '</span><div><h3>블로그 글</h3><p>이 사이트에 모든 호를 모아 둡니다. 검색해서 다시 읽기.</p></div></div>' +
    '</section>';

    // 지난 호
    html += '<section class="archive" id="archive" aria-labelledby="archHead"><div class="wrap">' +
      '<div class="sec-head"><h2 id="archHead" class="sec-title">지난 호</h2><p class="sec-sub">' + ISSUES.length + '호 · 모두 소장품 자료의 한글 설명으로 만들었어요</p></div>' +
      '<div class="chips" role="group" aria-label="분야로 거르기">' +
        '<button type="button" class="chip on" data-f="ALL" aria-pressed="true">전체</button>' +
        Object.keys(CAT).map(function (k) {
          var c = ISSUES.filter(function (s) { return s.item.cat === k; }).length;
          return '<button type="button" class="chip" data-f="' + k + '" aria-pressed="false">' + CAT[k] + ' <small>' + c + '</small></button>';
        }).join('') +
      '</div>' +
      '<ol class="arch-grid" id="archGrid">' + ISSUES.slice(1).map(cardHTML).join('') + '</ol>' +
    '</div></section>';

    // 영상
    html += '<section class="video" id="video" aria-labelledby="vidHead"><div class="wrap">' +
      '<div class="sec-head on-dark"><h2 id="vidHead" class="sec-title">영상</h2><p class="sec-sub">유튜브 · 쇼츠 자리 — <b>시안이라 실제 영상은 없어요.</b> 썸네일 모양만 보여 줍니다.</p></div>' +
      '<div class="vid-grid">' +
        videoHTML(ISSUES[0], 'long') +
        '<div class="shorts">' + [0, 1, 2].map(function (i) { return videoHTML(ISSUES[i], 'short'); }).join('') + '</div>' +
      '</div>' +
    '</div></section>';

    // 멤버십
    var chosen = load(LS.tier, null);
    var TIERS = [
      { id: 'free', name: '무료 구독', price: '0원', per: '', pts: ['매주 목요일 뉴스레터', '블로그 전문 · 쇼츠', '지난 호 모두 읽기'], cta: '무료로 구독' },
      { id: 'friend', name: '후원 회원', price: '4,900원', per: '/ 월', pts: ['무료 구독의 모든 것', '다음 주 물건 <b>48시간 먼저</b> 보기', '월 1회 라이브 질의응답 다시 보기', '뉴스레터 광고 없이'], cta: '이 등급 고르기', hot: true },
      { id: 'collector', name: '수집가 회원', price: '12,000원', per: '/ 월', pts: ['후원 회원의 모든 것', '<b>월 1회 라이브 질의응답</b> 참여 · 질문 먼저', '새로 들어온 물건 먼저 문의', '회원 할인 (009 프린트 · 016 상자 등, 폭은 예시)'], cta: '이 등급 고르기' }
    ];
    html += '<section class="member" id="member" aria-labelledby="memHead"><div class="wrap">' +
      '<div class="sec-head"><h2 id="memHead" class="sec-title">멤버십 <span class="ex big">예시</span></h2>' +
      '<p class="sec-sub">처음 6개월은 무료 구독만 받고, 구독자가 모이면 유료 회원을 엽니다. 이름 · 가격 · 혜택은 모두 예시예요.</p></div>' +
      '<div class="tiers">' + TIERS.map(function (t) {
        var on = chosen === t.id;
        return '<article class="tier' + (t.hot ? ' hot' : '') + (on ? ' picked' : '') + '" aria-labelledby="tier-' + t.id + '">' +
          (t.hot ? '<span class="tier-flag">추천 (예시)</span>' : '') +
          '<h3 id="tier-' + t.id + '">' + t.name + '</h3>' +
          '<p class="tier-price"><b>' + t.price + '</b> ' + t.per + ' <span class="ex">예시</span></p>' +
          '<ul>' + t.pts.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ul>' +
          '<button type="button" class="btn ' + (t.hot ? 'btn-mustard' : 'btn-line') + ' tier-btn" data-tier="' + t.id + '" aria-pressed="' + on + '">' + (on ? '고른 등급 ✓' : t.cta) + '</button>' +
        '</article>';
      }).join('') + '</div>' +
      '<p class="legal-note"><span class="tag-check">확인 필요</span> 유료 구독 약관 — 정기 결제 사전 고지, 자동 갱신 안내, 중도 해지 · 환불 규정, 디지털 콘텐츠 청약 철회 (전자상거래법). 시안의 "고르기"는 이 브라우저에 기억만 하고 결제하지 않아요.</p>' +
    '</div></section>';

    // 구독
    html += '<section class="subscribe" id="subscribe" aria-labelledby="subHead"><div class="wrap sub-grid">' +
      '<div class="sub-copy"><p class="kicker dark">무료 · 매주 목요일 07:00</p><h2 id="subHead">한 주에 한 점,<br>메일로 받아 보세요</h2>' +
      '<p>광고 없이 짧게. 언제든 메일 맨 아래에서 한 번에 그만 받을 수 있어요.</p></div>' +
      '<form class="sub-form" id="subForm" novalidate>' +
        '<div class="sub-row"><label class="fld"><span>이메일</span><input type="email" name="email" autocomplete="email" required placeholder="name@example.com"></label>' +
        '<label class="fld"><span>부를 이름 <small>(선택)</small></span><input name="name" autocomplete="nickname"></label></div>' +
        '<fieldset class="fs"><legend>관심 분야 <small>(여러 개 가능)</small></legend><div class="fs-row">' +
          Object.keys(CAT).map(function (k) { return '<label class="pill"><input type="checkbox" name="cat" value="' + k + '"><span>' + CAT[k] + '</span></label>'; }).join('') +
        '</div></fieldset>' +
        '<fieldset class="fs"><legend>받는 방법</legend><div class="fs-row">' +
          '<label class="pill"><input type="checkbox" name="ch" value="mail" checked><span>뉴스레터</span></label>' +
          '<label class="pill"><input type="checkbox" name="ch" value="video"><span>새 영상 알림</span></label>' +
        '</div></fieldset>' +
        '<label class="chk"><input type="checkbox" name="agree" required> (필수) 뉴스레터 발송을 위해 이메일을 받는 데 동의합니다. <em class="tag-check">동의 문구 · 보관 기간 확인 필요</em></label>' +
        '<div class="sub-actions"><button type="submit" class="btn btn-ink">무료 구독 신청</button><button type="button" class="btn btn-ghost" id="subClear" hidden>저장한 신청 지우기</button></div>' +
        '<p class="form-msg" id="subMsg" role="status" aria-live="polite"></p>' +
        '<p class="fine">시안이라 전송되지 않아요. 입력한 내용은 이 브라우저(localStorage)에만 저장됩니다. 구독자 수는 공개하지 않습니다.</p>' +
      '</form>' +
    '</div></section>';

    // 다른 기획으로
    html += elsewhereHTML(null);

    // 후원 자리
    html += '<aside class="sponsor wrap" aria-label="후원 자리"><span class="ex">예시</span> 이번 주 후원 자리 — 예: ○○액자공방 (가명). 뉴스레터 하단 · 영상 첫 5초에 한 곳만. <span class="tag-check">광고 표시 확인 필요</span></aside>';

    var v = $('#view-home');
    v.innerHTML = html;
    bindHome(v);
    restoreSub();
  }

  function cardHTML(s) {
    var it = s.item;
    return '<li class="card" data-cat="' + it.cat + '"><a href="#/issue/' + s.n + '" class="card-a">' +
      photo(it, { w: 520, cls: 'ph-card' }) +
      '<span class="card-no">No.' + s.n + '</span>' +
      '<span class="card-head">' + esc(s.head) + '</span>' +
      '<span class="card-meta">' + esc(CAT[it.cat]) + ' · ' + esc(yearOf(it)) + ' · ' + fmtDate(s.date) + '</span>' +
    '</a></li>';
  }

  function videoHTML(s, kind) {
    var it = s.item, long = kind === 'long';
    var idx = long ? 0 : Math.min(1, (it.img || []).length - 1);
    return '<button type="button" class="vid ' + (long ? 'vid-long' : 'vid-short') + '" data-vid="' + s.n + '" aria-label="영상 자리: No.' + s.n + ' ' + esc(s.head) + ' (시안, 재생되지 않음)">' +
      photo(it, { w: long ? 960 : 420, idx: Math.max(0, idx), cls: 'ph-vid' }) +
      '<span class="vid-shade"></span>' +
      '<span class="vid-play">' + ICON.tri + '</span>' +
      '<span class="vid-badge">' + (long ? '유튜브 · 긴 영상' : 'SHORTS') + '</span>' +
      '<span class="vid-title">' + esc(long ? '이달의 한 점 — ' + s.head : s.head) + '</span>' +
      '<span class="vid-time">' + (long ? '12:30' : '0:58') + ' <i>예시</i></span>' +
      '<span class="vid-ph">영상 자리 · 실제 영상 아님</span>' +
    '</button>';
  }

  function elsewhereHTML(s) {
    var what = s ? '이번 호 물건과 비슷한 것, ' : '';
    return '<section class="elsewhere" aria-labelledby="elseHead' + (s ? 'I' : 'H') + '"><div class="wrap">' +
      '<h2 class="sec-title sm" id="elseHead' + (s ? 'I' : 'H') + '">' + what + '이렇게도 만날 수 있어요</h2>' +
      '<div class="else-grid">' +
        '<a class="else" href="../009/index.html"><span class="else-n">009</span><b>아트프린트 · 굿즈</b><span>지도 · 판화를 고화질 프린트로 집에</span></a>' +
        '<a class="else" href="../010/index.html"><span class="else-n">010</span><b>월간 경매</b><span>소개한 물건이 경매에 나오면 알려 드려요</span></a>' +
        '<a class="else" href="../016/index.html"><span class="else-n">016</span><b>월간 진품 상자</b><span>매달 진품 한 점이 집으로</span></a>' +
      '</div>' +
    '</div></section>';
  }

  function bindHome(v) {
    $$('.chip', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.f;
        $$('.chip', v).forEach(function (c) { var on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
        $$('#archGrid .card', v).forEach(function (c) { c.hidden = !(f === 'ALL' || c.dataset.cat === f); });
      });
    });
    $$('.tier-btn', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.tier;
        if (id === 'free') { go('subscribe'); return; }
        save(LS.tier, id);
        $$('.tier', v).forEach(function (t) { t.classList.remove('picked'); });
        $$('.tier-btn', v).forEach(function (x) {
          var on = x === b; x.setAttribute('aria-pressed', on);
          if (x.dataset.tier !== 'free') x.textContent = on ? '고른 등급 ✓' : '이 등급 고르기';
        });
        b.closest('.tier').classList.add('picked');
        toast('고른 등급을 이 브라우저에 기억했어요. 결제는 되지 않아요 (시안).');
      });
    });
    var f = $('#subForm', v);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('#subMsg', v);
      var email = f.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = '이메일 주소를 확인해 주세요.'; msg.className = 'form-msg err'; f.email.focus(); return; }
      if (!f.agree.checked) { msg.textContent = '동의에 체크해야 신청할 수 있어요.'; msg.className = 'form-msg err'; f.agree.focus(); return; }
      var data = {
        email: email, name: f.name.value.trim(),
        cats: $$('input[name=cat]:checked', f).map(function (x) { return x.value; }),
        ch: $$('input[name=ch]:checked', f).map(function (x) { return x.value; }),
        at: new Date().toISOString()
      };
      save(LS.sub, data);
      restoreSub();
      toast('구독 신청을 이 브라우저에 저장했어요 (전송되지 않음).');
    });
    $('#subClear', v).addEventListener('click', function () {
      try { localStorage.removeItem(LS.sub); } catch (e) {}
      f.reset(); restoreSub();
      $('#subMsg', v).textContent = '저장한 신청을 지웠어요.'; $('#subMsg', v).className = 'form-msg';
    });
  }

  function restoreSub() {
    var d = load(LS.sub, null), f = $('#subForm'), top = $('#topSub');
    if (top) { top.textContent = d ? '구독 중 ✓' : '무료 구독'; top.classList.toggle('is-on', !!d); }
    if (!f) return;
    var msg = $('#subMsg'), clr = $('#subClear');
    clr.hidden = !d;
    if (d) {
      f.email.value = d.email; f.name.value = d.name || ''; f.agree.checked = true;
      $$('input[name=cat]', f).forEach(function (x) { x.checked = d.cats.indexOf(x.value) > -1; });
      $$('input[name=ch]', f).forEach(function (x) { x.checked = d.ch.indexOf(x.value) > -1; });
      msg.className = 'form-msg ok';
      msg.textContent = (d.name ? d.name + '님, ' : '') + '구독 신청이 저장되어 있어요 (' + fmtDate(new Date(d.at)) + ', 이 브라우저에만). 다음 목요일부터 받는다고 가정한 시안이에요.';
    }
  }

  /* ---------- 호 페이지 ---------- */
  function renderIssue(n) {
    var s = BY_N[n];
    var v = $('#view-issue');
    if (!s) { v.innerHTML = '<div class="wrap notfound"><h1>없는 호예요</h1><p><a href="#/">홈으로</a></p></div>'; return; }
    var it = s.item, imgs = (it.img || []).slice(0, 4);
    var prev = BY_N[n - 1], next = BY_N[n + 1];

    var html = '<article class="issue" aria-labelledby="issHead">' +
      '<div class="wrap iss-top">' +
        '<a class="back" href="#/">← 한 점의 이야기</a>' +
        '<p class="iss-meta"><span class="iss-no">No.' + s.n + '</span><span>' + fmtDate(s.date) + ' <span class="ex">발행일 예시</span></span><span>' + esc(CAT[it.cat]) + '</span></p>' +
        '<h1 id="issHead" class="iss-head">' + esc(s.head) + '</h1>' +
      '</div>' +
      '<div class="gallery">' +
        '<div class="wrap">' +
          '<figure class="g-main" id="gMain">' + photo(it, { w: 1600, eager: true, cls: 'ph-main', alt: '사진 1 / ' + Math.max(1, imgs.length) }) +
          '<figcaption><span id="gCount">사진 1 / ' + Math.max(1, imgs.length) + '</span> · TJKIM COLLECTION 소장' + (it.nimg > imgs.length ? ' · 자료 사진 ' + it.nimg + '장 중 ' + imgs.length + '장' : '') + '</figcaption></figure>' +
          (imgs.length > 1 ? '<div class="thumbs" role="group" aria-label="사진 고르기">' + imgs.map(function (id, i) {
            return '<button type="button" class="thumb' + (i === 0 ? ' on' : '') + '" data-i="' + i + '" aria-label="사진 ' + (i + 1) + ' 보기" aria-pressed="' + (i === 0) + '">' +
              TJPhoto.tag(id, { w: 200, alt: '' }) + '</button>';
          }).join('') + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="wrap iss-body">' +
        '<div class="story">' +
          '<p class="excerpt-tag"><span>자료 설명 발췌</span> 소장품 자료의 한글 설명을 그대로 옮기고 띄어쓰기 · 문단만 다듬었어요.</p>' +
          s.story.paras.map(function (p, i) { return '<p' + (i === 0 && /^[가-힣]/.test(p) ? ' class="dropcap"' : '') + '>' + esc(p) + '</p>'; }).join('') +
          '<p class="src">— 출처: TJKIM COLLECTION 소장품 자료 설명 (번호 ' + esc(it.no) + ')' +
            (s.story.cut ? '<br>자료 설명이 여기서 끊겨 있어 뒷부분은 싣지 않았어요.' : '') +
            (s.story.superlative ? '<br>"최초 · 처음 · 가장 · 희귀" 같은 표현은 자료에 적힌 그대로이며, 따로 검증하지 않았어요.' : '') +
          '</p>' +
          '<div class="iss-video">' + videoHTML(s, 'long') + '</div>' +
        '</div>' +
        '<aside class="side" aria-label="이름표와 문의">' +
          '<div class="label-card"><p class="label-h">이름표</p><dl>' +
            '<div><dt>원제</dt><dd>' + esc(it.title) + '</dd></div>' +
            (it.maker ? '<div><dt>제작</dt><dd>' + esc(clip(it.maker, 140)) + '</dd></div>' : '') +
            '<div><dt>연도</dt><dd>' + esc(it.year || '모름') + '</dd></div>' +
            (it.size ? '<div><dt>크기</dt><dd>' + esc(it.size) + '</dd></div>' : '') +
            (it.cond ? '<div><dt>상태</dt><dd>' + esc(it.cond) + '</dd></div>' : '') +
            '<div><dt>분야</dt><dd>' + esc(CAT[it.cat]) + '</dd></div>' +
          '</dl></div>' +
          '<div class="side-cta">' +
            '<button type="button" class="btn btn-ink btn-block" data-ask="' + esc(it.no) + '">이 물건 문의하기</button>' +
            '<button type="button" class="btn btn-line btn-block" id="toSimilar">비슷한 것 보기</button>' +
            '<p class="fine">가격은 싣지 않아요. 문의는 시안이라 전송되지 않고 이 브라우저에만 저장돼요.</p>' +
          '</div>' +
          '<div class="member-peek"><p><b>후원 회원</b>은 다음 주 물건을 48시간 먼저 봅니다 <span class="ex">예시</span></p><a href="#/" data-go="member">멤버십 보기 →</a></div>' +
        '</aside>' +
      '</div>' +
      '<section class="similar" id="similar" aria-labelledby="simHead" tabindex="-1"><div class="wrap">' +
        '<h2 class="sec-title sm" id="simHead">비슷한 것 보기 <small>같은 분야 · 가까운 연대의 소장품</small></h2>' +
        '<ul class="sim-grid">' + similar(it).map(function (x) {
          return '<li class="sim"><button type="button" class="sim-b" data-ask="' + esc(x.no) + '" aria-label="' + esc(clip(x.title, 80)) + ' 문의하기">' +
            photo(x, { w: 400, cls: 'ph-sim' }) +
            '<span class="sim-t">' + esc(clip(x.title, 64)) + '</span><span class="sim-m">' + esc(yearOf(x)) + ' · 문의하기 →</span></button></li>';
        }).join('') + '</ul>' +
      '</div></section>' +
      elsewhereHTML(s) +
      '<nav class="pn wrap" aria-label="이전 · 다음 호">' +
        (prev ? '<a class="pn-a" href="#/issue/' + prev.n + '"><small>← 이전 호 No.' + prev.n + '</small><b>' + esc(prev.head) + '</b></a>' : '<span></span>') +
        (next ? '<a class="pn-a pn-next" href="#/issue/' + next.n + '"><small>다음 호 No.' + next.n + ' →</small><b>' + esc(next.head) + '</b></a>' : '<a class="pn-a pn-next" href="#/" data-go="subscribe"><small>다음 호는 목요일에 →</small><b>메일로 먼저 받아 보기</b></a>') +
      '</nav>' +
      '<aside class="sponsor wrap" aria-label="후원 자리"><span class="ex">예시</span> 이번 호 후원 자리 — 예: ○○출판사 (가명). <span class="tag-check">광고 표시 확인 필요</span></aside>' +
    '</article>';

    v.innerHTML = html;

    // 사진 넘기기
    $$('.thumb', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.i, main = $('#gMain', v);
        main.querySelector('.ph').outerHTML = photo(it, { w: 1600, idx: i, eager: true, cls: 'ph-main', alt: '사진 ' + (i + 1) + ' / ' + imgs.length });
        $('#gCount', v).textContent = '사진 ' + (i + 1) + ' / ' + imgs.length;
        $$('.thumb', v).forEach(function (t) { var on = t === b; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); });
      });
    });
    $('#toSimilar', v).addEventListener('click', function () {
      var sec = $('#similar', v); sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); sec.focus({ preventScroll: true });
    });
  }

  function similar(it) {
    var y = it.yearNum || 0;
    var used = {}; ISSUES.forEach(function (s) { used[s.item.no] = 1; });
    var seen = {};
    return ITEMS.filter(function (x) {
      if (x.cat !== it.cat || x.no === it.no || used[x.no] || !x.img || !x.img.length) return false;
      var k = x.title.slice(0, 40); if (seen[k]) return false; seen[k] = 1; return true;
    }).sort(function (a, b) {
      var da = Math.abs((a.yearNum || 3000) - y) - (a.kor ? 15 : 0), db = Math.abs((b.yearNum || 3000) - y) - (b.kor ? 15 : 0);
      return da - db;
    }).slice(0, 6);
  }

  /* ---------- 문의 대화상자 ---------- */
  var dlg = $('#askDlg'), askForm = $('#askForm'), askNo = null;
  function openAsk(no) {
    var it = BY_NO[no]; if (!it) return;
    askNo = no;
    $('#askItem').textContent = clip(it.title, 120) + ' · ' + (yearOf(it) || '연도 모름');
    $('#askMsg').textContent = ''; $('#askMsg').className = 'form-msg';
    askForm.reset();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    askForm.name.focus();
  }
  function closeAsk() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  $$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', closeAsk); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeAsk(); });
  askForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var m = $('#askMsg');
    if (!askForm.name.value.trim()) { m.textContent = '이름을 적어 주세요.'; m.className = 'form-msg err'; askForm.name.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(askForm.email.value.trim())) { m.textContent = '이메일 주소를 확인해 주세요.'; m.className = 'form-msg err'; askForm.email.focus(); return; }
    if (!askForm.agree.checked) { m.textContent = '동의에 체크해 주세요.'; m.className = 'form-msg err'; askForm.agree.focus(); return; }
    var list = load(LS.ask, []);
    list.push({ no: askNo, name: askForm.name.value.trim(), email: askForm.email.value.trim(), msg: askForm.msg.value.trim(), at: new Date().toISOString() });
    save(LS.ask, list);
    m.textContent = '문의를 이 브라우저에 저장했어요 (시안이라 전송되지 않음). 저장된 문의 ' + list.length + '건.';
    m.className = 'form-msg ok';
  });

  /* ---------- 라우팅 · 공통 클릭 ---------- */
  var pendingGo = null;
  function go(id) {
    if (!$('#view-home').hidden) {
      var el = document.getElementById(id === 'cover' ? 'cover' : id);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
    } else { pendingGo = id; location.hash = '#/'; }
  }

  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); go(g.dataset.go); return; }
    var a = e.target.closest('[data-ask]');
    if (a) { openAsk(a.dataset.ask); return; }
    var vbtn = e.target.closest('[data-vid]');
    if (vbtn) { toast('영상 자리예요. 시안이라 실제 영상은 넣지 않았어요.'); }
  });

  function route() {
    var h = location.hash || '#/';
    var m = h.match(/^#\/issue\/(\d+)/);
    var home = $('#view-home'), iss = $('#view-issue');
    if (m) {
      home.hidden = true; iss.hidden = false;
      renderIssue(+m[1]);
      window.scrollTo(0, 0);
      var hd = $('#issHead'); if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); }
      document.title = (BY_N[+m[1]] ? 'No.' + m[1] + ' ' + BY_N[+m[1]].head + ' — ' : '') + '한 점의 이야기 · 기획안 014 샘플';
    } else {
      iss.hidden = true; home.hidden = false;
      if (!home.firstChild) renderHome(); else restoreSub();
      document.title = '한 점의 이야기 — TJKIM COLLECTION 기획안 014 샘플';
      if (pendingGo) { var id = pendingGo; pendingGo = null; setTimeout(function () { go(id); }, 30); }
      else window.scrollTo(0, 0);
    }
    $$('.nav a').forEach(function (a) { a.removeAttribute('aria-current'); });
    if (!m) $('.nav a[data-go="cover"]').setAttribute('aria-current', 'page');
  }
  window.addEventListener('hashchange', route);
  route();
})();
