/* =====================================================================
   047 · TJKIM ARCHIVE 연희 — 매장 웹사이트 + 오디오 가이드 통합 앱
   Assets:
     - ../021/media/ (매장 영상 및 포스터)
     - ../044/data/items.json & ../044/data/i18n/*.json (41편 해설·다국어)
     - ../044/media/ (92장 사진, ko/en/ja/zh-CN 음성)
     - ../assets/items-photo.js & ../assets/photo.js (타임캡슐 1,870점)
   ===================================================================== */
(() => {
  'use strict';

  const MEDIA_021 = '../021/media/';
  const ROOT_044 = '../044/';
  const STORAGE = {
    lang: 'tj047.lang',
    speed: 'tj047.speed',
    heard: 'tj047.heard',
    bookings: 'tj047.bookings',
    font: 'tj047.font.v2',
    fontScope: 'tj047.fontScope',
  };

  const FONT_PRESETS = [
    { id: 'kyobo-2022', group: 'pen', short: '교보 김혜남', name: '교보 손글씨 · 김혜남', tag: '추천 · 만년필', family: "'KyoboHandwriting2022khn'", desc: '차분하고 지적인 만년필 필체 · 전시 노트 감성' },
    { id: 'cafe24-night', group: 'pen', short: '고운밤 펜체', name: '카페24 고운밤', tag: '0.38mm 세필', family: "'Cafe24Oneprettynight'", desc: '가늘고 시크한 젤펜 필체 · 세련된 여백감' },
    { id: 'hyeonok', group: 'pen', short: '현옥샘 펜체', name: '강원교육 현옥샘', tag: '모던 세필', family: "'GangwonEduHyeonokT_OTFMediumA'", desc: '길쭉하고 세련된 현대 펜글씨 · 에디토리얼 무드' },
    { id: 'kyobo-2023', group: 'pen', short: '교보 우시체', name: '교보 손글씨 · 우시', tag: '또렷한 펜', family: "'KyoboHandwriting2023wsa'", desc: '단정하고 현대적인 펜글씨 · 뛰어난 가독성' },
    { id: 'kyobo-2020', group: 'pen', short: '교보 박도연', name: '교보 손글씨 · 박도연', tag: '다이어리 펜', family: "'KyoboHandwriting2020A'", desc: '부드럽고 여유로운 기록 노트 느낌의 펜체' },
    { id: 'nanum-barunpen', group: 'pen', short: '나눔바른펜', name: '나눔바른펜', tag: '반듯한 펜', family: "'NanumBarunpen'", desc: '긴 글도 술술 읽히는 정갈한 펜글씨' },
    { id: 'lee-seoyun', group: 'pen', short: '이서윤체', name: '이서윤체', tag: '섬세한 볼펜', family: "'LeeSeoyun'", desc: '깔끔하고 또박또박한 모던 볼펜 손글씨' },
    { id: 'gowun-dodum', group: 'editorial', short: '고운돋움', name: '고운돋움', tag: '펜촉 모던', family: "'Gowun Dodum'", desc: '손글씨의 온기를 담은 세련된 현대 산세리프' },
    { id: 'hahmlet', group: 'editorial', short: '함렛 세리프', name: '함렛 (Hahmlet)', tag: '갤러리 도록', family: "'Hahmlet'", desc: '옛 명조 대신 세련된 현대 출판·전시 세리프' },
    { id: 'suit', group: 'editorial', short: 'SUIT', name: 'SUIT', tag: '트렌디 고딕', family: "'SUIT'", desc: '도시적이고 날렵한 최신 디자인 고딕' },
    { id: 'pretendard', group: 'editorial', short: 'Pretendard', name: 'Pretendard (기존)', tag: '기존 기본', family: "'Pretendard'", desc: '변경 전 기본 서체와 바로 비교하기' },
  ];
  const DEFAULT_FONT = 'suit';
  const SPEEDS = [0.8, 1, 1.2, 1.5];

  const LANGS = [
    { code: 'ko', name: '한국어', short: 'KO', audio: '음성 56편' },
    { code: 'en', name: 'English', short: 'EN', audio: 'Audio 41' },
    { code: 'ja', name: '日本語', short: 'JA', audio: '音声 41' },
    { code: 'zh-CN', name: '简体中文', short: 'ZH', audio: '语音 8' },
    { code: 'zh-TW', name: '繁體中文 (台灣)', short: 'TW', audio: 'Text' },
    { code: 'zh-HK', name: '繁體中文 (香港)', short: 'HK', audio: 'Text' },
    { code: 'fr', name: 'Français', short: 'FR', audio: 'Text' },
    { code: 'de', name: 'Deutsch', short: 'DE', audio: 'Text' },
    { code: 'es', name: 'Español', short: 'ES', audio: 'Text' },
    { code: 'vi', name: 'Tiếng Việt', short: 'VI', audio: 'Text' },
    { code: 'id', name: 'Bahasa Indonesia', short: 'ID', audio: 'Text' },
    { code: 'th', name: 'ไทย', short: 'TH', audio: 'Text' },
    { code: 'hi', name: 'हिन्दी', short: 'HI', audio: 'Text' },
    { code: 'ru', name: 'Русский', short: 'RU', audio: 'Text' },
  ];

  // 히어로 영상 속 대표 학술 사료 3점
  const HERO_PICKS = [
    { key: 'spain-senate-korea-map', year: '1735 · PARIS', shortTitle: '당빌 「조선왕국전도」' },
    { key: 'asia-map-1784-mer-de-coree', year: '1784 · PARIS', shortTitle: '지도 속 ‘한국의 바다’' },
    { key: 'stereoview-seoul-1904', year: '1904 · SEOUL', shortTitle: '남대문 3D 입체 사진' },
  ];

  // 학술지·박물관급 대표 사료 6선 (가격 강조 배제, 문화·역사·출처 중심)
  const HIGHLIGHTS = [
    {
      key: 'spain-senate-korea-map',
      year: '1735 / 1737 · PARIS',
      institution: '국회도서관 · 스페인 상원 도서관 사료 대조',
      summary: '프랑스 지도 제작자 당빌이 조선의 지도를 바탕으로 그린 서양 최초의 단독 조선 전도. 동해 평해 앞바다의 울릉도와 독도 표기를 확인할 수 있습니다.',
      photoIdx: 2,
      feature: true,
    },
    {
      key: 'asia-map-1784-mer-de-coree',
      year: '1784 · PARIS',
      institution: '동북아역사재단 · 프랑스 대통령실 사료 대조',
      summary: '프랑스혁명이 일어나기 5년 전 파리에서 출판된 아시아 고지도. 한반도 동쪽 바다 위에 프랑스어 ‘MER DE CORÉE(한국의 바다)’가 선명히 적혀 있습니다.',
      photoIdx: 0,
      feature: true,
    },
    {
      key: 'petit-journal-pavillon-coree',
      year: '1900 · PARIS',
      institution: '프랑스 주간지 《르 프티 주르날》 원판',
      summary: '1900년 파리 만국박람회에 경복궁 근정전을 본떠 세운 대한제국관을 담은 당시 프랑스 컬러 삽화입니다.',
      photoIdx: 0,
      feature: false,
    },
    {
      key: 'stereoview-seoul-1904',
      year: '1904 · SEOUL',
      institution: '미국 의회도서관(LOC) 아카이브 대조',
      summary: '120년 전 남대문 위에서 바라본 서울 거리를 양안 입체경으로 들여다보면 기와지붕과 행인이 입체로 살아납니다.',
      photoIdx: 1,
      feature: false,
    },
    {
      key: 'culin-korean-games',
      year: '1895 · PHILADELPHIA',
      institution: '스튜어트 컬린 한국 민속학 초판 연구서',
      summary: '19세기 말 미국 박물관 큐레이터가 한국의 윷놀이와 전통 놀이를 채록해 영문으로 펴낸 학술 단행본입니다.',
      photoIdx: 0,
      feature: false,
    },
    {
      key: 'korean-war-switchboard',
      year: '1951 · FIELD ARCHIVE',
      institution: '스미스소니언 미국사박물관 사료 대조',
      summary: '한국전쟁 시기 야전에서 통신선을 이어 주던 휴대용 전화 교환대 실물로, 격동의 근현대사를 온몸으로 마주하게 합니다.',
      photoIdx: 0,
      feature: false,
    },
  ];

  // 매장 영상 6개 공간 × 044 실제 구역 매핑
  const SPACES = [
    {
      id: 'books',
      code: 'SPACE 01',
      tab: '고서 책장',
      title: '호두나무 고서 책장 · 서양인의 눈에 담긴 조선',
      desc: '유리문 너머 가죽 장정 고서들 사이에 1735년 뒤 알드 《중국지》, 1895년 한국의 윷놀이 연구서, 헐버트와 퍼시벌 로웰의 조선 기록이 꽂혀 있습니다.',
      clip: 'clips/books.mp4',
      poster: 'posters/books.jpg',
      zones: ['고서 책장'],
    },
    {
      id: 'maps',
      code: 'SPACE 02',
      tab: '한국 코너 · 고지도',
      title: '한국 코너 · 1784년 고지도와 1904년 3D 서울',
      desc: '창가 탁자 위에 1784년 ‘한국의 바다’ 원본 지도, 1900년 파리 만국박람회 대한제국관 삽화, 1904년 남대문·독립문 입체 사진이 나란히 놓여 있습니다.',
      clip: 'clips/maps.mp4',
      poster: 'posters/maps.jpg',
      zones: ['한국 코너'],
    },
    {
      id: 'glass',
      code: 'SPACE 03',
      tab: '창가 진열장 · 근현대사',
      title: '창가 진열장 · 대한제국에서 4·19까지 화폐와 기록',
      desc: '1902년 대한제국 제일은행권, 4·19 이후 처음 등장한 세종대왕 지폐, 25일만 유통된 100환 지폐, 100년 전 세계 국기표 속 태극기를 가까이서 살핍니다.',
      clip: 'clips/glass.mp4',
      poster: 'posters/glass.jpg',
      zones: ['창가 포스터와 지폐'],
    },
    {
      id: 'posters',
      code: 'SPACE 04',
      tab: '입구 벽 · 올림픽과 판화',
      title: '입구 포스터 벽과 진열대 · 올림픽 예술과 근현대 판화',
      desc: '1988 서울올림픽 이반의 석판화와 1972 뮌헨올림픽 거장들(호크니·술라주·로런스·알트), 1897년 알폰스 무하 달력과 세계 각국 어린 왕자 판본을 만납니다.',
      clip: 'clips/posters.mp4',
      poster: 'posters/posters.jpg',
      zones: ['입구 포스터 벽', '입구 진열대'],
    },
    {
      id: 'window',
      code: 'SPACE 05',
      tab: '창가 인쇄 도구',
      title: '창가 인쇄 도구 · 직지, 구텐베르크, 100년 전 타자기',
      desc: '금속활자 인쇄의 기원을 되짚는 직지와 구텐베르크 모형, 지금의 키보드 배열이 탄생한 100년 전 기계식 타자기를 직접 비교해 볼 수 있습니다.',
      clip: 'clips/window.mp4',
      poster: 'posters/window.jpg',
      zones: ['창가의 인쇄 도구'],
    },
    {
      id: 'artbooks',
      code: 'SPACE 06',
      tab: '아트북 · 안쪽 수장실',
      title: '아트북 서가 · 팝아트 · 안쪽 수장실',
      desc: '종이 공학 팝업북과 현대 미술 화집 너머, 타이타닉 출항 공고, 한국전쟁 야전 교환대, 1976 몬트리올 올림픽 공식 보고서까지 한 공간에 이어집니다.',
      clip: 'clips/artbooks.mp4',
      poster: 'posters/artbooks.jpg',
      zones: ['팝아트 선반', '아트북 서가', '가운데 탁자와 벽', '안쪽 방'],
    },
  ];

  // 테마별 큐레이션 오디오 코스 4종 (문화·역사·학술 중심 · 56편 전체 반영)
  const COURSES = [
    {
      id: 'korea',
      code: 'COURSE 01',
      title: '한국사 · 조선 지식 창고',
      desc: '서양 고지도 속 한국해·독도와 섬 조선, 호조태환권 50냥, 러시아 《한국지》, 에카르트 《조선미술사》, 환구단·남대문 3D 사진까지 한국사를 관통합니다.',
      keys: [
        'spain-senate-korea-map', 'du-halde-two-maps', 'asia-map-1784-mer-de-coree',
        'iaponia-korea-island', 'petit-journal-pavillon-coree', 'petit-journal-first-automobile',
        'stereoview-seoul-1904', 'stereoview-hwangudan', 'stereoview-independence-arch',
        'griffis-corea-hermit-nation', 'opisanie-korei', 'culin-korean-games',
        'hulbert-passing-of-korea', 'ross-corea-history', 'lowell-choson',
        'crane-flowers-folklore', 'eckardt-korean-art', 'keith-old-korea',
        'segalen-steles', 'flags-british-empire-chart', 'hojo-taehwangwon-50yang',
        'daiichi-bank-5-won', 'note-sejong-1960', 'note-25day-100hwan',
        'korean-war-switchboard', 'pira-notebook', 'seoul-olympic-yvaral',
        'seoul88-culture-posters', 'worldcup-2002-poster',
      ],
    },
    {
      id: 'academic',
      code: 'COURSE 02',
      title: '학술 사료 · 인쇄와 기록사',
      desc: '직지·구텐베르크와 19세기 책 누름틀, 300년 전 항해기, 1900년 《한국지》, 《조선미술사》, 한지 시집 《비석》, 《에덴의 동쪽》 초판까지 1차 기록물을 탐구합니다.',
      keys: [
        'gutenberg-bust-press', 'regency-book-presses', 'typewriters-1904',
        'churchill-voyages-1704', 'du-halde-two-maps', 'spain-senate-korea-map',
        'iaponia-korea-island', 'opisanie-korei', 'culin-korean-games',
        'ross-corea-history', 'crane-flowers-folklore', 'eckardt-korean-art',
        'segalen-steles', 'japanese-ancestry-order-1942', 'titanic-sailing-notice',
        'montreal-1976-official-report', 'little-prince-editions', 'east-of-eden',
      ],
    },
    {
      id: 'worldart',
      code: 'COURSE 03',
      title: '세계 미술 · 팝아트 · 책의 예술',
      desc: '호크니, 술라주, 무하, 워홀, 키스 해링, 뱅크시, 바스키아, 쿠사마 야요이, 엘리자베스 키스, 담배 카드 바로크 도감, 팝업북까지 시각 예술을 만나 봅니다.',
      keys: [
        'munich-otmar-alt', 'munich-hockney', 'munich-jacob-lawrence', 'munich-soulages',
        'mucha-zodiac', 'warhol-4-dollars', 'hope-indiana', 'jenny-biplane',
        'haring-montreux-1983', 'love-stamp-1973', 'banksy-morons', 'banksy-difaced-tenner',
        'kusama-pumpkins', 'bearbrick-basquiat', 'lady-godiva', 'keith-old-korea',
        'one-red-dot-popup', 'hockney-220-for-2020', 'barock-cigarette-album',
      ],
    },
    {
      id: 'all',
      code: 'FULL TOUR',
      title: '연희 2층 전체 동선 풀코스',
      desc: '입구 포스터 벽에서 안쪽 방까지, 1번부터 56번까지 빈 번호 없이 매장 전체 해설을 걷는 순서 그대로 완주합니다.',
      keys: null, // 전체
    },
  ];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = (sec) => {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  const store = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v == null ? fb : v; } catch { return fb; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  };

  // 앱 상태
  const state = {
    items: [],
    byKey: new Map(),
    byId: new Map(),
    zones: [],
    mode: 'explore', // 'explore' | 'guide'
    lang: store.get(STORAGE.lang, 'ko'),
    i18nCache: new Map(),
    activeSpaceId: 'books',
    activeCourseId: 'all',
    filterZone: '',
    filterQuery: '',
    heard: new Set(JSON.parse(store.get(STORAGE.heard, '[]') || '[]')),
    speed: Number(store.get(STORAGE.speed, '1')) || 1,
    currentKey: '',
    isPlaying: false,
    dossierKey: '',
    padVal: '',
  };

  const audioEl = $('globalAudio');

  /* ── Dialog Light-Dismiss Fallback (Safari 대응, Modern Web Guidance) ── */
  function attachDialogHelpers() {
    document.querySelectorAll('dialog').forEach((dlg) => {
      dlg.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => dlg.close());
      });
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        dlg.addEventListener('click', (e) => {
          if (e.target !== dlg) return;
          const rect = dlg.getBoundingClientRect();
          const inside = (
            rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
            rect.left <= e.clientX && e.clientX <= rect.left + rect.width
          );
          if (!inside) dlg.close();
        });
      }
    });
    // 1분 투어 영상 모달 닫힐 때 재생 멈춤
    $('tourDlg').addEventListener('close', () => {
      const v = $('tourVideo');
      if (v) v.pause();
    });
  }

  /* ── i18n 텍스트 로드 & 조회 ─────────────────────────────────────── */
  async function loadLangPack(lang) {
    if (lang === 'ko') return null;
    if (state.i18nCache.has(lang)) return state.i18nCache.get(lang);
    try {
      const res = await fetch(`${ROOT_044}data/i18n/${lang}.json`);
      if (!res.ok) throw new Error('not found');
      const data = await res.json();
      state.i18nCache.set(lang, data);
      return data;
    } catch {
      state.i18nCache.set(lang, null);
      return null;
    }
  }

  function getLocItem(it) {
    if (!it) return null;
    if (state.lang === 'ko') return it;
    const pack = state.i18nCache.get(state.lang);
    const tr = pack && pack.items && pack.items[it.key];
    if (!tr) return it;
    return {
      ...it,
      title: tr.title || it.title,
      label: tr.label || it.label,
      zone: (pack.zones && pack.zones[it.zone]) || tr.zone || it.zone,
      where: tr.where || it.where,
      script: (Array.isArray(tr.script) && tr.script.length) ? tr.script : it.script,
      after: tr.after || it.after,
      photos: (it.photos || []).map((p, idx) => ({
        ...p,
        note: (tr.photos && tr.photos[idx]) || p.note,
      })),
    };
  }

  function getAudioInfo(it, lang) {
    if (!it || !it.audio) return null;
    const info = it.audio[lang];
    if (info && info.file && (info.seconds || 0) > 5) return info;
    return null;
  }

  function photoUrl(it, idx = 0) {
    const photos = it && it.photos ? it.photos : [];
    const p = photos[idx] || photos[0];
    return p ? `${ROOT_044}${p.file}` : `${MEDIA_021}posters/hero.jpg`;
  }

  /* ── 글로벌 오디오 엔진 (모드 전환 시에도 끊기지 않음) ─────────── */
  function playItem(key, toggleIfSame = true) {
    const it = state.byKey.get(key);
    if (!it) return;
    const isSame = state.currentKey === key;

    if (isSame && toggleIfSame) {
      if (audioEl.paused) {
        audioEl.play().catch(() => {});
      } else {
        audioEl.pause();
      }
      return;
    }

    // 현재 언어 음성 확인, 없으면 한국어 fallback 또는 무음 안내
    let info = getAudioInfo(it, state.lang);
    let actualLang = state.lang;
    if (!info && state.lang !== 'ko') {
      // 외국어 음성이 없으면 Dossier를 열어 번역 글 안내
      openDossier(key);
      return;
    }
    if (!info) return;

    state.currentKey = key;
    audioEl.src = `${ROOT_044}${info.file}`;
    audioEl.playbackRate = state.speed;
    audioEl.play().catch(() => {});
    updateMiniPlayer(it, actualLang);
    syncPlayStates();
  }

  function updateMiniPlayer(it, langCode) {
    if (!it) return;
    const loc = getLocItem(it);
    const mp = $('miniPlayer');
    mp.hidden = false;
    document.body.classList.add('has-player');
    $('mpThumb').src = photoUrl(it, 0);
    $('mpNo').textContent = `NO. ${it.id}`;
    $('mpZone').textContent = loc.zone;
    $('mpTitle').textContent = loc.title;
    const info = getAudioInfo(it, langCode || state.lang) || getAudioInfo(it, 'ko');
    $('mpDur').textContent = clock(info ? info.seconds : it.seconds);
    $('mpSpeedBtn').textContent = `${state.speed}×`;

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: loc.title,
        artist: 'Kim’s Old Prints 연희',
        album: loc.zone,
      });
    }
  }

  function syncPlayStates() {
    const playing = !audioEl.paused && !!state.currentKey;
    state.isPlaying = playing;
    $('mpPlayIcon').setAttribute('href', playing ? '#ic-pause' : '#ic-play');
    $('mpPlayBtn').setAttribute('aria-label', playing ? '일시정지' : '재생');

    // 모든 인라인 재생 버튼 동기화
    document.querySelectorAll('[data-play-key]').forEach((btn) => {
      const active = btn.dataset.playKey === state.currentKey && playing;
      btn.classList.toggle('is-playing', active);
      const use = btn.querySelector('use');
      if (use) use.setAttribute('href', active ? '#ic-pause' : '#ic-play');
      const card = btn.closest('.g-card, .wb-item, .hero-chip');
      if (card) card.classList.toggle('is-playing', active);
    });

    // Dossier 모달 내 재생 버튼 동기화
    if (state.dossierKey) {
      const same = state.dossierKey === state.currentKey && playing;
      $('dosPlayIcon').setAttribute('href', same ? '#ic-pause' : '#ic-play');
      $('dosPlayTxt').textContent = same ? '일시정지' : '해설 듣기';
    }
  }

  function markHeard(key) {
    if (!key || state.heard.has(key)) return;
    state.heard.add(key);
    store.set(STORAGE.heard, JSON.stringify([...state.heard]));
    updateHeardProgress();
    renderGuideGrid();
  }

  function getAdjacentKey(key, dir) {
    const list = getFilteredGuideItems();
    const pool = list.length ? list : state.items;
    const idx = pool.findIndex((x) => x.key === key);
    if (idx < 0) return pool[0] ? pool[0].key : '';
    const nextIdx = (idx + dir + pool.length) % pool.length;
    return pool[nextIdx].key;
  }

  function wireAudioEvents() {
    audioEl.addEventListener('play', syncPlayStates);
    audioEl.addEventListener('pause', syncPlayStates);
    audioEl.addEventListener('timeupdate', () => {
      const dur = audioEl.duration || 0;
      const cur = audioEl.currentTime || 0;
      $('mpCur').textContent = clock(cur);
      if (dur > 0) {
        $('mpDur').textContent = clock(dur);
        const pct = Math.min(100, (cur / dur) * 100);
        $('mpSeek').value = Math.round(pct);
        $('mpProgressFill').style.width = `${pct}%`;
        if (cur / dur >= 0.75) markHeard(state.currentKey);
      }
    });
    audioEl.addEventListener('ended', () => {
      markHeard(state.currentKey);
      syncPlayStates();
    });

    $('mpPlayBtn').addEventListener('click', () => {
      if (!state.currentKey) return;
      playItem(state.currentKey, true);
    });
    $('mpBack15').addEventListener('click', () => {
      audioEl.currentTime = Math.max(0, (audioEl.currentTime || 0) - 15);
    });
    $('mpFwd15').addEventListener('click', () => {
      const dur = audioEl.duration || 0;
      audioEl.currentTime = dur ? Math.min(dur, (audioEl.currentTime || 0) + 15) : (audioEl.currentTime || 0) + 15;
    });
    $('mpSeek').addEventListener('input', (e) => {
      const dur = audioEl.duration || 0;
      if (dur > 0) audioEl.currentTime = (Number(e.target.value) / 100) * dur;
    });
    $('mpSpeedBtn').addEventListener('click', () => {
      const next = SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length];
      state.speed = next;
      audioEl.playbackRate = next;
      store.set(STORAGE.speed, String(next));
      $('mpSpeedBtn').textContent = `${next}×`;
    });
    $('mpNextBtn').addEventListener('click', () => {
      if (!state.currentKey) return;
      const nextKey = getAdjacentKey(state.currentKey, 1);
      if (nextKey) playItem(nextKey, false);
    });
    $('mpOpenDossier').addEventListener('click', () => {
      if (state.currentKey) openDossier(state.currentKey);
    });
    $('mpCloseBtn').addEventListener('click', () => {
      audioEl.pause();
      $('miniPlayer').hidden = true;
      document.body.classList.remove('has-player');
      syncPlayStates();
    });
  }

  /* ── 모드 전환 (탐험 모드 ↔ 현장 오디오 가이드 모드) ─────────────── */
  function setMode(mode, { scrollTop = true, updateHash = true } = {}) {
    state.mode = mode;
    const isGuide = mode === 'guide';
    $('exploreView').hidden = isGuide;
    $('guideView').hidden = !isGuide;
    $('modeSwitchBtn').setAttribute('aria-pressed', String(isGuide));
    $('modeSwitchLabel').textContent = isGuide ? '매장 소개' : '오디오 가이드';

    if (updateHash) {
      const target = isGuide ? '#guide' : '#explore';
      if (location.hash !== target) history.replaceState(null, '', target);
    }
    if (scrollTop) window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  /* ── 1. 히어로 영상 & 3점 미리듣기 바 ───────────────────────────── */
  function initHeroVideo() {
    const v = $('heroVideo');
    const src = window.innerWidth < 768 ? v.dataset.srcSm : v.dataset.srcLg;
    v.src = src;
    if (prefersReducedMotion()) {
      v.removeAttribute('autoplay');
      v.pause();
      updateHeroToggle(true);
    } else {
      v.play().catch(() => {});
    }

    $('heroToggle').addEventListener('click', () => {
      if (v.paused) {
        v.play().catch(() => {});
        updateHeroToggle(false);
      } else {
        v.pause();
        updateHeroToggle(true);
      }
    });
  }

  function updateHeroToggle(paused) {
    $('heroToggle').setAttribute('aria-pressed', String(paused));
    $('heroToggle').setAttribute('aria-label', paused ? '배경 영상 재생하기' : '배경 영상 멈추기');
    $('heroToggleIcon').setAttribute('href', paused ? '#ic-play' : '#ic-pause');
    $('heroToggleTxt').textContent = paused ? 'PLAY' : 'PAUSE';
  }

  function renderHeroPreview() {
    const el = $('heroPreviewList');
    el.innerHTML = HERO_PICKS.map((pick) => {
      const it = state.byKey.get(pick.key);
      if (!it) return '';
      return `
        <button type="button" class="hero-chip" data-play-key="${esc(pick.key)}" aria-label="${esc(pick.shortTitle)} 해설 듣기">
          <span class="hero-chip-play"><svg class="ic" aria-hidden="true"><use href="#ic-play"/></svg></span>
          <span class="hero-chip-txt">
            <span class="hero-chip-year mono">${esc(pick.year)}</span>
            <span class="hero-chip-title">${esc(pick.shortTitle)}</span>
          </span>
        </button>
      `;
    }).join('');
  }

  /* ── 2. 박물관·학술 사료 6선 벤토 그리드 ────────────────────────── */
  function renderHighlights() {
    const el = $('highlightsGrid');
    el.innerHTML = HIGHLIGHTS.map((h) => {
      const it = state.byKey.get(h.key);
      if (!it) return '';
      const loc = getLocItem(it);
      const cls = h.feature ? 'plate-card plate-card--feature' : 'plate-card plate-card--compact';
      return `
        <article class="${cls}">
          <div class="plate-media" data-open-item="${esc(it.key)}">
            <img src="${esc(photoUrl(it, h.photoIdx))}" alt="${esc(loc.title)}" loading="lazy">
            <span class="plate-badge mono">NO.${it.id} · ${esc(h.year)}</span>
          </div>
          <div class="plate-body">
            <p class="plate-source">${esc(h.institution)}</p>
            <h3 class="plate-title">${esc(loc.title)}</h3>
            <p class="plate-desc">${esc(h.summary)}</p>
            <div class="plate-foot">
              <button type="button" class="plate-play" data-play-key="${esc(it.key)}">
                <svg class="ic" aria-hidden="true"><use href="#ic-play"/></svg>
                <span>해설 듣기 · ${clock(it.seconds)}</span>
              </button>
              <button type="button" class="plate-open" data-open-item="${esc(it.key)}">감정 노트</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  /* ── 3. 영상 × 오디오 가이드 구역 탐험 워크벤치 (Accessible Tabs) ── */
  function renderSpaceTabs() {
    const tablist = $('spaceTablist');
    tablist.innerHTML = SPACES.map((sp) => {
      const items = state.items.filter((it) => sp.zones.includes(it.zone));
      const selected = sp.id === state.activeSpaceId;
      return `
        <button
          type="button"
          class="space-tab"
          role="tab"
          id="tab-${esc(sp.id)}"
          aria-selected="${selected}"
          tabindex="${selected ? '0' : '-1'}"
          data-space-id="${esc(sp.id)}"
        >
          <span>${esc(sp.tab)}</span>
          <span class="tab-cnt">${items.length}</span>
        </button>
      `;
    }).join('');

    // 키보드 좌우 화살표 이동 지원 (Modern Web Guidance Tabs 패턴)
    tablist.addEventListener('keydown', (e) => {
      const tabs = [...tablist.querySelectorAll('[role="tab"]')];
      const idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) {
        e.preventDefault();
        tabs[next].focus();
        selectSpace(tabs[next].dataset.spaceId, { scrollTab: true });
      }
    });
  }

  function scrollTabHorizontally(tablist, tab) {
    const listRect = tablist.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    if (tabRect.left < listRect.left) {
      tablist.scrollLeft -= (listRect.left - tabRect.left + 12);
    } else if (tabRect.right > listRect.right) {
      tablist.scrollLeft += (tabRect.right - listRect.right + 12);
    }
  }

  function selectSpace(spaceId, { scrollTab = false } = {}) {
    const sp = SPACES.find((s) => s.id === spaceId) || SPACES[0];
    state.activeSpaceId = sp.id;

    const tablist = $('spaceTablist');
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    tabs.forEach((tab) => {
      const on = tab.dataset.spaceId === sp.id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && scrollTab) scrollTabHorizontally(tablist, tab);
    });

    $('spaceWorkbench').setAttribute('aria-labelledby', `tab-${sp.id}`);
    const items = state.items.filter((it) => sp.zones.includes(it.zone));

    // 비디오 전환
    const v = $('zoneVideo');
    const nextSrc = `${MEDIA_021}${sp.clip}`;
    if (v.getAttribute('data-loaded-src') !== nextSrc) {
      v.poster = `${MEDIA_021}${sp.poster}`;
      v.src = nextSrc;
      v.setAttribute('data-loaded-src', nextSrc);
      if (!prefersReducedMotion()) {
        v.play().catch(() => {});
        updateZoneVideoToggle(false);
      } else {
        updateZoneVideoToggle(true);
      }
    }

    $('wbZoneCode').textContent = sp.code;
    $('wbZoneCount').textContent = `${items.length} ITEMS`;
    $('wbZoneTitle').textContent = sp.title;
    $('wbZoneDesc').textContent = sp.desc;
    $('wbOpenInGuide').dataset.jumpZone = sp.zones[0];

    $('wbItemsList').innerHTML = items.map((it) => {
      const loc = getLocItem(it);
      const srcCount = (it.sources || []).length;
      return `
        <li class="wb-item">
          <img class="wb-item-thumb" src="${esc(photoUrl(it, 0))}" alt="${esc(loc.title)}" loading="lazy" data-open-item="${esc(it.key)}">
          <button type="button" class="wb-item-info" data-open-item="${esc(it.key)}">
            <span class="wb-item-meta mono">
              <span class="wb-item-no">NO.${it.id}</span>
              <span>${clock(it.seconds)}</span>
              ${srcCount ? `<span>출처 ${srcCount}건</span>` : ''}
            </span>
            <span class="wb-item-title">${esc(loc.title)}</span>
            <span class="wb-item-where">${esc(loc.where)}</span>
          </button>
          <button type="button" class="wb-item-play" data-play-key="${esc(it.key)}" aria-label="${esc(loc.title)} 해설 재생">
            <svg class="ic" aria-hidden="true"><use href="#ic-play"/></svg>
          </button>
        </li>
      `;
    }).join('');
    syncPlayStates();
  }

  function updateZoneVideoToggle(paused) {
    $('zoneVideoToggle').setAttribute('aria-pressed', String(paused));
    $('zoneVideoIcon').setAttribute('href', paused ? '#ic-play' : '#ic-pause');
    $('zoneVideoTxt').textContent = paused ? 'PLAY' : 'PAUSE';
  }

  /* ── 4. 추천 오디오 코스 4종 ────────────────────────────────────── */
  function getCourseItems(courseId) {
    const course = COURSES.find((c) => c.id === courseId) || COURSES[3];
    if (!course.keys) return state.items;
    return course.keys.map((k) => state.byKey.get(k)).filter(Boolean);
  }

  function renderCourses() {
    $('courseGrid').innerHTML = COURSES.map((c) => {
      const list = getCourseItems(c.id);
      const mins = Math.max(1, Math.round(list.reduce((sum, it) => sum + (it.seconds || 60), 0) / 60));
      return `
        <button type="button" class="course-card" data-launch-course="${esc(c.id)}">
          <span class="course-card-top mono">
            <span>${esc(c.code)}</span>
            <span>${list.length}편 · 약 ${mins}분</span>
          </span>
          <h4>${esc(c.title)}</h4>
          <p>${esc(c.desc)}</p>
          <span class="course-card-go">이 코스로 가이드 열기 <svg class="ic" aria-hidden="true"><use href="#ic-arrow-r"/></svg></span>
        </button>
      `;
    }).join('');
  }

  /* ── 5. 통합 현장 오디오 가이드 뷰 (#guide) ─────────────────────── */
  function renderGuideControls() {
    $('guideCoursePills').innerHTML = COURSES.map((c) => {
      const list = getCourseItems(c.id);
      const active = state.activeCourseId === c.id;
      return `
        <button type="button" class="course-pill" aria-pressed="${active}" data-course-pill="${esc(c.id)}">
          ${esc(c.title)} (${list.length})
        </button>
      `;
    }).join('');

    const sel = $('guideZoneSelect');
    const prev = sel.value;
    sel.innerHTML = `<option value="">전체 구역 (${state.zones.length}곳)</option>` +
      state.zones.map((z) => {
        const cnt = state.items.filter((i) => i.zone === z).length;
        return `<option value="${esc(z)}">${esc(z)} (${cnt})</option>`;
      }).join('');
    sel.value = state.filterZone || prev || '';
  }

  function getFilteredGuideItems() {
    let list = getCourseItems(state.activeCourseId);
    if (state.filterZone) {
      list = list.filter((it) => it.zone === state.filterZone);
    }
    const q = state.filterQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((it) => {
        const loc = getLocItem(it);
        const hay = `${it.id} ${loc.title} ${loc.label} ${loc.zone} ${loc.where} ${(loc.script || []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      });
    }
    return list;
  }

  function renderGuideGrid() {
    const list = getFilteredGuideItems();
    const hasFilter = state.activeCourseId !== 'all' || !!state.filterZone || !!state.filterQuery.trim();
    $('guideCountLabel').textContent = `${list.length} ITEMS`;
    $('guideResetFilter').hidden = !hasFilter;
    $('guideEmpty').hidden = list.length > 0;

    $('guideGrid').innerHTML = list.map((it) => {
      const loc = getLocItem(it);
      const heard = state.heard.has(it.key);
      const srcCnt = (it.sources || []).length;
      const audioInfo = getAudioInfo(it, state.lang);
      const dur = clock(audioInfo ? audioInfo.seconds : it.seconds);
      return `
        <article class="g-card">
          <div class="g-media" data-open-item="${esc(it.key)}">
            <img src="${esc(photoUrl(it, 0))}" alt="${esc(loc.title)}" loading="lazy">
            <span class="g-no mono">NO.${it.id}</span>
            ${heard ? '<span class="g-heard"><svg class="ic" aria-hidden="true"><use href="#ic-check"/></svg>들음</span>' : ''}
          </div>
          <div class="g-body">
            <span class="g-zone">${esc(loc.zone)}</span>
            <h3 class="g-title" data-open-item="${esc(it.key)}">${esc(loc.title)}</h3>
            <p class="g-where">${esc(loc.where)}</p>
            <div class="g-foot">
              <button type="button" class="plate-play" data-play-key="${esc(it.key)}">
                <svg class="ic" aria-hidden="true"><use href="#ic-play"/></svg>
                <span>${audioInfo ? `재생 · ${dur}` : '글 읽기'}</span>
              </button>
              <div class="g-meta-tags mono">
                ${srcCnt ? `<span>출처 ${srcCnt}</span>` : ''}
                <button type="button" class="plate-open" data-open-item="${esc(it.key)}">상세</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
    syncPlayStates();
  }

  function updateHeardProgress() {
    const total = state.items.length || 56;
    const done = [...state.heard].filter((k) => state.byKey.has(k)).length;
    $('heardSummary').textContent = `${done} / ${total}`;
    $('heardBarFill').style.width = `${Math.round((done / total) * 100)}%`;
  }

  /* ── 6. 학예사 감정 노트 & 상세 모달 (Dossier) ──────────────────── */
  function openDossier(key) {
    const it = state.byKey.get(key);
    if (!it) return;
    state.dossierKey = key;
    const loc = getLocItem(it);

    $('dosNo').textContent = `NO. ${it.id}`;
    $('dosZone').textContent = loc.zone;
    $('dosItemNo').textContent = it.item_no ? `CAT. ${it.item_no}` : '';
    $('dosLabel').textContent = loc.label;
    $('dossierTitle').textContent = loc.title;
    $('dosWhere').textContent = loc.where;
    $('dosLangTxt').textContent = (LANGS.find((l) => l.code === state.lang) || LANGS[0]).short;

    // 사진 뷰어 (원본 소장 사진 ↔ 매장 속 위치 사진)
    const photos = loc.photos || [];
    const renderMainPhoto = (idx) => {
      const p = photos[idx] || photos[0];
      if (!p) return;
      const src = `${ROOT_044}${p.file}`;
      $('dosMainImg').src = src;
      $('dosMainImg').alt = p.note || loc.title;
      $('dosPhotoNote').textContent = p.note || '';
      $('dosZoomBtn').dataset.zoomSrc = src;
      $('dosZoomBtn').dataset.zoomCap = p.note || loc.title;
      $('dosThumbs').querySelectorAll('.dos-thumb').forEach((b, i) => {
        b.classList.toggle('is-on', i === idx);
      });
    };

    $('dosThumbs').innerHTML = photos.map((p, i) => `
      <button type="button" class="dos-thumb ${i === 0 ? 'is-on' : ''}" data-pidx="${i}" aria-label="${esc(p.note || `사진 ${i + 1}`)}">
        <img src="${esc(`${ROOT_044}${p.file}`)}" alt="" loading="lazy">
      </button>
    `).join('');
    $('dosThumbs').querySelectorAll('.dos-thumb').forEach((btn) => {
      btn.addEventListener('click', () => renderMainPhoto(Number(btn.dataset.pidx)));
    });
    renderMainPhoto(0);

    // 오디오 상태
    const audioInfo = getAudioInfo(it, state.lang);
    $('dosPlayBtn').hidden = !audioInfo;
    $('dosAudioDur').textContent = audioInfo ? clock(audioInfo.seconds) : '';
    $('dosAudioLangNote').textContent = audioInfo
      ? `${(LANGS.find((l) => l.code === state.lang) || LANGS[0]).name} 음성 지원`
      : '';
    $('dosNoAudio').hidden = !!audioInfo;
    $('dosDraftNotice').hidden = state.lang === 'ko';

    // 해설 본문
    $('dosScript').innerHTML = (loc.script || []).map((p) => `<p>${esc(p)}</p>`).join('');

    // 큐레이터 질문
    if (loc.after) {
      $('dosAfterBox').hidden = false;
      $('dosAfter').textContent = loc.after;
    } else {
      $('dosAfterBox').hidden = true;
    }

    // 학술 출처
    const sources = it.sources || [];
    if (sources.length) {
      $('dosSourcesBox').hidden = false;
      $('dosSourcesList').innerHTML = sources.map(([label, url]) => `
        <li>
          <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">
            <svg class="ic" aria-hidden="true"><use href="#ic-ext"/></svg>
            <span>${esc(label)}</span>
          </a>
        </li>
      `).join('');
    } else {
      $('dosSourcesBox').hidden = true;
    }

    const dlg = $('dossierDlg');
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    syncPlayStates();
  }

  /* ── 7. 현장 번호 키패드 + 매장 10구역 약도 ─────────────────────── */
  function renderFloorMap(hitZone = '') {
    $('floorMap').innerHTML = state.zones.map((z) => {
      const items = state.items.filter((i) => i.zone === z);
      const ids = items.map((i) => i.id);
      const range = ids.length ? `NO. ${Math.min(...ids)}–${Math.max(...ids)}` : '';
      return `
        <button type="button" class="fm-zone ${z === hitZone ? 'is-hit' : ''}" data-map-zone="${esc(z)}">
          <strong>${esc(z)}</strong>
          <span class="mono">${items.length}편 · ${range}</span>
        </button>
      `;
    }).join('');
  }

  function updatePadUI() {
    const val = state.padVal;
    const disp = $('padDisplay');
    const msg = $('padMsg');
    if (!val) {
      disp.innerHTML = '<span class="pad-ph">번호 입력</span>';
      msg.className = 'pad-msg';
      msg.textContent = '매장 물건 옆 번호(1~56)를 누르면 위치와 해설이 열립니다.';
      renderFloorMap('');
      return;
    }
    disp.textContent = val;
    const it = state.byId.get(Number(val));
    if (it) {
      const loc = getLocItem(it);
      msg.className = 'pad-msg';
      msg.textContent = `[${loc.zone}] ${loc.title}`;
      renderFloorMap(it.zone);
    } else {
      msg.className = 'pad-msg is-err';
      msg.textContent = '해당 번호의 해설이 없습니다. 번호를 다시 확인해 주세요.';
      renderFloorMap('');
    }
  }

  /* ── 8. 14개 언어 전환 ──────────────────────────────────────────── */
  function renderLangGrid() {
    $('langGrid').innerHTML = LANGS.map((l) => `
      <button type="button" class="lang-btn" data-lang-code="${esc(l.code)}" aria-current="${l.code === state.lang ? 'true' : 'false'}">
        <span>${esc(l.name)}</span>
        <span class="lang-audio-tag">${esc(l.audio)}</span>
      </button>
    `).join('');
  }

  async function changeLanguage(code) {
    state.lang = code;
    store.set(STORAGE.lang, code);
    const info = LANGS.find((l) => l.code === code) || LANGS[0];
    $('headerLangCode').textContent = info.short;
    $('guideLangLabel').textContent = info.name;
    $('guideLangNotice').textContent = `${info.name} 선택됨 · ${info.audio}`;

    await loadLangPack(code);
    renderLangGrid();
    renderHighlights();
    selectSpace(state.activeSpaceId);
    renderGuideGrid();
    if (state.dossierKey && $('dossierDlg').open) {
      openDossier(state.dossierKey);
    }
    if (state.currentKey) {
      const cur = state.byKey.get(state.currentKey);
      if (cur) updateMiniPlayer(cur, code);
    }
  }

  /* ── 9. 타임캡슐: 내가 태어난 해의 기록 찾기 ────────────────────── */
  function initTimeCapsule() {
    // 자료: ../assets/items-photo.js (TJ_PHOTO_ITEMS), 사진 주소: ../assets/photo.js (TJPhoto)
    const ITEMS = Array.isArray(window.TJ_PHOTO_ITEMS) ? window.TJ_PHOTO_ITEMS : [];
    const TP = window.TJPhoto || null;
    if (!ITEMS.length) {
      $('capsuleStatus').textContent = '소장품 자료를 불러오지 못했습니다. 화면을 새로고침해 주세요.';
      return;
    }
    // 사진을 못 불러오면 빈칸 대신 분류 이름을 보여 준다
    if (TP) {
      TP.onMissing = (img) => {
        const span = document.createElement('span');
        span.className = 'cap-art-fallback';
        span.textContent = img.alt || '사진 준비 중';
        img.replaceWith(span);
      };
    }

    const CAT = {
      MAP: '고지도',
      BOOK: '고서 · 도서',
      PRINT: '판화 · 포스터 · 인쇄물',
      OBJECT: '근현대 소품 · 기록물',
    };
    const byYear = new Map();
    const seenNo = new Set();   // 같은 소장번호가 자료에 두 번 들어 있는 것이 있다
    ITEMS.forEach((it) => {
      if (!it.yearNum || seenNo.has(it.no)) return;
      seenNo.add(it.no);
      if (!byYear.has(it.yearNum)) byYear.set(it.yearNum, []);
      byYear.get(it.yearNum).push(it);
    });

    // 히스토그램 (1920~2010)
    const histoEl = $('yearHisto');
    let maxCnt = 1;
    for (let y = 1920; y <= 2010; y++) {
      maxCnt = Math.max(maxCnt, (byYear.get(y) || []).length);
    }
    histoEl.innerHTML = Array.from({ length: 91 }, (_, i) => {
      const y = 1920 + i;
      const cnt = (byYear.get(y) || []).length;
      const h = Math.max(8, Math.round((cnt / maxCnt) * 100));
      return `<i data-y="${y}" style="height:${h}%"></i>`;
    }).join('');

    const yearInput = $('yearInput');
    const yearRange = $('yearRange');

    function renderYear(rawY) {
      const y = Math.min(2010, Math.max(1920, Number(rawY) || 1988));
      yearInput.value = y;
      yearRange.value = y;
      histoEl.querySelectorAll('i').forEach((bar) => {
        bar.classList.toggle('is-on', Number(bar.dataset.y) === y);
      });

      let list = (byYear.get(y) || []).slice();
      let near = false;
      if (!list.length) {
        near = true;
        for (let d = 1; d <= 5 && list.length < 4; d++) {
          list.push(...(byYear.get(y - d) || []), ...(byYear.get(y + d) || []));
        }
      }
      // 한국 관련 자료를 앞에 두고, 지도 · 책 · 인쇄물 · 물건이 고루 섞이게 4점을 고른다.
      // 같은 종류를 더 뽑을 때는 만든 사람이나 제목이 다른 것부터 (1988년 올림픽 포스터만 네 장 나오지 않게)
      list.sort((a, b) => (b.kor ? 1 : 0) - (a.kor ? 1 : 0));
      const picks = [];
      const take = (keyOf) => {
        const seen = new Set(picks.map(keyOf));
        list.forEach((it) => {
          if (picks.length >= 4 || picks.includes(it) || seen.has(keyOf(it))) return;
          seen.add(keyOf(it));
          picks.push(it);
        });
      };
      take((it) => it.cat);
      take((it) => String(it.title).slice(0, 24));
      take((it) => it.title);
      take((it) => it.no);

      $('capsuleStatus').textContent = near
        ? `${y}년 자료는 정리 중이어서 가장 가까운 해의 기록 ${picks.length}점을 먼저 보여 드립니다.`
        : list.length > picks.length
          ? `${y}년에 제작·출판된 소장 기록 ${list.length}점 가운데 대표 ${picks.length}점입니다.`
          : `${y}년에 제작·출판된 소장 기록 ${picks.length}점입니다.`;

      $('capsuleGrid').innerHTML = picks.map((it) => {
        const cat = CAT[it.cat] || '아카이브 자료';
        const hasImg = TP && it.img && it.img.length;
        const imgTag = hasImg
          ? TP.tag(it.img[0], { w: 480, alt: it.title, cls: 'cap-img' })
          : `<span class="cap-art-fallback">${esc(cat)}</span>`;
        return `
          <button type="button" class="cap-card" data-cap-no="${esc(it.no)}">
            <div class="cap-art">
              ${imgTag}
              <span class="cap-year-tag mono">${it.yearNum || y}</span>
            </div>
            <div class="cap-body">
              <span class="cap-cat">${esc(cat)}${it.kor ? ' · 한국 관련' : ''}</span>
              <h3 class="cap-title">${esc(it.title)}</h3>
              ${it.maker ? `<span class="cap-maker">${esc(it.maker)}</span>` : ''}
              <span class="cap-more mono">NO. ${esc(it.no)}</span>
            </div>
          </button>
        `;
      }).join('');
    }

    $('capsuleGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cap-no]');
      if (!btn) return;
      const it = ITEMS.find((x) => x.no === btn.dataset.capNo);
      if (!it) return;
      const cat = CAT[it.cat] || '아카이브 자료';
      const hasImg = TP && it.img && it.img.length;
      $('capDlgNo').textContent = `ARCHIVE NO. ${it.no}`;
      $('capDlgBody').innerHTML = `
        ${hasImg ? TP.tag(it.img[0], { w: 800, alt: it.title, cls: 'cap-dlg-img', eager: true }) : ''}
        ${hasImg && it.img.length > 1 ? `<div class="dos-thumbs cap-dlg-thumbs" role="group" aria-label="사진 선택">${it.img.map((id, i) => `
          <button type="button" class="dos-thumb ${i === 0 ? 'is-on' : ''}" data-cap-img="${esc(id)}" aria-label="사진 ${i + 1}">${TP.tag(id, { w: 160, alt: '' })}</button>`).join('')}</div>` : ''}
        <h2 id="capDlgTitle" class="cap-dlg-title">${esc(it.title)}</h2>
        <dl class="cap-dlg-dl">
          <div><dt>제작 연도</dt><dd class="mono">${it.yearNum ? `${it.yearNum}년` : '확인 중'}</dd></div>
          <div><dt>분류</dt><dd>${esc(cat)}</dd></div>
          ${it.maker ? `<div><dt>제작 · 저자</dt><dd>${esc(it.maker)}</dd></div>` : ''}
          ${it.desc ? `<div><dt>자료 설명</dt><dd>${esc(it.desc)}</dd></div>` : ''}
          <div><dt>열람 안내</dt><dd>연희우체국 2층 방문 예약 시 실물 소장 여부와 열람 가능 여부를 안내해 드립니다.</dd></div>
        </dl>
      `;
      $('capsuleDlg').showModal();
    });

    // 팝업 안에서 다른 사진 보기
    $('capDlgBody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cap-img]');
      const big = $('capDlgBody').querySelector('.cap-dlg-img');
      if (!btn || !big) return;
      const alt = big.alt;
      big.outerHTML = TP.tag(btn.dataset.capImg, { w: 800, alt, cls: 'cap-dlg-img', eager: true });
      $('capDlgBody').querySelectorAll('.dos-thumb').forEach((b) => b.classList.toggle('is-on', b === btn));
    });

    yearRange.addEventListener('input', () => renderYear(yearRange.value));
    yearInput.addEventListener('change', () => renderYear(yearInput.value));
    document.querySelectorAll('[data-year-step]').forEach((btn) => {
      btn.addEventListener('click', () => renderYear(Number(yearInput.value) + Number(btn.dataset.yearStep)));
    });
    renderYear(1988);
  }

  /* ── 10. 방문 예약 폼 (로컬 데모 저장) ──────────────────────────── */
  function initBookingForm() {
    const form = $('bookForm');
    const fDate = $('fDate');
    const today = new Date().toISOString().slice(0, 10);
    fDate.min = today;
    fDate.value = today;

    function loadBookings() {
      try { return JSON.parse(store.get(STORAGE.bookings, '[]') || '[]'); } catch { return []; }
    }
    function renderBookings() {
      const list = loadBookings();
      $('savedBookings').hidden = !list.length;
      $('savedBookingList').innerHTML = list.map((b, idx) => `
        <li>
          <span><strong>${esc(b.date)} ${esc(b.time)}</strong> · ${esc(b.name)} (${esc(b.people)}명) · ${esc(b.interest)}</span>
          <button type="button" class="text-link" data-del-booking="${idx}">삭제</button>
        </li>
      `).join('');
    }
    $('savedBookingList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-del-booking]');
      if (!btn) return;
      const list = loadBookings();
      list.splice(Number(btn.dataset.delBooking), 1);
      store.set(STORAGE.bookings, JSON.stringify(list));
      renderBookings();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('fErr');
      const done = $('fDone');
      err.hidden = true;
      done.hidden = true;

      const date = fDate.value;
      const time = $('fTime').value;
      const name = $('fName').value.trim();
      if (!date || !time || !name) {
        err.textContent = '방문 날짜, 희망 시간, 성함(또는 별명)을 모두 입력해 주세요.';
        err.hidden = false;
        return;
      }

      const entry = {
        date,
        time,
        name,
        people: $('fPeople').value,
        interest: $('fInterest').value,
        memo: $('fMemo').value.trim(),
      };
      const list = loadBookings();
      list.unshift(entry);
      store.set(STORAGE.bookings, JSON.stringify(list.slice(0, 6)));
      done.textContent = `${date} ${time} (${name}님) 방문 메모를 저장했습니다. 현장 전화 확인: 02-581-9962`;
      done.hidden = false;
      $('fMemo').value = '';
      renderBookings();
    });

    renderBookings();
  }

  /* ── 글로벌 이벤트 위임 & 초기화 ─────────────────────────────────── */
  function wireGlobalEvents() {
    // 헤더 모드 전환
    $('modeSwitchBtn').addEventListener('click', () => {
      setMode(state.mode === 'guide' ? 'explore' : 'guide');
    });
    $('backToExploreBtn').addEventListener('click', () => setMode('explore'));
    $('heroGuideCta').addEventListener('click', () => setMode('guide'));
    // 현재 페이지의 목차만 모드 전환을 담당한다. 공통 메뉴의 다른 링크는 그대로 이동한다.
    $('siteMenu').addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.hash === '#guide') {
        e.preventDefault();
        setMode('guide');
      } else if (state.mode === 'guide') {
        setMode('explore', { scrollTop: false, updateHash: false });
      }
    });

    // 1분 매장 영상 모달
    $('openTourBtn').addEventListener('click', () => {
      const v = $('tourVideo');
      if (!v.src && v.dataset.src) v.src = v.dataset.src;
      $('tourDlg').showModal();
    });

    // 구역 영상 재생/멈춤
    $('zoneVideoToggle').addEventListener('click', () => {
      const v = $('zoneVideo');
      if (v.paused) { v.play().catch(() => {}); updateZoneVideoToggle(false); }
      else { v.pause(); updateZoneVideoToggle(true); }
    });

    // 워크벤치 "이 구역 오디오 가이드로 듣기"
    $('wbOpenInGuide').addEventListener('click', (e) => {
      const zone = e.currentTarget.dataset.jumpZone || '';
      state.activeCourseId = 'all';
      state.filterZone = zone;
      state.filterQuery = '';
      $('guideSearchInput').value = '';
      renderGuideControls();
      renderGuideGrid();
      setMode('guide');
    });

    // 문서 전체 위임: 재생, Dossier 열기, 탭, 코스 실행
    document.addEventListener('click', (e) => {
      const playBtn = e.target.closest('[data-play-key]');
      if (playBtn) {
        e.stopPropagation();
        playItem(playBtn.dataset.playKey, true);
        return;
      }
      const openBtn = e.target.closest('[data-open-item]');
      if (openBtn) {
        openDossier(openBtn.dataset.openItem);
        return;
      }
      const tabBtn = e.target.closest('[data-space-id]');
      if (tabBtn) {
        selectSpace(tabBtn.dataset.spaceId, { scrollTab: true });
        return;
      }
      const launchCourse = e.target.closest('[data-launch-course]');
      if (launchCourse) {
        state.activeCourseId = launchCourse.dataset.launchCourse;
        state.filterZone = '';
        state.filterQuery = '';
        $('guideSearchInput').value = '';
        renderGuideControls();
        renderGuideGrid();
        setMode('guide');
        return;
      }
      const coursePill = e.target.closest('[data-course-pill]');
      if (coursePill) {
        state.activeCourseId = coursePill.dataset.coursePill;
        renderGuideControls();
        renderGuideGrid();
        return;
      }
      const langBtn = e.target.closest('[data-lang-code]');
      if (langBtn) {
        changeLanguage(langBtn.dataset.langCode);
        $('langDlg').close();
        return;
      }
      const mapZone = e.target.closest('[data-map-zone]');
      if (mapZone) {
        state.activeCourseId = 'all';
        state.filterZone = mapZone.dataset.mapZone;
        state.filterQuery = '';
        $('guideSearchInput').value = '';
        renderGuideControls();
        renderGuideGrid();
        $('keypadDlg').close();
        setMode('guide');
        return;
      }
    });

    // Dossier 모달 내부 버튼
    $('dosPlayBtn').addEventListener('click', () => {
      if (state.dossierKey) playItem(state.dossierKey, true);
    });
    $('dosPrevBtn').addEventListener('click', () => {
      if (!state.dossierKey) return;
      openDossier(getAdjacentKey(state.dossierKey, -1));
    });
    $('dosNextBtn').addEventListener('click', () => {
      if (!state.dossierKey) return;
      openDossier(getAdjacentKey(state.dossierKey, 1));
    });
    $('dosZoomBtn').addEventListener('click', (e) => {
      const src = e.currentTarget.dataset.zoomSrc;
      if (!src) return;
      $('lbImg').src = src;
      $('lbCap').textContent = e.currentTarget.dataset.zoomCap || '';
      $('lightboxDlg').showModal();
    });
    $('dosLangBtn').addEventListener('click', () => $('langDlg').showModal());

    // 키패드 열기 & 입력
    const openKeypad = () => {
      state.padVal = '';
      updatePadUI();
      $('keypadDlg').showModal();
    };
    $('openKeypadHeader').addEventListener('click', openKeypad);
    $('guideKeypadBtn').addEventListener('click', openKeypad);
    $('padGrid').addEventListener('click', (e) => {
      const d = e.target.closest('[data-d]');
      if (d && state.padVal.length < 3) {
        state.padVal += d.dataset.d;
        updatePadUI();
      }
    });
    $('padDel').addEventListener('click', () => {
      state.padVal = state.padVal.slice(0, -1);
      updatePadUI();
    });
    $('padGo').addEventListener('click', () => {
      const it = state.byId.get(Number(state.padVal));
      if (!it) { updatePadUI(); return; }
      $('keypadDlg').close();
      openDossier(it.key);
      playItem(it.key, false);
    });

    // 언어 선택 모달 열기
    $('openLangHeader').addEventListener('click', () => $('langDlg').showModal());
    $('guideLangBtn').addEventListener('click', () => $('langDlg').showModal());

    // 오디오 가이드 검색·필터
    $('guideSearchInput').addEventListener('input', (e) => {
      state.filterQuery = e.target.value;
      renderGuideGrid();
    });
    $('guideZoneSelect').addEventListener('change', (e) => {
      state.filterZone = e.target.value;
      renderGuideGrid();
    });
    const resetFilters = () => {
      state.activeCourseId = 'all';
      state.filterZone = '';
      state.filterQuery = '';
      $('guideSearchInput').value = '';
      renderGuideControls();
      renderGuideGrid();
    };
    $('guideResetFilter').addEventListener('click', resetFilters);
    $('guideEmptyReset').addEventListener('click', resetFilters);
  }

  /* ── Top-Right Font Switcher Layer (Popover + Anchor Fallback) ──── */
  function initFontSwitcher() {
    const btn = $('fontPickerBtn');
    const layer = $('fontLayer');
    const listEl = $('fontOptionList');
    const closeBtn = $('fontLayerClose');
    const labelEl = $('fontTriggerLabel');
    if (!btn || !layer || !listEl) return;

    const params = new URLSearchParams(location.search);
    const paramFont = params.get('font');
    const savedFont = FONT_PRESETS.some((f) => f.id === paramFont)
      ? paramFont
      : store.get(STORAGE.font, DEFAULT_FONT);
    let currentFont = FONT_PRESETS.some((f) => f.id === savedFont) ? savedFont : DEFAULT_FONT;
    let currentScope = store.get(STORAGE.fontScope, 'all') === 'headings' ? 'headings' : 'all';

    function applyFont(fontId, scope) {
      const preset = FONT_PRESETS.find((f) => f.id === fontId) || FONT_PRESETS[0];
      currentFont = preset.id;
      currentScope = scope === 'headings' ? 'headings' : 'all';
      document.documentElement.dataset.font = currentFont;
      document.documentElement.dataset.fontScope = currentScope;
      store.set(STORAGE.font, currentFont);
      store.set(STORAGE.fontScope, currentScope);
      if (labelEl) labelEl.textContent = preset.short;
      listEl.querySelectorAll('.font-opt').forEach((el) => {
        el.setAttribute('aria-pressed', String(el.dataset.fontId === currentFont));
      });
      layer.querySelectorAll('.font-scope-btn').forEach((el) => {
        el.setAttribute('aria-pressed', String(el.dataset.fontScope === currentScope));
      });
    }

    const groups = [
      { key: 'pen', label: 'REFINED PEN · 세련된 펜글씨' },
      { key: 'editorial', label: 'MODERN EDITORIAL · 세련된 현대 서체' },
    ];
    listEl.innerHTML = groups.map((g) => {
      const items = FONT_PRESETS.filter((f) => f.group === g.key).map((f) => `
        <button type="button" class="font-opt" data-font-id="${f.id}" aria-pressed="${f.id === currentFont}">
          <span class="font-opt-top">
            <span class="font-opt-name">${esc(f.name)}</span>
            <span class="font-opt-tag">${esc(f.tag)}</span>
          </span>
          <span class="font-opt-sample" style="font-family:${f.family}, var(--ui-sans)">박물관에서도 보기 힘든 물건</span>
          <span class="font-opt-desc">${esc(f.desc)}</span>
        </button>
      `).join('');
      return `<div class="font-group-label">${g.label}</div>${items}`;
    }).join('');

    listEl.addEventListener('click', (e) => {
      const opt = e.target.closest('.font-opt');
      if (!opt) return;
      applyFont(opt.dataset.fontId, currentScope);
    });

    layer.querySelectorAll('.font-scope-btn').forEach((sBtn) => {
      sBtn.addEventListener('click', () => {
        applyFont(currentFont, sBtn.dataset.fontScope);
      });
    });

    const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
    const supportsAnchor = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('position-area: block-end');

    function positionFallback() {
      if (supportsAnchor) return;
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const w = Math.min(368, vw - 24);
      const left = Math.max(12, Math.min(rect.right - w, vw - w - 12));
      const top = Math.min(rect.bottom + 8, window.innerHeight - 180);
      layer.style.left = `${left}px`;
      layer.style.top = `${top}px`;
    }

    if (supportsPopover) {
      layer.addEventListener('toggle', (e) => {
        const isOpen = e.newState === 'open';
        btn.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) positionFallback();
      });
      if (closeBtn) closeBtn.addEventListener('click', () => layer.hidePopover());
      window.addEventListener('resize', () => {
        if (layer.matches(':popover-open')) positionFallback();
      }, { passive: true });
    } else {
      const toggleManual = (open) => {
        const next = typeof open === 'boolean' ? open : !layer.classList.contains('is-open');
        layer.classList.toggle('is-open', next);
        btn.setAttribute('aria-expanded', String(next));
        if (next) positionFallback();
      };
      btn.addEventListener('click', (e) => { e.stopPropagation(); toggleManual(); });
      if (closeBtn) closeBtn.addEventListener('click', () => toggleManual(false));
      document.addEventListener('click', (e) => {
        if (!layer.contains(e.target) && e.target !== btn) toggleManual(false);
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') toggleManual(false);
      });
    }

    applyFont(currentFont, currentScope);
  }

  // 주소에 #experience 처럼 자리가 적혀 있으면, 카드가 다 채워진 뒤 그 자리로 다시 맞춘다.
  // (카드가 나중에 들어오면서 화면이 밀려, 엉뚱한 곳에 멈추던 것을 막는다)
  function scrollToHashSection() {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav && nav.type !== 'navigate') return;   // 새로고침 · 뒤로 가기는 보던 자리를 그대로 둔다
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!target || !$('exploreView').contains(target)) return;
    let moved = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((ev) => (
      window.addEventListener(ev, () => { moved = true; }, { once: true, passive: true })
    ));
    const go = () => { if (!moved) target.scrollIntoView({ behavior: 'instant', block: 'start' }); };
    go();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    if (document.readyState !== 'complete') window.addEventListener('load', go, { once: true });
  }

  async function boot() {
    initFontSwitcher();
    attachDialogHelpers();
    wireAudioEvents();
    wireGlobalEvents();
    initHeroVideo();
    initTimeCapsule();
    initBookingForm();

    try {
      const res = await fetch(`${ROOT_044}data/items.json`);
      if (!res.ok) throw new Error('items.json load failed');
      const data = await res.json();
      state.items = (data.items || []).slice().sort((a, b) => a.id - b.id);
      state.zones = data.zones || [...new Set(state.items.map((i) => i.zone))];
      state.items.forEach((it) => {
        state.byKey.set(it.key, it);
        state.byId.set(it.id, it);
      });

      if (state.lang !== 'ko') {
        await loadLangPack(state.lang);
      }

      const langInfo = LANGS.find((l) => l.code === state.lang) || LANGS[0];
      $('headerLangCode').textContent = langInfo.short;
      $('guideLangLabel').textContent = langInfo.name;

      renderHeroPreview();
      renderHighlights();
      renderSpaceTabs();
      selectSpace(state.activeSpaceId);
      renderCourses();
      renderGuideControls();
      renderGuideGrid();
      renderLangGrid();
      renderFloorMap();
      updateHeardProgress();

      // URL 해시/파라미터로 오디오 가이드 직행 지원 (?mode=guide 또는 #guide)
      const params = new URLSearchParams(location.search);
      if (params.get('mode') === 'guide' || location.hash.startsWith('#guide')) {
        setMode('guide', { scrollTop: false, updateHash: false });
        const match = location.hash.match(/^#guide\/item\/([^/?#]+)/);
        if (match && state.byKey.has(match[1])) {
          openDossier(match[1]);
        }
      } else {
        scrollToHashSection();
      }
    } catch (err) {
      console.error(err);
      $('highlightsGrid').innerHTML = '<p class="dim">아카이브 데이터를 불러오지 못했습니다. 로컬 서버(http://localhost:5600/web-project/047/)에서 열어 주세요.</p>';
    }
  }

  boot();
})();
