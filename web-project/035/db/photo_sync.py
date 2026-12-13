"""035 · 사진 올리기 — PC 사진 폴더(원본) → 구글 드라이브 폴더(대상). rsync 처럼 "바뀐 것만" 올린다.

순서 (실행할 때마다 똑같이):
  1. 변경 목록 만들기 — PC 폴더를 훑어 지난번과 비교한다.
       크기 · 수정 시각이 그대로면 "그대로" (파일을 열지도 않음). 다르면 MD5 를 재서
       새 사진 / 내용 바뀜 / 시각만 바뀜 / 드라이브에 이미 같은 사진 있음(연결만) / PC 에서 사라짐 으로 나눈다.
       목록은 state/photo-plan.json · photo-plan.csv 에 남는다 (설정 화면 「사진 올리기」에서 보임).
  2. 목록대로 올리기 — 새 사진은 드라이브의 같은 폴더 구조로 올리고, 바뀐 사진은 같은 드라이브 파일에
       내용만 바꿔 올린다 (파일 ID 그대로 → 홈페이지 링크가 안 깨짐). 여러 장을 같이 올린다 (photo_workers).
       25장마다 상태를 저장해서, 끊기거나 「멈추기」를 눌러도 다음 실행이 이어서 올린다.
  3. 품번별 사진 목록을 Firestore image_index 에 적는다 (바뀐 물건만) → 엑셀 동기화가 물건에 사진을 붙인다.

  1차: 아직 올린 적이 없으면 폴더 전체가 "새 사진" — 한 벌을 다 올린다 (드라이브에 같은 사진이 있으면 연결만).
  2차부터: 바뀐 것만 올린다.

쓰는 법:
  python photo_sync.py                 # 변경 목록 만들고 → 올리기
  python photo_sync.py --dry-run       # 변경 목록만 만들기 (드라이브 · DB 에 아무것도 안 씀)
  python photo_sync.py --login         # 드라이브 로그인 · 대상 폴더 확인
  python photo_sync.py --rescan        # 드라이브 목록을 처음부터 다시 읽음 (드라이브에서 직접 손댔을 때)
  python photo_sync.py --allow-trash   # 휴지통으로 보낼 것이 많아 멈췄을 때, 맞으면 이걸로
  python photo_sync.py --import-index drive-image-index.json   # 드라이브에 이미 있는 사진 목록만 DB 에 등록

안전장치:
  · 원본(PC) 폴더나 대상(드라이브) 폴더를 바꾸면 지난 기록을 버리고 새로 맞춘다 (지우지 않음 · 같은 사진은 연결만).
  · PC 폴더가 비어 있으면(외장 디스크가 빠짐 등) 아무것도 지우지 않고 멈춘다.
  · 휴지통으로 보낼 것이 photo_max_trash(기본 100장) 또는 20% 를 넘으면 멈춘다.
  · 휴지통은 trash_removed 를 켰을 때만. 드라이브 휴지통은 30일 안에 되살릴 수 있다.

파일 이름 규칙: 품번.jpg, 품번 (1).jpg, 품번 (2).jpg … — 같은 품번의 사진은 (번호) 순서로 나온다.
"""
import argparse
import csv
import datetime as dt
import hashlib
import json
import os
import re
import signal
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path, PurePosixPath

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from tj_excel import image_key  # noqa: E402

STATE_DIR = Path(os.environ.get('TJ_STATE_DIR') or HERE / 'state')   # 시험할 때만 다른 곳으로
CONFIG = Path(os.environ.get('TJ_CONFIG') or HERE / '설정.json')         # 시험할 때만 다른 설정 파일
STATE_FILE = STATE_DIR / 'photo-sync.json'
PLAN_FILE = STATE_DIR / 'photo-plan.json'
PLAN_CSV = STATE_DIR / 'photo-plan.csv'
PROGRESS_FILE = STATE_DIR / 'photo-progress.json'
ACCOUNT_FILE = STATE_DIR / 'drive-account.json'
LOCK_FILE = STATE_DIR / 'photo-sync.lock'
LOG_FILE = STATE_DIR / 'photo-sync.log'
FOLDER_MIME = 'application/vnd.google-apps.folder'
SCOPES = ['https://www.googleapis.com/auth/drive']
DEFAULT_EXT = ['.jpg', '.jpeg', '.png', '.tif', '.tiff', '.webp', '.heic', '.gif']
RESCAN_DAYS = 7
CHECKPOINT_FILES = 25
CHECKPOINT_SECONDS = 20
KINDS = ('new', 'updated', 'linked', 'touched', 'same', 'trash', 'missing')
KIND_KO = {'new': '새로 올림', 'updated': '내용 바뀜', 'linked': '연결만', 'touched': '시각만 바뀜',
           'same': '그대로', 'trash': '휴지통으로', 'missing': 'PC에 없음 (드라이브엔 둠)'}


