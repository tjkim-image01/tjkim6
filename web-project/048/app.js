(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  // off: 대륙을 얼마나 위로 떼어 놓을지(섬으로 그린 지도), island: 북쪽도 해안선
  var ERAS = [
    { y: '1402', w: '朝鮮', l: 'zh-Hant', s: '아프리카와 견줄 만큼 크게 그린 조선', o: '북쪽은 납작하고 남쪽은 넓습니다. 두만강 쪽이 오늘보다 한참 아래에 있습니다.' },
    { y: '1638', w: 'Corea', l: 'la', s: '대륙에서 떨어진 길쭉한 섬', off: 700, island: true, o: '이름은 코레아인데 모양은 거의 맞지 않습니다. 함경도도 평안도도 없습니다.' },
    { y: '1652', w: 'Corai', l: 'la', s: '좁은 바닷길을 사이에 둔 섬', off: 20, island: true, o: '아직 섬입니다. 그래도 남쪽 바다에 섬이 많다는 것은 알고 있었습니다.' },
    { y: '1737', w: 'Corée', l: 'fr', s: '지도 한 장을 다 차지한 조선왕국', o: '압록강에서 두만강까지 북쪽 모양이 비슷해졌습니다. 남동쪽은 오늘보다 바깥으로 나와 있습니다.' },
    { y: '1785', w: '朝鮮', l: 'zh-Hant', s: '산과 고을로 채운 여덟 도', o: '북쪽 땅이 짧고 옆으로 퍼져 있습니다. 서해안도 오늘보다 바깥에 있습니다.' },
    { y: '1794', w: 'Corea', l: 'en', s: '한국해를 곁에 둔 나라', o: '당빌의 지도보다 57년 늦게 나왔는데 오늘과는 더 다릅니다. 새 지도라고 늘 더 정확하지는 않았습니다.' },
    { y: '1874', w: 'Korea', l: 'de', s: '해안선이 거의 맞아 가는 반도', o: '거의 겹칩니다. 서해안만 조금 안쪽으로 들어와 있습니다.' },
    { y: '1910', w: '朝鮮', l: 'zh-Hant', s: '일본 신문사가 펴낸 조선', o: '해안선이 오늘과 거의 같습니다.' },
    { y: '1950', w: '우리나라', l: 'ko', s: '우리 손으로 다시 그린 우리나라', o: '붓으로 그렸는데도 크게 벗어나지 않습니다. 황해도 쪽만 조금 큽니다.' }
  ];
  var O = window.OUTLINES, NC = 210; // 앞의 210점이 해안(서·남·동), 나머지 40점이 북쪽 경계

  function pts(a, i, n, dy) { var s = ''; for (var k = i; k < n; k++) s += (s ? 'L' : 'M') + a[k * 2].toFixed(1) + ' ' + (a[k * 2 + 1] - (dy || 0)).toFixed(1); return s; }
  function closed(a) { return pts(a, 0, a.length / 2) + 'Z'; }
  function coast(a) { var n = NC; return pts(a, 0, n) + 'L' + a[n * 2].toFixed(1) + ' ' + a[n * 2 + 1].toFixed(1); }
  function north(a) { return pts(a, NC, 250) + 'L' + a[0].toFixed(1) + ' ' + a[1].toFixed(1); }
  // 대륙: 북쪽 경계를 따라 압록강 어귀까지 온 뒤 화면 밖으로 돈다
  function mainland(a, off) {
    var ex = a[NC * 2], ey = a[NC * 2 + 1] - off, wx = a[0], wy = a[1] - off;
    var o = [[wx, wy], [wx - 60, wy + 6], [wx - 120, wy - 14], [wx - 230, wy + 20], [-700, wy + 40], [-700, -900], [1800, -900], [1800, ey - 90], [ex + 190, ey - 84], [ex + 90, ey - 40], [ex + 36, ey - 44]];
    return pts(a, NC, 250, off) + o.map(function (p) { return 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('') + 'Z';
  }

  /* 첫 화면: 아홉 지도의 한국이 차례로 바뀐다 */
  var svg = $('heroMap'), defs = el('defs', {}, svg);
  [['mg', '--land', 1], ['mi', '--ink', 1], ['ms', '--sea', 1]].forEach(function (g) {
    var lg = el('linearGradient', { id: g[0], gradientUnits: 'userSpaceOnUse', x1: -60, y1: 0, x2: 1250, y2: 0 }, defs);
    [[0, 0], [.22, 1], [.82, 1], [1, 0]].forEach(function (s) { el('stop', { offset: s[0], style: 'stop-color:var(' + g[1] + ');stop-opacity:' + s[1] }, lg); });
  });
  // 좁은 화면에서는 글자가 대륙 위에 놓이므로 대륙을 더 오른쪽에서 나타나게 한다
  var small = matchMedia('(max-width: 900px)');
  function fade() { [].forEach.call(defs.children, function (g) { g.setAttribute('x1', small.matches ? 250 : -60); }); }
  fade(); small.addEventListener('change', fade);
  var MP = [], KP = [], IS = [];
  [[37, .32], [26, .42], [16, .55], [7.5, .75]].forEach(function (d) {
    var gi = el('g', { opacity: d[1] }, svg);
    MP.push(el('path', { class: 'minkl', 'stroke-width': d[0] * 2 + 1.6 }, gi)); KP.push(el('path', { class: 'ink', 'stroke-width': d[0] * 2 + 1.6 }, gi)); IS.push([el('g', { class: 'ink', 'stroke-width': d[0] + 1.6 }, gi)]);
    MP.push(el('path', { class: 'mseal', 'stroke-width': d[0] * 2 - 1.6 }, svg)); KP.push(el('path', { class: 'sea', 'stroke-width': d[0] * 2 - 1.6 }, svg)); IS.push([el('g', { class: 'sea', 'stroke-width': d[0] - 1.6 }, svg)]);
  });
  MP.push(el('path', { class: 'main' }, svg)); MP.push(el('path', { class: 'minkl', 'stroke-width': 1.6 }, svg));
  KP.push(el('path', { class: 'land' }, svg));
  var cp = el('path', { class: 'coast' }, svg), np = el('path', { class: 'north' }, svg), ig = el('g', { class: 'land' }, svg), ic = el('g', { class: 'coast' }, svg);

  function draw(a, off) { var k = closed(a), m = mainland(a, off); KP.forEach(function (p) { p.setAttribute('d', k); }); MP.forEach(function (p) { p.setAttribute('d', m); }); cp.setAttribute('d', coast(a)); np.setAttribute('d', north(a)); }
  function isles(e) {
    IS.map(function (x) { return x[0]; }).concat([ig, ic]).forEach(function (g) {
      g.textContent = ''; O[e.y].i.forEach(function (q) { el('ellipse', { cx: q[0], cy: q[1], rx: q[2], ry: q[3] }, g); });
    });
  }
  function islesFade(v) { IS.map(function (x) { return x[0]; }).concat([ig, ic]).forEach(function (g) { g.style.opacity = v; }); }

  var cur = -1, now = null, nowOff = 0, raf = 0, timer = 0, playing = false, vis = true;
  var eraEls = [].slice.call(document.querySelectorAll('.era-var'));
  function label(e) { $('heroYear').textContent = e.y === '1950' ? '1950년 무렵' : e.y; var w = $('heroWord'); w.textContent = e.w; w.lang = e.l; $('heroLine').textContent = e.s; }
  function show(i, anim) {
    if (i === cur) return;
    var e = ERAS[i], to = O[e.y].k, tf = e.off || 0; cancelAnimationFrame(raf); cur = i;
    eraEls.forEach(function (x) { x.setAttribute('data-era', e.y); });
    label(e); mark();
    np.setAttribute('stroke-dasharray', e.island ? 'none' : '9 8');
    if (!anim || calm.matches || !now) { now = to.slice(); nowOff = tf; draw(now, nowOff); isles(e); islesFade(1); return; }
    var from = now.slice(), f0 = nowOff, t0 = performance.now(), D = 1150, swapped = false;
    (function step(t) {
      var u = Math.min(1, Math.max(0, (t - t0) / D)), v = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      for (var k = 0; k < to.length; k++) now[k] = from[k] + (to[k] - from[k]) * v;
      nowOff = f0 + (tf - f0) * v; draw(now, nowOff);
      if (!swapped && u > .5) { isles(e); swapped = true; }
      islesFade(Math.abs(u - .5) * 2);
      if (u < 1) raf = requestAnimationFrame(step);
    })(t0);
  }
  function tick() { clearTimeout(timer); if (!playing || !vis) return; timer = setTimeout(function () { if (cur < ERAS.length - 1) { show(cur + 1, true); tick(); } else setPlay(false); }, 2500); }
  function setPlay(p) { playing = p; $('heroPlay').textContent = p ? '멈추기' : cur === ERAS.length - 1 ? '처음부터 다시' : '이어서 보기'; tick(); }
  $('heroPlay').addEventListener('click', function () { if (!playing && cur === ERAS.length - 1) show(0, true); setPlay(!playing); });
  new IntersectionObserver(function (r) { vis = r[0].isIntersecting; tick(); }, { threshold: .25 }).observe($('hero'));

  /* 시대 띠 */
  var strip = $('stripIn');
  ERAS.forEach(function (e, i) {
    var a = document.createElement('a'); a.href = '#y' + e.y; a.dataset.i = i;
    var s = el('svg', { viewBox: '230 110 540 800', 'aria-hidden': 'true' }); el('path', { d: closed(O[e.y].k) }, s); a.appendChild(s); a.appendChild(document.createTextNode(e.y));
    a.setAttribute('aria-label', e.y + '년, ' + e.s);
    a.addEventListener('mouseenter', function () { if (vis && scrollY < innerHeight * .5) { setPlay(false); show(i, true); } });
    strip.appendChild(a);
  });
  function mark() { [].forEach.call(strip.children, function (a, i) { a.classList.toggle('is-on', i === cur && here === -1); }); }
  var here = -1, secs = ERAS.map(function (e) { return $('y' + e.y); }), y45 = $('y1945'), ovs = $('overlay');
  function onScroll() {
    var line = innerHeight * .4, h = -1;
    secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < line) h = i; });
    if (h === 7 && y45.getBoundingClientRect().top < line) h = 8;
    if (ovs.getBoundingClientRect().top < line) h = -2;
    if (h === here) return; here = h;
    [].forEach.call(strip.children, function (a, i) { if (i === h) { a.setAttribute('aria-current', 'true'); strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } else a.removeAttribute('aria-current'); });
    mark();
  }
  var q = false; addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(function () { q = false; onScroll(); }); } }, { passive: true });
  addEventListener('resize', onScroll);

  /* 겹쳐 보기 */
  var ov = $('ovMap'); el('path', { class: 'now', d: closed(O.now.k) }, ov);
  O.now.i.forEach(function (q) { el('ellipse', { class: 'now', cx: q[0], cy: q[1], rx: q[2], ry: q[3] }, ov); });
  var og = el('g', {}, ov);
  function over(i) {
    var e = ERAS[i], d = O[e.y], f = d.fit; og.textContent = '';
    el('path', { class: 'old', d: closed(d.k.map(function (v, j) { return v * f[0] + (j % 2 ? f[2] : f[1]); })) }, og);
    d.i.forEach(function (q) { el('ellipse', { class: 'oldi', cx: q[0] * f[0] + f[1], cy: q[1] * f[0] + f[2], rx: q[2] * f[0], ry: q[3] * f[0] }, og); });
    $('ovSay').textContent = e.o;
    ov.setAttribute('aria-label', '오늘의 한국과 ' + e.y + '년 지도의 한국을 겹친 그림. ' + e.o);
    [].forEach.call($('ovBtns').children, function (b, j) { b.setAttribute('aria-pressed', j === i); });
  }
  ERAS.forEach(function (e, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = e.y; b.addEventListener('click', function () { over(i); }); $('ovBtns').appendChild(b); });
  over(3);

  /* 지도 서랍 */
  var tabs = [[0, '모두'], [17, '1600년대'], [18, '1700년대'], [19, '1800년대'], [20, '1900년대']];
  function drawer(g) {
    $('drGrid').innerHTML = window.DRAWER.filter(function (x) { return !g || x.g === g; }).map(function (x) {
      var m = x.y + (x.m ? ' · ' + x.m : '');
      return '<figure><button type="button" data-z="assets/s/' + x.n + '.webp" data-t="' + x.t + ', ' + m + '"><img src="assets/s/' + x.n + '-t.webp" width="' + x.w + '" height="' + x.h + '" loading="lazy" decoding="async" alt=""><b>' + x.t + '</b><span>' + m + '</span></button></figure>';
    }).join('');
    [].forEach.call($('drTabs').children, function (b) { b.setAttribute('aria-pressed', +b.dataset.g === g); });
  }
  tabs.forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.dataset.g = t[0]; b.textContent = t[1]; b.addEventListener('click', function () { drawer(t[0]); }); $('drTabs').appendChild(b); });
  drawer(0);

  /* 크게 보기 */
  var dlg = $('viewer'), img = $('vwImg'), stage = $('vwStage'), V = { s: 1, x: 0, y: 0, min: 1 }, P = new Map(), pinch = 0;
  function put() {
    var W = stage.clientWidth, H = stage.clientHeight, w = img.naturalWidth * V.s, h = img.naturalHeight * V.s;
    V.x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, V.x)); V.y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, V.y));
    img.style.transform = 'translate(' + V.x + 'px,' + V.y + 'px) scale(' + V.s + ')';
  }
  function fit() { if (!img.naturalWidth) return; V.min = V.s = Math.min(stage.clientWidth / img.naturalWidth, stage.clientHeight / img.naturalHeight); put(); }
  function zoom(k, cx, cy) { if (cx == null) { cx = stage.clientWidth / 2; cy = stage.clientHeight / 2; } var n = Math.min(Math.max(V.s * k, V.min), Math.max(2, V.min * 4)); k = n / V.s; V.x = cx - (cx - V.x) * k; V.y = cy - (cy - V.y) * k; V.s = n; put(); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-z]'); if (!b) return;
    var small = b.querySelector('img'); img.style.opacity = 0; img.alt = small.alt || b.dataset.t; $('vwT').textContent = b.dataset.t;
    img.onload = function () { fit(); img.style.opacity = 1; };
    img.src = b.dataset.z; dlg.showModal(); if (img.complete) img.onload();
  });
  dlg.addEventListener('click', function (e) { var v = e.target.dataset.v; if (v === 'close') dlg.close(); if (v === 'in') zoom(1.6); if (v === 'out') zoom(1 / 1.6); if (v === 'fit') fit(); });
  dlg.addEventListener('close', function () { img.removeAttribute('src'); P.clear(); });
  dlg.addEventListener('keydown', function (e) { var d = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]; if (d) { V.x += d[0]; V.y += d[1]; put(); e.preventDefault(); } if (e.key === '+' || e.key === '=') zoom(1.6); if (e.key === '-') zoom(1 / 1.6); });
  stage.addEventListener('wheel', function (e) { e.preventDefault(); var r = stage.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .0022), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  stage.addEventListener('dblclick', function (e) { var r = stage.getBoundingClientRect(); zoom(2.2, e.clientX - r.left, e.clientY - r.top); });
  stage.addEventListener('pointerdown', function (e) { stage.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  stage.addEventListener('pointermove', function (e) {
    var o = P.get(e.pointerId); if (!o) return;
    if (P.size === 1) { V.x += e.clientX - o[0]; V.y += e.clientY - o[1]; put(); }
    P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { var a = Array.from(P.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), r = stage.getBoundingClientRect(); if (pinch) zoom(d / pinch, (a[0][0] + a[1][0]) / 2 - r.left, (a[0][1] + a[1][1]) / 2 - r.top); pinch = d; }
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { stage.addEventListener(n, function (e) { P.delete(e.pointerId); pinch = 0; }); });
  addEventListener('resize', function () { if (dlg.open) fit(); });

  if (calm.matches) { show(ERAS.length - 1, false); setPlay(false); } else { show(0, false); setPlay(true); }
  onScroll();
})();
