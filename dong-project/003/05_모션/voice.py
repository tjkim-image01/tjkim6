"""Assemble Jongdae takes and time Korean captions to the spoken phrases."""
from pathlib import Path
import json
import math
import subprocess
import wave
import numpy as np

root = Path(__file__).resolve().parents[1]
work = root / '02_음성/본편'
destination = root / '07_완성'
rows = json.loads((work / 'lines.json').read_text())
titles = [line[4:] for line in (root / '본편-녹음본.md').read_text().splitlines() if line.startswith('### ')]
rate = 48000
sections = []
cues = []
audio = []
samples = 0


def silence(duration):
    global samples
    count = round(rate * duration)
    audio.append(np.zeros(count, dtype=np.float32))
    samples += count


def take(index):
    path = work / f'종대/{index:03}.wav'
    with wave.open(str(path)) as f:
        sr = f.getframerate()
    pitch = round(sr * 14900 / 16000)
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(path),
        '-af', f'asetrate={pitch},aresample=48000:filter_size=64', '-ac','1','-f','f32le','-'
    ])
    wave_data = np.frombuffer(raw, '<f4')
    blocks = wave_data[:len(wave_data)//480*480].reshape(-1,480)
    hits = np.flatnonzero(np.mean(blocks**2,axis=1) > 0.000017)
    first = max(0, hits[0]*480 - 6000)
    last = min(len(wave_data), (hits[-1]+1)*480 + 7200)
    segment = wave_data[first:last]*0.875
    segment[:240] *= np.linspace(0,1,240)
    segment[-480:] *= np.linspace(1,0,480)
    return segment


def stamp(t):
    minutes,ms = divmod(round(1000*t),60000)
    seconds,ms = divmod(ms,1000)
    return f'00:{minutes:02}:{seconds:02},{ms:03}'


def wrap(text):
    if len(text)<=31:
        return [text]
    length = len(text)/math.ceil(len(text)/30)
    split = min((k for k in range(8,32) if text[k]==' '),key=lambda k:abs(length-k)-(5 if text[k-1] in '.,?' else 0))
    return [text[:split]]+wrap(text[split+1:])


silence(5.30)
for row in rows:
    idx = row['idx']
    if idx==0 or rows[idx-1]['scene']!=row['scene']:
        if idx:
            silence(1.10)
        sections.append((0 if not idx else samples/rate-.65,titles[row['scene']-1]))
    elif idx in (3,4,20,31,38,43,48,66,67,76,86,110,117,118,121,125,132,134,135):
        silence(.78 if idx not in (20,117,118,134,135) else 1.38)
    else:
        silence(.22 if rows[idx-1]['text'].endswith('?') else .145)
    segment = take(idx)
    start = samples/rate
    audio.append(segment)
    samples += len(segment)
    cues.append(dict(i=idx,scene=row['scene'],text=row['text'],a=round(start+.085,4),b=round(samples/rate-.07,4)))
silence(3.35)
silence((-samples%rate)/rate)
duration = samples//rate
with wave.open(str(work/'voice.wav'),'wb') as f:
    f.setparams((1,2,rate,0,'NONE',''))
    for part in audio:
        f.writeframes((np.clip(part,-.993,.993)*32767).astype('<i2').tobytes())
(work/'score.json').write_text(json.dumps(dict(total=duration,cues=cues,sections=sections),ensure_ascii=False,indent=1))
subs=[]
for i,cue in enumerate(cues):
    parts = wrap(cue['text'])
    start=cue['a']
    end=min(cue['b']+.25,cues[i+1]['a']-.05 if i+1<len(cues) else duration)
    for k,part in enumerate(parts):
        stop=cue['a']+(end-cue['a'])*sum(map(len,parts[:k+1]))/sum(map(len,parts))
        subs.append(f"{len(subs)+1}\n{stamp(start)} --> {stamp(stop)}\n{part}\n")
        start=stop
(destination/'인류의-기억과-기록.srt').write_text('\n'.join(subs)+'\n')
chapters=';FFMETADATA1\ntitle=사진 속 이 사람, 누구세요?\nartist=TJKIM COLLECTION\n'
for k,(start,name) in enumerate(sections):
    end=sections[k+1][0] if k+1<len(sections) else duration
    chapters+=f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={round(1000*start)}\nEND={round(1000*end)}\ntitle={name}\n'
    print(stamp(start),name)
(work/'chapters.txt').write_text(chapters)
print(duration,len(subs),flush=True)

from music import mix_audio
mix_audio(work, work, duration, cues)
