// 자료 만들기의 저장 서버. 개발 서버(127.0.0.1) 안에서만 돈다.
// 원본(project/lecture/01-curriculum)을 읽고 쓰며, 저장할 때마다 사이트 자료를 다시 만든다.
import { siteOrigins } from './local.mjs'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import YAML from 'yaml'
import { buildData, readSources, DEFAULT_OUT, DEFAULT_ROOT } from './build_data.mjs'
import { blockers, itemBlockers, STATUSES } from '../src/shared/rules.mjs'

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

const LECTURE_ID = /^([1-5]-\d\d|[AB])$/
const ITEM_ID = /^[A-Za-z0-9_-]{3,40}$/
const SLUG = /^[A-Za-z0-9-]{1,60}$/
const IMAGE = /^[A-Za-z0-9_-]{1,60}\.(jpg|jpeg|png|webp)$/i
const hash = (text) => crypto.createHash('sha1').update(text).digest('hex')
const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const EDITABLE_TEXT = /^(?:title|intro\.(?:question|(?:say|goals)\.\d+)|story\.\d+\.(?:title|body)|background\.\d+\.(?:topic|body)|analysis\.\d+\.(?:ask|answer)|(?:think|practice|sources)\.\d+|quiz\.\d+\.(?:prompt|explain|options\.\d+)|claims\.\d+\.(?:text|source))$/

