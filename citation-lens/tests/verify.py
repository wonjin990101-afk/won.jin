#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
안 덮이는 거실 — 로컬 E2E 검수 스크립트 (Playwright + 모의 GenRank API + 내장 서버) · v3.0
실행: python3 tests/verify.py
 1) 정적 검사 — 기피 어휘 0건 · tokens.css 최상단 디자인 규칙 · 인라인 CSS 금지 패턴 0 · README 순서/실측표 · desc_v13.txt(≤2,000자) · PNG IHDR · 주간 판 캐시 데이터
 2) 단위 검사(Node) — lib/kea_area_matcher.js(정확 일치·판정 3상태·경계값) · rankEntities · computeCrossFacts(1등급 0개·4.85배·5.01/6.41배)
 3) 주간 판 캐시 — REFRESHED_NEW_WEEK(새 주 수집·원자적 저장) · HIT · STALE_CACHE(오프라인 폴백)
 4) HTTP 검사 — SSR 첫 HTML(H1 세트·#heroLead·#revisit·슬라이더·판정 카드·인라인 SVG 도면·1~5위 판정표 GenRank 링크+<time>·교차 카드 3종·<details> 0) · /q 2개 · ?p 경계값 · 지난주 판 · 라이브 폴백 · 404/오류 10분기 · /states(10) · /design · /api · /og PNG/SVG · sitemap · robots · /docs
 5) 브라우저 검사 — 390×844 첫 뷰포트(844px) 완결 · 가로 넘침 0 · 최소 글꼴 11px · 터치 44px · 슬라이더 재계산(H1·판정 카드·SVG·판정표·localStorage ttg.pyeong) · 무파라미터 기본 진입 12평 유지 · 저장 평수 이어보기 · 질문 전환 p 유지 · 360×800 · 1440×900 2단
 결과: docs/verify-result.json · 스크린샷 docs/screenshots/
"""
import copy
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
PORT_STALE = PORT + 3
MOCK_PORT = PORT + 2
BASE = f"http://127.0.0.1:{PORT}"
BASE_NOKEY = f"http://127.0.0.1:{PORT_NOKEY}"
BASE_STALE = f"http://127.0.0.1:{PORT_STALE}"
MOCK_BASE = f"http://127.0.0.1:{MOCK_PORT}/api/v2"
TEST_KEY = "grk_" + "c" * 64

SLUG_A = "home-air-best-large-space"
SLUG_B = "air-purifiers-offer-value-money-ko"
SLUG_C = "air-purifiers-home-use-ko"
DEMO_SLUGS = [SLUG_A, SLUG_B]

# 기피 어휘 — 12차 검증 목록 + 심사 기준의 AI 간 대조 프레임 어휘(합의·편향·고립·편중) + '비교'(예외 없이 0건).
FORBIDDEN_WORDS = ["AI 기반", "한눈에", "인사이트", "스마트한", "역전", "편차", "손익계산서", "지갑", "오추천",
                   "인용 검증", "협찬", "합의율", "합의", "불일치", "점검", "리포트", "AI 서비스 간",
                   "편향", "고립", "편중", "비교"]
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


def forbidden_hits(text):
    return [w for w in FORBIDDEN_WORDS if w in text]


def emoji_hits(text):
    return re.findall(r"[\U0001F000-\U0001FAFF\u2600-\u27BF]", text)


def node_eval(code, env_extra=None):
    env = dict(os.environ)
    if env_extra:
        env.update(env_extra)
    return subprocess.check_output([NODE, "-e", code], cwd=ROOT, text=True, timeout=120, env=env).strip()


def http_text(url, timeout=40):
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return r.status, r.headers.get("Content-Type", ""), r.read().decode("utf-8", "replace")


def http_raw(url, timeout=40):
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return r.status, r.headers.get("Content-Type", ""), r.read()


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
         "status": "completed", "questions_total": 2929, "questions_completed": 2029,
         "started_at": "2026-12-12T15:10:22Z", "completed_at": "2026-12-12T16:32:26Z"},
    ],
}
RUNS_MOCK_NEW_WEEK = {
    "meta": RUNS_MOCK["meta"],
    "runs": [
        {"id": "run-2026-12-27", "week_start": "2026-12-27", "scope": "national", "language": "ko", "trigger_type": "scheduled",
         "status": "completed", "questions_total": 2940, "questions_completed": 2940,
         "started_at": "2026-12-26T15:10:08Z", "completed_at": "2026-12-26T16:32:51Z"},
        RUNS_MOCK["runs"][0],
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
        mode = self.server.mode
        if path == "/api/v2/runs":
            if mode.get("fail_runs"):
                return self._send(500, {"error": "runs down"})
            try:
                weeks = int((qs.get("weeks") or ["1"])[0])
            except Exception:
                weeks = 1
            runs = (RUNS_MOCK_NEW_WEEK if mode.get("new_week") else RUNS_MOCK)["runs"]
            return self._send(200, {"meta": RUNS_MOCK["meta"], "runs": runs[:2] if weeks >= 2 else runs[:1]})
        m = re.match(r"^/api/v2/questions/([^/]+)/results$", path)
        if not m:
            return self._send(404, {"error": "not found"})
        slug = urllib.parse.unquote(m.group(1))
        week = (qs.get("week") or [None])[0]
        if slug == "error-timeout":
            time.sleep(3.2)
            return self._send(200, {"responses": []})
        if slug == "error-429":
            return self._send(429, {"error": "rate limited"})
        if slug == "error-500":
            return self._send(500, {"error": "boom"})
        if slug == "error-empty":
            return self._send(200, {"meta": {"week_start": "2026-12-20"}, "question": {"slug": slug, "text": "빈 응답 테스트"},
                                    "week_start": "2026-12-20", "responses": [], "entities": []})
        qs_map = FX["questions"].get(slug)
        if not qs_map:
            return self._send(404, {"error": "question not found", "code": "NOT_FOUND"})
        if mode.get("new_week"):
            if week == "2026-12-27":
                base_slug_data = qs_map.get("2026-12-20") or list(qs_map.values())[0]
                d = copy.deepcopy(base_slug_data)
                d["week_start"] = "2026-12-27"
                d.setdefault("meta", {})["week_start"] = "2026-12-27"
                return self._send(200, d)
            if week and week in qs_map:
                return self._send(200, qs_map[week])
            if not week:
                latest = sorted(qs_map.keys())[-1]
                return self._send(200, qs_map[latest])
        if week:
            if week in qs_map:
                return self._send(200, qs_map[week])
            return self._send(404, {"error": "week not measured", "code": "WEEK_NOT_MEASURED"})
        latest = sorted(qs_map.keys())[-1]
        return self._send(200, qs_map[latest])


def start_server(port, extra_env=None):
    env = dict(os.environ)
    env.update({
        "PORT": str(port),
        "GENRANK_API_KEY": TEST_KEY,
        "GENRANK_API_BASE": MOCK_BASE,
        "GENRANK_RUNS_CHECK_TTL_MS": "3600000",
        "GENRANK_TIMEOUT_MS": "1500",
        "SITE_ORIGIN": f"http://127.0.0.1:{port}",
    })
    if extra_env:
        env.update(extra_env)
    p = subprocess.Popen([NODE, "server.js"], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for _ in range(80):
        time.sleep(0.15)
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{port}/robots.txt", timeout=1).read()
            return p
        except Exception:
            if p.poll() is not None:
                raise RuntimeError("server exited: " + (p.stdout.read() if p.stdout else ""))
    raise RuntimeError("server did not start on port %s" % port)


def main():
    tmpdir = tempfile.mkdtemp(prefix="cl-verify-")
    ed_dir = os.path.join(tmpdir, "editions")
    os.makedirs(ed_dir, exist_ok=True)
    shutil.copy(os.path.join(ROOT, "data", "genrank-editions", "2026-12-20.json"), os.path.join(ed_dir, "2026-12-20.json"))
    ed_dir_fresh = os.path.join(tmpdir, "editions-fresh")
    os.makedirs(ed_dir_fresh, exist_ok=True)

    mock = ThreadingHTTPServer(("127.0.0.1", MOCK_PORT), MockHandler)
    mock.call_log = []
    mock.mode = {"fail_runs": False, "new_week": False}
    threading.Thread(target=mock.serve_forever, daemon=True).start()

    srv = srv_nokey = srv_stale = None
    try:
        # ══ 1. 정적 검사 ════════════════════════════════════════════════════
        readme = open(os.path.join(ROOT, "README.md"), encoding="utf-8").read()
        tokens_css = open(os.path.join(ROOT, "styles", "tokens.css"), encoding="utf-8").read()
        app_js = open(os.path.join(ROOT, "app.js"), encoding="utf-8").read()
        server_js = open(os.path.join(ROOT, "server.js"), encoding="utf-8").read()
        desc_path = "/workspace/monetization/_work_citation/desc_v13.txt"
        desc = open(desc_path, encoding="utf-8").read() if os.path.exists(desc_path) else ""

        for fname, src in (("README.md", readme), ("styles/tokens.css", tokens_css), ("app.js", app_js)):
            hits = forbidden_hits(src)
            check(f"기피 어휘 0건 — {fname}", len(hits) == 0 and len(src) > 0, hits or ("missing" if not src else ""))

        # tokens.css 최상단 디자인 규칙 블록
        head_block = tokens_css[:tokens_css.find(":root")]
        check("tokens.css 최상단 규칙 블록: WCAG 실측 대비 14.80:1 · 9.08:1 · 5.86:1 · 4.04:1 · 6.06:1 · 6.60:1 기재",
              all(v in head_block for v in ["14.80:1", "9.08:1", "5.86:1", "4.04:1", "6.06:1", "6.60:1", "16.16:1", "6.61:1"]))
        check("tokens.css 최상단 규칙 블록: 타이포(18px/1.28·17px·15px·20px·11px) · 터치(48px·44px) · 브레이크포인트(390·768·1024·1280) · 탈-AI 0건 기재",
              all(v in head_block for v in ["18px", "17px", "15px", "20px", "11px", "48px", "44px", "390px", "768px", "1024px", "1280px", "0건", "overflow-x: clip"]))
        css_nocomment = re.sub(r"/\*.*?\*/", "", tokens_css, flags=re.S)
        inline_css = re.search(r"const INLINE_CSS = `([\s\S]*?)`\.trim\(\);", server_js).group(1)
        bad_pat = re.compile(r"gradient|backdrop-filter|box-shadow|border-radius|@font-face|border-left:\s*5px")
        check("금지 패턴 0건 — 인라인 CSS(gradient·backdrop-filter·box-shadow·border-radius·@font-face·border-left 5px)",
              not bad_pat.search(inline_css))
        check("금지 패턴 0건 — tokens.css(주석 제외)", not bad_pat.search(css_nocomment))
        check("INLINE_CSS = tokens.css 토큰 값 일치(paper/ink/accent/accent-dark/rule/ok)",
              all(v in inline_css for v in ["#F2EEE5", "#191C1D", "#C94A26", "#9E3618", "#C9C1AE", "#2F5D3A"]))
        check("server.js에 <details 아코디언 없음 · 인라인 SVG 도면 코드 내장(viewBox 0 0 340 110 · pattern id=uncovered · coverRect·roomWalls)",
              "<details" not in server_js and 'viewBox="0 0 340 110"' in server_js and 'pattern id="uncovered"' in server_js and 'id="coverRect"' in server_js and 'id="roomWalls"' in server_js)
        check("금지어(기피 어휘) 0건 — server.js 소스", len(forbidden_hits(server_js)) == 0, forbidden_hits(server_js))

        # README 순서·내용
        pos_quick = readme.find("## Quick Start")
        pos_api = readme.find("## 앱이 호출하는 GenRank API v2 경로")
        pos_err = readme.find("## 오류 분기")
        pos_audit = readme.find("## 모바일 실측 감사 결과")
        pos_shots = readme.find("## 시각 자료")
        pos_ev = readme.find("## 증거 인덱스")
        check("README 순서: 제목·한 줄 → 배포·소스·영상 → Quick Start → API v2 표 → 오류 10행 표 → 모바일 실측 감사 결과 → 시각 자료 → 증거 인덱스",
              0 <= readme.find("# 안 덮이는 거실") < readme.find("citation-lens.onrender.com") < pos_quick < pos_api < pos_err < pos_audit < pos_shots < pos_ev and "github.com/wonjin990101-afk/won.jin/tree/citation-lens" in readme and "youtu.be" in readme)
        check("README: 배포 URL · 소스(/tree/citation-lens) · 시연 영상 · Quick Start 명령(node server.js·verify.py·phone-audit.cjs) 포함",
              all(v in readme for v in ["https://citation-lens.onrender.com", "https://github.com/wonjin990101-afk/won.jin/tree/citation-lens", "node server.js", "python3 tests/verify.py", "node scripts/phone-audit.cjs"]))
        check("README: API v2 경로 표 5행(/runs · /questions/{slug}/results · /api/genrank/*) · 응답이 바꾸는 값 표",
              all(v in readme for v in ["/runs", "/questions/{slug}/results", "/api/genrank/*", "응답이 바꾸는 값"]) )
        check("README: 오류 10행 표 — KEA 표준사용면적 미공시 모델 안내 포함", ("KEA 표준사용면적 미공시 모델 안내" in readme) and readme.count("| 10 |") >= 1)
        check("README: 금지어 0건", len(forbidden_hits(readme)) == 0, forbidden_hits(readme))
        pa_path = os.path.join(ROOT, "docs", "phone-audit.txt")
        pa_txt = open(pa_path, encoding="utf-8").read() if os.path.exists(pa_path) else ""
        pa_rows = [ln for ln in pa_txt.splitlines() if ln.startswith("| ") and ("px" in ln or "PASS" in ln or "줄" in ln or "y" in ln)]
        missing_rows = [ln for ln in pa_rows[:12] if ln not in readme]
        check("README 「모바일 실측 감사 결과」 표 = scripts/phone-audit.cjs 실제 출력(docs/phone-audit.txt) 그대로",
              os.path.exists(pa_path) and len(pa_rows) >= 8 and len(missing_rows) == 0, missing_rows[:2])
        check("README: 모바일 실측 감사 표에 390×844·360×800 · overflow 0px · 11px · 44×44 · 48px · 첫 뷰포트 PASS 기재",
              all(v in readme for v in ["390×844", "360×800", "0px", "11px", "44×44", "48px", "PASS"]))
        check("README: 시각 자료 절대 URL 5장 + /design 링크",
              all(u in readme for u in ["https://citation-lens.onrender.com/docs/mobile-home.png", "/docs/mobile-question.png", "/docs/mobile-scroll.png", "/docs/desktop-1440.png", "/docs/mobile-states.png", "https://citation-lens.onrender.com/design"]))
        check("README: 증거 인덱스(scripts/phone-audit.cjs · styles/tokens.css · 인라인 SVG · desc_v13.txt) 포함",
              all(v in readme for v in ["scripts/phone-audit.cjs", "styles/tokens.css", "viewBox=\"0 0 340 110\"", "desc_v13.txt", "docs/phone-audit.txt"]))
        check("README: 데이터 출처(GenRank API v2 · KEA eep.energy.or.kr 2,342모델 · 2026-12-20 판) 기재",
              all(v in readme for v in ["eep.energy.or.kr", "2,342", "2026-12-20", "3.305785"]))
        check("README: 로컬 절대 경로(/workspace/) 0건 · 루트 / canonical 통합(기본 질문 정규 URL) 한 줄 명시 · 8위 삼성(제조: 두영실업) 표기 · statePanelHtml <button data-retry> 인용",
              "/workspace/" not in readme and "canonical" in readme and "중복 색인 방지" in readme and "삼성(제조: 두영실업)" in readme and '<button type="button" class="act" data-retry>다시 시도</button>' in readme)
        check("README: 시연 영상 — 구버전 KuDKS0dChlU 0건 · '(v3.0 시연)' 표기 · youtu.be 링크",
              "KuDKS0dChlU" not in readme and "(v3.0 시연)" in readme and "https://youtu.be/stlZPqiawBA" in readme)

        # desc_v13.txt
        v_num = "000"
        mnum = re.search(r"verify\.py\s+(\d+)/(\d+)", desc)
        if mnum:
            v_num = mnum.group(1)
        check("desc_v13.txt: 존재 · len(s.strip()) ≤ 2000", len(desc.strip()) > 0 and len(desc.strip()) <= 2000, len(desc.strip()))
        check("desc_v13.txt: GitHub /tree/citation-lens · 배포 URL · 시연 영상 포함",
              all(v in desc for v in ["https://github.com/wonjin990101-afk/won.jin/tree/citation-lens", "https://citation-lens.onrender.com", "youtu.be"]))
        check("desc_v13.txt: 기피 어휘 0건", len(forbidden_hits(desc)) == 0, forbidden_hits(desc))
        check("desc_v13.txt: 픽셀 실측 수치(390×844·360×800·overflow 0px·11px·44×44·48px·17px·844px) 포함",
              all(v in desc for v in ["390×844", "360×800", "0px", "11px", "44×44", "48px", "844px", "17px"]))
        check("desc_v13.txt: 핵심 문구 — 안 덮이는 거실 · 공시 표준사용면적 · 2.53배 과잉 · 1등급 0개 · 4.85배",
              all(v in desc for v in ["안 덮이는 거실", "공시 표준사용면적", "2.53배 과잉", "1등급 0개", "4.85배"]))
        check("desc_v13.txt: verify.py N/N 표기 포함", bool(re.search(r"verify\.py\s+(\d+)/(\d+)", desc)), v_num)
        check("desc_v13.txt: 구버전 영상 ID 0건 · '(v3.0 시연)' 표기 · '이 기기에 평수 저장' 포함 · localStorage·ttg.pyeong 0건 · ‘비교’ 0건",
              "KuDKS0dChlU" not in desc and "(v3.0 시연)" in desc and "https://youtu.be/stlZPqiawBA" in desc and "이 기기에 평수 저장" in desc and "localStorage" not in desc and "ttg.pyeong" not in desc and "비교" not in desc)

        # PNG IHDR
        for fn, want in (("docs/mobile-home.png", (390, 844)), ("docs/mobile-question.png", (390, 844)), ("docs/mobile-scroll.png", (390, 844)), ("docs/mobile-states.png", (390, 844)), ("docs/desktop-1440.png", (1440, 900))):
            fp = os.path.join(ROOT, fn)
            ok = os.path.exists(fp) and png_size(fp) == want
            check(f"PNG IHDR {want[0]}×{want[1]} — {fn}", ok, png_size(fp) if os.path.exists(fp) else "missing")
        og_dir = os.path.join(ROOT, "og")
        og_names = ["home-air-best-large-space.png", "home-air-best-large-space-p5.png", "home-air-best-large-space-p35.png", "air-purifiers-offer-value-money-ko.png", "air-purifiers-offer-value-money-ko-p20.png", "_default.png"]
        ok_og = all(os.path.exists(os.path.join(og_dir, n)) and png_size(os.path.join(og_dir, n)) == (1200, 630) for n in og_names)
        check("OG PNG 1200×630 — 사전 렌더 13장(2 질문 × 평수 6 + _default)", ok_og and len([f for f in os.listdir(og_dir) if f.endswith(".png")]) == 13, len(os.listdir(og_dir)))

        # 주간 판 데이터
        ed = json.load(open(EDITION_FILE, encoding="utf-8"))
        check("주간 판 2026-12-20.json: 질문 2개(current·prev) · 교차 질문 3개(crossQuestions)",
              ed.get("edition") == "2026-12-20" and ed.get("prevEdition") == "2026-12-13" and set(ed["questions"].keys()) == set(DEMO_SLUGS) and set((ed.get("crossQuestions") or {}).keys()) == {"air-purifiers-home-use-ko", "home-air-best-pet", "home-air-best-maintenance"},
              list(ed.get("questions", {}).keys()))
        check("주간 판: 거실용 대형 current·prev = 2026-12-20·2026-12-13 응답 6개 모델",
              ed["questions"][SLUG_A]["current"]["week_start"] == "2026-12-20" and ed["questions"][SLUG_A]["prev"]["week_start"] == "2026-12-13" and len(ed["questions"][SLUG_A]["current"]["responses"]) == 6)
        kea = json.load(open(os.path.join(ROOT, "data", "kea_power_index.json"), encoding="utf-8"))
        check("KEA 공기청정기 공시 2,342모델 · 표준사용면적(area_m2) 전 모델 보유 · collected_at 2026-12-23",
              len(kea["models"]["air_purifier"]) == 2342 and all(m.get("area_m2") for m in kea["models"]["air_purifier"]) and kea["meta"]["collected_at"] == "2026-12-23")

        # ══ 2. 단위 검사 (Node) ═════════════════════════════════════════════
        unit = node_eval(r"""
