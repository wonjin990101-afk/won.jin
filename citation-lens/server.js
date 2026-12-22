/*
 * 협찬 빼고 보세요 — server.js
 * 무의존성 Node(18+) 서버:
 *   1) 정적 파일 + 서버사전렌더(SSR) HTML (검색 노출용 메타·본문 포함)
 *   2) GenRank.com API v2 프록시 (/api/genrank/*) — API 키를 서버 메모리/환경변수에만 보관
 *   3) 인용 링크 상태 확인 (/api/linkcheck) · 인용 원문 구조 실측 (/api/source-audit)
 *      — SSRF 방지(사설 IP 차단) 포함. /api/source-audit는 상위 인용 URL을 실제 HTTP로 열어
 *        JSON-LD(FAQPage/Article) 유무·<table> 수치표·canonical·meta description을 추출한다.
 *
 * 실행:  node server.js            → http://localhost:8787
 *        GENRANK_API_KEY=grk_... node server.js
 */
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const dns = require('dns');
const { URL, URLSearchParams } = require('url');

const ROOT = __dirname;
const PORT = parseInt(process.env.PORT || '8787', 10);
const DEMO = require('./demo-data.js');
const Core = require('./lens-core.js');

const ENV_KEY = (process.env.GENRANK_API_KEY || '').trim();
// 기본은 GenRank.com 공식 API. 테스트(모의 업스트림)에서만 환경변수로 바꿀 수 있습니다.
const UPSTREAM_BASE = (process.env.GENRANK_API_BASE || 'https://www.genrank.com/api/v2').replace(/\/$/, '');
let runtimeKey = '';
let state = {
  limits: { perMinute: null, perDay: null, perMonth: null, remaining: { minute: null, day: null, month: null } }
};
const responseCache = new Map(); // upstreamPath -> { expires, status, headers, body }
const CACHE_TTL_MS = 5 * 60 * 1000;

function getKey() { return runtimeKey || ENV_KEY; }
function keySource() { return runtimeKey ? 'memory' : (ENV_KEY ? 'env' : null); }

// ── 작은 유틸 ─────────────────────────────────────────────────────────────
function sendJson(res, status, obj, extraHeaders) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': body.length
  }, extraHeaders || {}));
  res.end(body);
}
function sendText(res, status, text, contentType, extraHeaders) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(status, Object.assign({
    'Content-Type': contentType || 'text/plain; charset=utf-8',
    'Content-Length': body.length
  }, extraHeaders || {}));
  res.end(body);
}
function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('요청 본문이 너무 큽니다.'), { code: 'TOO_LARGE' })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function parseIntHeader(h, name) {
  if (!h || h[name] == null) return null;
  const v = parseInt(String(h[name]), 10);
  return isFinite(v) ? v : null;
}
function updateLimits(h) {
  if (!h) return;
  const L = state.limits;
  const v = {
    perMinute: parseIntHeader(h, 'x-ratelimit-limit'),
    minuteRemain: parseIntHeader(h, 'x-ratelimit-remaining'),
    perDay: parseIntHeader(h, 'x-quota-limit'),
    dayRemain: parseIntHeader(h, 'x-quota-remaining'),
    perMonth: parseIntHeader(h, 'x-quota-month-limit'),
    monthRemain: parseIntHeader(h, 'x-quota-month-remaining')
  };
  if (v.perMinute != null) L.perMinute = v.perMinute;
  if (v.minuteRemain != null) L.remaining.minute = v.minuteRemain;
  if (v.perDay != null) L.perDay = v.perDay;
  if (v.dayRemain != null) L.remaining.day = v.dayRemain;
  if (v.perMonth != null) L.perMonth = v.perMonth;
  if (v.monthRemain != null) L.remaining.month = v.monthRemain;
}

// ── GenRank.com 업스트림 요청 ─────────────────────────────────────────────
function upstreamRequest(urlStr, opts) {
  opts = opts || {};
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(urlStr); } catch (e) { reject(e); return; }
    const lib = u.protocol === 'http:' ? http : https;
    const headers = Object.assign({
      'Accept': 'application/json',
      'User-Agent': 'CitationLens/1.0 (GenRank API proxy)'
    }, opts.headers || {});
    const req = lib.request({
      protocol: u.protocol, hostname: u.hostname, port: u.port || (u.protocol === 'http:' ? 80 : 443),
      path: u.pathname + u.search, method: opts.method || 'GET', headers
    }, (res) => {
      const chunks = []; let size = 0;
      res.on('data', (c) => {
        size += c.length;
        if (size > 8 * 1024 * 1024) { req.destroy(new Error('응답이 너무 큽니다')); return; }
        chunks.push(c);
      });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.setTimeout(opts.timeout || 15000, () => { req.destroy(Object.assign(new Error('timeout'), { code: 'TIMEOUT' })); });
    req.on('error', reject);
    if (opts.body) req.write(opts.body);
    req.end();
  });
}

// 프록시 허용 경로 (화이트리스트)
const ALLOWED_ROUTES = [
  /^categories$/,
  /^categories\/[a-z0-9\-]{1,120}$/,
  /^categories\/[a-z0-9\-]{1,120}\/(questions|citations|rankings|history|graph|matrix)$/,
  /^questions\/[a-z0-9\-]{1,160}\/results$/,
  /^questions\/results$/,
  /^sources$/, /^models$/, /^runs$/, /^methodology$/, /^regions$/,
  /^entities\/search$/, /^entities\/[a-z0-9\-]{1,120}\/overview$/
];
function isAllowedRoute(rest) { return ALLOWED_ROUTES.some((r) => r.test(rest)); }

function buildUpstreamQuery(sp) {
  const allowed = { language: 1, q: 1, limit: 1, offset: 1, week: 1, slugs: 1, updated_since: 1, region_id: 1, scope: 1, weeks: 1, top: 1, entity: 1, domain: 1 };
  const out = new URLSearchParams();
  for (const [k, v] of sp) {
    if (!allowed[k]) continue;
    if (k === 'language' && !['ko', 'en', 'ja'].includes(v)) continue;
    if (k === 'q' && (v.length < 2 || v.length > 100)) continue;
    if (k === 'slugs' && !/^[a-z0-9\-,]{1,4000}$/i.test(v)) continue;
    out.set(k, String(v).slice(0, 4000));
  }
  if (!out.has('language')) out.set('language', 'ko');
  return out.toString();
}

async function handleProxy(req, res, urlObj) {
  const rest = urlObj.pathname.replace(/^\/api\/genrank\//, '');
  if (!isAllowedRoute(rest)) return sendJson(res, 400, { error: '허용되지 않은 API 경로입니다.', code: 'BAD_ROUTE' });
  const key = getKey();
  if (!key) return sendJson(res, 401, { error: 'GenRank API 키가 연결되어 있지 않습니다. 상단의 API 연결에서 키를 넣어 주세요.', code: 'NO_KEY' });
  const qs = buildUpstreamQuery(urlObj.searchParams);
  const upstreamPath = rest + (qs ? '?' + qs : '');
  // '새 측정 주 확인'(/runs)과 강제 갱신 요청(x-citationlens-refresh: 1)은 최신 상태를 바로 보고해야 하므로 5분 캐시를 건너뛴다.
  const bypassCache = rest === 'runs' || req.headers['x-citationlens-refresh'] === '1';
  const cached = responseCache.get(upstreamPath);
  if (cached && cached.expires > Date.now() && !bypassCache) {
    res.writeHead(cached.status, Object.assign({}, cached.headers, { 'x-citationlens-cache': 'HIT' }));
    res.end(cached.body);
    return;
  }
  try {
    const up = await upstreamRequest(UPSTREAM_BASE + '/' + upstreamPath, {
      headers: { Authorization: 'Bearer ' + key }, timeout: 18000
    });
    if (res.destroyed || res.writableEnded) return; // 클라이언트가 이미 시간 초과로 끊은 경우
    updateLimits(up.headers);
    const bodyStr = up.body.toString('utf8');
    const outHeaders = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'x-citationlens-cache': 'MISS'
    };
    ['x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset', 'x-quota-limit', 'x-quota-remaining',
      'x-quota-month-limit', 'x-quota-month-remaining', 'retry-after', 'x-genrank-stale', 'etag'].forEach((h) => {
      if (up.headers[h] != null) outHeaders[h] = up.headers[h];
    });
    if (up.status === 200) {
      responseCache.set(upstreamPath, {
        expires: Date.now() + CACHE_TTL_MS, status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: up.body
      });
    }
    res.writeHead(up.status, outHeaders);
    res.end(bodyStr);
  } catch (err) {
    if (res.destroyed || res.writableEnded) return;
    if (cached) {
      res.writeHead(cached.status, Object.assign({}, cached.headers, { 'x-citationlens-cache': 'STALE' }));
      res.end(cached.body);
      return;
    }
    if (err && err.code === 'TIMEOUT') {
      return sendJson(res, 504, { error: 'GenRank.com API 응답 시간 초과 (18초). 잠시 뒤 다시 시도해 주세요.', code: 'TIMEOUT' });
    }
    sendJson(res, 502, { error: 'GenRank.com API에 연결하지 못했습니다. (' + (err.code || err.message) + ')', code: 'UPSTREAM_ERROR' });
  }
}

