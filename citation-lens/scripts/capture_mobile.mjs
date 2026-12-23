#!/usr/bin/env node
/* ============================================================================
 * scripts/capture_mobile.mjs — v3.0 실측 캡처 5종 + getBoundingClientRect() 실측 y 출력
 *   docs/mobile-home.png      : GET / 390×844 첫 화면
 *   docs/mobile-question.png  : /q/air-purifiers-offer-value-money-ko 390×844 (가성비 12평 안 덮임)
 *   docs/mobile-scroll.png    : 교차 발견 3카드 · 1~20위 매칭 모델 목록 390×844
 *   docs/desktop-1440.png     : GET / 1440×900 46/54 2단
 *   docs/mobile-states.png    : /states 오류 안내 블록 390×844
 *
 * 실행: 로컬 서버(node server.js, 기본 http://127.0.0.1:8787)를 띄운 뒤
 *       node scripts/capture_mobile.mjs            (또는 CAPTURE_BASE_URL=... node scripts/capture_mobile.mjs)
 *
 * Playwright(Chromium) viewport {width:390,height:844} · deviceScaleFactor:1 ·
 * page.screenshot({path}) 로 그대로 저장하고, 390×844 홈 첫 화면의 요소 하단 y를
 * getBoundingClientRect() 로 실측해 `[measure] ...=123.4` 형식으로 출력한다.
 * 이 환경에 Node용 playwright 모듈이 없으면 같은 viewport·같은 경로로 캡처하는
 * scripts/capture_mobile.py (Python Playwright) 로 위임한다.
 * ========================================================================== */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const DOCS = path.join(ROOT, 'docs');
const BASE = process.env.CAPTURE_BASE_URL || 'http://127.0.0.1:8787';
const OUT = {
  home: path.join(DOCS, 'mobile-home.png'),
  question: path.join(DOCS, 'mobile-question.png'),
  scroll: path.join(DOCS, 'mobile-scroll.png'),
  desktop: path.join(DOCS, 'desktop-1440.png'),
  states: path.join(DOCS, 'mobile-states.png')
};
const VIEWPORT = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

const MEASURE_JS = `() => {
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top + window.scrollY, bottom: b.bottom + window.scrollY, height: b.height }; };
  const r = (v) => Math.round(v * 10) / 10;
  const q = (s) => document.querySelector(s);
  const lh = (el) => parseFloat(getComputedStyle(el).lineHeight);
  const h1 = document.getElementById('h1');
  const hero = document.getElementById('heroLead');
  const revis = document.getElementById('revisit');
  const out = {
    mastheadBottom: rect(q('.masthead')).bottom,
    heroLeadTop: rect(hero).top, heroLeadBottom: rect(hero).bottom,
    heroLeadLines: Math.round(rect(hero).height / lh(hero)),
    h1Top: rect(h1).top, h1Bottom: rect(h1).bottom,
    h1Lines: Math.round(rect(h1).height / lh(h1)),
    revisitTop: rect(revis).top, revisitBottom: rect(revis).bottom,
    controlTop: rect(q('#control')).top, controlBottom: rect(q('#control')).bottom,
    verdictTop: rect(document.getElementById('verdict')).top,
    figureBottom: rect(document.getElementById('verdictFigure')).bottom,
    svgTop: rect(document.getElementById('floorSvg')).top, svgBottom: rect(document.getElementById('floorSvg')).bottom,
    verdictBottom: rect(document.getElementById('verdict')).bottom,
    topRow1LinkBottom: rect(q('#topTable li[data-top-pos="1"] a.genrank-link')).bottom,
    topRow5Bottom: rect(q('#topTable li[data-top-pos="5"]')).bottom,
    topRow5LinkBottom: rect(q('#topTable li[data-top-pos="5"] a.genrank-link')).bottom,
    scrollWidth: document.documentElement.scrollWidth
  };
  for (const k of Object.keys(out)) out[k] = r(out[k]);
  return out;
}`;

async function captureWithNodePlaywright() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  const page = await ctx.newPage();

  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const m = await page.evaluate(MEASURE_JS);
  await page.screenshot({ path: OUT.home });
  for (const k of Object.keys(m)) console.log('[measure] ' + k + '=' + m[k]);

  await page.goto(BASE + '/q/air-purifiers-offer-value-money-ko', { waitUntil: 'networkidle' });
  await page.screenshot({ path: OUT.question });

  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const el = document.getElementById('crossCards');
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8);
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: OUT.scroll });

  await page.goto(BASE + '/states', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const el = document.querySelector('[data-state-block="6"]');
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8);
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: OUT.states });
  await ctx.close();

  const dctx = await browser.newContext({ viewport: DESKTOP, deviceScaleFactor: 1, locale: 'ko-KR' });
  const dpage = await dctx.newPage();
  await dpage.goto(BASE + '/', { waitUntil: 'networkidle' });
  await dpage.screenshot({ path: OUT.desktop });
  await dctx.close();
  await browser.close();
}

async function main() {
  fs.mkdirSync(DOCS, { recursive: true });
  try {
    await captureWithNodePlaywright();
  } catch (err) {
    console.error('[capture_mobile] Node playwright 사용 불가 → scripts/capture_mobile.py 로 위임:', err && err.message ? err.message : err);
    execFileSync('python3', [path.join(HERE, 'capture_mobile.py')], {
      cwd: ROOT,
      env: Object.assign({}, process.env, { CAPTURE_BASE_URL: BASE }),
      stdio: 'inherit'
    });
  }
  for (const f of Object.values(OUT)) {
    const st = fs.statSync(f);
    console.log('[capture_mobile] wrote ' + path.relative(ROOT, f) + ' (' + st.size + ' bytes)');
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
