function isInscriptionParagraph(text) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed || trimmed.length >= 120) return false;
  if (/^\d{4}년$/.test(trimmed)) return true;
  return !/[가-힣]{3,}/.test(trimmed) && /[A-Za-z\u4E00-\u9FFF\u3040-\u30FF]{3,}/.test(trimmed);
}

function formatMultiline(text, escapeHtml) {
  return escapeHtml(text).replaceAll('\n', '<br />');
}

function formatSourceLine(text, escapeHtml) {
  const raw = String(text ?? '');
  const urlRegex = /(https?:\/\/[^\s<>"']+)/g;
  let result = '';
  let lastIndex = 0;

  for (const match of raw.matchAll(urlRegex)) {
    const url = match[0];
    const index = match.index ?? 0;
    result += escapeHtml(raw.slice(lastIndex, index));
    result += `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-cobalt);text-decoration:underline;">${escapeHtml(url)}</a>`;
    lastIndex = index + url.length;
  }

  result += escapeHtml(raw.slice(lastIndex));
  return result;
}

function findPlateMetadata(src, lectureItems, itemsMap) {
  for (const item of lectureItems) {
    const matched = item.images?.find((img) => img.file === src);
    if (matched) return { item, image: matched };
  }
  for (const item of itemsMap.values()) {
    const matched = item.images?.find((img) => img.file === src);
    if (matched) return { item, image: matched };
  }
  return { item: null, image: null };
}

function openItemLightbox(item, openLightbox, escapeHtml) {
  const koreanTitle = item.title?.korean || item.id;
  const originalTitle = item.title?.original || '';
  const subtitle = [item.category, originalTitle, item.id].filter(Boolean).join(' · ');

  const imagesHtml = (item.images || [])
    .map(
      (img) => `
        <figure style="margin:0 0 1rem;">
          <img class="lightbox-img" src="${escapeHtml(img.file)}" alt="${escapeHtml(img.alt || koreanTitle)}" />
          ${img.alt ? `<figcaption style="color:var(--ink-secondary);font-size:0.9rem;">${escapeHtml(img.alt)}</figcaption>` : ''}
        </figure>
      `,
    )
    .join('');

  const factsHtml = item.facts?.length
    ? `
      <dl style="margin:1rem 0 0;padding:1rem 1.15rem;background:var(--bg-subtle);border:1px solid var(--border-hairline);border-radius:var(--radius-control);display:grid;gap:0.65rem;">
        ${item.facts
          .map(
            (fact) => `
              <div>
                <dt style="font-size:0.8rem;font-weight:700;color:var(--accent-cobalt);">${escapeHtml(fact.field)}</dt>
                <dd style="margin:0.15rem 0 0;font-size:0.92rem;color:var(--ink-primary);line-height:1.55;">${escapeHtml(fact.value)}</dd>
              </div>
            `,
          )
          .join('')}
      </dl>
    `
    : '';

  openLightbox({
    title: koreanTitle,
    subtitle,
    html: `${imagesHtml}${factsHtml}`,
  });
}

export function renderLecture(root, lecture, ctx) {
  const {
    catalog,
    itemsMap,
    escapeHtml,
    openLightbox,
    isLectureComplete,
    toggleLectureComplete,
  } = ctx;

  const parts = catalog?.parts || [];
  const allLectures = catalog?.lectures || [];
  const partObj = parts.find((p) => p.id === lecture.part);
  const partDisplay = partObj ? `${partObj.label} · ${partObj.title}` : lecture.part;

  const scenes = Array.isArray(lecture.scenes) ? lecture.scenes : [];
  const resolvedItems = (lecture.items || [])
    .map((id) => itemsMap.get(id))
    .filter(Boolean);

  const hasVideo = Boolean(lecture.hasVideo && lecture.video?.src);
  const done = isLectureComplete(lecture.id);

  const currentIdx = allLectures.findIndex((l) => l.id === lecture.id);
  const prevLecture = currentIdx > 0 ? allLectures[currentIdx - 1] : null;
  const nextLecture = currentIdx >= 0 && currentIdx < allLectures.length - 1 ? allLectures[currentIdx + 1] : null;

  const mediaCardHtml = hasVideo
    ? `
      <div class="panel-card">
        <div class="video-stage">
          <video id="lecture-video" controls preload="metadata" poster="${escapeHtml(lecture.video.poster || lecture.coverImage || '')}" playsinline>
            <source src="${escapeHtml(lecture.video.src)}" type="video/mp4" />
            ${lecture.video.vtt ? `<track kind="subtitles" srclang="ko" label="한국어 자막" src="${escapeHtml(lecture.video.vtt)}" default />` : ''}
          </video>
        </div>
        <div class="video-toolbar">
          <div class="speed-group" role="group" aria-label="재생 배속">
            <span>배속</span>
            <button type="button" class="speed-btn" data-rate="0.75">0.75x</button>
            <button type="button" class="speed-btn active" data-rate="1">1.0x</button>
            <button type="button" class="speed-btn" data-rate="1.25">1.25x</button>
            <button type="button" class="speed-btn" data-rate="1.5">1.5x</button>
          </div>
          ${
            lecture.video.vtt
              ? `<button type="button" class="speed-btn active" id="btn-subtitle-toggle" aria-pressed="true">자막 ON</button>`
              : ''
          }
        </div>
      </div>
    `
    : `
      <div class="panel-card">
        <div class="video-placeholder" id="video-placeholder" role="button" tabindex="0" aria-label="${escapeHtml(lecture.title)} 대표 도판 크게 보기">
          <img src="${escapeHtml(lecture.coverImage || '')}" alt="${escapeHtml(lecture.title)} 대표 도판" />
          <div class="video-placeholder-caption">
            <span>영상 제작 예정 · 현재 읽기 강의 제공</span>
            <span>크게 보기</span>
          </div>
        </div>
      </div>
    `;

  const chaptersCardHtml = `
    <section class="panel-card panel-pad" aria-label="챕터 타임라인">
      <div class="section-head-row">
        <h2>챕터 타임라인</h2>
        <span>${scenes.length}개 챕터</span>
      </div>
      <ul class="chapter-list">
        ${scenes
          .map(
            (sc, idx) => `
              <li>
                <button type="button" class="chapter-btn ${idx === 0 ? 'active' : ''}" data-scene="${sc.n}" data-start="${Number(sc.startSec) || 0}">
                  <span class="chapter-time">${escapeHtml(sc.timeLabel)}</span>
                  <span>${escapeHtml(sc.title)}</span>
                </button>
              </li>
            `,
          )
          .join('')}
      </ul>
    </section>
  `;

  const itemsCardHtml = resolvedItems.length
    ? `
      <section class="panel-card panel-pad" aria-label="이 강의의 소장품">
        <div class="section-head-row">
          <h2>이 강의의 소장품</h2>
          <span>${resolvedItems.length}점</span>
        </div>
        <div class="mini-item-grid">
          ${resolvedItems
            .map((item) => {
              const thumb = item.images?.[0]?.file || '';
              const alt = item.images?.[0]?.alt || item.title?.korean || item.id;
              return `
                <button type="button" class="mini-item-card" data-item-id="${escapeHtml(item.id)}">
                  <div class="mini-item-thumb">
                    <img src="${escapeHtml(thumb)}" alt="${escapeHtml(alt)}" loading="lazy" />
                  </div>
                  <div class="mini-item-info">
                    <strong>${escapeHtml(item.title?.korean || item.id)}</strong>
                    <span>${escapeHtml(item.category || item.id)}</span>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      </section>
    `
    : '';

  const scenesHtml = scenes
    .map((sc, idx) => {
      const proseHtml = (sc.paragraphs || [])
        .map((p) => {
          if (isInscriptionParagraph(p)) {
            return `<div class="inscription-box">${formatMultiline(p, escapeHtml)}</div>`;
          }
          return `<p>${formatMultiline(p, escapeHtml)}</p>`;
        })
        .join('');

      const platesHtml = sc.images?.length
        ? `
          <div class="inline-plates">
            ${sc.images
              .map((imgSrc) => {
                const { item, image } = findPlateMetadata(imgSrc, resolvedItems, itemsMap);
                const alt = image?.alt || item?.title?.korean || `${sc.title} 소장품 도판`;
                return `
                  <button type="button" class="inline-plate-btn" data-plate-src="${escapeHtml(imgSrc)}" data-scene-title="${escapeHtml(sc.title)}">
                    <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(alt)}" loading="lazy" />
                    <div class="inline-plate-cap">
                      <span>소장품 도판 크게 보기</span>
                      <i class="ph ph-magnifying-glass-plus" aria-hidden="true"></i>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        `
        : '';

      return `
        <article class="panel-card scene-card ${idx === 0 ? 'active-scene' : ''}" id="scene-${sc.n}" style="scroll-margin-top:88px;">
          <header class="scene-header">
            <div class="scene-title-wrap">
              <span class="scene-num">SCENE ${String(sc.n).padStart(2, '0')}</span>
              <h2 class="scene-title">${escapeHtml(sc.title)}</h2>
            </div>
            ${
              hasVideo
                ? `<button type="button" class="jump-btn" data-scene="${sc.n}" data-start="${Number(sc.startSec) || 0}"><i class="ph-fill ph-play" aria-hidden="true"></i>${escapeHtml(sc.timeLabel)} 부터 재생</button>`
                : ''
            }
          </header>
          <div class="scene-prose">${proseHtml}</div>
          ${platesHtml}
        </article>
      `;
    })
    .join('');

  const thinkItems = Array.isArray(lecture.think) ? lecture.think : [];
  const practiceItems = Array.isArray(lecture.practice) ? lecture.practice : [];
  const quizItems = Array.isArray(lecture.quiz) ? lecture.quiz : [];

  const reflectAndQuizHtml =
    thinkItems.length || practiceItems.length || quizItems.length
      ? `
        <section class="panel-card panel-pad" aria-label="성찰과 확인 퀴즈">
          ${
            thinkItems.length || practiceItems.length
              ? `
                <div class="reflect-grid">
                  <div class="reflect-box">
                    <h3><i class="ph ph-lightbulb" aria-hidden="true"></i>함께 생각해 볼 질문</h3>
                    <ul>
                      ${thinkItems.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
                    </ul>
                  </div>
                  <div class="reflect-box">
                    <h3><i class="ph ph-pencil-simple" aria-hidden="true"></i>오늘 해 볼 일</h3>
                    <ul>
                      ${practiceItems.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
                    </ul>
                  </div>
                </div>
              `
              : ''
          }
          ${
            quizItems.length
              ? `
                <div class="quiz-block">
                  <div class="section-head-row">
                    <h3>내용 확인 퀴즈</h3>
                    <span>${quizItems.length}문항</span>
                  </div>
                  ${quizItems
                    .map(
                      (q, qIdx) => `
                        <div class="quiz-q" data-q-index="${qIdx}">
                          <p class="quiz-q-title">${qIdx + 1}. ${escapeHtml(q.prompt)}</p>
                          <div class="quiz-opts">
                            ${(q.options || [])
                              .map(
                                (opt, optIdx) => `
                                  <label class="quiz-opt" data-opt-index="${optIdx}">
                                    <input type="radio" name="q-${qIdx}" value="${optIdx}" />
                                    <span>${escapeHtml(opt)}</span>
                                  </label>
                                `,
                              )
                              .join('')}
                          </div>
                          ${q.explain ? `<div class="quiz-explain" hidden>${escapeHtml(q.explain)}</div>` : ''}
                        </div>
                      `,
                    )
                    .join('')}
                  <div style="display:flex;align-items:center;gap:0.85rem;flex-wrap:wrap;margin-block-start:0.5rem;">
                    <button type="button" class="btn btn-primary" id="btn-check-quiz">정답 확인하기</button>
                    <span id="quiz-result-summary" style="font-size:0.9rem;font-weight:600;color:var(--accent-navy);"></span>
                  </div>
                </div>
              `
              : ''
          }
        </section>
      `
      : '';

  const sourcesHtml = lecture.sources?.length
    ? `
      <details class="sources-disclosure">
        <summary>참고 자료 및 출처 (${lecture.sources.length})</summary>
        <ul>
          ${lecture.sources.map((src) => `<li>${formatSourceLine(src, escapeHtml)}</li>`).join('')}
        </ul>
      </details>
    `
    : '';

  const navHtml = `
    <nav class="lecture-nav-row" aria-label="강의 이동">
      <a class="btn btn-secondary" href="#/">
        <i class="ph ph-list" aria-hidden="true"></i>
        목록으로
      </a>
      <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
        ${
          prevLecture
            ? `
              <a class="btn btn-secondary" href="#/lecture/${encodeURIComponent(prevLecture.id)}">
                <i class="ph ph-arrow-left" aria-hidden="true"></i>
                이전: ${escapeHtml(prevLecture.id)} ${escapeHtml(prevLecture.title)}
              </a>
            `
            : ''
        }
        ${
          nextLecture
            ? `
              <a class="btn btn-primary" href="#/lecture/${encodeURIComponent(nextLecture.id)}">
                다음: ${escapeHtml(nextLecture.id)} ${escapeHtml(nextLecture.title)}
                <i class="ph ph-arrow-right" aria-hidden="true"></i>
              </a>
            `
            : ''
        }
      </div>
    </nav>
  `;

  root.innerHTML = `
    <div class="container">
      <div class="breadcrumb-bar">
        <nav class="breadcrumbs" aria-label="현재 위치">
          <a href="#/">홈</a>
          <span aria-hidden="true">/</span>
          <span>${escapeHtml(partDisplay)}</span>
          <span aria-hidden="true">/</span>
          <strong>${escapeHtml(lecture.id)} ${escapeHtml(lecture.title)}</strong>
        </nav>
        <button type="button" class="btn btn-sm ${done ? 'btn-primary' : 'btn-secondary'}" id="btn-complete" aria-pressed="${done ? 'true' : 'false'}">
          <i class="${done ? 'ph-fill ph-check-circle' : 'ph ph-check'}" aria-hidden="true"></i>
          <span>${done ? '학습 완료됨' : '학습 완료 표시'}</span>
        </button>
      </div>

      <div class="lecture-studio">
        <aside class="studio-left" aria-label="강의 영상 및 타임라인">
          ${mediaCardHtml}
          ${chaptersCardHtml}
          ${itemsCardHtml}
        </aside>

        <section class="studio-right" aria-label="강의 본문 읽기">
          <header class="panel-card lecture-header-card">
            <div class="lecture-code-row">
              <span class="code-chip">${escapeHtml(lecture.id)}</span>
              <span class="part-label">${escapeHtml(partDisplay)}</span>
            </div>
            <h1 class="lecture-h1">${escapeHtml(lecture.title)}</h1>
            <p class="lecture-question">“${escapeHtml(lecture.question)}”</p>
          </header>

          ${scenesHtml}
          ${reflectAndQuizHtml}
          ${sourcesHtml}
          ${navHtml}
        </section>
      </div>
    </div>
  `;

  // Completion toggle
  const completeBtn = root.querySelector('#btn-complete');
  if (completeBtn) {
    completeBtn.addEventListener('click', () => {
      const nextDone = toggleLectureComplete(lecture.id);
      completeBtn.className = `btn btn-sm ${nextDone ? 'btn-primary' : 'btn-secondary'}`;
      completeBtn.setAttribute('aria-pressed', nextDone ? 'true' : 'false');
      completeBtn.innerHTML = `
        <i class="${nextDone ? 'ph-fill ph-check-circle' : 'ph ph-check'}" aria-hidden="true"></i>
        <span>${nextDone ? '학습 완료됨' : '학습 완료 표시'}</span>
      `;
    });
  }

  // Active scene sync helper
  let activeSceneN = scenes[0]?.n ?? null;
  const chapterBtns = Array.from(root.querySelectorAll('.chapter-btn'));
  const sceneCards = Array.from(root.querySelectorAll('.scene-card'));

  const setActiveScene = (sceneN) => {
    if (sceneN == null || sceneN === activeSceneN) return;
    activeSceneN = sceneN;
    chapterBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.scene) === sceneN);
    });
    sceneCards.forEach((card) => {
      card.classList.toggle('active-scene', card.id === `scene-${sceneN}`);
    });
  };

  const video = root.querySelector('#lecture-video');

  const jumpToScene = (sceneN, startSec) => {
    setActiveScene(sceneN);
    if (video) {
      video.currentTime = Number(startSec) || 0;
      video.play().catch(() => {});
    }
    const targetCard = root.querySelector(`#scene-${sceneN}`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  chapterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      jumpToScene(Number(btn.dataset.scene), Number(btn.dataset.start));
    });
  });

  root.querySelectorAll('.jump-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      jumpToScene(Number(btn.dataset.scene), Number(btn.dataset.start));
    });
  });

  // Video speed, subtitles & timeupdate sync
  if (video) {
    const speedBtns = Array.from(root.querySelectorAll('.speed-btn[data-rate]'));
    speedBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const rate = Number(btn.dataset.rate) || 1;
        video.playbackRate = rate;
        speedBtns.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    const subBtn = root.querySelector('#btn-subtitle-toggle');
    let subtitlesOn = true;
    const syncTextTrack = () => {
      const track = video.textTracks?.[0];
      if (track) {
        track.mode = subtitlesOn ? 'showing' : 'hidden';
      }
    };

    video.addEventListener('loadedmetadata', syncTextTrack);
    syncTextTrack();

    if (subBtn) {
      subBtn.addEventListener('click', () => {
        subtitlesOn = !subtitlesOn;
        subBtn.classList.toggle('active', subtitlesOn);
        subBtn.setAttribute('aria-pressed', subtitlesOn ? 'true' : 'false');
        subBtn.textContent = subtitlesOn ? '자막 ON' : '자막 OFF';
        syncTextTrack();
      });
    }

    video.addEventListener('timeupdate', () => {
      if (!scenes.length) return;
      const now = video.currentTime;
      let matched = scenes[0];
      for (const sc of scenes) {
        if ((Number(sc.startSec) || 0) <= now) {
          matched = sc;
        }
      }
      if (matched) {
        setActiveScene(matched.n);
      }
    });
  }

  // Video placeholder lightbox
  const placeholder = root.querySelector('#video-placeholder');
  if (placeholder) {
    const openCover = () => {
      openLightbox({
        title: lecture.title,
        subtitle: `${lecture.id} · 대표 도판`,
        image: lecture.coverImage || '',
        alt: `${lecture.id} ${lecture.title}`,
      });
    };
    placeholder.addEventListener('click', openCover);
    placeholder.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCover();
      }
    });
  }

  // Sidebar collection item lightboxes
  root.querySelectorAll('.mini-item-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = itemsMap.get(btn.dataset.itemId);
      if (item) {
        openItemLightbox(item, openLightbox, escapeHtml);
      }
    });
  });

  // Inline plate lightboxes
  root.querySelectorAll('.inline-plate-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = btn.dataset.plateSrc || '';
      const sceneTitle = btn.dataset.sceneTitle || lecture.title;
      const { item, image } = findPlateMetadata(src, resolvedItems, itemsMap);
      openLightbox({
        title: item?.title?.korean || '소장품 도판 크게 보기',
        subtitle: item?.title?.original || `${lecture.id} · ${sceneTitle}`,
        image: src,
        alt: image?.alt || `${sceneTitle} 도판`,
      });
    });
  });

  // Quiz grading
  const checkQuizBtn = root.querySelector('#btn-check-quiz');
  if (checkQuizBtn) {
    checkQuizBtn.addEventListener('click', () => {
      let correctCount = 0;
      const qBlocks = Array.from(root.querySelectorAll('.quiz-q'));

      qBlocks.forEach((qEl) => {
        const qIdx = Number(qEl.dataset.qIndex);
        const qData = quizItems[qIdx];
        if (!qData) return;

        const correctIdx = Number(qData.answer) - 1;
        const checked = qEl.querySelector(`input[name="q-${qIdx}"]:checked`);
        const selectedIdx = checked ? Number(checked.value) : -1;

        qEl.querySelectorAll('.quiz-opt').forEach((optEl) => {
          const optIdx = Number(optEl.dataset.optIndex);
          optEl.classList.remove('correct', 'wrong');
          if (optIdx === correctIdx) {
            optEl.classList.add('correct');
          } else if (optIdx === selectedIdx) {
            optEl.classList.add('wrong');
          }
        });

        if (selectedIdx === correctIdx) {
          correctCount += 1;
        }

        const explainEl = qEl.querySelector('.quiz-explain');
        if (explainEl) {
          explainEl.hidden = false;
        }
      });

      const summaryEl = root.querySelector('#quiz-result-summary');
      if (summaryEl) {
        summaryEl.textContent = `${quizItems.length}문항 중 ${correctCount}문항 정답`;
      }
    });
  }
}
