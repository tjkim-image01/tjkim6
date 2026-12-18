"""TJ Kim Collection 1-02. Run after voice.py, or use --proof for storyboards."""
import sys, json, functools, subprocess as sp, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageFont, ImageFilter, ImageEnhance
import cv2, numpy as np
root=Path(__file__).resolve().parents[1]
audio=root/'02_음성/본편'
out=root/'07_완성'
items=root.parents[1]/'web-project/025/data/items'
assets=root/'03_원화'
archive=root.parent/'002/03_원화/기록'
W,H,fps=1600,900,24
cv2.setNumThreads(4)
source={'album':items/'APKC210925669/labels.jpg','city':items/'APKC210925669/postcards.jpg',
 'front':items/'APKC230615122O/a.jpg','back':items/'APKC230615122O/b.jpg',
 'book':items/'ABAC170420061/cover.jpg','page':items/'ABAC170420061/title.jpg',
 'poster':assets/'표지.png','shelf':archive/'store-shelf.webp','maps':archive/'store-maps.webp',
 'cabinet':archive/'store-cabinet.webp','journal':archive/'no1_p03.jpg','mapbook':archive/'map-in-book.webp'}
details={}
def rect(src,**kw):
 for name,box in kw.items(): details[name]=(src,box)
rect('album',left=(80,30,616,837),train=(190,50,521,341),face=(298,107,451,265),
     hand=(198,234,340,332),side=(195,136,418,330),group=(843,69,1214,587),
     men=(846,238,1209,511),smile=(1030,319,1188,482),white=(816,696,1013,790),
     right=(755,31,1304,810),road=(211,368,504,830),path=(220,382,485,724),
     roofs=(226,407,411,561),people=(304,428,480,551),pink=(249,704,427,828),
     turn=(326,461,477,624),ground=(271,502,484,723))
rect('front',env=(34,631,292,1025),pen=(41,641,283,714),print=(110,676,283,970),
     ships=(248,123,1003,376),ship=(252,129,621,372),deck=(628,132,995,369),
     planes=(761,379,1135,625),sea=(1009,129,1374,370))
rect('back',carte=(3,4,246,380),card=(248,129,625,379),header=(301,141,576,214),
     backs=(251,128,1007,380),blank=(253,179,620,372))
rect('city',seoul=(102,28,668,853),school=(124,39,585,366),gov=(323,352,651,853),
     gate=(144,70,345,210),buildings=(260,68,564,332))
rect('page',stamp=(560,22,880,182))
artnames='platform lane family camera scribe archive letter shoes'.split()
for i,name in enumerate(artnames):
 key='기억' if i<4 else '기록'
 source[key]=assets/(key+'.png')
 x=i%2*836; y=i%4//2*470
 rect(key,**{name:(x+6,y+6,x+830,y+464)})
@functools.lru_cache(32)
def plate(key):
 if key in details:
  src,box=details[key]; im=plate(src).crop(box)
  if key=='carte': im=im.transpose(Image.Transpose.ROTATE_270)
  return im
 return Image.open(source[key]).convert('RGB')
# Cue, plate, small caption, lettering, visual treatment.
shots=[]
def S(i,key,cap='',words='',mode='mount'):
 shots.append((i,key,cap,words,mode))
