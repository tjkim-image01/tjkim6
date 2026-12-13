"""035 · 사진 올리기 시험 — 가짜 드라이브(test/fake_drive.py)로, 진짜 드라이브 · DB · 설정 파일은 건드리지 않는다.

  cd web-project/035/db
  uv run -q --with-requirements requirements.txt python test/photo_test.py
"""
import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))
TMP = Path(tempfile.mkdtemp(prefix='tj035-photo-'))
CFG, STATE, FAKE = TMP / '설정.json', TMP / 'state', TMP / 'fake-drive.json'
PH = TMP / 'photos'
results = []


def check(name, ok, detail=''):
    results.append(ok)
    print(('통과 ' if ok else '실패 ') + name + (f' — {detail}' if detail else ''), flush=True)


def config(**kw):
    c = {'photo_folder': str(PH), 'drive_root_folder_id': '', 'drive_root_name': '시험 사진', 'trash_removed': False,
         'photo_max_trash': 100, 'photo_workers': 3, 'extensions': ['.jpg', '.png']}
    if CFG.exists():
        c = json.loads(CFG.read_text(encoding='utf-8'))
    c.update(kw)
    CFG.write_text(json.dumps(c, ensure_ascii=False), encoding='utf-8')


def env(**kw):
    e = {k: v for k, v in os.environ.items() if k not in ('FIRESTORE_EMULATOR_HOST', 'GOOGLE_APPLICATION_CREDENTIALS')}
    e.update(TJ_CONFIG=str(CFG), TJ_STATE_DIR=str(STATE), TJ_FAKE_DRIVE=str(FAKE), PYTHONUNBUFFERED='1')
    e.update({k: str(v) for k, v in kw.items()})
    return e


def run(*args, **kw):
    r = subprocess.run([sys.executable, str(HERE / 'photo_sync.py'), *args], capture_output=True, text=True, env=env(**kw))
    return r.returncode, r.stdout + r.stderr


def drive():
    return json.loads(FAKE.read_text(encoding='utf-8')) if FAKE.exists() else {'files': {}, 'calls': []}


def calls(kind=None, since=0):
    c = drive()['calls'][since:]
    return [x for x in c if kind is None or x[0] == kind]


def ncalls():
    return len(drive()['calls'])


def plan():
    return json.loads((STATE / 'photo-plan.json').read_text(encoding='utf-8'))


def state():
    return json.loads((STATE / 'photo-sync.json').read_text(encoding='utf-8'))


def live_files(d=None):
    d = d or drive()
    return [f for f in d['files'].values() if not f.get('folder') and not f.get('trashed')]


def no_dupes_under(root_name=None):
    """같은 폴더에 같은 이름 사진이 두 장 이상 없나"""
    seen = set()
    for f in live_files():
        k = (f['parent'], f['name'])
        if k in seen:
            return False
        seen.add(k)
    return True


def last_line(out, word):
    return next((l for l in out.splitlines()[::-1] if word in l), out.strip().splitlines()[-1] if out.strip() else '')


# ── 사진 폴더 만들기: 60장 (하위 폴더 · 같은 사진 두 장 · 사진 아닌 파일) ──
for i in range(60):
    sub = PH / ('maps' if i < 30 else 'books/old')
    sub.mkdir(parents=True, exist_ok=True)
    (sub / f'TJ{i:04d}.jpg').write_bytes(f'photo-{i}'.encode() * 50)
(PH / 'maps' / 'TJ0000 (1).jpg').write_bytes(b'photo-0' * 50)          # TJ0000.jpg 와 같은 내용
(PH / 'maps' / '메모.txt').write_text('사진 아님')
(PH / '.hidden.jpg').write_bytes(b'x')
config()

import photo_sync  # noqa: E402

# 0. 주소 → ID
check('드라이브 폴더 주소에서 ID 만 남김',
      photo_sync.folder_id_from('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMn?usp=sharing') == '1AbCdEfGhIjKlMn'
      and photo_sync.folder_id_from('1AbCdEfGhIjKlMn') == '1AbCdEfGhIjKlMn' and photo_sync.folder_id_from('아무거나') == '')

# 1. 1차 변경 목록
code, out = run('--dry-run')
p = plan()
check('1차 목록: 61장 전부 "새로 올림" (같은 사진 1장은 연결 표시)', code == 0 and p['first'] and p['counts']['new'] == 61
      and sum(1 for a in p['actions'] if a.get('dupOf')) == 1, last_line(out, '변경 목록'))
check('목록만 만들 때는 드라이브에 아무것도 안 함 (폴더도 안 만듦)', ncalls() == 0, str(calls()[:3]))
check('목록 CSV (엑셀용) 생김', (STATE / 'photo-plan.csv').read_text(encoding='utf-8-sig').count('\n') == 62)
check('사진 아닌 파일 · 숨김 파일은 뺌', not any(a['rel'].endswith(('.txt', '.hidden.jpg')) for a in p['actions']))

