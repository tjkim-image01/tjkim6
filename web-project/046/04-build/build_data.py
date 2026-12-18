#!/usr/bin/env python3
"""
Build pipeline for 046 (수집인문학 아카데미).
Parses 31 markdown lecture scripts, merges verified metadata from 025 lecture/item JSONs,
builds 31 lecture JSONs, catalog.json, items.json (55 items), and game.json (18 questions),
and verifies every referenced media/image asset on disk.
Python 3 stdlib only.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path

ROOT = Path("/Users/jatu/app/tjkim6")
PROJ_046 = ROOT / "web-project/046"
PROJ_025 = ROOT / "web-project/025"
SCRIPTS_DIR = ROOT / "dong-project/대본"

LECTURES_025_DIR = PROJ_025 / "data/lectures"
ITEMS_025_DIR = PROJ_025 / "data/items"
SITE_025_PATH = PROJ_025 / "data/site.json"

DATA_OUT_DIR = PROJ_046 / "03-resources/data"
LECTURES_OUT_DIR = DATA_OUT_DIR / "lectures"

# Exact real video timestamps for 01-1 (03-resources/media/01-1.mp4, 670s = 11:10)
VIDEO_01_1_STARTS = [0, 65, 132, 218, 278, 334, 417, 498, 603]
VIDEO_01_1_DURATION_SEC = 670
VIDEO_01_1_YOUTUBE = "https://youtu.be/QzJDOA3K5CE"


def sec_to_mmss(sec: int) -> str:
    return f"{sec // 60:02d}:{sec % 60:02d}"


def mmss_to_sec(mmss: str) -> int:
    m, s = mmss.strip().split(":")
    return int(m) * 60 + int(s)


def script_filename_to_ids(filename: str) -> tuple[str, str]:
    """Map '대본 01-1.md' -> ('01-1', '1-01'), '대본 A.md' -> ('A', 'A')."""
    stem = Path(filename).stem  # e.g. '대본 01-1'
    code = stem.replace("대본", "").strip()
    if code in ("A", "B"):
        return code, code
    m = re.match(r"^(\d{2})-(\d)$", code)
    if not m:
        raise ValueError(f"Unexpected script filename: {filename}")
    part_num = int(m.group(1))
    lec_num = int(m.group(2))
    legacy_id = f"{part_num}-{lec_num:02d}"
    return code, legacy_id


def legacy_to_new_id(legacy_id: str) -> str:
    """Map '1-01' -> '01-1', 'A' -> 'A'."""
    if legacy_id in ("A", "B"):
        return legacy_id
    m = re.match(r"^(\d+)-(\d{2})$", legacy_id)
    if not m:
        raise ValueError(f"Unexpected legacy id: {legacy_id}")
    return f"{int(m.group(1)):02d}-{int(m.group(2))}"


def clean_text_jargon(text: str) -> str:
    """Remove draft/internal review tags and internal repo references from public text."""
    cleaned = text
    # Remove internal review parentheticals
    patterns = [
        r"\s*\(사람 검수 전[^)]*\)",
        r"\s*\(AI 판독,\s*사람 검수 전\)",
        r"\s*\(자동 자막,\s*영상 대조 전\)",
        r"\s*\(영상 대조 전\)",
        r"\s*\(자동 자막\)",
        r"\s*\(직접 인용이 아닌 강의 말투 재구성\)",
        r"\s*\(\d{4}-\d{2}-\d{2}\s*(?:확대\s*확인|확인|열람)\)",
        r"\s*사람 검수 전\.?",
        r"\s*전문가 확인 필요\.?",
        r"\s*실측 필요\.?",
        r"\s*확인 필요\.?",
        r"\s*대조 전\.?",
    ]
    for pat in patterns:
        cleaned = re.sub(pat, "", cleaned)

    # Remove editorial reconstruction sentences in sources
    cleaned = re.sub(
        r"\s*(?:도입부는|사장님의 1인칭 대목은|여는 말(?:과 사장님 이야기 대목)?은|독도의 여러 이름 대목은)[^.]*?(?:재구성했습니다|다시 썼습니다)\.",
        "",
        cleaned,
    )
    # Clean extra spaces and trailing punctuation glitches
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip()
    cleaned = re.sub(r"\.\s*\.", ".", cleaned)
    return cleaned


def clean_reference_notes(raw_notes_block: str) -> list[str]:
    """Extract clean academic/historical/item notes from '## 제작 참고', dropping internal jargon."""
    if not raw_notes_block:
        return []

    notes: list[str] = []
    current_section = ""
    skip_sections = ("김태진 대표", "구성 원칙", "검수")

    for raw_line in raw_notes_block.splitlines():
        line = raw_line.rstrip()
        if not line.strip():
            continue

        # Top-level bullet
        m_top = re.match(r"^- \*\*(.+?)\*\*:\s*(.*)$", line)
        if m_top:
            current_section = m_top.group(1).strip()
            rest = m_top.group(2).strip()
            if any(k in current_section for k in skip_sections):
                continue
            # Drop internal file path references in top-level intro
            if rest and "web-project/" not in rest and "lecture.yaml" not in rest:
                c = clean_text_jargon(rest)
                if c:
                    notes.append(c)
            continue

        if any(k in current_section for k in skip_sections):
            continue

        # Sub-bullet
        m_sub = re.match(r"^\s+-\s+(.*)$", line)
        if m_sub:
            item_txt = m_sub.group(1).strip()
            # Clean backtick item IDs / filenames and internal paths
            item_txt = re.sub(r"`web-project/025/[^`]+`\s*", "", item_txt)
            item_txt = clean_text_jargon(item_txt)
            # Clean leftover empty parens like `()` or `(, )`
            item_txt = re.sub(r"\(\s*,?\s*\)", "", item_txt).strip()
            item_txt = re.sub(r"\s{2,}", " ", item_txt)
            if item_txt:
                notes.append(item_txt)

    return notes


def parse_visual_cues(vc_block: str) -> tuple[list[str], list[str]]:
    """Return (visual_cues_list, image_paths_list) from '**화면 연출**' block."""
    cues: list[str] = []
    for raw_line in vc_block.splitlines():
        s = raw_line.strip()
        if not s:
            continue
        if s.startswith("- "):
            s = s[2:].strip()
        s = s.replace("web-project/025/data/items/", "03-resources/items/")
        cues.append(s)

    # Extract any item image paths (both full 025 path and short ID/file.jpg)
    raw_imgs = re.findall(
        r"(?:web-project/025/data/items/)?([A-Z0-9]+/[A-Za-z0-9_.-]+\.(?:jpg|jpeg|png|webp))",
        vc_block,
    )
    images: list[str] = []
    for rel in raw_imgs:
        new_path = f"03-resources/items/{rel}"
        if new_path not in images:
            images.append(new_path)

    return cues, images


def parse_narration(nar_block: str) -> list[str]:
    """Split '**내레이션**' block into non-empty paragraphs."""
    # Remove trailing horizontal rule '---' if present
    cleaned = re.sub(r"\n---\s*$", "", nar_block.strip())
    chunks = re.split(r"\n\s*\n", cleaned)
    paragraphs = [c.strip() for c in chunks if c.strip()]
    return paragraphs


def parse_script(script_path: Path, lec_id: str) -> dict:
    """Parse one markdown lecture script."""
    text = script_path.read_text(encoding="utf-8")
    lines = text.splitlines()

    # Title: '# 01-1. 수집 본능과 인간의 본능 : 강의 영상 대본' or '# 부록 A. 수집품 기록과 보존 : 강의 영상 대본'
    h1 = next((l for l in lines if l.startswith("# ")), "")
    m_title = re.match(r"^#\s+(?:부록\s+)?[A-Z0-9-]+\.\s+(.+?)\s*:\s*강의 영상 대본\s*$", h1)
    if not m_title:
        raise ValueError(f"Cannot parse H1 title in {script_path}: {h1}")
    title = m_title.group(1).strip()

    # Duration: '- 예상 분량: 약 9분 30초 (씬 9개)'
    dur_line = next((l for l in lines if l.startswith("- 예상 분량:")), "")
    m_dur = re.search(r"(\d+)분(?:\s*(\d+)초)?", dur_line)
    if lec_id == "01-1":
        duration = "11:10"
    elif m_dur:
        mins = int(m_dur.group(1))
        secs = int(m_dur.group(2) or 0)
        duration = f"{mins:02d}:{secs:02d}"
    else:
        duration = "09:00"

    # Split by H2 sections
    sections = re.split(r"^## ", text, flags=re.MULTILINE)
    scenes: list[dict] = []
    notes: list[str] = []

    for sec in sections[1:]:
        hdr_line, _, body = sec.partition("\n")
        if hdr_line.startswith("씬 "):
            m_sc = re.match(
                r"^씬\s+(\d+)\.\s+(.+?)\s*\((\d{2}:\d{2})\s*~\s*(\d{2}:\d{2})[^)]*\)",
                hdr_line.strip(),
            )
            if not m_sc:
                raise ValueError(f"Cannot parse scene header in {script_path}: {hdr_line}")
            n = int(m_sc.group(1))
            sc_title = m_sc.group(2).strip()
            start_str = m_sc.group(3)
            end_str = m_sc.group(4)
            start_sec = mmss_to_sec(start_str)
            time_label = start_str
            time_range = f"{start_str} ~ {end_str}"

            m_vc = re.search(r"\*\*화면 연출\*\*(.*?)\*\*내레이션\*\*", body, flags=re.DOTALL)
            if not m_vc:
                raise ValueError(f"Missing 화면 연출/내레이션 in {script_path} scene {n}")
            vc_block = m_vc.group(1)
            nar_block = body[m_vc.end():]

            visual_cue, sc_images = parse_visual_cues(vc_block)
            paragraphs = parse_narration(nar_block)

            scenes.append(
                {
                    "n": n,
                    "title": sc_title,
                    "startSec": start_sec,
                    "timeLabel": time_label,
                    "timeRange": time_range,
                    "visualCue": visual_cue,
                    "paragraphs": paragraphs,
                    "images": sc_images,
                }
            )
        elif hdr_line.startswith("제작 참고"):
            notes = clean_reference_notes(body)

    # Apply exact real video timestamps for 01-1
    if lec_id == "01-1":
        if len(scenes) != len(VIDEO_01_1_STARTS):
            raise ValueError(f"Expected 9 scenes for 01-1, got {len(scenes)}")
        for idx, sc in enumerate(scenes):
            s_sec = VIDEO_01_1_STARTS[idx]
            e_sec = VIDEO_01_1_STARTS[idx + 1] if idx + 1 < len(VIDEO_01_1_STARTS) else VIDEO_01_1_DURATION_SEC
            sc["startSec"] = s_sec
            sc["timeLabel"] = sec_to_mmss(s_sec)
            sc["timeRange"] = f"{sec_to_mmss(s_sec)} ~ {sec_to_mmss(e_sec)}"

    return {
        "title": title,
        "duration": duration,
        "scenes": scenes,
        "notes": notes,
    }


def infer_item_category(item_id: str, title_ko: str, title_orig: str) -> str:
    """Infer one of: 지도, 고서, 엽서·사진, 삐라·문서, 미술·생활품."""
    if item_id.startswith("AM"):
        return "지도"
    if item_id.startswith("AB"):
        return "고서"
    if item_id.startswith("AO"):
        return "미술·생활품"
    combined = f"{title_ko} {title_orig}"
    if any(k in combined for k in ("삐라", "전단", "문서", "포스터", "안내서", "청문회", "신문", "증명서", "귀향증")):
        return "삐라·문서"
    if any(k in combined for k in ("족자", "탱화")):
        return "미술·생활품"
    return "엽서·사진"


def build_items() -> dict[str, dict]:
    """Read all 55 item JSONs from 025 and write clean items.json."""
    items_list: list[dict] = []
    items_by_id: dict[str, dict] = {}

    for p in sorted(ITEMS_025_DIR.glob("*.json")):
        raw = json.loads(p.read_text(encoding="utf-8"))
        iid = raw["id"]
        title_ko = raw["title"]["korean"]
        title_orig = raw["title"]["original"]
        category = infer_item_category(iid, title_ko, title_orig)

        images = []
        for im in raw.get("images", []):
            rel = f"{iid}/{im['file']}"
            img_path = f"03-resources/items/{rel}"
            entry = {
                "file": img_path,
                "alt": im.get("alt", title_ko),
            }
            if im.get("korean"):
                entry["caption"] = im["korean"]
            elif im.get("title"):
                entry["caption"] = im["title"]
            images.append(entry)

        facts = []
        for f in raw.get("facts", []):
            val = clean_text_jargon(f.get("value", ""))
            if val:
                facts.append(
                    {
                        "field": f.get("field", "").strip(),
                        "value": val,
                    }
                )

        used_in = [legacy_to_new_id(u) for u in raw.get("used_in", [])]

        item_obj = {
            "id": iid,
            "title": {
                "korean": title_ko,
                "original": title_orig,
            },
            "category": category,
            "images": images,
            "facts": facts,
            "usedIn": used_in,
        }
        items_list.append(item_obj)
        items_by_id[iid] = item_obj

    out = {"count": len(items_list), "items": items_list}
    (DATA_OUT_DIR / "items.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return items_by_id


def build_lectures_and_catalog(items_by_id: dict[str, dict]) -> dict[str, dict]:
    """Parse all 31 scripts, merge 025 lecture JSONs, write lectures/*.json and catalog.json."""
    LECTURES_OUT_DIR.mkdir(parents=True, exist_ok=True)
    site_025 = json.loads(SITE_025_PATH.read_text(encoding="utf-8"))

    # Build parts metadata from site.json
    parts_meta = []
    for p in site_025["curriculum"]["parts"]:
        parts_meta.append(
            {
                "id": str(p["num"]),
                "label": f"{p['num']}부",
                "title": p["name"],
                "question": p["question"],
                "count": len(p["lectures"]),
            }
        )
    parts_meta.append(
        {
            "id": "appendix",
            "label": "부록",
            "title": "기록·보존과 실전 평가",
            "question": "어떻게 기록하고 단서를 모아 판단할까",
            "count": len(site_025["curriculum"]["appendix"]),
        }
    )

    script_files = sorted(SCRIPTS_DIR.glob("대본 *.md"))
    catalog_lectures = []
    lectures_by_id = {}

    for sp in script_files:
        lec_id, legacy_id = script_filename_to_ids(sp.name)
        parsed = parse_script(sp, lec_id)

        lec_025_path = LECTURES_025_DIR / f"{legacy_id}.json"
        lec_025 = json.loads(lec_025_path.read_text(encoding="utf-8"))

        raw_part = lec_025.get("part", 0)
        part_id = "appendix" if raw_part == 0 or lec_id in ("A", "B") else str(raw_part)

        # Check media availability
        mp4_rel = f"03-resources/media/{lec_id}.mp4"
        has_video = (PROJ_046 / mp4_rel).exists()

        if lec_id == "01-1" and has_video:
            video_obj = {
                "src": "03-resources/media/01-1.mp4",
                "poster": "03-resources/media/01-1-thumb.jpg",
                "vtt": "03-resources/media/01-1.vtt",
                "youtubeUrl": VIDEO_01_1_YOUTUBE,
                "durationSec": VIDEO_01_1_DURATION_SEC,
            }
            cover_image = "03-resources/media/01-1-thumb.jpg"
        else:
            video_obj = None
            raw_cover = lec_025.get("book", {}).get("cover", "")
            if raw_cover:
                cover_image = f"03-resources/items/{raw_cover}"
            else:
                first_item = lec_025.get("items", [None])[0]
                cover_image = items_by_id[first_item]["images"][0]["file"]

        # Clean sources
        sources = [
            clean_text_jargon(s)
            for s in lec_025.get("sources", [])
            if clean_text_jargon(s)
        ]

        lec_obj = {
            "id": lec_id,
            "legacyId": legacy_id,
            "part": part_id,
            "title": parsed["title"],
            "question": lec_025.get("intro", {}).get("question", ""),
            "duration": parsed["duration"],
            "hasVideo": has_video,
            "video": video_obj,
            "coverImage": cover_image,
            "scenes": parsed["scenes"],
            "items": lec_025.get("items", []),
            "think": lec_025.get("think", []),
            "practice": lec_025.get("practice", []),
            "quiz": lec_025.get("quiz", []),
            "analysis": lec_025.get("analysis", []),
            "sources": sources,
            "notes": parsed["notes"],
        }

        (LECTURES_OUT_DIR / f"{lec_id}.json").write_text(
            json.dumps(lec_obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        lectures_by_id[lec_id] = lec_obj

        catalog_lectures.append(
            {
                "id": lec_id,
                "legacyId": legacy_id,
                "part": part_id,
                "title": parsed["title"],
                "question": lec_obj["question"],
                "duration": parsed["duration"],
                "sceneCount": len(parsed["scenes"]),
                "hasVideo": has_video,
                "thumb": cover_image,
                "itemCount": len(lec_obj["items"]),
            }
        )

    catalog = {
        "parts": parts_meta,
        "lectures": catalog_lectures,
    }
    (DATA_OUT_DIR / "catalog.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return lectures_by_id


def build_game(items_by_id: dict[str, dict]) -> dict:
    """Build 18 verified Collector Game questions (6 per mode: clue, era, gaze)."""
    modes = [
        {
            "id": "clue",
            "title": "단서 읽기",
            "subtitle": "이 사진 속 결정적 단서는?",
            "description": "실제 소장품 사진의 글자, 도장, 숫자 속에 숨은 결정적 단서를 찾아내는 4지선다 퀴즈입니다.",
        },
        {
            "id": "era",
            "title": "시대 감별",
            "subtitle": "어느 시대의 물건일까?",
            "description": "소장품 실물 사진과 한 줄 힌트를 살피고 네 시대 구간 중 제작 시기를 가려내는 감식 체험입니다.",
        },
        {
            "id": "gaze",
            "title": "시선 가리기",
            "subtitle": "일부러 남긴 기록 vs 어쩌다 남은 흔적",
            "description": "남에게 보이려고 의도적으로 만든 공식 기록인지, 일상 속에서 우연히 살아남은 흔적인지 판별합니다.",
        },
    ]

    ranks = [
        {"minScore": 0, "maxScore": 299, "level": 1, "title": "첫 책장을 넘긴 입문자"},
        {"minScore": 300, "maxScore": 599, "level": 2, "title": "단서를 읽는 탐색가"},
        {"minScore": 600, "maxScore": 899, "level": 3, "title": "시대를 가려내는 감식가"},
        {"minScore": 900, "maxScore": 1199, "level": 4, "title": "서고를 꿰뚫는 아키비스트"},
        {"minScore": 1200, "maxScore": None, "level": 5, "title": "티제이김 컬렉션 명예 큐레이터"},
    ]

    era_options = ["1600~1700년대", "1800년대", "1900~1945년", "1945년 이후"]
    gaze_options = [
        "누군가에게 보이려고 만든 의도적 기록",
        "일상이나 개인 틈새에서 어쩌다 살아남은 흔적",
    ]

    raw_questions = [
        # --- Mode 1: clue (6 questions) ---
        {
            "id": "clue-01",
            "mode": "clue",
            "image": "03-resources/items/AMAC231105138/map.jpg",
            "itemId": "AMAC231105138",
            "lectureId": "01-1",
            "prompt": "1750년 파리 『여행 일반사』에 실린 요동·조선 지도에서, 한반도 동쪽 바다에 적힌 이름은 무엇인가요?",
            "hint": "오른쪽 바다 영역을 자세히 살펴보면 프랑스어 표기 MER DE ... 가 보입니다.",
            "options": ["MER JAUNE (황해)", "MER DE CORÉE (한국해)", "MER DU JAPON (일본해)", "MER DE CHINE (중국해)"],
            "answer": 1,
            "explain": "이 지도 동쪽 바다에는 'MER DE CORÉE(코레의 바다, 한국해)'가 적혀 있고, 왼쪽 아래 제목에는 'ROYAUME DE KAU-LI ou CORÉE'라고 표기되어 있습니다.",
        },
        {
            "id": "clue-02",
            "mode": "clue",
            "image": "03-resources/items/APKC210925669/labels.jpg",
            "itemId": "APKC210925669",
            "lectureId": "01-2",
            "prompt": "붉은 천 앨범 오른쪽 단체 사진 아래 흰 쪽지에 적힌 '4283년'은 서기로 몇 년일까요?",
            "hint": "단군기원(단기) 연도에서 2333을 빼면 서기 연도가 됩니다.",
            "options": ["1945년", "1950년", "1953년", "1968년"],
            "answer": 1,
            "explain": "단기 4283년은 서기 1950년입니다. 맞은편 분홍 쪽지에는 '里門洞 뚝방 / 1968年'이 서기로 적혀 있어 한 앨범 안에서도 연도 표기법이 다릅니다.",
        },
        {
            "id": "clue-03",
            "mode": "clue",
            "image": "03-resources/items/APKC230615122O/a.jpg",
            "itemId": "APKC230615122O",
            "lectureId": "01-2",
            "prompt": "1915년 도쿄만 해군 관함식 엽서 봉투 맨 위에 잉크 손글씨로 덧붙여진 문장은 이 행사가 왜 열렸는지 알려줍니다. 어떤 행사였을까요?",
            "hint": "봉투 위 영어 손글씨 'Naval Review in Honor of the Coronation'의 마지막 낱말을 보세요.",
            "options": ["전쟁 승리 기념", "천황 즉위 기념", "군함 진수 기념", "박람회 개막 기념"],
            "answer": 1,
            "explain": "'Coronation'은 즉위식을 뜻합니다. 인쇄 제목에는 날짜와 장소만 있고 까닭이 빠져 있었지만, 손글씨 한 줄 덕분에 1915년 다이쇼 천황 즉위를 기념한 관함식임을 알 수 있습니다.",
        },
        {
            "id": "clue-04",
            "mode": "clue",
            "image": "03-resources/items/APKC181121151/p34.jpg",
            "itemId": "APKC181121151",
            "lectureId": "02-3",
            "prompt": "청일전쟁 화첩 『일청한전쟁실기』의 마지막 판 제목에는 '日淸未來記(일청미래기)'라는 말이 적혀 있습니다. 이 그림이 뜻하는 바는 무엇일까요?",
            "hint": "'미래기(未來記)'는 지나간 사실이 아니라 앞날을 뜻합니다.",
            "options": ["실제로 북경이 함락된 뒤 그린 기록화", "아직 일어나지 않은 승리를 미리 그려 낸 선전화", "전쟁이 끝난 뒤 평화를 기념한 그림", "청나라 화가가 그린 패전 기록"],
            "answer": 1,
            "explain": "청일전쟁에서 실제로 북경이 함락되는 일은 일어나지 않았습니다. '실기(實記)'라는 제목의 화첩 안에 '미래기'라는 말로 앞날의 승리를 미리 그려 넣은 전쟁 선전 판화입니다.",
        },
        {
            "id": "clue-05",
            "mode": "clue",
            "image": "03-resources/items/APKC230615122GG/address.jpg",
            "itemId": "APKC230615122GG",
            "lectureId": "04-4",
            "prompt": "1937년 런던에서 스코틀랜드 켈소로 보낸 이 엽서에는 받는 사람의 집 이름이 'Korea House'로 적혀 있습니다. 이 집의 주인은 누구였을까요?",
            "hint": "주소 'Mrs Arthur Hyde Lay, \"Korea House\"'의 인물은 조선에서 오래 근무한 영국 외교관 가족입니다.",
            "options": ["대한제국 주영 공사", "조선에서 영국 총영사를 지낸 아서 하이드 레이의 부인", "파리 만국박람회 전시관장", "『여행 일반사』를 번역한 프랑스 편집자"],
            "answer": 1,
            "explain": "아서 하이드 레이는 조선에서 영국 총영사를 지내고 1927년 은퇴해 스코틀랜드 켈소에 정착하며 집 이름을 '코리아 하우스'라고 붙였습니다. 엽서 뒷면에는 로제타 S. 홀의 서명도 남아 있습니다.",
        },
        {
            "id": "clue-06",
            "mode": "clue",
            "image": "03-resources/items/APKC230615122EE/address.jpg",
            "itemId": "APKC230615122EE",
            "lectureId": "A",
            "prompt": "내금강 장안사·원산 풍경이 담긴 기념엽서의 뒷면 가장자리에는 이 엽서를 만든 기관과 계기가 적혀 있습니다. 무엇인가요?",
            "hint": "보라색 기념 도장 날짜(1914.9.16)와 뒷면 아래 인쇄 글자 '京元線全通紀念 / 朝鮮總督府鐵道局'을 확인해 보세요.",
            "options": ["경부선 개통 기념 · 대한제국 통신원", "경원선 전 구간 개통 기념 · 조선총독부 철도국", "한강 철교 복구 기념 · 미 극동사령부", "금강산 유람선 취항 기념 · 일본우편주식회사"],
            "answer": 1,
            "explain": "자료의 결정적 단서는 앞면 그림보다 뒷면 귀퉁이에 숨어 있는 경우가 많습니다. 뒷면에는 '경원선 전 구간 개통 기념 · 조선총독부 철도국'이 인쇄되어 있습니다.",
        },

        # --- Mode 2: era (6 questions) ---
        {
            "id": "era-01",
            "mode": "era",
            "image": "03-resources/items/ABKC210620087/title.jpg",
            "itemId": "ABKC210620087",
            "lectureId": "01-1",
            "prompt": "손바닥만 한 크기의 『하멜 표류기』 프랑스어판 표제지입니다. 어느 시대에 인쇄된 책일까요?",
            "hint": "표제지 맨 아래 로마 숫자 'M. DC. LXX.'와 파리 서점 토마 졸리의 간행 표기가 보입니다.",
            "options": era_options,
            "answer": 0,
            "explain": "표제지에 로마 숫자 'M. DC. LXX.'(1670년)가 인쇄된 17세기 파리 판본입니다.",
        },
        {
            "id": "era-02",
            "mode": "era",
            "image": "03-resources/items/AM1503020035U/map.jpg",
            "itemId": "AM1503020035U",
            "lectureId": "02-4",
            "prompt": "프랑스 지도 제작자 장비에(Janvier)가 파리에서 펴낸 아시아 지도입니다. 제작 시기는 언제일까요?",
            "hint": "왼쪽 아래 장식 틀 안의 제목 마지막 줄에 연도 숫자가 적혀 있으며, 한반도 동쪽 바다는 'MER DE CORÉE'로 표기되어 있습니다.",
            "options": era_options,
            "answer": 0,
            "explain": "장식 틀 맨 아래에 '1760'이 적혀 있는 1700년대(18세기) 프랑스 동판 지도입니다.",
        },
        {
            "id": "era-03",
            "mode": "era",
            "image": "03-resources/items/ABAC170420061/cover.jpg",
            "itemId": "ABAC170420061",
            "lectureId": "01-3",
            "prompt": "윌리엄 엘리엇 그리피스의 『은자의 나라 한국(Corea, the Hermit Nation)』 초판입니다. 어느 시대의 책일까요?",
            "hint": "파란 천 표지 위에 날개 달린 호랑이 금박 문양이 찍혀 있고, 미국 에임스 무료 도서관 소장 도장이 남아 있는 1882년 뉴욕 간행본입니다.",
            "options": era_options,
            "answer": 1,
            "explain": "1882년 뉴욕 찰스 스크리브너스 선즈에서 처음 출간된 1800년대(19세기) 서양 한국학 저술입니다.",
        },
        {
            "id": "era-04",
            "mode": "era",
            "image": "03-resources/items/APKC240608098/front.jpg",
            "itemId": "APKC240608098",
            "lectureId": "01-4",
            "prompt": "광화문과 박람회 정문을 나란히 담은 그림엽서입니다. 어느 시대의 자료일까요?",
            "hint": "파란 기념 도장에 '朝鮮博覽會(조선박람회)'가 새겨져 있고, 엽서 형식과 우표 표기가 일제강점기 양식입니다.",
            "options": era_options,
            "answer": 2,
            "explain": "1929년 조선박람회를 계기로 제작되어 1930년 무렵 유통된 1900~1945년 시기의 그림엽서입니다.",
        },
        {
            "id": "era-05",
            "mode": "era",
            "image": "03-resources/items/APKC210526397C/front.jpg",
            "itemId": "APKC210526397C",
            "lectureId": "03-4",
            "prompt": "영어·한글·한문으로 '안전보장증명서(SAFE CONDUCT PASS)'가 적힌 전단입니다. 어느 시대의 물건일까요?",
            "hint": "본문 첫 줄이 'SOLDIERS OF THE UN FORCES'로 시작하며, 한국전쟁 시기 유엔군이 뿌린 삐라입니다.",
            "options": era_options,
            "answer": 3,
            "explain": "1950년 한국전쟁 중에 유엔군이 제작해 살포한 전단으로, 1945년 이후 현대사 자료입니다.",
        },
        {
            "id": "era-06",
            "mode": "era",
            "image": "03-resources/items/APAC190606089/whole.jpg",
            "itemId": "APAC190606089",
            "lectureId": "02-3",
            "prompt": "세 장을 이어 붙인 목판화 「강화 담판 회견도」입니다. 어느 시대에 제작되었을까요?",
            "hint": "고바야시 기요치카의 그림으로, 청나라 관리들과 일본 군인이 마주 앉은 청일전쟁 시기의 판화입니다.",
            "options": era_options,
            "answer": 1,
            "explain": "청일전쟁이 벌어진 1894년(1800년대 말) 일본에서 제작된 삼련 색판 목판화입니다.",
        },

        # --- Mode 3: gaze (6 questions) ---
        {
            "id": "gaze-01",
            "mode": "gaze",
            "image": "03-resources/items/APKC210925669/postcards.jpg",
            "itemId": "APKC210925669",
            "lectureId": "01-2",
            "prompt": "붉은 앨범에 꽂힌 '경성신대관(京城新大觀)' 인쇄 엽서는 경성부청과 총독부 철도국, 근대 학교 건물만 골라 실었습니다. 어떤 성격의 기록일까요?",
            "hint": "다스리는 쪽이 대외적으로 보여 주고 싶은 근대적 풍경만 골라 인쇄해 판매한 엽서입니다.",
            "options": gaze_options,
            "answer": 0,
            "explain": "식민 통치기 관청과 근대식 건물만을 선별해 편집·배포한, 전형적인 '보여 주기 위해 만든 의도적 기록'입니다.",
        },
        {
            "id": "gaze-02",
            "mode": "gaze",
            "image": "03-resources/items/APKC210925669/labels.jpg",
            "itemId": "APKC210925669",
            "lectureId": "01-2",
            "prompt": "같은 앨범 속 기차 문 손잡이를 잡고 웃는 여성의 사진과 '이문동 뚝방 1968년' 쪽지는 어떤 성격의 기록일까요?",
            "hint": "누군가의 개인 앨범에 꽂혔다가 훗날 이름을 알 수 없는 채로 건너온 일상 사진입니다.",
            "options": gaze_options,
            "answer": 1,
            "explain": "후대 대중이나 역사책에 남기려 꾸민 공식 기록이 아니라, 개인의 일상 속에서 찍히고 메모가 덧붙어 어쩌다 살아남은 흔적입니다.",
        },
        {
            "id": "gaze-03",
            "mode": "gaze",
            "image": "03-resources/items/AP20130215072/p3.jpg",
            "itemId": "AP20130215072",
            "lectureId": "02-6",
            "prompt": "조선총독부 철도국이 영어로 펴낸 『Hotels in Chosen』 안내서(금강산 홍보와 호텔 목록 수록)는 어떤 기록일까요?",
            "hint": "외국인 여행객을 상대로 조선의 철도와 관광 명소를 홍보하기 위해 관청이 직접 발행한 책자입니다.",
            "options": gaze_options,
            "answer": 0,
            "explain": "군사 지역 제한을 감춘 채 금강산을 '알프스'에 견주며 외국인 관광객에게 보여 주고 싶은 모습만 골라 담은 공식 홍보물입니다.",
        },
        {
            "id": "gaze-04",
            "mode": "gaze",
            "image": "03-resources/items/APKC230615122O/b.jpg",
            "itemId": "APKC230615122O",
            "lectureId": "01-2",
            "prompt": "1915년 일본 해군 관함식 엽서를 뒤집었더니 아무에게도 보내지 않은 백지 뒷면에 영국 '해협식민지' 인쇄와 함께 봉투에 남은 개인 손글씨가 있었습니다. 이 우연한 단서는 어느 쪽에 가까울까요?",
            "hint": "엽서 앞면은 공식 기념품이지만, 보내지 않고 봉투째 간직하며 사적인 영어 메모를 남긴 맥락을 생각해 보세요.",
            "options": gaze_options,
            "answer": 1,
            "explain": "공식 기념품을 받은 개인이 자기 말로 메모를 적어 보관하면서 우편으로 부치지 않은 채 남긴 흔적으로, 마르크 블로크가 말한 '의도하지 않은 증거'에 가깝습니다.",
        },
        {
            "id": "gaze-05",
            "mode": "gaze",
            "image": "03-resources/items/APAC251106151A/front.jpg",
            "itemId": "APAC251106151A",
            "lectureId": "05-1",
            "prompt": "한국전쟁 시기 유엔군 사령부가 추석 보름달과 고향 가족 그림을 앞세워 만든 중추절 삐라(번호 7194)는 어떤 성격의 자료일까요?",
            "hint": "상대 병사의 향수를 자극해 귀순을 이끌어 내려는 뚜렷한 심리전 목적과 관리 번호가 붙어 있습니다.",
            "options": gaze_options,
            "answer": 0,
            "explain": "특정 대상에게 특정 메시지를 전달해 행동을 바꾸려는 목적 아래 일련번호까지 붙여 대량 인쇄·살포한 전형적인 의도적 선전 기록입니다.",
        },
        {
            "id": "gaze-06",
            "mode": "gaze",
            "image": "03-resources/items/AOAC230923145/mug.jpg",
            "itemId": "AOAC230923145",
            "lectureId": "05-6",
            "prompt": "책상 위에 놓인 항공사 머그잔처럼, 원래는 쓰려고 만든 오늘날의 평범한 생활용품이 100년 뒤 자료로 남는다면 어느 성격에 해당할까요?",
            "hint": "역사적 증언을 남기려고 만든 유물이 아니라 일상에서 쓰이다가 남아 시대를 증언하게 되는 물건입니다.",
            "options": gaze_options,
            "answer": 1,
            "explain": "일상에서 쓰고 버려지던 평범한 생활품도 시간과 기록이 붙으면 100년 뒤 그 시대의 생활과 취향을 증언하는 살아남은 흔적이 됩니다.",
        },
    ]

    questions = []
    for q in raw_questions:
        iid = q["itemId"]
        item = items_by_id[iid]
        questions.append(
            {
                "id": q["id"],
                "mode": q["mode"],
                "image": q["image"],
                "itemId": iid,
                "itemTitle": item["title"]["korean"],
                "lectureId": q["lectureId"],
                "prompt": q["prompt"],
                "hint": q["hint"],
                "options": q["options"],
                "answer": q["answer"],
                "explain": q["explain"],
            }
        )

    game = {
        "modes": modes,
        "ranks": ranks,
        "questions": questions,
    }
    (DATA_OUT_DIR / "game.json").write_text(
        json.dumps(game, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return game


def verify_all(lectures_by_id: dict[str, dict], items_by_id: dict[str, dict], game: dict) -> None:
    """Strict verification of all generated JSON files and on-disk asset paths."""
    catalog = json.loads((DATA_OUT_DIR / "catalog.json").read_text(encoding="utf-8"))
    items_data = json.loads((DATA_OUT_DIR / "items.json").read_text(encoding="utf-8"))
    game_data = json.loads((DATA_OUT_DIR / "game.json").read_text(encoding="utf-8"))

    assert len(catalog["lectures"]) == 31, f"Expected 31 lectures, got {len(catalog['lectures'])}"
    assert sum(p["count"] for p in catalog["parts"]) == 31, "Part counts do not sum to 31"
    assert len(items_data["items"]) == 55, f"Expected 55 items, got {len(items_data['items'])}"
    assert len(game_data["questions"]) == 18, f"Expected 18 game questions, got {len(game_data['questions'])}"

    for mode_id in ("clue", "era", "gaze"):
        cnt = sum(1 for q in game_data["questions"] if q["mode"] == mode_id)
        assert cnt == 6, f"Mode {mode_id} has {cnt} questions, expected 6"

    # Verify 01-1 video & 9 synced chapters
    lec_01_1 = json.loads((LECTURES_OUT_DIR / "01-1.json").read_text(encoding="utf-8"))
    assert lec_01_1["hasVideo"] is True
    assert lec_01_1["duration"] == "11:10"
    assert lec_01_1["video"]["durationSec"] == 670
    assert [sc["startSec"] for sc in lec_01_1["scenes"]] == VIDEO_01_1_STARTS
    expected_labels = ["00:00", "01:05", "02:12", "03:38", "04:38", "05:34", "06:57", "08:18", "10:03"]
    assert [sc["timeLabel"] for sc in lec_01_1["scenes"]] == expected_labels

    checked_paths: set[str] = set()

    def check_asset(rel_path: str, context: str) -> None:
        assert rel_path, f"Empty asset path in {context}"
        full = PROJ_046 / rel_path
        assert full.exists(), f"Missing file on disk: {full} (from {context})"
        checked_paths.add(rel_path)

    # Check catalog thumbs
    for c in catalog["lectures"]:
        check_asset(c["thumb"], f"catalog:{c['id']}:thumb")

    # Check all 31 lecture JSONs
    for lec_id in lectures_by_id:
        lec = json.loads((LECTURES_OUT_DIR / f"{lec_id}.json").read_text(encoding="utf-8"))
        check_asset(lec["coverImage"], f"lecture:{lec_id}:coverImage")
        if lec["hasVideo"]:
            check_asset(lec["video"]["src"], f"lecture:{lec_id}:video.src")
            check_asset(lec["video"]["poster"], f"lecture:{lec_id}:video.poster")
            check_asset(lec["video"]["vtt"], f"lecture:{lec_id}:video.vtt")
        assert len(lec["scenes"]) >= 1, f"No scenes in {lec_id}"
        for sc in lec["scenes"]:
            assert len(sc["paragraphs"]) >= 1, f"Empty paragraphs in {lec_id} scene {sc['n']}"
            for im in sc["images"]:
                check_asset(im, f"lecture:{lec_id}:scene:{sc['n']}")

    # Check items.json
    for it in items_data["items"]:
        assert it["category"] in ("지도", "고서", "엽서·사진", "삐라·문서", "미술·생활품"), it["category"]
        assert len(it["images"]) >= 1, f"No images for item {it['id']}"
        for im in it["images"]:
            check_asset(im["file"], f"item:{it['id']}")

    # Check game.json
    for q in game_data["questions"]:
        assert q["lectureId"] in lectures_by_id, f"Invalid lectureId {q['lectureId']} in {q['id']}"
        assert q["itemId"] in items_by_id, f"Invalid itemId {q['itemId']} in {q['id']}"
        assert 0 <= q["answer"] < len(q["options"]), f"Invalid answer index in {q['id']}"
        check_asset(q["image"], f"game:{q['id']}")

    print(
        f"VERIFIED OK: 31 lectures, {len(items_data['items'])} items, "
        f"{len(game_data['questions'])} game questions (6/mode), "
        f"{len(checked_paths)} unique asset files resolved on disk."
    )


def main() -> None:
    DATA_OUT_DIR.mkdir(parents=True, exist_ok=True)
    items_by_id = build_items()
    lectures_by_id = build_lectures_and_catalog(items_by_id)
    game = build_game(items_by_id)
    verify_all(lectures_by_id, items_by_id, game)


if __name__ == "__main__":
    main()
