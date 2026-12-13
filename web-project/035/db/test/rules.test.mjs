// 보안 규칙 시험 — 에뮬레이터에서만 돈다 (진짜 프로젝트 건드리지 않음)
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, collection, getDocs, query, where } from 'firebase/firestore';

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
});
const anon = env.unauthenticatedContext().firestore();
const stranger = env.authenticatedContext('u1', { email: 'someone@example.com', email_verified: true }).firestore();
const boss = env.authenticatedContext('u2', { email: 'boss@example.com', email_verified: true }).firestore();
const bossUnverified = env.authenticatedContext('u3', { email: 'boss@example.com', email_verified: false }).firestore();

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
];
let bad = 0;
for (const [name, fn] of checks) {
  try { await fn(); console.log('통과', name); } catch (e) { bad++; console.log('실패', name, e.message); }
}
await env.cleanup();
console.log(bad ? `실패 ${bad}건` : `모두 통과 (${checks.length}건)`);
process.exit(bad ? 1 : 0);
