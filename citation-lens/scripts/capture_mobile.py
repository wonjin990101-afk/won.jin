#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scripts/capture_mobile.py — scripts/capture_mobile.mjs 의 Python Playwright 위임 실행기.
같은 viewport(390×844) · deviceScaleFactor 1 · 같은 출력 경로(docs/mobile-home.png, docs/mobile-bill.png).
실행: 로컬 서버(node server.js, 기본 http://127.0.0.1:8787)를 띄운 뒤 python3 scripts/capture_mobile.py
"""
import os
from pathlib import Path

os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/workspace/.pw-browsers")
os.environ.setdefault(
    "LD_LIBRARY_PATH",
    "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu",
)

from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
BASE = os.environ.get("CAPTURE_BASE_URL", "http://127.0.0.1:8787")


def main():
    DOCS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=1,
            is_mobile=True,
            has_touch=True,
            locale="ko-KR",
        )
        page = ctx.new_page()

        # 1) 첫 화면 (GET /)
        page.goto(BASE + "/", wait_until="networkidle")
        page.screenshot(path=str(DOCS / "mobile-home.png"))

        # 2) 영수증 카드 + A/B/C 맞대결 (스크롤 위치)
        page.goto(BASE + "/q/home-air-best-humidity?kwh=360&month=12", wait_until="networkidle")
        page.evaluate(
            """() => {
              const el = document.getElementById('receipt');
              const y = el.getBoundingClientRect().top + window.scrollY - 8;
              window.scrollTo(0, y);
            }"""
        )
        page.wait_for_timeout(200)
        page.screenshot(path=str(DOCS / "mobile-bill.png"))

        browser.close()
    for name in ("mobile-home.png", "mobile-bill.png"):
        fp = DOCS / name
        print("[capture_mobile.py] wrote docs/%s (%d bytes)" % (name, fp.stat().st_size))


if __name__ == "__main__":
    main()
