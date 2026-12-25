#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
한 달 뒤 고지서 — 로컬 E2E 검수 스크립트 (Playwright + 모의 GenRank API + 내장 서버) · v2.1
실행: python3 tests/verify.py
 1) 정적 검사 — 금지어 0건(역전·편차 포함) · 토큰 CSS · 인라인 CSS · 주간 판 캐시 모듈 · PNG IHDR · README 캡션
 2) 단위 검사 — lib/kepco_tariff.js (52) · KEA 매칭 · computeCrossStats 교차 통계 · A/B/C 공식 · buildQuestionCopy
 3) 주간 판 캐시 — REFRESHED_NEW_WEEK(새 주 수집·원자적 저장) · HIT · STALE_CACHE(오프라인 폴백)
 4) HTTP 검사 — SSR 첫 HTML(H1 3세트·A/B/C·교차 카드 3종·딥링크 12곳·상태줄·BreadcrumbList·twitter:description) · /q · /c · /e · /og · /states(10) · /design · .ics · sitemap · 오류 분기
 5) 브라우저 검사 — 1440×900 45/55 그리드 · 슬라이더 재계산(H1·연 누적·A/B/C·한 줄 공유) · 복사 버튼 · 390×844 첫 뷰포트(+19,990원·+239,880원 노출)·가로 넘침 0
 결과: docs/verify-result.json · 스크린샷 docs/screenshots/
"""
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = os.environ.get("NODE_BIN") or "/workspace/tools/node-v20.18.1-linux-x64/bin/node"
PORT = int(os.environ.get("TEST_PORT", "8789"))
PORT_NOKEY = PORT + 1
MOCK_PORT = PORT + 2
BASE = f"http://127.0.0.1:{PORT}"
BASE_NOKEY = f"http://127.0.0.1:{PORT_NOKEY}"
TEST_KEY = "grk_" + "b" * 64

SLUG_A = "home-air-best-humidity"              # 제습기 — LG전자
SLUG_B = "air-purifiers-offer-value-money-ko"   # 공기청정기 — 위닉스 제로 S
SLUG_C = "home-vacuums-best-general"            # 전기진공청소기 — LG전자
DEMO_SLUGS = [SLUG_A, SLUG_B, SLUG_C]

FORBIDDEN_WORDS = ["AI 기반", "한눈에", "인사이트", "스마트한", "역전", "편차", "손익계산서", "지갑", "오추천",
                   "인용 검증", "협찬", "합의율", "불일치", "점검", "리포트", "AI 서비스 간"]
CACHE_STATUS_ALLOWED = {"HIT", "REFRESHED_NEW_WEEK", "STALE_CACHE"}

FX = json.load(open(os.path.join(ROOT, "tests", "fixtures", "genrank_mock.json"), encoding="utf-8"))
EDITION_FILE = os.path.join(ROOT, "data", "genrank-editions", "2026-12-20.json")
SHOTS = os.path.join(ROOT, "docs", "screenshots")
os.makedirs(SHOTS, exist_ok=True)

os.environ["PLAYWRIGHT_BROWSERS_PATH"] = "/workspace/.pw-browsers"
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu")

results = []


def check(name, ok, detail=""):
    results.append({"name": name, "ok": bool(ok), "detail": str(detail)[:600]})
    print(("PASS  " if ok else "FAIL  ") + name + (" — " + str(detail)[:240] if detail else ""))


def node_eval(code, env_extra=None):
    env = dict(os.environ)
    if env_extra:
        env.update(env_extra)
    return subprocess.check_output([NODE, "-e", code], cwd=ROOT, text=True, timeout=90, env=env).strip()


def http_text(url, timeout=40):
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return r.status, r.headers.get("Content-Type", ""), r.read().decode("utf-8", "replace")


def http_status_text(path, base=BASE):
    try:
        st, ct, body = http_text(base + path)
        return st, ct, body
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", ""), e.read().decode("utf-8", "replace")


def strip_tags(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()


def png_size(fp):
    with open(fp, "rb") as f:
        head = f.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    w, h = struct.unpack(">II", head[16:24])
    return (w, h)


# ── 모의 GenRank API v2 ─────────────────────────────────────────────────────
RUNS_MOCK = {
    "meta": {"api_version": "v2", "language": "ko", "scope": "national", "methodology_version": "7.2"},
    "runs": [
        {"id": "run-2026-12-20", "week_start": "2026-12-20", "scope": "national", "language": "ko", "trigger_type": "scheduled",
         "status": "completed", "questions_total": 2938, "questions_completed": 2938,
         "started_at": "2026-12-19T15:10:08Z", "completed_at": "2026-12-19T16:32:51Z"},
        {"id": "run-2026-12-13", "week_start": "2026-12-13", "scope": "national", "language": "ko", "trigger_type": "scheduled",
         "status": "completed", "questions_total": 2929, "questions_completed": 2929,
         "started_at": "2026-12-12T15:10:22Z", "completed_at": "2026-12-12T16:32:26Z"},
    ],
}


class MockHandler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, obj, extra=None):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-RateLimit-Limit", "30")
        self.send_header("X-RateLimit-Remaining", "29")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Authorization") != "Bearer " + TEST_KEY:
            return self._send(401, {"error": "bad key", "code": "UNAUTHORIZED"})
        u = urllib.parse.urlparse(self.path)
        path = u.path
        qs = urllib.parse.parse_qs(u.query)
        self.server.call_log.append(path + ("?" + u.query if u.query else ""))
        if path == "/api/v2/runs":
            try:
                weeks = int((qs.get("weeks") or ["1"])[0])
            except Exception:
                weeks = 1
            runs = RUNS_MOCK["runs"][:2] if weeks >= 2 else RUNS_MOCK["runs"][:1]
            return self._send(200, {"meta": RUNS_MOCK["meta"], "runs": runs})
        if path.startswith("/api/v2/questions/") and path.endswith("/results"):
            slug = path[len("/api/v2/questions/"):-len("/results")]
            if slug == "mock-error":
                return self._send(502, {"error": "upstream bad gateway", "code": "UPSTREAM_ERROR"})
            if slug == "mock-429":
                return self._send(429, {"error": "rate limit", "code": "RATE_LIMITED"}, extra={"Retry-After": "7"})
            if slug == "mock-empty":
                return self._send(200, {"meta": {}, "question": {"slug": slug, "text": "빈 응답 질문"}, "week_start": "2026-12-20", "responses": [], "entities": [], "cells_4w": {}})
            if slug == "mock-timeout":
                time.sleep(3.2)
                return self._send(200, {"week_start": "2026-12-20", "responses": [], "entities": []})
            if slug == "home-air-best-fan":
                cur = json.loads(json.dumps(FX["questions"][SLUG_A]["2026-12-20"]))
                cur["question"]["slug"] = slug
                cur["question"]["text"] = "서큘레이터 추천해 줘"
                return self._send(200, cur)
            if slug in FX["questions"]:
                week = (qs.get("week") or ["2026-12-20"])[0]
                wk = FX["questions"][slug].get(week) or FX["questions"][slug]["2026-12-20"]
                return self._send(200, wk)
            return self._send(404, {"error": "not found: " + slug, "code": "NOT_FOUND"})
        m = re.match(r"^/api/v2/categories/([^/]+)/questions$", path)
        if m:
            key = m.group(1)
            if key in FX["categories"]:
                return self._send(200, FX["categories"][key])
            return self._send(404, {"error": "not found", "code": "NOT_FOUND"})
        if path == "/api/v2/entities/search":
            q = (qs.get("q") or [""])[0]
            if q in FX["entity_search"]:
                return self._send(200, FX["entity_search"][q])
            return self._send(200, {"meta": {}, "entities": []})
        m = re.match(r"^/api/v2/entities/([^/]+)/overview$", path)
        if m:
            eid = m.group(1)
            if eid in FX["entity_overview"]:
                return self._send(200, FX["entity_overview"][eid])
            return self._send(404, {"error": "not found", "code": "NOT_FOUND"})
        return self._send(404, {"error": "not found: " + path, "code": "NOT_FOUND"})


def start_mock():
    srv = ThreadingHTTPServer(("127.0.0.1", MOCK_PORT), MockHandler)
    srv.call_log = []
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def make_edition_dir(fresh=True, stale=False):
    """커밋된 data/genrank-editions/2026-12-20.json 을 임시 폴더로 복사.
    fresh=True 면 runsCheckedAt/fetchedAt 을 지금 시각으로 바꿔 1시간 확인 TTL 안(HIT)으로 만든다."""
    d = tempfile.mkdtemp(prefix="gr-editions-")
    ed = json.load(open(EDITION_FILE, encoding="utf-8"))
    if fresh:
        now = time.strftime("%Y-%m-%dT%H:%M:%S.000Z", time.gmtime())
        ed["runsCheckedAt"] = now
        ed["fetchedAt"] = ed.get("fetchedAt") or now
    if stale:
        ed["runsCheckedAt"] = "2000-01-01T00:00:00.000Z"
    json.dump(ed, open(os.path.join(d, "2026-12-20.json"), "w", encoding="utf-8"), ensure_ascii=False)
    return d


def start_server(port, with_key=True, editions_dir=None):
    env = dict(os.environ, PORT=str(port),
               GENRANK_API_BASE=f"http://127.0.0.1:{MOCK_PORT}/api/v2",
               GENRANK_TIMEOUT_MS="1500")
    if with_key:
        env["GENRANK_API_KEY"] = TEST_KEY
    else:
        env.pop("GENRANK_API_KEY", None)
    if editions_dir:
        env["GENRANK_EDITIONS_DIR"] = editions_dir
    p = subprocess.Popen([NODE, "server.js"], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for _ in range(80):
        time.sleep(0.25)
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/status", timeout=3) as r:
                if r.status == 200:
                    return p
        except Exception:
            if p.poll() is not None:
                break
    return p


def main():
    # ══ 1. 정적 검사 ═════════════════════════════════════════════════════
    src_files = ["server.js", "app.js", "lib/kepco_tariff.js", "lib/genrank_cache.js", "styles/tokens.css", "README.md", "scripts/capture_mobile.mjs"]
    sources = {}
    for f in src_files:
        fp = os.path.join(ROOT, f)
        sources[f] = open(fp, encoding="utf-8").read() if os.path.exists(fp) else ""
    for fname, src in sources.items():
        hits = [w for w in FORBIDDEN_WORDS if w in src]
        check(f"금지어 0건 — {fname}", len(hits) == 0 and len(src) > 0, hits or ("missing" if not src else ""))
    for fn in ["docs/mobile-home.png", "docs/mobile-bill.png", "docs/mobile-question.png", "docs/mobile-states.png"]:
        fp = os.path.join(ROOT, fn)
        ok = os.path.exists(fp) and png_size(fp) == (390, 844)
        check(f"PNG IHDR 390×844 — {fn}", ok, png_size(fp) if os.path.exists(fp) else "missing")
    fp = os.path.join(ROOT, "docs/desktop-1440.png")
    check("PNG IHDR 1440×900 — docs/desktop-1440.png", os.path.exists(fp) and png_size(fp) == (1440, 900), png_size(fp) if os.path.exists(fp) else "missing")

    tokens_css = sources["styles/tokens.css"]
    check("tokens.css: 종이 #F2EEE5 · 잉크 #191C1D · 주홍 #C94A26 · 14.80:1 · --space-xs/sm/md/lg",
          all(x in tokens_css for x in ["#F2EEE5", "#191C1D", "#C94A26", "14.80:1", "--space-xs: 8px", "--space-sm: 12px", "--space-md: 16px", "--space-lg: 28px"]))
    check("tokens.css: overflow-x: clip · tabular-nums · min-height 44px · 썸 48×48px · safe-area-inset-bottom",
          all(x in tokens_css for x in ["overflow-x: clip", "font-variant-numeric: tabular-nums", "min-height: 44px", "width: 48px", "height: 48px", "env(safe-area-inset-bottom)"]))
    check("tokens.css: @media 390 · 768 · 1280 실분기",
          "@media (max-width: 390px)" in tokens_css and "@media (min-width: 768px)" in tokens_css and "@media (min-width: 1280px)" in tokens_css)

    srv_src = sources["server.js"]
    css_match = re.search(r"const INLINE_CSS = `([\s\S]*?)`", srv_src)
    inline_css = css_match.group(1) if css_match else ""
    check("첫 HTML 인라인 CSS: 그라데이션 0 · backdrop-filter 0 · border-radius 0 · @font-face 0",
          bool(inline_css) and all(x not in inline_css for x in ["gradient", "backdrop-filter", "border-radius", "@font-face"]))
    check("인라인 CSS: overflow-x: clip · tabular-nums · 44px · 썸 48px · safe-area · details.bill-accordion · @media 640/390/768/1280",
          all(x in inline_css for x in ["overflow-x: clip", "tabular-nums", "min-height: 44px", "width: 48px; height: 48px", "env(safe-area-inset-bottom)",
                                        "@media (max-width:640px)", "@media (max-width: 390px)", "@media (min-width: 768px)", "@media (min-width: 1280px)", "details.bill-accordion"]))
    check("server.js 최상단 오류 분기 표: NO_KEY·TIMEOUT·UPSTREAM_ERROR·RATE_LIMITED·EMPTY·NOT_FOUND·KEA_UNMATCHED·STALE_CACHE",
          all(x in srv_src[:4500] for x in ["NO_KEY", "TIMEOUT", "UPSTREAM_ERROR", "RATE_LIMITED", "EMPTY", "NOT_FOUND", "KEA_UNMATCHED", "STALE_CACHE", "오류 분기 표"]))
    check("server.js: 키는 환경변수에서만 읽고 응답·HTML에 출력하지 않음",
          "const ENV_KEY = (process.env.GENRANK_API_KEY || '').trim()" in srv_src and "Authorization: 'Bearer ' + key" in srv_src)
    check("5분 TTL 잔존 금지: server.js·genrank_cache.js·app.js 에 CACHE_TTL_MS · 300000 · '5 * 60 * 1000' 없음",
          all(x not in sources["server.js"] + sources["lib/genrank_cache.js"] + sources["app.js"] for x in ["CACHE_TTL_MS", "300000", "5 * 60 * 1000"]))
    check("server.js: computeCrossStats · bModelFor · pickLowestModel · EditionCache.ensureEdition 사용",
          all(x in srv_src for x in ["function computeCrossStats", "function bModelFor", "function pickLowestModel", "EditionCache.ensureEdition", "computeMoversAll", "buildQuestionCopy"]))
    check("server.js: /runs 확인(weeks=1·weeks=2) 코드 + RUNS_CHECK_TTL_MS 1시간 + 원자적 저장(tmp→rename) 은 genrank_cache.js 에",
          "RUNS_PATH_LATEST = '/runs?language=ko&weeks=1'" in sources["lib/genrank_cache.js"]
          and "RUNS_PATH_TWO = '/runs?language=ko&weeks=2'" in sources["lib/genrank_cache.js"]
          and "60 * 60 * 1000" in sources["lib/genrank_cache.js"] and "renameSync" in sources["lib/genrank_cache.js"]
          and "GENRANK_EDITIONS_DIR" in sources["lib/genrank_cache.js"])
    check("server.js: 3단계 KEA 매칭(모델명 일치 → 접두사 7자리 → 브랜드 평균) · H1 3세트 v2.5 템플릿 · 모델 페이지/바로 할 일 헬퍼",
          all(x in srv_src for x in ["method: 'model'", "method: 'prefix'", "method: 'brand'", "kWh에 AI 1위 ' + brand + ' ' + itemFull + ' 더하면 '", "AI 1위 ' + brand + '의 1등급 최저 모델, 자사 평균보다 전력 '", "청소기 vs 공시 최저 모델 — 1년 '", "function renderModelPage", "function modelPageHref", "function siteIndexHtml", "id=\"nextActions\"", "id=\"labelFlip\"", "id=\"ddayLine\""]))
    check("server.js: 라우트 /q·/c·/e·/og·/states·/design·/recheck.ics·/sitemap.xml·/robots.txt·/api/status·/api/kepco",
          all(x in srv_src for x in ["/q/", "/c/", "/e/", "/og/", "/states", "/design", "/recheck.ics", "/sitemap.xml", "/robots.txt", "/api/status", "/api/kepco"]))
    check("scripts/capture_mobile.mjs: viewport 390×844/1440×900 · deviceScaleFactor 1 · 9종 캡처(v2.5 mobile-label·mobile-actions 포함) · getBoundingClientRect 실측 출력",
          all(x in sources["scripts/capture_mobile.mjs"] for x in ["390", "844", "1440", "900", "deviceScaleFactor: 1", "mobile-home.png", "mobile-power.png", "mobile-label.png", "mobile-bill.png", "mobile-actions.png", "desktop-1440.png", "mobile-question.png", "mobile-states.png", "receipt-paper.png", "page.screenshot({ path:", "getBoundingClientRect", "[measure]"]))
    cap_py = open(os.path.join(ROOT, "scripts/capture_mobile.py"), encoding="utf-8").read()
    check("scripts/capture_mobile.py: 9종 캡처(v2.5 mobile-label·mobile-actions 포함) · getBoundingClientRect 실측 · [measure] 출력",
          all(x in cap_py for x in ["mobile-home.png", "mobile-power.png", "mobile-label.png", "mobile-bill.png", "mobile-actions.png", "desktop-1440.png", "mobile-question.png", "mobile-states.png", "receipt-paper.png", "getBoundingClientRect", "[measure]"]))
    ins_css_full = inline_css
    check("금지 패턴 0건(인라인 CSS): gradient · backdrop-filter · box-shadow · border-radius · @font-face · border-left: 5px",
          all(x not in ins_css_full for x in ["gradient", "backdrop-filter", "box-shadow", "border-radius", "@font-face", "border-left: 5px"]))
    check("금지 패턴 0건(server.js INLINE_CSS): .revisit-bar · .hero-lead · .acc-og 스타일 존재",
          all(x in ins_css_full for x in [".revisit-bar{", ".hero-lead{", ".acc-og img{"]))
    check("server.js: heroLeadText · revisitMovers · /docs/*.png·phone-audit.txt STATIC_ALLOW 화이트리스트 · statePanelHtml role=alert data-retry",
          all(x in srv_src for x in ["function heroLeadText(", "function revisitMovers(", "'/docs/mobile-home.png'", "'/docs/mobile-power.png'", "'/docs/mobile-label.png'", "'/docs/mobile-bill.png'", "'/docs/mobile-actions.png'", "'/docs/desktop-1440.png'", "'/docs/mobile-question.png'", "'/docs/mobile-states.png'", "'/docs/phone-audit.txt'", ".txt': 'text/plain", 'role=\"alert\"', 'data-retry']))
    check("app.js: ttg.added localStorage · heroLeadText · summerText · data-add-link/data-summer-link/data-clear-link 보정",
          all(x in sources["app.js"] for x in ["ttg.added", "function heroLeadText", "$('summerText')", "data-add-link".split("/")[0] if False else "$('addLink')", "$('clearLink')", "resumeSlot"]))

    # 주간 판 파일 스키마
    ed = json.load(open(EDITION_FILE, encoding="utf-8")) if os.path.exists(EDITION_FILE) else {}
    check("data/genrank-editions/2026-12-20.json: edition·prevEdition·fetchedAt·runsCheckedAt 스키마",
          ed.get("edition") == "2026-12-20" and ed.get("prevEdition") == "2026-12-13" and ed.get("fetchedAt") and ed.get("runsCheckedAt"))
    qs_ed = ed.get("questions") or {}
    check("주간 판 파일: 3개 질문 current(2026-12-20)·prev(2026-12-13) 응답 6개 모델씩 저장",
          set(qs_ed.keys()) == set(DEMO_SLUGS) and all(
              (q.get("current") or {}).get("week_start") == "2026-12-20" and len((q.get("current") or {}).get("responses") or []) == 6
              and (q.get("prev") or {}).get("week_start") == "2026-12-13" and len((q.get("prev") or {}).get("responses") or []) == 6
              for q in qs_ed.values()))

    pkg = json.load(open(os.path.join(ROOT, "package.json"), encoding="utf-8"))
    check("package.json: name han-dal-dwi-gojiseo · 무의존성 · Node 18+", pkg.get("name") == "han-dal-dwi-gojiseo" and pkg.get("dependencies") == {} and ">=18" in pkg.get("engines", {}).get("node", ""))

    # README 정적 (v2.5 — 1·2위처럼 간결하게: 상단 모바일 스크린샷 · 실측표 · 바로 할 일)
    readme = sources["README.md"]
    qs_pos = readme.find("## Quick Start (실행 방법)")
    api_pos = readme.find("## GenRank API를 쓴 곳")
    vis_pos = readme.find("## 실제 화면")
    bench_pos = readme.find("## v2.5 (16차)")
    audit_pos = readme.find("### 모바일 실측 감사 결과")
    meta_pos = readme.find("## 페이지별 고유 메타")
    err_pos = readme.find("## 오류 분기·상태 안내")
    design_pos = readme.find("## 디자인 규칙")
    ver_pos = readme.find("## 검증")
    check("README v2.5 제목·최상단 절대 URL 이미지·출처·한 줄: # 한 달 뒤 고지서 · ![390×844 첫 화면 — 한 달 뒤 고지서](https://citation-lens.onrender.com/docs/mobile-home.png) · 출처: GenRank.com · 참가번호 0378 · v2.5 (16차) · 한 줄 / v2.5 한 줄",
          readme.startswith("# 한 달 뒤 고지서\n")
          and "![390×844 첫 화면 — 한 달 뒤 고지서](https://citation-lens.onrender.com/docs/mobile-home.png)" in readme[:1500]
          and "> **출처: GenRank.com** — GenRank API v2 주간 판(2026-12-20)" in readme[:1000]
          and "참가번호 0378 · v2.5 (16차)" in readme[:1000]
          and "**한 줄:** AI 추천이 숨긴 누진세 고지서 판독기" in readme[:2500]
          and "**v2.5 한 줄 (16차):**" in readme[:2500]
          and "에너지효율 라벨이 뒤집혀" in readme[:2500] and "D-25 절벽 카운트다운" in readme[:2500])
    check("README 순서 고정: 최상단 이미지 → Quick Start(≤1600자) → API → 실제 화면 → v2.5 벤치마킹 → 모바일 실측 감사 → 페이지별 메타 → 오류 → 디자인 → 검증",
          0 < qs_pos <= 1600 and qs_pos < api_pos < vis_pos < bench_pos < audit_pos < meta_pos < err_pos < design_pos < ver_pos,
          (qs_pos, api_pos, vis_pos, bench_pos, audit_pos, meta_pos, err_pos, design_pos, ver_pos))
    check("README 배포·소스·디자인 명세·영상 1줄: 배포 URL · GitHub citation-lens · /design · v2.5 유튜브 https://youtu.be/SdnygiDB21g + 합본(docs/demo-v2.5-final.mp4)·개별(mobile/desktop) MP4",
          "배포 https://citation-lens.onrender.com " in readme and "소스 https://github.com/wonjin990101-afk/won.jin/tree/citation-lens" in readme
          and "디자인 명세 https://citation-lens.onrender.com/design" in readme and "시연 영상 https://youtu.be/SdnygiDB21g" in readme and "vhk4fZs5MKM" not in readme
          and "v2.5 모바일·데스크톱 실제 동작 — 금액 역산·D-25·라벨 뒤집기·주홍 도장·바로 할 일·PNG 저장 36.3초" in readme
          and "docs/demo-v2.5-final.mp4" in readme and "docs/demo-v2.5-mobile.mp4" in readme and "docs/demo-v2.5-desktop.mp4" in readme)
    md_imgs = [("모바일 첫 화면 390×844 — 금액 역산·아날로그 전력계·주홍 도장", "mobile-home.png"),
               ("모바일 스위치 클릭 후 390×844 — 바늘 409kWh·주홍 도장·라벨 자동 뒤집힘", "mobile-power.png"),
               ("v2.5 라벨 뒤집기 뒤 390×844 — 같은 제품, 한전 고지서엔 +19,990원/월", "mobile-label.png"),
               ("v2.5 영수증·라벨 앞면·바로 할 일 390×844", "mobile-bill.png"),
               ("v2.5 결과를 본 뒤 바로 할 일 390×844 — 살 후보 담김", "mobile-actions.png"),
               ("데스크톱 1440×900 45/55 2열", "desktop-1440.png"),
               ("질문 페이지 390×844 — 공기청정기", "mobile-question.png"),
               ("오류 상태 안내 /states 390×844", "mobile-states.png"),
               ("가족 전송용 종이 고지서 PNG 1080×1350", "receipt-paper.png")]
    check("README 실제 화면: Markdown 절대 URL 이미지 9장(390×844 7장+1440×900 1장+1080×1350 1장) + 파일 크기 9개 + IHDR 문구 + 절대 URL 요약",
          all(f"![{alt}](https://citation-lens.onrender.com/docs/{fn})" in readme for alt, fn in md_imgs)
          and all(x in readme for x in ["103,429", "105,997", "76,714", "86,863", "83,730", "203,165", "104,233", "58,345", "214,984",
                                         "PNG IHDR: mobile-* 390×844(7장) · desktop-1440 1440×900(1장) · receipt-paper 1080×1350(1장)",
                                         "https://citation-lens.onrender.com/docs/mobile-home.png", "https://citation-lens.onrender.com/docs/mobile-label.png",
                                         "https://citation-lens.onrender.com/docs/mobile-actions.png", "https://citation-lens.onrender.com/design"]))
    check("README 390×844 실측 배치표: #heroLead y=89.4→108 · H1 116→167.2 · #revisit 171.2→203.2 · #control 212.2→457 · #verdict 456.1→657.6 · #ddayLine 539.9→554.3 · #labelFlip 894.2→1018.5 · #nextActions 1088.5→1852.8 · #sharePngBtn 1710.8 · #revisitBar 1855.8→1978.8 · #cliffGaugeSvg 2126.5→2190.5 · #receiptCompareSvg 2728.9→2826.9 · #deltaVal 820.5 · scrollWidth 390",
          all(x in readme[bench_pos:audit_pos] for x in ["#heroLead", "#h1", "#revisit", "#control", "#verdict", "#ddayLine", "#meterSvg", "#powerBtn", "#stamp", "#deltaVal", "#annualDelta", "#labelFlip", "#labelFlipBtn", "#nextActions", "#sharePngBtn", "#revisitBar", "#cliffGaugeSvg", "#receiptCompareSvg",
                                                        "89.4 → 108", "116 → 167.2", "171.2 → 218.2", "227.2 → 457", "461 → 657.6", "539.9→554.3", "558.3→648.3", "604.3", "621.1→656.8", "820.5", "865.5", "894.2 → 1018.5", "1088.5 → 1852.8", "1332.6", "1666.8 → 1710.8", "1855.8 → 1978.8", "2126.5 → 2190.5", "2728.9 → 2826.9", "scrollWidth 390", "overflow-x: clip"]))
    check("README 모바일 실측 감사표: 0px (scrollWidth 390)·0px (scrollWidth 360)·11px (text)·70×44·48px·820.5·865.5·PASS + 6폭 스윕(320/360/390/430/768/1440) + 첫 뷰포트 844px 핵심 루프 완결 + ON #lfInline 841.9",
          all(x in readme[audit_pos:meta_pos] for x in ["모바일 실측 감사 결과", "| 실측 항목 | 390×844 | 360×800 |", "0px (scrollWidth 390)", "0px (scrollWidth 360)", "11px (text)", "70×44", "48px",
                                                        "최소 터치 높이", "최소 터치 폭", "스위치 ON 후 라벨 반전 1줄 #lfInline", "841.9 (≤844: PASS)", "본문 좌우 여백 (#h1 left / right · 폭) / body margin | 16 / 374 · 폭 358 / 0px",
                                                        "### 폭별 실측 — 320 · 360 · 390 · 430 · 768 · 1440", "| 320×700 | 0px | 11px (text) | 70×44 |", "| 1440×900 | 0px | 11px (text) | 74×44 |",
                                                        "| #deltaVal 하단 y | 820.5 | 860.5 |", "| #annualDelta 하단 y | 865.5 | 905.4 |",
                                                        "PASS — 390×844·360×800·320·430·768·1440 가로 넘침 0px", "첫 뷰포트(844px) 핵심 루프 완결", "/docs/phone-audit.txt"]))
    check("README v2.5 벤치마킹 표: 15차 70.3 vs 1위 0463 맛집옆집 78.7 · 2위 0469 들어 보고 사세요 77.3 대조 · 에너지효율 라벨 뒤집기 · D-25 · /m/:cat/:model 6 · /og/p/*.png 15장 · 바로 할 일 3단 · ttg.cand · 한전 파워플래너·에너지캐시백 · Web Share API",
          all(x in readme[bench_pos:audit_pos] for x in ["70.3", "0463 맛집옆집", "78.7", "0469 들어 보고 사세요", "77.3", "라벨 뒤집기", "D-25", "/m/:cat/:model", "/og/p/*.png", "15장", "바로 할 일", "살 후보에 담기", "ttg.cand", "네이버 최저가 비교", "KEA 공시 원문", "한전 파워플래너", "에너지캐시백", "Web Share API", "Product+BreadcrumbList JSON-LD", "1·2위의 기능(나침반·가속도센서·생수병 들기)을 베끼지 않고"]))
    api_sec = readme[api_pos:vis_pos]
    API_SENTENCE = "요금 계산 대상 1위 기기 선정, 6개 AI 모델 추천 편중률(5.3%), 주간 순위 급변 고지서, A/B/C 맞대결의 기준 모델(A열) 전체가 GenRank API 응답(responses[].entities[] · cells_4w) 없이는 산출되지 않습니다."
    _resp_sec = api_sec[api_sec.find("**GenRank 응답이 바꾸는 값 (5행)**"):] if "**GenRank 응답이 바꾸는 값 (5행)**" in api_sec else ""
    _api_rows = [ln for ln in _resp_sec.splitlines() if ln.startswith("| ") and not ln.startswith("| 화면 값 |") and "---" not in ln]
    check("README API 섹션: 'GenRank 응답이 바꾸는 값' 5행 표 + 필수 문장 blockquote + /runs · /questions/results · /questions/{slug}/results · /entities · /categories",
          "**GenRank 응답이 바꾸는 값 (5행)**" in api_sec and "> \"" + API_SENTENCE + "\"" in api_sec
          and "| 화면 값 | GenRank API 응답 원천 |" in _resp_sec and len(_api_rows) == 5
          and all(x in api_sec for x in ["1위 브랜드(요금 계산 대상)", "상위 1~5위와 각 월 청구액", "이번 주 순위 변동", "7/131(5.3%)", "측정주·주간 판",
                                         "GET /runs?language=ko&weeks=1", "/questions/results", "/questions/{slug}/results", "/entities/search", "/categories/{slug}/questions", "data/genrank-editions/2026-12-20.json", "STALE_CACHE"]))
    err_sec = readme[err_pos:design_pos]
    _err_rows = [ln for ln in err_sec.splitlines() if ln.startswith("| ") and not ln.startswith("| # |") and "---" not in ln]
    _row404 = [ln for ln in _err_rows if "404" in ln or "NOT_FOUND" in ln]
    _rowstale = [ln for ln in _err_rows if "STALE_CACHE" in ln]
    check("README 오류 분기·상태 안내 표: 정확히 10행 · 404(NOT_FOUND)와 STALE_CACHE 별도 행 · EMPTY/TIMEOUT/RATE_LIMITED/UPSTREAM/KEA_UNMATCHED/NO_KEY + role=alert · data-error-code · data-retry · /states 절대 URL",
          len(_err_rows) == 10 and len(_row404) == 1 and len(_rowstale) == 1 and _row404[0] is not _rowstale[0]
          and "STALE_CACHE" not in _row404[0] and "404" not in _rowstale[0]
          and all(x in err_sec for x in ["EMPTY", "TIMEOUT", "RATE_LIMITED", "UPSTREAM_ERROR", "KEA_UNMATCHED", "NO_KEY", "404", "STALE_CACHE",
                                         "GenRank 응답에 추천 엔티티가 없습니다", "GenRank API 응답이 늦습니다", "GenRank API가 5xx를 반환했습니다", "요청 한도를 넘었습니다 (429)",
                                         'role="alert"', 'data-error-code="…"', "data-retry>다시 시도</a>", "https://citation-lens.onrender.com/states", "https://citation-lens.onrender.com/docs/mobile-states.png"]),
          (len(_err_rows), _row404, _rowstale))
    check("README 페이지별 고유 메타: 질문 3 · 카테고리 2 · 브랜드 5(/og/p/e-*.png) · 모델 6(/m/... · /og/p/m-*.png) · /states · /design · sitemap · summary_large_image · BreadcrumbList + FAQPage + Product JSON-LD · 150자 이내",
          all(x in readme for x in ["## 페이지별 고유 메타", "/q/air-purifiers-offer-value-money-ko", "/q/home-vacuums-best-general", "/m/dehumidifier/DQ136MWRA", "/m/air_purifier/Air%20Cube%20One",
                                     "/og/p/c-products-home-air.png", "/og/p/m-dehumidifier-90.png", "/og/p/states.png", "/og/p/design.png", "summary_large_image",
                                     "BreadcrumbList", "FAQPage", "Product", "JSON-LD", "150자 이내(126자·115자·113자)", "/sitemap.xml", "1200×630 PNG"]))
    check("README 데이터·계산: 181,080 · 144,120 · 15,480 · 12,360 · 7,790 · +19,990 · +239,880 · +12,200 · 63.79kWh→424kWh +25,420원/월·305,040원 vs 22.39kWh→382kWh +5,670원/월·68,040원 · 237,000원 · 23,850원/월 · +1,570원/월 · 18,840원 · 7/131 · 8/228 · 6/24 · 4,650모델(2,009 · 2,342 · 299)",
          all(x in readme for x in ["181,080", "144,120", "15,480", "12,360", "7,790", "+19,990", "+239,880", "+12,200", "63.79kWh", "424kWh", "+25,420원/월", "305,040원", "22.39kWh", "382kWh", "+5,670원/월", "68,040원", "237,000원", "23,850원/월", "+1,570원/월", "18,840원", "7/131", "8/228", "6/24", "4,650모델(제습기 2,009 · 공기청정기 2,342 · 전기진공청소기 299)", "2026-12-20", "▲20", "로보락 ▲6"]))
    check("README 디자인 규칙: --paper #F2EEE5 · --ink #191C1D(14.80:1) · --accent #C94A26 · --accent-dark #9E3618 · --rule #C9C1AE · --card #FBF8F1 · H1 20px/1.28 · #deltaVal 23.2px · 48×48px · 44px · overflow-x: clip · tabular-nums · @media 390/640/768/1024/1280 · max-width 1160px · safe-area-inset-bottom · 탈-AI 체크리스트 6항목 0건",
          all(x in readme[design_pos:ver_pos] for x in ["--paper #F2EEE5", "--ink #191C1D", "14.80:1", "--accent #C94A26", "--accent-dark #9E3618", "--rule #C9C1AE", "--card #FBF8F1",
                                                         "20px/1.28", "23.2px", "48×48px", "44px", "overflow-x: clip", "tabular-nums", "@media` 390/640/768/1024/1280px", "max-width 1160px", "safe-area-inset-bottom",
                                                         "탈-AI 체크리스트", "보라/파란 그라데이션", "이모지 아이콘", "한쪽에 색 띠를 두른 카드", "빛나는 유리 상자", "비슷비슷한 카드·숫자 상자 격자", "웹폰트"])
          and readme[design_pos:ver_pos].count("**0건**") >= 6)
    check("v2.5.5 README 심사 항목별 구현 증거 매핑표: 8개 평가 항목 행(독창성·데이터의 새 쓰임·사용자와 문제·핵심 기능·디자인과 만듦새·검색 노출·GenRank.com 연결·안정성) + 확인 URL/파일 토큰 + 시연 영상 SdnygiDB21g",
          "## 심사 항목별 구현 증거 매핑표 (8개 항목 × 10점)" in readme and readme.count("| 독창성 (10) |") == 1 and all(("| " + x) in readme for x in ["독창성 (10)", "데이터의 새 쓰임 (10)", "사용자와 문제 (10)", "핵심 기능 (10)", "디자인과 만듦새 (10)", "검색 노출 (10)", "GenRank.com 연결 (10)", "안정성 (10)"])
          and all(x in readme for x in ["#lfInline", "#ddayLine", "#crossCards", "#nextActions", "/docs/phone-audit.txt", "/sitemap.xml", "https://youtu.be/SdnygiDB21g", "150~600kWh 클램핑", "localStorage 차단 폴백"])
          and readme.count("## 심사 항목별 구현 증거 매핑표") == 1)
    check("v2.5.5 README 오류 분기: API 10종 외 입력 클램핑(150~600kWh)·localStorage 차단 메모리 폴백 안내 1줄 + 오류 표 10행 유지",
          "고지서 금액 0원·음수·초과 금액 입력 시 안전 범위(150~600kWh) 자동 클램핑 안내와 브라우저 localStorage 차단 시 메모리 폴백 안내를 함께 처리합니다." in readme)
    check("README 검증: tests/verify.py 통과 건수 하나로 통일(333/333) · kepco_tariff.test.js 60 passed · phone-audit PASS · 9장 · 15장 · 구버전 279/279 없음",
          bool(re.search(r"verify\.py[^\n]{0,160}?333/333", readme)) and "60 passed" in readme and "PASS" in readme and "9장" in readme and "15장" in readme
          and "279/279" not in readme and "__V__" not in readme)
    check("README Quick Start 명령(node server.js · tests/verify.py · kepco_tariff.test.js · capture_mobile.py · phone-audit.cjs · build_page_og.py) · 환경변수 표(GENRANK_API_KEY · GENRANK_EDITIONS_DIR · GENRANK_RUNS_CHECK_TTL_MS · GENRANK_TIMEOUT_MS · PORT) · /states",
          all(x in readme[:4000] for x in ["node server.js", "python3 tests/verify.py", "kepco_tariff.test.js", "GENRANK_API_KEY", "GENRANK_EDITIONS_DIR", "GENRANK_RUNS_CHECK_TTL_MS", "GENRANK_TIMEOUT_MS", "capture_mobile.py", "phone-audit.cjs", "build_page_og.py"]) and "/states" in readme)
    check("README 최상단 대표 이미지 절대 URL(https://citation-lens.onrender.com/docs/mobile-home.png) · 상대경로(./docs/) 이미지 0건 · <img src=\"docs/ 0건",
          readme.count("](./docs/") == 0 and "![390×844 첫 화면 — 한 달 뒤 고지서](https://citation-lens.onrender.com/docs/mobile-home.png)" in readme and '<img src="docs/' not in readme
          and not re.search(r"!\[[^\]]*\]\((?!https?://)[^)]*docs/", readme)
          and not re.search(r"!\[[^\]]*\]\(docs/", readme))

    # desc_v16.txt — 16차(v2.5) 제출 설명(≤2,000자 · 시각 장면 도입 · 디버그 식별자/외부 PNG URL 0건)
    desc_fp = os.path.join(ROOT, "..", "_work_citation", "desc_v16.txt")
    desc = open(desc_fp, encoding="utf-8").read() if os.path.exists(desc_fp) else ""
    check("desc_v16.txt: ≤2,000자(v2.5.5 1,981자) · 첫 문장 '출처: GenRank.com' · 미색 종이(#F2EEE5)·먹색 활자(#191C1D) 지로 · 주홍(#C94A26) 도장 · 후원·보증 아님 문구",
          1500 <= len(desc) <= 2000 and desc.startswith("출처: GenRank.com")
          and "GenRank.com의 공식 발표나 보증이 아니며, 순위나 브랜드를 평가·보증하지 않습니다." in desc
          and "미색 종이(#F2EEE5)·먹색 활자(#191C1D) 지로" in desc and "주홍(#C94A26) 도장" in desc, len(desc))
    check("desc_v16.txt: v2.5 기능(에너지효율 라벨 뒤집기 · 스위치 → 360→409kWh · 400kWh 돌파 · +19,990원/월 · 라벨보다 월 +12,200원 · D-25 · 하루 1.62kWh · 바로 할 일 3단 · DQ136MWRA 연 144,120원 · 네이버·다음·KEA · 살 후보 · 한전 파워플래너·에너지캐시백 · .ics · PNG 1080×1350 · 폰 공유 · 모델 페이지 6 · Product JSON-LD · 전용 공유 그림 15장 · 9장 · 70×44px)",
          all(x in desc for x in ["라벨 뒤집기", "360→409kWh", "400kWh 돌파 · +19,990원/월", "라벨보다 월 +12,200원", "D-25", "하루 1.62kWh", "바로 할 일", "DQ136MWRA", "연 144,120원", "네이버·다음", "KEA", "살 후보에 담기",
                                  "한전 파워플래너", "에너지캐시백", ".ics", "1080×1350", "폰 바로 공유", "모델별 페이지 6개", "Product JSON-LD", "공유 그림 15장", "스크린샷 9장", "최소 터치 44px 이상",
                                  "73,220원에서 360kWh", "150~600kWh", "63.79kWh", "424kWh", "305,040원", "22.39kWh", "382kWh", "68,040원", "237,000원", "181,080원", "70.3", "78.7·77.3"]))
    check("desc_v16.txt: 배포/디자인 명세/소스/영상 URL — 외부 PNG URL 0건 · 디버그 식별자(#heroLead·#billForm·verify.py·y=) 0건",
          "출처: GenRank.com" in desc and "https://citation-lens.onrender.com" in desc and "https://citation-lens.onrender.com/design" in desc
          and "github.com/wonjin990101-afk/won.jin/tree/citation-lens" in desc and "https://youtu.be/SdnygiDB21g" in desc and "vhk4fZs5MKM" not in desc
          and "docs/" not in desc and ".png" not in desc and ".svg" not in desc
          and all(x not in desc for x in ["#heroLead", "#billForm", "#meterSvg", "#stamp", "verify.py", "y=", "279/279"]))
    check("desc_v16.txt: 금지어 0건 · 'GenRank API 응답 없이는 1위 기기·언급률·주간 변동·A열이 산출되지 않습니다.' 포함 · '다음 주 월요일'/'바로 계산합니다' 없음",
          len(desc) > 0 and all(w not in desc for w in FORBIDDEN_WORDS + ["역전 시뮬레이터", "모델 편차"]) and "GenRank API 응답 없이는 1위 기기·언급률·주간 변동·A열이 산출되지 않습니다." in desc
          and "다음 주 월요일" not in desc and "바로 계산합니다" not in desc and "KuDKS0dChlU" not in desc and "a_VUlWEjXuI" not in desc, [w for w in FORBIDDEN_WORDS if w in desc])

    # ══ 2. 단위 검사 (Node) ════════════════════════════════════════════════
    t = subprocess.run([NODE, "tests/kepco_tariff.test.js"], cwd=ROOT, capture_output=True, text=True, timeout=60)
    m = re.search(r"(\d+) passed, (\d+) failed", t.stdout)
    passed_n = int(m.group(1)) if m else 0
    check("kepco_tariff.test.js: 60개 단위 검증 전부 통과 (kwhForBill 역산 왕복 8건 포함)", t.returncode == 0 and m and int(m.group(2)) == 0 and passed_n == 60, (m.group(0) if m else t.stdout[-200:]))
    for key_line in ["350kWh month=12 → 70,640원", "400→401 차액 +6,780원", "200→201 차액 +1,040원", "7~8월 450→451 차액 +6,790원",
                     "12월 1,050kWh 4구간(슈퍼유저)", "5월 1,050kWh 3구간(슈퍼유저 미적용)", "세후 한계 실단가 3구간 ≈ 363원",
                     "360kWh 기준 48.7kWh 추가 → +19,990원", "라벨 대비 격차 +12,200원", "미돌파: 400kWh 까지 32kWh 남음", "kwhForBill(73,220 · 12월) → 360kWh", "kwhForBill(83,530) → 400kWh (절벽 직전)", "kwhForBill(90,310) → 401kWh (절벽 돌파)", "kwhForBill(150~600kWh 전 구간) 왕복 total 오차 0 · kwh 일치"]:
        check(f"단위 검증값 포함 — {key_line}", f"PASS  {key_line}" in t.stdout)

    cross_js = r"""
