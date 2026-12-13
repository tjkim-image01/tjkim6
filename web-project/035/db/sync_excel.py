"""035 · 엑셀 → Firestore 동기화 (엑셀이 원장)

사장님은 엑셀만 고친다. 이 프로그램은 DB 를 엑셀과 **똑같이** 맞춘다.
  - 엑셀에 새로 생긴 줄 → DB 에 추가
  - 엑셀에서 바뀐 줄   → DB 에서 고침
  - 엑셀에서 지운 줄   → DB 에서 지움 (한꺼번에 너무 많이 지우면 멈춤 — 실수 방지)
바뀐 것만 쓰므로 평소에는 쓰기가 몇 건뿐이다 (무료 한도: 하루 쓰기 20,000).

쓰는 법:
  python sync_excel.py                 # 설정.json 의 엑셀 폴더에서 가장 최근 .xlsx 를 골라 동기화
  python sync_excel.py 파일.xlsx        # 파일을 직접 지정
  python sync_excel.py --check         # DB 에 연결하지 않고 검사 보고서만 (report.md)
  python sync_excel.py --dry-run       # DB 를 읽어 무엇이 바뀔지만 보여 줌 (쓰지 않음)
  python sync_excel.py --allow-delete  # 많이 지워도 멈추지 않음 (정말 지운 게 맞을 때만)

사진: 사진 올리기 프로그램(photo_sync.py)이 DB 의 image_index 에 적어 둔 드라이브 사진 목록을 읽어
      물건마다 사진 ID 를 붙인다. 사진이 있는 것만 홈페이지에 공개된다.
"""
import argparse
import datetime as dt
import hashlib
import json
import os
import platform
import sys
import uuid
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import tj_excel  # noqa: E402

STATE_DIR = Path(os.environ.get('TJ_STATE_DIR') or HERE / 'state')   # 시험할 때만 다른 곳으로
STATE_FILE = STATE_DIR / 'excel-sync.json'      # 마지막으로 맞춘 상태 (문서별 지문만, 값은 없음)
IMG_CACHE = STATE_DIR / 'image-index-cache.json'
REPORT = HERE / 'report.md'
BATCH = 400
DAILY_FREE_WRITES = 20000


# ── 설정 ─────────────────────────────────────────────
def load_config():
    names = [os.environ['TJ_CONFIG']] if os.environ.get('TJ_CONFIG') else ['설정.json', 'config.json']
    for name in names:
        p = HERE / name
        if p.exists():
            cfg = json.loads(p.read_text(encoding='utf-8'))
            break
    else:
        cfg = {}
    cfg.setdefault('excel_folder', str(HERE.parent / '엑셀원본'))
    cfg.setdefault('max_delete', 100)
    cfg.setdefault('max_writes_per_run', 19500)
    return cfg


def resolve(p):
    """설정의 상대 경로는 이 프로그램 폴더 기준"""
    p = Path(str(p)).expanduser()
    return p if p.is_absolute() else (HERE / p).resolve()


def pick_excel(arg, folder):
    if arg:
        p = Path(arg).expanduser()
        if not p.exists():
            sys.exit(f'엑셀 파일이 없어요: {p}')
        return p
    folder = resolve(folder)
    files = [f for f in folder.glob('*.xlsx') if not f.name.startswith('~$')]
    if not files:
        sys.exit(f'엑셀원본 폴더에 .xlsx 가 없어요: {folder}')
    files.sort(key=lambda f: f.stat().st_mtime, reverse=True)
    if len(files) > 1:
        print(f'엑셀이 {len(files)}개 있어 가장 최근 것을 씁니다: {files[0].name}  (나머지: {", ".join(f.name for f in files[1:])})')
    return files[0]


def file_sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def fp(doc):
    """문서 지문 — 값이 하나라도 바뀌면 달라진다."""
    return hashlib.sha1(json.dumps(doc, ensure_ascii=False, sort_keys=True, default=str).encode()).hexdigest()[:16]


