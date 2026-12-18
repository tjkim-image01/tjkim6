const CATEGORIES = ['전체', '지도', '고서', '엽서·사진', '삐라·문서', '미술·생활품'];

let activeCategory = '전체';

function matchesSearch(item, query) {
  if (!query) return true;
  const factsText = (item.facts || [])
    .map((f) => `${f.field || ''} ${f.value || ''}`)
    .join(' ');
  const haystack = [
    item.id,
    item.category,
    item.title?.korean,
    item.title?.original,
    factsText,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

function buildItemLightboxHtml(item, lectureMap, escapeHtml) {
  const images = item.images || [];
  const main = images[0] || { file: '', alt: item.title?.korean || '' };

  const thumbsHtml = images.length > 1
    ? `
      <div style="display:flex;flex-wrap:wrap;gap:0.6rem;margin-block-end:1.15rem;" role="group" aria-label="소장품 사진 선택">
        ${images.map((img, i) => `
          <button
            type="button"
            data-thumb-idx="${i}"
            aria-pressed="${i === 0 ? 'true' : 'false'}"
            style="padding:4px;border-radius:var(--radius-control);overflow:clip;cursor:pointer;inline-size:88px;block-size:66px;background:var(--bg-subtle);border:${i === 0 ? '2px solid var(--accent-navy)' : '1px solid var(--border-hairline)'};"
          >
            <img
              src="${escapeHtml(img.file)}"
              alt="${escapeHtml(img.alt || `${item.title?.korean} 사진 ${i + 1}`)}"
              style="inline-size:100%;block-size:100%;object-fit:contain;"
            />
          </button>
        `).join('')}
      </div>
    `
    : '';

  const factsHtml = (item.facts || []).length
    ? `
      <div class="reflect-box" style="margin-block-end:1.15rem;">
        <h3>
          <i class="ph ph-clipboard-text" aria-hidden="true"></i>
          소장품 서지·관찰 기록
        </h3>
        <dl style="margin:0;display:grid;gap:0.65rem;">
          ${item.facts.map((fact) => `
            <div style="display:grid;grid-template-columns:minmax(90px,130px) minmax(0,1fr);gap:0.75rem;font-size:0.9rem;border-block-start:1px solid var(--border-hairline);padding-block-start:0.55rem;">
              <dt style="font-weight:700;color:var(--accent-navy);">${escapeHtml(fact.field)}</dt>
              <dd style="margin:0;color:var(--ink-secondary);word-break:break-word;">${escapeHtml(fact.value)}</dd>
            </div>
          `).join('')}
        </dl>
      </div>
    `
    : '';

  const usedIn = (item.usedIn || []).filter(Boolean);
  const lecturesHtml = usedIn.length
    ? `
      <div>
        <div style="font-size:0.875rem;font-weight:700;color:var(--ink-primary);margin-block-end:0.55rem;">
          이 소장품이 등장하는 강의
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          ${usedIn.map((lectureId) => {
            const lecture = lectureMap.get(lectureId);
            const label = lecture ? `${lecture.id} · ${lecture.title}` : lectureId;
            return `
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-lecture-id="${escapeHtml(lectureId)}"
              >
                <i class="ph ph-play-circle" aria-hidden="true"></i>
                ${escapeHtml(label)}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `
    : '';

  return `
    <div>
      <img
        id="archive-lb-main-img"
        class="lightbox-img"
        src="${escapeHtml(main.file)}"
        alt="${escapeHtml(main.alt || item.title?.korean || '')}"
      />
      <p id="archive-lb-caption" style="margin:0 0 1rem;color:var(--ink-secondary);font-size:0.92rem;">
        ${escapeHtml(main.alt || '')}
      </p>
      ${thumbsHtml}
      ${factsHtml}
      ${lecturesHtml}
    </div>
  `;
}

export function renderArchive(root, ctx) {
  const { items = [], catalog, searchQuery = '', escapeHtml, openLightbox } = ctx;
  const lectureMap = new Map((catalog?.lectures || []).map((l) => [l.id, l]));
  const itemsById = new Map(items.map((it) => [it.id, it]));

  const counts = new Map([['전체', items.length]]);
  for (const item of items) {
    counts.set(item.category, (counts.get(item.category) || 0) + 1);
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();

  function openItemDetail(item) {
    const html = buildItemLightboxHtml(item, lectureMap, escapeHtml);
    const subtitleParts = [item.category, item.id];
    if (item.title?.original) subtitleParts.push(item.title.original);

    openLightbox({
      title: item.title?.korean || item.id,
      subtitle: subtitleParts.join(' · '),
      html,
    });

    const body = document.getElementById('lightbox-body');
    if (!body) return;

    const mainImg = body.querySelector('#archive-lb-main-img');
    const caption = body.querySelector('#archive-lb-caption');
    const thumbBtns = body.querySelectorAll('[data-thumb-idx]');

    thumbBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.thumbIdx);
        const target = item.images?.[idx];
        if (!target || !mainImg) return;

        mainImg.src = target.file;
        mainImg.alt = target.alt || item.title?.korean || '';
        if (caption) caption.textContent = target.alt || '';

        thumbBtns.forEach((b) => {
          const isCurrent = b === btn;
          b.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
          b.style.border = isCurrent
            ? '2px solid var(--accent-navy)'
            : '1px solid var(--border-hairline)';
        });
      });
    });

    body.querySelectorAll('[data-lecture-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lectureId = btn.dataset.lectureId;
        document.getElementById('lightbox-dialog')?.close();
        location.hash = `#/lecture/${encodeURIComponent(lectureId)}`;
      });
    });
  }

  function paint() {
    const filtered = items.filter((item) => {
      if (activeCategory !== '전체' && item.category !== activeCategory) return false;
      return matchesSearch(item, normalizedQuery);
    });

    const pillsHtml = CATEGORIES.map((cat) => {
      const count = counts.get(cat) || 0;
      const isActive = cat === activeCategory;
      return `
        <button
          type="button"
          class="filter-pill ${isActive ? 'active' : ''}"
          data-category="${escapeHtml(cat)}"
        >
          ${escapeHtml(cat)} ${count}
        </button>
      `;
    }).join('');

    const cardsHtml = filtered.length
      ? filtered.map((item) => {
          const thumb = item.images?.[0];
          const photoCount = item.images?.length || 0;
          return `
            <button type="button" class="archive-card" data-item-id="${escapeHtml(item.id)}">
              <div class="archive-thumb">
                <img
                  src="${escapeHtml(thumb?.file || '')}"
                  alt="${escapeHtml(thumb?.alt || item.title?.korean || item.id)}"
                  loading="lazy"
                />
                ${photoCount > 1 ? `<span class="archive-photo-badge">사진 ${photoCount}장</span>` : ''}
              </div>
              <div class="archive-body">
                <span class="archive-cat">${escapeHtml(item.category)}</span>
                <div class="archive-name" title="${escapeHtml(item.title?.korean || item.id)}">${escapeHtml(item.title?.korean || item.id)}</div>
                <div class="archive-id">${escapeHtml(item.id)}</div>
              </div>
            </button>
          `;
        }).join('')
      : `
        <div class="empty-state" style="grid-column:1/-1;">
          조건에 맞는 소장품이 없습니다. 다른 분류나 검색어를 입력해 보세요.
        </div>
      `;

    const summaryLabel = normalizedQuery
      ? `검색 결과 ${filtered.length}점`
      : `표시 중 ${filtered.length}점`;

    root.innerHTML = `
      <div class="container">
        <header class="game-head">
          <div>
            <h1>소장품 도감</h1>
            <p>티제이 김 컬렉션의 실제 소장품 ${items.length}점을 주제별로 살펴보세요.</p>
          </div>
        </header>

        <section aria-label="소장품 분류 및 목록">
          <div class="filter-bar">
            <div class="filter-pills">${pillsHtml}</div>
            <span style="font-size:0.875rem;color:var(--ink-muted);font-weight:600;">
              ${escapeHtml(summaryLabel)}
            </span>
          </div>

          <div class="archive-grid">${cardsHtml}</div>
        </section>
      </div>
    `;

    root.querySelectorAll('[data-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.category;
        paint();
      });
    });

    root.querySelectorAll('.archive-card[data-item-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const item = itemsById.get(card.dataset.itemId);
        if (item) openItemDetail(item);
      });
    });
  }

  paint();
}