// ── API 키 연결 ───────────────────────────────────────────────────────────
async function handleSetKey(req, res) {
  let body;
  try { body = JSON.parse(await readBody(req, 4096)); } catch (e) { return sendJson(res, 400, { ok: false, error: '잘못된 요청입니다.' }); }
  const key = String(body.key || '').trim();
  if (!/^grk_[A-Za-z0-9_\-]{8,}$/.test(key)) {
    return sendJson(res, 400, { ok: false, error: '키 형식이 올바르지 않습니다. GenRank.com에서 발급한 grk_로 시작하는 키를 넣어 주세요.', code: 'BAD_KEY' });
  }
  try {
    const up = await upstreamRequest(UPSTREAM_BASE + '/models?language=ko', {
      headers: { Authorization: 'Bearer ' + key }, timeout: 12000
    });
    updateLimits(up.headers);
    let data = {};
    try { data = JSON.parse(up.body.toString('utf8')); } catch (e) {}
    if (up.status === 200) {
      runtimeKey = key;
      responseCache.clear();
      return sendJson(res, 200, {
        ok: true, keySource: 'memory', limits: state.limits,
        models: Array.isArray(data.models) ? data.models.map((m) => m.name).filter(Boolean) : []
      });
    }
    if (up.status === 401) {
      return sendJson(res, 401, {
        ok: false,
        error: 'GenRank.com이 키를 거부했습니다. 발급받은 grk_… 키를 그대로 붙여 넣었는지 확인해 주세요. (grk_ + 64자, 한 번만 표시됩니다)',
        code: data.code || 'UNAUTHORIZED'
      });
    }
    return sendJson(res, 502, { ok: false, error: '키 확인 중 GenRank.com이 ' + up.status + '를 반환했습니다. ' + (data.error || ''), code: 'UPSTREAM' });
  } catch (err) {
    return sendJson(res, 502, { ok: false, error: 'GenRank.com에 연결하지 못했습니다. (' + (err.code || err.message) + ')', code: 'UPSTREAM_ERROR' });
  }
}
function handleDeleteKey(req, res) {
  runtimeKey = '';
  responseCache.clear();
  sendJson(res, 200, { ok: true, connected: !!getKey(), keySource: keySource(), limits: state.limits });
}

// ── 인용 링크 상태 확인 ────────────────────────────────────────────────────
function ipv4Private(ip) {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !isFinite(n))) return false;
  return p[0] === 10 || p[0] === 127 || p[0] === 0 ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) ||
    (p[0] === 169 && p[1] === 254) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
    (p[0] === 192 && p[1] === 0 && p[2] === 2) ||
    p[0] >= 224;
}
function ipPrivate(ip) {
  const s = String(ip || '').toLowerCase();
  if (s.indexOf(':') === -1) return ipv4Private(s);
  if (s === '::1' || s === '::') return true;
  const m = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (m) return ipv4Private(m[1]);
  return s.startsWith('fc') || s.startsWith('fd') || s.startsWith('fe80') || s.startsWith('ff') || s.startsWith('::ffff:7f') || s.startsWith('::ffff:10') || s.startsWith('::ffff:192.168') || s.startsWith('::ffff:169.254');
}
async function validatePublicUrl(raw) {
  let u;
  try { u = new URL(raw); } catch (e) { throw new Error('올바른 URL이 아닙니다'); }
  if (!/^https?:$/.test(u.protocol)) throw new Error('http/https 주소만 확인할 수 있습니다');
  const host = u.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.home.arpa')) {
    throw new Error('내부 주소는 확인할 수 없습니다');
  }
  const bareHost = host.replace(/^\[|\]$/g, '');
  if ((bareHost.indexOf(':') !== -1 || /^\d{1,3}(\.\d{1,3}){3}$/.test(bareHost)) && ipPrivate(bareHost)) {
    throw new Error('내부 주소는 확인할 수 없습니다');
  }
  let addrs;
  try { addrs = await dns.promises.lookup(bareHost, { all: true, verbatim: true }); } catch (e) { throw new Error('DNS 조회 실패 (' + (e.code || 'ENOTFOUND') + ')'); }
  if (!addrs || !addrs.length) throw new Error('DNS 조회 실패');
  for (const a of addrs) { if (ipPrivate(a.address)) throw new Error('내부 주소는 확인할 수 없습니다'); }
  return u;
}
function decodeEntities(s) {
  return String(s).replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, g) => {
    const k = g.toLowerCase();
    if (k === 'amp') return '&';
    if (k === 'lt') return '<';
    if (k === 'gt') return '>';
    if (k === 'quot') return '"';
    if (k === 'apos' || k === '#39') return "'";
    if (k === 'nbsp') return ' ';
    if (k.charAt(0) === '#') {
      const n = k.charAt(1) === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      if (isFinite(n) && n > 0 && n < 0x110000) { try { return String.fromCodePoint(n); } catch (e) { return m; } }
    }
    return m;
  });
}
function decodePage(buf, contentType) {
  let enc = 'utf-8';
  const m = /charset\s*=\s*["']?([\w\-]+)/i.exec(contentType || '');
  if (m) enc = m[1];
  else {
    const mm = /<meta[^>]+charset\s*=\s*["']?([\w\-]+)/i.exec(buf.slice(0, 4096).toString('latin1'));
    if (mm) enc = mm[1];
  }
  enc = String(enc).toLowerCase().trim();
  if (enc === 'euc-kr' || enc === 'ks_c_5601-1987' || enc === 'cp949' || enc === 'ms949') enc = 'euc-kr';
  try { return new TextDecoder(enc, { fatal: false }).decode(buf); } catch (e) { return buf.toString('utf8'); }
}
function parseTitle(buf, contentType) {
  try {
    const html = decodePage(buf, contentType);
    const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    if (!m) return '';
    return decodeEntities(m[1].replace(/\s+/g, ' ').trim()).slice(0, 220);
  } catch (e) { return ''; }
}
function fetchPage(u, redirectsLeft) {
  return new Promise((resolve) => {
    let settled = false;
    const started = Date.now();
    function finish(obj) { if (settled) return; settled = true; resolve(Object.assign({ url: u.href, finalUrl: u.href, status: 0, ok: false, title: '', ms: Date.now() - started }, obj)); }
    let lib;
    try { lib = u.protocol === 'https:' ? https : http; } catch (e) { return finish({ error: '지원하지 않는 주소' }); }
    let req;
    try {
      req = lib.request({
        protocol: u.protocol, hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search, method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; CitationLens/1.0; link check)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8'
        }
      }, (res) => {
        const status = res.statusCode || 0;
        if ([301, 302, 303, 307, 308].indexOf(status) !== -1 && res.headers.location && redirectsLeft > 0) {
          res.resume();
          let next;
          try { next = new URL(res.headers.location, u); } catch (e) { return finish({ status, error: '잘못된 리다이렉트' }); }
          validatePublicUrl(next.href).then((nu) => fetchPage(nu, redirectsLeft - 1)).then((r) => finish({ status: r.status, ok: r.ok, finalUrl: r.finalUrl, title: r.title, error: r.error })).catch((e) => finish({ status, error: e.message }));
          return;
        }
        const chunks = []; let size = 0; let ended = false;
        function complete() {
          if (ended) return; ended = true;
          const buf = Buffer.concat(chunks);
          finish({ status, ok: status >= 200 && status < 400, finalUrl: u.href, title: parseTitle(buf, res.headers['content-type'] || '') });
        }
        res.on('data', (c) => {
          if (ended) return;
          size += c.length; chunks.push(c);
          if (size >= 65536) { try { res.destroy(); } catch (e) {} complete(); }
        });
        res.on('end', complete);
        res.on('error', () => { if (!ended) finish({ status, error: '응답 스트림 오류' }); });
      });
    } catch (e) { return finish({ error: e.message || '요청 실패' }); }
    req.setTimeout(5000, () => { try { req.destroy(new Error('timeout')); } catch (e) {} });
    req.on('error', (err) => {
      const msg = (err.code === 'ETIMEDOUT' || /timeout/i.test(err.message || '')) ? '시간 초과 (5초)' :
        (err.code === 'ENOTFOUND' ? '도메인을 찾을 수 없음' : (err.code === 'ECONNREFUSED' ? '연결 거부' : (err.code === 'ECONNRESET' ? '연결이 끊김' : (err.code || err.message || '요청 실패'))));
      finish({ error: msg });
    });
    req.end();
  });
}
async function handleLinkCheck(req, res) {
  let body;
  try { body = JSON.parse(await readBody(req, 48 * 1024)); } catch (e) { return sendJson(res, 400, { ok: false, error: '잘못된 요청입니다.' }); }
  const urls = Array.isArray(body.urls) ? body.urls.filter((u) => typeof u === 'string' && u.length < 2000).slice(0, 12) : [];
  if (!urls.length) return sendJson(res, 400, { ok: false, error: '확인할 url이 없습니다.' });
  const results = new Array(urls.length);
  let next = 0;
  async function worker() {
    while (next < urls.length) {
      const i = next++;
      const raw = urls[i];
      try {
        const u = await validatePublicUrl(raw);
        const r = await fetchPage(u, 3);
        results[i] = { url: raw, finalUrl: r.finalUrl, status: r.status, ok: !!r.ok, title: r.title || '', ms: r.ms || 0, error: r.error || null };
      } catch (e) {
        results[i] = { url: raw, finalUrl: raw, status: 0, ok: false, title: '', ms: 0, error: (e && e.message) || '주소 확인 실패' };
      }
    }
  }
  const workers = [];
  for (let w = 0; w < Math.min(4, urls.length); w++) workers.push(worker());
  await Promise.all(workers);
  sendJson(res, 200, { ok: true, results: results });
}

