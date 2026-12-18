"""Static Korean line captions for the 57-second portrait cut."""
import os,json,subprocess as sp
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
os.chdir(Path(__file__).resolve().parents[1])
tmp=Path(os.environ["D"])
score=json.loads(Path("02_음성/본편/종대/short.json").read_text())
# Hold a complete thought; these splits follow the recording, not character counts.
groups=[
 [(1.47,'저는 우리나라 책을 눈앞에 두고도'),(3.76,'못 알아본 적이 있어요.')],
 [(5.70,'유럽의 한 고서상이'),(7.02,'한국 책이라며 보여 주는데,'),(9.04,'거기에 중국 황제의 연호가'),(10.74,'적혀 있더군요.')],
 [(12.43,'그래서 제가 중국 책이라고 했지요.')],
 [(15.19,'나중에 알고 보니'),(16.47,'그 고서상 말이 맞았어요.')],
 [(18.80,'그때 제대로 좀 배워야겠다 싶어서'),(21.08,'고려와 조선에 관한 자료를'),(23.12,'모으기 시작했습니다.')],
 [(25.52,'그런데 그런 옛 책들을'),(27.24,'한 권 두 권 펼쳐 보니,'),(29.10,'책 속에 접혀 있던 지도가'),(31.04,'눈에 들어오더군요.')],
 [(32.86,'그렇게 책을 찾다가 만난 것이'),(34.72,'프랑스에서 여러 사람의 여행기를'),(37.00,'모아 펴낸 『여행 일반사』입니다.')],
 [(39.51,'지금 보시는 지도가'),(40.84,'바로 그 책에 실린'),(42.12,'1700년대 중반의'),(43.60,'요동과 조선 지도예요.')],
 [(45.81,'이번에는 동쪽 바다를 보겠습니다.')],
 [(48.48,'MER DE CORÉE')],[(50.02,'코레의 바다, 한국해입니다.')],
 [(52.53,'책을 하다가 지도까지 하게 된 겁니다.')]
]
def stamp(s):
 ms=round(s*1000)
 return f'00:{ms//60000:02}:{ms//1000%60:02},{ms%1000:03}'
rows=[]
assert len(groups)==len(score['cues'])
for i,(g,q) in enumerate(zip(groups,score['cues'])):
 assert ' '.join(txt for _,txt in g)==q['text']
 end=min(q['b']+.34,groups[i+1][0][0] if i+1<len(groups) else score['total'])
 for j,(a,txt) in enumerate(g):
  rows.append((a,g[j+1][0] if j+1<len(g) else end,txt,q['i']))
(tmp/'quiet.srt').write_text(''.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n{txt}\n\n' for i,(a,b,txt,_) in enumerate(rows)))
scale=3
font=ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc',34*scale,index=4)
def line(txt):
 im=Image.new('RGBA',(720*scale,96*scale))
 if txt:
  d=ImageDraw.Draw(im)
  l,t,r,b=d.textbbox((0,0),txt,font=font)
  w=(r-l)/scale
  assert w<590,(txt,w)
  d.rounded_rectangle(((360-w/2-16)*scale,19*scale,(360+w/2+16)*scale,77*scale),radius=7*scale,fill=(12,22,23,194))
  d.text((360*scale-(l+r)/2,48*scale-(t+b)/2),txt,font=font,fill=(255,251,241,255))
 return im.resize((720,96),Image.Resampling.LANCZOS).tobytes()
layers={tx:line(tx) for _,_,tx,_ in rows}
empty=line('')
p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','720x96','-r','30','-i','-','-c:v','qtrle','-pix_fmt','argb',str(tmp/'quiet.mov')],stdin=sp.PIPE)
for frame in range(score['total']*30):
 # The map artwork itself already carries the French name and Korean translation.
 active=next((txt for a,b,txt,k in rows if a<=frame/30<b and k not in (56,57)),None)
 p.stdin.write(layers.get(active,empty))
p.stdin.close()
assert p.wait()==0
sp.run(['ffmpeg','-v','error','-y','-i',str(tmp/'clean.mp4'),'-i',str(tmp/'quiet.mov'),'-filter_complex','[0:v][1:v]overlay=x=0:y=774:format=yuv420[v]','-map','[v]','-map','0:a','-c:a','copy','-c:v','libx264','-preset','fast','-crf','16','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',str(tmp/'quiet.mp4')],check=True)
