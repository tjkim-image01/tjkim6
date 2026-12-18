from pathlib import Path
import os,sys,subprocess as sp,json,math,re,bisect
from difflib import SequenceMatcher
os.chdir(Path(__file__).resolve().parents[1])
sys.path.insert(0,str(Path.home()/'.codex/skills/shorts-kinetic-subtitles/scripts'))
import render_motion_subtitles as k
from PIL import Image,ImageDraw
root=Path('02_음성/본편/종대')
cues=json.load(open(root/'short.json'))
words=json.load(open(root/'short-words.json'))
k.KEYWORD_FRAGMENTS=tuple('우리나라 눈앞 고서상 한국 중국 황제 연호 고려 조선 지도 여행 일반사 요동 바다 한국해 코레'.split())
k.BASE_SIZE=43;k.MAX_LINE_WIDTH=530;k.TEXT_TOP=77;k.HEIGHT=200
k.active_scale=lambda x,key:1+(.23 if key else .095)*k.ease_out_back(min(1,x/.32))
scr=ImageDraw.Draw(Image.new('RGB',(720,180)))
events=[]
for idx,row in enumerate(cues['cues']):
 text=row['text']
 if row['i']==56:text="메르 드 코레"
 ws=text.split();a=row['a'];b=row['b']
 u=[(max(a,x),min(b,y),k.normalized(w)) for x,y,w in words if a-.12<y and a-.06<(max(a,x)+y)/2<b+.04 and x<b]
 orig=''.join(k.normalized(w) for w in ws);det=''.join(x[2] for x in u)
 times=[x+(y-x)*i/len(z) for x,y,z in u for i in range(len(z))]
 mapping={}
 for x,y,n in SequenceMatcher(None,orig,det,autojunk=False).get_matching_blocks():
  for j in range(n):mapping[x+j]=times[y+j]
 t0=[a]
 for i in range(1,len(ws)):
  ix=sum(len(k.normalized(w)) for w in ws[:i]);est=a+(b-a)*ix/len(orig)
  v=mapping.get(ix,est)
  t0.append(max(t0[-1]+.105,min(b-.105*(len(ws)-i),v)))
 t0.append(b+.12)
 for l,h in k.split_chunks(ws,scr):
  for i in range(l,h):
   events.append(k.Event(t0[i],t0[i+1],ws[l:h],i-l,k.is_keyword(ws[i])))
proc=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','720x200','-r','30','-i','-','-c:v','qtrle','-pix_fmt','argb',os.environ['D']+'/titles.mov'],stdin=sp.PIPE)
starts=[v.start for v in events]
for f in range(cues['total']*30):
 t=f/30;ix=bisect.bisect_right(starts,t)-1
 e=events[ix] if ix>=0 and t<events[ix].end+.14 else None
 im=k.render_frame(e,t)
 bb=im.getbbox()
 if bb and (bb[0]<8 or bb[2]>712):print('margin',t,bb)
 proc.stdin.write(im.tobytes())
proc.stdin.close();assert proc.wait()==0