export function createStore({ root = DEFAULT_ROOT, out = DEFAULT_OUT } = {}) {
  const sources = () => readSources(root)
  const versionOf = (file) => hash(fs.readFileSync(file, 'utf8'))
  const lock = path.join(os.tmpdir(), `tjkim-source-${hash(path.resolve(root))}.lock`)

  function write(run) {
    let fd
    try { fd = fs.openSync(lock, 'wx') }
    catch (e) {
      if (e.code === 'EEXIST') throw new ApiError(409, '다른 원본을 저장 중입니다. 잠시 뒤 다시 저장해 주세요.')
      throw e
    }
    try { return run() }
    finally { fs.closeSync(fd); fs.unlinkSync(lock) }
  }

  function workspace() {
    const s = sources()
    const lectures = {}
    const items = {}
    const versions = {}
    for (const { file, data } of s.lectures) { lectures[data.id] = data; versions[`lecture:${data.id}`] = versionOf(file) }
    for (const { file, data } of s.items) { items[data.id] = data; versions[`item:${data.id}`] = versionOf(file) }
    return { curriculum: s.curriculum, lectures, items, versions }
  }

  // 여러 파일을 한꺼번에 쓰고, 사이트 자료를 만들지 못하면 모두 되돌린다
  function commit(writes) {
    const before = writes.map(({ file }) => (fs.existsSync(file) ? fs.readFileSync(file) : null))
    let touched = 0
    try {
      writes.forEach(({ file, text }, i) => {
        if (before[i] !== null) {
          const dir = path.join(root, '.history')
          fs.mkdirSync(dir, { recursive: true })
          const stamp = new Date().toISOString().replace(/[:.]/g, '-')
          fs.writeFileSync(path.join(dir, `${stamp}_${path.basename(path.dirname(file))}_${path.basename(file)}`), before[i])
        }
        fs.mkdirSync(path.dirname(file), { recursive: true })
        touched = i + 1
        fs.writeFileSync(file, text)
      })
      buildData({ root, out })
    } catch (e) {
      writes.slice(0, touched).forEach(({ file }, i) => (before[i] === null ? fs.rmSync(file, { force: true }) : fs.writeFileSync(file, before[i])))
      try { buildData({ root, out }) } catch { /* 원래부터 만들 수 없던 상태 */ }
      throw new ApiError(422, e.message)
    }
  }

  function checkBase(found, base) {
    if (found ? versionOf(found.file) !== base : Boolean(base)) {
      throw new ApiError(409, '그사이 원본 파일이 바뀌었습니다. 파일 내용을 다시 읽은 뒤 고쳐 주세요.')
    }
  }

  function saveLecture({ lecture, base }, { s = sources(), photo } = {}) {
    if (!isObject(lecture) || !LECTURE_ID.test(lecture.id ?? '')) throw new ApiError(400, '강의 번호가 올바르지 않습니다.')
    if (!STATUSES[lecture.status]) throw new ApiError(400, '알 수 없는 상태입니다.')
    for (const k of ['story', 'background', 'items', 'analysis', 'think', 'practice', 'quiz', 'claims', 'sources']) {
      if (!Array.isArray(lecture[k])) throw new ApiError(400, `${k} 항목의 모양이 다릅니다.`)
    }
    if (!isObject(lecture.intro) || !isObject(lecture.review)) throw new ApiError(400, '원고의 모양이 다릅니다.')
    const found = s.lectures.find((l) => l.data.id === lecture.id)
    checkBase(found, base)
    const next = structuredClone(lecture)
    const reset = dropReviewIfChanged(found?.data, next, ['status', 'review', 'interview'])
    const items = Object.fromEntries(s.items.map((i) => [i.data.id, i.data]))
    if (photo) items[photo.item.id] = photo.item
    const bad = blockers(next, items, next.status)
    if (bad.length) throw new ApiError(422, `${STATUSES[next.status].label} 상태로 올릴 수 없습니다: ${bad.map((c) => c.label).join(', ')}`)
    let file = found?.file
    if (!file) {
      if (!SLUG.test(next.slug ?? '')) throw new ApiError(400, '폴더 이름(slug)은 영문, 숫자, - 만 씁니다.')
      file = path.join(root, 'lectures', next.slug, 'lecture.yaml')
      if (fs.existsSync(file)) throw new ApiError(409, '같은 폴더 이름의 다른 강의가 있습니다.')
    }
    commit([...(photo?.writes ?? []), { file, text: toYaml(found?.file, next) }])
    return { reset, version: versionOf(file) }
  }

  function itemWrites({ item, base }, s, omitLecture) {
    if (!isObject(item) || !ITEM_ID.test(item.id ?? '')) throw new ApiError(400, '소장 번호는 영문, 숫자, -, _ 3~40자입니다.')
    if (!STATUSES[item.status]) throw new ApiError(400, '알 수 없는 상태입니다.')
    for (const k of ['facts', 'images', 'used_in']) if (!Array.isArray(item[k])) throw new ApiError(400, `${k} 항목의 모양이 다릅니다.`)
    if (!isObject(item.title) || !isObject(item.questions) || !isObject(item.rights)) throw new ApiError(400, '자료 카드의 모양이 다릅니다.')
    const found = s.items.find((i) => i.data.id === item.id)
    checkBase(found, base)
    const next = structuredClone(item)
    const reset = dropReviewIfChanged(found?.data, next, ['status', 'used_in'])
    const bad = itemBlockers(next, next.status)
    if (bad.length) throw new ApiError(422, `검증 완료로 올릴 수 없습니다: ${bad.join(', ')}`)
    const file = found?.file ?? path.join(root, 'items', `${next.id}.yaml`)
    const writes = [{ file, text: toYaml(found?.file, next) }]
    const lowered = []
    // 자료 카드의 검증이 풀리면 그 카드를 쓰는 공개 강의도 초안으로 내린다
    if (next.status !== 'reviewed') {
      for (const l of s.lectures) {
        if (l.data.id === omitLecture || l.data.status !== 'reviewed' || !l.data.items?.includes(next.id)) continue
        const down = { ...l.data, status: 'draft', review: { ...l.data.review, expert: null } }
        writes.push({ file: l.file, text: toYaml(l.file, down) })
        lowered.push(l.data.id)
      }
    }
    return { file, item: next, writes, reset, lowered }
  }

  function saveItem(args) {
    const { file, writes, reset, lowered } = itemWrites(args, sources())
    commit(writes)
    return { reset, lowered, version: versionOf(file) }
  }

  function imagePath(id, name) {
    if (!ITEM_ID.test(id ?? '') || !IMAGE.test(name ?? '')) throw new ApiError(400, '사진 이름은 영문, 숫자, -, _ 와 jpg, png, webp 만 씁니다.')
    return path.join(root, 'items', id, name)
  }

  function imageBytes(data) {
    const bytes = Buffer.from(String(data ?? ''), 'base64')
    const head = bytes.subarray(0, 12)
    const isImage = (head[0] === 0xff && head[1] === 0xd8) || head.subarray(1, 4).toString() === 'PNG' || head.subarray(8, 12).toString() === 'WEBP'
    if (!isImage) throw new ApiError(400, '사진 파일이 아닙니다.')
    return bytes
  }

  function saveImage({ id, name, data }) {
    const file = imagePath(id, name)
    const bytes = imageBytes(data)
    if (fs.existsSync(file)) throw new ApiError(409, '같은 이름의 사진이 이미 있습니다. 이름을 바꿔 올려 주세요.')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, bytes)
    return { name }
  }

  function findLecture(s, id) {
    const found = LECTURE_ID.test(id ?? '') && s.lectures.find((entry) => entry.data.id === id)
    if (!found) throw new ApiError(404, '원본이 있는 강의를 찾을 수 없습니다.')
    return found
  }

  function inlineLecture(id) {
    const s = sources()
    const found = findLecture(s, id)
    const { interview, ...lecture } = found.data
    const itemById = new Map(s.items.map(({ data }) => [data.id, data]))
    const items = lecture.items.map((itemId) => itemById.get(itemId)).filter(Boolean)
    return { lecture, items, base: versionOf(found.file) }
  }

  function saveInline({ id, base, change }) {
    const s = sources()
    const found = findLecture(s, id)
    checkBase(found, base)
    const lecture = structuredClone(found.data)
    let photo
    if (change?.kind === 'text') {
      const { path: keys, value } = change
      if (!Array.isArray(keys) || !keys.every((key) => typeof key === 'string' ? /^[a-z_]+$/.test(key) : Number.isSafeInteger(key) && key >= 0)
          || !EDITABLE_TEXT.test(keys.join('.')) || typeof value !== 'string') {
        throw new ApiError(400, '이 글 블록을 수정할 수 없습니다.')
      }
      const parent = keys.slice(0, -1).reduce((node, key) => node?.[key], lecture)
      const field = keys.at(-1)
      if (!parent || (typeof parent[field] !== 'string' && !/^claims\.\d+\.source$/.test(keys.join('.')))) {
        throw new ApiError(400, '수정할 글 블록을 찾을 수 없습니다.')
      }
      const next = value.trim()
      if (parent === lecture.intro && field === 'question' && lecture.intro.say[0]?.trim() === parent[field]?.trim()) {
        lecture.intro.say[0] = next
      }
      parent[field] = next
    } else if (change?.kind === 'photo') {
      const { target, ref, upload } = change
      const attachment = isObject(target) && typeof target.card === 'string' && lecture.items.includes(target.card) ? target.card : null
      const story = Number.isSafeInteger(target?.story) && lecture.story[target.story]
      const index = target?.plate
      if (!attachment && (!story || !Number.isSafeInteger(index) || index < 0 || index > (story.plates?.length ?? 0))) {
        throw new ApiError(400, '수정할 도판을 찾을 수 없습니다.')
      }
      let [itemId, filename, extra] = typeof ref === 'string' ? ref.split('/') : []
      if (upload) itemId = upload.item
      const itemFile = lecture.items.includes(itemId) && s.items.find(({ data }) => data.id === itemId)
      if (!itemFile || (attachment && attachment !== itemId)) throw new ApiError(400, '이 강의의 소장품 사진을 골라 주세요.')
      if (upload) {
        const ext = String(upload.name ?? '').split('.').at(-1)?.toLowerCase()
        filename = `lecture-${id.toLowerCase()}-${crypto.randomBytes(8).toString('hex')}.${ext}`
        const file = imagePath(itemId, filename)
        const bytes = imageBytes(upload.data)
        const alt = String(upload.alt ?? '').trim() || itemFile.data.title.korean || itemFile.data.title.original || itemId
        const item = { ...itemFile.data, images: [...itemFile.data.images, { file: filename, title: '', korean: alt, alt }] }
        photo = itemWrites({ item, base: versionOf(itemFile.file) }, s, id)
        photo.writes.unshift({ file, text: bytes })
      } else if (extra !== undefined || !itemFile.data.images.some((image) => image.file === filename)) {
        throw new ApiError(400, '선택한 소장품 사진을 찾을 수 없습니다.')
      }
      if (attachment) lecture.item_covers = { ...lecture.item_covers, [attachment]: filename }
      else {
        story.plates ??= []
        story.plates[index] = `${itemId}/${filename}`
      }
    } else throw new ApiError(400, '수정할 내용을 찾을 수 없습니다.')
    const { reset } = saveLecture({ lecture, base }, { s, photo })
    return { ...inlineLecture(id), reset }
  }

  return {
    workspace, imagePath, inlineLecture,
    saveLecture: (args) => write(() => saveLecture(args)),
    saveItem: (args) => write(() => saveItem(args)),
    saveImage: (args) => write(() => saveImage(args)),
    saveInline: (args) => write(() => saveInline(args)),
  }
}

