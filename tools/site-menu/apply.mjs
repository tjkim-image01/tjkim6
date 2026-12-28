#!/usr/bin/env node
// 042(회사 홈페이지)의 상단 메뉴를 읽어 서브 사이트마다 같은 메뉴를 넣는다.
//
//   node tools/site-menu/apply.mjs          넣기 (이미 같으면 그대로 둔다)
//   node tools/site-menu/apply.mjs --check  바꾸지 않고 다른 곳만 알려 준다
//
// 큰 메뉴(묶음, 차례, 글자, 가는 곳)는 web-project/042/index.html 의 <nav class="hd__nav"> 가 기준이다.
// 공통 항목은 042 순서 그대로 두고 현재 사이트의 위치에만 하위 메뉴를 붙인다.
// 자기 쪽 차례는 아래 SITES 에 적는다. 이름은 042 메뉴에서 그 사이트로 가는 글자를 쓰고, 042 메뉴에 없는 사이트만 label 을 쓴다.
// 각 사이트 HTML 에서는 <!-- site-menu:start --> 와 <!-- site-menu:end --> 사이만 바꾼다.
// 025 는 화면을 코드로 그리므로 source/src/site-menu.json 을 쓰고, 그 뒤 025/source 에서 npm run build 를 해야 한다.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SOURCE = 'web-project/042/index.html'
const HOME = '042'

