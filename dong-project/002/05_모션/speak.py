from pathlib import Path
import os,sys,re,json,subprocess as sp,time
os.chdir(Path(__file__).resolve().parents[1])
folder=Path('02_음성/본편')
repl={'10만 5천 년':'십만 오천 년','1890년':'천팔백구십 년','2012년':'이천십이 년','1997년':'천구백구십칠 년','8만 권':'팔만 권','5천 권':'오천 권','1670년':'천육백칠십 년','1700년대':'천칠백 년대','1800년대':'천팔백 년대','ROYAUME DE KAU-LI ou CORÉE':'루아욤 드 카우리 우 코레.','MER DE CORÉE':'메르 드 코레.','270년':'이백칠십 년','1,117명':'천백십칠 명','1938년':'천구백삼십팔 년','2014년':'이천십사 년','10월':'시월','3년':'삼 년','『':'','』':'','방해석':'방해석','고서상':'고서상','하멜 표류기':'하멜 표류기','고지도연구학회':'고지도 연구학회','한국고지도':'한국 고지도','근역서화징':'근역서화징'}
lines=[]
for i,a in enumerate(re.split(r'## 씬 \d+\.',Path('../001/대본.md').read_text())[2:],2):
 for x in a.split("**내레이션**")[1].split("---")[0].splitlines():
  y=x.strip()
  if not y:continue
  for old,new in repl.items():y=y.replace(old,new)
  lines.append(dict(idx=len(lines),scene=i,text=x.strip(),speak=y))
assert len(lines)==109
(folder/'lines.json').write_text(json.dumps(lines,ensure_ascii=False,indent=1))
if 'plan' in sys.argv:sys.exit()
import mlx.core as mx, numpy as np,soundfile as sf
from mlx_audio.tts.utils import load_model
model=load_model(os.getenv("QWEN_TTS_PATH","/tmp/tj002-tts/model"))
sr=model.sample_rate
def ref(start,d):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-ss',str(start),'-t',str(d),'-i','02_음성/narration.wav','-ar',str(sr),'-f','f32le','-']),dtype='float32')
r=mx.array(np.concatenate([ref(5.05,4.38),ref(10.03,6.96)]))
text="저는 우리나라 책을 눈앞에 두고도 못 알아본 적이 있어요. 유럽의 한 고서상이 한국 책이라며 보여 주는데, 거기에 중국 황제의 연호가 적혀 있더군요."
args=[int(x) for x in sys.argv[1:]]
def path(i):return folder/f'{i:03}.wav'
rows=args or [i for i in range(109) if not path(i).exists()]
if not args: rows.sort(key=lambda i:(i//24,len(lines[i]['speak'])))
batch=int(os.getenv('BATCH','6'))
mx.random.seed(int(os.getenv('SEED','240')))
print('Ready',sr,len(rows),flush=True)
for offset in range(0,len(rows),batch):
 sub=rows[offset:offset+batch]; start=time.time()
 texts=[lines[i]['speak'] for i in sub]
 maxlen=max(len(t) for t in texts)
 kw=dict(ref_audio=r,ref_text=text,lang_code='korean',temperature=float(os.getenv('TEMP','.48')),top_k=24,top_p=.9,repetition_penalty=1.04,max_tokens=int(3.8*maxlen+38))
 for out in model.batch_generate(texts=texts,**kw):
  i=sub[out.sequence_idx]
  y=np.array(out.audio).reshape(-1)
  sf.write(path(i),y,sr)
  print(i,round(len(y)/sr,2),lines[i]['speak'][:18],round(time.time()-start,1),flush=True)
 mx.clear_cache()
