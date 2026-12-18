#!/usr/bin/env python3
"""12-second replaceable asset preview; Pillow and FFmpeg required."""
from pathlib import Path
from PIL import Image, ImageDraw
import subprocess, array, math

root = Path(__file__).resolve().parent.parent
portrait = Image.open(root / '02_인물/대표님-정면-캐릭터-v2-만화.png').convert('RGBA')
background = Image.open(root / '03_배경/고서점-배경-v1.png').convert('RGB').resize((1280, 720), Image.Resampling.LANCZOS)
voice = root.parent / 'voice/scene-01.wav'
output = root / '07_검수_완성/대표님-고서점-움직임-시안.mp4'
fps, duration, rate = 24, 12, 8000
raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(voice),'-t',str(duration),'-ac','1','-ar',str(rate),'-f','f32le','-'])
samples = array.array('f'); samples.frombytes(raw)
rms=[]
for i in range(fps * duration):
    start=int(i*rate/fps); end=int((i+1)*rate/fps)
    chunk=samples[start:end]
    rms.append(math.sqrt(sum(s*s for s in chunk)/max(1,len(chunk))))
peak=max(rms) or 1
proc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r',str(fps),'-i','-','-i',str(voice),'-t',str(duration),'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(output)],stdin=subprocess.PIPE)
try:
    for i in range(fps*duration):
        t=i/fps
        character=portrait.copy()
        draw=ImageDraw.Draw(character)
        # Animation uses simple graphical overlays, not phoneme-level lip sync.
        strength=max(0,min(1,(rms[i]/peak-0.045)*2.8))
        if strength > 0.10:
            h=3+12*strength
            draw.ellipse((493,415-h/2,612,428+h/2),fill=(160,87,73,255))
            draw.ellipse((501,419-h/2,604,425+h/2),fill=(68,31,30,255))
            if strength > .30:
                draw.arc((513,421,591,429+h/2),5,165,fill=(224,149,132,255),width=3)
        for blinktime in (2.8,6.3,9.8):
            if abs(t-blinktime)<0.085:
                draw.ellipse((416,252,493,288),fill=(226,164,127,255))
                draw.ellipse((568,250,645,287),fill=(226,164,127,255))
                draw.arc((418,256,494,289),0,180,fill=(89,58,51,255),width=5)
                draw.arc((568,254,644,287),0,180,fill=(89,58,51,255),width=5)
        height=752+round(2*math.sin(t*1.4))
        width=round(height*portrait.width/portrait.height)
        character=character.resize((width,height),Image.Resampling.LANCZOS)
        frame=background.copy().convert('RGBA')
        x=688+round(2*math.sin(t*.8)); y=30+round(2*math.sin(t*1.4))
        frame.alpha_composite(character,(x,y))
        proc.stdin.write(frame.convert('RGB').tobytes())
finally:
    proc.stdin.close()
if proc.wait()!=0:
    raise SystemExit('FFmpeg failed')
print(output)