class Stop(Exception):
    """안전장치에 걸려 멈춤 — 아무것도 지우지 않았다."""


def log(msg):
    line = f'{dt.datetime.now():%Y-%m-%d %H:%M:%S} {msg}'
    print(line, flush=True)
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    with open(LOG_FILE, 'a', encoding='utf-8') as f:
        f.write(line + '\n')


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + '.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    os.replace(tmp, path)


def init_config():
    p, ex = CONFIG, HERE / '설정.예시.json'
    if p.exists():
        print('설정.json 이 이미 있어요.')
    else:
        p.write_text(ex.read_text(encoding='utf-8'), encoding='utf-8')
        print('설정.json 을 만들었어요. 설정 화면(open_panel.bat)에서 사진 폴더 · 키 파일 경로를 넣어 주세요.')


def folder_id_from(text):
    """드라이브 폴더 주소나 ID → ID.  https://drive.google.com/drive/folders/1AbC…?usp=sharing → 1AbC…"""
    s = (text or '').strip()
    m = re.search(r'/folders/([\w-]{10,})', s) or re.search(r'[?&]id=([\w-]{10,})', s)
    if m:
        return m.group(1)
    return s if re.fullmatch(r'[\w-]{10,}', s) else ''


def load_config(need_folder=True):
    p = CONFIG
    if not p.exists():
        sys.exit('설정.json 이 없어요. setup_windows.bat 을 먼저 실행하거나, 설정 화면을 한 번 여세요.')
    cfg = json.loads(p.read_text(encoding='utf-8'))
    cfg.setdefault('extensions', DEFAULT_EXT)
    cfg.setdefault('trash_removed', False)
    cfg.setdefault('drive_root_name', 'TJKIM 소장품 사진')
    cfg.setdefault('photo_max_trash', 100)
    cfg.setdefault('photo_workers', 3)
    cfg['drive_root_folder_id'] = folder_id_from(cfg.get('drive_root_folder_id'))
    if need_folder and not cfg.get('photo_folder'):
        sys.exit('사진 폴더(원본)가 비어 있어요. 설정 화면 「사진 올리기」에서 넣어 주세요.')
    if cfg.get('photo_folder'):
        pf = Path(cfg['photo_folder']).expanduser()
        cfg['photo_folder'] = str(pf if pf.is_absolute() else (HERE / pf).resolve())   # 상대 경로는 프로그램 폴더 기준
    return cfg


def md5_of(path):
    h = hashlib.md5()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def photo_number(name):
    m = re.search(r'\((\d+)\)\.[^.]+$', name)
    return int(m.group(1)) if m else 0


def human(n):
    for u in ('B', 'KB', 'MB', 'GB'):
        if n < 1024 or u == 'GB':
            return f'{n:,.0f}{u}' if u in ('B', 'KB') else f'{n:,.1f}{u}'
        n /= 1024


