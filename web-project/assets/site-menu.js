/* 서브 사이트 공통 상단 메뉴의 동작.
   좁은 화면에서 메뉴 단추로 펼치고 접기, 하위 메뉴를 고른 뒤 펼침 판 닫기.
   화면을 나중에 그리는 사이트(025)에서도 되도록 문서 전체에서 한 번만 듣는다. */
(function () {
  'use strict';
  if (window.__tjSiteMenu) return;
  window.__tjSiteMenu = true;

  function rootOf(el) { return el.closest('header') || document.body; }
  function setOpen(root, open) {
    root.classList.toggle('tjm-open', open);
    // 펼친 메뉴가 화면 아래로 넘치지 않게 머리 부분 아래 남은 높이만 쓴다
    var nav = root.querySelector('.tjm');
    if (nav) nav.style.maxHeight = open ? Math.max(200, window.innerHeight - root.getBoundingClientRect().bottom) + 'px' : '';
    var btn = root.querySelector('.tjm-btn');
    if (!btn) return;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  function closeAll(except) {
    Array.prototype.forEach.call(document.querySelectorAll('.tjm-open'), function (r) {
      if (!except || !r.contains(except)) setOpen(r, false);
    });
  }
  function shut(grp) {
    grp.classList.add('is-shut');
    if (grp.contains(document.activeElement)) document.activeElement.blur();
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest('.tjm-btn');
    if (btn) { var r = rootOf(btn); setOpen(r, !r.classList.contains('tjm-open')); return; }
    var a = t.closest('.tjm a');
    if (a) {
      setOpen(rootOf(a), false);
      var grp = a.closest('.tjm-sub') && a.closest('.tjm-grp');
      if (grp) shut(grp);
      return;
    }
    closeAll(t);
  });

  // 고른 뒤 닫아 둔 하위 메뉴는 마우스가 나갔다 오거나 다시 글쇠로 들어오면 풀린다
  function reopen(e) {
    var t = e.target;
    if (!t || !t.classList) return;
    var grp = t.classList.contains('tjm-grp') ? t : (e.type === 'focusin' && t.closest ? t.closest('.tjm-grp') : null);
    if (grp) grp.classList.remove('is-shut');
  }
  document.addEventListener('mouseleave', reopen, true);
  document.addEventListener('mouseenter', reopen, true);
  document.addEventListener('focusin', reopen);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeAll();
    var a = document.activeElement;
    var grp = a && a.closest && a.closest('.tjm-grp');
    if (grp) shut(grp);
  });
})();
