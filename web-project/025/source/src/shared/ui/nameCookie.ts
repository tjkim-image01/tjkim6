// 대화창에 적은 이름을 쿠키에 둔다. 한 번 적으면 다음에 열어도 그대로 들어 있다 (5년).
// 쿠키는 주소의 포트를 가리지 않아 이 PC 의 두 사이트(5431, 5451)가 같은 이름을 쓰고,
// 깃 페이지에서는 tjkim-image01.github.io 아래 두 사이트(강의, 검토)가 같은 이름을 쓴다.
const KEY = 'tj025_name'
const YEARS_5 = 60 * 60 * 24 * 365 * 5

export function readName(): string {
  const m = document.cookie.match(/(?:^|;\s*)tj025_name=([^;]*)/)
  try { return m ? decodeURIComponent(m[1]) : '' } catch { return '' }
}

export function saveName(value: string) {
  const v = value.replace(/\s+/g, ' ').trim().slice(0, 30)
  document.cookie = `${KEY}=${encodeURIComponent(v)}; max-age=${v ? YEARS_5 : 0}; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
}