// top: 자기 사이트 이름을 눌렀을 때 가는 곳 · label: 042 메뉴에 없을 때 쓸 이름 · sub: [가는 곳, 글자, 덧붙일 속성]
const SITES = {
  '021': { section: '049', sub: [['#zones', '구역'], ['#do', '할 수 있는 것'], ['#gallery', '사진'], ['#story', '대표 인터뷰'], ['#faq', '묻고 답하기'], ['#contact', '오시는 길']] },
  '008': { top: '#/', sub: [['#/search', '검색', 'data-nav="search"'], ['#/lightbox', '라이트박스', 'data-nav="lightbox"'], ['#/membership', '구독', 'data-nav="membership"'], ['#/guide', '이용 안내', 'data-nav="guide"']] },
  '032': { top: '#/', sub: [['#list?cat=MAP', '옛 지도'], ['#list?cat=PRINT', '판화·포스터'], ['#list?cat=BOOK', '고서'], ['#list?cat=OBJECT', '오브제'], ['#list?cat=REPRO', '프린트·액자'], ['#home/spaces', '공간별 추천'], ['#list?top=1', '베스트'], ['#', '전체 분류', 'data-open-menu aria-haspopup="true"']] },
  '038': { top: '#top', sub: [['#collection', '대여 작품'], ['#spaces', '공간별 제안'], ['#business', '기업·기관'], ['#process', '대여 과정'], ['#policy', '렌탈 정책']] },
  // section은 같은 주제의 다른 판이다. 큰 링크는 대표 사이트로 가고, 하위 메뉴는 현재 페이지에 남는다.
  '049': { top: '#top', sub: [['#listen', '주제별 듣기'], ['#highlights', '대표 자료'], ['#spaces', '매장 영상'], ['#experience', '체험'], ['#capsule', '타임캡슐'], ['#visit', '방문 안내'], ['#guide', '전체 오디오 가이드']] },
  '047': { section: '049', sub: [['#highlights', '학술 사료'], ['#spaces', '영상 탐험'], ['#experience', '체험·코스'], ['#capsule', '타임캡슐'], ['#visit', '방문 안내'], ['#guide', '전체 오디오 가이드']] },
  '046': { top: '#/', label: '아카데미', sub: [['#/', '강의실', 'class="nav-link" data-nav="home"'], ['#/archive', '소장품 도감', 'class="nav-link" data-nav="archive"'], ['#/game', '수집가 게임', 'class="nav-link" data-nav="game"']] },
  '006': { section: '050', sub: [['#timeline', '연대 슬라이더'], ['#scenes', '네 장면'], ['#drawer', '지도 서랍']] },
  '050': { top: '#top', sub: [['#collection', '대표 소장 지도'], ['#listen', '해설 듣기'], ['#archive', '지도 서랍'], ['#visit', '방문과 문의']] },
  '048': { section: '050', sub: [['#y1402', '시대별 지도 이야기'], ['#overlay', '오늘과 겹쳐 보기'], ['#drawer', '지도 서랍'], ['#visit', '직접 보기']] },
  '007': { top: '#top', label: '교육', sub: [['#kits', '키트'], ['#classes', '수업'], ['#curriculum', '커리큘럼'], ['#booking', '예약'], ['#library', '자료실']] },
  '025': { json: 'web-project/025/source/src/site-menu.json', top: '/', label: '도서', sub: [['/humanities', '수집인문학'], ['/curriculum', '커리큘럼'], ['/archive', '자료실'], ['/about', '소개']] },
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim()
const siteOf = (href) => (href.match(/^\.\.\/(\d{3})\//) || [])[1] || null

// 042의 상단 메뉴가 공통 이름과 순서의 원본이다. 외부 기획전은 푸터에서만 연결한다.
function readSource() {
  const html = fs.readFileSync(path.join(ROOT, SOURCE), 'utf8')
  const nav = html.match(/<nav class="hd__nav"[^>]*>([\s\S]*?)<\/nav>/)
  if (!nav) throw new Error(`${SOURCE} 에서 주 메뉴를 찾지 못했습니다.`)
  const links = nav[1].replace(/<ul\b[^>]*>[\s\S]*?<\/ul>/g, '')
  const items = [...links.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(([, href, label]) => {
    if (href === '#top') href = `../${HOME}/index.html`
    return { label: text(label), href, site: siteOf(href), sub: [] }
  })
  if (items.length !== 6 || items.some(it => !it.site) || new Set(items.map(it => it.site)).size !== items.length)
    throw new Error('042 주 메뉴의 내부 링크 여섯 개를 확인하세요.')
  return items
}

function menuFor(id, items) {
  const { top, section, label, sub } = SITES[id]
  const local = sub.map(([href, name, attrs]) => ({ href, label: name, attrs }))
  const index = items.findIndex(it => it.site === (section || id))
  // 별도의 교육·도서·아카데미 페이지는 여섯 항목 다음에 자체 목차를 둔다.
  if (index < 0) {
    if (!label) throw new Error(`${id}의 메뉴 위치가 없습니다.`)
    return [...items, {label, href: top, here: true, sub: local}]
  }
  return items.map((it, i) => i !== index ? it : {
    ...it, href: top || it.href, here: true, sub: local, current: section ? 'location' : 'page'
  })
}

function render(menu, pad) {
  const out = []
  for (const it of menu) {
    if (!it.sub.length) { out.push(`${pad}<a href="${esc(it.href)}"${it.attrs ? ' ' + it.attrs : ''}>${esc(it.label)}</a>`); continue }
    out.push(`${pad}<div class="tjm-grp${it.here ? ' is-here' : ''}">`)
    out.push(`${pad}  <a class="tjm-top" href="${esc(it.href)}" aria-haspopup="true" aria-current="${it.current || 'page'}">${esc(it.label)}</a>`)
    out.push(`${pad}  <ul class="tjm-sub" aria-label="${esc(it.label)}">`)
    for (const s of it.sub) out.push(`${pad}    <li><a href="${esc(s.href)}"${s.attrs ? ' ' + s.attrs : ''}>${esc(s.label)}</a></li>`)
    out.push(`${pad}  </ul>`)
    out.push(`${pad}</div>`)
  }
  return out.join('\n')
}

const check = process.argv.includes('--check')
const items = readSource()
console.log(`042 큰 메뉴 ${items.length}개: ${items.map((it) => it.label).join(' · ')}`)
let changed = 0
let rebuildBook = false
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
    if (!m) throw new Error(`${file}에 공통 메뉴 시작·끝 표시가 없습니다.`)
    const pad = m[1]
    after = before.replace(m[0], `${pad}<!-- site-menu:start (tools/site-menu/apply.mjs 가 042 메뉴에서 만든다. 여기는 직접 고치지 않는다) -->\n${render(menu, pad)}\n${pad}<!-- site-menu:end -->`)
  }
  const same = after === before
  if (!same) { changed++; if (id === '025') rebuildBook = true; if (!check) fs.writeFileSync(abs, after) }
  console.log(`  ${id}  ${same ? '그대로' : check ? '다름' : '바꿈'}  ${file}`)
}
if (check && changed) { console.log(`\n${changed}곳이 042 메뉴와 다릅니다. node tools/site-menu/apply.mjs 로 맞추세요.`); process.exit(1) }
if (!check && rebuildBook) console.log('\n025 메뉴가 바뀌었으면 web-project/025/source 에서 npm run build 를 하세요.')
