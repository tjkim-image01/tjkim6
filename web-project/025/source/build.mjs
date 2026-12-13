import { build } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const out = path.resolve('..')
const site = JSON.parse(fs.readFileSync('../data/site.json', 'utf8'))
const ids = Object.keys(site.lectures)
const videos = ids.filter(id => fs.existsSync('../video/' + id + '.mp4'))
fs.writeFileSync('src/videos.json', JSON.stringify(videos) + '\n')
execFileSync('node_modules/.bin/tsc', ['--noEmit'], {stdio: 'inherit'})
await build({
  base: './', plugins: [react()], publicDir: false, logLevel: 'warn',
  build: { outDir: 'dist', emptyOutDir: true, reportCompressedSize: false }
})
fs.cpSync('dist/assets', '../assets', {recursive: true})
// 5600 정적 서버에서도 개별 강의 주소와 새로고침을 지원한다.
const html = fs.readFileSync('dist/index.html', 'utf8')
const routes = ['', 'humanities', 'about', 'archive', 'curriculum', 'book/all',
  ...ids.flatMap(id => ['lecture/' + id, 'workbook/' + id, 'book/' + id]),
  ...site.items.map(it => 'item/' + it.id)]
for (const route of routes) {
  const dir = path.join(out, route)
  fs.mkdirSync(dir, {recursive: true})
  const relativeRoot = route ? '../'.repeat(route.split('/').length) : './'
  const page = html.replaceAll('./assets/', relativeRoot + 'assets/')
  fs.writeFileSync(path.join(dir, 'index.html'), page)
}
console.log('025 · ' + routes.length + '개 주소, 영상 ' + videos.join(', '))
