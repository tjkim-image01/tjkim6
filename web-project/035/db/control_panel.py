"""035 · 동기화 설정 화면 — 이 컴퓨터에서만 열리는 작은 웹 페이지.

  python control_panel.py          → 브라우저에서 http://127.0.0.1:8735 이 열린다
  (윈도우: open_panel.bat 더블클릭)

할 수 있는 것: 엑셀 · 사진 폴더 위치, DB(Firebase 프로젝트 · 키 파일) 위치, 자동 실행 시간,
지금 실행, 최근 기록 보기, 관리자 계정 추가/빼기.
이 컴퓨터(127.0.0.1)에서만 열리고, 페이지가 준 토큰이 있어야 바꿀 수 있다.
서비스 계정 키는 경로만 다루고 내용(비밀 키)은 화면에 보여 주지 않는다.
"""
import json
import os
import platform
import plistlib
import re
import secrets
import signal
import time
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent
CONFIG = Path(os.environ.get('TJ_CONFIG') or HERE / '설정.json')
EXAMPLE = HERE / '설정.예시.json'
STATE_DIR = Path(os.environ.get('TJ_STATE_DIR') or HERE / 'state')
PORT = int(os.environ.get('TJ_PANEL_PORT', '8735'))
TOKEN = secrets.token_urlsafe(24)
TASK_NAME = 'TJKIM sync'
LAUNCHD_LABEL = 'com.tjkim.collection.sync'
IS_WIN = platform.system() == 'Windows'
IS_MAC = platform.system() == 'Darwin'

FIELDS = {   # 화면에서 바꿀 수 있는 칸과 기본값
    'firebase_key_file': '', 'excel_folder': '../엑셀원본', 'max_delete': 100, 'max_writes_per_run': 19500,
    'photo_folder': '', 'drive_root_folder_id': '', 'drive_root_name': 'TJKIM 소장품 사진',
    'oauth_client_file': 'client_secret.json', 'trash_removed': False, 'photo_max_trash': 100, 'photo_workers': 3,
    'extensions': ['.jpg', '.jpeg', '.png', '.tif', '.tiff', '.webp', '.heic', '.gif'],
    'schedule': {'mode': 'off', 'minutes': 30, 'time': '02:00', 'what': 'all'},
}
jobs = {}            # 지금 실행 중인 일: 이름 → {'proc', 'out'}
lock = threading.Lock()


def resolve(p):
    if not p:
        return None
    p = Path(str(p)).expanduser()
    return p if p.is_absolute() else (HERE / p).resolve()


def load_cfg():
    cfg = json.loads(CONFIG.read_text(encoding='utf-8')) if CONFIG.exists() else {}
    for k, v in FIELDS.items():
        cfg.setdefault(k, v)
    return cfg


def save_cfg(new):
    cfg = load_cfg()
    for k in FIELDS:
        if k in new:
            cfg[k] = new[k]
    cfg['max_delete'] = max(1, int(cfg['max_delete']))
    cfg['max_writes_per_run'] = max(100, min(19800, int(cfg['max_writes_per_run'])))
    cfg['photo_max_trash'] = max(1, int(cfg['photo_max_trash'] or 100))
    cfg['photo_workers'] = max(1, min(8, int(cfg['photo_workers'] or 3)))
    cfg['drive_root_folder_id'] = folder_id_from(cfg['drive_root_folder_id'])
    cfg['photo_folder'] = str(cfg['photo_folder'] or '').strip().strip('"')
    s = cfg['schedule']
    s['minutes'] = max(10, min(1440, int(s.get('minutes') or 30)))
    tmp = CONFIG.with_suffix('.tmp')
    tmp.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding='utf-8')
    os.replace(tmp, CONFIG)
    return cfg


def folder_id_from(text):
    """드라이브 폴더 주소를 붙여 넣어도 ID 만 남긴다"""
    s = (text or '').strip()
    m = re.search(r'/folders/([\w-]{10,})', s) or re.search(r'[?&]id=([\w-]{10,})', s)
    return m.group(1) if m else s


def read_json(p, default=None):
    try:
        return json.loads(Path(p).read_text(encoding='utf-8'))
    except (FileNotFoundError, ValueError):
        return default


