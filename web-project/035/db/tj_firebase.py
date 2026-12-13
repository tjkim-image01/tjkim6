"""035 · Firestore 연결 공용 부분 (엑셀 동기화 · 사진 올리기가 같이 씀)"""
import os
import sys
from pathlib import Path

_db = None


def get_db(cfg):
    """서비스 계정 키로 연결. 시험(에뮬레이터)일 때는 키 없이 연결."""
    global _db
    if _db is not None:
        return _db
    if os.environ.get('FIRESTORE_EMULATOR_HOST'):
        from google.auth.credentials import AnonymousCredentials
        from google.cloud import firestore
        _db = firestore.Client(project=os.environ.get('GCLOUD_PROJECT', 'demo-tjkim-035'), credentials=AnonymousCredentials())
        return _db
    import firebase_admin
    from firebase_admin import credentials, firestore as fa_firestore
    key = os.environ.get('GOOGLE_APPLICATION_CREDENTIALS') or cfg.get('firebase_key_file')
    if key and not Path(key).expanduser().is_absolute():
        key = str((Path(__file__).resolve().parent / key).resolve())   # 상대 경로는 프로그램 폴더 기준
    if not key or not Path(key).expanduser().exists():
        sys.exit('Firebase 서비스 계정 키 파일을 찾을 수 없어요. 설정.json 의 firebase_key_file 을 확인하세요.')
    if not firebase_admin._apps:
        firebase_admin.initialize_app(credentials.Certificate(str(Path(key).expanduser())))
    _db = fa_firestore.client()
    return _db