// ── 인용 원문 구조 실측 (JSON-LD · <table> · canonical · meta description) ─────
const auditCache = new Map(); // url -> { expires, data }
const AUDIT_CACHE_TTL_MS = 10 * 60 * 1000;
function emptyAuditStructure() {
  return { jsonLdCount: 0, jsonLdTypes: [], hasFaqPage: false, hasArticle: false, hasTable: false, tableCount: 0, hasCanonical: false, canonical: '', hasMetaDescription: false, metaDescriptionLength: 0, hasOgTitle: false, h1: '', questionHeadings: 0, textLength: 0, sponsored: false, sponsorHits: [], sponsorLabels: [], sponsorSnippet: '', year: null, yearSource: null, isIframeShell: false, textSample: '' };
}
function fetchAuditPage(u, redirectsLeft) {
  return new Promise((resolve) => {
    let settled = false;
    const started = Date.now();
    function finish(obj) { if (settled) return; settled = true; resolve(Object.assign({ url: u.href, finalUrl: u.href, status: 0, ok: false, title: '', ms: Date.now() - started, error: null }, emptyAuditStructure(), obj)); }
    let lib;
    try { lib = u.protocol === 'https:' ? https : http; } catch (e) { return finish({ error: '지원하지 않는 주소' }); }
    let req;
    try {
      req = lib.request({
        protocol: u.protocol, hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search, method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; CitationLens/1.0; source structure audit)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8'
        }
      }, (res) => {
        const status = res.statusCode || 0;
        if ([301, 302, 303, 307, 308].indexOf(status) !== -1 && res.headers.location && redirectsLeft > 0) {
          res.resume();
          let next;
          try { next = new URL(res.headers.location, u); } catch (e) { return finish({ status, error: '잘못된 리다이렉트' }); }
          validatePublicUrl(next.href).then((nu) => fetchAuditPage(nu, redirectsLeft - 1)).then((r) => finish(r)).catch((e) => finish({ status, error: e.message }));
          return;
        }
        const chunks = []; let size = 0; let ended = false;
        function complete() {
          if (ended) return; ended = true;
          const buf = Buffer.concat(chunks);
          const contentType = res.headers['content-type'] || '';
          const html = decodePage(buf, contentType);
          let struct = null;
          try { struct = Core.parsePageStructure(html); } catch (e) { struct = emptyAuditStructure(); }
          finish(Object.assign({}, struct, {
            status, ok: status >= 200 && status < 400, finalUrl: u.href,
            title: parseTitle(buf, contentType), error: null
          }));
        }
        res.on('data', (c) => {
          if (ended) return;
          size += c.length; chunks.push(c);
          if (size >= 131072) { try { res.destroy(); } catch (e) {} complete(); }
        });
        res.on('end', complete);
        res.on('error', () => { if (!ended) finish({ status, error: '응답 스트림 오류' }); });
      });
    } catch (e) { return finish({ error: e.message || '요청 실패' }); }
    req.setTimeout(5000, () => { try { req.destroy(new Error('timeout')); } catch (e) {} });
    req.on('error', (err) => {
      const msg = (err.code === 'ETIMEDOUT' || /timeout/i.test(err.message || '')) ? '시간 초과 (5초)' :
        (err.code === 'ENOTFOUND' ? '도메인을 찾을 수 없음' : (err.code === 'ECONNREFUSED' ? '연결 거부' : (err.code === 'ECONNRESET' ? '연결이 끊김' : (err.code || err.message || '요청 실패'))));
      finish({ error: msg });
    });
    req.end();
  });
}
async function handleSourceAudit(req, res) {
  let body;
  try { body = JSON.parse(await readBody(req, 32 * 1024)); } catch (e) { return sendJson(res, 400, { ok: false, error: '잘못된 요청입니다.', code: 'BAD_REQUEST' }); }
  const urls = Array.isArray(body.urls) ? body.urls.filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u) && u.length < 2000).slice(0, 8) : [];
  if (!urls.length) return sendJson(res, 400, { ok: false, error: '실측할 url이 없습니다.', code: 'NO_URLS' });
  const results = new Array(urls.length);
  let next = 0;
  async function worker() {
    while (next < urls.length) {
      const i = next++;
      const raw = urls[i];
      const cached = auditCache.get(raw);
      if (cached && cached.expires > Date.now()) { results[i] = cached.data; continue; }
      try {
        // 네이버 블로그 PC 주소는 <frame id="mainFrame"> 껍데기만 오므로 SSRF 검사 뒤 모바일 주소로 바꿔 조회한다.
        const fetchTarget = naverMobileUrl(raw);
        const u = await validatePublicUrl(fetchTarget);
        const r = await fetchAuditPage(u, 3);
        const flags = Core.auditFlags(r, 2026);
        const data = {
          url: raw, finalUrl: r.finalUrl, fetchUrl: fetchTarget, status: r.status, ok: !!r.ok, title: r.title || '', error: r.error || null, ms: r.ms || 0,
          jsonLdCount: r.jsonLdCount || 0, jsonLdTypes: r.jsonLdTypes || [], hasFaqPage: !!r.hasFaqPage, hasArticle: !!r.hasArticle,
          hasTable: !!r.hasTable, tableCount: r.tableCount || 0, hasCanonical: !!r.hasCanonical, canonical: r.canonical || '',
          hasMetaDescription: !!r.hasMetaDescription, metaDescriptionLength: r.metaDescriptionLength || 0, hasOgTitle: !!r.hasOgTitle,
          h1: r.h1 || '', questionHeadings: r.questionHeadings || 0, textLength: r.textLength || 0,
          sponsored: !!r.sponsored, sponsorHits: r.sponsorHits || [], sponsorLabels: r.sponsorLabels || [], sponsorSnippet: r.sponsorSnippet || '',
          year: r.year || null, yearSource: r.yearSource || null, isIframeShell: !!r.isIframeShell, textSample: r.textSample || '',
          readable: flags.readable, blockedReason: flags.blockedReason, deleted: flags.deleted, ageYears: flags.ageYears, old: flags.old
        };
        results[i] = data;
        if (data.ok && data.readable) auditCache.set(raw, { expires: Date.now() + AUDIT_CACHE_TTL_MS, data: data });
      } catch (e) {
        results[i] = Object.assign({ url: raw, finalUrl: raw, status: 0, ok: false, title: '', ms: 0, error: (e && e.message) || '주소 확인 실패', blockedReason: 'FETCH_ERROR', readable: false }, emptyAuditStructure());
      }
    }
  }
  const workers = [];
  for (let w = 0; w < Math.min(4, urls.length); w++) workers.push(worker());
  await Promise.all(workers);
  sendJson(res, 200, { ok: true, auditedAt: new Date().toISOString(), results: results });
}
function naverMobileUrl(raw) {
  try {
    const u = new URL(raw);
    if (/(^|\.)blog\.naver\.com$/i.test(u.hostname) && !/^m\./i.test(u.hostname)) {
      const mm = u.pathname.match(/^\/([^\/]+)\/(\d+)/);
      if (mm) return 'https://m.blog.naver.com/' + mm[1] + '/' + mm[2];
      return 'https://m.blog.naver.com' + u.pathname;
    }
  } catch (e) {}
  return raw;
}