# 2. 1차 올리기 (3장씩 같이)
code, out = run()
st = state()
check('1차 올리기: 60장 올리고 같은 사진 1장은 연결만', code == 0 and len(calls('upload')) == 60 and len(st['files']) == 61,
      last_line(out, '사진:'))
check('1차 올리기: 하위 폴더 구조 그대로 (maps · books/old)', {c[1] for c in calls('folder')} >= {'시험 사진', 'maps', 'books', 'old'})
check('1차 끝 표시 · 진행 100%', bool(st.get('firstDoneAt')) and not st.get('dirty')
      and json.loads((STATE / 'photo-progress.json').read_text())['done'] == 61)
check('같은 사진 두 장은 같은 드라이브 파일', st['files']['maps/TJ0000.jpg']['id'] == st['files']['maps/TJ0000 (1).jpg']['id'])

# 3. 2차: 바뀐 것 없음
n0 = ncalls()
code, out = run('--dry-run')
check('2차 목록: 바뀐 것 없음', code == 0 and not plan()['first'] and plan()['counts']['same'] == 61 and not plan()['actions'],
      last_line(out, '변경 목록'))
code, out = run()
check('2차 올리기: 드라이브에 아무것도 안 함', code == 0 and ncalls() == n0)

# 4. 고침 · 시각만 · 새 사진
time.sleep(1.1)
(PH / 'maps' / 'TJ0001.jpg').write_bytes(b'photo-1-new-version' * 40)
os.utime(PH / 'maps' / 'TJ0002.jpg')                                       # 내용 그대로, 시각만
(PH / 'maps' / 'TJ0100.jpg').write_bytes(b'brand-new' * 40)
code, out = run('--dry-run')
c = plan()['counts']
check('변경 목록: 고침 1 · 시각만 1 · 새로 1', (c['updated'], c['touched'], c['new'], c['same']) == (1, 1, 1, 59), str(c))
n0 = ncalls()
code, out = run()
new_calls = calls(since=n0)
check('바뀐 것만 올림: 내용 교체 1 + 새로 1 (시각만 바뀐 건 안 올림)',
      code == 0 and sorted(x[0] for x in new_calls) == ['update', 'upload'], str(new_calls))
check('고친 사진은 같은 드라이브 ID 그대로', state()['files']['maps/TJ0001.jpg']['id'] == st['files']['maps/TJ0001.jpg']['id'])

# 5. 끊김: 10장 중 3장 올리고 연결이 끊김 → 다음 실행이 나머지만
for i in range(200, 210):
    (PH / 'maps' / f'TJ{i:04d}.jpg').write_bytes(f'batch-{i}'.encode() * 40)
done_before = len(calls('upload')) + len(calls('update'))
config(photo_workers=1)
code, out = run(TJ_FAKE_FAIL_AFTER=done_before + 3)
config(photo_workers=3)
st = state()
check('끊김: 실패를 알리고(코드 2) 올린 3장은 기록', code == 2 and sum(1 for k in st['files'] if 'TJ02' in k) == 3 and st.get('dirty'),
      f'code={code} 기록={sum(1 for k in st["files"] if "TJ02" in k)} ' + last_line(out, '사진:'))
code, out = run()
check('다시 실행: 나머지 7장만 올림 · 같은 사진 두 번 안 올림',
      code == 0 and len(calls('upload')) == done_before - 1 + 10 + 0 and no_dupes_under() and not state().get('dirty'),
      f'uploads={len(calls("upload"))} ' + last_line(out, '사진:'))

# 6. 「멈추기」(SIGTERM) 중간에 → 다음 실행이 이어서, 중복 없음
for i in range(300, 340):
    (PH / 'books' / 'old' / f'TJ{i:04d}.jpg').write_bytes(f'stop-{i}'.encode() * 40)
proc = subprocess.Popen([sys.executable, str(HERE / 'photo_sync.py')], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                        env=env(TJ_FAKE_DELAY=0.4), start_new_session=True)
time.sleep(2.0)
os.killpg(proc.pid, signal.SIGTERM)
proc.wait(timeout=30)
half = sum(1 for x in calls('upload') if x[1].startswith('TJ03'))
lock_left = (STATE / 'photo-sync.lock').exists()
code, out = run()
total = sum(1 for x in calls('upload') if x[1].startswith('TJ03'))
check('멈추기: 중간까지 올라가고 잠금은 풀림', 0 < half < 40 and not lock_left, f'멈출 때 {half}장')
check('멈춘 뒤 다시: 나머지만 올려 40장 · 중복 없음', code == 0 and total == 40 and no_dupes_under(), f'{total}장 ' + last_line(out, '사진:'))

