"""A quiet single line of handwriting with phrase timing within each take."""
from film import *
from music import mix_audio
import wave, re, math
score=json.loads((audio/'score.json').read_text())
V=(720,1280)
work=audio.parent/'쇼츠'
work.mkdir(exist_ok=True)
with wave.open(str(audio/'voice.wav')) as f: pcm=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2')
rate=48000
def gap(t): return np.zeros(round(t*rate),dtype='<i2')
sound=[gap(2.25)]
def now(): return sum(map(len,sound))/rate
def stamp(t):
 m,ms=divmod(round(t*1000),60000)
 return f'00:{m:02}:{ms//1000:02},{ms%1000:03}'
def weight(txt):
 return sum(.8*max(1,len(re.sub(r'[^가-힣]','',s)))+.42+(.45 if s[-1] in '.,?' else 0) for s in txt.split())
cuts=[(0,'camera')]
sub=[]
def add(i,pic,phrases,pause=.12):
 row=score['cues'][i]
 assert row['text']==' '.join(phrases.split('|')),(row['text'],phrases)
 t=now()
 cuts.append((t-.07,pic))
 sound.append(pcm[round((row['a']-.085)*rate):round((row['b']+.07)*rate)])
 sound.append(gap(pause))
 t+=.05
 span=now()-t-.025
 for line in phrases.split('|'):
  end=t+span*weight(line)/weight(phrases.replace('|',' '))
  sub.append(f'{len(sub)+1}\n{stamp(t)} --> {stamp(end)}\n{line}\n')
  t=end
add(0,'train','기차에 오르던 이분,|참 환하게 웃지요?')
add(2,'side','사진 왼쪽 아래를|한번 보세요.',.36)
add(3,'hand','손이 하나 더 있어요.',.37)
add(4,'train','누가 저 손잡이를|잡고 있었을까요?')
add(5,'face','사진 찍은 분은 아셨겠지요.',.33)
add(124,'train','그런데 이 사진에는|이름을 물어보고 싶은 사람이|한 분 더 있어요.',.36)
add(125,'platform','기차 밖에서|카메라를 들고 있던 분입니다.')
add(126,'face','이렇게 웃으면서|바라보는 그 자리에,|누가 서 있었을까요?',.31)
add(127,'family','오늘 휴대전화에서|가족사진 한 장만 골라 보세요.')
add(129,'family','그런데 그날 모인 식구 중에|사진에 빠진 사람이|있지 않으세요?')
add(131,'camera','그러면 이렇게 한 줄|남겨 보시면 어떨까요.')
add(132,'family','아버지 생신날.|사진은 막내딸인 내가 찍었다.',.35)
add(133,'camera','거기다 자기 이름까지|한번 써 보세요.')
add(134,'platform','이제 그 사진에는,|카메라 뒤에 있던 사람도|같이 남습니다.')
cuts.append((now()+.15,'end'))
duration=math.ceil(now()+2.2)
sound.append(gap(duration-now()))
print('seconds',duration,flush=True)
with wave.open(str(work/'voice.wav'),'wb') as f:
 f.setparams((1,2,rate,0,'NONE',''));f.writeframes(np.concatenate(sound).tobytes())
mix_audio(work,audio,duration,duck=2.05)
(out/'인류의-기억과-기록-쇼츠.srt').write_text('\n'.join(sub)+'\n')
def scene(key,j):
 if key=='end': key='camera'
 im=plate(key)
 if key in artnames:
  k={'family':.70 if j!=9 else .32,'platform':.18 if j==7 else .86,'camera':.84}[key]
  bg=ImageOps.fit(im,V,centering=(k,.5))
  shade=np.interp(np.arange(V[1]),[0,200,620,930,1280],[135,20,20,203,234])
  if not j or j==len(cuts)-1: shade=np.array([134]*V[1])
  bg.paste('#07111a',(0,0,*V),Image.fromarray(np.tile(np.uint8(shade)[:,None],(1,V[0]))))
 else:
  bg=ImageOps.fit(im,V).filter(ImageFilter.GaussianBlur(40))
  bg=Image.blend(bg,Image.new('RGB',V,'#091522'),.78)
  pic=ImageOps.expand(ImageOps.contain(im,(612,608),Image.Resampling.LANCZOS),6,'#eadfc8')
  pic=pic.convert('RGBA').rotate(-2 if key!='face' else 1,Image.Resampling.BICUBIC,expand=True)
  bg.paste(pic,((720-pic.width)//2,516-pic.height//2),pic)
 d=ImageDraw.Draw(bg)
 if not j:
  label(d,350,361,'사진 속','ink',135,ivory,575,'mm')
  label(d,350,502,'세 번째 손','ink',157,gold,597,'mm')
  label(d,350,837,'TjKim  Collection','en',46,ivory,anchor='mm')
  bg.save(out/'쇼츠-썸네일.jpg',quality=96)
 elif j==len(cuts)-1:
  label(d,350,546,'TjKim','en',117,ivory,anchor='mm')
  label(d,350,647,'C o l l e c t i o n','en',40,gold,anchor='mm')
 elif key in artnames:
  label(d,62,147,'삽화','sd',23,ivory)
 return cv2.cvtColor(np.asarray(bg),cv2.COLOR_RGB2BGR)
def framepair(frame,txt):
 a=Image.fromarray(frame[846:1000,:,::-1])
 d=ImageDraw.Draw(a)
 z=73
 while d.textlength(txt,font=font('ink',z))>563: z-=1
 d.text((336,79),txt,anchor='mm',font=font('ink',z),stroke_width=4,stroke_fill='#0a1722',
        fill=gold if txt in ('손이 하나 더 있어요.','누가 서 있었을까요?','같이 남습니다.') else ivory)
 frame[846:1000]=np.asarray(a)[:,:,::-1]
def seconds(timestamp):
 h,m,s=timestamp.replace(',','.').split(':');return int(m)*60+float(s)
events=[(seconds(s[1]),seconds(s[3]),' '.join(s[4:])) for s in (v.split() for v in sub)]
enc=[]
for title in ['쇼츠-무자막','쇼츠']:
 enc.append(sp.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','bgr24','-video_size','720x1280','-framerate',str(fps),'-i','-','-i',str(work/'mix.m4a'),'-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads','3','-crf','17','-c:a','copy','-movflags','+faststart',str(out/('인류의-기억과-기록-'+title+'.mp4'))],stdin=sp.PIPE))
last=None
for j,(t,key) in enumerate(cuts):
 a=scene(key,j)
 stop=cuts[j+1][0] if j+1<len(cuts) else duration
 for n in range(round(t*fps),round(stop*fps)):
  sec=n/fps
  q=max(0,min(1,(sec-t)/(stop-t)))
  z=1+.06*(1-q if j%2 else q)
  frame=cv2.warpAffine(a,cv2.getRotationMatrix2D((360,512),0,z),V)
  if last is not None and sec<t+.26:
   f=max(0,(sec-t)/.26)
   frame=cv2.addWeighted(frame,f,last,1-f,0)
  if sec>duration-.6: frame=cv2.convertScaleAbs(frame,alpha=(duration-sec)/.6)
  enc[0].stdin.write(memoryview(frame))
  if n==round(stop*fps)-1:last=frame.copy()
  for start,end,txt in events:
   if start<=sec<end: framepair(frame,txt);break
  enc[1].stdin.write(memoryview(frame))
for p in enc:
 p.stdin.close()
 if p.wait():raise RuntimeError('short film')
