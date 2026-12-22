#!/usr/bin/env python3
"""
협찬 빼고 보세요 — 로컬 E2E 검수 스크립트 (Playwright + 내장 서버) · v1.6
실행: python3 tests/verify.py
- 소스 정적 검사(금지어 0 · 확장 파서 단위 검사 · 실측 수치 · SSR 첫 HTML)
- 데스크톱 1440×900 · 모바일 390×844 · file:// · 모의 GenRank 실시간 흐름
- docs/screenshots/ 에 스크린샷 저장, docs/verify-result.json 에 결과 기록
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

SLUG_A = "health-vitamins-best-multivitamin-2"
SLUG_B = "home-appliances-small-transactional-air-fryer"
SLUG_C = "beauty-masks-best-general-2"
SLUGS = [SLUG_A, SLUG_B, SLUG_C]
FORBIDDEN_WORDS = ["점검", "리포트", "발행 스튜디오", "AI 기반", "한눈에", "인사이트", "스마트한", "합의", "비교", "편향"]


def node_eval(code):
    return subprocess.check_output([NODE, "-e", code], cwd=ROOT, text=True, timeout=60).strip()


def load_demo():
    out = node_eval("process.stdout.write(JSON.stringify(require('./demo-data.js')))")
    return json.loads(out)


def start_mock_genrank(demo):
    """GenRank.com API v2 모양의 모의 업스트림(실시간 연결 플로우 검증 전용 · 인용 URL은 실측 스냅샷과 같은 8곳)."""
    state = {"latest_week": "2026-12-13", "cur_week": "2026-12-13"}
    models = demo["questions"][SLUG_A]["models"]
    cat_names = {"products-health-vitamins": "비타민 및 영양제", "products-home-appliances-small": "소형 주방가전", "products-beauty": "뷰티 및 퍼스널케어"}
    sources = {
        "meta": {}, "scope": "all", "week_start": "2026-12-20", "weeks": ["2026-12-20", "2026-12-13"],
        "surfaces": [
            {"model_id": "chatgpt", "asked": 6549, "answers": 6550, "cited_answers": 6200,
             "types": [{"type": "other", "by_model": [{"model_id": "chatgpt", "responses": 11000}]}, {"type": "portal", "by_model": [{"model_id": "chatgpt", "responses": 2500}]}, {"type": "public", "by_model": [{"model_id": "chatgpt", "responses": 700}]}, {"type": "media", "by_model": [{"model_id": "chatgpt", "responses": 500}]}, {"type": "directory", "by_model": [{"model_id": "chatgpt", "responses": 3500}]}]},
        ],
        "domains": [{"domain": "blog.naver.com", "type": "portal", "responses": 2000, "questions": 500}, {"domain": "map.naver.com", "type": "directory", "responses": 1500, "questions": 400}],
    }

    def make_qresult(slug, week):
        qd = dict(demo["questions"][slug]["question"])
        qd["week_start"] = week
        qd["slug"] = slug
        qd.pop("categoryNames", None)  # 클라이언트가 /categories/{key}/questions로 이름을 보강
        res = demo["questions"][slug]["responses"]
        aud = demo["audits"][slug]["results"]
        pool = [{"url": r["url"], "domain": r.get("domain") or urllib.parse.urlparse(r["url"]).netloc, "title": r.get("title") or "", "type": None} for r in aud]
        responses = []
        for i, r in enumerate(res):
            pick = [pool[(i * 2 + j) % len(pool)] for j in range(2)]
            if week != state["cur_week"]:
                pick = pick[:1]
            responses.append({
                "model_id": r["model_id"], "status": "ok",
                "response_text": r.get("response_text") or ("테스트 답변 " + r["model_id"]),
                "entities": r.get("entities") or [], "citations": pick,
            })
        return {"meta": {"api_version": "v2", "language": "ko", "week_start": week}, "week_start": week, "methodology_version": "v7.2",
                "question": qd, "models": models, "responses": responses}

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
                    {"id": "run-2", "week_start": latest, "scope": "national", "language": "ko", "trigger_type": "scheduled", "status": "completed", "questions_total": 6549, "questions_completed": 6549},
                    {"id": "run-1", "week_start": prev, "scope": "national", "language": "ko", "trigger_type": "scheduled", "status": "completed", "questions_total": 6500, "questions_completed": 6500},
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
                    time.sleep(17)
                    return self._send(200, {"meta": {}, "total": 0, "categories": []})
                return self._send(200, {"meta": {}, "total": 1, "categories": [{"key": "products-health-vitamins", "name_ko": "비타민 및 영양제", "name_en": "Vitamins", "questions": 10, "brands": 299}]})
            m = re.match(r"^/api/v2/categories/([a-z0-9\-]+)/questions$", path)
            if m:
                key = m.group(1)
                name = cat_names.get(key, "치과" if key == "services-health-dental" else key)
                qs_out = [{"slug": SLUG_A, "text": demo["questions"][SLUG_A]["question"]["text"], "intent": "best"},
                          {"slug": "health-vitamins-best-omega3", "text": "오메가3 추천해 줘", "intent": "best"}] if key == "products-health-vitamins" else [
                          {"slug": SLUG_B, "text": demo["questions"][SLUG_B]["question"]["text"], "intent": "best"}]
                return self._send(200, {"meta": {}, "category": {"key": key, "name_ko": name, "name_en": name}, "questions": qs_out})
            if path.startswith("/api/v2/questions/") and path.endswith("/results"):
                slug = path[len("/api/v2/questions/"):-len("/results")]
                if slug in DEMO["questions"]:
                    week = (qs.get("week") or [state["cur_week"]])[0]
                    return self._send(200, make_qresult(slug, week))
                return self._send(404, {"error": "not found: " + path, "code": "NOT_FOUND"})
            return self._send(404, {"error": "not found: " + path, "code": "NOT_FOUND"})
    srv = ThreadingHTTPServer(("127.0.0.1", MOCK_PORT), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, state


DEMO = load_demo()
SHOTS = os.path.join(ROOT, "docs", "screenshots")
os.makedirs(SHOTS, exist_ok=True)

os.environ["PLAYWRIGHT_BROWSERS_PATH"] = "/workspace/.pw-browsers"
os.environ["LD_LIBRARY_PATH"] = "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu"

results = []
def check(name, ok, detail=""):
    results.append({"name": name, "ok": bool(ok), "detail": str(detail)[:500]})
    print(("PASS  " if ok else "FAIL  ") + name + (" — " + str(detail)[:220] if detail else ""))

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

def strip_tags(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s))

def section_text(html, marker_start, marker_end):
    a = html.find(marker_start)
    if a < 0:
        return ""
    b = html.find(marker_end, a)
    return strip_tags(html[a:b if b > 0 else a + 40000])

def main():
    env = dict(os.environ, PORT=str(PORT))
    env.pop("GENRANK_API_KEY", None)  # 테스트는 키 없는 스냅샷 모드 서버로 검증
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

        # ══ 1. 정적 검사 — 금지어 0건 · 확장 파서 단위 검사 ═══════════════════
        js_files = {f: open(os.path.join(ROOT, f), encoding="utf-8").read() for f in ["lens-core.js", "app.js", "server.js", "index.html", "style.css", "README.md"]}
        for fname, src in js_files.items():
            hits = [w for w in FORBIDDEN_WORDS if w in src]
            check(f"forbidden words 0건 — {fname}", len(hits) == 0, hits)
        check("tokens.css 분리: hex 그대로 + 대비 14.80:1 + 375px + 44px + 금지 패턴 0건 주석",
              all(x in open(os.path.join(ROOT, "styles", "tokens.css"), encoding="utf-8").read() for x in ["--paper: #F2EEE5", "--ink: #191C1D", "--accent: #C94A26", "14.80:1", "375px", "44px", "0건"])
              and ":root" not in js_files["style.css"])
        css = js_files["style.css"]
        check("style.css: 그라데이션 0 · backdrop-filter 0 · 왼쪽 색 띠 카드 0 · border-radius 남발 0",
              css.count("gradient") == 0 and css.count("backdrop-filter") == 0
              and not re.search(r"border-left:\s*[3-9]px solid var\(--(accent|t-public)", css)
              and css.count("border-radius") <= 14, (css.count("gradient"), css.count("border-radius")))

        parser_js = r"""
