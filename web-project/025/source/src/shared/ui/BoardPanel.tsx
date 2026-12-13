import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { PencilSimple, Plus, X } from '@phosphor-icons/react'

// 오른쪽 도구 막대의 "기준"과 "참고" 목록 (이 PC 에서만).
//   기준: 글을 쓰고 검토할 때 지킬 것. "찾을 말"을 넣으면 검사 도구가 그 말이 든 문장에 경고를 띄운다.
//   참고: Claude 가 알고 있었으면 하는 것 (링크, 사람, 사정). Claude 가 작업을 시작할 때 읽는다.
// 저장: project/requests/criteria.json, references.json
export type BoardKind = 'criteria' | 'references'
interface Item { id: string; text: string; find?: string[]; with?: string[]; limit?: number; at: string; updated?: string; by?: string }

const INFO: Record<BoardKind, { title: string; note: string; add: string; placeholder: string; empty: string }> = {
  criteria: {
    title: '기준',
    note: '글을 쓰고 검토할 때 지킬 것입니다. 한 줄에 하나씩 적어 주세요. Claude 는 글을 쓰고 고칠 때 이 목록을 따르고, 찾을 말을 넣은 기준은 자동으로 경고합니다.',
    add: '새 기준',
    placeholder: '예: 40~60대가 다 아는 말은 풀어 쓰지 않는다',
    empty: '아직 기준이 없습니다.',
  },
  references: {
    title: '참고 자료',
    note: 'Claude 가 알고 있었으면 하는 것을 적어 주세요. 링크, 사람, 사정, 자료 위치 무엇이든 됩니다. Claude 가 작업을 시작할 때 읽고, 링크는 열어 봅니다.',
    add: '새 참고 자료',
    placeholder: '예: https://... 사장님이 자주 보시는 경매 사이트',
    empty: '아직 적은 것이 없습니다.',
  },
}

import { editorUrl } from '../../editor'
const API = editorUrl + '/__api/board'
const post = async (url: string, body: object) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio': '1' }, body: JSON.stringify(body) })
  const data = await r.json()
  if (!r.ok) throw new Error(data.error)
  return data
}
const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }) : '')

