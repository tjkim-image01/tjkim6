/* 기획안 022 · 소인 · 스티커 · 지도 무늬 그리기 (페이지와 인쇄 도면이 같이 쓴다)
   - 도장은 매장 고유 디자인이다. 우체국 공식 소인 · 로고를 흉내 내지 않는다
     (물결 테두리 + 매장 이름 + "방문 기념" 문구 + 계절 그림).
   - 계절 그림 4가지는 시안용으로 직접 그린 단순한 선 그림. 정식 그림은 소장품에서 고른다 (기획서 §10-2).
   - 지도 무늬는 직접 그린 경위선 + 해안선 비슷한 선. 정식 인쇄는 1950년 이전 원본 지도 선택 후. */
(function (root) {
  'use strict';

  var RING_TEXT = 'TJKIM COLLECTION · YEONHUI-DONG 2F · ';

  // 계절 그림: 16 × 16 상자 안, 선 굵기 1.3, 색은 currentColor
  var MOTIFS = {
    spring: { ko: '봄', en: 'SPRING', svg: (function () {
      var s = '';
      for (var k = 0; k < 5; k++) {
        var a = (k * 72 - 90) * Math.PI / 180;
        var cx = (8 + 3.7 * Math.cos(a)).toFixed(2), cy = (8 + 3.7 * Math.sin(a)).toFixed(2);
        s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="2.5" ry="3.5" transform="rotate(' + (k * 72) + ' ' + cx + ' ' + cy + ')"/>';
      }
      return s + '<circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none"/>';
    })() },
    summer: { ko: '여름', en: 'SUMMER', svg:
      '<path d="M4.3 7.6a3.7 3.7 0 0 1 7.4 0"/><path d="M8 1.2v1.6M3.1 3.3l1.1 1.1M12.9 3.3l-1.1 1.1M1.4 7.6H3M13 7.6h1.6"/>' +
      '<path d="M1 10.6q1.75-1.6 3.5 0t3.5 0t3.5 0t3.5 0"/><path d="M1 13.6q1.75-1.6 3.5 0t3.5 0t3.5 0t3.5 0"/>' },
    autumn: { ko: '가을', en: 'AUTUMN', svg:
      '<path d="M8 15V9.6"/><path d="M8 9.6C4.2 9.3 1.4 6.4 1.8 2.6 4.6 1.2 6.6 2.1 8 3.8 9.4 2.1 11.4 1.2 14.2 2.6 14.6 6.4 11.8 9.3 8 9.6Z"/>' +
      '<path d="M8 9.6 5 4.4M8 9.6l3-5.2" stroke-width=".8"/>' },
    winter: { ko: '겨울', en: 'WINTER', svg: (function () {
      var s = '';
      [90, 30, 150].forEach(function (deg) {
        var a = deg * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
        s += '<path d="M' + (8 - 6.6 * c).toFixed(2) + ' ' + (8 - 6.6 * n).toFixed(2) + 'L' + (8 + 6.6 * c).toFixed(2) + ' ' + (8 + 6.6 * n).toFixed(2) + '"/>';
        [1, -1].forEach(function (sg) {
          var bx = 8 + sg * 4.2 * c, by = 8 + sg * 4.2 * n;
          [35, -35].forEach(function (off) {
            var b = (deg + (sg > 0 ? 0 : 180) + off) * Math.PI / 180;
            s += '<path d="M' + bx.toFixed(2) + ' ' + by.toFixed(2) + 'l' + (2 * Math.cos(b)).toFixed(2) + ' ' + (2 * Math.sin(b)).toFixed(2) + '"/>';
          });
        });
      });
      return s;
    })() }
  };

  function seasonOf(d) {
    var m = (d || new Date()).getMonth() + 1;
    return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
  }
  function fmtDate(d) {
    d = d || new Date();
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }

  // 물결 테두리 (공식 소인과 구분되는 매장 고유 모양)
  function scallop(cx, cy, r, bumps, depth) {
    var d = '', N = bumps * 8;
    for (var i = 0; i <= N; i++) {
      var a = i / N * Math.PI * 2;
      var rr = r + depth * Math.cos(a * bumps);
      d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2);
    }
    return d + 'Z';
  }

  function motifG(season, x, y, size) {
    var m = MOTIFS[season] || MOTIFS.spring, k = size / 16;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">' + m.svg + '</g>';
  }

  // 방문 소인 도장: 100 × 100 상자. opts: { season, date, id, font, monoFont }
  function postmark(o) {
    o = o || {};
    var id = o.id || 'pm', mono = o.mono || "'IBM Plex Mono', Menlo, monospace", sans = o.sans || "'Noto Serif KR', 'Apple SD Gothic Neo', serif";
    var r = 37.6, C = 2 * Math.PI * r;
    return '' +
      '<defs><path id="' + id + '-ring" d="M' + (50 - r) + ' 50A' + r + ' ' + r + ' 0 1 1 ' + (50 + r) + ' 50A' + r + ' ' + r + ' 0 1 1 ' + (50 - r) + ' 50"/></defs>' +
      '<g fill="none" stroke="currentColor">' +
        '<path d="' + scallop(50, 50, 47.2, 30, 1.3) + '" stroke-width="1.7"/>' +
        '<circle cx="50" cy="50" r="43.4" stroke-width=".8"/>' +
        '<circle cx="50" cy="50" r="30" stroke-width="1.1"/>' +
        '<path d="M22.4 42.4H77.6M22.4 57.6H77.6" stroke-width="1"/>' +
      '</g>' +
      '<text font-family="' + mono + '" font-size="6.9" font-weight="600" fill="currentColor">' +
        '<textPath href="#' + id + '-ring" textLength="' + (C * 0.985).toFixed(1) + '" lengthAdjust="spacing">' + RING_TEXT + '</textPath></text>' +
      motifG(o.season || 'spring', 41.5, 21.5, 17) +
      '<text x="50" y="53.3" text-anchor="middle" font-family="' + mono + '" font-size="9.4" font-weight="700" fill="currentColor" textLength="48" lengthAdjust="spacingAndGlyphs">' + (o.date || fmtDate()) + '</text>' +
      '<text x="50" y="67" text-anchor="middle" font-family="' + sans + '" font-size="7" font-weight="700" fill="currentColor" letter-spacing=".6">방문 기념</text>' +
      '<text x="50" y="73.4" text-anchor="middle" font-family="' + mono + '" font-size="4.1" fill="currentColor" letter-spacing="1.2">VISIT · 2F</text>';
  }

  // 봉인 스티커 ②: 100 × 100 상자 (지름 40 mm 기준). 가운데 "No. ____" 손글씨 칸
  function sticker(o) {
    o = o || {};
    var id = o.id || 'st', mono = o.mono || "'IBM Plex Mono', Menlo, monospace", serif = o.serif || "'Noto Serif KR', serif";
    var r = 38.2, C = 2 * Math.PI * r;
    return '' +
      '<defs><path id="' + id + '-ring" d="M' + (50 - r) + ' 50A' + r + ' ' + r + ' 0 1 1 ' + (50 + r) + ' 50A' + r + ' ' + r + ' 0 1 1 ' + (50 - r) + ' 50"/></defs>' +
      '<g fill="none" stroke="currentColor">' +
        '<circle cx="50" cy="50" r="46" stroke-width="1.4"/>' +
        '<circle cx="50" cy="50" r="44" stroke-width=".5" stroke-dasharray="1.2 1.6"/>' +
        '<circle cx="50" cy="50" r="31" stroke-width="1"/>' +
      '</g>' +
      '<text font-family="' + mono + '" font-size="7" font-weight="600" fill="currentColor">' +
        '<textPath href="#' + id + '-ring" textLength="' + (C * 0.985).toFixed(1) + '" lengthAdjust="spacing">' + RING_TEXT + '</textPath></text>' +
      '<text x="50" y="40" text-anchor="middle" font-family="' + serif + '" font-size="6.4" font-weight="700" fill="currentColor" letter-spacing=".4">연희동 2층</text>' +
      '<text x="31" y="60" font-family="' + mono + '" font-size="8.4" font-weight="600" fill="currentColor">No.</text>' +
      '<path d="M48 60.6H70" stroke="currentColor" stroke-width=".8"/>' +
      (o.no ? '<text x="59" y="58.6" text-anchor="middle" font-family="' + (o.hand || "'Nanum Pen Script', 'Segoe Print', cursive") + '" font-size="10" fill="currentColor">' + o.no + '</text>' : '') +
      '<text x="50" y="71" text-anchor="middle" font-family="' + mono + '" font-size="3.9" fill="currentColor" letter-spacing=".8">9,136 중 1</text>';
  }

  // 지도 무늬 (시안용): 경위선 + 해안선 비슷한 선. 가로로 이어 붙여도 끊기지 않는다.
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function coast(R, w, y0, amp, n) {
    // 왼쪽 끝과 오른쪽 끝의 높이가 같은 구불구불한 선
    var pts = [], i;
    var ph = [R() * 6.28, R() * 6.28, R() * 6.28];
    for (i = 0; i <= n; i++) {
      var t = i / n, x = t * w;
      var y = y0 + amp * (0.55 * Math.sin(t * 6.283 + ph[0]) + 0.3 * Math.sin(t * 12.566 * 1 + ph[1]) + 0.15 * Math.sin(t * 31.4 + ph[2]))
        - amp * (0.55 * Math.sin(ph[0]) + 0.3 * Math.sin(ph[1]) + 0.15 * Math.sin(ph[2])) * 0; // 주기 함수라 양 끝이 같다
      pts.push([x, y + (i > 0 && i < n ? (R() - .5) * amp * .18 : 0)]);
    }
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i];
      d += 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + ((p[0] + q[0]) / 2).toFixed(1) + ' ' + ((p[1] + q[1]) / 2).toFixed(1);
    }
    return d + 'L' + pts[pts.length - 1][0].toFixed(1) + ' ' + pts[pts.length - 1][1].toFixed(1);
  }
  function island(R, cx, cy, r) {
    var d = '', n = 14;
    for (var i = 0; i <= n; i++) {
      var a = i / n * 6.283, rr = r * (0.75 + R() * 0.5);
      if (i === n) { d += 'Z'; break; }
      d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a) * 1.4).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1);
    }
    return d;
  }
  // 무늬 한 칸의 내용 (w × h). opts: { seed, stroke, sw }
  function mapTile(o) {
    o = o || {};
    var w = o.w || 240, h = o.h || 240, R = rng(o.seed || 7), st = o.stroke || '#3B2A1E', sw = o.sw || 0.7;
    var s = '<g fill="none" stroke="' + st + '" stroke-linecap="round" stroke-linejoin="round"' + (o.op ? ' opacity="' + o.op + '"' : '') + '>';
    var step = w / 6, i;
    for (i = 0; i <= 6; i++) s += '<path d="M' + (i * step).toFixed(1) + ' 0V' + h + '" stroke-width="' + (i % 3 === 0 ? sw * 1.1 : sw * .55) + '"' + (i % 3 ? ' stroke-dasharray="' + sw * 2 + ' ' + sw * 3 + '"' : '') + '/>';
    for (i = 0; i <= 6; i++) s += '<path d="M0 ' + (i * h / 6).toFixed(1) + 'H' + w + '" stroke-width="' + (i % 3 === 0 ? sw * 1.1 : sw * .55) + '"' + (i % 3 ? ' stroke-dasharray="' + sw * 2 + ' ' + sw * 3 + '"' : '') + '/>';
    var c1 = coast(R, w, h * .42, h * .16, 18);
    s += '<path d="' + c1 + '" stroke-width="' + sw * 1.5 + '"/>';
    s += '<path d="' + c1 + '" stroke-width="' + sw * .6 + '" transform="translate(0 ' + (h * .035).toFixed(1) + ')" stroke-dasharray="' + sw * 1.2 + ' ' + sw * 2.4 + '"/>';
    s += '<path d="' + c1 + '" stroke-width="' + sw * .45 + '" transform="translate(0 ' + (h * .07).toFixed(1) + ')" stroke-dasharray="' + sw * .8 + ' ' + sw * 3.2 + '"/>';
    s += '<path d="' + island(R, w * .68, h * .8, h * .045) + '" stroke-width="' + sw * 1.2 + '"/>';
    s += '<path d="' + island(R, w * .22, h * .14, h * .03) + '" stroke-width="' + sw * 1.1 + '"/>';
    s += '<path d="' + island(R, w * .4, h * .74, h * .022) + '" stroke-width="' + sw + '"/>';
    // 나침 표시 하나 (작은 십자)
    s += '<path d="M' + (w * .86) + ' ' + (h * .12) + 'm-5 0h10m-5-5v10" stroke-width="' + sw * .8 + '"/>';
    return s + '</g>';
  }
  function mapTileSVG(o) {
    o = o || {};
    var w = o.w || 240, h = o.h || 240;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + mapTile(o) + '</svg>';
  }

  var api = { RING_TEXT: RING_TEXT, MOTIFS: MOTIFS, seasonOf: seasonOf, fmtDate: fmtDate, motifG: motifG,
    postmark: postmark, sticker: sticker, mapTile: mapTile, mapTileSVG: mapTileSVG, scallop: scallop };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TJ022Art = api;
})(this);
