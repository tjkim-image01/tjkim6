"""035 · 엑셀 읽기 공용 부분 — 소장 4탭을 Firestore 문서 두 벌(공개 / 내부)로 바꾼다.

sync_excel.py 와 시험 코드가 같이 쓴다. Firebase · 드라이브와는 상관없는 순수 변환만 들어 있다.
"""
import re
import datetime as dt
from collections import Counter, defaultdict

import openpyxl

TABS = {'Books': 'BOOK', 'Maps': 'MAP', 'Others': 'OTHER', 'Prints': 'PRINT'}

# 엑셀 헤더 → 새 이름. 헤더 글자는 탭마다 조금 다르다 (Item / Item No., No / No.)
PUBLIC = {
    'TITLE': 'title', 'Maker (CN)': 'maker', 'Year': 'year', 'Size': 'size',
    'Condition': 'condition', '작품설명 (한글)': 'descKo', '작품설명 (Non-한글)': 'descEn',
}
PRIVATE = {
    'No.': 'no', 'No': 'no', 'MEMO-1': 'memo1', 'Image': 'imageNote', 'Type': 'typeRaw',
    '신청': 'request', '신청 (전)': 'requestPrev', '신청 (전전)': 'requestPrev2', '배송': 'shipping',
    'Location': 'location', 'QTY': 'qty', '정가 (원)': 'listPriceKrw', '판매가 (US$)': 'salePriceUsd',
    'MEMO-2': 'memo2', 'MEMO-3': 'memo3', '한국원가': 'costKr', '현지구입가': 'costLocal',
    '원가분석': 'costNote', '구매처': 'seller', '결제일': 'paidOn', '결제방법': 'payMethod',
    'Lot#': 'lot', 'MEMO-4': 'memo4', 'MEMO-5': 'memo5', 'Site': 'site',
    'MEMO-6': 'memo6', 'MEMO-7': 'memo7', 'MEMO-8': 'memo8', 'MEMO-9': 'memo9', 'MEMO-10': 'memo10',
}
KEY_HEADERS = ('Item No.', 'Item')
MAX_IMAGES = 12

# 공개 문서에 절대 들어가면 안 되는 이름 (마지막 검사용)
PRIVATE_NAMES = set(PRIVATE.values())

# 연도 칸에 시대 이름만 적힌 경우 — 넓게 잡는다 (좁은 것이 먼저)
ERAS = [
    ('대한제국', (1897, 1910)), ('일제강점기', (1910, 1945)), ('일제시대', (1910, 1945)),
    ('조선후기', (1700, 1897)), ('조선 후기', (1700, 1897)), ('조선중기', (1550, 1700)), ('조선 중기', (1550, 1700)),
    ('조선전기', (1392, 1550)), ('조선 전기', (1392, 1550)), ('조선시대', (1392, 1897)), ('조선', (1392, 1897)),
    ('고려시대', (918, 1392)), ('고려', (918, 1392)),
]


def clean(v):
    if v is None:
        return None
    if isinstance(v, (dt.datetime, dt.date)):
        return v.isoformat()
    if isinstance(v, float) and v.is_integer():
        return int(v)
    if isinstance(v, str):
        v = v.strip()
        return v or None
    return v


def years(raw):
    """'1975 (1832-1852)' → (1832, 1975) · '1950s' → (1950, 1959) · '20C' → (1900, 1999) · '조선시대' → (1392, 1897)"""
    if raw is None:
        return None, None
    s = str(raw)
    nums = [int(n) for n in re.findall(r'(?<!\d)(1[0-9]{3}|20[0-9]{2})(?!\d)', s)]
    decade = re.search(r'(1[0-9]{3}|20[0-9]{2})\s*[\'’]?s\b', s)
    if decade and len(nums) == 1:
        d = int(decade.group(1))
        return d, d + 9
    if nums:
        return min(nums), max(nums)
    for word, span in ERAS:
        if word in s:
            return span
    c = re.search(r'(\d{1,2})\s*(?:C\b|th\s*c|세기)', s, re.I)
    if c:
        n = int(c.group(1))
        return (n - 1) * 100, (n - 1) * 100 + 99
    return None, None


def tier(usd):
    """판매가(US$, 검수 전) → 가격대 등급. 숫자는 공개하지 않고 등급만 쓴다."""
    try:
        v = float(str(usd).replace(',', '').replace('$', '').strip())
    except (TypeError, ValueError):
        return None
    if v <= 0:
        return None
    return 'A' if v < 100 else 'B' if v < 500 else 'C' if v < 2000 else 'D'


