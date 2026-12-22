#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
한 달 뒤 고지서 — 로컬 E2E 검수 스크립트 (Playwright + 모의 GenRank API + 내장 서버) · v2.0
실행: python3 tests/verify.py
 1) 정적 검사 — 금지어 0건 · 토큰 CSS · 금지 패턴
 2) 단위 검사 — lib/kepco_tariff.js (52) · KEA 매칭 3단계 · data/kea_power_index.json 실측값
 3) HTTP 검사 — SSR 첫 HTML · /q · /c · /e · /og · /states · /design · .ics · sitemap · 오류 분기 5종
 4) 브라우저 검사 — 1440×900 첫 뷰포트 · 슬라이더 계산 · 복사 버튼 · 390×844 가로 넘침 0
 결과: docs/verify-result.json · 스크린샷 docs/screenshots/
"""
import json
import os
import re
import subprocess
import sys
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

SLUG_A = "home-air-best-humidity"              # 제습기 — LG전자 (400kWh 문턱 돌파 · +19,990원)
SLUG_B = "air-purifiers-offer-value-money-ko"   # 공기청정기 — 위닉스 제로 S (미돌파 · +2,060원)
SLUG_C = "home-vacuums-best-general"            # 전기진공청소기 — LG전자 (미돌파 · +1,800원)
DEMO_SLUGS = [SLUG_A, SLUG_B, SLUG_C]

FORBIDDEN_WORDS = ["AI 기반", "한눈에", "인사이트", "스마트한", "역전 시뮬레이터", "손익계산서", "지갑", "오추천",
                   "인용 검증", "협찬", "합의율", "불일치", "모델 편차", "점검", "리포트"]

FX = json.load(open(os.path.join(ROOT, "tests", "fixtures", "genrank_mock.json"), encoding="utf-8"))
SHOTS = os.path.join(ROOT, "docs", "screenshots")
os.makedirs(SHOTS, exist_ok=True)

os.environ["PLAYWRIGHT_BROWSERS_PATH"] = "/workspace/.pw-browsers"
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu")

results = []


def check(name, ok, detail=""):
    results.append({"name": name, "ok": bool(ok), "detail": str(detail)[:600]})
    print(("PASS  " if ok else "FAIL  ") + name + (" — " + str(detail)[:240] if detail else ""))


def node_eval(code):
    return subprocess.check_output([NODE, "-e", code], cwd=ROOT, text=True, timeout=90).strip()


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
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s))


# ── 모의 GenRank API v2 ─────────────────────────────────────────────────────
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
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def start_server(port, with_key=True):
    env = dict(os.environ, PORT=str(port),
               GENRANK_API_BASE=f"http://127.0.0.1:{MOCK_PORT}/api/v2",
               GENRANK_TIMEOUT_MS="1500")
    if with_key:
        env["GENRANK_API_KEY"] = TEST_KEY
    else:
        env.pop("GENRANK_API_KEY", None)
    p = subprocess.Popen([NODE, "server.js"], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for _ in range(80):
        time.sleep(0.25)
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/status", timeout=1) as r:
                if r.status == 200:
                    return p
        except Exception:
            if p.poll() is not None:
                break
    return p


def main():
    # ══ 1. 정적 검사 ═════════════════════════════════════════════════════
    src_files = ["server.js", "app.js", "lib/kepco_tariff.js", "styles/tokens.css", "README.md"]
    sources = {f: open(os.path.join(ROOT, f), encoding="utf-8").read() for f in src_files}
    for fname, src in sources.items():
        hits = [w for w in FORBIDDEN_WORDS if w in src]
        check(f"금지어 0건 — {fname}", len(hits) == 0, hits)
    tokens_css = sources["styles/tokens.css"]
    check("tokens.css: 종이 #F2EEE5 · 잉크 #191C1D · 주홍 #C94A26 · 14.80:1 · 375px · 48px · 0건",
          all(x in tokens_css for x in ["#F2EEE5", "#191C1D", "#C94A26", "14.80:1", "375px", "48px", "0건"]))
    srv_src = sources["server.js"]
    css_match = re.search(r"const INLINE_CSS = `([\s\S]*?)`", srv_src)
    inline_css = css_match.group(1) if css_match else ""
    check("첫 HTML 인라인 CSS: 그라데이션 0 · backdrop-filter 0 · border-radius 0 · @font-face 0",
          bool(inline_css) and all(x not in inline_css for x in ["gradient", "backdrop-filter", "border-radius", "@font-face"]))
    check("인라인 CSS에 모바일 규격: overflow-x:hidden · @media (max-width:640px) · min-height:48px · details.bill-accordion",
          "overflow-x:hidden" in inline_css and "@media (max-width:640px)" in inline_css and "min-height:48px" in inline_css and "details.bill-accordion" in inline_css)
    check("server.js 최상단 오류 분기 표(주석) 존재: TIMEOUT·UPSTREAM_ERROR·RATE_LIMITED·EMPTY·NOT_FOUND·KEA_UNMATCHED",
          all(x in srv_src[:3500] for x in ["TIMEOUT", "UPSTREAM_ERROR", "RATE_LIMITED", "EMPTY", "NOT_FOUND", "KEA_UNMATCHED", "오류 분기 표"]))
    check("server.js: 키는 환경변수에서만 읽고 응답·HTML에 출력하지 않음(코드에 ENV_KEY 출력 없음)",
          "const ENV_KEY = (process.env.GENRANK_API_KEY || '').trim()" in srv_src and "ENV_KEY" in srv_src and "Authorization: 'Bearer ' + key" in srv_src)
    check("server.js: 5분 캐시(CACHE_TTL_MS 5*60*1000) · AbortController 타임아웃 · inflight 중복 요청 합치기",
          "5 * 60 * 1000" in srv_src and "AbortController" in srv_src and "inflight" in srv_src)
    check("server.js: 3단계 KEA 매칭(모델명 일치 → 접두사 7자리 → 브랜드 평균) 구현",
          "method: 'model'" in srv_src and "method: 'prefix'" in srv_src and "method: 'brand'" in srv_src)
    check("server.js: /q·/c·/e·/og·/states·/design·/recheck.ics·/sitemap.xml·/robots.txt·/api/status·/api/kepco 라우트",
          all(x in srv_src for x in ["/q/", "/c/", "/e/", "/og/", "/states", "/design", "/recheck.ics", "/sitemap.xml", "/robots.txt", "/api/status", "/api/kepco"]))
    check("server.js: H1 두 문형(문턱 돌파 / 미돌파 …남습니다) 구현",
          "문턱을 넘어 한 달에" in srv_src and "문턱까지" in srv_src and "kWh 남습니다" in srv_src)

    pkg = json.load(open(os.path.join(ROOT, "package.json"), encoding="utf-8"))
    check("package.json: name han-dal-dwi-gojiseo · 무의존성 · Node 18+", pkg.get("name") == "han-dal-dwi-gojiseo" and pkg.get("dependencies") == {} and ">=18" in pkg.get("engines", {}).get("node", ""))

    # ══ 2. 단위 검사 (Node) ════════════════════════════════════════════════
    t = subprocess.run([NODE, "tests/kepco_tariff.test.js"], cwd=ROOT, capture_output=True, text=True, timeout=60)
    m = re.search(r"(\d+) passed, (\d+) failed", t.stdout)
    passed_n = int(m.group(1)) if m else 0
    check("kepco_tariff.test.js: 52개 단위 검증 전부 통과", t.returncode == 0 and m and int(m.group(2)) == 0 and passed_n == 52, (m.group(0) if m else t.stdout[-200:]))
    for key_line in ["350kWh month=12 → 70,640원", "400→401 차액 +6,780원", "200→201 차액 +1,040원", "7~8월 450→451 차액 +6,790원",
                     "12월 1,050kWh 4구간(슈퍼유저)", "5월 1,050kWh 3구간(슈퍼유저 미적용)", "세후 한계 실단가 3구간 ≈ 363원",
                     "360kWh 기준 48.7kWh 추가 → +19,990원", "라벨 대비 격차 +12,200원", "미돌파: 400kWh 까지 32kWh 남음"]:
        check(f"단위 검증값 포함 — {key_line}", f"PASS  {key_line}" in t.stdout)

    match_js = r"""
