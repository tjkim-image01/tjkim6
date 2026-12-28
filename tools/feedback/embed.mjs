// 모든 HTML 끝에 "고칠 것 적기" 대화창을 넣는다. 공개 사이트(GitHub Pages)에는 서버가 없어서 파일에 직접 넣어야 한다.
// 여러 번 돌려도 된다 (이미 있으면 주소만 맞춘다). 화면을 새로 만들거나 다시 빌드한 뒤에 돌린다.
//   node tools/feedback/embed.mjs                 전체
//   node tools/feedback/embed.mjs web-project/025 폴더 하나
//   node tools/feedback/embed.mjs --remove        모두 빼기
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const args = process.argv.slice(2)
const remove = args.includes('--remove')
const start = path.resolve(ROOT, args.find((a) => !a.startsWith('--')) ?? '.')
// 넣지 않는 곳: 설치한 꾸러미, 화면 코드의 틀(빌드가 다시 만든다), 로컬 관리 화면, 도구
const SKIP = [/(^|\/)node_modules\//, /(^|\/)\.[^/]+\//, /^web-project\/025\/source\//, /^web-project\/035\/db\//, /^tools\//]
const TAG = /<script\b[^>]*\bdata-tj-feedback\b[^>]*><\/script>\n?/gi

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    const rel = path.relative(ROOT, full).split(path.sep).join('/')
    if (e.isDirectory()) { if (!SKIP.some((r) => r.test(rel + '/'))) yield* walk(full) }
    else if (/\.html?$/i.test(e.name) && !SKIP.some((r) => r.test(rel))) yield full
  }
}

let changed = 0, total = 0, skipped = 0
for (const file of walk(start)) {
  const before = fs.readFileSync(file, 'utf8')
  // 다른 화면으로 바로 넘기는 쪽지 화면과 조각 파일에는 넣지 않는다
  if (!/<html[\s>]/i.test(before) || /http-equiv=["']?refresh/i.test(before)) { skipped++; continue }
  total++
  let html = before.replace(TAG, '')
  if (!remove && !html.includes('data-tj-inquiry') && path.relative(ROOT,file).split(path.sep).join('/') !== 'web-project/032/admin.html') {
    const up = path.relative(path.dirname(file), path.join(ROOT, 'tools/feedback/widget.js')).split(path.sep).join('/')
    const tag = `<script src="${up}" defer data-tj-feedback></script>\n`
    let i = html.toLowerCase().lastIndexOf('</body>')
    while (i > 0 && (html[i - 1] === ' ' || html[i - 1] === '\t')) i--   // </body> 앞의 들여쓰기는 그대로 둔다
    html = i < 0 ? html.replace(/\s*$/, '\n') + tag : html.slice(0, i) + tag + html.slice(i)
  }
  if (html !== before) { fs.writeFileSync(file, html); changed++ }
}
console.log(`${remove ? '뺀' : '넣은'} 화면 ${changed}개 (살핀 화면 ${total}개, 건너뛴 쪽지 ${skipped}개)`)
