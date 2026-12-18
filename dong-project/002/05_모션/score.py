"""Build the two Korean practice masters, sentence edit lists, and sidecar captions."""
from pathlib import Path
import numpy as np, wave,subprocess as sp,json,os,re,math,sys
os.chdir(Path(__file__).resolve().parents[1])
r=48000
base=Path('02_음성/본편/종대')
dest=Path('07_완성')
names=['눈앞에 두고도 몰라본 우리 책','수집은 타고난 본능일까','인간을 움직이는 네 가지 마음','도서관에서 온 부탁','책 속에 접혀 있던 지도','지도 한 장에 남은 이름','역사 속 수집가들','혼자 보기 아까워서','나의 수집 돌아보기']
rows=json.load(open(base.parent/'lines.json'))
scenes=[x.split("**내레이션**")[1].split("---")[0].strip() for x in re.split(r'## 씬 \d+\.',Path('../001/대본.md').read_text())[1:]]
alllines=[[x.strip() for x in y.splitlines() if x.strip()] for y in scenes]
assert [v for b in alllines[1:] for v in b]==[x['text'] for x in rows]
def clock(t):
 ms=round(t*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
 return f"{h:02}:{m:02}:{s:02},{ms:03}"
def silence(t):return np.zeros(round(r*t),'f')
def read(p,filter='anull'):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(p),'-af',filter,'-ar',str(r),'-ac','1','-f','f32le','-']),dtype='<f4')
def new(i):
 p=base/f'{i:03}.wav'
 with wave.open(str(p)) as wavefile: sr=wavefile.getframerate()
 x=read(p,'asetrate='+str(round(sr*14900/16000))+',aresample=48000:filter_size=64')
 assert len(x)/r>max(.7,len(rows[i]['speak'])*.052),(i,len(x)/r)
 a,b=bounds(x)
 return x[max(0,a-5500):b+6500]
def bounds(x):
 val=np.mean(x[:len(x)//480*480].reshape(-1,480)**2,axis=1)
 idx=np.where(val>0.000022)[0]
 return int(idx[0]*480),int((idx[-1]+1)*480)
initial=read(base/'intro.wav')
starts=[.44,3.86,8.86,16.02,19.88,23.8,29.76,35.23,43.45,47.34,51.86]
ends=[2.86,7.76,15.23,18.45,23.14,28.81,34.03,41.42,46.37,50.14,58.6]
def prior(k):return initial[int((starts[k]-.12)*r):int((ends[k]+.135)*r)]
def split(txt,maximum=31):
 if len(txt)<=maximum:return [txt]
 n=math.ceil(len(txt)/maximum);mid=len(txt)/n
 spaces=[i for i,c in enumerate(txt) if c==' ' and 5<i<=maximum]
 if not spaces:return [txt]
 k=min(spaces,key=lambda i:abs(i-mid)-(4 if txt[i-1]==',' else 0))
 return [txt[:k]]+split(txt[k+1:],maximum)
def write(name,data,cues):
 data.append(silence((-sum(map(len,data))%r)/r))
 with wave.open(str(base/(name+'.wav')),'wb') as f:
  f.setparams((1,2,r,0,'NONE','not compressed'))
  for a in data:f.writeframes((np.clip(a,-.993,.993)*32767).astype('<i2').tobytes())
 length=sum(map(len,data))//r
 obj=dict(total=length,cues=cues)
 (base/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=1))
 subs=[]
 for j,c in enumerate(cues):
  chunks=split(c['text'],20 if name=='short' else 32)
  a=c['a'];b=min(c['b']+.2,cues[j+1]['a']-.02 if j+1<len(cues) else length)
  pos=a
  for k,txt in enumerate(chunks):
   end=a+(b-a)*sum(map(len,chunks[:k+1]))/sum(map(len,chunks))
   subs.append(f'{len(subs)+1}\n{clock(pos)} --> {clock(end)}\n{txt}\n')
   pos=end
 (dest/('수집의-마음-'+('쇼츠' if name=='short' else '본편')+'.srt')).write_text('\n'.join(subs)+'\n')
 print(name,length)
def build(short):
 seq=[-10,-9,-8,-7,-4,40,47,48,55,56,57,67] if short else list(range(109))
 data=[silence(1.25)] if short else [initial];cues=[]
 if not short:
  cues=[dict(i=i-11,scene=1,text=x,a=a,b=b) for i,(x,a,b) in enumerate(zip(alllines[0],starts,ends))]
 for i in seq:
  if i<0:
   text=alllines[0][11+i];x=prior(i+11);sc=1
  else:
   text=rows[i]['text'];x=new(i);sc=rows[i]['scene']
   x=x*.875
  if not short:
   g=.29 if ' '+text in scenes[sc-1].replace('\n\n',' ').replace('\n','@') else .115
   if i in (102,103):g=.74
   if i in (103,104):g=1.85
   if i==106:g=1.12
   if i in (51,52,56,57,76,96):g=.58
   if sc!=cues[-1]['scene']:g=1.08
  else:g=.09 if i not in (40,48,55,57,67) else .28
  data.append(silence(g))
  pos=sum(map(len,data))/r
  a,b=bounds(x)
  cues.append(dict(i=i,text=text,scene=sc,a=round(pos+a/r,4),b=round(pos+b/r,4)))
  data.append(x)
 data.append(silence(1.15 if short else 4.05))
 write('short' if short else 'full',data,cues)
if __name__=='__main__':build('short' in sys.argv)
