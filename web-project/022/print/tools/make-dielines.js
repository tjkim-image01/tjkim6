// 기획안 022 인쇄용 칼선 도면 (실제 크기 SVG, 단위 mm) 만들기
const fs = require('fs');
const path = require('path');
const ART = require('/Users/jatu/app/tjkim6/web-project/022/stampart.js');
const OUT = '/Users/jatu/app/tjkim6/web-project/022/print/';
fs.mkdirSync(OUT, { recursive: true });

const C = { cut: '#111111', fold: '#0A6FC2', glue: '#6B6B6B', bleed: '#14A04A', bleedFill: '#D9F5E2', dim: '#B4235A', art: '#8C6A45', walnut: '#3B2A1E' };
const MONO = "'IBM Plex Mono', Menlo, monospace";
const SANS = "'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif";
const f = n => +(+n).toFixed(2);

const DEFS = `<defs>
<pattern id="hatch" width="2.2" height="2.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.2" height="2.2" fill="#fff"/><line x1="0" y1="0" x2="0" y2="2.2" stroke="${C.glue}" stroke-width=".38"/></pattern>
<marker id="ar" viewBox="0 0 6 6" refX="5.6" refY="3" markerWidth="2.6" markerHeight="2.6" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0.6 6 3 0 5.4z" fill="${C.dim}"/></marker>
</defs>`;

