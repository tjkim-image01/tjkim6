// 화면 오른쪽 대화창에 남긴 말을 파일 한 개에 쌓는다. 개발 서버(127.0.0.1) 안에서만 돈다.
// 파일: project/requests/chat.jsonl (한 줄에 글 하나). Claude 가 다음 작업 때 읽고 답을 덧붙인다.
// Google 에 연결하면 깃 페이지 대화창의 글(Google 문서 「수집인문학 대화창 기록」)도 여기로 가져온다.
//   읽기:  node project-homepage/h001/tools/requests.mjs list       (연결돼 있으면 먼저 가져온다)
//   답하기: node project-homepage/h001/tools/requests.mjs reply <id> "한 일"   (깃 페이지 글이면 Google 에도 답을 단다)
//   지우기: … delete <id>   (달린 답도 함께. 깃 페이지 글은 Google 문서에는 남는다)
//   가져오기만: … pull      연결: … connect <웹 앱 주소>      주소만 적어 두기: … save <주소>      상태: … google
import { siteOrigins } from './local.mjs'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createBoard } from './board.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
export const DEFAULT_FILE = path.resolve(here, '../requests/chat.jsonl')
export const PLANWEB = path.resolve(here, '../connection')
const SITES = ['studio', 'site']
const MAX_TEXT = 4000

export class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max)

export function createRequests({ file = process.env.REQUESTS_FILE || DEFAULT_FILE } = {}) {
  /** 파일의 모든 줄 (지운 표시 포함). 깨진 줄은 건너뛴다 */
  function raw() {
    if (!fs.existsSync(file)) return []
    return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((line) => {
      try { return [JSON.parse(line)] } catch { return [] }
    })
  }
  const deletedIds = (all = raw()) => new Set(all.filter((m) => m.from === 'system' && m.deleted).map((m) => m.deleted))
  /** 지금 보이는 글과 답 (지운 글과 그 답은 빠진다) */
  function list() {
    const all = raw()
    const del = deletedIds(all)
    return all.filter((m) => m.from !== 'system' && !del.has(m.id) && !(m.re && del.has(m.re)))
  }
  function append(entry) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const full = { id: `r-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`, at: new Date().toISOString(), ...entry }
    fs.appendFileSync(file, JSON.stringify(full) + '\n')
    return full
  }
  /** 사람이 화면에서 남기는 말 */
  function add({ site, page, title, text, name } = {}) {
    const body = clean(text, MAX_TEXT + 1)
    if (!body) throw new RequestError(400, '내용을 적어 주세요.')
    if (body.length > MAX_TEXT) throw new RequestError(413, `한 번에 ${MAX_TEXT}자까지 적을 수 있습니다.`)
    if (!SITES.includes(site)) throw new RequestError(400, '어느 화면에서 보낸 글인지 알 수 없습니다.')
    const who = clean(name, 30).replace(/\s+/g, ' ')
    return append({ from: 'user', site, page: clean(page, 200), title: clean(title, 200), ...(who ? { name: who } : {}), text: body })
  }
  /** Claude 가 반영한 뒤 남기는 답 */
  function reply(id, text, done = true) {
    if (!list().some((m) => m.id === id && m.from === 'user')) throw new RequestError(404, `없는 글입니다: ${id}`)
    const body = clean(text, MAX_TEXT)
    if (!body) throw new RequestError(400, '답을 적어 주세요.')
    return append({ from: 'claude', re: id, text: body, done })
  }
  /** 아직 반영했다는 답이 없는 글 */
  function open() {
    const all = list()
    const done = new Set(all.filter((m) => m.from === 'claude' && m.done).map((m) => m.re))
    return all.filter((m) => m.from === 'user' && !done.has(m.id))
  }
  /** 글을 지운다. 달린 답도 함께 지운다. 지운 번호는 남겨 두어, 깃 페이지 글이 다시 들어오지 않게 한다 */
  function remove(id) {
    const all = raw()
    const target = list().find((m) => m.id === id && m.from === 'user')
    if (!target) throw new RequestError(404, `없는 글입니다: ${id}`)
    const keep = all.filter((m) => m.id !== id && m.re !== id)
    keep.push({ id: `x-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`, at: new Date().toISOString(), from: 'system', deleted: id, via: target.via })
    const tmp = `${file}.tmp`
    fs.writeFileSync(tmp, keep.map((m) => JSON.stringify(m) + '\n').join(''))
    fs.renameSync(tmp, file)
    return { deleted: id }
  }
  /** 깃 페이지에서 받은 글을 합친다. 이미 있거나 지운 번호는 건너뛴다 */
  function merge(entries) {
    const all = raw()
    const have = new Set([...all.map((m) => m.id), ...deletedIds(all)])
    const fresh = entries.filter((m) => m.id && !have.has(m.id))
    if (fresh.length) {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.appendFileSync(file, fresh.map((m) => JSON.stringify(m) + '\n').join(''))
    }
    return fresh
  }
  return { file, list, add, reply, open, merge, remove }
}

