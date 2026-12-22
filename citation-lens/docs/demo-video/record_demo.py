#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
한 달 뒤 고지서 — 시연 영상 화면 녹화 스크립트 (Playwright record_video + 나레이션 타임라인)

- 대상: 공개 배포 https://citation-lens.onrender.com (GENRANK_API_KEY env 연결 상태)
- 나레이션: docs/demo-video/audio/s1.mp3 ~ s8.mp3 (speech 명령 · ko-kr-podcaster-4)
- 실행: python3 docs/demo-video/record_demo.py
  결과: docs/demo-video/raw/*.webm, docs/demo-video/timeline.json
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
SLUG_A = "home-air-best-humidity"
SLUG_B = "air-purifiers-offer-value-money-ko"
SLUG_C = "home-vacuums-best-general"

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
    "AI가 1위로 추천한 LG전자, 360kWh에선 400kWh 문턱을 넘어 월 +19,990원",
    "슬라이더를 움직이면 즉시 재계산 — 400kWh +24,160원",
    "영수증 상세: 기본·전력량·기후·연료·부가세·기금 · 라벨 대비 +12,200원",
    "계절 전환(7~8월 450kWh) · 보유 가전 누적 담기(?added=)",
    "1등급 대안 모델명 복사 → DQ136MWRA 클립보드",
    "질문을 바꾸면 전면 재계산 — 공기청정기 +2,060원 · 청소기 +1,800원",
    "GenRank 실시간 → /e 엔티티: 순위·추이·KEA 공시 제원표",
    "한 달 뒤 고지서 — citation-lens.onrender.com",
]


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    lens = [audio_len(AUDIO / f"s{i}.mp3") for i in range(1, 9)]
    gap = 1.5
    tail = 2.6

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(
            viewport={"width": 1280, "height": 720},
            record_video_dir=str(RAW),
            record_video_size={"width": 1280, "height": 720},
            device_scale_factor=1,
            locale="ko-KR",
        )
        t_start = time.monotonic()  # 웹엠 녹화 시작 시점과 타임라인 원점을 맞춘다
        page = ctx.new_page()
        page.set_default_timeout(8000)
        page.goto(BASE + "/", wait_until="networkidle", timeout=120000)
        page.wait_for_selector("h1#h1", timeout=30000)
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
                  position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%);
                  max-width: 1120px; padding: 9px 20px; z-index: 99999; pointer-events: none;
                  background: #191C1D; color: #F2EEE5;
                  font: 600 19px/1.35 'Noto Sans CJK KR', 'Noto Sans KR', system-ui, sans-serif;
                  letter-spacing: -0.01em; text-align: center; opacity: 0;
                  transition: opacity .35s ease;
                }
                #demo-cap.is-on { opacity: .94; }
                #demo-cap b { color: #F08A62; font-weight: 800; margin-right: .45em; }
              `;
              document.head.appendChild(st);
              const d = document.createElement('div');
              d.id = 'demo-cap';
              d.innerHTML = '<b>한 달 뒤 고지서</b><span id="demo-cap-text"></span>';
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

        def set_slider(v):
            try:
                page.evaluate(
                    """(v) => { const s = document.getElementById('kwh'); s.value = v; s.dispatchEvent(new Event('input', {bubbles:true})); }""",
                    v,
                )
                print(f'[slider] set {v} -> {page.inner_text("#h1")[:70]}', flush=True)
            except Exception as ex:
                print('[slider] ERR', repr(ex)[:300], flush=True)

        def run():
            # ── S1: 첫 화면 — H1 실측 결론 + 슬라이더 + 영수증 카드 ──────────
            wait_until(starts[0])
            caption(CAPTIONS[0])
            wait_until(starts[0] + 5.0)
            scroll_to_css("#receiptCard", 90)
            wait_until(starts[0] + 8.5)
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            wait_until(starts[0] + lens[0])

            # ── S2: 슬라이더 조작 — 즉시 재계산 ───────────────────────────
            wait_until(starts[1])
            caption(CAPTIONS[1])
            wait_until(starts[1] + 1.5)
            set_slider(400)
            wait_until(starts[1] + 4.0)
            set_slider(200)
            wait_until(starts[1] + 6.5)
            set_slider(360)
            wait_until(starts[1] + lens[1])

            # ── S3: 영수증 상세 내역 펼치기 ───────────────────────────────
            wait_until(starts[2])
            caption(CAPTIONS[2])
            try:
                page.locator("details.bill-accordion summary").click()
            except Exception:
                pass
            wait_until(starts[2] + 2.0)
            scroll_to_css("#breakdown", 160)
            wait_until(starts[2] + 5.5)
            scroll_to_css("[data-alt-row]", 260)
            wait_until(starts[2] + lens[2])

            # ── S4: 계절 전환 & 누적 담기 ─────────────────────────────────
            wait_until(starts[3])
            caption(CAPTIONS[3])
            try:
                page.goto(BASE + "/q/" + SLUG_A + "?kwh=360&month=7", wait_until="networkidle", timeout=60000)
                page.wait_for_selector("h1#h1", timeout=15000)
                page.wait_for_timeout(300)
                scroll_to_css("#control", 40)
            except Exception:
                pass
            wait_until(starts[3] + 3.4)
            try:
                page.goto(BASE + "/q/" + SLUG_A + "?kwh=360&month=12", wait_until="networkidle", timeout=60000)
                page.wait_for_selector("#receiptCard", timeout=15000)
                page.wait_for_timeout(300)
                page.locator("details.bill-accordion summary").click()
                page.wait_for_timeout(600)
                scroll_to_css("[data-add-link]", 260)
                page.wait_for_timeout(200)
                page.locator("a[data-add-link]").first.click()
                page.wait_for_load_state("networkidle", timeout=60000)
                page.wait_for_timeout(400)
                scroll_to_css("#control", 40)
            except Exception:
                pass
            wait_until(starts[3] + lens[3])

            # ── S5: 1등급 대안 모델명 복사 ───────────────────────────────
            wait_until(starts[4])
            caption(CAPTIONS[4])
            try:
                page.goto(BASE + "/", wait_until="networkidle", timeout=120000)
                page.wait_for_selector("#copyAltBtn", timeout=30000)
                page.wait_for_timeout(300)
            except Exception:
                pass
            scroll_to_css(".actions", 260)
            wait_until(starts[4] + 2.0)
            try:
                page.locator("#copyAltBtn").click()
            except Exception:
                pass
            wait_until(starts[4] + 4.5)
            scroll_to_css("#toast", 360)
            wait_until(starts[4] + lens[4])

            # ── S6: 질문 2 · 질문 3 — 전면 재계산 ─────────────────────────
            wait_until(starts[5])
            caption(CAPTIONS[5])
            try:
                page.goto(BASE + "/q/" + SLUG_B, wait_until="networkidle", timeout=120000)
                page.wait_for_selector("h1#h1", timeout=30000)
                page.wait_for_timeout(400)
            except Exception:
                pass
            wait_until(starts[5] + 4.5)
            try:
                page.goto(BASE + "/q/" + SLUG_C, wait_until="networkidle", timeout=120000)
                page.wait_for_selector("h1#h1", timeout=30000)
                page.wait_for_timeout(400)
            except Exception:
                pass
            wait_until(starts[5] + lens[5])

            # ── S7: /e 엔티티 — 순위·추이·KEA 공시 제원표 ──────────────────
            wait_until(starts[6])
            caption(CAPTIONS[6])
            try:
                page.goto(BASE + "/c/products-home-air", wait_until="networkidle", timeout=120000)
                page.wait_for_timeout(600)
                scroll_to_css(".top-list", 120)
            except Exception:
                pass
            wait_until(starts[6] + 3.5)
            try:
                page.goto(BASE + "/e/lg%EC%A0%84%EC%9E%90", wait_until="networkidle", timeout=120000)
                page.wait_for_timeout(600)
            except Exception:
                pass
            wait_until(starts[6] + 6.0)
            scroll_to_css("[data-kea-cat='dehumidifier']", 100)
            wait_until(starts[6] + lens[6])

            # ── S8: 엔딩 ─────────────────────────────────────────────────
            wait_until(starts[7])
            caption(CAPTIONS[7])
            try:
                page.goto(BASE + "/", wait_until="networkidle", timeout=120000)
                page.wait_for_timeout(600)
            except Exception:
                pass
            wait_until(starts[7] + 3.2)
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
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