/** 확인이나 검증을 받은 뒤 내용이 바뀌면 그 기록은 더 이상 맞지 않는다. 초안으로 되돌린다 */
function dropReviewIfChanged(before, next, skip) {
  if (!before || before.status === 'draft') return false
  const content = (v) => Object.fromEntries(Object.entries(v).filter(([k]) => !skip.includes(k)).sort(([a], [b]) => a.localeCompare(b)))
  if (same(content(before), content(next))) return false
  next.status = 'draft'
  if (next.review) next.review = { owner: null, expert: null, checks: [] }
  return true
}

/** 기존 파일의 주석을 되도록 남기면서 새 값을 옮긴다 */
export function toYaml(file, value) {
  if (!file || !fs.existsSync(file)) return YAML.stringify(value, { lineWidth: 0 })
  const doc = YAML.parseDocument(fs.readFileSync(file, 'utf8'))
  doc.contents = merge(doc, doc.contents, value)
  return doc.toString({ lineWidth: 0 })
}

function merge(doc, node, value) {
  if (node && same(node.toJSON(), value)) return node
  if (YAML.isMap(node) && isObject(value)) {
    node.items = node.items.filter((p) => value[String(p.key)] !== undefined)
    for (const [k, v] of Object.entries(value)) {
      if (v === undefined) continue
      const pair = node.items.find((p) => String(p.key) === k)
      if (pair) pair.value = merge(doc, pair.value, v)
      else node.items.push(doc.createPair(k, v))
    }
    if (node.items.length) node.flow = node.flow && Object.values(value).every((v) => typeof v !== 'object')
    return node
  }
  if (YAML.isSeq(node) && Array.isArray(value)) {
    const old = node.items
    node.items = value.map((v, i) => (old[i] ? merge(doc, old[i], v) : doc.createNode(v)))
    if (!old.length) node.flow = false
    return node
  }
  const created = doc.createNode(value)
  if (node?.comment) created.comment = node.comment
  if (node?.commentBefore) created.commentBefore = node.commentBefore
  return created
}

