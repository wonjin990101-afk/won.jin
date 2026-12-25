#!/usr/bin/env node
/* ============================================================================
 * scripts/phone-audit.cjs — 모바일 실측 감사 (390×844 · 360×800 + 6폭 스윕) · v2.4
 * ----------------------------------------------------------------------------
 * 실행: 로컬 서버(node server.js, 기본 http://127.0.0.1:8787)를 띄운 뒤
 *       node scripts/phone-audit.cjs            (BASE_URL=... 로 주소 변경 가능)
 *
 * 실측 항목 (모두 실제 브라우저 getComputedStyle / getBoundingClientRect):
 *   ① 가로 넘침: document.documentElement.scrollWidth − clientWidth === 0px
 *      (390×844 · 360×800 + 320×700 · 430×932 · 768×1024 · 1440×900 6폭 스윕)
 *   ② 최소 본문 글꼴: 화면에 보이는 모든 텍스트 요소(인라인 SVG <text> 포함)의 computed font-size ≥ 11px
 *   ③ 터치 타깃: input[type=range] · .act · button · details summary · .qnav a 가 ≥ 44×44px (슬라이더 높이 48px, 썸 48×48px CSS)
 *   ④ 첫 뷰포트(390×844, y ≤ 844px) 핵심 루프: H1 · 금액 역산 입력 #bill + #billOut · 슬라이더 #kwh ·
 *      판정 밴드 #verdict · 아날로그 전력계 #meterSvg · 주홍 도장 #stamp · 월 추가 청구액 #deltaVal 완결
 *   ⑤ 좌표·색·글꼴·여백 실측표 출력 (README 「모바일 실측 감사 결과」에 그대로 기재)
 * 실패가 1개라도 있으면 exit 1.
 *
 * 이 환경에 Node용 playwright 모듈이 없으므로, 같은 검사를 Python Playwright 로
 * 수행하는 코드를 내장해 python3 로 위임한다(동일 뷰포트·동일 항목·동일 출력).
 * 결과는 docs/phone-audit.txt 에도 저장한다.
 * ========================================================================== */
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787';

