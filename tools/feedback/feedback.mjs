// 화면에서 적은 요구사항을 읽고 답한다 (Firestore web_feedback).
//   node tools/feedback/feedback.mjs list                 아직 반영하지 않은 글 (대기)
//   node tools/feedback/feedback.mjs list --all           전부
//   node tools/feedback/feedback.mjs list --plan 021      기획안 하나만
//   node tools/feedback/feedback.mjs show <id>            한 건을 모든 칸까지
//   node tools/feedback/feedback.mjs reply <id> "한 일" [--files a.html,b.css]    반영함으로 바꾸고 답을 단다
//   node tools/feedback/feedback.mjs hold <id> "까닭"      보류 (사용자가 정해야 하는 것)
//   node tools/feedback/feedback.mjs reopen <id>          다시 대기로
//   node tools/feedback/feedback.mjs flush                DB 에 못 올리고 보관한 글 올리기
//   node tools/feedback/feedback.mjs remove <id>          지우기 (시험 글)
import { createStore, whereLine, STATUS, COLLECTION } from './store.mjs'

const [cmd = 'list', ...rest] = process.argv.slice(2)
const flag = (name) => { const i = rest.indexOf(name); return i < 0 ? null : rest[i + 1] ?? '' }
const has = (name) => rest.includes(name)
const store = createStore({ ttl: 0 })
const kst = (iso) => (iso ? new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', hour12: false }) : '')

function print(d) {
  console.log(`[${d.queued ? '올리기 전' : STATUS[d.status] ?? d.status}] ${d.id}  ${kst(d.created_at)}${d.author ? `  ${d.author}` : ''}`)
  console.log(`  화면: ${d.plan ? d.plan + ' · ' : ''}${d.page_path}  (${d.page_title})`)
  console.log(`  보던 곳: ${whereLine(d)}`)
  if (d.where?.visible_text) console.log(`  화면 가운데 글: "${d.where.visible_text.slice(0, 100)}"`)
  if (d.target) console.log(`  짚은 곳: ${d.target.selector}${d.target.text ? `  "${d.target.text.slice(0, 80)}"` : ''}${d.target.src ? `  ${d.target.src}` : ''}`)
  if (d.selection) console.log(`  고른 글: "${d.selection.slice(0, 120)}"`)
  if (d.host_path) console.log(`  적은 곳: ${d.host_path} 안에서`)
  console.log(`  글: ${d.text.replace(/\n/g, '\n      ')}`)
  if (d.reply) console.log(`  답: ${d.reply.replace(/\n/g, '\n      ')}${d.changed_files?.length ? `  (${d.changed_files.join(', ')})` : ''}`)
  console.log('')
}

const fail = (m) => { console.error(m); process.exit(1) }
try {
  if (cmd === 'list') {
    const plan = flag('--plan')
    const rows = (await store.all({ fresh: true })).filter((d) => (has('--all') || d.status === 'open') && (!plan || d.plan === plan)).reverse()
    const st = store.state()
    if (st.error) console.error(`DB 를 읽지 못했습니다: ${st.error}\n`)
    rows.forEach(print)
    console.log(`${has('--all') ? '전체' : '대기'} ${rows.length}건${plan ? ` (기획안 ${plan})` : ''}  ·  ${COLLECTION}${st.queued ? `  ·  올리기 전 ${st.queued}건 (flush)` : ''}`)
  } else if (cmd === 'show') {
    const d = (await store.all({ fresh: true })).find((x) => x.id === rest[0])
    if (!d) fail(`그런 글이 없습니다: ${rest[0]}`)
    print(d)
    console.log(JSON.stringify(d, null, 2))
  } else if (cmd === 'reply' || cmd === 'hold') {
    const [id, text] = rest
    if (!id || !text || text.startsWith('--')) fail(`쓰는 법: ${cmd} <id> "한 일"`)
    await store.reply(id, text, { status: cmd === 'hold' ? 'hold' : 'done', files: (flag('--files') ?? '').split(',').map((s) => s.trim()).filter(Boolean) })
    console.log(`${cmd === 'hold' ? '보류' : '반영함'}으로 바꿨습니다: ${id}`)
  } else if (cmd === 'reopen') {
    await store.reopen(rest[0])
    console.log(`다시 대기로 바꿨습니다: ${rest[0]}`)
  } else if (cmd === 'flush') {
    const r = await store.flush()
    console.log(`올린 글 ${r.sent}건, 남은 글 ${r.left}건`)
  } else if (cmd === 'remove') {
    await store.remove(rest[0])
    console.log(`지웠습니다: ${rest[0]}`)
  } else fail('쓰는 법: list [--all] [--plan 021] | show <id> | reply <id> "한 일" | hold <id> "까닭" | reopen <id> | flush | remove <id>')
} catch (e) { fail(e.message) }
process.exit(0)