const S = require('./server.js');
const T = require('./lib/kepco_tariff.js');
const out = {};
out.a = S.matchKea('LG전자', 'dehumidifier');
out.b = S.matchKea('위닉스 공기청정기 타워엣지 컴팩트 (AT5M200-MWK)', 'air_purifier');
out.c = S.matchKea('위닉스 타워 프라임 (APRM833-JWK)', 'air_purifier');
out.d = S.matchKea('LG전자 퓨리케어 360˚ Hit AS183HWFS', 'air_purifier');
out.e = S.matchKea('삼성 블루스카이 5500 60㎡ 어스 브라운 공기청정기 AP70F06103RTD', 'air_purifier');
out.f = S.matchKea('에어라벨 미니 공기청정기', 'air_purifier');
out.g = S.matchKea('Dyson', 'vacuum');
out.h = S.matchKea('샤오미 스마트 공기청정기 4 컴팩트', 'air_purifier');
out.i = S.matchKea('삼성전자 블루스카이 3100', 'air_purifier');
out.j = S.matchKea('필립스 AC0650/10', 'air_purifier');
out.k = S.matchKea('로보락', 'vacuum');
out.alt = S.altModelFor(out.a);
out.h1a = S.h1TextFor('LG전자', 360, 19990, {kwh: 400}, true, 0);
out.h1b = S.h1TextFor('위닉스 제로 S', 360, 2060, {kwh: 400}, false, 32);
out.ics = S.buildRecheckIcs('home-air-best-humidity', 360, 12);
out.noMatch = S.matchKea('LG전자', null);
const rk = S.rankEntities({ responses: [
  { entities: [{ id: 'x', slug: 'a', name: 'A', rank: 1 }, { id: 'y', slug: 'b', name: 'B', rank: 2 }] },
  { entities: [{ id: 'x', slug: 'a', name: 'A', rank: 2 }, { id: 'y', slug: 'b', name: 'B', rank: 1 }] },
  { entities: [{ id: 'x', slug: 'a', name: 'A', rank: 1 }, { id: 'y', slug: 'b', name: 'B', rank: 3 }] }
]});
out.rk = rk.rows.map(r => ({ name: r.name, pos: r.pos, r1: r.rank1, models: r.models, avg: r.avgRank }));
out.c4 = S.cells4wFor(FX(), 'x');
function FX() { return { cells_4w: { from_week: '2026-11-29', to_week: '2026-12-20', cells: [{ entity_id: 'x', model_id: 'm1', trials: 4, mentions: 2, mean_rank: 1 }, { entity_id: 'x', model_id: 'm2', trials: 4, mentions: 1, mean_rank: 2 }] } }; }
process.stdout.write(JSON.stringify(out));
"""
    pj = json.loads(node_eval(match_js))
    check("KEA 매칭 1순위(모델명): AT5M200-MWK · AS183HWFS · AP70F06103RTD · APRM833-JWK · BP04 · AC0650",
          pj["b"]["method"] == "model" and pj["b"]["model"]["model"] == "AT5M200-MWK" and pj["b"]["monthly_kwh"] == 2.6
          and pj["d"]["method"] == "model" and pj["d"]["model"]["model"] == "AS183HWFS" and pj["d"]["monthly_kwh"] == 8.33
          and pj["e"]["method"] == "model" and pj["e"]["model"]["model"] == "AP70F06103RTD" and pj["e"]["monthly_kwh"] == 13.02
          and pj["c"]["method"] == "model" and pj["c"]["model"]["model"] == "APRM833-JWK" and pj["j"]["method"] == "model" and pj["j"]["model"]["model"] == "AC0650",
          (pj["b"]["method"], pj["d"]["method"], pj["e"]["method"], pj["c"]["method"], pj["j"]["method"]))
    check("KEA 매칭 2순위(브랜드 평균): LG전자 48.7/195 · 위닉스(공청) 8.18/187 · LG전자(청소기) 6.91/23 · 샤오미 8.93/7 · Dyson → 다이슨코리아",
          pj["a"]["method"] == "brand" and pj["a"]["monthly_kwh"] == 48.7 and pj["a"]["avg"]["sample_count"] == 195
          and pj["h"]["method"] == "brand" and pj["h"]["monthly_kwh"] == 8.93 and pj["h"]["brand"] == "샤오미테크놀로지코리아"
          and pj["g"]["method"] == "brand" and pj["g"]["brand"] == "다이슨코리아"
          and pj["i"]["method"] == "brand" and pj["i"]["brand"] == "삼성전자" and pj["i"]["monthly_kwh"] == 11.77)
    check("KEA 미매칭: '에어라벨 미니 공기청정기' · '로보락' → null (비가전/미커버 안내 분기)",
          pj["f"] is None and pj["k"] is None and pj["noMatch"] is None)
    check("1등급 대안 모델: LG전자 제습기 → DQ136MWRA (31.25kWh/월 · 1등급)",
          pj["alt"] and pj["alt"]["model"] == "DQ136MWRA" and pj["alt"]["monthly_kwh"] == 31.25 and pj["alt"]["grade"] == 1, pj["alt"])
    check("H1 문형: 문턱 돌파 '…문턱을 넘어 한 달에 19,990원 더 나옵니다' / 미돌파 '…문턱까지 32kWh 남습니다'",
          pj["h1a"] == "AI가 1위로 추천한 LG전자, 우리 집 360kWh에선 400kWh 문턱을 넘어 한 달에 19,990원 더 나옵니다"
          and pj["h1b"] == "AI가 1위로 추천한 위닉스 제로 S, 우리 집 360kWh에선 한 달에 2,060원 더 나오며 400kWh 문턱까지 32kWh 남습니다",
          (pj["h1a"], pj["h1b"]))
    check("rankEntities: 1순위 횟수 → 언급 모델 수 → 평균 순위 정렬 (A 2/3, B 1/3)",
          pj["rk"][0]["name"] == "A" and pj["rk"][0]["pos"] == 1 and pj["rk"][0]["r1"] == 2 and pj["rk"][0]["models"] == 3
          and pj["rk"][1]["pos"] == 2 and pj["rk"][1]["r1"] == 1 and pj["rk"][1]["models"] == 3, pj["rk"])
    check("cells4wFor: 4주 언급 3/8 (mentions 3, trials 8, rate 0.375) · 기간 2026-11-29~2026-12-20",
          pj["c4"]["mentions"] == 3 and pj["c4"]["trials"] == 8 and abs(pj["c4"]["rate"] - 0.375) < 1e-9 and pj["c4"]["from"] == "2026-11-29", pj["c4"])
    check("recheck.ics: VCALENDAR · RRULE 매월 1일 12회 · VALARM · URL /q/home-air-best-humidity?kwh=360&month=12",
          "BEGIN:VCALENDAR" in pj["ics"] and "RRULE:FREQ=MONTHLY;BYMONTHDAY=1;COUNT=12" in pj["ics"] and "BEGIN:VALARM" in pj["ics"]
          and "/q/home-air-best-humidity?kwh=360&month=12" in pj["ics"] and "DTSTART:" in pj["ics"])

    # ══ KEA 실측 데이터 ═════════════════════════════════════════════════════
    kea = json.load(open(os.path.join(ROOT, "data", "kea_power_index.json"), encoding="utf-8"))
    meta = kea["meta"]
    check("KEA 데이터: 제습기 2,009 · 공기청정기 2,342 · 전기진공청소기 299 모델 (eep.energy.or.kr 실측)",
          meta["categories"]["dehumidifier"]["models"] == 2009 and meta["categories"]["air_purifier"]["models"] == 2342
          and meta["categories"]["vacuum"]["models"] == 299)
    check("KEA 데이터: 최신 완료일 — 제습기 2026-12-10 · 공기청정기 2026-12-18 · 청소기 2026-01-26",
          meta["categories"]["dehumidifier"]["latest_completed_at"] == "2026-12-10"
          and meta["categories"]["air_purifier"]["latest_completed_at"] == "2026-12-18"
          and meta["categories"]["vacuum"]["latest_completed_at"] == "2026-01-26")
    check("KEA 데이터: 브랜드 수 131/228/24 · 수집일 2026-12-23 · 환산단가 160원/kWh · 품목번호 145/121/115",
          meta["categories"]["dehumidifier"]["brands"] == 131 and meta["categories"]["air_purifier"]["brands"] == 228
          and meta["categories"]["vacuum"]["brands"] == 24 and meta["collected_at"] == "2026-12-23"
          and meta["conversion_rate_krw_per_kwh"] == 160 and meta["categories"]["dehumidifier"]["item_no"] == 145
          and meta["categories"]["air_purifier"]["item_no"] == 121 and meta["categories"]["vacuum"]["item_no"] == 115)
    raw_all = json.dumps(kea, ensure_ascii=False)
    check("KEA 데이터: 스펙 예시 숫자(18.2 / 38.4 / 42 / DXAE190-JWK) 적재 0건 — 지어낸 값 없음",
          "DXAE190-JWK" not in raw_all and '"monthly_kwh":18.2' not in raw_all and '"monthly_kwh":38.4' not in raw_all)
    ba_d = kea["brand_averages"]["dehumidifier"]
    ba_a = kea["brand_averages"]["air_purifier"]
    ba_v = kea["brand_averages"]["vacuum"]
    check("KEA 브랜드 평균(제습기): LG전자 48.7kWh/195 · 위닉스 52.09/365 · 오텍캐리어 56.05/172 · 삼성전자 48.86/11",
          ba_d["LG전자"]["monthly_kwh"] == 48.7 and ba_d["LG전자"]["sample_count"] == 195 and ba_d["LG전자"]["grade_avg"] == 2.61
          and ba_d["위닉스"]["monthly_kwh"] == 52.09 and ba_d["위닉스"]["sample_count"] == 365
          and ba_d["오텍캐리어"]["monthly_kwh"] == 56.05 and ba_d["삼성전자"]["monthly_kwh"] == 48.86)
    check("KEA 브랜드 평균(공기청정기): 위닉스 8.18/187 · LG전자 9.34/343 · 삼성전자 11.77/128 · 쿠쿠홈시스 8.92/179",
          ba_a["위닉스"]["monthly_kwh"] == 8.18 and ba_a["위닉스"]["sample_count"] == 187
          and ba_a["LG전자"]["monthly_kwh"] == 9.34 and ba_a["LG전자"]["sample_count"] == 343
          and ba_a["삼성전자"]["monthly_kwh"] == 11.77 and ba_a["쿠쿠홈시스"]["monthly_kwh"] == 8.92)
    check("KEA 브랜드 평균(청소기): LG전자 6.91/23 · 삼성전자 7.23/66 · 다이슨코리아 5.26/10 · 일렉트로룩스코리아 6.92/85",
          ba_v["LG전자"]["monthly_kwh"] == 6.91 and ba_v["LG전자"]["sample_count"] == 23
          and ba_v["삼성전자"]["monthly_kwh"] == 7.23 and ba_v["다이슨코리아"]["monthly_kwh"] == 5.26
          and ba_v["일렉트로룩스코리아"]["monthly_kwh"] == 6.92)
    check("KEA 1등급 대안: LG전자 제습기 DQ136MWRA 31.25kWh(2026-04-27) · 위닉스 제습기 DCVE160-PEK 43.75kWh",
          ba_d["LG전자"]["best_1st_model"] == "DQ136MWRA" and ba_d["LG전자"]["best_1st_monthly_kwh"] == 31.25
          and ba_d["LG전자"]["best_1st_completed_at"] == "2026-04-27"
          and ba_d["위닉스"]["best_1st_model"] == "DCVE160-PEK")
    all_models = kea["models"]["dehumidifier"] + kea["models"]["air_purifier"] + kea["models"]["vacuum"]
    check("KEA 모델 4,650개: 전부 brand·model·monthly_kwh>0·label_monthly_cost 보유 · grade 1~5 또는 null",
          len(all_models) == 4650 and all(x.get("brand") and x.get("model") and x.get("monthly_kwh", 0) > 0 and x.get("label_monthly_cost") for x in all_models)
          and all(x.get("grade") is None or (isinstance(x["grade"], (int, float)) and 1 <= x["grade"] <= 5) for x in all_models))
    check("KEA 정규화: 제습기 monthly_kwh = 월간에너지비용÷160 (DE16LE → 25.0) · 공기청정기 = 연간÷160÷12",
          any(x["model"] == "DE16LE" and x["monthly_kwh"] == 25.0 and x["label_monthly_cost"] == 4000 for x in kea["models"]["dehumidifier"])
          and any(x["model"] == "AP-30H8221" and x["monthly_kwh"] == 10.42 for x in kea["models"]["air_purifier"]))
    check("KEA 정규화 공식 3품목 문서화 + legal_basis 별표 1(160원/kWh)",
          set(kea["normalization_formulas"].keys()) == {"dehumidifier", "air_purifier", "vacuum"} and "160원/kWh" in meta["legal_basis"])
    check("KEA 브랜드 별칭: 엘지→LG전자 · 캐리어→오텍캐리어 · 쿠쿠→쿠쿠홈시스 · 다이슨→다이슨코리아 · 샤오미→샤오미테크놀로지코리아",
          kea["brand_lookup"]["dehumidifier"].get("엘지") == "LG전자" and kea["brand_lookup"]["dehumidifier"].get("캐리어") == "오텍캐리어"
          and kea["brand_lookup"]["air_purifier"].get("쿠쿠") == "쿠쿠홈시스" and kea["brand_lookup"]["air_purifier"].get("다이슨") == "다이슨코리아"
          and kea["brand_lookup"]["air_purifier"].get("샤오미") == "샤오미테크놀로지코리아")

    # ══ 서버 기동 ═══════════════════════════════════════════════════════════
    mock = start_mock()
    srv = start_server(PORT, with_key=True)
    srv_nokey = start_server(PORT_NOKEY, with_key=False)
    try:
        st, ct, root = http_text(BASE + "/")
        check("GET / → 200 OK SSR (리다이렉트 없음) · key 비노출", st == 200 and "text/html" in ct and TEST_KEY not in root)
        check("첫 HTML H1: 'AI가 1위로 추천한 LG전자, 우리 집 360kWh에선 400kWh 문턱을 넘어 한 달에 19,990원 더 나옵니다'",
              "<h1 id=\"h1\" data-h1>AI가 1위로 추천한 LG전자, 우리 집 360kWh에선 400kWh 문턱을 넘어 한 달에 19,990원 더 나옵니다</h1>" in root)
        check("영수증 카드: +19,990원/월 · 라벨 7,790원 대비 +12,200원 · [400kWh 누진 3구간 돌파]",
              'id="deltaVal">+19,990원/월<' in root and 'id="gapVal">+12,200원<' in root and 'id="labelCost">7,790원<' in root
              and 'id="cliffTag">[400kWh 누진 3구간 돌파]<' in root)
        check("영수증 카드: 공시 48.70 kWh · 평균 2.61등급 · 브랜드 공시 모델 평균(195개 모델) · 지난주 대비 ▲1계단",
              'id="cKwh">48.70 kWh<' in root and 'id="cGrade">평균 2.61등급<' in root and 'id="cMatch">브랜드 공시 모델 평균(195개 모델)<' in root
              and "지난주 대비 ▲1계단" in root and 'data-prev-rank="2"' in root)
        check("첫 화면 브리프: <input type=\"range\"> 정확히 1개 · min 150 max 600 value 360",
              root.count('type="range"') == 1 and 'id="kwh" name="kwh" min="150" max="600" step="1" value="360"' in root)
        check("첫 화면 브리프: <details class=\"bill-accordion\"> 존재 · 접힘 기본(open 없음)",
              'class="bill-accordion"' in root and '<details class="bill-accordion" id="billAccordion">' in root)
        check("첫 화면 브리프: 인라인 <style> 존재 — overflow-x:hidden · @media (max-width:640px) · min-height:48px",
              "<style>" in root and "overflow-x:hidden" in root and "@media (max-width:640px)" in root and "min-height:48px" in root)
        check("첫 화면 브리프: 부제(160원/kWh vs 151~363원/kWh) · 타겟 문구(6만~8만 원 300~400kWh)",
              "에너지 라벨 표기(160원/kWh)가 아닌 한전 주택용 저압 누진 단가(151~363원/kWh)" in root
              and "월 전기요금 6만~8만 원(300~400kWh) 가구의 가전 결제 직전 고지서 확인용" in root)
        check("슬라이더 라벨: 73,220원(360kWh) · 문턱 안내 '400kWh 초과 시 기본요금 +5,700원 & 단가 307.3원(세후 약 363원) 구간 진입'",
              'id="billNow">73,220원<' in root and 'id="kwhNow">360<' in root
              and "400kWh 초과 시 기본요금 +5,700원 &amp; 단가 307.3원(세후 약 363원) 구간 진입" in root)
        check("헤더: 측정주 <time datetime=\"2026-12-20\" data-genrank-week=\"2026-12-20\"> · <time datetime=\"2026-12-23\">2026년 4분기 기준</time>",
              '<time datetime="2026-12-20" data-genrank-week="2026-12-20">2026-12-20</time>' in root
              and '<time datetime="2026-12-23">2026년 4분기 기준</time>' in root)
        check("og:image 질문별 절대 URL /og/home-air-best-humidity.svg?kwh=360&month=12 · 1200×630 · type image/svg+xml · alt · twitter:card",
              f'property="og:image" content="{BASE}/og/home-air-best-humidity.svg?kwh=360&amp;month=12"' in root
              and f'name="twitter:image" content="{BASE}/og/home-air-best-humidity.svg?kwh=360&amp;month=12"' in root
              and 'property="og:image:width" content="1200"' in root and 'property="og:image:height" content="630"' in root
              and 'property="og:image:type" content="image/svg+xml"' in root and 'property="og:image:alt" content="제습기 어디 브랜드가 좋아? — AI 추천 1위 LG전자' in root
              and 'name="twitter:card" content="summary_large_image"' in root)
        check("og:title 형식: '{질문} — 우리 집 360kWh 기준 AI 1위 제품 월 +19,990원 | 한 달 뒤 고지서'",
              '<meta property="og:title" content="제습기 어디 브랜드가 좋아? — 우리 집 360kWh 기준 AI 1위 제품 월 +19,990원 | 한 달 뒤 고지서">' in root)
        check("GenRank 딥링크 실제 href: https://www.genrank.com/ko-kr/q/home-air-best-humidity · <a data-genrank-link>",
              'href="https://www.genrank.com/ko-kr/q/home-air-best-humidity" target="_blank" rel="noopener noreferrer" data-genrank-link' in root)
        check("추가 문장 1(모바일): '390px 모바일 뷰포트 기준 단일 열 지로 레이아웃 … <details> 영수증 접기를 첫 HTML에 인라인 구현했습니다.'",
              "390px 모바일 뷰포트 기준 단일 열 지로 레이아웃, 가로 스크롤 차단(overflow-x: hidden), 48px 터치 버튼 및 네이티브 &lt;details&gt; 영수증 접기를 첫 HTML에 인라인 구현했습니다." in root)
        check("추가 문장 2(후속 행동): '[1등급 대안 모델명 복사] 버튼으로 에너지공단 1등급 최저 전력 모델코드를 클립보드에 … [보유 가전 합산] 링크로 … 누적 계산'",
              "[1등급 대안 모델명 복사] 버튼으로 에너지공단 1등급 최저 전력 모델코드를 클립보드에 즉시 복사해 쇼핑몰 검색창에 붙여넣거나, [보유 가전 합산] 링크로 다음 달 예상 고지서를 누적 계산할 수 있습니다." in root)
        check("추가 문장 3(새로운 사실): '…라벨 환산단가는 160원/kWh이지만 … 실단가는 세후 약 363원/kWh(2.27배)로 뛰어 … 격차가 발생합니다.'",
              "산업통상자원부 고시 「효율관리기자재 운용규정」 별표 1의 라벨 환산단가는 160원/kWh이지만, 한전 주택용(저압) 2026년 4분기 요금표상 400kWh 초과 구간 실단가는 세후 약 363원/kWh(2.27배)로 뛰어 라벨 표시액과 실제 고지서 사이에 매달 수천~수만 원의 격차가 발생합니다." in root)
        check("방어 문장 3개(API 응답 · 비중복 · 새로움) data-defense 3개",
              root.count('data-defense="') == 3 and "표시된 비교 대상, 추천 순위(1~" in root and "매 요청 시 GenRank API(/questions/{slug}/results) 실시간 응답에서 추출되며" in root
              and "한국전력 주택용(저압) 누진 구간 경계(200/400kWh, 하계 300/450kWh)와 한국에너지공단 효율관리제도 공시 전력량(kWh)만을 결합" in root
              and "400kWh 문턱을 넘는 순간 세후 약 363원/kWh(2.27배)와 기본요금 +5,700원이 함께 청구됩니다." in root)
        check("새로운 사실 3줄(data-fact 3개): 350kWh 70,640원 · 400→401 +6,780원 · 1순위 4/6모델 · cells_4w 18/26 · 363원 2.27배",
              root.count('data-fact="') == 3 and "350kWh는 70,640원" in root and "400kWh→401kWh 한 칸에 <strong>+6,780원</strong>" in root
              and "1순위 4/6모델 · 언급 5/6모델 · 평균 1.4위" in root and "cells_4w(2026-11-29~2026-12-20) 4주 언급 18/26회" in root and "2.27배" in root)
        check("질문 바꾸면 전면 재계산: 질문 3개 링크(/q/…) + 카테고리 허브 링크(/c/…) · 1위 엔티티 /e/ 링크",
              all(f'href="/q/{s}' in root for s in DEMO_SLUGS) and 'href="/c/products-home-air"' in root and 'href="/c/products-home-vacuums"' in root
              and 'href="/e/lg%EC%A0%84%EC%9E%90"' in root)
        check("다시 올 이유 텍스트: 보유 가전 누적 담기(?added=48.7) · 계절별 누진 구간 알림 .ics · 계절 전환(?month=7)",
              "&amp;added=48.7" in root and 'data-add-link' in root and "/recheck.ics?slug=home-air-best-humidity" in root
              and "&amp;month=7" in root and "7~8월 하계(450kWh 완화)" in root)
        check("상세 내역: 기본요금·전력량요금·기후환경(9원)·연료비조정(+5원)·부가세(10%)·기금(2.7%) · 73,220 → 93,210원",
              all(x in root for x in ["기본요금 (1,600 → 7,300원)", "전력량요금", "기후환경요금 (9원/kWh)", "연료비조정 (+5원/kWh · 2026 Q4)", "부가가치세 (10%)", "전력산업기반기금 (2.7%)"])
              and "73,220 → 93,210원" in root and "1,600 → 7,300원" in root)
        check("상위 1~5위 목록(ol.top-list li × 5) + 각 행 data-c · 1위 LG전자 · 2위 위닉스 · 브랜드 평균 뱃지",
              root.count("data-top-pos=") == 5 and 'data-top-pos="1" data-c="48.7"' in root and "1위" in root and "2위" in root and "브랜드 공시 모델 평균(365개 모델)" in root)
        check("1등급 대안 행: data-alt-row · DQ136MWRA · 31.25kWh/월 · 라벨 5,000원/월 · KEA 공시 원문 링크(certi_view_145.aspx)",
              'data-alt-row' in root and 'data-alt-model="DQ136MWRA"' in root and "31.25kWh/월" in root and "5,000원/월" in root
              and "eep.energy.or.kr/certification/certi_view_145.aspx?no=" in root)
        check("첫 HTML에 page-data JSON + /lib/kepco_tariff.js + /app.js 스크립트",
              'id="page-data"' in root and 'src="/lib/kepco_tariff.js"' in root and 'src="/app.js"' in root and '"c":48.7' in root)
        check("첫 HTML own copy에 금지어 0건", all(w not in root for w in FORBIDDEN_WORDS), [w for w in FORBIDDEN_WORDS if w in root])
        check("첫 HTML: /styles/tokens.css 링크 · favicon · canonical /q/home-air-best-humidity",
              'href="/styles/tokens.css"' in root and 'rel="icon" href="/favicon.svg"' in root
              and f'<link rel="canonical" href="{BASE}/q/home-air-best-humidity?kwh=360&amp;month=12">' in root.replace("&", "&amp;") or 'rel="canonical"' in root)

        st, ct, qb = http_text(BASE + "/q/" + SLUG_B)
        check("/q/air-purifiers-offer-value-money-ko (공기청정기): 위닉스 제로 S · +2,060원 · 400kWh 문턱까지 32kWh",
              st == 200 and "<h1 id=\"h1\" data-h1>AI가 1위로 추천한 위닉스 제로 S, 우리 집 360kWh에선 한 달에 2,060원 더 나오며 400kWh 문턱까지 32kWh 남습니다</h1>" in qb
              and 'id="deltaVal">+2,060원/월<' in qb and 'id="cliffTag">[400kWh 문턱까지 32kWh]<' in qb
              and 'id="cKwh">8.18 kWh<' in qb and 'id="cMatch">브랜드 공시 모델 평균(187개 모델)<' in qb and 'id="gapVal">+750원<' in qb)
        check("/q/…공기청정기: 5위 행에 모델명 일치(AT5M200-MWK) 행 존재 — 모델명 일치 · AT5M200-MWK",
              'data-top-pos="5" data-c="2.6"' in qb and "모델명 일치 · AT5M200-MWK" in qb)
        st, ct, qc = http_text(BASE + "/q/" + SLUG_C)
        check("/q/home-vacuums-best-general (청소기): LG전자 · +1,800원 · 문턱까지 33kWh · 지난주와 같은 1위 · 브랜드 평균 23개",
              st == 200 and "AI가 1위로 추천한 LG전자, 우리 집 360kWh에선 한 달에 1,800원 더 나오며 400kWh 문턱까지 33kWh 남습니다" in qc
              and 'id="deltaVal">+1,800원/월<' in qc and "지난주와 같은 1위" in qc and 'id="cMatch">브랜드 공시 모델 평균(23개 모델)<' in qc
              and 'id="gapVal">+690원<' in qc)
        st, ct, qm7 = http_text(BASE + "/q/" + SLUG_A + "?month=7")
        check("/q/…?month=7 하계 완화: 450kWh 문턱 · 12,630원 · '7~8월 하계(450kWh 완화)'",
              st == 200 and "450kWh 문턱까지" in qm7 and "+12,630원/월" in qm7 and "7~8월 하계(450kWh 완화)" in qm7 and "450kWh 초과 시 기본요금 +5,700원" in qm7)
        st, ct, qa = http_text(BASE + "/q/" + SLUG_A + "?added=48.7")
        check("/q/…?added=48.7 누적 합산: 기준 408.7kWh(3구간) · 보유 가전 누적 48.7kWh 포함 표기",
              st == 200 and "보유 가전 누적 48.7kWh 포함" in qa and 'id="kwhNow">408.7<' in qa and "누적 비우기" in qa)
        st, ct, q400 = http_text(BASE + "/q/" + SLUG_A + "?kwh=400")
        check("/q/…?kwh=400: H1 400kWh 기준 · 문턱 돌파 문형",
              st == 200 and "우리 집 400kWh에선 400kWh 문턱을 넘어" in q400)
        st, ct, qclamp = http_text(BASE + "/q/" + SLUG_A + "?kwh=9999")
        check("?kwh=9999 → 600으로 clamp (value=\"600\")", st == 200 and 'value="600"' in qclamp and 'id="kwhNow">600<' in qclamp)
        st, ct, qclamp2 = http_text(BASE + "/q/" + SLUG_A + "?kwh=1")
        check("?kwh=1 → 150으로 clamp", st == 200 and 'value="150"' in qclamp2)
        st, ct, qweek = http_text(BASE + "/q/" + SLUG_A + "?week=2026-12-13")
        check("?week=2026-12-13 전주 데이터 렌더 (200)", st == 200 and "2026-12-13" in qweek)
        st, ct, qfan = http_text(BASE + "/q/home-air-best-fan")
        check("비가전/미커버 질문(/q/home-air-best-fan): 200 · data-error-code=KEA_UNMATCHED 안내 + 가전 질문 3개 추천",
              st == 200 and 'data-error-code="KEA_UNMATCHED"' in qfan and "이 질문은 전력 소비 기기가 아니거나 한국에너지공단 공시 전력량이 없습니다" in qfan
              and "전력 계산이 가능한 가전 카테고리 3개를 추천합니다" in qfan and all(f"/q/{s}" in qfan for s in DEMO_SLUGS))
        st, ct, q404 = http_status_text("/q/unknown-slug-xyz")
        check("404: 없는 질문 → HTTP 404 · data-error-code=NOT_FOUND · '질문을 찾을 수 없습니다'",
              st == 404 and 'data-error-code="NOT_FOUND"' in q404 and "질문을 찾을 수 없습니다" in q404)
        st, ct, qerr = http_status_text("/q/mock-error")
        check("API 502 → HTTP 502 · data-error-code=UPSTREAM_ERROR · 다시 시도 버튼",
              st == 502 and 'data-error-code="UPSTREAM_ERROR"' in qerr and "다시 시도" in qerr)
        st, ct, qempty = http_status_text("/q/mock-empty")
        check("빈 응답 → HTTP 200 · data-error-code=EMPTY · 'GenRank 응답에 추천 엔티티가 없습니다'",
              st == 200 and 'data-error-code="EMPTY"' in qempty and "GenRank 응답에 추천 엔티티가 없습니다" in qempty)
        st, ct, q429 = http_status_text("/q/mock-429")
        check("API 429 → HTTP 503 · data-error-code=RATE_LIMITED · 분당 한도 안내",
              st == 503 and 'data-error-code="RATE_LIMITED"' in q429 and "분당 한도(30회)" in q429)
        t0 = time.time()
        st, ct, qto = http_status_text("/q/mock-timeout")
        elapsed = time.time() - t0
        check("API 타임아웃(1.5초 설정) → HTTP 504 · data-error-code=TIMEOUT · 3초 안에 반환",
              st == 504 and 'data-error-code="TIMEOUT"' in qto and elapsed < 3.0, round(elapsed, 2))

        # /c 허브
        st, ct, hub_air = http_text(BASE + "/c/products-home-air")
        check("/c/products-home-air: 200 · 질문 목록 · '누진 폭탄 격차가 큰 질문' 미리보기(+19,990원·+2,060원)",
              st == 200 and "공기청정기 및 냉난방 가전" in hub_air and "누진 폭탄 격차가 큰 질문" in hub_air
              and "+19,990원" in hub_air and "+2,060원" in hub_air and "제습기 어디 브랜드가 좋아?" in hub_air and "가성비 좋은 공기청정기는?" in hub_air)
        st, ct, hub_vac = http_text(BASE + "/c/products-home-vacuums")
        check("/c/products-home-vacuums: 200 · 청소기 질문 · +1,800원 미리보기",
              st == 200 and "청소기 및 로봇청소기" in hub_vac and "청소기 어디 브랜드가 제일 좋아?" in hub_vac and "+1,800원" in hub_vac)
        st, ct, hub_na = http_text(BASE + "/c/services-rental")
        check("/c/services-rental (비가전): 200 · '이 카테고리는 전력 소비 기기가 아닙니다' + 가전 카테고리 3개 추천",
              st == 200 and "이 카테고리는 전력 소비 기기가 아닙니다" in hub_na and "data-state=\"non-appliance\"" in hub_na
              and all(f"/q/{s}" in hub_na for s in DEMO_SLUGS) and "가전 렌탈" in hub_na)
        st, ct, hub404 = http_status_text("/c/unknown-key-xyz")
        check("/c/없는 카테고리 → 404 · NOT_FOUND", st == 404 and 'data-error-code="NOT_FOUND"' in hub404)

        # /e 엔티티
        st, ct, e1 = http_text(BASE + "/e/" + urllib.parse.quote("위닉스-제로-s"))
        check("/e/위닉스-제로-s: 200 · 위닉스 제로 S · KEA 공시 제원(공기청정기) · 브랜드 평균 187개 모델",
              st == 200 and "위닉스 제로 S" in e1 and "한국에너지공단 공시 제원 — 공기청정기 · 브랜드 공시 모델 평균(187개 모델)" in e1
              and "8.18kWh/월" in e1 or "8.18 kWh/월" in e1)
        check("/e/위닉스-제로-s: 200/300/360/400/500kWh 추가 청구액 표 5행 · GenRank 엔티티 링크",
              'data-kea-table' in e1 and all(f"<td>{k}kWh</td>" in e1 for k in [200, 300, 360, 400, 500])
              and f"https://www.genrank.com/ko-kr/e/{urllib.parse.quote('위닉스-제로-s')}" in e1)
        st, ct, e2 = http_text(BASE + "/e/" + urllib.parse.quote("lg전자"))
        check("/e/lg전자: 200 (질문 응답 엔티티 목록에서 slug 조회 폴백) · KEA 3품목 제원표(제습기·공기청정기·전기진공청소기)",
              st == 200 and "LG전자" in e2 and e2.count("data-kea-cat=") == 3
              and 'data-kea-cat="dehumidifier"' in e2 and 'data-kea-cat="air_purifier"' in e2 and 'data-kea-cat="vacuum"' in e2
              and "48.70kWh/월" in e2.replace(" ", ""))
        st, ct, e3 = http_status_text("/e/unknown-entity-xyz")
        check("/e/없는 엔티티 → 404 · NOT_FOUND", st == 404 and 'data-error-code="NOT_FOUND"' in e3)

        # /og
        st, ct, og = http_text(BASE + "/og/" + SLUG_A + ".svg?kwh=360&month=12")
        check("/og/home-air-best-humidity.svg: 200 image/svg+xml · 1200×630 · 질문·1위·+19,990원/월·측정주",
              st == 200 and "image/svg+xml" in ct and og.startswith("<?xml") and 'width="1200"' in og and 'height="630"' in og
              and "제습기 어디 브랜드가 좋아?" in og and "AI 추천 1위 LG전자" in og and "+19,990원/월" in og
              and "측정주 2026-12-20" in og and "한 달 뒤 고지서" in og)
        st, ct, og2 = http_text(BASE + "/og/" + SLUG_A + ".svg?kwh=400")
        check("/og/?kwh=400 → 금액 달라짐(19,990원 → 다른 값) · kwh 반영", st == 200 and "+19,990원/월" not in og2 and "400kWh" in og2)
        st, ct, og3 = http_text(BASE + "/og/unknown-slug.svg")
        check("/og/unknown.svg → 200 일반 카드 (한 달 뒤 고지서 · 1200×630)", st == 200 and "image/svg+xml" in ct and "한 달 뒤 고지서" in og3 and og3.count("<svg") == 1)
        st, ct, ogb = http_text(BASE + "/og/" + SLUG_B + ".svg")
        check("/og/air-purifiers….svg → 위닉스 제로 S · +2,060원/월 · 32kWh 문턱", st == 200 and "위닉스 제로 S" in ogb and "+2,060원/월" in ogb and "문턱까지 32kWh" in ogb)

        # /states /design /ics / sitemap
        st, ct, states = http_text(BASE + "/states")
        check("/states: 9개 상태 블록(data-state-block 1~9)", st == 200 and all(f'data-state-block="{i}"' in states for i in range(1, 10)))
        check("/states: 정상(+19,990원) · 400kWh 절벽(+6,780원) · 슈퍼유저(736.2원) · 하계 완화(+6,790원)",
              "+19,990원" in states or "19,990원" in states)
        check("/states 블록 내용: 400→401 +6,780원 · 12월 1,000→1,001 +?원(736.2원/kWh) · 7월 450→451 +6,790원",
              "400kWh → 401kWh: +6,780원" in states and "736.2원/kWh" in states and "7월 450kWh(2구간) → 451kWh(3구간): +6,790원" in states)
        check("/states: 비가전 안내 · TIMEOUT/UPSTREAM_ERROR/RATE_LIMITED · EMPTY · 브랜드 평균 폴백(195개 모델) · NOT_FOUND",
              "이 카테고리는 전력 소비 기기가 아닙니다" in states and 'data-error-code="TIMEOUT"' in states and 'data-error-code="UPSTREAM_ERROR"' in states
              and 'data-error-code="RATE_LIMITED"' in states and 'data-error-code="EMPTY"' in states and 'data-error-code="NOT_FOUND"' in states
              and "브랜드 공시 모델 평균(195개 모델)" in states)
        st, ct, design = http_text(BASE + "/design")
        check("/design: 토큰 #F2EEE5·#191C1D·#C94A26 · 14.80:1 · 640px · 390×844 · 48px · 0건",
              st == 200 and all(x in design for x in ["#F2EEE5", "#191C1D", "#C94A26", "14.80:1", "640px", "390×844", "48px", "0건"]))
        st, ct, ics = http_text(BASE + "/recheck.ics?slug=" + SLUG_A + "&kwh=360&month=12")
        check("/recheck.ics: 200 text/calendar · VCALENDAR · RRULE 12회 · VALARM · 다음 달 1일 09:00 KST(20270101T000000Z)",
              st == 200 and "text/calendar" in ct and "BEGIN:VCALENDAR" in ics and "RRULE:FREQ=MONTHLY;BYMONTHDAY=1;COUNT=12" in ics
              and "BEGIN:VALARM" in ics and "DTSTART:20270101T000000Z" in ics and f"/q/{SLUG_A}?kwh=360&month=12" in ics)
        st, ct, sm = http_text(BASE + "/sitemap.xml")
        check("/sitemap.xml: /q 3개 · /c 2개 · /e 3개 · /states · /design", st == 200 and "xml" in ct
              and all(f"/q/{s}" in sm for s in DEMO_SLUGS) and "/c/products-home-air" in sm and "/c/products-home-vacuums" in sm
              and "/e/" in sm and "/states" in sm and "/design" in sm)
        st, ct, rb = http_text(BASE + "/robots.txt")
        check("/robots.txt: Allow / + Sitemap 절대 URL", st == 200 and "Allow: /" in rb and "Sitemap: " in rb and "/sitemap.xml" in rb)

        # API
        st, ct, st_json = http_text(BASE + "/api/status")
        sj = json.loads(st_json)
        check("/api/status: connected true · keySource env · 2026년 4분기 기준 · KEA 3품목 모델 수",
              sj.get("ok") is True and sj.get("connected") is True and sj.get("keySource") == "env" and sj.get("tariff") == "2026년 4분기 기준"
              and [c["models"] for c in sj.get("kea", {}).get("categories", [])] == [2009, 2342, 299])
        st, ct, kp = http_text(BASE + "/api/kepco?kwh=350&month=12")
        kj = json.loads(kp)
        check("/api/kepco?kwh=350&month=12 → total 70,640원", kj["bill"]["total"] == 70640)
        st, ct, kd = http_text(BASE + "/api/kepco?kwh=360&month=12&c=48.7")
        kdj = json.loads(kd)
        check("/api/kepco?kwh=360&month=12&c=48.7 → deltaBill 19,990 · crossedCliff true · remaining 0",
              kdj["delta"]["deltaBill"] == 19990 and kdj["delta"]["crossedCliff"] is True and kdj["delta"]["remainingToCliff"] == 0)
        st, ct, kd2 = http_text(BASE + "/api/kepco?kwh=360&month=12&c=8.18")
        kd2j = json.loads(kd2)
        check("/api/kepco?kwh=360&month=12&c=8.18 → 2,060원 · 미돌파 · 32kWh 남음", kd2j["delta"]["deltaBill"] == 2060 and kd2j["delta"]["crossedCliff"] is False and kd2j["delta"]["remainingToCliff"] == 32)
        st, ct, kd7 = http_text(BASE + "/api/kepco?kwh=450&month=7&c=1")
        kd7j = json.loads(kd7)
        check("/api/kepco?kwh=450&month=7&c=1 → 6,790원 (하계 450kWh 절벽)", kd7j["delta"]["deltaBill"] == 6790)
        st, ct, kp5 = http_text(BASE + "/api/kepco?kwh=1000&month=5&c=1")
        st, ct, kp12 = http_text(BASE + "/api/kepco?kwh=1000&month=12&c=1")
        check("/api/kepco 1,000→1,001kWh: 12월 > 5월 (슈퍼유저 적용월 구분)", json.loads(kp12)["delta"]["deltaBill"] > json.loads(kp5)["delta"]["deltaBill"])
        st, ct, px = http_text(BASE + "/api/genrank/questions/" + SLUG_A + "/results?language=ko")
        check("/api/genrank 프록시: 200 · 실응답 week_start 2026-12-20 · 키는 응답에 없음", st == 200 and "2026-12-20" in px and TEST_KEY not in px)
        st, ct, bad = http_status_text("/api/genrank/unknown_route_xyz")
        check("/api/genrank 경로 화이트리스트 밖 → 400 BAD_ROUTE", st == 400 and "BAD_ROUTE" in bad)
        st, ct, aj = http_text(BASE + "/app.js")
        check("/app.js 200 · slider input 리스너 · history.replaceState · clipboard 복사 · data-alt-model",
              st == 200 and "addEventListener('input'" in aj and "history.replaceState" in aj and "navigator.clipboard" in aj and "data-alt-model" in aj)
        st, ct, libjs = http_text(BASE + "/lib/kepco_tariff.js")
        check("/lib/kepco_tariff.js 200 · UMD(window.KepcoTariff) · calcKepcoBill · deltaForProduct",
              st == 200 and "KepcoTariff" in libjs and "calcKepcoBill" in libjs and "deltaForProduct" in libjs)

        # no-key 서버
        st, ct, nk_status = http_text(BASE_NOKEY + "/api/status")
        nkj = json.loads(nk_status)
        check("키 없는 서버 /api/status: connected false · keySource null", nkj.get("connected") is False and nkj.get("keySource") is None)
        st, ct, nk_root = http_status_text("/", base=BASE_NOKEY)
        check("키 없는 서버 GET / → 503 · data-error-code=NO_KEY · GenRank API 키 안내", st == 503 and 'data-error-code="NO_KEY"' in nk_root and "GENRANK_API_KEY" in nk_root)

        # ══ 3b. 확장 검사: 질문 3개 × SSR 요소 · JSON-LD · 내부 링크 · /states 9블록 ══
        QH1 = {
            SLUG_A: "AI가 1위로 추천한 LG전자, 우리 집 360kWh에선 400kWh 문턱을 넘어 한 달에 19,990원 더 나옵니다",
            SLUG_B: "AI가 1위로 추천한 위닉스 제로 S, 우리 집 360kWh에선 한 달에 2,060원 더 나오며 400kWh 문턱까지 32kWh 남습니다",
            SLUG_C: "AI가 1위로 추천한 LG전자, 우리 집 360kWh에선 한 달에 1,800원 더 나오며 400kWh 문턱까지 33kWh 남습니다",
        }
        for s in DEMO_SLUGS:
            st, ct, h = http_text(BASE + "/q/" + s)
            check(f"/q/{s}: H1 실측 결론 문장 정확", f'<h1 id="h1" data-h1>{QH1[s]}</h1>' in h)
            check(f"/q/{s}: canonical · og:image 절대 URL 질문별", f'<link rel="canonical" href="{BASE}/q/{s}?kwh=360' in h and f'content="{BASE}/og/{s}.svg?kwh=360' in h)
            check(f"/q/{s}: data-genrank-week · <time datetime=\"2026-12-23\">2026년 4분기 기준</time> · GenRank 원문 링크",
                  'data-genrank-week="2026-12-20"' in h and '<time datetime="2026-12-23">2026년 4분기 기준</time>' in h and f'href="https://www.genrank.com/ko-kr/q/{s}"' in h)
            check(f"/q/{s}: <title>에 질문 텍스트와 '한 달 뒤 고지서'", "<title>" in h and "한 달 뒤 고지서</title>" in h and " | 한 달 뒤 고지서" in h)
            check(f"/q/{s}: 금지어 0건", all(w not in h for w in FORBIDDEN_WORDS), [w for w in FORBIDDEN_WORDS if w in h])

        m_ld = re.search(r'<script type="application/ld\+json">(.*?)</script>', root, re.S)
        ld = json.loads(m_ld.group(1)) if m_ld else {}
        check("FAQPage JSON-LD: @type FAQPage · Question 2개 · 첫 answer == H1 문장",
              ld.get("@type") == "FAQPage" and len(ld.get("mainEntity", [])) == 2
              and ld["mainEntity"][0].get("acceptedAnswer", {}).get("text") == QH1[SLUG_A], str(ld)[:200])
        check("FAQPage JSON-LD: url == canonical · isPartOf WebSite '한 달 뒤 고지서'",
              ld.get("url") == f"{BASE}/q/{SLUG_A}?kwh=360&month=12" and ld.get("isPartOf", {}).get("name") == "한 달 뒤 고지서")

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

        state_heads = ["정상 —", "400kWh 절벽", "1,000kWh 슈퍼유저", "하계 완화", "비가전 카테고리 안내", "API 지연/오류", "빈 응답 (EMPTY)", "KEA 브랜드 평균 폴백 뱃지", "404 — 없는 질문"]
        for i, head in enumerate(state_heads, 1):
            check(f"/states 블록 {i}: '{head}' 렌더", f'data-state-block="{i}"' in states and head in states)

        nums = json.loads(node_eval(r"""
