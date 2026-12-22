/*
 * Citation Lens — server.js
 * 무의존성 Node(18+) 서버:
 *   1) 정적 파일 + 서버사전렌더(SSR) HTML (검색 노출용 메타·본문 포함)
 *   2) GenRank.com API v2 프록시 (/api/genrank/*) — API 키를 서버 메모리/환경변수에만 보관
 *   3) 인용 링크 상태 확인 (/api/linkcheck) · 인용 원문 구조 점검 (/api/source-audit)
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

// ── 인용 원문 구조 점검 (JSON-LD · <table> · canonical · meta description) ─────
const auditCache = new Map(); // url -> { expires, data }
const AUDIT_CACHE_TTL_MS = 10 * 60 * 1000;
function emptyAuditStructure() {
  return { jsonLdCount: 0, jsonLdTypes: [], hasFaqPage: false, hasArticle: false, hasTable: false, tableCount: 0, hasCanonical: false, canonical: '', hasMetaDescription: false, metaDescriptionLength: 0, hasOgTitle: false, h1: '', questionHeadings: 0, textLength: 0 };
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
  if (!urls.length) return sendJson(res, 400, { ok: false, error: '점검할 url이 없습니다.', code: 'NO_URLS' });
  const results = new Array(urls.length);
  let next = 0;
  async function worker() {
    while (next < urls.length) {
      const i = next++;
      const raw = urls[i];
      const cached = auditCache.get(raw);
      if (cached && cached.expires > Date.now()) { results[i] = cached.data; continue; }
      try {
        const u = await validatePublicUrl(raw);
        const r = await fetchAuditPage(u, 3);
        const data = {
          url: raw, finalUrl: r.finalUrl, status: r.status, ok: !!r.ok, title: r.title || '', error: r.error || null, ms: r.ms || 0,
          jsonLdCount: r.jsonLdCount || 0, jsonLdTypes: r.jsonLdTypes || [], hasFaqPage: !!r.hasFaqPage, hasArticle: !!r.hasArticle,
          hasTable: !!r.hasTable, tableCount: r.tableCount || 0, hasCanonical: !!r.hasCanonical, canonical: r.canonical || '',
          hasMetaDescription: !!r.hasMetaDescription, metaDescriptionLength: r.metaDescriptionLength || 0, hasOgTitle: !!r.hasOgTitle,
          h1: r.h1 || '', questionHeadings: r.questionHeadings || 0, textLength: r.textLength || 0
        };
        results[i] = data;
        if (data.ok) auditCache.set(raw, { expires: Date.now() + AUDIT_CACHE_TTL_MS, data: data });
      } catch (e) {
        results[i] = Object.assign({ url: raw, finalUrl: raw, status: 0, ok: false, title: '', ms: 0, error: (e && e.message) || '주소 확인 실패' }, emptyAuditStructure());
      }
    }
  }
  const workers = [];
  for (let w = 0; w < Math.min(4, urls.length); w++) workers.push(worker());
  await Promise.all(workers);
  sendJson(res, 200, { ok: true, auditedAt: new Date().toISOString(), results: results });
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
  html = html.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + esc(m.url) + '">');
  if (m.baseHref) html = html.replace('<head>', '<head>\n<base href="/">');
  if (m.ssrHtml != null) html = html.replace('<!--SSR_CONTENT-->', m.ssrHtml);
  return html;
}
const DEFAULT_TITLE = 'Citation Lens — 1차 근거 발행 스튜디오 (AI 인용 빈틈·발행 키트)';
const DEFAULT_DESC = '질문 하나로 AI 답변의 인용 원문을 실제로 열어 JSON-LD·수치 표를 점검하고, 1차 근거 빈틈과 함께 FAQPage JSON-LD·팩트시트·편집자 체크리스트 발행 키트를 생성합니다. GenRank.com 공개 데이터 기반.';

function demoAuditFor(report, slug) {
  const a = DEMO.audits && DEMO.audits[slug];
  if (!a || !Array.isArray(a.results)) return null;
  const summary = Core.summarizeAudit(report, a.results, { auditedAt: a.auditedAt || null });
  return { status: 'ok', source: 'snapshot', summary: summary, fetchedAt: null };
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
      title: 'Citation Lens — 1차 근거 발행 스튜디오',
      weekLine: 'GenRank.com 공개 데이터 · AI 인용 원문 구조 점검',
      score: null, grade: '', oppLine: '실시간 원문 HTML 구조 추출 × GenRank 인용 교차 기반 1차 근거 발행 스튜디오', oppCount: 0
    };
  }
  const report = Core.analyze(raw, { source: 'demo', baseline: DEMO.baseline });
  const m = report.metrics;
  const aud = demoAuditFor(report, slug);
  const s = aud && aud.summary ? aud.summary : null;
  let oppLine, oppCount;
  if (s && s.total > 0) {
    const noFaq = s.total - s.withFaq;
    oppLine = '상위 인용 ' + s.total + '곳 중 ' + noFaq + '곳(' + (Math.round(noFaq / s.total * 1000) / 10) + '%)이 FAQPage JSON-LD 미보유 · 수치 표 미보유 ' + (s.total - s.withTable) + '곳';
    oppCount = (s.opportunities || []).length;
  } else {
    oppLine = m.headline || '1차 근거 발행 스튜디오';
    oppCount = (m.opportunity || []).length;
  }
  return {
    slug: slug, generic: false,
    title: report.question.text,
    weekLine: (report.weekLabel || '2026-52') + '주 · 측정 주 ' + (report.weekStart || '2026-12-20') + (report.methodology ? ' · 방법론 ' + report.methodology : ''),
    score: m.score, grade: m.grade + ' · ' + m.gradeLabel,
    oppLine: oppLine, oppCount: oppCount
  };
}
function ogCardSvg(slug) {
  const d = ogCardModel(slug);
  const esc = escapeHtml;
  const SERIF = "'Noto Serif CJK KR', 'Nanum Myeongjo', Georgia, serif";
  const SANS = "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  const MONO = "'Noto Sans Mono CJK KR', 'D2Coding', Consolas, monospace";
  const tLines = wrapSvgText(d.title, 19, 3);
  const titleSvg = tLines.map((ln, i) => '<text x="72" y="' + (196 + i * 60) + '" font-family="' + SERIF + '" font-size="54" font-weight="700" fill="#191C1D">' + esc(ln) + '</text>').join('');
  const weekY = Math.min(196 + tLines.length * 60 + 4, 388);
  const oLines = wrapSvgText(d.oppLine, 42, 2);
  const oppSvg = oLines.map((ln, i) => '<text x="96" y="' + (474 + i * 38) + '" font-family="' + SERIF + '" font-size="29" font-weight="700" fill="#191C1D">' + esc(ln) + '</text>').join('');
  const scoreSvg = d.score != null
    ? '<rect x="900" y="36" width="228" height="100" fill="#191C1D"/>' +
      '<text x="1014" y="64" text-anchor="middle" font-family="' + MONO + '" font-size="16" letter-spacing="1" fill="#F2EEE5">근거 점검 점수</text>' +
      '<text x="1014" y="118" text-anchor="middle" font-family="' + SERIF + '" font-size="50" font-weight="700" fill="#F08A62">' + esc(String(d.score)) + ' <tspan font-size="24" fill="#F2EEE5">' + esc(d.grade.split(' · ')[0] || '') + '</tspan></text>'
    : '';
  const aria = esc((d.generic ? d.title : d.title + ' — 근거 점검 점수 ' + d.score + ' · ' + d.weekLine));
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="' + aria + '">' +
    '<rect width="1200" height="630" fill="#F2EEE5"/>' +
    '<rect width="1200" height="10" fill="#C94A26"/>' +
    '<rect x="72" y="44" width="20" height="20" fill="#C94A26"/>' +
    '<text x="104" y="62" font-family="' + MONO + '" font-size="21" letter-spacing="2" fill="#9C3517">CITATION LENS · 1차 근거 발행 스튜디오</text>' +
    scoreSvg +
    titleSvg +
    '<text x="72" y="' + weekY + '" font-family="' + MONO + '" font-size="23" fill="#6D6759">' + esc(d.weekLine) + '</text>' +
    '<rect x="72" y="412" width="1056" height="120" fill="#FAF7F1" stroke="#191C1D" stroke-width="2"/>' +
    '<text x="96" y="445" font-family="' + MONO + '" font-size="18" letter-spacing="1.5" fill="#9C3517">공략 기회 수치 · GenRank.com</text>' +
    oppSvg +
    '<text x="1128" y="445" text-anchor="end" font-family="' + MONO + '" font-size="18" fill="#6D6759">' + (d.generic ? 'GenRank.com 공개 데이터' : '공략 가능 빈틈 ' + d.oppCount + '개 · 출처: GenRank.com') + '</text>' +
    '<line x1="72" y1="552" x2="1128" y2="552" stroke="#CFC6B5" stroke-width="2"/>' +
    '<text x="72" y="594" font-family="' + MONO + '" font-size="19" fill="#34393B">https://citation-lens.onrender.com/q/' + esc(slug) + '</text>' +
  '</svg>';
}
function renderLandingPage(req) {
  const origin = originOf(req);
  const html = Core.renderLanding(DEMO, { connected: !!getKey(), saved: [] });
  return injectPage(getTemplate(), {
    title: DEFAULT_TITLE, desc: DEFAULT_DESC, url: origin + '/', image: origin + '/og.png', ssrHtml: html
  });
}
function renderDemoReportPage(req, slug) {
  const origin = originOf(req);
  const raw = DEMO.questions[slug];
  const report = Core.analyze(raw, { source: 'demo', baseline: DEMO.baseline });
  const m = report.metrics;
  const title = report.question.text + ' — Citation Lens';
  const desc = (m.verdict.line + ' ' + (m.verdict.sub || '')).trim().slice(0, 150) + ' · GenRank.com ' + (report.weekLabel || '2026-52') + '주 데이터 · 출처: GenRank.com';
  const html = Core.renderReport(report, { connected: !!getKey(), isSaved: false, checked: {}, prevSnapshot: (DEMO.prevSnapshots && DEMO.prevSnapshots[slug]) || null, audit: demoAuditFor(report, slug) });
  return injectPage(getTemplate(), {
    title: title, desc: desc, url: origin + '/q/' + slug, image: origin + '/og/' + slug + '.svg', ssrHtml: html, baseHref: true
  });
}
function renderFallbackReportPage(req, slug) {
  const origin = originOf(req);
  const title = '질문 — Citation Lens';
  const desc = DEFAULT_DESC;
  const genrankUrl = 'https://www.genrank.com/ko-kr/q/' + slug;
  const ssr = '<main class="report"><nav class="crumbs"><a href="/" data-link>질문 해부</a></nav><section class="panel"><p class="loading-line">GenRank.com 질문을 불러오는 중…</p>' +
    '<p class="muted">질문 슬러그: <code>' + escapeHtml(slug) + '</code> · <a href="' + escapeHtml(genrankUrl) + '" target="_blank" rel="noopener noreferrer">GenRank.com 질문 페이지 ↗ (' + escapeHtml(genrankUrl) + ')</a></p></section></main>';
  return injectPage(getTemplate(), {
    title: title, desc: desc, url: origin + '/q/' + encodeURIComponent(slug), image: origin + '/og/' + encodeURIComponent(slug) + '.svg', ssrHtml: ssr, baseHref: true
  });
}
function sitemapXml(req) {
  const origin = originOf(req);
  const urls = ['/'].concat(DEMO.order.map((s) => '/q/' + s));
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
      const html = renderLandingPage(req);
      return sendText(res, 200, html, 'text/html; charset=utf-8', { 'Cache-Control': 'no-cache' });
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
  console.log('Citation Lens server → http://localhost:' + PORT);
  console.log('  ' + mode);
  console.log('  GenRank API 프록시: /api/genrank/* · 링크 검증: /api/linkcheck · 원문 구조 점검: /api/source-audit · 상태: /api/status');
});
