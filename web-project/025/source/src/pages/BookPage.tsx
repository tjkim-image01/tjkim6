import { useEffect, useState } from 'react'
import { allLectures, findLecture, loadData, useItems, useLecture, useTitle } from '../lib'
import { LEVELS } from '../shared/rules.mjs'
import type { CurriculumLecture, Item, Lecture, Level, Part, SiteData } from '../shared/types'
import { Stamp, itemImage } from '../shared/ui/parts'
import '../styles/book.css'

// 강의 한 편을 책 한 권(견본)으로 조판한다. 인쇄하면 A5 책이 된다. 브라우저에서 PDF로 저장할 수 있다.
// 책 한 권 = 강의 1편. 도판은 자료 카드의 소장품 사진이다.

const has = (s?: string) => Boolean(s && s.trim())
const paras = (s: string) => s.split(/\n+/).filter(has).map((p, i) => <p key={i}>{p}</p>)

interface Plate { n: number; item: Item; file: string; alt: string; caption: string }

/** 꼭지마다 싣는 도판. plates 가 없으면 자료 카드 순서대로 나눈다 */
function plan(l: Lecture, items: Item[]) {
  const byId = new Map(items.map((i) => [i.id, i]))
  const used = new Set<string>()
  let n = 0
  const make = (ref: string): Plate | null => {
    const [id, file] = ref.split('/')
    const item = byId.get(id)
    const image = item?.images.find((i) => i.file === file)
    if (!item || !image || used.has(ref)) return null
    used.add(ref)
    n += 1
    return { n, item, file, alt: image.alt, caption: image.korean || item.title.korean || item.title.original }
  }
  const stories = l.story.map((s, i) => {
    const refs = s.plates ?? (items[i] ? items[i].images.slice(0, 2).map((im) => `${items[i].id}/${im.file}`) : [])
    return refs.map(make).filter((p): p is Plate => Boolean(p))
  })
  // 어느 꼭지에도 실리지 않은 자료 카드는 가치 분석 곁에 대표 사진 한 장씩
  const rest = items.filter((it) => it.images[0] && ![...used].some((r) => r.startsWith(`${it.id}/`)))
    .map((it) => make(`${it.id}/${it.images[0].file}`)).filter((p): p is Plate => Boolean(p))
  return { stories, rest, all: [...stories.flat(), ...rest] }
}

function Figure({ p }: { p: Plate }) {
  return (
    <figure className="book-plate">
      <img src={itemImage(p.item.id, p.file)} alt={p.alt} />
      <figcaption><b>도판 {p.n}</b> {p.caption} <span className="num">{p.item.id}</span></figcaption>
    </figure>
  )
}

function Notice({ draft }: { draft: boolean }) {
  return (
    <>
      {draft && (
        <p className="book-warn">이 책은 <strong>견본</strong>입니다. 소장품 사진과 공개된 자료를 근거로 AI(Claude)가 쓴 초안이며, 아직 사람이 검수하지 않았습니다. 사실로 인용하기 전에 장마다 끝에 있는 출처를 확인해 주세요.</p>
      )}
      <p>이 책은 사실마다 얼마나 확인된 것인지 표시합니다.</p>
      <dl className="book-levels">
        {(Object.keys(LEVELS) as Level[]).map((k) => <div key={k}><dt><Stamp level={k} /></dt><dd>{LEVELS[k].mean}</dd></div>)}
      </dl>
      <ul>
        <li>도판은 모두 티제이 김 컬렉션의 소장품입니다. 도판 아래의 영문과 숫자는 소장 번호입니다.</li>
        <li>사진의 저작권과 사용 범위는 확인하는 중입니다. 이 견본은 검토용이며 배포하지 않습니다.</li>
        <li>소장품을 얻은 내력과 수집가의 경험은 인터뷰 뒤에 더합니다.</li>
      </ul>
    </>
  )
}