function txt(x, y, s, o = {}) {
  return `<text x="${f(x)}" y="${f(y)}" font-family="${o.mono ? MONO : SANS}" font-size="${o.size || 2.8}" fill="${o.fill || '#222'}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.weight ? ` font-weight="${o.weight}"` : ''}${o.rot ? ` transform="rotate(${o.rot} ${f(x)} ${f(y)})"` : ''}>${s}</text>`;
}
// 도련: 칼선 경로를 굵게 칠한 뒤 안쪽을 흰색으로 덮어 바깥 3 mm 띠만 남긴다
function bleed(d) {
  return `<g class="bleed"><path d="${d}" fill="none" stroke="${C.bleed}" stroke-width="6.3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${C.bleedFill}" stroke-width="5.85" stroke-linejoin="round"/><path d="${d}" fill="#fff"/></g>`;
}
const cut = (d, extra = '') => `<path d="${d}" fill="none" stroke="${C.cut}" stroke-width=".35" stroke-linejoin="round"${extra}/>`;
// 빗금 위 글자: 흰 바탕을 깔아 읽히게
function tagTxt(x, y, str, o = {}) {
  const size = o.size || 2.4, w = [...str.replace(/<[^>]+>/g, '')].reduce((a, ch) => a + (/[\u3131-\uD79D]/.test(ch) ? size * 0.95 : size * 0.6), 0) + 1.6, h = size + 1.4;
  const x0 = o.anchor === 'middle' ? x - w / 2 : x - .8;
  return `<g${o.rot ? ` transform="rotate(${o.rot} ${f(x)} ${f(y)})"` : ''}><rect x="${f(x0)}" y="${f(y - size - .2)}" width="${f(w)}" height="${f(h)}" fill="#fff" rx=".5"/>${txt(x, y, str, { ...o, rot: 0 })}</g>`;
}
const fold = (x1, y1, x2, y2) => `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="${C.fold}" stroke-width=".35" stroke-dasharray="3 1.6"/>`;
const glue = d => `<path d="${d}" fill="url(#hatch)" stroke="${C.glue}" stroke-width=".2"/>`;
const guide = (x, y, w, h, label, o = {}) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="none" stroke="${C.art}" stroke-width=".25" stroke-dasharray=".8 .8"/>` + (label ? txt(o.lx != null ? o.lx : x + 1.5, o.ly != null ? o.ly : y + h / 2 + 1, label, { size: o.size || 2.3, fill: C.art, anchor: o.anchor }) : '');

function dimH(x1, x2, y, label, o = {}) {
  const ext = o.ext; // 보조선 시작 y
  let s = '';
  if (ext != null) s += `<path d="M${f(x1)} ${f(ext)}V${f(y + (y > ext ? 1.5 : -1.5))}M${f(x2)} ${f(ext)}V${f(y + (y > ext ? 1.5 : -1.5))}" stroke="${C.dim}" stroke-width=".18"/>`;
  s += `<path d="M${f(x1)} ${f(y)}H${f(x2)}" stroke="${C.dim}" stroke-width=".25" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
  s += txt((x1 + x2) / 2, y - 1.2, label, { mono: true, size: o.size || 2.6, fill: C.dim, anchor: 'middle', weight: 600 });
  return s;
}
function dimV(y1, y2, x, label, o = {}) {
  const ext = o.ext;
  let s = '';
  if (ext != null) s += `<path d="M${f(ext)} ${f(y1)}H${f(x + (x > ext ? 1.5 : -1.5))}M${f(ext)} ${f(y2)}H${f(x + (x > ext ? 1.5 : -1.5))}" stroke="${C.dim}" stroke-width=".18"/>`;
  s += `<path d="M${f(x)} ${f(y1)}V${f(y2)}" stroke="${C.dim}" stroke-width=".25" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
  s += txt(x - 1.2, (y1 + y2) / 2, label, { mono: true, size: o.size || 2.6, fill: C.dim, anchor: 'middle', weight: 600, rot: -90 });
  return s;
}

// 범례 + 제목 칸 (가로 w, 높이 34)
function legend(x, y, w, info) {
  const H = 36;
  let s = `<g class="legend"><rect x="${x}" y="${y}" width="${w}" height="${H}" fill="#fff" stroke="#999" stroke-width=".25"/>`;
  s += txt(x + 4, y + 6.5, info.title, { size: 3.6, weight: 700, fill: '#111' });
  s += txt(x + 4, y + 11.5, info.sub, { size: 2.5, fill: '#444', mono: true });
  s += txt(x + 4, y + 16, '단위 mm · 1:1 실제 크기 · <tspan fill="#B4235A" font-weight="700">인쇄소 확인 전 예시 치수</tspan>', { size: 2.5, fill: '#444' });
  const items = [
    ['cut', '재단선 (칼선) — 실선'], ['fold', '접는 선 — 점선'], ['glue', '풀칠 자리 — 빗금'],
    ['bleed', '도련 3 mm — 초록 띠'], ['dim', '치수'], ['art', '인쇄 위치 안내 (인쇄 안 함)']
  ];
  const cw = (w - 8) / 3;
  items.forEach((it, i) => {
    const cx = x + 4 + (i % 3) * cw, cy = y + 22 + Math.floor(i / 3) * 6.5;
    const k = it[0];
    if (k === 'cut') s += `<path d="M${cx} ${cy}h9" stroke="${C.cut}" stroke-width=".35"/>`;
    if (k === 'fold') s += `<path d="M${cx} ${cy}h9" stroke="${C.fold}" stroke-width=".35" stroke-dasharray="3 1.6"/>`;
    if (k === 'glue') s += `<rect x="${cx}" y="${cy - 2}" width="9" height="4" fill="url(#hatch)" stroke="${C.glue}" stroke-width=".2"/>`;
    if (k === 'bleed') s += `<rect x="${cx}" y="${cy - 2}" width="9" height="4" fill="${C.bleedFill}" stroke="${C.bleed}" stroke-width=".3"/>`;
    if (k === 'dim') s += `<path d="M${cx} ${cy}h9" stroke="${C.dim}" stroke-width=".25" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
    if (k === 'art') s += `<rect x="${cx}" y="${cy - 2}" width="9" height="4" fill="none" stroke="${C.art}" stroke-width=".25" stroke-dasharray=".8 .8"/>`;
    s += txt(cx + 11, cy + 1, it[1] + (info.none && info.none.includes(k) ? ' <tspan fill="#999">(이 도면엔 없음)</tspan>' : ''), { size: 2.3, fill: '#333' });
  });
  s += txt(x + w - 4, y + 6.5, 'TJKIM COLLECTION · 기획안 022', { size: 2.3, fill: '#777', anchor: 'end', mono: true });
  s += txt(x + w - 4, y + 11.5, info.file, { size: 2.3, fill: '#777', anchor: 'end', mono: true });
  return s + '</g>';
}