S(-2,'poster',mode='full')
S(-1,'camera',mode='logo')
S(0,'train')
S(2,'side')
S(3,'hand','사진 왼쪽 아래','손이 하나 더\n있어요.')
S(5,'train')
S(6,'side','기차 문에 걸린 손','누구의 손이었을까')
S(7,'train')
S(8,'mapbook','지난 이야기','책에서 만난\n옛 지도')
S(9,'maps',mode='full')
S(10,'shelf',mode='full')
S(11,'journal')
S(12,'train')
S(13,'face','인류의 기억과 기록','사진 속 이 사람,\n누구세요?')
S(14,'album')
S(15,'group')
S(16,'men')
S(17,'smile')
S(18,'right')
S(19,'white')
S(21,'white','단기로 읽어 보면','4283년')
S(22,'white','4283 − 2333','서기 1950년')
S(23,'group','사진 아래의 숫자','촬영한 해일까?')
S(25,'right')
S(27,'men')
S(28,'camera',mode='full')
S(29,'family','사진에 쓴 한마디','우리 엄마', 'shade')
S(31,'family','한 세대가 지나고','누구 엄마예요?', 'shade')
S(32,'left')
S(33,'path')
S(34,'roofs')
S(35,'people')
S(36,'path','매일 걷던 사람에게는','누구네 집인지\n보이는 길')
S(37,'road')
S(38,'pink','분홍색 쪽지','이문동 뚝방\n1968년')
S(40,'path')
S(42,'turn','찾고 싶은 사진 한 장','반대쪽에서\n바라본 이 길')
S(44,'people')
S(45,'ground')
S(46,'road','이문동 뚝방','서로 마주 보는\n두 장의 사진')
S(47,'left')
S(48,'train','기차 사진도','이문동, 1968년?')
S(49,'road')
S(50,'album')
S(52,'cabinet',mode='full')
S(53,'front')
S(55,'ships')
S(56,'deck')
S(57,'planes')
S(58,'env')
S(59,'print','봉투의 푸른 활자','1915년 12월\n도쿄만')
S(60,'sea','여러 배를 모아 사열하는 행사','관함식')
S(61,'ships')
S(62,'ship','그해 겨울','왜 배를 모았을까')
S(63,'env')
S(64,'pen')
S(66,'pen','Coronation','즉위식')
S(67,'deck')
S(68,'sea','가나가와현립 역사박물관에서','기록을 더듬어')
S(69,'ship','다이쇼 천황 즉위 기념 관함식','1915년 12월 4일')
S(70,'env','봉투에서 찾은 단서','12월에서\n12월 4일로')
S(71,'front')
S(72,'back')
S(73,'card')
S(74,'back')
S(76,'carte','왼쪽 위 한 장','CARTE POSTALE')
S(78,'backs')
S(79,'header','여덟 장에만 있는 글자','STRAITS\nSETTLEMENTS')
S(80,'card','싱가포르 · 페낭 · 믈라카','해협식민지')
S(82,'ship','앞면','일본 도쿄만')
S(83,'header','뒷면','동남아시아의 지명')
S(84,'card')
S(85,'blank','엽서의 뒷면','소인은 어디에?')
S(86,'carte','한 장과 여덟 장','왜 다를까?')
S(88,'back')
S(89,'city')
S(90,'seoul')
S(91,'school','경성 신대관','경성의 새 모습')
S(92,'gov')
S(93,'gate')
S(94,'school')
S(95,'seoul','우리 동네를 소개한다면','어떤 다섯 장을\n고르시겠어요?')
S(96,'buildings')
S(97,'lane',mode='full')
S(98,'lane','오래전 떠난 친구에게','둘이 걷던 골목','shade')
S(99,'maps',mode='full')
S(100,'school','엽서를 만든 사람은','누구에게\n보여 주려 했을까')
S(101,'path')
S(102,'road','사진을 고르는 일','무엇을 남길까')
S(104,'shelf',mode='full')
S(105,'scribe',mode='full')
S(107,'archive','실록을 보관하던 서고','사고 史庫','shade')
S(108,'archive',mode='full')
S(109,'scribe','임진왜란','춘추관 · 충주 · 성주','shade')
S(110,'archive','전주 사고','살아남은 한 벌','shade')
S(111,'scribe',mode='full')
S(112,'letter',mode='full')
S(113,'shoes','1998년 봄, 경북 안동','이응태의 무덤에서\n나온 편지','shade')
S(114,'letter','1586년 무렵','먼저 떠난 남편에게','shade')
S(116,'shoes',mode='full')
S(117,'letter','편지의 뜻을 오늘의 말로 옮김','이 편지 보시고, 내 꿈에 와서\n자세히 이야기해 주세요.', 'quote')
S(118,'letter',mode='full')
S(120,'shoes','원이 엄마','편지를 쓴 분의\n이름은 무엇일까','shade')
S(121,'album')
S(122,'train')
S(124,'face')
S(125,'platform',mode='full')
S(126,'platform','카메라 뒤에','누가 서 있었을까','shade')
S(127,'family',mode='full')
S(129,'family','그날 함께 있었는데','사진에 빠진 사람','shade')
S(130,'camera',mode='full')
S(131,'family',mode='full')
S(132,'family','가족사진에 남기는 한 줄','아버지 생신날.\n사진은 막내딸인 내가 찍었다.', 'quote')
S(134,'platform','사진 한 장에','찍은 사람도\n같이 남습니다.','shade')
S(135,'book','다음 이야기','책 속의 파란 도장')
S(136,'page')
S(136.5,'stamp')
S(137,'camera',mode='logo')

