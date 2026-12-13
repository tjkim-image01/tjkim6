import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ArrowSquareOut, CheckCircle, Copy, X } from '@phosphor-icons/react'

// 이 PC 에서만: 패스키 셋팅하기 (깃 페이지 대화창을 Google 문서에 잇는 한 번짜리 순서).
// 사람이 해야 하는 일(권한 허용, 패스키 확인, 배포)은 Google 화면에서 한다. 이 창은 한 단계씩 보여 주고,
// 코드를 복사해 주고, 붙여 넣은 웹 앱 주소가 맞는지 확인해 저장한다.
export interface GoogleStatus {
  connected: boolean
  apiUrl: string
  lastPull: string
  lastError: string
  remote: number | null
  account: string
  projectName: string
  projectUrl: string
}

import { editorUrl } from '../../editor'
const API = editorUrl + '/__api/requests'
const STEP_KEY = 'tj-google-step'
const post = async (url: string, body: object) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Studio': '1' }, body: JSON.stringify(body) })
  const data = await r.json()
  if (!r.ok) throw new Error(data.error)
  return data
}

export function GoogleConnect({ status, where, onClose, onConnected }: {
  status: GoogleStatus | null
  where: { site: string; page: string; title: string }
  onClose: () => void
  onConnected: (s: GoogleStatus) => void
}) {
  const [step, setStep] = useState(() => { const n = Number(localStorage.getItem(STEP_KEY)); return n >= 0 && n < 6 ? n : 0 })
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('')
  const [code, setCode] = useState('')
  const [url, setUrl] = useState(status?.apiUrl ?? '')
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const [asked, setAsked] = useState<'' | 'ok' | 'fail'>('')
  const box = useRef<HTMLDivElement>(null)
  const account = status?.account ?? 'tjkim.image01'
  const project = status?.projectName ?? '수집인문학 연결'

  useEffect(() => {
    box.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  // 창을 닫았다 다시 열어도 하던 단계부터 (Google 화면을 오가다 닫는 일이 많다)
  useEffect(() => { try { localStorage.setItem(STEP_KEY, String(step < 6 ? step : 0)) } catch { /* 없음 */ } }, [step])
  useEffect(() => { box.current?.scrollTo({ top: 0 }) }, [step])

  const copy = async () => {
    try {
      const text = code || (await post(`${API}/google/script`, {})).code
      setCode(text)
      await navigator.clipboard.writeText(text)
      setCopied('ok')
    } catch { setCopied('fail') }
  }

  const check = async () => {
    setChecking(true)
    setResult(null)
    try {
      const s = await post(`${API}/google/connect`, { apiUrl: url.trim() })
      setResult({ ok: true, text: `연결됐습니다. 깃 페이지에서 남긴 글 ${s.remote ?? 0}건을 확인했습니다.` })
      onConnected(s)
      setStep(6)
    } catch (e) { setResult({ ok: false, text: (e as Error).message }) } finally { setChecking(false) }
  }

  const askRedeploy = async () => {
    try {
      await post(API, { ...where, text: '패스키 셋팅(Google 연결)을 마쳤습니다. 깃 페이지 두 사이트를 다시 올려 주세요.' })
      setAsked('ok')
    } catch { setAsked('fail') }
  }

  const steps: { title: string; body: ReactNode }[] = [
    {
      title: '코드 복사',
      body: (
        <>
          <p>Google 에 붙여 넣을 코드는 이 PC 가 만들어 둡니다. 아래 <b>코드 복사</b> 단추를 누르면 그 코드가 복사되고, 아래 칸에 무엇이 복사됐는지 보입니다.</p>
          <p>복사한 코드는 3단계에서 Google 화면에 <b>⌘V</b> 로 붙여 넣습니다. 그 사이에 다른 것을 복사하면 지워지니, 그때는 이 단계로 돌아와 다시 누르세요.</p>
          <div className="gc-row">
            <button type="button" className="btn" onClick={() => void copy()}><Copy size={18} />{code ? '다시 복사' : '코드 복사'}</button>
            {copied === 'ok' && <span className="gc-ok" role="status"><CheckCircle size={18} weight="fill" /> 복사했습니다. 다음으로 가세요.</span>}
          </div>
          {copied === 'fail' && <p className="gc-bad" role="alert">자동으로 복사하지 못했습니다. 아래 칸을 누르고 모두 선택(⌘A)한 뒤 복사(⌘C)해 주세요.</p>}
          {code && (
            <>
              <p className="gc-label">복사한 코드 ({code.split('\n').length}줄. 첫 줄이 <b>/**</b> 로 시작합니다)</p>
              <textarea className="gc-code" readOnly value={code} rows={8} onFocus={(e) => e.currentTarget.select()} aria-label="복사한 코드" />
            </>
          )}
          <p className="gc-aside">이 코드에는 이 PC 만 아는 <b>관리 열쇠</b>가 들어 있습니다. Google 화면 말고 다른 곳에 붙여 넣거나 남에게 보내지 마세요.</p>
        </>
      ),
    },
    {
      title: '새 프로젝트 만들기',
      body: (
        <>
          <p>Google 의 코드 편집 화면(Apps Script)에 이 연결을 위한 프로젝트를 하나 만듭니다.</p>
          <ol className="gc-sub">
            <li>아래 단추로 Google 코드 편집 화면을 엽니다. 새 창으로 열립니다.</li>
            <li>오른쪽 위 동그란 계정 그림을 눌러 <b>{account}</b> 계정인지 확인합니다. 다른 계정이면 그 자리에서 <b>{account}</b> 로 바꿉니다.</li>
            <li>왼쪽 위 <b>새 프로젝트</b>를 누릅니다.</li>
            <li>맨 위 <b>제목 없는 프로젝트</b>를 눌러 이름을 <b>{project}</b> 으로 바꾸고 <b>이름 바꾸기</b>를 누릅니다.</li>
          </ol>
          <div className="gc-row">
            <a className="btn-line" href={status?.projectUrl} target="_blank" rel="noreferrer"><ArrowSquareOut size={18} />Google 코드 편집 화면 열기</a>
          </div>
          <p className="gc-aside">전에 이미 만들었으면 새로 만들지 말고, 목록에서 <b>{project}</b> 을 눌러 엽니다. 이 창은 그대로 두고 Google 창과 오가며 진행하시면 됩니다.</p>
        </>
      ),
    },
    {
      title: '1단계에서 복사한 내용을 Code.gs 에 넣기',
      body: (
        <>
          <p>1단계에서 복사한 내용을 <b>Code.gs</b> 에 넣습니다. Code.gs 에 원래 있던 글은 지우고 넣습니다.</p>
          <ol className="gc-sub">
            <li>Google 화면 왼쪽 <b>파일</b> 목록에서 <b>Code.gs</b> 를 누릅니다.</li>
            <li>가운데에 원래 코드가 보입니다. 모두 선택(<b>⌘A</b>)하고 지웁니다(<b>Delete</b>).</li>
            <li>비어 있는 곳에 1단계에서 복사한 내용을 붙여 넣습니다(<b>⌘V</b>). 아무것도 붙지 않으면 <b>이전</b>을 눌러 1단계의 <b>코드 복사</b>를 다시 누르고 오세요.</li>
            <li>저장합니다(<b>⌘S</b>).</li>
          </ol>
          <p className="gc-aside">새 프로젝트의 Code.gs 에는 <b>function myFunction()</b> 같은 몇 줄이 들어 있습니다. 그것을 지우면 됩니다. 다른 파일은 만들지 않아도 됩니다.</p>
        </>
      ),
    },
    {
      title: '패스키로 권한 허용',
      body: (
        <>
          <p>위쪽 도구 줄의 함수 고르는 칸에서 <b>setup</b> 을 고르고 <b>실행</b>을 누릅니다. 창이 몇 개 이어서 뜹니다.</p>
          <ol className="gc-sub">
            <li><b>승인 필요</b> 창: <b>권한 검토</b></li>
            <li>계정 고르기: <b>{account}</b></li>
            <li><b>Google에서 확인하지 않은 앱</b>: 왼쪽 아래 <b>고급</b> → 맨 아래 <b>(안전하지 않음)으로 이동</b>. 직접 만든 코드라서 나오는 경고입니다.</li>
            <li><b>본인 확인</b>: <b>패스키</b>를 고르고 휴대폰이나 지문으로 확인합니다. 휴대폰에 알림이 오면 <b>예</b>를 누릅니다.</li>
            <li>권한 목록: 체크 칸이 보이면 <b>모두 선택</b>, 그다음 <b>계속</b> 또는 <b>허용</b></li>
          </ol>
          <p>아래 <b>실행 로그</b>에 <b>준비 끝</b>이 나오면 됩니다.</p>
        </>
      ),
    },
    {
      title: '웹 앱으로 배포',
      body: (
        <>
          <ol className="gc-sub">
            <li>오른쪽 위 <b>배포</b> → <b>새 배포</b></li>
            <li>왼쪽 톱니바퀴 → <b>웹 앱</b></li>
            <li>설명: <b>대화창</b></li>
            <li>다음 사용자 인증 정보로 실행: <b>나</b></li>
            <li>액세스 권한이 있는 사용자: <b>모든 사용자</b>. 바로 위의 <b>Google 계정이 있는 모든 사용자</b>와 헷갈리기 쉽습니다. 그것을 고르면 연결되지 않습니다.</li>
            <li><b>배포</b>를 누르고, <b>웹 앱 URL</b> 옆 <b>복사</b></li>
          </ol>
          <p className="gc-aside">전에 배포한 적이 있으면 새로 만들지 말고 <b>배포</b> → <b>배포 관리</b> → 연필 → 버전 <b>새 버전</b> → <b>배포</b>. 주소는 그대로입니다.</p>
        </>
      ),
    },
    {
      title: '주소 붙여 넣고 연결 확인',
      body: (
        <>
          <p>복사한 웹 앱 URL 을 아래 칸에 붙여 넣고 <b>연결 확인</b>을 누릅니다. 맞으면 이 PC 에 저장됩니다.</p>
          <form className="gc-row" onSubmit={(e) => { e.preventDefault(); void check() }}>
            <label className="sr-only" htmlFor="gc-url">웹 앱 URL</label>
            <input id="gc-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" spellCheck={false} />
            <button type="submit" className="btn" disabled={checking || !url.trim()}>{checking ? '확인하는 중' : '연결 확인'}</button>
          </form>
          {result && <p className={result.ok ? 'gc-ok' : 'gc-bad'} role={result.ok ? 'status' : 'alert'}>{result.text}</p>}
        </>
      ),
    },
    {
      title: '연결 끝',
      body: (
        <>
          <p className="gc-done"><CheckCircle size={22} weight="fill" /> {result?.text ?? '연결돼 있습니다.'}</p>
          <p>마지막으로 깃 페이지를 다시 올려야 깃 페이지 오른쪽에도 대화창이 생기고, 검토 사이트의 보내기 단추가 열립니다. 아래 단추를 누르면 Claude 에게 부탁이 남습니다.</p>
          <div className="gc-row">
            <button type="button" className="btn" disabled={asked === 'ok'} onClick={() => void askRedeploy()}>{asked === 'ok' ? '부탁을 남겼습니다' : '깃 페이지 다시 올려 달라고 남기기'}</button>
          </div>
          {asked === 'fail' && <p className="gc-bad" role="alert">남기지 못했습니다. 대화창에 직접 "깃 페이지 다시 올려 줘"라고 적어 주세요.</p>}
        </>
      ),
    },
  ]
  const last = steps.length - 1
  const now = steps[step]

  return (
    <div className="gc-back no-print" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="gc" role="dialog" aria-modal="true" aria-labelledby="gc-title" tabIndex={-1} ref={box}>
        <header>
          <div>
            <h2 id="gc-title">패스키 셋팅하기</h2>
            <p>깃 페이지에 남긴 글을 이 PC 로 가져오도록 Google 과 연결합니다. 한 번만 하면 되고 10분쯤 걸립니다. <b>컴퓨터에서</b> 하시고, 패스키를 넣어 둔 휴대폰을 곁에 두세요.</p>
          </div>
          <button type="button" className="chat-close" onClick={onClose} aria-label="창 닫기"><X size={20} /></button>
        </header>

        <div className="gc-progress" aria-hidden="true">
          {steps.slice(0, last).map((s, i) => <span key={s.title} className={i < step ? 'is-past' : i === step ? 'is-now' : ''} />)}
        </div>

        <section className="gc-step" aria-live="polite">
          <p className="gc-count">{step < last ? `${step + 1} / ${last} 단계` : '끝'}</p>
          <h3>{now.title}</h3>
          {now.body}
        </section>

        <footer className="gc-nav">
          {step > 0 && step < last ? <button type="button" className="btn-line" onClick={() => setStep(step - 1)}><ArrowLeft size={18} />이전</button> : <span />}
          {step < last - 1 && <button type="button" className="btn" onClick={() => setStep(step + 1)}>다음<ArrowRight size={18} /></button>}
          {step === last && <button type="button" className="btn-line" onClick={onClose}>닫기</button>}
        </footer>

        <p className="gc-foot">Google 화면의 글자는 조금 다를 수 있습니다. 막히면 창을 닫고 대화창에 어느 단계에서 막혔는지 적어 주세요. 다시 열면 하던 단계부터 이어집니다.</p>
      </div>
    </div>
  )
}
