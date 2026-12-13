"""시험 · 화면 연습용 가짜 구글 드라이브 — 내 컴퓨터의 JSON 파일 하나에 '드라이브'를 흉내 낸다.

  TJ_FAKE_DRIVE=/어딘가/fake-drive.json python photo_sync.py

진짜 드라이브와 같은 함수 이름을 가진다 (photo_sync.Drive 와 바꿔 끼울 수 있음). 사진 내용은 저장하지 않고 MD5 만 기억한다.
TJ_FAKE_DELAY=0.05 처럼 주면 올릴 때마다 그만큼 쉰다 (진행 막대 · 멈추기 연습).
TJ_FAKE_FAIL_AFTER=3 이면 3장 올린 다음부터 올리기가 실패한다 (끊김 연습).
"""
import hashlib
import json
import os
import threading
import time
from pathlib import Path

FOLDER_MIME = 'application/vnd.google-apps.folder'


def _md5(path):
    h = hashlib.md5()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


class FileDrive:
    def __init__(self, path):
        self.path = Path(path)
        self.lock = threading.Lock()
        self.d = json.loads(self.path.read_text(encoding='utf-8')) if self.path.exists() else {'n': 0, 'files': {}, 'calls': []}
        self.delay = float(os.environ.get('TJ_FAKE_DELAY') or 0)
        fa = os.environ.get('TJ_FAKE_FAIL_AFTER')
        self.fail_after = int(fa) if fa else None

    def _save(self):
        tmp = self.path.with_suffix('.tmp')
        tmp.write_text(json.dumps(self.d, ensure_ascii=False), encoding='utf-8')
        os.replace(tmp, self.path)

    def _new(self, rec, call):
        with self.lock:
            self.d['n'] += 1
            i = f'FAKE{self.d["n"]:06d}'
            self.d['files'][i] = rec
            self.d['calls'].append(call)
            self._save()
            return i

    def whoami(self):
        return {'emailAddress': 'fake-drive@example.com', 'displayName': '가짜 드라이브'}

    def folder_info(self, fid):
        f = self.d['files'].get(fid)
        if fid == 'FAKEROOT' or (f and f.get('folder')):
            return {'id': fid, 'name': (f or {}).get('name', '가짜 대상 폴더'), 'mimeType': FOLDER_MIME, 'trashed': False}
        raise RuntimeError(f'File not found: {fid}')

    def find_or_create_root(self, name, folder_id=None, create=True):
        if folder_id:
            return folder_id
        for i, f in self.d['files'].items():
            if f.get('folder') and f['parent'] == 'root' and f['name'] == name and not f.get('trashed'):
                return i
        return self.create_folder(name, 'root') if create else None

    def list_children(self, fid):
        return [{'id': i, 'name': f['name'], 'mimeType': FOLDER_MIME if f.get('folder') else 'image/jpeg', 'md5Checksum': f.get('md5')}
                for i, f in list(self.d['files'].items()) if f['parent'] == fid and not f.get('trashed')]

    def create_folder(self, name, parent):
        return self._new({'name': name, 'parent': parent, 'folder': True}, ['folder', name])

    def _maybe_fail(self):
        if self.delay:
            time.sleep(self.delay)
        if self.fail_after is not None:
            with self.lock:
                done = sum(1 for c in self.d['calls'] if c[0] in ('upload', 'update'))
            if done >= self.fail_after:
                raise RuntimeError('가짜 드라이브: 연결이 끊김 (연습)')

    def upload(self, path, name, parent):
        self._maybe_fail()
        return {'id': self._new({'name': name, 'parent': parent, 'folder': False, 'md5': _md5(path)}, ['upload', name])}

    def update_content(self, fid, path):
        self._maybe_fail()
        with self.lock:
            self.d['files'][fid]['md5'] = _md5(path)
            self.d['calls'].append(['update', self.d['files'][fid]['name']])
            self._save()
        return {'id': fid}

    def trash(self, fid):
        with self.lock:
            self.d['files'][fid]['trashed'] = True
            self.d['calls'].append(['trash', fid])
            self._save()
