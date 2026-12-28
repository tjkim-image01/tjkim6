/* TJKIM COLLECTION · IMAGES — 기획안 008 샘플 (이미지 라이선스 아카이브)
   Static, file:// safe. Data: catalog.js, ../assets/maps.js, ../assets/photo.js
   Storage: localStorage (boards, cart). Inquiries and members: shop server DB through ../assets/account.js. */
(function () {
  'use strict';

  // ---------- helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').toLowerCase().replace(/[’‘`]/g, "'");
  const fmt = n => Number(n).toLocaleString('en-US');
  const won = n => '₩' + fmt(n);
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const newRequest = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
  const uid = p => p + '-' + Date.now().toString(36).slice(-5).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem('tj008.' + k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('tj008.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };

  const RAW = window.TJ_PHOTO_ITEMS || [];
  const MAPS = window.TMECCA_MAPS || [];
  const HAS_PHOTO = !!window.TJPhoto;
  const IMG_BASE = '../assets/img/';
  const THIS_YEAR = 2026;

  const CAT = {
    MAP: { en: 'Maps', ko: '지도' },
    PRINT: { en: 'Prints & ephemera', ko: '판화·인쇄물' },
    BOOK: { en: 'Books', ko: '책' },
    OBJECT: { en: 'Objects', ko: '물건' }
  };
  const ERAS = [
    { k: 'pre1800', en: 'Before 1800', ko: '1800년 이전', lo: 0, hi: 1799 },
    { k: '1800', en: '1800–1875', ko: '조선 후기', lo: 1800, hi: 1875 },
    { k: '1876', en: '1876–1910', ko: '개항기', lo: 1876, hi: 1910 },
    { k: '1911', en: '1911–1945', ko: '일제강점기', lo: 1911, hi: 1945 },
    { k: '1946', en: '1946 –', ko: '광복 이후', lo: 1946, hi: 9999 },
    { k: 'undated', en: 'Undated', ko: '연대 미상' }
  ];
  const RIGHTS = {
    ok: { en: 'Cleared', ko: '사용 가능', long: 'Public domain · 만료 / 사용 가능' },
    check: { en: 'Rights check', ko: '권리 확인 필요', long: 'Rights check required · 권리 확인 필요' }
  };

  // Search synonyms (from sample 002: Corea = Coree = Corée = Korea = 조선 = 한국), plus a few more groups.
  const SYN = [
    ['corea', 'coree', 'korea', '조선', '한국', '코레아', '코리아'],
    ['japan', 'japon', 'iaponia', 'giappone', '일본'],
    ['leaflet', 'leaflets', '삐라', '전단', 'propaganda', 'flyer'],
    ['olympic', '올림픽'],
    ['jacoulet', '자쿨레'],
    ['ukiyo', 'ukioe', '우키요에'],
    ['seoul', '서울', '경성', 'keijo', '한양'],
    ['map', 'maps', 'carte', 'karte', 'mappa', '지도'],
    ['postcard', 'postcards', '엽서', '우편엽서']
  ];
  const synOf = t => SYN.find(g => g.includes(t));

  // ---------- copyright rule (plan §4) ----------
  // Pre-1950 work whose author died 70+ years ago → cleared. Known author prints (Jacoulet, Olympic art posters, living artists) or ≥1950 → rights check.
  const AUTHORS = [
    { re: /jacoulet|자쿨레/i, name: 'Paul Jacoulet', died: 1960 },
    { re: /olympic.{0,40}(art|poster)|올림픽.{0,20}(아트|포스터)/i, name: '1988 Olympic art-poster artists', died: null },
    { re: /banksy|뱅크시/i, name: 'Banksy', died: null },
    { re: /basquiat/i, name: 'Jean-Michel Basquiat', died: 1988 },
    { re: /yaacov agam/i, name: 'Yaacov Agam', died: null },
    { re: /sandro chia/i, name: 'Sandro Chia', died: null },
    { re: /kim tschang|김창열/i, name: 'Kim Tschang-Yeul', died: 2021 },
    { re: /elizabeth keith|엘리자베스 키스/i, name: 'Elizabeth Keith', died: 1956 },
    { re: /bertha lum/i, name: 'Bertha Lum', died: 1954 },
    { re: /lilian (may )?miller|릴리안 밀러/i, name: 'Lilian May Miller', died: 1943 },
    { re: /김봉준/, name: '김봉준 화백', died: null }
  ];
  function estYear(s) {
    s = String(s || '');
    let m = s.match(/\b(1\d|2[01])\s*(?:-|–|~)\s*(1\d|2[01])\s*(?:c\b|c\.|th|세기|century)/i);
    if (m) return (+m[2] - 1) * 100 + 50;
    m = s.match(/\b(1\d|2[01])\s*(?:st|nd|rd|th)?\s*(?:c\b|c\.|세기|century)/i);
    if (m) return (+m[1] - 1) * 100 + 50;
    if (/일제|taisho|대정|showa|소화/i.test(s)) return 1930;
    if (/고려|조선|meiji|명치|edo|에도|qing|청나라/i.test(s)) return 1850;
    return null;
  }
  function rightsOf(e) {
    if (!e.nimg) return { ok: false, why: e.ambiguous ? '품번이 중복되어 사진을 확인하고 있습니다.' : '사진 연결 후 사용 가능 여부를 확인합니다.' };
    const text = e.title + ' ' + e.maker;
    for (const a of AUTHORS) {
      if (a.re.test(text)) {
        if (a.died && a.died + 70 < THIS_YEAR) return { ok: true, why: `${a.name} (d. ${a.died}) — author died more than 70 years ago · 작가 사후 70년 경과` };
        return { ok: false, why: a.died ? `${a.name} (d. ${a.died}) — protected until ${a.died + 70} · 작가 저작권 존속` : `${a.name} — artist's copyright still running · 작가 저작권 존속` };
      }
    }
    let y = e.yearNum, est = false;
    if (!y) { y = estYear(e.year + ' ' + e.maker); est = true; }
    if (!y) return { ok: false, why: 'Date unknown — 제작 연대 확인 필요' };
    if (y < 1950) return { ok: true, why: est ? `Dated “${e.year || e.maker}” — made before 1950 · 1950년 이전 제작` : `Made ${y}, before 1950 — copyright expired · 원저작권 만료` };
    return { ok: false, why: `Made ${y} (1950 or later) — rights holder to be confirmed · 1950년 이후 제작` };
  }
  function eraOf(y) {
    if (!y) return 'undated';
    for (const r of ERAS) if (r.lo != null && y >= r.lo && y <= r.hi) return r.k;
    return 'undated';
  }
  function cleanDesc(d) {
    return String(d || '').replace(/=?\+?SH to [^\n(]*\([^)]*원[^)]*\)/gi, '').replace(/Estimated Price:\s*-?\s*/gi, '').trim();
  }
  function cleanCond(c) {
    c = String(c || '').trim();
    if (c.length < 3 || /^[?\s]+$/.test(c) || /^\d+$/.test(c) || /\d{2}-\d{4}|님|수리비|will buy|auction|pickup|픽업/i.test(c)) return '';
    return c;
  }

  // ---------- entries ----------
  const ENTRIES = [];
  MAPS.forEach(m => {
    const no = 'REPL-' + String(m.id).padStart(2, '0');
    ENTRIES.push({
      no, cat: 'MAP', replica: true,
      title: m.latin + ' — ' + m.ko, maker: m.makerEn + (m.maker && m.maker !== m.makerEn ? ' (' + m.maker + ')' : ''),
      year: m.yearLabel || String(m.year), yearNum: m.year || null, size: m.size || '', cond: '', desc: m.desc || '',
      kor: /korea/.test(m.region || '') || /cor[eé]e|corea|korea|조선/i.test(m.latin + m.ko),
      src: IMG_BASE + m.file, ratio: m.w && m.h ? m.w / m.h : 0.75, img: [], nimg: 1
    });
  });
  const seen = new Set(ENTRIES.map(e => e.no));
  RAW.forEach(it => {
    if (!it || !it.no || seen.has(it.no)) return;
    seen.add(it.no);
    ENTRIES.push({
      no: it.no, cat: CAT[it.cat] ? it.cat : 'OBJECT', title: String(it.title || 'Untitled').trim(), maker: String(it.maker || '').trim(),
      year: String(it.year || '').trim(), yearNum: it.yearNum || null, size: it.size || '', cond: cleanCond(it.cond), desc: cleanDesc(it.desc),
      recent: !!it.recent, added: !!it.added, ambiguous: !!it.ambiguous, kor: !!it.kor, img: Array.isArray(it.img) ? it.img : [], nimg: it.nimg || (it.img || []).length, tier: it.tier
    });
  });
  const BY_NO = new Map();
  ENTRIES.forEach(e => {
    e.r = rightsOf(e);
    e.rk = e.r.ok ? 'ok' : 'check';
    e.era = eraOf(e.yearNum);
    e.hay = norm([e.no, e.title, e.maker, e.year, e.desc, CAT[e.cat].en, CAT[e.cat].ko].join(' '));
    e.ht = norm(e.title);
    if (!e.kor && /cor[eé]e|corea|korea|조선|한국/i.test(e.title)) e.kor = true;
    BY_NO.set(e.no, e);
  });
  const collection = ENTRIES.filter(e => !e.replica);
  const recent = collection.filter(e => e.recent);
  const added = collection.filter(e => e.added);
  const photoCount = list => list.reduce((n, e) => n + e.img.length, 0);
  const summary = `${fmt(collection.length)}개 품번 · 사진 연결 ${fmt(collection.filter(e => e.nimg).length)}점 · 사진 ${fmt(photoCount(collection))}장`;
  $('#collectionStats').textContent = summary;

  // ---------- photos ----------
  const RATIO = new Map(); // learned aspect ratios (by Drive id / src)
  const DEFAULT_RATIO = 4 / 3;
  function ratioOf(e) {
    if (e.src) return RATIO.get(e.src) || e.ratio;
    const id = e.img[0];
    return (id && RATIO.get(id)) || DEFAULT_RATIO;
  }
  function imgHTML(e, idx, w, eager) {
    if (e.src) return `<img src="${esc(e.src)}" alt="${esc(e.title)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
    const id = e.img[idx || 0];
    if (!id) return '';
    if (id.startsWith('photos/')) {
      return `<img src="${esc(id)}" alt="${esc(e.title)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" onerror="TJPhoto.onMissing(this)">`;
    }
    if (!HAS_PHOTO) return '';
    return TJPhoto.tag(id, { w: w || 480, alt: e.title, eager: !!eager });
  }
  function shortTitle(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; }
  // Text stand-in shown when the Drive photo is not visible (keeps the tile size).
  function fallbackHTML(e) {
    return `<span class="fb"><span class="fb-cat">${esc(CAT[e.cat].en)} · ${esc(CAT[e.cat].ko)}</span>` +
      `<span class="fb-title">${esc(shortTitle(e.title, 110))}</span>` +
      `<span class="fb-meta num">${esc(e.year || 'n.d.')} · ${esc(e.no)}</span></span>`;
  }
  if (HAS_PHOTO) {
    TJPhoto.onMissing = img => {
      const host = img.closest('[data-ph]');
      if (host) host.classList.add('nophoto');
      img.removeAttribute('src');
    };
  }
  // Learn real aspect ratios as Drive / demo photos load, then re-justify the grids.
  document.addEventListener('load', ev => {
    const img = ev.target;
    if (!(img instanceof HTMLImageElement) || !img.naturalWidth) return;
    const host = img.closest('[data-ph]');
    if (host) host.classList.add('loaded');
    const pid = img.dataset.pid || img.getAttribute('src');
    if (!pid || !img.closest('.jg')) return;
    const r = img.naturalWidth / img.naturalHeight;
    if (Math.abs((RATIO.get(pid) || DEFAULT_RATIO) - r) > 0.02) { RATIO.set(pid, r); scheduleRelayout(); }
  }, true);

  // ---------- state ----------
  let boards = store.get('boards', []);
  const saveBoards = () => { store.set('boards', boards); updateBadges(); };
  const saveCart = () => { store.set('cart', cart); updateBadges(); };
  const inAnyBoard = no => boards.some(b => b.items.includes(no));

  function updateBadges() {
    const n = boards.length;
    const lb = $('#lbCount'); lb.textContent = n; lb.hidden = !n;
    $('#cartCount').textContent = cart.length;
    $('#cartCount').classList.toggle('on', cart.length > 0);
    $$('[data-save]').forEach(b => b.classList.toggle('on', inAnyBoard(b.dataset.save)));
  }

  // ---------- licence pricing (example only — plan §4, research 01.사례조사.md) ----------
  // Fee = base × media × placement × print run/broadcasts/audience × territory × term × rarity, rounded to ₩10,000,
  // then the minimum fee, then the repeat-use discount. Cart: volume discount. All KRW, VAT excluded.
  const BASE = 70000;    // editorial · book interior · full page · Korea · ≤ 3,000 copies · 1 year / 1 edition
  const TEACHING = 20000, EXHIBITION = 30000;
  const ACADEMIC_POLICY = '논문, 학회 발표, 학술서 등 학술 목적으로 이미지를 사용할 때는 출처를 표시하면 무료로 이용하실 수 있습니다.';
  const FREE_LABEL = 'Free 무료';
  const MIN_FEE = 50000;  // per image, except academic
  const PLACE = [['Up to ¼ page ¼쪽 이하', 0.7], ['Full page 전면', 1], ['Double-page spread 두 쪽 펼침', 1.5]];
  const TERR = [['Korea 국내', 1], ['Asia 아시아', 1.5], ['Worldwide 세계', 2]];
  const USE = [['First use 첫 사용', 1], ['Repeat use, same publication 같은 출판물 재사용', 0.5]];
  const VOLUME = [[30, 0.25], [10, 0.15]]; // [images in cart, discount]
  // Rarity stands in for "is this image available elsewhere?". Sample: estimated from the ledger's object price tier
  // (D → A, C → B, A·B → C). Live site: set by hand after checking Korean public collections (KOGL type 1 → C).
  const RARITY = {
    A: { x: 2, en: 'Rare', ko: '희소', note: 'Hard to find elsewhere — double rate.' },
    B: { x: 1, en: 'Standard', ko: '보통', note: 'Standard rate.' },
    C: { x: 0.5, en: 'Common', ko: '흔함', note: 'Similar copies available elsewhere — half rate.' }
  };
  const rarityOf = e => !e || e.replica || !e.tier ? 'B' : e.tier === 'D' ? 'A' : e.tier === 'C' ? 'B' : 'C';
  const QTY = {
    print: { lbl: 'Print run 부수', opts: [['≤ 3,000 copies 부', 1], ['≤ 10,000 copies 부', 1.3], ['≤ 50,000 copies 부', 1.8], ['> 50,000 copies 부', 2.5]] },
    broadcast: { lbl: 'Broadcasts 방송 횟수', opts: [['1 broadcast 1회', 1], ['≤ 3 broadcasts 3회', 1.5], ['Unlimited, 1 channel 무제한', 2.2]] },
    views: { lbl: 'Audience 조회 수', opts: [['≤ 100,000 views 10만', 1], ['≤ 1,000,000 views 100만', 1.4], ['Unlimited 무제한', 2]] },
    units: { lbl: 'Units 수량', opts: [['≤ 500 units 개', 1], ['≤ 5,000 units 개', 1.6], ['≤ 50,000 units 개', 2.5]] },
    visitors: { lbl: 'Exhibition 전시', opts: [['1 venue 1곳', 1], ['Touring, ≤ 3 venues 순회', 1.4]] }
  };
  const PERIOD = [['1 year 1년', 1], ['3 years 3년', 1.4], ['5 years 5년', 1.7], ['Life of edition 판 수명', 2.2]];
  // media: [label, quantity scale, multiplier (or flat fee in KRW), placement applies?]
  const LIC = {
    academic: { en: 'Academic & education', ko: '학술·교육', res: '2,000 px', flat: true, fixedPeriod: true,
      note: 'Academic use is free with credit. 일반 수업 자료와 비영리 전시는 별도 요금이 적용됩니다.',
      media: [
        ['Journal / thesis 논문·학술지', 'print', 0],
        ['Teaching material 일반 수업 자료', 'views', TEACHING],
        ['Non-profit exhibition 비영리 전시', 'visitors', EXHIBITION],
        ['Conference 학회 발표', 'views', 0],
        ['Scholarly book 학술서', 'print', 0],
        ['Research 기타 학술 연구', 'views', 0]
      ] },
    editorial: { en: 'Editorial', ko: '편집', res: '3,000 px', base: BASE, note: 'Book interiors, articles, broadcasts, web', media: [['Book interior 책 본문', 'print', 1, true], ['Magazine / newspaper 잡지·신문', 'print', 0.8, true], ['TV / documentary 방송·다큐', 'broadcast', 1.5], ['Web / YouTube 웹·유튜브', 'views', 0.8]] },
    commercial: { en: 'Commercial', ko: '상업', res: 'Original 원본', base: BASE, note: 'Covers, advertising, merchandise, packaging', media: [['Book cover 책 표지', 'print', 2.5], ['Advertising 광고', 'views', 3.5], ['Merchandise 굿즈', 'units', 3], ['Packaging 포장', 'units', 3.5]] },
    exclusive: { en: 'Extended & exclusive', ko: '확장·독점', res: 'Original 원본', base: 0, note: 'Exclusivity for a term, unlimited runs', media: [['Exclusive, all media 전 매체 독점', 'units', 1], ['Unlimited print run 무제한 부수', 'print', 1]], quote: true }
  };
  const LIC_ORDER = ['academic', 'editorial', 'commercial', 'exclusive'];
  const newSel = type => ({ type: type || 'editorial', media: 0, qty: 0, period: 0, place: 1, terr: 0, use: 0 });
  // Resolve a selection into its factors (shared by price, labels and the cart key).
  function parts(sel, e) {
    const L = LIC[sel.type];
    const m = L.media[sel.media] || L.media[0];
    const q = QTY[m[1]].opts[sel.qty] || QTY[m[1]].opts[0];
    const p = L.fixedPeriod ? ['No time limit 기간 제한 없음', 1] : (PERIOD[sel.period] || PERIOD[0]);
    const pl = !L.flat && m[3] ? (PLACE[sel.place] || PLACE[1]) : null;
    const t = L.flat ? null : (TERR[sel.terr] || TERR[0]);
    const u = m[1] === 'print' && !L.flat ? (USE[sel.use] || USE[0]) : null;
    const rk = L.flat ? null : rarityOf(e);
    return { L, m, q, p, pl, t, u, rk };
  }
  function priceOf(sel, e) {
    const P = parts(sel, e), L = P.L;
    if (L.quote) return { quote: true };
    if (L.flat) {
      const total = P.m[2];
      return { total, free: total === 0, steps: [[won(total), 'flat fee 정액']] };
    }
    const steps = [[won(L.base), 'base'], ['× ' + P.m[2], 'media']];
    if (P.pl) steps.push(['× ' + P.pl[1], 'placement']);
    steps.push(['× ' + P.q[1], QTY[P.m[1]].lbl.split(' ')[0].toLowerCase()], ['× ' + P.t[1], 'territory'], ['× ' + P.p[1], 'term'], ['× ' + RARITY[P.rk].x, 'rarity ' + P.rk]);
    const raw = L.base * P.m[2] * (P.pl ? P.pl[1] : 1) * P.q[1] * P.t[1] * P.p[1] * RARITY[P.rk].x;
    let total = Math.round(raw / 10000) * 10000;
    const floored = total < MIN_FEE;
    if (floored) { total = MIN_FEE; steps.push(['→ ' + won(MIN_FEE), 'minimum fee']); }
    if (P.u && P.u[1] !== 1) { total = Math.round(total * P.u[1] / 1000) * 1000; steps.push(['× ' + P.u[1], 'repeat use']); }
    return { total, steps, floored, rk: P.rk };
  }
  function selLabels(sel, e) {
    const P = parts(sel, e);
    return {
      lic: `${P.L.en} ${P.L.ko}`,
      media: P.m[0] + (P.pl ? ' · ' + P.pl[0] : '') + (P.u && P.u[1] !== 1 ? ' · ' + P.u[0] : ''),
      qty: P.L.flat && P.m[2] === 0 ? 'Academic use 학술용' : P.q[0] + (P.t ? ' · ' + P.t[0] : ''),
      period: P.L.fixedPeriod ? 'No time limit 기간 제한 없음' : P.p[0],
      res: P.L.res + (P.rk ? ` · rarity ${P.rk}` : '')
    };
  }

  // Earlier carts stored a flat fee and print run for journal articles.
  function loadCart() {
    return store.get('cart', []).map(line => {
      const [, type, media] = (line.key || '').split('|');
      if (type !== 'academic' || !LIC.academic.media[media]) return line;
      const sel = { ...newSel(type), media: Number(media) };
      return { ...line, ...selLabels(sel), price: priceOf(sel).total };
    });
  }
  let cart = loadCart();

  // ---------- search ----------
  const S = { q: '', cat: new Set(), era: new Set(), rights: new Set(), kor: false, photo: '', sort: 'best' };
  function parseQuery(q) {
    const toks = [];
    const re = /(?:"[^"]*"|[^\s"])+/g;
    let m; const s = norm(q).trim();
    while ((m = re.exec(s))) toks.push(m[0]);
    return toks.map(t => t.split('|').map(a => a.replace(/"/g, '').trim()).filter(Boolean)).filter(a => a.length).map(alts => {
      const out = [];
      alts.forEach(a => {
        let r;
        if ((r = a.match(/^(\d{2})00s$/))) out.push({ lo: +r[1] * 100, hi: +r[1] * 100 + 99 });
        else if ((r = a.match(/^(\d{3})0s$/))) out.push({ lo: +r[1] * 10, hi: +r[1] * 10 + 9 });
        else { const g = synOf(a); if (g) g.forEach(x => out.push({ s: x })); else out.push({ s: a }); }
      });
      return out;
    });
  }
  function matchTok(e, alts) {
    for (const a of alts) {
      if (a.lo != null) { if (e.yearNum && e.yearNum >= a.lo && e.yearNum <= a.hi) return 1; }
      else if (e.hay.includes(a.s)) return e.ht.includes(a.s) ? 3 : 1;
    }
    return 0;
  }
  function passes(e, toks, skip) {
    if (S.photo === 'recent' && !e.recent) return false;
    if (S.photo === 'linked' && (e.replica || !e.nimg)) return false;
    if (S.photo === 'added' && !e.added) return false;
    if (S.photo === 'pending' && e.nimg) return false;
    if (skip !== 'cat' && S.cat.size && !S.cat.has(e.cat)) return false;
    if (skip !== 'era' && S.era.size && !S.era.has(e.era)) return false;
    if (skip !== 'rights' && S.rights.size && !S.rights.has(e.rk)) return false;
    if (skip !== 'kor' && S.kor && !e.kor) return false;
    for (const t of toks) if (!matchTok(e, t)) return false;
    return true;
  }
  function runSearch() {
    const toks = parseQuery(S.q);
    const res = [];
    for (const e of ENTRIES) if (passes(e, toks)) res.push(e);
    const score = e => toks.reduce((s, t) => s + matchTok(e, t), 0);
    const base = e => (e.r.ok ? 4 : 0) + (e.kor ? 2 : 0) + (e.replica ? 3 : 0) + Math.min(e.nimg, 6) * 0.3;
    const priority = e => e.recent ? 2 : e.nimg ? 1 : 0;
    if (S.sort === 'old') res.sort((a, b) => (a.yearNum || 9999) - (b.yearNum || 9999));
    else if (S.sort === 'new') res.sort((a, b) => (b.yearNum || 0) - (a.yearNum || 0));
    else if (S.sort === 'photos') res.sort((a, b) => b.nimg - a.nimg);
    else res.sort((a, b) => priority(b) - priority(a) || (score(b) * 2 + base(b)) - (score(a) * 2 + base(a)) || (hash(a.no) % 997) - (hash(b.no) % 997));
    // facet counts (each group counted with the other groups applied)
    const fc = { cat: {}, era: {}, rights: {}, kor: 0 };
    for (const e of ENTRIES) {
      if (passes(e, toks, 'cat')) fc.cat[e.cat] = (fc.cat[e.cat] || 0) + 1;
      if (passes(e, toks, 'era')) fc.era[e.era] = (fc.era[e.era] || 0) + 1;
      if (passes(e, toks, 'rights')) fc.rights[e.rk] = (fc.rights[e.rk] || 0) + 1;
      if (passes(e, toks, 'kor') && e.kor) fc.kor++;
    }
    return { res, fc };
  }
  function searchHash() {
    const p = new URLSearchParams();
    if (S.q) p.set('q', S.q);
    if (S.cat.size) p.set('cat', [...S.cat].join(','));
    if (S.era.size) p.set('era', [...S.era].join(','));
    if (S.rights.size) p.set('r', [...S.rights].join(','));
    if (S.photo) p.set('photo', S.photo);
    if (S.kor) p.set('kor', '1');
    if (S.sort !== 'best') p.set('sort', S.sort);
    const s = p.toString();
    return '#/search' + (s ? '?' + s : '');
  }
  function readSearch(qs) {
    const p = new URLSearchParams(qs || '');
    S.q = p.get('q') || '';
    S.cat = new Set((p.get('cat') || '').split(',').filter(k => CAT[k]));
    S.era = new Set((p.get('era') || '').split(',').filter(k => ERAS.some(r => r.k === k)));
    S.rights = new Set((p.get('r') || '').split(',').filter(k => RIGHTS[k]));
    S.photo = ['recent', 'linked', 'pending', 'added'].includes(p.get('photo')) ? p.get('photo') : '';
    S.kor = p.get('kor') === '1';
    S.sort = p.get('sort') || 'best';
  }

  // ---------- justified grid ----------
  const GRIDS = new Set();
  let relayoutT = 0;
  function scheduleRelayout() { clearTimeout(relayoutT); relayoutT = setTimeout(() => GRIDS.forEach(g => g.layout(true)), 120); }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(ents => ents.forEach(en => { const g = en.target._grid; if (g) g.layout(); })) : null;

  function tileHTML(e, o) {
    const r = e.r.ok ? 'ok' : 'check';
    return `<div class="tile${e.img.length || e.src ? '' : ' nophoto'}" data-ph data-no="${esc(e.no)}">` +
      `<a class="tile-link" href="#/item/${encodeURIComponent(e.no)}" aria-label="${esc(e.title)}">${fallbackHTML(e)}${imgHTML(e, 0, o.w || 480)}` +
      `<span class="tile-meta"><span class="tile-title">${esc(shortTitle(e.title, 80))}</span><span class="tile-sub num">${esc(e.year || 'n.d.')} · ${esc(e.no)}</span></span>` +
      `<span class="rdot ${r}" title="${esc(RIGHTS[r].en + ' · ' + RIGHTS[r].ko)}">${RIGHTS[r].ko}</span></a>` +
      (o.remove ? `<button type="button" class="tile-x" data-remove="${esc(e.no)}" aria-label="Remove from board">×</button>`
        : `<button type="button" class="tile-save${inAnyBoard(e.no) ? ' on' : ''}" data-save="${esc(e.no)}" aria-label="Save to lightbox" title="Save to lightbox 라이트박스에 담기"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button>`) +
      `</div>`;
  }
  function makeGrid(el, list, o) {
    o = o || {};
    const g = { el, list, shown: 0, tiles: [], w: 0, page: o.page || 60, o };
    el.classList.add('jg');
    el._grid = g;
    g.more = function (n) {
      const next = list.slice(g.shown, g.shown + (n || g.page));
      const tmp = document.createElement('div');
      tmp.innerHTML = next.map(e => tileHTML(e, o)).join('');
      Array.from(tmp.children).forEach((t, i) => { t._e = next[i]; g.tiles.push(t); });
      g.shown += next.length;
      g.layout(true);
    };
    g.layout = function (force) {
      const W = el.clientWidth;
      if (!W || (!force && W === g.w)) return;
      g.w = W;
      const H = o.rowH ? o.rowH(W) : (W < 560 ? 140 : W < 900 ? 180 : 220);
      const gap = W < 560 ? 4 : 6;
      const frag = document.createDocumentFragment();
      let row = [], sum = 0;
      const flush = (last) => {
        if (!row.length) return;
        const rowEl = document.createElement('div');
        rowEl.className = 'jrow';
        let h = (W - gap * (row.length - 1)) / sum;
        if (last && h > H * 1.15) h = H;
        rowEl.style.height = h.toFixed(2) + 'px';
        rowEl.style.gap = gap + 'px';
        rowEl.style.marginBottom = gap + 'px';
        row.forEach(t => {
          const r = ratioOf(t._e);
          t.style.flex = last && h === H ? `0 0 ${(r * H).toFixed(2)}px` : `${r} 1 0px`;
          rowEl.appendChild(t);
        });
        frag.appendChild(rowEl);
        row = []; sum = 0;
      };
      g.tiles.forEach(t => {
        const r = Math.max(0.4, Math.min(3.2, ratioOf(t._e)));
        row.push(t); sum += r;
        if (sum * H + gap * (row.length - 1) >= W) flush(false);
      });
      flush(true);
      el.textContent = '';
      el.appendChild(frag);
    };
    GRIDS.add(g);
    if (ro) ro.observe(el);
    g.more(o.first || g.page);
    return g;
  }
  function clearGrids() { GRIDS.forEach(g => ro && ro.unobserve(g.el)); GRIDS.clear(); }
  window.addEventListener('resize', () => { if (!ro) GRIDS.forEach(g => g.layout()); });

  // ---------- views ----------
  const view = $('#view');
  function setNav(k) {
    $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === k));
    document.body.dataset.page = k;
  }

  const TOPICS = [
    { en: 'Corea on old maps', ko: '옛 지도 속 코레아', set: { q: 'corea', cat: ['MAP'] }, cover: IMG_BASE + '01-coree-purple.jpg' },
    { en: 'Opening-era prints', ko: '개항기 판화', set: { cat: ['PRINT'], era: ['1876'] } },
    { en: 'War & leaflets', ko: '전쟁과 삐라', set: { q: 'leaflet|war|전쟁' } },
    { en: 'Modern printed matter', ko: '근대 인쇄물', set: { cat: ['PRINT'], era: ['1911'] } },
    { en: 'Seoul Olympics 1988', ko: '올림픽 1988', set: { q: 'olympic 1988' } }
  ];
  function topicHash(t) {
    const p = new URLSearchParams();
    if (t.set.q) p.set('q', t.set.q);
    if (t.set.cat) p.set('cat', t.set.cat.join(','));
    if (t.set.era) p.set('era', t.set.era.join(','));
    return '#/search?' + p.toString();
  }
  function topicMatches(t) {
    readSearch(topicHash(t).split('?')[1]);
    return runSearch().res;
  }

  // 구독 요금 안내 전용. 낱장 이미지 문의의 예시 금액에는 적용하지 않는다.
  const PLANS = [
    { name: 'Creator', fee: 50000, credit: 60000 },
    { name: 'Professional', fee: 150000, credit: 200000 },
    { name: 'Business', fee: 300000, credit: 450000 }
  ];
  const ROLLOVER = 6;
  const manWon = amount => fmt(amount / 10000) + '만 원';

  function planTable() {
    return `<div class="plan-table num">
      <table aria-label="월 구독료와 매월 받는 이미지 이용권 비교">
        <thead><tr><th scope="col">구분</th><th scope="col">월 구독료</th><th scope="col">매월 받는 이용권</th></tr></thead>
        <tbody>
          <tr><th scope="row">무료 회원</th><td>무료</td><td>검색 · 미리보기 · 저장</td></tr>
          ${PLANS.map(p => `<tr><th scope="row">${p.name}</th><td>${manWon(p.fee)}</td><td><b>${manWon(p.credit)}</b></td></tr>`).join('')}
          <tr><th scope="row">기업·기관</th><td>별도 협의</td><td>연간 계약</td></tr>
        </tbody>
      </table>
      <p class="small mute">요금 예시 · 부가세 별도 · 미사용 이용권은 최대 ${ROLLOVER}개월 이월</p>
    </div>`;
  }

  function membershipSummary() {
    return `<div class="membership-summary">
      <div class="sec-head"><h2>Membership <span class="ko">월 구독</span></h2><a class="more" href="#/membership">구독 정책과 혜택 →</a></div>
      <p>매달 이미지 이용권을 모아 두었다가 책을 펴내거나 영상을 만들 때 한꺼번에 쓰세요.</p>
      ${planTable()}
      <p class="small">비회원도 이미지를 낱장으로 문의할 수 있습니다. <a href="#/membership">6개월 선불 이용권과 기업·기관 연간 계약 안내 →</a></p>
    </div>`;
  }

  function renderMembership() {
    setNav('membership');
    view.innerHTML = `
      <div class="wrap membership">
        <header class="member-intro">
          <div>
            <p>Membership &nbsp; / &nbsp; 이미지 월 구독</p>
            <h1>필요한 순간,<br>역사를 꺼내 쓰세요.</h1>
            <p>옛 지도 한 장부터 다큐멘터리 한 편에 쓸 사진까지. <br>매달 쌓이는 이용권을 작업 일정에 맞춰 쓰세요.</p>
            <a href="#/search" class="btn ink">이미지 찾기</a>
          </div>
          <img src="${IMG_BASE}06-orbis-terrarum.jpg" alt="양반구 세계지도 도판" />
        </header>
        <section>
          <h2>Monthly plans <span class="ko">월 구독료와 이용권</span></h2>
          <p>필요한 이미지의 사용 범위를 고르면 해당 요금만큼 이용권에서 차감합니다.</p>
          ${planTable()}
          <div class="member-calc">
            <div class="member-inputs">
              <label>구독 상품<select id="planChoice">${PLANS.map((p,i) => `<option value="${i}"${i===1?' selected':''}>${p.name}</option>`).join('')}</select></label>
              <label>적립 기간<select id="planMonths">${Array.from({length: ROLLOVER},(_,i)=>`<option${i===2?' selected':''} value="${i+1}">${i+1}개월</option>`).join('')}</select></label>
            </div>
            <div><output id="planBalance" for="planChoice planMonths" class="num" aria-live="polite"></output>
              <p class="small mute">기간 중 사용하지 않은 경우의 예시 · 부가세 별도</p></div>
          </div>
        </section>
        <section>
          <h2>Member services <span class="ko">구독자 혜택</span></h2>
          <dl class="member-benefits">
            <div><dt>자료 발굴 요청</dt><dd>시대·장소·사건을 알려 주시면 주제에 맞는 소장 자료를 찾아드립니다.</dd></div>
            <div><dt>미공개 자료 우선 열람</dt><dd>아직 온라인에 등록되지 않은 관련 자료를 먼저 소개합니다.</dd></div>
            <div><dt>고해상도 촬영 요청</dt><dd>필요한 부분을 지정해 확대 촬영을 요청하세요. 신규 촬영 비용은 별도 견적으로 안내합니다.</dd></div>
            <div><dt>전문가 해설</dt><dd>제작 시기와 역사적 배경, 출처를 확인할 수 있도록 돕습니다.</dd></div>
            <div><dt>신규 입고 알림</dt><dd>관심 분야의 자료가 새로 들어오면 알려드립니다.</dd></div>
          </dl>
        </section>
        <section>
          <h2>Usage policy <span class="ko">이용권과 사용권 정책</span></h2>
          <dl class="member-terms">
            <div><dt>학술 목적 무료</dt><dd>${ACADEMIC_POLICY} 구독이나 이용권 차감 없이 이용하세요. <a href="#/guide" data-jump="g-credit">출처 표기법</a></dd></div>
            <div><dt>적립과 이월</dt><dd>매달 지급한 이용권 중 남은 금액은 지급일로부터 최대 ${ROLLOVER}개월간 이월해 쓸 수 있습니다.</dd></div>
            <div><dt>이미지별 차감</dt><dd>용도, 매체, 지역, 기간과 희소성 등급에 따른 <a href="#/guide" data-jump="g-fee">이미지별 요금</a>을 적용합니다. 기본 사용 범위는 한 판 또는 한 프로젝트이며 비독점입니다.</dd></div>
            <div><dt>별도 견적과 권리 확인</dt><dd>광고, 상품 제작, 독점 사용은 별도 견적이 필요합니다. ‘권리 확인 필요’ 이미지는 사용 전에 문의해 주세요.</dd></div>
            <div><dt>구독 해지 후</dt><dd>이미 발급받은 이미지 사용권은 구독을 해지해도 계약한 기간과 범위 안에서 유효합니다.</dd></div>
          </dl>
        </section>
        <section>
          <h2>Other options <span class="ko">이용 방식과 문의</span></h2>
          <p>비회원도 <a href="#/search">이미지를 골라 낱장으로 문의</a>할 수 있습니다. 한 프로젝트에 집중할 때는 6개월 선불 이용권을, 여러 프로젝트를 진행하는 기업·기관은 연간 계약을 문의하세요.</p>
          <div class="member-actions">
            <button type="button" class="btn ink" data-plan="월 구독">월 구독 문의</button>
            <button type="button" class="btn line" data-plan="6개월 선불 이용권">6개월 선불권 문의</button>
            <button type="button" class="btn line" data-plan="기업·기관 연간 계약">기업·기관 연간 계약 문의</button>
          </div>
          <p class="small mute">이 사이트에서는 결제하지 않습니다. 문의를 남기시면 이메일로 답변드립니다.</p>
        </section>
      </div>`;
    const choice = $('#planChoice'), months = $('#planMonths');
    const calculate = () => {
      const plan = PLANS[choice.value], n = Number(months.value);
      $('#planBalance').innerHTML = `${n}개월간 구독료 ${manWon(plan.fee*n)}으로 <strong>이용권 ${manWon(plan.credit*n)}</strong>`;
    };
    [choice, months].forEach(el => el.addEventListener('change', calculate));
    calculate();
    $$('[data-plan]',view).forEach(btn => btn.addEventListener('click', () => {
      const topic = btn.dataset.plan === '월 구독' ? PLANS[choice.value].name + ' 월 구독' : btn.dataset.plan;
      openQuote(null, true, topic);
    }));
  }

  function renderHome() {
    setNav('home');
    const topics = TOPICS.map(t => {
      const res = topicMatches(t);
      const pick = res.find(e => !e.replica && e.img.length) || res[0];
      const cover = t.cover ? `<img src="${esc(t.cover)}" alt="" loading="lazy">` : (pick ? imgHTML(pick, 0, 600) : '');
      return `<a class="topic" href="${topicHash(t)}"><span class="topic-img${t.cover ? '' : ' dark'}" data-ph><span class="fb"><span class="fb-big">${esc(t.ko)}</span></span>${cover}</span>` +
        `<span class="topic-txt"><b>${esc(t.en)}</b><span class="ko">${esc(t.ko)}</span><span class="num mute">${fmt(res.length)} images</span></span></a>`;
    }).join('');
    S.q = ''; S.cat.clear(); S.era.clear(); S.rights.clear(); S.kor = false; S.photo = '';
    view.innerHTML = `
      <section class="hero">
        <div class="hero-in">
          <p class="eyebrow">Image licensing for researchers, publishers, broadcasters &amp; museums · 사진 사용권</p>
          <h1>Old images of Korea, <span class="nowrap">ready to license.</span></h1>
          <p class="hero-ko">한국을 그린 옛 지도와 판화, 책 속 이미지 찾기</p>
          <div class="hero-academic">
            <span class="acad-badge">학술용 무료 · FREE</span>
            <p>논문 · 학회 발표 · 학술서 등 <b>학술 목적은 출처만 표기하면 무료</b>로 이용하실 수 있습니다. <a href="#/guide" data-jump="g-policy">안내 보기 →</a></p>
          </div>
          <form class="big-search" id="heroSearch" role="search" autocomplete="off">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input id="heroQ" type="search" placeholder="Try “Corea 1700s”, “삐라”, “Quelpaert”, “Seoul postcard”" aria-label="Search images">
            <button type="submit" class="btn ink">Search</button>
          </form>
          <p class="hero-stats num">${summary}</p>
        </div>
      </section>
      <section class="wrap">
        <div class="sec-head"><h2>New photos <span class="ko">새로 올린 사진</span></h2><a class="more" href="#/search?photo=recent">신규 사진 보기 →</a></div>
        <p class="note">12월 26일 폴더에서 확인한 소장품 ${recent.length}점의 사진 ${photoCount(recent)}장입니다. <a href="#/search?photo=added">12월 27일 목록에 추가된 품번 ${added.length}개 보기 →</a></p>
        <div id="gRecent"></div>
      </section>
      <section class="wrap">
        <div class="sec-head"><h2>Popular topics <span class="ko">인기 주제</span></h2></div>
        <div class="topics">${topics}</div>
      </section>
      <section class="wrap">
        <div class="sec-head"><h2>Featured plates <span class="ko">대표 도판</span></h2><a class="more" href="#/search?q=repl">All 16 →</a></div>
        <div id="gFeat"></div>
      </section>
      <section class="wrap who">
        <div class="sec-head"><h2>Who licenses here <span class="ko">누가 쓰나</span></h2></div>
        <div class="who-grid">
          <div><b>Publishers & textbooks</b><span class="ko">출판사 · 교과서</span><p>300 dpi files, a ready credit line and a licence certificate in minutes.</p></div>
          <div><b>Broadcast & documentary</b><span class="ko">방송 · 다큐 · 유튜브</span><p>4K-ready originals, detail crops allowed, priced by broadcasts.</p></div>
          <div><b>Museums & exhibitions</b><span class="ko">박물관 · 전시</span><p>Large-format output sizes for panels and wall graphics.</p></div>
          <div><b>Design & merchandise</b><span class="ko">굿즈 · 디자인</span><p>Commercial and exclusive terms for postcards, calendars, packaging.</p></div>
        </div>
      </section>
      <section class="wrap fees">
        <div class="sec-head"><h2>Fees <span class="ko">요금</span></h2><a class="more" href="#/guide" data-jump="g-policy">Pricing policy 요금 정책 →</a></div>
        <div class="fee-strip num">
          <div class="fee-free"><span>Academic 학술</span><b>${FREE_LABEL}</b><em>논문 · 학회 · 학술서 · 출처 표기 시 전액 무료</em></div>
          <div><span>Book interior 책 본문</span><b>from ${won(MIN_FEE)}</b><em>Korea ${won(BASE)} · world ${won(BASE * 2)}</em></div>
          <div><span>Book cover 책 표지</span><b>${won(BASE * 2.5)}</b><em>Korea, standard rarity · 국내 · 보통 등급</em></div>
          <div><span>Volume 묶음</span><b>${Math.round(VOLUME[1][1] * 100)}–${Math.round(VOLUME[0][1] * 100)}% off</b><em>${VOLUME[1][0]}+ images · 장 이상</em></div>
        </div>
        <p class="small mute">Example fees, VAT excluded — the fee follows use, territory and the rarity of the image. 예시 요금 · VAT 별도.</p>
        ${membershipSummary()}
      </section>`;
    makeGrid($('#gFeat'), ENTRIES.filter(e => e.replica), { page: 16, rowH: W => W < 560 ? 150 : 240 });
    makeGrid($('#gRecent'), recent, { page: 8, rowH: W => W < 560 ? 160 : 270 });
    if (window.innerWidth < 560) $('#heroQ').placeholder = 'Corea 1700s, 삐라, Seoul…';
    $('#heroSearch').addEventListener('submit', ev => { ev.preventDefault(); goSearch($('#heroQ').value); });
  }

  function goSearch(q) {
    S.q = (q || '').trim(); S.cat.clear(); S.era.clear(); S.rights.clear(); S.kor = false; S.photo = ''; S.sort = 'best';
    location.hash = searchHash();
  }

  function facetHTML(fc) {
    const chk = (group, k, label, ko, n, on) =>
      `<label class="fopt${n ? '' : ' zero'}"><input type="checkbox" data-f="${group}" value="${k}"${on ? ' checked' : ''}><span>${label}${ko ? ` <em>${ko}</em>` : ''}</span><i class="num">${fmt(n || 0)}</i></label>`;
    return `
      <div class="fgroup"><h3>Photos <span class="ko">사진 연결</span></h3>
        <select id="photoFilter" aria-label="사진 연결 상태">
          <option value="">전체 소장품과 영인본</option>
          <option value="added">12월 27일 신규 품번</option>
          <option value="recent">12월 26일 신규 사진</option>
          <option value="linked">사진 연결됨 (영인본 제외)</option>
          <option value="pending">사진 연결 대기</option>
        </select></div>
      <div class="fgroup"><h3>Type <span class="ko">종류</span></h3>${Object.keys(CAT).map(k => chk('cat', k, CAT[k].en, CAT[k].ko, fc.cat[k], S.cat.has(k))).join('')}</div>
      <div class="fgroup"><h3>Period <span class="ko">시대</span></h3>${ERAS.map(r => chk('era', r.k, r.en, r.ko, fc.era[r.k], S.era.has(r.k))).join('')}</div>
      <div class="fgroup"><h3>Usage rights <span class="ko">사용 가능 범위</span></h3>
        ${chk('rights', 'ok', 'Cleared', '사용 가능', fc.rights.ok, S.rights.has('ok'))}
        ${chk('rights', 'check', 'Rights check', '권리 확인 필요', fc.rights.check, S.rights.has('check'))}
        <p class="fhelp">Cleared = made before 1950 and author dead 70+ years. Author prints (e.g. Jacoulet, Olympic art posters) and post-1950 work need a rights check.</p></div>
      <div class="fgroup"><h3>Korea <span class="ko">한국 관련</span></h3>
        <label class="fopt switch"><input type="checkbox" data-f="kor" value="1"${S.kor ? ' checked' : ''}><span>Korea-related only <em>한국 관련만</em></span><i class="num">${fmt(fc.kor)}</i></label></div>
      <div class="fgroup soon"><h3>Orientation · Colour <span class="ko">가로/세로 · 색/흑백</span></h3>
        <label class="fopt"><input type="checkbox" disabled><span>Landscape <em>가로</em></span></label>
        <label class="fopt"><input type="checkbox" disabled><span>Portrait <em>세로</em></span></label>
        <label class="fopt"><input type="checkbox" disabled><span>Colour <em>색</em></span></label>
        <p class="fhelp">Available once photo pixel sizes are logged in the ledger (plan §7). 사진 정리 후 제공.</p></div>`;
  }

  let curRes = [];
  function renderSearch(qs) {
    setNav('search');
    readSearch(qs);
    view.innerHTML = `
      <div class="wrap search-page">
        <aside class="filters" id="filters" aria-label="Filters">
          <div class="filters-head"><b>Filters <span class="ko">거르기</span></b><button type="button" class="link" data-reset>Reset 초기화</button><button type="button" class="icon-btn only-m" data-close-filters aria-label="Close filters">×</button></div>
          <div id="facets"></div>
          <button type="button" class="btn ink only-m wide" data-close-filters>Show results</button>
        </aside>
        <section class="results">
          <form class="res-search" id="resSearch" role="search" autocomplete="off">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input id="resQ" type="search" value="${esc(S.q)}" placeholder="Search title, maker, description, Item No. — Corea = Korea = 조선 = 한국" aria-label="Search">
          </form>
          <div class="res-bar">
            <p class="res-count" id="resCount" aria-live="polite"></p>
            <div class="res-tools">
              <button type="button" class="btn line only-m" id="openFilters">Filters <span class="num" id="fN"></span></button>
              <label class="sort">Sort <select id="sortSel">
                <option value="best">Best match</option><option value="old">Oldest first</option><option value="new">Newest first</option><option value="photos">Most photos</option>
              </select></label>
            </div>
          </div>
          <div class="chips" id="chips"></div>
          <div id="gRes"></div>
          <div class="res-more" id="resMore"></div>
        </section>
      </div>`;
    $('#sortSel').value = S.sort;
    refreshSearch();
    $('#resQ').addEventListener('input', debounce(() => { S.q = $('#resQ').value; refreshSearch(true); }, 160));
    $('#resSearch').addEventListener('submit', ev => { ev.preventDefault(); S.q = $('#resQ').value; refreshSearch(true); $('#resQ').blur(); });
    $('#sortSel').addEventListener('change', () => { S.sort = $('#sortSel').value; refreshSearch(true); });
    $('#filters').addEventListener('change', ev => {
      const i = ev.target;
      if (i.id === 'photoFilter') { S.photo = i.value; refreshSearch(true); return; }
      if (!i.dataset.f) return;
      if (i.dataset.f === 'kor') S.kor = i.checked;
      else { const set = S[i.dataset.f]; i.checked ? set.add(i.value) : set.delete(i.value); }
      refreshSearch(true);
    });
    $('#openFilters').addEventListener('click', () => document.body.classList.add('filters-open'));
  }
  function refreshSearch(push) {
    if (push) history.replaceState(null, '', searchHash());
    const { res, fc } = runSearch();
    curRes = res;
    $('#facets').innerHTML = facetHTML(fc);
    $('#photoFilter').value = S.photo;
    const ok = res.filter(e => e.r.ok).length;
    $('#resCount').innerHTML = `<b class="num">${fmt(res.length)}</b> ${res.length === 1 ? 'item' : 'items'}${S.q ? ` for “${esc(S.q)}”` : ''} <span class="mute">· <span class="num">${fmt(ok)}</span> cleared 사용 가능 · <span class="num">${fmt(res.length - ok)}</span> rights check</span>`;
    const chips = [];
    if (S.q) chips.push(['q', '', `“${S.q}”`]);
    S.cat.forEach(k => chips.push(['cat', k, CAT[k].en]));
    S.era.forEach(k => chips.push(['era', k, ERAS.find(r => r.k === k).en]));
    S.rights.forEach(k => chips.push(['rights', k, RIGHTS[k].en]));
    if (S.photo) chips.push(['photo', '', $('#photoFilter').selectedOptions[0].textContent]);
    if (S.kor) chips.push(['kor', '', 'Korea-related']);
    const nf = S.cat.size + S.era.size + S.rights.size + (S.kor ? 1 : 0) + (S.photo ? 1 : 0);
    $('#fN').textContent = nf ? '(' + nf + ')' : '';
    $('#chips').innerHTML = chips.map(c => `<button type="button" class="chip" data-chip="${c[0]}" data-v="${esc(c[1])}">${esc(c[2])} <span aria-hidden="true">×</span></button>`).join('') +
      (S.q && synOf(norm(S.q.trim())) ? `<span class="syn-note">Also searching: ${esc(synOf(norm(S.q.trim())).join(' · '))}</span>` : '');
    clearGrids();
    const gEl = $('#gRes');
    if (!res.length) {
      gEl.innerHTML = `<div class="empty"><b>No images match.</b><p>Try another spelling — Corea, Corée, Korea, 조선 and 한국 are searched together.</p><button type="button" class="btn line" data-reset>Reset filters 필터 초기화</button></div>`;
      gEl.className = '';
      $('#resMore').innerHTML = '';
      return;
    }
    gEl.className = ''; gEl.innerHTML = '';
    const g = makeGrid(gEl, res, { page: 60 });
    const moreBtn = () => {
      $('#resMore').innerHTML = g.shown < res.length ? `<button type="button" class="btn line" id="moreBtn">Show more <span class="num mute">${fmt(g.shown)} / ${fmt(res.length)}</span></button>` : (res.length > 60 ? `<p class="mute num">All ${fmt(res.length)} shown</p>` : '');
      const b = $('#moreBtn'); if (b) b.addEventListener('click', () => { g.more(); moreBtn(); });
    };
    moreBtn();
  }
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  // ---------- detail ----------
  let SEL = newSel();
  function wmHTML() {
    const line = Array(5).fill('TJKIM COLLECTION · PREVIEW').join('  ');
    return `<div class="wm" aria-hidden="true"><div class="wm-in">${Array(16).fill(`<span>${line}</span>`).join('')}</div></div>`;
  }
  function renderItem(no) {
    const e = BY_NO.get(no);
    if (!e) { view.innerHTML = `<div class="wrap empty"><b>Item ${esc(no)} not found.</b><p><a href="#/search">Back to search</a></p></div>`; return; }
    setNav('item');
    SEL = newSel();
    const thumbs = e.src ? [`<button type="button" class="thumb on" data-ph data-idx="0"><span class="fb"><span class="fb-meta">1</span></span><img src="${esc(e.src)}" alt="" loading="lazy"></button>`]
      : e.img.map((id, i) => `<button type="button" class="thumb${i ? '' : ' on'}" data-ph data-idx="${i}" aria-label="Photo ${i + 1}"><span class="fb"><span class="fb-meta num">${i + 1}</span></span>${imgHTML(e, i, 200)}</button>`);
    const extra = !e.replica && e.nimg ? `<span class="thumb-more num">${e.recent ? '12월 26일 신규 사진' : '10월 16일 기존 사진'}</span>` : '';
    const rk = e.r.ok ? 'ok' : 'check';
    const back = curRes.length ? searchHash() : '#/search';
    const desc = e.desc ? esc(e.desc) : '<span class="mute">No description available. 설명 없음.</span>';
    const similar = ENTRIES.filter(x => x.nimg && x !== e && x.cat === e.cat && x.era === e.era && x.kor === e.kor).sort((a, b) => (hash(a.no + no) % 1000) - (hash(b.no + no) % 1000)).slice(0, 12);
    view.innerHTML = `
      <div class="wrap detail">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="${back}">← Results</a><span>/</span><a href="#/search?cat=${e.cat}">${esc(CAT[e.cat].en)}</a><span>/</span><span class="num">${esc(e.no)}</span></nav>
        <div class="d-grid">
          <section class="d-left">
            <div class="preview${e.src || e.img.length ? '' : ' nophoto'}" data-ph id="preview">
              <span class="fb pv-fb"><span class="fb-cat">${esc(CAT[e.cat].en)} · ${esc(CAT[e.cat].ko)}</span><span class="fb-title">${esc(shortTitle(e.title, 140))}</span>
                <span class="fb-note">${e.nimg ? '사진을 불러오지 못했습니다. 드라이브 접근 권한을 확인해 주세요.' : e.ambiguous ? '같은 품번에 여러 자료가 있어 사진을 연결하지 않았습니다.' : '아직 연결된 사진이 없습니다.'}</span></span>
              <div class="pv-img" id="pvImg">${imgHTML(e, 0, 1600, true)}</div>
              ${wmHTML()}
              ${e.nimg ? '<span class="pv-tag">Watermarked preview · 미리보기</span>' : ''}
            </div>
            <div class="thumbs" id="thumbs">${thumbs.join('')}${extra}</div>
            ${e.nimg ? '<p class="small mute">Watermarked preview · 미리보기용 사진입니다.</p>' : ''}
          </section>
          <aside class="d-right">
            <p class="itemno num">Item No. <b>${esc(e.no)}</b></p>
            <h1 class="d-title">${esc(e.title)}</h1>
            <dl class="label">
              <div><dt>Maker 제작</dt><dd>${esc(e.maker || '—')}</dd></div>
              <div><dt>Year 연도</dt><dd class="num">${esc(e.year || 'n.d.')}</dd></div>
              <div><dt>Size 크기</dt><dd class="num">${esc(e.size || '—')}</dd></div>
              <div><dt>Type 종류</dt><dd>${esc(CAT[e.cat].en)} · ${esc(CAT[e.cat].ko)}${e.kor ? ' · Korea 한국 관련' : ''}</dd></div>
              <div><dt>Photos 사진</dt><dd class="num">${e.src ? '1 (replica plate)' : fmt(e.nimg)}</dd></div>
            </dl>
            <div class="rights ${rk}"><span class="badge ${rk}">${RIGHTS[rk].en} · ${RIGHTS[rk].ko}</span><p>${esc(e.r.why)}</p></div>
            <div class="lic" id="lic"></div>
            <div class="cite">
              <span class="cite-lbl">Credit line 출처 표기</span>
              <code id="citeTxt">© TJKIM COLLECTION (${esc(e.no)})</code>
              <button type="button" class="btn line sm" data-copy="© TJKIM COLLECTION (${esc(e.no)})">Copy 복사</button>
            </div>
          </aside>
          <section class="d-desc">
          <h2>About this item <span class="ko">설명</span></h2>
          <p>${desc}</p>
          ${e.cond ? `<p class="small"><b>Condition 상태:</b> ${esc(e.cond)}</p>` : ''}
          </section>
        </div>
        <section class="d-more">
          <div class="sec-head"><h2>More like this <span class="ko">비슷한 이미지</span></h2></div>
          <div id="gSim"></div>
        </section>
      </div>`;
    if (e.nimg) renderLic(e);
    if (similar.length) makeGrid($('#gSim'), similar, { page: 12 });
    const pv = $('#preview');
    pv.addEventListener('contextmenu', ev => { ev.preventDefault(); toast('Preview is watermarked — license the image for the clean file. 미리보기는 저장할 수 없습니다.'); });
    pv.addEventListener('dragstart', ev => ev.preventDefault());
    $('#thumbs').addEventListener('click', ev => {
      const b = ev.target.closest('.thumb'); if (!b || e.src) return;
      $$('.thumb', $('#thumbs')).forEach(x => x.classList.toggle('on', x === b));
      pv.classList.remove('nophoto', 'loaded');
      $('#pvImg').innerHTML = imgHTML(e, +b.dataset.idx, 1600, true);
    });
    window.scrollTo(0, 0);
  }

  function renderLic(e) {
    const P = parts(SEL, e), L = P.L, m = P.m;
    const qd = QTY[m[1]];
    const pr = priceOf(SEL, e);
    const blocked = !e.r.ok;
    const reason = blocked ? 'Not purchasable online — rights check needed. Ask for a quote and we confirm the rights holder. 권리 확인 필요: 장바구니 대신 견적 요청.' : (pr.quote ? 'Exclusive and extended licences are priced by quote. 확장·독점은 견적으로 진행합니다.' : '');
    const opt = (arr, cur) => arr.map((o, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${esc(o[0])}</option>`).join('');
    const rk = rarityOf(e), R = RARITY[rk];
    const calc = pr.free ? (blocked ? 'Please check rights before use. 학술 목적이라도 사용 전에 권리 확인을 요청해 주세요.' : ACADEMIC_POLICY) : pr.quote ? 'Typically from ₩3,000,000 for 1-year exclusivity (example).'
      : pr.steps.map(s => `${esc(s[0])} <span class="mute">${esc(s[1])}</span>`).join(' ') + ` · ≈ US$${fmt(Math.round(pr.total / 1400))}`;
    $('#lic').innerHTML = `
      <h2 class="lic-h">Choose a licence <span class="ko">사용권 선택</span></h2>
      <p class="lic-free-note"><span class="acad-badge">학술용 무료</span> 논문 · 학회 발표 · 학술서 등 학술 목적은 출처 표기 시 무료로 이용하실 수 있습니다.</p>
      <div class="lic-types" role="radiogroup" aria-label="Licence type">
        ${LIC_ORDER.map(k => `<label class="ltype${SEL.type === k ? ' on' : ''}"><input type="radio" name="ltype" value="${k}"${SEL.type === k ? ' checked' : ''}>
          <b>${LIC[k].en}</b><span class="ko">${LIC[k].ko}${k === 'academic' ? ' · 학술용 출처 표기 시 무료' : ''}</span><span class="lt-res num">${LIC[k].res}</span></label>`).join('')}
      </div>
      <p class="lic-note">${esc(L.note)} · file ${esc(L.res)}</p>
      <div class="lic-sel">
        <label>Media 매체<select data-sel="media">${opt(L.media, SEL.media)}</select></label>
        ${P.pl ? `<label>Placement 지면<select data-sel="place">${opt(PLACE, SEL.place)}</select></label>` : ''}
        ${L.flat ? '' : `<label>${esc(qd.lbl)}<select data-sel="qty">${opt(qd.opts, SEL.qty)}</select></label>`}
        ${P.t ? `<label>Territory 지역<select data-sel="terr">${opt(TERR, SEL.terr)}</select></label>` : ''}
        <label>Term 기간<select data-sel="period"${L.fixedPeriod ? ' disabled' : ''}>${L.fixedPeriod ? '<option>No time limit 기간 제한 없음</option>' : opt(PERIOD, SEL.period)}</select></label>
        ${P.u ? `<label>Use 사용 회차<select data-sel="use">${opt(USE, SEL.use)}</select></label>` : ''}
      </div>
      ${L.flat || L.quote ? '' : `<p class="rar"><span class="rar-b r${rk}">Rarity ${rk} · ${R.ko}</span><span>${esc(R.note)} <b class="num">× ${R.x}</b> <span class="mute">(estimated from the ledger 장부 기준 추정)</span></span></p>`}
      <div class="price">
        <div class="price-top"><span>Example fee <b class="ko">요금 예시</b></span><span class="price-val num">${blocked && pr.free ? '권리 확인 필요' : pr.quote ? 'By quote 견적' : pr.free ? FREE_LABEL : won(pr.total)}</span></div>
        <p class="price-calc num">${calc}</p>
        ${pr.floored ? `<p class="price-calc">Minimum fee per image ${won(MIN_FEE)}. 1건 최저 요금.</p>` : ''}
        <p class="price-warn">${pr.free ? (blocked ? '' : '아래에서 이 이미지의 출처를 복사하세요.') : '예시 금액 — 확정 요금이 아닙니다. Estimated fees exclude VAT.'} <a href="#/guide" data-jump="g-policy">How fees work 요금 정책 →</a> · <a href="#/membership">월 구독 안내 →</a></p>
      </div>
      <div class="buy">
        <button type="button" class="btn blue" id="addCart"${blocked || pr.quote ? ' disabled aria-describedby="buyWhy"' : ''}>Add to cart <span class="ko">장바구니</span></button>
        <button type="button" class="btn line" id="askQuote">Request quote <span class="ko">견적 요청</span></button>
        <button type="button" class="btn ghost${inAnyBoard(e.no) ? ' on' : ''}" data-save="${esc(e.no)}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4-6 4z"/></svg> Lightbox</button>
      </div>
      ${reason ? `<p class="buy-why" id="buyWhy">${esc(reason)}</p>` : ''}`;
    $$('input[name=ltype]', $('#lic')).forEach(r => r.addEventListener('change', () => { SEL = newSel(r.value); renderLic(e); }));
    $$('[data-sel]', $('#lic')).forEach(s => s.addEventListener('change', () => { SEL[s.dataset.sel] = +s.value; if (s.dataset.sel === 'media') SEL.qty = 0; renderLic(e); }));
    $('#addCart').addEventListener('click', () => addToCart(e));
    $('#askQuote').addEventListener('click', () => openQuote(e));
  }

  // ---------- cart ----------
  function addToCart(e) {
    const pr = priceOf(SEL, e); if (pr.quote || !e.r.ok) return;
    const lb = selLabels(SEL, e);
    const key = [e.no, SEL.type, SEL.media, SEL.qty, SEL.period, SEL.place, SEL.terr, SEL.use].join('|');
    if (cart.some(l => l.key === key)) { toast('Already in cart with the same licence. 이미 담겨 있습니다.'); openCart(); return; }
    cart.push({ key, no: e.no, title: e.title, ...lb, price: pr.total });
    saveCart();
    toast('Added to cart · 장바구니에 담았습니다');
    openCart();
  }
  function cartTotals() {
    const sub = cart.reduce((s, l) => s + l.price, 0);
    const paidCount = cart.filter(l => l.price > 0).length;
    const v = VOLUME.find(x => paidCount >= x[0]);
    const rate = v ? v[1] : 0, disc = Math.round(sub * rate / 1000) * 1000, net = sub - disc;
    const vat = Math.round(net * 0.1);
    return { sub, paidCount, rate, disc, net, vat, total: net + vat };
  }
  // Totals rows shared by cart drawer and checkout; nudges toward the next volume step.
  function totalsHTML(t) {
    if (!t.total) return `<p class="note">${ACADEMIC_POLICY}</p>`;
    const next = VOLUME.slice().reverse().find(x => t.paidCount < x[0]);
    return `<dl class="totals num"><div><dt>Subtotal 소계</dt><dd>${won(t.sub)}</dd></div>` +
      (t.disc ? `<div class="disc"><dt>Volume discount ${Math.round(t.rate * 100)}% 묶음 할인</dt><dd>− ${won(t.disc)}</dd></div>` : '') +
      `<div><dt>VAT 10% 부가세</dt><dd>${won(t.vat)}</dd></div><div class="grand"><dt>Total 합계 (예시)</dt><dd>${won(t.total)}</dd></div></dl>` +
      (next ? `<p class="small mute">${next[0]}+ paid images: ${Math.round(next[1] * 100)}% off. 50+ images a year: annual contract. 유료 이미지 ${next[0]}장 이상 ${Math.round(next[1] * 100)}% 할인.</p>` : `<p class="small mute">50+ images a year? An annual contract is cheaper. 연간 계약 문의.</p>`);
  }
  function renderCart() {
    const body = $('#cartBody'), foot = $('#cartFoot');
    if (!cart.length) {
      body.innerHTML = `<div class="empty sm"><b>Your cart is empty.</b><p>Open an image, choose a licence and add it here. 비어 있습니다.</p></div>`;
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = cart.map((l, i) => {
      const e = BY_NO.get(l.no);
      return `<div class="cline"><a class="cthumb" data-ph href="#/item/${encodeURIComponent(l.no)}">${e ? fallbackMini(e) + imgHTML(e, 0, 200) : ''}</a>
        <div class="cinfo"><a href="#/item/${encodeURIComponent(l.no)}" class="ctitle">${esc(shortTitle(l.title, 70))}</a>
        <span class="num small mute">${esc(l.no)}</span>
        <span class="small">${esc(l.lic)} · ${esc(l.media)}</span><span class="small mute">${esc(l.qty)} · ${esc(l.period)} · ${esc(l.res)}</span></div>
        <div class="cprice"><b class="num">${won(l.price)}</b><button type="button" class="link" data-rm-line="${i}">Remove</button></div></div>`;
    }).join('');
    const t = cartTotals();
    foot.innerHTML = `${totalsHTML(t)}
      <a class="btn blue wide" href="#/checkout" data-close-cart>${t.total ? 'Purchase inquiry 구매 문의하기' : 'Free use inquiry 무료 이용 문의하기'}</a>
      <p class="small mute">사이트에서는 결제하지 않습니다. 문의를 남기시면 이메일로 답변드립니다. No payment is taken here.</p>`;
  }
  function fallbackMini(e) { return `<span class="fb"><span class="fb-meta">${esc(CAT[e.cat].ko)}</span></span>`; }
  function openCart() { renderCart(); $('#cart').classList.add('open'); $('#cart').setAttribute('aria-hidden', 'false'); $('#scrim').hidden = false; }
  function closeCart() { $('#cart').classList.remove('open'); $('#cart').setAttribute('aria-hidden', 'true'); $('#scrim').hidden = true; }

  function renderCheckout() {
    setNav('checkout');
    if (!cart.length) { view.innerHTML = `<div class="wrap narrow empty"><b>Cart is empty.</b><p><a href="#/search">Find images →</a></p></div>`; return; }
    const t = cartTotals();
    view.innerHTML = `
      <div class="wrap checkout">
        <h1 class="page-h">${t.total ? 'Purchase inquiry 이미지 구매 문의' : 'Academic use 학술용 무료 이용 문의'}</h1>
        <p class="note">${t.total ? '문의를 남기시면 사용 권리와 최종 금액을 확인해 이메일로 답변드립니다. 이 사이트에서는 결제하지 않습니다. No payment is taken here.' : '출처를 표시하면 무료로 쓰실 수 있습니다. 문의를 남기시면 이메일로 답변드립니다. No payment needed.'}</p>
        <div class="co-member" id="coMember"></div>
        <div class="co-grid">
          <form class="co-form" id="coForm" novalidate>
            <fieldset><legend>Licensee 사용자</legend>
              <label>Full name 이름 *<input name="name" required autocomplete="name" maxlength="60"></label>
              <label>Organisation 회사·기관<input name="org" autocomplete="organization" maxlength="120"></label>
              <label>Email 이메일 *<input name="email" type="email" required autocomplete="email" maxlength="254"></label>
              <label>Phone 전화번호<input name="phone" type="tel" autocomplete="tel" maxlength="30"></label>
              <label>Country 국가<select name="country"><option>Korea 대한민국</option><option>Japan</option><option>United States</option><option>United Kingdom</option><option>France</option><option>Germany</option><option>Other</option></select></label>
            </fieldset>
            <fieldset><legend>Project 사용처</legend>
              <label>Project / publication title 프로젝트명 *<input name="project" required maxlength="200" placeholder="e.g. Middle-school history textbook, ch. 4"></label>
              <label>Requests 요청 사항<textarea name="notes" rows="8" maxlength="3000" placeholder="필요한 내용을 자유롭게 적어 주세요.&#10;예) 실을 크기와 위치, 잘라 쓸 부분, 필요한 파일 크기, 받아야 하는 날짜, 방송 · 출간 일정, 세금계산서"></textarea></label>
            </fieldset>
            <label class="radio agree"><input type="checkbox" name="agree" required> I agree to the licence terms and will credit <code>© TJKIM COLLECTION (Item No.)</code> *</label>
            <label class="radio agree"><input type="checkbox" name="privacy" required> 문의 확인과 답변을 위해 위에 적은 정보를 매장에서 저장하고 담당자에게 이메일로 전달하는 데 동의합니다. *</label>
            <p class="form-err" id="coErr" role="alert"></p>
            <button type="submit" class="btn blue wide">${t.total ? 'Send inquiry 구매 문의하기' : 'Send inquiry 무료 이용 문의하기'}</button>
          </form>
          <aside class="co-sum">
            <h2>Selected images <span class="ko">선택한 이미지</span></h2>
            ${cart.map(l => `<div class="sum-line"><div><b>${esc(shortTitle(l.title, 60))}</b><span class="small mute num">${esc(l.no)} · ${esc(l.lic)}</span><span class="small mute">${esc(l.media)} · ${esc(l.qty)} · ${esc(l.period)}</span></div><span class="num">${won(l.price)}</span></div>`).join('')}
            ${totalsHTML(t)}
          </aside>
        </div>
      </div>`;
    paintMember();
    $('#coForm').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = ev.target, err = [], submit = $('button[type=submit]', f);
      if (submit.disabled) return;
      $$('.invalid', f).forEach(x => x.classList.remove('invalid'));
      ['name', 'email', 'project'].forEach(n => { if (!f[n].value.trim()) { err.push(n); f[n].classList.add('invalid'); } });
      if (f.email.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value)) { err.push('email'); f.email.classList.add('invalid'); }
      if (!f.agree.checked || !f.privacy.checked) err.push('agree');
      if (err.length) { $('#coErr').textContent = '필수 항목' + (err.includes('agree') ? '과 동의 칸' : '') + '을 확인해 주세요. Please fill the required fields' + (err.includes('agree') ? ' and tick both boxes' : '') + '.'; return; }
      $('#coErr').textContent = '';
      submit.disabled = true;
      // 같은 문의를 두 번 눌러도 한 번만 접수되도록, 접수가 끝날 때까지 같은 번호를 쓴다.
      requestId = requestId || newRequest();
      const sent = cart.slice(), totals = cartTotals();
      try {
        const { number } = await window.TJAccount.api('orders', {
          shop: '008', request: requestId, agree: true, name: f.name.value, email: f.email.value, phone: f.phone.value, org: f.org.value, country: f.country.value,
          project: f.project.value, note: f.notes.value, total: totals.total,
          items: sent.map(l => ({ no: l.no, option: [l.lic, l.media, l.qty, l.period].join(' · '), price: l.price }))
        });
        receipt = { number, created: new Date().toISOString(), status: '접수', member: !!window.TJAccount.state.user, email: f.email.value.trim(), note: f.notes.value.trim(),
          items: sent.map(l => ({ no: l.no, title: l.title, frame: [l.lic, l.media, l.qty, l.period].join(' · '), price: l.price })),
          extra: [['문의 종류', totals.total ? '이미지 구매 문의' : '학술용 무료 이용 문의'], ['사용처', f.project.value.trim()], ['회사 · 기관', f.org.value.trim()], ['화면에 표시된 예시 금액', totals.total ? won(totals.total) + ' (부가세 포함)' : '무료']].filter(r => r[1]) };
        requestId = '';
        cart = cart.filter(l => !sent.includes(l)); saveCart();
        window.TJAccount.refresh();
        if (f.isConnected) location.hash = '#/order/' + number;
      } catch (e) {
        // 접수 내용을 고친 뒤 다시 보내는 경우에는 새 번호로 접수한다.
        if (/이미 접수한/.test(e.message)) requestId = '';
        $('#coErr').textContent = e.message;
        submit.disabled = false;
      }
    });
  }
  let requestId = '', receipt = null;

  // 구매 문의 화면의 회원 안내. 로그인하면 이름 · 이메일을 채우고 이메일을 잠근다.
  function paintMember() {
    const box = $('#coMember'), f = $('#coForm');
    if (!box || !f) return;
    const { ready, available, user } = window.TJAccount.state;
    box.hidden = !ready;
    if (!ready) return;
    if (!available) box.innerHTML = '<p>지금은 문의를 접수할 수 없습니다. 잠시 후 다시 열어 주세요. Inquiries are unavailable right now.</p>';
    else if (user) box.innerHTML = `<p><b>${esc(user.name)}</b> 님으로 문의합니다. 문의 내역은 회원 메뉴에서 볼 수 있습니다.</p><button type="button" class="btn line sm" data-account="orders">내 문의</button>`;
    else box.innerHTML = '<p>로그인하면 이름과 이메일이 자동으로 채워지고 문의 내역을 다시 볼 수 있습니다. 비회원도 문의할 수 있습니다.</p><span><button type="button" class="btn ink sm" data-account="login">로그인</button> <button type="button" class="btn line sm" data-account="signup">회원가입</button></span>';
    if (user) { f.name.value = f.name.value || user.name; f.phone.value = f.phone.value || user.phone || ''; f.email.value = user.email; }
    f.email.readOnly = !!user;
  }

  function renderOrder(id) {
    setNav('checkout');
    const account = window.TJAccount.state;
    const o = receipt && receipt.number === id ? receipt : account.orders.find(x => x.number === id);
    if (!o) {
      view.innerHTML = account.ready
        ? `<div class="wrap narrow empty"><b>문의 내역을 볼 수 없습니다.</b><p>회원으로 접수한 문의는 로그인하면 볼 수 있습니다. 비회원 문의는 문의번호로 매장에 문의해 주세요.</p>${account.available && !account.user ? '<button type="button" class="btn ink" data-account="login">로그인</button>' : '<a class="btn line" href="#/search">이미지 찾기</a>'}</div>`
        : '<div class="wrap narrow empty" role="status">불러오는 중…</div>';
      return;
    }
    const member = o.member || (account.user && o !== receipt);
    view.innerHTML = `
      <div class="wrap narrow order">
        <div class="ok-mark" aria-hidden="true">✓</div>
        <h1 class="page-h">Inquiry received <span class="ko">문의가 접수되었습니다</span></h1>
        <p>문의번호 <b class="num">${esc(o.number)}</b> · ${new Date(o.created).toLocaleDateString('ko-KR')} · ${esc(o.status)}</p>
        <p>사용 권리와 최종 금액을 확인한 뒤 이메일로 직접 답변드립니다.${member ? '' : ' 비회원 문의는 이 화면을 닫으면 다시 볼 수 없으니 문의번호를 보관해 주세요.'}</p>
        ${o.items.map(l => `
          <article class="cert">
            <header><span>IMAGE INQUIRY · 이미지 문의</span><span class="num">${esc(o.number)}</span></header>
            <dl>
              <div><dt>Image 이미지</dt><dd><span class="num">${esc(l.no)}</span> — ${esc(shortTitle(l.title, 90))}</dd></div>
              <div><dt>Licence 사용 조건</dt><dd>${esc(l.frame)}</dd></div>
              <div><dt>Fee 요금 (예시)</dt><dd class="num">${l.price ? won(l.price) + ' + VAT' : FREE_LABEL}</dd></div>
              <div><dt>Credit line 출처</dt><dd><code>© TJKIM COLLECTION (${esc(l.no)})</code></dd></div>
            </dl>
          </article>`).join('')}
        <article class="cert"><dl>${o.extra.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}${o.note ? `<div><dt>요청 사항</dt><dd>${esc(o.note)}</dd></div>` : ''}</dl></article>
        <p>${member ? '<button type="button" class="btn ink" data-account="orders">내 문의 보기</button> ' : ''}<a class="btn line" href="#/search">Continue browsing 더 둘러보기</a> <button type="button" class="btn line" onclick="window.print()">Print</button></p>
      </div>`;
  }
  document.addEventListener('tj-account', () => {
    paintMember();
    const id = location.hash.match(/^#\/order\/(.+)$/);
    if (id && !$('.order', view)) renderOrder(decodeURIComponent(id[1]));
  });
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-account]'); if (b) window.TJAccount.open(b.dataset.account); });

  // ---------- lightbox boards ----------
  function boardMosaic(b) {
    const items = b.items.slice(0, 4).map(no => BY_NO.get(no)).filter(Boolean);
    const cells = items.map(e => `<span class="mcell" data-ph>${fallbackMini(e)}${imgHTML(e, 0, 300)}</span>`);
    while (cells.length < 4) cells.push('<span class="mcell empty"></span>');
    return `<span class="mosaic">${cells.join('')}</span>`;
  }
  function renderLightbox() {
    setNav('lightbox');
    view.innerHTML = `
      <div class="wrap lightbox">
        <div class="lb-head">
          <div><h1 class="page-h">Lightbox <span class="ko">라이트박스</span></h1><p class="mute">Boards keep candidates per project. Saved in this browser only. 프로젝트별 후보 보드 — 이 브라우저에만 저장됩니다.</p></div>
          <form class="new-board" id="newBoard"><input name="n" placeholder="New board name 새 보드 이름" aria-label="New board name" maxlength="60"><button class="btn ink" type="submit">Create board</button></form>
        </div>
        ${boards.length ? `<div class="boards">${boards.map(b => `<a class="bcard" href="#/board/${b.id}">${boardMosaic(b)}<span class="bmeta"><b>${esc(b.name)}</b><span class="num mute small">${b.items.length} ${b.items.length === 1 ? 'image' : 'images'} · ${esc(b.updated || b.created)}</span></span></a>`).join('')}</div>`
        : `<div class="empty"><b>No boards yet.</b><p>Create one above, or press the bookmark on any image. 이미지의 책갈피 단추로 담을 수 있습니다.</p><a class="btn line" href="#/search">Browse images</a></div>`}
      </div>`;
    $('#newBoard').addEventListener('submit', ev => {
      ev.preventDefault(); const n = ev.target.n.value.trim(); if (!n) { ev.target.n.focus(); return; }
      createBoard(n); renderLightbox(); toast('Board created · 보드를 만들었습니다');
    });
  }
  const today = () => new Date().toISOString().slice(0, 10);
  function createBoard(name) { const b = { id: uid('B'), name, items: [], created: today(), updated: today() }; boards.push(b); saveBoards(); return b; }
  function renderBoard(id, shared) {
    setNav('lightbox');
    let b = shared ? { id: 'shared', name: 'Shared board', items: id.split(',').map(decodeURIComponent).filter(no => BY_NO.has(no)) } : boards.find(x => x.id === id);
    if (!b) { view.innerHTML = `<div class="wrap narrow empty"><b>Board not found.</b><p><a href="#/lightbox">All boards</a></p></div>`; return; }
    const list = b.items.map(no => BY_NO.get(no)).filter(Boolean);
    const ok = list.filter(e => e.r.ok).length;
    view.innerHTML = `
      <div class="wrap board">
        <nav class="crumbs"><a href="#/lightbox">← All boards</a></nav>
        <div class="lb-head">
          <div><h1 class="page-h">${esc(b.name)}</h1><p class="mute num">${list.length} images · ${ok} cleared 사용 가능 · ${list.length - ok} rights check</p></div>
          <div class="lb-actions">
            ${shared ? `<button type="button" class="btn ink" id="saveShared">Save as my board</button>` : `
            <button type="button" class="btn line" id="shareB"${list.length ? '' : ' disabled'}>Copy share link 링크 공유</button>
            <button type="button" class="btn line" id="renameB">Rename</button>
            <button type="button" class="btn line danger" id="delB">Delete</button>`}
          </div>
        </div>
        ${shared ? '<p class="note">Read-only board from a shared link (link sharing is stage 2 in the plan). 공유 링크로 연 보드입니다.</p>' : ''}
        <div id="gBoard"></div>
        ${list.length ? '' : `<div class="empty"><b>This board is empty.</b><p>Use the bookmark button on any image to add it. 이미지의 책갈피 단추로 담으세요.</p><a class="btn line" href="#/search">Browse images</a></div>`}
      </div>`;
    if (list.length) makeGrid($('#gBoard'), list, { page: 200, remove: !shared });
    if (shared) {
      $('#saveShared').addEventListener('click', () => { const nb = createBoard('Shared board ' + today()); nb.items = list.map(e => e.no); saveBoards(); location.hash = '#/board/' + nb.id; });
      return;
    }
    $('#shareB').addEventListener('click', () => copyText(location.href.split('#')[0] + '#/shared/' + list.map(e => encodeURIComponent(e.no)).join(','), 'Share link copied · 공유 링크를 복사했습니다'));
    $('#renameB').addEventListener('click', () => openRename(b));
    $('#delB').addEventListener('click', () => openConfirm(`Delete “${b.name}”?`, 'The images stay in the collection; only this board is removed. 보드만 지워집니다.', () => { boards = boards.filter(x => x !== b); saveBoards(); location.hash = '#/lightbox'; }));
    $('#gBoard') && $('#gBoard').addEventListener('click', ev => {
      const x = ev.target.closest('[data-remove]'); if (!x) return;
      b.items = b.items.filter(n => n !== x.dataset.remove); b.updated = today(); saveBoards(); renderBoard(id); toast('Removed from board · 보드에서 뺐습니다');
    });
  }

  // ---------- modal ----------
  let lastFocus = null;
  function openModal(html, onMount) {
    lastFocus = document.activeElement;
    $('#modalBox').innerHTML = html;
    $('#modal').hidden = false;
    document.body.classList.add('modal-open');
    if (onMount) onMount($('#modalBox'));
    const f = $('#modalBox').querySelector('input:not([type=checkbox]), textarea, button'); if (f) f.focus();
  }
  function closeModal() { $('#modal').hidden = true; document.body.classList.remove('modal-open'); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function openSave(no) {
    const e = BY_NO.get(no); if (!e) return;
    const list = () => boards.length ? boards.map(b => `<label class="bopt"><input type="checkbox" data-board="${b.id}"${b.items.includes(no) ? ' checked' : ''}><span>${esc(b.name)}</span><i class="num mute">${b.items.length}</i></label>`).join('') : '<p class="mute small">No boards yet — name your first one below.</p>';
    openModal(`
      <div class="m-head"><h2 id="modalTitle">Save to lightbox <span class="ko">라이트박스에 담기</span></h2><button type="button" class="icon-btn" data-close-modal aria-label="Close">×</button></div>
      <p class="small mute"><span class="num">${esc(e.no)}</span> — ${esc(shortTitle(e.title, 80))}</p>
      <div class="bopts" id="bopts">${list()}</div>
      <form class="new-board" id="mNew"><input name="n" placeholder="New board 새 보드" aria-label="New board name" maxlength="60" value="${boards.length ? '' : 'My project'}"><button class="btn ink" type="submit">Create & add</button></form>
      <div class="m-foot"><a href="#/lightbox" class="link" data-close-modal>Open lightbox →</a><button type="button" class="btn line" data-close-modal>Done</button></div>`, box => {
      box.querySelector('#bopts').addEventListener('change', ev => {
        const b = boards.find(x => x.id === ev.target.dataset.board); if (!b) return;
        if (ev.target.checked) { if (!b.items.includes(no)) b.items.push(no); } else b.items = b.items.filter(n => n !== no);
        b.updated = today(); saveBoards();
      });
      box.querySelector('#mNew').addEventListener('submit', ev => {
        ev.preventDefault(); const n = ev.target.n.value.trim(); if (!n) return;
        const b = createBoard(n); b.items.push(no); saveBoards();
        box.querySelector('#bopts').innerHTML = list(); ev.target.n.value = '';
        toast(`Saved to “${n}”`);
      });
    });
  }
  function openRename(b) {
    openModal(`<div class="m-head"><h2 id="modalTitle">Rename board</h2><button type="button" class="icon-btn" data-close-modal aria-label="Close">×</button></div>
      <form id="mRen" class="stack"><input name="n" value="${esc(b.name)}" maxlength="60" aria-label="Board name"><div class="m-foot"><button type="button" class="btn line" data-close-modal>Cancel</button><button class="btn ink" type="submit">Save</button></div></form>`, box => {
      box.querySelector('#mRen').addEventListener('submit', ev => { ev.preventDefault(); const n = ev.target.n.value.trim(); if (!n) return; b.name = n; b.updated = today(); saveBoards(); closeModal(); renderBoard(b.id); });
    });
  }
  function openConfirm(title, text, yes) {
    openModal(`<div class="m-head"><h2 id="modalTitle">${esc(title)}</h2></div><p>${esc(text)}</p><div class="m-foot"><button type="button" class="btn line" data-close-modal>Cancel</button><button type="button" class="btn ink" id="mYes">Delete</button></div>`,
      box => box.querySelector('#mYes').addEventListener('click', () => { closeModal(); yes(); }));
  }
  function openQuote(e, bulk, membership = '') {
    const lb = e ? selLabels(SEL) : null, user = window.TJAccount.state.user;
    openModal(`
      <div class="m-head"><h2 id="modalTitle">${membership ? esc(membership) + ' 문의' : bulk ? 'Volume & contract inquiry <span class="ko">대량 계약 문의</span>' : 'Request a quote <span class="ko">견적 요청</span>'}</h2><button type="button" class="icon-btn" data-close-modal aria-label="Close">×</button></div>
      ${e ? `<div class="q-item"><span class="num">${esc(e.no)}</span> — ${esc(shortTitle(e.title, 80))}<br><span class="small mute">${esc(lb.lic)} · ${esc(lb.media)} · ${esc(lb.qty)} · ${esc(lb.period)}</span>
        ${e.r.ok ? '' : `<br><span class="badge check">Rights check · 권리 확인 필요</span> <span class="small mute">We confirm the rights holder before quoting.</span>`}</div>` : ''}
      <form id="mQuote" class="stack" novalidate>
        <label>Name 이름 *<input name="name" required autocomplete="name" maxlength="60" value="${esc(user && user.name)}"></label>
        <label>Email 이메일 *<input name="email" type="email" required autocomplete="email" maxlength="254" value="${esc(user && user.email)}"${user ? ' readonly' : ''}></label>
        <label>Phone 전화번호<input name="phone" type="tel" autocomplete="tel" maxlength="30" value="${esc(user && user.phone)}"></label>
        <label>Organisation 회사·기관<input name="org" autocomplete="organization" maxlength="120"></label>
        <label>Requests 요청 사항<textarea name="msg" rows="7" maxlength="3000" placeholder="필요한 내용을 자유롭게 적어 주세요.&#10;${membership ? '예) 필요한 자료의 주제와 시대, 한 달에 쓸 이미지 수, 시작하고 싶은 날짜' : bulk ? '예) 이미지 수, 쓸 지역과 기간, 책이나 프로그램 이름, 일정' : '예) 부수, 실을 크기와 위치, 필요한 파일 크기, 받아야 하는 날짜'}"></textarea></label>
        <label class="radio agree"><input type="checkbox" name="privacy" required> 문의 확인과 답변을 위해 위에 적은 정보를 매장에서 저장하고 담당자에게 이메일로 전달하는 데 동의합니다. *</label>
        <p class="form-err" id="qErr" role="alert"></p>
        <div class="m-foot"><span class="small mute">이메일로 답변드립니다. We reply by email.</span><button class="btn ink" type="submit">Send 문의 보내기</button></div>
      </form>`, box => {
      const request = newRequest();
      box.querySelector('#mQuote').addEventListener('submit', async ev => {
        ev.preventDefault(); const f = ev.target, error = box.querySelector('#qErr'), send = f.querySelector('[type=submit]');
        if (send.disabled) return;
        if (!f.name.value.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value.trim())) { error.textContent = '이름과 이메일을 확인해 주세요. Name and a valid email are required.'; return; }
        if (!f.privacy.checked) { error.textContent = '정보 저장과 전달에 동의해 주세요. Please tick the consent box.'; return; }
        error.textContent = ''; send.disabled = true;
        try {
          const { number } = await window.TJAccount.api('orders', {
            shop: '008', request, agree: true, topic: membership ? membership + ' 문의' : bulk ? '대량 계약 문의' : '이미지 견적 문의',
            name: f.name.value, email: f.email.value, phone: f.phone.value, org: f.org.value, note: f.msg.value,
            items: e ? [{ no: e.no, option: [lb.lic, lb.media, lb.qty, lb.period].join(' · ') }] : []
          });
          window.TJAccount.refresh();
          if (!f.isConnected) return;
          box.innerHTML = `<div class="m-head"><h2 id="modalTitle">Inquiry received <span class="ko">문의가 접수되었습니다</span></h2><button type="button" class="icon-btn" data-close-modal aria-label="Close">×</button></div>
            <p>문의번호 <b class="num">${esc(number)}</b></p><p>내용을 확인한 뒤 남겨 주신 이메일로 직접 답변드립니다.</p>
            <div class="m-foot"><button type="button" class="btn ink" data-close-modal>Close 닫기</button></div>`;
        } catch (err) { error.textContent = err.message; send.disabled = false; }
      });
    });
  }

  // ---------- guide ----------
  function renderGuide() {
    setNav('guide');
    const exE = { tier: 'C' }; // ledger tier C → rarity B
    const ex = Object.assign(newSel(), { qty: 1 });
    const exP = priceOf(ex, exE);
    const exC = priceOf(Object.assign(newSel('commercial'), { terr: 2 }), exE);
    const exS = priceOf(Object.assign(newSel(), { place: 0 }), { tier: 'D' }); // ledger tier D → rarity A
    const li = (arr, f) => arr.map(o => `<li><span>${esc(o[0])}</span><b class="num">${f ? f(o) : '× ' + o[1]}</b></li>`).join('');
    view.innerHTML = `
      <div class="wrap guide">
        <h1 class="page-h">Licensing guide <span class="ko">안내</span></h1>
        <nav class="toc"><a href="#/guide" data-jump="g-lic">Licences 라이선스</a><a href="#/guide" data-jump="g-policy">Pricing policy 요금 정책</a><a href="#/membership">Membership 구독</a><a href="#/guide" data-jump="g-fee">Fee calculation 요금 계산</a><a href="#/guide" data-jump="g-rights">Rights status 저작권 상태</a><a href="#/guide" data-jump="g-credit">Credit line 출처 표기</a><a href="#/guide" data-jump="g-faq">FAQ 자주 묻는 질문</a><a href="#/guide" data-jump="g-bulk">Volume contracts 대량 계약</a></nav>
        <section id="g-lic"><h2>Licences <span class="ko">라이선스 종류</span></h2>
          <div class="tbl"><table>
            <thead><tr><th>Licence 종류</th><th>Use 쓰는 범위</th><th>File 해상도</th><th>Fee example 요금 예시 (VAT 별도)</th></tr></thead>
            <tbody>
              <tr><td><b>Academic & education</b><br><span class="ko">학술 · 교육</span></td><td>Research, theses, journals, conferences, scholarly books<br>연구·논문·학회 발표·학술서</td><td class="num">2,000 px</td><td><b>${FREE_LABEL}</b> with credit · 출처 표기 시</td></tr>
              <tr><td>Teaching & exhibitions<br>수업·전시</td><td>Teaching material 일반 수업 자료<br>Non-profit exhibition 비영리 전시</td><td class="num">2,000 px</td><td class="num">${won(TEACHING)}<br>${won(EXHIBITION)}</td></tr>
              <tr><td><b>Editorial</b><br><span class="ko">편집</span></td><td>Book interiors, articles, broadcasts, web</td><td class="num">3,000 px</td><td class="num">Book interior, Korea ${won(BASE)} · Worldwide ${won(BASE * 2)}</td></tr>
              <tr><td><b>Commercial</b><br><span class="ko">상업</span></td><td>Book covers, advertising, merchandise, packaging</td><td>Original 원본</td><td class="num">Cover = interior × 2.5 (${won(BASE * 2.5)}) · ads & merchandise × 3–3.5</td></tr>
              <tr><td><b>Extended & exclusive</b><br><span class="ko">확장 · 독점</span></td><td>Exclusivity for a term, unlimited print runs</td><td>Original 원본</td><td>By quote 견적 · typically from ₩3,000,000</td></tr>
            </tbody></table></div>
          <p class="small mute">Every licence: one edition / one project, non-exclusive unless stated, minimum ${won(MIN_FEE)} per image (academic, teaching and non-profit exhibition uses excepted). 모든 라이선스는 1판 · 비독점 기준, 1건 최저 ${won(MIN_FEE)} (학술·교육·비영리 전시 제외).</p>
        </section>
        <section id="g-policy"><h2>Pricing policy <span class="ko">요금 정책</span></h2>
          <div class="policy">
            <div><h3>1 · What the fee pays for <span class="ko">무엇에 대한 요금인가</span></h3>
              <p>Most originals here are in the public domain — the fee is not for their copyright. It pays for our own high-resolution capture, access to items that Korean public collections do not hold, a ready contract and licence certificate, and checking of date and maker. 원본 저작권이 아니라 고해상 촬영 파일 · 국내에 없는 자료 · 계약서와 증서 · 연대 확인에 대한 요금입니다.</p></div>
            <div><h3>2 · You pay for the use <span class="ko">쓰는 만큼</span></h3>
              <p>Small, local uses cost little; covers, worldwide editions and advertising cost more. The fee follows the media, placement, print run, territory and term you choose. 작게 · 국내에서 쓰면 싸고, 표지 · 세계판 · 광고는 비쌉니다.</p></div>
            <div><h3>3 · Rarity <span class="ko">희소성 등급</span></h3>
              <p>Each image has a rarity grade. <b>A</b> (× 2) for items not held by Korean public collections, <b>B</b> (× 1) standard, <b>C</b> (× 0.5) where similar copies are freely available elsewhere. 다른 곳에서 구하기 어려운 이미지일수록 비쌉니다.</p></div>
            <div><h3>4 · Free academic use <span class="ko">학술용 무료 이용</span></h3>
              <p><strong>${ACADEMIC_POLICY}</strong> 이미지 옆이나 도판 목록에 <code>© TJKIM COLLECTION (소장품 번호)</code>를 적어 주세요.</p>
              <p>Academic use is free with credit, regardless of print run. Copy the credit line from the image page.</p>
              <p>‘권리 확인 필요’로 표시된 이미지는 사용 전에 문의해 주세요. Images marked “Rights check” require clearance first.</p></div>
            <div><h3>5 · Reuse and reprints <span class="ko">재사용 · 재판</span></h3>
              <p>Using the same image again in the same publication costs 50%. Reprints and new editions are licensed again. 같은 출판물 안 재사용 50%, 재판 · 새 판은 새로 계산.</p></div>
            <div><h3>6 · Volume <span class="ko">묶음 할인</span></h3>
              <p>${VOLUME.slice().reverse().map(v => `${v[0]}+ paid images ${Math.round(v[1] * 100)}% off`).join(' · ')} in one order. 50+ images a year: an annual contract with a fixed fee. 유료 이미지 10장 이상 15%, 30장 이상 25%, 연 50장 이상은 연간 계약.</p></div>
          </div>
          <p class="small mute">Rates are set at the level of research-library reproduction fees (2026 survey) and are estimates. 요금은 해외 연구 도서관 수준에 맞춘 예시이며 확정이 아닙니다. The rarity grade is estimated from the ledger's object price tier; the live site sets it by hand.</p>
          ${membershipSummary()}
        </section>
        <section id="g-fee"><h2>How the fee is worked out <span class="ko">요금 계산</span></h2>
          <p>Fee = base ${won(BASE)} × media × placement × print run / broadcasts / audience × territory × term × rarity, rounded to ₩10,000, minimum ${won(MIN_FEE)}, then repeat-use and volume discounts. VAT excluded. <b>예시 — 확정 요금 아님.</b></p>
          <div class="fee-grid">
            <div><h3>Media 매체</h3><ul>${li(LIC.editorial.media.concat(LIC.commercial.media), m => '× ' + m[2])}</ul>
              <h3>Placement 지면 (print)</h3><ul>${li(PLACE)}</ul></div>
            <div><h3>Print run 부수</h3><ul>${li(QTY.print.opts)}</ul>
              <h3>Broadcasts 방송</h3><ul>${li(QTY.broadcast.opts)}</ul>
              <h3>Territory 지역</h3><ul>${li(TERR)}</ul></div>
            <div><h3>Term 기간</h3><ul>${li(PERIOD)}</ul>
              <h3>Rarity 희소성</h3><ul>${li(Object.keys(RARITY).map(k => [`${k} · ${RARITY[k].en} ${RARITY[k].ko}`, RARITY[k].x]))}</ul>
              <h3>Discounts 할인</h3><ul>${li([['Repeat use, same publication 재사용', '× 0.5'], ...VOLUME.slice().reverse().map(v => [`${v[0]}+ images in one order ${v[0]}장 이상`, '− ' + Math.round(v[1] * 100) + '%'])], o => o[1])}</ul></div>
          </div>
          <div class="examples">
            <h3>Examples 계산 예</h3>
            <ul>
              <li><span>Book interior, full page, 10,000 copies, Korea, rarity B 책 본문 · 1만 부 · 국내</span><b class="num">${won(exP.total)}</b></li>
              <li><span>Book cover, 3,000 copies, worldwide, rarity B 책 표지 · 세계</span><b class="num">${won(exC.total)}</b></li>
              <li><span>Book interior, ¼ page, 3,000 copies, Korea, rarity A 본문 ¼쪽 · 희소</span><b class="num">${won(exS.total)}</b></li>
              <li><span>Journal article, academic 학술지 논문</span><b class="num">${FREE_LABEL} · 출처 표기 시</b></li>
            </ul>
          </div>
        </section>
        <section id="g-rights"><h2>Rights status <span class="ko">저작권 상태</span></h2>
          <div class="two">
            <div class="rights ok"><span class="badge ok">Cleared · 사용 가능</span><p>The original was made before about 1950 and its author died more than 70 years ago (Korean and EU rule). Old maps, opening-era woodblock prints, 19th-century illustrated papers. Only photographs taken by the collection itself are sold — dealer or auction photos are excluded.</p></div>
            <div class="rights check"><span class="badge check">Rights check · 권리 확인 필요</span><p>Author prints whose artist died less than 70 years ago (e.g. Paul Jacoulet, d. 1960), 1988 Olympic art posters, living artists, and anything made in 1950 or later. These cannot be bought online; request a quote and we confirm the rights holder first.</p></div>
          </div>
          <p class="small mute">The status is estimated automatically from the year and maker in the ledger. The live site uses the ledger's own rights column (만료 / 확인 필요 / 남음, plan §7).</p>
        </section>
        <section id="g-credit"><h2>Credit line <span class="ko">출처 표기법</span></h2>
          <p>Every use carries the credit line next to the image or in the picture credits:</p>
          <div class="cite big"><code>© TJKIM COLLECTION (AMKC240307017)</code><button type="button" class="btn line sm" data-copy="© TJKIM COLLECTION (AMKC240307017)">Copy 복사</button></div>
          <p class="small mute">Broadcast: on screen or in the end credits. Merchandise: on the packaging or tag. 방송은 화면 또는 엔딩 크레디트, 굿즈는 포장·택에 표기.</p>
        </section>
        <section id="g-faq"><h2>FAQ <span class="ko">자주 묻는 질문</span></h2>
          <details><summary>Can I crop or colour-correct the image? 잘라 써도 되나요?</summary><p>Yes — crops, detail enlargements and colour correction are allowed for every licence. Do not add elements that misrepresent the original object.</p></details>
          <details><summary>What file do I receive? 어떤 파일을 받나요?</summary><p>A JPEG without watermark at the licence size (2,000 px, 3,000 px or the original capture), plus a licence certificate. We send the files by email after confirming your inquiry. 문의 내용을 확정한 뒤 이메일로 보내 드립니다.</p></details>
          <details><summary>Is the licence exclusive? 독점인가요?</summary><p>No, unless you choose Extended & exclusive. Exclusivity is per category and term, priced by quote.</p></details>
          <details><summary>Why can't I buy a Jacoulet print? 자쿨레 판화는 왜 살 수 없나요?</summary><p>The collection owns the print, not its copyright. Paul Jacoulet died in 1960, so his work is protected until the end of 2030. We can help you contact the rights holder.</p></details>
          <details><summary>Can you photograph an item for me? 새로 찍어 줄 수 있나요?</summary><p>Yes, for items without a usable photo — new photography is quoted separately.</p></details>
        </section>
        <section id="g-bulk" class="bulk"><div><h2>Volume & textbook contracts <span class="ko">대량 계약 문의</span></h2><p>Textbook series, documentary productions and museums can license a set of images on one contract with a fixed annual fee.</p></div>
          <button type="button" class="btn ink" id="bulkBtn">Contact the licensing desk</button></section>
      </div>`;
    $('#bulkBtn').addEventListener('click', () => openQuote(null, true));
  }

  // ---------- router ----------
  function route() {
    closeCart(); closeModal();
    document.body.classList.remove('filters-open');
    clearGrids();
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    const parts = path.split('/').filter(Boolean);
    const p0 = parts[0] || '';
    $('#topQ').value = p0 === 'search' ? (new URLSearchParams(qs || '').get('q') || '') : '';
    if (p0 === 'search') renderSearch(qs);
    else if (p0 === 'item') renderItem(decodeURIComponent(parts.slice(1).join('/')));
    else if (p0 === 'lightbox') renderLightbox();
    else if (p0 === 'board') renderBoard(parts[1]);
    else if (p0 === 'shared') renderBoard(parts.slice(1).join('/'), true);
    else if (p0 === 'membership') renderMembership();
    else if (p0 === 'guide') renderGuide();
    else if (p0 === 'checkout') renderCheckout();
    else if (p0 === 'order') renderOrder(decodeURIComponent(parts[1] || ''));
    else renderHome();
    if (p0 !== 'item') window.scrollTo(0, 0);
    updateBadges();
  }
  window.addEventListener('hashchange', route);

  // ---------- global events ----------
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function copyText(txt, msg) {
    const done = () => toast(msg || 'Copied · 복사했습니다');
    const legacy = () => { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { /* ignore */ } ta.remove(); done(); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, legacy); else legacy();
  }
  document.addEventListener('click', ev => {
    const t = ev.target;
    let el;
    if ((el = t.closest('[data-jump]'))) {
      ev.preventDefault();
      const id = el.dataset.jump, go = () => { const x = document.getElementById(id); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      if (document.getElementById(id)) go(); else { location.hash = el.getAttribute('href'); setTimeout(go, 120); } // jump from another page
      return;
    }
    if ((el = t.closest('[data-save]'))) { ev.preventDefault(); openSave(el.dataset.save); return; }
    if ((el = t.closest('[data-copy]'))) { copyText(el.dataset.copy); return; }
    if (t.closest('[data-close-modal]')) { const a = t.closest('a'); closeModal(); if (!a) ev.preventDefault(); return; }
    if (t.closest('[data-close-cart]')) { closeCart(); return; }
    if (t.closest('[data-close-filters]')) { document.body.classList.remove('filters-open'); return; }
    if ((el = t.closest('[data-rm-line]'))) { cart.splice(+el.dataset.rmLine, 1); saveCart(); renderCart(); return; }
    if (t.closest('[data-reset]')) { S.q = ''; S.cat.clear(); S.era.clear(); S.rights.clear(); S.kor = false; S.photo = ''; const q = $('#resQ'); if (q) q.value = ''; refreshSearch(true); return; }
    if ((el = t.closest('[data-chip]'))) {
      const k = el.dataset.chip, v = el.dataset.v;
      if (k === 'q') { S.q = ''; $('#resQ').value = ''; } else if (k === 'photo') S.photo = ''; else if (k === 'kor') S.kor = false; else S[k].delete(v);
      refreshSearch(true); return;
    }
  });
  $('#cartBtn').addEventListener('click', openCart);
  $('#scrim').addEventListener('click', closeCart);
  $('#modal').addEventListener('click', ev => { if (ev.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if ($('#cart').classList.contains('open')) closeCart(); else document.body.classList.remove('filters-open'); }
    if (ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { const i = $('#resQ') || $('#heroQ') || $('#topQ'); if (i) { ev.preventDefault(); i.focus(); } }
  });
  $('#topSearch').addEventListener('submit', ev => {
    ev.preventDefault();
    const q = $('#topQ').value;
    if (document.body.dataset.page === 'search') { S.q = q.trim(); const r = $('#resQ'); if (r) r.value = S.q; refreshSearch(true); }
    else goSearch(q);
  });
  window.addEventListener('storage', ev => { if (ev.key === 'tj008.boards') boards = store.get('boards', []); if (ev.key === 'tj008.cart') cart = loadCart(); updateBadges(); });

  route();
})();
