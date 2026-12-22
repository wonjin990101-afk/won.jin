#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
협찬 빼고 보세요 — 시연 영상 화면 녹화 스크립트 (Playwright record_video + 나레이션 타임라인)

- 대상: 공개 배포 https://citation-lens.onrender.com (GENRANK_API_KEYenv 연결 상태)
- 나레이션: docs/demo-video/audio/s1.mp3 ~ s8.mp3 (speech 명령 · ko-kr-podcaster-4)
- 실행: python3 docs/demo-video/record_demo.py
  결과: docs/demo-video/raw/citation-lens-demo-v16.webm, docs/demo-video/timeline.json
"""
import json
import os
import subprocess
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
AUDIO = HERE / "audio"
BASE = os.environ.get("DEMO_BASE_URL", "https://citation-lens.onrender.com")
SLUG_A = "health-vitamins-best-multivitamin-2"
SLUG_B = "home-appliances-small-transactional-air-fryer"
SLUG_C = "beauty-masks-best-general-2"

os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/workspace/.pw-browsers")
os.environ.setdefault(
    "LD_LIBRARY_PATH",
    "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu",
)

from playwright.sync_api import sync_playwright  # noqa: E402


def audio_len(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        text=True,
    )
    return float(out.strip())


CAPTIONS = [
    "AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?",
    "실측 팩트 — 23곳 중 10곳(43.5%) 협찬·제휴 · 깨끗한 원문 질문당 4.3곳",
    "협찬·제휴 표기 원문 가리기 + 앞뒤 30자 스니펫",
    "협찬 원문 단독 근거 대조 — 홈플래닛 2L · Munjjing 18L",
    "질문 페이지 — 원문 실측 + 운영자 1차 원문 발행 키트",
    "발행 키트 4종 — FAQPage JSON-LD · 팩트시트 · 체크리스트 · HTML",
    "GenRank API 실시간 검색 — '비타민'",
    "지금 체험: citation-lens.onrender.com · 출처: GenRank.com",
]


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    lens = [audio_len(AUDIO / f"s{i}.mp3") for i in range(1, 9)]
    gap = 1.5
    tail = 2.6

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        t_start = time.monotonic()
        ctx = browser.new_context(
            viewport={"width": 1280, "height": 720},
            record_video_dir=str(RAW),
            record_video_size={"width": 1280, "height": 720},
            device_scale_factor=1,
            locale="ko-KR",
        )
        page = ctx.new_page()
        page.goto(BASE + "/", wait_until="networkidle", timeout=120000)
        page.wait_for_selector("h1", timeout=30000)
        try:
            page.wait_for_selector("[data-featured-status].is-ok", timeout=60000)
        except Exception:
            pass
        page.wait_for_timeout(500)

        s1 = (time.monotonic() - t_start) + 1.2
        starts = [s1]
        for i in range(1, 8):
            starts.append(starts[-1] + lens[i - 1] + gap)
        total = starts[-1] + lens[-1] + tail

        page.evaluate(
            """
            () => {
              if (document.getElementById('demo-cap')) return;
              const st = document.createElement('style');
              st.textContent = `
                #demo-cap {
                  position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%);
                  max-width: 1080px; padding: 10px 22px; z-index: 99999; pointer-events: none;
                  background: rgba(20,17,13,.88); color: #F5F0E4; border-radius: 3px;
                  font: 600 20px/1.35 'Noto Sans CJK KR', 'Noto Sans KR', system-ui, sans-serif;
                  letter-spacing: -0.01em; text-align: center; opacity: 0;
                  transition: opacity .35s ease; box-shadow: 0 4px 18px rgba(0,0,0,.25);
                }
                #demo-cap.is-on { opacity: 1; }
                #demo-cap b { color: #FF6B3D; font-weight: 800; margin-right: .45em; }
              `;
              document.head.appendChild(st);
              const d = document.createElement('div');
              d.id = 'demo-cap';
              d.innerHTML = '<b>협찬 빼고 보세요</b><span id="demo-cap-text"></span>';
              document.body.appendChild(d);
            }
            """
        )

        def wait_until(target):
            while True:
                remain = target - (time.monotonic() - t_start)
                if remain <= 0:
                    return
                time.sleep(min(remain, 0.25))

        def caption(text):
            try:
                page.evaluate(
                    """(t) => {
                      const d = document.getElementById('demo-cap');
                      const s = document.getElementById('demo-cap-text');
                      if (!d || !s) return;
                      s.textContent = t;
                      d.classList.add('is-on');
                    }""",
                    text,
                )
            except Exception:
                pass

        def scroll_to_css(sel, offset=0):
            try:
                page.evaluate(
                    """([sel, offset]) => {
                      const el = document.querySelector(sel);
                      if (!el) return;
                      const y = el.getBoundingClientRect().top + window.scrollY - offset;
                      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
                    }""",
                    [sel, offset],
                )
            except Exception:
                pass

        def scroll_by(dy):
            try:
                page.evaluate("(dy) => window.scrollTo({ top: Math.max(0, window.scrollY + dy), behavior: 'smooth' })", dy)
            except Exception:
                pass

        def run():
            # ── S1: 첫 화면 히어로 ────────────────────────────────────────
            wait_until(starts[0])
            caption(CAPTIONS[0])
            wait_until(starts[0] + 3.0)
            scroll_by(200)
            wait_until(starts[0] + 7.5)
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            wait_until(starts[0] + lens[0])

            # ── S2: 실측 팩트 3개 ────────────────────────────────────────
            wait_until(starts[1])
            caption(CAPTIONS[1])
            scroll_to_css("[data-facts-strip]", 70)
            wait_until(starts[1] + 8.0)
            scroll_by(120)
            wait_until(starts[1] + lens[1])

            # ── S3: 필터 — 협찬·제휴 표기 원문 가리기 ─────────────────────
            wait_until(starts[2])
            caption(CAPTIONS[2])
            scroll_to_css("[data-filter-bar]", 80)
            wait_until(starts[2] + 2.0)
            try:
                page.uncheck("#filter-sponsored")
            except Exception:
                pass
            wait_until(starts[2] + 4.6)
            try:
                page.check("#filter-sponsored")
            except Exception:
                pass
            wait_until(starts[2] + 5.6)
            scroll_to_css("[data-q-panel]", 90)
            wait_until(starts[2] + lens[2])

            # ── S4: 협찬 원문 단독 근거 대조 표 ──────────────────────────
            wait_until(starts[3])
            caption(CAPTIONS[3])
            scroll_to_css(f"[data-q-panel][data-slug='{SLUG_B}'] [data-solo-box]", 120)
            wait_until(starts[3] + 4.8)
            scroll_by(160)
            wait_until(starts[3] + lens[3])

            # ── S5: 질문 페이지 — 원문 실측 상단 ─────────────────────────
            wait_until(starts[4])
            caption(CAPTIONS[4])
            try:
                page.click(f"[data-q-chip][data-slug='{SLUG_A}']")
                page.wait_for_selector(".verdict-num", timeout=40000)
                page.wait_for_timeout(400)
            except Exception:
                pass
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            wait_until(starts[4] + 4.0)
            scroll_to_css("[data-report-sponsor-top]", 70)
            wait_until(starts[4] + lens[4])

            # ── S6: 운영자 1차 원문 발행 키트 4종 ────────────────────────
            wait_until(starts[5])
            caption(CAPTIONS[5])
            scroll_to_css("#kit", 70)
            wait_until(starts[5] + 4.6)
            scroll_by(330)
            wait_until(starts[5] + lens[5])

            # ── S7: GenRank API 실시간 검색 — '비타민' ──────────────────
            wait_until(starts[6])
            caption(CAPTIONS[6])
            try:
                page.click("a.brand")
                page.wait_for_selector("#q", timeout=15000)
                page.wait_for_timeout(250)
                page.type("#q", "비타민", delay=120)
                page.press("#q", "Enter")
                page.wait_for_selector("[data-live-cat]", timeout=30000)
                page.wait_for_timeout(200)
                scroll_to_css("[data-live-results]", 84)
                wait_until(starts[6] + 3.0)
                page.click('[data-live-cat="products-health-vitamins"]')
                page.wait_for_selector("[data-live-slug]", timeout=30000)
                wait_until(starts[6] + 5.2)
                page.locator("[data-live-slug]").first.click()
                page.wait_for_selector(".verdict-num", timeout=40000)
            except Exception:
                pass
            wait_until(starts[6] + lens[6])

            # ── S8: 엔딩 — 소개·푸터 ────────────────────────────────────
            wait_until(starts[7])
            caption(CAPTIONS[7])
            try:
                page.click("a.brand")
                page.wait_for_selector("#about", timeout=15000)
                page.wait_for_timeout(400)
            except Exception:
                pass
            scroll_to_css("#about", 70)
            wait_until(starts[7] + 3.6)
            page.evaluate("window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })")
            wait_until(starts[7] + lens[7] + 1.2)
            try:
                page.evaluate("document.getElementById('demo-cap').classList.remove('is-on')")
            except Exception:
                pass
            wait_until(total)

        run()
        video_path = page.video.path()
        ctx.close()
        browser.close()

    timeline = {
        "base_url": BASE,
        "video_seconds": round(total, 2),
        "gap_seconds": gap,
        "starts": [round(x, 3) for x in starts],
        "narration_seconds": [round(x, 3) for x in lens],
        "captions": CAPTIONS,
        "video_path": str(video_path),
    }
    (HERE / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(timeline, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
