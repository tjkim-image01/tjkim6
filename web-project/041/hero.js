/* 041 · A안 — 소장품 사진이 수집해 온 순서(책 → 고지도 → 독도 · 동해 → 포스터 · 판화 → 삐라)대로 한 장씩 놓인다.
   움직임은 이것 하나뿐이다. 움직임을 줄이도록 설정했거나 GSAP 이 없으면 다 놓인 모습 그대로 보여 준다. */
(function () {
  'use strict';
  var hero = document.querySelector('.hero--col'), stage = document.getElementById('stage'), ctl = document.getElementById('heroCtl');
  if (!hero || !stage || !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var pcs = Array.prototype.slice.call(stage.querySelectorAll('.pc'));
  var steps = Array.prototype.slice.call(document.querySelectorAll('#steps li'));
  var tl = null, idle = [];

  function deg(el) { return parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0; }
  function mark(i, done) { steps.forEach(function (li, k) { li.classList.toggle('is-on', !done && k === i); li.classList.toggle('is-done', done || k < i); }); }

  function play() {
    idle.forEach(function (t) { t.kill(); }); idle = [];
    if (tl) tl.kill();
    hero.classList.add('hero--play'); ctl.hidden = true; mark(-1, false);
    var W = stage.clientWidth;
    tl = gsap.timeline({ onComplete: function () { mark(0, true); ctl.hidden = false; breathe(); } });
    var t = 0.9;                                   // 제목이 올라온 뒤에 시작
    for (var s = 0; s < steps.length; s++) {
      (function (s) {
        tl.call(function () { mark(s, false); }, null, t);
        pcs.filter(function (p) { return +p.dataset.step === s; }).forEach(function (p, k) {
          var r = deg(p), side = k % 2 ? -1 : 1;
          // 오른쪽 아래 화면 밖에서 미끄러져 들어와, 살짝 돌며 제자리에 놓인다
          tl.fromTo(p, { xPercent: -50, yPercent: -50, x: W * 0.55, y: 90 + 40 * k, rotation: r + 16 * side, scale: 1.14, opacity: 0 },
            { x: 0, y: 0, rotation: r, scale: 1, opacity: 1, duration: 1.25, ease: 'power3.out' }, t + 0.12 + k * 0.32);
        });
      })(s);
      t += 1.55;
    }
  }

  // 다 놓인 뒤: 종이가 숨 쉬듯 아주 조금만 움직인다
  function breathe() {
    pcs.forEach(function (p, i) {
      var r = deg(p);
      idle.push(gsap.to(p, { y: (i % 2 ? -1 : 1) * 4, rotation: r + (i % 2 ? .5 : -.5), duration: 4.5 + (i % 4) * .8, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: i * .15 }));
    });
  }

  ctl.addEventListener('click', play);
  // 화면에 보일 때 한 번 시작하고, 안 보이면 숨 쉬는 동작도 멈춘다
  var started = false;
  new IntersectionObserver(function (en) {
    var on = en[0].isIntersecting;
    if (on && !started) { started = true; play(); }
    idle.forEach(function (t) { on ? t.resume() : t.pause(); });
  }, { threshold: 0.2 }).observe(stage);
})();
