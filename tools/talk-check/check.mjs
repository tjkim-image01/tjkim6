#!/usr/bin/env node
// 해설 원고(말로 하는 글)에서 "글로는 맞는데 말로는 안 하는 문장"의 후보를 찾는다.
//
//   node tools/talk-check/check.mjs                      021 매장 해설 원고 (web-project/021/stories.js)
//   node tools/talk-check/check.mjs --git HEAD           커밋된 글을 검사 (고치기 전과 견줄 때)
//   node tools/talk-check/check.mjs --lectures [1-01]    025 강의 원본 (모두 또는 한 강의)
//   node tools/talk-check/check.mjs --text "문장. 문장."   글을 바로 넣어 검사
//
// 기계가 잡는 것은 후보일 뿐이다. 걸렸다고 틀린 문장은 아니고, 안 걸렸다고 자연스러운 것도 아니다.
// 마지막 판정은 소리 내어 읽어 보는 것이다 (README 참고).
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const TARGET = 'web-project/021/stories.js'

// 이름, 왜 어색한지, 찾는 식
const RULES = [
  ['숫자 주어', '숫자나 날짜를 주어로 세우고 뜻을 풀이한다. 말로는 "~라고 적혀 있죠"처럼 보이는 대로 읽어 준다.',
    /\d+\s?(년|월|일|장|번|부|점|원|센트|세기)(은|는)\s/],
  ['먼 지시어', '"그날", "그 종이"처럼 앞에서 한 말에 기대어 시작한다. 듣는 사람은 앞 문장을 다시 볼 수 없다.',
    /^(그날|그곳|그것|이것|그 종이|그 도시)/],
  ['겹친 가정', '가정을 두 겹으로 쌓았다 ("~ㄹ 수 있었다면 ~셨을까요"). 영어 가정법을 옮긴 꼴이다.',
    /수 있었다면|(었|았|였)다면[^.?!]*(었|았|였|셨)을까요|다면[^.?!]*다면/],
  ['번역투', '영어 문장을 옮긴 듯한 표현이다.',
    /기 쉬운|에 의해|(으)?로부터|를 통해|에 있어서|함으로써|(이|가) 지닌 가치|(으)?로 인해|하게 된 까닭|[가-힣]는지에 |를 가지고 있|정도로 [가-힣]+(ㄴ|한|인) /],
  ['~ㄴ 것은 ~이다', '"~한 건 ~였어요"로 뒤집어 말한다. 한두 번은 괜찮지만 글 냄새가 난다.',
    /[가-힣]+ (건|것은|게) [^.?!]*(이에요|예요|이었어요|였어요|입니다)[.?!]?$/],
  ['명사로 연 장면', '"1982년 뉴욕,"처럼 때와 곳을 명사로 던지고 시작한다. 글의 버릇이다.',
    /^\d{4}년 [가-힣]+,/],
  ['어울리지 않는 때', '앞은 지난 일인데 뒤는 지금 일로 묻는다 ("~웠다면 ~어때요").',
    /(었|았|였|웠)다면[^.?!]*(어때요|할까요|하세요)\?/],
]
const LONG = 62 // 한 문장이 이보다 길면 한 호흡에 말하기 어렵다 (띄어쓰기 포함 글자 수)
const TAIL = /(은|는|던|한|된|인|린|힌|진|준|온|간|쓴|낸|운) $/

const sentences = (text) => text.split(/(?<=[.?!])\s+/).map((s) => s.trim()).filter(Boolean)

function check(sentence) {
  const hits = []
  for (const [name, why, re] of RULES) if (re.test(sentence)) hits.push([name, why])
  if (sentence.length > LONG) hits.push(['긴 문장', `${sentence.length}자. 한 호흡에 말하기 어렵다. 둘로 나눈다.`])
  // 쉼표 없이 꾸미는 말이 이어진 뒤에 명사가 오는 꼴: 꾸밈말로 끝나는 어절이 세 번 넘게 나온다
  const mods = sentence.split(' ').filter((w) => TAIL.test(w + ' ') && w.length > 1 && !/[은는]$/.test(w) || /(하던|있는|없는|적힌|그린|만든|나온|실린|모인|가른|걷는|보는|쓰던|찍은|바꾼)$/.test(w)).length
  if (mods >= 3) hits.push(['꾸밈이 겹침', `명사를 꾸미는 말이 ${mods}번 나온다. 꾸밈을 풀어 문장을 나눈다.`])
  return hits
}

function load(src) {
  const box = { window: {} }
  vm.runInNewContext(src, box)
  const out = []
  for (const [zone, list] of Object.entries(box.window.TJ_STORE_STORIES))
    list.forEach((s, i) => {
      s.script.forEach((p, j) => out.push({ where: `${zone} ${i + 1} · ${j + 1}문단`, story: `${zone} ${i + 1}`, text: p }))
      out.push({ where: `${zone} ${i + 1} · 질문`, story: `${zone} ${i + 1}`, text: s.question })
    })
  return out
}