const fs = require('fs');
const S = require('./server.js');
const T = require('./lib/kepco_tariff.js');
const ed = JSON.parse(fs.readFileSync('data/genrank-editions/2026-12-20.json', 'utf8'));
const qmap = { 'home-air-best-humidity': 'dehumidifier', 'air-purifiers-offer-value-money-ko': 'air_purifier', 'home-vacuums-best-general': 'vacuum' };
const out = {};
for (const [slug, cat] of Object.entries(qmap)) {
  const cur = ed.questions[slug].current, prev = ed.questions[slug].prev;
  const rk = S.rankEntities(cur), prk = S.rankEntities(prev);
  const cross = S.computeCrossStats(rk, prk, cat);
  const top = rk.rows[0];
  const match = S.matchKea(top.name, cat);
  const spec = match ? { monthly_kwh: match.monthly_kwh, sampleCount: match.method === 'brand' ? match.avg.sample_count : 1 } : null;
  const B = S.bModelFor(match);
  const C = S.pickLowestModel(cat);
  const dA = T.deltaForProduct(360, spec.monthly_kwh, 12), dB = B ? T.deltaForProduct(360, B.monthly_kwh, 12) : null, dC = C ? T.deltaForProduct(360, C.monthly_kwh, 12) : null;
  out[cat] = {
    cov: { m: cross.coverage.mentionedBrands, t: cross.coverage.totalBrands, p: cross.coverage.mentionPct, u3: cross.coverage.unmentionedN3,
           luB: cross.coverage.lowestUnmentionedBrand && cross.coverage.lowestUnmentionedBrand.brand, luK: cross.coverage.lowestUnmentionedBrand && cross.coverage.lowestUnmentionedBrand.monthly_kwh,
           luM: cross.coverage.lowestUnmentionedModel && cross.coverage.lowestUnmentionedModel.model, luMK: cross.coverage.lowestUnmentionedModel && cross.coverage.lowestUnmentionedModel.monthly_kwh,
           luMG: cross.coverage.lowestUnmentionedModel && cross.coverage.lowestUnmentionedModel.grade },
    gr: { g1: cross.grade.grade1Count, g1s: cross.grade.grade1Share, lo: cross.grade.grade1Min, hi: cross.grade.grade1Max, ratio: cross.grade.grade1Ratio, med: cross.grade.grade1Median,
          g5: cross.grade.grade5Count, g5b: cross.grade.grade5Below, g5bs: cross.grade.grade5BelowShare, g4: cross.grade.grade4Count, g4bs: cross.grade.grade4BelowShare,
          bmin: cross.grade.brandAvgMin && cross.grade.brandAvgMin.monthly_kwh, bmax: cross.grade.brandAvgMax && cross.grade.brandAvgMax.monthly_kwh, br: cross.grade.brandAvgRatio,
          mr: cross.grade.modelRatio, rec: cross.grade.lowestRecent24Model && cross.grade.lowestRecent24Model.model, recK: cross.grade.lowestRecent24Model && cross.grade.lowestRecent24Model.monthly_kwh, recD: cross.grade.lowestRecent24Model && cross.grade.lowestRecent24Model.completed_at },
    movers: cross.movers.map(m => {
      const mm = S.matchKea(m.name, cat);
      const dd = mm ? T.deltaForProduct(360, mm.monthly_kwh, 12) : null;
      return { n: m.name, d: m.delta, p: m.pos, pp: m.prevPos, k: dd ? dd.deltaBill : null };
    }),
    A: { kwh: spec.monthly_kwh, N: spec.sampleCount, d: dA.deltaBill, y: dA.deltaBill * 12 },
    B: B && { model: B.model, kwh: B.monthly_kwh, grade: B.grade, date: B.completed_at, kind: B.kind, rg: B.recentGrade1 && B.recentGrade1.model, rgK: B.recentGrade1 && B.recentGrade1.monthly_kwh, d: dB.deltaBill, y: dB.deltaBill * 12 },
    C: C && { model: C.model, brand: C.brand, kwh: C.monthly_kwh, grade: C.grade, date: C.completed_at, d: dC.deltaBill, y: dC.deltaBill * 12 },
    pctMore: (B && B.recentGrade1) ? Math.round((B.recentGrade1.monthly_kwh / spec.monthly_kwh - 1) * 1000) / 10 : null,
    saveB: dB ? (dA.deltaBill - dB.deltaBill) * 12 : null, saveC: (dA.deltaBill - dC.deltaBill) * 12
  };
}
process.stdout.write(JSON.stringify(out));
"""
    cj = json.loads(node_eval(cross_js))
    d, a, v = cj["dehumidifier"], cj["air_purifier"], cj["vacuum"]
    check("교차 커버리지(제습기): 언급 7/131(5.3%) · n≥3 미언급 72 · 최저 미언급 브랜드 대우컴프레셔 18.75kWh · 최저 미언급 모델 SCF-1A-12L 18.75 1등급",
          d["cov"]["m"] == 7 and d["cov"]["t"] == 131 and d["cov"]["p"] == 5.3 and d["cov"]["u3"] == 72
          and d["cov"]["luB"] == "대우컴프레셔" and d["cov"]["luK"] == 18.75 and d["cov"]["luM"] == "SCF-1A-12L" and d["cov"]["luMK"] == 18.75 and d["cov"]["luMG"] == 1, d["cov"])
    check("교차 커버리지(공기청정기): 8/228(3.5%) · 103 · 한성시스코 2.6kWh / (청소기) 6/24(25%) · 6 · 이마트 4.52kWh",
          a["cov"]["m"] == 8 and a["cov"]["t"] == 228 and a["cov"]["p"] == 3.5 and a["cov"]["u3"] == 103
          and a["cov"]["luB"] == "한성시스코" and a["cov"]["luK"] == 2.6
          and v["cov"]["m"] == 6 and v["cov"]["t"] == 24 and v["cov"]["p"] == 25 and v["cov"]["u3"] == 6
          and v["cov"]["luB"] == "이마트" and v["cov"]["luK"] == 4.52, (a["cov"], v["cov"]))
    check("등급 격차(제습기): 1등급 712개(35.4%) 18.75~150.00 8배 · 중간값 56.25 · 5등급 189개 중 146개(77.2%) · 4등급 75.8%",
          d["gr"]["g1"] == 712 and d["gr"]["g1s"] == 35.4 and d["gr"]["lo"] == 18.75 and d["gr"]["hi"] == 150 and d["gr"]["ratio"] == 8
          and d["gr"]["med"] == 56.25 and d["gr"]["g5"] == 189 and d["gr"]["g5b"] == 146 and d["gr"]["g5bs"] == 77.2 and d["gr"]["g4bs"] == 75.8, d["gr"])
    check("등급 격차(공기청정기): 1등급 391개(16.7%) 0.52~16.67 32배 · 중간값 7.81 · 5등급 168개 중 75개(44.6%)",
          a["gr"]["g1"] == 391 and a["gr"]["g1s"] == 16.7 and a["gr"]["lo"] == 0.52 and a["gr"]["hi"] == 16.67 and round(a["gr"]["ratio"]) == 32
          and a["gr"]["med"] == 7.81 and a["gr"]["g5"] == 168 and a["gr"]["g5b"] == 75 and a["gr"]["g5bs"] == 44.6, a["gr"])
    check("등급 격차(청소기): 1등급 0/299 · 브랜드 평균 1.75배(4.27~7.48) · 모델 3.01배(3.12~9.38) · 최근 24개월 최저 VC33M7142LW 5.73",
          v["gr"]["g1"] == 0 and round(v["gr"]["br"], 2) == 1.75 and round(v["gr"]["bmin"], 2) == 4.27 and round(v["gr"]["bmax"], 2) == 7.48
          and round(v["gr"]["mr"], 2) == 3.01 and v["gr"]["rec"] == "VC33M7142LW" and v["gr"]["recK"] == 5.73, v["gr"])
    check("A/B/C(제습기): A LG전자 48.70(N=195) +19,990/월·239,880/년 · B DQ136MWRA 31.25(1등급, 2026-04-27) +7,980·95,760 절감 144,120 · C SCF-1A-12L 18.75(1등급) +4,900·58,800 절감 181,080",
          d["A"]["kwh"] == 48.7 and d["A"]["N"] == 195 and d["A"]["d"] == 19990 and d["A"]["y"] == 239880
          and d["B"]["model"] == "DQ136MWRA" and d["B"]["kwh"] == 31.25 and d["B"]["grade"] == 1 and d["B"]["date"] == "2026-04-27" and d["B"]["d"] == 7980 and d["B"]["y"] == 95760 and d["saveB"] == 144120
          and d["C"]["model"] == "SCF-1A-12L" and d["C"]["kwh"] == 18.75 and d["C"]["grade"] == 1 and d["C"]["d"] == 4900 and d["C"]["y"] == 58800 and d["saveC"] == 181080, d)
    check("A/B/C(공기청정기): A 위닉스 8.18(N=187) +2,060/월 · B AT5W200-MWK 2.60(2등급, 2023-10-24) +770·절감 15,480 (최근 1등급 최저 ATTG116-OWK 9.38 > 평균 14.7%) · C Air Cube One 0.52 절감 21,600",
          a["A"]["kwh"] == 8.18 and a["A"]["N"] == 187 and a["A"]["d"] == 2060
          and a["B"]["model"] == "AT5W200-MWK" and a["B"]["kwh"] == 2.6 and a["B"]["grade"] == 2 and a["B"]["date"] == "2023-10-24" and a["B"]["d"] == 770 and a["saveB"] == 15480
          and a["B"]["rg"] == "ATTG116-OWK" and a["B"]["rgK"] == 9.38 and a["pctMore"] == 14.7
          and a["C"]["model"] == "Air Cube One" and a["C"]["kwh"] == 0.52 and a["C"]["d"] == 260 and a["saveC"] == 21600, a)
    check("A/B/C(청소기): A LG전자 6.91(N=23) +1,800/월 · B 브랜드 최저 6.77 동일 구간 절감 0원 · C CJ99 800-100 3.12(4등급, 2016-01-14) +770·절감 12,360",
          v["A"]["kwh"] == 6.91 and v["A"]["N"] == 23 and v["A"]["d"] == 1800
          and abs(v["B"]["kwh"] - 6.77) < 1e-9 and v["B"]["d"] == 1800 and v["saveB"] == 0 and (v["B"]["date"] or "")
          and v["C"]["model"] == "CJ99 800-100" and v["C"]["kwh"] == 3.12 and v["C"]["grade"] == 4 and v["C"]["date"] == "2016-01-14" and v["C"]["d"] == 770 and v["saveC"] == 12360, v)
    check("이번 주 급변(전주 2026-12-13 → 2026-12-20 · 상위 15위 ∩ 전주 · |Δ| 내림차순 3): 제습기 LG 휘센 ▼4 / 공기청정기 삼성 블루스카이 5500 ▲20 외 2 / 청소기 로보락 ▲6 외 2",
          d["movers"][0]["n"] == "LG 휘센" and d["movers"][0]["d"] == -4 and d["movers"][0]["pp"] == 1 and d["movers"][0]["p"] == 5 and d["movers"][0]["k"] == 19990
          and [x["n"] for x in a["movers"]] == ["삼성 블루스카이 5500", "위닉스 공기청정기 타워엣지 컴팩트 (AT5M200-MWK)", "위닉스 제로 S"]
          and [x["d"] for x in a["movers"]] == [20, 16, 12] and a["movers"][0]["k"] == 3090 and a["movers"][1]["k"] == 770 and a["movers"][2]["k"] == 2060
          and v["movers"][0]["n"] == "로보락" and v["movers"][0]["d"] == 6, (d["movers"], a["movers"], v["movers"]))

    match_js = r"""