# ── 점검 ─────────────────────────────────────────────
def check(cfg):
    out = {}
    ef = resolve(cfg['excel_folder'])
    if ef and ef.is_dir():
        xs = sorted((f for f in ef.glob('*.xlsx') if not f.name.startswith('~$')), key=lambda f: f.stat().st_mtime, reverse=True)
        out['excel'] = {'ok': bool(xs), 'path': str(ef), 'files': [f.name for f in xs],
                        'msg': f'엑셀 {len(xs)}개 — 동기화는 가장 최근 것 「{xs[0].name}」' if xs else '폴더에 .xlsx 가 없어요'}
    else:
        out['excel'] = {'ok': False, 'path': str(ef), 'msg': '폴더가 없어요'}
    key = resolve(cfg['firebase_key_file'])
    if key and key.is_file():
        k = read_json(key, {}) or {}
        ok = k.get('type') == 'service_account' and bool(k.get('project_id'))
        out['db'] = {'ok': ok, 'project': k.get('project_id'), 'account': k.get('client_email'),
                     'msg': f'Firebase 프로젝트 「{k.get("project_id")}」' if ok else '서비스 계정 키 파일이 아니에요'}
    else:
        out['db'] = {'ok': False, 'msg': '키 파일이 없어요 (Firebase 설정 가이드 4단계)' if cfg['firebase_key_file'] else '키 파일 경로를 넣어 주세요'}
    pf = resolve(cfg['photo_folder'])
    if not cfg['photo_folder']:
        out['photos'] = {'ok': None, 'msg': '사진 폴더를 비워 두면 사진 올리기는 건너뜁니다'}
    elif pf and pf.is_dir():
        exts = {e.lower() for e in cfg['extensions']}
        n = size = 0
        for p in pf.rglob('*'):
            if p.suffix.lower() in exts and not p.name.startswith(('~$', '.')):
                n += 1
                try:
                    size += p.stat().st_size
                except OSError:
                    pass
                if n >= 300000:
                    break
        out['photos'] = {'ok': True, 'path': str(pf), 'files': n, 'bytes': size, 'msg': f'사진 {n:,}장 · ' + (f'{size / 2**30:,.1f}GB' if size >= 2**30 else f'{size / 2**20:,.0f}MB')}
    else:
        out['photos'] = {'ok': False, 'path': str(pf), 'msg': '폴더가 없어요'}
    oc = resolve(cfg['oauth_client_file'])
    tok = STATE_DIR / 'drive-token.json'
    out['drive'] = {'ok': bool(oc and oc.is_file()), 'signedIn': tok.exists(),
                    'msg': ('구글 드라이브 로그인됨' if tok.exists() else '처음 실행할 때 브라우저에서 구글 로그인') if oc and oc.is_file()
                    else 'OAuth 클라이언트 파일이 없어요 (Firebase 설정 가이드 5단계)'}
    acc = read_json(STATE_DIR / 'drive-account.json') or {}
    out['drive']['account'] = acc.get('email')
    out['drive']['dest'] = acc if acc.get('destId', '') == (cfg.get('drive_root_folder_id') or acc.get('destId', '')) else {}
    return out


def photo_status():
    """「사진 올리기」 화면용: 1차/2차, 마지막 변경 목록, 진행, 로그인한 계정"""
    st = read_json(STATE_DIR / 'photo-sync.json', {}) or {}
    plan = read_json(STATE_DIR / 'photo-plan.json') or {}
    prog = read_json(STATE_DIR / 'photo-progress.json') or {}
    if prog and not prog.get('finished') and time.time() - prog.get('updatedAt', 0) > 600:
        prog['stale'] = True        # 끝 표시 없이 10분 넘게 멈춰 있음 → 꺼진 것
    return {'firstDone': st.get('firstDoneAt'), 'lastRun': st.get('lastRun'), 'files': len(st.get('files', {})),
            'src': st.get('src'), 'rootId': st.get('rootId'), 'dirty': bool(st.get('dirty')),
            'imported': {k: v for k, v in (st.get('imported') or {}).items() if k != 'pairs'},
            'plan': {k: plan.get(k) for k in ('at', 'src', 'rootId', 'first', 'local', 'counts', 'bytes')} if plan else None,
            'progress': prog, 'account': read_json(STATE_DIR / 'drive-account.json')}


