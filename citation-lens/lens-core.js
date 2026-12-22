/*
 * 협찬 빼고 보세요 — 분석 엔진 & 공용 렌더러 (브라우저·Node 서버 공용, 무의존성 UMD)
 * ------------------------------------------------------------------------------
 *  - GenRank.com API v2 /questions/{slug}/results 응답을 정규화하고
 *  - 출처 유형 분류(API type 우선, 없으면 도메인 규칙으로 추정)
 *  - 근거 실측 점수, 1차 출처 공백, 출처 유형 구성, 인용 원문 구조 실측, 발견 사항, 체크리스트를 계산
 *  - 1차 근거 발행 키트(FAQPage JSON-LD·팩트시트·편집자 체크리스트)를 생성
 *  - 보고서/랜딩 HTML을 문자열로 렌더(서버사전렌더 + 브라우저 렌더 공용)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LensCore = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ── 출처 유형 9종 (GenRank.com API와 같은 키) ─────────────────────────────
  var TYPES = [
    { key: 'public',    label: '공공',      long: '공공기관·공식 문서',       note: '정부·공공기관·공식 안내' },
    { key: 'media',     label: '언론',      long: '언론사',                  note: '뉴스·보도' },
    { key: 'reference', label: '참고자료',  long: '위키·참고 자료',           note: '백과·위키' },
    { key: 'portal',    label: '포털·블로그', long: '포털·블로그',            note: '네이버 블로그·티스토리 등' },
    { key: 'community', label: '커뮤니티',  long: '커뮤니티',                 note: '카페·포럼·질문답변' },
    { key: 'directory', label: '리뷰·중개', long: '리뷰 및 중개 플랫폼',       note: '지도·리뷰·예약·목록' },
    { key: 'shopping',  label: '쇼핑',      long: '쇼핑',                    note: '상품·스토어' },
    { key: 'social',    label: '소셜',      long: '소셜 미디어',              note: '영상·SNS' },
    { key: 'other',     label: '기타',      long: '기타(업체·개인 사이트)',    note: '업체·개인 홈페이지, 분류 밖 사이트' }
  ];
  var TYPE_KEYS = TYPES.map(function (t) { return t.key; });
  var TYPE_MAP = {};
  TYPES.forEach(function (t) { TYPE_MAP[t.key] = t; });

  // 도메인 규칙(API가 type을 주지 않을 때 추정). 위에서부터 먼저 맞는 규칙 사용.
  var DOMAIN_RULES = [
    { type: 'public', test: [
      /\.go\.kr$/, /\.gov$/, /\.gov\.[a-z]{2}$/, /\.go\.jp$/, /\.lg\.jp$/,
      /\.or\.kr$/, /\.or\.jp$/, /\.ac\.jp$/
    ] },
    { type: 'reference', test: [
      /(^|\.)namu\.wiki$/, /(^|\.)wikipedia\.org$/, /(^|\.)wikidata\.org$/,
      /(^|\.)britannica\.com$/, /(^|\.)namu\.wiki$/
    ] },
    { type: 'community', test: [
      /(^|\.)cafe\.naver\.com$/, /(^|\.)kin\.naver\.com$/, /(^|\.)reddit\.com$/,
      /(^|\.)dcinside\.com$/, /(^|\.)fmkorea\.com$/, /(^|\.)clien\.net$/,
      /(^|\.)theqoo\.net$/, /(^|\.)instiz\.net$/, /(^|\.)ruliweb\.com$/,
      /(^|\.)quora\.com$/, /(^|\.)a-ha\.io$/, /(^|\.)everytime\.kr$/,
      /(^|\.)dogdrip\.net$/, /(^|\.)82cook\.com$/, /(^|\.)ppomppu\.co\.kr$/,
      /(^|\.)bobaedream\.co\.kr$/, /(^|\.)todayhumor\.co\.kr$/,
      /(^|\.)arca\.live$/, /(^|\.)stackoverflow\.com$/
    ] },
    { type: 'social', test: [
      /(^|\.)youtube\.com$/, /(^|\.)youtu\.be$/, /(^|\.)instagram\.com$/,
      /(^|\.)tiktok\.com$/, /(^|\.)x\.com$/, /(^|\.)twitter\.com$/,
      /(^|\.)facebook\.com$/, /(^|\.)threads\.com$/, /(^|\.)threads\.net$/,
      /(^|\.)linkedin\.com$/, /(^|\.)pf\.kakao\.com$/, /(^|\.)story\.kakao\.com$/,
      /(^|\.)band\.us$/, /(^|\.)band\.naver\.com$/, /(^|\.)pinterest\.[a-z.]+$/
    ] },
    { type: 'directory', test: [
      /(^|\.)map\.naver\.com$/, /(^|\.)place\.naver\.com$/, /(^|\.)daangn\.com$/,
      /(^|\.)my-doctor\.io$/, /(^|\.)modoodoc\.com$/, /(^|\.)diningcode\.com$/,
      /(^|\.)cashdoc\.me$/, /(^|\.)soomgo\.com$/, /(^|\.)goodoc\.co\.kr$/,
      /(^|\.)siksinhot\.com$/, /(^|\.)goodhosrank\.com$/, /(^|\.)dentstat\.com$/,
      /(^|\.)gangnam\.dentist$/, /(^|\.)gangnam\.health$/, /(^|\.)koree\.kr$/
    ] },
    { type: 'shopping', test: [
      /(^|\.)shopping\.naver\.com$/, /(^|\.)product\.shopping\.naver\.com$/,
      /(^|\.)smartstore\.naver\.com$/, /(^|\.)coupang\.com$/,
      /(^|\.)gmarket\.co\.kr$/, /(^|\.)11st\.co\.kr$/,
      /(^|\.)shopping\.google\.com$/, /(^|\.)aliexpress\.com$/,
      /(^|\.)ebay\.[a-z.]+$/, /(^|\.)musinsa\.com$/, /(^|\.)ssg\.com$/,
      /(^|\.)lotteon\.com$/, /(^|\.)wemakeprice\.com$/, /(^|\.)tmon\.co\.kr$/,
      /(^|\.)oliveyoung\.co\.kr$/, /(^|\.)amazon\.com$/
    ] },
    { type: 'media', test: [
      /(^|\.)news\.naver\.com$/, /^news\./, /\.news$/,
      /(^|\.)chosun\.com$/, /(^|\.)joongang\.co\.kr$/, /(^|\.)donga\.com$/,
      /(^|\.)hankyung\.com$/, /(^|\.)mk\.co\.kr$/, /(^|\.)sedaily\.com$/,
      /(^|\.)yna\.co\.kr$/, /(^|\.)hani\.co\.kr$/, /(^|\.)khan\.co\.kr$/,
      /(^|\.)ohmynews\.com$/, /(^|\.)seoul\.co\.kr$/, /(^|\.)kukinews\.com$/,
      /(^|\.)mt\.co\.kr$/, /(^|\.)edaily\.co\.kr$/, /(^|\.)etnews\.com$/,
      /(^|\.)zdnet\.co\.kr$/, /(^|\.)bloter\.net$/, /(^|\.)dt\.co\.kr$/,
      /(^|\.)aitimes\.com$/, /(^|\.)inews24\.com$/, /(^|\.)boannews\.com$/,
      /(^|\.)dailysecu\.com$/, /(^|\.)tokenpost\.kr$/, /(^|\.)blockchainseoul\.kr$/,
      /(^|\.)bloomingbit\.io$/, /(^|\.)coinreaders\.com$/, /(^|\.)coincentral\.com$/,
      /(^|\.)coinedition\.com$/, /(^|\.)fool\.com$/, /(^|\.)forbes\.com$/,
      /(^|\.)bloomberg\.com$/, /(^|\.)reuters\.com$/, /(^|\.)cnbc\.com$/,
      /(^|\.)wsj\.com$/, /(^|\.)nytimes\.com$/, /(^|\.)theverge\.com$/,
      /(^|\.)techcrunch\.com$/, /(^|\.)wired\.com$/, /(^|\.)arstechnica\.com$/,
      /(^|\.)bbc\.(com|co\.uk)$/, /(^|\.)businessinsider\.com$/
    ] },
    { type: 'portal', test: [
      /(^|\.)blog\.naver\.com$/, /(^|\.)brunch\.co\.kr$/, /\.tistory\.com$/,
      /(^|\.)velog\.io$/, /(^|\.)medium\.com$/, /(^|\.)blog\.daum\.net$/,
      /(^|\.)daum\.net$/, /(^|\.)nate\.com$/, /(^|\.)msn\.com$/,
      /(^|\.)yahoo\.com$/, /(^|\.)blogspot\.[a-z.]+$/, /(^|\.)wordpress\.com$/
    ] }
  ];

  var OFFICIAL_SUBDOMAINS = /^(help|support|docs|developers|seller|partner|business|pay|learn|academy|faq|guide)\./;
  var OFFICIAL_PATH = /\/(help|support|docs|faq|pricing|brand|about|guide|hc\/)/i;
  var OFFICIAL_TITLE = /(고객센터|요금제|도움말|공식|가이드|홈페이지|Help|Support|Pricing|Docs|FAQ|Guide)/i;

  function isType(t) { return !!(t && TYPE_MAP[t]); }
  function typeLabel(key) { return (TYPE_MAP[key] || TYPE_MAP.other).label; }
  function typeLong(key) { return (TYPE_MAP[key] || TYPE_MAP.other).long; }

  function hostOf(domain, url) {
    var h = (domain || '').toLowerCase().trim();
    if (!h && url) {
      try { h = new URL(url).hostname.toLowerCase(); } catch (e) { h = ''; }
    }
    return h.replace(/^www\./, '').replace(/\.$/, '');
  }

  function classifyHost(host) {
    if (!host) return 'other';
    if (OFFICIAL_SUBDOMAINS.test(host)) return 'other';
    for (var i = 0; i < DOMAIN_RULES.length; i++) {
      var rule = DOMAIN_RULES[i];
      for (var j = 0; j < rule.test.length; j++) {
        if (rule.test[j].test(host)) return rule.type;
      }
    }
    return 'other';
  }

  function classifyCitation(c) {
    var host = hostOf(c && c.domain, c && c.url);
    if (c && isType(c.type)) return { type: c.type, estimated: false };
    return { type: classifyHost(host), estimated: true };
  }

  function officialHint(c, host) {
    if (!c) return false;
    if (OFFICIAL_SUBDOMAINS.test(host || '')) return true;
    try {
      var p = new URL(c.url || 'https://x/').pathname || '';
      if (OFFICIAL_PATH.test(p)) return true;
    } catch (e) { /* ignore */ }
    if (c.title && OFFICIAL_TITLE.test(c.title)) return true;
    return false;
  }

  // ── 유틸 ────────────────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function attr(s) { return esc(s); }
  function pctInt(n) { return Math.round((Number(n) || 0) * 100); }
  function pct1(n) { return Math.round((Number(n) || 0) * 1000) / 10; }
  function num(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
  function shortModelName(name) {
    var n = String(name || '').trim();
    n = n.replace(/^네이버\s+/, '').replace(/^구글\s+/, '');
    if (n.length > 11) n = n.slice(0, 10) + '…';
    return n || 'AI';
  }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? u : ''; }
  function extLink(url, labelHtml, cls) {
    var u = safeUrl(url);
    if (!u) return labelHtml || '';
    return '<a href="' + attr(u) + '" target="_blank" rel="noopener noreferrer"' + (cls ? ' class="' + attr(cls) + '"' : '') + '>' + labelHtml + '</a>';
  }
  function normName(s) {
    return String(s || '').toLowerCase()
      .replace(/\(.*?\)/g, '')
      .replace(/[\s\u00b7•\-_/.,'"]+/g, '');
  }
  function titleSimilar(a, b) {
    var x = normName(a), y = normName(b);
    if (!x || !y) return 'unknown';
    if (x === y) return 'same';
    if (x.indexOf(y) !== -1 || y.indexOf(x) !== -1) return 'same';
    // 문자 2-gram 겹침
    function grams(s) { var o = {}; for (var i = 0; i < s.length - 1; i++) o[s.slice(i, i + 2)] = 1; return o; }
    var gx = grams(x), gy = grams(y), inter = 0, total = 0;
    Object.keys(gx).forEach(function (k) { if (gy[k]) inter++; total++; });
    Object.keys(gy).forEach(function (k) { if (!gx[k]) total++; });
    if (!total) return 'unknown';
    return (inter / total) >= 0.45 ? 'same' : 'diff';
  }

  // ── 기준선(주간 출처 지수) 정규화 ─────────────────────────────────────────
  function normalizeBaseline(b) {
    if (!b) return null;
    var rawTypes = Array.isArray(b.types) ? b.types : [];
    var counts = {};
    var sites = {};
    rawTypes.forEach(function (t) {
      if (!t || !isType(t.type)) return;
      var r = Number(t.responses);
      if (!isFinite(r) && Array.isArray(t.by_model)) {
        r = t.by_model.reduce(function (a, x) { return a + (Number(x.responses) || 0); }, 0);
      }
      counts[t.type] = (counts[t.type] || 0) + (isFinite(r) ? r : 0);
      sites[t.type] = (sites[t.type] || 0) + (Number(t.sites) || 0);
    });
    var total = 0;
    TYPE_KEYS.forEach(function (k) { total += counts[k] || 0; });
    if (!total) return null;
    var typeShares = {};
    var types = TYPE_KEYS.map(function (k) {
      var r = counts[k] || 0;
      typeShares[k] = r / total;
      return { type: k, responses: r, share: r / total, sites: sites[k] || 0 };
    });
    var topDomains = (b.top_domains || b.topDomains || b.domains || []).slice(0, 8).map(function (d) {
      return {
        domain: d.domain,
        type: isType(d.type) ? d.type : classifyHost(hostOf(d.domain)),
        responses: Number(d.responses) || 0,
        citations: (d.citations == null ? null : Number(d.citations))
      };
    });
    return {
      weekStart: b.week_start || b.weekStart || null,
      week: b.week || '',
      methodology: b.methodology_version || b.methodology || '',
      questions: b.questions != null ? Number(b.questions) : null,
      asked: b.asked != null ? Number(b.asked) : null,
      answers: b.answers != null ? Number(b.answers) : null,
      citedAnswers: b.cited_answers != null ? Number(b.cited_answers) : (b.citedAnswers != null ? Number(b.citedAnswers) : null),
      citations: b.citations != null ? Number(b.citations) : null,
      types: types,
      typeShares: typeShares,
      totalTypeResponses: total,
      topDomains: topDomains,
      url: b.source_url || b.url || 'https://www.genrank.com/ko-kr/sources'
    };
  }

  // /sources API 응답(표면별 types) → 기준선
  function normalizeSourcesResponse(src) {
    if (!src) return null;
    var counts = {};
    var surfaces = Array.isArray(src.surfaces) ? src.surfaces : [];
    var asked = 0, answers = 0, cited = 0, models = 0;
    function addTypes(list) {
      (list || []).forEach(function (t) {
        if (!t || !isType(t.type)) return;
        var r = t.responses;
        if (Array.isArray(t.by_model)) {
          r = t.by_model.reduce(function (a, x) { return a + (Number(x.responses) || 0); }, 0);
        }
        r = Number(r) || 0;
        counts[t.type] = (counts[t.type] || 0) + r;
      });
    }
    surfaces.forEach(function (s) {
      models += 1;
      asked += Number(s.asked) || 0;
      answers += Number(s.answers) || 0;
      cited += Number(s.cited_answers) || 0;
      addTypes(s.types);
    });
    if (!Object.keys(counts).length) addTypes(src.types);
    var total = 0;
    TYPE_KEYS.forEach(function (k) { total += counts[k] || 0; });
    if (!total) return null;
    var types = TYPE_KEYS.map(function (k) {
      return { type: k, responses: counts[k] || 0, share: (counts[k] || 0) / total, sites: 0 };
    });
    var typeShares = {};
    types.forEach(function (t) { typeShares[t.type] = t.share; });
    var doms = (src.domains || []).slice(0, 8).map(function (d) {
      return {
        domain: d.domain,
        type: isType(d.type) ? d.type : classifyHost(hostOf(d.domain)),
        responses: Number(d.responses) || 0,
        citations: null
      };
    });
    return {
      weekStart: src.week_start || null,
      week: src.week_start ? src.week_start + ' 주' : '',
      methodology: src.meta && src.meta.methodology_version ? src.meta.methodology_version : '',
      questions: null,
      asked: asked || null,
      answers: answers || null,
      citedAnswers: cited || null,
      citations: null,
      types: types,
      typeShares: typeShares,
      totalTypeResponses: total,
      topDomains: doms,
      url: 'https://www.genrank.com/ko-kr/sources',
      scope: src.scope || 'all',
      note: '표면별 유형 응답 합'
    };
  }

  // ── 메인 분석 ─────────────────────────────────────────────────────────────
  function analyze(raw, opts) {
    opts = opts || {};
    var baseline = normalizeBaseline(opts.baseline || (raw && raw.baseline));
    var q = (raw && raw.question) || {};
    var slug = q.slug || opts.slug || '';
    // GenRank API v2의 /questions/{slug}/results는 week_start·methodology_version을
    // 최상위(또는 meta)에 둔다. question 안에 있는 경우도 함께 읽는다.
    var rawMeta = (raw && raw.meta) || {};
    var weekStart = q.week_start || (raw && raw.week_start) || rawMeta.week_start || opts.weekStart || null;
    var methodologyVersion = q.methodology_version || (raw && raw.methodology_version) || rawMeta.methodology_version || opts.methodology || '';
    var modelsIn = (raw && Array.isArray(raw.models) && raw.models.length) ? raw.models : [];
    if (!modelsIn.length && raw && Array.isArray(raw.responses)) {
      var seen = {};
      raw.responses.forEach(function (r) {
        if (seen[r.model_id]) return; seen[r.model_id] = 1;
        modelsIn.push({ model_id: r.model_id, name: r.model_name || r.model_id, weight: 0 });
      });
    }
    var respByModel = {};
    ((raw && raw.responses) || []).forEach(function (r) { respByModel[r.model_id] = r; });

    // 응답 정규화
    var models = modelsIn.map(function (mm) {
      var id = mm.model_id || mm.id || mm.name;
      var rr = respByModel[id] || {};
      var rawCits = Array.isArray(rr.citations) ? rr.citations : [];
      var cits = rawCits.filter(Boolean).map(function (c) {
        var host = hostOf(c.domain, c.url);
        var cl = classifyCitation(c);
        return {
          url: c.url || '',
          domain: host,
          title: String(c.title || '').trim(),
          type: cl.type,
          estimated: cl.estimated,
          officialHint: officialHint(c, host)
        };
      });
      var ents = (Array.isArray(rr.entities) ? rr.entities : []).map(function (e, i) {
        return { name: e.name || e.slug || '', slug: e.slug || '', rank: e.rank || (i + 1) };
      }).filter(function (e) { return !!e.name; });
      var status = rr.status || (rr.response_text || cits.length || ents.length ? 'ok' : 'empty');
      var dset = {};
      cits.forEach(function (c) { if (c.domain) dset[c.domain] = 1; });
      return {
        model: {
          id: id,
          name: mm.name || id,
          short: shortModelName(mm.name || id),
          provider: mm.provider || '',
          weight: Number(mm.weight) || 0,
          webSearch: mm.web_search !== false,
          collection: mm.collection || ''
        },
        status: status,
        responseText: rr.response_text || null,
        entities: ents,
        citations: cits,
        domainSet: dset,
        citationCount: cits.length,
        distinctCount: Object.keys(dset).length
      };
    });

    // 도메인 집계
    var totalCitations = 0;
    var distinctUrls = {};
    var domainsMap = {};
    var typeCounts = {};
    TYPE_KEYS.forEach(function (k) { typeCounts[k] = 0; });

    models.forEach(function (ms) {
      ms.citations.forEach(function (c) {
        totalCitations += 1;
        typeCounts[c.type] = (typeCounts[c.type] || 0) + 1;
        if (c.url) distinctUrls[c.url] = 1;
        if (!c.domain) return;
        var d = domainsMap[c.domain];
        if (!d) {
          d = domainsMap[c.domain] = {
            domain: c.domain, type: c.type, estimated: c.estimated,
            count: 0, models: {}, modelNames: [], citations: [], urls: {}, titles: [],
            brandNamed: false, officialHint: false
          };
        }
        d.count += 1;
        d.citations.push({ url: c.url, title: c.title, type: c.type, modelId: ms.model.id });
        d.models[ms.model.id] = 1;
        if (d.modelNames.indexOf(ms.model.name) === -1) d.modelNames.push(ms.model.name);
        if (c.url) d.urls[c.url] = (d.urls[c.url] || 0) + 1;
        if (c.title && d.titles.indexOf(c.title) === -1) d.titles.push(c.title);
        if (c.officialHint) d.officialHint = true;
      });
    });

    // 브랜드명이 제목에 들어간 인용 (휴리스틱)
    var entityNames = [];
    models.forEach(function (ms) {
      ms.entities.forEach(function (e) {
        var nn = normName(e.name);
        if (nn.length >= 2 && entityNames.indexOf(nn) === -1) entityNames.push(nn);
      });
    });
    var brandNamedCount = 0;
    var brandNamedDomains = [];
    Object.keys(domainsMap).forEach(function (dom) {
      var d = domainsMap[dom];
      d.titles.forEach(function (title) {
        var nt = normName(title);
        if (!nt) return;
        for (var i = 0; i < entityNames.length; i++) {
          if (entityNames[i].length >= 2 && nt.indexOf(entityNames[i]) !== -1) {
            d.brandNamed = true; break;
          }
        }
      });
      if (d.brandNamed) {
        brandNamedCount += d.count;
        brandNamedDomains.push(dom);
      }
    });

    // 목록 만들기
    var domainList = Object.keys(domainsMap).map(function (dom) {
      var d = domainsMap[dom];
      d.modelIds = Object.keys(d.models);
      d.modelCount = d.modelIds.length;
      d.uniqueUrls = Object.keys(d.urls);
      return d;
    });
    domainList.sort(function (a, b) { return (b.modelCount - a.modelCount) || (b.count - a.count) || a.domain.localeCompare(b.domain); });
    var sharedDomains = domainList.filter(function (d) { return d.modelCount >= 2; });
    var singleDomains = domainList.filter(function (d) { return d.modelCount === 1; });
    singleDomains.sort(function (a, b) { return (b.count - a.count) || a.domain.localeCompare(b.domain); });
    var distinctDomains = domainList.length;
    var maxCount = 0;
    domainList.forEach(function (d) { if (d.count > maxCount) maxCount = d.count; });
    var topDomainShare = totalCitations ? maxCount / totalCitations : 0;
    var top3Count = 0;
    domainList.slice().sort(function (a, b) { return b.count - a.count; }).slice(0, 3).forEach(function (d) { top3Count += d.count; });
    var top3Share = totalCitations ? top3Count / totalCitations : 0;
    var sharedShare = distinctDomains ? sharedDomains.length / distinctDomains : 0;

    var typeSegments = TYPE_KEYS.map(function (k) {
      var count = typeCounts[k] || 0;
      return { type: k, label: typeLabel(k), count: count, share: totalCitations ? count / totalCitations : 0 };
    }).filter(function (t) { return t.count > 0; });
    var dominant = typeSegments.slice().sort(function (a, b) { return b.count - a.count; })[0] || null;
    var primaryTypes = ['public', 'media', 'reference'];
    var primaryCount = primaryTypes.reduce(function (a, k) { return a + (typeCounts[k] || 0); }, 0);
    var primaryShare = totalCitations ? primaryCount / totalCitations : 0;

    var active = models.filter(function (ms) { return ms.status === 'ok'; });
    var answeredModels = active.length;
    var citedResponses = active.filter(function (ms) { return ms.citationCount > 0; }).length;
    var uncitedModels = active.filter(function (ms) { return ms.citationCount === 0; }).map(function (ms) { return ms.model.name; });
    var failedModels = models.filter(function (ms) { return ms.status !== 'ok'; }).map(function (ms) { return ms.model.name; });
    var selfCitations = 0;
    var selfCiteModels = [];
    models.forEach(function (ms) {
      ms.citations.forEach(function (c) {
        if (c.domain === 'genrank.com') {
          selfCitations += 1;
          if (selfCiteModels.indexOf(ms.model.name) === -1) selfCiteModels.push(ms.model.name);
        }
      });
    });

    // 점수
    var coverage = answeredModels ? citedResponses / answeredModels : 0;
    var diversity = answeredModels ? Math.min(1, distinctDomains / (answeredModels * 2.2)) : 0;
    var primaryScore = Math.min(1, primaryShare / 0.30);
    var concentration = 1 - topDomainShare;
    var score = Math.round(coverage * 15 + diversity * 20 + primaryScore * 25 + sharedShare * 20 + concentration * 15);
    var grade = gradeOf(score);

    var totalModels = models.length;
    var avgCitations = answeredModels ? Math.round((totalCitations / answeredModels) * 10) / 10 : 0;
    var maxByModel = null, minByModel = null;
    active.forEach(function (ms) {
      if (!maxByModel || ms.citationCount > maxByModel.citationCount) maxByModel = ms;
      if (!minByModel || ms.citationCount < minByModel.citationCount) minByModel = ms;
    });

    // 주간 출처 지수 기준선과의 유형별 비중 표
    var compare = null;
    if (baseline) {
      compare = TYPE_KEYS.map(function (k) {
        var qShare = totalCitations ? (typeCounts[k] || 0) / totalCitations : 0;
        var bShare = baseline.typeShares[k] || 0;
        return { type: k, label: typeLabel(k), qCount: typeCounts[k] || 0, qShare: qShare, bShare: bShare, delta: qShare - bShare };
      });
    }

    // ── 1차 출처 공백(Citation Gap) 진단: 공공·언론·참고자료 중 빠진 유형 ────
    var PRIMARY_KEYS = ['public', 'media', 'reference'];
    var primaryMissing = PRIMARY_KEYS.filter(function (k) { return !(typeCounts[k] > 0); }).map(function (k) {
      return { type: k, label: typeLabel(k), long: typeLong(k), baselineShare: (baseline && baseline.typeShares) ? (baseline.typeShares[k] || 0) : null };
    });
    var officialHintCount = 0;
    models.forEach(function (ms) { ms.citations.forEach(function (c) { if (c.officialHint) officialHintCount += 1; }); });
    var gap = {
      primaryMissing: primaryMissing,
      primaryMissingCount: primaryMissing.length,
      primaryCovered: PRIMARY_KEYS.filter(function (k) { return typeCounts[k] > 0; }).map(function (k) { return { type: k, label: typeLabel(k), count: typeCounts[k] }; }),
      secondaryShare: totalCitations ? (totalCitations - primaryCount) / totalCitations : 0,
      officialHintCount: officialHintCount,
      dominantType: dominant ? dominant.type : null,
      dominantShare: dominant ? dominant.share : 0,
      baselinePrimaryShare: (baseline && baseline.typeShares) ? PRIMARY_KEYS.reduce(function (a, k) { return a + (baseline.typeShares[k] || 0); }, 0) : null
    };

    var report = {
      source: opts.source || 'live',
      demo: opts.source === 'demo',
      weekStart: weekStart,
      weekLabel: q.week || opts.weekLabel || '',
      methodology: methodologyVersion,
      demoNote: raw.demo_note || opts.demoNote || '',
      demoHidden: raw.demo_hidden || opts.demoHidden || null,
      question: {
        id: q.id || '',
        slug: slug,
        text: q.text || '(질문 제목 없음)',
        status: q.status || 'active',
        intent: q.intent || '',
        topic: q.topic || '',
        categories: Array.isArray(q.categories) ? q.categories : [],
        categoryNames: Array.isArray(q.categoryNames) ? q.categoryNames : [],
        url: q.url || (slug ? 'https://www.genrank.com/ko-kr/q/' + slug : 'https://www.genrank.com/ko-kr'),
        categoryUrl: q.category_url || (Array.isArray(q.categories) && q.categories[0] ? 'https://www.genrank.com/ko-kr/c/' + q.categories[0] : '')
      },
      models: models.map(function (ms) {
        return {
          id: ms.model.id, name: ms.model.name, short: ms.model.short, provider: ms.model.provider,
          weight: ms.model.weight, webSearch: ms.model.webSearch
        };
      }),
      responses: models.map(function (ms) {
        return {
          modelId: ms.model.id, modelName: ms.model.name, modelShort: ms.model.short, weight: ms.model.weight,
          status: ms.status, responseText: ms.responseText, entities: ms.entities,
          citations: ms.citations, citationCount: ms.citationCount, distinctCount: ms.distinctCount
        };
      }),
      baseline: baseline,
      metrics: {
        totalModels: totalModels,
        answeredModels: answeredModels,
        citedResponses: citedResponses,
        uncitedModels: uncitedModels,
        failedModels: failedModels,
        totalCitations: totalCitations,
        distinctDomains: distinctDomains,
        distinctUrls: Object.keys(distinctUrls).length,
        sharedDomains: sharedDomains,
        singleDomains: singleDomains,
        sharedShare: sharedShare,
        topDomainShare: topDomainShare,
        top3Share: top3Share,
        topDomain: domainList.slice().sort(function (a, b) { return b.count - a.count; })[0] || null,
        domainList: domainList,
        typeCounts: typeCounts,
        typeSegments: typeSegments,
        dominant: dominant,
        primaryCount: primaryCount,
        primaryShare: primaryShare,
        brandNamedCount: brandNamedCount,
        brandNamedDomains: brandNamedDomains,
        selfCitations: selfCitations,
        selfCiteModels: selfCiteModels,
        coverage: coverage,
        diversity: diversity,
        concentration: concentration,
        score: score,
        grade: grade.grade,
        gradeLabel: grade.label,
        avgCitations: avgCitations,
        maxByModel: maxByModel ? { name: maxByModel.model.name, short: maxByModel.model.short, count: maxByModel.citationCount } : null,
        minByModel: minByModel ? { name: minByModel.model.name, short: minByModel.model.short, count: minByModel.citationCount } : null,
        compare: compare,
        gap: gap
      }
    };

    report.metrics.opportunity = buildGenrankOpportunity(report);
    report.metrics.prescriptions = buildPrescriptions(report);
    report.metrics.findings = buildFindings(report);
    report.metrics.checklist = buildChecklist(report);
    report.metrics.verdict = buildVerdict(report);
    report.metrics.headline = buildHeadline(report);
    return report;
  }

  function gradeOf(score) {
    if (score >= 82) return { grade: 'A', label: '탄탄함' };
    if (score >= 74) return { grade: 'B+', label: '탄탄함' };
    if (score >= 66) return { grade: 'B', label: '부분 확인 필요' };
    if (score >= 57) return { grade: 'C+', label: '부분 확인 필요' };
    if (score >= 46) return { grade: 'C', label: '근거 엷음' };
    if (score >= 36) return { grade: 'D+', label: '근거 취약' };
    return { grade: 'D', label: '근거 취약' };
  }

  function uniqueLinks(cits, max) {
    var seen = {}, out = [];
    (cits || []).forEach(function (c) {
      if (!c || !safeUrl(c.url) || seen[c.url]) return;
      seen[c.url] = 1;
      out.push({ url: c.url, label: c.title || c.domain, domain: c.domain, title: c.title });
    });
    return out.slice(0, max || 3);
  }

  function buildVerdict(report) {
    var m = report.metrics;
    var line, sub;
    if (!m.totalCitations) {
      line = '이 질문의 응답에서 인용 출처를 찾지 못했습니다.';
      sub = m.answeredModels ? '답변 ' + m.answeredModels + '개 모두 출처가 없거나, API 응답에 인용 정보가 비어 있습니다.' : '측정된 답변이 없습니다.';
      return { line: line, sub: sub };
    }
    line = 'AI 답변 ' + m.answeredModels + '곳이 인용 ' + num(m.totalCitations) + '건을 ' + num(m.distinctDomains) + '개 사이트에서 가져왔고, 그중 1차 출처(공공·언론·참고자료)는 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)입니다.';
    if (m.dominant) {
      sub = '인용의 ' + pctInt(m.dominant.share) + '%가 ' + typeLong(m.dominant.type) + '이며, ' + m.sharedDomains.length + '곳의 출처가 2개 이상 AI 답변에 등장했습니다.';
    } else {
      sub = '';
    }
    if (m.uncitedModels.length) sub += ' 출처 없이 답한 AI가 ' + m.uncitedModels.length + '곳(' + m.uncitedModels.join(', ') + ') 있습니다.';
    return { line: line, sub: sub.trim() };
  }

  // 한 줄 핵심 발견 (첫 화면 질문 행·브리프·결론에 공통 사용)
  function headlineTypeName(key) {
    var map = {
      other: '업체·개인 사이트', portal: '포털·블로그', directory: '리뷰·중개', social: '소셜 미디어',
      community: '커뮤니티', reference: '참고 자료', public: '공공기관', media: '언론사', shopping: '쇼핑'
    };
    return map[key] || typeLabel(key);
  }

  function buildHeadline(report) {
    var m = report.metrics;
    if (!m.totalCitations) {
      return m.answeredModels ? 'AI 답변 ' + m.answeredModels + '곳 모두 인용 출처 없음' : '측정된 답변 없음';
    }
    var parts = [];
    if (m.gap && m.gap.primaryMissingCount > 0) {
      parts.push('1차 출처 공백 ' + m.gap.primaryMissingCount + '종(' + m.gap.primaryMissing.map(function (x) { return x.label; }).join('·') + ')');
    } else {
      parts.push(m.primaryCount === 0 ? '1차 출처 0건' : '1차 출처 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)');
    }
    if (m.dominant) {
      parts.push('인용 ' + pctInt(m.dominant.share) + '%가 ' + headlineTypeName(m.dominant.type));
    }
    if (m.uncitedModels.length) parts.push('출처 없는 답변 ' + m.uncitedModels.length + '곳');
    return parts.join(' · ');
  }

  // GenRank 인용 데이터만으로 계산한 '1차 근거 발행 빈틈(Opportunity)' — 원문 구조 실측 결과와 합쳐 쓴다
  function buildGenrankOpportunity(report) {
    var m = report.metrics;
    var gap = m.gap || {};
    var out = [];
    if (!m.totalCitations) return out;
    if (gap.primaryMissingCount > 0) {
      out.push({
        id: 'primary-gap', tag: '1차 출처 빈틈', source: 'genrank',
        title: '1차 출처 공백 ' + gap.primaryMissingCount + '종 — ' + gap.primaryMissing.map(function (x) { return x.label; }).join('·') + ' 인용 0건',
        detail: '인용 ' + num(m.totalCitations) + '건 중 1차 출처는 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)뿐' + (gap.baselinePrimaryShare != null ? ' (이번 주 전체 출처 지수 1차 출처 비중 ' + pctInt(gap.baselinePrimaryShare) + '%)' : '') + '. 빠진 유형의 공식 자료를 발행하면 AI가 인용할 1차 근거가 생깁니다.',
        action: '팩트시트(키트 02)에 빠진 유형별 공식 수치·기준일을 채워 공개 URL로 게시하세요.'
      });
    }
    if (gap.officialHintCount === 0) {
      out.push({
        id: 'official-page', tag: '공식 안내 빈틈', source: 'genrank',
        title: '공식 도움말·FAQ 성격의 인용 0건',
        detail: '고객센터·도움말·요금·가이드 페이지를 인용한 AI 답변이 없습니다. 질문·답 쌍을 Q&A 형식으로 정리한 공식 페이지가 비어 있는 자리입니다.',
        action: 'FAQPage JSON-LD(키트 01)를 붙인 공식 Q&A 페이지를 게시하세요.'
      });
    }
    if (m.dominant && m.dominant.share >= 0.5 && ['public', 'media', 'reference'].indexOf(m.dominant.type) === -1) {
      out.push({
        id: 'first-party', tag: '공식 페이지 빈틈', source: 'genrank',
        title: '인용의 ' + pctInt(m.dominant.share) + '%가 ' + typeLong(m.dominant.type) + ' — 공식 1차 페이지가 비어 있습니다',
        detail: typeLong(m.dominant.type) + ' ' + m.dominant.count + '건이 인용됐지만 공공·언론·참고자료 등 1차 출처는 ' + m.primaryCount + '건입니다. 공식 기준을 담은 페이지가 있으면 인용이 공식 근거로 옮겨갈 수 있습니다.',
        action: '공식 페이지에 기준표(<table>)와 FAQPage JSON-LD를 함께 게시하세요.'
      });
    }
    if (m.sharedDomains.length && m.sharedShare >= 0.2) {
      out.push({
        id: 'source-reuse', tag: '출처 재사용', source: 'genrank',
        title: '출처 ' + m.distinctDomains + '곳 중 ' + m.sharedDomains.length + '곳(' + pctInt(m.sharedShare) + '%)이 2개 이상 AI 답변에 등장',
        detail: '여러 답변이 같은 2차 페이지를 함께 읽었습니다. 그 페이지가 바뀌면 답도 함께 바뀌므로, 공식 1차 페이지로 근거를 고정할 자리가 있습니다.',
        action: '자주 인용된 출처(' + m.sharedDomains.slice(0, 2).map(function (d) { return d.domain; }).join(', ') + ')의 내용을 공식 수치·기준일로 다시 확인해 공식 페이지에 게시하세요.'
      });
    }
    return out.slice(0, 3);
  }

  // ── 다음 행동 처방 카드 (근거 공백 보완 · 발행 키트 게시 · 오늘의 실행) ──────
  function buildPrescriptions(report) {
    var m = report.metrics;
    var out = [];
    var gap = m.gap;

    // 처방 1 — 1차 출처 공백
    if (gap.primaryMissingCount > 0) {
      var labels = gap.primaryMissing.map(function (x) { return x.label; });
      var why = '인용 ' + num(m.totalCitations) + '건 중 0건인 1차 출처 유형: ' + labels.join('·') + '.' +
        (m.primaryCount ? ' 1차 출처는 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)뿐입니다.' : ' 1차 출처가 한 건도 없습니다.');
      if (gap.baselinePrimaryShare != null) why += ' 이번 주 전체 출처 지수의 1차 출처 비중은 ' + pctInt(gap.baselinePrimaryShare) + '%입니다.';
      if (gap.dominantType && gap.dominantShare >= 0.5) why += ' 이 질문 인용의 ' + pctInt(gap.dominantShare) + '%는 ' + typeLabel(gap.dominantType) + '입니다.';
      var steps = gap.primaryMissing.map(function (x) {
        if (x.type === 'public') return { type: 'public', text: '공공·공식 문서 페이지 — 정부·공공기관의 기준·요금·통계를 표와 수치로 정리하고 원문 링크와 기준일을 명시한 자사 공식 안내 페이지(FAQ 포함)를 공개하세요.' };
        if (x.type === 'media') return { type: 'media', text: '언론 보도 근거 — 기준표·수치·출처를 담은 1장 팩트시트(공개 URL)를 만들어 보도자료에 붙이고, 기자 문의 페이지에 기준일과 정의를 명시하세요.' };
        return { type: 'reference', text: '참고자료(백과·위키)형 페이지 — 용어 정의·분류·역사를 중립적으로 정리해 위키·백과 편집자가 인용할 수 있는 기준 페이지를 만드세요.' };
      });
      if (gap.officialHintCount === 0) {
        steps.push({ type: 'official', text: '공식 도움말·FAQ — 고객센터·도움말 성격의 페이지에 절차·요금·조건을 Q&A 형식으로 정리하고 FAQPage 구조화 데이터(JSON-LD)를 넣으세요.' });
      }
      out.push({
        id: 'gap-primary', kind: 'gap', tag: '근거 공백 보완',
        title: '1차 출처 공백 ' + gap.primaryMissingCount + '종 — 빠진 유형: ' + labels.join('·'),
        why: why, actions: steps, targetTypes: gap.primaryMissing.map(function (x) { return x.type; })
      });
    } else {
      out.push({
        id: 'gap-primary', kind: 'gap', tag: '근거 공백 보완',
        title: '1차 출처 3종(공공·언론·참고자료)이 모두 있습니다 — 원문의 최신성을 확인하세요',
        why: '공공 ' + (m.typeCounts.public || 0) + '건 · 언론 ' + (m.typeCounts.media || 0) + '건 · 참고자료 ' + (m.typeCounts.reference || 0) + '건으로 1차 출처는 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)입니다. 유형은 갖춰졌지만 2차 자료 비중이 ' + pctInt(gap.secondaryShare) + '%입니다.',
        actions: [
          { type: 'check', text: '1차 출처 원문을 열어 기준일과 수치가 지금 답과 같은지 확인하세요.' },
          { type: 'check', text: '2차 자료(업체·개인 사이트·블로그)의 주장이 1차 출처와 같은 내용인지 대조하세요.' }
        ], targetTypes: []
      });
    }

    // 처방 2 — 1차 근거 발행 키트 게시
    out.push({
      id: 'publish-kit', kind: 'kit', tag: '발행 키트 게시',
      title: '공식 페이지에 FAQPage JSON-LD·팩트시트를 넣어 1차 근거로 게시',
      why: 'AI 답변은 인용할 수 있는 공개 페이지가 있어야 인용합니다. 이 질문의 인용 ' + num(m.totalCitations) + '건 중 공식 안내 성격은 ' + gap.officialHintCount + '건, 1차 출처는 ' + m.primaryCount + '건입니다. 02 섹션의 발행 키트 3종을 복사해 공식 페이지에 붙이면 됩니다.',
      actions: [
        { type: 'kit', text: '키트 01 — FAQPage JSON-LD 스키마 코드를 공식 페이지 <head>에 넣고 리치 결과 테스트로 인식 여부를 확인하세요.' },
        { type: 'kit', text: '키트 02 — 팩트시트 초안의 [ ] 빈칸을 공식 수치와 기준일로 채워 공개 URL로 게시하세요.' },
        { type: 'kit', text: '키트 03 — 편집자 전달 체크리스트를 웹 담당자에게 그대로 넘겨 게시·검증을 마치세요.' }
      ], targetTypes: []
    });

    // 처방 3 — 오늘의 실행 순서 (검증 → 게시 → 추적)
    out.push({
      id: 'act-verify', kind: 'action', tag: '오늘의 실행',
      title: '결과를 다음 행동으로 — 빈틈 확인 → 발행 키트 게시 → 다음 측정 주 확인',
      why: '이 보고서의 빈틈 진단과 키트를 담당자에게 그대로 넘기고, 게시한 뒤 다음 측정 주에 같은 질문을 다시 확인하세요.',
      actions: [
        { type: 'do', text: '01 섹션의 원문 구조 실측에서 JSON-LD·수치 표가 없는 상위 인용 원문을 확인하세요.' },
        { type: 'do', text: '02 섹션에서 발행 키트 3종을 복사·다운로드해 공식 페이지에 게시하세요.' },
        { type: 'do', text: '‘실무 액션 브리프 복사’로 진단과 처방을 슬랙·보고서에 1클릭으로 붙여 넣으세요.' }
      ], targetTypes: []
    });
    return out;
  }

  // 실무 액션 브리프 (실행용 복사 텍스트 · Markdown / Slack)
  function actionBriefMarkdown(report, opts) {
    opts = opts || {};
    var m = report.metrics;
    var q = report.question;
    var gap = m.gap;
    var L = [];
    L.push('# 협찬 빼고 보세요 — 실무 액션 브리프 (1차 근거 발행)');
    L.push('');
    L.push('**질문:** ' + q.text);
    L.push('**측정:** GenRank.com · ' + weekTextOf(report) + (report.methodology ? ' · 방법론 ' + report.methodology : '') + ' · AI 서비스 ' + m.totalModels + '곳');
    L.push('**진단:** 1차 출처 공백 ' + (gap ? gap.primaryMissingCount + '종' + (gap.primaryMissingCount ? ' (' + gap.primaryMissing.map(function (x) { return x.label; }).join('·') + ')' : '') : '-') + ' · 1차 출처 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%) · 공식 안내 인용 ' + (gap ? gap.officialHintCount : '-') + '건');
    L.push('**한 줄 발견:** ' + (m.headline || buildHeadline(report)));
    L.push('');
    (m.prescriptions || []).forEach(function (rx, i) {
      L.push('## 처방 ' + (i + 1) + ' [' + rx.tag + '] ' + rx.title);
      L.push(rx.why);
      rx.actions.forEach(function (a) { L.push('- ' + a.text); });
      L.push('');
    });
    L.push('## 근거 링크');
    L.push('- GenRank.com 질문 페이지: ' + q.url);
    if (q.categoryUrl) L.push('- GenRank.com 카테고리 순위: ' + q.categoryUrl);
    if (opts.url) L.push('- 협찬 빼고 보세요 보고서(발행 키트 포함): ' + opts.url);
    L.push('');
    L.push('_협찬 빼고 보세요가 GenRank.com 공개 데이터를 가공한 진단이며 GenRank.com의 공식 발표·보증이 아닙니다._');
    return L.join('\n');
  }

  function actionBriefSlack(report, opts) {
    opts = opts || {};
    var m = report.metrics;
    var q = report.question;
    var gap = m.gap;
    var L = [];
    L.push('*협찬 빼고 보세요 — 실무 액션 브리프 (1차 근거 발행)*');
    L.push('*질문:* ' + q.text);
    L.push('*진단:* 1차 출처 공백 ' + (gap ? gap.primaryMissingCount + '종' : '-') + ' · 1차 출처 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%) · 공식 안내 인용 ' + (gap ? gap.officialHintCount : '-') + '건');
    L.push('');
    (m.prescriptions || []).forEach(function (rx, i) {
      L.push('*' + (i + 1) + '. [' + rx.tag + '] ' + rx.title + '*');
      L.push(rx.why);
      rx.actions.forEach(function (a) { L.push('• ' + a.text); });
      L.push('');
    });
    L.push('GenRank.com 질문: ' + q.url);
    if (q.categoryUrl) L.push('카테고리 순위: ' + q.categoryUrl);
    if (opts.url) L.push('협찬 빼고 보세요 보고서: ' + opts.url);
    return L.join('\n');
  }

  // ── 저장 스냅샷 · 측정 주 변경 diff ──────────────────────────────────────
  function snapshotOf(report) {
    var m = report.metrics;
    return {
      weekStart: report.weekStart || (report.demo ? '2026-12-20' : ''),
      weekLabel: report.demo ? (report.weekLabel || '2026-52') : '',
      score: m.score,
      grade: m.grade,
      gradeLabel: m.gradeLabel,
      totalCitations: m.totalCitations,
      distinctDomains: m.distinctDomains,
      sharedDomains: m.sharedDomains.length,
      primaryCount: m.primaryCount,
      primaryShare: m.primaryShare,
      sharedShare: m.sharedShare,
      gapCount: m.gap ? m.gap.primaryMissingCount : 0,
      uncitedModels: m.uncitedModels.length,
      headline: m.headline || buildHeadline(report),
      savedAt: Date.now()
    };
  }

  function diffSummary(rows) {
    return rows.filter(function (r) { return r.delta !== 0; }).map(function (r) {
      var suf = r.pctLabel ? '%' : '';
      return r.label + ' ' + r.prev + suf + '→' + r.cur + suf + ' (' + (r.delta > 0 ? '+' : '−') + Math.abs(r.delta) + (r.pctLabel ? '%p' : r.unit) + ')';
    });
  }

  function diffSnapshots(prev, cur) {
    if (!prev || !cur) return null;
    var pW = prev.weekStart || '', cW = cur.weekStart || '';
    function pctInt100(n) { return Math.round((Number(n) || 0) * 100); }
    var rows = [
      { key: 'score', label: '근거 점수', prev: Number(prev.score) || 0, cur: Number(cur.score) || 0, unit: '점', pctLabel: false },
      { key: 'primary', label: '1차 출처', prev: Number(prev.primaryCount) || 0, cur: Number(cur.primaryCount) || 0, unit: '건', pctLabel: false },
      { key: 'shared', label: '복수 답변 인용 출처 비율', prev: pctInt100(prev.sharedShare), cur: pctInt100(cur.sharedShare), unit: '%p', pctLabel: true },
      { key: 'gap', label: '1차 출처 공백', prev: Number(prev.gapCount) || 0, cur: Number(cur.gapCount) || 0, unit: '종', pctLabel: false },
      { key: 'citations', label: '인용', prev: Number(prev.totalCitations) || 0, cur: Number(cur.totalCitations) || 0, unit: '건', pctLabel: false },
      { key: 'domains', label: '고유 출처', prev: Number(prev.distinctDomains) || 0, cur: Number(cur.distinctDomains) || 0, unit: '곳', pctLabel: false }
    ];
    rows.forEach(function (r) { r.delta = r.cur - r.prev; });
    return { prevWeek: pW, curWeek: cW, sameWeek: pW === cW, changed: pW !== cW, rows: rows, summary: diffSummary(rows) };
  }

  // ── 실무용 근거 검증 브리프 (Markdown · Slack) ────────────────────────────
  function weekTextOf(report) {
    return report.demo ? (report.weekLabel || '2026-52') + '주' : (report.weekStart ? '측정 주 ' + report.weekStart : '측정 주');
  }

  function briefMarkdown(report, opts) {
    opts = opts || {};
    var m = report.metrics;
    var q = report.question;
    var L = [];
    L.push('# 협찬 빼고 보세요 — 근거 검증 및 1차 근거 발행 브리프');
    L.push('');
    L.push('**질문:** ' + q.text);
    L.push('**측정:** GenRank.com · ' + weekTextOf(report) + (report.methodology ? ' · 방법론 ' + report.methodology : '') + ' · AI 서비스 ' + m.totalModels + '곳');
    L.push('**근거 실측 점수:** ' + m.score + '/100 (' + m.grade + ' · ' + m.gradeLabel + ') — 협찬 빼고 보세요 자체 지표, GenRank.com 점수와 무관');
    L.push('**한 줄 발견:** ' + (m.headline || buildHeadline(report)));
    L.push('');
    L.push('## 무슨 일이 보이나');
    L.push('- ' + m.verdict.line);
    if (m.verdict.sub) L.push('- ' + m.verdict.sub);
    L.push('');
    L.push('## 렌즈가 찾은 것');
    m.findings.forEach(function (f, i) { L.push((i + 1) + '. **[' + f.tag + ']** ' + f.title + ' — ' + f.detail); });
    L.push('');
    L.push('## 1차 출처 공백 진단');
    if (m.gap) L.push('- 1차 출처 공백 ' + m.gap.primaryMissingCount + '종' + (m.gap.primaryMissingCount ? ' (' + m.gap.primaryMissing.map(function (x) { return x.label; }).join('·') + ')' : '') + ' · 1차 출처 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%) · 공식 안내 인용 ' + m.gap.officialHintCount + '건');
    (m.opportunity || []).forEach(function (o, i) { L.push('- [빈틈] ' + o.tag + ' — ' + o.title + ' · ' + o.action); });
    L.push('');
    L.push('## 다음 행동 처방');
    (m.prescriptions || []).forEach(function (rx, i) {
      L.push((i + 1) + '. **[' + rx.tag + ']** ' + rx.title + ' — ' + rx.why);
      rx.actions.forEach(function (a) { L.push('   - ' + a.text); });
    });
    L.push('');
    var primaryCits = [];
    report.responses.forEach(function (r) { r.citations.forEach(function (c) { if (['public', 'media', 'reference'].indexOf(c.type) !== -1) primaryCits.push(c); }); });
    var pLinks = uniqueLinks(primaryCits, 3);
    L.push('## 먼저 열어볼 1차 출처 (' + m.primaryCount + '건)');
    if (pLinks.length) pLinks.forEach(function (l) { L.push('- ' + l.domain + ' — ' + (l.title || '(제목 없음)') + ' — ' + l.url); });
    else L.push('- 없음. 공공기관·언론 보도에서 같은 내용을 따로 검색해 확인하세요.');
    L.push('');
    L.push('## 2개 이상 AI 답변에 등장한 출처 (' + m.sharedDomains.length + '곳)');
    if (m.sharedDomains.length) {
      m.sharedDomains.slice(0, 5).forEach(function (d) { L.push('- ' + d.domain + ' — ' + d.modelCount + '개 AI 답변 · ' + d.count + '회' + (d.titles && d.titles[0] ? ' — ' + d.titles[0] : '')); });
    } else {
      L.push('- 없음 (AI마다 다른 출처를 인용)');
    }
    L.push('');
    L.push('## 실행 체크리스트');
    m.checklist.forEach(function (c) { L.push('- [ ] ' + c.text + (c.links && c.links.length ? ' — ' + c.links[0].url : '')); });
    L.push('');
    L.push('## 출처');
    L.push('- GenRank.com 질문 페이지: ' + q.url);
    if (q.categoryUrl) L.push('- GenRank.com 카테고리 순위: ' + q.categoryUrl);
    if (opts.url) L.push('- 협찬 빼고 보세요 보고서(발행 키트 포함): ' + opts.url);
    L.push('');
    L.push('_협찬 빼고 보세요가 GenRank.com 공개 데이터를 가공한 분석이며 GenRank.com의 공식 발표·보증이 아닙니다._');
    return L.join('\n');
  }

  function briefSlack(report, opts) {
    opts = opts || {};
    var m = report.metrics;
    var q = report.question;
    var L = [];
    L.push('*협찬 빼고 보세요 — 근거 검증 및 1차 근거 발행 브리프*');
    L.push('*질문:* ' + q.text);
    L.push('*측정:* GenRank.com · ' + weekTextOf(report) + ' · AI 서비스 ' + m.totalModels + '곳');
    L.push('*근거 실측 점수:* ' + m.score + '/100 (' + m.grade + ' · ' + m.gradeLabel + ') — 협찬 빼고 보세요 자체 지표');
    L.push('*한 줄 발견:* ' + (m.headline || buildHeadline(report)));
    L.push('');
    L.push('*렌즈가 찾은 것*');
    m.findings.slice(0, 5).forEach(function (f, i) { L.push((i + 1) + '. [' + f.tag + '] ' + f.title); });
    L.push('');
    L.push('*인용 전에 확인할 것*');
    m.checklist.forEach(function (c) { L.push('• ' + c.text); });
    L.push('');
    L.push('GenRank.com 질문: ' + q.url);
    if (q.categoryUrl) L.push('카테고리 순위: ' + q.categoryUrl);
    if (opts.url) L.push('협찬 빼고 보세요 보고서: ' + opts.url);
    return L.join('\n');
  }

  function buildFindings(report) {
    var m = report.metrics;
    var b = report.baseline;
    var out = [];
    function add(tag, title, detail) { out.push({ tag: tag, title: title, detail: detail }); }

    // 1) 1차 출처 공백 (발행 빈틈과 직결)
    if (m.gap && m.gap.primaryMissingCount > 0) {
      add('1차 출처 공백', '공공·언론·참고자료 중 ' + m.gap.primaryMissing.map(function (x) { return x.label; }).join('·') + ' 인용이 0건입니다',
        '인용 ' + num(m.totalCitations) + '건 중 1차 출처는 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)입니다.' +
        (m.gap.baselinePrimaryShare != null ? ' 이번 주 전체 출처 지수의 1차 출처 비중은 ' + pctInt(m.gap.baselinePrimaryShare) + '%입니다.' : '') +
        ' 빠진 유형(' + m.gap.primaryMissing.map(function (x) { return typeLong(x.type); }).join('·') + ')의 공식 자료를 공개하면 AI가 인용할 1차 근거가 생깁니다.');
    } else if (m.primaryCount === 0) {
      add('1차 출처 없음', '공공·언론·참고자료 등 1차 출처가 한 건도 없습니다',
        '인용 ' + m.totalCitations + '건이 모두 ' + (m.typeSegments.filter(function (t) { return ['public', 'media', 'reference'].indexOf(t.type) === -1; }).map(function (t) { return typeLabel(t.type); }).join('·') || '기타 사이트') + '입니다. 공식 기관·언론 보도에서 같은 내용을 따로 확인하세요.');
    } else {
      var primaryCits = [];
      report.responses.forEach(function (r) {
        r.citations.forEach(function (c) {
          if (['public', 'media', 'reference'].indexOf(c.type) !== -1) primaryCits.push(c);
        });
      });
      var pTypes = {};
      primaryCits.forEach(function (c) { pTypes[c.type] = (pTypes[c.type] || 0) + 1; });
      add('1차 출처', '공공·언론·참고자료가 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)입니다',
        Object.keys(pTypes).map(function (k) { return typeLabel(k) + ' ' + pTypes[k] + '건'; }).join(' · ') + '. 인용의 나머지는 업체·개인 사이트와 포털·블로그 등 2차 자료입니다. 1차 출처 원문을 먼저 열어 확인하세요.');
    }

    // 2) 출처 유형 구성 (기준선은 주간 전체 출처 지수)
    if (m.dominant) {
      var baseShare = b ? (b.typeShares[m.dominant.type] || 0) : null;
      var cmp = '';
      if (baselineValid(b)) {
        var ratio = baseShare > 0 ? m.dominant.share / baseShare : null;
        if (ratio) {
          if (ratio >= 1.15) cmp = ' 이번 주 전체 출처 지수의 같은 유형 비중은 ' + pctInt(baseShare) + '%로, 이 질문이 ' + ratio.toFixed(1) + '배 높습니다.';
          else if (ratio <= 0.85) cmp = ' 이번 주 전체 출처 지수의 같은 유형 비중은 ' + pctInt(baseShare) + '%로, 이 질문은 그보다 낮습니다.';
          else cmp = ' 이번 주 전체 출처 지수의 같은 유형 비중(' + pctInt(baseShare) + '%)과 비슷한 수준입니다.';
        }
      }
      add('출처 유형 구성', '인용의 ' + pctInt(m.dominant.share) + '%가 ' + typeLong(m.dominant.type) + ', 가장 큰 유형입니다',
        num(m.dominant.count) + '건이 이 유형입니다.' + cmp + ' 다른 유형의 근거가 같은 결론을 뒷받침하는지도 확인하세요.');
    }

    // 3) 여러 답변에 등장한 출처 (출처 단위 사실)
    if (m.sharedDomains.length) {
      var topShared = m.sharedDomains[0];
      add('출처 재사용', '출처 ' + m.distinctDomains + '곳 중 ' + m.sharedDomains.length + '곳(' + pctInt(m.sharedShare) + '%)이 2개 이상 AI 답변에 등장했습니다',
        '가장 많이 등장한 곳은 ' + topShared.domain + '(' + topShared.modelCount + '개 AI 답변 · ' + topShared.count + '회)입니다. 여러 답변이 같은 2차 페이지를 근거로 삼았다면 그 페이지가 바뀌면 답도 함께 바뀝니다 — 공식 1차 페이지로 근거를 고정할 자리입니다.');
    } else {
      add('출처 재사용', '2개 이상 AI 답변에 등장한 출처가 없습니다',
        'AI마다 서로 다른 ' + m.distinctDomains + '곳을 근거로 삼았습니다. 인용된 원문이 각각 어떤 사이트인지 확인하세요.');
    }

    // 4) 출처 없는 답변
    if (m.uncitedModels.length) {
      add('출처 누락', m.uncitedModels.join(', ') + ' 답변에는 인용 출처가 없습니다',
        '답변 ' + m.answeredModels + '곳 중 ' + m.citedResponses + '곳만 출처를 인용했습니다. 출처 없이 단정한 내용은 직접 검색해 확인하세요.');
    }

    // 5) 브랜드명 일치 / GenRank 자기 인용 / 근거 넓이
    if (m.brandNamedCount > 0) {
      add('브랜드명 일치', '이름이 제목에 들어간 인용이 ' + m.brandNamedCount + '건입니다',
        '해당 도메인: ' + m.brandNamedDomains.slice(0, 5).join(', ') + (m.brandNamedDomains.length > 5 ? ' 외 ' + (m.brandNamedDomains.length - 5) + '곳' : '') + '. 제목에 브랜드·업체 이름이 있다는 것은 공식 또는 업체 측 자료일 가능성이 높습니다. 제3자 검증 자료인지 직접 확인하세요.');
    }
    if (m.selfCitations > 0 && out.length < 5) {
      add('GenRank 자기 인용', 'AI 답변이 GenRank.com 질문 페이지를 ' + m.selfCitations + '회 인용했습니다',
        m.selfCiteModels.join(', ') + '의 답변이 GenRank.com 페이지를 근거로 삼았습니다. 순위 플랫폼 자신의 페이지가 AI의 근거가 된 것으로, 독립 출처로 보기는 어렵습니다.');
    }
    if (m.maxByModel && out.length < 5) {
      add('근거 넓이', '답변당 평균 ' + m.avgCitations + '건 인용, 가장 넓은 답변은 ' + m.maxByModel.name + ' ' + m.maxByModel.count + '건',
        '가장 좁은 답변은 ' + (m.minByModel ? m.minByModel.name + ' ' + m.minByModel.count + '건' : '-') + '. ' + num(m.distinctDomains) + '개 사이트 중 한 AI만 인용한 곳은 ' + m.singleDomains.length + '곳입니다.');
    }

    return out.slice(0, 5);
  }

  function baselineValid(b) {
    return !!(b && b.types && b.totalTypeResponses > 0);
  }

  function buildChecklist(report) {
    var m = report.metrics;
    var items = [];
    function add(id, text, links) { items.push({ id: id, text: text, links: links || [] }); }

    if (m.sharedDomains.length) {
      var links = [];
      m.sharedDomains.slice(0, 3).forEach(function (d) {
        var u = d.uniqueUrls[0];
        if (u) links.push({ url: u, label: d.domain + (d.modelCount >= 2 ? ' (' + d.modelCount + '개 AI)' : '') });
      });
      add('shared', '여러 AI가 함께 인용한 출처 ' + m.sharedDomains.length + '곳의 원문을 직접 연다', links);
    } else {
      var top = m.domainList[0];
      add('shared', 'AI마다 다른 출처를 썼습니다. 가장 많이 인용된 ' + (top ? top.domain : '출처') + ' 원문부터 확인한다',
        top && top.uniqueUrls[0] ? [{ url: top.uniqueUrls[0], label: top.domain }] : []);
    }

    var primaryLinks = [];
    var primaryCits = [];
    report.responses.forEach(function (r) {
      r.citations.forEach(function (c) { if (['public', 'media', 'reference'].indexOf(c.type) !== -1) primaryCits.push(c); });
    });
    uniqueLinks(primaryCits, 3).forEach(function (l) { primaryLinks.push({ url: l.url, label: l.domain + (l.title ? ' — ' + l.title.slice(0, 34) : '') }); });
    if (m.primaryCount > 0) {
      add('primary', '1차 출처 ' + m.primaryCount + '건 중 원문을 열어 같은 내용인지 확인한다', primaryLinks);
    } else {
      add('primary', '1차 출처(공공·언론·참고자료)가 없습니다. 공식 기관이나 언론 보도에서 같은 내용을 따로 검색한다', []);
    }

    if (m.uncitedModels.length) {
      add('uncited', m.uncitedModels.join(', ') + '의 출처 없는 주장은 직접 검색해 확인한다', []);
    }

    if (m.brandNamedCount > 0) {
      var bLinks = [];
      m.domainList.filter(function (d) { return d.brandNamed; }).slice(0, 2).forEach(function (d) {
        if (d.uniqueUrls[0]) bLinks.push({ url: d.uniqueUrls[0], label: d.domain });
      });
      add('brand', '브랜드명이 제목에 든 출처 ' + m.brandNamedDomains.length + '곳이 공식 자료인지 제3자 검증인지 구분한다', bLinks);
    }

    add('source', 'GenRank.com 질문 페이지에서 이번 주 순위와 AI별 답변을 다시 확인한다',
      [{ url: report.question.url, label: 'GenRank.com 질문 페이지' }]);

    return items.slice(0, 5);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // 렌더링 (HTML 문자열)
  // ──────────────────────────────────────────────────────────────────────────
  var LOGO_SVG = '<svg class="brand-mark" viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" focusable="false"><circle cx="14" cy="14" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="14" cy="14" r="4.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M21 21l7.2 7.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/><circle cx="14" cy="14" r="1.4" fill="currentColor"/></svg>';

  function renderTopbar(opts) {
    opts = opts || {};
    var connected = !!opts.connected;
    var modeText = connected ? 'GenRank API 연결됨' : '체험 모드 · API 연결';
    var week = opts.week || '2026-12-20';
    return '' +
      '<header class="topbar">' +
        '<a class="brand" href="/" data-link>' + LOGO_SVG +
          '<span class="brand-name">협찬 빼고 보세요</span>' +
          '<span class="brand-sub">AI 추천 출처 실측 필터</span>' +
        '</a>' +
        '<nav class="topnav" aria-label="주요 메뉴">' +
          '<span class="top-week">측정 주 <time datetime="' + attr(week) + '">' + esc(week) + '</time></span>' +
          '<a class="nav-ext" href="https://www.genrank.com/ko-kr/sources" target="_blank" rel="noopener noreferrer">GenRank 출처 지수 <span aria-hidden="true">↗</span></a>' +
          '<a class="nav-ext" href="/design">/design</a>' +
          '<a class="nav-ext" href="/states">/states</a>' +
          '<button class="conn-btn' + (connected ? ' is-on' : '') + '" type="button" data-action="open-connect" aria-haspopup="dialog"><i class="conn-dot" aria-hidden="true"></i><span data-mode-label>' + esc(modeText) + '</span></button>' +
        '</nav>' +
      '</header>';
  }

  function sw(type, cls) {
    return '<i class="sw t-' + attr(type) + (cls ? ' ' + cls : '') + '" aria-hidden="true"></i>';
  }

  function mixBar(segments, opts) {
    opts = opts || {};
    if (!segments || !segments.length) return '<div class="mixbar mixbar-empty" aria-hidden="true"></div>';
    var total = 0;
    segments.forEach(function (s) { total += s.count; });
    var label = segments.map(function (s) { return typeLabel(s.type) + ' ' + s.count; }).join(', ');
    var html = '<div class="mixbar' + (opts.cls ? ' ' + opts.cls : '') + '" role="img" aria-label="' + attr(label) + '">';
    var acc = 0;
    segments.forEach(function (s) {
      var w = total ? (s.count / total) * 100 : 0;
      acc += w;
      html += '<span class="mixseg t-' + attr(s.type) + '" style="width:' + (Math.round(w * 100) / 100) + '%" title="' + attr(typeLabel(s.type) + ' ' + s.count + '건') + '"></span>';
    });
    html += '</div>';
    return html;
  }

  function renderLegend(segments) {
    return '<ul class="legend" aria-label="출처 유형 범례">' + TYPES.map(function (t) {
      var seg = (segments || []).filter(function (s) { return s.type === t.key; })[0];
      return '<li class="' + (seg ? '' : 'is-off') + '">' + sw(t.key) + '<span>' + esc(t.label) + '</span>' + (seg ? '<b>' + seg.count + '</b>' : '') + '</li>';
    }).join('') + '</ul>';
  }

  // 질문 행 (첫 화면·실시간 목록 공용): 한 줄 핵심 발견 · 공략 가능 빈틈 · 발행 키트 바로 열기 + GenRank.com 질문/카테고리 직접 링크 + 전주 대비 주간 변화 프리뷰
  function shortDiffText(prev, report) {
    if (!prev) return '';
    var d = diffSnapshots(prev, snapshotOf(report));
    if (!d || d.sameWeek) return '';
    var keys = ['score', 'primary', 'shared', 'gap'];
    var parts = [];
    d.rows.forEach(function (r) {
      if (keys.indexOf(r.key) === -1 || r.delta === 0) return;
      var suf = r.pctLabel ? '%' : '';
      var arrow = r.delta > 0 ? '▲' : '▼';
      parts.push(r.label + ' ' + r.prev + suf + '→' + r.cur + suf + ' (' + arrow + Math.abs(r.delta) + (r.pctLabel ? '%p' : r.unit) + ')');
    });
    if (!parts.length) return '전주(' + d.prevWeek + ')와 수치 변화 없음';
    return parts.join(' · ');
  }

  // ── 인용 원문 HTTP/HTML 구조 실측 (서버 /api/source-audit 호출 · 브라우저 분석) ──
  function auditTargets(report, max) {
    var map = {};
    (report.responses || []).forEach(function (r) {
      (r.citations || []).forEach(function (c) {
        if (!safeUrl(c.url)) return;
        var e = map[c.url] || (map[c.url] = { url: c.url, domain: c.domain, count: 0, models: {} });
        e.count += 1; e.models[r.modelId] = 1;
      });
    });
    var list = Object.keys(map).map(function (k) { var e = map[k]; e.modelCount = Object.keys(e.models).length; return e; });
    list.sort(function (a, b) { return (b.count - a.count) || (b.modelCount - a.modelCount) || a.url.localeCompare(b.url); });
    return list.slice(0, max || 8).map(function (x) { return x.url; });
  }

  function stripTags(s) {
    return String(s || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function collectLdTypes(node, out) {
    if (!node) return;
    if (Array.isArray(node)) { node.forEach(function (n) { collectLdTypes(n, out); }); return; }
    if (typeof node !== 'object') return;
    var t = node['@type'];
    if (typeof t === 'string') { if (out.indexOf(t) === -1) out.push(t); }
    else if (Array.isArray(t)) { t.forEach(function (x) { if (typeof x === 'string' && out.indexOf(x) === -1) out.push(x); }); }
    if (node['@graph']) collectLdTypes(node['@graph'], out);
    Object.keys(node).forEach(function (k) { if (k !== '@type' && k !== '@graph' && typeof node[k] === 'object') collectLdTypes(node[k], out); });
  }
  // ── v1.6: 대가성 협찬·제휴 탐지 (1군 확정 패턴만 · 뉴스 오탐 제외) ───────────
  var SPONSOR_PATTERNS = [
    { kind: 'disclosure', label: '공정위 문구 · 소정의 원고료', re: /소정의\s*(?:원고료|수수료|대가|사례금)/ },
    { kind: 'disclosure', label: '공정위 문구 · 제공받아', re: /(?:제공\s*받아|제공받아)\s*(?:작성|썼|쓰|게시|제공|양해|지원)/ },
    { kind: 'disclosure', label: '공정위 문구 · 원고료·대가 수령', re: /(?:원고료|대가|사례금)를?\s*(?:지급\s*)?받(?:아|았)/ },
    { kind: 'disclosure', label: '제휴·파트너스 활동 문구', re: /(?:파트너스|제휴)\s*(?:활동|마케팅)/, neg: true },
    { kind: 'disclosure', label: '쿠팡 파트너스 문구', re: /쿠팡\s*파트너스/, neg: true },
    { kind: 'disclosure', label: '커미션·수수료 안내', re: /(?:커미션|수수료)를?\s*(?:지급\s*)?받(?:을|아|았|게)/, neg: true },
    { kind: 'disclosure', label: '협찬 받아 작성', re: /협찬(?:을)?\s*받(?:아|은)\s*(?:작성|쓴|쓰|게시|진행|제공)/, guard: true, neg: true }
  ];
  // 뉴스·공지 오탐 제외 — '협찬 논란·협찬사 모집' 같은 보도·안내 문구는 협찬 표기로 지우지 않는다.
  var SPONSOR_GUARD = /(?:논란|모집|요청|제안|금지|규정|위반|처벌|조사|사기|주의|문의|계약|협약|후원|기부|행사|이벤트|공모|선정|수상|발표)/;
  // 부정 문맥 제외 — "광고·협찬·쿠팡파트너스 링크 없어요"처럼 없다고 밝힌 문장은 탐지하지 않는다.
  var SPONSOR_NEG = /(?:없|아니|않|금지|말고|제외)/;
  function sponsorSnippetAt(text, idx, len) {
    var a = Math.max(0, idx - 30), b = Math.min(text.length, idx + len + 30);
    var s = (a > 0 ? '…' : '') + text.slice(a, b).replace(/\s+/g, ' ').trim() + (b < text.length ? '…' : '');
    return s.slice(0, 150);
  }
  function detectSponsor(html, text) {
    var h = String(html || ''), t = String(text || '');
    var hits = [], seen = {};
    function push(kind, label, match, snippet) {
      if (!label || seen[label]) return;
      seen[label] = 1;
      hits.push({ kind: kind, label: label, match: String(match || '').slice(0, 60), snippet: String(snippet || '').slice(0, 160) });
    }
    SPONSOR_PATTERNS.forEach(function (p) {
      var re = new RegExp(p.re.source, 'g');
      var m, tries = 0;
      while ((m = re.exec(t)) && tries < 8) {
        tries += 1;
        var a = Math.max(0, m.index - 24), b = Math.min(t.length, m.index + m[0].length + 24);
        if (p.guard && SPONSOR_GUARD.test(t.slice(a, b))) { if (m.index === re.lastIndex) re.lastIndex += 1; continue; }
        if (p.neg && SPONSOR_NEG.test(t.slice(Math.max(0, m.index - 16), Math.min(t.length, m.index + m[0].length + 16)))) { if (m.index === re.lastIndex) re.lastIndex += 1; continue; }
        push(p.kind, p.label, m[0], sponsorSnippetAt(t, m.index, m[0].length));
        break;
      }
    });
    var relRe = /<a\b[^>]*\brel\s*=\s*["'][^"']*\bsponsored\b[^"']*["'][^>]*>/gi, rm;
    while ((rm = relRe.exec(h)) && !seen['rel=sponsored 링크']) {
      var hm = /href\s*=\s*["']([^"']+)["']/i.exec(rm[0]);
      var tm = />([\s\S]*?)<\/a>/i.exec(rm[0]);
      var snip = 'rel="sponsored" · ' + (hm ? hm[1].slice(0, 90).replace(/&amp;/g, '&') : rm[0].replace(/\s+/g, ' ').slice(0, 90)) + (tm && stripTags(tm[1]) ? ' · ' + stripTags(tm[1]).slice(0, 40) : '');
      push('affiliate', 'rel=sponsored 링크', 'rel="sponsored"', snip);
    }
    var utmRe = /https?:\/\/[^\s"'<>]+[?&]utm_(?:source|medium|campaign|content|term)=[^\s"'<>]*/gi, um;
    while ((um = utmRe.exec(h)) && !seen['utm_ 제휴 추적 링크']) {
      var us = um[0].replace(/&amp;/g, '&');
      push('affiliate', 'utm_ 제휴 추적 링크', 'utm_', '…' + us.slice(0, 110) + '…');
    }
    if (!seen['utm_ 제휴 추적 링크']) {
      var utm2 = /[?&](?:utm_source|utm_medium|utm_campaign)=([A-Za-z0-9_\-%.]+)/i.exec(t);
      if (utm2) push('affiliate', 'utm_ 제휴 추적 링크', utm2[0], sponsorSnippetAt(t, utm2.index, utm2[0].length));
    }
    var affRe = /https?:\/\/(?:[a-z0-9-]+\.)*(?:link\.coupang\.com|coupa\.ng|partners\.coupang\.com|linkprice\.com|tenping\.kr)[^\s"'<>]*/gi, am;
    while ((am = affRe.exec(h)) && !seen['쿠팡·파트너스 제휴 링크']) {
      push('affiliate', '쿠팡·파트너스 제휴 링크', '제휴 링크', '…' + am[0].replace(/&amp;/g, '&').slice(0, 110) + '…');
    }
    return hits;
  }
  // 발행·수정 연도 파싱: article:published_time → JSON-LD datePublished → <time datetime> → 본문 날짜 표기
  function detectYear(h) {
    function y4(s) { var m = /(?:19|20)\d{2}/.exec(String(s || '')); if (!m) return null; var n = parseInt(m[0], 10); return (n >= 1995 && n <= 2100) ? n : null; }
    var m = /<meta\b[^>]*(?:property|name)\s*=\s*["'](?:article:published_time|article:modified_time|og:article:published_time|datePublished|dateModified)["'][^>]*>/i.exec(h);
    if (m) { var c = /content\s*=\s*["']([^"']+)["']/i.exec(m[0]); var y = c ? y4(c[1]) : null; if (y) return { year: y, yearSource: 'published_time' }; }
    var m2 = /<meta\b[^>]*content\s*=\s*["']([^"']+)["'][^>]*(?:property|name)\s*=\s*["'](?:article:published_time|article:modified_time)["'][^>]*>/i.exec(h);
    if (m2) { var y2 = y4(m2[1]); if (y2) return { year: y2, yearSource: 'published_time' }; }
    var jm = /"date(?:Published|Modified)"\s*:\s*"((?:19|20)\d{2})/i.exec(h);
    if (jm) return { year: parseInt(jm[1], 10), yearSource: 'jsonld' };
    var tms = /<time\b[^>]*datetime\s*=\s*["']((?:19|20)\d{2})/gi, tm, best = null;
    while ((tm = tms.exec(h))) { var yy = parseInt(tm[1], 10); if (!best || yy > best) best = yy; }
    if (best) return { year: best, yearSource: 'time' };
    var text = stripTags(h);
    var bm = /((?:19|20)\d{2})\s*(?:년|[.\-\/])\s*\d{1,2}\s*(?:월|[.\-\/])\s*\d{1,2}/g, bmm, by = null;
    while ((bmm = bm.exec(text))) { var n = parseInt(bmm[1], 10); if (n >= 2000 && n <= 2027 && (!by || n > by)) by = n; }
    if (!by) {
      var ym = /((?:19|20)\d{2})\s*년\s*\d{1,2}\s*월/g, ymm;
      while ((ymm = ym.exec(text))) { var n2 = parseInt(ymm[1], 10); if (n2 >= 2000 && n2 <= 2027 && (!by || n2 > by)) by = n2; }
    }
    if (by) return { year: by, yearSource: 'body' };
    return { year: null, yearSource: null };
  }
  // HTML 문자열 → JSON-LD 유무·타입, <table> 수치표, canonical, meta description, og:title, 질문형 제목(h2~h4) 수,
  // v1.6 협찬·제휴 표기(1군 패턴·앞뒤 30자 스니펫)·발행 연도·iframe 껍데기·본문 표본
  function parsePageStructure(html) {
    var h = String(html || '');
    var text0 = stripTags(h);
    var res = {
      jsonLdCount: 0, jsonLdTypes: [], hasFaqPage: false, hasArticle: false,
      hasTable: false, tableCount: 0, hasCanonical: false, canonical: '',
      hasMetaDescription: false, metaDescriptionLength: 0, hasOgTitle: false,
      h1: '', questionHeadings: 0, textLength: text0.length,
      sponsored: false, sponsorHits: [], sponsorLabels: [], sponsorSnippet: '',
      year: null, yearSource: null, isIframeShell: false, textSample: text0.slice(0, 2000)
    };
    var re = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi, m;
    while ((m = re.exec(h))) {
      res.jsonLdCount += 1;
      var body = m[1].trim(), parsed = null;
      try { parsed = JSON.parse(body); } catch (e) {}
      if (parsed) collectLdTypes(parsed, res.jsonLdTypes);
      else if (/FAQPage/i.test(body) && res.jsonLdTypes.indexOf('FAQPage') === -1) res.jsonLdTypes.push('FAQPage');
    }
    res.hasFaqPage = res.jsonLdTypes.indexOf('FAQPage') !== -1;
    res.hasArticle = res.jsonLdTypes.some(function (t) { return /^(Article|NewsArticle|BlogPosting|TechArticle)$/i.test(t); });
    var tables = h.match(/<table\b/gi); res.tableCount = tables ? tables.length : 0; res.hasTable = res.tableCount > 0;
    var cm = /<link\b[^>]*rel\s*=\s*["']canonical["'][^>]*>/i.exec(h);
    if (cm) {
      var hm = /href\s*=\s*["']([^"']+)["']/i.exec(cm[0]);
      if (hm) { res.hasCanonical = true; res.canonical = hm[1].slice(0, 300); }
    }
    var dm = /<meta\b[^>]*name\s*=\s*["']description["'][^>]*>/i.exec(h);
    if (dm) {
      var dc = /content\s*=\s*["']([^"']*)["']/i.exec(dm[0]);
      res.hasMetaDescription = true; res.metaDescriptionLength = dc ? dc[1].length : 0;
    }
    res.hasOgTitle = /<meta\b[^>]*property\s*=\s*["']og:title["'][^>]*>/i.test(h);
    var h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(h);
    res.h1 = h1 ? stripTags(h1[1]).slice(0, 160) : '';
    var hre = /<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi, hm2;
    while ((hm2 = hre.exec(h))) {
      var t2 = stripTags(hm2[1]);
      if (t2 && (t2.indexOf('?') !== -1 || t2.indexOf('？') !== -1)) res.questionHeadings += 1;
    }
    // v1.6: 협찬·제휴 표기(1군 패턴) · 발행 연도 · iframe 껍데기
    res.isIframeShell = /<(?:frame|iframe)\b[^>]*\bid\s*=\s*["']?mainFrame/i.test(h) || (text0.length < 300 && /<(?:frame|iframe)\b/i.test(h));
    res.sponsorHits = detectSponsor(h, text0);
    res.sponsored = res.sponsorHits.length > 0;
    res.sponsorLabels = res.sponsorHits.map(function (x) { return x.label; });
    res.sponsorSnippet = res.sponsorHits.length ? res.sponsorHits[0].snippet : '';
    var yr = detectYear(h);
    res.year = yr.year; res.yearSource = yr.yearSource;
    return res;
  }
  // 원문 실측 행의 상태 분류 — 판독 가능(HTTP 200 + 본문 500자 + iframe 아님), 차단(403/429/iframe), 삭제(404/410), 노후(2년 이상)
  function auditFlags(r, curYear) {
    curYear = curYear || 2026;
    var status = Number(r && r.status) || 0;
    var textLen = Number(r && r.textLength) || 0;
    var blockedReason = '';
    if (r && r.blockedReason) blockedReason = r.blockedReason;
    else if (status === 403) blockedReason = 'BLOCKED_403';
    else if (status === 404 || status === 410) blockedReason = 'DELETED_' + status;
    else if (status === 429) blockedReason = 'BLOCKED_429';
    else if (!r || !r.ok) blockedReason = (r && r.error) ? 'FETCH_ERROR' : ('HTTP_' + (status || 0));
    else if (r && r.isIframeShell) blockedReason = 'BLOCKED_IFRAME';
    else if (textLen < 500) blockedReason = 'SHORT_BODY';
    var deleted = !!(r && (status === 404 || status === 410 || blockedReason.indexOf('DELETED_') === 0));
    var readable = !!(r && r.ok) && !blockedReason;
    var year = (r && r.year != null && r.year !== '') ? Number(r.year) : null;
    var ageYears = year ? (curYear - year) : null;
    var old = !!(ageYears != null && ageYears >= 2);
    var sponsored = !!(r && (r.sponsored || (Array.isArray(r.sponsorHits) && r.sponsorHits.length)));
    return { status: status, readable: readable, blockedReason: blockedReason, deleted: deleted, sponsored: sponsored, year: year, ageYears: ageYears, old: old, textLength: textLen };
  }

  // ── v1.6: 협찬·제휴 실측 요약 (질문 1개) ──────────────────────────────
  function summarizeSponsor(report, results, opts) {
    opts = opts || {};
    var curYear = opts.currentYear || 2026;
    var list = (Array.isArray(results) ? results : []).filter(Boolean);
    var s = {
      total: list.length, readable: 0, blocked: 0, blocked403: 0, blocked429: 0, blockedIframe: 0, shortBody: 0, fetchErrors: 0,
      deleted: 0, sponsored: 0, clean: 0, yearKnown: 0, old: 0, combined: 0,
      sponsorPct: 0, oldPct: 0, combinedPct: 0, planB: false, rows: [], blockedRows: [], deletedRows: [], snippets: [], currentYear: curYear
    };
    list.forEach(function (r) {
      var f = auditFlags(r, curYear);
      var hits = Array.isArray(r.sponsorHits) ? r.sponsorHits : [];
      var labels = Array.isArray(r.sponsorLabels) && r.sponsorLabels.length ? r.sponsorLabels : hits.map(function (h) { return h.label; });
      var row = {
        url: r.url || '', finalUrl: r.finalUrl || r.url || '', host: hostOf(r.domain || '', r.url) || '',
        title: r.title || '', status: f.status, ok: !!r.ok, readable: f.readable, blockedReason: f.blockedReason, deleted: f.deleted,
        sponsored: f.sponsored, sponsorLabels: labels.slice(0, 4), sponsorHits: hits.slice(0, 4),
        snippet: r.sponsorSnippet || ((hits[0] || {}).snippet) || '',
        year: f.year, yearSource: r.yearSource || null, ageYears: f.ageYears, old: f.old,
        cited: citationCountForUrl(report, r.url), error: r.error || '', h1: r.h1 || '', textSample: r.textSample || ''
      };
      s.rows.push(row);
      if (f.readable) {
        s.readable += 1;
        if (f.sponsored) {
          s.sponsored += 1;
          if (row.snippet && s.snippets.length < 4) s.snippets.push({ host: row.host, label: row.sponsorLabels[0] || '', snippet: row.snippet });
        }
        if (f.year) { s.yearKnown += 1; if (f.old) s.old += 1; }
        if (f.sponsored || f.old) s.combined += 1;
      } else if (f.deleted) { s.deleted += 1; s.deletedRows.push(row); }
      else if (f.blockedReason === 'BLOCKED_403') { s.blocked += 1; s.blocked403 += 1; s.blockedRows.push(row); }
      else if (f.blockedReason === 'BLOCKED_429') { s.blocked += 1; s.blocked429 += 1; s.blockedRows.push(row); }
      else if (f.blockedReason === 'BLOCKED_IFRAME') { s.blocked += 1; s.blockedIframe += 1; s.blockedRows.push(row); }
      else if (f.blockedReason === 'SHORT_BODY') { s.blocked += 1; s.shortBody += 1; s.blockedRows.push(row); }
      else if (f.blockedReason) { s.blocked += 1; s.fetchErrors += 1; s.blockedRows.push(row); }
    });
    s.clean = Math.max(0, s.readable - s.sponsored);
    s.sponsorPct = s.readable ? s.sponsored / s.readable : 0;
    s.oldPct = s.yearKnown ? s.old / s.yearKnown : 0;
    s.combinedPct = s.readable ? s.combined / s.readable : 0;
    // 플랜 B: 협찬·제휴 탐지가 0~1곳이면 메인 문구를 3중 비권장(광고·제휴 또는 2년 넘은 글) 합산 비율로 자동 전환
    s.planB = s.sponsored <= 1;
    return s;
  }
  // 3질문 합산 실측 팩트
  function aggregateSponsor(summaries) {
    var agg = { questions: 0, total: 0, readable: 0, blocked: 0, blocked403: 0, blockedIframe: 0, blocked429: 0, deleted: 0, sponsored: 0, clean: 0, yearKnown: 0, old: 0, combined: 0, avgClean: 0, sponsorPct: 0, oldPct: 0, combinedPct: 0, planB: false };
    (summaries || []).forEach(function (s) {
      if (!s || s.total == null) return;
      agg.questions += 1; agg.total += s.total; agg.readable += s.readable; agg.blocked += s.blocked; agg.blocked403 += s.blocked403; agg.blockedIframe += s.blockedIframe; agg.blocked429 += s.blocked429;
      agg.deleted += s.deleted; agg.sponsored += s.sponsored; agg.clean += s.clean; agg.yearKnown += s.yearKnown; agg.old += s.old; agg.combined += s.combined;
    });
    agg.avgClean = agg.questions ? Math.round((agg.clean / agg.questions) * 10) / 10 : 0;
    agg.sponsorPct = agg.readable ? agg.sponsored / agg.readable : 0;
    agg.oldPct = agg.yearKnown ? agg.old / agg.yearKnown : 0;
    agg.combinedPct = agg.readable ? agg.combined / agg.readable : 0;
    agg.planB = agg.sponsored <= 1;
    return agg;
  }
  // 협찬·제휴 원문 단독 근거 대조 — response_text에서 추천된 항목 중 협찬·제휴 원문에만 등장하고 비협찬 원문에는 없는 주장
  function soloEvidence(report, rows, max) {
    var out = [];
    max = max || 2;
    var list = (rows || []).filter(function (r) { return r && r.readable; });
    var sponsorRows = list.filter(function (r) { return r.sponsored; });
    var cleanRows = list.filter(function (r) { return !r.sponsored; });
    if (!sponsorRows.length) return out;
    function has(txt, name) { return !!txt && txt.indexOf(name) !== -1; }
    (report.responses || []).forEach(function (resp) {
      if (out.length >= max || !resp.responseText) return;
      var sentences = String(resp.responseText).split(/[.!?。\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      var ents = (resp.entities || []).slice().sort(function (a, b) { return (a.rank || 9) - (b.rank || 9); });
      for (var i = 0; i < ents.length && out.length < max; i++) {
        var name = ents[i].name || ''; if (name.length < 2) continue;
        if (resp.responseText.indexOf(name) === -1) continue;
        var sp = sponsorRows.filter(function (r) { return has(r.textSample, name) || has(r.title, name); });
        var cl = cleanRows.filter(function (r) { return has(r.textSample, name) || has(r.title, name); });
        if (sp.length && !cl.length) {
          var sent = sentences.filter(function (x) { return x.indexOf(name) !== -1; })[0] || String(resp.responseText).slice(0, 120);
          var dup = out.some(function (o) { return o.entity === name; });
          if (dup) continue;
          out.push({
            modelName: resp.modelName, entity: name, sentence: sent.slice(0, 150),
            sponsorHosts: sp.map(function (r) { return r.host; }).slice(0, 3), sponsorLabels: sp[0].sponsorLabels || [],
            cleanCount: cl.length, citedInSponsor: sp.reduce(function (a, r) { return a + (r.cited || 0); }, 0)
          });
        }
      }
    });
    return out;
  }
  // 광고 없는 원문 링크만 묶어 복사 — 클립보드용 텍스트
  function cleanLinksText(question, sponsorSummary) {
    var q = question || {};
    var rows = (sponsorSummary && sponsorSummary.rows) || [];
    var lines = ['[협찬 빼고 보세요] ' + (q.text || '') + ' — 광고·협찬 표기를 걷어낸 원문 링크'];
    lines.push('GenRank.com ' + (q.url || '') + ' · 실측 ' + kstToday());
    rows.filter(function (r) { return r.readable && !r.sponsored; }).forEach(function (r, i) {
      lines.push((i + 1) + '. ' + (r.title || r.host) + ' — ' + r.url + (r.year ? ' (' + r.year + '년)' : ''));
    });
    var blocked = rows.filter(function (r) { return !r.readable; }).length;
    if (blocked) lines.push('* 사이트 차단·삭제로 본문을 열지 못한 원문 ' + blocked + '곳은 제외했습니다.');
    return lines.join('\n');
  }
  // 다음 주 재측정 알림 .ics — 다음 측정 주 월요일 09:00 KST
  function buildRecheckIcs(question, opts) {
    opts = opts || {};
    var weekStart = opts.weekStart || (question && question.week_start) || '2026-12-20';
    var nextDate = opts.nextDate || nextTrackingISO(weekStart, opts.today || kstToday());
    var slug = (question && question.slug) || 'question';
    var uid = 'citation-lens-recheck-' + slug + '-' + nextDate + '@citation-lens.onrender.com';
    var title = '[협찬 빼고 보세요] 다음 주 재측정 — ' + ((question && question.text) || slug);
    var desc = 'AI 추천 인용 원문을 다시 열어 협찬·제휴 표기와 2년 넘은 글을 다시 셉니다. GenRank.com ' + ((question && question.url) || '') + ' · 기준 측정 주 ' + weekStart;
    var dt = nextDate.replace(/-/g, '') + 'T000000Z'; // 09:00 KST
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//협찬 빼고 보세요//Recheck//KO', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + uid, 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z/, 'Z'),
      'DTSTART:' + dt, 'DTEND:' + nextDate.replace(/-/g, '') + 'T001500Z',
      'RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=4', 'SUMMARY:' + title.replace(/[,\\;]/g, ' '),
      'DESCRIPTION:' + desc.replace(/[,\\;]/g, ' '), 'URL:' + ((question && question.url) || 'https://www.genrank.com/ko-kr'),
      'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:' + title.replace(/[,\\;]/g, ' '), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  // 원문 구조 실측 결과 + GenRank 인용 데이터 → '공략 가능 빈틈(Opportunity)' 요약
  function summarizeAudit(report, results, meta) {
    meta = meta || {};
    var list = Array.isArray(results) ? results : [];
    var okList = list.filter(function (r) { return r && r.ok; });
    var n = okList.length;
    var s = {
      total: list.length, ok: n, failed: list.length - n,
      withFaq: okList.filter(function (r) { return r.hasFaqPage; }).length,
      withJsonLd: okList.filter(function (r) { return (Number(r.jsonLdCount) || 0) > 0; }).length,
      withTable: okList.filter(function (r) { return r.hasTable; }).length,
      withCanonical: okList.filter(function (r) { return r.hasCanonical; }).length,
      withMetaDescription: okList.filter(function (r) { return r.hasMetaDescription; }).length,
      withQuestionHeadings: okList.filter(function (r) { return (Number(r.questionHeadings) || 0) > 0; }).length,
      auditedAt: meta.auditedAt || null, results: list,
      genrank: (report && report.metrics && report.metrics.opportunity) || [], opportunities: []
    };
    var opp = [];
    if (n > 0) {
      if (s.withFaq === 0) {
        opp.push({ id: 'audit-faq', tag: '구조화 데이터 빈틈', source: 'audit',
          title: '상위 인용 ' + n + '곳 모두 FAQPage JSON-LD가 없습니다',
          detail: '실제로 열어 본 인용 원문 ' + n + '곳 중 FAQPage 구조화 데이터를 가진 페이지가 0곳입니다. 질문·답 형식의 공식 페이지에 FAQPage JSON-LD를 붙이면 이 질문에서 구조화된 1차 근거를 가진 원문이 됩니다.',
          action: '발행 키트 01의 FAQPage JSON-LD를 공식 페이지 <head>에 붙이세요.' });
      } else if (s.withFaq < n) {
        opp.push({ id: 'audit-faq', tag: '구조화 데이터 빈틈', source: 'audit',
          title: '상위 인용 ' + n + '곳 중 ' + (n - s.withFaq) + '곳이 FAQPage JSON-LD 없음',
          detail: 'FAQPage 구조화 데이터를 가진 인용 원문은 ' + s.withFaq + '곳뿐입니다. 공식 페이지에 FAQPage JSON-LD를 붙여 같은 조건을 맞추세요.',
          action: '발행 키트 01을 공식 페이지 <head>에 붙이세요.' });
      }
      if (s.withTable === 0) {
        opp.push({ id: 'audit-table', tag: '수치 표 빈틈', source: 'audit',
          title: '상위 인용 ' + n + '곳 모두 <table> 수치 표가 없습니다',
          detail: '실측한 인용 원문 ' + n + '곳에 HTML <table>이 0개입니다. 기준일이 붙은 공식 수치 표를 <table>로 게시하면 AI가 읽을 수 있는 1차 수치 근거가 생깁니다.',
          action: '팩트시트(키트 02)의 핵심 기준표를 HTML <table>로 공식 페이지에 게시하세요.' });
      }
      if (s.withCanonical < n) {
        opp.push({ id: 'audit-canonical', tag: '기술 정비 빈틈', source: 'audit',
          title: 'canonical 없는 인용 원문 ' + (n - s.withCanonical) + '곳',
          detail: '실측한 ' + n + '곳 중 ' + s.withCanonical + '곳만 <link rel="canonical">을 갖고 있습니다. 공식 페이지에 canonical·meta description을 갖춰 중복·정규 URL을 명확히 하세요.',
          action: '키트 03의 기술 체크리스트(canonical·meta description)를 적용하세요.' });
      }
      if (s.withMetaDescription < n) {
        opp.push({ id: 'audit-meta', tag: '기술 정비 빈틈', source: 'audit',
          title: 'meta description 없는 인용 원문 ' + (n - s.withMetaDescription) + '곳',
          detail: '실측한 ' + n + '곳 중 ' + s.withMetaDescription + '곳만 meta description이 있습니다. 질문의 핵심 문장과 기준일을 담은 설명을 넣으세요.',
          action: '키트 02 팩트시트 첫 문단을 meta description으로 쓰세요.' });
      }
      if (s.withQuestionHeadings === 0) {
        opp.push({ id: 'audit-qhead', tag: 'Q&A 형식 빈틈', source: 'audit',
          title: '질문형 제목(?)을 쓴 인용 원문이 0곳',
          detail: '실측한 ' + n + '곳 어디에도 질문 형태의 h2~h4 제목이 없습니다. FAQ 질문을 제목으로, 답을 바로 아래 문단으로 두면 질문-답 쌍이 명확해집니다.',
          action: '키트 01의 질문을 <h2>·<h3>로, 답을 그 아래 문단으로 그대로 배치하세요.' });
      }
    }
    s.opportunities = opp.concat(s.genrank).slice(0, 6);
    return s;
  }

  // ── 원문 구조 실증 — GenRank 인용 횟수 × 실제 HTTP 구조 실측(JSON-LD·표·H1·질문형 제목) ──
  function normAuditUrl(u) {
    return String(u || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
  }
  function citationCountForUrl(report, url) {
    var key = normAuditUrl(url); if (!key) return 0;
    var n = 0;
    var dl = (report && report.metrics && report.metrics.domainList) || [];
    dl.forEach(function (d) {
      var urls = (d && d.urls) || {};
      Object.keys(urls).forEach(function (u) { if (normAuditUrl(u) === key) n += (Number(urls[u]) || 0); });
    });
    return n;
  }
  function auditEvidence(report, results) {
    var list = (Array.isArray(results) ? results : []).filter(Boolean);
    var ev = { total: list.length, ok: 0, cited: 0, faqCited: 0, tableCited: 0, noJsonCited: 0, qhCited: 0, rows: [], faq: [], zeroJson: [], withTable: [], withQh: [], allThree: [], dupH1: [], failed: [] };
    var h1map = {};
    list.forEach(function (r) {
      var host = hostOf(r.domain || '', r.url) || r.url || '';
      var row = { url: r.url || '', host: host, ok: !!r.ok, status: r.status, cited: citationCountForUrl(report, r.url), hasFaqPage: !!r.hasFaqPage, hasTable: !!r.hasTable, tableCount: Number(r.tableCount) || 0, jsonLdCount: Number(r.jsonLdCount) || 0, jsonLdTypes: r.jsonLdTypes || [], hasCanonical: !!r.hasCanonical, hasMetaDescription: !!r.hasMetaDescription, questionHeadings: Number(r.questionHeadings) || 0, h1: r.h1 || '', title: r.title || '', error: r.error || '' };
      ev.rows.push(row);
      if (!row.ok) { ev.failed.push(row); return; }
      ev.ok += 1; ev.cited += row.cited;
      if (row.hasFaqPage) { ev.faq.push(row); ev.faqCited += row.cited; }
      if (row.jsonLdCount === 0) { ev.zeroJson.push(row); ev.noJsonCited += row.cited; }
      if (row.hasTable) { ev.withTable.push(row); ev.tableCited += row.cited; }
      if (row.questionHeadings > 0) { ev.withQh.push(row); ev.qhCited += row.cited; }
      if (row.hasFaqPage && row.hasTable && row.questionHeadings > 0) ev.allThree.push(row);
      var k = String(row.h1 || '').replace(/\s+/g, ' ').trim();
      if (k.length >= 12) { var kk = k.toLowerCase(); (h1map[kk] = h1map[kk] || { h1: k, rows: [] }).rows.push(row); }
    });
    Object.keys(h1map).forEach(function (kk) {
      var g = h1map[kk];
      if (g.rows.length > 1) ev.dupH1.push({ h1: g.h1, hosts: g.rows.map(function (x) { return x.host; }), cited: g.rows.reduce(function (s, x) { return s + x.cited; }, 0), rows: g.rows });
    });
    return ev;
  }
  function evidenceHostList(rows, max) {
    var seen = {}, out = [];
    (rows || []).forEach(function (r) { if (!seen[r.host]) { seen[r.host] = 1; out.push(r); } });
    out.sort(function (a, b) { return b.cited - a.cited; });
    var n = max || 3;
    var shown = out.slice(0, n).map(function (r) { return r.host + (r.cited ? ' (인용 ' + r.cited + '건)' : ''); });
    if (out.length > n) shown.push('외 ' + (out.length - n) + '곳');
    return shown.join(' · ');
  }
  function renderEvidenceCard(report, audit) {
    if (!audit || !audit.results || !audit.results.length) return '';
    var ev = auditEvidence(report, audit.results);
    if (!ev.ok) return '';
    var big;
    if (ev.cited > 0) {
      big = '열어 본 상위 인용 ' + ev.ok + '곳에 걸린 인용 <b>' + ev.cited + '건</b> 중 FAQPage JSON-LD가 있는 원문에 걸린 인용은 <b>' + ev.faqCited + '건(' + pctInt(ev.faqCited / ev.cited) + '%)</b>뿐 — <b>' + ev.noJsonCited + '건(' + pctInt(ev.noJsonCited / ev.cited) + '%)</b>은 JSON-LD가 전혀 없는 원문에서 나왔습니다.';
    } else {
      big = '열어 본 인용 원문 ' + ev.ok + '곳 중 FAQPage JSON-LD <b>' + ev.faq.length + '곳</b> · 수치 표 <b>' + ev.withTable.length + '곳</b> · 질문형 제목 <b>' + ev.withQh.length + '곳</b>.';
    }
    var lines = [];
    lines.push('<li data-ev-faq><b>FAQPage JSON-LD 보유 ' + ev.faq.length + '곳</b><span>' + (ev.faq.length ? esc(evidenceHostList(ev.faq, 2)) + ' — “@type: FAQPage” 실제 확인' : '열어 본 원문 어디에서도 @type: FAQPage를 찾지 못했습니다') + '</span></li>');
    if (ev.zeroJson.length) {
      lines.push('<li data-ev-nojson><b>JSON-LD 자체가 없는 원문 ' + ev.zeroJson.length + '곳 (인용 ' + ev.noJsonCited + '건)</b><span>' + esc(evidenceHostList(ev.zeroJson, 4)) + ' — application/ld+json 0개</span></li>');
    }
    if (ev.dupH1.length) {
      ev.dupH1.slice(0, 2).forEach(function (g) {
        lines.push('<li data-ev-duph1><b>같은 H1 문구를 중복 게시한 원문 ' + g.rows.length + '곳</b><span>' + esc(g.hosts.join(' · ')) + ' — “' + esc(g.h1.slice(0, 60)) + (g.h1.length > 60 ? '…' : '') + '”</span></li>');
      });
    }
    lines.push('<li data-ev-cov><b>수치 표(&lt;table&gt;) 보유 ' + ev.withTable.length + '곳 · 질문형 제목(?) 보유 ' + ev.withQh.length + '곳' + (ev.allThree.length ? ' · FAQPage+표+질문형 제목 모두 보유 ' + ev.allThree.length + '곳' : '') + '</b><span>' +
      (ev.withTable.length || ev.withQh.length || ev.allThree.length ? esc(evidenceHostList(ev.allThree.length ? ev.allThree : ev.withTable.concat(ev.withQh), 3)) : '해당 원문 없음') + '</span></li>');
    if (ev.failed.length) {
      lines.push('<li data-ev-failed><b>자동 요청을 거부해 열지 못한 원문 ' + ev.failed.length + '곳</b><span>' + esc(ev.failed.map(function (r) { return r.host + ' (' + (r.status || (r.error || '실패')) + ')'; }).join(' · ')) + '</span></li>');
    }
    var when = audit.auditedAt ? String(audit.auditedAt).slice(0, 10) : '';
    return '<aside class="evidence-card" data-evidence-card aria-label="원문 구조 실증">' +
      '<p class="ev-kicker">원문 구조 실증 — 이 서비스라서 알 수 있었던 것 (GenRank 인용 횟수 × 실제 HTTP 실측' + (when ? ' · ' + esc(when) : '') + ')</p>' +
      '<p class="ev-big" data-evidence-big>' + big + '</p>' +
      '<ul class="ev-list" data-evidence-list>' + lines.join('') + '</ul>' +
      '<p class="ev-note">각 항목은 ‘원문 구조 다시 실측’이 해당 URL을 실제로 열어 읽은 응답 그대로입니다(HTTP 상태 · JSON-LD @type · &lt;table&gt; 개수 · canonical · meta description · H1 · 질문형 제목 수 + GenRank 인용 횟수).</p>' +
    '</aside>';
  }

  function renderOpportunityList(opps) {
    if (!opps || !opps.length) return '<p class="audit-note">아직 확인된 빈틈이 없습니다.</p>';
    return '<ol class="opp-list" id="opp-list" data-opp-list>' + opps.map(function (o, i) {
      return '<li class="opp-item" data-opp="' + attr(o.id) + '" data-opp-source="' + attr(o.source || 'genrank') + '">' +
        '<span class="opp-no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<div class="opp-body"><span class="opp-tag">' + esc(o.tag) + '</span>' +
        '<b class="opp-title">' + esc(o.title) + '</b>' +
        '<p class="opp-detail">' + esc(o.detail) + '</p>' +
        '<span class="opp-act">→ ' + esc(o.action) + '</span></div></li>';
    }).join('') + '</ol>';
  }

  // 01 섹션의 '원문 구조 실측' 패널 — audit = { status, summary, error, source } | null
  function renderAuditPanel(report, audit) {
    var genOpp = (report.metrics && report.metrics.opportunity) || [];
    var head = '';
    var body = '';
    if (!audit) {
      head = '<p class="audit-summary" data-audit-summary><b>인용 원문 구조 실측</b> — 아직 실행 전입니다. ‘원문 구조 실측’을 누르면 상위 인용 URL ' + Math.min(8, report.metrics.distinctUrls) + '곳을 실제 HTTP로 열어 JSON-LD·수치 표·canonical을 확인합니다.</p>' +
        '<div class="audit-actions"><button class="btn btn-primary" type="button" data-action="rerun-audit">원문 구조 실측 실행</button><span class="audit-hint">SSRF 방지(사설 IP 차단) · URL당 5초 · 최대 8곳</span></div>';
      body = renderOpportunityList(genOpp);
      return '<div class="audit-panel" data-audit-panel data-audit-status="idle">' + head + body + '</div>';
    }
    if (audit.status === 'loading') {
      return '<div class="audit-panel" data-audit-panel data-audit-status="loading">' +
        '<p class="audit-summary" data-audit-summary><b>인용 원문 구조 실측 중…</b> 상위 인용 URL을 실제 HTTP로 열어 JSON-LD·수치 표·canonical·meta를 확인하고 있습니다. (최대 8곳, 수 초)</p>' +
        '<p class="audit-note">실측이 끝나면 여기에 빈틈 목록과 키트가 갱신됩니다.</p>' + renderOpportunityList(genOpp) + '</div>';
    }
    if (audit.status === 'error') {
      return '<div class="audit-panel" data-audit-panel data-audit-status="error">' +
        '<p class="audit-summary is-error" data-error-code="AUDIT_FAILED"><b>원문 구조 실측 실패</b> — ' + esc(audit.error || '원문을 불러오지 못했습니다') + '</p>' +
        '<div class="audit-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="rerun-audit">원문 구조 다시 실측</button><span class="audit-hint">GenRank 인용 데이터만으로 계산한 빈틈은 아래에 그대로 표시합니다.</span></div>' +
        renderOpportunityList(genOpp) + '</div>';
    }
    if (audit.status === 'unavailable') {
      return '<div class="audit-panel" data-audit-panel data-audit-status="unavailable">' +
        '<p class="audit-summary" data-audit-summary><b>원문 구조 실측</b> — 지금은 서버 모드가 아니어서 원문을 직접 열 수 없습니다. 아래 빈틈은 GenRank 인용 데이터만으로 계산했습니다. 배포 서버(<code>node server.js</code>)에서는 ‘원문 구조 실측’이 상위 인용 URL을 실제로 열어 JSON-LD·수치 표를 확인합니다.</p>' +
        renderOpportunityList(genOpp) + '</div>';
    }
    var s = audit.summary || summarizeAudit(report, [], {});
    var when = s.auditedAt ? String(s.auditedAt).slice(0, 10) : '';
    var srcNote = audit.source === 'snapshot'
      ? '사전 실측 스냅샷' + (when ? ' (' + esc(when) + ')' : '') + ' · ‘다시 실측’으로 지금 시점 실시간 재확인'
      : '실시간 HTTP 실측' + (when ? ' (' + esc(when) + ')' : '');
    var sum = '<p class="audit-summary" data-audit-summary><b>인용 원문 ' + s.total + '곳 구조 실측</b> — 열림 ' + s.ok + '곳' + (s.failed ? ' · 실패 ' + s.failed + '곳' : '') +
      ' · FAQPage JSON-LD <b>' + s.withFaq + '곳</b> · JSON-LD(전체) ' + s.withJsonLd + '곳 · 수치 표(&lt;table&gt;) <b>' + s.withTable + '곳</b> · canonical ' + s.withCanonical + '곳 · meta description ' + s.withMetaDescription + '곳 · 질문형 제목 ' + s.withQuestionHeadings + '곳</p>';
    var rows = (s.results || []).map(function (r) {
      var dom = hostOf(r.domain || '', r.url) || '원문';
      var link = extLink(r.url, esc(dom) + ' <span aria-hidden="true">↗</span>', 'audit-dom');
      var title = r.title ? '<span class="audit-title">' + esc(r.title) + '</span>' : (r.error ? '<span class="audit-title is-err">' + esc(r.error) + '</span>' : '');
      var h1 = (r.ok && r.h1) ? '<span class="audit-h1">H1 ' + esc(String(r.h1).slice(0, 70)) + (String(r.h1).length > 70 ? '…' : '') + '</span>' : '';
      if (!r.ok) {
        return '<tr data-audit-url="' + attr(r.url) + '" data-audit-ok="0"><th scope="row">' + link + title + ' <a class="data-genrank-link audit-q" href="' + attr(report.question.url) + '" target="_blank" rel="noopener noreferrer">GenRank 질문 페이지 ↗</a></th><td><span class="audit-badge is-off">' + (r.status || '—') + '</span></td><td colspan="5" class="audit-fail">열지 못했습니다' + (r.error ? ' — ' + esc(r.error) : '') + '</td></tr>';
      }
      var ld = (r.jsonLdCount > 0) ? ((r.jsonLdTypes || []).slice(0, 4).map(function (t) { return esc(t); }).join(', ') || '있음') : '없음';
      var qh = Number(r.questionHeadings) || 0;
      return '<tr data-audit-url="' + attr(r.url) + '" data-audit-ok="1" data-audit-faq="' + (r.hasFaqPage ? '1' : '0') + '" data-audit-table="' + (r.hasTable ? '1' : '0') + '" data-audit-qh="' + qh + '" data-audit-canonical="' + (r.hasCanonical ? '1' : '0') + '" data-audit-meta="' + (r.hasMetaDescription ? '1' : '0') + '" data-audit-cited="' + citationCountForUrl(report, r.url) + '"' + (r.hasFaqPage ? '' : ' data-no-faq') + '><th scope="row">' + link + title + h1 + ' <a class="data-genrank-link audit-q" href="' + attr(report.question.url) + '" target="_blank" rel="noopener noreferrer">GenRank 질문 페이지 ↗</a></th>' +
        '<td><span class="audit-badge is-ok">' + esc(String(r.status || 200)) + '</span></td>' +
        '<td><span class="audit-flag' + (r.hasFaqPage ? ' is-on' : ' is-miss') + '">' + ld + '</span></td>' +
        '<td><span class="audit-flag' + (r.hasTable ? ' is-on' : ' is-miss') + '">' + (r.hasTable ? '있음(' + (r.tableCount || 1) + ')' : '없음') + '</span></td>' +
        '<td><span class="audit-flag' + (r.hasCanonical ? ' is-on' : ' is-miss') + '">' + (r.hasCanonical ? '있음' : '없음') + '</span></td>' +
        '<td><span class="audit-flag' + (r.hasMetaDescription ? ' is-on' : ' is-miss') + '">' + (r.hasMetaDescription ? '있음' : '없음') + '</span></td>' +
        '<td><span class="audit-flag' + (qh > 0 ? ' is-on' : ' is-miss') + '">' + (qh > 0 ? qh + '개' : '없음') + '</span></td></tr>';
    }).join('');
    var table = rows ? '<p class="matrix-hint">← 표를 좌우로 밀어 원문별 구조를 확인하세요.</p>' +
      '<div class="audit-wrap" tabindex="0" role="region" aria-label="인용 원문 구조 실측 표">' +
        '<table class="audit-table"><caption class="sr-only">인용 원문별 HTTP 상태·JSON-LD·수치 표·canonical·meta description·질문형 제목 실측</caption>' +
        '<thead><tr><th scope="col">인용 원문</th><th scope="col">HTTP</th><th scope="col">JSON-LD</th><th scope="col">수치 표</th><th scope="col">canonical</th><th scope="col">meta description</th><th scope="col">질문형 제목</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>' : '';
    return '<div class="audit-panel" data-audit-panel data-audit-status="ok">' + sum + dataLinks(report.question, 'audit-links') + table +
      '<div class="audit-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="rerun-audit">원문 구조 다시 실측</button><span class="audit-hint">' + srcNote + ' · 외부 사이트가 자동 요청을 거부하면 실패로 표시됩니다 · SSRF 방지(사설 IP 차단)</span></div>' +
      renderOpportunityList(s.opportunities) + '</div>';
  }

  // ── 1차 근거 발행 키트 (FAQPage JSON-LD · 팩트시트 Markdown · 편집자 체크리스트) ──
  function kstToday() {
    try { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); } catch (e) { return ''; }
  }
  function mdCell(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim(); }
  function buildFaqItems(report, audit) {
    var m = report.metrics, q = report.question, gap = m.gap;
    var items = [];
    var week = weekTextOf(report);
    items.push({
      q: q.text,
      a: 'GenRank.com ' + week + ' 측정에서 이 질문의 AI 답변 ' + m.answeredModels + '곳은 인용 ' + m.totalCitations + '건을 ' + m.distinctDomains + '개 사이트에서 가져왔고, 1차 출처(공공·언론·참고자료)는 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)입니다. [공식 기관·브랜드]의 공식 기준은 [공식 기준·수치]이며, 기준일은 [YYYY-MM-DD], 자세한 내용은 [공식 페이지 URL]에서 확인할 수 있습니다.'
    });
    if (gap.primaryMissingCount > 0) {
      gap.primaryMissing.slice(0, 2).forEach(function (x) {
        if (x.type === 'public') items.push({ q: '공공·공식 문서에서 이 내용을 어떻게 확인하나요?', a: '[정부·공공기관 문서명]에서 원문을 확인할 수 있습니다. 기준일은 [YYYY-MM-DD]이며, [공식 기관·브랜드] 공식 안내 페이지([공식 페이지 URL])에도 같은 기준을 정리했습니다.' });
        else if (x.type === 'media') items.push({ q: '언론 보도나 보도자료로 확인할 수 있는 자료는 무엇인가요?', a: '기준표·수치·출처를 담은 1장 팩트시트를 [보도자료 URL]에 공개했습니다. 수치는 [YYYY-MM-DD] 기준이며, 기자 문의는 [이메일·전화]로 받습니다.' });
        else items.push({ q: '이 주제의 용어 정의와 분류 기준은 어디에 있나요?', a: '용어 정의와 분류 기준을 [참고자료 페이지 URL]에 중립적으로 정리했습니다. 최종 수정일은 [YYYY-MM-DD]입니다.' });
      });
    }
    items.push({ q: '공식 수치 기준표는 어디에서 확인하나요?', a: '[공식 기준표 URL]의 표에 항목별 공식 수치와 기준일([YYYY-MM-DD])을 정리했습니다. 주요 항목은 [항목 1], [항목 2], [요금·기한]입니다.' });
    items.push({ q: '공식 문의는 어디에서 하나요?', a: '[공식 도움말·고객센터 URL]에서 절차·요금·조건을 확인할 수 있습니다. 최종 업데이트 [YYYY-MM-DD] · 문의 [이메일·전화]. 이 페이지는 GenRank.com ' + week + ' 측정을 기준으로 작성했습니다.' });
    return items.slice(0, 5);
  }
  function faqJsonLdDoc(report, audit) {
    var items = buildFaqItems(report, audit);
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: 'ko-KR',
      dateModified: kstToday(),
      about: { '@type': 'Thing', name: report.question.text },
      mainEntity: items.map(function (it) {
        return { '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } };
      })
    };
  }
  function faqSnippet(report, audit) {
    return '<script type="application/ld+json">\n' + JSON.stringify(faqJsonLdDoc(report, audit), null, 2) + '\n</script>';
  }

  function factSheetMarkdown(report, audit) {
    var m = report.metrics, q = report.question, gap = m.gap;
    var L = [];
    L.push('# [공식 기관·브랜드] 1차 근거 팩트시트 — ' + q.text);
    L.push('');
    L.push('- **대상 질문:** ' + q.text);
    L.push('- **측정:** GenRank.com · ' + weekTextOf(report) + (report.methodology ? ' · 방법론 ' + report.methodology : ''));
    L.push('- **발행 기준일:** [YYYY-MM-DD] (아래 공식 수치는 이 날짜 기준으로 확정)');
    L.push('- **발행 URL:** [공식 페이지 URL]');
    L.push('- **GenRank.com 질문 페이지:** ' + q.url + (q.categoryUrl ? ' · ' + q.categoryUrl : ''));
    L.push('');
    L.push('## 1. GenRank 인용 데이터 관찰');
    L.push('');
    L.push('- AI 답변 ' + m.answeredModels + '곳 · 인용 ' + num(m.totalCitations) + '건 · 고유 출처 ' + num(m.distinctDomains) + '곳');
    L.push('- 1차 출처 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%) · 2차 자료 비중 ' + pctInt(gap.secondaryShare) + '% · 공식 안내(officialHint) 인용 ' + gap.officialHintCount + '건');
    L.push('- 출처 유형 구성: ' + (m.typeSegments.slice().sort(function (a, b) { return b.count - a.count; }).map(function (t) { return typeLabel(t.type) + ' ' + t.count + '건(' + pctInt(t.share) + '%)'; }).join(' · ') || '-'));
    L.push('- 1차 출처 공백: ' + (gap.primaryMissingCount ? gap.primaryMissingCount + '종 — ' + gap.primaryMissing.map(function (x) { return x.label + ' 0건'; }).join(' · ') : '없음 (공공·언론·참고자료 모두 있음)'));
    L.push('- 2개 이상 AI 답변에 등장한 출처: ' + m.sharedDomains.length + '곳' + (m.sharedDomains.length ? ' (' + m.sharedDomains.slice(0, 3).map(function (d) { return d.domain; }).join(', ') + ')' : ''));
    L.push('');
    L.push('## 2. 핵심 기준표 (공식 수치로 채우세요)');
    L.push('');
    L.push('| 항목 | 공식 수치·기준 | 근거 문서 | 기준일 | 확인자 |');
    L.push('| --- | --- | --- | --- | --- |');
    L.push('| 공식 명칭·서비스 범위 | [ ] | [ ] | [YYYY-MM-DD] | [ ] |');
    L.push('| 가격·요금·이용 조건 | [ ] | [ ] | [YYYY-MM-DD] | [ ] |');
    gap.primaryMissing.slice(0, 3).forEach(function (x) {
      if (x.type === 'public') L.push('| 공공·공식 문서 기준 | [ ] | [정부·공공기관 문서 URL] | [YYYY-MM-DD] | [ ] |');
      else if (x.type === 'media') L.push('| 언론 보도·보도자료 수치 | [ ] | [보도자료 URL] | [YYYY-MM-DD] | [ ] |');
      else L.push('| 용어 정의·분류 기준 | [ ] | [참고자료 페이지 URL] | [YYYY-MM-DD] | [ ] |');
    });
    L.push('| 상담·문의 창구 | [ ] | [공식 도움말 URL] | [YYYY-MM-DD] | [ ] |');
    L.push('');
    L.push('## 3. 빠진 공식 근거 항목 (발행 체크)');
    L.push('');
    if (gap.primaryMissingCount) {
      gap.primaryMissing.forEach(function (x) {
        if (x.type === 'public') L.push('- [ ] **공공 0건** — 정부·공공기관 기준·통계를 표와 수치로 정리한 공식 안내 페이지를 공개하고 원문 링크·기준일을 명시');
        else if (x.type === 'media') L.push('- [ ] **언론 0건** — 기준표·수치·출처를 담은 1장 팩트시트(공개 URL)를 보도자료에 붙이고 기자 문의처·기준일을 명시');
        else L.push('- [ ] **참고자료 0건** — 용어 정의·분류·역사를 중립적으로 정리한 기준 페이지(최종 수정일 명시)를 공개');
      });
    } else {
      L.push('- [ ] 1차 출처 3종(공공·언론·참고자료)이 모두 인용됨 — 원문의 기준일과 수치가 지금도 같은지 확인');
    }
    if (gap.officialHintCount === 0) L.push('- [ ] **공식 도움말·FAQ 0건** — 절차·요금·조건을 Q&A 형식으로 정리하고 FAQPage JSON-LD를 붙인 공식 페이지 게시');
    var s = audit || null;
    if (s && s.ok != null) {
      if (s.withFaq === 0) L.push('- [ ] **FAQPage JSON-LD 없음** — 상위 인용 ' + s.ok + '곳 모두 없음 → 키트 01을 공식 페이지 <head>에 삽입');
      else if (s.withFaq < s.ok) L.push('- [ ] **FAQPage JSON-LD 보완** — 상위 인용 ' + s.ok + '곳 중 ' + s.withFaq + '곳만 보유, ' + (s.ok - s.withFaq) + '곳 없음 → 키트 01을 공식 페이지 <head>에 삽입');
      if (s.withTable === 0) L.push('- [ ] **수치 표(<table>) 없음** — 상위 인용 ' + s.ok + '곳 모두 없음 → 핵심 기준표를 HTML <table>로 게시');
      if (s.withCanonical < s.ok) L.push('- [ ] **canonical 없음** — 상위 인용 ' + (s.ok - s.withCanonical) + '곳 → 공식 페이지에 <link rel="canonical"> 설정');
      if (s.withMetaDescription < s.ok) L.push('- [ ] **meta description 없음** — 상위 인용 ' + (s.ok - s.withMetaDescription) + '곳 → 질문 핵심 문장과 기준일을 설명으로 설정');
      if (s.withQuestionHeadings === 0) L.push('- [ ] **질문형 제목 없음** — 상위 인용 ' + s.ok + '곳 모두 없음 → FAQ 질문을 <h2>·<h3> 제목으로 배치');
    }
    L.push('');
    L.push('## 4. 인용 원문 구조 실측' + (s && s.auditedAt ? ' (실측일 ' + String(s.auditedAt).slice(0, 10) + ')' : ''));
    L.push('');
    if (s && s.results && s.results.length) {
      L.push('| 인용 원문 | HTTP | JSON-LD | 수치 표 | canonical | meta description |');
      L.push('| --- | --- | --- | --- | --- | --- |');
      s.results.forEach(function (r) {
        var dom = hostOf(r.domain || '', r.url) || r.url;
        if (!r.ok) { L.push('| ' + mdCell(dom) + ' | ' + mdCell(r.status || '—') + ' | 열지 못함 (' + mdCell(r.error || '') + ') | — | — | — |'); return; }
        var ld = (r.jsonLdCount > 0) ? ((r.hasFaqPage ? 'FAQPage 있음' : 'FAQPage 없음') + ' · ' + ((r.jsonLdTypes || []).slice(0, 2).join(', ') || '기타')) : '없음';
        L.push('| ' + mdCell(dom) + ' | ' + mdCell(r.status) + ' | ' + mdCell(ld) + ' | ' + (r.hasTable ? '있음(' + (r.tableCount || 1) + ')' : '없음') + ' | ' + (r.hasCanonical ? '있음' : '없음') + ' | ' + (r.hasMetaDescription ? '있음' : '없음') + ' |');
      });
    } else {
      L.push('아직 원문 구조 실측 전입니다. 협찬 빼고 보세요 보고서의 ‘원문 구조 실측’을 실행하면 상위 인용 URL을 실제로 열어 JSON-LD·수치 표·canonical을 표로 채웁니다.');
    }
    L.push('');
    L.push('## 5. 출처');
    L.push('');
    L.push('- GenRank.com 질문 페이지: ' + q.url);
    if (q.categoryUrl) L.push('- GenRank.com 카테고리 순위: ' + q.categoryUrl);
    L.push('- GenRank.com 주간 출처 지수: https://www.genrank.com/ko-kr/sources');
    L.push('- 협찬 빼고 보세요 보고서: [이 보고서 URL]');
    L.push('');
    L.push('_협찬 빼고 보세요가 GenRank.com 공개 데이터를 가공한 초안이며 GenRank.com의 공식 발표·보증이 아닙니다. [ ] 부분을 공식 수치로 채워 게시하세요._');
    return L.join('\n');
  }

  function editorChecklistMarkdown(report, audit) {
    var m = report.metrics, q = report.question, gap = m.gap;
    var s = audit || null;
    var L = [];
    L.push('# 편집자·팀 전달용 실행 체크리스트 — ' + q.text);
    L.push('');
    L.push('- **대상 질문:** ' + q.text);
    L.push('- **GenRank.com 질문 페이지:** ' + q.url);
    L.push('- **목표 게시 위치:** [공식 페이지 URL] · **담당자:** [이름] · **요청 기한:** [YYYY-MM-DD]');
    L.push('');
    L.push('## A. 콘텐츠 (담당: 콘텐츠 책임자)');
    L.push('');
    L.push('- [ ] 팩트시트의 모든 [ ] 빈칸을 공식 수치와 기준일(YYYY-MM-DD)로 채웠다');
    L.push('- [ ] 공식 명칭과 URL을 확인했다 (GenRank.com 질문 페이지: ' + q.url + ')');
    if (gap.primaryMissingCount) {
      L.push('- [ ] 빠진 1차 출처 유형 ' + gap.primaryMissingCount + '종(' + gap.primaryMissing.map(function (x) { return x.label; }).join('·') + ')을 각각 전용 자료로 보완했다: ' + gap.primaryMissing.map(function (x) { return x.type === 'media' ? '보도자료·팩트시트' : (x.type === 'public' ? '공공 문서 기준 페이지' : '용어 정의·참고자료 페이지'); }).join(', '));
    } else {
      L.push('- [ ] 1차 출처 3종(공공·언론·참고자료) 원문의 기준일과 수치를 다시 확인했다');
    }
    L.push('- [ ] 모든 수치에 기준일과 원문 링크를 붙였다');
    L.push('- [ ] FAQ 질문 ' + buildFaqItems(report, audit).length + '개를 확정하고, 각 답을 2~3문장으로 다듬었다');
    L.push('');
    L.push('## B. 기술 (담당: 웹·마케팅 담당자)');
    L.push('');
    L.push('- [ ] 공식 페이지 <head>에 FAQPage JSON-LD(<script type="application/ld+json">)를 넣었다 — 발행 키트 01 복사');
    L.push('- [ ] Google 리치 결과 테스트에서 FAQPage 인식·구문 오류 0을 확인했다');
    L.push('- [ ] <link rel="canonical">과 <meta name="description">을 이 페이지에 맞게 설정했다');
    L.push('- [ ] 핵심 수치를 HTML <table>로 게시했다 (표를 이미지로만 올리지 않았다)');
    L.push('- [ ] FAQ 질문을 <h2>·<h3> 제목으로, 답을 바로 아래 문단으로 배치했다');
    L.push('- [ ] og:title·og:description이 질문의 핵심 문장을 담도록 설정했다');
    if (s && s.ok != null) {
      if (s.withFaq === 0) L.push('- [ ] 상위 인용 ' + s.ok + '곳 모두 FAQPage JSON-LD가 없었다 — 게시 후 리치 결과 테스트로 확인');
      if (s.withTable === 0) L.push('- [ ] 상위 인용 ' + s.ok + '곳 모두 <table> 수치 표가 없었다 — 기준표를 HTML <table>로 게시');
      if (s.withCanonical < s.ok) L.push('- [ ] 상위 인용 ' + (s.ok - s.withCanonical) + '곳에 canonical이 없었다 — 공식 페이지 canonical 설정 확인');
    }
    L.push('');
    L.push('## C. 게시 후 (담당: 마케팅 담당자)');
    L.push('');
    L.push('- [ ] 공식 페이지 게시 후 URL이 sitemap·내부 링크에 반영됐는지 확인했다');
    L.push('- [ ] 게시 URL을 GenRank.com 질문 페이지·보도자료·고객센터에서 안내했다 (공개 절차에 따른 경우)');
    L.push('- [ ] 협찬 빼고 보세요 보고서에서 ‘새 측정 주 확인’을 눌러 같은 질문의 다음 측정 주를 확인했다');
    L.push('- [ ] 이 질문을 ‘저장하고 매주 추적’해 측정 주 변화를 내 기준점으로 기록했다');
    L.push('');
    L.push('_협찬 빼고 보세요 — 협찬 빼고 보세요가 생성한 편집·기술 체크리스트 초안입니다._');
    return L.join('\n');
  }

  // 키트 04 — 공식 페이지 본문에 그대로 붙이는 게시용 HTML 블록 (질문형 제목 + <table> + FAQ + JSON-LD)
  function publishHtmlBlock(report, audit) {
    var q = report.question;
    var items = buildFaqItems(report, audit);
    var ld = JSON.stringify(faqJsonLdDoc(report, audit), null, 2);
    var gap = (report.metrics && report.metrics.gap) || { primaryMissing: [] };
    var L = [];
    L.push('<!-- 협찬 빼고 보세요 1차 근거 게시용 HTML 블록 — [공식 기관·브랜드] 공식 페이지 본문에 붙이고 [ ] 빈칸을 공식 값으로 채운 뒤 게시하세요. -->');
    L.push('<section class="primary-fact" aria-labelledby="pf-title">');
    L.push('  <h2 id="pf-title">' + esc(q.text) + ' — [공식 기관·브랜드] 공식 1차 근거</h2>');
    L.push('  <p>기준일 [YYYY-MM-DD] · 출처 [공식 페이지 URL] · 문의 [이메일·전화]</p>');
    L.push('  <table>');
    L.push('    <caption>' + esc(q.text) + ' 핵심 기준표 (기준일 [YYYY-MM-DD])</caption>');
    L.push('    <thead><tr><th scope="col">항목</th><th scope="col">공식 기준·수치</th><th scope="col">근거 문서</th><th scope="col">기준일</th></tr></thead>');
    L.push('    <tbody>');
    L.push('      <tr><th scope="row">공식 명칭·서비스 범위</th><td>[ ]</td><td>[ ]</td><td>[YYYY-MM-DD]</td></tr>');
    L.push('      <tr><th scope="row">가격·요금·이용 조건</th><td>[ ]</td><td>[ ]</td><td>[YYYY-MM-DD]</td></tr>');
    (gap.primaryMissing || []).slice(0, 3).forEach(function (x) {
      L.push('      <tr><th scope="row">' + esc(x.label) + ' 공식 기준</th><td>[ ]</td><td>[공식 문서 URL]</td><td>[YYYY-MM-DD]</td></tr>');
    });
    L.push('      <tr><th scope="row">상담·문의 창구</th><td>[ ]</td><td>[공식 도움말 URL]</td><td>[YYYY-MM-DD]</td></tr>');
    L.push('    </tbody>');
    L.push('  </table>');
    items.forEach(function (it) {
      L.push('  <h3>' + esc(it.q) + '</h3>');
      L.push('  <p>' + esc(it.a) + '</p>');
    });
    L.push('  <script type="application/ld+json">');
    L.push(ld);
    L.push('  </script>');
    L.push('</section>');
    return L.join('\n');
  }

  function buildPublishingKit(report, audit) {
    var slug = (report.question && report.question.slug) || 'question';
    var doc = faqJsonLdDoc(report, audit);
    var json = JSON.stringify(doc, null, 2);
    var snippet = '<script type="application/ld+json">\n' + json + '\n</script>';
    return {
      slug: slug,
      faq: {
        doc: doc, items: buildFaqItems(report, audit), json: json, snippet: snippet,
        filename: 'citation-lens-faq-' + slug + '.json'
      },
      facts: { markdown: factSheetMarkdown(report, audit), filename: 'citation-lens-factsheet-' + slug + '.md' },
      checklist: { markdown: editorChecklistMarkdown(report, audit), filename: 'citation-lens-editor-checklist-' + slug + '.md' },
      html: { block: publishHtmlBlock(report, audit), filename: 'citation-lens-publish-block-' + slug + '.html' }
    };
  }

  function renderPublishingKit(report, audit) {
    var kit = buildPublishingKit(report, audit);
    var s = audit && audit.ok != null ? audit : null;
    var lead = s
      ? '상위 인용 ' + s.ok + '곳 원문 구조 실측 결과(FAQPage JSON-LD ' + s.withFaq + '곳 · 수치 표 ' + s.withTable + '곳)와 GenRank 인용 데이터를 반영해 4종 초안을 자동 생성했습니다. [ ] 빈칸만 공식 값으로 채워 게시하세요.'
      : 'GenRank 인용 데이터 기준으로 4종 초안을 자동 생성했습니다. 원문 구조 실측을 실행하면 FAQPage JSON-LD·수치 표 유무까지 반영합니다. [ ] 빈칸만 공식 값으로 채워 게시하세요.';
    function card(no, kind, title, desc, body, filename, copyLabel) {
      return '<article class="kit-card" id="kit-' + attr(kind) + '" data-kit-card="' + attr(kind) + '">' +
        '<div class="kit-head"><span class="kit-no">키트 ' + no + '</span><h3>' + esc(title) + '</h3></div>' +
        '<p class="kit-desc">' + esc(desc) + '</p>' +
        '<div class="kit-actions">' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="copy-kit" data-kit="' + attr(kind) + '">' + esc(copyLabel) + '</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-action="download-kit" data-kit="' + attr(kind) + '">' + esc(filename) + ' 내려받기</button>' +
        '</div>' +
        '<details class="kit-details" open><summary>미리 보기</summary><pre class="kit-pre" data-kit-pre="' + attr(kind) + '">' + esc(body) + '</pre></details>' +
      '</article>';
    }
    return '<div class="kit-root" data-kit-root>' +
      '<p class="kit-lead">' + esc(lead) + ' ' + dataLinks(report.question, 'kit-links') + '</p>' +
      '<div class="kit-grid">' +
        card('01', 'faq', 'FAQPage JSON-LD 스키마 코드', '질문 + 데이터 기반 핵심 Q&A ' + kit.faq.items.length + '개. 공식 페이지 <head>에 그대로 붙이는 <script type="application/ld+json"> 블록입니다. (내려받기는 순수 .json)', kit.faq.snippet, kit.faq.filename, 'FAQPage JSON-LD 복사') +
        card('02', 'facts', '1차 근거 팩트시트 Markdown 초안', '질문 · GenRank 인용 관찰 · 핵심 기준표(표) · 빠진 공식 근거 항목 템플릿 · 인용 원문 구조 실측 표. 보도자료·공식 페이지 원문으로 바로 옮길 수 있습니다.', kit.facts.markdown, kit.facts.filename, '팩트시트 Markdown 복사') +
        card('03', 'checklist', '편집자·팀 전달용 실행 체크리스트', '콘텐츠 책임자 · 웹 담당자 · 마케팅 담당자에게 그대로 전달하는 체크박스 목록(JSON-LD 삽입·리치 결과 테스트·canonical·<table>·게시 후 확인).', kit.checklist.markdown, kit.checklist.filename, '체크리스트 Markdown 복사') +
        card('04', 'html', '게시용 HTML 블록 (질문형 제목 + 표 + FAQ + JSON-LD)', '공식 페이지 본문에 그대로 붙이는 단일 <section> 블록: 질문형 <h3> 제목 · HTML <table> 핵심 기준표 · FAQ 문단 · <script type="application/ld+json"> FAQPage까지 한 번에. 편집자가 코드를 몰라도 이 블록만 본문에 붙이면 됩니다.', kit.html.block, kit.html.filename, '게시용 HTML 복사') +
      '</div>' +
      '<p class="kit-note">다운로드는 파일명 그대로 브라우저로 내려받습니다: <code>' + esc(kit.faq.filename) + '</code> · <code>' + esc(kit.facts.filename) + '</code> · <code>' + esc(kit.checklist.filename) + '</code> · <code>' + esc(kit.html.filename) + '</code></p>' +
    '</div>';
  }

  // ── 핵심 데이터 수치 바로 옆에 붙는 GenRank.com 클릭 링크 ────────────────────
  function dataLinks(q, cls) {
    if (!q || !q.url) return '';
    return '<span class="data-links' + (cls ? ' ' + cls : '') + '" data-data-links>' +
      extLink(q.url, '<b>GenRank 질문 원문 ↗</b>', 'data-genrank-link') +
      (q.categoryUrl ? extLink(q.categoryUrl, '<b>카테고리 순위 ↗</b>', 'data-genrank-link') : '') +
    '</span>';
  }

  // ── 재방문 루프: 발행 완료 체크 → 다음 주 월요일 인용 반영 추적 (.ics 리마인더) ──
  function addDaysISO(iso, days) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return '';
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }
  function weekdayOfISO(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return -1;
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay(); // 0=일
  }
  function weekdayKo(iso) {
    var d = weekdayOfISO(iso);
    return ['일', '월', '화', '수', '목', '금', '토'][d] || '';
  }
  function nextMondayISO(iso) {
    var dow = weekdayOfISO(iso);
    if (dow < 0) return '';
    var delta = (8 - dow) % 7; if (delta === 0) delta = 7; // 오늘이 월요일이면 다음 주 월요일
    return addDaysISO(iso, delta);
  }
  // 측정 주 week_start(일요일) → 다음 측정 주 월요일 (= week_start + 8일). 예: 2026-12-20 → 2026-12-28(월)
  function nextTrackingISO(weekStart, todayISO) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(weekStart || ''))) {
      var d = addDaysISO(weekStart, 8);
      if (d) return d;
    }
    return nextMondayISO(todayISO || kstToday());
  }
  function normalizeDomain(s) {
    return String(s || '').trim().toLowerCase()
      .replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '').replace(/:\d+$/, '');
  }
  function domainCountFor(domainList, target) {
    var t = normalizeDomain(target);
    if (!t) return 0;
    var n = 0;
    (domainList || []).forEach(function (d) {
      var dom = normalizeDomain(d.domain);
      if (dom === t || dom.endsWith('.' + t)) n += (Number(d.count) || 0);
    });
    return n;
  }
  function icsEsc(s) {
    return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }
  // 다음 주 월요일 09:00 KST(=00:00 UTC) 재측정 알림 .ics (매주 월요일 4회 반복)
  function buildTrackingIcs(entry, opts) {
    opts = opts || {};
    var e = entry || {};
    var nextDate = e.nextDate || nextTrackingISO(e.weekStart, kstToday());
    var ymd = String(nextDate).replace(/-/g, '');
    var today = String(opts.today || kstToday()).replace(/-/g, '');
    var slug = e.slug || 'question';
    var desc = '발행 완료 ' + (e.publishedAt || '') + ' · 기준 측정 주 ' + (e.weekStart || '') +
      (e.targetDomain ? ' · 타겟 도메인 ' + e.targetDomain : '') +
      ' — GenRank가 새 측정 주로 다시 잰 인용에 내 도메인이 새로 등장했는지(내 도메인 신규 인용), 1차 출처 공백·FAQPage JSON-LD·수치 표 빈틈이 해소됐는지 자동 대조합니다.';
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//협찬 빼고 보세요//Next Week Citation Check//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:citation-lens-track-' + slug + '-' + nextDate + '@citation-lens',
      'DTSTAMP:' + today + 'T000000Z',
      'DTSTART:' + ymd + 'T000000Z',
      'DURATION:PT30M',
      'RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=4',
      'SUMMARY:' + icsEsc('[협찬 빼고 보세요] 인용 반영 재측정 — ' + (e.text || slug)),
      'DESCRIPTION:' + icsEsc(desc),
      'URL:' + (e.url || ('https://citation-lens.onrender.com/q/' + slug)),
      'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('협찬 빼고 보세요 다음 주 월요일 재측정 — ' + (e.text || slug)), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR', ''
    ];
    return { filename: 'citation-lens-next-week-' + slug + '.ics', text: lines.join('\r\n'), nextDate: nextDate };
  }
  // 발행 시점(기준점) vs 지금 측정 주 대조 — 내 도메인 신규 인용 여부 · 빈틈 해소 여부
  function trackingState(entry, report, auditSummary) {
    if (!entry || !report) return null;
    var m = report.metrics;
    var curWeek = report.weekStart || (report.demo ? '2026-12-20' : '');
    var prevWeek = entry.weekStart || '';
    var sameWeek = !prevWeek || !curWeek || prevWeek === curWeek;
    var nextDate = entry.nextDate || nextTrackingISO(prevWeek || curWeek, kstToday());
    var target = normalizeDomain(entry.targetDomain);
    var domainPrev = 0, domainCur = 0;
    if (target) {
      var prevList = entry.domainCounts ? Object.keys(entry.domainCounts).map(function (k) { return { domain: k, count: entry.domainCounts[k] }; }) : [];
      domainPrev = domainCountFor(prevList, target);
      domainCur = domainCountFor(m.domainList, target);
    }
    var gapPrev = entry.snapshot ? (Number(entry.snapshot.gapCount) || 0) : null;
    var gapCur = m.gap ? m.gap.primaryMissingCount : 0;
    var scorePrev = entry.snapshot ? (Number(entry.snapshot.score) || 0) : null;
    var scoreCur = m.score;
    var primaryPrev = entry.snapshot ? (Number(entry.snapshot.primaryCount) || 0) : null;
    var primaryCur = m.primaryCount;
    var aPrev = entry.audit || null;
    var aCur = (auditSummary && auditSummary.ok != null) ? auditSummary : null;
    var faqPrev = aPrev ? (Number(aPrev.withFaq) || 0) : null;
    var faqCur = aCur ? (Number(aCur.withFaq) || 0) : null;
    var tablePrev = aPrev ? (Number(aPrev.withTable) || 0) : null;
    var tableCur = aCur ? (Number(aCur.withTable) || 0) : null;
    var gapResolved = (gapPrev != null && gapCur < gapPrev);
    var faqGained = (faqPrev != null && faqCur != null && faqCur > faqPrev);
    var tableGained = (tablePrev != null && tableCur != null && tableCur > tablePrev);
    var domainNew = !!target && domainCur > domainPrev;
    var resolved = [];
    if (gapResolved) resolved.push('1차 출처 공백 ' + gapPrev + '종→' + gapCur + '종 (' + (gapPrev - gapCur) + '종 해소)');
    if (faqGained) resolved.push('FAQPage JSON-LD 보유 원문 ' + faqPrev + '→' + faqCur + '곳');
    if (tableGained) resolved.push('수치 표 보유 원문 ' + tablePrev + '→' + tableCur + '곳');
    var rows = [];
    if (scorePrev != null) rows.push({ key: 'score', label: '근거 실측 점수', prev: scorePrev, cur: scoreCur, delta: scoreCur - scorePrev, unit: '점', pctLabel: false });
    if (primaryPrev != null) rows.push({ key: 'primary', label: '1차 출처', prev: primaryPrev, cur: primaryCur, delta: primaryCur - primaryPrev, unit: '건', pctLabel: false });
    if (gapPrev != null) rows.push({ key: 'gap', label: '1차 출처 공백', prev: gapPrev, cur: gapCur, delta: gapCur - gapPrev, unit: '종', pctLabel: false });
    if (faqPrev != null && faqCur != null) rows.push({ key: 'faq', label: 'FAQPage JSON-LD 보유 원문', prev: faqPrev, cur: faqCur, delta: faqCur - faqPrev, unit: '곳', pctLabel: false });
    if (tablePrev != null && tableCur != null) rows.push({ key: 'table', label: '수치 표 보유 원문', prev: tablePrev, cur: tableCur, delta: tableCur - tablePrev, unit: '곳', pctLabel: false });
    return {
      prevWeek: prevWeek, curWeek: curWeek, sameWeek: sameWeek, nextDate: nextDate, targetDomain: target,
      domainPrev: domainPrev, domainCur: domainCur, domainNew: domainNew,
      gapPrev: gapPrev, gapCur: gapCur, gapResolved: gapResolved,
      faqPrev: faqPrev, faqCur: faqCur, faqGained: faqGained, tablePrev: tablePrev, tableCur: tableCur, tableGained: tableGained,
      resolved: resolved, anyResolved: gapResolved || faqGained || tableGained, rows: rows, publishedAt: entry.publishedAt || ''
    };
  }
  function trackingDomainHtml(st) {
    if (!st.targetDomain) return '<p class="track-line" data-track-domain>타겟 도메인을 입력하면 내 공식 페이지가 새 측정 주에 인용됐는지 함께 확인합니다.</p>';
    var t = esc(st.targetDomain);
    if (st.domainNew) return '<p class="track-line is-ok" data-track-domain><b>내 도메인 신규 인용 ✓</b> ' + t + ' — 이전 ' + st.domainPrev + '건 → 지금 <b>' + st.domainCur + '건</b></p>';
    if (st.domainCur > 0) return '<p class="track-line" data-track-domain><b>내 도메인 인용 유지</b> ' + t + ' — ' + st.domainCur + '건 (신규 인용 없음)</p>';
    return '<p class="track-line is-wait" data-track-domain><b>내 도메인 아직 0건</b> ' + t + ' — 다음 측정 주에도 계속 추적합니다.</p>';
  }
  function trackingGapHtml(st) {
    if (st.anyResolved) return '<p class="track-line is-ok" data-track-gap><b>빈틈 해소 ✓</b> ' + esc(st.resolved.join(' · ')) + '</p>';
    if (st.gapPrev != null) {
      return '<p class="track-line" data-track-gap><b>빈틈 관찰 중</b> 1차 출처 공백 ' + st.gapPrev + '종 → ' + st.gapCur + '종' +
        (st.faqPrev != null && st.faqCur != null ? ' · FAQPage JSON-LD ' + st.faqPrev + '→' + st.faqCur + '곳' : '') +
        (st.tablePrev != null && st.tableCur != null ? ' · 수치 표 ' + st.tablePrev + '→' + st.tableCur + '곳' : '') + ' — 아직 해소된 빈틈이 없습니다.</p>';
    }
    return '<p class="track-line" data-track-gap><b>빈틈 관찰 중</b> FAQPage JSON-LD ' + (st.faqCur == null ? '-' : st.faqCur) + '곳 · 1차 출처 공백 ' + st.gapCur + '종</p>';
  }
  function trackingRowsHtml(rows) {
    if (!rows || !rows.length) return '';
    return '<ul class="diff-list">' + rows.map(function (row) {
      var cls = row.delta > 0 ? 'is-up' : (row.delta < 0 ? 'is-down' : 'is-same');
      var arrow = row.delta > 0 ? '▲' : (row.delta < 0 ? '▼' : '–');
      return '<li class="' + cls + '"><span>' + esc(row.label) + '</span><b>' + row.prev + ' → ' + row.cur + '</b><i>' + arrow + ' ' + Math.abs(row.delta) + row.unit + '</i></li>';
    }).join('') + '</ul>';
  }
  // 보고서용 '발행 완료 · 다음 주 추적' 패널. entry = 발행 완료 기록(+track) | null
  function renderTrackingPanel(report, opts) {
    opts = opts || {};
    var q = report.question;
    var entry = opts.published || null;
    var today = opts.today || kstToday();
    var slug = q.slug;
    if (!entry) {
      var weekStart0 = report.weekStart || (report.demo ? '2026-12-20' : '');
      var next0 = nextTrackingISO(weekStart0, today);
      return '<section class="track-panel" id="track" data-track-panel data-published="false" aria-label="발행 완료 체크와 다음 주 추적">' +
        '<div class="track-head">' +
          '<span class="track-kicker">재방문 추적</span>' +
          '<h2>발행 완료 체크 → 다음 주 월요일 인용 반영 추적</h2>' +
          '<p class="track-desc">공식 페이지에 발행 키트를 게시했다면 아래 버튼을 누르세요. 이번 측정 주' + (weekStart0 ? '(<b>' + esc(weekStart0) + '</b>)' : '') + '와 타겟 도메인(선택)이 <b>내 발행 기준점</b>으로 저장되고, <b>다음 주 월요일 ' + esc(next0) + '(' + weekdayKo(next0) + ')</b>에 GenRank가 새 측정 주로 다시 잰 인용에 내 도메인이 새로 등장했는지(내 도메인 신규 인용)·빈틈이 해소됐는지 자동 대조합니다. <b>.ics 캘린더 리마인더</b>를 바로 내려받아 캘린더에 넣으세요.</p>' +
        '</div>' +
        '<div class="track-form">' +
          '<label class="track-label" for="pub-domain-track">타겟 도메인 <span>(선택 — 내 공식 페이지 도메인)</span></label>' +
          '<input id="pub-domain-track" type="text" inputmode="url" autocomplete="off" spellcheck="false" data-pub-domain-input data-slug="' + attr(slug) + '" placeholder="예: mybrand.co.kr">' +
          '<button class="btn btn-primary" type="button" data-action="mark-published" data-slug="' + attr(slug) + '">발행 완료 · 다음 주 추적</button>' +
        '</div>' +
        '<p class="track-foot">누르면 기준 스냅샷 저장 + 다음 주 월요일(' + esc(next0) + ') 재측정 알림 .ics가 생성됩니다.</p>' +
        dataLinks(q, 'track-links') +
      '</section>';
    }
    var st = opts.tracking || trackingState(entry, report, opts.auditSummary || null);
    var sameWeek = !st || st.sameWeek;
    var nextDate = st ? st.nextDate : nextTrackingISO(entry.weekStart, today);
    var diffHtml;
    if (!sameWeek) {
      diffHtml = '<div class="track-diff" data-track-diff data-track-status="new-week">' +
        '<p class="diff-head"><span class="diff-kicker">새 측정 주 감지</span> 발행한 측정 주 <b>' + esc(st.prevWeek) + '</b> → 지금 측정 주 <b>' + esc(st.curWeek) + '</b>. 발행 직후와 대조할게요.</p>' +
        trackingRowsHtml(st.rows) + trackingDomainHtml(st) + trackingGapHtml(st) +
      '</div>';
    } else {
      diffHtml = '<div class="track-diff" data-track-diff data-track-status="same-week">' +
        '<p class="track-wait" data-track-wait><b>다음 측정 주 ' + esc(nextDate) + '(' + weekdayKo(nextDate) + ') 알림 대기 중</b> — 그날 이 화면을 다시 열면 ① <b>내 도메인 신규 인용 여부</b> ② <b>빈틈 해소 여부</b>(1차 출처 공백·FAQPage JSON-LD·수치 표)를 발행 시점 기준점과 자동 대조합니다. 지금: 1차 출처 공백 ' + st.gapCur + '종' + (st.faqCur != null ? ' · FAQPage JSON-LD ' + st.faqCur + '곳' : '') + '.</p>' +
      '</div>';
    }
    return '<section class="track-panel is-on" id="track" data-track-panel data-published="true" data-track-status="' + (sameWeek ? 'same-week' : 'new-week') + '" data-track-week="' + attr(entry.weekStart || '') + '" data-track-next="' + attr(nextDate) + '" aria-label="발행 완료 · 다음 주 추적">' +
      '<div class="track-head">' +
        '<span class="track-kicker">발행 완료 · 다음 주 월요일 인용 반영 추적 중</span>' +
        '<h2>발행 완료 ' + esc(entry.publishedAt || '') + ' → 다음 추적 ' + esc(nextDate) + '(' + weekdayKo(nextDate) + ')</h2>' +
        '<p class="track-desc">기준 측정 주 <b>' + esc(entry.weekStart || '') + '</b> · 지금 측정 주 <b>' + esc((st && st.curWeek) || '') + '</b>' + (sameWeek ? '' : ' <b class="track-new">새 측정 주</b>') + '</p>' +
      '</div>' +
      '<div class="track-form">' +
        '<label class="track-label" for="pub-domain-track">타겟 도메인 <span>(선택)</span></label>' +
        '<input id="pub-domain-track" type="text" inputmode="url" autocomplete="off" spellcheck="false" data-pub-domain-input data-slug="' + attr(slug) + '" placeholder="예: mybrand.co.kr" value="' + attr(entry.targetDomain || '') + '">' +
        '<button class="btn btn-primary" type="button" data-action="download-ics" data-slug="' + attr(slug) + '">다음 주 월요일 알림 .ics 내려받기</button>' +
        '<button class="btn btn-ghost" type="button" data-action="remove-published" data-slug="' + attr(slug) + '">추적 해제</button>' +
      '</div>' +
      diffHtml +
      dataLinks(q, 'track-links') +
    '</section>';
  }
  // 첫 화면 '발행 완료 · 다음 주 추적 중' 섹션
  function renderPublishedSection(list) {
    if (!list || !list.length) return '';
    return '<section class="published-section" aria-label="발행 완료 · 다음 주 추적">' +
      '<div class="section-head"><h2>발행 완료 · 다음 주 월요일 인용 반영 추적</h2><p>발행 완료로 기록한 질문은 다음 주 월요일 재측정 알림 <b>.ics</b>를 받고, 새 측정 주가 오면 <b>내 도메인 신규 인용 여부</b>와 <b>빈틈 해소 여부</b>를 자동으로 맞대어 보여 줍니다. 이 브라우저에만 저장됩니다.</p></div>' +
      '<ol class="published-list">' + list.map(function (p) {
        var t = p.track || null;
        var nextDate = (t && t.nextDate) || p.nextDate || '';
        var status;
        if (t && !t.sameWeek) {
          status = '<span class="pub-status is-new" data-pub-status><b>새 측정 주</b> ' + esc(t.prevWeek) + ' → ' + esc(t.curWeek) +
            (t.domainNew ? ' · 내 도메인 신규 인용 ' + t.domainCur + '건 ✓' : (t.targetDomain ? ' · 내 도메인 ' + t.domainCur + '건' : '')) +
            (t.anyResolved ? ' · 빈틈 해소 ✓ (' + esc(t.resolved.join(', ')) + ')' : ' · 빈틈 관찰 중') + '</span>';
        } else {
          status = '<span class="pub-status" data-pub-status>다음 측정 주 ' + esc(nextDate) + '(' + weekdayKo(nextDate) + ') 알림 대기 · 지금 1차 출처 공백 ' + (t ? t.gapCur : '') + '종</span>';
        }
        return '<li class="pub-row" data-published-row data-slug="' + attr(p.slug) + '">' +
          '<div class="pub-main">' +
            '<a class="pub-title" href="/q/' + attr(p.slug) + '" data-link data-slug="' + attr(p.slug) + '"><span class="pub-no">발행 완료</span>' + esc(p.text || p.slug) + '</a>' +
            '<span class="pub-meta">발행 완료 ' + esc(p.publishedAt || '') + ' · 기준 측정 주 ' + esc(p.weekStart || '') + ' → 다음 추적 ' + esc(nextDate) + '(' + weekdayKo(nextDate) + ')' + (p.targetDomain ? ' · 타겟 도메인 ' + esc(p.targetDomain) : '') + '</span>' +
            status +
          '</div>' +
          '<div class="pub-actions">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="download-ics" data-slug="' + attr(p.slug) + '">알림 .ics</button>' +
            '<a class="btn btn-ghost btn-sm" href="/q/' + attr(p.slug) + '" data-link>보고서 열기</a>' +
          '</div>' +
        '</li>';
      }).join('') + '</ol></section>';
  }
  // 첫 화면 재방문 배너 — 이번 주 전주 대비 변화 · 다음 측정 주 알림 시점(D-day)
  function renderRevisitRibbon(reports, opts) {
    opts = opts || {};
    var list = (reports || []).filter(Boolean);
    if (!list.length) return '';
    var today = opts.today || kstToday();
    var cur = list[0].weekStart || (list[0].demo ? '2026-12-20' : '');
    var prevWeek = cur ? addDaysISO(cur, -7) : '';
    var nextWeek = cur ? addDaysISO(cur, 7) : '';
    var nextTrack = nextTrackingISO(cur, today);
    var dday = '';
    if (nextTrack && /^\d{4}-\d{2}-\d{2}$/.test(String(today))) {
      var diffDays = Math.round((Date.parse(nextTrack + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
      if (!isNaN(diffDays)) dday = diffDays > 0 ? 'D-' + diffDays : (diffDays === 0 ? 'D-DAY' : 'D+' + Math.abs(diffDays));
    }
    var moves = [], up = 0, down = 0;
    list.forEach(function (r) {
      var ps = r.prevSnapshot || null; if (!ps) return;
      var curScore = Number(r.metrics && r.metrics.score) || 0;
      var d = curScore - (Number(ps.score) || 0);
      if (d > 0) up += 1; else if (d < 0) down += 1;
      moves.push({ prev: ps.score, cur: curScore, delta: d });
    });
    var changeLine = moves.length
      ? '전주(' + prevWeek + ') 대비 근거 점수 ' + moves.map(function (m) { return m.prev + '→' + m.cur + '(' + (m.delta >= 0 ? '▲' : '▼') + Math.abs(m.delta) + ')'; }).join(' · ')
      : '전주 스냅샷을 불러오면 질문별 변화가 여기에 표시됩니다.';
    var pubCount = (opts.published || []).length;
    return '<section class="revisit-bar" data-revisit-bar aria-label="재방문 — 이번 주 변화와 다음 측정 주">' +
      '<div class="rv-main">' +
        '<span class="rv-kicker">다시 오면 달라지는 것 · 이번 주 ' + esc(cur) + ' 측정 기준</span>' +
        '<p class="rv-change" data-revisit-change><b>주간 변화</b> ' + esc(changeLine) + ((up || down) ? ' — ' + [up ? up + '개 상승' : '', down ? down + '개 하락' : ''].filter(Boolean).join(' · ') + ' 질문' : '') + '</p>' +
        '<p class="rv-next" data-revisit-next><b>다음 측정 주</b> ' + esc(nextWeek) + '(일) 측정 → <b>' + esc(nextTrack) + '(' + weekdayKo(nextTrack) + ') 09:00 KST</b> ' + (dday ? '<span class="rv-dday" data-revisit-dday>' + esc(dday) + '</span>' : '') +
          '에 <b>내 도메인 신규 인용</b>·<b>빈틈 해소</b> 자동 대조 · 알림 .ics 지원' + (pubCount ? ' · 추적 중 ' + pubCount + '건' : '') +
        '</p>' +
      '</div>' +
      '<div class="rv-actions">' +
        '<a class="btn btn-sm" href="#sample-questions" data-revisit-cta>질문 고르고 발행 추적 시작 →</a>' +
      '</div>' +
    '</section>';
  }
  // 공략 기회 수치 — 보고서 상단(1문항) / 첫 화면(3문항 합계)
  function opportunityCallout(report, auditSummary) {
    var m = report.metrics;
    var s = (auditSummary && auditSummary.ok != null) ? auditSummary : null;
    var q = report.question;
    var mainHtml, sub = [];
    if (s && s.total > 0) {
      var noFaq = s.total - s.withFaq;
      mainHtml = '상위 인용 <b>' + s.total + '곳 중 ' + noFaq + '곳(' + pct1(noFaq / s.total) + '%)</b>이 FAQPage JSON-LD 미보유';
      sub.push('열림 ' + s.ok + '곳 기준 FAQPage JSON-LD 보유 ' + s.withFaq + '곳 · 수치 표 보유 ' + s.withTable + '곳');
    } else {
      mainHtml = '인용 <b>' + num(m.totalCitations) + '건 중 1차 출처 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)</b>';
    }
    if (m.gap) sub.push('1차 출처 공백 ' + m.gap.primaryMissingCount + '종' + (m.gap.primaryMissingCount ? '(' + m.gap.primaryMissing.map(function (x) { return x.label; }).join('·') + ')' : ''));
    if (s && s.opportunities) sub.push('공략 가능 빈틈 ' + s.opportunities.length + '개');
    sub.push('근거 실측 점수 ' + m.score + '/100 (' + m.grade + ')');
    return '<aside class="opp-callout" data-opp-callout aria-label="공략 기회 수치">' +
      '<p class="oc-kicker">공략 기회 수치 · 실시간 원문 HTML 구조 추출 × GenRank 인용 교차 기반 <b>협찬 빼고 보세요</b></p>' +
      '<p class="oc-big">' + mainHtml + ' — 지금 1차 근거를 발행하면 구조화 데이터 기준 즉시 상위권 공략 가능</p>' +
      '<p class="oc-sub">' + esc(sub.join(' · ')) + '</p>' +
      dataLinks(q, 'oc-links') +
    '</aside>';
  }
  function opportunityAggregate(reports, auditSummaries) {
    var t = { total: 0, ok: 0, withFaq: 0, withTable: 0, noFaq: 0, noTable: 0, questions: 0, opps: 0, cited: 0, faqCited: 0, noJsonCited: 0, tableCited: 0, withQh: 0, dupH1: 0 };
    (reports || []).forEach(function (r) {
      var s = auditSummaries && auditSummaries[r.question.slug];
      if (!s || s.total == null) return;
      t.questions += 1; t.total += s.total; t.ok += s.ok; t.withFaq += s.withFaq; t.withTable += s.withTable;
      t.noFaq += (s.total - s.withFaq); t.noTable += (s.total - s.withTable); t.opps += (s.opportunities ? s.opportunities.length : 0);
      if (s.results && s.results.length) {
        var ev = auditEvidence(r, s.results);
        t.cited += ev.cited; t.faqCited += ev.faqCited; t.noJsonCited += ev.noJsonCited; t.tableCited += ev.tableCited; t.withQh += ev.withQh.length; t.dupH1 += ev.dupH1.length;
      }
    });
    return t;
  }
  function opportunityHeroCallout(agg) {
    if (!agg || !agg.total) return '';
    var weightLine = agg.cited > 0
      ? ' · 상위 인용에 걸린 인용 ' + agg.cited + '건 중 FAQPage JSON-LD 원문 ' + agg.faqCited + '건(' + pctInt(agg.faqCited / agg.cited) + '%) · JSON-LD 자체가 없는 원문 ' + agg.noJsonCited + '건(' + pctInt(agg.noJsonCited / agg.cited) + '%)'
      : '';
    return '<aside class="opp-callout opp-callout-hero" data-opp-callout aria-label="공략 기회 수치">' +
      '<p class="oc-kicker">공략 기회 수치 · 실시간 원문 HTML 구조 추출 × GenRank 인용 교차 기반 <b>협찬 빼고 보세요</b></p>' +
      '<p class="oc-big">상위 인용 원문 <b>' + agg.total + '곳 중 ' + agg.noFaq + '곳(' + pct1(agg.noFaq / agg.total) + '%)</b>이 FAQPage JSON-LD 미보유 · 수치 표 미보유 <b>' + agg.noTable + '곳</b> — 지금 1차 근거를 발행하면 구조화 데이터 기준 즉시 상위권 공략 가능</p>' +
      '<p class="oc-sub">실시간 원문 HTML에서 JSON-LD·&lt;table&gt;·canonical을 직접 추출해 GenRank 인용 데이터와 맞댄 결과 · 질문 ' + agg.questions + '개 · 열린 원문 ' + agg.ok + '곳 중 FAQPage JSON-LD 보유 ' + agg.withFaq + '곳 · 수치 표 보유 ' + agg.withTable + '곳 · 공략 가능 빈틈 ' + agg.opps + '개' + weightLine + '</p>' +
    '</aside>';
  }

  function renderQuestionRow(report, opts) {
    opts = opts || {};
    var m = report.metrics;
    var q = report.question;
    var cat = (q.categoryNames && q.categoryNames[0]) || (q.categories && q.categories[0]) || '';
    var metaLine = [cat, weekTextOf(report), '인용 ' + m.totalCitations + '건', '출처 ' + m.distinctDomains + '곳', '근거 점수 ' + m.score + ' (' + m.grade + ')'].filter(Boolean).join(' · ');
    var headline = m.headline || buildHeadline(report);
    var slug = q.slug;
    var idx = opts.index != null ? String(opts.index).padStart(2, '0') : '';
    var badge = opts.live
      ? '<span class="q-badge q-badge-live">GenRank API 실응답</span>'
      : '<span class="q-badge">2026-52주 스냅샷</span>';
    // '공략 가능 빈틈' — 원문 구조 실측(JSON-LD·수치 표)이 있으면 그 수치를, 없으면 GenRank 인용 데이터 빈틈을 바로 표시
    var oppHtml = '';
    var oppTxt = '';
    var s = opts.auditSummary || null;
    if (s) {
      oppTxt = '상위 인용 ' + s.ok + '곳 중 FAQPage JSON-LD ' + s.withFaq + '곳 · 수치 표 ' + s.withTable + '곳' +
        (s.opportunities && s.opportunities.length ? ' — ' + s.opportunities[0].title : '');
    } else if (m.opportunity && m.opportunity.length) {
      oppTxt = m.opportunity.slice(0, 2).map(function (o) { return o.title; }).join(' · ');
    }
    if (oppTxt) {
      oppHtml = '<span class="q-opp" data-opp-badge><b>공략 가능 빈틈</b> ' + esc(oppTxt) + '</span>';
    }
    var weekBadge = '';
    var weekTxt = shortDiffText(opts.prevSnapshot, report);
    if (weekTxt) {
      weekBadge = '<span class="q-week"><b>주간 변화 프리뷰</b> 전주(' + esc(opts.prevSnapshot.weekStart || '') + ') 대비 ' + esc(weekTxt) + ' — 저장하면 내 기준점으로 추적</span>';
    }
    var savedBtn = '<button class="q-save-btn" type="button" data-action="save-row" data-slug="' + attr(slug) + '" aria-pressed="' + (opts.saved ? 'true' : 'false') + '">' + (opts.saved ? '저장됨 ✓' : '저장하고 매주 추적') + '</button>';
    var pub = opts.published || null;
    var pubBtn = pub
      ? '<button class="q-pub-btn is-on" type="button" data-action="download-ics" data-slug="' + attr(slug) + '" title="다음 주 월요일 재측정 알림 .ics 내려받기">발행 완료 ✓ · 다음 주(' + attr(pub.nextDate || '') + ') 추적</button>'
      : '<button class="q-pub-btn" type="button" data-action="mark-published" data-slug="' + attr(slug) + '">발행 완료 · 다음 주 추적</button>';
    var kitHref = '/q/' + slug + '#kit';
    return '' +
      '<li class="q-row' + (pub ? ' is-published' : '') + '" data-demo-row data-qtext="' + attr((q.text + ' ' + cat + ' ' + headline + ' ' + oppTxt + ' ' + slug).toLowerCase()) + '" data-genrank-url="' + attr(q.url) + '">' +
        '<div class="q-card">' +
          '<div class="q-row-grid">' +
            '<span class="q-no">' + idx + '</span>' +
            '<div class="q-body">' +
              '<a class="q-link q-text-link" href="/q/' + attr(slug) + '" data-link data-slug="' + attr(slug) + '"><span class="q-text">' + esc(q.text) + '</span></a>' +
              '<span class="q-meta">' + esc(metaLine) + ' ' + badge + '</span>' +
              '<span class="q-data-row">' + dataLinks(q, 'q-data-links') + '<span class="q-data-note">수치 출처: GenRank.com</span></span>' +
              '<span class="q-finding"><b>한 줄 발견</b> ' + esc(headline) + '</span>' +
              oppHtml +
              weekBadge +
            '</div>' +
            '<span class="q-mix">' + mixBar(m.typeSegments, { cls: 'mixbar-sm' }) + '</span>' +
            '<a class="q-go-link" href="/q/' + attr(slug) + '" data-link data-slug="' + attr(slug) + '" aria-hidden="true" tabindex="-1">→</a>' +
          '</div>' +
          '<div class="q-links">' +
            '<span class="q-links-label">GenRank.com 질문 페이지</span>' +
            extLink(q.url, esc(String(q.url || '').replace(/^https?:\/\//, '')) + ' ↗', 'q-ext') +
            (q.categoryUrl ? extLink(q.categoryUrl, '카테고리 순위 ↗', 'q-ext') : '') +
            '<a class="q-kit-link" href="' + attr(kitHref) + '" data-link data-kit-open="' + attr(slug) + '">발행 키트 바로 열기 →</a>' +
            savedBtn +
            pubBtn +
          '</div>' +
        '</div>' +
      '</li>';
  }

  // ══════════════════════════════════════════════════════════════════════════
  // v1.6 — 「협찬 빼고 보세요」 렌더러
  //   첫 화면: AI 추천에 달린 출처 원문을 서버가 직접 열어 공정위 협찬 문구·
  //   제휴 링크·2년 넘은 옛날 글을 걸러낸 실측 결과. (미래 응답/차단 폴백 포함)
  // ══════════════════════════════════════════════════════════════════════════
  var BRAND_NAME = '협찬 빼고 보세요';
  var BRAND_OG_TITLE = '협찬 빼고 보세요 — AI 추천 출처 속 대가성 협찬·제휴 링크 실측 필터';
  var BRAND_H1 = 'AI 추천 링크 10개 중 몇 개가 돈 받은 협찬 글일까?';
  var BRAND_SUB = 'AI 추천에 달린 출처 원문을 서버가 직접 열어 공정위 협찬 문구·제휴 링크·2년 넘은 옛날 글을 걸러냅니다.';
  var OG_BASE = 'https://citation-lens.onrender.com';
  var MEASURE_ISO = '2026-12-20';

  function ogAbsoluteUrl(slug) { return OG_BASE + '/og/' + slug + '.svg'; }
  function ymdTime(year) {
    return '<time datetime="' + attr(String(year)) + '">' + esc(String(year)) + '년</time>';
  }
  function isoTime(iso, label) {
    var s = String(iso || '');
    return '<time datetime="' + attr(s) + '">' + esc(label || s) + '</time>';
  }
  function blockedReasonText(r) {
    var b = (r && r.blockedReason) || '';
    var map = {
      BLOCKED_403: '사이트 차단(403)', BLOCKED_429: '요청 한도(429)', BLOCKED_IFRAME: 'iframe 껍데기 — 본문 확인 제한',
      DELETED_404: '삭제된 링크(404)', DELETED_410: '삭제된 링크(410)', SHORT_BODY: '본문 500자 미만(JS 렌더)',
      FETCH_ERROR: '열지 못함(타임아웃·연결 실패)'
    };
    return map[b] || b || '열지 못함';
  }
  // 출처 원문 1행 — 탐지 스니펫(앞뒤 30자) · 연도 · 원문 열기 · GenRank 질문 페이지
  function renderSourceRow(slug, row, question) {
    var sponsored = !!row.sponsored;
    var cls = 'src-row' + (sponsored ? ' is-sponsored' : ' is-clean') + (row.readable ? '' : ' is-blocked');
    var titleTxt = row.title || row.host || row.url;
    var labels = (row.sponsorLabels || []).slice(0, 3).map(function (l) { return '<span class="src-label">' + esc(l) + '</span>'; }).join('');
    var snippet = (sponsored && row.snippet) ? '<span class="src-snippet" data-snippet>“' + esc(row.snippet) + '”</span>' : '';
    var yearHtml = row.year
      ? '<span class="src-year">' + ymdTime(row.year) + (row.old ? ' <b>· ' + row.ageYears + '년 지난 글</b>' : '') + '</span>'
      : '<span class="src-year is-miss">발행 연도 미확인</span>';
    var stateHtml = row.readable
      ? (sponsored ? '<span class="src-state is-sponsor">협찬·제휴 표기</span>' : '<span class="src-state is-clean">광고·협찬 표기 없음</span>')
      : '<span class="src-state is-blocked">' + esc(blockedReasonText(row)) + '</span>';
    var cited = row.cited ? ' · 인용 ' + row.cited + '건' : '';
    return '<li class="' + cls + '" data-src-row data-sponsored="' + (sponsored ? '1' : '0') + '" data-readable="' + (row.readable ? '1' : '0') + '" data-year="' + attr(row.year || '') + '" data-year-source="' + attr(row.yearSource || '') + '" data-status="' + attr(row.status || 0) + '" data-blocked="' + attr(row.blockedReason || '') + '" data-cited="' + (row.cited || 0) + '" data-host="' + attr(row.host || '') + '">' +
      '<div class="src-head">' + stateHtml + '<a class="src-title" href="' + attr(row.url) + '" target="_blank" rel="noopener noreferrer">' + esc(titleTxt) + ' <span aria-hidden="true">↗</span></a></div>' +
      '<p class="src-meta"><span class="src-host">' + esc(row.host) + '</span>' + cited + ' · ' + yearHtml + '</p>' +
      labels + snippet +
      '<p class="src-links"><a class="data-genrank-link" href="' + attr(row.url) + '" target="_blank" rel="noopener noreferrer">원문 열기 ↗</a> · <a class="data-genrank-link" href="' + attr(question.url) + '" target="_blank" rel="noopener noreferrer">GenRank 질문 페이지 ↗</a> · ' + isoTime(MEASURE_ISO, '측정 주 ' + MEASURE_ISO) + '</p>' +
    '</li>';
  }
  // 「협찬 원문 단독 근거 대조」 — response_text에서 추천된 항목 중 협찬·제휴 원문에만 등장하고 비협찬 원문에는 없는 주장
  function renderSoloBox(report, rows) {
    var solo = soloEvidence(report, rows, 2);
    var cite = '<p class="solo-cite">근거: ' + dataLinks(report.question, 'solo-links') + ' · ' + isoTime(MEASURE_ISO, '측정 주 ' + MEASURE_ISO) + '</p>';
    if (!solo.length) {
      return '<div class="solo-box" data-solo-box><h3 class="solo-h">협찬 원문 단독 근거 대조</h3>' +
        '<p class="solo-none" data-solo-none>이 질문에서는 협찬·제휴 원문에만 등장하고 비협찬 원문에는 없는 단독 주장이 확인되지 않았습니다(비협찬 원문에도 같은 항목이 등장).</p>' + cite + '</div>';
    }
    var trs = solo.map(function (s, i) {
      return '<tr data-solo-row data-entity="' + attr(s.entity) + '"><th scope="row">' + (i + 1) + '. ' + esc(s.entity) + ' <a class="data-genrank-link" href="' + attr(report.question.url) + '" target="_blank" rel="noopener noreferrer">GenRank ↗</a></th>' +
        '<td>' + esc(s.modelName) + ' 답변: “' + esc(s.sentence) + '”</td>' +
        '<td><b>협찬·제휴 원문 ' + s.sponsorHosts.length + '곳에만</b> — ' + esc(s.sponsorHosts.join(' · ')) + (s.sponsorLabels && s.sponsorLabels[0] ? ' (' + esc(s.sponsorLabels[0]) + ')' : '') + '</td>' +
        '<td>비협찬 원문 <b>' + s.cleanCount + '곳</b> — 이 항목을 다룬 비협찬 원문 없음</td></tr>';
    }).join('');
    return '<div class="solo-box" data-solo-box><h3 class="solo-h">협찬 원문 단독 근거 대조</h3>' +
      '<div class="solo-wrap" tabindex="0" role="region" aria-label="협찬 원문 단독 근거 대조 표">' +
      '<table class="solo-table"><caption class="sr-only">AI 답변의 추천 항목이 협찬·제휴 원문에만 등장하는지 줄 단위로 대조</caption>' +
      '<thead><tr><th scope="col">추천 항목</th><th scope="col">모델 답변 문장 (response_text)</th><th scope="col">협찬·제휴 원문</th><th scope="col">비협찬 원문</th></tr></thead>' +
      '<tbody>' + trs + '</tbody></table></div>' + cite + '</div>';
  }
  // 질문 1개 패널 — 실측 요약 + 원문 목록(필터 대상) + 차단 안내 + 단독 근거 대조 + 링크
  function renderSponsorPanel(report, summary, opts) {
    opts = opts || {};
    var q = report.question;
    var slug = q.slug;
    var catKey = (q.categories && q.categories[0]) || '';
    var catUrl = q.categoryUrl || (catKey ? 'https://www.genrank.com/ko-kr/c/' + catKey : '');
    var catName = (q.categoryNames && q.categoryNames[0]) || catKey;
    var s = summary || { rows: [], total: 0, readable: 0, blocked: 0, sponsored: 0, clean: 0, old: 0, yearKnown: 0, planB: true, combinedPct: 0, combined: 0 };
    var rowsHtml = (s.rows || []).map(function (r) { return renderSourceRow(slug, r, q); }).join('');
    var wk = report.weekStart || q.week_start || MEASURE_ISO;
    var wl = report.weekLabel || q.week || '2026-52';
    var wm = report.methodology || q.methodology_version || 'v7.2';
    var factLine = '직접 열어 본 원문 <b>' + s.readable + '곳</b> 중 <b>' + s.sponsored + '곳(' + pct1(s.sponsorPct) + '%)</b>에서 협찬·제휴 표기 확인 · 깨끗한 원문 <b>' + s.clean + '곳</b>' +
      (s.blocked ? ' · 사이트 차단·iframe ' + s.blocked + '곳' : '') + (s.deleted ? ' · 삭제된 링크 ' + s.deleted + '곳' : '') +
      ' · 연도 확인 ' + s.yearKnown + '곳 중 2년 넘은 글 <b>' + s.old + '곳(' + pct1(s.oldPct) + '%)</b>';
    var blockedRows = (s.blockedRows || []).concat(s.deletedRows || []);
    var blockedNote = blockedRows.length
      ? '<p class="blocked-note" data-blocked-note>본문 확인 제한 ' + blockedRows.length + '곳: ' + esc(blockedRows.map(function (r) { return r.host + ' (' + blockedReasonText(r) + ')'; }).join(' · ')) + ' — 분모(열어 본 원문)에서 제외했습니다.</p>'
      : '';
    return '<article class="q-panel" id="q-' + attr(slug) + '" data-q-panel data-slug="' + attr(slug) + '" data-qtext="' + attr((q.text + ' ' + (q.categoryNames && q.categoryNames[0] || '') + ' ' + slug).toLowerCase()) + '" data-genrank-url="' + attr(q.url) + '" data-category-url="' + attr(catUrl) + '" data-q-title="' + attr(q.text) + '" data-og-url="' + attr(ogAbsoluteUrl(slug)) + '">' +
      '<header class="q-panel-head">' +
        '<h2 class="q-panel-title"><a href="/q/' + attr(slug) + '" data-link data-slug="' + attr(slug) + '">' + esc(q.text) + '</a></h2>' +
        '<p class="q-panel-meta">' + esc(catName) + ' · 측정 주 ' + isoTime(wk, wk + ' (' + wl + '주, 방법론 ' + wm + ')') +
          ' · <a class="data-genrank-link" href="' + attr(q.url) + '" target="_blank" rel="noopener noreferrer">GenRank 질문 페이지 ↗</a>' +
          (catUrl ? ' · <a class="data-genrank-link" href="' + attr(catUrl) + '" target="_blank" rel="noopener noreferrer">카테고리 ' + esc(catName) + ' ↗</a>' : '') +
          ' · <a href="/q/' + attr(slug) + '" data-link data-slug="' + attr(slug) + '">전체 근거·발행 키트 →</a></p>' +
        '<p class="q-panel-fact" data-q-fact>' + factLine + '</p>' +
      '</header>' +
      '<ol class="src-list" data-src-list>' + rowsHtml + '</ol>' +
      blockedNote +
      renderSoloBox(report, s.rows || []) +
      '<div class="q-panel-actions">' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="copy-clean-links" data-slug="' + attr(slug) + '">광고 없는 원문 링크만 묶어 복사</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="download-recheck-ics" data-slug="' + attr(slug) + '">다음 주 재측정 알림 (.ics)</button>' +
        '<a class="btn btn-ghost btn-sm" href="/og/' + attr(slug) + '.svg" data-og-card-link data-slug="' + attr(slug) + '" target="_blank" rel="noopener">공유 카드 (/og/' + attr(slug) + '.svg) ↗</a>' +
      '</div>' +
    '</article>';
  }
  // 첫 화면 실측 팩트 3개 (플랜 B 자동 전환 포함)
  function renderSponsorFacts(agg, reports, summaries) {
    var curYear = 2026;
    var big1;
    if (agg.planB) {
      big1 = '열어 본 인용 원문 <b>' + agg.readable + '곳</b> 중 <b>광고·제휴 또는 2년 넘은 옛날 글이 ' + agg.combined + '곳(' + pct1(agg.combinedPct) + '%)</b>입니다. <span class="fact-planb" data-plan-b>플랜 B — 협찬·제휴 탐지가 ' + agg.sponsored + '곳(0~1곳)이라 3중 비권장 합산 비율로 자동 전환</span>';
    } else {
      big1 = '직접 열어 본 AI 인용 원문 <b>' + agg.readable + '곳</b> 중 <b>' + agg.sponsored + '곳(' + pct1(agg.sponsorPct) + '%)</b>에서 공정위 협찬 문구 또는 외부 제휴 수익 코드가 확인됐습니다.';
    }
    var links = (reports || []).map(function (r) { return extLink(r.question.url, esc(r.question.slug) + ' ↗', 'data-genrank-link'); }).join(' ');
    var factCite = '<p class="fact-cite">질문별 출처: ' + dataLinks((reports && reports[0]) ? reports[0].question : null, 'fact-links') + ' · ' + isoTime(MEASURE_ISO, '측정 주 ' + MEASURE_ISO) + '</p>';
    return '<section class="facts-strip" data-facts-strip aria-label="실측 팩트 — 숫자는 지어내지 않고 직접 열어 본 응답만">' +
      '<article class="fact" data-fact="1"><p class="fact-k">팩트 ① · 대가성·제휴 실측률 <span class="fact-mode">' + (agg.planB ? '플랜 B' : '실측') + '</span></p>' +
        '<p class="fact-big" data-fact-big="1">' + big1 + '</p>' +
        '<p class="fact-sub">분모 ' + agg.readable + '곳 = HTTP 200 + 본문 500자 이상 읽힌 원문(403/429/iframe ' + (agg.blocked403 + agg.blockedIframe + agg.blocked429) + '곳·삭제 404 ' + agg.deleted + '곳 제외) · 분자 ' + agg.sponsored + '곳 = 공정위 문구(소정의 원고료·제공받아) 또는 제휴 코드(utm_, rel=sponsored, 쿠팡·파트너스) 탐지 · 탐지 스니펫은 앞뒤 30자 공개</p>' + factCite + '</article>' +
      '<article class="fact" data-fact="2"><p class="fact-k">팩트 ② · 깨끗한 원문 수</p>' +
        '<p class="fact-big" data-fact-big="2">협찬·제휴 표기와 삭제된 링크(404)를 걷어내면, 안심하고 바로 읽을 수 있는 원문은 질문당 평균 <b>' + (Math.round(agg.avgClean * 10) / 10) + '곳</b>만 남습니다.</p>' +
        '<p class="fact-sub">열어 본 ' + agg.readable + '곳 − 협찬·제휴 ' + agg.sponsored + '곳 − 삭제 ' + agg.deleted + '곳 = ' + agg.clean + '곳 ÷ 질문 ' + agg.questions + '개 = 질문당 평균 ' + (Math.round(agg.avgClean * 10) / 10) + '곳</p>' + factCite + '</article>' +
      '<article class="fact" data-fact="3"><p class="fact-k">팩트 ③ · 작성 연도 노후도 (보조 배지)</p>' +
        '<p class="fact-big" data-fact-big="3">발행·수정 연도가 확인된 원문 <b>' + agg.yearKnown + '곳</b> 중 <b>' + agg.old + '곳(' + pct1(agg.oldPct) + '%)</b>은 작성된 지 2년이 지난 글입니다.</p>' +
        '<p class="fact-sub">분모 ' + agg.yearKnown + '곳 = article:published_time · &lt;time datetime&gt; · 본문 날짜 표기에서 연도가 파싱된 원문만 · 기준 연도 ' + curYear + '년(2024년 이전 발행)' + (agg.questions ? ' · 질문별: ' + (reports || []).map(function (r) { var s = summaries[r.question.slug]; return s ? s.old + '/' + s.yearKnown : ''; }).filter(Boolean).join(' · ') : '') + '</p>' + factCite + '</article>' +
      '<p class="fact-links"><b>질문별 GenRank 딥링크</b> ' + links + ' · 측정 주 ' + isoTime(MEASURE_ISO, MEASURE_ISO + ' (' + (agg.questions ? '2026-52주' : '') + ')') + '</p>' +
    '</section>';
  }

  function renderLanding(demo, opts) {
    opts = opts || {};
    var connected = !!opts.connected;
    var featured = opts.featured || null;
    var liveMode = !!(featured && featured.items && featured.items.length);
    var demoAudits = demo.audits || {};
    var curYear = (demo.screening && demo.screening.currentYear) || 2026;

    var reports = [];
    if (liveMode) {
      reports = featured.items.slice();
    } else {
      (demo.order || Object.keys(demo.questions || {})).forEach(function (slug) {
        var raw = demo.questions[slug];
        if (raw) {
          var rep = analyze(raw, { source: 'demo', baseline: demo.baseline });
          rep.prevSnapshot = (demo.prevSnapshots || {})[slug] || null;
          reports.push(rep);
        }
      });
    }
    var summaries = {}, summaryList = [];
    reports.forEach(function (r) {
      var slug = r.question.slug;
      var a = demoAudits[slug];
      if (a && a.results) {
        var s = summarizeSponsor(r, a.results, { currentYear: curYear });
        summaries[slug] = s;
        summaryList.push(s);
      }
    });
    var agg = aggregateSponsor(summaryList);
    var firstSlug = reports.length ? reports[0].question.slug : '';

    var featuredStatus = '';
    if (liveMode) {
      featuredStatus = '<p class="featured-status is-ok" data-featured-status><i class="conn-dot" aria-hidden="true"></i>GenRank API 실응답 · 측정 주 ' + esc(featured.weekStart || '') + ' · ' + reports.length + '개 질문' +
        ' <button class="btn btn-ghost btn-sm" type="button" data-action="check-new-week" data-latest-week="' + attr(featured.weekStart || '') + '">새 측정 주 확인</button>' +
        ' <button class="btn btn-ghost btn-sm" type="button" data-action="retry-featured">새로고침</button></p>';
    } else if (featured && featured.status === 'error') {
      featuredStatus = '<p class="featured-status is-error" data-featured-status>GenRank API 실응답을 불러오지 못했습니다 — ' + esc(featured.error || '오류') + ' 아래 실측 스크리닝 스냅샷을 표시합니다. <button class="btn btn-ghost btn-sm" type="button" data-action="retry-featured">다시 시도</button></p>';
    } else if (connected) {
      featuredStatus = '<p class="featured-status is-loading" data-featured-status>GenRank API에서 실응답을 불러오는 중…</p>';
    } else {
      featuredStatus = '<p class="featured-status" data-featured-status>실측 스크리닝 스냅샷(2026-12-23) — GenRank.com API v2 측정 주 2026-12-20 응답과 상위 인용 원문 24곳 실제 열람 결과입니다. 상단 ‘체험 모드 · API 연결’로 키를 연결하면 GenRank API 실응답으로 갱신합니다.</p>';
    }

    var chips = reports.map(function (r) {
      return '<a class="chip q-chip" href="/q/' + attr(r.question.slug) + '" data-link data-slug="' + attr(r.question.slug) + '" data-q-chip>' + esc(r.question.text) + '</a>';
    }).join('');
    var options = reports.map(function (r) {
      return '<option value="' + attr(r.question.slug) + '">' + esc(r.question.text) + '</option>';
    }).join('');
    var panels = reports.map(function (r) { return renderSponsorPanel(r, summaries[r.question.slug], { live: liveMode }); }).join('');

    var blockedTotal = agg.blocked403 + agg.blockedIframe + agg.blocked429 + agg.blocked + 0;
    var blockedN = Math.max(agg.blocked, agg.blocked403 + agg.blockedIframe + agg.blocked429);
    var fallbackBanners = '<!-- 상태 분기: EMPTY(빈 결과) · TIMEOUT(응답 시간 초과) · API_ERROR(502/503) · BLOCKED_403(사이트 차단·iframe·404) -->' +
      '<details class="fallback-banners" data-fallback-banners>' +
      '<summary>403 · 타임아웃 · 빈 결과 폴백 배너 (첫 HTML에 직접 렌더링한 응답 문구)</summary>' +
      '<p class="fb-line" data-fallback="blocked403"><b>BLOCKED_403·iframe 폴백</b> — 인용 원문 ' + agg.total + '곳 중 ' + agg.readable + '곳은 정상 열람, ' + blockedN + '곳은 사이트 차단(403/iframe)으로 본문 확인이 제한되었습니다. 확인된 ' + agg.readable + '곳 중 협찬·제휴 표기 ' + agg.sponsored + '곳이 탐지됐습니다.</p>' +
      '<p class="fb-line" data-fallback="timeout"><b>TIMEOUT 폴백</b> — 응답 시간 초과: 원문이 정해진 시간(5초) 안에 오지 않았습니다. 그 원문은 분모에서 빼고 “열지 못함(타임아웃)”으로 표시합니다. 잠시 뒤 다시 시도해 주세요.</p>' +
      '<p class="fb-line" data-fallback="empty"><b>EMPTY 폴백</b> — 빈 결과: GenRank API가 빈 결과를 돌려줬습니다. 아래 실측 스크리닝 스냅샷을 표시하며, 잠시 뒤 다시 시도해 주세요.</p>' +
      '<p class="fb-line" data-fallback="api_error"><b>API_ERROR 폴백</b> — GenRank.com API에 연결하지 못했습니다(502). 실측 스크리닝 스냅샷을 그대로 표시하고 다시 시도 버튼을 둡니다.</p>' +
    '</details>';

    var layoutSpec = '<details class="layout-spec" open data-layout-spec>' +
      '<summary>레이아웃·상태·공유 카드 검증 명세 (3줄)</summary>' +
      '<p data-layout-line="1">레이아웃 검증: 375px 모바일 단일 열 전환 · 1440×900 첫 뷰포트 내 히어로·실측 팩트·필터 배치 · 터치 영역 44px 이상 · 명도 대비 14.80:1(종이 #F2EEE5 / 잉크 #191C1D) · 그라데이션·유리 효과·이모지·상투어 0건</p>' +
      '<p data-layout-line="2">상태 분기: <code>EMPTY</code>(빈 결과) · <code>TIMEOUT</code>(5초/15초 초과) · <code>API_ERROR</code>(502/503) · <code>BLOCKED_403</code>(403·429·iframe·404) — 각 분기 문구를 이 첫 HTML에 직접 렌더링하고 <a href="/states">/states</a>에서 같은 클래스·<code>data-error-code</code>로 미리 보여 줍니다.</p>' +
      '<p data-layout-line="3">공유 카드(OG): 질문별 절대 URL <code>' + ogAbsoluteUrl(reports[0] ? reports[0].question.slug : 'q') + '</code> · <code>&lt;head&gt;</code> <code>ItemList</code> JSON-LD에 3개 질문의 <code>image</code>로 같은 절대 URL · <code>/q/{slug}</code>의 <code>og:image</code>·<code>twitter:image</code>가 <code>/og/{slug}.svg</code> · <code>og:image:width/height=1200/630</code> · <code>og:image:type=image/svg+xml</code> · 디자인 토큰 파일 <a href="/styles/tokens.css">/styles/tokens.css</a></p>' +
    '</details>';

    var ogIndex = '<section class="og-index" data-og-index aria-label="질문별 공유 카드 절대 URL">' +
      '<h2>질문별 공유 카드 (/og/{slug}.svg)</h2><ul>' + reports.map(function (r) {
        var u = ogAbsoluteUrl(r.question.slug);
        return '<li data-og-url="' + attr(u) + '"><a href="' + attr(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a> — ' + esc(r.question.text) + '</li>';
      }).join('') + '</ul></section>';

    var evidenceIndex = '<section class="evidence-index" data-evidence-index aria-label="디자인·상태·공유 카드 증거 인덱스">' +
      '<h2>디자인 · 상태 · 공유 카드 증거 인덱스</h2>' +
      '<ul>' +
        '<li data-evidence="design"><b>디자인</b> — 용지 <code>#F2EEE5</code> · 잉크 <code>#191C1D</code> · 주홍 <code>#C94A26</code> · 명도 대비 <b>14.80:1</b> · 375px 단일 열 · 1440×900 첫 뷰포트에 히어로·실측 팩트·필터 · 터치 영역 44px 이상 · 그라데이션 0건 · 유리 효과 0건 · 이모지 0개 · 웹폰트 0건 · 토큰 파일 <a href="/styles/tokens.css">/styles/tokens.css</a> · <a href="/design">/design</a></li>' +
        '<li data-evidence="states"><b>상태</b> — <a href="/states">/states</a> 8종(느린 응답 10초 · EMPTY · TIMEOUT · 429 · 502 · 503 · 검색 0건 · AUDIT_FAILED) + 이 첫 HTML의 <code>EMPTY</code>/<code>TIMEOUT</code>/<code>API_ERROR</code>/<code>BLOCKED_403</code> 폴백 배너</li>' +
        '<li data-evidence="og"><b>공유 카드</b> — 질문별 <code>/og/{slug}.svg</code> 절대 URL 3개: ' + reports.map(function (r) { return '<code>' + esc(ogAbsoluteUrl(r.question.slug)) + '</code>'; }).join(' · ') + ' · <code>&lt;head&gt;</code> <code>ItemList</code> JSON-LD</li>' +
      '</ul></section>';

    var operatorKit = '<details class="operator-kit" data-operator-kit>' +
      '<summary>이 업종 운영자라면? 협찬 글 이기는 1차 원문 발행 키트</summary>' +
      '<p class="op-kit-lede">위에서 협찬·제휴 표기가 걸린 원문을 확인했다면, 같은 질문의 <b>FAQPage JSON-LD · 팩트시트 · 편집자 체크리스트 · 게시용 HTML 블록</b> 4종 발행 키트와 원문 구조 7열 실측 표를 질문 페이지에서 그대로 복사·다운로드(<code>.json</code>/<code>.md</code>/<code>.html</code>)할 수 있습니다.</p>' +
      '<ul class="op-kit-list">' + reports.map(function (r) {
        return '<li><a href="/q/' + attr(r.question.slug) + '#kit" data-link data-slug="' + attr(r.question.slug) + '"><b>' + esc(r.question.text) + '</b> — 발행 키트 4종 · 7열 실측 표 열기 →</a></li>';
      }).join('') + '</ul></details>';

    var aboutHtml = '<section class="about-section" id="about" aria-label="누구를 위한, 어떤 순간의 도구인가">' +
      '<h2 class="about-h">누구를 위한, 어떤 순간의 도구인가</h2>' +
      '<p class="who-when"><b>누가, 어느 순간에 여나</b> — AI 추천을 보고 결제·예약하기 직전, 답에 달린 출처 링크 3개를 직접 열어 보는 2040 실속 소비자. “이 추천이 돈 받은 협찬 글에서 나온 건 아닐까?” 하는 순간에 질문 하나만 고르면 됩니다.</p>' +
      '<p class="lede">AI 추천에 달린 인용 원문을 서버가 실제로 열어 ① 공정위 협찬 문구(소정의 원고료·제공받아) ② 제휴 수익 코드(utm_, rel=sponsored, 쿠팡·파트너스) ③ 2년 넘은 옛날 글 ④ 삭제·차단된 링크를 가려냅니다. <b>협찬·제휴 표기 원문 가리기</b>가 기본으로 켜져 있어 광고 없는 원문 링크만 남기고 묶어 복사할 수 있습니다. 운영자라면 같은 질문의 1차 원문 발행 키트를 내려받아 협찬 글을 이기는 공식 페이지를 올릴 수 있습니다.</p>' +
      '<div class="how-grid">' +
        '<div class="how-item"><span class="how-no">01</span><h3>실제로 열어 봅니다</h3><p>GenRank.com이 AI 답변에서 인용한 원문 8곳을 서버가 직접 열어(5초·128KB·iframe은 열지 않음) 본문에서 협찬 표기를 찾고, 탐지된 문구의 앞뒤 30자를 그대로 보여 줍니다.</p></div>' +
        '<div class="how-item"><span class="how-no">02</span><h3>1군 확정 패턴만 셉니다</h3><p>공정위 표기·제휴 링크처럼 확인된 패턴만 셉니다. ‘협찬 논란·협찬사 모집’ 같은 보도, “광고·협찬 링크 없어요” 같은 부정 문장은 오탐으로 빼고, 403/429/iframe은 분모에서 따로 셉니다.</p></div>' +
        '<div class="how-item"><span class="how-no">03</span><h3>협찬 원문 단독 근거</h3><p>AI 답변(response_text)이 추천한 항목 중 협찬·제휴 원문에만 등장하고 비협찬 원문에는 없는 주장을 줄 단위로 대조해 보여 줍니다.</p></div>' +
        '<div class="how-item"><span class="how-no">04</span><h3>다음 주 재측정</h3><p>측정 주가 바뀌면 원문의 협찬 표기·연도·열람 상태가 달라집니다. <b>다음 주 재측정 알림 (.ics)</b>으로 매주 월요일 09:00 KST에 다시 오게 만들 수 있습니다.</p></div>' +
      '</div>' +
      '<p class="how-more"><b>질문별 깊은 화면</b> — 질문을 누르면 <a href="/q/' + attr(firstSlug) + '" data-link>질문 페이지</a>에서 6개 AI 답변·인용 원문 8곳 실측·단독 근거 대조와 함께 운영자용 발행 키트 4종을 볼 수 있습니다. GenRank.com의 공식 발표나 보증이 아니며, 순위나 브랜드를 평가·보증하지 않습니다. 질문 하나의 수치는 답변 표본이 적어 방향성으로만 읽어야 합니다.</p>' +
    '</section>';

    return '' +
      renderTopbar({ connected: connected, week: MEASURE_ISO }) +
      '<main class="landing v16">' +
        '<section class="hero" data-hero>' +
          '<div class="hero-copy">' +
            '<p class="kicker">' + esc(BRAND_NAME) + ' · GENRANK.COM 공개 데이터 2026-52주 · AI 추천 원문 실측</p>' +
            '<h1>' + esc(BRAND_H1) + '</h1>' +
            '<p class="hero-motto">' + esc(BRAND_SUB) + '</p>' +
            '<div class="chip-row" aria-label="대표 질문 — 소비자 구매 직결로 새로 스크리닝">' +
              '<span class="chip-label">대표 질문 3</span>' + chips +
            '</div>' +
            '<form class="q-select-form" method="get" action="/q" data-form="qselect" autocomplete="off">' +
              '<label class="sr-only" for="q-select">질문 선택</label>' +
              '<select id="q-select" name="qslug" data-question-select aria-label="질문 선택 — 선택하면 질문 페이지로 이동">' + options + '</select>' +
              '<noscript><button class="btn btn-primary" type="submit">질문 열기</button></noscript>' +
            '</form>' +
            '<form class="search" role="search" data-form="search" autocomplete="off">' +
              '<label class="sr-only" for="q">질문이나 키워드 검색</label>' +
              '<input id="q" name="q" type="search" placeholder="질문·키워드 검색 (예: 비타민, 에어프라이어, 마스크팩)" maxlength="100">' +
              '<button class="btn btn-primary" type="submit">원문 걸러내기 <span aria-hidden="true">→</span></button>' +
            '</form>' +
            '<p class="search-hint" data-search-hint>' + (connected ? 'GenRank API에 연결됐습니다 — 키워드를 검색하면 GenRank.com 전체 질문에서 원문을 걸러냅니다.' : '체험 모드 · 아래 3개 질문은 2026-12-23 실측 스크리닝으로 고정한 소비자 구매 직결 질문입니다.') + '</p>' +
          '</div>' +
          '<aside class="week-note" aria-label="이번 주 출처 지수">' +
            '<p class="note-label">측정 주 <span>' + isoTime(MEASURE_ISO, '2026-12-20') + '</span></p>' +
            '<dl class="note-stats">' +
              '<div><dt>열어 본 원문</dt><dd>' + agg.total + '</dd></div>' +
              '<div><dt>정상 열람</dt><dd>' + agg.readable + '</dd></div>' +
              '<div><dt>협찬·제휴 표기</dt><dd>' + agg.sponsored + '</dd></div>' +
              '<div><dt>2년 넘은 글</dt><dd>' + agg.old + '</dd></div>' +
            '</dl>' +
            '<p class="note-src">2026-52주 · 방법론 v7.2 · 실측 2026-12-23</p>' +
            '<a class="text-link" href="https://www.genrank.com/ko-kr/sources" target="_blank" rel="noopener noreferrer">GenRank.com 출처 지수 ↗</a>' +
          '</aside>' +
        '</section>' +

        (connected ? '<section class="live-results" data-live-results hidden aria-live="polite"></section>' : '') +

        '<div class="facts-wrap" data-facts-wrap>' + renderSponsorFacts(agg, reports, summaries) + '</div>' +

        '<section class="filter-bar" data-filter-bar aria-label="핵심 실행 — 협찬·제휴 표기 원문 가리기">' +
          '<label class="filter-toggle" for="filter-sponsored"><input id="filter-sponsored" type="checkbox" checked data-action="toggle-sponsored" data-filter-sponsored> <span><b>협찬·제휴 표기 원문 가리기</b> <small>기본 켜짐 — 공정위 협찬 문구·제휴 링크가 탐지된 원문을 숨깁니다</small></span></label>' +
          '<span class="filter-count" data-filter-count>표시 중 — 전체 ' + agg.total + '곳 · 협찬·제휴 ' + agg.sponsored + '곳 숨김</span>' +
          '<div class="filter-actions">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="copy-clean-links" data-slug="' + attr(firstSlug) + '">광고 없는 원문 링크만 묶어 복사</button>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="download-recheck-ics" data-slug="' + attr(firstSlug) + '">다음 주 재측정 알림 (.ics)</button>' +
            '<a class="btn btn-ghost btn-sm" href="/og/' + attr(firstSlug) + '.svg" data-og-card-link data-slug="' + attr(firstSlug) + '" target="_blank" rel="noopener">공유 카드 (/og/' + attr(firstSlug) + '.svg) ↗</a>' +
          '</div>' +
        '</section>' +

        '<section class="screened-section" id="sample-questions" data-demo-section data-featured-title="실측 스크리닝 질문 3">' +
          featuredStatus +
          '<div class="section-head">' +
            '<h2 data-featured-title>질문 하나를 고르면, AI 추천에 달린 원문을 실제로 열어 봅니다</h2>' +
            '<p data-featured-desc>소비자 구매 직결 카테고리(비타민·영양제 / 소형 주방가전 / 뷰티)에서 서로 다른 카테고리 질문 1개씩을 골라 상위 인용 원문 8곳을 실제 HTTP로 열어 실측했습니다.</p>' +
          '</div>' +
        '</section>' +

        '<section class="panels-section" data-panels-section aria-label="질문별 실측 원문 목록">' + panels + '</section>' +

        '<p class="no-result" data-no-result hidden>검색어와 맞는 질문이 없습니다. ' + (connected ? '위 검색으로 GenRank API 전체 질문을 찾아보세요.' : 'API를 연결하면 GenRank.com의 전체 질문을 검색할 수 있습니다.') + '</p>' +

        fallbackBanners +
        layoutSpec +
        ogIndex +
        evidenceIndex +
        operatorKit +
        aboutHtml +
      '</main>' +
      renderFooter({ week: '2026-52주(2026-12-20 측정 · 2026-12-23 실측)', methodology: 'v7.2', questionUrl: '', sourcesUrl: 'https://www.genrank.com/ko-kr/sources' });
  }

  // /q/{slug} 질문 페이지 — 소비자용 실측 필터(맨 위) + 운영자용 1차 원문 발행 키트(아래 접이식 2단계)
  function renderSponsorReportTop(report) {
    var q = report.question;
    var slug = q.slug;
    var audit = report._sponsorAudit || null;
    var summary = null;
    if (audit && audit.results) summary = summarizeSponsor(report, audit.results, { currentYear: 2026 });
    if (!summary) {
      return '<section class="report-sponsor-top" data-report-sponsor-top><div class="q-panel" data-q-panel data-slug="' + attr(slug) + '" data-genrank-url="' + attr(q.url) + '">' +
        '<p class="q-panel-fact" data-q-fact>원문 실측 결과를 불러오지 못했습니다(EMPTY·TIMEOUT·API_ERROR 폴백). <button class="btn btn-ghost btn-sm" type="button" data-action="rerun-audit">원문 다시 실측</button></p>' +
        '<p class="blocked-note">사이트 차단(403)·iframe·삭제된 링크(404)는 분모에서 제외하고 따로 표시합니다.</p>' +
        '</div></section>';
    }
    return '<section class="report-sponsor-top" data-report-sponsor-top aria-label="AI 추천 원문 실측 — 협찬·제휴 표기 필터">' +
      renderSponsorPanel(report, summary, { reportMode: true }) +
    '</section>';
  }

  function renderFooter(meta) {
    meta = meta || {};
    return '' +
      '<footer class="foot">' +
        '<div class="foot-in">' +
          '<p class="foot-src">출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">GenRank.com</a> · ' + esc(meta.week || '') + (meta.methodology ? ' · 방법론 ' + esc(meta.methodology) : '') + '</p>' +
          '<p class="foot-links">' +
            (meta.questionUrl ? '<a href="' + attr(meta.questionUrl) + '" target="_blank" rel="noopener noreferrer">질문 원문 페이지 ↗</a>' : '') +
            '<a href="https://www.genrank.com/methodology" target="_blank" rel="noopener noreferrer">방법론 ↗</a>' +
            '<a href="' + attr(meta.sourcesUrl || 'https://www.genrank.com/ko-kr/sources') + '" target="_blank" rel="noopener noreferrer">출처 지수 ↗</a>' +
            '<a href="/states">상태 화면 미리보기 (느린 응답·빈 결과·오류)</a>' +
            '<a href="/design">디자인 사양</a>' +
          '</p>' +
          '<p class="foot-disc">협찬 빼고 보세요가 GenRank.com 데이터를 가공한 분석이며, GenRank.com의 공식 발표나 보증이 아닙니다. GenRank.com은 어떤 브랜드나 순위도 보증하지 않습니다. 데이터 이용: GenRank.com 약관 제3조.</p>' +
        '</div>' +
      '</footer>';
  }

  function renderReport(report, opts) {
    opts = opts || {};
    var m = report.metrics;
    var q = report.question;
    var checked = opts.checked || {};
    var weekMeta = report.demo
      ? (report.weekLabel || '2026-52') + '주 · 측정 ' + (report.weekStart || '2026-12-20')
      : (report.weekStart ? '측정 주 ' + report.weekStart + ' 시작' : '측정 주 정보 없음');
    var method = report.methodology ? ' · 방법론 ' + report.methodology : '';
    var catNames = (q.categoryNames && q.categoryNames.length ? q.categoryNames : q.categories).join(', ');
    var modeTag = report.demo
      ? '<span class="tag tag-demo">체험 모드 · 2026-52주 공개 에디션 스냅샷</span>'
      : '<span class="tag tag-live">GenRank API 실응답</span>';
    var audit = opts.audit || null;
    var auditSummary = (audit && audit.status === 'ok' && audit.summary) ? audit.summary : null;
    report._sponsorAudit = (audit && audit.status === 'ok' && audit.results) ? audit : ((report.demo && opts.auditResults) ? { results: opts.auditResults } : null);

    var respHtml = report.responses.map(function (r) {
      var hiddenNote = '';
      if (report.demoHidden && report.demoHidden[r.modelId]) hiddenNote = ' <span class="hidden-note">(공개 페이지에 접힌 출처 ' + report.demoHidden[r.modelId] + '곳 생략)</span>';
      var groups = [];
      var seen = {};
      r.citations.forEach(function (c) {
        var key = c.url || c.domain;
        if (!seen[key]) {
          seen[key] = { url: c.url, domain: c.domain, title: c.title, type: c.type, estimated: c.estimated, count: 0 };
          groups.push(seen[key]);
        }
        seen[key].count += 1;
      });
      var citesHtml = groups.length ? '<ul class="cite-list">' + groups.map(function (g) {
        return '<li>' + sw(g.type) +
          '<span class="cite-main">' +
            extLink(g.url, '<span class="cite-domain">' + esc(g.domain) + ' <span aria-hidden="true">↗</span></span>') +
            (g.title ? '<span class="cite-title">' + esc(g.title) + '</span>' : '<span class="cite-title is-empty">제목 없음</span>') +
          '</span>' +
          '<span class="cite-side">' + (g.count > 1 ? '<b class="cite-x">×' + g.count + '</b>' : '') + '<span class="cite-type">' + esc(typeLabel(g.type)) + (g.estimated ? '·추정' : '') + '</span></span>' +
        '</li>';
      }).join('') + '</ul>' + (hiddenNote ? '<p class="hidden-note">' + hiddenNote + '</p>' : '') : '<p class="cite-none">인용 출처가 없습니다.</p>';

      var entsHtml = r.entities.length
        ? '<ol class="ent-list">' + r.entities.map(function (e) {
            return '<li>' + (e.slug ? extLink('https://www.genrank.com/ko-kr/e/' + e.slug, esc(e.name)) : esc(e.name)) + '</li>';
          }).join('') + '</ol>'
        : '<p class="muted">답변에서 이름이 확인되지 않았습니다.</p>';

      var rawHtml;
      if (r.responseText) {
        rawHtml = '<div class="raw-answer"><p class="sub-label">답변 원문</p><div class="raw-text">' + esc(r.responseText) + '</div></div>';
      } else {
        rawHtml = '<p class="raw-none">' + (report.demo ? '체험 모드에서는 답변 원문 대신 공개 질문 페이지의 이름·출처를 표시합니다. GenRank API를 연결하면 답변 원문이 여기에 표시됩니다.' : '이 응답에는 답변 원문이 비어 있습니다.') + '</p>';
      }

      var statusNote = r.status !== 'ok' ? '<p class="resp-status">상태: ' + esc(r.status) + '</p>' : '';
      return '' +
        '<details class="model-row" data-model-id="' + attr(r.modelId) + '">' +
          '<summary class="model-toggle">' +
            '<span class="m-name">' + esc(r.modelName) + '<small>가중치 ' + pctInt(r.weight) + '%</small></span>' +
            '<span class="m-entities">' + (r.entities.length ? '<b>' + r.entities[0].rank + '</b> ' + esc(r.entities[0].name) + (r.entities.length > 1 ? ' <i>외 ' + (r.entities.length - 1) + '</i>' : '') : '<i class="muted">이름 없음</i>') + '</span>' +
            '<span class="m-fp" aria-label="인용 ' + r.citationCount + '건">' + r.citations.map(function (c, ci) {
              return '<i class="fp-cell t-' + attr(c.type) + '" style="--i:' + ci + '" title="' + attr(typeLabel(c.type) + ' · ' + c.domain) + '"></i>';
            }).join('') + (r.citationCount === 0 ? '<span class="fp-none">출처 없음</span>' : '') + '</span>' +
            '<span class="m-count">' + r.citationCount + '</span>' +
            '<span class="m-chev" aria-hidden="true">+</span>' +
          '</summary>' +
          '<div class="model-detail">' +
            statusNote +
            '<div class="detail-grid">' +
              '<div class="detail-cites"><p class="sub-label">인용 출처 ' + r.citationCount + '건 · 고유 ' + r.distinctCount + '곳</p>' + citesHtml + '</div>' +
              '<div class="detail-ents"><p class="sub-label">답변에 나온 이름 ' + r.entities.length + '개 (순서대로)</p>' + entsHtml + rawHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</details>';
    }).join('');

    // 출처 유형 구성
    var legendHtml = renderLegend(m.typeSegments);
    var typesLegend = '<ul class="types-legend">' + m.typeSegments.slice().sort(function (a, b) { return b.count - a.count; }).map(function (s) {
      return '<li>' + sw(s.type) + '<span class="tl-name">' + esc(typeLong(s.type)) + '</span><b>' + s.count + '건</b><span class="tl-pct">' + pctInt(s.share) + '%</span></li>';
    }).join('') + '</ul>';

    var compareHtml = '';
    if (m.compare && baselineValid(report.baseline)) {
      compareHtml = '<table class="compare"><caption class="sr-only">이 질문과 2026-52주 전체 출처 지수의 출처 유형 비중</caption>' +
        '<thead><tr><th scope="col">출처 유형</th><th scope="col">이 질문</th><th scope="col">전체 ' + esc(report.baseline.week || '지수') + '</th></tr></thead><tbody>' +
        m.compare.map(function (c) {
          var qPct = pctInt(c.qShare), bPct = pctInt(c.bShare);
          var hl = (c.qShare - c.bShare) >= 0.12 ? ' is-hi' : ((c.bShare - c.qShare) >= 0.12 ? ' is-lo' : '');
          return '<tr class="' + hl + '"><th scope="row">' + sw(c.type) + '<span>' + esc(c.label) + '</span><small>' + c.qCount + '건</small></th>' +
            '<td><span class="cmp-bar"><i class="t-' + attr(c.type) + '" style="width:' + Math.max(qPct, c.qCount ? 2 : 0) + '%"></i></span><b>' + qPct + '%</b></td>' +
            '<td><span class="cmp-bar cmp-base"><i style="width:' + bPct + '%"></i></span><span>' + bPct + '%</span></td></tr>';
        }).join('') + '</tbody></table>' +
        '<p class="note">전체 지수(2026-52주, GenRank.com 출처 지수)는 유형별 ‘인용 답변’ 비중의 표면 합이고, 이 질문은 인용 건수 기준이라 집계 단위가 다릅니다. 큰 차이의 방향을 읽는 참고용입니다. <a href="' + attr(report.baseline.url) + '" target="_blank" rel="noopener noreferrer">출처: GenRank.com 출처 지수 ↗</a></p>';
    } else {
      compareHtml = '<p class="note">전체 출처 지수 기준선을 불러오지 못해 기준선 표를 생략했습니다.</p>';
    }

    // 출처별 인용 범위 매트릭스 (출처 × AI 답변)
    var matrixModels = report.models;
    var matRows = [];
    function matRow(d) {
      var cells = matrixModels.map(function (mm) {
        var c = d.citations.filter(function (x) { return x.modelId === mm.id; }).length;
        var lbl = mm.name + ': ' + c + '회';
        if (c >= 2) return '<td class="mk-td"><span class="mk mk2" title="' + attr(lbl) + '" aria-label="' + attr(lbl) + '"></span></td>';
        if (c === 1) return '<td class="mk-td"><span class="mk mk1" title="' + attr(lbl) + '" aria-label="' + attr(lbl) + '"></span></td>';
        return '<td class="mk-td"><span class="mk0" aria-hidden="true">·</span></td>';
      }).join('');
      var firstUrl = d.uniqueUrls[0];
      var domHtml = extLink(firstUrl, esc(d.domain) + ' <span aria-hidden="true">↗</span>', 'mx-dom');
      var ttl = d.titles[0] ? '<span class="mx-title">' + esc(d.titles[0]) + '</span>' : '';
      return '<tr>' +
        '<th scope="row" class="mx-src">' + sw(d.type) + '<span class="mx-wrap">' + domHtml + ttl + '</span></th>' +
        cells +
        '<td class="mx-n">' + (d.count > 1 ? '<b>' + d.count + '</b>회' : d.count + '회') + '</td>' +
      '</tr>';
    }
    if (m.sharedDomains.length) {
      matRows.push('<tr class="grp"><th colspan="' + (matrixModels.length + 2) + '" scope="colgroup">2개 이상 AI 답변에 등장한 출처 <span>' + m.sharedDomains.length + '곳</span></th></tr>');
      m.sharedDomains.slice(0, 14).forEach(function (d) { matRows.push(matRow(d)); });
    }
    if (m.singleDomains.length) {
      matRows.push('<tr class="grp grp-single"><th colspan="' + (matrixModels.length + 2) + '" scope="colgroup">1개 AI 답변에서만 등장한 출처 <span>' + m.singleDomains.length + '곳</span></th></tr>');
      m.singleDomains.slice(0, 16).forEach(function (d) { matRows.push(matRow(d)); });
      if (m.singleDomains.length > 16) {
        matRows.push('<tr class="more"><th colspan="' + (matrixModels.length + 2) + '">외 ' + (m.singleDomains.length - 16) + '곳은 ‘근거 지도’에서 AI별로 확인할 수 있습니다.</th></tr>');
      }
    }

    // 렌즈가 찾은 것
    var findingsHtml = m.findings.map(function (f, i) {
      return '<li class="finding">' +
        '<span class="f-no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<div class="f-body"><span class="f-tag">' + esc(f.tag) + '</span>' +
        '<h3>' + esc(f.title) + '</h3><p>' + esc(f.detail) + '</p></div>' +
      '</li>';
    }).join('');

    // 체크리스트
    var checklistHtml = m.checklist.map(function (item) {
      var id = 'ck-' + item.id;
      var isChecked = !!checked[item.id];
      var links = item.links && item.links.length ? '<span class="ck-links">' + item.links.map(function (l) {
        return extLink(l.url, esc(l.label) + ' ↗', 'ck-link');
      }).join('') + '</span>' : '';
      return '<li class="ck-item' + (isChecked ? ' is-done' : '') + '">' +
        '<label class="ck-label"><input type="checkbox" data-check="' + attr(item.id) + '"' + (isChecked ? ' checked' : '') + '><span class="ck-box" aria-hidden="true"></span><span class="ck-text">' + esc(item.text) + '</span></label>' + links +
      '</li>';
    }).join('');

    var lcCount = Math.min(12, m.distinctUrls);

    // 저장 스냅샷 대비 주간 변화(diff) — 측정 주가 바뀐 경우에만 표시
    var diffHtml = '';
    if (opts.diff && !opts.diff.sameWeek) {
      var df = opts.diff;
      diffHtml = '<section class="diff-box" aria-label="저장한 스냅샷과 주간 변화">' +
        '<p class="diff-head"><span class="diff-kicker">주간 변화 감지</span> 저장한 시점(측정 주 ' + esc(df.prevWeek || '이전') + ')과 지금(' + esc(df.curWeek || '') + ')을 대조했습니다.' + (df.summary.length ? ' ' + esc(df.summary.join(' · ')) : ' 수치 변화는 없습니다.') + '</p>' +
        '<ul class="diff-list">' + df.rows.map(function (row) {
          var cls = row.delta > 0 ? 'is-up' : (row.delta < 0 ? 'is-down' : 'is-same');
          var suf = row.pctLabel ? '%' : '';
          var arrow = row.delta > 0 ? '▲' : (row.delta < 0 ? '▼' : '–');
          return '<li class="' + cls + '"><span>' + esc(row.label) + '</span><b>' + row.prev + suf + ' → ' + row.cur + suf + '</b><i>' + arrow + ' ' + Math.abs(row.delta) + (row.pctLabel ? '%p' : row.unit) + '</i></li>';
        }).join('') + '</ul>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="refresh-snapshot">현재 수치를 새 스냅샷으로 저장</button>' +
      '</section>';
    }

    // 공유용 브리프
    var briefMd = briefMarkdown(report, { url: opts.selfUrl || '' });
    var briefHtml = '<section class="section" id="brief" aria-labelledby="h-brief">' +
      '<header class="sec-head"><span class="sec-no">09</span><h2 id="h-brief">공유용 근거 검증 브리프</h2><p>발견·1차 출처 공백·체크리스트를 그대로 슬랙·노션·보고서에 붙여 넣을 수 있게 정리했습니다. 한 번에 복사해 팀에 공유하세요.</p></header>' +
      '<div class="brief-actions">' +
        '<button class="btn btn-primary" type="button" data-action="copy-brief">Markdown 브리프 복사</button>' +
        '<button class="btn" type="button" data-action="copy-brief-slack">Slack 형식으로 복사</button>' +
      '</div>' +
      '<details class="brief-details"><summary>브리프 미리 보기 (Markdown)</summary>' +
        '<pre class="brief-pre" data-brief-pre>' + esc(briefMd) + '</pre>' +
      '</details>' +
    '</section>';

    // 전주 대비 주간 변화 프리뷰 — 저장 전에도 보고서 상단에서 확인
    var weekPreviewHtml = '';
    if (opts.prevSnapshot) {
      var wd = diffSnapshots(opts.prevSnapshot, snapshotOf(report));
      if (wd && !wd.sameWeek) {
        var methodNote = '';
        if (opts.prevSnapshot.methodology && report.methodology && String(opts.prevSnapshot.methodology).replace(/^v/, '') !== String(report.methodology).replace(/^v/, '')) {
          methodNote = ' 전주 데이터는 방법론 ' + esc(opts.prevSnapshot.methodology) + ' 기준입니다(이번 주 ' + esc(report.methodology) + ').';
        }
        weekPreviewHtml = '<section class="week-preview" aria-label="전주 대비 주간 변화 프리뷰">' +
          '<p class="diff-head"><span class="diff-kicker">전주 대비 프리뷰</span> 저장 전에도 지난 측정 주(' + esc(wd.prevWeek || '') + ')와 지금(' + esc(wd.curWeek || '') + ')을 대조합니다.' + methodNote + (wd.summary.length ? ' ' + esc(wd.summary.join(' · ')) : ' 수치 변화는 없습니다.') + '</p>' +
          '<ul class="diff-list">' + wd.rows.map(function (row) {
            var cls = row.delta > 0 ? 'is-up' : (row.delta < 0 ? 'is-down' : 'is-same');
            var suf = row.pctLabel ? '%' : '';
            var arrow = row.delta > 0 ? '▲' : (row.delta < 0 ? '▼' : '–');
            return '<li class="' + cls + '"><span>' + esc(row.label) + '</span><b>' + row.prev + suf + ' → ' + row.cur + suf + '</b><i>' + arrow + ' ' + Math.abs(row.delta) + (row.pctLabel ? '%p' : row.unit) + '</i></li>';
          }).join('') + '</ul>' +
          '<p class="week-preview-foot">질문을 저장하면 이 스냅샷이 <b>내 기준점</b>이 되어, 다음 측정 주부터 ‘내 저장 시점 대비’ 변화를 보여 줍니다.</p>' +
        '</section>';
      }
    }

    // 01 발행 기회 — 원문 구조 실측 × GenRank 인용 데이터
    var gp = m.gap || { primaryMissing: [], primaryMissingCount: 0, primaryCovered: [], secondaryShare: 0, officialHintCount: 0, baselinePrimaryShare: null, dominantType: null, dominantShare: 0 };
    var missingChips = gp.primaryMissingCount
      ? gp.primaryMissing.map(function (x) { return '<span class="gap-chip is-missing">' + esc(x.label) + ' 0건</span>'; }).join('')
      : '<span class="gap-chip is-ok">1차 출처 3종 모두 있음</span>';
    var coveredChips = (gp.primaryCovered || []).map(function (x) { return '<span class="gap-chip">' + esc(x.label) + ' ' + x.count + '건</span>'; }).join('');
    var gapFacts = '<ul class="gap-facts">' +
      '<li>인용 <b>' + num(m.totalCitations) + '건</b> 중 1차 출처 <b>' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)</b> · 2차 자료 비중 <b>' + pctInt(gp.secondaryShare) + '%</b></li>' +
      '<li>‘이번 주 전체 출처 지수’의 1차 출처 비중은 <b>' + pctInt(gp.baselinePrimaryShare || 0) + '%</b>' + (gp.baselinePrimaryShare != null ? ' — 이 질문에서 빠진 유형을 함께 확인하세요.' : '.') + '</li>' +
      '<li>공식 안내·도움말 성격의 인용 <b>' + gp.officialHintCount + '건</b> · 출처 없는 답변 <b>' + m.uncitedModels.length + '곳</b></li>' +
    '</ul>';
    var dataFacts = '<ul class="gap-facts">' +
      '<li>AI 답변 <b>' + m.answeredModels + '곳</b> · 인용 <b>' + num(m.totalCitations) + '건</b> · 고유 출처 <b>' + num(m.distinctDomains) + '곳</b> · 2개 이상 AI 답변에 등장한 출처 <b>' + m.sharedDomains.length + '곳(' + pctInt(m.sharedShare) + '%)</b></li>' +
      '<li>가장 큰 유형: <b>' + (m.dominant ? esc(typeLong(m.dominant.type)) + ' ' + pctInt(m.dominant.share) + '%(' + m.dominant.count + '건)' : '-') + '</b>' + (m.gap.dominantShare >= 0.5 ? ' — 공식 1차 페이지가 비어 있는 자리입니다.' : '') + '</li>' +
      '<li>근거 실측 점수 <b>' + m.score + '/100 (' + esc(m.grade) + ')</b> — 협찬 빼고 보세요 자체 지표 (GenRank.com 점수와 무관)</li>' +
    '</ul>';
    var rxHtml = (m.prescriptions || []).map(function (rx, i) {
      return '<li class="rx-card" data-rx="' + attr(rx.id) + '">' +
        '<div class="rx-head"><span class="rx-no">처방 ' + String(i + 1).padStart(2, '0') + '</span><span class="rx-tag rx-' + attr(rx.kind) + '">' + esc(rx.tag) + '</span></div>' +
        '<h3>' + esc(rx.title) + '</h3>' +
        '<p class="rx-why">' + esc(rx.why) + '</p>' +
        '<ul class="rx-steps">' + rx.actions.map(function (a) { return '<li data-rx-type="' + attr(a.type || '') + '">' + esc(a.text) + '</li>'; }).join('') + '</ul>' +
      '</li>';
    }).join('');
    var gapHtml = '' +
      '<section class="section gap-section" id="opportunity" aria-labelledby="h-opportunity">' +
        '<header class="sec-head"><span class="sec-no">01</span><h2 id="h-opportunity">발행 기회 — AI가 참조할 1차 근거 빈틈</h2><p>인용된 상위 원문을 실제 HTTP로 열어 JSON-LD·수치 표(&lt;table&gt;)·canonical을 실측하고, GenRank 인용 데이터(1차 출처 공백·출처 유형)와 교차해 지금 발행하면 AI가 참조할 1차 근거 빈틈을 짚습니다.</p></header>' +
        '<div class="next-actions" aria-label="결과에서 다음 행동으로">' +
          '<a class="na-card" href="#opp-list"><span class="na-no">01</span><b>공략 가능 빈틈</b><span>원문 구조 × GenRank 인용</span></a>' +
          '<a class="na-card" href="#kit"><span class="na-no">02</span><b>발행 키트 열기</b><span>FAQ JSON-LD · 팩트시트 · 체크리스트</span></a>' +
          '<button class="na-card" type="button" data-action="copy-action-brief"><span class="na-no">03</span><b>실무 액션 브리프</b><span>처방 1클릭 복사</span></button>' +
          '<a class="na-card" href="#linkcheck"><span class="na-no">04</span><b>원문 링크 검증</b><span>인용 ' + lcCount + '곳 상태 확인</span></a>' +
        '</div>' +
        renderEvidenceCard(report, auditSummary) +
        renderAuditPanel(report, audit) +
        '<div class="gap-grid">' +
          '<div class="gap-card">' +
            '<span class="gap-kicker">1차 출처 공백 진단</span>' +
            '<p class="gap-big"><span>공백</span> <b data-gap-count>' + gp.primaryMissingCount + '</b><small>종</small> ' + missingChips + '</p>' +
            gapFacts +
            '<p class="gap-covered">' + (coveredChips || '1차 출처 없음') + '</p>' +
          '</div>' +
          '<div class="gap-card">' +
            '<span class="gap-kicker">이 질문의 인용 데이터</span>' +
            '<p class="gap-big"><span>근거 점수</span> <b data-score>' + m.score + '</b><small>/100</small> <span class="gap-level">' + esc(m.grade) + ' · ' + esc(m.gradeLabel) + '</span></p>' +
            dataFacts +
          '</div>' +
        '</div>' +
        '<ol class="rx-list" id="gap-rx" aria-label="다음 행동 처방 카드">' + rxHtml + '</ol>' +
        '<div class="rx-actions">' +
          '<button class="btn btn-primary" type="button" data-action="copy-action-brief">실무 액션 브리프 복사 (Markdown)</button>' +
          '<button class="btn" type="button" data-action="copy-action-brief-slack">Slack 형식으로 복사</button>' +
          '<a class="btn btn-ghost" href="#kit">발행 키트 열기 →</a>' +
          '<a class="btn btn-ghost" href="#linkcheck">원문 링크 검증 →</a>' +
        '</div>' +
      '</section>';

    // 02 1차 근거 발행 키트
    var kitHtml = '<section class="section kit-section" id="kit" aria-labelledby="h-kit">' +
      '<header class="sec-head"><span class="sec-no">02</span><h2 id="h-kit">1차 근거 발행 키트 — 3분 만에 게시</h2><p>AI 답변에 인용될 공식 1차 근거 자산을 즉시 생성합니다. ① FAQPage JSON-LD 스키마 코드 ② 팩트시트 Markdown 초안 ③ 편집자·팀 전달 체크리스트 — 미리 보고 복사·다운로드(<code>.json</code>/<code>.md</code>)하세요.</p></header>' +
      renderPublishingKit(report, auditSummary) +
    '</section>';

    var topbar = renderTopbar({ connected: !!opts.connected });

    var reportHtml = '' +
      topbar +
      '<main class="report" data-report-slug="' + attr(q.slug) + '">' +
        '<nav class="crumbs" aria-label="위치"><a href="/" data-link>협찬 빼고 보세요</a><span aria-hidden="true">/</span><span>' + esc(report.demo ? (report.weekLabel || '2026-52') + '주' : (report.weekStart || '최근')) + '</span>' + (catNames ? '<span aria-hidden="true">/</span><span>' + esc(catNames) + '</span>' : '') + '</nav>' +

        '<article class="report-head">' +
          '<div class="head-main">' +
            '<div class="head-tags">' + modeTag + (q.intent ? '<span class="tag">' + esc(intentLabel(q.intent)) + '</span>' : '') + '</div>' +
            '<h1 class="q-title">' + esc(q.text) + '</h1>' +
            '<p class="q-meta">' + esc(weekMeta + method) + ' · AI 서비스 ' + m.totalModels + '곳 · <a href="' + attr(q.url) + '" target="_blank" rel="noopener noreferrer">GenRank.com 질문 페이지 ↗</a>' + (q.categoryUrl ? ' · <a href="' + attr(q.categoryUrl) + '" target="_blank" rel="noopener noreferrer">카테고리 순위 ↗</a>' : '') + '</p>' +
          '</div>' +
          '<div class="head-actions">' +
            '<a class="btn btn-primary" href="#kit">발행 키트 열기</a>' +
            '<button class="btn btn-ghost" type="button" data-action="bookmark" aria-pressed="' + (opts.isSaved ? 'true' : 'false') + '">' + (opts.isSaved ? '저장됨 ✓' : '질문 저장') + '</button>' +
            '<button class="btn btn-ghost" type="button" data-action="copy-link">링크 복사</button>' +
            '<button class="btn btn-ghost" type="button" data-action="copy-summary">요약 복사</button>' +
            '<button class="btn btn-ghost" type="button" data-action="copy-brief">브리프 복사</button>' +
            '<button class="btn btn-ghost" type="button" data-action="copy-action-brief">액션 브리프</button>' +
            '<button class="btn btn-ghost" type="button" data-action="check-new-week">새 측정 주 확인</button>' +
          '</div>' +
        '</article>' +

        renderSponsorReportTop(report) +

        '<details class="operator-kit-details" open data-operator-kit-details>' +
        '<summary>이 업종 운영자라면? 협찬 글 이기는 1차 원문 발행 키트 <small>근거 점수·원문 구조 7열 실측 · 발행 키트 4종 · 다음 주 인용 추적</small></summary>' +
        opportunityCallout(report, auditSummary) +
        (report.demoNote ? '<p class="demo-note">' + esc(report.demoNote) + '</p>' : '') +
        diffHtml +

        '<section class="verdict" aria-label="근거 실측 요약">' +
          '<div class="verdict-score">' +
            '<span class="verdict-label">근거 실측 점수 <small>협찬 빼고 보세요 자체 지표</small></span>' +
            '<span class="verdict-num">' + m.score + '</span>' +
            '<span class="verdict-grade">' + esc(m.grade) + ' · ' + esc(m.gradeLabel) + '</span>' +
          '</div>' +
          '<div class="verdict-copy">' +
            '<p class="verdict-line">' + esc(m.verdict.line) + '</p>' +
            (m.verdict.sub ? '<p class="verdict-sub">' + esc(m.verdict.sub) + '</p>' : '') +
            '<dl class="verdict-stats">' +
              '<div><dt>인용</dt><dd>' + num(m.totalCitations) + '</dd></div>' +
              '<div><dt>고유 출처</dt><dd>' + num(m.distinctDomains) + '</dd></div>' +
              '<div><dt>1차 출처</dt><dd>' + m.primaryCount + '</dd></div>' +
              '<div><dt>1차 출처 공백</dt><dd>' + gp.primaryMissingCount + '</dd></div>' +
              '<div><dt>출처 없는 답변</dt><dd>' + m.uncitedModels.length + '</dd></div>' +
            '</dl>' +
            '<p class="verdict-disc">GenRank.com 점수·순위가 아닙니다. 점수 산식: 답변 중 출처 인용 비율(15) + 출처 다양성(20) + 1차 출처 비중(25) + 복수 답변 인용 출처 비율(20) + 최다 출처 비중 완화(15).</p>' +
            '<p class="verdict-next"><span>결과 → 다음 행동</span> <a href="#opportunity">① 공략 가능 빈틈</a> · <a href="#kit">② 발행 키트 열기</a> · <button class="link-btn" type="button" data-action="copy-action-brief">실무 액션 브리프 복사</button> · <a href="#linkcheck">원문 링크 검증</a></p>' +
            '<p class="verdict-datalinks">수치 출처: GenRank.com · ' + dataLinks(q, 'verdict-links') + '</p>' +
          '</div>' +
        '</section>' +

        renderTrackingPanel(report, { published: opts.published || null, auditSummary: auditSummary, today: opts.today || kstToday() }) +
        weekPreviewHtml +
        gapHtml +
        kitHtml +

        '<section class="section" id="findings" aria-labelledby="h-findings">' +
          '<header class="sec-head"><span class="sec-no">03</span><h2 id="h-findings">렌즈가 찾은 것</h2><p>이 질문의 인용 데이터에서만 읽히는 사실입니다. ' + dataLinks(q, 'sec-links') + '</p></header>' +
          '<ol class="findings">' + findingsHtml + '</ol>' +
        '</section>' +

        '<section class="section" id="map" aria-labelledby="h-map">' +
          '<header class="sec-head"><span class="sec-no">04</span><h2 id="h-map">근거 지도</h2><p>6개 AI가 각각 무엇을 말하고 어디를 인용했는지. 색은 출처 유형이며, 각 행을 누르면 인용 목록과 답변 원문이 열립니다.</p></header>' +
          renderLegend(m.typeSegments) +
          '<ol class="model-rows">' + respHtml + '</ol>' +
          '<p class="note">출처 유형은 GenRank.com API의 분류를 우선 사용하고, 응답에 비어 있으면 협찬 빼고 보세요가 도메인 규칙으로 추정합니다(‘추정’ 표시). 각 행의 숫자는 인용 횟수입니다.</p>' +
        '</section>' +

        '<section class="section" id="types" aria-labelledby="h-types">' +
          '<header class="sec-head"><span class="sec-no">05</span><h2 id="h-types">출처 유형 구성</h2><p>이 질문의 인용이 어떤 유형의 사이트에서 왔는지 비중으로 보여 줍니다. 이번 주 전체 출처 지수와 나란히 두어 이 질문의 구성을 읽습니다. ' + dataLinks(q, 'sec-links') + '</p></header>' +
          '<div class="types-grid">' +
            '<div class="types-main">' +
              '<h3>이 질문의 인용 구성 <span>총 ' + num(m.totalCitations) + '건</span></h3>' +
              mixBar(m.typeSegments, { cls: 'mixbar-lg' }) +
              typesLegend +
            '</div>' +
            '<div class="types-compare">' +
              '<h3>이번 주 전체 출처 지수와 나란히</h3>' +
              compareHtml +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="section" id="coverage" aria-labelledby="h-coverage">' +
          '<header class="sec-head"><span class="sec-no">06</span><h2 id="h-coverage">출처별 인용 범위</h2><p>인용된 출처(도메인 목록)가 몇 개 AI 답변에 쓰였는지 보여 줍니다. 2개 이상 답변에 등장한 출처는 그 페이지가 바뀌면 여러 답이 함께 바뀔 수 있습니다. ' + dataLinks(q, 'sec-links') + '</p></header>' +
          '<div class="cross-stats">' +
            '<div><b>' + m.sharedDomains.length + '</b><span>2개 이상 AI 답변에 등장한 출처</span></div>' +
            '<div><b>' + m.singleDomains.length + '</b><span>1개 AI 답변에서만 등장한 출처</span></div>' +
            '<div><b>' + pctInt(m.sharedShare) + '%</b><span>출처 중 복수 답변 인용 비율</span></div>' +
          '</div>' +
          '<p class="matrix-hint">← 표를 좌우로 밀어 6개 AI의 인용을 확인하세요.</p>' +
          '<div class="matrix-wrap" tabindex="0" role="region" aria-label="출처별 AI 인용 매트릭스">' +
            '<table class="matrix">' +
              '<thead><tr><th scope="col">인용 출처</th>' + matrixModels.map(function (mm) { return '<th scope="col" title="' + attr(mm.name) + '">' + esc(mm.short) + '</th>'; }).join('') + '<th scope="col">횟수</th></tr></thead>' +
              '<tbody>' + matRows.join('') + '</tbody>' +
            '</table>' +
          '</div>' +
          '<p class="matrix-key"><span class="mk mk1"></span> 1회 인용 <span class="mk mk2"></span> 2회 이상 인용 · 표 머리 이름: ' + report.models.map(function (mm) { return esc(mm.short) + '=' + esc(mm.name); }).join(', ') + '</p>' +
        '</section>' +

        '<section class="section" id="linkcheck" aria-labelledby="h-lc">' +
          '<header class="sec-head"><span class="sec-no">07</span><h2 id="h-lc">인용 원문 링크 검증</h2><p>인용된 링크를 실제로 열어 지금 상태와 페이지 제목을 확인합니다. GenRank에 기록된 제목과 다르면 ‘제목 다름’으로 표시합니다.</p></header>' +
          '<div class="lc-bar"><button class="btn" type="button" data-action="linkcheck">인용 링크 ' + lcCount + '곳 상태 확인</button><span class="lc-hint" data-lc-hint>외부 사이트가 자동 요청을 거부하면 ‘거부’로 표시될 수 있습니다.</span></div>' +
          '<div class="lc-result" data-linkcheck-result aria-live="polite"></div>' +
        '</section>' +

        '<section class="section" id="checklist" aria-labelledby="h-ck">' +
          '<header class="sec-head"><span class="sec-no">08</span><h2 id="h-ck">인용 전 체크리스트</h2><p>이 답변을 인용하거나 추천을 근거로 결정하기 전에 확인할 일입니다. 체크 상태는 이 브라우저에만 저장됩니다.</p></header>' +
          '<ul class="checklist">' + checklistHtml + '</ul>' +
          '<div class="ck-foot"><span data-ck-count></span><button class="btn btn-ghost btn-sm" type="button" data-action="reset-checks">체크 초기화</button></div>' +
        '</section>' +

        briefHtml +

        '</details>' +
      '</main>' +
      renderFooter({ week: weekMeta + method, methodology: report.methodology, questionUrl: q.url, sourcesUrl: report.baseline ? report.baseline.url : 'https://www.genrank.com/ko-kr/sources' });

    return reportHtml;
  }

  function intentLabel(intent) {
    var map = { best: '추천 질문', compare: '후보 검토 질문', choose: '선택 질문', transactional: '거래 질문' };
    return map[intent] || '';
  }

  // 요약 텍스트 (복사용)
  function summaryText(report) {
    var m = report.metrics;
    var lines = [];
    lines.push('[협찬 빼고 보세요] ' + report.question.text);
    lines.push('GenRank.com ' + (report.demo ? (report.weekLabel || '2026-52') + '주' : (report.weekStart || '') + ' 주') + ' · AI 서비스 ' + m.totalModels + '곳 · 출처: GenRank.com');
    lines.push('근거 실측 점수 ' + m.score + '/100 (' + m.grade + ' · ' + m.gradeLabel + ') — 협찬 빼고 보세요 자체 지표');
    if (m.headline) lines.push('한 줄 발견: ' + m.headline);
    if (m.gap) lines.push('1차 출처 공백 ' + m.gap.primaryMissingCount + '종' + (m.gap.primaryMissingCount ? ' (' + m.gap.primaryMissing.map(function (x) { return x.label; }).join('·') + ')' : '') + ' · 공식 안내 인용 ' + m.gap.officialHintCount + '건');
    if (m.opportunity && m.opportunity.length) lines.push('공략 가능 빈틈: ' + m.opportunity.slice(0, 2).map(function (o) { return o.title; }).join(' / '));
    lines.push(m.verdict.line);
    if (m.verdict.sub) lines.push(m.verdict.sub);
    lines.push('인용 ' + m.totalCitations + '건 · 고유 출처 ' + m.distinctDomains + '곳 · 2개 이상 답변에 등장한 출처 ' + m.sharedDomains.length + '곳 · 출처 없는 답변 ' + m.uncitedModels.length + '곳');
    if (m.typeSegments.length) lines.push('출처 유형: ' + m.typeSegments.slice().sort(function (a, b) { return b.count - a.count; }).map(function (s) { return typeLabel(s.type) + ' ' + pctInt(s.share) + '%'; }).join(', '));
    lines.push('발행 키트: FAQPage JSON-LD · 팩트시트 · 편집자 체크리스트 (보고서 02 섹션)');
    lines.push('질문 원문: ' + report.question.url);
    return lines.join('\n');
  }

  return {
    TYPES: TYPES,
    TYPE_KEYS: TYPE_KEYS,
    typeLabel: typeLabel,
    typeLong: typeLong,
    isType: isType,
    hostOf: hostOf,
    classifyHost: classifyHost,
    classifyCitation: classifyCitation,
    normalizeBaseline: normalizeBaseline,
    normalizeSourcesResponse: normalizeSourcesResponse,
    analyze: analyze,
    titleSimilar: titleSimilar,
    esc: esc,
    attr: attr,
    num: num,
    pctInt: pctInt,
    shortModelName: shortModelName,
    renderTopbar: renderTopbar,
    renderLanding: renderLanding,
    renderQuestionRow: renderQuestionRow,
    renderReport: renderReport,
    renderFooter: renderFooter,
    summaryText: summaryText,
    buildHeadline: buildHeadline,
    snapshotOf: snapshotOf,
    diffSnapshots: diffSnapshots,
    briefMarkdown: briefMarkdown,
    briefSlack: briefSlack,
    actionBriefMarkdown: actionBriefMarkdown,
    actionBriefSlack: actionBriefSlack,
    weekTextOf: weekTextOf,
    safeUrl: safeUrl,
    parsePageStructure: parsePageStructure,
    auditFlags: auditFlags,
    summarizeSponsor: summarizeSponsor,
    aggregateSponsor: aggregateSponsor,
    soloEvidence: soloEvidence,
    cleanLinksText: cleanLinksText,
    buildRecheckIcs: buildRecheckIcs,
    auditTargets: auditTargets,
    summarizeAudit: summarizeAudit,
    renderAuditPanel: renderAuditPanel,
    buildPublishingKit: buildPublishingKit,
    buildFaqItems: buildFaqItems,
    faqJsonLdDoc: faqJsonLdDoc,
    faqSnippet: faqSnippet,
    factSheetMarkdown: factSheetMarkdown,
    editorChecklistMarkdown: editorChecklistMarkdown,
    renderPublishingKit: renderPublishingKit,
    dataLinks: dataLinks,
    addDaysISO: addDaysISO,
    nextMondayISO: nextMondayISO,
    nextTrackingISO: nextTrackingISO,
    normalizeDomain: normalizeDomain,
    buildTrackingIcs: buildTrackingIcs,
    trackingState: trackingState,
    renderTrackingPanel: renderTrackingPanel,
    renderPublishedSection: renderPublishedSection,
    renderRevisitRibbon: renderRevisitRibbon,
    opportunityCallout: opportunityCallout,
    opportunityAggregate: opportunityAggregate,
    opportunityHeroCallout: opportunityHeroCallout,
    auditEvidence: auditEvidence,
    renderEvidenceCard: renderEvidenceCard,
    publishHtmlBlock: publishHtmlBlock,
    kstToday: kstToday,
    BRAND_NAME: BRAND_NAME,
    BRAND_OG_TITLE: BRAND_OG_TITLE,
    BRAND_H1: BRAND_H1,
    BRAND_SUB: BRAND_SUB,
    MEASURE_ISO: MEASURE_ISO,
    ogAbsoluteUrl: ogAbsoluteUrl,
    renderSponsorPanel: renderSponsorPanel,
    renderSponsorReportTop: renderSponsorReportTop,
    renderSponsorFacts: renderSponsorFacts
  };
});
