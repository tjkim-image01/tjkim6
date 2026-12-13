/* 040 — 움직임 (v0.2). 이 파일이 없어도 페이지는 v0.1 그대로 동작한다.
   움직임을 줄이도록 설정한 환경(prefers-reduced-motion)에서는 영상 자동 재생 · 화면 고정 · 스포트라이트를 모두 끈다. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hd = $('#hd');

  // 1. 머리글 아래 진행 줄
  (function () {
    var bar = $('.hd__bar'), tick = false;
    function draw() { tick = false; var max = document.documentElement.scrollHeight - window.innerHeight; bar.style.setProperty('--p', max > 0 ? Math.min(1, window.scrollY / max) : 0); }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(draw); } }, { passive: true });
    window.addEventListener('resize', draw); draw();
  })();

  // 2. 메뉴를 누르면 부드럽게 이동
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = $(id); if (!t) return;
      e.preventDefault();
      var y = id === '#top' ? 0 : t.getBoundingClientRect().top + window.scrollY - hd.offsetHeight + 1;
      window.scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  // 3. 첫 화면 스포트라이트: 마우스를 따라가고, 가만히 두면 지도 위를 천천히 돈다
  (function () {
    var hero = $('.hero'), light = $('.hero__light');
    if (calm || !light) return;
    var x = 68, y = 46, tx = x, ty = y, last = 0, on = true, raf = 0, t0 = performance.now();
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = hero.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100; last = performance.now();
    });
    function frame(now) {
      if (now - last > 2600) { var t = (now - t0) / 1000; tx = 68 + 15 * Math.sin(t * 0.27); ty = 46 + 18 * Math.sin(t * 0.36 + 1.2); }
      x += (tx - x) * 0.055; y += (ty - y) * 0.055;
      light.style.setProperty('--lx', x.toFixed(2) + '%'); light.style.setProperty('--ly', y.toFixed(2) + '%');
      if (on) raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(function (en) { on = en[0].isIntersecting; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(frame); }).observe(hero);
  })();

  // 4. 숫자 세기
  (function () {
    var box = $('.proof__nums'); if (!box || calm || !('IntersectionObserver' in window)) return;
    var els = $$('[data-count]', box);
    els.forEach(function (el) { el.dataset.final = el.textContent; });
    function fmt(el, v) { return el.hasAttribute('data-plain') ? String(v) : v.toLocaleString('ko-KR'); }
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; io.disconnect();
      var t0 = performance.now(), D = 1600;
      (function step(now) {
        var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
        els.forEach(function (el) { var to = +el.dataset.count, from = el.hasAttribute('data-plain') ? to - 28 : 0; el.textContent = k < 1 ? fmt(el, Math.round(from + (to - from) * e)) : el.dataset.final; });
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 0.4 });
    io.observe(box);
  })();

  // 5. 매장 영상: 보일 때만 재생, 단추로 멈춤
  (function () {
    var v = $('#storeVid'), b = $('#vidBtn'); if (!v) return;
    var want = !calm;
    function label() { b.textContent = want ? '영상 멈춤' : '영상 재생'; b.setAttribute('aria-pressed', String(want)); }
    b.addEventListener('click', function () { want = !want; label(); if (want) v.play().catch(function () {}); else v.pause(); });
    label();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && want) v.play().catch(function () {}); else v.pause();
    }, { threshold: 0.25 }).observe(v);
  })();

  // 5-2. 하는 일의 영상 세 편: 단추 없이, 화면에 보일 때만 돈다
  (function () {
    var vids = $$('.work__vid');
    if (calm || !vids.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) x.target.play().catch(function () {}); else x.target.pause(); });
    }, { threshold: 0.3 });
    vids.forEach(function (v) { io.observe(v); });
  })();

  // 6. 걸어온 길 진행 줄 (손으로 넘길 때)
  (function () {
    var track = $('#pathTrack'), prog = $('#pathProg');
    track.addEventListener('scroll', function () {
      if (window.TJPath && window.TJPath.pinned) return;
      var max = track.scrollWidth - track.clientWidth; prog.style.setProperty('--pp', max > 0 ? track.scrollLeft / max : 0);
    }, { passive: true });
  })();

  // 7. 걸어온 길: 스크롤과 상관없이 카드가 혼자 천천히 흘러간다.
  //    마우스를 올리거나 손으로 넘기면 멈추고, 떼면 잠시 뒤 다시 흐른다. 끝에 닿으면 처음으로 돌아간다.
  (function () {
    var track = $('#pathTrack'); if (calm || !track) return;
    var SPEED = 26, seen = false, hold = 0, pos = 0, last = 0, raf = 0, back = false;   // SPEED: 1초에 움직이는 픽셀
    function pause(ms) { hold = performance.now() + ms; }
    ['pointerenter', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin'].forEach(function (ev) { track.addEventListener(ev, function () { pause(ev === 'pointerenter' ? 1e9 : 5000); }, { passive: true }); });
    track.addEventListener('pointerleave', function () { pause(1200); });
    $$('#pathSteps button, .path__arrows button').forEach(function (b) { b.addEventListener('click', function () { pause(6000); }); });
    function frame(now) {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(64, now - (last || now)); last = now;
      var max = track.scrollWidth - track.clientWidth;
      if (!seen || now < hold || max <= 0) { pos = track.scrollLeft; track.classList.remove('is-flow'); return; }
      track.classList.add('is-flow');   // 흐르는 동안에는 자석처럼 붙는 동작을 끈다
      if (back) { pos += (0 - pos) * 0.06; if (pos < 1) { pos = 0; back = false; pause(1400); } }
      else { pos += SPEED * dt / 1000; if (pos >= max) { pos = max; back = true; pause(2600); } }
      track.scrollLeft = pos;
    }
    new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) pause(900); }, { threshold: 0.35 }).observe(track);
    raf = requestAnimationFrame(frame);
  })();

  // 8. GSAP: 첫 화면 시차만 (화면을 붙잡는 동작은 쓰지 않는다)
  // 좁은 화면에서는 첫 화면이 길어 글이 보이는 동안 흐려지므로 쓰지 않는다
  if (calm || !window.gsap || !window.ScrollTrigger || !matchMedia('(min-width: 861px)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  var hero = $('.hero');
  gsap.to('.hero__in', { yPercent: -14, opacity: 0.1, ease: 'none', scrollTrigger: { start: 0, end: function () { return hero.offsetTop + hero.offsetHeight; }, scrub: true } });
  gsap.to('.hero__fig', { yPercent: 9, ease: 'none', scrollTrigger: { start: 0, end: function () { return hero.offsetTop + hero.offsetHeight; }, scrub: true } });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
