/* 소장품 사진 주소 도우미 (모든 샘플 페이지 공용).
   1) ../assets/photos/<id>.jpg  — 미리 받아 둔 썸네일 (photos/index.js 의 TJ_LOCAL_PHOTOS 에 있을 때)
   2) 구글 드라이브 사진 (lh3.googleusercontent.com) — 2026-12-12 확인: 로그인 없이도 보인다 (드라이브가 링크 공유 상태인 듯)
      실패하면 drive.google.com/thumbnail 주소로 한 번 더 시도한다
   사진이 안 뜨면 img 에 class "is-missing" 을 붙이고 onMissing(img) 을 부른다.
   쓰는 법:
     <script src="../assets/photos/index.js"></script>   (없어도 됨)
     <script src="../assets/photo.js"></script>
     img.src = TJPhoto.src(id, 800); TJPhoto.guard(img);
     또는 TJPhoto.tag(id, {w:600, alt:'...', cls:'...'}) → '<img ...>' 문자열 */
(function () {
  var local = new Set(window.TJ_LOCAL_PHOTOS || []);
  var base = (document.currentScript && document.currentScript.src || '').replace(/photo\.js(\?.*)?$/, '');

  // 배치 점검 모드: 주소에 ?photos=demo 를 붙이면 드라이브 대신 영인본 지도 16장을 돌려 쓴다 (사진 자리 확인용, 내용은 맞지 않음)
  var demo = /[?&]photos=demo\b/.test(location.search);
  var DEMO = ['01-coree-purple', '06-orbis-terrarum', '07-japan-korea-1794', '09-coronelli', '03-coree-red', '08-sinarum-imperium',
    '10-iaponia-regnum', '16-doseongdo', '11-regno-della-china', '12-cassini', '13-ortelius-japan', '14-ptolemy-1', '05-kingdom-of-korea', '15-ptolemy-2', 'book2'];
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  function src(id, w) {
    w = w || 480;
    if (demo) return base + 'img/' + DEMO[hash(id) % DEMO.length] + '.jpg';
    if (local.has(id)) return base + 'photos/' + id + '.jpg';
    return 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(id) + '=w' + w;
  }
  function fallback(id, w) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + (w || 480); }

  function guard(img, onMissing) {
    img.addEventListener('error', function handler() {
      var id = img.dataset.pid, w = +img.dataset.w || 480;
      if (id && !img.dataset.tried) { img.dataset.tried = '1'; img.src = fallback(id, w); return; }
      img.removeEventListener('error', handler);
      img.classList.add('is-missing');
      (onMissing || TJPhoto.onMissing)(img);
    });
    return img;
  }

  function tag(id, o) {
    o = o || {};
    var w = o.w || 480;
    return '<img src="' + src(id, w) + '" data-pid="' + id + '" data-w="' + w + '" alt="' + (o.alt || '').replace(/"/g, '&quot;') +
      '" loading="' + (o.eager ? 'eager' : 'lazy') + '" decoding="async"' + (o.cls ? ' class="' + o.cls + '"' : '') +
      ' referrerpolicy="no-referrer" onerror="TJPhoto._err(this)">';
  }

  function _err(img) {
    var id = img.dataset.pid, w = +img.dataset.w || 480;
    if (id && !img.dataset.tried && !local.has(id)) { img.dataset.tried = '1'; img.src = fallback(id, w); return; }
    img.onerror = null;
    img.classList.add('is-missing');
    TJPhoto.onMissing(img);
  }

  window.TJPhoto = {
    src: src, guard: guard, tag: tag, _err: _err,
    isLocal: function (id) { return local.has(id); },
    demo: demo,
    localCount: local.size,
    onMissing: function () {}   // 페이지에서 바꿔 끼운다 (예: 글자 카드로 바꾸기)
  };
})();
