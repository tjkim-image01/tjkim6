// 믿을 수 있게 만드는 규칙 (기획서 9절, process.md "공개 전 확인").
// 자료 만들기 화면, 자료 변환 도구, 시험이 같은 규칙을 쓴다.

export const LEVELS = {
  confirmed: { label: '확인', mean: '원물 판독이나 1차 사료로 확인', needs: '판독 기록 또는 사료' },
  sourced: { label: '근거 있음', mean: '믿을 만한 2차 자료가 있음', needs: '출처 링크 또는 서지' },
  view: { label: '해석', mean: '강사의 판단', needs: '누구의 해석인지' },
  unknown: { label: '모름', mean: '아직 확인하지 못함', needs: '무엇이 필요한지' },
}

export const STATUSES = {
  draft: { label: '검수 전 초안', who: 'AI · 조력자 초안' },
  owner_checked: { label: '사장님 확인', who: '사장님 확인' },
  reviewed: { label: '검증 완료', who: '전문가 검증' },
}

/** 사람이 눈으로 확인해야 하는 항목 */
export const MANUAL_CHECKS = [
  { id: 'unknown-wording', label: "'모름'인 내용을 본문에서 단정하지 않았다" },
  { id: 'rights', label: '개인정보, 얼굴, 저작권, 사진 사용을 확인했다' },
  { id: 'art', label: 'AI 삽화에는 "삽화" 표시가 있고 소장품 사진과 구분된다' },
  { id: 'phone', label: '휴대폰 너비에서 읽어 봤다' },
]

// 판매 안내로 읽히는 말. "가격과 가치"처럼 가치를 설명하는 말은 막지 않는다.
const SALES = /(구매\s*(문의|하기|링크)|판매\s*(문의|중|가)|입금|계좌\s*번호|[0-9][0-9,]*\s*(만\s*)?원(에|입니다|\s*판매))/

const filled = (s) => typeof s === 'string' && s.trim() !== ''
const list = (a) => (Array.isArray(a) ? a : [])

function allText(value, out = []) {
  if (typeof value === 'string') out.push(value)
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => allText(v, out))
  return out
}

/**
 * 원고가 얼마나 채워졌는지와 공개를 막는 것을 알려 준다.
 * level: 'owner' = 사장님 확인 전에 필요, 'review' = 공개(전문가 검증) 전에 필요
 */
export function lectureChecks(lecture, items = {}) {
  const l = lecture ?? {}
  const checks = []
  const add = (id, level, label, ok, hint = '') => checks.push({ id, level, label, ok: Boolean(ok), hint })
  const story = list(l.story)
  const claims = list(l.claims)
  const refs = list(l.items)

  add('question', 'owner', '여는 질문과 목표', filled(l.intro?.question) && list(l.intro?.goals).some(filled))
  add('story', 'owner', '인문학 이야기', story.length > 0 && story.every((s) => filled(s.body)),
    `${story.filter((s) => filled(s.body)).length}/${story.length} 꼭지 작성`)
  add('background', 'owner', '역사적 배경', list(l.background).length > 0 && list(l.background).every((s) => filled(s.body)))
  add('analysis', 'owner', '가치 분석', list(l.analysis).length > 0 && list(l.analysis).every((a) => filled(a.answer)))
  add('think', 'owner', '생각하기와 실전 수집', list(l.think).some(filled) && list(l.practice).some(filled))
  add('quiz', 'owner', '퀴즈', list(l.quiz).length > 0 && list(l.quiz).every((q) =>
    filled(q.prompt) && list(q.options).filter(filled).length >= 2 && Number.isInteger(q.answer) && q.answer >= 1 && q.answer <= list(q.options).length))
  add('owner', 'owner', '사장님 확인 기록 (이름, 날짜)', filled(l.review?.owner?.name) && filled(String(l.review?.owner?.date ?? '')))

  add('items', 'review', '소장품 자료 카드 1점 이상', refs.length > 0 && refs.every((id) => items[id]))
  add('items-reviewed', 'review', '쓰는 자료 카드가 모두 검증 완료', refs.length > 0 && refs.every((id) => items[id]?.status === 'reviewed'))
  add('claims', 'review', '사실 문장의 상태와 출처', claims.length > 0 && claims.every((c) =>
    LEVELS[c.level] && filled(c.text) && (c.level === 'unknown' || filled(c.source))),
    claims.length ? `${claims.length}문장` : '아직 없음')
  add('no-sales', 'review', '가격 판매 안내 없음', !allText({ ...l, interview: undefined }).some((t) => SALES.test(t)))
  for (const m of MANUAL_CHECKS) add(m.id, 'review', m.label, list(l.review?.checks).includes(m.id), '직접 확인')
  add('expert', 'review', '전문가 검증 기록 (이름, 날짜)', filled(l.review?.expert?.name) && filled(String(l.review?.expert?.date ?? '')))
  return checks
}

/** 그 상태로 올릴 수 없는 이유 목록. 빈 배열이면 올릴 수 있다 */
export function blockers(lecture, items, status) {
  if (status === 'draft') return []
  const need = status === 'owner_checked' ? ['owner'] : ['owner', 'review']
  return lectureChecks(lecture, items).filter((c) => need.includes(c.level) && !c.ok)
}

