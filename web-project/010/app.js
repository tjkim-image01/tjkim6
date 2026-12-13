/* 기획안 010 · TJKIM 월간 경매 — 샘플.
   모든 경매 동작(시계·응찰자·현재가·낙찰)은 이 브라우저 안에서만 도는 시뮬레이션이다.
   네트워크 요청 없음 (사진만 드라이브/영인본 이미지). */
(function () {
  'use strict';

  /* ───────── 도구 ───────── */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) {
    var a = typeof seed === 'string' ? hash(seed) : seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function won(n) { return '₩' + Math.round(n).toLocaleString('ko-KR'); }
  function parseWon(s) { var n = parseInt(String(s).replace(/[^\d]/g, ''), 10); return isNaN(n) ? 0 : n; }

  /* ───────── 경매 규칙 (기획서 4장) ───────── */
  function inc(p) { return p < 100000 ? 5000 : p < 1000000 ? 20000 : 50000; }
  function roundStep(x) { var s = inc(x); return Math.max(s, Math.round(x / s) * s); }
  var START = { A: 10000, B: 50000, C: 200000, D: 800000 };
  var CAT = { MAP: '지도', PRINT: '판화', BOOK: '책', OBJECT: '물건' };
  var PREMIUM = 0.15;
  var SOFT = 2 * 60000;                       // 막판 연장: 마감 2분 전 응찰 → 2분 연장
  var CLOSE0 = Date.UTC(2026, 11, 27, 12, 0, 0); // 2026-12-27(일) 21:00 KST, 마지막 일요일
  var OPEN = CLOSE0 - 10 * 86400000;           // 공개 후 10일간 응찰
  var HOUR = 3600000;

  var MODES = {
    normal: { off: ((3 * 24 + 14) * 3600 + 22 * 60 + 5) * 1000, gap: [35, 70], first: [8, 14] },
    hour: { off: 58 * 60000, gap: [20, 40], first: [4, 8] },
    end: { off: 75 * 1000, gap: [20, 40], first: [5, 9] }
  };

  /* KST 날짜 표시 (브라우저 시간대와 무관) */
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function kst(ts) { var d = new Date(ts + 9 * HOUR); return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: WD[d.getUTCDay()], h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() }; }
  function fmtHM(ts) { var k = kst(ts); return pad(k.h) + ':' + pad(k.mi); }
  function fmtHMS(ts) { var k = kst(ts); return pad(k.h) + ':' + pad(k.mi) + ':' + pad(k.s); }
  function fmtDay(ts) { var k = kst(ts); return k.mo + '월 ' + k.d + '일(' + k.wd + ')'; }
  function fmtStamp(ts) { var k = kst(ts); return k.mo + '/' + pad(k.d) + ' ' + pad(k.h) + ':' + pad(k.mi) + ':' + pad(k.s); }
  function fmtLeft(ms, long) {
    if (ms <= 0) return '마감';
    var s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    if (d > 0) return d + '일 ' + pad(h) + ':' + pad(m) + ':' + pad(ss);
    if (h > 0 || long) return pad(h) + ':' + pad(m) + ':' + pad(ss);
    return pad(m) + ':' + pad(ss);
  }

  /* ───────── 물건 고르기 (결정적) ───────── */
  var ITEMS = (window.TJ_PHOTO_ITEMS || []).filter(function (x) { return x && x.title && START[x.tier] && x.img && x.img.length; });
  function keyOf(t) { return String(t).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9가-힣]/g, '').slice(0, 16); }
  function cmpSeed(salt) { return function (a, b) { return (b.kor - a.kor) || (hash(a.no + salt) - hash(b.no + salt)); }; }

  var used = {}, usedKey = {};
  function take(it) { used[it.no] = 1; usedKey[keyOf(it.title)] = 1; return it; }
  function free(it) { return !used[it.no] && !usedKey[keyOf(it.title)]; }

  function pickLots() {
    var out = [];
    var quota = [['MAP', 10], ['PRINT', 8], ['BOOK', 7], ['OBJECT', 5]];
    var pattern = ['C', 'B', 'D', 'A', 'C', 'B', 'C', 'A', 'B', 'D'];
    // 대표작: 한국 관련 · 사진 많은 D 가격대 지도
    var feat = ITEMS.filter(function (x) { return x.cat === 'MAP' && x.tier === 'D' && x.kor && x.nimg >= 3 && x.title.length < 110; })
      .sort(function (a, b) { return (b.nimg - a.nimg) || (hash(a.no + 'f') - hash(b.no + 'f')); })[0];
    if (feat) take(feat);
    quota.forEach(function (q) {
      var cat = q[0], n = q[1] - (feat && cat === 'MAP' ? 1 : 0), got = 0, k = 0;
      var c = ITEMS.filter(function (x) { return x.cat === cat && x.nimg >= 2 && x.title.length < 140; }).sort(cmpSeed('010'));
      while (got < n && k < 300) {
        var tier = pattern[k++ % pattern.length];
        var it = c.find(function (x) { return x.tier === tier && free(x); }) || c.find(free);
        if (!it) break;
        out.push(take(it)); got++;
      }
    });
    out.sort(function (a, b) { return hash(a.no + 'order') - hash(b.no + 'order'); });
    if (feat) out.push(feat);           // 대표작은 마지막 LOT (가장 늦게 마감)
    return out.slice(0, 30);
  }
  var LOT_ITEMS = pickLots();
  var FEAT = LOT_ITEMS.length - 1;

  /* ───────── 상태 ───────── */
  var LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('');
  var mode = 'normal', simBase = 0, perfBase = 0, lots = [], fakeTimer = null, epoch = 0;
  function now() { return simBase + (performance.now() - perfBase); }

  function loadJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 불가 무시 */ } }
  var watch = loadJSON('tj010-watch', []);

  function initState(m) {
    mode = MODES[m] ? m : 'normal';
    epoch++;
    var t0 = CLOSE0 - MODES[mode].off;
    simBase = t0; perfBase = performance.now();
    lots = LOT_ITEMS.map(function (it, i) {
      var r = rng(it.no + '|lot');
      var start = START[it.tier];
      var reserve = r() < 0.38 ? roundStep(start * (1.5 + r() * 1.5)) : 0;
      var ceiling = roundStep(start * (2 + r() * 5));
      var nb = Math.floor(Math.pow(r(), 1.3) * 13);
      if (i === FEAT) nb = Math.max(nb, 12);
      var times = []; for (var k = 0; k < nb; k++) times.push(OPEN + r() * (t0 - OPEN - 90000));
      times.sort(function (a, b) { return a - b; });
      var bids = [], price = 0, last = null, pool = [];
      for (k = 0; k < nb; k++) {
        var amt = k === 0 ? start : price + inc(price) * (r() < 0.22 ? 2 : 1);
        if (amt > ceiling * 0.82 && k > 0) break;
        var who;
        if (pool.length < 2 || r() < 0.35) { who = LETTERS[pool.length % LETTERS.length]; pool.push(who); }
        else { do { who = pool[Math.floor(r() * pool.length)]; } while (who === last && pool.length > 1); }
        bids.push({ who: who, amount: amt, t: times[k], auto: r() < 0.25 });
        price = amt; last = who;
      }
      var end = CLOSE0 + i * 60000;
      return {
        i: i, n: i + 1, no: pad(i + 1), item: it, start: start, reserve: reserve, ceiling: ceiling,
        bids: bids, current: price || 0, leader: last, pool: pool,
        baseEnd: end, endsAt: end, ext: 0, closed: false, result: null, myMax: 0
      };
    });
  }

  function hasBids(l) { return l.bids.length > 0; }
  function shown(l) { return hasBids(l) ? l.current : l.start; }
  function nextMin(l) { return hasBids(l) ? l.current + inc(l.current) : l.start; }
  function reserveMet(l) { return !l.reserve || (hasBids(l) && l.current >= l.reserve); }
  function iBid(l) { return l.bids.some(function (b) { return b.who === 'ME'; }); }
  function myState(l) {
    if (!iBid(l)) return null;
    if (l.closed) return l.leader === 'ME' ? (reserveMet(l) ? 'won' : 'unmet') : 'lost';
    return l.leader === 'ME' ? 'leading' : 'outbid';
  }
  var MY_LABEL = { leading: '최고 응찰 중', outbid: '밀렸어요', won: '낙찰받았어요', lost: '낙찰 실패', unmet: '최저가 미달 · 유찰' };
  function isWatched(l) { return watch.indexOf(l.item.no) >= 0; }

  /* ───────── 응찰 ───────── */
  function placeBid(l, who, amount, auto) {
    if (l.closed) return false;
    var t = now(), prevLeader = l.leader;
    l.bids.push({ who: who, amount: amount, t: t, auto: !!auto });
    l.current = amount; l.leader = who;
    if (who !== 'ME' && l.pool.indexOf(who) < 0) l.pool.push(who);
    var extended = false;
    if (l.endsAt - t < SOFT) { l.endsAt = t + SOFT; l.ext++; extended = true; }
    updateLot(l, true);
    if (extended) {
      flashExt(l);
      if (who === 'ME' || isWatched(l) || iBid(l) || route.view === 'lot' && route.lot === l.i)
        toast('LOT ' + l.no + ' 마감 2분 전 응찰 → <b>' + fmtHMS(l.endsAt) + '까지 연장</b>', 'ext', l);
    }
    if (who !== 'ME' && prevLeader === 'ME') {
      var need = amount + inc(amount), ep = epoch;
      if (l.myMax >= need) {
        setTimeout(function () {
          if (ep !== epoch || l.closed || l.leader === 'ME') return;
          var n2 = l.current + inc(l.current);
          if (l.myMax >= n2) { placeBid(l, 'ME', n2, true); toast('LOT ' + l.no + ' 자동 응찰 → <b>' + won(n2) + '</b> (최고가 ' + won(l.myMax) + '까지)', 'auto', l); }
          else outbidToast(l);
        }, 900);
      } else outbidToast(l);
    }
    refreshMy();
    return true;
  }
  function outbidToast(l) { toast('LOT ' + l.no + ' · <b>밀렸어요</b> — 현재가 ' + won(l.current), 'out', l); }

  function competitorBid(l) {
    var nm = nextMin(l);
    if (l.closed || nm > l.ceiling) return false;
    var amt = nm + (Math.random() < 0.18 && nm + inc(nm) <= l.ceiling ? inc(nm) : 0);
    var cands = l.pool.filter(function (w) { return w !== l.leader; });
    var who = (cands.length && Math.random() < 0.7) ? cands[Math.floor(Math.random() * cands.length)] : LETTERS[l.pool.length % LETTERS.length];
    placeBid(l, who, amt, Math.random() < 0.3);
    return true;
  }

  function pickTarget() {
    var t = now();
    var open = lots.filter(function (l) { return !l.closed && nextMin(l) <= l.ceiling && l.endsAt > t + 3000; });
    if (!open.length) return null;
    var r = Math.random();
    if (mode !== 'normal' && r < 0.5) {
      var soon = open.slice().sort(function (a, b) { return a.endsAt - b.endsAt; });
      // 막판 연장 확인용: 마감 임박 물건을 노리되, 다른 응찰자끼리는 2회까지만 연장시켜 마감도 보이게 한다
      var hot = soon.filter(function (l) { return l.endsAt - t < 150000 && l.ext < 2; });
      if (hot.length) return hot[0];
      var calm = open.filter(function (l) { return l.endsAt - t > SOFT; });
      if (calm.length) return calm[Math.floor(Math.random() * calm.length)];
    }
    var mine = open.filter(function (l) { return l.leader === 'ME'; });
    if (mine.length && r < 0.8) return mine[Math.floor(Math.random() * mine.length)];
    return open[Math.floor(Math.random() * open.length)];
  }
  function scheduleFake(first) {
    clearTimeout(fakeTimer);
    var g = first ? MODES[mode].first : MODES[mode].gap;
    fakeTimer = setTimeout(function () {
      var l = pickTarget(); if (l) competitorBid(l);
      scheduleFake(false);
    }, (g[0] + Math.random() * (g[1] - g[0])) * 1000);
  }

  /* ───────── 사진 / 이름표 카드 ───────── */
  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var ph = img.closest('.ph'); if (ph) ph.classList.add('no-photo');
      var th = img.closest('.thumb'); if (th) { th.hidden = true; var row = th.parentNode; if (row && !$$('.thumb:not([hidden])', row).length) row.classList.add('all-missing'); }
    };
  }
  function yearOf(it) { return it.year ? String(it.year) : ''; }
  function makerOf(it) { var m = String(it.maker || '').replace(/\s+/g, ' ').trim(); return m.length > 70 ? m.slice(0, 68) + '…' : m; }
  function photo(it, o) {
    o = o || {};
    var id = it.img[o.idx || 0];
    var lot = o.lot != null ? o.lot : '';
    var img = '';
    if (id && window.TJPhoto) img = TJPhoto.tag(id, { w: o.w || 480, alt: it.title, cls: 'ph-img', eager: o.eager });
    return '<div class="ph ph--' + (o.size || 'card') + (o.dark ? ' ph--dark' : '') + '">' +
      '<div class="tcard" aria-hidden="true">' +
        (lot !== '' ? '<span class="tc-lot">LOT</span><span class="tc-no">' + esc(lot) + '</span>' : '') +
        '<span class="tc-rule"></span>' +
        '<span class="tc-cat">' + esc(CAT[it.cat] || it.cat) + (yearOf(it) ? ' · ' + esc(yearOf(it)) : '') + '</span>' +
        '<span class="tc-title">' + esc(it.title) + '</span>' +
        (makerOf(it) ? '<span class="tc-maker">' + esc(makerOf(it)) + '</span>' : '') +
        '<span class="tc-mark">TJKIM COLLECTION</span>' +
      '</div>' + img + '</div>';
  }

  /* ───────── 동적 조각 ───────── */
  function cdClass(l, t) {
    if (l.closed) return 'is-closed';
    var left = l.endsAt - t;
    return left < SOFT ? 'is-final' : left < HOUR ? 'is-hot' : '';
  }
  function resultHTML(l) {
    if (l.result === 'sold') return '<span class="chip chip--gold">낙찰 ' + won(l.current) + '</span>';
    if (l.result === 'unmet') return '<span class="chip chip--mute">유찰 · 최저가 미달</span>';
    return '<span class="chip chip--mute">유찰 · 응찰 없음</span>';
  }
  function reserveChip(l) {
    if (!l.reserve) return '';
    return reserveMet(l) ? '<span class="chip chip--line">최저가 도달</span>' : '<span class="chip chip--warn">최저가 미달</span>';
  }
  function myChip(l) {
    var s = myState(l); if (!s) return '';
    return '<span class="chip chip--me chip--' + s + '">' + MY_LABEL[s] + '</span>';
  }

  var DYN = {
    card: function (l) {
      var t = now();
      if (l.closed) {
        return '<div class="lc-price"><span class="lc-k">' + (l.result === 'sold' ? '낙찰가' : '최종가') + '</span>' +
          '<span class="lc-v mono' + (l.result === 'sold' ? ' gold' : '') + '" data-flash>' + won(shown(l)) + '</span></div>' +
          '<div class="lc-meta">' + resultHTML(l) + myChip(l) + '</div>' +
          '<div class="lc-close"><span>' + fmtHM(l.endsAt) + ' 마감됨</span></div>';
      }
      return '<div class="lc-price"><span class="lc-k">' + (hasBids(l) ? '현재가' : '시작가 예시') + '</span>' +
        '<span class="lc-v mono" data-flash>' + won(shown(l)) + '</span></div>' +
        '<div class="lc-meta"><span class="lc-bids">응찰 <b class="mono">' + l.bids.length + '</b></span>' + reserveChip(l) + myChip(l) + '</div>' +
        '<div class="lc-close ' + cdClass(l, t) + '"><span>' + (l.ext ? '<s>' + fmtHM(l.baseEnd) + '</s> ' : '') + fmtDay(l.endsAt).replace(/^\d+월 /, '') + ' ' + fmtHM(l.endsAt) + ' 마감</span>' +
        '<span class="cd mono" data-cd="' + l.i + '">' + fmtLeft(l.endsAt - t) + '</span></div>';
    },
    pricebox: function (l) {
      var t = now(), left = l.endsAt - t;
      var head = l.closed
        ? '<div class="pb-row"><span class="pb-k">' + (l.result === 'sold' ? '낙찰가' : '최종가') + '</span>' + resultHTML(l) + '</div>'
        : '<div class="pb-row"><span class="pb-k">' + (hasBids(l) ? '현재가' : '시작가 예시') + '</span>' + reserveChip(l) + '</div>';
      return head +
        '<div class="pb-price mono' + (l.result === 'sold' ? ' gold' : '') + '" data-flash>' + won(shown(l)) + '</div>' +
        '<dl class="pb-facts">' +
          '<div><dt>시작가 예시</dt><dd class="mono">' + won(l.start) + '</dd></div>' +
          '<div><dt>응찰</dt><dd class="mono">' + l.bids.length + '건 · ' + l.pool.length + '명</dd></div>' +
          '<div><dt>호가 단위</dt><dd class="mono">' + won(inc(shown(l))) + '</dd></div>' +
        '</dl>' +
        '<div class="pb-close ' + cdClass(l, t) + '">' +
          '<div><span class="pb-k">' + (l.closed ? '마감' : '마감까지') + '</span>' +
          '<span class="pb-cd mono" data-cd="' + l.i + '" data-long="1">' + (l.closed ? '마감됨' : fmtLeft(left, true)) + '</span></div>' +
          '<div class="pb-when">' + fmtDay(l.endsAt) + ' <b class="mono">' + fmtHMS(l.endsAt).slice(0, 5) + '</b> KST' +
            (l.ext ? '<span class="ext-badge">막판 연장 ' + l.ext + '회 · 원래 ' + fmtHM(l.baseEnd) + '</span>' : '') + '</div>' +
        '</div>';
    },
    mystatus: function (l) {
      var s = myState(l);
      if (!s) return l.closed ? '' : '<p class="ms ms--none">아직 응찰하지 않았어요. 아래에서 금액을 넣거나 자동 응찰 최고가를 걸어 두세요.</p>';
      var extra = '';
      if (s === 'leading') extra = l.myMax > l.current ? ' · 자동 응찰 최고가 <b class="mono">' + won(l.myMax) + '</b>까지 대신 올려요' : '';
      if (s === 'leading' && !reserveMet(l)) extra += ' · 아직 최저가 미달';
      if (s === 'outbid') extra = ' · 다시 응찰하려면 <b class="mono">' + won(nextMin(l)) + '</b> 이상';
      if (s === 'won') extra = ' · 결제 예정 ' + won(l.current * (1 + PREMIUM)) + ' (수수료 15% 예시 포함, 7일 안 결제 — 시뮬레이션)';
      return '<p class="ms ms--' + s + '"><b>' + MY_LABEL[s] + '</b>' + extra + '</p>';
    },
    hint: function (l) {
      if (l.closed) return '이 물건은 마감되었어요.';
      var nm = nextMin(l);
      return '최소 응찰가 <b class="mono">' + won(nm) + '</b>' + (hasBids(l) ? ' (현재가 + 호가 ' + won(inc(l.current)) + ')' : ' (시작가)') +
        ' · 낙찰 시 수수료 15%(예시) 포함 약 <span class="mono">' + won(nm * (1 + PREMIUM)) + '</span>';
    },
    history: function (l) {
      if (!l.bids.length) return '<p class="empty">아직 응찰이 없어요. 시작가 ' + won(l.start) + '부터 응찰할 수 있어요.</p>';
      var rows = l.bids.slice().reverse().map(function (b, k) {
        var me = b.who === 'ME';
        return '<tr class="' + (k === 0 ? 'is-top ' : '') + (me ? 'is-me' : '') + '"><td>' + (me ? '나' : '응찰자 ' + b.who) + (b.auto ? ' <span class="auto">자동</span>' : '') + '</td>' +
          '<td class="mono r">' + won(b.amount) + '</td><td class="mono r t">' + fmtStamp(b.t) + '</td></tr>';
      }).join('');
      return '<table class="hist"><thead><tr><th>응찰자</th><th class="r">금액</th><th class="r">시각 (KST)</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<p class="fine">응찰자 이름은 가립니다 (응찰자 A·B·C…). 위 기록은 시뮬레이션으로 만든 가짜 기록입니다.</p>';
    },
    row: function (l) {
      var t = now();
      return '<span class="mr-price mono" data-flash>' + won(shown(l)) + '</span>' +
        '<span class="mr-meta">' + (l.closed ? resultHTML(l) : '응찰 ' + l.bids.length + (l.myMax ? ' · 내 최고가 ' + won(l.myMax) : '')) + '</span>' +
        '<span class="mr-chips">' + myChip(l) + (l.closed ? '' : '<span class="cd mono ' + cdClass(l, t) + '" data-cd="' + l.i + '">' + fmtLeft(l.endsAt - t) + '</span>') + '</span>';
    },
    featprice: function (l) {
      return '<div><span class="fp-k">' + (l.closed ? '최종가' : hasBids(l) ? '현재가' : '시작가 예시') + '</span>' +
        '<span class="fp-v mono" data-flash>' + won(shown(l)) + '</span></div>' +
        '<div><span class="fp-k">응찰</span><span class="fp-v fp-v--s mono">' + l.bids.length + '건</span></div>' +
        '<div><span class="fp-k">마감</span><span class="fp-v fp-v--s mono">' + fmtHM(l.endsAt) + '</span></div>';
    }
  };

  function updateLot(l, flash) {
    $$('[data-lot="' + l.i + '"][data-dyn]').forEach(function (el) {
      var f = DYN[el.getAttribute('data-dyn')]; if (f) el.innerHTML = f(l);
      if (flash) $$('[data-flash]', el).forEach(function (x) { x.classList.remove('flash'); void x.offsetWidth; x.classList.add('flash'); });
    });
    $$('.lot-card[data-card="' + l.i + '"]').forEach(function (c) {
      c.classList.toggle('is-closed', l.closed); c.classList.toggle('is-sold', l.result === 'sold');
      c.classList.toggle('is-mine', !!myState(l));
    });
    if (flash) $$('.lot-card[data-card="' + l.i + '"]').forEach(function (c) { c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); });
    $$('[data-watch="' + l.i + '"]').forEach(function (b) { setWatchBtn(b, l); });
    if (route.view === 'lot' && route.lot === l.i) syncBidForm(l);
  }
  function flashExt(l) { $$('[data-lot="' + l.i + '"] .pb-close, .lot-card[data-card="' + l.i + '"] .lc-close').forEach(function (x) { x.classList.remove('ext-flash'); void x.offsetWidth; x.classList.add('ext-flash'); }); }

  /* ───────── 시계 ───────── */
  var lastSec = -1;
  function tick() {
    var t = now(), sec = Math.floor(t / 1000);
    lots.forEach(function (l) {
      if (!l.closed && t >= l.endsAt) {
        l.closed = true;
        l.result = !hasBids(l) ? 'nobid' : reserveMet(l) ? 'sold' : 'unmet';
        updateLot(l, l.result === 'sold');
        var s = myState(l);
        if (s === 'won') toast('LOT ' + l.no + ' <b>낙찰받았어요!</b> ' + won(l.current) + ' — 결제는 7일 안 (시뮬레이션)', 'won', l);
        else if (s) toast('LOT ' + l.no + ' 마감 · ' + MY_LABEL[s], 'out', l);
        else if (isWatched(l) || l.i === FEAT) toast('LOT ' + l.no + ' 마감 · ' + (l.result === 'sold' ? '낙찰 ' + won(l.current) : '유찰'), l.result === 'sold' ? 'won' : '', l);
        refreshMy();
        if (route.view === 'lot' && route.lot === l.i) syncBidForm(l);
      }
    });
    if (sec === lastSec) return;
    lastSec = sec;
    $('#simNow').textContent = fmtDay(t) + ' ' + fmtHMS(t) + ' KST';
    $$('[data-cd]').forEach(function (el) {
      var l = lots[+el.getAttribute('data-cd')]; if (!l) return;
      var left = l.endsAt - t;
      el.textContent = l.closed ? '마감됨' : fmtLeft(left, el.hasAttribute('data-long'));
      var box = el.closest('.lc-close, .pb-close') || el;
      box.classList.remove('is-hot', 'is-final', 'is-closed');
      var c = cdClass(l, t); if (c) box.classList.add(c);
    });
    $$('.lot-card').forEach(function (c) {
      var l = lots[+c.getAttribute('data-card')];
      c.classList.toggle('is-hot', !l.closed && l.endsAt - t < HOUR);
    });
    coverTick(t);
  }

  function coverTick(t) {
    var el = $('#coverCd'); if (!el) return;
    var lab = $('#coverCdLabel'), sub = $('#coverCdSub');
    var open = lots.filter(function (l) { return !l.closed; });
    var parts;
    if (t < CLOSE0) {
      lab.textContent = '마감 시작까지';
      parts = splitLeft(CLOSE0 - t);
      sub.innerHTML = 'LOT 01 ' + fmtDay(CLOSE0) + ' 21:00 → LOT ' + pad(lots.length) + ' 21:' + pad(lots.length - 1) + ' · 1분 간격 연속 마감';
    } else if (open.length) {
      var nx = open.slice().sort(function (a, b) { return a.endsAt - b.endsAt; })[0];
      lab.innerHTML = '지금 마감 중 · <a href="#/lot/' + nx.n + '">LOT ' + nx.no + '</a> 마감까지';
      parts = splitLeft(nx.endsAt - t);
      sub.innerHTML = '남은 물건 ' + open.length + '점 · 마감 2분 전 응찰이 들어오면 2분 연장';
    } else {
      lab.textContent = '이번 달 경매 종료';
      parts = null;
      var sold = lots.filter(function (l) { return l.result === 'sold'; });
      sub.innerHTML = '낙찰 ' + sold.length + '/' + lots.length + '점 · 다음 경매 2027년 1월 31일(일) 21:00';
    }
    el.classList.toggle('is-hot', !!parts && parts.ms < HOUR);
    el.innerHTML = parts ? (parts.d ? unit(parts.d, '일') : '') + (parts.d || parts.h ? unit(pad(parts.h), '시간') : '') + unit(pad(parts.m), '분') + unit(pad(parts.s), '초') : '<span class="cu"><b>종료</b></span>';
  }
  function splitLeft(ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000); return { ms: ms, d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 }; }
  function unit(v, u) { return '<span class="cu"><b class="mono">' + v + '</b><i>' + u + '</i></span>'; }

  /* ───────── 토스트 ───────── */
  function toast(html, kind, l) {
    var box = $('#toasts'); if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.innerHTML = '<span>' + html + '</span>' + (l && !(route.view === 'lot' && route.lot === l.i) ? '<a href="#/lot/' + l.n + '">보기</a>' : '');
    box.appendChild(el);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 400); }, 5200);
  }

  /* ───────── 관심 물건 ───────── */
  var HEART = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2 0 3.3 1.1 5 3 1.7-1.9 3-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
  function setWatchBtn(b, l) {
    var on = isWatched(l);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'LOT ' + l.no + ' 관심 해제' : 'LOT ' + l.no + ' 관심 물건에 담기');
    var t = b.querySelector('.wl'); if (t) t.textContent = on ? '관심 물건 ✓' : '관심 물건 담기';
  }
  function toggleWatch(l) {
    var k = watch.indexOf(l.item.no);
    if (k >= 0) watch.splice(k, 1); else watch.push(l.item.no);
    saveJSON('tj010-watch', watch);
    updateLot(l, false);
    toast(k >= 0 ? 'LOT ' + l.no + ' 관심 해제' : 'LOT ' + l.no + ' 관심 물건에 담았어요 · 내 경매에서 모아 봐요', '', null);
    refreshMy();
  }

  /* ───────── 홈 ───────── */
  function lotCard(l) {
    var it = l.item;
    return '<article class="lot-card" data-card="' + l.i + '" data-cat="' + it.cat + '">' +
      '<a class="lc-link" href="#/lot/' + l.n + '" aria-label="LOT ' + l.no + ' ' + esc(it.title) + '">' +
        '<div class="lc-media">' + photo(it, { lot: l.no, w: 480 }) + '<span class="lc-no mono">LOT ' + l.no + '</span>' +
        (l.i === FEAT ? '<span class="lc-feat">대표작</span>' : '') + '</div>' +
        '<div class="lc-body">' +
          '<p class="lc-cat">' + esc(CAT[it.cat]) + (yearOf(it) ? ' · ' + esc(yearOf(it)) : '') + (it.kor ? ' · 한국 관련' : '') + '</p>' +
          '<h3 class="lc-title">' + esc(it.title) + '</h3>' +
          '<div class="lc-dyn" data-lot="' + l.i + '" data-dyn="card"></div>' +
        '</div></a>' +
      '<button type="button" class="watch-btn" data-watch="' + l.i + '">' + HEART + '</button>' +
    '</article>';
  }

  var PAST_CACHE = null;
  function pastData() {
    if (PAST_CACHE) return PAST_CACHE;
    var sales = [
      { label: '2026년 11월 경매', ts: Date.UTC(2026, 10, 29, 12), n: 30, sold: 26, salt: 'p11' },
      { label: '2026년 10월 경매', ts: Date.UTC(2026, 9, 25, 12), n: 30, sold: 24, salt: 'p10' },
      { label: '2026년 9월 경매', ts: Date.UTC(2026, 8, 27, 12), n: 28, sold: 23, salt: 'p09' }
    ];
    PAST_CACHE = sales.map(function (s) {
      var r = rng(s.salt);
      var c = ITEMS.filter(function (x) { return x.kor && free(x) && x.title.length < 120; }).sort(cmpSeed(s.salt));
      var picks = [];
      ['MAP', 'BOOK', 'PRINT', 'MAP'].forEach(function (cat) {
        var it = c.find(function (x) { return x.cat === cat && free(x); }) || c.find(free);
        if (it) picks.push(take(it));
      });
      var items = picks.map(function (it) {
        var st = START[it.tier];
        return { it: it, start: st, price: roundStep(st * (1.4 + r() * 4.2)), bids: 4 + Math.floor(r() * 18) };
      }).sort(function (a, b) { return b.price - a.price; });
      var total = items.reduce(function (a, x) { return a + x.price; }, 0) + roundStep(s.sold * 160000 * (0.8 + r() * 0.6));
      return { s: s, items: items, total: total, bidders: 40 + Math.floor(r() * 60) };
    });
    return PAST_CACHE;
  }

  function renderHome() {
    var f = lots[FEAT], it = f.item;
    var cats = {}; lots.forEach(function (l) { cats[l.item.cat] = (cats[l.item.cat] || 0) + 1; });
    var past = pastData();
    var maps = (window.TMECCA_MAPS || []).slice().sort(function (a, b) { return hash(a.file + 'n') - hash(b.file + 'n'); }).slice(0, 6);

    $('#view-home').innerHTML =
    '<section class="cover" aria-labelledby="coverTitle">' +
      '<div class="wrap cover-grid">' +
        '<div class="cover-text">' +
          '<p class="cover-kicker">TJKIM COLLECTION · MONTHLY AUCTION <span class="mono">No.12</span></p>' +
          '<h1 id="coverTitle" class="cover-title">12월 경매<br><span>한국을 담은 30점</span></h1>' +
          '<p class="cover-lead">수집가 TJ Kim 이 9,136점 가운데 고른 <b>30점</b>. ' + fmtDay(CLOSE0) + ' 밤 9시부터 <b>1분 간격으로 한 점씩</b> 마감합니다.</p>' +
          '<div class="cover-cd-wrap">' +
            '<p class="cover-cd-label" id="coverCdLabel">마감 시작까지</p>' +
            '<div class="cover-cd" id="coverCd" role="timer" aria-live="off"></div>' +
            '<p class="cover-cd-sub" id="coverCdSub"></p>' +
          '</div>' +
          '<div class="cover-cta"><a class="btn btn--red" href="#/lots">30점 보러 가기</a><a class="btn btn--ghost" href="#/guide">처음이라면 · 경매 안내</a></div>' +
        '</div>' +
        '<a class="cover-feat" href="#/lot/' + f.n + '">' +
          '<div class="cover-frame">' + photo(it, { lot: f.no, w: 900, size: 'cover', dark: true, eager: true }) + '</div>' +
          '<div class="cover-cap">' +
            '<p class="cover-cap-k">대표작 · LOT ' + f.no + ' · 가장 늦게 마감</p>' +
            '<p class="cover-cap-t">' + esc(it.title) + '</p>' +
            '<div class="cover-fp" data-lot="' + f.i + '" data-dyn="featprice"></div>' +
          '</div>' +
        '</a>' +
      '</div>' +
    '</section>' +

    '<section class="lots wrap" id="sec-lots" aria-labelledby="lotsTitle">' +
      '<div class="sec-head">' +
        '<div><p class="eyebrow">이번 달 30점</p><h2 id="lotsTitle" class="sec-title">로트 목록</h2>' +
        '<p class="sec-lead">현재가 · 응찰 수 · 마감 시각. 마지막 1시간은 <span class="red">빨간색</span>, 마감 2분 전 응찰이 들어오면 2분 연장됩니다.</p></div>' +
        '<div class="lot-tools">' +
          '<div class="chips" role="group" aria-label="분류">' +
            '<button type="button" class="fchip on" data-f="all">전체 <span class="mono">' + lots.length + '</span></button>' +
            ['MAP', 'PRINT', 'BOOK', 'OBJECT'].filter(function (c) { return cats[c]; }).map(function (c) { return '<button type="button" class="fchip" data-f="' + c + '">' + CAT[c] + ' <span class="mono">' + cats[c] + '</span></button>'; }).join('') +
            '<button type="button" class="fchip" data-f="watch">관심</button>' +
          '</div>' +
          '<label class="sort"><span>정렬</span><select id="sortSel"><option value="lot">로트 순 (마감 순)</option><option value="price">현재가 높은 순</option><option value="bids">응찰 많은 순</option><option value="low">시작가 낮은 순</option></select></label>' +
        '</div>' +
      '</div>' +
      '<div class="lot-grid" id="lotGrid">' + lots.map(lotCard).join('') + '</div>' +
      '<p class="empty" id="gridEmpty" hidden>관심 물건이 아직 없어요. 하트를 눌러 담아 보세요.</p>' +
    '</section>' +

    '<section class="past" id="sec-past" aria-labelledby="pastTitle">' +
      '<div class="wrap">' +
        '<div class="sec-head"><div><p class="eyebrow gold">지난 경매 결과</p><h2 id="pastTitle" class="sec-title">낙찰가를 공개합니다</h2>' +
        '<p class="sec-lead">지난 결과는 시세 자료가 됩니다. <span class="demo-note">예시 — 아래 경매와 낙찰가는 샘플용으로 만든 숫자이며 실제 기록이 아닙니다.</span></p></div></div>' +
        '<div class="past-list">' + past.map(function (p) {
          return '<article class="past-sale">' +
            '<header class="ps-head"><h3>' + p.s.label + '</h3><p class="mono">' + fmtDay(p.s.ts) + ' 21:00 마감</p>' +
            '<dl class="ps-stats"><div><dt>낙찰</dt><dd class="mono">' + p.s.sold + '/' + p.s.n + '</dd></div><div><dt>낙찰률</dt><dd class="mono">' + Math.round(p.s.sold / p.s.n * 100) + '%</dd></div><div><dt>낙찰 총액 <em>예시</em></dt><dd class="mono gold">' + won(p.total) + '</dd></div><div><dt>응찰자</dt><dd class="mono">' + p.bidders + '명</dd></div></dl></header>' +
            '<ol class="ps-items">' + p.items.map(function (x, k) {
              return '<li>' + photo(x.it, { lot: pad(k * 7 + 3), w: 320, size: 'thumb' }) +
                '<div><p class="ps-t">' + esc(x.it.title) + '</p>' +
                '<p class="ps-p"><span class="mono gold">' + won(x.price) + '</span> <em>예시</em></p>' +
                '<p class="ps-m">시작가 ' + won(x.start) + ' · 응찰 ' + x.bids + '</p></div></li>';
            }).join('') + '</ol></article>';
        }).join('') + '</div>' +
      '</div>' +
    '</section>' +

    '<section class="next wrap" id="sec-next" aria-labelledby="nextTitle">' +
      '<div class="next-grid">' +
        '<div class="next-text">' +
          '<p class="eyebrow">다음 달 예고</p>' +
          '<h2 id="nextTitle" class="sec-title">2027년 1월 경매</h2>' +
          '<p class="next-date mono">공개 1월 21일(목) · 마감 1월 31일(일) 21:00 KST</p>' +
          '<p class="sec-lead">1월에는 입문자를 위한 <b>영인본 지도 코너</b>를 함께 엽니다 (구성 예시). 공개되는 날과 마감 1시간 전에 알려 드릴게요.</p>' +
          '<form class="alert-form" id="alertForm" novalidate>' +
            '<label for="alertTo">이메일 또는 휴대폰 번호</label>' +
            '<div class="af-row"><input id="alertTo" type="text" autocomplete="off" placeholder="you@example.com / 010-0000-0000"><button class="btn btn--ink" type="submit">알림 신청</button></div>' +
            '<div class="af-checks">' +
              '<label><input type="checkbox" checked> 경매 공개</label>' +
              '<label><input type="checkbox" checked> 마감 1시간 전</label>' +
              '<label><input type="checkbox"> 밀렸을 때</label>' +
            '</div>' +
            '<p class="af-msg" id="alertMsg" role="status"></p>' +
            '<p class="fine">메일 · 카카오 알림톡 발송은 2단계 기능입니다. 지금은 시뮬레이션이라 아무것도 보내거나 서버에 저장하지 않아요.</p>' +
          '</form>' +
        '</div>' +
        '<ul class="next-maps">' + maps.map(function (m) {
          return '<li><figure><div class="nm-img"><img src="../assets/img/' + esc(m.file) + '" alt="' + esc(m.ko) + '" loading="lazy" decoding="async"></div>' +
            '<figcaption><b>' + esc(m.ko) + '</b><span>' + esc(m.makerEn || m.maker) + ' · ' + esc(m.yearLabel || m.year) + ' · 영인본</span></figcaption></figure></li>';
        }).join('') + '</ul>' +
      '</div>' +
    '</section>';

    lots.forEach(function (l) { updateLot(l, false); });
    bindHome();
  }

  var filter = 'all';
  function applyGrid() {
    var grid = $('#lotGrid'); if (!grid) return;
    var sort = $('#sortSel').value;
    var arr = lots.slice();
    if (sort === 'price') arr.sort(function (a, b) { return shown(b) - shown(a); });
    else if (sort === 'bids') arr.sort(function (a, b) { return b.bids.length - a.bids.length; });
    else if (sort === 'low') arr.sort(function (a, b) { return a.start - b.start || a.i - b.i; });
    var vis = 0;
    arr.forEach(function (l) {
      var c = grid.querySelector('[data-card="' + l.i + '"]'); grid.appendChild(c);
      var ok = filter === 'all' || (filter === 'watch' ? isWatched(l) : l.item.cat === filter);
      c.hidden = !ok; if (ok) vis++;
    });
    $('#gridEmpty').hidden = vis > 0;
  }
  function bindHome() {
    $$('.fchip').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-f');
        $$('.fchip').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        applyGrid();
      });
    });
    $('#sortSel').addEventListener('change', applyGrid);
    var saved = loadJSON('tj010-alert', null);
    if (saved && saved.to) $('#alertMsg').textContent = '신청됨: ' + saved.to + ' (시뮬레이션 — 실제 발송 없음)';
    $('#alertForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('#alertTo').value.trim(), msg = $('#alertMsg');
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^01[016789][-\s]?\d{3,4}[-\s]?\d{4}$/.test(v);
      if (!ok) { msg.textContent = '이메일 주소나 휴대폰 번호(010-…)를 넣어 주세요.'; msg.className = 'af-msg err'; return; }
      saveJSON('tj010-alert', { to: v });
      msg.className = 'af-msg ok';
      msg.textContent = '신청됨: ' + v + ' — 1월 경매 공개와 마감 1시간 전에 알려 드릴게요. (시뮬레이션 — 실제 발송 없음)';
    });
  }

  /* ───────── 물건 상세 ───────── */
  var bidMode = 'direct';
  function renderLot(i) {
    var l = lots[i], it = l.item;
    var prev = lots[(i + lots.length - 1) % lots.length], next = lots[(i + 1) % lots.length];
    var thumbs = it.img.length > 1 ? '<div class="thumbs">' + it.img.map(function (id, k) {
      return '<button type="button" class="thumb' + (k === 0 ? ' on' : '') + '" data-idx="' + k + '" aria-label="사진 ' + (k + 1) + '">' + (window.TJPhoto ? TJPhoto.tag(id, { w: 160, alt: '' }) : '') + '</button>';
    }).join('') + '</div>' : '';
    var desc = String(it.desc || '').trim();
    $('#view-lot').innerHTML =
    '<div class="wrap detail">' +
      '<nav class="crumb" aria-label="이동"><a href="#/lots">← 이번 달 30점</a>' +
        '<span class="crumb-nav"><a href="#/lot/' + prev.n + '">‹ LOT ' + prev.no + '</a><span class="mono">' + l.no + ' / ' + lots.length + '</span><a href="#/lot/' + next.n + '">LOT ' + next.no + ' ›</a></span></nav>' +
      '<div class="detail-grid">' +
        '<div class="gallery">' +
          '<div class="g-main" id="gMain">' + photo(it, { lot: l.no, w: 1000, size: 'xl', eager: true }) + '</div>' +
          thumbs +
          '<p class="g-note">사진 ' + it.nimg + '장 중 ' + it.img.length + '장 · 원본은 소장자 구글 드라이브 사진이라 그 계정으로 로그인한 크롬에서만 보입니다. 안 보이면 이름표 카드로 대신합니다.</p>' +
        '</div>' +
        '<div class="info" data-lot="' + l.i + '">' +
          '<p class="eyebrow">LOT ' + l.no + ' · ' + esc(CAT[it.cat]) + (it.kor ? ' · 한국 관련' : '') + '</p>' +
          '<h1 class="d-title">' + esc(it.title) + '</h1>' +
          (makerOf(it) ? '<p class="d-maker">' + esc(it.maker) + (yearOf(it) ? ' · ' + esc(yearOf(it)) : '') + '</p>' : '') +
          '<div class="pricebox" data-lot="' + l.i + '" data-dyn="pricebox"></div>' +
          '<div class="mystatus" data-lot="' + l.i + '" data-dyn="mystatus"></div>' +
          '<form class="bid" id="bidForm" novalidate>' +
            '<div class="bid-tabs" role="tablist">' +
              '<button type="button" role="tab" data-bm="direct">직접 응찰</button>' +
              '<button type="button" role="tab" data-bm="auto">자동 응찰</button>' +
            '</div>' +
            '<label class="bid-label" for="bidAmt" id="bidLabel">응찰 금액</label>' +
            '<div class="bid-row"><div class="bid-input"><span>₩</span><input id="bidAmt" inputmode="numeric" autocomplete="off"></div>' +
              '<button class="btn btn--red bid-go" type="submit" id="bidGo">응찰하기</button></div>' +
            '<div class="bid-quick" id="bidQuick"><button type="button" data-q="0">최소</button><button type="button" data-q="1">+1호가</button><button type="button" data-q="3">+3호가</button><button type="button" data-q="10">+10호가</button></div>' +
            '<p class="bid-hint" data-lot="' + l.i + '" data-dyn="hint"></p>' +
            '<p class="bid-auto-note" id="autoNote" hidden>다른 응찰자가 올리면 호가 단위만큼 자동으로 올려, 이 금액까지 대신 응찰합니다. 최고가는 다른 사람에게 보이지 않아요.</p>' +
            '<p class="bid-err" id="bidErr" role="alert"></p>' +
            '<div class="bid-confirm" id="bidConfirm" hidden></div>' +
          '</form>' +
          '<div class="d-actions">' +
            '<button type="button" class="btn btn--line watch-wide" data-watch="' + l.i + '">' + HEART + '<span class="wl">관심 물건 담기</span></button>' +
            '<button type="button" class="btn btn--line" id="askBtn">질문하기</button>' +
          '</div>' +
          '<form class="ask" id="askForm" hidden><label for="askQ">이 물건에 대해 묻기 (상태 · 크기 · 배송 등)</label><textarea id="askQ" rows="3" placeholder="예: 뒷면 사진을 더 볼 수 있을까요?"></textarea><div class="ask-row"><button class="btn btn--ink" type="submit">질문 보내기</button><span class="fine" id="askMsg">시뮬레이션 — 실제로 전송되지 않습니다.</span></div></form>' +
        '</div>' +
      '</div>' +
      '<div class="d-sections">' +
        '<section class="d-sec"><h2>이름표</h2><dl class="tag-dl">' +
          row('관리 번호', '<span class="mono">' + esc(it.no) + '</span>') + row('분류', esc(CAT[it.cat])) + row('이름', esc(it.title)) +
          row('만든 이 · 출판', esc(it.maker || '—')) + row('연도', esc(it.year || '—')) + row('크기', esc(it.size || '—')) +
          row('가격대', '<span class="mono">' + esc(it.tier) + '</span> → 시작가 예시 <span class="mono">' + won(l.start) + '</span>') +
        '</dl></section>' +
        '<section class="d-sec"><h2>상태 보고 <small>Condition report</small></h2>' +
          '<p class="cond"><span class="chip chip--line">' + esc(it.cond || '상태 등급 미기재') + '</span></p>' +
          (desc ? '<p class="desc">' + esc(desc) + (desc.length >= 380 ? '…' : '') + '</p>' : '<p class="desc muted">설명 없음</p>') +
          '<p class="fine">소장 엑셀의 설명을 그대로 옮겼습니다. 실제 경매 전에는 사진 · 실측 · 흠을 담은 상태 보고서를 따로 씁니다.</p>' +
        '</section>' +
        '<section class="d-sec d-sec--hist"><h2>응찰 기록</h2><div data-lot="' + l.i + '" data-dyn="history"></div></section>' +
      '</div>' +
    '</div>';
    updateLot(l, false);
    bindLot(l);
  }
  function row(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }

  function syncBidForm(l) {
    var form = $('#bidForm'); if (!form) return;
    var amt = $('#bidAmt'), go = $('#bidGo'), leading = l.leader === 'ME';
    $$('.bid-tabs [data-bm]', form).forEach(function (b) { var on = b.getAttribute('data-bm') === bidMode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $('#bidLabel').textContent = bidMode === 'auto' ? '자동 응찰 최고가' : '응찰 금액';
    $('#autoNote').hidden = bidMode !== 'auto';
    if (l.closed) { form.classList.add('is-closed'); amt.disabled = true; go.disabled = true; go.textContent = '마감됨'; $('#bidConfirm').hidden = true; return; }
    var dis = bidMode === 'direct' && leading;
    amt.disabled = dis; go.disabled = dis;
    go.textContent = bidMode === 'auto' ? (leading && l.myMax ? '최고가 올리기' : '자동 응찰 걸기') : '응찰하기';
    if (dis) $('#bidErr').textContent = '지금 최고 응찰자예요. 더 올려 두려면 "자동 응찰"에서 최고가를 거세요.';
    else if ($('#bidErr').textContent.indexOf('최고 응찰자') === 0) $('#bidErr').textContent = '';
    var min = bidMode === 'auto' && leading ? Math.max(nextMin(l), l.myMax + inc(l.myMax || l.current)) : nextMin(l);
    if (document.activeElement !== amt && parseWon(amt.value) < min) amt.value = min.toLocaleString('ko-KR');
  }

  function bindLot(l) {
    var form = $('#bidForm'), amt = $('#bidAmt'), err = $('#bidErr'), conf = $('#bidConfirm');
    syncBidForm(l);
    $$('.bid-tabs [data-bm]', form).forEach(function (b) {
      b.addEventListener('click', function () { bidMode = b.getAttribute('data-bm'); err.textContent = ''; conf.hidden = true; amt.value = ''; syncBidForm(l); });
    });
    amt.addEventListener('input', function () {
      var n = parseWon(amt.value); amt.value = n ? n.toLocaleString('ko-KR') : ''; err.textContent = ''; conf.hidden = true;
    });
    $$('#bidQuick [data-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = nextMin(l), q = +b.getAttribute('data-q');
        for (var k = 0; k < q; k++) v += inc(v);
        amt.value = v.toLocaleString('ko-KR'); err.textContent = ''; conf.hidden = true;
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = parseWon(amt.value), msg = validate(l, v);
      if (msg) { err.textContent = msg; conf.hidden = true; return; }
      err.textContent = '';
      var auto = bidMode === 'auto', leading = l.leader === 'ME';
      var placeNow = auto ? (leading ? 0 : nextMin(l)) : v;
      conf.innerHTML = '<p><b>LOT ' + l.no + '</b> · ' + (auto
        ? '자동 응찰 최고가 <b class="mono">' + won(v) + '</b>' + (placeNow ? ' — 지금 <b class="mono">' + won(placeNow) + '</b>에 응찰하고, 밀리면 이 금액까지 자동으로 올립니다.' : ' — 이미 최고 응찰 중이라 최고가만 바꿉니다.')
        : '<b class="mono">' + won(v) + '</b>에 응찰합니다.') + '</p>' +
        '<p class="fine">낙찰되면 낙찰가 + 구매자 수수료 15%(예시). 지금 금액으로 낙찰 시 약 <b class="mono">' + won((placeNow || l.current) * (1 + PREMIUM)) + '</b> · 응찰은 취소할 수 없습니다 (시뮬레이션 — 실제 결제 없음).</p>' +
        '<div class="bc-row"><button type="button" class="btn btn--red" id="bcYes">응찰 확정</button><button type="button" class="btn btn--line" id="bcNo">취소</button></div>';
      conf.hidden = false;
      $('#bcNo').onclick = function () { conf.hidden = true; };
      $('#bcYes').onclick = function () {
        var m2 = validate(l, v);
        if (m2) { err.textContent = '그 사이 다른 응찰이 들어왔어요. ' + m2; conf.hidden = true; return; }
        conf.hidden = true;
        if (auto) {
          l.myMax = v;
          if (l.leader !== 'ME') placeBid(l, 'ME', nextMin(l), false);
          else updateLot(l, false);
          toast('LOT ' + l.no + ' 자동 응찰 최고가 <b>' + won(v) + '</b> 설정', 'auto', null);
        } else {
          placeBid(l, 'ME', v, false);
          toast('LOT ' + l.no + ' <b>' + won(v) + '</b> 응찰 — 최고 응찰 중', 'me', null);
        }
        amt.value = '';
        syncBidForm(l);
      };
    });
    $('#askBtn').addEventListener('click', function () { var f = $('#askForm'); f.hidden = !f.hidden; if (!f.hidden) $('#askQ').focus(); });
    $('#askForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!$('#askQ').value.trim()) { $('#askMsg').textContent = '질문을 적어 주세요.'; return; }
      $('#askQ').value = ''; $('#askMsg').textContent = '질문이 접수된 것처럼 보여 줍니다 — 시뮬레이션이라 실제로 전송되지 않았어요.';
    });
    $$('.thumb').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.thumb').forEach(function (x) { x.classList.toggle('on', x === b); });
        $('#gMain').innerHTML = photo(l.item, { lot: l.no, w: 1000, size: 'xl', idx: +b.getAttribute('data-idx'), eager: true });
      });
    });
  }

  function validate(l, v) {
    if (l.closed) return '이미 마감되었어요.';
    if (!v) return '금액을 넣어 주세요.';
    var nm = nextMin(l);
    if (bidMode === 'auto') {
      if (l.leader === 'ME') {
        var need = Math.max(nm, l.myMax ? l.myMax + inc(l.myMax) : nm);
        if (v < need) return '최고가는 ' + won(need) + ' 이상으로 올려 주세요.';
      } else if (v < nm) return '자동 응찰 최고가는 최소 응찰가 ' + won(nm) + ' 이상이어야 해요.';
      if (v % 1000) return '천 원 단위로 넣어 주세요.';
      return '';
    }
    if (l.leader === 'ME') return '지금 최고 응찰자예요.';
    if (v < nm) return '최소 응찰가는 ' + won(nm) + '이에요 (현재가 + 호가 단위).';
    var base = hasBids(l) ? l.current : l.start, step = inc(base);
    if ((v - base) % step) return '호가 단위(' + won(step) + ')에 맞춰 주세요. 예: ' + won(nm) + ', ' + won(nm + step) + ', ' + won(nm + 2 * step);
    return '';
  }

  /* ───────── 내 경매 ───────── */
  var myKey = '';
  function myLots() {
    var bid = lots.filter(function (l) { return iBid(l); });
    var w = lots.filter(function (l) { return isWatched(l); });
    var won_ = bid.filter(function (l) { return myState(l) === 'won'; });
    return { bid: bid, watch: w, won: won_ };
  }
  function refreshMy() {
    var m = myLots(), n = m.bid.length + m.watch.filter(function (l) { return !iBid(l); }).length;
    var b = $('#myBadge'); b.hidden = !n; b.textContent = n;
    if (route.view !== 'my') return;
    var key = m.bid.map(function (l) { return l.i + myState(l); }).join() + '|' + m.watch.map(function (l) { return l.i; }).join() + '|' + m.won.length;
    if (key !== myKey) renderMy();
  }
  function myRow(l) {
    return '<li class="my-row"><a href="#/lot/' + l.n + '">' + photo(l.item, { lot: l.no, w: 200, size: 'mini' }) +
      '<div class="mr-main"><p class="mr-lot mono">LOT ' + l.no + '</p><p class="mr-title">' + esc(l.item.title) + '</p></div>' +
      '<div class="mr-dyn" data-lot="' + l.i + '" data-dyn="row"></div></a>' +
      '<button type="button" class="watch-btn watch-btn--s" data-watch="' + l.i + '">' + HEART + '</button></li>';
  }
  function renderMy() {
    var m = myLots();
    myKey = m.bid.map(function (l) { return l.i + myState(l); }).join() + '|' + m.watch.map(function (l) { return l.i; }).join() + '|' + m.won.length;
    var leading = m.bid.filter(function (l) { return myState(l) === 'leading'; }).length;
    var out = m.bid.filter(function (l) { return myState(l) === 'outbid'; }).length;
    var wonSum = m.won.reduce(function (a, l) { return a + l.current; }, 0);
    $('#view-my').innerHTML =
    '<div class="wrap my">' +
      '<p class="eyebrow">내 경매</p><h1 class="sec-title">나의 응찰 · 관심 물건</h1>' +
      '<p class="sec-lead">응찰자: <b>나</b> (시뮬레이션 계정 — 휴대폰 본인 확인 없음). 응찰 기록은 이 탭에서만 유지되고, 관심 물건은 이 브라우저에 저장됩니다.</p>' +
      '<dl class="my-stats">' +
        '<div><dt>관심 물건</dt><dd class="mono">' + m.watch.length + '</dd></div>' +
        '<div><dt>응찰한 물건</dt><dd class="mono">' + m.bid.length + '</dd></div>' +
        '<div><dt>최고 응찰 중</dt><dd class="mono">' + leading + '</dd></div>' +
        '<div class="' + (out ? 'red' : '') + '"><dt>밀렸어요</dt><dd class="mono">' + out + '</dd></div>' +
        '<div><dt>낙찰</dt><dd class="mono gold">' + m.won.length + '</dd></div>' +
      '</dl>' +
      '<section class="my-sec"><h2>응찰한 물건</h2>' + (m.bid.length ? '<ul class="my-list">' + m.bid.map(myRow).join('') + '</ul>' :
        '<p class="empty">아직 응찰한 물건이 없어요. <a href="#/lots">30점 보러 가기 →</a></p>') + '</section>' +
      '<section class="my-sec"><h2>관심 물건</h2>' + (m.watch.length ? '<ul class="my-list">' + m.watch.map(myRow).join('') + '</ul>' :
        '<p class="empty">하트를 누르면 여기에 모여요. 마감 1시간 전 알림은 2단계 기능입니다.</p>') + '</section>' +
      '<section class="my-sec"><h2>낙찰 내역</h2>' + (m.won.length ?
        '<ul class="my-list">' + m.won.map(myRow).join('') + '</ul><p class="won-sum">낙찰가 합계 <b class="mono gold">' + won(wonSum) + '</b> + 수수료 15% 예시 <b class="mono">' + won(wonSum * PREMIUM) + '</b> = 결제 예정 <b class="mono">' + won(wonSum * (1 + PREMIUM)) + '</b> · 낙찰 후 7일 안 결제 (시뮬레이션 — 결제 없음)</p>' :
        '<p class="empty">아직 낙찰된 물건이 없어요. "데모: 마감 직전으로"를 누르고 응찰하면 몇 분 안에 결과를 볼 수 있어요.</p>') + '</section>' +
    '</div>';
    lots.forEach(function (l) { if ($('[data-lot="' + l.i + '"][data-dyn="row"]')) updateLot(l, false); });
  }

  /* ───────── 경매 안내 ───────── */
  function renderGuide() {
    var steps = [0, 1, 2, 3].map(function (k) { return '<li><span class="mono">' + fmtHM(CLOSE0 + k * 60000) + '</span>LOT ' + pad(k + 1) + '</li>'; }).join('');
    $('#view-guide').innerHTML =
    '<div class="wrap guide">' +
      '<p class="eyebrow">경매 안내</p><h1 class="sec-title">처음이라면 여기부터</h1>' +
      '<p class="sec-lead">매달 30점 안팎을 공개하고 10일 동안 응찰을 받습니다. 아래 규칙은 <b>기획 제안</b>이며 수수료 등 숫자는 확정이 아닙니다.</p>' +
      '<div class="g-grid">' +
        '<section class="g-card"><h2>경매 방식</h2><dl class="tag-dl">' +
          row('주기', '매달 1회, 30점 안팎 · 공개 후 10일간 응찰') +
          row('마감', '마지막 일요일 <b class="mono">21:00</b> (KST)부터 <b>1분 간격으로 한 점씩</b> (연속 마감)') +
          row('막판 연장', '마감 2분 전 안에 응찰이 들어오면 그때부터 <b>2분 연장</b> — 막판 기습 응찰 방지') +
          row('시작가', '엑셀 판매가 열을 참고해 사람이 정함 · 1만 원부터 (이 샘플은 가격대 A–D로 정한 예시)') +
          row('최저 낙찰가', '물건별로 비공개 최저가를 둘 수 있음 → 못 미치면 "최저가 미달", 마감 시 유찰') +
          row('자동 응찰', '낼 수 있는 최고가를 미리 넣으면 다른 응찰이 들어올 때 호가 단위만큼 자동으로 올림') +
        '</dl></section>' +
        '<section class="g-card"><h2>호가 단위</h2><table class="inc-t"><thead><tr><th>현재가</th><th class="r">한 번에 오르는 금액</th></tr></thead><tbody>' +
          '<tr><td>10만 원 미만</td><td class="mono r">₩5,000</td></tr><tr><td>10만 원 ~ 100만 원 미만</td><td class="mono r">₩20,000</td></tr><tr><td>100만 원 이상</td><td class="mono r">₩50,000</td></tr>' +
          '</tbody></table>' +
          '<h3>연속 마감 · 막판 연장</h3><ol class="stagger">' + steps + '<li><span class="mono">…</span>LOT 30 21:29</li></ol>' +
          '<p class="fine">예: LOT 02 마감(21:01) 30초 전인 21:00:30에 응찰 → 21:02:30까지 연장. 연장된 물건은 다음 물건과 겹쳐서 마감될 수 있습니다.</p>' +
        '</section>' +
        '<section class="g-card"><h2>수수료 계산 <span class="tag-demo">예시</span></h2>' +
          '<p>구매자 수수료 = 낙찰가의 <b>15%</b> (예시, 확정 아님).</p>' +
          '<label class="calc"><span>낙찰가</span><span class="bid-input"><span>₩</span><input id="calcIn" inputmode="numeric" value="300,000"></span></label>' +
          '<p class="calc-out" id="calcOut"></p>' +
        '</section>' +
        '<section class="g-card"><h2>결제 · 배송 · 환불</h2><dl class="tag-dl">' +
          row('결제', '낙찰 후 7일 안 (계좌이체 · 카드 — 정할 것)') +
          row('배송', '국내 택배 / 해외 EMS · 지도·판화는 평판 포장') +
          row('미결제', '낙찰 후 미결제 시 다음 경매 응찰 제한 (규칙 정할 것)') +
          row('환불', '경매 낙찰품의 청약 철회 예외 범위를 미리 고지 <span class="chip chip--warn">확인 필요</span>') +
        '</dl></section>' +
      '</div>' +
      '<section class="legal"><h2>법 · 운영 확인 <span class="tag-check">확인 필요</span></h2>' +
        '<p class="sec-lead">만들기 전에 전문가 확인이 필요한 항목입니다 (기획서 7장). 이 샘플은 아래를 하나도 구현하지 않았습니다.</p>' +
        '<ol class="legal-list">' +
          '<li><span class="tag-check">확인 필요</span><b>통신판매업 신고 · 전자상거래법</b><p>온라인 경매는 통신판매업 신고가 필요한지, 전자상거래법상 청약 철회 예외를 어떻게 고지할지 확인.</p></li>' +
          '<li><span class="tag-check">확인 필요</span><b>문화재보호법 — 일반동산문화재 해외 반출 제한</b><p>50년 이상 된 한국 자료를 해외 낙찰자에게 보낼 때 확인 절차 필요. 기본값 제안: 1950년 이후 자료만 해외 응찰 허용 (D3).</p></li>' +
          '<li><span class="tag-check">확인 필요</span><b>응찰자 본인 확인 · 미결제 제재</b><p>응찰 전 휴대폰 본인 인증, 낙찰 후 미결제 시 제재 규칙.</p></li>' +
        '</ol>' +
      '</section>' +
      '<section class="g-card g-decide"><h2>정할 것</h2><table class="inc-t"><thead><tr><th>#</th><th>질문</th><th>기본값</th></tr></thead><tbody>' +
        '<tr><td class="mono">D1</td><td>직접 만들까, 기존 플랫폼(코베이 등)에 낼까</td><td>0단계는 기존 플랫폼, 반응 보고 직접</td></tr>' +
        '<tr><td class="mono">D2</td><td>구매자 수수료</td><td>15% (예시)</td></tr>' +
        '<tr><td class="mono">D3</td><td>해외 응찰 허용</td><td>1950년 이후 자료만 해외 허용</td></tr>' +
      '</tbody></table>' +
      '<p class="fine">위탁(다른 수집가의 물건 맡기기 — 사진 올리기 → 감정 → 시작가 협의)은 3단계에서 엽니다.</p></section>' +
    '</div>';
    var ci = $('#calcIn');
    function calc() {
      var v = parseWon(ci.value); ci.value = v ? v.toLocaleString('ko-KR') : '';
      $('#calcOut').innerHTML = v ? '낙찰가 <b class="mono">' + won(v) + '</b> + 수수료 <b class="mono">' + won(v * PREMIUM) + '</b> = <b class="mono big">' + won(v * (1 + PREMIUM)) + '</b>' : '금액을 넣어 보세요.';
    }
    ci.addEventListener('input', calc); calc();
  }

  /* ───────── 라우팅 ───────── */
  var route = { view: 'home', lot: -1 }, homeY = 0;
  function go() {
    var h = location.hash.replace(/^#\/?/, ''), p = h.split('/');
    var prevView = route.view;
    if (prevView === 'home') homeY = window.scrollY;
    var view = 'home', target = null;
    if (p[0] === 'lot' && lots[+p[1] - 1]) { view = 'lot'; route.lot = +p[1] - 1; }
    else if (p[0] === 'my') view = 'my';
    else if (p[0] === 'guide') view = 'guide';
    else if (p[0] === 'lots' || p[0] === 'past' || p[0] === 'next') target = 'sec-' + p[0];
    route.view = view;
    ['home', 'lot', 'my', 'guide'].forEach(function (v) { $('#view-' + v).hidden = v !== view; });
    $$('[data-nav]').forEach(function (a) {
      var n = a.getAttribute('data-nav');
      var on = view === 'home' ? (p[0] === 'past' ? n === 'past' : n === 'home') : n === view;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (view === 'lot') { $('#view-lot').innerHTML = ''; renderLot(route.lot); window.scrollTo(0, 0); }
    else if (view === 'my') { renderMy(); window.scrollTo(0, 0); }
    else if (view === 'guide') { if (!$('#view-guide').innerHTML) renderGuide(); window.scrollTo(0, 0); }
    else {
      if (target) { var el = document.getElementById(target); if (el) el.scrollIntoView({ block: 'start' }); }
      else window.scrollTo(0, prevView !== 'home' ? homeY : 0);
    }
    if (view !== 'lot') $('#view-lot').innerHTML = '';
    if (view !== 'my') $('#view-my').innerHTML = '';
    tick();
  }

  /* ───────── 시작 ───────── */
  function setMode(m, quiet) {
    initState(m);
    $$('[data-mode]').forEach(function (b) { var on = b.getAttribute('data-mode') === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.body.setAttribute('data-clock', mode);
    try { sessionStorage.setItem('tj010-mode', mode); } catch (e) { /* */ }
    renderHome();
    applyGrid();
    lastSec = -1;
    go();
    refreshMy();
    scheduleFake(true);
    if (!quiet) toast(mode === 'normal' ? '시뮬레이션 시계: 마감 3일 전' : mode === 'hour' ? '시뮬레이션 시계: 첫 물건 마감 1시간 전 — 응찰 상태는 처음으로 돌아갔어요' : '시뮬레이션 시계: 첫 물건 마감 직전 — 1분마다 한 점씩 마감됩니다', '', null);
  }

  document.addEventListener('click', function (e) {
    var w = e.target.closest('[data-watch]');
    if (w) { e.preventDefault(); e.stopPropagation(); toggleWatch(lots[+w.getAttribute('data-watch')]); applyGrid(); return; }
    var m = e.target.closest('button[data-mode]');
    if (m) { setMode(m.getAttribute('data-mode')); return; }
  });
  $('#fakeBid').addEventListener('click', function () {
    var l = route.view === 'lot' ? lots[route.lot] : null;
    if (!l || l.closed || !competitorBid(l)) { l = pickTarget(); if (l) competitorBid(l); }
    if (!l) toast('응찰을 받을 수 있는 물건이 없어요.', '', null);
    else if (!(route.view === 'lot' && route.lot === l.i)) toast('LOT ' + l.no + ' 새 응찰 ' + won(l.current) + ' (응찰자 ' + (l.leader === 'ME' ? '나' : l.leader) + ')', '', l);
  });
  window.addEventListener('hashchange', go);

  var qm = (location.search.match(/[?&]clock=(\w+)/) || [])[1];
  var sm = null; try { sm = sessionStorage.getItem('tj010-mode'); } catch (e) { /* */ }
  setMode(qm || sm || 'normal', true);
  setInterval(tick, 250);

  // 검사용 (콘솔): 시뮬레이션 상태 들여다보기
  window.TJ010 = { lots: function () { return lots; }, now: now, setMode: setMode, inc: inc, nextMin: nextMin };
})();
