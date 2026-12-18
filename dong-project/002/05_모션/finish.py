from score import *
from shutil import copyfile
D=Path(os.environ['D']).resolve()
score=json.loads((base/'full.json').read_text())
intro=Path('06_검수/본편/목소리비교/종대-도입부-60초.mp4')
intro_silent=D/'intro-visual.mp4'
sp.run(['ffmpeg','-v','error','-y','-i',str(intro),'-an','-c:v','copy',str(intro_silent)],check=True)
files=[intro_silent]+[D/f'part-{v}.mp4' for v in (1800,9750,17550)]
frames=[]
for p in files:
 frames.append(int(sp.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=nb_frames','-of','csv=p=0',str(p)]).strip().rstrip(b',')))
assert sum(frames)==score['total']*30,frames
(D/'reels.txt').write_text(''.join(f"file '{p}'\n" for p in files))
starts=[0]
for a,b in zip(score['cues'],score['cues'][1:]):
 if a['scene']!=b['scene']:starts.append(round((a['b']+b['a'])*500))
starts.append(score['total']*1000)
assert len(starts)==10
chapters=';FFMETADATA1\ntitle=수집의 마음\nartist=TJKIM COLLECTION\ncomment=개인 연습용 · 타입캐스트 종대\n'
for i,name in enumerate(names):
 chapters+=f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={starts[i]}\nEND={starts[i+1]}\ntitle={i+1}. {name}\n'
 print(clock(starts[i]/1000),name)
(D/'chapters.txt').write_text(chapters)
sp.run(['ffmpeg','-v','warning','-y','-f','concat','-safe','0','-i',str(D/'reels.txt'),'-i',str(base/'full.wav'),'-i',str(dest/'수집의-마음-본편.srt'),'-i',str(D/'chapters.txt'),'-map','0:v:0','-map','1:a:0','-map','2:s:0','-map_metadata','3','-map_chapters','3','-c:v','copy','-c:a','aac','-b:a','160k','-c:s','mov_text','-metadata:s:a:0','language=kor','-metadata:s:s:0','language=kor','-metadata:s:s:0','handler_name=한국어','-disposition:s:0','0','-movflags','+faststart',str(D/'movie.mp4')],check=True)
copyfile(D/'movie.mp4',dest/'수집의-마음-본편.mp4')
