// Original artwork and amplitude cues. No arm layers in the approved version.
const seoul=new Image(); seoul.src='../03_원화/기록/seoul.jpg';
const introReady=Promise.all([ready,seoul.decode()]);
const initialHost=host, initialQuestion=question;
gestures.length=0;
host=function(){
 if(t>=30)return;
 if(t<29.47)return initialHost();
 let q=blend.getContext('2d');
 q.drawImage(screen2d,0,0);initialHost();
 c.save();c.globalAlpha=ease(29.47,.53);c.drawImage(blend,0,0);c.restore();
};
question=function(){
 if(t>48.7)return initialQuestion();
 desk();shadeRight();
 let q=ease(48,.65),u=pop(44.16,.9);
 group(417-973*q,450+727*(1-u),-.041+.018*ease(44.4,3.4),1+.027*ease(44.5,3.1),()=>{
  shadow(()=>box(-355,-228,710,456,WHT));
  c.drawImage(seoul,-342,-215,684,350);
  type('서울 근교의 마을  ·  1904년 입체사진',0,180,30,D,'center','sans')
 });
 obj(1,304-741*(1-q),423,403,.18+.38*(1-q));
 group(845,-130*q,0,1,()=>{
  line(45.03,'처음엔',0,325,93,G,'left');
  line(46,'왜 모았나요?',-4,468,110,WHT,'left');
  trace('M 0 558 Q 132 539 307 553',46.23,.54,338,'#f47a4a',5)
 },1-q);
 line(48.52,'지금도',575,325,93,G,'left');
}
scenes[6][1]=question
