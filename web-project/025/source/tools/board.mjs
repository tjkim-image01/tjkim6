// 오른쪽 도구 막대의 두 목록. 이 PC 에서만 쓴다 (개발 서버).
//   기준 (criteria):     글을 쓰고 검토할 때 지킬 것. 한 줄에 하나. "찾을 말"을 넣으면 검사 도구가 경고를 띄운다.
//   참고 (references):   Claude 가 알고 있었으면 하는 것. 링크, 사람, 사정 등. 작업을 시작할 때 읽는다.
// 파일: project/requests/criteria.json, project/requests/references.json (대화창 글과 같은 폴더)
//   읽기: node project-homepage/h001/tools/board.mjs [criteria|references]
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const KINDS = { criteria: '기준', references: '참고 자료' }
const MAX = 1000
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)
const words = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/[,，、]/)).map((w) => clean(w, 40)).filter(Boolean).slice(0, 40)

// 2026-11-27 사용자 요청으로 처음부터 넣어 두는 기준. 화면에서 고치거나 지울 수 있다.
const COMMON = ['단기', '음력', '양력', '6·25', '육이오', '광복', '해방', '새마을운동', '국민학교', '보릿고개', '설날', '추석', '한글날', '삼일절', '3·1운동', '일제강점기', '창씨개명', '피란', '피난민', '휴전선', '판문점', '이산가족', '88올림픽', '서울올림픽', 'IMF', '외환위기', '금 모으기', '통행금지', '삐삐', '연탄', '전차', '우표', '엽서', '족보', '호적', '주민등록', '조선총독부', '경성', '을사늑약', '경술국치', '임진왜란', '세종대왕', '훈민정음', '태극기', '애국가']
export const DEFAULT_CRITERIA = [
  { text: '독자가 아는 것은 설명하지 않는다. 40~60대 한국인이 다 아는 말(상식 목록)은 풀어 쓰지 않고 그냥 쓴다. 상식 목록은 아래 \"찾을 말\"이며, 고치기로 늘릴 수 있다.', find: COMMON, with: ['서기로', '서기 ', '환산', '이란 ', '뜻합니다', '뜻입니다', '말합니다', '가리킵니다', '이라고 합니다', '를 더한', '을 더한', '를 뺀', '을 뺀'] },
  { text: '본문과 근거를 나눈다. 환산, 추정, 출처, "모릅니다"는 사실 확인 표(claims)에만 적고, 본문에는 결론만 사람 말투로 쓴다. 예: "1950년, 단기로 적힌 쪽지입니다."', find: ['환산하면', '환산', '이라면 서기', '이면 서기', '으로 추정', '로 추정', '추정됩니다'] },
  { text: '"모른다"는 이야기에 꼭 필요할 때 한 번만 쓴다. "누구인지는 모릅니다"가 이야기의 핵심(수수께끼)이면 남기고, 아니면 뺀다.', find: ['모릅니다', '알 수 없습니다', '확인되지 않', '로 보이는', '으로 보이는', '추정'], limit: 2 },
  { text: '설명조를 쓰지 않는다. "환산하면", "즉", "다시 말해", "~라는 뜻입니다" 같은 말 대신 바로 말한다.', find: ['즉,', '즉 ', '다시 말해', '라는 뜻입니다', '라는 뜻이', '이라는 뜻', '환산하면'] },
]

const here = path.dirname(fileURLToPath(import.meta.url))
export const DEFAULT_DIR = path.resolve(here, '../requests')

