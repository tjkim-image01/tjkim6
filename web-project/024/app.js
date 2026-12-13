/* 기획안 024 · 매장을 바꾼다면
   데이터 → 화면. fetch 없음 (file:// 에서 열림). 저장은 localStorage 만. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* ───────── 1. 강점 · 기회 ───────── */
  var STRENGTHS = [
    { t: '0:01', h: '문 앞부터 색과 이야기', p: '옛 포스터 엽서가 꽂힌 회전대, 1972 뮌헨 올림픽 포스터 벽, 안쪽으로 이끄는 아치 문.' },
    { t: '0:21', h: '보물 밀도', p: 'LOVE 조각과 팝아트 판화 너머로 천장까지 찬 서가. 한 바퀴에 볼 것이 끝이 없는 방이에요.' },
    { t: '0:30', h: '만지고 싶은 창가', p: '부엉이 · 어린 왕자 인형, 여러 나라 말 해리 포터, 옛 타자기, 작은 책 압착기.' },
    { t: '1:27', h: '이름표와 분홍 리본', p: '유리 진열대에 금색 받침 이름표가 이미 있고, 창에 묶인 분홍 리본은 매장의 색이 됐어요.' },
    { t: '1:39', h: '셀프 커피 · 지도 서랍', p: '"Coffee Self 2,000원"은 머물게 하는 장치. 나무 평면 서랍장은 그대로 지도 서랍이 됩니다.' },
    { t: '1:52', h: '입체경과 레일 조명', p: '옛 입체경(스테레오스코프)이 있어 입체사진을 "보는" 체험이 가능해요. 레일 조명도 이미 있어요.' },
    { t: '2:12', h: '이 매장만의 보물', p: '옛 한국 입체사진 판, 원본 고지도, 지구본. 창에는 거리에서 보이는 "Art Prints" 글자.' },
    { t: '3:42', h: '호두나무 유리 서가', p: '격자 유리문 서가와 가죽 장정 전집. 옆에는 1735년 지도 이야기를 적은 좋은 안내문.' },
    { t: '4:12', h: '젊은 손님의 선반', p: 'LOVE 조각, 물방울 호박, KAWS · One Red Dot 같은 아트북. 사진 찍고 싶은 구역이에요.' },
    { t: '1F', h: '우체국 위의 가게', p: '연희우체국 2층. "2층에서 고르고 1층에서 부치는 엽서"라는 이야기가 저절로 생겨요.' }
  ];
  var OPPS = [
    { h: '첫 시선', now: '입구에서 먼저 보이는 건 현대 포스터 · 계절 장식 · 팝 소품이에요. 고지도 · 고서의 방이라는 게 안쪽에 숨어 있어요.', next: '입구 책상 가운데에 "오늘의 한 점" 이젤과 한 줄 안내', lv: 'A' },
    { h: '동선', now: '어디서 시작해 어디로 가는지 표시가 없어, 처음 온 손님은 한가운데서 잠깐 멈춰요.', next: '구역 이름 다섯 개와 ①→⑤ 순서 표지', lv: 'B' },
    { h: '넘겨 볼 수 없는 더미', now: '좋은 액자 · 판화가 겹쳐 세워져 있어 뒤쪽은 꺼내 보기 어려워요 (4:12).', next: '넘겨 보는 상자, 꺼내 보는 서랍', lv: 'B' },
    { h: '이야기 카드', now: '1735년 지도 안내문(3:42) 같은 좋은 카드가 한두 곳뿐이에요.', next: '022 이름표 형식의 이야기 카드를 구역마다', lv: 'A' },
    { h: '앉아서 만져 볼 자리', now: '천천히 펼쳐 볼 자리가 없어요. 흰 천 테이블(4:57)은 지금 다과 자리로 쓰여요.', next: '장갑 · 받침 · 돋보기가 있는 앉는 책상', lv: 'B' },
    { h: '사진 찍는 자리', now: '찍고 싶은 곳은 많은데 "여기서 찍으세요"가 정해져 있지 않아요.', next: '포토 스팟 세 곳 (서가 앞 · 창가 지구본 · LOVE 선반)', lv: 'B' },
    { h: '빛', now: '천장 형광등 패널이 밝지만 차가워요 (0:21 · 1:39). 서가 유리에 불빛이 비쳐 책등이 흐려요 (3:42).', next: '서가와 "한 점"에만 따뜻한 빛 — 스탠드부터, 나중에 조명 설계', lv: 'A→C' }
  ];
  $('#strengths').innerHTML = STRENGTHS.map(function (s) {
    return '<li><span class="mono st-t">' + esc(s.t) + '</span><b>' + esc(s.h) + '</b><p>' + esc(s.p) + '</p></li>';
  }).join('');
  $('#opps').innerHTML = OPPS.map(function (o, i) {
    return '<li><span class="mono op-n">0' + (i + 1) + '</span><div class="op-b"><b>' + esc(o.h) + '</b>' +
      '<p class="op-now"><span class="mono">지금</span>' + esc(o.now) + '</p>' +
      '<p class="op-next"><span class="mono">바꾸면</span><span>' + esc(o.next) + ' <em class="mono lv">' + esc(o.lv) + '단계</em></span></p></div></li>';
  }).join('');

  /* ───────── 2. 3단계 ───────── */
  var LEVELS = [
    { k: 'A', name: '작은 변화', time: '1~2주', effort: 1, cost: '0~30만 원', costNote: '거의 돈 안 듦 · 이젤 · 스탠드 · 카드 인쇄 · 도장',
      items: [['원본 종이를 창가에서 안쪽으로', '보존'], ['입구 책상 위 물건 절반 덜어 내기', ''], ['"오늘의 한 점" 이젤 하나', ''], ['이야기 카드 10장부터 (022 이름표 형식)', '022'], ['호두나무 서가에 따뜻한 스탠드 2~3개', ''], ['계산대에 방문 소인 도장', '022'], ['낮에는 블라인드 내리기', '보존']] },
    { k: 'B', name: '구역 다시 나누기', time: '1개월', effort: 2, cost: '150~400만 원', costNote: '표지판 · 서랍 정리 · 책상 · 넘겨 보는 상자 · UV 필름',
      route: ['엽서·선물', '지도의 방', '고서 서재', '아트북·현대 판화', '계산대·커피'],
      items: [['구역 표지판 다섯 개 (①→⑤)', ''], ['꺼내 보는 서랍 — 평면 서랍장 활용', ''], ['앉는 책상 + 장갑 · 받침 · 돋보기', ''], ['액자 더미 → 넘겨 보는 상자', ''], ['포토 스팟 세 곳 표시', ''], ['창에 자외선 차단 필름 · 블라인드', '보존'], ['셀프 커피를 계산대 옆으로', ''], ['입체경으로 입체사진 보기', '']] },
    { k: 'C', name: '큰 변화', time: '3개월 +', effort: 3, cost: '800~2,500만 원', costNote: '조명 공사 · 전시 벽 레일 · 가구 제작 · 계단 안내',
      items: [['기록 보관실 느낌의 조명 설계 (따뜻한 빛, 서가 안 조명)', ''], ['매달 바뀌는 작은 전시 벽', '004 · 010'], ['"2층 우편함" 코너 — 써서 넣으면 1층에서 발송', ''], ['작은 수업 자리', '007'], ['우체국 계단 안내 (건물 확인)', ''], ['옛 지도 답사의 출발점', '012']] }
  ];
  $('#levelGrid').innerHTML = LEVELS.map(function (L) {
    var dots = [1, 2, 3].map(function (n) { return '<i class="' + (n <= L.effort ? 'on' : '') + '"></i>'; }).join('');
    var route = L.route ? '<ol class="route">' + L.route.map(function (r, i) { return '<li><span class="mono">' + '①②③④⑤'[i] + '</span>' + esc(r) + '</li>'; }).join('') + '</ol>' : '';
    return '<article class="level level--' + L.k + '">' +
      '<header class="level-h"><span class="level-k">' + L.k + '</span><div><h3>' + esc(L.name) + '</h3>' +
      '<dl class="level-meta"><div><dt class="mono">기간</dt><dd>' + esc(L.time) + '</dd></div>' +
      '<div><dt class="mono">수고</dt><dd class="dots" aria-label="수고 ' + L.effort + ' / 3">' + dots + '</dd></div>' +
      '<div><dt class="mono">비용대</dt><dd>' + esc(L.cost) + ' <em class="ex mono">예시</em></dd></div></dl></div></header>' +
      '<p class="level-note">' + esc(L.costNote) + '</p>' + route +
      '<ul class="level-items">' + L.items.map(function (it) {
        return '<li>' + esc(it[0]) + (it[1] ? ' <span class="chip mono' + (it[1] === '보존' ? ' chip--care' : '') + '">' + esc(it[1]) + '</span>' : '') + '</li>';
      }).join('') + '</ul></article>';
  }).join('');

  /* ───────── 3. 배치도 (SVG, 추정) ───────── */
  var planSvg = $('#planSvg');
  function zr(z, cls) {
    var lx = z.lx != null ? z.lx : z.x + 8, ly = z.ly != null ? z.ly : z.y + 20;
    return '<g class="pz ' + cls + '"><rect x="' + z.x + '" y="' + z.y + '" width="' + z.w + '" height="' + z.h + '" rx="3"/>' +
      '<text x="' + lx + '" y="' + ly + '" class="pz-t">' + esc(z.t) + '</text>' +
      (z.s ? '<text x="' + lx + '" y="' + (ly + 15) + '" class="pz-s">' + esc(z.s) + '</text>' : '') + '</g>';
  }
  function cam(x, y) { return '<g class="p-cam" transform="translate(' + x + ' ' + y + ')"><rect x="-11" y="-7" width="22" height="15" rx="3"/><circle r="4.5"/><rect x="-5" y="-11" width="8" height="4" rx="1"/></g>'; }
  var shell =
    '<defs><pattern id="pHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#5B6B4E" stroke-width="1.4" opacity=".5"/></pattern>' +
    '<pattern id="pGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#5B6B4E" stroke-width=".4" opacity=".25"/></pattern>' +
    '<marker id="pArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5B6B4E"/></marker>' +
    '<marker id="pArrowW" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8C7B66"/></marker>' +
    '<radialGradient id="pWarm"><stop offset="0" stop-color="#F2B65A" stop-opacity=".55"/><stop offset="1" stop-color="#F2B65A" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="1000" height="600" fill="url(#pGrid)"/>' +
    '<text x="555" y="34" class="p-street" text-anchor="middle">증가로 쪽 · 거리</text>' +
    '<g class="p-stair"><rect x="8" y="140" width="66" height="160"/>' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<line x1="8" x2="74" y1="' + (152 + i * 20) + '" y2="' + (152 + i * 20) + '"/>'; }).join('') +
    '<text x="41" y="322" text-anchor="middle">우체국 계단</text><text x="41" y="337" text-anchor="middle">(1층 연희우체국)</text></g>' +
    // 벽
    '<path class="p-wall" d="M80 170 V70 H180 M930 70 H940 V420 H640 M540 420 H360 V560 H820 V420 H640 M540 420 H80 V250"/>' +
    '<path class="p-wall" d="M820 420 H940"/>' +
    // 창
    '<g class="p-win"><rect x="180" y="64" width="750" height="12"/><line x1="180" y1="70" x2="930" y2="70"/></g>' +
    // 문 · 아치
    '<path class="p-door" d="M80 170 A80 80 0 0 1 160 250 M80 170 L80 250"/>' +
    '<path class="p-arch" d="M540 420 Q590 396 640 420"/><text x="590" y="440" class="p-small" text-anchor="middle">아치</text>' +
    '<text x="120" y="160" class="p-small">입구</text>';

  var NOW = [
    { x: 100, y: 96, w: 64, h: 52, t: '엽서', s: '회전대 0:01', k: 'pop' },
    { x: 108, y: 262, w: 160, h: 66, t: '입구 책상', s: '계절 장식 0:01', k: 'pop' },
    { x: 96, y: 392, w: 238, h: 22, t: '올림픽 포스터 벽 0:01', k: 'pop', ly: 407 },
    { x: 184, y: 80, w: 220, h: 40, t: '창가 선반 0:30–0:42', s: '인형 · 타자기 · 옛 책', k: 'mix' },
    { x: 420, y: 90, w: 190, h: 100, t: '유리 진열대', s: '가운데 책상 1:27', k: 'old' },
    { x: 330, y: 228, w: 190, h: 100, t: '엽서 매대', s: '셀프 커피 1:39', k: 'pop' },
    { x: 530, y: 228, w: 74, h: 100, t: '평면', s: '서랍장', k: 'old' },
    { x: 640, y: 80, w: 160, h: 60, t: '지도 · 입체사진', s: '창 앞 2:12–2:20', k: 'old' },
    { x: 880, y: 90, w: 52, h: 250, t: '호두', s: '서가', k: 'old', lx: 886, ly: 200 },
    { x: 640, y: 214, w: 170, h: 70, t: '아트북 선반', s: 'KAWS · One Red Dot 4:28', k: 'mix' },
    { x: 620, y: 340, w: 250, h: 72, t: '흰 선반 · 액자 더미', s: 'LOVE · 팝 소품 4:12', k: 'pop' },
    { x: 380, y: 440, w: 420, h: 104, t: '계산대 · 참고 서가 · 흰 천 테이블', s: '벽시계 · 에어컨 4:57', k: 'mix' }
  ];
  var nowExtra =
    '<path class="p-sight" d="M86 210 L340 100 L340 420 Z"/><text x="190" y="236" class="p-note">첫 시선: 현대 포스터 · 계절 장식</text>' +
    '<g class="p-sun">' + [[184, 80, 220, 40], [420, 90, 190, 50], [640, 80, 160, 60]].map(function (r) { return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '"/>'; }).join('') +
    '<text x="560" y="58" text-anchor="middle">☀ 원본 종이가 햇빛 아래 (0:42 · 1:27 · 2:12)</text></g>';
  var nowPath = '<g class="p-path p-path--now"><path d="M84 210 C150 200 220 160 300 140 S480 230 430 280 S560 190 700 170 S880 190 760 260 S800 380 700 380 S600 360 590 420 S470 520 520 480 S620 420 460 380 S260 380 220 300 S120 240 84 226" marker-end="url(#pArrowW)"/>' +
    '<text x="432" y="214" class="p-q">?</text><text x="742" y="234" class="p-q">?</text><text x="560" y="372" class="p-q">?</text></g>';

  var NEXT = [
    { x: 96, y: 92, w: 214, h: 290, t: '① 엽서 · 선물', s: '회전대 · 오늘의 한 점', k: 'pop' },
    { x: 322, y: 152, w: 290, h: 260, t: '② 지도의 방', s: '꺼내 보는 서랍 · 앉는 책상', k: 'old' },
    { x: 640, y: 150, w: 296, h: 178, t: '③ 고서 서재', s: '호두나무 서가 · 읽는 의자', k: 'old' },
    { x: 620, y: 340, w: 250, h: 72, t: '④ 아트북 · 현대 판화', s: '넘겨 보는 상자 · 팝 선반', k: 'pop' },
    { x: 380, y: 440, w: 420, h: 104, t: '⑤ 계산대 · 커피', s: '방문 소인 도장 · 수업 자리(C)', k: 'mix' }
  ];
  var nextExtra =
    '<g class="p-uv"><rect x="180" y="78" width="750" height="16"/><text x="190" y="110">창가 띠: 복제본 · 포토 스팟 · 2층 우편함 — 원본 없음 · UV 필름 · 블라인드</text></g>' +
    '<g class="p-obj"><rect x="140" y="196" width="34" height="26" rx="2"/><path d="M146 222 L140 246 M168 222 L174 246 M157 222 V248"/><text x="182" y="214">오늘의 한 점</text></g>' +
    '<g class="p-obj"><rect x="540" y="176" width="58" height="112" rx="2"/>' + [0, 1, 2, 3, 4].map(function (i) { return '<line x1="540" x2="598" y1="' + (196 + i * 20) + '" y2="' + (196 + i * 20) + '"/>'; }).join('') + '<text x="538" y="304" text-anchor="end">꺼내 보는 서랍</text></g>' +
    '<g class="p-obj"><rect x="380" y="236" width="110" height="56" rx="4"/><circle cx="364" cy="264" r="10"/><circle cx="506" cy="264" r="10"/><text x="435" y="318" text-anchor="middle">앉는 책상 · 장갑</text></g>' +
    '<circle cx="900" cy="200" r="58" fill="url(#pWarm)"/><circle cx="900" cy="290" r="50" fill="url(#pWarm)"/>' +
    '<g class="p-obj"><circle cx="760" cy="250" r="16"/><text x="782" y="254">읽는 의자</text></g>' +
    '<g class="p-obj"><rect x="500" y="96" width="34" height="24" rx="3"/><text x="540" y="133">2층 우편함 (C)</text></g>' +
    '<g class="p-ex"><rect x="96" y="392" width="238" height="22"/><text x="102" y="407">매달 바뀌는 전시 벽 (C · 004 · 010)</text></g>' +
    '<g class="p-ex"><text x="41" y="130" text-anchor="middle">계단 안내 (C)</text></g>' +
    cam(780, 108) + '<text x="796" y="128" class="p-small">포토 스팟</text>' + cam(860, 196) + cam(740, 376) +
    '<g class="p-obj"><circle cx="720" cy="500" r="16"/><text x="744" y="505">커피</text><rect x="420" y="486" width="60" height="30" rx="3"/><text x="450" y="532" text-anchor="middle">도장</text></g>';
  var nextPath = '<g class="p-path p-path--next"><path d="M84 210 L200 220 L300 230" marker-end="url(#pArrow)"/><path d="M330 230 L520 230 L640 236" marker-end="url(#pArrow)"/>' +
    '<path d="M660 240 L800 250 L790 320" marker-end="url(#pArrow)"/><path d="M780 340 L700 380 L600 380 L592 430" marker-end="url(#pArrow)"/>' +
    '<path d="M590 450 L560 480 L460 470" marker-end="url(#pArrow)"/><path class="out" d="M560 420 L460 396 L300 396 L180 300 L90 236" marker-end="url(#pArrow)"/>' +
    [[250, 222, '①'], [470, 220, '②'], [740, 238, '③'], [690, 372, '④'], [520, 470, '⑤']].map(function (p) { return '<g class="p-step"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="12"/><text x="' + p[0] + '" y="' + (p[1] + 5) + '" text-anchor="middle">' + p[2] + '</text></g>'; }).join('') +
    '<text x="250" y="436" class="p-small">나가는 길</text></g>';

  planSvg.insertAdjacentHTML('beforeend', shell +
    '<g id="planNow" class="p-layer">' + NOW.map(function (z) { return zr(z, 'pz--' + z.k); }).join('') + nowExtra + nowPath + '</g>' +
    '<g id="planNext" class="p-layer">' + NEXT.map(function (z) { return zr(z, 'pz--' + z.k); }).join('') + nextExtra + nextPath + '</g>');

  var LEG = {
    now: [['old', '옛 지도 · 고서 · 입체사진'], ['pop', '현대 포스터 · 팝 소품 · 엽서'], ['mix', '섞여 있음'], ['sun', '원본이 햇빛 아래 (보존)'], ['wander', '지금 걸음 (영상 순서, 갈림길 ?)']],
    next: [['old', '옛 것 — 안쪽 · 따뜻한 빛'], ['pop', '현대 · 선물 — 입구와 끝'], ['mix', '계산대 · 커피 · 수업'], ['uv', '창가 띠 (복제본만 · UV 필름)'], ['route', '①→⑤ 한 바퀴 동선'], ['cam', '포토 스팟']]
  };
  var planMode = 'now';
  function setPlan(m) {
    planMode = m;
    $('#planNow').style.display = m === 'now' ? '' : 'none';
    $('#planNext').style.display = m === 'next' ? '' : 'none';
    $$('.seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.plan === m ? 'true' : 'false'); });
    $('#planLegend').innerHTML = LEG[m].map(function (l) { return '<span class="lg lg--' + l[0] + '"><i></i>' + esc(l[1]) + '</span>'; }).join('');
    $('#planSvgD').textContent = m === 'now'
      ? '지금 배치(영상 추정): 입구 쪽에 엽서 회전대와 계절 장식 책상, 창가를 따라 선반 · 유리 진열대 · 지도와 입체사진, 오른쪽 벽에 호두나무 서가, 아래쪽에 흰 선반, 아치 너머 계산대.'
      : '제안 배치: ① 엽서 · 선물(입구) → ② 지도의 방(서랍 · 앉는 책상) → ③ 고서 서재 → ④ 아트북 · 현대 판화 → ⑤ 계산대 · 커피. 창가는 복제본 · 포토 스팟 · 2층 우편함.';
  }
  $$('.seg-btn').forEach(function (b) { b.addEventListener('click', function () { setPlan(b.dataset.plan); }); });
  $('#pathToggle').addEventListener('change', function (e) { planSvg.classList.toggle('no-path', !e.target.checked); });
  setPlan('now');

  /* ───────── 4. 구역별 전 → 후 ───────── */
  // 스케치 도구 (1600 × 900 좌표). F = 손글씨 크기 배율
  var F = 1.2;
  var K = {
    t: function (x, y, s, o) { o = o || {}; return '<text class="sk-t' + (o.c ? ' ' + o.c : '') + '" x="' + x + '" y="' + y + '" font-size="' + Math.round((o.fs || 50) * F) + '" text-anchor="' + (o.a || 'start') + '">' + esc(s) + '</text>'; },
    r: function (x, y, w, h, c) { return '<rect class="sk ' + (c || '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8"/>'; },
    l: function (x1, y1, x2, y2, c) { return '<line class="sk ' + (c || '') + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>'; },
    ar: function (x1, y1, x2, y2, c) {
      var mx = (x1 + x2) / 2 + (y2 - y1) * 0.15, my = (y1 + y2) / 2 - (x2 - x1) * 0.15;
      return '<path class="sk sk-ar ' + (c || '') + '" d="M' + x1 + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2 + '" marker-end="url(#' + (c === 'care' ? 'skArrowP' : 'skArrow') + ')"/>';
    },
    uv: function (x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#skHatch)" class="sk sk-uv"/>'; },
    blind: function (x, y, w, h) { var s = '<rect class="sk sk-blind" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'; for (var yy = y + 24; yy < y + h; yy += 24) s += '<line class="sk sk-thin" x1="' + x + '" x2="' + (x + w) + '" y1="' + yy + '" y2="' + yy + '"/>'; return s + '<line class="sk" x1="' + (x + w / 2) + '" x2="' + (x + w / 2) + '" y1="' + (y + h) + '" y2="' + (y + h + 50) + '"/>'; },
    glow: function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#skWarm)"/>'; },
    cone: function (x, y, w, h) { return '<path d="M' + (x - 14) + ' ' + y + ' L' + (x + 14) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y + h) + ' L' + (x - w / 2) + ' ' + (y + h) + 'Z" fill="url(#skCone)"/><rect class="sk" x="' + (x - 22) + '" y="' + (y - 20) + '" width="44" height="26" rx="6"/>'; },
    easel: function (x, y, w, h) {
      return '<g class="sk-easel"><line class="sk" x1="' + x + '" y1="' + (y - 40) + '" x2="' + (x - w * 0.42) + '" y2="' + (y + h + 300) + '"/><line class="sk" x1="' + x + '" y1="' + (y - 40) + '" x2="' + (x + w * 0.42) + '" y2="' + (y + h + 300) + '"/><line class="sk" x1="' + x + '" y1="' + (y - 40) + '" x2="' + x + '" y2="' + (y + h + 280) + '"/>' +
        '<rect class="sk sk-fill" x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4"/><rect class="sk sk-thin" x="' + (x - w / 2 + 22) + '" y="' + (y + 22) + '" width="' + (w - 44) + '" height="' + (h - 44) + '"/>' +
        '<path class="sk sk-thin" d="M' + (x - w / 2 + 50) + ' ' + (y + h * 0.6) + ' q40 -50 80 -20 t70 -30 t60 40 t50 -10"/>' +
        '<line class="sk" x1="' + (x - w / 2 - 20) + '" y1="' + (y + h + 6) + '" x2="' + (x + w / 2 + 20) + '" y2="' + (y + h + 6) + '"/></g>';
    },
    cam: function (x, y) { return '<g class="sk-cam" transform="translate(' + x + ' ' + y + ')"><rect class="sk sk-fill" x="-38" y="-24" width="76" height="50" rx="10"/><circle class="sk" r="15"/><rect class="sk" x="-14" y="-36" width="26" height="12" rx="3"/></g>'; },
    tag: function (x, y, s, fs) { fs = Math.round((fs || 42) * F); var w = Math.round(s.length * fs * 0.6 + 44); return '<g><rect class="sk sk-tag" x="' + x + '" y="' + y + '" width="' + w + '" height="' + (fs + 30) + '" rx="10"/>' + '<text class="sk-t sk-t--tag" x="' + (x + 22) + '" y="' + (y + fs + 6) + '" font-size="' + fs + '">' + esc(s) + '</text></g>'; },
    card: function (x, y, w, rot) { var h = Math.round(w * 0.61); return '<g transform="rotate(' + (rot || 0) + ' ' + x + ' ' + y + ')"><rect class="sk sk-fill" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/><line class="sk sk-thin" x1="' + (x + 14) + '" x2="' + (x + w - 14) + '" y1="' + (y + 22) + '" y2="' + (y + 22) + '"/><line class="sk sk-thin" x1="' + (x + 14) + '" x2="' + (x + w * 0.8) + '" y1="' + (y + h * 0.5) + '" y2="' + (y + h * 0.5) + '"/><line class="sk sk-thin" x1="' + (x + 14) + '" x2="' + (x + w * 0.6) + '" y1="' + (y + h * 0.72) + '" y2="' + (y + h * 0.72) + '"/></g>'; },
    chair: function (x, y) { return '<path class="sk" d="M' + x + ' ' + y + ' v120 M' + x + ' ' + (y + 70) + ' h110 v80 M' + (x + 110) + ' ' + (y + 70) + ' l12 -8 M' + x + ' ' + (y + 70) + ' v80"/>'; },
    glove: function (x, y) { return '<path class="sk sk-fill" d="M' + x + ' ' + (y + 70) + ' v-40 q0 -10 9 -10 v-16 q0 -9 9 -9 q9 0 9 9 v-6 q0 -9 9 -9 q9 0 9 9 v6 q0 -8 9 -8 q9 0 9 8 v26 l12 -12 q8 -6 13 2 l-22 34 q-8 16 -24 16 z"/>'; },
    dash: function (x, y, w, h, c) { return '<rect class="sk sk-dash ' + (c || '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10"/>'; },
    bracket: function (x, y, w, h) { var d = 40; return '<path class="sk" d="M' + x + ' ' + (y + d) + ' V' + y + ' H' + (x + d) + ' M' + (x + w - d) + ' ' + y + ' H' + (x + w) + ' V' + (y + d) + ' M' + (x + w) + ' ' + (y + h - d) + ' V' + (y + h) + ' H' + (x + w - d) + ' M' + (x + d) + ' ' + (y + h) + ' H' + x + ' V' + (y + h - d) + '"/>'; }
  };
  var SK_DEFS = '<defs><filter id="skRough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>' +
    '<pattern id="skHatch" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="22" stroke="#FF3E8A" stroke-width="2" opacity=".35"/></pattern>' +
    '<radialGradient id="skWarm"><stop offset="0" stop-color="#F6B656" stop-opacity=".6"/><stop offset=".6" stop-color="#F6B656" stop-opacity=".18"/><stop offset="1" stop-color="#F6B656" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="skCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6B656" stop-opacity=".55"/><stop offset="1" stop-color="#F6B656" stop-opacity="0"/></linearGradient>' +
    '<marker id="skArrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3B2A1E"/></marker>' +
    '<marker id="skArrowP" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E0236F"/></marker></defs>';

  var ZONES = [
    { id: 'entrance', name: '입구', t: '0:01', img: 'img/t001-entrance.jpg', alt: '입구. 왼쪽에 옛 포스터 엽서 회전대, 가운데 1972 뮌헨 올림픽 포스터 벽, 앞쪽에 메리 크리스마스 장식과 시계 · 인형이 놓인 책상, 오른쪽에 아치 문',
      cap: '입구 — 엽서 회전대 · 포스터 벽 · 계절 장식 책상 · 아치 문', after: '이젤 하나, 덜어 낸 책상, 구역 표지',
      hs: [
        [15, 38, 'good', '엽서 회전대', '옛 포스터 엽서(물랭루주 · 샴페인 · 파리 박람회)가 문 바로 옆에. 가장 잘 팔리는 물건이 제자리에 있어요. 그대로 두고 "① 엽서 · 선물" 표지만 더합니다.'],
        [62, 84, 'opp', '가장 바쁜 첫 책상', '계절 장식 · 녹는 시계 · 인형 · 카드가 한 책상에 모여 있어요. 절반을 덜어 내고 가운데를 비워 "오늘의 한 점" 이젤을 세웁니다. 계절 장식은 한 곳에만.'],
        [49, 28, 'opp', '첫 시선의 벽', '1972 뮌헨 올림픽 포스터가 들어오자마자 보여요. 멋진 벽이지만 "고지도 · 고서의 방"이라는 건 아직 안 보여요. 아래에 한 줄 안내 — "옛 지도 · 고서 · 판화".'],
        [93, 34, 'good', '아치 문', '안쪽으로 이끄는 아름다운 문. 아치 옆에 "② 지도의 방 →" 표지 하나면 손님이 자연스럽게 들어가요.'],
        [36, 44, 'opp', '들어오는 유리문', '문을 열자마자 보이는 자리에 "한 바퀴 ①→⑤" 작은 안내도.']
      ],
      sketch: function () {
        return K.glow(900, 450, 280) + K.easel(900, 340, 300, 200) + K.t(900, 325, '오늘의 한 점', { a: 'middle', fs: 54 }) +
          K.dash(380, 712, 1000, 180) + K.t(420, 700, '책상 위는 절반만 · 장식은 한 곳에', { fs: 44 }) +
          K.tag(1290, 150, '② 지도의 방 →') + K.r(520, 350, 180, 120, 'sk-fill') + K.t(610, 425, '①→⑤', { a: 'middle', fs: 48 }) + K.t(520, 335, '한 바퀴 안내도', { fs: 40 }) +
          K.tag(30, 40, '① 엽서 · 선물') + K.r(700, 150, 500, 70, 'sk-fill') + K.t(950, 200, '옛 지도 · 고서 · 판화', { a: 'middle', fs: 44 });
      } },
    { id: 'window', name: '창가 선반', t: '0:42', img: 'img/t042-window.jpg', alt: '창가 선반. 옛 타자기, 수염 난 인물 흉상, 작은 책 압착기 두 대 아래 놓인 옛 책, 와인병, 액자. 창밖으로 거리 건물이 보인다',
      cap: '창가 선반 — 타자기 · 흉상 · 책 압착기 · 옛 책', after: '블라인드 · UV 필름, 옛 책은 안쪽으로, 체험 카드',
      hs: [
        [8, 52, 'good', '옛 타자기', '손님이 가장 오래 서 있을 물건. 한 대는 "눌러 보세요" 카드를 붙여 체험용으로 두면 좋아요.'],
        [24, 40, 'good', '흉상 · 작은 책 압착기', '책을 만들던 이야기를 들려줄 수 있는 소품들. 이야기 카드 한 장이면 대화가 시작돼요.'],
        [44, 74, 'care', '햇빛 아래 옛 책', '가죽 장정 옛 책이 창 바로 앞에 있어요. 빛은 가죽과 종이를 바래게 합니다. 안쪽 고서 서재로 옮기고, 여기에는 복제본이나 빛에 강한 물건을.'],
        [62, 20, 'care', '큰 창', '거리 풍경이 좋은 창. 낮에는 블라인드, 창에는 자외선 차단 필름 (종류 · 시공은 전문가 확인).'],
        [86, 62, 'opp', '이름 없는 물건', '무엇인지 · 언제 · 어디서 왔는지 3줄 카드가 있으면, 손님의 질문이 대화가 됩니다.']
      ],
      sketch: function () {
        return K.uv(570, 0, 1030, 520) + K.blind(570, 0, 1030, 230) + K.tag(1060, 260, '낮엔 블라인드 · UV 필름', 40) +
          K.ar(720, 700, 470, 810, 'care') + K.t(30, 845, '옛 책 → ③ 고서 서재 (안쪽)', { fs: 44, c: 'care' }) +
          K.tag(30, 300, '눌러 보세요 (체험용)', 38) + K.l(200, 372, 160, 470) +
          K.card(1240, 740, 170, -4) + K.t(1230, 720, '이야기 카드', { fs: 42 }) +
          K.dash(330, 560, 560, 260) + K.t(340, 548, '여기엔 복제본 · 빛에 강한 물건', { fs: 40 });
      } },
    { id: 'glass', name: '창가 진열대', t: '1:27', img: 'img/t087-glass.jpg', alt: '창가 유리 진열대. 아크릴 상자 안에 옛 지폐와 금색 받침 이름표, 손글씨 KOREA & JAPAN 판, 창에 걸린 노란 몽트뢰 1983 재즈 페스티벌 포스터와 창틀에 묶인 분홍 리본',
      cap: '창가 진열대 — 옛 지폐 · 몽트뢰 1983 포스터 · 분홍 리본', after: '원본은 안쪽으로, 창가는 "2층 우편함" 쓰는 책상',
      hs: [
        [45, 10, 'care', '창에 건 몽트뢰 1983 포스터', '거리에서 보이는 훌륭한 간판이에요. 다만 진품이라면 햇빛에 빨리 바랩니다. 창에는 복제본, 진품은 안쪽 벽 액자로 (진품 여부 확인).'],
        [20, 82, 'care', '아크릴 상자 속 옛 지폐', '덮개가 먼지는 막지만, 아크릴만으로 자외선이 충분히 막히는지는 확인이 필요해요. 창에서 떨어진 "② 지도의 방"으로.'],
        [25, 42, 'good', '손글씨 KOREA & JAPAN', '구역을 나누는 좋은 시작. 같은 글꼴 · 같은 크기의 구역 표지로 맞추면 더 또렷해요.'],
        [34, 73, 'good', '금색 받침 이름표', '이름표가 이미 있어요. 여기에 "이야기 한 줄"만 더하면 됩니다.'],
        [62, 48, 'good', '분홍 리본', '매장의 색. 022 포장의 분홍 끈과 같은 색을 매장 곳곳에 "한 점씩만".']
      ],
      sketch: function () {
        return K.uv(470, 0, 1130, 460) + K.blind(470, 0, 1130, 200) + K.dash(480, 0, 500, 290, 'care') + K.t(500, 340, '창에는 복제 포스터', { fs: 44, c: 'care' }) +
          K.r(560, 488, 1040, 34, 'sk-fill') + K.card(700, 420, 110, -6) + K.card(850, 424, 110, 5) + K.l(1000, 470, 1090, 440) +
          K.r(1330, 530, 180, 240, 'sk-fill') + K.r(1370, 570, 100, 14) + K.t(1420, 660, '2층', { a: 'middle', fs: 44 }) + K.t(1420, 712, '우편함', { a: 'middle', fs: 44 }) +
          K.t(600, 600, '창가 책상: 거리를 보며 엽서 쓰기', { fs: 44 }) +
          K.ar(300, 700, 70, 860, 'care') + K.t(110, 650, '원본 지폐 → ② 지도의 방', { fs: 42, c: 'care' });
      } },
    { id: 'coffee', name: '엽서 매대 · 커피', t: '1:39', img: 'img/t099-coffee.jpg', alt: '매장 가운데. 앞쪽에 Joe Coffee 셀프 커피 기계와 머그잔들, 엽서 · 카드 진열대, 오른쪽에 나무 평면 서랍장, 왼쪽 아치 너머 서가, 천장에 형광등 패널과 비행기 모형',
      cap: '가운데 — 셀프 커피 · 엽서 매대 · 평면 서랍장 · 아치', after: '꺼내 보는 서랍, 따뜻한 빛, 커피는 끝으로',
      hs: [
        [34, 66, 'good', '셀프 커피 2,000원', '머물게 하는 좋은 장치예요. 지금은 매장 한가운데 길목이라, 마지막 "⑤ 계산대 · 커피"로 옮기면 "다 보고 한 잔"이 됩니다.'],
        [66, 60, 'good', '엽서 · 카드 매대', '가장 많이 팔리는 엽서. "지도 엽서 / 옛 포스터 엽서 / 카드" 주제 이름표로 나누면 고르기 쉬워요.'],
        [93, 76, 'opp', '평면 서랍장', '지도 서랍이 이미 있어요. 위 매대를 비우고 서랍을 "꺼내 보는 서랍"으로 — 손님이 직원과 함께 열어 보는 체험.'],
        [20, 30, 'good', '아치 너머 서가', '안쪽 방으로 이어지는 길. 아치에 구역 이름을 달아요.'],
        [78, 14, 'opp', '형광등 패널', '밝지만 차갑고 평평한 빛. 서가와 "오늘의 한 점"에만 따뜻한 빛(보통 2700~3000K 전구색)을 더하면 분위기가 달라져요.'],
        [52, 31, 'good', '레일 조명', '레일이 이미 있어요. 등만 따뜻한 색 · 좁은 각도로 바꿔 한 점씩 비추기.']
      ],
      sketch: function () {
        return K.cone(820, 270, 260, 330) + K.cone(1080, 300, 240, 300) + K.t(1060, 160, '서가 · 한 점에만 따뜻한 빛', { fs: 44 }) +
          K.r(1290, 690, 310, 96, 'sk-fill') + K.l(1300, 740, 1590, 740) + K.r(1400, 720, 80, 14) + K.glove(1180, 600) + K.t(1040, 580, '꺼내 보는 서랍 · 장갑', { fs: 44 }) +
          K.dash(1210, 600, 390, 70) +
          K.ar(520, 700, 250, 870) + K.t(40, 820, '커피 → ⑤ 계산대 옆', { fs: 44 }) +
          K.tag(120, 150, '③ 고서 서재 →', 40) + K.tag(860, 390, '지도 엽서 | 옛 포스터 엽서 | 카드', 34);
      } },
    { id: 'maps', name: '지도 · 입체사진', t: '2:20', img: 'img/t140-maps.jpg', alt: '창 바로 앞에 세운 옛 한국 입체사진 판과 액자에 넣은 원본 지도 세 점, 파란 지구본. 창 위쪽에 분홍 글자 Art Prints 가 거꾸로 보인다',
      cap: '창 앞 — 입체사진 판 · 원본 지도 3점 · 지구본 · Art Prints 글자', after: '원본은 안쪽 벽 · 서랍으로, 창에는 큰 복제 지도와 포토 스팟',
      hs: [
        [55, 6, 'good', '창의 "Art Prints" 글자', '거리에서 보이는 간판. 옆에 "Old Maps · 고지도" 글자가 같은 크기로 있으면 정체성이 더 분명해요.'],
        [12, 55, 'care', '입체사진 판', '이 매장만의 보물. 창 바로 앞이라 빛을 받아요. 안쪽 벽으로 옮기고, 1:52 장면의 입체경으로 "입체로 보기" 체험을 더해요.'],
        [47, 70, 'care', '원본 지도 3점', '가장 먼저 옮길 물건. 창을 등지고 햇빛을 정면으로 받고 있어요.'],
        [80, 80, 'good', '지구본', '사진 찍기 좋은 소품. 창가 포토 스팟으로.'],
        [62, 42, 'opp', '거리를 향한 창', '밖에서 올려다보는 사람에게 보이는 자리. 원본 대신 크게 뽑은 복제 지도를 창 쪽으로.']
      ],
      sketch: function () {
        return K.uv(400, 0, 980, 330) + K.blind(400, 0, 980, 140) + K.t(1000, 250, '+ OLD MAPS · 고지도 글자', { fs: 42, a: 'middle' }) +
          K.r(560, 360, 600, 290, 'sk-fill') + K.r(590, 390, 540, 230, 'sk-thin') + '<path class="sk sk-thin" d="M640 560 q40 -70 120 -50 t110 -50 t120 30 t90 -20 t60 30"/>' +
          K.t(860, 700, '크게 뽑은 복제 지도 (밖에서 보이게)', { fs: 42, a: 'middle' }) +
          K.ar(200, 500, 40, 840, 'care') + K.t(30, 470, '원본 지도 · 입체사진 → 안쪽 벽', { fs: 42, c: 'care' }) +
          K.bracket(1100, 620, 320, 270) + K.cam(1480, 580) + K.t(1560, 680, '포토 스팟', { fs: 42, a: 'end' });
      } },
    { id: 'books', name: '고서 서재', t: '3:42', img: 'img/t222-books.jpg', alt: '짙은 호두나무 격자 유리문 서가 안에 가죽 장정 전집과 옛 책들. 오른쪽 벽에 1735년 프랑스 제작 조선왕국전도 이야기를 적은 안내문과 옛 인쇄물 액자',
      cap: '고서 서재 — 호두나무 유리 서가 · 1735년 지도 안내문', after: '서가 안 따뜻한 빛, 읽는 의자, 구역 표지',
      hs: [
        [30, 42, 'good', '호두나무 격자 유리 서가', '매장에서 가장 아름다운 가구. 이 서가가 매장의 얼굴이에요.'],
        [84, 60, 'good', '이미 있는 이야기 카드', '1735년 지도 이야기를 적은 안내문. 가장 좋은 사례예요 — 이 형식을 모든 구역으로.'],
        [38, 8, 'opp', '유리에 비친 형광등', '서가 유리에 천장 불빛이 비쳐 책등이 잘 안 보여요. 서가 안 선반에 따뜻한 조명을 달면 반사가 줄고 책이 빛나요.'],
        [94, 26, 'good', '옛 인쇄물 액자', '"EXPOSITION"과 "Corée" 글자가 보이는 액자. 이야기 카드를 붙일 좋은 후보.'],
        [42, 90, 'opp', '아래 서랍', '닫힌 서랍. "열어 보세요" 카드 한 장이면 작은 발견이 돼요.']
      ],
      sketch: function () {
        return K.glow(500, 330, 300) + K.glow(1040, 300, 240) + '<line class="sk sk-led" x1="290" y1="348" x2="760" y2="348"/><line class="sk sk-led" x1="870" y1="304" x2="1200" y2="304"/>' +
          K.t(300, 395, '선반 아래 따뜻한 조명', { fs: 40 }) +
          K.r(430, 800, 720, 76, 'sk-fill') + K.t(790, 852, '③ 고서 서재 · 보고 싶은 책은 말씀해 주세요', { a: 'middle', fs: 36 }) +
          K.chair(40, 640) + '<path class="sk" d="M210 560 v300 M180 560 h60 l-12 -40 h-36z"/>' + K.t(30, 610, '읽는 의자', { fs: 40 }) +
          K.bracket(1230, 410, 240, 290) + K.t(1240, 395, '이 형식을 모든 구역에', { fs: 40 }) + K.cam(1230, 760) + K.t(1280, 840, '포토 스팟', { fs: 40 });
      } },
    { id: 'shelves', name: '흰 선반 · 판화', t: '4:12', img: 'img/t252-shelves.jpg', alt: '왼쪽에 액자 판화가 여러 겹으로 세워진 선반, 오른쪽 흰 선반에 LOVE 조각, 빨간 풍선 강아지, 물방울 호박, 팝아트 접시와 머그',
      cap: '흰 선반 — 겹쳐 세운 액자 · LOVE 조각 · 팝 소품', after: '넘겨 보는 상자, 구역 표지, 포토 스팟',
      hs: [
        [15, 55, 'opp', '겹쳐 세운 액자 더미', '좋은 판화가 많은데 넘겨 볼 수가 없어요. 비스듬한 "넘겨 보는 상자"에 세우고 칸마다 작가 · 주제 이름표.'],
        [76, 62, 'good', 'LOVE 조각 · 팝 소품', '젊은 손님이 사진 찍는 선반. "④ 아트북 · 현대 판화" 구역으로 모으면 사진 거리가 됩니다.'],
        [58, 63, 'opp', '물방울 호박 · 접시', '원작인지, 작가 상품인지를 이야기 카드로 구분해 주면 손님이 안심하고 골라요.'],
        [34, 12, 'good', '레일등 하나', '이 구석을 밝히는 등이 이미 있어요. 같은 등을 넘겨 보는 상자 위에도.']
      ],
      sketch: function () {
        var s = K.cone(550, 110, 420, 400);
        s += '<path class="sk sk-fill" d="M30 640 L590 640 L630 890 L10 890 Z"/>';
        ['A–F', 'G–M', 'N–S', 'T–Z'].forEach(function (lb, i) { var x = 80 + i * 130; s += K.l(x, 640, x - 20, 600) + K.l(x + 70, 640, x + 50, 600) + '<rect class="sk sk-tag" x="' + (x - 6) + '" y="560" width="86" height="44" rx="6"/><text class="sk-t sk-t--tag" x="' + (x + 37) + '" y="594" font-size="30" text-anchor="middle">' + lb + '</text>'; });
        return s + K.t(40, 540, '넘겨 보는 상자 · 칸마다 이름표', { fs: 42 }) +
          K.r(760, 20, 640, 70, 'sk-fill') + K.t(1080, 70, '④ 아트북 · 현대 판화', { a: 'middle', fs: 44 }) +
          K.cam(1250, 440) + K.t(1300, 450, '포토 스팟', { fs: 40 }) + K.tag(800, 790, '원작 / 상품 구분 카드', 36);
      } },
    { id: 'counter', name: '계산대 쪽', t: '4:57', img: 'img/t297-counter.jpg', alt: '안쪽 방. 왼쪽에 큰 벽시계와 서 있는 에어컨, 가운데 짙은 서가 두 개와 유리문 장, 흰 천을 덮은 테이블 위 다과, 앞쪽에 노트북, 오른쪽에 축음기와 지구본',
      cap: '안쪽 — 벽시계 · 에어컨 · 참고 서가 · 흰 천 테이블', after: '만져 보는 책상, 방문 소인 도장, 커피',
      hs: [
        [9, 22, 'good', '큰 벽시계', '눈에 잘 띄는 상징. 옆에 "오늘 우편함 수거 시각" 작은 판 (1층 우체국 시간 확인).'],
        [58, 62, 'opp', '흰 천 테이블', '지금은 다과 자리. "만져 보는 책상"이 되기 딱 좋은 크기예요 — 장갑 · 받침 · 돋보기를 놓고 의자 두 개.'],
        [10, 52, 'care', '에어컨', '바람이 종이 자료에 바로 닿지 않게 방향을 맞춰요 (일반 지침).'],
        [40, 84, 'opp', '계산대 자리', '022 방문 소인 도장 자리. 산 엽서에 날짜를 찍어 가요.'],
        [50, 30, 'good', '참고 도서 서가', '"공부하는 서가" 이름표 — 작은 수업 자리(007)와 짝.'],
        [82, 72, 'good', '축음기 · 지구본', '분위기를 만드는 소품. 수업 자리 배경으로 좋아요.']
      ],
      sketch: function () {
        return K.glove(760, 560) + '<circle class="sk sk-fill" cx="920" cy="600" r="34"/><line class="sk" x1="944" y1="624" x2="990" y2="668"/>' +
          '<path class="sk sk-fill" d="M1020 640 l70 0 l0 -40 z M1100 640 l70 0 l-70 -40 z"/>' + K.t(690, 520, '만져 보는 책상 · 장갑 · 받침 · 돋보기', { fs: 42 }) +
          K.chair(560, 650) + '<path class="sk" d="M1330 650 v120 M1330 720 h-110 v80 M1220 720 l-12 -8 M1330 720 v80"/>' +
          '<g><circle class="sk sk-fill" cx="440" cy="840" r="34"/><rect class="sk sk-fill" x="425" y="760" width="30" height="50" rx="8"/></g>' + K.t(250, 760, '방문 소인 도장 (022)', { fs: 40 }) +
          K.tag(250, 120, '우편함 수거 시각 (확인)', 36) + K.t(250, 430, '바람은 종이 반대쪽으로', { fs: 38, c: 'care' }) +
          K.dash(1380, 440, 190, 200) + K.t(1475, 425, '커피 (옮겨 옴)', { fs: 38, a: 'middle' });
      } }
  ];
  var KIND = { good: '강점', opp: '기회', care: '보존' };
  var zi = 0, hi = 0;
  var tabs = $('#zoneTabs');
  tabs.innerHTML = ZONES.map(function (z, i) {
    return '<button type="button" role="tab" class="ztab" id="ztab-' + z.id + '" aria-controls="zonePanel" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '"><span class="mono">' + z.t + '</span>' + esc(z.name) + '</button>';
  }).join('');
  function renderNote() {
    var z = ZONES[zi], h = z.hs[hi];
    $('#noteCard').innerHTML = '<p class="nc-top"><span class="nc-n">' + (hi + 1) + '</span><span class="chip mono chip--' + h[2] + '">' + KIND[h[2]] + '</span><span class="mono nc-t">' + z.t + ' · ' + esc(z.name) + '</span></p>' +
      '<h3>' + esc(h[3]) + '</h3><p>' + esc(h[4]) + '</p>';
    $$('.hs', $('#hsLayer')).forEach(function (b, i) { b.classList.toggle('on', i === hi); b.setAttribute('aria-pressed', i === hi ? 'true' : 'false'); });
    $$('#noteList button').forEach(function (b, i) { b.classList.toggle('on', i === hi); b.setAttribute('aria-pressed', i === hi ? 'true' : 'false'); });
  }
  function renderZone(i, focus) {
    zi = i; hi = 0;
    var z = ZONES[i];
    $$('.ztab', tabs).forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; });
    $('#zonePanel').setAttribute('aria-labelledby', 'ztab-' + z.id);
    $('#shotImg').src = z.img; $('#shotImg').alt = '지금 (영상 ' + z.t + '): ' + z.alt;
    $('#traceImg').src = z.img;
    $('#shotCap').textContent = '영상 ' + z.t + ' · ' + z.cap;
    $('#traceCap').textContent = z.after;
    $('#sketchT').textContent = '콘셉트 스케치 (사진 아님): ' + z.after;
    $('#sketch').innerHTML = '<title id="sketchT">콘셉트 스케치 (사진 아님): ' + esc(z.after) + '</title>' + SK_DEFS + '<g filter="url(#skRough)">' + z.sketch() + '</g>';
    $('#hsLayer').innerHTML = z.hs.map(function (h, j) {
      return '<button type="button" class="hs hs--' + h[2] + '" style="left:' + h[0] + '%;top:' + h[1] + '%" aria-label="' + (j + 1) + '번 ' + KIND[h[2]] + ': ' + esc(h[3]) + '">' + (j + 1) + '</button>';
    }).join('');
    $('#noteList').innerHTML = z.hs.map(function (h, j) {
      return '<li><button type="button" data-i="' + j + '"><span class="nl-n hs--' + h[2] + '">' + (j + 1) + '</span>' + esc(h[3]) + '<span class="mono nl-k">' + KIND[h[2]] + '</span></button></li>';
    }).join('');
    $$('.hs', $('#hsLayer')).forEach(function (b, j) { b.addEventListener('click', function () { hi = j; renderNote(); }); });
    $$('#noteList button').forEach(function (b) { b.addEventListener('click', function () { hi = +b.dataset.i; renderNote(); }); });
    renderNote();
    if (focus) $$('.ztab', tabs)[i].focus();
  }
  $$('.ztab', tabs).forEach(function (b, i) {
    b.addEventListener('click', function () { renderZone(i); });
    b.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % ZONES.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + ZONES.length) % ZONES.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = ZONES.length - 1;
      if (n != null) { e.preventDefault(); renderZone(n, true); }
    });
  });
  renderZone(0);

  /* ───────── 5. 제안 속 도구 (소장품) ───────── */
  var ALL = window.TJ_PHOTO_ITEMS || [];
  var HANGUL = /[가-힣]/;
  var used = {};
  function story(it) {
    var d = String(it.desc || '').replace(/\s+/g, ' ').trim();
    var m = d.match(/^(.{20,120}?[.다])(\s|$)/);
    var s = m ? m[1] : d.slice(0, 90);
    return s.length < d.length && !m ? s + '…' : s;
  }
  var CAT = { MAP: '지도', BOOK: '고서', PRINT: '판화', OBJECT: '물건' };
  function label(it, withStory) {
    var t = it.title || '';
    var cls = t.length > 70 ? ' xs' : t.length > 42 ? ' s' : '';
    return '<div class="lc-in">' +
      '<div class="lc-top"><span>TJKIM COLLECTION · 연희동 2층</span><span>No. 9,136 중 1</span></div>' +
      '<div class="lc-meta"><span class="no">' + esc(it.no) + '</span><span class="y">' + esc(it.year || '연도 미상') + '</span></div>' +
      '<p class="lc-title' + cls + '">' + esc(t) + '</p>' +
      (withStory ? '<p class="lc-story">' + esc(story(it)) + '</p>' : '<p class="lc-maker">' + (it.maker ? '만든 이 · ' + esc(it.maker) : '만든 이 · 미상') + '</p>') +
      '<div class="lc-foot"><span class="lc-box on">진품</span><span class="lc-box off">복제</span><span class="lc-cat">' + esc(CAT[it.cat] || it.cat || '') + '</span></div></div>';
  }
  // 사진 실패 → 글자 카드 (제목은 사진 칸 밖에 없을 때만 넣는다)
  TJPhoto.onMissing = function (img) {
    var w = img.closest('[data-fb]');
    if (!w || w.classList.contains('is-fb')) return;
    w.classList.add('is-fb');
    var title = w.dataset.fbTitle;
    w.innerHTML = '<div class="fb"><span class="mono">' + esc(w.dataset.fb) + '</span>' + (title ? '<b>' + esc(title) + '</b>' : '<b>사진 준비 중</b>') + '</div>';
  };
  function photo(it, w, opts) {
    opts = opts || {};
    return '<div class="ph" data-fb="No. ' + esc(it.no) + '"' + (opts.title ? ' data-fb-title="' + esc(it.title) + '"' : '') + '>' +
      TJPhoto.tag(it.img[0], { w: w, alt: opts.alt || '', eager: opts.eager }) + '</div>';
  }

  // 오늘의 한 점: 한글 설명이 있는 사진 지도
  var easelPool = ALL.filter(function (it) { return it.cat === 'MAP' && it.img && it.img.length && it.kor && HANGUL.test(it.desc || '') && (it.title || '').length <= 80; }).slice(0, 12);
  easelPool.forEach(function (it) { used[it.no] = 1; });
  var ei = 0;
  function renderEasel() {
    var it = easelPool[ei];
    if (!it) { $('.tool--easel').hidden = true; return; }
    // 제목은 아래 이름표에만 → 사진이 안 뜨면 "사진 준비 중"
    $('#easelFrame').innerHTML = photo(it, 700, { alt: '오늘의 한 점: ' + it.title, eager: true });
    $('#easelLabel').innerHTML = label(it, true);
    $('#easelCount').textContent = (ei + 1) + ' / ' + easelPool.length + ' · 한글 설명이 있는 사진 지도에서';
  }
  $('#easelNext').addEventListener('click', function () { ei = (ei + 1) % easelPool.length; renderEasel(); });
  renderEasel();

  // 이야기 카드 3장 (지도 · 고서 · 판화) — 사진 없음
  var cardItems = ['MAP', 'BOOK', 'PRINT'].map(function (c) {
    var it = ALL.filter(function (x) { return x.cat === c && !used[x.no] && x.kor && HANGUL.test(x.desc || '') && (x.title || '').length <= 70; })[3];
    if (it) used[it.no] = 1;
    return it;
  }).filter(Boolean);
  $('#cardRow').innerHTML = cardItems.map(function (it, i) { return '<div class="lc lc--story" style="--rot:' + [-1.5, 1, -0.5][i] + 'deg">' + label(it, true) + '</div>'; }).join('');

  // 꺼내 보는 서랍: 세기별
  var maps = ALL.filter(function (it) { return it.cat === 'MAP' && it.yearNum > 0 && it.img && it.img.length; });
  var DRAWERS = [
    { k: '1600년 이전', f: function (y) { return y < 1600; } },
    { k: '1600년대', f: function (y) { return y >= 1600 && y < 1700; } },
    { k: '1700년대', f: function (y) { return y >= 1700 && y < 1800; } },
    { k: '1800년대', f: function (y) { return y >= 1800 && y < 1900; } },
    { k: '1900년 이후', f: function (y) { return y >= 1900; } }
  ];
  DRAWERS.forEach(function (d) {
    d.items = maps.filter(function (it) { return d.f(it.yearNum); });
    var pool = d.items.filter(function (it) { return !used[it.no]; });
    var step = Math.max(1, Math.floor(pool.length / 4));
    d.pick = [];
    for (var i = 0; i < pool.length && d.pick.length < 4; i += step) { d.pick.push(pool[i]); used[pool[i].no] = 1; }
  });
  var cab = $('#cabinet');
  cab.innerHTML = '<div class="cab-top mono">지도 서랍 · 세기별 · 사진 있는 지도 ' + maps.length + '점 기준</div>' + DRAWERS.map(function (d, i) {
    return '<div class="drawer" data-i="' + i + '"><button type="button" class="drawer-front" aria-expanded="false" aria-controls="dr-' + i + '">' +
      '<span class="dr-label"><b>' + esc(d.k) + '</b><span class="mono">' + d.items.length + '점</span></span><span class="dr-pull" aria-hidden="true"></span></button>' +
      '<div class="drawer-in" id="dr-' + i + '" hidden><ul class="dr-items"></ul><p class="dr-note mono">장갑을 끼고 앉는 책상으로 · 시안용 사진</p></div></div>';
  }).join('');
  $$('.drawer', cab).forEach(function (el) {
    var btn = $('.drawer-front', el), inn = $('.drawer-in', el), d = DRAWERS[+el.dataset.i];
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      $$('.drawer', cab).forEach(function (o) { $('.drawer-front', o).setAttribute('aria-expanded', 'false'); $('.drawer-in', o).hidden = true; o.classList.remove('open'); });
      if (open) return;
      if (!inn.dataset.done) {
        // 사진 칸 캡션에는 제목을 넣지 않는다 → 사진이 안 뜰 때만 글자 카드에 제목
        $('.dr-items', inn).innerHTML = d.pick.map(function (it) {
          return '<li>' + photo(it, 320, { alt: it.title, title: true }) + '<span class="mono">' + esc(it.year) + ' · ' + esc(it.no) + '</span></li>';
        }).join('');
        inn.dataset.done = '1';
      }
      btn.setAttribute('aria-expanded', 'true'); inn.hidden = false; el.classList.add('open');
    });
  });

  var today = new Date();
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var pd = document.getElementById('postDate'); if (pd) pd.textContent = ymd(today).replace(/-/g, '.');

  /* ───────── 6. 체크리스트 ───────── */
  var CHECK = [
    { k: 'week', h: '이번 주', sub: 'A단계 · 거의 돈 안 듦', items: [
      ['w1', '창가 원본(지도 3점 · 입체사진 판 · 지폐 · 옛 책)을 안쪽으로 옮기기', '보존'],
      ['w2', '낮 시간 블라인드 내리기 — 누가 언제 내릴지 정하기', '보존'],
      ['w3', '입구 책상 위 물건 절반 덜어 내기 (계절 장식은 한 곳에)', ''],
      ['w4', '"오늘의 한 점" 이젤 놓고 첫 한 점 고르기', ''],
      ['w5', '이야기 카드 10장 쓰기 (022 이름표 형식)', '022'],
      ['w6', '호두나무 서가에 따뜻한 스탠드 2~3개', ''],
      ['w7', '계산대에 방문 소인 도장 놓기', '022'],
      ['w8', '지금 숫자 재기 시작 (아래 세기 판, 2주)', '']] },
    { k: 'month', h: '이번 달', sub: 'B단계 · 구역 다시 나누기', items: [
      ['m1', '구역 이름 다섯 개 확정하고 표지판 달기 (①→⑤)', ''],
      ['m2', '평면 서랍장 위를 비우고 "꺼내 보는 서랍" 시작', ''],
      ['m3', '앉는 책상 + 장갑 · 받침 · 돋보기 준비', ''],
      ['m4', '액자 더미 → 넘겨 보는 상자 (칸 이름표)', ''],
      ['m5', '포토 스팟 세 곳 표시 (서가 앞 · 창가 지구본 · LOVE 선반)', ''],
      ['m6', '창 자외선 차단 필름 견적 · 시공', '보존'],
      ['m7', '셀프 커피를 계산대 옆으로', ''],
      ['m8', '입체경으로 입체사진 보기 체험', '']] },
    { k: 'season', h: '이번 계절', sub: 'C단계 · 3개월 +', items: [
      ['s1', '보존 전문가 한 번 모셔 매장 기준 정하기', '보존'],
      ['s2', '조명 업체 상담 (서가 · 전시 벽 따뜻한 빛)', ''],
      ['s3', '전시 벽 첫 전시 열기', '004 · 010'],
      ['s4', '2층 우편함 시험 운영 (우체국 확인 후)', ''],
      ['s5', '우체국 계단 안내 (건물 관리 측 확인)', ''],
      ['s6', '작은 수업 자리에서 첫 수업', '007'],
      ['s7', '같은 길로 다시 걸으며 영상 촬영 → 전 · 후 비교', '021']] }
  ];
  var CK = 'tj024-check';
  var checked = store(CK) || {};
  function renderCheck() {
    var tot = 0, done = 0;
    $('#checkGrid').innerHTML = CHECK.map(function (g) {
      var d = g.items.filter(function (it) { return checked[it[0]]; }).length;
      tot += g.items.length; done += d;
      return '<div class="ck-col"><div class="ck-h"><h3>' + g.h + '</h3><p class="mono">' + esc(g.sub) + '</p>' +
        '<div class="ck-bar" role="progressbar" aria-label="' + g.h + ' 진행" aria-valuemin="0" aria-valuemax="' + g.items.length + '" aria-valuenow="' + d + '"><i style="width:' + (d / g.items.length * 100) + '%"></i></div>' +
        '<p class="ck-n mono">' + d + ' / ' + g.items.length + '</p></div><ul>' +
        g.items.map(function (it) {
          return '<li><label class="ck"><input type="checkbox" data-k="' + it[0] + '"' + (checked[it[0]] ? ' checked' : '') + '><span class="ck-box" aria-hidden="true"></span><span class="ck-t">' + esc(it[1]) +
            (it[2] ? ' <span class="chip mono' + (it[2] === '보존' ? ' chip--care' : '') + '">' + esc(it[2]) + '</span>' : '') + '</span></label></li>';
        }).join('') + '</ul></div>';
    }).join('');
    $('#checkTotal').textContent = done + ' / ' + tot;
    $$('#checkGrid input').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (inp.checked) checked[inp.dataset.k] = Date.now(); else delete checked[inp.dataset.k];
        store(CK, checked);
        var k = inp.dataset.k;
        renderCheck();
        var again = $('#checkGrid input[data-k="' + k + '"]'); if (again) again.focus();
      });
    });
  }
  $('#checkReset').addEventListener('click', function () {
    if (!Object.keys(checked).length) return;
    if (!window.confirm('체크한 항목을 모두 지울까요?')) return;
    checked = {}; store(CK, checked); renderCheck();
  });
  renderCheck();

  /* ───────── 7. 성과 지표 · 세기 판 ───────── */
  var METRICS = [
    { h: '하루 방문객', how: '계산대 세기 판 (아래)', goal: '2주 평균 대비 +20%', when: '3개월' },
    { h: '엽서 판매 수', how: '022 어드민 판매 기록 · 세기 판', goal: '+30%', when: '3개월' },
    { h: '인스타 태그', how: '매주 월요일, 매장 이름 · 위치 태그 세기', goal: '주 10건', when: '3개월' },
    { h: '예약된 투어 · 수업', how: '012 답사 · 007 수업 예약 수', goal: '월 4회', when: 'C단계 뒤' },
    { h: '서랍 요청', how: '"꺼내 보는 서랍" 열어 달라는 손님 수', goal: '주 5회', when: 'B단계 뒤' }
  ];
  $('#metrics').innerHTML = METRICS.map(function (m) {
    return '<div class="metric"><h3>' + esc(m.h) + '</h3><p class="m-how">' + esc(m.how) + '</p><p class="m-goal"><span class="mono">목표 · ' + esc(m.when) + '</span><b>' + esc(m.goal) + '</b><em class="ex mono">예시</em></p></div>';
  }).join('');

  var TALLY = [['visit', '방문객'], ['card', '엽서 판매'], ['drawer', '서랍 요청'], ['photo', '사진 찍는 손님']];
  var TK = 'tj024-tally';
  var tally = store(TK) || {};
  var tkey = ymd(today);
  $('#tallyDate').textContent = '오늘 ' + tkey;
  function renderTally() {
    var t = tally[tkey] || {};
    $('#tallyGrid').innerHTML = TALLY.map(function (x) {
      return '<div class="tc"><p>' + x[1] + '</p><p class="tc-n mono" aria-live="polite" id="tc-' + x[0] + '">' + (t[x[0]] || 0) + '</p>' +
        '<div class="tc-b"><button type="button" class="tc-minus" data-k="' + x[0] + '" aria-label="' + x[1] + ' 하나 빼기">−</button><button type="button" class="tc-plus" data-k="' + x[0] + '" aria-label="' + x[1] + ' 하나 더하기">+1</button></div></div>';
    }).join('');
    var days = [];
    for (var i = 6; i >= 0; i--) { var d = new Date(today); d.setDate(d.getDate() - i); days.push(ymd(d)); }
    var max = Math.max.apply(null, days.map(function (k) { return (tally[k] && tally[k].visit) || 0; }).concat([1]));
    $('#tallyWeek').innerHTML = '<p class="mono tw-h">최근 7일 · 방문객</p><div class="tw-bars">' + days.map(function (k) {
      var v = (tally[k] && tally[k].visit) || 0;
      return '<div class="tw"><i style="height:' + Math.round(v / max * 100) + '%"></i><span class="mono">' + v + '</span><span class="mono tw-d">' + k.slice(5).replace('-', '.') + '</span></div>';
    }).join('') + '</div>';
    $$('#tallyGrid button').forEach(function (b) {
      b.addEventListener('click', function () {
        var t2 = tally[tkey] = tally[tkey] || {};
        var k = b.dataset.k;
        t2[k] = Math.max(0, (t2[k] || 0) + (b.classList.contains('tc-plus') ? 1 : -1));
        store(TK, tally);
        var cls = b.className;
        renderTally();
        var again = $('#tallyGrid .' + cls.split(' ')[0] + '[data-k="' + k + '"]'); if (again) again.focus();
      });
    });
  }
  renderTally();

  /* ───────── 8. 정할 것 · 링크 ───────── */
  var DECIDE = [
    ['어느 단계부터 할까요?', 'A 전부 + 보존은 오늘'],
    ['창에 건 포스터 · 창가 원본을 복제본으로 바꿀까요?', '원본은 안쪽, 창가는 복제본'],
    ['셀프 커피를 계산대 옆으로 옮길까요?', '옮긴다'],
    ['앉는 책상은 어디에?', '지도의 방 가운데, 또는 안쪽 흰 천 테이블'],
    ['2층 우편함 — 요금 · 수거 시간은?', '우체국 확인 후'],
    ['우체국 계단에 안내를 둘 수 있나요?', '건물 관리 측에 확인'],
    ['실측 (벽 길이 · 창 · 콘센트 위치)', 'B단계 전에']
  ];
  $('#decisions').innerHTML = DECIDE.map(function (d, i) {
    return '<li><span class="mono">D' + (i + 1) + '</span><b>' + esc(d[0]) + '</b><span class="dflt">제안 · ' + esc(d[1]) + '</span></li>';
  }).join('');
  var LINKS = [
    ['021', '연희우체국 2층, 오래된 물건의 방', '매장 소개 · 영상. 바꾼 뒤 같은 길로 다시 찍기'],
    ['022', '포장 · 브랜드 굿즈', '이름표 카드 형식 · 방문 소인 도장 · 분홍 끈'],
    ['012', '옛 지도 따라 걷기', '답사의 출발점이 되는 매장'],
    ['007', '수집인문학 교실', '작은 수업 자리 · 공부하는 서가'],
    ['004', '작품 대여 · 전시 공간', '매달 바뀌는 전시 벽'],
    ['010', '월간 경매', '이번 달 경매 물건을 전시 벽에서 미리 보기']
  ];
  $('#links').innerHTML = LINKS.map(function (l) {
    return '<li><a href="../' + l[0] + '/index.html"><span class="mono">' + l[0] + '</span><b>' + esc(l[1]) + '</b><small>' + esc(l[2]) + '</small><span class="go" aria-hidden="true">→</span></a></li>';
  }).join('');
})();
