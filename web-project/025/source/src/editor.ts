export const editorUrl = 'http://127.0.0.1:5625'
export async function editorAvailable() {
  if (!['http://127.0.0.1:5600', 'http://localhost:5600'].includes(location.origin)) return false
  try {
    return (await fetch(editorUrl + '/__api/025', { signal: AbortSignal.timeout(1800) })).status === 204
  } catch { return false }
}
