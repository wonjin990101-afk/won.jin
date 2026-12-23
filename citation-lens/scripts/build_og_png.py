#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scripts/build_og_png.py — /og/:slug.png 사전 렌더(1200×630 PNG) 생성기.

로컬 서버(node server.js, 기본 http://127.0.0.1:8787)가 내려 주는 /og/{slug}.svg?p=
(1200×630 동적 판정 카드)을 Playwright Chromium 으로 1:1 래스터화해 og/ 폴더에 저장합니다.
서버(server.js)는 /og/{slug}.png 요청을 받으면 이 PNG 를 평수(p) 버킷에 맞춰 돌려줍니다.

실행: node server.js (별도 터미널) → python3 scripts/build_og_png.py
파일: og/{slug}.png (기본 12평) · og/{slug}-p{pyeong}.png · og/_default.png
"""
import os
import sys
from pathlib import Path

os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/workspace/.pw-browsers")
os.environ.setdefault(
    "LD_LIBRARY_PATH",
    "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu",
)

from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "og"
BASE = os.environ.get("OG_BASE_URL", "http://127.0.0.1:8787")

SLUGS = ["home-air-best-large-space", "air-purifiers-offer-value-money-ko"]
PYEONG = [5, 12, 20, 30, 35, 40]

jobs = []  # (out_name, svg_url_path)
for slug in SLUGS:
    for k in PYEONG:
        name = f"{slug}.png" if k == 12 else f"{slug}-p{k}.png"
        jobs.append((name, f"/og/{slug}.svg?p={k}"))
jobs.append(("_default.png", "/og/unknown-entity-xyz.svg?p=12"))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        for name, path in jobs:
            page.goto(BASE + path, wait_until="load")
            page.screenshot(path=str(OUT / name), clip={"x": 0, "y": 0, "width": 1200, "height": 630})
        browser.close()
    total = 0
    for name, _ in jobs:
        total += (OUT / name).stat().st_size
    print(f"[build_og_png] wrote {len(jobs)} PNGs to og/ ({total} bytes)")


if __name__ == "__main__":
    sys.exit(main())
