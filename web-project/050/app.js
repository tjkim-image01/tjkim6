'use strict';
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
const $ = s => document.querySelector(s);
const icon = name => `<svg aria-hidden="true"><use href="assets/icons.svg#${name}"/></svg>`;
const base = '../048/assets/';
const guide = '../044/media/';
const maps = [
  [1638, 'AMKW150428565', '일본 신도', '혼디우스와 얀소니우스', '왼쪽 위 분홍색 섬을 보세요. 섬 안의 라틴어 문장은 이 땅이 섬인지 대륙의 일부인지 아직 모른다고 밝힙니다.', 'iaponia-korea-island'],
  [1652, 'AM20130215018', '일본 지도', '얀손', '왼쪽의 길쭉한 땅에 ‘CORAI INSVLA’라고 새겼습니다. 북쪽 끝을 따라가면 조선과 대륙 사이로 가느다란 바닷길이 보입니다.'],
  [1655, 'AMKC191109099', '산둥성 지도', '블라우와 마르티니', '오른쪽 끝에 그려진 조선은 북쪽에서 대륙과 이어집니다. ‘COREA PEN INSVLA’라는 글자에도 반도라는 뜻이 담겼습니다.'],
  [1737, 'AMAC241101147', '조선왕국전도', '장바티스트 부르기뇽 당빌', '유럽에서 발행한 지도 한 장을 오롯이 조선에 할애했습니다. 산줄기 사이로 고을 이름을 따라가면 경기도를 적은 ‘King-ki’가 보입니다.'],
  [1748, 'AMAC231105138', '요동과 조선 지도', '자크 니콜라 벨랭', '아래쪽 경도 눈금이 두 줄입니다. 베이징과 페르섬, 서로 다른 곳에서 시작한 두 기준을 한 장에 실었습니다. 연도는 소장 기록을 따랐습니다.'],
  [1760, 'AM1503020035U', '아시아 지도', '장비에', '오른쪽 위 안내문에는 이 지도의 축척이 위치에 따라 달라진다고 쓰였습니다. 제작자가 독자에게 5도 간격의 위도선을 읽는 법까지 알려줍니다.', 'janvier-asie-1760'],
  [1764, 'AMAC230720127', '조선 왕국 지도', '자크 니콜라 벨랭', '서해 한가운데 방위표를 새기고 북쪽 끝에 백합 문양을 넣었습니다. 종이 가장자리에는 동판을 눌러 찍은 흔적이 남았습니다. 연도는 소장 기록을 따랐습니다.', 'bellin-royaume-coree'],
  [1785, 'AMKC240517047', '조선팔도지도', '하야시 시헤이 원도 · 필사본', '붓으로 그린 산줄기와 강 사이에 고을을 채웠습니다. 지도에 적힌 때는 1785년 가을입니다. 이 지도를 손으로 베낀 시기는 알려지지 않았습니다.'],
  [1794, 'AMAC260620041', '일본제국과 조선왕국', '로리와 휘틀', '런던에서 펴낸 이 지도에서 조선 팔도는 서로 다른 색으로 구분됩니다. 조선과 일본 사이 바다에는 ‘COREAN SEA’가 가로로 길게 새겨졌습니다.'],
  [1797, 'AM20130628194', '제주와 울릉도 항해도', '라페루즈 항해 지도첩 제45도', '맨 위의 켈파르트는 제주, 가운데 오른쪽의 다줄레는 울릉도입니다. 섬 옆 타원에 항해자들이 바다에서 위치를 잰 날짜와 관측값이 적혀 있습니다.', 'laperouse-quelpaert-dagelet'],
  [1945, 'AMKC240425043', '한국 지도', '워싱턴 발행', '한반도 오른편의 바다에 ‘EASTERN SEA’를 적고 그 아래 괄호 안에 ‘SEA OF JAPAN’을 함께 실었습니다. 두 이름을 어떤 순서와 크기로 적었는지 살펴보세요.'],
  [1950, 'AM201407110170', '우리나라의 고적', '손그림 지도', '궁궐과 성문, 사찰이 그림으로 들어간 지도입니다. 오른쪽 위 범례의 작은 부호를 익히면 고적과 명승지 사이에서 붉은 동그라미로 표시한 도시를 찾을 수 있습니다.']
].map(([year, n, t, m, story, audio]) => {
  const fromGuide = [1760,1764,1797].includes(year);
  const photo = fromGuide ? guide+'items/'+audio+'/p1.jpg' : base+'m/'+year+'.webp';
  return {year, n, t, m, story, audio, photo, g:Math.ceil(year/100),
    y:year+'년'+([1652,1950].includes(year)?' 무렵':year===1785?' 표기':''),
    src:fromGuide ? photo : base+'m/'+year+'-z.webp'};
});
const work = year => maps.find(w => w.year === year);
const archive = maps.concat(window.DRAWER.map(w=>({...w, photo:base+'s/'+w.n+'-t.webp', src:base+'s/'+w.n+'.webp'})))
  .sort((a,b)=>parseInt(a.y)-parseInt(b.y));