# ── 드라이브 (진짜) ───────────────────────────────────
class Drive:
    """구글 드라이브 API 를 얇게 감싼 것. 시험에서는 같은 모양의 가짜를 쓴다.
    여러 장을 같이 올릴 때 연결이 섞이지 않도록 일하는 줄(스레드)마다 따로 연결한다."""

    def __init__(self, cfg):
        from google.auth.transport.requests import Request
        from google.oauth2.credentials import Credentials
        from google_auth_oauthlib.flow import InstalledAppFlow
        token = STATE_DIR / 'drive-token.json'
        client = Path(cfg.get('oauth_client_file') or 'client_secret.json').expanduser()
        client = client if client.is_absolute() else HERE / client
        creds = Credentials.from_authorized_user_file(str(token), SCOPES) if token.exists() else None
        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
            else:
                if not client.exists():
                    sys.exit(f'구글 OAuth 클라이언트 파일이 없어요: {client}  (설정 화면 「Firebase 설정 가이드」 5단계)')
                log('브라우저에서 구글 로그인을 해 주세요 (처음 한 번만).')
                creds = InstalledAppFlow.from_client_secrets_file(str(client), SCOPES).run_local_server(port=0)
            token.parent.mkdir(parents=True, exist_ok=True)
            token.write_text(creds.to_json(), encoding='utf-8')
        self.creds = creds
        self._local = threading.local()

    @property
    def s(self):
        if not hasattr(self._local, 's'):
            from googleapiclient.discovery import build
            self._local.s = build('drive', 'v3', credentials=self.creds, cache_discovery=False)
        return self._local.s

    def _x(self, req):
        return req.execute(num_retries=6)

    def whoami(self):
        return self._x(self.s.about().get(fields='user(emailAddress, displayName)')).get('user', {})

    def folder_info(self, folder_id):
        return self._x(self.s.files().get(fileId=folder_id, fields='id, name, mimeType, trashed', supportsAllDrives=True))

    def find_or_create_root(self, name, folder_id=None, create=True):
        if folder_id:
            return folder_id
        q = f"name = '{name.replace(chr(39), chr(92) + chr(39))}' and mimeType = '{FOLDER_MIME}' and 'root' in parents and trashed = false"
        got = self._x(self.s.files().list(q=q, fields='files(id)', pageSize=1)).get('files', [])
        return got[0]['id'] if got else (self.create_folder(name, 'root') if create else None)

    def list_children(self, folder_id):
        out, token = [], None
        while True:
            r = self._x(self.s.files().list(
                q=f"'{folder_id}' in parents and trashed = false", pageSize=1000, pageToken=token,
                fields='nextPageToken, files(id, name, mimeType, md5Checksum, size)',
                supportsAllDrives=True, includeItemsFromAllDrives=True))
            out += r.get('files', [])
            token = r.get('nextPageToken')
            if not token:
                return out

    def create_folder(self, name, parent):
        return self._x(self.s.files().create(body={'name': name, 'mimeType': FOLDER_MIME, 'parents': [parent]},
                                             fields='id', supportsAllDrives=True))['id']

    def upload(self, path, name, parent):
        from googleapiclient.http import MediaFileUpload
        media = MediaFileUpload(str(path), resumable=True, chunksize=8 << 20)
        return self._x(self.s.files().create(body={'name': name, 'parents': [parent]}, media_body=media,
                                             fields='id, md5Checksum', supportsAllDrives=True))

    def update_content(self, file_id, path):
        from googleapiclient.http import MediaFileUpload
        media = MediaFileUpload(str(path), resumable=True, chunksize=8 << 20)
        return self._x(self.s.files().update(fileId=file_id, media_body=media, fields='id, md5Checksum',
                                             supportsAllDrives=True))

    def trash(self, file_id):
        self._x(self.s.files().update(fileId=file_id, body={'trashed': True}, supportsAllDrives=True))


def open_drive(cfg):
    fake = os.environ.get('TJ_FAKE_DRIVE')          # 시험 · 화면 연습용: 구글 대신 내 컴퓨터의 가짜 드라이브
    if fake:
        sys.path.insert(0, str(HERE / 'test'))
        from fake_drive import FileDrive
        return FileDrive(fake)
    return Drive(cfg)


# ── 1. 변경 목록 만들기 ────────────────────────────────
def scan_local(root, exts):
    root = Path(root)
    exts = {e.lower() for e in exts}
    out = {}
    for p in root.rglob('*'):
        if p.suffix.lower() in exts and not p.name.startswith(('~$', '.')) and p.is_file():
            st = p.stat()
            out[PurePosixPath(p.relative_to(root)).as_posix()] = {'size': st.st_size, 'mtime': int(st.st_mtime)}
    return out


def list_drive_tree(drive, root_id):
    """드라이브 폴더 전체 → {'files': {상대경로: {id, md5}}, 'folders': {상대경로: id}}"""
    files, folders = {}, {'': root_id}
    queue = [('', root_id)]
    while queue:
        rel, fid = queue.pop()
        for f in drive.list_children(fid):
            path = f'{rel}/{f["name"]}' if rel else f['name']
            if f['mimeType'] == FOLDER_MIME:
                folders[path] = f['id']
                queue.append((path, f['id']))
            else:
                files[path] = {'id': f['id'], 'md5': f.get('md5Checksum')}
    return {'files': files, 'folders': folders}