export function itemBlockers(item, status) {
  if (status !== 'reviewed') return []
  const out = []
  if (!list(item?.images).length) out.push('원본 사진')
  for (const [k, label] of [['copyright', '저작권'], ['privacy', '개인정보 · 얼굴'], ['photo_use', '사진 사용']]) {
    const v = item?.rights?.[k]
    if (!filled(v) || v.includes('확인 필요')) out.push(`${label} 확인`)
  }
  if (!list(item?.questions?.cannot_testify).some(filled)) out.push('증언하지 못하는 것')
  if (list(item?.facts).some((f) => f.level !== 'unknown' && !filled(f.source))) out.push('사실의 출처')
  return out
}

/** 어드민 시트에서 자료 카드로 가져와도 되는 열 (기획서 12절). 나머지는 버린다 */
export const ALLOWED_COLUMNS = {
  'Item No.': 'id', Type: '종류', TITLE: '원제', 'Maker (CN)': '제작자', Year: '연대', 연도from: '연도 시작', 연도to: '연도 끝',
  Size: '크기', 시대: '시대', 카테고리: '카테고리', 지역: '지역', 언어: '언어', '작품설명 (한글)': '작품 설명', 이야기: '이야기', 대표이미지: '대표 이미지',
}

/** 시트에서 복사한 표(탭으로 나뉜 제목 줄 + 한 줄)를 자료 카드 초안으로. 값은 모두 '모름'으로 시작한다 */
export function parseSheetRow(text) {
  const rows = parseTsv(String(text ?? '').replace(/\r/g, '')).filter((r) => r.some(filled))
  if (rows.length < 2) throw new Error('제목 줄과 자료 한 줄을 함께 붙여 넣어 주세요.')
  const [head, row] = rows
  const taken = {}
  const ignored = []
  head.forEach((h, i) => {
    const key = h.trim()
    if (!key) return
    if (Object.hasOwn(ALLOWED_COLUMNS, key)) taken[key] = (row[i] ?? '').trim()
    else ignored.push(key)
  })
  const id = taken['Item No.']
  if (!/^[A-Za-z0-9_-]{3,40}$/.test(id ?? '')) throw new Error("'Item No.' 열이 없거나 번호 형식이 다릅니다.")
  const facts = Object.entries(taken)
    .filter(([k, v]) => v && !['Item No.', 'TITLE', '작품설명 (한글)', '이야기', '대표이미지'].includes(k))
    .map(([k, v]) => ({ field: ALLOWED_COLUMNS[k], value: v, level: 'unknown', source: '어드민 시트 (확인 전)' }))
  const note = [taken['작품설명 (한글)'], taken['이야기']].filter(Boolean)
  return {
    item: {
      id, status: 'draft',
      title: { original: taken.TITLE ?? '', korean: '' },
      facts,
      questions: { who_when_why: '', how_passed_down: '', testifies: [], cannot_testify: [], unknown: note.map((n) => `시트의 설명 확인: ${n}`) },
      rights: { copyright: '확인 필요', privacy: '확인 필요', photo_use: '확인 필요', context_note: '' },
      images: [],
      used_in: [],
    },
    taken: Object.keys(taken),
    ignored,
  }
}

// 따옴표로 감싼 칸 안의 줄바꿈과 탭을 지킨다
function parseTsv(text) {
  const rows = [[]]
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"' && cell === '') quoted = true
    else if (ch === '\t') { rows.at(-1).push(cell); cell = '' }
    else if (ch === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]) }
    else cell += ch
  }
  rows.at(-1).push(cell)
  return rows
}

/** 커리큘럼 한 줄에서 강의 원본의 뼈대를 만든다. 글은 비워 둔다 */
export function skeleton(curriculum, id) {
  const part = curriculum.parts.find((p) => p.lectures.some((l) => l.id === id))
  const c = part?.lectures.find((l) => l.id === id) ?? curriculum.appendix.find((l) => l.id === id)
  if (!c) throw new Error(`커리큘럼에 없는 강의: ${id}`)
  return {
    id, slug: `${id.toLowerCase()}-lecture`, part: part?.num ?? 0, title: c.title, video_title: c.title, status: 'draft',
    intro: { question: c.question.endsWith('?') ? c.question : `${c.question}?`, goals: [], say: [] },
    story: c.topics.map((t) => ({ title: t, ask: `'${t}'에 얽힌 경험이나 소장품 이야기를 들려주세요.`, body: '' })),
    background: [{ topic: '이 강의를 이해하려면 알아야 할 시대', body: '' }],
    items: [],
    analysis: [{ ask: c.question, answer: '' }],
    think: [c.think], practice: [c.practice], quiz: [], interview: [], claims: [], sources: [],
    review: { owner: null, expert: null, checks: [] },
  }
}

/** 인터뷰 질문 (process.md) */
export const INTERVIEW = [
  '이 물건을 처음 봤을 때 무엇이 눈에 들어왔나요?',
  '어디서 어떻게 컬렉션에 들어왔나요?',
  '이 물건을 이해하려면 어떤 시대를 알아야 하나요?',
  '무엇을 보고 그 시대 것이라고 판단하나요?',
  '이 물건이 알려 주는 것과 알려 주지 못하는 것은 무엇인가요?',
  '사람들이 흔히 오해하는 점은 무엇인가요?',
  '보는 사람에게 던지고 싶은 질문 하나는 무엇인가요?',
]
