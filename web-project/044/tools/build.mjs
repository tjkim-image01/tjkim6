// 044 · items/*.md → data/items.json (화면과 음성 도구가 읽는다).   실행: node tools/build.mjs
// md 형식은 00.기획서.md 4절. 머리(--- 사이)는 YAML, 아래는 "## 제목" 으로 나눈 글이다.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import crypto from 'node:crypto'

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// yaml 은 025 강의 사이트가 쓰는 것을 빌려 쓴다 (새로 설치하지 않는다)
const YAML = createRequire(path.resolve(SITE, '../025/source/package.json'))('yaml')
export const LANGS = ['ko', 'en', 'zh-CN', 'zh-TW', 'zh-HK', 'vi', 'fr', 'de', 'id', 'ja', 'th', 'hi', 'es', 'ru']
const MATCH = ['확실', '유력', '추정', '엑셀에 없음']
const readJSON = (file, fallback={}) => { try {return JSON.parse(fs.readFileSync(file, 'utf8'))} catch {return fallback} }
const sha256 = text => crypto.createHash('sha256').update(text).digest('hex')
const sha1short = text => crypto.createHash('sha1').update(text).digest('hex').slice(0,10)
const practiceKo = readJSON(path.join(SITE, 'data/typecast-practice.json'))
const practiceEn = readJSON(path.join(SITE, 'data/typecast-en-practice.json'))
const packEn = readJSON(path.join(SITE, 'data/i18n/en.json'))
const CPS = 5.6 // 한국어 기계 음성이 1초에 읽는 글자 수 (빈칸 포함). 음성이 없을 때 길이를 어림한다

const errors = []
const sectionsOf = (body) => {
  const out = {}
  let name = null
  for (const line of body.split('\n')) {
    const m = /^##\s+(.+?)\s*$/.exec(line)
    if (m) { name = m[1]; out[name] = []; continue }
    if (name) out[name].push(line)
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join('\n').trim()]))
}
const paras = (s) => (s ?? '').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean)
const bullets = (s) => (s ?? '').split('\n').map((l) => l.replace(/^\s*[-*]\s+/, '').trim()).filter(Boolean)
const links = (s) => [...(s ?? '').matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => [m[1], m[2]])
function seconds(file) {
  try { return Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' })) * 10) / 10 } catch { return null }
}

const files = fs.readdirSync(path.join(SITE, 'items')).filter((f) => f.endsWith('.md') && !f.startsWith('_')).sort()
const items = []
for (const f of files) {
  const raw = fs.readFileSync(path.join(SITE, 'items', f), 'utf8')
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw)
  if (!m) { errors.push(`${f}: 머리(---)가 없습니다`); continue }
  let head
  try { head = YAML.parse(m[1]) } catch (e) { errors.push(`${f}: 머리를 읽을 수 없습니다 (${e.message.split('\n')[0]})`); continue }
  const sec = sectionsOf(m[2])
  const script = paras(sec['이야기'])
  for (const k of ['id', 'key', 'title', 'zone', 'match']) if (head[k] === undefined || head[k] === '') errors.push(`${f}: ${k} 가 없습니다`)
  if (head.match && !MATCH.includes(head.match)) errors.push(`${f}: match 는 ${MATCH.join(' | ')} 가운데 하나입니다`)
  if (!/^[a-z0-9-]{1,60}$/.test(head.key ?? '')) errors.push(`${f}: key 는 영어 소문자, 숫자, 줄표입니다`)
  if (!script.length) errors.push(`${f}: "## 이야기"가 비었습니다`)
  const photos = (head.photos ?? []).map((p) => ({ file: `media/items/${head.key}/${p.file}`, note: p.note ?? '', credit: p.credit ?? '' }))
  for (const p of photos) if (!fs.existsSync(path.join(SITE, p.file))) errors.push(`${f}: 사진 파일이 없습니다 ${p.file}`)
  const chars = script.join(' ').length
  const audio = {}
  for (const lang of LANGS) {
    const rel = `media/audio/${lang}/${head.key}.mp3`
    if (!fs.existsSync(path.join(SITE, rel))) continue
    const bodyAfter = (sec['듣고 나서'] ?? '').replace(/\s*\n\s*/g, ' ')
    if (lang === 'ko' && practiceKo[head.key] && practiceKo[head.key].text_sha256 !== sha256([head.title,...script].join('\n\n'))) continue
    if (lang !== 'ko') {
      const practice = lang === 'en' ? practiceEn : readJSON(path.join(SITE,`data/typecast-${lang}-practice.json`))
      if (practice[head.key]) {
        const pack = lang === 'en' ? packEn : readJSON(path.join(SITE,`data/i18n/${lang}.json`))
        const tr = pack.items?.[head.key]
        const src = readJSON(path.join(SITE,`data/i18n/src/${lang}`,`${head.key}.json`))
        const mark = sha1short([head.title,head.label ?? '',head.where ?? '',...script,bodyAfter].join('\n'))
        if (!tr || src.src !== mark || practice[head.key].text_sha256 !== sha256([tr.title,...tr.script].join('\n\n'))) continue
      }
    }
    audio[lang] = { file: rel, seconds: seconds(path.join(SITE, rel)) }
  }
  items.push({
    id: head.id, key: head.key, title: head.title, label: head.label ?? '', zone: head.zone, where: head.where ?? '',
    item_no: head.item_no ?? '', match: head.match, video: head.video ?? [], angles: head.angles ?? [],
    ...(head.price_krw ? { price_krw: head.price_krw } : {}),
    photos, status: head.status ?? 'draft',
    script, after: (sec['듣고 나서'] ?? '').replace(/\s*\n\s*/g, ' '),
    seen: sec['영상에서 보이는 모습'] ?? '', excel: sec['엑셀 기록'] ?? '', research: sec['조사한 것'] ?? '',
    sources: links(sec['조사한 것']), checks: bullets(sec['확인할 것']).filter((x) => !/^없음\.?$/.test(x)),
    chars, seconds: audio.ko?.seconds ?? Math.round(chars / CPS), audio, source_file: `items/${f}`,
  })
}
const dup = (k) => items.map((x) => x[k]).filter((v, i, a) => a.indexOf(v) !== i)
if (dup('id').length) errors.push(`안내 번호가 겹칩니다: ${[...new Set(dup('id'))].join(', ')}`)
if (dup('key').length) errors.push(`key 가 겹칩니다: ${[...new Set(dup('key'))].join(', ')}`)
items.sort((a, b) => a.id - b.id)

