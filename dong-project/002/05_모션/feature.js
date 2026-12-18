// 수집의 마음 · 대사 번호는 02_음성/본편/lines.json을 따른다.
const parts=score.cues.filter(x=>x.i>=0),chapter=['','','수집은 타고난 본능일까','인간을 움직이는 네 가지 마음','도서관에서 온 부탁','책 속에 접혀 있던 지도','지도 한 장에 남은 이름','역사 속 수집가들','혼자 보기 아까워서','나의 수집 돌아보기']
const at=i=>i>=parts.length?score.total:!i?60:(parts[i].a+parts[i-1].b)/2
const accent='#f16c45',tea='#ffe9bc'
let shot,age,progress,index,sceneNo,prevShot=-1; const previous=document.createElement("canvas");previous.width=1600;previous.height=900;const pr=previous.getContext("2d")
function fillPage(a=.07){
 box(0,0,W,H,'#f3d8a2');c.save();c.globalAlpha=.72;c.drawImage(paper,0,0,600,665,0,0,W,H);c.restore()
 if(a){c.save();c.globalAlpha=a;c.drawImage(art.asia,0,0,1400,780,0,0,W,H);c.restore()}
}
function cover(key,zoom=1,x=.5,y=.5){
 const im=art[key],k=Math.max(W/im.width,H/im.height)*zoom
 c.drawImage(im,(W-im.width*k)*x,(H-im.height*k)*y,im.width*k,im.height*k)
}
function table(){cover('desk',1.08+progress*.04,.5,.49);box(0,0,W,H,'#03202252')}
function veil(rev=false){
 let g=c.createLinearGradient(rev?1600:0,0,rev?0:1600,0)
 g.addColorStop(0,'#05242bf7');g.addColorStop(.41,'#09282ddd');g.addColorStop(.89,'#08282a1a');box(0,0,W,H,g)
}
function edge(txt,x,y,sz,col,align='left',style='sans',max=1400){
 c.save();c.font=style==='serif'?sz+'px "AppleMyungjo",serif':'800 '+sz+'px "Apple SD Gothic Neo",sans-serif'
 let size=Math.min(sz,sz*max/Math.max(1,c.measureText(txt).width));type(txt,x,y,size,col,align,style);c.restore()
}
function enter(txt,x,y,sz,col,delay=0,align='left',style='serif',max=1320){
 const u=pop(shot+delay,.75)
 group(x,y+(1-u)*39,0,1,()=>edge(txt,0,0,sz,col,align,style,max),ease(shot+delay,.35))
}
function caption(txt,x,y,col=WHT,max=820){edge(txt,x,y,29,col,'center','sans',max)}
function tag(txt,x=100,y=210,col=R){
 c.save();c.font='800 32px "Apple SD Gothic Neo"';const w=c.measureText(txt).width+54;c.restore()
 group(x-16*(1-pop(shot)),y,0,1,()=>{box(0,-29,w,58,col);type(txt,26,0,32,WHT,'left','sans')},ease(shot,.28))
}
function note(a,b,d,k=''){
 tag(a,106,223)
 enter(b,101,373,88,WHT,.18,'left','serif',680)
 enter(d,101,493,90,G,.39,'left','serif',693)
 if(k)enter(k,108,627,33,tea,.62,'left','sans',673)
}
function photo(key,x,y,mw,mh,r=-.045,delay=0,border=13){
 const a=art[key],k=Math.min(mw/a.width,mh/a.height),w=a.width*k,h=a.height*k
 const q=pop(shot+delay,.85)
 group(x+(1-q)*52,y+92*(1-q),r-.055*(1-q),.976+.024*q+.02*progress,()=>{
 shadow(()=>box(-w/2-border,-h/2-border,w+2*border,h+2*border,WHT),24,13)
 c.drawImage(a,-w/2,-h/2,w,h)
 },ease(shot+delay,.32))
}
function exhibit(key,a,b,d,k='',maxh=629,maxw=685){
 table();note(a,b,d,k);photo(key,1176,441,maxw,maxh,.021-.056*progress)
}
function big(key,a,b,d,small=''){
 cover(key,1.06+.08*progress,.23+.42*progress,.5);veil();note(a,b,d,small)
}
function thematic(label,x,y,sub){
 fillPage(.055);c.save();c.globalAlpha=.14;cover('land',1.03,.7,.42);c.restore()
 group(790,0,0,1,()=>{enter(label,0,193,37,R,.04,'center','sans');enter(x,0,353,95,D,.2,'center');enter(y,0,493,106,R,.48,'center')
 trace('M-236 585 Q-77 568 238 585',shot+.93,.72,560,R,6)
 enter(sub,0,690,37,D,.88,'center','sans')})
}
function glyph(x,y,w,r){
 group(x,y,r,w/200,()=>{
 shadow(()=>{stroke('M-89 0 L-41 -77 L84 -56 L111 49 L48 112 L-73 92Z','#dee6d3',1)},8,10)
 const facet=(p,col)=>{c.fillStyle=col;c.fill(new Path2D(p));stroke(p,'#fff3cd',2)}
 facet('M-89 0 L-41 -77 L84 -56 L31 11Z','#f8f4d8')
 facet('M-89 0 L31 11 L48 112 L-73 92Z','#b0c4b9')
 facet('M31 11 L84 -56 L111 49 L48 112Z','#779899')
 for(let n=0;n<6;n++)stroke('M'+(-83+n*18)+' 9 l15 72','#e4efe273',2)
 })
}
function desert(){
 let sk=c.createLinearGradient(0,0,0,900);sk.addColorStop(0,'#1a6168');sk.addColorStop(.6,'#ffba64');sk.addColorStop(1,'#f09044');box(0,0,W,H,sk)
 circle(1140,274,142,'#ffd477')
 for(let j=0;j<4;j++){
 let p='M-100 990 '
 for(let x=-100;x<=1740;x+=36)p+='L'+x+' '+(387+j*115+52*Math.sin(x/218+.45*j+progress*.24)+32*Math.cos(x/129-2*j))
 c.fillStyle=['#bd6c3c','#c67c39','#8d432c','#452c24'][j];c.fill(new Path2D(p+' L1750 990Z'))
 }
 c.fillStyle='#172e2e';c.fill(new Path2D('M0 0H1270L1188 66 900 135 831 206 784 410 702 509 665 751 281 900H0Z'))
 c.save();c.globalAlpha=.125;cover('desk');c.restore()
 note('남아프리카 · 칼라하리 남부','약 10만 5천 년 전','바위그늘의 돌','방해석 결정  ·  상상도')
 for(let [i,x,y,w,r] of [[0,1000,668,150,-.29],[1,1310,644,220,.18],[2,1145,716,122,-.65]])glyph(x,y+1100*(1-pop(shot+.38+i*.21,.83)),w,r+progress*.08)
}
function tally(){
 table();tag('수집과 소유')
 enter('무엇이 이 물건을',100,354,86,WHT,.19)
 enter('소중하게 할까?',100,477,92,G,.53)
 const k=pop(shot+.51,1.22)
 for(let i=0;i<4;i++)obj(i,1070+234*(i%2),289+284*Math.floor(i/2)+490*(1-pop(shot+.18*i,.79)),i===3?252:168,(i%2?.08:-.09))
 trace('M950 646 C780 48 1502 -52 1468 430 S926 780 929 437',shot+1.33,1.05,2140,accent,5)
}
function minds(n){
 const labels=['나를 비추다','질서를 세우다','기억을 붙잡다','더 알고 싶다']
 table()
 for(let k=0;k<4;k++){
 const x=247+369*k, y=449+(1-pop(shot+k*.11,.81))*626
 const active=k===n
 group(x,y,(k-1.5)*.018,active?1.03:1,()=>{
 shadow(()=>box(-163,-254,326,508,active?WHT:'#183e3d'))
 type('0'+(k+1),0,-182,53,active?R:G)
 obj([0,2,1,3][k],0,-9+(active?Math.sin(age*1.3)*7:0),k===3?231:150,-.05)
 type(labels[k],0,176,42,active?D:WHT,'center','sans')
 if(active)trace('M-98 214 Q-19 205 101 215',shot+.73,.4,225,R,4)
 })
 }
}
function stampSet(){
 table();note('둘째','빈칸이 하나씩','채워질 때','흐트러진 주변에 질서를 세웁니다')
 group(1175,435,.052,1,()=>{
 shadow(()=>box(-330,-308,660,616,WHT))
 const a=art.cards
 for(let j=0;j<9;j++){
  let x=-307+j%3*208,y=-278+Math.floor(j/3)*188,q=j<3?1:pop(shot+.58+(j-3)*.88,.84)
  box(x,y,196,177,'#bb966e52')
  if(q){group(x,y+520*(1-q),.29*(1-q),1,()=>c.drawImage(a,j%3*466,Math.floor(j/3)*350,464,347,0,0,196,177))}
 }
 })
}
function library(){
 cover('store-shelf',1.06+.04*progress);box(0,0,W,H,'#061f26da')
 const old=index>=34,q=ease(at(34),.95)
 enter('하버드대학교 도서관',800,196,47,WHT,0,'center','sans')
 for(let k=0;k<80;k++){
  const x=288+(k%40)*26,y=627+Math.floor(k/40)*76
  group(x,y+88*(1-pop(shot+k*.012,.6)),0,1,()=>{box(0,0,18,60,k<5?G:WHT);box(0,10,18,3,D)},(k<5?1:1-q*.89)*ease(shot+k*.012,.42))
 }
 const count=old?Math.round(80000-75000*q):Math.round(80000*pop(shot+.12,1.4))
 type(count.toLocaleString('en-US')+'권',800,394,170,G,'center','sans')
 type(q>.5?'백 년이 넘은 책':'한국 관련 검색 결과',800,541,46,WHT)
}
function showBook(){
 table()
 const k=ease(at(40)-.25,1.51)
 group(0,0,0,1-k*.05,()=>{
  photo('errata',852,448,935,645,-.01)
 })
 group(799,443,-.015,1,()=>{
 const f=Math.cos(k*Math.PI)
 c.save();c.scale(Math.abs(f),1)
 if(f>0)c.drawImage(art.hamel,-376,-318,380,636)
 else c.drawImage(art['map-in-book'],-6,-319,390,638)
 c.restore()
 },1-ease(at(40)+1,.64))
 if(t>at(40)+.88)group(805,444,-.033,1,()=>fold(c,610,ease(at(40)+.97,1.48)),ease(at(40)+.88,.42))
}
function bookScene(){
 table();const old=index<37
 if(old)note('서양 고서 시장','한 권씩 찾아','목록을 채우다','미국과 유럽의 고서점을 다녔습니다')
 else note('1670  ·  파리','하멜 표류기','프랑스어판',index===38?'약 14.5 × 8.5 cm  ·  손바닥만 한 책':'표제지  ·  ABKC210620087')
 if(old)photo('duhalde-1735',1174,435,641,614,-.04)
 else photo('hamel',1160,445,530,683,-.02)
}
function mapWide(){
 table();group(492,460,-.04+.025*progress,1,()=>fold(c,610,pop(shot,1.45)))
 group(784,0,0,1,()=>note('18세기 중반','요동과 조선','지도 한 장','『여행 일반사』 수록'))
}
const cuts=[
 [0,()=>{table();enter('사람은 언제부터',105,325,84,WHT);enter('모으기 시작했을까?',101,462,94,G,.33);obj(2,1085,475+716*(1-pop(shot+.1)),229,-.12);obj(1,1338,428+670*(1-pop(shot+.46)),284,.18)}],
 [2,desert],[4,()=>{table();note('약 10만 5천 년 전','도구로 다듬지 않은','방해석 결정','Wilkins 외  ·  Nature, 2021')
 for(let i=0;i<6;i++){const a=i/6*6.28+.09*age;glyph(1159+Math.cos(a)*204,445+Math.sin(a)*210,138*pop(shot+i*.14),a*.26)}}],
 [6,()=>exhibit('james','1890  ·  심리학의 원리','윌리엄 제임스','소유 본능의 한 갈래','William James  ·  1842–1910')],
 [7,tally],[8,()=>{table();enter('타고난 성향',398,424,96,WHT,.11,'center');enter('살면서 든 습관',1207,424,90,G,.4,'center');trace('M 358 571 Q 744 735 1208 571',shot+.72,1.55,930,accent,6);obj(1,794,431+(1-pop(shot+.21))*617,204,-.04)}],
 [9,()=>thematic('수집의 본능','하나의 본능일까,','여러 마음일까?','본능과 습관은 서로 얽혀 있습니다.')],
 [11,()=>minds(0)],[13,()=>big('store-shelf','01   나를 비추는 마음','내가 가진 물건은','나를 닮아 있습니다','러셀 벨크  ·  1988')],
 [14,()=>{cover('store-shelf',1.07+.07*progress,.25+.3*progress,.31);strip('책장에는 어떤 사람이 보이나요?',805,696,736,-.015,shot+.23,D,43)}],
 [15,stampSet],[17,()=>exhibit('cards','02   질서를 세우는 마음','하나씩,','내가 정한 자리에','옛 그림엽서  ·  소장 자료')],
 [18,()=>exhibit('post','03   기억을 붙잡는 마음','어느 날 받은','엽서 한 장','기억을 꺼내는 단서가 됩니다.')],
 [19,()=>{table();photo('mountain',1173,339,625,391,.059);photo('seoul',1180,590,628,334,-.06,.49);note('발터 벤야민  ·  1931','수집가의 열정은','기억과 맞닿아 있다','「나의 서재를 풀어 놓으며」')}],
 [20,()=>big('pottery','기억의 단서','시간과 장소가','다시 살아납니다')],
 [21,()=>thematic('수집과 저장장애','많이 모으면','다 저장장애일까?','Nordsletten & Mataix-Cols  ·  2012')],
 [23,()=>minds(3)],[25,()=>big('shop','수집가의 이야기','내가 알고 싶었던','것은 무엇일까?')],
 [26,()=>{table();note('1997  ·  로스앤젤레스','처음에 저는','책을 팔았습니다','전공 서적을 인터넷으로 판매하던 시절');obj(3,1169,461+(1-pop(shot+.3))*712,602,.018)}],
 [28,()=>big('store-cabinet','외국 전공 서적','그때 한국에서','책값은 비쌌습니다')],
 [29,()=>{table();group(802,434,0.016,1,()=>{shadow(()=>sheet(-606,-292,1212,584));enter('국립중앙도서관의 부탁',0,-170,43,R,.1,'center','sans');enter('“한국 이야기가 나오는',0,-27,74,D,.58,'center');enter('서양 옛 책을 구할 수 있을까요?”',0,84,69,D,1.39,'center');trace('M-394 161 Q-36 145 382 164',shot+2.12,.86,830,R,5)})}],
 [31,()=>big('store-shelf','수집의 출발','어디서부터','찾아야 할까?')],
 [32,library],[35,bookScene],[37,bookScene],[39,showBook],
 [41,()=>big('map-in-book','다른 책에는','우리나라를 어떻게','그렸을까?')],
 [43,()=>exhibit('isles','탐험과 항해의 기록','먼저 펼쳐 본 건','책에 딸린 지도','라페루즈 항해도  ·  1797')],
 [44,()=>exhibit('korea','수집의 새 기준','우리나라가 그려진','책을 한 권씩','소장 지도  ·  AMAC230720127')],
 [45,()=>{table();obj(0,1060,453,326,-.09);obj(1,1288,554+450*(1-pop(shot+.5)),367,.21);note('호기심','한 가지를 보다','다른 세상으로','책에서 지도로 시선이 옮겨 갔습니다.')}],
 [47,()=>exhibit('voyage','1750  ·  파리 디도','여행 일반사','여러 사람의 여행기','Histoire générale des voyages',692)],[48,mapWide]
]
function playFeature(n){
 frame=n;t=n/30
 c.lineCap='round';c.lineJoin='round'
 index=Math.max(0,parts.findLastIndex(p=>at(p.i)<=t))
 const current=cuts.findLastIndex(v=>v[0]<=index),cur=cuts[current]
 shot=at(cur[0]);age=t-shot;progress=clamp(age/((cuts[current+1]?at(cuts[current+1][0]):score.total)-shot))
 sceneNo=parts[index].scene
 if(prevShot!==current&&age<.43&&prevShot===current-1)pr.drawImage(screen2d,0,0)
 prevShot=current
 c.save();cur[1]();c.restore()
 if(index<106){
 const label='0'+sceneNo+'    /    '+chapter[sceneNo]
 c.save();c.font='800 27px "Apple SD Gothic Neo"';const w=Math.ceil(c.measureText(label).width)+45;c.restore()
 box(54,41,w,55,'#092d31ef');box(54,41,6,55,G);type(label,78,69,27,WHT,'left','sans')
 }
 if(age<.43){
 let x=1-ease(shot,.43)
 if(!current){c.save();c.globalAlpha=x;ending();c.restore()}
 else {c.save();c.globalAlpha=x;c.drawImage(previous,0,0);c.restore()}
 }
 if(index===108)box(0,0,W,H,'rgba(3,22,26,'+ease(score.total-1.48,1.48)+')')
 return screen2d.toDataURL('image/jpeg',.935).split(',')[1]
}
window.paintFilm=playFeature
function readPlate(){
 // The cartouche, sea label and interior positions are registered on the 1150×1400 scan.
 const id=index,loc=(pt)=>({x:pt[0],y:pt[1],k:pt[2]})
 const places=[[49,573,700,.546],[50,301,1165,1.47],[51,302,1198,1.78],[53,302,1198,1.96],[55,968,645,1.00],[56,989,639,1.19],[58,706,849,1.97],[59,739,805,1.33],[60,573,700,.546]]
 const j=places.findLastIndex(p=>p[0]<=id),end=loc(places[j].slice(1)),beg=loc(places[Math.max(0,j-1)].slice(1)),q=ease(at(places[j][0]),1.27)
 const blend=(k)=>beg[k]+(end[k]-beg[k])*q
 table();veil(true);const k=blend('k'),x=blend('x'),y=blend('y')
 group(453,451,0,k,()=>{
    const w=1150,h=1400
    c.save();c.beginPath();c.rect(-420/k,-409/k,840/k,818/k);c.clip()
    c.drawImage(art.map,-x,-y,w,h)
    c.translate(-x,-y)
    if(id>=51&&id<55)trace('M 196 1229 Q 302 1238 413 1228',at(51)+.3,.84,240,R,3)
    if(id>=56&&id<58)trace('M 1014 937 Q 973 597 1015 334',at(56)+.1,1.32,670,R,5)
    c.restore()
 })
 let data=id<50?['요동과 조선','지도 한 장을','가까이서 봅니다','『여행 일반사』 수록 지도']:id<55?['왼쪽 아래  ·  지도 제목','ROYAUME DE','KAU-LI ou CORÉE','카우리(고려) 또는 코레 왕국']:id<58?['오른쪽  ·  동쪽 바다','MER DE','CORÉE','코레의 바다, 한국해']:id<59?['한반도 안쪽','경기와 평안','그리고 고을 이름','지도에 새겨진 지명들']:['18세기 중반','프랑스에서 바라본','우리나라','약 270년 전의 기록']
 const a=at([49,50,55,58,59].findLast(i=>i<=id))
 group(920,28*(1-pop(a)),0,1,()=>{
  tag(data[0],0,215)
  edge(data[1],0,371,77,WHT,'left','serif',639);edge(data[2],0,485,88,G,'left','serif',632)
  edge(data[3],2,632,39,tea,'left','sans',635)
 },ease(a,.44))
}
function times(){
 fillPage();enter('바다 이름의 변화',800,176,61,D,0,'center')
 trace('M 176 455 H 1427',shot+.2,1.25,1260,D,5)
 const active=t>at(62)+3.5
 for(const [x,a,b,v] of [[460,'1700년대','한국해',shot+.25],[1140,'1800년대','일본해',at(62)+3.5]]){
  group(x,454,0,pop(v,.85),()=>{circle(0,0,18,R);circle(0,0,8,WHT);type(a,0,-102,53,D,'center','sans');type(b,0,132,101,R)})
 }
 caption('프랑스와 영국에서 제작한 지도에 나타난 표기',800,733,D,1060)
}
function chronicle(){
 table();tag('조선의 수집 문화',104,183)
 const q=ease(at(70),.7)
 for(const [i,x,h,k,m,b] of [[0,431,'조선 전기','완물상지','玩物喪志','물건을 즐기다 뜻을 잃는다'],[1,1166,'조선 후기','격물치지','格物致知','사물을 살펴 앎을 넓힌다']]){
 group(x,480,.007,1,()=>{
 shadow(()=>box(-319,-202,638,433,i?tea:WHT))
 type(h,0,-134,36,R,'center','sans');type(k,0,-31,84,D);type(m,0,60,40,R);type(b,0,144,36,D,'center','sans')
 },i?q:1-.21*q)}
 trace('M737 457 L855 457 L823 432 M855 457 L823 482',at(70),.58,200,accent,7)
}
function album(){
 table()
 const spread=index>=73
 if(!spread){
 note('1727–1797','의관 김광국','그림을 모은 사람','조선과 중국, 일본, 그리고 서양의 자료까지')
 photo('city',1170,345,620,445,.06)
 photo('asia',1173,542,508,310,-.051,.51);caption('참고 도판  ·  소장 자료',1171,771,WHT,492)
 return
 }
 group(796,463,.007,1,()=>{
 shadow(()=>box(-660,-310,1320,620,D));sheet(-642,-296,642,592);sheet(0,-296,642,592)
 c.drawImage(art.land,288,0,900,848,34,-259,570,518)
 let k=ease(at(73)+1.4,1.13)
 type('『석농화원』',-320,-174,56,D);type('그림을 본 이의 글',-320,-63,45,R)
 if(k){for(let n=0;n<5;n++)stroke('M -540 '+(35+n*32)+' h '+(n===4?213:424), '#9d7f52',2,[455*k,460])}
 },ease(at(73),.42))
 caption('왼쪽에 화평, 오른쪽에 그림  ·  화첩 구성 예시',800,830,WHT,840)
}
function quote(){
 fillPage();c.save();c.globalAlpha=.14;cover('land',1.06);c.restore()
 tag('유한준  ·  『석농화원』 발문',104,203)
 const arr=['알면 진실로 아끼게 되고,','아끼면 진실을 보게 되고,','보면 안목이 길러지니,','헛되이 길러지는 것이 아니다.']
 arr.forEach((v,i)=>{let q=at(76)+[0,1.84,4,5.93][i];enter(v,788,319+109*i,i===2?80:67,i===2?R:D,q-shot,'center')})
}
function preserve(){
 table()
 const v=at(78)+4.9
 note('우리 문화유산을 지키는 일','기록으로,','또 수장고로')
 group(1147,295,-.02,1,()=>{
 shadow(()=>box(-336,-112,672,224,WHT));type('오세창  ·  『근역서화징』',0,-39,43,D,'center','sans')
 type('서화가 1,117명의 기록',0,44,50,R)
 },ease(at(78),.52))
 group(1147,591,.02,1,()=>{
 shadow(()=>box(-336,-112,672,224,WHT));type('전형필  ·  보화각',0,-39,43,D,'center','sans');type('1938년 서울에 세우다',0,44,50,R)
 },ease(v,.52))
}
function society(){
 table();tag('지도를 함께 읽는 자리',95,197)
 enter('유럽과 미국의',90,355,81,WHT,.13)
 enter('지도 수집가들',90,465,85,G,.28)
 photo('london',1169,404,690,494,.036)
 caption('2010년 런던 심포지엄  ·  사진 Christophe Klein',1165,716,WHT,730)
}
function periodical(){
 table()
 const x=ease(at(93),1.12)
 photo('no1_p03',1160-155*x,440,494,657,-.039)
 group(0,30*(1-x),0,1,()=>photo('no1_p10',1311,450,407,600,.054),x)
 tag('2014년 가을  ·  창간',100,197)
 enter('계간',98,343,66,WHT,.14)
 enter('『고지도』',70,472,123,G,.36)
 enter('THE OLD MAP',106,600,40,WHT,.6,'left','sans')
 enter('한글과 영어를 함께 싣다',109,687,35,tea,at(93)-shot,'left','sans')
}
function statement(){
 table();veil(true)
 photo('no1_p04',348,440,510,693,-.035)
 tag('창간 축사  ·  김기혁',698,186)
 enter('학회가 학자들과',692,326,66,WHT,.53)
 enter('함께하려는 시도였다면,',691,421,66,WHT,1.21)
 enter('이 잡지는 여러 사람과',690,552,68,G,at(96)-shot+.91)
 enter('함께하려는 출발입니다.',689,650,68,G,at(96)-shot+2.23)
 caption('한국고지도연구학회장  ·  축사 요지',1030,760,tea,710)
}
function review(){
 table()
 for(const [i,x,key,txt] of [[0,304,'hamel','책'],[1,801,'map','지도'],[2,1291,'no1_p03','잡지']]){
 const a=[shot,at(98)+.5,at(98)+2.4][i]
 group(x,422+(1-pop(a,.85))*655,0,1,()=>{
 photo(key,0,-31,405,493,(i-1)*.049);type(txt,0,293,62,G)
 },ease(a,.41))
 }
}
function reflection(q){
 fillPage(.055)
 obj(q?1:0,1288,465+(1-pop(shot+.22))*700,343,.14)
 tag('생각해 볼 질문   0'+(q+1),111,202)
 enter(q?'찾던 물건 옆에서':'지금 아끼는 물건을',104,374,87,D,.13)
 enter(q?'뜻밖에 눈에 들어온 것은?':'모으기 전에는',104,499,83,R,.32)
 if(!q)enter('무엇을 모으셨나요?',104,624,81,R,.51)
}
function exercise(){
 table();note('오늘 해 볼 일','세 줄로 적는','나의 수집 이야기','각 줄에 물건 하나씩을 붙여 보세요.')
 group(1148,447,.036,1,()=>{
 shadow(()=>box(-333,-302,666,604,WHT))
 for(let i=0;i<3;i++){
  const y=-177+i*178
  type('0'+(i+1),-279,y,35,R,'left','sans')
  edge(['처음 모은 것','그 옆에서 발견한 것','지금 아끼는 것'][i],-201,y,35,D,'left','sans',336)
  trace('M-268 '+(y+56)+' h525',shot+.18+i*.77,.98,546,D,2)
  const k=pop(at(105)+.15+i*.63,.66);if(k>.01)obj([2,0,1][i],206,y-14,111*k,.092*i-.1)
 }
 })
}
function goodbye(){
 cover('land',1.08+.04*progress,.23,.5);let light=c.createLinearGradient(0,0,0,479);light.addColorStop(0,'#ffe7b5de');light.addColorStop(.7,'#ffe7b5a8');light.addColorStop(1,'#ffe7b500');box(0,0,1600,480,light)
 const a=ease(at(107),.81)
 group(0,0,0,1,()=>{type('여러분은 무엇을',800,171,73,D);type('수집하고 계십니까?',800,274,95,R)},1-a)
 group(0,0,0,1,()=>{type('수집의 마음',800,167,112,D);type('함께해 주셔서 고맙습니다',800,287,53,R,'center','sans')},a)
 obj(3,582,754,449,.04);obj(1,971,731,251,.15);obj(2,1155,783,145,-.13)
}
cuts.push(
 [49,readPlate],[61,times],
 [63,()=>exhibit('vaugondy-1778','지도에 남은 이름','제작자는 어떤','이름을 알았을까?','보공디의 지도  ·  1778')],
 [64,()=>exhibit('map','옛 지도 속 바다 이름','한국해','MER DE CORÉE','18세기 중반  ·  프랑스 지도')],
 [65,()=>big('map-in-book','책 속에 딸려 온 종이 한 장','다른 지도에서는','뭐라고 적었을까?')],
 [67,()=>thematic('수집의 시작','책을 하다가','지도까지','알고 싶은 마음이 다음 수집으로 이어졌습니다.')],
 [68,()=>big('land','역사 속 수집가들','갖고 싶은 마음이','지키고 싶은 마음으로')],
 [69,chronicle],[71,album],[73,album],[75,quote],[77,preserve],
 [79,()=>thematic('수집의 이유','갖고 싶어서, 알고 싶어서,','그리고 지키고 싶어서','한 사람 안에도 여러 마음이 겹쳐 있습니다.')],
 [80,()=>big('store-maps','혼자 보기 아까워서','좋은 것을 만나면','보여 주고 싶습니다')],
 [82,society],[84,()=>big('store-cabinet','우리나라에서는','서양 옛 지도를','어디서 만날 수 있을까?')],
 [86,()=>exhibit('asia','3년 동안','지도가 있는','곳이라면 어디든','박물관  ·  도서관  ·  전시회  ·  화랑')],
 [88,()=>exhibit('no1_p44','소장 자료를 나누다','전시를 열고','사람들을 만나다','계간 『고지도』 창간호  ·  세계고지도협회 소개')],
 [90,()=>big('store-shelf','연구자에게 열어 둔 책장','책장을 넘겨 보고','사진도 찍고','논문에 쓸 수 있으면 좋겠다고 생각했습니다.')],
 [92,periodical],[94,()=>exhibit('conference','2014년 10월  ·  서울','국제지도수집가협회','국제 학술대회','국립중앙도서관에서 나흘 동안',464,488)],
 [95,statement],[97,review],
 [99,()=>big('shop','다시 돌아보니','부끄러움에서','호기심과 나눔으로')],
 [101,()=>thematic('나의 수집 돌아보기','잠시, 내 물건 하나를','떠올려 보세요.','두 가지 질문을 드립니다.')],
 [102,()=>reflection(0)],[103,()=>reflection(1)],[104,exercise],[106,goodbye])
