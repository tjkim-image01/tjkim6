import math, subprocess

def mix_audio(work, music_dir, duration, cues=None, duck=5.1):
    music=music_dir/'First Fold Impact.mp3'
    count=math.ceil(duration/27.25)
    inputs=''.join(f'[music{i}]' for i in range(count))
    gain=f"pow(10,(-3.5-3.2*clip((t-{duck-1.38})/2.1,0,1))/20)*(1-0.5*clip((t-{duck})/0.30,0,1))"
    # Ease the music down a little further for the letter.
    if cues:
        start=cues[112]['a']
        end=cues[121]['b']
        gain+=f'*(1-0.52*clip((t-{start-1.5})/3,0,1)*clip(({end+1.5}-t)/3,0,1))'
    filters=[
        '[1:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=38,'
        f'atrim=duration=28.6,asetpts=PTS-STARTPTS,asplit={count}{inputs}',
        f'{inputs}acrossfade=n={count}:d=1.35:c1=tri:c2=tri,adelay=410:all=1,asetpts=N/SR/TB,'
        f"volume='{gain}':eval=frame,afade=t=in:d=0.035[music]",
        '[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[voice][key_short]',
        f'[key_short]apad=whole_dur={duration+2}[key]',
        '[music][key]sidechaincompress=threshold=0.06:ratio=1.22:attack=26:release=425,'
        f'asetpts=N/SR/TB,atrim=duration={duration},afade=t=out:st={duration-3}:d=3[score]',
        '[voice][score]amix=inputs=2:normalize=0:duration=first,'
        f'alimiter=limit=0.84:level=false:latency=1,atrim=duration={duration}[mix]',
    ]
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(work/'voice.wav'),'-i',str(music),
                    '-filter_complex',';'.join(filters),'-map','[mix]','-c:a','aac','-b:a','224k',
                    '-metadata:s:a:0','language=kor',str(work/'mix.m4a')],check=True)
