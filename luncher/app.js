/* tjkim6 기획안 런처. 목록은 docs.js (build.py 가 만듦) 에서 읽는다.
   주소: #/  한눈에 · #/overview 개요 · #/g/company 묶음 · #/001/page|doc|design|files
   왼쪽 목록은 '묶어 보기'(2단, 기본) 와 '번호순' 두 가지. 묶음은 build.py 의 GROUPS. */
(() => {
  const L = window.LAUNCHER;
  const $ = (s, el = document) => el.querySelector(s);
  const main = $('#main');
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  if (!L) {
    main.innerHTML = `<div class="wrap"><div class="empty">docs.js 가 없어요. 터미널에서 <code>python3 build.py</code> 를 돌리거나 <b>start.command</b> 를 더블클릭하세요.</div></div>`;
    return;
  }

  const plans = L.plans;
  const byN = Object.fromEntries(plans.map(p => [p.n, p]));
  let device = localStorage.getItem('lun.device') || 'desktop';

  /* ── 묶음 (2단 보기) ── */
  const groups = L.groups || [];
  const groupOf = {};                       // 번호 → { g, label }
  groups.forEach(g => g.members.forEach(m => { groupOf[m.n] = { g, label: m.label }; }));
  const byG = Object.fromEntries(groups.map(g => [g.id, g]));
  let mode = localStorage.getItem('lun.mode') || '2';     // 기본: 묶어 보기
  const opened = JSON.parse(localStorage.getItem('lun.open') || '{}');

  // 목록 순서: 묶음은 첫 번호 자리에 한 번만
  function entries() {
    if (mode !== '2') return plans.map(p => ({ p }));
    const out = [], done = new Set();
    plans.forEach(p => {
      const gi = groupOf[p.n];
      if (!gi) { out.push({ p }); return; }
      if (done.has(gi.g.id) || gi.g.last) return;
      done.add(gi.g.id);
      out.push({ g: gi.g });
    });
    groups.filter(g => g.last && g.members.length).forEach(g => out.push({ g }));   // 기타는 맨 아래
    return out;
  }

  /* ── 왼쪽 목록 ── */
  const navItem = (p, label) => `
    <a href="#/${p.n}/page" data-nav="${p.n}" style="--c:${p.color}" class="${label ? 'sub' : ''}">
      <span class="dot"></span><span class="n">${p.n}</span><span class="t">${esc(label || p.title)}</span>
      <span class="st ${p.page ? '' : 'wip'}">${p.page ? '' : '제작 중'}</span>
    </a>`;
  function renderNav() {
    $('#navPlans').innerHTML = entries().map(e => {
      if (e.p) return navItem(e.p);
      const g = e.g, open = opened[g.id] !== false;
      return `
      <div class="grp ${open ? 'open' : ''}" data-g="${g.id}">
        <div class="grp__head" style="--c:${g.color}">
          <button type="button" class="grp__tog" aria-label="펼치기/접기" aria-expanded="${open}">▸</button>
          <a href="#/g/${g.id}" data-nav="g:${g.id}"><span class="dot"></span><span class="t">${esc(g.title)}</span><span class="cnt">${g.members.length}안</span></a>
        </div>
        <div class="grp__kids">${g.members.map(m => navItem(byN[m.n], m.label)).join('')}</div>
      </div>`;
    }).join('');
    $('#navPlans').querySelectorAll('.grp__tog').forEach(b => b.onclick = () => {
      const box = b.closest('.grp'), id = box.dataset.g, open = !box.classList.contains('open');
      box.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
      opened[id] = open; localStorage.setItem('lun.open', JSON.stringify(opened));
    });
    document.querySelectorAll('#mode button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    markNav();
  }
  document.querySelectorAll('#mode button').forEach(b => b.onclick = () => {
    mode = b.dataset.m; localStorage.setItem('lun.mode', mode); renderNav();
    if (!location.hash || location.hash === '#/' || location.hash === '#') viewHome();
  });
  let navKey = 'home';
  function markNav() {
    document.querySelectorAll('[data-nav]').forEach(el => el.classList.toggle('on', el.dataset.nav === navKey));
    const gi = groupOf[navKey];
    if (gi && mode === '2') {                                   // 묶음 안 기획안을 보면 그 묶음을 펼친다
      const box = document.querySelector(`.grp[data-g="${gi.g.id}"]`);
      if (box && !box.classList.contains('open')) box.classList.add('open');
    }
  }
  renderNav();
  $('#built').textContent = `목록 갱신 ${L.built}`;

  /* ── 마크다운 ── */
  function md(text, base) {
    let html;
    if (window.marked) html = marked.parse(text);
    else html = `<pre style="white-space:pre-wrap">${esc(text)}</pre>`;
    const box = document.createElement('div');
    box.innerHTML = html;
    // 문서 속 상대 링크를 런처 기준 경로로 바꾼다. 다른 기획서로 가는 링크는 런처 안에서 연다.
    box.querySelectorAll('a[href], img[src]').forEach(el => {
      const attr = el.tagName === 'A' ? 'href' : 'src';
      const v = el.getAttribute(attr);
      if (!v || /^(https?:|mailto:|#|data:)/.test(v)) { if (attr === 'href' && /^https?:/.test(v)) el.target = '_blank'; return; }
      const url = new URL(v, new URL(base, location.href)).href;
      const m = decodeURIComponent(url).match(/web-project\/(\d{3})\/(00\.기획서\.md|index\.html)?$/);
      if (attr === 'href' && m && byN[m[1]]) { el.setAttribute('href', `#/${m[1]}/${m[2] === '00.기획서.md' ? 'doc' : 'page'}`); return; }
      if (attr === 'href' && /web-project\/README\.md$/.test(decodeURIComponent(url))) { el.setAttribute('href', '#/overview'); return; }
      el.setAttribute(attr, url);
      if (attr === 'href') el.target = '_blank';
    });
    return box.innerHTML;
  }

  /* ── 카드 ── */
  const thumb = p => p.shots['sample-desktop'] || p.shots['stitch-desktop'] || '';
  const planCard = (p, label) => `
          <article class="card" style="--c:${p.color}">
            <a class="card__shot" href="#/${p.n}/page">
              <span class="ph">${p.page ? '' : '샘플 제작 중'}</span>
              ${thumb(p) ? `<img src="${thumb(p)}" alt="" loading="lazy">` : ''}
              <span class="card__tag">${p.shots['sample-desktop'] ? '샘플 페이지' : p.shots['stitch-desktop'] ? 'Stitch 시안' : '시안 없음'}</span>
            </a>
            <div class="card__body">
              <div class="card__n">기획안 ${p.n}${label ? ` · ${esc(label)}` : ''}</div>
              <h2>${esc(p.title)}</h2>
              <p>${esc(p.who)}</p>
              <div class="btns">
                <a class="btn pri" href="#/${p.n}/page" ${p.page ? '' : 'disabled'}>샘플 보기</a>
                <a class="btn" href="#/${p.n}/doc">기획서</a>
                <a class="btn" href="#/${p.n}/design">시안</a>
                ${p.page ? `<a class="btn" href="${p.page}" target="_blank" title="새 창">↗</a>` : ''}
              </div>
            </div>
          </article>`;
  const groupCard = g => `
          <article class="card card--group" style="--c:${g.color}">
            <div class="gshots">
              ${g.members.map(m => { const p = byN[m.n]; return `
              <a class="gshot" href="#/${p.n}/page" title="${esc(p.n + ' ' + m.label)}">
                ${thumb(p) ? `<img src="${thumb(p)}" alt="" loading="lazy">` : '<span class="ph">시안 없음</span>'}
                <span class="gshot__lab"><b>${p.n}</b> ${esc(m.label)}</span>
              </a>`; }).join('')}
            </div>
            <div class="card__body">
              <div class="card__n">묶음 · ${g.members.length}안 (${g.members.map(m => m.n).join(' · ')})</div>
              <h2>${esc(g.title)}</h2>
              <p>${esc(g.note || '')}</p>
              <div class="btns">
                <a class="btn pri" href="#/g/${g.id}">${g.members.length}안 나란히 보기</a>
                ${g.members.map(m => `<a class="btn" href="#/${m.n}/page">${m.n}</a>`).join('')}
              </div>
            </div>
          </article>`;

  /* ── 화면: 묶음 하나 (여러 안 나란히) ── */
  function viewGroup(g) {
    main.innerHTML = `
      <div class="phead" style="--c:${g.color}">
        <div class="phead__in">
          <div class="phead__top">
            <div class="phead__title">
              <div class="num">묶음 · ${g.members.length}안</div>
              <h1>${esc(g.title)}</h1>
              <p>${esc(g.note || '')}</p>
            </div>
          </div>
          <nav class="tabs">${g.members.map(m => `<a class="tab" href="#/${m.n}/page">${m.n} ${esc(m.label)}</a>`).join('')}</nav>
        </div>
      </div>
      <div class="pbody">
        <div class="gcompare" style="--cols:${Math.min(g.members.length, 4)}">
          ${g.members.map(m => { const p = byN[m.n]; return `
          <div class="gcol" style="--c:${p.color}">
            <div class="gcol__h"><span class="card__n">${p.n}</span><b>${esc(m.label)}</b></div>
            <a class="gcol__img" href="#/${p.n}/page">${thumb(p) ? `<img src="${thumb(p)}" alt="${esc(m.label)}" loading="lazy">` : '<span class="ph">시안 없음</span>'}</a>
            <p>${esc(p.title)} — ${esc(p.who)}</p>
            <div class="btns">
              <a class="btn pri" href="#/${p.n}/page" ${p.page ? '' : 'disabled'}>샘플</a>
              <a class="btn" href="#/${p.n}/doc">기획서</a>
              <a class="btn" href="#/${p.n}/design">시안</a>
              ${p.page ? `<a class="btn" href="${p.page}" target="_blank" title="새 창">↗</a>` : ''}
            </div>
          </div>`; }).join('')}
        </div>
      </div>`;
  }

  /* ── 화면: 한눈에 보기 ── */
  function viewHome() {
    main.innerHTML = `
      <div class="wrap">
        <div class="eyebrow">TJKIM6 · WEB PROJECT</div>
        <h1 class="big">TJKIM COLLECTION<br>웹사이트 기획안 ${plans.length}가지</h1>
        <p class="lead">수집가 TJ Kim 이 가진 것을 알리고 판매·대여·전시로 이어 가기 위한 방향들입니다. 카드를 누르면 샘플 페이지, 기획서, Stitch 시안을 한 화면에서 볼 수 있어요.</p>
        <div class="stats">
          <div><b>9,136점</b><span>엑셀 소장품 (Books · Maps · Others · Prints)</span></div>
          <div><b>3,187점</b><span>한국 관련</span></div>
          <div><b>${plans.filter(p => p.page).length} / ${plans.length}</b><span>샘플 페이지 완성</span></div>
        </div>
        <div class="cards">
          ${entries().map(e => e.g ? groupCard(e.g) : planCard(e.p)).join('')}
        </div>

        <section class="ideas">
          <h3>사진 보기 안내</h3>
          <ol>
            <li><b>사진 6,245점 · 20,888장</b><span>소장품 사진은 구글 드라이브(Old Images26-1016)에 있어요. 샘플은 드라이브 사진 주소를 바로 씁니다.</span></li>
            <li><b>로그인 없이 보여요</b><span>드라이브 사진 주소로 바로 불러옵니다. 인터넷이 안 되거나 사진이 없으면 그 자리가 글자 카드로 바뀝니다.</span></li>
            <li><b>?photos=demo</b><span>샘플 주소 뒤에 붙이면 사진 자리에 영인본 지도를 임시로 넣어 배치만 확인할 수 있어요.</span></li>
          </ol>
        </section>

        <div class="links-row">
          <a class="btn" href="#/overview">전체 개요 문서</a>
          <a class="btn" href="${L.compare}" target="_blank">기획안 비교 페이지 ↗</a>
        </div>
      </div>`;
  }

  /* ── 화면: 개요 문서 ── */
  function viewOverview() {
    main.innerHTML = `<div class="wrap"><div class="doc">${md(L.overview, L.overviewPath)}</div></div>`;
  }

  /* ── 화면: 기획안 하나 ── */
  function viewPlan(p, tab) {
    const i = plans.indexOf(p);
    const prev = plans[i - 1], next = plans[i + 1];
    const pageUrl = p.page && (localStorage.getItem('lun.demo') === '1' ? p.page + '?photos=demo' : p.page);
    const tabs = [
      ['page', '샘플 페이지'],
      ['doc', '기획서'],
      ['design', '디자인 시안', Object.keys(p.shots).length],
      ['files', '파일', p.files.length],
    ];
    main.innerHTML = `
      <div class="phead" style="--c:${p.color}">
        <div class="phead__in">
          <div class="phead__top">
            <div class="phead__title">
              <div class="num">기획안 ${p.n}</div>
              <h1>${esc(p.title)}</h1>
              <p>${esc(p.who)}</p>
            </div>
            <div class="pager">
              ${p.page ? `<a class="btn" href="${pageUrl}" target="_blank">새 창으로 열기 ↗</a>` : ''}
              <a class="btn" href="#/${prev ? prev.n : p.n}/${tab}" ${prev ? '' : 'disabled'} title="이전 기획안">←</a>
              <a class="btn" href="#/${next ? next.n : p.n}/${tab}" ${next ? '' : 'disabled'} title="다음 기획안">→</a>
            </div>
          </div>
          ${groupOf[p.n] ? `<div class="sibs"><a href="#/g/${groupOf[p.n].g.id}">${esc(groupOf[p.n].g.title)}</a>
            ${groupOf[p.n].g.members.map(m => `<a class="sib ${m.n === p.n ? 'on' : ''}" href="#/${m.n}/${tab}">${m.n} ${esc(m.label)}</a>`).join('')}</div>` : ''}
          <nav class="tabs">
            ${tabs.map(([k, t, c]) => `<a class="tab ${k === tab ? 'on' : ''}" href="#/${p.n}/${k}">${t}${c != null ? `<span class="cnt">${c}</span>` : ''}</a>`).join('')}
          </nav>
        </div>
      </div>
      <div class="pbody" id="pbody"></div>`;
    const body = $('#pbody');

    if (tab === 'page') {
      if (!p.page) { body.innerHTML = `<div class="empty">아직 샘플 페이지가 없어요. 만들어지면 <b>start.command</b> 를 다시 켜거나 <code>python3 build.py</code> 를 돌리세요.</div>`; return; }
      body.innerHTML = `
        <div class="viewer-bar">
          <div class="seg" id="seg">
            ${[['desktop', '데스크톱'], ['tablet', '태블릿'], ['mobile', '휴대폰']].map(([k, t]) => `<button data-d="${k}" class="${device === k ? 'on' : ''}">${t}</button>`).join('')}
          </div>
          <button class="btn" id="reload">새로고침</button>
          <label class="btn" title="사진 자리에 영인본 지도를 임시로 넣어 배치를 확인"><input type="checkbox" id="demo" ${localStorage.getItem('lun.demo') === '1' ? 'checked' : ''}> 사진 자리 점검</label>
          <span class="url">${esc(decodeURIComponent(pageUrl.replace('../', '')))}</span>
        </div>
        <div class="stage"><iframe class="frame ${device}" id="frame" src="${pageUrl}" title="${esc(p.title)} 샘플"></iframe></div>`;
      $('#demo').onchange = e => { localStorage.setItem('lun.demo', e.target.checked ? '1' : '0'); viewPlan(p, 'page'); };
      $('#seg').onclick = e => {
        const d = e.target.dataset.d; if (!d) return;
        device = d; localStorage.setItem('lun.device', d);
        $('#frame').className = `frame ${d}`;
        [...$('#seg').children].forEach(b => b.classList.toggle('on', b.dataset.d === d));
      };
      $('#reload').onclick = () => { $('#frame').src = pageUrl + (pageUrl.includes('?') ? '&' : '?') + 't=' + Date.now(); };
    }

    if (tab === 'doc') {
      body.innerHTML = p.doc
        ? `<div class="doc-tools"><a class="btn" href="${p.docPath}" target="_blank">원문 .md 열기 ↗</a></div><div class="doc">${md(p.doc, p.docPath)}</div>`
        : `<div class="empty">기획서가 아직 없어요.</div>`;
    }

    if (tab === 'design') {
      const S = p.shots;
      const box = (k, label, cls = '') => S[k] ? `
        <div class="shot ${cls}">
          <div class="shot__h"><b>${label}</b><a href="${S[k]}" target="_blank">원본 ↗</a></div>
          <div class="shot__img"><img src="${S[k]}" alt="${label}" loading="lazy"></div>
        </div>` : '';
      const html = box('stitch-desktop', 'Google Stitch 시안') + box('sample-desktop', '샘플 페이지 · 데스크톱') +
        box('demo-desktop', '사진 자리 점검 (?photos=demo · 사진은 임시)') + box('sample-mobile', '샘플 페이지 · 휴대폰', 'mobile');
      body.innerHTML = `
        <p class="note">Stitch 시안(001~005)과 실제 데이터로 만든 샘플 화면입니다. 시안 속 글·숫자에는 Stitch 가 지어낸 것이 섞여 있어요.
        소장품 사진은 구글 드라이브 주소로 바로 불러와서 로그인 없이 보여요. 일부 스크린샷은 사진을 막고 찍어서 글자 카드로 나오고, "사진 자리 점검" 화면은 사진 자리에 영인본 지도를 임시로 넣은 것입니다. 그림을 누르면 크게 봅니다.</p>
        ${p.n === '004' && !S['stitch-desktop'] ? '<p class="note">004 의 Stitch 시안은 이미지가 16MB 를 넘어 받지 못했어요. Stitch 웹에서 확인하세요.</p>' : ''}
        ${html ? `<div class="compare">${html}</div>` : '<div class="empty">시안 이미지가 없어요.</div>'}`;
      body.querySelectorAll('.shot__img img').forEach(img => img.onclick = () => zoom(img.src));
    }

    if (tab === 'files') {
      body.innerHTML = `<div class="files">${p.files.map(f => `<a href="${p.folder}/${encodeURIComponent(f)}" target="_blank">📄 ${esc(f)}</a>`).join('')}
        <a href="${p.folder}/design/" target="_blank">📁 design/</a></div>`;
    }
  }

  /* ── 크게 보기 ── */
  const zbox = document.createElement('div');
  zbox.className = 'zoom';
  zbox.onclick = () => zbox.classList.remove('on');
  document.body.appendChild(zbox);
  function zoom(src) { zbox.innerHTML = `<img src="${src}" alt="">`; zbox.classList.add('on'); zbox.scrollTop = 0; }

  /* ── 주소 따라 그리기 ── */
  function route() {
    const [, a, b] = location.hash.split('/');
    let key = 'home';
    if (a === 'overview') { viewOverview(); key = 'overview'; }
    else if (a === 'g' && byG[b]) { viewGroup(byG[b]); key = 'g:' + b; }
    else if (byN[a]) { viewPlan(byN[a], ['page', 'doc', 'design', 'files'].includes(b) ? b : 'page'); key = a; }
    else viewHome();
    navKey = key; markNav();
    $('#side').classList.remove('open');
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();

  // 서버로 열었을 때: 목록(docs.js)을 만든 뒤에 생긴 샘플 페이지·스크린샷도 찾아서 보여 준다
  if (location.protocol.startsWith('http')) {
    const exists = url => fetch(url, { method: 'HEAD', cache: 'no-store' }).then(r => r.ok).catch(() => false);
    Promise.all(plans.map(async p => {
      let changed = false;
      if (!p.page && await exists(p.folder + '/index.html')) { p.page = p.folder + '/index.html'; changed = true; }
      for (const k of ['sample-desktop', 'sample-mobile', 'demo-desktop']) {
        const u = `${p.folder}/design/${k}.png`;
        if (!p.shots[k] && await exists(u)) { p.shots[k] = u; changed = true; }
      }
      return changed;
    })).then(r => {
      if (!r.some(Boolean)) return;
      plans.forEach(p => {
        const st = document.querySelector(`[data-nav="${p.n}"] .st`);
        if (st && p.page) { st.textContent = ''; st.classList.remove('wip'); }
      });
      route();
    });
  }

  $('#menu').onclick = () => $('#side').classList.toggle('open');

  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'Escape') { zbox.classList.remove('on'); return; }
    const k = e.key.toLowerCase();
    const n = /^[0-9]$/.test(e.key) ? plans[e.key === '0' ? 9 : Number(e.key) - 1] : null;
    if (n) { location.hash = `#/${n.n}/page`; return; }
    const cur = location.hash.split('/')[1];
    if (!byN[cur]) return;
    if (e.key === '[' || e.key === ']') {           // 이전 · 다음 기획안 (11번째부터는 숫자 키가 없어서)
      const i = plans.indexOf(byN[cur]) + (e.key === ']' ? 1 : -1);
      const tab = location.hash.split('/')[2] || 'page';
      if (plans[i]) location.hash = `#/${plans[i].n}/${tab}`;
      return;
    }
    const map = { p: 'page', d: 'doc', s: 'design', f: 'files' };
    if (map[k]) location.hash = `#/${cur}/${map[k]}`;
  });
})();
