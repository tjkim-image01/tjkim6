"""035 · 동기화 시나리오 시험 — Firestore 에뮬레이터에서만 (진짜 DB · 드라이브는 건드리지 않음)

  cd web-project/035/db
  npx firebase emulators:exec --only firestore --project demo-tjkim-035 \
    "uv run -q --with-requirements requirements.txt python test/scenario_test.py 원본.xlsx"

엑셀 사본 · 상태 파일은 임시 폴더에만 만든다.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import openpyxl

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))
assert os.environ.get('FIRESTORE_EMULATOR_HOST'), '에뮬레이터 안에서만 돌린다'

SRC = Path(sys.argv[1]).resolve()
TMP = Path(tempfile.mkdtemp(prefix='tj035-'))
os.environ['TJ_STATE_DIR'] = str(TMP / 'state')
results = []


def check(name, ok, detail=''):
    results.append(ok)
    print(('통과 ' if ok else '실패 ') + name + (f' — {detail}' if detail else ''))


def run_sync(xlsx, *extra, state=None):
    env = dict(os.environ)
    if state:
        env['TJ_STATE_DIR'] = state
    r = subprocess.run([sys.executable, str(HERE / 'sync_excel.py'), str(xlsx), *extra],
                       capture_output=True, text=True, env=env)
    return r.returncode, r.stdout + r.stderr


from tj_firebase import get_db  # noqa: E402
db = get_db({})


def count(coll, *where):
    q = db.collection(coll)
    if where:
        q = q.where(*where)
    return q.count().get()[0][0].value


# ── 사진 올리기 (가짜 드라이브) ───────────────────────
import photo_sync  # noqa: E402


class FakeDrive:
    def __init__(self):
        self.n = 0
        self.files = {}          # id → {name, parent, md5, folder}
        self.calls = []

    def _id(self):
        self.n += 1
        return f'F{self.n:05d}'

    def find_or_create_root(self, name, folder_id=None, create=True):
        return 'ROOT'

    def list_children(self, fid):
        return [{'id': i, 'name': f['name'], 'mimeType': photo_sync.FOLDER_MIME if f['folder'] else 'image/jpeg',
                 'md5Checksum': f.get('md5')} for i, f in self.files.items() if f['parent'] == fid]

    def create_folder(self, name, parent):
        i = self._id(); self.files[i] = {'name': name, 'parent': parent, 'folder': True}; self.calls.append(('folder', name)); return i

    def upload(self, path, name, parent):
        i = self._id(); self.files[i] = {'name': name, 'parent': parent, 'folder': False, 'md5': photo_sync.md5_of(path)}
        self.calls.append(('upload', name)); return {'id': i}

    def update_content(self, fid, path):
        self.files[fid]['md5'] = photo_sync.md5_of(path); self.calls.append(('update', self.files[fid]['name'])); return {'id': fid}

    def trash(self, fid):
        self.files.pop(fid); self.calls.append(('trash', fid))


wb = openpyxl.load_workbook(SRC, read_only=True)
codes = []
for row in wb['Maps'].iter_rows(min_row=2, max_row=40, values_only=True):
    if row[3]:
        codes.append(str(row[3]).strip())
wb.close()
A, B, C, D = codes[:4]

photos = TMP / 'photos'
(photos / 'maps').mkdir(parents=True)
(photos / 'maps' / f'{A}.jpg').write_bytes(b'photo-A-1')
(photos / 'maps' / f'{A} (1).jpg').write_bytes(b'photo-A-2')
(photos / 'maps' / f'{B}.jpg').write_bytes(b'photo-B')
(photos / 'old').mkdir()
(photos / 'old' / 'readme.txt').write_text('사진 아님')

drive = FakeDrive()
existing = drive.create_folder('예전폴더', 'ROOT')
drive.files['OLD1'] = {'name': f'{B}.jpg', 'parent': existing, 'folder': False, 'md5': photo_sync.md5_of(photos / 'maps' / f'{B}.jpg')}
drive.files['OLD2'] = {'name': f'{C}.jpg', 'parent': existing, 'folder': False, 'md5': 'zzz'}   # 드라이브에만 있는 사진
drive.calls.clear()

cfg = {'photo_folder': str(photos), 'extensions': photo_sync.DEFAULT_EXT, 'trash_removed': True, 'drive_root_name': 'x'}
state = {'index': {}}
st = photo_sync.sync_once(drive, cfg, state)
check('사진 1회: 새 사진 2장 올림 · 드라이브에 같은 사진 1장은 연결만', st['new'] == 2 and st['linked'] == 1, str(st))
check('사진 1회: 하위 폴더 maps 를 드라이브에 만듦', ('folder', 'maps') in drive.calls)
idx = photo_sync.build_index(state)
check('사진 목록: 번호 순서 (A.jpg → A (1).jpg)', [f['name'] for f in idx[A.lower()]] == [f'{A}.jpg', f'{A} (1).jpg'])
check('사진 목록: 드라이브에만 있는 사진도 포함', C.lower() in idx)
photo_sync.write_index(cfg, state, idx)
check('image_index 에 물건 3개 기록', count('image_index') == 3, str(count('image_index')))

drive.calls.clear()
st = photo_sync.sync_once(drive, cfg, state)
check('사진 2회: 바뀐 것 없으면 아무것도 안 올림', st['new'] == 0 and st['updated'] == 0 and not drive.calls, str(st))
check('사진 2회: image_index 다시 쓰지 않음', photo_sync.write_index(cfg, state, photo_sync.build_index(state)) == 0)

# ── 엑셀 동기화 ─────────────────────────────────────
x1 = TMP / 'v1.xlsx'
_wb = openpyxl.load_workbook(SRC)
_wb.save(x1)
code, out = run_sync(x1)
n_total = count('items')
check('엑셀 1회: 전부 올라감', code == 0 and n_total == count('items_private') and n_total > 9000, f'code={code} n={n_total} ' + ' | '.join(l for l in out.splitlines() if not l.startswith(('I1', 'W1', 'E1')))[-300:])
check('엑셀 1회: 사진 있는 물건만 공개 (A · B · C)', count('items', 'published', '==', True) == 3, str(count('items', 'published', '==', True)))
a_doc = db.collection('items').document(A).get().to_dict()
check('공개 문서에 내부 열 없음', not ({'seller', 'costKr', 'location', 'salePriceUsd'} & set(a_doc)), ','.join(sorted(a_doc)))
check('사진 ID 가 물건에 붙음', len(a_doc['images']) == 2)

code, out = run_sync(x1)
check('엑셀 2회: 그대로면 아무것도 안 씀', '바뀐 것 없음' in out, ' | '.join(l for l in out.splitlines() if not l.startswith(('I1', 'W1', 'E1')))[-400:])

# 엑셀 고치기: 제목 1건 고침 · 2줄 지움 · 1줄 추가
x2 = TMP / 'v2.xlsx'
wb = openpyxl.load_workbook(x1)
ws = wb['Maps']
hdr = [c.value for c in ws[1]]
ti, ki = hdr.index('TITLE'), hdr.index('Item No.')
ws.cell(row=2, column=ti + 1).value = '제목을 고쳤음'
changed_id = str(ws.cell(row=2, column=ki + 1).value).strip()
deleted = [str(ws.cell(row=r, column=ki + 1).value).strip() for r in (30, 31)]
ws.delete_rows(30, 2)
ws.append(['T1', None, None, 'TEST-NEW-0001', '새로 넣은 지도', 'Tester', 'MAP', '1900'])
wb.save(x2)
code, out = run_sync(x2)
last = out.strip().splitlines()
plan_line = next((l for l in last if l.startswith('추가')), '')
import re as _re
_w = int(_re.search(r'쓰기 ([\d,]+)건', plan_line).group(1).replace(',', '')) if '쓰기' in plan_line else -1
check('엑셀 3회: 추가 1 · 고침 1 · 지움 2 만 씀 (쓰기 10건 안쪽)', plan_line.startswith('추가 1 · 고침 1 · 지움 2') and 0 < _w <= 10, plan_line)
check('고친 제목이 DB 에 들어감', db.collection('items').document(changed_id).get().to_dict()['title'] == '제목을 고쳤음')
check('지운 줄은 DB 에서도 지워짐 (공개 · 내부 모두)',
      not any(db.collection(c).document(d).get().exists for c in ('items', 'items_private') for d in deleted))
check('새 줄이 DB 에 들어감', db.collection('items').document('TEST-NEW-0001').get().exists)

# 많이 지우면 멈춤
x3 = TMP / 'v3.xlsx'
wb = openpyxl.load_workbook(x2)
wb['Prints'].delete_rows(2, 150)
wb.save(x3)
before = count('items')
code, out = run_sync(x3)
check('150줄 지우면 멈춤 (실수 방지)', code != 0 and '멈춤' in out and count('items') == before, out.strip().splitlines()[-1])
code, out = run_sync(x3, '--allow-delete')
check('--allow-delete 면 지움', code == 0 and count('items') == before - 150, str(count('items')))

# 사진이 새로 생기면 엑셀이 그대로여도 반영
(photos / 'maps' / f'{D}.jpg').write_bytes(b'photo-D')
photo_sync.sync_once(drive, cfg, state)
photo_sync.write_index(cfg, state, photo_sync.build_index(state))
code, out = run_sync(x3)
check('사진만 늘어도 물건 공개로 바뀜', db.collection('items').document(D).get().to_dict()['published'] is True,
      next((l for l in out.splitlines() if l.startswith('추가')), out.strip()))

# PC 에서 사진 지우면 (trash_removed=true) 드라이브 휴지통 + 비공개로
(photos / 'maps' / f'{D}.jpg').unlink()
st = photo_sync.sync_once(drive, cfg, state)
photo_sync.write_index(cfg, state, photo_sync.build_index(state))
run_sync(x3)
check('PC 에서 지운 사진 → 휴지통 · 물건 비공개', st['trashed'] == 1 and db.collection('items').document(D).get().to_dict()['published'] is False, str(st))

# 다른 컴퓨터 (상태 파일 없음) → DB 에서 상태를 다시 읽고 바뀐 것 없음
code, out = run_sync(x3, state=str(TMP / 'other-pc'))
plan_line = next((l for l in out.splitlines() if l.startswith('추가')), out.strip())
check('다른 컴퓨터에서 처음 실행: DB 를 읽어 맞추고 쓰지 않음', plan_line.startswith('추가 0 · 고침 0 · 지움 0'), plan_line)

# 관리자 추가
code, out = run_sync(x3, '--add-admin', 'Boss@Example.com')
check('관리자 추가 (소문자로)', db.collection('admins').document('boss@example.com').get().exists)

shutil.rmtree(TMP, ignore_errors=True)
print(f'\n{sum(results)}/{len(results)} 통과')
sys.exit(0 if all(results) else 1)
