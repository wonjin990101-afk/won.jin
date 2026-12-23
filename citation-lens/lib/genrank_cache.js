'use strict';
/* ============================================================================
 * lib/genrank_cache.js — GenRank 주간 판(edition) 영속 캐시
 * ----------------------------------------------------------------------------
 * 흐름
 *  1) GET /runs?language=ko&weeks=1 로 최신 완료 주(status === 'completed') 확인
 *     · 확인은 최대 1시간에 1회 (RUNS_CHECK_TTL_MS = 60 * 60 * 1000, 기본 3600000)
 *  2) data/genrank-editions/{week_start}.json 이 있으면 즉시 로드 (cacheStatus 'HIT', API 재호출 0)
 *  3) 없으면(새 주 발행) /runs?language=ko&weeks=2 로 전주를 확인하고
 *     2개 데모 질문의 /questions/{slug}/results?language=ko + ?week={prevWeek}(4회) + 교차 질문 3개 latest(3회) 순차 수집
 *     → { edition, prevEdition, fetchedAt, runsCheckedAt, questions: { slug: { current, prev } } }
 *     → tmp 파일에 쓰고 rename 하는 원자적 저장 (saveEdition)
 *  4) 새 주가 저장되면 직전 주 파일과 대조해 rankDelta = prevPos - currPos 계산 (호출자: server.js)
 *  5) API 오류(타임아웃·429·5xx·네트워크) 시 마지막 저장 edition 파일로 렌더 (cacheStatus 'STALE_CACHE')
 *
 * 환경변수: GENRANK_EDITIONS_DIR(기본 data/genrank-editions) · GENRANK_RUNS_CHECK_TTL_MS(기본 3600000)
 *           GENRANK_TIMEOUT_MS(기본 8000) · GENRANK_API_BASE · GENRANK_API_KEY(서버 환경변수에만)
 * 같은 주 안에서는 숫자가 바뀌지 않는다(GenRank 주간 판 고정 · fetchedAt 은 파일에 저장된 수집 시각).
 * ========================================================================== */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DEFAULT_EDITIONS_DIR = path.join(ROOT, 'data', 'genrank-editions');
const DEMO_SLUGS = ['home-air-best-large-space', 'air-purifiers-offer-value-money-ko'];
// 교차 발견 3카드(5개 질문 상위 20위 매칭 10개 모델 중 1등급 0개)용 추가 질문 3개 — latest 응답만 수집
const CROSS_SLUGS = ['air-purifiers-home-use-ko', 'home-air-best-pet', 'home-air-best-maintenance'];
// 주간 /runs 확인 경로 — 최신 완료 주만 볼 때(weeks=1), 전주까지 함께 볼 때(weeks=2)
const RUNS_PATH_LATEST = '/runs?language=ko&weeks=1';
const RUNS_PATH_TWO = '/runs?language=ko&weeks=2';
const COLLECT_DELAY_MS = parseInt(process.env.GENRANK_COLLECT_DELAY_MS || '250', 10);

function cfg() {
  return {
    dir: process.env.GENRANK_EDITIONS_DIR || DEFAULT_EDITIONS_DIR,
    apiBase: (process.env.GENRANK_API_BASE || 'https://www.genrank.com/api/v2').replace(/\/$/, ''),
    key: (process.env.GENRANK_API_KEY || '').trim(),
    timeoutMs: parseInt(process.env.GENRANK_TIMEOUT_MS || '8000', 10),
    runsCheckTtlMs: parseInt(process.env.GENRANK_RUNS_CHECK_TTL_MS || String(60 * 60 * 1000), 10)
  };
}

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }
function addDays(dateStr, days) {
  const d = new Date(String(dateStr) + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function prevWeekOf(week) { return addDays(week, -7); }
function editionFile(week, dir) { return path.join(dir || cfg().dir, week + '.json'); }

let memEdition = null;
let lastRunsCheckAt = 0;
let lastCacheStatus = null;
let inflightEnsure = null;

function listEditionWeeks() {
  try {
    return fs.readdirSync(cfg().dir)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
      .map((f) => f.slice(0, 10))
      .sort()
      .reverse();
  } catch (e) { return []; }
}

function loadEdition(week, dir) {
  try {
    const fp = editionFile(week, dir);
    if (!fs.existsSync(fp)) return null;
    const j = JSON.parse(fs.readFileSync(fp, 'utf8'));
    if (!j || !j.edition || !j.questions) return null;
    return j;
  } catch (e) { return null; }
}

/** 원자적 저장: 같은 폴더의 tmp 파일에 쓰고 rename */
function saveEdition(week, payload, dir) {
  const d = dir || cfg().dir;
  fs.mkdirSync(d, { recursive: true });
  const fp = editionFile(week, d);
  const tmp = fp + '.tmp-' + process.pid + '-' + Date.now();
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 1) + '\n', 'utf8');
  fs.renameSync(tmp, fp);
  return fp;
}