ivory='#fff4da'
gold='#f7cb82'
fonts={'ink':str(root/'05_모션/brush.ttf'),'ko':'/System/Library/Fonts/Supplemental/AppleMyungjo.ttf','sd':'/System/Library/Fonts/AppleSDGothicNeo.ttc','en':'/System/Library/Fonts/Supplemental/Baskerville.ttc'}
@functools.lru_cache(80)
def font(kind,z):
 return ImageFont.truetype(fonts[kind],z,index=1 if kind=='en' else 0)
def label(d,x,y,words,kind,z,color,lim=1450,anchor='lm'):
 while d.textlength(words,font=font(kind,z))>lim: z-=1
 f=font(kind,z)
 d.text((x+2,y+3),words,font=f,anchor=anchor,fill='#0b1117')
 d.text((x,y),words,font=f,anchor=anchor,fill=color)
def inscription(d,x,y,cap,words,lim):
 lines=words.splitlines()
 is_english=words.isascii()
 kind='en' if is_english else ('ko' if '史庫' in words else 'ink')
 z=81 if kind!='ink' else 109
 while max(d.textlength(a,font=font(kind,z)) for a in lines)>lim: z-=1
 step=int(z*1.04)
 base=y-((len(lines)-1)*step)//2+45
 d.line((x,base-114,x+48,base-114),gold,3)
 label(d,x+66,base-112,cap,'sd',31,gold,lim-60)
 for j,line in enumerate(lines):
  label(d,x,base+j*step,line,kind,z,ivory if j==0 else gold,lim)
def dim(im,l,r):
 mask=np.interp(np.linspace(0,1,W),[0,.36,.84,1],[l,l*.925+r*.075,r,r])
 return Image.composite(Image.new('RGB',(W,H),'#081118'),im,Image.fromarray(np.tile(np.uint8(mask*255),(H,1))))
