import { renderLecture } from './lecture.js';
import { renderGame } from './game.js';
import { renderArchive } from './archive.js';

const STORAGE_KEY = 'tjkim_046_progress_v1';

export const state = {
  catalog: null,
  itemsData: null,
  itemsMap: new Map(),
  gameData: null,
  lectureCache: new Map(),
  activePart: 'all',
  searchQuery: '',
  progress: loadProgress(),
};

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      completedLectures: Array.isArray(parsed.completedLectures) ? parsed.completedLectures : [],
      bestScore: Number(parsed.bestScore) || 0,
      solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds : [],
    };
  } catch {
    return { completedLectures: [], bestScore: 0, solvedIds: [] };
  }
}

export function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
  } catch {
    // Ignore storage quota / private mode errors
  }
  updateHeaderProgress();
}

export function toggleLectureComplete(lectureId) {
  const list = state.progress.completedLectures;
  const idx = list.indexOf(lectureId);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(lectureId);
  saveProgress();
  return idx < 0;
}

export function isLectureComplete(lectureId) {
  return state.progress.completedLectures.includes(lectureId);
}

export function updateHeaderProgress() {
  const el = document.getElementById('progress-count');
  if (!el) return;
  const total = state.catalog?.lectures?.length || 31;
  el.textContent = `${state.progress.completedLectures.length}/${total}`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Native <dialog> lightbox with Safari light-dismiss fallback (Modern Web Guidance)
const lightboxDialog = document.getElementById('lightbox-dialog');
if (lightboxDialog && !('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dlg) => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  lightboxDialog.addEventListener('pointerdown', (e) => {
    pressedOutside = outside(e, lightboxDialog);
  });
  lightboxDialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e, lightboxDialog)) lightboxDialog.close();
  });
}

export function openLightbox({ title, subtitle = '', html = '', image = '', alt = '' }) {
  if (!lightboxDialog) return;
  document.getElementById('lightbox-title').textContent = title || '소장품 확대 보기';
  document.getElementById('lightbox-subtitle').textContent = subtitle || '';
  const body = document.getElementById('lightbox-body');
  if (html) {
    body.innerHTML = html;
  } else {
    body.innerHTML = `
      <img class="lightbox-img" src="${escapeHtml(image)}" alt="${escapeHtml(alt || title)}" />
      ${alt ? `<p style="margin:0;color:var(--ink-secondary);font-size:0.95rem;">${escapeHtml(alt)}</p>` : ''}
    `;
  }
  lightboxDialog.showModal();
}

export async function loadCoreData() {
  if (state.catalog && state.itemsData && state.gameData) return;
  const [catRes, itemsRes, gameRes] = await Promise.all([
    fetch('03-resources/data/catalog.json'),
    fetch('03-resources/data/items.json'),
    fetch('03-resources/data/game.json'),
  ]);
  if (!catRes.ok || !itemsRes.ok || !gameRes.ok) {
    throw new Error('데이터를 불러오지 못했습니다.');
  }
  state.catalog = await catRes.json();
  state.itemsData = await itemsRes.json();
  state.gameData = await gameRes.json();
  state.itemsMap = new Map(state.itemsData.items.map((it) => [it.id, it]));
  updateHeaderProgress();
}

export async function loadLecture(id) {
  if (state.lectureCache.has(id)) return state.lectureCache.get(id);
  const res = await fetch(`03-resources/data/lectures/${encodeURIComponent(id)}.json`);
  if (!res.ok) throw new Error(`강의를 찾을 수 없습니다: ${id}`);
  const data = await res.json();
  state.lectureCache.set(id, data);
  return data;
}

function setActiveNav(key) {
  document.querySelectorAll('.nav-link').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === key);
  });
}

