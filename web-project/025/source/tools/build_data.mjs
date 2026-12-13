// 원본(project/lecture) → 사이트 자료(app/public/data). 기획서 12절 "자료가 흐르는 길".
//   npm run data              이 PC 용 (검수 전 초안 포함)
//   npm run data -- --public  공개용 (reviewed 만)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'
import { blockers, itemBlockers, STATUSES } from '../src/shared/rules.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
export const DEFAULT_ROOT = path.resolve(here, '../curriculum')
export const DEFAULT_OUT = path.resolve(here, '../../data')

const read = (f) => YAML.parse(fs.readFileSync(f, 'utf8'))
const dirs = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : [])

/** 원본을 읽는다. 자료 만들기 서버도 함께 쓴다 */
export function readSources(root = DEFAULT_ROOT) {
  const curriculum = read(path.join(root, 'curriculum.yaml'))
  const lectures = dirs(path.join(root, 'lectures'))
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(root, 'lectures', e.name, 'lecture.yaml')))
    .map((e) => path.join(root, 'lectures', e.name, 'lecture.yaml'))
    .sort()
    .map((file) => ({ file, data: read(file) }))
  const items = dirs(path.join(root, 'items'))
    .filter((e) => e.isFile() && e.name.endsWith('.yaml'))
    .map((e) => path.join(root, 'items', e.name))
    .sort()
    .map((file) => ({ file, data: read(file) }))
  return { curriculum, lectures, items }
}

// preview: 검수 전 초안을 검토용으로 인터넷에 올릴 때. 내용은 이 PC 용과 같고, 화면에 초안 안내 띠가 붙는다
export function buildData({ root = DEFAULT_ROOT, out = DEFAULT_OUT, publicMode = false, preview = false } = {}) {
  const src = readSources(root)
  const ids = new Set([...src.curriculum.parts.flatMap((p) => p.lectures), ...src.curriculum.appendix].map((l) => l.id))
  const errors = []

  const items = {}
  for (const { file, data } of src.items) {
    const name = path.basename(file, '.yaml')
    if (data?.id !== name) errors.push(`${name}.yaml: id 가 파일 이름과 다릅니다`)
    else if (!STATUSES[data.status]) errors.push(`${name}: 알 수 없는 status "${data.status}"`)
    else {
      const bad = itemBlockers(data, data.status)
      if (bad.length) errors.push(`${name}: reviewed 인데 빠진 것: ${bad.join(', ')}`)
      for (const im of imageFiles(data)) {
        if (path.basename(im) !== im) errors.push(`${name}: 사진 이름에 경로를 쓸 수 없습니다 (${im})`)
        else if (!fs.existsSync(path.join(root, 'items', name, im))) errors.push(`${name}: 사진 파일 없음 ${im}`)
      }
      items[data.id] = data
    }
  }

  const lectures = {}
  for (const { file, data } of src.lectures) {
    const where = path.relative(root, file)
    if (!ids.has(data?.id)) errors.push(`${where}: 커리큘럼에 없는 id "${data?.id}"`)
    else if (lectures[data.id]) errors.push(`${where}: 같은 id 의 원본이 둘입니다 (${data.id})`)
    else if (!STATUSES[data.status]) errors.push(`${where}: 알 수 없는 status "${data.status}"`)
    else {
      for (const ref of data.items ?? []) if (!items[ref]) errors.push(`${data.id}: 없는 자료 카드 ${ref}`)
      // reviewed 는 규칙을 모두 지켜야 한다 (G4). 사장님 확인 단계의 빠진 것은 알려만 준다
      const bad = blockers(data, items, data.status)
      if (data.status === 'reviewed' && bad.length) errors.push(`${data.id}: reviewed 인데 빠진 것: ${bad.map((c) => c.label).join(', ')}`)
      lectures[data.id] = data
    }
  }
  if (errors.length) throw new Error(errors.join('\n'))

  const open = (x) => !publicMode || x.status === 'reviewed'
  const shownItems = Object.values(items).filter(open)
  const shownLectures = Object.values(lectures).filter(open)

  // 지난 결과를 지운다. 남아 있으면 초안이 공개판에 섞일 수 있다
  fs.rmSync(out, { recursive: true, force: true })
  fs.mkdirSync(path.join(out, 'lectures'), { recursive: true })
  fs.mkdirSync(path.join(out, 'items'), { recursive: true })
  const write = (f, v) => fs.writeFileSync(path.join(out, f), JSON.stringify(v))

  for (const l of shownLectures) {
    const { interview, ...rest } = l // 인터뷰 기록은 사이트에 내보내지 않는다
    // 예전 판 (versions/<id>/v*.json). 강의 화면에서 지금 글과 나란히 본다. 검증을 마친 공개판에는 넣지 않는다
    const vdir = path.join(root, 'versions', l.id)
    if (!publicMode && fs.existsSync(vdir)) {
      rest.versions = fs.readdirSync(vdir).filter((f) => /^v\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))).flatMap((f) => {
        try {
          const v = JSON.parse(fs.readFileSync(path.join(vdir, f), 'utf8'))
          const { interview: _i, versions: _v, ...lecture } = v.lecture ?? {}
          return [{ name: v.name, label: v.label, saved: v.saved, note: v.note, lecture }]
        } catch { errors.push(`versions/${l.id}/${f}: 읽을 수 없습니다`); return [] }
      })
    }
    write(`lectures/${l.id}.json`, rest)
  }
  for (const it of shownItems) {
    write(`items/${it.id}.json`, { ...it, used_in: it.used_in ?? [] })
    for (const im of imageFiles(it)) {
      fs.mkdirSync(path.join(out, 'items', it.id), { recursive: true })
      fs.copyFileSync(path.join(root, 'items', it.id, im), path.join(out, 'items', it.id, im))
    }
  }
  const site = {
    mode: publicMode ? 'public' : 'local',
    preview: !publicMode && preview,
    curriculum: src.curriculum,
    lectures: Object.fromEntries(shownLectures.map((l) => [l.id, { status: l.status, items: l.items ?? [] }])),
    items: shownItems.map((it) => ({ id: it.id, status: it.status, title: it.title, cover: it.images?.[0]?.file ?? null, used_in: it.used_in ?? [] })),
    clueItem: shownItems.find((it) => it.clue)?.id ?? null,
  }
  write('site.json', site)
  return { lectures: shownLectures.length, items: shownItems.length, site }
}

function imageFiles(item) {
  const files = (item.images ?? []).map((i) => i.file)
  if (item.clue) files.push(item.clue.image, item.clue.title_image)
  return [...new Set(files.filter(Boolean))]
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const publicMode = process.argv.includes('--public')
  try {
    const preview = process.argv.includes('--preview')
    const r = buildData({ publicMode, preview, root: process.env.LECTURE_ROOT || DEFAULT_ROOT, out: process.env.DATA_OUT || DEFAULT_OUT })
    console.log(`${publicMode ? '공개용' : preview ? '검토용 공개(초안 포함)' : '이 PC 용'} 자료: 강의 ${r.lectures}편, 자료 카드 ${r.items}장`)
  } catch (e) {
    console.error(e.message)
    process.exit(1)
  }
}