// ── SSR · 메타 주입 ────────────────────────────────────────────────────────
function originOf(req) {
  const proto = (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || (req.socket.encrypted ? 'https' : 'http');
  const host = req.headers['x-forwarded-host'] || req.headers.host || ('localhost:' + PORT);
  return proto + '://' + host;
}
const TEMPLATE_PATH = path.join(ROOT, 'index.html');
let templateCache = null;
function getTemplate() {
  if (templateCache) return templateCache;
  templateCache = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  return templateCache;
}
function injectPage(html, m) {
  const esc = escapeHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(m.title) + '</title>');
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*">/, '<meta name="description" content="' + esc(m.desc) + '">');
  html = html.replace(/<meta\s+property="og:title"\s+content="[^"]*">/, '<meta property="og:title" content="' + esc(m.title) + '">');
  html = html.replace(/<meta\s+property="og:description"\s+content="[^"]*">/, '<meta property="og:description" content="' + esc(m.desc) + '">');
  html = html.replace(/<meta\s+property="og:url"\s+content="[^"]*">/, '<meta property="og:url" content="' + esc(m.url) + '">');
  html = html.replace(/<meta\s+property="og:image"\s+content="[^"]*">/, '<meta property="og:image" content="' + esc(m.image) + '">');
  html = html.replace(/<meta\s+name="twitter:title"\s+content="[^"]*">/, '<meta name="twitter:title" content="' + esc(m.title) + '">');
  html = html.replace(/<meta\s+name="twitter:description"\s+content="[^"]*">/, '<meta name="twitter:description" content="' + esc(m.desc) + '">');
  html = html.replace(/<meta\s+name="twitter:image"\s+content="[^"]*">/, '<meta name="twitter:image" content="' + esc(m.image) + '">');
  if (m.ogAlt) html = html.replace(/<meta\s+property="og:image:alt"\s+content="[^"]*">/, '<meta property="og:image:alt" content="' + esc(m.ogAlt) + '">');
  html = html.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + esc(m.url) + '">');
  if (m.baseHref) html = html.replace('<head>', '<head>\n<base href="/">');
  // 질문별 공유 카드 절대 URL을 <head> ItemList JSON-LD에 항상 노출 (질문이 바뀌어도 og:image 3개는 유지)
  html = html.replace(/<script type="application\/ld\+json" id="itemlist-jsonld">[\s\S]*?<\/script>/, itemListScript());
  if (m.ssrHtml != null) html = html.replace('<!--SSR_CONTENT-->', m.ssrHtml);
  return html;
}
const OG_ORIGIN = 'https://citation-lens.onrender.com';
function itemListScript() {
  const esc = escapeHtml;
  const slugs = (DEMO.order || []).slice(0, 3);
  const list = {
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: '협찬 빼고 보세요 — AI 추천 출처 실측 질문 3',
    itemListElement: slugs.map((slug, i) => {
      const q = DEMO.questions[slug] && DEMO.questions[slug].question || {};
      return {
        '@type': 'ListItem', position: i + 1,
        name: q.text || slug,
        url: OG_ORIGIN + '/q/' + slug,
        image: OG_ORIGIN + '/og/' + slug + '.svg',
        description: (q.categoryNames && q.categoryNames[0] ? q.categoryNames[0] + ' · ' : '') + '측정 주 2026-12-20 · AI 추천 인용 원문 실측'
      };
    })
  };
  return '<script type="application/ld+json" id="itemlist-jsonld">' + JSON.stringify(list) + '</script>';
}
const DEFAULT_TITLE = '협찬 빼고 보세요 — AI 추천 출처 속 대가성 협찬·제휴 링크 실측 필터';
const DEFAULT_DESC = 'AI 추천에 달린 출처 원문을 서버가 직접 열어 공정위 협찬 문구·제휴 링크·2년 넘은 옛날 글을 걸러냅니다. GenRank.com 공개 데이터 기반.';

function demoAuditFor(report, slug) {
  const a = DEMO.audits && DEMO.audits[slug];
  if (!a || !Array.isArray(a.results)) return null;
  const summary = Core.summarizeAudit(report, a.results, { auditedAt: a.auditedAt || null });
  return { status: 'ok', source: 'snapshot', summary: summary, results: a.results, auditedAt: a.auditedAt || null, fetchedAt: null };
}