def plan_rows(q):
    plan = read_json(STATE_DIR / 'photo-plan.json') or {}
    kind = (q.get('kind') or [''])[0]
    text = (q.get('q') or [''])[0].lower()
    rows = [a for a in plan.get('actions', []) if (not kind or a['kind'] == kind) and (not text or text in a['rel'].lower())]
    off = int((q.get('offset') or ['0'])[0])
    return {'total': len(rows), 'rows': [{k: a.get(k) for k in ('kind', 'rel', 'size', 'dupOf')} for a in rows[off:off + 300]],
            'csv': str(STATE_DIR / 'photo-plan.csv')}


def status():
    runs = STATE_DIR / 'runs'
    last = {n: read_json(runs / f'last-{n}.json') for n in ('photo_sync', 'sync_excel')}
    hist = []
    h = runs / 'history.jsonl'
    if h.exists():
        hist = [json.loads(l) for l in h.read_text(encoding='utf-8').splitlines()[-20:] if l.strip()][::-1]
    ex = read_json(STATE_DIR / 'excel-sync.json', {}) or {}
    ph = read_json(STATE_DIR / 'photo-sync.json', {}) or {}
    with lock:
        running = {k: v['out'][-40:] for k, v in jobs.items() if v['proc'].poll() is None}
        done = {k: {'code': v['proc'].returncode, 'out': v['out'][-40:]} for k, v in jobs.items() if v['proc'].poll() is not None}
    return {'last': last, 'history': hist, 'running': running, 'done': done,
            'excelState': {'items': len(ex.get('pub', {})), 'syncId': ex.get('syncId')},
            'photoState': {'files': len(ph.get('files', {})), 'indexed': len(ph.get('index', {})), 'rootId': ph.get('rootId')},
            'photo': photo_status(),
            'schedule': schedule_installed(), 'os': platform.system()}


