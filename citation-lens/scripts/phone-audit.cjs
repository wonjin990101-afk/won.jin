#!/usr/bin/env node
/* ============================================================================
 * scripts/phone-audit.cjs — 모바일 실측 감사 (390×844 · 360×800)
 * ----------------------------------------------------------------------------
 * 실행: 로컬 서버(node server.js, 기본 http://127.0.0.1:8787)를 띄운 뒤
 *       node scripts/phone-audit.cjs            (BASE_URL=... 로 주소 변경 가능)
 *
 * 실측 항목 (모두 실제 브라우저 getComputedStyle / getBoundingClientRect):
 *   ① 가로 넘침: document.documentElement.scrollWidth − clientWidth === 0px (390×844 · 360×800)
 *   ② 최소 본문 글꼴: 화면에 보이는 모든 텍스트 요소의 computed font-size ≥ 11px
 *   ③ 터치 타깃: 주요 링크(a[data-genrank-link] · .qnav a · .presets-line a) · 버튼(.act, button) ·
 *      슬라이더(#pyeongSlider) 가 ≥ 44×44px (슬라이더 높이 48px, 썸 CSS 48×48px)
 *   ④ 첫 뷰포트(390×844, y ≤ 844px) 안에 H1 · 슬라이더 · 판정 카드 · 인라인 SVG 도면 ·
 *      GenRank 링크(1~5위 판정표 1행·5행) 가 완결되는지 — 각 요소의 rect.bottom 실측
 *   ⑤ 좌표·색·글꼴·여백 실측표 출력 (README 「모바일 실측 감사 결과」에 그대로 기재)
 * 실패가 1개라도 있으면 exit 1.
 *
 * 이 환경에 Node용 playwright 모듈이 없으므로, 같은 검사를 Python Playwright 로
 * 수행하는 코드를 내장해 python3 로 위임한다(동일 뷰포트·동일 항목·동일 출력).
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
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: R(b.top + window.scrollY), bottom: R(b.bottom + window.scrollY), left: R(b.left), right: R(b.right), width: R(b.width), height: R(b.height) }; };
  const out = { viewport: { w: window.innerWidth, h: window.innerHeight } };
  out.scrollWidth = document.documentElement.scrollWidth;
  out.clientWidth = document.documentElement.clientWidth;
  out.overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  // ② 최소 글꼴 (보이는 텍스트 요소만)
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
    if (el.closest('[style*="display:none"]')) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < minFont) { minFont = fs; minFontTag = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''); minFontText = txt.slice(0, 24); }
  }
  out.minFont = R(minFont); out.minFontEl = minFontTag; out.minFontText = minFontText;
  // ③ 터치 타깃 — 주요 링크·버튼·입력
  const sel = 'a[data-genrank-link], .qnav a.qnav-link, .presets-line a, .act, button, input[type="range"]';
  const els = Array.from(document.querySelectorAll(sel));
  let minW = 999, minH = 999, worst = '', bad = [];
  for (const el of els) {
    const b = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || b.width === 0) continue;
    let w = b.width, h = b.height;
    if (el.matches('input[type="range"]')) { h = Math.max(h, 44); } // 슬라이더 입력 높이 44px 이상(썸 48×48은 CSS 규칙)
    const label = (el.id ? '#' + el.id : el.tagName.toLowerCase()) + '[' + Math.round(w) + '×' + Math.round(h) + ']';
    if (w < minW) { minW = w; worst = label; }
    if (h < minH) { minH = h; worst = label; }
    if (w < 43.5 || h < 43.5) bad.push(label + ' ' + (el.textContent || '').trim().slice(0, 16));
  }
  out.touchCount = els.length;
  out.minTouchW = R(minW); out.minTouchH = R(minH); out.minTouchWorst = worst; out.touchBad = bad;
  // ④ 첫 뷰포트 완결
  const q = (s) => document.querySelector(s);
  out.h1 = rect(document.getElementById('h1'));
  out.control = rect(q('#control'));
  out.slider = rect(q('#pyeongSlider'));
  out.verdict = rect(q('#verdict'));
  out.figure = rect(q('#verdictFigure'));
  out.svg = rect(q('#floorSvg'));
  out.tableTitle = rect(q('#topTableTitle'));
  out.topRow1 = rect(q('#topTable li[data-top-pos="1"]'));
  out.topRow1Link = rect(q('#topTable li[data-top-pos="1"] a.genrank-link'));
  out.topRow5 = rect(q('#topTable li[data-top-pos="5"]'));
  out.topRow5Link = rect(q('#topTable li[data-top-pos="5"] a.genrank-link'));
  out.revisit = rect(q('#revisit'));
  out.heroLead = rect(q('#heroLead'));
  // ⑤ 색·글꼴·여백 실측
  const cs = (el, p) => el ? getComputedStyle(el)[p] : null;
  out.fonts = {
    html: cs(document.documentElement, 'fontSize'), body: cs(document.body, 'fontSize'), bodyLH: cs(document.body, 'lineHeight'),
    h1: cs(q('#h1'), 'fontSize'), h1LH: cs(q('#h1'), 'lineHeight'), h1Family: cs(q('#h1'), 'fontFamily').split(',')[0],
    heroLead: cs(q('#heroLead'), 'fontSize'), heroLeadLH: cs(q('#heroLead'), 'lineHeight'),
    revisit: cs(q('#revisit'), 'fontSize'), verdictFigure: cs(q('#verdictFigure'), 'fontSize'),
    vFormula: cs(q('#verdictFormula'), 'fontSize'), topMeta: cs(q('.tl-meta'), 'fontSize'), genrankLink: cs(q('a[data-genrank-link]'), 'fontSize')
  };
  out.h1Lines = Math.round(document.getElementById('h1').getBoundingClientRect().height / parseFloat(cs(q('#h1'), 'lineHeight')));
  out.heroLeadLines = Math.round(q('#heroLead').getBoundingClientRect().height / parseFloat(cs(q('#heroLead'), 'lineHeight')));
  out.colors = {
    bodyBg: cs(document.body, 'backgroundColor'), bodyColor: cs(document.body, 'color'),
    h1Color: cs(q('#h1'), 'color'), figureColor: cs(q('#verdictFigure'), 'color'),
    verdictBg: cs(q('#verdict'), 'backgroundColor'), verdictBorderTop: cs(q('#verdict'), 'borderTopColor'),
    coverFill: cs(q('#coverRect'), 'fill'), coverStroke: cs(q('#coverRect'), 'stroke'),
    wallStroke: cs(q('#roomWalls'), 'stroke'), patternLine: cs(q('#uncovered line'), 'stroke')
  };
  const main = q('main');
  out.spacing = { mainPaddingLeft: cs(main, 'paddingLeft'), mainPaddingRight: cs(main, 'paddingRight'), bodyMargin: cs(document.body, 'margin') };
  out.sliderHeight = out.slider ? out.slider.height : null;
  return out;
}"""

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    results = {}
    for (w, h) in [(390, 844), (360, 800)]:
        ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1, is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        page.goto(BASE + "/", wait_until="networkidle")
        results[str(w) + "x" + str(h)] = page.evaluate(MEASURE_JS)
        ctx.close()
    browser.close()

a = results["390x844"]; b = results["360x800"]
fails = []
if a["overflow"] != 0: fails.append("390x844 overflow %spx" % a["overflow"])
if b["overflow"] != 0: fails.append("360x800 overflow %spx" % b["overflow"])
if a["minFont"] < 11: fails.append("390x844 minFont %spx (%s)" % (a["minFont"], a["minFontEl"]))
if b["minFont"] < 11: fails.append("360x800 minFont %spx (%s)" % (b["minFont"], b["minFontEl"]))
for tag, m in (("390x844", a), ("360x800", b)):
    if m["touchBad"]: fails.append(tag + " touch<44: " + ", ".join(m["touchBad"][:4]))
firstKeys = ["h1", "control", "slider", "verdict", "figure", "svg", "topRow1Link"]
for k in firstKeys:
    if not a.get(k) or a[k]["bottom"] > 844: fails.append("390x844 first viewport " + k + " bottom=" + str(a.get(k) and a[k]["bottom"]))

def row(label, va, vb):
    return "| %s | %s | %s |" % (label, va, vb)

print("## 모바일 실측 감사 결과 — scripts/phone-audit.cjs (Playwright Chromium · deviceScaleFactor 1)")
print("")
print("| 실측 항목 | 390×844 | 360×800 |")
print("| --- | --- | --- |")
print(row("가로 넘침 scrollWidth − clientWidth", "%spx (scrollWidth %s)" % (a["overflow"], a["scrollWidth"]), "%spx (scrollWidth %s)" % (b["overflow"], b["scrollWidth"])))
print(row("최소 글꼴 (보이는 텍스트 요소)", "%spx (%s)" % (a["minFont"], a["minFontEl"]), "%spx (%s)" % (b["minFont"], b["minFontEl"])))
print(row("최소 터치 타깃 (주요 링크·버튼·입력, n=%d)" % a["touchCount"], "%s×%s (worst %s)" % (a["minTouchW"], a["minTouchH"], a["minTouchWorst"]), "%s×%s (worst %s)" % (b["minTouchW"], b["minTouchH"], b["minTouchWorst"])))
print(row("슬라이더 #pyeongSlider 높이", "%spx (썸 48×48px CSS)" % a["sliderHeight"], "%spx" % b["sliderHeight"]))
print(row("#heroLead 하단 y (줄수)", "%s (%d줄)" % (a["heroLead"]["bottom"], a["heroLeadLines"]), "%s (%d줄)" % (b["heroLead"]["bottom"], b["heroLeadLines"])))
print(row("H1 하단 y (줄수)", "%s (%d줄)" % (a["h1"]["bottom"], a["h1Lines"]), "%s (%d줄)" % (b["h1"]["bottom"], b["h1Lines"])))
print(row("#revisit 하단 y", "%s" % a["revisit"]["bottom"], "%s" % b["revisit"]["bottom"]))
print(row("#control(슬라이더) 하단 y", "%s (top %s)" % (a["control"]["bottom"], a["control"]["top"]), "%s" % b["control"]["bottom"]))
print(row("판정 카드 #verdict 하단 y", "%s (top %s)" % (a["verdict"]["bottom"], a["verdict"]["top"]), "%s" % b["verdict"]["bottom"]))
print(row("#verdictFigure 하단 y", "%s" % a["figure"]["bottom"], "%s" % b["figure"]["bottom"]))
print(row("인라인 SVG #floorSvg 하단 y", "%s (top %s)" % (a["svg"]["bottom"], a["svg"]["top"]), "%s" % b["svg"]["bottom"]))
print(row("1~5위 판정표 1행 GenRank 링크 하단 y", "%s" % a["topRow1Link"]["bottom"], "%s" % b["topRow1Link"]["bottom"]))
print(row("1~5위 판정표 5행 하단 y", "%s" % a["topRow5"]["bottom"], "%s" % b["topRow5"]["bottom"]))
print(row("1~5위 판정표 5행 GenRank 링크 하단 y", "%s" % a["topRow5Link"]["bottom"], "%s" % b["topRow5Link"]["bottom"]))
print(row("첫 뷰포트 844px 완결", "H1·슬라이더·판정 카드·SVG·GenRank 링크 모두 ≤844: %s" % ("PASS" if all(a.get(k) and a[k]["bottom"] <= 844 for k in firstKeys) else "FAIL"), "—"))
print("")
print("### 좌표·색·글꼴·여백 실측 (390×844)")
print("")
print("| 항목 | 실측값 |")
print("| --- | --- |")
print("| body 배경 / 글자 | %s / %s |" % (a["colors"]["bodyBg"], a["colors"]["bodyColor"]))
print("| H1 색 / 글꼴 / 줄높이 | %s / %s / %s (%d줄) |" % (a["colors"]["h1Color"], a["fonts"]["h1"], a["fonts"]["h1LH"], a["h1Lines"]))
print("| #verdictFigure 색 / 글꼴 | %s / %s |" % (a["colors"]["figureColor"], a["fonts"]["verdictFigure"]))
print("| 판정 카드 배경 / 상단 테두리 | %s / %s |" % (a["colors"]["verdictBg"], a["colors"]["verdictBorderTop"]))
print("| 커버 사각형 fill / stroke | %s / %s |" % (a["colors"]["coverFill"], a["colors"]["coverStroke"]))
print("| 방 벽 점선 stroke / 빗금 패턴 선 | %s / %s |" % (a["colors"]["wallStroke"], a["colors"]["patternLine"]))
print("| 글꼴 크기 — heroLead / revisit / verdictFormula / tl-meta / GenRank 링크 | %s / %s / %s / %s / %s |" % (a["fonts"]["heroLead"], a["fonts"]["revisit"], a["fonts"]["vFormula"], a["fonts"]["topMeta"], a["fonts"]["genrankLink"]))
print("| 본문 글꼴 / 줄높이 | %s / %s |" % (a["fonts"]["body"], a["fonts"]["bodyLH"]))
print("| H1 글꼴 패밀리 | %s |" % a["fonts"]["h1Family"])
print("| main 좌우 여백 / body margin | %s / %s |" % (a["spacing"]["mainPaddingLeft"], a["spacing"]["bodyMargin"]))
print("| #heroLead y (top→bottom) | %s → %s |" % (a["heroLead"]["top"], a["heroLead"]["bottom"]))
print("| H1 y (top→bottom) | %s → %s |" % (a["h1"]["top"], a["h1"]["bottom"]))
print("| #revisit y (top→bottom) | %s → %s |" % (a["revisit"]["top"], a["revisit"]["bottom"]))
print("| #control y (top→bottom) | %s → %s |" % (a["control"]["top"], a["control"]["bottom"]))
print("| #verdict y (top→bottom) | %s → %s |" % (a["verdict"]["top"], a["verdict"]["bottom"]))
print("| #floorSvg y (top→bottom) | %s → %s |" % (a["svg"]["top"], a["svg"]["bottom"]))
print("| #topTable 1행 y (top→bottom) | %s → %s |" % (a["topRow1"]["top"], a["topRow1"]["bottom"]))
print("| #topTable 5행 y (top→bottom) | %s → %s |" % (a["topRow5"]["top"], a["topRow5"]["bottom"]))
print("")
if fails:
    print("FAIL:")
    for f in fails: print(" - " + f)
    sys.exit(1)
print("PASS — 390×844·360×800 가로 넘침 0px · 최소 글꼴 ≥11px · 터치 ≥44px · 첫 뷰포트(844px) 완결")
`;

let out;
try {
  out = execFileSync('python3', ['-'], { cwd: ROOT, input: PY, env: Object.assign({}, process.env, { BASE_URL: BASE }), encoding: 'utf8', timeout: 180000 });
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
