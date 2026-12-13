#!/usr/bin/env python3
"""038 사이트용 사진 만들기 — Codex 원본(PNG) → web/*.webp + scenes.js

Codex 가 사진을 다시 만들거나 보정하면 이것만 다시 돌린다:
    uv run --with pillow python resources/build_web.py

- 어떤 사진을 쓸지는 아래 USE 표 (사이트 이름 → 원본 파일)
- 액자 창 좌표는 manifest.json 의 같은 source 항목에서 읽는다 (손으로 옮겨 적지 않음)
- 흰 여백을 잘라 낸 지도 사본(art/)도 여기서 만든다
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent          # 038/resources
ASSETS = HERE.parent.parent / "assets" / "img"   # web-project/assets/img

# 사이트에서 부르는 이름 → 원본 (resources 기준)
USE = {
    "H-01_c": "generated/H-01_c.png",
    "H-01_b": "generated/H-01_b.png",
    "H-02": "generated/H-02_a.png",
    "L-01": "generated/L-01_c.png",
    "L-02": "generated/L-02_a.png",
    "P-01": "generated/test/P-01_a.png",
    "P-01L": "generated/P-01L_b.png",
    "P-02": "generated/P-02_a.png",
    "C-01": "generated/C-01_a.png",
}
# manifest 에 없는 1차 시험 사진의 창 (직접 잰 값)
EXTRA_FRAMES = {"generated/test/P-01_a.png": [[279, 334, 560, 721]]}


def frames_from_manifest() -> dict[str, list[list[int]]]:
    out: dict[str, list[list[int]]] = {}
    for e in json.loads((HERE / "manifest.json").read_text()):
        src = e.get("source") or ""
        fr = [[f["x"], f["y"], f["w"], f["h"]] for f in e.get("frames", []) if {"x", "y", "w", "h"} <= f.keys()]
        if src:
            out[src] = fr
    return out


def trim_maps() -> None:
    """지도 스캔의 흰 종이 여백을 잘라 art/ 에 사본 (액자 합성용, 원본은 그대로)."""
    (HERE / "art").mkdir(exist_ok=True)
    for p in sorted(ASSETS.glob("[0-1][0-9]-*.jpg")):
        im = Image.open(p).convert("RGB")
        g = ImageOps.grayscale(im).point(lambda v: 255 if v < 228 else 0)
        small = g.resize((g.width // 4, g.height // 4))
        bb = small.point(lambda v: 255 if v > 90 else 0).getbbox()
        if not bb:
            continue
        x0, y0, x1, y1 = (v * 4 for v in bb)
        box = (max(0, x0 - 6), max(0, y0 - 6), min(im.width, x1 + 6), min(im.height, y1 + 6))
        im.crop(box).save(HERE / "art" / p.name, quality=88)


def main() -> None:
    mf = frames_from_manifest() | EXTRA_FRAMES
    (HERE / "web").mkdir(exist_ok=True)
    scenes = {}
    for key, src in USE.items():
        im = Image.open(HERE / src).convert("RGB")
        im.save(HERE / "web" / f"{key}.webp", "WEBP", quality=82, method=6)
        if src not in mf:
            raise SystemExit(f"manifest 에 창 좌표가 없음: {src}")
        scenes[key] = {"w": im.width, "h": im.height, "frames": mf[src], "src": src}
        print(f"{key:7} {im.width}x{im.height}  창 {len(mf[src])}개  ← {src}")
    js = "/* build_web.py 가 만든 파일 — 손으로 고치지 말 것 (원본: manifest.json) */\nwindow.SCENES_038 = " + json.dumps(scenes, ensure_ascii=False, indent=1) + ";\n"
    (HERE / "scenes.js").write_text(js)
    trim_maps()
    print("scenes.js · web/ · art/ 갱신")


if __name__ == "__main__":
    main()
