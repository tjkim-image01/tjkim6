import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUp, BookmarkSimple, ChatCircleDots, CloudArrowDown, Key, ListChecks, PaperPlaneRight, X } from '@phosphor-icons/react'
import { BoardPanel, type BoardKind } from './BoardPanel'
import { GoogleConnect, type GoogleStatus } from './GoogleConnect'
import { readName, saveName } from './nameCookie'

// 오른쪽 도구 막대와 대화창. 바로 답하는 채팅이 아니다. Claude 가 다음 작업 때 읽어 반영한 뒤 답을 단다.
//  - 이 PC (개발 서버): 글은 project/requests/chat.jsonl 에 쌓인다. Google 에 연결하면 깃 페이지 글도 여기로 모인다.
//  - 깃 페이지 (VITE_CHAT_API 를 넣어 빌드했을 때만): 글은 Google 문서 「수집인문학 대화창 기록」에 쌓인다.
//    그 브라우저에서 보낸 글과 그 답만 보인다.
export interface RequestMessage {
  id: string
  at: string
  from: 'user' | 'claude'
  site?: 'studio' | 'site' | 'review'
  via?: 'web'
  name?: string
  page?: string
  title?: string
  text: string
  re?: string
  done?: boolean
}

interface Props { site: 'studio' | 'site'; page: string; title: string }

import { editorUrl } from '../../editor'
const API = editorUrl + '/__api/requests'
const when = (iso: string) => new Date(iso).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })

export function RequestPanel(props: Props) {
  return !import.meta.env.VITE_CHAT_API ? <LocalChat {...props} /> : <WebChat {...props} />
}

/** 도구 막대 + 대화창 껍데기. 목록과 보내기는 두 방식이 같이 쓴다 */
function ChatShell({ site, page, title, messages, waiting, heading, note, extra, error, busy, fields, onOpen, onSend, onDelete, deleteNote, blocked, open, setOpen, railExtra }: Props & {
  messages: RequestMessage[]; waiting: number; heading: string; note: string; extra?: ReactNode; error: string; busy: boolean
  fields?: ReactNode; onOpen: () => void; onSend: (text: string) => Promise<boolean>; onDelete: (m: RequestMessage) => Promise<void>
  deleteNote: (m: RequestMessage) => string; blocked?: boolean; open: boolean; setOpen: (open: boolean) => void; railExtra?: ReactNode
}) {
  const [scope, setScope] = useState<'here' | 'all'>('here')
  const [text, setText] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => { document.body.classList.add('has-rail'); return () => document.body.classList.remove('has-rail') }, [])
  useEffect(() => {
    if (!open) return
    onOpen()
    input.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !blocked) setOpen(false) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, onOpen, blocked])

  const replies = new Map<string, RequestMessage[]>()
  for (const m of messages) if (m.re) replies.set(m.re, [...(replies.get(m.re) ?? []), m])
  const done = (m: RequestMessage) => (replies.get(m.id) ?? []).some((r) => r.done)
  const mine = messages.filter((m) => m.from === 'user')
  const here = mine.filter((m) => (m.site ?? site) === site && m.page === page)
  const shown = scope === 'here' ? here : mine

  useEffect(() => { if (open) end.current?.scrollIntoView({ block: 'end' }) }, [open, scope, messages.length])

  const send = async () => {
    const body = text.trim()
    if (!body || busy) return
    if (await onSend(body)) { setText(''); setScope('here') }
    input.current?.focus()
  }

  return (
    <>
      <div className="rail no-print" role="toolbar" aria-label="도구" aria-orientation="vertical">
        <button type="button" aria-expanded={open} aria-controls="request-panel" onClick={() => setOpen(!open)}>
          <ChatCircleDots size={24} weight={open ? 'fill' : 'regular'} />
          <span>대화</span>
          {waiting > 0 && <b aria-label={`반영을 기다리는 글 ${waiting}건`}>{waiting}</b>}
        </button>
        {railExtra}
        <button type="button" onClick={() => window.scrollTo({ top: 0 })}>
          <ArrowUp size={22} />
          <span>맨 위</span>
        </button>
      </div>

      {open && (
        <aside id="request-panel" className="chat no-print" aria-label="대화창">
          <header>
            <div>
              <h2>{heading}</h2>
              <p>{note}</p>
            </div>
            <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label="대화창 닫기"><X size={20} /></button>
          </header>
          {extra}
          <div className="chat-scope" role="tablist" aria-label="보는 범위">
            <button type="button" role="tab" aria-selected={scope === 'here'} onClick={() => setScope('here')}>이 화면 {here.length}</button>
            <button type="button" role="tab" aria-selected={scope === 'all'} onClick={() => setScope('all')}>전체 {mine.length}</button>
          </div>
          <p className="chat-where">지금 화면: <strong>{title}</strong></p>
          <div className="chat-list" aria-live="polite">
            {shown.length === 0 && <p className="chat-empty">{scope === 'here' ? '이 화면에 남긴 글이 아직 없습니다. 고치고 싶은 곳, 더하고 싶은 이야기를 편하게 적어 주세요.' : '남긴 글이 아직 없습니다.'}</p>}
            {shown.map((m) => (
              <div className="chat-item" key={m.id}>
                <div className={`chat-mine${m.via === 'web' ? ' is-web' : ''}`}>
                  <button type="button" className="chat-del" aria-label="이 글 지우기" title="이 글 지우기"
                    onClick={() => { if (window.confirm(deleteNote(m))) void onDelete(m) }}><X size={16} weight="bold" /></button>
                  {(m.name || (m.via === 'web' && import.meta.env.DEV)) && (
                    <small className="chat-from">{[m.via === 'web' && import.meta.env.DEV ? `깃 페이지${m.site === 'review' ? ' 검토 사이트' : ''}` : '', m.name].filter(Boolean).join(' · ')}</small>
                  )}
                  <p>{m.text}</p>
                  <small>{scope === 'all' && <>{m.title} · </>}{when(m.at)} · <em className={done(m) ? 'is-done' : ''}>{done(m) ? '반영함' : '읽기 전'}</em></small>
                </div>
                {(replies.get(m.id) ?? []).map((r) => (
                  <div className="chat-reply" key={r.id}>
                    <small>Claude · {when(r.at)}</small>
                    <p>{r.text}</p>
                  </div>
                ))}
              </div>
            ))}
            <div ref={end} />
          </div>
          {error && <p className="chat-error" role="alert">{error}</p>}
          <form onSubmit={(e) => { e.preventDefault(); void send() }}>
            {fields}
            <label htmlFor="request-text">이 화면에 남길 말</label>
            <textarea
              id="request-text" ref={input} rows={3} value={text} maxLength={4000} placeholder="예: 이 문단을 더 쉽게 써 줘"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send() } }}
            />
            <div>
              <small>Enter 로 보내기, Shift+Enter 로 줄 바꿈</small>
              <button type="submit" className="btn" disabled={busy || !text.trim()}><PaperPlaneRight size={18} weight="fill" />{busy ? '보내는 중' : '보내기'}</button>
            </div>
          </form>
        </aside>
      )}
    </>
  )
}