def load_json(p, default):
    try:
        return json.loads(Path(p).read_text(encoding='utf-8'))
    except (FileNotFoundError, ValueError):
        return default


def save_json(p, data):
    Path(p).parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(str(p) + '.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    os.replace(tmp, p)


# ── 보고서 (값은 적지 않음: 품번 · 건수 · 이유만) ─────────────
def write_report(xlsx, pub, info, plan=None):
    n = len(pub)
    published = sum(1 for p in pub if p['published'])
    tiers = Counter(p['tier'] or '없음' for p in pub)
    reasons = Counter(w.split(' — ')[0] for _, w in info['issues'])
    L = ['# 035 · 엑셀 검사 보고서', '',
         f'- 만든 때: {dt.datetime.now():%Y-%m-%d %H:%M}',
         f'- 엑셀: `{Path(xlsx).name}` (소장 4탭)',
         '- 이 보고서에는 품번과 건수만 적는다. 가격 · 원가 · 구매처 같은 값은 적지 않는다.', '',
         '## 1. 건수', '', '| 탭 | 건수 |', '|---|---|',
         *[f'| {t} | {info["per_tab"][t]:,} |' for t in tj_excel.TABS],
         f'| **합계** | **{n:,}** |', '',
         f'- 홈페이지 공개 (사진 있음): **{published:,}건** · 비공개 {n - published:,}건',
         '- 가격대 등급: ' + ' · '.join(f'{k} {tiers[k]:,}' for k in ['A', 'B', 'C', 'D', '없음']), '']
    if plan:
        L += ['## 2. 이번 동기화', '', f'- 추가 {plan["add"]:,} · 고침 {plan["change"]:,} · 지움 {plan["delete"]:,} · 그대로 {plan["same"]:,}',
              f'- 쓰기 {plan["writes"]:,}건 (무료 한도 하루 {DAILY_FREE_WRITES:,})', '']
    L += [f'## 3. 같은 품번 — {len(info["dups"])}개 (두 번째부터 -2, -3)', '']
    if info['dups']:
        L += ['| 품번 | 두 번째 이후 |', '|---|---|'] + [f'| {c} | {"; ".join(v)} |' for c, v in sorted(info['dups'].items())]
    else:
        L.append('없음')
    L += ['', '> 같은 품번은 엑셀 줄 순서로 -2 를 붙인다. 줄 순서를 바꾸면 -2 가 다른 물건으로 옮겨 갈 수 있으니 엑셀에서 품번을 고쳐 주세요.', '',
          f'## 4. 확인할 줄 — {len(info["issues"])}건', '']
    if info['issues']:
        L += ['| 이유 | 건수 |', '|---|---|'] + [f'| {k} | {v:,} |' for k, v in reasons.most_common()]
        L += ['', '<details><summary>품번 목록</summary>', '', '| 품번 | 이유 |', '|---|---|']
        L += [f'| {i} | {w} |' for i, w in info['issues']] + ['', '</details>']
    if info['unknown']:
        L += ['', '## 5. 모르는 열 (DB 에 올리지 않음)', '', ', '.join(sorted(info['unknown']))]
    REPORT.write_text('\n'.join(L) + '\n', encoding='utf-8')


# ── Firebase ─────────────────────────────────────────
def connect(cfg):
    from tj_firebase import get_db
    return get_db(cfg)


def read_images(db):
    """image_index 컬렉션 → {열쇠: [ID...]}. 지난번 이후 바뀐 것만 읽는다 (읽기 절약)."""
    cache = load_json(IMG_CACHE, {'since': None, 'map': {}})
    q = db.collection('image_index')
    if cache['since']:
        from google.cloud.firestore_v1.base_query import FieldFilter
        q = q.where(filter=FieldFilter('updatedAt', '>', dt.datetime.fromisoformat(cache['since'])))
    newest = cache['since']
    n = 0
    for d in q.stream():
        n += 1
        v = d.to_dict()
        ids = [f['id'] for f in v.get('files', [])]
        if ids:
            cache['map'][d.id] = ids
        else:
            cache['map'].pop(d.id, None)       # 사진이 다 지워진 물건
        u = v.get('updatedAt')
        if u is not None and (newest is None or u.isoformat() > newest):
            newest = u.isoformat()
    cache['since'] = newest
    return cache, n


def rebuild_state(db):
    """다른 컴퓨터에서 동기화했거나 처음일 때: DB 의 지문을 읽어 상태를 다시 만든다 (읽기 약 18,000건)."""
    state = {'pub': {}, 'priv': {}}
    for coll, k in (('items', 'pub'), ('items_private', 'priv')):
        for d in db.collection(coll).select(['_fp']).stream():
            state[k][d.id] = (d.to_dict() or {}).get('_fp', '')
    return state


def main():
    ap = argparse.ArgumentParser(description='엑셀 → Firestore 동기화 (엑셀이 원장)')
    ap.add_argument('xlsx', nargs='?')
    ap.add_argument('--check', action='store_true', help='DB 연결 없이 검사 보고서만')
    ap.add_argument('--dry-run', action='store_true', help='바뀔 것만 보여 주고 쓰지 않음')
    ap.add_argument('--allow-delete', action='store_true', help='많이 지워도 멈추지 않음')
    ap.add_argument('--image-index', help='(검사용) admin001 형식 drive-image-index.json 으로 사진 붙이기')
    ap.add_argument('--add-admin', metavar='이메일', help='관리자 허용 목록에 구글 계정 넣기 (엑셀은 건드리지 않음)')
    ap.add_argument('--remove-admin', metavar='이메일', help='관리자 허용 목록에서 빼기')
    a = ap.parse_args()
    cfg = load_config()
    if a.add_admin or a.remove_admin:
        db = connect(cfg)
        from google.cloud.firestore_v1 import SERVER_TIMESTAMP
        email = (a.add_admin or a.remove_admin).strip().lower()
        ref = db.collection('admins').document(email)
        if a.add_admin:
            ref.set({'addedAt': SERVER_TIMESTAMP})
            print(f'관리자 추가: {email}')
        else:
            ref.delete()
            print(f'관리자 뺌: {email}')
        return
    xlsx = pick_excel(a.xlsx, cfg['excel_folder'])
    sha = file_sha(xlsx)
    print(f'엑셀: {xlsx}')

    if a.check:
        images = {}
        if a.image_index:
            idx = load_json(a.image_index, {})
            for key, files in idx.get('byFileKey', {}).items():
                images[key] = [f['id'] for f in files]
        pub, priv, info = tj_excel.read_workbook(xlsx, images)
        write_report(xlsx, pub, info)
        print(f'{len(pub):,}건 · 공개 {sum(p["published"] for p in pub):,} · 같은 품번 {len(info["dups"])} · 확인할 줄 {len(info["issues"])} → {REPORT.name}')
        return

    db = connect(cfg)
    from google.cloud.firestore_v1 import SERVER_TIMESTAMP

    state = load_json(STATE_FILE, None)
    meta_ref = db.collection('meta').document('sync')
    meta = (meta_ref.get().to_dict() or {})
    img_cache, img_reads = read_images(db)
    images_changed = img_reads > 0

    # 엑셀도 사진도 그대로면 아무것도 안 함 (자동 실행을 자주 돌려도 비용 없음)
    if state and state.get('syncId') == meta.get('syncId') and state.get('fileSha') == sha and not images_changed:
        print('바뀐 것 없음 (엑셀 · 사진 그대로).')
        return

    pub, priv, info = tj_excel.read_workbook(xlsx, img_cache['map'])

    if not state or state.get('syncId') != meta.get('syncId'):
        print('지난 상태가 없거나 다른 컴퓨터에서 동기화했음 → DB 에서 상태를 다시 읽습니다 (한 번만).')
        st = rebuild_state(db)
        state = {'syncId': meta.get('syncId'), 'fileSha': None, **st}

    # 할 일 정하기
    ops = []                 # (컬렉션, 문서 ID, 데이터 또는 None=지우기, 상태 키)
    counts = Counter()
    for docs, coll, k in ((pub, 'items', 'pub'), (priv, 'items_private', 'priv')):
        new_ids = set()
        for d in docs:
            data = {x: y for x, y in d.items() if x != 'id'}
            f = fp(data)
            new_ids.add(d['id'])
            old = state[k].get(d['id'])
            if old == f:
                if k == 'pub':
                    counts['same'] += 1
                continue
            if k == 'pub':
                counts['add' if old is None else 'change'] += 1
            ops.append((coll, d['id'], {**data, '_fp': f}, k))
        for gone in sorted(set(state[k]) - new_ids):
            if k == 'pub':
                counts['delete'] += 1
            ops.append((coll, gone, None, k))
    plan = {**{x: counts[x] for x in ('add', 'change', 'delete', 'same')}, 'writes': len(ops) + 1}
    write_report(xlsx, pub, info, plan)
    print(f'추가 {plan["add"]:,} · 고침 {plan["change"]:,} · 지움 {plan["delete"]:,} · 그대로 {plan["same"]:,} → 쓰기 {plan["writes"]:,}건')

    total_before = len(state['pub'])
    if counts['delete'] > cfg['max_delete'] and not a.allow_delete:
        sys.exit(f'멈춤: {counts["delete"]:,}건을 지우게 됩니다 (기준 {cfg["max_delete"]}건). '
                 f'엑셀 탭이나 파일이 맞는지 확인하고, 정말 지운 게 맞으면 --allow-delete 로 다시 실행하세요.')
    if total_before and len(pub) < total_before * 0.8 and not a.allow_delete:
        sys.exit(f'멈춤: 물건 수가 {total_before:,} → {len(pub):,} 으로 20% 넘게 줄었어요. 엑셀이 맞는지 확인하세요.')
    if a.dry_run:
        print('연습 끝 (쓰지 않음). 자세한 건 report.md')
        return
    if not ops:
        state['fileSha'] = sha
        save_json(STATE_FILE, state)
        save_json(IMG_CACHE, img_cache)
        print('DB 가 이미 엑셀과 같아요.')
        return

    limit = cfg['max_writes_per_run']
    todo, later = ops[:limit], ops[limit:]
    done = 0
    for i in range(0, len(todo), BATCH):
        batch = db.batch()
        chunk = todo[i:i + BATCH]
        for coll, doc_id, data, _ in chunk:
            ref = db.collection(coll).document(doc_id)
            if data is None:
                batch.delete(ref)
            else:
                batch.set(ref, {**data, 'updatedAt': SERVER_TIMESTAMP})
        batch.commit()
        for coll, doc_id, data, k in chunk:        # 쓴 것만 상태에 적는다 → 중간에 끊겨도 다음에 이어서
            if data is None:
                state[k].pop(doc_id, None)
            else:
                state[k][doc_id] = data['_fp']
        done += len(chunk)
        save_json(STATE_FILE, state)
        print(f'  {done:,} / {len(todo):,}')

    new_id = uuid.uuid4().hex[:12]
    meta_ref.set({'syncId': new_id, 'at': SERVER_TIMESTAMP, 'file': Path(xlsx).name, 'fileSha': sha,
                  'machine': platform.node(), 'items': len(pub), 'published': sum(p['published'] for p in pub),
                  'complete': not later})
    state['syncId'] = new_id
    state['fileSha'] = sha if not later else None
    save_json(STATE_FILE, state)
    save_json(IMG_CACHE, img_cache)
    if later:
        print(f'오늘은 {len(todo):,}건까지만 썼어요 (무료 한도). 남은 {len(later):,}건은 내일 다시 실행하면 이어서 씁니다.')
    else:
        print(f'끝 — DB 가 엑셀과 같아졌어요. (쓰기 {done + 1:,}건)')


if __name__ == '__main__':
    main()