// ── Google 연결 ───────────────────────────────────────────────
// 연결 정보는 project-planweb/p001/.secrets/google.properties (웹 앱 주소, 배포 ID, 계정, 확인 여부).
// 관리 열쇠와 참여 코드도 같은 .secrets/ 에 있다. .secrets/ 와 *.properties 는 깃에 올리지 않는다 (.gitignore).
// 검토 사이트(build.rb)와 강의 사이트 올리기(deploy.sh)도 이 파일의 주소를 읽는다. 확인을 통과한 주소만 쓴다.
const SCRIPT_URL = /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/
// 2026-11-27 사용자 결정: tjkim.image01 Google 계정에 새 Apps Script 프로젝트를 만들어 쓴다 (예전 tmeccatjkim 계정의 프로젝트는 쓰지 않는다)
export const GOOGLE_GUIDE = {
  account: 'tjkim.image01',
  projectName: '수집인문학 연결',
  projectUrl: 'https://script.google.com/home',
}

export function createGoogle({ dir = process.env.GOOGLE_DIR || PLANWEB, store = createRequests(), fetch = globalThis.fetch } = {}) {
  const configFile = path.join(dir, 'config.json')
  const syncFile = path.join(path.dirname(store.file), 'google-sync.json')
  const secret = (name) => path.join(dir, '.secrets', name)
  const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return d } }
  const config = () => readJson(configFile, {})
  const propsFile = secret('google.properties')
  function props() {
    const out = {}
    try {
      for (const line of fs.readFileSync(propsFile, 'utf8').split('\n')) {
        const m = /^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/.exec(line)
        if (m) out[m[1]] = m[2]
      }
    } catch { /* 아직 없음 */ }
    return out
  }
  function saveProps(o) {
    const p = { ACCOUNT: GOOGLE_GUIDE.account, PROJECT: GOOGLE_GUIDE.projectName, ...props(), ...o }
    const id = /\/s\/([A-Za-z0-9_-]+)\/exec$/.exec(p.WEB_APP_URL || '')?.[1]
    if (id) p.DEPLOYMENT_ID = id
    const order = ['ACCOUNT', 'PROJECT', 'DEPLOYMENT_ID', 'WEB_APP_URL', 'CHECKED', 'CHECKED_AT', 'LAST_ERROR']
    const keys = [...order.filter((k) => k in p), ...Object.keys(p).filter((k) => !order.includes(k))]
    fs.mkdirSync(path.dirname(propsFile), { recursive: true })
    fs.writeFileSync(propsFile, [
      '# Google 연결 (패스키 셋팅하기). 이 PC 에만 둔다. 깃에 올리지 않는다 (.secrets/ 와 *.properties 는 .gitignore).',
      '# CHECKED=yes 일 때만 이 주소로 글을 가져오고, 사이트를 올릴 때 넣는다. 고치려면 대화창의 패스키 셋팅하기 6단계를 다시 한다.',
      ...keys.map((k) => `${k}=${String(p[k] ?? '').replace(/\n/g, ' ')}`),
    ].join('\n') + '\n', { mode: 0o600 })
  }
  const savedUrl = () => props().WEB_APP_URL || ''
  const apiUrl = () => (props().CHECKED === 'yes' ? savedUrl() : '')
  const sync = () => readJson(syncFile, {})
  const saveSync = (o) => { fs.mkdirSync(path.dirname(syncFile), { recursive: true }); fs.writeFileSync(syncFile, JSON.stringify({ ...sync(), ...o }, null, 2) + '\n') }
  const participantCode = () => { try { return fs.readFileSync(secret('participant-code.txt'), 'utf8').trim() } catch { return '' } }
  function adminKey() {
    const f = secret('admin-key.txt')
    if (!fs.existsSync(f)) {
      fs.mkdirSync(path.dirname(f), { recursive: true })
      fs.writeFileSync(f, crypto.randomBytes(24).toString('base64url') + '\n', { mode: 0o600 })
    }
    return fs.readFileSync(f, 'utf8').trim()
  }

  /** Apps Script 에 붙여 넣을 코드 한 벌: Code.gs 에 열쇠를 채우고 강의 목록을 덧붙인다 */
  function script() {
    const code = fs.readFileSync(path.join(dir, 'apps-script/Code.gs'), 'utf8')
    const lectures = fs.readFileSync(path.join(dir, 'apps-script/Lectures.gs'), 'utf8')
    const filled = code
      .replace(/^var ADMIN_KEY = '';$/m, `var ADMIN_KEY = ${JSON.stringify(adminKey())};`)
      .replace(/^var PARTICIPANT_CODE = '';$/m, `var PARTICIPANT_CODE = ${JSON.stringify(participantCode())};`)
    if (filled === code) throw new RequestError(500, 'Code.gs 에서 열쇠 자리를 찾지 못했습니다.')
    return `${filled}\n\n${lectures}`
  }

  async function call(url, init) {
    let r
    try { r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), ...init }) } catch {
      throw new RequestError(502, 'Google 에 닿지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.')
    }
    const body = await r.text()
    try { return JSON.parse(body) } catch {
      throw new RequestError(502, /accounts\.google|로그인|Sign in/i.test(body)
        ? 'Google 로그인 화면이 나왔습니다. 배포의 "액세스 권한이 있는 사용자"가 "모든 사용자"가 아닙니다 ("Google 계정이 있는 모든 사용자"와 헷갈리기 쉽습니다). 배포 > 배포 관리 > 연필 에서 "모든 사용자"로 바꾸고 배포를 누르면 주소는 그대로입니다.'
        : `Google 이 알아볼 수 없는 답을 보냈습니다 (${r.status}). 권한 허용(4단계)을 마쳤는지 확인해 주세요.`)
    }
  }
  const get = (base, params) => call(`${base}?${new URLSearchParams(params)}`)
  const post = (base, body) => call(base, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })

  /** 웹 앱 주소가 새 코드로, 이 PC 의 열쇠로 배포됐는지 본다 */
  async function check(url) {
    url = String(url || '').trim()
    if (!SCRIPT_URL.test(url)) throw new RequestError(400, '주소 모양이 맞지 않습니다. https://script.google.com/macros/s/…/exec 처럼 /exec 로 끝나는 "웹 앱 URL"을 붙여 넣어 주세요.')
    const hello = await get(url, { key: adminKey() })
    if (hello.service !== 'tjkim4' || !(hello.version >= 2)) throw new RequestError(409, '예전 코드가 배포되어 있습니다. 새 코드를 붙여 넣고 저장한 뒤, 배포 > 배포 관리 > 연필 > 버전 "새 버전" > 배포 로 다시 배포해 주세요.')
    if (!hello.admin) throw new RequestError(409, '관리 열쇠가 맞지 않습니다. 이 화면의 "코드 복사"로 복사한 코드를 붙여 넣고 새 버전으로 배포했는지 확인해 주세요.')
    const listed = await get(url, { action: 'list', key: adminKey() })
    if (!listed.ok) throw new RequestError(409, `대화창 기록 문서를 열지 못했습니다 (${listed.error}). 4단계 권한 허용(setup 실행)을 다시 해 주세요.`)
    return { url, code: hello.code, count: listed.messages.length }
  }

  async function connect(url) {
    url = String(url || '').trim()
    let ok
    try { ok = await check(url) } catch (e) {
      // 모양이 맞는 주소는 확인에 실패해도 적어 둔다 (다시 열면 칸에 들어 있다)
      if (SCRIPT_URL.test(url)) saveProps({ WEB_APP_URL: url, CHECKED: 'no', CHECKED_AT: new Date().toISOString(), LAST_ERROR: e.message })
      throw e
    }
    saveProps({ WEB_APP_URL: ok.url, CHECKED: 'yes', CHECKED_AT: new Date().toISOString(), LAST_ERROR: '' })
    const { apiUrl: _old, ...rest } = config()
    fs.writeFileSync(configFile, JSON.stringify({ ...rest, needCode: ok.code }, null, 2) + '\n')
    saveSync({ connectedAt: new Date().toISOString(), lastError: '' })
    const pulled = await pull()
    return { ...status(), ...pulled }
  }

  const splitPage = (v) => { const m = /^(.*?) \((.*)\)$/.exec(v); return m ? { page: m[1], title: m[2] } : { page: v, title: '' } }
  const lastReply = (id) => store.list().filter((m) => m.from === 'claude' && m.re === id).at(-1)

  /** 깃 페이지 글을 가져오고, 이 PC 에서 단 답 중 아직 안 올라간 것을 올린다 */
  async function pull() {
    const base = apiUrl()
    if (!base) throw new RequestError(409, 'Google 에 아직 연결하지 않았습니다.')
    try {
      const r = await get(base, { action: 'list', key: adminKey() })
      if (!r.ok) throw new RequestError(502, r.error || '가져오지 못했습니다.')
      const added = store.merge(r.messages.map((m) => ({
        id: m.id, at: m.at, from: 'user', via: 'web', site: m.site, ...splitPage(m.page), name: m.name || '', text: m.text,
      })))
      let pushed = 0
      for (const m of r.messages) {
        const mine = lastReply(m.id)
        if (mine && mine.text !== m.reply) { const p = await post(base, { kind: 'reply', key: adminKey(), id: m.id, text: mine.text }); if (p.ok) pushed++ }
      }
      saveSync({ lastPull: new Date().toISOString(), lastError: '', remote: r.messages.length })
      return { added: added.length, pushed }
    } catch (e) {
      saveSync({ lastError: e.message, lastTry: new Date().toISOString() })
      throw e
    }
  }

  /** 깃 페이지 글에 단 답을 Google 문서에도 적는다. 실패하면 다음 pull 때 다시 올린다 */
  async function pushReply(id, text) {
    const base = apiUrl()
    if (!base) return false
    const r = await post(base, { kind: 'reply', key: adminKey(), id, text })
    if (!r.ok) throw new RequestError(502, r.error)
    return true
  }

  function status() {
    const s = sync()
    const p = props()
    return { connected: !!apiUrl(), apiUrl: savedUrl(), lastPull: s.lastPull || '', lastError: s.lastError || (p.CHECKED === 'no' ? p.LAST_ERROR || '' : ''), remote: s.remote ?? null, ...GOOGLE_GUIDE }
  }
  /** 확인 없이 주소만 적어 둔다 (CHECKED=no) */
  function save(url) {
    url = String(url || '').trim()
    if (!SCRIPT_URL.test(url)) throw new RequestError(400, '주소 모양이 맞지 않습니다.')
    saveProps({ WEB_APP_URL: url, CHECKED: props().WEB_APP_URL === url ? props().CHECKED || 'no' : 'no' })
    return props()
  }
  return { status, script, check, connect, save, pull, pushReply, adminKey, apiUrl, needCode: () => !!config().needCode }
}

