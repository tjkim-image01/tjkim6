// 보안 규칙 시험 — 에뮬레이터에서만 돈다 (진짜 프로젝트 건드리지 않음)
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, writeBatch, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-tjkim-035',
  firestore: { rules: fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
});
await env.withSecurityRulesDisabled(async ctx => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'items/PUB1'), { title: 'a', published: true });
  await setDoc(doc(db, 'items/HID1'), { title: 'b', published: false });
  await setDoc(doc(db, 'items_private/PUB1'), { seller: 'x' });
  await setDoc(doc(db, 'admins/boss@example.com'), {});
  await setDoc(doc(db, 'image_index/pub1'), { files: [] });
  await setDoc(doc(db, 'web_feedback/OLD1'), { text: '예전 글', site: 'tjkim6', page_path: '/web-project/021/index.html', status: 'done', reply: '고쳤습니다' });
});
const anon = env.unauthenticatedContext().firestore();
const stranger = env.authenticatedContext('u1', { email: 'someone@example.com', email_verified: true }).firestore();
const boss = env.authenticatedContext('u2', { email: 'boss@example.com', email_verified: true }).firestore();
const bossUnverified = env.authenticatedContext('u3', { email: 'boss@example.com', email_verified: false }).firestore();

// 화면에서 적는 요구사항 (web_feedback)
const note = (over = {}) => ({
  text: '이 사진을 더 크게', author: '', site: 'tjkim6', origin: 'https://example.github.io/tjkim6', plan: '021',
  page_path: '/web-project/021/index.html', page_url: 'https://example.github.io/tjkim6/web-project/021/index.html', page_title: '매장', via: '', host_path: '',
  view: { scroll_y: 1200, scroll_pct: 21, viewport_w: 1440, viewport_h: 900, doc_h: 13000, device: 'pc' },
  where: { heading: '유리 진열장', heading_id: '', trail: ['매장', '유리 진열장'], section_id: 'zone-glass', visible_text: '엽서' },
  target: { selector: '#zone-glass > img', tag: 'img', text: '엽서', src: '/a.jpg', rect: { x: 1, y: 2, w: 3, h: 4 } },
  selection: '', ua: 'test', status: 'open', created_at: serverTimestamp(), updated_at: serverTimestamp(),
  reply: '', replied_at: null, replied_by: '', changed_files: [], ...over,
});
const fb = (ctx, id) => doc(ctx, 'web_feedback/' + id);

