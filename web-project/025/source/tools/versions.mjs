// 강의 원고의 판을 쌓는다. 다시 쓰기 전에 지금 글을 다음 번호의 판으로 보관한다.
// 강의 화면의 "왼쪽 글 / 오른쪽 글" 드롭다운이 이 판들을 보여 준다.
//   node tools/versions.mjs save 1-01 "훅을 고치기 전"    지금 글을 v<다음 번호> 로 보관
//   node tools/versions.mjs list [1-01]                  보관한 판
import fs from 'node:fs'
import path from 'node:path'
import { readSources, DEFAULT_ROOT } from './build_data.mjs'

const [cmd, id, ...rest] = process.argv.slice(2)
const root = path.join(DEFAULT_ROOT, 'versions')
const names = (lid) => (fs.existsSync(path.join(root, lid)) ? fs.readdirSync(path.join(root, lid)) : [])
  .filter((f) => /^v\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)))

if (cmd === 'save' && id) {
  const hit = readSources(DEFAULT_ROOT).lectures.find((x) => x.data.id === id)
  if (!hit) { console.error(`강의 원본이 없습니다: ${id}`); process.exit(1) }
  const n = Math.max(0, ...names(id).map((f) => parseInt(f.slice(1)))) + 1
  const { interview, versions, ...lecture } = hit.data
  const now = new Date()
  const saved = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  fs.mkdirSync(path.join(root, id), { recursive: true })
  const file = path.join(root, id, `v${n}.json`)
  fs.writeFileSync(file, JSON.stringify({ name: `v${n}`, label: rest.join(' ') || '보관한 글', saved, note: rest.join(' '), lecture }, null, 2) + '\n')
  console.log(`보관했습니다: ${path.relative(process.cwd(), file)}. 이제 지금 글은 v${n + 1} 입니다. 화면에 보이려면 npm run data`)
} else {
  for (const lid of id ? [id] : fs.existsSync(root) ? fs.readdirSync(root).filter((d) => fs.statSync(path.join(root, d)).isDirectory()) : []) {
    for (const f of names(lid)) { const v = JSON.parse(fs.readFileSync(path.join(root, lid, f), 'utf8')); console.log(`${lid} ${v.name}  ${v.saved ?? ''}  ${v.label}  ${v.note && v.note !== v.label ? v.note : ''}`) }
  }
}