/** 다른 웹페이지가 이 PC 의 주소를 부르지 못하게 한다 */
export function guard(req) {
  const host = req.headers.host ?? ''
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) throw new RequestError(403, '이 PC 에서만 쓸 수 있습니다.')
  if (req.method === 'GET') return
  const origin = req.headers.origin
  if (!siteOrigins.includes(origin)) throw new RequestError(403, '다른 곳에서 보낸 요청입니다.')
  if (req.headers['x-studio'] !== '1' || !String(req.headers['content-type']).startsWith('application/json')) {
    throw new RequestError(403, '이 화면에서만 보낼 수 있습니다.')
  }
}

/** Vite 개발 서버에 끼우는 부분. 빌드한 사이트에는 들어가지 않는다 */
export function requestsApi(options = {}) {
  const LIMIT = 64 * 1024
  const PULL_EVERY = 60 * 1000
  return {
    name: 'requests-api',
    apply: 'serve',
    configureServer(server) {
      const store = createRequests(options)
      const google = createGoogle({ store, ...(options.google ?? {}) })
      const board = createBoard({ dir: path.dirname(store.file) })
      let pulledAt = 0
      // 대화창을 열 때 깃 페이지 글도 가져온다 (1분에 한 번까지). 실패해도 이 PC 의 글은 보여 준다
      const freshen = async () => {
        if (!google.status().connected || Date.now() - pulledAt < PULL_EVERY) return
        pulledAt = Date.now()
        const job = google.pull().catch(() => { /* 상태에 lastError 로 남는다 */ })
        await Promise.race([job, new Promise((r) => setTimeout(r, 6000))]) // 늦으면 다음에 보인다
      }
      const readBody = (req) => new Promise((resolve, reject) => {
        const chunks = []
        let size = 0
        req.on('data', (c) => { size += c.length; if (size <= LIMIT) chunks.push(c) })
        req.on('end', () => {
          if (size > LIMIT) return reject(new RequestError(413, '글이 너무 깁니다.'))
          try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')) } catch { reject(new RequestError(400, '형식이 올바르지 않습니다.')) }
        })
        req.on('error', reject)
      })
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://local')
        if (!url.pathname.startsWith('/__api/requests') && !url.pathname.startsWith('/__api/board/')) return next()
        const send = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)) }
        try {
          guard(req)
          const route = `${req.method} ${url.pathname}`
          if (route === 'GET /__api/requests') { await freshen(); return send(200, { messages: store.list(), google: google.status() }) }
          if (route === 'POST /__api/requests') return send(200, { message: store.add(await readBody(req)) })
          const b = /^(GET|POST) \/__api\/board\/(criteria|references)(?:\/(update|delete))?$/.exec(route)
          if (b) {
            const [, method, kind, act] = b
            if (method === 'GET' && !act) return send(200, { items: board.list(kind) })
            if (method !== 'POST') return send(405, { error: '쓸 수 없는 방법입니다.' })
            const o = await readBody(req)
            if (!act) return send(200, { item: board.add(kind, o) })
            if (act === 'update') return send(200, { item: board.update(kind, String(o.id ?? ''), o) })
            return send(200, board.remove(kind, String(o.id ?? '')))
          }
          if (route === 'POST /__api/requests/delete') { const b = await readBody(req); return send(200, store.remove(String(b.id ?? ''))) }
          if (route === 'GET /__api/requests/google') return send(200, google.status())
          // 열쇠가 든 코드라 POST 로만 준다 (guard 가 이 화면에서 보낸 것인지 본다)
          if (route === 'POST /__api/requests/google/script') return send(200, { code: google.script() })
          if (route === 'POST /__api/requests/google/connect') { const b = await readBody(req); return send(200, await google.connect(b.apiUrl)) }
          if (route === 'POST /__api/requests/google/pull') { await readBody(req); pulledAt = Date.now(); const r = await google.pull(); return send(200, { ...r, messages: store.list(), google: google.status() }) }
          return send(404, { error: '없는 주소입니다.' })
        } catch (e) { send(e.status ?? 500, { error: e.message }) }
      })
    },
  }
}