function renderHome(root) {
  setActiveNav('home');
  const { parts, lectures } = state.catalog;
  const featured = lectures.find((l) => l.hasVideo) || lectures[0];
  const videoCount = lectures.filter((l) => l.hasVideo).length;
  const q = state.searchQuery.trim().toLowerCase();

  const filtered = lectures.filter((l) => {
    if (state.activePart === 'video' && !l.hasVideo) return false;
    if (state.activePart !== 'all' && state.activePart !== 'video' && l.part !== state.activePart) return false;
    if (q) {
      const hay = `${l.id} ${l.title} ${l.question}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  const partPills = [
    `<button type="button" class="filter-pill ${state.activePart === 'all' ? 'active' : ''}" data-part="all">전체 ${lectures.length}</button>`,
    ...parts.map((p) => {
      const shortName = p.id === 'appendix' ? '부록' : `${p.label} ${p.title.split(' ').slice(0, 2).join(' ')}`;
      return `<button type="button" class="filter-pill ${state.activePart === p.id ? 'active' : ''}" data-part="${escapeHtml(p.id)}">${escapeHtml(shortName)}</button>`;
    }),
  ].join('');

  const cardsHtml = filtered.length
    ? filtered.map((l) => {
        const done = isLectureComplete(l.id);
        return `
          <a class="episode-card" href="#/lecture/${encodeURIComponent(l.id)}">
            <div class="episode-thumb">
              <img src="${escapeHtml(l.thumb)}" alt="${escapeHtml(l.title)}" loading="lazy" />
              <span class="ep-code-badge">${escapeHtml(l.id)}</span>
              <span class="ep-mode-badge ${l.hasVideo ? 'has-video' : 'read-only'}">
                ${l.hasVideo ? '영상+본문' : '읽기 강의'}
              </span>
              ${done ? '<span class="ep-done-check" title="학습 완료"><i class="ph-fill ph-check"></i></span>' : ''}
            </div>
            <div class="episode-body">
              <h3 class="episode-title">${escapeHtml(l.title)}</h3>
              <p class="episode-question">${escapeHtml(l.question)}</p>
              <div class="episode-foot">
                <span>${l.hasVideo ? `${escapeHtml(l.duration)} 영상` : `읽기 ${escapeHtml(l.duration)}`} · ${l.sceneCount}개 챕터</span>
                <span>소장품 ${l.itemCount}점</span>
              </div>
            </div>
          </a>
        `;
      }).join('')
    : `<div class="empty-state" style="grid-column:1/-1;">검색 조건에 맞는 강의가 없습니다. 다른 키워드나 파트를 선택해 보세요.</div>`;

  root.innerHTML = `
    <div class="container">
      <section class="hero-grid" aria-label="대표 강의 소개">
        <div>
          <div class="hero-badge">TJKIM Collection · 31강 인문학 아카이브</div>
          <h1 class="hero-title">영상으로 만나고,<br />글로 깊이 읽는 수집인문학</h1>
          <p class="hero-sub">고지도, 고서, 역사적 편지 등 실제 소장품을 눈앞에 펼쳐 두고 인간과 문명의 이야기를 탐구하는 31편의 영상·텍스트 강의입니다.</p>
          <div class="hero-ctas">
            <a class="btn btn-primary" href="#/lecture/${encodeURIComponent(featured.id)}">
              <i class="ph-fill ph-play" aria-hidden="true"></i>
              ${escapeHtml(featured.id)} 첫 강의 시작하기
            </a>
            <a class="btn btn-secondary" href="#/game">
              <i class="ph ph-eye" aria-hidden="true"></i>
              수집가 게임 해보기
            </a>
          </div>
        </div>

        <a class="hero-feature-card" href="#/lecture/${encodeURIComponent(featured.id)}">
          <div class="hero-thumb-wrap">
            <img src="${escapeHtml(featured.thumb)}" alt="${escapeHtml(featured.title)} 대표 영상 썸네일" />
            <span class="pill-overlay pill-top-left">EP ${escapeHtml(featured.id)}</span>
            <span class="hero-play-circle" aria-hidden="true"><i class="ph-fill ph-play"></i></span>
            <span class="pill-overlay pill-bottom-right">${escapeHtml(featured.duration)} · 영상 공개</span>
          </div>
          <div class="hero-feature-meta">
            <div>
              <div class="hero-feature-kicker">1부 수집의 마음 · 대표 영상 강의</div>
              <h2 class="hero-feature-name">${escapeHtml(featured.title)}</h2>
            </div>
            <span class="chapter-pill">
              <i class="ph ph-book-open" aria-hidden="true"></i>
              ${featured.sceneCount}개 챕터 연동
            </span>
          </div>
        </a>
      </section>

      <section aria-label="커리큘럼 필터 및 강의 목록">
        <div class="filter-bar">
          <div class="filter-pills">${partPills}</div>
          <button type="button" class="filter-pill ${state.activePart === 'video' ? 'active' : ''}" data-part="video">
            <i class="ph ph-video-camera" aria-hidden="true"></i>
            영상 공개 (${videoCount})
          </button>
        </div>

        <div class="episode-grid">${cardsHtml}</div>
      </section>

      <section class="game-banner" aria-label="수집가 게임 바로가기">
        <div>
          <div class="game-banner-kicker">
            <i class="ph ph-sparkle" aria-hidden="true"></i>
            인터랙티브 아카이브 체험
          </div>
          <h2>수집가 게임 · 수집가의 눈</h2>
          <div class="game-banner-chips">
            <span class="game-banner-chip">단서 읽기</span>
            <span class="game-banner-chip">시대 감별</span>
            <span class="game-banner-chip">시선 가리기</span>
          </div>
        </div>
        <a class="btn btn-white" href="#/game">
          지금 도전하기
          <i class="ph ph-arrow-right" aria-hidden="true"></i>
        </a>
      </section>
    </div>
  `;

  root.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activePart = btn.dataset.part;
      renderHome(root);
    });
  });
}

async function route() {
  const root = document.getElementById('app-root');
  const hash = location.hash || '#/';
  try {
    await loadCoreData();
    if (hash.startsWith('#/lecture/')) {
      const id = decodeURIComponent(hash.slice('#/lecture/'.length).split('?')[0]);
      setActiveNav('home');
      const lecture = await loadLecture(id);
      renderLecture(root, lecture, {
        catalog: state.catalog,
        itemsMap: state.itemsMap,
        escapeHtml,
        openLightbox,
        isLectureComplete,
        toggleLectureComplete,
      });
    } else if (hash.startsWith('#/game')) {
      setActiveNav('game');
      renderGame(root, {
        gameData: state.gameData,
        progress: state.progress,
        saveProgress,
        escapeHtml,
        openLightbox,
      });
    } else if (hash.startsWith('#/archive')) {
      setActiveNav('archive');
      renderArchive(root, {
        items: state.itemsData.items,
        catalog: state.catalog,
        searchQuery: state.searchQuery,
        escapeHtml,
        openLightbox,
      });
    } else {
      renderHome(root);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  } catch (err) {
    root.innerHTML = `
      <div class="container">
        <div class="empty-state">
          <h2 style="margin-top:0;">화면을 불러오지 못했습니다</h2>
          <p>${escapeHtml(err.message)}</p>
          <a class="btn btn-primary" href="#/">홈으로 돌아가기</a>
        </div>
      </div>
    `;
  }
}

const searchInput = document.getElementById('global-search');
if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    const hash = location.hash || '#/';
    if (hash === '#/' || hash === '' || hash.startsWith('#/archive')) {
      route();
    } else if (state.searchQuery.trim()) {
      location.hash = '#/';
    }
  });
}

window.addEventListener('hashchange', route);
route();
