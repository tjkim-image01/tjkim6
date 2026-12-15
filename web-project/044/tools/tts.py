#!/usr/bin/env python3
"""044 · 이야기 글을 기계 음성으로 만든다 (마이크로소프트 Edge 의 읽어 주기 음성, edge-tts).

  tools/.venv/bin/python tools/tts.py                  한국어, 음성이 없는 것만
  tools/.venv/bin/python tools/tts.py --langs all      아홉 언어 모두
  tools/.venv/bin/python tools/tts.py --keys a,b --langs ko,en
  tools/.venv/bin/python tools/tts.py --force          글이 같아도 다시 만든다

처음 한 번:  python3 -m venv tools/.venv && tools/.venv/bin/pip install edge-tts
글이 바뀐 것만 다시 만든다 (data/audio.json 에 글의 지문을 적어 둔다). 만든 뒤 node tools/build.mjs 를 돌린다.
"""
import argparse, asyncio, hashlib, json, os, subprocess, sys, tempfile

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = {  # 언어: (목소리, 빠르기)
    'ko': ('ko-KR-InJoonNeural', '-4%'),
    'en': ('en-US-AndrewNeural', '-4%'),
    'zh-CN': ('zh-CN-YunyangNeural', '-4%'),
    'zh-TW': ('zh-TW-YunJheNeural', '-4%'),
    'zh-HK': ('zh-HK-WanLungNeural', '-4%'),
    'vi': ('vi-VN-NamMinhNeural', '-4%'),
    'fr': ('fr-FR-HenriNeural', '-4%'),
    'de': ('de-DE-ConradNeural', '-4%'),
    'id': ('id-ID-ArdiNeural', '-4%'),
}

def load(path, default):
    try:
        with open(path, encoding='utf-8') as f: return json.load(f)
    except FileNotFoundError:
        return default

def texts(lang, items):
    """key → 읽을 글. 제목을 먼저 읽고 문단을 잇는다"""
    out = {}
    if lang == 'ko':
        for it in items: out[it['key']] = [it['title']] + it['script']
    else:
        t = load(os.path.join(SITE, 'data/i18n', f'{lang}.json'), {}).get('items', {})
        for it in items:
            x = t.get(it['key'])
            if x and x.get('script'): out[it['key']] = [x.get('title') or it['title']] + x['script']
    return out

async def speak(lang, key, parts, manifest, force, sem):
    import edge_tts
    voice, rate = VOICES[lang]
    text = '\n\n'.join(parts)
    digest = hashlib.sha1((voice + rate + text).encode('utf-8')).hexdigest()[:16]
    out = os.path.join(SITE, 'media/audio', lang, f'{key}.mp3')
    if not force and lang in ('ko', 'en') and os.path.exists(out):
        practice_file = 'typecast-practice.json' if lang == 'ko' else 'typecast-en-practice.json'
        practice = load(os.path.join(SITE, 'data', practice_file), {}).get(key, {})
        if practice.get('text_sha256') == hashlib.sha256(text.encode('utf-8')).hexdigest(): return 'same'
    if not force and os.path.exists(out) and manifest.get(lang, {}).get(key) == digest: return 'same'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    async with sem:
        for attempt in range(3):
            fd, tmp = tempfile.mkstemp(suffix='.mp3'); os.close(fd)
            try:
                await edge_tts.Communicate(text, voice, rate=rate).save(tmp)
                # 말소리에 맞게 줄인다 (모노 32kbps). 휴대폰 데이터를 아낀다
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-ac', '1', '-ar', '24000', '-b:a', '32k', out], check=True)
                manifest.setdefault(lang, {})[key] = digest
                print(f'만듦 {lang} {key}', flush=True)
                return 'made'
            except Exception as e:  # 연결이 끊기면 잠깐 쉬고 다시
                err = e
                await asyncio.sleep(2 + attempt * 3)
            finally:
                if os.path.exists(tmp): os.remove(tmp)
        print(f'실패 {lang} {key}: {err}', flush=True)
        return 'fail'

async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--langs', default='ko'); ap.add_argument('--keys', default=''); ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    data = load(os.path.join(SITE, 'data/items.json'), None)
    if not data: sys.exit('data/items.json 이 없습니다. 먼저 node tools/build.mjs')
    langs = list(VOICES) if a.langs == 'all' else [l for l in a.langs.split(',') if l in VOICES]
    keys = set(k for k in a.keys.split(',') if k)
    items = [it for it in data['items'] if not keys or it['key'] in keys]
    mpath = os.path.join(SITE, 'data/audio.json')
    manifest = load(mpath, {})
    sem = asyncio.Semaphore(4)
    jobs = [speak(lang, key, parts, manifest, a.force, sem) for lang in langs for key, parts in texts(lang, items).items()]
    res = await asyncio.gather(*jobs)
    with open(mpath, 'w', encoding='utf-8') as f: json.dump(manifest, f, ensure_ascii=False, indent=1, sort_keys=True)
    print(f"만든 것 {res.count('made')}, 그대로 {res.count('same')}, 실패 {res.count('fail')}")
    if res.count('fail'): sys.exit(1)

if __name__ == '__main__':
    asyncio.run(main())