# ── 실행 ─────────────────────────────────────────────
def start_job(what):
    with lock:
        if any(v['proc'].poll() is None for v in jobs.values()):
            return False, '이미 실행 중이에요'
        args = {'all': ['sync_all.py', 'all'], 'photos': ['sync_all.py', 'photos'], 'excel': ['sync_all.py', 'excel'],
                'excel-dry': ['sync_excel.py', '--dry-run'], 'excel-check': ['sync_excel.py', '--check'],
                'photos-dry': ['photo_sync.py', '--dry-run'], 'photos-rescan-dry': ['photo_sync.py', '--dry-run', '--rescan'],
                'photos-allow-trash': ['sync_all.py', 'photos', '--allow-trash'],
                'photos-login': ['photo_sync.py', '--login']}.get(what)
        if not args:
            return False, '모르는 작업'
        env = dict(os.environ, PYTHONUNBUFFERED='1', PYTHONIOENCODING='utf-8')
        extra = {'creationflags': subprocess.CREATE_NEW_PROCESS_GROUP} if IS_WIN else {'start_new_session': True}
        proc = subprocess.Popen([sys.executable, str(HERE / args[0]), *args[1:]], cwd=str(HERE), stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace', env=env, **extra)
        rec = {'proc': proc, 'out': []}
        jobs.clear()
        jobs[what] = rec

    def pump():
        for line in proc.stdout:
            with lock:
                rec['out'].append(line.rstrip())
    threading.Thread(target=pump, daemon=True).start()
    return True, '시작했어요'


def stop_job():
    """「멈추기」 — 실행 중인 일과 그 아래 프로그램까지 끈다. 사진 올리기는 25장마다 저장해 두어서 다음에 이어서 올린다."""
    with lock:
        live = [v['proc'] for v in jobs.values() if v['proc'].poll() is None]
    if not live:
        return False, '실행 중인 일이 없어요'
    for p in live:
        try:
            if IS_WIN:
                subprocess.run(['taskkill', '/PID', str(p.pid), '/T', '/F'], capture_output=True)
            else:
                os.killpg(p.pid, signal.SIGTERM)     # 새 세션으로 띄워서 그룹 번호 = 프로세스 번호
        except OSError:
            pass
    if not IS_WIN:                                   # 아래 프로그램(사진 올리기)이 올리던 사진을 마치고 저장할 때까지 기다림
        for p in live:
            end = time.time() + 90
            while time.time() < end:
                p.poll()                             # 먼저 끝난 맨 위 프로그램은 거둬 줘야 그룹이 비었는지 알 수 있다
                try:
                    os.killpg(p.pid, 0)
                except OSError:
                    break
                time.sleep(0.3)
            else:
                try:
                    os.killpg(p.pid, signal.SIGKILL)
                except OSError:
                    pass
    for p in live:
        try:
            p.wait(timeout=10)
        except subprocess.TimeoutExpired:
            pass
    (STATE_DIR / 'photo-sync.lock').unlink(missing_ok=True)
    pg = STATE_DIR / 'photo-progress.json'
    prog = read_json(pg)
    if prog and not prog.get('finished'):
        prog.update(finished=True, phase='stopped', message='멈춤 — 다음에 올리기를 누르면 이어서 올려요', updatedAt=time.time())
        pg.write_text(json.dumps(prog, ensure_ascii=False), encoding='utf-8')
    return True, '멈췄어요. 올린 데까지는 저장돼 있어요.'


def admin(action, email):
    email = (email or '').strip().lower()
    if '@' not in email:
        return 1, '이메일을 확인하세요'
    flag = '--add-admin' if action == 'add' else '--remove-admin'
    r = subprocess.run([sys.executable, str(HERE / 'sync_excel.py'), flag, email], cwd=str(HERE), capture_output=True,
                       text=True, encoding='utf-8', errors='replace')
    return r.returncode, (r.stdout + r.stderr).strip()


# ── 자동 실행 (윈도우 작업 스케줄러 · 맥 launchd) ─────────
def schedule_command(cfg):
    py = sys.executable
    target = [py, str(HERE / 'sync_all.py'), cfg['schedule'].get('what', 'all')]
    return target


def plist_path():
    return Path.home() / 'Library' / 'LaunchAgents' / f'{LAUNCHD_LABEL}.plist'


def schedule_plan(cfg):
    """실제로 바꾸지 않고, 무엇을 할지 보여 준다 (화면의 미리 보기)"""
    s = cfg['schedule']
    cmd = schedule_command(cfg)
    if s['mode'] == 'off':
        return {'summary': '자동 실행 끔', 'detail': '등록된 자동 실행을 지웁니다.'}
    when = f'{s["minutes"]}분마다' if s['mode'] == 'interval' else f'매일 {s["time"]}'
    if IS_WIN:
        tr = ' '.join(f'"{c}"' for c in cmd)
        sc = ['/sc', 'minute', '/mo', str(s['minutes'])] if s['mode'] == 'interval' else ['/sc', 'daily', '/st', s['time']]
        return {'summary': f'{when} 실행 (윈도우 작업 스케줄러 「{TASK_NAME}」)', 'detail': 'schtasks /create /f /tn "' + TASK_NAME + '" /tr ' + json.dumps(tr) + ' ' + ' '.join(sc),
                'argv': ['schtasks', '/create', '/f', '/tn', TASK_NAME, '/tr', tr, *sc]}
    if IS_MAC:
        pl = {'Label': LAUNCHD_LABEL, 'ProgramArguments': cmd, 'WorkingDirectory': str(HERE),
              'StandardOutPath': str(STATE_DIR / 'runs' / 'launchd.log'), 'StandardErrorPath': str(STATE_DIR / 'runs' / 'launchd.log')}
        if s['mode'] == 'interval':
            pl['StartInterval'] = int(s['minutes']) * 60
        else:
            hh, mm = (int(x) for x in s['time'].split(':'))
            pl['StartCalendarInterval'] = {'Hour': hh, 'Minute': mm}
        return {'summary': f'{when} 실행 (맥 launchd)', 'detail': f'{plist_path()} 를 쓰고 launchctl 로 불러옵니다.', 'plist': pl}
    return {'summary': f'{when}', 'detail': '이 운영체제는 자동 등록을 지원하지 않아요. cron 에 sync_all.py 를 넣어 주세요.'}


def schedule_installed():
    try:
        if IS_WIN:
            r = subprocess.run(['schtasks', '/query', '/tn', TASK_NAME], capture_output=True, text=True)
            return {'installed': r.returncode == 0}
        if IS_MAC:
            return {'installed': plist_path().exists()}
    except OSError:
        pass
    return {'installed': False}


def apply_schedule(cfg):
    plan = schedule_plan(cfg)
    s = cfg['schedule']
    if IS_WIN:
        if s['mode'] == 'off':
            r = subprocess.run(['schtasks', '/delete', '/f', '/tn', TASK_NAME], capture_output=True, text=True)
            return True, '자동 실행을 껐어요.' if r.returncode == 0 else '등록된 자동 실행이 없었어요.'
        r = subprocess.run(plan['argv'], capture_output=True, text=True)
        return r.returncode == 0, (r.stdout + r.stderr).strip() or plan['summary']
    if IS_MAC:
        pp = plist_path()
        subprocess.run(['launchctl', 'unload', str(pp)], capture_output=True)
        if s['mode'] == 'off':
            pp.unlink(missing_ok=True)
            return True, '자동 실행을 껐어요.'
        pp.parent.mkdir(parents=True, exist_ok=True)
        (STATE_DIR / 'runs').mkdir(parents=True, exist_ok=True)
        pp.write_bytes(plistlib.dumps(plan['plist']))
        r = subprocess.run(['launchctl', 'load', str(pp)], capture_output=True, text=True)
        return r.returncode == 0, plan['summary'] if r.returncode == 0 else (r.stderr or '등록 실패')
    return False, plan['detail']


# ── 웹 서버 ───────────────────────────────────────────
class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _ok_origin(self):
        host = (self.headers.get('Host') or '').split(':')[0]
        return host in ('127.0.0.1', 'localhost')

    def _send(self, code, body, ctype='application/json; charset=utf-8'):
        data = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self._ok_origin():
            return self._send(403, {'error': 'host'})
        path = urlparse(self.path).path
        if path == '/':
            html = (HERE / 'panel.html').read_text(encoding='utf-8').replace('__TOKEN__', TOKEN)
            return self._send(200, html.encode('utf-8'), 'text/html; charset=utf-8')
        if path == '/api/config':
            cfg = load_cfg()
            return self._send(200, {'config': cfg, 'check': check(cfg), 'plan': schedule_plan(cfg), 'here': str(HERE)})
        if path == '/api/status':
            return self._send(200, status())
        if path == '/api/rules':
            return self._send(200, {'text': (HERE / 'firestore.rules').read_text(encoding='utf-8')})
        if path == '/api/photo-plan':
            return self._send(200, plan_rows(parse_qs(urlparse(self.path).query)))
        if path == '/api/report':
            p = HERE / 'report.md'
            return self._send(200, {'text': p.read_text(encoding='utf-8')[:20000] if p.exists() else ''})
        return self._send(404, {'error': 'not found'})

    def do_POST(self):
        if not self._ok_origin() or self.headers.get('X-Token') != TOKEN:
            return self._send(403, {'error': '토큰이 맞지 않아요. 화면을 새로 고치세요.'})
        n = int(self.headers.get('Content-Length') or 0)
        body = json.loads(self.rfile.read(n) or b'{}')
        path = urlparse(self.path).path
        if path == '/api/config':
            cfg = save_cfg(body.get('config', {}))
            return self._send(200, {'config': cfg, 'check': check(cfg), 'plan': schedule_plan(cfg), 'msg': '저장했어요'})
        if path == '/api/run':
            ok, msg = start_job(body.get('what', 'all'))
            return self._send(200 if ok else 409, {'msg': msg})
        if path == '/api/stop':
            ok, msg = stop_job()
            return self._send(200 if ok else 409, {'msg': msg})
        if path == '/api/schedule':
            cfg = save_cfg(body.get('config', {}))
            ok, msg = apply_schedule(cfg)
            return self._send(200 if ok else 500, {'msg': msg, 'status': schedule_installed()})
        if path == '/api/admin':
            code, msg = admin(body.get('action'), body.get('email'))
            return self._send(200 if code == 0 else 500, {'msg': msg})
        return self._send(404, {'error': 'not found'})


def main():
    if not CONFIG.exists() and EXAMPLE.exists():
        cfg = json.loads(EXAMPLE.read_text(encoding='utf-8'))
        cfg.pop('_설명', None)
        CONFIG.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding='utf-8')
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), H)
    url = f'http://127.0.0.1:{PORT}/'
    print(f'설정 화면: {url}   (끄려면 이 창에서 Ctrl+C)')
    if '--no-browser' not in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
