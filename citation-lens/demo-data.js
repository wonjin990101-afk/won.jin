/*
 * Citation Lens — 체험 모드 스냅샷 데이터
 * ------------------------------------------------------------------
 * GenRank.com 공개 질문 페이지(2026-52주, 2026-12-20 측정, 방법론 v7.2)에서
 * 사람이 직접 읽어 정리한 이름·출처 목록입니다. (GenRank.com API 응답이 아님)
 *  - 원문: https://www.genrank.com/ko-kr/q/{slug}
 *  - 주간 출처 지수: https://www.genrank.com/ko-kr/sources
 * 공개 페이지에 일부 출처가 "외 N곳"으로 접혀 있어, 데모에서는 표시된 만큼만
 * 담고 demoHidden에 그 수를 적었습니다. API를 연결하면 전체 응답을 받습니다.
 * 데이터 이용 안내(라이선스): GenRank.com 데이터는 출처 표기 시 사용 가능합니다.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CITATION_LENS_DEMO = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var models = [
    { model_id: 'chatgpt', name: 'ChatGPT', provider: 'OpenAI', weight: 0.25, web_search: true, collection: 'api' },
    { model_id: 'naver-briefing', name: '네이버 AI 브리핑', provider: 'NAVER', weight: 0.23, web_search: true, collection: 'serp' },
    { model_id: 'claude', name: 'Claude', provider: 'Anthropic', weight: 0.19, web_search: true, collection: 'api' },
    { model_id: 'gemini', name: 'Gemini', provider: 'Google', weight: 0.16, web_search: true, collection: 'api' },
    { model_id: 'google-overview', name: '구글 AI 개요', provider: 'Google', weight: 0.09, web_search: true, collection: 'serp' },
    { model_id: 'naver-tab', name: '네이버 AI탭', provider: 'NAVER', weight: 0.08, web_search: true, collection: 'serp' }
  ];

  function names(list) {
    return list.map(function (name, i) { return { name: name, rank: i + 1 }; });
  }

  // ── 1. 치과: 합리적인 가격의 네트워크 치과 브랜드는? ─────────────────────
  var dental = {
    question: {
      id: 'demo-dental',
      slug: 'dental-network-brands-affordable',
      text: '합리적인 가격의 네트워크 치과 브랜드는?',
      status: 'active',
      intent: 'choose',
      topic: 'health',
      categories: ['services-health-dental'],
      categoryNames: ['치과'],
      week_start: '2026-12-20',
      week: '2026-52',
      methodology_version: 'v7.2',
      url: 'https://www.genrank.com/ko-kr/q/dental-network-brands-affordable',
      category_url: 'https://www.genrank.com/ko-kr/c/services-health-dental'
    },
    models: models,
    responses: [
      {
        model_id: 'chatgpt', status: 'ok', response_text: null,
        entities: names(['유디치과']),
        citations: [
          { url: 'https://udc-bg.kr/about/brand', domain: 'udc-bg.kr', title: '유디치과 브랜드 | 범계유디치과', type: null },
          { url: 'https://www.hira.or.kr/npay/index.do?WT.gnb=%EB%B9%84%EA%B8%89%EC%97%AC%EC%A7%84%EB%A3%8C%EB%B9%84%EC%A0%95%EB%B3%B4%23app%2Frb%2FnpayDamtInfoList&pgmid=HIRAA030009000000', domain: 'hira.or.kr', title: '비급여 진료비용 정보 < HIRA 비급여진료비 정보', type: null }
        ]
      },
      {
        model_id: 'naver-briefing', status: 'ok', response_text: null,
        entities: names(['유디치과', 'Neo dental implants (Neo Biotech)', '오스템임플란트']),
        citations: [
          { url: 'https://www.genrank.com/ko-kr/q/dental-network-brands-affordable', domain: 'genrank.com', title: '합리적인 가격의 네트워크 치과 브랜드는? | GenRank.com', type: null },
          { url: 'https://www.genrank.com/ko-kr/q/dental-network-brands-affordable', domain: 'genrank.com', title: '합리적인 가격의 네트워크 치과 브랜드는? | GenRank.com', type: null },
          { url: 'https://udc-bg.kr/about/brand', domain: 'udc-bg.kr', title: '유디치과 브랜드 | 범계유디치과', type: null },
          { url: 'https://brandatlas.co.kr/brand/ud-dental.html', domain: 'brandatlas.co.kr', title: '유디치과(UD Dental) — 헬스 브랜드 역사·로고', type: null },
          { url: 'https://guro-ud.co.kr/about/brand', domain: 'guro-ud.co.kr', title: '30년 이상, 전국 105개 지점 꾸준함을 대신할 진심은 없습니다', type: null }
        ]
      },
      {
        model_id: 'claude', status: 'ok', response_text: null,
        entities: names(['유디치과', '룡플란트', '오스템', '덴티움', '네오바이오텍', '디오', '스트라우만', '노벨바이오케어']),
        citations: [
          { url: 'https://sawang.co.kr/implant-seoul-price-top10/', domain: 'sawang.co.kr', title: '임플란트 가격 서울 병원 싼곳 TOP10', type: null },
          { url: 'https://dasaja.co.kr/saja_guide/108', domain: 'dasaja.co.kr', title: '치과 싸게 가는 법 — 임플란트·교정·스케일링 가격비교 총정리 — 2026년 4월 최신', type: null }
        ]
      },
      {
        model_id: 'gemini', status: 'ok', response_text: null,
        entities: names(['유디치과', '미르치과 네트워크', '오스템', '덴티움', '네오', '메가젠']),
        citations: [
          { url: 'https://www.medicalkorea.or.kr/korp/agencyStateList.do?pageIndex=11', domain: 'medicalkorea.or.kr', title: '', type: null },
          { url: 'http://mirnetwork.co.kr/', domain: 'mirnetwork.co.kr', title: '', type: null },
          { url: 'https://www.modoodoc.com/blog/post/39/%EC%9E%84%ED%94%8C%EB%9E%80%ED%8A%B8-%EC%A2%85%EB%A5%98-%EB%B0%8F-%EB%B8%8C%EB%9E%9C%EB%93%9C%EB%8A%94-%EB%AC%B4%EC%97%87%EC%9D%B4-%EC%9E%88%EC%9D%84%EA%B9%8C-%EC%98%A4%EC%8A%A4%ED%85%9C-%EC%A2%85%EB%A5%98-%ED%8F%AC%ED%95%A8', domain: 'modoodoc.com', title: '', type: null },
          { url: 'https://www.youtube.com/watch?v=rtJyA3EFvvI', domain: 'youtube.com', title: '', type: null },
          { url: 'https://www.youtube.com/watch?v=rtJyA3EFvvI', domain: 'youtube.com', title: '', type: null }
        ]
      },
      {
        model_id: 'google-overview', status: 'ok', response_text: null,
        entities: names(['유디치과', '플란치과', '사과나무치과', '예치과']),
        citations: [
          { url: 'https://guro-ud.co.kr/about/brand', domain: 'guro-ud.co.kr', title: '30년 이상, 전국 105개 지점 꾸준함을 대신할 진심은 없습니다', type: null }
        ]
      },
      {
        model_id: 'naver-tab', status: 'ok', response_text: null,
        entities: names(['유디치과', '룡플란트 치과', '디오']),
        citations: [
          { url: 'https://www.genrank.com/ko-kr/q/dental-network-brands-affordable', domain: 'genrank.com', title: '합리적인 가격의 네트워크 치과 브랜드는? | GenRank.com', type: null },
          { url: 'https://brandatlas.co.kr/brand/ud-dental.html', domain: 'brandatlas.co.kr', title: '유디치과(UD Dental) — 헬스 브랜드 역사·로고', type: null },
          { url: 'https://blog.naver.com/unedencl/224340520755', domain: 'blog.naver.com', title: '29만원 임플란트의 진실', type: null },
          { url: 'https://blog.naver.com/unedencl/224340520755', domain: 'blog.naver.com', title: '29만원 임플란트의 진실', type: null },
          { url: 'https://ud-mugeo.kr/about/brand', domain: 'ud-mugeo.kr', title: '유디치과 브랜드 | 유디무거치과', type: null }
        ]
      }
    ],
    demo_hidden: null,
    demo_note: '2026-52주(2026-12-20 측정) 공개 질문 페이지의 AI별 이름·출처 목록을 스냅샷으로 정리했습니다. 답변 원문은 GenRank API를 연결하면 표시됩니다.'
  };

  // ── 2. 이커머스: 초보자가 온라인 스토어 열기 가장 좋은 이커머스 플랫폼은? ──
  var ecommerce = {
    question: {
      id: 'demo-ecommerce',
      slug: 'e-commerce-platforms-easiest-beginners-launching-first-store-ko',
      text: '초보자가 온라인 스토어 열기 가장 좋은 이커머스 플랫폼은?',
      status: 'active',
      intent: 'best',
      topic: 'software',
      categories: ['software-ecommerce-platforms'],
      categoryNames: ['이커머스 플랫폼'],
      week_start: '2026-12-20',
      week: '2026-52',
      methodology_version: 'v7.2',
      url: 'https://www.genrank.com/ko-kr/q/e-commerce-platforms-easiest-beginners-launching-first-store-ko',
      category_url: 'https://www.genrank.com/ko-kr/c/software-ecommerce-platforms'
    },
    models: models,
    responses: [
      {
        model_id: 'chatgpt', status: 'ok', response_text: null,
        entities: names(['네이버 스마트스토어', '카페24', 'Shopify']),
        citations: [
          { url: 'https://help.sell.smartstore.naver.com/faq/content.help?faqId=15949', domain: 'help.sell.smartstore.naver.com', title: '쇼핑스마트스토어 고객센터', type: null },
          { url: 'https://support.cafe24.com/hc/ko/articles/7668080790937-%EC%87%BC%ED%95%91%EB%AA%B0-%EC%95%8C%EC%95%84%EB%B3%B4%EA%B8%B0', domain: 'support.cafe24.com', title: '쇼핑몰 알아보기', type: null },
          { url: 'https://www.shopify.com/kr/pricing', domain: 'shopify.com', title: 'Shopify 요금제: 비즈니스에 꼭 맞는 플랜 찾기 - Shopify 한국', type: null }
        ]
      },
      {
        model_id: 'naver-briefing', status: 'ok', response_text: null,
        entities: names(['네이버 스마트스토어', '아임웹', 'Shopify']),
        citations: [
          { url: 'https://inside.ampm.co.kr/insight/5144', domain: 'inside.ampm.co.kr', title: '온라인 판매, 어디서 해야할지 고민된다면 이 글부터 정독하자! - 인사이트', type: null },
          { url: 'https://www.fabricloop.com/ko/blog/ecommerce-basics/', domain: 'fabricloop.com', title: '이커머스 기초: 첫 온라인 스토어 설정하기 — FabricLoop Blog', type: null },
          { url: 'https://tlog.kr/theme/tlog-new/html/shoppingmall_platform.php', domain: 'tlog.kr', title: '', type: null }
        ]
      },
      {
        model_id: 'claude', status: 'ok', response_text: null,
        entities: names(['네이버 스마트스토어', '아임웹', '식스샵', '카페24', 'Shopify', '카페24 글로벌']),
        citations: [
          { url: 'https://www.marketingtok.kr/2025/06/shopingmall.html', domain: 'marketingtok.kr', title: '', type: null },
          { url: 'https://kmong.com/article/3094--%EC%87%BC%ED%95%91%EB%AA%B0-%EC%A0%9C%EC%9E%91-%EC%B9%B4%ED%8E%9824-vs-%EC%8A%A4%EB%A7%88%ED%8A%B8%EC%8A%A4%ED%86%A0%EC%96%B4-%EB%B9%84%EC%9A%A9-%EC%88%98%EC%88%98%EB%A3%8C-%EC%99%84%EC%A0%84-%EB%B9%84%EA%B5%90', domain: 'kmong.com', title: '쇼핑몰 제작, 카페24 vs 스마트스토어 비용·수수료 비교', type: null },
          { url: 'https://www.marketpilot.it/guide/seller/channels', domain: 'marketpilot.it', title: '', type: null },
          { url: 'https://www.shopify.com/kr/pricing', domain: 'shopify.com', title: 'Shopify 요금제: 비즈니스에 꼭 맞는 플랜 찾기 - Shopify 한국', type: null },
          { url: 'https://jasamall.sellerpit.kr/cafe24-vs-imweb-vs-shopby-2026/', domain: 'jasamall.sellerpit.kr', title: '카페24 vs 아임웹 vs 샵바이, 2026년 수수료·기능·속도 실전 비교', type: null },
          { url: 'https://blog.reinventing.kr/shopify-vs-cafe24-global-payment-shipping', domain: 'blog.reinventing.kr', title: '쇼피파이 vs 카페24, 결제·배송 구조부터 따져 보세요 - 리인벤팅 블로그', type: null }
        ]
      },
      {
        model_id: 'gemini', status: 'ok', response_text: null,
        entities: names(['아임웹', '카페24', '네이버 스마트스토어', '쇼피파이']),
        citations: [
          { url: 'https://draph.art/bloglist/online_store_platform_comparison_6_complete_guide_2025/', domain: 'draph.art', title: '온라인 스토어 플랫폼 비교 가이드', type: null },
          { url: 'https://tlog.kr/theme/tlog-new/html/shoppingmall_platform.php', domain: 'tlog.kr', title: '', type: null },
          { url: 'https://www.shopify.com/kr/pricing', domain: 'shopify.com', title: 'Shopify 요금제: 비즈니스에 꼭 맞는 플랜 찾기 - Shopify 한국', type: null },
          { url: 'https://www.kimi.ai/ko/resources/best-e-commerce-website-builders', domain: 'kimi.ai', title: '', type: null }
        ]
      },
      {
        model_id: 'google-overview', status: 'ok', response_text: null,
        entities: names(['네이버 스마트스토어', '아임웹', '카페24', '쇼피파이']),
        citations: [
          { url: 'https://imweb.me/blog/174', domain: 'imweb.me', title: '스마트스토어 VS 자사몰? 나에게 맞는 쇼핑몰 제작 방법 고르기 - 아임웹', type: null },
          { url: 'https://www.punchkorea.com/shopify-vs-cafe24/', domain: 'punchkorea.com', title: '', type: null },
          { url: 'https://blog.naver.com/fricokorea1/223802755605', domain: 'blog.naver.com', title: '[창업 가이드] 온라인 스토어 개설부터 첫 매출까지: 초보 셀러를 위한 실전 이커머스 매뉴얼', type: null },
          { url: 'https://www.runmoa.com/blog/19138/%EC%87%BC%ED%95%91%EB%AA%B0-%EC%A0%9C%EC%9E%91-%EC%82%AC%EC%9D%B4%ED%8A%B8-%EC%B6%94%EC%B2%9C-%EC%B9%B4%ED%8E%9824-%EC%95%84%EC%9E%84%EC%9B%B9-%EC%8A%A4%EB%A7%88%ED%8A%B8%EC%8A%A4%ED%86%A0%EC%96%B4/?srsltid=AY6E961JTcDxhnUNJTQ-NZDastFlifb4wS_yjLwXwq5aP7geYJhBciqO', domain: 'runmoa.com', title: '', type: null },
          { url: 'https://draph.art/bloglist/cafe24_vs_imweb_platform_selection_guide/', domain: 'draph.art', title: '카페24 vs 아임웹 플랫폼 선택 가이드', type: null },
          { url: 'https://www.hulkapps.com/ko/blogs/shopify-18/shopify-vs-cafe24-3', domain: 'hulkapps.com', title: 'Shopify vs Cafe24: 주요 전자 상거래 플랫폼 비교에 대한 이해', type: null },
          { url: 'https://insight.goodmoneybetterworks.com/imweb-vs-cafe24/', domain: 'insight.goodmoneybetterworks.com', title: '자사몰 만들기, 아임웹 vs 카페24 1인 사장님 고르는 기준', type: null }
        ]
      },
      {
        model_id: 'naver-tab', status: 'ok', response_text: null,
        entities: names(['네이버 스마트스토어', '쿠팡', '카페24', '쇼피파이']),
        citations: [
          { url: 'https://blog.naver.com/fricokorea1/223802755605', domain: 'blog.naver.com', title: '온라인 스토어 개설부터 첫 매출까지: 초보 셀러를 위한 실전 이커머스 매뉴얼', type: null },
          { url: 'https://blog.naver.com/fricokorea1/223802755605', domain: 'blog.naver.com', title: '온라인 스토어 개설부터 첫 매출까지: 초보 셀러를 위한 실전 이커머스 매뉴얼', type: null },
          { url: 'https://blog.naver.com/fricokorea1/223802755605', domain: 'blog.naver.com', title: '온라인 스토어 개설부터 첫 매출까지: 초보 셀러를 위한 실전 이커머스 매뉴얼', type: null },
          { url: 'https://inside.ampm.co.kr/insight/5144', domain: 'inside.ampm.co.kr', title: '온라인 판매, 어디서 해야할지 고민된다면 이 글부터 정독하자! - 인사이트', type: null }
        ]
      }
    ],
    demo_hidden: { 'claude': 1, 'google-overview': 4 },
    demo_note: '공개 질문 페이지에 표시된 이름·출처를 스냅샷으로 정리했습니다. Claude와 구글 AI 개요의 출처는 공개 페이지에 "더 보기"로 접혀 있어 표시된 만큼만 담았습니다(Claude 1곳, 구글 AI 개요 4곳 생략).'
  };

  // ── 3. 암호화폐: 가장 유망한 알트코인은? ─────────────────────────────────
  var crypto = {
    question: {
      id: 'demo-crypto',
      slug: 'promising-altcoins-ko',
      text: '가장 유망한 알트코인은?',
      status: 'active',
      intent: 'best',
      topic: 'crypto',
      categories: ['digital-crypto'],
      categoryNames: ['암호화폐'],
      week_start: '2026-12-20',
      week: '2026-52',
      methodology_version: 'v7.2',
      url: 'https://www.genrank.com/ko-kr/q/promising-altcoins-ko',
      category_url: 'https://www.genrank.com/ko-kr/c/digital-crypto'
    },
    models: models,
    responses: [
      {
        model_id: 'chatgpt', status: 'ok', response_text: null,
        entities: names(['이더리움 (ETH)', '솔라나 (SOL)', '체인링크 (LINK)']),
        citations: [
          { url: 'https://www.schwab.com/learn/story/six-crypto-networks-six-perspectives', domain: 'schwab.com', title: 'Six Crypto Networks, Six Perspectives', type: null },
          { url: 'https://www.talos.com/insights/2026-review-prices-fell-while-the-infrastructure-kept-getting-built', domain: 'talos.com', title: '2026 Review: Prices Fell While the Infrastructure Kept Getting Built', type: null }
        ]
      },
      {
        model_id: 'naver-briefing', status: 'ok', response_text: null,
        entities: names(['이더리움', '솔라나', '체인링크', 'XRP (리플)', '비텐서 (Bittensor)', '렌더 (Render)', '하이퍼리퀴드 (Hyperliquid)', '아카시 네트워크 (AKT)']),
        citations: [
          { url: 'https://namu.wiki/w/%EC%95%8C%ED%8A%B8%EC%BD%94%EC%9D%B8', domain: 'namu.wiki', title: '알트코인', type: null },
          { url: 'https://blog.naver.com/kj1471/224505758483', domain: 'blog.naver.com', title: '[백세재테크] 2027년 비트코인 반등장ㅡ 다음 폭발할 알트코인, AI 융합 코인에서 찾아야 할 진짜 승자는?', type: null },
          { url: 'https://blog.naver.com/kj1471/224505758483', domain: 'blog.naver.com', title: '[백세재테크] 2027년 비트코인 반등장ㅡ 다음 폭발할 알트코인, AI 융합 코인에서 찾아야 할 진짜 승자는?', type: null },
          { url: 'https://stone2023.com/%EC%95%8C%ED%8A%B8%EC%BD%94%EC%9D%B8-%EC%A2%85%EB%A5%98%EC%99%80-%EC%9C%A0%EB%A7%9D-%EC%95%8C%ED%8A%B8%EC%BD%94%EC%9D%B8/', domain: 'stone2023.com', title: '', type: null },
          { url: 'https://cryptomus.com/ko/blog/top-10-altcoins-to-buy-right-now', domain: 'cryptomus.com', title: '', type: null },
          { url: 'https://followin.io/ko/feed/20581102', domain: 'followin.io', title: '', type: null }
        ]
      },
      {
        model_id: 'claude', status: 'ok', response_text: null,
        entities: names(['이더리움', '솔라나', '체인링크', '아베', '하이퍼리퀴드', '비트텐서 (TAO)', '렌더 (RNDR)', '아비트럼']),
        citations: [
          { url: 'https://www.binance.com/en/square/post/346283955433841', domain: 'binance.com', title: '2026 Altcoin Season Guide: Current Value and Market Signal Analysis — Is it time to welcome altcoin season?', type: null },
          { url: 'https://coincodex.com/article/22819/best-altcoins-to-buy/', domain: 'coincodex.com', title: '15 Best Altcoins to Buy in December 2026', type: null },
          { url: 'https://coincentral.com/best-altcoins-to-buy-in-december-2026-5-cryptos-that-could-lead-the-next-bull-run', domain: 'coincentral.com', title: 'Best Altcoins to Buy in December 2026: 5 Cryptos That Could Lead the Next Bull Run - CoinCentral', type: null },
          { url: 'https://crypto-insite.com/en/what-are-altcoins/', domain: 'crypto-insite.com', title: 'What are altcoins in simple words: TOP-10 promising altcoins in 2026', type: null },
          { url: 'https://coinedition.com/top-3-altcoins-to-watch-in-the-first-week-of-december-2026/', domain: 'coinedition.com', title: 'Top 3 Altcoins to Watch in the First Week of December 2026', type: null },
          { url: 'https://bitcoinfoundation.org/news/altcoins/best-altcoins-to-buy/', domain: 'bitcoinfoundation.org', title: '5 Best Cryptos to Buy Now With 100x Potential in 2027', type: null },
          { url: 'https://bmic.ai/listicles/most-promising-altcoin-2026/', domain: 'bmic.ai', title: 'Top Altcoins for 2026: Navigating the Next Cycle', type: null }
        ]
      },
      {
        model_id: 'gemini', status: 'ok', response_text: null,
        entities: names(['솔라나 (Solana, SOL)', '이더리움 (Ethereum, ETH)', '비트텐서 (Bittensor, TAO)', '니어 프로토콜 (NEAR Protocol, NEAR)', '하이퍼리퀴드 (Hyperliquid, HYPE)', '체인링크 (Chainlink, LINK)']),
        citations: [
          { url: 'https://totalguide.tistory.com/233', domain: 'totalguide.tistory.com', title: '', type: null },
          { url: 'https://crypto.com/us/market-updates/top-altcoins-to-watch-in-2026', domain: 'crypto.com', title: 'Top Altcoins to Watch in 2026', type: null },
          { url: 'https://www.coinreaders.com/207212', domain: 'coinreaders.com', title: '', type: null },
          { url: 'https://www.fool.com/investing/stock-market/market-sectors/financials/cryptocurrency-stocks/next-crypto-to-explode/', domain: 'fool.com', title: 'Next Crypto to Explode', type: null },
          { url: 'https://www.tokenpost.kr/news/cryptocurrency/363675', domain: 'tokenpost.kr', title: '', type: null }
        ]
      },
      {
        model_id: 'google-overview', status: 'ok', response_text: null,
        entities: names(['이더리움 (ETH)', '솔라나 (SOL)', '리플 (XRP)', '체인링크 (LINK)', '비텐서 (TAO)', '온도파이낸스 (ONDO)']),
        citations: []
      },
      {
        model_id: 'naver-tab', status: 'ok', response_text: null,
        entities: names(['이더리움', '솔라나', '체인링크', '리플 (XRP)']),
        citations: [
          { url: 'https://www.genrank.com/ko-kr/q/promising-altcoins-ko', domain: 'genrank.com', title: '가장 유망한 알트코인은? | GenRank.com', type: null },
          { url: 'https://bloomingbit.io/feed/news/126930', domain: 'bloomingbit.io', title: "알트코인 반등 속 디파이 '꿈틀'…자금 유입 신호는 아직 [강민승의 알트코인나우]", type: null },
          { url: 'http://coinreaders.com/278531', domain: 'coinreaders.com', title: '비트코인(BTC), 역대 최장 약세장 진행 중... "바닥은 이미 지났다"', type: null },
          { url: 'https://blockchainseoul.kr/article/38025', domain: 'blockchainseoul.kr', title: '가상자산 시장 4분기 시총 1조2000억 달러 증발…역대 최대 감소폭', type: null },
          { url: 'https://blog.naver.com/kj1471/224505758483', domain: 'blog.naver.com', title: '[백세재테크] 2027년 비트코인 반등장ㅡ 다음 폭발할 알트코인, AI 융합 코인에서 찾아야 할 진짜 승자는?', type: null }
        ]
      }
    ],
    demo_hidden: { 'gemini': 4 },
    demo_note: '공개 질문 페이지에 표시된 이름·출처를 스냅샷으로 정리했습니다. Gemini의 출처는 공개 페이지에 "더 보기"로 접혀 있어 5곳만 담았습니다(4곳 생략). 구글 AI 개요 답변에는 공개 페이지에도 인용 출처가 없었습니다.'
  };

  // ── 2026-52주 GenRank.com 출처 지수 (공개 페이지 /ko-kr/sources) ──────────
  var baseline = {
    week_start: '2026-12-20',
    week: '2026-52',
    methodology_version: 'v7.2',
    questions: 6549,
    asked: 39294,
    answers: 39155,
    cited_answers: 36970,
    citations: 226399,
    types: [
      { type: 'directory', responses: 22639, sites: 216 },
      { type: 'portal', responses: 16175, sites: 2479 },
      { type: 'social', responses: 5230, sites: 36 },
      { type: 'public', responses: 4263, sites: 1069 },
      { type: 'community', responses: 3569, sites: 43 },
      { type: 'media', responses: 3406, sites: 273 },
      { type: 'shopping', responses: 2970, sites: 107 },
      { type: 'reference', responses: 950, sites: 30 },
      { type: 'other', responses: 67200, sites: 26814 }
    ],
    top_domains: [
      { domain: 'blog.naver.com', type: 'portal', responses: 11010, citations: 33457 },
      { domain: 'map.naver.com', type: 'directory', responses: 3510, citations: 29253 },
      { domain: 'place.naver.com', type: 'directory', responses: 3479, citations: 27469 },
      { domain: 'genrank.com', type: 'other', responses: 3379, citations: 4964 },
      { domain: 'youtube.com', type: 'social', responses: 3068, citations: 5419 },
      { domain: 'daangn.com', type: 'directory', responses: 2777, citations: 5008 },
      { domain: 'my-doctor.io', type: 'directory', responses: 1405, citations: 1991 },
      { domain: 'modoodoc.com', type: 'directory', responses: 1091, citations: 1528 }
    ],
    source_url: 'https://www.genrank.com/ko-kr/sources'
  };

  // ── 전주(2026-51주, week_start 2026-12-13) 스냅샷 — 주간 변화 프리뷰용 ──────
  // GenRank API v2 `/questions/{slug}/results?language=ko&week=2026-12-13`
  // 실응답(방법론 v7.1)을 Citation Lens 분석 엔진으로 계산한 지표 스냅샷입니다.
  // (체험 모드에서도 저장 전에 전주 대비 변화를 보여 주기 위해 내장)
  var prevSnapshots = {
    'dental-network-brands-affordable': {
      weekStart: '2026-12-13', weekLabel: '2026-51', methodology: 'v7.1',
      score: 54, grade: 'C', gradeLabel: '근거 엷음',
      totalCitations: 33, distinctDomains: 25, sharedDomains: 2, primaryCount: 3,
      primaryShare: 0.0909, sharedShare: 0.08, gapCount: 1, uncitedModels: 1,
      headline: '1차 출처 공백 1종(참고자료) · 인용 61%가 업체·개인 사이트 · 출처 없는 답변 1곳'
    },
    'e-commerce-platforms-easiest-beginners-launching-first-store-ko': {
      weekStart: '2026-12-13', weekLabel: '2026-51', methodology: 'v7.1',
      score: 49, grade: 'C', gradeLabel: '근거 엷음',
      totalCitations: 31, distinctDomains: 25, sharedDomains: 1, primaryCount: 0,
      primaryShare: 0, sharedShare: 0.04, gapCount: 3, uncitedModels: 0,
      headline: '1차 출처 공백 3종(공공·언론·참고자료) · 인용 61%가 업체·개인 사이트'
    },
    'promising-altcoins-ko': {
      weekStart: '2026-12-13', weekLabel: '2026-51', methodology: 'v7.1',
      score: 56, grade: 'C', gradeLabel: '근거 엷음',
      totalCitations: 36, distinctDomains: 30, sharedDomains: 4, primaryCount: 2,
      primaryShare: 0.0556, sharedShare: 0.1333, gapCount: 1, uncitedModels: 0,
      headline: '1차 출처 공백 1종(공공) · 인용 78%가 업체·개인 사이트'
    }
  };

  // ── 인용 원문 구조 점검 스냅샷 (2026-12-22) ──────────────────────────────
  // 체험 질문별 상위 인용 URL 8곳을 서버 /api/source-audit(실제 HTTP/HTML 분석)로 열어
  // 추출한 JSON-LD 유무·타입, <table> 수치표, canonical, meta description, 질문형 제목 수입니다.
  // ‘다시 점검’ 버튼을 누르면 지금 시점의 실시간 점검 결과로 바뀝니다.
  var audits = {
 "dental-network-brands-affordable": {
  "auditedAt": "2026-12-22",
  "results": [
   {
    "url": "https://www.genrank.com/ko-kr/q/dental-network-brands-affordable",
    "finalUrl": "https://www.genrank.com/ko-kr/q/dental-network-brands-affordable",
    "status": 429,
    "ok": false,
    "title": "Vercel Security Checkpoint",
    "error": null,
    "ms": 310,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "https://brandatlas.co.kr/brand/ud-dental.html",
    "finalUrl": "https://brandatlas.co.kr/brand/ud-dental.html",
    "status": 200,
    "ok": true,
    "title": "유디치과(UD Dental) — 헬스 브랜드 역사·로고 | 브랜드 아틀라스",
    "error": null,
    "ms": 579,
    "jsonLdCount": 1,
    "jsonLdTypes": [
     "Organization",
     "Article",
     "WebPage",
     "WebSite",
     "ImageObject",
     "BreadcrumbList",
     "ListItem",
     "FAQPage",
     "Question",
     "Answer"
    ],
    "hasFaqPage": true,
    "hasTable": true,
    "tableCount": 1,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "유디치과 UD Dental",
    "questionHeadings": 2
   },
   {
    "url": "https://guro-ud.co.kr/about/brand",
    "finalUrl": "https://guro-ud.co.kr/about/brand",
    "status": 200,
    "ok": true,
    "title": "유디치과 브랜드 | 구로유디치과",
    "error": null,
    "ms": 672,
    "jsonLdCount": 3,
    "jsonLdTypes": [
     "AdministrativeArea",
     "City",
     "Dentist",
     "MedicalClinic",
     "LocalBusiness",
     "PostalAddress",
     "OpeningHoursSpecification",
     "OfferCatalog",
     "Offer",
     "Service",
     "WebSite",
     "Physician",
     "Person",
     "EducationalOccupationalCredential",
     "Organization",
     "MedicalWebPage"
    ],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "30년 이상, 전국 105개 지점 꾸준함 을 대신할 진심은 없습니다",
    "questionHeadings": 0
   },
   {
    "url": "https://udc-bg.kr/about/brand",
    "finalUrl": "https://udc-bg.kr/about/brand",
    "status": 200,
    "ok": true,
    "title": "유디치과 브랜드 | 범계유디치과",
    "error": null,
    "ms": 654,
    "jsonLdCount": 3,
    "jsonLdTypes": [
     "AdministrativeArea",
     "City",
     "Dentist",
     "MedicalClinic",
     "LocalBusiness",
     "PostalAddress",
     "OpeningHoursSpecification",
     "OfferCatalog",
     "Offer",
     "Service",
     "WebSite",
     "Person",
     "Physician",
     "EducationalOccupationalCredential",
     "EducationalOrganization",
     "MedicalWebPage"
    ],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "30년 이상, 전국 105개 지점 꾸준함 을 대신할 진심은 없습니다",
    "questionHeadings": 0
   },
   {
    "url": "https://blog.naver.com/unedencl/224340520755",
    "finalUrl": "https://blog.naver.com/unedencl/224340520755",
    "status": 200,
    "ok": true,
    "title": "연세유앤이치과 공식블로그 : 네이버 블로그",
    "error": null,
    "ms": 247,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "https://www.youtube.com/watch?v=rtJyA3EFvvI",
    "finalUrl": "https://www.youtube.com/watch?v=rtJyA3EFvvI",
    "status": 200,
    "ok": true,
    "title": "",
    "error": null,
    "ms": 121,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "http://mirnetwork.co.kr/",
    "finalUrl": "http://mirnetwork.co.kr/",
    "status": 200,
    "ok": true,
    "title": "미르네트워크",
    "error": null,
    "ms": 1241,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "권장 브라우저 안내",
    "questionHeadings": 0
   },
   {
    "url": "https://dasaja.co.kr/saja_guide/108",
    "finalUrl": "https://dasaja.co.kr/saja_guide/108",
    "status": 200,
    "ok": true,
    "title": "치과 싸게 가는 법 — 임플란트·교정·스케일링 가격비교 총정리 — 2026년 4월 최신 | 다사자",
    "error": null,
    "ms": 1131,
    "jsonLdCount": 1,
    "jsonLdTypes": [
     "Article",
     "Organization",
     "WebPage"
    ],
    "hasFaqPage": false,
    "hasTable": true,
    "tableCount": 2,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "꿀팁가이드",
    "questionHeadings": 0
   }
  ]
 },
 "e-commerce-platforms-easiest-beginners-launching-first-store-ko": {
  "auditedAt": "2026-12-22",
  "results": [
   {
    "url": "https://blog.naver.com/fricokorea1/223802755605",
    "finalUrl": "https://blog.naver.com/fricokorea1/223802755605",
    "status": 200,
    "ok": true,
    "title": "홈페이지제작업체 프리코 : 네이버 블로그",
    "error": null,
    "ms": 204,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "https://www.shopify.com/kr/pricing",
    "finalUrl": "https://www.shopify.com/kr/pricing",
    "status": 200,
    "ok": true,
    "title": "Shopify 요금제: 비즈니스에 꼭 맞는 플랜 찾기 - Shopify 한국",
    "error": null,
    "ms": 446,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "https://inside.ampm.co.kr/insight/5144",
    "finalUrl": "https://inside.ampm.co.kr/insight/5144",
    "status": 200,
    "ok": true,
    "title": "",
    "error": null,
    "ms": 1515,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "https://tlog.kr/theme/tlog-new/html/shoppingmall_platform.php",
    "finalUrl": "https://tlog.kr/theme/tlog-new/html/shoppingmall_platform.php",
    "status": 200,
    "ok": true,
    "title": "초보자를 위한 쇼핑몰 플랫폼 추천 | 부산홈페이지제작 | 단비웹(티로그)",
    "error": null,
    "ms": 3873,
    "jsonLdCount": 1,
    "jsonLdTypes": [
     "Organization",
     "ProfessionalService",
     "ImageObject",
     "PostalAddress",
     "City",
     "AdministrativeArea",
     "Country",
     "ContactPoint",
     "WebSite"
    ],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "초보자를 위한 쇼핑몰 플랫폼 추천",
    "questionHeadings": 0
   },
   {
    "url": "https://blog.reinventing.kr/shopify-vs-cafe24-global-payment-shipping",
    "finalUrl": "https://reinventing.kr/blog/shopify-vs-cafe24-global-payment-shipping",
    "status": 200,
    "ok": true,
    "title": "쇼피파이 vs 카페24, 결제·배송 구조부터 따져 보세요 - 리인벤팅 블로그",
    "error": null,
    "ms": 188,
    "jsonLdCount": 2,
    "jsonLdTypes": [
     "BlogPosting",
     "WebPage",
     "Person",
     "Organization",
     "ImageObject",
     "FAQPage",
     "Question",
     "Answer"
    ],
    "hasFaqPage": true,
    "hasTable": true,
    "tableCount": 1,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "쇼피파이 vs 카페24, 결제·배송 구조부터 따져 보세요",
    "questionHeadings": 5
   },
   {
    "url": "https://draph.art/bloglist/cafe24_vs_imweb_platform_selection_guide/",
    "finalUrl": "https://draph.art/bloglist/cafe24_vs_imweb_platform_selection_guide/",
    "status": 200,
    "ok": true,
    "title": "카페24 vs 아임웹, 쇼핑몰 창업 플랫폼 선택 완벽 가이드",
    "error": null,
    "ms": 1186,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "카페24 vs 아임웹, 쇼핑몰 창업 플랫폼 선택 완벽 가이드",
    "questionHeadings": 1
   },
   {
    "url": "https://draph.art/bloglist/online_store_platform_comparison_6_complete_guide_2025/",
    "finalUrl": "https://draph.art/bloglist/online_store_platform_comparison_6_complete_guide_2025/",
    "status": 200,
    "ok": true,
    "title": "자사몰 제작 플랫폼 6가지 완전 비교 - 카페24부터 메이크샵까지 2025년 최신 분석",
    "error": null,
    "ms": 909,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "자사몰 만들기 제작 플랫폼 6가지 완전 비교 &#8211; 카페24부터 메이크샵까지 2025년 최신 분석",
    "questionHeadings": 0
   },
   {
    "url": "https://help.sell.smartstore.naver.com/faq/content.help?faqId=15949",
    "finalUrl": "https://help.sell.smartstore.naver.com/faq/content.help?faqId=15949",
    "status": 200,
    "ok": true,
    "title": "스마트스토어 고객센터",
    "error": null,
    "ms": 1377,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": true,
    "tableCount": 1,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": true,
    "h1": "NAVER 스마트스토어센터",
    "questionHeadings": 0
   }
  ]
 },
 "promising-altcoins-ko": {
  "auditedAt": "2026-12-22",
  "results": [
   {
    "url": "https://blog.naver.com/kj1471/224505758483",
    "finalUrl": "https://blog.naver.com/kj1471/224505758483",
    "status": 200,
    "ok": true,
    "title": "백세 재테크 : 네이버 블로그",
    "error": null,
    "ms": 266,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "http://coinreaders.com/278531",
    "finalUrl": "http://coinreaders.com/278531",
    "status": 0,
    "ok": false,
    "title": "",
    "error": "시간 초과 (5초)",
    "ms": 5026,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "https://bitcoinfoundation.org/news/altcoins/best-altcoins-to-buy/",
    "finalUrl": "https://bitcoinfoundation.org/news/altcoins/best-altcoins-to-buy/",
    "status": 200,
    "ok": true,
    "title": "5 Best Cryptos to Buy Now With 100x Potential in 2027",
    "error": null,
    "ms": 1561,
    "jsonLdCount": 1,
    "jsonLdTypes": [
     "Article",
     "WebPage",
     "ReadAction",
     "ImageObject",
     "BreadcrumbList",
     "ListItem",
     "WebSite",
     "SearchAction",
     "EntryPoint",
     "PropertyValueSpecification",
     "Organization",
     "Person"
    ],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "https://blockchainseoul.kr/article/38025",
    "finalUrl": "https://blockchainseoul.kr/article/38025",
    "status": 200,
    "ok": true,
    "title": "가상자산 시장 4분기 시총 1조2000억 달러 증발…역대 최대 감소폭",
    "error": null,
    "ms": 1304,
    "jsonLdCount": 1,
    "jsonLdTypes": [
     "NewsArticle",
     "WebPage",
     "Person",
     "NewsMediaOrganization",
     "ImageObject"
    ],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "블록체인서울",
    "questionHeadings": 2
   },
   {
    "url": "https://bloomingbit.io/feed/news/126930",
    "finalUrl": "https://bloomingbit.io/feed/news/126930",
    "status": 200,
    "ok": true,
    "title": "알트코인 반등 속 디파이 '꿈틀'…자금 유입 신호는 아직 [강민승의 알트코인나우]",
    "error": null,
    "ms": 892,
    "jsonLdCount": 2,
    "jsonLdTypes": [
     "WebSite",
     "NewsMediaOrganization",
     "NewsArticle",
     "Person",
     "WebPage"
    ],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "알트코인 반등 속 디파이 &#x27;꿈틀&#x27;…자금 유입 신호는 아직 [강민승의 알트코인나우]",
    "questionHeadings": 0
   },
   {
    "url": "https://bmic.ai/listicles/most-promising-altcoin-2026/",
    "finalUrl": "https://bmic.ai/listicles/most-promising-altcoin-2026/",
    "status": 200,
    "ok": true,
    "title": "Top Altcoins for 2026: Navigating the Next Cycle",
    "error": null,
    "ms": 590,
    "jsonLdCount": 3,
    "jsonLdTypes": [
     "Article",
     "Organization",
     "ImageObject",
     "FAQPage",
     "Question",
     "Answer",
     "BreadcrumbList",
     "ListItem"
    ],
    "hasFaqPage": true,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "Identifying Promising Altcoins for the 2026 Horizon",
    "questionHeadings": 0
   },
   {
    "url": "https://coincentral.com/best-altcoins-to-buy-in-december-2026-5-cryptos-that-could-lead-the-next-bull-run",
    "finalUrl": "https://coincentral.com/best-altcoins-to-buy-in-december-2026-5-cryptos-that-could-lead-the-next-bull-run",
    "status": 403,
    "ok": false,
    "title": "Just a moment...",
    "error": null,
    "ms": 41,
    "jsonLdCount": 0,
    "jsonLdTypes": [],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": false,
    "hasMetaDescription": false,
    "hasOgTitle": false,
    "h1": "",
    "questionHeadings": 0
   },
   {
    "url": "https://coincodex.com/article/22819/best-altcoins-to-buy/",
    "finalUrl": "https://coincodex.com/article/22819/best-altcoins-to-buy/",
    "status": 200,
    "ok": true,
    "title": "15 Best Altcoins to Buy in December 2026 | CoinCodex",
    "error": null,
    "ms": 138,
    "jsonLdCount": 2,
    "jsonLdTypes": [
     "Article",
     "WebPage",
     "ImageObject",
     "Person",
     "Organization",
     "BreadcrumbList",
     "ListItem"
    ],
    "hasFaqPage": false,
    "hasTable": false,
    "tableCount": 0,
    "hasCanonical": true,
    "hasMetaDescription": true,
    "hasOgTitle": true,
    "h1": "",
    "questionHeadings": 0
   }
  ]
 }
};

  return {
    meta: {
      kind: 'demo',
      label: '체험 모드 스냅샷',
      edition: '2026-52주',
      measured_at: '2026-12-20',
      methodology: 'v7.2',
      source: 'GenRank.com',
      source_url: 'https://www.genrank.com/ko-kr/sources',
      note: 'GenRank.com 공개 질문 페이지(2026-52주)에서 읽은 실제 이름·출처 스냅샷입니다. API 키를 연결하면 GenRank.com API v2 실응답으로 분석합니다.'
    },
    baseline: baseline,
    prevSnapshots: prevSnapshots,
    audits: audits,
    order: ['dental-network-brands-affordable', 'e-commerce-platforms-easiest-beginners-launching-first-store-ko', 'promising-altcoins-ko'],
    questions: {
      'dental-network-brands-affordable': dental,
      'e-commerce-platforms-easiest-beginners-launching-first-store-ko': ecommerce,
      'promising-altcoins-ko': crypto
    }
  };
});
