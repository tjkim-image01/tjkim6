import type { ReactNode } from 'react'
import type { CurriculumLecture, Flow, Item, Lecture, Part } from '../types'
import { Blank, Stamp, StatusBadge, itemImage } from './parts'
import { InlinePhoto, InlineText, type InlineEditor, type TextPath } from './InlineLectureEdit'
import { lectureLines, splitParas } from '../lines.mjs'

// 순서는 project/lecture/wiki/11-lecture-format.md 의 "강의 한 편의 틀"
export const SECTIONS = [
  ['intro', '여는 질문'], ['video', '영상'], ['story', '인문학 이야기'], ['background', '역사적 배경'], ['items', '소장품'],
  ['analysis', '가치 분석'], ['think', '생각하기'], ['practice', '실전 수집'], ['quiz', '퀴즈'], ['sources', '출처'],
] as const

const has = (s?: string) => Boolean(s && s.trim())

interface Props {
  lecture: Lecture
  curriculum: CurriculumLecture
  part?: Part
  items: Item[]
  localVideo?: string
  editor?: InlineEditor
  itemLink?: (item: Item, children: ReactNode) => ReactNode
  /** 문단마다 줄 번호 (고칠 곳을 "줄 12"처럼 말할 수 있게). 규칙은 shared/lines.mjs */
  lineNumbers?: boolean
}

