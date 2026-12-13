// 첫 화면의 움직임. 계속 변하는 값은 React 상태가 아니라 CSS 변수와 requestAnimationFrame 으로 다룬다.
// "움직임 줄이기"를 켠 사람에게는 아무것도 움직이지 않고, 모든 내용이 처음부터 보인다.
import { useEffect, type RefObject } from 'react'

export const calm = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** 화면에 들어온 .reveal 에 is-in 을 붙인다. key 가 바뀌면 새로 생긴 것도 살핀다 */
export function useReveal(ref: RefObject<HTMLElement | null>, key: unknown) {
  useEffect(() => {
    const root = ref.current
    if (!root || calm() || !('IntersectionObserver' in window)) return
    document.documentElement.classList.add('motion')
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 })
    root.querySelectorAll('.reveal:not(.is-in)').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [ref, key])
}

/** 구역이 화면을 지나가는 정도(0~1)를 알려 준다. 0 은 아래에서 막 들어올 때, 1 은 위로 다 빠져나갔을 때 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, apply: (p: number, el: HTMLElement) => void, on = true) {
  useEffect(() => {
    const el = ref.current
    if (!el || !on || calm()) return
    let frame = 0
    const run = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      apply(clamp((innerHeight - r.top) / (r.height + innerHeight)), el)
    }
    const ask = () => { if (!frame) frame = requestAnimationFrame(run) }
    run()
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', ask)
    return () => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(frame) }
  }, [ref, on]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** 마우스와 스크롤에 따라 --px --py --sy 를 바꾼다 (책상 위 자료가 깊이에 따라 조금씩 다르게 움직인다) */
export function useParallax(ref: RefObject<HTMLElement | null>, key: unknown) {
  useEffect(() => {
    const el = ref.current
    if (!el || calm()) return
    let frame = 0
    const now = { x: 0, y: 0 }
    const goal = { x: 0, y: 0 }
    const run = () => {
      now.x += (goal.x - now.x) * 0.08
      now.y += (goal.y - now.y) * 0.08
      el.style.setProperty('--px', now.x.toFixed(3))
      el.style.setProperty('--py', now.y.toFixed(3))
      el.style.setProperty('--sy', Math.min(1, scrollY / innerHeight).toFixed(3))
      frame = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > 0.002 ? requestAnimationFrame(run) : 0
    }
    const ask = () => { if (!frame) frame = requestAnimationFrame(run) }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      goal.x = (e.clientX / innerWidth - 0.5) * 2
      goal.y = (e.clientY / innerHeight - 0.5) * 2
      ask()
    }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('scroll', ask, { passive: true })
    return () => { removeEventListener('pointermove', move); removeEventListener('scroll', ask); cancelAnimationFrame(frame) }
  }, [ref, key])
}

/** 화면에 들어오면 [data-count] 의 숫자를 0 에서 끝값까지 센다. 글자는 처음부터 끝값으로 적혀 있다 */
export function useCountUp(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current
    if (!root || calm() || !('IntersectionObserver' in window)) return
    const els = [...root.querySelectorAll<HTMLElement>('[data-count]')]
    let frame = 0
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      io.disconnect()
      root.classList.add('is-counting')
      const start = performance.now()
      const tick = (t: number) => {
        const k = clamp((t - start) / 1600)
        const eased = 1 - (1 - k) ** 3
        for (const el of els) el.textContent = Math.round(Number(el.dataset.count) * eased).toLocaleString('ko-KR')
        if (k < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.3 })
    io.observe(root)
    return () => { io.disconnect(); cancelAnimationFrame(frame) }
  }, [ref])
}