// ── 질문별 동적 공유 이미지 GET /og/{slug}.svg (1200×630 · image/svg+xml) ────────
function wrapSvgText(text, maxChars, maxLines) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return [''];
  const rawWords = s.split(' ');
  const words = [];
  for (let i = 0; i < rawWords.length; i++) {
    if (rawWords[i] === '·' && i + 1 < rawWords.length) { words.push('· ' + rawWords[++i]); continue; }
    if (rawWords[i].startsWith('·') && rawWords[i].length === 1) continue;
    words.push(rawWords[i]);
  }
  const lines = []; let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  const out = [];
  for (const ln of lines) {
    if (ln.length <= maxChars) { out.push(ln); continue; }
    for (let i = 0; i < ln.length; i += maxChars) out.push(ln.slice(i, i + maxChars));
  }
  if (out.length > maxLines) {
    const cut = out.slice(0, maxLines);
    cut[maxLines - 1] = cut[maxLines - 1].slice(0, Math.max(1, maxChars - 1)) + '…';
    return cut;
  }
  return out;
}
function ogCardModel(slug) {
  const raw = DEMO.questions[slug];
  if (!raw) {
    return {
      slug: slug, generic: true,
      title: '협찬 빼고 보세요',
      weekLine: 'GenRank.com 공개 데이터 · AI 추천 인용 원문 실측',
      sponsorLine: 'AI 추천 링크 중 몇 개가 돈 받은 협찬 글일까? — 공정위 문구·제휴 링크·2년 넘은 글을 실제로 열어 걸러냅니다',
      badgeTop: '실측', badgeMain: '—'
    };
  }
  const report = Core.analyze(raw, { source: 'demo', baseline: DEMO.baseline });
  const aud = demoAuditFor(report, slug);
  const s = aud && aud.results ? Core.summarizeSponsor(report, aud.results, { currentYear: 2026 }) : null;
  let sponsorLine, badgeMain;
  if (s && s.readable > 0) {
    sponsorLine = '열어 본 원문 ' + s.readable + '곳 중 ' + s.sponsored + '곳(' + (Math.round(s.sponsorPct * 1000) / 10) + '%)에서 협찬·제휴 표기 · 깨끗한 원문 ' + s.clean + '곳 · 2년 넘은 글 ' + s.old + '/' + s.yearKnown + '곳';
    badgeMain = (Math.round(s.sponsorPct * 1000) / 10) + '%';
  } else {
    sponsorLine = '원문 실측 결과를 불러오는 중입니다';
    badgeMain = '—';
  }
  return {
    slug: slug, generic: false,
    title: report.question.text,
    weekLine: '2026-52주 · 측정 주 2026-12-20 · 방법론 ' + (report.methodology || 'v7.2'),
    sponsorLine: sponsorLine, badgeTop: '협찬·제휴 표기', badgeMain: badgeMain
  };
}
function ogCardSvg(slug) {
  const d = ogCardModel(slug);
  const esc = escapeHtml;
  const SERIF = "'Noto Serif CJK KR', 'Nanum Myeongjo', Georgia, serif";
  const MONO = "'Noto Sans Mono CJK KR', 'D2Coding', Consolas, monospace";
  const tLines = wrapSvgText(d.title, 19, 3);
  const titleSvg = tLines.map((ln, i) => '<text x="72" y="' + (208 + i * 60) + '" font-family="' + SERIF + '" font-size="54" font-weight="700" fill="#191C1D">' + esc(ln) + '</text>').join('');
  const weekY = Math.min(208 + tLines.length * 60 + 4, 400);
  const oLines = wrapSvgText(d.sponsorLine, 42, 2);
  const oppSvg = oLines.map((ln, i) => '<text x="96" y="' + (474 + i * 38) + '" font-family="' + SERIF + '" font-size="27" font-weight="700" fill="#191C1D">' + esc(ln) + '</text>').join('');
  const badgeSvg = '<rect x="880" y="36" width="248" height="104" fill="#191C1D"/>' +
      '<text x="1004" y="66" text-anchor="middle" font-family="' + MONO + '" font-size="15" letter-spacing="1" fill="#F2EEE5">' + esc(d.badgeTop) + '</text>' +
      '<text x="1004" y="122" text-anchor="middle" font-family="' + SERIF + '" font-size="46" font-weight="700" fill="#F08A62">' + esc(String(d.badgeMain)) + '</text>';
  const aria = esc((d.generic ? d.title : d.title + ' — ' + d.sponsorLine));
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="' + aria + '">' +
    '<rect width="1200" height="630" fill="#F2EEE5"/>' +
    '<rect width="1200" height="10" fill="#C94A26"/>' +
    '<rect x="72" y="44" width="20" height="20" fill="#C94A26"/>' +
    '<text x="104" y="62" font-family="' + MONO + '" font-size="21" letter-spacing="2" fill="#9C3517">협찬 빼고 보세요 · AI 추천 출처 실측 필터</text>' +
    badgeSvg +
    titleSvg +
    '<text x="72" y="' + weekY + '" font-family="' + MONO + '" font-size="23" fill="#6D6759">' + esc(d.weekLine) + '</text>' +
    '<rect x="72" y="412" width="1056" height="120" fill="#FAF7F1" stroke="#191C1D" stroke-width="2"/>' +
    '<text x="96" y="445" font-family="' + MONO + '" font-size="18" letter-spacing="1.5" fill="#9C3517">실측 사실 · GenRank.com</text>' +
    oppSvg +
    '<text x="1128" y="445" text-anchor="end" font-family="' + MONO + '" font-size="18" fill="#6D6759">' + (d.generic ? 'GenRank.com 공개 데이터' : '출처: GenRank.com · citation-lens.onrender.com') + '</text>' +
    '<line x1="72" y1="552" x2="1128" y2="552" stroke="#CFC6B5" stroke-width="2"/>' +
    '<text x="72" y="594" font-family="' + MONO + '" font-size="19" fill="#34393B">https://citation-lens.onrender.com/q/' + esc(slug) + '</text>' +
  '</svg>';
}
// ── 첫 HTML SSR용 실응답 질문 (키가 있으면 서버가 직접 GenRank API를 호출해 첫 HTML에 넣는다) ──
let ssrFeaturedCache = { at: 0, featured: null, auditSummaries: null };
async function getSsrFeatured() {
  const key = getKey();
  if (!key) return null;
  if (ssrFeaturedCache.featured && (Date.now() - ssrFeaturedCache.at) < 120000) return ssrFeaturedCache;
  const slugs = DEMO.order.slice(0, 3);
  try {
    const raws = await Promise.all(slugs.map(async (slug) => {
      const upPath = 'questions/' + encodeURIComponent(slug) + '/results?language=ko';
      const up = await upstreamRequest(UPSTREAM_BASE + '/' + upPath, { headers: { Authorization: 'Bearer ' + key }, timeout: 4000 });
      if (up.status !== 200) return null;
      try { return JSON.parse(up.body.toString('utf8')); } catch (e) { return null; }
    }));
    const items = [], auditSummaries = {};
    raws.forEach((raw, i) => {
      if (!raw || !raw.question) return;
      const slug = slugs[i];
      const demoRaw = DEMO.questions[slug];
      const dq = demoRaw && demoRaw.question;
      if (dq) {
        if (!Array.isArray(raw.question.categoryNames) || !raw.question.categoryNames.length) raw.question.categoryNames = dq.categoryNames || [];
        if (!raw.question.url) raw.question.url = dq.url;
        if (!raw.question.categoryUrl && !raw.question.category_url) raw.question.category_url = dq.category_url || '';
      }
      const rep = Core.analyze(raw, { source: 'live', baseline: DEMO.baseline });
      const curWeek = rep.weekStart || (raw.meta && raw.meta.week_start) || '';
      const ps = DEMO.prevSnapshots && DEMO.prevSnapshots[slug];
      if (ps && curWeek && ps.weekStart === Core.addDaysISO(curWeek, -7)) rep.prevSnapshot = ps;
      items.push(rep);
      const da = DEMO.audits && DEMO.audits[slug];
      if (da && Array.isArray(da.results)) auditSummaries[slug] = Core.summarizeAudit(rep, da.results, { auditedAt: da.auditedAt || null });
    });
    if (!items.length) return null;
    const featured = { status: 'ok', items: items, error: null, weekStart: items[0].weekStart || null };
    ssrFeaturedCache = { at: Date.now(), featured: featured, auditSummaries: auditSummaries };
    return ssrFeaturedCache;
  } catch (e) {
    return ssrFeaturedCache.featured ? ssrFeaturedCache : null;
  }
}
async function renderLandingPage(req) {
  const origin = originOf(req);
  const opts = { connected: !!getKey(), saved: [] };
  if (getKey()) {
    const f = await getSsrFeatured();
    if (f && f.featured) { opts.featured = f.featured; opts.auditSummaries = f.auditSummaries || {}; }
  }
  const html = Core.renderLanding(DEMO, opts);
  const firstSlug = (DEMO.order && DEMO.order[0]) || '';
  return injectPage(getTemplate(), {
    title: DEFAULT_TITLE, desc: DEFAULT_DESC, url: origin + '/', image: origin + '/og/' + firstSlug + '.svg',
    ogAlt: '협찬 빼고 보세요 — AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?', ssrHtml: html
  });
}

