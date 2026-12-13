/* 034 전체 전략 — 주제 후보 막대, 기획안 32개 분류, 할 일 체크 (브라우저 저장) */
(function () {
  'use strict';

  // 소장 목록 9,136점 (Books · Maps · Others · Prints 탭)의 제목 · 한글 설명에서 낱말로 센 대략 수 — 2026-12-11 목록 기준
  var THEMES = [
    { name: '삐라 · 전단', n: 125, first: true, note: '쇼츠 23편 · "삐라 100년" 영상이 있음' },
    { name: '청일 · 러일전쟁 판화', n: 118, first: true, note: '영상 "마지막 장은 가짜였다"' },
    { name: '동해 · 독도', n: 137, first: true, note: '북토크 · 책 1장 이야기' },
    { name: '신문 화보 (Le Petit Journal 등)', n: 159, first: true, note: '서양 신문에 실린 한국' },
    { name: '엽서', n: 345, first: true, note: '판화 · 인쇄물 탭에 몰려 있음' },
    { name: '한국전쟁 (지도 · 전단 · 사진)', n: 469, note: '삐라와 겹침' },
    { name: '서울 · 도성', n: 332, note: '도성도 · 경성 지도 · 사진' },
    { name: '올림픽 · 88', n: 200, note: '현대 작가 판화 — 권리 확인', warn: true },
    { name: '폴 자쿨레 판화', n: 122, note: '작가 권리 확인', warn: true },
    { name: '해도 (바다 지도)', n: 97, note: '지도 페이지와 이어짐' },
    { name: '개항장 (부산 · 제물포 · 원산)', n: 82, note: '' },
    { name: '만주 · 간도', n: 60, note: '' },
    { name: '지구본', n: 39, note: '오브제 — 소품 대여(033)와도' },
    { name: '선교사', n: 32, note: '고서 위주' },
    { name: '제주 · 하멜', n: 24, note: '책 8장 「하멜, 제주로 돌아가다」' }
  ];

  // 기획안 32개 → 기둥 (1 회사 · 2 지도 · 3 주제 · later 나중)
  var PLANS = [
    ['003', '회사 사이트', '1', '본안 (v0.3) — 1단계에 공개할 것'],
    ['027', '회사 사이트 · 레트로 잡지', '1', '디자인 시안'],
    ['029', '회사 사이트 · 포털', '1', '디자인 시안 — 세 기둥으로 보내는 입구에 잘 맞음'],
    ['030', '회사 사이트 · 전시 도록', '1', '디자인 시안'],
    ['001', '수집가를 만나는 집', '1', '회사 소개 안의 "수집가 이야기"로'],
    ['021', '연희우체국 2층 매장', '1', '오시는 길 · 매장 영상'],
    ['022', '포장 · 브랜드 굿즈', '1', '로고 · 색 · 도장 — 모든 페이지에 공통'],
    ['024', '매장을 바꾼다면', '1', '안쪽 일 (홈페이지 밖)'],
    ['006', '지도 위의 코레아', '2', '지도 페이지의 중심 — 연대 슬라이더'],
    ['002', 'TJKIM ARCHIVE', '2', '지도 목록 · 검색'],
    ['026', '과거를 걷다 AR', '2', '나중에 지도 페이지에 붙임'],
    ['012', '옛 지도 따라 걷기', '2', '나중에 지도 페이지에 붙임'],
    ['014', '한 점의 이야기', '3', '주제 페이지 글쓰기 방식'],
    ['031', '보물 찾는 법 (책)', '3', '이야기 재료 · 사장님 말투', 'md'],
    ['025', '수집인문학자 강의 · 책', '3', '이야기 재료'],
    ['015', '도록 · 그림책 출판', '3', '주제 페이지를 모아 책으로'],
    ['007', '수집인문학 교실', '3', '주제 페이지를 수업 자료로'],
    ['032', 'TJKIM SHOP · 그림 쇼핑몰', 'later', '4단계 첫 번째'],
    ['033', '촬영 소품 대여소', 'later', '4단계'],
    ['008', '이미지 라이선스', 'later', '4단계'],
    ['004', '작품 대여 · 전시 공간', 'later', ''],
    ['017', '시대 고증 · 촬영 소품', 'later', '033 과 짝'],
    ['009', '아트프린트 · 굿즈', 'later', '032 안의 코너로'],
    ['005', '첫 번째 수집', 'later', '032 안의 코너로'],
    ['010', '월간 경매', 'later', ''],
    ['013', '기관 컬렉션 제안실', 'later', '회사 홈페이지 상담과 이어짐'],
    ['011', '진품 감정 · 보존 상담소', 'later', ''],
    ['016', '월간 진품 상자', 'later', ''],
    ['018', '위탁 판매 장터', 'later', ''],
    ['019', '기업 기념 선물', 'later', ''],
    ['020', 'Korea Abroad', 'later', '회사 홈페이지 영어판과 이어짐'],
    ['023', '판매 대행', 'later', '']
  ];
  var LABEL = { '1': '① 회사', '2': '② 지도', '3': '③ 주제', later: '나중' };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // 주제 후보 막대
  var themesEl = document.getElementById('themes');
  if (themesEl) {
    var max = Math.max.apply(null, THEMES.map(function (t) { return t.n; }));
    var sorted = THEMES.slice().sort(function (a, b) { return (b.first ? 1 : 0) - (a.first ? 1 : 0) || b.n - a.n; });
    themesEl.innerHTML = sorted.map(function (t) {
      return '<div class="theme' + (t.first ? ' theme--first' : '') + '">' +
        '<div class="theme__head"><b>' + esc(t.name) + '</b>' +
        (t.first ? '<span class="badge">첫 다섯</span>' : '') +
        (t.warn ? '<span class="badge badge--warn">권리 확인</span>' : '') +
        '<span class="theme__n">약 ' + t.n.toLocaleString('ko-KR') + '점</span></div>' +
        '<div class="bar" aria-hidden="true"><i style="width:' + Math.max(3, Math.round(t.n / max * 100)) + '%"></i></div>' +
        (t.note ? '<p class="theme__note">' + esc(t.note) + '</p>' : '') +
        '</div>';
    }).join('');
  }

  // 기획안 카드
  var grid = document.getElementById('plangrid');
  function drawPlans(f) {
    grid.innerHTML = PLANS.filter(function (p) { return f === 'all' || p[2] === f; }).map(function (p) {
      var href = '../' + p[0] + '/' + (p[4] === 'md' ? '00.기획서.md' : 'index.html');
      return '<a class="plan plan--' + p[2] + '" href="' + href + '">' +
        '<span class="plan__no">' + p[0] + '</span>' +
        '<span class="plan__tag">' + LABEL[p[2]] + '</span>' +
        '<b>' + esc(p[1]) + '</b>' +
        (p[3] ? '<span class="plan__note">' + esc(p[3]) + '</span>' : '') + '</a>';
    }).join('');
  }
  if (grid) {
    drawPlans('all');
    var btns = document.querySelectorAll('.filter button');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.classList.toggle('is-on', x === b); x.setAttribute('aria-selected', x === b); });
        drawPlans(b.dataset.f);
      });
    });
  }

  // 할 일 체크 — 이 브라우저에만 저장
  var KEY = 'tj034-todo';
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { saved = {}; }
  document.querySelectorAll('[data-todo]').forEach(function (cb) {
    cb.checked = !!saved[cb.dataset.todo];
    cb.addEventListener('change', function () {
      saved[cb.dataset.todo] = cb.checked;
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* 저장 안 되면 무시 */ }
    });
  });
})();