const C=require('./lens-core.js');
const p=(h)=>C.parsePageStructure(h);
const out={
  origo: p('<p>이 글은 소정의 원고료를 제공받아 작성했습니다.</p>').sponsorLabels,
  coupang: p('<p>이 포스팅은 쿠팡 파트너스 활동의 일환으로 수수료를 받을 수 있습니다.</p>').sponsorLabels,
  attr: p('<a rel="sponsored" href="https://link.coupang.com/a/x">buy</a>').sponsorLabels,
  utm: p('<a href="https://shop.example.com/p?utm_source=blog&utm_medium=aff">x</a>').sponsorLabels,
  snip: p('<p>앞부분 문장입니다 이 글은 소정의 원고료를 제공받아 작성했어요 뒷부분 문장입니다</p>').sponsorSnippet,
  news: p('<p>협찬 논란과 협찬사 모집 공고가 이어졌다. 협찬을 받아 작성했다는 논란.</p>').sponsorLabels,
  neg: p('<p>광고·협찬·쿠팡파트너스 링크 없어요!</p>').sponsorLabels,
  yearMeta: p('<meta property="article:published_time" content="2021-05-01">').year,
  yearTime: p('<time datetime="2023-01-02">x</time>').year,
  yearBody: p('<p>2022년 3월 5일 기준</p>').year,
  iframe: p('<html><frameset><frame id="mainFrame" src="x"></frameset></html>').isIframeShell,
  f403: C.auditFlags({status:403,ok:false,textLength:2000},2026),
  f404: C.auditFlags({status:404,ok:false,textLength:0},2026),
  fshort: C.auditFlags({status:200,ok:true,textLength:300},2026),
  fold: C.auditFlags({status:200,ok:true,textLength:3000,year:2024},2026),
  ics: C.buildRecheckIcs({slug:'health-vitamins-best-multivitamin-2', text:'종합비타민 브랜드 추천해 줘', url:'https://www.genrank.com/ko-kr/q/health-vitamins-best-multivitamin-2'}, {weekStart:'2026-12-20'})
};
const D=require('./demo-data.js');
const sums=D.order.map(s=>C.summarizeSponsor(C.analyze(D.questions[s],{source:'demo',baseline:D.baseline}), D.audits[s].results, {currentYear:2026}));
const agg=C.aggregateSponsor(sums);
const rows0=sums[0].rows;
const soloAll=D.order.map(s=>C.soloEvidence(C.analyze(D.questions[s],{source:'demo',baseline:D.baseline}), C.summarizeSponsor(C.analyze(D.questions[s],{source:'demo',baseline:D.baseline}), D.audits[s].results, {currentYear:2026}).rows, 2));
out.agg=agg; out.perQ=sums.map(s=>({readable:s.readable,sponsored:s.sponsored,clean:s.clean,yearKnown:s.yearKnown,old:s.old,blockedIframe:s.blockedIframe,planB:s.planB}));
out.soloCounts=soloAll.map(x=>x.length);
out.cleanText=C.cleanLinksText({text:'종합비타민 브랜드 추천해 줘', url:'https://www.genrank.com/ko-kr/q/health-vitamins-best-multivitamin-2'}, sums[0]);
out.planB=C.aggregateSponsor([{questions:1,total:8,readable:8,blocked:0,blocked403:0,blockedIframe:0,blocked429:0,deleted:0,sponsored:1,clean:7,yearKnown:6,old:2,combined:3,avgClean:7,sponsorPct:0.125,oldPct:0.33,combinedPct:0.375,planB:true}]).planB;
process.stdout.write(JSON.stringify(out));
"""
        pj = json.loads(node_eval(parser_js))
        check("확장 파서: 공정위 문구(소정의 원고료·제공받아) 탐지", "공정위 문구 · 소정의 원고료" in pj["origo"] and "공정위 문구 · 제공받아" in pj["origo"], pj["origo"])
        check("확장 파서: 쿠팡 파트너스 문구·수수료 안내 탐지", any("쿠팡 파트너스" in x for x in pj["coupang"]) and any("커미션" in x for x in pj["coupang"]), pj["coupang"])
        check("확장 파서: rel=sponsored · 쿠팡 제휴 링크 탐지", any("rel=sponsored" in x for x in pj["attr"]) and any("쿠팡·파트너스" in x for x in pj["attr"]), pj["attr"])
        check("확장 파서: utm_ 제휴 추적 링크 탐지", any("utm_" in x for x in pj["utm"]), pj["utm"])
        check("확장 파서: 탐지 스니펫은 앞뒤 30자 포함 원문 그대로", "소정의 원고료" in pj["snip"] and "앞부분" in pj["snip"] and "뒷부분" in pj["snip"] and len(pj["snip"]) <= 160, pj["snip"])
        check("오탐 제외: '협찬 논란·협찬사 모집·…논란' 뉴스 문맥은 탐지하지 않음", pj["news"] == [], pj["news"])
        check("오탐 제외: '광고·협찬·쿠팡파트너스 링크 없어요' 부정 문맥은 탐지하지 않음", pj["neg"] == [], pj["neg"])
        check("연도 파싱: article:published_time · <time datetime> · 본문 날짜", pj["yearMeta"] == 2021 and pj["yearTime"] == 2023 and pj["yearBody"] == 2022, (pj["yearMeta"], pj["yearTime"], pj["yearBody"]))
        check("iframe 껍데기(mainFrame) 탐지", pj["iframe"] is True)
        check("blockedReason: 403→BLOCKED_403 · 404→DELETED_404 · 300자→SHORT_BODY · 2024년→2년 지남",
              pj["f403"]["blockedReason"] == "BLOCKED_403" and pj["f403"]["readable"] is False and pj["f404"]["blockedReason"] == "DELETED_404" and pj["f404"]["deleted"] is True
              and pj["fshort"]["blockedReason"] == "SHORT_BODY" and pj["fold"]["old"] is True, pj["f403"])
        check("실측 집계: 24곳 중 판독 23 · 협찬·제휴 10(43.5%) · 깨끗한 원문 13→질문당 4.3 · 연도 22곳 중 6(27.3%) · 플랜B 아님",
              pj["agg"]["total"] == 24 and pj["agg"]["readable"] == 23 and pj["agg"]["sponsored"] == 10 and abs(pj["agg"]["sponsorPct"] - 10 / 23) < 1e-9
              and pj["agg"]["clean"] == 13 and pj["agg"]["avgClean"] == 4.3 and pj["agg"]["yearKnown"] == 22 and pj["agg"]["old"] == 6
              and abs(pj["agg"]["oldPct"] - 6 / 22) < 1e-9 and pj["agg"]["planB"] is False and pj["agg"]["blockedIframe"] == 1 and pj["agg"]["deleted"] == 0, pj["agg"])
        check("질문별 실측: A 7/3/4 · B 8/5/3 · C 8/2/6 · 단독 근거 1·2·0건",
              pj["perQ"] == [{"readable": 7, "sponsored": 3, "clean": 4, "yearKnown": 6, "old": 2, "blockedIframe": 1, "planB": False},
                             {"readable": 8, "sponsored": 5, "clean": 3, "yearKnown": 8, "old": 2, "blockedIframe": 0, "planB": False},
                             {"readable": 8, "sponsored": 2, "clean": 6, "yearKnown": 8, "old": 2, "blockedIframe": 0, "planB": False}]
              and pj["soloCounts"] == [1, 2, 0], (pj["perQ"], pj["soloCounts"]))
        check("플랜 B: 협찬 탐지 0~1곳이면 aggregateSponsor().planB=true 자동 전환", pj["planB"] is True)
        planb_js = r"""
