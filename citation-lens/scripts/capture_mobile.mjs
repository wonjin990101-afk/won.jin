#!/usr/bin/env node
/* ============================================================================
 * scripts/capture_mobile.mjs — 390×844 실측 모바일 캡처 2장 생성
 *   docs/mobile-home.png  : 첫 화면(GET /) — 390×844 viewport, deviceScaleFactor 1
 *   docs/mobile-bill.png  : 영수증 카드 + A/B/C 맞대결 (스크롤 위치) — 390×844
 *
 * 실행: 로컬 서버(node server.js, 기본 http://127.0.0.1:8787)를 띄운 뒤
 *       node scripts/capture_mobile.mjs            (또는 CAPTURE_BASE_URL=... node scripts/capture_mobile.mjs)
 *
 * Playwright(Chromium) 로 viewport {width:390,height:844} · deviceScaleFactor:1 ·
 * page.screenshot({path}) 로 그대로 저장한다.
 * 이 환경에 Node용 playwright 모듈이 없으면 같은 viewport·같은 경로로 캡처하는
 * scripts/capture_mobile.py (Python Playwright) 로 위임한다(동일 해상도·동일 파일).
 * ========================================================================== */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const DOCS = path.join(ROOT, 'docs');
const BASE = process.env.CAPTURE_BASE_URL || 'http://127.0.0.1:8787';
const OUT_HOME = path.join(DOCS, 'mobile-home.png');
const OUT_BILL = path.join(DOCS, 'mobile-bill.png');
const VIEWPORT = { width: 390, height: 844 };

async function captureWithNodePlaywright() {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR'
  });
  const page = await context.newPage();

  // 1) 첫 화면 — GET /
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.screenshot({ path: OUT_HOME });

  // 2) 영수증 카드 + A/B/C 맞대결 — 스크롤 위치
  await page.goto(BASE + '/q/home-air-best-humidity?kwh=360&month=12', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const el = document.getElementById('receipt');
    const y = el.getBoundingClientRect().top + window.scrollY - 8;
    window.scrollTo(0, y);
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: OUT_BILL });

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
  for (const f of [OUT_HOME, OUT_BILL]) {
    const st = fs.statSync(f);
    console.log('[capture_mobile] wrote ' + path.relative(ROOT, f) + ' (' + st.size + ' bytes)');
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