// 명령으로 쓸 때
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, id, ...rest] = process.argv.slice(2)
  const store = createRequests()
  const google = createGoogle({ store })
  const tryPull = async () => {
    if (!google.status().connected) return
    try { const r = await google.pull(); console.log(`깃 페이지 글: 새로 ${r.added}건 가져옴${r.pushed ? `, 답 ${r.pushed}건 올림` : ''}`) } catch (e) { console.log(`깃 페이지 글을 가져오지 못했습니다: ${e.message}`) }
  }
  if (cmd === 'reply') {
    const m = store.list().find((x) => x.id === id)
    console.log(JSON.stringify(store.reply(id, rest.join(' '))))
    if (m?.via === 'web') {
      try { await google.pushReply(id, rest.join(' ').trim()); console.log('Google 문서에도 답을 적었습니다.') } catch (e) { console.log(`Google 문서에 답을 적지 못했습니다 (다음 list 때 다시 올립니다): ${e.message}`) }
    }
  } else if (cmd === 'pull') {
    await tryPull()
    if (!google.status().connected) console.log('Google 에 아직 연결하지 않았습니다. 대화창의 "연결하기"를 눌러 주세요.')
  } else if (cmd === 'connect') {
    console.log(JSON.stringify(await google.connect(id), null, 2))
  } else if (cmd === 'delete') {
    console.log(JSON.stringify(store.remove(id)))
  } else if (cmd === 'save') {
    const p = google.save(id)
    console.log(`적어 두었습니다: ${path.relative(process.cwd(), path.join(PLANWEB, '.secrets/google.properties'))} (CHECKED=${p.CHECKED})`)
  } else if (cmd === 'api-url') { // 사이트를 올릴 때 쓴다: 확인을 통과한 주소만
    process.stdout.write(google.apiUrl())
  } else if (cmd === 'google') {
    console.log(JSON.stringify(google.status(), null, 2))
  } else {
    await tryPull()
    const all = store.list()
    const waiting = new Set(store.open().map((m) => m.id))
    const where = (m) => `${m.via === 'web' ? `깃 페이지 ${m.site === 'review' ? '검토 사이트' : '강의 사이트'}` : m.site}${m.name ? ` · ${m.name}` : ''}`
    for (const m of all.filter((x) => x.from === 'user' && (cmd === 'all' || waiting.has(x.id)))) {
      console.log(`${waiting.has(m.id) ? '[대기]' : '[반영]'} ${m.id}  ${m.at}  ${where(m)} ${m.page}  (${m.title})\n  ${m.text.replace(/\n/g, '\n  ')}`)
      for (const r of all.filter((x) => x.re === m.id)) console.log(`  └ 답: ${r.text}`)
    }
    console.log(`\n대기 ${waiting.size}건 / 전체 ${all.filter((x) => x.from === 'user').length}건  (${store.file})`)
    // 오른쪽 도구 막대의 기준과 참고: 지난번 list 이후 바뀐 것을 보여 준다 (전체는 board.mjs)
    const board = createBoard({ dir: path.dirname(store.file) })
    const seenFile = path.join(path.dirname(store.file), 'board-seen.json')
    let seen = ''
    try { seen = JSON.parse(fs.readFileSync(seenFile, 'utf8')).at ?? '' } catch { /* 처음 */ }
    for (const [kind, label] of [['criteria', '기준'], ['references', '참고 자료']]) {
      const items = board.list(kind)
      const fresh = items.filter((x) => (x.updated ?? x.at) > seen && x.by !== 'default')
      console.log(`${label} ${items.length}개${fresh.length ? `, 지난번 뒤로 새로 적거나 고친 것 ${fresh.length}개:` : ''}`)
      for (const x of fresh) console.log(`  + ${x.text}`)
    }
    if (cmd !== 'all') fs.writeFileSync(seenFile, JSON.stringify({ at: new Date().toISOString() }) + '\n')
    console.log('전체 보기: node project-homepage/h001/tools/board.mjs')
    if (!google.status().connected) console.log('깃 페이지 대화창: Google 연결 전 (이 PC 의 글만 보입니다)')
  }
}
