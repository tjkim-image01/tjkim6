// "고칠 것 적기" 대화창. 5600 서버가 모든 HTML 끝에 붙인다 (파일에는 들어 있지 않다).
// 글을 적으면 지금 보는 화면(주소, 제목, 보고 있는 꼭지, 스크롤 위치, 짚은 곳)이 함께 저장된다.
(function () {
  'use strict'
  if (window.__tjFeedback || document.querySelector('script[data-tj-inquiry]')) return
  window.__tjFeedback = true
  // 런처처럼 다른 화면 안에 띄워진 경우에는 바깥 화면의 대화창 하나만 쓴다
  try { if (window.top !== window && window.top.location.origin === location.origin) return } catch (e) { /* 바깥이 다른 사이트면 그대로 띄운다 */ }

  var API = '/__feedback'
  // 이 파일의 주소에서 사이트의 뿌리를 안다. 이 PC 는 '' , 공개 사이트는 '/tjkim6'
  var me = document.currentScript || document.querySelector('script[data-tj-feedback]')
  var BASE = ''
  try { BASE = new URL(me.src, location.href).pathname.replace(/\/tools\/feedback\/widget\.js$/, '') } catch (e) { /* 뿌리에서 연 것으로 본다 */ }
  var onPc = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && !/[?&]tjfb=remote\b/.test(location.search)
  var FS = 'https://firestore.googleapis.com/v1/projects/tjkim-collection/databases/(default)/documents'
  var DOCS = 'projects/tjkim-collection/databases/(default)/documents/web_feedback/'
  try { var t = onPc ? null : JSON.parse(localStorage.getItem('tjfb.test') || 'null'); if (t && /^http:\/\/127\.0\.0\.1:/.test(t.fs)) { FS = t.fs; DOCS = t.docs } } catch (e) { /* 시험 설정이 없으면 진짜 DB */ }
  var STATUS = { open: '대기', done: '반영함', hold: '보류' }
  var state = { open: false, tab: 'page', items: [], all: [], target: null, key: '', busy: false, picking: null }

  // ── 화면 틀 (다른 화면의 스타일과 섞이지 않게 따로 둔다)
  var host = document.createElement('div')
  host.setAttribute('data-tj-feedback-host', '')
  host.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:0;z-index:2147483000;'
  var root = host.attachShadow({ mode: 'open' })
  root.innerHTML = [
    '<style>',
    ':host{all:initial}',
    '@media print{:host{display:none}}',
    '*{box-sizing:border-box;font-family:Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;letter-spacing:0}',
    '.fab{position:fixed;left:18px;bottom:calc(18px + var(--tj-fab-lift,0px));width:52px;height:52px;border-radius:50%;border:1.5px solid #CDAE7B;background:#13294B;color:#F4EFE6;cursor:pointer;display:grid;place-items:center;box-shadow:0 6px 18px rgba(10,16,28,.32);padding:0}',
    '.fab:hover{background:#0E1626}.fab:focus-visible,.btn:focus-visible,textarea:focus-visible,input:focus-visible,.tab:focus-visible,.link:focus-visible{outline:2px solid #B08D57;outline-offset:2px}',
    '.fab svg{width:24px;height:24px}',
    '.badge{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#C8452D;color:#fff;font-size:12px;font-weight:700;line-height:20px;text-align:center}',
    '.panel{position:fixed;left:18px;bottom:calc(82px + var(--tj-fab-lift,0px));width:372px;max-width:calc(100vw - 24px);max-height:min(680px,calc(100vh - 100px - var(--tj-fab-lift,0px)));background:#FAF7F0;color:#141414;border:1px solid #D9D0BF;border-radius:14px;box-shadow:0 18px 48px rgba(10,16,28,.34);display:flex;flex-direction:column;overflow:hidden;font-size:15px;line-height:1.5}',
    '.fab[hidden],.panel[hidden],.badge[hidden],.pickbar[hidden],.picked[hidden],.note[hidden]{display:none}',
    '.head{background:#13294B;color:#F4EFE6;padding:12px 14px;display:flex;align-items:flex-start;gap:10px}.head div{min-width:0}',
    '.head b{font-size:16px;font-weight:700;display:block}.head span{font-size:12.5px;color:#CDAE7B;display:block;word-break:break-all}',
    '.x{margin-left:auto;background:none;border:0;color:#F4EFE6;font-size:22px;line-height:1;cursor:pointer;padding:2px 6px;border-radius:6px}',
    '.write{padding:12px 14px;border-bottom:1px solid #D9D0BF;display:grid;grid-template-columns:minmax(0,1fr);gap:8px}',
    '.where{font-size:13px;color:#3F3B36;background:#EAE3D6;border-radius:8px;padding:7px 10px}',
    '.where i{font-style:normal;color:#7A5C2E;font-weight:700;margin-right:6px}',
    '.picked{font-size:13px;background:#fff;border:1px dashed #B08D57;border-radius:8px;padding:7px 10px;display:flex;gap:8px;align-items:flex-start}',
    '.picked span{flex:1;min-width:0;word-break:break-all}',
    'textarea{width:100%;min-height:84px;resize:vertical;border:1px solid #BFB5A1;border-radius:8px;padding:9px 10px;font-size:15px;line-height:1.5;background:#fff;color:#141414}',
    '.row{display:flex;gap:8px;align-items:center;min-width:0}',
    'input{flex:1 1 0;width:0;min-width:0;border:1px solid #D9D0BF;border-radius:8px;padding:7px 9px;font-size:13px;background:#fff;color:#141414}',
    '.btn{border:1px solid #13294B;background:#13294B;color:#F4EFE6;border-radius:8px;padding:8px 14px;font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap}',
    '.btn.ghost{background:#fff;color:#13294B}.btn:disabled{opacity:.5;cursor:default}',
    '.link{background:none;border:0;color:#7A5C2E;font-size:13px;text-decoration:underline;cursor:pointer;padding:0;text-align:left}',
    '.note{font-size:13px;color:#A8361F}',
    '.tabs{display:flex;border-bottom:1px solid #D9D0BF;background:#F4EFE6}',
    '.tab{flex:1;border:0;background:none;padding:9px 6px;font-size:14px;color:#6B6459;cursor:pointer;border-bottom:2px solid transparent}',
    '.tab[aria-selected="true"]{color:#13294B;font-weight:700;border-bottom-color:#B08D57}',
    '.list{overflow:auto;padding:6px 14px 12px;flex:1;min-height:70px}',
    '.item{padding:10px 0;border-bottom:1px solid #E6DECE}.item:last-child{border-bottom:0}',
    '.meta{font-size:12px;color:#6B6459;display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.st{font-size:11.5px;font-weight:700;border-radius:999px;padding:1px 8px;background:#EAE3D6;color:#3F3B36}',
    '.st.open{background:#C8452D;color:#fff}.st.done{background:#13294B;color:#F4EFE6}',
    '.txt{white-space:pre-wrap;word-break:break-word;margin:4px 0 2px}',
    '.at{font-size:12.5px;color:#7A5C2E;word-break:break-all}',
    '.reply{margin-top:6px;font-size:13.5px;background:#EAE3D6;border-left:3px solid #B08D57;padding:6px 9px;border-radius:0 6px 6px 0;white-space:pre-wrap;word-break:break-word}',
    '.only{font-size:12.5px;color:#6B6459;padding:8px 14px 0}.only[hidden]{display:none}',
    '.empty{color:#6B6459;font-size:14px;padding:16px 0;text-align:center}',
    '.pickbar{position:fixed;left:50%;top:14px;transform:translateX(-50%);background:#13294B;color:#F4EFE6;border:1px solid #CDAE7B;border-radius:999px;padding:8px 10px 8px 16px;font-size:14px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(10,16,28,.35);max-width:calc(100vw - 24px)}',
    '.pickbar button{border:0;border-radius:999px;background:#F4EFE6;color:#13294B;font-size:13px;font-weight:700;padding:4px 12px;cursor:pointer}',
    '@media (max-width:520px){.panel{left:8px;right:8px;width:auto;bottom:calc(76px + var(--tj-fab-lift,0px));max-height:calc(100vh - 92px - var(--tj-fab-lift,0px))}.fab{left:12px;bottom:calc(12px + var(--tj-fab-lift,0px))}}',
    '</style>',
    '<button class="fab" type="button" aria-label="고칠 것 적기" aria-expanded="false">',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.6A8 8 0 1 1 21 12Z"/><path d="M8.5 10.5h7M8.5 14h4.5"/></svg>',
    '<span class="badge" hidden></span></button>',
    '<div class="pickbar" hidden><span>짚을 곳을 누르세요</span><button type="button" data-a="pick-cancel">그만두기</button></div>',
    '<section class="panel" role="dialog" aria-label="고칠 것 적기" hidden>',
    '<div class="head"><div><b>고칠 것 적기</b><span data-r="page"></span></div><button class="x" type="button" aria-label="닫기" data-a="close">×</button></div>',
    '<div class="write">',
    '<div class="where"><i>보고 있는 곳</i><span data-r="where"></span></div>',
    '<div class="picked" hidden><span data-r="picked"></span><button class="link" type="button" data-a="unpick">지우기</button></div>',
    '<textarea data-r="text" placeholder="예: 이 사진을 더 크게 보여 주세요. 이 문장은 빼 주세요." aria-label="고칠 것"></textarea>',
    '<div class="row"><button class="btn ghost" type="button" data-a="pick">화면에서 짚기</button><input data-r="name" placeholder="이름 (안 적어도 됩니다)" aria-label="이름" maxlength="40"><button class="btn" type="button" data-a="send">적어 두기</button></div>',
    '<div class="note" data-r="note" hidden></div>',
    '</div>',
    '<div class="tabs" role="tablist"><button class="tab" type="button" role="tab" data-tab="page" aria-selected="true">이 화면</button><button class="tab" type="button" role="tab" data-tab="all" aria-selected="false">전체</button></div>',
    '<div class="only">이름과 글, 답변은 링크를 연 누구나 볼 수 있습니다.</div>',
    '<div class="list" data-r="list"></div>',
    '</section>',
  ].join('')
  var $ = function (s) { return root.querySelector(s) }
  var fab = $('.fab'), panel = $('.panel'), badge = $('.badge'), pickbar = $('.pickbar')
  var el = { page: $('[data-r=page]'), where: $('[data-r=where]'), picked: $('[data-r=picked]'), pickedBox: $('.picked'), text: $('[data-r=text]'), name: $('[data-r=name]'), note: $('[data-r=note]'), list: $('[data-r=list]') }

  // ── 지금 보는 화면 읽기
  var tidy = function (s) { return String(s || '').replace(/\s+/g, ' ').trim() }
  function targetWin() {
    var best = null, area = 0, frames = document.querySelectorAll('iframe')
    for (var i = 0; i < frames.length; i++) {
      var r = frames[i].getBoundingClientRect()
      var a = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0))
      if (a < innerWidth * innerHeight * 0.25) continue
      try {
        var w = frames[i].contentWindow
        if (!w || w.location.origin !== location.origin || !w.document.body) continue
        if (a > area) { area = a; best = w }
      } catch (e) { /* 다른 사이트 화면은 읽지 않는다 */ }
    }
    return best || window
  }
  function pathOf(w) {
    var p = w.location.pathname
    try { p = decodeURIComponent(p) } catch (e) { /* 그대로 쓴다 */ }
    if (BASE && p.indexOf(BASE + '/') === 0) p = p.slice(BASE.length)   // 어디서 적든 같은 화면은 같은 주소로 남긴다
    return p.charAt(p.length - 1) === '/' ? p + 'index.html' : p
  }
  var planOf = function (p) { var m = /\/web-project\/(\d{3})\//.exec(p); return m ? m[1] : '' }
  var keyOf = function (w) { return pathOf(w) }
  function mine(node) { return node === host || (node && node.getAttribute && node.hasAttribute('data-tj-feedback-box')) }

  function readWhere(w) {
    var d = w.document, vh = w.innerHeight
    var hs = [].slice.call(d.querySelectorAll('h1,h2,h3,h4')).filter(function (h) { var r = h.getBoundingClientRect(); return r.width > 0 && r.height > 0 && tidy(h.innerText) })
    var center = null
    try { center = [].slice.call(d.elementsFromPoint(w.innerWidth / 2, vh / 2)).filter(function (e) { return !mine(e) })[0] || null } catch (e) { /* 없으면 비워 둔다 */ }
    var cur = null, top = -Infinity
    // 화면 가운데 요소를 감싼 가장 작은 묶음에서 제목을 찾는다 (그 요소보다 앞선 마지막 제목, 없으면 묶음의 첫 제목)
    for (var a = center; a && a !== d.body && a !== d.documentElement && !cur; a = a.parentElement) {
      var inside = hs.filter(function (h) { return a.contains(h) })
      if (!inside.length) continue
      inside.forEach(function (h) { if (h === center || h.contains(center) || (h.compareDocumentPosition(center) & 4)) cur = h })
      if (!cur) cur = inside[0]
    }
    if (!cur) hs.forEach(function (h) { var y = h.getBoundingClientRect().top; if (y <= vh * 0.4 && y > top) { top = y; cur = h } })
    if (!cur) cur = hs.filter(function (h) { var y = h.getBoundingClientRect().top; return y >= 0 && y < vh })[0] || null
    var trail = []
    if (cur) {
      var level = Number(cur.tagName.charAt(1)), i = hs.indexOf(cur)
      trail.unshift(tidy(cur.innerText).slice(0, 120))
      for (var k = i - 1; k >= 0 && level > 1; k--) {
        var lv = Number(hs[k].tagName.charAt(1))
        if (lv < level) { trail.unshift(tidy(hs[k].innerText).slice(0, 120)); level = lv }
      }
    }
    var sec = center && center.closest ? center.closest('[id]') : null
    var docH = Math.max(d.documentElement.scrollHeight, d.body ? d.body.scrollHeight : 0)
    var max = Math.max(1, docH - vh)
    return {
      where: {
        heading: cur ? tidy(cur.innerText).slice(0, 200) : '',
        heading_id: cur ? (cur.id || (cur.closest('[id]') || {}).id || '') : '',
        trail: trail,
        section_id: sec && !/^(root|app|__next)$/.test(sec.id) ? sec.id : '',
        visible_text: center ? tidy(center.innerText || center.alt || '').slice(0, 160) : '',
      },
      view: { scroll_y: Math.round(w.scrollY), scroll_pct: Math.round(Math.min(1, Math.max(0, w.scrollY / max)) * 100), viewport_w: w.innerWidth, viewport_h: vh, doc_h: docH, device: w.innerWidth <= 640 ? 'phone' : 'pc' },
    }
  }
  function whereText(c) {
    var p = []
    if (c.where.trail && c.where.trail.length) p.push(c.where.trail.join(' › '))
    else if (c.where.heading) p.push(c.where.heading)
    else if (c.where.visible_text) p.push('"' + c.where.visible_text.slice(0, 40) + '"')
    p.push('위에서 ' + c.view.scroll_pct + '%')
    if (c.view.device === 'phone') p.push('휴대폰 너비')
    return p.join(' · ')
  }

  // ── 화면에서 짚기
  function cssPath(node) {
    var parts = [], e = node, body = node.ownerDocument.body
    while (e && e.nodeType === 1 && e !== body && parts.length < 6) {
      if (e.id && /^[A-Za-z][\w-]*$/.test(e.id)) { parts.unshift('#' + e.id); break }
      var s = e.tagName.toLowerCase()
      var cls = [].slice.call(e.classList).filter(function (c) { return /^[A-Za-z][\w-]*$/.test(c) }).slice(0, 2)
      if (cls.length) s += '.' + cls.join('.')
      var same = e.parentElement ? [].slice.call(e.parentElement.children).filter(function (x) { return x.tagName === e.tagName }) : []
      if (same.length > 1) s += ':nth-of-type(' + (same.indexOf(e) + 1) + ')'
      parts.unshift(s)
      e = e.parentElement
    }
    return parts.join(' > ')
  }
  function describe(node, w) {
    var r = node.getBoundingClientRect(), src = node.currentSrc || node.src || ''
    try { if (src) { var u = new URL(src, w.location.href); src = u.origin === w.location.origin ? u.pathname : u.href } } catch (e) { /* 그대로 쓴다 */ }
    return {
      selector: cssPath(node), tag: node.tagName.toLowerCase(),
      text: tidy(node.innerText || node.alt || node.getAttribute('aria-label') || node.getAttribute('title') || ((node.closest('figure,li,article,a,section') || {}).innerText) || '').slice(0, 200),
      src: String(src).slice(0, 500),
      rect: { x: Math.round(r.left + w.scrollX), y: Math.round(r.top + w.scrollY), w: Math.round(r.width), h: Math.round(r.height) },
    }
  }
  var KIND = { img: '사진', video: '영상', picture: '사진', svg: '그림', canvas: '그림', a: '링크', button: '버튼', h1: '제목', h2: '제목', h3: '제목', h4: '제목', p: '문단', li: '항목' }
  var targetText = function (t) { return '짚은 곳: ' + (KIND[t.tag] ? KIND[t.tag] + ' ' : '') + (t.text ? '"' + t.text.slice(0, 60) + '"' : t.src ? t.src.split('/').pop().slice(0, 40) : '<' + t.tag + '>') }
  function stopPick() {
    var p = state.picking
    if (!p) return
    p.doc.removeEventListener('mousemove', p.move, true)
    p.doc.removeEventListener('click', p.click, true)
    p.doc.removeEventListener('keydown', p.key, true)
    document.removeEventListener('keydown', p.key, true)
    if (p.box.parentNode) p.box.parentNode.removeChild(p.box)
    state.picking = null
    pickbar.hidden = true
    panel.hidden = false
    fab.hidden = false
  }
  function startPick() {
    var w = targetWin(), d = w.document
    var box = d.createElement('div')
    box.setAttribute('data-tj-feedback-box', '')
    box.style.cssText = 'position:fixed;z-index:2147482999;pointer-events:none;border:2px solid #C8452D;background:rgba(200,69,45,.12);border-radius:4px;left:0;top:0;width:0;height:0;'
    d.body.appendChild(box)
    var p = {
      doc: d, box: box,
      move: function (e) {
        if (mine(e.target)) return
        var r = e.target.getBoundingClientRect()
        box.style.left = r.left + 'px'; box.style.top = r.top + 'px'; box.style.width = r.width + 'px'; box.style.height = r.height + 'px'
      },
      click: function (e) {
        if (mine(e.target)) return
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation()
        state.target = describe(e.target, w)
        stopPick()
        paintTarget()
        el.text.focus()
      },
      key: function (e) { if (e.key === 'Escape') { e.preventDefault(); stopPick() } },
    }
    state.picking = p
    d.addEventListener('mousemove', p.move, true)
    d.addEventListener('click', p.click, true)
    d.addEventListener('keydown', p.key, true)
    if (d !== document) document.addEventListener('keydown', p.key, true)
    panel.hidden = true
    fab.hidden = true
    pickbar.hidden = false
  }
  function paintTarget() {
    el.pickedBox.hidden = !state.target
    el.picked.textContent = state.target ? targetText(state.target) : ''
  }
  function flash(w, t) {
    var node = null
    try { node = w.document.querySelector(t.selector) } catch (e) { /* 못 찾으면 자리만 옮긴다 */ }
    if (!node) return false
    node.scrollIntoView({ block: 'center', behavior: 'smooth' })
    var old = node.style.outline, off = node.style.outlineOffset
    node.style.outline = '3px solid #C8452D'; node.style.outlineOffset = '3px'
    setTimeout(function () { node.style.outline = old; node.style.outlineOffset = off }, 2400)
    return true
  }

  // ── 저장하고 읽기
  // 공개 화면은 원본과 공개용 글을 한 번에 쓰고, 공개용 목록만 읽는다.
  function enc(v) {
    if (v === null || v === undefined) return { nullValue: null }
    if (typeof v === 'string') return { stringValue: v }
    if (typeof v === 'number') return Math.floor(v) === v ? { integerValue: String(v) } : { doubleValue: v }
    if (typeof v === 'boolean') return { booleanValue: v }
    if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } }
    var f = {}
    Object.keys(v).forEach(function (k) { f[k] = enc(v[k]) })
    return { mapValue: { fields: f } }
  }
  function dec(v) {
    if ('stringValue' in v) return v.stringValue
    if ('integerValue' in v) return Number(v.integerValue)
    if ('doubleValue' in v) return v.doubleValue
    if ('booleanValue' in v) return v.booleanValue
    if ('timestampValue' in v) return v.timestampValue
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec)
    if ('mapValue' in v) { var o = {}, f = v.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = dec(f[k]) }); return o }
    return null
  }
  function post(url, body) {
    return fetch(FS + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error(url === ':runQuery' ? '글 목록을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.' : '저장하지 못했습니다. 새로고침 후 다시 시도해 주세요.')
        return j
      })
    })
  }
  var cut = function (v, n) { return String(v || '').slice(0, n) }
  function remoteAdd(b) {
    var a = new Uint8Array(20), id = '', abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    crypto.getRandomValues(a)
    for (var i = 0; i < 20; i++) id += abc.charAt(a[i] % abc.length)
    var w = b.where, t = b.target
    var doc = {
      text: cut(b.text, 4000), author: cut(b.author, 40), site: 'tjkim6', origin: cut(b.origin, 200), plan: cut(b.plan, 3),
      page_path: cut(b.page_path, 400), page_url: cut(b.page_url, 1000), page_title: cut(b.page_title, 200), via: cut(b.via, 20), host_path: cut(b.host_path, 400),
      view: b.view,
      where: { heading: cut(w.heading, 200), heading_id: cut(w.heading_id, 100), trail: (w.trail || []).slice(0, 5).map(function (x) { return cut(x, 110) }), section_id: cut(w.section_id, 100), visible_text: cut(w.visible_text, 200) },
      target: t ? { selector: cut(t.selector, 400), tag: cut(t.tag, 20), text: cut(t.text, 300), src: cut(t.src, 500), rect: t.rect } : null,
      selection: cut(b.selection, 500), ua: cut(navigator.userAgent, 300),
      status: 'open', reply: '', replied_at: null, replied_by: '', changed_files: [],
    }
    var shared = { text: doc.text, author: doc.author, page_path: doc.page_path, status: 'open', reply: '',
      scroll_y: doc.view.scroll_y, scroll_pct: doc.view.scroll_pct }
    function create(name, data, dates) {
      return { update: { name: name, fields: enc(data).mapValue.fields }, currentDocument: { exists: false },
        updateTransforms: dates.map(function (key) { return { fieldPath: key, setToServerValue: 'REQUEST_TIME' } }) }
    }
    return post(':commit', { writes: [
      create(DOCS + id, doc, ['created_at', 'updated_at']),
      create(DOCS.replace(/web_feedback\/$/, 'web_feedback_public/') + id, shared, ['created_at']),
    ] }).then(function () { return { item: doc } })
  }
  function remoteList(page) {
    var query = { from: [{ collectionId: 'web_feedback_public' }] }
    if (page) query.where = { fieldFilter: { field: { fieldPath: 'page_path' }, op: 'EQUAL', value: enc(page) } }
    return post(':runQuery', { structuredQuery: query }).then(function (rows) {
      var items = rows.filter(function (r) { return r.document }).map(function (r) {
        var d = dec({ mapValue: { fields: r.document.fields } })
        d.plan = planOf(d.page_path)
        d.view = { scroll_y: d.scroll_y, scroll_pct: d.scroll_pct }
        d.where = {}
        return d
      }).sort(function (x, y) { return Date.parse(y.created_at) - Date.parse(x.created_at) })
      return { items: items, open_total: items.filter(function (x) { return x.status === 'open' }).length }
    })
  }
  var api = onPc
    ? { list: function (page) { return call('GET', '/list' + (page ? '?page=' + encodeURIComponent(page) : '')) }, add: function (b) { return call('POST', '/add', b) } }
    : { list: remoteList, add: remoteAdd }

  function call(method, url, body) {
    return fetch(API + url, { method: method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || '저장하지 못했습니다'); return j }) })
  }
  function say(msg) { el.note.hidden = !msg; el.note.textContent = msg || '' }
  var loadId = 0
  function load() {
    var key = keyOf(targetWin()), id = ++loadId
    // 닫힌 상태에서는 이 화면의 배지만 갱신한다. 창을 열면 두 탭을 한 번에 갱신한다.
    var full = state.open
    state.key = key
    return api.list(full ? '' : key).then(function (j) {
      if (id !== loadId) return
      if (full) state.all = j.items
      state.items = j.items.filter(function (x) { return x.page_path === key })
      var n = state.items.filter(function (x) { return x.status === 'open' }).length
      badge.hidden = !n
      badge.textContent = n
      root.querySelector('[data-tab=page]').textContent = '이 화면 ' + state.items.length
      if (full) root.querySelector('[data-tab=all]').textContent = '전체 ' + j.items.length + ' (대기 ' + j.open_total + ')'
      if (state.open) paintList()
    }).catch(function () {
      if (id !== loadId) return
      badge.hidden = true
      if (state.open) el.list.textContent = '글 목록을 불러오지 못했습니다. 탭을 눌러 다시 시도해 주세요.'
    })
  }
  function send() {
    var text = el.text.value.trim()
    if (!text || state.busy) { if (!text) { say('고칠 것을 적어 주세요.'); el.text.focus() } return }
    var w = targetWin(), c = readWhere(w), sel = ''
    try { sel = tidy(String(w.getSelection())).slice(0, 500) } catch (e) { /* 없으면 비워 둔다 */ }
    try { localStorage.setItem('tjfb.name', el.name.value.trim()) } catch (e) { /* 저장 못 해도 된다 */ }
    var p = pathOf(w)
    state.busy = true
    say('')
    api.add({
      text: text, author: el.name.value.trim(), origin: location.origin + BASE, plan: planOf(p), page_path: p, page_url: w.location.href, page_title: tidy(w.document.title),
      via: w === window ? '' : 'frame', host_path: w === window ? '' : pathOf(window) + location.hash,
      view: c.view, where: c.where, target: state.target, selection: sel,
    }).then(function (j) {
      el.text.value = ''
      state.target = null
      paintTarget()
      say(j.item.queued ? 'DB에 닿지 않아 이 PC에 보관했습니다. 연결되면 올립니다.' : '')
      state.tab = 'page'
      paintTabs()
      el.list.scrollTop = 0
      return load()
    }).catch(function (e) { say(e.message) }).then(function () { state.busy = false })
  }

  // ── 그리기
  var two = function (n) { return (n < 10 ? '0' : '') + n }
  function when(iso) { var d = new Date(iso); return isNaN(d) ? '' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + two(d.getHours()) + ':' + two(d.getMinutes()) }
  function make(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n }
  function paintList() {
    var rows = state.tab === 'page' ? state.items : state.all
    var scroll = el.list.scrollTop
    el.list.textContent = ''
    if (!rows.length) { el.list.appendChild(make('div', 'empty', state.tab === 'page' ? '이 화면에 적은 글이 아직 없습니다.' : '적은 글이 아직 없습니다.')); return }
    rows.forEach(function (it) {
      var box = make('div', 'item'), meta = make('div', 'meta')
      meta.appendChild(make('span', 'st ' + it.status, it.queued ? '올리기 전' : STATUS[it.status] || it.status))
      meta.appendChild(make('span', '', when(it.created_at) + (it.author ? ' · ' + it.author : '')))
      box.appendChild(meta)
      box.appendChild(make('div', 'txt', it.text))
      var at = make('button', 'link at', (state.tab === 'all' ? (it.plan ? it.plan + ' · ' : '') + it.page_path + ' · ' : '') + whereText(it) + (it.target ? ' · ' + targetText(it.target) : ''))
      at.type = 'button'
      at.title = '적은 자리로 가기'
      at.onclick = function () { go(it) }
      box.appendChild(at)
      if (it.reply) box.appendChild(make('div', 'reply', it.reply))
      el.list.appendChild(box)
    })
    el.list.scrollTop = scroll
  }
  function go(it) {
    var w = targetWin()
    if (keyOf(w) !== it.page_path) {
      // 다른 사람이 적은 경로는 이 사이트 안에서만 이동한다.
      var href = BASE + (it.host_path || it.page_path)
      try { if (!it.host_path && it.page_url) { var u = new URL(it.page_url); href = BASE + it.page_path + u.search + u.hash } } catch (e) { /* 주소만으로 간다 */ }
      if (!/^\/(?![\/\\])/.test(href)) return
      var dest = new URL(href, location.origin)
      if (dest.origin !== location.origin || dest.pathname.indexOf(BASE + '/') !== 0) return
      try { sessionStorage.setItem('tjfb.goto', JSON.stringify(it)) } catch (e) { /* 자리 없이 옮긴다 */ }
      location.href = dest.href
      return
    }
    if (!(it.target && flash(w, it.target))) w.scrollTo({ top: it.view.scroll_y, behavior: 'smooth' })
  }
  function paintTabs() {
    [].forEach.call(root.querySelectorAll('.tab'), function (t) { t.setAttribute('aria-selected', String(t.getAttribute('data-tab') === state.tab)) })
  }
  function paintHead() {
    var w = targetWin(), p = pathOf(w)
    el.page.textContent = (planOf(p) ? planOf(p) + ' · ' : '') + (tidy(w.document.title) || p)
    el.where.textContent = whereText(readWhere(w))
  }
  function toggle(open) {
    state.open = open
    panel.hidden = !open
    fab.setAttribute('aria-expanded', String(open))
    if (open) { paintHead(); paintTabs(); paintList(); load(); setTimeout(function () { el.text.focus() }, 0) }
    else if (state.picking) stopPick()
  }

  // ── 누르기
  fab.onclick = function () { toggle(!state.open) }
  root.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-a],[data-tab]') : null
    if (!a) return
    var act = a.getAttribute('data-a')
    if (a.hasAttribute('data-tab')) { state.tab = a.getAttribute('data-tab'); el.list.scrollTop = 0; paintTabs(); paintList(); load() }
    else if (act === 'close') { toggle(false); fab.focus() }
    else if (act === 'pick') startPick()
    else if (act === 'pick-cancel') stopPick()
    else if (act === 'unpick') { state.target = null; paintTarget() }
    else if (act === 'send') send()
  })
  root.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.open && !state.picking) { toggle(false); fab.focus() }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target === el.text) send()
    e.stopPropagation()   // 화면의 단축키(런처의 숫자 키 등)가 글을 쓰는 동안 움직이지 않게 한다
  })
  root.addEventListener('keyup', function (e) { e.stopPropagation() })
  root.addEventListener('keypress', function (e) { e.stopPropagation() })

  function start() {
    document.body.appendChild(host)
    try { el.name.value = localStorage.getItem('tjfb.name') || '' } catch (e) { /* 비워 둔다 */ }
    load()
    // 화면이 바뀌거나(런처, 강의 사이트는 새로 고침 없이 바뀐다) 스크롤하면 다시 읽는다
    var tick = 0
    setInterval(function () {
      if (document.hidden || state.picking) return
      var w = targetWin()
      tick++
      if (keyOf(w) !== state.key) { state.target = null; paintTarget(); load() }
      else if (state.open && tick % 30 === 0) { load() }   // 답이 달렸는지 가끔 다시 읽는다
      if (state.open) paintHead()
    }, 900)
    var goto = null
    try { goto = JSON.parse(sessionStorage.getItem('tjfb.goto') || 'null'); sessionStorage.removeItem('tjfb.goto') } catch (e) { /* 없으면 넘어간다 */ }
    if (goto) setTimeout(function () { var w = targetWin(); if (keyOf(w) === goto.page_path) { toggle(true); go(goto) } }, 900)
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start)
})()