rng=np.random.default_rng(7)
grain=Image.fromarray(np.uint8(np.clip(rng.normal(126,39,(H,W)),0,255))).convert('RGB')
def make(shot):
 i,key,cap,words,mode=shot
 p=plate(key)
 if mode=='mount':
  bg=ImageOps.fit(p,(160,90)).filter(ImageFilter.GaussianBlur(13)).resize((W,H))
  bg=dim(bg,.73,.945 if cap else .82)
  bg=Image.blend(bg,grain,.036)
  limit=(786,692) if cap else (1344,742)
  if p.width/p.height>2.1 and not cap: limit=(1220,660)
  raw=ImageOps.contain(p,limit,Image.Resampling.LANCZOS)
  pic=ImageOps.expand(raw,8,'#eadfc8')
  angle=(-1.8 if cap else 0) if key not in ['train','group','face','road','hand','side','men','path','school'] else -1 if key in ['train','face','school','hand','side'] else 1
  pic=pic.convert('RGBA').rotate(angle,Image.Resampling.BICUBIC,expand=True)
  x,y=(471 if cap else W//2)-pic.width//2,440-pic.height//2
  mask=Image.new('L',bg.size)
  mask.paste(pic.getchannel('A'),(x+7,y+14))
  bg.paste('#060b10',(0,0,W,H),mask.filter(ImageFilter.GaussianBlur(24)))
  bg.paste(pic,(x,y),pic)
  d=ImageDraw.Draw(bg)
  if cap: inscription(d,932,413,cap,words,565)
 else:
  bg=ImageOps.fit(p,(W,H),Image.Resampling.LANCZOS)
  if mode in ['shade','logo','quote']:
   bg=dim(bg,.84 if mode=='shade' else .66,.09 if mode=='shade' else .66)
  d=ImageDraw.Draw(bg)
  if mode=='logo':
   label(d,800,383,'TjKim','en',172,ivory,anchor='mm')
   label(d,800,524,'C o l l e c t i o n','en',54,gold,anchor='mm')
   for left in (488,1010): d.line((left,525,left+102,525),gold,2)
   if i==137: label(d,800,647,'인류의 기억과 기록   ·   1-02','ko',31,ivory,anchor='mm')
  elif mode=='quote':
   for j,line in enumerate(words.splitlines()):
    label(d,800,368+j*109,line,'ink',100,ivory,1240,anchor='mm')
   label(d,800,624,cap,'sd',30,gold,anchor='mm')
  elif mode=='shade': inscription(d,125,444,cap,words,765)
  if key in artnames and mode!='logo': label(d,1480,90,'삽화','sd',25,ivory,anchor='rm')
 return cv2.cvtColor(np.asarray(bg),cv2.COLOR_RGB2BGR)
def proof(dest):
 m=Image.new('RGB',(1240,190*((len(shots)+3)//4)))
 d=ImageDraw.Draw(m)
 for j,shot in enumerate(shots):
  p=Image.fromarray(cv2.resize(make(shot),(306,172),interpolation=cv2.INTER_AREA)[:,:,::-1])
  x=j%4*310;y=j//4*190
  m.paste(p,(x,y)); d.text((x,y+173),str(shot[0])+' '+shot[1])
 m.save(dest,quality=91)
if '--proof' in sys.argv:
 proof(sys.argv[-1]);sys.exit()

def motion(im,shot,t,j):
 # A steady, subpixel camera move across each plate.
 t=max(0,min(1,t))
 t=.54*t+.46*t*t*(3-2*t)
 focus={'train':(.45,.47),'road':(.48,.59),'platform':(.63,.53),'album':(.35,.42),'poster':(.58,.31)}
 x,y=focus.get(shot[1],(.5,.47))
 if shot[2]: x,y=.45,.47
 z=1+(.044 if shot[2] else .070)*(t if j%3!=1 else 1-t)
 if shot[-1]=='logo': z=1+.045*(1-t)
 m=np.array([[z,0,W*x*(1-z)],[0,z,H*y*(1-z)]],dtype=np.float32)
 return cv2.warpAffine(im,m,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def render(video):
 score=json.loads((audio/'score.json').read_text())
 cues,total=score['cues'],score['total']
 def start(i):
  if i==-2:return 0
  if i==-1:return 2.02
  if i==0:return 4.94
  if i==136.5:return cues[136]['a']+1.9
  return cues[i]['a']-.18
 pts=[start(s[0]) for s in shots]+[total]
 assert min(np.diff(pts))>1
 encoder=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pixel_format','bgr24','-video_size',f'{W}x{H}',
   '-framerate',str(fps),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
   '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-crf','17','-threads','5','-an',str(video)],stdin=sp.PIPE)
 last=None
 for j,shot in enumerate(shots):
  begin,end=pts[j:j+2]
  if j%6==0: print(f'{j+1} / {len(shots)}   {begin:.1f}s',shot[1],flush=True)
  im=make(shot)
  blend=.82 if j in [1,2,len(shots)-1] or shot[0] in (104,112,118,121,125) else min(.52,(end-begin)*.21)
  for n in range(round(begin*fps),round(end*fps)):
   now=n/fps
   frame=motion(im,shot,(now-begin)/(end-begin),j)
   if last is not None and now<begin+blend:
    u=max(0,(now-begin)/blend)
    u=u*u*(3-2*u)
    frame=cv2.addWeighted(last,1-u,frame,u,0)
   if 1.92<now<2.56:
    flash=max(0,1-abs(now-2.095)/(.175 if now<2.095 else .465))**2
    frame=cv2.convertScaleAbs(frame,alpha=1-.36*flash,beta=184*flash)
   if now>total-1.35:
    frame=cv2.convertScaleAbs(frame,alpha=max(0,(total-now)/1.35))
   encoder.stdin.write(memoryview(frame))
  last=frame
 encoder.stdin.close()
 if encoder.wait(): raise RuntimeError('encode failed')
def finish(video):
 sp.run(['ffmpeg','-v','error','-y','-i',str(video),'-i',str(audio/'mix.m4a'),'-i',str(out/'인류의-기억과-기록.srt'),
  '-f','ffmetadata','-i',str(audio/'chapters.txt'),'-map','0:v:0','-map','1:a:0','-map','2:s:0','-map_metadata','3','-map_chapters','3',
  '-c:v','copy','-c:a','copy','-c:s','mov_text','-metadata:s:a:0','language=kor','-metadata:s:s:0','language=kor',
  '-disposition:s:0','0','-movflags','+faststart',str(out/'인류의-기억과-기록-본편.mp4')],check=True)
if __name__=='__main__':
 with tempfile.TemporaryDirectory() as tmp:
  path=Path(tmp)/'video.mp4'
  render(path)
  finish(path)
