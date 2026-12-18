#!/usr/bin/env python3
"""Fixed anime face and two matching, restrained mouth cels. Requires Pillow and FFmpeg."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import array, math, subprocess

root = Path(__file__).resolve().parent.parent
closed = Image.open(root / '02_인물/강사-일본애니-닫은입.png').convert('RGBA')
opened = Image.open(root / '02_인물/강사-일본애니-살짝열린입.png').convert('RGBA')
assert closed.size == opened.size
background = Image.open(root / '03_배경/고서점-일본애니.png').convert('RGB').resize((1280,720), Image.Resampling.LANCZOS)
voice = root / '04_음성/scene-01-더젊은톤-시안.wav'
output = root / '07_검수_완성/일본애니-자연스러운입-시안.mp4'
fps, duration, rate = 24, 12, 8000
raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(voice),'-t',str(duration),'-ac','1','-ar',str(rate),'-f','f32le','-'])
samples=array.array('f'); samples.frombytes(raw)
rms=[]
for i in range(fps*duration):
    chunk=samples[int(i*rate/fps):int((i+1)*rate/fps)]
    rms.append(math.sqrt(sum(s*s for s in chunk)/max(1,len(chunk))))
peak=max(rms) or 1
# Only the small mouth region is copied from the second cel; face, eyes and body stay fixed.
mask=Image.new('L',closed.size); d=ImageDraw.Draw(mask)
d.ellipse((496,413,626,452),fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(4))
open_cel=closed.copy(); open_cel.paste(opened,(0,0),mask)
height=752; width=round(height*closed.width/closed.height)
closed=closed.resize((width,height),Image.Resampling.LANCZOS)
open_cel=open_cel.resize((width,height),Image.Resampling.LANCZOS)
proc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r',str(fps),'-i','-','-i',str(voice),'-t',str(duration),'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(output)],stdin=subprocess.PIPE)
opening=0.0
try:
    for i in range(fps*duration):
        level=rms[i]/peak
        target=max(0.0,min(0.85,(level-.045)*2.3))
        # Short easing rather than abrupt switch, and no mouth in silence.
        opening=opening*.45+target*.55
        character=Image.blend(closed,open_cel,opening)
        frame=background.copy().convert('RGBA')
        frame.alpha_composite(character,(688,30))
        proc.stdin.write(frame.convert('RGB').tobytes())
finally:
    proc.stdin.close()
if proc.wait()!=0: raise SystemExit('FFmpeg failed')
print(output)