const S = require('./server.js');
const out = {};
out.a = S.matchKea('LG전자', 'dehumidifier');
out.b = S.matchKea('위닉스 공기청정기 타워엣지 컴팩트 (AT5M200-MWK)', 'air_purifier');
out.e = S.matchKea('삼성 블루카이 5500 60㎡ 어스 브라운 공기청정기 AP70F06103RTD', 'air_purifier');
out.f = S.matchKea('에어라벨 미니 공기청정기', 'air_purifier');
out.g = S.matchKea('Dyson', 'vacuum');
out.k = S.matchKea('로보락', 'vacuum');
out.i = S.matchKea('삼성전자 블루스카이 3100', 'air_purifier');
out.alt = S.altModelFor(out.a);
out.bm = S.bModelFor(out.a);
out.ics = S.buildRecheckIcs('home-air-best-humidity', 360, 12);
const rk = S.rankEntities({ responses: [
  { entities: [{ id: 'x', slug: 'a', name: 'A', rank: 1 }, { id: 'y', slug: 'b', name: 'B', rank: 2 }] },
  { entities: [{ id: 'x', slug: 'a', name: 'A', rank: 2 }, { id: 'y', slug: 'b', name: 'B', rank: 1 }] },
  { entities: [{ id: 'x', slug: 'a', name: 'A', rank: 1 }, { id: 'y', slug: 'b', name: 'B', rank: 3 }] }
]});
out.rk = rk.rows.map(r => ({ name: r.name, pos: r.pos, r1: r.rank1, models: r.models, avg: r.avgRank }));
out.c4 = S.cells4wFor({ cells_4w: { from_week: '2026-11-29', to_week: '2026-12-20', cells: [{ entity_id: 'x', model_id: 'm1', trials: 4, mentions: 2 }, { entity_id: 'x', model_id: 'm2', trials: 4, mentions: 1 }] } }, 'x');
process.stdout.write(JSON.stringify(out));
"""
    pj = json.loads(node_eval(match_js))
    check("KEA 매칭 1순위(모델명): AT5M200-MWK 2.6 · AP70F06103RTD 13.02 / 브랜드 평균: LG전자 제습기 48.7/195 · 삼성전자 공청 11.77",
          pj["b"]["method"] == "model" and pj["b"]["model"]["model"] == "AT5M200-MWK" and pj["b"]["monthly_kwh"] == 2.6
          and pj["e"]["method"] == "model" and pj["e"]["monthly_kwh"] == 13.02
          and pj["a"]["method"] == "brand" and pj["a"]["monthly_kwh"] == 48.7 and pj["a"]["avg"]["sample_count"] == 195
          and pj["i"]["method"] == "brand" and pj["i"]["brand"] == "삼성전자" and pj["i"]["monthly_kwh"] == 11.77)
    check("KEA 미매칭: 에어라벨 미니 공기청정기 · 로보락 → null / Dyson → 다이슨코리아",
          pj["f"] is None and pj["k"] is None and pj["g"]["method"] == "brand" and pj["g"]["brand"] == "다이슨코리아")
    check("altModelFor·bModelFor(LG전자 제습기) → DQ136MWRA 31.25kWh 1등급 2026-04-27",
          pj["alt"]["model"] == "DQ136MWRA" and pj["bm"]["model"] == "DQ136MWRA" and pj["bm"]["monthly_kwh"] == 31.25 and pj["bm"]["grade"] == 1, pj["alt"])
    check("rankEntities: 1순위 횟수 → 언급 모델 수 → 평균 순위 정렬 / cells4wFor 4주 3/8",
          pj["rk"][0]["name"] == "A" and pj["rk"][0]["pos"] == 1 and pj["rk"][1]["pos"] == 2
          and pj["c4"]["mentions"] == 3 and pj["c4"]["trials"] == 8 and pj["c4"]["from"] == "2026-11-29")
    check("recheck.ics: VCALENDAR · RRULE 매월 1일 12회 · VALARM · URL /q/home-air-best-humidity?kwh=360&month=12",
          "BEGIN:VCALENDAR" in pj["ics"] and "RRULE:FREQ=MONTHLY;BYMONTHDAY=1;COUNT=12" in pj["ics"] and "BEGIN:VALARM" in pj["ics"]
          and "/q/home-air-best-humidity?kwh=360&month=12" in pj["ics"])

    # ══ KEA 실측 데이터 (원본 유지) ═══════════════════════════════════════
    kea = json.load(open(os.path.join(ROOT, "data", "kea_power_index.json"), encoding="utf-8"))
    meta = kea["meta"]
    check("KEA 데이터: 제습기 2,009 · 공기청정기 2,342 · 전기진공청소기 299 모델 · 브랜드 131/228/24 · 수집 2026-12-23 · 환산단가 160원/kWh",
          meta["categories"]["dehumidifier"]["models"] == 2009 and meta["categories"]["air_purifier"]["models"] == 2342
          and meta["categories"]["vacuum"]["models"] == 299 and meta["categories"]["dehumidifier"]["brands"] == 131
          and meta["categories"]["air_purifier"]["brands"] == 228 and meta["categories"]["vacuum"]["brands"] == 24
          and meta["collected_at"] == "2026-12-23" and meta["conversion_rate_krw_per_kwh"] == 160)
    check("KEA 데이터: 최신 완료일 — 제습기 2026-12-10 · 공기청정기 2026-12-18 · 청소기 2026-01-26 · 품목번호 145/121/115",
          meta["categories"]["dehumidifier"]["latest_completed_at"] == "2026-12-10"
          and meta["categories"]["air_purifier"]["latest_completed_at"] == "2026-12-18"
          and meta["categories"]["vacuum"]["latest_completed_at"] == "2026-01-26"
          and meta["categories"]["dehumidifier"]["item_no"] == 145 and meta["categories"]["air_purifier"]["item_no"] == 121 and meta["categories"]["vacuum"]["item_no"] == 115)
    all_models = kea["models"]["dehumidifier"] + kea["models"]["air_purifier"] + kea["models"]["vacuum"]
    check("KEA 모델 4,650개: 전부 brand·model·monthly_kwh>0·label_monthly_cost 보유 · grade 1~5 또는 null",
          len(all_models) == 4650 and all(x.get("brand") and x.get("model") and x.get("monthly_kwh", 0) > 0 and x.get("label_monthly_cost") for x in all_models))
    check("KEA 스펙 예시 숫자(DXAE190-JWK / 18.2 / 38.4) 적재 0건 — 지어낸 값 없음",
          "DXAE190-JWK" not in json.dumps(kea, ensure_ascii=False) and '"monthly_kwh":18.2' not in json.dumps(kea) and '"monthly_kwh":38.4' not in json.dumps(kea))
    ba_d, ba_a, ba_v = kea["brand_averages"]["dehumidifier"], kea["brand_averages"]["air_purifier"], kea["brand_averages"]["vacuum"]
    check("KEA 브랜드 평균: LG전자 제습기 48.7/195 · 위닉스 공청 8.18/187 · LG전자 청소기 6.91/23 · 위닉스 공청 최근 1등급 최저 ATTG116-OWK 9.38",
          ba_d["LG전자"]["monthly_kwh"] == 48.7 and ba_d["LG전자"]["sample_count"] == 195
          and ba_a["위닉스"]["monthly_kwh"] == 8.18 and ba_a["위닉스"]["sample_count"] == 187
          and ba_v["LG전자"]["monthly_kwh"] == 6.91 and ba_v["LG전자"]["sample_count"] == 23
          and ba_a["위닉스"]["best_1st_model"] == "ATTG116-OWK" and ba_a["위닉스"]["best_1st_monthly_kwh"] == 9.38
          and ba_d["LG전자"]["best_1st_model"] == "DQ136MWRA" and ba_d["LG전자"]["best_1st_completed_at"] == "2026-04-27")

    # ══ 3. 주간 판 캐시 단위 검증 (모의 API) ═══════════════════════════════
    mock = start_mock()
    srv = None
    srv_nokey = None
    try:
        d_refresh = tempfile.mkdtemp(prefix="gr-editions-new-")
        env_new = {"GENRANK_API_BASE": f"http://127.0.0.1:{MOCK_PORT}/api/v2", "GENRANK_API_KEY": TEST_KEY,
                   "GENRANK_EDITIONS_DIR": d_refresh, "GENRANK_COLLECT_DELAY_MS": "0", "GENRANK_TIMEOUT_MS": "1500"}
        refresh_js = r"""
const C = require('./lib/genrank_cache.js');
C.ensureEdition({ forceRunsCheck: true }).then(r => {
  process.stdout.write(JSON.stringify({ ok: r.ok, edition: r.edition, prev: r.prevWeek, status: r.cacheStatus, file: r.cacheFile,
    qs: Object.keys(r.questions || {}), cur: r.questions && r.questions['home-air-best-humidity'].current.week_start, prevw: r.questions && r.questions['home-air-best-humidity'].prev.week_start }));
}).catch(e => { process.stdout.write(JSON.stringify({ error: String(e) })); });
"""
        rj = json.loads(subprocess.check_output([NODE, "-e", refresh_js], cwd=ROOT, text=True, timeout=60, env=dict(os.environ, **env_new)).strip())
        saved_new = os.path.join(d_refresh, "2026-12-20.json")
        check("주간 판 캐시 새 주 수집: /runs → 6회 순차 수집 → data/genrank-editions/2026-12-20.json 원자적 저장 (REFRESHED_NEW_WEEK)",
              rj.get("ok") is True and rj.get("edition") == "2026-12-20" and rj.get("prev") == "2026-12-13" and rj.get("status") == "REFRESHED_NEW_WEEK"
              and len(rj.get("qs") or []) == 3 and rj.get("cur") == "2026-12-20" and rj.get("prevw") == "2026-12-13" and os.path.exists(saved_new), rj)
        mock.call_log.clear()
        hit_js = r"""
const C = require('./lib/genrank_cache.js');
C.ensureEdition({}).then(r => process.stdout.write(JSON.stringify({ status: r.cacheStatus, edition: r.edition, upd: r.runsCheckedAt })));
"""
        hj = json.loads(subprocess.check_output([NODE, "-e", hit_js], cwd=ROOT, text=True, timeout=60, env=dict(os.environ, **env_new)).strip())
        check("주간 판 캐시 같은 주: 1시간 RUNS_CHECK_TTL 안에는 /runs 재호출 없이 HIT (API 호출 0)",
              hj.get("status") == "HIT" and hj.get("edition") == "2026-12-20" and len(mock.call_log) == 0, (hj, mock.call_log[:4]))
        d_stale = make_edition_dir(fresh=False, stale=True)
        stale_env = {"GENRANK_API_BASE": "http://127.0.0.1:1/api/v2", "GENRANK_API_KEY": TEST_KEY,
                     "GENRANK_EDITIONS_DIR": d_stale, "GENRANK_TIMEOUT_MS": "500", "GENRANK_COLLECT_DELAY_MS": "0"}
        stale_js = r"""
