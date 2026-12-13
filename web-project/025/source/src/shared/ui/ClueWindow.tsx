import { useState } from 'react'
import type { Item } from '../types'
import { Stamp, itemImage } from './parts'

const SEEN = ['깃발', '사람들의 자세', '성벽과 풍경', '그림 속 글자', '잘 모르겠다']
const STEPS = ['보기', '판단', '단서', '해석']

/**
 * 단서 열기 창 (기획서 8절). 설명을 듣기 전에 먼저 판단해 본다.
 * 정답 맞히기보다 "무엇을 보고 그렇게 판단했나"를 남긴다.
 */
export function ClueWindow({ item, link }: { item: Item; link?: React.ReactNode }) {
  const clue = item.clue!
  const [choice, setChoice] = useState<string | null>(null)
  const [seen, setSeen] = useState<string[]>([])
  const [step, setStep] = useState(0) // 0 보기 · 1 판단 · 2 단서 · 3 해석
  const open = step >= 2
  const box = (b: { x: number; y: number; w: number; h: number }) => ({ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` })
  const reset = () => { setChoice(null); setSeen([]); setStep(0) }

  return (
    <div className="clue">
      <ol className="clue-steps" aria-label="진행 단계">
        {STEPS.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} data-done={i < step || undefined}>{s}</li>)}
      </ol>

      <div className="clue-plate">
        <img src={itemImage(item.id, clue.image)} alt={item.images.find((i) => i.file === clue.image)?.alt ?? '소장품 판화'} />
        <span className={`clue-cover ${open ? 'is-open' : ''}`} style={box(clue.cover)} aria-hidden={open}><b>제목 가림</b></span>
      </div>
      <p className="clue-context">{clue.context}</p>

      <div className="clue-body" aria-live="polite">
        {step < 2 && (
          <>
            <p className="clue-q">{clue.question}</p>
            <div className="clue-choices" role="group" aria-label="판단">
              {['있었다', '없었다'].map((c) => (
                <button key={c} type="button" aria-pressed={choice === c} onClick={() => { setChoice(c); setStep(1) }}>{c}</button>
              ))}
            </div>
            {step === 1 && (
              <div className="clue-reason">
                <p>무엇을 보고 그렇게 판단했나요?</p>
                <div className="chips">
                  {SEEN.map((s) => (
                    <button key={s} type="button" aria-pressed={seen.includes(s)}
                      onClick={() => setSeen((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]))}>{s}</button>
                  ))}
                </div>
                <button type="button" className="btn" disabled={!seen.length} onClick={() => setStep(2)}>단서 열기</button>
              </div>
            )}
          </>
        )}

        {step >= 2 && (
          <div className="clue-reveal">
            <div className="clue-title-zoom">
              <img src={itemImage(item.id, clue.title_image)} alt={`제목 부분 확대: ${clue.title}`} />
              <span style={box(clue.point_box)} />
            </div>
            <div>
              <p className="clue-title" lang="ja">{clue.title}</p>
              <p className="clue-point"><em lang="ja">{clue.point}</em> {clue.point_note}</p>
              {step === 2 && <button type="button" className="btn" onClick={() => setStep(3)}>해석 보기</button>}
              {step === 3 && (
                <>
                  <p className="clue-mine">내 판단은 <strong>{choice}</strong>, 근거로 본 것은 <strong>{seen.join(', ')}</strong></p>
                  <ul className="clue-answer">
                    {clue.steps.map((s) => <li key={s.text}><Stamp level={s.level} /><span>{s.text}</span></li>)}
                  </ul>
                  <div className="clue-after">
                    {link}
                    <button type="button" className="btn-line" onClick={reset}>다시 해 보기</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