/** 강의 한 편의 본문. 낱권에서도, 한 권짜리 책의 한 장으로도 쓴다 */
function Chapter({ l, items, c, part, opener }: { l: Lecture; items: Item[]; c: CurriculumLecture; part?: Part; opener: boolean }) {
  const p = plan(l, items)
  const question = l.intro.question || c.question
  const facts = l.claims.filter((x) => has(x.text))
  const coverRef = l.book?.cover ?? (p.all[0] ? `${p.all[0].item.id}/${p.all[0].file}` : null)
  const [coverId, coverFile] = coverRef ? coverRef.split('/') : []
  return (
    <>
      <section className={`book-page book-open ${opener ? 'book-opener' : ''}`}>
        <p className="book-kicker">{opener ? `강의 ${l.id}` : '여는 질문'}{opener && <span>{part ? `${part.num}부 ${part.name}` : '부록'}</span>}</p>
        {opener && <p className="book-chapter-title">{l.title}</p>}
        <h2 className="book-question">{question}</h2>
        {opener && coverId && <img className="book-opener-img" src={itemImage(coverId, coverFile)} alt="" />}
        {l.intro.say.filter((s, i) => has(s) && !(i === 0 && s.trim() === question.trim())).map((s, i) => <p key={i} className="book-say">{s}</p>)}
        {l.intro.goals.length > 0 && <div className="book-goals"><h3>이 장을 읽고 나면</h3><ul>{l.intro.goals.map((g) => <li key={g}>{g}</li>)}</ul></div>}
      </section>

      {l.story.map((s, i) => (
        <section className="book-page book-chapter" key={s.title}>
          <p className="book-kicker">이야기 {i + 1}</p>
          <h2>{s.title}</h2>
          {p.stories[i][0] && <Figure p={p.stories[i][0]} />}
          {has(s.body) ? paras(s.body) : <p className="book-blank">이 꼭지는 인터뷰 뒤에 씁니다.{has(s.ask) && <> 물을 것: {s.ask}</>}</p>}
          {p.stories[i].slice(1).map((x) => <Figure key={x.n} p={x} />)}
        </section>
      ))}

      <section className="book-page">
        <p className="book-kicker">역사적 배경</p>
        {l.background.map((b) => <div className="book-piece" key={b.topic}><h3>{b.topic}</h3>{has(b.body) ? paras(b.body) : <p className="book-blank">출처를 찾은 뒤에 씁니다.</p>}</div>)}
      </section>

      <section className="book-page">
        <p className="book-kicker">소장품이 말하는 것</p>
        <h2>가치 분석</h2>
        {l.analysis.map((a) => <div className="book-qa" key={a.ask}><h3>{a.ask}</h3><p>{has(a.answer) ? a.answer : '아직 쓰지 않았습니다.'}</p></div>)}
        {p.rest.map((x) => <Figure key={x.n} p={x} />)}
        {items.map((it) => (
          <div className="book-witness" key={it.id}>
            <h3><span className="num">{it.id}</span> {it.title.korean || it.title.original}</h3>
            <h4>증언하는 것</h4>
            <ul className="book-stamped">{it.questions.testifies.map((t) => <li key={t.text}><Stamp level={t.level} /><span>{t.text}</span></li>)}</ul>
            <h4>증언하지 못하는 것</h4>
            <ul>{it.questions.cannot_testify.map((t) => <li key={t}>{t}</li>)}</ul>
            {it.questions.unknown.length > 0 && <><h4>아직 모르는 것</h4><ul>{it.questions.unknown.map((t) => <li key={t}>{t}</li>)}</ul></>}
          </div>
        ))}
      </section>

      <section className="book-page">
        <p className="book-kicker">생각하고 해 보기</p>
        <h2>생각하기</h2>
        {l.think.filter(has).map((t, i) => <div className="book-think" key={t}><p><b>{i + 1}.</b> {t}</p><div className="book-lines"><i /><i /><i /></div></div>)}
        <h2>해 보기</h2>
        <ul>{l.practice.filter(has).map((t) => <li key={t}>{t}</li>)}</ul>
        {l.quiz.length > 0 && <>
          <h2 className="book-quiz-title">퀴즈</h2>
          {l.quiz.map((q, i) => <div className="book-quiz" key={i}><p><b>{i + 1}.</b> {q.prompt}</p><ol>{q.options.map((o) => <li key={o}>{o}</li>)}</ol></div>)}
          <h3 className="book-answers-title">정답과 풀이</h3>
          <ol className="book-answers">{l.quiz.map((q, i) => <li key={i}><b>{q.options[q.answer - 1]}</b> {q.explain}</li>)}</ol>
        </>}
      </section>

      <section className="book-page book-notes">
        <p className="book-kicker">사실과 출처</p>
        <p className="book-small">이 장의 사실 문장과 그 근거입니다. 해석은 이 강의의 판단이고, 모름은 아직 확인하지 못한 것입니다.</p>
        <ol>{facts.map((x, i) => <li key={i}><Stamp level={x.level} /><div><p>{x.text}</p>{has(x.source) && <p className="book-src">{x.source}</p>}</div></li>)}</ol>
        <h3>도판 목록</h3>
        <ol className="book-platelist">{p.all.map((x) => <li key={x.n}><b>도판 {x.n}</b> {x.caption}. {x.alt}. 티제이 김 컬렉션 <span className="num">{x.item.id}</span></li>)}</ol>
        {l.sources.length > 0 && <><h3>참고한 자료</h3><ul className="book-sources">{l.sources.map((s) => <li key={s}>{s}</li>)}</ul></>}
      </section>
    </>
  )
}