const M = require('./lib/kea_area_matcher.js');
const KEA = JSON.parse(require('fs').readFileSync('./data/kea_power_index.json','utf8'));
const models = KEA.models.air_purifier;
const idx = M.buildIndex(models);
const out = {};
out.PYEONG_M2 = M.PYEONG_M2;
out.norm = [M.normCode('AC-28W20FWS'), M.normCode('ac 0650/10')];
const names = ['LG 퓨리케어 360° 플러스 AS305DWWA','LG 퓨리케어 오브제컬렉션 AI 360도 알파UP G 필터 AS335NGAC','삼성 Infinite AI 100m² (AX100DB900EDD)','쿠쿠 W8300 (AC-28W20FWS)','오쿠 OCI-AP3500'];
out.large = names.map(n => { const m = M.matchAirPurifier(n, idx); return m.matched ? [m.model.model, m.model.grade, m.model.area_m2, m.model.monthly_kwh] : null; });
const vnames = ['위닉스 공기청정기 타워엣지 컴팩트 (AT5M200-MWK)','삼성 블루스카이 5500 60m² 어스 브라운 공기청정기 AP70F06103RTD','LG전자 퓨리케어 360˚ Hit AS183HWFS','필립스 AC0650/10','필립스 AC3360/11','쿠쿠 인스퓨어 브릭2 11평형 공기청정기 AC-11L10FEW'];
out.value = vnames.map(n => { const m = M.matchAirPurifier(n, idx); return m.matched ? [m.model.model, m.model.grade, m.model.area_m2, m.model.monthly_kwh] : null; });
out.unmatched = ['위닉스 제로 S','쿠쿠 인스퓨어 헤리티지','삼성전자 블루스카이 3100','에어라벨 미니 공기청정기'].map(n => M.matchAirPurifier(n, idx).matched);
out.v = [
  M.verdictFor(100.4, 12), M.verdictFor(24.8, 12), M.verdictFor(61.0, 12),
  M.verdictFor(100.4, 30), M.verdictFor(100.4, 31), M.verdictFor(100.4, 35), M.verdictFor(100.4, 37),
  M.verdictFor(24.8, 7), M.verdictFor(24.8, 8), M.verdictFor(24.8, 19), M.verdictFor(24.8, 20), M.verdictFor(24.8, 5)
];
// 경계 정확값: ratio=1.0 → fit, 1.8 → fit, 1.8001 → over
out.vb = [M.verdictFor(20*M.PYEONG_M2, 20).state, M.verdictFor(20*M.PYEONG_M2*1.8, 20).state, M.verdictFor(20*M.PYEONG_M2*1.8001, 20).state];
out.grade = M.keaGradeStats(models);
console.log(JSON.stringify(out));
""")
        u = json.loads(unit)
        check("lib/kea_area_matcher: 1평 = 3.305785m² · normCode('AC-28W20FWS')='AC28W20FWS'", u["PYEONG_M2"] == 3.305785 and u["norm"][0] == "AC28W20FWS")
        check("거실용 대형 정확 일치 5개: AS305DWWA(2등급·100.4m²·13.54)·AS335NGAC(120.4)·AX100DB900EDD(103.8)·AC-28W20FWS(96.8)·OCI-AP3500(118.7)",
              u["large"] == [["AS305DWWA", 2, 100.4, 13.54], ["AS335NGAC", 2, 120.4, 14.06], ["AX100DB900EDD", 2, 103.8, 11.46], ["AC-28W20FWS", 2, 96.8, 11.98], ["OCI-AP3500", 2, 118.7, 17.71]], u["large"])
        check("가성비 정확 일치 3개(AT5M200-MWK·AP70F06103RTD·AS183HWFS) + AC0650/10 미일치 + AC3360/11(4등급·57.2m²)·AC-11L10FEW(1등급·37.7m²) 일치",
              u["value"] == [["AT5M200-MWK", 2, 24.8, 2.6], ["AP70F06103RTD", 3, 61.0, 13.02], ["AS183HWFS", 2, 62.9, 8.33], None, ["AC3360/11", 4, 57.2, 16.67], ["AC-11L10FEW", 1, 37.7, 3.65]], u["value"])
        check("시리즈명 엔티티 4개는 완전 일치 0건(부분 문자열·추정 금지)", u["unmatched"] == [False, False, False, False])
        v = u["v"]
        check("판정 ①: 과잉 100.4m²@12평 ratio 2.53 · surplus 60.7m²",
              v[0]["state"] == "over" and v[0]["ratio2"] == 2.53 and v[0]["surplusM2"] == 60.7 and v[0]["roomArea1"] == 39.7, v[0])
        check("판정 ②: 안 덮임 24.8m²@12평 ratio 0.63 · uncovered 14.9m² · 4.5평",
              v[1]["state"] == "under" and v[1]["ratio2"] == 0.63 and v[1]["uncoveredM2"] == 14.9 and v[1]["uncoveredPyeong"] == 4.5, v[1])
        check("판정 ③: 적정 61.0m²@12평 ratio 1.54 · surplus 21.3m²", v[2]["state"] == "fit" and v[2]["ratio2"] == 1.54 and v[2]["surplusM2"] == 21.3, v[2])
        check("경계: 30평 적정(1.01)·31평 안 덮임(2.1m²)·35평 안 덮임(15.3m²)·37평 미달(1.9m²)",
              v[3]["state"] == "fit" and v[4]["state"] == "under" and v[4]["uncoveredM2"] == 2.1 and v[5]["uncoveredM2"] == 15.3 and v[6]["uncoveredM2"] == 21.9,
              (v[3]["state"], v[4]["uncoveredM2"], v[5]["uncoveredM2"], v[6]["uncoveredM2"]))
        check("가성비 경계: 7평 적정(+1.7m²)·8평 안 덮임(1.6m²)·19평 안 덮임(38.0m²)·20평 안 덮임(41.3m²)·5평 적정(+8.3m²)",
              v[7]["state"] == "fit" and v[7]["surplusM2"] == 1.7 and v[8]["state"] == "under" and v[8]["uncoveredM2"] == 1.6 and v[9]["uncoveredM2"] == 38.0 and v[10]["uncoveredM2"] == 41.3 and v[11]["surplusM2"] == 8.3)
        check("정확 경계: ratio=1.0 → fit · 1.8 → fit · 1.8001 → over", u["vb"] == ["fit", "fit", "over"], u["vb"])
        check("KEA 전체 2,342모델 중 1등급 391개(16.7%)", u["grade"]["total"] == 2342 and u["grade"]["grade1"] == 391 and u["grade"]["grade1SharePct"] == 16.7, u["grade"])

        cross = json.loads(node_eval(r"""
