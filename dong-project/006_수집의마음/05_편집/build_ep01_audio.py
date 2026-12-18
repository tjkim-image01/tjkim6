import json, subprocess
from pathlib import Path

BASE = Path("/Users/jatu/app/tjkim6/dong-project/006_수집의마음")
INTRO_MP4 = BASE / "02_자료/03_인트로/03_원본인트로_EP01도입_9x16.mp4"
FULL_WAV = Path("/Users/jatu/app/tjkim6/dong-project/002/02_음성/본편/종대/full.wav")
BGM_SRC = Path("/Users/jatu/app/tjkim6/dong-project/005/04_사운드/귀국길.wav")

OUT_SND = BASE / "04_사운드"
OUT_SND.mkdir(parents=True, exist_ok=True)
OUT_FINAL = BASE / "07_완성"
OUT_FINAL.mkdir(parents=True, exist_ok=True)

TOTAL = 54.0

# 1. Extract intro audio (0..5.50s) and body narration (8.30..50.80s from full.wav -> 42.50s)
# Total speech span = 5.50 + 42.50 = 48.00s, padded with 6.00s silence to 54.00s
intro_wav = OUT_SND / "_intro_tmp.wav"
body_wav = OUT_SND / "_body_tmp.wav"
voice_wav = OUT_SND / "EP01_voice.wav"

subprocess.run([
    "ffmpeg", "-v", "error", "-y",
    "-i", str(INTRO_MP4),
    "-vn", "-t", "5.50", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le",
    str(intro_wav)
], check=True)

subprocess.run([
    "ffmpeg", "-v", "error", "-y",
    "-ss", "8.30", "-t", "42.50", "-i", str(FULL_WAV),
    "-af", "afade=t=in:st=0:d=0.04,afade=t=out:st=42.3:d=0.20",
    "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le",
    str(body_wav)
], check=True)