function Colophon({ site, line, draft }: { site: SiteData; line: string; draft: boolean }) {
  return (
    <div className="book-colophon">
      <p><strong>수집인문학자</strong> {line}</p>
      <p>견본 · {draft ? '검수 전 초안' : '검증 완료'} · 원고 기준일 {site.curriculum.updated}</p>
      <p>소장과 기획 TJ KIM COLLECTION · 초안 작성 Claude (AI)</p>
      <p>이 견본은 검토용입니다. 사진의 권리 확인과 전문가 검증을 마친 뒤에 펴냅니다.</p>
    </div>
  )
}

/** 낱권: 강의 한 편 = 책 한 권 */
export function BookPage({ site, id }: { site: SiteData; id: string }) {
  const found = findLecture(site, id)
  const ready = Boolean(site.lectures[id])
  const { data: l } = useLecture(ready ? id : null)
  const { data: items } = useItems(site.lectures[id]?.items ?? [])
  useTitle(found ? `책 견본 ${found.lecture.title}` : undefined)

  if (!found || !ready) return <p className="wrap message">아직 책으로 만들 원고가 없는 강의입니다.</p>
  if (!l || !items) return <p className="wrap message">원고를 읽는 중입니다.</p>

  const { lecture: c, part } = found
  const p = plan(l, items)
  const coverRef = l.book?.cover ?? (p.all[0] ? `${p.all[0].item.id}/${p.all[0].file}` : null)
  const [coverId, coverFile] = coverRef ? coverRef.split('/') : []
  const draft = l.status !== 'reviewed'
  const toc = ['여는 질문', ...l.story.map((s) => s.title), '역사적 배경', '소장품이 말하는 것', '생각하고 해 보기', '사실과 출처']

  return (
    <div className="book" data-ready data-status={l.status}>
      <p className="book-tool no-print">강의 한 편을 책 한 권으로 조판한 견본입니다. A5 크기입니다. 브라우저 인쇄 메뉴에서 PDF로 저장할 수 있습니다.</p>
      <section className="book-cover">
        <p className="book-series">수집인문학자 <span>{part ? `${part.num}부 ${part.name}` : '부록'}</span></p>
        <h1>{l.intro.question || c.question}</h1>
        <p className="book-sub"><span className="num">{l.id}</span> {l.title}</p>
        {coverId && <img src={itemImage(coverId, coverFile)} alt="" />}
        <p className="book-mark">TJ KIM COLLECTION<span>견본 · {draft ? '검수 전 초안' : '검증 완료'}</span></p>
      </section>
      <section className="book-page book-notice">
        <h2>이 책을 읽기 전에</h2>
        <Notice draft={draft} />
        <h2 className="book-toc-title">차례</h2>
        <ol className="book-toc">{toc.map((t) => <li key={t}>{t}</li>)}</ol>
      </section>
      <Chapter l={l} items={items} c={c} part={part} opener={false} />
      <section className="book-page"><Colophon site={site} line={`${l.id} ${l.title}`} draft={draft} /></section>
    </div>
  )
}

