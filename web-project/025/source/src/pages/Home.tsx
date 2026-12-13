import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import { Link, findLecture, useItems, useTitle } from '../lib'
import { useCountUp, useParallax, useReveal, useScrollProgress } from '../motion'
import type { Item, Level, SiteData } from '../shared/types'
import { ClueWindow } from '../shared/ui/ClueWindow'
import { Art, Stamp, itemImage } from '../shared/ui/parts'
import '../styles/home.css'

// 수집인문학 소개 화면도 이 다섯 단계를 쓴다
export const ROUTE = [
  ['발굴', '잊혀진 인류의 기록을 찾는다'],
  ['고증', '역사적 사실과 출처를 검증한다'],
  ['해석', '인문학적 의미와 가치를 발견한다'],
  ['보존', '인류의 문화적 기억을 지킨다'],
  ['전승', '다음 세대에 지식과 역사를 전달한다'],
]
// 첫 화면에서는 수집가가 실제로 하는 일로 풀어 쓴다
const WORK = [
  ['발굴', '경매 목록과 고서점에서 잊힌 종이 한 장을 찾아냅니다.'],
  ['고증', '소인과 주소, 인쇄 글자를 읽고 다른 기록과 맞춰 봅니다.'],
  ['해석', '이 자료가 무엇을 말하고 무엇을 말하지 못하는지 가립니다.'],
  ['보존', '빛과 습기를 피해 보관하고 번호와 기록을 붙입니다.'],
  ['전승', '다음 사람이 읽을 수 있게 글과 강의로 남깁니다.'],
]
// 먼저 만드는 세 강의에 어울리는 삽화
const FIRST_ART: Record<string, string> = { '1-01': 'part1', '3-04': 'part2', '3-01': 'part3' }

// 책상 위에 놓는 자료 (아래에 깔리는 것부터). 사진은 자료 카드의 것만 쓴다
const DESK = [
  { id: 'APKC181121151', file: 'p34.jpg', cls: 'desk-a' },
  { id: 'APAC220824120A', file: 'no13.jpg', cls: 'desk-b' },
  { id: 'APKC230615122EE', file: 'picture.jpg', cls: 'desk-c' },
  { id: 'APKC230615122GG', file: 'address.jpg', cls: 'desk-d' },
]

// 수집가의 눈: 1937년 엽서 한 장 읽기. 글은 자료 카드 APKC230615122GG 의 사실과 같아야 한다
// (project/lecture/01-curriculum/items/APKC230615122GG.yaml). 자리는 address.jpg (1600x1035) 에 대한 %
const EYE_ITEM = 'APKC230615122GG'
const EYE_IMAGE = { file: 'address.jpg', w: 1600, h: 1035 }
interface EyeStep { name: string; box?: { x: number; y: number; w: number; h: number }; zoom: number; facts: { level: Level; text: string }[]; ask: string }
const EYE: EyeStep[] = [
  { name: '엽서 한 장', zoom: 1,
    facts: [{ level: 'confirmed', text: '영국 1페니 우표가 인쇄된 엽서입니다. 한 면에 소인과 주소, 씰, 손글씨가 함께 있습니다.' }],
    ask: '수집가는 이 한 장에서 어디부터 볼까요?' },
  { name: '소인', box: { x: 44.5, y: 9.5, w: 15, h: 23 }, zoom: 2,
    facts: [{ level: 'confirmed', text: '소인은 10 JUL 1937, 오후 2시 45분입니다.' }],
    ask: '1937년 7월, 이 엽서는 어디에서 어디로 갔을까요?' },
  { name: '받는 사람', box: { x: 58.5, y: 43, w: 40, h: 44 }, zoom: 1.5,
    facts: [
      { level: 'confirmed', text: '받는 사람은 Mrs Arthur Hyde Lay, "Korea House", Kelso, Scotland 입니다.' },
      { level: 'sourced', text: '신문에 실린 글에 따르면, 조선에서 일한 영국 총영사가 1927년 은퇴한 뒤 스코틀랜드에서 산 집에 붙인 이름입니다.' },
    ],
    ask: '떠난 뒤에도 집에 그 이름을 붙인 마음은 무엇이었을까요?' },
  { name: '씰', box: { x: 39.5, y: 52, w: 19.5, h: 41 }, zoom: 1.7,
    facts: [{ level: 'confirmed', text: '연을 날리는 아이들 그림의 씰입니다. HOLIDAY GREETINGS, 保健, 1936-1937 이라고 찍혀 있습니다.' }],
    ask: '영국에서 부치는 엽서에 왜 이 씰을 붙였을까요?' },
  { name: '손글씨', box: { x: 31.5, y: 89.5, w: 31.5, h: 9.5 }, zoom: 2,
    facts: [
      { level: 'confirmed', text: '씰 아래에 손으로 In Pagoda Park 라고 적었습니다. 엽서의 서명은 Rosetta S. Hall 입니다.' },
      { level: 'unknown', text: '쓴 사람이 조선에서 일한 의료 선교사와 같은 사람인지는 아직 확인하지 못했습니다.' },
    ],
    ask: '쓴 사람은 누구이고, 받는 사람과 어떤 사이였을까요?' },
]