async function apiFetch(pathWithQuery) {
  const c = cfg();
  if (!c.key) return { ok: false, status: 503, code: 'NO_KEY', error: 'GENRANK_API_KEY 가 서버에 설정되지 않았습니다' };
  const url = c.apiBase + pathWithQuery;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), c.timeoutMs);
  try {
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + c.key, Accept: 'application/json' }, signal: ctrl.signal });
    clearTimeout(timer);
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch (e) { /* 비JSON 응답 */ }
    if (res.ok) return { ok: true, status: res.status, data };
    const code = res.status === 404 ? 'NOT_FOUND'
      : (res.status === 401 || res.status === 403) ? 'UNAUTHORIZED'
        : res.status === 429 ? 'RATE_LIMITED'
          : res.status >= 500 ? 'UPSTREAM_ERROR' : 'HTTP_' + res.status;
    return { ok: false, status: res.status, code, error: (data && (data.error || data.message)) || ('GenRank API ' + res.status), data };
  } catch (e) {
    clearTimeout(timer);
    const timedOut = e && e.name === 'AbortError';
    return {
      ok: false,
      status: timedOut ? 504 : 502,
      code: timedOut ? 'TIMEOUT' : 'NETWORK',
      error: timedOut ? 'GenRank API 응답이 ' + Math.round(c.timeoutMs / 1000) + '초 안에 오지 않았습니다' : ('GenRank API 연결 실패: ' + (e && e.message ? e.message : e))
    };
  }
}

function completedRuns(data) {
  const runs = (data && Array.isArray(data.runs)) ? data.runs : [];
  return runs
    .filter((r) => r && r.status === 'completed' && r.week_start)
    .sort((a, b) => String(b.week_start).localeCompare(String(a.week_start)));
}

/** GET /runs?language=ko&weeks=1 (또는 2) → 완료된 최신 주와 그 전주 */
async function getLatestCompletedRuns(weeks) {
  const pathWithQuery = (weeks && weeks >= 2) ? RUNS_PATH_TWO : RUNS_PATH_LATEST;
  const r = await apiFetch(pathWithQuery);
  if (!r.ok) return { ok: false, code: r.code || 'UPSTREAM_ERROR', status: r.status || 502, error: r.error };
  const list = completedRuns(r.data);
  if (!list.length) return { ok: false, code: 'EMPTY', status: 200, error: '완료된 측정 주가 없습니다' };
  return { ok: true, latest: list[0], prev: list[1] || null, runs: list, path: pathWithQuery };
}

async function collectEdition(week, prevWeek) {
  const questions = {};
  const crossQuestions = {};
  const fetchedAt = new Date().toISOString();
  for (const slug of DEMO_SLUGS) {
    const cur = await apiFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko&week=' + encodeURIComponent(week));
    if (!cur.ok) return { ok: false, code: cur.code, status: cur.status, error: cur.error, slug, which: 'current' };
    if (!cur.data || !Array.isArray(cur.data.responses) || !cur.data.responses.length) {
      return { ok: false, code: 'EMPTY', status: 200, error: slug + ' 현재 주 응답이 비어 있습니다', slug, which: 'current' };
    }
    const prev = await apiFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko&week=' + encodeURIComponent(prevWeek));
    if (!prev.ok) return { ok: false, code: prev.code, status: prev.status, error: prev.error, slug, which: 'prev' };
    questions[slug] = { current: cur.data, prev: (prev.data && Array.isArray(prev.data.responses) && prev.data.responses.length) ? prev.data : null };
    if (COLLECT_DELAY_MS > 0) await sleep(COLLECT_DELAY_MS); // 분당 한도 보호 — 순차 수집
  }
  // 교차 통계용 추가 질문 3개 — 최신 응답(latest, 주 파라미터 없음)만 수집
  for (const slug of CROSS_SLUGS) {
    const r = await apiFetch('/questions/' + encodeURIComponent(slug) + '/results?language=ko');
    if (!r.ok) return { ok: false, code: r.code, status: r.status, error: r.error, slug, which: 'cross' };
    if (r.data && Array.isArray(r.data.responses) && r.data.responses.length) {
      crossQuestions[slug] = { week: r.data.week_start || (r.data.meta && r.data.meta.week_start) || null, current: r.data };
    }
    if (COLLECT_DELAY_MS > 0) await sleep(COLLECT_DELAY_MS);
  }
  return {
    ok: true,
    edition: week,
    prevEdition: prevWeek,
    fetchedAt,
    runsCheckedAt: new Date().toISOString(),
    source: 'GenRank API v2 ' + RUNS_PATH_TWO + ' → /questions/{slug}/results?language=ko (질문 2개 current·prev + 교차 3개 latest) 7회',
    questions,
    crossQuestions
  };
}