def prepare(drive, cfg, state, rescan=False, dry=False):
    """원본 · 대상이 바뀌었는지 보고, 드라이브 목록을 준비한다."""
    src = str(Path(cfg['photo_folder']).resolve())
    want_root = cfg.get('drive_root_folder_id') or ''
    if state.get('src') and state['src'] != src:
        log(f'원본 폴더가 바뀌었어요 ({state["src"]} → {src}). 지난 기록을 버리고 새로 맞춥니다 — 지우는 것 없음, 같은 사진은 연결만.')
        state['files'] = {}
    if state.get('rootId') and (state.get('rootWanted') or '') != want_root:
        log('대상 드라이브 폴더가 바뀌었어요. 지난 기록을 버리고 새 폴더 기준으로 맞춥니다.')
        for k in ('files', 'tree', 'treeAt', 'rootId'):
            state.pop(k, None)
    state['src'] = src
    state['rootWanted'] = want_root
    if not state.get('rootId'):
        state['rootId'] = drive.find_or_create_root(cfg['drive_root_name'], want_root or None, create=not dry)
    if not state['rootId']:                       # 연습: 대상 폴더가 아직 없음 → 빈 폴더로 보고 목록만 만든다
        state['tree'] = {'files': {}, 'folders': {'': '(새 폴더)'}}
        return
    stale = state.get('treeAt') and (time.time() - state['treeAt']) > RESCAN_DAYS * 86400
    if rescan or state.get('dirty') or not state.get('tree') or stale:
        why = '지난번에 끝까지 못 올려서' if state.get('dirty') else '처음이라' if not state.get('tree') else ''
        log(f'드라이브 목록 읽는 중… {why}'.strip())
        state['tree'] = list_drive_tree(drive, state['rootId'])
        state['treeAt'] = time.time()
        log(f'드라이브: 사진 {len(state["tree"]["files"]):,}장 · 폴더 {len(state["tree"]["folders"]) - 1:,}개')


def make_plan(cfg, state, allow_trash=False):
    """PC 폴더 ↔ 지난 기록 ↔ 드라이브 목록 → 할 일 목록. 아무것도 쓰지 않는다."""
    root = Path(cfg['photo_folder'])
    if not root.is_dir():
        raise Stop(f'사진 폴더가 없어요: {root}  (외장 디스크 · 네트워크 드라이브가 연결됐는지 확인)')
    local = scan_local(root, cfg['extensions'])
    known = state.get('files', {})
    tree = state['tree']
    by_md5 = {}
    for path, f in tree['files'].items():
        if f.get('md5'):
            by_md5.setdefault(f['md5'], f['id'])
    actions, counts, pending = [], dict.fromkeys(KINDS, 0), {}
    nbytes = {'new': 0, 'updated': 0}
    first = not state.get('firstDoneAt')          # 1차(한 벌)가 끝날 때까지는 1차 — 중간에 끊겨 이어서 올릴 때도
    checked = 0
    total = len(local)
    for rel, st in sorted(local.items()):
        old = known.get(rel)
        if old and old['size'] == st['size'] and old['mtime'] == st['mtime']:
            counts['same'] += 1
            continue
        checked += 1
        if checked % 500 == 0:
            log(f'  사진 확인 중 {checked:,} / {total:,}')
        md5 = md5_of(root / rel)
        a = {'rel': rel, 'size': st['size'], 'mtime': st['mtime'], 'md5': md5}
        same_path = tree['files'].get(rel)
        if old and old.get('md5') == md5:
            a.update(kind='touched', id=old['id'])                       # 시각만 바뀜
        elif old:
            a.update(kind='updated', id=old['id'])                       # 내용이 바뀜 → 같은 ID 로 내용 교체
        elif same_path and same_path.get('md5') == md5:
            a.update(kind='linked', id=same_path['id'])                  # 드라이브 같은 자리에 이미 있음
        elif md5 in by_md5:
            a.update(kind='linked', id=by_md5[md5])                      # 다른 자리에 같은 사진이 있음
        elif same_path:
            a.update(kind='updated', id=same_path['id'])                 # 같은 이름인데 내용이 다름
        elif md5 in pending:
            a.update(kind='new', dupOf=pending[md5])                     # 같은 사진이 PC 에 두 장 → 한 번만 올리고 연결
        else:
            a.update(kind='new')
            pending[md5] = rel
        counts[a['kind']] += 1
        if a['kind'] in nbytes and not a.get('dupOf'):
            nbytes[a['kind']] += st['size']
        actions.append(a)

    gone = sorted(set(known) - set(local))
    if gone and cfg['trash_removed']:
        if not local:
            raise Stop('PC 사진 폴더에 사진이 하나도 없어요. 디스크가 빠졌거나 폴더를 잘못 넣은 것 같아 아무것도 지우지 않고 멈춥니다.')
        limit = int(cfg.get('photo_max_trash', 100))
        if not allow_trash and (len(gone) > limit or (len(known) >= 50 and len(gone) > 0.2 * len(known))):
            raise Stop(f'PC 에서 사라진 사진이 {len(gone):,}장이라 드라이브 휴지통으로 보내기 전에 멈춥니다 (기준 {limit}장 · 20%). '
                       '폴더가 맞는지 확인하고, 정말 지운 게 맞으면 「휴지통 허용하고 올리기」(--allow-trash)로 다시 실행하세요.')
    for rel in gone:
        kind = 'trash' if cfg['trash_removed'] else 'missing'
        counts[kind] += 1
        actions.append({'rel': rel, 'kind': kind, 'id': known[rel]['id'], 'size': known[rel].get('size', 0)})
    return {'at': dt.datetime.now().isoformat(timespec='seconds'), 'src': str(root), 'rootId': state['rootId'],
            'first': first, 'local': total, 'counts': counts, 'bytes': nbytes, 'actions': actions}