/** 이름 칸. 쿠키에서 읽고, 고치면 바로 쿠키에 적는다 */
function NameField({ name, setName }: { name: string; setName: (v: string) => void }) {
  return (
    <label className="chat-name">이름
      <input value={name} maxLength={30} autoComplete="name" placeholder="예: 김 사장"
        onChange={(e) => setName(e.target.value)} onBlur={(e) => saveName(e.target.value)} />
    </label>
  )
}

/** 이 PC: 개발 서버에 저장. 깃 페이지 글도 함께 보인다 */
function LocalChat(props: Props) {
  const { site, page, title } = props
  const [messages, setMessages] = useState<RequestMessage[]>([])
  const [google, setGoogle] = useState<GoogleStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [pulling, setPulling] = useState(false)
  const [guide, setGuide] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState(readName)
  const [open, setOpenChat] = useState(false)
  const [tool, setTool] = useState<BoardKind | null>(null)
  const setOpen = (v: boolean) => { setOpenChat(v); if (v) setTool(null) }
  const toggleTool = (k: BoardKind) => { setTool(tool === k ? null : k); setOpenChat(false) }
  const railExtra = (
    <>
      <button type="button" aria-expanded={tool === 'criteria'} aria-controls="board-criteria" onClick={() => toggleTool('criteria')}>
        <ListChecks size={24} weight={tool === 'criteria' ? 'fill' : 'regular'} />
        <span>기준</span>
      </button>
      <button type="button" aria-expanded={tool === 'references'} aria-controls="board-references" onClick={() => toggleTool('references')}>
        <BookmarkSimple size={24} weight={tool === 'references' ? 'fill' : 'regular'} />
        <span>참고</span>
      </button>
    </>
  )

  const load = useCallback(async () => {
    try {
      const r = await fetch(API)
      const data = await r.json()
      if (!r.ok) throw new Error(data.error)
      setMessages(data.messages)
      setGoogle(data.google)
      setError('')
    } catch (e) { setError(`남긴 글을 읽지 못했습니다. ${(e as Error).message ?? ''}`) }
  }, [])
  useEffect(() => { void load() }, [load])

  const post = async (url: string, body: object) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio': '1' }, body: JSON.stringify(body) })
    const data = await r.json()
    if (!r.ok) throw new Error(data.error)
    return data
  }

  const onSend = async (text: string) => {
    setBusy(true)
    try {
      saveName(name)
      const data = await post(API, { site, page, title, text, name: name.trim() })
      setMessages((list) => [...list, data.message])
      setError('')
      return true
    } catch (e) { setError(`보내지 못했습니다. ${(e as Error).message ?? ''}`); return false } finally { setBusy(false) }
  }

  const pullNow = async () => {
    setPulling(true)
    try {
      const data = await post(`${API}/google/pull`, {})
      setMessages(data.messages)
      setGoogle(data.google)
      setError('')
    } catch (e) { setError(`깃 페이지 글을 가져오지 못했습니다. ${(e as Error).message ?? ''}`); void load() } finally { setPulling(false) }
  }

  const onDelete = async (m: RequestMessage) => {
    try {
      await post(`${API}/delete`, { id: m.id })
      setMessages((list) => list.filter((x) => x.id !== m.id && x.re !== m.id))
      setError('')
    } catch (e) { setError(`지우지 못했습니다. ${(e as Error).message ?? ''}`) }
  }
  const deleteNote = (m: RequestMessage) => (m.via === 'web'
    ? '이 글을 지울까요? 달린 답도 함께 지워집니다.\n\n깃 페이지에서 온 글이라 이 PC 에서만 지워집니다. Google 문서의 기록은 그대로 남습니다.'
    : '이 글을 지울까요? 달린 답도 함께 지워집니다.')

  const waiting = (() => {
    const done = new Set(messages.filter((m) => m.from === 'claude' && m.done).map((m) => m.re))
    return messages.filter((m) => m.from === 'user' && !done.has(m.id)).length
  })()

  const extra = (
    <div className="chat-google">
      {google?.connected ? (
        <>
          <p>
            <strong>깃 페이지 글도 함께 봅니다.</strong>
            {google.lastPull ? ` 마지막으로 가져온 때 ${when(google.lastPull)}` : ' 아직 가져오지 않았습니다.'}
            {google.lastError && <span className="chat-google-err"> 마지막 시도가 실패했습니다: {google.lastError}</span>}
          </p>
          <div>
            <button type="button" className="btn-line" onClick={() => void pullNow()} disabled={pulling}><CloudArrowDown size={18} />{pulling ? '가져오는 중' : '지금 가져오기'}</button>
            <button type="button" className="btn-text" onClick={() => setGuide(true)}>패스키 셋팅 다시 보기</button>
          </div>
        </>
      ) : (
        <>
          <p><strong>깃 페이지와 아직 연결되지 않았습니다.</strong></p>
          <div><button type="button" className="btn" onClick={() => setGuide(true)}><Key size={18} weight="bold" />패스키 셋팅하기</button></div>
        </>
      )}
    </div>
  )

  return (
    <>
      <ChatShell
        {...props} messages={messages} waiting={waiting} busy={busy} error={error} onOpen={load} onSend={onSend} extra={google?.connected ? extra : undefined} blocked={guide}
        onDelete={onDelete} deleteNote={deleteNote} fields={<NameField name={name} setName={setName} />}
        open={open} setOpen={setOpen} railExtra={railExtra}
        heading="고칠 것을 적어 주세요"
        note="이곳에 남긴 의견은 025 강의 사이트에 따로 저장됩니다."
      />
      {tool && <BoardPanel key={tool} kind={tool} where={{ site, page, title }} onClose={() => setTool(null)} onAsked={load} />}
      {guide && <GoogleConnect status={google} where={{ site, page, title }} onClose={() => { setGuide(false); void load() }} onConnected={(s) => { setGoogle(s); void load() }} />}
    </>
  )
}

