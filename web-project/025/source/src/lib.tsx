// 주소(진짜 주소)와 자료 읽기
import { useEffect, useState, useSyncExternalStore, type AnchorHTMLAttributes, type ReactNode } from 'react'
import type { CurriculumLecture, Item, Lecture, Part, SiteData } from './shared/types'

export const SITE_BASE = new URL('..', import.meta.url).pathname.replace(/\/$/, '')
const listeners = new Set<() => void>()
const subscribe = (f: () => void) => {
  listeners.add(f)
  window.addEventListener('popstate', f)
  return () => { listeners.delete(f); window.removeEventListener('popstate', f) }
}
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname.slice(SITE_BASE.length).replace(/\/(?:index\.html)?$/, '') || '/')

export function Link({ to, children, ...rest }: { to: string; children: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a {...rest} href={SITE_BASE + to} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      history.pushState(null, '', SITE_BASE + to)
      listeners.forEach((f) => f())
      const hash = to.split('#')[1]
      if (!hash) window.scrollTo(0, 0)
    }}>{children}</a>
  )
}

const cache = new Map<string, Promise<unknown>>()
function load<T>(file: string): Promise<T> {
  if (!cache.has(file)) {
    cache.set(file, fetch(`${SITE_BASE}/data/${file}`).then((r) => {
      if (!r.ok || !r.headers.get('content-type')?.includes('json')) throw new Error(file)
      return r.json()
    }).catch((e) => { cache.delete(file); throw e }))
  }
  return cache.get(file) as Promise<T>
}

/** 훅 밖에서 자료 파일을 읽을 때 (책 전체 조판) */
export const loadData = load

export function invalidateLectureData(id: string, items: string[]) {
  cache.delete(`lectures/${id}.json`)
  cache.delete('site.json')
  for (const item of items) cache.delete(`items/${item}.json`)
}

type Loaded<T> = { data?: T; error?: boolean }
function useLoad<T>(key: string | null, get: () => Promise<T>): Loaded<T> {
  const [state, set] = useState<Loaded<T> & { key?: string | null }>({})
  useEffect(() => {
    if (key === null) return
    let live = true
    get().then((data) => live && set({ key, data }), () => live && set({ key, error: true }))
    return () => { live = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state : {}
}

export const useSite = () => useLoad<SiteData>('site.json', () => load('site.json'))
export const useLecture = (id: string | null) => useLoad<Lecture>(id, () => load(`lectures/${id}.json`))
export const useItems = (ids: string[]) =>
  useLoad<Item[]>(ids.join(','), () => Promise.all(ids.map((id) => load<Item>(`items/${id}.json`))))

export function findLecture(site: SiteData, id: string): { lecture: CurriculumLecture; part?: Part } | null {
  for (const part of site.curriculum.parts) {
    const lecture = part.lectures.find((l) => l.id === id)
    if (lecture) return { lecture, part }
  }
  const lecture = site.curriculum.appendix.find((l) => l.id === id)
  return lecture ? { lecture } : null
}
export const allLectures = (site: SiteData) => [...site.curriculum.parts.flatMap((p) => p.lectures), ...site.curriculum.appendix]

export function useTitle(title?: string) {
  useEffect(() => { document.title = title ? `${title} - 수집인문학 아카데미` : '수집인문학 아카데미' }, [title])
}