// 번역: data/i18n/<언어>.json 에 있는 글이 원문과 문단 수가 같은지 본다
const i18n = {}
for (const lang of LANGS.filter((l) => l !== 'ko')) {
  const file = path.join(SITE, 'data/i18n', `${lang}.json`)
  if (!fs.existsSync(file)) continue
  try {
    const t = JSON.parse(fs.readFileSync(file, 'utf8'))
    const have = Object.keys(t.items ?? {})
    for (const it of items) {
      const x = t.items?.[it.key]
      if (x && (x.script ?? []).length !== it.script.length) errors.push(`${lang}: ${it.key} 의 문단 수가 원문과 다릅니다 (${(x.script ?? []).length} / ${it.script.length})`)
    }
    i18n[lang] = { items: have.filter((k) => items.some((x) => x.key === k)).length, ui: Boolean(t.ui) }
  } catch (e) { errors.push(`${lang}.json 을 읽을 수 없습니다 (${e.message})`) }
}

if (errors.length) { console.error('고칠 것:\n- ' + errors.join('\n- ')); process.exit(1) }
const zones = [...new Set(items.map((x) => x.zone))]
const now = new Date()
const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
fs.mkdirSync(path.join(SITE, 'data'), { recursive: true })
fs.writeFileSync(path.join(SITE, 'data/items.json'), JSON.stringify({ built: stamp, langs: LANGS, zones, i18n, items }) + '\n')
const withAudio = (l) => items.filter((x) => x.audio[l]).length
console.log(`이야기 ${items.length}편, 구역 ${zones.length}곳, 한국어 음성 ${withAudio('ko')}편, 번역 ${Object.entries(i18n).map(([l, v]) => `${l} ${v.items}`).join(' · ') || '없음'}`)