# 7. 원본 폴더를 옮김 (같은 사진) → 다시 올리지 않고 연결만, 지우지도 않음
PH2 = TMP / 'photos-moved'
shutil.copytree(PH, PH2)
config(photo_folder=str(PH2), trash_removed=True)
n0 = ncalls()
code, out = run()
check('원본 폴더 바꿈: 올리기 · 휴지통 0, 전부 연결만', code == 0 and ncalls() == n0 and '원본 폴더가 바뀌었어요' in out, last_line(out, '사진:'))

# 8. 원본 폴더가 비어 있음 (디스크 빠짐) → 멈춤, 아무것도 안 지움
EMPTY = TMP / 'empty'
EMPTY.mkdir()
config(photo_folder=str(EMPTY))
code, out = run()
check('빈 폴더: 원본이 바뀐 걸로 보고 지우지 않음', code == 0 and not calls('trash'), last_line(out, '사진:'))
config(photo_folder=str(PH2))
run()                                                   # 다시 원래 폴더 (연결만)
shutil.rmtree(PH2 / 'maps')
PH2.joinpath('maps').mkdir()
code, out = run()
check('많이 사라짐(40장 이상): 휴지통 전에 멈춤 (코드 3)', code == 3 and '멈춤' in out and not calls('trash'), last_line(out, '멈춤'))
code, out = run('--allow-trash')
check('--allow-trash: 휴지통으로 보냄 (같은 사진을 쓰는 다른 파일이 없을 때만)', code == 0 and len(calls('trash')) >= 40, f'trash={len(calls("trash"))}')
# 모든 사진이 사라진 경우는 make_plan 이 따로 막는다
st0 = {'files': {'a.jpg': {'size': 1, 'mtime': 1, 'md5': 'x', 'id': 'X'}}, 'tree': {'files': {}, 'folders': {'': 'R'}}, 'rootId': 'R'}
try:
    photo_sync.make_plan({'photo_folder': str(EMPTY), 'extensions': ['.jpg'], 'trash_removed': True}, st0)
    check('PC 폴더가 텅 비면 멈춤', False)
except photo_sync.Stop as e:
    check('PC 폴더가 텅 비면 멈춤', '하나도 없어요' in str(e))

# 9. 대상 폴더를 바꿈 → 새 폴더에 한 벌 다시
sys.path.insert(0, str(HERE / 'test'))
from fake_drive import FileDrive  # noqa: E402
newdest = FileDrive(str(FAKE)).create_folder('새 대상', 'root')
config(drive_root_folder_id=f'https://drive.google.com/drive/folders/{newdest}?usp=sharing')
n_up = len(calls('upload'))
code, out = run()
local_n = sum(1 for p in PH2.rglob('*.jpg'))
check('대상 바꿈: 새 폴더에 한 벌 다시 올림 (같은 사진은 한 번)', code == 0 and '대상 드라이브 폴더가 바뀌었어요' in out
      and 0 < len(calls('upload')) - n_up <= local_n and state()['rootId'] == newdest, last_line(out, '사진:'))

# 10. 로그인 · 대상 확인 (가짜)
code, out = run('--login')
acc = json.loads((STATE / 'drive-account.json').read_text(encoding='utf-8'))
check('로그인 · 대상 폴더 이름 확인', code == 0 and acc['destOk'] and acc['destName'] == '새 대상', str(acc))
config(drive_root_folder_id='1NoSuchFolder0000')
code, out = run('--login')
check('없는 대상 폴더는 알려 줌', code == 1 and '못 열었어요' in out)
config(drive_root_folder_id=newdest)

# 11. 잠금: 다른 실행이 돌고 있으면 건너뜀, 오래된 잠금은 무시
(STATE / 'photo-sync.lock').write_text('999999')
code, out = run()
check('다른 실행 중이면 건너뜀', '건너뜁니다' in out)
old = time.time() - 1200
os.utime(STATE / 'photo-sync.lock', (old, old))
code, out = run()
check('20분 넘은 잠금은 죽은 것으로 보고 실행', '건너뜁니다' not in out and code == 0)

# 12. 사진 목록 합치기: 미리 등록한 드라이브 목록 + PC 에서 올린 것
s = {'tree': {'files': {'maps/AB1.jpg': {'id': 'PC1'}, 'maps/AB1 (1).jpg': {'id': 'PC2'}}},
     'imported': {'pairs': [['OLD1', 'AB1.jpg'], ['OLD9', 'ZZ9.jpg'], ['GONE', 'YY1.jpg']]}, 'trashedIds': ['GONE']}
idx = photo_sync.build_index(s)
check('목록 합치기: 미리 등록한 물건(ZZ9)도 남고, 같은 이름은 PC 것 · 휴지통 간 것은 뺌',
      [f['id'] for f in idx['ab1']] == ['PC1', 'PC2'] and 'zz9' in idx and 'yy1' not in idx, json.dumps(idx, ensure_ascii=False))

print(f'\n{sum(results)}/{len(results)} 통과')
shutil.rmtree(TMP, ignore_errors=True)
sys.exit(0 if all(results) else 1)
