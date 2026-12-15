// 044 매장 해설 투어의 가이드 저장소. Firestore(tjkim-collection) 의 tour_guides 를 읽고 쓴다.
// 5600 서버(tools/feedback/server.mjs)가 /__tour/* 로 부른다. 관리자 키는 경로만 다룬다 (035/db/설정.json).
// 저장할 때마다 같은 내용을 web-project/044/data/guides.json 에도 적는다. 인터넷에 올린 화면은 이 파일을 읽는다.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

const here = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(here, '../..')
const DB_DIR = path.join(ROOT, 'web-project/035/db')
const SITE = path.join(ROOT, 'web-project/044')
const SNAPSHOT = path.join(SITE, 'data/guides.json')
export const COLLECTION = 'tour_guides'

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
      return getFirestore(getApps()[0] ?? initializeApp({ credential: cert(keyFile()) }))
    })()
    dbPromise.catch(() => { dbPromise = null })
  }
  return dbPromise
}
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what}: ${ms / 1000}초 안에 답이 없습니다`)), ms))])
const iso = (v) => (v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v instanceof Date ? v.toISOString() : v ?? null)

const readSnapshot = () => { try { return JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8')) } catch { return { guides: {} } } }
function writeSnapshot(guides, source) {
  fs.mkdirSync(path.dirname(SNAPSHOT), { recursive: true })
  fs.writeFileSync(SNAPSHOT, JSON.stringify({ saved: new Date().toISOString(), source, guides }, null, 1) + '\n')
}
const itemKeys = () => { try { return new Set(JSON.parse(fs.readFileSync(path.join(SITE, 'data/items.json'), 'utf8')).items.map((x) => x.key)) } catch { return null } }

/** 화면에서 온 가이드를 정해 둔 칸만 남겨 다듬는다 */
export function cleanGuide(id, body) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id ?? '')) throw new Error('가이드 이름은 영어 소문자, 숫자, 줄표로 40자 안쪽입니다')
  const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 60) : ''
  const known = itemKeys()
  const items = [...new Set((Array.isArray(body?.items) ? body.items : []).filter((k) => typeof k === 'string' && /^[a-z0-9-]{1,60}$/.test(k)))]
    .filter((k) => !known || known.has(k)).slice(0, 300)
  if (!items.length) throw new Error('고른 이야기가 없습니다')
  return { title: title || id, items }
}

export function createTourStore() {
  let lastError = null
  /** 모든 가이드. DB 에 닿지 않으면 보관한 파일을 준다 */
  async function all() {
    try {
      const snap = await withTimeout((await db()).collection(COLLECTION).get(), 12000, 'DB 읽기')
      const guides = Object.fromEntries(snap.docs.map((d) => [d.id, { ...d.data(), updated_at: iso(d.data().updated_at) }]))
      lastError = null
      return { guides, source: 'db' }
    } catch (e) {
      lastError = e.message
      return { guides: readSnapshot().guides ?? {}, source: 'file', error: e.message }
    }
  }
  async function save(id, guide) {
    const row = { ...guide, updated_at: new Date() }
    let source = 'db'
    try {
      await withTimeout((await db()).collection(COLLECTION).doc(id).set(row), 12000, 'DB 쓰기')
      lastError = null
    } catch (e) { lastError = e.message; source = 'file' }
    // DB 에 못 올렸어도 파일에는 남긴다. 다음 저장 때 DB 에 다시 올라간다
    const current = source === 'db' ? (await all()).guides : readSnapshot().guides ?? {}
    current[id] = { ...guide, updated_at: row.updated_at.toISOString() }
    writeSnapshot(current, source)
    return { id, guide: current[id], source, error: lastError }
  }
  async function remove(id) {
    await withTimeout((await db()).collection(COLLECTION).doc(id).delete(), 12000, 'DB 쓰기')
    const { guides } = await all()
    writeSnapshot(guides, 'db')
  }

  // 음성 만들기: 고른 물건 가운데 음성이 없는 것만. 한 번에 한 작업만 돌린다
  let job = null
  function buildAudio(keys, langs) {
    if (job?.running) return job
    job = { running: true, started: new Date().toISOString(), log: [], code: null }
    const py = process.env.TOUR_PYTHON || path.join(SITE, 'tools/.venv/bin/python')
    const args = [path.join(SITE, 'tools/tts.py'), '--keys', keys.join(','), ...(langs?.length ? ['--langs', langs.join(',')] : [])]
    const child = spawn(fs.existsSync(py) ? py : 'python3', args, { cwd: SITE })
    const add = (b) => { job.log.push(...String(b).split('\n').filter(Boolean)); job.log = job.log.slice(-40) }
    child.stdout.on('data', add); child.stderr.on('data', add)
    child.on('error', (e) => { add(e.message); job.running = false; job.code = -1 })
    child.on('close', (code) => {
      job.code = code
      // 음성 길이를 자료에 다시 적는다
      const b = spawn('node', [path.join(SITE, 'tools/build.mjs')], { cwd: SITE })
      b.on('close', () => { job.running = false })
      b.on('error', () => { job.running = false })
    })
    return job
  }
  return { all, save, remove, buildAudio, job: () => job, state: () => ({ error: lastError }) }
}
