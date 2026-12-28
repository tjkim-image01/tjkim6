// tjkim6 로컬 서버 (5600). `python3 -m http.server` 를 대신한다.
//   1) 폴더의 파일을 그대로 보여 준다 (폴더 주소는 index.html, 영상은 구간 요청 지원)
//   2) 고객 문의창과 관리자 화면을 제외한 HTML 끝에 "고칠 것 적기" 대화창(widget.js)을 붙인다. 파일은 고치지 않는다
//   3) /__feedback/*: 대화창 글을 Firestore web_feedback 에 쓰고 읽는다
// 켜기: node tools/feedback/server.mjs   (luncher/start.command 가 이것을 쓴다)
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { createStore, clean, ROOT } from './store.mjs'
import { createTourStore, cleanGuide } from '../tour/store.mjs'

const PORT = Number(process.env.PORT || 5600)
const HOST = '127.0.0.1'
const ORIGINS = [`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`]
const TAG = '<script src="/tools/feedback/widget.js" defer data-tj-feedback></script>'
const store = createStore()
const tour = createTourStore() // 044 매장 해설 투어의 가이드 (tour_guides)

const TYPES = {
  html: 'text/html; charset=utf-8', htm: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8', md: 'text/markdown; charset=utf-8', txt: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8', xml: 'application/xml; charset=utf-8',
  yaml: 'text/yaml; charset=utf-8', yml: 'text/yaml; charset=utf-8', jsonl: 'text/plain; charset=utf-8', map: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', pdf: 'application/pdf', zip: 'application/zip', wasm: 'application/wasm',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}
const typeOf = (f) => TYPES[path.extname(f).slice(1).toLowerCase()] ?? 'application/octet-stream'
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

function send(res, status, headers, body, head) {
  res.writeHead(status, { 'Content-Length': Buffer.byteLength(body), ...headers })
  res.end(head ? undefined : body)
}
const json = (res, status, data) => send(res, status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, JSON.stringify(data))
const text = (res, status, msg, head) => send(res, status, { 'Content-Type': 'text/plain; charset=utf-8' }, msg, head)

function inject(html) {
  if (html.includes('data-tj-feedback') || html.includes('data-tj-inquiry')) return html
  const i = html.toLowerCase().lastIndexOf('</body>')
  return i < 0 ? html + TAG : html.slice(0, i) + TAG + html.slice(i)
}

function listing(dir, urlPath) {
  const rows = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => !e.name.startsWith('.')).sort((a, b) => a.name.localeCompare(b.name))
    .map((e) => { const n = e.name + (e.isDirectory() ? '/' : ''); return `<li><a href="${encodeURIComponent(e.name)}${e.isDirectory() ? '/' : ''}">${esc(n)}</a></li>` })
  return `<!doctype html><html lang="ko"><meta charset="utf-8"><title>${esc(urlPath)}</title><body><h1>${esc(urlPath)}</h1><ul>${rows.join('')}</ul></body></html>`
}

function serveFile(req, res, url) {
  const head = req.method === 'HEAD'
  let rel
  try { rel = decodeURIComponent(url.pathname) } catch { return text(res, 400, '주소를 읽을 수 없습니다', head) }
  // 점으로 시작하는 파일과 폴더(.mcp.json, .git 등)는 내보내지 않는다
  if (rel.split('/').some((s) => s.startsWith('.') && s !== '.')) return text(res, 404, '없는 파일입니다', head)
  const file = path.join(ROOT, rel)
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return text(res, 403, '열 수 없는 곳입니다', head)
  let st
  try { st = fs.statSync(file) } catch { return text(res, 404, '없는 파일입니다', head) }
  let target = file
  if (st.isDirectory()) {
    if (!url.pathname.endsWith('/')) { res.writeHead(301, { Location: url.pathname + '/' + url.search }); return res.end() }
    const index = ['index.html', 'index.htm'].map((n) => path.join(file, n)).find((f) => fs.existsSync(f))
    if (!index) return send(res, 200, { 'Content-Type': TYPES.html, 'Cache-Control': 'no-cache' }, inject(listing(file, rel)), head)
    target = index
    st = fs.statSync(index)
  }
  const type = typeOf(target)
  if (type.startsWith('text/html')) {
    const plain = rel === '/web-project/032/admin.html' || url.searchParams.has('nofb') || req.headers['x-no-feedback']
    const html = fs.readFileSync(target, 'utf8')
    return send(res, 200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }, plain ? html : inject(html), head)
  }
  const modified = new Date(Math.floor(st.mtimeMs / 1000) * 1000)
  const base = { 'Content-Type': type, 'Last-Modified': modified.toUTCString(), 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' }
  const since = req.headers['if-modified-since'] && new Date(req.headers['if-modified-since'])
  if (since && !Number.isNaN(since.getTime()) && modified <= since && !req.headers.range) { res.writeHead(304, base); return res.end() }
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '')
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : Math.max(0, st.size - Number(range[2]))
    let end = range[1] && range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1
    if (start >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end() }
    res.writeHead(206, { ...base, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 })
    if (head) return res.end()
    return fs.createReadStream(target, { start, end }).on('error', () => res.destroy()).pipe(res)
  }
  res.writeHead(200, { ...base, 'Content-Length': st.size })
  if (head) return res.end()
  fs.createReadStream(target).on('error', () => res.destroy()).pipe(res)
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((ok, no) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => { size += c.length; if (size > limit) { no(new Error('글이 너무 깁니다')); req.destroy() } else chunks.push(c) })
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')))
    req.on('error', no)
  })
}

