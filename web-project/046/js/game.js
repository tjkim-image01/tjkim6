const LETTERS = ['A', 'B', 'C', 'D'];

const MODE_ICONS = {
  clue: 'ph-check-circle',
  era: 'ph-clock',
  gaze: 'ph-eye',
};

const RANK_ICONS = [
  'ph-seal-check',
  'ph-compass',
  'ph-magnifying-glass',
  'ph-archive',
  'ph-medal',
];

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickRoundQuestions(questions, modeId, count = 5) {
  const pool = questions.filter((q) => q.mode === modeId);
  return shuffle(pool).slice(0, Math.min(count, pool.length));
}

function getRank(score, ranks) {
  for (const tier of ranks) {
    const aboveMin = score >= tier.minScore;
    const belowMax = tier.maxScore === null || score <= tier.maxScore;
    if (aboveMin && belowMax) return tier;
  }
  return ranks[0];
}

function formatTierRange(tier) {
  if (tier.maxScore === null) return `${tier.minScore}점 이상`;
  return `${tier.minScore}~${tier.maxScore}점`;
}

export function renderGame(root, ctx) {
  const { gameData, progress, saveProgress, escapeHtml, openLightbox } = ctx;
  const modes = gameData.modes || [];
  const ranks = gameData.ranks || [];
  const allQuestions = gameData.questions || [];

  const session = {
    modeId: modes[0]?.id || 'clue',
    round: [],
    idx: 0,
    roundScore: 0,
    sessionTotalScore: 0,
    streak: 0,
    correctCount: 0,
    answered: false,
    selectedChoice: null,
    showHint: false,
    finished: false,
  };

  function startMode(modeId) {
    session.modeId = modeId;
    session.round = pickRoundQuestions(allQuestions, modeId, 5);
    session.idx = 0;
    session.roundScore = 0;
    session.streak = 0;
    session.correctCount = 0;
    session.answered = false;
    session.selectedChoice = null;
    session.showHint = false;
    session.finished = false;
    paint();
  }

  function renderHeader(rank) {
    return `
      <header class="game-head">
        <div>
          <h1>수집가의 눈</h1>
          <p>실제 소장품 사진 속 단서를 읽어 내는 3분 감식 게임</p>
        </div>
        <div class="rank-summary-card" aria-label="수집가 기록 요약">
          <div style="display:flex;align-items:center;gap:0.65rem;">
            <span style="inline-size:36px;block-size:36px;border-radius:50%;background:var(--accent-soft);color:var(--accent-navy);display:grid;place-items:center;font-size:1.15rem;" aria-hidden="true">
              <i class="ph ${RANK_ICONS[(rank.level || 1) - 1] || 'ph-compass'}"></i>
            </span>
            <div>
              <span class="rank-stat-label">현재 등급</span>
              <span class="rank-stat-val">${escapeHtml(rank.title)}</span>
            </div>
          </div>
          <div>
            <span class="rank-stat-label">최고 점수</span>
            <span class="rank-stat-val">${progress.bestScore}점</span>
          </div>
          <div>
            <span class="rank-stat-label">수집한 스탬프</span>
            <span class="rank-stat-val">${progress.solvedIds.length}/${allQuestions.length}</span>
          </div>
        </div>
      </header>
    `;
  }

  function renderModeSelector() {
    return `
      <section class="mode-grid" aria-label="감식 모드 선택">
        ${modes.map((mode) => {
          const active = mode.id === session.modeId;
          const icon = MODE_ICONS[mode.id] || 'ph-sparkle';
          return `
            <button
              type="button"
              class="mode-card ${active ? 'active' : ''}"
              data-mode="${escapeHtml(mode.id)}"
              aria-pressed="${active ? 'true' : 'false'}"
            >
              <div class="mode-card-top">
                <h2>${active ? '● ' : ''}${escapeHtml(mode.title)}</h2>
                <i class="ph${active ? '-fill' : ''} ${icon}" style="font-size:1.25rem;color:${active ? 'var(--accent-navy)' : 'var(--ink-muted)'};" aria-hidden="true"></i>
              </div>
              <p>${escapeHtml(mode.subtitle)} (5문제)</p>
            </button>
          `;
        }).join('')}
      </section>
    `;
  }

  function renderGameplayStage() {
    const q = session.round[session.idx];
    if (!q) {
      return `
        <section class="empty-state" style="margin-block-end:1.5rem;">
          이 모드에 등록된 문제가 없습니다.
        </section>
      `;
    }

    const choicesHtml = q.options.map((opt, i) => {
      const isCorrectOpt = i === q.answer;
      const isSelected = i === session.selectedChoice;
      let cls = 'choice-btn';
      let badge = '';

      if (session.answered) {
        if (isCorrectOpt) {
          cls += ' correct';
          badge = `<span style="margin-inline-start:auto;display:inline-flex;align-items:center;gap:0.25rem;font-size:0.82rem;font-weight:700;"><i class="ph ph-check-circle" aria-hidden="true"></i> 정답</span>`;
        } else if (isSelected) {
          cls += ' wrong';
          badge = `<span style="margin-inline-start:auto;display:inline-flex;align-items:center;gap:0.25rem;font-size:0.82rem;font-weight:700;"><i class="ph ph-x-circle" aria-hidden="true"></i> 오답</span>`;
        }
      }

      return `
        <button
          type="button"
          class="${cls}"
          data-choice="${i}"
          ${session.answered ? 'disabled' : ''}
        >
          <span class="choice-letter">${LETTERS[i] || i + 1}</span>
          <span>${escapeHtml(opt)}</span>
          ${badge}
        </button>
      `;
    }).join('');

    const streakBadge = session.streak >= 2
      ? `<span class="chapter-pill" style="background:var(--accent-soft);border-color:transparent;color:var(--accent-navy);"><i class="ph-fill ph-lightning" aria-hidden="true"></i> 연속 정답 +${session.streak * 20}</span>`
      : '';

    const explainBlock = session.answered
      ? `
        <div class="quiz-explain" role="status" aria-live="polite">
          ${escapeHtml(q.explain)}
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;margin-block-start:auto;">
          <a class="btn btn-secondary btn-sm" href="#/lecture/${encodeURIComponent(q.lectureId)}">
            <i class="ph ph-play-circle" aria-hidden="true"></i>
            관련 강의 ${escapeHtml(q.lectureId)} 보러가기
          </a>
          <button type="button" class="btn btn-primary" data-action="next-question">
            ${session.idx === session.round.length - 1 ? '결과 보기' : '다음 문제'}
            <i class="ph ph-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
      `
      : '';

    return `
      <section class="game-stage" aria-label="감식 문제">
        <div class="game-photo-col">
          <div class="game-photo-frame">
            <img src="${escapeHtml(q.image)}" alt="${escapeHtml(q.itemTitle)}" />
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              data-action="zoom-photo"
              style="position:absolute;inset-block-end:0.75rem;inset-inline-end:0.75rem;box-shadow:0 4px 12px rgba(15,23,42,0.12);"
            >
              <i class="ph ph-magnifying-glass-plus" aria-hidden="true"></i>
              사진 크게 보기
            </button>
          </div>

          <div class="game-photo-actions">
            <span style="min-inline-size:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(q.itemTitle)}">
              ${escapeHtml(q.itemId)} · ${escapeHtml(q.itemTitle)}
            </span>
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              data-action="toggle-hint"
              aria-expanded="${session.showHint ? 'true' : 'false'}"
            >
              <i class="ph ph-lightbulb" aria-hidden="true"></i>
              ${session.showHint ? '힌트 닫기' : '힌트 보기'}
            </button>
          </div>

          ${session.showHint ? `
            <div class="quiz-explain" role="note">
              <strong style="color:var(--accent-navy);">감식 힌트 ·</strong> ${escapeHtml(q.hint)}
            </div>
          ` : ''}
        </div>

        <div class="game-quiz-col">
          <div class="game-meta-row">
            <span class="chapter-pill">문제 ${session.idx + 1} / ${session.round.length}</span>
            <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
              <span class="chapter-pill">점수 ${session.roundScore}점</span>
              ${streakBadge}
            </div>
          </div>

          <h2 class="game-question-text">${escapeHtml(q.prompt)}</h2>

          <div class="choice-list">${choicesHtml}</div>

          ${explainBlock}
        </div>
      </section>
    `;
  }

  function renderCompletionScreen(rank) {
    const currentMode = modes.find((m) => m.id === session.modeId);
    const otherModes = modes.filter((m) => m.id !== session.modeId);

    return `
      <section class="panel-card panel-pad" style="margin-block-end:1.5rem;padding:2rem;" aria-label="라운드 완료">
        <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:1rem;max-inline-size:560px;margin-inline:auto;">
          <span class="chapter-pill" style="background:var(--accent-soft);border-color:transparent;color:var(--accent-navy);">
            <i class="ph-fill ph-seal-check" aria-hidden="true"></i>
            ${escapeHtml(currentMode?.title || '')} 라운드 완료
          </span>

          <h2 style="margin:0;font-size:1.65rem;letter-spacing:-0.02em;">
            감식 결과를 확인하세요
          </h2>

          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0.85rem;inline-size:100%;margin-block:0.5rem;">
            <div class="reflect-box" style="text-align:center;padding:1rem;">
              <span class="rank-stat-label">이번 라운드 점수</span>
              <strong style="font-size:1.35rem;color:var(--accent-navy);">${session.roundScore}점</strong>
            </div>
            <div class="reflect-box" style="text-align:center;padding:1rem;">
              <span class="rank-stat-label">정답률</span>
              <strong style="font-size:1.35rem;color:var(--accent-navy);">${session.correctCount} / ${session.round.length}</strong>
            </div>
            <div class="reflect-box" style="text-align:center;padding:1rem;">
              <span class="rank-stat-label">현재 수집가 등급</span>
              <strong style="font-size:1rem;color:var(--accent-cobalt);">${rank.level}단계 · ${escapeHtml(rank.title)}</strong>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.75rem;margin-block-start:0.25rem;">
            <button type="button" class="btn btn-primary" data-action="replay-mode">
              <i class="ph ph-arrow-counter-clockwise" aria-hidden="true"></i>
              같은 모드 다시 도전
            </button>
            ${otherModes.map((m) => `
              <button type="button" class="btn btn-secondary" data-mode="${escapeHtml(m.id)}">
                <i class="ph ${MODE_ICONS[m.id] || 'ph-arrow-right'}" aria-hidden="true"></i>
                ${escapeHtml(m.title)} 도전하기
              </button>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderRankShelf(rank) {
    return `
      <section class="rank-shelf" aria-label="수집가 스탬프 등급">
        <div class="section-head-row" style="margin-block-end:0;">
          <h2>수집가 스탬프 등급</h2>
          <span>현재 ${rank.level}단계 · ${escapeHtml(rank.title)}</span>
        </div>
        <div class="rank-tier-grid">
          ${ranks.map((tier) => {
            const isCurrent = tier.level === rank.level;
            const icon = RANK_ICONS[(tier.level || 1) - 1] || 'ph-medal';
            return `
              <div class="rank-tier ${isCurrent ? 'current' : ''}">
                <div style="display:flex;align-items:center;gap:0.45rem;margin-block-end:0.35rem;color:${isCurrent ? 'var(--accent-navy)' : 'var(--ink-muted)'};font-size:0.78rem;font-weight:700;">
                  <i class="ph${isCurrent ? '-fill' : ''} ${icon}" style="font-size:1rem;" aria-hidden="true"></i>
                  <span>${isCurrent ? '현재 등급' : `${tier.level}단계`}</span>
                </div>
                <div style="font-weight:700;color:var(--ink-primary);line-height:1.35;margin-block-end:0.25rem;">
                  ${escapeHtml(tier.title)}
                </div>
                <div style="font-size:0.76rem;color:var(--ink-muted);">
                  ${escapeHtml(formatTierRange(tier))}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function bindEvents() {
    root.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        startMode(btn.dataset.mode);
      });
    });

    const zoomBtn = root.querySelector('[data-action="zoom-photo"]');
    if (zoomBtn) {
      zoomBtn.addEventListener('click', () => {
        const q = session.round[session.idx];
        const mode = modes.find((m) => m.id === session.modeId);
        if (!q) return;
        openLightbox({
          title: q.itemTitle,
          subtitle: `${mode?.title || ''} · ${q.itemId}`,
          image: q.image,
          alt: q.itemTitle,
        });
      });
    }

    const hintBtn = root.querySelector('[data-action="toggle-hint"]');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        session.showHint = !session.showHint;
        paint();
      });
    }

    root.querySelectorAll('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (session.answered) return;
        const choiceIdx = Number(btn.dataset.choice);
        const q = session.round[session.idx];
        if (!q) return;

        session.answered = true;
        session.selectedChoice = choiceIdx;

        if (choiceIdx === q.answer) {
          const earned = 100 + (session.streak >= 1 ? 20 : 0);
          session.roundScore += earned;
          session.sessionTotalScore += earned;
          session.streak += 1;
          session.correctCount += 1;

          if (!progress.solvedIds.includes(q.id)) {
            progress.solvedIds.push(q.id);
          }
          progress.bestScore = Math.max(progress.bestScore, session.sessionTotalScore);
          saveProgress();
        } else {
          session.streak = 0;
        }

        paint();
      });
    });

    const nextBtn = root.querySelector('[data-action="next-question"]');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (session.idx + 1 < session.round.length) {
          session.idx += 1;
          session.answered = false;
          session.selectedChoice = null;
          session.showHint = false;
        } else {
          session.finished = true;
        }
        paint();
      });
    }

    const replayBtn = root.querySelector('[data-action="replay-mode"]');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        startMode(session.modeId);
      });
    }
  }

  function paint() {
    const rank = getRank(progress.bestScore, ranks);
    root.innerHTML = `
      <div class="container">
        ${renderHeader(rank)}
        ${renderModeSelector()}
        ${session.finished ? renderCompletionScreen(rank) : renderGameplayStage()}
        ${renderRankShelf(rank)}
      </div>
    `;
    bindEvents();
  }

  startMode(session.modeId);
}
