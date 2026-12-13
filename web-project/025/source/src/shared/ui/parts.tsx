import { SITE_BASE } from '../../lib'
import type { ReactNode } from 'react'
import type { Level, Status } from '../types'
import { LEVELS, STATUSES } from '../rules.mjs'

/** 확인 상태 도장. 색이 아니라 글자와 테두리 모양으로 구분한다 */
export function Stamp({ level }: { level: Level }) {
  const v = LEVELS[level] ?? LEVELS.unknown
  return <span className={`stamp stamp-${level}`} title={v.mean}>{v.label}</span>
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status status-${status}`}>{STATUSES[status].label}</span>
}

/** 아직 채우지 못한 자리. 지어내지 않고 무엇이 필요한지 보여 준다 */
export function Blank({ children }: { children: ReactNode }) {
  return <div className="blank">{children}</div>
}

/** AI 삽화. 소장품 사진과 헷갈리지 않게 늘 표시를 단다 */
export function Art({ n, alt, className = '' }: { n: string; alt: string; className?: string }) {
  return (
    <figure className={`art ${className}`}>
      <img src={`${SITE_BASE}/art/${n}.webp`} alt={alt} width={1536} height={1024} loading="lazy" />
      <figcaption>삽화 (AI 제작)</figcaption>
    </figure>
  )
}

export const itemImage = (id: string, file: string) => `${SITE_BASE}/data/items/${id}/${file}`
