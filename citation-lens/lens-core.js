/*
 * Citation Lens — 분석 엔진 & 공용 렌더러 (브라우저·Node 서버 공용, 무의존성 UMD)
 * ------------------------------------------------------------------------------
 *  - GenRank.com API v2 /questions/{slug}/results 응답을 정규화하고
 *  - 출처 유형 분류(API type 우선, 없으면 도메인 규칙으로 추정)
 *  - 근거 점검 점수, 출처 편중, 교차 인용, 발견 사항, 체크리스트를 계산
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
    { key: 'directory', label: '리뷰·중개', long: '리뷰 및 중개 플랫폼',       note: '지도·리뷰·예약·비교' },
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
    var consensusShare = distinctDomains ? sharedDomains.length / distinctDomains : 0;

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

    // 쌍별 겹침
    var pairs = [];
    for (var i = 0; i < models.length; i++) {
      for (var j = i + 1; j < models.length; j++) {
        var a = models[i], b = models[j];
        if (!a.citationCount && !b.citationCount) continue;
        var shared = 0, union = 0;
        var keys = {};
        Object.keys(a.domainSet).forEach(function (k) { keys[k] = 1; });
        Object.keys(b.domainSet).forEach(function (k) { keys[k] = 1; });
        Object.keys(keys).forEach(function (k) {
          if (a.domainSet[k] && b.domainSet[k]) shared++;
          union++;
        });
        pairs.push({
          a: a.model.short, b: b.model.short, aName: a.model.name, bName: b.model.name,
          shared: shared, union: union, jaccard: union ? shared / union : 0,
          comparable: a.citationCount > 0 && b.citationCount > 0
        });
      }
    }
    pairs.sort(function (x, y) { return (y.shared - x.shared) || ((y.comparable ? y.jaccard : -1) - (x.comparable ? x.jaccard : -1)); });

    // 점수
    var coverage = answeredModels ? citedResponses / answeredModels : 0;
    var diversity = answeredModels ? Math.min(1, distinctDomains / (answeredModels * 2.2)) : 0;
    var primaryScore = Math.min(1, primaryShare / 0.30);
    var concentration = 1 - topDomainShare;
    var score = Math.round(coverage * 15 + diversity * 20 + primaryScore * 25 + consensusShare * 20 + concentration * 15);
    var grade = gradeOf(score);

    var totalModels = models.length;
    var avgCitations = answeredModels ? Math.round((totalCitations / answeredModels) * 10) / 10 : 0;
    var maxByModel = null, minByModel = null;
    active.forEach(function (ms) {
      if (!maxByModel || ms.citationCount > maxByModel.citationCount) maxByModel = ms;
      if (!minByModel || ms.citationCount < minByModel.citationCount) minByModel = ms;
    });

    // 기준선 비교 행
    var compare = null;
    if (baseline) {
      compare = TYPE_KEYS.map(function (k) {
        var qShare = totalCitations ? (typeCounts[k] || 0) / totalCitations : 0;
        var bShare = baseline.typeShares[k] || 0;
        return { type: k, label: typeLabel(k), qCount: typeCounts[k] || 0, qShare: qShare, bShare: bShare, delta: qShare - bShare };
      });
    }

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
        consensusShare: consensusShare,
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
        pairs: pairs,
        compare: compare
      }
    };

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
    line = '인용 ' + num(m.totalCitations) + '건이 ' + num(m.distinctDomains) + '개 사이트에 흩어져 있고, 2개 이상 AI가 함께 본 출처는 ' + m.sharedDomains.length + '곳(' + pctInt(m.consensusShare) + '%)입니다.';
    if (m.dominant) {
      sub = '인용의 ' + pctInt(m.dominant.share) + '%가 ' + typeLong(m.dominant.type) + '이며, 공공·언론·참고자료 등 1차 출처는 ' + m.primaryCount + '건(' + pctInt(m.primaryShare) + '%)입니다.';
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
    if (m.dominant) {
      var skew = m.dominant.share >= 0.5 ? ' 편중' : '';
      parts.push('인용 ' + pctInt(m.dominant.share) + '%가 ' + headlineTypeName(m.dominant.type) + skew);
    }
    parts.push(m.primaryCount === 0 ? '1차 출처 0건' : '1차 출처 ' + m.primaryCount + '건');
    parts.push(m.sharedDomains.length ? '교차 인용 ' + pctInt(m.consensusShare) + '%' : '교차 인용 0%');
    if (m.uncitedModels.length) parts.push('출처 없는 답변 ' + m.uncitedModels.length + '곳');
    return parts.join(' · ');
  }

  // ── 저장 스냅샷 · 측정 주 변경 비교(diff) ─────────────────────────────────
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
      consensusShare: m.consensusShare,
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
      { key: 'consensus', label: '교차 인용률', prev: pctInt100(prev.consensusShare), cur: pctInt100(cur.consensusShare), unit: '%p', pctLabel: true },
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
    L.push('# Citation Lens — 근거 검증 브리프');
    L.push('');
    L.push('**질문:** ' + q.text);
    L.push('**측정:** GenRank.com · ' + weekTextOf(report) + (report.methodology ? ' · 방법론 ' + report.methodology : '') + ' · AI 서비스 ' + m.totalModels + '곳');
    L.push('**근거 점검 점수:** ' + m.score + '/100 (' + m.grade + ' · ' + m.gradeLabel + ') — Citation Lens 자체 지표, GenRank.com 점수와 무관');
    L.push('**한 줄 발견:** ' + (m.headline || buildHeadline(report)));
    L.push('');
    L.push('## 무슨 일이 보이나');
    L.push('- ' + m.verdict.line);
    if (m.verdict.sub) L.push('- ' + m.verdict.sub);
    L.push('');
    L.push('## 렌즈가 찾은 것');
    m.findings.forEach(function (f, i) { L.push((i + 1) + '. **[' + f.tag + ']** ' + f.title + ' — ' + f.detail); });
    L.push('');
    var primaryCits = [];
    report.responses.forEach(function (r) { r.citations.forEach(function (c) { if (['public', 'media', 'reference'].indexOf(c.type) !== -1) primaryCits.push(c); }); });
    var pLinks = uniqueLinks(primaryCits, 3);
    L.push('## 먼저 열어볼 1차 출처 (' + m.primaryCount + '건)');
    if (pLinks.length) pLinks.forEach(function (l) { L.push('- ' + l.domain + ' — ' + (l.title || '(제목 없음)') + ' — ' + l.url); });
    else L.push('- 없음. 공공기관·언론 보도에서 같은 내용을 따로 검색해 확인하세요.');
    L.push('');
    L.push('## 여러 AI가 함께 본 출처 (' + m.sharedDomains.length + '곳)');
    if (m.sharedDomains.length) {
      m.sharedDomains.slice(0, 5).forEach(function (d) { L.push('- ' + d.domain + ' — ' + d.modelCount + '개 AI · ' + d.count + '회' + (d.titles && d.titles[0] ? ' — ' + d.titles[0] : '')); });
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
    if (opts.url) L.push('- Citation Lens 보고서: ' + opts.url);
    L.push('');
    L.push('_Citation Lens가 GenRank.com 공개 데이터를 가공한 분석이며 GenRank.com의 공식 발표·보증이 아닙니다._');
    return L.join('\n');
  }

  function briefSlack(report, opts) {
    opts = opts || {};
    var m = report.metrics;
    var q = report.question;
    var L = [];
    L.push('*Citation Lens — 근거 검증 브리프*');
    L.push('*질문:* ' + q.text);
    L.push('*측정:* GenRank.com · ' + weekTextOf(report) + ' · AI 서비스 ' + m.totalModels + '곳');
    L.push('*근거 점검 점수:* ' + m.score + '/100 (' + m.grade + ' · ' + m.gradeLabel + ') — Citation Lens 자체 지표');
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
    if (opts.url) L.push('Citation Lens 보고서: ' + opts.url);
    return L.join('\n');
  }

  function buildFindings(report) {
    var m = report.metrics;
    var b = report.baseline;
    var out = [];
    function add(tag, title, detail) { out.push({ tag: tag, title: title, detail: detail }); }

    if (m.dominant) {
      var baseShare = b ? (b.typeShares[m.dominant.type] || 0) : null;
      var cmp = '';
      var skew = m.dominant.share >= 0.5;
      if (baselineValid(b)) {
        var ratio = baseShare > 0 ? m.dominant.share / baseShare : null;
        if (ratio) {
          if (ratio >= 1.15) { skew = true; cmp = ' 이번 주 전체 출처 지수의 같은 유형 비중은 ' + pctInt(baseShare) + '%로, 이 질문이 ' + ratio.toFixed(1) + '배 높습니다.'; }
          else if (ratio <= 0.85) { cmp = ' 이번 주 전체 출처 지수의 같은 유형 비중은 ' + pctInt(baseShare) + '%로, 이 질문은 그보다 낮습니다.'; }
          else { cmp = ' 이번 주 전체 출처 지수의 같은 유형 비중(' + pctInt(baseShare) + '%)과 비슷한 수준입니다.'; }
        }
      }
      add(skew ? '출처 편중' : '최다 유형',
        skew ? ('인용의 ' + pctInt(m.dominant.share) + '%가 ' + typeLong(m.dominant.type) + '에 쏠렸습니다') : ('인용의 ' + pctInt(m.dominant.share) + '%가 ' + typeLong(m.dominant.type) + ', 가장 큰 유형입니다'),
        num(m.dominant.count) + '건이 이 유형입니다.' + cmp + (skew ? ' 한 유형의 출처만으로 판단하지 않도록 다른 종류의 근거를 한 번 더 확인하세요.' : ' 한 유형에 쏠리지는 않았지만, 다른 유형의 근거가 실제로 같은 결론을 뒷받침하는지 확인하세요.'));
    }

    if (m.sharedDomains.length) {
      var topShared = m.sharedDomains[0];
      add('교차 인용', '2개 이상 AI가 함께 본 출처는 ' + m.distinctDomains + '곳 중 ' + m.sharedDomains.length + '곳(' + pctInt(m.consensusShare) + '%)입니다',
        '가장 많이 겹친 곳은 ' + topShared.domain + '(' + topShared.modelCount + '개 AI · ' + topShared.count + '회)입니다. 여러 AI가 같은 출처를 인용했다는 것은 서로 독립적으로 검증했다는 뜻이 아닐 수 있습니다.');
    } else {
      add('교차 인용', '2개 이상 AI가 함께 본 출처가 없습니다',
        'AI마다 서로 다른 ' + m.distinctDomains + '곳을 근거로 삼았습니다. 같은 결론이 여러 답변에 나와도 근거는 한 곳에 기대지 않았습니다.');
    }

    if (m.uncitedModels.length) {
      add('출처 누락', m.uncitedModels.join(', ') + ' 답변에는 인용 출처가 없습니다',
        '답변 ' + m.answeredModels + '곳 중 ' + m.citedResponses + '곳만 출처를 인용했습니다. 출처 없이 단정한 내용은 직접 검색해 확인하세요.');
    }

    if (m.primaryCount === 0) {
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

    if (m.brandNamedCount > 0) {
      add('브랜드명 일치', '추천된 이름이 제목에 들어간 인용이 ' + m.brandNamedCount + '건입니다',
        '해당 도메인: ' + m.brandNamedDomains.slice(0, 5).join(', ') + (m.brandNamedDomains.length > 5 ? ' 외 ' + (m.brandNamedDomains.length - 5) + '곳' : '') + '. 제목에 브랜드·업체 이름이 있다는 것은 공식 또는 업체 측 자료일 가능성이 높습니다. 제3자 검증 자료인지 직접 확인하세요.');
    }

    if (m.selfCitations > 0) {
      add('GenRank 자기 인용', 'AI 답변이 GenRank.com 질문 페이지를 ' + m.selfCitations + '회 인용했습니다',
        m.selfCiteModels.join(', ') + '의 답변이 GenRank.com 페이지를 근거로 삼았습니다. 순위 플랫폼 자신의 페이지가 AI의 근거가 된 것은 흥미롭지만, 독립 출처로 보기는 어렵습니다.');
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
    var closer = opts.closer || '</header>';
    return '' +
      '<header class="topbar">' +
        '<a class="brand" href="/" data-link>' + LOGO_SVG +
          '<span class="brand-name">Citation Lens</span>' +
          '<span class="brand-sub">AI 답의 근거 해부</span>' +
        '</a>' +
        '<nav class="topnav" aria-label="주요 메뉴">' +
          '<a class="nav-ext" href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">GenRank.com <span aria-hidden="true">↗</span></a>' +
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

  // 질문 행 (첫 화면·실시간 목록 공용): 한 줄 핵심 발견 + GenRank.com 질문/카테고리 직접 링크 포함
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
    return '' +
      '<li class="q-row" data-demo-row data-qtext="' + attr((q.text + ' ' + cat + ' ' + headline + ' ' + slug).toLowerCase()) + '">' +
        '<div class="q-card">' +
          '<a class="q-link" href="/q/' + attr(slug) + '" data-link data-slug="' + attr(slug) + '">' +
            '<span class="q-no">' + idx + '</span>' +
            '<span class="q-body">' +
              '<span class="q-text">' + esc(q.text) + '</span>' +
              '<span class="q-meta">' + esc(metaLine) + ' ' + badge + '</span>' +
              '<span class="q-finding"><b>한 줄 발견</b> ' + esc(headline) + '</span>' +
            '</span>' +
            '<span class="q-mix">' + mixBar(m.typeSegments, { cls: 'mixbar-sm' }) + '</span>' +
            '<span class="q-go" aria-hidden="true">→</span>' +
          '</a>' +
          '<div class="q-links">' +
            '<span class="q-links-label">GenRank.com에서 직접 보기</span>' +
            extLink(q.url, '질문 페이지 ↗', 'q-ext') +
            (q.categoryUrl ? extLink(q.categoryUrl, '카테고리 순위 ↗', 'q-ext') : '') +
          '</div>' +
        '</div>' +
      '</li>';
  }

  function renderLanding(demo, opts) {
    opts = opts || {};
    var b = normalizeBaseline(demo.baseline);
    var connected = !!opts.connected;
    var featured = opts.featured || null;
    var liveMode = !!(featured && featured.items && featured.items.length);

    var reports = [];
    if (liveMode) {
      reports = featured.items;
    } else {
      (demo.order || Object.keys(demo.questions || {})).forEach(function (slug) {
        var raw = demo.questions[slug];
        if (raw) reports.push(analyze(raw, { source: 'demo', baseline: demo.baseline }));
      });
    }
    var rows = reports.map(function (r, i) { return renderQuestionRow(r, { index: i + 1, live: liveMode }); }).join('');

    var sectionTitle = liveMode ? '지금 GenRank API가 답한 질문' : '2026-52주 질문 해부';
    var sectionDesc = liveMode
      ? '배포 서버가 GenRank API v2에서 지금 불러온 실응답입니다. 질문을 누르면 같은 응답으로 보고서를 엽니다.'
      : '공개 에디션 질문 페이지의 이름·출처를 2026-52주 스냅샷으로 정리했습니다. API를 연결하면 이 자리에 지금의 GenRank API 실응답이 표시됩니다.';
    var featuredStatus = '';
    if (liveMode) {
      featuredStatus = '<p class="featured-status is-ok" data-featured-status><i class="conn-dot" aria-hidden="true"></i>GenRank API 실응답 · 측정 주 ' + esc(featured.weekStart || '') + ' · ' + reports.length + '개 질문' +
        ' <button class="btn btn-ghost btn-sm" type="button" data-action="retry-featured">새로고침</button></p>';
    } else if (featured && featured.status === 'error') {
      featuredStatus = '<p class="featured-status is-error" data-featured-status>GenRank API 실응답을 불러오지 못했습니다 — ' + esc(featured.error || '오류') + ' 아래 2026-52주 스냅샷을 표시합니다. <button class="btn btn-ghost btn-sm" type="button" data-action="retry-featured">다시 시도</button></p>';
    } else if (connected) {
      featuredStatus = '<p class="featured-status is-loading" data-featured-status>GenRank API에서 실응답을 불러오는 중…</p>';
    } else {
      featuredStatus = '<p class="featured-status" data-featured-status>체험 모드 — 2026-52주 공개 에디션 스냅샷 3개 질문입니다. 상단 ‘체험 모드 · API 연결’로 키를 연결하면 이 자리에 GenRank API 실응답이 표시됩니다.</p>';
    }

    var stats = b ? '' +
      '<dl class="note-stats">' +
        '<div><dt>질문</dt><dd>' + num(b.questions) + '</dd></div>' +
        '<div><dt>받은 답변</dt><dd>' + num(b.answers) + '</dd></div>' +
        '<div><dt>출처를 인용한 답변</dt><dd>' + num(b.citedAnswers) + '</dd></div>' +
        '<div><dt>인용</dt><dd>' + num(b.citations) + '</dd></div>' +
      '</dl>' +
      '<p class="note-mini">가장 많이 인용된 출처</p>' +
      '<ol class="top-sources">' + b.topDomains.slice(0, 5).map(function (d) {
        return '<li>' + sw(d.type) + '<span class="ts-name">' + esc(d.domain) + '</span><b>' + num(d.responses) + '</b></li>';
      }).join('') + '</ol>' +
      '<p class="note-src">2026-52주 · 방법론 v7.2 · 답변 수 기준</p>' +
      '<a class="text-link" href="' + attr(b.url) + '" target="_blank" rel="noopener noreferrer">GenRank.com 출처 지수 전체 보기 ↗</a>'
      : '';

    // 저장한 질문 (localStorage) — 측정 주가 바뀌면 지난 스냅샷 대비 변화를 함께 표시
    var saved = Array.isArray(opts.saved) ? opts.saved : [];
    var savedHtml = '';
    if (saved.length) {
      savedHtml = '<section class="saved-section" aria-label="저장한 질문">' +
        '<div class="section-head"><h2>저장한 질문 · 측정 주 변화 추적</h2><p>이 브라우저에만 저장됩니다. 저장한 뒤 측정 주가 바뀌면 점수·1차 출처·교차 인용률 변화를 비교해 보여 줍니다.</p></div>' +
        '<ol class="question-index">' + saved.map(function (s) {
          var diffLine = '';
          if (s.diff && !s.diff.sameWeek) {
            diffLine = '<span class="q-finding q-diff"><b>지난 저장 시점 대비</b> ' +
              (s.diff.summary.length ? esc(s.diff.summary.join(' · ')) : '수치 변화 없음') + '</span>';
          }
          return '<li class="q-row saved-row"><div class="q-card"><a class="q-link" href="/q/' + attr(s.slug) + '" data-link data-slug="' + attr(s.slug) + '">' +
            '<span class="q-no">' + (s.source === 'demo' ? '체험' : '실시간') + '</span>' +
            '<span class="q-body"><span class="q-text">' + esc(s.text || s.slug) + '</span>' +
            '<span class="q-meta">' + esc([s.week || '', s.category || ''].filter(Boolean).join(' · ')) +
              (s.diff && !s.diff.sameWeek ? ' <b class="saved-new">새 측정 주</b>' : '') + '</span>' + diffLine + '</span>' +
            '<span class="q-go" aria-hidden="true">→</span></a></div></li>';
        }).join('') + '</ol></section>';
    }

    return '' +
      renderTopbar({ connected: connected }) +
      '<main class="landing">' +
        '<section class="hero">' +
          '<div class="hero-copy">' +
            '<p class="kicker">AI 답변 인용 검증 · GENRANK.COM 공개 데이터 · 2026-52주 · AI 서비스 6곳</p>' +
            '<h1>AI는 답을 내기 전에,<br><em>무엇을</em> 읽었을까.</h1>' +
            '<p class="who-when"><b>누가, 어느 순간에 여나</b> — AI 검색 답에 브랜드·제품·정책이 오를 때, 마케터·PR·에디터가 그 답의 근거가 독립적인지·1차 출처인지 10초 안에 확인해 슬랙·보고서에 붙여 넣는 순간.</p>' +
            '<p class="lede">질문 하나를 고르면 6개 AI 서비스의 답변이 인용한 출처를 유형별로 나누고, 겹치는 근거와 한쪽으로 쏠린 근거를 찾아냅니다. AI 답변을 인용하거나 추천을 근거로 결정하기 전에, 그 답이 무엇을 읽었는지 확인하세요.</p>' +
            '<form class="search" role="search" data-form="search" autocomplete="off">' +
              '<label class="sr-only" for="q">질문이나 키워드 검색</label>' +
              '<input id="q" name="q" type="search" placeholder="질문·키워드 검색 (예: 치과, 스토어, 알트코인)" maxlength="100">' +
              '<button class="btn btn-primary" type="submit">해부하기 <span aria-hidden="true">→</span></button>' +
            '</form>' +
            '<div class="chip-row" aria-label="추천 검색어">' +
              '<span class="chip-label">바로 검색</span>' +
              '<button class="chip" type="button" data-quick-q="치과">치과</button>' +
              '<button class="chip" type="button" data-quick-q="이커머스">이커머스</button>' +
              '<button class="chip" type="button" data-quick-q="알트코인">알트코인</button>' +
              '<button class="chip" type="button" data-quick-q="은행">은행</button>' +
            '</div>' +
            '<p class="search-hint" data-search-hint>' + (connected ? 'GenRank API에 연결됐습니다. 키워드를 검색하면 GenRank.com 카테고리 → 질문 → 실응답 보고서까지 이어집니다. 아래 질문도 지금 API 실응답으로 불러옵니다.' : '체험 모드 · 아래 2026-52주 공개 에디션 질문 3개를 바로 열 수 있습니다. API를 연결하면 전체 질문을 검색하고, 아래 질문도 실응답으로 불러옵니다.') + '</p>' +
          '</div>' +
          '<aside class="week-note" aria-label="이번 주 출처 지수">' +
            '<p class="note-label">이번 주 출처 지수 <span>2026-52</span></p>' + stats +
          '</aside>' +
        '</section>' +

        (connected ? '<section class="live-results" data-live-results hidden aria-live="polite"></section>' : '') +
        savedHtml +
        '<section class="sample-section" data-demo-section>' +
          '<div class="section-head">' +
            '<h2 data-featured-title>' + esc(sectionTitle) + '</h2>' +
            '<p data-featured-desc>' + esc(sectionDesc) + '</p>' +
          '</div>' +
          featuredStatus +
          '<ol class="question-index" data-search-results data-featured-list>' + rows + '</ol>' +
          '<p class="no-result" data-no-result hidden>검색어와 맞는 질문이 없습니다. ' + (connected ? '위 검색으로 GenRank API 전체 질문을 찾아보세요.' : 'API를 연결하면 GenRank.com의 전체 질문을 검색할 수 있습니다.') + '</p>' +
        '</section>' +

        '<section class="how" aria-label="읽는 법">' +
          '<h2>이렇게 읽습니다</h2>' +
          '<div class="how-grid">' +
            '<div class="how-item"><span class="how-no">01</span><h3>근거 지도</h3><p>여섯 AI가 각각 어떤 이름을 말하고 어떤 사이트를 인용했는지 한 줄씩 보여 줍니다. 출처 한 칸을 누르면 원문 링크와 답변 원문이 열립니다.</p></div>' +
            '<div class="how-item"><span class="how-no">02</span><h3>출처 성향</h3><p>인용이 공공·언론·커뮤니티·업체 사이트 가운데 어디에 쏠렸는지 유형별로 나누고, 이번 주 전체 출처 지수와 비교합니다.</p></div>' +
            '<div class="how-item"><span class="how-no">03</span><h3>교차 인용</h3><p>여러 AI가 같은 출처를 봤는지 매트릭스로 확인합니다. 같은 출처를 공유했다는 것은 독립적인 검증이 아니라 근거가 한 곳에 기댔다는 신호일 수 있습니다.</p></div>' +
            '<div class="how-item"><span class="how-no">04</span><h3>인용 전 확인</h3><p>링크 상태와 페이지 제목을 실제로 확인하고, 인용 전에 열어 볼 원문 체크리스트를 만듭니다. 체크 상태는 이 브라우저에 저장됩니다.</p></div>' +
          '</div>' +
          '<p class="how-more"><b>재방문 장치</b> — 질문을 ‘질문 저장’해 두면 측정 주가 바뀔 때 이전 스냅샷과 근거 점수·1차 출처·교차 인용률 변화를 비교해 주고, 보고서의 ‘공유용 근거 검증 브리프’는 Markdown·Slack 형식으로 한 번에 복사해 슬랙·노션·보고서에 붙여 넣을 수 있습니다.</p>' +
        '</section>' +

        '<section class="method-note" aria-label="데이터 안내">' +
          '<h2>데이터와 한계</h2>' +
          '<p>이 화면은 <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener noreferrer">GenRank.com</a> 공개 데이터를 Citation Lens가 가공한 분석입니다. GenRank.com의 공식 발표나 보증이 아니며, 순위나 브랜드를 평가·보증하지 않습니다. 출처 유형은 GenRank.com API가 제공하는 분류를 우선 사용하고, 비어 있으면 도메인 규칙으로 추정합니다(추정값은 화면에 표시). ‘근거 점검 점수’는 Citation Lens 자체 지표로 GenRank.com 점수와 무관합니다. 질문 하나의 수치는 답변 표본이 적어 방향성으로만 읽어야 합니다.</p>' +
        '</section>' +
      '</main>' +
      renderFooter({ week: '2026-52주(2026-12-20 측정)', methodology: 'v7.2', questionUrl: '', sourcesUrl: 'https://www.genrank.com/ko-kr/sources' });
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
          '</p>' +
          '<p class="foot-disc">Citation Lens가 GenRank.com 데이터를 가공한 분석이며, GenRank.com의 공식 발표나 보증이 아닙니다. GenRank.com은 어떤 브랜드나 순위도 보증하지 않습니다. 데이터 이용: GenRank.com 약관 제3조.</p>' +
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

    // 출처 성향
    var legendHtml = renderLegend(m.typeSegments);
    var biasLegend = '<ul class="bias-legend">' + m.typeSegments.slice().sort(function (a, b) { return b.count - a.count; }).map(function (s) {
      return '<li>' + sw(s.type) + '<span class="bl-name">' + esc(typeLong(s.type)) + '</span><b>' + s.count + '건</b><span class="bl-pct">' + pctInt(s.share) + '%</span></li>';
    }).join('') + '</ul>';

    var compareHtml = '';
    if (m.compare && baselineValid(report.baseline)) {
      compareHtml = '<table class="compare"><caption class="sr-only">이 질문과 2026-52주 전체 출처 지수의 출처 유형 비중 비교</caption>' +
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
      compareHtml = '<p class="note">전체 출처 지수 기준선을 불러오지 못해 비교를 생략했습니다.</p>';
    }

    // 교차 인용 매트릭스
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
      matRows.push('<tr class="grp"><th colspan="' + (matrixModels.length + 2) + '" scope="colgroup">여러 AI가 함께 본 출처 <span>' + m.sharedDomains.length + '곳</span></th></tr>');
      m.sharedDomains.slice(0, 14).forEach(function (d) { matRows.push(matRow(d)); });
    }
    if (m.singleDomains.length) {
      matRows.push('<tr class="grp grp-single"><th colspan="' + (matrixModels.length + 2) + '" scope="colgroup">한 AI만 본 출처 <span>' + m.singleDomains.length + '곳</span></th></tr>');
      m.singleDomains.slice(0, 16).forEach(function (d) { matRows.push(matRow(d)); });
      if (m.singleDomains.length > 16) {
        matRows.push('<tr class="more"><th colspan="' + (matrixModels.length + 2) + '">외 ' + (m.singleDomains.length - 16) + '곳은 ‘근거 지도’에서 AI별로 확인할 수 있습니다.</th></tr>');
      }
    }

    var pairRows = m.pairs.map(function (p) {
      return '<tr' + (p.comparable ? '' : ' class="is-muted"') + '><th scope="row">' + esc(p.aName) + ' × ' + esc(p.bName) + '</th><td>' + p.shared + '곳</td><td>' + (p.comparable ? pctInt(p.jaccard) + '%' : '한쪽 출처 없음') + '</td></tr>';
    }).join('');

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

    // 링크 검증에 보여 줄 링크 수
    var lcCount = Math.min(12, m.distinctUrls);

    // 저장 스냅샷 대비 주간 변화(diff) — 측정 주가 바뀐 경우에만 표시
    var diffHtml = '';
    if (opts.diff && !opts.diff.sameWeek) {
      var df = opts.diff;
      diffHtml = '<section class="diff-box" aria-label="저장한 스냅샷과 주간 비교">' +
        '<p class="diff-head"><span class="diff-kicker">주간 변화 감지</span> 저장한 시점(측정 주 ' + esc(df.prevWeek || '이전') + ')과 지금(' + esc(df.curWeek || '') + ')을 비교했습니다.' + (df.summary.length ? ' ' + esc(df.summary.join(' · ')) : ' 수치 변화는 없습니다.') + '</p>' +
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
      '<header class="sec-head"><span class="sec-no">07</span><h2 id="h-brief">공유용 근거 검증 브리프</h2><p>발견·1차 출처·체크리스트를 그대로 슬랙·노션·보고서에 붙여 넣을 수 있게 정리했습니다. 한 번에 복사해 팀에 공유하세요.</p></header>' +
      '<div class="brief-actions">' +
        '<button class="btn btn-primary" type="button" data-action="copy-brief">Markdown 브리프 복사</button>' +
        '<button class="btn" type="button" data-action="copy-brief-slack">Slack 형식으로 복사</button>' +
      '</div>' +
      '<details class="brief-details"><summary>브리프 미리 보기 (Markdown)</summary>' +
        '<pre class="brief-pre" data-brief-pre>' + esc(briefMd) + '</pre>' +
      '</details>' +
    '</section>';

    var topbar = renderTopbar({ connected: !!opts.connected });

    var reportHtml = '' +
      topbar +
      '<main class="report" data-report-slug="' + attr(q.slug) + '">' +
        '<nav class="crumbs" aria-label="위치"><a href="/" data-link>질문 해부</a><span aria-hidden="true">/</span><span>' + esc(report.demo ? (report.weekLabel || '2026-52') + '주' : (report.weekStart || '최근')) + '</span>' + (catNames ? '<span aria-hidden="true">/</span><span>' + esc(catNames) + '</span>' : '') + '</nav>' +

        '<article class="report-head">' +
          '<div class="head-main">' +
            '<div class="head-tags">' + modeTag + (q.intent ? '<span class="tag">' + esc(intentLabel(q.intent)) + '</span>' : '') + '</div>' +
            '<h1 class="q-title">' + esc(q.text) + '</h1>' +
            '<p class="q-meta">' + esc(weekMeta + method) + ' · AI 서비스 ' + m.totalModels + '곳 · <a href="' + attr(q.url) + '" target="_blank" rel="noopener noreferrer">GenRank.com 질문 페이지 ↗</a>' + (q.categoryUrl ? ' · <a href="' + attr(q.categoryUrl) + '" target="_blank" rel="noopener noreferrer">카테고리 순위 ↗</a>' : '') + '</p>' +
          '</div>' +
          '<div class="head-actions">' +
            '<button class="btn btn-ghost" type="button" data-action="bookmark" aria-pressed="' + (opts.isSaved ? 'true' : 'false') + '">' + (opts.isSaved ? '저장됨 ✓' : '질문 저장') + '</button>' +
            '<button class="btn btn-ghost" type="button" data-action="copy-link">링크 복사</button>' +
            '<button class="btn btn-ghost" type="button" data-action="copy-summary">요약 복사</button>' +
            '<button class="btn btn-ghost" type="button" data-action="copy-brief">브리프 복사</button>' +
          '</div>' +
        '</article>' +

        (report.demoNote ? '<p class="demo-note">' + esc(report.demoNote) + '</p>' : '') +
        diffHtml +

        '<section class="verdict" aria-label="근거 점검 요약">' +
          '<div class="verdict-score">' +
            '<span class="verdict-label">근거 점검 점수 <small>Citation Lens 자체 지표</small></span>' +
            '<span class="verdict-num">' + m.score + '</span>' +
            '<span class="verdict-grade">' + esc(m.grade) + ' · ' + esc(m.gradeLabel) + '</span>' +
          '</div>' +
          '<div class="verdict-copy">' +
            '<p class="verdict-line">' + esc(m.verdict.line) + '</p>' +
            (m.verdict.sub ? '<p class="verdict-sub">' + esc(m.verdict.sub) + '</p>' : '') +
            '<dl class="verdict-stats">' +
              '<div><dt>인용</dt><dd>' + num(m.totalCitations) + '</dd></div>' +
              '<div><dt>고유 출처</dt><dd>' + num(m.distinctDomains) + '</dd></div>' +
              '<div><dt>함께 본 출처</dt><dd>' + m.sharedDomains.length + '</dd></div>' +
              '<div><dt>1차 출처</dt><dd>' + m.primaryCount + '</dd></div>' +
              '<div><dt>출처 없는 답변</dt><dd>' + m.uncitedModels.length + '</dd></div>' +
            '</dl>' +
            '<p class="verdict-disc">GenRank.com 점수·순위가 아닙니다. 점수 산식: 답변 중 출처 인용 비율(15) + 출처 다양성(20) + 1차 출처 비중(25) + 교차 인용(20) + 쏠림 완화(15).</p>' +
          '</div>' +
        '</section>' +

        '<section class="section" id="findings" aria-labelledby="h-findings">' +
          '<header class="sec-head"><span class="sec-no">01</span><h2 id="h-findings">렌즈가 찾은 것</h2><p>이 질문의 인용 데이터에서만 읽히는 사실입니다.</p></header>' +
          '<ol class="findings">' + findingsHtml + '</ol>' +
        '</section>' +

        '<section class="section" id="map" aria-labelledby="h-map">' +
          '<header class="sec-head"><span class="sec-no">02</span><h2 id="h-map">근거 지도</h2><p>6개 AI가 각각 무엇을 말하고 어디를 인용했는지. 색은 출처 유형이며, 각 행을 누르면 인용 목록과 답변 원문이 열립니다.</p></header>' +
          renderLegend(m.typeSegments) +
          '<ol class="model-rows">' + respHtml + '</ol>' +
          '<p class="note">출처 유형은 GenRank.com API의 분류를 우선 사용하고, 응답에 비어 있으면 Citation Lens가 도메인 규칙으로 추정합니다(‘추정’ 표시). 각 행의 숫자는 인용 횟수입니다.</p>' +
        '</section>' +

        '<section class="section" id="bias" aria-labelledby="h-bias">' +
          '<header class="sec-head"><span class="sec-no">03</span><h2 id="h-bias">출처 성향</h2><p>인용이 어떤 유형의 사이트에 쏠렸는지 봅니다. 전체 출처 지수와 비교해 이 질문만의 편중을 읽습니다.</p></header>' +
          '<div class="bias-grid">' +
            '<div class="bias-main">' +
              '<h3>이 질문의 인용 구성 <span>총 ' + num(m.totalCitations) + '건</span></h3>' +
              mixBar(m.typeSegments, { cls: 'mixbar-lg' }) +
              biasLegend +
            '</div>' +
            '<div class="bias-compare">' +
              '<h3>이번 주 전체 지수와 비교</h3>' +
              compareHtml +
            '</div>' +
          '</div>' +
        '</section>' +

        '<section class="section" id="cross" aria-labelledby="h-cross">' +
          '<header class="sec-head"><span class="sec-no">04</span><h2 id="h-cross">교차 인용</h2><p>같은 출처를 여러 AI가 봤다고 해서 독립적인 검증은 아닙니다. 오히려 근거가 한 곳에 기대고 있다는 신호일 수 있습니다.</p></header>' +
          '<div class="cross-stats">' +
            '<div><b>' + m.sharedDomains.length + '</b><span>여러 AI가 함께 본 출처</span></div>' +
            '<div><b>' + m.singleDomains.length + '</b><span>한 AI만 본 출처</span></div>' +
            '<div><b>' + pctInt(m.consensusShare) + '%</b><span>출처 중 함께 본 비율</span></div>' +
          '</div>' +
          '<p class="matrix-hint">← 표를 좌우로 밀어 6개 AI의 인용을 확인하세요.</p>' +
          '<div class="matrix-wrap" tabindex="0" role="region" aria-label="출처별 AI 인용 매트릭스">' +
            '<table class="matrix">' +
              '<thead><tr><th scope="col">인용 출처</th>' + matrixModels.map(function (mm) { return '<th scope="col" title="' + attr(mm.name) + '">' + esc(mm.short) + '</th>'; }).join('') + '<th scope="col">횟수</th></tr></thead>' +
              '<tbody>' + matRows.join('') + '</tbody>' +
            '</table>' +
          '</div>' +
          '<p class="matrix-key"><span class="mk mk1"></span> 1회 인용 <span class="mk mk2"></span> 2회 이상 인용 · 표 머리 이름: ' + report.models.map(function (mm) { return esc(mm.short) + '=' + esc(mm.name); }).join(', ') + '</p>' +
          '<details class="pairs"><summary>AI 쌍별 인용 겹침(자카드 유사도) 보기</summary>' +
            '<div class="pairs-wrap"><table class="pairs-table"><thead><tr><th scope="col">AI 쌍</th><th scope="col">함께 본 출처</th><th scope="col">겹침(합집합 대비)</th></tr></thead><tbody>' + pairRows + '</tbody></table></div>' +
          '</details>' +
        '</section>' +

        '<section class="section" id="linkcheck" aria-labelledby="h-lc">' +
          '<header class="sec-head"><span class="sec-no">05</span><h2 id="h-lc">링크 검증</h2><p>인용된 링크를 실제로 열어 지금 상태와 페이지 제목을 확인합니다. GenRank에 기록된 제목과 다르면 ‘제목 다름’으로 표시합니다.</p></header>' +
          '<div class="lc-bar"><button class="btn" type="button" data-action="linkcheck">인용 링크 ' + lcCount + '곳 상태 확인</button><span class="lc-hint" data-lc-hint>외부 사이트가 자동 요청을 거부하면 ‘거부’로 표시될 수 있습니다.</span></div>' +
          '<div class="lc-result" data-linkcheck-result aria-live="polite"></div>' +
        '</section>' +

        '<section class="section" id="checklist" aria-labelledby="h-ck">' +
          '<header class="sec-head"><span class="sec-no">06</span><h2 id="h-ck">인용 전 체크리스트</h2><p>이 답변을 인용하거나 추천을 근거로 결정하기 전에 확인할 일입니다. 체크 상태는 이 브라우저에만 저장됩니다.</p></header>' +
          '<ul class="checklist">' + checklistHtml + '</ul>' +
          '<div class="ck-foot"><span data-ck-count></span><button class="btn btn-ghost btn-sm" type="button" data-action="reset-checks">체크 초기화</button></div>' +
        '</section>' +

        briefHtml +

      '</main>' +
      renderFooter({ week: weekMeta + method, methodology: report.methodology, questionUrl: q.url, sourcesUrl: report.baseline ? report.baseline.url : 'https://www.genrank.com/ko-kr/sources' });

    return reportHtml;
  }

  function intentLabel(intent) {
    var map = { best: '추천 질문', compare: '비교 질문', choose: '선택 질문', transactional: '거래 질문' };
    return map[intent] || '';
  }

  // 요약 텍스트 (복사용)
  function summaryText(report) {
    var m = report.metrics;
    var lines = [];
    lines.push('[Citation Lens] ' + report.question.text);
    lines.push('GenRank.com ' + (report.demo ? (report.weekLabel || '2026-52') + '주' : (report.weekStart || '') + ' 주') + ' · AI 서비스 ' + m.totalModels + '곳 · 출처: GenRank.com');
    lines.push('근거 점검 점수 ' + m.score + '/100 (' + m.grade + ' · ' + m.gradeLabel + ') — Citation Lens 자체 지표');
    if (m.headline) lines.push('한 줄 발견: ' + m.headline);
    lines.push(m.verdict.line);
    if (m.verdict.sub) lines.push(m.verdict.sub);
    lines.push('인용 ' + m.totalCitations + '건 · 고유 출처 ' + m.distinctDomains + '곳 · 함께 본 출처 ' + m.sharedDomains.length + '곳 · 출처 없는 답변 ' + m.uncitedModels.length + '곳');
    if (m.typeSegments.length) lines.push('출처 유형: ' + m.typeSegments.slice().sort(function (a, b) { return b.count - a.count; }).map(function (s) { return typeLabel(s.type) + ' ' + pctInt(s.share) + '%'; }).join(', '));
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
    weekTextOf: weekTextOf,
    safeUrl: safeUrl
  };
});