/** 글 속 링크를 누를 수 있게 */
function Linked({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(/https?:\/\/[^\s<>"')]+/g)) {
    if (m.index! > last) parts.push(text.slice(last, m.index))
    parts.push(<a key={m.index} href={m[0]} target="_blank" rel="noreferrer">{m[0]}</a>)
    last = m.index! + m[0].length
  }
  parts.push(text.slice(last))
  return <>{parts}</>
}

/** 기준의 자동 검사 칸 (찾을 말, 함께 나오면, 한 문단에 몇 번) */
function CheckFields({ find, setFind, withW, setWith, limit, setLimit }: {
  find: string; setFind: (v: string) => void; withW: string; setWith: (v: string) => void; limit: string; setLimit: (v: string) => void
}) {
  return (
    <div className="board-check">
      <label>찾을 말 <small>(선택, 쉼표로 나눔)</small>
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="예: 환산하면, 다시 말해" />
      </label>
      <label>이 말과 함께 나올 때만 <small>(선택)</small>
        <input value={withW} onChange={(e) => setWith(e.target.value)} placeholder="예: 서기로, 뜻합니다" />
      </label>
      <label>한 문단에 이보다 많을 때만 <small>(선택, 숫자)</small>
        <input value={limit} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="예: 2" />
      </label>
    </div>
  )
}

export function BoardPanel({ kind, where, onClose, onAsked }: {
  kind: BoardKind; where: { site: string; page: string; title: string }; onClose: () => void; onAsked: () => void
}) {
  const info = INFO[kind]
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [find, setFind] = useState('')
  const [withW, setWith] = useState('')
  const [limit, setLimit] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState({ text: '', find: '', with: '', limit: '' })
  const [asked, setAsked] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${API}/${kind}`)
      const data = await r.json()
      if (!r.ok) throw new Error(data.error)
      setItems(data.items)
      setError('')
    } catch (e) { setError(`목록을 읽지 못했습니다. ${(e as Error).message ?? ''}`) }
  }, [kind])
  useEffect(() => { void load(); input.current?.focus() }, [load])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (editing) setEditing(null); else onClose() } }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose, editing])

  const add = async () => {
    if (!text.trim()) return
    try {
      const { item } = await post(`${API}/${kind}`, kind === 'criteria' ? { text, find, with: withW, limit } : { text })
      setItems((l) => [...l, item])
      setText(''); setFind(''); setWith(''); setLimit('')
      setError('')
    } catch (e) { setError(`넣지 못했습니다. ${(e as Error).message ?? ''}`) }
    input.current?.focus()
  }
  const startEdit = (x: Item) => {
    setEditing(x.id)
    setDraft({ text: x.text, find: (x.find ?? []).join(', '), with: (x.with ?? []).join(', '), limit: x.limit ? String(x.limit) : '' })
  }
  const save = async (id: string) => {
    try {
      const { item } = await post(`${API}/${kind}/update`, kind === 'criteria' ? { id, ...draft } : { id, text: draft.text })
      setItems((l) => l.map((x) => (x.id === id ? item : x)))
      setEditing(null)
      setError('')
    } catch (e) { setError(`고치지 못했습니다. ${(e as Error).message ?? ''}`) }
  }
  const remove = async (x: Item) => {
    if (!window.confirm(`이 ${info.title === '기준' ? '기준' : '항목'}을 지울까요?\n\n${x.text.slice(0, 80)}`)) return
    try {
      await post(`${API}/${kind}/delete`, { id: x.id })
      setItems((l) => l.filter((y) => y.id !== x.id))
      setError('')
    } catch (e) { setError(`지우지 못했습니다. ${(e as Error).message ?? ''}`) }
  }
  const askRewrite = async () => {
    try {
      const r = await fetch(editorUrl + '/__api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio': '1' },
        body: JSON.stringify({ ...where, text: `기준 ${items.length}개로 강의 원고를 다시 써 주세요. (오른쪽 도구 막대 > 기준)` }) })
      if (!r.ok) throw new Error((await r.json()).error)
      setAsked('대화창에 부탁을 남겼습니다. Claude 가 다음 작업 때 이 기준으로 원고를 다시 씁니다.')
      onAsked()
    } catch (e) { setAsked(`남기지 못했습니다. ${(e as Error).message ?? ''}`) }
  }

  return (
    <aside id={`board-${kind}`} className="chat board no-print" aria-label={info.title}>
      <header>
        <div>
          <h2>{info.title} <span className="board-count">{items.length}개</span></h2>
          <p>{info.note}</p>
        </div>
        <button type="button" className="chat-close" onClick={onClose} aria-label={`${info.title} 닫기`}><X size={20} /></button>
      </header>

      <ol className="board-list" aria-live="polite">
        {items.length === 0 && <li className="chat-empty">{info.empty}</li>}
        {items.map((x, i) => (
          <li key={x.id} className={editing === x.id ? 'is-editing' : ''}>
            <span className="board-n">{i + 1}</span>
            {editing === x.id ? (
              <form className="board-edit" onSubmit={(e) => { e.preventDefault(); void save(x.id) }}>
                <label className="sr-only" htmlFor={`edit-${x.id}`}>고칠 내용</label>
                <textarea id={`edit-${x.id}`} autoFocus rows={3} maxLength={1000} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
                {kind === 'criteria' && (
                  <CheckFields find={draft.find} setFind={(v) => setDraft({ ...draft, find: v })} withW={draft.with} setWith={(v) => setDraft({ ...draft, with: v })}
                    limit={draft.limit} setLimit={(v) => setDraft({ ...draft, limit: v })} />
                )}
                <div className="board-buttons">
                  <button type="submit" className="btn" disabled={!draft.text.trim()}>저장</button>
                  <button type="button" className="btn-line" onClick={() => setEditing(null)}>취소</button>
                </div>
              </form>
            ) : (
              <div className="board-body">
                <p><Linked text={x.text} /></p>
                {x.find && <small>찾을 말: {x.find.join(', ')}{x.with ? ` · 함께: ${x.with.join(', ')}` : ''}{x.limit ? ` · 한 문단 ${x.limit}번 넘으면` : ''}</small>}
                <small>{x.by === 'default' ? '기본 기준' : '적은 날'} {day(x.updated ?? x.at)}</small>
              </div>
            )}
            {editing !== x.id && (
              <div className="board-tools">
                <button type="button" onClick={() => startEdit(x)} aria-label={`${i + 1}번 고치기`} title="고치기"><PencilSimple size={18} /></button>
                <button type="button" onClick={() => void remove(x)} aria-label={`${i + 1}번 지우기`} title="지우기"><X size={18} weight="bold" /></button>
              </div>
            )}
          </li>
        ))}
      </ol>

      {error && <p className="chat-error" role="alert">{error}</p>}
      {kind === 'criteria' && items.length > 0 && (
        <div className="board-ask">
          <button type="button" className="btn-line" onClick={() => void askRewrite()}>이 기준으로 다시 써 달라고 남기기</button>
          {asked && <small role="status">{asked}</small>}
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); void add() }}>
        <label htmlFor={`board-new-${kind}`}>{info.add}</label>
        <textarea id={`board-new-${kind}`} ref={input} rows={2} maxLength={1000} value={text} placeholder={info.placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void add() } }} />
        {kind === 'criteria' && (
          <details className="board-more">
            <summary>자동 검사 (선택)</summary>
            <CheckFields find={find} setFind={setFind} withW={withW} setWith={setWith} limit={limit} setLimit={setLimit} />
          </details>
        )}
        <div>
          <small>Enter 로 넣기, Shift+Enter 로 줄 바꿈</small>
          <button type="submit" className="btn" disabled={!text.trim()}><Plus size={18} weight="bold" />넣기</button>
        </div>
      </form>
    </aside>
  )
}