function doc(file, W, H, title, body) {
  W = Math.ceil(W); H = Math.ceil(H);
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<title>${title}</title>
<desc>TJKIM COLLECTION 기획안 022 · 인쇄소 확인 전 예시 치수 · 단위 mm · 1:1. 글자는 인쇄 전 아웃라인 처리할 것.</desc>
${DEFS}
<rect width="${W}" height="${H}" fill="#fff"/>
${body}
</svg>
`;
  fs.writeFileSync(path.join(OUT, file), svg);
  return { file, W, H, title };
}
const out = [];

/* ① 글라신 봉투 160 × 115, 날개 30, 옆 날개 18 (풀), 밑 날개 100 (= 뒷면) */
(function () {
  const P = [[0, 0], [8, -30], [152, -30], [160, 0], [178, 8], [178, 107], [160, 115], [155, 215]];
  let d = 'M' + P.map(p => p.join(' ')).join('L') + 'L92 215A12 12 0 0 0 68 215L5 215L0 115L-18 107L-18 8Z';
  const ox = 52, oy = 58;
  let b = `<g transform="translate(${ox} ${oy})">`;
  b += bleed(d) + cut(d);
  b += glue('M163 2.5L175.5 9.2L175.5 105.8L163 112.5Z') + glue('M-3 2.5L-15.5 9.2L-15.5 105.8L-3 112.5Z');
  b += fold(0, 0, 160, 0) + fold(160, 0, 160, 115) + fold(0, 115, 160, 115) + fold(0, 0, 0, 115);
  b += guide(6, 5, 148, 105, '');
  b += txt(80, 50, '앞면 160 × 115', { size: 4.2, anchor: 'middle', weight: 700, fill: '#333' });
  b += txt(80, 56, '엽서 자리 148 × 105 (A6) · 148 × 100 (우편엽서) — 사방 여유 6 / 5 mm', { size: 2.4, anchor: 'middle', fill: C.art });
  b += guide(10, 100, 62, 6, '로고 한 줄: TJKIM COLLECTION · 연희동 2층', { size: 2.1 });
  b += txt(80, -15, '날개 30 — 풀 없음, ② 봉인 스티커로 닫음', { size: 2.7, anchor: 'middle', fill: '#333' });
  b += tagTxt(169.5, 57.5, '옆 날개 18 · 풀칠', { size: 2.5, anchor: 'middle', rot: 90, fill: '#333' });
  b += tagTxt(-9.5, 57.5, '옆 날개 18 · 풀칠', { size: 2.5, anchor: 'middle', rot: -90, fill: '#333' });
  b += txt(80, 150, '밑 날개 = 뒷면 100', { size: 3.4, anchor: 'middle', weight: 700, fill: '#333' });
  b += txt(80, 156, '옆 날개를 먼저 접고, 밑 날개를 올려 붙인다', { size: 2.4, anchor: 'middle', fill: '#555' });
  b += txt(80, 199, '엄지 홈 R12', { size: 2.3, anchor: 'middle', fill: '#555' });
  // 치수
  b += dimH(0, 160, -38, '160', { ext: -30 });
  b += dimH(160, 178, -10, '18', { ext: 0, size: 2.3 });
  b += dimH(-18, 178, 228, '196 (펼친 폭)', { ext: 215 });
  b += dimV(-30, 0, -26, '30', { ext: 0 });
  b += dimV(0, 115, -26, '115', { ext: -18 });
  b += dimV(115, 215, -26, '100', { ext: 5 });
  b += dimV(-30, 215, -38, '245 (펼친 높이)', { ext: -18 });
  b += txt(181.5, 222, '도련 3', { size: 2.3, fill: C.bleed, mono: true });
  b += '</g>';
  const W = ox + 178 + 30, ly = oy + 215 + 20;
  b += legend(10, ly, W - 20, { title: '① 글라신 봉투 — 칼선 도면', sub: '완성 160 × 115 mm · 날개 30 · 반투명 글라신지 (예시)', file: 'envelope-glassine.svg', none: [] });
  out.push(doc('envelope-glassine.svg', W, ly + 36 + 8, '① 글라신 봉투 160×115 칼선 도면', b));
})();

/* ② 봉인 스티커 지름 40 */
(function () {
  const W = 150, cx = 75, cy = 52;
  const d = `M${cx - 20} ${cy}A20 20 0 1 1 ${cx + 20} ${cy}A20 20 0 1 1 ${cx - 20} ${cy}Z`;
  let b = bleed(d);
  b += `<g transform="translate(${cx - 20} ${cy - 20}) scale(.4)" color="${C.walnut}" opacity=".85">${ART.sticker({ id: 'stk', mono: MONO, serif: SANS })}</g>`;
  b += cut(d);
  b += dimH(cx - 20, cx + 20, cy - 30, 'Ø 40 (재단)', { ext: cy });
  b += dimH(cx - 23, cx + 23, cy + 31, 'Ø 46 (도련 포함)', { ext: cy + 3 });
  b += txt(cx + 27, cy - 10, '반칼 (스티커 뒷지는 남김)', { size: 2.4, fill: '#333' });
  b += txt(cx + 27, cy - 6, '재료: 크라프트 또는 미색 (예시)', { size: 2.4, fill: '#333' });
  b += txt(cx + 27, cy + 6, '"No. ____" 칸은 손글씨', { size: 2.4, fill: C.art });
  b += txt(cx + 27, cy + 10, '바깥 글자: TJKIM COLLECTION ·', { size: 2.4, fill: C.art });
  b += txt(cx + 27, cy + 14, 'YEONHUI-DONG 2F', { size: 2.4, fill: C.art });
  const ly = cy + 40;
  b += legend(8, ly, W - 16, { title: '② 봉인 스티커 Ø40 — 칼선 도면', sub: '원형 반칼 스티커 · 인쇄 1도 (호두색)', file: 'sticker-postmark-40.svg', none: ['fold', 'glue'] });
  out.push(doc('sticker-postmark-40.svg', W, ly + 44, '② 봉인 스티커 지름 40 칼선 도면', b));
})();

/* ③ 세트 띠지 45 × 230 (엽서 10장 묶음 기준) */
(function () {
  const ox = 28, oy = 34, gap = 74;
  const d = 'M0 0H230V45H0Z';
  const folds = [105, 109, 214, 218];
  let b = '';
  // 바깥 면
  b += `<g transform="translate(${ox} ${oy})">` + bleed(d);
  b += glue('M218.4 0.4H229.6V44.6H218.4Z');
  b += cut(d) + folds.map(x => fold(x, 0, x, 45)).join('');
  b += guide(8, 10, 89, 25, '');
  b += txt(52.5, 19.5, 'TJKIM COLLECTION', { size: 4.2, anchor: 'middle', weight: 700, fill: C.walnut, mono: true });
  b += txt(52.5, 25.5, '연희동 2층 · No. 9,136 중 1', { size: 2.8, anchor: 'middle', fill: C.walnut });
  b += txt(52.5, 31, '서울특별시 서대문구 증가로 12 연희우체국 2층', { size: 2.2, anchor: 'middle', fill: C.walnut });
  b += txt(161.5, 24, '뒷면 (글자 없음)', { size: 2.6, anchor: 'middle', fill: '#777' });
  b += txt(107, 24, '옆 4', { size: 2, anchor: 'middle', fill: '#555', rot: -90 });
  b += txt(216, 24, '옆 4', { size: 2, anchor: 'middle', fill: '#555', rot: -90 });
  b += tagTxt(224.8, 22.5, '겹침 12 · ② 스티커 봉인', { size: 2, anchor: 'middle', fill: '#333', rot: -90 });
  b += dimH(0, 105, -8, '105 앞면', { ext: 0 }) + dimH(109, 214, -8, '105 뒷면', { ext: 0 }) + dimH(214, 230, -16, '4 + 12', { ext: 0, size: 2.2 });
  b += dimH(0, 230, 54, '230', { ext: 45 });
  b += dimV(0, 45, -9, '45', { ext: 0 });
  b += txt(0, -20, '바깥 면', { size: 3.4, weight: 700, fill: '#111' });
  b += '</g>';
  // 안쪽 면 (뒤집은 모습) — 지도 무늬
  b += `<g transform="translate(${ox} ${oy + gap})">`;
  b += `<clipPath id="bandClip"><rect x="-3" y="-3" width="236" height="51"/></clipPath>`;
  b += bleed(d);
  b += `<g clip-path="url(#bandClip)" opacity=".55">` + ART.mapTile({ w: 236, h: 51, seed: 22, stroke: C.walnut, sw: .35 }).replace('<g ', '<g transform="translate(-3 -3)" ') + '</g>';
  b += cut(d) + folds.map(x => fold(230 - x, 0, 230 - x, 45)).join('');
  b += glue('M0.4 0.4H11.6V44.6H0.4Z').replace('fill="url(#hatch)"', 'fill="url(#hatch)" fill-opacity=".6"');
  b += txt(0, -6, '안쪽 면 (뒤집어 본 모습) — 지도 무늬 전면, 연하게', { size: 3.2, weight: 700, fill: '#111' });
  b += `<rect x="128" y="36.5" width="98" height="6" fill="#fff" opacity=".9"/>` + txt(226, 40.8, '시안용 무늬 — 정식 인쇄는 1950년 이전 원본 지도 선택 후 · 품번 ______', { size: 1.9, anchor: 'end', fill: C.art });
  b += '</g>';
  const W = ox + 230 + 22, ly = oy + gap + 45 + 14;
  b += txt(ox, ly - 4, '접는 자리 = 엽서 10장 (두께 약 0.35 mm × 10 ≈ 4 mm, 예시) 묶음 기준. 장수가 바뀌면 옆 폭 4 mm 를 고친다.', { size: 2.4, fill: '#555' });
  b += legend(10, ly, W - 20, { title: '③ 세트 띠지 45 × 230 — 칼선 도면', sub: '크라프트지 · 엽서 148 × 105 의 짧은 쪽(105)을 감싼다 (예시)', file: 'bellyband-45x230.svg', none: [] });
  out.push(doc('bellyband-45x230.svg', W, ly + 44, '③ 세트 띠지 45×230 칼선 도면', b));
})();

/* ④ 엽서 서랍 상자 — 판지 두께 t = 1.5 (예시) */
const T = 1.5, IN = { L: 152, W: 108, H: 25 };
const TRAY = { L: IN.L + 2 * T, W: IN.W + 2 * T, H: IN.H + T };           // 155 × 111 × 26.5
const SL = { L: TRAY.L, Wi: TRAY.W + 1, Hi: TRAY.H + 1 };                 // 슬리브 안쪽 112 × 27.5, 길이 155
function calcBox(x, y) {
  const lines = [
    '두께 계산 (판지 t = 1.5 mm, 예시)',
    `서랍 안쪽 ${IN.L} × ${IN.W} × ${IN.H}`,
    `서랍 바깥 = 안쪽 + 2t (높이는 + t) = ${TRAY.L} × ${TRAY.W} × ${TRAY.H}`,
    `슬리브 안쪽 = 서랍 바깥 + 여유 1 = ${SL.Wi} × ${SL.Hi}, 길이 ${SL.L}`,
    `슬리브 바깥 = ${SL.Wi + 2 * T} × ${SL.Hi + 2 * T} × ${SL.L}`,
    '접는 선 사이 = 안쪽 + t (판지 두께만큼 늘림)'
  ];
  let s = `<rect x="${x}" y="${y}" width="96" height="${lines.length * 4.4 + 3}" fill="#FAF7F0" stroke="#bbb" stroke-width=".25"/>`;
  lines.forEach((l, i) => { s += txt(x + 3, y + 5.5 + i * 4.4, l, { size: i ? 2.3 : 2.6, weight: i ? 400 : 700, fill: '#333' }); });
  return s;
}
(function sleeve() {
  const pw = SL.Wi + T, ph = SL.Hi + T, L = SL.L, gl = 15;        // 113.5, 29, 155
  const xs = [0, pw, pw + ph, 2 * pw + ph, 2 * pw + 2 * ph];      // 0 113.5 142.5 256 285
  const xe = xs[4];
  const d = `M0 0H${xe}L${xe + gl} 5V${L - 5}L${xe} ${L}H0Z`;
  const ox = 30, oy = 40;
  let b = `<g transform="translate(${ox} ${oy})">` + bleed(d);
  b += glue(`M${xe + .5} 1.2L${xe + gl - .6} 5.6V${L - 5.6}L${xe + .5} ${L - 1.2}Z`);
  b += cut(d);
  for (let i = 1; i < 5; i++) b += fold(xs[i], 0, xs[i], L);
  const names = ['윗면 (겉: 호두나무색 + 로고)', '옆', '밑면', '옆', ''];
  [0, 1, 2, 3].forEach(i => { const cx = (xs[i] + xs[i + 1]) / 2; b += txt(cx, L / 2 + (i % 2 ? 0 : -3), names[i], { size: i % 2 ? 2.4 : 3.2, anchor: 'middle', weight: 700, fill: '#333', rot: i % 2 ? -90 : 0 }); });
  b += tagTxt(xe + gl / 2 + 1, L / 2, '풀 날개 15 → 윗면 안쪽에 붙임', { size: 2.4, anchor: 'middle', rot: -90, fill: '#333' });
  b += guide(pw / 2 - 30, L / 2 + 6, 60, 16, '');
  b += txt(pw / 2, L / 2 + 12.5, 'TJKIM COLLECTION', { size: 3.4, anchor: 'middle', weight: 700, fill: C.art, mono: true });
  b += txt(pw / 2, L / 2 + 18.5, '연희동 2층 · No. 9,136 중 1', { size: 2.4, anchor: 'middle', fill: C.art });
  b += txt(xe / 2, -4, '↑ 열린 끝 (서랍이 나오는 쪽)', { size: 2.4, anchor: 'middle', fill: '#555' });
  b += txt(xe / 2, L + 5.5, '↓ 열린 끝', { size: 2.4, anchor: 'middle', fill: '#555' });
  // 치수
  b += dimH(xs[0], xs[1], -12, '113.5', { ext: 0 }) + dimH(xs[1], xs[2], -12, '29', { ext: 0 }) + dimH(xs[2], xs[3], -12, '113.5', { ext: 0 }) + dimH(xs[3], xs[4], -12, '29', { ext: 0 }) + dimH(xs[4], xe + gl, -12, '15', { ext: 5 });
  b += dimH(0, xe + gl, L + 14, `${xe + gl} (펼친 폭)`, { ext: L });
  b += dimV(0, L, -10, `${L} (길이)`, { ext: 0 });
  b += '</g>';
  const W = ox + xe + gl + 24, ly = oy + L + 24;
  b += calcBox(W - 106, ly + 40);
  b += legend(10, ly, W - 20, { title: '④ 엽서 서랍 상자 — 슬리브 칼선 도면', sub: `슬리브 바깥 ${SL.Wi + 2 * T} × ${SL.Hi + 2 * T} × ${L} mm · 판지 1.5 mm (예시) · 서랍 안쪽 152 × 108 × 25`, file: 'drawer-box-sleeve.svg', none: [] });
  out.push(doc('drawer-box-sleeve.svg', W, ly + 40 + 36 + 8, '④ 엽서 서랍 상자 슬리브 칼선 도면', b));
})();
(function tray() {
  const bl = IN.L + T, bw = IN.W + T, wh = Math.round((IN.H + T / 2) * 2) / 2, tab = 14; // 153.5, 109.5, 26
  const R = bl, B = bw;
  const d = [
    `M0 ${-wh}H${R}V${-wh + 1}L${R + tab} ${-wh + 4}V-4L${R} -1V0`,
    `H${R + wh}V${B}H${R}`,
    `V${B + 1}L${R + tab} ${B + 4}V${B + wh - 4}L${R} ${B + wh - 1}V${B + wh}`,
    `H0V${B + wh - 1}L${-tab} ${B + wh - 4}V${B + 4}L0 ${B + 1}V${B}`,
    `H${-wh}V0H0V-1L${-tab} -4V${-wh + 4}L0 ${-wh + 1}Z`
  ].join('');
  // 손잡이 구멍 (앞 벽, 지름 16)
  const hx = R + wh / 2, hy = B * 0.74;
  const hole = `M${hx - 8} ${hy}A8 8 0 1 0 ${hx + 8} ${hy}A8 8 0 1 0 ${hx - 8} ${hy}Z`;
  const ox = 62, oy = 44;
  let b = `<g transform="translate(${ox} ${oy})">` + bleed(d);
  // 안쪽 지도 무늬 (바닥 + 벽 안쪽) — 아주 연하게
  b += `<clipPath id="trayClip"><path d="${d}"/></clipPath><g clip-path="url(#trayClip)" opacity=".22">` + ART.mapTile({ w: R + 2 * wh + 4, h: B + 2 * wh + 4, seed: 31, stroke: C.walnut, sw: .4 }).replace('<g ', `<g transform="translate(${-wh - 2} ${-wh - 2})" `) + '</g>';
  [[R, -wh + 1, 1], [R, B + 1, 1], [0, -wh + 1, -1], [0, B + 1, -1]].forEach(([x, y, s]) => {
    b += glue(`M${x + s * .5} ${y + .6}L${x + s * (tab - .6)} ${y + 3.4}V${y + wh - 5.4 - 1 + 1}L${x + s * .5} ${y + wh - 2.6}Z`);
  });
  b += cut(d) + cut(hole);
  b += fold(0, 0, R, 0) + fold(0, B, R, B) + fold(0, 0, 0, B) + fold(R, 0, R, B);
  [[0, -wh + 1, -1], [R, -wh + 1, -1], [0, B + 1, B + wh - 1], [R, B + 1, B + wh - 1]].forEach(([x, y1, y2]) => { b += fold(x, y1, x, y1 < 0 ? y2 : y2); });
  b += txt(R / 2, B / 2 - 2, '바닥 (안쪽: 지도 무늬)', { size: 3.4, anchor: 'middle', weight: 700, fill: '#333' });
  b += txt(R / 2, B / 2 + 4, `${bl} × ${bw}`, { size: 2.6, anchor: 'middle', fill: '#555', mono: true });
  b += txt(R / 2, -wh / 2 + 1, '옆 벽', { size: 2.6, anchor: 'middle', fill: '#333' });
  b += txt(R / 2, B + wh / 2 + 1, '옆 벽', { size: 2.6, anchor: 'middle', fill: '#333' });
  b += txt(-wh / 2, B / 2, '뒤 벽', { size: 2.6, anchor: 'middle', fill: '#333', rot: -90 });
  b += txt(R + wh / 2 + 4.5, 20, '앞 벽', { size: 2.6, anchor: 'middle', fill: '#333', rot: 90 });
  b += guide(R + 7, 24, 12, 40, '');
  b += txt(R + 13, 44, '이름표 꽂이 40 × 12 (기성 금속, 별도 부착)', { size: 1.9, anchor: 'middle', fill: C.art, rot: 90 });
  b += txt(hx + 1, hy + 11, '손잡이 구멍 Ø16', { size: 2.2, fill: '#333', rot: 90 });
  b += tagTxt(R + tab / 2, -wh / 2, '풀 날개', { size: 2.1, anchor: 'middle', fill: '#333', rot: 90 });
  b += tagTxt(-tab / 2, -wh / 2, '풀 날개', { size: 2.1, anchor: 'middle', fill: '#333', rot: -90 });
  b += txt(R / 2, B + wh + 6.5, '풀 날개 14 는 앞 · 뒤 벽 안쪽에 붙인다 (모서리 4곳)', { size: 2.3, anchor: 'middle', fill: '#555' });
  // 치수
  b += dimH(0, R, -wh - 9, `${bl}`, { ext: -wh }) + dimH(R, R + wh, -wh - 9, `${wh}`, { ext: 0 });
  b += dimH(-wh, R + wh, B + wh + 13, `${R + 2 * wh} (펼친 길이)`, { ext: B });
  b += dimV(0, B, -wh - 9, `${bw}`, { ext: -wh }) + dimV(-wh, 0, -wh - 9, `${wh}`, { ext: -tab });
  b += dimV(-wh, B + wh, -wh - 19, `${B + 2 * wh} (펼친 폭)`, { ext: -tab });
  b += '</g>';
  const W = ox + R + wh + 26, ly = oy + B + wh + 22;
  b += calcBox(W - 106, ly + 40);
  b += legend(10, ly, W - 20, { title: '④ 엽서 서랍 상자 — 서랍(트레이) 칼선 도면', sub: `서랍 안쪽 ${IN.L} × ${IN.W} × ${IN.H} → 바깥 ${TRAY.L} × ${TRAY.W} × ${TRAY.H} mm · 판지 1.5 mm (예시)`, file: 'drawer-box-tray.svg', none: [] });
  out.push(doc('drawer-box-tray.svg', W, ly + 40 + 36 + 8, '④ 엽서 서랍 상자 서랍(트레이) 칼선 도면', b));
})();

/* ⑤ 진품 이름표 카드 90 × 55 */
(function () {
  const ox = 34, oy = 30, d = 'M0 0H90V55H0Z';
  let b = `<g transform="translate(${ox} ${oy})">` + bleed(d) + cut(d);
  b += `<rect x="4" y="4" width="82" height="47" fill="none" stroke="${C.bleed}" stroke-width=".2" stroke-dasharray="1 1"/>`;
  const a = { size: 2.2, fill: C.art };
  b += txt(6, 9, 'TJKIM COLLECTION · 연희동 2층', { ...a, mono: true, size: 2 });
  b += txt(84, 9, 'No. 9,136 중 1', { ...a, mono: true, size: 2, anchor: 'end' });
  b += `<path d="M6 11H84" stroke="${C.art}" stroke-width=".25"/>`;
  b += guide(6, 13, 38, 6, '품번 (예: APKC240608102)', { size: 1.9 }) + guide(62, 13, 22, 6, '연도', { size: 1.9 });
  b += guide(6, 21, 78, 13, '제목 — 2~3줄, Noto Serif KR', { size: 2.1 });
  b += guide(6, 36, 78, 5, '만든 이', { size: 1.9 });
  b += `<path d="M6 43H84" stroke="${C.art}" stroke-width=".25"/>`;
  b += guide(6, 45, 4, 4, '') + txt(11.5, 48.4, '진품', a) + guide(22, 45, 4, 4, '') + txt(27.5, 48.4, '복제', a);
  b += txt(84, 48.4, '가격은 적지 않는다', { ...a, anchor: 'end', size: 1.9 });
  b += dimH(0, 90, -9, '90', { ext: 0 }) + dimV(0, 55, -10, '55', { ext: 0 });
  b += dimH(0, 4, 62, '안전선 4', { ext: 55, size: 2 });
  b += '</g>';
  b += txt(ox + 96, oy + 8, '두꺼운 미색지 (예시)', { size: 2.5, fill: '#333' });
  b += txt(ox + 96, oy + 13, '016 보증서 · 019 보증서와 같은 틀', { size: 2.5, fill: '#333' });
  b += txt(ox + 96, oy + 18, '초록 점선 = 글자 안전선 4 mm', { size: 2.5, fill: C.bleed });
  const W = 190, ly = oy + 55 + 22;
  b += legend(8, ly, W - 16, { title: '⑤ 진품 이름표 카드 90 × 55 — 칼선 도면', sub: '박물관 라벨 모양 · 품번 · 연도 · 제목 · 만든 이 · 진품/복제', file: 'label-card-90x55.svg', none: ['fold', 'glue'] });
  out.push(doc('label-card-90x55.svg', W, ly + 44, '⑤ 진품 이름표 카드 90×55 칼선 도면', b));
})();

/* ⑥ 방문 소인 도장 지름 35 — 고무판용 좌우 반전 + 미리보기 */
(function () {
  const W = 190, cy = 46, k = 0.35, r = 17.5;
  const one = (cx, mirror, id) => {
    const d = `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;
    let s = bleed(d);
    s += `<g transform="translate(${cx} ${cy})${mirror ? ' scale(-1 1)' : ''} translate(${-r} ${-r}) scale(${k})" color="#111">${ART.postmark({ id, season: 'spring', date: '2026.12.12', mono: MONO, sans: SANS })}</g>`;
    s += cut(d);
    s += dimH(cx - r, cx + r, cy - r - 8, 'Ø 35', { ext: cy });
    s += dimH(cx - r - 3, cx + r + 3, cy + r + 10, 'Ø 41 (고무 여백 3)', { ext: cy + r + 3, size: 2.2 });
    // 계절 그림 갈아 끼우는 칸
    ['spring', 'summer', 'autumn', 'winter'].forEach((s2, i) => {
      const x = cx - 24 + i * 12, y = cy + r + 16;
      s += `<circle cx="${x + 5}" cy="${y + 5}" r="5.6" fill="none" stroke="${C.cut}" stroke-width=".3"/>`;
      s += `<g transform="translate(${x + 5} ${y + 5})${mirror ? ' scale(-1 1)' : ''} translate(-4 -4)" color="#111">${ART.motifG(s2, 0, 0, 8)}</g>`;
      s += txt(x + 5, y + 14, ART.MOTIFS[s2].ko, { size: 2.1, anchor: 'middle', fill: '#555' });
    });
    return s;
  };
  let b = one(52, true, 'stm') + one(138, false, 'stp');
  b += txt(52, 12, '고무판용 — 좌우 반전', { size: 3.2, anchor: 'middle', weight: 700, fill: '#111' });
  b += txt(138, 12, '찍힌 모습 미리보기 (반전 없음)', { size: 3.2, anchor: 'middle', weight: 700, fill: '#111' });
  b += txt(95, 104, '날짜 띠는 돌림 숫자(날짜 바꿈) 부품 자리 · 가운데 그림은 계절마다 갈아 끼움 (시안용 단순 그림, 정식은 소장품에서 고름)', { size: 2.2, anchor: 'middle', fill: '#555' });
  b += txt(95, 108.5, '매장 고유 디자인: 물결 테두리 + "방문 기념". 우체국 공식 소인 · 로고와 닮지 않게.', { size: 2.2, anchor: 'middle', fill: '#555' });
  const ly = 114;
  b += legend(8, ly, W - 16, { title: '⑥ 방문 소인 도장 Ø35 — 고무판 도면', sub: '날짜 바꿀 수 있는 고무 도장 · 잉크 호두색 또는 분홍 (한 포장에 한 색)', file: 'stamp-35.svg', none: ['fold', 'glue'] });
  out.push(doc('stamp-35.svg', W, ly + 44, '⑥ 방문 소인 도장 지름 35 고무판 도면', b));
})();

fs.writeFileSync(path.join(path.dirname(OUT.replace(/\/$/, '')), 'print', 'manifest.js'),
  '// 칼선 도면 목록 (make-dielines.js 가 만든다)\nwindow.TJ022_DIELINES = ' + JSON.stringify(out) + ';\n');
console.log(out);
