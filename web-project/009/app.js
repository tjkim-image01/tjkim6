/* 기획안 009 · 아트프린트 · 굿즈 숍 — 샘플 동작
   데이터: ../assets/maps.js (영인본 16종, 이미지 항상 있음)
           ../assets/items-photo.js (드라이브 사진 소장품 — 1900년 이전 지도·판화만 2차 후보로)
   가격은 모두 시안용 예시. 네트워크 전송 없음. */
(function () {
  'use strict';

  var IMG = '../assets/img/';
  var MAPS = window.TMECCA_MAPS || [];
  var ITEMS = window.TJ_PHOTO_ITEMS || [];
  var hasPhoto = !!window.TJPhoto;

  /* ---------- 작은 도구 ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function cut(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/[\s,.;:]+$/, '') + '…' : s; }
  function firstSentence(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    var i = s.indexOf('다. ');
    if (i > 20 && i < n) return s.slice(0, i + 2);
    return cut(s, n);
  }
  var HANGUL = /[가-힣]/;

  /* ---------- 가격 규칙 (예시) ---------- */
  var SIZES = {
    A3: { label: 'A3', cm: [29.7, 42], base: 30000, frame: 60000, mat: 10000 },
    A2: { label: 'A2', cm: [42, 59.4], base: 60000, frame: 90000, mat: 15000 },
    A1: { label: 'A1', cm: [59.4, 84.1], base: 110000, frame: 140000, mat: 20000 }
  };
  var FRAMES = {
    none: { label: '액자 없음', mul: 0 },
    oak: { label: '오크', mul: 1 },
    black: { label: '블랙', mul: 1 },
    walnut: { label: '월넛', mul: 1.2 }
  };
  var WALLS = { white: '흰색', beige: '베이지', navy: '남색', green: '초록' };

  function printPrice(o) {
    var s = SIZES[o.size || 'A3'], f = FRAMES[o.frame || 'none'];
    var p = s.base;
    if (f.mul) { p += Math.round(s.frame * f.mul / 1000) * 1000; if (o.mat) p += s.mat; }
    return p;
  }

  /* ---------- 상품 만들기 ---------- */
  var PRODUCTS = [];
  var BY_ID = {};
  function add(p) { PRODUCTS.push(p); BY_ID[p.id] = p; return p; }
  function mapById(i) { return MAPS.filter(function (m) { return m.id === i; })[0]; }

  var KOREA_SEA = { 5: 1, 7: 1, 9: 1, 12: 1 };

  // 1) 영인본 16종 → 아트프린트
  MAPS.forEach(function (m) {
    var mono = m.color === '흑백' || /흑백/.test(m.ko);
    var colls = ['old'];
    if (KOREA_SEA[m.id]) colls.push('sea');
    add({
      id: 'r' + m.id, type: 'print', line: 'replica',
      name: m.ko, latin: m.latin, maker: m.maker, makerEn: m.makerEn, year: m.yearLabel, yearNum: m.year,
      img: IMG + m.file, ratio: m.w / m.h, tone: mono ? 'mono' : 'color', colls: colls,
      origin: {
        title: m.ko + ' · ' + m.latin, maker: m.maker + ' (' + m.makerEn + ')', year: m.yearLabel,
        size: m.size, color: m.color, no: 'tmecca 영인본 No.' + String(m.id).padStart(2, '0'),
        story: firstSentence(m.desc, 150), kind: '영인본'
      }
    });
  });

  // 2) 드라이브 사진 소장품 중 1900년 이전 지도·판화 → 2차 후보 프린트
  var EXTRA_NOS = ['AMAC241101147', 'AM20130628194', 'AMKC250306212', 'AMKC160207009', 'AMKC260505028', 'AM20130530132',
    'AM20150225216', 'AMKC231124147', 'AMKC260306015', 'AMKC231124150', 'AM2015240159U', 'AM20121221365', 'AMKC210129013',
    'AMAC230720127', 'AMKC191109099', 'AMAC200924053', 'AMKC210107006', 'AMKC250707794', 'AMKC241225160', 'AMAC260411015',
    'AMKC240517047', 'AM20131113909A', 'AM20120510101', 'AMKC190608046', 'AM20110225093', 'AMKC231124152',
    'AP20120603173', 'APAC161105096', 'APKC260209093'];
  var itemByNo = {};
  ITEMS.forEach(function (x) { if (!itemByNo[x.no]) itemByNo[x.no] = x; });

  function splitTitle(t) {
    t = String(t || '').trim();
    var base = t.split('(')[0].replace(/[\s.,:;\-–]+$/, '').trim();
    var ko = '';
    var groups = t.match(/\(([^()]*)\)/g) || [];
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i].slice(1, -1).split(/[,:]/)[0].trim();
      if (HANGUL.test(g)) { ko = g.replace(/[A-Za-z0-9.]+/g, '').trim(); break; }
    }
    if (HANGUL.test(base)) return { ko: base, latin: '' };
    return { ko: ko, latin: base };
  }
  function ratioFromSize(s) {
    var m = String(s || '').match(/([\d.,]+)\s*[x×X]\s*([\d.,]+)/);
    if (!m) return 1.36;
    var a = parseFloat(m[1].replace(',', '.')), b = parseFloat(m[2].replace(',', '.'));
    if (!a || !b) return 1.36;
    var r = a / b;
    return Math.max(0.62, Math.min(1.7, r));
  }

  EXTRA_NOS.forEach(function (no) {
    var x = itemByNo[no];
    if (!x || !x.yearNum || x.yearNum >= 1900 || (x.cat !== 'MAP' && x.cat !== 'PRINT')) return;
    if (/jacoulet|olympic/i.test(x.title + ' ' + x.maker)) return;
    if (!x.img || !x.img.length) return;
    var tt = splitTitle(x.title);
    var isPrint = x.cat === 'PRINT';
    var colls = isPrint ? ['opening'] : ['old'];
    if (!isPrint && /perouse|corea and japan|japan & korea|mar del|coree|kau-li/i.test(x.title + x.maker)) colls.push('sea');
    var makerShort = cut(String(x.maker || '').split(/[,.(]/)[0], 34) || '제작자 미상';
    add({
      id: 'x' + no, type: 'print', line: 'extra',
      name: tt.ko || cut(tt.latin, 46), latin: cut(tt.latin, 64), maker: makerShort, year: x.year, yearNum: x.yearNum,
      pid: x.img[0], ratio: ratioFromSize(x.size), tone: /B\/W|흑백/i.test(x.title) ? 'mono' : 'color', colls: colls,
      origin: {
        title: cut(x.title, 110), maker: cut(x.maker, 80) || '—', year: x.year, size: x.size || '—', color: '',
        no: '소장 번호 ' + x.no, story: cut(x.desc, 140), kind: '원본', raw: true
      }
    });
  });

  // 3) 문구 · 달력 · 퍼즐 · 세트
  var CAL_IDS = [1, 9, 3, 7, 12, 5, 8, 2, 10, 11, 16, 4];   // 한국이 그려진 영인본 12점 (1월~12월)
  var M = function (i) { return IMG + (mapById(i) || {}).file; };

  add({ id: 'post-sea', type: 'paper', kind: 'post', name: '조선의 바다 엽서 8장', latin: 'Postcards · Seas of Korea',
    price: 12000, tone: 'color', colls: ['sea'], sources: [7, 9, 12, 5],
    crops: [[7, 72, 30], [7, 40, 62], [9, 18, 70], [9, 62, 20], [12, 55, 45], [12, 20, 25], [5, 30, 40], [5, 70, 70]],
    desc: '동해가 그려진 바다, 배와 나침반 장식을 확대한 엽서 8장 (지도 부분 확대).' });
  add({ id: 'post-deco', type: 'paper', kind: 'post', name: '바람과 장식 엽서 8장', latin: 'Postcards · Winds & Cartouches',
    price: 12000, tone: 'color', colls: ['old'], sources: [15, 14, 6, 9],
    crops: [[15, 4, 6], [15, 96, 94], [14, 50, 4], [6, 12, 88], [6, 88, 12], [9, 8, 8], [14, 4, 96], [15, 50, 96]],
    desc: '프톨레마이오스 지도의 바람 부는 얼굴, 제목 장식(카르투슈)을 잘라 엽서로.' });
  add({ id: 'cal-wall', type: 'paper', kind: 'cal', name: '열두 달의 코레아 2027', latin: 'Twelve Months of Corea',
    price: 28000, variants: [{ k: 'wall', label: '벽걸이 (A3 세로)', price: 28000 }, { k: 'desk', label: '탁상 (엽서 크기)', price: 22000 }],
    tone: 'color', colls: ['cal'], sources: CAL_IDS, desc: '한국이 그려진 옛 지도 12점이 한 달에 한 장씩.' });
  add({ id: 'puzzle-1735', type: 'paper', kind: 'puzzle', name: '1000조각 퍼즐 “조선왕국전도 1735”', latin: 'Royaume de Corée · 1000 pieces',
    price: 36000, tone: 'color', colls: ['old'], sources: [3], desc: '당빌의 조선왕국전도(1735)를 1000조각 퍼즐로.' });
  add({ id: 'note', type: 'paper', kind: 'note', name: '옛 지도 노트 (A5 무선)', latin: 'Notebook · Sinarum Imperium',
    price: 9000, tone: 'color', colls: ['old'], sources: [8], desc: '세우터의 중국 전도 장식 부분을 표지로.' });
  add({ id: 'wrap', type: 'paper', kind: 'wrap', name: '지도 포장지 5장', latin: 'Wrapping paper · Orbis Terrarum',
    price: 8000, tone: 'color', colls: ['old', 'gift'], sources: [6], desc: '플란시오의 양반구 세계지도를 크게 확대한 포장지.' });
  add({ id: 'tape', type: 'paper', kind: 'tape', name: '지도 마스킹테이프', latin: 'Masking tape · Ptolemy',
    price: 4500, tone: 'color', colls: ['old'], sources: [15], desc: '프톨레마이오스 지도 테두리를 띠로 이은 마스킹테이프.' });

  add({ id: 'set-house', type: 'set', kind: 'set', name: '집들이 세트', latin: 'Housewarming set',
    price: 98000, tone: 'color', colls: ['gift'], sources: [9, 7, 12],
    contents: ['A3 액자 프린트 1점 (오크 · 매트, 영인본 16종 중 선택)', '조선의 바다 엽서 8장', '원본 이야기 카드'],
    desc: '새 집 첫 벽에 걸 지도 한 장과 엽서 세트.' });
  add({ id: 'set-foreign', type: 'set', kind: 'set', name: '“Korea on old maps” 선물 세트', latin: 'Gift for friends abroad',
    price: 45000, tone: 'color', colls: ['gift'], sources: [5, 1, 6],
    contents: ['열두 달의 코레아 탁상 달력', '조선의 바다 엽서 8장', '지도 포장지 5장', '영어 원본 이야기 카드'],
    desc: '외국인 친구에게, 서양 옛 지도 속 한국을 선물로. 영어 설명 카드 포함.' });

  var TYPE_LABEL = { print: '아트프린트', paper: '문구 · 달력 · 퍼즐', set: '선물 세트' };
  function kindLabel(p) {
    if (p.type === 'print') return '복제품(아트프린트)';
    if (p.kind === 'cal') return '복제품 · 달력';
    if (p.kind === 'puzzle') return '복제품 · 퍼즐';
    if (p.type === 'set') return '복제품 · 선물 세트';
    return '복제품 · 문구';
  }
  function minPrice(p, o) {
    if (p.type !== 'print') return p.variants ? Math.min.apply(null, p.variants.map(function (v) { return v.price; })) : p.price;
    return printPrice({ size: (o && o.size) || 'A3', frame: (o && o.frame) || 'none', mat: false });
  }

  /* ---------- 그림 렌더 ---------- */
  function artImg(p, w) {
    var r = p.ratio || 1.36;
    var inner;
    if (p.img) {
      inner = '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + ' 복제 프린트">';
    } else {
      inner = fallbackCard(p) + (hasPhoto ? TJPhoto.tag(p.pid, { w: w || 600, alt: p.name + ' (드라이브 사진)', cls: 'art-photo' }) : '');
    }
    return '<div class="art-img' + (p.img ? '' : ' is-extra') + '" style="aspect-ratio:' + r.toFixed(3) + '">' + inner + '</div>';
  }
  function fallbackCard(p) {
    return '<div class="art-fb" aria-hidden="true"><span class="fb-top">TJKIM COLLECTION</span>' +
      '<span class="fb-title">' + esc(p.latin || p.name) + '</span>' +
      '<span class="fb-rose"></span><span class="fb-year">' + esc(p.year || '') + '</span></div>';
  }
  function framed(p, o, w) {
    o = o || {};
    var f = o.frame || 'none';
    var cls = 'fr fr-' + f + (o.mat && f !== 'none' ? ' has-mat' : '') + ((p.ratio || 1.36) >= 1 ? ' land' : ' port');
    return '<div class="' + cls + '"><div class="fr-mat">' + artImg(p, w) + '</div></div>';
  }

  /* 방 안 미리보기: 벽 폭 340cm 기준 실제 비율 (소파 210cm = 62%) */
  function roomHTML(p, o) {
    var s = SIZES[o.size || 'A2'];
    var land = (p.ratio || 1.36) >= 1;
    var printW = land ? s.cm[1] : s.cm[0];
    var add = o.frame && o.frame !== 'none' ? (o.mat ? 16 : 5) : 0;
    var pct = (printW + add) / 340 * 100;
    var dims = (land ? s.cm[1] + ' × ' + s.cm[0] : s.cm[0] + ' × ' + s.cm[1]) + 'cm';
    return '<div class="room-scene wall-' + (o.wall || 'beige') + '">' +
      '<div class="rm-wall"></div><div class="rm-light"></div>' +
      '<div class="rm-art" style="width:' + pct.toFixed(1) + '%">' + framed(p, o, 700) + '</div>' +
      '<div class="rm-floor"></div>' +
      '<div class="rm-sofa"><i class="back"></i><i class="seat"></i><i class="arm l"></i><i class="arm r"></i><i class="pillow p1"></i><i class="pillow p2"></i><i class="leg l"></i><i class="leg r"></i></div>' +
      '<div class="rm-lamp"><i class="shade"></i><i class="pole"></i><i class="base"></i></div>' +
      '<div class="rm-plant"><i></i><i></i><i></i><b></b></div>' +
      '<span class="rm-tag">' + esc(s.label) + ' · ' + dims + ' · ' + esc(FRAMES[o.frame || 'none'].label) + (o.frame !== 'none' && o.mat ? ' + 매트' : '') + ' · 벽 ' + esc(WALLS[o.wall || 'beige']) + '</span>' +
      '<span class="rm-scale">소파 폭 약 210cm 기준</span>' +
      '</div>';
  }

  function chipGroup(label, key, opts, cur, extra) {
    return '<div class="opt"><span class="opt-label">' + label + '</span><div class="opt-row' + (extra ? ' ' + extra : '') + '">' +
      opts.map(function (x) {
        var on = String(x.v) === String(cur);
        return '<button type="button" class="opt-btn' + (on ? ' on' : '') + (x.sw ? ' sw sw-' + x.v : '') + '" data-k="' + key + '" data-v="' + x.v + '"' +
          (x.dis ? ' disabled' : '') + ' aria-pressed="' + on + '">' + (x.sw ? '<i></i>' : '') + '<span>' + x.label + '</span>' + (x.sub ? '<small>' + x.sub + '</small>' : '') + '</button>';
      }).join('') + '</div></div>';
  }
  function printControls(o, withWall) {
    var h = chipGroup('크기', 'size', Object.keys(SIZES).map(function (k) {
      var s = SIZES[k]; return { v: k, label: k, sub: s.cm[0] + '×' + s.cm[1] + 'cm' };
    }), o.size);
    h += chipGroup('액자', 'frame', Object.keys(FRAMES).map(function (k) { return { v: k, label: FRAMES[k].label, sw: true }; }), o.frame);
    h += chipGroup('매트', 'mat', [{ v: 'on', label: '매트 있음', dis: o.frame === 'none' }, { v: 'off', label: '매트 없음' }], o.frame === 'none' ? 'off' : (o.mat ? 'on' : 'off'));
    if (withWall) h += chipGroup('벽 색', 'wall', Object.keys(WALLS).map(function (k) { return { v: k, label: WALLS[k], sw: true }; }), o.wall, 'walls');
    return h;
  }
  function applyOpt(o, k, v) {
    if (k === 'mat') o.mat = v === 'on';
    else o[k] = v;
    if (k === 'frame' && v === 'none') o.mat = false;
    if (k === 'frame' && v !== 'none' && o._matAuto !== false && !o.matTouched) o.mat = true;
    if (k === 'mat') o.matTouched = true;
  }

  /* ---------- 문구 비주얼 ---------- */
  function postFanHTML(p, n) {
    var crops = p.crops.slice(0, n || 8);
    return '<div class="post-fan n' + crops.length + '">' + crops.map(function (c, i) {
      return '<span class="pc" style="--i:' + i + ';background-image:url(\'' + M(c[0]) + '\');background-position:' + c[1] + '% ' + c[2] + '%"></span>';
    }).join('') + '</div>';
  }
  function calPageHTML(monthIdx, big) {
    var mid = CAL_IDS[monthIdx], m = mapById(mid);
    var y = 2027, first = new Date(y, monthIdx, 1).getDay(), days = new Date(y, monthIdx + 1, 0).getDate();
    var cells = '';
    for (var i = 0; i < first; i++) cells += '<i></i>';
    for (var d = 1; d <= days; d++) {
      var wd = (first + d - 1) % 7;
      cells += '<i class="' + (wd === 0 ? 'sun' : wd === 6 ? 'sat' : '') + '">' + d + '</i>';
    }
    return '<div class="cal-page' + (big ? ' big' : '') + '">' +
      '<div class="cal-ring"><i></i><i></i></div>' +
      '<div class="cal-art"><img src="' + IMG + m.file + '" alt="' + esc(m.ko) + '" loading="lazy"></div>' +
      '<div class="cal-cap"><b>' + (monthIdx + 1) + '</b><span>' + esc(m.ko) + ' · ' + esc(m.yearLabel) + '</span></div>' +
      '<div class="cal-grid"><em>일</em><em>월</em><em>화</em><em>수</em><em>목</em><em>금</em><em>토</em>' + cells + '</div>' +
      '</div>';
  }
  var JIG = (function () {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40" fill="none" stroke-width="0.9">' +
      '<path stroke="rgba(20,16,12,.55)" d="M0 0.5H15C17 3.5 12 5 14 8.5C16 11.5 24 11.5 26 8.5C28 5 23 3.5 25 0.5H40"/>' +
      '<path stroke="rgba(20,16,12,.55)" d="M0.5 0V15C3.5 17 5 12 8.5 14C11.5 16 11.5 24 8.5 26C5 28 3.5 23 0.5 25V40"/>' +
      '<path stroke="rgba(255,255,255,.35)" d="M0 1.6H15M25 1.6H40M1.6 0V15M1.6 25V40"/></svg>';
    return "url('data:image/svg+xml," + encodeURIComponent(svg) + "')";
  })();
  function puzzleHTML(big) {
    var m = mapById(3);
    return '<div class="puzzle' + (big ? ' big' : '') + '">' +
      '<div class="pz-box"><div class="pz-art" style="background-image:url(\'' + IMG + m.file + '\')"><span class="pz-grid" style="background-image:' + JIG + '"></span></div>' +
      '<div class="pz-label"><b>1000</b><span>PIECES</span><em>ROYAUME DE CORÉE · 1735</em></div></div>' +
      '<div class="pz-loose">' + [0, 1, 2, 3, 4].map(function (i) {
        return '<span class="pz-piece p' + i + '" style="background-image:url(\'' + IMG + m.file + '\')"></span>';
      }).join('') + '</div></div>';
  }
  function setVisual(p) {
    var a = BY_ID['r' + p.sources[0]];
    if (p.id === 'set-house') {
      return '<div class="setv house"><div class="sv-frame">' + framed(a, { frame: 'oak', mat: true }) + '</div>' + postFanHTML(BY_ID['post-sea'], 3) + '<span class="ribbon"></span></div>';
    }
    return '<div class="setv foreign"><div class="sv-box"><span class="sv-wrap" style="background-image:url(\'' + M(6) + '\')"></span><span class="ribbon"></span><em>Korea on old maps</em></div>' +
      '<div class="sv-cal"><div class="cal-stack">' + calPageHTML(5, false) + '</div></div>' + postFanHTML(BY_ID['post-sea'], 3) + '</div>';
  }
  function paperVisual(p, big) {
    if (p.kind === 'post') return postFanHTML(p, big ? 8 : 5);
    if (p.kind === 'cal') return '<div class="cal-stack">' + calPageHTML(big ? calMonth : 0, big) + '</div>';
    if (p.kind === 'puzzle') return puzzleHTML(big);
    if (p.kind === 'note') return '<div class="notebook"><span class="nb-cover" style="background-image:url(\'' + M(8) + '\')"></span><span class="nb-band">NOTEBOOK · A5</span></div>';
    if (p.kind === 'wrap') return '<div class="wrapv"><span class="wr-roll" style="background-image:url(\'' + M(6) + '\')"></span><span class="wr-gift" style="background-image:url(\'' + M(6) + '\')"><i></i></span></div>';
    if (p.kind === 'tape') return '<div class="tapev"><span class="tp-roll" style="background-image:url(\'' + M(15) + '\')"><i></i></span><span class="tp-strip" style="background-image:url(\'' + M(15) + '\')"></span></div>';
    if (p.type === 'set') return setVisual(p);
    return '';
  }

  /* ---------- 히어로 ---------- */
  (function hero() {
    var big = BY_ID.r9, small = BY_ID.r3;
    if (!big || !small) return;
    $('#heroFrames').innerHTML =
      '<div class="hf hf-big" data-open="r9">' + framed(big, { frame: 'oak', mat: true }, 1000) + '</div>' +
      '<div class="hf hf-small" data-open="r3">' + framed(small, { frame: 'black', mat: true }, 600) + '</div>';
    $('#heroCaption').innerHTML = '벽에 걸린 것 · 코로넬리 「일본과 한반도 지도」(1690) A2 오크 액자, 당빌 「조선왕국전도」(1735) A3 블랙 액자 — 모두 복제 프린트';
  })();

  /* ---------- 컬렉션 띠 ---------- */
  var COLLS = [
    { k: 'old', label: '옛 지도', sub: 'Old maps', bg: M(6), pos: '30% 40%' },
    { k: 'sea', label: '조선의 바다', sub: 'Seas of Korea', bg: M(7), pos: '78% 40%' },
    { k: 'opening', label: '개항기 판화', sub: 'Prints 1850–1899', bg: '', pos: '' },
    { k: 'cal', label: '열두 달 달력', sub: 'Calendar 2027', bg: M(1), pos: '50% 20%' },
    { k: 'gift', label: '선물 세트', sub: 'Gift sets', bg: M(9), pos: '15% 15%' }
  ];
  function collCount(k) { return PRODUCTS.filter(function (p) { return p.colls.indexOf(k) > -1; }).length; }
  $('#collectionStrip').innerHTML = COLLS.map(function (c) {
    return '<button type="button" class="coll" data-coll="' + c.k + '">' +
      '<span class="coll-img' + (c.bg ? '' : ' engraved') + '"' + (c.bg ? ' style="background-image:url(\'' + c.bg + '\');background-position:' + c.pos + '"' : '') + '>' + (c.bg ? '' : '<em>PRINTS</em>') + '</span>' +
      '<span class="coll-txt"><b>' + c.label + '</b><small>' + c.sub + ' · ' + collCount(c.k) + '</small></span></button>';
  }).join('');

  /* ---------- 목록 · 거르기 ---------- */
  var F = { type: 'all', size: 'all', price: 'all', tone: 'all', coll: '' };
  var FILTERS = {
    type: [['all', '전체'], ['print', '아트프린트'], ['framed', '액자 프린트'], ['paper', '문구'], ['cal', '달력'], ['puzzle', '퍼즐'], ['set', '선물 세트']],
    size: [['all', '전체'], ['A3', 'A3'], ['A2', 'A2'], ['A1', 'A1']],
    price: [['all', '전체'], ['lt3', '3만 원 미만'], ['3to10', '3–10만 원'], ['gt10', '10만 원 이상']],
    tone: [['all', '전체'], ['color', '채색'], ['mono', '흑백']]
  };
  $$('#filters .f-group').forEach(function (g) {
    var k = g.dataset.key;
    $('.chips', g).innerHTML = FILTERS[k].map(function (x) {
      return '<button type="button" class="chip' + (F[k] === x[0] ? ' on' : '') + '" data-f="' + k + '" data-v="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
  });

  var REC = ['r9', 'r3', 'post-sea', 'r7', 'cal-wall', 'r1', 'xAMAC241101147', 'r6', 'puzzle-1735', 'r14', 'xAMKC160207009', 'r12', 'set-house', 'r16', 'r5', 'post-deco',
    'r8', 'set-foreign', 'r10', 'r11', 'r13', 'r15', 'r2', 'r4', 'note', 'wrap', 'tape'];
  function recIndex(p) { var i = REC.indexOf(p.id); return i < 0 ? 100 + PRODUCTS.indexOf(p) : i; }

  function cardOpts() {
    return { size: F.size !== 'all' ? F.size : 'A3', frame: F.type === 'framed' ? 'oak' : 'none' };
  }
  function shownPrice(p) {
    var o = cardOpts();
    return p.type === 'print' ? printPrice({ size: o.size, frame: o.frame, mat: false }) : minPrice(p);
  }
  function passes(p) {
    if (F.coll && p.colls.indexOf(F.coll) < 0) return false;
    var t = F.type;
    if (t === 'print' || t === 'framed') { if (p.type !== 'print') return false; }
    else if (t === 'paper') { if (!(p.type === 'paper' && p.kind !== 'cal' && p.kind !== 'puzzle')) return false; }
    else if (t === 'cal') { if (p.kind !== 'cal') return false; }
    else if (t === 'puzzle') { if (p.kind !== 'puzzle') return false; }
    else if (t === 'set') { if (p.type !== 'set') return false; }
    if (F.size !== 'all' && p.type !== 'print') return false;
    if (F.tone !== 'all' && p.tone !== F.tone) return false;
    var pr = shownPrice(p);
    if (F.price === 'lt3' && pr >= 30000) return false;
    if (F.price === '3to10' && (pr < 30000 || pr > 100000)) return false;
    if (F.price === 'gt10' && pr <= 100000) return false;
    return true;
  }
  var sortBy = 'rec', limit = 16;
  function list() {
    var l = PRODUCTS.filter(passes);
    l.sort(function (a, b) {
      if (sortBy === 'low') return shownPrice(a) - shownPrice(b);
      if (sortBy === 'high') return shownPrice(b) - shownPrice(a);
      if (sortBy === 'old') return (a.yearNum || 9999) - (b.yearNum || 9999);
      return recIndex(a) - recIndex(b);
    });
    return l;
  }
  function cardHTML(p) {
    var o = cardOpts();
    var media;
    if (p.type === 'print') media = '<div class="cm-wall">' + framed(p, { frame: o.frame === 'none' ? 'none' : 'oak', mat: o.frame !== 'none' }, 520) + '</div>';
    else media = '<div class="cm-paper k-' + (p.kind || p.type) + '">' + paperVisual(p, false) + '</div>';
    var priceTxt = p.type === 'print'
      ? won(shownPrice(p)) + '~' + (o.frame === 'none' ? '<small>액자 포함 ' + won(printPrice({ size: o.size, frame: 'oak', mat: false })) + '~</small>' : '')
      : won(shownPrice(p)) + (p.variants ? '~' : '');
    var sub = p.type === 'print' ? (p.latin && p.latin !== p.name ? p.latin + ' · ' : '') + p.maker + ' · ' + p.year : p.latin;
    return '<article class="card" data-open="' + esc(p.id) + '" tabindex="0" role="button" aria-label="' + esc(p.name) + ' 자세히">' +
      '<div class="card-media">' + media +
      (p.line === 'extra' ? '<span class="flag">2차 후보</span>' : p.line === 'replica' ? '<span class="flag flag-navy">영인본 16종</span>' : '') + '</div>' +
      '<div class="card-body"><span class="kind">' + kindLabel(p) + '</span>' +
      '<h3>' + esc(p.name) + '</h3><p class="sub">' + esc(cut(sub, 70)) + '</p>' +
      '<p class="price">' + priceTxt + ' <em>예시</em></p></div></article>';
  }
  function renderGrid() {
    var l = list();
    $('#grid').innerHTML = l.length ? l.slice(0, limit).map(cardHTML).join('') :
      '<p class="empty">조건에 맞는 상품이 없습니다. 거르기를 줄여 보세요.</p>';
    $('#resultCount').innerHTML = '<b>' + l.length + '</b>개 상품 · 영인본 16종 + 2차 후보 ' + PRODUCTS.filter(function (p) { return p.line === 'extra'; }).length + '점 + 굿즈';
    $('#moreBtn').hidden = l.length <= limit;
    var ac = $('#activeColl');
    if (F.coll) {
      var c = COLLS.filter(function (x) { return x.k === F.coll; })[0];
      ac.hidden = false; ac.innerHTML = '컬렉션: ' + c.label + ' <button type="button" data-clear-coll aria-label="컬렉션 해제">×</button>';
    } else ac.hidden = true;
    $$('.coll').forEach(function (b) { b.classList.toggle('on', b.dataset.coll === F.coll); });
    $$('#filters .chip').forEach(function (b) { b.classList.toggle('on', F[b.dataset.f] === b.dataset.v); });
  }
  renderGrid();

  document.addEventListener('click', function (e) {
    var t = e.target;
    var chip = t.closest('#filters .chip');
    if (chip) { F[chip.dataset.f] = chip.dataset.v; limit = 16; renderGrid(); return; }
    var coll = t.closest('.coll');
    if (coll) {
      F.coll = F.coll === coll.dataset.coll ? '' : coll.dataset.coll;
      F.type = 'all'; F.size = 'all'; F.price = 'all'; F.tone = 'all'; limit = 16; renderGrid();
      $('#shop').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (t.closest('[data-clear-coll]')) { F.coll = ''; renderGrid(); return; }
    if (t.closest('#moreBtn')) { limit += 12; renderGrid(); return; }
    var op = t.closest('[data-open]');
    if (op && !t.closest('#detail')) {
      var pre = {};
      if (op.closest('#grid')) { var co = cardOpts(); pre = { size: co.size, frame: co.frame }; }
      openDetail(op.dataset.open, pre);
      return;
    }
    if (t.closest('[data-open-cart]')) { openCart(); return; }
    if (t.closest('[data-close-cart]')) { closeCart(); return; }
    if (t.closest('[data-close-detail]')) { closeDetail(); return; }
  });
  $('#grid').addEventListener('keydown', function (e) {
    var c = e.target.closest('.card');
    if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); }
  });
  $('#sortSel').addEventListener('change', function (e) { sortBy = e.target.value; renderGrid(); });

  /* ---------- 문구 섹션 미리 그리기 ---------- */
  $('#postFan').innerHTML = postFanHTML(BY_ID['post-sea'], 8);
  var calMonth = 0;
  $('#calMini').innerHTML = '<div class="cal-stack">' + calPageHTML(0, false) + '</div>';
  $('#puzzleBox').innerHTML = puzzleHTML(false);
  $$('[data-price-of]').forEach(function (el) { var p = BY_ID[el.dataset.priceOf]; el.innerHTML = won(minPrice(p)) + (p.variants ? '~' : '') + ' <em>예시</em>'; });

  /* ---------- 홈 벽 미리보기 ---------- */
  var HW = { id: 'r7', size: 'A2', frame: 'oak', mat: true, wall: 'beige' };
  var WALL_PICKS = ['r7', 'r9', 'r3', 'r1', 'r6', 'r14', 'r12', 'r16', 'r8', 'r5', 'r10', 'r13'];
  $('#wallThumbs').innerHTML = WALL_PICKS.map(function (id) {
    var p = BY_ID[id];
    return '<button type="button" class="wt" data-wt="' + id + '" title="' + esc(p.name) + '"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '"></button>';
  }).join('');
  function renderHomeRoom() {
    var p = BY_ID[HW.id];
    $('#homeRoom').innerHTML = roomHTML(p, HW);
    $('#homeRoomControls').innerHTML = '<p class="wp-name"><b>' + esc(p.name) + '</b> · ' + esc(p.maker) + ' ' + esc(p.year) + '<span class="badge">복제품(아트프린트)</span></p>' + printControls(HW, true);
    $('#homeRoomPrice').innerHTML = won(printPrice(HW)) + ' <em>예시</em>';
    $$('.wt').forEach(function (b) { b.classList.toggle('on', b.dataset.wt === HW.id); });
  }
  renderHomeRoom();
  $('#wallThumbs').addEventListener('click', function (e) { var b = e.target.closest('.wt'); if (b) { HW.id = b.dataset.wt; renderHomeRoom(); } });
  $('#homeRoomControls').addEventListener('click', function (e) {
    var b = e.target.closest('.opt-btn'); if (!b || b.disabled) return;
    applyOpt(HW, b.dataset.k, b.dataset.v); renderHomeRoom();
  });
  $('#homeRoomAdd').addEventListener('click', function () { addToCart(HW.id, { size: HW.size, frame: HW.frame, mat: HW.mat }, 1); });
  $('#homeRoomOpen').addEventListener('click', function () { openDetail(HW.id, { size: HW.size, frame: HW.frame, mat: HW.mat, wall: HW.wall, view: 'room' }); });

  /* ---------- 선물 ---------- */
  var GIFTS = [
    { tag: '집들이', title: '새 집 첫 벽에 걸 지도', text: '거실이나 현관에 어울리는 A3 액자 프린트와 엽서 세트. 받는 집 벽 색에 맞춰 액자를 고를 수 있습니다.', id: 'set-house', cta: '집들이 세트 보기' },
    { tag: '외국인 친구 선물', title: 'Korea on old maps', text: '서양 옛 지도 속 한국. 달력·엽서·포장지에 영어 원본 이야기 카드를 넣었습니다. 가볍고 접히지 않게 포장합니다.', id: 'set-foreign', cta: '선물 세트 보기' },
    { tag: '기업 기념품', title: '이름을 넣은 대량 선물', text: '행사 답례품, 해외 파트너 선물, 직원 기념품. 수량과 납기를 알려 주시면 견적을 드립니다.', b2b: true, cta: '기관 주문 견적' }
  ];
  $('#giftGrid').innerHTML = GIFTS.map(function (g) {
    var vis = g.b2b ? '<div class="setv corp"><span class="cb c1"></span><span class="cb c2"></span><span class="cb c3"></span><span class="cb-card">기관 이름 띠지 (시안)</span></div>' : setVisual(BY_ID[g.id]);
    var price = g.b2b ? '수량별 견적' : won(BY_ID[g.id].price) + ' <em>예시</em>';
    return '<article class="gift-card"><div class="gift-vis">' + vis + '</div><div class="gift-body"><span class="g-tag">' + g.tag + '</span>' +
      '<h3>' + g.title + '</h3><p>' + g.text + '</p><div class="g-foot"><b>' + price + '</b>' +
      (g.b2b ? '<a class="btn btn-sm btn-line" href="#b2b" data-b2b-pick="corp">' + g.cta + '</a>' : '<button type="button" class="btn btn-sm btn-navy" data-open="' + g.id + '">' + g.cta + '</button>') +
      '</div></div></article>';
  }).join('');

  /* ---------- 상품 상세 ---------- */
  var D = null;
  function openDetail(id, pre) {
    var p = BY_ID[id]; if (!p) return;
    pre = pre || {};
    D = { id: id, size: pre.size || 'A2', frame: pre.frame || 'oak', mat: pre.mat != null ? pre.mat : (pre.frame ? pre.frame !== 'none' : true),
      wall: pre.wall || 'beige', view: pre.view || 'photo', qty: 1, variant: p.variants ? p.variants[0].k : '' };
    if (pre.frame === 'none') D.mat = false;
    calMonth = 0;
    renderDetail();
    var sh = $('#detail'); sh.hidden = false; document.body.classList.add('locked');
    $('.sheet-panel', sh).scrollTop = 0;
    $('.x-btn', sh).focus({ preventScroll: true });
    history.replaceState(null, '', '#p-' + id);
  }
  function closeDetail() {
    $('#detail').hidden = true; document.body.classList.remove('locked'); D = null;
    history.replaceState(null, '', location.pathname + location.search);
  }
  function detailPrice(p) {
    if (p.type === 'print') return printPrice(D);
    if (p.variants) return p.variants.filter(function (v) { return v.k === D.variant; })[0].price;
    return p.price;
  }
  function originCard(p) {
    var o, rows = '';
    if (p.type === 'print') {
      o = p.origin;
      return '<section class="origin"><p class="o-eyebrow">이 그림의 원본</p>' +
        '<h4>' + esc(o.title) + '</h4>' +
        '<dl><dt>제작</dt><dd>' + esc(o.maker) + '</dd><dt>연도</dt><dd>' + esc(o.year) + '</dd>' +
        '<dt>원본 크기</dt><dd>' + esc(o.size) + (o.color ? ' · ' + esc(o.color) : '') + '</dd><dt>번호</dt><dd>' + esc(o.no) + '</dd></dl>' +
        '<blockquote' + (o.raw ? ' class="raw"' : '') + '>' + esc(o.story) + '</blockquote>' +
        (o.raw ? '<p class="o-note">소장 기록 원문 발췌. 우리말 이야기 카드는 제작 때 씁니다.</p>' : '') +
        '<a class="o-link" href="../001/index.html">원본은 TJKIM COLLECTION 소장 (영인본/원본) →</a></section>';
    }
    rows = p.sources.map(function (i, n) {
      var m = mapById(i);
      return '<li><img src="' + IMG + m.file + '" alt="" loading="lazy"><span>' + (p.kind === 'cal' ? '<b>' + (n + 1) + '월</b> ' : '') + esc(m.ko) + '<small>' + esc(m.maker) + ' · ' + esc(m.yearLabel) + '</small></span></li>';
    }).join('');
    var lead = p.kind === 'puzzle' ? firstSentence(mapById(3).desc, 150) : p.desc;
    return '<section class="origin"><p class="o-eyebrow">이 상품의 원본</p><p class="o-lead">' + esc(lead) + '</p>' +
      '<ul class="o-list' + (p.sources.length > 6 ? ' cols' : '') + '">' + rows + '</ul>' +
      '<a class="o-link" href="../001/index.html">원본은 TJKIM COLLECTION 소장 (영인본/원본) →</a></section>';
  }
  function renderDetail() {
    var p = BY_ID[D.id];
    var isPrint = p.type === 'print';
    var stage, controls = '', specs = '';
    if (isPrint) {
      stage = '<div class="d-tabs" role="tablist">' +
        '<button type="button" role="tab" class="d-tab' + (D.view === 'photo' ? ' on' : '') + '" data-view="photo" aria-selected="' + (D.view === 'photo') + '">액자 사진</button>' +
        '<button type="button" role="tab" class="d-tab' + (D.view === 'room' ? ' on' : '') + '" data-view="room" aria-selected="' + (D.view === 'room') + '">방 안 미리보기</button></div>' +
        (D.view === 'photo' ? '<div class="d-stage"><div class="d-frame">' + framed(p, D, 900) + '</div></div>'
          : '<div class="d-room">' + roomHTML(p, D) + '</div>' + chipGroup('벽 색', 'wall', Object.keys(WALLS).map(function (k) { return { v: k, label: WALLS[k], sw: true }; }), D.wall, 'walls'));
      controls = printControls(D, false);
      var s = SIZES[D.size];
      specs = '<ul class="specs"><li>지클레 프린트 · 면 판화지 · ' + s.label + ' (' + s.cm[0] + ' × ' + s.cm[1] + 'cm)</li>' +
        '<li>' + (D.frame === 'none' ? '액자 없이 프린트만 말아서 배송' : FRAMES[D.frame].label + ' 액자' + (D.mat ? ' · 흰 매트' : '')) + '</li>' +
        '<li>주문형 제작 — 주문을 받은 뒤 인쇄합니다</li>' +
        (p.line === 'extra' ? '<li class="warn">2차 후보: 지금 사진은 드라이브 미리보기용. 인쇄용 고해상 촬영 · 스캔 후 판매 시작 (예약 주문 예시)</li>' : '<li>tmecca 에서 판매해 온 영인본 16종 중 하나</li>') + '</ul>';
    } else {
      var vis = paperVisual(p, true);
      if (p.kind === 'cal') vis += '<div class="cal-nav"><button type="button" class="btn btn-sm btn-line" data-cal="-1" aria-label="이전 달">‹</button><span>' + (calMonth + 1) + '월 / 12</span><button type="button" class="btn btn-sm btn-line" data-cal="1" aria-label="다음 달">›</button></div>';
      stage = '<div class="d-stage paper-stage k-' + (p.kind || p.type) + '">' + vis + '</div>';
      if (p.variants) controls = chipGroup('종류', 'variant', p.variants.map(function (v) { return { v: v.k, label: v.label, sub: won(v.price) }; }), D.variant);
      specs = '<ul class="specs">' + (p.contents ? p.contents.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') : '<li>' + esc(p.desc) + '</li>') +
        (p.kind === 'post' ? '<li>엽서 8장 · 원본 지도에서 부분 확대</li>' : '') +
        (p.kind === 'cal' ? '<li>2027년 1월 ~ 12월 · 한국 관련 옛 지도 12점</li><li>엽서 세트와 함께 사면 10% 묶음 할인 (예시)</li>' : '') +
        (p.kind === 'puzzle' ? '<li>1000조각 · 원본 지도 그림 그대로</li>' : '') +
        '</ul>';
    }
    var price = detailPrice(p);
    $('#detailBody').innerHTML =
      '<div class="d-grid"><div class="d-left">' + stage + '</div>' +
      '<div class="d-right">' +
      '<div class="d-badges"><span class="badge badge-terra">' + kindLabel(p) + '</span>' + (p.line === 'replica' ? '<span class="badge">영인본 16종</span>' : p.line === 'extra' ? '<span class="badge">2차 후보</span>' : '') + '</div>' +
      '<h2 id="dTitle">' + esc(p.name) + (isPrint ? ' <span class="d-rep">— 복제 아트프린트</span>' : '') + '</h2>' +
      '<p class="d-sub">' + esc(isPrint ? (p.latin ? p.latin + ' · ' : '') + p.maker + ', ' + p.year : p.latin) + '</p>' +
      '<p class="d-price"><b>' + won(price * D.qty) + '</b> <em>예시 가격</em>' + (D.qty > 1 ? '<small>' + won(price) + ' × ' + D.qty + '</small>' : '') + '</p>' +
      controls +
      '<div class="d-buy"><div class="qty"><button type="button" data-qty="-1" aria-label="수량 줄이기">−</button><span>' + D.qty + '</span><button type="button" data-qty="1" aria-label="수량 늘리기">+</button></div>' +
      '<button type="button" class="btn btn-navy btn-grow" data-add-detail>장바구니 담기</button></div>' +
      specs + originCard(p) +
      '<p class="d-fine">이 상품은 원본이 아닌 <b>복제품</b>입니다. 진품은 <a href="../005/index.html">진품 입문 상점(005)</a>에서.</p>' +
      '</div></div>';
  }
  $('#detail').addEventListener('click', function (e) {
    if (!D) return;
    var t = e.target, p = BY_ID[D.id];
    var ob = t.closest('.opt-btn');
    if (ob && !ob.disabled) { applyOpt(D, ob.dataset.k, ob.dataset.v); if (ob.dataset.k === 'wall') D.view = 'room'; renderDetail(); return; }
    var tab = t.closest('.d-tab'); if (tab) { D.view = tab.dataset.view; renderDetail(); return; }
    var q = t.closest('[data-qty]'); if (q) { D.qty = Math.max(1, Math.min(20, D.qty + (+q.dataset.qty))); renderDetail(); return; }
    var cn = t.closest('[data-cal]'); if (cn) { calMonth = (calMonth + (+cn.dataset.cal) + 12) % 12; renderDetail(); return; }
    if (t.closest('[data-add-detail]')) {
      var opts = p.type === 'print' ? { size: D.size, frame: D.frame, mat: D.frame !== 'none' && D.mat } : (p.variants ? { variant: D.variant } : {});
      addToCart(p.id, opts, D.qty);
      return;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('#cart').hidden) closeCart(); else if (!$('#detail').hidden) closeDetail();
  });

  /* ---------- 장바구니 ---------- */
  var CART = [];
  var step = 'cart', lastOrder = null;
  function lineKey(id, o) { return id + '|' + JSON.stringify(o); }
  function unitPrice(l) {
    var p = BY_ID[l.id];
    if (p.type === 'print') return printPrice(l.opts);
    if (p.variants) return p.variants.filter(function (v) { return v.k === l.opts.variant; })[0].price;
    return p.price;
  }
  function optText(l) {
    var p = BY_ID[l.id], o = l.opts;
    if (p.type === 'print') return o.size + ' · ' + FRAMES[o.frame].label + (o.frame !== 'none' ? (o.mat ? ' · 매트' : ' · 매트 없음') : '');
    if (p.variants) return p.variants.filter(function (v) { return v.k === o.variant; })[0].label;
    return '';
  }
  function totals() {
    var sub = 0, postSum = 0, calSum = 0;
    CART.forEach(function (l) {
      var s = unitPrice(l) * l.qty, p = BY_ID[l.id]; sub += s;
      if (p.kind === 'post') postSum += s;
      if (p.kind === 'cal') calSum += s;
    });
    var disc = postSum && calSum ? Math.round((postSum + calSum) * 0.1 / 100) * 100 : 0;
    var ship = sub === 0 || sub - disc >= 50000 ? 0 : 3000;
    return { sub: sub, disc: disc, ship: ship, total: sub - disc + ship, count: CART.reduce(function (a, l) { return a + l.qty; }, 0) };
  }
  function addToCart(id, opts, qty) {
    var k = lineKey(id, opts);
    var l = CART.filter(function (x) { return x.key === k; })[0];
    if (l) l.qty += qty; else CART.push({ key: k, id: id, opts: opts, qty: qty });
    step = 'cart';
    updateCount(true);
    toast('장바구니에 담았습니다 · ' + BY_ID[id].name);
    renderCart();
  }
  function updateCount(bump) {
    var n = totals().count, el = $('[data-cart-count]');
    el.textContent = n;
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function thumbOf(p, o) {
    if (p.type === 'print') return '<span class="ct-thumb">' + framed(p, { frame: o.frame, mat: o.mat }, 200) + '</span>';
    var src = M(p.sources[0]);
    return '<span class="ct-thumb paper" style="background-image:url(\'' + src + '\')"></span>';
  }
  function renderCart() {
    var body = $('#cartBody'), t = totals();
    if (step === 'done' && lastOrder) {
      $('#cartTitle').textContent = '주문 완료';
      body.innerHTML = '<div class="done"><div class="done-mark">✓</div><h4>주문이 접수되었습니다</h4>' +
        '<p>주문 번호 <b>' + lastOrder.no + '</b></p><p class="muted">' + esc(lastOrder.name) + ' 님 · ' + lastOrder.count + '개 상품 · 결제 예정 ' + won(lastOrder.total) + ' (예시)</p>' +
        '<ul class="done-list">' + lastOrder.lines.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<p class="muted small">프린트는 주문형 제작이라 인쇄 후 발송합니다. 샘플 화면이라 실제 주문·결제는 되지 않았습니다.</p>' +
        '<button type="button" class="btn btn-navy btn-block" data-close-cart>계속 둘러보기</button></div>';
      return;
    }
    if (!CART.length) {
      $('#cartTitle').textContent = '장바구니';
      body.innerHTML = '<div class="empty-cart"><p>장바구니가 비어 있습니다.</p><p class="muted">300년 된 지도 한 장, 엽서 한 묶음부터 시작해 보세요.</p><a class="btn btn-line" href="#shop" data-close-cart>상품 보러 가기</a></div>';
      return;
    }
    var lines = CART.map(function (l, i) {
      var p = BY_ID[l.id];
      return '<li class="ct-line">' + thumbOf(p, l.opts) + '<div class="ct-info"><span class="kind">' + kindLabel(p) + '</span><b>' + esc(p.name) + '</b><small>' + esc(optText(l)) + '</small>' +
        (step === 'cart' ? '<div class="qty sm"><button type="button" data-cq="' + i + '" data-d="-1" aria-label="줄이기">−</button><span>' + l.qty + '</span><button type="button" data-cq="' + i + '" data-d="1" aria-label="늘리기">+</button></div>' : '<small>수량 ' + l.qty + '</small>') +
        '</div><div class="ct-price">' + won(unitPrice(l) * l.qty) + (step === 'cart' ? '<button type="button" class="ct-del" data-del="' + i + '">삭제</button>' : '') + '</div></li>';
    }).join('');
    var sums = '<dl class="sums"><dt>상품 합계</dt><dd>' + won(t.sub) + '</dd>' +
      (t.disc ? '<dt class="disc">묶음 할인 (엽서 + 달력 10%)</dt><dd class="disc">−' + won(t.disc) + '</dd>' : '') +
      '<dt>배송비</dt><dd>' + (t.ship ? won(t.ship) : '무료') + '</dd>' +
      '<dt class="tot">합계 <em>예시</em></dt><dd class="tot">' + won(t.total) + '</dd></dl>' +
      (!t.disc && CART.some(function (l) { return BY_ID[l.id].kind === 'post' || BY_ID[l.id].kind === 'cal'; }) ? '<p class="hint">엽서 세트와 달력을 함께 담으면 10% 묶음 할인 (예시)</p>' : '') +
      (t.ship ? '<p class="hint">5만 원 이상 무료 배송 (예시)</p>' : '');
    if (step === 'cart') {
      $('#cartTitle').textContent = '장바구니 (' + t.count + ')';
      body.innerHTML = '<ul class="ct-list">' + lines + '</ul>' + sums +
        '<p class="rep-note">담긴 상품은 모두 복제품(아트프린트·굿즈)입니다.</p>' +
        '<button type="button" class="btn btn-terra btn-block" data-checkout>주문하기</button>';
    } else {
      $('#cartTitle').textContent = '주문 정보';
      body.innerHTML = '<form class="co-form" id="coForm" novalidate>' +
        '<label>받는 분<input name="name" required autocomplete="name" placeholder="이름"></label>' +
        '<label>연락처<input name="phone" required inputmode="tel" placeholder="010-0000-0000"></label>' +
        '<label>주소<input name="addr" required placeholder="배송 받을 주소"></label>' +
        '<fieldset class="pay"><legend>결제 방법 (모의)</legend>' +
        '<label><input type="radio" name="pay" value="card" checked> 카드</label><label><input type="radio" name="pay" value="bank"> 계좌 이체</label><label><input type="radio" name="pay" value="naver"> 간편 결제</label></fieldset>' +
        '<label class="check"><input type="checkbox" name="gift"> 선물 포장 + 원본 이야기 카드 (무료 · 예시)</label>' +
        '<details class="co-sum"><summary>주문 상품 ' + t.count + '개</summary><ul class="ct-list">' + lines + '</ul></details>' + sums +
        '<button type="submit" class="btn btn-terra btn-block">' + won(t.total) + ' 결제하기 (모의)</button>' +
        '<button type="button" class="btn btn-line btn-block" data-back>장바구니로 돌아가기</button></form>';
    }
  }
  $('#cartBody').addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('[data-cq]'))) { var l = CART[+b.dataset.cq]; l.qty = Math.max(1, l.qty + (+b.dataset.d)); renderCart(); updateCount(); return; }
    if ((b = t.closest('[data-del]'))) { CART.splice(+b.dataset.del, 1); renderCart(); updateCount(); return; }
    if (t.closest('[data-checkout]')) { step = 'checkout'; renderCart(); var f = $('#coForm input'); if (f) f.focus(); return; }
    if (t.closest('[data-back]')) { step = 'cart'; renderCart(); return; }
  });
  $('#cartBody').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, ok = true;
    $$('input[required]', f).forEach(function (i) { var bad = !i.value.trim(); i.classList.toggle('bad', bad); if (bad) ok = false; });
    if (!ok) { toast('받는 분 · 연락처 · 주소를 적어 주세요'); return; }
    var t = totals();
    lastOrder = {
      no: 'P' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + String(Math.floor(Math.random() * 9000) + 1000),
      name: f.name.value.trim(), count: t.count, total: t.total,
      lines: CART.map(function (l) { return '복제품 · ' + BY_ID[l.id].name + (optText(l) ? ' (' + optText(l) + ')' : '') + ' × ' + l.qty; })
    };
    CART = []; step = 'done'; updateCount(); renderCart();
  });
  function openCart() {
    if (step === 'done') step = CART.length ? 'cart' : 'done';
    if (step === 'done' && !lastOrder) step = 'cart';
    renderCart(); $('#cart').hidden = false; document.body.classList.add('locked');
    setTimeout(function () { $('#cart').classList.add('open'); }, 10);
  }
  function closeCart() {
    $('#cart').classList.remove('open');
    if (step === 'done') { step = 'cart'; lastOrder = null; }
    setTimeout(function () { $('#cart').hidden = true; if ($('#detail').hidden) document.body.classList.remove('locked'); }, 220);
  }
  renderCart();

  var toastT;
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  /* ---------- 기관 주문 ---------- */
  var B2B = [
    { k: 'souvenir', label: '박물관 기념품 세트 (엽서 + 책갈피 + 스티커)', unit: 6500, min: 100 },
    { k: 'post', label: '엽서 8장 세트', unit: 7000, min: 100 },
    { k: 'cal', label: '열두 달의 코레아 달력 (벽걸이)', unit: 16000, min: 50 },
    { k: 'corp', label: '기업 기념품 · A3 액자 프린트 (오크)', unit: 62000, min: 50 },
    { k: 'wrap', label: '지도 포장지 (5장 묶음)', unit: 4000, min: 200 }
  ];
  $('#b2bProduct').innerHTML = B2B.map(function (b) { return '<option value="' + b.k + '">' + b.label + '</option>'; }).join('');
  $('#souvenirSet').innerHTML = '<div class="sv-items">' +
    '<span class="sv-post" style="background-image:url(\'' + M(9) + '\')"></span>' +
    '<span class="sv-post s2" style="background-image:url(\'' + M(3) + '\');background-position:50% 70%"></span>' +
    '<span class="sv-mark" style="background-image:url(\'' + M(14) + '\')"><i></i></span>' +
    '<span class="sv-sticker" style="background-image:url(\'' + M(15) + '\')"></span>' +
    '<span class="sv-sticker t2" style="background-image:url(\'' + M(12) + '\')"></span></div>' +
    '<p class="sv-cap">박물관 숍 납품용 기념품 세트 · 엽서 + 책갈피 + 스티커 <em>(도매 · 시안)</em></p>';
  var bf = $('#b2bForm');
  var today = new Date(2026, 11, 12);
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  bf.due.min = ymd(addDays(today, 7));
  bf.due.value = ymd(addDays(today, 35));
  function estimate() {
    var b = B2B.filter(function (x) { return x.k === bf.product.value; })[0];
    var q = Math.max(0, parseInt(bf.qty.value, 10) || 0);
    var rate = q >= 1000 ? 0.8 : q >= 300 ? 0.9 : 1;
    var unit = Math.round(b.unit * rate / 10) * 10;
    var due = bf.due.value ? new Date(bf.due.value + 'T00:00') : null;
    var days = due ? Math.round((due - today) / 86400000) : null;
    return { b: b, q: q, unit: unit, total: unit * q, rate: rate, days: days };
  }
  function renderEst() {
    var e = estimate();
    var warn = '';
    if (e.q < e.b.min) warn += '<p class="warn">이 상품의 최소 수량은 ' + e.b.min + '개입니다 (예시).</p>';
    if (e.days != null && e.days < 21) warn += '<p class="warn">납기까지 ' + Math.max(e.days, 0) + '일 — 3주 미만은 일정 협의가 필요합니다 (예시).</p>';
    $('#b2bEst').innerHTML = '<div class="est-row"><span>예상 단가</span><b>' + won(e.unit) + '</b></div>' +
      '<div class="est-row"><span>수량 할인</span><b>' + (e.rate < 1 ? Math.round((1 - e.rate) * 100) + '% (' + (e.rate === 0.8 ? '1,000개 이상' : '300개 이상') + ')' : '없음 (300개부터)') + '</b></div>' +
      '<div class="est-row tot"><span>예상 합계 <em>예시 · 부가세 별도</em></span><b>' + won(e.total) + '</b></div>' + warn;
  }
  bf.addEventListener('input', renderEst);
  bf.addEventListener('change', renderEst);
  renderEst();
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-b2b-pick]');
    if (a) { bf.product.value = a.dataset.b2bPick; renderEst(); }
  });
  bf.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    $$('[required]', bf).forEach(function (i) { var bad = !String(i.value).trim(); i.classList.toggle('bad', bad); if (bad) ok = false; });
    var est = estimate();
    if (est.q < 1) { bf.qty.classList.add('bad'); ok = false; }
    if (!ok) { toast('기관 이름 · 담당자 · 연락처 · 수량 · 납기를 적어 주세요'); return; }
    var no = 'Q-' + ymd(today).replace(/-/g, '') + '-' + String(Math.floor(Math.random() * 900) + 100);
    var box = document.createElement('div');
    box.className = 'b2b-done';
    box.innerHTML = '<div class="done-mark">✓</div><h3>견적 요청이 접수되었습니다</h3><p>접수 번호 <b>' + no + '</b></p>' +
      '<dl><dt>기관</dt><dd>' + esc(bf.org.value) + ' · ' + esc(bf.name.value) + '</dd><dt>상품</dt><dd>' + esc(est.b.label) + '</dd>' +
      '<dt>수량</dt><dd>' + est.q.toLocaleString('ko-KR') + '개</dd><dt>납기</dt><dd>' + esc(bf.due.value) + '</dd>' +
      '<dt>예상 합계</dt><dd>' + won(est.total) + ' <em>예시 · 부가세 별도</em></dd></dl>' +
      '<p class="muted small">담당자가 샘플 · 일정 · 최종 견적을 연락드립니다 (모의). 실제로 전송되지 않았습니다.</p>' +
      '<button type="button" class="btn btn-line" id="b2bAgain">다른 견적 요청</button>';
    bf.hidden = true; bf.parentNode.appendChild(box);
    $('#b2bAgain').addEventListener('click', function () { box.remove(); bf.hidden = false; });
  });

  /* ---------- 드라이브 사진 실패 처리 ---------- */
  if (hasPhoto) {
    TJPhoto.onMissing = function (img) {
      var a = img.closest('.art-img');
      if (a) a.classList.add('no-photo');
      img.remove();
    };
  }

  /* 주소로 상세 열기 (#p-r9) */
  if (/^#p-/.test(location.hash)) openDetail(decodeURIComponent(location.hash.slice(3)));
})();
