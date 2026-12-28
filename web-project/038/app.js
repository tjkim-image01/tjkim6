/* 038 샘플 — 빈 액자 사진(AI 연출)에 지도 이미지를 끼워 넣는다.
   액자 창 좌표는 resources/manifest.json · 검토 때 잰 값 (픽셀, 원본 크기 기준).
   실물 고해상도 스캔이 오면 MAPS 의 file 만 바꾸면 된다. */
(() => {
  const ART = 'resources/art/';   // 같은 스캔에서 흰 여백만 잘라 낸 사본 (액자 합성용)
  const WEB = 'resources/web/';
  const MAPS = Object.fromEntries((window.TMECCA_MAPS || []).map(m => [m.id, m]));

  // 장면 사진: 원본 크기와 빈 창 (x, y, w, h) — resources/scenes.js (build_web.py 가 manifest 에서 만듦)
  const SCENES = window.SCENES_038 || {};

  const pct = (v, t) => (v / t * 100).toFixed(3) + '%';

  // <div class="scene" data-scene="L-01" data-art="6"> → 사진 + 지도
  function buildScene(el) {
    const id = el.dataset.scene, s = SCENES[id];
    if (!s) return;
    const arts = (el.dataset.art || '').split(',').filter(Boolean).map(Number);
    el.style.aspectRatio = `${s.w} / ${s.h}`;
    const photo = document.createElement('img');
    photo.className = 'scene__photo';
    photo.src = WEB + id + '.webp';
    photo.alt = el.dataset.alt || '';
    photo.loading = el.dataset.eager ? 'eager' : 'lazy';
    photo.decoding = 'async';
    el.prepend(photo);
    s.frames.forEach(([x, y, w, h], i) => {
      const m = MAPS[arts[i]];
      if (!m) return;
      const slot = document.createElement('span');
      slot.className = 'scene__slot';
      Object.assign(slot.style, { left: pct(x, s.w), top: pct(y, s.h), width: pct(w, s.w), height: pct(h, s.h) });
      const art = document.createElement('img');
      art.src = ART + m.file;
      art.alt = `${m.ko} (${m.yearLabel}, ${m.makerEn}) — 영인본 이미지`;
      art.loading = photo.loading;
      art.decoding = 'async';
      slot.append(art);
      el.append(slot);
    });
  }

  const works = window.RENTAL_ART;
  const byCode = new Map(works.map(w => [w.code, w]));
  const selected = new Set();
  const $ = id => document.getElementById(id);
  const imagePath = w => 'resources/rental/' + w.code + '.jpg';

  function buildSignature() {
    $('sigGrid').innerHTML = works.map(w => `
      <button type="button" class="work" data-code="${w.code}" aria-haspopup="dialog">
        <span class="work__stage"><img src="${imagePath(w)}" loading="lazy" alt=""></span>
        <span class="work__cap">
          <span class="work__no">${w.code} &nbsp; / &nbsp; ${w.room}</span>
          <span class="work__latin">${w.title}</span>
          <span class="work__ko">${w.maker} · ${w.year}</span>
          <span class="work__meta">${w.size}</span>
        </span>
      </button>`).join('');
    $('filters').addEventListener('click', e => {
      const tab = e.target.closest('[data-group]');
      if (!tab) return;
      $('filters').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === tab));
      $('sigGrid').querySelectorAll('.work').forEach(b => b.hidden = !b.dataset.code.startsWith(tab.dataset.group));
    });
  }

  function updateSelection() {
    $('askDone').hidden = true;
    $('basket').textContent = '상담 목록 (' + selected.size + ') →';
    $('selected').innerHTML = [...selected].map(code =>
      `<button type="button" data-remove="${code}" aria-label="${code} 상담 목록에서 빼기">${code} · ${byCode.get(code).title} ×</button>`
    ).join('');
    document.querySelectorAll('.work').forEach(b => b.classList.toggle('saved', selected.has(b.dataset.code)));
  }

  function wireDialog() {
    const dlg = $('workDlg');
    let code;
    document.addEventListener('click', e => {
      const card = e.target.closest('.work');
      if (!card) return;
      code = card.dataset.code;
      const w = byCode.get(code);
      dlg.querySelector('.dlg__img').src = imagePath(w);
      dlg.querySelector('.dlg__img').alt = w.title;
      dlg.querySelector('.dlg__latin').textContent = w.code + ' · ' + w.title;
      dlg.querySelector('.dlg__ko').textContent = w.maker + ' · ' + w.year;
      dlg.querySelector('.dlg__meta').textContent = w.size + ' · 추천 공간 ' + w.room + ' · 품번 ' + w.no;
      dlg.querySelector('.dlg__desc').textContent = w.desc;
      $('addWork').textContent = selected.has(code) ? '상담 목록에서 빼기' : '상담 목록에 담기';
      dlg.showModal();
      dlg.scrollTop = 0;
    });
    $('addWork').onclick = () => {
      if (selected.has(code)) selected.delete(code);
      else selected.add(code);
      updateSelection();
      dlg.close();
    };
    $('consultWork').onclick = () => {
      selected.add(code);
      updateSelection();
      dlg.close();
    };
    $('selected').onclick = e => {
      const b = e.target.closest('[data-remove]');
      if (b) { selected.delete(b.dataset.remove); updateSelection(); }
    };
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('.dlg__close')) dlg.close();
    });
  }

  // 공간 탭
  function wireTabs() {
    const tabs = document.querySelectorAll('[role="tab"]');
    tabs.forEach(t => t.addEventListener('click', () => {
      tabs.forEach(x => {
        const on = x === t;
        x.setAttribute('aria-selected', on);
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
    }));
    document.querySelector('[role="tablist"]')?.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const list = [...tabs], i = list.indexOf(document.activeElement);
      const n = list[(i + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
      n.focus(); n.click();
    });
  }

  // 어디에 거나요? — 크기로 작품 최대 3점 고르기, 액자 색 바꾸기
  function wireChooser() {
    const box = document.getElementById('chooser');
    if (!box) return;
    const out = document.getElementById('chooseOut');
    const state = { room: 'living', size: 'm', frame: 'brass' };
    const longSide = w => Math.max(...w.size.match(/[\d.]+/g).map(Number));
    const render = () => {
      box.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', state[b.dataset.k] === b.dataset.v));
      const order = {living:'PSM', study:'PMS', office:'SMP', lobby:'MSP'}[state.room];
      const rank = w => order.indexOf(w.code[0]);
      const pick = works.filter(w => {
        const L = longSide(w);
        return state.size === 's' ? L < 45 : state.size === 'm' ? L >= 45 && L < 75 : L >= 75;
      }).sort((a,b) => rank(a) - rank(b)).slice(0,3);
      const room = box.querySelector('[data-k="room"][aria-pressed="true"]').textContent;
      out.dataset.frame = state.frame;
      out.innerHTML = pick.map(w => `
        <button type="button" class="pick work${selected.has(w.code) ? ' saved' : ''}" data-code="${w.code}" aria-haspopup="dialog">
          <span class="pick__frame"><img src="${imagePath(w)}" alt="" loading="lazy"></span>
          <span class="pick__t">${w.code} · ${w.title}</span>
          <span class="pick__m">${w.year} · ${w.size}</span>
        </button>`).join('') +
        `<p class="pick__note">${room}에 제안하는 작품 ${pick.length}점 · 선택한 액자 색상으로 표시합니다.</p>`;
    };
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      state[b.dataset.k] = b.dataset.v;
      render();
    });
    render();
  }

  // 머리글: 스크롤하면 밝은 바탕 · 모바일 메뉴
  function wireHeader() {
    const hd = document.querySelector('.hd');
    const onScroll = () => hd.classList.toggle('hd--solid', window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const nb = document.getElementById('navBtn');
    nb?.addEventListener('click', () => {
      const open = !hd.classList.contains('hd--open');
      hd.classList.toggle('hd--open', open);
      nb.setAttribute('aria-expanded', open);
    });
    hd.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => {
      hd.classList.remove('hd--open'); nb?.setAttribute('aria-expanded', false);
    }));
  }

  // 메일 전송은 방문자가 내용과 주소를 확인한 뒤 메일 앱에서 한다.
  function wireEnquiry() {
    const form = $('askForm');
    $('businessAsk').onclick = () => {
      if (form.elements.use.value === '개인') form.elements.use.selectedIndex = 0;
      $('askDone').hidden = true;
    };
    form.oninput = () => { $('askDone').hidden = true; };
    form.onsubmit = e => {
      e.preventDefault();
      const info = Object.fromEntries(new FormData(form));
      const list = [...selected].map(code => {
        const w = byCode.get(code);
        return w.code + ' ' + w.title + ' (' + w.no + ')';
      });
      const body = [
        '월간 작품 대여 가능 일정과 견적을 부탁드립니다.', '',
        '신청자  ' + info.name + ' · ' + info.use, '답변받을 곳  ' + info.email,
        '동시 설치 수량  ' + info.scale, '관심 작품', list.join('\n') || '공간에 맞는 추천을 부탁드립니다.',
        '', info.msg
      ].join('\n');
      $('draft').value = body;
      $('sendDraft').href = $('rentalEmail').href + '?subject=' + encodeURIComponent('월간 작품 대여 견적 문의') + '&body=' + encodeURIComponent(body);
      $('copyDraft').textContent = '내용 복사';
      $('askDone').hidden = false;
      $('draft').focus();
    };
    $('copyDraft').onclick = async () => {
      try {
        await navigator.clipboard.writeText($('draft').value);
        $('copyDraft').textContent = '복사했습니다';
      } catch {
        $('draft').select();
        $('copyDraft').textContent = '선택된 내용을 복사해 주세요';
      }
    };
  }

  // 나타나기 (동작 줄이기 설정이면 생략)
  function wireReveal() {
    const els = document.querySelectorAll('.rv');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      els.forEach(e => e.classList.add('rv--in')); return;
    }
    const io = new IntersectionObserver(es => es.forEach(x => {
      if (x.isIntersecting) { x.target.classList.add('rv--in'); io.unobserve(x.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => io.observe(e));
  }

  buildSignature();
  document.querySelectorAll('.scene').forEach(buildScene);
  wireDialog(); wireTabs(); wireChooser(); wireHeader(); wireEnquiry(); wireReveal();
})();