// ── /states — 빈 결과 · 느린 응답 · 오류 화면 미리보기 (실제 앱과 같은 클래스·문구) ──
function utilShell(title, desc, body) {
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + escapeHtml(title) + '</title>' +
    '<meta name="description" content="' + escapeHtml(desc) + '"><link rel="stylesheet" href="/style.css">' +
    '<style>.util-page{max-width:1060px;margin:0 auto;padding:26px 22px 64px}.util-back{font-family:var(--mono);font-size:12px}.util-h{font-family:var(--serif);font-size:clamp(1.6rem,3.4vw,2.3rem);margin:16px 0 6px}.util-lede{color:var(--ink-2);font-size:14px;line-height:1.7;max-width:760px}.util-block{border:1px solid var(--ink);background:var(--paper-3);padding:16px 18px;margin-top:16px}.util-k{font-family:var(--mono);font-size:11px;letter-spacing:.07em;color:var(--accent-dark)}.util-where{font-family:var(--mono);font-size:11px;color:var(--muted);margin:4px 0 10px}.util-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.util-swatch{border:1px solid var(--ink);min-height:74px;display:flex;flex-direction:column;justify-content:flex-end;padding:6px;font-family:var(--mono);font-size:10.5px}.util-table{width:100%;border-collapse:collapse;font-size:12.5px;line-height:1.6}.util-table th,.util-table td{border-bottom:1px solid var(--rule);padding:7px 6px;text-align:left;vertical-align:top}.util-spec{border:1px solid var(--rule);padding:10px 12px;margin-top:8px}.util-bar{height:8px;background:var(--accent)}@media(max-width:640px){.util-page{padding:18px 14px 48px}.util-block{padding:12px}}</style>' +
    '</head><body><div class="util-page"><p><a class="util-back" href="/">← 협찬 빼고 보세요 첫 화면으로</a></p>' + body + '</div></body></html>';
}
function statePanel(code, title, msg, retryLabel) {
  return '<div class="error-state lr-error" data-error-code="' + escapeHtml(code) + '" role="alert">' +
    '<p class="error-title">' + escapeHtml(title) + '</p>' +
    '<p class="error-msg">' + escapeHtml(msg) + '</p>' +
    '<div class="lr-actions"><a class="btn btn-primary btn-sm" href="/">' + escapeHtml(retryLabel || '다시 시도') + '</a></div>' +
  '</div>';
}
function renderStatesPage() {
  const blocks = [];
  function block(id, kicker, where, inner) {
    blocks.push('<section class="util-block" data-state-demo="' + id + '"><span class="util-k">' + escapeHtml(kicker) + '</span><p class="util-where">' + escapeHtml(where) + '</p>' + inner + '</section>');
  }
  block('slow', '1. 느린 응답 — 로딩 10초 초과 안내', '보고서 로딩 · app.js slowHint() → .loading-slow (setTimeout 10000ms) · 실제 앱과 같은 문구',
    '<p class="loading-line">GenRank.com API에서 질문 결과를 불러오는 중…</p>' +
    '<p class="loading-slow" data-slow-hint>10초 넘게 걸리고 있습니다. Render 무료 서버가 절전에서 깨는 중이면 첫 요청이 최대 50초 걸릴 수 있습니다. 이 화면은 그대로 두면 응답이 오는 대로 보고서를 그립니다.</p>');
  block('empty', '2. 빈 결과 — EMPTY', 'app.js ERROR_STATES.EMPTY · errorPanelHtml() → data-error-code="EMPTY"',
    statePanel('EMPTY', '빈 결과', '빈 결과 — GenRank API가 빈 결과를 돌려줬습니다. 잠시 뒤 다시 시도해 주세요.', '다시 시도'));
  block('timeout', '3. 느린 응답 — 응답 시간 초과 (TIMEOUT)', 'AbortController 15초 초과 · 서버 업스트림 18초 초과 → HTTP 504 TIMEOUT',
    statePanel('TIMEOUT', '응답 시간 초과', '응답 시간 초과 — 응답이 정해진 시간(15초) 안에 오지 않았습니다. Render 무료 서버가 절전에서 깨는 중이면 첫 요청이 최대 50초 걸릴 수 있습니다. 잠시 뒤 다시 시도해 주세요.', '다시 시도'));
  block('rate', '4. API 오류 — 요청 한도 초과 (429 RATE_LIMITED)', 'Retry-After 초를 읽어 안내 · errorPanelHtml()',
    statePanel('RATE_LIMITED', '요청 한도 초과 (429)', '이번 분 요청 한도를 넘었습니다. 7초 뒤에 다시 시도해 주세요.', '다시 시도'));
  block('upstream', '5. API 오류 — GenRank.com 연결 오류 (502 UPSTREAM_ERROR)', '서버 프록시가 업스트림 연결 실패 시 502 · errorPanelHtml()',
    statePanel('UPSTREAM_ERROR', '요청 실패 — GenRank.com 연결 오류 (502)', '요청 실패 — GenRank.com API에 연결하지 못했습니다(502). 서버가 잠시 과부하이거나 네트워크가 끊겼을 수 있습니다. 잠시 뒤 다시 시도해 주세요.', '다시 시도'));
  block('unavailable', '6. API 오류 — 인덱스 응답 없음 (503 UNAVAILABLE)', 'GenRank 인덱스 일시 응답 불가 · 503',
    statePanel('UNAVAILABLE', '요청 실패 — 인덱스 응답 없음 (503)', '요청 실패 — GenRank 인덱스가 지금 응답하지 않습니다(503). 잠시 뒤 다시 시도해 주세요.', '다시 시도'));
  block('search-empty', '7. 빈 결과 — 검색 0건 (.lr-empty)', '첫 화면 GenRank.com 카테고리 검색 · app.js runLiveSearch()',
    '<p class="lr-empty">GenRank.com 인덱스에서 ‘없는단어’와 맞는 카테고리를 찾지 못했습니다. 다른 단어로 검색해 보세요. (예: 치과, 임플란트, 스토어, 은행)</p>' +
    '<div class="lr-actions"><a class="btn btn-ghost btn-sm" href="/">같은 단어로 다시 검색</a><a class="btn btn-ghost btn-sm" href="/">검색어 지우기</a></div>');
  block('audit-failed', '8. 원문 실측 실패 (AUDIT_FAILED)', 'POST /api/source-audit 실패 시 질문 페이지 원문 실측 패널 — GenRank 인용 빈틈은 그대로 표시',
    '<div class="audit-panel" data-audit-panel data-audit-status="error"><p class="audit-summary is-error" data-error-code="AUDIT_FAILED"><b>원문 실측 실패</b> — 원문을 불러오지 못했습니다</p><div class="audit-actions"><a class="btn btn-ghost btn-sm" href="/">원문 다시 실측</a><span class="audit-hint">GenRank 인용 데이터만으로 계산한 빈틈은 아래에 그대로 표시합니다.</span></div></div>');
  block('blocked-403', '9. 원문 차단 — BLOCKED_403 (사이트 차단·iframe·404)', '원문 1곳 실측 결과 status 403/429/iframe/404 → 분모(열어 본 원문)에서 제외하고 blockedReason으로 표시',
    '<div class="q-panel" data-q-panel data-slug="blocked-demo"><ol class="src-list"><li class="src-row is-blocked" data-src-row data-sponsored="0" data-readable="0" data-status="403" data-blocked="BLOCKED_403"><div class="src-head"><span class="src-state is-blocked">사이트 차단(403)</span><span class="src-title">blocked.example.com</span></div><p class="src-meta"><span class="src-host">blocked.example.com</span> · <span class="src-year is-miss">발행 연도 미확인</span></p></li></ol>' +
    '<p class="blocked-note" data-blocked-note data-error-code="BLOCKED_403"><b>BLOCKED_403</b> — 본문 확인 제한 1곳: blocked.example.com (사이트 차단(403)) — 분모(열어 본 원문)에서 제외했습니다.</p></div>');
  const body = '<h1 class="util-h">상태 화면 미리보기 — 빈 결과 · 느린 응답 · API 오류 · 원문 차단</h1>' +
    '<p class="util-lede">실제 앱(<code>app.js</code> <code>ERROR_STATES</code> · <code>errorPanelHtml()</code> · <code>slowHint()</code>)이 이 상황에서 그리는 것과 같은 클래스·문구를 그대로 렌더링한 페이지입니다. 각 오류 박스에는 <code>data-error-code</code>가 붙고 <b>다시 시도</b> 버튼이 있습니다(이 미리보기에서는 첫 화면으로 이동). 실제 앱에서는 같은 요청을 다시 보냅니다. <a href="/">첫 화면으로</a></p>' + blocks.join('');
  return utilShell('상태 화면 미리보기 — 협찬 빼고 보세요', '빈 결과·느린 응답·API 오류·원문 차단(BLOCKED_403) 상태를 실제 앱과 같은 클래스로 보여 주는 미리보기 페이지', body);
}

