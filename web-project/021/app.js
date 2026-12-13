/* 기획안 021 · 연희우체국 2층, 오래된 물건의 방 — 샘플 스크립트
   - 영상: 첫 화면 반복(화면 폭 768 이하면 720p), 구역 영상은 보일 때만 재생, 둘러보기는 대화상자
   - 움직임 줄이기 설정이면 자동재생하지 않고 포스터만 보여 준다
   - 예약 폼은 아무 데도 보내지 않고 localStorage 에만 저장 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return Number(n).toLocaleString('ko-KR'); }

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia && matchMedia('(max-width: 768px)').matches;
  document.documentElement.classList.toggle('reduce-motion', !!reduce);

  /* ───────── 데이터 ───────── */
  var CAT = { MAP: '지도', PRINT: '판화 · 인쇄물', BOOK: '책', OBJECT: '물건' };

  // 구역 5곳 (영상 · 포스터는 media/clips, media/posters)
  var ZONES = [
    { key: 'posters', no: '01', name: '포스터 벽', en: 'POSTER WALL',
      text: '문을 열면 가장 먼저 보이는 벽. 현대 미술 포스터가 한 면을 채우고, 엽서 회전대 사이로 안쪽 서가가 보입니다.',
      spot: false,
      items: ['APAC231031222', 'APAC191005135', 'APKC191023141', 'APAC210920576C'] },
    { key: 'glass', no: '02', name: '유리 진열장', en: 'GLASS CASE',
      text: '창가를 따라 놓인 낮은 유리 진열장. 옛 문서와 엽서가 누워 있고, 창에는 Montreux 1983 포스터가 걸려 있어요. 옆 선반에는 피규어와 옛 타자기, 흉상.',
      spot: '창가 포스터',
      items: ['APKC240608103', 'APKC240612115', 'AOKC170813052', 'AOKC250729797B'] },
    { key: 'maps', no: '03', name: '고지도 · 지구본 · 입체 사진', en: 'MAPS & STEREOVIEWS',
      text: '고지도와 지구본 옆에 스테레오 사진이 기다리고 있어요. 매장에서 입체경으로 120여 년 전 서울 거리를 감상해 보세요. 남대문 위에서 내려다보듯 길과 기와지붕이 눈앞에 펼쳐집니다.',
      spot: '진열대 위 고지도',
      items: ['AMKC260505028', 'AOKC240523074', 'APKC260401191', 'AOKC251029053'] },
    { key: 'books', no: '04', name: '고서 서가', en: 'ANTIQUE BOOKCASE',
      text: '짙은 호두나무 유리문 책장. 가죽 장정의 오래된 책들이 천장 가까이까지 꽂혀 있어요. 이 방에서 가장 조용한 자리.',
      spot: '고서 서가 앞',
      items: ['ABKC210620087', 'ABKC230330025', 'ABKC161126383', 'ABKC200319030'] },
    { key: 'artbooks', no: '05', name: '아트북 · 판화 서가', en: 'ART BOOKS & PRINTS',
      text: '하얀 선반에 아트북이 빼곡하고, 옆 선반에는 팝아트 오브제와 판화가 이어져요. 오래된 서재에서 홍대 쪽으로 한 걸음 돌아 나오는 구역입니다.',
      spot: false,
      items: ['APAC190606093', 'APAC170616081', 'APKC220521068', 'APKC180525104'] }
  ];

  var DOS = [
    { ico: '◎', t: '구경하기', d: '한 바퀴 5분, 천천히 30분. 사지 않아도 괜찮아요.' },
    { ico: '◇', t: '손으로 만져 보기', d: '직원이 꺼내 준 물건은 장갑을 끼고 직접. 만지기 규칙', tbd: '정할 것' },
    { ico: '▣', t: '사진 찍기', d: '고서 서가 앞 · 진열대 위 고지도 · 창가 포스터, 포토 스팟 3곳.' },
    { ico: '1988', mono: true, t: '태어난 해 물건 찾기', d: '내가 태어난 해에 만들어진 지도 · 책 · 엽서 찾기.', link: '#birth', lt: '지금 찾아보기' }
  ];

  var SHORTS = [
    { key: 'short-books', label: '고서 서가 → 고지도', sub: '#연희동 #고서' },
    { key: 'short-posters', label: '창가 진열대', sub: '#연희동 #오래된물건' }
  ];

  // 갤러리: 사람이 크게 나오거나(05) 흔들리거나(09, 12) 겹치는(11) 장면은 뺐다.
  var STILLS = [
    { f: 'stills/01-t15.jpg', cap: '입구 포스터 벽과 엽서 회전대' },
    { f: 'stills/02-t21.jpg', cap: '뮌헨 1972 포스터와 팝아트 판화' },
    { f: 'stills/03-t30.jpg', cap: '창가 진열대의 피규어들' },
    { f: 'stills/04-t42.jpg', cap: '옛 타자기와 흉상' },
    { f: 'stills/06-t87.jpg', cap: '창가 포스터 아래 유리 진열장', spot: true },
    { f: 'stills/07-t99.jpg', cap: '매장 한가운데 — 엽서 · 판화 · 도면장' },
    { f: 'stills/08-t132.jpg', cap: '입체 사진 판과 고지도', spot: true },
    { f: 'stills/10-t192.jpg', cap: '호두나무 유리문 고서 서가', spot: true },
    { f: 'posters/artbooks.jpg', cap: '하얀 선반의 아트북' },
    { f: 'stills/13-t297.jpg', cap: '안쪽 서가와 작업 책상' }
  ];

  // 둘러보기: tour-1min.mp4 (60.8초). 장면 시작 시각 = 편집 구간 길이를 차례로 더한 값
  var TOUR = [
    { s: 0, t: '포스터 벽' }, { s: 7, t: '창가 진열대' }, { s: 16, t: '매장 한가운데' },
    { s: 24, t: '유리 진열장' }, { s: 27.5, t: '입체 사진' }, { s: 32.5, t: '고지도 · 지구본' },
    { s: 40.5, t: '고서 서가' }, { s: 48.5, t: '아트북 서가' }, { s: 54.5, t: '계산대 쪽' }
  ];

  var FAQ = [
    { q: '영업시간이 어떻게 되나요?', a: '아직 정하지 않았어요 <span class="tbd">확인 필요</span>. 오시기 전에 <a href="tel:025819962">02-581-9962</a> 로 확인해 주세요.' },
    { q: '입장료가 있나요?', a: '매장 입장료는 아직 정하지 않았어요.' },
    { q: '물건을 만져 봐도 되나요?', a: '직원이 꺼내 드린 물건은 장갑을 끼고 만질 수 있게 할 계획입니다. 만지기 규칙과 파손 책임은 <span class="tbd">정할 것</span>' },
    { q: '사진 · 영상을 찍어도 되나요?', a: '포토 스팟 3곳은 환영해요. 다른 손님 얼굴이나 다른 작가의 작품이 크게 나오는 촬영은 피해 주세요. 방송 · 광고 촬영은 따로 문의 (기획 <a href="../017/index.html">017</a> 과 연결).' },
    { q: '건물에 엘리베이터가 있나요?', a: '연희우체국 건물 2층이에요. 계단 · 엘리베이터 이용과 한 번에 들어올 수 있는 인원은 <span class="tbd">확인 필요</span>' },
    { q: '예약 없이 가도 되나요?', a: '예약제로 할지 <span class="tbd">정할 것</span>. 지금은 아래 예약 폼이 시안이라 실제로 접수되지 않아요.' },
    { q: 'Do you speak English?', a: '<span lang="en">An English page is planned for a later stage.</span> 영어 안내 페이지는 3단계에서 만들 계획입니다.' }
  ];

  /* ───────── 사진 / 글자 카드 ───────── */
  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var byNo = {};
  ITEMS.forEach(function (it) { if (!byNo[it.no]) byNo[it.no] = it; });

  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var box = img.closest('.ph, .art');
      if (box) box.classList.add('no-photo');
      var thumbs = img.closest('.thumbs');
      if (thumbs && !thumbs.querySelector('img:not(.is-missing)')) thumbs.classList.add('all-missing');
    };
  }

  function itemPhoto(it, width) {
    var id = it.img && it.img[0];
    var img = (id && window.TJPhoto) ? TJPhoto.tag(id, { w: width, alt: '', cls: 'ph-img' }) : '';
    var year = it.year ? String(it.year) : '';
    // 사진이 없을 때 보이는 카드에는 종류 · 연도만 (제목은 아래 한 번만)
    return '<span class="ph' + (img ? '' : ' no-photo') + '">' +
      '<span class="ph-card" aria-hidden="true"><span class="ph-cat">' + esc(CAT[it.cat] || it.cat) + '</span>' +
      '<span class="ph-yr mono">' + esc(year || '—') + '</span><span class="ph-msg">사진 준비 중</span></span>' +
      img + '</span>';
  }

  function itemCard(no) {
    var it = byNo[no]; if (!it) return '';
    var catY = (CAT[it.cat] || it.cat) + (it.year ? ' · ' + it.year : '');
    return '<li class="it">' + itemPhoto(it, 480) +
      '<p class="it-t">' + esc(it.title) + '</p>' +
      '<p class="it-m mono">' + esc(catY) + '</p></li>';
  }

  /* ───────── 그리기 ───────── */
  function renderStats() {
    var S = window.TJ_PHOTO_STATS; if (!S) return;
    var t = $('[data-stat="total"]'), p = $('[data-stat="photos"]');
    if (t) t.textContent = num(S.total);
    if (p) p.textContent = num(S.photos);
    if (S.byCat) {
      $('#statsCat').innerHTML = '사진이 있는 소장품 <b class="mono">' + num(S.withPhoto) + '</b>점 — ' +
        ['MAP', 'PRINT', 'BOOK', 'OBJECT'].map(function (c) { return esc(CAT[c]) + ' <span class="mono">' + num(S.byCat[c] || 0) + '</span>'; }).join(' · ');
    }
  }

  function renderGuide(story, index) {
    const photos = story.photos.map(([file, caption]) => {
      const src = 'media/guide/' + file + (file.includes('.') ? '' : '.jpg');
      return '<figure><a href="' + src + '" target="_blank" rel="noopener" aria-label="' + esc(caption) + ' 사진 크게 보기 (새 창)">' +
        '<img src="' + src + '" loading="lazy" alt="' + esc(caption) + '"><span>확대 ↗</span></a>' +
        '<figcaption>' + esc(caption) + '</figcaption></figure>';
    });
    const sources = story.sources.map(([label, href]) =>
      '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(label) + ' ↗</a>'
    );
    return '<details class="guide">' +
      '<summary><span class="mono">0' + (index + 1) + '</span><span><small>' + esc(story.label) +
      '</small><strong>' + esc(story.title) + '</strong></span></summary>' +
      '<div class="guide-body"><div class="guide-photos">' + photos.join('') + '</div>' +
      '<div class="guide-copy"><div class="guide-cue"><b>함께 볼 곳</b>' + esc(story.cue) + '</div>' +
      story.script.map(line => '<p>' + esc(line) + '</p>').join('') +
      '<p class="guide-question">' + esc(story.question) + '</p>' +
      '<footer><p>' + esc(story.evidence) + '</p>' + sources.join('') + '</footer></div></div></details>';
  }

  function renderZones() {
    $('#zoneList').innerHTML = ZONES.map(function (z, i) {
      return '<article class="zone' + (i % 2 ? ' zone--flip' : '') + '" id="zone-' + z.key + '" aria-labelledby="zt-' + z.key + '">' +
        '<div class="wrap zone-grid">' +
          '<figure class="clip">' +
            '<video class="zone-video" muted loop playsinline preload="none" poster="media/' + (z.poster || 'posters/' + z.key + '.jpg') + '" aria-label="' + esc(z.name) + ' 영상 (무음)">' +
              '<source src="media/clips/' + z.key + '.mp4" type="video/mp4"></video>' +
            '<figcaption class="mono">' + z.no + ' · ' + z.en + '</figcaption>' +
          '</figure>' +
          '<div class="zone-text">' +
            '<span class="zone-no" aria-hidden="true">' + z.no + '</span>' +
            '<h3 class="zone-name" id="zt-' + z.key + '">' + esc(z.name) + '</h3>' +
            '<p>' + esc(z.text) + '</p>' +
            (z.spot ? '<p class="spot"><span class="pink-dot" aria-hidden="true"></span>포토 스팟 · ' + esc(z.spot) + '</p>' : '') +
            (z.note ? '<p class="zone-note"><span class="tbd tbd--light">' + esc(z.note) + '</span></p>' : '') +
          '</div>' +
          '<div class="zone-items">' +
            '<div class="guide-list"><h4 class="zi-h">매장 해설 대본</h4>' +
              window.TJ_STORE_STORIES[z.key].map(renderGuide).join('') + '</div>' +
            '<p class="zi-h">함께 볼 소장품 <small>같은 주제의 소장품으로, 영상 속 실물과 다를 수 있습니다.</small></p>' +
            '<ul class="it-row">' + z.items.map(itemCard).join('') + '</ul>' +
          '</div>' +
        '</div></article>';
    }).join('');
    const guides = $$('#zoneList .guide'), toggle = $('#guideToggle');
    function updateToggle() {
      const allOpen = guides.every(guide => guide.open);
      toggle.setAttribute('aria-expanded', String(allOpen));
      toggle.textContent = allOpen ? '해설 대본 모두 접기' : '해설 대본 모두 펼치기';
    }
    guides.forEach(guide => guide.addEventListener('toggle', updateToggle));
    toggle.addEventListener('click', () => {
      const open = !guides.every(guide => guide.open);
      guides.forEach(guide => { guide.open = open; });
      updateToggle();
    });
  }

  function renderDo() {
    $('#doGrid').innerHTML = DOS.map(function (d) {
      return '<li class="do-card">' +
        '<span class="do-ico' + (d.mono ? ' mono' : '') + '" aria-hidden="true">' + esc(d.ico) + '</span>' +
        '<h3>' + esc(d.t) + '</h3>' +
        '<p>' + esc(d.d) + (d.tbd ? ' <span class="tbd">' + esc(d.tbd) + '</span>' : '') + '</p>' +
        (d.link ? '<a class="do-link" href="' + d.link + '">' + esc(d.lt) + ' →</a>' : '') +
        '</li>';
    }).join('');
  }

  function setupBirthFinder() {
    const input = $('#yearInput'), range = $('#yearRange'), grid = $('#finderGrid');
    const prev = $('#birth [data-step="-1"]'), next = $('#birth [data-step="1"]');
    const min = +range.min, max = +range.max;
    const years = new Map();
    const prices = { A: 50000, B: 150000, C: 500000 };
    const detail = $('#birthDetail');
    const TP = window.TJPhoto;
    let shown = [], currentYear;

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

    function priceText(it) {
      const price = prices[it.tier];
      return price ? '₩' + num(price) + '~' : '가격 문의';
    }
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
    function hasPhoto(it) { return !!(TP && it.img && it.img.length); }
    function photoTag(id, w, alt, cls, eager) { return TP.tag(id, { w: w, alt: alt || '', cls: cls || 'birth-photo', eager: !!eager }); }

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
        (ph ? photoTag(it.img[0], opt.w || 480, opt.main ? trim(it.title, 80) : '', 'birth-photo', opt.eager) : '') +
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
      return '<button type="button" class="card" aria-haspopup="dialog" data-item="' + opt.index + '" data-no="' + esc(it.no) + '">' + artHTML(it, { badge: true, w: 480 }) +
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

    // 005와 같은 연도별 추천 순서. 슬라이더를 움직일 때마다 다시 정렬하지 않는다.
    function hash(no) {
      let h = 2166136261;
      for (const ch of no) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      return h >>> 0;
    }
    ITEMS.forEach(it => {
      if (!it.yearNum) return;
      if (!years.has(it.yearNum)) years.set(it.yearNum, []);
      years.get(it.yearNum).push(it);
    });
    const picks = new Map();
    years.forEach((items, year) => {
      const titles = new Set(), categories = new Set(), first = [], rest = [];
      const unique = items.filter(it => {
        const title = it.title.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 60);
        if (titles.has(title)) return false;
        titles.add(title);
        return true;
      });
      unique.sort((a, b) => (a.tier || 'Z').localeCompare(b.tier || 'Z') || hash(a.no) - hash(b.no));
      unique.forEach(it => {
        if ((it.tier === 'A' || it.tier === 'B') && !categories.has(it.cat)) {
          categories.add(it.cat);
          first.push(it);
        } else rest.push(it);
      });
      picks.set(year, first.concat(rest).slice(0, 4));
    });

    const counts = Array.from({ length: max - min + 1 }, (_, i) => (years.get(min + i) || []).length);
    const peak = Math.max(1, ...counts);
    $('#histo').innerHTML = counts.map((n, i) => {
      const year = min + i;
      const entry = picks.get(year)?.some(it => it.tier === 'A' || it.tier === 'B');
      const height = n ? Math.max(8, Math.round(100 * Math.sqrt(n / peak))) : 4;
      return '<i data-y="' + year + '" class="' + (entry ? 'ab' : '') + '" style="height:' + height + '%"></i>';
    }).join('');
    const bars = $$('#histo i');

    function render(year) {
      year = Math.max(min, Math.min(max, Math.round(year)));
      input.value = range.value = year;
      // 연도 입력 후 카드를 바로 눌러도 포커스 이동 중에 카드를 다시 만들지 않는다.
      if (year === currentYear) return;
      currentYear = year;
      range.setAttribute('aria-valuetext', year + '년');
      range.style.setProperty('--p', (year - min) * 100 / (max - min) + '%');
      prev.disabled = year === min;
      next.disabled = year === max;
      bars.forEach((bar, i) => bar.classList.toggle('on', i === year - min));

      const exact = picks.get(year) || [];
      shown = exact.slice();
      for (let d = 1; d <= max - min && shown.length < 4; d++) {
        if (d > 3 && shown.length) break;
        for (const near of [year - d, year + d]) {
          const more = (picks.get(near) || []).filter(it => !exact.length || it.tier !== 'D');
          shown.push(...more.slice(0, 4 - shown.length));
        }
      }
      const count = counts[year - min];
      $('#finderNote').innerHTML = '<b>' + year + '년</b>에 만들어진 진짜 물건 ' + exact.length + '점' +
        (count > exact.length ? ' (사진 있는 그해 물건 ' + count + '점 중)' : '') +
        (shown.length > exact.length ? ' · 이웃한 해의 물건 ' + (shown.length - exact.length) + '점 함께' : '');
      grid.innerHTML = shown.map((it, index) => cardHTML(it, { index, near: it.yearNum !== year })).join('');
    }

    function commit() {
      render(Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : +range.value);
    }
    input.addEventListener('input', () => { if (input.validity.valid && input.value) commit(); });
    input.addEventListener('change', commit);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') commit(); });
    range.addEventListener('input', () => render(+range.value));
    [prev, next].forEach(b => b.addEventListener('click', () => render(+range.value + +b.dataset.step)));
    grid.addEventListener('click', e => {
      const button = e.target.closest('[data-item]');
      if (button) openItem(shown[button.dataset.item]);
    });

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
      var html = '<div class="birth-gallery">' + artHTML(it, { main: true, w: 1000, eager: true, badge: true });
      if (hasPhoto(it) && it.img.length > 1) {
        html += '<div class="thumbs">' + it.img.map(function (id, i) {
          return '<button type="button" class="thumb' + (i ? '' : ' on') + '" aria-pressed="' + !i + '" data-pid="' + esc(id) + '" aria-label="사진 ' + (i + 1) + '">' +
            TP.tag(id, { w: 160, cls: 'tph' }) + '<span>' + (i + 1) + '</span></button>';
        }).join('') + '</div>';
      }
      if (hasPhoto(it)) html += '<p class="g-note">' + (it.nimg > it.img.length ? '사진 ' + it.nimg + '장 중 ' + it.img.length + '장 미리 보기 · ' : '') + '소장품 실물 사진</p>';
      return html + '</div>';
    }
    function bindGallery(it) {
      $$('#modalBody .thumb').forEach(function (b) {
        b.addEventListener('click', function () {
          var art = $('#modalBody .birth-gallery .art');
          $$('#modalBody .thumb').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
          var old = art.querySelector('img.birth-photo'); if (old) old.remove();
          art.classList.remove('no-photo');
          art.querySelector('.no').insertAdjacentHTML('afterend', TP.tag(b.dataset.pid, { w: 1000, cls: 'birth-photo', eager: true, alt: trim(it.title, 80) }));
        });
      });
    }
    function openItem(it) {
      var c = CAT[it.cat] || CAT.OBJECT;
      var st = story(it);
      $('#modalBody').innerHTML =
        '<div class="m-left">' + galleryHTML(it) +
          '<p class="store-hint">매장에서 이 물건을 찾으실 때는 직원에게 소장품 번호를 보여 주세요.<strong>No. ' + esc(it.no) + '</strong></p>' +
        '</div>' +
        '<div class="m-right">' +
          '<div class="card-meta"><span class="chip-cat">' + esc(c.ko) + '</span><span class="chip-year">' + (it.yearNum ? it.yearNum + '년' : '연도 미상') + '</span>' + (it.kor ? '<span class="chip-kor">한국 관련</span>' : '') + '</div>' +
          '<h2 id="mTitle">' + esc(clean(it.title)) + '</h2>' +
          (it.maker ? '<p class="m-maker">' + esc(clean(it.maker)) + '</p>' : '') +
          '<dl class="spec"><dt>Item No.</dt><dd>' + esc(it.no) + '</dd><dt>연도</dt><dd>' + esc(clean(it.year) || '미상') + '</dd>' +
            '<dt>크기</dt><dd>' + esc(clean(it.size) || '확인 중') + '</dd><dt>상태</dt><dd>' + esc(clean(it.cond) || '확인 중') + '</dd></dl>' +
          '<div class="story"><h3>이야기 카드</h3><ol>' + st.map(function (s) { return '<li><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></li>'; }).join('') + '</ol>' +
            '<p class="auto">소장품 목록을 바탕으로 작성한 예시 해설입니다.</p></div>' +
          '<div class="m-price"><span class="price"><small>예시 가격</small>' + priceText(it) + '</span><span class="price-note">가격은 시안용 예시입니다</span></div>' +
        '</div>';
      bindGallery(it);
      detail.showModal();
      detail.scrollTop = 0;
    }

    render(+range.value);
  }

  function renderShorts() {
    $('#phones').innerHTML = SHORTS.map(function (s) {
      return '<figure class="phone">' +
        '<div class="phone-screen">' +
          '<video class="zone-video short-video" muted loop playsinline preload="none" poster="media/posters/' + s.key + '.jpg" aria-label="' + esc(s.label) + ' 세로 영상 (무음)">' +
            '<source src="media/shorts/' + s.key + '.mp4" type="video/mp4"></video>' +
          '<div class="phone-ui" aria-hidden="true"><span class="pu-acc"><i></i>@<span class="tbd-inline">계정</span></span><span class="pu-tag">' + esc(s.sub) + '</span></div>' +
        '</div>' +
        '<figcaption>' + esc(s.label) + ' <span class="mono">0:15</span></figcaption>' +
      '</figure>';
    }).join('');
  }

  function renderGallery() {
    $('#galGrid').innerHTML = STILLS.map(function (s, i) {
      return '<li class="gal-item' + (i === 0 || i === 7 ? ' gal-item--big' : '') + '">' +
        '<button type="button" class="gal-btn" data-idx="' + i + '" aria-label="' + esc(s.cap) + ' 크게 보기">' +
          '<img src="media/' + s.f + '" alt="' + esc(s.cap) + '" loading="lazy" decoding="async">' +
          (s.spot ? '<span class="gal-spot"><span class="pink-dot" aria-hidden="true"></span>포토 스팟</span>' : '') +
        '</button></li>';
    }).join('');
  }

  function renderFaq() {
    $('#faqList').innerHTML = FAQ.map(function (f, i) {
      return '<details class="qa"' + (i === 0 ? ' open' : '') + '><summary>' + esc(f.q) + '</summary><div class="qa-a">' + f.a + '</div></details>';
    }).join('');
  }

  renderStats(); renderZones(); renderDo(); renderShorts(); renderGallery(); renderFaq();
  setupBirthFinder();

  /* ───────── 영상: 첫 화면 ───────── */
  var hero = $('#heroVideo');
  var heroToggle = $('#heroToggle');
  var heroWanted = true;   // 사용자가 멈춤을 누르면 false
  function safePlay(v) { var p = v.play(); if (p && p.catch) p.catch(function () { v.dataset.state = 'blocked'; }); }

  if (hero) {
    if (reduce) {
      // 움직임 줄이기: 파일을 받지 않고 포스터만
      hero.removeAttribute('autoplay');
      hero.dataset.state = 'poster';
      heroToggle.hidden = true;
    } else {
      hero.src = small ? hero.dataset.srcSm : hero.dataset.srcLg;
      hero.dataset.state = 'loading';
      hero.addEventListener('playing', function () { hero.dataset.state = 'playing'; });
      safePlay(hero);
      heroToggle.addEventListener('click', function () {
        heroWanted = hero.paused;
        if (heroWanted) safePlay(hero); else hero.pause();
        heroToggle.setAttribute('aria-pressed', String(!heroWanted));
        heroToggle.setAttribute('aria-label', heroWanted ? '배경 영상 멈추기' : '배경 영상 다시 재생');
        $('.hp-txt', heroToggle).textContent = heroWanted ? '멈춤' : '재생';
        heroToggle.classList.toggle('is-paused', !heroWanted);
      });
    }
  }

  /* ───────── 영상: 보일 때만 재생 ───────── */
  var inView = $$('.zone-video');
  if (hero && !reduce) inView.push(hero);

  if (reduce) {
    // 자동재생 대신 포스터 + 직접 누르는 재생 버튼
    $$('.zone-video').forEach(function (v) {
      v.dataset.state = 'poster';
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'clip-play'; b.innerHTML = '<span class="play-ico" aria-hidden="true"></span>재생';
      b.setAttribute('aria-label', (v.getAttribute('aria-label') || '영상') + ' 재생');
      b.addEventListener('click', function () {
        if (v.paused) { v.controls = true; safePlay(v); b.hidden = true; }
      });
      v.parentNode.appendChild(b);
    });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        var show = e.isIntersecting && e.intersectionRatio >= 0.35;
        if (v === hero) {
          if (show && heroWanted) safePlay(v); else if (!show) v.pause();
          return;
        }
        if (show) {
          v.dataset.state = 'playing';
          safePlay(v);
        } else if (!v.paused) {
          v.pause();
          v.dataset.state = 'paused';
        }
      });
    }, { threshold: [0, 0.35, 0.6] });
    inView.forEach(function (v) { io.observe(v); });
  }

  // 탭이 숨으면 모두 멈춤
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) $$('video').forEach(function (v) { if (!v.paused) { v.pause(); v.dataset.hiddenPaused = '1'; } });
    else $$('video[data-hidden-paused]').forEach(function (v) { delete v.dataset.hiddenPaused; if (v !== $('#tourVideo')) safePlay(v); });
  });

  /* ───────── 둘러보기 대화상자 ───────── */
  var tourDlg = $('#tourDlg'), tourV = $('#tourVideo'), tourBuilt = false;
  function chapAt(t) { var k = 0; TOUR.forEach(function (c, i) { if (t >= c.s - 0.05) k = i; }); return k; }
  function markChap() {
    var k = chapAt(tourV.currentTime || 0);
    $$('.chap', tourDlg).forEach(function (c, i) { c.classList.toggle('on', i === k); c.setAttribute('aria-current', i === k ? 'true' : 'false'); });
  }
  function fmt(x) { x = Math.floor(x); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); }
  function openTour() {
    if (!tourBuilt) {
      tourBuilt = true;
      if (!tourV.getAttribute('src')) tourV.src = tourV.dataset.src;
      var foot = $('.tour-foot', tourDlg);
      foot.innerHTML = '<span class="mono dim">장면</span> ' + TOUR.map(function (t, i) {
        return '<button type="button" class="chap" data-chap="' + i + '" aria-label="' + esc(t.t) + ' (' + fmt(t.s) + ')부터 보기"><span class="mono">' + fmt(t.s) + '</span> ' + esc(t.t) + '</button>';
      }).join('');
      foot.addEventListener('click', function (e) {
        var b = e.target.closest('[data-chap]'); if (!b) return;
        tourV.currentTime = TOUR[+b.dataset.chap].s + 0.01; markChap(); safePlay(tourV);
      });
      tourV.addEventListener('timeupdate', markChap);
      tourV.addEventListener('seeked', markChap);
      markChap();
    }
    if (hero && !hero.paused) { hero.pause(); hero.dataset.tourPaused = '1'; }
    if (tourDlg.showModal) tourDlg.showModal(); else tourDlg.setAttribute('open', '');
    if (!reduce) safePlay(tourV);
  }
  $('#openTour').addEventListener('click', openTour);
  tourDlg.addEventListener('close', function () {
    tourV.pause();
    if (hero && hero.dataset.tourPaused) { delete hero.dataset.tourPaused; if (heroWanted) safePlay(hero); }
  });

  // 대화상자 공통: 닫기 버튼 · 바깥 누르면 닫기
  $$('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]') || e.target === d) d.close();
    });
  });

  /* ───────── 갤러리 크게 보기 ───────── */
  var lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap'), lbIdx = 0;
  function lbShow(i) {
    lbIdx = (i + STILLS.length) % STILLS.length;
    var s = STILLS[lbIdx];
    lbImg.src = 'media/' + s.f; lbImg.alt = s.cap;
    lbCap.innerHTML = '<span class="mono">' + String(lbIdx + 1).padStart(2, '0') + ' / ' + String(STILLS.length).padStart(2, '0') + '</span> ' + esc(s.cap) +
      (s.spot ? ' <span class="gal-spot gal-spot--inline"><span class="pink-dot" aria-hidden="true"></span>포토 스팟</span>' : '');
  }
  $('#galGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-idx]'); if (!b) return;
    lbShow(+b.dataset.idx);
    lb.showModal();
  });
  $('#lbPrev').addEventListener('click', function () { lbShow(lbIdx - 1); });
  $('#lbNext').addEventListener('click', function () { lbShow(lbIdx + 1); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); lbShow(lbIdx - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); lbShow(lbIdx + 1); }
  });
  lb.addEventListener('close', function () {
    var b = $('[data-idx="' + lbIdx + '"]'); if (b) b.focus();
  });

  /* ───────── 예약 (전송 안 함) ───────── */
  var KEY = 'tj021.bookings';
  var form = $('#bookForm'), fErr = $('#fErr'), fDone = $('#fDone');
  var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  var todayStr = today.toISOString().slice(0, 10);
  $('#fDate').min = todayStr;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* 저장 불가 브라우저 */ } }
  function renderBookings() {
    var list = load();
    $('#myBookings').hidden = !list.length;
    $('#bookList').innerHTML = list.map(function (b, i) {
      return '<li><span class="mono">' + esc(b.date) + ' ' + esc(b.time.split(' ')[0]) + '</span> · ' + esc(b.people) + '명' +
        ' <button type="button" class="link-btn" data-del="' + i + '" aria-label="' + esc(b.date) + ' 예약 요청 지우기">지우기</button></li>';
    }).join('');
  }
  $('#bookList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]'); if (!b) return;
    var list = load(); list.splice(+b.dataset.del, 1); save(list); renderBookings();
  });

  $$('[data-step]', form).forEach(function (b) {
    b.addEventListener('click', function () {
      var inp = $('#fPeople'); var v = (parseInt(inp.value, 10) || 1) + (+b.dataset.step);
      inp.value = Math.max(1, Math.min(6, v));
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    fDone.hidden = true;
    var d = {
      date: $('#fDate').value, time: $('#fTime').value,
      people: Math.max(1, Math.min(6, parseInt($('#fPeople').value, 10) || 0)),
      name: $('#fName').value.trim(),
      memo: $('#fMemo').value.trim()
    };
    var bad = [];
    if (!d.date) bad.push(['fDate', '날짜를 골라 주세요.']);
    else if (d.date < todayStr) bad.push(['fDate', '지난 날짜는 고를 수 없어요.']);
    if (!d.time) bad.push(['fTime', '시간을 골라 주세요.']);
    if (!d.name) bad.push(['fName', '이름이나 별명을 적어 주세요.']);
    $$('[aria-invalid]', form).forEach(function (el) { el.removeAttribute('aria-invalid'); });
    if (bad.length) {
      fErr.textContent = bad.map(function (b) { return b[1]; }).join(' ');
      bad.forEach(function (b) { var el = $('#' + b[0]); if (el && el.tagName !== 'DIV') el.setAttribute('aria-invalid', 'true'); });
      var first = $('#' + bad[0][0]); if (first && first.focus && first.tagName !== 'DIV') first.focus();
      return;
    }
    fErr.textContent = '';
    d.at = new Date().toISOString();
    var list = load(); list.unshift(d); save(list.slice(0, 10));
    renderBookings();
    fDone.innerHTML = '<b>' + esc(d.name) + '</b> 님, ' + esc(d.date) + ' ' + esc(d.time.split(' ')[0]) + ' · ' + d.people + '명 — 이 브라우저에 저장했어요. <br><small>시안이라 매장으로 전송되지는 않아요.</small>';
    fDone.hidden = false;
    form.reset(); $('#fPeople').value = 2;
  });
  renderBookings();
})();
