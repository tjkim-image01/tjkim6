import http from 'node:http'
import { studioApi } from './api.mjs'
import { requestsApi, DEFAULT_FILE, PLANWEB } from './requests.mjs'
import { siteOrigins, port } from './local.mjs'

// 원본 앱의 편집·의견 저장 모듈만 실행한다. 정적 파일은 5600에서 제공한다.
const handlers = []
const server = { middlewares: { use(handler) { handlers.push(handler) } } }
studioApi({inlineOnly: true}).configureServer(server)
requestsApi({file: DEFAULT_FILE, google: {dir: PLANWEB}}).configureServer(server)
http.createServer((req, res) => {
  if (req.headers.host !== '127.0.0.1:' + port || !siteOrigins.includes(req.headers.origin)) {
    res.writeHead(403).end()
    return
  }
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin)
  res.setHeader('Vary','Origin')
  res.setHeader('Cache-Control','no-store')
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Studio')
    return res.writeHead(204).end()
  }
  if (req.method === 'GET' && req.url === '/__api/025') return res.writeHead(204).end()
  if (req.url.startsWith('/__api/requests/google')) return res.writeHead(404).end()
  let pos = 0
  const next = () => pos < handlers.length ? handlers[pos++](req,res,next) : res.writeHead(404).end()
  next()
}).listen(port,'127.0.0.1',()=>console.log('025 편집 서버 준비 완료 · http://127.0.0.1:5600/web-project/025/'))
