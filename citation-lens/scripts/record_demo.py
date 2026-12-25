#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scripts/record_demo.py — v2.5 실제 동작 시연 영상 녹화 (Playwright video → ffmpeg MP4).

- docs/demo-v2.5-mobile.mp4  (390×844 · 세로)  : 금액 역산 → 스위치(바늘·도장·라벨 자동 뒤집힘) → 라벨 뒤집기 왕복 → D-day → 살 후보 담기 → 종이 고지서 PNG 저장
- docs/demo-v2.5-desktop.mp4 (1440×900 · 가로) : 금액 역산 → 스위치/라벨 뒤집기 → 살 후보 → 모델 페이지(/m/dehumidifier/DQ136MWRA) 표·CTA
실행: 로컬 서버(node server.js)를 띄운 뒤 python3 scripts/record_demo.py
"""
import os
import shutil
import subprocess
import time
from pathlib import Path

os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/workspace/.pw-browsers")
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu")

from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
TMP = ROOT / "docs" / "_demo_tmp"
BASE = os.environ.get("DEMO_BASE_URL", "http://127.0.0.1:8787").rstrip("/")


def ffmpeg_mp4(src, dst):
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-c:v", "libx264", "-preset", "medium", "-crf", "20",
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", str(dst)]
    subprocess.run(cmd, check=True)


def smooth_scroll(page, selector, offset=-8, steps=8, pause=0.03):
    page.evaluate("""([sel, off]) => { const el = document.querySelector(sel); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + off, behavior: 'instant' }); }""", [selector, offset])
    page.wait_for_timeout(250)


def main():
    DOCS.mkdir(parents=True, exist_ok=True)
    if TMP.exists():
        shutil.rmtree(TMP)
    TMP.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])
        # ── 1) 모바일 390×844 ──
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                   locale="ko-KR", accept_downloads=True, record_video_dir=str(TMP / "m"), record_video_size={"width": 390, "height": 844})
        mp = mctx.new_page()
        mp.goto(BASE + "/", wait_until="networkidle")
        mp.wait_for_timeout(1600)
        # 금액 역산: 73,220원 → 360kWh 보여 주고, 80,000원으로 바꿔 386kWh가 되는 장면
        mp.fill("#bill", "80000")
        mp.dispatch_event("#bill", "change")
        mp.wait_for_timeout(1500)
        mp.fill("#bill", "73220")
        mp.dispatch_event("#bill", "change")
        mp.wait_for_timeout(1300)
        # 스위치: 바늘 360→409 · 도장 · 라벨 자동 뒤집힘
        mp.click("#powerBtn")
        mp.wait_for_timeout(1900)
        # 라벨 뒤집기 카드로 스크롤 → 버튼으로 앞면/뒷면 왕복
        smooth_scroll(mp, "#labelFlip", -70)
        mp.wait_for_timeout(1300)
        mp.click("#labelFlipBtn")
        mp.wait_for_timeout(1500)
        mp.click("#labelFlipBtn")
        mp.wait_for_timeout(1400)
        # 바로 할 일: 살 후보에 담기
        smooth_scroll(mp, "#nextActions", -8)
        mp.wait_for_timeout(900)
        mp.click("#candBtn")
        mp.wait_for_timeout(1500)
        # 조금 아래로: 한전 사용량 확인·가족 공유
        mp.evaluate("window.scrollBy(0, 360)")
        mp.wait_for_timeout(900)
        # 종이 고지서 PNG 저장
        smooth_scroll(mp, "#sharePngBtn", -260)
        mp.wait_for_timeout(600)
        try:
            with mp.expect_download(timeout=10000) as dl:
                mp.click("#sharePngBtn")
            dl.value.save_as(str(TMP / "receipt.png"))
            mp.wait_for_timeout(900)
        except Exception as e:
            print("mobile download capture:", repr(e))
        # 포함된 고지서를 살짝 보여 주듯 #revisitBar 로
        smooth_scroll(mp, "#revisitBar", -220)
        mp.wait_for_timeout(1000)
        mp.close()
        mctx.close()
        m_webm = next((TMP / "m").glob("*.webm"))
        m_mp4 = DOCS / "demo-v2.5-mobile.mp4"
        ffmpeg_mp4(m_webm, m_mp4)
        print("mobile mp4:", m_mp4, m_mp4.stat().st_size)

        # ── 2) 데스크톱 1440×900 ──
        dctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="ko-KR", accept_downloads=True,
                                   record_video_dir=str(TMP / "d"), record_video_size={"width": 1440, "height": 900})
        dp = dctx.new_page()
        dp.goto(BASE + "/", wait_until="networkidle")
        dp.wait_for_timeout(1700)
        dp.fill("#bill", "80000")
        dp.dispatch_event("#bill", "change")
        dp.wait_for_timeout(1400)
        dp.fill("#bill", "73220")
        dp.dispatch_event("#bill", "change")
        dp.wait_for_timeout(1200)
        dp.click("#powerBtn")
        dp.wait_for_timeout(1900)
        dp.click("#labelFlipBtn")
        dp.wait_for_timeout(1200)
        dp.click("#labelFlipBtn")
        dp.wait_for_timeout(1200)
        dp.click("#candBtn")
        dp.wait_for_timeout(1200)
        # 모델 페이지로 이동해 표·CTA 보여 주기
        dp.click('#siteIndex a[href="/m/dehumidifier/DQ136MWRA"]')
        dp.wait_for_load_state("networkidle")
        dp.wait_for_timeout(1400)
        dp.evaluate("window.scrollBy(0, 420)")
        dp.wait_for_timeout(1400)
        dp.evaluate("window.scrollBy(0, -420)")
        dp.wait_for_timeout(900)
        dp.close()
        dctx.close()
        d_webm = next((TMP / "d").glob("*.webm"))
        d_mp4 = DOCS / "demo-v2.5-desktop.mp4"
        ffmpeg_mp4(d_webm, d_mp4)
        print("desktop mp4:", d_mp4, d_mp4.stat().st_size)
        browser.close()
    shutil.rmtree(TMP, ignore_errors=True)


if __name__ == "__main__":
    main()
