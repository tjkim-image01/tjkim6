import type { CurriculumLecture, Item, Lecture } from '../types'
import { itemImage } from './parts'

const Lines = ({ n }: { n: number }) => <div className="lines" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</div>

/** A4 인쇄용 질문지. 정답은 싣지 않는다 */
export function Workbook({ lecture: l, curriculum, items }: { lecture: Lecture; curriculum: CurriculumLecture; items: Item[] }) {
  const think = l.think.filter(Boolean).length ? l.think.filter(Boolean) : [curriculum.think]
  const image = items[0]?.images[0]
  return (
    <div className="sheet">
      <header>
        <p>수집인문학 워크북 <span>{l.id}</span></p>
        <h1>{l.title}</h1>
        <p className="sheet-q">{l.intro.question || curriculum.question}</p>
        <p className="sheet-name">이름 <i /> 날짜 <i /></p>
      </header>
      <section>
        <h2>자료 관찰하기</h2>
        {image
          ? <figure><img src={itemImage(items[0].id, image.file)} alt={image.alt} /><figcaption>{items[0].id} <span lang="ja">{image.title}</span></figcaption></figure>
          : <div className="sheet-photo">관찰할 자료의 사진을 붙이거나 그려 보세요. ({curriculum.material})</div>}
        <table>
          <tbody>
            {['눈에 보이는 것', '짐작한 것', '그렇게 짐작한 까닭', '이 자료가 알려 주지 못하는 것', '더 확인할 것'].map((k) => <tr key={k}><th scope="row">{k}</th><td /></tr>)}
          </tbody>
        </table>
      </section>
      <section>
        <h2>생각하기</h2>
        {think.map((t) => <div key={t}><p>{t}</p><Lines n={3} /></div>)}
      </section>
      <section>
        <h2>실전 수집</h2>
        {(l.practice.filter(Boolean).length ? l.practice.filter(Boolean) : [curriculum.practice]).map((t) => <p key={t}>{t}</p>)}
        <table>
          <tbody>{['이름', '얻은 때', '얻은 곳', '얽힌 이야기'].map((k) => <tr key={k}><th scope="row">{k}</th><td /></tr>)}</tbody>
        </table>
      </section>
      {l.quiz.length > 0 && (
        <section>
          <h2>퀴즈</h2>
          {l.quiz.map((q, i) => <div key={i}><p>{q.prompt}</p><ol className="sheet-options">{q.options.map((o, n) => <li key={n}>{o}</li>)}</ol></div>)}
        </section>
      )}
    </div>
  )
}
