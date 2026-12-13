/* 첫 화면 영상: 보일 때만 재생하고, 단추로 멈출 수 있다. 움직임을 줄이도록 설정한 사람에게는 멈춘 그림만 보여 준다.
   loop 가 없는 영상(042)은 한 번 재생하고 마지막 장면에서 멈춘다. 화면 밖으로 나갔다 돌아오면 처음부터 다시 보여 준다. */
(function () {
  'use strict';
  var v = document.getElementById('heroVid'), b = document.getElementById('heroCtl');
  if (!v || !b) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, want = !calm, ended = false;
  function label() { b.textContent = ended && want ? '다시 보기' : (want ? '영상 멈춤' : '영상 재생'); b.setAttribute('aria-pressed', String(want)); }
  function play() { if (ended) { v.currentTime = 0; ended = false; } v.play().catch(function () {}); label(); }
  v.addEventListener('ended', function () { ended = true; label(); });
  b.addEventListener('click', function () {
    if (ended) { want = true; play(); return; }
    want = !want; if (want) play(); else { v.pause(); label(); }
  });
  label();
  new IntersectionObserver(function (en) {
    if (en[0].isIntersecting && want) play(); else v.pause();
  }, { threshold: 0.25 }).observe(v);
})();
