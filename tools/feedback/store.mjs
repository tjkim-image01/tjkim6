// 화면 요구사항 저장소. Firestore(tjkim-collection) 의 web_feedback 컬렉션을 읽고 쓴다.
// 관리자 키는 경로만 넘긴다 (035/db/설정.json 의 firebase_key_file). 키 내용은 이 파일이 다루지 않는다.
// DB 에 닿지 않으면 outbox.jsonl 에 보관했다가 flush() 로 올린다.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(here, '../..')
const DB_DIR = path.join(ROOT, 'web-project/035/db')
export const COLLECTION = 'web_feedback'
export const OUTBOX = path.join(here, 'outbox.jsonl')
export const STATUS = { open: '대기', done: '반영함', hold: '보류' }

function keyFile() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) return process.env.GOOGLE_APPLICATION_CREDENTIALS
  const cfg = JSON.parse(fs.readFileSync(path.join(DB_DIR, '설정.json'), 'utf8'))
  const k = cfg.firebase_key_file
  return path.isAbsolute(k) ? k : path.resolve(DB_DIR, k)
}

let dbPromise = null
function db() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const req = createRequire(path.join(DB_DIR, 'package.json'))
      const { initializeApp, cert, getApps } = req('firebase-admin/app')
      const { getFirestore } = req('firebase-admin/firestore')
      const app = getApps()[0] ?? initializeApp({ credential: cert(keyFile()) })
      return getFirestore(app)
    })()
    dbPromise.catch(() => { dbPromise = null })
  }
  return dbPromise
}

const iso = (v) => (v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v instanceof Date ? v.toISOString() : v ?? null)
const out = (id, d) => ({ ...d, id, created_at: iso(d.created_at), updated_at: iso(d.updated_at), replied_at: iso(d.replied_at) })
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what}: ${ms / 1000}초 안에 답이 없습니다`)), ms))])

function readOutbox() {
  if (!fs.existsSync(OUTBOX)) return []
  return fs.readFileSync(OUTBOX, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
}
const writeOutbox = (rows) => (rows.length ? fs.writeFileSync(OUTBOX, rows.map((r) => JSON.stringify(r)).join('\n') + '\n') : fs.rmSync(OUTBOX, { force: true }))

export function createStore({ ttl = 20000 } = {}) {
  let cache = null
  let at = 0
  let lastError = null

  /** 모든 글. 최신순. 서버는 ttl 동안 기억해 둔 것을 쓴다 (읽기 한도를 아낀다) */
  async function all({ fresh = false } = {}) {
    if (!cache || fresh || Date.now() - at > ttl) {
      try {
        const snap = await withTimeout((await db()).collection(COLLECTION).get(), 12000, 'DB 읽기')
        cache = snap.docs.map((d) => out(d.id, d.data()))
        at = Date.now()
        lastError = null
      } catch (e) {
        lastError = e.message
        if (!cache) cache = []
      }
    }
    const queued = readOutbox().map((r) => ({ ...r, queued: true }))
    return [...cache, ...queued].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  }

  async function add(doc) {
    const now = new Date()
    const row = { ...doc, status: 'open', created_at: now, updated_at: now, reply: '', replied_at: null, replied_by: '', changed_files: [] }
    try {
      const ref = await withTimeout((await db()).collection(COLLECTION).add(row), 12000, 'DB 쓰기')
      const saved = out(ref.id, row)
      if (cache) cache.push(saved)
      lastError = null
      return saved
    } catch (e) {
      lastError = e.message
      const saved = out(`local-${now.getTime().toString(36)}`, row)
      fs.appendFileSync(OUTBOX, JSON.stringify(saved) + '\n')
      return { ...saved, queued: true }
    }
  }

  /** 보관해 둔 글을 DB 로 올린다 */
  async function flush() {
    const rows = readOutbox()
    const left = []
    let sent = 0
    for (const r of rows) {
      const { id, queued, ...doc } = r
      try {
        await withTimeout((await db()).collection(COLLECTION).add({ ...doc, created_at: new Date(doc.created_at), updated_at: new Date(), replied_at: null }), 12000, 'DB 쓰기')
        sent++
      } catch (e) { lastError = e.message; left.push(r) }
    }
    writeOutbox(left)
    if (sent) at = 0
    return { sent, left: left.length }
  }

  async function update(id, patch) {
    await withTimeout((await db()).collection(COLLECTION).doc(id).update({ ...patch, updated_at: new Date() }), 12000, 'DB 쓰기')
    at = 0
  }
  const reply = (id, text, { status = 'done', files = [], by = 'claude' } = {}) => update(id, { status, reply: text, replied_at: new Date(), replied_by: by, changed_files: files })
  const reopen = (id) => update(id, { status: 'open' })
  async function remove(id) { await withTimeout((await db()).collection(COLLECTION).doc(id).delete(), 12000, 'DB 쓰기'); at = 0 }

  return { all, add, flush, reply, reopen, remove, state: () => ({ error: lastError, queued: readOutbox().length }) }
}

const str = (v, n) => (typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, n) : '')
const num = (v) => (Number.isFinite(v) ? Math.round(v) : 0)

/** 화면에서 온 글을 정해 둔 칸만 남겨 다듬는다. 잘못된 글이면 Error */
export function clean(body, ua = '') {
  const text = str(body?.text, 4000)
  if (!text) throw new Error('글이 비어 있습니다')
  const page_path = str(body.page_path, 400)
  if (!page_path.startsWith('/')) throw new Error('화면 주소가 없습니다')
  const v = body.view ?? {}
  const w = body.where ?? {}
  const t = body.target
  return {
    text,
    author: str(body.author, 40),
    site: 'tjkim6',
    origin: str(body.origin, 200),
    plan: /^\d{3}$/.test(body.plan ?? '') ? body.plan : '',
    page_path,
    page_url: str(body.page_url, 1000),
    page_title: str(body.page_title, 200),
    via: str(body.via, 20),
    host_path: str(body.host_path, 400),
    view: { scroll_y: num(v.scroll_y), scroll_pct: Math.max(0, Math.min(100, num(v.scroll_pct))), viewport_w: num(v.viewport_w), viewport_h: num(v.viewport_h), doc_h: num(v.doc_h), device: v.device === 'phone' ? 'phone' : 'pc' },
    where: { heading: str(w.heading, 200), heading_id: str(w.heading_id, 100), trail: (Array.isArray(w.trail) ? w.trail : []).slice(0, 5).map((x) => str(x, 110)).filter(Boolean), section_id: str(w.section_id, 100), visible_text: str(w.visible_text, 200) },
    target: t && typeof t === 'object' && str(t.selector, 400)
      ? { selector: str(t.selector, 400), tag: str(t.tag, 20), text: str(t.text, 300), src: str(t.src, 500), rect: { x: num(t.rect?.x), y: num(t.rect?.y), w: num(t.rect?.w), h: num(t.rect?.h) } }
      : null,
    selection: str(body.selection, 500),
    ua: str(ua, 300),
  }
}

/** 사람이 읽는 한 줄: 어디를 보고 적었나 */
export function whereLine(d) {
  const parts = []
  if (d.where?.trail?.length) parts.push(d.where.trail.join(' > '))
  else if (d.where?.heading) parts.push(d.where.heading)
  if (d.where?.section_id) parts.push(`#${d.where.section_id}`)
  parts.push(`위에서 ${d.view?.scroll_pct ?? 0}%`)
  parts.push(d.view?.device === 'phone' ? `휴대폰 ${d.view.viewport_w}px` : `PC ${d.view?.viewport_w ?? 0}px`)
  return parts.join(' · ')
}