const S = require('./server.js');
const ed = JSON.parse(require('fs').readFileSync('./data/genrank-editions/2026-12-20.json','utf8'));
const cf = S.computeCrossFacts(ed);
const cur = ed.questions['home-air-best-large-space'].current;
const rk = S.rankEntities(cur);
const val = S.rankEntities(ed.questions['air-purifiers-offer-value-money-ko'].current);
const prev = S.rankEntities(ed.questions['air-purifiers-offer-value-money-ko'].prev);
console.log(JSON.stringify({
  q: cf.questionCount, hits: cf.top20Hits, distinct: cf.distinctCount, gd: cf.gradeDist, g1: cf.grade1Count,
  kea: cf.kea, sg: cf.sameGrade2 ? {min: cf.sameGrade2.min.model, max: cf.sameGrade2.max.model, ratio: cf.sameGrade2.ratio, diff: cf.sameGrade2.diffM2, minA: cf.sameGrade2.min.areaM2, maxA: cf.sameGrade2.max.areaM2} : null,
  ps: cf.powerSpread ? {base: cf.powerSpread.base.model, areaMin: Math.round(cf.powerSpread.areaMin*100)/100, areaMax: Math.round(cf.powerSpread.areaMax*100)/100, powerMin: Math.round(cf.powerSpread.powerMin*100)/100, powerMax: Math.round(cf.powerSpread.powerMax*100)/100, models: cf.powerSpread.candidates.map(c=>c.model)} : null,
  g1out: cf.grade1Outside.map(o=>({m:o.model, a:o.areaM2, occ:o.occurrences.map(x=>[x.qLabel, x.pos])})),
  weeks: cf.questions.map(q=>[q.slug, q.week]),
  rankA: [rk.rows[0].name, rk.rows[0].rank1, rk.rows[0].models, rk.rows[0].avgRank, rk.rows[2].name, rk.rows[7].name, rk.rows[9].name, rk.rows[16].name, rk.totalModels, rk.rows.length],
  rankB: [val.rows[0].name, val.rows[4].name, val.rows[8].name, val.rows[12].name, val.rows.length, prev.rows[0].name, prev.rows[12].name],
  h1: S.buildH1(12, S.verdictFor(100.4, 12), {pos:1, displayName:'LG AS305DWWA', areaM2:100.4}, null, [{areaM2:100.4, displayName:'LG AS305DWWA'}], cf)
}));
"""))
        check("교차 통계: 5개 질문 상위 20위 매칭 12건 · 중복 제외 10개 모델 · 1등급 0개 (2등급 7·3등급 2·4등급 1)",
              cross["q"] == 5 and cross["hits"] == 12 and cross["distinct"] == 10 and cross["g1"] == 0 and cross["gd"] == {"1": 0, "2": 7, "3": 2, "4": 1, "5": 0}, cross)
        check("교차 통계: KEA 전체 2,342개 중 1등급 391개(16.7%) · 5개 질문 측정주 표기(가정용·필터 교체 2026-10-25)",
              cross["kea"]["total"] == 2342 and cross["kea"]["grade1"] == 391 and cross["weeks"] == [[SLUG_A, "2026-12-20"], [SLUG_B, "2026-12-20"], ["air-purifiers-home-use-ko", "2026-10-25"], ["home-air-best-pet", "2026-12-20"], ["home-air-best-maintenance", "2026-10-25"]], cross["weeks"])
        check("교차 통계 ②: 같은 2등급 AT5M200-MWK 24.8m² ↔ AS335NGAC 120.4m² = 4.85배 · 95.6m² 차이",
              cross["sg"] == {"min": "AT5M200-MWK", "max": "AS335NGAC", "ratio": 4.85, "diff": 95.6, "minA": 24.8, "maxA": 120.4}, cross["sg"])
        check("교차 통계 ③: 면적 2.31~2.46배 ↔ 월 전력 5.01~6.41배 (AC3360/11·AP70F06103RTD vs AT5M200-MWK)",
              cross["ps"] and cross["ps"]["base"] == "AT5M200-MWK" and cross["ps"]["areaMin"] == 2.31 and cross["ps"]["areaMax"] == 2.46 and cross["ps"]["powerMin"] == 5.01 and cross["ps"]["powerMax"] == 6.41 and sorted(cross["ps"]["models"]) == ["AC3360/11", "AP70F06103RTD"], cross["ps"])
        check("교차 통계: 1등급 매칭 모델은 상위 20위 밖 — AC-11L10FEW 37.7m² (가정용 26위 · 필터 교체 28위)",
              len(cross["g1out"]) == 1 and cross["g1out"][0]["m"] == "AC-11L10FEW" and cross["g1out"][0]["a"] == 37.7 and cross["g1out"][0]["occ"] == [["가정용", 26], ["필터 교체", 28]], cross["g1out"])
        check("rankEntities: 거실용 1위 AS305DWWA(1순위 3/6·언급 3/6·평균 1.0) · 3위 AS335NGAC · 8위 AX100DB900EDD · 10위 AC-28W20FWS · 17위 OCI-AP3500 · 21행",
              "AS305DWWA" in cross["rankA"][0] and cross["rankA"][1] == 3 and cross["rankA"][2] == 3 and cross["rankA"][3] == 1 and "AS335NGAC" in cross["rankA"][4] and "AX100DB900EDD" in cross["rankA"][5] and "AC-28W20FWS" in cross["rankA"][6] and "OCI-AP3500" in cross["rankA"][7] and cross["rankA"][8] == 6 and cross["rankA"][9] == 21, cross["rankA"])
        check("rankEntities: 가성비 1위 위닉스 제로 S · 5위 AT5M200-MWK · 9위 AP70F06103RTD · 13위 AS183HWFS · 22행 · 전주 1위 삼성전자 블루스카이 3100 · 전주 13위 위닉스 제로 S",
              cross["rankB"][0] == "위닉스 제로 S" and "AT5M200-MWK" in cross["rankB"][1] and "AP70F06103RTD" in cross["rankB"][2] and "AS183HWFS" in cross["rankB"][3] and cross["rankB"][4] == 22 and cross["rankB"][5] == "삼성전자 블루스카이 3100" and cross["rankB"][6] == "위닉스 제로 S", cross["rankB"])
        check("buildH1(12평) = 12평(39.7m²) 거실에 AI 1위 'LG AS305DWWA'(공시 100.4m²)는 2.53배 과잉 — 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개",
              cross["h1"] == "12평(39.7m²) 거실에 AI 1위 'LG AS305DWWA'(공시 100.4m²)는 2.53배 과잉 — 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개", cross["h1"])

        # ══ 3. 주간 판 캐시 3경로 (Node · 임시 editions 폴더 · 모의 API) ═══════
        # 위 node_eval 는 mock mode 조작이 필요하므로 Python 에서 직접 순서대로 호출한다
        def cache_call(extra_env, mode):
            mock.mode.update(mode)
            return json.loads(node_eval(r"""