/** Vite 개발 서버에 끼우는 부분 */
export function studioApi(options = {}) {
  const store = createStore(options)
  const LIMIT = 15 * 1024 * 1024
  return {
    name: 'studio-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url, 'http://local')
        const send = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(body)) }
        const photo = url.pathname.match(/^\/data\/items\/([^/]+)\/([^/]+)$/)
        const inline = url.pathname.match(/^\/__api\/lecture-inline(?:\/([^/]+))?$/)
        if (options.inlineOnly && !inline) return next()
        if (!photo && !url.pathname.startsWith('/__api/')) return next()
        try {
          guard(req)
          if (photo && req.method === 'GET') {
            const file = store.imagePath(photo[1], photo[2])
            if (!fs.existsSync(file)) return send(404, { error: '없는 사진' })
            res.setHeader('Content-Type', `image/${path.extname(file).slice(1).toLowerCase().replace('jpg', 'jpeg')}`)
            return res.end(fs.readFileSync(file))
          }
          if (req.method === 'GET' && inline?.[1]) {
            res.setHeader('Cache-Control', 'no-store')
            return send(200, store.inlineLecture(inline[1]))
          }
          if (req.method === 'GET' && url.pathname === '/__api/workspace') return send(200, store.workspace())
          const act = { '/__api/lecture': store.saveLecture, '/__api/item': store.saveItem, '/__api/image': store.saveImage, '/__api/lecture-inline': store.saveInline }[url.pathname]
          if (req.method !== 'PUT' || !act) return send(404, { error: '없는 주소' })
          const chunks = []
          let size = 0
          req.on('data', (c) => { size += c.length; if (size <= LIMIT) chunks.push(c) })
          req.on('end', () => {
            try {
              if (size > LIMIT) throw new ApiError(413, '파일이 너무 큽니다 (15MB 까지).')
              send(200, act(JSON.parse(Buffer.concat(chunks).toString('utf8'))))
            } catch (e) { send(e.status ?? (e instanceof SyntaxError ? 400 : 500), { error: e.message }) }
          })
        } catch (e) { send(e.status ?? 500, { error: e.message }) }
      })
    },
  }
}

/** 다른 웹페이지가 이 PC 의 저장 주소를 부르지 못하게 한다 */
export function guard(req) {
  const host = req.headers.host ?? ''
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) throw new ApiError(403, '이 PC 에서만 쓸 수 있습니다.')
  if (req.method === 'GET') return
  const origin = req.headers.origin
  if (!siteOrigins.includes(origin)) throw new ApiError(403, '다른 곳에서 보낸 저장 요청입니다.')
  if (req.headers['x-studio'] !== '1' || !String(req.headers['content-type']).startsWith('application/json')) {
    throw new ApiError(403, '자료 만들기 화면에서만 저장할 수 있습니다.')
  }
}
