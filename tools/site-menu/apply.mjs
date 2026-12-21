#!/usr/bin/env node
// 042(회사 홈페이지)의 상단 메뉴를 읽어 서브 사이트마다 같은 메뉴를 넣는다.
//
//   node tools/site-menu/apply.mjs          넣기 (이미 같으면 그대로 둔다)
//   node tools/site-menu/apply.mjs --check  바꾸지 않고 다른 곳만 알려 준다
//
// 큰 메뉴(묶음, 차례, 글자, 가는 곳)는 web-project/042/index.html 의 <nav class="hd__nav"> 가 기준이다.
// 서브 사이트는 맨 앞에 자기 이름과 자기 쪽 차례를 두고, 그 뒤에 042 의 묶음을 그대로 잇는다.
// 자기 쪽 차례는 아래 SITES 에 적는다. 이름은 042 메뉴에서 그 사이트로 가는 글자를 쓰고, 042 메뉴에 없는 사이트만 label 을 쓴다.
// 각 사이트 HTML 에서는 <!-- site-menu:start --> 와 <!-- site-menu:end --> 사이만 바꾼다.
// 025 는 화면을 코드로 그리므로 source/src/site-menu.json 을 쓰고, 그 뒤 025/source 에서 npm run build 를 해야 한다.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SOURCE = 'web-project/042/index.html'
const HOME = '042'

