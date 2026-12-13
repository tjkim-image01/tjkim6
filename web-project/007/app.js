/* 수집인문학 교실 — 기획안 007 샘플
   데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS), ../assets/maps.js (TMECCA_MAPS), ../assets/photo.js (TJPhoto)
   네트워크 요청 없음 — file:// 에서 동작 */
(function () {
  'use strict';

  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var MAPS = window.TMECCA_MAPS || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- 사진이 안 뜰 때: 분류 그림 + 제목 카드 ---------- */
  var CAT = {
    MAP: { ko: '옛 지도', svg: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14"/>' },
    PRINT: { ko: '판화 · 인쇄물', svg: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/>' },
    BOOK: { ko: '고서 · 도서', svg: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>' },
    OBJECT: { ko: '생활 자료', svg: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>' }
  };
  function icon(cat) { var c = CAT[cat] || CAT.OBJECT; return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">' + c.svg + '</svg>'; }
  function phHTML(cat, title, year) {
    return '<span class="ph-icon">' + icon(cat) + '</span><span class="ph-cat">' + esc((CAT[cat] || CAT.OBJECT).ko) + (year ? ' · ' + esc(year) : '') + '</span><span class="ph-title">' + esc(title) + '</span>';
  }
  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var it = byNo[img.dataset.pno] || {};
      var el = document.createElement('span');
      el.className = 'ph ' + (img.className || '').replace('is-missing', '');
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', img.alt || '사진 준비 중');
      el.innerHTML = phHTML(it.cat || img.dataset.cat, shortTitle(it.title || img.alt || ''), it.year || '');
      img.replaceWith(el);
    };
  }
  function photo(it, w, cls) {
    if (!it.img || !it.img.length || !window.TJPhoto) return '<span class="ph ' + (cls || '') + '">' + phHTML(it.cat, shortTitle(it.title), it.year) + '</span>';
    return TJPhoto.tag(it.img[0], { w: w || 400, alt: shortTitle(it.title), cls: cls || '' }).replace('<img ', '<img data-pno="' + esc(it.no) + '" data-cat="' + esc(it.cat) + '" ');
  }

  /* 제목 다듬기: "Ukioe: ", "1988 Seoul Olympic Game: Art Poster: " 같은 앞머리를 떼고 짧게 */
  function shortTitle(t) {
    t = String(t || '')
      .replace(/^1988 Seoul Olympic Game:\s*Art Poster:\s*1988 서울올림픽:\s*/i, '')
      .replace(/^(Ukioe|Paul Jacoulet|삐라 및 분석자료|삐라|Poster)\s*[:\-]\s*/i, '')
      .replace(/\s+/g, ' ').trim();
    return t.length > 64 ? t.slice(0, 62).replace(/[\s,(]+[^\s]*$/, '') + '…' : t;
  }
  function koSnippet(it) {
    var d = String(it.desc || '');
    if (!/[가-힣]/.test(d.slice(0, 120))) return '';
    d = d.replace(/\s+/g, ' ').trim();
    return d.length > 110 ? d.slice(0, 108) + '…' : d;
  }

  var byNo = {};
  ITEMS.forEach(function (i) { if (!byNo[i.no]) byNo[i.no] = i; });

  /* 주제어로 고르기 → 소장번호 · 제목 중복 제거 → 연도순 → 고르게 n점 */
  function pick(fn, n, keyFn) {
    var seen = {}, out = [];
    ITEMS.forEach(function (i) {
      if (!fn(i)) return;
      var k = keyFn ? keyFn(i) : shortTitle(i.title).slice(0, 28).toLowerCase();
      if (seen[i.no] || seen[k]) return;
      seen[i.no] = seen[k] = 1; out.push(i);
    });
    out.sort(function (a, b) { return (a.yearNum || 9999) - (b.yearNum || 9999); });
    var total = out.length;
    if (out.length > n) {
      var step = (out.length - 1) / (n - 1), sel = [];
      for (var k = 0; k < n; k++) sel.push(out[Math.round(k * step)]);
      out = sel;
    }
    out.total = total;
    return out;
  }
  function t(i) { return i.title + ' ' + (i.maker || ''); }

  /* ---------- 29강 커리큘럼 (tjkim4/project/lecture/wiki/10-curriculum.md 원본) ---------- */
  var PARTS = [
    { n: '1부', name: '인간은 왜 수집하는가', goal: '수집이 소유 이상의 행위임을 자기 사례로 설명한다.', L: [
      ['1-01', '수집의 본능과 인간의 욕망', '인간은 왜 수집하는가'],
      ['1-02', '인류의 기억과 기록', '사라지는 것을 어떻게 붙잡았나'],
      ['1-03', '역사 속의 수집가들', '누가 무엇을 왜 모았나'],
      ['1-04', '수집과 박물관의 탄생', '개인의 방은 어떻게 모두의 방이 되었나'],
      ['1-05', '소유와 보존의 철학', '가진 사람은 무엇을 책임지나']] },
    { n: '2부', name: '인간과 문명의 이해', goal: '자료를 보기 전에 시대를 향한 질문을 먼저 세운다.', L: [
      ['2-01', '인류 문명의 탄생', '문명은 무엇을 남겼나'],
      ['2-02', '종교와 인간의 정신세계', '사람들은 무엇을 믿었나'],
      ['2-03', '전쟁과 평화', '전쟁은 어떻게 전해졌나'],
      ['2-04', '국가와 영토의 개념', '지도 위의 선은 누가 그었나'],
      ['2-05', '문자와 지식의 전파', '지식은 어떻게 건너갔나'],
      ['2-06', '교역과 문명의 교류', '물건은 어디까지 여행했나'],
      ['2-07', '예술과 인간의 표현', '사람들은 무엇을 아름답게 여겼나']] },
    { n: '3부', name: '가치란 무엇인가', goal: '가격과 가치를 나눠 말하고, 가치의 근거를 댄다.', L: [
      ['3-01', '가격과 가치의 차이', '비싼 것이 중요한 것인가'],
      ['3-02', '희소성은 어떻게 만들어지는가', '드물면 가치 있나'],
      ['3-03', '역사적 가치와 학술적 가치', '연구에 쓰이는 자료는 무엇이 다른가'],
      ['3-04', '평범한 물건이 문화유산이 되는 과정', '버려질 뻔한 것이 왜 남았나'],
      ['3-05', '시대에 따라 변화하는 가치', '평가는 왜 바뀌나']] },
    { n: '4부', name: '역사적 증거를 발견하는 방법', goal: '자료 하나를 놓고 "증언하는 것과 못 하는 것"을 기록한다.', L: [
      ['4-01', '지도에 담긴 인류의 세계관', '누가 어떤 목적으로 그렸나'],
      ['4-02', '고서에 담긴 지식과 사상', '판본은 무엇을 말하나'],
      ['4-03', '사진에 기록된 인간의 삶', '언제 어디서 찍었나'],
      ['4-04', '편지와 일기에 담긴 역사', '한 사람의 말은 어디까지 사실인가'],
      ['4-05', '예술품과 생활용품의 의미', '그림과 도구는 무엇을 보여 주나'],
      ['4-06', '역사적 고증과 진위 판단', '어떻게 확인하고 어디서 멈추나']] },
    { n: '5부', name: '수집인문학자의 실천', goal: '자기 수집 주제를 정하고 기록 카드를 만든다.', L: [
      ['5-01', '무엇을 수집해야 하는가', '나의 질문은 무엇인가'],
      ['5-02', '세계에서 역사자료를 발굴하는 방법', '어디서 어떻게 찾나'],
      ['5-03', '전문 수집가의 사고방식', '전문가는 무엇을 먼저 보나'],
      ['5-04', '수집의 윤리와 책임', '사면 안 되는 것은 무엇인가'],
      ['5-05', 'AI 시대의 수집과 연구', 'AI는 무엇을 돕고 무엇을 틀리나'],
      ['5-06', '미래 세대에 무엇을 남길 것인가', '100년 뒤의 문화유산은']] }
  ];
  var LECT = {};
  PARTS.forEach(function (p) { p.L.forEach(function (l) { LECT[l[0]] = { id: l[0], title: l[1], q: l[2], part: p.n }; }); });

  /* ---------- 키트 6종 (기획서 4장 초안) ---------- */
  var KITS = [
    {
      id: 'map', no: '01', phase: 1, title: '지도로 읽는 한국', sub: '섬에서 반도로', box: '#C8A273',
      target: '초5~중1', subj: ['사회', '지리'], f: ['elem', 'mid'],
      q: '이 지도를 그린 사람은 한국에 와 봤을까?',
      story: '17세기 서양 지도에서 한반도는 섬으로 그려지기도 했습니다. 18세기 당빌의 「조선왕국전도」를 거쳐 19세기 말에 지금 모양이 됩니다. 같은 땅이 지도마다 어떻게 달라지는지 연도순으로 놓고 봅니다.',
      objs: function () { return pick(function (i) { return i.cat === 'MAP' && i.kor && /cor[eé]e|corea|korea/i.test(i.title) && !/reproduction|replica|영인/i.test(i.title) && i.yearNum >= 1600 && i.yearNum <= 1900; }, 8); },
      replicas: function () { return MAPS.filter(function (m) { return /korea/.test(m.region); }); },
      lect: ['2-04', '4-01'],
      link: ['사회 · 지리 — 지도의 요소와 읽기', '사회 · 역사 — 서양과의 만남, 국토 인식의 변화'],
      orig: '키트에는 티메카가 만든 지도 영인본이 들어갑니다 (아래 사진은 실제 영인본). 원본 서양 고지도 1점은 보험을 들어 함께 보냅니다.'
    },
    {
      id: 'ukiyoe', no: '02', phase: 1, title: '판화로 본 개항기 조선', sub: '청일전쟁 목판화 읽기', box: '#B9895C',
      target: '중 · 고', subj: ['역사'], f: ['mid', 'high'],
      q: '이 그림은 사실을 그렸을까, 보여 주고 싶은 것을 그렸을까?',
      story: '1882년 임오군란부터 1894~95년 청일전쟁까지, 일본에서는 조선 소식을 화려한 다색 목판화(우키요에)로 찍어 팔았습니다. 청일전쟁의 싸움터는 조선 땅이었습니다. 누가, 누구에게 보여 주려고 만든 그림인지 따져 봅니다.',
      objs: function () { return pick(function (i) { return i.cat === 'PRINT' && /ukioe|ukiyo|우키요에/i.test(i.title) && i.yearNum >= 1882 && i.yearNum <= 1895; }, 7); },
      lect: ['2-03', '2-07', '4-06'],
      link: ['역사 — 개항과 근대 국가 수립 운동', '미술 — 판화의 기법과 대량 인쇄'],
      orig: '목판화 원본은 빛과 습기에 약해 키트에는 영인본을 넣고, 원본 1점은 액자에 넣어 보험과 함께 보냅니다.'
    },
    {
      id: 'bira', no: '03', phase: 1, title: '하늘에서 내린 종이', sub: '전쟁과 삐라', box: '#A9B49A',
      target: '중 · 고', subj: ['역사', '통일교육'], f: ['mid', 'high'],
      q: '종이 한 장으로 사람의 마음을 바꿀 수 있을까?',
      story: '전쟁 중에는 비행기에서 수백만 장의 전단(삐라)을 뿌렸습니다. 버려질 운명이던 종이가 어떻게 남아 지금 수업 자료가 되었는지, 누가 누구에게 무엇을 말하려 했는지 읽어 봅니다.',
      objs: function () { return pick(function (i) { return i.cat === 'PRINT' && /leaflet|삐라|propaganda|전단/i.test(i.title) && !/ukioe/i.test(i.title); }, 7); },
      lect: ['2-03', '3-04'],
      link: ['역사 — 6 · 25 전쟁과 분단', '통일교육 — 전쟁이 남긴 기록 읽기'],
      orig: '전단은 원본이 얇고 바스러지기 쉬워 키트에는 영인본을 넣습니다. 원본 1점은 투명 보호 봉투에 넣어 보냅니다.'
    },
    {
      id: 'olympic', no: '04', phase: 2, title: '세계가 본 1988 서울올림픽', sub: '아트포스터와 기념품', box: '#D9B95A',
      target: '초 · 중', subj: ['사회', '미술'], f: ['elem', 'mid'],
      q: '세계의 화가들은 서울을 어떻게 그렸을까?',
      story: '1988 서울올림픽 때 세계 여러 나라의 작가가 올림픽 아트포스터를 만들었습니다. 같은 행사를 서로 다른 눈으로 그린 포스터와 배지 · 모형 같은 기념품을 함께 놓고 봅니다.',
      objs: function () { return pick(function (i) { return /olympic|올림픽/i.test(i.title) && /1988|88|seoul/i.test(i.title) && i.yearNum >= 1988 && i.yearNum <= 1989; }, 7, function (i) { return shortTitle(i.title).split(/[:\-]/)[0].trim().slice(0, 14).toLowerCase(); }); },
      lect: ['2-07', '3-04'],
      link: ['사회 — 세계 속의 우리나라', '미술 — 포스터와 시각 디자인'],
      orig: '포스터는 영인본 인쇄물로, 기념품 1~2점은 원본으로 넣는 안을 검토합니다.'
    },
    {
      id: 'jacoulet', no: '05', phase: 2, title: '외국인이 그린 조선 사람', sub: '폴 자쿨레와 서양인의 기록', box: '#C29A7A',
      target: '고 · 성인', subj: ['역사', '미술'], f: ['high', 'adult'],
      q: '그림 속 사람은 정말 이렇게 생겼을까, 그린 사람이 그렇게 보았을까?',
      story: '프랑스 출신 판화가 폴 자쿨레(1896~1960)는 1930~50년대 조선 사람을 여러 차례 목판화로 남겼습니다. 19세기 서양 항해기의 석판화와 나란히 놓고 "밖에서 본 눈"을 읽습니다.',
      objs: function () { return pick(function (i) { return i.cat === 'PRINT' && (/jacoulet/i.test(t(i)) || /quelpart/i.test(i.title)); }, 8); },
      lect: ['2-07', '4-05'],
      link: ['역사 — 근대 사회의 생활 모습', '미술 — 목판화, 다른 문화의 시선'],
      orig: '목판화 원본은 출강 수업에서만 보여 드립니다. 키트에는 영인본과 확대 사진 카드가 들어갑니다.'
    },
    {
      id: 'hamel', no: '06', phase: 2, title: '책 한 권의 여행', sub: '하멜 표류기', box: '#9FB0A6',
      target: '성인 · 도서관', subj: ['인문 교양', '세계사'], f: ['adult'],
      q: '조선을 처음 서양에 알린 책은 어떻게 여러 나라 말로 퍼졌을까?',
      story: '1653년 제주에 표류한 네덜란드 선원 하멜의 기록은 1668년 네덜란드에서 나온 뒤 프랑스어(1670) · 영어로 옮겨졌습니다. 판본을 나란히 놓고 책 한 권이 건너간 길을 따라갑니다.',
      objs: function () { return pick(function (i) { return /hamel|하멜|quelpaert/i.test(i.title); }, 6); },
      lect: ['2-05', '2-06', '4-02'],
      link: ['도서관 인문 강좌 — 고서와 판본 읽기', '세계사 — 대항해 시대와 동아시아'],
      orig: '하멜 표류기 프랑스어판(1670) 원본은 키트로 보내지 않고 출강 수업에서만 보여 드립니다. 키트에는 펼친 면 영인본이 들어갑니다.'
    }
  ];
  KITS.forEach(function (k) { k.items = k.objs(); k.rep = k.replicas ? k.replicas() : []; });
  var KIT = {}; KITS.forEach(function (k) { KIT[k.id] = k; });

  /* ---------- 대상별 바로가기 ---------- */
  var AUD = [
    { id: 'school', icon: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>', who: '초 · 중 · 고 교사', need: '사회 · 역사 · 지리 단원에 맞는 진품 자료로 한 시간 수업', kits: ['map', 'ukiyoe', 'bira'], go: '#kits', f: 'mid', cta: '학년별 키트 보기' },
    { id: 'lib', icon: '<path d="M4 4h5v16H4zM10 4h4v16h-4zM15 5l4-1 2 15-4 1z"/>', who: '공공 · 작은도서관', need: '방학 특강, 인문학 프로그램, 연속 강좌', kits: ['hamel', 'jacoulet'], go: '#curriculum', cta: '연속 강좌 묶기' },
    { id: 'museum', icon: '<path d="M3 20h18M5 10h14M12 3l8 5H4z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>', who: '박물관 교육팀', need: '체험 교구, 특별전 연계 수업', kits: ['map', 'olympic'], go: '#kits', f: 'all', cta: '키트 전체 보기' },
    { id: 'corp', icon: '<rect x="4" y="7" width="16" height="13" rx="1"/><path d="M9 7V4h6v3M4 12h16"/>', who: '기업 · 단체', need: '임직원 교양 강좌 (출강 90분)', kits: ['jacoulet', 'hamel'], go: '#classes', cta: '출강 수업 보기' }
  ];
  $('#audGrid').innerHTML = AUD.map(function (a) {
    return '<a class="aud" href="' + a.go + '" data-f="' + (a.f || '') + '">' +
      '<span class="aud-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">' + a.icon + '</svg></span>' +
      '<strong>' + a.who + '</strong><span class="aud-need">' + a.need + '</span>' +
      '<span class="aud-kits">' + a.kits.map(function (k) { return '<em>' + KIT[k].title + '</em>'; }).join('') + '</span>' +
      '<span class="aud-cta">' + a.cta + ' →</span></a>';
  }).join('');
  $$('.aud').forEach(function (a) { a.addEventListener('click', function () { if (a.dataset.f) setFilter(a.dataset.f); }); });

  /* ---------- 상품 ---------- */
  var PRODUCTS = [
    { t: '수업 키트 대여', d: '주제 하나에 진품(또는 영인본) 5~8점 + 해설 카드 + 학생 활동지 + 교사용 지도안 + 보관 상자', m: '1~4주 대여 · 학급 단위', go: '#kits' },
    { t: '출강 수업', d: 'TJ Kim 이 직접 진품을 들고 가는 90분 수업', m: '회당 30명 안팎', go: '#classes' },
    { t: '연속 강좌', d: '29강 커리큘럼에서 4 · 8 · 12강을 골라 묶음', m: '도서관 · 평생교육', go: '#curriculum' },
    { t: '교사 연수', d: '「수업에서 1차 사료 쓰는 법」 3시간', m: '교육청 · 연구회', go: '#classes' }
  ];
  $('#prodGrid').innerHTML = PRODUCTS.map(function (p, i) {
    return '<a class="prod" href="' + p.go + '"><span class="prod-n">0' + (i + 1) + '</span><strong>' + p.t + '</strong><p>' + p.d + '</p><span class="prod-m">' + p.m + '</span><span class="prod-price">기관 견적</span></a>';
  }).join('');

  /* ---------- 키트 상자 그림 ---------- */
  function boxHTML(k, size) {
    var peek = k.rep.length ? '<figure class="kb-item kb-i1"><img src="../assets/img/' + k.rep[0].file + '" alt="' + esc(k.rep[0].ko) + ' 영인본"></figure>'
      : (k.items[0] ? '<figure class="kb-item kb-i1">' + photo(k.items[0], 300) + '</figure>' : '');
    var peek2 = k.rep.length > 3 ? '<figure class="kb-item kb-i2"><img src="../assets/img/' + k.rep[3].file + '" alt="' + esc(k.rep[3].ko) + ' 영인본"></figure>'
      : (k.items[1] ? '<figure class="kb-item kb-i2">' + photo(k.items[1], 300) + '</figure>' : '');
    return '<div class="kitbox ' + (size || '') + '" style="--box:' + k.box + '">' +
      '<div class="kb-items">' + peek + peek2 + '<figure class="kb-item kb-i3 kb-card"><b>해설 카드</b><span>누가 · 언제 · 왜</span><span>증언하는 것</span><span>모르는 것</span></figure></div>' +
      '<div class="kb-body"><span class="kb-tape"></span>' +
      '<div class="kb-label"><span class="kb-no">KIT ' + k.no + '</span><strong>' + k.title + '</strong><span class="kb-sub">' + k.sub + '</span>' +
      '<span class="kb-badges"><em>' + k.target + '</em>' + k.subj.map(function (s) { return '<em>' + s + '</em>'; }).join('') + '</span></div>' +
      '<span class="kb-stamp">취급주의<br>FRAGILE</span></div></div>';
  }

  function kitCard(k) {
    var strip = k.items.slice(0, 5).map(function (it) { return '<span class="strip-cell">' + photo(it, 240, 'strip-img') + '</span>'; }).join('');
    return '<article class="kit" data-kit="' + k.id + '" data-f="' + k.f.join(' ') + '">' +
      '<button class="kit-hit" type="button" data-open="' + k.id + '" aria-label="' + k.title + ' 키트 자세히 보기"></button>' +
      '<div class="kit-visual">' + boxHTML(k) + '<span class="phase phase-' + k.phase + '">' + k.phase + '단계</span></div>' +
      '<div class="kit-strip" aria-label="이 키트에 쓰이는 소장품 사진">' + strip + '</div>' +
      '<div class="kit-text">' +
      '<p class="kit-badges"><span class="b-grade">' + k.target + '</span>' + k.subj.map(function (s) { return '<span class="b-subj">' + s + '</span>'; }).join('') + '</p>' +
      '<h3>' + k.title + ' <small>' + k.sub + '</small></h3>' +
      '<p class="kit-q">“' + k.q + '”</p>' +
      '<p class="kit-meta"><span>근거 소장품 <b>' + k.items.total + '</b>점에서 ' + k.items.length + '점 선택</span><span>1~4주 대여</span></p>' +
      '<span class="kit-more">상자 열어 보기 →</span></div></article>';
  }
  $('#kitGrid').innerHTML = KITS.map(kitCard).join('');

  function setFilter(f) {
    $$('#kitFilter .chip').forEach(function (c) { c.classList.toggle('is-on', c.dataset.f === f); });
    $$('.kit').forEach(function (el) { el.hidden = !(f === 'all' || el.dataset.f.split(' ').indexOf(f) > -1); });
  }
  $('#kitFilter').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (b) setFilter(b.dataset.f); });

  /* ---------- 6단계 ---------- */
  var STEPS = [
    ['질문으로 시작', '“이 지도를 그린 사람은 한국에 와 봤을까?” 답을 모른 채로 시작합니다.', '5분'],
    ['물건 보기', '장갑을 끼고 진품 · 영인본을 직접 봅니다. 돋보기와 확대 사진을 함께 씁니다.', '10분'],
    ['단서 찾기', '활동지에 날짜 · 글자 · 그림 · 종이에서 찾은 단서 3개를 적습니다.', '10분'],
    ['이야기 듣기', '이 물건이 만들어진 때와 만든 사람, 전해진 길을 듣습니다.', '10분'],
    ['생각 나누기', '여는 질문에 대한 내 답을 단서 번호와 함께 씁니다.', '7분'],
    ['사실과 해석 가르기', '내 답의 문장마다 확인 · 근거 있음 · 해석 · 모름을 표시합니다.', '3분']
  ];
  $('#steps').innerHTML = STEPS.map(function (s, i) {
    return '<li class="step"><span class="step-n">' + (i + 1) + '</span><strong>' + s[0] + '</strong><p>' + s[1] + '</p><span class="step-t">' + s[2] + '</span></li>';
  }).join('');

  /* ---------- 수업 3종 + 90분 예시 ---------- */
  var CLASSES = [
    { t: '출강 수업', time: '90분', who: '회당 30명 안팎', d: 'TJ Kim 이 원본 소장품을 들고 교실 · 강당 · 도서관으로 갑니다. 키트 주제 하나를 골라 6단계로 진행합니다.', tags: ['학교', '도서관', '기업'], want: '출강 수업 (90분)' },
    { t: '연속 강좌', time: '4 · 8 · 12강', who: '도서관 · 평생교육', d: '29강 커리큘럼에서 기관이 강의를 골라 한 학기 강좌로 묶습니다. 매 회 소장품 1~3점을 함께 봅니다.', tags: ['도서관', '평생교육원'], want: '연속 강좌' },
    { t: '교사 연수', time: '3시간', who: '교육청 · 연구회', d: '「수업에서 1차 사료 쓰는 법」. 활동지를 직접 풀어 보고, 사실과 해석을 가르는 발문을 연습합니다.', tags: ['교육청', '교과 연구회'], want: '교사 연수 (3시간)' }
  ];
  $('#classGrid').innerHTML = CLASSES.map(function (c) {
    return '<article class="cls"><p class="cls-time">' + c.time + '</p><h3>' + c.t + '</h3><p class="cls-who">' + c.who + '</p><p>' + c.d + '</p>' +
      '<p class="cls-tags">' + c.tags.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</p>' +
      '<p class="cls-foot"><span class="prod-price">기관 견적</span><button type="button" class="link-btn" data-want="' + c.want + '">이 수업 문의 →</button></p></article>';
  }).join('');
  var TL = [['0:00', '여는 질문', '오늘의 물건을 천으로 덮어 둔 채 질문을 던집니다'], ['0:10', '물건 보기', '모둠별로 원본 1점 · 영인본 여러 점을 돌려 봅니다'], ['0:30', '단서 찾기', '활동지 ③ — 날짜 · 글자 · 그림 · 종이'], ['0:45', '쉬는 시간', ''], ['0:55', '이야기 듣기', '수집가가 이 물건을 어디서, 왜 샀는지'], ['1:15', '생각 나누기 · 표시하기', '내 답을 쓰고 확인 / 근거 있음 / 해석 / 모름 표시'], ['1:30', '마침', '']];
  $('#timeline').innerHTML = TL.map(function (r) { return '<li><time>' + r[0] + '</time><b>' + r[1] + '</b>' + (r[2] ? '<span>' + r[2] + '</span>' : '') + '</li>'; }).join('');

  /* ---------- 커리큘럼 + 묶음 ---------- */
  var kitByLect = {};
  KITS.forEach(function (k) { k.lect.forEach(function (l) { (kitByLect[l] = kitByLect[l] || []).push(k); }); });
  $('#parts').innerHTML = PARTS.map(function (p, pi) {
    return '<details class="part"' + (pi < 2 ? ' open' : '') + '><summary><span class="part-n">' + p.n + '</span><span class="part-name">' + p.name + '</span><span class="part-c">' + p.L.length + '강</span></summary>' +
      '<p class="part-goal">끝나면: ' + p.goal + '</p><ul class="lects">' +
      p.L.map(function (l) {
        var ks = kitByLect[l[0]] || [];
        return '<li><button type="button" class="lect" data-id="' + l[0] + '" aria-pressed="false"><span class="lect-id">' + l[0] + '</span>' +
          '<span class="lect-main"><strong>' + l[1] + '</strong><span class="lect-q">' + l[2] + '</span></span>' +
          '<span class="lect-kits">' + ks.map(function (k) { return '<em>KIT ' + k.no + '</em>'; }).join('') + '</span><span class="lect-add" aria-hidden="true"></span></button></li>';
      }).join('') + '</ul></details>';
  }).join('');
  var bundle = [];
  function renderBundle() {
    var n = bundle.length;
    $('#bundleN').textContent = n;
    $$('#bundle [data-s]').forEach(function (s) { s.classList.toggle('is-on', +s.dataset.s === n); s.classList.toggle('is-past', n > +s.dataset.s); });
    $('#bundleGo').disabled = n === 0;
    $('#bundleGo').textContent = n === 0 ? '강의를 골라 담으세요' : (n === 4 || n === 8 || n === 12 ? n + '강 묶음으로 문의' : '이 묶음으로 문의 (' + n + '강)');
  }
  $('#parts').addEventListener('click', function (e) {
    var b = e.target.closest('.lect'); if (!b) return;
    var id = b.dataset.id, i = bundle.indexOf(id);
    if (i > -1) bundle.splice(i, 1); else { if (bundle.length >= 12) { toast('연속 강좌는 12강까지 묶을 수 있습니다.'); return; } bundle.push(id); }
    b.setAttribute('aria-pressed', i > -1 ? 'false' : 'true');
    renderBundle();
  });
  $('#bundleGo').addEventListener('click', function () {
    bundle.sort();
    goBooking('연속 강좌', '연속 강좌 ' + bundle.length + '강: ' + bundle.map(function (id) { return id + ' ' + LECT[id].title; }).join(', '));
  });
  renderBundle();

  /* ---------- 자료실 ---------- */
  var DOCS = [
    ['활동지 ③ 단서 찾기', '날짜 · 글자 · 그림 · 종이 네 칸 활동지 (A4 1쪽)', 'sheet'],
    ['교사용 지도안 견본', 'KIT 01 「지도로 읽는 한국」 45분 · 90분 지도안', 'soon'],
    ['해설 카드 견본', '누가 · 언제 · 왜 / 증언하는 것 / 증언하지 못하는 것 / 모르는 것', 'soon'],
    ['사실과 해석 표시 카드', '확인 · 근거 있음 · 해석 · 모름 네 장', 'soon'],
    ['원본 다루는 법', '장갑 끼기, 빛과 습기, 돌려 보기 순서 (교실 게시용)', 'soon'],
    ['키트 받기 · 돌려보내기 안내', '상자 열기 전 확인표, 반납 포장 순서', 'soon']
  ];
  $('#docs').innerHTML = DOCS.map(function (d) {
    return '<li class="doc"><span class="doc-ic" aria-hidden="true">PDF</span><span class="doc-t"><strong>' + d[0] + '</strong><span>' + d[1] + '</span></span>' +
      (d[2] === 'sheet' ? '<a class="doc-btn" href="#worksheet">견본 보기</a>' : '<span class="doc-soon">2단계 준비 중</span>') + '</li>';
  }).join('');

  /* ---------- 키트 상세 모달 ---------- */
  var modal = $('#kitModal'), lastFocus = null;
  function openKit(id) {
    var k = KIT[id]; if (!k) return;
    var objs = k.items.map(function (it) {
      var sn = koSnippet(it);
      return '<li class="obj"><span class="obj-ph">' + photo(it, 400, 'obj-img') + '</span>' +
        '<span class="obj-t"><span class="obj-meta">' + esc(it.year || '연도 미상') + ' · ' + esc((CAT[it.cat] || CAT.OBJECT).ko) + '</span>' +
        '<strong>' + esc(shortTitle(it.title)) + '</strong>' + (sn ? '<span class="obj-d">' + esc(sn) + '</span>' : '') +
        '<span class="obj-no">' + esc(it.no) + (it.size ? ' · ' + esc(it.size) : '') + '</span></span></li>';
    }).join('');
    var reps = k.rep.length ? '<h4 class="m-h">키트에 들어가는 영인본 <span class="m-h-s">실제 제작된 티메카 영인본 ' + k.rep.length + '점</span></h4><ul class="reps">' +
      k.rep.map(function (m) { return '<li><img src="../assets/img/' + m.file + '" alt="' + esc(m.ko) + '" loading="lazy"><span><b>' + esc(m.ko) + '</b>' + esc(m.maker) + ' · ' + esc(m.yearLabel) + '</span></li>'; }).join('') + '</ul>' : '';
    var first = k.items[0] || {};
    var html =
      '<div class="m-top">' +
      '<div class="m-box">' + boxHTML(k, 'kitbox-m') + '</div>' +
      '<div class="m-intro"><p class="kit-badges"><span class="b-grade">' + k.target + '</span>' + k.subj.map(function (s) { return '<span class="b-subj">' + s + '</span>'; }).join('') + '<span class="phase phase-' + k.phase + '">' + k.phase + '단계</span></p>' +
      '<h2 id="mTitle">' + k.title + ' <small>— ' + k.sub + '</small></h2>' +
      '<p class="m-q">여는 질문 · “' + k.q + '”</p><p>' + k.story + '</p>' +
      '<dl class="m-facts"><div><dt>대여 기간</dt><dd>1~4주 (학급 단위)</dd></div><div><dt>수업 시간</dt><dd>45분 · 90분 지도안</dd></div><div><dt>비용</dt><dd>기관 견적</dd></div></dl>' +
      '<button type="button" class="btn btn-green" data-book="' + k.id + '">이 키트 예약 문의</button></div></div>' +

      '<section class="m-sec"><h3>들어 있는 것</h3>' +
      '<ul class="contents">' +
      '<li><b>' + (k.items.length) + '점</b>실물 자료<span>영인본 + 원본 1점</span></li>' +
      '<li><b>' + (k.items.length) + '장</b>해설 카드<span>자료마다 한 장</span></li>' +
      '<li><b>30부</b>학생 활동지<span>단서 찾기 ③ <em class="tag-ex">예시</em></span></li>' +
      '<li><b>1권</b>교사용 지도안<span>6단계 · 발문 · 예상 답</span></li>' +
      '<li><b>1벌</b>보관 상자<span>면장갑 · 돋보기 · 반납표</span></li></ul>' +
      '<div class="orig"><span class="orig-tag">원본 / 영인본</span><p>' + k.orig + ' <small>(기획서 D1 기본값 — 확정 전)</small></p></div>' +
      reps +
      '<h4 class="m-h">이 주제의 소장품 <span class="m-h-s">TJKIM COLLECTION 목록에서 주제어로 고른 ' + k.items.length + '점 / 해당 ' + k.items.total + '점</span></h4>' +
      '<ul class="objs">' + objs + '</ul>' +
      '<div class="cards-row">' +
      '<article class="hcard"><p class="hc-k">해설 카드 · 앞면</p><div class="hc-ph">' + (first.no ? photo(first, 400, 'hc-img') : '') + '</div><p class="hc-t">' + esc(shortTitle(first.title || '')) + '</p><p class="hc-m">' + esc(first.year || '') + ' · ' + esc(first.no || '') + '</p></article>' +
      '<article class="hcard hcard-back"><p class="hc-k">해설 카드 · 뒷면</p><ul>' +
      '<li><span class="claim c-ok">확인</span>누가 · 언제 · 왜 만들었나</li><li><span class="claim c-src">근거 있음</span>어떻게 전해졌나</li><li><span class="claim c-view">해석</span>이 물건이 증언하는 것</li><li><span class="claim c-unk">모름</span>증언하지 못하는 것 · 모르는 것</li></ul>' +
      '<p class="hc-note">카드 문장마다 네 가지 표시 중 하나를 붙입니다.</p></article>' +
      '<a class="hcard hcard-sheet" href="#worksheet" data-close><p class="hc-k">학생 활동지</p><p class="hc-big">단서 찾기</p><p>날짜 · 글자 · 그림 · 종이</p><span>견본 보기 →</span></a>' +
      '</div></section>' +

      '<section class="m-sec m-two"><div><h3>교과 연계</h3><ul class="links">' + k.link.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ul><p class="small-note"><span class="tag-ex">예시</span> 연계 단원은 학교 교육과정 확인 전 제안입니다.</p>' +
      '<h3>연결 강의 (수집인문학 29강)</h3><ul class="links">' + k.lect.map(function (l) { return '<li><b>' + l + '</b> ' + LECT[l].title + ' <span class="muted">— ' + LECT[l].q + '</span></li>'; }).join('') + '</ul></div>' +
      '<div><h3>수업 흐름</h3><ol class="mini-steps">' + STEPS.map(function (s, i) { return '<li><b>' + (i + 1) + '</b><span><strong>' + s[0] + '</strong>' + (i === 0 ? ' — “' + k.q + '”' : '') + '</span></li>'; }).join('') + '</ol></div></section>' +
      '<div class="m-foot"><p>대여 기간 <b>1~4주</b> · 비용 <b>기관 견적</b></p><button type="button" class="btn btn-green" data-book="' + k.id + '">예약 문의</button></div>';
    $('#modalBody').innerHTML = html;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('no-scroll');
    $('.modal-panel', modal).scrollTop = 0;
    $('.modal-panel', modal).focus();
  }
  function closeKit() {
    if (modal.hidden) return;
    modal.hidden = true; document.body.classList.remove('no-scroll');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'); if (o) { openKit(o.dataset.open); return; }
    var bk = e.target.closest('[data-book]'); if (bk) { closeKit(); goBooking(KIT[bk.dataset.book].title); return; }
    var w = e.target.closest('[data-want]'); if (w) { goBooking(w.dataset.want); return; }
    if (e.target.closest('[data-close]')) closeKit();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeKit();
    if (e.key === 'Tab' && !modal.hidden) {
      var f = $$('button, a[href], input, select, textarea', modal).filter(function (x) { return x.offsetParent; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- 예약: 달력 ---------- */
  var TODAY = new Date(2026, 11, 12);            // 시안 기준일 (기획서 작성일)
  var MONTHS = [[2026, 11], [2027, 0], [2027, 1]]; // 2026.12 ~ 2027.2
  var mi = 0, picked = null;
  function key(y, m, d) { return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
  var OFF = { '2026-12-25': '휴무', '2027-01-01': '휴무', '2027-02-05': '휴무', '2027-02-08': '휴무' };
  var FULL = { '2026-12-15': 1, '2026-12-16': 1, '2026-12-22': 1, '2027-01-07': 1, '2027-01-08': 1, '2027-01-13': 1, '2027-01-20': 1, '2027-01-21': 1, '2027-02-17': 1, '2027-02-24': 1 };
  var FEW = { '2026-12-17': 1, '2026-12-23': 1, '2027-01-14': 1, '2027-01-22': 1, '2027-01-27': 1, '2027-02-18': 1, '2027-02-19': 1 };
  function status(y, m, d) {
    var dt = new Date(y, m, d), k = key(y, m, d), wd = dt.getDay();
    if (dt <= TODAY) return ['off', '지난 날'];
    if (wd === 0) return ['off', '일요일 휴무'];
    if (OFF[k]) return ['off', OFF[k]];
    if (FULL[k]) return ['full', '마감'];
    if ((dt - TODAY) / 864e5 < 3) return ['off', '준비 기간 (3일 전까지 문의)'];
    if (FEW[k]) return ['few', '남은 자리 적음'];
    return ['open', '예약 가능'];
  }
  function renderCal() {
    var y = MONTHS[mi][0], m = MONTHS[mi][1];
    $('#calTitle').textContent = y + '년 ' + (m + 1) + '월';
    $('#calPrev').disabled = mi === 0; $('#calNext').disabled = mi === MONTHS.length - 1;
    var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), h = '';
    for (var i = 0; i < first; i++) h += '<span class="cd cd-empty"></span>';
    for (var d = 1; d <= days; d++) {
      var s = status(y, m, d), k = key(y, m, d), wd = (first + d - 1) % 7;
      var can = s[0] === 'open' || s[0] === 'few';
      h += '<button type="button" class="cd cd-' + s[0] + (wd === 0 ? ' sun' : '') + (wd === 6 ? ' sat' : '') + (picked === k ? ' is-picked' : '') + '" data-k="' + k + '"' +
        (can ? '' : ' disabled') + ' aria-label="' + (m + 1) + '월 ' + d + '일 ' + s[1] + '" title="' + s[1] + '">' + d + '</button>';
    }
    $('#calDays').innerHTML = h;
  }
  $('#calPrev').addEventListener('click', function () { if (mi > 0) { mi--; renderCal(); } });
  $('#calNext').addEventListener('click', function () { if (mi < MONTHS.length - 1) { mi++; renderCal(); } });
  $('#calDays').addEventListener('click', function (e) {
    var b = e.target.closest('.cd'); if (!b || b.disabled) return;
    picked = b.dataset.k; renderCal();
    var p = picked.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
    $('#calPicked').innerHTML = '고른 날짜: <b>' + p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일 (' + '일월화수목금토'[dt.getDay()] + ')</b>' + (b.classList.contains('cd-few') ? ' · 남은 자리 적음' : '');
    $('#fError').hidden = true;
  });
  renderCal();

  /* ---------- 예약: 양식 ---------- */
  var WANT = KITS.map(function (k) { return 'KIT ' + k.no + ' ' + k.title; }).concat(CLASSES.map(function (c) { return c.want; }));
  $('#wantSel').innerHTML = '<option value="">골라 주세요</option>' +
    '<optgroup label="수업 키트 대여">' + KITS.map(function (k) { return '<option>KIT ' + k.no + ' ' + k.title + '</option>'; }).join('') + '</optgroup>' +
    '<optgroup label="수업 · 연수">' + CLASSES.map(function (c) { return '<option>' + c.want + '</option>'; }).join('') + '</optgroup>';
  function goBooking(what, memo) {
    var sel = $('#wantSel'), v = WANT.filter(function (w) { return w.indexOf(what) > -1; })[0];
    if (v) sel.value = v;
    $('#periodSel').value = /^KIT/.test(sel.value) ? '2주' : '해당 없음';
    if (memo) $('#bookForm').memo.value = memo;
    var bf = $('#bookForm'); if (bf.hidden) resetForm();
    document.getElementById('booking').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast((v || what) + ' — 예약 양식에 담았습니다.');
  }
  $('#wantSel').addEventListener('change', function () { $('#periodSel').value = /^KIT/.test(this.value) ? '2주' : '해당 없음'; });

  $('#bookForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, err = [];
    if (!picked) err.push('달력에서 날짜');
    if (!f.orgName.value.trim()) err.push('기관명');
    if (!f.person.value.trim()) err.push('담당자');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) err.push('올바른 이메일');
    if (!f.size.value.trim()) err.push('학년 · 인원');
    if (!f.want.value) err.push('원하는 키트 · 수업');
    $$('input, select', f).forEach(function (x) { x.classList.remove('is-bad'); });
    if (err.length) {
      var box = $('#fError'); box.textContent = err.join(', ') + '을(를) 채워 주세요.'; box.hidden = false;
      ['orgName', 'person', 'size', 'want'].forEach(function (n) { if (!f[n].value.trim()) f[n].classList.add('is-bad'); });
      if (err.indexOf('올바른 이메일') > -1) f.email.classList.add('is-bad');
      if (!picked) document.getElementById('cal').classList.add('shake');
      setTimeout(function () { document.getElementById('cal').classList.remove('shake'); }, 600);
      return;
    }
    var p = picked.split('-');
    var no = 'EDU-' + p.join('').slice(2) + '-' + String(Math.floor(Math.random() * 9000) + 1000);
    var isKit = /^KIT/.test(f.want.value);
    var done = document.createElement('div');
    done.className = 'book-done'; done.id = 'bookDone';
    done.innerHTML = '<span class="done-stamp">접수</span><p class="eyebrow">문의가 접수되었습니다 (시안)</p>' +
      '<h3>' + esc(f.orgName.value) + ' · ' + esc(f.person.value) + ' 님</h3>' +
      '<dl><div><dt>접수 번호</dt><dd>' + no + '</dd></div>' +
      '<div><dt>기관 유형</dt><dd>' + esc(f.org.value) + '</dd></div>' +
      '<div><dt>' + (isKit ? '키트 받는 날' : '수업 날') + '</dt><dd>' + p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일' + (isKit ? ' · ' + esc(f.period.value) + ' 대여' : '') + '</dd></div>' +
      '<div><dt>원하는 것</dt><dd>' + esc(f.want.value) + '</dd></div>' +
      '<div><dt>학년 · 인원</dt><dd>' + esc(f.size.value) + '</dd></div>' +
      '<div><dt>회신</dt><dd>' + esc(f.email.value) + ' 로 2일 안에 기관 견적</dd></div></dl>' +
      '<p class="f-hint">시안이므로 실제로 전송되거나 저장되지 않았습니다. 실제 사이트에서는 구글 폼 → 구글 시트로 접수합니다 (기획서 8장).</p>' +
      '<button type="button" class="btn btn-chalk-dark" id="bookAgain">새 문의 쓰기</button>';
    f.hidden = true;
    f.parentNode.appendChild(done);
    done.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('#bookAgain').addEventListener('click', resetForm);
  });
  function resetForm() {
    var d = $('#bookDone'); if (d) d.remove();
    $('#bookForm').hidden = false;
  }

  /* ---------- 기타 ---------- */
  $('#printSheet').addEventListener('click', function () { document.body.classList.add('print-sheet'); window.print(); setTimeout(function () { document.body.classList.remove('print-sheet'); }, 500); });

  var navBtn = $('.nav-toggle');
  navBtn.addEventListener('click', function () {
    var open = document.body.classList.toggle('nav-open');
    navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $$('#mainNav a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('nav-open'); navBtn.setAttribute('aria-expanded', 'false'); }); });

  var tt;
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 2600);
  }
})();
