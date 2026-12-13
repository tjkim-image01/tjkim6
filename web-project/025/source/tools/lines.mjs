// 강의 화면의 줄 번호로 원본의 자리를 찾는다. 사용자가 "2-01 줄 12"처럼 말하면 이것으로 찾아 고친다.
//   node tools/lines.mjs 2-01            모든 줄
//   node tools/lines.mjs 2-01 12 15      12번과 15번 줄 (원본 파일의 줄 위치까지)
//   node tools/lines.mjs 2-01 --v1 3     예전 판(v1)의 3번 줄
import fs from 'node:fs'
import path from 'node:path'
import { readSources, DEFAULT_ROOT } from './build_data.mjs'
import { lectureLines } from '../src/shared/lines.mjs'

const args = process.argv.slice(2)
const id = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a))
const ver = args.find((a) => /^--v\d+$/.test(a))?.slice(2)
const want = args.filter((a) => /^\d+$/.test(a)).map(Number)
if (!id) { console.error('강의 번호를 주세요. 예: node tools/lines.mjs 2-01 12'); process.exit(1) }

const src = readSources(DEFAULT_ROOT)
const hit = src.lectures.find((x) => x.data.id === id)
if (!hit) { console.error(`강의 원본이 없습니다: ${id}`); process.exit(1) }
let lecture = hit.data
let file = hit.file
if (ver) {
  file = path.join(DEFAULT_ROOT, 'versions', id, `${ver}.json`)
  if (!fs.existsSync(file)) { console.error(`예전 판이 없습니다: ${file}`); process.exit(1) }
  lecture = JSON.parse(fs.readFileSync(file, 'utf8')).lecture
}
const lines = lectureLines(lecture)
const raw = fs.readFileSync(file, 'utf8').split('\n')
const fileLine = (text) => {
  const probe = text.trim().slice(0, 24)
  const i = raw.findIndex((r) => r.includes(probe))
  return i >= 0 ? i + 1 : null
}
const pick = want.length ? lines.filter((x) => want.includes(x.n)) : lines
for (const x of pick) {
  const at = want.length ? fileLine(x.text) : null
  console.log(`줄 ${x.n}  [${x.where}]  (${x.key}${at ? `, ${path.relative(process.cwd(), file)}:${at}` : ''})\n   ${x.text}`)
}
const missing = want.filter((n) => !lines.some((x) => x.n === n))
if (missing.length) console.log(`\n없는 줄: ${missing.join(', ')} (이 강의는 ${lines.length}줄)`)
