#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
한 달 뒤 고지서 v2.3 — 14차 시연 영상 녹화 스크립트 (Playwright record_video + 나레이션 타임라인)

- 대상: 라이브 https://citation-lens.onrender.com (실제 v2.3 화면)
- 나레이션: audio_fast/s1..s6.mp3 (speech · ko-kr-podcaster-4 · 1.08x, BGM 없음)
- 보여 주는 것: 상단 `출처: GenRank.com` · 슬라이더 [판정: 넘음]/[판정: 안 넘음]/[판정: 이미 3구간] 동적 전환 ·
  인라인 SVG 2종(#cliffGaugeSvg · #receiptCompareSvg) · #combo AI 3종 vs KEA 3종 영수증 대조 ·
  data-genrank-link 클릭 → GenRank.com /ko-kr/e/lg전자 실제 페이지
- 실행: python3 record_demo.py  → raw/*.webm, timeline.json
합성: ffmpeg (webm → mp4 + 나레이션 지연 배치)
"""
import json
import os
import subprocess
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
AUDIO = HERE / "audio_fast"
BASE = os.environ.get("DEMO_BASE_URL", "https://citation-lens.onrender.com")
SLUG_B = "air-purifiers-offer-value-money-ko"
SLUG_C = "home-vacuums-best-general"
GENRANK_ENTITY = "https://www.genrank.com/ko-kr/e/lg%EC%A0%84%EC%9E%90"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/workspace/.pw-browsers")
os.environ.setdefault(
    "LD_LIBRARY_PATH",
    "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu",
)

from playwright.sync_api import sync_playwright  # noqa: E402

CLIPS = ["s1", "s2", "s3", "s4", "s5", "s6"]
CAPTIONS = [
    "첫 화면 상단 `출처: GenRank.com` · 360kWh + AI 1위 LG전자 제습기(48.70kWh) → 400kWh 돌파 · 1년 181,080원 차이",
    "슬라이더 320kWh [판정: 안 넘음] · 337kWh [판정: 넘음] · 401kWh [판정: 이미 3구간] — 게이지·금액 즉시 재계산",
    "영수증 +19,990원/월 · 1년 +239,880원 · 인라인 SVG 2종 #cliffGaugeSvg · #receiptCompareSvg",
    "#combo 세트 대조 — AI 63.79kWh→424kWh·연 305,040원 vs KEA 22.39kWh→382kWh·연 68,040원 · 차이 237,000원",
    "data-genrank-link 클릭 → GenRank.com /ko-kr/e/lg전자 · 첫 HTML 딥링크 25개 · 고유 URL 14개",
    "질문 전환 — 공기청정기 위닉스 14.7% · 청소기 1등급 0개 · 교차 131곳 중 7곳(5.3%) · citation-lens.onrender.com",
]

INJECT_JS = """
() => {
  if (document.getElementById('demo-cap')) return;
  const st = document.createElement('style');
  st.textContent = `
    #demo-cap {
      position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%);
      max-width: 980px; padding: 8px 18px; z-index: 2147483000; pointer-events: none;
      background: #191C1D; color: #F2EEE5;
      font: 600 17px/1.35 'Noto Sans CJK KR', 'Noto Sans KR', system-ui, sans-serif;
      letter-spacing: -0.01em; text-align: center; opacity: 0;
      transition: opacity .35s ease;
    }
    #demo-cap.is-on { opacity: .94; }
    #demo-cap b { color: #F08A62; font-weight: 800; margin-right: .45em; }
    #demo-tip {
      position: fixed; left: 18px; bottom: 104px; z-index: 2147483000; pointer-events: none;
      padding: 7px 14px; background: #FBF8F1; color: #191C1D; border: 2px solid #191C1D;
      font: 600 15px/1.3 ui-monospace, Menlo, Consolas, monospace; opacity: 0;
      transition: opacity .25s ease; max-width: 940px;
    }
    #demo-tip.is-on { opacity: 1; }
    .demo-ring { outline: 4px solid #C94A26 !important; outline-offset: 3px !important; background: #F7E2D5 !important; }
  `;
  document.head.appendChild(st);
  const d = document.createElement('div'); d.id = 'demo-cap';
  d.innerHTML = '<b>한 달 뒤 고지서</b><span id="demo-cap-text"></span>';
  document.body.appendChild(d);
  const t = document.createElement('div'); t.id = 'demo-tip';
  document.body.appendChild(t);
}
"""


def audio_len(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        text=True,
    )
    return float(out.strip())


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    lens = [audio_len(AUDIO / f"{c}.mp3") for c in CLIPS]
    lead = 1.8
    gap = 0.5
    tail = 1.4
    starts = [lead]
    for i in range(1, len(lens)):
        starts.append(starts[-1] + lens[i - 1] + gap)
    total = starts[-1] + lens[-1] + tail

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-blink-features=AutomationControlled", "--disable-dev-shm-usage", "--disable-gpu"])
        ctx = browser.new_context(
            viewport={"width": 1000, "height": 640},
            record_video_dir=str(RAW),
            record_video_size={"width": 1000, "height": 640},
            device_scale_factor=1,
            locale="ko-KR",
            user_agent=UA,
            extra_http_headers={"Accept-Language": "ko-KR,ko;q=0.9"},
        )
        # GenRank.com 보안 검문소 쿠키를 미리 통과시켜 둔다(녹화 페이지 아님)
        try:
            helper = ctx.new_page()
            helper.goto(GENRANK_ENTITY, wait_until="domcontentloaded", timeout=40000)
            for _ in range(8):
                helper.wait_for_timeout(1500)
                if "GenRank" in helper.title():
                    break
            print("[warm] genrank title:", helper.title(), flush=True)
            helper.close()
        except Exception as e:
            print("[warm] error", repr(e)[:200], flush=True)

        t_start = time.monotonic()
        page = ctx.new_page()
        page.set_default_timeout(12000)
        log = {}

        def now():
            return time.monotonic() - t_start

        def wait_until(target):
            while True:
                remain = target - now()
                if remain <= 0:
                    return
                time.sleep(min(remain, 0.02) if remain < 0.08 else min(remain, 0.04))

        def inject():
            try:
                page.evaluate(INJECT_JS)
            except Exception:
                pass

        def caption(text=None):
            try:
                if page.evaluate("!document.getElementById('demo-cap')"):
                    page.evaluate(INJECT_JS)
                if text is not None:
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

        def caption_off():
            try:
                page.evaluate("document.getElementById('demo-cap').classList.remove('is-on')")
            except Exception:
                pass

        def ring(sel):
            try:
                page.evaluate(
                    """(sel) => {
                      document.querySelectorAll('.demo-ring').forEach(e => e.classList.remove('demo-ring'));
                      const el = document.querySelector(sel);
                      if (el) el.classList.add('demo-ring');
                    }""",
                    sel,
                )
            except Exception as e:
                print("[ring] ERR", sel, repr(e)[:120], flush=True)

        def ring_clear():
            try:
                page.evaluate("document.querySelectorAll('.demo-ring').forEach(e => e.classList.remove('demo-ring'))")
            except Exception:
                pass

        def tip(text=None):
            try:
                if text is None:
                    page.evaluate("document.getElementById('demo-tip').classList.remove('is-on')")
                else:
                    page.evaluate(
                        """(t) => { const el = document.getElementById('demo-tip'); if (!el) return; el.textContent = t; el.classList.add('is-on'); }""",
                        text,
                    )
            except Exception:
                pass

        def scroll_to(sel, offset=0, smooth=True):
            try:
                page.evaluate(
                    """([sel, offset, smooth]) => {
                      const el = document.querySelector(sel);
                      if (!el) return;
                      const y = el.getBoundingClientRect().top + window.scrollY - offset;
                      window.scrollTo({ top: Math.max(0, y), behavior: smooth ? 'smooth' : 'auto' });
                    }""",
                    [sel, offset, smooth],
                )
            except Exception:
                pass

        def set_kwh(v):
            try:
                page.evaluate(
                    "(v) => { const s = document.getElementById('kwh'); if (!s) return; s.value = v; s.dispatchEvent(new Event('input', {bubbles:true})); }",
                    v,
                )
            except Exception:
                pass

        def slide_to(target, dur=1.0):
            try:
                cur = page.evaluate("() => Number(document.getElementById('kwh').value)")
                steps = max(1, int(dur / 0.05))
                for i in range(1, steps + 1):
                    v = round(cur + (target - cur) * (i / steps))
                    set_kwh(v)
                    time.sleep(dur / steps)
                print(f"[slide] {cur}->{target} tag={page.inner_text('#verdictTag')!r}", flush=True)
            except Exception as e:
                print("[slide] ERR", repr(e)[:160], flush=True)

        def wait_home(timeout=60000):
            page.wait_for_selector("h1#h1", timeout=timeout)
            page.wait_for_timeout(250)
            inject()

        def goto(url, timeout=90000):
            try:
                page.goto(url, wait_until="networkidle", timeout=timeout)
                wait_home()
                return True
            except Exception as e:
                print("[goto] ERR", url, repr(e)[:160], flush=True)
                return False

        page.goto(BASE + "/", wait_until="networkidle", timeout=120000)
        page.wait_for_selector("h1#h1", timeout=30000)
        page.wait_for_timeout(300)
        inject()

        # ── S1: 첫 화면 — 출처: GenRank.com · H1 ────────────────────────────
        wait_until(starts[0])
        caption(CAPTIONS[0])
        wait_until(starts[0] + 7.4)
        ring("#cacheStatusLine .sl-i")
        wait_until(starts[0] + 10.1)
        ring_clear()
        wait_until(starts[0] + lens[0])

        # ── S2: 슬라이더 [판정] 동적 전환 ────────────────────────────────────
        wait_until(starts[1])
        caption(CAPTIONS[1])
        scroll_to("#control", 24, smooth=False)
        wait_until(starts[1] + 1.0)
        slide_to(320, 1.2)          # [판정: 안 넘음]
        wait_until(starts[1] + 6.2)
        slide_to(337, 0.9)          # [판정: 넘음]
        wait_until(starts[1] + 9.2)
        slide_to(401, 1.1)          # [판정: 이미 3구간]
        wait_until(starts[1] + 12.2)
        slide_to(450, 0.8)
        wait_until(starts[1] + 14.0)
        slide_to(360, 1.1)
        wait_until(starts[1] + lens[1])

        # ── S3: 영수증 + 인라인 SVG 2종 ──────────────────────────────────────
        wait_until(starts[2])
        caption(CAPTIONS[2])
        scroll_to("#receiptCard", 40, smooth=True)
        wait_until(starts[2] + 1.2)
        ring("#receiptCard")
        wait_until(starts[2] + 7.3)
        ring_clear()
        scroll_to("#control", 24, smooth=True)
        wait_until(starts[2] + 8.3)
        ring("#cliffGaugeSvg")
        wait_until(starts[2] + 10.4)
        ring_clear()
        scroll_to("#receiptCompareSvg", 380, smooth=True)
        wait_until(starts[2] + 11.6)
        ring("#receiptCompareSvg")
        wait_until(starts[2] + lens[2] - 0.4)
        ring_clear()
        wait_until(starts[2] + lens[2])

        # ── S4: #combo AI 3종 vs KEA 3종 세트 대조 ──────────────────────────
        wait_until(starts[3])
        caption(CAPTIONS[3])
        scroll_to("#combo", 20, smooth=False)
        wait_until(starts[3] + 2.2)
        ring(".combo-a")
        wait_until(starts[3] + 8.4)
        ring(".combo-b")
        wait_until(starts[3] + 15.5)
        ring_clear()
        scroll_to("#receiptCompareSvg", 300, smooth=True)
        wait_until(starts[3] + 16.3)
        ring("#receiptCompareSvg")
        wait_until(starts[3] + lens[3] - 0.4)
        ring_clear()
        wait_until(starts[3] + lens[3])

        # ── S5: data-genrank-link 클릭 → GenRank.com LG전자 페이지 ───────────
        wait_until(starts[4])
        goto(BASE + "/")
        caption(CAPTIONS[4])
        scroll_to("#topName", 130, smooth=False)
        wait_until(starts[4] + 0.9)
        ring("#topName a")
        tip("data-genrank-link → https://www.genrank.com/ko-kr/e/lg전자  (새 탭 · target=_blank)")
        wait_until(starts[4] + 3.2)
        tip(None)
        try:
            r = page.goto(GENRANK_ENTITY, wait_until="domcontentloaded", timeout=40000)
            for _ in range(8):
                if "GenRank" in page.title():
                    break
                page.wait_for_timeout(900)
            log["genrank_status"] = r.status if r else None
            log["genrank_title"] = page.title()
            print("[genrank]", log["genrank_status"], page.title(), flush=True)
        except Exception as e:
            print("[genrank] ERR", repr(e)[:200], flush=True)
        wait_until(starts[4] + 9.2)
        try:
            page.go_back(wait_until="networkidle", timeout=60000)
            wait_home()
            caption(CAPTIONS[4])
        except Exception as e:
            print("[back] ERR", repr(e)[:160], flush=True)
        wait_until(starts[4] + lens[4])

        # ── S6: 질문 전환(공기청정기 → 청소기) · 교차 발견 · 마무리 ─────────
        wait_until(starts[5])
        goto(BASE + "/q/" + SLUG_B)
        caption(CAPTIONS[5])
        wait_until(starts[5] + 6.3)
        goto(BASE + "/q/" + SLUG_C)
        caption(CAPTIONS[5])
        wait_until(starts[5] + 10.8)
        goto(BASE + "/")
        scroll_to("#crossCards", 30, smooth=False)
        caption(CAPTIONS[5])
        wait_until(starts[5] + 16.6)
        scroll_to("footer.foot", 470, smooth=True)
        wait_until(starts[5] + lens[5] - 0.9)
        caption_off()
        wait_until(total)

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
        "clips": CLIPS,
        "video_path": str(video_path),
        "log": log,
    }
    (HERE / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(timeline, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
