#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scripts/capture_mobile.py — scripts/capture_mobile.mjs 의 Python Playwright 위임 실행기 (v2.2).
같은 viewport · deviceScaleFactor 1 · 같은 출력 경로 5종:
  docs/mobile-home.png (390×844 GET /) · docs/mobile-bill.png (390×844 영수증·액션·A/B/C)
  docs/desktop-1440.png (1440×900 45/55) · docs/mobile-question.png (/q/air-purifiers-offer-value-money-ko)
  docs/mobile-states.png (/states 오류 안내 블록)
390×844 홈 첫 화면의 요소 하단 y를 getBoundingClientRect() 로 실측해 `[measure] k=v` 로 출력한다.
실행: 로컬 서버(node server.js, 기본 http://127.0.0.1:8787)를 띄운 뒤 python3 scripts/capture_mobile.py
"""
import json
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

MEASURE_JS = """() => {
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top + window.scrollY, bottom: b.bottom + window.scrollY, height: b.height }; };
  const r = (v) => Math.round(v * 10) / 10;
  const q = (s) => document.querySelector(s);
  const lh = (el) => parseFloat(getComputedStyle(el).lineHeight);
  const h1 = document.getElementById('h1');
  const hero = document.getElementById('heroLead');
  const revis = document.getElementById('revisit');
  const acts = document.querySelectorAll('.actions .act');
  const out = {
    mastheadBottom: rect(q('.masthead')).bottom,
    heroLeadTop: rect(hero).top,
    heroLeadBottom: rect(hero).bottom,
    heroLeadLines: Math.round(rect(hero).height / lh(hero)),
    h1Top: rect(h1).top,
    h1Bottom: rect(h1).bottom,
    h1Lines: Math.round(rect(h1).height / lh(h1)),
    revisitTop: rect(revis).top,
    revisitBottom: rect(revis).bottom,
    controlTop: rect(q('#control')).top,
    controlBottom: rect(q('#control')).bottom,
    billTop: rect(q('#bill')).top,
    billBottom: rect(q('#bill')).bottom,
    billOutBottom: rect(q('#billOut')).bottom,
    verdictTop: rect(q('#verdict')).top,
    verdictBottom: rect(q('#verdict')).bottom,
    meterTop: rect(q('#meterSvg')).top,
    meterBottom: rect(q('#meterSvg')).bottom,
    powerBtnBottom: rect(q('#powerBtn')).bottom,
    stampBottom: rect(q('#stamp')).bottom,
    ddayTop: rect(q('#ddayLine')) ? rect(q('#ddayLine')).top : 0,
    ddayBottom: rect(q('#ddayLine')) ? rect(q('#ddayLine')).bottom : 0,
    receiptCardTop: rect(document.getElementById('receiptCard')).top,
    deltaValBottom: rect(document.getElementById('deltaVal')).bottom,
    annualDeltaBottom: rect(document.getElementById('annualDelta')).bottom,
    summaryBottom: rect(q('details.bill-accordion summary')).bottom,
    labelFlipTop: rect(q('#labelFlip')).top,
    labelFlipBottom: rect(q('#labelFlip')).bottom,
    nextActionsTop: rect(q('#nextActions')).top,
    nextActionsBottom: rect(q('#nextActions')).bottom,
    pngBtnTop: rect(q('#sharePngBtn')).top,
    pngBtnBottom: rect(q('#sharePngBtn')).bottom,
    receiptCardBottom: rect(document.getElementById('receiptCard')).bottom,
    revisitBarTop: rect(document.getElementById('revisitBar')).top,
    revisitBarBottom: rect(document.getElementById('revisitBar')).bottom,
    actionsTop: rect(q('.actions')).top,
    actionRow1Bottom: Math.max(rect(acts[0]).bottom, rect(acts[1]).bottom),
    scrollWidth: document.documentElement.scrollWidth
  };
  for (const k of Object.keys(out)) out[k] = r(out[k]);
  return out;
}"""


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
        m = page.evaluate(MEASURE_JS)
        page.screenshot(path=str(DOCS / "mobile-home.png"))
        for k, v in m.items():
            print("[measure] %s=%s" % (k, v))

        # 1b) [AI 1위 제습기 켜기] 스위치 클릭 후 — 원반 회전 · 바늘 360→409 · 주홍 도장
        page.click("#powerBtn")
        page.wait_for_timeout(1500)
        page.screenshot(path=str(DOCS / "mobile-power.png"))
        print("[measure] powerStamped=%s" % page.get_attribute("#stamp", "data-stamped"))
        print("[measure] labelFlipped=%s" % page.get_attribute("#labelFlip", "data-flipped"))
        # 1c) 스위치를 켜면 에너지효율 라벨이 뒤집혀 실제 고지서가 보인다 (v2.5)
        page.evaluate("() => { const el = document.getElementById('labelFlip'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 12); }")
        page.wait_for_timeout(150)
        page.screenshot(path=str(DOCS / "mobile-label.png"))

        # 2) 영수증 카드 + 2열 액션 + A/B/C (스크롤 위치) + 가족 전송용 종이 고지서 PNG 저장
        page.goto(BASE + "/q/home-air-best-humidity?kwh=360&month=12", wait_until="networkidle")
        page.evaluate(
            """() => {
              const el = document.getElementById('receipt');
              window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8);
            }"""
        )
        page.wait_for_timeout(200)
        page.screenshot(path=str(DOCS / "mobile-bill.png"))
        # 2b) 결과를 본 뒤 바로 할 일 — 살 후보에 담기 클릭 후 (v2.5)
        page.evaluate("() => { const el = document.getElementById('nextActions'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8); }")
        page.wait_for_timeout(150)
        page.click("#candBtn")
        page.wait_for_timeout(150)
        page.screenshot(path=str(DOCS / "mobile-actions.png"))
        print("[measure] candPressed=%s" % page.get_attribute("#candBtn", "aria-pressed"))
        try:
            page.evaluate("() => { const el = document.getElementById('sharePngBtn'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 200); }")
            with page.expect_download(timeout=10000) as dl:
                page.click("#sharePngBtn")
            dl.value.save_as(str(DOCS / "receipt-paper.png"))
            print("[measure] receiptPng=%d" % (DOCS / "receipt-paper.png").stat().st_size)
        except Exception as e:
            print("[capture_mobile.py] PNG 다운로드 캡처 실패: %r" % (e,))

        # 3) 질문 2 (/q/air-purifiers-offer-value-money-ko) 390×844
        page.goto(BASE + "/q/air-purifiers-offer-value-money-ko", wait_until="networkidle")
        page.screenshot(path=str(DOCS / "mobile-question.png"))

        # 4) /states 오류 안내 블록 390×844
        page.goto(BASE + "/states", wait_until="networkidle")
        page.evaluate(
            """() => {
              const el = document.querySelector('[data-state-block="6"]');
              if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8);
            }"""
        )
        page.wait_for_timeout(150)
        page.screenshot(path=str(DOCS / "mobile-states.png"))
        ctx.close()

        # 5) 데스크톱 1440×900 45/55 2단
        dctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="ko-KR")
        dpage = dctx.new_page()
        dpage.goto(BASE + "/", wait_until="networkidle")
        dpage.screenshot(path=str(DOCS / "desktop-1440.png"))
        dctx.close()
        browser.close()

    for name in ("mobile-home.png", "mobile-power.png", "mobile-label.png", "mobile-bill.png", "mobile-actions.png", "desktop-1440.png", "mobile-question.png", "mobile-states.png", "receipt-paper.png"):
        fp = DOCS / name
        print("[capture_mobile.py] wrote docs/%s (%d bytes)" % (name, fp.stat().st_size))


if __name__ == "__main__":
    main()
