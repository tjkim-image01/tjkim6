#!/usr/bin/env node
// 번역 모으기.
//   node tools/i18n.mjs todo <언어>   아직 옮기지 않았거나, 원문이 바뀐 이야기를 알려 준다
//   node tools/i18n.mjs merge         data/i18n/src/<언어>/<key>.json 을 data/i18n/<언어>.json 으로 모은다
//
// 번역 한 편: data/i18n/src/<언어>/<key>.json
//   { "title", "label", "where", "script": ["문단", …], "after", "photos": ["사진 설명", …], "src": "원문 표시(자동)" }
// 구역 이름: data/i18n/src/<언어>/_zones.json  { "한국어 구역 이름": "옮긴 이름" }
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const data = JSON.parse(fs.readFileSync(path.join(SITE, 'data/items.json'), 'utf8'))
const LANGS = data.langs.filter((l) => l !== 'ko')
const mark = (it) => crypto.createHash('sha1').update([it.title, it.label, it.where, ...it.script, it.after].join('\n')).digest('hex').slice(0, 10)
const read = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null } }
const dir = (lang) => path.join(SITE, 'data/i18n/src', lang)

function state(lang) {
  const out = { missing: [], stale: [], bad: [], ok: [] }
  for (const it of data.items) {
    const file = path.join(dir(lang), `${it.key}.json`)
    if (!fs.existsSync(file)) { out.missing.push(it.key); continue }
    const t = read(file)
    if (!t || !t.title || !Array.isArray(t.script)) { out.bad.push(`${it.key}: 읽을 수 없거나 title, script 가 없습니다`); continue }
    if (t.script.length !== it.script.length) { out.bad.push(`${it.key}: 문단 수 ${t.script.length} / 원문 ${it.script.length}`); continue }
    if (t.script.some((p) => !String(p).trim())) { out.bad.push(`${it.key}: 빈 문단`); continue }
    if (t.src && t.src !== mark(it)) { out.stale.push(it.key); continue }
    out.ok.push(it.key)
  }
  return out
}

const [cmd, arg] = process.argv.slice(2)
if (cmd === 'todo') {
  if (!LANGS.includes(arg)) { console.error(`언어: ${LANGS.join(', ')}`); process.exit(1) }
  const s = state(arg)
  console.log(`${arg}: 옮긴 것 ${s.ok.length} / ${data.items.length}`)
  if (s.missing.length) console.log('없는 것: ' + s.missing.join(', '))
  if (s.stale.length) console.log('원문이 바뀐 것: ' + s.stale.join(', '))
  if (s.bad.length) console.log('고칠 것:\n- ' + s.bad.join('\n- '))
  if (!fs.existsSync(path.join(dir(arg), '_zones.json'))) console.log('구역 이름(_zones.json)이 없습니다')
  else {
    const z = read(path.join(dir(arg), '_zones.json')) ?? {}
    const lack = data.zones.filter((k) => !z[k])
    if (lack.length) console.log('옮기지 않은 구역: ' + lack.join(' / '))
  }
} else if (cmd === 'merge') {
  let bad = 0
  for (const lang of LANGS) {
    if (!fs.existsSync(dir(lang))) continue
    const s = state(lang)
    const zones = read(path.join(dir(lang), '_zones.json')) ?? {}
    const items = {}
    for (const it of data.items) {
      if (!s.ok.includes(it.key) && !s.stale.includes(it.key)) continue
      const file = path.join(dir(lang), `${it.key}.json`)
      const t = read(file)
      if (!t.src) { t.src = mark(it); fs.writeFileSync(file, JSON.stringify(t, null, 2) + '\n') }
      items[it.key] = { title: t.title, label: t.label ?? '', zone: zones[it.zone] ?? '', where: t.where ?? '', script: t.script, after: t.after ?? '', photos: t.photos ?? [], ...(t.src !== mark(it) ? { stale: true } : {}) }
    }
    fs.writeFileSync(path.join(SITE, 'data/i18n', `${lang}.json`), JSON.stringify({ lang, zones, items }) + '\n')
    bad += s.bad.length
    console.log(`${lang}: ${Object.keys(items).length}편${s.stale.length ? `, 원문이 바뀐 것 ${s.stale.length}` : ''}${s.missing.length ? `, 없는 것 ${s.missing.length}` : ''}${s.bad.length ? `\n- ${s.bad.join('\n- ')}` : ''}`)
  }
  if (bad) process.exit(1)
} else {
  console.error('쓰는 법: node tools/i18n.mjs todo <언어> | merge'); process.exit(1)
}