def image_key(text, filename=False):
    """품번 · 사진 파일 이름 → 같은 열쇠. 'AB123 (2).jpg' 와 'ab123' 은 같은 물건."""
    s = text.strip()
    if filename:
        s = re.sub(r'\.[^.]+$', '', s)
        s = re.sub(r'^\[(?:크기변환|크기변경|리사이즈)\]\s*', '', s, flags=re.I)
        s = re.sub(r'\s*\(\d+\)\s*$', '', s)
    return re.sub(r'\s+', '', s.lower())


def year_issue(y):
    if re.search(r'\d\s*[x×]\s*\d', y):
        return '연도 칸에 크기가 적힘'
    if re.fullmatch(r'[?？\s]+|No Info\.?|Varies', y, re.I):
        return '연도 모름 (? · Varies 등)'
    return '연도를 숫자로 못 읽음'


def read_workbook(xlsx, images=None):
    """엑셀 → (공개 문서 목록, 내부 문서 목록, 검사 정보).
    images: {열쇠: [드라이브 파일 ID, ...]} — 사진 있는 것만 공개(published)."""
    images = images or {}
    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
    missing = [t for t in TABS if t not in wb.sheetnames]
    if missing:
        raise ValueError(f'엑셀에 탭이 없음: {", ".join(missing)} — 소장 목록 엑셀이 맞는지 확인')
    pub, priv = [], []
    seen = Counter()
    dups = defaultdict(list)
    issues = []
    per_tab = Counter()
    unknown = set()

    for tab, typ in TABS.items():
        rows = wb[tab].iter_rows(values_only=True)
        header = [str(h).strip() if h is not None else '' for h in next(rows)]
        col = {h: i for i, h in enumerate(header) if h}
        key_i = next((col[h] for h in KEY_HEADERS if h in col), None)
        if key_i is None:
            raise ValueError(f'{tab} 탭에 품번 열(Item No.)이 없음')
        for h in col:
            if h not in PUBLIC and h not in PRIVATE and h not in KEY_HEADERS:
                unknown.add(f'{tab}:{h}')
        for r, row in enumerate(rows, start=2):
            code = clean(row[key_i]) if key_i < len(row) else None
            if not code:
                continue
            code = str(code)
            per_tab[tab] += 1
            seen[code] += 1
            doc_id = code if seen[code] == 1 else f'{code}-{seen[code]}'
            if seen[code] > 1:
                dups[code].append(f'{tab} {r}행 → {doc_id}')
            if '/' in doc_id or doc_id in ('.', '..'):
                safe = doc_id.replace('/', '_')
                issues.append((doc_id, f'품번에 "/" — 문서 ID 를 {safe} 로 바꿈'))
                doc_id = safe

            p = {'id': doc_id, 'itemNo': code, 'type': typ}
            q = {'id': doc_id, 'itemNo': code, 'sourceTab': tab}   # 줄 번호는 넣지 않음 (줄을 지우면 아래가 다 바뀌어 쓰기가 늘어남)
            for h, i in col.items():
                if i >= len(row):
                    continue
                v = clean(row[i])
                if v is None:
                    continue
                if h in PUBLIC:
                    p[PUBLIC[h]] = str(v)          # 공개 칸은 모두 글자로
                elif h in PRIVATE:
                    q[PRIVATE[h]] = v
            p['yearFrom'], p['yearTo'] = years(p.get('year'))
            p['tier'] = tier(q.get('salePriceUsd'))
            ids = images.get(image_key(code), [])
            p['images'] = ids[:MAX_IMAGES]
            p['imageCount'] = len(ids)
            p['published'] = bool(ids)          # 정한 것: 사진 있는 것만 공개
            if not p.get('title'):
                issues.append((doc_id, '제목 없음'))
            if p.get('year') and p['yearFrom'] is None:
                issues.append((doc_id, year_issue(p['year'])))
            pub.append(p)
            priv.append(q)

    leak = [p['id'] for p in pub if PRIVATE_NAMES & set(p)]
    if leak:
        raise RuntimeError(f'공개 문서에 내부 열이 섞임: {leak[:5]}')
    info = {'per_tab': per_tab, 'dups': dups, 'issues': issues, 'unknown': unknown}
    return pub, priv, info
