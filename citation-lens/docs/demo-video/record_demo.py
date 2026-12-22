#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Citation Lens — 시연 영상 화면 녹화 스크립트 (Playwright record_video + 나레이션 타임라인)

- 대상: 공개 배포 https://citation-lens.onrender.com (GENRANK_API_KEY 환경변수 연결 상태)
- 나레이션: docs/demo-video/audio/s1.mp3 ~ s8.mp3 (speech 명령으로 생성)
- 실행: python3 docs/demo-video/record_demo.py
  결과: docs/demo-video/raw/citation-lens-demo.webm, docs/demo-video/timeline.json
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
AUDIO = HERE / "audio"
BASE = os.environ.get("DEMO_BASE_URL", "https://citation-lens.onrender.com")
KEY = "dental-network-brands-affordable"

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
    "AI는 답을 내기 전에, 무엇을 읽었을까?",
    "질문 하나 → 6개 AI 답변의 인용 출처를 해부",
    "근거 점검 점수 62점 — 렌즈가 찾은 5가지",
    "02 근거 지도 — AI별 답변과 인용 지문",
    "03 출처 성향 · 04 교차 인용",
    "05 링크 검증 · 06 인용 전 체크리스트",
    "GenRank API 실시간 검색 — ‘치과’",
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
        page.wait_for_timeout(400)

        # 장면 시작 시각: 페이지가 뜬 뒤 1.2초 뒤 첫 나레이션
        s1 = (time.monotonic() - t_start) + 1.2
        starts = [s1]
        for i in range(1, 8):
            starts.append(starts[-1] + lens[i - 1] + gap)
        total = starts[-1] + lens[-1] + tail

        # 캡션 오버레이 (본문 #app 재렌더와 무관하게 body에 고정)
        page.evaluate(
            """
            () => {
              if (document.getElementById('demo-cap')) return;
              const st = document.createElement('style');
              st.textContent = `
                #demo-cap {
                  position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%);
                  max-width: 1040px; padding: 11px 22px; z-index: 99999; pointer-events: none;
                  background: rgba(20,17,13,.88); color: #F5F0E4; border-radius: 3px;
                  font: 600 21px/1.35 'Noto Sans CJK KR', 'Noto Sans KR', system-ui, sans-serif;
                  letter-spacing: -0.01em; text-align: center; opacity: 0;
                  transition: opacity .35s ease; box-shadow: 0 4px 18px rgba(0,0,0,.25);
                }
                #demo-cap.is-on { opacity: 1; }
                #demo-cap b { color: #FF6B3D; font-weight: 800; margin-right: .45em; }
              `;
              document.head.appendChild(st);
              const d = document.createElement('div');
              d.id = 'demo-cap';
              d.innerHTML = '<b>Citation Lens</b><span id="demo-cap-text"></span>';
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

        def scroll_to_css(sel, offset=0, block="start"):
            page.evaluate(
                """([sel, offset, block]) => {
                  const el = document.querySelector(sel);
                  if (!el) return;
                  const y = el.getBoundingClientRect().top + window.scrollY - offset;
                  window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
                }""",
                [sel, offset, block],
            )

        def scroll_by(dy):
            page.evaluate(
                "(dy) => window.scrollTo({ top: Math.max(0, window.scrollY + dy), behavior: 'smooth' })", dy
            )

        def run():
            # ── S1: 랜딩 히어로 ───────────────────────────────────────────
            wait_until(starts[0])
            caption(CAPTIONS[0])
            wait_until(starts[0] + 2.6)
            scroll_by(230)
            wait_until(starts[0] + 6.4)
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            wait_until(starts[0] + lens[0])

            # ── S2: 질문 목록 → 첫 질문 열기 ─────────────────────────────
            wait_until(starts[1])
            caption(CAPTIONS[1])
            page.wait_for_timeout(350)
            scroll_to_css("[data-demo-section]", 80)
            wait_until(starts[1] + 3.4)
            page.click(f"a.q-link[data-slug='{KEY}']")
            page.wait_for_selector(".verdict-num", timeout=40000)
            wait_until(starts[1] + lens[1])

            # ── S3: 보고서 상단 → 렌즈가 찾은 것 ────────────────────────
            wait_until(starts[2])
            caption(CAPTIONS[2])
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            wait_until(starts[2] + 4.2)
            scroll_to_css("#findings", 76)
            wait_until(starts[2] + lens[2])

            # ── S4: 근거 지도 → 첫 모델 행 펼치기 ───────────────────────
            wait_until(starts[3])
            caption(CAPTIONS[3])
            scroll_to_css("#map", 76)
            wait_until(starts[3] + 2.6)
            page.locator(".model-row").first.locator("summary").click()
            wait_until(starts[3] + 4.6)
            scroll_by(300)
            wait_until(starts[3] + lens[3])

            # ── S5: 출처 성향 → 교차 인용 ───────────────────────────────
            wait_until(starts[4])
            caption(CAPTIONS[4])
            scroll_to_css("#bias", 76)
            wait_until(starts[4] + 8.4)
            scroll_to_css("#cross", 76)
            wait_until(starts[4] + lens[4])

            # ── S6: 링크 검증 → 체크리스트 ──────────────────────────────
            wait_until(starts[5])
            caption(CAPTIONS[5])
            scroll_to_css("#linkcheck", 76)
            wait_until(starts[5] + 1.0)
            page.click('[data-action="linkcheck"]')
            try:
                page.wait_for_selector(".lc-list, .lc-msg.is-error", timeout=20000)
            except Exception:
                pass
            wait_until(starts[5] + 5.0)
            scroll_to_css("#checklist", 76)
            wait_until(starts[5] + 6.6)
            try:
                page.locator(".ck-label").first.click()
            except Exception:
                pass
            wait_until(starts[5] + lens[5])

            # ── S7: GenRank API 실시간 검색 → 실응답 보고서 ─────────────
            wait_until(starts[6])
            caption(CAPTIONS[6])
            page.click("a.brand")
            page.wait_for_selector("#q", timeout=15000)
            page.wait_for_timeout(250)
            page.type("#q", "치과", delay=110)
            page.press("#q", "Enter")
            page.wait_for_selector("[data-live-cat]", timeout=30000)
            page.wait_for_timeout(200)
            scroll_to_css("[data-live-results]", 84)
            wait_until(starts[6] + 3.2)
            page.click('[data-live-cat="services-health-dental"]')
            page.wait_for_selector("[data-live-slug]", timeout=30000)
            wait_until(starts[6] + 5.2)
            page.locator("[data-live-slug]").first.click()
            page.wait_for_selector(".verdict-num", timeout=40000)
            wait_until(starts[6] + lens[6])

            # ── S8: 엔딩 — 출처 푸터 ────────────────────────────────────
            wait_until(starts[7])
            caption(CAPTIONS[7])
            page.evaluate("window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })")
            wait_until(starts[7] + lens[7] + 1.2)
            page.evaluate("document.getElementById('demo-cap').classList.remove('is-on')")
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