const shared = (ctx, id) => doc(ctx, 'web_feedback_public/' + id);
function publish(id, src = note(), over = {}) {
  const b = writeBatch(anon);
  b.set(fb(anon, id), src);
  b.set(shared(anon, id), {text:src.text, author:src.author, page_path:src.page_path, status:'open',
    reply:'', created_at:serverTimestamp(), scroll_y:src.view.scroll_y, scroll_pct:src.view.scroll_pct, ...over});
  return b.commit();
}
const checks = [
  ['손님: 공개 물건 읽기', () => assertSucceeds(getDoc(doc(anon, 'items/PUB1')))],
  ['손님: 비공개 물건 못 읽음', () => assertFails(getDoc(doc(anon, 'items/HID1')))],
  ['손님: 공개만 골라 목록 읽기', () => assertSucceeds(getDocs(query(collection(anon, 'items'), where('published', '==', true))))],
  ['손님: 조건 없이 전체 목록 못 읽음', () => assertFails(getDocs(collection(anon, 'items')))],
  ['손님: 내부 정보 못 읽음', () => assertFails(getDoc(doc(anon, 'items_private/PUB1')))],
  ['손님: 물건 못 고침', () => assertFails(setDoc(doc(anon, 'items/PUB1'), { title: 'z', published: true }))],
  ['로그인했지만 관리자 아님: 내부 정보 못 읽음', () => assertFails(getDoc(doc(stranger, 'items_private/PUB1')))],
  ['로그인했지만 관리자 아님: 못 고침', () => assertFails(setDoc(doc(stranger, 'items/PUB1'), { title: 'z' }))],
  ['관리자: 내부 정보 읽기', () => assertSucceeds(getDoc(doc(boss, 'items_private/PUB1')))],
  ['관리자: 비공개 물건 읽기', () => assertSucceeds(getDoc(doc(boss, 'items/HID1')))],
  ['관리자도 화면에서는 못 고침 (엑셀이 원장)', () => assertFails(setDoc(doc(boss, 'items/PUB1'), { title: 'z', published: true }))],
  ['관리자도 내부 정보 못 고침', () => assertFails(setDoc(doc(boss, 'items_private/PUB1'), { seller: 'y' }))],
  ['관리자: 사진 목록 읽기', () => assertSucceeds(getDoc(doc(boss, 'image_index/pub1')))],
  ['손님: 사진 목록 못 읽음', () => assertFails(getDoc(doc(anon, 'image_index/pub1')))],
  ['관리자: 관리자 목록은 못 바꿈', () => assertFails(setDoc(doc(boss, 'admins/new@example.com'), {}))],
  ['이메일 확인 안 된 관리자 계정: 거부', () => assertFails(getDoc(doc(bossUnverified, 'items_private/PUB1')))],
  ['손님: 요구사항 새 글 쓰기', () => assertSucceeds(publish('N1'))],
  ['손님: 짚은 곳 없이 쓰기', () => assertSucceeds(publish('N2', note({ target: null })))],
  ['손님: 원본은 번호를 알아도 읽지 못함', () => assertFails(getDoc(fb(anon, 'N1')))],
  ['손님: 기존 원본도 읽지 못함', () => assertFails(getDoc(fb(anon, 'OLD1')))],
  ['다른 기기: 공개 글 한 건 읽기', () => assertSucceeds(getDoc(shared(env.unauthenticatedContext().firestore(), 'N1')))],
  ['손님: 전체 공개 글 읽기', () => assertSucceeds(getDocs(collection(anon, 'web_feedback_public')))],
  ['손님: 이 화면 공개 글 읽기', () => assertSucceeds(getDocs(query(collection(anon, 'web_feedback_public'), where('page_path', '==', '/web-project/021/index.html'))))],
  ['공개 글에 기기 정보 복사 거부', () => assertFails(publish('P1', note(), {ua:'secret'}))],
  ['공개 글에 가짜 답변 거부', () => assertFails(publish('P2', note(), {reply:'done'}))],
  ['원본과 글이 다르면 거부', () => assertFails(publish('P3', note(), {text:'other'}))],
  ['원본만 저장 거부', () => assertFails(setDoc(fb(anon,'P4'), note()))],
  ['공개 글만 저장 거부', () => assertFails(setDoc(shared(anon,'P5'), {text:'other'}))],
  ['손님: 공개 글 수정 거부', () => assertFails(updateDoc(shared(anon, 'N1'), {text:'edit'}))],
  ['손님: 공개 글 삭제 거부', () => assertFails(deleteDoc(shared(anon, 'N1')))],
  ['손님: 요구사항 목록은 못 읽음', () => assertFails(getDocs(collection(anon, 'web_feedback')))],
  ['손님: 화면별 목록도 못 읽음', () => assertFails(getDocs(query(collection(anon, 'web_feedback'), where('page_path', '==', '/web-project/021/index.html'))))],
  ['손님: 남의 글 못 고침', () => assertFails(updateDoc(fb(anon, 'OLD1'), { text: '바꿈' }))],
  ['손님: 이미 있는 글 덮어쓰기 못 함', () => assertFails(setDoc(fb(anon, 'OLD1'), note()))],
  ['손님: 글 못 지움', () => assertFails(deleteDoc(fb(anon, 'OLD1')))],
  ['손님: 빈 글 거부', () => assertFails(publish('B1', note({ text: '' })))],
  ['손님: 너무 긴 글 거부', () => assertFails(publish('B2', note({ text: 'x'.repeat(4001) })))],
  ['손님: 반영함으로 쓰기 거부', () => assertFails(publish('B3', note({ status: 'done' })))],
  ['손님: 답을 미리 달아 쓰기 거부', () => assertFails(publish('B4', note({ reply: '가짜 답' })))],
  ['손님: 정하지 않은 칸 거부', () => assertFails(publish('B5', note({ extra: 1 })))],
  ['손님: 적은 때를 마음대로 넣기 거부', () => assertFails(publish('B6', note({ created_at: new Date(2020, 0, 1) })))],
  ['손님: 다른 사이트 이름 거부', () => assertFails(publish('B7', note({ site: 'other' })))],
  ['손님: 짚은 곳에 큰 글 넣기 거부', () => assertFails(publish('B8', note({ target: { selector: 'x'.repeat(500), tag: 'p', text: '', src: '', rect: { x: 0, y: 0, w: 0, h: 0 } } })))],
  ['손님: 보던 곳에 정하지 않은 칸 거부', () => assertFails(publish('B9', note({ where: { heading: 'a', big: 'x'.repeat(9000) } })))],
  ['손님: 제목 줄기가 너무 길면 거부', () => assertFails(publish('B10', note({ where: { heading: 'a', trail: ['x'.repeat(700)] } })))],
  ['관리자도 화면에서는 요구사항 목록을 못 읽음 (로컬 도구만)', () => assertFails(getDocs(collection(boss, 'web_feedback')))],
];
let bad = 0;
for (const [name, fn] of checks) {
  try { await fn(); console.log('통과', name); } catch (e) { bad++; console.log('실패', name, e.message); }
}
await env.cleanup();
console.log(bad ? `실패 ${bad}건` : `모두 통과 (${checks.length}건)`);
process.exit(bad ? 1 : 0);