$('#count').textContent=archive.length;

// Exhibition plates: [year, x%, y%, naturalWidth, naturalHeight, calloutDir, label, note]
const slides = [
  [1652, 16.1, 57.5, 2182, 1821, 'right',  'CORAI INSVLA',     '섬으로 그려진 조선'],
  [1737, 79.0, 34.0, 1913, 3000, 'left',   'ROYAUME DE CORÉE', '한 장을 채운 조선왕국전도'],
  [1794, 44.5, 29.5, 1843, 1279, 'bottom', 'COREAN SEA',       '조선과 일본 사이 바다'],
  [1785, 38.5, 55.5, 2046, 3000, 'right',  '朝鮮王城',          '네모난 도성과 팔도']
];
const platesHost = $('#plates'), caption = $('#caption'), stageId = $('#stageId');
const plateEls = slides.map(([year, x, y, nw, nh, dir, label, note], i) => {
  const w = work(year);
  const el = document.createElement('div');
  el.className = 'plate';
  el.style.setProperty('--ar', (nw / nh).toFixed(4));
  el.style.setProperty('--x', x + '%');
  el.style.setProperty('--y', y + '%');
  const priority = i === 0 ? 'fetchpriority="high"' : 'fetchpriority="low" loading="lazy"';
  el.innerHTML = `<button type="button" class="map-box" aria-label="${w.t} 크게 보기">
    <span class="map-media"><img src="${w.src}" alt="${w.y} ${w.t}" width="${nw}" height="${nh}" ${priority}></span>
    <span class="pin" data-dir="${dir}" aria-hidden="true">
      <span class="pin-dot"></span>
      <span class="pin-tag"><strong>${label}</strong><small>${note}</small></span>
    </span>
  </button>`;
  el.querySelector('.map-box').onclick = () => openWork(w);
  platesHost.append(el);
  return el;
});
let slide = 0;
function showSlide(index) {
  slide = (index + slides.length) % slides.length;
  const [year] = slides[slide], w = work(year);
  plateEls.forEach((el, i) => {
    const active = i === slide;
    el.classList.toggle('is-active', active);
    el.ariaHidden = String(!active);
    el.querySelector('.map-box').tabIndex = active ? 0 : -1;
  });
  stageId.textContent = w.n;
  $('#current').textContent = String(slide + 1).padStart(2, '0');
  $('.line').style.setProperty('--step', slide);
  $('#caption span').innerHTML = `<b>${w.y}</b>　${year === 1737 ? '당빌' : w.m.split(' 원도')[0]} · ${w.t}`;
  caption.onclick = () => openWork(w);
}
const toggleAuto = $('#toggleAuto'), stage = $('.stage');
let autoPlaying = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let pausedByUi = false, autoTimer = null;
function syncAutoUi() {
  toggleAuto.innerHTML = icon(autoPlaying ? 'Pause' : 'Play');
  toggleAuto.ariaLabel = autoPlaying ? '자동 넘김 일시 정지' : '자동 넘김 시작';
}
function stopTimer() {
  if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
}
function restartTimer() {
  stopTimer();
  if (!autoPlaying || pausedByUi || document.hidden || ($('#viewer') && $('#viewer').open)) return;
  autoTimer = setInterval(() => showSlide(slide + 1), 2000);
}
$('#prev').onclick = () => { showSlide(slide - 1); restartTimer(); };
$('#next').onclick = () => { showSlide(slide + 1); restartTimer(); };
toggleAuto.onclick = () => { autoPlaying = !autoPlaying; syncAutoUi(); restartTimer(); };
stage.onmouseenter = () => { pausedByUi = true; stopTimer(); };
stage.onmouseleave = () => { pausedByUi = false; restartTimer(); };
document.addEventListener('visibilitychange', restartTimer);
showSlide(0);
syncAutoUi();
restartTimer();