const C=require('./lens-core.js');
const D=require('./demo-data.js');
const agg={questions:1,total:8,readable:8,blocked:0,blocked403:0,blockedIframe:0,blocked429:0,deleted:0,sponsored:1,clean:7,yearKnown:6,old:2,combined:3,avgClean:7,sponsorPct:0.125,oldPct:0.33,combinedPct:0.375,planB:true};
const rep=C.analyze(D.questions[D.order[0]],{source:'demo',baseline:D.baseline});
const html=C.renderSponsorFacts(agg,[rep],{[D.order[0]]:{old:2,yearKnown:6}});
const meta=D.screening||{};
let rows=0, flags=0;
D.order.forEach(s=>{ (D.audits[s].results||[]).forEach(r=>{ rows++; if('sponsored' in r && 'year' in r && 'sponsorHits' in r && 'status' in r) flags++; }); });
process.stdout.write(JSON.stringify({hasPlanB: html.includes('플랜 B') && html.includes('광고·제휴 또는 2년 넘은 옛날 글이 3곳(37.5%)'), cand: meta.candidatesEvaluated, rule: meta.selectionRule, at: meta.at, rows: rows, flags: flags, perQ: meta.perQuestion && Object.keys(meta.perQuestion).length}));
"""
        pj2 = json.loads(node_eval(planb_js))
        check("플랜 B 렌더: 합산 비율 문구('광고·제휴 또는 2년 넘은 옛날 글이 3곳(37.5%)') + data-plan-b 자동 전환", pj2["hasPlanB"] is True)
        check("demo-data 스크리닝 기록: 후보 32회 실측 · 선택 기준 · 실측일 2026-12-23 · 질문별 집계 3",
              pj2["cand"] == 32 and "62.5%" in pj2["rule"] and pj2["at"] == "2026-12-23" and pj2["perQ"] == 3, pj2)
        check("demo-data audits: 24행 모두 협찬·연도·상태 실측 필드 보유", pj2["rows"] == 24 and pj2["flags"] == 24, pj2)
        check("광고 없는 원문 링크 묶음: 깨끗한 원문만 포함(협찬·차단 행 제외)", "[협찬 빼고 보세요] 종합비타민" in pj["cleanText"] and "link.coupang.com" not in pj["cleanText"] and "coupa.ng" not in pj["cleanText"] and "health.kdca.go.kr" in pj["cleanText"], pj["cleanText"][:120])
        check("다음 주 재측정 .ics: 2026-12-28(월) 09:00 KST · 매주 월요일 4회 · VALARM · GenRank URL",
              "DTSTART:20261228T000000Z" in pj["ics"] and "RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=4" in pj["ics"] and "BEGIN:VALARM" in pj["ics"] and "https://www.genrank.com/ko-kr/q/health-vitamins-best-multivitamin-2" in pj["ics"], pj["ics"][:120])

        # ══ 2. 서버 API ═══════════════════════════════════════════════════════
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
        check("source-audit endpoint blocks private addresses (SSRF guard) + 확장 필드",
              st == 200 and body.get("ok") is True and len(body.get("results", [])) == 2
              and all((not r.get("ok")) and "내부" in (r.get("error") or "") and "hasFaqPage" in r and "sponsorHits" in r and "year" in r and "blockedReason" in r for r in body.get("results", [])), body)
        st, body = http_json("/api/source-audit", "POST", {})
        check("source-audit rejects empty url list", st == 400 and body.get("code") == "NO_URLS", body)

        try:
            og_status, og_ct, og_svg = http_text(f"/og/{SLUG_A}.svg")
        except Exception as e:
            og_status, og_ct, og_svg = 0, str(e), ""
        check("/og/{slug}.svg 200 image/svg+xml — 질문·측정 주·실측 협찬 비율·브랜드",
              og_status == 200 and "image/svg+xml" in og_ct and og_svg.startswith("<svg") and 'width="1200"' in og_svg and 'height="630"' in og_svg
              and "종합비타민 브랜드 추천해 줘" in og_svg and "2026-52주" in og_svg and "측정 주 2026-12-20" in og_svg
              and "열어 본 원문 7곳 중 3곳(42.9%)" in og_svg and "협찬·제휴 표기" in og_svg and "협찬 빼고 보세요" in og_svg, og_ct)
        try:
            og2_status, og2_ct, og2_svg = http_text(f"/og/{SLUG_B}.svg")
            og3_status, og3_ct, og3_svg = http_text(f"/og/{SLUG_C}.svg")
            ogx_status, ogx_ct, ogx_svg = http_text("/og/unknown-live-question-slug.svg")
        except Exception as e:
            og2_status = og3_status = ogx_status = 0; og2_svg = og3_svg = ogx_svg = ""; ogx_ct = ""
        check("/og/{slug}.svg 질문별 다른 실측 수치(에어프라이어 5/8=62.5% · 마스크팩 2/8=25%)",
              og2_status == 200 and "5만원 이하 가성비 에어프라이어 추천해 줘" in og2_svg and "8곳 중 5곳(62.5%)" in og2_svg
              and og3_status == 200 and "피부 진정에 좋은 마스크팩 추천해 줘" in og3_svg and "8곳 중 2곳(25%)" in og3_svg and og2_svg != og_svg and og3_svg != og_svg)
        check("/og/{slug}.svg unknown slug → 일반 카드 200", ogx_status == 200 and "협찬 빼고 보세요" in ogx_svg and "unknown-live-question-slug" in ogx_svg, ogx_ct)

        try:
            tk_st, tk_ct, tk_css = http_text("/styles/tokens.css")
        except Exception as e:
            tk_st, tk_ct, tk_css = 0, str(e), ""
        check("/styles/tokens.css 200 text/css — :root 토큰", tk_st == 200 and "text/css" in tk_ct and ":root" in tk_css and "#F2EEE5" in tk_css and "#C94A26" in tk_css)

        # ══ 3. SSR 첫 HTML (검색·텍스트 판독용) ══════════════════════════════════
        land = urllib.request.urlopen(BASE + "/", timeout=10).read().decode("utf-8")
        check("SSR 루트: <title>·og:title = 협찬 빼고 보세요 브랜드",
              "<title>협찬 빼고 보세요 — AI 추천 출처 속 대가성 협찬·제휴 링크 실측 필터</title>" in land and 'property="og:title" content="협찬 빼고 보세요 — AI 추천 출처 속 대가성 협찬·제휴 링크 실측 필터"' in land)
        check("SSR 루트 <head>: tokens.css 링크 · design-audit-spec JSON(14.80:1·375px·44px)",
              '<link rel="stylesheet" href="/styles/tokens.css">' in land and 'id="design-audit-spec"' in land and "14.80:1" in land and "375px" in land and "44px" in land)
        check("SSR 루트 <head>: ItemList JSON-LD에 질문별 절대 URL https://citation-lens.onrender.com/og/{slug}.svg",
              'id="itemlist-jsonld"' in land and '"@type":"ItemList"' in land
              and all(f'"image":"https://citation-lens.onrender.com/og/{s}.svg"' in land for s in SLUGS))
        check("SSR 루트: H1 · 한 줄 부제 · 대표 질문 칩 3 · 질문 선택 드롭다운 3",
              "AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?" in land
              and "AI 추천에 달린 출처 원문을 서버가 직접 열어 공정위 협찬 문구·제휴 링크·2년 넘은 옛날 글을 걸러냅니다." in land
              and land.count("data-q-chip") == 3 and land.count('data-question-select') == 1 and land.count("<option value=") == 3)
        check("SSR 루트: 실측 팩트 3개(23곳 중 10곳(43.5%) · 질문당 평균 4.3곳 · 22곳 중 6곳(27.3%)) + 분모 표기",
              'data-fact="1"' in land and 'data-fact="2"' in land and 'data-fact="3"' in land
              and "23곳" in land and "10곳(43.5%)" in land and "질문당 평균" in land and "4.3곳" in land
              and "22곳" in land and "6곳(27.3%)" in land and "HTTP 200 + 본문 500자 이상" in land and "분모" in land)
        check("SSR 루트: 협찬·제휴 표기 원문 가리기 체크박스(checked) · 복사 · .ics · 공유 카드 버튼",
              'id="filter-sponsored"' in land and "checked" in land[land.find('id="filter-sponsored"') - 200: land.find('id="filter-sponsored"') + 200]
              and 'data-action="copy-clean-links"' in land and 'data-action="download-recheck-ics"' in land and "data-og-card-link" in land and "광고 없는 원문 링크만 묶어 복사" in land)
        check("SSR 루트: 질문 패널 3 · 원문 행 24 · 협찬·제휴 행 10 · 단독 근거 행 3",
              land.count("data-q-panel") == 3 and land.count("data-src-row") == 24 and land.count('data-sponsored="1"') == 10 and land.count("data-solo-row") == 3,
              (land.count("data-q-panel"), land.count("data-src-row"), land.count('data-sponsored="1"'), land.count("data-solo-row")))
        check("SSR 루트: 탐지 스니펫(앞뒤 30자) · 연도 <time datetime> · 차단(iframe) 안내",
              "data-snippet" in land and "소정의 원고료" in land and "쿠팡 파트너스 활동" in land
              and '<time datetime="2021">' in land and '<time datetime="2012">' in land and "iframe 껍데기" in land and "data-blocked-note" in land)
        check("SSR 루트: '협찬 원문 단독 근거 대조' 표(종근당건강·홈플래닛 2L·Munjjing) + 마스크팩은 확인되지 않음 안내",
              "협찬 원문 단독 근거 대조" in land and "종근당건강" in land and "홈플래닛 2L" in land and "Munjjing" in land
              and "data-solo-none" in land and land.count("data-solo-box") == 3)
        check("SSR 루트: 폴백 배너 BLOCKED_403 · TIMEOUT · EMPTY · API_ERROR 직접 렌더",
              'data-fallback="blocked403"' in land and 'data-fallback="timeout"' in land and 'data-fallback="empty"' in land and 'data-fallback="api_error"' in land
              and "인용 원문 24곳 중 23곳은 정상 열람" in land and "사이트 차단(403/iframe)" in land and "API_ERROR" in land)
        check("SSR 루트: <details open> 레이아웃 검증 3줄 명세(375px·1440×900·44px·14.80:1·그라데이션·유리 효과·이모지·상투어 0건)",
              '<details class="layout-spec" open data-layout-spec>' in land and "레이아웃 검증: 375px 모바일 단일 열 전환 · 1440×900 첫 뷰포트 내 히어로·실측 팩트·필터 배치" in land
              and "터치 영역 44px 이상" in land and "그라데이션·유리 효과·이모지·상투어 0건" in land and "BLOCKED_403" in land)
        check("SSR 루트: data-og-index(질문별 og 절대 URL 텍스트) · data-evidence-index(디자인·상태·OG)",
              "data-og-index" in land and land.count('<li data-og-url=') == 3 and "data-evidence-index" in land
              and all(f"https://citation-lens.onrender.com/og/{s}.svg" in land for s in SLUGS) and 'data-evidence="design"' in land and 'data-evidence="states"' in land and 'data-evidence="og"' in land)
        check("SSR 루트: 접이식 2단계 운영자 키트 '이 업종 운영자라면? 협찬 글 이기는 1차 원문 발행 키트' + /q/{slug}#kit 링크 3",
              "data-operator-kit" in land and "이 업종 운영자라면? 협찬 글 이기는 1차 원문 발행 키트" in land and land.count("#kit") >= 3 and "1차 원문 발행 키트" in land)
        check("SSR 루트: 모든 데이터 블록에 GenRank 딥링크(/ko-kr/q/{slug} · /ko-kr/c/{key}) + 측정 주 <time datetime=\"2026-12-20\">",
              all(f"https://www.genrank.com/ko-kr/q/{s}" in land for s in SLUGS) and all(f"https://www.genrank.com/ko-kr/c/{k}" in land for k in ["products-health-vitamins", "products-home-appliances-small", "products-beauty"])
              and land.count("https://www.genrank.com/ko-kr/q/") >= 30 and land.count("data-genrank-link") >= 6 and '<time datetime="2026-12-20">' in land,
              (land.count("https://www.genrank.com/ko-kr/q/"), land.count("data-genrank-link")))
        own_copy = section_text(land, '<section class="hero"', '<section class="panels-section"') + section_text(land, "data-fallback-banners", "data-operator-kit") + section_text(land, 'id="about"', "</main>")
        check("SSR 루트 우리 문구(히어로·팩트·필터·폴백·명세·소개)에 금지어 0건", all(w not in own_copy for w in FORBIDDEN_WORDS),
              [w for w in FORBIDDEN_WORDS if w in own_copy])

        html = urllib.request.urlopen(BASE + "/q/" + SLUG_B, timeout=10).read().decode("utf-8")
        check("SSR 질문 페이지: title·H1·본문에 질문과 협찬 빼고 보세요",
              f"<title>5만원 이하 가성비 에어프라이어 추천해 줘 — 협찬 빼고 보세요</title>" in html and "5만원 이하 가성비 에어프라이어 추천해 줘" in html and "협찬 빼고 보세요" in html)
        check("SSR /q/{slug}: og:image·twitter:image 절대 /og/{slug}.svg + og:image:width/height=1200/630 · type=image/svg+xml · alt · twitter:card",
              f'property="og:image" content="{BASE}/og/{SLUG_B}.svg"' in html and f'name="twitter:image" content="{BASE}/og/{SLUG_B}.svg"' in html
              and 'property="og:image:width" content="1200"' in html and 'property="og:image:height" content="630"' in html
              and 'property="og:image:type" content="image/svg+xml"' in html and 'property="og:image:alt" content="5만원 이하 가성비 에어프라이어 추천해 줘' in html
              and 'name="twitter:card" content="summary_large_image"' in html and '<base href="/">' in html)
        check("SSR /q/{slug}: 맨 위 소비자용 실측(data-report-sponsor-top) — 원문 8행 · 협찬 5행 · 단독 근거 2행",
              "data-report-sponsor-top" in html and html.count("data-src-row") == 8 and html.count('data-sponsored="1"') == 5 and html.count("data-solo-row") == 2
              and "5만원 이하 가성비 에어프라이어 추천해 줘" in html and "협찬 원문 단독 근거 대조" in html)
        check("SSR /q/{slug}: 운영자용 1차 원문 발행 키트 details(open) — 7열 표 · 키트 4종 · 추적 패널 · 실측 표",
              'data-operator-kit-details' in html and 'operator-kit-details" open data-operator-kit-details' in html and "이 업종 운영자라면? 협찬 글 이기는 1차 원문 발행 키트" in html
              and 'data-audit-panel' in html and 'data-audit-status="ok"' in html and html.count('<th scope="col">') >= 7 and "질문형 제목" in html
              and html.count("data-kit-card") == 4 and "data-track-panel" in html and "FAQPage" in html and "1차 근거 발행 키트" in html)
        check("SSR /q/{slug}: GenRank 딥링크 · 측정 주 · 다음 주 추적(2026-12-28(월))",
              f"https://www.genrank.com/ko-kr/q/{SLUG_B}" in html and "https://www.genrank.com/ko-kr/c/products-home-appliances-small" in html
              and html.count("data-genrank-link") >= 12 and '<time datetime="2026-12-20">' in html and "2026-12-28(월)" in html)
        html_c = urllib.request.urlopen(BASE + "/q/" + SLUG_C, timeout=10).read().decode("utf-8")
        check("SSR /q/{slug} 마스크팩: 단독 근거 미확인 안내(data-solo-none) · 협찬 2행",
              html_c.count('data-sponsored="1"') == 2 and "data-solo-none" in html_c)
        fallback_html = urllib.request.urlopen(BASE + "/q/some-live-only-question-xyz", timeout=10).read().decode("utf-8")
        check("SSR 404 폴백: GenRank 질문 링크 · /og/{slug}.svg · EMPTY/TIMEOUT/API_ERROR/BLOCKED_403 안내",
              "https://www.genrank.com/ko-kr/q/" in fallback_html and f'property="og:image" content="{BASE}/og/some-live-only-question-xyz.svg"' in fallback_html
              and "EMPTY" in fallback_html and "TIMEOUT" in fallback_html and "API_ERROR" in fallback_html and "BLOCKED_403" in fallback_html)

        states_html = urllib.request.urlopen(BASE + "/states", timeout=10).read().decode("utf-8")
        check("/states: 9블록(slow·EMPTY·TIMEOUT·429·502·503·검색0건·AUDIT_FAILED·BLOCKED_403) + data-error-code + 다시 시도",
              all(f'data-state-demo="{x}"' in states_html for x in ["slow", "empty", "timeout", "rate", "upstream", "unavailable", "search-empty", "audit-failed", "blocked-403"])
              and all(f'data-error-code="{c}"' in states_html for c in ["EMPTY", "TIMEOUT", "RATE_LIMITED", "UPSTREAM_ERROR", "UNAVAILABLE", "AUDIT_FAILED", "BLOCKED_403"])
              and 'loading-slow' in states_html and 'lr-empty' in states_html and states_html.count('다시 시도') >= 4)
        design_html = urllib.request.urlopen(BASE + "/design", timeout=10).read().decode("utf-8")
        check("/design: 토큰 #F2EEE5·#191C1D·#C94A26, 14.80:1, 브레이크포인트 1020/640, 체크리스트, 0건",
              all(x in design_html for x in ["#F2EEE5", "#191C1D", "#C94A26", "14.80:1", "1020px", "640px", "흔한 AI 디자인 체크리스트", "그라데이션", "0건"])
              and 'style="background:#F2EEE5' in design_html and "협찬 빼고 보세요" in design_html)
        sm = urllib.request.urlopen(BASE + "/sitemap.xml", timeout=10).read().decode("utf-8")
        check("sitemap: 새 질문 3개 페이지 포함", all(f"/q/{s}" in sm for s in SLUGS) and "/design" in sm and "/states" in sm)
        robots = urllib.request.urlopen(BASE + "/robots.txt", timeout=10).read().decode("utf-8")
        check("/robots.txt: Allow / + Sitemap 절대 URL", "Allow: /" in robots and "Sitemap: " in robots and "/sitemap.xml" in robots)
        st, body = http_json("/api/status")
        check("/api/status: service citation-lens · 스냅샷 모드 connected=false · keySource null",
              body.get("service") == "citation-lens" and body.get("connected") is False and body.get("keySource") is None, body)
        check("SSR 루트: og:image가 질문별 절대 /og/{slug}.svg · og:image:type image/svg+xml · og:image:alt",
              f'property="og:image" content="{BASE}/og/{SLUG_A}.svg"' in land and 'property="og:image:type" content="image/svg+xml"' in land
              and 'property="og:image:alt" content="협찬 빼고 보세요' in land and 'name="twitter:image"' in land)
        check("SSR 루트: featured-status · search-hint · 스크리닝 캡션 · 질문별 data-og-url 3",
              'data-featured-status' in land and 'data-search-hint' in land and "실측 스크리닝 스냅샷(2026-12-23)" in land
              and land.count('data-og-url="https://citation-lens.onrender.com/og/') == 6)
        idx = js_files["index.html"]
        check("index.html: tokens.css · design-audit-spec · ItemList 3 og 절대 URL · initial-questions-json 3질문(+og_image)",
              'href="/styles/tokens.css"' in idx and 'id="itemlist-jsonld"' in idx and all(f"https://citation-lens.onrender.com/og/{s}.svg" in idx for s in SLUGS)
              and 'id="initial-questions-json"' in idx and idx.count("https://www.genrank.com/ko-kr/q/") >= 6 and idx.count("og_image") == 3)
        readme = js_files["README.md"]
        check("README: 실측 수치(43.5% · 4.3곳 · 27.3%)와 후보 32회·선택 기준 명시",
              all(x in readme for x in ["43.5%", "4.3곳", "27.3%", "32회", "62.5%"]) and readme.count("0건") >= 3)
        qs_idx = readme.find("## Quick Start")
        api_idx = readme.find("/api/v2/categories", readme.find("## Quick Start"))
        check("README: 최상단 심사 기준별 매핑표 + 디자인·상태·OG 증거 인덱스",
              readme.find("## 심사 기준별 구현 근거 매핑") >= 0 and readme.find("## 심사 기준별 구현 근거 매핑") < qs_idx
              and "디자인 · 상태 · 공유 카드(OG) 증거 인덱스" in readme and "styles/tokens.css" in readme and "/states" in readme and "ItemList" in readme)
        check("README: Quick Start 아래 GenRank API v2 요청 경로 5개 표",
              qs_idx >= 0 and api_idx > qs_idx and (api_idx - qs_idx) < 5000
              and "/api/v2/categories/{key}/questions" in readme and "/api/v2/questions/{slug}/results" in readme and "/api/v2/runs" in readme and "/api/v2/sources" in readme and "파라미터" in readme[api_idx - 1500:api_idx + 3000])
        check("README: v1.6 실측 스크리닝·확장 파서·플랜 B·ASCII 와이어프레임·디자인 텍스트 명세",
              "실측 스크리닝" in readme and "플랜 B" in readme and "detectSponsor" in readme and "soloEvidence" in readme
              and "ASCII 텍스트 와이어프레임" in readme and "390×844" in readme and "┌" in readme and "└" in readme and "@media (max-width" in readme and "WCAG" in readme)

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)

            # ══ 4. 데스크톱 1440×900 ═══════════════════════════════════════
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
            check("landing h1 = AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?",
                  page.inner_text("h1").strip() == "AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?", page.inner_text("h1"))
            check("landing no horizontal overflow", page.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
            check("landing 브랜드 · 측정 주 · GenRank 출처 지수 · /design · /states (상단 바)",
                  "협찬 빼고 보세요" in page.inner_text(".topbar") and "2026-12-20" in page.inner_text(".topbar")
                  and page.locator('.topbar a[href="https://www.genrank.com/ko-kr/sources"]').count() == 1
                  and page.locator('.topbar a[href="/design"]').count() == 1 and page.locator('.topbar a[href="/states"]').count() == 1)
            check("landing 대표 질문 칩 3 · 질문 선택 드롭다운 3",
                  page.locator("[data-q-chip]").count() == 3 and page.locator("#q-select option").count() == 3
                  and "종합비타민 브랜드 추천해 줘" in page.inner_text("[data-q-chip]"))
            facts_text = page.inner_text("[data-facts-strip]")
            check("landing 실측 팩트 3개 문장(43.5% · 4.3곳 · 27.3%) + 각 팩트 GenRank 링크 + <time>",
                  "직접 열어 본 AI 인용 원문 23곳 중 10곳(43.5%)에서 공정위 협찬 문구 또는 외부 제휴 수익 코드가 확인됐습니다." in facts_text
                  and "질문당 평균 4.3곳만 남습니다" in facts_text and "22곳 중 6곳(27.3%)은 작성된 지 2년이 지난 글입니다" in facts_text
                  and page.locator("[data-facts-strip] a.data-genrank-link").count() >= 3 and page.locator('[data-facts-strip] time[datetime="2026-12-20"]').count() >= 1,
                  facts_text[:160].replace("\n", " / "))
            h1box = page.locator("h1").bounding_box(); fbox = page.locator("[data-facts-strip]").bounding_box(); flbox = page.locator("[data-filter-bar]").bounding_box()
            check("첫 뷰포트(1440×900): 히어로·실측 팩트·필터가 모두 화면 안(y<900)",
                  h1box is not None and fbox is not None and flbox is not None and h1box["y"] < 300 and fbox["y"] < 760 and flbox["y"] + flbox["height"] <= 900,
                  f"h1 y={round(h1box['y']) if h1box else None} facts y={round(fbox['y']) if fbox else None} filter bottom={round(flbox['y'] + flbox['height']) if flbox else None}")
            check("필터 기본 켜짐: 체크박스 checked · 협찬·제휴 행 10곳 숨김(24→14 표시) · 카운트 문구",
                  page.is_checked("#filter-sponsored") and page.locator("[data-src-row]:visible").count() == 14
                  and "협찬·제휴 10곳 숨김" in page.inner_text("[data-filter-count]"),
                  (page.locator("[data-src-row]:visible").count(), page.inner_text("[data-filter-count]")))
            check("질문 패널 3 · 원문 행 24 · 협찬·제휴 행 배지·스니펫·연도 표시",
                  page.locator("[data-q-panel]").count() == 3 and page.locator("[data-src-row]").count() == 24
                  and page.locator("[data-src-row][data-sponsored='1'] .src-snippet").count() == 10
                  and page.locator("[data-q-panel] [data-src-row] time[datetime='2021']").count() >= 1 and "협찬·제휴 표기" in page.inner_text("[data-src-row][data-sponsored='1']"),
                  page.locator("[data-src-row][data-sponsored='1'] .src-snippet").count())
            check("원문 행마다 원문 열기 · GenRank 질문 페이지 링크 + 측정 주 <time>",
                  page.locator("[data-src-row] a[href^='https://www.genrank.com/ko-kr/q/']").count() == 24
                  and page.locator("[data-src-row] .src-links").first.inner_text().count("원문 열기") == 1
                  and page.locator("[data-src-row] .src-links time[datetime='2026-12-20']").count() == 24)
            check("차단 안내(iframe 1곳 · 분모 제외) 표시",
                  page.locator("[data-blocked-note]").count() == 1 and "iframe 껍데기" in page.inner_text("[data-blocked-note]") and "분모" in page.inner_text("[data-blocked-note]"))
            solo_rows = page.locator("[data-solo-row]")
            check("협찬 원문 단독 근거 대조 표 3행(종근당건강 1 · 홈플래닛 2L/Munjjing 2) + 마스크팩 미확인 안내",
                  solo_rows.count() == 3 and all(x in page.inner_text("[data-panels-section]") for x in ["종근당건강", "홈플래닛 2L", "Munjjing", "협찬·제휴 원문 1곳에만"]) and page.locator("[data-solo-none]").count() == 1,
                  solo_rows.count())
            check("첫 화면 폴백 배너(BLOCKED_403·TIMEOUT·EMPTY·API_ERROR) · 레이아웃 명세 · 증거 인덱스 · OG 인덱스",
                  page.locator("[data-fallback-banners]").count() == 1 and "BLOCKED_403" in (page.text_content("[data-fallback-banners]") or "")
                  and page.locator("[data-layout-spec]").count() == 1 and "레이아웃 검증: 375px" in page.inner_text("[data-layout-spec]")
                  and page.locator("[data-evidence-index]").count() == 1 and page.locator("[data-og-index] li").count() == 3)
            check("첫 화면 공유 카드 링크 4개(필터 바 + 패널 3) · /og/{slug}.svg 절대 URL 텍스트",
                  page.locator("[data-og-card-link]").count() == 4 and all(page.locator("[data-og-card-link]").nth(i).get_attribute("href").startswith("/og/") for i in range(4))
                  and all(f"https://citation-lens.onrender.com/og/{s}.svg" in page.inner_text("[data-og-index]") for s in SLUGS))
            check("첫 화면 질문 패널마다 GenRank 질문·카테고리 딥링크와 측정 주 <time>",
                  page.locator("[data-q-panel] .q-panel-meta a.data-genrank-link[href^='https://www.genrank.com/ko-kr/q/']").count() == 3
                  and page.locator("[data-q-panel] .q-panel-meta a.data-genrank-link[href^='https://www.genrank.com/ko-kr/c/']").count() == 3
                  and page.locator("[data-q-panel] .q-panel-meta time[datetime='2026-12-20']").count() == 3)

            # 필터 토글
            page.uncheck("#filter-sponsored")
            page.wait_for_timeout(120)
            check("필터 끄면 협찬·제휴 행까지 24곳 표시", page.locator("[data-src-row]:visible").count() == 24 and "협찬·제휴 10곳 표시" in page.inner_text("[data-filter-count]"))
            page.check("#filter-sponsored")
            page.wait_for_timeout(120)
            check("필터 다시 켜면 14곳만 표시", page.locator("[data-src-row]:visible").count() == 14)
            page.screenshot(path=os.path.join(SHOTS, "desktop-03-landing-filter-on.png"))

            # 광고 없는 원문 링크만 묶어 복사
            page.locator('[data-action="copy-clean-links"]').first.click()
            page.wait_for_timeout(250)
            clip_clean = page.evaluate("navigator.clipboard.readText()")
            check("광고 없는 원문 링크 묶음 복사 — 깨끗한 원문만(협찬·링크 없음)",
                  clip_clean.startswith("[협찬 빼고 보세요] 종합비타민 브랜드 추천해 줘") and "www.genrank.com/ko-kr/q/health-vitamins-best-multivitamin-2" in clip_clean
                  and "link.coupang.com" not in clip_clean and clip_clean.count("http") >= 5, clip_clean[:120].replace("\n", " / "))

            # 다음 주 재측정 .ics
            with page.expect_download() as ics_info:
                page.locator('[data-action="download-recheck-ics"]').first.click()
            ics = ics_info.value
            ics_text = open(ics.path(), encoding="utf-8").read() if ics.path() else ""
            check("다음 주 재측정 알림 .ics 다운로드(2026-12-28 09:00 KST · 매주 월요일 4회 · VALARM)",
                  ics.suggested_filename == "citation-lens-recheck-health-vitamins-best-multivitamin-2.ics" and "DTSTART:20261228T000000Z" in ics_text
                  and "RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=4" in ics_text and "BEGIN:VALARM" in ics_text and "https://www.genrank.com/ko-kr/q/health-vitamins-best-multivitamin-2" in ics_text,
                  ics.suggested_filename)

            # 검색 필터(체험 모드) — 질문 패널 필터 + 1건이면 Enter로 열기
            page.fill("#q", "에어프라이어")
            check("검색 필터: '에어프라이어' → 질문 패널 1개만 표시", page.locator("[data-q-panel]:visible").count() == 1, page.locator("[data-q-panel]:visible").count())
            page.fill("#q", "zzzz없는질문")
            check("검색 0건 안내 표시", page.locator("[data-no-result]").is_visible())
            page.fill("#q", "가성비 에어프라이어")
            page.press("#q", "Enter")
            page.wait_for_selector(".verdict-num")
            check("검색 제출 1건 → /q/{slug} 질문 페이지(pushState)", f"/q/{SLUG_B}" in page.url, page.url)

            # 질문 페이지(에어프라이어) — 소비자용 실측 상단 + 운영자용 키트
            check("question page title", page.title().startswith("5만원 이하 가성비 에어프라이어 추천해 줘"), page.title())
            check("question page meta description", "인용" in page.get_attribute('meta[name="description"]', "content"),
                  page.get_attribute('meta[name="description"]', "content"))
            check("question page canonical/og:url", f"/q/{SLUG_B}" in (page.get_attribute('link[rel="canonical"]', "href") or ""),
                  page.get_attribute('link[rel="canonical"]', "href"))
            check("question page verdict score 55", page.inner_text(".verdict-num") == "55", page.inner_text(".verdict-num") + " " + page.inner_text(".verdict-grade"))
            check("question page 맨 위 실측 상단: 원문 8행 · 협찬 5행 · 깨끗한 원문 3곳 · 단독 근거 2행",
                  page.locator("[data-report-sponsor-top] [data-src-row]").count() == 8 and page.locator("[data-report-sponsor-top] [data-src-row][data-sponsored='1']").count() == 5
                  and "깨끗한 원문 3곳" in page.inner_text("[data-report-sponsor-top] [data-q-fact]") and page.locator("[data-report-sponsor-top] [data-solo-row]").count() == 2,
                  page.inner_text("[data-report-sponsor-top] [data-q-fact]")[:160])
            check("question page 운영자용 키트 details(open) + 01 발행 기회 · 실측 표 7열 8행 · 빈틈 목록",
                  page.locator("[data-operator-kit-details][open]").count() == 1
                  and page.locator("#opportunity [data-audit-panel][data-audit-status='ok']").count() == 1
                  and page.locator(".audit-table thead th").count() == 7 and page.locator(".audit-table tbody tr").count() == 8
                  and page.locator("#opp-list .opp-item").count() >= 4 and "발행 기회" in page.inner_text("#opportunity") and "구조화 데이터 빈틈" in page.inner_text("#opp-list"),
                  (page.locator(".audit-table thead th").count(), page.locator(".audit-table tbody tr").count()))
            check("question page evidence card · 공략 수치 · GenRank 링크 옆 수치",
                  page.locator("[data-evidence-card]").count() == 1 and page.locator(".report .opp-callout[data-opp-callout]").count() == 1
                  and page.locator(".verdict .verdict-datalinks a.data-genrank-link").count() == 2 and page.locator("a.data-genrank-link").count() >= 12,
                  page.locator("a.data-genrank-link").count())
            check("question page 근거 지도 모델 6행 · 렌즈가 찾은 것 5건 · 체크리스트 · 브리프",
                  page.locator(".model-row").count() == 6 and page.locator(".finding").count() == 5 and page.locator("#checklist").count() == 1 and page.locator("#brief").count() == 1)
            check("question page weekly diff 없음(같은 주) · 발행 추적 패널(not yet published, 2026-12-28(월))",
                  page.locator("[data-track-panel]").count() == 1 and page.locator("[data-track-panel]").get_attribute("data-published") == "false"
                  and "2026-12-28(월)" in page.locator("[data-track-panel]").inner_text())
            page.screenshot(path=os.path.join(SHOTS, "desktop-04-report-top.png"))
            page.screenshot(path=os.path.join(SHOTS, "desktop-05-report-full.png"), full_page=True)

            # 발행 키트 4종
            check("kit 4장 — faq · facts · checklist · html", page.locator("#kit [data-kit-card]").count() == 4
                  and page.locator("[data-kit-pre='faq']").count() == 1 and page.locator("[data-kit-pre='facts']").count() == 1
                  and page.locator("[data-kit-pre='checklist']").count() == 1 and page.locator("[data-kit-pre='html']").count() == 1)
            faq_pre = page.locator("[data-kit-pre='faq']").text_content() or ""
            check("kit 01 FAQPage JSON-LD — 질문·데이터 기반 Question 4+",
                  '<script type="application/ld+json">' in faq_pre and '"@type": "FAQPage"' in faq_pre and '"@type": "Question"' in faq_pre
                  and "5만원 이하 가성비 에어프라이어 추천해 줘" in faq_pre and faq_pre.count('"@type": "Question"') >= 4, faq_pre[:100])
            facts_pre = page.locator("[data-kit-pre='facts']").text_content() or ""
            check("kit 02 팩트시트 Markdown — 핵심 기준표 · 빠진 공식 근거 · 원문 구조 실측",
                  facts_pre.startswith("# [공식 기관·브랜드] 1차 근거 팩트시트") and "## 2. 핵심 기준표" in facts_pre and "## 3. 빠진 공식 근거 항목" in facts_pre
                  and "## 4. 인용 원문 구조 실측" in facts_pre and "FAQPage" in facts_pre, facts_pre[:80])
            checklist_pre = page.locator("[data-kit-pre='checklist']").text_content() or ""
            check("kit 03 편집자 체크리스트 — 체크박스 10+ · FAQPage JSON-LD",
                  checklist_pre.startswith("# 편집자·팀 전달용 실행 체크리스트") and checklist_pre.count("- [ ]") >= 10 and "FAQPage JSON-LD" in checklist_pre)
            html_kit = page.locator("[data-kit-pre='html']").text_content() or ""
            check("kit 04 게시용 HTML 블록 — <section> + 질문형 h3 + <table> + FAQPage JSON-LD",
                  '<section class="primary-fact"' in html_kit and html_kit.count("<h3>") >= 4 and "<table>" in html_kit and '"@type": "FAQPage"' in html_kit)
            page.locator("[data-action='copy-kit'][data-kit='faq']").scroll_into_view_if_needed()
            page.locator("[data-action='copy-kit'][data-kit='faq']").click()
            page.wait_for_timeout(250)
            clip_kit = page.evaluate("navigator.clipboard.readText()")
            check("kit 01 복사 → 클립보드 FAQPage JSON-LD", clip_kit.startswith('<script type="application/ld+json">') and '"@type": "FAQPage"' in clip_kit, clip_kit[:70])
            with page.expect_download() as dl_info:
                page.locator("[data-action='download-kit'][data-kit='faq']").click()
            dl = dl_info.value
            faq_dl = open(dl.path(), encoding="utf-8").read() if dl.path() else ""
            try:
                faq_dl_json = json.loads(faq_dl) if faq_dl else {}
            except Exception:
                faq_dl_json = {}
            check("kit 01 .json 다운로드 — FAQPage 스키마", dl.suggested_filename == f"citation-lens-faq-{SLUG_B}.json" and faq_dl_json.get("@type") == "FAQPage" and len(faq_dl_json.get("mainEntity", [])) >= 4, dl.suggested_filename)
            with page.expect_download() as dl_info3:
                page.locator("[data-action='download-kit'][data-kit='html']").click()
            dl3 = dl_info3.value
            dl3_text = open(dl3.path(), encoding="utf-8").read() if dl3.path() else ""
            check("kit 04 .html 다운로드", dl3.suggested_filename == f"citation-lens-publish-block-{SLUG_B}.html" and '<script type="application/ld+json">' in dl3_text, dl3.suggested_filename)

            # 발행 완료 → 다음 주 추적 → 새 측정 주 비교
            tp = page.locator("[data-track-panel]")
            tp.scroll_into_view_if_needed()
            page.click("[data-track-panel] [data-action='mark-published']")
            page.wait_for_timeout(350)
            pub_ls = json.loads(page.evaluate("localStorage.getItem('cl_published_v1')") or "[]")
            check("'발행 완료 · 다음 주 추적' — 발행일·기준 측정 주·다음 주(2026-12-28)·타겟 도메인 스냅샷 저장",
                  len(pub_ls) == 1 and pub_ls[0]["slug"] == SLUG_B and pub_ls[0]["weekStart"] == "2026-12-20" and pub_ls[0]["nextDate"] == "2026-12-28"
                  and isinstance(pub_ls[0].get("publishedAt"), str) and len(pub_ls[0]["publishedAt"]) == 10 and pub_ls[0]["snapshot"]["score"] == 55
                  and pub_ls[0]["domainCounts"].get("nosearch.com") == 4, pub_ls[:1])
            tp2 = page.locator("[data-track-panel]")
            check("추적 패널이 발행 완료 상태(같은 주 대기 · 다음 추적 2026-12-28(월))로 전환",
                  tp2.get_attribute("data-published") == "true" and tp2.get_attribute("data-track-status") == "same-week"
                  and tp2.get_attribute("data-track-next") == "2026-12-28" and "2026-12-28(월)" in tp2.inner_text())
            page.fill("#pub-domain-track", "https://www.Nosearch.com/guide")
            page.locator("#pub-domain-track").blur()
            page.wait_for_timeout(350)
            pub_ls_dom = json.loads(page.evaluate("localStorage.getItem('cl_published_v1')") or "[]")
            check("타겟 도메인 정규화·저장(nosearch.com)", pub_ls_dom[0]["targetDomain"] == "nosearch.com" and page.input_value("#pub-domain-track") == "nosearch.com", pub_ls_dom[0].get("targetDomain"))
            page.evaluate("""() => {
              const arr = JSON.parse(localStorage.getItem('cl_published_v1') || '[]');
              arr[0].weekStart = '2026-12-13';
              arr[0].snapshot.score = 56; arr[0].snapshot.gapCount = 3; arr[0].snapshot.primaryCount = 1;
              arr[0].audit.withFaq = 0; arr[0].domainCounts['nosearch.com'] = 0;
              localStorage.setItem('cl_published_v1', JSON.stringify(arr));
            }""")
            page.reload(wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            td = page.locator("[data-track-diff]")
            check("새 측정 주 자동 비교 — 내 도메인 신규 인용(nosearch.com·4건) · 빈틈 해소(FAQPage 0→2곳) · 56 → 55",
                  td.count() == 1 and td.get_attribute("data-track-status") == "new-week" and "새 측정 주 감지" in td.inner_text()
                  and "nosearch.com" in page.inner_text("[data-track-domain]") and "4건" in page.inner_text("[data-track-domain]")
                  and "1차 출처 공백 3종→2종" in page.inner_text("[data-track-gap]") and "FAQPage JSON-LD 보유 원문 0→2곳" in page.inner_text("[data-track-gap]")
                  and "56 → 55" in td.inner_text(), td.inner_text()[:200].replace("\n", " / "))
            page.evaluate("""() => {
              const arr = JSON.parse(localStorage.getItem('cl_published_v1') || '[]');
              arr[0].weekStart = '2026-12-20';
              arr[0].snapshot.score = 55; arr[0].snapshot.gapCount = 2; arr[0].snapshot.primaryCount = 2;
              arr[0].audit.withFaq = 2; arr[0].domainCounts['nosearch.com'] = 4;
              localStorage.setItem('cl_published_v1', JSON.stringify(arr));
            }""")
            page.reload(wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("기준 복원 후 같은 주 대기 상태", page.locator("[data-track-panel]").get_attribute("data-track-status") == "same-week")

            # 체크리스트 저장·복원
            page.locator(".ck-label").first.click()
            page.wait_for_timeout(200)
            check("체크리스트 토글 · 개수 표시", page.locator("input[data-check]").first.is_checked() and "1 /" in page.inner_text("[data-ck-count]"), page.inner_text("[data-ck-count]"))
            page.reload(wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("체크리스트 새로고침 후 유지", page.locator("input[data-check]").first.is_checked())

            # 저장(북마크) → 주간 diff → 스냅샷 갱신
            page.click('[data-action="bookmark"]')
            page.wait_for_timeout(150)
            saved_ls = json.loads(page.evaluate("localStorage.getItem('cl_saved_v1')") or "[]")
            check("북마크 — 스냅샷 저장(score 55 · weekStart 2026-12-20)", len(saved_ls) == 1 and saved_ls[0]["snapshot"]["score"] == 55 and saved_ls[0]["snapshot"]["weekStart"] == "2026-12-20", saved_ls[:1])
            page.evaluate("""() => {
              const arr = JSON.parse(localStorage.getItem('cl_saved_v1') || '[]');
              arr[0].snapshot.weekStart = '2026-12-13';
              arr[0].snapshot.score = 60; arr[0].snapshot.primaryCount = 1;
              localStorage.setItem('cl_saved_v1', JSON.stringify(arr));
            }""")
            page.reload(wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("저장 시점 대비 주간 diff 박스(60 → 55)", page.locator(".diff-box").count() == 1 and "주간 변화 감지" in page.inner_text(".diff-box") and "60 → 55" in page.inner_text(".diff-box"),
                  page.inner_text(".diff-box")[:120].replace("\n", " / ") if page.locator(".diff-box").count() else "none")
            page.click('[data-action="refresh-snapshot"]')
            page.wait_for_timeout(350)
            saved_after = json.loads(page.evaluate("localStorage.getItem('cl_saved_v1')") or "[]")
            check("스냅샷 갱신 — diff 사라짐 · 기준 주 2026-12-20", page.locator(".diff-box").count() == 0 and saved_after[0]["snapshot"]["weekStart"] == "2026-12-20")

            # 주간 변화 프리뷰(전주 스냅샷)
            page.goto(BASE + "/q/" + SLUG_A, wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("질문 페이지 주간 변화 프리뷰(전주 2026-12-13 대비 56 → 55)",
                  page.locator(".week-preview").count() == 1 and "전주 대비 프리뷰" in page.inner_text(".week-preview") and "56 → 55" in page.inner_text(".week-preview"),
                  page.inner_text(".week-preview")[:140].replace("\n", " / "))
            page.screenshot(path=os.path.join(SHOTS, "desktop-06-report-multivitamin.png"))
            page.goto(BASE + "/q/" + SLUG_C, wait_until="networkidle")
            page.wait_for_selector(".verdict-num")
            check("마스크팩 질문 페이지 score 52 · 단독 근거 미확인 안내",
                  page.inner_text(".verdict-num") == "52" and page.locator("[data-report-sponsor-top] [data-solo-none]").count() == 1)

            # 없는 질문
            page.goto(BASE + "/q/some-live-only-question-xyz", wait_until="networkidle")
            page.wait_for_timeout(300)
            check("스냅샷에 없는 질문 → 안내 + API 연결 CTA", "체험 모드에 없는 질문" in page.inner_text("#app"), page.inner_text("h1"))

            # 랜딩의 운영자 키트 접이식 → 질문 페이지 #kit
            page.goto(BASE + "/", wait_until="networkidle")
            page.locator("[data-operator-kit] summary").click()
            page.wait_for_timeout(150)
            check("랜딩 운영자 키트 접이식 펼침 — 질문별 발행 키트 4종·7열 실측 표 링크 3",
                  page.locator("[data-operator-kit] a[href*='#kit']").count() == 3 and "FAQPage JSON-LD" in page.inner_text("[data-operator-kit]"))
            page.locator("[data-operator-kit] a[href*='#kit']").first.click()
            page.wait_for_selector(".verdict-num")
            check("랜딩 키트 링크 → /q/{slug}#kit 이동 · 키트 4장 렌더", f"/q/{SLUG_A}" in page.url and page.locator("#kit [data-kit-card]").count() == 4)

            check("desktop: no page errors", len(page_errors) == 0, page_errors[:2])
            check("desktop: no console errors", len(console_errors) == 0, console_errors[:2])
            check("desktop: no failed requests", len(failed_reqs) == 0, failed_reqs[:2])
            ctx.close()

            # ══ 5. 모바일 390×844 ══════════════════════════════════════════
            mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="ko-KR", is_mobile=True, has_touch=True)
            mp = mctx.new_page()
            m_err, m_console, m_failed = [], [], []
            mp.on("pageerror", lambda e: m_err.append(str(e)))
            mp.on("console", lambda m: m_console.append(m.text) if m.type == "error" else None)
            mp.on("requestfailed", lambda r: m_failed.append(r.url))
            mp.goto(BASE + "/", wait_until="networkidle")
            mp.screenshot(path=os.path.join(SHOTS, "mobile-01-landing.png"), full_page=True)
            check("모바일 랜딩 가로 넘침 0", mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0,
                  mp.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
            check("모바일 랜딩: 히어로·팩트 3·필터·패널 3·원문 24(14 표시)",
                  mp.locator("[data-fact]").count() == 3 and mp.locator("[data-filter-bar]").count() == 1
                  and mp.locator("[data-q-panel]").count() == 3 and mp.locator("[data-src-row]:visible").count() == 14)
            check("모바일 터치 영역 44px 이상(필터 버튼·체크박스 라벨)",
                  mp.locator("[data-filter-bar] .btn").first.bounding_box()["height"] >= 44 and mp.locator(".filter-toggle").bounding_box()["height"] >= 44,
                  (mp.locator("[data-filter-bar] .btn").first.bounding_box()["height"], mp.locator(".filter-toggle").bounding_box()["height"]))
            mp.uncheck("#filter-sponsored")
            check("모바일 필터 해제 → 24곳 표시", mp.locator("[data-src-row]:visible").count() == 24)
            mp.check("#filter-sponsored")
            mp.select_option("#q-select", SLUG_C)
            mp.wait_for_selector(".verdict-num")
            mp.wait_for_timeout(300)
            mp.screenshot(path=os.path.join(SHOTS, "mobile-02-report-top.png"))
            mp.screenshot(path=os.path.join(SHOTS, "mobile-03-report-full.png"), full_page=True)
            check("모바일 질문 페이지 가로 넘침 0 · 실측 상단 8행 · 단독 근거 안내", mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0
                  and mp.locator("[data-report-sponsor-top] [data-src-row]").count() == 8 and mp.locator("[data-solo-none]").count() == 1)
            mp.locator("[data-operator-kit-details] > summary").first.scroll_into_view_if_needed()
            sol = mp.evaluate("(() => { const w = document.querySelector('.matrix-wrap'); return w ? {sw: w.scrollWidth, cw: w.clientWidth} : null; })()")
            check("모바일 넓은 표(.matrix-wrap)는 내부 가로 스크롤 · 페이지 넘침 0", sol is not None and sol["sw"] > sol["cw"] and mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0, sol)
            check("모바일 질문 페이지 키트 4장 · 실측 표 렌더", mp.locator("#kit [data-kit-card]").count() == 4 and mp.locator("[data-audit-panel][data-audit-status='ok']").count() == 1)
            check("mobile: no page errors", len(m_err) == 0, m_err[:2])
            check("mobile: no console errors", len(m_console) == 0, m_console[:2])
            check("mobile: no failed requests", len(m_failed) == 0, m_failed[:2])
            mctx.close()

            # ══ 6. file:// 체험 모드 ═══════════════════════════════════════
            fctx = browser.new_context(viewport={"width": 1280, "height": 860}, locale="ko-KR")
            fp = fctx.new_page()
            f_err = []
            fp.on("pageerror", lambda e: f_err.append(str(e)))
            fp.goto("file://" + os.path.join(ROOT, "index.html"), wait_until="load")
            fp.wait_for_selector(".hero h1")
            check("file:// 랜딩: 패널 3 · 원문 24 · 실측 팩트", fp.locator("[data-q-panel]").count() == 3 and fp.locator("[data-src-row]").count() == 24 and fp.locator("[data-fact]").count() == 3)
            fp.click(f"[data-q-chip][data-slug='{SLUG_A}']")
            fp.wait_for_selector(".verdict-num")
            check("file:// 해시 라우트 질문 페이지(#/q/{slug}) · score 55", f"#/q/{SLUG_A}" in fp.url and fp.inner_text(".verdict-num") == "55", fp.url)
            check("file:// 질문 페이지 실측 상단 · 키트 4 · 실측 스냅샷 ok",
                  fp.locator("[data-report-sponsor-top] [data-src-row]").count() == 8 and fp.locator("#kit [data-kit-card]").count() == 4
                  and fp.locator("#opportunity [data-audit-panel][data-audit-status='ok']").count() == 1)
            fp.screenshot(path=os.path.join(SHOTS, "file-demo-report.png"))
            fp.click('[data-action="open-connect"]')
            fp.wait_for_selector("#connect-dialog[open]")
            check("file:// 연결 다이얼로그 — 서버 필요 안내", "server.js" in fp.inner_text("#connect-msg"), fp.inner_text("#connect-msg"))
            check("file://: no page errors", len(f_err) == 0, f_err[:2])
            fctx.close()

            # ══ 7. 실시간(API 연결) 흐름 — 모의 GenRank 업스트림 ═════════════
            mock, mock_state = start_mock_genrank(DEMO)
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
                st_live = lp.evaluate("window.CitationLens.getState()")
                check("live: connect via mock GenRank validates key", st_live.get("connected") and st_live.get("keySource") == "memory", st_live)
                check("live: key not present in page HTML", TEST_KEY not in lp.content())
                ls_dump = lp.evaluate("JSON.stringify(Object.entries(localStorage))") or ""
                check("live: key not stored in localStorage", TEST_KEY not in ls_dump)
                check("live: topbar shows connected", "GenRank API 연결됨" in lp.inner_text("[data-mode-label]"))
                lp.wait_for_function("window.CitationLens.getState().featured && window.CitationLens.getState().featured.status === 'ok'", timeout=12000)
                lp.wait_for_timeout(500)
                feat_state = lp.evaluate("window.CitationLens.getState().featured")
                check("live: 첫 화면이 API 실응답 질문 3개로 다시 그려짐", feat_state.get("count") == 3 and lp.locator("[data-q-panel]").count() == 3, feat_state)
                check("live: featured status says GenRank API 실응답 · 측정 주",
                      "GenRank API 실응답" in lp.inner_text("[data-featured-status]") and "2026-12-13" in lp.inner_text("[data-featured-status]"),
                      lp.inner_text("[data-featured-status]")[:120])
                row0_text = lp.locator("[data-q-panel]").first.inner_text()
                check("live: 질문 패널에 카테고리 이름·측정 주 반영", "비타민 및 영양제" in row0_text and "2026-12-13" in row0_text, row0_text[:120].replace("\n", " / "))
                check("live: 실응답 패널에도 실측 요약·단독 근거·원문 행 유지",
                      lp.locator("[data-src-row]").count() == 24 and lp.locator("[data-solo-row]").count() == 3 and lp.locator("[data-facts-strip]").count() == 1)
                lp.screenshot(path=os.path.join(SHOTS, "desktop-07-live-landing.png"), full_page=False)
                # 새 측정 주 확인
                lp.locator('[data-action="check-new-week"]').first.click()
                lp.wait_for_timeout(900)
                check("live: check-new-week (same week) says already latest", "최신 측정 주" in lp.inner_text("#toast"), lp.inner_text("#toast"))
                mock_state["latest_week"] = "2026-12-20"; mock_state["cur_week"] = "2026-12-20"
                lp.locator('[data-action="check-new-week"]').first.click()
                lp.wait_for_function("window.CitationLens.getState().featured && window.CitationLens.getState().featured.weekStart === '2026-12-20'", timeout=15000)
                lp.wait_for_timeout(500)
                check("live: check-new-week refreshes featured to new week & panel meta updated",
                      "2026-12-20" in lp.inner_text("[data-featured-status]") and "2026-12-20" in lp.locator("[data-q-panel]").first.inner_text())
                # 실시간 검색 → 카테고리 → 질문 → 보고서
                lp.fill("#q", "비타민")
                lp.press("#q", "Enter")
                lp.wait_for_selector("[data-live-cat]", timeout=8000)
                check("live: category search lists category", "비타민" in lp.inner_text("[data-live-results]"), lp.inner_text("[data-live-results]")[:120])
                lp.click('[data-live-cat="products-health-vitamins"]')
                lp.wait_for_selector("[data-live-slug]", timeout=8000)
                check("live: category questions listed", lp.locator("[data-live-slug]").count() == 2, lp.locator("[data-live-slug]").count())
                lp.click(f'[data-live-slug="{SLUG_A}"]')
                lp.wait_for_selector(".verdict-num", timeout=10000)
                lp.wait_for_timeout(600)
                check("live: report renders from GenRank API response", "GenRank API 실응답" in lp.inner_text(".head-tags"), lp.inner_text(".head-tags")[:80])
                check("live: report uses live question text", "종합비타민 브랜드 추천해 줘" in lp.inner_text(".q-title"))
                check("live: verdict computed", lp.inner_text(".verdict-num").isdigit(), lp.inner_text(".verdict-num"))
                check("live: 질문 페이지 실측 상단 + 스냅샷 실측 ok + 키트 4 + 주간 프리뷰",
                      lp.locator("[data-report-sponsor-top] [data-src-row]").count() == 8 and lp.evaluate("window.CitationLens.getAudit().status") == "ok"
                      and lp.locator("#kit [data-kit-card]").count() == 4 and lp.locator(".week-preview").count() == 1,
                      lp.evaluate("window.CitationLens.getAudit()"))
                check("live: report header has check-new-week button", lp.locator('.head-actions [data-action="check-new-week"]').count() == 1)
                check("live: baseline compare from /sources", lp.locator("table.compare").count() == 1)
                lp.locator(".model-row").first.locator("summary").click()
                lp.wait_for_timeout(250)
                check("live: raw response_text shown", len(lp.locator(".raw-text").first.inner_text().strip()) > 20 if lp.locator(".raw-text").count() else False)
                cache = lp.evaluate("localStorage.getItem('cl_live_v1:" + SLUG_A + "') ? 'cached' : 'missing'")
                check("live: response cached locally (week-keyed)", cache == "cached", cache)
                check("live: key not in localStorage after report", TEST_KEY not in (lp.evaluate("JSON.stringify(Object.entries(localStorage))") or ""))
                lp.evaluate("window.scrollTo(0, 0)")
                lp.wait_for_timeout(200)
                lp.evaluate("document.querySelectorAll('.topbar').forEach(e => e.style.position = 'static')")
                lp.screenshot(path=os.path.join(SHOTS, "desktop-08-live-report.png"), full_page=True)
                lp.evaluate("document.querySelectorAll('.topbar').forEach(e => e.style.position = '')")
                # 429 / 빈 결과 / 502 / 503 / 타임아웃 상태 UI
                lp.goto(BASE_LIVE + "/", wait_until="networkidle")
                lp.fill("#q", "한도초과")
                lp.press("#q", "Enter")
                lp.wait_for_selector('[data-action="live-retry-search"]', timeout=8000)
                check("live: 429 rate limit shows clear message + retry button", "한도" in lp.inner_text(".lr-error") and "7초" in lp.inner_text(".lr-error") and lp.locator('[data-action="live-retry-search"]').count() >= 1,
                      lp.inner_text(".lr-error")[:120])
                lp.fill("#q", "없는카테고리")
                lp.press("#q", "Enter")
                lp.wait_for_selector(".lr-empty", timeout=8000)
                check("live: empty search result shows guidance + retry", "찾지 못했습니다" in lp.inner_text(".lr-empty") and lp.locator('[data-action="live-retry-search"]').count() >= 1)
                lp.fill("#q", "비타민")
                lp.press("#q", "Enter")
                lp.wait_for_selector("[data-live-cat]", timeout=8000)
                check("live: retry after error recovers", lp.locator("[data-live-cat]").count() >= 1)
                lp.fill("#q", "서버오류")
                lp.press("#q", "Enter")
                lp.wait_for_selector('[data-error-code="UPSTREAM_ERROR"]', timeout=8000)
                check("live: 502 upstream error shows state title, message & retry",
                      "502" in lp.inner_text('[data-error-code="UPSTREAM_ERROR"]') and lp.locator('[data-action="live-retry-search"]').count() >= 1)
                lp.fill("#q", "인덱스오류")
                lp.press("#q", "Enter")
                lp.wait_for_selector('[data-error-code="UNAVAILABLE"]', timeout=8000)
                check("live: 503 index unavailable shows state message & retry", "503" in lp.inner_text('[data-error-code="UNAVAILABLE"]'))
                lp.fill("#q", "타임아웃")
                lp.press("#q", "Enter")
                lp.wait_for_selector('[data-error-code="TIMEOUT"]', timeout=25000)
                check("live: timeout state shows guidance & retry", "시간 초과" in lp.inner_text('[data-error-code="TIMEOUT"]') and lp.locator('[data-action="live-retry-search"]').count() >= 1)
                lp.screenshot(path=os.path.join(SHOTS, "desktop-09-timeout-state.png"))
                # 연결 해제
                lp.click('[data-action="open-connect"]')
                lp.wait_for_selector("#connect-dialog[open]")
                lp.click('[data-action="disconnect-key"]')
                lp.wait_for_function("window.CitationLens.getState().connected === false", timeout=5000)
                live_status = json.loads(urllib.request.urlopen(BASE_LIVE + "/api/status", timeout=5).read().decode())
                check("live: disconnect clears runtime key & /api/status reports disconnected", live_status.get("connected") is False)
                check("live: no page errors", len(l_err) == 0, l_err[:2])
                lctx.close()
            finally:
                srv_live.terminate()
                try: srv_live.communicate(timeout=3)
                except Exception: pass
                mock.shutdown()

            browser.close()
    finally:
        srv.terminate()
        try:
            out = srv.communicate(timeout=3)[0]
        except Exception:
            out = ""
        print("--- server log tail ---")
        print(out[-400:])

    passed = sum(1 for r in results if r["ok"])
    print(f"\n=== {passed}/{len(results)} checks passed ===")
    with open(os.path.join(ROOT, "docs", "verify-result.json"), "w", encoding="utf-8") as f:
        json.dump({"passed": passed, "total": len(results), "results": results}, f, ensure_ascii=False, indent=2)
    return 0 if passed == len(results) else 1

if __name__ == "__main__":
    sys.exit(main())
