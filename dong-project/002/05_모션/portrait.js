// Vertical composition. The translated map is read from the original plate.
function vb(key,x=.5,y=.5,z=1){
 const a=art[key],scale=Math.max(720/a.width,1280/a.height)*z
 c.drawImage(a,(720-a.width*scale)*x,(1280-a.height*scale)*y,a.width*scale,a.height*scale)
}
function dimV(alpha=.65){
 let g=c.createLinearGradient(0,0,0,1280);g.addColorStop(0,'rgba(4,27,27,'+alpha+')');g.addColorStop(.6,'#041b1b0c');g.addColorStop(1,'#081e25e8');box(0,0,720,1280,g)
}
function vPhoto(key,x,y,w,r){
 const a=art[key],h=w*a.height/a.width
 group(x,y,r,1,()=>{shadow(()=>box(-w/2-10,-h/2-10,w+20,h+20,WHT));c.drawImage(a,-w/2,-h/2,w,h)})
}
function movieV(){
 if(t<5.54){
  vb('desk',.39,.52,1.06+.012*t);dimV(.34)
  obj(2,109+12*t,605,149,-.2);obj(1,580,585+14*t,169,.24)
  obj(0,358,567+28*Math.sin(.61*t),309,-.14+.023*t)
  line(-.4,'눈앞에 두고도',360,167,59,WHT)
  line(-.21,'몰라본 우리 책',360,263,83,G)
  trace('M 138 331 Q 352 315 570 331',.06,.7,490,'#ef724f',5)
 }else if(t<9.15){
  vb('shop',.50+.072*(t-5.54),.5,1.12);dimV(.81)
  line(5.59,'유럽의 고서상',360,183,62)
  group(360,527+(1-pop(5.62,.87))*460,-.083,1,()=>{
   obj(0,0,0,330);strip('“한국 책입니다”',0,28,430,-.02,6.63,R,45)
  })
 }else if(t<18.68){
  vb('desk');dimV()
  const k=ease(14.95,.45)
  group(360,457,-.028,1,()=>{shadow(()=>sheet(-292,-310,584,620));type('중국 황제의',0,-195,42,D,'center','sans')
   type('연호',0,-69,105,R);type('年   號',0,25,32,D)
   if(t>12.08)group(0,159,-.095,1+.66*(1-pop(12.09,.42)),()=>bookLabel(0,0,0,'중국 책?',12.1),1-k)
   if(k>0)group(0,159,.038,1+.5*(1-pop(14.99,.54)),()=>bookLabel(0,0,0,'한국 책',14.97),k)
  })
 }else if(t<25.37){
  vb('land',.27+.042*(t-18.68),.62,1.06)
  line(18.76,'제대로 좀',360,145,57,D)
  line(19.17,'배워야겠다',360,238,86,R)
  trace('M 168 304 Q 339 290 564 300',19.59,.69,460,R,5)
  obj(3,355,980+(1-pop(20,.9))*600,542,.043)
 }else if(t<32.74){
  vb('desk',.48);dimV()
  line(25.51,'책장을 넘기다',360,157,67)
  let a=ease(28.1,.83)
  vPhoto('errata',358-813*a,486,609,-.06)
  group(360+750*(1-a),490,.07,1,()=>{vPhoto('map-in-book',0,0,504,0)})
  obj(1,138,1043-17*Math.cos(t),195,-.32)
  line(28.58,'접혀 있던 지도 한 장',460,1024,37,G,'center','sans')
 }else if(t<39.26){
  vb('shop',.32+.02*(t-32));box(0,0,720,1280,'#082320bf')
  vPhoto('voyage',357,470,.0+440+(t-32.74)*5,-.044)
  line(33,'『여행 일반사』',360,959,70,WHT);line(33.4,'1750  ·  파리',360,1055,37,G,'center','sans')
 }else if(t<52.36){
  vb('desk');dimV()
  const a=ease(44.8,1.8),f=ease(39.22,1.35)
  group(360,470,-.025+.025*a,1,()=>{
   const z=1.02+.045*ease(40,5)+1.20*a
   c.save();c.scale(z,z);c.translate(-226*a,50*a)
   fold(c,635,f)
   c.restore()
  })
  if(t<45.18){line(39.6,'요동과 조선',360,975,68,WHT);line(39.84,'18세기 중반',360,1063,39,G,'center','sans')}
  else{
   trace('M 388 106 Q 353 428 408 719',46.2,1.06,704,R,6)
   group(360,969,0,1,()=>{shadow(()=>box(-283,-72,566,159,D));type('MER DE CORÉE',0,-20,54,G);type('코레의 바다, 한국해',0,44,37,WHT,'center','sans')},ease(47.6,.42))
  }
 }else{
  vb('land',.54,.53);obj(3,339,1021+(1-pop(52.43,.73))*463,486,.04)
  line(52.42,'책에서',360,139,77,D);line(52.84,'지도로',360,246,105,R)
  trace('M 191 316 Q 355 303 524 316',53.21,.59,453,R,6)
  strip('수집의 마음',360,633,298,-.024,54.74,D,39)
 }
 box(0,0,720,1280,'rgba(4,20,24,'+ease(56.22,.76)+')')
}
window.paintFilm=n=>{frame=n;t=n/30;c.lineCap='round';c.lineJoin='round';movieV();return screen2d.toDataURL('image/jpeg',.951).split(',')[1]}