// top: 자기 사이트 이름을 눌렀을 때 가는 곳 · label: 042 메뉴에 없을 때 쓸 이름 · sub: [가는 곳, 글자, 덧붙일 속성, 좁은 화면에서만]
const SITES = {
  '021': { top: '#top', label: '매장', sub: [['#zones', '구역'], ['#do', '할 수 있는 것'], ['#gallery', '사진'], ['#story', '대표 인터뷰'], ['#faq', '묻고 답하기'], ['#contact', '오시는 길']] },
  '008': { top: '#/', sub: [['#/search', '검색', 'data-nav="search"'], ['#/lightbox', '라이트박스', 'data-nav="lightbox"'], ['#/membership', '구독', 'data-nav="membership"'], ['#/guide', '이용 안내', 'data-nav="guide"']] },
  '032': { top: '#/', sub: [['#list?top=1', '베스트'], ['#list?cat=MAP', '옛 지도'], ['#list?cat=PRINT', '판화·포스터'], ['#list?cat=BOOK', '고서'], ['#list?cat=REPRO', '프린트·액자'], ['#list?cat=OBJECT', '오브제'], ['#home/themes', '테마'], ['#', '전체 분류', 'data-open-menu', true]] },
  '038': { top: '#top', sub: [['#collection', '대여 작품'], ['#spaces', '공간별 제안'], ['#business', '기업·기관'], ['#process', '대여 과정'], ['#policy', '렌탈 정책']] },
  '006': { top: '#top', sub: [['#timeline', '연대 슬라이더'], ['#scenes', '네 장면'], ['#compare', '비교 보기'], ['#drawer', '지도 서랍']] },
  '007': { top: '#top', label: '교육', sub: [['#kits', '키트'], ['#classes', '수업'], ['#curriculum', '커리큘럼'], ['#booking', '예약'], ['#library', '자료실']] },
  '025': { json: 'web-project/025/source/src/site-menu.json', top: '/', label: '도서', sub: [['/humanities', '수집인문학'], ['/curriculum', '커리큘럼'], ['/archive', '자료실'], ['/about', '소개']] },
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim()
const siteOf = (href) => (href.match(/^\.\.\/(\d{3})\//) || [])[1] || null

// 042 의 큰 메뉴를 읽는다
function readSource() {
  const html = fs.readFileSync(path.join(ROOT, SOURCE), 'utf8')
  const nav = html.match(/<nav class="hd__nav"[^>]*>([\s\S]*?)<\/nav>/)
  if (!nav) throw new Error(`${SOURCE} 에서 <nav class="hd__nav"> 를 찾지 못했습니다.`)
  const items = []
  const re = /<div class="hd__grp">([\s\S]*?)<\/div>|<a\s+href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g
  let m
  while ((m = re.exec(nav[1]))) {
    if (m[1] === undefined) { items.push({ label: text(m[3]), href: m[2], site: siteOf(m[2]), sub: [] }); continue }
    const top = m[1].match(/<a class="hd__top" href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/)
    if (!top) throw new Error('묶음 안에서 hd__top 을 찾지 못했습니다.')
    const sub = [...m[1].matchAll(/<li><a href="([^"]*)"[^>]*>([\s\S]*?)<\/a><\/li>/g)].map((s) => ({ href: s[1], label: text(s[2]) }))
    const own = top[1].startsWith('#')
    items.push({ label: text(top[2]), href: top[1], site: own ? HOME : siteOf(top[1]), sub, own })
  }
  if (items.length < 2) throw new Error('042 메뉴를 읽지 못했습니다.')
  return items
}

// 한 사이트에서 보일 메뉴: 맨 앞에 자기 이름과 자기 쪽 차례, 그 뒤에 042 의 묶음. 회사 소개는 042 로 가는 한 줄이 된다
function menuFor(id, items) {
  const me = SITES[id]
  const mine = (href) => siteOf(href) === id
  const slot = items.flatMap((it) => it.sub).find((s) => mine(s.href)) || items.find((it) => !it.sub.length && mine(it.href))
  const label = slot ? slot.label : me.label
  if (!label) throw new Error(`042 메뉴에 ${id} 로 가는 자리가 없고 SITES 에 label 도 없습니다.`)
  const here = { label, href: me.top, here: true, sub: me.sub.map(([href, label, attrs, narrow]) => ({ href, label, attrs: attrs || '', narrow: !!narrow })) }
  const rest = items.filter((it) => !(it.site === id && !it.sub.length)).map((it) => {
    if (it.own) return { label: it.label, href: `../${HOME}/index.html`, sub: [] }
    return { label: it.label, href: mine(it.href) ? me.top : it.href, sub: it.sub.map((s) => ({ href: mine(s.href) ? me.top : s.href, label: s.label, attrs: '', narrow: false })) }
  })
  return [here, ...rest]
}

function render(menu, pad) {
  const out = []
  for (const it of menu) {
    if (!it.sub.length) { out.push(`${pad}<a href="${esc(it.href)}">${esc(it.label)}</a>`); continue }
    out.push(`${pad}<div class="tjm-grp${it.here ? ' is-here' : ''}">`)
    out.push(`${pad}  <a class="tjm-top" href="${esc(it.href)}" aria-haspopup="true"${it.here ? ' aria-current="page"' : ''}>${esc(it.label)}</a>`)
    out.push(`${pad}  <ul class="tjm-sub" aria-label="${esc(it.label)}">`)
    for (const s of it.sub) out.push(`${pad}    <li${s.narrow ? ' class="tjm-narrow"' : ''}><a href="${esc(s.href)}"${s.attrs ? ' ' + s.attrs : ''}>${esc(s.label)}</a></li>`)
    out.push(`${pad}  </ul>`)
    out.push(`${pad}</div>`)
  }
  return out.join('\n')
}

const check = process.argv.includes('--check')
const items = readSource()
console.log(`042 큰 메뉴 ${items.length}개: ${items.map((it) => it.label).join(' · ')}`)
let changed = 0
for (const id of Object.keys(SITES)) {
  const menu = menuFor(id, items)
  const file = SITES[id].json || `web-project/${id}/index.html`
  const abs = path.join(ROOT, file)
  const before = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : ''
  let after
  if (SITES[id].json) {
    after = JSON.stringify({ note: 'tools/site-menu/apply.mjs 가 042 메뉴에서 만든다. 직접 고치지 않는다.', items: menu.map(({ label, href, here, sub }) => ({ label, href, here: !!here, sub: sub.map(({ href, label }) => ({ href, label })) })) }, null, 2) + '\n'
  } else {
    const m = before.match(/^([ \t]*)<!-- site-menu:start[^>]*-->[\s\S]*?<!-- site-menu:end -->/m)
    if (!m) { console.log(`  ${id}  자리 표시(site-menu:start, site-menu:end)가 없어 건너뜁니다: ${file}`); continue }
    const pad = m[1]
    after = before.replace(m[0], `${pad}<!-- site-menu:start (tools/site-menu/apply.mjs 가 042 메뉴에서 만든다. 여기는 직접 고치지 않는다) -->\n${render(menu, pad)}\n${pad}<!-- site-menu:end -->`)
  }
  const same = after === before
  if (!same) { changed++; if (!check) fs.writeFileSync(abs, after) }
  console.log(`  ${id}  ${same ? '그대로' : check ? '다름' : '바꿈'}  ${file}`)
}
if (check && changed) { console.log(`\n${changed}곳이 042 메뉴와 다릅니다. node tools/site-menu/apply.mjs 로 맞추세요.`); process.exit(1) }
if (!check && changed && SITES['025']) console.log('\n025 메뉴가 바뀌었으면 web-project/025/source 에서 npm run build 를 하세요.')
