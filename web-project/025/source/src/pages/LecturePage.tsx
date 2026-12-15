import { ArrowLeft, ArrowRight, PencilSimple, Printer } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, SITE_BASE, allLectures, findLecture, invalidateLectureData, useItems, useLecture, useTitle } from '../lib'
import type { Item, Lecture, SiteData } from '../shared/types'
import type { InlineChange, InlineEditor } from '../shared/ui/InlineLectureEdit'
import { LectureArticle, SECTIONS } from '../shared/ui/LectureArticle'
import { Workbook } from '../shared/ui/Workbook'
import { Art } from '../shared/ui/parts'

import { editorUrl } from '../editor'
import videos from '../videos.json'

const EDIT_URL = editorUrl + '/__api/lecture-inline'
type EditSource = { lecture: Lecture; items: Item[]; base: string; reset?: boolean }

async function readEditResponse(response: Response): Promise<EditSource> {
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('원본 저장 서버에 연결할 수 없습니다.')
  const result = await response.json()
  if (!response.ok) throw new Error(result.error ?? '원본을 처리하지 못했습니다.')
  return result
}

export function LecturePage({ site, id, toolsReady }: { site: SiteData; id: string; toolsReady: boolean }) {
  const found = findLecture(site, id)
  const ready = Boolean(site.lectures[id])
  const { data: lecture, error } = useLecture(ready ? id : null)
  const { data: items } = useItems(site.lectures[id]?.items ?? [])
  const canEdit = toolsReady && site.mode === 'local' && !site.preview
  const [source, setSource] = useState<EditSource>()
  const [editing, setEditing] = useState(false)
  const [opening, setOpening] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [editError, setEditError] = useState('')
  // 판 고르기: 왼쪽과 오른쪽에 볼 판. 'now' 는 지금 글, '' 는 보지 않음(한쪽만)
  const [left, setLeft] = useState('now')
  // 주소에 ?old=v5 가 있으면 그 판을 오른쪽에 나란히 연다 (고치기 전 글로 돌아가는 링크)
  const [right, setRight] = useState(() => new URLSearchParams(location.search).get('old') ?? '')

  async function toggleEdit() {
    setNotice('')
    setEditError('')
    if (editing) { setEditing(false); return }
    setOpening(true)
    try {
      setSource(await readEditResponse(await fetch(`${EDIT_URL}/${encodeURIComponent(id)}`)))
      setEditing(true)
    } catch (e) {
      setEditError((e as Error).message)
    } finally {
      setOpening(false)
    }
  }

  const editor: InlineEditor | undefined = editing && source ? {
    active,
    open: (key) => { setNotice(''); setActive((current) => current ?? key) },
    close: () => setActive(null),
    save: async (change: InlineChange) => {
      const next = await readEditResponse(await fetch(EDIT_URL, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Studio': '1' },
        body: JSON.stringify({ id, base: source.base, change }),
      }))
      invalidateLectureData(id, next.lecture.items)
      setSource(next)
      setNotice(next.reset ? '저장했습니다. 원본이 바뀌어 검토 상태가 초안으로 돌아갔습니다.' : '원본에 저장했습니다.')
    },
  } : undefined
  const localVideo = videos.includes(id) ? `${SITE_BASE}/video/${id}.mp4` : undefined
  useTitle(source?.lecture.title ?? found?.lecture.title)

  if (!found) return <p className="wrap message">없는 강의입니다. <Link to="/curriculum">커리큘럼으로</Link></p>
  const all = allLectures(site)
  const at = all.findIndex((l) => l.id === id)
  const near = (n: number) => (all[n] && site.lectures[all[n].id] ? all[n] : null)

  if (!ready) {
    const { lecture: c, part } = found
    return (
      <div className="wrap narrow soon">
        <p className="lecture-where">{part ? `${part.num}부 ${part.name}` : '부록'}</p>
        <h1>{c.question}</h1>
        <p className="lecture-name"><span className="num">{c.id}</span> {c.title}</p>
        <p className="blank">이 강의는 준비 중입니다.</p>
        <h2>다룰 내용</h2>
        <ul>{c.topics.map((t) => <li key={t}>{t}</li>)}</ul>
        <p><Link className="btn" to="/curriculum">커리큘럼으로</Link></p>
      </div>
    )
  }
  if (error) return <p className="wrap message">강의를 읽지 못했습니다.</p>
  if (!lecture || !items) return <p className="wrap message">강의를 읽는 중입니다.</p>

  const versions = lecture.versions ?? []
  const nowName = `v${Math.max(0, ...versions.map((v) => Number(v.name.replace(/\D/g, '')) || 0)) + 1}`
  const current = source?.lecture ?? lecture
  // 최신이 위로: 지금 글, 그다음 예전 판들
  const choices = [{ value: 'now', label: `${nowName} 지금 글` },
    ...[...versions].reverse().map((v) => ({ value: v.name, label: `${v.name} ${v.label}${v.saved ? ` (${v.saved})` : ''}` }))]
  const labelOf = (name: string) => choices.find((c) => c.value === name)?.label ?? name
  const pick = (name: string) => (name === 'now' ? current : versions.find((v) => v.name === name)?.lecture)
  const noteOf = (name: string) => versions.find((v) => v.name === name)?.note
  const L = editing ? 'now' : pick(left) ? left : 'now'
  const R = editing || !pick(right) ? '' : right
  const article = (l: Lecture, live: boolean) => (
    <LectureArticle lecture={l} curriculum={found.lecture} part={found.part} items={source?.items ?? items}
      localVideo={live ? localVideo : undefined} editor={live ? editor : undefined}
      itemLink={(it, children) => <Link to={`/item/${it.id}`} className="plain-link">{children}</Link>}
      lineNumbers={site.mode === 'local' || Boolean(site.preview)} />
  )
  const notes = [L, R].filter((n) => n && n !== 'now' && noteOf(n)).map((n) => `${n}: ${noteOf(n)}`).join(' · ')

  return (
    <div className={`wrap reading${R ? ' is-compare' : ''}`}>
      <aside className="toc no-print">
        <nav aria-label="이 강의의 차례">
          {SECTIONS.map(([key, label]) => <a key={key} href={`#s-${key}`}>{label}</a>)}
        </nav>
        <Link className="btn-line" to={`/workbook/${id}`}><Printer size={20} />워크북</Link>
      </aside>
      <div>
        {(canEdit || versions.length > 0) && <div className="lecture-edit-toolbar no-print">
          {canEdit && <button type="button" className="btn-line" aria-pressed={editing} disabled={opening || Boolean(active)} onClick={toggleEdit}>
            <PencilSimple size={20} aria-hidden="true" />{opening ? '원본 읽는 중' : editing ? '편집 모드 종료' : '편집 모드'}
          </button>}
          {versions.length > 0 && !editing && (
            <div className="version-pick" role="group" aria-label="글 판 고르기">
              <label>왼쪽 글
                <select value={L} onChange={(e) => setLeft(e.target.value)}>
                  {choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </label>
              <label>오른쪽 글
                <select value={R} onChange={(e) => setRight(e.target.value)}>
                  <option value="">보지 않음 (한쪽만)</option>
                  {choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </label>
              {R
                ? <a className="version-link" href={location.pathname}>지금 글만 보기</a>
                : <a className="version-link" href={`?old=${versions[versions.length - 1].name}`}>고치기 전 글과 나란히 보기 ({versions[versions.length - 1].name})</a>}
            </div>
          )}
          <p role="status">{notice || (editing ? '수정할 글이나 사진을 클릭하세요.' : notes)}</p>
          {editError && <p className="lecture-edit-error" role="alert">{editError}</p>}
        </div>}
        {!R && <Art n={`part${found.part?.num ?? 5}`} alt="" className="lecture-art" />}
        {!R && L === 'now' && article(current, true)}
        {!R && L !== 'now' && <div className="version-only"><p className="version-label is-old">{labelOf(L)}</p>{article(pick(L)!, false)}</div>}
        {R && (
          <div className="version-compare">
            {[L, R].map((name, i) => (
              <section key={i} aria-label={`${i === 0 ? '왼쪽' : '오른쪽'} 글 ${labelOf(name)}`}>
                <p className={`version-label${name === 'now' ? '' : ' is-old'}`}>{labelOf(name)}</p>
                {article(pick(name)!, false)}
              </section>
            ))}
          </div>
        )}
        <nav className="pager no-print" aria-label="이전 다음 강의">
          {near(at - 1) ? <Link to={`/lecture/${all[at - 1].id}`}><ArrowLeft size={20} />{all[at - 1].title}</Link> : <span />}
          {near(at + 1) ? <Link to={`/lecture/${all[at + 1].id}`}>{all[at + 1].title}<ArrowRight size={20} /></Link>
            : all[at + 1] ? <span className="waiting">다음 강의 「{all[at + 1].title}」 준비 중</span> : <span />}
        </nav>
      </div>
    </div>
  )
}

export function WorkbookPage({ site, id }: { site: SiteData; id: string }) {
  const found = findLecture(site, id)
  const ready = Boolean(site.lectures[id])
  const { data: lecture } = useLecture(ready ? id : null)
  const { data: items } = useItems(site.lectures[id]?.items ?? [])
  useTitle(`${id} 워크북`)
  if (!found || !ready) return <p className="wrap message">이 강의의 워크북은 준비 중입니다. <Link to="/curriculum">커리큘럼으로</Link></p>
  if (!lecture || !items) return <p className="wrap message">워크북을 만드는 중입니다.</p>
  return (
    <div className="workbook-page">
      <div className="wrap workbook-bar no-print">
        <Link className="btn-line" to={`/lecture/${id}`}><ArrowLeft size={20} />강의 글</Link>
        <button type="button" className="btn" onClick={() => window.print()}><Printer size={20} />인쇄하기</button>
      </div>
      <Workbook lecture={lecture} curriculum={found.lecture} items={items} />
    </div>
  )
}