function card(w,featured=false){
  const el=document.createElement('button');
  el.className='card';
  el.innerHTML=`<span class="thumb"><img src="${w.photo}" alt="" loading="lazy"><span class="round">${icon('MagnifyingGlassPlus')}</span></span>
  <span class="date">${w.y}</span><strong>${w.t}</strong><span class="maker">${w.m}</span>
  ${featured?'<span class="summary">'+w.story+'</span>':''}`;
  el.onclick=()=>openWork(w);
  return el;
}
for(const [year] of slides.slice().sort((a,b)=>a[0]-b[0])) $('#picks').append(card(work(year),true));

const player=$('audio'), songs=maps.filter(w=>w.audio);
const tracks=songs.map((w,i)=>{
  const el=document.createElement('button');
  el.innerHTML=`<span>${w.year}</span>${['조선은 왜 섬으로 그려졌을까','지도 한쪽에 적어 둔 축척의 한계','서해 한가운데 새긴 방위표','항해자가 바라본 제주와 울릉도'][i]}<i></i>`;
  el.onclick=()=>{
    $('#soundStatus').textContent='';
    if(w!==selected) selectTrack(w);
    if(player.paused) player.play().catch(err=>{if(err.name!=='AbortError') $('#soundStatus').textContent='해설을 재생하지 못했습니다. 다시 선택해 주세요.';});
    else player.pause();
  };
  $('#tracks').append(el);
  return el;
});
let selected;
function trackState(){
  tracks.forEach((el,i)=>{
    const active=songs[i]===selected, playing=active&&!player.paused;
    el.ariaCurrent=String(active);
    el.querySelector('i').innerHTML=icon(playing?'Pause':'Play');
    el.ariaLabel=el.textContent+(playing?' 일시 정지':' 듣기');
  });
}
function selectTrack(w){
  selected=w;
  player.src=guide+'audio/ko/'+w.audio+'.mp3';
  $('#recordArt img').src=w.photo;
  $('#recordArt img').alt=w.t;
  $('#recordArt').onclick=()=>openWork(w);
  $('#soundStatus').textContent='';
  trackState();
}
player.onplay=player.onpause=trackState;
selectTrack(songs[0]);

let century=0, filtered=[], shown=0;
const eras=document.querySelectorAll('#centuries button');
const search=$('.search input');
const clean=s=>s.normalize().toLowerCase().replace(/\s+/g,'');
function filter(g){
  century=g;
  eras.forEach((b,i)=>{b.ariaPressed=String(i===0?!g:g===16+i);});
  const q=clean(search.value);
  filtered=archive.filter(w=>(!g||w.g===g)&&clean([w.y,w.m,w.n,w.t,w.story].join(' ')).includes(q));
  $('#results').textContent=filtered.length+'점';
  $('#empty').hidden=!!filtered.length;
  $('#gallery').replaceChildren();
  shown=0;
  more();
}
function more(){
  const portion=filtered.slice(shown,shown+8);
  const cards=portion.map(w=>card(w));
  $('#gallery').append(...cards);
  if(shown && cards.length) cards[0].focus({preventScroll:true});
  shown+=portion.length;
  $('#more').hidden=shown>=filtered.length;
}
eras.forEach((b,i)=>b.onclick=()=>filter(i?16+i:0));
search.oninput=()=>filter(century);
$('#more').onclick=more;
$('#empty button').onclick=()=>{search.value=''; filter(0); search.focus();};
filter(0);