def save_plan(plan):
    write_json(PLAN_FILE, plan)
    with open(PLAN_CSV, 'w', encoding='utf-8-sig', newline='') as f:     # 엑셀로 바로 열리게 (BOM)
        w = csv.writer(f)
        w.writerow(['할 일', '파일 (원본 폴더 기준)', '크기(바이트)', '드라이브 파일 ID'])
        for a in plan['actions']:
            w.writerow([KIND_KO[a['kind']] + (' (같은 사진 연결)' if a.get('dupOf') else ''), a['rel'], a.get('size', ''), a.get('id', '')])


def plan_summary(plan):
    c, b = plan['counts'], plan['bytes']
    step = '1차 (한 벌 올리기)' if plan['first'] else '2차 (바뀐 것만)'
    return (f'변경 목록 [{step}] PC 사진 {plan["local"]:,}장 — 새로 올림 {c["new"]:,} ({human(b["new"])}) · 내용 바뀜 {c["updated"]:,} ({human(b["updated"])}) · '
            f'연결만 {c["linked"]:,} · 시각만 {c["touched"]:,} · 그대로 {c["same"]:,} · 휴지통 {c["trash"]:,} · PC에 없음 {c["missing"]:,}')


# ── 2. 목록대로 올리기 ─────────────────────────────────
def ensure_folder(drive, tree, rel_dir):
    if rel_dir in tree['folders']:
        return tree['folders'][rel_dir]
    parent_rel, _, name = rel_dir.rpartition('/')
    parent = ensure_folder(drive, tree, parent_rel)
    fid = drive.create_folder(name, parent)
    tree['folders'][rel_dir] = fid
    return fid


class Progress:
    def __init__(self, plan):
        work = [a for a in plan['actions'] if a['kind'] in ('new', 'updated')]
        self.d = {'phase': 'upload', 'startedAt': time.time(), 'updatedAt': time.time(), 'done': 0, 'total': len(work),
                  'bytesDone': 0, 'bytesTotal': sum(a['size'] for a in work), 'failed': 0, 'current': '', 'finished': False}
        self.last = 0
        self.save(force=True)

    def step(self, a, ok=True):
        self.d['done'] += 1
        self.d['bytesDone'] += a['size']
        self.d['failed'] += 0 if ok else 1
        self.d['current'] = a['rel']
        self.d['updatedAt'] = time.time()
        self.save()

    def save(self, force=False):
        if force or time.time() - self.last > 1:
            write_json(PROGRESS_FILE, self.d)
            self.last = time.time()

    def finish(self, msg):
        self.d.update(finished=True, message=msg, updatedAt=time.time())
        self.d.setdefault('phase', 'done')
        if self.d['phase'] == 'upload':
            self.d['phase'] = 'done'
        self.save(force=True)


