#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
한 달 뒤 고지서 v2.1 — 시연 영상 화면 녹화 스크립트 (Playwright record_video + 나레이션 타임라인)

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
    "H1: AI 1위 LG전자 제습기 평균(48.70kWh)은 400kWh 문턱을 넘어 미언급 최저 모델(18.75kWh)과 1년 181,080원 차이",
    "교차 발견 3카드 — AI 언급 7/131(5.3%) · 1등급 내 8배(5등급 77.2%가 저전력) · 이번 주 순위 급변 × 고지서",
    "A/B/C 1년 고지서 맞대결 — A 평균 239,880원 · B 같은 브랜드 1등급 최저 DQ136MWRA 144,120원 절감 · C 품목 최저 SCF-1A-12L 181,080원 절감",
    "슬라이더 400kWh → H1·1년 누적·A/B/C 즉시 재계산 · [한 줄 판정 복사] → 클립보드",
    "영수증 상세 6행(기본·전력량·기후·연료·부가세·기금) · 계절 전환 · 보유 가전 누적 담기 · .ics 알림",
    "질문 2 공기청정기: 위닉스 최근 1등급 최저 9.38kWh > 자사 평균 8.18kWh (+14.7%) · 질문 3 청소기: 299개 모델 1등급 0개",
    "주간 판(edition) 캐시 상태줄 · GenRank 딥링크 12곳+ — 질문·엔티티·카테고리로 바로 이동 · /e 제원표",
    "한 달 뒤 고지서 — citation-lens.onrender.com",
]


INJECT_JS = """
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

        page.evaluate(INJECT_JS)

        def wait_until(target):
            while True:
                remain = target - (time.monotonic() - t_start)
                if remain <= 0:
                    return
                time.sleep(min(remain, 0.25))

        def caption(text):
            try:
                if page.evaluate("!document.getElementById('demo-cap')"):
                    page.evaluate(INJECT_JS)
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
            # ── S1: 첫 화면 — 새 H1 + 슬라이더 + 영수증 카드 ────────────────
            wait_until(starts[0])
            caption(CAPTIONS[0])
            wait_until(starts[0] + 6.5)
            scroll_to_css("#receiptCard", 80)
            wait_until(starts[0] + 11.0)
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            wait_until(starts[0] + lens[0])

            # ── S2: 교차 발견 3카드 ───────────────────────────────────────
            wait_until(starts[1])
            caption(CAPTIONS[1])
            scroll_to_css("#crossCards", 60)
            wait_until(starts[1] + lens[1] * 0.55)
            scroll_to_css("[data-cross-fact='grade']", 120)
            wait_until(starts[1] + lens[1])

            # ── S3: A/B/C 1년 고지서 맞대결 ───────────────────────────────
            wait_until(starts[2])
            caption(CAPTIONS[2])
            scroll_to_css("#compare", 70)
            wait_until(starts[2] + lens[2] * 0.55)
            scroll_to_css("[data-compare='C']", 220)
            wait_until(starts[2] + lens[2])

            # ── S4: 슬라이더 조작 → H1·연 누적·A/B/C 갱신 · 한 줄 판정 복사 ─
            wait_until(starts[3])
            caption(CAPTIONS[3])
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            wait_until(starts[3] + 2.0)
            set_slider(400)
            wait_until(starts[3] + 5.0)
            scroll_to_css("#compare", 400)
            wait_until(starts[3] + 7.5)
            page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
            wait_until(starts[3] + 9.5)
            set_slider(360)
            wait_until(starts[3] + 11.0)
            try:
                page.locator("#copyShareBtn").click()
            except Exception:
                pass
            wait_until(starts[3] + lens[3])

            # ── S5: 영수증 상세 내역 · 계절 전환 · 누적 담기 ───────────────
            wait_until(starts[4])
            caption(CAPTIONS[4])
            try:
                if page.locator("details.bill-accordion[open]").count() == 0:
                    page.locator("details.bill-accordion summary").click()
            except Exception:
                pass
            wait_until(starts[4] + 1.5)
            scroll_to_css("#breakdown", 200)
            wait_until(starts[4] + 5.0)
            scroll_to_css("[data-alt-row]", 300)
            wait_until(starts[4] + lens[4])

            # ── S6: 질문 2(공기청정기) · 질문 3(청소기) ──────────────────────
            wait_until(starts[5])
            caption(CAPTIONS[5])
            try:
                page.goto(BASE + "/q/" + SLUG_B, wait_until="networkidle", timeout=120000)
                page.wait_for_selector("h1#h1", timeout=30000)
                page.wait_for_timeout(300)
                caption(CAPTIONS[5])
                scroll_to_css("#compare", 80)
            except Exception:
                pass
            wait_until(starts[5] + lens[5] * 0.5)
            try:
                page.goto(BASE + "/q/" + SLUG_C, wait_until="networkidle", timeout=120000)
                page.wait_for_selector("h1#h1", timeout=30000)
                page.wait_for_timeout(300)
                caption(CAPTIONS[5])
                scroll_to_css("#compare", 80)
            except Exception:
                pass
            wait_until(starts[5] + lens[5])

            # ── S7: 주간 판 상태줄 · GenRank 딥링크 · /e 제원표 ─────────────
            wait_until(starts[6])
            caption(CAPTIONS[6])
            try:
                page.goto(BASE + "/", wait_until="networkidle", timeout=120000)
                page.wait_for_timeout(300)
                caption(CAPTIONS[6])
                scroll_to_css(".masthead", 40)
            except Exception:
                pass
            wait_until(starts[6] + 4.5)
            try:
                page.goto(BASE + "/e/lg%EC%A0%84%EC%9E%90", wait_until="networkidle", timeout=120000)
                page.wait_for_timeout(500)
                caption(CAPTIONS[6])
                scroll_to_css("[data-kea-cat='dehumidifier']", 100)
            except Exception:
                pass
            wait_until(starts[6] + lens[6])

            # ── S8: 엔딩 ─────────────────────────────────────────────────
            wait_until(starts[7])
            caption(CAPTIONS[7])
            try:
                page.goto(BASE + "/", wait_until="networkidle", timeout=120000)
                page.wait_for_timeout(400)
                page.evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
                caption(CAPTIONS[7])
            except Exception:
                pass
            wait_until(starts[7] + lens[7] + 1.0)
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