// ── 깃 페이지 ─────────────────────────────────────────────
interface WebMine { id: string; at: string; site: string; page: string; title: string; text: string; name?: string; reply?: string }
const STORE = 'tj-chat-v1'
const readMine = (): WebMine[] => { try { return JSON.parse(localStorage.getItem(STORE) || '[]') } catch { return [] } }
const saveMine = (list: WebMine[]) => { try { localStorage.setItem(STORE, JSON.stringify(list.slice(-200))) } catch { /* 저장을 못 해도 보낸 글은 Google 문서에 있다 */ } }
const remember = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k) ?? ''; localStorage.setItem(k, v) } catch { /* 없음 */ } return '' }

/** 깃 페이지: Google 웹 앱으로 보낸다. 이 브라우저에서 보낸 글과 그 답만 보인다 */
function WebChat(props: Props) {
  const { site, page, title } = props
  const api = String(import.meta.env.VITE_CHAT_API || '')
  const needCode = import.meta.env.VITE_CHAT_CODE === '1'
  const [mine, setMine] = useState<WebMine[]>(readMine)
  const [code, setCode] = useState(() => remember('tj-chat-code'))
  const [askCode, setAskCode] = useState(() => needCode && !remember('tj-chat-code'))
  const [name, setName] = useState(readName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const hp = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    const list = readMine()
    const ids = list.filter((m) => !m.reply).map((m) => m.id).slice(-100)
    if (!ids.length) return
    try {
      const r = await fetch(`${api}?action=status&ids=${encodeURIComponent(ids.join(','))}`, { signal: AbortSignal.timeout(20000) })
      const data = await r.json()
      if (!data.ok) return
      const got = new Map<string, string>(data.messages.map((m: { id: string; reply: string }) => [m.id, m.reply]))
      const next = list.map((m) => (got.get(m.id) ? { ...m, reply: got.get(m.id) } : m))
      saveMine(next)
      setMine(next)
    } catch { /* 답은 다음에 열 때 다시 본다 */ }
  }, [api])
  useEffect(() => { void refresh() }, [refresh])

  const onSend = async (text: string) => {
    if (needCode && !code.trim()) { setAskCode(true); setError('참여 코드를 적어 주세요. 안내받은 코드입니다.'); return false }
    setBusy(true)
    try {
      // text/plain 으로 보내면 사전 요청 없이 Apps Script 가 받는다
      const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: AbortSignal.timeout(30000),
        body: JSON.stringify({ kind: 'chat', site, page, title, name: name.trim(), code: code.trim(), text, website: hp.current?.value ?? '' }) })
      const data = await r.json().catch(() => ({ ok: false, error: '받는 곳(Google)이 답하지 않습니다. 잠시 뒤 다시 보내 주세요.' }))
      if (!data.ok) {
        if (/참여 코드/.test(data.error)) { setAskCode(true); remember('tj-chat-code', '') }
        throw new Error(data.error)
      }
      remember('tj-chat-code', code.trim())
      saveName(name)
      setAskCode(false)
      const next = [...readMine(), { id: data.id, at: data.at || new Date().toISOString(), site, page, title, text, name: name.trim() }]
      saveMine(next)
      setMine(next)
      setError('')
      return true
    } catch (e) {
      setError(`보내지 못했습니다. ${(e as Error).name === 'TimeoutError' ? '응답이 늦습니다. 잠시 뒤 다시 보내 주세요.' : (e as Error).message ?? ''}`)
      return false
    } finally { setBusy(false) }
  }

  const onDelete = async (m: RequestMessage) => {
    const next = readMine().filter((x) => x.id !== m.id)
    saveMine(next)
    setMine(next)
  }

  const messages: RequestMessage[] = mine.flatMap((m) => [
    { id: m.id, at: m.at, from: 'user' as const, site: m.site as 'site', page: m.page, title: m.title, text: m.text, name: m.name },
    ...(m.reply ? [{ id: `${m.id}-re`, at: m.at, from: 'claude' as const, re: m.id, text: m.reply, done: true }] : []),
  ])

  const fields = (
    <>
      <input ref={hp} name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <div className="chat-fields">
        {askCode && (
          <label>참여 코드
            <input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" required placeholder="안내받은 코드" />
          </label>
        )}
        <NameField name={name} setName={setName} />
      </div>
    </>
  )

  return (
    <ChatShell
      {...props} messages={messages} waiting={0} busy={busy} error={error} onOpen={refresh} onSend={onSend} fields={fields}
      open={open} setOpen={setOpen}
      onDelete={onDelete} deleteNote={() => '이 글을 이 화면에서 지울까요?\n\n이 브라우저에서만 지워집니다. 이미 보낸 글은 검토 기록에 남아 있습니다.'}
      heading="검토 의견을 적어 주세요"
      note="이곳에 남긴 의견은 025 강의 사이트에 따로 저장됩니다."
    />
  )
}