def apply_plan(drive, cfg, state, plan):
    """할 일 목록을 실제로 한다. 25장 · 20초마다 상태를 저장 → 끊겨도 이어서."""
    known = state.setdefault('files', {})
    tree = state['tree']
    trashed = set(state.get('trashedIds', []))
    root = Path(cfg['photo_folder'])
    stats = dict(plan['counts'])
    state['dirty'] = True                         # 끝까지 못 가면 다음번에 드라이브 목록을 다시 읽는다
    save_state(state)

    def record(a, fid, md5):
        known[a['rel']] = {'size': a['size'], 'mtime': a['mtime'], 'md5': md5, 'id': fid}
        tree['files'][a['rel']] = {'id': fid, 'md5': md5}

    # 시각만 바뀜 · 연결만 → 드라이브에 쓸 것 없음
    for a in plan['actions']:
        if a['kind'] in ('touched', 'linked'):
            record(a, a['id'], a['md5'])

    # 새 사진 · 바뀐 사진 → 폴더 먼저 만들고, 여러 장을 같이 올린다
    work = [a for a in plan['actions'] if a['kind'] in ('new', 'updated')]
    for a in work:
        if a['kind'] == 'new':
            ensure_folder(drive, tree, a['rel'].rpartition('/')[0])
    prog = Progress(plan)
    uploads = [a for a in work if not a.get('dupOf')]
    dupes = [a for a in work if a.get('dupOf')]       # 같은 사진이 PC 에 두 장 → 첫 장을 올린 ID 로 연결

    def do(a):
        full = root / a['rel']
        if a['kind'] == 'updated':
            drive.update_content(a['id'], full)
            return a['id']
        rel_dir, _, name = a['rel'].rpartition('/')
        return drive.upload(full, name, tree['folders'][rel_dir])['id']

    failed, recorded = [], set()
    last_save, since_save = time.time(), 0
    workers = max(1, min(8, int(cfg.get('photo_workers', 3))))
    pool = ThreadPoolExecutor(max_workers=workers)
    futs = {}
    try:
        futs = {pool.submit(do, a): a for a in uploads}
        for fut in as_completed(futs):
            a = futs[fut]
            try:
                fid = fut.result()
            except Exception as e:                 # 한 장이 안 돼도 나머지는 계속 — 다음 실행 때 다시 시도
                failed.append(a)
                log(f'실패 {a["rel"]} — {str(e)[:200]}')
                prog.step(a, ok=False)
                continue
            record(a, fid, a['md5'])
            recorded.add(a['rel'])
            log(('올림 ' if a['kind'] == 'new' else '고침 ') + a['rel'])
            prog.step(a)
            since_save += 1
            if since_save >= CHECKPOINT_FILES or time.time() - last_save > CHECKPOINT_SECONDS:
                save_state(state)
                touch_lock()
                last_save, since_save = time.time(), 0
                log(f'  진행 {prog.d["done"]:,} / {prog.d["total"]:,} · {human(prog.d["bytesDone"])} / {human(prog.d["bytesTotal"])}')
    except SystemExit:                             # 「멈추기」
        prog.d['phase'] = 'stopped'
        prog.finish('멈춤 — 다음에 「목록대로 올리기」를 누르면 이어서 올려요')
        raise
    finally:                                       # 기다리던 것은 취소, 올리던 것은 마치고 기록해서 저장
        pool.shutdown(wait=True, cancel_futures=True)
        for fut, a in futs.items():
            if a['rel'] not in recorded and fut.done() and not fut.cancelled() and fut.exception() is None:
                record(a, fut.result(), a['md5'])
        save_state(state)
    for a in dupes:
        first = known.get(a['dupOf'])
        if first and first.get('md5') == a['md5']:
            record(a, first['id'], a['md5'])
            prog.step(a)
            log(f'연결 {a["rel"]} (PC 에 같은 사진이 또 있음)')
        else:
            failed.append(a)
            prog.step(a, ok=False)

    # PC 에서 사라진 사진 (다른 자리의 PC 사진이 같은 드라이브 파일을 쓰고 있으면 그 파일은 남긴다)
    gone = [a for a in plan['actions'] if a['kind'] == 'trash']
    for a in gone:
        known.pop(a['rel'], None)
        tree['files'].pop(a['rel'], None)
    in_use = {v['id'] for v in known.values()}
    for a in gone:
        if a['id'] not in in_use and a['id'] not in trashed:
            drive.trash(a['id'])
            trashed.add(a['id'])
        log(f'휴지통 {a["rel"]}')
    state['trashedIds'] = sorted(trashed)
    stats['failed'] = len(failed)
    if not failed:
        state.pop('dirty', None)
    state['lastRun'] = {'at': dt.datetime.now().isoformat(timespec='seconds'), 'first': plan['first'],
                        **{k: stats[k] for k in ('new', 'updated', 'linked', 'trash', 'failed')}}
    if not failed and not state.get('firstDoneAt'):
        state['firstDoneAt'] = state['lastRun']['at']           # 1차(한 벌) 끝 → 다음부터 2차
    save_state(state)
    msg = (f'사진: 새로 올림 {stats["new"]:,} · 고침 {stats["updated"]:,} · 연결 {stats["linked"]:,} · 그대로 {stats["same"]:,} · '
           f'휴지통 {stats["trash"]:,} · PC에 없음 {stats["missing"]:,}' + (f' · 실패 {len(failed):,} (다음 실행 때 다시 시도)' if failed else ''))
    prog.finish(msg)
    return stats


def sync_once(drive, cfg, state, dry=False, rescan=False, allow_trash=False):
    """변경 목록 만들기 + 올리기 한 번 (시험 · 다른 프로그램에서 부르기 쉽게). 결과 건수를 돌려준다."""
    cfg = {'photo_max_trash': 100, 'photo_workers': 3, **cfg}
    prepare(drive, cfg, state, rescan=rescan, dry=dry)
    plan = make_plan(cfg, state, allow_trash=allow_trash)
    if dry:
        return {**plan['counts'], 'trashed': plan['counts']['trash'], 'plan': plan}
    st = apply_plan(drive, cfg, state, plan)
    return {**st, 'trashed': st['trash'], 'plan': plan}


