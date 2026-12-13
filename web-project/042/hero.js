/* 042 첫 화면 영상: 단추 없이 계속 반복한다. 화면에 보일 때만 재생한다.
   움직임을 줄이도록 설정한 사람에게는 재생하지 않고 첫 장면 그림만 보여 준다. */
(function () {
  'use strict';
  var v = document.getElementById('heroVid');
  if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  new IntersectionObserver(function (en) {
    if (en[0].isIntersecting) v.play().catch(function () {}); else v.pause();
  }, { threshold: 0.25 }).observe(v);
})();