/** 여러 강의를 묶은 책. 주소의 ?ids=1-01,3-04 로 고르고(없으면 원본이 있는 강의 모두), 차례의 쪽 번호는 ?p=1-01:9,3-04:25 로 받는다 (book.mjs 가 두 번 조판해 채운다) */
export function BookAll({ site }: { site: SiteData }) {
  useTitle('수집인문학자 견본')
  const query = new URLSearchParams(location.search)
  const picked = (query.get('ids') ?? '').split(',').filter(Boolean)
  const ids = allLectures(site).map((x) => x.id).filter((id) => site.lectures[id] && (!picked.length || picked.includes(id)))
  const [data, setData] = useState<{ l: Lecture; items: Item[] }[]>()
  useEffect(() => {
    let live = true
    Promise.all(ids.map(async (id) => {
      const l = await loadData<Lecture>(`lectures/${id}.json`)
      return { l, items: await Promise.all(l.items.map((i) => loadData<Item>(`items/${i}.json`))) }
    })).then((d) => live && setData(d))
    return () => { live = false }
  }, [ids.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!ids.length) return <p className="wrap message">아직 책으로 만들 원고가 없습니다.</p>
  if (!data) return <p className="wrap message">원고를 읽는 중입니다.</p>

  const pages = Object.fromEntries((query.get('p') ?? '').split(',').filter(Boolean).map((x) => x.split(':')))
  const byId = new Map(data.map((d) => [d.l.id, d]))
  const draft = data.some((d) => d.l.status !== 'reviewed')
  const first = data[0]
  const [coverId, coverFile] = (first.l.book?.cover ?? (first.items[0]?.images[0] ? `${first.items[0].id}/${first.items[0].images[0].file}` : '')).split('/')
  const groups = [...site.curriculum.parts.map((part) => ({ key: `p${part.num}`, part, name: `${part.num}부 ${part.name}`, lectures: part.lectures })), { key: 'pa', part: undefined, name: '부록', lectures: site.curriculum.appendix }]
    .map((g) => ({ ...g, lectures: g.lectures.filter((x) => byId.has(x.id)) })).filter((g) => g.lectures.length)

  return (
    <div className="book book-all" data-ready>
      <p className="book-tool no-print">강의 {data.length}편을 묶은 책 견본입니다. 브라우저 인쇄 메뉴에서 PDF로 저장할 수 있습니다.</p>
      <section className="book-cover">
        <p className="book-series">TJ KIM COLLECTION <span>견본</span></p>
        <h1>수집인문학자</h1>
        <p className="book-sub">인간을 이해하고, 역사를 발견하다.</p>
        {coverId && <img src={itemImage(coverId, coverFile)} alt="" />}
        <p className="book-mark">소장품으로 배우는 수집인문학<span>{draft ? '검수 전 초안' : '검증 완료'} · {data.length}장</span></p>
      </section>
      <section className="book-page book-notice">
        <h2>이 책을 읽기 전에</h2>
        <Notice draft={draft} />
        <h3>장마다 같은 순서로 읽습니다</h3>
        <p className="book-small">여는 질문, 소장품을 놓고 읽는 이야기 세 꼭지, 역사적 배경, 소장품이 말하는 것과 말하지 못하는 것, 생각하고 해 보기, 사실과 출처.</p>
      </section>
      <section className="book-page book-contents">
        <h2>차례</h2>
        {groups.map((g) => (
          <div key={g.key}>
            <h3>{g.name}</h3>
            <ol className="book-toc-all">{g.lectures.map((x) => <li key={x.id}><span className="num">{x.id}</span><span>{x.title}</span><i />{pages[x.id] && <b>{pages[x.id]}</b>}</li>)}</ol>
          </div>
        ))}
      </section>
      {groups.map((g) => (
        <div key={g.key}>
          <section className="book-page book-part">
            <p className="book-kicker">{g.part ? `제${g.part.num}부` : '부록'}</p>
            <h2>{g.part ? g.part.name : '실습'}</h2>
            {g.part && <p className="book-part-q">{g.part.question}</p>}
            {g.part && <p className="book-small">이 부를 마치면: {g.part.outcome}</p>}
            <ol className="book-toc-all">{g.lectures.map((x) => <li key={x.id}><span className="num">{x.id}</span><span>{x.question}</span></li>)}</ol>
          </section>
          {g.lectures.map((x) => { const d = byId.get(x.id)!; return <Chapter key={x.id} l={d.l} items={d.items} c={x} part={g.part} opener /> })}
        </div>
      ))}
      <section className="book-page">
        <p className="book-kicker">이 책이 만들어진 과정</p>
        <ul>
          <li>소장품을 고르고 사진을 직접 읽어 자료 카드를 만들었습니다. 사진에서 읽은 것은 "확인"으로 표시했습니다.</li>
          <li>공개된 자료를 조사하고, 본문에 쓴 사실은 출처를 다시 열어 대조했습니다. 열지 못한 것은 쓰지 않거나 "모름"으로 남겼습니다.</li>
          <li>초안은 AI(Claude)가 썼습니다. 사람의 검수, 수집가 인터뷰, 전문가 검증, 사진 권리 확인은 아직 하지 않았습니다.</li>
          <li>같은 원고에서 강의 사이트, 영상 대본, 워크북이 함께 나옵니다.</li>
        </ul>
        <Colophon site={site} line={`견본 ${data.length}장`} draft={draft} />
      </section>
    </div>
  )
}