# ── 3. 품번별 사진 목록 → DB ─────────────────────────────
def group_files(pairs):
    """(드라이브 ID, 파일 이름) 들 → {물건 열쇠: [{id, name}] (번호 순)}.
    같은 물건에 같은 이름이 두 번 나오면 먼저 나온 것(PC 에서 올린 것)만 쓴다."""
    idx = {}
    for fid, name in pairs:
        key = image_key(name, filename=True)
        if key:
            idx.setdefault(key, []).append({'id': fid, 'name': name})
    for key, files in idx.items():
        seen_id, seen_name, uniq = set(), set(), []
        for f in files:
            if f['id'] in seen_id or f['name'].lower() in seen_name:
                continue
            seen_id.add(f['id'])
            seen_name.add(f['name'].lower())
            uniq.append(f)
        idx[key] = sorted(uniq, key=lambda f: (photo_number(f['name']), f['name']))
    return idx


def build_index(state):
    """대상 드라이브 폴더의 모든 사진 + (있으면) 미리 등록해 둔 드라이브 사진 목록 → 물건별 사진 목록"""
    trashed = set(state.get('trashedIds', []))
    pairs = [(f['id'], path.rpartition('/')[2]) for path, f in state.get('tree', {}).get('files', {}).items()]
    pairs += [(i, n) for i, n in state.get('imported', {}).get('pairs', []) if i not in trashed]
    return group_files(pairs)


def db_ready(cfg):
    if os.environ.get('FIRESTORE_EMULATOR_HOST') or os.environ.get('GOOGLE_APPLICATION_CREDENTIALS'):
        return True
    k = cfg.get('firebase_key_file')
    if not k:
        return False
    p = Path(k).expanduser()
    return (p if p.is_absolute() else HERE / p).is_file()


def write_index(cfg, state, idx, dry=False):
    """Firestore image_index 에 바뀐 물건만 쓴다. 사진이 다 없어진 물건은 빈 목록으로 남긴다."""
    old = state.get('index', {})
    changed = {k: v for k, v in idx.items() if old.get(k) != [f['id'] for f in v]}
    gone = [k for k in old if k not in idx]
    log(f'사진 목록: 물건 {len(idx):,}개 · 이번에 바뀐 것 {len(changed):,} · 사라진 것 {len(gone):,}')
    if dry or not (changed or gone):
        return len(changed) + len(gone)
    if not db_ready(cfg):
        log('DB 키 파일이 없어 사진 목록은 DB 에 쓰지 않았어요 (드라이브 올리기는 끝남).')
        return 0
    from google.cloud.firestore_v1 import SERVER_TIMESTAMP
    from tj_firebase import get_db
    db = get_db(cfg)
    items = [(k, v) for k, v in changed.items()] + [(k, []) for k in gone]
    for i in range(0, len(items), 400):
        batch = db.batch()
        for k, files in items[i:i + 400]:
            if not k or '/' in k:
                continue
            batch.set(db.collection('image_index').document(k), {'files': files, 'updatedAt': SERVER_TIMESTAMP})
        batch.commit()
        state.setdefault('index', {})
        for k, files in items[i:i + 400]:
            if files:
                state['index'][k] = [f['id'] for f in files]
            else:
                state['index'].pop(k, None)
        save_state(state)
    return len(items)


def import_index(cfg, path, dry=False):
    """이미 드라이브에 있는 사진을 그대로 쓸 때: admin001 형식 drive-image-index.json → image_index.
    PC 에서 올리지 않고, 드라이브 로그인도 필요 없다. 바뀐 물건만 쓴다.
    목록은 기억해 두었다가, 나중에 PC 에서 올린 사진과 합쳐서 쓴다 (먼저 등록한 사진이 빠지지 않게)."""
    src = json.loads(Path(path).read_text(encoding='utf-8'))
    pairs = [(f['id'], f['name']) for files in src.get('byFileKey', {}).values() for f in files]
    built = src.get('builtAt')
    when = dt.datetime.fromtimestamp(built / 1000).strftime('%Y-%m-%d %H:%M') if built else '?'
    log(f'드라이브 목록 파일: 사진 {len(pairs):,}장 (만든 때 {when})')
    state = load_state()
    state.setdefault('index', {})
    state['imported'] = {'file': str(path), 'builtAt': built, 'at': dt.datetime.now().isoformat(timespec='seconds'),
                         'pairs': [list(p) for p in pairs]}
    n = write_index(cfg, state, build_index(state), dry)
    if not dry:
        save_state(state)
    log(('연습 끝 — 쓸 것 ' if dry else '사진 목록 쓰기 ') + f'{n:,}건')
    return n


