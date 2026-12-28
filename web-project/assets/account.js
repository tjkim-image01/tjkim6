/* 여러 사이트가 함께 쓰는 회원 기능.
   회원 정보와 주문은 매장 서버의 DB(tools/shop)에 있고, 이 파일은 화면만 맡는다.
   머리 부분에 회원 단추를 넣고, 누르면 로그인 · 회원가입 · 내 문의 창을 연다.
   주문 서버가 없는 곳(GitHub Pages 등)에서는 단추를 넣지 않는다.
   다른 스크립트에서는 window.TJAccount 와 document 의 'tj-account' 이벤트를 쓴다. */
(function () {
  'use strict';
  if (window.TJAccount) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const here = document.currentScript.src;
  const itemURL = (shop, no) => new URL(shop === '008' ? '../008/index.html#/item/' : '../032/index.html#item/', here).href + encodeURIComponent(no);
  const state = { ready: false, available: false, user: null, orders: [] };
  let dialog, button, filled = [];

  async function api(path, body) {
    let response, data;
    try {
      response = await fetch('/__shop/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
      data = await response.json();
    } catch (e) { throw new Error('주문 서버와 연결되지 않았습니다. 잠시 후 다시 시도해 주세요.'); }
    if (!response.ok) throw new Error(data.error || '잠시 후 다시 시도해 주세요.');
    return data;
  }
  async function refresh() {
    try {
      const me = await api('me');
      Object.assign(state, { available: true, user: me.user, orders: me.orders });
    } catch (e) { Object.assign(state, { available: false, user: null, orders: [] }); }
    state.ready = true;
    paint(); fill();
    document.dispatchEvent(new CustomEvent('tj-account', { detail: state }));
    return state;
  }

  // 머리 부분의 회원 단추. 메뉴 단추 바로 앞에 넣는다.
  function paint() {
    if (!state.available) { if (button) button.hidden = true; return; }
    if (!button) {
      const before = document.querySelector('.tjm-btn, #navBtn');
      if (!before) return;
      button = document.createElement('button');
      button.type = 'button'; button.className = 'tja-btn';
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 6 0 0 1 16 0v1"/></svg>';
      button.addEventListener('click', () => open());
      before.before(button);
    }
    button.hidden = false;
    button.classList.toggle('is-in', !!state.user);
    button.title = state.user ? '내 문의' : '로그인';
    button.setAttribute('aria-label', state.user ? state.user.name + ' 님, 내 문의 열기' : '로그인과 회원가입');
  }

  // 로그인하면 신청서의 빈 이름 · 이메일 · 전화 칸을 채우고, 로그아웃하면 채운 값만 지운다.
  function fill() {
    filled.forEach(([el, value]) => { if (el.value === value) el.value = ''; });
    filled = [];
    if (!state.user) return;
    const { name, email, phone } = state.user;
    [['input[autocomplete=name]', name], ['input[autocomplete=email], input[name=contact]', email], ['input[autocomplete=tel]', phone]].forEach(([selector, value]) => {
      if (value) document.querySelectorAll(selector).forEach(el => {
        if (el.closest('.tja') || el.value) return;
        el.value = value; filled.push([el, value]);
      });
    });
  }

  function open(mode) {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'tja'; dialog.setAttribute('aria-labelledby', 'tjaTitle');
      dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('[data-tja-close]')) dialog.close(); });
      document.body.append(dialog);
    }
    draw(state.user ? 'orders' : mode || 'login');
    if (!dialog.open) dialog.showModal();
  }
  function draw(mode) {
    const head = t => `<div class="tja-head"><h2 id="tjaTitle">${t}</h2><button type="button" class="tja-x" data-tja-close aria-label="닫기">×</button></div>`;
    if (mode === 'orders') {
      const u = state.user;
      dialog.innerHTML = `<div class="tja-in">${head('내 문의')}
        <div class="tja-who"><p><b>${esc(u.name)}</b> 님<br>${esc(u.email)}</p><button type="button" class="tja-link" data-out>로그아웃</button></div>
        <p class="tja-err" role="alert"></p>
        ${state.orders.map(o => `<article class="tja-order"><div><b>${esc(o.shopName || '소장품 판매')}</b><strong>${esc(o.status)}</strong></div>
          <small>${esc(o.number)} · ${new Date(o.created).toLocaleDateString('ko-KR')}${o.items.length ? '' : ' · ' + esc((o.extra[0] || [])[1])}</small>
          ${o.channel==='inquiry'?'<p>'+esc(o.note)+'</p>':''}
          <ul>${o.items.map(i => `<li><a href="${esc(itemURL(o.shop, i.no))}">${esc(i.title)}</a><small>${esc(i.no)} · ${esc(i.frame)}</small></li>`).join('')}</ul></article>`).join('')
          || '<p class="tja-note">아직 접수한 문의가 없습니다.</p>'}</div>`;
      dialog.querySelector('[data-out]').onclick = async () => {
        try { await api('logout', {}); await refresh(); dialog.close(); }
        catch (e) { dialog.querySelector('.tja-err').textContent = e.message; }
      };
      dialog.querySelectorAll('.tja-order a').forEach(a => a.addEventListener('click', () => dialog.close()));
      return;
    }
    const signup = mode === 'signup';
    dialog.innerHTML = `<div class="tja-in">${head(signup ? '회원가입' : '로그인')}
      <form method="post">
        ${signup ? '<label>이름<input name="name" autocomplete="name" maxlength="60" required></label>' : ''}
        <label>이메일<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
        <label>비밀번호 <small>10자 이상</small><input name="password" type="password" minlength="10" maxlength="128" autocomplete="${signup ? 'new' : 'current'}-password" required></label>
        ${signup ? `<label>전화번호 <small>선택</small><input name="phone" type="tel" autocomplete="tel" maxlength="30"></label>
        <label class="tja-agree"><input type="checkbox" name="agree" required><span>회원 식별과 문의 내역 관리를 위해 이름, 이메일과 선택한 전화번호를 저장하는 데 동의합니다.</span></label>` : ''}
        <p class="tja-err" role="alert"></p>
        <button class="tja-go">${signup ? '가입하기' : '로그인'}</button>
      </form>
      <p class="tja-note">${signup ? '이미 회원이신가요?' : '아직 회원이 아니신가요?'} <button type="button" class="tja-link" data-swap>${signup ? '로그인' : '회원가입'}</button></p>
      <p class="tja-note">한 번 가입하면 Kim’s Old Prints의 모든 사이트에서 같은 이메일로 로그인할 수 있습니다.</p></div>`;
    dialog.querySelector('[data-swap]').onclick = () => { draw(signup ? 'login' : 'signup'); dialog.querySelector('input').focus(); };
    dialog.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const form = e.target, go = form.querySelector('.tja-go'), error = form.querySelector('.tja-err');
      if (go.disabled) return;
      go.disabled = true; error.textContent = '';
      const body = Object.fromEntries(new FormData(form));
      body.agree = body.agree === 'on';
      try { await api(signup ? 'signup' : 'login', body); await refresh(); dialog.close(); }
      catch (err) { error.textContent = err.message; }
      finally { go.disabled = false; }
    };
  }

  window.TJAccount = { state, api, open, refresh, ready: null };
  const start = () => refresh();
  window.TJAccount.ready = document.readyState === 'loading'
    ? new Promise(done => document.addEventListener('DOMContentLoaded', () => done(start()))) : start();
  // 다른 탭이나 다른 사이트에서 로그인 · 로그아웃하고 돌아왔을 때 맞춘다.
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.ready && !(dialog && dialog.open)) refresh(); });
})();
