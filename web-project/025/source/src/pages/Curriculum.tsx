import { useEffect, useState } from 'react'
import { Link, useTitle } from '../lib'
import type { CurriculumLecture, SiteData } from '../shared/types'
import { Art, StatusBadge } from '../shared/ui/parts'

export function Curriculum({ site }: { site: SiteData }) {
  useTitle('커리큘럼')
  const { parts, appendix, first } = site.curriculum
  const fromHash = () => Number(location.hash.match(/^#part(\d)$/)?.[1]) || (location.hash === '#appendix' ? 0 : 1)
  const [tab, setTab] = useState(fromHash)
  useEffect(() => {
    const on = () => setTab(fromHash())
    window.addEventListener('popstate', on)
    window.addEventListener('hashchange', on)
    return () => { window.removeEventListener('popstate', on); window.removeEventListener('hashchange', on) }
  }, [])
  const part = parts.find((p) => p.num === tab)
  const choose = (n: number) => { setTab(n); history.replaceState(null, '', n ? `#part${n}` : '#appendix') }

  const row = (l: CurriculumLecture) => {
    const state = site.lectures[l.id]
    const order = first.indexOf(l.id)
    const refs = state?.items ?? []
    const body = (
      <>
        <span className="row-no num">{l.id}</span>
        <span className="row-main">
          <strong>{l.title}</strong>
          <span className="row-q">{l.question}</span>
          <span className="row-meta">{refs.length ? `소장품 ${refs.join(', ')}` : `자료 후보: ${l.material}`}</span>
        </span>
        <span className="row-state">
          {order >= 0 && <span className="tag">먼저 만들기 {order + 1}</span>}
          {state ? <StatusBadge status={state.status} /> : <span className="waiting">준비 중</span>}
        </span>
      </>
    )
    return <li key={l.id}>{state ? <Link to={`/lecture/${l.id}`}>{body}</Link> : <div aria-disabled="true">{body}</div>}</li>
  }

  return (
    <>
      <section className="page-head">
        <div className="wrap split">
          <div>
            <h1>커리큘럼</h1>
            <p className="lead">다섯 부, {parts.reduce((n, p) => n + p.lectures.length, 0)}강. 사람을 이해하는 데서 시작해 직접 남기는 일로 끝납니다.</p>
          </div>
          <Art n={`part${part?.num ?? 5}`} alt="" />
        </div>
      </section>
      <div className="wrap curriculum">
        <div className="tabs" role="tablist" aria-label="부 고르기">
          {parts.map((p) => <button key={p.num} type="button" role="tab" aria-selected={tab === p.num} onClick={() => choose(p.num)}>{p.num}부</button>)}
          <button type="button" role="tab" aria-selected={tab === 0} onClick={() => choose(0)}>부록</button>
        </div>
        <div role="tabpanel">
          {part ? (
            <div className="part-head">
              <h2>{part.name}</h2>
              <p className="part-q">{part.question}</p>
              <p>끝나면: {part.outcome}</p>
            </div>
          ) : (
            <div className="part-head"><h2>부록. 실습</h2><p>29강 뒤에 붙이는 실습입니다.</p></div>
          )}
          <ul className="rows">{(part ? part.lectures : appendix).map(row)}</ul>
          <p className="note">원본이 없는 강의는 "준비 중"이며 열 수 없습니다.</p>
        </div>
      </div>
    </>
  )
}
