import { useEffect, useState } from 'react'
import { editorAvailable } from './editor'
import { TextAa } from '@phosphor-icons/react'
import { Link, usePath, useSite } from './lib'
import { LEVELS } from './shared/rules.mjs'
import type { Level } from './shared/types'
import { Stamp } from './shared/ui/parts'
import { RequestPanel } from './shared/ui/RequestPanel'
import { Home } from './pages/Home'
import { Humanities, About } from './pages/Texts'
import { Curriculum } from './pages/Curriculum'
import { LecturePage, WorkbookPage } from './pages/LecturePage'
import { Archive, ItemPage } from './pages/Archive'
import { BookAll, BookPage } from './pages/BookPage'

const NAV = [['/humanities', '수집인문학'], ['/curriculum', '커리큘럼'], ['/archive', '자료실'], ['/about', '소개']]

export function App() {
  const path = usePath()
  const [toolsReady, setToolsReady] = useState(false)
  useEffect(() => { void editorAvailable().then(setToolsReady) }, [])
  const { data: site, error } = useSite()
  const [big, setBig] = useState(() => { try { return localStorage.getItem('tj025.big') === '1' } catch { return false } })
  useEffect(() => {
    document.documentElement.classList.toggle('big', big)
    try { localStorage.setItem('tj025.big', big ? '1' : '0') } catch { /* 저장을 못 해도 화면은 바뀐다 */ }
  }, [big])

  // 주소에 #자리 가 있으면 자료를 읽은 뒤 그리로 간다
  useEffect(() => { if (site && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView() }, [site, path])

  const [, a, b] = path.split('/')
  const dark = a === 'item'
  useEffect(() => { document.body.classList.toggle('dark', dark) }, [dark])

  let page
  if (error) page = <p className="wrap message">자료를 읽지 못했습니다. 저장소 맨 위에서 <code>npm run data</code> 를 실행해 주세요.</p>
  else if (!site) page = <p className="wrap message">자료를 읽는 중입니다.</p>
  else if (!a) page = <Home site={site} />
  else if (a === 'humanities') page = <Humanities />
  else if (a === 'curriculum') page = <Curriculum site={site} />
  else if (a === 'lecture' && b) page = <LecturePage toolsReady={toolsReady} key={b} site={site} id={b} />
  else if (a === 'workbook' && b) page = <WorkbookPage key={b} site={site} id={b} />
  else if (a === 'archive') page = <Archive site={site} />
  else if (a === 'item' && b) page = <ItemPage key={b} site={site} id={b} />
  else if (a === 'about') page = <About />
  else if (a === 'book' && b === 'all') page = <BookAll site={site} />
  else if (a === 'book' && b) page = <BookPage key={b} site={site} id={b} />
  else page = <p className="wrap message">없는 화면입니다. <Link to="/">처음으로</Link></p>

  return (
    <>
      <a className="skip" href="#main">본문으로 바로 가기</a>
      {site?.preview && <p className="preview-note no-print" role="note"><strong>검토용으로 공개한 초안입니다.</strong> AI 가 쓴 글이며 아직 사람이 검수하지 않았습니다. 사실로 인용하거나 옮겨 싣지 말아 주세요.</p>}
      <header className="top no-print">
        <div className="wrap">
          <Link to="/" className="brand"><strong>수집인문학</strong><span>TJ KIM COLLECTION</span></Link>
          <nav aria-label="주 메뉴">
            {NAV.map(([to, label]) => <Link key={to} to={to} aria-current={path.startsWith(to) ? 'page' : undefined}>{label}</Link>)}
          </nav>
          <button type="button" className="big-toggle" aria-pressed={big} onClick={() => setBig(!big)}><TextAa size={22} weight="bold" />큰 글씨</button>
        </div>
      </header>
      <main id="main">{page}</main>
      <footer className="foot no-print">
        <div className="wrap">
          <div>
            <p className="foot-brand">인간을 이해하고, 역사를 발견하다.</p>
            <p>수집인문학자, TJ KIM COLLECTION</p>
            <p className="foot-note">{site?.mode === 'public' ? '검증을 마친 강의만 공개합니다.' : site?.preview ? '검토용으로 공개한 초안입니다. 검증을 마치면 이 안내를 내립니다.' : '지금 보시는 것은 검수 전 초안입니다. 검증을 마친 강의만 공개합니다.'}</p>
            <p className="foot-note">유튜브 채널과 오류 제보 창구는 공개 전에 정합니다.</p>
          </div>
          <dl>
            {(Object.keys(LEVELS) as Level[]).map((l) => <div key={l}><dt><Stamp level={l} /></dt><dd>{LEVELS[l].mean}</dd></div>)}
          </dl>
        </div>
      </footer>
      {/* 편집 서버가 실행 중일 때만 025의 대화창을 연다. */}
      {toolsReady && <RequestPanel site="site" page={path} title={`강의 사이트 ${path === '/' ? '첫 화면' : path}`} />}
    </>
  )
}
