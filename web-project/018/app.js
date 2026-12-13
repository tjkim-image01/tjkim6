/* 기획안 018 · 위탁 판매 장터 — 샘플 동작
   - 장터 물건: 실제 소장품 데이터(TJ_PHOTO_ITEMS). "위탁품" 표시는 예시이며 실제로는 모두 TJ 소장품.
   - 수수료·가격은 모두 예시. 아무것도 전송하지 않는다 (localStorage 만). */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function num(s) { var n = parseInt(String(s || '').replace(/[^\d]/g, ''), 10); return isNaN(n) ? 0 : n; }

  /* ───────── 수수료 (예시) ───────── */
  var BANDS = [
    { max: 300000, rate: 0.25, label: '30만 원 미만' },
    { max: 2000000, rate: 0.20, label: '30만 ~ 200만 원' },
    { max: 10000000, rate: 0.15, label: '200만 ~ 1,000만 원' },
    { max: Infinity, rate: 0.12, label: '1,000만 원 이상' }
  ];
  var AUCTION_RATE = 0.10;
  function feeOf(price, channel) {
    if (channel === 'auction') return { rate: AUCTION_RATE, band: -1 };
    for (var i = 0; i < BANDS.length; i++) if (price < BANDS[i].max) return { rate: BANDS[i].rate, band: i };
    return { rate: BANDS[BANDS.length - 1].rate, band: BANDS.length - 1 };
  }

  /* ───────── 장터 물건 (실제 소장품) ───────── */
  var ALL = window.TJ_PHOTO_ITEMS || [];
  var byNo = {};
  ALL.forEach(function (it) { if (!byNo[it.no]) byNo[it.no] = it; });
  // con: true = "위탁품 예시" 로 보여 줄 것 (실제는 TJ 소장품)
  var PICKS = [
    ['AMKC231124147', 0], ['ABAC170420061', 0], ['AMKC231124150', 1], ['APAC161105096', 1],
    ['AMAC231229162', 0], ['ABKC240105001', 0], ['APKW151112973', 0], ['ABAC160204012', 1],
    ['AMKC231124149', 1], ['APAC170411041', 0], ['AMAC231105138', 0], ['APAP150824924', 1],
    ['ABAC170515070', 0], ['AMKC231124152', 1], ['APKC250519082', 0], ['ABAC250312044', 0],
    ['AMKC250831799', 0], ['APAC150912949', 0]
  ];
  var MARKET = [];
  PICKS.forEach(function (p, i) {
    var it = byNo[p[0]];
    if (it && it.img && it.img.length) MARKET.push({ it: it, con: !!p[1], order: i });
  });

  var CAT = { MAP: '옛 지도', BOOK: '고서·책', PRINT: '판화·인쇄물', OBJECT: '물건' };
  var TIER = {
    A: { rank: 1, band: '10만 원 미만' },
    B: { rank: 2, band: '10만 ~ 60만 원대' },
    C: { rank: 3, band: '60만 ~ 250만 원대' },
    D: { rank: 4, band: '250만 원 이상' }
  };
  function tierOf(it) { return TIER[it.tier] || { rank: 9, band: '가격 문의' }; }
  function shortTitle(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); n = n || 90; return t.length > n ? t.slice(0, n - 1) + '…' : t; }
  function yearOf(it) { return it.year ? String(it.year) : '연대 미상'; }
  function yearNum(it) { return it.yearNum || 9999; }
  function cleanMaker(m) { m = String(m || '').replace(/\s+/g, ' ').trim(); return m.length > 110 ? m.slice(0, 108) + '…' : m; }

  /* ───────── 사진 + 글자 카드 대체 ───────── */
  if (window.TJPhoto) {
    TJPhoto.onMissing = function (img) {
      var ph = img.closest('.ph'); if (ph) ph.classList.add('no-photo');
      var th = img.closest('.thumb');
      if (th) {
        th.hidden = true;
        var row = th.parentNode;
        if (row && !$$('.thumb:not([hidden])', row).length) row.hidden = true;
      }
    };
  }
  // 대체 카드는 제목을 다시 쓰지 않는다 (제목은 카드 아래 이름표에 이미 있음)
  function photo(it, o) {
    o = o || {};
    var id = it.img[o.idx || 0];
    var img = id && window.TJPhoto ? TJPhoto.tag(id, { w: o.w || 480, alt: o.alt != null ? o.alt : '', cls: 'ph-img', eager: o.eager }) : '';
    return '<div class="ph' + (o.cls ? ' ' + o.cls : '') + (img ? '' : ' no-photo') + '">' +
      '<div class="ph-fb" aria-hidden="true"><span class="fb-cat">' + esc(CAT[it.cat] || it.cat) + '</span>' +
      '<span class="fb-year">' + esc(it.year || '—') + '</span><span class="fb-note">사진 준비 중</span></div>' + img + '</div>';
  }

  function labelHTML(con, big) {
    return con
      ? '<span class="lab lab--con' + (big ? ' lab--big' : '') + '">위탁품 예시 · SAMPLE</span>'
      : '<span class="lab lab--own' + (big ? ' lab--big' : '') + '">TJ 소장품</span>';
  }
  var SEAL = '<span class="seal" title="TJKIM 검수 완료"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg><span class="seal-t">TJKIM<br>검수</span></span>';

  function card(m) {
    var it = m.it, t = tierOf(it);
    return '<article class="tag-card' + (m.con ? ' is-con' : '') + '">' +
      '<a class="tc-link" href="#/item/' + encodeURIComponent(it.no) + '">' +
        photo(it, { w: 480, cls: 'ph--card' }) +
        '<div class="tc-body">' +
          '<div class="tc-labels">' + labelHTML(m.con) + '</div>' +
          (m.con ? '<p class="tc-real">실제는 TJ 소장품</p>' : '') +
          '<h3 class="tc-title">' + esc(shortTitle(it.title)) + '</h3>' +
          '<p class="tc-meta">' + esc(yearOf(it)) + ' · ' + esc(CAT[it.cat] || it.cat) + '</p>' +
          '<p class="tc-price"><span class="band">' + esc(t.band) + '</span> <small>가격대 예시</small></p>' +
        '</div>' +
      '</a>' + SEAL +
    '</article>';
  }

  /* ───────── 첫 화면 꼬리표 ───────── */
  function renderHero() {
    var pick = [MARKET[0], MARKET[2], MARKET[3]].filter(Boolean);
    $('#heroTags').innerHTML = pick.map(function (m, i) {
      return '<a class="hang hang--' + i + (m.con ? ' is-con' : '') + '" href="#/item/' + encodeURIComponent(m.it.no) + '">' +
        '<span class="hang-hole" aria-hidden="true"></span>' +
        photo(m.it, { w: 520, cls: 'ph--hang', eager: true }) +
        '<span class="hang-body">' + labelHTML(m.con) +
        '<span class="hang-title">' + esc(shortTitle(m.it.title, 54)) + '</span>' +
        '<span class="hang-year mono">' + esc(yearOf(m.it)) + '</span></span></a>';
    }).join('');
  }

  /* ───────── 장터 ───────── */
  var F = { src: 'all', cat: 'all', sort: 'new' };
  function renderMarket() {
    var list = MARKET.filter(function (m) {
      if (F.src === 'own' && m.con) return false;
      if (F.src === 'con' && !m.con) return false;
      if (F.cat !== 'all' && m.it.cat !== F.cat) return false;
      return true;
    });
    list.sort(function (a, b) {
      if (F.sort === 'old') return yearNum(a.it) - yearNum(b.it);
      if (F.sort === 'low') return tierOf(a.it).rank - tierOf(b.it).rank || a.order - b.order;
      if (F.sort === 'high') return tierOf(b.it).rank - tierOf(a.it).rank || a.order - b.order;
      return a.order - b.order;
    });
    $('#grid').innerHTML = list.length ? list.map(card).join('') : '<p class="empty">조건에 맞는 물건이 없어요.</p>';
    var nCon = list.filter(function (m) { return m.con; }).length;
    $('#mktCount').textContent = list.length + '점 · 소장품 ' + (list.length - nCon) + ' · 위탁품 예시 ' + nCon;
  }
  $$('[data-f-src]').forEach(function (b) {
    b.addEventListener('click', function () {
      F.src = b.dataset.fSrc;
      $$('[data-f-src]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderMarket();
    });
  });
  $$('[data-f-cat]').forEach(function (b) {
    b.addEventListener('click', function () {
      F.cat = b.dataset.fCat;
      $$('[data-f-cat]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderMarket();
    });
  });
  $('#sortSel').addEventListener('change', function () { F.sort = this.value; renderMarket(); });

  /* ───────── 계산기 ───────── */
  var calcPrice = $('#calcPrice');
  function channel() { var r = $('input[name="channel"]:checked'); return r ? r.value : 'site'; }
  function renderBands(active) {
    $('#bands tbody').innerHTML = BANDS.map(function (b, i) {
      return '<tr' + (i === active ? ' class="on"' : '') + '><td>' + b.label + '</td><td class="mono">' + Math.round(b.rate * 100) + '%</td></tr>';
    }).join('');
  }
  function calc() {
    var p = num(calcPrice.value), ch = channel(), f = feeOf(p, ch);
    var fee = p * f.rate;
    $('#outRate').textContent = Math.round(f.rate * 100) + '%' + (ch === 'auction' ? ' (경매)' : '');
    $('#outFee').textContent = p ? won(fee) : '—';
    $('#outNet').textContent = p ? won(p - fee) : '—';
    $('#outBuy').innerHTML = p
      ? '바로 매입을 고르면 약 <b class="mono">' + won(p * 0.5) + ' ~ ' + won(p * 0.6) + '</b> 에 즉시 받을 수 있어요 <small>(예상가의 50~60%, 예시)</small>'
      : '예상 판매가를 넣어 보세요.';
    renderBands(f.band);
    $('#bands').classList.toggle('dim', ch === 'auction');
  }
  calcPrice.addEventListener('input', function () {
    var p = num(this.value);
    this.value = p ? p.toLocaleString('ko-KR') : '';
    calc();
  });
  $$('.calc [data-price]').forEach(function (b) {
    b.addEventListener('click', function () { calcPrice.value = (+b.dataset.price).toLocaleString('ko-KR'); calc(); });
  });
  $$('input[name="channel"]').forEach(function (r) { r.addEventListener('change', calc); });

  /* ───────── 내 위탁 (localStorage) ───────── */
  var KEY = 'tj018.consign.v1';
  var STAGES = [
    { step: 0, name: '사진 접수', next: '1차 의견 받기' },
    { step: 1, name: '1차 의견 도착', next: '입고하기' },
    { step: 2, name: '입고 완료', next: '검수·촬영 시작' },
    { step: 3, name: '검수·촬영 중', next: '판매 시작' },
    { step: 4, name: '판매 중', next: '판매됨 (데모)' },
    { step: 4, name: '판매 완료 · 정산 대기', next: '정산하기' },
    { step: 4, name: '정산 완료', next: '' }
  ];
  var STEP_NAMES = ['사진 보내기', '1차 의견', '입고', '검수·촬영', '판매·정산'];

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  var items = load();

  function estOf(x) { return x.wish || ({ MAP: 600000, BOOK: 400000, PRINT: 250000 }[x.cat] || 400000); }
  function today(off) {
    var d = new Date(); d.setDate(d.getDate() + (off || 0));
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }

  function dashRow(x) {
    var st = STAGES[x.stage], step = st.step, est = estOf(x);
    var f = feeOf(est, x.channel), fee = est * f.rate;
    var track = STEP_NAMES.map(function (n, i) {
      var cls = i < step || x.stage === 6 ? 'done' : i === step ? 'now' : '';
      return '<li class="' + cls + '"' + (i === step ? ' aria-current="step"' : '') + '><span class="dot" aria-hidden="true"></span><span>' + n + '</span></li>';
    }).join('');
    var info = '';
    if (x.stage === 0) info = '<p>사진 ' + (x.photos || 0) + '장 접수. 3일 안에 1차 의견을 드려요 (예시).</p>';
    else if (x.stage === 1) info = '<p class="opinion"><b>1차 의견 (예시)</b> 받을 수 있어요. 예상 판매가 약 <b class="mono">' + won(est) + '</b>. 바로 매입이면 약 <span class="mono">' + won(est * 0.55) + '</span>. 실물 검수 뒤 달라질 수 있어요.</p>';
    else if (x.stage === 2) info = '<p>' + esc(x.inDate || today()) + ' 입고. 위탁 계약서·인수증 발급 (예시).</p>';
    else if (x.stage === 3) info = '<p>연대·상태 확인, 설명문 작성, 사진 촬영 중. 공개 전 확인 요청을 보내 드려요.</p>';
    if (x.stage >= 4) {
      info = '<dl class="settle">' +
        '<div><dt>' + (x.stage === 4 ? '판매가 (예시)' : '판매가 (데모)') + '</dt><dd class="mono">' + won(est) + '</dd></div>' +
        '<div><dt>수수료 ' + Math.round(f.rate * 100) + '%</dt><dd class="mono">− ' + won(fee) + '</dd></div>' +
        '<div class="net"><dt>' + (x.stage === 6 ? '정산 완료' : '정산 예정액') + '</dt><dd class="mono">' + won(est - fee) + '</dd></div>' +
        (x.stage >= 5 ? '<div><dt>정산일</dt>' + (x.stage === 6 ? '<dd class="mono">' + esc(x.paidDate || today()) : '<dd>구매 확정 후 7일 (예시)') + '</dd></div>' : '') +
      '</dl>';
    }
    var chSel = x.stage <= 4
      ? '<label class="ch-sel"><span>판매 길</span><select data-ch="' + x.id + '"><option value="site"' + (x.channel !== 'auction' ? ' selected' : '') + '>장터 고정가</option><option value="auction"' + (x.channel === 'auction' ? ' selected' : '') + '>월간 경매 (010)</option></select></label>'
      : '<span class="ch-fixed">' + (x.channel === 'auction' ? '월간 경매 (010)' : '장터 고정가') + '</span>';
    return '<article class="dash-item" data-id="' + x.id + '">' +
      '<div class="di-head">' +
        '<div><p class="di-cat">' + esc(CAT[x.cat] || '') + (x.era ? ' · ' + esc(x.era) : '') + (x.size ? ' · ' + esc(x.size) : '') + '</p>' +
        '<h3>' + esc(x.name) + '</h3></div>' +
        '<span class="di-status s' + x.stage + '">' + st.name + '</span>' +
      '</div>' +
      '<ol class="track" aria-label="진행 단계">' + track + '</ol>' +
      '<div class="di-body">' + info + '</div>' +
      '<div class="di-actions">' + chSel +
        (st.next ? '<button type="button" class="btn btn--primary btn--sm" data-next="' + x.id + '">다음 단계 → ' + st.next + '</button>' : '<span class="done-t">끝 · 정산 명세서 발급 (예시)</span>') +
        '<button type="button" class="btn btn--text btn--sm" data-del="' + x.id + '" aria-label="' + esc(x.name) + ' 지우기">지우기</button>' +
      '</div>' +
    '</article>';
  }

  function renderDash() {
    var list = $('#dashList');
    if (!items.length) {
      list.innerHTML = '<div class="dash-empty"><p>아직 맡긴 물건이 없어요.</p><p class="fine">위의 "사진 보내기" 양식으로 접수하거나, "예시 3점으로 채우기"를 눌러 보세요.</p></div>';
    } else {
      list.innerHTML = items.map(dashRow).join('');
    }
    var going = 0, sold = 0, due = 0, paid = 0;
    items.forEach(function (x) {
      var est = estOf(x), net = est * (1 - feeOf(est, x.channel).rate);
      if (x.stage <= 4) going++;
      if (x.stage >= 5) sold++;
      if (x.stage === 5) due += net;
      if (x.stage === 6) paid += net;
    });
    $('#kpis').innerHTML =
      kpi('맡긴 물건', items.length + '점') + kpi('진행 · 판매 중', going + '점') + kpi('판매 완료', sold + '점') +
      kpi('정산 예정액', won(due), '예시') + kpi('정산 완료', won(paid), '예시');
  }
  function kpi(t, v, ex) { return '<div class="kpi"><p>' + t + (ex ? ' <small>' + ex + '</small>' : '') + '</p><p class="kpi-v mono">' + v + '</p></div>'; }

  $('#dashList').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var id = b.dataset.next || b.dataset.del;
    var x = items.filter(function (i) { return i.id === id; })[0]; if (!x) return;
    if (b.dataset.next) {
      x.stage = Math.min(6, x.stage + 1);
      if (x.stage === 2) x.inDate = today();
      if (x.stage === 6) x.paidDate = today();
      save(items); renderDash();
      var nb = $('[data-next="' + id + '"]') || $('.dash-item[data-id="' + id + '"] .done-t');
      if (nb && nb.focus) { if (nb.tagName !== 'BUTTON') nb.setAttribute('tabindex', '-1'); nb.focus(); }
      toast('"' + shortTitle(x.name, 24) + '" → ' + STAGES[x.stage].name);
    } else {
      items = items.filter(function (i) { return i.id !== id; });
      save(items); renderDash(); toast('지웠어요.');
    }
  });
  $('#dashList').addEventListener('change', function (e) {
    var s = e.target.closest('[data-ch]'); if (!s) return;
    var x = items.filter(function (i) { return i.id === s.dataset.ch; })[0]; if (!x) return;
    x.channel = s.value; save(items); renderDash();
    var again = $('[data-ch="' + x.id + '"]'); if (again) again.focus();
  });

  function uid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  $('#seedBtn').addEventListener('click', function () {
    var seed = [
      { name: '예시) 1800년대 서양 동아시아 지도 1점', cat: 'MAP', era: '1800년대', size: '40 x 52 cm', wish: 900000, stage: 3, channel: 'site', photos: 3 },
      { name: '예시) 선교사 여행기 프랑스어판 1권', cat: 'BOOK', era: '1900년대 초', size: '', wish: 450000, stage: 5, channel: 'site', photos: 4 },
      { name: '예시) 일본 목판화 1장', cat: 'PRINT', era: '1800년대 후반', size: '24 x 36 cm', wish: 0, stage: 1, channel: 'auction', photos: 2 }
    ];
    seed.forEach(function (s) { s.id = uid(); s.prov = '예시 데이터'; items.unshift(s); });
    save(items); renderDash(); toast('예시 3점을 넣었어요. 이름 앞에 "예시)"가 붙어 있어요.');
  });
  $('#clearBtn').addEventListener('click', function () {
    if (!items.length) return;
    items = []; save(items); renderDash(); toast('내 위탁 데모를 비웠어요.');
  });

  /* ───────── 사진 보내기 양식 ───────── */
  var form = $('#sendForm');
  form.wish.addEventListener('input', function () { var p = num(this.value); this.value = p ? p.toLocaleString('ko-KR') : ''; });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var err = [];
    if (!form.name.value.trim()) err.push('물건 이름');
    if (!form.prov.value.trim()) err.push('출처');
    if (!form.ok.checked) err.push('확인 체크');
    $$('.field, .check', form).forEach(function (f) { f.classList.remove('bad'); });
    if (err.length) {
      $('#formErr').textContent = err.join(', ') + ' 을(를) 채워 주세요.';
      if (!form.name.value.trim()) { form.name.closest('.field').classList.add('bad'); form.name.focus(); }
      else if (!form.prov.value.trim()) { form.prov.closest('.field').classList.add('bad'); form.prov.focus(); }
      else { form.ok.closest('.check').classList.add('bad'); form.ok.focus(); }
      return;
    }
    $('#formErr').textContent = '';
    var x = {
      id: uid(), name: form.name.value.trim(), cat: form.cat.value, era: form.era.value.trim(), size: form.size.value.trim(),
      wish: num(form.wish.value), prov: form.prov.value.trim(), photos: form.photos.files ? form.photos.files.length : 0,
      stage: 0, channel: 'site'
    };
    items.unshift(x); save(items); renderDash();
    form.reset();
    toast('접수했어요 (시안 · 전송 안 됨). "내 위탁"에서 진행을 볼 수 있어요.');
    document.getElementById('dash').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ───────── 물건 쪽 ───────── */
  var FAV = 'tj018.fav.v1';
  function favs() { try { return JSON.parse(localStorage.getItem(FAV)) || []; } catch (e) { return []; } }

  function renderItem(no) {
    var m = MARKET.filter(function (x) { return x.it.no === no; })[0];
    var v = $('#itemView');
    if (!m) { v.innerHTML = '<div class="wrap item-missing"><p>물건을 찾을 수 없어요.</p><a class="btn btn--ghost" href="#market">장터로</a></div>'; return; }
    var it = m.it, t = tierOf(it), isFav = favs().indexOf(it.no) >= 0;
    var thumbs = it.img.slice(0, 4).map(function (id, i) {
      return '<button type="button" class="thumb' + (i === 0 ? ' on' : '') + '" data-idx="' + i + '" aria-label="사진 ' + (i + 1) + ' 보기">' +
        (window.TJPhoto ? TJPhoto.tag(id, { w: 160, alt: '' }) : '') + '</button>';
    }).join('');
    var related = MARKET.filter(function (x) { return x !== m && x.it.cat === it.cat; }).slice(0, 4);
    var cond = it.cond ? shortTitle(it.cond, 160) : '';
    v.innerHTML =
      '<div class="wrap item">' +
        '<nav class="crumb" aria-label="위치"><a href="#market">← 장터</a> <span aria-hidden="true">/</span> ' + esc(CAT[it.cat] || it.cat) + '</nav>' +
        '<div class="item-grid">' +
          '<div class="gallery">' +
            '<div class="g-main">' + photo(it, { w: 1100, cls: 'ph--main', eager: true, alt: shortTitle(it.title, 80) }) + SEAL + '</div>' +
            (it.img.length > 1 ? '<div class="thumbs">' + thumbs + '</div>' : '') +
            '<p class="fine">사진 ' + it.img.length + '장 표시 · 촬영 원본 ' + (it.nimg || it.img.length) + '장</p>' +
          '</div>' +
          '<div class="item-info">' +
            '<div class="tc-labels">' + labelHTML(m.con, true) + '<span class="lab lab--chk">TJKIM 검수 완료</span></div>' +
            (m.con ? '<div class="con-box"><b>위탁품 예시 (실제는 TJ 소장품)</b><p>위탁품이 장터에서 어떻게 보이는지 보여 주는 예시입니다. 이 물건은 실제로 TJ Kim 이 가진 소장품이며, 다른 사람이 맡긴 물건이 아닙니다. 실제 위탁품은 위탁자 정보를 공개하지 않고 "출처 확인 완료" 여부만 표시합니다.</p></div>' : '') +
            '<h1 class="item-title">' + esc(it.title) + '</h1>' +
            '<dl class="specs">' +
              (it.maker ? '<div><dt>제작</dt><dd>' + esc(cleanMaker(it.maker)) + '</dd></div>' : '') +
              '<div><dt>연대</dt><dd>' + esc(yearOf(it)) + '</dd></div>' +
              (it.size ? '<div><dt>크기</dt><dd>' + esc(it.size) + '</dd></div>' : '') +
              '<div><dt>상태</dt><dd>' + (cond ? esc(cond) : '<span class="muted">입고 검수 때 기록 (시안)</span>') + '</dd></div>' +
              '<div><dt>번호</dt><dd class="mono">' + esc(it.no) + '</dd></div>' +
            '</dl>' +
            '<div class="buy">' +
              '<p class="buy-price"><span class="band">' + esc(t.band) + '</span><small>가격대 예시 (등급 ' + esc(it.tier || '—') + ')</small></p>' +
              '<div class="buy-btns">' +
                '<button type="button" class="btn btn--primary" id="askBtn">구매 문의</button>' +
                '<button type="button" class="btn btn--ghost" id="favBtn" aria-pressed="' + isFav + '">' + (isFav ? '관심 물건 ✓' : '관심 담기') + '</button>' +
              '</div>' +
              '<p class="fine">' + (m.con ? '위탁품은 판매가 확정되면 수수료를 뺀 금액이 위탁자에게 정산됩니다.' : '소장품은 TJ Kim 이 직접 판매합니다.') + ' 월간 경매(010)로 나올 수도 있어요.</p>' +
            '</div>' +
            '<section class="inspect" aria-labelledby="inspT">' +
              '<h2 id="inspT">' + SEAL + ' TJKIM 검수 노트 <span class="ex-chip">양식 시안</span></h2>' +
              '<ul class="checks">' +
                '<li><b>연대·제작</b> 이름표 기준 ' + esc(yearOf(it)) + (it.maker ? ' · 제작 정보 기록' : '') + '</li>' +
                '<li><b>크기</b> ' + (it.size ? esc(it.size) : '<span class="muted">입고 때 실측</span>') + '</li>' +
                '<li><b>상태</b> ' + (it.cond ? '상태 기록 있음' : '<span class="muted">입고 때 기록</span>') + '</li>' +
                '<li><b>촬영</b> ' + (it.nimg || it.img.length) + '장</li>' +
                '<li><b>출처</b> ' + (m.con ? '실제 위탁품이라면: 위탁자 입수 경위 확인서 접수 (예시)' : 'TJ Kim 구입 기록 보관 (내용 비공개)') + '</li>' +
              '</ul>' +
            '</section>' +
          '</div>' +
        '</div>' +
        (it.desc ? '<section class="desc"><h2>설명 <small>소장품 데이터 원문</small></h2><p>' + esc(it.desc) + (it.desc.length >= 400 && !/(\.\.\.|…)$/.test(it.desc) ? '…' : '') + '</p></section>' : '') +
        (related.length ? '<section class="related"><h2>같은 종류 더 보기</h2><div class="grid grid--4">' + related.map(card).join('') + '</div></section>' : '') +
      '</div>';

    $$('.thumb', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = +b.dataset.idx, main = $('.ph--main', v), img = $('.ph-img', main);
        $$('.thumb', v).forEach(function (x) { x.classList.toggle('on', x === b); });
        if (img && window.TJPhoto) {
          main.classList.remove('no-photo'); img.classList.remove('is-missing');
          delete img.dataset.tried; img.dataset.pid = it.img[idx];
          img.onerror = function () { TJPhoto._err(this); };
          img.src = TJPhoto.src(it.img[idx], 1100);
        }
      });
    });
    $('#askBtn').addEventListener('click', function () { toast('시안이라 전송되지 않아요. 실제로는 문의 양식이 열립니다.'); });
    $('#favBtn').addEventListener('click', function () {
      var f = favs(), i = f.indexOf(it.no), on = i < 0;
      if (on) f.push(it.no); else f.splice(i, 1);
      try { localStorage.setItem(FAV, JSON.stringify(f)); } catch (e) {}
      this.setAttribute('aria-pressed', String(on));
      this.textContent = on ? '관심 물건 ✓' : '관심 담기';
      toast(on ? '관심 물건에 담았어요 (이 브라우저에만).' : '관심 물건에서 뺐어요.');
    });
  }

  /* ───────── 길 찾기 (해시) ───────── */
  var lastHomeY = 0;
  function route() {
    var h = location.hash || '';
    var m = h.match(/^#\/item\/(.+)$/);
    var home = $('#homeView'), item = $('#itemView');
    if (m) {
      if (!home.hidden) lastHomeY = window.scrollY;
      home.hidden = true; item.hidden = false;
      renderItem(decodeURIComponent(m[1]));
      window.scrollTo(0, 0);
      var t = $('.item-title', item); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
      document.title = (t ? shortTitle(t.textContent, 40) + ' — ' : '') + 'TJKIM 위탁 판매 장터 (기획안 018 샘플)';
    } else {
      var wasItem = home.hidden;
      item.hidden = true; item.innerHTML = ''; home.hidden = false;
      document.title = 'TJKIM 위탁 판매 장터 — 기획안 018 샘플';
      var target = h.length > 1 ? document.getElementById(h.slice(1)) : null;
      if (target) target.scrollIntoView({ block: 'start' });
      else if (wasItem) window.scrollTo(0, lastHomeY);
    }
  }
  window.addEventListener('hashchange', route);

  /* ───────── 토스트 ───────── */
  var tt;
  function toast(msg) {
    var el = $('#toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, 3200);
  }

  /* ───────── 시작 ───────── */
  renderHero();
  renderMarket();
  calc();
  renderDash();
  if (location.hash) route();
})();
