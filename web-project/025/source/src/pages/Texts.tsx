import { Link, useTitle } from '../lib'
import { LEVELS, STATUSES } from '../shared/rules.mjs'
import type { Level, Status } from '../shared/types'
import { Art, Stamp } from '../shared/ui/parts'
import { ROUTE } from './Home'

// 기획서 2절의 철학을 사이트의 규칙으로
const PRINCIPLES = [
  ['물건보다 인간을 먼저 이해한다', '모든 강의가 물건 사진이 아니라 질문으로 시작합니다.'],
  ['이해가 먼저, 수집은 그다음', '1부에서 5부로 갑니다. 실전 수집은 마지막입니다.'],
  ['가격보다 가치', '강의 화면에는 가격표도 구매 단추도 두지 않습니다.'],
  ['소장품은 살아 있는 교재다', '강의마다 실제 소장품을 보고, 자료 카드로 확인합니다.'],
  ['물건 하나가 모든 사실을 증명하지는 않는다', '설명마다 어디까지 확인했는지 표시합니다.'],
]
const FIELDS = [
  ['역사학', '과거의 인간과 사회를 연구한다'],
  ['고고학', '물질적 흔적을 통해 과거를 연구한다'],
  ['박물관학', '문화유산을 연구하고 관리한다'],
  ['수집학', '인간의 수집 행위와 의미를 연구한다'],
]

export function Humanities() {
  useTitle('수집인문학')
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>수집인문학</h1>
          <p className="definition">인간과 문명에 대한 이해를 바탕으로 역사적·문화적 자료를 발굴하고, 그 가치를 검증하여 인류의 지식과 기억을 보존하고 전승하는 실천적 인문학.</p>
          <p className="note">The Humanities of Collecting. 정립된 학문 이름이 아니라 이 과정의 교육 철학이자 이름입니다.</p>
        </div>
      </section>
      <section className="band">
        <div className="wrap">
          <h2>다섯 원칙</h2>
          <ol className="principles">{PRINCIPLES.map(([a, b]) => <li key={a}><strong>{a}</strong><span>{b}</span></li>)}</ol>
        </div>
      </section>
      <section className="band what">
        <div className="wrap">
          <h2>자료 하나가 지나가는 다섯 단계</h2>
          <ol className="route">{ROUTE.map(([n, t]) => <li key={n}><strong>{n}</strong><span>{t}</span></li>)}</ol>
        </div>
      </section>
      <section className="band">
        <div className="wrap narrow">
          <h2>기존 학문과 함께 서는 자리</h2>
          <p className="lead">수집과 닿은 분야는 이미 있습니다. 수집인문학은 그 위에서 사람과 시대를 이해하고 자료를 직접 검증하는 실천을 더합니다.</p>
          <table className="fields">
            <tbody>
              {FIELDS.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}
              <tr className="ours"><th scope="row">수집인문학</th><td>인간과 문명을 이해하고, 그 증거가 되는 자료를 직접 발굴하고 검증한다</td></tr>
            </tbody>
          </table>
          <p><Link className="btn" to="/curriculum">커리큘럼 보기</Link></p>
        </div>
      </section>
    </>
  )
}

export function About() {
  useTitle('소개')
  return (
    <>
      <section className="page-head">
        <div className="wrap split">
          <div>
            <h1>소개</h1>
            <p className="lead">수집인문학자, TJ KIM COLLECTION. 실제 소장품을 교재로 삼는 인문학 강의를 준비합니다.</p>
          </div>
          <Art n="part5" alt="" />
        </div>
      </section>
      <section className="band">
        <div className="wrap narrow">
          <h2>강사</h2>
          <div className="blank">강사의 수집 경험과 이력은 본인 확인과 동의를 받은 뒤에 적습니다.</div>
          <h2>검수 원칙</h2>
          <p className="lead">원고는 세 단계를 지나며, 마지막 단계를 통과한 것만 공개합니다.</p>
          <ol className="gates">{(Object.keys(STATUSES) as Status[]).map((s) => <li key={s}><strong>{STATUSES[s].label}</strong><span>{STATUSES[s].who}</span></li>)}</ol>
          <table className="fields">
            <tbody>{(Object.keys(LEVELS) as Level[]).map((l) => <tr key={l}><th scope="row"><Stamp level={l} /></th><td>{LEVELS[l].mean}<small>필요한 것: {LEVELS[l].needs}</small></td></tr>)}</tbody>
          </table>
          <h2>권리와 윤리</h2>
          <ul className="ethics">
            <li>편지, 일기, 사진 속 개인정보와 얼굴은 공개 전에 확인하고 필요하면 가립니다.</li>
            <li>소장하고 있어도 저작권까지 가진 것은 아닙니다. 보호 기간이 남은 작품은 이용 허락을 확인합니다.</li>
            <li>영토, 전쟁, 식민지 자료는 지도나 그림 한 장으로 결론을 내리지 않습니다.</li>
            <li>AI로 만든 그림은 "삽화"로 표시하고 소장품 사진과 섞지 않습니다.</li>
          </ul>
          <h2>하지 않는 것</h2>
          <p>소장품을 팔거나, 가격을 매겨 주거나, 자격증을 발급하지 않습니다.</p>
        </div>
      </section>
    </>
  )
}