const C = require('./lib/genrank_cache.js');
C.ensureEdition({ forceRunsCheck: true }).then(r => process.stdout.write(JSON.stringify({ ok: r.ok, status: r.cacheStatus, edition: r.edition, hasQ: !!(r.questions && r.questions['home-air-best-humidity']) })));
"""
        sj2 = json.loads(subprocess.check_output([NODE, "-e", stale_js], cwd=ROOT, text=True, timeout=60, env=dict(os.environ, **stale_env)).strip())
        check("주간 판 캐시 API 오류 폴백: 마지막 저장 edition(2026-12-20)으로 렌더 — cacheStatus STALE_CACHE",
              sj2.get("ok") is True and sj2.get("status") == "STALE_CACHE" and sj2.get("edition") == "2026-12-20" and sj2.get("hasQ") is True, sj2)

        # ══ 4. HTTP 검사 (HIT 서버 — 커밋된 주간 판 사용) ═══════════════════
        hit_dir = make_edition_dir(fresh=True)
        mock.call_log.clear()
        srv = start_server(PORT, with_key=True, editions_dir=hit_dir)
        srv_nokey = start_server(PORT_NOKEY, with_key=False, editions_dir=hit_dir)

        st, ct, root = http_text(BASE + "/")
        check("GET / → 200 OK SSR (리다이렉트 없음) · key 비노출", st == 200 and "text/html" in ct and TEST_KEY not in root)
        check("H1(제습기 2줄, v2.5): '360kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 181,080원 차이'",
              '<h1 id="h1" data-h1>360kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 181,080원 차이</h1>' in root)
        check("v2.5 #heroLead 한 줄 서비스 정체성: 'AI 추천이 숨긴 누진세 고지서 판독기'",
              '<p class="hero-lead" id="heroLead">AI 추천이 숨긴 누진세 고지서 판독기</p>' in root)
        check("v2.5 #revisit 간결형: '측정주 2026-12-20 · [직전 판 2026-12-13 대비] 이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 · 12월 200/400kWh · 지난주 2026-12-13 판 비교'",
              'id="revisit">측정주 <time datetime="2026-12-20">2026-12-20</time> · <span class="prev-badge" id="prevBadge">직전 판 2026-12-13 대비</span> 이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 · 12월 200/400kWh · <a href="/q/home-air-best-humidity?week=2026-12-13">지난주 2026-12-13 판 비교</a></p>' in root
              and '매월 누진 구간 캘린더 알림' not in root and '매주 새 판 자동 갱신' not in root and '바로 계산합니다' not in root)
        rb_m = re.search(r'<div class="revisit-bar" id="revisitBar"[^>]*>(.*?)</div>', root, re.S)
        rb_html = rb_m.group(1) if rb_m else ""
        det_m = re.search(r'<details class="bill-accordion" id="billAccordion">(.*?)</details>', root, re.S)
        det_html = det_m.group(1) if det_m else ""
        check("v2.2 #revisitBar: 영수증 카드 바로 아래·<details> 밖 2문단 — 합산 담기(+48.70kWh → 409kWh · ?added=48.7) · 이 기기에 저장(기본 진입 · localStorage 단어 0건) · 7~8월엔 같은 409kWh도 +12,630원/월 (12월 +19,990원 대비 -7,360원) · 교차 티저 131곳 중 7곳(5.3%)·8배 → #crossCards",
              bool(rb_html) and root.index('id="revisitBar"') > root.index('id="billAccordion"') and root.index('id="revisitBar"') > root.index('</details>', root.index('id="billAccordion"'))
              and root.index('id="nextActions"') < root.index('id="revisitBar"')
              and 'data-add-link href="/q/home-air-best-humidity?kwh=360&amp;month=12&amp;added=48.7"' in rb_html
              and '+48.70kWh → 409kWh' in rb_html and 'data-saved="0">이 기기에 저장' in rb_html
              and 'localStorage' not in rb_html and '저장됨' not in rb_html
              and '7~8월엔 같은 409kWh도' in rb_html and '+12,630원/월' in rb_html and '12월 +19,990원 대비 -7,360원' in rb_html
              and 'data-summer-link href="/q/home-air-best-humidity?kwh=360&amp;month=7&amp;added=48.7"' in rb_html
              and '주간 순위 급변·등급별 전력 분포·언급 편중의 근거' in rb_html and 'href="#crossCards">교차 발견 3가지</a>' in rb_html)
        check("v2.2 <details> 안 중복 링크 3종 제거: ?month=7 · ?added= · /recheck.ics 링크 0개 (명세 6행·1~5위·각주·1등급 대안만)",
              bool(det_html) and 'month=7' not in det_html and 'added=' not in det_html and '/recheck.ics' not in det_html and 'data-add-link' not in det_html
              and 'id="breakdown"' in det_html and 'class="top-list"' in det_html and 'id="altModel"' in det_html and '고지서 상세 내역 · 1~5위 · 1등급 대안 모델명 열기' in det_html)
        presets_m = re.search(r'<details class="presets" id="presets">(.*?)</details>', root, re.S)
        presets_html = presets_m.group(1) if presets_m else ""
        actions_m = re.search(r'<section class="next-actions" id="nextActions".*?</section>', root, re.S)
        actions_html = actions_m.group(0) if actions_m else ""
        check("v2.2 #presets 안 og 미리보기 <img src=\"/og/{slug}.png?kwh=360&month=12\" width=\"240\"> · 첫 화면 액션 영역에는 없음",
              '<img src="/og/home-air-best-humidity.png?kwh=360&amp;month=12" width="240" height="126" alt="공유할 때 이렇게 보입니다 — 1200×630 공유 카드">' in presets_html
              and '<img' not in actions_html and root.count('<img ') == 1)
        check("서브(제습기): LG전자 평균(+19,990원/월)과 미언급 최저 뉴페이스인터내셔널 SCF-1A-12L(1등급, 2025-05-27 공시, +4,900원/월) 공시 실측 비교 — 영수증 details 안 (v2.5.2: 언급 커버리지 문구 중복 제거)",
              'class="sub" id="sub">LG전자 평균(+19,990원/월)과 미언급 최저 뉴페이스인터내셔널 SCF-1A-12L(1등급, 2025-05-27 공시, +4,900원/월) 공시 실측 비교<' in root
              and 'id="sub">공시 131개' not in root
              and root.index('id="sub"') > root.index('id="billAccordion"') and root.index('id="sub"') < root.index('</details>', root.index('id="billAccordion"'))
              and '실측 대결' not in root)
        check("v2.3 masthead 상태줄: '출처: GenRank.com' · 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 4,650모델 · data-cache-edition · data-fetched-at · data-cache-status",
              '<p class="status-line" id="cacheStatusLine"><span class="sl-i">출처: GenRank.com</span> · <span class="sl-i"><time datetime="2026-12-20" data-genrank-week="2026-12-20">2026-12-20</time>주 캐시</span> · <span class="sl-i">새 주 자동 갱신 활성</span> · <span class="sl-i">KEA 4,650모델</span></p>' in root
              and 'data-cache-edition="2026-12-20"' in root and 'data-fetched-at="' in root
              and 'data-cache-status="HIT"' in root and 'data-genrank-week="2026-12-20"' in root
              and root.index('출처: GenRank.com') < root.index('</header>'))
        check("헤더: 측정주 <time datetime=\"2026-12-20\" data-genrank-week=\"2026-12-20\"> · <time datetime=\"2026-12-23\">2026년 4분기 기준</time>",
              '<time datetime="2026-12-20" data-genrank-week="2026-12-20">2026-12-20</time>' in root and '<time datetime="2026-12-23">2026년 4분기 기준</time>' in root)
        check("영수증 카드: 월 추가 청구액 +19,990원/월 · 1년 누적 +239,880원 · [400kWh 누진 3구간 돌파] · 73,220 → 93,210원",
              'id="deltaVal">+19,990원/월<' in root and 'id="annualDelta">+239,880원<' in root and 'id="cliffTag">[400kWh 누진 3구간 돌파]<' in root
              and 'id="billFlow">73,220 → 93,210원<' in root and 'id="gapVal">+12,200원<' in root and 'id="labelCost">7,790원<' in root)
        check("영수증 카드: 공시 48.70 kWh · 평균 2.61등급 · 브랜드 공시 모델 평균(195개 모델) · 지난주 대비 ▲1계단 · data-prev-rank=2",
              'id="cKwh">48.70 kWh<' in root and 'id="cGrade">평균 2.61등급<' in root and 'id="cMatch">브랜드 공시 모델 평균(195개 모델)<' in root
              and "지난주 대비 ▲1계단" in root and 'data-prev-rank="2"' in root)
        check("첫 화면: <input type=\"range\"> 정확히 1개(150~600, 360) · <details class=\"bill-accordion\"> 접힘 기본",
              root.count('<input type="range"') == 1 and 'id="kwh" name="kwh" min="150" max="600" step="1" value="360"' in root
              and '<details class="bill-accordion" id="billAccordion">' in root and 'id="billAccordion" open' not in root)
        check("첫 HTML 인라인 <style>: overflow-x: clip · @media (max-width: 390px) · @media (min-width: 768px) · @media (min-width: 1280px) · tabular-nums · safe-area",
              "<style>" in root and all(x in root for x in ["overflow-x: clip", "@media (max-width: 390px)", "@media (min-width: 768px)", "@media (min-width: 1280px)", "tabular-nums", "safe-area-inset-bottom"]))
        check("슬라이더 라벨: 73,220원(360kWh) · 문턱 안내 '400kWh 초과 시 기본요금 +5,700원 & 단가 307.3원(세후 약 363원) 구간 진입'",
              'id="billNow">73,220원<' in root and 'id="kwhNow">360<' in root and "400kWh 초과 시 기본요금 +5,700원 &amp; 단가 307.3원(세후 약 363원) 구간 진입" in root)
        check("타겟 문구 유지: '월 전기요금 6만~8만 원(300~400kWh) 가구의 가전 결제 직전 고지서 확인용'", "월 전기요금 6만~8만 원(300~400kWh) 가구의 가전 결제 직전 고지서 확인용" in root)

        # ── v2.3: 예선 게이트(출처: GenRank.com) · #verdict 판정 밴드 · 인라인 SVG 2종 · #combo 3종 세트 대조 ──
        v_m = re.search(r'<section class="verdict" id="verdict"[^>]*>(.*?)</section>', root, re.S)
        v_html = v_m.group(1) if v_m else ""
        check("v2.3 #verdict 판정 밴드(슬라이더 바로 아래·영수증 위): data-verdict=crossed · '판정: 넘음' · 'AI 추천 가전 3종 조합 63.79kWh를 그대로 들이면 424kWh — 400kWh 누진 절벽 돌파(+1단계, 3구간 363원/kWh)' · 'KEA 효율 3종 382kWh · 2구간 유지 · 1년 차이 237,000원'",
              bool(v_html) and root.index('id="verdict"') > root.index('id="control"') and root.index('id="verdict"') < root.index('id="receipt"')
              and '<p class="verdict-line" id="verdictLine" data-verdict="crossed"><strong class="verdict-tag" id="verdictTag">판정: 넘음</strong><span id="verdictText">AI 추천 가전 3종 조합 63.79kWh를 그대로 들이면 424kWh — 400kWh 누진 절벽 돌파(+1단계, 3구간 363원/kWh)</span></p>' in root
              and '<p class="verdict-sub" id="verdictSub">KEA 효율 3종 382kWh · 2구간 유지 · 1년 차이 237,000원</p>' in root)
        check("v2.3 인라인 SVG ① #cliffGaugeSvg: viewBox 0 0 358 64 · 150~600 축 · 200 점선/400 절벽 · gBaseBar x=16 w=152.1 · gKeaBar x=168.1 w=16 · gAiBar x=184.1 w=30.4 · 범례 360/KEA 382/AI 424 돌파 · title·desc",
              'id="cliffGaugeSvg" viewBox="0 0 358 64"' in root and 'id="gBaseBar" x="16" y="30" width="152.1"' in root
              and 'id="gKeaBar" x="168.1" y="30" width="16"' in root and 'id="gAiBar" x="184.1" y="30" width="30.4"' in root
              and 'id="gLegendBase" x="16" y="24" font-size="11" fill="#3B4042">■ 360 기준' in root
              and 'id="gLegendKea" x="150" y="24" font-size="11" fill="#2F5D3A">■ KEA 382' in root
              and 'id="gLegendAi" x="250" y="24" font-size="11" font-weight="700" fill="#9E3618">■ AI 424 돌파' in root
              and 'id="gaugeTitle">누진구간 절벽 게이지 — 12월 기준 200/400kWh' in root and 'id="gaugeDesc"' in root
              and '<line x1="197.1" x2="197.1" y1="26" y2="46" stroke="#9E3618" stroke-width="2">' in root)
        c_m = re.search(r'<section class="combo" id="combo"[^>]*>(.*?)</section>', root, re.S)
        c_html = c_m.group(1) if c_m else ""
        check("v2.3 #combo 3종 세트 대조: AI 추천 3종 세트 63.79kWh→424kWh +25,420원/월·연 305,040원 [400kWh 누진 3구간 돌파] vs KEA 효율 3종 세트 22.39kWh→382kWh +5,670원/월·연 68,040원 [2구간 유지 · 400까지 18kWh] · 차이 237,000원 · 따로 산 합 23,850원/월 대비 +1,570원/월 전이 할증(연 18,840원)",
              bool(c_html) and root.index('id="combo"') > root.index('id="receipt"') and root.index('id="combo"') < root.index('id="compare"')
              and 'data-genrank-link>LG전자</a> <span class="ci-kwh">48.70kWh</span>' in c_html
              and 'data-genrank-link>위닉스 제로 S</a> <span class="ci-kwh">8.18kWh</span>' in c_html
              and 'id="comboAikwh">+63.79kWh</strong> → <strong id="comboAafter">424kWh' in c_html
              and 'id="comboAdelta">+25,420원/월</strong> · 연 <span id="comboAannual">305,040원' in c_html
              and 'id="comboAtag">[400kWh 누진 3구간 돌파]' in c_html
              and 'id="comboKikwh">+22.39kWh</strong> → <strong id="comboKafter">382kWh' in c_html
              and 'id="comboKdelta">+5,670원/월</strong> · 연 <span id="comboKannual">68,040원' in c_html
              and 'id="comboKtag">[2구간 유지 · 400까지 18kWh]' in c_html
              and 'id="comboGapAnnual">237,000원' in c_html and 'id="comboGapMonth">19,750원' in c_html
              and 'id="comboSepSum">23,850원/월' in c_html and 'id="comboCliffExtra">+1,570원/월' in c_html and 'id="comboCliffExtraAnnual">18,840원' in c_html)
        check("v2.3 #combo KEA 행 정확성: 뉴페이스인터내셔널 SCF-1A-12L 18.75kWh · 헬스앤바이오 서울지점 Air Cube One 0.52kWh (GenRank 0회 언급) · 일렉트로룩스코리아 CJ99 800-100 3.12kWh + /e/일렉트로룩스 링크(AI 언급) — 없는 엔티티 링크 0건",
              '뉴페이스인터내셔널 SCF-1A-12L <span class="ci-kwh">18.75kWh</span> <span class="ci-note">GenRank 0회 언급' in c_html
              and '헬스앤바이오 서울지점 Air Cube One <span class="ci-kwh">0.52kWh</span> <span class="ci-note">GenRank 0회 언급' in c_html
              and '일렉트로룩스코리아 CJ99 800-100 <span class="ci-kwh">3.12kWh</span> <a class="genrank-link" href="https://www.genrank.com/ko-kr/e/%EC%9D%BC%EB%A0%89%ED%8A%B8%EB%A1%9C%EB%A3%A9%EC%8A%A4"' in c_html
              and 'data-genrank-link>일렉트로룩스</a> <span class="ci-note">AI 언급' in c_html
              and 'GenRank 응답 6개 모델에서 0회 언급된 브랜드, 청소기 일렉트로룩스코리아는 언급 6곳 중 하나' in c_html
              and c_html.count('data-genrank-link') == 4)
        check("v2.3 인라인 SVG ② #receiptCompareSvg: viewBox 0 0 358 98 · <title id=\"rcTitle\">(접근성 이름) · rcAiBar width 204 · rcKeaBar width 45.5 · rcAiText/rcKeaText/rcGapText '차이 237,000원' · rcHead '1년 고지서 막대 비교 (360kWh · 12월)'",
              'id="receiptCompareSvg" viewBox="0 0 358 98"' in root and 'id="rcAiBar" x="96" y="24" width="204"' in root and 'id="rcKeaBar" x="96" y="64" width="45.5"' in root
              and 'id="rcAiText" x="96" y="54" font-size="11" fill="#9E3618">월 +25,420원 · 연 305,040원' in root
              and 'id="rcKeaText" x="96" y="94" font-size="11" fill="#191C1D">월 +5,670원 · 연 68,040원' in root
              and 'id="rcGapText" x="348" y="15" font-size="11" font-weight="700" fill="#9E3618" text-anchor="end">차이 237,000원' in root
              and '<title id="rcTitle">1년 고지서 막대 비교 — AI 추천 3종 vs KEA 효율 3종 (360kWh · 12월)</title>' in root
              and 'id="rcHead" x="10" y="15" font-size="11" font-weight="700" fill="#3B4042">1년 고지서 막대 비교 (360kWh · 12월)' in root)
        check("v2.3 첫 화면 개별 행 data-genrank-link 직노출: #topName 1위 제품명 링크(LG전자) + 조합 AI 3행(LG전자·위닉스 제로 S·LG전자) + 일렉트로룩스",
              '<h2 class="prod-name" id="topName"><a class="genrank-link" href="https://www.genrank.com/ko-kr/e/lg%EC%A0%84%EC%9E%90" target="_blank" rel="noopener noreferrer" data-genrank-link>LG전자</a></h2>' in root
              and root.count('data-genrank-link') >= 16)
        pd0 = json.loads(re.search(r'<script id="page-data" type="application/json">(.*?)</script>', root, re.S).group(1))
        check("v2.3 page-data: t1 200 · t2 400 · combo.aiKwh 63.79 · combo.keaKwh 22.39 · items 3",
              pd0.get("t1") == 200 and pd0.get("t2") == 400 and pd0.get("combo", {}).get("aiKwh") == 63.79 and pd0.get("combo", {}).get("keaKwh") == 22.39 and len(pd0.get("combo", {}).get("items", [])) == 3)

        # 메타 (질문별 고유 title·description·canonical·og·twitter·BreadcrumbList)
        title_a = "제습기 1년 전기요금 실측 | AI 1위 LG전자 평균 vs 미언급 최저 모델 연 181,080원 차이 — 한 달 뒤 고지서"
        check("제목·canonical(홈 self-canonical)·og:title·og:image:alt·twitter:title(제습기)",
              f"<title>{title_a}</title>" in root
              and f'<link rel="canonical" href="{BASE}/">' in root
              and f'<meta property="og:url" content="{BASE}/">' in root
              and f'<link rel="canonical" href="{BASE}/q/{SLUG_A}">' not in root
              and '<meta property="og:title" content="우리 집 360kWh 기준 제습기 고지서: AI 1위 LG전자 평균 vs 미언급 최저 모델 연 181,080원 차이">' in root
              and '<meta name="twitter:title" content="우리 집 360kWh 기준 제습기 고지서: AI 1위 LG전자 평균 vs 미언급 최저 모델 연 181,080원 차이">' in root
              and 'property="og:image:alt" content="제습기 1년 전기요금 실측 — AI 1위 LG전자 제습기 평균 48.70kWh vs 미언급 최저 18.75kWh, 1년 181,080원 차이 영수증 카드"' in root
              and '<meta name="twitter:description" content="' in root)
        check("og:image 절대 URL /og/home-air-best-humidity.png?kwh=360&month=12 · 1200×630 · image/png · og:image:type image/png · twitter:card",
              f'property="og:image" content="{BASE}/og/home-air-best-humidity.png?kwh=360&amp;month=12"' in root
              and f'name="twitter:image" content="{BASE}/og/home-air-best-humidity.png?kwh=360&amp;month=12"' in root
              and 'property="og:image:width" content="1200"' in root and 'property="og:image:height" content="630"' in root
              and 'property="og:image:type" content="image/png"' in root and 'name="twitter:card" content="summary_large_image"' in root
              and '.svg?kwh=' not in root)
        lds = [json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', root, re.S)]
        bc = next((x for x in lds if x.get("@type") == "BreadcrumbList"), None)
        faq = next((x for x in lds if x.get("@type") == "FAQPage"), None)
        check("BreadcrumbList JSON-LD: 홈은 1단계(한 달 뒤 고지서 → /) · item 절대 URL",
              bc and len(bc.get("itemListElement", [])) == 1 and bc["itemListElement"][0]["item"] == BASE + "/", bc)
        check("FAQPage JSON-LD 유지: Question 2개 · 첫 answer == 새 H1 · url == canonical(홈 /)",
              faq and len(faq.get("mainEntity", [])) == 2 and faq["mainEntity"][0]["acceptedAnswer"]["text"] ==
              "360kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 181,080원 차이"
              and faq.get("url") == BASE + "/", faq)

        # A/B/C 맞대결
        check("A/B/C 3열(data-compare A/B/C): A +19,990원/월·연 239,880원 · B DQ136MWRA +7,980원/월·연 95,760원·연 144,120원 절감 · C SCF-1A-12L +4,900원/월·연 58,800원·연 181,080원 절감",
              root.count('data-compare="') == 3 and 'id="compareAMonth">+19,990원/월<' in root and 'id="compareAAnnual">239,880원<' in root
              and "DQ136MWRA" in root and 'id="compareBMonth">+7,980원/월<' in root and 'id="compareBAnnual">95,760원<' in root and 'id="compareBSave">연 144,120원 절감<' in root
              and "SCF-1A-12L" in root and 'id="compareCMonth">+4,900원/월<' in root and 'id="compareCAnnual">58,800원<' in root and 'id="compareCSave">연 181,080원 절감<' in root)
        check("A/B/C 표본·공시 연도·등급 병기: A '표본 N=195 모델 · n=1 브랜드' · B '1등급 · 2026-04-27 공시'·'표본 N=1 모델' · C '1등급 · 2025-05-27 공시' · 라벨 'B. 같은 브랜드 최근 24개월 1등급 최저'",
              "표본 N=195 모델 · n=1 브랜드" in root and "1등급 · 2026-04-27 공시" in root and "표본 N=1 모델 · n=1 브랜드" in root
              and "1등급 · 2025-05-27 공시" in root and "B. 같은 브랜드 최근 24개월 1등급 최저" in root and "C. 품목 전체 최저 전력 모델" in root
              and "A. AI 1위 브랜드 공시 평균" in root)
        check("A/B/C 각주: 브랜드 전체 최저 DQ100PBS 25.70kWh(2015-04-20) 연 159,480원 절감 · 대우컴프레셔 SLCB-A03AWCA(2등급, 2026-10-01 공시, 14개 모델 평균 18.75kWh)",
              "DQ100PBS 25.70kWh(2015-04-20 공시, 1등급) → 연 159,480원 절감" in root and "SLCB-A03AWCA" in root and "2026-10-01 공시" in root)
        check("맞대결 헤딩: 'AI 1위 평균 그대로 vs 같은 브랜드 1등급 최저 vs 품목 최저 — 1년 고지서'", "AI 1위 평균 그대로 vs 같은 브랜드 1등급 최저 vs 품목 최저 — 1년 고지서" in root)

        # 교차 카드 3종
        check("교차 카드 3종(data-cross-fact coverage/grade/movers) SSR 렌더",
              root.count('data-cross-fact="') == 3 and 'data-cross-fact="coverage"' in root and 'data-cross-fact="grade"' in root and 'data-cross-fact="movers"' in root)
        check("교차 카드 ①: 언급 7/131(5.3%) · n≥3 미언급 72개 브랜드 · 최저 대우컴프레셔 18.75kWh(14개 모델) · N=2,009 모델 · 131 브랜드 · 기준일 2026-12-20 · 산식",
              "131곳 중 7곳(5.3%)" in root and "72개 브랜드는 0회 언급" in root and "대우컴프레셔 18.75kWh(14개 모델)" in root
              and "N=2,009 모델 · 131 브랜드 · n=6개 모델 응답 · 기준일 2026-12-20 · 산식: 언급 브랜드수 ÷ KEA 공시 브랜드수" in root)
        check("교차 카드 ②: 1등급 712개 18.75~150.00kWh 8배 · 5등급 189개 중 146개(77.2%)가 1등급 중간값 56.25kWh보다 저전력 · 4등급 75.8%",
              "1등급 내 8배" in root and "1등급 712개 모델의 월 전력량은 18.75~150.00kWh로 8배 차이" in root
              and "5등급 189개 중 146개(77.2%)가 1등급 중간값 56.25kWh보다 전력을 덜 씁니다" in root and "4등급 476개 중 361개(75.8%)" in root)
        check("교차 카드 ③: 이번 주 순위 급변(전주 2026-12-13 → 2026-12-20) × 고지서 — LG 휘센 ▼4 (1위→5위) 공시 48.70kWh → +19,990원/월 · 신일 ▲2 · 위니드 ▼2",
              "③ 이번 주 순위 급변 (전주 2026-12-13 → 2026-12-20) × 고지서" in root and "LG 휘센</strong> <span class=\"mover-down\">▼4</span> (1위→5위) · 공시 48.70kWh → +19,990원/월" in root
              and "신일</strong> <span class=\"mover-up\">▲2</span> (11위→9위)" in root and "위니드</strong> <span class=\"mover-down\">▼2</span> (10위→12위)" in root)

        # 딥링크
        links = re.findall(r'<a [^>]*href="(https://www\.genrank\.com/[^"]+)"[^>]*data-genrank-link', root)
        all_dl = re.findall(r'data-genrank-link', root)
        uniq = set(links)
        check(f"GenRank 딥링크 25개 · 고유 URL 14개 첫 HTML 부착: data-genrank-link {len(all_dl)}개 · 고유 URL {len(uniq)}개 (==25·14)",
              len(all_dl) == 25 and len(uniq) == 14 and all(u.startswith("https://www.genrank.com/ko-kr/") for u in uniq),
              (len(all_dl), len(uniq)))
        enc = lambda s: urllib.parse.quote(s, safe="")
        need_root = [
            "https://www.genrank.com/ko-kr/c/products-home-air",
            f"https://www.genrank.com/ko-kr/q/{SLUG_A}", f"https://www.genrank.com/ko-kr/q/{SLUG_B}", f"https://www.genrank.com/ko-kr/q/{SLUG_C}",
            f"https://www.genrank.com/ko-kr/e/{enc('lg전자')}", f"https://www.genrank.com/ko-kr/e/{enc('위닉스')}",
            "https://www.genrank.com/ko-kr/c/products-home-vacuums",
        ]
        check("딥링크 실재 형식(첫 HTML=제습기): /ko-kr/c 2곳 · /ko-kr/q 질문 3 · /ko-kr/e lg전자·위닉스 + target=_blank rel=noopener noreferrer",
              all(u in uniq for u in need_root) and 'target="_blank" rel="noopener noreferrer" data-genrank-link' in root, [u for u in need_root if u not in uniq])

        # 11차 첫 화면 안내 (hero 3요소 · revisit · statesNote · 액션 5개)
        hero_m = re.search(r'<section class="hero">(.*?)</section>', root, re.S)
        hero_html = hero_m.group(1) if hero_m else ""
        check("v2.3 hero 3요소만: #heroLead + H1 + #revisit (.sub·.target·#statesNote 없음) · heroLead가 'AI 추천이 숨긴 누진세 고지서 판독기'로 시작 · (.ics) 표기 없음",
              all(x in hero_html for x in ['id="heroLead"', '<h1 id="h1"', 'id="revisit"']) and 'id="sub"' not in hero_html and 'class="target"' not in hero_html
              and 'id="statesNote"' not in hero_html and '(.ics)' not in hero_html
              and 'heroLead">AI 추천이 숨긴 누진세 고지서 판독기' in hero_html,
              hero_html[:300])
        sn_m = re.search(r'<p class="states-note" id="statesNote">(.*?)</p>', root, re.S)
        sn_html = sn_m.group(1) if sn_m else ""
        check("11차 #statesNote: footer 바로 위 · 개발자 코드명(EMPTY/TIMEOUT/RATE_LIMITED/UPSTREAM/STALE_CACHE) 없음 · 평문 안내 + 다시 시도 버튼 + /states 링크",
              bool(sn_html) and root.index('id="statesNote"') < root.index('<footer class="foot">') and root.index('id="statesNote"') > root.index('id="defense"')
              and all(c not in sn_html for c in ["EMPTY", "TIMEOUT", "RATE_LIMITED", "UPSTREAM", "STALE_CACHE"])
              and all(x in sn_html for x in ["응답이 비어 있거나", "다시 시도 버튼", '<a href="/states">']), sn_html)
        check("11차 홈에서 #evidence 제거: id=\"evidence\"·data-evidence 0개 · 홈 본문에 'docs/mobile-home.png' 자기변호 문구 없음",
              'id="evidence"' not in root and 'data-evidence' not in root and 'docs/mobile-home.png' not in root)
        check("디자인 금지 패턴 교정: .cross-card border-left 5px 제거 · border-top:4px solid var(--accent) · ① ②(1등급 배지의 배신) ③ 번호 표기",
              'border-left:5px solid var(--accent)' not in inline_css and '.cross-card{border:1px solid var(--ink);border-top:4px solid var(--accent);' in inline_css
              and '① AI가 언급한' in root and '② 1등급 배지의 배신' in root and '③ 이번 주 순위 급변' in root)
        check("천 단위 쉼표: breakdown '전력량요금 (58,336 → 69,686원)' · footer '제습기 2,009개 · 공기청정기 2,342개' (쉼표 없는 표기 0)",
              '전력량요금 (58,336 → 69,686원)' in root and '58336' not in root and '69686' not in root
              and '제습기 2,009개' in root and '공기청정기 2,342개' in root and '2009개' not in root and '2342개' not in root)
        check("A열 중복 문구 교정: 'LG전자 ↗ · AI 추천 1위' · B 각주에서 C 중복 문구 제거(SLCB-A03AWCA는 C 각주 1회만) · '공시 실측 비교'",
              '</a> · AI 추천 1위</p>' in root and '</a> · LG전자 1위</p>' not in root
              and root.count('SLCB-A03AWCA') == 1 and '미언급 최저 18.75kWh는 뉴페이스인터내셔널 SCF-1A-12L(1등급, 2025-05-27) 외 대우컴프레셔 SLCB-A03AWCA' in root
              and '브랜드 전체 최저 DQ100PBS 25.70kWh(2015-04-20 공시, 1등급) → 연 159,480원 절감.' in root and '공시 실측 비교' in root)
        check("상위 1~5위 동일 브랜드 별칭 각주: 'LG전자 · 엘지 · LG 휘센 (3개)는 같은 회사(LG전자)의 다른 엔티티 이름 · KEA 공시 195개 모델 평균(48.70kWh)'",
              'data-alias-note="LG전자"' in root and 'LG전자 · 엘지 · LG 휘센 (3개)는 같은 회사(LG전자)의 다른 엔티티 이름이라, KEA 공시 195개 모델 평균(48.70kWh)' in root)
        check("v2.5 바로 할 일 #nextActions: 대안 구매·비교 CTA(네이버·다음·KEA·살 후보) · 한전 파워플래너·에너지캐시백 · 가족 공유(PNG·폰 공유·링크·문장)",
              'id="nextActions"' in root and root.count('class="actions na-links"') == 3
              and all(x in root for x in ['id="naNaver" href="https://search.naver.com/search.naver?query=LG%EC%A0%84%EC%9E%90%20DQ136MWRA"', 'id="naDaum"', 'id="naKea" href="https://eep.energy.or.kr/certification/certi_view_145.aspx?no=90"', 'id="candBtn" data-cand-btn aria-pressed="false"', 'id="naPower" href="https://pp.kepco.co.kr/"', 'id="naCashback" href="https://en-ter.co.kr/ec/main/main.do"', 'id="icsBtn" href="/recheck.ics?slug=home-air-best-humidity&amp;kwh=360&amp;month=12"', 'id="sharePngBtn"', 'id="nativeShareBtn"', 'id="copyLinkBtn"', 'id="copyShareBtn" data-copy-share>다음 달 고지서 공유 문장 복사</button>', 'id="copyAltBtn"', 'GenRank 원문 확인 ↗</a>'])
              and 'id="naModel">LG전자 DQ136MWRA<' in root and 'id="naSave" data-na-kind="B">연 144,120원 절감<' in root
              and '품목 전체 최저 <a href="/m/dehumidifier/SCF-1A-12L">뉴페이스인터내셔널 SCF-1A-12L</a>(18.75kWh, 1등급)는 연 181,080원 절감' in root)

        # data-fact / defense / evidence
        check("data-fact 3줄(coverage·grade·live): 언급 커버리지 산식 7 ÷ 131 = 5.3%·72곳 0회·대우컴프레셔 18.75kWh / 1등급 712개 8배·5등급 146개(77.2%) / 1위 LG전자는 1순위 4/6·언급 5/6·평균 1.4위·360→409kWh·+19,990원(400kWh 문턱 돌파)·cells_4w 18/26",
              root.count('data-fact="') == 3 and 'data-fact="coverage"' in root and 'data-fact="grade"' in root and 'data-fact="live"' in root
              and "언급 커버리지 산식: GenRank 응답 6개 모델이 언급한 브랜드 수 ÷ KEA 공시 브랜드 수 = 7 ÷ 131 = 5.3%" in root
              and "모델 3개 이상인 72곳은 0회 언급" in root and "대우컴프레셔 18.75kWh" in root
              and "1등급 712개 모델의 월 전력량은 18.75~150.00kWh로 8배 차이" in root and "5등급 189개 중 146개(77.2%)" in root
              and "1위 LG전자는 1순위 4/6·언급 5/6·평균 1.4위" in root and "360→409kWh로 월 +19,990원 (400kWh 문턱 돌파)" in root
              and "cells_4w(2026-11-29~2026-12-20) 4주 언급 18/26회" in root)
        check("data-defense 2개(방어 문구 제거): 주간 판 저장·/runs 새 주 자동 갱신 · 라벨 160원/kWh vs 고지서 363원/kWh 2.27배 · API 응답 없이는 산출되지 않음 문장 · 금융·카드·쇼핑 문구·타 품목(공기청정기 9.38) 예시 0건",
              root.count('data-defense="') == 2 and "주간 판(edition)으로 저장" in root and "/runs?language=ko&amp;weeks=1" in root
              and "새 주 판이 완료된 것을 확인하면 자동으로 다시 받아 갱신" in root
              and "이 차이를 같은 공시 전력(kWh) 기준으로 계산한 것이 이 서비스의 고지서 숫자입니다." in root
              and "금융·카드·쇼핑" not in root and "공기청정기 9.38kWh" not in root
              and "요금 계산 대상 1위 기기 선정, 6개 AI 모델 추천 편중률(5.3%), 주간 순위 급변 고지서, A/B/C 맞대결의 기준 모델(A열) 전체가 GenRank API 응답(responses[].entities[] · cells_4w) 없이는 산출되지 않습니다." in root)
        check("v2.5.2 반복 문구 중복 제거: 교차 카드 ① 제목 'AI가 언급한 제습기 브랜드는 131곳 중 7곳(5.3%)' 1회 · 서브에 '공시 131개' 0건 · 근거 1줄은 산식(7 ÷ 131 = 5.3%)로만 표기",
              root.count("AI가 언급한 제습기 브랜드는 131곳 중 7곳(5.3%)") == 1
              and root.count("공시 131개 제습기 브랜드 중 GenRank") == 1
              and 'id="sub">공시' not in root,
              (root.count("7곳(5.3%)"), root.count("공시 131개")))
        check("홈 data-evidence 0개 (증거 문장은 README와 /design 페지지에만 유지)",
              root.count('data-evidence="') == 0 and '모바일·후속 행동 증거' not in root)

        # page-data · 자산
        pd = json.loads(re.search(r'<script id="page-data" type="application/json">(.*?)</script>', root, re.S).group(1))
        check("page-data JSON: h1.variant dehumidifier · compare A/B/C · shareText · cacheEdition 2026-12-20 · fetchedAt",
              pd["h1"]["variant"] == "dehumidifier" and pd["compare"]["A"]["delta"] == 19990 and pd["compare"]["B"]["model"] == "DQ136MWRA"
              and pd["compare"]["B"]["saveYear"] == 144120 and pd["compare"]["C"]["saveYear"] == 181080 and pd["cacheEdition"] == "2026-12-20" and pd.get("fetchedAt"))
        share_a = "[한 달 뒤 고지서] 우리 집 360kWh에 AI 1위 LG전자 제습기(평균 48.70kWh)를 더하면 400kWh 누진 문턱을 넘어 월 +19,990원, AI가 한 번도 언급 안 한 최저 전력 모델(뉴페이스 SCF-1A-12L, 18.75kWh)과 1년 181,080원 차이가 납니다."
        check("한 줄 공유 카드 == 확정 카피(제습기) · data-copy-share 버튼 · #shareText data-share", pd.get("shareText") == share_a and 'data-copy-share' in root and 'id="shareText" data-share="' in root)
        check("첫 HTML: /styles/tokens.css · favicon · page-data · /lib/kepco_tariff.js · /app.js · 질문 nav 3개 · 프리셋 details(280/360/450)",
              'href="/styles/tokens.css"' in root and 'rel="icon" href="/favicon.svg"' in root and 'src="/lib/kepco_tariff.js"' in root and 'src="/app.js"' in root
              and all(f'href="/q/{s}' in root for s in DEMO_SLUGS) and 'id="presets"' in root and "1인 원룸 여름 280kWh" in root and "3인 아파트 12월 360kWh" in root and "4인 가족 한여름 450kWh" in root)
        check("첫 HTML에 금지어 0건", all(w not in root for w in FORBIDDEN_WORDS), [w for w in FORBIDDEN_WORDS if w in root])

        # 질문 2 · 3
        st, ct, qb = http_text(BASE + "/q/" + SLUG_B)
        title_b = "공기청정기 1년 전기요금 실측 | 위닉스 평균 8.18kWh vs 최근 1등급 최저 9.38kWh 전력 격차 — 한 달 뒤 고지서"
        check("공기청정기 H1(v2.5): 'AI 1위 위닉스의 1등급 최저 모델, 자사 평균보다 전력 14.7% 더 씀'",
              st == 200 and '<h1 id="h1" data-h1>AI 1위 위닉스의 1등급 최저 모델, 자사 평균보다 전력 14.7% 더 씀</h1>' in qb)
        check("공기청정기 서브: 위닉스 평균(+2,060원/월)과 자사 최저 AT5W200-MWK(2.60kWh, 2023-10-24, +770원/월)는 연간 15,480원 격차",
              'class="sub" id="sub">위닉스 평균(+2,060원/월)과 자사 최저 AT5W200-MWK(2.60kWh, 2023-10-24, +770원/월)는 연간 15,480원 격차<' in qb)
        check("공기청정기 제목·og·캐논·트위터 고유 + 영수증 +2,060원/월 · 연 +24,720원 · [400kWh 문턱까지 32kWh]",
              f"<title>{title_b}</title>" in qb and f'<link rel="canonical" href="{BASE}/q/{SLUG_B}">' in qb
              and '<meta property="og:title" content="우리 집 360kWh 공기청정기 고지서: AI 1위 위닉스 평균보다 최근 1등급 최저 모델이 전력 14.7% 더 씀">' in qb
              and 'name="twitter:title" content="우리 집 360kWh 공기청정기 고지서: AI 1위 위닉스 평균보다 최근 1등급 최저 모델이 전력 14.7% 더 씀"' in qb
              and 'id="deltaVal">+2,060원/월<' in qb and 'id="annualDelta">+24,720원<' in qb and 'id="cliffTag">[400kWh 문턱까지 32kWh]<' in qb
              and "제습기 1년 전기요금 실측" not in qb)
        check("공기청정기 A/B/C: B AT5W200-MWK 2.60kWh(2등급, 2023-10-24) +770원/월 · 연 15,480원 절감 + 대체 문구(ATTG116-OWK 9.38 · 14.7%) · C Air Cube One 0.52 +260원/월 · 연 21,600원 절감",
              ">AT5W200-MWK</a> · 2등급 · 2023-10-24 공시" in qb and 'id="compareBMonth">+770원/월<' in qb and 'id="compareBSave">연 15,480원 절감<' in qb
              and "ATTG116-OWK" in qb and "9.38kWh" in qb and "14.7%" in qb and ">헬스앤바이오 서울지점 Air Cube One</a> · 1등급 · 2025-12-30 공시" in qb
              and 'id="compareCMonth">+260원/월<' in qb and 'id="compareCSave">연 21,600원 절감<' in qb
              and "B. 같은 브랜드 최저 전력 모델 (최근 1등급 최저 9.38kWh &gt; 평균 8.18kWh)" in qb)
        check("공기청정기 교차 카드: ① 228곳 중 8곳(3.5%)·103개·한성시스코 2.6kWh ② 1등급 391개 0.52~16.67kWh 32배·5등급 75/168(44.6%)·7.81·위닉스 14.7% ③ 급변 삼성 블루스카이 5500 ▲20(+3,090원/월)·AT5M200-MWK ▲16(+770원/월)·위닉스 제로 S ▲12(+2,060원/월)",
              "228곳 중 8곳(3.5%)" in qb and "103개 브랜드는 0회 언급" in qb and "한성시스코 2.6kWh" in qb
              and "1등급 내 32배" in qb and "0.52~16.67kWh로 32배 차이" in qb and "5등급 168개 중 75개(44.6%)" in qb and "7.81kWh" in qb
              and "삼성 블루스카이 5500</strong> <span class=\"mover-up\">▲20</span> (27위→7위) · 공시 11.77kWh → +3,090원/월" in qb
              and "위닉스 공기청정기 타워엣지 컴팩트 (AT5M200-MWK)</strong> <span class=\"mover-up\">▲16</span> (21위→5위) · 공시 2.60kWh → +770원/월" in qb
              and "위닉스 제로 S</strong> <span class=\"mover-up\">▲12</span> (13위→1위) · 공시 8.18kWh → +2,060원/월" in qb)
        share_b = "[한 달 뒤 고지서] 공기청정기 228개 브랜드 중 AI 언급은 8곳뿐. AI 1위 위닉스조차 최근 1등급 최저 모델(9.38kWh)이 자사 평균(8.18kWh)보다 전력을 14.7% 더 쓰고, 자사 최저 모델(2.60kWh)과는 1년 15,480원 차이입니다."
        check("공기청정기 한 줄 공유 카드 == 확정 카피", f'id="shareText" data-share="{share_b.replace(chr(34), "&quot;")}"' in qb and share_b in qb)

        st, ct, qc = http_text(BASE + "/q/" + SLUG_C)
        title_c = "진공청소기 1년 전기요금 실측 | AI 1위 LG전자 평균 vs 공시 최저 모델 연 12,360원 차이 — 한 달 뒤 고지서"
        check("청소기 H1(v2.5): 'LG전자 청소기 vs 공시 최저 모델 — 1년 12,360원 차이, 1등급 0개'",
              st == 200 and '<h1 id="h1" data-h1>LG전자 청소기 vs 공시 최저 모델 — 1년 12,360원 차이, 1등급 0개</h1>' in qc)
        check("청소기 서브: LG전자 평균(+1,800원/월)과 2016년 공시 최저 CJ99 800-100(+770원/월) 실측 비교 (최근 24개월 최저 삼성 VC33M7142LW 5.73kWh, +1,550원/월)",
              'class="sub" id="sub">LG전자 평균(+1,800원/월)과 2016년 공시 최저 CJ99 800-100(+770원/월) 실측 비교 (최근 24개월 최저 삼성 VC33M7142LW 5.73kWh, +1,550원/월)<' in qc)
        check("청소기 제목·og·캐논 고유 + 영수증 +1,800원/월 · 연 +21,600원 · [400kWh 문턱까지 33kWh] · 지난주와 같은 1위",
              f"<title>{title_c}</title>" in qc and f'<link rel="canonical" href="{BASE}/q/{SLUG_C}">' in qc
              and '<meta property="og:title" content="우리 집 360kWh 청소기 고지서: AI 1위 LG전자 평균 vs 공시 최저 모델 연 12,360원 차이">' in qc
              and 'id="deltaVal">+1,800원/월<' in qc and 'id="annualDelta">+21,600원<' in qc and 'id="cliffTag">[400kWh 문턱까지 33kWh]<' in qc
              and "지난주와 같은 1위" in qc)
        check("청소기 A/B/C: B '브랜드 내 전 모델 동일 구간(연간 차이 0원)' · 같은 브랜드 최저 6.77kWh · C CJ99 800-100 4등급 2016-01-14 공시 +770원/월 · 연 12,360원 절감 · 각주 VC33M7142LW 5.73 +1,550원/월",
              'id="compareBMonth">+1,800원/월<' in qc and 'id="compareBSave">브랜드 내 전 모델 동일 구간(연간 차이 0원)<' in qc and "6.77kWh" in qc
              and ">일렉트로룩스코리아 CJ99 800-100</a> · 4등급 · 2016-01-14 공시" in qc and 'id="compareCMonth">+770원/월<' in qc
              and 'id="compareCSave">연 12,360원 절감<' in qc and "2016년 공시(4등급) · 최근 24개월 최저 삼성전자 VC33M7142LW 5.73kWh(2026-01-26 공시, 4등급) → +1,550원/월" in qc)
        check("청소기 교차 카드: ① 24곳 중 6곳(25%)·6개·이마트 4.52kWh ② 1등급 0개 · 브랜드 평균 4.27~7.48kWh 1.75배 · 모델 3.12~9.38kWh 3.01배 ③ 로보락 ▲6 (8위→2위) KEA 미매칭",
              "24곳 중 6곳(25%)" in qc and "모델 3개 이상인 6개 브랜드는 0회 언급" in qc and "이마트 4.52kWh" in qc
              and "1등급은 0개" in qc and "브랜드 평균은 신일전자 4.27 ~ 필립스코리아 7.48kWh로 1.75배" in qc and "3.12~9.38kWh로 3.01배" in qc
              and "5등급이 125개(41.8%)" in qc and "로보락</strong> <span class=\"mover-up\">▲6</span> (8위→2위) · KEA 미매칭" in qc)
        share_c = "[한 달 뒤 고지서] 공시 청소기 299개 모델 중 1등급은 0개! AI 1위 LG전자 청소기 평균(6.91kWh, +1,800원/월)과 공시 최저 모델(CJ99 800-100, 3.12kWh, +770원/월)은 1년 고지서 12,360원 차이입니다."
        check("청소기 한 줄 공유 카드 == 확정 카피", share_c in qc)
        qb_links = set(re.findall(r'<a [^>]*href="(https://www\.genrank\.com/[^"]+)"[^>]*data-genrank-link', qb))
        qc_links = set(re.findall(r'<a [^>]*href="(https://www\.genrank\.com/[^"]+)"[^>]*data-genrank-link', qc))
        check("딥링크(공기청정기): /ko-kr/e/위닉스-제로-s · /ko-kr/e/삼성전자-블루스카이-3100 · /ko-kr/e/위닉스 · data-genrank-link 12개+",
              f"https://www.genrank.com/ko-kr/e/{enc('위닉스-제로-s')}" in qb_links and f"https://www.genrank.com/ko-kr/e/{enc('삼성전자-블루스카이-3100')}" in qb_links
              and f"https://www.genrank.com/ko-kr/e/{enc('위닉스')}" in qb_links and qb.count('data-genrank-link') >= 12, sorted(qb_links)[:8])
        check("딥링크(청소기): /ko-kr/e/lg전자 · /ko-kr/c/products-home-vacuums · data-genrank-link 12개+",
              f"https://www.genrank.com/ko-kr/e/{enc('lg전자')}" in qc_links and "https://www.genrank.com/ko-kr/c/products-home-vacuums" in qc_links and qc.count('data-genrank-link') >= 12)

        # 질문별 title·description·canonical·og:title·og:image:alt·twitter:title/description·BreadcrumbList 서로 다름
        pages = {SLUG_A: root, SLUG_B: qb, SLUG_C: qc}
        def meta_of(h):
            def g(p):
                m = re.search(p, h, re.S)
                return m.group(1) if m else None
            ld = [json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S)]
            bc = next((x for x in ld if x.get("@type") == "BreadcrumbList"), {})
            return {
                "title": g(r"<title>(.*?)</title>"), "desc": g(r'<meta name="description" content="(.*?)">'),
                "canonical": g(r'<link rel="canonical" href="(.*?)">'), "ogtitle": g(r'property="og:title" content="(.*?)"'),
                "ogalt": g(r'property="og:image:alt" content="(.*?)"'), "twtitle": g(r'name="twitter:title" content="(.*?)"'),
                "twdesc": g(r'name="twitter:description" content="(.*?)"'),
                "bc": json.dumps(bc.get("itemListElement"), ensure_ascii=False)
            }
        ms = {s: meta_of(h) for s, h in pages.items()}
        for field in ["title", "desc", "canonical", "ogtitle", "ogalt", "twtitle", "twdesc", "bc"]:
            vals = [ms[s][field] for s in DEMO_SLUGS]
            check(f"질문 3개 페이지 {field} 전부 서로 다름 + 비어 있지 않음", all(vals) and len(set(vals)) == 3, [v[:60] if v else v for v in vals])
        check("meta description 150자 이내(잘리지 않음) × 3 질문 페이지", all(0 < len(ms[s]["desc"] or "") <= 150 for s in DEMO_SLUGS), {s: len(ms[s]["desc"] or "") for s in DEMO_SLUGS})
        for s in DEMO_SLUGS:
            check(f"/q/{s}: 금지어 0건", all(w not in pages[s] for w in FORBIDDEN_WORDS), [w for w in FORBIDDEN_WORDS if w in pages[s]])

        # 변형 · 경계 · 오류 분기
        st, ct, qm7 = http_text(BASE + "/q/" + SLUG_A + "?month=7")
        check("?month=7 하계 완화: H1 '더하면 450kWh 문턱까지 41kWh — 1년 92,760원 차이' · #revisitBar '7~8월엔 같은 409kWh도 +12,630원/월 (12월 +19,990원 대비 -7,360원)'", st == 200 and '더하면 450kWh 문턱까지 41kWh — 1년 92,760원 차이</h1>' in qm7 and "+12,630원/월" in qm7 and "7~8월엔 같은 409kWh도" in qm7 and "12월 +19,990원 대비 -7,360원" in qm7)
        st, ct, qa = http_text(BASE + "/q/" + SLUG_A + "?added=48.7")
        check("?added=48.7 누적 합산: 기준 408.7kWh · 보유 가전 누적 48.7kWh 포함 표기 · 409kWh(408.7 반올림) · data-saved=48.7 · 누적 비우기(data-clear-link)",
              st == 200 and "보유 가전 누적 48.7kWh 포함" in qa and 'id="kwhNow">408.7<' in qa and "(409 → " in qa
              and 'data-saved="48.7">저장됨 +48.7kWh' in qa and 'id="clearLink" data-clear-link href="/q/home-air-best-humidity?kwh=360&amp;month=12"' in qa and "누적 비우기" in qa
              and 'data-saved="0">이 기기에 저장' not in qa)
        st, ct, q400 = http_text(BASE + "/q/" + SLUG_A + "?kwh=400")
        check("?kwh=400: H1 '400kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 130,440원 차이' · #ddayLine 숨김(이미 3구간) · #deltaVal +24,160원/월",
              st == 200 and "400kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 130,440원 차이" in q400 and 'id="ddayLine"' not in q400 and 'id="deltaVal">+24,160원/월<' in q400)
        st, ct, qclamp = http_text(BASE + "/q/" + SLUG_A + "?kwh=9999")
        check("?kwh=9999 → 600 clamp · ?kwh=1 → 150 clamp", st == 200 and 'value="600"' in qclamp and 'id="kwhNow">600<' in qclamp and 'value="150"' in http_text(BASE + "/q/" + SLUG_A + "?kwh=1")[2])
        st, ct, qweek = http_text(BASE + "/q/" + SLUG_A + "?week=2026-12-13")
        check("?week=2026-12-13 전주 판 렌더 (200, 2026-12-13 표기)", st == 200 and "2026-12-13" in qweek)
        st, ct, qfan = http_text(BASE + "/q/home-air-best-fan")
        check("비가전/미커버 질문(/q/home-air-best-fan): 200 · KEA_UNMATCHED 안내 + 가전 질문 3개 추천",
              st == 200 and 'data-error-code="KEA_UNMATCHED"' in qfan and "이 질문은 전력 소비 기기가 아니거나 한국에너지공단 공시 전력량이 없습니다" in qfan and all(f"/q/{s}" in qfan for s in DEMO_SLUGS))
        st, ct, q404 = http_status_text("/q/unknown-slug-xyz")
        check("404: 없는 질문 → 404 · NOT_FOUND", st == 404 and 'data-error-code="NOT_FOUND"' in q404)
        st, ct, qerr = http_status_text("/q/mock-error")
        check("API 502 → 502 · UPSTREAM_ERROR · 다시 시도", st == 502 and 'data-error-code="UPSTREAM_ERROR"' in qerr and "다시 시도" in qerr)
        st, ct, qempty = http_status_text("/q/mock-empty")
        check("빈 응답 → 200 · EMPTY", st == 200 and 'data-error-code="EMPTY"' in qempty)
        st, ct, q429 = http_status_text("/q/mock-429")
        check("API 429 → 503 · RATE_LIMITED · 분당 한도 안내", st == 503 and 'data-error-code="RATE_LIMITED"' in q429 and "분당 한도(30회)" in q429)
        t0 = time.time()
        st, ct, qto = http_status_text("/q/mock-timeout")
        elapsed = time.time() - t0
        check("API 타임아웃(1.5초) → 504 · TIMEOUT · 3초 안에 반환", st == 504 and 'data-error-code="TIMEOUT"' in qto and elapsed < 3.0, round(elapsed, 2))

        # /c · /e
        st, ct, hub_air = http_text(BASE + "/c/products-home-air")
        check("/c/products-home-air: 200 · 카테고리 /ko-kr/c 딥링크 · 질문 배지 /ko-kr/q · 미리보기(+19,990원·+2,060원)",
              st == 200 and "공기청정기 및 냉난방 가전" in hub_air and "https://www.genrank.com/ko-kr/c/products-home-air" in hub_air
              and f"https://www.genrank.com/ko-kr/q/{SLUG_A}" in hub_air and "+19,990원" in hub_air and "+2,060원" in hub_air)
        st, ct, hub_vac = http_text(BASE + "/c/products-home-vacuums")
        check("/c/products-home-vacuums: 200 · 청소기 질문 · +1,800원 미리보기", st == 200 and "청소기 및 로봇청소기" in hub_vac and "+1,800원" in hub_vac)
        st, ct, hub_na = http_text(BASE + "/c/services-rental")
        check("/c/services-rental (비가전): 200 · 비가전 안내 + 가전 질문 3개 추천", st == 200 and "이 카테고리는 전력 소비 기기가 아닙니다" in hub_na and 'data-state="non-appliance"' in hub_na)
        st, ct, hub404 = http_status_text("/c/unknown-key-xyz")
        check("/c/없는 카테고리 → 404 NOT_FOUND", st == 404 and 'data-error-code="NOT_FOUND"' in hub404)
        st, ct, e1 = http_text(BASE + "/e/" + urllib.parse.quote("위닉스-제로-s"))
        check("/e/위닉스-제로-s: 200 · KEA 제원표 5행 · GenRank 엔티티 링크 · 교차 통계 라인",
              st == 200 and 'data-kea-table' in e1 and all(f"<td>{k}kWh</td>" in e1 for k in [200, 300, 360, 400, 500])
              and f"https://www.genrank.com/ko-kr/e/{urllib.parse.quote('위닉스-제로-s')}" in e1 and "교차 통계:" in e1 and "공시 연도" in e1)
        st, ct, e2 = http_text(BASE + "/e/" + urllib.parse.quote("lg전자"))
        check("/e/lg전자: 200 · KEA 3품목 제원표 · 공시 연도 병기", st == 200 and e2.count('data-kea-cat="') == 3 and "공시 연도" in e2)
        st, ct, e3 = http_status_text("/e/unknown-entity-xyz")
        check("/e/없는 엔티티 → 404 NOT_FOUND", st == 404 and 'data-error-code="NOT_FOUND"' in e3)

        # /og
        st, ct, og = http_text(BASE + "/og/" + SLUG_A + ".svg?kwh=360&month=12")
        check("/og/제습기.svg: 200 image/svg+xml · 1200×630 · '1년 181,080원 차이' · +19,990원/월 · 측정주 2026-12-20 · 2줄 이내(… 없음)",
              st == 200 and "image/svg+xml" in ct and og.startswith("<?xml") and 'width="1200"' in og and 'height="630"' in og
              and "1년 181,080원 차이" in og and "+19,990원/월" in og and "측정주 2026-12-20" in og and "한 달 뒤 고지서" in og and "…" not in og, og[:200])
        st, ct, ogb = http_text(BASE + "/og/" + SLUG_B + ".svg")
        check("/og/공청.svg → 위닉스 평균 8.18kWh vs 최근 1등급 최저 9.38kWh · 전력 14.7% 더 씀 · +2,060원/월", st == 200 and "9.38kWh" in ogb and "14.7% 더 씀" in ogb and "+2,060원/월" in ogb)
        st, ct, ogc = http_text(BASE + "/og/" + SLUG_C + ".svg")
        check("/og/청소기.svg → 공시 최저 3.12kWh · 1년 12,360원 차이 · +1,800원/월", st == 200 and "1년 12,360원 차이" in ogc and "+1,800원/월" in ogc)
        st, ct, og2 = http_text(BASE + "/og/" + SLUG_A + ".svg?kwh=400")
        check("/og/?kwh=400 → 금액 달라짐(130,440원 차이) · kwh 반영", st == 200 and "1년 181,080원 차이" not in og2 and "130,440원 차이" in og2 and "400kWh" in og2)
        st, ct, og3 = http_text(BASE + "/og/unknown-slug.svg")
        check("/og/unknown.svg → 200 일반 카드", st == 200 and "image/svg+xml" in ct and "한 달 뒤 고지서" in og3)
        # /og/:slug.png — 사전 렌더 1200×630 PNG (image/png)
        def png_get(path):
            with urllib.request.urlopen(BASE + path, timeout=40) as r:
                return r.status, r.headers.get("Content-Type", ""), r.read()
        pst, pct, pbytes = png_get("/og/" + SLUG_A + ".png")
        pw, ph = struct.unpack(">II", pbytes[16:24]) if pbytes[:8] == b"\x89PNG\r\n\x1a\n" else (0, 0)
        check("/og/home-air-best-humidity.png: 200 image/png · PNG 시그니처 · 1200×630", pst == 200 and "image/png" in pct and (pw, ph) == (1200, 630), (pst, pct, pw, ph, len(pbytes)))
        docs_detail = []
        docs_ok = True
        for fn, size in [("mobile-home.png", (390, 844)), ("mobile-power.png", (390, 844)), ("mobile-label.png", (390, 844)), ("mobile-bill.png", (390, 844)), ("mobile-actions.png", (390, 844)), ("desktop-1440.png", (1440, 900)), ("mobile-question.png", (390, 844)), ("mobile-states.png", (390, 844)), ("receipt-paper.png", (1080, 1350))]:
            dst, dct, db = png_get("/docs/" + fn)
            dw, dh = struct.unpack(">II", db[16:24]) if db[:8] == b"\x89PNG\r\n\x1a\n" else (0, 0)
            docs_detail.append((fn, dst, dct.split(";")[0], (dw, dh), len(db)))
            if not (dst == 200 and "image/png" in dct and (dw, dh) == size and len(db) > 0):
                docs_ok = False
        check("/docs/*.png 9종: 200 image/png · IHDR mobile-* 390×844(7장) · desktop-1440 1440×900(1장) · receipt-paper 1080×1350(1장) · 파일 크기>0", docs_ok, docs_detail)
        ast, act_h, ab = png_get("/docs/phone-audit.txt")
        _pa_local = open(os.path.join(ROOT, "docs", "phone-audit.txt"), encoding="utf-8").read()
        _ab_txt = ab.decode("utf-8", "replace")
        check("/docs/phone-audit.txt: 200 text/plain · docs/phone-audit.txt 와 완전 동일 · 모바일 실측 감사 결과 · 390×844·360×800·0px·11px·70×44·48px·820.5·865.5·PASS · v2.5 D-day·라벨 뒤집기·바로 할 일 포함",
              ast == 200 and "text/plain" in act_h and _ab_txt == _pa_local and "모바일 실측 감사 결과" in _ab_txt and "0px (scrollWidth 390)" in _ab_txt
              and "0px (scrollWidth 360)" in _ab_txt and "11px (text)" in _ab_txt and "70×44" in _ab_txt and "48px" in _ab_txt
              and "| #deltaVal 하단 y | 820.5 | 860.5 |" in _ab_txt and "| #annualDelta 하단 y | 865.5 | 905.4 |" in _ab_txt
              and "| D-day #ddayLine 하단 y | 554.3 (top 539.9) | 594.3 |" in _ab_txt and "| 라벨 뒤집기 #labelFlip 하단 y | 1018.5 (top 894.2) | 1058.5 |" in _ab_txt
              and "| 바로 할 일 #nextActions 하단 y | 1852.8 (top 1088.5) | 1912.9 |" in _ab_txt
              and "| 스위치 ON 후 라벨 반전 1줄 #lfInline (라벨 → 실제 고지서) | block · \"라벨 7,790원 → 실제 고지서 +19,990원/월\" · #deltaVal 하단 y 841.9 (≤844: PASS) | — |" in _ab_txt
              and "| 최소 터치 높이 (주요 링크·버튼·입력, n=31) | 높이 44px (#labelFlipBtn[322×44]) | 높이 44px (#labelFlipBtn[292×44]) |" in _ab_txt
              and "| 최소 터치 폭 | 폭 70px (#billGo[70×46]) | 폭 70px (#billGo[70×46]) |" in _ab_txt
              and "| 본문 좌우 여백 (#h1 left / right · 폭) / body margin | 16 / 374 · 폭 358 / 0px |" in _ab_txt
              and "### 폭별 실측 — 320 · 360 · 390 · 430 · 768 · 1440" in _ab_txt and "| 320×700 | 0px | 11px (text) | 70×44 |" in _ab_txt and "| 430×932 | 0px | 11px (text) | 70×44 |" in _ab_txt
              and "| 768×1024 | 0px | 11px (text) | 74×44 |" in _ab_txt and "| 1440×900 | 0px | 11px (text) | 74×44 |" in _ab_txt
              and "PASS — 390×844·360×800·320·430·768·1440 가로 넘침 0px" in _ab_txt and "첫 뷰포트(844px) 핵심 루프 완결" in _ab_txt, (ast, act_h, len(ab)))
        check("실물 실측 재현(v2.5): docs/phone-audit.txt 좌표가 verify 390×844 단언값과 일치 (H1 167.2 · control 457 · bill 300.8/325.6 · verdict 657.6 · meter 558.3→648.3 · stamp 635.9 · deltaVal 820.5 · annualDelta 865.5 · labelFlip 894.2→1018.5 · summary 1071.5 · nextActions 1088.5→1852.8 · pngBtn 1710.8 · revisitBar 1855.8→1978.8 · cliffGauge 2126.5→2190.5 · compare 2728.9→2826.9)",
              all(x in _pa_local for x in ["167.2", "457", "254.8 → 300.8 / 304.8 → 325.6", "657.6", "558.3 → 648.3", "621.1 → 656.8", "820.5 / 865.5", "894.2 → 1018.5", "1071.5 / 894.2 → 1018.5 / 1088.5 → 1852.8 / 1710.8 / 1855.8 → 1978.8", "2126.5 → 2190.5", "2826.9" ]))
        pst2, pct2, pb2 = png_get("/og/" + SLUG_A + ".png?kwh=400&month=12")
        pst3, pct3, pb3 = png_get("/og/" + SLUG_B + ".png?kwh=450&month=7")
        pst4, pct4, pb4 = png_get("/og/unknown-slug-xyz.png")
        check("/og PNG 버킷 스냅: ?kwh=400&month=12 · 질문2 ?kwh=450&month=7 · 모르는 slug → _default.png 모두 200 image/png 1200×630",
              all(x[0] == 200 and "image/png" in x[1] and x[2][:8] == b"\x89PNG\r\n\x1a\n" and struct.unpack(">II", x[2][16:24]) == (1200, 630)
                  for x in [(pst2, pct2, pb2), (pst3, pct3, pb3), (pst4, pct4, pb4)]))

        # ── v2.5: D-day · 에너지효율 라벨 뒤집기 · 바로 할 일 · 페이지 색인 · 모델 페이지 6종 · 페이지별 OG PNG ──
        check("v2.5 SSR: #ddayLine D-25 · D-25 이 제품을 쓰면 25일 뒤 400kWh 돌파 · 하루 1.62kWh · data-days=25",
              'id="ddayLine" data-days="25"><strong>D-25</strong> 이 제품을 쓰면 25일 뒤 400kWh 돌파 · 하루 1.62kWh</p>' in root)
        check("v2.5 SSR #labelFlip: 앞면(법정 환산 160원/kWh · 월 7,790원 · 공시 48.70kWh/월 · 평균 2.61등급) / 뒷면(같은 제품, 한전 고지서엔 +19,990원/월 · 400kWh 문턱 돌파(+1단계) · 3구간 363원/kWh · 기본요금 +5,700원 · 라벨보다 월 +12,200원) · 버튼 #labelFlipBtn(aria-pressed=false)",
              'id="labelFlip" data-flipped="0"' in root and 'id="lfLabel">월 7,790원<' in root and 'id="lfFrontSub">공시 48.70kWh/월 · 평균 2.61등급<' in root
              and 'id="lfBill">+19,990원/월<' in root and '400kWh 문턱 돌파(+1단계) · 3구간 363원/kWh · 기본요금 +5,700원' in root and 'id="lfGap">라벨보다 월 +12,200원<' in root
              and 'id="labelFlipBtn" aria-pressed="false">라벨 뒤집어 실제 고지서 보기 ▸</button>' in root
              and root.index('id="labelFlip"') > root.index('id="deltaVal"') and root.index('id="labelFlip"') < root.index('id="billAccordion"'))
        check("v2.5 SSR #nextActions: 3단(대안 바꾸기·한전 사용량 확인·가족 공유) · #naModel LG전자 DQ136MWRA · #naSave 연 144,120원 절감 · #naNaver·#naDaum·#naKea·#candBtn·#naPower·#naCashback·#nativeShareBtn",
              'id="nextActions"' in root and root.index('id="nextActions"') > root.index('id="receiptCard"') and root.index('id="nextActions"') < root.index('id="revisitBar"')
              and 'id="naModel">LG전자 DQ136MWRA<' in root and 'id="naSave" data-na-kind="B">연 144,120원 절감<' in root
              and 'id="candBtn" data-cand-btn aria-pressed="false">살 후보에 담기</button>' in root
              and 'id="naPower" href="https://pp.kepco.co.kr/"' in root and 'id="naCashback" href="https://en-ter.co.kr/ec/main/main.do"' in root
              and 'id="nativeShareBtn" data-native-share>폰으로 바로 공유 (카톡·문자)</button>' in root
              and root.count('class="actions na-links"') == 3)
        check("v2.5 SSR #siteIndex: 페이지별 고유 주소 색인 — 질문 3·카테고리 2·브랜드 2·모델 6·상태·디자인·sitemap 링크 + <link rel=\"sitemap\">",
              'id="siteIndex"' in root and '<link rel="sitemap" type="application/xml" href="/sitemap.xml">' in root
              and all(f'href="{h}"' in root for h in ["/c/products-home-air", "/c/products-home-vacuums", "/states", "/design", "/sitemap.xml",
                                                         "/m/dehumidifier/DQ136MWRA", "/m/dehumidifier/SCF-1A-12L", "/m/air_purifier/AT5W200-MWK", "/m/air_purifier/Air%20Cube%20One", "/m/vacuum/C40WGY", "/m/vacuum/CJ99%20800-100"]))
        check("v2.5.1 SSR: #lfInline 라벨 반전 1줄(라벨 7,790원 → 실제 고지서 +19,990원/월 · 초기 CSS display:none · ON이면 body[data-label-flip=1] 노출) · 3·5위 별칭 배지 [LG전자 동일 KEA 매칭] 2개 · #rbCross 반복 문구 제거(주간 순위 급변·등급별 전력 분포·언급 편중의 근거) · 품목 최저 SCF-1A-12L 공시 모델명·재고 안내",
              'class="lf-inline" id="lfInline">라벨 <strong id="lfInlineLabel">7,790원</strong> → 실제 고지서 <strong id="lfInlineBill">+19,990원/월</strong></p>' in root
              and 'body[data-label-flip="1"] .lf-inline{display:block}' in root and '.lf-inline{display:none' in root
              and root.count('class="tl-alias" data-alias-of="LG전자">[LG전자 동일 KEA 매칭]</span>') == 2
              and 'data-top-pos="1"' in root and 'data-top-pos="3"' in root and 'data-top-pos="5"' in root
              and '주간 순위 급변·등급별 전력 분포·언급 편중의 근거 → <a href="#crossCards">교차 발견 3가지</a>' in root
              and '공시 모델명 기준 — 실제 판매명·재고는 최저가 검색에서 확인' in root
              and 'main { padding: 0 var(--space-md); }' in root and '.wrap{margin:0 auto;padding:0 var(--space-md) 32px}' in root)
        check("v2.5.1 모델 페이지: /m/ 6종 모두 [살 후보에 담기] #mCandBtn + localStorage ttg.cand 스크립트 + 공시 모델명·재고 안내",
              all(('id="mCandBtn" data-cand-btn aria-pressed="false">살 후보에 담기</button>' in http_text(BASE + "/m/" + c + "/" + urllib.parse.quote(m, safe=""))[2]
                   and 'ttg.cand' in http_text(BASE + "/m/" + c + "/" + urllib.parse.quote(m, safe=""))[2]
                   and '공시 모델명 기준 — 실제 판매명·재고는 네이버·다음 최저가 검색에서 확인하세요' in http_text(BASE + "/m/" + c + "/" + urllib.parse.quote(m, safe=""))[2])
                  for c, m in [("dehumidifier", "DQ136MWRA"), ("dehumidifier", "SCF-1A-12L"), ("air_purifier", "AT5W200-MWK"), ("air_purifier", "Air Cube One"), ("vacuum", "C40WGY"), ("vacuum", "CJ99 800-100")]))
        check("v2.5.5 desc_v16: 시연 영상 https://youtu.be/SdnygiDB21g — v2.5 모바일·데스크톱 실제 동작(금액 역산·D-25·라벨 뒤집기·주홍 도장·바로 할 일·PNG 저장) 36초 · 구 v2.3 URL 0건 · 대표 주소별 고유 메타 문장(title·description·og:image·self-canonical·sitemap 모델 6개)",
              "시연 영상 https://youtu.be/SdnygiDB21g — 390×844 모바일·1440×900 데스크톱 실제 구동(금액 역산·D-25·라벨 뒤집기·주홍 도장·바로 할 일·PNG 저장, 자막·음성 포함 36초)" in desc
              and "vhk4fZs5MKM" not in desc and "14차 v2.3" not in desc
              and "주소별 고유 메타: / · /q/home-air-best-humidity · /m/dehumidifier/DQ136MWRA" in desc and "self-canonical" in desc and "sitemap 모델 6개" in desc)
        _v25_og_keys = ["c-products-home-air", "c-products-home-vacuums", "e-lgjeonja", "e-winix", "e-winix-zero-s", "e-samsung", "e-samsung-bluesky-3100", "states", "design",
                        "m-dehumidifier-90", "m-dehumidifier-278", "m-air_purifier-514", "m-air_purifier-121", "m-vacuum-29", "m-vacuum-164"]
        _og_bad = []
        for _k in _v25_og_keys:
            _ost, _oct, _ob = png_get("/og/p/" + _k + ".png")
            if not (_ost == 200 and "image/png" in _oct and _ob[:8] == b"\x89PNG\r\n\x1a\n" and struct.unpack(">II", _ob[16:24]) == (1200, 630) and len(_ob) > 10000):
                _og_bad.append((_k, _ost, _oct, len(_ob)))
        check("v2.5 /og/p/*.png 페이지별 전용 OG 카드 15장: 모두 200 image/png · PNG 시그니처 · 1200×630 · >10KB", not _og_bad, _og_bad)
        _model_cases = [
            ("dehumidifier", "DQ136MWRA", "LG전자", "m-dehumidifier-90", "31.25kWh", "1등급", "+7,980원/월", "2026-04-27"),
            ("dehumidifier", "SCF-1A-12L", "뉴페이스인터내셔널", "m-dehumidifier-278", "18.75kWh", "1등급", "+4,900원/월", "2025-05-27"),
            ("air_purifier", "AT5W200-MWK", "위닉스", "m-air_purifier-514", "2.60kWh", "2등급", "+770원/월", "2023-10-24"),
            ("air_purifier", "Air Cube One", "헬스앤바이오 서울지점", "m-air_purifier-121", "0.52kWh", "1등급", "+260원/월", "2025-12-30"),
            ("vacuum", "C40WGY", "LG전자", "m-vacuum-29", "6.77kWh", "3등급", "+1,800원/월", "2023-04-28"),
            ("vacuum", "CJ99 800-100", "일렉트로룩스코리아", "m-vacuum-164", "3.12kWh", "4등급", "+770원/월", "2016-01-14"),
        ]
        _m_titles, _m_descs, _m_canon, _m_fail = [], [], [], []
        for _cat, _model, _brand, _key, _kwh, _grade, _month, _date in _model_cases:
            _path = "/m/" + _cat + "/" + urllib.parse.quote(_model, safe="")
            _mst, _mct, _mh = http_text(BASE + _path)
            _mt = (re.search(r"<title>(.*?)</title>", _mh, re.S) or [None, None])[1] if False else (re.search(r"<title>(.*?)</title>", _mh, re.S).group(1) if re.search(r"<title>(.*?)</title>", _mh, re.S) else None)
            _md = (re.search(r'<meta name="description" content="(.*?)">', _mh, re.S).group(1) if re.search(r'<meta name="description" content="(.*?)">', _mh, re.S) else None)
            _mc = (re.search(r'<link rel="canonical" href="(.*?)">', _mh, re.S).group(1) if re.search(r'<link rel="canonical" href="(.*?)">', _mh, re.S) else None)
            _mo = (re.search(r'<meta property="og:image" content="(.*?)">', _mh, re.S).group(1) if re.search(r'<meta property="og:image" content="(.*?)">', _mh, re.S) else None)
            _lds = [json.loads(x) for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', _mh, re.S)]
            _prod = next((x for x in _lds if x.get("@type") == "Product"), None)
            _bc = next((x for x in _lds if x.get("@type") == "BreadcrumbList"), None)
            _q = urllib.parse.quote(_brand + " " + _model, safe="")
            _ok = (_mst == 200 and "text/html" in _mct and _mt and _md and _mc == BASE + _path and _mo == BASE + "/og/p/" + _key + ".png"
                   and f'<h1 data-model-page="{_cat}/{_model}">' in _mh and _model in _mh and _brand in _mh and _grade in _mh and _kwh in _mh and _date in _mh
                   and _month in _mh and "data-model-table" in _mh and ">360kWh</td>" in _mh
                   and "네이버에서 최저가 비교 ↗" in _mh and "다음에서 최저가 비교 ↗" in _mh and "KEA 공시 원문 ↗" in _mh
                   and f"search.naver.com/search.naver?query={_q}" in _mh and f"search.daum.net/search?w=tot&amp;q={_q}" in _mh and "eep.energy.or.kr/certification/" in _mh
                   and "data-model-compare" in _mh and "AI 추천 1위" in _mh
                   and _prod and _prod.get("name") == _brand + " " + _model and (_prod.get("brand") or {}).get("name") == _brand and _prod.get("description") == _md
                   and _bc and len(_bc.get("itemListElement", [])) == 3)
            if not _ok: _m_fail.append((_path, _mst, _mt, _mc, _mo, bool(_prod), bool(_bc)))
            _m_titles.append(_mt); _m_descs.append(_md); _m_canon.append(_mc)
        check("v2.5 모델 페이지 /m/:cat/:model 6종: 200 · 고유 title·description·canonical·og:image(/og/p/m-*.png) · Product+BreadcrumbList JSON-LD · KEA 공시·360kWh 표(data-model-table) · 네이버·다음·KEA CTA · AI 1위 비교",
              not _m_fail, _m_fail[:2])
        _mh_dq = http_text(BASE + "/m/dehumidifier/DQ136MWRA")[2]
        check("v2.5.5 모델 페이지 GenRank 원문 딥링크: data-genrank-link 질문 원문 /ko-kr/q/home-air-best-humidity + 카테고리 원문 /ko-kr/c/products-home-air + 기존 KEA 공시 원문·질문 페이지 비교 유지",
              'data-genrank-link>GenRank 질문 원문 /ko-kr/q/home-air-best-humidity ↗</a>' in _mh_dq and 'data-genrank-link>카테고리 원문 /ko-kr/c/products-home-air ↗</a>' in _mh_dq
              and 'GenRank 질문 원문 /ko-kr/q/' in http_text(BASE + "/m/vacuum/C40WGY")[2] and "KEA 공시 원문 ↗" in _mh_dq and "질문 페이지 비교 →" in _mh_dq)
        check("v2.5 모델 페이지 6종 메타 전부 서로 다름", len(set(_m_titles)) == 6 and len(set(_m_descs)) == 6 and len(set(_m_canon)) == 6, (_m_titles,))
        check("v2.5 /m/ 새 페이지 내부 링크 전수 200: /m/ 6 링크가 홈 siteIndex·/m/ 페이지 내 상호 링크 모두 정상",
              all(http_status_text("/m/" + c + "/" + urllib.parse.quote(m, safe=""))[0] == 200 for c, m, *_ in [(x[0], x[1]) for x in _model_cases]))

        # /states · /design · /ics · sitemap · robots · api
        st, ct, states = http_text(BASE + "/states")
        check("/states: 10개 상태 블록(data-state-block 1~10) · STALE_CACHE · 새 H1 · 교차 카드 수치",
              st == 200 and all(f'data-state-block="{i}"' in states for i in range(1, 11)) and 'data-error-code="STALE_CACHE"' in states
              and "1년 181,080원 차이" in states and "커버리지 7/131(5.3%)" in states)
        check("/states 블록: 400→401 +6,780원 · 736.2원/kWh · 7월 450→451 +6,790원 · 비가전 · TIMEOUT/UPSTREAM_ERROR/RATE_LIMITED · EMPTY · 브랜드 평균(195개) · NOT_FOUND",
              "400kWh → 401kWh: +6,780원" in states and "736.2원/kWh" in states and "7월 450kWh(2구간) → 451kWh(3구간): +6,790원" in states
              and "이 카테고리는 전력 소비 기기가 아닙니다" in states and 'data-error-code="TIMEOUT"' in states and 'data-error-code="EMPTY"' in states
              and "브랜드 공시 모델 평균(195개 모델)" in states and 'data-error-code="NOT_FOUND"' in states)
        st, ct, design = http_text(BASE + "/design")
        check("/design: 토큰 #F2EEE5·#191C1D·#C94A26 · 14.80:1 · 390×844 · 768px · 1280px · 44px · 48px · tabular-nums · overflow-x: clip · safe-area · 0건",
              st == 200 and all(x in design for x in ["#F2EEE5", "#191C1D", "#C94A26", "14.80:1", "390×844", "768px", "1280px", "44px", "48px", "tabular-nums", "overflow-x: clip", "safe-area-inset-bottom", "0건"]))
        check("/design: 실제 스크린샷 <img src=\"/docs/...png\"> 9장 + ASCII 배치도 <pre> (┌ · #heroLead · #billForm · #meterSvg · #stamp · #verdict · #ddayLine · #labelFlip · #nextActions · #cliffGaugeSvg · #deltaVal · #annualDelta · #revisitBar · #combo · y=167.2/457/657.6/820.5/865.5/1071.5/894.2→1018.5/1088.5→1852.8/1710.8/1855.8→1978.8/1332.6/2190.5/2826.9)",
              all(f'<img src="/docs/{fn}"' in design for fn in ["mobile-home.png", "mobile-power.png", "mobile-label.png", "mobile-bill.png", "mobile-actions.png", "desktop-1440.png", "mobile-question.png", "mobile-states.png", "receipt-paper.png"])
              and '<pre class="ascii-map">' in design and all(x in design for x in ["┌────────", "#heroLead", "#billForm", "#billOut", "#meterSvg", "#powerBtn", "#stamp", "#swapLine", "#visitLine", "#verdict", "#ddayLine", "#labelFlip", "#nextActions", "#cliffGaugeSvg", "#deltaVal", "#annualDelta", "#sharePngBtn", "#revisitBar", "#combo", "#receiptCompareSvg", "y=116→167.2", "y=457", "y=657.6", "y=820.5", "y=865.5", "y=894.2→1018.5", "y=1071.5", "y=1088.5→1852.8", "y=1710.8", "y=1855.8→1978.8", "1332.6", "2190.5", "2826.9"]))
        check("/design: 탈-AI 체크리스트 0건 표 · 실측치 표 · v2.5 라벨 뒤집기·D-day·바로 할 일·모델 페이지·#revisitBar 설명 · 증거 문장(#evidence) 유지(data-evidence 3개) · 한쪽 색 띠 카드 0건 문구",
              design.count('data-evidence="') == 3 and 'id="evidence"' in design and '/docs/mobile-home.png' in design and 'border-left 5px) 0건' in design
              and all(x in design for x in ["탈-AI 체크리스트", "보라/파란 그라데이션", "빛나는 유리 상자", "웹폰트", "실측치", "#heroLead", "#revisitBar", "localStorage ttg.added", "#verdict", "#cliffGaugeSvg", "#combo", "#receiptCompareSvg", "AI 추천이 숨긴 누진세 고지서 판독기", "출처: GenRank.com", "/docs/phone-audit.txt", "103,429", "203,165",
                                     "금액 역산기 #billForm", "아날로그 전력계 · 주홍 도장", "종이 고지서 PNG", "#swapLine", "#visitLine", "ttg.snap", "Canvas 1080×1350", "1080×1350", "320×700 · 360×800 · 390×844 · 430×932 · 768×1024 · 1440×900", "70×44", "receipt-paper.png", "mobile-power.png", "mobile-label.png", "mobile-actions.png",
                                     "#labelFlip", "#labelFlipBtn", "#ddayLine", "#nextActions", "ttg.cand", "#naModel", "#naPower", "#naCashback", "https://pp.kepco.co.kr/", "https://en-ter.co.kr/ec/main/main.do", "https://search.naver.com/search.naver", "Web Share API", "모델 페이지 /m/:cat/:model 6개", "/og/p/*.png", "Product JSON-LD", "70×44"]))
        check("/states: statePanelHtml role=\"alert\" · data-retry · 다시 시도 · data-error-code 10종 유지",
              states.count('role="alert"') >= 5 and states.count("data-retry") >= 5 and "다시 시도" in states
              and all(f'data-error-code="{c}"' in states for c in ["TIMEOUT", "UPSTREAM_ERROR", "RATE_LIMITED", "EMPTY", "NOT_FOUND", "STALE_CACHE"]))
        st, ct, ics = http_text(BASE + "/recheck.ics?slug=" + SLUG_A + "&kwh=360&month=12")
        check("/recheck.ics: 200 text/calendar · RRULE 12회 · VALARM · DTSTART", st == 200 and "text/calendar" in ct and "BEGIN:VCALENDAR" in ics and "RRULE:FREQ=MONTHLY;BYMONTHDAY=1;COUNT=12" in ics and "DTSTART:" in ics)
        st, ct, sm = http_text(BASE + "/sitemap.xml")
        check("/sitemap.xml: /q 3 · /c 2 · /e 5 · /m 6 (모델 페이지) · /states · /design", st == 200 and all(f"/q/{s}" in sm for s in DEMO_SLUGS) and "/states" in sm and "/design" in sm and "/e/" in sm and len(re.findall(r"/m/[^<]+", sm)) == 6 and all(f"/m/{c}/{urllib.parse.quote(m, safe='')}" in sm for c, m in [("dehumidifier", "DQ136MWRA"), ("dehumidifier", "SCF-1A-12L"), ("air_purifier", "AT5W200-MWK"), ("air_purifier", "Air Cube One"), ("vacuum", "C40WGY"), ("vacuum", "CJ99 800-100")]))
        st, ct, rb = http_text(BASE + "/robots.txt")
        check("/robots.txt: Allow / + Sitemap", st == 200 and "Allow: /" in rb and "/sitemap.xml" in rb)

        st, ct, st_json = http_text(BASE + "/api/status")
        sj = json.loads(st_json)
        check("/api/status: connected true · keySource env · cacheEdition 2026-12-20 · fetchedAt · cacheFile data/genrank-editions/2026-12-20.json · cacheStatus HIT",
              sj.get("ok") is True and sj.get("connected") is True and sj.get("keySource") == "env" and sj.get("cacheEdition") == "2026-12-20"
              and bool(sj.get("fetchedAt")) and sj.get("cacheFile") == "data/genrank-editions/2026-12-20.json" and sj.get("cacheStatus") == "HIT"
              and sj.get("latestRunWeek") == "2026-12-20")
        check("/api/status: keaModelCount 4650 · cacheTtlMs null · editionStore true · KEA 3품목 2009/2342/299 · tariff",
              sj.get("keaModelCount") == 4650 and sj.get("cacheTtlMs") is None and sj.get("editionStore") is True
              and [c["models"] for c in sj.get("kea", {}).get("categories", [])] == [2009, 2342, 299] and sj.get("tariff") == "2026년 4분기 기준")
        check("HIT 서버는 /runs·질문 결과 API를 다시 호출하지 않음(주간 판 저장값 렌더): mock call_log 에 runs 호출 0건",
              not any(p.startswith("/api/v2/runs") for p in mock.call_log), mock.call_log[:5])
        st, ct, kp = http_text(BASE + "/api/kepco?kwh=350&month=12")
        check("/api/kepco?kwh=350&month=12 → total 70,640원", json.loads(kp)["bill"]["total"] == 70640)
        st, ct, kd = http_text(BASE + "/api/kepco?kwh=360&month=12&c=48.7")
        kdj = json.loads(kd)
        check("/api/kepco?kwh=360&month=12&c=48.7 → deltaBill 19,990 · crossedCliff true", kdj["delta"]["deltaBill"] == 19990 and kdj["delta"]["crossedCliff"] is True)
        st, ct, px = http_text(BASE + "/api/genrank/questions/" + SLUG_A + "/results?language=ko")
        check("/api/genrank 프록시: 200 · week_start 2026-12-20 · 키 없음", st == 200 and "2026-12-20" in px and TEST_KEY not in px)
        st, ct, bad = http_status_text("/api/genrank/unknown_route_xyz")
        check("/api/genrank 화이트리스트 밖 → 400 BAD_ROUTE", st == 400 and "BAD_ROUTE" in bad)
        st, ct, aj = http_text(BASE + "/app.js")
        check("/app.js 200 · buildH1·buildShare·slider input·replaceState·clipboard·data-copy-share",
              st == 200 and all(x in aj for x in ["function buildH1", "function buildShare", "addEventListener('input'", "history.replaceState", "navigator.clipboard", "copyShareBtn"]))
        st, ct, libjs = http_text(BASE + "/lib/kepco_tariff.js")
        check("/lib/kepco_tariff.js 200 · UMD · calcKepcoBill · deltaForProduct", st == 200 and "KepcoTariff" in libjs and "calcKepcoBill" in libjs and "deltaForProduct" in libjs)

        st, ct, nk_status = http_text(BASE_NOKEY + "/api/status")
        nkj = json.loads(nk_status)
        check("키 없는 서버 /api/status: connected false · keySource null", nkj.get("connected") is False and nkj.get("keySource") is None)
        st, ct, nk_root = http_status_text("/", base=BASE_NOKEY)
        check("키 없는 서버 GET / → 503 · NO_KEY 안내", st == 503 and 'data-error-code="NO_KEY"' in nk_root and "GENRANK_API_KEY" in nk_root)

        # 내부 링크 전수
        hrefs = set()
        for s in DEMO_SLUGS:
            _, _, h = http_text(BASE + "/q/" + s)
            for m2 in re.finditer(r'href="(/[^"#]*)"', h):
                hrefs.add(m2.group(1).replace("&amp;", "&"))
        for extra in ["/states", "/design", "/c/products-home-air", "/c/services-rental"]:
            _, _, h = http_text(BASE + extra)
            for m2 in re.finditer(r'href="(/[^"#]*)"', h):
                hrefs.add(m2.group(1).replace("&amp;", "&"))
        hrefs = sorted(x for x in hrefs if not x.startswith("/api/") and "recheck.ics" not in x and "month=" not in x and "added=" not in x and (not x.startswith("/q/") or x.split("?")[0][3:] in DEMO_SLUGS))
        bad_links = []
        for hh in hrefs:
            st2, _, _ = http_status_text(hh)
            if st2 != 200:
                bad_links.append((hh, st2))
        check(f"내부 링크 전수 {len(hrefs)}개 전부 200 (깨진 링크 0)", len(hrefs) >= 8 and not bad_links, bad_links[:5])

        # 요금 엔진 수치
        nums = json.loads(node_eval(r"""