async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`
  // 다른 사이트가 이 PC 의 서버로 글을 쓰거나 읽지 못하게 한다
  const origin = req.headers.origin
  if (origin ? !ORIGINS.includes(origin) : req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin' && req.headers['sec-fetch-site'] !== 'none') return json(res, 403, { error: '이 서버의 화면에서만 쓸 수 있습니다' })
  if (route === 'GET /__feedback/list') {
    const items = await store.all()
    const page = url.searchParams.get('page')
    const mine = page ? items.filter((x) => x.page_path === page) : items
    return json(res, 200, { items: mine, open_total: items.filter((x) => x.status === 'open').length, ...store.state() })
  }
  if (route === 'POST /__feedback/add') {
    if (!(req.headers['content-type'] ?? '').includes('application/json')) return json(res, 415, { error: 'JSON 으로 보내 주세요' })
    let doc
    try { doc = clean(JSON.parse(await readBody(req)), req.headers['user-agent']) } catch (e) { return json(res, 400, { error: e.message }) }
    const saved = await store.add(doc)
    return json(res, 200, { item: saved, ...store.state() })
  }
  if (route === 'POST /__feedback/flush') return json(res, 200, await store.flush())
  // 044 매장 해설 투어: 고른 이야기를 가이드로 저장하고, 없는 음성을 만든다
  if (route === 'GET /__tour/guides') return json(res, 200, await tour.all())
  if (route === 'GET /__tour/job') return json(res, 200, { job: tour.job() })
  const guide = /^\/__tour\/guides\/([^/]+)$/.exec(url.pathname)
  if (guide && req.method === 'PUT') {
    if (!(req.headers['content-type'] ?? '').includes('application/json')) return json(res, 415, { error: 'JSON 으로 보내 주세요' })
    let body, row
    try { body = JSON.parse(await readBody(req)); row = cleanGuide(guide[1], body) } catch (e) { return json(res, 400, { error: e.message }) }
    const saved = await tour.save(guide[1], row)
    const job = body.audio === false ? null : tour.buildAudio(row.items, Array.isArray(body.langs) ? body.langs.filter((x) => /^[a-zA-Z-]{2,8}$/.test(x)) : [])
    return json(res, 200, { ...saved, job })
  }
  if (guide && req.method === 'DELETE') { await tour.remove(guide[1]); return json(res, 200, { ok: true }) }
  return json(res, 404, { error: '없는 주소입니다' })
}

async function shopApi(req, res, url) {
  const base = 'http://' + req.headers.host
  if (!ORIGINS.includes(base) || (req.headers.origin && req.headers.origin !== base) ||
      (req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site']))) {
    return json(res, 403, {error:'매장 사이트에서 이용해 주세요.'})
  }
  let body = {}
  if (req.method === 'POST') {
    if (req.headers.origin !== base || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return json(res, 403, {error:'요청 형식이 올바르지 않습니다.'})
    try {
      body = JSON.parse(await readBody(req))
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw Error()
    } catch { return json(res, 400, {error:'입력 형식을 확인해 주세요.'}) }
  }
  try {
    return json(res, 200, await (await shop).handle(req,res,url,body))
  } catch (e) {
    if (!e.status) console.error('032 주문 서비스 오류',e.code || e.name)
    return json(res, e.status || 500, {error:e.status ? e.message : '주문 서비스에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.'})
  }
}

// 서버를 다시 켜면 대기 중인 주문 메일도 다시 처리한다.
const shop = import('../shop/shop.mjs').then(m => m.createShop())
shop.catch(e => console.error('032 주문 서비스 초기화 실패', e.code || e.name))

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`)
  if (url.pathname.startsWith('/__shop/')) return shopApi(req, res, url)
  if (url.pathname === '/web-project/032/admin.html') {
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'")
    res.setHeader('Referrer-Policy','no-referrer')
  }
  if (url.pathname.startsWith('/__feedback/') || url.pathname.startsWith('/__tour/')) return api(req, res, url).catch((e) => json(res, 500, { error: e.message }))
  if (req.method !== 'GET' && req.method !== 'HEAD') return text(res, 405, '읽기만 됩니다')
  try { serveFile(req, res, url) } catch (e) { if (!res.headersSent) text(res, 500, e.message); else res.destroy() }
})
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `${PORT} 포트를 이미 쓰고 있습니다` : e.message); process.exit(1) })
server.listen(PORT, HOST, () => console.log(`tjkim6 · http://${HOST}:${PORT}/luncher/`))
