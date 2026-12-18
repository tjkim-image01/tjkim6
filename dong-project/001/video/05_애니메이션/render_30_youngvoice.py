#!/usr/bin/env python3
"""12-second replaceable asset preview; Pillow and FFmpeg required."""
from pathlib import Path
from PIL import Image, ImageDraw
import subprocess, array, math, json
from PIL import ImageFilter

root = Path(__file__).resolve().parent.parent
portrait = Image.open(root / '02_인물/강사-30대-3D애니-v1.png').convert('RGBA')
background = Image.open(root / '03_배경/고서점-3D애니-v1.png').convert('RGB').resize((1280, 720), Image.Resampling.LANCZOS)
voice = root / '04_음성/scene-01-더젊은톤-시안.wav'
output = root / '07_검수_완성/30대-강사-더젊은목소리-시안.mp4'
cues = json.loads((root / '05_애니메이션/word_cues.json').read_text())
vowels = ['a','e','a','e','a','e','e','e','o','a','e','i','o','u','o','e','i','u','u','i','i']
def viseme(t):
    for start, end, word in cues:
        if start <= t < end:
            syllables = [c for c in word if 0xAC00 <= ord(c) <= 0xD7A3]
            if not syllables: return 'rest'
            idx = min(len(syllables)-1, int((t-start)/(end-start)*len(syllables)))
            return vowels[((ord(syllables[idx])-0xAC00)//28)%21]
    return 'rest'

# Restore skin beneath the original mouth with a softly feathered patch.
base=portrait.copy()
patch=Image.new('RGBA',portrait.size,(237,154,103,255))
mask=Image.new('L',portrait.size); md=ImageDraw.Draw(mask)
md.ellipse((487,402,623,441),fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(6))
base.paste(patch,(0,0),mask)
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
        shape=viseme(t)
        character=(base if shape != 'rest' else portrait).copy()
        draw=ImageDraw.Draw(character)
        # Word-aligned vowel shapes; syllables are estimated evenly within each word.
        shape=viseme(t)
        strength=rms[i]/peak
        if shape != 'rest' and strength > .035:
            # A / I / U / E / O: distinct width and opening profiles.
            dims={'a':(42,15),'i':(45,5),'u':(18,11),'e':(38,10),'o':(23,16)}
            rx,ry=dims[shape]
            cx,cy=555,420
            draw.ellipse((cx-rx-3,cy-ry-2,cx+rx+3,cy+ry+2),fill=(165,87,64,255))
            draw.ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=(76,36,31,255))
            if shape in ('a','i','e'):
                draw.rounded_rectangle((cx-rx+7,cy-ry+2,cx+rx-7,cy-ry+5),radius=2,fill=(255,228,199,255))
            if shape in ('a','o','u'):
                draw.ellipse((cx-rx*.55,cy+ry*.35,cx+rx*.55,cy+ry*.86),fill=(207,113,96,255))
        elif shape != 'rest':
            draw.arc((511,411,601,429),0,180,fill=(142,76,61,255),width=3)
        for blinktime in (2.8,6.3,9.8):
            if abs(t-blinktime)<0.085:
                draw.ellipse((430,269,521,304),fill=(232,160,112,255))
                draw.ellipse((566,264,652,300),fill=(232,160,112,255))
                draw.arc((435,271,522,306),0,180,fill=(89,58,51,255),width=5)
                draw.arc((566,268,651,301),0,180,fill=(89,58,51,255),width=5)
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
