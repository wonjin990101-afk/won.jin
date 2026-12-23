#!/usr/bin/env node
/* ============================================================================
 * scripts/capture_mobile.mjs — v2.2 실측 캡처 5종 + getBoundingClientRect() 실측 y 출력
 *   docs/mobile-home.png      : GET / 390×844 첫 화면
 *   docs/mobile-bill.png      : 영수증 카드 + 2열 액션 + A/B/C 시작 390×844
 *   docs/desktop-1440.png     : GET / 1440×900 45/55 2단
 *   docs/mobile-question.png  : /q/air-purifiers-offer-value-money-ko 390×844
 *   docs/mobile-states.png    : /states 오류 안내 블록(다시 시도 버튼) 390×844
 *
 * 실행: 로컬 서버(node server.js, 기본 http://127.0.0.1:8787)를 띄운 뒤
 *       node scripts/capture_mobile.mjs            (또는 CAPTURE_BASE_URL=... node scripts/capture_mobile.mjs)
 *
 * Playwright(Chromium) viewport {width:390,height:844} · deviceScaleFactor:1 ·
 * page.screenshot({path}) 로 그대로 저장하고, 390×844 홈 첫 화면의 요소 하단 y를
 * getBoundingClientRect() 로 실측해 `[measure] ...=123.4` 형식으로 출력한다
 * (README ASCII 배치도 · 실측 표 · tests/verify.py 단언값에 그대로 사용 = 1px 일치).
 * 이 환경에 Node용 playwright 모듈이 없으면 같은 viewport·같은 경로로 캡처하는
 * scripts/capture_mobile.py (Python Playwright) 로 위임한다(동일 해상도·동일 파일·동일 실측 출력).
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
  bill: path.join(DOCS, 'mobile-bill.png'),
  desktop: path.join(DOCS, 'desktop-1440.png'),
  question: path.join(DOCS, 'mobile-question.png'),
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
    heroLeadTop: rect(hero).top,
    heroLeadBottom: rect(hero).bottom,
    heroLeadLines: Math.round(rect(hero).height / lh(hero)),
    h1Top: rect(h1).top,
    h1Bottom: rect(h1).bottom,
    h1Lines: Math.round(rect(h1).height / lh(h1)),
    revisitTop: rect(revis).top,
    revisitBottom: rect(revis).bottom,
    controlTop: rect(q('#control')).top,
    controlBottom: rect(q('#control')).bottom,
    receiptCardTop: rect(document.getElementById('receiptCard')).top,
    deltaValBottom: rect(document.getElementById('deltaVal')).bottom,
    annualDeltaBottom: rect(document.getElementById('annualDelta')).bottom,
    summaryBottom: rect(q('details.bill-accordion summary')).bottom,
    receiptCardBottom: rect(document.getElementById('receiptCard')).bottom,
    revisitBarTop: rect(document.getElementById('revisitBar')).top,
    revisitBarBottom: rect(document.getElementById('revisitBar')).bottom,
    actionsTop: rect(q('.actions')).top,
    actionRow1Bottom: Math.max(rect(document.querySelectorAll('.actions .act')[0]).bottom, rect(document.querySelectorAll('.actions .act')[1]).bottom),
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

  // 1) 첫 화면 — GET /
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const m = await page.evaluate(MEASURE_JS);
  await page.screenshot({ path: OUT.home });
  for (const k of Object.keys(m)) console.log('[measure] ' + k + '=' + m[k]);

  // 2) 영수증 카드 + 2열 액션 + A/B/C — 스크롤 위치
  await page.goto(BASE + '/q/home-air-best-humidity?kwh=360&month=12', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const el = document.getElementById('receipt');
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8);
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: OUT.bill });

  // 3) 질문 2 (/q/air-purifiers-offer-value-money-ko) 390×844
  await page.goto(BASE + '/q/air-purifiers-offer-value-money-ko', { waitUntil: 'networkidle' });
  await page.screenshot({ path: OUT.question });

  // 4) /states 오류 안내 390×844
  await page.goto(BASE + '/states', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const el = document.querySelector('[data-state-block="6"]');
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 8);
  });
  await page.waitForTimeout(150);
  await page.screenshot({ path: OUT.states });
  await ctx.close();

  // 5) 데스크톱 1440×900 45/55 2단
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
    // Node용 playwright 미설치 환경: 동일 viewport·경로로 Python Playwright 캡처에 위임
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