// Fit coordinates are measured before the scale transform. Panning is bounded by the actual image.
const viewer=$('#viewer'), canvas=$('#canvas'), large=$('#large');
let z=1, tx=0, ty=0;
function draw(){
  const x=Math.max(0,(large.clientWidth*z-canvas.clientWidth)/2);
  const y=Math.max(0,(large.clientHeight*z-canvas.clientHeight)/2);
  tx=clamp(tx,-x,x); ty=clamp(ty,-y,y);
  large.style.transform=`translate(${tx}px,${ty}px) scale(${z})`;
  $('#reset').textContent=Math.round(z*100)+'%';
  $('#out').disabled=z===1;
  $('#in').disabled=z===8;
  canvas.classList.toggle('zoomed',z>1);
}
function zoom(value,x=0,y=0){
  const next=clamp(value,1,8);
  tx=x+(tx-x)*next/z; ty=y+(ty-y)*next/z;
  z=next; draw();
}
function openWork(w){
  $('#workTitle').textContent=w.t;
  $('#byline').textContent=[w.y,w.m].filter(Boolean).join('　·　');
  $('#detail').textContent=w.story||'';
  $('#inventory').textContent='소장 번호　'+w.n;
  $('#ask').href='mailto:tjkim@tmecca.com?subject='+encodeURIComponent(`[옛 지도 문의] ${w.t} · ${w.n}`)+'&body='+encodeURIComponent(`${w.y} ${w.t} (${w.n})에 대해 문의드립니다.\n`);
  $('#loading').textContent='지도를 불러오는 중입니다.';
  large.hidden=true;
  large.onload=()=>{large.hidden=false;$('#loading').textContent='';draw();};
  large.onerror=()=>{$('#loading').textContent='사진을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.';};
  large.alt=w.t; large.src=w.src;
  stopTimer();
  viewer.showModal();
  zoom(1);
}
$('#close').onclick=()=>viewer.close();
$('#out').onclick=()=>zoom(z/1.5);
$('#in').onclick=()=>zoom(z*1.5);
$('#reset').onclick=()=>zoom(1);
new ResizeObserver(draw).observe(canvas);
const points=new Map();
function point(e){
  const r=canvas.getBoundingClientRect();
  return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2];
}
canvas.onwheel=e=>{e.preventDefault();zoom(z*Math.exp(-e.deltaY*.002),...point(e));};
canvas.ondblclick=e=>zoom(z===1?2.5:1,...point(e));
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  points.set(e.pointerId,point(e));
};
canvas.onlostpointercapture=e=>points.delete(e.pointerId);
viewer.onclose=()=>{points.clear();restartTimer();};
canvas.onpointermove=e=>{
  const prev=points.get(e.pointerId);
  if(!prev)return;
  const now=point(e);
  points.set(e.pointerId,now);
  if(points.size===2){
    const other=[...points.values()].find(p=>p!==now);
    const dist=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);
    zoom(z*dist(now)/Math.max(dist(prev),1),...other);
  }else{
    tx+=now[0]-prev[0];ty+=now[1]-prev[1];draw();
  }
};
viewer.onkeydown=e=>{
  const keys={ArrowUp:[0,50],ArrowDown:[0,-50],ArrowLeft:[50,0],ArrowRight:[-50,0]};
  if(keys[e.key]){e.preventDefault();tx+=keys[e.key][0];ty+=keys[e.key][1];draw();}
  if(e.key==='+'||e.key==='=')zoom(z*1.5);
  if(e.key==='-')zoom(z/1.5);
  if(e.key==='0')zoom(1);
};