function buildResult(ed, cacheStatus, err) {
  return {
    ok: true,
    edition: ed.edition,
    week: ed.edition,
    prevWeek: ed.prevEdition || prevWeekOf(ed.edition),
    fetchedAt: ed.fetchedAt || null,
    runsCheckedAt: new Date(lastRunsCheckAt || Date.parse(ed.runsCheckedAt || ed.fetchedAt || 0) || 0).toISOString(),
    questions: ed.questions || {},
    crossQuestions: ed.crossQuestions || {},
    cacheStatus,
    cacheFile: 'data/genrank-editions/' + ed.edition + '.json',
    staleError: err ? { code: err.code || 'UPSTREAM_ERROR', error: err.error || null } : null
  };
}

/**
 * 주간 판 확보 — 같은 주는 저장값(HIT), 새 주가 완료되면 자동 재수집(REFRESHED_NEW_WEEK),
 * API 오류 시 마지막 저장 판(STALE_CACHE).
 * 반환: { ok, edition, week, prevWeek, fetchedAt, runsCheckedAt, questions, cacheStatus, cacheFile, staleError }
 */
async function ensureEdition(opts) {
  const o = opts || {};
  const c = cfg();
  if (!c.key) return { ok: false, code: 'NO_KEY', status: 503, error: 'GENRANK_API_KEY 가 서버에 설정되지 않았습니다' };

  // 메모리 적재 (없으면 저장 파일에서)
  if (!memEdition) {
    const weeks = listEditionWeeks();
    if (weeks.length) {
      const ed = loadEdition(weeks[0]);
      if (ed) {
        memEdition = ed;
        lastRunsCheckAt = Date.parse(ed.runsCheckedAt || ed.fetchedAt || 0) || 0;
      }
    }
  }
  // 최근 1시간 안에 확인했으면 API 재호출 없이 저장값 그대로
  if (memEdition && !o.forceRunsCheck && (Date.now() - lastRunsCheckAt) < c.runsCheckTtlMs) {
    lastCacheStatus = 'HIT';
    return buildResult(memEdition, 'HIT');
  }
  if (inflightEnsure) return inflightEnsure;

  inflightEnsure = (async () => {
    const runRes = await getLatestCompletedRuns(2);
    lastRunsCheckAt = Date.now();
    if (!runRes.ok) {
      if (memEdition) { lastCacheStatus = 'STALE_CACHE'; return buildResult(memEdition, 'STALE_CACHE', runRes); }
      return { ok: false, code: runRes.code || 'UPSTREAM_ERROR', status: runRes.status || 502, error: runRes.error };
    }
    const latestWeek = runRes.latest.week_start;
    const prevWeek = (runRes.prev && runRes.prev.week_start) || prevWeekOf(latestWeek);
    if (memEdition && memEdition.edition === latestWeek) {
      lastCacheStatus = 'HIT';
      return buildResult(memEdition, 'HIT');
    }
    // 새 주 판(또는 첫 수집) — 6회 순차 수집 → 원자적 저장
    const fresh = await collectEdition(latestWeek, prevWeek);
    if (!fresh.ok) {
      if (memEdition) { lastCacheStatus = 'STALE_CACHE'; return buildResult(memEdition, 'STALE_CACHE', fresh); }
      return { ok: false, code: fresh.code || 'UPSTREAM_ERROR', status: fresh.status || 502, error: fresh.error };
    }
    saveEdition(latestWeek, fresh);
    memEdition = fresh;
    lastCacheStatus = 'REFRESHED_NEW_WEEK';
    return buildResult(fresh, 'REFRESHED_NEW_WEEK');
  })();
  try { return await inflightEnsure; } finally { inflightEnsure = null; }
}

/** 동기 peek — masthead 등에서 API 호출 없이 저장 판 상태만 읽는다 */
function peekEdition() {
  if (!memEdition) {
    const weeks = listEditionWeeks();
    if (weeks.length) {
      const ed = loadEdition(weeks[0]);
      if (ed) memEdition = ed;
    }
  }
  if (!memEdition) return null;
  return { edition: memEdition.edition, prevEdition: memEdition.prevEdition || null, fetchedAt: memEdition.fetchedAt || null, cacheStatus: lastCacheStatus || 'HIT' };
}

function _resetForTests() { memEdition = null; lastRunsCheckAt = 0; lastCacheStatus = null; inflightEnsure = null; }

module.exports = {
  ensureEdition,
  getLatestCompletedRuns,
  loadEdition,
  saveEdition,
  collectEdition,
  listEditionWeeks,
  peekEdition,
  buildResult,
  editionFile,
  cfg,
  _resetForTests,
  DEMO_SLUGS,
  CROSS_SLUGS,
  RUNS_PATH_LATEST,
  RUNS_PATH_TWO,
  DEFAULT_EDITIONS_DIR
};