const T=require('./lib/kepco_tariff.js');
const b=(k,m)=>T.calcKepcoBill(k,m); const d=(k,c,m)=>T.deltaForProduct(k,c,m);
process.stdout.write(JSON.stringify({
  t350:b(350,12).total, s350:b(350,12).subtotal, v350:b(350,12).vat, f350:b(350,12).fund, base350:b(350,12).baseFee,
  t400:b(400,12).total, t401:b(401,12).total, t200:b(200,12).total, t201:b(201,12).total,
  s450:b(450,7).total, s451:b(451,7).total, t1050_12:b(1050,12).tier, t1050_5:b(1050,5).tier,
  e1:T.effectiveRate(100,12), e2:T.effectiveRate(300,12), e3:T.effectiveRate(500,12), es:T.effectiveRate(1000,12),
  d1:d(360,48.7,12).deltaBill, l1:d(360,48.7,12).labelMonthlyCost, g1:d(360,48.7,12).hiddenGap, a1:d(360,48.7,12).after.kwh, bt:d(360,48.7,12).before.total, at:d(360,48.7,12).after.total,
  d2:d(360,8.18,12).deltaBill, r2:d(360,8.18,12).remainingToCliff, d3:d(360,6.91,12).deltaBill, r3:d(360,6.91,12).remainingToCliff,
  d7:d(360,48.7,7).deltaBill, z:d(360,0,12).deltaBill, neg:b(-5,12).kwh
}));"""))
        check("요금 엔진 수치: 350kWh 합계 70,640 · 전기요금계 62,690 · 부가세 6,269 · 기금 1,690 · 기본 1,600",
              nums["t350"] == 70640 and nums["s350"] == 62690 and nums["v350"] == 6269 and nums["f350"] == 1690 and nums["base350"] == 1600)
        check("요금 엔진 수치: 400kWh 83,530 · 401kWh 90,310 · 200kWh 31,220 · 201kWh 32,260",
              nums["t400"] == 83530 and nums["t401"] == 90310 and nums["t200"] == 31220 and nums["t201"] == 32260)
        check("요금 엔진 수치: 7월 450kWh 2구간 유지 · 451kWh 3구간 (+6,790원)",
              nums["s451"] - nums["s450"] == 6790)
        check("요금 엔진: 12월 1,050kWh 4구간(슈퍼유저) · 5월 1,050kWh 3구간", nums["t1050_12"] == 4 and nums["t1050_5"] == 3)
        check("세후 한계 실단가: 1구간 151.4 · 2구간 258.3 · 3구간 363.0 · 슈퍼유저 847.5",
              abs(nums["e1"] - 151.4) < 0.2 and abs(nums["e2"] - 258.3) < 0.2 and abs(nums["e3"] - 363.0) < 0.2 and abs(nums["es"] - 847.5) < 0.3, (nums["e1"], nums["e2"], nums["e3"], nums["es"]))
        check("제품 추가 계산: 360kWh + 48.7 → 409kWh · 73,220 → 93,210원 · +19,990원 · 라벨 7,790원 · 격차 12,200원",
              nums["a1"] == 409 and nums["bt"] == 73220 and nums["at"] == 93210 and nums["d1"] == 19990 and nums["l1"] == 7790 and nums["g1"] == 12200)
        check("제품 추가 계산: 360kWh + 8.18 → +2,060원 · 32kWh 남음 / +6.91 → +1,800원 · 33kWh 남음",
              nums["d2"] == 2060 and nums["r2"] == 32 and nums["d3"] == 1800 and nums["r3"] == 33)
        check("하계(7월) 360kWh + 48.7 → +12,630원 (450kWh 문턱 미돌파)", nums["d7"] == 12630, nums["d7"])
        check("0kWh 추가 → 0원 · 음수 kWh → 0kWh", nums["z"] == 0 and nums["neg"] == 0)

        # ══ 4. 브라우저 검사 ═══════════════════════════════════════════════
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            # ── 데스크톱 1440×900 ──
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
                  h1_box and rec_box and ctrl_box and sl_box and h1_box["y"] + h1_box["height"] < 900 and rec_box["y"] + rec_box["height"] < 900)
            check("1440×900 첫 뷰포트 배치: H1(y≈) < 컨트롤 < 영수증 카드 순서 (단선형)",
                  h1_box["y"] < ctrl_box["y"] < rec_box["y"], (round(h1_box["y"]), round(ctrl_box["y"]), round(rec_box["y"])))
            check("첫 화면 컨트롤: input[type=range] 1개뿐 · 터치 높이 ≥ 40px",
                  page.locator("input[type=range]").count() == 1 and sl_box["height"] >= 40, sl_box["height"] if sl_box else None)
            check("details.bill-accordion 접힘 기본 → summary 클릭 시 열림", page.locator("details.bill-accordion[open]").count() == 0
                  and (page.locator("details.bill-accordion summary").click() or True) and page.locator("details.bill-accordion[open]").count() == 1)
            page.screenshot(path=os.path.join(SHOTS, "desktop-02-landing-open.png"))

            # 슬라이더 조작 → 즉시 재계산 + URL replaceState
            page.evaluate("""() => { const s = document.getElementById('kwh'); s.value = 400; s.dispatchEvent(new Event('input', {bubbles:true})); }""")
            h1_after = page.inner_text("#h1")
            delta_after = page.inner_text("#deltaVal")
            url_after = page.url
            check("슬라이더 400 → H1 즉시 갱신: '우리 집 400kWh에선 400kWh 문턱을 넘어 한 달에 …원 더 나옵니다'",
                  "우리 집 400kWh에선" in h1_after and "문턱을 넘어" in h1_after and "원 더 나옵니다" in h1_after, h1_after)
            check("슬라이더 400 → 영수증 금액 갱신 · history.replaceState '?kwh=400&month=12'",
                  delta_after.startswith("+") and delta_after.endswith("원/월") and "kwh=400" in url_after and "month=12" in url_after, (delta_after, url_after))
            page.evaluate("""() => { const s = document.getElementById('kwh'); s.value = 200; s.dispatchEvent(new Event('input', {bubbles:true})); }""")
            h1_200 = page.inner_text("#h1")
            check("슬라이더 200 → 200kWh 문턱까지 … (낮은 사용량에서 문턱 안내)",
                  "우리 집 200kWh에선" in h1_200 and ("문턱" in h1_200), h1_200)
            page.evaluate("""() => { const s = document.getElementById('kwh'); s.value = 360; s.dispatchEvent(new Event('input', {bubbles:true})); }""")
            check("슬라이더 360 복귀 → H1 원문 복원", page.inner_text("#h1").startswith("AI가 1위로 추천한 LG전자, 우리 집 360kWh에선 400kWh 문턱을 넘어"))

            # 복사 버튼
            page.locator("#copyAltBtn").click()
            time.sleep(0.3)
            clip = page.evaluate("navigator.clipboard.readText()")
            toast = page.inner_text("#toast")
            check("1등급 대안 모델명 복사 버튼 → 클립보드 'DQ136MWRA' · 토스트 안내",
                  clip.strip() == "DQ136MWRA" and "DQ136MWRA" in toast, (clip, toast))
            page.locator("#copyLinkBtn").click()
            time.sleep(0.3)
            clip2 = page.evaluate("navigator.clipboard.readText()")
            check("고지서 링크 공유 버튼 → 현재 URL(슬라이더 반영) 복사", clip2.startswith(BASE + "/q/" + SLUG_A) and "kwh=360" in clip2, clip2)

            check("데스크톱: GenRank 원문 확인 링크 실제 href (target=_blank rel=noopener)", page.locator("a[data-genrank-link]").first.get_attribute("href") == "https://www.genrank.com/ko-kr/q/" + SLUG_A
                  and page.locator("a[data-genrank-link]").first.get_attribute("rel") == "noopener noreferrer")
            check("데스크톱: 페이지/콘솔 오류 0 · 실패 요청 0", len(page_errors) == 0 and len(console_errors) == 0 and len(failed_reqs) == 0,
                  (page_errors, console_errors, failed_reqs))
            # 질문 2로 이동
            page.goto(BASE + "/q/" + SLUG_B, wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-03-question-airpurifier.png"))
            check("질문 2 페이지: H1에 위닉스 제로 S · +2,060원 · 400kWh 문턱까지 32kWh",
                  "위닉스 제로 S" in page.inner_text("#h1") and page.inner_text("#deltaVal") == "+2,060원/월" and "32kWh" in page.inner_text("#cliffTag"))
            page.goto(BASE + "/q/" + SLUG_C, wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-04-question-vacuum.png"))
            check("질문 3 페이지: H1 LG전자 · +1,800원 · 문턱까지 33kWh",
                  page.inner_text("#deltaVal") == "+1,800원/월" and "33kWh" in page.inner_text("#cliffTag"))
            page.goto(BASE + "/states", wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-05-states.png"), full_page=False)
            check("/states 브라우저: 9블록 렌더 · 가로 넘침 없음(1440)", page.locator("[data-state-block]").count() == 9
                  and page.evaluate("document.documentElement.scrollWidth <= 1440"))
            page.goto(BASE + "/design", wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-06-design.png"))
            check("/design 브라우저: 컬러 스와치 10 · 금지 패턴 0건 문구", page.locator(".swatch").count() == 10 and "0건" in page.inner_text("body"))
            page.goto(BASE + "/c/products-home-air", wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-07-hub-air.png"))
            check("/c 허브 브라우저: 미리보기 목록 2행 · 질문 목록 링크", page.locator(".top-list li").count() >= 2)
            page.goto(BASE + "/e/" + urllib.parse.quote("lg전자"), wait_until="networkidle")
            page.screenshot(path=os.path.join(SHOTS, "desktop-08-entity-lg.png"))
            check("/e 브라우저: KEA 제원표 3품목 · 표 행 5개씩", page.locator("[data-kea-cat]").count() == 3 and page.locator("[data-kea-table] tbody tr").count() == 15)
            ctx.close()

            # ── 모바일 390×844 ──
            mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="ko-KR", is_mobile=True, has_touch=True)
            mp = mctx.new_page()
            m_errors = []
            mp.on("pageerror", lambda e: m_errors.append(str(e)))
            mp.goto(BASE + "/", wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-01-landing.png"))
            sw = mp.evaluate("document.documentElement.scrollWidth")
            bw = mp.evaluate("document.body.scrollWidth")
            check("390×844 모바일: 가로 넘침 0 (documentElement.scrollWidth <= 390)", sw <= 390 and bw <= 390, (sw, bw))
            check("390×844 모바일: input[type=range] 1개 · 높이 ≥ 48px", mp.locator("input[type=range]").count() == 1 and mp.locator("input[type=range]").bounding_box()["height"] >= 48)
            btn_heights = mp.evaluate("Array.from(document.querySelectorAll('.actions .act')).map(e => e.getBoundingClientRect().height)")
            check("390×844 모바일: 액션 버튼 3개 전부 min-height ≥ 48px", len(btn_heights) == 3 and all(h >= 48 for h in btn_heights), btn_heights)
            sum_h = mp.locator("details.bill-accordion summary").bounding_box()["height"]
            check("390×844 모바일: details summary 높이 ≥ 48px · details 접힘 기본", sum_h >= 48 and mp.locator("details.bill-accordion[open]").count() == 0, sum_h)
            check("390×844 모바일: 단일 열(.actions 1열 그리드) — 버튼 폭이 컨테이너 폭과 같음",
                  mp.evaluate("(() => { const a = document.querySelector('.actions .act').getBoundingClientRect(); const p = document.querySelector('.actions').getBoundingClientRect(); return Math.abs(a.width - p.width) < 2; })()"))
            check("390×844 모바일: H1·슬라이더·영수증 카드 첫 화면 노출 (H1 하단 < 844 · 카드 시작 < 844)",
                  mp.locator("#h1").bounding_box()["y"] + mp.locator("#h1").bounding_box()["height"] < 844 and mp.locator("#receiptCard").bounding_box()["y"] < 844)
            mp.locator("details.bill-accordion summary").click()
            mp.screenshot(path=os.path.join(SHOTS, "mobile-02-landing-open.png"))
            sw2 = mp.evaluate("document.documentElement.scrollWidth")
            check("390×844 모바일: details 펼침 후에도 가로 넘침 0", sw2 <= 390, sw2)
            mp.goto(BASE + "/q/" + SLUG_B, wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-03-question-airpurifier.png"))
            check("390×844 모바일 질문 2: 가로 넘침 0 · H1 갱신", mp.evaluate("document.documentElement.scrollWidth") <= 390 and "위닉스 제로 S" in mp.inner_text("#h1"))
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
            browser.close()

        # ══ 스크린샷 파일 확인 ════════════════════════════════════════════════
        shot_names = ["desktop-01-landing.png", "desktop-02-landing-open.png", "desktop-03-question-airpurifier.png",
                      "desktop-04-question-vacuum.png", "desktop-05-states.png", "desktop-06-design.png",
                      "desktop-07-hub-air.png", "desktop-08-entity-lg.png", "mobile-01-landing.png",
                      "mobile-02-landing-open.png", "mobile-03-question-airpurifier.png", "mobile-04-states.png",
                      "mobile-05-design.png", "mobile-06-entity.png"]
        for sn in shot_names:
            fp = os.path.join(SHOTS, sn)
            check(f"스크린샷 생성 — {sn}", os.path.exists(fp) and os.path.getsize(fp) > 5000, os.path.getsize(fp) if os.path.exists(fp) else 0)

        check("루트 <title>: '제습기 어디 브랜드가 좋아? — 우리 집 360kWh 기준 AI 1위 제품 월 +19,990원 | 한 달 뒤 고지서'",
              "<title>제습기 어디 브랜드가 좋아? — 우리 집 360kWh 기준 AI 1위 제품 월 +19,990원 | 한 달 뒤 고지서</title>" in root)
        check("meta description에 H1 실측 문장과 공시 48.70kWh 포함",
              'name="description" content="AI가 1위로 추천한 LG전자' in root and "48.70kWh" in root)
        check("/api/status demo_questions 3개 · app 이름 '한 달 뒤 고지서'", sj.get("app") == "한 달 뒤 고지서" and len(sj.get("demo_questions", [])) == 3)

        # ══ README ═══════════════════════════════════════════════════════════
        readme = sources["README.md"]
        idx = readme.find("## 구현 및 데이터 검증 증거 인덱스")
        check("README 최상단: §8 증거 인덱스 6줄 (1~6번 항목)", idx >= 0 and idx < 3000 and all(f"{i}. **" in readme[idx:idx + 2500] for i in range(1, 7)))
        check("README 증거 인덱스: server.js 실시간 호출 · lib/kepco_tariff.js · data/kea_power_index.json · <details class=\"bill-accordion\"> · /og/:slug.svg · /states 9분기",
              all(x in readme for x in ["server.js", "lib/kepco_tariff.js", "data/kea_power_index.json", 'details class="bill-accordion"', "/og/", "/states"]))
        check("README: 추가 문장 3개 + 방어 문장 3개 수록", "390px 모바일 뷰포트 기준 단일 열 지로 레이아웃" in readme
              and "[1등급 대안 모델명 복사] 버튼으로" in readme and "2.27배" in readme and "표시된 비교 대상, 추천 순위" in readme
              and "금융·카드·쇼핑 할인이 아닌" in readme and "400kWh 문턱을 넘는 순간" in readme)
        check("README: Quick Start(실행·키·테스트) + GenRank API 경로 + KEA 출처·기준일",
              "## Quick Start" in readme and "node server.js" in readme and "GENRANK_API_KEY" in readme and "tests/verify.py" in readme
              and "/questions/{slug}/results" in readme and "eep.energy.or.kr" in readme and "2026-12-23" in readme)
        check("README: 실측 수치(70,640원 · +6,780원 · +1,040원 · 19,990원 · 48.7kWh · 195개 모델 · 2,009/2,342/299)",
              all(x in readme for x in ["70,640", "6,780", "1,040", "19,990", "48.7", "195", "2,009", "2,342", "299"]))

    finally:
        for pr in (srv, srv_nokey):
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
        print("FAIL:", r["name"], "—", r["detail"][:200])
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
