import { useState } from 'react'
import { MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react'
import { Link, findLecture, useItems, useTitle } from '../lib'
import type { SiteData } from '../shared/types'
import { Blank, Stamp, StatusBadge, itemImage } from '../shared/ui/parts'

// 커리큘럼 "5. 이미 작업해 둔 자료"
const CANDIDATES = [
  { name: '풍속화 앨범 (운초 전칭)', used: ['2-07', '4-05'] },
  { name: '삐라 (전단)', used: ['2-03', '3-04'] },
]

export function Archive({ site }: { site: SiteData }) {
  useTitle('자료실')
  const [filter, setFilter] = useState('')
  const used = [...new Set([...site.items.flatMap((i) => i.used_in), ...CANDIDATES.flatMap((c) => c.used)])].sort()
  const match = (ids: string[]) => !filter || ids.includes(filter)
  const items = site.items.filter((i) => match(i.used_in))
  const candidates = CANDIDATES.filter((c) => match(c.used))
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>자료실</h1>
          <p className="lead">강의에 쓰는 소장품만 자료 카드로 만듭니다. 카드마다 확인한 것과 모르는 것을 나눠 적습니다.</p>
        </div>
      </section>
      <div className="wrap archive">
        <label className="filter">쓰이는 강의
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">모두</option>
            {used.map((id) => <option key={id} value={id}>{id} {findLecture(site, id)?.lecture.title}</option>)}
          </select>
        </label>
        <ul className="cards">
          {items.map((i) => (
            <li key={i.id}>
              <Link to={`/item/${i.id}`} className="card dark">
                {i.cover && <img src={itemImage(i.id, i.cover)} alt="" loading="lazy" />}
                <span className="card-no num">{i.id}</span>
                <strong lang="ja">{i.title.original}</strong>
                <span>{i.title.korean}</span>
                <span className="card-foot"><StatusBadge status={i.status} /><span>쓰이는 강의 {i.used_in.join(', ')}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        {!items.length && <Blank>이 강의의 자료 카드는 아직 없습니다.</Blank>}
        {candidates.length > 0 && site.mode === 'local' && (
          <>
            <h2>카드를 만들 후보</h2>
            <ul className="candidates">{candidates.map((c) => <li key={c.name}><strong>{c.name}</strong><span>{c.used.join(', ')}</span></li>)}</ul>
          </>
        )}
      </div>
    </>
  )
}

const QUESTIONS = [
  ['who_when_why', '누가, 언제, 왜 만들었나'],
  ['how_passed_down', '어떻게 전해졌나'],
] as const

export function ItemPage({ site, id }: { site: SiteData; id: string }) {
  const known = site.items.some((i) => i.id === id)
  const { data } = useItems(known ? [id] : [])
  const item = data?.[0]
  const [at, setAt] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const [mark, setMark] = useState(false)
  useTitle(item?.title.korean || id)

  if (!known) return <p className="wrap message">공개한 자료 카드가 없습니다. <Link to="/archive">자료실로</Link></p>
  if (!item) return <p className="wrap message">자료 카드를 읽는 중입니다.</p>
  const image = item.images[at]
  const markable = item.clue && image?.file === item.clue.image
  const point = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`)
  }

  return (
    <div className="wrap item">
      <header>
        <p className="item-no"><span className="num">{item.id}</span><StatusBadge status={item.status} /></p>
        <h1 lang="ja">{item.title.original}</h1>
        <p>{item.title.korean}</p>
      </header>

      {image && (
        <section className="viewer" aria-label="사진">
          <button type="button" className={`viewer-stage ${zoom ? 'is-zoom' : ''}`} onClick={(e) => { point(e as unknown as React.PointerEvent<HTMLElement>); setZoom(!zoom) }}
            onPointerMove={(e) => zoom && point(e)} aria-label={zoom ? '축소하기' : '확대하기'}>
            <span className="viewer-frame" style={{ transformOrigin: origin }}>
              <img src={itemImage(item.id, image.file)} alt={image.alt} />
              {markable && mark && <span className="viewer-mark" style={{ left: `${item.clue!.cover.x}%`, top: `${item.clue!.cover.y}%`, width: `${item.clue!.cover.w}%`, height: `${item.clue!.cover.h}%` }} />}
            </span>
          </button>
          <div className="viewer-bar">
            <p><strong lang="ja">{image.title}</strong> {image.korean}{image.plate && <span> (판 {image.plate})</span>}</p>
            <div>
              {markable && <button type="button" className="btn-line" aria-pressed={mark} onClick={() => setMark(!mark)}>{mark ? '표시 지우기' : '제목 표시'}</button>}
              <button type="button" className="btn-line" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
                {zoom ? <MagnifyingGlassMinus size={20} /> : <MagnifyingGlassPlus size={20} />}{zoom ? '축소' : '확대'}
              </button>
            </div>
          </div>
          {item.images.length > 1 && (
            <ul className="thumbs">
              {item.images.map((im, i) => (
                <li key={im.file}><button type="button" aria-pressed={i === at} onClick={() => { setAt(i); setZoom(false) }}>
                  <img src={itemImage(item.id, im.file)} alt="" loading="lazy" /><span>{im.korean}</span>
                </button></li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="library">
        <section>
          <h2>기본 정보</h2>
          <dl className="facts">
            {item.facts.map((f) => (
              <div key={f.field}><dt>{f.field}</dt><dd><span>{f.value}</span><Stamp level={f.level} />{f.source && <small>{f.source}</small>}</dd></div>
            ))}
          </dl>
        </section>
        <section>
          <h2>다섯 질문</h2>
          {QUESTIONS.map(([k, label]) => <div className="ask" key={k}><h3>{label}</h3>{item.questions[k] ? <p>{item.questions[k]}</p> : <Blank>아직 확인하지 못했습니다.</Blank>}</div>)}
          <div className="ask"><h3>무엇을 증언하나</h3>
            <ul>{item.questions.testifies.map((t) => <li key={t.text}><Stamp level={t.level} /><span>{t.text}</span></li>)}</ul></div>
          <div className="ask not"><h3>무엇은 증언하지 못하나</h3><ul>{item.questions.cannot_testify.map((t) => <li key={t}>{t}</li>)}</ul></div>
          <div className="ask"><h3>아직 모르는 것</h3><ul>{item.questions.unknown.map((t) => <li key={t}>{t}</li>)}</ul></div>
        </section>
        <section>
          <h2>사진과 권리</h2>
          <dl className="facts">
            <div><dt>저작권</dt><dd>{item.rights.copyright}</dd></div>
            <div><dt>개인정보</dt><dd>{item.rights.privacy}</dd></div>
            <div><dt>사진 사용</dt><dd>{item.rights.photo_use}</dd></div>
            {item.rights.context_note && <div><dt>보여 줄 때</dt><dd>{item.rights.context_note}</dd></div>}
          </dl>
          <h2>이 자료를 쓰는 강의</h2>
          <ul className="uses">
            {item.used_in.map((l) => {
              const t = findLecture(site, l)?.lecture.title
              return <li key={l}>{site.lectures[l] ? <Link to={`/lecture/${l}`}>{l} {t}</Link> : <span>{l} {t} (준비 중)</span>}</li>
            })}
          </ul>
          <p><Link className="btn-line" to="/archive">자료실로</Link></p>
        </section>
      </div>
    </div>
  )
}