# Check RMS levels of both so they match cleanly
def get_rms(p):
    r = subprocess.run(
        ["ffmpeg", "-i", str(p), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True
    )
    for line in r.stderr.splitlines():
        if "mean_volume:" in line:
            return float(line.split("mean_volume:")[1].split("dB")[0].strip())
    return -24.0

rms_intro = get_rms(intro_wav)
rms_body = get_rms(body_wav)
print(f"RMS intro={rms_intro:.2f} dB, body={rms_body:.2f} dB")

# Match body level lightly if >2dB apart, otherwise keep natural
gain_db = max(-3.0, min(3.0, rms_intro - rms_body)) if abs(rms_intro - rms_body) > 1.5 else 0.0
print(f"Body gain adjustment: {gain_db:+.2f} dB")

# Concat intro (5.50s) + body (42.50s) + silence padding to 54.0s
subprocess.run([
    "ffmpeg", "-v", "error", "-y",
    "-i", str(intro_wav), "-i", str(body_wav),
    "-filter_complex",
    f"[0:a]afade=t=out:st=5.46:d=0.04[a0];"
    f"[1:a]volume={gain_db}dB[a1];"
    f"[a0][a1]concat=n=2:v=0:a=1,apad=whole_dur={TOTAL}[v]",
    "-map", "[v]", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le",
    str(voice_wav)
], check=True)

# Clean up tmp wavs
intro_wav.unlink(missing_ok=True)
body_wav.unlink(missing_ok=True)

# 2. Prepare BGM (005 piano/cello chamber track, trimmed to 54s, warm swell at transitions & ending)
bgm_wav = OUT_SND / "EP01_bgm.wav"
subprocess.run([
    "ffmpeg", "-v", "error", "-y",
    "-i", str(BGM_SRC),
    "-t", str(TOTAL),
    "-af",
    "volume='if(lt(t,4.8),0.26,if(lt(t,5.8),0.26+0.38*(t-4.8),if(lt(t,47.2),0.64,if(lt(t,49.0),0.64+0.36*(t-47.2)/1.8,1.0))))':eval=frame,"
    "afade=t=in:st=0:d=1.2,afade=t=out:st=51.8:d=2.2",
    "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le",
    str(bgm_wav)
], check=True)

# 3. Mix voice + BGM using 005's warm broadcast chain
mix_wav = OUT_SND / "EP01_mix.wav"
subprocess.run([
    "ffmpeg", "-v", "error", "-y",
    "-i", str(voice_wav), "-i", str(bgm_wav),
    "-filter_complex",
    "[0:a]highpass=f=78,equalizer=f=1800:t=q:w=1.1:g=1.0,"
    "acompressor=threshold=0.19:ratio=1.55:attack=15:release=190:makeup=1.15,"
    "pan=stereo|c0=c0|c1=c0[v];"
    "[1:a]volume=0.80[m];"
    "[v][m]amix=inputs=2:normalize=0,alimiter=limit=0.86:level=false:latency=1,"
    f"afade=t=out:st={TOTAL-1.0}:d=1.0[out]",
    "-map", "[out]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le",
    str(mix_wav)
], check=True)

# 4. Exact subtitle cues (synchronized to 0..5.5s intro + shifted full.json by -2.80s)
# Format: [start, end, lines[], highlight_bool]
# Note: during 0..5.5s original intro already has title; we still show subtle clean lower-third subtitle
# so viewers watching muted immediately catch the hook!
cues = [
    {"a": 1.47,  "b": 3.70,  "lines": ["저는 우리나라 책을 눈앞에 두고도"], "hi": False},
    {"a": 3.70,  "b": 5.42,  "lines": ["못 알아본 적이 있어요."], "hi": True},
    {"a": 6.06,  "b": 9.35,  "lines": ["유럽의 한 고서상이", "한국 책이라며 보여 주는데,"], "hi": False},
    {"a": 9.35,  "b": 12.45, "lines": ["거기에 중국 황제의 연호가", "적혀 있더군요."], "hi": False},
    {"a": 13.22, "b": 15.85, "lines": ["“그래서 제가 중국 책이라고 했지요.”"], "hi": True},
    {"a": 17.08, "b": 20.40, "lines": ["나중에 알고 보니", "그 고서상 말이 맞았어요."], "hi": True},
    {"a": 21.00, "b": 23.65, "lines": ["우리나라에서도 옛날 책에", "중국 연호를 썼다는 걸"], "hi": False},
    {"a": 23.65, "b": 26.15, "lines": ["제가 몰랐던 겁니다."], "hi": True},
    {"a": 26.96, "b": 29.15, "lines": ["우리 책을 저보다 그분이", "더 잘 알아보니"], "hi": False},
    {"a": 29.15, "b": 31.40, "lines": ["얼마나 부끄럽던지요."], "hi": True},
    {"a": 32.43, "b": 35.45, "lines": ["그때 제대로 좀 배워야겠다 싶어서"], "hi": False},
    {"a": 35.45, "b": 38.80, "lines": ["고려와 조선에 관한 자료를", "모으기 시작했습니다."], "hi": True},
    {"a": 40.65, "b": 43.75, "lines": ["여러분은 처음에", "왜 모으기 시작하셨어요?"], "hi": True},
    {"a": 44.54, "b": 47.65, "lines": ["지금도 그때와 같은 이유로", "모으고 계신가요?"], "hi": False},
]

(OUT_SND / "EP01_cues.json").write_text(json.dumps(cues, ensure_ascii=False, indent=2), encoding="utf-8")

# Write standard SRT too
def fmt_srt(t):
    h = int(t // 3600)
    m = int((t % 3600) // 60)
    s = int(t % 60)
    ms = int(round((t - int(t)) * 1000))
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

srt_lines = []
for idx, c in enumerate(cues, 1):
    srt_lines.append(f"{idx}\n{fmt_srt(c['a'])} --> {fmt_srt(c['b'])}\n" + "\n".join(c["lines"]) + "\n")
(OUT_FINAL / "EP01_눈앞의우리책을몰라본날.srt").write_text("\n".join(srt_lines), encoding="utf-8")

print("AUDIO_AND_CUES_OK")
