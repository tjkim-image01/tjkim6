const insa=new URLSearchParams(location.search).has('insa');
const screen2d=document.querySelector('canvas'),c=screen2d.getContext('2d',{alpha:false,willReadFrequently:true});
const W=1600,H=900,P='#ffe5ac',G='#ffbb4a',D='#102f34',R='#b83620',WHT='#fff2ce',ink='#102a31';
const art={},rects=[[105,51,416,548],[692,22,475,580],[76,668,472,548],[630,700,610,496]];
let t,frame,fold,paper;
const clamp=x=>Math.max(0,Math.min(1,x)),s=x=>{x=clamp(x);return x*x*(3-2*x)},ease=(a,d)=>s((t-a)/d),pop=(a,d=.52)=>1-(1-clamp((t-a)/d))**4,between=(a,b,d)=>ease(a,d)*(1-ease(b-d,d));
function group(x,y,r,k,f,alpha=1){if(alpha<=0||k<=0)return;c.save();c.translate(x,y);c.rotate(r);c.scale(k,k);c.globalAlpha*=clamp(alpha);f();c.restore()}
function circle(x,y,r,fill,width=0){c.beginPath();c.arc(x,y,r,0,Math.PI*2);paint(fill,width)}
function paint(color,width){if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}}
function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function stroke(path,col,width,dash){c.save();if(dash)c.setLineDash(dash);c.strokeStyle=col;c.lineWidth=width;c.stroke(new Path2D(path));c.restore()}
function trace(path,start,duration,len,color,width){const n=ease(start,duration);if(n)stroke(path,color,width,[len*n,len])}
function shadow(f,blur=20,y=12){c.save();c.shadowColor='#07191ec0';c.shadowBlur=blur;c.shadowOffsetY=y;f();c.restore()}
function type(txt,x,y,size,col=WHT,align='center',style='serif'){
 c.save();c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
 c.font=style==='serif'?size+'px "AppleMyungjo",serif':'800 '+size+'px "Apple SD Gothic Neo",sans-serif';
 if(style==='serif'){c.strokeStyle=col;c.lineWidth=size*.033;c.strokeText(txt,x,y)}
 c.fillStyle=col;c.fillText(txt,x,y);c.restore();
}
function line(a,txt,x,y,size,col=WHT,align='center',style='serif'){
 let k=pop(a,.64);group(x,y+(1-k)*40,0,1,()=>type(txt,0,0,size,col,align,style),ease(a,.31))
}
function obj(i,x,y,w,r=0){let [a,b,u,v]=rects[i],h=w*v/u;group(x,y,r,1,()=>shadow(()=>c.drawImage(art.objects,a,b,u,v,-w/2,-h/2,w,h)))}
function bg(name,x,y,z){c.drawImage(art[name],x-800*z,y-450*z,1600*z,900*z)}
function strip(text,x,y,w,r,a,col=R,size=41){const k=pop(a);group(x-48*(1-k),y,r,1,()=>{
 shadow(()=>box(-w/2,-size*.92,w,size*1.84,col),8,6);type(text,0,2,size,WHT,'center','sans')},ease(a,.18))}
