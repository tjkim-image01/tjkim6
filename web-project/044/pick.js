// 044 매장 해설 투어 · 이야기 고르는 화면
// data/items.json 을 읽어 카드로 늘어놓고, 고른 것을 이 기기에 기억했다가 [가이드 만들기]로 서버에 보낸다.
(() => {
  'use strict'

  const KEY_PICKED = 'tjkim044.pick.picked' // 고른 이야기의 key 목록
  const KEY_GUIDE = 'tjkim044.pick.guide' // 가이드 이름, 제목, 언어
  const ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/
  const ID_HELP = '가이드 이름은 영어 소문자, 숫자, 줄표(-)만 씁니다. 첫 글자는 소문자나 숫자, 길이는 40자 안쪽입니다.'
  const ANGLES = ['역사', '사회와 문화', '자긍심', '사회 현상', '사람의 발자취', '감동', '값과 희소성']
  const MATCHES = ['확실', '유력', '추정', '엑셀에 없음']
  const MATCH_CLASS = { 확실: 'm-sure', 유력: 'm-likely', 추정: 'm-guess', '엑셀에 없음': 'm-none' }
  const LANG_NAMES = {
    ko: '한국어', en: '영어', 'zh-CN': '중국어 간체', 'zh-TW': '중국어 번체 (대만)', 'zh-HK': '중국어 번체 (홍콩)',
    vi: '베트남어', fr: '프랑스어', de: '독일어', id: '인도네시아어',
  }
  const NO_ANGLE = '__none'

  const $ = (id) => document.getElementById(id)
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms))

  /** 글자는 모두 textContent 로 넣는다 (자료의 글을 HTML 로 읽지 않는다) */
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag)
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue
      if (k === 'class') n.className = v
      else n.setAttribute(k, v === true ? '' : String(v))
    }
    for (const k of kids.flat()) if (k != null && k !== false) n.append(k)
    return n
  }

  const store = {
    get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback } catch { return fallback } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* 저장 못 해도 화면은 그대로 쓴다 */ } },
  }

  const state = {
    data: null,
    items: [], // 안내 번호 순
    byKey: new Map(),
    cards: new Map(), // key → { li, box, pickText, more, detail }
    picked: new Set(),
    open: new Set(),
    filters: { q: '', zone: '', angle: '', match: '', picked: false },
    server: null, // null 아직 모름, true 매장 PC, false 인터넷에 올린 곳
    guides: {},
    busy: false,
  }

  // ───────── 글 꼴 바꾸기 ─────────
  const mmss = (sec) => { const s = Math.max(0, Math.round(sec || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
  const minutes = (sec) => (sec > 0 ? `${Math.max(1, Math.round(sec / 60))}분` : '0분')
  function won(price) {
    if (typeof price !== 'number' || !(price > 0)) return ''
    if (price % 10000) return `${price.toLocaleString('ko-KR')}원`
    const man = price / 10000
    if (man < 10000) return `${man.toLocaleString('ko-KR')}만 원`
    const rest = man % 10000
    return `${Math.floor(man / 10000).toLocaleString('ko-KR')}억${rest ? ` ${rest.toLocaleString('ko-KR')}만` : ''} 원`
  }
  function when(iso) {
    const d = new Date(iso)
    if (!iso || Number.isNaN(d.getTime())) return ''
    return d.toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  }
  function safeUrl(raw) {
    try { const u = new URL(raw); return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null } catch { return null }
  }

  /** 한 줄 안의 [이름](주소) 와 맨 주소를 링크로 바꾼다. http(s) 가 아니면 글자로 둔다 */
  function inline(text) {
    const out = document.createDocumentFragment()
    const re = /\[([^\]]+)\]\(([^\s)]+)\)|(https?:\/\/[^\s<>()]+)/g
    let last = 0, m
    while ((m = re.exec(text))) {
      if (m.index > last) out.append(text.slice(last, m.index))
      const href = safeUrl(m[2] || m[3])
      if (href) out.append(el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, m[1] || m[3]))
      else out.append(m[1] ? `${m[1]} (${m[2]})` : m[0])
      last = m.index + m[0].length
    }
    if (last < text.length) out.append(text.slice(last))
    return out
  }
  /** "- 문장 [이름](주소)" 꼴의 글을 목록과 문단으로 */
  function prose(text) {
    const out = document.createDocumentFragment()
    let ul = null
    for (const raw of String(text || '').split('\n')) {
      const line = raw.trim()
      if (!line) { ul = null; continue }
      const item = /^[-*]\s+(.*)$/.exec(line)
      if (item) {
        if (!ul) { ul = el('ul', { class: 'prose-list' }); out.append(ul) }
        ul.append(el('li', null, inline(item[1])))
      } else { ul = null; out.append(el('p', null, inline(line))) }
    }
    return out
  }

  // ───────── 고른 것 ─────────
  function savePicked() { store.set(KEY_PICKED, state.items.filter((it) => state.picked.has(it.key)).map((it) => it.key)) }
  const pickedItems = () => state.items.filter((it) => state.picked.has(it.key))

  function paintCard(key) {
    const c = state.cards.get(key)
    if (!c) return
    const on = state.picked.has(key)
    c.box.checked = on
    c.li.classList.toggle('is-picked', on)
    c.pickText.textContent = on ? '고름' : '고르기'
  }
  function setPicked(key, on) {
    if (on) state.picked.add(key); else state.picked.delete(key)
    savePicked(); paintCard(key); paintCounts()
  }
  function setAllPicked(keys) {
    state.picked = new Set(keys)
    savePicked()
    for (const key of state.cards.keys()) paintCard(key)
    paintCounts()
  }
  function paintCounts() {
    const list = pickedItems()
    const sec = list.reduce((a, it) => a + (it.seconds || 0), 0)
    $('statAll').textContent = `${state.items.length}편`
    $('statPicked').textContent = `${list.length}편`
    $('statTime').textContent = minutes(sec)
    $('dockCount').textContent = `${list.length}편`
    $('dockTime').textContent = minutes(sec)
  }

  // ───────── 카드 ─────────
  function thumb(it) {
    const p = it.photos && it.photos[0]
    if (!p) return el('span', { class: 'thumb thumb-none' }, '사진 없음')
    const img = el('img', { class: 'thumb', src: p.file, alt: '', loading: 'lazy', decoding: 'async', width: 104, height: 104 })
    img.addEventListener('error', () => img.replaceWith(el('span', { class: 'thumb thumb-none' }, '사진 없음')), { once: true })
    return img
  }

  function buildCard(it) {
    const box = el('input', { type: 'checkbox', class: 'pick-box', id: `pick-${it.key}`, 'aria-label': `${it.id}번 ${it.title} 고르기` })
    const pickText = el('span', { class: 'pick-text' }, '고르기')
    const pick = el('label', { class: 'pick', for: box.id }, box, el('span', { class: 'pick-mark', 'aria-hidden': 'true' }), pickText)
    box.addEventListener('change', () => setPicked(it.key, box.checked))

    const meta = el('ul', { class: 'meta' })
    meta.append(el('li', { class: 'meta-zone' }, it.zone || '구역 없음'))
    for (const a of it.angles || []) meta.append(el('li', { class: 'chip' }, a))
    meta.append(el('li', { class: 'meta-len' }, el('span', { class: 'meta-k' }, '길이 '), mmss(it.seconds)))
    if (it.match) meta.append(el('li', { class: `badge ${MATCH_CLASS[it.match] || 'm-none'}` }, it.match === '엑셀에 없음' ? it.match : `맞춤 ${it.match}`))
    const nChecks = (it.checks || []).length
    if (nChecks) meta.append(el('li', { class: 'meta-check' }, el('span', { class: 'dot', 'aria-hidden': 'true' }), `확인할 것 ${nChecks}`))
    const price = won(it.price_krw)
    if (price) meta.append(el('li', { class: 'meta-price' }, `매장 정가 ${price}`))

    const detail = el('div', { class: 'detail', id: `detail-${it.key}`, hidden: true })
    const more = el('button', { type: 'button', class: 'more', 'aria-expanded': 'false', 'aria-controls': detail.id },
      el('span', { class: 'more-text' }, '이야기 보기'), el('span', { class: 'chev', 'aria-hidden': 'true' }))
    more.setAttribute('aria-label', `${it.id}번 이야기 보기`)
    more.addEventListener('click', () => toggleOpen(it.key))

    const main = el('div', { class: 'card-main' },
      el('span', { class: 'no' }, el('span', { class: 'sr' }, '안내 번호 '), String(it.id)),
      thumb(it),
      el('div', { class: 'card-body' },
        el('h3', { class: 'card-title' }, it.title || '(제목 없음)'),
        it.label ? el('p', { class: 'card-label' }, it.label) : null,
        meta),
      more)
    // 카드의 글 자리 어디를 눌러도 펼친다. 체크 칸은 따로 떨어져 있다
    main.addEventListener('click', (e) => {
      if (e.target.closest('button, a, input, label')) return
      if (String(window.getSelection && window.getSelection()).trim()) return
      toggleOpen(it.key)
    })

    const li = el('li', { class: 'card', id: `card-${it.key}` }, el('div', { class: 'card-top' }, pick, main), detail)
    state.cards.set(it.key, { li, box, pickText, more, detail })
    return li
  }

  function buildDetail(it) {
    const main = el('div', { class: 'd-main' })
    main.append(el('h4', null, '이야기'))
    if ((it.script || []).length) for (const p of it.script) main.append(el('p', { class: 'story' }, p))
    else main.append(el('p', { class: 'none' }, '아직 이야기가 없습니다'))

    if (it.after) main.append(el('h4', null, '듣고 나서'), el('p', { class: 'after' }, it.after))

    main.append(el('h4', null, '음성 듣기'))
    const ko = it.audio && it.audio.ko
    if (ko && ko.file) main.append(el('audio', { controls: true, preload: 'none', src: ko.file, 'aria-label': `${it.title} 한국어 음성` }))
    else main.append(el('p', { class: 'none' }, '아직 음성이 없습니다'))

    const photos = it.photos || []
    main.append(el('h4', null, photos.length ? `사진 ${photos.length}장` : '사진'))
    if (photos.length) {
      const box = el('div', { class: 'photos' })
      photos.forEach((p, i) => {
        const img = el('img', { src: p.file, alt: p.note || `${it.title} 사진 ${i + 1}`, decoding: 'async' })
        const fig = el('figure', null,
          el('a', { href: p.file, target: '_blank', rel: 'noopener', 'aria-label': `사진 ${i + 1} 크게 보기` }, img),
          p.note || p.credit ? el('figcaption', null,
            p.note ? el('span', { class: 'note' }, p.note) : null,
            p.credit ? el('span', { class: 'credit' }, inline(`출처: ${p.credit}`)) : null) : null)
        img.addEventListener('error', () => img.parentElement.replaceWith(el('p', { class: 'none photo-miss' }, '사진을 불러오지 못했습니다')), { once: true })
        box.append(fig)
      })
      main.append(box)
    } else main.append(el('p', { class: 'none' }, '사진이 없습니다'))

    const side = el('div', { class: 'd-side' })
    const checks = it.checks || []
    const checkBox = el('div', { class: 'checks' }, el('h4', null, el('span', { class: 'dot', 'aria-hidden': 'true' }), `확인할 것 ${checks.length}`))
    if (checks.length) checkBox.append(el('ul', null, checks.map((c) => el('li', null, inline(String(c))))))
    else checkBox.append(el('p', { class: 'none' }, '확인할 것이 없습니다'))
    side.append(checkBox)

    const block = (title, text, empty, lead) => {
      side.append(el('h4', null, title))
      if (lead) side.append(lead)
      if (String(text || '').trim()) side.append(el('div', { class: 'prose' }, prose(text)))
      else if (!lead) side.append(el('p', { class: 'none' }, empty))
    }
    block('영상에서 보이는 모습', it.seen, '적어 둔 것이 없습니다')
    block('엑셀 기록', it.excel, '엑셀 기록이 없습니다', it.item_no ? el('p', { class: 'item-no' }, `소장 번호 ${it.item_no}`) : null)
    block('조사한 것', it.research, '조사한 것이 없습니다')

    return el('div', { class: 'detail-grid' }, main, side)
  }

  function paintOpen(key) {
    const c = state.cards.get(key), it = state.byKey.get(key)
    if (!c || !it) return
    const on = state.open.has(key)
    if (on && !c.detail.firstChild) c.detail.append(buildDetail(it))
    c.detail.hidden = !on
    c.li.classList.toggle('is-open', on)
    c.more.setAttribute('aria-expanded', String(on))
    c.more.setAttribute('aria-label', `${it.id}번 이야기 ${on ? '접기' : '보기'}`)
    c.more.querySelector('.more-text').textContent = on ? '접기' : '이야기 보기'
    if (!on) for (const a of c.detail.querySelectorAll('audio')) a.pause()
  }
  function toggleOpen(key) {
    if (state.open.has(key)) state.open.delete(key); else state.open.add(key)
    paintOpen(key)
  }

  function renderList() {
    const list = $('list')
    state.cards.clear()
    list.replaceChildren(...state.items.map(buildCard))
    for (const it of state.items) { paintCard(it.key); if (state.open.has(it.key)) paintOpen(it.key) }
    applyFilters()
    paintCounts()
  }

  // ───────── 거르기 ─────────
  function fillFilters() {
    const count = (fn) => state.items.filter(fn).length
    const fill = (select, first, rows) => {
      const keep = select.value
      select.replaceChildren(el('option', { value: '' }, first), ...rows.map(([value, label, n]) => el('option', { value }, `${label} (${n})`)))
      select.value = rows.some(([v]) => v === keep) ? keep : ''
    }
    const zones = [...new Set([...(state.data.zones || []), ...state.items.map((it) => it.zone)])].filter(Boolean)
    fill($('fZone'), '모든 구역', zones.map((z) => [z, z, count((it) => it.zone === z)]))

    const used = new Set(state.items.flatMap((it) => it.angles || []))
    const angles = [...ANGLES.filter((a) => used.has(a)), ...[...used].filter((a) => !ANGLES.includes(a))].map((a) => [a, a, count((it) => (it.angles || []).includes(a))])
    const bare = count((it) => !(it.angles || []).length)
    if (bare) angles.push([NO_ANGLE, '각도 없음', bare])
    fill($('fAngle'), '모든 각도', angles)

    const seen = new Set(state.items.map((it) => it.match).filter(Boolean))
    const matches = [...MATCHES.filter((m) => seen.has(m)), ...[...seen].filter((m) => !MATCHES.includes(m))]
    fill($('fMatch'), '모두', matches.map((m) => [m, m, count((it) => it.match === m)]))
  }

  function passes(it) {
    const f = state.filters
    if (f.zone && it.zone !== f.zone) return false
    if (f.angle === NO_ANGLE ? (it.angles || []).length : f.angle && !(it.angles || []).includes(f.angle)) return false
    if (f.match && it.match !== f.match) return false
    if (f.picked && !state.picked.has(it.key)) return false
    if (f.q) { const words = f.q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.every((w) => it.hay.includes(w))) return false }
    return true
  }
  const filtering = () => { const f = state.filters; return Boolean(f.q || f.zone || f.angle || f.match || f.picked) }
  const shownItems = () => state.items.filter((it) => { const c = state.cards.get(it.key); return c && !c.li.hidden })

  function applyFilters() {
    let n = 0
    for (const it of state.items) {
      const c = state.cards.get(it.key)
      if (!c) continue
      const ok = passes(it)
      c.li.hidden = !ok
      if (ok) n += 1
    }
    const all = state.items.length
    $('shown').textContent = filtering() ? `${all}편 가운데 ${n}편이 보입니다` : `모두 ${all}편`
    $('empty').hidden = n > 0 || all === 0
    $('resetFilters').hidden = !filtering()
  }
  function readFilters() {
    state.filters = { q: $('fQ').value.trim(), zone: $('fZone').value, angle: $('fAngle').value, match: $('fMatch').value, picked: $('fPicked').checked }
    applyFilters()
  }

  // ───────── 자료 읽기 ─────────
  async function getJSON(url, opts) {
    const res = await fetch(url, { cache: 'no-store', ...opts })
    let body = null
    try { body = await res.json() } catch { /* JSON 이 아니면 아래에서 가른다 */ }
    if (!res.ok) throw Object.assign(new Error((body && body.error) || `답이 ${res.status} 입니다`), { status: res.status })
    if (body == null) throw new Error('읽을 수 없는 답입니다')
    return body
  }

  async function loadItems() {
    const data = await getJSON('data/items.json')
    const items = (Array.isArray(data.items) ? data.items : []).filter((it) => it && it.key).slice().sort((a, b) => (a.id || 0) - (b.id || 0))
    for (const it of items) it.hay = [it.id, it.title, it.label, it.zone, ...(it.script || []), it.after].filter(Boolean).join(' ').toLowerCase()
    state.data = data
    state.items = items
    state.byKey = new Map(items.map((it) => [it.key, it]))
  }

  // ───────── 가이드 ─────────
  const guideUrl = (id) => new URL(`tour/?g=${encodeURIComponent(id)}`, location.href.split(/[?#]/)[0]).href
  const pickedLangs = () => ['ko', ...[...document.querySelectorAll('#langList input:checked')].map((x) => x.value).filter((x) => x !== 'ko')]

  function say(text, kind) {
    const box = $('formMsg')
    box.textContent = text || ''
    box.className = `dock-msg${kind ? ` is-${kind}` : ''}`
  }
  function saveGuideForm() { store.set(KEY_GUIDE, { id: $('gid').value.trim(), title: $('gtitle').value.trim(), langs: pickedLangs() }) }

  function fillLangs() {
    const saved = new Set(store.get(KEY_GUIDE, {}).langs || [])
    const i18n = state.data.i18n || {}
    const langs = (state.data.langs && state.data.langs.length ? state.data.langs : ['ko']).filter((l) => /^[a-zA-Z-]{2,8}$/.test(l))
    $('langList').replaceChildren(...langs.map((lang) => {
      const ready = lang === 'ko' || (i18n[lang] && i18n[lang].items > 0)
      const input = el('input', { type: 'checkbox', name: 'lang', value: lang })
      input.checked = lang === 'ko' || (ready && saved.has(lang))
      input.disabled = lang === 'ko' || !ready
      input.addEventListener('change', () => { paintLangs(); saveGuideForm() })
      const note = lang === 'ko' ? '늘 만듭니다' : ready ? `번역 ${i18n[lang].items}편` : '번역이 아직 없습니다'
      return el('label', { class: `lang${input.disabled ? ' is-off' : ''}` }, input, el('span', { class: 'lang-name' }, LANG_NAMES[lang] || lang), el('span', { class: 'lang-note' }, note))
    }))
    paintLangs()
  }
  function paintLangs() {
    const langs = pickedLangs()
    $('langNow').textContent = langs.length === 1 ? '한국어만' : `한국어와 ${langs.length - 1}개 언어`
  }

  function setPanel(open) {
    $('dockPanel').hidden = !open
    $('dock').classList.toggle('is-open', open)
    $('panelToggle').setAttribute('aria-expanded', String(open))
    if (open) { $('dock').scrollTop = 0; $('dockPanel').scrollTop = 0 }
  }

  async function loadGuides() {
    try {
      if (!['localhost', '127.0.0.1'].includes(location.hostname)) throw new Error('정적 가이드 사용')
      const body = await getJSON('/__tour/guides')
      if (!body || typeof body.guides !== 'object' || !body.guides) throw new Error('가이드 목록이 아닙니다')
      state.server = true
      state.guides = body.guides
      state.guidesNote = body.source === 'file' ? 'DB 에 닿지 않아 이 PC 에 보관한 목록을 보여 줍니다.' : ''
    } catch {
      // 인터넷에 올린 곳: 서버 주소가 없다. 보관한 파일이 있으면 읽기만 한다
      if (state.server !== true) state.server = false
      try { const body = await getJSON('data/guides.json'); state.guides = (body && typeof body.guides === 'object' && body.guides) || {} } catch { if (!state.server) state.guides = {} }
      state.guidesNote = state.server ? '가이드 목록을 새로 읽지 못했습니다.' : ''
    }
    paintServer(); renderGuides()
  }
  function paintServer() {
    const off = state.server === false
    $('makeBtn').hidden = off
    $('offlineNote').hidden = !off
    $('dock').classList.toggle('is-offline', off)
  }

  function renderGuides() {
    const ids = Object.keys(state.guides).sort((a, b) => String(state.guides[b].updated_at || '').localeCompare(String(state.guides[a].updated_at || '')))
    $('guideCount').textContent = ids.length ? String(ids.length) : ''
    $('guidesNote').textContent = [state.guidesNote, ids.length ? '가이드를 누르면 그 가이드에서 고른 이야기를 불러옵니다.' : '아직 만든 가이드가 없습니다.'].filter(Boolean).join(' ')
    $('guideList').replaceChildren(...ids.map((id) => {
      const g = state.guides[id] || {}
      const keys = Array.isArray(g.items) ? g.items : []
      const sec = keys.reduce((a, k) => a + ((state.byKey.get(k) || {}).seconds || 0), 0)
      const load = el('button', { type: 'button', class: 'g-load', 'aria-label': `${g.title || id} 가이드의 고른 이야기 불러오기` },
        el('span', { class: 'g-title' }, g.title || id),
        el('span', { class: 'g-meta' }, [id, `${keys.length}편`, minutes(sec), when(g.updated_at) && `${when(g.updated_at)} 고침`].filter(Boolean).join(' · ')))
      load.addEventListener('click', () => useGuide(id))
      const row = el('li', { class: 'guide' }, load, el('a', { class: 'dbtn g-open', href: guideUrl(id), target: '_blank', rel: 'noopener', 'aria-label': `${g.title || id} 가이드 열기` }, '열기'))
      if (state.server) {
        const del = el('button', { type: 'button', class: 'dbtn g-del', 'aria-label': `${g.title || id} 가이드 지우기` }, '지우기')
        del.addEventListener('click', () => removeGuide(id))
        row.append(del)
      }
      return row
    }))
  }

  function useGuide(id) {
    const g = state.guides[id]
    if (!g) return
    const keys = (Array.isArray(g.items) ? g.items : []).filter((k) => state.byKey.has(k))
    const gone = (g.items || []).length - keys.length
    const now = pickedItems().map((it) => it.key)
    const same = now.length === keys.length && keys.every((k) => state.picked.has(k))
    const name = g.title || id
    if (now.length && !same && !window.confirm(`지금 고른 ${now.length}편을 풀고 '${name}' 가이드의 ${keys.length}편으로 바꿉니다. 바꿀까요?`)) return
    setAllPicked(keys)
    $('gid').value = id
    $('gtitle').value = g.title && g.title !== id ? g.title : ''
    saveGuideForm()
    applyFilters()
    say(`'${name}' 가이드를 불러왔습니다. ${keys.length}편을 골랐습니다.${gone ? ` 지금은 없는 이야기 ${gone}편은 뺐습니다.` : ''}`)
  }

  async function removeGuide(id) {
    const g = state.guides[id] || {}
    if (!window.confirm(`'${g.title || id}' 가이드(${id})를 지웁니다. 지울까요?`)) return
    try {
      await getJSON(`/__tour/guides/${encodeURIComponent(id)}`, { method: 'DELETE' })
      say(`'${g.title || id}' 가이드를 지웠습니다.`)
    } catch (e) { say(`가이드를 지우지 못했습니다. ${e.message}`, 'error') }
    await loadGuides()
  }

  // 음성 만들기 진행
  const getJob = async () => (await getJSON('/__tour/job')).job
  async function waitIdle(onWait) {
    for (let i = 0; i < 450; i += 1) { // 길어도 15분
      const job = await getJob()
      if (!job || !job.running) return
      if (onWait) onWait()
      await sleep(2000)
    }
    throw new Error('다른 음성 작업이 끝나지 않습니다. 잠시 뒤에 다시 눌러 주세요.')
  }

  function showResult(id, body, keys) {
    const guide = body.guide || {}
    const url = guideUrl(id)
    const copy = el('button', { type: 'button', class: 'dbtn' }, '주소 복사')
    copy.addEventListener('click', async () => {
      let ok = false
      try { await navigator.clipboard.writeText(url); ok = true } catch {
        const t = el('textarea', { class: 'sr', readonly: true }); t.value = url; document.body.append(t); t.select()
        try { ok = document.execCommand('copy') } catch { ok = false }
        t.remove()
      }
      copy.textContent = ok ? '복사했습니다' : '복사하지 못했습니다'
      setTimeout(() => { copy.textContent = '주소 복사' }, 2200)
    })
    const box = $('result')
    box.replaceChildren(...[
      el('p', { class: 'r-title' }, `'${guide.title || id}' 가이드를 저장했습니다. 이야기 ${(guide.items || keys).length}편`),
      el('p', { class: 'r-url' }, el('a', { href: url, target: '_blank', rel: 'noopener' }, url), copy),
      body.source === 'file' ? el('p', { class: 'r-note' }, 'DB 에 올리지 못해 이 PC 의 파일에만 저장했습니다. 다음에 저장할 때 다시 올라갑니다.') : null,
      el('div', { class: 'r-job', id: 'jobBox' }),
    ].filter(Boolean))
    box.hidden = false
    setPanel(true)
  }
  function showJob(text, opts = {}) {
    const box = $('jobBox')
    if (!box) return
    const kids = [el('p', { class: `job-line${opts.done ? ' is-done' : ''}${opts.fail ? ' is-fail' : ''}` }, text)]
    if (opts.bar) {
      const bar = el('progress', { 'aria-label': '음성 만드는 진행' })
      if (opts.bar.max > 0) { bar.max = opts.bar.max; bar.value = Math.min(opts.bar.value, opts.bar.max) }
      kids.push(bar)
    }
    if (opts.lines && opts.lines.length) kids.push(el('ul', { class: 'job-fails' }, opts.lines.map((l) => el('li', null, l))))
    box.replaceChildren(...kids)
  }
  function failLine(line) {
    const m = /^실패 (\S+) ([^:]+):\s*(.*)$/.exec(line)
    if (!m) return line
    const it = state.byKey.get(m[2])
    return `${LANG_NAMES[m[1]] || m[1]} · ${it ? it.title : m[2]}: ${m[3]}`
  }

  async function followJob(expect) {
    const made = new Set(), failed = new Set()
    let summary = '', misses = 0, last = null
    for (;;) {
      let job
      try { job = await getJob(); misses = 0 } catch {
        misses += 1
        if (misses >= 5) { showJob('음성 만드는 진행을 읽지 못했습니다. 잠시 뒤에 화면을 새로 열어 보세요.', { fail: true }); say('음성 진행을 읽지 못했습니다.', 'error'); return }
        await sleep(2000); continue
      }
      if (job) {
        last = job
        for (const line of job.log || []) {
          if (line.startsWith('만듦 ')) made.add(line)
          else if (line.startsWith('실패 ')) failed.add(line)
          else if (line.startsWith('만든 것 ')) summary = line
        }
      }
      if (!job || !job.running) break
      const text = expect > 0 ? `음성을 만드는 중입니다. 없던 음성 ${expect}편 가운데 ${Math.min(made.size, expect)}편을 만들었습니다.` : `음성을 살피는 중입니다. 지금까지 ${made.size}편을 만들었습니다.`
      showJob(text, { bar: { max: expect, value: made.size } })
      say(`음성 만드는 중 · ${made.size}편 만듦`)
      await sleep(2000)
    }
    const m = /만든 것 (\d+), 그대로 (\d+), 실패 (\d+)/.exec(summary)
    const code = last ? last.code : 0
    if (code === 0 && !failed.size) {
      const text = m ? `음성 준비 끝. 새로 만든 것 ${m[1]}편, 이미 있던 것 ${m[2]}편.` : '음성 준비 끝.'
      showJob(text, { done: true }); say('가이드를 저장했고 음성 준비도 끝났습니다.')
    } else {
      const lines = failed.size ? [...failed].map(failLine) : ((last && last.log) || []).filter((l) => !l.startsWith('만듦 ')).slice(-4)
      const text = m ? `음성을 만들지 못한 것이 있습니다. 만든 것 ${m[1]}편, 이미 있던 것 ${m[2]}편, 실패 ${m[3]}편.` : '음성을 만들지 못했습니다.'
      showJob(text, { fail: true, lines }); say('가이드는 저장했지만 음성을 만들지 못한 것이 있습니다.', 'error')
    }
  }

  /** 음성 길이가 바뀌었을 수 있으니 자료를 다시 읽어 카드를 새로 그린다 */
  async function refreshItems() {
    try { await loadItems() } catch { return }
    state.picked = new Set([...state.picked].filter((k) => state.byKey.has(k)))
    fillFilters(); renderList(); renderGuides()
  }

  async function makeGuide() {
    if (state.busy) return
    const idBox = $('gid')
    const id = idBox.value.trim()
    if (!ID_RE.test(id)) { say(ID_HELP, 'error'); setPanel(true); idBox.focus(); return }
    const keys = pickedItems().map((it) => it.key) // 안내 번호 순
    if (!keys.length) { say('고른 이야기가 없습니다. 먼저 이야기를 골라 주세요.', 'error'); return }
    const langs = pickedLangs()
    const title = $('gtitle').value.trim()
    const btn = $('makeBtn')
    state.busy = true; btn.disabled = true; btn.textContent = '저장하는 중'
    try {
      let body = null
      for (let round = 0; round < 3; round += 1) {
        // 서버는 음성 작업을 한 번에 하나만 돌린다. 다른 작업이 돌면 끝날 때까지 기다린다
        await waitIdle(() => say('다른 음성 작업이 돌고 있습니다. 끝나면 이어서 만듭니다.'))
        const sent = Date.now()
        say('가이드를 저장하는 중입니다.')
        body = await getJSON(`/__tour/guides/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, items: keys, langs }) })
        const started = body.job && Date.parse(body.job.started)
        if (!body.job || !body.job.running || !(started < sent - 5000)) break // 우리 작업이 돌기 시작했다
      }
      const expect = langs.reduce((a, lang) => a + keys.filter((k) => !((state.byKey.get(k) || {}).audio || {})[lang]).length, 0)
      saveGuideForm()
      showResult(id, body, keys)
      say('가이드를 저장했습니다.')
      loadGuides()
      if (body.job) {
        btn.textContent = '음성 만드는 중'
        showJob('음성을 만들기 시작했습니다.', { bar: { max: expect, value: 0 } })
        await followJob(expect)
        await refreshItems()
      }
    } catch (e) {
      const offline = e.status === 404 || e instanceof TypeError
      say(offline ? '가이드를 저장하지 못했습니다. 가이드 만들기는 매장 PC 에서만 됩니다.' : `가이드를 저장하지 못했습니다. ${e.message}`, 'error')
    } finally {
      state.busy = false; btn.disabled = false; btn.textContent = '가이드 만들기'
    }
  }

  // ───────── 묶기 ─────────
  function bind() {
    for (const id of ['fQ', 'fZone', 'fAngle', 'fMatch', 'fPicked']) $(id).addEventListener(id === 'fQ' ? 'input' : 'change', readFilters)
    $('resetFilters').addEventListener('click', () => {
      $('fQ').value = ''; $('fZone').value = ''; $('fAngle').value = ''; $('fMatch').value = ''; $('fPicked').checked = false
      readFilters()
    })
    $('pickAll').addEventListener('click', () => { setAllPicked(state.items.map((it) => it.key)); applyFilters() })
    $('pickShown').addEventListener('click', () => { setAllPicked([...state.picked, ...shownItems().map((it) => it.key)]) })
    $('pickNone').addEventListener('click', () => {
      const n = state.picked.size
      if (!n) return
      if (n > 1 && !window.confirm(`고른 ${n}편을 모두 풉니다. 풀까요?`)) return
      setAllPicked([]); applyFilters()
    })

    const idBox = $('gid')
    idBox.addEventListener('input', () => {
      const low = idBox.value.toLowerCase()
      if (low !== idBox.value) idBox.value = low
      const v = idBox.value.trim()
      const bad = v !== '' && !ID_RE.test(v)
      idBox.setAttribute('aria-invalid', String(bad))
      say(bad ? ID_HELP : state.guides[v] ? `'${v}' 는 이미 있는 가이드입니다. 만들면 지금 고른 것으로 바뀝니다.` : '', bad ? 'error' : '')
      saveGuideForm()
    })
    $('gtitle').addEventListener('input', saveGuideForm)
    $('guideForm').addEventListener('submit', (e) => { e.preventDefault(); makeGuide() })
    $('panelToggle').addEventListener('click', () => setPanel($('dockPanel').hidden))
    $('panelClose').addEventListener('click', () => { setPanel(false); $('panelToggle').focus() })

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return
      if ($('langBox').open) { $('langBox').open = false; return }
      if (!$('dockPanel').hidden) setPanel(false)
    })
    document.addEventListener('click', (e) => { const box = $('langBox'); if (box.open && !box.contains(e.target)) box.open = false })
    // 음성은 한 번에 하나만 들린다
    document.addEventListener('play', (e) => { for (const a of document.querySelectorAll('audio')) if (a !== e.target) a.pause() }, true)

    // 아래 띠가 목록의 끝을 가리지 않게 띠 높이만큼 비운다
    const bar = $('guideForm')
    const fit = () => document.documentElement.style.setProperty('--dock-h', `${Math.ceil(bar.getBoundingClientRect().height)}px`)
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(bar)
    window.addEventListener('resize', fit)
    fit()
  }

  async function start() {
    const saved = store.get(KEY_GUIDE, {})
    if (typeof saved.id === 'string' && saved.id) $('gid').value = saved.id
    if (typeof saved.title === 'string') $('gtitle').value = saved.title
    bind()
    try { await loadItems() } catch { $('loadFail').hidden = false; $('shown').textContent = ''; loadGuides(); return }
    const keep = store.get(KEY_PICKED, [])
    state.picked = new Set((Array.isArray(keep) ? keep : []).filter((k) => state.byKey.has(k)))
    fillFilters(); fillLangs(); renderList()
    loadGuides()
  }

  start()
})()
