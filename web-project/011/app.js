/* 기획안 011 · 진품 감정 · 보존 상담소 — 샘플 동작
   데이터: ../assets/items-photo.js (TJ_PHOTO_ITEMS), 사진: ../assets/photo.js (TJPhoto)
   폼은 아무것도 전송하지 않는다. 접수 · 예약 요약만 localStorage 에 저장한다. */
(function () {
  'use strict';

  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var STATS = window.TJ_PHOTO_STATS || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('ko-KR'); }
  function won(n) { return n >= 10000 && n % 10000 === 0 ? fmt(n / 10000) + '만 원' : fmt(n) + '원'; }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CAT = { MAP: '옛 지도', BOOK: '고서', PRINT: '판화', OBJECT: '생활 유물', DOC: '문서' };
  var DOC_RE = /전령|문서|document|letter|편지|certificate|manuscript|diploma|passport|여권|증서/i;
  function kindOf(it) {
    if (it.cat === 'PRINT' && DOC_RE.test(it.title) && !/jacoulet/i.test(it.title)) return 'DOC';
    return it.cat;
  }
  function byNo(no) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].no === no) return ITEMS[i]; return null; }

  /* ───────── 사진 + 글자 카드 ─────────
     글자 카드에는 제목을 넣지 않는다 (제목은 늘 사진 밖 캡션에 있으므로, 사진이 안 떠도 제목이 두 번 나오지 않음) */
  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var ph = img.closest('.ph'); if (ph) ph.classList.add('no-photo');
      if (img.closest('#benchSheet')) $('#bench').classList.add('no-loupe');
    };
  }
  function photo(it, o) {
    o = o || {};
    var id = it.img && it.img[o.idx || 0];
    var img = id && window.TJPhoto ? TJPhoto.tag(id, { w: o.w || 480, alt: o.alt || '', cls: 'ph-img', eager: o.eager }) : '';
    return '<div class="ph' + (img ? '' : ' no-photo') + (o.cls ? ' ' + o.cls : '') + '">' +
      '<div class="tcard" aria-hidden="true">' +
        '<span class="tc-cat">' + esc(CAT[kindOf(it)] || it.cat) + '</span>' +
        '<span class="tc-rule"></span>' +
        '<span class="tc-meta mono">' + esc(it.year || '연도 모름') + '</span>' +
        '<span class="tc-note">사진을 불러오지 못했어요</span>' +
      '</div>' + img + '</div>';
  }
  function shortTitle(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); n = n || 70; return t.length > n ? t.slice(0, n - 1) + '…' : t; }

  /* ───────── 견본 물건 ───────── */
  var SAMPLE_NO = 'APAC200801109';
  var SAMPLE = byNo(SAMPLE_NO) || ITEMS.filter(function (i) { return i.cond && i.img.length; })[0] || ITEMS[0];

  /* 상태 기록 원문 → 쉬운 말 (용어 풀이일 뿐, 새 사실을 더하지 않음) */
  var TERMS = [
    [/red ink stains?/i, '붉은 잉크 얼룩'],
    [/some wormholes?/i, '벌레 먹은 작은 구멍 몇 곳'],
    [/thin areas?/i, '종이가 얇아진 곳'],
    [/light creases? on the bottom of the left panel/i, '왼쪽 판 아래쪽의 가벼운 접힌 자국'],
    [/light creases?/i, '가벼운 접힌 자국'],
    [/foxing/i, '갈색 점 얼룩 (폭싱)'],
    [/water ?stains?|watermarks?/i, '물 얼룩']
  ];
  function condParts(cond) {
    var body = String(cond || '').replace(/^condition( report)?\s*\*?\s*:\s*/i, '').replace(/\.$/, '');
    return body.split(/,\s*/).filter(Boolean).map(function (p) {
      var ko = '';
      for (var i = 0; i < TERMS.length; i++) if (TERMS[i][0].test(p)) { ko = TERMS[i][1]; break; }
      return { en: p.trim(), ko: ko };
    });
  }

  /* ───────── 첫 화면 작업대 + 돋보기 ───────── */
  function initBench() {
    var sheet = $('#benchSheet'), bench = sheet.closest('.bench');
    bench.id = 'bench';
    sheet.innerHTML = photo(SAMPLE, { w: 1200, eager: true, cls: 'ph-bench', alt: '' });
    var parts = condParts(SAMPLE.cond);
    $('#benchCond').innerHTML = parts.slice(0, 3).map(function (p) { return esc(p.ko || p.en); }).join(' · ') + (parts.length > 3 ? ' …' : '');
    $('#benchCap').innerHTML = '<span class="mono">' + esc(SAMPLE.year) + '</span> ' + esc(shortTitle(SAMPLE.title.replace(/^Ukioe:\s*/i, ''), 46)) + ' <em>— TJ Kim 소장, 아래 소견서 견본의 물건</em>';

    var main = $('img', sheet), loupe = $('#loupe'), lim = $('#loupeImg');
    if (!main) { bench.classList.add('no-loupe'); return; }
    var zoom = 2.6, R = 70, t0 = performance.now(), follow = null, raf = 0;
    var li = document.createElement('img');
    li.alt = ''; li.src = main.src; li.referrerPolicy = 'no-referrer';
    lim.appendChild(li);
    function loaded() { var ph = main.closest('.ph'); if (ph) ph.classList.add('is-loaded'); }
    if (main.complete && main.naturalWidth) loaded();
    main.addEventListener('load', function () { loaded(); li.src = main.currentSrc || main.src; place(); });
    li.addEventListener('error', function () { bench.classList.add('no-loupe'); });

    function place(px, py) {
      var w = main.clientWidth, h = main.clientHeight;
      if (!w || !h || main.classList.contains('is-missing')) return;
      R = loupe.offsetWidth / 2;
      if (px == null) {
        var t = (performance.now() - t0) / 1000;
        px = w * (0.5 + 0.36 * Math.sin(t * 0.23));
        py = h * (0.5 + 0.28 * Math.sin(t * 0.37 + 1));
      }
      loupe.style.transform = 'translate(' + (px - R) + 'px,' + (py - R) + 'px)';
      li.style.width = (w * zoom) + 'px';
      li.style.transform = 'translate(' + (R - px * zoom) + 'px,' + (R - py * zoom) + 'px)';
    }
    function loop() { if (!follow) place(); raf = requestAnimationFrame(loop); }
    sheet.addEventListener('pointermove', function (e) {
      var r = main.getBoundingClientRect();
      follow = [Math.max(0, Math.min(r.width, e.clientX - r.left)), Math.max(0, Math.min(r.height, e.clientY - r.top))];
      place(follow[0], follow[1]);
    });
    sheet.addEventListener('pointerleave', function () { follow = null; t0 = performance.now() - 2000; if (reduceMotion) place(); });
    if (reduceMotion) { main.addEventListener('load', function () { place(); }); place(); }
    else raf = requestAnimationFrame(loop);
    window.addEventListener('resize', function () { place(); });
  }

  /* ───────── 체크리스트 ───────── */
  var KINDS = {
    map:   { name: '옛 지도', near: '지도에 가까워요', cat: 'MAP',
             say: '땅 모양 · 바다 · 지명이 주인공이에요. 테두리의 눈금, 제목 칸(카르투시), 만든 사람 이름이 실마리예요.',
             shots: ['앞면 전체 (접힌 채 한 장, 펼쳐서 한 장)', '뒷면 전체', '제목 · 만든 사람 · 연도가 적힌 곳 가까이', '테두리의 눈금이나 축척 막대', '자를 옆에 두고 한 장'] },
    book:  { name: '고서 · 옛 책', near: '책에 가까워요', cat: 'BOOK',
             say: '묶여 있는 여러 장이에요. 제목이 있는 속표지, 책 끝의 판권 쪽(펴낸 곳 · 해), 제본 방식이 실마리예요.',
             shots: ['앞표지와 책등', '속표지 (제목이 크게 있는 쪽)', '판권 쪽이나 마지막 쪽', '손상된 쪽 펼쳐서', '옆면 두께가 보이게 자와 함께'] },
    print: { name: '판화 · 그림', near: '판화 · 그림에 가까워요', cat: 'PRINT',
             say: '장면이나 사람이 주인공이에요. 아래쪽 연필 서명 · 번호(예: 12/50), 도장, 출판사 표기가 실마리예요.',
             shots: ['앞면 전체 (액자째로도 괜찮아요)', '뒷면 또는 액자 뒤', '서명 · 번호 · 도장 가까이', '얼룩이나 찢김이 있는 곳', '자를 옆에 두고 한 장'] },
    doc:   { name: '문서 · 편지', near: '문서에 가까워요', cat: 'DOC',
             say: '누가 누구에게 쓴 글이에요. 날짜, 도장, 받는 사람 이름, 종이의 줄 · 무늬가 실마리예요.',
             shots: ['앞면 전체', '뒷면 전체', '도장 · 서명 · 날짜 가까이', '접힌 자국과 손상 부분', '자를 옆에 두고 한 장'] }
  };
  var QS = [
    { q: '어떤 모양인가요?', a: [
      ['한 장으로 펼쳐져 있어요', { map: 2, print: 2, doc: 1 }],
      ['여러 장이 묶여 있어요 (책등 · 실 제본)', { book: 4 }],
      ['여러 번 접혀 있어요', { map: 2, doc: 2 }],
      ['둘둘 말려 있거나 족자예요', { map: 1, print: 2, doc: 1 }]] },
    { q: '가장 많이 보이는 것은?', a: [
      ['땅 모양 · 바다 · 강 · 지명', { map: 4 }],
      ['사람 · 풍경 · 장면 그림', { print: 4 }],
      ['빽빽한 글씨', { book: 2, doc: 2 }],
      ['표 · 숫자 · 도장', { doc: 3, book: 1 }]] },
    { q: '글씨는 어떻게 쓰였나요?', a: [
      ['인쇄된 글씨예요', { book: 2, map: 1, print: 1 }],
      ['붓이나 펜으로 손으로 썼어요', { doc: 3, book: 1 }],
      ['글씨가 거의 없어요', { print: 3, map: 1 }]] },
    { q: '가장자리나 아래쪽에 무엇이 있나요?', a: [
      ['위도 · 경도 눈금이나 축척 막대', { map: 4 }],
      ['연필 서명 · 번호 (예: 12/50)', { print: 4 }],
      ['쪽 번호 · 장 번호', { book: 3 }],
      ['도장 · 날짜 · 받는 사람 이름', { doc: 4 }],
      ['잘 모르겠어요', {}]] }
  ];
  var answers = [];

  function initQuiz() {
    $('#quizQs').innerHTML = QS.map(function (q, qi) {
      return '<fieldset class="q"><legend><span class="q-no mono">Q' + (qi + 1) + '</span>' + esc(q.q) + '</legend><div class="q-opts">' +
        q.a.map(function (a, ai) {
          return '<label class="opt"><input type="radio" name="q' + qi + '" value="' + ai + '"><span>' + esc(a[0]) + '</span></label>';
        }).join('') + '</div></fieldset>';
    }).join('');
    $('#quiz').addEventListener('change', function (e) {
      var m = /^q(\d)$/.exec(e.target.name); if (!m) return;
      answers[+m[1]] = +e.target.value; renderVerdict();
    });
    $('#quiz').addEventListener('reset', function () { answers = []; setTimeout(renderVerdict, 0); });
    renderVerdict();
  }
  function scores() {
    var s = { map: 0, book: 0, print: 0, doc: 0 };
    answers.forEach(function (ai, qi) { if (ai == null) return; var w = QS[qi].a[ai][1]; for (var k in w) s[k] += w[k]; });
    return s;
  }
  function examples(cat, n) {
    var pool = ITEMS.filter(function (i) { return kindOf(i) === cat && i.img.length; });
    pool.sort(function (a, b) { return (b.kor ? 1 : 0) - (a.kor ? 1 : 0) || (b.cond ? 1 : 0) - (a.cond ? 1 : 0); });
    return pool.slice(0, n);
  }
  function renderVerdict() {
    var done = answers.filter(function (a) { return a != null; }).length;
    var box = $('#verdictBody');
    if (!done) {
      box.innerHTML = '<p class="verdict-empty">왼쪽 질문에 답하면 여기에 결과가 나와요.</p>' +
        '<ul class="kind-ico">' + Object.keys(KINDS).map(function (k) { return '<li><span class="ki ki-' + k + '" aria-hidden="true"></span>' + KINDS[k].name + '</li>'; }).join('') + '</ul>';
      return;
    }
    var s = scores(), total = 0, best = 'map';
    for (var k in s) { total += s[k]; if (s[k] > s[best]) best = k; }
    var K = KINDS[best], ex = examples(K.cat, 3);
    box.innerHTML =
      '<p class="verdict-main"><span class="ki ki-' + best + '" aria-hidden="true"></span><b>' + K.near + '</b></p>' +
      '<p class="verdict-say">' + esc(K.say) + '</p>' +
      '<ul class="bars" aria-label="종류별 가늠">' + Object.keys(KINDS).map(function (k) {
        var p = total ? Math.round(s[k] / total * 100) : 0;
        return '<li' + (k === best ? ' class="on"' : '') + '><span class="bar-k">' + KINDS[k].name + '</span><span class="bar"><i style="width:' + p + '%"></i></span><span class="bar-v mono">' + p + '%</span></li>';
      }).join('') + '</ul>' +
      '<p class="verdict-sub">사진은 이렇게 찍어 주세요</p>' +
      '<ol class="mini-shots">' + K.shots.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' +
      (ex.length ? '<p class="verdict-sub">상담소가 다뤄 온 비슷한 것</p><ul class="mini-ex">' + ex.map(function (it) {
        return '<li>' + photo(it, { w: 240 }) + '<span>' + esc(shortTitle(it.title, 38)) + '</span></li>';
      }).join('') + '</ul>' : '') +
      '<p class="verdict-note">' + (done < QS.length ? '질문 ' + (QS.length - done) + '개가 남았어요. 다 답하면 더 정확해져요.' : '물건 하나에 여러 성격이 섞일 수도 있어요 (예: 책 속의 지도).') + '</p>' +
      '<button type="button" class="btn btn-primary btn-sm" id="useVerdict" data-kind="' + best + '">이 결과로 사진 접수하기 →</button>';
    $('#useVerdict').addEventListener('click', function () {
      var r = $('input[name="kind"][value="' + this.dataset.kind + '"]'); if (r) { r.checked = true; renderShotGuide(); }
      $('#photo').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      setTimeout(function () { var d = $('#photoInput'); if (d) d.focus({ preventScroll: true }); }, 400);
    });
  }

  /* ───────── 손상 자가 점검 ───────── */
  var DAMAGE = [
    { k: 'fox', ko: '갈색 점 얼룩', en: 'foxing', re: /foxing/i, lv: 1, dont: '지우개 · 표백제로 지우지 마세요.', tip: '습도가 높으면 늘어나요. 건조하고 서늘한 곳으로.' },
    { k: 'water', ko: '물 얼룩 · 번짐', en: 'water stain', re: /water ?stain|watermark|damp/i, lv: 1, dont: '물티슈로 닦지 마세요.', tip: '얼룩 자리가 아직 눅눅하면 먼저 그늘에서 말리세요.' },
    { k: 'worm', ko: '벌레 먹은 구멍', en: 'wormholes', re: /worm/i, lv: 2, dont: '구멍을 풀로 메우지 마세요.', tip: '다른 책 · 종이와 떨어뜨려 두고, 하얀 가루가 새로 생기는지 보세요.' },
    { k: 'tear', ko: '찢김 · 떨어져 나감', en: 'tears / losses', re: /\btear|\btorn|\bloss/i, lv: 2, dont: '셀로판테이프를 붙이지 마세요.', tip: '떨어진 조각은 봉투에 따로 모아 두세요.' },
    { k: 'crease', ko: '접힌 자국 · 주름', en: 'creases', re: /crease/i, lv: 0, dont: '다리미로 펴지 마세요.', tip: '오래된 접힘은 대개 정보예요. 억지로 펴지 마세요.' },
    { k: 'tone', ko: '누렇게 바램', en: 'toning / browning', re: /toning|toned|browning|browned/i, lv: 0, dont: '햇빛에 말리지 마세요.', tip: '산성 매트 · 판지와 닿아 있으면 떼어 두세요.' },
    { k: 'tape', ko: '테이프 · 풀 자국', en: 'tape residue', re: /tape|glue|adhesive/i, lv: 1, dont: '테이프를 손으로 떼지 마세요.', tip: '시간이 지날수록 번져요. 보존 처리 상담을 권해요.' },
    { k: 'mould', ko: '곰팡이 냄새 · 얼룩', en: 'mould', re: /\bmou?ld(?!ing|ed)|mildew/i, lv: 3, dont: '다른 물건과 같은 상자에 두지 마세요.', tip: '가장 서둘러야 해요. 따로 떼어 통풍되는 곳에 두고 바로 상담하세요.' },
    { k: 'bind', ko: '제본이 풀림 (책)', en: 'loose binding', re: /binding|spine/i, lv: 1, dont: '고무줄로 묶지 마세요.', tip: '눕혀서 보관하고, 펼 때 끝까지 젖히지 마세요.' }
  ];
  var LV = ['지켜봐도 돼요', '조심해서 다뤄요', '상담을 권해요', '서둘러 주세요'];
  function initDamage() {
    var corpus = ITEMS.map(function (i) { return i.cond + ' ' + i.desc; });
    DAMAGE.forEach(function (d) { d.n = corpus.filter(function (t) { return d.re.test(t); }).length; });
    $('#damageGrid').innerHTML = DAMAGE.map(function (d) {
      return '<label class="dmg"><input type="checkbox" value="' + d.k + '"><span class="dmg-ko">' + d.ko + '</span><span class="dmg-en mono">' + d.en + '</span></label>';
    }).join('');
    $('#damageGrid').addEventListener('change', renderDamage);
    renderDamage();
  }
  function renderDamage() {
    var on = $$('#damageGrid input:checked').map(function (i) { return i.value; });
    var sel = DAMAGE.filter(function (d) { return on.indexOf(d.k) >= 0; });
    var out = $('#damageOut');
    if (!sel.length) { out.innerHTML = '<p class="dmg-empty">아무것도 안 보이면 좋은 소식이에요. 그래도 보관법은 <a href="#care-note">아래 「집에서 할 수 있는 것」</a>을 봐 주세요.</p>'; return; }
    var lv = Math.max.apply(null, sel.map(function (d) { return d.lv; }));
    out.innerHTML = '<p class="dmg-lv lv' + lv + '"><b>' + LV[lv] + '</b> <span>' + sel.length + '가지 표시함</span></p>' +
      '<ul class="dmg-list">' + sel.map(function (d) {
        return '<li><b>' + d.ko + '</b><span class="dmg-dont">' + d.dont + '</span><span>' + d.tip + '</span>' +
          (d.n ? '<span class="dmg-n">소장품 기록에 <b class="mono">' + d.en + '</b> 이(가) 적힌 물건 <b class="mono">' + fmt(d.n) + '</b>점 — 상담소가 익숙한 손상이에요.</span>' : '') + '</li>';
      }).join('') + '</ul>';
  }

  /* ───────── 사진 접수 ───────── */
  var files = [];
  var MAXF = 8;
  function currentKind() { var r = $('input[name="kind"]:checked'); return r ? r.value : 'unknown'; }
  function renderShotGuide() {
    var k = currentKind(), shots = KINDS[k] ? KINDS[k].shots : ['앞면 전체', '뒷면 전체', '글자 · 도장 · 서명 가까이', '손상된 곳 가까이', '자를 옆에 두고 한 장'];
    $('#shotGuide').innerHTML = shots.map(function (s, i) { return '<li' + (files[i] ? ' class="done"' : '') + '><span class="mono">' + (i + 1) + '</span>' + esc(s) + '</li>'; }).join('');
  }
  function addFiles(list) {
    var added = 0, skipped = 0;
    Array.prototype.forEach.call(list, function (f) {
      if (!/^image\//.test(f.type)) { skipped++; return; }
      if (files.length >= MAXF) { skipped++; return; }
      files.push({ f: f, url: URL.createObjectURL(f) }); added++;
    });
    if (skipped) toast(files.length >= MAXF ? '사진은 ' + MAXF + '장까지만 고를 수 있어요.' : '사진 파일만 고를 수 있어요.');
    renderPreviews();
  }
  function renderPreviews() {
    var shots = $$('#shotGuide li');
    $('#previews').innerHTML = files.map(function (x, i) {
      var label = shots[i] ? shots[i].textContent.replace(/^\d+/, '') : '추가 사진';
      return '<li><img src="' + x.url + '" alt="' + esc(x.f.name) + '"><span class="pv-k">' + (i + 1) + '. ' + esc(shortTitle(label, 16)) + '</span>' +
        '<span class="pv-s mono">' + (x.f.size / 1024 / 1024).toFixed(1) + 'MB</span>' +
        '<button type="button" data-i="' + i + '" aria-label="' + (i + 1) + '번째 사진 빼기">×</button></li>';
    }).join('');
    renderShotGuide();
  }
  function initIntake() {
    var input = $('#photoInput'), drop = $('#drop'), form = $('#intake');
    renderShotGuide();
    $('#kindChips').addEventListener('change', renderPreviews);
    input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });
    $('#previews').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]'); if (!b) return;
      var i = +b.dataset.i; URL.revokeObjectURL(files[i].url); files.splice(i, 1); renderPreviews();
      var next = $$('#previews button')[Math.min(i, files.length - 1)]; (next || input).focus();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = [], fd = new FormData(form);
      if (!files.length) err.push('사진을 한 장 이상 골라 주세요.');
      if (!String(fd.get('name') || '').trim()) err.push('이름을 적어 주세요.');
      if (!String(fd.get('contact') || '').trim()) err.push('연락처를 적어 주세요.');
      if (!fd.get('agree')) err.push('개인정보 사용에 동의해 주세요.');
      $('#intakeErr').textContent = err.join(' ');
      $$('[aria-invalid]', form).forEach(function (el) { el.removeAttribute('aria-invalid'); });
      if (err.length) {
        if (!String(fd.get('name') || '').trim()) form.elements.name.setAttribute('aria-invalid', 'true');
        if (!String(fd.get('contact') || '').trim()) form.elements.contact.setAttribute('aria-invalid', 'true');
        return;
      }
      var asks = fd.getAll('ask');
      var ASK = { what: '무엇인지', real: '진짜인지', keep: '보관 방법', frame: '액자', list: '보험 · 상속 목록', sell: '팔 생각' };
      var kind = currentKind(), d = new Date();
      var no = 'P-' + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(Math.floor(1000 + Math.random() * 9000));
      var rec = { no: no, at: d.toISOString(), kind: kind, photos: files.length, asks: asks, size: fd.get('size') || '', origin: fd.get('origin') || '' };
      try { localStorage.setItem('tj011_intake', JSON.stringify(rec)); } catch (x) { /* 저장 못 해도 화면은 보여 준다 */ }
      var r = $('#receipt');
      r.hidden = false;
      r.innerHTML = '<div class="rc-head"><p class="rc-k">접수증 미리보기 <span class="ex">시안</span></p><p class="rc-no mono">' + no + '</p></div>' +
        '<dl class="rc-dl">' +
        '<div><dt>물건</dt><dd>' + (KINDS[kind] ? KINDS[kind].name : '아직 모름') + (rec.size ? ' · ' + esc(rec.size) : '') + '</dd></div>' +
        '<div><dt>사진</dt><dd>' + files.length + '장 <span class="rc-thumbs">' + files.slice(0, 5).map(function (x) { return '<img src="' + x.url + '" alt="">'; }).join('') + '</span></dd></div>' +
        '<div><dt>궁금한 것</dt><dd>' + (asks.length ? asks.map(function (a) { return ASK[a]; }).join(', ') : '적지 않음') + '</dd></div>' +
        '<div><dt>요금</dt><dd>1만 원 <span class="ex">예시</span></dd></div>' +
        '<div><dt>답장</dt><dd>3일 안, 적어 주신 연락처로 <span class="ex">예시</span></dd></div>' +
        '</dl>' +
        '<p class="rc-warn"><b>아무것도 전송되지 않았어요.</b> 시안이라 사진은 이 화면에만 있고, 접수 요약(사진 · 이름 · 연락처 제외)만 이 브라우저에 저장했어요.</p>' +
        (asks.indexOf('sell') >= 0 ? '<p class="rc-next">팔 생각이 있다면 감정 뒤 <a href="../018/index.html">위탁 판매(018)</a>로 이어질 수 있어요.</p>' : '') +
        '<button type="button" class="btn btn-text" id="rcClear">저장한 기록 지우기</button>';
      $('#rcClear').addEventListener('click', function () { try { localStorage.removeItem('tj011_intake'); } catch (x) {} toast('저장한 접수 기록을 지웠어요.'); r.hidden = true; });
      r.focus();
      toast('접수증 미리보기를 만들었어요 (전송 안 됨).');
    });
  }

  /* ───────── 방문 예약 달력 ───────── */
  var SLOTS = ['10:00', '11:30', '14:00', '15:30', '17:00'];
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var view = new Date(today.getFullYear(), today.getMonth(), 1);
  var pick = { date: null, slot: null, count: 3 };
  function key(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function h(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x; }
  function avail(d) {   // 예시 일정: 일 · 월 쉼, 지난 날 · 60일 뒤는 닫힘, 나머지는 날짜로 정한 가짜 마감
    var dow = d.getDay(), diff = (d - today) / 864e5;
    if (diff < 1 || diff > 62 || dow === 0 || dow === 1) return null;
    var k = key(d);
    return SLOTS.map(function (s, i) { return !(h(k + s) % 3 === 0 || (dow === 6 && i > 2)); });
  }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function renderCal() {
    var y = view.getFullYear(), m = view.getMonth();
    $('#calTitle').textContent = y + '년 ' + (m + 1) + '월';
    var first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    var html = '';
    for (var i = 0; i < first; i++) html += '<span class="cd cd-pad" aria-hidden="true"></span>';
    for (var d = 1; d <= days; d++) {
      var dt = new Date(y, m, d), a = avail(dt), free = a ? a.filter(Boolean).length : 0;
      var cls = !a || !free ? 'off' : free <= 2 ? 'few' : 'open';
      var isPick = pick.date && key(pick.date) === key(dt);
      var lab = (m + 1) + '월 ' + d + '일 ' + DOW[dt.getDay()] + '요일, ' + (cls === 'off' ? '예약 불가' : '빈 시간 ' + free + '개');
      html += '<button type="button" class="cd cd-' + cls + (isPick ? ' on' : '') + (key(dt) === key(today) ? ' today' : '') + '" data-d="' + d + '"' +
        (cls === 'off' ? ' aria-disabled="true"' : '') + ' aria-pressed="' + (isPick ? 'true' : 'false') + '" aria-label="' + lab + '" tabindex="-1">' +
        '<span class="cd-n">' + d + '</span>' + (cls !== 'off' ? '<span class="cd-dot" aria-hidden="true"></span>' : '') + '</button>';
    }
    $('#calDays').innerHTML = html;
    var focusable = $('.cd.on', $('#calDays')) || $('.cd-open, .cd-few', $('#calDays')) || $('.cd[data-d]', $('#calDays'));
    if (focusable) focusable.tabIndex = 0;
    var minView = new Date(today.getFullYear(), today.getMonth(), 1);
    $('#calPrev').disabled = view <= minView;
    $('#calNext').disabled = (view.getFullYear() - today.getFullYear()) * 12 + view.getMonth() - today.getMonth() >= 2;
  }
  function renderSlots() {
    var list = $('#slotList');
    if (!pick.date) { $('#slotDate').textContent = '날짜를 먼저 골라 주세요'; list.innerHTML = ''; renderBooking(); return; }
    var a = avail(pick.date) || [];
    $('#slotDate').textContent = (pick.date.getMonth() + 1) + '월 ' + pick.date.getDate() + '일 (' + DOW[pick.date.getDay()] + ') 시간 고르기';
    list.innerHTML = SLOTS.map(function (s, i) {
      return '<button type="button" class="slot' + (pick.slot === s ? ' on' : '') + '" data-s="' + s + '"' + (a[i] ? '' : ' disabled') +
        ' aria-pressed="' + (pick.slot === s) + '"><span class="mono">' + s + '</span><small>' + (a[i] ? '1시간' : '마감') + '</small></button>';
    }).join('');
    renderBooking();
  }
  function visitFee(n, home) { return Math.ceil(n / 5) * 80000 + (home ? 50000 : 0); }
  function renderBooking() {
    var b = $('#booking'), home = ($('input[name="place"]:checked') || {}).value === 'home';
    $('#cntOut').textContent = pick.count;
    if (!pick.date || !pick.slot) {
      b.innerHTML = '<p class="bk-empty">날짜와 시간을 고르면 여기에 예약 요약이 나와요.</p>'; return;
    }
    var hours = Math.ceil(pick.count / 5);
    b.innerHTML = '<div class="bk-card">' +
      '<p class="bk-when"><b>' + (pick.date.getMonth() + 1) + '월 ' + pick.date.getDate() + '일 ' + DOW[pick.date.getDay()] + '요일</b> <span class="mono">' + pick.slot + '</span></p>' +
      '<p>' + (home ? '출장 감정 (서울 · 경기)' : '상담소 방문') + ' · ' + pick.count + '점 · 약 ' + hours + '시간</p>' +
      '<p class="bk-fee">예상 상담료 <b class="mono">' + won(visitFee(pick.count, home)) + '</b> <span class="ex">예시</span></p>' +
      (home && pick.count < 10 ? '<p class="bk-warn">출장은 10점 이상일 때만 받는 것으로 검토 중이에요 (예시).</p>' : '') +
      '<p class="bk-bring">가져오실 것: 물건 · 물건에 딸린 종이(영수증 · 편지 · 액자 뒤 메모) · 이전 사진</p>' +
      '<button type="button" class="btn btn-primary btn-sm" id="bkSave">예약 요청 저장 (전송 안 됨)</button></div>';
    $('#bkSave').addEventListener('click', function () {
      try { localStorage.setItem('tj011_visit', JSON.stringify({ date: key(pick.date), slot: pick.slot, count: pick.count, place: home ? 'home' : 'studio' })); } catch (x) {}
      toast('이 브라우저에만 저장했어요. 시안이라 실제 예약은 되지 않아요.');
    });
  }
  function initCal() {
    try {
      var saved = JSON.parse(localStorage.getItem('tj011_visit') || 'null');
      if (saved && saved.date) {
        var p = saved.date.split('-'), sd = new Date(+p[0], +p[1] - 1, +p[2]);
        if (avail(sd)) { pick.date = sd; pick.slot = saved.slot; pick.count = saved.count || 3; view = new Date(sd.getFullYear(), sd.getMonth(), 1); var r = $('input[name="place"][value="' + saved.place + '"]'); if (r) r.checked = true; }
      }
    } catch (x) {}
    renderCal(); renderSlots();
    $('#calPrev').addEventListener('click', function () { view.setMonth(view.getMonth() - 1); renderCal(); });
    $('#calNext').addEventListener('click', function () { view.setMonth(view.getMonth() + 1); renderCal(); });
    var grid = $('#calDays');
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.cd[data-d]'); if (!b) return;
      if (b.getAttribute('aria-disabled')) { toast('이 날은 예약할 수 없어요.'); return; }
      pick.date = new Date(view.getFullYear(), view.getMonth(), +b.dataset.d); pick.slot = null;
      renderCal(); renderSlots();
      var nb = $('.cd[data-d="' + b.dataset.d + '"]', grid); if (nb) nb.focus();
    });
    grid.addEventListener('keydown', function (e) {
      var b = e.target.closest('.cd[data-d]'); if (!b) return;
      var mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!mv) return;
      e.preventDefault();
      var all = $$('.cd[data-d]', grid), i = all.indexOf(b) + mv;
      if (i < 0 || i >= all.length) return;
      b.tabIndex = -1; all[i].tabIndex = 0; all[i].focus();
    });
    $('#slotList').addEventListener('click', function (e) {
      var b = e.target.closest('.slot'); if (!b || b.disabled) return;
      pick.slot = b.dataset.s; renderSlots();
      var nb = $('.slot[data-s="' + pick.slot + '"]'); if (nb) nb.focus();
    });
    $('#cntMinus').addEventListener('click', function () { pick.count = Math.max(1, pick.count - 1); renderBooking(); });
    $('#cntPlus').addEventListener('click', function () { pick.count = Math.min(40, pick.count + 1); renderBooking(); });
    $$('input[name="place"]').forEach(function (r) { r.addEventListener('change', renderBooking); });
  }

  /* ───────── 요금 (모두 예시) ───────── */
  var TIERS = [
    { k: '사진으로 먼저 보기', fee: '1만 원', unit: '1점', lead: '들고 오기 전에', inc: ['사진 5장 이내', '"더 볼 만한지" 짧은 답장', '사진 찍는 법 · 보관 응급 조언'], calc: function (n) { return n * 10000; } },
    { k: '방문 감정', fee: '8만 원', unit: '1시간 · 5점까지', lead: '가장 많이 찾는', inc: ['실물을 같이 보며 설명', '무엇인지 · 상태 · 보관법', '출장은 +5만 원 (서울 · 경기)'], calc: function (n) { return visitFee(n, false); }, main: true },
    { k: '감정 소견서', fee: '5만 원', unit: '1점', lead: '기록으로 남길 때', inc: ['2~3쪽 문서 + 사진', '상태 기록 · 보존 권고', '시장 참고 등급 (숫자 대신 A~D)'], calc: function (n) { return n * 50000; } },
    { k: '보험 · 상속 목록', fee: '30만 원부터', unit: '10점', lead: '여러 점을 정리할 때', inc: ['한 장 요약표 + 점별 쪽', '사진 · 크기 · 상태 · 참고 등급', '11점째부터 1점 2만 원'], calc: function (n) { return n < 10 ? null : 300000 + (n - 10) * 20000; } }
  ];
  function initPrice() {
    $('#tiers').innerHTML = TIERS.map(function (t) {
      return '<article class="tier' + (t.main ? ' tier-main' : '') + '"><p class="tier-lead">' + t.lead + '</p><h3>' + t.k + '</h3>' +
        '<p class="tier-fee"><b class="mono">' + t.fee + '</b><span>/ ' + t.unit + '</span></p><span class="ex ex-stamp">예시</span>' +
        '<ul>' + t.inc.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></article>';
    }).join('');
    var r = $('#estRange');
    function est() {
      var n = +r.value; $('#estN').textContent = n;
      $('#estOut').innerHTML = TIERS.map(function (t) {
        var v = t.calc(n);
        return '<li><span>' + t.k + '</span><b class="mono">' + (v == null ? '10점부터' : '약 ' + won(v)) + '</b></li>';
      }).join('');
    }
    r.addEventListener('input', est); est();
  }

  /* ───────── 소견서 견본 ───────── */
  function initPaper() {
    var it = SAMPLE, parts = condParts(it.cond);
    var meiji = /Meiji\s*\d+/i.exec(it.title);
    var tierIdx = 'ABCD'.indexOf(it.tier);
    var thumbs = it.img.slice(0, 4).map(function (id, i) { return '<li>' + photo(it, { idx: i, w: i ? 360 : 900, cls: i ? '' : 'ph-lead', alt: '' }) + '</li>'; }).join('');
    $('#paper').innerHTML =
      '<header class="pp-head">' +
        '<div><p class="pp-org">TJKIM COLLECTION · 감정 · 보존 상담소</p><h3>감정 소견서</h3><p class="pp-en">Identification &amp; Condition Opinion</p></div>' +
        '<div class="stamp" aria-hidden="true">견본<small>SAMPLE</small></div>' +
        '<dl class="pp-ref"><div><dt>문서 번호</dt><dd class="mono">SAMPLE-011-001</dd></div><div><dt>작성일</dt><dd class="mono">2026-12-12</dd></div><div><dt>의뢰</dt><dd>견본 (실제 의뢰 아님)</dd></div></dl>' +
      '</header>' +
      '<p class="pp-banner">이 문서는 서식 견본입니다. 물건은 TJ Kim 소장품이며, 실제 의뢰인 · 실제 감정 결과가 아닙니다.</p>' +
      '<section class="pp-sec"><h4><span class="mono">1</span> 대상 물건</h4>' +
        '<div class="pp-obj"><ul class="pp-photos">' + thumbs + '</ul>' +
        '<dl class="pp-dl">' +
          '<div><dt>이름</dt><dd>' + esc(it.title) + '</dd></div>' +
          '<div><dt>분류</dt><dd>' + esc(CAT[it.cat]) + (/^ukioe/i.test(it.title) ? ' (우키요에)' : '') + '</dd></div>' +
          '<div><dt>제작</dt><dd>' + esc(it.maker || '—') + '</dd></div>' +
          '<div><dt>연도</dt><dd class="mono">' + esc(it.year) + (meiji ? ' (' + esc(meiji[0]) + ')' : '') + '</dd></div>' +
          '<div><dt>크기</dt><dd class="mono">' + esc(it.size || '—') + '</dd></div>' +
          '<div><dt>사진</dt><dd>' + it.nimg + '장 확인</dd></div>' +
          '<div><dt>소장품 번호</dt><dd class="mono">' + esc(it.no) + '</dd></div>' +
        '</dl></div></section>' +
      '<section class="pp-sec"><h4><span class="mono">2</span> 상태</h4>' +
        '<blockquote class="pp-quote mono">' + esc(it.cond) + '</blockquote>' +
        '<table class="pp-tbl"><caption class="sr-only">상태 기록 풀이</caption><thead><tr><th scope="col">기록 원문</th><th scope="col">쉬운 말로</th></tr></thead><tbody>' +
          parts.map(function (p) { return '<tr><td class="mono">' + esc(p.en) + '</td><td>' + esc(p.ko || '—') + '</td></tr>'; }).join('') +
        '</tbody></table>' +
        '<div class="pp-scale" aria-label="상태 등급 예시: 보통"><span>아주 좋음</span><span>좋음</span><span class="on">보통</span><span>손상 큼</span><em class="ex">등급은 서식 예시</em></div>' +
      '</section>' +
      '<section class="pp-sec"><h4><span class="mono">3</span> 보존 권고 <span class="ex">예시 문장</span></h4><ol class="pp-ol">' +
        '<li>벌레 구멍 · 얇아진 곳은 직접 메우지 말고 전문 보존 처리실에서 상태를 먼저 확인합니다.</li>' +
        '<li>액자에 넣는다면 중성지 매트와 자외선 차단 유리를 쓰고, 그림 면이 유리에 닿지 않게 띄웁니다.</li>' +
        '<li>직사광선을 피하고, 습도는 너무 높거나 낮지 않게 일정하게 유지합니다.</li>' +
        '<li>보관할 때는 말지 말고 평평하게 눕혀 중성지 사이에 둡니다.</li>' +
      '</ol></section>' +
      '<section class="pp-sec pp-two">' +
        '<div><h4><span class="mono">4</span> 시장 참고 등급</h4>' +
          '<div class="pp-tier" role="img" aria-label="시장 참고 등급 ' + esc(it.tier) + ' (4단계 중 ' + (tierIdx + 1) + '번째, 예시)">' + 'ABCD'.split('').map(function (t) { return '<span' + (t === it.tier ? ' class="on"' : '') + '>' + t + '</span>'; }).join('') + '</div>' +
          '<p class="pp-small">숫자 대신 4단계 등급(A 가장 낮음 → D 가장 높음)으로 적습니다. 이 견본의 등급은 소장품 목록의 가격대 등급을 옮긴 <b>예시</b>이며, 시장 가격 · 매입가 보증이 아닙니다.</p></div>' +
        '<div><h4><span class="mono">5</span> 확인한 것 · 하지 않은 것</h4>' +
          '<ul class="pp-checks"><li class="y">사진 ' + it.nimg + '장 · 크기 기록 · 상태 기록 대조</li><li class="y">제목에 적힌 연도 표기 확인</li>' +
          '<li class="n">종이 · 안료 성분 분석 — 하지 않음</li><li class="n">이전 소장 경로 조사 — 하지 않음</li></ul>' +
          '<p class="pp-small">진위 의견은 이 견본에 쓰지 않았습니다. 실제 소견서에는 판단 근거와 함께 "~로 보임" 형식으로 적고, 더 확인이 필요하면 그렇게 적습니다.</p></div>' +
      '</section>' +
      '<footer class="pp-foot"><p><b>고지</b> 이 소견서는 확인한 범위 안에서 쓴 전문가 의견이며, 진위 · 시장 가격 · 매입을 보증하지 않습니다. 책임 범위 문구는 <span class="flag">확인 필요</span></p>' +
        '<div class="pp-sign"><span>감정</span><b>TJ Kim</b><span class="pp-sig-line" aria-hidden="true"></span><small>(견본 — 서명 아님)</small></div></footer>';
    $('#printBtn').addEventListener('click', function () { window.print(); });
  }

  /* ───────── 다뤄 온 것들 ───────── */
  var EXCEL = [ ['MAP', '옛 지도', 2369], ['BOOK', '고서 · 도서', 2168], ['PRINT', '판화 · 포스터 · 문서', 3491], ['OBJECT', '생활 유물', 1108] ];
  var TABS = [ ['ALL', '전체'], ['MAP', '옛 지도'], ['BOOK', '고서'], ['PRINT', '판화'], ['DOC', '문서'], ['OBJECT', '생활 유물'] ];
  var proofTab = 'ALL', proofShown = 8;
  function initProof() {
    var total = EXCEL.reduce(function (s, e) { return s + e[2]; }, 0);
    $('#factTotal').textContent = fmt(total);
    $('#counts').innerHTML = EXCEL.map(function (e) {
      return '<li><b class="mono">' + fmt(e[2]) + '</b><span>' + e[1] + '</span><i style="width:' + (e[2] / 3491 * 100).toFixed(1) + '%"></i></li>';
    }).join('') + (STATS.photos ? '<li class="c-photo"><b class="mono">' + fmt(STATS.photos) + '</b><span>장의 기록 사진</span></li>' : '');
    $('#proofTabs').innerHTML = TABS.map(function (t, i) {
      return '<button type="button" role="tab" id="ptab-' + t[0] + '" aria-controls="proofGrid" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-t="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    $('#proofGrid').setAttribute('role', 'tabpanel');
    $('#proofTabs').addEventListener('click', function (e) { var b = e.target.closest('[role="tab"]'); if (b) selectTab(b); });
    $('#proofTabs').addEventListener('keydown', function (e) {
      var tabs = $$('[role="tab"]', this), i = tabs.indexOf(document.activeElement);
      var mv = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!mv || i < 0) return;
      e.preventDefault(); var n = tabs[(i + mv + tabs.length) % tabs.length]; n.focus(); selectTab(n);
    });
    renderProof();
  }
  function selectTab(b) {
    $$('#proofTabs [role="tab"]').forEach(function (t) { var on = t === b; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    proofTab = b.dataset.t; proofShown = 8; renderProof();
  }
  function proofPool() {
    var pool = ITEMS.filter(function (i) { return i.img.length && i.no !== SAMPLE.no && (proofTab === 'ALL' || kindOf(i) === proofTab); });
    // 상태 기록이 있는 것 → 한국 관련 → 오래된 것 순
    pool.sort(function (a, b) {
      return (b.cond ? 1 : 0) - (a.cond ? 1 : 0) || (b.kor ? 1 : 0) - (a.kor ? 1 : 0) || (a.yearNum || 9999) - (b.yearNum || 9999);
    });
    if (proofTab === 'ALL') { // 분류가 고루 섞이게
      var by = {}, out = [];
      pool.forEach(function (i) { (by[kindOf(i)] = by[kindOf(i)] || []).push(i); });
      var keys = ['MAP', 'PRINT', 'BOOK', 'DOC', 'OBJECT'], k = 0;
      while (out.length < pool.length) { var q = by[keys[k++ % keys.length]]; if (q && q.length) out.push(q.shift()); if (k > pool.length * 6) break; }
      pool = out;
    }
    return pool;
  }
  function renderProof() {
    var pool = proofPool(), list = pool.slice(0, proofShown);
    $('#proofGrid').setAttribute('aria-labelledby', 'ptab-' + proofTab);
    $('#proofGrid').innerHTML = list.map(function (it) {
      var cond = it.cond ? String(it.cond).replace(/^condition( report)?\s*\*?\s*:\s*/i, '') : '';
      return '<li class="pf">' + photo(it, { w: 480 }) +
        '<div class="pf-body"><p class="pf-meta"><span>' + esc(CAT[kindOf(it)]) + '</span><span class="mono">' + esc(it.year || '연도 모름') + '</span></p>' +
        '<h3>' + esc(shortTitle(it.title, 64)) + '</h3>' +
        (cond ? '<p class="pf-cond"><span>상태 기록</span>' + esc(shortTitle(cond, 90)) + '</p>' : (it.size ? '<p class="pf-size mono">' + esc(it.size) + '</p>' : '')) +
        '</div></li>';
    }).join('') +
      (pool.length > proofShown ? '<li class="pf-more"><button type="button" class="btn btn-ghost" id="proofMore">더 보기 <span class="mono">(' + fmt(pool.length - proofShown) + ')</span></button></li>' : '');
    var more = $('#proofMore');
    if (more) more.addEventListener('click', function () {
      proofShown += 8; renderProof();
      var cards = $$('#proofGrid .pf'); var c = cards[proofShown - 8]; if (c) { c.tabIndex = -1; c.focus(); }
    });
  }

  /* ───────── 기타 ───────── */
  var toastT = 0;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 3200); }
  function initNav() {
    var btn = $('.nav-toggle'), nav = $('#mainNav');
    btn.addEventListener('click', function () { var o = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', o); nav.classList.toggle('open', o); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) { btn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); } });
  }

  // 「집에서 할 수 있는 것」 섹션에 앵커
  var care = $('.care'); if (care) care.id = 'care-note';

  initNav(); initBench(); initQuiz(); initDamage(); initIntake(); initCal(); initPrice(); initPaper(); initProof();
})();
