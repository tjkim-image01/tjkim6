from pathlib import Path
import numpy as np,subprocess as sp, soundfile as sf,json
d=[json.loads(x) for x in open('04_사운드/words.jsonl')]
sr=48000
def trans(dat,v):
 return np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-af',f'atempo={v:.6f}','-f','f32le','-'],input=dat.astype('<f4').tobytes()),'<f4').copy()
raw=np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i','04_사운드/낭독원본.mp3','-ar','48000','-ac','1','-f','f32le','-']),'<f4')
A=[.35,5.23,7.676,12.27,17.892,23.30,27.719,29.938,34.475,38.46,43.605,48.378,52.058,56.437,59.508,65.35,70.167,73.28,76.594]
B=[3.89,6.366,10.985,16.535,22.166,26.393,28.73,33.085,37.244,42.237,47.119,50.772,55.096,58.16,64.046,68.842,71.94,75.37,77.63]
gaps=[.32,.38,.24,.24,.19,.46,.23,.45,.30,.42,.16,.44,.76,.53,.39,.38,.53,.45,1.52]
lines=[
[(0,'1994년,'),(2,'처음 아시아나 비행기에 올랐습니다.')],
[(6,'그때는 몰랐습니다.')],
[(8,'이 비행기를 타고'),(11,'앞으로 얼마나 많은 곳을 다니게 될지요.')],
[(17,'저는 세계 곳곳을 다니며'),(21,'한국과 관련된 오래된 지도와 책을'),(26,'찾아왔습니다.')],
[(27,'먼 나라의 고서점과 경매장에서'),(31,'잊고 있던 우리 역사의 흔적을 발견할 때면,')],
[(38,'그 기록을 품에 안고'),(42,'돌아오는 길이 참 설레곤 했습니다.')],
[(47,'그렇게 32년.')],[(50,'아시아나와 함께한 비행만'),(53,'어림잡아 350번입니다.')],
[(56,'지난 12월 16일,'),(59,'하네다에서 김포로.')],
[(61,'32년을 함께한 아시아나와'),(65,'마지막으로 집에 돌아오는 길이었습니다.')],
[(69,'그날 제 곁엔'),(72,'1735년 파리에서 펴낸 조선왕국도와')],
[(77,'한글을 서양에 소개한 책'),(81,'『니폰』이 있었습니다.')],
[(83,'그리고 그날,'),(85,'또 하나의 소중한 기록을 받았습니다.')],
[(90,'“기내에서 자주 뵙기를 바랍니다.”')],
[(94,'손으로 꾹꾹 눌러 쓴 그 인사를 보며'),(101,'함께했던 수많은 비행이 떠올랐습니다.')],
[(105,'세계 속에서 우리 역사를 찾는 길에'),(111,'오래도록 함께해 준 아시아나.')],
[(115,'32년 동안 고마웠습니다.')],[(119,'저의 여정은 앞으로도 계속됩니다.')],[(123,'이 편지와 함께요.')]]
start=.65
stretch=np.array([1,1.02,1,1,1,1,1.03,1,1,1.015,1,1,1.02,1.11,1,1,1.08,1.05,1.12])
speed=sum((np.array(B)-A)*stretch)/(60-start-sum(gaps))
print('tempo',speed)
buf=np.zeros(sr*60)
cues=[]
for i,(a,b,g,l) in enumerate(zip(A,B,gaps,lines)):
 v=speed/stretch[i]
 s=trans(raw[int((a-.105)*sr):int((b+.125)*sr)],v)
 s[:500]*=np.linspace(0,1,500);s[-650:]*=np.linspace(1,0,650)
 cut=round((start-.105/v)*sr);buf[cut:cut+len(s)]+=s
 for j,(n,t) in enumerate(l):
  pos=start if not j else start+((d[n]['offset']/1e7+.11)-a)/v
  cues.append([round(pos-.03,3),t])
 start+=(b-a)/v+g
sf.write('04_사운드/낭독.wav',buf*.89/max(abs(buf)),sr,subtype='PCM_24')
def stamp(t):
 m,ms=divmod(round(t*1000),60000)
 return f'00:{m:02}:{ms//1000:02},{ms%1000:03}'
sub=[]
for j,(s,t) in enumerate(cues):
 e=cues[j+1][0] if j<len(cues)-1 else 59.45
 sub.append(f'{j+1}\n{stamp(s)} --> {stamp(e)}\n{t}\n')
 print(j,round(s,2),t)
Path('07_완성/아시아나에게.srt').write_text('\n'.join(sub))
Path('04_사운드/cues.json').write_text(json.dumps(cues,ensure_ascii=False))