function texture(){
 const p=document.createElement('canvas');p.width=600;p.height=840;
 const q=p.getContext('2d');q.fillStyle='#ffe6b6';q.fillRect(0,0,600,840);q.globalAlpha=.37;q.drawImage(art.land,30,22,400,265,0,0,600,840);return p
}
function cel(x,y,w,h,cx,cy){
 const p=document.createElement('canvas');p.width=w;p.height=h;
 const q=p.getContext('2d');q.drawImage(art.talk,x,y,w,h,0,0,w,h);q.globalCompositeOperation='destination-in';
 q.translate(w/2,h/2);q.scale(w/2,h/2);let g=q.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'white');g.addColorStop(.76,'white');g.addColorStop(1,'transparent');q.fillStyle=g;q.fillRect(-1,-1,2,2);
 return (op,aspect=1)=>{c.save();c.globalAlpha*=op;c.drawImage(p,cx-w/2,cy-h/2*aspect,w,h*aspect);c.restore()}
}
const ready=Promise.all((insa?'insa insa-talk desk shop land objects map':'host hands talk desk shop land reader objects map').split(' ').map(async n=>{
 const i=new Image();i.src='../03_원화/'+n+(n==='map'?'.jpg':'.png');await i.decode();art[n]=i;
})).then(()=>{paper=texture();fold=foldingMap(art.map);
 if(insa){
  art.talk=art['insa-talk'];
  art.lid1=cel(346,563,222,115,457,620);
  art.lid2=cel(676,557,217,112,784,613);
  art.mouth=cel(451,865,349,141,626,935);
  return
 }
 art.lid1=cel(478,331,129,92,541,373);art.lid2=cel(671,320,118,87,728,362);
 art.mouth=cel(536,498,229,106,652,548);
});
const gestures=[[.64,2.97,0],[11.16,13.03,0],[14.36,16.64,1],[22.58,24.65,1],[27.08,29.08,0],[38.65,41.09,1],[45.27,47.62,0],[55.68,58.52,0]];
function insadong(){
 if(frame>=900)return;
 const opacity=1-ease(29.47,.53);
 // Single composite fade keeps the mouth, gold backing and frame together.
 const bx=1204,by=504;
 if(opacity<1)blend.getContext('2d').drawImage(screen2d,bx,by,375,375,0,0,375,375);
 const blink=Math.max(...[3.29,6.9,9.38,13.29,16.91,20.3,24.71,28.93].map(a=>between(a,a+.18,.063)));
 const j=jaw[frame];
 group(1391,691,0,1,()=>{
   shadow(()=>circle(0,0,164,ink),15,5);circle(0,0,159,WHT);circle(0,0,151,ink);circle(0,0,148,G);c.clip();
   c.save();c.globalAlpha=.36;c.drawImage(art.land,24,10,321,255,-150,-150,300,300);c.restore();
   group(0,-136,0,.237,()=>{
    c.translate(-627,0);c.drawImage(art.insa,0,0);
    if(blink){art.lid1(blink);art.lid2(blink)}
    if(j)art.mouth(clamp(4*j),.52+.48*j)
   })
 });
 if(opacity<1){c.save();c.globalAlpha=1-opacity;c.drawImage(blend,0,0,375,375,bx,by,375,375);c.restore()}
}
function host(){
 if(insa)return insadong();
 let nod=0,tilt=0;
 for(const a of [2.36,5.3,8.21,12.08,15.25,18.31,22.15,23.85,27.61,30.98,34.58,37.72,39.73,42,46.38,50.2,54.56,56.26,58.9]){
   nod+=5*between(a-.25,a+.45,.29);tilt+=.025*between(a-.42,a+.72,.46)
 }
 const blink=Math.max(...[3.29,6.9,9.38,13.29,16.91,20.3,24.71,29.34,31.81,35.73,38.53,43.29,47.97,51.86,55.26,59.45].map(a=>between(a,a+.19,.065)));
 const j=jaw[frame];
 group(1391,691,0,1,()=>{
  shadow(()=>circle(0,0,164,ink),16,6);circle(0,0,159,WHT);circle(0,0,151,ink);circle(0,0,148,G);c.clip();
  c.save();c.globalAlpha=.28;c.drawImage(art.land,24,10,321,255,-150,-150,300,300);c.restore();
  for(let i=0;i<36;i++)group(0,0,i*Math.PI/18,1,()=>box(-.9,-150,1.8,38,'#fff2c252'));
  group(3+3*Math.sin(t*1.72),148+nod+1.9*Math.cos(t*3.16),.018*Math.sin(t*1.35)-tilt,.313,()=>{
    c.translate(-655,-891);c.drawImage(art.host,0,0);
    if(blink){art.lid1(blink);art.lid2(blink)}
    if(j)art.mouth(clamp(j*4),.45+.55*j);
  });
  for(const [a,b,point] of gestures){
   const n=between(a,b,.44);if(!n)continue;
   const beat=3*Math.sin((t-a)*7);
   group(point?-72:-78,(point?176:157)+(1-n)*116+beat,(1-n)*.80+(point?-.28:.174)+.042*Math.sin((t-a)*5),point?.242:.249,()=>{
    if(point)c.drawImage(art.hands,399,0,320,724,-149,-710,320,724);
    else {c.scale(-1,1);c.drawImage(art.hands,1340,0,540,724,-159,-702,540,724)}
   });
  }
 })
}
function reader(x,y,size,r){
 group(x,y,r,size,()=>shadow(()=>c.drawImage(art.reader,-713,-1100),20,7))
}
function bookLabel(x,y,r,word,a){
 const k=pop(a,.28);
 group(x,y,r,1+.7*(1-k),()=>{
 c.strokeStyle=R;c.lineWidth=7;c.strokeRect(-184,-69,368,138);c.lineWidth=2;c.strokeRect(-173,-58,346,116);
 type(word,0,5,72,R,'center','sans')
 },ease(a,.16))
}
function desk(){bg('desk',789+14*Math.cos(t*.36),451,1.08+.021*Math.sin(.46*t));box(0,0,W,H,'#051f2432')}
function opening(){
 desk();
 const q=ease(4.39,.83),end=ease(9.31,.55),entrance=pop(-.4,1.1);
 group(0,-330*q,0,1,()=>{
  trace('M -30 715 C 288 466 261 843 520 737 S 836 491 946 674 S 1090 850 1240 708',.1,1.65,1730,'#ec6842',5);
  line(-.26,'무엇을',705,182,84,G);
  line(1.24,'수집하시나요?',700,308,121);
  trace('M 362 390 Q 650 365 1018 388',1.65,.65,690,G,4)
 },1-q);
 obj(2,329-490*(1-entrance)-635*q,588+95*(1-entrance),222,-.19-.41*(1-entrance)-q*.6);
 const right=pop(.65,.92);
 obj(1,993+780*(1-right)+865*q,568,245,.26+q+.87*(1-right));
 group(-520*end,0,0,1,()=>{
 line(5.34,'눈앞에 두고도',123,344,79,WHT,'left');
 line(7.36,'몰라본 우리 책',119,473,96,G,'left');
 trace('M 490 549 Q 651 532 724 549',7.62,.55,270,'#ed6944',6)
 },1-end);
 let u=pop(-.37,1.18);
 obj(0,646+381*q-275*end,605+475*(1-u)-191*q+46*end,249+191*q+75*end,.093-.175*q+.35*(1-u)+.082*end);
}
function shop(bgOnly=false){
 let u=clamp((t-9.3)/4.6);
 bg('shop',862-130*u,477,1.18-.078*u);
 if(bgOnly)return;let k=pop(10.82,.81);
 group(883,474+866*(1-k),-.11+.04*k,.82+.18*k,()=>{
 obj(0,0,0,421);
 group(0,0,0,1,()=>strip('“한국 책입니다”',-36,110,492,.018,11.36,R,55),1-ease(12.94,.36))
 })
}
function sheet(x,y,w,h){
 c.drawImage(paper,x,y,w,h);
 c.strokeStyle='#905022';c.lineWidth=2;c.strokeRect(x+30,y+31,w-60,h-62);
 c.lineWidth=1;c.strokeRect(x+37,y+38,w-74,h-76);
}
function clue(){
 desk();const enter=ease(12.98,.52);if(enter<1)group(0,0,0,1,()=>shop(true),1-enter);
 const pct=ease(13.36,.99),r=1-2*pct;
 const zoom=1+.045*ease(14,5.5);
 group(685+425*(1-pct)-25*(1-enter),448+11*(1-enter),-.027-.043*(1-enter),zoom*(.826+.174*enter),()=>{
  const margin=487;
  shadow(()=>box(-margin-11,-332,margin+15,664,ink));sheet(-margin,-321,margin,642);
  group(-244,0,0,1,()=>{
    line(14.06,'중국 황제의',0,-166,47,D,'center','sans');
    line(14.91,'연호',0,-35,122,R);
    line(15.3,'年  號',0,74,39,R);
    trace('M-144 129 Q0 121 144 129',15.39,.41,320,R,4)
    line(15.55,'해를 세는 데 쓰던 이름',0,188,34,D,'center','sans')
  });
  if(r<0){
   c.save();c.scale(-r,1);
   shadow(()=>box(0,-332,margin+11,664,ink));sheet(0,-321,margin,642);
   const turn=ease(21.78,.59);
   const book=pop(14.25,.62);
   group(242,22*(1-book),-.07,.83+.17*book,()=>obj(0,0,0,251),ease(14.25,.34)*(1-ease(16.89,.44)));
   group(241,0,0,1,()=>{
    line(17.28,'내가 짐작한 건',0,-162,40,D,'center','sans');
    bookLabel(0,2,-.095,'중국 책?',17.92);
    trace('M-131 152 Q-14 141 118 157',18.27,.38,300,D,3)
   },1-turn);
   const k=ease(21.4,.89);
   if(k){c.save();c.beginPath();c.rect(487*(1-k),-321,k*487,642);c.clip();shadow(()=>sheet(487*(1-k),-321,487,642),15,0);c.restore()}
   group(243,0,0,1,()=>{
    line(22.16,'고서상이 알아본 건',0,-162,40,D,'center','sans');
    bookLabel(0,0,-.075,'한국 책',22.94);
    trace('M-52 150 l34 34 77 -78',23.5,.39,170,R,7)
   },turn);
   c.restore()
  }else if(r>0){
   c.save();c.scale(r,1);obj(0,-246,0,512);if(enter<1)group(-246,0,0,1.21,()=>strip('“한국 책입니다”',-36,110,492,.018,11.36,R,55),1-ease(12.94,.36));c.restore()
  }
  let g=c.createLinearGradient(-53,0,57,0);g.addColorStop(0,'#64280000');g.addColorStop(.47,'#64300058');g.addColorStop(.54,'#64300043');g.addColorStop(1,'#64280000');box(-53,-321,110,642,g)
 });
}
function landscape(){
 let k=clamp((t-24.35)/6.6);
 bg('land',746+64*k,456,1.09-.06*k);
 line(25,'우리 옛 책에도',90,117,80,D,'left');
 line(26.59,'중국 연호를 썼습니다',85,235,91,D,'left');
 trace('M 91 301 Q 248 285 495 299',27,.62,423,R,8);
 const f=pop(25.48,1.22);
 obj(0,398-743*(1-f),717+52*(1-k),447,-.182-.29*(1-f));
}
function memory(){
 const insa=new URLSearchParams(location.search).has("insa")||location.pathname.endsWith("intro.html");
 const h=ease(33.2,1.4),z=pop(30.48,1.1);
 bg('shop',673+37*h,468,1.25+.052*h);
 let g=c.createLinearGradient(0,0,1160,0);g.addColorStop(0,'#071f24e0');g.addColorStop(.59,'#0f232abd');g.addColorStop(1,'#10232900');box(0,0,1180,900,g);
 if(insa){
  obj(3,1158+91*(1-z),681+407*(1-z),546,-.034);
  obj(0,1135+457*(1-z),393-40*h+483*(1-z),405,.078+.045*h);
  trace('M 864 281 l-63 -23 M 888 224 l-51 -56 M 932 183 l-14 -72',33.94,.48,220,G,12);
 }else reader(978+180*(1-z),978+25*h+2*Math.sin(3*t),.823+.018*h,-.041*h);
 line(31,'우리 책을',91,337,80,P,'left');
 line(32.18,'나보다 더 잘',90,456,90,WHT,'left');
 line(33,'알아보다니…',90,579,90,WHT,'left');
 if(!insa)trace('M 588 287 l-44 -27 M 648 230 l-26 -60 M 717 191 l-3 -58',34,.32,200,G,10)
}
function archive(){
 desk();
 const k=pop(36.31,1.05),f=ease(36.51,1.62),z=ease(38.19,5.8);
 group(428,452+760*(1-k),-.07+.041*z,1+.037*z,()=>{
   shadow(()=>fold(c,599,f),14,12);
   trace('M195 -172 C 98 -278 5 -126 -21 56 C -54 314 193 318 226 114 C 254 -78 161 -198 93 -174',39.84,1.66,1440,R,6)
 });
 shadeRight();
 group(775,0,0,1,()=>{
  strip('수집의 시작',146,239,273,-.028,36.75,R,38);
  line(38.56,'고려와 조선의',0,386,87,G,'left');
  line(40.24,'흔적을 찾아서',0,500,87,WHT,'left');
  line(41.24,'〈요동과 조선 지도〉 18세기 중반',-8,640,30,P,'left','sans')
 })
}
function shadeRight(){
 c.save();c.translate(1140,396);c.scale(1.42,1);
 let g=c.createRadialGradient(0,0,96,0,0,455);g.addColorStop(0,'#08252bba');g.addColorStop(1,'#08252b00');box(-460,-460,920,920,g);c.restore();
}
function question(){
 desk();shadeRight();
 let next=ease(48,.65),x=pop(44.2,.9);
 obj(2,309-825*(1-x)-783*next,455,391,-.157-.28*next);
 obj(1,304-741*(1-next),423,403,.18+.38*(1-next));
 group(572,-130*next,0,1,()=>{
  line(45.03,'처음엔',0,325,93,G,'left');
  line(46,'왜 모았나요?',-4,468,114,WHT,'left');
  trace('M 576 558 Q 732 539 877 553',46.23,.54,338,'#f47a4a',5)
 },1-next);
 line(48.52,'지금도',575,325,93,G,'left');
 line(49.32,'같은 이유인가요?',570,467,101,WHT,'left');
 trace('M 579 549 Q 817 531 1005 545',49.56,.55,465,'#f47a4a',5)
}
function ending(){
 const k=pop(52.32,1.46);
 bg('land',796,473,1.08+.018*ease(52,8));
 line(52.59,'우리는 왜 모을까',105,91,56,D,'left','sans');
 line(53.98,'수집의',91,242,169,D,'left');
 line(55.75,'마음',600,242,169,R,'left');
 trace('M 608 348 Q 724 333 919 346',56.14,.72,360,R,8);
 obj(3,373-876*(1-k),738,585,.01);
 let j=pop(53.41,.91);
 obj(1,759,734+472*(1-j),267,.16-.54*(1-j));
 let f=pop(54.21,.9);
 obj(2,1001+772*(1-f),728,201,.15+.56*(1-f))
}
const scenes=[[0,opening],[9.34,shop],[12.98,clue],[24.43,landscape],[30.41,memory],[35.98,archive],[44.01,question],[52.06,ending]];
const blend=document.createElement("canvas");blend.width=W;blend.height=H;
function render(n){
 frame=n;t=n/30;
 c.imageSmoothingQuality='medium';c.lineCap='round';c.lineJoin='round';
 const i=scenes.findLastIndex(([a])=>t>=a);
 const [a,current]=scenes[i];let k=ease(a,.59);
 if(i===2){current()}else if(i&&k<1&&[4,6].includes(i)){
   scenes[i-1][1]();blend.getContext("2d").drawImage(screen2d,0,0);current();c.save();c.globalAlpha=1-k;c.drawImage(blend,0,0);c.restore()
 }else if(i&&k<1&&[3,7].includes(i)){
   scenes[i-1][1]();c.save();const radius=k*1485;
   circle(1086,183,radius+10,R);circle(1086,183,radius+6,P);circle(1086,183,radius,ink);c.clip();current();c.restore()
 }else if(i&&k<1){
  scenes[i-1][1]();
  const edge=-197+1996*k;c.save();c.beginPath();
  c.moveTo(-2,0);c.lineTo(edge+90,0);c.lineTo(edge-90,900);c.lineTo(-2,900);c.clip();current();c.restore();
  stroke('M '+(edge+90)+' 0 L '+(edge-90)+' 900',P,32);
  stroke('M '+(edge+110)+' 0 L '+(edge-70)+' 900',R,9)
 }else current();
 host();return screen2d.toDataURL('image/jpeg',.949).split(',')[1]
}
