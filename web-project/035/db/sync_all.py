"""035 · 전체 동기화 — 사진 먼저 올리고, 그 사진 목록으로 엑셀을 DB 에 맞춘다.
자동 실행(윈도우 작업 스케줄러 · 맥 launchd)과 설정 화면의 "지금 실행"이 이 파일을 부른다.
기록은 state/runs/ 에 남는다.
"""
import datetime as dt
import json
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
STATE_DIR = Path(os.environ.get('TJ_STATE_DIR') or HERE / 'state')
RUNS = STATE_DIR / 'runs'


def run(name, args):
    RUNS.mkdir(parents=True, exist_ok=True)
    started = dt.datetime.now()
    env = dict(os.environ, PYTHONUNBUFFERED='1', PYTHONIOENCODING='utf-8')
    p = subprocess.Popen([sys.executable, str(HERE / name), *args], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                         text=True, encoding='utf-8', errors='replace', cwd=str(HERE), env=env)
    lines = []
    for line in p.stdout:                       # 설정 화면에서 바로 보이게 한 줄씩 넘긴다
        print(line, end='', flush=True)
        lines.append(line.rstrip())
        del lines[:-200]
    p.wait()
    rec = {'job': name, 'at': started.isoformat(timespec='seconds'), 'seconds': (dt.datetime.now() - started).seconds,
           'code': p.returncode, 'tail': [l for l in lines if l.strip()][-15:]}
    (RUNS / f'last-{name.replace(".py", "")}.json').write_text(json.dumps(rec, ensure_ascii=False), encoding='utf-8')
    with open(RUNS / 'history.jsonl', 'a', encoding='utf-8') as f:
        f.write(json.dumps({k: rec[k] for k in ('job', 'at', 'seconds', 'code')} | {'last': rec['tail'][-1:] }, ensure_ascii=False) + '\n')
    return p.returncode


def main():
    which = sys.argv[1] if len(sys.argv) > 1 else 'all'
    cfg = {}
    p = Path(os.environ.get('TJ_CONFIG') or HERE / '설정.json')
    if p.exists():
        cfg = json.loads(p.read_text(encoding='utf-8'))
    code = 0
    extra = sys.argv[2:]                         # 예: photos --allow-trash
    if which in ('all', 'photos') and cfg.get('photo_folder'):
        code |= run('photo_sync.py', extra)
    elif which == 'photos':
        print('사진 폴더(원본)가 비어 있어 사진 올리기는 건너뜁니다.')
    if which in ('all', 'excel'):
        code |= run('sync_excel.py', [])
    sys.exit(code)


if __name__ == '__main__':
    main()