export function createBoard({ dir = process.env.REQUESTS_FILE ? path.dirname(process.env.REQUESTS_FILE) : DEFAULT_DIR } = {}) {
  const file = (kind) => {
    if (!KINDS[kind]) throw Object.assign(new Error('없는 목록입니다.'), { status: 404 })
    return path.join(dir, `${kind}.json`)
  }
  const newId = (kind) => `${kind === 'criteria' ? 'c' : 'n'}-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`
  function write(kind, items) {
    fs.mkdirSync(dir, { recursive: true })
    const tmp = `${file(kind)}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(items, null, 2) + '\n')
    fs.renameSync(tmp, file(kind))
    return items
  }
  function list(kind) {
    const f = file(kind)
    if (!fs.existsSync(f)) {
      if (kind !== 'criteria') return []
      const at = new Date().toISOString()
      return write(kind, DEFAULT_CRITERIA.map((c, i) => ({ id: `c-default-${i + 1}`, at, updated: at, by: 'default', ...c })))
    }
    try { const v = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(v) ? v : [] } catch { return [] }
  }
  const shape = (kind, o, old = {}) => {
    const text = clean(o.text, MAX + 1)
    if (!text) throw Object.assign(new Error('내용을 적어 주세요.'), { status: 400 })
    if (text.length > MAX) throw Object.assign(new Error(`한 줄에 ${MAX}자까지 적을 수 있습니다.`), { status: 413 })
    const out = { ...old, text, updated: new Date().toISOString() }
    if (kind === 'criteria') {
      if ('find' in o) { const f = words(o.find); if (f.length) out.find = f; else delete out.find }
      if ('with' in o) { const w = words(o.with); if (w.length) out.with = w; else delete out.with }
      if ('limit' in o) { const n = Number(o.limit); if (n >= 1) out.limit = Math.floor(n); else delete out.limit }
    }
    return out
  }
  function add(kind, o = {}) {
    const items = list(kind)
    const at = new Date().toISOString()
    const item = { id: newId(kind), at, ...shape(kind, o) }
    write(kind, [...items, item])
    return item
  }
  function update(kind, id, o = {}) {
    const items = list(kind)
    const i = items.findIndex((x) => x.id === id)
    if (i < 0) throw Object.assign(new Error('없는 항목입니다.'), { status: 404 })
    items[i] = shape(kind, o, items[i])
    write(kind, items)
    return items[i]
  }
  function remove(kind, id) {
    const items = list(kind)
    if (!items.some((x) => x.id === id)) throw Object.assign(new Error('없는 항목입니다.'), { status: 404 })
    write(kind, items.filter((x) => x.id !== id))
    return { deleted: id }
  }
  return { list, add, update, remove, file }
}

/** 강의 원본에서 독자가 읽는 글만 모은다 (사실 확인 표, 출처, 인터뷰는 빼고) */
export function lectureTexts(l) {
  const out = []
  const put = (where, t) => { if (typeof t === 'string' && t.trim()) out.push({ where, text: t }) }
  put('여는 질문', l.intro?.question)
  put('여는 말', l.intro?.say)
  for (const g of l.intro?.goals ?? []) put('강의 목표', g)
  ;(l.story ?? []).forEach((s, i) => { put(`이야기 ${i + 1} 질문`, s.ask); put(`이야기 ${i + 1}`, s.body) })
  ;(l.background ?? []).forEach((b, i) => put(`역사적 배경 ${i + 1}`, b.body))
  ;(l.analysis ?? []).forEach((a, i) => { put(`가치 분석 ${i + 1} 질문`, a.ask); put(`가치 분석 ${i + 1}`, a.answer) })
  ;(l.think ?? []).forEach((t, i) => put(`생각하기 ${i + 1}`, t))
  ;(l.practice ?? []).forEach((t, i) => put(`실전 수집 ${i + 1}`, t))
  ;(l.quiz ?? []).forEach((q, i) => { put(`퀴즈 ${i + 1}`, q.prompt); put(`퀴즈 ${i + 1} 풀이`, q.explain) })
  return out
}

/** 기준의 "찾을 말"로 글을 훑어 경고를 만든다. 막지는 않는다 */
export function criteriaWarnings(l, criteria) {
  const warn = []
  const texts = lectureTexts(l)
  criteria.forEach((c, ci) => {
    if (!c.find?.length) return
    for (const t of texts) {
      for (const para of t.text.split(/\n+/).filter((p) => p.trim())) { // 사이트와 같이 줄바꿈 하나가 한 문단
        const sentences = para.split(/(?<=[.?!])\s+/)
        if (c.limit) {
          const hits = c.find.reduce((n, w) => n + para.split(w).length - 1, 0)
          if (hits > c.limit) warn.push({ n: ci + 1, criterion: c.text, where: t.where, word: c.find.filter((w) => para.includes(w)).join(', '), sentence: `한 문단에 ${hits}번: ${para.slice(0, 80)}…` })
          continue
        }
        for (const s of sentences) {
          const w = c.find.find((x) => s.includes(x))
          if (!w) continue
          if (c.with?.length && !c.with.some((x) => s.includes(x))) continue
          warn.push({ n: ci + 1, criterion: c.text, where: t.where, word: w, sentence: s.trim() })
        }
      }
    }
  })
  return warn
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const board = createBoard()
  for (const kind of process.argv[2] ? [process.argv[2]] : Object.keys(KINDS)) {
    const items = board.list(kind)
    console.log(`\n■ ${KINDS[kind]} ${items.length}개  (${board.file(kind)})`)
    items.forEach((x, i) => console.log(`${i + 1}. ${x.text}${x.find ? `\n   찾을 말: ${x.find.join(', ')}${x.with ? ` / 함께: ${x.with.join(', ')}` : ''}${x.limit ? ` / 한 문단 ${x.limit}번 넘으면` : ''}` : ''}  (${x.updated?.slice(0, 10) ?? ''})`))
  }
}
