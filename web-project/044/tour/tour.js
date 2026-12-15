/* 044 · 모바일 오디오 가이드
   화면: #/ (시작), #/list (목록), #/item/<key> (물건)
   자료: ../data/items.json, 가이드(/__tour/guides 또는 ../data/guides.json), 번역(../data/i18n/<언어>.json)
   소리: <audio> 하나. 물건이 바뀌면 src 만 바꾼다. 저절로 틀거나 다음 편으로 넘어가지 않는다. */
(() => {
  'use strict';

  const UI = window.TOUR_UI || {};
  const LANGS = window.TOUR_LANGS || [];
  const ROOT = '../';
  const KEY = {
    lang: 'tjkim044.tour.lang',
    speed: 'tjkim044.tour.speed',
    heard: 'tjkim044.tour.heard',
    last: 'tjkim044.tour.last',
  };
  const SPEEDS = [0.8, 1, 1.2, 1.5];
  const SKIP = 15;
  const HEARD_AT = 0.8;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 저장이 막힌 브라우저: 기억만 못 한다 */ } },
  };

  const S = {
    data: null,
    items: [],            // 이 가이드의 이야기 (id 순)
    byKey: new Map(),     // 이 가이드의 이야기
    allByKey: new Map(),  // 모든 이야기 (가이드 밖의 주소로 들어왔을 때)
    guide: null,
    guideId: 'default',
    langs: LANGS,
    lang: 'ko',
    packs: {},            // 언어 → 번역 파일 (없으면 null)
    locs: new Map(),      // key → 지금 언어로 보일 글
    heard: new Set(),
    speed: 1,
    last: '',
    view: 'msg',
    item: null,
    listScroll: 0,
    listMode: 'gallery',
    listZone: '',
    listMade: '',         // 목록을 만든 언어
    first: true,
  };

  const audio = $('audio');
  let track = null;       // { key, lang, ended, wait, startAt }
  const pending = {};     // key → 틀기 전에 옮겨 둔 자리(초)
  let scrubbing = false;
  let padVal = '';
  let padNone = false;
  let errTimer = 0;

  /* ── 글 ─────────────────────────────────────────── */

  function t(key, vars) {
    const pack = UI[S.lang] || {};
    let s = pack[key];
    if (s == null) s = (UI.en && UI.en[key] != null) ? UI.en[key] : (UI.ko && UI.ko[key] != null ? UI.ko[key] : key);
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  }
  function tStories(n) {
    const pack = UI[S.lang] || {};
    return n === 1 && pack.stories1 ? pack.stories1 : t('stories', { n });
  }
  function clock(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function durWords(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    return t('dur', { m: Math.floor(s / 60), s: s % 60 });
  }
  function langInfo(code) { return LANGS.find((l) => l.code === code) || { code, name: code, short: code }; }

  function guessLang(codes) {
    const has = (c) => codes.includes(c);
    const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']);
    for (const raw of list) {
      const l = String(raw).toLowerCase();
      let c = '';
      if (l.startsWith('zh') || l.startsWith('yue')) {
        if (l.startsWith('yue') || /-(hk|mo)\b/.test(l)) c = 'zh-HK';
        else if (/-(tw|hant)\b/.test(l)) c = 'zh-TW';
        else c = 'zh-CN';
      } else if (l.startsWith('ko')) c = 'ko';
      else if (l.startsWith('en')) c = 'en';
      else if (l.startsWith('ja')) c = 'ja';
      else if (l.startsWith('th')) c = 'th';
      else if (l.startsWith('hi')) c = 'hi';
      else if (l.startsWith('es')) c = 'es';
      else if (l.startsWith('ru')) c = 'ru';
      else if (l.startsWith('vi')) c = 'vi';
      else if (l.startsWith('fr')) c = 'fr';
      else if (l.startsWith('de')) c = 'de';
      else if (l === 'id' || l.startsWith('id-') || l === 'in' || l.startsWith('in-')) c = 'id';
      if (c && has(c)) return c;
    }
    return has('en') ? 'en' : 'ko';
  }

  /* ── 자료 ───────────────────────────────────────── */

  async function getJSON(url) {
    try {
      const r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok) return null;
      return await r.json();
    } catch (e) {
      return null;
    }
  }

  async function loadPack(lang) {
    if (lang === 'ko') return null;
    if (lang in S.packs) return S.packs[lang];
    // items.json 의 i18n 칸에 그 언어가 없으면 번역 파일이 아직 없는 것이다 (헛걸음하지 않는다)
    const known = S.data && S.data.i18n;
    if (known && typeof known === 'object' && !(lang in known)) return (S.packs[lang] = null);
    const j = await getJSON(`${ROOT}data/i18n/${lang}.json`);
    return (S.packs[lang] = j && j.items && typeof j.items === 'object' ? j : null);
  }
  function loadPacks(lang) {
    return Promise.all([loadPack(lang), lang === 'ko' || lang === 'en' ? null : loadPack('en')]);
  }

  // 지금 언어로 보일 글. 번역이 없으면 영어, 영어도 없으면 한국어
  function loc(it) {
    const got = S.locs.get(it.key);
    if (got) return got;
    const text = (v, d) => (typeof v === 'string' && v.trim() ? v : d || '');
    const notes = (it.photos || []).map((p) => p.note || '');
    let out = { lang: 'ko', title: it.title || '', label: it.label || '', zone: it.zone || '', where: it.where || '', script: it.script || [], after: it.after || '', notes };
    if (S.lang !== 'ko') {
      for (const l of S.lang === 'en' ? ['en'] : [S.lang, 'en']) {
        const pack = S.packs[l];
        const x = pack && pack.items && pack.items[it.key];
        if (!x || typeof x !== 'object') continue;
        out = {
          lang: l,
          title: text(x.title, out.title),
          label: text(x.label, out.label),
          zone: text(x.zone, out.zone),
          where: text(x.where, out.where),
          script: Array.isArray(x.script) && x.script.length ? x.script.map(String) : out.script,
          after: text(x.after, out.after),
          notes: notes.map((n, i) => (Array.isArray(x.photos) ? text(x.photos[i], n) : n)),
        };
        break;
      }
    }
    S.locs.set(it.key, out);
    return out;
  }
  const langAttr = (L) => (L.lang !== S.lang ? ` lang="${esc(L.lang)}"` : '');

  const audioOf = (it) => {
    const a = it && it.audio && it.audio[S.lang];
    return a && a.file ? a : null;
  };
  const secondsOf = (it) => {
    const a = audioOf(it);
    return (a && a.seconds) || it.seconds || 0;
  };
  const neighbor = (it, dir) => {
    const i = S.items.indexOf(it);
    return i < 0 ? null : S.items[i + dir] || null;
  };
  const itemHref = (it) => '#/item/' + encodeURIComponent(it.key);

  async function load() {
    showMsg(t('loading'), false);
    S.guideId = new URLSearchParams(location.search).get('g') || 'default';
    const [data, served] = await Promise.all([getJSON(`${ROOT}data/items.json`), ['127.0.0.1', 'localhost'].includes(location.hostname) ? getJSON('/__tour/guides') : null]);
    if (!data || !Array.isArray(data.items)) return showMsg(t('loadError'), true);

    // 가이드: 이 PC 의 서버에 먼저 묻고, 안 되면 파일을 읽는다. 없으면 모든 이야기
    let guides = served && served.guides;
    if (!guides) {
      const file = await getJSON(`${ROOT}data/guides.json`);
      guides = file && file.guides;
    }
    const guide = guides && typeof guides === 'object' ? guides[S.guideId] : null;

    const all = data.items.filter((x) => x && x.key).sort((a, b) => a.id - b.id);
    let items = all;
    if (guide && Array.isArray(guide.items)) {
      const pick = new Set(guide.items);
      const some = all.filter((x) => pick.has(x.key));   // 걷는 순서(id 순). 자료에 없는 key 는 빠진다
      if (some.length) items = some;
    }
    S.data = data;
    S.guide = guide || null;
    S.items = items;
    S.byKey = new Map(items.map((x) => [x.key, x]));
    S.allByKey = new Map(all.map((x) => [x.key, x]));

    const offered = LANGS.filter((l) => UI[l.code] && (l.code === 'ko' || (data.i18n?.[l.code]?.items)));
    S.langs = offered.length ? offered : LANGS;
    const codes = S.langs.map((l) => l.code);
    if (!codes.includes(S.lang)) S.lang = guessLang(codes);

    await loadPacks(S.lang);
    $('barLang').hidden = S.langs.length === 1;
    buildLangs();
    applyLang();
    route();
  }

  /* ── 언어 ───────────────────────────────────────── */

  function buildLangs() {
    $('langGrid').closest('fieldset').hidden = S.langs.length === 1;
    $('langGrid').innerHTML = S.langs.map((l) => `
      <label class="lang-opt">
        <input type="radio" name="lang" value="${esc(l.code)}">
        <span lang="${esc(l.code)}">${esc(l.name)}</span>
      </label>`).join('');
    $('langList').innerHTML = S.langs.map((l) => `
      <button type="button" class="lang-row" data-lang="${esc(l.code)}" lang="${esc(l.code)}">
        <span>${esc(l.name)}</span>
        <svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>
      </button>`).join('');
  }

  function applyLang() {
    document.documentElement.lang = S.lang;
    S.locs.clear();
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-t-alt]').forEach((el) => { el.alt = t(el.dataset.tAlt); });
    document.querySelectorAll('[data-close]').forEach((el) => el.setAttribute('aria-label', t('close')));
    $('barPad').setAttribute('aria-label', t('keypad'));
    $('barLang').setAttribute('aria-label', `${t('changeLang')} (${langInfo(S.lang).name})`);
    $('barLangText').textContent = langInfo(S.lang).short;
    $('padDel').setAttribute('aria-label', t('del'));
    $('seek').setAttribute('aria-label', t('position'));
    $('player').setAttribute('aria-label', t('player'));
    $('bBack').setAttribute('aria-label', t('back15'));
    $('bFwd').setAttribute('aria-label', t('fwd15'));
    document.querySelectorAll('#langGrid input').forEach((el) => { el.checked = el.value === S.lang; });
    document.querySelectorAll('#langList .lang-row').forEach((el) => {
      if (el.dataset.lang === S.lang) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
  }

  async function setLang(lang) {
    if (!S.langs.some((l) => l.code === lang)) return;
    store.set(KEY.lang, lang);
    if (lang === S.lang) return;
    if (track && track.lang !== lang) stopAudio();   // 다른 언어의 소리가 이어지지 않게
    S.lang = lang;
    await loadPacks(lang);
    if (S.lang !== lang) return;                      // 그사이 또 바꿨다
    applyLang();
    render();
  }

  /* ── 화면 ───────────────────────────────────────── */

  function showMsg(text, canRetry) {
    S.view = 'msg';
    $('msgText').textContent = text;
    $('msgRetry').hidden = !canRetry;
    $('msgRetry').textContent = t('retry');
    for (const id of ['vStart', 'vList', 'vItem', 'bar']) $(id).hidden = true;
    $('vMsg').hidden = false;
    syncPlayer();
  }

  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '').replace(/[?#].*$/, '');
    if (h === 'list') return { v: 'list' };
    if (h.startsWith('item/')) {
      let key = h.slice(5);
      try { key = decodeURIComponent(key); } catch (e) { /* 그대로 쓴다 */ }
      return { v: 'item', key };
    }
    return { v: 'start' };
  }

  function route() {
    if (!S.data) return;
    const r = parseHash();
    if (S.view === 'list') S.listScroll = window.scrollY;
    for (const d of document.querySelectorAll('dialog[open]')) d.close();
    S.view = r.v;
    S.item = r.v === 'item' ? (S.byKey.get(r.key) || S.allByKey.get(r.key) || null) : null;
    S.itemKey = r.v === 'item' ? r.key : '';
    render();

    const el = { start: $('vStart'), list: $('vList'), item: $('vItem') }[r.v];
    if (!reduced()) {
      el.classList.remove('view-in');
      void el.offsetWidth;
      el.classList.add('view-in');
    }
    window.scrollTo(0, r.v === 'list' ? S.listScroll : 0);
    if (!S.first) {
      const h = { start: $('startH'), list: $('listH'), item: $('itemH') }[r.v];
      if (h) h.focus({ preventScroll: true });
    }
    S.first = false;
  }

  function render() {
    const v = S.view;
    if (v === 'msg') return;
    $('vMsg').hidden = true;
    $('vStart').hidden = v !== 'start';
    $('vList').hidden = v !== 'list';
    $('vItem').hidden = v !== 'item';
    $('bar').hidden = v === 'start';
    $('barPad').hidden = v !== 'item';
    document.body.dataset.screen = v;
    $('barBack').href = v === 'item' ? '#/list' : '#/';
    $('barBackText').textContent = v === 'item' ? t('list') : t('toStart');

    if (v === 'start') renderStart();
    if (v === 'list') renderList();
    if (v === 'item') renderItem();
    syncPlayer();
  }

  function totalMinutes() {
    const sec = S.items.reduce((sum, it) => sum + secondsOf(it), 0);
    return Math.max(1, Math.round(sec / 60));
  }

  function renderStart() {
    document.title = t('docTitle');
    $('startStat').textContent = (S.langs.length === 1 ? '한국어 · ' : '') + `${tStories(S.items.length)} · ${t('about', { m: totalMinutes() })}`;
    const name = $('startName');
    const title = S.guide && S.guideId !== 'default' && typeof S.guide.title === 'string' ? S.guide.title.trim() : '';
    name.hidden = !title;
    name.textContent = title;

    const last = S.byKey.get(S.last);
    const a = $('startResume');
    a.hidden = !last;
    if (last) {
      const L = loc(last);
      a.href = itemHref(last);
      a.innerHTML = `<span class="resume-k">${esc(t('resume'))}</span><span class="resume-n">${esc(last.id)}</span><span class="resume-t"${langAttr(L)}>${esc(L.title)}</span>`;
    }
  }

  const browseWords = {
    ko:['작품 갤러리','매장 구역별','어디에서 볼까요?','매장 위치','확인된 공간 설명','전체 구역'],
    en:['Gallery','By location','Where would you like to explore?','In the shop','Location description','All areas'],
    de:['Galerie','Nach Standort','Welchen Bereich möchten Sie erkunden?','Im Geschäft','Standortbeschreibung','Alle Bereiche'],
    ja:['ギャラリー','店内の場所','どの場所から見ますか？','店内の場所','展示場所のご案内','すべてのエリア'],
    'zh-CN':['作品画廊','按店内位置','从哪里开始探索？','店内位置','位置说明','全部区域'],
    'zh-TW':['作品畫廊','依店內位置','從哪裡開始探索？','店內位置','位置說明','所有區域'],
    'zh-HK':['作品畫廊','按店內位置','由邊度開始探索？','店內位置','位置說明','全部區域'],
    vi:['Bộ sưu tập','Theo vị trí','Bạn muốn khám phá khu vực nào?','Trong cửa hàng','Mô tả vị trí','Tất cả khu vực'],
    id:['Galeri','Menurut lokasi','Area mana yang ingin Anda jelajahi?','Di toko','Keterangan lokasi','Semua area'],
    th:['แกลเลอรี','ตามตำแหน่ง','อยากสำรวจบริเวณไหน','ภายในร้าน','คำอธิบายตำแหน่ง','ทุกพื้นที่'],
    hi:['गैलरी','स्थान के अनुसार','आप किस जगह से देखना चाहेंगे?','दुकान में','स्थान का विवरण','सभी क्षेत्र'],
    es:['Galería','Por ubicación','¿Qué zona quieres explorar?','En la tienda','Descripción de ubicación','Todas las zonas'],
    ru:['Галерея','По расположению','Какую зону вы хотите изучить?','В магазине','Описание расположения','Все зоны'],
    fr:['Galerie','Par emplacement','Quel espace souhaitez-vous explorer ?','Dans la boutique','Description de l’emplacement','Tous les espaces']
  };
  const bw = (i) => (browseWords[S.lang] || browseWords.en)[i];
  const draftNotice = {en:'Machine translation draft; awaiting review.',de:'Maschineller Übersetzungsentwurf; Überprüfung ausstehend.',ja:'機械翻訳の下書きです。内容の確認を進めています。','zh-CN':'机器翻译初稿，尚待校对。','zh-TW':'機器翻譯初稿，尚待校對。','zh-HK':'機器翻譯初稿，尚待校對。',vi:'Bản dịch máy, đang chờ kiểm duyệt.',id:'Terjemahan mesin, menunggu peninjauan.',th:'ฉบับแปลด้วยเครื่อง รอการตรวจทาน',hi:'मशीनी अनुवाद का प्रारूप, समीक्षा शेष है।',es:'Traducción automática pendiente de revisión.',ru:'Черновой машинный перевод, ожидает проверки.',fr:'Traduction automatique en attente de révision.'};
  function renderList() {
    document.title = `${t('listTitle')} · ${t('docTitle')}`;
    const cache = [S.lang,S.listMode,S.listZone].join('|');
    if (S.listMade !== cache) {
      const groups = [];
      for (const it of S.items) {
        let g = groups.find(x => x.zone === it.zone);
        if (!g) {g = {zone:it.zone, items:[]}; groups.push(g);}
        g.items.push(it);
      }
      const gallery = S.listMode === 'gallery';
      const controls = `<div class="browse-controls" role="group" aria-label="${esc(bw(3))}"><button type="button" data-mode="gallery" aria-pressed="${gallery}">${esc(bw(0))}</button><button type="button" data-mode="location" aria-pressed="${!gallery}">${esc(bw(1))}</button></div>`;
      let content;
      if (gallery) {
        content = `<div class="gallery-intro"><p>THE COLLECTION <span>·</span> 01 — ${String(S.items.length).padStart(2,'0')}</p><h2>${esc(bw(0))}</h2></div><ul class="gallery-grid">${S.items.map(galleryHtml).join('')}</ul>`;
      } else {
        const selected = S.listZone;
        const areas = `<div class="location-intro"><div><span class="location-kicker">TJKIM COLLECTION · IN THE SHOP</span><h2>${esc(bw(2))}</h2><p>${esc(bw(4))}</p></div><img src="../media/guide-illustration.svg" alt="" aria-hidden="true"></div><div class="zone-picker"><button type="button" data-zone="" aria-pressed="${!selected}">${esc(bw(5))}</button>${groups.map(g=>`<button type="button" data-zone="${esc(g.zone)}" aria-pressed="${selected===g.zone}">${esc(loc(g.items[0]).zone)} <small>${g.items.length}</small></button>`).join('')}</div>`;
        content = areas + groups.filter(g=>!selected||selected===g.zone).map((g,gi)=>`<section class="zone" aria-labelledby="zone${gi}"><h2 class="zone-h" id="zone${gi}"${langAttr(loc(g.items[0]))}>${esc(loc(g.items[0]).zone)}</h2><ul class="gallery-grid">${g.items.map(galleryHtml).join('')}</ul></section>`).join('');
      }
      $('listBody').innerHTML = controls + content;
      S.listMade = cache;
    }
    syncHeard();
  }
  function galleryHtml(it) {
    const L=loc(it), p=(it.photos||[])[0];
    return `<li><a class="gallery-card row" href="${itemHref(it)}" data-key="${esc(it.key)}"><span class="gallery-image">${p ? `<img src="${esc(ROOT+p.file)}" alt="" loading="lazy" decoding="async">` : ''}<span class="gallery-number">${String(it.id).padStart(2,'0')}</span></span><span class="gallery-copy"><span class="gallery-zone">${esc(L.zone)}</span><strong${langAttr(L)}>${esc(L.title)}</strong><span class="gallery-action">${esc(t('play'))} <span aria-hidden="true">↗</span></span></span></a></li>`;
  }

  function rowHtml(it) {
    const L = loc(it);
    const sec = secondsOf(it);
    const p = it.photos && it.photos[0];
    return `
      <li>
        <a class="row" href="${itemHref(it)}" data-key="${esc(it.key)}">
          <span class="row-no">${esc(it.id)}</span>
          <span class="row-body">
            <span class="row-title"${langAttr(L)}>${esc(L.title)}</span>
            <span class="row-meta">
              <span class="row-dur"><span aria-hidden="true">${clock(sec)}</span><span class="sr-only">${esc(durWords(sec))}</span></span>
              <span class="row-heard"><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>${esc(t('heard'))}</span>
            </span>
          </span>
          ${p && p.file
            ? `<img class="row-thumb" src="${esc(ROOT + p.file)}" alt="" width="64" height="64" loading="lazy" decoding="async">`
            : '<span class="row-thumb row-thumb-none" aria-hidden="true"></span>'}
        </a>
      </li>`;
  }

  function syncHeard() {
    const n = S.items.filter((it) => S.heard.has(it.key)).length;
    const base = `${tStories(S.items.length)} · ${t('about', { m: totalMinutes() })}`;
    $('listStat').innerHTML = esc(base) + (n ? `<span class="list-heard">${esc(t('heardCount', { a: n, b: S.items.length }))}</span>` : '');
    document.querySelectorAll('#listBody .row').forEach((a) => a.classList.toggle('is-heard', S.heard.has(a.dataset.key)));
  }

  function navCard(it, kind) {
    if (!it) return '';
    const L = loc(it);
    return `
      <a class="nav-card nav-${kind}" href="${itemHref(it)}">
        <span class="nav-k">${esc(t(kind))}</span>
        <span class="nav-n">${esc(it.id)}</span>
        <span class="nav-t"${langAttr(L)}>${esc(L.title)}</span>
      </a>`;
  }

  function renderItem() {
    const it = S.item;
    const box = $('vItem');
    if (!it) {
      document.title = t('docTitle');
      box.innerHTML = `
        <div class="item-body item-none">
          <h1 class="item-title" id="itemH" tabindex="-1">${esc(t('notFound'))}</h1>
          <p><a class="btn-line on-paper" href="#/list">${esc(t('list'))}</a></p>
        </div>`;
      return;
    }
    const L = loc(it);
    const la = langAttr(L);
    const photos = (it.photos || []).filter((p) => p && p.file);
    const many = photos.length > 1;
    document.title = `${it.id} ${L.title} · TJKIM COLLECTION`;
    S.last = it.key;
    store.set(KEY.last, it.key);

    const shots = photos.length ? `
      <div class="shots-wrap dark">
        <div class="shots" id="shots" tabindex="0" role="group" aria-label="${esc(t('photos'))}">
          ${photos.map((p, i) => `
          <figure class="shot" aria-label="${esc(t('photoN', { i: i + 1, n: photos.length }))}">
            <button class="expand" type="button" aria-label="${esc(L.notes[i] || L.title)} 사진 확대">
            <img src="${esc(ROOT + p.file)}" alt="${esc(L.notes[i] || L.title)}"${i ? ' loading="lazy"' : ''} decoding="async">
            </button>
          </figure>`).join('')}
        </div>
        ${many ? `
        <button class="shot-nav shot-prev" type="button" id="shotPrev" aria-label="${esc(t('prevPhoto'))}"><svg class="ic" aria-hidden="true"><use href="#i-chev-l"/></svg></button>
        <button class="shot-nav shot-next" type="button" id="shotNext" aria-label="${esc(t('nextPhoto'))}"><svg class="ic" aria-hidden="true"><use href="#i-chev-r"/></svg></button>` : ''}
        <div class="shot-foot">
          ${many ? `<p class="dots" id="dots" aria-hidden="true">${photos.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</p>` : ''}
          <p class="shot-cap" id="shotCap"${la}></p>
        </div>
      </div>` : '';

    const prev = neighbor(it, -1);
    const next = neighbor(it, 1);
    box.innerHTML = `
      ${shots}
      <div class="item-body">
        <header class="item-head">
          <p class="item-top">
            <span class="item-no"><span class="sr-only">${esc(t('number'))} </span>${esc(it.id)}</span>
            <span class="item-zone"${la}>${esc(L.zone)}</span>
          </p>
          <h1 class="item-title" id="itemH" tabindex="-1"${la}>${esc(L.title)}</h1>
          ${L.label ? `<p class="item-label"${la}>${esc(L.label)}</p>` : ''}
          ${L.where ? `
          <p class="item-where">
            <svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>
            <span><span class="sr-only">${esc(t('where'))}: </span><span${la}>${esc(L.where)}</span></span>
          </p>` : ''}
        </header>
        ${L.where ? `<aside class="location-card"><div><span class="location-kicker">${esc(bw(3))} · ${String(it.id).padStart(2,'0')}</span><h2>${esc(L.zone)}</h2><p>${esc(L.where)}</p></div><figure class="location-photo"><img src="${esc(ROOT + (it.id===1 ? 'media/items/munich-otmar-alt/p1.jpg' : ((it.photos||[]).find(p=>p.file.endsWith('/shot.jpg'))?.file || it.photos?.[0]?.file || 'media/guide-illustration.svg')))}" alt="" loading="lazy">${it.id===1 ? `<span class="location-photo-pin" aria-label="${esc(t('number'))} 1">01</span>` : ''}</figure></aside>` : ''}
        <section class="item-story" aria-labelledby="storyH">
          <h2 class="item-h2" id="storyH">${esc(t('story'))}</h2>${S.lang !== 'ko' ? `<p class="draft-notice">${esc(draftNotice[S.lang] || draftNotice.en)}</p>` : ''}
          <div class="story"${la}>${L.script.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        </section>
        ${L.after ? `
        <section class="item-after" aria-labelledby="afterH">
          <h2 class="item-h2" id="afterH">${esc(t('after'))}</h2>
          <p${la}>${esc(L.after)}</p>
        </section>` : ''}
        <nav class="item-nav" aria-label="${esc(t('prev'))} · ${esc(t('next'))}">
          ${navCard(next, 'next')}
          ${navCard(prev, 'prev')}
          <a class="nav-list" href="#/list">${esc(t('list'))}</a>
        </nav>
      </div>`;

    // 사진 넘기기: 점과 사진 밑 글을 지금 사진에 맞춘다
    const sc = $('shots');
    if (sc) {
      const cap = $('shotCap');
      const dots = $('dots');
      let at = -1;
      const show = (i) => {
        if (i === at) return;
        at = i;
        const note = L.notes[i] || '';
        const credit = photos[i].credit || '';
        cap.hidden = !note && !credit;
        cap.innerHTML = esc(note) + (credit ? ` <span class="shot-credit">${esc(credit)}</span>` : '');
        if (dots) [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
        if (many) {
          $('shotPrev').disabled = i === 0;
          $('shotNext').disabled = i === photos.length - 1;
        }
      };
      const index = () => clamp(Math.round(sc.scrollLeft / Math.max(1, sc.clientWidth)), 0, photos.length - 1);
      let tick = 0;
      sc.addEventListener('scroll', () => {
        if (tick) return;
        tick = requestAnimationFrame(() => { tick = 0; show(index()); });
      }, { passive: true });
      const go = (d) => sc.scrollTo({ left: (index() + d) * sc.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
      if (many) {
        $('shotPrev').addEventListener('click', () => go(-1));
        $('shotNext').addEventListener('click', () => go(1));
      }
      show(0);
    }
  }

  /* ── 소리 ───────────────────────────────────────── */

  const isPlaying = () => !!track && !audio.paused && !audio.ended;

  function durationOf(it, mine) {
    if (mine && isFinite(audio.duration) && audio.duration > 0) return audio.duration;
    return secondsOf(it);
  }

  function loadTrack(it) {
    const a = audioOf(it);
    if (!a) return false;
    track = { key: it.key, lang: S.lang, ended: false, wait: false, startAt: pending[it.key] || 0 };
    delete pending[it.key];
    audio.src = ROOT + a.file;
    audio.defaultPlaybackRate = S.speed;
    audio.playbackRate = S.speed;
    setSession(it);
    return true;
  }

  function startPlay() {
    if (!track) return;
    hideErr();
    track.wait = true;
    syncPlayer();
    const p = audio.play();
    if (p && p.catch) {
      p.catch((e) => {
        if (e && e.name === 'AbortError') return;   // 틀기 전에 멈추거나 다른 물건으로 바꿨다
        if (track) track.wait = false;
        showErr();
        syncPlayer();
      });
    }
  }

  function playItem(it) {
    if (!audioOf(it)) return;
    if (!track || track.key !== it.key || track.lang !== S.lang) {
      if (!loadTrack(it)) return;
    } else if (track.ended || audio.ended) {
      audio.currentTime = 0;
      track.ended = false;
    }
    startPlay();
  }

  function stopAudio() {
    track = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } catch (e) { /* 없어도 된다 */ }
    }
  }

  // 보고 있는 물건의 자리를 옮긴다. 아직 틀지 않았으면 틀 때 그 자리에서 시작한다
  function seekTo(x) {
    const it = S.item;
    if (!it || !audioOf(it)) return;
    const mine = !!track && track.key === it.key;
    const dur = durationOf(it, mine);
    const to = clamp(x, 0, dur);
    if (mine && audio.readyState > 0) {
      audio.currentTime = to;
      if (track.ended && to < dur - 0.3) track.ended = false;
    } else if (mine) {
      track.startAt = to;
    } else {
      pending[it.key] = Math.min(to, Math.max(0, dur - 1));
    }
    syncPlayer();
  }
  function nowAt() {
    const it = S.item;
    if (!it) return 0;
    const mine = !!track && track.key === it.key;
    if (mine) return audio.readyState > 0 ? audio.currentTime : track.startAt || 0;
    return pending[it.key] || 0;
  }

  // 잠금 화면의 이전·다음: 음성이 있는 이웃 물건으로 옮겨 튼다
  function jump(dir) {
    if (!track) return;
    const from = S.byKey.get(track.key);
    let i = S.items.indexOf(from);
    if (i < 0) return;
    for (i += dir; i >= 0 && i < S.items.length; i += dir) if (audioOf(S.items[i])) break;
    const to = S.items[i];
    if (!to) return;
    const follow = S.view === 'item' && S.item && S.item.key === track.key;
    if (!loadTrack(to)) return;
    startPlay();
    if (follow) location.hash = itemHref(to);
  }

  function markHeard(key) {
    if (S.heard.has(key)) return;
    S.heard.add(key);
    store.set(KEY.heard, JSON.stringify([...S.heard]));
    if (S.view === 'list') syncHeard();
  }

  function showErr() {
    const el = $('playerErr');
    el.textContent = t('playError');
    el.hidden = false;
    clearTimeout(errTimer);
    errTimer = setTimeout(hideErr, 6000);
  }
  function hideErr() {
    clearTimeout(errTimer);
    $('playerErr').hidden = true;
  }

  function setSpeed(s) {
    S.speed = s;
    store.set(KEY.speed, String(s));
    audio.defaultPlaybackRate = s;
    audio.playbackRate = s;
    syncPlayer();
  }

  /* 재생기, 지금 재생 중 띠, 번호판 단추를 지금 상태에 맞춘다 */
  function syncPlayer() {
    const it = S.view === 'item' ? S.item : null;
    const tIt = track ? S.allByKey.get(track.key) : null;
    const playing = isPlaying();
    const midway = !!track && !track.ended && (playing || track.wait || audio.currentTime > 0);

    // 띠: 목록에서는 듣던 것이 있으면, 물건 화면에서는 다른 물건의 소리가 나고 있을 때
    const showStrip = !!tIt && midway && (S.view === 'list' || (!!it && it.key !== track.key && playing));
    const strip = $('strip');
    strip.hidden = !showStrip;
    if (showStrip) {
      const L = loc(tIt);
      $('stripLink').href = itemHref(tIt);
      $('stripK').textContent = t(playing || track.wait ? 'nowPlaying' : 'paused');
      $('stripT').innerHTML = `<span class="strip-n">${esc(tIt.id)}</span> <span${langAttr(L)}>${esc(L.title)}</span>`;
      strip.classList.toggle('is-playing', playing);
      $('stripBtn').setAttribute('aria-label', t(playing ? 'pause' : 'play'));
      $('stripIcon').setAttribute('href', playing ? '#i-pause' : '#i-play');
    }
    $('padFab').hidden = S.view !== 'list';
    if (S.view === 'list') {
      document.querySelectorAll('#listBody .row').forEach((a) => a.classList.toggle('is-on', !!track && track.key === a.dataset.key && midway));
    }

    const dock = $('dock');
    dock.hidden = !it;
    if (!it) { syncTime(); return; }

    const a = audioOf(it);
    const mine = !!track && track.key === it.key;
    const ended = mine && track.ended;
    $('player').hidden = !a;
    $('dockNone').hidden = !!a;

    // 다음 물건: 다 들었을 때(눈에 띄게), 음성이 없을 때
    const nextBtn = $('dockNext');
    const showNext = !a || ended;
    nextBtn.hidden = !showNext;
    if (showNext) {
      const nx = neighbor(it, 1);
      nextBtn.classList.toggle('is-strong', !!ended);
      if (nx) {
        const L = loc(nx);
        nextBtn.href = itemHref(nx);
        $('dockNextK').textContent = t('next');
        $('dockNextN').textContent = nx.id;
        $('dockNextT').textContent = L.title;
        if (L.lang !== S.lang) $('dockNextT').lang = L.lang; else $('dockNextT').removeAttribute('lang');
      } else {
        nextBtn.href = '#/list';
        $('dockNextK').textContent = t('list');
        $('dockNextN').textContent = '';
        $('dockNextT').textContent = '';
      }
    }
    if (!a) return;

    const on = mine && playing;
    $('ctlNo').textContent = it.id;
    $('playIcon').setAttribute('href', on ? '#i-pause' : ended ? '#i-replay' : '#i-play');
    $('bPlay').setAttribute('aria-label', t(on ? 'pause' : ended ? 'replay' : 'play'));
    $('bPlay').classList.toggle('is-wait', mine && track.wait);
    $('bSpeed').textContent = `${S.speed}×`;
    $('bSpeed').setAttribute('aria-label', t('speedX', { x: S.speed }));
    syncTime();
  }

  function syncTime() {
    if (track && !$('strip').hidden) {
      const d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
      $('stripFill').style.width = (d ? clamp(audio.currentTime / d * 100, 0, 100) : 0) + '%';
    }
    const it = S.view === 'item' ? S.item : null;
    if (!it || !audioOf(it)) return;
    const mine = !!track && track.key === it.key;
    const dur = durationOf(it, mine);
    const seek = $('seek');
    const cur = scrubbing ? Number(seek.value) : Math.min(nowAt(), dur || Infinity);
    if (!scrubbing) {
      const max = String(Math.max(1, Math.round(dur)));
      if (seek.max !== max) seek.max = max;
      seek.value = String(Math.floor(cur));
    }
    seek.style.setProperty('--p', (dur ? clamp(cur / dur * 100, 0, 100) : 0) + '%');
    seek.setAttribute('aria-valuetext', `${durWords(cur)} / ${durWords(dur)}`);
    $('tCur').textContent = clock(cur);
    $('tDur').textContent = clock(dur);
  }

  /* ── 잠금 화면 (Media Session) ───────────────────── */

  function setSession(it) {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    const L = loc(it);
    const p = it.photos && it.photos[0];
    const artwork = [];
    if (p && p.file) {
      const src = new URL(ROOT + p.file, location.href).href;
      const type = /\.webp$/i.test(p.file) ? 'image/webp' : /\.png$/i.test(p.file) ? 'image/png' : 'image/jpeg';
      artwork.push({ src, sizes: '512x512', type });
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${it.id} ${L.title}`,
        artist: L.zone,
        album: `TJKIM COLLECTION · ${t('guide')}`,
        artwork,
      });
    } catch (e) { /* 없어도 소리는 난다 */ }
  }

  function setPosition() {
    if (!('mediaSession' in navigator) || !navigator.mediaSession.setPositionState) return;
    if (!track || !isFinite(audio.duration) || audio.duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: audio.duration,
        playbackRate: audio.playbackRate || 1,
        position: clamp(audio.currentTime, 0, audio.duration),
      });
    } catch (e) { /* 값이 어긋난 순간은 건너뛴다 */ }
  }

  function bindSession() {
    if (!('mediaSession' in navigator)) return;
    const on = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) { /* 이 브라우저에 없는 동작 */ } };
    const move = (d) => {
      if (!track || !(audio.readyState > 0)) return;
      const to = clamp(audio.currentTime + d, 0, audio.duration || 0);
      audio.currentTime = to;
      if (track.ended && to < (audio.duration || 0) - 0.3) track.ended = false;
    };
    on('play', () => {
      if (!track) return;
      if (track.ended || audio.ended) { audio.currentTime = 0; track.ended = false; }
      startPlay();
    });
    on('pause', () => audio.pause());
    on('seekbackward', (d) => move(-((d && d.seekOffset) || SKIP)));
    on('seekforward', (d) => move((d && d.seekOffset) || SKIP));
    on('seekto', (d) => { if (d && typeof d.seekTime === 'number') move(d.seekTime - audio.currentTime); });
    on('previoustrack', () => jump(-1));
    on('nexttrack', () => jump(1));
  }

  /* ── 번호판 ─────────────────────────────────────── */

  const padMax = () => Math.max(1, ...S.items.map((it) => String(it.id).length));
  const padHit = () => (padVal ? S.items.find((it) => String(it.id) === padVal) || null : null);
  const mapWords = {
    ko:['번호별 매장 구역','구역을 그림으로 묶은 안내입니다. 실제 평면도는 아닙니다.'],
    en:['Find a number by area','Illustrated groups, not a floor plan.'],
    ja:['番号から店内の場所を探す','エリア別のイラスト案内です。実際の平面図ではありません。'],
    de:['Nummern nach Bereich','Illustrative Bereiche, kein Grundriss.'],
    fr:['Numéros par espace','Espaces illustrés, sans plan à l’échelle.'],
    es:['Números por zona','Áreas ilustradas; no es un plano.'],
    'zh-CN':['按区域查找编号','区域示意图，并非实际平面图。'],
    'zh-TW':['按區域查找編號','區域示意圖，並非實際平面圖。'],
    'zh-HK':['按區域查找編號','區域示意圖，並非實際平面圖。'],
    vi:['Tìm số theo khu vực','Hình minh họa theo khu vực, không phải sơ đồ mặt bằng.'],
    id:['Cari nomor menurut area','Ilustrasi area, bukan denah sebenarnya.'],
    th:['ค้นหาหมายเลขตามพื้นที่','ภาพแสดงกลุ่มพื้นที่ ไม่ใช่แผนผังจริง'],
    hi:['क्षेत्र के अनुसार नंबर खोजें','यह क्षेत्रों का चित्र है, वास्तविक नक्शा नहीं।'],
    ru:['Номера по зонам','Схематичные группы, не план помещения.']
  };
  function renderPadMap(hit) {
    const words = mapWords[S.lang] || mapWords.en;
    $('padMapTitle').textContent = words[0];
    $('padMapNote').textContent = words[1];
    const groups = [];
    for (const item of S.items) {
      let group = groups.find(g => g.zone === item.zone);
      if (!group) { group = { zone:item.zone, items:[] }; groups.push(group); }
      group.items.push(item);
    }
    const areaIcon = zone => {
      const drawing = /포스터/.test(zone) ? '<rect x="10" y="4" width="28" height="27" rx="1"/><circle cx="29" cy="11" r="3"/><path d="m13 26 7-8 5 5 4-4 6 7z"/>'
        : /책장|서가|선반/.test(zone) ? '<path d="M7 31V5h34v26M7 17h34M7 31h34M12 7v9m4-9v9m5-9 2 9m5-9v9m5-9v9M12 20v10m5-10v10m5-10 2 10m5-10v10m5-10v10"/>'
        : /탁자|진열대/.test(zone) ? '<path d="M5 17h38v4H5zM9 21v10m30-10v10M15 17V9h18v8M19 9V6h10v3"/>'
        : /창가/.test(zone) ? '<path d="M8 31V5h32v26M8 18h32M24 5v26M5 31h38"/>'
        : /방/.test(zone) ? '<path d="M7 31h34M12 31V6h24v25M27 18h1M16 10h16"/>'
        : '<rect x="8" y="5" width="32" height="26" rx="2"/><path d="M8 18h32M19 5v26M29 5v26"/>';
      return `<svg viewBox="0 0 48 36" aria-hidden="true">${drawing}</svg>`;
    };
    $('padMapGrid').innerHTML = groups.map(g => `<div class="pad-map-area${hit && hit.zone === g.zone ? ' is-current' : ''}">${areaIcon(g.zone)}<div><strong>${esc(loc(g.items[0]).zone)}</strong><div class="pad-map-numbers">${g.items.map(it => `<button type="button" data-map-number="${it.id}"${hit && it.id === hit.id ? ' aria-pressed="true"' : ''} aria-label="${esc(t('number'))} ${it.id}: ${esc(loc(it).title)}">${String(it.id).padStart(2,'0')}</button>`).join('')}</div></div></div>`).join('');
  }

  function syncPad() {
    const out = $('padOut');
    const msg = $('padMsg');
    out.innerHTML = padVal ? esc(padVal) : '<span class="pad-ph" aria-hidden="true">0</span>';
    const hit = padHit();
    msg.classList.toggle('is-none', padNone);
    msg.classList.toggle('is-hit', !!hit);
    if (hit) {
      const L = loc(hit);
      msg.innerHTML = `<span${langAttr(L)}>${esc(L.title)}</span>`;
      $('padLocation').hidden = false;
      $('padLocation').innerHTML = `<strong>${esc(L.zone)}</strong>${L.where ? `<span>${esc(L.where)}</span>` : ''}`;
    } else {
      msg.textContent = t(padNone ? 'keypadNone' : 'keypadHint');
      $('padLocation').hidden = true;
    }
    $('padGo').classList.toggle('is-ready', !!hit);
    renderPadMap(hit);
  }
  function padPress(d) {
    if (padNone) { padVal = ''; padNone = false; }
    if (padVal.length >= padMax()) return;
    padVal += d;
    if (!padHit() && padVal.length >= padMax()) padNone = true;   // 끝까지 눌렀는데 없는 번호
    syncPad();
  }
  function padDelete() {
    padNone = false;
    padVal = padVal.slice(0, -1);
    syncPad();
  }
  function padGo() {
    const hit = padHit();
    if (!hit) { padNone = true; syncPad(); return; }
    $('padDlg').close();
    location.hash = itemHref(hit);
  }
  function openPad() {
    padVal = '';
    padNone = false;
    syncPad();
    $('padDlg').showModal();
  }

  /* ── 손이 닿는 것들 ─────────────────────────────── */

  function bind() {
    window.addEventListener('hashchange', route);
    $('msgRetry').addEventListener('click', load);
    $('listBody').addEventListener('click', (event) => {
      const mode=event.target.closest('[data-mode]');
      const zone=event.target.closest('[data-zone]');
      if (mode) { S.listMode=mode.dataset.mode; S.listZone=''; renderList(); }
      if (zone) { S.listZone=zone.dataset.zone; renderList(); }
    });

    $('langGrid').addEventListener('change', (e) => { if (e.target && e.target.name === 'lang') setLang(e.target.value); });
    $('langList').addEventListener('click', (e) => {
      const b = e.target.closest('.lang-row');
      if (!b) return;
      $('langDlg').close();
      setLang(b.dataset.lang);
    });
    $('barLang').addEventListener('click', () => $('langDlg').showModal());
    $('barPad').addEventListener('click', openPad);
    $('vItem').addEventListener('click', (event) => {
      const thumb = event.target.closest('.expand')?.querySelector('img');
      if (!thumb) return;
      const img = $('detailImg');
      img.alt = thumb.alt;
      img.src = thumb.src;
      $('viewer').showModal();
      const frame = img.parentElement;
      frame.scrollTo(0, 0);
    });
    $('viewer').querySelector('[data-close]').addEventListener('click', () => $('viewer').close());
    $('padFab').addEventListener('click', openPad);

    // 종이 밖(어두운 곳)을 누르면 닫힌다
    for (const dlg of [$('padDlg'), $('langDlg')]) {
      dlg.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) return dlg.close();
        if (e.target !== dlg) return;
        const r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
      });
    }

    $('padKeys').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.d != null) padPress(b.dataset.d);
      else if (b.id === 'padDel') padDelete();
      else if (b.id === 'padGo') padGo();
    });
    $('padMapGrid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-map-number]');
      if (!b) return;
      padVal = b.dataset.mapNumber;
      padNone = false;
      syncPad();
      $('padOut').scrollIntoView({block:'nearest', behavior:'smooth'});
    });
    $('padDlg').addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); padPress(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); padDelete(); }
      else if (e.key === 'Enter' && !e.target.closest('[data-close]')) { e.preventDefault(); padGo(); }
    });

    $('bPlay').addEventListener('click', () => {
      const it = S.item;
      if (!it) return;
      if (track && track.key === it.key && isPlaying()) audio.pause();
      else playItem(it);
    });
    $('bBack').addEventListener('click', () => seekTo(nowAt() - SKIP));
    $('bFwd').addEventListener('click', () => seekTo(nowAt() + SKIP));
    $('bSpeed').addEventListener('click', () => {
      const i = SPEEDS.indexOf(S.speed);
      setSpeed(SPEEDS[(i + 1) % SPEEDS.length]);
    });
    const seek = $('seek');
    seek.addEventListener('input', () => { scrubbing = true; syncTime(); });
    seek.addEventListener('change', () => { const v = Number(seek.value); scrubbing = false; seekTo(v); });
    seek.addEventListener('blur', () => { scrubbing = false; });
    seek.addEventListener('pointercancel', () => { scrubbing = false; syncTime(); });

    $('stripBtn').addEventListener('click', () => {
      if (!track) return;
      if (isPlaying()) audio.pause(); else startPlay();
    });

    audio.addEventListener('timeupdate', () => {
      if (track && audio.duration > 0 && audio.currentTime / audio.duration >= HEARD_AT) markHeard(track.key);
      syncTime();
    });
    audio.addEventListener('loadedmetadata', () => {
      if (track && track.startAt > 0) {
        audio.currentTime = Math.min(track.startAt, Math.max(0, audio.duration - 1));
        track.startAt = 0;
      }
      audio.playbackRate = S.speed;
      setPosition();
      syncPlayer();
    });
    audio.addEventListener('playing', () => { if (track) track.wait = false; hideErr(); setPosition(); syncPlayer(); });
    audio.addEventListener('waiting', () => { if (track && !audio.paused) track.wait = true; syncPlayer(); });
    audio.addEventListener('play', () => {
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      syncPlayer();
    });
    audio.addEventListener('pause', () => {
      if (track) track.wait = false;
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      syncPlayer();
    });
    audio.addEventListener('ended', () => {
      if (!track) return;
      track.ended = true;      // 다음 편으로 저절로 넘어가지 않는다. "다음" 단추만 보여 준다
      track.wait = false;
      markHeard(track.key);
      syncPlayer();
      const it = S.byKey.get(track.key);
      const nx = it && neighbor(it, 1);
      if (nx && S.view === 'item' && S.item === it) $('live').textContent = `${t('next')}: ${nx.id} ${loc(nx).title}`;
    });
    audio.addEventListener('seeked', () => { setPosition(); syncPlayer(); });
    audio.addEventListener('ratechange', setPosition);
    audio.addEventListener('durationchange', syncTime);
    audio.addEventListener('error', () => {
      if (!track || !audio.error) return;
      track.wait = false;
      showErr();
      syncPlayer();
    });

    bindSession();
  }

  /* ── 시작 ───────────────────────────────────────── */

  function restore() {
    const codes = LANGS.map((l) => l.code);
    const lang = store.get(KEY.lang);
    S.lang = lang && codes.includes(lang) && UI[lang] ? lang : guessLang(codes.filter((c) => UI[c]));
    const speed = Number(store.get(KEY.speed));
    S.speed = SPEEDS.includes(speed) ? speed : 1;
    try {
      const heard = JSON.parse(store.get(KEY.heard) || '[]');
      if (Array.isArray(heard)) S.heard = new Set(heard.filter((k) => typeof k === 'string'));
    } catch (e) { /* 깨진 기록은 버린다 */ }
    S.last = store.get(KEY.last) || '';
    document.documentElement.lang = S.lang;
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  restore();
  bind();
  load();
})();
