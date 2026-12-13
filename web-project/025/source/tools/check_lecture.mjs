// 강의 원본 하나를 검사한다. 파일을 고치지 않는다.  실행: node tools/check_lecture.mjs 3-04
import { readSources, DEFAULT_ROOT } from './build_data.mjs'
import { lectureChecks } from '../src/shared/rules.mjs'
import { createBoard, criteriaWarnings } from './board.mjs'
const id = process.argv[2]
const s = readSources(DEFAULT_ROOT)
const l = s.lectures.find((x) => x.data.id === id)?.data
if (!l) { console.error(`강의 원본이 없습니다: ${id}`); process.exit(1) }
const items = Object.fromEntries(s.items.map((x) => [x.data.id, x.data]))
const problems = []
for (const c of lectureChecks(l, items)) {
  console.log(`${c.ok ? '됨  ' : '남음'} ${c.label} ${c.hint ?? ''}`)
  if (!c.ok && ['question', 'story', 'background', 'analysis', 'think', 'quiz', 'claims', 'no-sales', 'items'].includes(c.id)) problems.push(c.label)
}
const text = JSON.stringify({ ...l, interview: undefined })
if (/[—–]/.test(text)) problems.push('긴 줄표가 있다')
for (const i of l.items ?? []) {
  if (!items[i]) problems.push(`자료 카드가 없다: ${i}`)
  else { if (!(items[i].images ?? []).length) problems.push(`자료 카드에 사진이 없다: ${i}`); if (/[—–]/.test(JSON.stringify(items[i]))) problems.push(`자료 카드에 긴 줄표: ${i}`) }
}
for (const c of l.claims ?? []) if (c.level !== 'view' && c.level !== 'unknown' && !/https?:\/\/|소장품|원장/.test(c.source ?? '')) problems.push(`출처가 약하다: ${c.text.slice(0, 30)}`)
const size = (l.story ?? []).reduce((n, x) => n + (x.body ?? '').length, 0)
console.log(`인문학 이야기 ${size}자, 사실 문장 ${(l.claims ?? []).length}개, 자료 카드 ${(l.items ?? []).length}장`)
// 오른쪽 도구 막대의 "기준"에 적은 찾을 말로 훑는다. 경고만 하고 막지는 않는다
const warns = criteriaWarnings(l, createBoard().list('criteria'))
if (warns.length) {
  console.log(`\n기준에 걸리는 문장 ${warns.length}개 (경고, 고칠지는 글을 보고 정한다):`)
  for (const w of warns) console.log(`- [기준 ${w.n}] ${w.where} · "${w.word}": ${w.sentence.slice(0, 120)}`)
}
if (problems.length) { console.error('\n고칠 것:\n- ' + problems.join('\n- ')); process.exit(1) }
console.log('\n원고 항목은 모두 찼습니다. (사장님 확인, 전문가 검증 등은 사람이 한다)')