// 이야기마다 같은 말로 끝나는지: 서로 다른 이야기에 같은 어절 셋이 이어 나오면 알려 준다
function repeats(blocks) {
  const seen = new Map()
  for (const b of blocks) {
    const w = b.text.replace(/[.,?!‘’“”'"]/g, '').split(/\s+/)
    for (let i = 0; i + 3 <= w.length; i++) {
      const k = w.slice(i, i + 3).join(' ')
      if (k.length < 9) continue
      if (!seen.has(k)) seen.set(k, new Set())
      seen.get(k).add(b.story)
    }
  }
  return [...seen].filter(([, s]) => s.size > 1).map(([k, s]) => `"${k}" · ${[...s].join(', ')}`)
}

// 025 강의 원본(lecture.yaml)에서 말로 하는 글만 꺼낸다. 차례(강의 제목, 여는 질문, 꼭지 제목)와 claims, 출처는 보지 않는다.
function loadLectures(only) {
  const dir = path.join(ROOT, 'web-project/025/source')
  const YAML = createRequire(path.join(dir, 'package.json'))('yaml')
  const out = []
  for (const d of fs.readdirSync(path.join(dir, 'curriculum/lectures')).sort()) {
    const file = path.join(dir, 'curriculum/lectures', d, 'lecture.yaml')
    if (!fs.existsSync(file)) continue
    const y = YAML.parse(fs.readFileSync(file, 'utf8'))
    if (only && y.id !== only) continue
    const add = (where, text) => { for (const line of String(text ?? '').split('\n')) if (line.trim()) out.push({ where: `${y.id} · ${where}`, story: y.id, text: line.trim() }) }
    ;(y.intro?.say ?? []).forEach((t) => add('여는 말', t))
    ;(y.story ?? []).forEach((s, i) => { add(`이야기 ${i + 1} 물음`, s.ask); add(`이야기 ${i + 1}`, s.body) })
    ;(y.background ?? []).forEach((s, i) => add(`배경 ${i + 1}`, s.body))
    ;(y.analysis ?? []).forEach((s, i) => { add(`분석 ${i + 1} 물음`, s.ask); add(`분석 ${i + 1}`, s.answer) })
    ;(y.think ?? []).forEach((t) => add('생각하기', t))
    ;(y.practice ?? []).forEach((t) => add('실전', typeof t === 'string' ? t : JSON.stringify(t)))
    ;(y.quiz ?? []).forEach((q, i) => { add(`퀴즈 ${i + 1}`, q.prompt); add(`퀴즈 ${i + 1} 풀이`, q.explain) })
  }
  return out
}

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null }
const NO_REPEAT = process.argv.includes('--lectures')
let blocks
if (arg('--text')) blocks = [{ where: '입력', story: '입력', text: arg('--text') }]
else if (process.argv.includes('--lectures')) {
  const only = arg('--lectures'); blocks = loadLectures(only && !only.startsWith('--') ? only : null)
  console.log(`web-project/025 강의 원본 ${new Set(blocks.map((b) => b.story)).size}개\n`)
} else {
  const rev = arg('--git')
  const src = rev ? execFileSync('git', ['show', `${rev}:${TARGET}`], { cwd: ROOT, encoding: 'utf8' }) : fs.readFileSync(path.join(ROOT, TARGET), 'utf8')
  blocks = load(src)
  console.log(`${TARGET}${rev ? ' (' + rev + ')' : ''}\n`)
}

let total = 0, flagged = 0
const count = {}
// 묻고 바로 답: "왜 ~ㄹ까요?" 하고 물은 뒤 같은 문단에서 말하는 사람이 곧바로 답한다. 손님이 답할 틈이 없는 연출이다.
const ASK = /(왜|어떻게|어느|무엇|뭘|뭐가|얼마|어디|누가|누구)[^.?!]*(까요|나요)\?$/
for (const b of blocks) for (const [i, s] of sentences(b.text).entries()) {
  total++
  const hits = check(s)
  if (ASK.test(s) && i < sentences(b.text).length - 1) hits.push(['묻고 바로 답', '묻고 나서 곧바로 스스로 답한다. 손님에게 하는 말로는 어색하다. 물음을 빼고 바로 말하거나, 손님이 눈으로 확인할 수 있는 물음으로 바꾼다.'])
  if (/어느 쪽/.test(s)) hits.push(['어느 쪽', '"어느 쪽"은 둘 가운데 하나를 고를 때 쓴다. 고를 것이 셋 이상이면 어색하다.'])
  if (!hits.length) continue
  flagged++
  console.log(`[${b.where}] ${s}`)
  for (const [name, why] of hits) { count[name] = (count[name] || 0) + 1; console.log(`    · ${name}: ${why}`) }
}
const rep = blocks.length > 1 && !NO_REPEAT ? repeats(blocks) : []
if (rep.length) { console.log('\n여러 이야기에 되풀이되는 말'); rep.forEach((r) => console.log('    · ' + r)) }
console.log(`\n문장 ${total}개 가운데 ${flagged}개가 후보입니다.  ${Object.entries(count).map(([k, v]) => `${k} ${v}`).join(' · ')}`)