// ── /design — 디자인 사양 (에디토리얼 포렌식 인쇄물) ──
function renderDesignPage() {
  const tokens = [
    ['--paper', '#F2EEE5', '배경 (인쇄 용지)', '#191C1D'], ['--paper-2', '#E9E3D5', '보조 면', '#191C1D'], ['--paper-3', '#FAF7F1', '카드·안내면', '#191C1D'],
    ['--ink', '#191C1D', '본문 잉크 · 대비 14.80:1', '#F2EEE5'], ['--ink-2', '#34393B', '보조 텍스트 · 10.11:1', '#F2EEE5'], ['--muted', '#6D6759', '캡션 · 4.86:1', '#F2EEE5'],
    ['--accent', '#C94A26', '주홍 강조', '#F2EEE5'], ['--accent-dark', '#9C3517', '주홍 텍스트 · 6.18:1', '#F2EEE5'], ['--accent-light', '#F08A62', '어두운 면 강조 · 6.95:1', '#191C1D'], ['--rule', '#CFC6B5', '가는 구분선', '#191C1D']
  ];
  const sw = '<div class="util-grid">' + tokens.map(t => '<div class="util-swatch" style="background:' + t[1] + ';color:' + t[3] + '"><b>' + escapeHtml(t[0]) + '</b><span>' + escapeHtml(t[1]) + ' · ' + escapeHtml(t[2]) + '</span></div>').join('') + '</div>';
  const checks = [
    ['보라·파랑 그라데이션', '0건', 'style.css에 gradient 0건 (빈 막대도 점선 테두리로 대체)'],
    ['이모지 아이콘', '0개', 'UI 표식은 텍스트 문자(↗ → ▲ ▼ ✓)와 CSS 도형(.mk, .mixseg)만 사용'],
    ['한쪽에 색 띠를 두른 카드', '0건', 'v1.5에서 border-left 강조 띠를 모두 위쪽 굵은 괘선(border-top)으로 변경'],
    ['비슷비슷한 카드·숫자 상자 격자', '0건', '첫 화면은 질문 목록(행) · 보고서는 번호 매긴 섹션(01~09)의 인쇄 보고서 흐름'],
    ['빛나는 유리 상자(blur·glow)', '0건', 'backdrop-filter·filter 0건, box-shadow 3건(인셋 구분선·포커스 링·다이얼로그 오프셋 그림자뿐)'],
    ['웹폰트 요청', '0건', '시스템 폰트 스택만 사용 (Noto Serif CJK KR / Pretendard / Noto Sans Mono CJK KR 등)'],
    ['둥근 모서리 남발', '0건(칩 제외)', 'border-radius는 2px 이하 또는 원형 도트·검색어 칩(999px)뿐']
  ];
  const checkTable = '<table class="util-table"><thead><tr><th>흔한 AI 디자인 패턴</th><th>이 서비스</th><th>근거 (style.css · lens-core.js)</th></tr></thead><tbody>' + checks.map(c => '<tr><td>' + escapeHtml(c[0]) + '</td><td><b>' + escapeHtml(c[1]) + '</b></td><td>' + escapeHtml(c[2]) + '</td></tr>').join('') + '</tbody></table>';
  const bp = '<table class="util-table"><thead><tr><th>브레이크포인트</th><th>실제 전환 (style.css @media)</th></tr></thead><tbody>' +
    '<tr><td>1280px 데스크톱</td><td>본문 최대 1180px · 히어로 2열(minmax(0,1.55fr) / minmax(250px,.72fr)) · 질문 행 4열 그리드</td></tr>' +
    '<tr><td>≤1020px</td><td>히어로 1열 · 처방·gap 카드 1열 · .week-note max-width 540px</td></tr>' +
    '<tr><td>≤760px</td><td>검색창 세로 스택 · 질문 행 3열(번호·본문·→) · mixbar 숨김 · 버튼 가로 배치</td></tr>' +
    '<tr><td>≤640px (390×844)</td><td>처방·다음 행동 카드 1단 · 터치 최소 높이(버튼 40px·칩 32px) · ev-list 1열</td></tr>' +
    '<tr><td>≤420px</td><td>h1 2.05rem · 브랜드명 15.5px · 대조표 보조 라벨 숨김</td></tr>' +
    '</tbody></table>';
  const body = '<h1 class="util-h">디자인 사양 — 에디토리얼 포렌식 인쇄물 (Editorial Forensic Print)</h1>' +
    '<p class="util-lede"><b>협찬 빼고 보세요</b>의 화면은 생성형 AI 기본 템플릿(보라 그라데이션·유리 상자·이모지·균일 카드 격자)을 쓰지 않고, <b>인쇄 보고서·법정 서류</b>의 문법으로 설계했습니다: 용지색 바탕 #F2EEE5, 잉크 #191C1D, 주홍 #C94A26, 세리프 제목 + 모노 라벨 + 산세리프 본문, 얇은 괘선과 번호 매긴 섹션. 토큰은 <code>styles/tokens.css</code>, 레이아웃은 <code>style.css</code>에 있습니다. <a href="/">첫 화면으로</a></p>' +
    '<section class="util-block"><span class="util-k">01 컬러 토큰 (:root) 과 WCAG 대비</span>' + sw + '</section>' +
    '<section class="util-block"><span class="util-k">02 타이포그래피 — 웹폰트 0건, 시스템 스택</span>' +
      '<p style="font-family:var(--serif);font-size:clamp(2rem,4vw,3.2rem);line-height:1.15;margin:8px 0">AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?</p>' +
      '<p style="font-family:var(--mono);font-size:11px;letter-spacing:.11em">협찬 빼고 보세요 · GENRANK.COM 공개 데이터 · 모노 라벨</p>' +
      '<p style="font-size:16px;line-height:1.78;max-width:640px">본문은 산세리프 16px/1.78. 제목은 세리프(Noto Serif CJK KR), 수치는 모노(Noto Sans Mono CJK KR). 폰트 파일 요청 0건.</p></section>' +
    '<section class="util-block"><span class="util-k">03 레이아웃 · 브레이크포인트별 실제 전환</span>' + bp + '</section>' +
    '<section class="util-block"><span class="util-k">04 흔한 AI 디자인 체크리스트</span>' + checkTable + '</section>' +
    '<section class="util-block"><span class="util-k">05 모바일 390×844 검증</span><p style="font-size:13px;line-height:1.7">1단 스택 · 가로 넘침 0(<code>documentElement.scrollWidth − innerWidth ≤ 0</code>) · 넓은 표(원문 실측·인용 매트릭스)는 내부 가로 스크롤 · 터치 최소 높이 40px. <code>tests/verify.py</code>가 모바일 390×844 뷰포트에서 같은 항목을 검사합니다.</p></section>';
  return utilShell('디자인 사양 — 협찬 빼고 보세요', '협찬 빼고 보세요 디자인 사양: 컬러 토큰·WCAG 대비·타이포그래피·브레이크포인트·흔한 AI 디자인 체크리스트', body);
}
function renderDemoReportPage(req, slug) {
  const origin = originOf(req);
  const raw = DEMO.questions[slug];
  const report = Core.analyze(raw, { source: 'demo', baseline: DEMO.baseline });
  const m = report.metrics;
  const title = report.question.text + ' — 협찬 빼고 보세요';
  const desc = (m.verdict.line + ' ' + (m.verdict.sub || '')).trim().slice(0, 130) + ' · AI 추천 인용 원문 실측 · GenRank.com ' + (report.weekLabel || '2026-52') + '주';
  const html = Core.renderReport(report, { connected: !!getKey(), isSaved: false, checked: {}, prevSnapshot: (DEMO.prevSnapshots && DEMO.prevSnapshots[slug]) || null, audit: demoAuditFor(report, slug) });
  return injectPage(getTemplate(), {
    title: title, desc: desc, url: origin + '/q/' + slug, image: origin + '/og/' + slug + '.svg',
    ogAlt: report.question.text + ' — 협찬 빼고 보세요 · AI 추천 인용 원문 실측', ssrHtml: html, baseHref: true
  });
}
function renderFallbackReportPage(req, slug) {
  const origin = originOf(req);
  const title = '질문 — 협찬 빼고 보세요';
  const desc = DEFAULT_DESC;
  const genrankUrl = 'https://www.genrank.com/ko-kr/q/' + slug;
  const ssr = '<main class="report"><nav class="crumbs"><a href="/" data-link>협찬 빼고 보세요</a></nav><section class="panel"><p class="loading-line">GenRank.com 질문을 불러오는 중…</p>' +
    '<p class="blocked-note" data-fallback="empty">EMPTY — GenRank API가 빈 결과를 돌려줬거나 아직 실측하지 않은 질문입니다. 아래 GenRank.com 질문 페이지에서 직접 확인할 수 있습니다. · TIMEOUT(응답 시간 초과)·API_ERROR(502)·BLOCKED_403(403/iframe) 상태는 <a href="/states">/states</a>에서 그대로 볼 수 있습니다.</p>' +
    '<p class="muted">질문 슬러그: <code>' + escapeHtml(slug) + '</code> · <a href="' + escapeHtml(genrankUrl) + '" target="_blank" rel="noopener noreferrer">GenRank.com 질문 페이지 ↗ (' + escapeHtml(genrankUrl) + ')</a></p></section></main>';
  return injectPage(getTemplate(), {
    title: title, desc: desc, url: origin + '/q/' + encodeURIComponent(slug), image: origin + '/og/' + encodeURIComponent(slug) + '.svg',
    ogAlt: '질문 — 협찬 빼고 보세요', ssrHtml: ssr, baseHref: true
  });
}
function sitemapXml(req) {
  const origin = originOf(req);
  const urls = ['/'].concat(DEMO.order.map((s) => '/q/' + s)).concat(['/design', '/states']);
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((p) => '  <url><loc>' + escapeHtml(origin + p) + '</loc><changefreq>weekly</changefreq></url>').join('\n') +
    '\n</urlset>\n';
}