export function LectureArticle({ lecture: l, curriculum, part, items, localVideo, itemLink, editor, lineNumbers }: Props) {
  const lineOf = lineNumbers ? new Map(lectureLines(l).map((x) => [x.key, x.n])) : null
  const ln = (key: string) => {
    const n = lineOf?.get(key)
    return n ? <span className="ln" aria-label={`줄 ${n}`} title={`줄 ${n}`}>{n}</span> : null
  }
  // 꼭지 위의 요약: 이 대목이 하려는 말과 글이 흘러가는 순서. 줄 번호와 같이 검토할 때만 보인다
  const flow = (f?: Flow) => lineNumbers && f && (has(f.aim) || f.steps?.some(has)) ? (
    <aside className="flow" aria-label="이 대목의 의도와 흐름">
      {has(f.aim) && <p><b>의도</b>{f.aim}</p>}
      {f.steps?.some(has) && <div><b>흐름</b><ol>{f.steps.filter(has).map((s, i) => <li key={i}>{s}</li>)}</ol></div>}
    </aside>
  ) : null
  const paragraphs = (s: string, key: string) => splitParas(s).map((p, i) => <p key={i}>{ln(`${key}.${i}`)}{p}</p>)
  const text = (path: TextPath, label: string, value: string | undefined, children: ReactNode) => editor
    ? <InlineText editor={editor} path={path} label={label} value={value ?? ''}>{children}</InlineText>
    : children
  // 꼭지 곁에 싣는 도판 ("소장번호/파일이름")
  const plate = (ref: string, story: number, plate: number) => {
    const [id, file] = ref.split('/')
    const it = items.find((x) => x.id === id)
    const im = it?.images.find((x) => x.file === file)
    const fig = it && im ? (
      <figure className="piece-plate" key={plate}>
        <img src={itemImage(it.id, im.file)} alt={im.alt} loading="lazy" />
        <figcaption>{im.korean || it.title.korean || it.title.original} <span className="num">{it.id}</span></figcaption>
      </figure>
    ) : null
    if (editor && items.length) {
      return <InlinePhoto key={plate} editor={editor} target={{ story, plate }} items={items} value={ref || undefined}>
        {fig ?? <span className="lecture-edit-add">도판 넣기</span>}
      </InlinePhoto>
    }
    return it && fig && itemLink ? <div key={plate}>{itemLink(it, fig)}</div> : fig
  }
  const section = (id: (typeof SECTIONS)[number][0], children: ReactNode) => (
    <section id={`s-${id}`} key={id}>
      <h2>{SECTIONS.find((s) => s[0] === id)![1]}</h2>
      {children}
    </section>
  )
  return (
    <article className="lecture">
      <header className="lecture-head">
        <p className="lecture-where">
          <span>{part ? `${part.num}부 ${part.name}` : '부록'}</span>
          <StatusBadge status={l.status} />
        </p>
        {text(['intro', 'question'], '여는 질문', l.intro?.question, <h1>{l.intro?.question || curriculum.question}</h1>)}
        {text(['title'], '강의 제목', l.title, <p className="lecture-name"><span className="num">{l.id}</span>{l.title}</p>)}
      </header>

      {section('intro', <>
        {/* 도입의 첫 말이 머리의 질문과 같으면 한 번만 보여 준다 */}
        {flow(l.intro?.flow)}
        {l.intro?.say?.some(has) ? <div className="say">{l.intro.say.map((s, i) =>
          has(s) && !(i === 0 && s.trim() === l.intro.question?.trim()) &&
          <div className="lecture-paragraph" key={i}>{text(['intro', 'say', i], `도입 문단 ${i + 1}`, s, <p>{ln(`intro.say.${i}`)}{s}</p>)}</div>)}</div>
          : <Blank>도입 이야기는 인터뷰 뒤에 씁니다.</Blank>}
        {l.intro?.goals?.length > 0 && <div className="goals"><h3>이 강의를 마치면</h3>
          <ul>{l.intro.goals.map((g, i) => <li key={i}>{text(['intro', 'goals', i], `학습 목표 ${i + 1}`, g, g)}</li>)}</ul></div>}
      </>)}

      {section('video', localVideo
        ? <video className="lecture-video" controls playsInline preload="metadata" src={localVideo} aria-label={l.video_title || l.title} />
        : l.video?.url
          ? <p><a className="btn" href={l.video.url} target="_blank" rel="noreferrer">영상 보기</a></p>
          : <div className="video-wait"><strong>{l.video_title || l.title}</strong><span>영상은 공개 준비 중입니다.</span></div>)}

      {section('story', l.story?.map((s, i) => (
        <div className="piece" key={i}>
          {text(['story', i, 'title'], '이야기 제목', s.title, <h3>{s.title}</h3>)}
          {flow(s.flow)}
          {(s.plates?.[0] || editor) && plate(s.plates?.[0] ?? '', i, 0)}
          {text(['story', i, 'body'], `${s.title} 본문`, s.body, has(s.body) ? paragraphs(s.body, `story.${i}.body`)
            : <Blank>인터뷰로 채울 자리{has(s.ask) && <em>{s.ask}</em>}</Blank>)}
          {s.plates && s.plates.length > 1 && <div className="piece-plates">{s.plates.slice(1).map((ref, p) => plate(ref, i, p + 1))}</div>}
        </div>
      )))}

      {section('background', l.background?.map((b, i) => (
        <div className="piece" key={i}>
          {text(['background', i, 'topic'], '배경 제목', b.topic, <h3>{b.topic}</h3>)}
          {flow(b.flow)}
          {text(['background', i, 'body'], `${b.topic} 본문`, b.body, has(b.body) ? paragraphs(b.body, `background.${i}.body`) : <Blank>출처를 찾은 뒤에 씁니다.</Blank>)}
        </div>
      )))}

      {section('items', items.length ? (
        <div className="lecture-items">
          {items.map((it) => {
            const cover = it.images.find((im) => im.file === l.item_covers?.[it.id]) ?? it.images[0]
            const card = (
              <figure className="plate">
                {cover && <img src={itemImage(it.id, cover.file)} alt={cover.alt} loading="lazy" />}
                <figcaption><span className="num">{it.id}</span><span lang="ja">{it.title.original}</span><span>{it.title.korean}</span></figcaption>
              </figure>
            )
            if (editor) return <InlinePhoto key={it.id} editor={editor} target={{ card: it.id }} items={[it]}
              value={cover && `${it.id}/${cover.file}`}>{card}</InlinePhoto>
            return <div key={it.id}>{itemLink ? itemLink(it, card) : card}</div>
          })}
        </div>
      ) : <Blank>소장품을 정하는 중입니다.<em>자료 후보: {curriculum.material}</em></Blank>)}

      {section('analysis', (
        <dl className="analysis">
          {l.analysis?.map((a, i) => <div key={i}>
            <dt>{text(['analysis', i, 'ask'], '가치 분석 질문', a.ask, a.ask)}</dt>
            <dd>{text(['analysis', i, 'answer'], '가치 분석 답변', a.answer, has(a.answer) ? <>{ln(`analysis.${i}.answer`)}{a.answer}</> : <span className="todo">아직 쓰지 않음</span>)}</dd>
          </div>)}
        </dl>
      ))}

      {section('think', l.think?.filter(has).length
        ? <ol className="think">{l.think.map((t, i) => has(t) && <li key={i}>{ln(`think.${i}`)}{text(['think', i], `생각하기 ${i + 1}`, t, t)}</li>)}</ol>
        : <Blank>생각할 질문을 정하는 중입니다.</Blank>)}

      {section('practice', l.practice?.filter(has).length
        ? <ul className="practice">{l.practice.map((t, i) => has(t) && <li key={i}>{ln(`practice.${i}`)}{text(['practice', i], `실전 수집 ${i + 1}`, t, t)}</li>)}</ul>
        : <Blank>해 볼 일을 정하는 중입니다.</Blank>)}

      {section('quiz', l.quiz?.length ? l.quiz.map((q, i) => (
        <div className="quiz" key={i}>
          {text(['quiz', i, 'prompt'], '퀴즈 질문', q.prompt, <p className="quiz-q">{ln(`quiz.${i}.prompt`)}{q.prompt}</p>)}
          <ol>{q.options.map((o, n) => <li key={n}>{text(['quiz', i, 'options', n], `보기 ${n + 1}`, o, o)}</li>)}</ol>
          <details open={editor ? true : undefined}><summary>정답 펼치기</summary>
            <p><strong>{q.answer}. {q.options[q.answer - 1]}</strong></p>
            {text(['quiz', i, 'explain'], '정답 풀이', q.explain, <p>{ln(`quiz.${i}.explain`)}{q.explain}</p>)}
          </details>
        </div>
      )) : <Blank>퀴즈는 원고를 쓴 뒤에 만듭니다.</Blank>)}

      {section('sources', l.claims?.length || l.sources?.length ? <>
        <ul className="claims">{l.claims?.map((c, i) => (
          <li key={i}><Stamp level={c.level} /><div>
            {text(['claims', i, 'text'], '사실 문장', c.text, <p>{c.text}</p>)}
            {(has(c.source) || editor) && text(['claims', i, 'source'], '사실 문장의 출처', c.source, <p className="src">{c.source || '출처 넣기'}</p>)}
          </div></li>
        ))}</ul>
        {l.sources?.length > 0 && <ul className="sources">{l.sources.map((s, i) => <li key={i}>{text(['sources', i], `참고 자료 ${i + 1}`, s, s)}</li>)}</ul>}
      </> : <Blank>아직 출처를 붙인 문장이 없습니다. 출처가 없으면 공개하지 않습니다.</Blank>)}
    </article>
  )
}
