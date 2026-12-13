// 강의 글의 줄 번호. 화면(LectureArticle)과 명령(tools/lines.mjs)이 같은 규칙으로 센다.
// 한 줄 = 화면의 한 문단. 원본 body 의 한 줄이 한 문단이다. 강의 한 편 안에서 1부터 이어 센다.
export const splitParas = (s) => String(s ?? '').split(/\n{2,}|\n/).filter((p) => p.trim())

export function lectureLines(l) {
  const out = []
  const put = (key, where, text) => out.push({ n: out.length + 1, key, where, text })
  const q = l.intro?.question?.trim()
  ;(l.intro?.say ?? []).forEach((s, i) => { if (s?.trim() && !(i === 0 && s.trim() === q)) put(`intro.say.${i}`, '여는 말', s) })
  ;(l.story ?? []).forEach((s, i) => splitParas(s.body).forEach((p, j) => put(`story.${i}.body.${j}`, `인문학 이야기 ${i + 1} 「${s.title}」`, p)))
  ;(l.background ?? []).forEach((b, i) => splitParas(b.body).forEach((p, j) => put(`background.${i}.body.${j}`, `역사적 배경 ${i + 1} 「${b.topic}」`, p)))
  ;(l.analysis ?? []).forEach((a, i) => { if (a.answer?.trim()) put(`analysis.${i}.answer`, `가치 분석 ${i + 1}`, a.answer) })
  ;(l.think ?? []).forEach((t, i) => { if (t?.trim()) put(`think.${i}`, `생각하기 ${i + 1}`, t) })
  ;(l.practice ?? []).forEach((t, i) => { if (t?.trim()) put(`practice.${i}`, `실전 수집 ${i + 1}`, t) })
  ;(l.quiz ?? []).forEach((x, i) => {
    if (x.prompt?.trim()) put(`quiz.${i}.prompt`, `퀴즈 ${i + 1} 질문`, x.prompt)
    if (x.explain?.trim()) put(`quiz.${i}.explain`, `퀴즈 ${i + 1} 풀이`, x.explain)
  })
  return out
}