// ── 정적 파일 ──────────────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.md': 'text/markdown; charset=utf-8'
};
function serveStatic(req, res, pathname) {
  if (!isAllowedStatic(pathname)) return sendText(res, 404, 'Not found');
  const filePath = path.join(ROOT, path.normalize(pathname));
  if (!filePath.startsWith(ROOT + path.sep)) return sendText(res, 403, 'Forbidden');
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) return sendText(res, 404, 'Not found');
    const ext = path.extname(filePath).toLowerCase();
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': ext === '.png' || ext === '.svg' ? 'public, max-age=3600' : 'no-cache' };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}
function isAllowedStatic(pathname) {
  if (pathname.indexOf('\0') !== -1) return false;
  if (pathname === '/server.js' || pathname === '/package.json' || pathname === '/package-lock.json') return false;
  if (pathname.startsWith('/.')) return false;
  const ext = path.extname(pathname).toLowerCase();
  return !!MIME[ext];
}

// ── HTTP 서버 ──────────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  let urlObj, pathname;
  try {
    urlObj = new URL(req.url, 'http://localhost');
    pathname = decodeURIComponent(urlObj.pathname);
  } catch (e) { return sendText(res, 400, 'Bad request'); }
  const method = req.method || 'GET';

  // API
  if (pathname === '/api/status' && method === 'GET') {
    return sendJson(res, 200, {
      ok: true, connected: !!getKey(), keySource: keySource(), limits: state.limits, language: 'ko', node: process.version, service: 'citation-lens'
    });
  }
  if (pathname === '/api/key' && method === 'POST') return handleSetKey(req, res);
  if (pathname === '/api/key' && method === 'DELETE') return handleDeleteKey(req, res);
  if (pathname === '/api/linkcheck' && method === 'POST') return handleLinkCheck(req, res);
  if (pathname === '/api/source-audit' && method === 'POST') return handleSourceAudit(req, res);
  if (pathname.indexOf('/api/genrank/') === 0 && (method === 'GET' || method === 'HEAD')) return handleProxy(req, res, urlObj);

  // 질문별 동적 공유 이미지 (검색·소셜 노출용 OG 카드 SVG)
  const ogm = pathname.match(/^\/og\/([a-z0-9\-]{1,160})\.svg$/i);
  if (ogm && (method === 'GET' || method === 'HEAD')) {
    const svg = ogCardSvg(ogm[1].toLowerCase());
    const buf = Buffer.from(svg, 'utf8');
    res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=3600' });
    return res.end(method === 'HEAD' ? undefined : buf);
  }

  // SEO
  if (pathname === '/robots.txt' && method === 'GET') {
    return sendText(res, 200, 'User-agent: *\nAllow: /\nSitemap: ' + originOf(req) + '/sitemap.xml\n', 'text/plain; charset=utf-8');
  }
  if (pathname === '/sitemap.xml' && method === 'GET') {
    return sendText(res, 200, sitemapXml(req), 'application/xml; charset=utf-8');
  }

  // 페이지
  if (method === 'GET' || method === 'HEAD') {
    if (pathname === '/' || pathname === '/index.html') {
      const html = await renderLandingPage(req);
      return sendText(res, 200, html, 'text/html; charset=utf-8', { 'Cache-Control': 'no-cache' });
    }
    if (pathname === '/states' || pathname === '/states/') {
      return sendText(res, 200, renderStatesPage(), 'text/html; charset=utf-8', { 'Cache-Control': 'no-cache' });
    }
    if (pathname === '/design' || pathname === '/design/') {
      return sendText(res, 200, renderDesignPage(), 'text/html; charset=utf-8', { 'Cache-Control': 'no-cache' });
    }
    const qm = pathname.match(/^\/q\/([a-z0-9\-]{1,160})\/?$/i);
    if (qm) {
      const slug = qm[1];
      const html = DEMO.questions[slug] ? renderDemoReportPage(req, slug) : renderFallbackReportPage(req, slug);
      return sendText(res, 200, html, 'text/html; charset=utf-8', { 'Cache-Control': 'no-cache' });
    }
    return serveStatic(req, res, pathname);
  }
  sendJson(res, 405, { error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
});

server.listen(PORT, () => {
  const mode = getKey() ? (keySource() === 'env' ? 'GenRank API 키: 환경변수(GENRANK_API_KEY) 연결됨' : 'GenRank API 키: 연결됨') : '체험 모드(키 없음) — 화면에서 API 키를 연결할 수 있음';
  console.log('협찬 빼고 보세요 server → http://localhost:' + PORT);
  console.log('  ' + mode);
  console.log('  GenRank API 프록시: /api/genrank/* · 링크 검증: /api/linkcheck · 원문 구조 실측: /api/source-audit · 상태: /api/status');
});