# ── 상태 파일 · 잠금 ───────────────────────────────────
def load_state():
    try:
        return json.loads(STATE_FILE.read_text(encoding='utf-8'))
    except (FileNotFoundError, ValueError):
        return {}


def save_state(state):
    write_json(STATE_FILE, state)


def touch_lock():
    try:
        LOCK_FILE.touch()
    except OSError:
        pass


def lock_busy():
    """다른 사진 올리기가 돌고 있나. 잠금 파일은 올리는 동안 20초마다 새로 찍힌다 → 10분 넘게 그대로면 죽은 것."""
    if not LOCK_FILE.exists():
        return False
    return time.time() - LOCK_FILE.stat().st_mtime < 600


def login(cfg):
    drive = open_drive(cfg)
    me = drive.whoami()
    info = {'email': me.get('emailAddress'), 'name': me.get('displayName'), 'at': dt.datetime.now().isoformat(timespec='seconds')}
    log(f'드라이브 로그인: {info["email"]}')
    fid = cfg.get('drive_root_folder_id')
    if fid:
        try:
            f = drive.folder_info(fid)
            ok = f.get('mimeType') == FOLDER_MIME and not f.get('trashed')
            info.update(destId=fid, destName=f.get('name'), destOk=ok)
            log(f'대상 폴더: 「{f.get("name")}」' + ('' if ok else ' — 폴더가 아니거나 휴지통에 있어요'))
        except Exception as e:
            info.update(destId=fid, destOk=False, destError=str(e)[:200])
            log(f'대상 폴더를 못 열었어요 — 이 계정에 권한이 있는지 확인: {str(e)[:200]}')
    else:
        info.update(destName=f'(새로 만듦) {cfg["drive_root_name"]}', destOk=True)
        log(f'대상 폴더 ID 가 비어 있어요 → 처음 올릴 때 내 드라이브에 「{cfg["drive_root_name"]}」 폴더를 만들어 씁니다.')
    write_json(ACCOUNT_FILE, info)
    return 0 if info.get('destOk') else 1


def main():
    ap = argparse.ArgumentParser(description='PC 사진 폴더 → 구글 드라이브 (PC 가 원본, 바뀐 것만)')
    ap.add_argument('--dry-run', action='store_true', help='변경 목록만 만들기 (아무것도 안 씀)')
    ap.add_argument('--rescan', action='store_true', help='드라이브 목록을 처음부터 다시 읽기')
    ap.add_argument('--allow-trash', action='store_true', help='휴지통으로 보낼 것이 많아도 멈추지 않음')
    ap.add_argument('--login', action='store_true', help='드라이브 로그인 · 대상 폴더 확인')
    ap.add_argument('--init-config', action='store_true', help='설정.json 만들기')
    ap.add_argument('--import-index', metavar='JSON', help='드라이브에 이미 있는 사진 목록(admin001 drive-image-index.json)을 DB 에 등록')
    a = ap.parse_args()
    if a.init_config:
        return init_config()
    if a.import_index:
        return import_index(load_config(need_folder=False), a.import_index, a.dry_run)
    if a.login:
        sys.exit(login(load_config(need_folder=False)))
    cfg = load_config()
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    if lock_busy():
        log('다른 사진 올리기가 아직 돌고 있어요. 이번 차례는 건너뜁니다.')
        return
    LOCK_FILE.write_text(str(os.getpid()))
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))   # 「멈추기」 → finally 에서 잠금 풀기
    try:
        state = load_state()
        state.setdefault('index', {})
        drive = open_drive(cfg)
        prepare(drive, cfg, state, rescan=a.rescan, dry=a.dry_run)
        plan = make_plan(cfg, state, allow_trash=a.allow_trash)
        save_plan(plan)
        log(plan_summary(plan))
        if a.dry_run:
            log('변경 목록만 만들었어요 (드라이브 · DB 에 쓰지 않음). 화면 「사진 올리기」 또는 state/photo-plan.csv 에서 볼 수 있어요.')
            return
        save_state(state)                          # 원본 · 대상 · 드라이브 목록 기억
        stats = apply_plan(drive, cfg, state, plan)
        write_index(cfg, state, build_index(state))
        save_state(state)
        if stats.get('failed'):
            sys.exit(2)
    except Stop as e:
        log('멈춤: ' + str(e))
        sys.exit(3)
    finally:
        LOCK_FILE.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