const PY = String.raw`
import json, os, sys
os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/workspace/.pw-browsers")
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu")
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:8787")

MEASURE_JS = r"""() => {
  const R = (v) => Math.round(v * 10) / 10;
  const q = (s) => document.querySelector(s);
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: R(b.top + window.scrollY), bottom: R(b.bottom + window.scrollY), left: R(b.left), right: R(b.right), width: R(b.width), height: R(b.height) }; };
  const out = { viewport: { w: window.innerWidth, h: window.innerHeight } };
  out.scrollWidth = document.documentElement.scrollWidth;
  out.clientWidth = document.documentElement.clientWidth;
  out.overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  // ② 최소 글꼴 (보이는 텍스트 요소만 — SVG <text> 포함)
  let minFont = 999, minFontTag = '', minFontText = '';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  const seenEls = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; const txt = (t.textContent || '').trim();
    if (!txt) continue;
    const el = t.parentElement; if (!el || seenEls.has(el)) continue; seenEls.add(el);
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
    const b = el.getBoundingClientRect(); if (b.width === 0 || b.height === 0) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < minFont) { minFont = fs; minFontTag = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''); minFontText = txt.slice(0, 24); }
  }
  out.minFont = R(minFont); out.minFontEl = minFontTag; out.minFontText = minFontText;
  // ③ 터치 타깃 — 주요 링크·버튼·입력
  const sel = 'input[type="range"], input[type="number"], .act, button, details summary, .qnav a, .linkbtn, .na-minor a';
  const els = Array.from(document.querySelectorAll(sel));
  let minW = 999, minH = 999, worstW = '', worstH = '', bad = [];
  for (const el of els) {
    const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || b.width === 0) continue;
    let w = b.width, h = b.height;
    const label = (el.id ? '#' + el.id : el.tagName.toLowerCase()) + '[' + Math.round(w) + '×' + Math.round(h) + ']';
    if (w < minW) { minW = w; worstW = label; }
    if (h < minH) { minH = h; worstH = label; }
    if (w < 43.5 || h < 43.5) bad.push(label + ' ' + (el.textContent || '').trim().slice(0, 16));
  }
  out.touchCount = els.length;
  out.minTouchW = R(minW); out.minTouchH = R(minH); out.minTouchWLabel = worstW; out.minTouchHLabel = worstH; out.touchBad = bad;
  // ④ 첫 뷰포트 완결
  out.masthead = rect(q('.masthead'));
  out.heroLead = rect(q('#heroLead'));
  out.h1 = rect(q('#h1'));
  out.revisit = rect(q('#revisit'));
  out.control = rect(q('#control'));
  out.bill = rect(q('#bill'));
  out.billOut = rect(q('#billOut'));
  out.slider = rect(q('#kwh'));
  out.verdict = rect(q('#verdict'));
  out.meterSvg = rect(q('#meterSvg'));
  out.powerBtn = rect(q('#powerBtn'));
  out.stamp = rect(q('#stamp'));
  out.ddayLine = rect(q('#ddayLine'));
  out.gaugeSvg = rect(q('#cliffGaugeSvg'));
  out.receipt = rect(q('#receiptCard'));
  out.deltaVal = rect(q('#deltaVal'));
  out.annualDelta = rect(q('#annualDelta'));
  out.summary = rect(q('details.bill-accordion summary'));
  out.labelFlip = rect(q('#labelFlip'));
  out.nextActions = rect(q('#nextActions'));
  out.candBtn = rect(q('#candBtn'));
  out.pngBtn = rect(q('#sharePngBtn'));
  out.revisitBar = rect(q('#revisitBar'));
  out.actions = rect(q('.actions'));
  out.act0 = rect(q('.actions .act'));
  out.combo = rect(q('#combo'));
  out.compareSvg = rect(q('#receiptCompareSvg'));
  const lh = (el) => parseFloat(getComputedStyle(el).lineHeight);
  out.heroLeadLines = Math.round(out.heroLead.height / lh(q('#heroLead')));
  out.h1Lines = Math.round(out.h1.height / lh(q('#h1')));
  out.revisitLines = Math.round(out.revisit.height / lh(q('#revisit')));
  out.verdictLines = Math.round(rect(q('#verdictLine')).height / lh(q('#verdictLine')));
  out.verdictSubLines = Math.round(rect(q('#verdictSub')).height / lh(q('#verdictSub')));
  // ⑤ 색·글꼴·여백 실측
  const cs = (el, p) => el ? getComputedStyle(el)[p] : null;
  out.fonts = {
    body: cs(document.body, 'fontSize'), bodyLH: cs(document.body, 'lineHeight'),
    h1: cs(q('#h1'), 'fontSize'), h1LH: cs(q('#h1'), 'lineHeight'), h1Family: cs(q('#h1'), 'fontFamily').split(',')[0],
    heroLead: cs(q('#heroLead'), 'fontSize'), revisit: cs(q('#revisit'), 'fontSize'),
    verdictText: cs(q('#verdictText'), 'fontSize'), verdictSub: cs(q('#verdictSub'), 'fontSize'),
    statusLine: cs(q('#cacheStatusLine'), 'fontSize'), genrankLink: cs(q('a[data-genrank-link]'), 'fontSize'),
    svgText: cs(q('#cliffGaugeSvg text'), 'fontSize'),
    meterText: cs(q('#meterSvg text'), 'fontSize'), billInput: cs(q('#bill'), 'fontSize'),
    stamp: cs(q('#stamp'), 'fontSize'), readout: cs(q('#meterReadout'), 'fontSize')
  };
  out.colors = {
    bodyBg: cs(document.body, 'backgroundColor'), bodyColor: cs(document.body, 'color'),
    h1Color: cs(q('#h1'), 'color'),
    verdictBg: cs(q('#verdict'), 'backgroundColor'), verdictBorderTop: cs(q('#verdict'), 'borderTopColor'),
    verdictTagBg: cs(q('#verdictTag'), 'backgroundColor'), verdictTagColor: cs(q('#verdictTag'), 'color'),
    baseBar: cs(q('#gBaseBar'), 'fill'), keaBar: cs(q('#gKeaBar'), 'fill'), aiBar: cs(q('#gAiBar'), 'fill'),
    comboABorder: cs(q('.combo-a'), 'borderTopColor'), comboBBorder: cs(q('.combo-b'), 'borderTopColor'),
    stampColor: cs(q('#stamp'), 'color'), stampBorder: cs(q('#stamp'), 'borderTopColor'),
    powerBtnBg: cs(q('#powerBtn'), 'backgroundColor'), powerBtnColor: cs(q('#powerBtn'), 'color')
  };
  out.spacing = { mainPaddingLeft: cs(q('main'), 'paddingLeft'), mainPaddingRight: cs(q('main'), 'paddingRight'), bodyMargin: cs(document.body, 'margin'), h1Left: out.h1.left, h1Right: out.h1.right, h1Width: out.h1.width };
  return out;
}"""

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    results = {}
    for (w, h) in [(390, 844), (360, 800), (320, 700), (430, 932), (768, 1024), (1440, 900)]:
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, is_mobile=(w < 768), has_touch=(w < 768), locale="ko-KR")
        page = ctx.new_page()
        page.goto(BASE + "/", wait_until="networkidle")
        results[str(w) + "x" + str(h)] = page.evaluate(MEASURE_JS)
        if w == 390 and h == 844:
            page.click('#powerBtn')
            page.wait_for_timeout(1300)
            results["390x844"]["onState"] = page.evaluate("""() => {
              const R = (v) => Math.round(v * 10) / 10;
              const q = (s) => document.querySelector(s);
              const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: R(b.top + scrollY), bottom: R(b.bottom + scrollY), height: R(b.height) }; };
              const lf = q('#lfInline'); const cs = lf ? getComputedStyle(lf) : null;
              return { lfDisplay: cs ? cs.display : null, lfText: lf ? lf.textContent : null, lfRect: rect(lf), verdict: rect(q('#verdict')), deltaVal: rect(q('#deltaVal')), annualDelta: rect(q('#annualDelta')), powered: q('#meterBox') ? q('#meterBox').getAttribute('data-powered') : null, flipped: q('#labelFlip') ? q('#labelFlip').getAttribute('data-flipped') : null };
            }""")
        ctx.close()
    browser.close()

a = results["390x844"]; b = results["360x800"]
sweep_keys = ["320x700", "360x800", "390x844", "430x932", "768x1024", "1440x900"]
fails = []
for k in sweep_keys:
    m = results[k]
    if m["overflow"] != 0: fails.append(k + " overflow %spx" % m["overflow"])
    if m["minFont"] < 11: fails.append(k + " minFont %spx (%s)" % (m["minFont"], m["minFontEl"]))
    if m["touchBad"]: fails.append(k + " touch<44: " + ", ".join(m["touchBad"][:4]))
firstKeys = ["h1", "bill", "billOut", "control", "verdict", "meterSvg", "stamp", "deltaVal"]
for k in firstKeys:
    if not a.get(k) or a[k]["bottom"] > 844: fails.append("390x844 first viewport " + k + " bottom=" + str(a.get(k) and a[k]["bottom"]))
on = a.get("onState") or {}
if on.get("lfDisplay") != "block" or not on.get("deltaVal") or on["deltaVal"]["bottom"] > 844:
    fails.append("390x844 ON state lfInline=" + str(on.get("lfDisplay")) + " deltaValBottom=" + str((on.get("deltaVal") or {}).get("bottom")))

def row(label, va, vb):
    return "| %s | %s | %s |" % (label, va, vb)

print("## 모바일 실측 감사 결과 — scripts/phone-audit.cjs (Playwright Chromium · deviceScaleFactor 1)")
print("")
print("| 실측 항목 | 390×844 | 360×800 |")
print("| --- | --- | --- |")
print(row("가로 넘침 scrollWidth − clientWidth", "%spx (scrollWidth %s)" % (a["overflow"], a["scrollWidth"]), "%spx (scrollWidth %s)" % (b["overflow"], b["scrollWidth"])))
print(row("최소 글꼴 (보이는 텍스트 요소 · SVG <text> 포함)", "%spx (%s)" % (a["minFont"], a["minFontEl"]), "%spx (%s)" % (b["minFont"], b["minFontEl"])))
print(row("최소 터치 높이 (주요 링크·버튼·입력, n=%d)" % a["touchCount"], "높이 %spx (%s)" % (a["minTouchH"], a["minTouchHLabel"]), "높이 %spx (%s)" % (b["minTouchH"], b["minTouchHLabel"])))
print(row("최소 터치 폭", "폭 %spx (%s)" % (a["minTouchW"], a["minTouchWLabel"]), "폭 %spx (%s)" % (b["minTouchW"], b["minTouchWLabel"])))
print(row("슬라이더 #kwh 높이", "%spx (썸 48×48px CSS)" % a["slider"]["height"], "%spx" % b["slider"]["height"]))
print(row("#heroLead 하단 y (줄수)", "%s (%d줄)" % (a["heroLead"]["bottom"], a["heroLeadLines"]), "%s (%d줄)" % (b["heroLead"]["bottom"], b["heroLeadLines"])))
print(row("H1 하단 y (줄수)", "%s (%d줄)" % (a["h1"]["bottom"], a["h1Lines"]), "%s (%d줄)" % (b["h1"]["bottom"], b["h1Lines"])))
print(row("#revisit 하단 y (줄수)", "%s (%d줄)" % (a["revisit"]["bottom"], a["revisitLines"]), "%s (%d줄)" % (b["revisit"]["bottom"], b["revisitLines"])))
print(row("#control 하단 y (금액 역산 폼 + 슬라이더)", "%s (top %s)" % (a["control"]["bottom"], a["control"]["top"]), "%s" % b["control"]["bottom"]))
print(row("금액 입력 #bill 하단 y · #billOut 하단 y", "%s · %s" % (a["bill"]["bottom"], a["billOut"]["bottom"]), "%s · %s" % (b["bill"]["bottom"], b["billOut"]["bottom"])))
print(row("판정 밴드 #verdict 하단 y", "%s (top %s · 본문 %d줄 + 서브 %d줄)" % (a["verdict"]["bottom"], a["verdict"]["top"], a["verdictLines"], a["verdictSubLines"]), "%s" % b["verdict"]["bottom"]))
print(row("아날로그 전력계 #meterSvg 하단 y", "%s (top %s)" % (a["meterSvg"]["bottom"], a["meterSvg"]["top"]), "%s" % b["meterSvg"]["bottom"]))
print(row("스위치 #powerBtn 하단 y · 주홍 도장 #stamp 하단 y", "%s · %s" % (a["powerBtn"]["bottom"], a["stamp"]["bottom"]), "%s · %s" % (b["powerBtn"]["bottom"], b["stamp"]["bottom"])))
print(row("D-day #ddayLine 하단 y", "%s (top %s)" % (a["ddayLine"]["bottom"], a["ddayLine"]["top"]), "%s" % b["ddayLine"]["bottom"]))
print(row("#deltaVal 하단 y", "%s" % a["deltaVal"]["bottom"], "%s" % b["deltaVal"]["bottom"]))
print(row("#annualDelta 하단 y", "%s" % a["annualDelta"]["bottom"], "%s" % b["annualDelta"]["bottom"]))
print(row("라벨 뒤집기 #labelFlip 하단 y", "%s (top %s)" % (a["labelFlip"]["bottom"], a["labelFlip"]["top"]), "%s" % b["labelFlip"]["bottom"]))
print(row("영수증 summary 하단 y", "%s" % a["summary"]["bottom"], "%s" % b["summary"]["bottom"]))
print(row("바로 할 일 #nextActions 하단 y", "%s (top %s)" % (a["nextActions"]["bottom"], a["nextActions"]["top"]), "%s" % b["nextActions"]["bottom"]))
print(row("첫 뷰포트 844px 핵심 루프 완결", "H1·금액입력·슬라이더·판정·전력계·주홍 도장·월 추가 청구액 모두 ≤844: %s" % ("PASS" if all(a.get(k) and a[k]["bottom"] <= 844 for k in firstKeys) else "FAIL"), "—"))
print(row("스위치 ON 후 라벨 반전 1줄 #lfInline (법정 라벨 → 한전 고지서)", "%s · \"%s\" · #deltaVal 하단 y %s (≤844: %s)" % (on.get("lfDisplay"), on.get("lfText"), (on.get("deltaVal") or {}).get("bottom"), "PASS" if on.get("lfDisplay") == "block" and (on.get("deltaVal") or {}).get("bottom", 999) <= 844 else "FAIL"), "—"))
print(row("종이 고지서 PNG 저장 버튼 #sharePngBtn 하단 y", "%s (top %s)" % (a["pngBtn"]["bottom"], a["pngBtn"]["top"]), "%s" % b["pngBtn"]["bottom"]))
print(row("#revisitBar 하단 y", "%s (top %s)" % (a["revisitBar"]["bottom"], a["revisitBar"]["top"]), "%s" % b["revisitBar"]["bottom"]))
print(row("액션 2열 1행 하단 y", "%s (top %s)" % (a["act0"]["bottom"], a["actions"]["top"]), "%s" % b["act0"]["bottom"]))
print(row("인라인 SVG ① #cliffGaugeSvg 하단 y (#combo 안 · 문서 기준)", "%s (top %s)" % (a["gaugeSvg"]["bottom"], a["gaugeSvg"]["top"]), "%s" % b["gaugeSvg"]["bottom"]))
print(row("인라인 SVG ② #receiptCompareSvg 하단 y (문서 기준)", "%s (top %s)" % (a["compareSvg"]["bottom"], a["compareSvg"]["top"]), "%s" % b["compareSvg"]["bottom"]))
print("")
print("### 폭별 실측 — 320 · 360 · 390 · 430 · 768 · 1440 (같은 첫 화면)")
print("")
print("| 뷰포트 | 가로 넘침 | 최소 글꼴 | 최소 터치 | H1 하단 y | #control 하단 y | #verdict 하단 y | #deltaVal 하단 y |")
print("| --- | --- | --- | --- | --- | --- | --- | --- |")
for k in sweep_keys:
    m = results[k]
    print("| %s | %spx | %spx (%s) | %s×%s | %s | %s | %s | %s |" % (
        k.replace("x", "×"), m["overflow"], m["minFont"], m["minFontEl"], m["minTouchW"], m["minTouchH"],
        m["h1"]["bottom"], m["control"]["bottom"], m["verdict"]["bottom"], m["deltaVal"]["bottom"]))
print("")
print("### 좌표·색·글꼴·여백 실측 (390×844)")
print("")
print("| 항목 | 실측값 |")
print("| --- | --- |")
print("| body 배경 / 글자 | %s / %s |" % (a["colors"]["bodyBg"], a["colors"]["bodyColor"]))
print("| H1 색 / 글꼴 / 줄높이 / 줄수 | %s / %s / %s (%d줄) |" % (a["colors"]["h1Color"], a["fonts"]["h1"], a["fonts"]["h1LH"], a["h1Lines"]))
print("| 판정 밴드 배경 / 상단 테두리 | %s / %s |" % (a["colors"]["verdictBg"], a["colors"]["verdictBorderTop"]))
print("| 판정 태그 배경 / 글자 | %s / %s |" % (a["colors"]["verdictTagBg"], a["colors"]["verdictTagColor"]))
print("| 주홍 도장 글자 / 테두리 | %s / %s |" % (a["colors"]["stampColor"], a["colors"]["stampBorder"]))
print("| 스위치 #powerBtn 배경 / 글자 | %s / %s |" % (a["colors"]["powerBtnBg"], a["colors"]["powerBtnColor"]))
print("| 게이지 막대 fill — 기준 / KEA / AI | %s / %s / %s |" % (a["colors"]["baseBar"], a["colors"]["keaBar"], a["colors"]["aiBar"]))
print("| 조합 카드 A / B 상단 테두리 | %s / %s |" % (a["colors"]["comboABorder"], a["colors"]["comboBBorder"]))
print("| 글꼴 크기 — heroLead / revisit / verdictText / verdictSub / 상태줄 / GenRank 링크 / SVG text | %s / %s / %s / %s / %s / %s / %s |" % (a["fonts"]["heroLead"], a["fonts"]["revisit"], a["fonts"]["verdictText"], a["fonts"]["verdictSub"], a["fonts"]["statusLine"], a["fonts"]["genrankLink"], a["fonts"]["svgText"]))
print("| 글꼴 크기 — 금액 입력 #bill / 아날로그 전력계 SVG text / 주홍 도장 #stamp / #meterReadout | %s / %s / %s / %s |" % (a["fonts"]["billInput"], a["fonts"]["meterText"], a["fonts"]["stamp"], a["fonts"]["readout"]))
print("| 본문 글꼴 / 줄높이 | %s / %s |" % (a["fonts"]["body"], a["fonts"]["bodyLH"]))
print("| H1 글꼴 패밀리 | %s |" % a["fonts"]["h1Family"])
print("| 본문 좌우 여백 (#h1 left / right · 폭) / body margin | %s / %s · 폭 %s / %s |" % (a["spacing"]["h1Left"], a["spacing"]["h1Right"], a["spacing"]["h1Width"], a["spacing"]["bodyMargin"]))
print("| #heroLead y (top→bottom) | %s → %s |" % (a["heroLead"]["top"], a["heroLead"]["bottom"]))
print("| H1 y (top→bottom) | %s → %s |" % (a["h1"]["top"], a["h1"]["bottom"]))
print("| #revisit y (top→bottom) | %s → %s |" % (a["revisit"]["top"], a["revisit"]["bottom"]))
print("| #control y (top→bottom) | %s → %s |" % (a["control"]["top"], a["control"]["bottom"]))
print("| #bill / #billOut y | %s → %s / %s → %s |" % (a["bill"]["top"], a["bill"]["bottom"], a["billOut"]["top"], a["billOut"]["bottom"]))
print("| #verdict y (top→bottom) | %s → %s |" % (a["verdict"]["top"], a["verdict"]["bottom"]))
print("| #meterSvg / #stamp y | %s → %s / %s → %s |" % (a["meterSvg"]["top"], a["meterSvg"]["bottom"], a["stamp"]["top"], a["stamp"]["bottom"]))
print("| #cliffGaugeSvg y (#combo 안) | %s → %s |" % (a["gaugeSvg"]["top"], a["gaugeSvg"]["bottom"]))
print("| #receiptCard y (top→bottom) | %s → %s |" % (a["receipt"]["top"], a["receipt"]["bottom"]))
print("| #deltaVal / #annualDelta 하단 | %s / %s |" % (a["deltaVal"]["bottom"], a["annualDelta"]["bottom"]))
print("| summary 하단 / #labelFlip y / #nextActions y / #sharePngBtn 하단 / #revisitBar y | %s / %s → %s / %s → %s / %s / %s → %s |" % (a["summary"]["bottom"], a["labelFlip"]["top"], a["labelFlip"]["bottom"], a["nextActions"]["top"], a["nextActions"]["bottom"], a["pngBtn"]["bottom"], a["revisitBar"]["top"], a["revisitBar"]["bottom"]))
print("")
if fails:
    print("FAIL:")
    for f in fails: print(" - " + f)
    sys.exit(1)
print("PASS — 390×844·360×800·320·430·768·1440 가로 넘침 0px · 최소 글꼴 ≥11px · 터치 ≥44px · 첫 뷰포트(844px) 핵심 루프 완결 (H1·금액 역산·슬라이더·판정·아날로그 전력계·주홍 도장·월 추가 청구액) · 스위치 ON 후 라벨 반전 1줄 #lfInline도 ≤844")
`;

let out;
try {
  out = execFileSync('python3', ['-'], { cwd: ROOT, input: PY, env: Object.assign({}, process.env, { BASE_URL: BASE }), encoding: 'utf8', timeout: 240000 });
} catch (err) {
  if (err && err.stdout) process.stdout.write(err.stdout);
  if (err && err.stderr) process.stderr.write(err.stderr);
  process.exit(1);
}
process.stdout.write(out);
try {
  const docs = path.join(ROOT, 'docs');
  fs.mkdirSync(docs, { recursive: true });
  fs.writeFileSync(path.join(docs, 'phone-audit.txt'), out, 'utf8');
} catch (e) { /* 저장 실패는 무시 */ }
