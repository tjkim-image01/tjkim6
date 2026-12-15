// 이 열람판은 두 장면을 합성해 전환 시간을 가늠한다. 실물 사진은 다시 그리지 않는다.
const stage = document.querySelector('.stage');
if (stage) {
  const control = stage.querySelector('input');
  const play = stage.querySelector('button');
  const photo = stage.querySelector('.real');
  let request, playing = false;
  const show = value => {
    control.value = value;
    photo.style.opacity = value / 100;
  };
  const pause = () => {
    cancelAnimationFrame(request);
    playing = false;
    play.textContent = control.valueAsNumber === 100 ? '다시 재생' : '전환 재생';
  };
  function run() {
    if (playing) return pause();
    if (control.valueAsNumber === 100) show(0);
    playing = true;
    play.textContent = '잠시 멈춤';
    const start = performance.now() - control.valueAsNumber * 40;
    function tick(now) {
      const value = Math.min(100, Math.max(0, (now - start) / 40));
      show(value);
      if (value < 100) request = requestAnimationFrame(tick);
      else pause();
    }
    request = requestAnimationFrame(tick);
  }
  const watch = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      watch.disconnect();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) run();
    }
  }, {threshold:0.45});
  watch.observe(stage);
  play.onclick = () => { watch.disconnect(); run(); };
  control.oninput = () => { watch.disconnect(); pause(); show(control.valueAsNumber); };

}

const button = document.querySelector('.tools button');
if (button) {
  const [back, front] = document.querySelectorAll('.paper img');
  const link = document.querySelector('.tools a');
  const label = document.querySelector('.object figcaption small');
  const reverse = label.textContent;
  button.onclick = () => {
    const showFront = front.hidden;
    front.hidden = !showFront;
    back.hidden = showFront;
    button.setAttribute('aria-pressed', String(showFront));
    button.textContent = showFront ? '뒷면 보기' : '배 그림으로 돌리기';
    link.href = (showFront ? front : back).src;
    label.textContent = showFront ? 'R.M.S. TITANIC · 엽서 앞면' : reverse;
  };
}