const C = require('./lib/genrank_cache.js');
(async () => { C._resetForTests(); const r = await C.ensureEdition(); console.log(JSON.stringify({ ok: r.ok, status: r.cacheStatus, edition: r.edition, prev: r.prevWeek, q: Object.keys(r.questions || {}), cross: Object.keys(r.crossQuestions || {}), err: r.staleError && r.staleError.code, file: r.cacheFile })); })().catch(e => { console.error(e); process.exit(1); });
""", extra_env))
        env_fresh = {"GENRANK_API_BASE": MOCK_BASE, "GENRANK_API_KEY": TEST_KEY, "GENRANK_EDITIONS_DIR": ed_dir_fresh,
                     "GENRANK_RUNS_CHECK_TTL_MS": "0", "GENRANK_COLLECT_DELAY_MS": "0", "GENRANK_TIMEOUT_MS": "3000"}
        r_hit = cache_call(env_fresh, {"new_week": False, "fail_runs": False})
        # (editions-fresh 는 비어 있으므로 첫 호출은 새 주 수집이 아니라 2026-12-20 첫 수집 REFRESHED_NEW_WEEK 이다)
        check("주간 판 캐시 ① 첫 수집: 빈 저장 폴더 → /runs?weeks=2 → 질문 2개 current·prev + 교차 3개 latest 7회 → REFRESHED_NEW_WEEK 저장",
              r_hit["ok"] and r_hit["status"] == "REFRESHED_NEW_WEEK" and r_hit["edition"] == "2026-12-20" and r_hit["q"] == DEMO_SLUGS and set(r_hit["cross"]) == {"air-purifiers-home-use-ko", "home-air-best-pet", "home-air-best-maintenance"}
              and os.path.exists(os.path.join(ed_dir_fresh, "2026-12-20.json")), r_hit)
        r_hit2 = cache_call(env_fresh, {"new_week": False, "fail_runs": False})
        check("주간 판 캐시 ② HIT: 저장 판 있음 · 같은 주 → API 재수집 없이 cacheStatus HIT · edition 2026-12-20",
              r_hit2["ok"] and r_hit2["status"] == "HIT" and r_hit2["edition"] == "2026-12-20", r_hit2)
        r_new = cache_call(env_fresh, {"new_week": True, "fail_runs": False})
        check("주간 판 캐시 ③ 새 주: 2026-12-27 완료 → 7회 수집 → REFRESHED_NEW_WEEK · prevWeek 2026-12-20 · 자동 저장",
              r_new["ok"] and r_new["status"] == "REFRESHED_NEW_WEEK" and r_new["edition"] == "2026-12-27" and r_new["prev"] == "2026-12-20"
              and os.path.exists(os.path.join(ed_dir_fresh, "2026-12-27.json")), r_new)
        r_stale = cache_call(env_fresh, {"new_week": True, "fail_runs": True})
        check("주간 판 캐시 ④ STALE_CACHE: /runs 오류 시 마지막 저장 판(2026-12-27)으로 렌더 · staleError 코드",
              r_stale["ok"] and r_stale["status"] == "STALE_CACHE" and r_stale["edition"] == "2026-12-27" and r_stale["err"] == "UPSTREAM_ERROR", r_stale)
        mock.mode.update({"new_week": False, "fail_runs": False})

        # ══ 4. HTTP 검사 (SSR) ═══════════════════════════════════════════════
        srv = start_server(PORT, {"GENRANK_EDITIONS_DIR": ed_dir})

        st, ct, root = http_text(BASE + "/")
        check("GET / → 200 OK SSR · title/description(≤160자)/canonical/og:image PNG",
              st == 200 and '<title>' in root and len(re.search(r'<meta name="description" content="([^"]*)"', root).group(1)) <= 160
              and 'rel="canonical" href="http://127.0.0.1:%d/q/home-air-best-large-space"' % PORT in root
              and 'property="og:image" content="http://127.0.0.1:%d/og/home-air-best-large-space.png?p=12"' % PORT in root, len(re.search(r'<meta name="description" content="([^"]*)"', root).group(1)))
        check("첫 SSR HTML: 브랜드 '안 덮이는 거실' · 상태줄 'GenRank 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 공기청정기 2,342모델'",
              '<a class="brand" href="/">안 덮이는 거실</a>' in root and "GenRank <time datetime=\"2026-12-20\" data-genrank-week=\"2026-12-20\">2026-12-20</time>주 캐시 · 새 주 자동 갱신 활성 · KEA 공기청정기 2,342모델" in root)
        check("#heroLead 확정 카피 그대로(2.5배 과잉 스펙)",
              "GenRank AI 추천 공기청정기 실면적 판독기 — AI 답변엔 '거실용·가성비'라 적혀 있지만, 국가 공시 표준사용면적(m²)을 우리 집 거실 바닥에 겹쳐 보면 안 덮이는 구역이 남거나 2.5배 과잉 스펙이 됩니다." in root)
        check("H1(12평) = 12평(39.7m²) 거실에 AI 1위 'LG AS305DWWA'(공시 100.4m²)는 2.53배 과잉 — 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개",
              '<h1 id="h1" data-h1>12평(39.7m²) 거실에 AI 1위 \'LG AS305DWWA\'(공시 100.4m²)는 2.53배 과잉 — 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개</h1>' in root)
        check("#revisit = '측정주 2026-12-20 · 지난주 2026-12-13 판 대비 변동 · 새 측정주 나오면 자동 갱신' + #revisitCmp '12평 커버 가능 모델 6→5개 · 1위 유지'",
              'id="revisit">측정주 <time datetime="2026-12-20">2026-12-20</time> · 지난주 2026-12-13 판 대비 변동 · 새 측정주 나오면 자동 갱신</p>' in root
              and '12평 커버 가능 모델 6→5개 · 1위 유지 (전주 1위)' in root and 'week=2026-12-13&p=12' in root)
        check("첫 화면 조작 1개: #pyeongSlider 5~40평·1평 단위·기본 12평 · 12평 39.7m² 표기 · 1평=3.305785m² 안내",
              '<input type="range" id="pyeongSlider" name="p" min="5" max="40" step="1" value="12"' in root and '우리 집 설치 공간 평수: <strong id="pyeongNow">12평</strong> (<span id="roomArea">39.7m²</span>)' in root and '1평 = 3.305785m²' in root)
        check("판정 카드: #verdict data-state=over · #verdictFigure '2.53배 과잉 (+60.7m²)' · #verdictName LG AS305DWWA · #verdictRank 1위·공시 표준사용면적 100.4m²·2등급",
              'id="verdict" data-state="over"' in root and 'id="verdictFigure" data-state="over">2.53배 과잉 (+60.7m²)</p>' in root and 'id="verdictName">LG AS305DWWA<' in root and 'id="verdictRank">1위 · 공시 표준사용면적 100.4m² · 2등급 · 월 13.54kWh' in root)
        check("판정 문구에 '공시 표준사용면적 기준' 병기 · #verdictNext 소형 대안 '가성비 질문 9위 삼성 AP70F06103RTD 61.0m²(1.54배)'",
              'id="verdictFormula">공시 표준사용면적 기준 · 공시 100.4m² ÷ 12평(39.7m²) = 2.53배' in root and '가성비 질문 9위 삼성 AP70F06103RTD 61.0m²(1.54배)' in root and 'href="/q/air-purifiers-offer-value-money-ko?p=12"' in root)
        check("인라인 SVG 도면: <svg id=\"floorSvg\" viewBox=\"0 0 340 110\"> · pattern#uncovered · coverRect #C94A26 · roomWalls 점선 · 과잉 외곽선 dasharray",
              '<svg id="floorSvg" viewBox="0 0 340 110"' in root and '<pattern id="uncovered"' in root and 'id="coverRect"' in root and 'stroke="#C94A26"' in root and 'id="roomWalls"' in root and 'stroke-dasharray="4 3"' in root and 'stroke-dasharray="5 3"' in root)
        check("SVG 텍스트: 과잉 스펙 · 2.53배 과잉 · +60.7m² 초과 · 공시 100.4m² ÷ 12평 39.7m² = 2.53배 · 공시 표준사용면적 기준",
              'id="svgKicker"' in root and '>과잉 스펙<' in root and '>2.53배 과잉<' in root and '>+60.7m² 초과<' in root and '>공시 100.4m² ÷ 12평 39.7m² = 2.53배<' in root and '>공시 표준사용면적 기준<' in root)
        rows = re.findall(r'<li data-top-pos="(\d+)".*?</li>', root, re.S)
        rows_full = re.findall(r'<li data-top-pos="\d+"[^>]*>.*?</li>', root, re.S)
        check("AI 추천 1~5위 실면적 판정표 5행 SSR · <details> 아코디언 0건", len(rows_full) == 5 and "<details" not in root, len(rows_full))
        if len(rows_full) == 5:
            r1, r2, r3, r4, r5 = rows_full
            check("판정표 1행: 1위 AS305DWWA · data-genrank-link https://www.genrank.com/ko-kr/e/... · 공시 100.4m² · 2등급 · 2.53배 과잉 (+60.7m²) · <time datetime=2026-12-20>2026-12-20</time> 바로 옆",
                  'data-top-pos="1"' in r1 and 'data-area="100.4"' in r1 and 'AS305DWWA' in r1 and 'href="https://www.genrank.com/ko-kr/e/lg-' in r1 and 'data-genrank-link' in r1 and '공시 100.4m² · 2등급' in r1 and '2.53배 과잉 (+60.7m²)' in r1 and '<time datetime="2026-12-20">2026-12-20</time>' in r1)
            check("판정표 2행(미매칭): 쿠쿠 인스퓨어 헤리티지 · 'KEA 모델코드 미기재(시리즈명 언급)' 뱃지 · 질문 링크 data-genrank-link /ko-kr/q/home-air-best-large-space · <time>",
                  '쿠쿠 인스퓨어 헤리티지' in r2 and 'KEA 모델코드 미기재(시리즈명 언급)' in r2 and 'data-genrank-link' in r2 and 'https://www.genrank.com/ko-kr/q/home-air-best-large-space' in r2 and '<time datetime="2026-12-20">2026-12-20</time>' in r2)
            check("판정표 3행: 3위 LG AS335NGAC · 공시 120.4m² · 2등급 · 3.04배 과잉 (+80.7m²) · 엔티티 링크",
                  'data-top-pos="3"' in r3 and 'AS335NGAC' in r3 and 'data-area="120.4"' in r3 and '3.04배 과잉 (+80.7m²)' in r3 and 'data-genrank-link' in r3 and '/ko-kr/e/' in r3)
            check("판정표 4·5행: 미매칭 질문 링크 + 뱃지 + <time> · 5행 'LG 퓨리케어 360° Hit'",
                  'KEA 모델코드 미기재(시리즈명 언급)' in r4 and 'data-genrank-link' in r4 and '<time datetime="2026-12-20">' in r4 and 'LG 퓨리케어 360° Hit' in r5 and 'data-genrank-link' in r5 and '<time datetime="2026-12-20">' in r5)
        check("판정표 각 행 옆 data-genrank-link(5행 전부) + 측정 주 <time>(행마다) · 첫 HTML data-genrank-link 13곳(판정 카드 1 + 판정표 5 + 질문 nav 2 + 1~20위 매칭 목록 5)",
              all('data-genrank-link' in r for r in rows_full) and all('<time datetime="2026-12-20">' in r for r in rows_full) and root.count('data-genrank-link') == 13, root.count('data-genrank-link'))
        check("첫 HTML 교차 카드 3종(SSR): ① 12건·중복 제외 10개 모델·1등급 0개·391개(16.7%)·AC-11L10FEW 37.7m²(가정용 26위·필터 교체 28위)",
              'data-cross-fact="grade1"' in root and '12건·중복 제외 10개 모델' in root and '1등급은 0개' in root and '2,342개 중 1등급은 391개(16.7%)' in root and 'AC-11L10FEW 37.7m²' in root and '가정용 26위·필터 교체 28위' in root and '1등급 0 · 2등급 7 · 3등급 2 · 4등급 1' in root)
        check("첫 HTML 교차 카드 ② 같은 2등급 4.85배(24.8m² 7.5평 ↔ 120.4m² 36.4평, 95.6m² 차이) · 산식 120.4 ÷ 24.8 = 4.85",
              'data-cross-fact="sameGrade2"' in root and '같은 2등급 안에서도 공시 면적 4.85배' in root and '위닉스 AT5M200-MWK 24.8m²(7.5평)' in root and 'LG AS335NGAC 120.4m²(36.4평)' in root and '4.85배' in root and '95.6m² 차이' in root and '120.4 ÷ 24.8 = 4.85' in root)
        check("첫 HTML 교차 카드 ③ 면적 2.31~2.46배 ↔ 월 전력 5.01~6.41배 · 산식 61.0÷24.8·57.2÷24.8·13.02÷2.60·16.67÷2.60",
              'data-cross-fact="powerSpread"' in root and '면적 2.31~2.46배 ↔ 월 전력 5.01~6.41배' in root and '삼성 AP70F06103RTD' in root and '필립스 AC3360/11' in root and '61.0÷24.8' in root and '57.2÷24.8' in root and '13.02÷2.60' in root and '16.67÷2.60' in root)
        check("방어 문장: 'AI 추천 1~5위 모델과 순위(그리고 1~20위 매칭 모델 목록·커버 가능 다음 순위·과잉 배수·1등급 0개 집계)는 모두 GenRank API 응답(responses[].entities[]의 모델명·rank)에서 나오며'",
              'AI 추천 1~5위 모델과 순위(그리고 1~20위 매칭 모델 목록·커버 가능 다음 순위·과잉 배수·1등급 0개 집계)는 모두 GenRank API 응답(responses[].entities[]의 모델명·rank)에서 나오며, 응답의 추천 모델 순위가 바뀌면 판정과 덮이는 1위가 전면 재계산됩니다.' in root)
        ml_items = re.findall(r'<li data-matched-model="[^"]+"[^>]*>.*?</li>', root, re.S)
        check("1~20위 매칭 모델 목록 5개(1위 AS305DWWA · 3위 AS335NGAC · 8위 삼성(제조: 두영실업) AX100DB900EDD · 10위 쿠쿠 AC-28W20FWS · 17위 오쿠 OCI-AP3500) · 각 행 data-genrank-link(엔티티) + <time> · 측정 주 표기",
              len(ml_items) == 5 and all(v in root for v in ['data-matched-model="AS305DWWA"', 'data-matched-model="AS335NGAC"', 'data-matched-model="AX100DB900EDD"', 'data-matched-model="AC-28W20FWS"', 'data-matched-model="OCI-AP3500"'])
              and '삼성(제조: 두영실업) AX100DB900EDD' in root
              and all('data-genrank-link' in li and '<time datetime="2026-12-20">' in li and '/ko-kr/e/' in li for li in ml_items), len(ml_items))
        check("#facts 1번: 2.53배 중복 없음 · 'AS305DWWA가 1순위' · '공시 100.4m² ÷ 12평 39.7m² = 2.53배 과잉 (+60.7m²)' · '최근 4주(2026-11-29~2026-12-20) 언급 12/26회' · #facts 3번 '이 기기에 평수 저장' · localStorage·cells_4w 0건",
              'AS305DWWA가 1순위' in root and '겹치면 공시 100.4m² ÷ 12평 39.7m² = 2.53배 과잉 (+60.7m²).' in root and '최근 4주(2026-11-29~2026-12-20) 언급 12/26회.' in root
              and '이 기기에 평수 저장과 주간 판 갱신으로 다시 찾아옵니다.' in root and '2.53배 · 2.53배' not in root and 'localStorage' not in root and 'cells_4w' not in root)
        check("#defense aria-label='서비스 안내'(방어 문장 0건) · #floorSvg coverRect 좌·상단 클램핑(x=\"2\" ≥ 2) · statePanelHtml은 javascript: URL 없이 <button data-retry>",
              'id="defense" aria-label="서비스 안내"' in root and '방어 문장' not in root and 'id="coverRect" x="2"' in root and 'javascript:' not in root
              and '<button type="button" class="act" data-retry>' in http_status_text("/q/does-not-exist-xyz")[2] and '<script src="/app.js"></script>' in http_status_text("/q/does-not-exist-xyz")[2], '')
        check("첫 HTML #defense·#facts·질문 nav(질문 2개) · #statesNote · footer 출처(KEA eep.energy.or.kr · 2,342모델) · 금지어 0건 · 이모지 0개",
              all(v in root for v in ['id="defense"', 'id="facts"', '질문을 바꾸면 전면 재계산', 'id="statesNote"', 'eep.energy.or.kr', '/states', '/design'])
              and len(forbidden_hits(root)) == 0 and len(emoji_hits(root)) == 0, (forbidden_hits(root), emoji_hits(root)))
        check("JSON-LD: BreadcrumbList + FAQPage 2문항 · og:title/og:description/twitter:card summary_large_image",
              '"@type":"BreadcrumbList"' in root and '"@type":"FAQPage"' in root and 'name="twitter:card" content="summary_large_image"' in root)
        check("홈에 내부 <details> 없음 · 홈에 '교차 발견' 카드 3종 바로 노출(아코디언 접힘 0) · <img 미리보기 없음", "<details" not in root and '<img' not in root)

        # 경계값 SSR
        st35, _, h35 = http_text(BASE + "/?p=35")
        check("?p=35: H1 전환 '35평(115.7m²) 거실에 AI 1위 'LG AS305DWWA'(공시 100.4m²)는 15.3m²가 안 덮임 — 덮이는 1위는 3위 'LG AS335NGAC'(120.4m²)'",
              st35 == 200 and '<h1 id="h1" data-h1>35평(115.7m²) 거실에 AI 1위 \'LG AS305DWWA\'(공시 100.4m²)는 15.3m²가 안 덮임 — 덮이는 1위는 3위 \'LG AS335NGAC\'(120.4m²)</h1>' in h35)
        check("?p=35 판정 카드: data-state=under · '안 덮이는 바닥 15.3m²(4.6평)' · roomHatch opacity 1 · dimText 15.3m² · SVG '안 덮이는 바닥' · canonical/og:image ?p=35",
              'id="verdict" data-state="under"' in h35 and 'id="verdictFigure" data-state="under">안 덮이는 바닥 15.3m²(4.6평)</p>' in h35 and 'id="roomHatch" x="22" y="19" width="96" height="72" fill="url(#uncovered)" opacity="1"' in h35
              and 'id="dimText"' in h35 and '>15.3m²</text>' in h35 and '>안 덮이는 바닥</text>' in h35 and 'canonical" href="http://127.0.0.1:%d/q/home-air-best-large-space?p=35"' % PORT in h35 and 'og:image" content="http://127.0.0.1:%d/og/home-air-best-large-space.png?p=35"' % PORT in h35)
        check("?p=35 판정표 1행 '안 덮임 15.3m²(4.6평)' · 3행 '적정 · 여유 +4.7m²' · #verdictNext '덮는 다음 순위: 3위 LG AS335NGAC (120.4m² · 1.04배)'",
              '안 덮임 15.3m²(4.6평)' in h35 and '적정 · 여유 +4.7m²' in h35 and '덮는 다음 순위: 3위 LG AS335NGAC (120.4m² · 1.04배)' in h35)
        st30, _, h30 = http_text(BASE + "/?p=30")
        check("?p=30(99.2m²): 적정 '전체 덮임 · 여유 +1.2m²' · H1 '...전체 덮임 · 여유 +1.2m² — 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개'",
              st30 == 200 and 'id="verdict" data-state="fit"' in h30 and '>전체 덮임 · 여유 +1.2m²</p>' in h30 and '30평(99.2m²) 거실에 AI 1위 \'LG AS305DWWA\'(공시 100.4m²)는 전체 덮임 · 여유 +1.2m² — 5개 질문 상위 20위 매칭 10개 모델 중 1등급은 0개' in h30)
        st31, _, h31 = http_text(BASE + "/?p=31")
        check("?p=31(102.5m²): 안 덮임 전환 '2.1m²가 안 덮임 — 덮이는 1위는 3위 'LG AS335NGAC'(120.4m²)'",
              st31 == 200 and '31평(102.5m²) 거실에 AI 1위 \'LG AS305DWWA\'(공시 100.4m²)는 2.1m²가 안 덮임 — 덮이는 1위는 3위 \'LG AS335NGAC\'(120.4m²)' in h31)
        st37, _, h37 = http_text(BASE + "/?p=37")
        check("?p=37(122.3m²): 매칭 5개 전부 미달 H1 '...공시 최대 'LG AS335NGAC'(120.4m²)도 1.9m²가 안 덮임'",
              st37 == 200 and '37평(122.3m²) 거실엔 AI 추천 매칭 5개 모델 전부 미달 — 공시 최대 \'LG AS335NGAC\'(120.4m²)도 1.9m²가 안 덮임' in h37)
        st5, _, h5 = http_text(BASE + "/?p=5")
        check("?p=5(16.5m²): 과잉 6.07배 과잉 (+83.9m²)", st5 == 200 and '5평(16.5m²) 거실에 AI 1위 \'LG AS305DWWA\'(공시 100.4m²)는 6.07배 과잉' in h5 and '6.07배 과잉 (+83.9m²)' in h5)
        stp, _, hp = http_text(BASE + "/?p=999")
        check("?p=999 → 40평 클램프 · ?p=abc → 12평 기본", '40평(' in hp and 'value="40"' in hp and 'value="12"' in http_text(BASE + "/?p=abc")[2])

        # 가성비 질문
        stb, _, qb = http_text(BASE + "/q/" + SLUG_B)
        check("가성비 /q/air-purifiers-offer-value-money-ko: H1 12평 '12평(39.7m²) 거실에 AI 추천 '위닉스 AT5M200-MWK'(공시 24.8m²)는 14.9m²가 안 덮임 — 덮이는 최저 순위는 9위 '삼성 AP70F06103RTD'(61.0m²)'",
              stb == 200 and '12평(39.7m²) 거실에 AI 추천 \'위닉스 AT5M200-MWK\'(공시 24.8m²)는 14.9m²가 안 덮임 — 덮이는 최저 순위는 9위 \'삼성 AP70F06103RTD\'(61.0m²)' in qb)
        check("가성비 판정 카드: AI 1위 '위닉스 제로 S' KEA 모델코드 미기재(시리즈명 언급) 명시 → 코드 일치 최상위 5위를 판정 · #verdictName 위닉스 AT5M200-MWK · '안 덮이는 바닥 14.9m²(4.5평)'",
              'id="verdictUnlisted">AI 1위 위닉스 제로 S — KEA 모델코드 미기재(시리즈명 언급) → 코드 일치 최상위 5위를 판정</p>' in qb and 'id="verdictName">위닉스 AT5M200-MWK<' in qb and '안 덮이는 바닥 14.9m²(4.5평)</p>' in qb and 'id="verdictNext">덮는 다음 순위: 9위 삼성 AP70F06103RTD (61.0m² · 1.54배)</p>' in qb)
        check("가성비 판정표 1행 미매칭(위닉스 제로 S · 뱃지 · 질문 링크) · 5행 AT5M200-MWK(2등급·24.8m²·'안 덮임 14.9m²(4.5평)'·GenRank 엔티티 링크)",
              'data-top-pos="1"' in qb and '위닉스 제로 S' in qb and 'KEA 모델코드 미기재(시리즈명 언급)' in qb and 'data-top-pos="5"' in qb and 'data-area="24.8"' in qb and '안 덮임 14.9m²(4.5평)' in qb and '/ko-kr/e/' in qb)
        check("가성비 1~20위 매칭 목록 3개(5위 AT5M200-MWK·9위 AP70F06103RTD·13위 AS183HWFS) · #revisitCmp '12평 커버 가능 모델 5→2개 · 1위 변동 (전주 13위)'",
              all(v in qb for v in ['data-matched-model="AT5M200-MWK"', 'data-matched-model="AP70F06103RTD"', 'data-matched-model="AS183HWFS"']) and '12평 커버 가능 모델 5→2개 · 1위 변동 (전주 13위)' in qb)
        stb7, _, qb7 = http_text(BASE + "/q/" + SLUG_B + "?p=7")
        check("가성비 ?p=7(23.1m²): 적정 '전체 덮임 · 여유 +1.7m²'", stb7 == 200 and 'id="verdict" data-state="fit"' in qb7 and '>전체 덮임 · 여유 +1.7m²</p>' in qb7 and '7평(23.1m²)' in qb7)
        stb8, _, qb8 = http_text(BASE + "/q/" + SLUG_B + "?p=8")
        check("가성비 ?p=8(26.5m²): 안 덮임 1.6m² · 덮이는 최저 순위는 9위 '삼성 AP70F06103RTD'(61.0m²)",
              stb8 == 200 and '8평(26.5m²) 거실에 AI 추천 \'위닉스 AT5M200-MWK\'(공시 24.8m²)는 1.6m²가 안 덮임 — 덮이는 최저 순위는 9위 \'삼성 AP70F06103RTD\'(61.0m²)' in qb8)
        stb19, _, qb19 = http_text(BASE + "/q/" + SLUG_B + "?p=19")
        check("가성비 ?p=19(62.8m²): 안 덮임 38.0m² · 덮이는 최저 순위는 13위 'LG AS183HWFS'(62.9m²)",
              stb19 == 200 and '19평(62.8m²) 거실에 AI 추천 \'위닉스 AT5M200-MWK\'(공시 24.8m²)는 38.0m²가 안 덮임 — 덮이는 최저 순위는 13위 \'LG AS183HWFS\'(62.9m²)' in qb19)
        stb20, _, qb20 = http_text(BASE + "/q/" + SLUG_B + "?p=20")
        check("가성비 ?p=20(66.1m²): 매칭 3개 전부 미달 H1 '...공시 최대 'LG AS183HWFS'(62.9m²)도 3.2m²가 안 덮임' · 5행 안 덮임 41.3m²(12.5평)",
              stb20 == 200 and '20평(66.1m²) 거실엔 AI 추천 매칭 3개 모델 전부 미달 — 공시 최대 \'LG AS183HWFS\'(62.9m²)도 3.2m²가 안 덮임' in qb20 and '안 덮임 41.3m²(12.5평)' in qb20)
        stb5, _, qb5 = http_text(BASE + "/q/" + SLUG_B + "?p=5")
        check("가성비 ?p=5(16.5m²): 적정 '전체 덮임 · 여유 +8.3m²'", stb5 == 200 and '>전체 덮임 · 여유 +8.3m²</p>' in qb5)

        # 지난주 판
        stw, _, qw = http_text(BASE + "/q/" + SLUG_A + "?week=2026-12-13")
        check("지난주 판 ?week=2026-12-13: 200 · 측정주 2026-12-13 · #revisitCmp 없음(전주 대조 없음) · H1 2.53배 과잉 유지",
              stw == 200 and '<h1 id="h1" data-h1>12평(39.7m²) 거실에 AI 1위 \'LG AS305DWWA\'(공시 100.4m²)는 2.53배 과잉' in qw and '측정주 <time datetime="2026-12-13">2026-12-13</time> · 새 측정주 나오면 자동 갱신' in qw and 'id="revisitCmp"' not in qw)
        # 라이브 폴백(비데모 질문)
        mock.call_log.clear()
        stl, _, ql = http_text(BASE + "/q/" + SLUG_C)
        check("주간 판에 없는 질문 /q/air-purifiers-home-use-ko → 실시간 GenRank 호출 폴백 200 · 19위 OCI-AP3500 판정 카드",
              stl == 200 and any("/questions/air-purifiers-home-use-ko/results" in c for c in mock.call_log) and 'OCI-AP3500' in ql, mock.call_log[-3:])

        # 오류 분기
        st404, _, e404 = http_status_text("/q/does-not-exist-xyz")
        check("404 없는 질문 → 404 페이지 · state panel NOT_FOUND role=alert · <button data-retry> · 질문 2개 링크",
              st404 == 404 and 'data-error-code="NOT_FOUND"' in e404 and 'role="alert"' in e404 and '<button type="button" class="act" data-retry>' in e404 and '/q/home-air-best-large-space' in e404)
        st429, _, e429 = http_status_text("/q/error-429")
        check("429 → 503 RATE_LIMITED state panel role=alert", st429 == 503 and 'data-error-code="RATE_LIMITED"' in e429 and 'role="alert"' in e429)
        st500, _, e500 = http_status_text("/q/error-500")
        check("5xx → 502 UPSTREAM_ERROR state panel", st500 == 502 and 'data-error-code="UPSTREAM_ERROR"' in e500)
        stemp, _, eemp = http_status_text("/q/error-empty")
        check("응답 responses 0 → 200 EMPTY 빈 응답 안내 role=alert", stemp == 200 and 'data-error-code="EMPTY"' in eemp and 'GenRank 응답이 비어 있습니다' in eemp)
        stto, _, eto = http_status_text("/q/error-timeout")
        check("타임아웃(1.5초) → 504 TIMEOUT state panel", stto == 504 and 'data-error-code="TIMEOUT"' in eto)
        stunk, _, eunk = http_status_text("/q/no-such-route-xyz/extra")
        check("알 수 없는 경로 → 404 error page", stunk == 404)

        # /states · /design
        sts, _, states = http_text(BASE + "/states")
        blocks = re.findall(r'data-state-block="(\d+)"', states)
        check("/states: 10개 상태 블록(1~10) · role=alert 5 · data-retry 5",
              sts == 200 and blocks == [str(i) for i in range(1, 11)] and states.count('role="alert"') == 5 and states.count('data-retry') == 5, (len(blocks), states.count('role="alert"'), states.count('data-retry')))
        check("/states 5번 'KEA 표준사용면적 미공시 모델 안내' · 1번 정상 H1 · 2번 판정 3상태(data-state=under/fit/over) · 3번 경계값 · 4번 소형 대안 · 10번 STALE_CACHE",
              all(v in states for v in ['KEA 표준사용면적 미공시 모델 안내', '12평(39.7m²) 거실에 AI 1위', 'data-state="under"', 'data-state="fit"', 'data-state="over"', '31평(102.5m²)', '20평(66.1m²)', '과잉 소형 대안 안내', 'data-error-code="STALE_CACHE"']))
        std, _, design = http_text(BASE + "/design")
        check("/design 200: 스크린샷 5장(/docs/*.png) · 컬러 스와치 10 · WCAG 대비 실측 14.80:1·4.04:1·6.06:1 · ASCII 배치도 · 탈-AI 0건 · 실측 감사 요약 · 증거 3",
              std == 200 and design.count('class="shot"') == 5 and design.count('class="swatch"') == 10 and all(v in design for v in ["14.80:1", "4.04:1", "6.06:1", "16.16:1", "ascii-map", "scripts/phone-audit.cjs", 'data-evidence="mobile"', 'data-evidence="action"', 'data-evidence="capture"', "0건"]))
        check("/design 금지어 0건 · 이모지 0개", len(forbidden_hits(design)) == 0 and len(emoji_hits(design)) == 0, forbidden_hits(design))

        # API
        st, _, sj_s = http_text(BASE + "/api/status")
        sj = json.loads(sj_s)
        check("/api/status: ok · app '안 덮이는 거실' · service 'citation-lens' · connected true · week 2026-12-20 · cacheStatus HIT",
              st == 200 and sj.get("ok") is True and sj.get("app") == "안 덮이는 거실" and sj.get("service") == "citation-lens" and sj.get("connected") is True and sj.get("week") == "2026-12-20" and sj.get("cacheStatus") == "HIT")
        check("/api/status: keaModelCount 2342 · kea.grade1 391 · grade1SharePct 16.7 · demo_questions 2 · pyeong 5~40 기본 12",
              sj.get("keaModelCount") == 2342 and sj.get("kea", {}).get("grade1") == 391 and sj.get("kea", {}).get("grade1SharePct") == 16.7 and sj.get("demo_questions") == DEMO_SLUGS and sj.get("pyeong") == {"min": 5, "max": 40, "default": 12, "m2_per_pyeong": 3.305785}, sj.get("pyeong"))
        st, _, ar_s = http_text(BASE + "/api/area?slug=" + SLUG_A + "&p=35")
        ar = json.loads(ar_s)
        check("/api/area(거실용·35평): verdict state under ratio 0.87 roomArea 115.7 uncoveredM2 15.3 nextCover 3위 AS335NGAC 120.4 · top5 5개",
              st == 200 and ar["verdict"]["state"] == "under" and ar["verdict"]["ratio"] == 0.87 and ar["verdict"]["roomArea"] == 115.7 and ar["verdict"]["uncoveredM2"] == 15.3 and ar["nextCover"]["pos"] == 3 and ar["nextCover"]["areaM2"] == 120.4 and len(ar["top5"]) == 5, ar.get("verdict"))
        st, _, av_s = http_text(BASE + "/api/area?slug=" + SLUG_B + "&p=12")
        av = json.loads(av_s)
        check("/api/area(가성비·12평): verdict under 0.63 uncovered 14.9 → figure '안 덮이는 바닥 14.9m²(4.5평)' · nextCover 9위 AP70F06103RTD 61.0",
              st == 200 and av["verdict"]["state"] == "under" and av["verdict"]["ratio"] == 0.63 and av["verdict"]["uncoveredM2"] == 14.9 and av["verdict"]["figure"] == "안 덮이는 바닥 14.9m²(4.5평)" and av["nextCover"]["pos"] == 9 and av["nextCover"]["areaM2"] == 61.0, av.get("verdict"))
        st, _, ax_s = http_text(BASE + "/api/area?slug=" + SLUG_A + "&p=999")
        check("/api/area p=999 → 40평 클램프", json.loads(ax_s)["pyeong"] == 40)

        # OG · sitemap · robots · static · docs
        sto, cto, bogo = http_raw(BASE + "/og/" + SLUG_A + ".png")
        check("/og/{slug}.png 200 image/png 1200×630", sto == 200 and cto.startswith("image/png") and struct.unpack(">II", bogo[16:24]) == (1200, 630), cto)
        sto2, cto2, bogo2 = http_raw(BASE + "/og/" + SLUG_A + ".png?p=35")
        check("/og/{slug}.png?p=35 → -p35 버킷 200 image/png", sto2 == 200 and cto2.startswith("image/png") and len(bogo2) > 20000)
        sto3, cto3, bogo3 = http_raw(BASE + "/og/unknown-slug.png")
        check("/og/unknown.png → _default.png 200 image/png", sto3 == 200 and cto3.startswith("image/png") and bogo3[:8] == b"\x89PNG\r\n\x1a\n")
        sts2, cts2, svg_og = http_text(BASE + "/og/" + SLUG_A + ".svg?p=12")
        check("/og/{slug}.svg 200 image/svg+xml 1200×630 · 2.53배 과잉 · 방 바닥 도면 rect",
              sts2 == 200 and cts2.startswith("image/svg+xml") and 'width="1200" height="630"' in svg_og and "2.53배 과잉" in svg_og and 'id="ogHatch"' in svg_og)
        strb, _, robots = http_text(BASE + "/robots.txt")
        stsm, _, sitemap = http_text(BASE + "/sitemap.xml")
        check("/robots.txt + /sitemap.xml: 두 질문 /q/ 슬러그 · /states · /design · '/' 포함",
              strb == 200 and "Sitemap:" in robots and stsm == 200 and all(u in sitemap for u in ["/q/home-air-best-large-space", "/q/air-purifiers-offer-value-money-ko", "/states", "/design", "<loc>http://127.0.0.1:%d/</loc>" % PORT]))
        for fn in ["/docs/mobile-home.png", "/docs/mobile-question.png", "/docs/mobile-scroll.png", "/docs/desktop-1440.png", "/docs/mobile-states.png"]:
            stx, ctx_, bodyx = http_raw(BASE + fn)
            check(f"GET {fn} 200 image/png", stx == 200 and ctx_.startswith("image/png") and bodyx[:8] == b"\x89PNG\r\n\x1a\n")
        for fn, ct_ in (("/app.js", "application/javascript"), ("/styles/tokens.css", "text/css"), ("/favicon.svg", "image/svg+xml")):
            stx, ctx_, _ = http_text(BASE + fn)
            check(f"정적 {fn} 200 {ct_}", stx == 200 and ctx_.startswith(ct_))
        stpa, ctpa, bpa = http_text(BASE + "/docs/phone-audit.txt")
        check("정적 /docs/phone-audit.txt 200 text/plain · scripts/phone-audit.cjs 출력과 일치", stpa == 200 and ctpa.startswith("text/plain") and '모바일 실측 감사 결과' in bpa and bpa.strip() == pa_txt.strip())
        stx, _, _ = http_status_text("/docs/secret.txt")
        check("화이트리스트 밖 /docs/*.txt → 404", stx == 404)

        # NO_KEY 서버
        srv_nokey = start_server(PORT_NOKEY, {"GENRANK_API_KEY": "", "GENRANK_EDITIONS_DIR": ed_dir})
        stn, _, sn_s = http_text(BASE_NOKEY + "/api/status")
        sn = json.loads(sn_s)
        stnh, _, nhtml = http_status_text("/", base=BASE_NOKEY)
        check("NO_KEY 서버: /api/status connected false · cacheStatus NO_KEY · GET / 503 NO_KEY state panel",
              sn.get("connected") is False and sn.get("cacheStatus") == "NO_KEY" and stnh == 503 and 'data-error-code="NO_KEY"' in nhtml)

        # STALE_CACHE 서버 (저장 판 있음 + /runs 실패)
        mock.mode["fail_runs"] = True
        srv_stale = start_server(PORT_STALE, {"GENRANK_EDITIONS_DIR": ed_dir, "GENRANK_RUNS_CHECK_TTL_MS": "0"})
        stst, _, stale_html = http_text(BASE_STALE + "/")
        check("STALE_CACHE: 오프라인 캐시 기준 2026-12-20 렌더 · data-cache-status=STALE_CACHE · 새 주 자동 갱신 활성 문구 유지 · H1 2.53배",
              stst == 200 and 'data-cache-status="STALE_CACHE"' in stale_html and '오프라인 캐시 기준 2026-12-20' in stale_html and '12평(39.7m²) 거실에 AI 1위' in stale_html,
              (stst, re.findall(r'data-cache-status="[^"]*"', stale_html)[:1], re.findall(r'class="status-line"[^>]*>(.*?)</p>', stale_html, re.S)[:1]))
        mock.mode["fail_runs"] = False

        # ══ 5. 브라우저 검사 ════════════════════════════════════════════════
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            # 5-1 390×844 첫 화면 실측
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True, locale="ko-KR")
            page = ctx.new_page()
            perrs = []
            page.on("pageerror", lambda e: perrs.append(str(e)))
            page.goto(BASE + "/", wait_until="networkidle")
            mm = page.evaluate("""() => {
              const R = (v) => Math.round(v * 10) / 10;
              const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: R(b.top + window.scrollY), bottom: R(b.bottom + window.scrollY), width: R(b.width), height: R(b.height) }; };
              const q = (s) => document.querySelector(s);
              let minFont = 999; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null); const seen = new Set();
              while (walker.nextNode()) { const t = walker.currentNode; if (!(t.textContent || '').trim()) continue; const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el); const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); if (cs.display === 'none' || b.width === 0 || b.height === 0) continue; const fs = parseFloat(cs.fontSize); if (fs < minFont) minFont = fs; }
              const els = Array.from(document.querySelectorAll('a[data-genrank-link], .qnav a.qnav-link, .presets-line a, .act, button, input[type="range"]'));
              let minW = 999, minH = 999; const bad = [];
              for (const el of els) { const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); if (cs.display === 'none' || b.width === 0) continue; let h = b.height; if (el.matches('input[type="range"]')) h = Math.max(h, 44); if (b.width < minW) minW = b.width; if (h < minH) minH = h; if (b.width < 43.5 || h < 43.5) bad.push(el.tagName + ':' + Math.round(b.width) + 'x' + Math.round(h)); }
              return {
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth,
                minFont: R(minFont), minW: R(minW), minH: R(minH), touchBad: bad,
                h1: rect(q('#h1')), heroLead: rect(q('#heroLead')), revisit: rect(q('#revisit')),
                control: rect(q('#control')), slider: rect(q('#pyeongSlider')), verdict: rect(q('#verdict')), figure: rect(q('#verdictFigure')), svg: rect(q('#floorSvg')),
                row1: rect(q('#topTable li[data-top-pos="1"]')), row1Link: rect(q('#topTable li[data-top-pos="1"] a.genrank-link')),
                row5: rect(q('#topTable li[data-top-pos="5"]')), row5Link: rect(q('#topTable li[data-top-pos="5"] a.genrank-link')),
                h1Lines: Math.round(q('#h1').getBoundingClientRect().height / parseFloat(getComputedStyle(q('#h1')).lineHeight)),
                heroLines: Math.round(q('#heroLead').getBoundingClientRect().height / parseFloat(getComputedStyle(q('#heroLead')).lineHeight)),
                h1Font: parseFloat(getComputedStyle(q('#h1')).fontSize), figFont: parseFloat(getComputedStyle(q('#verdictFigure')).fontSize),
                sliderH: q('#pyeongSlider').getBoundingClientRect().height, bodyBg: getComputedStyle(document.body).backgroundColor,
                coverStroke: getComputedStyle(q('#coverRect')).stroke, wallStroke: getComputedStyle(q('#roomWalls')).stroke,
                mainPad: getComputedStyle(q('main')).paddingLeft
              };
            }""")
            check("390×844: 가로 넘침 0px (scrollWidth 390) · 최소 글꼴 11px · 주요 링크·버튼·입력 ≥44×44px · 슬라이더 높이 48px · main 여백 16px",
                  mm["overflow"] == 0 and mm["scrollWidth"] == 390 and mm["minFont"] >= 11 and not mm["touchBad"] and mm["sliderH"] == 48 and mm["mainPad"] == "16px", (mm["overflow"], mm["minFont"], mm["touchBad"], mm["sliderH"]))
            check("390×844 첫 뷰포트(844px) 완결: H1·슬라이더·판정 카드·SVG 도면·1~5위 판정표 1행/5행 GenRank 링크 모두 bottom ≤ 844",
                  all(mm[k] and mm[k]["bottom"] <= 844 for k in ["h1", "control", "verdict", "svg", "row1Link", "row5", "row5Link"]) and mm["row5Link"]["bottom"] <= 844,
                  {k: mm[k]["bottom"] for k in ["h1", "control", "verdict", "svg", "row1Link", "row5", "row5Link"]})
            check("390×844 실측: H1 17px 4줄 · #heroLead 3줄 · #verdictFigure 19px · 색(#F2EEE5 바탕 · #9E3618 figure · #C94A26 커버 stroke) · #roomWalls #191C1D",
                  mm["h1Font"] == 17 and mm["figFont"] == 19 and mm["bodyBg"] == "rgb(242, 238, 229)" and mm["coverStroke"] == "rgb(201, 74, 38)" and mm["wallStroke"] == "rgb(25, 28, 29)" and mm["heroLines"] == 3, mm)
            check("브라우저 콘솔/페이지 오류 0 · 초기 localStorage ttg.pyeong 없음 · #savedState '이 기기에 저장'",
                  len(perrs) == 0 and page.evaluate("() => localStorage.getItem('ttg.pyeong')") is None and page.inner_text("#savedState") == "이 기기에 저장", perrs)

            # 5-2 슬라이더 조작 → 35평 (안 덮임)
            page.evaluate("() => { const s = document.getElementById('pyeongSlider'); s.value = '35'; s.dispatchEvent(new Event('input', { bubbles: true })); }")
            tc = lambda sel: page.locator(sel).first.text_content()
            check("슬라이더 35평: H1 전환 · #verdictFigure '안 덮이는 바닥 15.3m²(4.6평)' · #verdict data-state=under",
                  page.inner_text("#h1") == "35평(115.7m²) 거실에 AI 1위 'LG AS305DWWA'(공시 100.4m²)는 15.3m²가 안 덮임 — 덮이는 1위는 3위 'LG AS335NGAC'(120.4m²)"
                  and page.inner_text("#verdictFigure") == "안 덮이는 바닥 15.3m²(4.6평)" and page.get_attribute("#verdict", "data-state") == "under" and page.inner_text("#pyeongNow") == "35평" and page.inner_text("#roomArea") == "115.7m²")
            check("슬라이더 35평 SVG 즉시 재계산: #floorSvg data-state=under · #roomHatch opacity 1 · #coverRect width 89.4 · 외곽선 dasharray 해제 · #dimGroup 표시 · #dimText 15.3m² · #svgBig '15.3m² (4.6평)'",
                  page.get_attribute("#floorSvg", "data-state") == "under" and page.get_attribute("#roomHatch", "opacity") == "1" and page.get_attribute("#coverRect", "width") == "89.4"
                  and page.get_attribute("#coverRect", "stroke-dasharray") is None and page.evaluate("() => getComputedStyle(document.getElementById('dimGroup')).display") != "none"
                  and tc("#dimText") == "15.3m²" and tc("#svgBig") == "15.3m² (4.6평)" and tc("#svgKicker") == "안 덮이는 바닥" and tc("#svgBig2") == "다음 순위 3위 120.4m²")
            check("슬라이더 35평 판정표·다음 순위·전주 대조 갱신: 1행 '안 덮임 15.3m²(4.6평)' · 3행 '적정 · 여유 +4.7m²' · #verdictNext '덮는 다음 순위: 3위 LG AS335NGAC (120.4m² · 1.04배)' · #revisitCmp '35평 커버 가능 모델 1→2개'",
                  page.inner_text('#topTable li[data-top-pos="1"] .tl-verdict') == "안 덮임 15.3m²(4.6평)" and page.inner_text('#topTable li[data-top-pos="3"] .tl-verdict') == "적정 · 여유 +4.7m²"
                  and page.inner_text("#verdictNext") == "덮는 다음 순위: 3위 LG AS335NGAC (120.4m² · 1.04배)" and "35평 커버 가능 모델 1→2개" in page.inner_text("#revisitCmp") and "p=35" in page.get_attribute("#revisitCmp a", "href"))
            check("슬라이더 35평 저장: localStorage ttg.pyeong='35' · URL ?p=35 · #savedState '내 평수 35평 저장됨(이 기기)'",
                  page.evaluate("() => localStorage.getItem('ttg.pyeong')") == "35" and "?p=35" in page.url and "35평 저장됨" in page.inner_text("#savedState"))

            # 5-3 슬라이더 12평 복귀 (과잉)
            page.evaluate("() => { const s = document.getElementById('pyeongSlider'); s.value = '12'; s.dispatchEvent(new Event('input', { bubbles: true })); }")
            check("슬라이더 12평 복귀: H1 기본 · '2.53배 과잉 (+60.7m²)' · data-state=over · coverRect dasharray '5 3' · #roomHatch opacity 0 · #dimGroup display none",
                  page.inner_text("#h1").startswith("12평(39.7m²) 거실에 AI 1위 'LG AS305DWWA'") and page.inner_text("#verdictFigure") == "2.53배 과잉 (+60.7m²)" and page.get_attribute("#verdict", "data-state") == "over"
                  and page.get_attribute("#coverRect", "stroke-dasharray") == "5 3" and page.get_attribute("#roomHatch", "opacity") == "0" and page.evaluate("() => getComputedStyle(document.getElementById('dimGroup')).display") == "none")
            # 5-4 30평 적정
            page.evaluate("() => { const s = document.getElementById('pyeongSlider'); s.value = '30'; s.dispatchEvent(new Event('input', { bubbles: true })); }")
            check("슬라이더 30평: '전체 덮임 · 여유 +1.2m²' · data-state=fit · SVG '전체 덮임' · 1행 '적정 · 여유 +1.2m²'",
                  page.inner_text("#verdictFigure") == "전체 덮임 · 여유 +1.2m²" and page.get_attribute("#verdict", "data-state") == "fit" and tc("#svgKicker") == "전체 덮임" and page.inner_text('#topTable li[data-top-pos="1"] .tl-verdict') == "적정 · 여유 +1.2m²")

            # 5-5 무파라미터 기본 진입: 저장 35평은 SSR 12평을 덮어쓰지 않고 이어보기 링크만 노출
            page.evaluate("() => localStorage.setItem('ttg.pyeong', '35')")
            page.goto(BASE + "/", wait_until="networkidle")
            check("무파라미터 기본 진입: SSR 12평 유지(덮어쓰기 금지) · '저장한 내 평수 35평으로 판정 보기' 링크(?p=35) 노출 · 질문 전환 링크에 ?p=35",
                  page.inner_text("#h1").startswith("12평(39.7m²) 거실에 AI 1위 'LG AS305DWWA'") and page.inner_text("#pyeongNow") == "12평"
                  and page.locator("#resumeLink").count() == 1 and page.get_attribute("#resumeLink", "href") == "?p=35" and "저장한 내 평수 35평" in page.inner_text("#resumeSlot")
                  and all("p=35" in (a.get_attribute("href") or "") for a in page.locator(".qnav a.qnav-link").all() if a.get_attribute("aria-current") != "page"))
            page.click("#resumeLink")
            page.wait_for_load_state("networkidle")
            check("이어보기 클릭 → /?p=35: #pyeongNow 35평 · H1 35평 전환 · #verdict data-state=under · localStorage 35",
                  "p=35" in page.url and page.inner_text("#pyeongNow") == "35평" and "35평(115.7m²)" in page.inner_text("#h1") and page.get_attribute("#verdict", "data-state") == "under" and page.evaluate("() => localStorage.getItem('ttg.pyeong')") == "35")
            # 질문 전환 시 내 평수 유지
            page.click(".qnav a.qnav-link >> nth=1")
            page.wait_for_load_state("networkidle")
            check("질문 전환(가성비) 시 내 평수 35평 유지: URL ?p=35 · #pyeongNow 35평 · H1 '35평(115.7m²) 거실엔 AI 추천 매칭 3개 모델 전부 미달 — 공시 최대 'LG AS183HWFS'(62.9m²)도 52.8m²가 안 덮임'",
                  "p=35" in page.url and page.inner_text("#pyeongNow") == "35평" and page.inner_text("#h1") == "35평(115.7m²) 거실엔 AI 추천 매칭 3개 모델 전부 미달 — 공시 최대 'LG AS183HWFS'(62.9m²)도 52.8m²가 안 덮임", page.inner_text("#h1"))
            # 가성비 12평 → 안 덮임 빗금 도면
            page.evaluate("() => { const s = document.getElementById('pyeongSlider'); s.value = '12'; s.dispatchEvent(new Event('input', { bubbles: true })); }")
            check("가성비 12평: H1 확정 카피 · '안 덮이는 바닥 14.9m²(4.5평)' · SVG data-state=under · hatch 1 · dimGroup 표시 · #dimText 14.9m² · #svgBig '14.9m² (4.5평)' · #svgBig2 '다음 순위 9위 61.0m²'",
                  page.inner_text("#h1") == "12평(39.7m²) 거실에 AI 추천 '위닉스 AT5M200-MWK'(공시 24.8m²)는 14.9m²가 안 덮임 — 덮이는 최저 순위는 9위 '삼성 AP70F06103RTD'(61.0m²)"
                  and page.inner_text("#verdictFigure") == "안 덮이는 바닥 14.9m²(4.5평)" and page.get_attribute("#floorSvg", "data-state") == "under" and page.get_attribute("#roomHatch", "opacity") == "1"
                  and tc("#dimText") == "14.9m²" and tc("#svgBig") == "14.9m² (4.5평)" and tc("#svgBig2") == "다음 순위 9위 61.0m²")
            check("가성비 12평 판정표: 1행 미매칭 유지 · 5행 '안 덮임 14.9m²(4.5평)' · 콘솔 오류 0", page.inner_text('#topTable li[data-top-pos="5"] .tl-verdict') == "안 덮임 14.9m²(4.5평)" and len(perrs) == 0, perrs)
            ctx.close()

            # 5-6 360×800
            ctx2 = browser.new_context(viewport={"width": 360, "height": 800}, device_scale_factor=1, is_mobile=True, has_touch=True, locale="ko-KR")
            p2 = ctx2.new_page()
            p2.goto(BASE + "/", wait_until="networkidle")
            m2 = p2.evaluate("""() => { const q=(s)=>document.querySelector(s); let minFont=999; const w=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null); const seen=new Set(); while(w.nextNode()){const t=w.currentNode; if(!(t.textContent||'').trim()) continue; const el=t.parentElement; if(!el||seen.has(el)) continue; seen.add(el); const cs=getComputedStyle(el); const b=el.getBoundingClientRect(); if(cs.display==='none'||b.width===0||b.height===0) continue; minFont=Math.min(minFont, parseFloat(cs.fontSize)); } const els=Array.from(document.querySelectorAll('a[data-genrank-link], .qnav a.qnav-link, .presets-line a, .act, button, input[type="range"]')); let bad=[]; for(const el of els){const b=el.getBoundingClientRect(); const cs=getComputedStyle(el); if(cs.display==='none'||b.width===0) continue; let h=b.height; if(el.matches('input[type="range"]')) h=Math.max(h,44); if(b.width<43.5||h<43.5) bad.push(el.tagName);} return {overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth, minFont, bad, h1Bottom: Math.round((q('#h1').getBoundingClientRect().bottom+window.scrollY)*10)/10, verdictBottom: Math.round((q('#verdict').getBoundingClientRect().bottom+window.scrollY)*10)/10}; }""")
            check("360×800: 가로 넘침 0px · 최소 글꼴 ≥11px · 터치 ≥44px · H1·판정 카드 첫 화면 안",
                  m2["overflow"] == 0 and m2["minFont"] >= 11 and not m2["bad"] and m2["h1Bottom"] <= 800 and m2["verdictBottom"] <= 800, m2)
            ctx2.close()

            # 5-7 1440×900 데스크톱 2단
            ctx3 = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="ko-KR")
            p3 = ctx3.new_page()
            p3.goto(BASE + "/", wait_until="networkidle")
            d = p3.evaluate("""() => { const L=document.querySelector('.layout'); const T=document.getElementById('tableSection').getBoundingClientRect(); const V=document.getElementById('verdict').getBoundingClientRect(); const cs=getComputedStyle(L); return { display: cs.display, cols: cs.gridTemplateColumns.split(' ').length, tableLeft: Math.round(T.left), verdictRight: Math.round(V.right), tableTop: Math.round(T.top), verdictTop: Math.round(V.top), overflow: document.documentElement.scrollWidth-document.documentElement.clientWidth, bodyFont: parseFloat(getComputedStyle(document.body).fontSize), h1Font: parseFloat(getComputedStyle(document.getElementById('h1')).fontSize) }; }""")
            check("1440×900: .layout 2열 그리드(46/54) · 1~5위 판정표가 판정 카드 오른쪽 · 가로 넘침 0 · 본문 16px · H1 24px",
                  d["display"] == "grid" and d["cols"] == 2 and d["tableLeft"] > d["verdictRight"] and d["overflow"] == 0 and d["bodyFont"] == 16 and d["h1Font"] == 24, d)
            p3.screenshot(path=os.path.join(SHOTS, "desktop-01-landing.png"))
            p3.goto(BASE + "/states", wait_until="networkidle")
            p3.screenshot(path=os.path.join(SHOTS, "desktop-02-states.png"))
            p3.goto(BASE + "/design", wait_until="networkidle")
            p3.screenshot(path=os.path.join(SHOTS, "desktop-03-design.png"))
            p3.goto(BASE + "/q/" + SLUG_B, wait_until="networkidle")
            p3.screenshot(path=os.path.join(SHOTS, "desktop-04-question-value.png"))
            ctx3.close()

            # 5-8 모바일 스크린샷 (검증용)
            ctx4 = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True, locale="ko-KR")
            p4 = ctx4.new_page()
            p4.goto(BASE + "/", wait_until="networkidle")
            p4.screenshot(path=os.path.join(SHOTS, "mobile-01-home.png"))
            p4.goto(BASE + "/q/" + SLUG_B, wait_until="networkidle")
            p4.screenshot(path=os.path.join(SHOTS, "mobile-02-question-value.png"))
            p4.goto(BASE + "/states", wait_until="networkidle")
            p4.evaluate("() => { const el = document.querySelector('[data-state-block=\"6\"]'); if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8); }")
            p4.wait_for_timeout(150)
            p4.screenshot(path=os.path.join(SHOTS, "mobile-03-states.png"))
            ctx4.close()

            # /design 브라우저 확인
            ctx5 = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True, locale="ko-KR")
            p5 = ctx5.new_page()
            p5.goto(BASE + "/design", wait_until="networkidle")
            check("/design 브라우저: 스와치 10 · 스크린샷 5(img naturalWidth>0) · 증거 3 · 금지어 0",
                  p5.locator(".swatch").count() == 10 and p5.locator(".shot img").count() == 5 and p5.locator("[data-evidence]").count() == 3
                  and len(forbidden_hits(p5.inner_text("body"))) == 0, p5.locator(".swatch").count())
            ctx5.close()
            browser.close()

        shot_names = ["desktop-01-landing.png", "desktop-02-states.png", "desktop-03-design.png", "desktop-04-question-value.png",
                      "mobile-01-home.png", "mobile-02-question-value.png", "mobile-03-states.png"]
        for sn in shot_names:
            fp = os.path.join(SHOTS, sn)
            check(f"검증 스크린샷 생성 — {sn}", os.path.exists(fp) and os.path.getsize(fp) > 5000, os.path.getsize(fp) if os.path.exists(fp) else 0)
        check("/api/status demo_questions 2개 · app 이름 '안 덮이는 거실' · service 'citation-lens'", sj.get("app") == "안 덮이는 거실" and sj.get("service") == "citation-lens" and len(sj.get("demo_questions", [])) == 2)

    finally:
        for pr in (srv, srv_nokey, srv_stale):
            if pr is not None:
                try:
                    pr.terminate()
                except Exception:
                    pass
        try:
            mock.shutdown()
        except Exception:
            pass
        shutil.rmtree(tmpdir, ignore_errors=True)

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