// 소장 목록(2026-10-17 에 내려받은 파일)의 건수. 한 점씩 검증한 수가 아니다
const SIZE = { total: 8703, groups: [
  { n: 3180, name: '판화와 인쇄물', what: '엽서, 삐라, 우키요에, 입체사진' },
  { n: 2329, name: '지도', what: '17~19세기 유럽 지도, 한국전쟁 지도' },
  { n: 2101, name: '책', what: '여행기, 교과서, 박물관 도록' },
  { n: 1093, name: '그 밖', what: '도자기, 부채, 책판, 도구' },
] }

export function Home({ site }: { site: SiteData }) {
  useTitle()
  const { curriculum: c } = site
  const { data: items } = useItems(site.items.map((i) => i.id))
  const byId = new Map((items ?? []).map((i) => [i.id, i]))
  const clueItem = site.clueItem ? byId.get(site.clueItem) : undefined
  const eyeItem = byId.get(EYE_ITEM)
  const first = c.first.map((id) => findLecture(site, id)!)
  const linkTo = (id: string) => (site.lectures[id] ? `/lecture/${id}` : '/curriculum')
  const total = c.parts.reduce((n, p) => n + p.lectures.length, 0)
  const root = useRef<HTMLDivElement>(null)
  useReveal(root, items)

  return (
    <div ref={root}>
      <section className="hero">
        <div className="wrap">
          <div className="hero-copy">
            <h1>인간을 이해하고,<br />역사를 발견하다.</h1>
            <p>수집가는 낡은 종이 한 장에서 무엇을 읽어 낼까요. 실제 소장품을 놓고 {total}강으로 배웁니다.</p>
            <div className="hero-actions">
              <Link className="btn" to={linkTo(c.first[0])}>첫 강의 보기<ArrowRight size={20} weight="bold" /></Link>
              {eyeItem && <a className="btn-line" href="#eye">수집가의 눈으로 보기</a>}
            </div>
          </div>
          {site.items.length === 0
            ? <Art n="hero" alt="책상에서 돋보기로 오래된 문서를 살피는 사람" />
            : <Desk items={byId} />}
        </div>
      </section>

      {eyeItem && <CollectorEye item={eyeItem} lecture={site.lectures['1-01'] ? '/lecture/1-01' : null} />}

      {clueItem?.clue && (
        <section className="band judge" id="clue">
          <div className="wrap">
            <div className="judge-copy reveal">
              <h2>먼저 판단해 보기</h2>
              <p className="lead">설명을 듣기 전에 그림을 보고 스스로 판단해 봅니다. 맞히는 것보다, 무엇을 보고 그렇게 판단했는지가 남습니다.</p>
              <ol className="judge-steps">
                <li>그림을 봅니다. 제목은 가려져 있습니다.</li>
                <li>있었던 일인지 판단하고, 근거로 본 것을 고릅니다.</li>
                <li>가린 제목을 열어 단서를 확인합니다.</li>
              </ol>
            </div>
            <div className="reveal">
              <ClueWindow item={clueItem} link={<Link className="btn" to={`/item/${clueItem.id}`}>자료 카드 보기</Link>} />
            </div>
          </div>
        </section>
      )}

      <WorkPath />

      {site.mode === 'local' && <CollectionSize />}

      <section className="band">
        <div className="wrap">
          <h2 className="reveal">먼저 만드는 세 강의</h2>
          <div className="first reveal">
            {first.map(({ lecture, part }, i) => (
              <Link key={lecture.id} to={linkTo(lecture.id)} className={i === 0 ? 'first-main' : 'first-side'}>
                <Art n={FIRST_ART[lecture.id] ?? `part${part?.num ?? 1}`} alt="" className={`first-art-${lecture.id}`} />
                <div>
                  <h3>{lecture.question}</h3>
                  <p><span className="num">{lecture.id}</span> {lecture.title}</p>
                  <p className="first-state">{site.lectures[lecture.id] ? (site.lectures[lecture.id].status === 'reviewed' ? '공개' : '원고 쓰는 중') : '준비 중'}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band path">
        <div className="wrap">
          <h2 className="reveal">다섯 부의 길</h2>
          <p className="lead reveal">이해가 먼저이고, 수집은 그다음입니다.</p>
          <ol>
            {c.parts.map((p) => (
              <li key={p.num} className="reveal">
                <Link to={`/curriculum#part${p.num}`}>
                  <span className="path-num">{p.num}부</span>
                  <span className="path-name"><strong>{p.question}</strong><span>{p.name}</span></span>
                  <span className="path-count">{p.lectures.length}강</span>
                  <ArrowRight size={22} />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {items && items.length > 0 && <Strip items={items} />}

      <section className="band learn">
        <div className="wrap">
          <blockquote className="reveal">
            <p>물건을 이해하기 전에 인간을 이해하고, 가격을 판단하기 전에 가치를 발견하는 것.</p>
            <footer>첫 강의 도입부에서 <span>(원고 초안)</span></footer>
          </blockquote>
          <h2 className="reveal">여기서 배우는 방법</h2>
          <ol className="learn-ways">
            <li className="reveal">
              <h3>강의 읽기</h3>
              <p>질문에서 시작해 소장품, 생각할 거리, 출처까지 한 편으로 읽습니다.</p>
              <Link className="more" to={linkTo(c.first[0])}>강의 읽으러 가기<ArrowRight size={18} /></Link>
            </li>
            <li className="reveal">
              <h3>단서 열기</h3>
              <p>설명을 듣기 전에 먼저 판단해 봅니다. 수집가가 자료 앞에서 하는 일입니다.</p>
              {clueItem?.clue
                ? <a className="more" href="#clue">단서 열어 보기<ArrowRight size={18} /></a>
                : <Link className="more" to="/humanities">수집인문학이란<ArrowRight size={18} /></Link>}
            </li>
            <li className="reveal">
              <h3>워크북</h3>
              <p>강의마다 A4 한 장으로 인쇄해 직접 적어 봅니다. 답은 적혀 있지 않습니다.</p>
              {site.lectures[c.first[0]]
                ? <Link className="more" to={`/workbook/${c.first[0]}`}>워크북 보기<ArrowRight size={18} /></Link>
                : <Link className="more" to="/curriculum">커리큘럼 보기<ArrowRight size={18} /></Link>}
            </li>
          </ol>
        </div>
      </section>
    </div>
  )
}

/** 수집가의 책상: 소장품 사진이 차례로 날아와 겹쳐 놓인다 */
function Desk({ items }: { items: Map<string, Item> }) {
  const stage = useRef<HTMLDivElement>(null)
  const shown = DESK.flatMap((d) => {
    const item = items.get(d.id)
    const image = item?.images.find((i) => i.file === d.file)
    return item && image ? [{ ...d, item, image }] : []
  })
  useParallax(stage, shown.length)
  return (
    <div className="desk-wrap">
      <div className="desk" ref={stage}>
        {shown.map(({ id, file, cls, item, image }) => (
          <Link key={id + file} to={`/item/${id}`} className={`desk-item ${cls}`} aria-label={`${item.title.korean} 자료 카드 보기`}>
            <span><img src={itemImage(id, file)} alt={image.alt} /></span>
          </Link>
        ))}
      </div>
      {shown.length > 0 && <p className="desk-note">책상 위의 자료는 티제이 김 컬렉션의 소장품입니다. 누르면 자료 카드가 열립니다.</p>}
    </div>
  )
}

/** 수집가의 눈: 엽서 한 장을 네 군데로 나누어 읽는다. 넓은 화면에서는 스크롤로, 어디서나 단추로 넘긴다 */
function CollectorEye({ item, lecture }: { item: Item; lecture: string | null }) {
  const [step, setStep] = useState(0)
  const [scrolly, setScrolly] = useState(false)
  const track = useRef<HTMLDivElement>(null)
  const last = EYE.length - 1
  const image = item.images.find((i) => i.file === EYE_IMAGE.file)

  useEffect(() => {
    const mq = matchMedia('(min-width: 1021px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)')
    const set = () => setScrolly(mq.matches)
    set()
    mq.addEventListener('change', set)
    return () => mq.removeEventListener('change', set)
  }, [])

  // 스크롤한 만큼 단계가 넘어간다
  useEffect(() => {
    const el = track.current
    if (!scrolly || !el) return
    let frame = 0
    const run = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const p = Math.min(0.999, Math.max(0, -r.top / (r.height - innerHeight)))
      setStep(Math.floor(p * EYE.length))
    }
    const ask = () => { if (!frame) frame = requestAnimationFrame(run) }
    run()
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', ask)
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(frame) }
  }, [scrolly])

  const go = (i: number) => {
    const next = Math.min(last, Math.max(0, i))
    const el = track.current
    if (scrolly && el) {
      const r = el.getBoundingClientRect()
      window.scrollTo({ top: scrollY + r.top + ((next + 0.5) / EYE.length) * (r.height - innerHeight), behavior: 'smooth' })
    } else setStep(next)
  }

  if (!image) return null
  const now = EYE[step]
  const b = now.box
  const s = now.zoom
  // 짚는 곳이 가운데로 오게 옮긴다. 사진 밖이 보이지 않게 끝에서는 멈춘다
  const shift = (center: number) => Math.min(0, Math.max((1 - s) * 100, 50 - center * s))
  const tx = b ? shift(b.x + b.w / 2) : 0
  const ty = b ? shift(b.y + b.h / 2) : 0
  const u = b && { x: (b.x / 100) * EYE_IMAGE.w, y: (b.y / 100) * EYE_IMAGE.h, w: (b.w / 100) * EYE_IMAGE.w, h: (b.h / 100) * EYE_IMAGE.h }

  return (
    <section className={`eye ${scrolly ? 'is-scrolly' : ''}`} id="eye" aria-labelledby="eye-title">
      <div className="eye-track" ref={track}>
        <div className="eye-sticky">
          <div className="wrap eye-grid">
            <figure className="eye-photo">
              <div className="eye-window">
              <div className="eye-frame" style={{ transform: `translate(${tx}%, ${ty}%) scale(${s})`, ['--s' as string]: s }}>
                <img src={itemImage(item.id, image.file)} alt={image.alt} width={EYE_IMAGE.w} height={EYE_IMAGE.h} />
                {u && (
                  <svg key={step} viewBox={`0 0 ${EYE_IMAGE.w} ${EYE_IMAGE.h}`} aria-hidden="true">
                    <path className="eye-dim" fillRule="evenodd" d={`M0 0H${EYE_IMAGE.w}V${EYE_IMAGE.h}H0Z M${u.x} ${u.y}h${u.w}v${u.h}h${-u.w}Z`} />
                    <rect className="eye-box eye-box-under" x={u.x} y={u.y} width={u.w} height={u.h} pathLength={1} />
                    <rect className="eye-box" x={u.x} y={u.y} width={u.w} height={u.h} pathLength={1} />
                  </svg>
                )}
              </div>
              </div>
              <figcaption><span className="num">{item.id}</span> {item.title.korean}</figcaption>
            </figure>

            <div className="eye-side">
              <h2 id="eye-title">수집가의 눈</h2>
              <p className="eye-lead">같은 엽서를 보아도 수집가는 다른 곳을 봅니다. 한 군데씩 따라가 보세요.</p>
              <ol className="eye-steps" aria-label="읽는 순서" onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(step + 1) }
                if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(step - 1) }
              }}>
                {EYE.map((x, i) => (
                  <li key={x.name}>
                    <button type="button" aria-current={i === step ? 'step' : undefined} data-done={i < step || undefined} onClick={() => go(i)}>{x.name}</button>
                  </li>
                ))}
              </ol>
              <div className="eye-detail" aria-live="polite" key={step}>
                <ul>
                  {now.facts.map((f) => <li key={f.text}><Stamp level={f.level} /><span>{f.text}</span></li>)}
                </ul>
                <p className="eye-ask"><b>생기는 질문</b>{now.ask}</p>
              </div>
              <div className="eye-nav">
                <button type="button" className="btn-line" disabled={step === 0} onClick={() => go(step - 1)}><ArrowLeft size={18} />이전</button>
                {step < last
                  ? <button type="button" className="btn" onClick={() => go(step + 1)}>다음<ArrowRight size={18} weight="bold" /></button>
                  : <Link className="btn" to={lecture ?? `/item/${item.id}`}>{lecture ? '이 엽서로 쓴 강의' : '자료 카드 보기'}<ArrowRight size={18} weight="bold" /></Link>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** 수집가가 하는 일: 스크롤하면 선이 그어지며 다섯 단계가 차례로 켜진다 */
function WorkPath() {
  const list = useRef<HTMLOListElement>(null)
  useScrollProgress(list, (p, el) => {
    // 목록이 화면 아래 4분의 1 지점을 지날 때부터 가운데쯤 올 때까지 다 그린다
    const drawn = Math.min(1, Math.max(0, (p - 0.12) / 0.38))
    el.style.setProperty('--p', drawn.toFixed(3))
    ;[...el.children].forEach((li, i) => li.classList.toggle('is-on', drawn >= (i + 0.35) / WORK.length))
    el.classList.add('is-live')
  })
  return (
    <section className="band work">
      <div className="wrap">
        <h2 className="reveal">수집가가 하는 일</h2>
        <p className="lead reveal">물건을 수집하는 사람은 많습니다. 그러나 인간을 이해하고 역사를 수집하는 사람, 우리는 그를 수집인문학자라고 부릅니다.</p>
        <ol className="work-path" ref={list}>
          {WORK.map(([name, text]) => <li key={name}><strong>{name}</strong><span>{text}</span></li>)}
        </ol>
        <Link to="/humanities" className="more">수집인문학이란<ArrowRight size={18} /></Link>
      </div>
    </section>
  )
}

/** 컬렉션의 크기: 화면에 들어오면 숫자를 센다 */
function CollectionSize() {
  const box = useRef<HTMLDivElement>(null)
  useCountUp(box)
  const count = (n: number) => <b data-count={n}>{n.toLocaleString('ko-KR')}</b>
  return (
    <section className="size">
      <div className="wrap" ref={box}>
        <div className="size-head">
          <h2>컬렉션의 크기</h2>
          <p className="size-total">{count(SIZE.total)}<span>건</span></p>
          <p>티제이 김 컬렉션의 소장 목록에 올라 있는 자료입니다. 강의는 이 가운데서 한 점씩 골라 확인하며 만듭니다.</p>
        </div>
        <ul className="size-groups">
          {SIZE.groups.map((g) => (
            <li key={g.name} style={{ ['--w' as string]: g.n / SIZE.groups[0].n }}>
              <p>{count(g.n)}</p>
              <i aria-hidden="true" />
              <strong>{g.name}</strong>
              <span>{g.what}</span>
            </li>
          ))}
        </ul>
        <p className="size-note">소장 목록 기준, 검증 전 (2026년 10월 17일에 내려받은 목록)</p>
      </div>
    </section>
  )
}

/** 자료 카드의 사진이 천천히 흘러간다. 마우스를 올리거나 초점이 가면 멈춘다 */
function Strip({ items }: { items: Item[] }) {
  const shots = items.flatMap((item) => item.images.map((image) => ({ item, image })))
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined}>
      {shots.map(({ item, image }) => (
        <li key={item.id + image.file}>
          <Link to={`/item/${item.id}`} tabIndex={hidden ? -1 : undefined}>
            <img src={itemImage(item.id, image.file)} alt={hidden ? '' : image.alt} loading="lazy" />
            <span><b className="num">{item.id}</b>{item.title.korean}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
  return (
    <section className="strip" aria-labelledby="strip-title">
      <div className="wrap">
        <h2 id="strip-title">자료실에서 꺼낸 것들</h2>
        <Link to="/archive" className="more">자료실 전체 보기<ArrowRight size={18} /></Link>
      </div>
      <div className="strip-view">
        <div className="strip-track">{row(false)}{row(true)}</div>
      </div>
    </section>
  )
}
