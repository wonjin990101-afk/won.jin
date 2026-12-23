#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scripts/capture_mobile.py — v3.0 실측 캡처 5종 (Python Playwright).
같은 viewport · deviceScaleFactor 1 · 같은 출력 경로 5종:
  docs/mobile-home.png      (390×844 GET / 첫 화면 — H1·슬라이더·판정 카드·SVG·1~5위 판정표)
  docs/mobile-question.png  (390×844 /q/air-purifiers-offer-value-money-ko — 가성비 12평 안 덮임 + 빗금 도면)
  docs/mobile-scroll.png    (390×844 교차 발견 3카드 · 1~20위 매칭 모델 목록)
  docs/desktop-1440.png     (1440×900 46/54 2단)
  docs/mobile-states.png    (390×844 /states 오류 안내 블록)
390×844 홈 첫 화면의 요소 하단 y를 getBoundingClientRect() 로 실측해 `[measure] k=v` 로 출력한다.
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

MEASURE_JS = """() => {
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top + window.scrollY, bottom: b.bottom + window.scrollY, height: b.height }; };
  const r = (v) => Math.round(v * 10) / 10;
  const q = (s) => document.querySelector(s);
  const lh = (el) => parseFloat(getComputedStyle(el).lineHeight);
  const h1 = document.getElementById('h1');
  const hero = document.getElementById('heroLead');
  const revis = document.getElementById('revisit');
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
    verdictTop: rect(document.getElementById('verdict')).top,
    figureBottom: rect(document.getElementById('verdictFigure')).bottom,
    svgTop: rect(document.getElementById('floorSvg')).top,
    svgBottom: rect(document.getElementById('floorSvg')).bottom,
    verdictBottom: rect(document.getElementById('verdict')).bottom,
    topRow1LinkBottom: rect(q('#topTable li[data-top-pos="1"] a.genrank-link')).bottom,
    topRow5Bottom: rect(q('#topTable li[data-top-pos="5"]')).bottom,
    topRow5LinkBottom: rect(q('#topTable li[data-top-pos="5"] a.genrank-link')).bottom,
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

        # 2) 질문 2 (/q/air-purifiers-offer-value-money-ko) 390×844
        page.goto(BASE + "/q/air-purifiers-offer-value-money-ko", wait_until="networkidle")
        page.screenshot(path=str(DOCS / "mobile-question.png"))

        # 3) 교차 발견 3카드 · 1~20위 매칭 모델 목록(스크롤 위치)
        page.goto(BASE + "/", wait_until="networkidle")
        page.evaluate(
            """() => {
              const el = document.getElementById('crossCards');
              window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8);
            }"""
        )
        page.wait_for_timeout(200)
        page.screenshot(path=str(DOCS / "mobile-scroll.png"))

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

        # 5) 데스크톱 1440×900 46/54 2단
        dctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="ko-KR")
        dpage = dctx.new_page()
        dpage.goto(BASE + "/", wait_until="networkidle")
        dpage.screenshot(path=str(DOCS / "desktop-1440.png"))
        dctx.close()
        browser.close()

    for name in ("mobile-home.png", "mobile-question.png", "mobile-scroll.png", "desktop-1440.png", "mobile-states.png"):
        fp = DOCS / name
        print("[capture_mobile.py] wrote docs/%s (%d bytes)" % (name, fp.stat().st_size))


if __name__ == "__main__":
    main()
