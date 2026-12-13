/* TJKIM ARCHIVE — 기획안 002 샘플 (no build, works from file://) */
(function () {
  'use strict';

  // ---------- data ----------
  const RAW_ITEMS = window.TJ_ITEMS || [];
  const RAW_MAPS = window.TMECCA_MAPS || [];
  const RAW_PHOTO = window.TJ_PHOTO_ITEMS || [];
  const STATS = window.TJ_STATS || { total: 9136 };
  const PSTATS = window.TJ_PHOTO_STATS || null;
  const TJP = window.TJPhoto || null;
  const LS_KEY = 'tjkim-archive-002:inquiry';
  const PAGE = 120, MORE = 60;

  const CAT = {
    MAP:    { en: 'Map',    pl: 'Maps',    ko: '지도' },
    BOOK:   { en: 'Book',   pl: 'Books',   ko: '고서·도서' },
    PRINT:  { en: 'Print',  pl: 'Prints',  ko: '판화·포스터·삐라' },
    OBJECT: { en: 'Object', pl: 'Objects', ko: '기물' }
  };
  const CAT_ORDER = ['MAP', 'BOOK', 'PRINT', 'OBJECT'];
  const ERAS = [
    { k: 'pre1700', en: 'pre-1700', ko: '1700 이전' },
    { k: '1700s', en: '1700s', ko: '18세기' },
    { k: '1800s', en: '1800s', ko: '19세기' },
    { k: '1900-1945', en: '1900–1945', ko: '' },
    { k: '1945+', en: '1945+', ko: '광복 이후' }
  ];
  const ERA_LABEL = { pre1700: 'pre-1700', '1700s': '1700s', '1800s': '1800s', '1900-1945': '1900–1945', '1945+': '1945+', undated: 'Undated' };

  // Synonyms: Corea / Coree / Korea / Corée / 조선 / 한국 are the same word.
  const SYN = ['corea', 'coree', 'korea', '조선', '한국'];

  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').toLowerCase()
    .replace(/[’‘`]/g, "'");
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const fmt = n => n.toLocaleString('en-US');

  function eraOf(y) {
    if (!y) return 'undated';
    if (y < 1700) return 'pre1700';
    if (y < 1800) return '1700s';
    if (y < 1900) return '1800s';
    if (y <= 1945) return '1900-1945';
    return '1945+';
  }
  // Hide internal ledger notes that are not condition statements (dates, names, repair costs, auction status).
  function cleanCond(c) {
    c = String(c || '').trim();
    if (c.length < 3 || /^[?\s]+$/.test(c) || /^\d+$/.test(c) || /^(OK|NO)-?\d/i.test(c) || /\d{2}-\d{4}|님|수리비|will buy|auction|pickup|픽업/i.test(c)) return '';
    return c;
  }
  // Strip internal cost notes / empty price lines from descriptions (no prices anywhere).
  function cleanDesc(d) {
    return String(d || '')
      .replace(/=?\+?SH to [^\n(]*\([^)]*원[^)]*\)/gi, '')
      .replace(/Estimated Price:\s*-?\s*/gi, '')
      .trim();
  }
  const synRe = new RegExp(SYN.join('|'), 'i');

  const ENTRIES = [];
  RAW_MAPS.forEach(m => {
    const pad = String(m.id).padStart(2, '0');
    const text = [m.latin, m.ko, m.desc].join(' ');
    ENTRIES.push({
      id: 'REPL-' + pad, no: 'REPL-' + pad, cat: 'MAP', replica: true,
      title: m.latin, sub: m.ko,
      maker: m.makerEn + (m.maker && m.maker !== m.makerEn ? ' (' + m.maker + ')' : ''),
      makerShort: m.makerEn,
      year: m.yearLabel || String(m.year), yearNum: m.year || null,
      size: m.size || '', cond: '', color: m.color || '', desc: m.desc || '',
      kor: /korea/.test(m.region) || synRe.test(norm(text)) || /코리아|코레아/.test(text),
      img: '../assets/img/' + m.file, w: m.w, h: m.h
    });
  });
  // Photo items (Drive ids) win over the plain sample when the same Item No. appears in both.
  const seen = new Set();
  const addItem = i => {
    if (!i || !i.no || seen.has(i.no)) return;
    seen.add(i.no);
    const pids = Array.isArray(i.img) ? i.img.filter(Boolean) : [];
    ENTRIES.push({
      id: i.no, no: i.no, cat: i.cat, replica: false,
      title: i.title || '(untitled)', sub: '',
      maker: i.maker || '', makerShort: i.maker || '',
      year: i.year || '', yearNum: i.yearNum || null,
      size: i.size || '', cond: cleanCond(i.cond), color: '', desc: cleanDesc(i.desc),
      kor: !!i.kor, img: null,
      pids, nimg: Math.max(i.nimg || 0, pids.length)
    });
  };
  RAW_PHOTO.forEach(addItem);
  RAW_ITEMS.forEach(addItem);
  const BY_ID = new Map();
  ENTRIES.forEach((e, idx) => {
    e.idx = idx;
    e.era = eraOf(e.yearNum);
    e.hay = norm([e.title, e.sub, e.maker, e.desc, e.no, e.year].join(' \u0001 '));
    e.pids = e.pids || [];
    e.nimg = e.nimg || (e.img ? 1 : 0);
    e.hasImg = !!(e.img || (e.pids.length && TJP));
    e.score = (e.kor ? 2 : 0) + (e.desc ? 1 : 0) + (e.cond ? .5 : 0) + (e.size ? .25 : 0) + Math.min(e.nimg, 4) * .1;
    e.hs = hash(e.id);
    BY_ID.set(e.id, e);
  });
  const TOTAL = ENTRIES.length;

  // ---------- glyphs ----------
  const GLYPH = {
    MAP: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    BOOK: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5v14C9.5 18 6.5 18 4 19.5z"/><path d="M20 5.5C17.5 4 14.5 4 12 5.5v14c2.5-1.5 5.5-1.5 8 0z"/>',
    PRINT: '<rect x="4" y="3" width="16" height="18" rx="1"/><rect x="7" y="6" width="10" height="9"/><path d="m7 13 3-3 3 3 2-2 2 2"/>',
    OBJECT: '<path d="M9 3h6M10 3v3c-3 1.5-5 4.5-5 8a7 7 0 0 0 14 0c0-3.5-2-6.5-5-8V3"/><path d="M6 14h12"/>'
  };
  const glyph = (cat, s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true">${GLYPH[cat] || GLYPH.PRINT}</svg>`;
  const ICON = {
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m5 12 5 5 9-10"/></svg>',
    x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    expand: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
    prev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m15 5-7 7 7 7"/></svg>',
    next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9 5 7 7-7 7"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>'
  };

  // ---------- state ----------
  const state = { q: '', cat: 'ALL', era: 'ALL', kor: false, img: false, sort: 'featured', view: 'explore', sel: null, shown: PAGE };
  let list = [];          // current filtered + sorted entries
  let inquiry = loadInquiry();

  function loadInquiry() {
    try { const a = JSON.parse(localStorage.getItem(LS_KEY) || '[]'); return Array.isArray(a) ? a.filter(id => BY_ID.has(id)) : []; }
    catch (e) { return []; }
  }
  function saveInquiry() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(inquiry)); } catch (e) { /* storage unavailable */ }
  }

  // ---------- query ----------
  // Tokens are ANDed. A token may hold alternatives a|b|"two words". "1700s" = century, "1890s" = decade.
  function parseQuery(q) {
    const toks = [];
    const re = /(?:"[^"]*"|[^\s"])+/g;
    let m;
    const s = norm(q).trim();
    while ((m = re.exec(s))) toks.push(m[0]);
    return toks.map(t => t.split('|').map(a => a.replace(/"/g, '').trim()).filter(Boolean)).filter(a => a.length)
      .map(alts => alts.map(a => {
        let r;
        if ((r = a.match(/^(\d{2})00s$/))) return { lo: +r[1] * 100, hi: +r[1] * 100 + 99 };
        if ((r = a.match(/^(\d{3})0s$/))) return { lo: +r[1] * 10, hi: +r[1] * 10 + 9 };
        if (SYN.includes(a)) return { syn: true };
        return { s: a };
      }));
  }
  function matchTok(e, alts) {
    for (const a of alts) {
      if (a.syn) { for (const s of SYN) if (e.hay.includes(s)) return true; }
      else if (a.lo != null) { if (e.yearNum && e.yearNum >= a.lo && e.yearNum <= a.hi) return true; }
      else if (e.hay.includes(a.s)) return true;
    }
    return false;
  }

  function compute() {
    const toks = parseQuery(state.q);
    const catCount = { ALL: 0 }, eraCount = { ALL: 0 };
    let imgCount = 0;
    const out = [];
    for (const e of ENTRIES) {
      if (state.kor && !e.kor) continue;
      let ok = true;
      for (const t of toks) if (!matchTok(e, t)) { ok = false; break; }
      if (!ok) continue;
      const cOk = state.cat === 'ALL' || e.cat === state.cat;
      const eOk = state.era === 'ALL' || e.era === state.era;
      if (cOk && eOk && e.hasImg) imgCount++;
      if (state.img && !e.hasImg) continue;
      if (eOk) { catCount.ALL++; catCount[e.cat] = (catCount[e.cat] || 0) + 1; }
      if (cOk) { eraCount.ALL++; eraCount[e.era] = (eraCount[e.era] || 0) + 1; }
      if (cOk && eOk) out.push(e);
    }
    list = sortList(out);
    return { catCount, eraCount, imgCount };
  }

  function sortList(arr) {
    const a = arr.slice();
    const yr = (e, d) => e.yearNum || d;
    if (state.sort === 'oldest') return a.sort((x, y) => yr(x, 99999) - yr(y, 99999) || x.idx - y.idx);
    if (state.sort === 'newest') return a.sort((x, y) => yr(y, -1) - yr(x, -1) || x.idx - y.idx);
    if (state.sort === 'az') return a.sort((x, y) => x.title.localeCompare(y.title, 'en', { sensitivity: 'base' }));
    // featured: photographed items first (richer records first), then photo-pending ones.
    // The 16 replica images (always loadable) are spread across the first page so every masonry column gets some.
    const byScore = (x, y) => y.score - x.score || x.idx - y.idx;
    const imgs = a.filter(e => e.img);
    const rest = a.filter(e => !e.img && e.hasImg).sort(byScore).concat(a.filter(e => !e.hasImg).sort(byScore));
    if (!imgs.length || !rest.length) return imgs.concat(rest);
    const span = Math.min(a.length, PAGE);
    const res = []; let ri = 0;
    imgs.forEach((im, k) => {
      const target = Math.round(k * span / imgs.length) + (k % 2 ? 1 : 0);
      while (res.length < target && ri < rest.length) res.push(rest[ri++]);
      res.push(im);
    });
    while (ri < rest.length) res.push(rest[ri++]);
    return res;
  }

  // ---------- DOM ----------
  const $ = s => document.querySelector(s);
  const app = $('#app'), main = $('#main'), grid = $('#grid'), qInput = $('#q');
  const panel = $('#panel'), panelInner = $('#panelInner');

  function tileHTML(e) {
    const inList = inquiry.includes(e.id);
    const cls = 'tile' + (state.sel === e.id ? ' sel' : '') + (inList ? ' in-list' : '');
    const qa = `<span class="qa" role="button" tabindex="-1" data-qa="${esc(e.id)}" title="${inList ? 'Remove from inquiry list' : 'Add to inquiry list'}" aria-label="${inList ? 'Remove from inquiry list' : 'Add to inquiry list'}">${inList ? ICON.check : ICON.plus}</span>`;
    if (!e.img && e.hasImg) return photoTile(e, cls, qa);
    if (e.img) {
      return `<button class="${cls}" data-id="${esc(e.id)}" type="button" aria-label="${esc(e.title)}">
        <span class="rep-tag">Replica 영인본</span>
        <img src="${esc(e.img)}" width="${e.w}" height="${e.h}" loading="lazy" decoding="async" alt="${esc(e.title + ' — ' + e.sub)}">
        <span class="ov"><span class="t">${esc(e.title)}</span><span class="m">${esc(e.makerShort)} · ${esc(e.year)}</span></span>${qa}</button>`;
    }
    const minH = [150, 172, 196, 222, 252][e.hs % 5];
    const lines = 3 + (e.hs >> 3) % 3;
    return `<button class="${cls}" data-id="${esc(e.id)}" type="button" aria-label="${esc(e.title)}">
      <span class="pend" style="min-height:${minH}px">
        <span class="hd"><span>${CAT[e.cat] ? CAT[e.cat].en : e.cat}</span><span class="no">${esc(e.no)}</span></span>
        <span class="gl">${glyph(e.cat, 22)}</span>
        <span class="t" style="-webkit-line-clamp:${lines}">${esc(e.title)}</span>
        ${e.maker ? `<span class="mk">${esc(e.maker)}</span>` : ''}
        <span class="ft"><span class="yr">${esc(e.year || 'n.d.')}</span><span class="pp">Photo pending</span></span>
      </span>${qa}</button>`;
  }

  // Drive photo tile: aspect ratio is reserved up front; the typographic card sits underneath,
  // so a private/failed photo simply reveals it (no broken icon, no masonry jump).
  const PH_AR = {
    MAP: ['1 / 1', '1 / 1', '4 / 5'], BOOK: ['3 / 4', '4 / 5', '2 / 3'],
    PRINT: ['4 / 5', '3 / 4', '1 / 1'], OBJECT: ['1 / 1', '4 / 5', '3 / 4']
  };
  const failed = new Set();
  function fallbackCard(e) {
    return `<span class="fb">
        <span class="hd"><span class="fb-cat">${glyph(e.cat, 13)}${CAT[e.cat] ? CAT[e.cat].en : e.cat}</span><span class="no">${esc(e.no)}</span></span>
        <span class="t">${esc(e.title)}</span>
        ${e.maker ? `<span class="mk">${esc(e.maker)}</span>` : ''}
        <span class="ft"><span class="yr">${esc(e.year || 'n.d.')}</span><span class="pp">Photo pending</span></span>
      </span>`;
  }
  function photoTile(e, cls, qa) {
    const pid = e.pids[0];
    const miss = failed.has(pid);
    const ar = (PH_AR[e.cat] || PH_AR.PRINT)[e.hs % 3];
    const more = e.nimg > 1 ? `<span class="np">＋${e.nimg - 1} photo${e.nimg - 1 > 1 ? 's' : ''}</span>` : '';
    return `<button class="${cls} ph-tile${miss ? ' ph-missing' : ''}" data-id="${esc(e.id)}" data-ph type="button" aria-label="${esc(e.title)}">
      <span class="ph" style="aspect-ratio:${ar}">${fallbackCard(e)}${miss ? '' : TJP.tag(pid, { w: 400, alt: e.title, cls: 'ph-img' })}</span>
      ${more}<span class="ov"><span class="t">${esc(e.title)}</span><span class="m">${esc(e.makerShort)}${e.makerShort ? ' · ' : ''}${esc(e.year || 'n.d.')}</span></span>${qa}</button>`;
  }
  // Small square thumbnail used by related items / inquiry list.
  function thumbHTML(e, w) {
    if (e.img) return `<img src="${esc(e.img)}" alt="" width="${e.w}" height="${e.h}" loading="lazy">`;
    if (e.hasImg && !failed.has(e.pids[0])) return `<span class="thw" data-ph><span class="thw-g">${glyph(e.cat, 18)}</span>${TJP.tag(e.pids[0], { w: w || 200, alt: '' })}</span>`;
    return '';
  }
  if (TJP) {
    TJP.onMissing = img => {
      if (img.dataset.pid) failed.add(img.dataset.pid);
      const host = img.closest('[data-ph]');
      if (host) host.classList.add('ph-missing');
    };
  }

  function renderChips(counts) {
    const cc = counts.catCount, ec = counts.eraCount;
    const catBtn = (k, label, ko) => {
      const n = cc[k] || 0;
      return `<button class="chip${state.cat === k ? ' on' : ''}${n ? '' : ' zero'}" data-cat="${k}" type="button" aria-pressed="${state.cat === k}" title="${ko}">${label} <span class="n">${fmt(n)}</span></button>`;
    };
    $('#catChips').innerHTML = catBtn('ALL', 'All', '전체') + CAT_ORDER.map(k => catBtn(k, CAT[k].pl, CAT[k].ko)).join('');
    const eraBtn = (k, label, ko) => {
      const n = ec[k] || 0;
      return `<button class="chip${state.era === k ? ' on' : ''}${n ? '' : ' zero'}" data-era="${k}" type="button" aria-pressed="${state.era === k}"${ko ? ` title="${ko}"` : ''}>${label} <span class="n">${fmt(n)}</span></button>`;
    };
    $('#eraChips').innerHTML = '<span class="lbl">Era</span>' + eraBtn('ALL', 'All eras', '전체') + ERAS.map(x => eraBtn(x.k, x.en, x.ko)).join('');
    $('#imgN').textContent = fmt(counts.imgCount);
  }

  function renderCount() {
    const html = `Showing <b class="num">${fmt(list.length)}</b> of <span class="num">${fmt(TOTAL)}</span> entries`;
    $('#showing').innerHTML = html;
    $('#mShowing').innerHTML = html + ` <span class="ko">· sample of ${fmt(STATS.total)}</span>` +
      (PSTATS ? `<br><span class="ko">${fmt(PSTATS.withPhoto)} items photographed · ${fmt(PSTATS.photos)} photos</span>` : '');
  }

  function renderGrid(keepScroll) {
    state.shown = Math.min(PAGE, list.length);
    if (!list.length) {
      grid.innerHTML = '';
      $('#gridFoot').innerHTML = `<div class="empty"><b>No entries match.</b>Try another spelling — Corea, Corée, Korea, 조선 and 한국 are searched together.<br><button class="btn" type="button" data-reset>Reset filters 필터 초기화</button></div>`;
      return;
    }
    grid.innerHTML = list.slice(0, state.shown).map(tileHTML).join('');
    renderFoot();
    if (!keepScroll) {
      const top = grid.parentElement.offsetTop - 70;
      if (main.scrollTop > top) main.scrollTop = Math.max(0, top);
    }
  }
  function renderFoot() {
    $('#gridFoot').innerHTML = state.shown < list.length
      ? `<button class="load-more" type="button" data-more>Load more · ${fmt(list.length - state.shown)} remaining</button>`
      : (list.length > 12 ? `<div class="empty" style="padding:24px"><span class="ko">End of results · ${fmt(list.length)} entries</span></div>` : '');
  }
  function loadMore() {
    if (state.shown >= list.length) return;
    const next = Math.min(list.length, state.shown + MORE);
    grid.insertAdjacentHTML('beforeend', list.slice(state.shown, next).map(tileHTML).join(''));
    state.shown = next;
    renderFoot();
  }

  function refresh(keepScroll) {
    const counts = compute();
    renderChips(counts);
    renderCount();
    renderGrid(keepScroll);
  }

  // ---------- detail panel ----------
  function relatedOf(e) {
    const pool = ENTRIES.filter(x => x !== e && x.cat === e.cat);
    const near = (a, b) => Math.abs((a.yearNum || 3000) - (e.yearNum || 3000)) - Math.abs((b.yearNum || 3000) - (e.yearNum || 3000));
    const same = pool.filter(x => x.era === e.era).sort((a, b) => (b.hasImg ? 1 : 0) - (a.hasImg ? 1 : 0) || (b.kor === e.kor) - (a.kor === e.kor) || near(a, b));
    const res = same.slice(0, 4);
    if (res.length < 4) res.push(...pool.filter(x => x.era !== e.era).sort(near).slice(0, 4 - res.length));
    return res;
  }
  const nr = '<span class="nr">Not recorded</span>';
  function row(en, ko, val, cls) {
    return `<tr${cls === 'desc' ? ' class="desc-row"' : ''}><th>${en}${ko ? `<span class="ko">${ko}</span>` : ''}</th>${cls === 'desc' ? '</tr><tr><td colspan="2" class="desc">' : '<td>'}${val}</td></tr>`;
  }

  function openDetail(id, opts) {
    const e = BY_ID.get(id);
    if (!e) return;
    state.sel = id;
    const inList = inquiry.includes(id);
    const c = CAT[e.cat] || { en: e.cat, ko: '' };
    const pos = list.indexOf(e);
    const eraTxt = ERA_LABEL[e.era];
    const tags = [
      `<span class="tag">${c.en} · ${c.ko}</span>`,
      `<span class="tag">${eraTxt}</span>`,
      e.kor ? '<span class="tag g">Korea-related 한국 관련</span>' : '',
      e.replica ? '<span class="tag g">Replica 영인본</span>'
        : e.hasImg ? `<span class="tag">${e.nimg} photo${e.nimg > 1 ? 's' : ''} · 사진 ${e.nimg}장</span>` : '<span class="tag">Photo pending 사진 준비 중</span>'
    ].join('');
    let media;
    if (e.img) {
      media = `<div class="frame"><span class="rep-tag">Replica 영인본</span><img src="${esc(e.img)}" alt="${esc(e.title)}" width="${e.w}" height="${e.h}"></div>`;
    } else if (e.hasImg) {
      const p0 = e.pids[0];
      const extra = e.nimg > e.pids.length ? `<span class="strip-more">+${e.nimg - e.pids.length} more in Drive</span>` : '';
      media = `<div class="frame ph-frame${failed.has(p0) ? ' ph-missing' : ''}" data-ph id="pMain">
          <div class="p-pending fb-main">${glyph(e.cat, 40)}<span>Photo not visible in this browser · 사진 비공개<br>Drive photos load when signed in to the owner's Google account.</span></div>
          ${failed.has(p0) ? '' : TJP.tag(p0, { w: 1000, alt: e.title, cls: 'p-main', eager: true })}
        </div>
        <div class="strip-row">
          <div class="strip">${e.pids.map((pid, k) => `<button type="button" class="${k ? '' : 'on'}${failed.has(pid) ? ' ph-missing' : ''}" data-thumb="${esc(pid)}" data-ph title="Photo ${k + 1} of ${e.nimg}">
            <span class="thw-g">${k + 1}</span>${failed.has(pid) ? '' : TJP.tag(pid, { w: 160, alt: 'Photo ' + (k + 1) })}</button>`).join('')}${extra}</div>
          <a class="full-link" id="pFull" href="https://drive.google.com/file/d/${encodeURIComponent(p0)}/view" target="_blank" rel="noopener">Open full size ↗</a>
        </div>`;
    } else {
      media = `<div class="frame p-pending">${glyph(e.cat, 44)}<span>Photo pending · 사진 준비 중<br>Image will be linked by Item No.</span></div>`;
    }
    const rel = relatedOf(e);
    panelInner.innerHTML = `
      <div class="p-head">
        <div style="min-width:0">
          <div class="kk">${esc(e.no)} · Selected</div>
          <h2>${esc(e.title)}</h2>
          ${e.sub ? `<div class="sub">${esc(e.sub)}</div>` : ''}
        </div>
        <div class="acts">
          <button class="icon-btn sm" type="button" data-nav="-1" title="Previous (←)" ${pos <= 0 ? 'disabled' : ''}>${ICON.prev}</button>
          <button class="icon-btn sm" type="button" data-nav="1" title="Next (→)" ${pos < 0 || pos >= list.length - 1 ? 'disabled' : ''}>${ICON.next}</button>
          ${e.img ? `<a class="icon-btn sm p-expand" href="${esc(e.img)}" target="_blank" rel="noopener" title="Open full image">${ICON.expand}</a>` : ''}
          <button class="icon-btn sm" type="button" data-close title="Close (Esc)">${ICON.x}</button>
        </div>
      </div>
      <div class="p-media">${media}</div>
      <div class="meta-wrap"><table class="meta"><tbody>
        ${row('Item No.', '자료 번호', esc(e.no) + (e.replica ? ' <span class="nr">(replica set)</span>' : ''))}
        ${row('Type', '종류', `${esc(e.cat)} <span class="ko">(${c.ko})</span>${e.replica ? ' · Replica 영인본' : ''}`)}
        ${row('Maker', '제작자', e.maker ? esc(e.maker) : nr)}
        ${row('Year', '연도', e.year ? esc(e.year) : nr)}
        ${row('Size', '크기', e.size ? esc(e.size) : nr)}
        ${row('Condition', '상태', e.cond ? esc(e.cond) : nr)}
        ${e.color ? row('Colouring', '채색', esc(e.color)) : ''}
        ${row('Description', '설명', e.desc ? esc(e.desc) : nr, 'desc')}
      </tbody></table></div>
      <div class="tags">${tags}</div>
      <div class="p-actions">
        <button class="btn gold" type="button" data-request>Request price <span style="font-weight:400;opacity:.75">가격 문의</span></button>
        <button class="btn${inList ? ' added' : ''}" type="button" data-toggle-inq>${inList ? ICON.check + 'In inquiry list' : ICON.plus + 'Add to inquiry list'}</button>
        <button class="btn" type="button" data-cite>${ICON.copy}Copy citation</button>
      </div>
      <div class="p-related">
        <h3>Related items <span class="ko">관련 자료 · same type &amp; era</span></h3>
        ${rel.length ? `<div class="rel">${rel.map(r => `<button type="button" data-open="${esc(r.id)}" title="${esc(r.title)}">
          <span class="rg">${glyph(r.cat, 16)}</span><span class="rt">${esc(r.title)}</span><span class="ry">${esc(r.year || 'n.d.')}</span>${thumbHTML(r, 200)}
        </button>`).join('')}</div>` : '<div class="rel-empty">No related items in the sample.</div>'}
      </div>
      <div class="p-keys">Keys: ← → browse · I add to list · Esc close</div>`;
    app.classList.add('panel-open');
    panel.setAttribute('aria-hidden', 'false');
    panelInner.scrollTop = 0;
    grid.querySelectorAll('.tile.sel').forEach(t => t.classList.remove('sel'));
    const t = grid.querySelector(`.tile[data-id="${CSS.escape(id)}"]`);
    if (t) { t.classList.add('sel'); if (opts && opts.scroll) t.scrollIntoView({ block: 'nearest' }); }
    try { history.replaceState(null, '', '#item=' + encodeURIComponent(id)); } catch (err) { /* file:// may refuse */ }
  }
  function showPhoto(pid) {
    const frame = $('#pMain');
    if (!frame) return;
    frame.querySelectorAll('img').forEach(i => i.remove());
    frame.classList.toggle('ph-missing', failed.has(pid));
    if (!failed.has(pid)) frame.insertAdjacentHTML('beforeend', TJP.tag(pid, { w: 1000, alt: 'Photo', cls: 'p-main', eager: true }));
    panelInner.querySelectorAll('[data-thumb]').forEach(b => b.classList.toggle('on', b.dataset.thumb === pid));
    const a = $('#pFull'); if (a) a.href = 'https://drive.google.com/file/d/' + encodeURIComponent(pid) + '/view';
  }
  function closeDetail() {
    state.sel = null;
    app.classList.remove('panel-open');
    panel.setAttribute('aria-hidden', 'true');
    grid.querySelectorAll('.tile.sel').forEach(t => t.classList.remove('sel'));
    try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* ignore */ }
  }
  function step(d) {
    if (!state.sel) return;
    const e = BY_ID.get(state.sel);
    const i = list.indexOf(e);
    const n = list[i + d];
    if (!n) return;
    while (list.indexOf(n) >= state.shown) loadMore();
    openDetail(n.id, { scroll: true });
  }

  // ---------- inquiry ----------
  function toggleInquiry(id, force) {
    const has = inquiry.includes(id);
    const want = force == null ? !has : force;
    if (want && !has) inquiry.push(id);
    if (!want && has) inquiry = inquiry.filter(x => x !== id);
    saveInquiry();
    updateBadges();
    // update tiles in place
    grid.querySelectorAll(`.tile[data-id="${CSS.escape(id)}"]`).forEach(t => {
      const nt = document.createElement('div');
      nt.innerHTML = tileHTML(BY_ID.get(id));
      t.replaceWith(nt.firstElementChild);
    });
    if (state.sel === id) {
      const b = panelInner.querySelector('[data-toggle-inq]');
      if (b) { b.classList.toggle('added', want); b.innerHTML = want ? ICON.check + 'In inquiry list' : ICON.plus + 'Add to inquiry list'; }
    }
    if (state.view === 'inquiry') renderInquiry();
    if (want !== has) toast(want ? `Added to inquiry list (${inquiry.length}) · 문의 목록에 담음` : 'Removed from inquiry list');
  }
  function updateBadges() {
    document.querySelectorAll('.js-badge').forEach(b => { b.textContent = inquiry.length; b.dataset.n = inquiry.length; });
  }
  let sentRef = null;
  function renderInquiry() {
    const L = $('#inqList');
    if (!inquiry.length) {
      L.innerHTML = `<div class="inq-empty">Your inquiry list is empty.<br><span class="ko">타일의 + 단추나 상세 패널에서 담으세요.</span><br><button class="btn" type="button" data-view="explore" style="margin-top:14px">Browse the archive</button></div>`;
    } else {
      L.innerHTML = inquiry.map(id => {
        const e = BY_ID.get(id);
        return `<div class="inq-row">
          <div class="th">${glyph(e.cat, 22)}${thumbHTML(e, 160)}</div>
          <div style="min-width:0"><div class="tt"><button type="button" data-open="${esc(e.id)}">${esc(e.title)}</button></div>
            <div class="mm">${esc(e.no)} · ${CAT[e.cat] ? CAT[e.cat].en : e.cat}${e.replica ? ' (Replica)' : ''} · ${esc(e.makerShort || '—')} · ${esc(e.year || 'n.d.')}</div></div>
          <button class="rm" type="button" data-remove="${esc(e.id)}" title="Remove" aria-label="Remove ${esc(e.title)}">${ICON.trash}</button>
        </div>`;
      }).join('');
    }
    const side = $('#inqSide');
    if (sentRef) {
      side.innerHTML = `<div class="confirm"><b>Inquiry prepared · 문의 접수 (시안)</b>
        <p>Reference <span class="num">${sentRef.ref}</span> — ${sentRef.n} item${sentRef.n === 1 ? '' : 's'} for ${esc(sentRef.name)}${sentRef.org ? ', ' + esc(sentRef.org) : ''}.</p>
        <p class="ko" style="font-size:12px">This is a mock-up: nothing was sent. 실제 서비스에서는 담당자가 이메일(${esc(sentRef.email)})로 회신합니다.</p>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn" type="button" data-new-inq>New inquiry</button><button class="btn" type="button" data-clear-inq>Clear list</button></div></div>`;
      return;
    }
    if (!side.querySelector('form')) {
      side.innerHTML = `<form class="form" id="inqForm" novalidate>
        <h2>Send inquiry <span class="ko">견적·문의 보내기</span></h2>
        <label>Name 이름 *<input name="name" required autocomplete="name"></label>
        <label>Organization 기관<input name="org" autocomplete="organization" placeholder="Museum, library, gallery…"></label>
        <label>Email 이메일 *<input name="email" type="email" required autocomplete="email"></label>
        <label>Message 메모<textarea name="msg" rows="3" placeholder="Price, condition report, loan or exhibition terms…"></textarea></label>
        <button class="btn gold" type="submit">Send inquiry <span style="font-weight:400;opacity:.75" id="inqN"></span></button>
        <p class="note" id="inqErr" aria-live="polite">Sample only — no data leaves this page. 시안이므로 실제 전송되지 않습니다.</p>
      </form>`;
    }
    $('#inqN').textContent = `· ${inquiry.length} item${inquiry.length === 1 ? '' : 's'}`;
    side.querySelector('[type=submit]').disabled = !inquiry.length;
  }
  function submitInquiry(form) {
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim(), email = String(fd.get('email') || '').trim();
    const err = $('#inqErr');
    if (!inquiry.length) { err.textContent = 'Add at least one item first.'; return; }
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      err.textContent = 'Please enter your name and a valid email. 이름과 이메일을 확인하세요.';
      err.style.color = '#e0a37a';
      (name ? form.email : form.name).focus();
      return;
    }
    const d = new Date();
    sentRef = { ref: 'INQ-' + d.toISOString().slice(2, 10).replace(/-/g, '') + '-' + String(hash(name + email + d.getTime()) % 1000).padStart(3, '0'),
      n: inquiry.length, name, org: String(fd.get('org') || '').trim(), email };
    renderInquiry();
  }

  // ---------- citation / toast ----------
  function citation(e) {
    return `${e.title}. ${e.makerShort ? e.makerShort + ', ' : ''}${e.year || 'n.d.'}. TJKIM Collection, ${e.no}.`;
  }
  function copyText(text) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    };
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(() => true, () => fallback());
    }
    return Promise.resolve(fallback());
  }
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- collections ----------
  const COLLS = [
    { k: 'Maps', h: 'Corea on Western maps', ko: '서양 고지도 속 코레아', set: { cat: 'MAP', q: 'corea' } },
    { k: 'Maps · 18th c.', h: 'Corea in the 1700s', ko: '18세기 지도의 COREE', set: { cat: 'MAP', q: 'corea 1700s' } },
    { k: 'Place names', h: 'Sea of Korea / East Sea', ko: '동해 표기', set: { q: '"sea of korea"|"mer de coree"|동해|"east sea"' } },
    { k: 'Prints', h: 'Paul Jacoulet', ko: '폴 자쿨레 목판화', set: { q: 'jacoulet|자쿨레' } },
    { k: 'Prints', h: 'Sino-Japanese War', ko: '청일전쟁 자료', set: { q: '청일|sino-japanese|japan-sino|"cino-japanese"|일청' } },
    { k: 'Ephemera', h: 'Leaflets & propaganda', ko: '삐라 · 선전물', set: { q: '삐라|leaflet|propaganda' } },
    { k: 'Books', h: 'Hamel and early accounts', ko: '하멜 표류기와 초기 기록', set: { q: 'hamel|하멜' } },
    { k: 'Ephemera', h: 'Picture postcards', ko: '그림엽서', set: { q: 'postcard|엽서' } },
    { k: 'Posters', h: 'Olympic Games', ko: '올림픽 자료', set: { q: 'olympic|olympia|올림픽' } },
    { k: 'Replicas', h: 'Replica map set (16)', ko: '영인본 지도 16점', set: { q: 'repl-' } },
    { k: 'Photographed', h: 'Korea-related, photographed', ko: '사진 있는 한국 관련 자료', set: { img: true, kor: true } }
  ];
  function collCount(set) {
    const toks = parseQuery(set.q || '');
    return ENTRIES.filter(e => (!set.cat || e.cat === set.cat) && (!set.img || e.hasImg) && (!set.kor || e.kor) && toks.every(t => matchTok(e, t))).length;
  }
  function renderCollections() {
    $('#collGrid').innerHTML = COLLS.map((c, i) => `<button class="coll" type="button" data-coll="${i}">
      <span class="k">${esc(c.k)}</span><span class="h">${esc(c.h)}</span><span class="ko">${esc(c.ko)}</span>
      <span class="q"><b class="num">${fmt(collCount(c.set))}</b> entries in sample${c.set.q ? ` · <code>${esc(c.set.q)}</code>` : ''}</span></button>`).join('');
  }
  function applyColl(i) {
    const s = COLLS[i].set;
    Object.assign(state, { q: s.q || '', cat: s.cat || 'ALL', era: 'ALL', kor: !!s.kor, img: !!s.img, sort: 'featured' });
    syncControls();
    setView('explore');
    refresh();
    main.scrollTop = 0;
  }

  // ---------- views ----------
  function setView(v) {
    state.view = v;
    ['explore', 'collections', 'inquiry'].forEach(k => { $('#view-' + k).hidden = k !== v; });
    document.querySelectorAll('[data-view]').forEach(b => { if (b.closest('.nav, .bbar')) b.classList.toggle('on', b.dataset.view === v); });
    if (v === 'collections') renderCollections();
    if (v === 'inquiry') { renderInquiry(); }
    if (v !== 'explore' && window.matchMedia('(max-width: 760px)').matches) closeDetail();
    main.scrollTop = 0;
  }
  function focusSearch() {
    if (state.view !== 'explore') setView('explore');
    main.scrollTop = 0;
    qInput.focus(); qInput.select();
  }
  function syncControls() {
    qInput.value = state.q;
    $('#searchBox').classList.toggle('has-q', !!state.q);
    $('#tKor').checked = state.kor;
    $('#tImg').checked = state.img;
    document.querySelectorAll('#tabs [data-sort]').forEach(b => b.classList.toggle('on', b.dataset.sort === state.sort));
  }
  function resetAll() {
    Object.assign(state, { q: '', cat: 'ALL', era: 'ALL', kor: false, img: false, sort: 'featured' });
    syncControls(); refresh();
  }

  // ---------- events ----------
  let qT;
  qInput.addEventListener('input', () => {
    $('#searchBox').classList.toggle('has-q', !!qInput.value);
    clearTimeout(qT);
    qT = setTimeout(() => { state.q = qInput.value; refresh(); }, 120);
  });
  $('#clearQ').addEventListener('click', e => { e.preventDefault(); state.q = ''; syncControls(); refresh(); qInput.focus(); });
  $('#resetBtn').addEventListener('click', resetAll);
  $('#tKor').addEventListener('change', e => { state.kor = e.target.checked; refresh(); });
  $('#tImg').addEventListener('change', e => { state.img = e.target.checked; refresh(); });

  document.addEventListener('click', ev => {
    const t = ev.target;
    let el;
    if ((el = t.closest('[data-qa]'))) { ev.stopPropagation(); ev.preventDefault(); toggleInquiry(el.dataset.qa); return; }
    if ((el = t.closest('.tile[data-id]'))) { openDetail(el.dataset.id); return; }
    if ((el = t.closest('[data-cat]'))) { state.cat = el.dataset.cat; refresh(true); return; }
    if ((el = t.closest('[data-era]'))) { state.era = state.era === el.dataset.era && el.dataset.era !== 'ALL' ? 'ALL' : el.dataset.era; refresh(true); return; }
    if ((el = t.closest('[data-sort]'))) { state.sort = el.dataset.sort; syncControls(); refresh(); return; }
    if ((el = t.closest('[data-view]'))) { setView(el.dataset.view); return; }
    if ((el = t.closest('[data-action="search"]'))) { focusSearch(); return; }
    if ((el = t.closest('[data-coll]'))) { applyColl(+el.dataset.coll); return; }
    if ((el = t.closest('[data-open]'))) {
      if (state.view !== 'explore') setView('explore');
      openDetail(el.dataset.open, { scroll: true }); return;
    }
    if ((el = t.closest('[data-remove]'))) { toggleInquiry(el.dataset.remove, false); return; }
    if (t.closest('[data-more]')) { loadMore(); return; }
    if (t.closest('[data-reset]')) { resetAll(); return; }
    if (t.closest('[data-close]')) { closeDetail(); return; }
    if ((el = t.closest('[data-nav]'))) { step(+el.dataset.nav); return; }
    if ((el = t.closest('[data-thumb]'))) { showPhoto(el.dataset.thumb); return; }
    if (t.closest('[data-toggle-inq]')) { toggleInquiry(state.sel); return; }
    if (t.closest('[data-request]')) {
      const id = state.sel;
      toggleInquiry(id, true);
      sentRef = null;
      setView('inquiry');
      if (window.matchMedia('(max-width: 760px)').matches) closeDetail();
      const f = document.querySelector('#inqForm [name=name]');
      if (f) setTimeout(() => f.focus(), 50);
      toast('Price request — complete the form to send · 가격 문의');
      return;
    }
    if (t.closest('[data-cite]')) {
      const c = citation(BY_ID.get(state.sel));
      copyText(c).then(ok => toast(ok ? 'Citation copied: ' + c : 'Copy failed — ' + c));
      return;
    }
    if (t.closest('[data-new-inq]')) { sentRef = null; $('#inqSide').innerHTML = ''; renderInquiry(); return; }
    if (t.closest('[data-clear-inq]')) { inquiry = []; saveInquiry(); updateBadges(); sentRef = null; $('#inqSide').innerHTML = ''; renderInquiry(); refreshTilesMarks(); return; }
  });
  document.addEventListener('submit', ev => {
    if (ev.target.id === 'inqForm') { ev.preventDefault(); submitInquiry(ev.target); }
  });
  function refreshTilesMarks() {
    grid.querySelectorAll('.tile.in-list').forEach(t => {
      const nt = document.createElement('div'); nt.innerHTML = tileHTML(BY_ID.get(t.dataset.id)); t.replaceWith(nt.firstElementChild);
    });
  }

  document.addEventListener('keydown', ev => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName);
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); focusSearch(); return; }
    if (ev.key === '/' && !typing) { ev.preventDefault(); focusSearch(); return; }
    if (ev.key === 'Escape') {
      if (typing) { document.activeElement.blur(); return; }
      if (state.sel) closeDetail();
      return;
    }
    if (typing || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (state.sel && state.view === 'explore') {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); step(1); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); step(-1); }
      else if (ev.key.toLowerCase() === 'i') { toggleInquiry(state.sel); }
    }
  });

  // infinite scroll
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { if (entries.some(x => x.isIntersecting) && state.view === 'explore') loadMore(); },
      { root: main, rootMargin: '0px 0px 900px 0px' }).observe($('#sentinel'));
  }

  // ---------- init ----------
  $('#brandCount').textContent = fmt(STATS.total);
  $('#sampleNote').textContent = `Sample loaded: ${fmt(TOTAL)} entries`;
  if (PSTATS) $('#photoStats').innerHTML = `<b>${fmt(PSTATS.withPhoto)}</b> items photographed · <b>${fmt(PSTATS.photos)}</b> photos`;
  if (TJP && TJP.demo) document.body.classList.add('photo-demo');
  document.querySelector('#q').placeholder = `Search ${fmt(TOTAL)} entries — try 'Corea 1700s', 'Jacoulet', '삐라', 'Hamel'`;
  updateBadges();
  refresh();
  const m = location.hash.match(/^#item=(.+)$/);
  if (m && BY_ID.has(decodeURIComponent(m[1]))) openDetail(decodeURIComponent(m[1]), { scroll: true });

  // expose for debugging in the proposal review
  window.TJ_ARCHIVE = { state, entries: ENTRIES, get list() { return list; } };
})();