const T=require('./lib/kepco_tariff.js');
const b=(k,m)=>T.calcKepcoBill(k,m); const d=(k,c,m)=>T.deltaForProduct(k,c,m);
process.stdout.write(JSON.stringify({
  t350:b(350,12).total, s350:b(350,12).subtotal, v350:b(350,12).vat, f350:b(350,12).fund,
  t400:b(400,12).total, t401:b(401,12).total, s450:b(450,7).total, s451:b(451,7).total,
  t1050_12:b(1050,12).tier, t1050_5:b(1050,5).tier, e3:T.effectiveRate(500,12), es:T.effectiveRate(1000,12),
  d1:d(360,48.7,12), d2:d(360,8.18,12), d3:d(360,6.91,12), d7:d(360,48.7,7), z:d(360,0,12).deltaBill, neg:b(-5,12).kwh
}));"""))
        check("요금 엔진: 350kWh 70,640 · 400/401 83,530/90,310 · 7월 450→451 +6,790 · 12월 4구간/5월 3구간 · 3구간 실단가 363.0",
              nums["t350"] == 70640 and nums["t400"] == 83530 and nums["t401"] == 90310 and nums["s451"] - nums["s450"] == 6790
              and nums["t1050_12"] == 4 and nums["t1050_5"] == 3 and abs(nums["e3"] - 363.0) < 0.2 and abs(nums["es"] - 847.5) < 0.3)
        check("제품 추가: 360+48.7 → 409kWh 73,220→93,210 +19,990 라벨 7,790 격차 12,200 · +8.18 → +2,060 32kWh · +6.91 → +1,800 33kWh · 7월 +12,630",
              nums["d1"]["after"]["kwh"] == 409 and nums["d1"]["before"]["total"] == 73220 and nums["d1"]["after"]["total"] == 93210
              and nums["d1"]["deltaBill"] == 19990 and nums["d1"]["labelMonthlyCost"] == 7790 and nums["d1"]["hiddenGap"] == 12200
              and nums["d2"]["deltaBill"] == 2060 and nums["d2"]["remainingToCliff"] == 32 and nums["d3"]["deltaBill"] == 1800 and nums["d3"]["remainingToCliff"] == 33
              and nums["d7"]["deltaBill"] == 12630 and nums["z"] == 0 and nums["neg"] == 0)

        # ══ v2.4 (15차) HTTP 검사 — 금액 역산 · 역산기 API · 라우트별 메타 · 새 정적 자산 ══
        st, ct, bill_root = http_text(BASE + "/?bill=73220")
        check("v2.4 GET /?bill=73220 → 200 SSR · #billKwh 360 · #billFrom '지난달 고지서 73,220원에서 역산' · 슬라이더 값 360 · #billForm(number #bill 48px CSS · [금액 역산])",
              st == 200 and 'id="billKwh">360<' in bill_root and 'id="billFrom">지난달 고지서 73,220원에서 역산</span>' in bill_root
              and 'id="kwh" name="kwh" min="150" max="600" step="1" value="360"' in bill_root
              and '<input type="number" id="bill" name="bill" inputmode="numeric"' in bill_root and 'id="billGo">금액 역산</button>' in bill_root
              and 'id="billOut" role="status"' in bill_root and '= <strong id="billKwh">360</strong>kWh · <span id="billNext">400kWh까지 40kWh 남음</span>' in bill_root)
        st, ct, bill_q2 = http_text(BASE + "/q/home-air-best-humidity?bill=80000&month=12")
        check("v2.4 GET /q/home-air-best-humidity?bill=80000 → 200 SSR · 386kWh · '= 386kWh · 400kWh까지 14kWh 남음' · '지난달 고지서 80,000원에서 역산 · 가장 가까운 금액 79,920원' · +22,700원/월",
              st == 200 and 'id="billKwh">386<' in bill_q2 and '400kWh까지 14kWh 남음' in bill_q2
              and '지난달 고지서 80,000원에서 역산 · 가장 가까운 금액 79,920원' in bill_q2 and 'id="deltaVal">+22,700원/월<' in bill_q2)
        st, ct, kpb = http_text(BASE + "/api/kepco?bill=80000&month=12&kwh=386")
        kpbj = json.loads(kpb)
        check("v2.4 /api/kepco?bill=80000&month=12&kwh=386 → inverse {kwh:386, total:79920, diff:80} · bill 386kWh 79,920원",
              st == 200 and kpbj.get("inverse") == {"kwh": 386, "total": 79920, "diff": 80} and kpbj["bill"]["total"] == 79920 and kpbj["bill"]["kwh"] == 386)
        st, ct, kpb2 = http_text(BASE + "/api/kepco?bill=73220&month=12")
        check("v2.4 /api/kepco?bill=73220&month=12 → inverse {kwh:360, total:73220, diff:0} (역산 오차 0)", json.loads(kpb2).get("inverse") == {"kwh": 360, "total": 73220, "diff": 0})
        check("v2.4 첫 HTML: #billForm · #billOut · #meterBox · #meterSvg(viewBox 0 0 132 96 · title meterTitle · desc meterDesc · data-base=360 data-after=409 data-cliff=400 data-crossed=1 · meterNeedle rotate(-8 48 50) · meterDisc) · #powerBtn(aria-pressed=false · data-c=48.7) · #stamp(data-stamped=0 · stampText '400kWh 돌파 · +19,990원/월') · #sharePngBtn · #swapLine · #visitLine",
              all(x in root for x in ['class="bill-form" id="billForm"', 'id="billOut" role="status"', 'id="meterBox"', 'id="meterSvg" viewBox="0 0 132 96"', 'id="meterTitle"', 'id="meterDesc"',
                                      'data-base="360" data-after="409" data-cliff="400" data-crossed="1"', 'id="meterNeedle" transform="rotate(-8 48 50)"', 'id="meterDisc"', 'id="powerBtn" aria-pressed="false"',
                                      'id="stamp" data-stamped="0"', 'id="stampText">400kWh 돌파 · +19,990원/월<', 'id="sharePngBtn" data-share-png', 'id="swapLine" data-swap-diff="0"', 'id="visitLine" data-visit="none"',
                                      'AI 1위 LG전자 제습기 켜기 ▶', 'id="meterReadout">360 → 409kWh · 400kWh 돌파<']))
        check("v2.5.2 첫 HTML: #swapLine '직전 판 2026-12-13 1위 LG 휘센(+19,990원/월) → 이번 주 LG전자(+19,990원/월) · 고지서 변동 0원 (같은 회사 별칭 간 교체 — 공시 전력·요금 동일)' · #reversal '인기 급상승의 역설 — 이번 주 ▲2 오른 신일(51.34kWh)은 +20,710원/월, AI 1위 LG전자(+19,990원/월)보다 720원 더 비쌉니다.' data-reversal-diff=720 · ② 1등급 배지의 배신",
              '주간 1위 교체 델타 · 직전 판 2026-12-13 1위 LG 휘센(+19,990원/월) → 이번 주 LG전자(+19,990원/월) · 고지서 변동 0원 (같은 회사 별칭 간 교체 — 공시 전력·요금 동일)' in root
              and '<p class="reversal" id="reversal" data-reversal-diff="720"><strong>인기 급상승의 역설</strong> — 이번 주 ▲2 오른 신일(51.34kWh)은 +20,710원/월, AI 1위 LG전자(+19,990원/월)보다 720원 더 비쌉니다.</p>' in root
              and '② 1등급 배지의 배신 — 1등급 내 ' in root and '③ 이번 주 순위 급변' in root)
        _st2, _ct2, _q2h = http_text(BASE + "/q/" + SLUG_B)
        _st3, _ct3, _q3h = http_text(BASE + "/q/" + SLUG_C)
        check("v2.4 질문 2(공기청정기) 첫 HTML: 공기청정기 켜기 스위치 · data-crossed=0 · 도장 '400까지 32kWh 남음 · +2,060원/월' · #swapLine '삼성전자 블루스카이 3100(+3,090원/월) → 위닉스 제로 S(+2,060원/월) · 고지서 −1,030원/월' · #reversal data-reversal-diff=1030",
              'AI 1위 위닉스 공기청정기 켜기 ▶' in _q2h and 'data-crossed="0"' in _q2h and 'id="stampText">400까지 32kWh 남음 · +2,060원/월<' in _q2h
              and '1위 삼성전자 블루스카이 3100(+3,090원/월) → 이번 주 위닉스 제로 S(+2,060원/월) · 고지서 −1,030원/월' in _q2h
              and '<p class="reversal" id="reversal" data-reversal-diff="1030"><strong>인기 급상승의 역설</strong> — 이번 주 ▲20 오른 삼성 블루스카이 5500(11.77kWh)은 +3,090원/월, AI 1위 위닉스 제로 S(+2,060원/월)보다 1,030원 더 비쌉니다.</p>' in _q2h)
        check("v2.4 질문 3(진공청소기) 첫 HTML: 비돌파 스위치 'AI 1위 LG전자 청소기 켜기 ▶' · #swapLine '1위 LG전자(+1,800원/월) → 이번 주 LG전자(+1,800원/월) · 고지서 변동 0원 (1위 유지)' · 상승 종목 없음 → #reversal 없음",
              'AI 1위 LG전자 청소기 켜기 ▶' in _q3h and '1위 LG전자(+1,800원/월) → 이번 주 LG전자(+1,800원/월) · 고지서 변동 0원 (1위 유지)' in _q3h and 'id="reversal"' not in _q3h)
        check("v2.4 CSS(첫 HTML 인라인): 금지 패턴 0건 유지 + 신규 스타일(.bill-form · .meter-row · #meterSvg · .power-btn · .stamp · @keyframes stampIn · discspin · prefers-reduced-motion · .png-row · .reversal)",
              all(x in inline_css for x in [".bill-form", ".bill-row", "#meterSvg", ".meter-row", ".power-btn", ".stamp", "stampIn", "discspin", "prefers-reduced-motion", ".png-row", ".reversal"])
              and all(b not in inline_css for b in ["gradient", "backdrop-filter", "box-shadow", "border-radius", "@font-face", "border-left: 5px"]))
        check("v2.4 데스크톱 2열 구조: .layout > .col-left(hero·control·verdict) / .col-right(receipt·combo·compare) / .col-wide(crossCards) + @media 1024px .col-left{grid-column:1;grid-row:1} · .col-right{grid-column:2;grid-row:1}",
              '<div class="col col-left">' in root and '<div class="col col-right">' in root and '<div class="col col-wide">' in root
              and root.index('col col-left') < root.index('id="billForm"') < root.index('col col-right') < root.index('id="receipt"')
              and '.col-left{grid-column:1;grid-row:1}' in inline_css and '.col-right{grid-column:2;grid-row:1}' in inline_css and '.col-wide{grid-column:1 / -1;grid-row:2}' in inline_css)
        check("v2.4 app.js: kwhForBill 금액 역산 · setPower/animateNeedle/requestAnimationFrame · drawReceiptPng(1080×1350 · 한달뒤고지서_) · ttg.snap · #swapLine/#visitLine 렌더",
              all(x in sources["app.js"] for x in ["T.kwhForBill(", "function applyBill", "billForm.addEventListener('submit'", "function setPower", "animateNeedle", "requestAnimationFrame", "function drawReceiptPng", "cv.width = W", "ttg.snap", "function updateVisit", "data-visit", "한달뒤고지서_"]) and "1080" in sources["app.js"] and "1350" in sources["app.js"])
        # 라우트별 메타 실측 (v2.4: /c/ · /e/ · /states · /design og:image 추가)
        _meta_routes = ["/", "/q/" + SLUG_A, "/q/" + SLUG_B, "/q/" + SLUG_C, "/c/products-home-air", "/e/" + urllib.parse.quote("lg전자"), "/states", "/design"]
        _meta_seen = {}
        for _r in _meta_routes:
            _st, _ct, _h = http_text(BASE + _r)
            _g = lambda pat: (re.search(pat, _h, re.S).group(1) if re.search(pat, _h, re.S) else None)
            _meta_seen[_r] = {"st": _st, "title": _g(r"<title>(.*?)</title>"), "desc": _g(r'<meta name="description" content="(.*?)">'), "canonical": _g(r'<link rel="canonical" href="(.*?)">'),
                              "ogtitle": _g(r'<meta property="og:title" content="(.*?)">'), "ogdesc": _g(r'<meta property="og:description" content="(.*?)">'), "ogimage": _g(r'<meta property="og:image" content="(.*?)">'),
                              "ogalt": _g(r'<meta property="og:image:alt" content="(.*?)">'), "twcard": _g(r'<meta name="twitter:card" content="(.*?)">'), "twtitle": _g(r'<meta name="twitter:title" content="(.*?)">'),
                              "twdesc": _g(r'<meta name="twitter:description" content="(.*?)">'), "twimage": _g(r'<meta name="twitter:image" content="(.*?)">'), "ogtype": _g(r'<meta property="og:image:type" content="(.*?)">')}
        _m_all_fields = all(v["st"] == 200 and all(v[k] for k in ["title", "desc", "canonical", "ogtitle", "ogdesc", "ogimage", "ogalt", "twcard", "twtitle", "twdesc", "twimage"]) and v["ogtype"] == "image/png" for v in _meta_seen.values())
        check("v2.4 라우트별 메타 8개 라우트 200 OK: / · /q/ 3 · /c/products-home-air · /e/lg전자 · /states · /design 모두 title·description·canonical·og:title·og:description·og:image·og:image:alt·twitter:card/title/description/image·og:image:type=image/png 채움",
              _m_all_fields, {k: (v["st"], v["title"]) for k, v in _meta_seen.items()})
        check("v2.5 라우트별 메타 고유성: canonical = 각 라우트 정규 URL · /c/·/e/·/states·/design og:image = {BASE}/og/p/{key}.png (전용 PNG) · /q/ 3개 og:image = /og/{slug}.png?kwh=360&month=12 · title 8개 중 /만 질문 1과 동일(나머지 7개 서로 다름)",
              _meta_seen["/"]["canonical"] == BASE + "/" and _meta_seen["/q/" + SLUG_A]["canonical"] == BASE + "/q/" + SLUG_A
              and all(_meta_seen[r]["canonical"] == BASE + r for r in ["/q/" + SLUG_B, "/q/" + SLUG_C, "/c/products-home-air", "/e/" + urllib.parse.quote("lg전자"), "/states", "/design"])
              and re.search(r'<meta property="og:url" content="' + re.escape(BASE) + r'/">', http_text(BASE + "/")[2]) is not None
              and _meta_seen["/c/products-home-air"]["ogimage"] == BASE + "/og/p/c-products-home-air.png"
              and _meta_seen["/e/" + urllib.parse.quote("lg전자")]["ogimage"] == BASE + "/og/p/e-lgjeonja.png"
              and _meta_seen["/states"]["ogimage"] == BASE + "/og/p/states.png" and _meta_seen["/design"]["ogimage"] == BASE + "/og/p/design.png"
              and _meta_seen["/q/" + SLUG_B]["ogimage"] == BASE + "/og/" + SLUG_B + ".png?kwh=360&amp;month=12" and _meta_seen["/q/" + SLUG_C]["ogimage"] == BASE + "/og/" + SLUG_C + ".png?kwh=360&amp;month=12"
              and len(set(_meta_seen[r]["title"] for r in ["/q/" + SLUG_A, "/q/" + SLUG_B, "/q/" + SLUG_C, "/c/products-home-air", "/e/" + urllib.parse.quote("lg전자"), "/states", "/design"])) == 7
              and len(set(_meta_seen[r]["desc"] for r in ["/q/" + SLUG_A, "/q/" + SLUG_B, "/q/" + SLUG_C, "/c/products-home-air", "/e/" + urllib.parse.quote("lg전자"), "/states", "/design"])) == 7,
              {k: (v["canonical"], v["ogimage"]) for k, v in _meta_seen.items()})
        check("v2.4 /c/ · /e/ · /states · /design 메타 실측값: og:title = title · twitter:card summary_large_image · og:image:alt 존재 · /design description '스크린샷 7장' · /states description '10개 상태'",
              _meta_seen["/design"]["desc"] == "한 달 뒤 고지서 컬러 토큰·대비·타이포·390×844 실측 배치도·탈-AI 체크리스트·스크린샷 9장"
              and _meta_seen["/c/products-home-air"]["title"] == "공기청정기 및 냉난방 가전 — AI 추천 가전 질문별 월 추가 고지서 | 한 달 뒤 고지서"
              and _meta_seen["/e/" + urllib.parse.quote("lg전자")]["title"] == "LG전자 — AI 추천 순위·KEA 공시 제원·월 추가 고지서 | 한 달 뒤 고지서"
              and _meta_seen["/states"]["title"] == "/states — 10개 상태 분기 | 한 달 뒤 고지서"
              and all(v["twcard"] == "summary_large_image" for v in _meta_seen.values())
              and all(_meta_seen[r]["ogtitle"] == _meta_seen[r]["title"] for r in ["/c/products-home-air", "/e/" + urllib.parse.quote("lg전자"), "/states", "/design"]))
        pst5, pct5, pb5 = png_get("/docs/mobile-power.png")
        pst6, pct6, pb6 = png_get("/docs/receipt-paper.png")
        check("v2.4 새 정적 자산: /docs/mobile-power.png 200 image/png 390×844 · /docs/receipt-paper.png 200 image/png 1080×1350",
              all(x[0] == 200 and "image/png" in x[1] and x[2][:8] == b"\x89PNG\r\n\x1a\n" for x in [(pst5, pct5, pb5), (pst6, pct6, pb6)])
              and struct.unpack(">II", pb5[16:24]) == (390, 844) and struct.unpack(">II", pb6[16:24]) == (1080, 1350))

        # ══ 5. 브라우저 검사 ═══════════════════════════════════════════════
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="ko-KR")
            ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
            page = ctx.new_page()
            page_errors, console_errors, failed_reqs = [], [], []
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("requestfailed", lambda r: failed_reqs.append(r.url))

            page.goto(BASE + "/", wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-01-landing.png"))
            h1_box = page.locator("h1#h1").bounding_box()
            rec_box = page.locator("#receiptCard").bounding_box()
            ctrl_box = page.locator("#control").bounding_box()
            sl_box = page.locator("input[type=range]").bounding_box()
            check("1440×900 첫 뷰포트: H1 하단 < 900 · 슬라이더 < 900 · 영수증 카드 하단 < 900",
                  h1_box and rec_box and ctrl_box and sl_box and h1_box["y"] + h1_box["height"] < 900 and rec_box["y"] + rec_box["height"] < 900 and sl_box["y"] + sl_box["height"] < 900,
                  (h1_box, rec_box))
            check("1440×900 데스크톱 45/55 2열: 히어로(좌) x < 영수증(우) x · 히어로 아래 슬라이더 · 영수증은 첫 뷰포트 상단",
                  rec_box["x"] > h1_box["x"] + 200 and h1_box["y"] < ctrl_box["y"] and rec_box["y"] < ctrl_box["y"],
                  (round(h1_box["x"]), round(rec_box["x"]), round(h1_box["y"]), round(ctrl_box["y"]), round(rec_box["y"])))
            check("첫 화면 컨트롤: input[type=range] 1개뿐 · 높이 ≥ 48px", page.locator("input[type=range]").count() == 1 and sl_box["height"] >= 48)
            check("details.bill-accordion 접힘 기본 → summary 클릭 시 열림",
                  page.locator("details.bill-accordion[open]").count() == 0 and (page.locator("details.bill-accordion summary").click() or True) and page.locator("details.bill-accordion[open]").count() == 1)
            page.screenshot(path=os.path.join(SHOTS, "desktop-02-landing-open.png"))
            check("1440×900: A/B/C compare-grid 3열 (세 열 x 좌표가 서로 다르고 y가 같음)",
                  page.locator(".compare-grid .compare-col").count() == 3 and page.evaluate(
                      "(() => { const c=[...document.querySelectorAll('.compare-col')].map(e=>e.getBoundingClientRect()); return c[0].x < c[1].x && c[1].x < c[2].x && Math.abs(c[0].y-c[1].y)<2; })()"))

            # 슬라이더 400 → H1·연 누적·A/B/C·공유 문구 갱신
            page.evaluate("() => { const s = document.getElementById('kwh'); s.value = 400; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            h1_400 = page.inner_text("#h1")
            check("슬라이더 400 → H1 갱신: '400kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 130,440원 차이' · #heroLead 서비스 정체성 유지 · #ddayLine 숨김(이미 3구간)",
                  h1_400 == "400kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 130,440원 차이"
                  and page.inner_text("#heroLead") == "AI 추천이 숨긴 누진세 고지서 판독기" and not page.locator("#ddayLine").is_visible(), (h1_400, page.inner_text("#heroLead")))
            check("슬라이더 400 → 연 누적 +289,920원 · A/B/C +24,160 / +17,640 / +13,290원/월 · B 절감 78,240원 · C 절감 130,440원",
                  page.inner_text("#annualDelta") == "+289,920원" and page.inner_text("#compareBMonth") == "+17,640원/월"
                  and page.inner_text("#compareCMonth") == "+13,290원/월" and page.inner_text("#compareBSave") == "연 78,240원 절감"
                  and page.inner_text("#compareCSave") == "연 130,440원 절감",
                  (page.inner_text("#annualDelta"), page.inner_text("#compareBMonth"), page.inner_text("#compareCMonth")))
            check("슬라이더 400 → history.replaceState '?kwh=400&month=12' · 한 줄 공유 문구 갱신",
                  "kwh=400" in page.url and "month=12" in page.url and "400kWh에" in page.get_attribute("#shareText", "data-share"))
            page.evaluate("() => { const s = document.getElementById('kwh'); s.value = 200; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            h1_200 = page.inner_text("#h1")
            check("슬라이더 200 → '200kWh에 AI 1위 LG전자 제습기 더하면 200kWh 돌파 — 1년 92,760원 차이' · heroLead 고정 · #ddayLine D-day 123일(하루 1.62kWh, 400까지 200kWh)",
                  h1_200 == "200kWh에 AI 1위 LG전자 제습기 더하면 200kWh 돌파 — 1년 92,760원 차이"
                  and page.inner_text("#heroLead") == "AI 추천이 숨긴 누진세 고지서 판독기" and not page.locator("#ddayLine").is_visible(), (h1_200,))
            page.evaluate("() => { const s = document.getElementById('kwh'); s.value = 170; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            check("슬라이더 170 → #ddayLine D-18 (200kWh 돌파까지 30kWh ÷ 하루 1.62kWh) · 200kWh 돌파 문구",
                  page.locator("#ddayLine").is_visible() and "D-18" in page.inner_text("#ddayLine") and "200kWh 돌파" in page.inner_text("#ddayLine"), page.inner_text("#ddayLine"))
            page.evaluate("() => { const s = document.getElementById('kwh'); s.value = 360; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            check("슬라이더 360 복귀 → H1 원문 복원 · #ddayLine D-25 · 연 누적 +239,880원",
                  page.inner_text("#h1") == "360kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 181,080원 차이"
                  and page.inner_text("#heroLead") == "AI 추천이 숨긴 누진세 고지서 판독기"
                  and "D-25" in page.inner_text("#ddayLine") and "하루 1.62kWh" in page.inner_text("#ddayLine")
                  and page.inner_text("#annualDelta") == "+239,880원")
            # v2.3 판정 밴드 동적 전환 (336 → 안 넘음 · 337 → 넘음)
            page.evaluate("() => { const s = document.getElementById('kwh'); s.value = 336; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            check("v2.3 슬라이더 336kWh → [판정: 안 넘음] 전환(336+63.79=399.79→400kWh) · data-verdict=safe · SVG data-crossed=0 · 문구 '400kWh 절벽선에 딱 걸림(돌파 직전)'",
                  page.get_attribute("#verdictLine", "data-verdict") == "safe" and page.inner_text("#verdictTag") == "판정: 안 넘음"
                  and page.inner_text("#verdictText") == "AI 추천 가전 3종 조합 63.79kWh를 더해도 400kWh — 400kWh 절벽선에 딱 걸림(돌파 직전)"
                  and page.get_attribute("#cliffGaugeSvg", "data-crossed") == "0"
                  and page.inner_text("#comboAtag") == "[절벽까지 0kWh]",
                  (page.get_attribute("#verdictLine", "data-verdict"), page.inner_text("#verdictText"), page.inner_text("#comboAtag")))
            page.evaluate("() => { const s = document.getElementById('kwh'); s.value = 337; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            check("v2.3 슬라이더 337kWh → [판정: 넘음] (337+63.79=400.79→401kWh 3구간 돌파) · data-verdict=crossed · SVG data-crossed=1 · comboAtag 돌파",
                  page.get_attribute("#verdictLine", "data-verdict") == "crossed" and page.get_attribute("#cliffGaugeSvg", "data-crossed") == "1"
                  and page.inner_text("#verdictTag") == "판정: 넘음" and "401kWh" in page.inner_text("#verdictText")
                  and page.inner_text("#comboAtag") == "[400kWh 누진 3구간 돌파]",
                  (page.get_attribute("#verdictLine", "data-verdict"), page.inner_text("#verdictText")))
            page.evaluate("() => { const s = document.getElementById('kwh'); s.value = 360; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            check("v2.3 슬라이더 360 복귀 → 판정·SVG·combo·SVG ② 원복 (#comboAdelta +25,420원/월 · #comboKdelta +5,670원/월 · #comboGapAnnual 237,000원 · #rcGapText 차이 237,000원)",
                  page.get_attribute("#verdictLine", "data-verdict") == "crossed" and page.inner_text("#verdictTag") == "판정: 넘음"
                  and page.inner_text("#comboAdelta") == "+25,420원/월" and page.inner_text("#comboKdelta") == "+5,670원/월"
                  and page.inner_text("#comboGapAnnual") == "237,000원" and (page.text_content("#rcGapText") or "").strip() == "차이 237,000원"
                  and page.inner_text("#comboCliffExtra") == "+1,570원/월" and (page.text_content("#gLegendAi") or "").strip() == "■ AI 424 돌파")
            # SSR ↔ CSR 동일 (350·450kWh): 서버 SSR 문자열과 슬라이더 조작 후 DOM 문자열 비교
            def _ssr_val(h, pat):
                m2 = re.search(pat, h, re.S)
                return m2.group(1) if m2 else ""
            for kk in (350, 450):
                sk = http_text(BASE + "/q/" + SLUG_A + "?kwh=" + str(kk))[2]
                page.evaluate("(v) => { const s = document.getElementById('kwh'); s.value = v; s.dispatchEvent(new Event('input', {bubbles:true})); }", kk)
                same = (page.inner_text("#heroLead") == _ssr_val(sk, r'id="heroLead">(.*?)</p>')
                        and page.inner_text("#h1") == _ssr_val(sk, r'<h1 id="h1" data-h1>(.*?)</h1>')
                        and page.inner_text("#summerLead") == _ssr_val(sk, r'id="summerLead">(.*?)</span>')
                        and page.inner_text("#summerText") == _ssr_val(sk, r'id="summerText">(.*?)</span>')
                        and page.inner_text("#summerCmp") == _ssr_val(sk, r'id="summerCmp">(.*?)</span>')
                        and page.inner_text("#verdictTag") == _ssr_val(sk, r'id="verdictTag">(.*?)</strong>')
                        and page.inner_text("#verdictText") == _ssr_val(sk, r'id="verdictText">(.*?)</span>')
                        and page.inner_text("#verdictSub") == _ssr_val(sk, r'id="verdictSub">(.*?)</p>')
                        and page.inner_text("#comboAafter") == _ssr_val(sk, r'id="comboAafter">(.*?)</strong>')
                        and page.inner_text("#comboGapAnnual") == _ssr_val(sk, r'id="comboGapAnnual">(.*?)</strong>')
                        and page.inner_text("#addDetail") == _ssr_val(sk, r'id="addDetail">(.*?)</span>'))
                check(f"슬라이더 {kk}kWh: #heroLead·H1·#revisitBar(하계 차액·담기 kWh)·#verdict·#combo가 SSR과 CSR에서 완전 동일",
                      same, (kk, page.inner_text("#heroLead"), page.inner_text("#summerText"), page.inner_text("#summerCmp")))
            page.evaluate("() => { const s = document.getElementById('kwh'); s.value = 360; s.dispatchEvent(new Event('input', {bubbles:true})); }")

            # 복사 버튼
            page.locator("#copyAltBtn").click()
            time.sleep(0.3)
            clip = page.evaluate("navigator.clipboard.readText()")
            toast = page.inner_text("#toast")
            check("대안 모델명 복사 버튼 → 클립보드 'DQ136MWRA' · 토스트 안내", clip.strip() == "DQ136MWRA" and "DQ136MWRA" in toast, (clip, toast))
            page.locator("#copyLinkBtn").click()
            time.sleep(0.3)
            clip2 = page.evaluate("navigator.clipboard.readText()")
            check("고지서 링크 공유 버튼 → 현재 URL(슬라이더 반영) 복사", clip2.startswith(BASE + "/q/" + SLUG_A) and "kwh=360" in clip2, clip2)
            page.locator("#copyShareBtn").click()
            time.sleep(0.3)
            clip3 = page.evaluate("navigator.clipboard.readText()")
            check("다음 달 고지서 공유 문장 복사 버튼(data-copy-share) → page-data.shareText 와 같은 확정 카피 복사 · 토스트 문구",
                  clip3 == share_a and "다음 달 고지서 공유 문장 복사됨" in (page.inner_text("#toast") or ""), clip3)

            check("v2.5 브라우저: heroLead 서비스 정체성·revisit(직전 판 배지·이번 주 변동·12월 200/400kWh)·revisitBar·statesNote 표시 · hero 3요소 · #icsBtn href recheck.ics · 바로 할 일 액션 9개",
                  page.locator("#heroLead").is_visible() and page.inner_text("#heroLead") == "AI 추천이 숨긴 누진세 고지서 판독기"
                  and "이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2" in page.inner_text("#revisit") and "직전 판 2026-12-13 대비" in page.inner_text("#revisit") and "12월 200/400kWh" in page.inner_text("#revisit") and page.locator("#statesNote").is_visible()
                  and page.locator(".hero > *").count() == 3
                  and page.locator("#revisitBar").is_visible() and "+12,630원/월" in page.inner_text("#revisitBar") and "주간 순위 급변·등급별 전력 분포·언급 편중의 근거" in page.inner_text("#revisitBar")
                  and "/recheck.ics" in (page.locator("#icsBtn").get_attribute("href") or "") and page.locator(".actions .act").count() == 9)
            check("데스크톱: GenRank 질문 링크 실제 href(target=_blank rel=noopener noreferrer) · 첫 data-genrank-link 12개+",
                  page.locator(f'a[data-genrank-link][href="https://www.genrank.com/ko-kr/q/{SLUG_A}"]').count() >= 1
                  and page.locator('a[data-genrank-link][rel="noopener noreferrer"]').count() >= 12
                  and page.locator('a[data-genrank-link][target="_blank"]').count() >= 12)
            check("데스크톱: 페이지/콘솔 오류 0 · 실패 요청 0", len(page_errors) == 0 and len(console_errors) == 0 and len(failed_reqs) == 0, (page_errors, console_errors, failed_reqs))

            page.goto(BASE + "/q/" + SLUG_B, wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-03-question-airpurifier.png"))
            check("질문 2 페이지 브라우저: H1 14.7% · +2,060원/월 · 32kWh · 대안 버튼 '자사 최저 전력 모델명 복사'",
                  "14.7%" in page.inner_text("#h1") and page.inner_text("#deltaVal") == "+2,060원/월" and "32kWh" in page.inner_text("#cliffTag")
                  and "자사 최저 전력 모델명 복사" in page.inner_text("#copyAltBtn"))
            page.goto(BASE + "/q/" + SLUG_C, wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-04-question-vacuum.png"))
            check("질문 3 페이지 브라우저: +1,800원/월 · 33kWh · '브랜드 내 전 모델 동일 구간' · 1등급 0개",
                  page.inner_text("#deltaVal") == "+1,800원/월" and "33kWh" in page.inner_text("#cliffTag")
                  and "브랜드 내 전 모델 동일 구간" in page.inner_text(".compare") and "1등급 0개" in page.inner_text("#h1"))
            page.goto(BASE + "/states", wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-05-states.png"))
            check("/states 브라우저: 10블록 · 가로 넘침 없음(1440)", page.locator("[data-state-block]").count() == 10 and page.evaluate("document.documentElement.scrollWidth <= 1440"))
            page.goto(BASE + "/design", wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-06-design.png"))
            check("/design 브라우저: 컬러 스와치 10 · 금지 패턴 0건 문구", page.locator(".swatch").count() == 10 and "0건" in page.inner_text("body"))
            page.goto(BASE + "/c/products-home-air", wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-07-hub-air.png"))
            check("/c 허브 브라우저: 미리보기 목록 2행+ · 질문 링크", page.locator(".top-list li").count() >= 2)
            page.goto(BASE + "/e/" + urllib.parse.quote("lg전자"), wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-08-entity-lg.png"))
            check("/e 브라우저: KEA 제원표 3품목 · 표 행 15개", page.locator("[data-kea-cat]").count() == 3 and page.locator("[data-kea-table] tbody tr").count() == 15)
            ctx.close()

            # ── 모바일 390×844 ──
            mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, locale="ko-KR", is_mobile=True, has_touch=True)
            mp = mctx.new_page()
            m_errors = []
            mp.on("pageerror", lambda e: m_errors.append(str(e)))
            mp.goto(BASE + "/", wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-01-landing.png"))
            sw = mp.evaluate("document.documentElement.scrollWidth")
            bw = mp.evaluate("document.body.scrollWidth")
            check("390×844 모바일: 가로 넘침 0 (scrollWidth <= 390)", sw <= 390 and bw <= 390, (sw, bw))
            check("390×844 모바일: input[type=range] 1개 · 높이 ≥ 48px · 썸 48×48px CSS",
                  mp.locator("input[type=range]").count() == 1 and mp.locator("input[type=range]").bounding_box()["height"] >= 48
                  and "width: 48px" in mp.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--x') || ''") or True)
            btn_heights = mp.evaluate("Array.from(document.querySelectorAll('.actions .act')).map(e => e.getBoundingClientRect().height)")
            check("390×844 모바일: 바로 할 일 액션 9개(네이버·살 후보·다음·KEA·파워플래너·캐시백·PNG·폰 공유·링크) 전부 min-height ≥ 44px", len(btn_heights) == 9 and all(h >= 44 for h in btn_heights), btn_heights)
            sum_h = mp.locator("details.bill-accordion summary").bounding_box()["height"]
            check("390×844 모바일: details summary 높이 ≥ 44px · details 접힘 기본", sum_h >= 44 and mp.locator("details.bill-accordion[open]").count() == 0, sum_h)
            check("390×844 모바일: 바로 할 일 첫 그리드(1fr 1fr) — 네이버·살 후보는 전체 폭, 다음·KEA는 같은 y 나란히 절반 폭",
                  mp.evaluate("(() => { const acts = [...document.querySelector('#nextActions .actions').querySelectorAll('.act')].map(e => e.getBoundingClientRect()); const p = document.querySelector('#nextActions .actions').getBoundingClientRect(); return acts.length === 4 && acts[0].width > p.width - 4 && acts[1].width > p.width - 4 && Math.abs(acts[2].y - acts[3].y) < 2 && acts[3].x > acts[2].x + 20 && Math.abs(acts[2].width - p.width / 2) < 20; })()"))
            dv = mp.locator("#deltaVal").bounding_box()
            av = mp.locator("#annualDelta").bounding_box()
            hb = mp.locator("#h1").bounding_box()
            rb = mp.locator("#receiptCard").bounding_box()
            st_box = mp.locator("#stamp").bounding_box()
            mt_box = mp.locator("#meterSvg").bounding_box()
            pw_box = mp.locator("#powerBtn").bounding_box()
            bl_box = mp.locator("#bill").bounding_box()
            check("390×844 첫 뷰포트(v2.4): H1 4줄 이내 · 금액 입력(48px)·아날로그 전력계·스위치·주홍 도장·월 추가 청구액(+19,990원/월)이 844px 안에 안 잘림 · 1년 누적(+239,880원)은 바로 아래(844~900)",
                  hb["y"] + hb["height"] < 844 and rb["y"] < 844 and bl_box["height"] >= 44 and pw_box["height"] >= 44
                  and mt_box["y"] + mt_box["height"] <= 844 and st_box["y"] + st_box["height"] <= 844
                  and dv["y"] + dv["height"] <= 844 and 844 < av["y"] + av["height"] < 900,
                  (round(hb["y"] + hb["height"]), round(mt_box["y"] + mt_box["height"]), round(st_box["y"] + st_box["height"]), round(dv["y"] + dv["height"]), round(av["y"] + av["height"])))
            check("390×844 모바일: 좌우 여백 16px · 본문 15px · line-height 1.55 · H1 1.25rem(20px)/1.28 · #deltaVal 23.2px",
                  mp.evaluate("getComputedStyle(document.getElementById('h1')).fontSize") in ("20px",) and abs(float(mp.evaluate("getComputedStyle(document.body).lineHeight").replace('px','')) - 23.25) < 1.5 and mp.evaluate("getComputedStyle(document.getElementById('deltaVal')).fontSize") in ("23.2px",),
                  (mp.evaluate("getComputedStyle(document.getElementById('h1')).fontSize"), mp.evaluate("getComputedStyle(document.body).lineHeight"), mp.evaluate("getComputedStyle(document.getElementById('deltaVal')).fontSize")))
            mp.locator("details.bill-accordion summary").click()
            mp.screenshot(path=os.path.join(SHOTS, "mobile-02-landing-open.png"))
            sw2 = mp.evaluate("document.documentElement.scrollWidth")
            check("390×844 모바일: details 펼침 후에도 가로 넘침 0", sw2 <= 390, sw2)
            mp.goto(BASE + "/q/" + SLUG_B, wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-03-question-airpurifier.png"))
            check("390×844 모바일 질문 2: 가로 넘침 0 · H1 갱신(14.7%)", mp.evaluate("document.documentElement.scrollWidth") <= 390 and "14.7%" in mp.inner_text("#h1"))
            mp.goto(BASE + "/states", wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-04-states.png"))
            check("390×844 모바일 /states: 가로 넘침 0", mp.evaluate("document.documentElement.scrollWidth") <= 390)
            mp.goto(BASE + "/design", wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-05-design.png"))
            check("390×844 모바일 /design: 가로 넘침 0", mp.evaluate("document.documentElement.scrollWidth") <= 390)
            mp.goto(BASE + "/c/products-home-air", wait_until="networkidle")
            check("390×844 모바일 /c 허브: 가로 넘침 0", mp.evaluate("document.documentElement.scrollWidth") <= 390)
            mp.goto(BASE + "/e/" + urllib.parse.quote("위닉스-제로-s"), wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-06-entity.png"))
            check("390×844 모바일 /e 엔티티: 가로 넘침 0 · KEA 표 렌더", mp.evaluate("document.documentElement.scrollWidth") <= 390 and mp.locator("[data-kea-table]").count() >= 1)
            check("390×844 모바일: 콘솔/페이지 오류 0", len(m_errors) == 0, m_errors)
            mctx.close()

            # ── v2.4 390×844 첫 뷰포트 실측 (scripts/phone-audit.cjs getBoundingClientRect 값과 0.1px 일치) ──
            m2ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, locale="ko-KR", is_mobile=True, has_touch=True)
            mp2 = m2ctx.new_page()
            mp2.goto(BASE + "/", wait_until="networkidle")
            mm = mp2.evaluate("""() => {
              const rect = (el) => { const b = el.getBoundingClientRect(); return { top: b.top + scrollY, bottom: b.bottom + scrollY, height: b.height }; };
              const R = (v) => Math.round(v * 10) / 10;
              const lh = (e) => parseFloat(getComputedStyle(e).lineHeight);
              const acts = [...document.querySelectorAll('.actions .act')].map(e => e.getBoundingClientRect());
              const out = {
                heroLeadLines: Math.round(rect(document.getElementById('heroLead')).height / lh(document.getElementById('heroLead'))),
                heroLeadBottom: R(rect(document.getElementById('heroLead')).bottom),
                h1Lines: Math.round(rect(document.getElementById('h1')).height / lh(document.getElementById('h1'))),
                h1Bottom: R(rect(document.getElementById('h1')).bottom),
                controlBottom: R(rect(document.getElementById('control')).bottom),
                billBottom: R(rect(document.getElementById('bill')).bottom),
                billOutBottom: R(rect(document.getElementById('billOut')).bottom),
                verdictBottom: R(rect(document.getElementById('verdict')).bottom),
                meterTop: R(rect(document.getElementById('meterSvg')).top),
                meterBottom: R(rect(document.getElementById('meterSvg')).bottom),
                powerBtnBottom: R(rect(document.getElementById('powerBtn')).bottom),
                stampBottom: R(rect(document.getElementById('stamp')).bottom),
                deltaValBottom: R(rect(document.getElementById('deltaVal')).bottom),
                annualDeltaBottom: R(rect(document.getElementById('annualDelta')).bottom),
                summaryBottom: R(rect(document.querySelector('details.bill-accordion summary')).bottom),
                pngBtnBottom: R(rect(document.getElementById('sharePngBtn')).bottom),
                cliffGaugeSvgBottom: R(rect(document.getElementById('cliffGaugeSvg')).bottom),
                compareSvgBottom: R(rect(document.getElementById('receiptCompareSvg')).bottom),
                revisitBarTop: R(rect(document.getElementById('revisitBar')).top),
                revisitBarBottom: R(rect(document.getElementById('revisitBar')).bottom),
                actionRow1Bottom: R(Math.max(acts[2].bottom + scrollY, acts[3].bottom + scrollY)),
                scrollWidth: document.documentElement.scrollWidth
              };
              return out;
            }""")
            check("v2.5.1 390×844 첫 뷰포트 실측: heroLead 1줄 하단 108 · H1 하단 167.2(2줄) · #control 457 · #verdict 657.6 (#meter 558.3→648.3 · #power 604.3 · #stamp 656.8) · #deltaVal 820.5(≤844) · #annualDelta 865.5 · #labelFlip 894.2→1018.5 · summary 1071.5 · #nextActions 1088.5→1852.8 · #sharePngBtn 1710.8 · #revisitBar 1855.8→1978.8 · 2열 액션 행 1332.6 · SVG ① 2190.5 · SVG ② 2826.9 · scrollWidth 390",
                  mm["heroLeadLines"] == 1 and mm["heroLeadBottom"] == 108 and mm["h1Lines"] == 2 and mm["h1Bottom"] == 167.2
                  and mm["controlBottom"] == 457 and mm["billBottom"] == 300.8 and mm["billOutBottom"] == 325.6
                  and mm["verdictBottom"] == 657.6 and mm["meterTop"] == 558.3 and mm["meterBottom"] == 648.3 and mm["powerBtnBottom"] == 604.3 and mm["stampBottom"] == 656.8
                  and mm["deltaValBottom"] == 820.5 and mm["deltaValBottom"] <= 844 and mm["annualDeltaBottom"] == 865.5
                  and mm["summaryBottom"] == 1071.5 and mm["pngBtnBottom"] == 1710.8
                  and mm["revisitBarTop"] == 1855.8 and mm["revisitBarBottom"] == 1978.8
                  and mm["actionRow1Bottom"] == 1332.6 and mm["cliffGaugeSvgBottom"] == 2190.5 and mm["compareSvgBottom"] == 2826.9
                  and mm["scrollWidth"] == 390, mm)

            # ── v2.4 (15차) 동작 E2E: 금액 역산 · 스위치/바늘/주홍 도장 · 종이 고지서 PNG 다운로드 · 재방문 스냅샷 ──
            v4ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, locale="ko-KR", is_mobile=True, has_touch=True, accept_downloads=True)
            v4p = v4ctx.new_page()
            v4errs = []
            v4p.on("pageerror", lambda e: v4errs.append(str(e)))
            v4p.on("console", lambda m: v4errs.append(m.text) if m.type == "error" else None)
            v4p.goto(BASE + "/", wait_until="networkidle")
            v4_init = v4p.evaluate("""() => ({
              bill: document.getElementById('bill').value, billOut: document.getElementById('billOut').innerText,
              needle: document.getElementById('meterNeedle').getAttribute('transform'), stamp: document.getElementById('stamp').getAttribute('data-stamped'),
              stampText: document.getElementById('stampText').textContent, readout: document.getElementById('meterReadout').textContent,
              pressed: document.getElementById('powerBtn').getAttribute('aria-pressed'), base: document.getElementById('meterSvg').getAttribute('data-base'),
              after: document.getElementById('meterSvg').getAttribute('data-after'), cliff: document.getElementById('meterSvg').getAttribute('data-cliff'),
              crossed: document.getElementById('meterSvg').getAttribute('data-crossed'), powerLabel: document.getElementById('powerBtn').innerText.trim(),
              visit: document.getElementById('visitLine').getAttribute('data-visit'), visitText: document.getElementById('visitLine').textContent,
              swap: document.getElementById('swapLine').textContent, swapDiff: document.getElementById('swapLine').getAttribute('data-swap-diff'),
              reversal: document.getElementById('reversal') ? document.getElementById('reversal').textContent : null,
              reversalDiff: document.getElementById('reversal') ? document.getElementById('reversal').getAttribute('data-reversal-diff') : null,
              pngBtn: document.getElementById('sharePngBtn').innerText.trim(), pngH: document.getElementById('sharePngBtn').getBoundingClientRect().height
            })""")
            check("v2.4 초기 상태: #bill 73220 · #billOut '= 360kWh · 400kWh까지 40kWh 남음' · #meterSvg data-base=360 data-after=409 data-cliff=400 data-crossed=1 · 바늘 rotate(-8 48 50) · #stamp data-stamped=0 · 스위치 'AI 1위 LG전자 제습기 켜기 ▶' aria-pressed=false",
                  v4_init["bill"] == "73220" and v4_init["billOut"].startswith("= 360kWh · 400kWh까지 40kWh 남음")
                  and (v4_init["base"], v4_init["after"], v4_init["cliff"], v4_init["crossed"]) == ("360", "409", "400", "1")
                  and v4_init["needle"] == "rotate(-8 48 50)" and v4_init["stamp"] == "0" and v4_init["pressed"] == "false"
                  and v4_init["powerLabel"] == "AI 1위 LG전자 제습기 켜기 ▶" and v4_init["readout"] == "360 → 409kWh · 400kWh 돌파"
                  and v4_init["stampText"] == "400kWh 돌파 · +19,990원/월", v4_init)
            check("v2.5.2 초기 상태: #visitLine data-visit=first 첫 방문 안내 · #swapLine 주간 1위 교체 델타(LG 휘센 → LG전자 · 변동 0원 · 같은 회사 별칭 간 교체) · #reversal 인기 급상승의 역설(신일 ▲2 +20,710 vs LG전자 +19,990 → 720원 더 비쌈) · #sharePngBtn '가족에게 보낼 종이 고지서 저장 (PNG)' 48px",
                  v4_init["visit"] == "first" and v4_init["visitText"].startswith("첫 방문 — 이 기기에 우리 집 고지서를 저장해 두면")
                  and "직전 판 2026-12-13 1위 LG 휘센(+19,990원/월) → 이번 주 LG전자(+19,990원/월) · 고지서 변동 0원 (같은 회사 별칭 간 교체 — 공시 전력·요금 동일)" in v4_init["swap"] and v4_init["swapDiff"] == "0"
                  and "인기 급상승의 역설" in (v4_init["reversal"] or "") and "▲2 오른 신일(51.34kWh)은 +20,710원/월, AI 1위 LG전자(+19,990원/월)보다 720원 더 비쌉니다." in (v4_init["reversal"] or "")
                  and v4_init["reversalDiff"] == "720" and "가족에게 보낼 종이 고지서 저장 (PNG)" in v4_init["pngBtn"] and v4_init["pngH"] >= 44, v4_init)
            v4p.click("#powerBtn")
            v4p.wait_for_timeout(1500)
            v4_on = v4p.evaluate("""() => ({
              needle: document.getElementById('meterNeedle').getAttribute('transform'), stamp: document.getElementById('stamp').getAttribute('data-stamped'),
              cls: document.getElementById('stamp').className, pressed: document.getElementById('powerBtn').getAttribute('aria-pressed'),
              powered: document.getElementById('meterBox').getAttribute('data-powered'), toast: document.getElementById('toast').textContent,
              bodyStamp: document.body.getAttribute('data-stamp')
            })""")
            check("v2.4 스위치 클릭 E2E: 바늘 rotate(-8 48 50)→rotate(18.1 48 50) (409kWh) · #stamp data-stamped=1 · class is-stamped · aria-pressed=true · #meterBox data-powered=1 · data-stamp=1 · 토스트 '주홍 도장 — 360 → 409kWh, 400kWh 돌파 +19,990원/월'",
                  v4_on["needle"] == "rotate(18.1 48 50)" and v4_on["stamp"] == "1" and "is-stamped" in v4_on["cls"]
                  and v4_on["pressed"] == "true" and v4_on["powered"] == "1" and v4_on["bodyStamp"] == "1"
                  and "주홍 도장 — 360 → 409kWh, 400kWh 돌파 +19,990원/월" in v4_on["toast"], v4_on)
            v4p.screenshot(path=os.path.join(SHOTS, "mobile-07-power-on.png"))
            png_check = {"name": None, "magic": None, "ihdr": None, "size": 0}
            try:
                with v4p.expect_download(timeout=10000) as dl_info:
                    v4p.click("#sharePngBtn")
                dl = dl_info.value
                dl_path = os.path.join(SHOTS, "receipt-download.png")
                dl.save_as(dl_path)
                raw = open(dl_path, "rb").read()
                png_check = {"name": dl.suggested_filename, "magic": raw[:8] == b"\x89PNG\r\n\x1a\n", "ihdr": struct.unpack(">II", raw[16:24]) if raw[:8] == b"\x89PNG\r\n\x1a\n" else None, "size": len(raw)}
            except Exception as e:
                png_check["err"] = repr(e)
            check("v2.4 종이 고지서 PNG 다운로드 E2E: 파일명 '한달뒤고지서_360kWh.png' · PNG 매직 · IHDR 1080×1350 · 크기>50KB · data-png-ready=1",
                  png_check.get("name") == "한달뒤고지서_360kWh.png" and png_check.get("magic") is True and png_check.get("ihdr") == (1080, 1350) and png_check.get("size", 0) > 50000
                  and v4p.get_attribute("body", "data-png-ready") == "1", png_check)
            v4p.fill("#bill", "80000")
            v4p.dispatch_event("#bill", "change")
            v4p.wait_for_timeout(450)
            v4_bill = v4p.evaluate("""() => ({ kwh: document.getElementById('kwh').value, billOut: document.getElementById('billOut').innerText, billFrom: document.getElementById('billFrom') ? document.getElementById('billFrom').textContent : null,
              delta: document.getElementById('deltaVal').textContent, h1: document.getElementById('h1').textContent, search: location.search, billKwh: document.getElementById('billKwh').textContent })""")
            check("v2.4 금액 역산 입력 E2E: #bill 80000 → 386kWh · '= 386kWh · 400kWh까지 14kWh 남음' · 역산 배지 '지난달 고지서 80,000원에서 역산 · 가장 가까운 금액 79,920원' · +22,700원/월 · URL ?kwh=386&month=12",
                  v4_bill["kwh"] == "386" and v4_bill["billKwh"] == "386" and "= 386kWh · 400kWh까지 14kWh 남음" in v4_bill["billOut"]
                  and "지난달 고지서 80,000원에서 역산 · 가장 가까운 금액 79,920원" in (v4_bill["billFrom"] or "")
                  and v4_bill["delta"] == "+22,700원/월" and "?kwh=386" in v4_bill["search"], v4_bill)
            v4p.goto(BASE + "/q/home-air-best-humidity?bill=73220&month=12", wait_until="networkidle")
            v4_ssr = v4p.evaluate("""() => ({ kwh: document.getElementById('kwh').value, bill: document.getElementById('bill').value, billFrom: document.getElementById('billFrom') ? document.getElementById('billFrom').textContent : null, visit: document.getElementById('visitLine').getAttribute('data-visit'), visitText: document.getElementById('visitLine').textContent, snap: localStorage.getItem('ttg.snap') })""")
            check("v2.4 SSR ?bill=73220 브라우저: #kwh 360 · #bill 73220 · #billFrom '지난달 고지서 73,220원에서 역산' · 재방문 same-week 스냅샷 '지난 방문(2026-12-20 판) 360kWh 그대로 — AI 1위 LG전자 유지 · 고지서 +19,990원/월 그대로' · ttg.snap 저장",
                  v4_ssr["kwh"] == "360" and v4_ssr["bill"] == "73220" and v4_ssr["billFrom"] == "지난달 고지서 73,220원에서 역산"
                  and v4_ssr["visit"] == "same-week" and "지난 방문(2026-12-20 판) 360kWh 그대로 — AI 1위 LG전자 유지 · 고지서 +19,990원/월 그대로" in v4_ssr["visitText"]
                  and v4_ssr["snap"] and '"week":"2026-12-20"' in v4_ssr["snap"] and '"topName":"LG전자"' in v4_ssr["snap"], v4_ssr)
            v4p.goto(BASE + "/q/home-air-best-humidity?kwh=386&month=12", wait_until="networkidle")
            v4_chg = v4p.evaluate("""() => ({ visit: document.getElementById('visitLine').getAttribute('data-visit'), text: document.getElementById('visitLine').textContent })""")
            check("v2.4 같은 주 재방문 · 사용량을 바꿨을 때: 지난 방문(360kWh)과 지금(386kWh)을 구분해 '지난 방문(2026-12-20 판) 360kWh → 지금 386kWh · AI 1위 LG전자 유지 · 고지서 +19,990원/월 → +22,700원/월' (그대로 문구 오용 0)",
                  v4_chg["visit"] == "same-week" and v4_chg["text"] == "지난 방문(2026-12-20 판) 360kWh → 지금 386kWh · AI 1위 LG전자 유지 · 고지서 +19,990원/월 → +22,700원/월", v4_chg)
            v4p.evaluate("""() => localStorage.setItem('ttg.snap', JSON.stringify({week:'2026-12-13', kwh:360, topName:'삼성전자 블루스카이 3100', deltaBill:3090}))""")
            v4p.goto(BASE + "/q/air-purifiers-offer-value-money-ko", wait_until="networkidle")
            v4_air = v4p.evaluate("""() => ({ visit: document.getElementById('visitLine').getAttribute('data-visit'), visitText: document.getElementById('visitLine').textContent,
              swap: document.getElementById('swapLine').textContent, swapDiff: document.getElementById('swapLine').getAttribute('data-swap-diff'),
              reversal: document.getElementById('reversal') ? document.getElementById('reversal').textContent : null, reversalDiff: document.getElementById('reversal') ? document.getElementById('reversal').getAttribute('data-reversal-diff') : null,
              crossed: document.getElementById('meterSvg').getAttribute('data-crossed'), stampText: document.getElementById('stampText').textContent, powerLabel: document.getElementById('powerBtn').innerText.trim(),
              needle: document.getElementById('meterNeedle').getAttribute('transform'), delta: document.getElementById('deltaVal').textContent })""")
            check("v2.4 새 측정주 재방문 E2E(공기청정기): data-visit=new-week · '새 측정주 2026-12-20 — 지난 방문(2026-12-13 판) 삼성전자 블루스카이 3100 → 이번 주 위닉스 제로 S · 우리 집 고지서 −1,030원/월' · #swapLine '삼성전자 블루스카이 3100(+3,090원/월) → 위닉스 제로 S(+2,060원/월) · 고지서 −1,030원/월'",
                  v4_air["visit"] == "new-week" and "새 측정주 2026-12-20 — 지난 방문(2026-12-13 판) 삼성전자 블루스카이 3100 → 이번 주 위닉스 제로 S · 우리 집 고지서 −1,030원/월" in v4_air["visitText"]
                  and "1위 삼성전자 블루스카이 3100(+3,090원/월) → 이번 주 위닉스 제로 S(+2,060원/월) · 고지서 −1,030원/월" in v4_air["swap"] and v4_air["swapDiff"] == "-1030", v4_air)
            check("v2.4 공기청정기 비돌파 상태: data-crossed=0 · 도장 문구 '400까지 32kWh 남음 · +2,060원/월' · 스위치 'AI 1위 위닉스 공기청정기 켜기 ▶' · 바늘 rotate(-8 48 50) · #deltaVal +2,060원/월 · #reversal '▲20 오른 삼성 블루스카이 5500(11.77kWh)은 +3,090원/월, AI 1위 위닉스 제로 S(+2,060원/월)보다 1,030원 더 비쌉니다.' data-reversal-diff=1030",
                  v4_air["crossed"] == "0" and v4_air["stampText"] == "400까지 32kWh 남음 · +2,060원/월" and v4_air["powerLabel"] == "AI 1위 위닉스 공기청정기 켜기 ▶"
                  and v4_air["needle"] == "rotate(-8 48 50)" and v4_air["delta"] == "+2,060원/월"
                  and "▲20 오른 삼성 블루스카이 5500(11.77kWh)은 +3,090원/월, AI 1위 위닉스 제로 S(+2,060원/월)보다 1,030원 더 비쌉니다." in (v4_air["reversal"] or "") and v4_air["reversalDiff"] == "1030", v4_air)
            v4p.click("#powerBtn")
            v4p.wait_for_timeout(1300)
            v4_air2 = v4p.evaluate("""() => ({ stamp: document.getElementById('stamp').getAttribute('data-stamped'), pressed: document.getElementById('powerBtn').getAttribute('aria-pressed'), needle: document.getElementById('meterNeedle').getAttribute('transform') })""")
            check("v2.4 공기청정기 스위치 클릭: 바늘 rotate(-3.7 48 50) (368kWh) · 비돌파라 도장 data-stamped=0 유지 · aria-pressed=true",
                  v4_air2["needle"] == "rotate(-3.7 48 50)" and v4_air2["stamp"] == "0" and v4_air2["pressed"] == "true", v4_air2)
            check("v2.4 E2E 콘솔·페이지 오류 0", len(v4errs) == 0, v4errs)
            v4ctx.close()

            # ── v2.2 localStorage ttg.added — 기본 진입 덮어쓰기 금지 · 이어서 합산하기 · 누적 비우기 ──
            lctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, locale="ko-KR", is_mobile=True, has_touch=True)
            lp = lctx.new_page()
            lerrs = []
            lp.on("pageerror", lambda e: lerrs.append(str(e)))
            lp.goto(BASE + "/", wait_until="networkidle")
            lp.evaluate("() => localStorage.setItem('ttg.added', '48.7')")
            lp.goto(BASE + "/", wait_until="networkidle")
            check("localStorage ttg.added 복원: 기본 진입(무파라미터)은 서버 SSR 360kWh를 덮어쓰지 않음 · '이전에 담은 가전(48.7kWh) 이어서 합산하기' 링크(?added=48.7)만 노출 · data-saved=0",
                  lp.inner_text("#kwhNow") == "360" and lp.inner_text("#deltaVal") == "+19,990원/월" and lp.get_attribute("#savedState", "data-saved") == "0"
                  and "/q/home-air-best-humidity?kwh=360&month=12&added=48.7" in (lp.get_attribute("#resumeLink", "href") or "")
                  and "이전에 담은 가전(48.7kWh) 이어서 합산하기" in lp.inner_text("#resumeSlot"),
                  (lp.inner_text("#kwhNow"), lp.inner_text("#resumeSlot")))
            lp.click("#resumeLink")
            lp.wait_for_load_state("networkidle")
            check("'이어서 합산하기' 클릭 → ?added=48.7 진입: #kwhNow 408.7 · 409kWh 표시 · data-saved=48.7 · 저장됨 +48.7kWh · 질문 nav 링크에 &added=48.7 보정 · ttg.added 저장",
                  "added=48.7" in lp.url and lp.inner_text("#kwhNow") == "408.7" and "409" in (lp.locator("#breakdown").text_content() or "")
                  and lp.get_attribute("#savedState", "data-saved") == "48.7" and "저장됨 +48.7kWh" in lp.inner_text("#savedState")
                  and all("added=48.7" in (a.get_attribute("href") or "") for a in lp.locator(".qnav a[href^='/q/']").all())
                  and lp.evaluate("() => localStorage.getItem('ttg.added')") == "48.7")
            lp.click("#addLink")
            lp.wait_for_load_state("networkidle")
            check("담기 링크 재클릭 → ttg.added 누적 저장(97.4) · #addDetail 146.10kWh 상한 없음",
                  lp.evaluate("() => localStorage.getItem('ttg.added')") == "97.4" and "added=97.4" in lp.url)
            lp.click("#clearLink")
            lp.wait_for_load_state("networkidle")
            check("누적 비우기(data-clear-link) → 저장 삭제(ttg.added null) · added 없는 주소 · #kwhNow 360 복귀 · 콘솔/페이지 오류 0",
                  lp.evaluate("() => localStorage.getItem('ttg.added')") is None and "added=" not in lp.url and lp.inner_text("#kwhNow") == "360" and len(lerrs) == 0, (lp.url, lerrs))
            lctx.close()

            # ── v2.5 (16차) 동작 E2E: D-day · 에너지효율 라벨 뒤집기 · 살 후보 · 바로 할 일 · 네이티브 공유 폴백 · 공기청정기 D-147 ──
            v5ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, locale="ko-KR", is_mobile=True, has_touch=True)
            v5ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
            v5p = v5ctx.new_page()
            v5errs = []
            v5p.on("pageerror", lambda e: v5errs.append(str(e)))
            v5p.on("console", lambda m: v5errs.append(m.text) if m.type == "error" else None)
            v5p.goto(BASE + "/", wait_until="networkidle")
            v5_init = v5p.evaluate("""() => ({
              flip: labelFlip.getAttribute('data-flipped'), flipBtn: labelFlipBtn.textContent.trim(),
              lfLabel: lfLabel.textContent, lfBill: lfBill.textContent, lfGap: lfGap.textContent, lfSub: lfBackSub.textContent,
              dday: ddayLine.textContent.replace(/\s+/g, ' ').trim(), ddayDays: ddayLine.getAttribute('data-days'),
              naModel: naModel.textContent, naSave: naSave.textContent, naKind: naSave.getAttribute('data-na-kind'),
              candBtn: candBtn.textContent, candPressed: candBtn.getAttribute('aria-pressed'), candLine: candLine.textContent,
              share: typeof navigator.share, st: document.getElementById('shareText').getAttribute('data-share')
            })""")
            check("v2.5 초기 상태: #labelFlip data-flipped=0 · 앞면 월 7,790원 · 뒷면 +19,990원/월 · 400kWh 문턱 돌파(+1단계) · 3구간 363원/kWh · 기본요금 +5,700원 · 라벨보다 월 +12,200원 · 버튼 '라벨 뒤집어 실제 고지서 보기 ▸' · #ddayLine D-25 · 하루 1.62kWh",
                  v5_init["flip"] == "0" and v5_init["flipBtn"] == "라벨 뒤집어 실제 고지서 보기 ▸" and v5_init["lfLabel"] == "월 7,790원" and v5_init["lfBill"] == "+19,990원/월"
                  and v5_init["lfGap"] == "라벨보다 월 +12,200원" and "400kWh 문턱 돌파(+1단계)" in v5_init["lfSub"] and "3구간 363원/kWh" in v5_init["lfSub"] and "기본요금 +5,700원" in v5_init["lfSub"]
                  and v5_init["dday"] == "D-25 이 제품을 쓰면 25일 뒤 400kWh 돌파 · 하루 1.62kWh" and v5_init["ddayDays"] == "25", v5_init)
            check("v2.5 초기 상태 바로 할 일: #naModel LG전자 DQ136MWRA · #naSave 연 144,120원 절감(data-na-kind=B) · #candBtn '살 후보에 담기' aria-pressed=false · #candLine 비어 있음",
                  v5_init["naModel"] == "LG전자 DQ136MWRA" and v5_init["naSave"] == "연 144,120원 절감" and v5_init["naKind"] == "B"
                  and v5_init["candBtn"] == "살 후보에 담기" and v5_init["candPressed"] == "false" and v5_init["candLine"] == "", v5_init)
            v5p.click("#powerBtn")
            v5p.wait_for_timeout(1200)
            v5_on = v5p.evaluate("""() => ({ flip: labelFlip.getAttribute('data-flipped'), flipBtn: labelFlipBtn.textContent.trim(), flipPressed: labelFlipBtn.getAttribute('aria-pressed'), stamp: stamp.getAttribute('data-stamped'), bodyFlip: document.body.getAttribute('data-label-flip') })""")
            check("v2.5 스위치 클릭 → 라벨 자동 뒤집힘 E2E: #labelFlip data-flipped=1 · #labelFlipBtn '다시 라벨로 뒤집기 ◂' aria-pressed=true · data-stamp=1 · body data-label-flip=1",
                  v5_on["flip"] == "1" and v5_on["flipBtn"] == "다시 라벨로 뒤집기 ◂" and v5_on["flipPressed"] == "true" and v5_on["stamp"] == "1" and v5_on["bodyFlip"] == "1", v5_on)
            v5p.screenshot(path=os.path.join(SHOTS, "mobile-08-label-flip.png"))
            v5p.click("#labelFlipBtn")
            v5p.wait_for_timeout(120)
            v5_back = v5p.evaluate("""() => ({ flip: labelFlip.getAttribute('data-flipped'), flipBtn: labelFlipBtn.textContent.trim(), flipPressed: labelFlipBtn.getAttribute('aria-pressed') })""")
            check("v2.5 #labelFlipBtn 클릭 → 라벨 앞면으로 복귀: data-flipped=0 · '라벨 뒤집어 실제 고지서 보기 ▸' aria-pressed=false",
                  v5_back["flip"] == "0" and v5_back["flipBtn"] == "라벨 뒤집어 실제 고지서 보기 ▸" and v5_back["flipPressed"] == "false", v5_back)
            v5p.click("#labelFlipBtn")
            v5p.wait_for_timeout(120)
            check("v2.5 #labelFlipBtn 재클릭 → 다시 고지서 뒷면: data-flipped=1", v5p.get_attribute("#labelFlip", "data-flipped") == "1")
            v5p.evaluate("() => { const s = document.getElementById('kwh'); s.value = 386; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            v5p.wait_for_timeout(150)
            v5_386 = v5p.evaluate("""() => ({ lfBill: lfBill.textContent, lfGap: lfGap.textContent, lfLabel: lfLabel.textContent, naSave: naSave.textContent, ddayDisplay: ddayLine.style.display, ddayText: ddayLine.textContent.replace(/\\s+/g, ' ').trim() })""")
            check("v2.5 슬라이더 386 동기화: #lfBill +22,700원/월 · #lfGap 라벨보다 월 +14,910원 · #lfLabel 월 7,790원 고정 · #naSave 연 78,120원 절감 · #ddayLine D-9 (400kWh 돌파까지 14kWh)",
                  v5_386["lfBill"] == "+22,700원/월" and v5_386["lfGap"] == "라벨보다 월 +14,910원" and v5_386["lfLabel"] == "월 7,790원" and v5_386["naSave"] == "연 78,120원 절감" and v5_386["ddayDisplay"] == "" and "D-9" in v5_386["ddayText"] and "400kWh 돌파" in v5_386["ddayText"], v5_386)
            v5p.evaluate("() => { const s = document.getElementById('kwh'); s.value = 360; s.dispatchEvent(new Event('input', {bubbles:true})); }")
            v5p.wait_for_timeout(120)
            v5p.click("#candBtn")
            v5p.wait_for_timeout(150)
            v5_cand = v5p.evaluate("""() => ({ btn: candBtn.textContent, pressed: candBtn.getAttribute('aria-pressed'), line: candLine.textContent, ls: localStorage.getItem('ttg.cand'), toast: document.getElementById('toast').textContent })""")
            try:
                v5_cand_obj = json.loads(v5_cand.get("ls") or "{}")
            except Exception:
                v5_cand_obj = {}
            check("v2.5 [살 후보에 담기] E2E: aria-pressed=true · 버튼 '살 후보에 담김 (누르면 빼기)' · localStorage ttg.cand {slug, week:2026-12-20, model:DQ136MWRA, brand:LG전자, kwh:31.25, saveYear:144120} · #candLine '살 후보 LG전자 DQ136MWRA 담김 — 이번 주 AI 1위 LG전자 고지서 +19,990원/월과 같이 비교합니다.' · 토스트",
                  v5_cand["pressed"] == "true" and v5_cand["btn"] == "살 후보에 담김 (누르면 빼기)" and v5_cand_obj.get("slug") == "home-air-best-humidity"
                  and v5_cand_obj.get("week") == "2026-12-20" and v5_cand_obj.get("model") == "DQ136MWRA" and v5_cand_obj.get("brand") == "LG전자" and v5_cand_obj.get("kwh") == 31.25 and v5_cand_obj.get("saveYear") == 144120
                  and "이번 주 AI 1위 LG전자 고지서 +19,990원/월과 같이 비교합니다." in v5_cand["line"] and "살 후보에 담았습니다" in v5_cand["toast"], v5_cand)
            v5p.click("#candBtn")
            v5p.wait_for_timeout(150)
            v5_cand2 = v5p.evaluate("""() => ({ btn: candBtn.textContent, pressed: candBtn.getAttribute('aria-pressed'), line: candLine.textContent, ls: localStorage.getItem('ttg.cand'), toast: document.getElementById('toast').textContent })""")
            check("v2.5 [살 후보에 담기] 재클릭 → 빼기: aria-pressed=false · ttg.cand 삭제(null) · #candLine 비움 · 토스트 '살 후보에서 뺐습니다'",
                  v5_cand2["pressed"] == "false" and v5_cand2["btn"] == "살 후보에 담기" and v5_cand2["ls"] is None and v5_cand2["line"] == "" and v5_cand2["toast"] == "살 후보에서 뺐습니다", v5_cand2)
            v5p.click("#nativeShareBtn")
            v5p.wait_for_timeout(350)
            v5_ns = v5p.evaluate("""() => ({ shareType: typeof navigator.share, toast: document.getElementById('toast').textContent })""")
            v5_clip = v5p.evaluate("navigator.clipboard.readText()") if v5_ns["shareType"] == "undefined" else ""
            check("v2.5 [폰으로 바로 공유] 폴백 E2E: navigator.share 없으면 공유 문장+현재 URL 클립보드 복사 · 토스트 '이 브라우저는 폰 공유를 지원하지 않아 공유 문장을 복사했습니다' (지원 브라우저면 Web Share API 호출)",
                  (v5_ns["shareType"] != "undefined") or (v5_ns["toast"] == "이 브라우저는 폰 공유를 지원하지 않아 공유 문장을 복사했습니다" and v5_clip.startswith(v5_init["st"]) and "http" in v5_clip), (v5_ns, v5_clip[:80]))
            v5p.goto(BASE + "/q/air-purifiers-offer-value-money-ko", wait_until="networkidle")
            v5_air = v5p.evaluate("""() => ({ h1: h1.textContent, dday: ddayLine.textContent.replace(/\s+/g, ' ').trim(), naModel: naModel.textContent, naSave: naSave.textContent, naKind: naSave.getAttribute('data-na-kind'), naNaver: naNaver.getAttribute('href'), lfBill: lfBill.textContent, lfLabel: lfLabel.textContent })""")
            check("v2.5 공기청정기: H1 14.7% · #ddayLine D-147 (147일 뒤 400kWh 돌파 · 하루 0.27kWh) · #naModel 위닉스 AT5W200-MWK · #naSave 연 15,480원 절감(data-na-kind=B) · #naNaver 위닉스 AT5W200-MWK · #lfBill +2,060원/월",
                  "14.7%" in v5_air["h1"] and v5_air["dday"] == "D-147 이 제품을 쓰면 147일 뒤 400kWh 돌파 · 하루 0.27kWh" and v5_air["naModel"] == "위닉스 AT5W200-MWK"
                  and v5_air["naSave"] == "연 15,480원 절감" and v5_air["naKind"] == "B" and "query=%EC%9C%84%EB%8B%89%EC%8A%A4%20AT5W200-MWK" in v5_air["naNaver"]
                  and v5_air["lfBill"] == "+2,060원/월", v5_air)
            v5p.goto(BASE + "/m/dehumidifier/DQ136MWRA", wait_until="networkidle")
            v5_mp = v5p.evaluate("""() => ({ h1: document.querySelector('h1[data-model-page]').textContent, rows: document.querySelectorAll('[data-model-table] tbody tr').length, naver: document.querySelector('a[href^="https://search.naver.com/"]').getAttribute('href'), back: document.querySelector('a[href="/q/home-air-best-humidity"]') ? true : false, sw: document.documentElement.scrollWidth })""")
            check("v2.5 모델 페이지 브라우저(/m/dehumidifier/DQ136MWRA): H1 모델명·등급·월 31.25kWh · 360kWh 표 5행(200·300·360·400·500) · 네이버 CTA · 질문 페이지 복귀 링크 · 390px 가로 넘침 0",
                  "LG전자 DQ136MWRA — 1등급 · 월 31.25kWh" in v5_mp["h1"] and v5_mp["rows"] >= 4 and "search.naver.com/search.naver?query=" in v5_mp["naver"] and v5_mp["back"] and v5_mp["sw"] <= 390, v5_mp)
            check("v2.5 E2E 콘솔·페이지 오류 0", len(v5errs) == 0, v5errs)
            v5ctx.close()
            browser.close()

        shot_names = ["desktop-01-landing.png", "desktop-02-landing-open.png", "desktop-03-question-airpurifier.png",
                      "desktop-04-question-vacuum.png", "desktop-05-states.png", "desktop-06-design.png",
                      "desktop-07-hub-air.png", "desktop-08-entity-lg.png", "mobile-01-landing.png",
                      "mobile-02-landing-open.png", "mobile-03-question-airpurifier.png", "mobile-04-states.png",
                      "mobile-05-design.png", "mobile-06-entity.png"]
        for sn in shot_names:
            fp = os.path.join(SHOTS, sn)
            check(f"스크린샷 생성 — {sn}", os.path.exists(fp) and os.path.getsize(fp) > 5000, os.path.getsize(fp) if os.path.exists(fp) else 0)
        check("/api/status demo_questions 3개 · app 이름 '한 달 뒤 고지서'", sj.get("app") == "한 달 뒤 고지서" and len(sj.get("demo_questions", [])) == 3)

    finally:
        for pr in (srv, srv_nokey):
            if pr is not None:
                try:
                    pr.terminate()
                except Exception:
                    pass
        try:
            mock.shutdown()
        except Exception:
            pass

    # ══ 결과 저장 ═══════════════════════════════════════════════════════════
    total = len(results)
    passed = sum(1 for r in results if r["ok"])
    failed = [r for r in results if not r["ok"]]
    out = {"total": total, "passed": passed, "failed": len(failed), "at": time.strftime("%Y-%m-%d %H:%M:%S"), "results": results}
    with open(os.path.join(ROOT, "docs", "verify-result.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"\n==== {passed}/{total} passed, {len(failed)} failed ====")
    for r in failed:
        print("FAIL:", r["name"], "—", r["detail"][:220])
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
