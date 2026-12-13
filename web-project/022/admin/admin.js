/* 022 어드민 — 매장 계산대용 로컬 관리 화면
 * - 서버 없음, file:// 로 연다. 엑셀은 브라우저 안(SheetJS, vendor/)에서만 읽는다.
 * - 내부 열(원가·구매처·결제·신청·배송·MEMO·판매가 US$ 등)은 SECRET(메모리)에만 두고
 *   인쇄 · 내보내기 · localStorage · IndexedDB · 콘솔 어디에도 쓰지 않는다.
 *   저장 · 내보내기는 아래 publicRecord()/화이트리스트를 거친 값만 쓴다.
 */
(function () {
  'use strict';

  /* ───────── 작은 도구 ───────── */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hms(d) { d = d || new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function fmtN(n) { return Number(n).toLocaleString('ko-KR'); }
  function won(n) { return n == null || n === '' || isNaN(n) ? '' : '₩' + fmtN(n); }
  function paint() { return new Promise(function (r) { requestAnimationFrame(function () { setTimeout(r, 16); }); }); }
  function norm(h) { return String(h == null ? '' : h).normalize('NFC').trim().toLowerCase().replace(/[\s.]+/g, ''); }
  function normNo(s) { return String(s == null ? '' : s).normalize('NFC').trim().toUpperCase().replace(/\s+/g, ''); }
  function clean(v) {
    if (v == null) return '';
    if (typeof v === 'number') return String(v);
    return String(v).replace(/\r\n?/g, '\n').trim();
  }
  function toNum(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v;
    var s = String(v).replace(/[₩,\s원]/g, '');
    return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
  }

  var PREFIX = 'tj022admin.';
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { toast('브라우저 저장 공간에 쓰지 못했어요.'); } },
    del: function (k) { try { localStorage.removeItem(PREFIX + k); } catch (e) { /* 무시 */ } }
  };

  /* ───────── 정의 ───────── */
  var TABS = [
    { key: 'Books', cat: 'BOOK', label: '고서', alias: ['books', 'book', '고서'] },
    { key: 'Maps', cat: 'MAP', label: '고지도', alias: ['maps', 'map', '고지도', '지도'] },
    { key: 'Others', cat: 'OBJECT', label: '기타', alias: ['others', 'other', '기타'] },
    { key: 'Prints', cat: 'PRINT', label: '판화·엽서', alias: ['prints', 'print', '판화'] }
  ];
  var CAT_LABEL = { BOOK: '고서', MAP: '고지도', OBJECT: '기타', PRINT: '판화·엽서' };

  // 공개 열 · 매장 열 (정규화된 머리글 → 필드). 여기 없는 머리글은 모두 "내부 열"로 본다.
  var COLS = {
    rowNo: ['no', '번호'],
    no: ['item', 'itemno', 'item#', 'itemnumber', '품번'],
    title: ['title', '제목'],
    maker: ['maker(cn)', 'maker', '만든이'],
    type: ['type', '종류'],
    year: ['year', '연도'],
    size: ['size', '크기'],
    cond: ['condition', '상태'],
    image: ['image', '이미지'],
    descKo: ['작품설명(한글)'],
    descEn: ['작품설명(non-한글)'],
    site: ['site'],
    qty: ['qty', '수량'],
    loc: ['location', '위치'],
    price: ['정가(원)', '정가']
  };
  var COL_OF = {};
  Object.keys(COLS).forEach(function (f) { COLS[f].forEach(function (a) { COL_OF[a] = f; }); });
  var EXPECTED = ['no', 'title', 'maker', 'type', 'year', 'size'];
  // 내부 열 중 표에 바로 보일 몇 개 (나머지는 자세히 칸에서만)
  var SENS_TABLE = ['한국원가', '현지구입가', '판매가(us$)', '구매처'];
  // 공개 · 매장 필드 화이트리스트 — 저장(IndexedDB) 은 이것만 쓴다
  var PUBLIC_FIELDS = ['id', 'tab', 'cat', 'rowNo', 'no', 'title', 'maker', 'type', 'year', 'yearNum', 'size', 'cond', 'image', 'descKo', 'descEn', 'site'];
  var STORE_FIELDS = ['qty', 'loc', 'price'];

  var REPRO_RE = /영인|복제|reproduction|replica|facsimile|reprint|\bafter\b/i;

  var PACK = [
    { k: 1, sym: '①', name: '글라신 봉투', spec: '160×115 mm · 반투명 글라신', unit: '장', qty: 200, min: 50 },
    { k: 2, sym: '②', name: '봉인 스티커', spec: 'Ø40 mm 원형 · 크라프트/미색', unit: '장', qty: 480, min: 96 },
    { k: 3, sym: '③', name: '세트 띠지', spec: '45×230 mm · 크라프트지', unit: '장', qty: 150, min: 40 },
    { k: 4, sym: '④', name: '엽서 서랍 상자', spec: '안쪽 152×108×25 mm · 판지', unit: '개', qty: 30, min: 8 },
    { k: 5, sym: '⑤', name: '진품 이름표 카드', spec: '90×55 mm · 두꺼운 미색지', unit: '장', qty: 200, min: 50 },
    { k: 6, sym: '⑥', name: '방문 소인 도장', spec: 'Ø35 mm 고무 도장 · 손님이 직접', unit: '개', qty: 2, min: 1, tool: true },
    { k: 7, sym: '⑦', name: '쇼핑백', spec: '180×80×240 mm · 크라프트', unit: '장', qty: 80, min: 20 },
    { k: 8, sym: '⑧', name: '분홍 끈', spec: '폭 6 mm 리본 · 선물에만', unit: '회분', qty: 40, min: 10 }
  ];
  var PACK_BY = {};
  PACK.forEach(function (p) { PACK_BY[p.k] = p; });
  var SHOP_LINE = 'TJKIM COLLECTION · 연희우체국 2층';

  /* ───────── 상태 ───────── */
  var S = {
    view: 'load',
    source: null,          // {kind:'demo'|'file'|'idb', name, at, ms, report}
    items: [],             // 공개 + 매장 필드만
    byNo: new Map(),       // 정규화 품번 → [item]
    types: [],
    storeCols: !!LS.get('prefs', {}).storeCols,
    sensCols: false,       // 저장하지 않음
    remember: !!LS.get('prefs', {}).remember,
    // 찾기
    cat: '', page: 0, pageSize: 100, results: [], sel: -1, selItem: null,
    // 계산대
    cart: [], gift: false, pack: null, packManual: false, sug: [], sugIdx: -1,
    // 인쇄
    pmode: 'card',
    printList: LS.get('print', []),
    overrides: LS.get('auth', {}),   // 품번 → true(진품) / false(복제)
    lastUndo: null
  };
  // 내부 열: id → [[머리글, 값], ...]. 이 Map 은 화면 표시 말고는 아무 데도 쓰지 않는다.
  var SECRET = new Map();

  function savePrefs() { LS.set('prefs', { storeCols: S.storeCols, remember: S.remember }); }

  /* ───────── 재고 · 기록 ───────── */
  function loadStock() {
    var saved = LS.get('stock', null);
    var out = {};
    PACK.forEach(function (p) {
      var s = saved && saved[p.k];
      out[p.k] = { qty: s && isFinite(s.qty) ? s.qty : p.qty, min: s && isFinite(s.min) ? s.min : p.min };
    });
    return out;
  }
  var STOCK = loadStock();
  var SALES = LS.get('sales', []);
  var MOVES = LS.get('moves', []);
  function saveStock() { LS.set('stock', STOCK); }
  function saveSales() { LS.set('sales', SALES); }
  function saveMoves() { if (MOVES.length > 5000) MOVES = MOVES.slice(-5000); LS.set('moves', MOVES); }
  function addMove(k, delta, reason, ts) {
    var d = ts ? new Date(ts) : new Date();
    STOCK[k].qty += delta;
    MOVES.push({ ts: d.getTime(), date: ymd(d), time: hms(d), k: k, delta: delta, after: STOCK[k].qty, reason: reason });
  }
  function isLow(k) { return STOCK[k].qty <= STOCK[k].min; }

  /* ───────── 화면 전환 ───────── */
  var VIEWS = ['load', 'search', 'counter', 'print', 'stock', 'export'];
  function show(view) {
    if (VIEWS.indexOf(view) < 0) view = 'load';
    if (view !== 'search' && S.sensCols) setSens(false);
    S.view = view;
    $$('.view').forEach(function (v) { v.hidden = v.dataset.view !== view; });
    $$('.tab').forEach(function (t) { if (t.dataset.view === view) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
    if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
    if (view === 'search') { renderSearch(); setTimeout(function () { $('#q').focus(); }, 0); }
    if (view === 'counter') { renderCounter(); setTimeout(function () { $('#scanIn').focus(); }, 0); }
    if (view === 'print') renderPrint();
    if (view === 'stock') renderStock();
    if (view === 'export') renderExport();
  }

  function toast(msg, action) {
    var t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button type="button" class="btn btn-sm btn-onDark">' + esc(action.label) + '</button>' : '');
    t.hidden = false;
    if (action) $('button', t).onclick = function () { t.hidden = true; action.fn(); };
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, action ? 12000 : 4000);
  }

  /* ───────── 엑셀 불러오기 ───────── */
  var busy = {
    on: function (title) { $('#busyT').textContent = title; $('#busySteps').innerHTML = ''; $('#busy').hidden = false; },
    step: function (txt) {
      var ol = $('#busySteps');
      var last = ol.lastElementChild; if (last) last.classList.add('done');
      var li = document.createElement('li'); li.textContent = txt; ol.appendChild(li);
    },
    off: function () { $('#busy').hidden = true; }
  };

  function normSheet(n) { return String(n).normalize('NFC').toLowerCase().replace(/[\s_\-.]+/g, ''); }
  function matchSheets(names) {
    return TABS.map(function (t) {
      var hit = null;
      names.forEach(function (n) { if (!hit && t.alias.indexOf(normSheet(n)) >= 0) hit = n; });
      if (!hit) names.forEach(function (n) {
        // 예: "Books 2026", "Maps-1211" 처럼 뒤에 숫자만 붙은 이름
        var m = normSheet(n).match(/^([a-z가-힣]+)\d[\d]*$/);
        if (!hit && m && t.alias.indexOf(m[1]) >= 0) hit = n;
      });
      return { tab: t, sheet: hit };
    });
  }

  function parseRows(rows, tab, idStart) {
    var hi = -1;
    for (var i = 0; i < Math.min(12, rows.length); i++) {
      var ns = rows[i].map(norm);
      if (ns.indexOf('title') >= 0 && ns.some(function (x) { return COL_OF[x] === 'no'; })) { hi = i; break; }
      if (ns.indexOf('제목') >= 0 && ns.indexOf('품번') >= 0) { hi = i; break; }
    }
    if (hi < 0) return { error: '머리글 줄(Item · TITLE)을 찾지 못했어요', items: [], skipped: 0 };
    var map = {}, sens = [];
    rows[hi].forEach(function (h, ci) {
      var k = norm(h); if (!k) return;
      var f = COL_OF[k];
      if (f) { if (map[f] == null) map[f] = ci; }
      else sens.push([String(h).trim(), ci]);
    });
    var missing = EXPECTED.filter(function (f) { return map[f] == null; });
    var items = [], skipped = 0, id = idStart;
    function g(row, f) { return map[f] == null ? '' : clean(row[map[f]]); }
    for (var r = hi + 1; r < rows.length; r++) {
      var row = rows[r];
      var no = g(row, 'no'), title = g(row, 'title');
      if (!no && !title) { skipped++; continue; }
      var year = g(row, 'year');
      var ym = year.match(/1[0-9]{3}|20[0-9]{2}/);
      var it = {
        id: id++, tab: tab.key, cat: tab.cat,
        rowNo: g(row, 'rowNo'), no: no, title: title, maker: g(row, 'maker'), type: g(row, 'type'),
        year: year, yearNum: ym ? Number(ym[0]) : null, size: g(row, 'size'), cond: g(row, 'cond'),
        image: g(row, 'image'), descKo: g(row, 'descKo'), descEn: g(row, 'descEn'), site: g(row, 'site'),
        qty: map.qty == null ? null : toNum(row[map.qty]), loc: g(row, 'loc'),
        price: map.price == null ? null : toNum(row[map.price])
      };
      if (it.qty == null && map.qty != null && clean(row[map.qty])) it.qty = clean(row[map.qty]);
      items.push(it);
      var sv = [];
      for (var s = 0; s < sens.length; s++) {
        var v = row[sens[s][1]];
        if (v !== '' && v != null) sv.push([sens[s][0], v]);
      }
      if (sv.length) SECRET.set(it.id, sv);
    }
    return { items: items, skipped: skipped, missing: missing, sensCols: sens.length };
  }

  function loadFile(file) {
    if (!file) return;
    if (!/\.(xlsx|xls)$/i.test(file.name)) { toast('.xlsx 또는 .xls 파일만 읽어요.'); return; }
    if (typeof XLSX === 'undefined') { toast('엑셀 읽기 프로그램(vendor/xlsx.full.min.js)을 찾지 못했어요.'); return; }
    var t0 = performance.now();
    busy.on('엑셀 읽는 중 — ' + file.name);
    busy.step('파일 여는 중 (' + (file.size / 1048576).toFixed(1) + ' MB)');
    var buf;
    paint().then(function () { return file.arrayBuffer(); }).then(function (b) {
      buf = b;
      busy.step('탭 목록 확인');
      return paint();
    }).then(function () {
      var names = XLSX.read(buf, { type: 'array', bookSheets: true }).SheetNames;
      var matched = matchSheets(names);
      var want = matched.filter(function (m) { return m.sheet; });
      if (!want.length) throw new Error('Books · Maps · Others · Prints 탭이 없어요');
      busy.step(want.length + '개 탭 읽는 중 (나머지 ' + (names.length - want.length) + '개 탭은 건너뜀) — 몇 초 걸려요');
      return paint().then(function () {
        var wb = XLSX.read(buf, {
          type: 'array', dense: true, sheets: want.map(function (m) { return m.sheet; }),
          cellFormula: false, cellHTML: false, cellStyles: false, cellNF: false, cellDates: false, bookVBA: false
        });
        return { wb: wb, matched: matched, names: names };
      });
    }).then(function (ctx) {
      var all = [], report = [], idx = 0;
      SECRET.clear();
      var chain = Promise.resolve();
      ctx.matched.forEach(function (m) {
        chain = chain.then(function () {
          if (!m.sheet) { report.push({ tab: m.tab, sheet: null, count: 0, skipped: 0, error: '탭이 없어요' }); return; }
          busy.step(m.tab.key + ' 정리 중');
          return paint().then(function () {
            var ws = ctx.wb.Sheets[m.sheet];
            var rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', blankrows: false, raw: false, rawNumbers: true });
            var res = parseRows(rows, m.tab, idx);
            idx += res.items.length + 1;
            all = all.concat(res.items);
            report.push({ tab: m.tab, sheet: m.sheet, count: res.items.length, skipped: res.skipped, missing: res.missing || [], error: res.error, sensCols: res.sensCols });
            ctx.wb.Sheets[m.sheet] = null;
          });
        });
      });
      return chain.then(function () {
        buf = null; ctx.wb = null;
        var ms = performance.now() - t0;
        setData(all, { kind: 'file', name: file.name, at: Date.now(), ms: ms, report: report, ignored: ctx.names.length - report.filter(function (r) { return r.sheet; }).length });
        busy.step('끝 — ' + fmtN(all.length) + '점, ' + (ms / 1000).toFixed(1) + '초');
        if (S.remember) return persistCatalog();
      });
    }).then(function () {
      setTimeout(busy.off, 250);
      toast(fmtN(S.items.length) + '점을 불러왔어요 (' + (S.source.ms / 1000).toFixed(1) + '초).');
    }).catch(function (e) {
      busy.off();
      buf = null;
      // 오류 메시지에는 파일 내용이 들어가지 않는다 (SheetJS 오류 문구 · 우리 문구만)
      toast('엑셀을 읽지 못했어요: ' + (e && e.message ? String(e.message).slice(0, 120) : '알 수 없는 오류'));
    });
  }

  function loadDemo() {
    function go() {
      var src = window.TJ_ITEMS || [];
      var tabOf = { BOOK: TABS[0], MAP: TABS[1], OBJECT: TABS[2], PRINT: TABS[3] };
      var counts = { Books: 0, Maps: 0, Others: 0, Prints: 0 };
      SECRET.clear();
      var items = src.map(function (d, i) {
        var t = tabOf[d.cat] || TABS[2];
        counts[t.key]++;
        return {
          id: i, tab: t.key, cat: t.cat, rowNo: String(counts[t.key]), no: d.no || '', title: d.title || '', maker: d.maker || '',
          type: t.cat === 'OBJECT' ? 'OTHER' : t.cat, year: d.year || '', yearNum: d.yearNum || null, size: d.size || '', cond: d.cond || '',
          image: '', descKo: d.kor ? (d.desc || '') : '', descEn: d.kor ? '' : (d.desc || ''), site: '',
          qty: null, loc: '', price: null
        };
      });
      setData(items, {
        kind: 'demo', name: '예시 데이터 (assets/items-sample.js)', at: Date.now(), ms: performance.now() - t0, ignored: 0,
        report: TABS.map(function (t) { return { tab: t, sheet: '예시 · ' + t.key, count: counts[t.key], skipped: 0, missing: [] }; })
      });
      toast('예시 데이터 ' + fmtN(items.length) + '점 — 공개 열만 있어요.');
      show('search');
    }
    var t0 = performance.now();
    if (window.TJ_ITEMS) return go();
    var s = document.createElement('script');
    s.src = '../../assets/items-sample.js';
    s.onload = go;
    s.onerror = function () { toast('예시 데이터(../../assets/items-sample.js)를 찾지 못했어요.'); };
    document.head.appendChild(s);
  }

  function setData(items, source) {
    S.items = items;
    S.source = source;
    S.byNo = new Map();
    var types = {};
    items.forEach(function (it) {
      var k = normNo(it.no);
      if (k) { var a = S.byNo.get(k); if (a) a.push(it); else S.byNo.set(k, [it]); }
      if (it.type) types[it.type] = (types[it.type] || 0) + 1;
      it._hay = (it.no + ' ' + it.title + ' ' + it.maker + ' ' + it.year + ' ' + it.type + ' ' + CAT_LABEL[it.cat] + ' ' + it.cat).toLowerCase();
      it.reproAuto = REPRO_RE.test(it.title + ' ' + it.type + ' ' + it.maker);
    });
    S.types = Object.keys(types).sort(function (a, b) { return types[b] - types[a]; }).map(function (t) { return [t, types[t]]; });
    S.page = 0; S.sel = -1; S.selItem = null;
    renderSource(); renderReport(); fillTypeSel(); runSearch();
  }

  function unload() {
    S.items = []; S.byNo = new Map(); SECRET.clear(); S.source = null; S.types = []; S.results = []; S.selItem = null;
    setSens(false);
    renderSource(); renderReport(); fillTypeSel(); runSearch();
    toast('불러온 목록을 이 창에서 닫았어요.');
  }

  /* ───────── IndexedDB: 공개 + 매장 열만 ───────── */
  var DBN = 'tj022admin';
  function idb() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('IndexedDB 없음'));
      var r = indexedDB.open(DBN, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbDo(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction('kv', mode), st = tx.objectStore('kv'), out;
        var rq = fn(st);
        if (rq) rq.onsuccess = function () { out = rq.result; };
        tx.oncomplete = function () { db.close(); res(out); };
        tx.onerror = function () { db.close(); rej(tx.error); };
      });
    });
  }
  function publicRecord(it) {
    var o = {};
    PUBLIC_FIELDS.forEach(function (f) { o[f] = it[f] == null ? null : it[f]; });
    STORE_FIELDS.forEach(function (f) { o[f] = it[f] == null ? null : it[f]; });
    return o;
  }
  function persistCatalog() {
    if (!S.source || S.source.kind === 'demo') return Promise.resolve();
    var rec = {
      v: 1, savedAt: Date.now(), name: S.source.name, ms: S.source.ms,
      report: (S.source.report || []).map(function (r) { return { key: r.tab.key, sheet: r.sheet, count: r.count, skipped: r.skipped, missing: r.missing || [] }; }),
      ignored: S.source.ignored || 0,
      items: S.items.map(publicRecord)
    };
    return idbDo('readwrite', function (st) { return st.put(rec, 'catalog'); }).then(function () {
      renderRemember(rec); renderSource();
    }).catch(function () { toast('이 컴퓨터에 기억하지 못했어요 (브라우저 저장 공간).'); });
  }
  function readCatalog() { return idbDo('readonly', function (st) { return st.get('catalog'); }).catch(function () { return null; }); }
  function forgetCatalog() {
    return new Promise(function (res) {
      if (!window.indexedDB) return res();
      var r = indexedDB.deleteDatabase(DBN);
      r.onsuccess = r.onerror = r.onblocked = function () { res(); };
    }).then(function () {
      S.stored = null;
      renderRemember(null); renderSource();
    });
  }
  function renderRemember(rec) {
    S.stored = rec || null;
    var el = $('#rememberState');
    if (!rec) { el.textContent = '저장된 목록 없음'; el.classList.remove('on'); return; }
    var d = new Date(rec.savedAt);
    el.textContent = '저장됨: ' + rec.name + ' · ' + fmtN(rec.items.length) + '점 · ' + ymd(d) + ' ' + hms(d).slice(0, 5);
    el.classList.add('on');
  }
  function restoreCatalog() {
    return readCatalog().then(function (rec) {
      renderRemember(rec);
      if (!rec || !rec.items || S.items.length) return;
      var tabBy = {}; TABS.forEach(function (t) { tabBy[t.key] = t; });
      setData(rec.items, {
        kind: 'idb', name: rec.name, at: rec.savedAt, ms: rec.ms, ignored: rec.ignored,
        report: rec.report.map(function (r) { return { tab: tabBy[r.key], sheet: r.sheet, count: r.count, skipped: r.skipped, missing: r.missing }; })
      });
    });
  }

  /* ───────── 불러오기 화면 ───────── */
  function renderSource() {
    var p = $('#srcPill');
    if (!S.source) { p.textContent = '불러온 목록 없음'; p.className = 'srcpill'; return; }
    var how = S.source.kind === 'demo' ? '예시' : (S.stored ? '이 컴퓨터에 기억됨' : '메모리에만 · 창 닫으면 사라짐');
    p.innerHTML = '<b>' + esc(S.source.kind === 'demo' ? '예시 데이터' : S.source.name) + '</b> · <span class="mono">' + fmtN(S.items.length) + '</span>점 · ' + esc(how);
    p.className = 'srcpill on' + (S.source.kind === 'demo' ? ' demo' : '');
  }
  function renderReport() {
    var b = $('#reportBody');
    if (!S.source) { b.innerHTML = '<p class="empty">아직 불러온 엑셀이 없어요.</p>'; return; }
    var src = S.source, tot = 0, h = '';
    h += '<p class="rep-src"><b>' + esc(src.name) + '</b>' + (src.kind === 'idb' ? ' <span class="tag">이 컴퓨터에 기억된 목록</span>' : '') + '</p>';
    h += '<table class="grid rep"><thead><tr><th>탭</th><th>엑셀 탭 이름</th><th class="num">읽은 줄</th><th class="num">빈 줄</th><th>머리글 확인</th></tr></thead><tbody>';
    src.report.forEach(function (r) {
      tot += r.count;
      var chk = r.error ? '<span class="bad">' + esc(r.error) + '</span>' : (r.missing && r.missing.length ? '<span class="warn">없는 열: ' + esc(r.missing.join(', ')) + '</span>' : '<span class="ok">OK</span>');
      h += '<tr><td>' + esc(r.tab.key) + ' <span class="dim">' + esc(r.tab.label) + '</span></td><td class="mono">' + esc(r.sheet || '—') + '</td><td class="num mono">' + fmtN(r.count) + '</td><td class="num mono dim">' + fmtN(r.skipped || 0) + '</td><td>' + chk + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><th colspan="2">합계</th><th class="num mono">' + fmtN(tot) + '</th><th></th><th></th></tr></tfoot></table>';
    var dup = 0; S.byNo.forEach(function (a) { if (a.length > 1) dup += a.length; });
    h += '<p class="hint">';
    if (src.ms != null) h += '불러오기 <span class="mono">' + (src.ms / 1000).toFixed(1) + '초</span> · ';
    if (src.ignored) h += '다른 탭 <span class="mono">' + src.ignored + '</span>개는 읽지 않았어요 · ';
    h += '품번이 겹치는 줄 <span class="mono">' + fmtN(dup) + '</span>개 (계산대에서 고르게 해요)</p>';
    b.innerHTML = h;
  }

  /* ───────── 진품 / 복제 ───────── */
  function isGenuine(it) {
    var o = S.overrides[normNo(it.no)];
    if (o === true || o === false) return o;
    return !it.reproAuto;
  }
  function authBadge(g) { return g ? '<span class="auth g">진품</span>' : '<span class="auth r">복제</span>'; }

  /* ───────── 찾기 ───────── */
  function fillCatSeg() {
    var h = '<button type="button" class="segb" data-cat="" aria-pressed="' + (S.cat === '') + '">전체</button>';
    TABS.forEach(function (t) { h += '<button type="button" class="segb" data-cat="' + t.cat + '" aria-pressed="' + (S.cat === t.cat) + '">' + t.label + '</button>'; });
    $('#catSeg').innerHTML = h;
  }
  function fillTypeSel() {
    var sel = $('#typeSel'), cur = sel.value;
    sel.innerHTML = '<option value="">전체</option>' + S.types.slice(0, 60).map(function (t) { return '<option value="' + esc(t[0]) + '">' + esc(t[0]) + ' (' + t[1] + ')</option>'; }).join('');
    sel.value = cur && S.types.some(function (t) { return t[0] === cur; }) ? cur : '';
  }
  function runSearch() {
    var q = $('#q').value.trim().toLowerCase();
    var toks = q ? q.split(/\s+/) : [];
    var type = $('#typeSel').value, auth = $('#authSel').value;
    var yf = parseInt($('#yFrom').value, 10), yt = parseInt($('#yTo').value, 10);
    var qNo = normNo(q);
    var res = S.items.filter(function (it) {
      if (S.cat && it.cat !== S.cat) return false;
      if (type && it.type !== type) return false;
      if (!isNaN(yf) && !(it.yearNum >= yf)) return false;
      if (!isNaN(yt) && !(it.yearNum && it.yearNum <= yt)) return false;
      if (auth === 'g' && !isGenuine(it)) return false;
      if (auth === 'r' && isGenuine(it)) return false;
      for (var i = 0; i < toks.length; i++) if (it._hay.indexOf(toks[i]) < 0) return false;
      return true;
    });
    if (qNo && toks.length === 1) {
      // 품번이 정확히 / 앞부분이 맞는 것을 위로
      var rank = function (it) { var n = normNo(it.no); return n === qNo ? 0 : n.indexOf(qNo) === 0 ? 1 : 2; };
      res = res.map(function (it, i) { return [rank(it), i, it]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    }
    S.results = res;
    S.page = 0; S.sel = res.length ? 0 : -1;
    renderSearch();
  }
  function headCols() {
    var c = [['no', '품번'], ['cat', '분류'], ['title', '제목'], ['maker', '만든 이'], ['year', '연도'], ['type', '종류'], ['size', '크기'], ['auth', '진품/복제']];
    if (S.storeCols) c.push(['qty', 'QTY', 'store num'], ['loc', 'Location', 'store'], ['price', '정가 (원)', 'store num']);
    if (S.sensCols) SENS_TABLE.forEach(function (k) { c.push(['s:' + k, labelOfSens(k), 'sens']); });
    return c;
  }
  function labelOfSens(k) { return { '한국원가': '한국원가', '현지구입가': '현지구입가', '판매가(us$)': '판매가 (US$)', '구매처': '구매처' }[k] || k; }
  function sensVal(it, key) {
    var a = SECRET.get(it.id); if (!a) return '';
    for (var i = 0; i < a.length; i++) if (norm(a[i][0]) === key) return a[i][1];
    return '';
  }
  function renderSearch() {
    if (S.view !== 'search') return;
    var cols = headCols();
    $('#resHead').innerHTML = '<tr>' + cols.map(function (c) { return '<th class="c-' + c[0].replace(/[^a-z]/g, '') + ' ' + (c[2] || '') + '">' + esc(c[1]) + '</th>'; }).join('') + '</tr>';
    var n = S.results.length, ps = S.pageSize, pages = Math.max(1, Math.ceil(n / ps));
    if (S.page >= pages) S.page = pages - 1;
    var from = S.page * ps, slice = S.results.slice(from, from + ps);
    $('#resCount').textContent = S.items.length ? fmtN(n) + '건 / ' + fmtN(S.items.length) + '점' : '불러온 목록 없음';
    if (!S.items.length) {
      $('#resBody').innerHTML = '<tr><td colspan="' + cols.length + '" class="empty-row">먼저 <a href="#load" data-go="load">엑셀을 불러오거나 예시 데이터</a>를 여세요.</td></tr>';
    } else if (!n) {
      $('#resBody').innerHTML = '<tr><td colspan="' + cols.length + '" class="empty-row">맞는 소장품이 없어요.</td></tr>';
    } else {
      $('#resBody').innerHTML = slice.map(function (it, i) {
        var gi = from + i;
        return '<tr data-i="' + gi + '" tabindex="-1"' + (gi === S.sel ? ' class="sel" aria-selected="true"' : '') + '>' + cols.map(function (c) {
          var k = c[0], v;
          if (k === 'no') return '<td class="mono c-no">' + esc(it.no) + '</td>';
          if (k === 'cat') return '<td class="c-cat">' + esc(CAT_LABEL[it.cat]) + '</td>';
          if (k === 'title') return '<td class="c-title"><span class="clamp">' + esc(it.title) + '</span></td>';
          if (k === 'auth') return '<td>' + authBadge(isGenuine(it)) + '</td>';
          if (k === 'price') return '<td class="num mono store">' + esc(won(it.price)) + '</td>';
          if (k === 'qty') return '<td class="num mono store">' + esc(it.qty == null ? '' : it.qty) + '</td>';
          if (k === 'loc') return '<td class="store">' + esc(it.loc) + '</td>';
          if (k.indexOf('s:') === 0) return '<td class="sens">' + esc(sensVal(it, k.slice(2))) + '</td>';
          v = it[k];
          return '<td class="c-' + k + '">' + esc(v) + '</td>';
        }).join('') + '</tr>';
      }).join('');
    }
    // 쪽 넘기기
    var ph = '';
    if (pages > 1) {
      ph += '<button type="button" class="btn btn-sm" data-pg="prev"' + (S.page === 0 ? ' disabled' : '') + '>← 앞</button>';
      ph += '<span class="mono">' + (S.page + 1) + ' / ' + pages + ' 쪽</span>';
      ph += '<button type="button" class="btn btn-sm" data-pg="next"' + (S.page >= pages - 1 ? ' disabled' : '') + '>뒤 →</button>';
      ph += '<span class="hint">PageUp / PageDown</span>';
    }
    $('#pager').innerHTML = ph;
    $('#storeTgl').setAttribute('aria-pressed', S.storeCols);
    $('#sensTgl').setAttribute('aria-pressed', S.sensCols);
    renderDetail();
  }
  function selectRow(i, scroll) {
    if (!S.results.length) return;
    i = Math.max(0, Math.min(S.results.length - 1, i));
    var pg = Math.floor(i / S.pageSize);
    S.sel = i;
    if (pg !== S.page) { S.page = pg; renderSearch(); }
    else {
      $$('#resBody tr.sel').forEach(function (r) { r.classList.remove('sel'); r.removeAttribute('aria-selected'); });
      var tr = $('#resBody tr[data-i="' + i + '"]');
      if (tr) { tr.classList.add('sel'); tr.setAttribute('aria-selected', 'true'); }
      renderDetail();
    }
    if (scroll) { var r = $('#resBody tr[data-i="' + i + '"]'); if (r) r.scrollIntoView({ block: 'nearest' }); }
  }
  function renderDetail() {
    var d = $('#detail');
    var it = S.sel >= 0 ? S.results[S.sel] : null;
    S.selItem = it;
    if (!it) { d.innerHTML = '<p class="empty">목록에서 하나를 고르면 여기에 자세히 보여요.</p>'; return; }
    var g = isGenuine(it), ov = S.overrides[normNo(it.no)];
    var dupN = (S.byNo.get(normNo(it.no)) || []).length;
    var h = '<p class="d-no mono">' + esc(it.no) + (dupN > 1 ? ' <span class="tag">같은 품번 ' + dupN + '건</span>' : '') + '</p>';
    h += '<h2 class="d-title">' + esc(it.title || '(제목 없음)') + '</h2>';
    h += '<p class="d-chips"><span class="tag">' + esc(CAT_LABEL[it.cat]) + '</span>' + (it.type ? '<span class="tag">' + esc(it.type) + '</span>' : '') + authBadge(g) + '<span class="dim small">' + (ov == null ? '자동 판정' : '손으로 바꿈') + '</span></p>';
    h += '<dl class="kv">';
    [['만든 이', it.maker], ['연도', it.year], ['크기', it.size], ['상태', it.cond], ['엑셀 탭 · 줄', it.tab + ' · No. ' + (it.rowNo || '—')], ['Image', it.image], ['Site', it.site]].forEach(function (r) {
      if (r[1]) h += '<dt>' + esc(r[0]) + '</dt><dd' + (r[0] === 'Site' || r[0] === 'Image' ? ' class="mono small"' : '') + '>' + esc(r[1]) + '</dd>';
    });
    h += '</dl>';
    if (S.storeCols) {
      h += '<div class="d-sec store"><h3>매장 열</h3><dl class="kv"><dt>QTY</dt><dd class="mono">' + esc(it.qty == null ? '—' : it.qty) + '</dd><dt>Location</dt><dd>' + esc(it.loc || '—') + '</dd><dt>정가 (원)</dt><dd class="mono">' + esc(won(it.price) || '—') + '</dd></dl></div>';
    }
    if (S.sensCols) {
      var a = SECRET.get(it.id) || [];
      h += '<div class="d-sec sens"><h3>내부 열 <span class="small">화면에만 · 저장 · 인쇄 안 됨</span></h3>';
      h += a.length ? '<dl class="kv">' + a.map(function (p) { return '<dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd>'; }).join('') + '</dl>'
        : '<p class="dim small">' + (S.source && S.source.kind !== 'file' ? '이 목록에는 내부 열이 없어요 (' + (S.source.kind === 'demo' ? '예시 데이터' : '기억된 목록은 내부 열을 저장하지 않음') + ').' : '이 줄은 내부 열이 비어 있어요.') + '</p>';
      h += '</div>';
    }
    if (it.descKo) h += '<div class="d-sec"><h3>작품설명 (한글)</h3><p class="desc">' + esc(it.descKo) + '</p></div>';
    if (it.descEn) h += '<div class="d-sec"><h3>작품설명 (Non-한글)</h3><p class="desc">' + esc(it.descEn) + '</p></div>';
    h += '<div class="d-act"><button type="button" class="btn btn-primary btn-sm" data-act="cart">계산대에 담기</button><button type="button" class="btn btn-sm" data-act="label">이름표 목록에 넣기</button><button type="button" class="btn btn-sm btn-ghost" data-act="auth">' + (g ? '복제로 바꾸기' : '진품으로 바꾸기') + '</button></div>';
    d.innerHTML = h;
  }

  /* ───────── 내부 열 / 매장 열 ───────── */
  function setSens(on) {
    S.sensCols = !!on;
    document.body.classList.toggle('sens-on', S.sensCols);
    $('#sensBanner').hidden = !S.sensCols;
    $('#sensTgl').setAttribute('aria-pressed', S.sensCols);
    renderSearch();
  }
  function askSens() {
    if (S.sensCols) { setSens(false); return; }
    var dlg = $('#sensDlg');
    if (typeof dlg.showModal !== 'function') { if (window.confirm('내부 열을 화면에만 보일까요? 손님이 볼 수 있으면 취소하세요.')) setSens(true); return; }
    dlg.returnValue = '';
    dlg.showModal();
    dlg.onclose = function () { if (dlg.returnValue === 'ok') setSens(true); $('#sensTgl').focus(); };
  }

  /* ───────── 계산대 ───────── */
  function cartN() { return S.cart.reduce(function (s, l) { return s + l.qty; }, 0); }
  function lineFrom(it) {
    return { key: it.id + '|' + normNo(it.no), id: it.id, no: it.no, title: it.title, maker: it.maker, year: it.year, size: it.size, type: it.type, price: it.price, qty: 1, auto: !it.reproAuto, genuine: isGenuine(it), manual: S.overrides[normNo(it.no)] != null };
  }
  function addToCart(it) {
    var l = lineFrom(it);
    var ex = S.cart.filter(function (c) { return c.key === l.key; })[0];
    if (ex) { ex.qty++; flashMsg(it.no + ' 한 장 더 (' + ex.qty + '장)'); }
    else { S.cart.push(l); flashMsg('담음: ' + it.no); }
    onCartChange();
  }
  function addManual(no) {
    S.cart.push({ key: 'm|' + normNo(no) + '|' + Date.now(), id: null, no: no.trim(), title: '(목록에 없는 품번)', maker: '', year: '', size: '', type: '', price: null, qty: 1, auto: true, genuine: S.overrides[normNo(no)] != null ? S.overrides[normNo(no)] : true, manual: S.overrides[normNo(no)] != null });
    flashMsg('목록 밖 품번으로 담음: ' + no.trim());
    onCartChange();
  }
  function flashMsg(t, bad) { var m = $('#scanMsg'); m.textContent = t; m.className = 'scan-msg' + (bad ? ' bad' : ' ok'); }
  function onCartChange() { S.packManual = false; S.pack = null; renderCounter(); }

  function recommend() {
    var n = cartN(), g = 0;
    S.cart.forEach(function (l) { if (l.genuine) g += l.qty; });
    var p = {}, why = [];
    PACK.forEach(function (x) { p[x.k] = 0; });
    if (!n) return { p: p, why: ['물건을 담으면 장수 · 진품 · 선물 여부로 포장을 골라 드려요.'] };
    if (S.gift) {
      p[4] = Math.ceil(n / 20); p[8] = p[4];
      why.push('선물 → ④ 엽서 서랍 상자 + ⑧ 분홍 끈' + (p[4] > 1 ? ' (상자 하나에 20장까지, ' + p[4] + '개)' : ''));
    } else if (n <= 2) {
      p[1] = 1; p[2] = 1;
      why.push(n + '장 → ① 글라신 봉투 + ② 봉인 스티커 (기본)');
    } else {
      p[3] = Math.ceil(n / 10); p[2] = p[3];
      why.push(n + '장 → ③ 세트 띠지' + (p[3] > 1 ? ' ' + p[3] + '장 (띠지 하나에 10장까지)' : '') + ' + ② 스티커로 봉인');
    }
    if (g) { p[5] = g; why.push('진품 ' + g + '장 → ⑤ 진품 이름표 카드 ' + g + '장'); }
    if (n >= 11 || S.gift) { p[7] = 1; why.push((S.gift ? '선물' : n + '장') + ' → ⑦ 쇼핑백 1장'); }
    why.push('⑥ 방문 소인 도장은 손님이 직접 찍어요 (재고에서 빼지 않음)');
    return { p: p, why: why };
  }
  function renderCounter() {
    var tb = $('#cartBody');
    if (!S.cart.length) {
      tb.innerHTML = '<tr><td colspan="6" class="empty-row">품번을 입력하거나 스캔하세요.' + (S.items.length ? '' : ' (목록을 아직 안 불러왔어도 품번만으로 담을 수 있어요)') + '</td></tr>';
    } else {
      tb.innerHTML = S.cart.map(function (l, i) {
        return '<tr data-ci="' + i + '" tabindex="0" aria-label="' + esc(l.no + ' ' + l.title) + ' — Delete 키로 빼기">' +
          '<td class="mono dim">' + (i + 1) + '</td>' +
          '<td class="mono c-no">' + esc(l.no) + '</td>' +
          '<td><span class="clamp">' + esc(l.title) + '</span>' + (l.year ? ' <span class="dim small">' + esc(l.year) + '</span>' : '') + '</td>' +
          '<td><button type="button" class="authbtn ' + (l.genuine ? 'g' : 'r') + '" data-cact="auth" aria-pressed="' + (!l.genuine) + '" title="눌러서 진품 / 복제 바꾸기">' + (l.genuine ? '진품' : '복제') + '</button>' + (l.manual ? '<span class="dim small"> 손으로</span>' : '<span class="dim small"> 자동</span>') + '</td>' +
          '<td class="qtycell"><button type="button" class="step" data-cact="dec" aria-label="한 장 빼기">−</button><span class="mono">' + l.qty + '</span><button type="button" class="step" data-cact="inc" aria-label="한 장 더">+</button></td>' +
          '<td><button type="button" class="xbtn" data-cact="del" aria-label="' + esc(l.no) + ' 빼기">×</button></td></tr>';
      }).join('');
    }
    var genuineN = S.cart.reduce(function (s, l) { return s + (l.genuine ? l.qty : 0); }, 0);
    $('#cartSum').textContent = S.cart.length + '점 · ' + cartN() + '장 · 진품 ' + genuineN + '장';
    var rec = recommend();
    if (!S.packManual || !S.pack) S.pack = rec.p;
    $('#packMode').textContent = S.packManual ? '손으로 고침' : '자동';
    $('#packMode').className = 'hint' + (S.packManual ? ' warn' : '');
    $('#packWhy').innerHTML = rec.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('');
    $('#packBody').innerHTML = PACK.map(function (p) {
      var use = S.pack[p.k] || 0, left = STOCK[p.k].qty - (p.tool ? 0 : use);
      var low = !p.tool && left <= STOCK[p.k].min;
      return '<tr class="' + (use ? 'use' : 'nouse') + (low ? ' low' : '') + '"><td><span class="sym">' + p.sym + '</span> ' + esc(p.name) + (p.tool ? ' <span class="dim small">도구</span>' : '') + '</td>' +
        '<td class="qtycell">' + (p.tool ? '<span class="dim small">—</span>' : '<button type="button" class="step" data-pk="' + p.k + '" data-d="-1" aria-label="' + esc(p.name) + ' 하나 덜">−</button><span class="mono">' + use + '</span><button type="button" class="step" data-pk="' + p.k + '" data-d="1" aria-label="' + esc(p.name) + ' 하나 더">+</button>') + '</td>' +
        '<td class="num mono">' + fmtN(left) + ' ' + esc(p.unit) + (low ? ' <span class="lowtag">' + (left < 0 ? '부족' : '주문') + '</span>' : '') + '</td></tr>';
    }).join('');
    $('#saleBtn').disabled = !S.cart.length;
    $('#giftChk').checked = S.gift;
    // 정가 합계 (매장 열 켰을 때만)
    var sum = 0, has = false;
    S.cart.forEach(function (l) { if (typeof l.price === 'number') { sum += l.price * l.qty; has = true; } });
    var af = $('#amountFill');
    af.hidden = !(S.storeCols && has);
    af.textContent = '정가 합계 넣기 (' + won(sum) + ')';
    af.dataset.sum = sum;
    renderToday();
  }
  function renderToday() {
    var t = ymd(), list = SALES.filter(function (s) { return s.date === t; });
    var amt = list.reduce(function (s, x) { return s + (x.amount || 0); }, 0);
    var pcs = list.reduce(function (s, x) { return s + x.items.reduce(function (a, b) { return a + b.qty; }, 0); }, 0);
    $('#todaySum').textContent = list.length + '건 · ' + pcs + '장' + (amt ? ' · ' + won(amt) : '');
    $('#todayList').innerHTML = list.length ? list.slice().reverse().slice(0, 8).map(function (s) {
      return '<li><span class="mono">' + esc(s.time.slice(0, 5)) + '</span> <span class="mono dim">' + esc(s.id) + '</span> ' + esc(s.items.map(function (x) { return x.no; }).join(', ')) + ' <span class="dim">· ' + esc(packStr(s.pack)) + (s.gift ? ' · 선물' : '') + '</span>' + (s.amount ? ' <span class="mono">' + won(s.amount) + '</span>' : '') + '</li>';
    }).join('') : '<li class="dim">아직 없어요.</li>';
  }
  function packStr(p) {
    var a = [];
    PACK.forEach(function (x) { if (p && p[x.k]) a.push(x.sym + x.name + '×' + p[x.k]); });
    return a.join(' ') || '포장 없음';
  }

  function scanSubmit() {
    var inp = $('#scanIn'), v = inp.value.trim();
    if (S.sugIdx >= 0 && S.sug[S.sugIdx]) { pickSug(S.sugIdx); return; }
    if (!v) { flashMsg('품번을 입력하세요.', true); return; }
    var hits = S.byNo.get(normNo(v)) || [];
    if (hits.length === 1) { addToCart(hits[0]); inp.value = ''; closeSug(); return; }
    if (hits.length > 1) { openSug(hits.map(function (it) { return { it: it }; }), '같은 품번이 ' + hits.length + '건 있어요 — 골라 주세요 (↓ · Enter)'); return; }
    // 정확히 맞는 품번이 없으면 후보
    var q = v.toLowerCase(), qn = normNo(v), c = [];
    for (var i = 0; i < S.items.length && c.length < 8; i++) {
      var it = S.items[i];
      if (normNo(it.no).indexOf(qn) >= 0 || (q.length >= 2 && it._hay.indexOf(q) >= 0)) c.push({ it: it });
    }
    c.push({ manual: v });
    openSug(c, c.length > 1 ? '정확히 맞는 품번이 없어요 — 후보에서 골라 주세요' : '목록에 없는 품번이에요');
  }
  function openSug(list, msg) {
    S.sug = list; S.sugIdx = list.length === 1 ? 0 : -1;
    var ul = $('#suggest');
    ul.innerHTML = list.map(function (s, i) {
      if (s.manual) return '<li role="option" id="sg' + i + '" data-si="' + i + '" class="manual">‘<span class="mono">' + esc(s.manual) + '</span>’ 목록에 없이 그냥 담기</li>';
      return '<li role="option" id="sg' + i + '" data-si="' + i + '"><span class="mono">' + esc(s.it.no) + '</span> ' + esc(s.it.title) + ' <span class="dim small">' + esc(CAT_LABEL[s.it.cat]) + ' · ' + esc(s.it.year) + '</span></li>';
    }).join('');
    ul.hidden = false;
    $('#scanIn').setAttribute('aria-expanded', 'true');
    flashMsg(msg, true);
    hiSug();
  }
  function closeSug() { S.sug = []; S.sugIdx = -1; $('#suggest').hidden = true; $('#scanIn').setAttribute('aria-expanded', 'false'); $('#scanIn').removeAttribute('aria-activedescendant'); }
  function hiSug() {
    $$('#suggest li').forEach(function (li, i) { li.classList.toggle('on', i === S.sugIdx); li.setAttribute('aria-selected', i === S.sugIdx); });
    if (S.sugIdx >= 0) { $('#scanIn').setAttribute('aria-activedescendant', 'sg' + S.sugIdx); var li = $('#sg' + S.sugIdx); if (li) li.scrollIntoView({ block: 'nearest' }); }
  }
  function pickSug(i) {
    var s = S.sug[i]; if (!s) return;
    if (s.manual) addManual(s.manual); else addToCart(s.it);
    $('#scanIn').value = ''; closeSug(); $('#scanIn').focus();
  }

  function setOverride(no, genuine, autoGenuine) {
    var k = normNo(no);
    if (genuine === autoGenuine) delete S.overrides[k]; else S.overrides[k] = genuine;
    LS.set('auth', S.overrides);
  }

  function completeSale() {
    if (!S.cart.length) return;
    var amtRaw = $('#amountIn').value.replace(/[^\d]/g, '');
    var now = new Date(), date = ymd(now);
    var seq = SALES.filter(function (s) { return s.date === date; }).length + 1;
    var id = 'S' + date.replace(/-/g, '').slice(2) + '-' + (seq < 10 ? '0' : '') + seq;
    var pack = {};
    PACK.forEach(function (p) { if (!p.tool && S.pack[p.k]) pack[p.k] = S.pack[p.k]; });
    var sale = {
      id: id, ts: now.getTime(), date: date, time: hms(now), gift: S.gift,
      amount: amtRaw ? Number(amtRaw) : null,
      packAuto: !S.packManual,
      // 공개 열만: 품번 · 제목 · 장수 · 진품/복제
      items: S.cart.map(function (l) { return { no: l.no, title: l.title, qty: l.qty, genuine: l.genuine, manual: !!l.manual }; }),
      pack: pack
    };
    SALES.push(sale); saveSales();
    var low = [];
    Object.keys(pack).forEach(function (k) { addMove(Number(k), -pack[k], '판매 ' + id, now.getTime()); if (isLow(k)) low.push(PACK_BY[k].sym + PACK_BY[k].name); });
    saveStock(); saveMoves();
    // 진품 → 이름표 인쇄 목록
    var added = 0;
    S.cart.forEach(function (l) {
      if (!l.genuine) return;
      for (var q = 0; q < l.qty; q++) { S.printList.push({ no: l.no, title: l.title, maker: l.maker, year: l.year, size: l.size, genuine: true }); added++; }
    });
    if (added) LS.set('print', S.printList);
    var undo = { sale: sale, printAdded: added };
    S.cart = []; S.gift = false; S.pack = null; S.packManual = false;
    $('#amountIn').value = '';
    renderCounter(); updateStockDot();
    flashMsg('판매 완료 ' + id + (added ? ' · 이름표 ' + added + '장 인쇄 목록에 넣음' : ''));
    toast('판매 ' + id + ' 기록 · 포장재 차감' + (low.length ? ' · 주문 필요: ' + low.join(', ') : ''), { label: '되돌리기', fn: function () { undoSale(undo); } });
    $('#scanIn').focus();
  }
  function undoSale(u) {
    var i = SALES.indexOf(u.sale); if (i < 0) return;
    SALES.splice(i, 1); saveSales();
    Object.keys(u.sale.pack).forEach(function (k) { addMove(Number(k), u.sale.pack[k], '되돌림 ' + u.sale.id); });
    saveStock(); saveMoves();
    if (u.printAdded) { S.printList.splice(S.printList.length - u.printAdded, u.printAdded); LS.set('print', S.printList); }
    S.cart = u.sale.items.map(function (x) {
      var it = (S.byNo.get(normNo(x.no)) || [])[0];
      var l = it ? lineFrom(it) : { key: 'm|' + normNo(x.no) + '|' + Date.now(), id: null, no: x.no, title: x.title, maker: '', year: '', size: '', type: '', price: null, auto: true };
      l.qty = x.qty; l.genuine = x.genuine; l.manual = x.manual; return l;
    });
    S.gift = u.sale.gift;
    if (u.sale.amount) $('#amountIn').value = u.sale.amount;
    renderCounter(); updateStockDot();
    toast('판매 ' + u.sale.id + ' 를 되돌렸어요.');
  }

  /* ───────── 인쇄 ───────── */
  var MM = 'http://www.w3.org/2000/svg';
  function cardHTML(c) {
    var g = c.genuine !== false;
    return '<div class="lc">' +
      '<div class="lc-top"><span>' + esc(SHOP_LINE) + '</span><span class="lc-auth ' + (g ? 'g' : 'r') + '">' + (g ? '진품' : '복제') + '</span></div>' +
      '<div class="lc-no"><span class="mono">' + esc(c.no) + '</span><span class="lc-year">' + esc(c.year || '') + '</span></div>' +
      '<div class="lc-title">' + esc(c.title || '') + '</div>' +
      '<div class="lc-maker">' + esc(c.maker || '') + '</div>' +
      '<div class="lc-foot"><span>' + (c.size ? '크기 ' + esc(c.size) : '') + '</span><span class="mono">No. 9,136 중 1</span></div>' +
      '</div>';
  }
  function cropMarksCards(cols, rows, x0, y0, w, h) {
    var s = '', L = 5, gap = 2, i, x, y;
    for (i = 0; i <= cols; i++) {
      x = x0 + i * w;
      s += '<line x1="' + x + '" y1="' + (y0 - gap - L) + '" x2="' + x + '" y2="' + (y0 - gap) + '"/>';
      s += '<line x1="' + x + '" y1="' + (y0 + rows * h + gap) + '" x2="' + x + '" y2="' + (y0 + rows * h + gap + L) + '"/>';
    }
    for (i = 0; i <= rows; i++) {
      y = y0 + i * h;
      s += '<line x1="' + (x0 - gap - L) + '" y1="' + y + '" x2="' + (x0 - gap) + '" y2="' + y + '"/>';
      s += '<line x1="' + (x0 + cols * w + gap) + '" y1="' + y + '" x2="' + (x0 + cols * w + gap + L) + '" y2="' + y + '"/>';
    }
    return s;
  }
  function cardSheets(list, skip, crop) {
    var per = 10, cols = 2, rows = 5, w = 90, h = 55, x0 = 15, y0 = 11;
    var cells = [];
    for (var i = 0; i < skip; i++) cells.push(null);
    list.forEach(function (c) { cells.push(c); });
    if (!list.length) return '';
    var pages = Math.ceil(cells.length / per), out = '';
    for (var p = 0; p < pages; p++) {
      var hh = '<div class="sheet sheet-card" data-page="' + (p + 1) + '">';
      for (var j = 0; j < per; j++) {
        var c = cells[p * per + j];
        var x = x0 + (j % cols) * w, y = y0 + Math.floor(j / cols) * h;
        hh += '<div class="cell" style="left:' + x + 'mm;top:' + y + 'mm;width:' + w + 'mm;height:' + h + 'mm">' + (c ? cardHTML(c) : '') + '</div>';
      }
      if (crop) {
        hh += '<svg class="marks" viewBox="0 0 210 297" width="210mm" height="297mm" aria-hidden="true"><g stroke="#000" stroke-width=".2" fill="none">' + cropMarksCards(cols, rows, x0, y0, w, h) + '</g>' +
          '<g stroke="#999" stroke-width=".1" stroke-dasharray="1 1" fill="none"><rect x="' + x0 + '" y="' + y0 + '" width="' + cols * w + '" height="' + rows * h + '"/>' +
          '<line x1="' + (x0 + w) + '" y1="' + y0 + '" x2="' + (x0 + w) + '" y2="' + (y0 + rows * h) + '"/>' +
          [1, 2, 3, 4].map(function (r) { return '<line x1="' + x0 + '" y1="' + (y0 + r * h) + '" x2="' + (x0 + cols * w) + '" y2="' + (y0 + r * h) + '"/>'; }).join('') + '</g>' +
          '<text x="105" y="294" text-anchor="middle" font-size="2.2" fill="#777" font-family="IBM Plex Mono, Menlo, monospace">⑤ 진품 이름표 카드 90×55 mm · A4 ' + (p + 1) + '/' + pages + ' · 배율 100%</text></svg>';
      }
      out += hh + '</div>';
    }
    return out;
  }
  function stickerSymbol(id, dateTxt) {
    // 40 mm 원 (중심 20,20). 우정사업본부 소인 모양을 흉내 내지 않는 매장 고유 도안.
    return '<symbol id="' + id + '" viewBox="0 0 40 40">' +
      '<path id="' + id + 'r" d="M20,20 m-15.6,0 a15.6,15.6 0 1,1 31.2,0 a15.6,15.6 0 1,1 -31.2,0" fill="none"/>' +
      '<circle cx="20" cy="20" r="19.3" fill="none" stroke="#3B2A1E" stroke-width=".55"/>' +
      '<circle cx="20" cy="20" r="18.3" fill="none" stroke="#3B2A1E" stroke-width=".18"/>' +
      '<circle cx="20" cy="20" r="13.3" fill="none" stroke="#3B2A1E" stroke-width=".3"/>' +
      '<text font-family="IBM Plex Mono, Menlo, monospace" font-size="2.5" font-weight="600" fill="#3B2A1E"><textPath href="#' + id + 'r" textLength="96" lengthAdjust="spacing">TJKIM COLLECTION · YEONHUI-DONG 2F · </textPath></text>' +
      '<text x="20" y="13.6" text-anchor="middle" font-family="Apple SD Gothic Neo, Noto Sans KR, Malgun Gothic, sans-serif" font-size="2.6" font-weight="700" fill="#3B2A1E">연희우체국 2층</text>' +
      '<line x1="10.5" y1="15.6" x2="29.5" y2="15.6" stroke="#3B2A1E" stroke-width=".2"/>' +
      '<text x="11.2" y="22.2" font-family="IBM Plex Mono, Menlo, monospace" font-size="3.4" font-weight="600" fill="#3B2A1E">No.</text>' +
      '<line x1="18" y1="22.6" x2="29.2" y2="22.6" stroke="#3B2A1E" stroke-width=".25"/>' +
      '<line x1="10.5" y1="24.8" x2="29.5" y2="24.8" stroke="#3B2A1E" stroke-width=".2"/>' +
      '<text x="20" y="28.4" text-anchor="middle" font-family="IBM Plex Mono, Menlo, monospace" font-size="' + (dateTxt ? '2.4' : '2') + '" fill="#3B2A1E" letter-spacing=".25">' + esc(dateTxt || '9,136 중 1') + '</text>' +
      '</symbol>';
  }
  function stickerSheets(count, withDate, crop) {
    var per = 24, cols = 4, pitch = 45, x0 = 15, y0 = 13.5, D = 40;
    var pages = Math.ceil(count / per), out = '';
    var dt = withDate ? ymd().replace(/-/g, '.') : '';
    for (var p = 0; p < pages; p++) {
      var id = 'stk' + p, n = Math.min(per, count - p * per);
      var s = '<div class="sheet sheet-sticker" data-page="' + (p + 1) + '"><svg viewBox="0 0 210 297" width="210mm" height="297mm" aria-hidden="true"><defs>' + stickerSymbol(id, dt) + '</defs>';
      var marks = '', cuts = '';
      for (var j = 0; j < n; j++) {
        var cx = x0 + (j % cols) * pitch + pitch / 2, cy = y0 + Math.floor(j / cols) * pitch + pitch / 2;
        s += '<use href="#' + id + '" x="' + (cx - D / 2) + '" y="' + (cy - D / 2) + '" width="' + D + '" height="' + D + '"/>';
        if (crop) {
          cuts += '<circle cx="' + cx + '" cy="' + cy + '" r="20" />';
          var a = 20, L = 2.2, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          q.forEach(function (v) {
            var X = cx + v[0] * a, Y = cy + v[1] * a;
            marks += '<line x1="' + X + '" y1="' + Y + '" x2="' + (X - v[0] * L) + '" y2="' + Y + '"/><line x1="' + X + '" y1="' + Y + '" x2="' + X + '" y2="' + (Y - v[1] * L) + '"/>';
          });
        }
      }
      if (crop) {
        s += '<g fill="none" stroke="#999" stroke-width=".1" stroke-dasharray="1 1">' + cuts + '</g><g stroke="#000" stroke-width=".2" fill="none">' + marks + '</g>';
        s += '<text x="105" y="294" text-anchor="middle" font-size="2.2" fill="#777" font-family="IBM Plex Mono, Menlo, monospace">② 봉인 스티커 Ø40 mm · 점선 = 칼선 · A4 ' + (p + 1) + '/' + pages + ' · 배율 100%</text>';
      }
      out += s + '</svg></div>';
    }
    return out;
  }
  function printHTML() {
    var crop = $('#cropChk').checked;
    if (S.pmode === 'card') {
      var skip = Math.max(0, Math.min(9, parseInt($('#plSkip').value, 10) || 0));
      return cardSheets(S.printList, skip, crop);
    }
    var n = Math.max(1, Math.min(240, parseInt($('#stCount').value, 10) || 24));
    return stickerSheets(n, $('#stDate').checked, crop);
  }
  function renderPrint() {
    $$('[data-pmode]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.pmode === S.pmode); });
    $('#pcCard').hidden = S.pmode !== 'card';
    $('#pcSticker').hidden = S.pmode !== 'sticker';
    $('#plCount').textContent = S.printList.length + '장';
    $('#plList').innerHTML = S.printList.length ? S.printList.map(function (c, i) {
      return '<li><span class="mono">' + esc(c.no) + '</span> <span class="clamp1">' + esc(c.title) + '</span> ' + authBadge(c.genuine !== false) + '<button type="button" class="xbtn" data-pl="' + i + '" aria-label="' + esc(c.no) + ' 이름표 빼기">×</button></li>';
    }).join('') + '<li class="pl-clear"><button type="button" class="btn btn-sm btn-ghost" id="plClear">목록 비우기</button></li>' : '<li class="dim">비어 있어요. 계산대에서 진품을 팔면 자동으로 들어와요.</li>';
    var html = printHTML();
    $('#preview').innerHTML = html || '<p class="empty">이름표 목록이 비어 있어요.</p>';
    fitPreview();
  }
  function fitPreview() {
    var pv = $('#preview'); if (!pv || pv.offsetParent === null) return;
    var w = pv.clientWidth - 24;
    var z = Math.min(1, w / 793.7);
    pv.style.setProperty('--z', z.toFixed(3));
  }
  function addPrintByNo(v) {
    var hits = S.byNo.get(normNo(v)) || [];
    if (!hits.length) { toast('목록에서 ‘' + v + '’ 품번을 찾지 못했어요.'); return false; }
    var it = hits[0];
    S.printList.push({ no: it.no, title: it.title, maker: it.maker, year: it.year, size: it.size, genuine: isGenuine(it) });
    LS.set('print', S.printList);
    return true;
  }

  /* ───────── 포장재 재고 ───────── */
  function renderStock() {
    $('#stockBody').innerHTML = PACK.map(function (p) {
      var s = STOCK[p.k], low = !p.tool && s.qty <= s.min;
      return '<tr class="' + (low ? 'low' : '') + '" data-k="' + p.k + '"><td class="sym">' + p.sym + '</td><td><b>' + esc(p.name) + '</b>' + (p.tool ? ' <span class="dim small">도구 · 판매 때 안 줄어요</span>' : '') + '</td><td class="dim">' + esc(p.spec) + '</td>' +
        '<td class="num"><input type="number" class="numin mono" data-f="qty" value="' + s.qty + '" aria-label="' + esc(p.name) + ' 수량"> <span class="dim small">' + esc(p.unit) + '</span></td>' +
        '<td class="num"><input type="number" class="numin mono" data-f="min" value="' + s.min + '" min="0" aria-label="' + esc(p.name) + ' 주문 기준선"></td>' +
        '<td class="adj"><button type="button" class="step" data-adj="-10" aria-label="' + esc(p.name) + ' 10 빼기">−10</button><button type="button" class="step" data-adj="-1" aria-label="' + esc(p.name) + ' 1 빼기">−1</button><button type="button" class="step" data-adj="1" aria-label="' + esc(p.name) + ' 1 더하기">+1</button><button type="button" class="step" data-adj="10" aria-label="' + esc(p.name) + ' 10 더하기">+10</button></td>' +
        '<td>' + (low ? '<span class="lowtag">' + (s.qty < 0 ? '부족 — 숫자 확인' : '주문할 때') + '</span>' : '<span class="ok">넉넉</span>') + '</td></tr>';
    }).join('');
    var m = MOVES.slice(-30).reverse();
    $('#moveList').innerHTML = m.length ? m.map(function (x) {
      var p = PACK_BY[x.k];
      return '<li><span class="mono dim">' + esc(x.date.slice(5)) + ' ' + esc(x.time.slice(0, 5)) + '</span> ' + p.sym + ' ' + esc(p.name) + ' <span class="mono ' + (x.delta < 0 ? 'neg' : 'pos') + '">' + (x.delta > 0 ? '+' : '') + x.delta + '</span> → <span class="mono">' + x.after + '</span> <span class="dim">' + esc(x.reason) + '</span></li>';
    }).join('') : '<li class="dim">아직 변동이 없어요.</li>';
    updateStockDot();
  }
  function updateStockDot() {
    var n = PACK.filter(function (p) { return !p.tool && isLow(p.k); }).length;
    var d = $('#stockDot'); d.hidden = !n; d.textContent = n;
    d.setAttribute('aria-label', '주문 필요 ' + n + '종');
  }
  function stockAOA() {
    var aoa = [['번호', '기호', '이름', '크기 · 재료', '수량', '주문 기준선', '단위', '상태', '저장 시각']];
    var at = ymd() + ' ' + hms();
    PACK.forEach(function (p) {
      var s = STOCK[p.k];
      aoa.push([p.k, p.sym, p.name, p.spec, s.qty, s.min, p.unit, p.tool ? '도구' : (s.qty <= s.min ? '주문 필요' : '넉넉'), at]);
    });
    return aoa;
  }
  function exportStock() {
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.aoa_to_sheet(stockAOA());
    ws['!cols'] = [{ wch: 5 }, { wch: 5 }, { wch: 16 }, { wch: 30 }, { wch: 8 }, { wch: 11 }, { wch: 6 }, { wch: 10 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws, '포장재고');
    XLSX.writeFile(wb, '포장재고.xlsx', { compression: true });
    toast('포장재고.xlsx 를 저장했어요.');
  }
  function importStock(file) {
    if (!file) return;
    if (file.size > 2 * 1048576) { toast('포장재고 파일이 아닌 것 같아요 (너무 커요). 포장재고.xlsx 를 골라 주세요.'); return; }
    file.arrayBuffer().then(function (buf) {
      var wb = XLSX.read(buf, { type: 'array' });
      var name = wb.SheetNames.filter(function (n) { return normSheet(n) === '포장재고'; })[0] || wb.SheetNames[0];
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' });
      var hi = -1, col = {};
      for (var i = 0; i < Math.min(5, rows.length); i++) {
        var ns = rows[i].map(norm);
        if (ns.indexOf('수량') >= 0 && (ns.indexOf('번호') >= 0 || ns.indexOf('이름') >= 0)) {
          hi = i; ns.forEach(function (n, ci) { if (col[n] == null) col[n] = ci; }); break;
        }
      }
      if (hi < 0) throw new Error('‘번호 · 이름 · 수량’ 머리글이 있는 포장재고 엑셀이 아니에요');
      var n = 0, ts = Date.now();
      for (var r = hi + 1; r < rows.length; r++) {
        var row = rows[r], k = null;
        var num = col['번호'] != null ? parseInt(row[col['번호']], 10) : NaN;
        if (PACK_BY[num]) k = num;
        if (!k && col['이름'] != null) { var nm = norm(row[col['이름']]); PACK.forEach(function (p) { if (norm(p.name) === nm) k = p.k; }); }
        if (!k && col['기호'] != null) { var sy = String(row[col['기호']]).trim(); PACK.forEach(function (p) { if (p.sym === sy) k = p.k; }); }
        if (!k) continue;
        var q = toNum(row[col['수량']]);
        var mn = col['주문기준선'] != null ? toNum(row[col['주문기준선']]) : null;
        if (q != null && q !== STOCK[k].qty) addMove(k, q - STOCK[k].qty, '엑셀 가져오기', ts);
        if (mn != null) STOCK[k].min = mn;
        n++;
      }
      if (!n) throw new Error('맞는 포장재 줄이 없어요');
      saveStock(); saveMoves(); renderStock(); renderCounter();
      toast('포장재 ' + n + '종을 엑셀에서 가져왔어요.');
    }).catch(function (e) { toast('가져오지 못했어요: ' + (e && e.message ? String(e.message).slice(0, 100) : '')); });
  }

  /* ───────── 기록 내보내기 ───────── */
  function setRange(kind) {
    var t = new Date(), f = new Date(t);
    if (kind === 'week') f.setDate(t.getDate() - 6);
    if (kind === 'month') f = new Date(t.getFullYear(), t.getMonth(), 1);
    if (kind === 'all') {
      var first = SALES.concat(MOVES).reduce(function (m, x) { return x.date < m ? x.date : m; }, ymd(t));
      $('#exFrom').value = first;
    } else $('#exFrom').value = ymd(f);
    $('#exTo').value = ymd(t);
    $$('[data-range]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.range === kind); });
    renderExport();
  }
  function inRange(d) { var f = $('#exFrom').value, t = $('#exTo').value; return (!f || d >= f) && (!t || d <= t); }
  function renderExport() {
    if (!$('#exFrom').value) { setRange('today'); return; }
    var s = SALES.filter(function (x) { return inRange(x.date); }), m = MOVES.filter(function (x) { return inRange(x.date); });
    var pcs = s.reduce(function (a, x) { return a + x.items.reduce(function (b, y) { return b + y.qty; }, 0); }, 0);
    var amt = s.reduce(function (a, x) { return a + (x.amount || 0); }, 0);
    var used = {}; s.forEach(function (x) { Object.keys(x.pack).forEach(function (k) { used[k] = (used[k] || 0) + x.pack[k]; }); });
    $('#exSummary').innerHTML = '<div class="stat"><b class="mono">' + s.length + '</b><span>판매</span></div><div class="stat"><b class="mono">' + pcs + '</b><span>장</span></div><div class="stat"><b class="mono">' + (amt ? won(amt) : '—') + '</b><span>입력한 금액 합계</span></div><div class="stat"><b class="mono">' + m.length + '</b><span>재고 변동</span></div>' +
      '<p class="hint full">포장재 사용: ' + esc(packStr(used)) + '</p>';
  }
  function exportLogs() {
    var f = $('#exFrom').value, t = $('#exTo').value;
    var s = SALES.filter(function (x) { return inRange(x.date); }), m = MOVES.filter(function (x) { return inRange(x.date); });
    var wb = XLSX.utils.book_new();
    var a1 = [['날짜', '시간', '판매번호', '품목 수', '장수', '진품 장수', '선물', '포장 (실제 쓴 것)', '포장 추천대로', '금액 (원)']];
    s.forEach(function (x) {
      var pcs = 0, g = 0; x.items.forEach(function (y) { pcs += y.qty; if (y.genuine) g += y.qty; });
      a1.push([x.date, x.time, x.id, x.items.length, pcs, g, x.gift ? '선물' : '', packStr(x.pack), x.packAuto ? '예' : '손으로 고침', x.amount == null ? '' : x.amount]);
    });
    var a2 = [['날짜', '시간', '판매번호', '품번', '제목', '장수', '진품 / 복제', '판정']];
    s.forEach(function (x) { x.items.forEach(function (y) { a2.push([x.date, x.time, x.id, y.no, y.title, y.qty, y.genuine ? '진품' : '복제', y.manual ? '손으로' : '자동']); }); });
    var a3 = [['날짜', '시간', '번호', '포장재', '변화', '남은 수량', '사유']];
    m.forEach(function (x) { var p = PACK_BY[x.k]; a3.push([x.date, x.time, x.k, p.sym + ' ' + p.name, x.delta, x.after, x.reason]); });
    function sheet(aoa, w) { var ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = w.map(function (n) { return { wch: n }; }); return ws; }
    XLSX.utils.book_append_sheet(wb, sheet(a1, [11, 9, 12, 8, 6, 9, 6, 40, 12, 12]), '판매');
    XLSX.utils.book_append_sheet(wb, sheet(a2, [11, 9, 12, 18, 60, 6, 10, 8]), '판매품목');
    XLSX.utils.book_append_sheet(wb, sheet(a3, [11, 9, 6, 18, 7, 9, 22]), '포장기록');
    XLSX.utils.book_append_sheet(wb, sheet(stockAOA(), [5, 5, 16, 30, 8, 11, 6, 10, 20]), '포장재고');
    var fn = '022-판매포장기록-' + f.replace(/-/g, '') + (t && t !== f ? '-' + t.replace(/-/g, '') : '') + '.xlsx';
    XLSX.writeFile(wb, fn, { compression: true });
    toast(fn + ' 를 저장했어요 (판매 ' + s.length + '건).');
  }

  /* ───────── 이벤트 ───────── */
  function bind() {
    $$('.tab').forEach(function (t) { t.addEventListener('click', function () { show(t.dataset.view); }); });
    document.addEventListener('click', function (e) {
      var go = e.target.closest('[data-go]'); if (go) { e.preventDefault(); show(go.dataset.go); }
    });

    // 불러오기
    $('#fileInput').addEventListener('change', function (e) { loadFile(e.target.files[0]); e.target.value = ''; });
    var drop = $('#drop');
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('over'); }); });
    // 창 어디에 놓아도 브라우저가 파일을 열지 않게 하고, 불러오기 화면에서는 읽는다
    window.addEventListener('dragover', function (e) { e.preventDefault(); });
    window.addEventListener('drop', function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      if (S.view === 'stock') importStock(f); else { show('load'); loadFile(f); }
    });
    $('#demoBtn').addEventListener('click', loadDemo);
    $('#rememberChk').checked = S.remember;
    $('#rememberChk').addEventListener('change', function (e) {
      S.remember = e.target.checked; savePrefs();
      if (S.remember) { if (S.source && S.source.kind === 'file') persistCatalog().then(function () { toast('공개 열 + 매장 열만 이 컴퓨터에 기억했어요.'); }); else toast('다음에 엑셀을 불러오면 기억해요 (예시 데이터는 기억하지 않아요).'); }
      else forgetCatalog().then(function () { toast('기억을 끄고 저장된 목록을 지웠어요.'); });
    });
    $('#forgetBtn').addEventListener('click', function () { forgetCatalog().then(function () { toast('이 컴퓨터에 저장된 소장품 목록을 지웠어요.'); }); });
    $('#unloadBtn').addEventListener('click', unload);

    // 찾기
    fillCatSeg();
    var qt;
    $('#q').addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(runSearch, 90); });
    ['#typeSel', '#authSel', '#yFrom', '#yTo'].forEach(function (s) { $(s).addEventListener('change', runSearch); });
    $('#yFrom').addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(runSearch, 250); });
    $('#yTo').addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(runSearch, 250); });
    $('#catSeg').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      S.cat = b.dataset.cat; fillCatSeg(); runSearch();
    });
    $('#pageSize').addEventListener('change', function (e) { S.pageSize = Number(e.target.value); S.page = Math.floor(Math.max(0, S.sel) / S.pageSize); renderSearch(); });
    $('#pager').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pg]'); if (!b) return;
      S.page += b.dataset.pg === 'next' ? 1 : -1; S.sel = S.page * S.pageSize; renderSearch(); $('#resWrap').scrollTop = 0;
    });
    $('#resBody').addEventListener('click', function (e) { var tr = e.target.closest('tr[data-i]'); if (tr) selectRow(Number(tr.dataset.i)); });
    $('#resBody').addEventListener('dblclick', function (e) { var tr = e.target.closest('tr[data-i]'); if (tr) { selectRow(Number(tr.dataset.i)); addToCart(S.results[S.sel]); toast('계산대에 담았어요: ' + S.results[S.sel].no); } });
    $('#v-search').addEventListener('keydown', function (e) {
      if (e.target.matches('select, input[type=number]')) return;
      if (!S.results.length) return;
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); selectRow(S.sel + (k === 'ArrowDown' ? 1 : -1), true); }
      else if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); selectRow(S.sel + (k === 'PageDown' ? S.pageSize : -S.pageSize), true); $('#resWrap').scrollTop = 0; }
      else if (k === 'Enter' && (e.target.id === 'q' || e.target.closest('#resBody'))) {
        e.preventDefault(); var it = S.results[S.sel]; if (it) { addToCart(it); toast('계산대에 담았어요: ' + it.no + ' (계산대는 Alt+3)'); }
      }
    });
    $('#detail').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b || !S.selItem) return;
      var it = S.selItem;
      if (b.dataset.act === 'cart') { addToCart(it); toast('계산대에 담았어요: ' + it.no); }
      if (b.dataset.act === 'label') { S.printList.push({ no: it.no, title: it.title, maker: it.maker, year: it.year, size: it.size, genuine: isGenuine(it) }); LS.set('print', S.printList); toast('이름표 인쇄 목록에 넣었어요 (' + S.printList.length + '장).'); }
      if (b.dataset.act === 'auth') { setOverride(it.no, !isGenuine(it), !it.reproAuto); renderSearch(); }
    });
    $('#storeTgl').addEventListener('click', function () { S.storeCols = !S.storeCols; savePrefs(); renderSearch(); });
    $('#sensTgl').addEventListener('click', askSens);
    $('#sensOff').addEventListener('click', function () { setSens(false); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && S.sensCols) setSens(false); });
    window.addEventListener('beforeunload', function () { SECRET.clear(); });

    // 계산대
    var scan = $('#scanIn');
    scan.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !(e.ctrlKey || e.metaKey)) { e.preventDefault(); scanSubmit(); }
      else if (e.key === 'ArrowDown' && S.sug.length) { e.preventDefault(); S.sugIdx = Math.min(S.sug.length - 1, S.sugIdx + 1); hiSug(); }
      else if (e.key === 'ArrowUp' && S.sug.length) { e.preventDefault(); S.sugIdx = Math.max(-1, S.sugIdx - 1); hiSug(); }
      else if (e.key === 'Escape') { e.preventDefault(); scan.value = ''; closeSug(); flashMsg(''); }
    });
    scan.addEventListener('input', function () { if (S.sug.length) closeSug(); });
    $('#scanAdd').addEventListener('click', function () { scanSubmit(); scan.focus(); });
    $('#suggest').addEventListener('mousedown', function (e) { var li = e.target.closest('[data-si]'); if (li) { e.preventDefault(); pickSug(Number(li.dataset.si)); } });
    $('#cartBody').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cact]'); if (!b) return;
      var i = Number(b.closest('tr').dataset.ci), l = S.cart[i]; if (!l) return;
      var a = b.dataset.cact;
      if (a === 'inc') l.qty++;
      if (a === 'dec') { l.qty--; if (l.qty < 1) S.cart.splice(i, 1); }
      if (a === 'del') S.cart.splice(i, 1);
      if (a === 'auth') { l.genuine = !l.genuine; setOverride(l.no, l.genuine, l.auto); l.manual = S.overrides[normNo(l.no)] != null; }
      onCartChange();
      var row = $('#cartBody tr[data-ci="' + Math.min(i, S.cart.length - 1) + '"]');
      var again = row && $('[data-cact="' + a + '"]', row);
      if (again && a !== 'del') again.focus(); else if (row) row.focus(); else scan.focus();
    });
    $('#cartBody').addEventListener('keydown', function (e) {
      var tr = e.target.closest('tr[data-ci]'); if (!tr || e.target !== tr) return;
      var i = Number(tr.dataset.ci);
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); S.cart.splice(i, 1); onCartChange(); var r = $('#cartBody tr[data-ci="' + Math.min(i, S.cart.length - 1) + '"]'); (r || scan).focus(); }
      if (e.key === '+' || e.key === '=') { S.cart[i].qty++; onCartChange(); $('#cartBody tr[data-ci="' + i + '"]').focus(); }
      if (e.key === '-') { if (S.cart[i].qty > 1) { S.cart[i].qty--; onCartChange(); $('#cartBody tr[data-ci="' + i + '"]').focus(); } }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var n = $('#cartBody tr[data-ci="' + (i + (e.key === 'ArrowDown' ? 1 : -1)) + '"]'); if (n) n.focus(); else if (e.key === 'ArrowUp') scan.focus(); }
    });
    $('#cartClear').addEventListener('click', function () { S.cart = []; onCartChange(); scan.focus(); });
    $('#giftChk').addEventListener('change', function (e) { S.gift = e.target.checked; onCartChange(); });
    $('#packReset').addEventListener('click', function () { S.packManual = false; S.pack = null; renderCounter(); });
    $('#packBody').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pk]'); if (!b) return;
      var k = Number(b.dataset.pk);
      S.pack = Object.assign({}, S.pack); S.pack[k] = Math.max(0, (S.pack[k] || 0) + Number(b.dataset.d));
      S.packManual = true; renderCounter();
      var nb = $('#packBody [data-pk="' + k + '"][data-d="' + b.dataset.d + '"]'); if (nb) nb.focus();
    });
    $('#amountIn').addEventListener('input', function (e) {
      var d = e.target.value.replace(/[^\d]/g, '');
      e.target.value = d ? fmtN(Number(d)) : '';
    });
    $('#amountFill').addEventListener('click', function (e) { $('#amountIn').value = fmtN(Number(e.target.dataset.sum)); });
    $('#saleBtn').addEventListener('click', completeSale);

    // 인쇄
    $$('[data-pmode]').forEach(function (b) { b.addEventListener('click', function () { S.pmode = b.dataset.pmode; renderPrint(); }); });
    ['#plSkip', '#stCount', '#stDate', '#cropChk'].forEach(function (s) { $(s).addEventListener('change', renderPrint); });
    $('#plIn').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return; e.preventDefault();
      var v = e.target.value.trim(); if (!v) return;
      if (addPrintByNo(v)) { e.target.value = ''; renderPrint(); }
    });
    $('#plFromCart').addEventListener('click', function () {
      if (!S.cart.length) { toast('계산대가 비어 있어요.'); return; }
      S.cart.forEach(function (l) { for (var q = 0; q < l.qty; q++) S.printList.push({ no: l.no, title: l.title, maker: l.maker, year: l.year, size: l.size, genuine: l.genuine }); });
      LS.set('print', S.printList); renderPrint();
    });
    $('#plList').addEventListener('click', function (e) {
      if (e.target.id === 'plClear') { S.printList = []; LS.set('print', S.printList); renderPrint(); return; }
      var b = e.target.closest('[data-pl]'); if (!b) return;
      S.printList.splice(Number(b.dataset.pl), 1); LS.set('print', S.printList); renderPrint();
    });
    $('#printBtn').addEventListener('click', function () { window.print(); });
    window.addEventListener('beforeprint', function () {
      // 인쇄 화면의 시트만 인쇄. 다른 화면에서 Ctrl+P 를 누르면 안내만 나간다 (표 · 내부 열은 인쇄되지 않음).
      $('#printArea').innerHTML = S.view === 'print' ? printHTML() : '<div class="sheet sheet-note"><p>022 어드민 — 인쇄는 ‘인쇄’ 화면에서만 해요.</p></div>';
    });
    window.addEventListener('afterprint', function () { $('#printArea').innerHTML = ''; });
    window.addEventListener('resize', fitPreview);

    // 재고
    $('#stockBody').addEventListener('click', function (e) {
      var b = e.target.closest('[data-adj]'); if (!b) return;
      var k = Number(b.closest('tr').dataset.k), d = Number(b.dataset.adj);
      addMove(k, d, d > 0 ? '손으로 더함' : '손으로 뺌'); saveStock(); saveMoves(); renderStock();
      var nb = $('#stockBody tr[data-k="' + k + '"] [data-adj="' + d + '"]'); if (nb) nb.focus();
    });
    $('#stockBody').addEventListener('change', function (e) {
      var inp = e.target.closest('.numin'); if (!inp) return;
      var k = Number(inp.closest('tr').dataset.k), v = parseInt(inp.value, 10);
      if (isNaN(v)) { renderStock(); return; }
      if (inp.dataset.f === 'qty') { if (v !== STOCK[k].qty) addMove(k, v - STOCK[k].qty, '수량 고침'); }
      else STOCK[k].min = Math.max(0, v);
      saveStock(); saveMoves(); renderStock();
      var ni = $('#stockBody tr[data-k="' + k + '"] [data-f="' + inp.dataset.f + '"]'); if (ni) ni.focus();
    });
    $('#stockImport').addEventListener('click', function () { $('#stockFile').click(); });
    $('#stockFile').addEventListener('change', function (e) { importStock(e.target.files[0]); e.target.value = ''; });
    $('#stockExport').addEventListener('click', exportStock);

    // 내보내기
    $$('[data-range]').forEach(function (b) { b.addEventListener('click', function () { setRange(b.dataset.range); }); });
    ['#exFrom', '#exTo'].forEach(function (s) { $(s).addEventListener('change', function () { $$('[data-range]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); renderExport(); }); });
    $('#exportBtn').addEventListener('click', exportLogs);
    $('#logClear').addEventListener('click', function () {
      if (!window.confirm('이 컴퓨터에 쌓인 판매 기록 ' + SALES.length + '건과 재고 변동 ' + MOVES.length + '건을 지울까요? (먼저 엑셀로 내보내세요)')) return;
      SALES = []; MOVES = []; saveSales(); saveMoves(); renderExport(); toast('판매 · 변동 기록을 지웠어요.');
    });

    // 전역 단축키
    document.addEventListener('keydown', function (e) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[1-6]$/.test(e.code)) { e.preventDefault(); show(VIEWS[Number(e.code.slice(5)) - 1]); return; }
      if (e.altKey && e.code === 'KeyG' && S.view === 'counter') { e.preventDefault(); S.gift = !S.gift; onCartChange(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && S.view === 'counter') { e.preventDefault(); completeSale(); return; }
      if (e.key === '/' && S.view === 'search' && !e.target.matches('input, select, textarea')) { e.preventDefault(); $('#q').focus(); $('#q').select(); }
    });
    window.addEventListener('hashchange', function () { show(location.hash.slice(1)); });
  }

  /* ───────── 시작 ───────── */
  bind();
  renderSource(); renderReport(); renderStock();
  setRange('today');
  var start = (location.hash || '').slice(1);
  show(VIEWS.indexOf(start) >= 0 ? start : 'load');
  restoreCatalog().then(function () { if (S.view === 'search') renderSearch(); });

  // 테스트 · 점검용: 내부 열 값은 돌려주지 않는다 (개수만)
  window.TJ022Admin = {
    counts: function () { var o = {}; (S.source && S.source.report || []).forEach(function (r) { o[r.tab.key] = r.count; }); return { total: S.items.length, byTab: o, ms: S.source && S.source.ms, kind: S.source && S.source.kind }; },
    sensitiveRowCount: function () { return SECRET.size; }
  };
})();
