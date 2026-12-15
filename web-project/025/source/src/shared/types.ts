// 원본(lecture.yaml · items/*.yaml · curriculum.yaml)의 모양. 설명: project/lecture/wiki/11-lecture-format.md
export type Level = 'confirmed' | 'sourced' | 'view' | 'unknown'
export type Status = 'draft' | 'owner_checked' | 'reviewed'

export interface CurriculumLecture {
  id: string
  title: string
  question: string
  topics: string[]
  material: string
  think: string
  practice: string
}
export interface Part {
  num: number
  name: string
  question: string
  outcome: string
  lectures: CurriculumLecture[]
}
export interface Curriculum {
  version: string
  updated: string
  first: string[]
  parts: Part[]
  appendix: CurriculumLecture[]
}

export interface Claim { text: string; level: Level; source?: string }
export interface Quiz { type: string; prompt: string; options: string[]; answer: number; explain: string }
export interface Review { name: string; date: string }

export interface LectureVersion {
  name: string
  label: string
  saved?: string
  note?: string
  lecture: Lecture
}

/** 꼭지 위에 적는 요약. aim: 이 대목이 하려는 말, steps: 글이 흘러가는 순서 */
export interface Flow { aim?: string; steps?: string[] }

export interface Lecture {
  id: string
  slug: string
  part: number
  title: string
  video_title: string
  status: Status
  video?: { url?: string }
  /** 책으로 만들 때의 표지 그림. "소장번호/파일이름" */
  book?: { cover?: string }
  intro: { question: string; goals: string[]; say: string[]; flow?: Flow }
  /** plates: 그 꼭지 곁에 싣는 도판. "소장번호/파일이름" */
  story: { title: string; ask?: string; body: string; plates?: string[]; flow?: Flow }[]
  background: { topic: string; body: string; flow?: Flow }[]
  items: string[]
  /** 이 강의의 소장품 목록에서 보여 줄 사진 파일 이름 */
  item_covers?: Record<string, string>
  analysis: { ask: string; answer: string }[]
  think: string[]
  practice: string[]
  quiz: Quiz[]
  interview?: { q: string; a: string }[]
  claims: Claim[]
  sources: string[]
  review: { owner: Review | null; expert: Review | null; checks?: string[] }
  /** 예전 판 (이 PC 와 검토용에서만). 강의 화면의 v1 / 나란히 보기 */
  versions?: LectureVersion[]
}

export interface ItemImage { file: string; plate?: number; title: string; korean: string; alt: string }
export interface Box { x: number; y: number; w: number; h: number }
export interface Clue {
  image: string
  title_image: string
  context: string
  question: string
  cover: Box
  title: string
  point: string
  point_box: Box
  point_note: string
  answer: string
  steps: Claim[]
}
export interface Item {
  id: string
  status: Status
  title: { original: string; korean: string }
  facts: { field: string; value: string; level: Level; source?: string }[]
  questions: {
    who_when_why: string
    how_passed_down: string
    testifies: { text: string; level: Level }[]
    cannot_testify: string[]
    unknown: string[]
  }
  rights: { copyright: string; privacy: string; photo_use: string; context_note: string }
  images: ItemImage[]
  clue?: Clue
  used_in: string[]
}

export interface SiteData {
  mode: 'local' | 'public'
  /** 검수 전 초안을 검토용으로 인터넷에 올린 것 */
  preview?: boolean
  curriculum: Curriculum
  lectures: Record<string, { status: Status; items: string[] }>
  items: { id: string; status: Status; title: Item['title']; cover: string | null; used_in: string[] }[]
  clueItem: string | null
}
