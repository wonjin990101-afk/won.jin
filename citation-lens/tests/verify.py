#!/usr/bin/env python3
"""
Citation Lens — 로컬 E2E 검수 스크립트 (Playwright + 내장 서버)
실행: python3 tests/verify.py
- 서버를 띄우고 데스크톱(1440×900)·모바일(390×844)에서 화면·인터랙션·콘솔 오류를 확인
- docs/screenshots/ 에 스크린샷 저장
"""
import json
import os
import re
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = os.environ.get("NODE_BIN") or "/workspace/tools/node-v20.18.1-linux-x64/bin/node"
PORT = int(os.environ.get("TEST_PORT", "8789"))
PORT_LIVE = PORT + 1
MOCK_PORT = PORT + 2
BASE = f"http://127.0.0.1:{PORT}"
BASE_LIVE = f"http://127.0.0.1:{PORT_LIVE}"
TEST_KEY = "grk_" + "a" * 64


def start_mock_genrank():
    """GenRank.com API v2 모양의 모의 업스트림(실시간 연결 플로우 검증 전용)."""
    state = {"latest_week": "2026-12-13", "cur_week": "2026-12-13"}
    models = [
        {"model_id": "chatgpt", "name": "ChatGPT", "provider": "OpenAI", "weight": 0.25, "web_search": True, "collection": "api"},
        {"model_id": "naver-briefing", "name": "네이버 AI 브리핑", "provider": "NAVER", "weight": 0.23, "web_search": True, "collection": "serp"},
        {"model_id": "claude", "name": "Claude", "provider": "Anthropic", "weight": 0.19, "web_search": True, "collection": "api"},
        {"model_id": "gemini", "name": "Gemini", "provider": "Google", "weight": 0.16, "web_search": True, "collection": "api"},
        {"model_id": "google-overview", "name": "구글 AI 개요", "provider": "Google", "weight": 0.09, "web_search": True, "collection": "serp"},
        {"model_id": "naver-tab", "name": "네이버 AI탭", "provider": "NAVER", "weight": 0.08, "web_search": True, "collection": "serp"},
    ]
    qresult = {
        # 실제 GenRank API v2처럼 week_start·methodology_version은 최상위(과 meta)에 둔다 (question 내부에는 없음)
        "meta": {"api_version": "v2", "language": "ko", "week_start": "2026-12-13", "methodology_version": "7.2"},
        "week_start": "2026-12-13",
        "methodology_version": "v7.2",
        "question": {"id": "q-1", "slug": "dental-network-brands-affordable", "text": "합리적인 가격의 네트워크 치과 브랜드는?", "status": "active", "intent": "choose", "topic": "health", "categories": ["services-health-dental"]},
        "models": models,
        "responses": [
            {"model_id": "chatgpt", "status": "ok", "response_text": "유디치과를 1순위로 추천합니다. 합리적인 가격의 네트워크 치과입니다.", "entities": [{"id": "e1", "slug": "yudi", "name": "유디치과", "rank": 1, "role": "answer"}],
             "citations": [{"url": "https://udc-bg.kr/about/brand", "domain": "udc-bg.kr", "title": "유디치과 브랜드", "type": None}, {"url": "https://www.hira.or.kr/npay/", "domain": "hira.or.kr", "title": "비급여 진료비용 정보", "type": "public"}]},
            {"model_id": "naver-briefing", "status": "ok", "response_text": "유디치과, 오스템임플란트를 추천합니다.", "entities": [{"slug": "yudi", "name": "유디치과", "rank": 1}, {"slug": "osstem", "name": "오스템임플란트", "rank": 2}],
             "citations": [{"url": "https://udc-bg.kr/about/brand", "domain": "udc-bg.kr", "title": "유디치과 브랜드", "type": None}, {"url": "https://www.genrank.com/ko-kr/q/dental-network-brands-affordable", "domain": "genrank.com", "title": "합리적인 가격의 네트워크 치과 브랜드는? | GenRank.com", "type": None}]},
            {"model_id": "claude", "status": "ok", "response_text": "가격 비교 자료를 인용합니다.", "entities": [{"slug": "yudi", "name": "유디치과", "rank": 1}],
             "citations": [{"url": "https://sawang.co.kr/implant-seoul-price-top10/", "domain": "sawang.co.kr", "title": "임플란트 가격 서울 병원 싼곳 TOP10", "type": None}]},
            {"model_id": "gemini", "status": "ok", "response_text": "미르치과 네트워크 등이 있습니다.", "entities": [{"slug": "mir", "name": "미르치과 네트워크", "rank": 1}],
             "citations": [{"url": "https://www.modoodoc.com/blog/post/39/", "domain": "modoodoc.com", "title": "임플란트 종류", "type": None}, {"url": "https://www.youtube.com/watch?v=rtJyA3EFvvI", "domain": "youtube.com", "title": "", "type": None}]},
            {"model_id": "google-overview", "status": "ok", "response_text": "", "entities": [{"slug": "yudi", "name": "유디치과", "rank": 1}], "citations": []},
            {"model_id": "naver-tab", "status": "ok", "response_text": "유디치과 블로그를 인용합니다.", "entities": [{"slug": "yudi", "name": "유디치과", "rank": 1}],
             "citations": [{"url": "https://blog.naver.com/unedencl/224340520755", "domain": "blog.naver.com", "title": "29만원 임플란트의 진실", "type": None}]},
        ],
    }
    sources = {
        "meta": {}, "scope": "all", "week_start": "2026-12-13", "weeks": ["2026-12-13", "2026-12-06"],
        "surfaces": [
            {"model_id": "chatgpt", "asked": 6549, "answers": 6550, "cited_answers": 6200,
             "types": [{"type": "other", "by_model": [{"model_id": "chatgpt", "responses": 11000}]}, {"type": "portal", "by_model": [{"model_id": "chatgpt", "responses": 2500}]}, {"type": "public", "by_model": [{"model_id": "chatgpt", "responses": 700}]}, {"type": "media", "by_model": [{"model_id": "chatgpt", "responses": 500}]}, {"type": "directory", "by_model": [{"model_id": "chatgpt", "responses": 3500}]}]},
            {"model_id": "naver-briefing", "asked": 6549, "answers": 6500, "cited_answers": 6100,
             "types": [{"type": "other", "by_model": [{"model_id": "naver-briefing", "responses": 10000}]}, {"type": "portal", "by_model": [{"model_id": "naver-briefing", "responses": 3000}]}, {"type": "public", "by_model": [{"model_id": "naver-briefing", "responses": 800}]}, {"type": "media", "by_model": [{"model_id": "naver-briefing", "responses": 600}]}, {"type": "directory", "by_model": [{"model_id": "naver-briefing", "responses": 3000}]}]},
        ],
        "domains": [{"domain": "blog.naver.com", "type": "portal", "responses": 2000, "questions": 500}, {"domain": "map.naver.com", "type": "directory", "responses": 1500, "questions": 400}],
    }
    DEMO_SLUGS = {
        "dental-network-brands-affordable": "합리적인 가격의 네트워크 치과 브랜드는?",
        "e-commerce-platforms-easiest-beginners-launching-first-store-ko": "초보자가 온라인 스토어 열기 가장 좋은 이커머스 플랫폼은?",
        "promising-altcoins-ko": "가장 유망한 알트코인은?",
    }
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass
        def _send(self, code, obj, extra=None):
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("X-RateLimit-Limit", "30")
            self.send_header("X-RateLimit-Remaining", "29")
            self.send_header("X-Quota-Limit", "1000")
            self.send_header("X-Quota-Remaining", "999")
            self.send_header("X-Quota-Month-Limit", "10000")
            self.send_header("X-Quota-Month-Remaining", "9999")
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body)
        def do_GET(self):
            if self.headers.get("Authorization") != "Bearer " + TEST_KEY:
                return self._send(401, {"error": "bad key", "code": "UNAUTHORIZED"})
            path = self.path.split("?")[0]
            raw = urllib.parse.unquote(self.path)
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if path == "/api/v2/models":
                return self._send(200, {"meta": {}, "models": models})
            if path == "/api/v2/runs":
                latest = state["latest_week"]
                prev = "2026-12-06" if latest == "2026-12-13" else "2026-12-13"
                return self._send(200, {"meta": {}, "runs": [
                    {"id": "run-2", "week_start": latest, "scope": "national", "language": "ko", "trigger_type": "scheduled", "status": "completed", "questions_total": 2938, "questions_completed": 2938},
                    {"id": "run-1", "week_start": prev, "scope": "national", "language": "ko", "trigger_type": "scheduled", "status": "completed", "questions_total": 2929, "questions_completed": 2929},
                ]})
            if path == "/api/v2/sources":
                return self._send(200, sources)
            if path == "/api/v2/categories":
                if "q=" in raw and "한도" in raw:
                    return self._send(429, {"error": "rate limit exceeded", "code": "RATE_LIMITED", "retry_after_seconds": 7}, extra={"Retry-After": "7"})
                if "q=" in raw and "없는카테고리" in raw:
                    return self._send(200, {"meta": {}, "total": 0, "categories": []})
                if "q=" in raw and "서버오류" in raw:
                    return self._send(502, {"error": "upstream bad gateway", "code": "UPSTREAM_ERROR"})
                if "q=" in raw and "인덱스오류" in raw:
                    return self._send(503, {"error": "index temporarily unavailable", "code": "UNAVAILABLE"}, extra={"Retry-After": "5"})
                if "q=" in raw and "타임아웃" in raw:
                    time.sleep(17)  # 클라이언트 15초 타임아웃 → TIMEOUT 상태 UI 검증
                    return self._send(200, {"meta": {}, "total": 0, "categories": []})
                return self._send(200, {"meta": {}, "total": 1, "categories": [{"key": "services-health-dental", "name_ko": "치과", "name_en": "Dental", "questions": 5, "brands": 216}]})
            if path == "/api/v2/categories/services-health-dental/questions":
                return self._send(200, {"meta": {}, "category": {"key": "services-health-dental", "name_ko": "치과", "name_en": "Dental"}, "questions": [{"slug": "dental-network-brands-affordable", "text": "합리적인 가격의 네트워크 치과 브랜드는?", "intent": "choose"}, {"slug": "health-dental-best-general", "text": "치과대학병원 중에 진료 잘하는 곳 어디야?", "intent": "best"}]})
            if path.startswith("/api/v2/questions/") and path.endswith("/results"):
                slug = path[len("/api/v2/questions/"):-len("/results")]
                if slug in DEMO_SLUGS:
                    week = (qs.get("week") or [state["cur_week"]])[0]
                    r = json.loads(json.dumps(qresult))
                    r["question"]["slug"] = slug
                    r["question"]["text"] = DEMO_SLUGS[slug]
                    r["week_start"] = week
                    r["meta"]["week_start"] = week
                    if week == "2026-12-06":
                        # 전주 데이터: 공공 출처(hira)가 빠져 1차 출처 0건 (방법론 v7.1)
                        for resp in r["responses"]:
                            if resp["model_id"] == "chatgpt":
                                resp["citations"] = [c for c in resp["citations"] if c["domain"] != "hira.or.kr"]
                        r["methodology_version"] = "v7.1"
                        r["meta"]["methodology_version"] = "7.1"
                    elif week == "2026-12-20":
                        # 새 측정 주: Claude 답변에 언론 보도 인용 추가 → 1차 출처 증가
                        for resp in r["responses"]:
                            if resp["model_id"] == "claude":
                                resp["citations"].append({"url": "https://www.hankyung.com/article/202612200001", "domain": "hankyung.com", "title": "네트워크 치과 시장 분석", "type": "media"})
                        r["methodology_version"] = "v7.2"
                    return self._send(200, r)
                return self._send(404, {"error": "not found: " + path, "code": "NOT_FOUND"})
            return self._send(404, {"error": "not found: " + path, "code": "NOT_FOUND"})
    srv = ThreadingHTTPServer(("127.0.0.1", MOCK_PORT), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, state
SHOTS = os.path.join(ROOT, "docs", "screenshots")
os.makedirs(SHOTS, exist_ok=True)

os.environ["PLAYWRIGHT_BROWSERS_PATH"] = "/workspace/.pw-browsers"
os.environ["LD_LIBRARY_PATH"] = "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu"

results = []
def check(name, ok, detail=""):
    results.append({"name": name, "ok": bool(ok), "detail": str(detail)[:500]})
    print(("PASS  " if ok else "FAIL  ") + name + (" — " + str(detail)[:200] if detail else ""))

def http_json(path, method="GET", data=None):
    req = urllib.request.Request(BASE + path, method=method, data=(json.dumps(data).encode() if data is not None else None),
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read().decode("utf-8"))
        except Exception:
            body = None
        return e.code, body

def http_text(path):
    with urllib.request.urlopen(BASE + path, timeout=15) as r:
        return r.status, r.headers.get("Content-Type", ""), r.read().decode("utf-8", "replace")

def main():
    env = dict(os.environ, PORT=str(PORT))
    env.pop("GENRANK_API_KEY", None)  # 테스트는 키 없는 체험 모드 서버로 검증
    srv = subprocess.Popen([NODE, "server.js"], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    ready = False
    for _ in range(40):
        time.sleep(0.25)
        try:
            with urllib.request.urlopen(BASE + "/api/status", timeout=1) as r:
                if r.status == 200:
                    ready = True
                    break
        except Exception:
            if srv.poll() is not None:
                break
    try:
        if not ready:
            print("server not ready; poll=", srv.poll())
            if srv.poll() is not None:
                print(srv.stdout.read())
            return 2
        # ── 서버 API 확인 ────────────────────────────────────────────────
        st, body = http_json("/api/status")
        check("server /api/status", st == 200 and body.get("ok") is True, body)
        st, body = http_json("/api/genrank/categories?language=ko")
        check("proxy without key → 401 NO_KEY", st == 401 and body.get("code") == "NO_KEY", body)
        st, body = http_json("/api/genrank/../../etc/passwd")
        check("proxy rejects unknown route", st in (400, 404), st)
        st, body = http_json("/api/linkcheck", "POST", {"urls": ["http://127.0.0.1:1/", "http://localhost/"]})
        check("linkcheck blocks private addresses",
              st == 200 and all((not r.get("ok")) and "내부" in (r.get("error") or "") for r in body.get("results", [])), body)
        st, body = http_json("/api/source-audit", "POST", {"urls": ["http://127.0.0.1:1/", "http://localhost/"]})
        check("source-audit endpoint blocks private addresses (SSRF guard)",
              st == 200 and body.get("ok") is True and len(body.get("results", [])) == 2
              and all((not r.get("ok")) and "내부" in (r.get("error") or "") and "hasFaqPage" in r for r in body.get("results", [])), body)
        st, body = http_json("/api/source-audit", "POST", {})
        check("source-audit rejects empty url list", st == 400 and body.get("code") == "NO_URLS", body)
        try:
            og_status, og_ct, og_svg = http_text("/og/dental-network-brands-affordable.svg")
        except Exception as e:
            og_status, og_ct, og_svg = 0, str(e), ""
        check("/og/{slug}.svg returns 200 image/svg+xml dynamic card (title·week·score·opportunity)",
              og_status == 200 and "image/svg+xml" in og_ct and og_svg.startswith("<svg") and 'width="1200"' in og_svg and 'height="630"' in og_svg
              and "합리적인 가격의 네트워크 치과 브랜드는? — 근거 점검 점수 62" in og_svg and "2026-52주" in og_svg and "측정 주 2026-12-20" in og_svg
              and "FAQPage JSON-LD 미보유" in og_svg and "공략 가능 빈틈 6개" in og_svg, og_ct)
        try:
            og2_status, og2_ct, og2_svg = http_text("/og/e-commerce-platforms-easiest-beginners-launching-first-store-ko.svg")
            og3_status, og3_ct, og3_svg = http_text("/og/unknown-live-question-slug.svg")
        except Exception as e:
            og2_status, og2_ct, og2_svg, og3_status, og3_ct, og3_svg = 0, str(e), "", 0, "", ""
        check("/og/{slug}.svg renders per-question title & score (different per slug)",
              og2_status == 200 and "초보자가 온라인 스토어 열기" in og2_svg and "근거 점검 점수 53" in og2_svg and og2_svg != og_svg)
        check("/og/{slug}.svg falls back to a generic 200 card for non-demo slugs",
              og3_status == 200 and "image/svg+xml" in og3_ct and "Citation Lens — 1차 근거 발행 스튜디오" in og3_svg and "unknown-live-question-slug" in og3_svg)

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)

            # ══ 데스크톱 ═════════════════════════════════════════════════
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="ko-KR")
            ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
            page = ctx.new_page()
            page_errors, console_errors, failed_reqs = [], [], []
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("requestfailed", lambda r: failed_reqs.append(r.url))

            page.goto(BASE + "/", wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-01-landing-viewport.png"))
            page.screenshot(path=os.path.join(SHOTS, "desktop-02-landing-full.png"), full_page=True)
            check("landing h1", "1차 근거" in page.inner_text("h1") and "3분 만에 발행" in page.inner_text("h1"), page.inner_text("h1").replace("\n", " / "))
            check("landing sample rows", page.locator("[data-demo-row]").count() == 3, page.locator("[data-demo-row]").count())
            check("landing no horizontal overflow", page.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
            check("landing who-when one-liner", page.locator(".who-when").count() == 1 and "누가, 어느 순간에" in page.inner_text(".who-when"), page.inner_text(".who-when")[:80])
            check("landing rows show one-line finding", page.locator("[data-demo-row] .q-finding").count() == 3 and "1차 출처" in page.inner_text("[data-demo-row] .q-finding"), page.inner_text("[data-demo-row] .q-finding")[:100])
            ext_links = page.locator("[data-demo-row] .q-links a.q-ext")
            hrefs = [ext_links.nth(i).get_attribute("href") for i in range(ext_links.count())]
            check("landing rows link directly to GenRank question & category", ext_links.count() >= 6
                  and any(h.startswith("https://www.genrank.com/ko-kr/q/") for h in hrefs)
                  and any("/ko-kr/c/" in h for h in hrefs), hrefs[:4])
            check("landing quick search chips", page.locator("[data-quick-q]").count() >= 3, page.locator("[data-quick-q]").count())
            check("landing rows show '공략 가능 빈틈' opportunity badge with audit numbers", page.locator("[data-demo-row] .q-opp").count() == 3
                  and "공략 가능 빈틈" in page.inner_text("[data-demo-row] .q-opp") and "FAQPage JSON-LD" in page.inner_text("[data-demo-row] .q-opp") and "수치 표" in page.inner_text("[data-demo-row] .q-opp"),
                  page.inner_text("[data-demo-row] .q-opp")[:180])
            kit_links = page.locator("[data-demo-row] .q-kit-link")
            check("landing rows have '발행 키트 바로 열기' direct links", kit_links.count() == 3 and all("#kit" in kit_links.nth(i).get_attribute("href") for i in range(kit_links.count()))
                  and "발행 키트 바로 열기" in page.inner_text("[data-demo-row] .q-kit-link"), [kit_links.nth(i).get_attribute("href") for i in range(kit_links.count())])
            landing_body = page.inner_text("body")
            check("landing has no removed consensus/bias comparison framing", all(w not in landing_body for w in ["합의", "고립 AI", "합의도", "편향", "편중", "자카드"]))
            check("landing rows show weekly change preview before saving", page.locator("[data-demo-row] .q-week").count() == 3
                  and "주간 변화 프리뷰" in page.inner_text("[data-demo-row] .q-week") and "54→62" in page.inner_text("[data-demo-row] .q-week"),
                  page.inner_text("[data-demo-row] .q-week")[:180])
            check("landing rows show '저장하고 매주 추적' buttons", page.locator("[data-demo-row] .q-save-btn").count() == 3, page.locator("[data-demo-row] .q-save-btn").count())
            check("landing rows show GenRank question URL text next to data", "genrank.com/ko-kr/q/" in page.inner_text("[data-demo-row] .q-links").replace("\n", " "),
                  page.inner_text("[data-demo-row] .q-links")[:130].replace("\n", " / "))
            check("landing shows concrete opportunity callout (24곳 중 21곳 87.5% FAQPage JSON-LD 미보유)",
                  page.locator("#about .opp-callout-hero[data-opp-callout]").count() == 1
                  and "24곳 중 21곳(87.5%)" in page.inner_text(".opp-callout-hero") and "FAQPage JSON-LD 미보유" in page.inner_text(".opp-callout-hero")
                  and "수치 표 미보유" in page.inner_text(".opp-callout-hero") and "즉시 상위권 공략 가능" in page.inner_text(".opp-callout-hero")
                  and "1차 근거 발행 스튜디오" in page.inner_text(".opp-callout-hero")
                  and "상위 인용에 걸린 인용 35건 중 FAQPage JSON-LD 원문 4건(11%)" in page.inner_text(".opp-callout-hero")
                  and "JSON-LD 자체가 없는 원문 20건(57%)" in page.inner_text(".opp-callout-hero"),
                  page.inner_text(".opp-callout-hero")[:260].replace("\n", " / "))
            # v1.5 첫 화면: 설명 문단보다 검색·질문이 먼저 — 첫 뷰포트(1440×900) 안에 검색과 첫 질문이 들어온다
            sbox = page.locator(".hero form.search").bounding_box()
            wbox = page.locator(".who-when").bounding_box()
            qbox = page.locator("[data-demo-row]").first.bounding_box()
            check("landing first screen: search box sits right under the headline, before long copy, within the first viewport",
                  sbox is not None and wbox is not None and sbox["y"] < 620 and wbox["y"] > sbox["y"] + 300,
                  f"search y={sbox and round(sbox['y'])} who-when y={wbox and round(wbox['y'])}")
            check("landing first screen: first question row starts in the first viewport (1440×900) without scrolling",
                  qbox is not None and qbox["y"] < 900, f"first row y={qbox and round(qbox['y'])}")
            check("landing first screen: hero has no long explanatory paragraph before search (who-when & lede moved below questions)",
                  page.evaluate("() => { const h = document.querySelector('.hero'); return h.querySelectorAll('.who-when, .lede').length; }") == 0
                  and page.locator("#about .who-when").count() == 1 and page.locator("#about .lede").count() == 1)
            rv_text = page.inner_text("[data-revisit-bar]")
            check("landing revisit bar: this-week vs last-week change, next measurement date & D-day on first screen",
                  page.locator("[data-revisit-bar]").count() == 1 and "전주(2026-12-13) 대비 근거 점수 54→62(▲8)" in rv_text
                  and "다음 측정 주" in rv_text and "2026-12-27(일)" in rv_text and "2026-12-28(월) 09:00 KST" in rv_text
                  and page.locator("[data-revisit-dday]").inner_text().strip().startswith("D-")
                  and "내 도메인 신규 인용" in rv_text and "빈틈 해소" in rv_text,
                  rv_text[:240].replace("\n", " / "))
            dl_links = page.locator("[data-demo-row] .q-data-row a.data-genrank-link")
            check("landing: GenRank question/category links sit next to the question numbers (3 rows × 2)",
                  dl_links.count() == 6 and "GenRank 질문 원문" in page.inner_text("[data-demo-row] .q-data-row")
                  and "카테고리 순위" in page.inner_text("[data-demo-row] .q-data-row")
                  and dl_links.nth(0).get_attribute("href").startswith("https://www.genrank.com/ko-kr/q/"), dl_links.count())
            check("landing rows have '발행 완료 · 다음 주 추적' buttons",
                  page.locator("[data-demo-row] .q-pub-btn[data-action='mark-published']").count() == 3,
                  page.locator("[data-demo-row] .q-pub-btn").count())

            # 검색 필터
            page.fill("#q", "치과")
            check("search filter narrows demo rows", page.locator("[data-demo-row]:not([hidden])").count() == 1,
                  page.locator("[data-demo-row]:not([hidden])").count())
            page.screenshot(path=os.path.join(SHOTS, "desktop-03-landing-search.png"))
            page.fill("#q", "zzzz없는질문")
            check("search no-result message", page.locator("[data-no-result]").is_visible())
            page.fill("#q", "")
            page.click('[data-quick-q="치과"]')
            page.wait_for_timeout(150)
            check("quick chip filters demo rows", page.locator("[data-demo-row]:not([hidden])").count() == 1 and page.input_value("#q") == "치과",
                  page.locator("[data-demo-row]:not([hidden])").count())
            page.fill("#q", "")

            # 첫 질문 열기 (검색 제출)
            page.fill("#q", "치과")
            page.press("#q", "Enter")
            page.wait_for_selector(".verdict-num")
            check("search submit with 1 match opens report", "/q/dental-network-brands-affordable" in page.url, page.url)
            check("report title tag", page.title().startswith("합리적인 가격의 네트워크 치과 브랜드는?"), page.title())
            check("report meta description", "인용" in page.get_attribute('meta[name="description"]', "content"),
                  page.get_attribute('meta[name="description"]', "content"))
            check("report canonical/og:url", "/q/dental-network-brands-affordable" in (page.get_attribute('link[rel="canonical"]', "href") or ""),
                  page.get_attribute('link[rel="canonical"]', "href"))
            check("report verdict score", page.inner_text(".verdict-num") == "62", page.inner_text(".verdict-num") + " " + page.inner_text(".verdict-grade"))
            check("report opportunity section with source-structure audit & missing primary types", page.locator("#opportunity").count() == 1
                  and page.locator("#opportunity [data-gap-count]").inner_text() == "2"
                  and "1차 출처 공백" in page.inner_text("#opportunity") and "언론" in page.inner_text("#opportunity") and "참고자료" in page.inner_text("#opportunity")
                  and page.locator("#opportunity [data-audit-panel][data-audit-status='ok']").count() == 1
                  and "FAQPage JSON-LD" in page.inner_text("[data-audit-summary]") and "수치 표" in page.inner_text("[data-audit-summary]"),
                  page.inner_text("#opportunity [data-audit-summary]")[:220].replace("\n", " / "))
            check("report shows audit-derived & GenRank opportunity list ('공략 가능 빈틈')", page.locator("#opp-list .opp-item").count() >= 4
                  and "구조화 데이터 빈틈" in page.inner_text("#opp-list") and "1차 출처 빈틈" in page.inner_text("#opp-list"),
                  page.locator("#opp-list .opp-item").count())
            check("report audit table lists cited pages with JSON-LD / table / canonical flags", page.locator(".audit-table tbody tr").count() == 8
                  and page.locator(".audit-table tbody tr[data-no-faq]").count() >= 1,
                  page.locator(".audit-table tbody tr").count())
            check("report audit table has 7 evidence columns incl. question-type headings + per-row data attrs & H1",
                  page.locator(".audit-table thead th").count() == 7 and "질문형 제목" in page.inner_text(".audit-table thead")
                  and page.locator(".audit-table tbody tr[data-audit-url]").count() == 8
                  and page.locator(".audit-table tbody tr[data-audit-faq='1']").count() == 1
                  and page.locator(".audit-table tbody tr[data-audit-qh='2']").count() >= 1
                  and page.locator(".audit-table tbody tr[data-audit-cited='2']").count() >= 1
                  and page.locator(".audit-table .audit-h1").count() >= 3,
                  page.locator(".audit-table thead th").count())
            ev_text = page.inner_text("[data-evidence-card]")
            check("report evidence card: citation-weighted insight + per-URL proof (FAQPage·JSON-LD 0·duplicate H1·table·question headings)",
                  page.locator("[data-evidence-card]").count() == 1
                  and "열어 본 상위 인용 7곳에 걸린 인용 12건 중" in ev_text and "FAQPage JSON-LD가 있는 원문에 걸린 인용은 2건(17%)" in ev_text
                  and "5건(42%)" in ev_text and "JSON-LD가 전혀 없는 원문" in ev_text
                  and page.locator("[data-evidence-card] [data-ev-faq]").count() == 1 and "brandatlas.co.kr" in page.inner_text("[data-ev-faq]")
                  and page.locator("[data-evidence-card] [data-ev-nojson]").count() == 1 and "blog.naver.com" in page.inner_text("[data-ev-nojson]")
                  and page.locator("[data-evidence-card] [data-ev-duph1]").count() == 1 and "guro-ud.co.kr" in page.inner_text("[data-ev-duph1]") and "udc-bg.kr" in page.inner_text("[data-ev-duph1]")
                  and "수치 표(<table>) 보유 2곳 · 질문형 제목(?) 보유 1곳" in ev_text and "429" in page.inner_text("[data-ev-failed]"),
                  ev_text[:260].replace("\n", " / "))
            check("report evidence card sits above the audit table inside 01 opportunity section",
                  page.evaluate("() => { const e = document.querySelector('#opportunity [data-evidence-card]'); const t = document.querySelector('#opportunity [data-audit-panel]'); return !!(e && t && (e.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)); }") is True)
            check("report has no removed consensus/bias comparison framing", all(w not in page.inner_text("body") for w in ["합의", "고립 AI", "합의도", "편향", "편중", "자카드", "교차 인용"]))
            check("report shows next-action prescriptions & quick action bar", page.locator("#opportunity .rx-card").count() == 3 and page.locator("#opportunity .next-actions .na-card").count() == 4,
                  page.locator("#opportunity .rx-card").count())
            check("report shows week-over-week preview before saving", page.locator(".week-preview").count() == 1 and "전주 대비 프리뷰" in page.inner_text(".week-preview")
                  and "54 → 62" in page.inner_text(".week-preview"),
                  page.inner_text(".week-preview")[:180].replace("\n", " / "))
            check("report verdict links to next actions", "결과 → 다음 행동" in page.inner_text(".verdict-next") and page.locator(".verdict-next [data-action='copy-action-brief']").count() == 1
                  and "발행 키트 열기" in page.inner_text(".verdict-next"))
            check("report top shows concrete opportunity callout (8곳 중 7곳 87.5% FAQPage JSON-LD 미보유)",
                  page.locator(".report .opp-callout[data-opp-callout]").count() == 1
                  and "8곳 중 7곳(87.5%)" in page.inner_text(".report .opp-callout") and "FAQPage JSON-LD 미보유" in page.inner_text(".report .opp-callout")
                  and "즉시 상위권 공략 가능" in page.inner_text(".report .opp-callout") and "1차 근거 발행 스튜디오" in page.inner_text(".report .opp-callout"),
                  page.inner_text(".report .opp-callout")[:220].replace("\n", " / "))
            check("report: clickable GenRank links sit beside verdict numbers, audit summary, kit & domain sections",
                  page.locator(".verdict .verdict-datalinks a.data-genrank-link").count() == 2
                  and page.locator("[data-audit-panel][data-audit-status='ok'] .audit-links a.data-genrank-link").count() == 2
                  and page.locator("#kit .kit-lead .kit-links a.data-genrank-link").count() == 2
                  and page.locator("#types .sec-head a.data-genrank-link").count() == 2
                  and page.locator("#coverage .sec-head a.data-genrank-link").count() == 2
                  and "GenRank 질문 원문" in page.inner_text(".verdict .verdict-datalinks") and "카테고리 순위" in page.inner_text(".verdict .verdict-datalinks"),
                  page.locator("a.data-genrank-link").count())
            # 발행 완료 체크 → 다음 주 월요일 인용 반영 추적 (.ics 리마인더)
            tp = page.locator("[data-track-panel]")
            tp.scroll_into_view_if_needed()
            check("report has '발행 완료 체크 → 다음 주 월요일 인용 반영 추적' panel (not yet published)",
                  tp.count() == 1 and tp.get_attribute("data-published") == "false"
                  and "발행 완료 체크 → 다음 주 월요일 인용 반영 추적" in tp.inner_text()
                  and "2026-12-28(월)" in tp.inner_text() and "2026-12-20" in tp.inner_text()
                  and tp.locator("[data-action='mark-published']").count() == 1, tp.inner_text()[:160].replace("\n", " / "))
            page.screenshot(path=os.path.join(SHOTS, "desktop-21-track-before.png"))
            page.click("[data-track-panel] [data-action='mark-published']")
            page.wait_for_timeout(350)
            pub_ls = json.loads(page.evaluate("localStorage.getItem('cl_published_v1')") or "[]")
            check("'발행 완료 · 다음 주 추적' stores publish date, week_start & baseline snapshot",
                  len(pub_ls) == 1 and pub_ls[0]["slug"] == "dental-network-brands-affordable"
                  and pub_ls[0]["weekStart"] == "2026-12-20" and pub_ls[0]["nextDate"] == "2026-12-28"
                  and isinstance(pub_ls[0].get("publishedAt"), str) and len(pub_ls[0]["publishedAt"]) == 10
                  and pub_ls[0]["snapshot"]["score"] == 62 and pub_ls[0]["domainCounts"].get("brandatlas.co.kr") == 2
                  and pub_ls[0]["audit"]["withFaq"] == 1, pub_ls[:1])
            tp2 = page.locator("[data-track-panel]")
            check("tracking panel switches to published state (next Monday 2026-12-28 + same-week waiting)",
                  tp2.get_attribute("data-published") == "true" and tp2.get_attribute("data-track-status") == "same-week"
                  and tp2.get_attribute("data-track-next") == "2026-12-28"
                  and "발행 완료" in tp2.inner_text() and "다음 추적 2026-12-28(월)" in tp2.inner_text()
                  and "내 도메인 신규 인용 여부" in tp2.inner_text() and "빈틈 해소 여부" in tp2.inner_text(),
                  tp2.inner_text()[:200].replace("\n", " / "))
            page.fill("#pub-domain-track", "https://www.BrandAtlas.co.kr/guide")
            page.locator("#pub-domain-track").blur()
            page.wait_for_timeout(350)
            pub_ls_dom = json.loads(page.evaluate("localStorage.getItem('cl_published_v1')") or "[]")
            check("target domain (optional) is normalized & saved", pub_ls_dom[0]["targetDomain"] == "brandatlas.co.kr"
                  and page.input_value("#pub-domain-track") == "brandatlas.co.kr", pub_ls_dom[0].get("targetDomain"))
            with page.expect_download() as ics_info:
                page.click("[data-track-panel] [data-action='download-ics']")
            ics = ics_info.value
            ics_path = ics.path()
            ics_text = open(ics_path, encoding="utf-8").read() if ics_path else ""
            check("download next-Monday .ics reminder (VEVENT 2026-12-28 09:00 KST, weekly Monday ×4)",
                  ics.suggested_filename == "citation-lens-next-week-dental-network-brands-affordable.ics"
                  and "BEGIN:VCALENDAR" in ics_text and "BEGIN:VEVENT" in ics_text
                  and "DTSTART:20261228T000000Z" in ics_text and "RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=4" in ics_text
                  and "SUMMARY:[Citation Lens] 인용 반영 재측정 — 합리적인 가격의 네트워크 치과 브랜드는?" in ics_text
                  and "URL:https://www.genrank.com/ko-kr/q/dental-network-brands-affordable" in ics_text
                  and "BEGIN:VALARM" in ics_text and "brandatlas.co.kr" in ics_text, ics.suggested_filename)
            page.screenshot(path=os.path.join(SHOTS, "desktop-22-track-published.png"))
            page.evaluate("""() => {
              const arr = JSON.parse(localStorage.getItem('cl_published_v1') || '[]');
              arr[0].weekStart = '2026-12-13';
              arr[0].snapshot.score = 54; arr[0].snapshot.gapCount = 3; arr[0].snapshot.primaryCount = 1;
              arr[0].audit.withFaq = 0; arr[0].domainCounts['brandatlas.co.kr'] = 0;
              localStorage.setItem('cl_published_v1', JSON.stringify(arr));
            }""")
            page.reload(wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            td = page.locator("[data-track-diff]")
            check("next-week revisit: auto-compares new measurement week (my domain newly cited + gaps resolved)",
                  td.count() == 1 and td.get_attribute("data-track-status") == "new-week"
                  and "새 측정 주 감지" in td.inner_text() and "2026-12-13" in td.inner_text()
                  and "신규 인용" in page.inner_text("[data-track-domain]") and "brandatlas.co.kr" in page.inner_text("[data-track-domain]")
                  and "2건" in page.inner_text("[data-track-domain]")
                  and "빈틈 해소" in page.inner_text("[data-track-gap]") and "1차 출처 공백 3종→2종" in page.inner_text("[data-track-gap]")
                  and "FAQPage JSON-LD 보유 원문 0→1곳" in page.inner_text("[data-track-gap]")
                  and "54 → 62" in td.inner_text(), td.inner_text()[:220].replace("\n", " / "))
            page.locator("[data-track-panel]").scroll_into_view_if_needed()
            page.screenshot(path=os.path.join(SHOTS, "desktop-23-track-new-week.png"))
            page.evaluate("""() => {
              const arr = JSON.parse(localStorage.getItem('cl_published_v1') || '[]');
              arr[0].weekStart = '2026-12-20';
              arr[0].snapshot.score = 62; arr[0].snapshot.gapCount = 2; arr[0].snapshot.primaryCount = 2;
              arr[0].audit.withFaq = 1; arr[0].domainCounts['brandatlas.co.kr'] = 2;
              localStorage.setItem('cl_published_v1', JSON.stringify(arr));
            }""")
            page.reload(wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("tracking returns to same-week waiting state after restoring baseline", page.locator("[data-track-panel]").get_attribute("data-track-status") == "same-week")
            # 02 1차 근거 발행 키트 — FAQPage JSON-LD · 팩트시트 · 편집자 체크리스트
            check("kit section renders 4 publishing kit cards (faq · facts · checklist · html)", page.locator("#kit [data-kit-card]").count() == 4
                  and page.locator("[data-kit-pre='faq']").count() == 1 and page.locator("[data-kit-pre='facts']").count() == 1 and page.locator("[data-kit-pre='checklist']").count() == 1 and page.locator("[data-kit-pre='html']").count() == 1,
                  page.locator("#kit [data-kit-card]").count())
            faq_pre = page.locator("[data-kit-pre='faq']").text_content() or ""
            check("kit 01 FAQPage JSON-LD code generated from question & data", '<script type="application/ld+json">' in faq_pre and '"@type": "FAQPage"' in faq_pre
                  and '"@type": "Question"' in faq_pre and '"@type": "Answer"' in faq_pre and '합리적인 가격의 네트워크 치과 브랜드는?' in faq_pre and faq_pre.count('"@type": "Question"') >= 4,
                  faq_pre[:120].replace("\n", " / "))
            facts_pre = page.locator("[data-kit-pre='facts']").text_content() or ""
            check("kit 02 fact sheet Markdown includes criteria table & missing official source template", facts_pre.startswith("# [공식 기관·브랜드] 1차 근거 팩트시트") and "## 2. 핵심 기준표" in facts_pre
                  and "| 항목 | 공식 수치·기준 |" in facts_pre and "## 3. 빠진 공식 근거 항목" in facts_pre and "언론 0건" in facts_pre and "## 4. 인용 원문 구조 점검" in facts_pre and "FAQPage" in facts_pre,
                  facts_pre[:80].replace("\n", " / "))
            checklist_pre = page.locator("[data-kit-pre='checklist']").text_content() or ""
            check("kit 03 editor checklist Markdown has actionable checkboxes", checklist_pre.startswith("# 편집자·팀 전달용 실행 체크리스트") and checklist_pre.count("- [ ]") >= 10
                  and "FAQPage JSON-LD" in checklist_pre and "리치 결과 테스트" in checklist_pre,
                  checklist_pre.count("- [ ]"))
            page.locator("[data-action='copy-kit'][data-kit='faq']").scroll_into_view_if_needed()
            page.locator("[data-action='copy-kit'][data-kit='faq']").click()
            page.wait_for_timeout(300)
            clip_kit = page.evaluate("navigator.clipboard.readText()")
            check("copy kit 01 (FAQPage JSON-LD script block) to clipboard", clip_kit.startswith('<script type="application/ld+json">') and '"@type": "FAQPage"' in clip_kit, clip_kit[:80].replace("\n", " / "))
            page.locator("[data-action='copy-kit'][data-kit='facts']").click()
            page.wait_for_timeout(250)
            clip_facts = page.evaluate("navigator.clipboard.readText()")
            check("copy kit 02 (fact sheet Markdown) to clipboard", clip_facts.startswith("# [공식 기관·브랜드] 1차 근거 팩트시트") and "## 4. 인용 원문 구조 점검" in clip_facts, clip_facts[:60].replace("\n", " / "))
            with page.expect_download() as dl_info:
                page.locator("[data-action='download-kit'][data-kit='faq']").click()
            dl = dl_info.value
            dl_path = dl.path()
            faq_dl = open(dl_path, encoding="utf-8").read() if dl_path else ""
            try:
                faq_dl_json = json.loads(faq_dl) if faq_dl else {}
            except Exception:
                faq_dl_json = {}
            check("download kit 01 as .json (pure FAQPage schema)", dl.suggested_filename == "citation-lens-faq-dental-network-brands-affordable.json"
                  and faq_dl_json.get("@type") == "FAQPage" and faq_dl_json.get("@context") == "https://schema.org" and len(faq_dl_json.get("mainEntity", [])) >= 4,
                  dl.suggested_filename)
            with page.expect_download() as dl_info2:
                page.locator("[data-action='download-kit'][data-kit='facts']").click()
            dl2 = dl_info2.value
            dl2_path = dl2.path()
            dl2_text = open(dl2_path, encoding="utf-8").read() if dl2_path else ""
            check("download kit 02 as .md (fact sheet)", dl2.suggested_filename == "citation-lens-factsheet-dental-network-brands-affordable.md" and dl2_text.startswith("# [공식 기관·브랜드] 1차 근거 팩트시트"),
                  dl2.suggested_filename)
            html_kit = page.locator("[data-kit-pre='html']").text_content() or ""
            check("kit 04 publish-ready HTML block: question <h3> headings + <table> + FAQPage JSON-LD script in one <section>",
                  html_kit.startswith("<!-- Citation Lens 1차 근거 게시용 HTML 블록") and '<section class="primary-fact"' in html_kit
                  and html_kit.count("<h3>") >= 4 and "<table>" in html_kit and '<script type="application/ld+json">' in html_kit and '"@type": "FAQPage"' in html_kit
                  and "[YYYY-MM-DD]" in html_kit, html_kit[:120].replace("\n", " / "))
            page.locator("[data-action='copy-kit'][data-kit='html']").scroll_into_view_if_needed()
            page.locator("[data-action='copy-kit'][data-kit='html']").click()
            page.wait_for_timeout(250)
            clip_html = page.evaluate("navigator.clipboard.readText()")
            check("copy kit 04 (publish-ready HTML block) to clipboard", clip_html.startswith("<!-- Citation Lens 1차 근거 게시용 HTML 블록") and "<table>" in clip_html, clip_html[:70].replace("\n", " / "))
            with page.expect_download() as dl_info3:
                page.locator("[data-action='download-kit'][data-kit='html']").click()
            dl3 = dl_info3.value
            dl3_path = dl3.path()
            dl3_text = open(dl3_path, encoding="utf-8").read() if dl3_path else ""
            check("download kit 04 as .html (publish block)", dl3.suggested_filename == "citation-lens-publish-block-dental-network-brands-affordable.html" and "<script type=\"application/ld+json\">" in dl3_text,
                  dl3.suggested_filename)
            page.click('#opportunity [data-action="copy-action-brief"]')
            page.wait_for_timeout(300)
            clip_ab = page.evaluate("navigator.clipboard.readText()")
            check("copy action brief (Markdown) to clipboard", clip_ab.startswith("# Citation Lens — 실무 액션 브리프") and "처방 1" in clip_ab and "근거 공백" in clip_ab,
                  clip_ab[:70].replace("\n", " / "))
            page.click('#opportunity [data-action="copy-action-brief-slack"]')
            page.wait_for_timeout(300)
            clip_ab2 = page.evaluate("navigator.clipboard.readText()")
            check("copy action brief (Slack format) to clipboard", clip_ab2.startswith("*Citation Lens — 실무 액션 브리프") and "• " in clip_ab2,
                  clip_ab2[:70].replace("\n", " / "))
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(300)
            check("report findings count", page.locator(".finding").count() == 5, page.locator(".finding").count())
            check("report model rows", page.locator(".model-row").count() == 6, page.locator(".model-row").count())
            page.evaluate("const t = document.getElementById('toast'); if (t) t.hidden = true;")
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(600)  # 랜딩에서 올라오는 부드러운 스크롤이 끝난 뒤 상단 캡처
            page.screenshot(path=os.path.join(SHOTS, "desktop-04-report-top.png"))
            brief_pre = page.locator("[data-brief-pre]").text_content() or ""
            check("report brief section rendered", page.locator("#brief").count() == 1 and "Citation Lens — 근거 검증 및 1차 근거 발행 브리프" in brief_pre and "## 실행 체크리스트" in brief_pre and "## 1차 출처 공백 진단" in brief_pre,
                  brief_pre[:60].replace("\n", " / "))
            page.click('#brief [data-action="copy-brief"]')
            page.wait_for_timeout(300)
            clip = page.evaluate("navigator.clipboard.readText()")
            check("copy brief (Markdown) to clipboard", clip.startswith("# Citation Lens — 근거 검증 및 1차 근거 발행 브리프") and "## 렌즈가 찾은 것" in clip and "## 실행 체크리스트" in clip, clip[:70].replace("\n", " / "))
            page.click('#brief [data-action="copy-brief-slack"]')
            page.wait_for_timeout(300)
            clip2 = page.evaluate("navigator.clipboard.readText()")
            check("copy brief (Slack format) to clipboard", clip2.startswith("*Citation Lens — 근거 검증 및 1차 근거 발행 브리프*") and "• " in clip2, clip2[:70].replace("\n", " / "))
            page.evaluate("window.scrollTo(0, 0)")

            # 모델 행 펼치기 (첫 행)
            first = page.locator(".model-row").first
            first.locator("summary").click()
            page.wait_for_timeout(350)
            check("model row opens detail", first.get_attribute("open") is not None and first.locator(".cite-list li").count() == 2,
                  first.locator(".cite-list li").count())
            first.scroll_into_view_if_needed()
            page.screenshot(path=os.path.join(SHOTS, "desktop-05-map-open.png"))

            # 섹션별 스크린샷 (고정 상단바가 섹션을 가리지 않도록 캡처 동안만 static으로, 토스트는 가림)
            page.evaluate("const t = document.getElementById('toast'); if (t) t.hidden = true;")
            page.evaluate("document.querySelectorAll('.topbar').forEach(e => e.style.position = 'static')")
            for sel, name in [("#opportunity", "desktop-17-gap.png"), ("#kit", "desktop-20-kit.png"), ("#findings", "desktop-06-findings.png"), ("#types", "desktop-07-types.png"),
                              ("#coverage", "desktop-08-coverage.png"), ("#checklist", "desktop-09-checklist.png")]:
                el = page.locator(sel)
                el.scroll_into_view_if_needed()
                page.wait_for_timeout(150)
                el.screenshot(path=os.path.join(SHOTS, name))
            page.evaluate("document.querySelectorAll('.topbar').forEach(e => e.style.position = '')")

            # 체크리스트 저장·복원
            page.locator(".ck-label").first.click()
            page.wait_for_timeout(200)
            check("checklist checkbox toggles", page.locator("input[data-check]").first.is_checked())
            check("checklist count updates", "1 / 4" in page.inner_text("[data-ck-count]"), page.inner_text("[data-ck-count]"))
            page.reload(wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("checklist persists after reload", page.locator("input[data-check]").first.is_checked(),
                  page.inner_text("[data-ck-count]"))

            # 저장(북마크) → 랜딩 목록
            page.click('[data-action="bookmark"]')
            page.wait_for_timeout(120)
            check("bookmark button state", page.get_attribute('[data-action="bookmark"]', "aria-pressed") == "true",
                  page.inner_text('[data-action="bookmark"]'))
            saved_ls = json.loads(page.evaluate("localStorage.getItem('cl_saved_v1')") or "[]")
            check("bookmark stores metric snapshot", len(saved_ls) == 1 and saved_ls[0].get("snapshot", {}).get("score") == 62
                  and saved_ls[0]["snapshot"].get("weekStart") == "2026-12-20", saved_ls[:1])
            page.click('[data-action="copy-summary"]')
            page.wait_for_timeout(250)
            check("copy summary toast", page.locator("#toast").is_visible(), page.inner_text("#toast"))

            # 링크 검증 (실제 외부 사이트 확인)
            page.locator("#linkcheck").scroll_into_view_if_needed()
            page.click('[data-action="linkcheck"]')
            try:
                page.wait_for_selector(".lc-list, .lc-msg.is-error", timeout=30000)
            except Exception as e:
                pass
            lc_count = page.locator(".lc-row").count()
            lc_summary = page.inner_text("[data-linkcheck-result]")[:220].replace("\n", " · ")
            check("linkcheck returns rows", lc_count > 0, f"{lc_count} rows — {lc_summary}")
            page.locator("#linkcheck").screenshot(path=os.path.join(SHOTS, "desktop-10-linkcheck.png"))

            # 연결 다이얼로그: 잘못된 형식 → 오류 / 가짜 키 → 401 오류 처리
            desktop_console_before_connect = list(console_errors)
            page.click('[data-action="open-connect"]')
            page.wait_for_selector("#connect-dialog[open]")
            page.fill("#api-key", "not-a-key")
            page.click("#connect-submit")
            page.wait_for_timeout(150)
            check("connect dialog rejects bad format", "형식" in page.inner_text("#connect-msg"), page.inner_text("#connect-msg"))
            page.fill("#api-key", "grk_thisisnotarealkeyforerrorcheck123")
            page.click("#connect-submit")
            page.wait_for_timeout(4500)
            msg = page.inner_text("#connect-msg")
            check("connect dialog handles GenRank 401", ("거부" in msg) or ("실패" in msg) or ("확인" in msg), msg)
            page.screenshot(path=os.path.join(SHOTS, "desktop-11-connect-dialog.png"))
            page.keyboard.press("Escape")
            page.wait_for_timeout(150)

            # 다른 질문 (암호화폐 - 출처 없는 답변 있음)
            page.goto(BASE + "/q/promising-altcoins-ko", wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("crypto report score & uncited finding", "구글 AI 개요" in page.inner_text("#findings"), page.inner_text(".verdict-num"))
            page.screenshot(path=os.path.join(SHOTS, "desktop-12-report-crypto.png"), full_page=True)

            page.goto(BASE + "/q/e-commerce-platforms-easiest-beginners-launching-first-store-ko", wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("ecommerce report score", page.inner_text(".verdict-num") == "53", page.inner_text(".verdict-num") + " " + page.inner_text(".verdict-grade"))

            # 없는 질문 (체험 모드)
            page.goto(BASE + "/q/some-live-only-question-xyz", wait_until="networkidle")
            page.wait_for_timeout(300)
            check("unknown slug shows connect CTA", "체험 모드에 없는 질문" in page.inner_text("#app"), page.inner_text("h1"))

            # 랜딩으로 돌아가 저장한 질문 표시 확인
            page.goto(BASE + "/", wait_until="networkidle")
            check("saved question shown on landing", page.locator(".saved-section").count() == 1, page.locator(".saved-section .q-text").all_inner_texts())
            # 주간 변경 시뮬레이션: 저장 스냅샷을 지난 주(2026-12-13) 값으로 바꿔 랜딩·보고서의 변화 비교(diff) 확인
            page.evaluate("""() => {
              const arr = JSON.parse(localStorage.getItem('cl_saved_v1') || '[]');
              arr[0].snapshot.weekStart = '2026-12-13';
              arr[0].snapshot.score = 58; arr[0].snapshot.primaryCount = 1; arr[0].snapshot.consensusShare = 0.2;
              localStorage.setItem('cl_saved_v1', JSON.stringify(arr));
            }""")
            page.reload(wait_until="networkidle")
            check("landing saved question shows weekly diff", page.locator(".saved-section .q-diff").count() == 1 and "지난 저장 시점 대비" in page.inner_text(".saved-section .q-diff"),
                  page.inner_text(".saved-section .q-diff")[:140] if page.locator(".saved-section .q-diff").count() else "none")
            page.click(".saved-section a.q-link")
            page.wait_for_selector(".verdict-num")
            check("report shows weekly diff box", page.locator(".diff-box").count() == 1 and "주간 변화 감지" in page.inner_text(".diff-box") and "58 → 62" in page.inner_text(".diff-box"),
                  page.inner_text(".diff-box")[:150].replace("\n", " / ") if page.locator(".diff-box").count() else "none")
            page.screenshot(path=os.path.join(SHOTS, "desktop-14-weekly-diff.png"))
            page.click('[data-action="refresh-snapshot"]')
            page.wait_for_timeout(350)
            saved_after = json.loads(page.evaluate("localStorage.getItem('cl_saved_v1')") or "[]")
            check("refresh snapshot updates baseline & hides diff", page.locator(".diff-box").count() == 0
                  and saved_after[0]["snapshot"].get("weekStart") == "2026-12-20" and saved_after[0]["snapshot"].get("score") == 62,
                  saved_after[0]["snapshot"].get("weekStart"))
            page.goto(BASE + "/", wait_until="networkidle")
            check("landing saved diff cleared after refresh", page.locator(".saved-section .q-diff").count() == 0)
            # 첫 화면 질문 행의 '저장하고 매주 추적' → 내 기준점 스냅샷으로 저장
            page.locator('[data-action="save-row"][data-slug="e-commerce-platforms-easiest-beginners-launching-first-store-ko"]').click()
            page.wait_for_timeout(400)
            saved_ls2 = json.loads(page.evaluate("localStorage.getItem('cl_saved_v1')") or "[]")
            check("landing '저장하고 매주 추적' saves baseline snapshot & updates saved list",
                  len(saved_ls2) == 2 and saved_ls2[0]["slug"] == "e-commerce-platforms-easiest-beginners-launching-first-store-ko"
                  and saved_ls2[0]["snapshot"].get("score") == 53 and saved_ls2[0]["snapshot"].get("gapCount") == 3
                  and page.locator(".saved-section .q-row").count() == 2,
                  [s.get("slug") for s in saved_ls2])
            check("landing shows '발행 완료 · 다음 주 추적' section with .ics button & published row state",
                  page.locator(".published-section [data-published-row]").count() == 1
                  and "발행 완료 · 다음 주 월요일 인용 반영 추적" in page.inner_text(".published-section")
                  and "2026-12-28(월)" in page.inner_text(".published-section")
                  and page.locator(".published-section [data-action='download-ics']").count() == 1
                  and page.locator("[data-demo-row] .q-pub-btn.is-on").count() == 1,
                  page.inner_text(".published-section")[:200].replace("\n", " / "))
            page.locator(".published-section").screenshot(path=os.path.join(SHOTS, "desktop-24-published-section.png"))

            # 콘솔/페이지 오류
            check("desktop: no page errors", len(page_errors) == 0, page_errors)
            check("desktop: no console errors (before intentional 401 test)", len(desktop_console_before_connect) == 0, desktop_console_before_connect)
            check("desktop: no failed requests", len(failed_reqs) == 0, failed_reqs)
            ctx.close()

            # ══ 모바일 390×844 ═══════════════════════════════════════════
            mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="ko-KR", is_mobile=True, has_touch=True)
            mp = mctx.new_page()
            m_err, m_console, m_failed = [], [], []
            mp.on("pageerror", lambda e: m_err.append(str(e)))
            mp.on("console", lambda m: m_console.append(m.text) if m.type == "error" else None)
            mp.on("requestfailed", lambda r: m_failed.append(r.url))

            mp.goto(BASE + "/", wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-01-landing.png"), full_page=True)
            check("mobile landing no horizontal overflow", mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
                  mp.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
            check("mobile landing shows opportunity callout & tracking buttons",
                  mp.locator(".opp-callout[data-opp-callout]").count() == 1 and mp.locator("[data-demo-row] .q-pub-btn").count() == 3
                  and mp.locator("[data-demo-row] .q-data-row a.data-genrank-link").count() == 6)
            mp.tap("a.q-link[data-slug='dental-network-brands-affordable']")
            mp.wait_for_selector(".verdict-num")
            mp.wait_for_timeout(400)
            mp.screenshot(path=os.path.join(SHOTS, "mobile-02-report-top.png"))
            mp.screenshot(path=os.path.join(SHOTS, "mobile-03-report-full.png"), full_page=True)
            check("mobile report no horizontal overflow", mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
                  mp.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
            # 모델 행 펼치기
            mp.locator(".model-row").first.locator("summary").tap()
            mp.wait_for_timeout(300)
            mp.locator(".model-row").first.scroll_into_view_if_needed()
            mp.screenshot(path=os.path.join(SHOTS, "mobile-04-map-open.png"))
            # 매트릭스 가로 스크롤 가능 & 페이지 넘침 없음
            mw = mp.evaluate("(() => { const w = document.querySelector('.matrix-wrap'); return {sw: w.scrollWidth, cw: w.clientWidth}; })()")
            check("mobile matrix scrolls inside wrapper", mw["sw"] > mw["cw"], mw)
            mp.locator("#coverage").scroll_into_view_if_needed()
            mp.screenshot(path=os.path.join(SHOTS, "mobile-05-coverage.png"))
            mp.locator("#types").scroll_into_view_if_needed()
            mp.screenshot(path=os.path.join(SHOTS, "mobile-06-types.png"))
            mp.locator("#checklist").scroll_into_view_if_needed()
            mp.screenshot(path=os.path.join(SHOTS, "mobile-07-checklist.png"))
            mp.locator("#opportunity").scroll_into_view_if_needed()
            mp.wait_for_timeout(150)
            mp.screenshot(path=os.path.join(SHOTS, "mobile-08-gap.png"))
            check("mobile opportunity section & prescriptions rendered", mp.locator("#opportunity .rx-card").count() == 3 and mp.locator("#opportunity .next-actions .na-card").count() == 4
                  and mp.locator("#opportunity [data-audit-panel][data-audit-status='ok']").count() == 1)
            mp.locator("#kit").scroll_into_view_if_needed()
            mp.wait_for_timeout(150)
            mp.screenshot(path=os.path.join(SHOTS, "mobile-09-kit.png"))
            check("mobile publishing kit rendered & no horizontal overflow", mp.locator("#kit [data-kit-card]").count() == 4
                  and mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
            mp.locator("#track").scroll_into_view_if_needed()
            mp.wait_for_timeout(150)
            mp.screenshot(path=os.path.join(SHOTS, "mobile-10-track.png"))
            check("mobile tracking panel rendered & no horizontal overflow", mp.locator("[data-track-panel]").count() == 1
                  and mp.locator("[data-track-panel] [data-action='mark-published']").count() == 1
                  and mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
            check("mobile: no page errors", len(m_err) == 0, m_err)
            check("mobile: no console errors", len(m_console) == 0, m_console)
            check("mobile: no failed requests", len(m_failed) == 0, m_failed)
            mctx.close()

            # ══ file:// 체험 모드 ════════════════════════════════════════
            fctx = browser.new_context(viewport={"width": 1280, "height": 860}, locale="ko-KR")
            fp = fctx.new_page()
            f_err, f_console = [], []
            fp.on("pageerror", lambda e: f_err.append(str(e)))
            fp.on("console", lambda m: f_console.append(m.text) if m.type == "error" else None)
            fp.goto("file://" + os.path.join(ROOT, "index.html"), wait_until="load")
            fp.wait_for_selector(".hero h1")
            check("file:// landing renders demo", fp.locator("[data-demo-row]").count() == 3, fp.locator("[data-demo-row]").count())
            fp.click("a.q-link[data-slug='promising-altcoins-ko']")
            fp.wait_for_selector(".verdict-num")
            check("file:// hash route opens report", "#/q/promising-altcoins-ko" in fp.url and fp.inner_text(".verdict-num") == "73", fp.url)
            check("file:// report renders audit snapshot & publishing kit", fp.locator("#kit [data-kit-card]").count() == 4 and fp.locator("#opportunity [data-audit-panel][data-audit-status='ok']").count() == 1)
            fp.screenshot(path=os.path.join(SHOTS, "file-demo-report.png"))
            fp.click('[data-action="open-connect"]')
            fp.wait_for_selector("#connect-dialog[open]")
            check("file:// connect dialog explains server needed", "server.js" in fp.inner_text("#connect-msg"), fp.inner_text("#connect-msg"))
            check("file://: no page errors", len(f_err) == 0, f_err)
            fctx.close()

            # ══ 실시간(API 연결) 흐름 — 모의 GenRank 업스트림 ═════════════
            mock, mock_state = start_mock_genrank()
            live_env = dict(os.environ, PORT=str(PORT_LIVE), GENRANK_API_BASE=f"http://127.0.0.1:{MOCK_PORT}/api/v2")
            live_env.pop("GENRANK_API_KEY", None)
            srv_live = subprocess.Popen([NODE, "server.js"], cwd=ROOT, env=live_env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            try:
                for _ in range(40):
                    time.sleep(0.25)
                    try:
                        with urllib.request.urlopen(BASE_LIVE + "/api/status", timeout=1) as r:
                            if r.status == 200:
                                break
                    except Exception:
                        pass
                lctx = browser.new_context(viewport={"width": 1280, "height": 900}, locale="ko-KR")
                lp = lctx.new_page()
                l_err, l_console = [], []
                lp.on("pageerror", lambda e: l_err.append(str(e)))
                lp.on("console", lambda m: l_console.append(m.text) if m.type == "error" else None)
                lp.goto(BASE_LIVE + "/", wait_until="networkidle")
                lp.click('[data-action="open-connect"]')
                lp.wait_for_selector("#connect-dialog[open]")
                lp.fill("#api-key", TEST_KEY)
                lp.click("#connect-submit")
                lp.wait_for_function("window.CitationLens.getState().connected === true", timeout=8000)
                lp.wait_for_timeout(900)
                st_live = lp.evaluate("window.CitationLens.getState()")
                check("live: connect via mock GenRank validates key", st_live.get("connected") and st_live.get("keySource") == "memory", st_live)
                check("live: key not present in page HTML", TEST_KEY not in lp.content())
                ls_dump = lp.evaluate("JSON.stringify(Object.entries(localStorage))") or ""
                check("live: key not stored in localStorage", TEST_KEY not in ls_dump, ls_dump[:120])
                check("live: topbar shows connected", "GenRank API 연결됨" in lp.inner_text("[data-mode-label]"))
                # 첫 화면: API 연결 시 실응답 질문을 우선 불러온다
                lp.wait_for_selector("[data-featured-list] .q-badge-live", timeout=10000)
                feat_state = lp.evaluate("window.CitationLens.getState().featured")
                check("live: landing loads real API featured questions first", feat_state.get("status") in ("ok", "partial") and feat_state.get("count") == 3, feat_state)
                check("live: landing featured rows show live badge & finding", lp.locator("[data-featured-list] .q-badge-live").count() == 3 and lp.locator("[data-featured-list] .q-finding").count() == 3,
                      lp.locator("[data-featured-list] .q-badge-live").count())
                check("live: landing status says GenRank API 실응답", "GenRank API 실응답" in lp.inner_text("[data-featured-status]"), lp.inner_text("[data-featured-status]")[:100])
                row0_text = lp.locator("[data-featured-list] li").first.inner_text()
                check("live: featured row shows resolved category name & week", "치과" in row0_text and "측정 주 2026-12-13" in row0_text, row0_text[:120].replace("\n", " / "))
                lp.screenshot(path=os.path.join(SHOTS, "desktop-15-live-landing.png"), full_page=False)
                check("live: featured rows show '공략 가능 빈틈' badge & kit link", lp.locator("[data-featured-list] .q-opp").count() == 3 and "공략 가능 빈틈" in lp.inner_text("[data-featured-list] .q-opp")
                      and lp.locator("[data-featured-list] .q-kit-link").count() == 3,
                      lp.inner_text("[data-featured-list] .q-opp")[:160])
                check("live: featured rows show prev-week preview fetched with ?week=", lp.locator("[data-featured-list] .q-week").count() == 3
                      and "전주(2026-12-06)" in lp.inner_text("[data-featured-list] .q-week"),
                      lp.inner_text("[data-featured-list] .q-week")[:180])
                # 새 측정 주 확인: 같은 주면 최신 안내, 새 주면 갱신 (/runs?language=ko)
                lp.locator('[data-action="check-new-week"]').first.click()
                lp.wait_for_timeout(900)
                check("live: check-new-week (same week) says already latest", "최신 측정 주" in lp.inner_text("#toast"), lp.inner_text("#toast"))
                mock_state["latest_week"] = "2026-12-20"; mock_state["cur_week"] = "2026-12-20"
                lp.locator('[data-action="check-new-week"]').first.click()
                lp.wait_for_function("window.CitationLens.getState().featured && window.CitationLens.getState().featured.weekStart === '2026-12-20'", timeout=15000)
                lp.wait_for_timeout(700)
                st_nw = lp.evaluate("window.CitationLens.getState().featured")
                check("live: check-new-week refreshes featured to new week", st_nw.get("weekStart") == "2026-12-20" and "2026-12-20" in lp.inner_text("[data-featured-status]"), st_nw)
                check("live: after new week, prev-week preview uses old week (2026-12-13)", lp.locator("[data-featured-list] .q-week").count() == 3
                      and "전주(2026-12-13)" in lp.inner_text("[data-featured-list] .q-week"), lp.inner_text("[data-featured-list] .q-week")[:180])
                lp.screenshot(path=os.path.join(SHOTS, "desktop-18-live-new-week.png"), full_page=False)
                # 실시간 검색 → 카테고리 → 질문 → 보고서
                lp.fill("#q", "치과")
                lp.press("#q", "Enter")
                lp.wait_for_selector("[data-live-cat]", timeout=8000)
                check("live: category search lists category", "치과" in lp.inner_text("[data-live-results]"), lp.inner_text("[data-live-results]")[:120])
                lp.click('[data-live-cat="services-health-dental"]')
                lp.wait_for_selector("[data-live-slug]", timeout=8000)
                check("live: category questions listed", lp.locator("[data-live-slug]").count() == 2, lp.locator("[data-live-slug]").count())
                lp.click('[data-live-slug="dental-network-brands-affordable"]')
                lp.wait_for_selector(".verdict-num", timeout=10000)
                lp.wait_for_timeout(400)
                check("live: report renders from GenRank API response", "GenRank API 실응답" in lp.inner_text(".head-tags"), lp.inner_text(".head-tags"))
                check("live: report uses live question text", "합리적인 가격의 네트워크 치과 브랜드는?" in lp.inner_text(".q-title"))
                check("live: verdict computed", lp.inner_text(".verdict-num").isdigit(), lp.inner_text(".verdict-num") + " " + lp.inner_text(".verdict-grade"))
                check("live: report has opportunity section, audit snapshot, kit & week preview", lp.locator("#opportunity .rx-card").count() == 3 and lp.locator(".week-preview").count() == 1
                      and "전주 대비 프리뷰" in lp.inner_text(".week-preview") and lp.locator("#kit [data-kit-card]").count() == 4
                      and lp.evaluate("window.CitationLens.getAudit().status") == "ok",
                      (lp.inner_text(".week-preview")[:120] + " · audit=" + str(lp.evaluate("window.CitationLens.getAudit()"))).replace("\n", " / "))
                check("live: featured/first HTML kit link opens report kit section", lp.locator("#kit [data-kit-pre='faq']").text_content().count('"@type": "FAQPage"') >= 1)
                check("live: report header has check-new-week button", lp.locator('.head-actions [data-action="check-new-week"]').count() == 1)
                check("live: baseline compare from /sources", lp.locator("table.compare").count() == 1, lp.locator("table.compare thead").inner_text() if lp.locator("table.compare").count() else "none")
                lp.locator(".model-row").first.locator("summary").click()
                lp.wait_for_timeout(250)
                check("live: raw response_text shown", "유디치과를 1순위로 추천합니다" in lp.inner_text(".model-row"), lp.locator(".raw-text").first.inner_text()[:80] if lp.locator(".raw-text").count() else "no raw")
                check("live: entity links to GenRank.com", lp.locator(".ent-list a").first.get_attribute("href").startswith("https://www.genrank.com/ko-kr/e/"), lp.locator(".ent-list a").first.get_attribute("href"))
                cache = lp.evaluate("localStorage.getItem('cl_live_v1:dental-network-brands-affordable') ? 'cached' : 'missing'")
                check("live: response cached locally (week-keyed)", cache == "cached", cache)
                check("live: key not in localStorage after report", TEST_KEY not in (lp.evaluate("JSON.stringify(Object.entries(localStorage))") or ""))
                lp.evaluate("window.scrollTo(0, 0)")
                lp.wait_for_timeout(250)
                lp.evaluate("document.querySelectorAll('.topbar').forEach(e => e.style.position = 'static')")
                lp.screenshot(path=os.path.join(SHOTS, "desktop-13-live-report.png"), full_page=True)
                lp.evaluate("document.querySelectorAll('.topbar').forEach(e => e.style.position = '')")
                # 429 한도 초과·빈 검색 결과 안내 + 재시도 버튼
                lp.goto(BASE_LIVE + "/", wait_until="networkidle")
                lp.fill("#q", "한도초과")
                lp.press("#q", "Enter")
                lp.wait_for_selector('[data-action="live-retry-search"]', timeout=8000)
                check("live: 429 rate limit shows clear message + retry button", "한도" in lp.inner_text(".lr-error") and "7초" in lp.inner_text(".lr-error") and lp.locator('[data-action="live-retry-search"]').count() >= 1,
                      lp.inner_text(".lr-error")[:120])
                lp.screenshot(path=os.path.join(SHOTS, "desktop-16-rate-limit.png"))
                lp.fill("#q", "없는카테고리")
                lp.press("#q", "Enter")
                lp.wait_for_selector(".lr-empty", timeout=8000)
                check("live: empty search result shows guidance + retry", "찾지 못했습니다" in lp.inner_text(".lr-empty") and lp.locator('[data-action="live-retry-search"]').count() >= 1,
                      lp.inner_text(".lr-empty")[:110])
                # 재시도 버튼으로 다시 검색하면 결과가 나온다
                lp.fill("#q", "치과")
                lp.press("#q", "Enter")
                lp.wait_for_selector("[data-live-cat]", timeout=8000)
                check("live: retry after error recovers", lp.locator("[data-live-cat]").count() >= 1)
                # 상태별 오류 UI: 502 / 503 / 시간 초과 — 각각 코드·안내문·재시도 버튼
                lp.fill("#q", "서버오류")
                lp.press("#q", "Enter")
                lp.wait_for_selector('[data-error-code="UPSTREAM_ERROR"]', timeout=8000)
                check("live: 502 upstream error shows state title, message & retry",
                      "502" in lp.inner_text('[data-error-code="UPSTREAM_ERROR"]') and "연결하지 못했습니다" in lp.inner_text('[data-error-code="UPSTREAM_ERROR"]')
                      and lp.locator('[data-action="live-retry-search"]').count() >= 1,
                      lp.inner_text('[data-error-code="UPSTREAM_ERROR"]')[:150].replace("\n", " / "))
                lp.fill("#q", "인덱스오류")
                lp.press("#q", "Enter")
                lp.wait_for_selector('[data-error-code="UNAVAILABLE"]', timeout=8000)
                check("live: 503 index unavailable shows state message & retry",
                      "503" in lp.inner_text('[data-error-code="UNAVAILABLE"]') and lp.locator('[data-action="live-retry-search"]').count() >= 1,
                      lp.inner_text('[data-error-code="UNAVAILABLE"]')[:140].replace("\n", " / "))
                lp.fill("#q", "타임아웃")
                lp.press("#q", "Enter")
                lp.wait_for_selector('[data-error-code="TIMEOUT"]', timeout=25000)
                check("live: timeout state shows guidance & retry",
                      "시간 초과" in lp.inner_text('[data-error-code="TIMEOUT"]') and lp.locator('[data-action="live-retry-search"]').count() >= 1,
                      lp.inner_text('[data-error-code="TIMEOUT"]')[:150].replace("\n", " / "))
                lp.screenshot(path=os.path.join(SHOTS, "desktop-19-timeout-state.png"))
                # 연결 해제
                lp.click('[data-action="open-connect"]')
                lp.wait_for_selector("#connect-dialog[open]")
                lp.click('[data-action="disconnect-key"]')
                lp.wait_for_function("window.CitationLens.getState().connected === false", timeout=5000)
                check("live: disconnect clears runtime key", lp.evaluate("window.CitationLens.getState().connected") is False)
                st2, b2 = http_json("/api/status")  # main server (no key) unaffected
                live_status = json.loads(urllib.request.urlopen(BASE_LIVE + "/api/status", timeout=5).read().decode())
                check("live: /api/status reports disconnected after delete", live_status.get("connected") is False, live_status)
                check("live: no page errors", len(l_err) == 0, l_err)
                lctx.close()
            finally:
                srv_live.terminate()
                try: srv_live.communicate(timeout=3)
                except Exception: pass
                mock.shutdown()

            browser.close()

        # ── SSR HTML 확인 (검색 노출) ────────────────────────────────────
        html = urllib.request.urlopen(BASE + "/q/dental-network-brands-affordable", timeout=10).read().decode("utf-8")
        check("SSR report: title in first HTML", "<title>합리적인 가격의 네트워크 치과 브랜드는? — Citation Lens</title>" in html)
        check("SSR report: content in first HTML", ("렌즈가 찾은 것" in html) and ("verdict-num" in html) and ("유디치과" in html))
        check("SSR report: og:image & twitter:image absolute /og/{slug}.svg",
              'property="og:image" content="' + BASE + '/og/dental-network-brands-affordable.svg"' in html
              and 'name="twitter:image" content="' + BASE + '/og/dental-network-brands-affordable.svg"' in html)
        check("SSR report: base href for relative assets", '<base href="/">' in html)
        land = urllib.request.urlopen(BASE + "/", timeout=10).read().decode("utf-8")
        check("SSR landing: sample questions in first HTML", "합리적인 가격의 네트워크 치과 브랜드는?" in land and "초보자가 온라인 스토어" in land)
        check("SSR landing: who-when + one-line finding + opportunity badge + kit link + GenRank links", ("who-when" in land) and ("q-finding" in land) and ("q-links" in land) and ("data-featured-status" in land)
              and ("q-opp" in land) and ("공략 가능 빈틈" in land) and ("발행 키트 바로 열기" in land) and ("q-kit-link" in land))
        check("SSR landing: GenRank question URL & links next to each question in first HTML", land.count("https://www.genrank.com/ko-kr/q/") >= 6 and "data-genrank-url" in land, land.count("https://www.genrank.com/ko-kr/q/"))
        check("SSR report: opportunity section, prescriptions, week preview in first HTML", 'id="opportunity"' in html and "발행 기회" in html and "rx-card" in html and "week-preview" in html and "전주 대비 프리뷰" in html)
        check("SSR report: audit snapshot, opportunity & publishing kit in first HTML", 'data-audit-panel' in html and 'data-audit-status="ok"' in html and "공략 가능 빈틈" in html
              and 'data-kit-root' in html and "FAQPage" in html and "mainEntity" in html and "1차 근거 발행 키트" in html and "팩트시트" in html and "편집자·팀 전달용 실행 체크리스트" in html and "언론 보도나 보도자료" in html,
              html.count("FAQPage"))
        check("SSR report: concrete opportunity callout + GenRank links beside numbers + tracking panel in first HTML",
              'class="opp-callout"' in html and "8곳 중 7곳(87.5%)" in html and "FAQPage JSON-LD 미보유" in html and "즉시 상위권 공략 가능" in html
              and html.count('class="data-genrank-link"') >= 12 and 'data-track-panel' in html
              and "발행 완료 체크 → 다음 주 월요일 인용 반영 추적" in html and "2026-12-28(월)" in html, html.count('class="data-genrank-link"'))
        check("SSR landing: concrete opportunity callout + data links beside numbers in first HTML",
              'class="opp-callout opp-callout-hero"' in land and "24곳 중 21곳(87.5%)" in land and "즉시 상위권 공략 가능" in land
              and land.count('class="data-genrank-link"') >= 6 and "GenRank 질문 원문" in land and "발행 완료 · 다음 주 추적" in land,
              land.count('class="data-genrank-link"'))
        check("SSR landing v1.5: search before who-when, revisit bar + D-day, weighted citation insight in first HTML",
              land.find('data-form="search"') < land.find('class="who-when"') and 'data-revisit-bar' in land and 'data-revisit-dday' in land
              and "2026-12-28(월) 09:00 KST" in land and "상위 인용에 걸린 인용 35건 중" in land and "JSON-LD 자체가 없는 원문 20건(57%)" in land
              and 'href="/states"' in land and 'href="/design"' in land,
              (land.find('data-form="search"'), land.find('class="who-when"')))
        check("SSR report v1.5: evidence card + 7-column audit table + kit 04 publish-ready HTML in first HTML",
              'data-evidence-card' in html and "열어 본 상위 인용 7곳에 걸린 인용" in html and "2건(17%)" in html and "5건(42%)" in html
              and "같은 H1 문구를 중복 게시한 원문 2곳" in html
              and html.count('<th scope="col">') >= 7 and '질문형 제목' in html and 'data-audit-qh=' in html
              and 'data-kit-card="html"' in html and "citation-lens-publish-block-" in html)
        states_html = urllib.request.urlopen(BASE + "/states", timeout=10).read().decode("utf-8")
        check("/states: slow·empty·timeout·429·502·503·search-empty·audit-failed previews with data-error-code & retry",
              'data-state-demo="slow"' in states_html and 'loading-slow' in states_html
              and all(('data-error-code="%s"' % c) in states_html for c in ["EMPTY", "TIMEOUT", "RATE_LIMITED", "UPSTREAM_ERROR", "UNAVAILABLE", "AUDIT_FAILED"])
              and 'lr-empty' in states_html and states_html.count('다시 시도') >= 4 and 'data-state-demo="search-empty"' in states_html)
        design_html = urllib.request.urlopen(BASE + "/design", timeout=10).read().decode("utf-8")
        check("/design: color tokens #F2EEE5·#191C1D·#C94A26, WCAG contrast, breakpoints, AI-design checklist",
              all(x in design_html for x in ["#F2EEE5", "#191C1D", "#C94A26", "14.80:1", "1020px", "640px", "흔한 AI 디자인 체크리스트", "그라데이션", "0건"])
              and 'style="background:#F2EEE5' in design_html)
        css = open(os.path.join(ROOT, "style.css"), encoding="utf-8").read()
        check("style.css: no gradients, no backdrop-filter, no left accent-bar cards, radius only 2px/pill",
              css.count("gradient") == 0 and css.count("backdrop-filter") == 0
              and not re.search(r"border-left:\s*[3-9]px solid var\(--(accent|t-public)", css)
              and "border-radius: 2px" in css and css.count("border-radius") <= 14,
              (css.count("gradient"), css.count("border-radius")))
        fallback_html = urllib.request.urlopen(BASE + "/q/some-live-only-question-xyz", timeout=10).read().decode("utf-8")
        check("SSR: 404 fallback report links GenRank question page & uses /og/{slug}.svg",
              "https://www.genrank.com/ko-kr/q/" in fallback_html
              and 'property="og:image" content="' + BASE + '/og/some-live-only-question-xyz.svg"' in fallback_html)
        readme = open(os.path.join(ROOT, "README.md"), encoding="utf-8").read()
        qs_idx = readme.find("## Quick Start")
        api_idx = readme.find("/api/v2/categories")
        check("README: GenRank API v2 실제 요청 경로 5개 표가 Quick Start 바로 아래에 있음",
              qs_idx >= 0 and api_idx > qs_idx and (api_idx - qs_idx) < 5000
              and "/api/v2/categories/{key}/questions" in readme and "/api/v2/questions/{slug}/results" in readme
              and "/api/v2/runs" in readme and "/api/v2/sources" in readme
              and "파라미터" in readme[api_idx - 1500:api_idx + 3000])
        check("README: 데스크톱(1280px) & 모바일(390×844) ASCII 텍스트 와이어프레임과 CSS 레이아웃 규칙 수록",
              "ASCII" in readme and "1280" in readme and "390×844" in readme and "┌" in readme and "└" in readme
              and "와이어프레임" in readme and "@media (max-width" in readme and "#F2EEE5" in readme and "WCAG" in readme)
        check("README: v1.5 sections (first-screen restructure, evidence card, /states, /design, publish HTML kit)",
              "v1.5" in readme and "원문 구조 실증" in readme and "/states" in readme and "/design" in readme
              and "그라데이션 0" in readme and "게시용 HTML 블록" in readme and "재방문 배너" in readme)
        idx = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
        check("index.html embeds initial question data with GenRank links beside each question", 'id="initial-questions-json"' in idx and idx.count("https://www.genrank.com/ko-kr/q/") >= 6)
        src_all = open(os.path.join(ROOT, "app.js"), encoding="utf-8").read() + open(os.path.join(ROOT, "lens-core.js"), encoding="utf-8").read() + open(os.path.join(ROOT, "server.js"), encoding="utf-8").read() + idx
        check("code & page have no consensus/AI-comparison framing", all(w not in src_all for w in ["합의", "consensus", "고립 AI", "편향", "편중", "자카드", "교차 인용", "AI 간 비교"]))
        sm = urllib.request.urlopen(BASE + "/sitemap.xml", timeout=10).read().decode("utf-8")
        check("sitemap lists question pages", "/q/promising-altcoins-ko" in sm and "/q/dental-network-brands-affordable" in sm)

    finally:
        srv.terminate()
        try:
            out = srv.communicate(timeout=3)[0]
        except Exception:
            out = ""
        print("--- server log tail ---")
        print(out[-500:])

    passed = sum(1 for r in results if r["ok"])
    print(f"\n=== {passed}/{len(results)} checks passed ===")
    with open(os.path.join(ROOT, "docs", "verify-result.json"), "w", encoding="utf-8") as f:
        json.dump({"passed": passed, "total": len(results), "results": results}, f, ensure_ascii=False, indent=2)
    return 0 if passed == len(results) else 1

if __name__ == "__main__":
    sys.exit(main())
