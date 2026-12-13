/* 020 Korea Abroad — sample page logic (no build, file:// safe).
   Data: window.TJ_PHOTO_ITEMS (read only). Nothing is sent anywhere; inquiries go to localStorage. */
(function () {
  'use strict';

  /* ---------- 1. Korea-related filter ---------- */
  var KEYWORDS = [
    { key: 'Korea', re: /\bkorea/i },
    { key: 'Corea', re: /\bcorea/i },
    { key: 'Corée / Coree', re: /\bcor[eé]e/i },
    { key: 'Chosen / Choson', re: /\bchos[eoö]n/i },
    { key: 'Seoul', re: /\bseoul/i },
    { key: 'Keijo', re: /\bkeij[oō]/i }
  ];
  var KOREA_RE = /\b(korea|corea|cor[eé]e|chos[eoö]n|seoul|keij[oō])/i;
  var EAST_ASIA_RE = /\b(asi[ae]n?|asie|east asia|japan|japon|giapone|giappone|iapon|iaponia|china|chine|sinarum|tartar(ie|ia|y)?|tartarie|pacific|pacificum|ost-?indien|ostindischer|indio-chine|mappemonde|planisphere|world|orbis|chart|ocean)\b/i;
  var CJK_RE = /[ᄀ-ᇿ　-〿぀-ヿ㄰-㆏㐀-䶿一-鿿가-힯豈-﫿＀-｠]/;
  var CJK_G = new RegExp(CJK_RE.source, 'g');
  // internal bookkeeping notes that slipped into the desc column — never shown publicly
  var INTERNAL_RE = /(TJ'?s notice|just ship to|프로모션|박물관\s?\d|서울역박|반환결정|^No Name$|^[A-Za-z]+-[A-Za-z]+-\d{4}-\d+)/i;

  var raw = window.TJ_PHOTO_ITEMS || [];
  var seen = Object.create(null);
  var ALL_DISTINCT = 0;
  var ITEMS = [];
  raw.forEach(function (it) {
    if (seen[it.no]) return;
    seen[it.no] = 1;
    ALL_DISTINCT++;
    var hay = it.title + ' ' + (it.desc || '');
    if (!KOREA_RE.test(hay)) return;
    ITEMS.push(prepare(it, hay));
  });
  var BY_NO = Object.create(null);
  ITEMS.forEach(function (i) { BY_NO[i.no] = i; });

  var KW_COUNTS = KEYWORDS.map(function (k) {
    return { key: k.key, n: ITEMS.filter(function (i) { return k.re.test(i.hay); }).length };
  });

  function mainTitle(t) { return t.replace(/\([^()]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' '); }

  function themeOf(it) {
    if (it.cat === 'MAP') return EAST_ASIA_RE.test(mainTitle(it.title)) ? 'charts' : 'maps';
    if (it.cat === 'BOOK') return (/^[\s"'\[(]*[A-Za-z]/.test(it.title) && (!it.yearNum || it.yearNum < 1950)) ? 'travel' : 'other';
    if (it.cat === 'PRINT') return 'prints';
    return 'other';
  }

  function cleanTitle(t) {
    var s = t.replace(CJK_G, ' ');
    s = s.replace(/\(\s*[,.;:\-·]*\s*/g, '(').replace(/\s*[,.;:\-·]*\s*\)/g, ')');
    s = s.replace(/\(\s*\)/g, ' ').replace(/\[\s*\]/g, ' ');
    s = s.replace(/^\s*[:\-–,.;·]+\s*/, '').replace(/\s*[:\-–,;·]+\s*$/, '');
    s = s.replace(/\s{2,}/g, ' ').replace(/\s+,/g, ',').trim();
    var repro = /^reproduction\s*[-–:]\s*/i.test(s);
    s = s.replace(/^reproduction\s*[-–:]\s*/i, '');
    var m = s.match(/^\(([^()]*)\)(.*)$/);
    if (m) s = (m[1] + m[2]).replace(/^\s*[,]\s*/, '').trim();
    s = s.replace(/^\s*[:\-–,.;·]+\s*/, '').replace(/\s*[,;:\-–]+\s*$/, '').trim();
    var latin = (s.match(/[A-Za-z]/g) || []).length;
    return { text: latin >= 4 ? s : t, repro: repro || /reproduction|영인본/i.test(t), changed: latin >= 4 && s !== t };
  }

  function prepare(it, hay) {
    var c = cleanTitle(it.title);
    var desc = (it.desc || '').trim();
    if (INTERNAL_RE.test(desc) || (desc.length < 40 && /\d{2,}-\d/.test(desc))) desc = '';
    var cond = (it.cond || '').trim();
    return {
      no: it.no, cat: it.cat, title: c.text, orig: it.title, showOrig: c.changed, repro: c.repro,
      maker: (it.maker || '').trim(), year: it.year || '', yearNum: it.yearNum || null,
      size: it.size || '', cond: cond, desc: desc, descKo: CJK_RE.test(desc),
      tier: it.tier || null, img: it.img || [], nimg: it.nimg || 0,
      theme: themeOf(it), hay: hay
    };
  }

  var THEMES = [
    { id: 'maps', name: 'Maps of Korea', ko: '한국 지도', blurb: 'The peninsula on its own sheet — from European engravings to 20th-century folding maps.' },
    { id: 'travel', name: "Western travellers' books", ko: '서양인의 한국 책', blurb: 'Accounts of Korea written and printed abroad, before 1950.' },
    { id: 'prints', name: 'Prints of Korea', ko: '한국 판화·인쇄물', blurb: 'Woodblock prints, illustrated papers, posters and ephemera (catalogue category “Prints”).' },
    { id: 'charts', name: 'East Asia charts', ko: '동아시아 해도', blurb: 'Asia, Japan, China and world maps on which Korea appears, by name or by outline.' }
  ];
  var THEME_BY = {}; THEMES.forEach(function (t) { THEME_BY[t.id] = t; });
  var THEME_COUNT = { all: ITEMS.length, other: 0 };
  ITEMS.forEach(function (i) { THEME_COUNT[i.theme] = (THEME_COUNT[i.theme] || 0) + 1; });

  /* ---------- 2. State: currency, language, inquiry list ---------- */
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var state = {
    cur: LS.get('tj020.cur', 'USD'),
    lang: LS.get('tj020.lang', 'en'),
    list: LS.get('tj020.list', []).filter(function (n) { return BY_NO[n]; })
  };

  // Example conversion only (fixed, set by hand) — not a live rate.
  var RATES = { USD: 1, EUR: 0.92, KRW: 1400 };
  var TIERS = {
    A: { lo: 0, hi: 100 }, B: { lo: 100, hi: 500 }, C: { lo: 500, hi: 2000 }, D: { lo: 2000, hi: null }
  };
  function nice(usd) {
    var v = usd * RATES[state.cur];
    if (state.cur === 'KRW') v = Math.round(v / 10000) * 10000;
    else if (state.cur === 'EUR') v = v >= 1000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10;
    var s = v.toLocaleString('en-US');
    return state.cur === 'USD' ? 'US$' + s : state.cur === 'EUR' ? '€' + s : '₩' + s;
  }
  function range(tier) {
    var t = TIERS[tier];
    if (!t) return T('onRequest');
    if (!t.lo) return state.lang === 'ko' ? nice(t.hi) + ' 미만' : 'Under ' + nice(t.hi);
    if (!t.hi) return nice(t.lo) + ' ' + T('andUp');
    return nice(t.lo) + ' – ' + nice(t.hi).replace(/^(US\$|€|₩)/, '');
  }
  function inquiryOnly(tier) { return tier === 'C' || tier === 'D' || !tier; }

  /* ---------- 3. Tiny i18n (a few UI labels only) ---------- */
  var I18N = {
    en: {
      navHome: 'Home', navBrowse: 'Browse', navShipping: 'Shipping & export', navInquire: 'Inquiry list',
      indicative: 'indicative', andUp: 'and up', onRequest: 'On request',
      inquire: 'Inquire about this piece', add: 'Add to inquiry list', added: 'In your inquiry list', remove: 'Remove',
      inquiryOnly: 'Inquiry only', showMore: 'Show more', browseAll: 'Browse the collection', howShip: 'How shipping works',
      tbc: 'To be confirmed', send: 'Save inquiry (mock-up — nothing is sent)', results: 'pieces',
      footNote: 'All prices are indicative ranges based on internal price tiers, not offers. Currency conversion uses fixed example rates. Export from Korea, payments, customs and VAT are <b>to be confirmed</b> before any sale.'
    },
    ko: {
      navHome: '홈', navBrowse: '둘러보기', navShipping: '배송·반출 안내', navInquire: '문의 목록',
      indicative: '참고용', andUp: '이상', onRequest: '문의',
      inquire: '이 물건 문의하기', add: '문의 목록에 담기', added: '문의 목록에 있음', remove: '빼기',
      inquiryOnly: '문의 전용', showMore: '더 보기', browseAll: '소장품 둘러보기', howShip: '배송 안내 보기',
      tbc: '확인 필요', send: '문의 저장 (시안 — 전송되지 않음)', results: '점',
      footNote: '모든 가격은 내부 가격 등급에 따른 참고용 범위이며 판매 제안이 아닙니다. 환율은 예시 고정값입니다. 국외 반출·결제·관세·부가세는 판매 전 <b>확인 필요</b>합니다.'
    }
  };
  function T(k) { var d = I18N[state.lang] || I18N.en; return d[k] != null ? d[k] : I18N.en[k]; }
  function applyStatic() {
    document.documentElement.lang = state.lang === 'ko' ? 'ko' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.innerHTML = T(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-cur]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.cur === state.cur)); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)); });
    document.getElementById('listCount').textContent = state.list.length;
  }

  /* ---------- 4. Helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var CAT_LABEL = { MAP: 'Map', BOOK: 'Book', PRINT: 'Print', OBJECT: 'Object' };
  function yearLabel(i) { return i.yearNum ? String(i.yearNum) : 'Undated'; }
  function priceRange(tier) { return range(tier); }
  function priceHTML(i, big) {
    return '<span class="price' + (big ? ' big' : '') + '"><span class="price-v">' + esc(priceRange(i.tier)) + '</span>' +
      '<span class="price-l">' + T('indicative') + (inquiryOnly(i.tier) ? ' · ' + T('inquiryOnly') : '') + '</span></span>';
  }
  function photo(i, w, cls, eager, idx) {
    var id = i.img[idx || 0];
    var fallback = '<span class="nophoto" aria-hidden="true"><b>' + esc(CAT_LABEL[i.cat] || 'Item') + '</b><span>' + esc(yearLabel(i)) + '</span><em>Photo unavailable</em></span>';
    if (!id) return '<span class="ph is-empty">' + fallback + '</span>';
    return '<span class="ph">' + TJPhoto.tag(id, { w: w, alt: idx ? '' : i.title, cls: cls || '', eager: eager }) + '</span>';
  }
  // When a photo fails: replace with a quiet text card (no title, so the title never appears twice)
  TJPhoto.onMissing = function (img) {
    var ph = img.closest('.ph');
    var card = img.closest('[data-no]');
    var it = card && BY_NO[card.getAttribute('data-no')];
    if (!ph) { img.style.display = 'none'; return; }
    ph.classList.add('is-empty');
    ph.innerHTML = '<span class="nophoto" aria-hidden="true"><b>' + esc(it ? CAT_LABEL[it.cat] : 'Item') + '</b><span>' + esc(it ? yearLabel(it) : '') + '</span><em>Photo unavailable</em></span>';
  };

  function card(i) {
    return '<article class="card" data-no="' + esc(i.no) + '">' +
      '<a class="card-link" href="#/item/' + encodeURIComponent(i.no) + '">' +
      '<span class="card-img">' + photo(i, 480) + (i.repro ? '<span class="badge">Reproduction</span>' : '') + '</span>' +
      '<span class="card-body">' +
      '<span class="card-meta mono">' + esc(yearLabel(i)) + ' · ' + esc(CAT_LABEL[i.cat]) + '</span>' +
      '<span class="card-title">' + esc(i.title) + '</span>' +
      (i.maker ? '<span class="card-maker">' + esc(i.maker) + '</span>' : '') +
      priceHTML(i) +
      '</span></a></article>';
  }

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }
  function saveList() { LS.set('tj020.list', state.list); document.getElementById('listCount').textContent = state.list.length; }
  function inList(no) { return state.list.indexOf(no) >= 0; }
  function toggleList(no, force) {
    var has = inList(no);
    if (has && force !== true) state.list.splice(state.list.indexOf(no), 1);
    else if (!has) state.list.push(no);
    saveList();
    return inList(no);
  }

  /* ---------- 5. Views ---------- */
  var view = document.getElementById('view');
  var FEATURE_NO = 'AMAC241101147'; // ROYAUME DE COREE (D'Anville)
  // hand-picked theme covers (fall back to the oldest original if missing)
  var THEME_COVER = { maps: 'AMKC231124147', travel: 'ABAC240913150', prints: 'APAC161105096', charts: 'AM20130530132' };

  function pick(theme, n, pred) {
    return ITEMS.filter(function (i) { return (!theme || i.theme === theme) && i.img.length && (!pred || pred(i)); })
      .sort(function (a, b) { return (a.yearNum || 9999) - (b.yearNum || 9999); }).slice(0, n);
  }

  function homeView() {
    var f = BY_NO[FEATURE_NO] || pick('maps', 1)[0];
    var pre1950 = ITEMS.filter(function (i) { return i.yearNum && i.yearNum < 1950; }).length;
    var themeCards = THEMES.map(function (t) {
      var s = BY_NO[THEME_COVER[t.id]] || pick(t.id, 1, function (i) { return !i.repro && i.yearNum && i.yearNum < 1950; })[0] || pick(t.id, 1)[0];
      return '<a class="theme" href="#/browse/' + t.id + '" data-no="' + esc(s ? s.no : '') + '">' +
        '<span class="theme-img">' + (s ? photo(s, 600) : '') + '</span>' +
        '<span class="theme-body"><span class="theme-n mono">' + THEME_COUNT[t.id] + ' pieces</span>' +
        '<span class="theme-name">' + esc(t.name) + (state.lang === 'ko' ? ' <small lang="ko">' + esc(t.ko) + '</small>' : '') + '</span>' +
        '<span class="theme-blurb">' + esc(t.blurb) + '</span></span></a>';
    }).join('');

    var picks = [];
    ['maps', 'travel', 'charts', 'prints'].forEach(function (th) {
      pick(th, 2, function (i) { return !i.repro && i.yearNum && i.yearNum < 1910 && i.no !== FEATURE_NO; }).forEach(function (i) { picks.push(i); });
    });
    picks.sort(function (a, b) { return a.yearNum - b.yearNum; });

    var kw = KW_COUNTS.map(function (k) { return '<li><span class="mono">' + esc(k.key) + '</span><b>' + k.n + '</b></li>'; }).join('');

    view.innerHTML =
      '<section class="hero">' +
        '<div class="hero-text">' +
          '<p class="kicker mono">Ships worldwide · by inquiry</p>' +
          '<h1>Korea, as the world first drew it</h1>' +
          '<p class="lead">Maps, travellers\' books and prints in which Europe, America and Japan recorded Korea — chosen from the TJ Kim collection, described in English, and sent abroad with care.</p>' +
          '<div class="hero-cta"><a class="btn btn-blue" href="#/browse">' + T('browseAll') + '</a><a class="btn btn-line" href="#/shipping">' + T('howShip') + '</a></div>' +
          '<dl class="hero-stats">' +
            '<div><dt>Korea-related pieces found</dt><dd class="mono">' + ITEMS.length + '</dd></div>' +
            '<div><dt>Made before 1950</dt><dd class="mono">' + pre1950 + '</dd></div>' +
            '<div><dt>Photographed items searched</dt><dd class="mono">' + ALL_DISTINCT.toLocaleString('en-US') + '</dd></div>' +
          '</dl>' +
        '</div>' +
        (f ? '<a class="stamp" href="#/item/' + encodeURIComponent(f.no) + '" data-no="' + esc(f.no) + '" aria-label="Featured: ' + esc(f.title) + '">' +
          '<span class="stamp-frame">' + photo(f, 900, '', true) + '</span>' +
          '<span class="stamp-cap"><span class="mono">' + esc(f.no) + ' · ' + esc(yearLabel(f)) + '</span><b>' + esc(f.title) + '</b><span>' + esc(f.maker) + '</span></span>' +
          '<span class="postmark" aria-hidden="true">KOREA<br>ABROAD</span>' +
        '</a>' : '') +
      '</section>' +

      '<section class="band">' +
        '<div class="sec-head"><h2>Browse by theme</h2><p>Four ways into the ' + ITEMS.length + ' Korea-related pieces. The remaining ' + THEME_COUNT.other + ' (later or non-Western books, and objects) sit under <a href="#/browse/all">All</a>.</p></div>' +
        '<div class="themes">' + themeCards + '</div>' +
      '</section>' +

      '<section class="band">' +
        '<div class="sec-head"><h2>From the drawer, oldest first</h2><p>A few originals made before 1910. Titles are shown as catalogued.</p></div>' +
        '<div class="row-scroll" tabindex="0" aria-label="Selected pieces, scrollable">' + picks.map(card).join('') + '</div>' +
      '</section>' +

      '<section class="band who">' +
        '<div class="sec-head"><h2>Who this shop is for</h2></div>' +
        '<div class="who-grid">' +
          '<div><h3>Korean families abroad</h3><p>Second- and third-generation Koreans, and adoptees looking for a heritage gift: one meaningful piece, a map of a home province, a book a grandparent might have known. Ask quietly — no pressure, no checkout.</p></div>' +
          '<div><h3>Collectors of Korea-related cartography &amp; travel</h3><p>Corea, Corée and Chosen on European and Japanese maps; early Western accounts of the peninsula. Condition reports and extra photographs on request.</p></div>' +
          '<div><h3>University libraries &amp; Korea centres</h3><p>Pro-forma quotes, purchase orders and insured institutional shipping (terms to be confirmed). Lists by theme or period can be prepared for acquisition committees.</p></div>' +
        '</div>' +
      '</section>' +

      '<section class="band steps-band">' +
        '<div class="sec-head"><h2>How buying from abroad works</h2></div>' +
        '<ol class="steps">' +
          '<li><b>Inquire</b><span>Add pieces to your list and send one inquiry.</span></li>' +
          '<li><b>Report &amp; quote</b><span>We reply with a condition report, photographs and a quote in your currency.</span></li>' +
          '<li><b>Export check</b><span>Older Korean material may need a review before it can leave Korea — <em class="tbc-inline">to be confirmed</em>.</span></li>' +
          '<li><b>Insured shipping</b><span>Packed flat or boxed, tracked and insured. <a href="#/shipping">See packages</a>.</span></li>' +
        '</ol>' +
      '</section>' +

      '<section class="band method">' +
        '<div class="method-text"><h2>How we found them</h2><p>We searched the titles and catalogue notes of ' + ALL_DISTINCT.toLocaleString('en-US') + ' photographed items for these words and found <b>' + ITEMS.length + '</b> Korea-related pieces. One piece can match several words.</p></div>' +
        '<ul class="kw">' + kw + '</ul>' +
      '</section>';
  }

  var browseState = { theme: 'all', q: '', era: '', tier: '', sort: 'old', shown: 24 };
  var ERAS = [
    { id: '', label: 'All periods' }, { id: 'pre1700', label: 'Before 1700' }, { id: '1700', label: '1700s' }, { id: '1800', label: '1800s' },
    { id: '1900', label: '1900–1949' }, { id: '1950', label: '1950 and later' }, { id: 'nd', label: 'Undated' }
  ];
  function eraOk(i, e) {
    var y = i.yearNum;
    switch (e) {
      case 'pre1700': return y && y < 1700; case '1700': return y >= 1700 && y < 1800; case '1800': return y >= 1800 && y < 1900;
      case '1900': return y >= 1900 && y < 1950; case '1950': return y >= 1950; case 'nd': return !y; default: return true;
    }
  }
  function filtered() {
    var b = browseState, q = b.q.trim().toLowerCase();
    var list = ITEMS.filter(function (i) {
      if (b.theme !== 'all' && i.theme !== b.theme) return false;
      if (b.tier && i.tier !== b.tier) return false;
      if (!eraOk(i, b.era)) return false;
      if (q && (i.orig + ' ' + i.maker + ' ' + i.desc + ' ' + i.no).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    list.sort(function (a, c) {
      if (a.repro !== c.repro) return a.repro ? 1 : -1; // originals first, reproductions after
      var ay = a.yearNum || (b.sort === 'old' ? 9999 : 0), cy = c.yearNum || (b.sort === 'old' ? 9999 : 0);
      return b.sort === 'old' ? ay - cy : cy - ay;
    });
    return list;
  }
  function browseView(theme) {
    if (theme && (THEME_BY[theme] || theme === 'all')) { if (browseState.theme !== theme) browseState.shown = 24; browseState.theme = theme; }
    var b = browseState;
    var tabs = [{ id: 'all', name: 'All Korea-related' }].concat(THEMES).map(function (t) {
      var on = b.theme === t.id;
      return '<a href="#/browse/' + t.id + '" class="tab' + (on ? ' on' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(t.name) +
        ' <span class="mono">' + THEME_COUNT[t.id] + '</span></a>';
    }).join('');
    var cur = THEME_BY[b.theme];
    view.innerHTML =
      '<section class="page-head">' +
        '<p class="kicker mono">Browse</p>' +
        '<h1>' + esc(cur ? cur.name : 'All Korea-related pieces') + '</h1>' +
        '<p class="lead">' + esc(cur ? cur.blurb : 'Every photographed item whose title or catalogue note mentions Korea, Corea, Corée, Chosen, Seoul or Keijo.') + '</p>' +
      '</section>' +
      '<nav class="tabs" aria-label="Themes">' + tabs + '</nav>' +
      '<form class="toolbar" role="search" onsubmit="return false">' +
        '<label class="fld grow"><span>Search</span><input type="search" id="q" placeholder="e.g. Coree, Seoul, Bishop, d\'Anville" value="' + esc(b.q) + '"></label>' +
        '<label class="fld"><span>Period</span><select id="era">' + ERAS.map(function (e) { return '<option value="' + e.id + '"' + (b.era === e.id ? ' selected' : '') + '>' + e.label + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld"><span>Price range (' + T('indicative') + ')</span><select id="tier"><option value="">Any</option>' +
          ['A', 'B', 'C', 'D'].map(function (t) { return '<option value="' + t + '"' + (b.tier === t ? ' selected' : '') + '>' + esc(priceRange(t)) + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld"><span>Sort</span><select id="sort"><option value="old"' + (b.sort === 'old' ? ' selected' : '') + '>Oldest first</option><option value="new"' + (b.sort === 'new' ? ' selected' : '') + '>Newest first</option></select></label>' +
      '</form>' +
      '<p class="result-line" id="resultLine" aria-live="polite"></p>' +
      '<div class="grid" id="grid"></div>' +
      '<div class="more-wrap"><button type="button" class="btn btn-line" id="more">' + T('showMore') + '</button></div>';

    var grid = document.getElementById('grid');
    function draw() {
      var list = filtered();
      document.getElementById('resultLine').innerHTML = '<b>' + list.length + '</b> ' + T('results') + ' · prices are ' + T('indicative') + ' ranges in ' + state.cur;
      grid.innerHTML = list.length ? list.slice(0, b.shown).map(card).join('') : '<p class="empty">Nothing matches. Try another word or period — or <a href="#/inquire">ask us</a>; many pieces are not yet photographed.</p>';
      document.getElementById('more').hidden = list.length <= b.shown;
    }
    var tmr;
    document.getElementById('q').addEventListener('input', function (e) { clearTimeout(tmr); tmr = setTimeout(function () { b.q = e.target.value; b.shown = 24; draw(); }, 150); });
    ['era', 'tier', 'sort'].forEach(function (id) {
      document.getElementById(id).addEventListener('change', function (e) { b[id] = e.target.value; b.shown = 24; draw(); });
    });
    document.getElementById('more').addEventListener('click', function () { b.shown += 24; draw(); });
    draw();
  }

  function itemView(no) {
    var i = BY_NO[no];
    if (!i) { view.innerHTML = '<section class="page-head"><h1>Piece not found</h1><p><a href="#/browse">Back to browse</a></p></section>'; return; }
    var th = THEME_BY[i.theme];
    var old = i.yearNum && i.yearNum < 1950;
    var thumbs = i.img.length > 1 ? '<div class="thumbs" role="group" aria-label="Photographs">' + i.img.map(function (id, k) {
      return '<button type="button" class="thumb' + (k === 0 ? ' on' : '') + '" data-k="' + k + '" aria-label="Photograph ' + (k + 1) + ' of ' + i.img.length + '" aria-pressed="' + (k === 0) + '">' + photo(i, 160, '', false, k) + '</button>';
    }).join('') + '</div>' : '';
    var related = ITEMS.filter(function (r) { return r.theme === i.theme && r.no !== i.no && r.img.length; })
      .sort(function (a, b) { return Math.abs((a.yearNum || 3000) - (i.yearNum || 3000)) - Math.abs((b.yearNum || 3000) - (i.yearNum || 3000)); }).slice(0, 4);
    var facts = [
      ['Date', i.year || 'Undated'],
      ['Maker / publisher', i.maker || '—'],
      ['Size', i.size || 'On request'],
      ['Type', (CAT_LABEL[i.cat] || '') + (i.repro ? ' — reproduction, not an original' : '')],
      ['Theme', th ? th.name : 'Other Korea-related'],
      ['Condition', i.cond && i.cond.length < 40 ? i.cond : 'Full condition report on request']
    ];
    view.innerHTML =
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="#/browse">Browse</a> / <a href="#/browse/' + (th ? th.id : 'all') + '">' + esc(th ? th.name : 'All') + '</a> / <span class="mono">' + esc(i.no) + '</span></nav>' +
      '<article class="item" data-no="' + esc(i.no) + '">' +
        '<div class="gallery"><div class="main-ph" id="mainPh">' + photo(i, 1200, '', true) + '</div>' + thumbs +
          (i.nimg > i.img.length ? '<p class="small">' + i.nimg + ' photographs on file — more on request.</p>' : '') + '</div>' +
        '<div class="item-info">' +
          '<p class="kicker mono">' + esc(i.no) + ' · ' + esc(yearLabel(i)) + '</p>' +
          '<h1>' + esc(i.title) + '</h1>' +
          (i.repro ? '<p class="repro-note">This is a <b>reproduction</b>, catalogued as such.</p>' : '') +
          (i.showOrig ? '<p class="orig"><span>Catalogue title</span> <span lang="' + (CJK_RE.test(i.orig) ? 'ko' : 'en') + '">' + esc(i.orig) + '</span></p>' : '') +
          '<dl class="facts">' + facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' +
          '<div class="pricebox"><p class="pb-label">Price range · <b>' + T('indicative') + '</b> · ' + state.cur + '</p>' + priceHTML(i, true) +
            '<p class="small">' + (inquiryOnly(i.tier) ? 'Higher-tier piece: sold by inquiry only, with a condition report and a written quote.' : 'Final price, shipping and any taxes are confirmed in our reply to your inquiry.') + ' Ranges come from internal price tiers and are not offers.</p></div>' +
          '<div class="export' + (old ? ' strong' : '') + '"><span class="tbc">' + T('tbc') + '</span><p><b>Export status.</b> ' +
            (old ? 'This is older material. Korean cultural-heritage rules may require a review or certificate before it can leave Korea; whether it applies, and how long it takes, is to be confirmed for each piece.' :
              'Whether this piece needs an export review before leaving Korea is to be confirmed before sale.') + ' <a href="#/shipping#export">Read more</a></p></div>' +
          '<div class="actions">' +
            '<a class="btn btn-blue" id="inqBtn" href="#/inquire?item=' + encodeURIComponent(i.no) + '">' + T('inquire') + '</a>' +
            '<button type="button" class="btn btn-line" id="addBtn" aria-pressed="' + inList(i.no) + '">' + (inList(i.no) ? '✓ ' + T('added') : T('add')) + '</button>' +
          '</div>' +
          '<p class="small muted">No checkout — every sale starts with a conversation.</p>' +
        '</div>' +
      '</article>' +
      '<section class="notes">' +
        '<h2>Catalogue note</h2>' +
        (i.desc ? (i.descKo ? '<p class="small muted">Recorded in Korean in our catalogue; shown as written. An English summary is sent with your quote.</p>' : '') +
          '<div class="desc"' + (i.descKo ? ' lang="ko"' : '') + '>' + esc(i.desc).replace(/\n+/g, '<br>') + '</div>' :
          '<p class="muted">No published note yet. Ask for a description and condition report.</p>') +
        (i.cond && i.cond.length >= 40 ? '<h3>Condition (as catalogued)</h3><p class="desc">' + esc(i.cond) + '</p>' : '') +
      '</section>' +
      (related.length ? '<section class="band"><div class="sec-head"><h2>Nearby in ' + esc(th ? th.name : 'the collection') + '</h2></div><div class="grid four">' + related.map(card).join('') + '</div></section>' : '');

    document.querySelectorAll('.thumb').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = +b.dataset.k;
        document.getElementById('mainPh').innerHTML = photo(i, 1200, '', true, k);
        var im = document.querySelector('#mainPh img'); if (im) im.alt = i.title + ' — photograph ' + (k + 1);
        document.querySelectorAll('.thumb').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    var add = document.getElementById('addBtn');
    add.addEventListener('click', function () {
      var on = toggleList(i.no);
      add.setAttribute('aria-pressed', String(on));
      add.textContent = on ? '✓ ' + T('added') : T('add');
      toast(on ? 'Added to your inquiry list' : 'Removed from your inquiry list');
    });
  }

  function shippingView() {
    var pk = [
      { n: 'Flat Folio', f: 'Single maps and prints', p: [60, 120], li: ['Acid-free folder between rigid boards', 'Tracked courier, signature on delivery', 'Insurance to declared value (limit to be confirmed)'] },
      { n: 'Book Box', f: 'Bound volumes and sets', p: [50, 110], li: ['Wrapped, padded and double-boxed', 'Tracked courier', 'Insurance to declared value (limit to be confirmed)'] },
      { n: 'Institution Crate', f: 'Framed works, large charts, library orders', p: null, li: ['Fine-art shipper, wooden crate', 'Full-value insurance, door to door', 'Pro-forma invoice and packing list'] }
    ];
    var pkg = pk.map(function (x) {
      return '<div class="pkg"><p class="mono pkg-f">' + esc(x.f) + '</p><h3>' + esc(x.n) + '</h3>' +
        '<p class="pkg-p"><b>' + (x.p ? esc(nice(x.p[0]) + ' – ' + nice(x.p[1]).replace(/^(US\$|€|₩)/, '')) : 'Quote only') + '</b><span>example rate · ' + T('indicative') + '</span></p>' +
        '<ul>' + x.li.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
    var checks = [
      { id: 'export', h: 'Export from Korea (cultural heritage)', p: 'Korea restricts taking some older cultural objects out of the country. Items of a certain age may need an expert review or a certificate before export, and some may not be exportable at all. Which of our pieces are covered — including maps and books made outside Korea — the age threshold, the procedure and the time it takes must all be confirmed with the Korean heritage authorities. We will not promise delivery abroad until this is checked.' },
      { id: 'pay', h: 'International payments', p: 'Accepted methods (card, PayPal, bank transfer), fees, currency of invoice and refund terms are to be confirmed. Currency figures on this site use fixed example rates.' },
      { id: 'customs', h: 'Customs duties and import VAT', p: 'Your country may charge import duty or VAT/GST on arrival. Who pays (you on delivery, or us in advance) and how antiques and printed matter are classified are to be confirmed for each destination.' },
      { id: 'ins', h: 'Insurance limits', p: 'Carrier and insurer limits for antique paper are to be confirmed. Higher-value pieces travel only with the Institution Crate service.' }
    ];
    view.innerHTML =
      '<section class="page-head"><p class="kicker mono">Shipping &amp; export</p><h1>From Korea to your door — carefully, and only once it is cleared</h1>' +
        '<p class="lead">Every order is packed by hand and shipped tracked and insured. Before anything leaves Korea, a few things have to be checked. Those are marked <span class="tbc">' + T('tbc') + '</span> below.</p></section>' +
      '<section class="band"><div class="sec-head"><h2>Shipping &amp; insurance packages</h2><p>Example rates per parcel in ' + state.cur + '. Final rates depend on destination and size and are confirmed in your quote.</p></div><div class="pkgs">' + pkg + '</div></section>' +
      '<section class="band"><div class="sec-head"><h2>What happens after you inquire</h2></div>' +
        '<ol class="timeline">' +
          '<li><b>1 · Reply</b> Condition report, extra photographs, quote in your currency.</li>' +
          '<li><b>2 · Export check</b> Review of the piece against Korean export rules <span class="tbc sm">' + T('tbc') + '</span></li>' +
          '<li><b>3 · Payment</b> Method and invoice terms agreed <span class="tbc sm">' + T('tbc') + '</span></li>' +
          '<li><b>4 · Packing</b> Photographed before sealing, so you can see what was sent.</li>' +
          '<li><b>5 · Delivery</b> Tracked, insured, signature on delivery. Customs on arrival <span class="tbc sm">' + T('tbc') + '</span></li>' +
        '</ol></section>' +
      '<section class="band"><div class="sec-head"><h2>To be confirmed before any sale abroad</h2><p>These are open questions in the plan, not legal advice. Nothing here states a rule as settled.</p></div>' +
        '<div class="checks">' + checks.map(function (c) { return '<div class="check" id="' + c.id + '"><span class="tbc">' + T('tbc') + '</span><h3>' + esc(c.h) + '</h3><p>' + esc(c.p) + '</p></div>'; }).join('') + '</div></section>' +
      '<section class="band"><div class="sec-head"><h2>For libraries and institutions</h2></div>' +
        '<div class="lib"><p>We can prepare pro-forma invoices, accept purchase orders and ship by fine-art carrier (terms to be confirmed). Lists by theme or period — for example “Western accounts of Korea before 1910” — can be put together for acquisition committees. Example client: <i>“a university East Asian library (example)”</i>.</p>' +
        '<a class="btn btn-blue" href="#/inquire?type=library">Start an institutional inquiry</a></div></section>' +
      '<section class="band faq"><div class="sec-head"><h2>Questions</h2></div>' +
        '<details><summary>Can I pay online now?</summary><p>Not on this sample. Every sale starts with an inquiry; payment details are sent once the export check is done.</p></details>' +
        '<details><summary>Why do you show ranges instead of prices?</summary><p>Prices depend on condition and on export clearance. Ranges come from our internal price tiers and are indicative only.</p></details>' +
        '<details><summary>Do you ship to every country?</summary><p>We aim to, but some destinations may restrict imports. Tell us where you are and we will check.</p></details>' +
      '</section>';
    if (location.hash.indexOf('#export') > 0) { var ex = document.getElementById('export'); if (ex) ex.scrollIntoView(); }
  }

  function inquireView(params) {
    if (params.item && BY_NO[params.item]) toggleList(params.item, true);
    var sent = LS.get('tj020.inquiries', []);
    var listHTML = function () {
      if (!state.list.length) return '<p class="muted">Your list is empty. <a href="#/browse">Browse the collection</a> and press “' + esc(T('add')) + '”, or just write to us below.</p>';
      return '<ul class="inq-list">' + state.list.map(function (n) {
        var i = BY_NO[n];
        return '<li data-no="' + esc(n) + '"><span class="inq-ph">' + photo(i, 160) + '</span><span class="inq-t"><a href="#/item/' + encodeURIComponent(n) + '">' + esc(i.title) + '</a><span class="mono small">' + esc(n) + ' · ' + esc(yearLabel(i)) + '</span></span>' +
          '<span class="inq-p">' + priceHTML(i) + '</span><button type="button" class="link-btn" data-rm="' + esc(n) + '" aria-label="' + esc(T('remove') + ': ' + i.title) + '">' + T('remove') + '</button></li>';
      }).join('') + '</ul>';
    };
    var type = params.type === 'library' ? 'library' : '';
    var types = [['collector', 'Private collector'], ['gift', 'Looking for a heritage gift'], ['library', 'Library or institution'], ['dealer', 'Dealer']];
    view.innerHTML =
      '<section class="page-head"><p class="kicker mono">Inquiry</p><h1>Ask about a piece</h1><p class="lead">One message for everything on your list. We reply with condition, photographs and a quote — this is a mock-up, so <b>nothing is sent</b>; your inquiry is only saved in this browser.</p></section>' +
      '<div class="inq-wrap">' +
        '<section class="inq-side" aria-labelledby="ilh"><h2 id="ilh">Your inquiry list <span class="mono">(' + state.list.length + ')</span></h2><div id="ilist">' + listHTML() + '</div></section>' +
        '<form class="inq-form" id="inqForm" novalidate>' +
          '<div class="two"><label class="fld"><span>Name *</span><input name="name" autocomplete="name" required></label>' +
          '<label class="fld"><span>Email *</span><input name="email" type="email" autocomplete="email" required></label></div>' +
          '<div class="two"><label class="fld"><span>Country *</span><input name="country" list="countries" autocomplete="country-name" required></label>' +
          '<label class="fld"><span>Show quote in</span><select name="currency">' + ['USD', 'EUR', 'KRW'].map(function (c) { return '<option' + (c === state.cur ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></label></div>' +
          '<datalist id="countries"><option>United States</option><option>Canada</option><option>United Kingdom</option><option>Germany</option><option>France</option><option>Netherlands</option><option>Australia</option><option>Japan</option><option>Korea</option></datalist>' +
          '<fieldset class="fld radios"><legend>I am…</legend>' + types.map(function (t) {
            return '<label><input type="radio" name="type" value="' + t[0] + '"' + (t[0] === (type || 'collector') ? ' checked' : '') + '> ' + t[1] + '</label>';
          }).join('') + '</fieldset>' +
          '<label class="fld"><span>Preferred shipping</span><select name="ship"><option>Flat Folio (maps, prints)</option><option>Book Box</option><option>Institution Crate</option><option>Not sure — please advise</option></select></label>' +
          '<label class="fld"><span>Message</span><textarea name="msg" rows="5" placeholder="What are you looking for? A gift, a region, a period, a budget range…"></textarea></label>' +
          '<label class="check-row"><input type="checkbox" name="ack" required> <span>I understand that prices are indicative ranges and that export from Korea, payment, customs and VAT are <b>to be confirmed</b>.</span></label>' +
          '<p class="form-err" id="formErr" role="alert"></p>' +
          '<button class="btn btn-red" type="submit">' + T('send') + '</button>' +
          (sent.length ? '<p class="small muted">' + sent.length + ' mock inquiry saved in this browser.</p>' : '') +
        '</form>' +
      '</div>';

    var il = document.getElementById('ilist');
    il.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rm]'); if (!b) return;
      toggleList(b.getAttribute('data-rm'));
      il.innerHTML = listHTML();
      document.querySelector('#ilh .mono').textContent = '(' + state.list.length + ')';
    });
    var form = document.getElementById('inqForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(form), err = [];
      if (!String(fd.get('name') || '').trim()) err.push('your name');
      if (!/^\S+@\S+\.\S+$/.test(String(fd.get('email') || ''))) err.push('a valid email');
      if (!String(fd.get('country') || '').trim()) err.push('your country');
      if (!fd.get('ack')) err.push('the confirmation tick');
      var box = document.getElementById('formErr');
      if (err.length) { box.textContent = 'Please add ' + err.join(', ') + '.'; var first = form.querySelector(':invalid'); if (first) first.focus(); return; }
      box.textContent = '';
      var rec = { at: new Date().toISOString(), items: state.list.slice(), type: fd.get('type'), currency: fd.get('currency'), ship: fd.get('ship'), country: fd.get('country') };
      var all = LS.get('tj020.inquiries', []); all.push(rec); LS.set('tj020.inquiries', all);
      form.innerHTML = '<div class="done" tabindex="-1" id="done"><span class="postmark red" aria-hidden="true">SAVED<br>ONLY</span><h2>Thank you — saved in this browser only</h2>' +
        '<p>This is a mock-up, so your inquiry was <b>not sent</b>. On the real site you would receive a reply with a condition report, photographs and a quote in ' + esc(rec.currency) + ', after the export check (to be confirmed).</p>' +
        '<p class="mono small">' + rec.items.length + ' piece(s) · ' + esc(rec.ship) + '</p><a class="btn btn-line" href="#/browse">Keep browsing</a></div>';
      document.getElementById('done').focus();
    });
  }

  /* ---------- 6. Router ---------- */
  function parse() {
    var h = location.hash.replace(/^#/, '') || '/';
    var q = {}, qi = h.indexOf('?');
    if (qi >= 0) { h.slice(qi + 1).split('&').forEach(function (p) { var kv = p.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); }); h = h.slice(0, qi); }
    h = h.replace(/#.*$/, '');
    var parts = h.split('/').filter(Boolean);
    return { parts: parts, q: q };
  }
  var lastRoute = '';
  function route(keepScroll) {
    var r = parse(), p = r.parts, nav = p[0] || 'home';
    if (nav === 'browse') browseView(p[1] ? decodeURIComponent(p[1]) : null);
    else if (nav === 'item') itemView(decodeURIComponent(p[1] || ''));
    else if (nav === 'shipping') shippingView();
    else if (nav === 'inquire') inquireView(r.q);
    else { nav = 'home'; homeView(); }
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var on = a.dataset.nav === (nav === 'item' ? 'browse' : nav);
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var key = location.hash.split('#').slice(0, 2).join('#');
    if (!keepScroll && key !== lastRoute && location.hash.indexOf('#export') < 0) { window.scrollTo(0, 0); view.focus({ preventScroll: true }); }
    lastRoute = key;
    var h1 = view.querySelector('h1');
    document.title = (h1 && nav !== 'home' ? h1.textContent + ' — ' : '') + 'Korea Abroad · TJKIM COLLECTION (plan 020 sample)';
    applyStatic();
  }
  window.addEventListener('hashchange', function () { route(false); });

  document.querySelectorAll('[data-cur]').forEach(function (b) {
    b.addEventListener('click', function () { state.cur = b.dataset.cur; LS.set('tj020.cur', state.cur); route(true); toast('Showing indicative ranges in ' + state.cur + ' (example rate)'); });
  });
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { state.lang = b.dataset.lang; LS.set('tj020.lang', state.lang); route(true); });
  });

  route(true);
})();
