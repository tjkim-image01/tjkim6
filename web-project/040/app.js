/* 040 회사 홈페이지 · 아이덴티티판 — 샘플 v0.1 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // 머리글: 첫 화면을 지나면 밝은 바탕으로, 모바일 메뉴
  function wireHeader() {
    var hd = $('#hd'), btn = $('#navBtn'), hero = $('.hero');
    function onScroll() { hd.classList.toggle('hd--solid', window.scrollY > hero.offsetHeight * 0.6); }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    function setOpen(open) {
      hd.classList.toggle('hd--open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    }
    btn.addEventListener('click', function () { setOpen(!hd.classList.contains('hd--open')); });
    $$('#nav a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    // 아래로 펼치는 메뉴: 고르고 나면 접는다 (마우스가 나가면 다시 열 수 있게)
    var grps = $$('.hd__grp', hd);
    function shut(g) { g.classList.add('is-shut'); if (g.contains(document.activeElement)) document.activeElement.blur(); }
    grps.forEach(function (g) {
      $$('a', g).forEach(function (a) { a.addEventListener('click', function () { shut(g); }); });
      g.addEventListener('mouseleave', function () { g.classList.remove('is-shut'); });
      g.addEventListener('mouseenter', function () { g.classList.remove('is-shut'); });
      g.addEventListener('focusin', function () { g.classList.remove('is-shut'); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setOpen(false); grps.forEach(function (g) { if (g.matches(':hover') || g.contains(document.activeElement)) shut(g); }); } });
  }

  // 걸어온 길: 옆으로 넘기는 여섯 장
  function wirePath() {
    var track = $('#pathTrack'), steps = $$('.step', track), tabs = $$('#pathSteps button');
    var prev = $('#pathPrev'), next = $('#pathNext'), cur = 0, lock = 0;
    function leftOf(i) { return steps[i].offsetLeft - steps[0].offsetLeft; }   // i 번째 장을 맨 앞에 놓는 위치
    var api = window.TJPath = { pinned: null, set: function (i) { if (i !== cur) { cur = i; mark(); } } };
    function go(i) {
      i = Math.max(0, Math.min(steps.length - 1, i));
      if (api.pinned) { api.pinned(i); return; }   // 화면 고정 모드(motion.js)에서는 페이지 스크롤로 넘긴다
      cur = i; mark();
      lock = Date.now() + 700; setTimeout(sync, 760);   // 넘어가는 동안에는 위치 계산이 끼어들지 않게
      track.scrollTo({ left: leftOf(i) });
    }
    function sync() {
      if (Date.now() < lock || api.pinned) return;
      var best = 0, d = Infinity;
      steps.forEach(function (s, i) { var x = Math.abs(leftOf(i) - track.scrollLeft); if (x < d) { d = x; best = i; } });
      if (track.scrollLeft + track.clientWidth > track.scrollWidth - 4) best = steps.length - 1;
      cur = best; mark();
    }
    function mark() {
      tabs.forEach(function (t, i) { if (i === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      steps.forEach(function (st, i) { st.classList.toggle('is-on', i === cur); });
      prev.disabled = cur === 0; next.disabled = cur === steps.length - 1;
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { go(+t.dataset.go); }); });
    prev.addEventListener('click', function () { go(cur - 1); });
    next.addEventListener('click', function () { go(cur + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    });
    var tk = false; track.addEventListener('scroll', function () { if (tk) return; tk = true; requestAnimationFrame(function () { tk = false; sync(); }); }, { passive: true });
    window.addEventListener('resize', sync); sync();
  }

  // 주소 복사 · 문의 (시안: 보내지 않음)
  function wireMisc() {
    var b = $('#copyAddr');
    b.addEventListener('click', function () {
      var text = '서울 서대문구 증가로 12 연희우체국 2층';
      var done = function () { b.textContent = '복사했습니다'; setTimeout(function () { b.textContent = '주소 복사'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
    });
    var f = $('#askForm');
    if (f.hasAttribute('data-customer-form')) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.name.value.trim()) { f.name.focus(); return; }
      if (!f.contact.value.trim()) { f.contact.focus(); return; }
      $('#askDone').hidden = false;
    });
  }

  // 스크롤하면 나타나기
  function wireReveal() {
    var els = $$('.rv');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(function (e) { e.classList.add('rv--in'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('rv--in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  function wireWorkRecords() {
    const work = document.getElementById('work');
    const photos = work.querySelector('.meeting-photos');
    photos.querySelectorAll('img').forEach(image => {
      function removeUnavailablePhoto() {
        image.closest('figure').remove();
        if (!photos.childElementCount) photos.remove();
      }
      if (image.complete) {
        if (!image.naturalWidth) removeUnavailablePhoto();
      } else {
        image.addEventListener('error', removeUnavailablePhoto, { once: true });
      }
    });
    const controls = Array.from(work.querySelectorAll('[data-record]'));
    const panels = Array.from(work.querySelectorAll('.work-record'));
    const chart = work.querySelector('.delivery-chart');
    const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) chart.classList.add('is-visible');
    }, {threshold:0.25});
    controls.forEach(button => button.addEventListener('click', () => {
      const active = button.getAttribute('aria-expanded') === 'false' ? button.dataset.record : '';
      controls.forEach(other => other.setAttribute('aria-expanded', String(other.dataset.record === active)));
      panels.forEach(panel => { panel.hidden = panel.id !== active; });
      if (observer) observer.unobserve(chart);
      chart.classList.remove('is-visible');
      if (active === 'deliveries') {
        if (observer) observer.observe(chart);
        else chart.classList.add('is-visible');
      }
    }));
  }

  wireHeader(); wirePath(); wireMisc(); wireReveal(); wireWorkRecords();
})();
