/*
 * 협찬 빼고 보세요 — 실측 스크리닝 스냅샷 데이터 (v1.6)
 * ------------------------------------------------------------------
 * 강조: GenRank.com API v2 실응답(/questions/{slug}/results, 측정 주 2026-12-20 · 2026-52주 · 방법론 v7.2)과
 *       상위 인용 원문 8곳의 실제 HTTP 열람 실측입니다. 숫자는 지어내지 않았습니다.
 * 스크리닝: 2026-12-23 · 소비자 구매 직결 카테고리 후보 32회 실측(중복 포함) → 질문 3개 선택.
 * 선택 기준: HTTP 200 + 본문 500자 이상 열람 5/8(62.5%) 이상 · 협찬·제휴 표기 2곳 이상 · 서로 다른 카테고리 1개씩
 * 합계: 열어 본 원문 23/24곳 판독 · 협찬·제휴 표기 10곳(43.5%) · 연도 확인 22곳 중 2년 넘은 글 6곳(27.3%) · 질문당 깨끗한 원문 평균 4.3곳 · 플랜 B(false)
 * 원문: https://www.genrank.com/ko-kr/q/{slug} · 주간 출처 지수: https://www.genrank.com/ko-kr/sources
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
  var baseline = {
  "week_start": "2026-12-20",
  "week": "2026-52",
  "methodology_version": "v7.2",
  "questions": 6549,
  "asked": 39294,
  "answers": 39155,
  "cited_answers": 36970,
  "citations": 226399,
  "types": [
    {
      "type": "directory",
      "responses": 22639,
      "sites": 216
    },
    {
      "type": "portal",
      "responses": 16175,
      "sites": 2479
    },
    {
      "type": "social",
      "responses": 5230,
      "sites": 36
    },
    {
      "type": "public",
      "responses": 4263,
      "sites": 1069
    },
    {
      "type": "community",
      "responses": 3569,
      "sites": 43
    },
    {
      "type": "media",
      "responses": 3406,
      "sites": 273
    },
    {
      "type": "shopping",
      "responses": 2970,
      "sites": 107
    },
    {
      "type": "reference",
      "responses": 950,
      "sites": 30
    },
    {
      "type": "other",
      "responses": 67200,
      "sites": 26814
    }
  ],
  "top_domains": [
    {
      "domain": "blog.naver.com",
      "type": "portal",
      "responses": 11010,
      "citations": 33457
    },
    {
      "domain": "map.naver.com",
      "type": "directory",
      "responses": 3510,
      "citations": 29253
    },
    {
      "domain": "place.naver.com",
      "type": "directory",
      "responses": 3479,
      "citations": 27469
    },
    {
      "domain": "genrank.com",
      "type": "other",
      "responses": 3379,
      "citations": 4964
    },
    {
      "domain": "youtube.com",
      "type": "social",
      "responses": 3068,
      "citations": 5419
    },
    {
      "domain": "daangn.com",
      "type": "directory",
      "responses": 2777,
      "citations": 5008
    },
    {
      "domain": "my-doctor.io",
      "type": "directory",
      "responses": 1405,
      "citations": 1991
    },
    {
      "domain": "modoodoc.com",
      "type": "directory",
      "responses": 1091,
      "citations": 1528
    }
  ],
  "source_url": "https://www.genrank.com/ko-kr/sources"
};
  var prevSnapshots = {
  "health-vitamins-best-multivitamin-2": {
    "weekStart": "2026-12-13",
    "weekLabel": "2026-51",
    "score": 56,
    "grade": "C",
    "gradeLabel": "근거 엷음",
    "totalCitations": 31,
    "distinctDomains": 20,
    "sharedDomains": 3,
    "primaryCount": 2,
    "primaryShare": 0.06451612903225806,
    "sharedShare": 0.15,
    "gapCount": 1,
    "uncitedModels": 0,
    "headline": "1차 출처 공백 1종(참고자료) · 인용 29%가 포털·블로그",
    "methodology": "v7.1"
  },
  "home-appliances-small-transactional-air-fryer": {
    "weekStart": "2026-12-13",
    "weekLabel": "2026-51",
    "score": 56,
    "grade": "C",
    "gradeLabel": "근거 엷음",
    "totalCitations": 31,
    "distinctDomains": 19,
    "sharedDomains": 3,
    "primaryCount": 2,
    "primaryShare": 0.06451612903225806,
    "sharedShare": 0.15789473684210525,
    "gapCount": 2,
    "uncitedModels": 0,
    "headline": "1차 출처 공백 2종(공공·참고자료) · 인용 45%가 업체·개인 사이트",
    "methodology": "v7.1"
  },
  "beauty-masks-best-general-2": {
    "weekStart": "2026-12-13",
    "weekLabel": "2026-51",
    "score": 52,
    "grade": "C",
    "gradeLabel": "근거 엷음",
    "totalCitations": 30,
    "distinctDomains": 14,
    "sharedDomains": 3,
    "primaryCount": 0,
    "primaryShare": 0,
    "sharedShare": 0.21428571428571427,
    "gapCount": 3,
    "uncitedModels": 0,
    "headline": "1차 출처 공백 3종(공공·언론·참고자료) · 인용 23%가 리뷰·중개",
    "methodology": "v7.1"
  }
};
  var audits = {
  "health-vitamins-best-multivitamin-2": {
    "auditedAt": "2026-12-23T05:40:00.000Z",
    "source": "genrank-api-v2-screen",
    "results": [
      {
        "url": "https://blog.naver.com/howtopath/224505838789",
        "finalUrl": "https://m.blog.naver.com/howtopath/224505838789",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "종합 비타민 추천, 유명 브랜드고 싸서 샀는데 몸이 먼저 반응하네요 : 네이버 블로그",
        "error": null,
        "ms": 325,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 3505,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2026,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "종합 비타민 추천, 유명 브랜드고 싸서 샀는데 몸이 먼저 반응하네요 : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 하우투의 생활 솔루션 검색 MY메뉴 열기 일상 정보 종합 비타민 추천, 유명 브랜드고 싸서 샀는데 몸이 먼저 반응하네요 하우투 2026. 12. 7. 6:00 이웃추가 본문 기타 기능 ​ 영양제 종류가 너무 많아서 뭘 골라야 할지 막막하고, 비싼 돈 주고 샀다가 효과 없으면 어쩌나 고민되실 거예요. ​ 저도 한참 고민하다가 핵심 성분 함량과 가성비가 좋은 고려은단 멀티비타민을 선택했는데, 느낌상인지 먹은 지 하루 만에 점심 식사 후 쏟아지던 졸음이 한결 줄어들더라고요. ​ 이번 글에서는 가성비 좋은 종합 비타민 선택 기준부터 실제 복용 시 체감되는 변화와 올바른 구매 팁까지 알기 쉽게 정리해 드릴게요. ​ 📌 목차 1. 가성비 종합 비타민 선택 기준 2. 나이와 성별에 맞춘 라인업 구성 3. 한국인 식습관 맞춤 23종 영양 설계 4. 원료 품질과 4중 검증 시스템 5. 실제 정제 크기와 목 넘김 체감 후기 6. 라인업별 핵심 강화 성분 차이 비교 7. 묶음 할인 가성비와 정품 확인 팁 8. 자주 묻는 질문 FAQ ​ 1. 가성비 종합 비타민 선택 기준 ​ 제품을 고를 때는 단순히 가격만 보지 말고 비타민 B군과 미네랄이 일일 영양성분 기준치 대비 충분히 들어있는지 확인해야 해요. ​ 유명 브랜드 제품도 묶음 구성이나 공식 판매처 할인 혜택을 활용하면 한 달 기준 약 1만 원꼴의 합리적인 비용으로 꾸준히 챙길 수 있거든요. ​ 여기에 알약 크기가 목 넘김에 무리가 없는지, 습기를 막아주는 개별 PTP 포장으로 되어 있는지 살펴보면 끝까지 편하게 섭취할 수 있어요. ​ 2. 나이와 성별에 맞춘 라인업 구성 고려은단 멀티비타민 올인원은 20~50대 남성을 위한 맨, 여성을 위한 우먼, 그리고 60세 이상을 위한 맨 60+와 우먼 60+까지 총 4가지로 나뉘어 있어요. ​ 같은 종합 비타민이라도 연령대와 성별에 따라 부족하기 쉬운 영양소와 에너지 소모량이 다르기 때문에 내 몸에 딱 맞는 구성을 고르는 게 유리해요. ​ 가족 구성원의 나이와 성별에 맞춰 두 가지 옵션을 골라 교차로 구매할 수 있어서 온 가족 영양제를 한 번에 챙기기도 훨씬 수월하더라고요. ​ 3. 한국인 식습관 맞춤 23종 영양 설계 서구권 기준의 수입 영양제는 한국인의 식습관과 체형에 맞지 않아 일부 성분이 과하거나 꼭 필요한 영양소가 빠진 경우가 생각보다 많아요. ​ 이 제품은 한국영양학회 자문을 통해 한국인의 영양소 섭취량을 분석하고, 하루 한 알로 23가지 비타민과 미네랄을 균형 있게 채우도록 설계되었어요. ​ 탄수화물 섭취가 많은 식습관을 고려해 에너지 대사를 돕는 비타민 B군을 강화하고, 한국인에게 부족하기 쉬운 비타민 D와 아연, 셀레늄까지 꼼꼼하게 담았답니다. ​ 4. 원료 품질과 4중 검증 시스템 ​ 매일 몸속에 들어가는 건강기능식품인 만큼 원료가 어디서 왔는지, 제조 과정은 안전한지 따져보는 것도 정말 중요하잖아요. ​ 고려은단 멀티비타민 올인원은 세계적인 비타민 원료사인 DSM사의 100% 프리미엄 원료만을 사용해 품질에 대한 신뢰도를 높였어요. ​ 원료 입고부터 반제품, 완제품, 유통 단계까지 총 4중 품질 검증 시스템을 거치기 때문에 가족이 함께 먹기에도 안심이 돼요. ​ 5. 실제 정제 크기와 목 넘김 체감 후기 ​ 솔직히 제가 알약을 잘 못 삼키는 편이고 정제 크기도 꽤 큰 편이라 처음엔 살짝 긴장했는데, 하루에 딱 한 알만 먹으면 되니까 충분한 물과 함께 충분히 먹을 만하더라고요. ​ 수입산 고함량 비타민 특유의 역한 냄새나 비린 향이 거의 올라오지 않아서 매일 부담 없이 꺼내 먹기 좋았어요. ​ 여러 번 나눠 먹을 필요 없이 딱 한 알로 23가지 영양소를 끝낼 수 있으니 바쁜 출근길에도 빼먹지 않고 꾸준히 유지하기가 한결 수월했답니다. ​ 6. 라인업별 핵심 강화 성분 차이 비교 20~50대용 맨 제품은 활력과 에너지 생성에 초점을 맞춰 비타민 B군과 아연 비중을 높였고, 우먼 제품은 혈액 생성과 항산화를"
      },
      {
        "url": "https://blog.naver.com/marodaing/224515570955",
        "finalUrl": "https://m.blog.naver.com/marodaing/224515570955",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "부모님 연말선물 신제품 멀티비타민 센트룸 실버 맨/우먼 플러스+ 추천해요! : 네이버 블로그",
        "error": null,
        "ms": 335,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": true,
        "tableCount": 1,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 4085,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "공정위 문구 · 소정의 원고료",
            "match": "소정의 원고료",
            "snippet": "…가 본문 기타 기능 본 포스팅은 센트룸으로부터 제품과 소정의 원고료를 지원받아 작성한 포스팅입니다. ​ ​ ​ 찬 바람이…"
          }
        ],
        "sponsorLabels": [
          "공정위 문구 · 소정의 원고료"
        ],
        "sponsorSnippet": "…가 본문 기타 기능 본 포스팅은 센트룸으로부터 제품과 소정의 원고료를 지원받아 작성한 포스팅입니다. ​ ​ ​ 찬 바람이…",
        "year": 2026,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "부모님 연말선물 신제품 멀티비타민 센트룸 실버 맨/우먼 플러스+ 추천해요! : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 마로 MARO 검색 MY메뉴 열기 건 강 부모님 연말선물 신제품 멀티비타민 센트룸 실버 맨/우먼 플러스+ 추천해요! 마로 2026. 12. 14. 14:08 이웃추가 본문 기타 기능 본 포스팅은 센트룸으로부터 제품과 소정의 원고료를 지원받아 작성한 포스팅입니다. ​ ​ ​ 찬 바람이 부쩍 매서워지면서 어느덧 연말이 성큼 다가왔네요. ​ 날씨가 추워지고 달력이 마지막 장에 가까워질수록 가장 먼저 떠오르는 분들은 역시 부모님인 것 같아요. ​ 얼마 전 주말에 본가에 다녀왔는데 예전보다 식사량이 줄어드신 모습에 마음이 쓰이더라고요. ​ 외출이나 집안일이 겹치는 날에는 식사 시간까지 불규칙해지니 일상에서 필요한 영양소를 골고루 챙기고 계실지 걱정이 커졌죠. ​ 나이가 들수록 몸에서 필요로 하는 영양소의 종류와 비율도 예전과 달라진다고 하잖아요. ​ 매일 세 끼 식단으로 모든 비타민과 미네랄을 빠짐없이 채우기란 생각보다 쉽지 않기에, 하루 1알로 간편하게 기초 영양을 챙길 수 있는 실버 세대용 멀티비타민을 꼼꼼히 알아봤어요. ​ ​ ​ ​ 마침 평소에도 신뢰하던 브랜드 센트룸에서 신제품 센트룸 플러스+를 새롭게 선보였다는 반가운 소식을 듣게 되었답니다. ​ 연령과 성별에 맞춰 고를 수 있도록 구성되어 있어서 아버지와 어머니께 센트룸 실버 맨 플러스+와 센트룸 실버 우먼 플러스+를 각각 준비해 드렸어요. ​ ​ ​ ​ 멀티비타민 이야기를 꺼내면 누구나 한 번쯤 떠올리는 브랜드가 바로 센트룸이죠. ​ 30년 연속 세계 판매 1위*이자 국내 판매 1위** 자리를 지켜온 멀티비타민 브랜드로, 1978년부터 40년 넘게 영양을 연구해 온 깊은 노하우를 갖추고 있어요. ​ 이번에는 건강하고 에너지 넘치는 이미지의 덱스 님을 새로운 모델로 발탁하며 활력과 항산화에 집중한 센트룸 플러스+ 신제품을 출시했더라고요. ​ *니콜라스홀 Global CHC database, DB6 멀티 비타민 기준, 1996~2025 **월드패널 바이 뉴머레이터(2024/06/17~2025/06/15) 국내 종합비타민 전체시장 내 구매액 점유율 기준 ​ ​ 액티브 시니어 세대를 위한 실버 맨 플러스+와 실버 우먼 플러스+로 나뉘어 있어요. 성별과 연령별로 달라지는 영양 요구 사항은 물론이고 한국인의 특성까지 고려해 영양 성분을 엄선하고 배합한 대한민국 성인남녀 맞춤형 멀티비타민으로 무척 든든하게 느껴졌답니다. ​ ​ ​ ​ 비타민 B군은 비타민 B1, B2, B6, B12, 나이아신, 판토텐산, 비오틴, 엽산까지 총 8종을 묶어 부르는 영양소로, 탄수화물과 단백질, 지방 같은 영양소의 다양한 대사 활동에 관여해서 에너지를 생성하고 이용하는 데 꼭 필요한 역할을 해요. ​ 체내에 축적되지 않고 배출되어서 매일 꾸준히 보충해 주는 습관이 정말 중요한 성분인데 센트룸 실버 맨/우먼 플러스+에는 고함량* 비타민B군이 함유되어 있어서 더 좋았어요. ​ *1일 영양성분 기준치 대비 ​ ​ ​ ​ 그리고 우리 몸이 일상에서 에너지를 만들어 내는 과정에서는 자연스럽게 활성산소가 생기게 되는데요. 활성산소가 과도하게 늘어나면 세포에 산화적 손상을 줄 수 있다고 해요. ​ 이때 활성산소로부터 세포를 보호해 건강한 신체 기능을 유지하도록 돕는 작용이에요. 이때 중요한 역할을 하는 셀레늄, 비타민 C 같은 항산화 영양소를 센트룸 실버 맨/우먼 플러스+로 채울 수 있답니다. 센트룸 실버 맨/우먼 플러스+는 셀레늄을 강화 2 해 항산화를 플러스한 제품이에요! ​ 2. 셀레늄 강화: 센트룸 실버 맨/우먼 대비 ​ ​ ​ ​ 먼저 아버지께 전해 드린 센트룸 실버 맨 플러스+부터 자세히 살펴볼게요. 깔끔한 블루 포인트가 들어간 패키지 덕분에 한눈에 잘 보이더라구요. ​ 센트룸 실버 맨 플러스+는 액티브 시니어 남성의 건강 관리를 고려해 배합된 올인원 멀티비타민이랍니다. 마그네슘, 철, 구리, 셀레늄, 망간 등 핵심 미네랄 5종의 함량을 강 화*한 점이 돋보여요. ​"
      },
      {
        "url": "https://blog.naver.com/PostView.naver?blogId=eunchoda&logNo=223495151555",
        "finalUrl": "https://m.blog.naver.com/MobileErrorView.naver?errorType=displayMessage&msg=%EC%A0%91%EA%B7%BC%ED%95%98%EA%B3%A0%EC%9E%90%ED%95%98%EB%8A%94+%EB%B8%94%EB%A1%9C%EA%B7%B8+%EC%95%84%EC%9D%B4%EB%94%94%EA%B0%80+%EC%97%86%EC%8A%B5%EB%8B%88%EB%8B%A4.++%EC%A0%91%EA%B7%BC%ED%95%98%EA%B3%A0%EC%9E%90%ED%95%98%EB%8A%94+%EB%B8%94%EB%A1%9C%EA%B7%B8+%EC%95%84%EC%9D%B4%EB%94%94%EB%A5%BC+%EC%9E%85%EB%A0%A5%ED%95%B4%EC%A3%BC%EC%8B%9C%EA%B8%B0+%EB%B0%94%EB%9E%8D%EB%8B%88%EB%8B%A4.&pushNavigation=false",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "",
        "error": null,
        "ms": 288,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "",
        "questionHeadings": 0,
        "textLength": 0,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": null,
        "yearSource": null,
        "isIframeShell": true,
        "textSample": ""
      },
      {
        "url": "https://blog.naver.com/psc813/223227638247",
        "finalUrl": "https://m.blog.naver.com/psc813/223227638247",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "종합멀티비타민 추천 순위 4가지 | 천연 | 20대 | 어린이 | 청소년 | 남자 | 효과 효능 | 쏜리서치 | 센트룸 얼라이브 | 종근당 | gnm : 네이버 블로그",
        "error": null,
        "ms": 362,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 3274,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2023,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "종합멀티비타민 추천 순위 4가지 | 천연 | 20대 | 어린이 | 청소년 | 남자 | 효과 효능 | 쏜리서치 | 센트룸 얼라이브 | 종근당 | gnm : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 금융경제연구소 검색 MY메뉴 열기 금융 종합멀티비타민 추천 순위 4가지 | 천연 | 20대 | 어린이 | 청소년 | 남자 | 효과 효능 | 쏜리서치 | 센트룸 얼라이브 | 종근당 | gnm 금경연 2023. 10. 4. 10:30 이웃추가 본문 기타 기능 #종합멀티비타민추천순위 #종합멀티비타민천연 #종합멀티비타민추천 ​ 종합멀티비타민 추천 순위 4가지 | 천연 | 추천 | 20대 | 어린이 | 청소년 | 남자 | 효과 효능 | 쏜리서치 | 센트룸 얼라이브 | 종근당 | gnm에 대해서 알아보도록 하겠습니다. ​ 요즘, 돈보다 건강이라는 분들이 많습니다. 건강을 잃으면 모든 것을 잃은 것과 같은데요. 어릴 때는 몰랐지만 나이가 들면 들 수록 영양제를 먹은 날과 안 먹은 날의 차이가 느껴지기도 해서 안챙겨먹으면 은근 찝찝한 기분이 들기도 합니다. ​ 과하지 않는 선에서 건강비타민은 챙겨먹는 것이 좋은데요. 하나하나 따지기 어렵다면 종합멀티비타민이라도 챙겨드시길 권해드립니다. 🔻종합멀티비타민 정보 확인하기🔻 ​ 종합멀티비타민 추천 순위 4가지 | 천연 | 추천 | 20대 | 어린이 | 청소년 | 남자 | 효과 효능 | 쏜리서치 | 센트룸 얼라이브 | 종근당 | gnm - 모바일뉴스 종합멀티비타민 추천 순위 4가지 | 천연 | 추천 | 20대 | 어린이 | 청소년 | 남자 | 효과 효능 | 쏜리서치 | 센트룸 얼라이브 | 종근당 | gnm에 대해서 알아보도록 하겠습니다. jejunettv.kr 종합멀티비타민 추천 순위 4가지 ​ 오늘은 20대, 어린이, 남자 및 여성 분들 등 세대별, 성별 별로 추천할 수 있는 종합멀티비타민 추천 순위를 가지고 왔습니다. ​ ​ 개인의 취향 차이는 있겠지만, 비타민은 전 생애에 걸쳐서 꾸준히 잘 챙겨 먹는것이 좋은데요. 옛날보다 확실히 음식 식재료의 질이 좋아졌기 때문에, 이 식재료에서 얻을 수 있는 영양소도 많지만 100% 온전하게 채우기는 어렵다고 합니다. ​ 따라서 종합멀티비타민을 통해 하루 권장량을 채우고, 나머지는 음식물 섭취로 채워주시는 게 좋을 것 같습니다. ​ 1.천연종합비타민 메가푸드 원데일리 종합비타민 천연종합 비타민은 체내 흡수율이 좋다고 합니다. 다만, 천연에서 가져온 만큼 함량이 적을 수도 있기 때문에 함량을 잘 확인하시고 섭취하는 것이 좋습니다. ​ 2. 20대 남자 종합멀티비타민 라이프 익스텐션 투 퍼 데이 비타민 이 제품은 비타민b12가 300mcg들어있는 제품이며, 엽산 함량이 높습니다. 또한 아르기닌이 포함되어 있는 비타민으로 20대 남성들에게 인기있는 비타민입니다. ​ 3. 어린이 종합비타민 gnm 어린이 종합비타민 구미젤리 센트롬 멀티구미 젤리 비타민 ​ 4. 청소년 종합비타민 종근당 데일리베스트 종합비타민 닥터피플 센탁스멀티 비타민 ​ 🔻종합멀티비타민 정보🔻 쏜리서치 종합비타민 ​ 종합멀티비타민 추천 순위 중에서도 쏜리서치 종합비타민은 비타민계의 고급형 비타민으로 알려져 있습니다. 미국 영양제 브랜드 중 최상위 등급으로 취급되고 있으며, ‘기존의 한계를 뛰어넘는다’라는 슬로건을 내세워 최신 트렌드에 맞는 성분 배합을 한다고 알려져 있습니다. ​ 특히 멀티비타민제인 Basic Nutrients 2/Day(투퍼데이)는 타사에 비해 고급형에 속한다는 평이 많습니다. 품질 및 성분, 흡수도 잘 되어서 그 인기가 상당한데요. ​ 한국에서는 구매할 수 없기 때문에 해외직구를 통해서 구매가 가능합니다. 저렴하게 구매하기 위해서 우리나라 사람들은 최대 6병 정도를 구매해서 관세를 내지 않고 직구하시는 것으로 보입니다. ​ 섭취방법 1일 1회 2캡슐 물과 함께 섭취 ​ 특징 글루텐 프리 ​ 성분 비타민A, 베타카로틴, 비타민C, D, K 1/2, 비타민B1, 2, 3, 6, 12, 엽산, 비오틴, 판토텐산, 요오드, 마그네슘, 아연, 셀레늄, 구리, 망간, 크"
      },
      {
        "url": "https://dailycomein.com/%EC%98%81%EC%96%91%EC%A0%9C-3/",
        "finalUrl": "https://dailycomein.com/%EC%98%81%EC%96%91%EC%A0%9C-3/",
        "domain": "dailycomein.com",
        "status": 200,
        "ok": true,
        "title": "영양제 가성비 BEST 5 가격대별 추천 마이폰생활연구소",
        "error": null,
        "ms": 308,
        "jsonLdCount": 1,
        "jsonLdTypes": [
          "Person",
          "Organization",
          "ImageObject",
          "WebSite",
          "BreadcrumbList",
          "ListItem",
          "WebPage",
          "BlogPosting"
        ],
        "hasFaqPage": false,
        "hasArticle": true,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": true,
        "canonical": "https://dailycomein.com/%ec%98%81%ec%96%91%ec%a0%9c-3/",
        "hasMetaDescription": true,
        "metaDescriptionLength": 48,
        "hasOgTitle": true,
        "h1": "",
        "questionHeadings": 0,
        "textLength": 10465,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2026,
        "yearSource": "published_time",
        "isIframeShell": false,
        "textSample": "영양제 가성비 BEST 5 가격대별 추천 &ndash; 마이폰생활연구소 :root{--wp--preset--aspect-ratio--square: 1;--wp--preset--aspect-ratio--4-3: 4/3;--wp--preset--aspect-ratio--3-4: 3/4;--wp--preset--aspect-ratio--3-2: 3/2;--wp--preset--aspect-ratio--2-3: 2/3;--wp--preset--aspect-ratio--16-9: 16/9;--wp--preset--aspect-ratio--9-16: 9/16;--wp--preset--color--black: #000000;--wp--preset--color--cyan-bluish-gray: #abb8c3;--wp--preset--color--white: #ffffff;--wp--preset--color--pale-pink: #f78da7;--wp--preset--color--vivid-red: #cf2e2e;--wp--preset--color--luminous-vivid-orange: #ff6900;--wp--preset--color--luminous-vivid-amber: #fcb900;--wp--preset--color--light-green-cyan: #7bdcb5;--wp--preset--color--vivid-green-cyan: #00d084;--wp--preset--color--pale-cyan-blue: #8ed1fc;--wp--preset--color--vivid-cyan-blue: #0693e3;--wp--preset--color--vivid-purple: #9b51e0;--wp--preset--color--theme-palette-1: var(--global-palette1);--wp--preset--color--theme-palette-2: var(--global-palette2);--wp--preset--color--theme-palette-3: var(--global-palette3);--wp--preset--color--theme-palette-4: var(--global-palette4);--wp--preset--color--theme-palette-5: var(--global-palette5);--wp--preset--color--theme-palette-6: var(--global-palette6);--wp--preset--color--theme-palette-7: var(--global-palette7);--wp--preset--color--theme-palette-8: var(--global-palette8);--wp--preset--color--theme-palette-9: var(--global-palette9);--wp--preset--color--theme-palette-10: var(--global-palette10);--wp--preset--color--theme-palette-11: var(--global-palette11);--wp--preset--color--theme-palette-12: var(--global-palette12);--wp--preset--color--theme-palette-13: var(--global-palette13);--wp--preset--color--theme-palette-14: var(--global-palette14);--wp--preset--color--theme-palette-15: var(--global-palette15);--wp--preset--gradient--vivid-cyan-blue-to-vivid-purple: linear-gradient(135deg,rgb(6,147,227) 0%,rgb(155,81,224) 100%);--wp--preset--gradient--light-green-cyan-to-vivid-green-cyan: linear-gradient(135deg,rgb(122,220,180) 0%,rgb(0,20"
      },
      {
        "url": "https://harunechoice.com/%EC%A2%85%ED%95%A9%EB%B9%84%ED%83%80%EB%AF%BC-%EC%B6%94%EC%B2%9C-3%EC%A2%85-%EB%B9%84%EA%B5%90/",
        "finalUrl": "https://harunechoice.com/%EC%A2%85%ED%95%A9%EB%B9%84%ED%83%80%EB%AF%BC-%EC%B6%94%EC%B2%9C-3%EC%A2%85-%EB%B9%84%EA%B5%90/",
        "domain": "harunechoice.com",
        "status": 200,
        "ok": true,
        "title": "2026 약사 종합비타민 추천 BEST 3 — 고려은단·닥터체크·일동제약 마이니 완전 비교 - 하루네초이스",
        "error": null,
        "ms": 1365,
        "jsonLdCount": 1,
        "jsonLdTypes": [
          "Person",
          "Organization",
          "WebSite",
          "ImageObject",
          "WebPage",
          "BlogPosting"
        ],
        "hasFaqPage": false,
        "hasArticle": true,
        "hasTable": true,
        "tableCount": 3,
        "hasCanonical": true,
        "canonical": "https://harunechoice.com/%ec%a2%85%ed%95%a9%eb%b9%84%ed%83%80%eb%af%bc-%ec%b6%94%ec%b2%9c-3%ec%a2%85-%eb%b9%84%ea%b5%90/",
        "hasMetaDescription": true,
        "metaDescriptionLength": 184,
        "hasOgTitle": true,
        "h1": "2026 약사 종합비타민 추천 BEST 3 — 고려은단·닥터체크·일동제약 마이니 완전 비교",
        "questionHeadings": 0,
        "textLength": 9340,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "제휴·파트너스 활동 문구",
            "match": "제휴 마케팅",
            "snippet": "…천한 제품을 나란히 놓고 비교해 봤습니다. 이 글에는 제휴 마케팅 링크가 포함될 수 있지만, 제품 선정과 성분 설명은…"
          },
          {
            "kind": "affiliate",
            "label": "쿠팡·파트너스 제휴 링크",
            "match": "제휴 링크",
            "snippet": "…https://link.coupang.com/a/fnR37CJVtJ…"
          }
        ],
        "sponsorLabels": [
          "제휴·파트너스 활동 문구",
          "쿠팡·파트너스 제휴 링크"
        ],
        "sponsorSnippet": "…천한 제품을 나란히 놓고 비교해 봤습니다. 이 글에는 제휴 마케팅 링크가 포함될 수 있지만, 제품 선정과 성분 설명은…",
        "year": 2026,
        "yearSource": "published_time",
        "isIframeShell": false,
        "textSample": "2026 약사 종합비타민 추천 BEST 3 — 고려은단·닥터체크·일동제약 마이니 완전 비교 - 하루네초이스 내용으로 바로가기 하루네초이스 메뉴 Sample Page 2026 약사 종합비타민 추천 BEST 3 — 고려은단·닥터체크·일동제약 마이니 완전 비교 작성일자 2026년 07월 14일 2026년 07월 14일 글쓴이 하루네초이스 🚨 &#8220;커피는 세 잔인데, 밥은 한 끼 반…&#8221; 어디서 많이 들어본 얘기죠? 아침엔 아메리카노로 시동 걸고, 오후엔 졸음을 쫓으려 또 한 잔. 정신없이 하루를 보내다 보면 몸속 영양소는 통장 잔고처럼 슬쩍슬쩍 비어갑니다. 비타민 C 따로, 비타민 D 따로, 마그네슘 따로 챙기는 것도 일이라서, 결국 많은 분들이 찾는 답이 종합비타민 하나로 &#8220;퉁&#8221; 치는 방법입니다. 오늘은 그 선택을 도와드리기 위해 실제로 성분과 품질을 따져봤을 때 쓸 만한 국산 종합비타민 추천 3종만 딱 골라서 비교해 드리겠습니다. 마트든 약국이든 쿠팡이든 종합비타민 코너에 서면 선택지가 너무 많아서 오히려 머리가 지끈거립니다. 그래서 이번 글에서는 광고 문구는 다 걷어내고, 실제 성분표와 가격 데이터를 기준으로 세 제품 — 고려은단 종합비타민, 닥터체크 투퍼데이 액티브 멀티비타민, 일동제약 마이니 활력 멀티비타민(맨/우먼) — 을 유튜브 구독자 200만명 약들약 고약사님이 추천한 제품을 나란히 놓고 비교해 봤습니다. 이 글에는 제휴 마케팅 링크가 포함될 수 있지만, 제품 선정과 성분 설명은 공개된 정보와 확인 가능한 데이터를 기준으로 최대한 객관적으로 작성했다는 점을 먼저 말씀드립니다. 📋 종합비타민 고를 때 꼭 봐야 할 5가지 포장에 적힌 &#8220;프리미엄&#8221;, &#8220;액티브&#8221;, &#8220;골드&#8221; 같은 수식어보다 중요한 건 아래 다섯 가지입니다. 체크 포인트 왜 중요한가 확인할 기준 비타민 B군 피로 회복·에너지 대사에 직결, 직장인이 가장 먼저 체감 B1·B2·B6·나이아신이 1일 권장량의 100% 이상인지 비타민 A 함량 과다 섭취 시 부작용 우려 2,500~3,000IU 선이 안전, 5,000IU 이상은 주의 비타민 D 한국인 결핍이 흔함, 면역·뼈·기분 조절에 관여 하루 1,000~2,000IU 수준(성인 상한 4,000IU 이내) 미량 미네랄 면역·신경·항산화 기능에 필수 아연·구리·망간·셀레늄이 골고루 포함돼 있는지 제조사·포장 방식 불순물·산화·흡수율 차이를 만드는 핵심 변수 GMP 인증 여부, 개별 포장 여부 💡 비타민 A, 왜 함량이 너무 높으면 안 될까? 비타민 A(레티놀 형태)를 하루 5,000IU 이상 장기간 섭취하면 흡연자에게서 폐암 위험이 높아질 수 있다는 연구 결과가 있고, 10,000IU 이상에서는 임산부의 태아 기형 위험이 우려된다는 보고도 있습니다. 종합비타민 외에 다른 영양제를 함께 먹으면 총합이 쉽게 올라갈 수 있으므로, 종합비타민 자체의 비타민 A 함량은 2,500~3,000IU 정도가 안전한 범위로 꼽힙니다. 🌍 그래도 국산 종합비타민이 유리한 이유 국내 건강기능식품·의약품은 식약처 GMP 기준 을 따라야 해서 제조·유통 관리가 상대적으로 투명합니다. 해외 직구 제품은 미국 등 현지 권장량(DV) 기준으로 설계돼, 한국인 기준으로는 일부 성분이 과할 수 있습니다. 알약 크기·냄새·위장 부담을 한국인 체형과 식습관에 맞춰 설계한 제품이 많습니다. 병에 통째로 든 해외 제품은 개봉 후 산화·변색·냄새 변화가 빠른데, 국산 제품 중에는 개별 포장을 채택한 경우가 많아 이 부분에서 유리합니다. &#8220;엄마, 이거 외국 건데 좋대.&#8221; 보다 &#8220;국산인데 원료·함량도 나쁘지 않아서 약사도 추천하더라.&#8221;가 부모님께는 더 잘 통한다는 것도 현실적인 이유 중 하나입니다. 🏆 종합비타민 추천 3종, 한눈에 비교 구분 고려은단 종합비타민 닥터체크 투퍼데이 액티브 멀티비타민 일동제약 마이니 활력 멀티비타민( 맨 · 우먼 ) 제품 분류 건강기능식품 건강기능식품 건강기능식품 1일 "
      },
      {
        "url": "https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6548",
        "finalUrl": "https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6548",
        "domain": "health.kdca.go.kr",
        "status": 200,
        "ok": true,
        "title": "건강기능식품 | 국가건강정보포털 | 질병관리청",
        "error": null,
        "ms": 2196,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": true,
        "metaDescriptionLength": 578,
        "hasOgTitle": true,
        "h1": "",
        "questionHeadings": 0,
        "textLength": 1688,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": null,
        "yearSource": null,
        "isIframeShell": false,
        "textSample": "건강기능식품 | 국가건강정보포털 | 질병관리청 건강기능식품 | 국가건강정보포털 | 질병관리청 본문으로 바로가기 주메뉴 바로가기 건강정보 검색 건강정보 검색 필요한 건강정보 를 검색해보세요! 검색 주제별 전체 건강문제 치료방법 검사방법 생활습관 관리 신체계통별 뇌신경 정신건강 눈 귀코목 구강 뼈근육 피부 내분비 호흡기 순환기 소화기 면역 비뇨기 생식기 성별 남 여 연령별 영유아 청소년 노인 ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅅ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ 기타 필터 검색 해외기관 medlineplus 미국 질병예방통제센터 webmd 영국 NHS 호주 healthdirect 닫기 유관기관 국가암지식정보센터 의약품 안전나라 식품안전나라 장애인 건강 및 재활정보 한국건강증진개발원 국민건강보험공단 건강in 국립중앙의료원 중앙응급의료센터 건강보험심사평가원 임상진료지침 정보센터 보건복지데이터포털 통계청 국가통계포털 닫기 정부기관 질병관리청 감염병포털 예방접종도우미 여행건강알림e 결핵제로 희귀질환 헬프라인 국민건강영양조사 지역사회건강조사 청소년행태온라인조사 국립장기조직혈액관리원 국립의과학지식센터 닫기 이 누리집은 대한민국 공식 전자정부 누리집입니다. 건강정보 건강정보 건강정보 생애주기별 건강정보 심뇌혈관질환정보 약품/식품정보 장애/재활정보 희귀질환정보 암정보 응급상황정보 해외감염병정보 정신건강정보 &nbsp;건강위해정보 건강통계 만성질환건강통계 만성질환건강통계 의료기관정보 의료기관정보 검진기관 병원약국 권역심뇌혈관질환센터 권역응급의료센터 알림정보 알림정보 건강소식 • 이달의 건강정보 • 카드뉴스 • 건강정보 Q&amp;A • 뉴스레터 알기쉬운 건강용어 건강교육 자료실 • 자료실 검색 • 자료 등록 • 이용안내 미디어 자료실 • 이미지 자료실 • 동영상 자료실 소개마당 소개마당 소개 이용안내 건강담기 OpenAPI 신청 공지사항 관련링크 고객문의 사이트맵 로그인 질병관리청-국가건강정보포털 로그인 건강정보 건강정보 - 건강문제 - 치료방법 - 검사방법 - 생활습관 관리 생애주기별 건강정보 - 청소년 건강정보 - 노인 건강정보 &nbsp;&nbsp;심뇌혈관질환정보 뇌혈관질환 - 뇌졸중에 대해서 - 뇌졸중 이후의 삶 심혈관질환 - 심근경색에 대해서 - 심폐소생술(CPR) 약품/식품정보 장애/재활정보 희귀질환정보 암정보 응급상황정보 해외감염병정보 정신건강정보 건강위해정보 건강통계 만성질환건강통계 의료기관정보 검진기관 병원약국 권역심뇌혈관질환센터 권역응급의료센터 알림정보 건강소식 - 이달의 건강정보 - 카드뉴스 - 건강정보 Q&amp;A - 뉴스레터 알기쉬운 건강용어 건강교육 자료실 - 자료실 검색 - 자료 등록 - 이용안내 미디어 자료실 - 이미지자료실 - 동영상 자료실 소개마당 소개 이용안내 - 건강정보 저작권 - 건강담기 이용 - OpenAPI 신청 - 건강정보 FAQ 건강정보 FAQ 건강정보 담기 OpenAPI 신청 공지사항 관련 링크 고객문의 사이트맵 건강정보 건강정보 생애주기별 건강정보 심혈관질환정보 약품/식품정보 장애/재활정보 희귀질환정보 암정보 응급상황정보 해외감염정보 정신건강정보 건강정보 건강문제');\">건강문제 치료방법');\">치료방법 검사방법');\">검사방법 생활습관 관리');\">생활습관 관리 건강정보 건강정보 건강문제 치료방법 검사방법 생활습관 관리 생애주기별 건강정보 청소년 건강정보 노인 건강정보 심뇌혈관질환정보 뇌혈관질환 뇌졸중에 대해서 뇌졸중 이후의 삶 심혈관질환 심근경색에 대해서"
      },
      {
        "url": "https://hugida.tistory.com/entry/%EC%A2%85%ED%95%A9%EB%B9%84%ED%83%80%EB%AF%BC-%EC%9D%B8%EA%B8%B0%EC%88%9C%EC%9C%84-TOP3-%EA%B5%AC%EC%9E%85%EC%B2%98-%EC%A0%95%EB%A6%AC",
        "finalUrl": "https://hugida.tistory.com/entry/%EC%A2%85%ED%95%A9%EB%B9%84%ED%83%80%EB%AF%BC-%EC%9D%B8%EA%B8%B0%EC%88%9C%EC%9C%84-TOP3-%EA%B5%AC%EC%9E%85%EC%B2%98-%EC%A0%95%EB%A6%AC",
        "domain": "hugida.tistory.com",
        "status": 200,
        "ok": true,
        "title": "종합비타민 인기순위 TOP3 구입처 정리",
        "error": null,
        "ms": 1191,
        "jsonLdCount": 1,
        "jsonLdTypes": [
          "BlogPosting",
          "Person",
          "ImageObject",
          "Organization"
        ],
        "hasFaqPage": false,
        "hasArticle": true,
        "hasTable": true,
        "tableCount": 1,
        "hasCanonical": true,
        "canonical": "https://hugida.tistory.com/entry/%EC%A2%85%ED%95%A9%EB%B9%84%ED%83%80%EB%AF%BC-%EC%9D%B8%EA%B8%B0%EC%88%9C%EC%9C%84-TOP3-%EA%B5%AC%EC%9E%85%EC%B2%98-%EC%A0%95%EB%A6%AC",
        "hasMetaDescription": true,
        "metaDescriptionLength": 401,
        "hasOgTitle": true,
        "h1": "hugida",
        "questionHeadings": 1,
        "textLength": 4640,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "affiliate",
            "label": "쿠팡·파트너스 제휴 링크",
            "match": "제휴 링크",
            "snippet": "…https://coupa.ng/b1HgUl…"
          }
        ],
        "sponsorLabels": [
          "쿠팡·파트너스 제휴 링크"
        ],
        "sponsorSnippet": "…https://coupa.ng/b1HgUl…",
        "year": 2021,
        "yearSource": "published_time",
        "isIframeShell": false,
        "textSample": "종합비타민 인기순위 TOP3 구입처 정리 본문 바로가기 hugida 검색 관리 글쓰기 로그인 로그아웃 메뉴 홈 다이어트 이야기 당뇨의 모든것 우리몸 이야기 건강식품 추천 아이허브 내돈내산 &amp; 추천 종합비타민 인기순위 TOP3 구입처 정리 by hugiyo 2021. 6. 14. 반응형 &nbsp; 종합비타민&nbsp;인기순위&nbsp;TOP3&nbsp;구입처&nbsp;정리&nbsp; &nbsp; &nbsp; 영양제 한번 사려고 하면 하루종일 폰붙들고 효능,후기,가격 검색하느라 바쁜거&nbsp; 저만 그런거 아니죠 ,,? 😗 &nbsp; 늘 비타민C면 됐지 란 생각에 영양제를 줄이는 다이어트중에, 종합비타민은 먹어야된다는 지인들 의견이 있어 이번기회에 구입해보려고 합니다 :) 저 역시도 판매율높고 후기좋은 제품들 인기순위 1위~3위 안에서 선택하려고 해요. 아래에서 바로 알려드릴게요 ^ㅡ^ &nbsp; &nbsp; &nbsp; &nbsp; 1. 종합비타민 먹는게 좋을까요? 기본적인 영양제부터 챙겨드시려는 분들을 위해 추천드리는 제품은 바로 종합비타민입니다. 멀티비타민은 말그대로 멀티로 다양한 장점을 갖고 있어요. 평소에 불규칙한 식습관과 인스턴트 음식을 많이 드시는 분들 / 학업,일,인간관계로 인해 스트레스를 많이 받아 건강이 걱정되시는 분들 / 항산화 성분의 보충이 필요하신 분들 /&nbsp; 건강유지 &amp; 증진을 원하신다면 드시면 좋은 종합비타민 입니다. 😉 우리몸의 부족한 영양소를 건강보조식품을 통해서 얻어야하는 시대에 살고 있는 만큼, 종합 비타민은 부족할 수 있는 영양분을 채워주는 역할을 합니다.&nbsp; 2. 종합비타민 선택할때 유의사항 &nbsp; &nbsp; 종합비타민을 선택할때는 기본적으로 다양한 비타민과 미네랄이 골고루 적당한 함량이 들어가있는게 좋습니다. 특히나 비타민D,K2,B군,아연,셀레늄등이 높은함량으로 들어가있는게 좋으며 흡수율이 뛰어난 활성형 제품이 좋다고 알려져 있습니다. &nbsp; 3. 종합비타민 인기순위 추천제품TOP3 &nbsp; &nbsp; 국내제품 + 해외직구제품의 후기글들을 종합하며 광고가 아닌 판매율과 인지도 높은 순위로만 정리해봤습니다 '-' &nbsp; &nbsp; &nbsp; 종근당건강 원데이21 멀티비타민 &amp; 미네랄 COUPANG www.coupang.com ▲종근당건강 원데이21 멀티비타민 &amp; 미네랄 구입처 / 60정 x 2병 / 두달분 / 가격 : 16,060원 &nbsp; &nbsp; 종근당건강에서 나온 멀티비타민 종합비타민 제품입니다. 일단 가성비가 가장 좋아서 인기도 높습니다. 21종(비타민13종,미네랄8종) 의 비타민등의 영양소가 꽉꽉 채워진 제품이에요. 식약처에서 국내 건강기능식품으로 품목 제조신고한 안전한 원료로만 사용하였으며 하루 1정씩 섭취하시면 됩니다. 1위답게 후기가 6천건으로 넘사벽 수준입니다. 재구입 하시는 분들 역시 많은 이유이기도 하구요. &nbsp; &nbsp; &nbsp; 네이쳐스웨이 얼라이브! 우먼 에너지 멀티-비타민 멀티-미네랄 타블렛 COUPANG www.coupang.com ▲Nature's Way, Alive! Women's Energy, 종합 비타민 종합 미네랄 50정 파는곳 / 한달반분 /&nbsp; 가격 : 12,040원 &nbsp; &nbsp; 위에서 종근당 종합비타민 후기만 6천건이라고 알려드렸는데요, 이번에는 해외에서 후기 좋은 제품으로 리뷰만 6천건이 넘는 유명한 네이쳐스웨이의 얼라이브 우먼스 에너지 종합비타민 입니다.&nbsp; 사실 해외 국내 할것없이 연예인들도 네이쳐스웨이 제품 많이들 드시더라구요. 이제품은&nbsp;여성을&nbsp;위한&nbsp;특별한&nbsp;멀티비타민으로&nbsp;심장,&nbsp;뼈,&nbsp;눈,&nbsp;세포건강에&nbsp;집중적으로&nbsp;도움을&nbsp;줍니다.&nbsp;면역력&nbsp;향상은&nbsp;물론이구요.&nbsp;가격대비&nbsp;좋다는&nbsp;평이&nbsp;많습니다.&nbsp; 영양성분의 함량이 과하지않고 적당하게 들어있기 때문에 "
      }
    ]
  },
  "home-appliances-small-transactional-air-fryer": {
    "auditedAt": "2026-12-23T05:40:00.000Z",
    "source": "genrank-api-v2-screen",
    "results": [
      {
        "url": "https://nosearch.com/recommendation/ranking/kitchen/air_fryer/%EC%9E%90%EC%B7%A8%EC%9A%A9-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4",
        "finalUrl": "https://nosearch.com/recommendation/ranking/kitchen/air_fryer/%EC%9E%90%EC%B7%A8%EC%9A%A9-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4",
        "domain": "nosearch.com",
        "status": 200,
        "ok": true,
        "title": "에어프라이어 1인용 소형 순위(랭킹)! TOP6 (2026년)",
        "error": null,
        "ms": 116,
        "jsonLdCount": 1,
        "jsonLdTypes": [
          "Guide",
          "ItemList",
          "ListItem",
          "Product",
          "Recommendation",
          "AggregateRating",
          "CreativeWork",
          "Website",
          "Organization",
          "Brand",
          "ImageObject",
          "Person",
          "WebPage",
          "ReadAction",
          "BreadcrumbList",
          "FAQPage",
          "Question",
          "Answer"
        ],
        "hasFaqPage": true,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": true,
        "canonical": "https://nosearch.com/recommendation/ranking/kitchen/air_fryer/자취용-에어프라이어",
        "hasMetaDescription": true,
        "metaDescriptionLength": 250,
        "hasOgTitle": true,
        "h1": "1인용 소형 랭킹",
        "questionHeadings": 0,
        "textLength": 1196,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2024,
        "yearSource": "jsonld",
        "isIframeShell": false,
        "textSample": "에어프라이어 1인용 소형 순위(랭킹)! TOP6 (2026년) 카테고리 구매가이드 스토어 마이페이지 회원가입 | 로그인 에어프라이어 1인용 소형 순위(랭킹)! TOP6 (2026년) 에어프라이어 에어프라이어 통합 노써치픽 랭킹 탐색 구매가이드 노써치픽과 노써치랭킹은 뭐가 다른건가요? 자세히 알아보기 필터 기능을 준비 중이에요 필터를 선택하세요 정렬 종합 랭킹순 종합 랭킹순 낮은 가격순 높은 가격순 노써치픽 제품만 보기 브랜드 필립스 쿠쿠전자 원더스리빙 아이닉 리하스 가이타이너 가포넷 겐지아 고미아 고스 기펠 남양키친플라워 네오비즈 누누썸코프 단미 대우 대우어플라이언스 대웅모닝컴 델루체 델리팬 델키 도깨비방망이 드롱기 디바인바이오 디베아 디엔 디온리 라끌라세 라이녹스 라쿠진 + 모든 브랜드 보기 가격대 원 ~ 원 적용 ~10만원 10~15만원 15~20만원 20~30만원 30만원~ 형태 오븐형 바스켓형 탑오픈형 용량 ~6L 7~9L 10~15L 16L~ 소비전력 ~1300W 1300~1500W 1500~1800W 1800W~ 코팅 스테인리스 세라믹코팅 테프론/불소코팅 더블히팅 상단만 상/하단 조작방식 터치 다이얼 다이얼+터치 다이얼+버튼 특수기능 로티세리 건조기능 스팀기능 닫기 종합점수 소형 오븐형 바스켓 유리바스켓 랭킹 가이드 1인용 소형 랭킹 누구를 위한 추천인가요? 에어프라이어는 클수록 좋다고 하지만 협소한 공간에서 소량 조리만 주로 하는 분들이라면 추천합니다. 어떤 점을 고려한 랭킹인가요? 강한 화력을 기대할 수 있는 높은 소비전력과 소형 제품에 맞는 가성비를 중심으로 고려했으며, 추가로 보다 높은 온도 설정과 활발한 대류에 도움을 주는 바닥 구조, 세척이 편한 분리형 바스켓을 가졌다면 높은 순위에 위치하였습니다. 또한 소형이라 보기에는 다소 부피가 큰 5L 이상의 제품은 제외하였습니다. 점수 구성 항목별 비중 사용편의 25 % 가격 25 % 용량 20 % 위생관리 15 % 바스켓형조리성능 15 % 자세한 점수 가이드 보기 추천제품 - 노써치픽 제품만 기타 랭킹 함께 보기 상세 점수 표시 필터 1 랭킹점수 0 product_skeleton_0 가격 미확인 0 주요스펙 1 랭킹점수 0 product_skeleton_1 가격 미확인 0 주요스펙 1 랭킹점수 0 product_skeleton_2 가격 미확인 0 주요스펙 1 랭킹점수 <span class=\"svg-pi-label__progress !tex"
      },
      {
        "url": "https://pickreview.co.kr/best-budget-air-fryer-2025/",
        "finalUrl": "https://pickreview.co.kr/best-budget-air-fryer-2025/",
        "domain": "pickreview.co.kr",
        "status": 200,
        "ok": true,
        "title": "가성비 에어프라이어 추천 TOP 5 | 2025년 실사용 리뷰 비교 분석 - 픽리뷰",
        "error": null,
        "ms": 1444,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": true,
        "tableCount": 1,
        "hasCanonical": true,
        "canonical": "https://pickreview.co.kr/best-budget-air-fryer-2025/",
        "hasMetaDescription": true,
        "metaDescriptionLength": 155,
        "hasOgTitle": true,
        "h1": "가성비 에어프라이어 추천 TOP 5 | 2025년 실사용 리뷰 비교 분석",
        "questionHeadings": 0,
        "textLength": 4178,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2025,
        "yearSource": "time",
        "isIframeShell": false,
        "textSample": "가성비 에어프라이어 추천 TOP 5 | 2025년 실사용 리뷰 비교 분석 - 픽리뷰 콘텐츠로 바로가기 픽리뷰 IT/소형가전 홈인테리어 라이프스타일 구매가이드 SNS 핫템 Subscribe 주방가전 구매가이드 에어프라이어·오븐 가성비 에어프라이어 추천 TOP 5 | 2025년 실사용 리뷰 비교 분석 제휴 링크 구매에 대해 제휴사로부터 일정액의 수수료를 제공받습니다. 12월 20, 2025 5만원 이하 1인 자취 바스켓형 에어프라이어 베스트셀러 5종의 마케팅적 표현을 걷어내고 소비전력, 가열방식, 내솥재질 등 핵심 스펙과 일상 단점을 담백하게 대조 분석합니다. 주방 환경과 소음 제어 민감도 등 나의 사용 목적에 딱 맞는 완벽한 맞춤형 큐레이션 가이드를 확인하세요. 한눈에 보는 핵심 스펙 대조표 제품명 소비전력 가열방식 바스켓 형태 내솥 재질 (외관/바스켓) 폭×깊이×높이(mm) (외관 / 바스켓) 무게 01. 대웅 (2L) 1000W 열풍 순환 폐쇄형 불소수지 코팅 250 × 190 × 310 150(지름) × 100 2.6kg 03. 홈플래닛 (3.5L) 1400W 열풍 순환 폐쇄형 불소수지 코팅 325 × 266 × 302 210(지름) × 109 3.8kg 04. 재원전자 (3.9L) 1300W 열풍 순환 폐쇄형 불소수지 코팅 319 × 274 × 326 210(지름) × 109 3.8kg 02. OYEAH (4.5L) 1500W 열풍 순환 폐쇄형 불소수지 코팅 260 × 260 × 320 198 × 198 × 110 3.4kg 05. 라쿠진 (3L) 1500W 열풍 순환 창문형 불소수지 코팅 270 × 322 × 365 198 × 206 × 110 3.0kg 💡 표를 좌우로 밀어서(스크롤) 전체 스펙을 확인하세요. 팩트 폭격! 스펙이 말해주는 단점 예고 에어프라이어 단점 요약 팩트 폭격! 스펙이 말해주는 단점 예고 대웅 에어프라이어 2L (낮은 출력과 협소한 공간) 소비전력 1,000W / 원형 바스켓 용량 대비 출력이 낮아 두꺼운 고기류 조리 시 속까지 익는 데 시간이 다소 걸립니다. 내부 너비가 좁아 음식을 많이 넣으면 쉽게 겹칩니다. 아날로그 뻑뻑한 마감과 강풍 소음 바스켓 아귀 마감이 매끄럽지 않아 결합 시 힘을 줘야 하며, 아날로그 작동 시 선풍기 강풍 수준의 바람 소리가 발생합니다. OYEAH 저소음 에어프라이어 4.5L (아날로그 타이머의 한계) 태엽식 아날로그 타이머 조리 중간에 바스켓을 꺼내 온도 구동을 멈춰도, 설정해둔 시간만큼 타이머 태엽이 0으로 돌아갈 때까지 끝까지 작동합니다. 약 1m 내외의 짧은 전원선 본체 일체형 코드선 길이가 다소 짧은 편이라 주방 수납이나 설치 공간 주변에 콘센트가 가깝게 위치해야 수월합니다. 홈플래닛 에어프라이어 3.5L (다이얼 조작의 불편함) 미끄러운 회전식 다이얼 구조 다이얼 표면이 지나치게 매끄러운 반면 눈금은 촘촘하여, 손에 기름이나 물기가 조금이라도 묻어 있으면 조작 시 힘을 주기가 어렵고 자주 미끄러집니다. 약 50cm 내외의 극단적으로 짧은 코드 전원 연결선 길이가 상당히 짧은 구조적 특성 때문에 주방 배치 시 콘센트 바로 앞이 아니면 멀티탭 연결이 강제됩니다. 재원전자 버디쿡 에어프라이어 3.9L (조작 메커니즘과 팬 소음) 소비전력 1,300W / 태엽식 타이머 출력은 무난하나 조리 시 가스레인지 후드 수준의 바람 소리가 나며, 타이머가 돌아갈 때 특유의 째깍거리는 아날로그 태엽 소음이 유독 거슬릴 수 있습니다. 기계식 다이얼 역회전 뻑뻑함 아날로그 태엽 방식으로 작동하므로, 실수로 지정 시간을 너무 많이 돌렸을 때 반대 방향(0분 쪽)으로 강제 수동 백(Back) 조작 시 기어가 매우 뻑뻑합니다. OYEAH 저소음 에어프라이어 5.0L (디지털 유격과 초기 냄새) 전자 터치식 제어 및 카본 가열선 비교군 중 유일한 LCD 디지털 터치 방식이나, 초기 구동 시 카본 마감 부품이 구워지며 발생하는 특유의 냄새로 공회전이 필수입니다. 사각 바스켓 밀착형 유격 내부 용적을 끝까지 극대화한 각진 사각 구조 특성상, 초기 결합 부위가 빡빡하여 닫을 때"
      },
      {
        "url": "https://blog.naver.com/jjangse8994/224375309095",
        "finalUrl": "https://m.blog.naver.com/jjangse8994/224375309095",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "가성비 미니 에어프라이어 3종 비교 : 네이버 블로그",
        "error": null,
        "ms": 456,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": true,
        "tableCount": 1,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 3468,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "제휴·파트너스 활동 문구",
            "match": "파트너스 활동",
            "snippet": "…제습기 3종 낱낱이 파헤치기 (※ 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다…"
          },
          {
            "kind": "disclosure",
            "label": "쿠팡 파트너스 문구",
            "match": "쿠팡 파트너스",
            "snippet": "…미니 제습기 3종 낱낱이 파헤치기 (※ 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받…"
          },
          {
            "kind": "affiliate",
            "label": "쿠팡·파트너스 제휴 링크",
            "match": "제휴 링크",
            "snippet": "…https://link.coupang.com/a/f7L8f6Gise…"
          }
        ],
        "sponsorLabels": [
          "제휴·파트너스 활동 문구",
          "쿠팡 파트너스 문구",
          "쿠팡·파트너스 제휴 링크"
        ],
        "sponsorSnippet": "…제습기 3종 낱낱이 파헤치기 (※ 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다…",
        "year": 2026,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "가성비 미니 에어프라이어 3종 비교 : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 내손안의 정부지원금 &amp; 가성비 정보통 검색 MY메뉴 열기 가성비 제품 리뷰 가성비 미니 에어프라이어 3종 비교 꿀팁정보가이드 2026. 8. 12. 10:00 이웃추가 본문 기타 기능 안녕하세요, 여러분! 🙌 매일매일 치솟는 배달비와 식비 때문에 통장 잔고 보고 한숨 쉬며 &quot;오늘 저녁은 또 뭘 먹어야 하나...&quot; 고민하는 마법의 순간... 바로 우리들의 소중한 자취방이죠! 😂 지난번 &#x27;가성비 청소기&#x27;와 &#x27;제습기&#x27; 편에 이어서, 이번엔 자취생의 지갑과 배달비를 철벽 수비해 줄 &#x27;가성비 미니 에어프라이어 3종 비교&#x27; 를 시작해 볼게요! ​ 혹시 아직 이전 편을 못 보신 분들이 있다면, 쾌적하고 깔끔한 방부터 먼저 세팅하고 오실 수 있도록 아래에 링크를 살짝 남겨둘게요! 👇 여름철 원룸 자취생 필수템! 쿠팡 가성비 미니 제습기 3종 낱낱이 파헤치기 (※ 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.) 안녕하세요... blog.naver.com 자, 좁은 원룸 주방에 거대한 에어프라이어를 두자니 자리가 없고, 그렇다고 대기업 제품을 사자니 지갑이 후들거리셨죠? 그래서 오늘은 쿠팡에서 평점 4.5점 이상, 가격은 5만 원 이하(또는 안팎) 로 쏙 뽑아온, 자취생 맞춤형 미니 에어프라이어 3종을 야무지게 비교해 드립니다! 각각 매력이 완전히 다르니 내 라이프스타일에 맞는 제품을 골라보세요! ​ 1. [초가성비 실속형] 홈플래닛 미니 에어프라이어 2L &quot;다 필요 없고 무조건 가격 싼 게 최고! 냉동식품 전용 치트키&quot; 가격대 : 2만 원대 중후반 (초특가 가격) 특징 : 아주 직관적인 다이얼 방식 조작, 아담한 텀블러 스피커만 한 크기. 👍 장점 : 치킨너겟, 냉동만두, 해쉬브라운 등 자취생 주식을 돌려먹기에 이만한 가성비가 없습니다. 공간을 정말 안 차지해서 침대 옆 협탁에 둬도 될 수준이에요. 👎 단점 : 용량이 작아서 식빵 한 장이 겨우 들어가는 크기입니다. 2인분 요리는 절대 불가능, 철저한 1인용입니다. 🎯 추천 : &quot;요리는 안 해요! 오직 냉동식품만 빠르게 데워 먹을 원룸러&quot; 홈플래닛 에어프라이어 2L - 오븐형 에어프라이어 | 쿠팡 현재 별점 4.7점, 리뷰 2058개를 가진 홈플래닛 에어프라이어 2L! 지금 쿠팡에서 더 저렴하고 다양한 오븐형 에어프라이어 제품들을 확인해보세요. link.coupang.com ​ 2. [가성비 투명창 대세형] 이놀 투명창 소형 미니 에어프라이어 2L &quot;요리 초보 필수! 내부가 훤히 보이는 2만 원대 감성 투명창&quot; 가격대 : 쿠팡 기준 2만 원대 후반 특징 : 바스켓 전면에 내부가 보이는 투명창 탑재, 아담하고 귀여운 디자인. 👍 장점: 이 가격에 무려 전면 투명창이 있어 음식이 익어가는 과정을 실시간으로 볼 수 있습니다! 중간에 바스켓을 열어보지 않아도 돼서 요리를 태워 먹을 일이 획기적으로 줄어듭니다. 👎 단점: 아날로그 다이얼 방식이라 미세한 온도나 시간 조절은 눈대중으로 직접 맞춰야 합니다. 🎯 추천: &quot;에프 요리할 때마다 태워 먹을까 봐 불안불안한 자취방 요리 초보자&quot; 이놀 투명창 에어프라이어 2L 1인용 소형 미니 프리미엄 에어프라이기 air fryer - 오븐형 에어프라이어 | 쿠팡 현재 별점 4.5점, 리뷰 237개를 가진 이놀 투명창 에어프라이어 2L 1인용 소형 미니 프리미엄 에어프라이기 air fryer! 지금 쿠팡에서 더 저렴하고 다양한 오븐형 에어프라이어 제품들을 확인해보세요. link.coupang.com ​ 3. [브랜드 실속형] 쿠쿠 미니 원터치 에어프라이어 3L &quot;대기업 브랜드의 깔끔함! 5만 원대 원터치 디지털 소형 에프&quot; 가격대 : 쿠팡 기준 5만 원대 특징 : 세련된 전면 터치 패널 디지털 조작, 자취생에게 딱 좋은 3L 적당한 용량. 👍"
      },
      {
        "url": "https://bowling-cp.gloria27.com/%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4-%EC%B6%94%EC%B2%9C-%EB%AD%90%EA%B0%80-%EB%8B%A4%EB%A5%B8%EC%A7%80-%EB%AA%A8%EB%A5%B4%EA%B2%A0%EB%8B%A4%EB%A9%B4-%EC%9D%B4%EA%B2%83%EB%A7%8C-2/",
        "finalUrl": "https://bowling-cp.gloria27.com/%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4-%EC%B6%94%EC%B2%9C-%EB%AD%90%EA%B0%80-%EB%8B%A4%EB%A5%B8%EC%A7%80-%EB%AA%A8%EB%A5%B4%EA%B2%A0%EB%8B%A4%EB%A9%B4-%EC%9D%B4%EA%B2%83%EB%A7%8C-2/",
        "domain": "bowling-cp.gloria27.com",
        "status": 200,
        "ok": true,
        "title": "에어프라이어 추천 뭐가 다른지 모르겠다면 이것만 보세요 - 서초구 볼링장 사장의 보물창고",
        "error": null,
        "ms": 1209,
        "jsonLdCount": 1,
        "jsonLdTypes": [
          "Article",
          "CommentAction",
          "WebPage",
          "ReadAction",
          "ImageObject",
          "BreadcrumbList",
          "ListItem",
          "WebSite",
          "SearchAction",
          "EntryPoint",
          "PropertyValueSpecification",
          "Person"
        ],
        "hasFaqPage": false,
        "hasArticle": true,
        "hasTable": true,
        "tableCount": 1,
        "hasCanonical": true,
        "canonical": "https://bowling-cp.gloria27.com/에어프라이어-추천-뭐가-다른지-모르겠다면-이것만-2/",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "에어프라이어 추천 뭐가 다른지 모르겠다면 이것만 보세요",
        "questionHeadings": 0,
        "textLength": 3820,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "제휴·파트너스 활동 문구",
            "match": "파트너스 활동",
            "snippet": "…자 노블레스 카테고리: 가전 , 추천 이 포스팅은 쿠팡파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다…"
          },
          {
            "kind": "disclosure",
            "label": "쿠팡 파트너스 문구",
            "match": "쿠팡파트너스",
            "snippet": "…작성자 노블레스 카테고리: 가전 , 추천 이 포스팅은 쿠팡파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받…"
          },
          {
            "kind": "affiliate",
            "label": "쿠팡·파트너스 제휴 링크",
            "match": "제휴 링크",
            "snippet": "…https://link.coupang.com/re/AFFSDP?lptag=AF9950177&#038;pageKey=7405872679&#038;itemId=19177957163&#038;vendor…"
          }
        ],
        "sponsorLabels": [
          "제휴·파트너스 활동 문구",
          "쿠팡 파트너스 문구",
          "쿠팡·파트너스 제휴 링크"
        ],
        "sponsorSnippet": "…자 노블레스 카테고리: 가전 , 추천 이 포스팅은 쿠팡파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다…",
        "year": 2026,
        "yearSource": "published_time",
        "isIframeShell": false,
        "textSample": "에어프라이어 추천 뭐가 다른지 모르겠다면 이것만 보세요 - 서초구 볼링장 사장의 보물창고 콘텐츠로 바로가기 서초구 볼링장 사장의 보물창고 개인정보처리방침 에어프라이어 추천 뭐가 다른지 모르겠다면 이것만 보세요 작성자 노블레스 카테고리: 가전 , 추천 이 포스팅은 쿠팡파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 에어프라이어 하나 사려고 검색하면 수십 개가 쏟아지는데, 솔직히 뭐가 다른 건지 모르겠죠. 용량은 2L부터 10L까지, 가격은 3만 원대부터 10만 원대까지. 다 비슷해 보이는데 가격 차이는 왜 이렇게 큰 건지 답답하더라고요. 저도 볼링장 운영하면서 직원 간식이랑 손님 서비스 메뉴 때문에 에어프라이어 추천 제품을 쿠팡에서 여러 대 사봤습니다. 작은 거, 중간 거, 큰 거 다 써보고 나니까 딱 보이는 게 있어요. 오늘 그 차이를 깔끔하게 정리해드릴게요. Photo by JACLOU-DL on Pixabay 에어프라이어 추천 고를 때 이것만 보세요 에어프라이어 고를 때 제일 중요한 건 딱 세 가지입니다. 용량, 소음, 세척 편의성 이에요. 용량은 혼자 쓰면 2~3L, 2인 이상이면 4~5L, 가족 단위면 5.5L 이상이 편합니다. 작은 거 샀다가 두 번 돌리는 게 제일 귀찮거든요. 소음은 밤에 쓸 사람이라면 꼭 확인하세요. 저가형은 선풍기 강풍 수준으로 시끄러운 것도 있습니다. 세척은 내솥 코팅이랑 분리 여부가 핵심이에요. 기름때 한번 끼면 설거지가 전쟁입니다. 저희 볼링장에서도 직원 휴게실에 에어프라이어 놔뒀는데, 용량 작은 걸로 시작했다가 결국 큰 걸로 바꿨어요. 치킨너겟 한 봉지 넣으면 꽉 차서 두 번 돌려야 했거든요. 그리고 손님들한테 &#8220;집에서 뭐 쓰세요?&#8221; 물어보면 용량 이야기가 제일 먼저 나옵니다. 홈플래닛 에어프라이어 2L 1~2인 가구나 자취생한테 딱 맞는 소형 에어프라이어입니다. 냉동 감자튀김, 만두, 소시지 같은 간식용으로 쓰기 좋아요. 홈플래닛 에어프라이어 2L 30,990원 쿠팡에서 보기 → 주요 스펙 용량은 2L로 소형이고, 온도 조절은 80~200℃까지 가능합니다. 타이머는 최대 30분까지 설정할 수 있어요. 무게가 가벼워서 자리 이동이 쉽고, 크기가 작아서 좁은 주방에도 놓을 수 있습니다. 포인트 가격이 30,990원 으로 3만 원대 초반이라 부담이 거의 없어요. 로켓배송이라 주문하면 금방 옵니다. 에어프라이어 입문용으로 가성비가 진짜 좋습니다. 저희 볼링장 아르바이트생이 이거 쓴다고 하더라고요. 혼자 사는데 냉동식품 데울 때 전자레인지보다 훨씬 바삭하게 나온다고요. 저도 직원 휴게실에 처음 놔둔 게 이 사이즈였는데, 1~2인분 간식은 충분합니다. 다만 3명 이상이 먹을 양은 좀 부족해요. OYEAH 저소음 에어프라이어 4.5L 가정용 AF-4501 즉시발열 간편세척 이름에 &#8220;저소음&#8221;이 들어간 만큼 소음에 민감한 분들한테 강점이 있는 제품입니다. 2~3인 가구에서 가장 쓰기 좋은 용량이에요. OYEAH 저소음 에어프라이어 4.5L 가정용 AF- 4501 즉시발열 간편세척 37,800원 쿠팡에서 보기 → Photo by Ron Lach on Pexels 주요 스펙 용량 4.5L에 즉시 발열 기능이 있어서 예열 없이 바로 조리 가능합니다. 내솥 분리가 돼서 세척이 편하고, 논스틱 코팅 처리가 되어 있어요. 온도는 80~200℃, 타이머 최대 30분입니다. 포인트 가격은 37,800원 으로 4만 원이 안 됩니다. 로켓배송 가능하고요. 4.5L 용량에 저소음까지 잡은 제품이 이 가격이면 가성비가 꽤 뛰어나요. 홈플래닛 2L과 비교하면 용량이 2배 이상인데 가격 차이는 7천 원 정도밖에 안 납니다. 이 부분이 핵심이에요. 저희 볼링장에서 두 번째로 들인 게 이 정도 사이즈였는데, 직원 3~4명이 치킨너겟이나 고구마 돌릴 때 한 번에 되니까 확실히 편했습니다. 손님들 중에 &#8220;밤에 돌려도 괜찮냐&#8221;고 묻는 분들한테 이거 추천하면 반응이 좋았어요. 간편세척이라는 말이 과장은 아니고, 내솥 빼서 물로 헹구면 웬만한 "
      },
      {
        "url": "https://cafe.naver.com/directwedding/9523783?art=ZXh0ZXJuYWwtc2VydmljZS1uYXZlci1haS1icmllZmluZw.eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJjYWZlVHlwZSI6IkNBRkVfVVJMIiwiYXJ0aWNsZUlkIjo5NTIzNzgzLCJjYWZlVXJsIjoiZGlyZWN0d2VkZGluZyIsImlzc3VlZEF0IjoxNzk3Njk2MTEzMTM2fQ.FMm4JnFRX1TCjNq80aDfDDaShHfBenDldJiLzdWt5F4&tc=naver_search_aib",
        "finalUrl": "https://cafe.naver.com/directwedding/9523783?art=ZXh0ZXJuYWwtc2VydmljZS1uYXZlci1haS1icmllZmluZw.eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJjYWZlVHlwZSI6IkNBRkVfVVJMIiwiYXJ0aWNsZUlkIjo5NTIzNzgzLCJjYWZlVXJsIjoiZGlyZWN0d2VkZGluZyIsImlzc3VlZEF0IjoxNzk3Njk2MTEzMTM2fQ.FMm4JnFRX1TCjNq80aDfDDaShHfBenDldJiLzdWt5F4&tc=naver_search_aib",
        "domain": "cafe.naver.com",
        "status": 200,
        "ok": true,
        "title": "다이렉트 결혼준비 : 네이버 카페",
        "error": null,
        "ms": 1582,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": false,
        "h1": "다이렉트 결혼준비",
        "questionHeadings": 0,
        "textLength": 28271,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2012,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "다이렉트 결혼준비 : 네이버 카페 게시판 목록 바로가기 본문 바로가기 웹 접근성이 좋은 모바일 웹에서 사용하겠습니까? 다이렉트 결혼준비 카페홈 이웃 가입카페 새글 내소식 내소식 내소식이 없습니다. 가입한 카페의 활동 알림과 댓글알림을 이곳에서 모아볼 수 있어요. 최근 30일 이내의 최신순 소식입니다. 알림의 버튼을 클릭하면, 알림을 설정할 수 있어요. 공지 닫기 내소식 안내 레이어팝업 링크 보기 확인 채팅 로그인해주세요 네이버앱 알림 으로 카페앱 설치 경로를 전송했습니다. 네이버앱이 최신버전이 아니거나, 로그아웃 상태여서 알림을 못 받으셨다면 문자 전송으로 카페앱을 설치하실 수도 있습니다. 카페앱 설치 문자 전송 확인 레이어 닫기 내소식 댓글알림 설정 모든 댓글알림 받기 이 카페의 모든 댓글알림을 받습니다. 참여글의 알림 받기 내 글, 내 댓글, 내가 댓글 쓴 글에 대한 댓글 알림을 받습니다. 내 글/댓글의 알림 받기 내 글, 내 댓글에 대한 댓글알림을 받습니다. 취소 확인 전체글보기 공지사항 자유게시판 업체후기(웨딩통합) 업체후기(혼수) 후기(인테리어) 내 웨딩사진 자랑하기 결혼준비 자료실 카페정보 나의활동 카페정보 긍정긍정 매니저 2012.09.23. 개설 카페소개 7,346만 인용 26년 12월 네이버 메이트로 선정된 카페입니다. AI 브리핑 누적 인용수는 26년 1월부터 집계되며, 누적 인용수와 이번달 인용수는 매일 갱신됩니다. 네이버 메이트로 선정된 경우 인용수는 모두에게 공개됩니다. 카페 인용수 누적 인용수 : 7,346만 12월 인용수 : 281만 선정된 게시판 인용수 12월 인용수 : 37.5만 10월 인용수 (12월 대상자 선정 기준) : 70.8만 네이버 메이트 자세히보기 (새 창에서 열림) 카페등급 숲 카페멤버수 1,464,886 비공개 닫기 가입대기 0 닫기 멤버목록 비공개 카페 닫기 초대 서울특별시 강남구 대표 인기카페 카페 가입하기 카페 채팅 카페정보 나의활동 나의활동 대표 인기카페 카페 글쓰기 카페 채팅 검색 var oMenus = new Cafe.menu.Menus(); var oMenuMoveUpdater = new Cafe.menu.MenuMoveUpdater(oMenus); [0, -10, -1, -2, -3, -15, -20, -4, -5, -25,-7].each(function(nMenuId) { var oMenu = new Cafe.menu.Menu({ nMenuId : nMenuId, bBadMenu : false, sMenuType : \"\", sBoardType : \"L\", bHasArticleForm : false, bHasTemplate : false }); oMenus.add(oMenu); }); var oMenu = new Cafe.menu.Menu({ nMenuId : 128, bBadMenu : false, sMenuType : \"F\", sBoardType : \" \", bHasArticleForm : false, bHasTemplate : false }); oMenus.add(oMenu); var oMenu = new Cafe.menu.Menu({ nMenuId : 1, bBadMenu : false, sMenuType : \"B\", sBoardType : \"L\", bHasArticleForm : false, bHasTemplate : false }); oMenus.add(oMenu); var oMenu = new Cafe.menu.Menu({ nMenuId : 261, bBadMenu : false, sMenuType : \"L\", sBoardType : \" \", bHasArticleForm : false, bHasTemplate : false }); oMenus.add(oMenu); var oMenu = new Cafe.menu.Menu({ nMenuId : 202, bBadMenu : false, sMenuType : \"B\", sBoardType : \"L\", bHasArticleForm : false, bHasTemplate : false }); oMenus."
      },
      {
        "url": "https://ekdma5247.tistory.com/51",
        "finalUrl": "https://ekdma5247.tistory.com/51",
        "domain": "ekdma5247.tistory.com",
        "status": 200,
        "ok": true,
        "title": "연말 홈파티 선물로 좋은 가성비 에어프라이어 3종 비교 추천 (5만~9만 원대)",
        "error": null,
        "ms": 1199,
        "jsonLdCount": 1,
        "jsonLdTypes": [
          "BlogPosting",
          "Person",
          "ImageObject",
          "Organization"
        ],
        "hasFaqPage": false,
        "hasArticle": true,
        "hasTable": true,
        "tableCount": 2,
        "hasCanonical": true,
        "canonical": "https://ekdma5247.tistory.com/51",
        "hasMetaDescription": true,
        "metaDescriptionLength": 400,
        "hasOgTitle": true,
        "h1": "생활정보 보따리",
        "questionHeadings": 0,
        "textLength": 5081,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "제휴·파트너스 활동 문구",
            "match": "파트너스 활동",
            "snippet": "…씨 2026. 12. 18. 반응형 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다…"
          },
          {
            "kind": "disclosure",
            "label": "쿠팡 파트너스 문구",
            "match": "쿠팡 파트너스",
            "snippet": "…매도씨 2026. 12. 18. 반응형 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받…"
          },
          {
            "kind": "affiliate",
            "label": "쿠팡·파트너스 제휴 링크",
            "match": "제휴 링크",
            "snippet": "…https://link.coupang.com/a/jzPLosEDbE…"
          }
        ],
        "sponsorLabels": [
          "제휴·파트너스 활동 문구",
          "쿠팡 파트너스 문구",
          "쿠팡·파트너스 제휴 링크"
        ],
        "sponsorSnippet": "…씨 2026. 12. 18. 반응형 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다…",
        "year": 2026,
        "yearSource": "published_time",
        "isIframeShell": false,
        "textSample": "연말 홈파티&middot;선물로 좋은 가성비 에어프라이어 3종 비교 추천 (5만~9만 원대) 본문 바로가기 생활정보 보따리 블로그 내 검색 검색 관리 글쓰기 로그인 로그아웃 메뉴 홈 가전·리뷰 생활 꿀팁 여행정보 일·자격증 재테크 가전&middot;리뷰 연말 홈파티&middot;선물로 좋은 가성비 에어프라이어 3종 비교 추천 (5만~9만 원대) by 매도씨 2026. 12. 18. 반응형 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 연말이면 집에 손님이 오고, 부모님이나 친구에게 집밥 도구를 선물할 일도 많아져요. 그럴 때 빠지지 않는 게 에어프라이어인데, 막상 사려고 하면 3만 원짜리부터 20만 원이 넘는 제품까지 용량과 형태가 너무 달라서 고르기 어려워요. 오늘은 그중에서도 상품평이 3,000개 넘게 쌓인 가성비 모델만 골라 5만~9만 원대 3종을 비교해 봤어요. 가격과 상품평 수는 2026년 12월 18일 쿠팡 기준이고, 쿠폰과 판매자에 따라 달라질 수 있어요. 고를 때 이 세 가지를 보세요 1. 바스켓형이냐 오븐형이냐 바스켓형은 냉동식품&middot;닭날개&middot;감자튀김처럼 기름기 있는 간식을 돌리기 좋고 꺼내 씻기 편해요. 오븐형은 문을 앞으로 열고 트레이를 여러 단으로 쓰기 때문에 통닭이나 피자처럼 부피 큰 요리에 맞아요. 2. 조리 과정이 보이는지 투명 도어나 유리 바스켓이면 중간에 문을 열지 않고도 익는 정도를 확인할 수 있어요. 반대로 일반 코팅 바스켓은 투시창이 없어 중간중간 꺼내 보거나 냄새로 가늠해야 해요. 3. 용량과 세척 1&sim;2인 가구는 4&sim;6L, 3~4인 가족이나 홈파티가 잦다면 12L 이상이 편해요. 요리 후에 통째로 분리해 씻을 수 있는지, 거름망이 따로 빠지는지도 확인하세요. 3종 한눈에 비교 제품 용량&middot;형태 특징 가격 이런 분께 Munjjing 오븐 에어프라이어 KZ1505 18L 오븐형 1,300W 투명 도어, 다이얼 3개, 철망&middot;트레이 55,800원 통닭&middot;구이 등 대용량 홈파티 쿠첸 에어프라이어 5L COV-D050G 5L 바스켓형 1,400W 사각 바스켓, 다이얼, 분리형 거름망 65,550원 3~4인 가족 매일 간식 루니엘 글래시 유리 에어프라이어 RNE-AF5549 5.5L 유리 바스켓형 1,200W 통유리 바스켓, 터치, 자동 11모드 89,700원 조리 과정을 보며 굽고 싶은 분 가격은 2026년 12월 18일 쿠팡 기준이고, 쿠폰과 와우 할인에 따라 달라질 수 있어요. 1. Munjjing 오븐 에어프라이어 18L KZ1505 &mdash; 5만 원대 대용량 오븐형 55,800원이고 상품평이 3,200개가 넘어요. 평점은 4.8점 이상이고 로켓배송이에요. 2026년 5월에 나온 따끈한 모델로, 오븐처럼 문을 앞으로 열어 트레이를 넣는 18L 대용량 제품이에요. 장점 하나, 18L라 통닭이나 피자도 한 번에 들어가요. 내부에 철망과 오븐 트레이를 넣어 여러 가지 재료를 나눠 구울 수 있어요. 손님이 오는 날 닭 한 마리를 통째로 굽거나, 감자튀김과 닭봉을 같이 돌리기에 넉넉한 크기예요. 장점 둘, 투명 도어와 다이얼 3개로 직관적이에요. 문에 낀 유리창으로 익는 색을 보며 조절할 수 있어서, 중간에 꺼내 확인하다 식지 않게 데우는 일이 줄어요. 온도&middot;기능&middot;시간을 각각 다이얼로 돌리는 방식이라 어르신이나 조리 초보도 바로 쓸 수 있어요. 소비전력은 1,300W예요. 아쉬운 점은 부피와 아날로그 시간 설정이에요. 18L 오븐형이라 주방 조리대 자리를 넓게 차지하고, 문을 열 때 앞쪽 공간도 여유 있어야 해요. 시간 다이얼에 숫자 사이 점 눈금만 있어서 베이킹처럼 정확한 시간 설정을 원하면 답답할 수 있어요. 👉 Munjjing 오븐 에어프라이어 18L 보러 가기 2. 쿠첸 에어프라이어 5L COV-D050G &mdash; 6만 원대 국내 브랜드 바스켓형 65,550원(정가 125,820원)이고 상품평이 3,000개가 넘어요. 평점은 4.8점 이상"
      },
      {
        "url": "https://hometex.co.kr/%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4/",
        "finalUrl": "https://hometex.co.kr/%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4/",
        "domain": "hometex.co.kr",
        "status": 200,
        "ok": true,
        "title": "에어프라이어 비교 BEST 10 실구매 후기 장단점 분석 - 홈택스",
        "error": null,
        "ms": 960,
        "jsonLdCount": 1,
        "jsonLdTypes": [
          "Person",
          "Organization",
          "ImageObject",
          "WebSite",
          "WebPage",
          "BlogPosting"
        ],
        "hasFaqPage": false,
        "hasArticle": true,
        "hasTable": true,
        "tableCount": 1,
        "hasCanonical": true,
        "canonical": "https://hometex.co.kr/%ec%97%90%ec%96%b4%ed%94%84%eb%9d%bc%ec%9d%b4%ec%96%b4/",
        "hasMetaDescription": true,
        "metaDescriptionLength": 48,
        "hasOgTitle": true,
        "h1": "에어프라이어 비교 BEST 10 실구매 후기 장단점 분석",
        "questionHeadings": 0,
        "textLength": 7531,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "제휴·파트너스 활동 문구",
            "match": "파트너스 활동",
            "snippet": "…6-03-02 작성자: Thinkr 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다…"
          },
          {
            "kind": "disclosure",
            "label": "쿠팡 파트너스 문구",
            "match": "쿠팡 파트너스",
            "snippet": "…2026-03-02 작성자: Thinkr 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받…"
          },
          {
            "kind": "affiliate",
            "label": "쿠팡·파트너스 제휴 링크",
            "match": "제휴 링크",
            "snippet": "…https://link.coupang.com/re/AFFSDP?…"
          }
        ],
        "sponsorLabels": [
          "제휴·파트너스 활동 문구",
          "쿠팡 파트너스 문구",
          "쿠팡·파트너스 제휴 링크"
        ],
        "sponsorSnippet": "…6-03-02 작성자: Thinkr 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다…",
        "year": 2026,
        "yearSource": "published_time",
        "isIframeShell": false,
        "textSample": "에어프라이어 비교 BEST 10 실구매 후기 장단점 분석 - 홈택스 컨텐츠로 건너뛰기 메뉴 메뉴 HOME 정보뉴스 세계뉴스 검색: 검색 버튼 에어프라이어 비교 BEST 10 실구매 후기 장단점 분석 2026-03-02 작성자: Thinkr 이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 에어프라이어 뭘 사야 할지 고민이 많으셨죠? 요즘 주방 필수템이잖아요. 종류도 너무 많고, 가격대도 천차만별이라 어떤 걸 골라야 할지 정말 어렵더라고요. 그래서 제가 직접 써보고 비교해본 경험을 바탕으로, 여러분의 고민을 싹 해결해드릴게요. 이 글에서는 가성비 좋은 제품부터 대용량, 스팀 기능까지, 인기 에어프라이어 BEST 10을 탈탈 털어볼까 해요. 여러분에게 딱 맞는 에어프라이어를 찾는 데 큰 도움이 될 거거든요. 목차 Toggle 가격대별 에어프라이어 비교 가이드 에어프라이어 추천 BEST 10 1. 실리만 스팀 에어프라이어 20L 올스텐 SE-KSA25013 대용량 2단 자동세척 2. 쉘퍼 비저블 대용량 에어프라이어 4L 3. 홈플래닛 에어프라이어 2L 4. 오르테 스팀 에어프라이어 올 스텐 15L 대용량 오븐 프라이기 후라이 5. OYEAH 저소음 에어프라이어 4.5L 가정용 AF- 4501 즉시발열 간편세척 6. 디온리 올스텐 스팀 에어프라이어 무연마제 고온자동세척 15L 대용량 오븐, NRS423CW, 크림화이트 7. [무착색][강화내열유리] 브리브 만능 4in1 에어프라이어 4L 글라스 대용량 8. 콕스타 스타크 대용량 오븐형 스텐 에어프라이어 오븐 23L, 화이트+멀티필러증정 9. 쿠첸 에어프라이어 5L 10. 디베아 원터치 스마트 자동회전 에어프라이어 360, 화이트, 에어프라이어 360 나에게 맞는 에어프라이어 선택 팁 현명한 선택을 위한 한마디 가격대별 에어프라이어 비교 가이드 에어프라이어 고를 때 가장 중요하게 생각하는 게 뭘까요? 아무래도 가격이랑 용량이 아닐까 싶어요. 그래서 이 두 가지를 중심으로 어떤 제품들이 있는지 한번 정리해봤어요. 여러분의 주방과 요리 스타일에 딱 맞는 걸로 골라보세요! 가격대 용량 및 핵심 기능 이런 분께 추천해요! 3만원대 2L~4.5L, 소형, 기본 기능 자취생, 1인 가구, 가볍게 사용하고 싶은 분 5만원~10만원대 4L~5L, 중소형, 조작 편의성 강화 신혼부부, 2~3인 가구, 가성비 제품 찾는 분 10만원 이상 15L~23L, 대용량, 스팀/오븐 기능, 올스텐 4인 이상 가구, 오븐 겸용, 다양한 요리 즐기는 분 요즘은 스팀 기능이나 올스텐 재질, 심지어 자동 세척 기능까지 갖춘 제품들도 많이 나오더라고요. 아무래도 가격대가 올라갈수록 기능이나 재질이 더 좋아지는 편이거든요. 여러분의 예산과 필요에 맞춰서 꼼꼼하게 비교해보시는 게 중요해요. 에어프라이어 추천 BEST 10 1. 실리만 스팀 에어프라이어 20L 올스텐 SE-KSA25013 대용량 2단 자동세척 와, 이 제품은 정말 이름부터 엄청나죠? 대용량 스팀 에어프라이어라니, 요리 좀 한다는 분들은 궁금하실 거예요. 20L라는 넉넉한 용량 덕분에 닭 한 마리 통째로 굽는 건 물론이고, 2단 조리도 가능해서 한 번에 여러 가지 음식을 할 수 있더라고요. 이게 바로 주부들의 꿈이잖아요. 특히 올스텐이라 위생적으로도 안심이 되고요. 장점: 20L 대용량이라 많은 양의 요리도 문제없어요. 스팀 기능으로 겉바속촉은 기본, 식은 음식도 촉촉하게 데울 수 있거든요. 게다가 자동세척 기능까지 있어서 설거지 걱정을 덜어줘요. 올스텐이라 내구성도 좋더라고요. 단점: 가격대가 높은 편이라 초기 부담이 있을 수 있어요. 크기가 커서 주방 공간을 좀 차지할 수도 있더라고요. 지금 최저가 확인하기 2. 쉘퍼 비저블 대용량 에어프라이어 4L 이 제품은 깔끔한 디자인에 4L라는 용량으로 신혼부부나 2~3인 가구에 딱이라더라구요. 특히 이름처럼 비저블, 그러니까 속이 보여서 요리되는 과정을 직접 확인할 수 있다는 게 큰 장점이에요. 음식이 타는지 안 타는지 계속 열어볼 필요 없어서 정말 편하거든요. 장점:"
      },
      {
        "url": "https://honeyranking.com/2026-09-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4/",
        "finalUrl": "https://honeyranking.com/2026-09-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4/",
        "domain": "honeyranking.com",
        "status": 200,
        "ok": true,
        "title": "에어프라이어 고르는 법: 바닥 치수·재질·설치 여유·소음 비교 | 꿀랭킹",
        "error": null,
        "ms": 87,
        "jsonLdCount": 4,
        "jsonLdTypes": [
          "BlogPosting",
          "Organization",
          "WebPage",
          "ImageObject",
          "ItemList",
          "ListItem",
          "Thing",
          "FAQPage",
          "Question",
          "Answer",
          "BreadcrumbList"
        ],
        "hasFaqPage": true,
        "hasArticle": true,
        "hasTable": true,
        "tableCount": 1,
        "hasCanonical": true,
        "canonical": "https://honeyranking.com/2026-09-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4/",
        "hasMetaDescription": true,
        "metaDescriptionLength": 82,
        "hasOgTitle": true,
        "h1": "에어프라이어 고르는 법: 바닥 치수·재질·설치 여유·소음 비교",
        "questionHeadings": 3,
        "textLength": 3570,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "제휴·파트너스 활동 문구",
            "match": "파트너스 활동",
            "snippet": "…는 상품명으로 확인한 값만 담았습니다. 이 글은 쿠팡 파트너스 활동의 일환으로, 링크를 통한 구매 시 일정 수수료를 받을…"
          },
          {
            "kind": "disclosure",
            "label": "쿠팡 파트너스 문구",
            "match": "쿠팡 파트너스",
            "snippet": "…표에는 상품명으로 확인한 값만 담았습니다. 이 글은 쿠팡 파트너스 활동의 일환으로, 링크를 통한 구매 시 일정 수수료를…"
          },
          {
            "kind": "disclosure",
            "label": "커미션·수수료 안내",
            "match": "수수료를 받을",
            "snippet": "…파트너스 활동의 일환으로, 링크를 통한 구매 시 일정 수수료를 받을 수 있습니다. 에어프라이어 10개 판매 항목 비교 아…"
          },
          {
            "kind": "affiliate",
            "label": "rel=sponsored 링크",
            "match": "rel=\"sponsored\"",
            "snippet": "rel=\"sponsored\" · https://link.coupang.com/re/AFFSDP?lptag=AF3899140&subid=honeyrank&pageKey=7405872"
          },
          {
            "kind": "affiliate",
            "label": "쿠팡·파트너스 제휴 링크",
            "match": "제휴 링크",
            "snippet": "…https://link.coupang.com/re/AFFSDP?lptag=AF3899140&subid=honeyrank&pageKey=7405872679&itemId=19177957163&vendo…"
          }
        ],
        "sponsorLabels": [
          "제휴·파트너스 활동 문구",
          "쿠팡 파트너스 문구",
          "커미션·수수료 안내",
          "rel=sponsored 링크",
          "쿠팡·파트너스 제휴 링크"
        ],
        "sponsorSnippet": "…는 상품명으로 확인한 값만 담았습니다. 이 글은 쿠팡 파트너스 활동의 일환으로, 링크를 통한 구매 시 일정 수수료를 받을…",
        "year": 2026,
        "yearSource": "published_time",
        "isIframeShell": false,
        "textSample": "에어프라이어 고르는 법: 바닥 치수·재질·설치 여유·소음 비교 | 꿀랭킹 본문으로 바로 가기 꿀랭킹 상품 비교 · 구매 가이드 메뉴 상품 비교 카테고리 구매 가이드 단가 계산기 상품명 또는 구매 질문 검색 검색 홈 / 가전 에어프라이어 고르는 법: 바닥 치수·재질·설치 여유·소음 비교 꿀랭킹 작성 2026.09.07 내용 수정 2026.12.10 에어프라이어는 무엇부터 보고 고르나요? 한 번에 조리할 양에 맞는 용량(L)과 바스켓형·오븐형·유리형 구조를 먼저 정하고, 놓을 자리 크기를 확인하세요. 같은 이름도 색상·용량 옵션에 따라 가격이 다를 수 있습니다. 아래 금액은 수집 당시 기록이며 조리 결과와 소음은 시험하지 않았습니다. 판매 항목 구성 비교표 --> 원문 발행일 2026.09.07 발행 후 90일 이상 경과 아래 쿠팡 목록에는 최초 가격 확인일이 기록되어 있지 않습니다. 기존 목록의 가격은 당시 판매 옵션 기준입니다. 현재 가격과 배송·할인 조건은 판매 페이지에서 확인하세요. 가격을 비교할 때 확인할 점 글의 내용 수정일과 가격 확인일은 다를 수 있습니다. 같은 용량·묶음·옵션을 선택하고, 배송비와 쿠폰을 반영한 최종 결제액을 비교하세요. 용량·수량당 가격 계산하기 → 에어프라이어 10개 판매 항목의 구성 표기를 정리했습니다. 같은 이름도 선택 옵션이 다를 수 있으므로 독립 모델 수나 성능 순위로 해석하지 마세요. 아래 표에는 상품명으로 확인한 값만 담았습니다. 이 글은 쿠팡 파트너스 활동의 일환으로, 링크를 통한 구매 시 일정 수수료를 받을 수 있습니다. 에어프라이어 10개 판매 항목 비교 아래 금액은 기존 수집 당시의 기록입니다. 정확한 가격 수집일은 저장 자료에서 확인되지 않아 현재 가격으로 표시하지 않습니다. 제품명에 포함된 구성만 옮겼으며, 미확인 표시는 해당 기능이나 구성이 없다는 뜻이 아닙니다. 현재 옵션·총액·재고는 판매 페이지에서 확인하세요. 상품군·옵션과 수집 당시 가격 비교 상품·판매 항목 상품명에 표시된 구성·규격 수집 당시 가격 홈플래닛 에어프라이어 2L 2L 표기 30,890원 OYEAH 저소음 에어프라이어 4.5L 가정용 AF- 4501 즉시발열 간편세척 4.5L / AF-4501 표기 37,800원 홈플래닛 에어프라이어 5L 5L 표기 39,990원 OYEAH 저소음 에어프라이어 5.0L 시각화 대용량 5.0L / 시각화 표기 47,300원 OYEAH 저소음 에어프라이어 5.0L 시각화 대용량, 블랙 5.0L / 시각화 / 블랙 표기 49,800원 최신형 에어프라이어 유리 글라스 대용량 저소음 5.5L 5.5L / 유리 글라스 표기 89,700원 리빙웰 스텐 에어프라이어 대용량 16리터 AF16, 블랙, AF16 16L / AF16 / 블랙 149,000원 리빙웰 스텐 에어프라이어 대용량 16리터 AF16, 화이트, AF16 16L / AF16 / 화이트 149,000원 리빙웰 올스텐 304 NEW 업그레이드 글라스 에어프라이어 조리 식사 냉장보관까지 한번에 /4.5L+2.5L/GL880 네이비, 네이비, GL880 new 4.5L + 2.5L / GL880 new / 네이비 179,000원 최신형 리빙웰 30L 특대용량 올스텐 에어프라이어 AF300, AF300 30L / AF300 표기 260,000원 구매 전에 비교할 항목 용량과 바닥 치수: L 표기와 함께 조리통의 가로·세로 또는 지름을 확인하세요. 용량만으로 몇 인분을 한 번에 조리할 수 있다고 단정하지 않습니다. 재질: 본체·내부·바스켓의 소재를 나누어 확인하세요. 가격대만으로 코팅 종류·수명·달라붙음 정도를 예측하지 않습니다. 설치 여유: 제품 외형 치수와 해당 모델 설명서의 배기·주변 여유 공간을 확인하세요. 모든 모델에 같은 간격을 적용하지 않습니다. 관리와 소음: 부품별 세척 방법과 식기세척기 허용 여부는 제조사 안내를 따르세요. 저소음 표기는 수집 상품명이며 동일 조건에서 측정한 비교 수치가 아닙니다. 비교 1 홈플래닛 에어프라이어 2L 30,890 원 현재 옵션·가격 확인하기 비교 2 OYEAH 저소음 "
      }
    ]
  },
  "beauty-masks-best-general-2": {
    "auditedAt": "2026-12-23T05:40:00.000Z",
    "source": "genrank-api-v2-screen",
    "results": [
      {
        "url": "https://blog.naver.com/cooolca/224518461814",
        "finalUrl": "https://m.blog.naver.com/cooolca/224518461814",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "마스크팩 추천 제로이드 수딩 세럼 마스크 내돈내산 후기 : 네이버 블로그",
        "error": null,
        "ms": 502,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 4086,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2026,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "마스크팩 추천 제로이드 수딩 세럼 마스크 내돈내산 후기 : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 쿨카의 슬기로운 생활 검색 MY메뉴 열기 라이프 마스크팩 추천 제로이드 수딩 세럼 마스크 내돈내산 후기 쿨카 2026. 12. 16. 9:38 이웃추가 본문 기타 기능 마스크팩 한 장 붙였다가 다음 날 아침에 좁쌀 올라온 경험, 다들 한 번쯤 있으시죠? T_T 저는 피부가 예민한 편이라 이런 일이 생각보다 자주 있었어요. ​ 그래서 마스크팩은 &quot;싸고 많이 주는 것&quot;보다 &quot;내 피부에서 탈 안 나는 것&quot;이 제일 중요하더라고요. 그렇게 정착한 게 바로 제로이드 수딩 시트 마스크(수딩 세럼 마스크팩)예요. ​ 오늘은 제로이드 수딩 마스크팩을 쓰면서 느낀 점을 솔직하게 풀어 볼게요. 좋은 점도 있고, 손 떨리는 단점도 하나 있어서 그것까지 같이 공유해 봅니다. ㅎㅎ ​ 👉 상품 자세히 보기 [5매입] 제로이드 수딩 세럼 마스크 | 올리브영 대한민국 NO.1 헬스&amp;뷰티 스토어 OLIVEYOUNG oy.run ​ 예민한 피부한테 마스크팩이 왜 어렵나? ​ 피부가 예민하면 마스크팩이 은근 복불복이에요. 에센스가 듬뿍 들어 있어서 촉촉하겠다 싶어서 붙였는데 떼고 나면 얼굴이 화끈거리거나, 며칠 뒤에 트러블이 올라오는 거죠 -_-; 문제는 이게 써 보기 전엔 모른다는 거예요. 후기가 아무리 좋아도 내 피부에 맞는지는 직접 붙여 봐야 알고 안 맞으면 그 뒤로 며칠은 진정시키느라 고생하고요. 그러다 보니 저는 새 마스크팩 사는 게 늘 조심스러웠어요. 대용량으로 싸게 샀다가 안 맞으면 남은 건 그대로 서랍행이니까 그것도 돈 낭비고요. 결국 예민한 피부한텐 한 장에 얼마냐보다 &quot;트러블 안 나고 끝까지 쓸 수 있냐&quot;가 훨씬 중요하더라고요. ​ 제로이드 수딩 시트 마스크는 이런 제품! 제로이드는 민감하고 건조한 피부용 제품으로 유명한 브랜드예요. ​ 수딩 시트 마스크도 민감한 피부도 편안해지는 민감피부 케어 라인으로 나온 제품이에요. 구성은 한 박스에 27ml짜리 시트 5장이 들어 있어요. 한 장에 27ml면 에센스가 꽤 넉넉한 편이라 붙이는 동안 시트가 금방 마르지 않아서 좋습니다. ​ 제로이드 마스크팩은 거즈 시트라서 꺼내보면 엄청 얆고 부들부들한데 그 안에 에센스가 가득 머금고 있어요. ​ 에센스머금은 시트가 엄청 쫀득해서 펼때 좀 어렵게 느껴질 정도에요. ​ 다른 마스크팩은 쓸 때마다 &quot;이번엔 괜찮으려나...&quot; 불안 불안했는데 이건 그런 걱정 없이 그냥 편하게 붙이게 되더라고요. 예민한 피부를 위해 만든 마스크라 그런지 제 피부랑 잘 맞는 것 같아요. ​ 예민한 피부 가진 분들은 아실 거예요. &quot;좋다&quot;보다 &quot;아무 일도 안 일어났다&quot;가 얼마나 큰 칭찬인지 ㅋㅋ 트러블 안 나는 마스크팩 하나 찾아 놓으면 진짜 마음이 편해요. ​ 피부가 영~ 안 좋은 날 꺼내 써요 ​ 저는 이 마스크팩을 매일 쓰진 않아요. 대신 피부가 지치고 예민해졌다 싶은 날, 그날 딱 한 장 꺼내서 붙여요. 예를 들면 이런 날이요. 찬 바람 맞고 들어와서 얼굴이 당기고 푸석할 때 피곤이 쌓여서 피부가 칙칙하고 거칠어 보일 때 요즘처럼 난방 틀어서 실내가 건조할 때 아침에 거울 봤는데 &quot;아 오늘 피부 진짜 영 아니네...&quot; 싶을 때요. ​ 이럴 때 한 번 해 주면 진짜 너무 좋아요. 지쳐 있던 피부가 한결 편안해지는 느낌이라 피부 안 좋은 날 이거 하나 믿고 붙이게 돼요. 제가 이 마스크팩을 계속 쓰는 이유가 여기 있어요. 저렴한 마스크팩 했을 때랑 비교하면 확실히 느껴지는 게 달라요. 그냥 촉촉하다에서 끝나는 게 아니라, 피부가 좀 진정됐다는 느낌이 들어서 마음에 쏙 들더라고요~ ​ 겨울엔 특히 손이 자주 가요 ​ 요즘 같은 겨울엔 피부가 지치는 날이 확실히 많아져요. 밖은 찬 바람에 건조하고, 안은 난방 때문에 또 건조하고... 하루에도 몇 번씩 온도 차를 겪으니 피부도 힘들 수밖에 없죠 T_T 이럴 때 예민한 피부는 평소 잘 "
      },
      {
        "url": "https://blog.naver.com/doview/224500084902",
        "finalUrl": "https://m.blog.naver.com/doview/224500084902",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "지금 필요한 마스크팩 추천, 상황별 마스크팩 추천해요! | 수분 팩, 진정 쿨링 팩, 피지조절 모공 팩, 화이트닝 팩, 슬리핑 팩, 중요한 날 준비 팩 : 네이버 블로그",
        "error": null,
        "ms": 799,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 2035,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2026,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "지금 필요한 마스크팩 추천, 상황별 마스크팩 추천해요! | 수분 팩, 진정 쿨링 팩, 피지조절&amp;모공 팩, 화이트닝 팩, 슬리핑 팩, 중요한 날 준비 팩 : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 도뷰 검색 MY메뉴 열기 뷰티꿀팁 지금 필요한 마스크팩 추천, 상황별 마스크팩 추천해요! | 수분 팩, 진정 쿨링 팩, 피지조절&amp;모공 팩, 화이트닝 팩, 슬리핑 팩, 중요한 날 준비 팩 도뷰 2026. 12. 3. 16:10 이웃추가 본문 기타 기능 마스크팩은 많이 사 두는데 막상 쓸 때는 손에 잡히는 대로 붙이게 되죠. 그런데 그날 피부 상태에 맞는 팩을 고르면 같은 15분이라도 느낌이 꽤 달라요. ​ 마스크팩은 비싼 것보다 그날 피부에 필요한 성분을 고르는 게 먼저예요. 상황별로 어떤 팩을 고르면 좋은지 정리해 볼게요. ​ ​ ​ ​ ​ 건조해서 당길 때는 수분 시트팩 ​ 세안 후 얼굴이 당기고 화장이 들뜬다면 수분 시트팩 이 가장 무난해요. 히알루론산, 판테놀, 글리세린처럼 수분을 잡아 주는 성분이 앞쪽에 적힌 제품을 고르세요. ​ 시트는 15~20분 정도만 붙이고 떼어 주세요. 너무 오래 붙여 시트가 마르면 오히려 피부의 수분을 가져갈 수 있어요. 남은 에센스는 목까지 가볍게 두드려 흡수시키면 돼요. 세안 후 얼굴이 당기고 화장이 들뜬다면 수분 시트팩 ​ ​ ​ ​ ​ 붉고 예민할 때는 진정 팩 ​ 피부가 쉽게 붉어지거나 화끈거리는 날에는 병풀(시카), 알로에, 판테놀이 들어간 진정 팩 ​ 이 잘 맞아요. 향료나 알코올이 적은 제품이 부담이 덜해요. ​ 진정 팩은 냉장고에 잠깐 넣어 두었다가 쓰면 시원한 느낌이 더해져요. 다만 따갑거나 가려운 느낌이 들면 바로 떼고 미지근한 물로 헹궈 주세요. ​ 진정 팩을 쓴 날에는 각질 제거나 레티놀처럼 자극이 될 수 있는 단계는 하루 쉬어 가는 게 좋아요. ​ ​ ​ ​ 모공과 피지가 신경 쓰일 때는 클레이 팩 ​ 코와 이마가 번들거리고 모공이 도드라져 보이면 클레이(진흙) 워시오프 팩 을 써 보세요. 피지를 흡착하는 타입이라 개운한 느낌이 들어요. ​ 건조해질 수 있으니 얼굴 전체보다 T존에만 얇게 바르고, 주 1~2회 정도로 충분해요. 완전히 말라 갈라지기 전에 씻어 내고, 씻은 뒤에는 꼭 수분 크림으로 마무리해 주세요. ​ ​ ​ ​ ​ 칙칙해 보일 때는 브라이트닝 팩 ​ 피곤해 보이고 안색이 어두운 날에는 나이아신아마이드나 비타민C 유도체가 들어간 브라이트닝 팩 ​ 을 골라 보세요. 꾸준히 쓰면 피부 톤이 한결 정돈돼 보여요. ​ 각질이 많은 날에는 각질을 먼저 가볍게 정리한 뒤 붙이면 성분이 더 고르게 닿아요. ​ 비타민 계열 성분은 사람에 따라 자극이 느껴질 수 있으니 처음에는 짧게 붙여 보고 괜찮으면 시간을 늘려 주세요. ​ ​ ​ ​ ​ 자기 전에는 크림 팩이나 슬리핑 팩 ​ 하루 종일 히터 바람을 맞은 날에는 시트팩 대신 크림 팩이나 슬리핑 팩 이 편해요. 스킨케어 마지막 단계에 크림처럼 도톰하게 바르고 자면 돼요. ​ 베개에 묻지 않도록 바르고 10분쯤 지난 뒤 눕는 게 좋아요. 아침에 미지근한 물로 가볍게 세안하면 피부가 한결 부드럽게 느껴져요. 건조한 볼과 입가에는 조금 더 두껍게 발라 주세요. ​ ​ ​ ​ ​ 중요한 날 전날에는 익숙한 팩으로 ​ 약속이나 촬영이 있는 날 전날에는 새 제품을 처음 써 보기보다 이미 써 봐서 잘 맞았던 팩 ​ 을 고르는 게 안전해요. 갑자기 트러블이 올라오면 다음 날 화장으로 가리기 어렵거든요. ​ 전날 밤 수분 시트팩으로 촉촉하게 채워 두면 아침 베이스도 훨씬 잘 밀착돼요. ​ ​ ​ 마스크 팩이 평소에 잘 맞는 팩이어도 상황에 맞게 쓰면 에스테틱을 다녀온 듯 더 효과적으로 피부 관리를 할 수 있어요. ​ 매일 붙이기보다 피부 상태에 맞춰 주 2~3회 꾸준히 쓰는 것이 더 효과적인 습관이에요. 오늘 내 피부에는 어떤 팩이 필요한지 먼저 살펴보세요. ​ ​ ​ ​ ​ ​ #마스크팩추천 #상황별마스크팩 #시트팩 #수분팩 #진정팩 #시카팩 #클레이팩 #모공팩 #브라이트닝팩 #슬리핑팩 #크림팩 #마스크팩"
      },
      {
        "url": "https://blog.naver.com/insightera8/224519521518",
        "finalUrl": "https://m.blog.naver.com/insightera8/224519521518",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "마스크팩 추천 순위 TOP 6｜2026년 올리브영 인기 제품부터 수분·진정·탄력 관리까지 : 네이버 블로그",
        "error": null,
        "ms": 803,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": true,
        "tableCount": 2,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 18228,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2026,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "마스크팩 추천 순위 TOP 6｜2026년 올리브영 인기 제품부터 수분·진정·탄력 관리까지 : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 the ERA of INSIGHT, 8chapters. 'insightra_8' 검색 MY메뉴 열기 FASHION 마스크팩 추천 순위 TOP 6｜2026년 올리브영 인기 제품부터 수분·진정·탄력 관리까지 insightra 2026. 12. 16. 23:36 이웃추가 본문 기타 기능 ​ 2026년 올리브영 인기 제품부터 수분·진정·탄력 관리까지 ​ ​ 피부가 유독 푸석해 보이는 날, 비싼 화장품보다 먼저 손이 가는 것이 있습니다. 바로 마스크팩입니다. 그런데 막상 올리브영에 가면 이야기가 달라집니다. 메디힐부터 바이오던스, 아비브, 토리든까지. 종류는 너무 많고, 제품마다 내세우는 성분과 기능도 제각각입니다. 수분 충전이 필요한 건지, 피부 진정이 먼저인지, 아니면 탄력과 광채 관리에 집중해야 하는 건지. 잘못 고르면 냉장고에 쌓이는 건 마스크팩이고, 정작 피부는 그대로일 수 있습니다. 그래서 준비했습니다. 2026년 최신 인기 순위와 소비자 평가를 바탕으로 살펴보는 마스크팩 추천 TOP 6. 판매량과 리뷰, 제품의 특성, 가격대까지 함께 살펴보고 어떤 피부 고민에 어떤 제품이 어울리는지 정리했습니다. 오늘 소개하는 제품 중에는 이미 수십만 건 이상의 리뷰가 쌓인 스테디셀러도 있고, 최근 뷰티 시장에서 주목받는 제품도 있습니다. 마스크팩 쇼핑 전에 딱 5분만 투자해 보세요. 🏆 2026 마스크팩 추천 순위 TOP 6 먼저 전체 순위부터 살펴보겠습니다. 순위 제품 주요 추천 포인트 1위 메디힐 에센셜 마스크 데일리 관리·가성비 2위 바이오던스 리얼 딥 마스크 집중 보습·겔 마스크 3위 아비브 껌딱지 시트 마스크 어성초 피부 진정 관리 4위 토리든 다이브인 마스크 수분 공급 5위 셀퓨전씨 포스트 알파 시카 쿨링 마스크 쿨링·진정 관리 6위 메디힐 마데카소사이드 에센셜 마스크 피부 흔적·진정 관리 ※ 순위는 단일 기관의 공식 통합 순위가 아닙니다. 올리브영 판매 순위, 글로우픽 소비자 평가, 제품 특성과 가격 등을 종합한 에디토리얼 추천 순위입니다. 1위. 메디힐 에센셜 마스크 마스크팩 입문자부터 꾸준한 데일리 관리까지. 가장 먼저 살펴볼 만한 스테디셀러. ​ ​ 마스크팩 시장에서 메디힐이라는 이름은 꽤 특별합니다. 한때 잠깐 유행하고 사라지는 제품이 아니라, 오랜 기간 소비자들의 선택을 받아온 대표적인 브랜드이기 때문입니다. 특히 메디힐 에센셜 마스크는 다양한 피부 고민에 맞춰 선택할 수 있는 라인업이 장점입니다. 수분 관리부터 진정, 보습까지 원하는 방향에 따라 제품을 고를 수 있다는 점에서 활용도가 높습니다. 무엇보다 눈여겨볼 부분은 실제 판매 데이터입니다. 2026년 12월 7일부터 13일까지 집계된 올리브영 시트팩 주간 베스트에서 메디힐 에센셜 마스크 기획 제품이 1위를 기록했습니다. 해당 제품군은 누적 리뷰도 60만 건 이상으로 집계됐습니다. 이 정도면 단순한 일시적 유행으로 치부하기는 어렵겠죠. 이런 분들에게 추천합니다. 마스크팩을 처음 구매하는 분 부담 없는 가격으로 꾸준히 관리하고 싶은 분 여러 종류 중 피부 고민에 맞춰 선택하고 싶은 분 한 줄 평가: 특별한 한 방보다는 꾸준히 손이 가는 기본기 좋은 선택지. 2위. 바이오던스 리얼 딥 마스크 요즘 겔 마스크가 주목받는 이유를 알고 싶다면 이 제품을 살펴보세요. 최근 마스크팩 시장에서 눈에 띄는 변화 중 하나는 겔 타입 마스크의 존재감입니다. 그 중심에 있는 제품이 바로 바이오던스 리얼 딥 마스크입니다. 일반적인 에센스 시트 마스크와는 다른 겔 타입의 사용감을 선호하는 소비자들에게 주목받고 있습니다. 특히 콜라겐, 세라놀, PDRN 등 다양한 라인업을 갖추고 있어 원하는 관리 방향에 따라 선택할 수 있습니다. 2026년 12월 7일부터 13일까지의 올리브영 시트팩 주간 순위에서도 2위를 기록했습니다. 소비자 리뷰와 시장 내 관심도 역시 꾸준히 확인되는 제품입니다. 다만 한 가지 기억할 점이 있습니다. 콜라겐 마스"
      },
      {
        "url": "https://blog.naver.com/jiyeon9957/224520053815",
        "finalUrl": "https://m.blog.naver.com/jiyeon9957/224520053815",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "메디힐 데일리 솔루션 마스크3종후기 : 네이버 블로그",
        "error": null,
        "ms": 424,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 2773,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "제휴·파트너스 활동 문구",
            "match": "파트너스 활동",
            "snippet": "…11:57 이웃추가 본문 기타 기능 이 게시물은 쿠팡 파트너스 활동의 일환으로 이에 따른 일정액의 수수료를 제공받습니다…"
          },
          {
            "kind": "disclosure",
            "label": "쿠팡 파트너스 문구",
            "match": "쿠팡 파트너스",
            "snippet": "…7. 11:57 이웃추가 본문 기타 기능 이 게시물은 쿠팡 파트너스 활동의 일환으로 이에 따른 일정액의 수수료를 제공받습…"
          },
          {
            "kind": "affiliate",
            "label": "쿠팡·파트너스 제휴 링크",
            "match": "제휴 링크",
            "snippet": "…https://link.coupang.com/a/jwYjadVjGK…"
          }
        ],
        "sponsorLabels": [
          "제휴·파트너스 활동 문구",
          "쿠팡 파트너스 문구",
          "쿠팡·파트너스 제휴 링크"
        ],
        "sponsorSnippet": "…11:57 이웃추가 본문 기타 기능 이 게시물은 쿠팡 파트너스 활동의 일환으로 이에 따른 일정액의 수수료를 제공받습니다…",
        "year": 2026,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "메디힐 데일리 솔루션 마스크3종후기 : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 져니의 일상 브이로그 검색 MY메뉴 열기 게시판 메디힐 데일리 솔루션 마스크3종후기 라떼한져니 2026. 12. 17. 11:57 이웃추가 본문 기타 기능 이 게시물은 쿠팡 파트너스 활동의 일환으로 이에 따른 일정액의 수수료를 제공받습니다 ​ ​ ​ ​ 안녕하세요 라떼한 져니예요👋 ​ 오늘은 제가 최근에 쿠팡에서 내돈내산한 마스크팩인 매디힐 데일리 솔루션 마스크팩입니다❤️ 저는 피부관리는 팩을 이용해 자주 관리를 해주고 있는데요 매번 피부과 가기에는 돈과 시간이 부족하잖아요~ 적은 비용과 시간으로 꿀 피부를 만들 수 있는 방법은 마스크팩인 것 같아요!ㅎㅎ 그래서 자주 사용하고 있어요~ ​ 마침! 마스크팩을 다 써서 무슨 팩을 사지? 하다가 쿠팡에 판매순위1위길래 주문을 했는데 ​ 워낙 메디힐 제품은 유명하기도 해서 전에도 몇 번 사용해 본 경험이 있어서 믿고 구매했습니다~! ​ 30팩에 할인가로 22,500원으로 구입했고, 원가는 4,5000이더라고? 저렴하게 구입해서 마음에 들었어요! 종류는 3 가지고 ​ 파란색, 초록색, 보라색 이렇게 들어있었고 각 10개씩 들어 있어요! 넉넉하게 있으니 마음이 편해지는군! 색 별로 기능도 다른데요~ ​ 💙 1. 메디힐 히알루 모이스트 에센스 마스크 ​ 핵심 키워드 : 히알루론산 5X / 촉촉한 수분광 / 수분 밸런싱 ​ 첫 번째는 파란색 패키지의 히알루 모이스트 에센스 마스크예요. ​ 이 제품은 피부 속까지 촉촉하게 수분을 채워주고 건조한 피부를 편안하게 관리하는 데 초점을 맞춘 수분 마스크팩입니다. ​ 주요 특징은 HYALU 5X COMPLEX 성분을 활용한 수분 케어예요. ​ 히알루론산은 수분을 끌어당기고 유지하는 데 도움을 주는 보습 성분으로 잘 알려져 있는데요. ​ 피부가 건조하면 피부 표면이 푸석해 보이고 화장이 들뜨거나 피부가 당기는 느낌이 들 수 있죠. ​ 이럴 때 수분 마스크팩으로 피부에 보습을 더해주면 촉촉하고 유연한 피부 컨디션을 관리하는 데 도움이 됩니다. ​ 이런 분들께 추천해요! ​ * 세안 후 피부 당김이 심한 분 * 피부가 푸석하고 건조해 보이는 분 * 속 건조가 신경 쓰이는 분 * 촉촉하고 수분감 있는 피부 표현을 원하는 분 * 메이크업 전에 피부 보습 관리가 필요한 분 💚 2. 메디힐 더블 카밍 워터 마스크 ​ 핵심 키워드 : 쑥 &amp; 시카 / 더블 카밍 / 진정 밸런싱 ​ 두 번째는 초록색 패키지의 더블 카밍 워터 마스크예요. ​ 이 제품은 외부 환경이나 여러 자극으로 인해 예민해진 피부를 촉촉하게 관리하는 진정 중심의 마스크팩입니다. ​ 핵심 성분은 쑥과 시카예요. ​ 쑥은 피부 컨디셔닝 성분으로 활용되며, 시카는 병풀 유래 성분을 가리키는 말로 피부 진정 케어 제품에 자주 사용됩니다. ​ 두 가지 성분을 중심으로 피부를 부드럽게 관리하고 수분 밸런스를 맞추는 데 초점을 두고 있어요. ​ 피부가 쉽게 붉어지거나 컨디션이 떨어졌을 때는 무리한 각질 관리나 강한 기능성 제품보다는 피부에 부담을 줄이고 보습을 챙기는 관리가 중요하죠. ​ 더블 카밍 워터 마스크는 촉촉한 워터 에센스를 바탕으로 피부 진정과 수분 케어를 함께 하고 싶은 분들에게 잘 어울리는 제품입니다. ​ 이런 분들께 추천해요! ​ * 피부가 쉽게 예민해지는 분 * 외부 환경으로 피부 컨디션이 떨어진 분 * 피부 진정 관리가 필요한 분 * 건조함과 민감함이 함께 고민인 분 * 순한 느낌의 수분 진정 마스크팩을 찾는 분 💜 3. 메디힐 펩타 리프팅 앰플 마스크 ​ 핵심 키워드 : 펩타이드 6X / 탄력 충전 / 탄력 밸런싱 ​ 세 번째는 보라색 패키지의 펩타 리프팅 앰플 마스크예요. ​ 앞의 두 제품이 수분과 진정에 초점을 맞췄다면, 이 제품은 피부 탄력 관리에 집중한 마스크팩입니다. ​ 핵심 성분은 PEPTIDE 6X COMPLEX예요. ​ 펩타이드는 여러 아미노산이 연결된 성분으로, 화장품에서는 피부 컨디셔닝과 탄력 관리 목적으로 활용됩니다. ​ 나이가 들수록 피부 탄력이 떨어지고 "
      },
      {
        "url": "https://blog.naver.com/msshosi/222317498180",
        "finalUrl": "https://m.blog.naver.com/msshosi/222317498180",
        "domain": "blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "올리브영마스크팩추천 메디힐 티트리라인업 수부지 위한 진정최강템 : 네이버 블로그",
        "error": null,
        "ms": 929,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 4742,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2021,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "올리브영마스크팩추천 메디힐 티트리라인업 수부지 위한 진정최강템 : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 미의 블로그 검색 MY메뉴 열기 뷰티 올리브영마스크팩추천 메디힐 티트리라인업 수부지 위한 진정최강템 뷰스타 미의 2021. 4. 21. 8:36 이웃추가 본문 기타 기능 ​ 날씨 탓을 해야 하는지, 환경 탓을 해야 하는지 미세먼지와 변한 계절로 인해 안 그래도 예민한 수부지 피부가 더 민감해져서 피부 속진정이 필요할 거 같아서 올리브영마스크팩추천받은 제품과 함께 진정패드까지 만나봤어요. ​ 이번에 만나본 라인은 메디힐 연구소만의 독점 티트리 카밍 바이옴! 청정 제주산 티트리를 28일간 대나무통에서 숙성시켰다고 하더라고요. ​ 피부 진정에 도움을 줄 수 있는 숙성된 제주 티트리에 피부 스트레스를 위한 특허 유산균까지 더해진 진정최강템이랍니다. 유효 성분 손실이 적은 최적의 온도에서 200시간 동안 천천히 추출해내기까지! ​ 민감해진 피부를 위한 집중 진정 솔루션을 자랑하는 메디힐 티트리 제품 3종을 지금부터 한 번 소개할게요. ​ 메디힐 티트리 카밍 에센스 패드 50매 / 130ml 요즘 닦토가 유행인 것처럼 전부터 올리브영 진정패드에 관심이 많이 가더라고요. 메디힐 티트리 마스크팩이 패드로 나왔다고 해서 전부터 눈길이 갔었어요. ​ 이번에 만나본 녀석은 화해 설문단 291인이 2주간 사용 후 평가도 했는데 제품 만족도와 진정도, 수분감 평가 결과가 전부 90%가 넘더라고요. ​ 피부 고민을 간편하게 케어해주는 진정최강템이라서 기대하고 사용하기 시작했어요. ​ ​ 티트리라인업 중 하나인 올리브영 진정패드는 양쪽 면이 달라서 부드러운 진정순면으로는 집중 진정 케어뿐만 아니라 엠보싱 면으로는 거칠어진 피부 결 정돈이나 각질 케어까지 할 수 있어서 더욱 마음에 들었어요. ​ ​ 자연 유래 성분이 95% 함유된 제품이라 그런지 초록 초록한 용기에서부터 자연이 느껴지는 느낌이랍니다. ​ ​ 민감성피부에 가깝다 보니 피부에 닿는 제품들은 꼭 사용하기 전에 성분도 확인해보는 편인데요. ​ 이건 확인해보니 트리플 티트리 레시피를 자랑하고 있더라고요. ​ 촉촉 진정에 좋은 티트리잎수 10,000ppm으로 순한 수분 케어를 돕고, 매끈 진정에 좋다는 티트리잎콤플렉스* 1,000ppm으로 피지와 피부 밸런스 케어를, 그리고 힐링 진정을 위한 티트리잎오일 70ppm으로 피부 스트레스 케어까지! ​ 뿐만 아니라 흰버드나무껍질추출물과 파파인, PHA 함유로 마일드필링을, 걱정하던 인공항료와 인공색소도 무첨가로 순한 포뮬러까지 자랑하고 있어요. ​ ​ (주)더마코스메틱 피부과학연구소에서 2021.06.15~06.23 피부 자극 테스트도 완료하였더라고요. (시험 대상자: 선정 기준에 부합하고, 제외 기준에 해당하지 않는 30명) ​ 닦토용으로만 쓰는 게 아니라 진정이 필요한 부위에 올려 집중 케어를 하기도 해서 붙이는 팩처럼 사용이 가능하다 보니 이것 또한 올리브영마스크팩추천 제품 중 하나랍니다. ​ ​ 올리브영 진정패드는 패드를 좀 더 위생적이고 편하게 하나씩 쉽게 떼어내서 사용할 수 있도록 집게도 내장되어 있어요. ​ ​ 캡을 돌려서 열어서 보이는 실링지는 제거 후 열고 닫기 간편한 원터치 캡만 닫고 열며 사용합니다. ​ 제품 용기에는 개봉 날짜를 기록하는 공간도 있어서 꼼꼼하고 건강하게 개봉 날짜를 기록하여 맘 편히 사용할 수도 있답니다. ​ ​ 제가 기존에 사용하던 패드들은 이렇게 에센스가 가득하지 않았어요. 그래서 패드가 금방 마르고 피부에 닿는 느낌도 촉촉하지 않아서 별로였거든요. 올리브영 진정패드는 티트리 에센스에 풍덩! 빠졌다는 표현이 어울리겠네요. ​ ​ 토너패드와 에센스팩으로 모두 사용할 수 있게끔 액상을 넉넉하게 담았답니다. ​ ​ 올리브영마스크팩으로도 알려진 요 녀석은 에센스를 듬뿍 머금은 진정순면으로는 집중 케어가 필요한 부위에 올려서 에센스팩으로 사용하고, 3D 입체 엠보싱으로는 피부의 굴곡진 부위까지 꼼꼼하게 닦아서 거칠어진 피부결이나 각질케어가 필요한 부위에 토너 패드로 사용하고 있는데 한 번 보여드릴"
      },
      {
        "url": "https://m.blog.naver.com/pparksomin/223766473256",
        "finalUrl": "https://m.blog.naver.com/pparksomin/223766473256",
        "domain": "m.blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "마스크팩추천 수분 진정케어 선택 : 네이버 블로그",
        "error": null,
        "ms": 653,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 2359,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2025,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "마스크팩추천 수분 진정케어 선택 : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 썸블리 뷰티시크릿 검색 MY메뉴 열기 썸블리 누구? 마스크팩추천 수분 진정케어 선택 썸블리 2025. 2. 20. 9:00 이웃추가 본문 기타 기능 ​ 뷰티유튜버 썸블리 입니다 ​ 요즈음 뒤죽박죽인 피부 컨디션 때문에 외출해서 매일 사용하고 있는 마스크팩추천 제품을 알아보다보면 시중에 다양하게 출시되어 있는 제품들 때문에 어떤걸 구매할지 망설이게 되더라고요 ​ 저같은 경우 지금 가장 고민인 피부진정,수분장벽 케어에 도움이되고 1일1팩을 해도 부담없는 가성비템을 선택하고 있습니다 ​ 제품 선택하는 이유 정말 다양한 시중에 다양한 마스크팩추천 제품들 중 제가 택한건 바로 올리브영에서 항상 상위 랭킹되어 있는 메디힐 마데카소사이드 에센셜 타입이에요! ​ 올영의 몇 안되는 1만원 이하의 추천템이기도 하고 스킨케어 맛집으로 유명하여 소비자 리뷰가 33만개가 넘는 오랜시간 사랑받고 있는 아이템이죠 ​ ​ ​ 1일1팩을 하다보면 매일 사용해야하니 소비자 입장에선 가격면에서도 신경이 쓰일 수 밖에 없는데 10매 구성이 9,900원이고 상시 50% 프로모션 중이기에 장당 생각해보면 900원대이기에 가성비로 이만한게 없는 마스크팩 추천 제품이더라고요 ​ 다시 돌아오게 만드는 제품력 올리브영만 가도 정말 다양한 마스크팩추천 제품들이 많아서 저도 사용 안해본 제품이 없을 정도로 많은 아이템을 사용해 보았는데요! ​ 그래도 결국 돌아오게 만드는 메디힐 이더라고요 매일쓰기 좋은 건 물론, 오늘 보여드리는 마데카소사이드는 흔적케어와 진정으로도 엄청 유명한 성분인데 mediheal에서는 거의 장인 수준으로 잘만들기에 항상 10~20장은 쟁여놓고 쓰고 있습니다 ​ ​ 메디힐 마데카소사이드는 24년에 한번 리뉴얼이 되면서 순도를 98%까지 높이는건 물론 함께 함유되어있는 마리크로 히알루론산 성분이 더해져 있어 피부에 충분한 수분을 공급해주어 수분 피부장벽 케어까지 꼼꼼하게 신경을 쓴 조합인데요 ​ ​ 마데카소사이드 순도를 높인만큼 얼룩덜룩한 흔적케어는 물론 멜라닌 잡티와 피부톤 케어 까지 사용하면 할수록 만족스러운 마스크팩추천 제품이랍니다 ​ 시트를 꺼내주면 가지런히 접혀 있고 충분히 에센스가 흠뻑 머금고 있어 시원한 느낌이 들었는데요 ​ ​ 비건 마스크팩 추천 아이템! 메디힐 마데카소사이드는 시트는 물론 에센스 까지 모두 비건 인증이 된 제품이고 동시에 독일 더마테스트에서도 최고 등급인 EXCELLNT를 획득하였답니다 ​ 동시에 저처럼 민감피부도 안심하고 누구나 부담 없이 사용할 수 있는 저자극 성분으로 이루어져 있어서 1일1팩으로 매일 케어해주기 좋더라고요 ​ ​ ​ 실제로 피부에 사용해보면 대나무 유래 비건 시트로 결이 보이는 타입을 가지고 있는데요! ​ 특히, 어떤 얼굴형태에도 들뜸없이 깔끔하고 편안하게 밀착되는 타입이고 피부에 미끄덩하게 남아있지 않아 1년 내내 사용하기 좋은 마스크팩 추천 제품이랍니다 ​ ​ ​ ​ 시트가 충분히 에센스 성분이 가득 머금고 있던 이유는 이렇게 사용하고 제품 안을 살펴보면 충분한 양이 들어 있는걸 확인할 수 있는데요! ​ 수분감이 높은 텍스처라 얼굴 위에 사용해주어도 좋고 목이나 팔, 다리 몸쪽에 남은 잔량을 사용하여 톡톡 두들겨 흡수시켜 주시면 좋아요^^ ​ ​ ​ 처음에 마스크팩 제품을 선택할 때, 거기서 거기지 라는 생각을 가지고 있었는데 사용하면 할수록 특히 1일1팩을 하면서 차이가 확연히 느껴지더라고요 ​ 얼굴에 닿았을 때 시트의 편안한지, 흘러내리지 않고 잘 고정되는지, 제형의 밀착과 흡수는 잘 되는지 다양하게 살펴보게 되며 나에게 맞는 제품을 찾게 되는데요 ​ ​ ​ ​ 메디힐은 고르게 밀착되는건 물론 얼굴 전체적으로 들뜸없이 자석처럼 붙착되어 흘러내림 없이 고정이 되어 세밀하게 전반적인 케어가 가능하답니다 ​ 화장이 잘 받지않는 바쁜 아침 혹은 빠른 퀵 케어가 필요한 오전엔 5분정도 사용하고 시간적으로 여유가 있는 저녁에는 15분정도 사용하고 있어요 ​ ​ ​ 에센스 성분이 얼굴 전체에 고르게 모두 흡수가 "
      },
      {
        "url": "https://m.blog.naver.com/ruha_thanks/223990273392",
        "finalUrl": "https://m.blog.naver.com/ruha_thanks/223990273392",
        "domain": "m.blog.naver.com",
        "status": 200,
        "ok": true,
        "title": "미백 마스크팩 1일1팩 마스크팩 추천 진정 마스크팩 찾았어요! : 네이버 블로그",
        "error": null,
        "ms": 369,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": false,
        "metaDescriptionLength": 0,
        "hasOgTitle": true,
        "h1": "블로그",
        "questionHeadings": 0,
        "textLength": 2005,
        "sponsored": true,
        "sponsorHits": [
          {
            "kind": "disclosure",
            "label": "공정위 문구 · 제공받아",
            "match": "제공받아 작성",
            "snippet": "…웃추가 본문 기타 기능 본 포스팅은 업체로부터 상품을 제공받아 작성되었습니다 ​ ​ ​ 요즘 피부가 햇볕으로 인해서 노화…"
          }
        ],
        "sponsorLabels": [
          "공정위 문구 · 제공받아"
        ],
        "sponsorSnippet": "…웃추가 본문 기타 기능 본 포스팅은 업체로부터 상품을 제공받아 작성되었습니다 ​ ​ ​ 요즘 피부가 햇볕으로 인해서 노화…",
        "year": 2025,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "미백 마스크팩 1일1팩 마스크팩 추천 진정 마스크팩 찾았어요! : 네이버 블로그 본문 바로가기 블로그 카테고리 이동 반짝반짝 빛나는 아이 그리고 조용한 책장속에서 검색 MY메뉴 열기 일상에더하기 미백 마스크팩 1일1팩 마스크팩 추천 진정 마스크팩 찾았어요! 시가되고픈블루 2025. 8. 31. 22:55 이웃추가 본문 기타 기능 본 포스팅은 업체로부터 상품을 제공받아 작성되었습니다 ​ ​ ​ 요즘 피부가 햇볕으로 인해서 노화하고 건조하고 푸석한 느낌을 많이 받아서 영양을 줘야겠다는 생각이 자꾸만 들더라고요. 그래서 알아보다가 만난 미백 마스크팩이 바로 앰플 거꾸로 된 모양의 마스크팩, 메디힐 에센셜 마스크인데요! 저는 두 가지 제품을 만나보았는데, 피부의 상태에 따라 바꾸어 사용하니 더욱 좋더라고요. 올리브영에서 14 년째 1 위하고 있는 베스트셀러라고 하더라고요. 누적판매 31 억장을 판매한 마스크팩이라니 너무 사용해보고 싶었는데요. 요즘 이 두가지 팩을 모두 번갈아가면서 사용하고 있는데요. ​ ​ 다양한 마스크팩을 사용중인데요. 이번에 만나게 된 마데카소사이드 에센셜 마스크’와 ‘티트리 에센셜 마스크’를 쟁여놓고 1 일 1 팩으로 사용하고 있어요. 저는 1일 1팩을 했을 때 가장 제 피부가 탱글탱글해지더라고요. 확실히 전보다 피부 컨디션이 확실히 좋아지고 계속 쓰다가 안쓰면 확실히 푸석해져서 쟁여놓고 꾸준히 사용하니 요즘 피부를 보면서 웃고 있네요! ​ ​ 메디힐 마스크팩이 좋은 줄은 진작 알고 있었지만, 피부에 영양이 가득 , 수분 가득이라서 한결 환해진 피부 덕분에 젊어진 것 같다고 지인들이 말해주어서 더욱 기분이 좋아요! ​ ​ 지인들에게도 사용해보고 적극 추천하고 있는데요. 요즘 마스크팩 종류가 많아서 뭘 사야할 지 모른다면 1 위 사는게 최고라는 생각이 들더라고요. 그만큼 제품력이 좋고 효과가 좋아서 말이에요. 게다가 이번에는 8월 한정으로 KBO랑 콜라보해서 마데카소사이드 에센셜 마스크를 사면 1매를 더 주고, 귀여운 KBO 마스코트 스티커도 주니깐 더욱 좋더라고요! ​ ​ 그리고 평소에 티트리 제품은 피부 진정으로 자주 사용하고 있는데요. 추가 1매도 증정하고 더욱 여름에 야외활동을 많이 하게 되서 피부가 지치고 힘든 날에는 티트리 마스크팩만 찾게 되는데요. ​ ​ 티트리 에센셜 마스크팩은 피부 예민하고 민감할 때 쓰면 피부를 30 초만에 진정 시켜줘서 요즘처럼 더워서 피부가 민감할 때 딱인 것 같아요. 피부에 미끄덩하게 남아있거나 겉도는거 없이 에센스가 모두 흡수되니 피부의 영양이 배가 되네요. 피부 속부터 수분 꽉 찬 속광이 쭉 올라온다니까요 ㅎㅎ ​ ​ 저는 무엇보다 사용해보니, 영양이 가득 든 마스크팩이라는 생각이 들더라고요. 얼굴을 하고 남은 에센스는 너무 아까워서 목에도 손에도 몸에도 아낌없이 발라요 ㅎㅎ ​ ​ ​ 게다가 한 장에 천 원도 안해서 갓성비인데다가 이번에 마데카소사이드 에센셜 마스크는 8 월 한정으로 KBO 에디션으로 판매한다고 하니, 관심있는 분들은 구매해보세요~~ ​ ​ ​ 두가지의 팩을 모두 골고루 사용중인데요. 마데카소사이드 : 색소침착개선 / 수분장벽케어 / 피부톤&amp;결케어 티트리 : 집중진정효과 / 속보습 개선 / 주름개선 이 대표적이지 둘 다 하지 않을 수가 없네요 ~~ ​ ​ 요즘 메이크업도 잘 받는 이유가 아마도 매일 1일 1팩 마스크팩을 한 덕분이 아닐까 하는데요. 이렇게 매일 번갈아가면서 마스크팩 사용하니 피부 컨디션이 확실하게 달라진게 느껴지는 것을 느낄 수 있었어요. 1 일 1 팩은 자극적이다는 고정관념은 아닌 것 같아요 ㅎㅎ 하면 할수록 피부가 건강해지고 속까지 탄탄한 피부를 느낄 수 있어서 저는 좋더라고요. 앞으로도 꾸준히 미백 마스크팩 1일1팩 마스크팩 추천 진정 마스크팩 찾았어요! ​ ​ ​ ​ #미백마스크팩 #1일1팩 #마스크팩추천 #진정마스크팩 #수분마스크팩 #1일1팩 #마스크팩추천 ​ ​ https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?goodsNo&#x3D;A000000231"
      },
      {
        "url": "https://m.kin.naver.com/qna/dirs/5030101/docs/462316456?qb=65",
        "finalUrl": "https://m.kin.naver.com/qna/dirs/5030101/docs/462316456?qb=65",
        "domain": "m.kin.naver.com",
        "status": 200,
        "ok": true,
        "title": "진정팩 추천 : 네이버 지식iN",
        "error": null,
        "ms": 760,
        "jsonLdCount": 0,
        "jsonLdTypes": [],
        "hasFaqPage": false,
        "hasArticle": false,
        "hasTable": false,
        "tableCount": 0,
        "hasCanonical": false,
        "canonical": "",
        "hasMetaDescription": true,
        "metaDescriptionLength": 30,
        "hasOgTitle": true,
        "h1": "지식iN",
        "questionHeadings": 0,
        "textLength": 561,
        "sponsored": false,
        "sponsorHits": [],
        "sponsorLabels": [],
        "sponsorSnippet": "",
        "year": 2024,
        "yearSource": "body",
        "isIframeShell": false,
        "textSample": "진정팩 추천 : 네이버 지식iN NAVER 지식iN eXpert 질문 홈 Q&amp;A CHOiCE NEW 답변하기 지식기부 사람들 명예의전당 룰렛 Q&amp;A Q&amp;A 진정팩 추천 지우 조회수 103 2024.01.15. 피부 뒤집혔을때 급속 진정 가능한 마스크팩 추천해주세요 # 기초화장품 댓글 답변 알림 받기 공유하기 메뉴 더보기 답변 2개 추천순 답변을 입력해주세요 채택된 답변 dnwl**** 달신 2024.01.15 메뉴 더보기 올리브영가서 티트리 종류 팩 아무거나 해 주시면 좋아요 저는 특히 아비브 추천이요 더보기 UP DOWN 댓글 군고구마 2024.01.15 메뉴 더보기 아토베리어 수분 팩 추천드립니다. 세라마이드 성분이 함유되어있고 피부과에서도 판매하는 제품이라 안정성은 증명이 되어있고, 기본에 충실한 제품이기 때문에 과도한 유분감도 없어서 만족하시리라 생각합니다. 도윰이 되셨다면 채택 부탁드립니다. 더보기 UP DOWN 댓글 맨위로 이동 로그인 PC버전 전체서비스 이용약관 지식iN 서비스 운영정책 개인정보처리방침 권리보호센터 지식iN 고객센터 © NAVER Corp."
      }
    ]
  }
};
  var screening = {
  "at": "2026-12-23",
  "weekStart": "2026-12-20",
  "currentYear": 2026,
  "method": "GenRank API v2 /categories/{key}/questions → /questions/{slug}/results 상위 인용 8곳을 실제 HTTP로 열어(블로그는 m.blog.naver.com 치환) 확장 파서로 협찬·제휴 표기 1군 패턴·발행 연도·HTTP 상태를 실측",
  "candidatesEvaluated": 32,
  "selectionRule": "HTTP 200 + 본문 500자 이상 열람 5/8(62.5%) 이상 · 협찬·제휴 표기 2곳 이상 · 서로 다른 카테고리 1개씩",
  "categories": [
    "products-health-vitamins",
    "products-home-appliances-small",
    "products-beauty-masks"
  ],
  "perQuestion": {
    "health-vitamins-best-multivitamin-2": {
      "total": 8,
      "readable": 7,
      "blocked": 1,
      "blocked403": 0,
      "blocked429": 0,
      "blockedIframe": 1,
      "shortBody": 0,
      "deleted": 0,
      "sponsored": 3,
      "clean": 4,
      "yearKnown": 6,
      "old": 2,
      "planB": false,
      "score": 55
    },
    "home-appliances-small-transactional-air-fryer": {
      "total": 8,
      "readable": 8,
      "blocked": 0,
      "blocked403": 0,
      "blocked429": 0,
      "blockedIframe": 0,
      "shortBody": 0,
      "deleted": 0,
      "sponsored": 5,
      "clean": 3,
      "yearKnown": 8,
      "old": 2,
      "planB": false,
      "score": 55
    },
    "beauty-masks-best-general-2": {
      "total": 8,
      "readable": 8,
      "blocked": 0,
      "blocked403": 0,
      "blocked429": 0,
      "blockedIframe": 0,
      "shortBody": 0,
      "deleted": 0,
      "sponsored": 2,
      "clean": 6,
      "yearKnown": 8,
      "old": 2,
      "planB": false,
      "score": 52
    }
  },
  "aggregate": {
    "total": 24,
    "readable": 23,
    "blocked": 1,
    "blocked403": 0,
    "blockedIframe": 1,
    "blocked429": 0,
    "deleted": 0,
    "sponsored": 10,
    "clean": 13,
    "yearKnown": 22,
    "old": 6,
    "questions": 3,
    "avgClean": 4.3,
    "sponsorPct": 0.43478260869565216,
    "oldPct": 0.2727272727272727,
    "planB": false
  }
};
  var questions = {
  "health-vitamins-best-multivitamin-2": {
    "week_start": "2026-12-20",
    "methodology_version": "7.2",
    "question": {
      "id": "7a0c92c5-36c0-4862-b057-328a42a20e6b",
      "slug": "health-vitamins-best-multivitamin-2",
      "text": "종합비타민 브랜드 추천해 줘",
      "status": "active",
      "intent": "best",
      "topic": "multivitamin",
      "categories": [
        "products-health-vitamins"
      ],
      "categoryNames": [
        "비타민 및 영양제"
      ],
      "week_start": "2026-12-20",
      "week": "2026-52",
      "methodology_version": "7.2",
      "url": "https://www.genrank.com/ko-kr/q/health-vitamins-best-multivitamin-2",
      "category_url": "https://www.genrank.com/ko-kr/c/products-health-vitamins"
    },
    "models": [
      {
        "model_id": "anthropic/claude-haiku-5.5",
        "name": "Claude Haiku 5.5",
        "provider": "Anthropic",
        "weight": 0.19,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "google/gemini-3.5-flash-lite",
        "name": "Gemini 3.5 Flash-Lite",
        "provider": "Google",
        "weight": 0.16,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "openai/gpt-6-luna",
        "name": "GPT-6 Luna",
        "provider": "OpenAI",
        "weight": 0.25,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/google-ai-overview",
        "name": "Google AI Overviews",
        "provider": "Google",
        "weight": 0.09,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/naver-ai-mode",
        "name": "Naver AI Tab",
        "provider": "Naver",
        "weight": 0.08,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/naver-ai-overview",
        "name": "Naver AI Briefing",
        "provider": "Naver",
        "weight": 0.23,
        "web_search": true,
        "collection": "api"
      }
    ],
    "responses": [
      {
        "model_id": "anthropic/claude-haiku-5.5",
        "status": "ok",
        "response_text": "한국에서 구하기 쉬운 제품과 해외 제품으로 나눠 정리했습니다. 대부분 블로그나 쇼핑 비교 글의 순위라서 참고용으로 보시고, 성분표와 가격은 구매 전에 직접 확인하세요.\n\n**국내 제품 (약국·온라인 구매 가능)**\n- **고려은단 멀티비타민 올인원**: 한 블로그는 국민 비타민C 브랜드로서 신뢰도가 높다고 평가했고, 1일 1정이라 간편하다는 점도 장점으로 꼽혔습니다. 가성비 위주로 찾는 분께 무난한 선택입니다.\n- **센트럼(Centrum) 남/여**: 오랜 역사를 가진 제품으로, 성별·연령별 라인업이 있어 부모님 선물이나 부부가 함께 먹기 좋다는 평가가 많습니다.\n- **얼라이브 원스데일리 포 맨 / 우먼**: 과일·채소 블렌드가 들어 있어 채소를 적게 먹는 직장인에게 적합하다고 소개되었습니다. 가격은 여러 쇼핑 비교 글에서 2만 원대 후반 정도로 확인됩니다.\n- **종근당 데일리베스트**: 약국 판매 순위가 높은 편이라 약사들이 자주 추천하는 제품으로 소개되었습니다.\n- **일동제약 마이니 활력 멀티비타민(맨·우먼)**: 제약사 브랜드이고 남녀별로 설계되어 있어 신뢰도를 중시하는 분께 맞습니다.\n- **솔가 남성용 멀티비타민**: 남성 전용 성분 구성을 원하면 고려해 볼 만합니다. 가격은 다른 제품보다 높은 편입니다.\n\n**해외 제품 (해외 직구 또는 일부 국내 판매)**\n- **Thorne Basic Nutrients 2/Day**: 품질 검증을 중시하는 평가 기관들이 가장 좋은 종합비타민으로 꼽았습니다. 한 기관은 NSF 스포츠 인증, 배치별 여러 차례 시험, 흡수율이 높은 영양소 형태를 근거로 들었습니다. 다만 가격이 비싼 편입니다.\n- **Nature Made Multi (Complete / for Him)**: 가성비가 좋은 편입니다. USP 인증을 받았고, 하루 비용이 약 0.08~0.15달러 수준으로 소개되었습니다.\n- **Life Extension One-Per-Day**: 비타민 D3와 활성형 엽산 등이 들어 있으면서 가격이 합리적이라는 평가가 있습니다.\n- **Garden of Life mykind Organics**: 유기농·비건 제품을 찾는다면 고려할 만합니다.\n- **Ritual Essential for Women 18+** (여성) / **Ritual Men's 18+**: 원료 투명성을 강조하는 제품입니다.\n\n**고르는 팁**\n- 성별, 연령, 임신 여부, 복용 중인 약에 따라 맞는 제품이 달라집니다. 특히 50대 이상이면 시니어용 라인업이 따로 있는 경우가 많습니다.\n- 철분이 든 제품은 임신을 준비하거나 철분 과다가 걱정되는 분이 먹기 전에 주의해야 합니다.\n- 이미 다른 영양제를 먹고 있다면 중복 성분이 없는지 확인하세요.\n\n원하시는 성별, 나이, 예산(월 또는 1일 기준)을 알려주시면 그에 맞춰 두세 가지로 좁혀 드릴게요.",
        "entities": [],
        "citations": [
          {
            "url": "https://www.uptoinfo.com/2026/10/2026-top5-30.html",
            "domain": "uptoinfo.com",
            "title": "2026 가성비 고함량 멀티비타민 추천 TOP5 30대 여성 직장인 종합비타민 고르는법 총정리",
            "type": "other"
          },
          {
            "url": "https://www.claritypick.com/best-multivitamins-2026/",
            "domain": "claritypick.com",
            "title": "5 Best Multivitamins 2026 — Tested & Ranked for Men, Women & Daily Nutrition",
            "type": "other"
          },
          {
            "url": "https://www.innerbuddies.com/blogs/gut-health/best-multivitamin-comparison",
            "domain": "innerbuddies.com",
            "title": "Best Multivitamins Compared (2026): Tested & Ranked",
            "type": "other"
          }
        ]
      },
      {
        "model_id": "google/gemini-3.5-flash-lite",
        "status": "ok",
        "response_text": "종합비타민은 섭취 목적, 예산, 구매처(약국 vs 온라인/직구)에 따라 선택할 수 있는 제품이 매우 다양합니다. 국내 약국에서 쉽게 구할 수 있는 **일반의약품(고함량 비타민 B군 중심)**과, 가성비 및 성분 구성이 탄탄한 **건강기능식품(온라인 및 해외직구)**으로 나누어 추천해 드립니다.\n\n---\n\n### 1. 약국에서 구매하는 고함량 활성비타민 (피로 회복·체력 개선 목적)\n만성 피로가 심하고, 약국에서 안전하고 빠르게 제품을 구매하고 싶을 때 적합합니다.\n\n* **녹십자 비맥스 시리즈 (예: 비맥스 제트 등)**\n  * **특징:** 최신 트렌드를 잘 반영하여 활성형 비타민과 미네랄이 균형 있게 들어 있는 대표적인 고함량 비타민입니다. 육체 피로와 신경 통증 완화에 도움을 줍니다.\n* **대웅제약 임팩타민 시리즈 (예: 임팩타민 시그니처 등)**\n  * **특징:** 대중적으로 가장 인지도 높은 제품 중 하나입니다. 비타민 B군 함량이 든든하게 들어 있어 공부하는 수험생이나 직장인들이 무난하게 찾기 좋습니다.\n* **종근당 벤포벨 S**\n  * **특징:** 위장 장애를 유발할 수 있는 성분을 조절하고, 활성비타민(벤포티아민 등)과 간 기능 개선에 도움을 주는 UDCA 등이 잘 배합되어 있어 고함량 비타민을 먹으면 속이 더부룩했던 분들에게 추천됩니다.\n\n---\n\n### 2. 온라인 / 국내 건강기능식품 (합리적인 가격·대중성)\n매일 꾸준히 섭취하며 기본기를 챙기기 좋은 대중적인 브랜드입니다.\n\n* **고려은단 멀티비타민 올인원**\n  * **특징:** 신뢰도 높은 국내 브랜드로, 한국인의 식습관과 영양 상태를 고려해 비타민과 미네랄을 과하지 않고 적절하게 배합한 '무난함의 대명사'입니다. 가격 거품이 적고 데일리로 먹기 좋습니다.\n* **일동제약 마이니 활력 멀티비타민 (맨/우먼)**\n  * **특징:** 남성과 여성의 신체 특성과 영양 필요량에 맞춰 성분을 다르게 설계한 맞춤형 종합비타민입니다.\n\n---\n\n### 3. 해외직구 / 온라인 전문 브랜드 (성분 구성 중시)\n영양소의 종류, 흡수율, 활성형 원료 여부 등을 까다롭게 따지는 분들이 주로 선택하는 제품입니다.\n\n* **쏜덱스 (Thorne) 베이직 뉴트리언트 / 어드밴스드 뉴트리언트**\n  * **특징:** 영양학계와 전문가들 사이에서 품질로 매우 평이 좋은 프리미엄 브랜드입니다. 흡수율이 좋은 활성형 비타민과 미네랄이 고급스럽게 배합되어 있으나, 가격대가 다소 높고 알약을 여러 개 먹어야 할 수 있습니다.\n* **닥터스베스트 / 나우푸드 (종합비타민 라인)**\n  * **특징:** 가성비가 매우 훌륭한 직구 제품입니다. 비교적 저렴한 가격에 다양한 비타민과 미네랄을 대용량으로 섭취할 수 있어 인기가 많습니다.\n\n---\n\n💡 **종합비타민 고를 때 꿀팁:**\n1. **위장이 약하다면:** 공복을 피해 **식후(주로 아침이나 점심 식사 직후)**에 드셔야 속 쓰림을 방지할 수 있습니다.\n2. **성분 중복 주의:** 만약 오메가3나 비타민C 등을 따로 드시고 계시다면, 종합비타민에 해당 성분이 너무 과하게 중복되지 않는지 확인하는 것이 좋습니다.\n3. **꾸준함이 핵심:** 가장 좋은 종합비타민은 화려하고 비싼 제품이 아니라, 본인의 예산에 맞고 속 편하게 **오래 꾸준히 챙겨 먹을 수 있는 제품**입니다.",
        "entities": [
          {
            "id": "d79d82f3-38e8-4dff-815c-53ea75c95df7",
            "slug": "gc녹십자-비맥스-시리즈",
            "name": "GC녹십자 비맥스 시리즈",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "c4ddd859-8c92-4fac-8602-5f13c8260955",
            "slug": "대웅제약-임팩타민-시리즈",
            "name": "대웅제약 - 임팩타민 시리즈",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "fadf8484-3b1a-48ea-b7fc-928a14fac94c",
            "slug": "닥터베스트",
            "name": "닥터베스트",
            "rank": 10,
            "role": "answer"
          },
          {
            "id": "bd6be4c5-664c-44da-80f9-f6502e820421",
            "slug": "now-foods-2",
            "name": "NOW Foods",
            "rank": 11,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://harunechoice.com/%EC%A2%85%ED%95%A9%EB%B9%84%ED%83%80%EB%AF%BC-%EC%B6%94%EC%B2%9C-3%EC%A2%85-%EB%B9%84%EA%B5%90/",
            "domain": "harunechoice.com",
            "title": "harunechoice.com",
            "type": "other"
          },
          {
            "url": "https://www.youtube.com/watch?v=Ic5MRZWZrnQ",
            "domain": "youtube.com",
            "title": "youtube.com",
            "type": "social"
          },
          {
            "url": "https://www.youtube.com/watch?v=6Hj1mSH91Lw",
            "domain": "youtube.com",
            "title": "youtube.com",
            "type": "social"
          },
          {
            "url": "https://www.youtube.com/watch?v=5eFFy6zR1Mk",
            "domain": "youtube.com",
            "title": "youtube.com",
            "type": "social"
          }
        ]
      },
      {
        "model_id": "openai/gpt-6-luna",
        "status": "ok",
        "response_text": "특별한 질환이나 결핍이 없는 **성인 기준**으로는 **센트룸 성인용 기본 제품**부터 살펴보세요. 국내에서 구하기 쉽고, 남녀·연령별 제품이 있어 본인에게 맞는 라벨을 비교하기 편합니다. 대안으로는 **얼라이브 원스데일리**도 무난한 선택지예요. 다만 브랜드보다 실제 제품의 성분과 함량이 중요하니, **고함량 제품보다는 필요한 영양소가 과도하게 들어 있지 않은 제품**을 고르는 걸 권합니다.\n\n고를 때는 포장에 **‘건강기능식품’ 표시**가 있는지, 영양성분과 하루 섭취량이 어떻게 되는지 확인하세요. 종합비타민이 질병을 예방하거나 치료해 주는 것은 아니고, 건강한 식사를 대신하지도 않습니다. ([health.kdca.go.kr](https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6548&utm_source=openai))\n\n**철분은 특히 확인하세요.** 철분이 꼭 필요한지는 개인차가 있으니, 남성이나 폐경 후 여성이라면 철분이 든 제품을 습관적으로 고르기보다 필요 여부를 먼저 살펴보는 편이 좋습니다. 임신·수유 중이거나 약을 복용 중이고, 만성질환이 있다면 제품을 정하기 전에 의사나 약사와 상담하세요. ([ods.od.nih.gov](https://ods.od.nih.gov/factsheets/MVMS-Consumer/?utm_source=openai))\n\n나이와 성별, 임신 여부, 복용 중인 약이 있으면 알려주시면 더 맞춰서 골라드릴게요.",
        "entities": [],
        "citations": [
          {
            "url": "https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6548",
            "domain": "health.kdca.go.kr",
            "title": "건강기능식품 | 국가건강정보포털 | 질병관리청",
            "type": "public"
          },
          {
            "url": "https://ods.od.nih.gov/factsheets/MVMS-Consumer/",
            "domain": "ods.od.nih.gov",
            "title": "Office of Dietary Supplements - Multivitamin/mineral Supplements",
            "type": "public"
          }
        ]
      },
      {
        "model_id": "serpapi/google-ai-overview",
        "status": "ok",
        "response_text": "국내 기준 종합비타민은 [강조 표시 시작] 센트룸\n\n내 생활 패턴에 맞춰 아래처럼 고르면 실패 확률이 줄어듭니다.\n\n## 유형별 대표 제품\n\n- 센트룸 프로 멀티비타민 미네랄: 무난한 기본기 위주로 온 가족이 함께 챙기기 쉬운 대표 라인업입니다.\n\n- 종근당건강 원데이21 멀티비타민 & 미네랄 : 국내 브랜드 중 접근성과 가성비를 따질 때 자주 거론되는 선택지입니다.\n\n- 얼라이브 원스데일리 포 우먼 멀티비타민: 성별·연령대별 세분화나 부원료 구성이 촘촘한 해외 직구 계열을 찾는 경우 비교해 볼 만합니다 (단일 제품명은 판매처별 표기가 다를 수 있어 성분표 확인이 필요).\n\n- 세노비스 트리플러스 멀티비타민 : 비타민·미네랄 외 복합 구성을 선호할 때 검토되는 브랜드입니다.\n\n- GNM자연의품격 이뮨 액상 종합비타민: 알약 삼킴이 부담스럽거나 액상·복합 제형을 선호할 때 대안이 됩니다.\n\n## 고를 때 체크할 기준\n\n- 함량 기준: 식약처 일일 영양성분 기준치 대비 과도한지 확인하세요 (지용성 비타민·미네랄은 중복 섭취 주의).\n\n- 복용 편의성: 1일 1정인지, 여러 알·액상인지에 따라 꾸준히 먹는 비율이 달라집니다.\n\n- 별도 복용템과 겹침 여부: 비타민D, 철분, 아연, 오메가-3를 따로 먹고 있다면 종합비타민 함량과 합산해 보세요.\n\n구체적인 가격·재고는 네이버 블로그 종합비타민 비교 글 _T6cma6WTFMTtwd0PzPrY4Q4_31 같은 후기나 공식 판매처 상세페이지에서 최신 옵션을 대조해 보시는 게 정확합니다.",
        "entities": [
          {
            "id": "2f9884df-ad71-487d-86b7-08e2633a6d78",
            "slug": "센트룸",
            "name": "센트룸",
            "rank": 1,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://m.blog.naver.com/ablepang/222278575885",
            "domain": "m.blog.naver.com",
            "title": "현명한선택 종합비타민 아이템 베스트 성능 순위 20위 - 네이버 블로그",
            "type": "portal"
          },
          {
            "url": "https://hugida.tistory.com/entry/%EC%A2%85%ED%95%A9%EB%B9%84%ED%83%80%EB%AF%BC-%EC%9D%B8%EA%B8%B0%EC%88%9C%EC%9C%84-TOP3-%EA%B5%AC%EC%9E%85%EC%B2%98-%EC%A0%95%EB%A6%AC",
            "domain": "hugida.tistory.com",
            "title": "종합비타민 인기순위 TOP3 구입처 정리 - hugida - 티스토리",
            "type": "portal"
          },
          {
            "url": "https://blog.naver.com/psc813/223227638247",
            "domain": "blog.naver.com",
            "title": "종합멀티비타민 추천 순위 4가지 | 천연 | 20대 | 어린이 | 청소년 | 남자 | 효과 효능 | 쏜리서치 | 센트룸 얼라이브 | 종근당 | gnm : 네이버 블로그",
            "type": "portal"
          },
          {
            "url": "https://yuyu.co.kr/blog/8179ddf5-c075-4725-ad42-4505b5ca0c66/",
            "domain": "yuyu.co.kr",
            "title": "20대부터 60대까지! 생애 주기별로 꼭 챙겨야 할 필수 영양소 5가지",
            "type": "other"
          },
          {
            "url": "https://m.blog.naver.com/eunchoda/223495151555",
            "domain": "m.blog.naver.com",
            "title": "종합비타민 순위 및 종합영양제 추천 및 비교 기준! - 네이버 블로그",
            "type": "portal"
          },
          {
            "url": "https://blog.naver.com/PostView.naver?blogId=eunchoda&logNo=223495151555",
            "domain": "blog.naver.com",
            "title": "종합비타민 순위 및 종합영양제 추천 및 비교 기준! - Naver Blog",
            "type": "portal"
          }
        ]
      },
      {
        "model_id": "serpapi/naver-ai-mode",
        "status": "ok",
        "response_text": "종합비타민은 **고려은단**, **센트룸**, **오쏘몰**을 비교해 볼 만해요. 고려은단은 여러 영양소를 한 알에 담았고, 센트룸은 씹어 먹는 젤리형이며, 오쏘몰은 액상과 캡슐을 함께 섭취하는 방식입니다. [1, 2, 3]\n\n### 고려은단 멀티비타민 올인원\n- [고려은단 멀티비타민 올인원 60정 외 4종, 3개](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5736413637&tr=aitab)\n\n**하루 한 알**로 비타민과 미네랄을 챙기고 싶을 때 살펴볼 만해요. 비타민 C는 100mg, 비타민 D는 10㎍ 들어 있습니다. [1]\n\n### 센트룸 멀티구미\n- [센트룸 멀티구미](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13717237251&tr=aitab)\n\n알약을 삼키기보다 **씹어 먹는 젤리**를 선호할 때 잘 맞아요. 하루에 두 알을 씹어 먹으며, 비타민 C는 28mg, 비타민 D는 10㎍ 들어 있습니다. [2]\n\n### 오쏘몰 이뮨\n- [[슈퍼적립] 멀티비타민 오쏘몰 이뮨 30일분 + 쇼핑백 종합비타민 이뮨샷](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5684175077&tr=aitab)\n\n**액상과 캡슐을 함께** 섭취하는 제품이에요. 비타민 C는 1,000mg, 비타민 D는 10㎍ 들어 있어 비타민 C 함량을 중요하게 볼 때 비교할 만합니다. [3]\n\n### GNM 자연의품격 올인원 뉴트리션\n- [종합비타민+밀크씨슬 +루테인+오메가3 GNM 올인원 뉴트리션 멀티비타민](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=7888865954&tr=aitab)\n\n**정제와 캡슐을 함께** 섭취하는 제품으로, 하루에 네 알을 물과 함께 먹어요. 비타민 C는 100mg, 비타민 D는 10㎍ 들어 있습니다. [4]\n\n### 종근당건강 아임비타 멀티비타민\n- [종근당건강 아임비타 멀티비타민 올인원](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12246951134&tr=aitab)\n\n고려은단처럼 **하루 한 알**을 먹는 정제형이에요. 비타민 C는 100mg, 비타민 D는 10㎍ 들어 있어 두 제품의 비타민 함량은 같습니다. [1, 5]\n\n### 브랜드별 주요 특징 및 성분 비교\n\n| 브랜드 | 섭취 형태 | 하루 섭취량 | 비타민 C | 비타민 D |\n|---|---|---:|---:|---:|\n| 고려은단 | 정제 | 1정 | 100mg | 10㎍ |\n| 센트룸 | 젤리 | 2정 | 28mg | 10㎍ |\n| 오쏘몰 | 액상+캡슐 | 1개 | 1,000mg | 10㎍ |\n| GNM | 정제+캡슐 | 4개 | 100mg | 10㎍ |\n| 종근당건강 | 정제 | 1정 | 100mg | 10㎍ |\n\n [1, 2, 3, 4, 5]\n\n비타민 C 함량 외에 **하루에 몇 알을 먹는지**도 비교해 보세요. 알약을 삼키기 어렵다면 센트룸처럼 씹어 먹는 제품이 편할 수 있어요. [2, 4]\n\n성별과 연령대, 그리고 특별히 개선하고 싶은 건강 고민이 있으신가요? 현재 함께 복용 중인 영양제가 있다면 그에 맞춰 더 적합한 제품으로 추천해 드릴게요.\n\n[1] [고려은단 멀티비타민 올인원 60정 외 4종, 3개](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5736413637&tr=aitab)\n[2] [센트룸 멀티구미](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13717237251&tr=aitab)\n[3] [[슈퍼적립] 멀티비타민 오쏘몰 이뮨 30일분 + 쇼핑백 종합비타민 이뮨샷](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5684175077&tr=aitab)\n[4] [종합비타민+밀크씨슬 +루테인+오메가3 GNM 올인원 뉴트리션 멀티비타민](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=7888865954&tr=aitab)\n[5] [종근당건강 아임비타 멀티비타민 올인원](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12246951134&tr=aitab)\n\nAI 답변으로 정확하지 않은 정보가 포함될 수 있어요.",
        "entities": [
          {
            "id": "ca6b128c-0d3e-4b84-b781-eb64859df1c4",
            "slug": "고려은단",
            "name": "고려은단",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "2f9884df-ad71-487d-86b7-08e2633a6d78",
            "slug": "센트룸",
            "name": "센트룸",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "fefbadf1-efc0-4ed5-835b-18b1c61a6370",
            "slug": "오쏘몰",
            "name": "오쏘몰",
            "rank": 3,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5736413637&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "고려은단 멀티비타민 올인원 60정 외 4종, 3개",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13717237251&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "센트룸 멀티구미",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5684175077&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[슈퍼적립] 멀티비타민 오쏘몰 이뮨 30일분 + 쇼핑백 종합비타민 이뮨샷",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=7888865954&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "종합비타민+밀크씨슬 +루테인+오메가3 GNM 올인원 뉴트리션 멀티비타민",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12246951134&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "종근당건강 아임비타 멀티비타민 올인원",
            "type": "shopping"
          }
        ]
      },
      {
        "model_id": "serpapi/naver-ai-overview",
        "status": "ok",
        "response_text": "종합비타민 브랜드 추천은 개인의 건강 상태, 연령, 필요 영양소에 따라 적합한 제품이 다르므로, 본인의 목적에 맞는 제품을 선택하는 것이 중요합니다.\n\n### 종합비타민 브랜드 비교[1] [5]\n| 브랜드 | 주요 특징 | 추천 대상 |\n|---|---|---|\n| 센트룸 | 글로벌 1위 브랜드, 1일 1정으로 간편하며 성별/연령별 라인업이 다양함 | 검증된 표준 종합비타민을 간편하게 섭취하고 싶은 입문자 또는 부모님 선물용 |\n| 고려은단 | 비타민C 강화 제품이 있으며, 국산 제품으로 신뢰도가 있음 | 비타민C를 중점적으로 보충하고 싶거나 국산 제품을 선호하는 경우 |\n| 가든오브라이프 | 유기농 원료를 고집하며, 남성/여성용 멀티비타민을 제공함 | 유기농 성분을 선호하며, 한 알로 간단하게 챙기고 싶은 분 |\n| 종근당건강 | 활성형 비타민B군을 강조한 제품이 있으며, 한국인 식습관에 맞춘 설계가 있음 | 피로 관리가 필요하거나 한국인의 영양소 섭취량에 맞춘 제품을 찾는 경우 |\n\n### 선택 시 고려 사항\n*   종합비타민은 비타민 위주이며, 비타민과 미네랄을 함께 포함한 종합영양제가 선택의 폭이 넓습니다.[8]\n*   센트룸 실버 플러스+와 같이 특정 연령대(실버 세대)에 맞춰 미네랄 함량을 강화한 제품들이 있습니다.[4]\n*   가성비를 고려한다면 묶음 할인이나 공식 판매처 혜택을 확인하는 것이 유리하며, 제품의 개별 포장 여부도 섭취 편의성에 영향을 줍니다.[2] [7]",
        "entities": [
          {
            "id": "2f9884df-ad71-487d-86b7-08e2633a6d78",
            "slug": "센트룸",
            "name": "센트룸",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "ca6b128c-0d3e-4b84-b781-eb64859df1c4",
            "slug": "고려은단",
            "name": "고려은단",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "25fc7d28-d908-4f2a-976d-655bdf3363f4",
            "slug": "garden-of-life-2",
            "name": "Garden of Life",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "5c275105-0cb5-41c2-8c95-875d71974b58",
            "slug": "종근당건강",
            "name": "종근당건강",
            "rank": 4,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://www.genrank.com/ko-kr/e/%EC%84%BC%ED%8A%B8%EB%A3%B8",
            "domain": "genrank.com",
            "title": "센트룸: GenRank.com 순위 | GenRank.com",
            "type": "other"
          },
          {
            "url": "https://blog.naver.com/howtopath/224505838789",
            "domain": "blog.naver.com",
            "title": "종합 비타민 추천, 유명 브랜드고 싸서 샀는데 몸이 먼저 반응하네요",
            "type": "portal"
          },
          {
            "url": "https://blog.naver.com/marodaing/224515570955",
            "domain": "blog.naver.com",
            "title": "부모님 연말선물 신제품 멀티비타민 센트룸 실버 맨/우먼 플러스+ 추천해요!",
            "type": "portal"
          },
          {
            "url": "https://www.genrank.com/ko-kr/c/products-health-vitamins",
            "domain": "genrank.com",
            "title": "비타민 및 영양제 GenRank.com 순위 | GenRank.com",
            "type": "other"
          },
          {
            "url": "https://dailycomein.com/%EC%98%81%EC%96%91%EC%A0%9C-3/",
            "domain": "dailycomein.com",
            "title": "영양제 가성비 BEST 5 가격대별 추천",
            "type": "other"
          },
          {
            "url": "https://yakfact.kr/guide/multivitamin-guide",
            "domain": "yakfact.kr",
            "title": "종합비타민 성분 비교와 가격대 - 어떻게 골라야 할까",
            "type": "other"
          }
        ]
      }
    ]
  },
  "home-appliances-small-transactional-air-fryer": {
    "week_start": "2026-12-20",
    "methodology_version": "7.2",
    "question": {
      "id": "a182547a-0cc8-4c19-a981-fb5e86eb688d",
      "slug": "home-appliances-small-transactional-air-fryer",
      "text": "5만원 이하 가성비 에어프라이어 추천해 줘",
      "status": "active",
      "intent": "transactional",
      "topic": "air-fryer",
      "categories": [
        "products-home-appliances-small"
      ],
      "categoryNames": [
        "소형 주방가전"
      ],
      "week_start": "2026-12-20",
      "week": "2026-52",
      "methodology_version": "7.2",
      "url": "https://www.genrank.com/ko-kr/q/home-appliances-small-transactional-air-fryer",
      "category_url": "https://www.genrank.com/ko-kr/c/products-home-appliances-small"
    },
    "models": [
      {
        "model_id": "anthropic/claude-haiku-5.5",
        "name": "Claude Haiku 5.5",
        "provider": "Anthropic",
        "weight": 0.19,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "google/gemini-3.5-flash-lite",
        "name": "Gemini 3.5 Flash-Lite",
        "provider": "Google",
        "weight": 0.16,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "openai/gpt-6-luna",
        "name": "GPT-6 Luna",
        "provider": "OpenAI",
        "weight": 0.25,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/google-ai-overview",
        "name": "Google AI Overviews",
        "provider": "Google",
        "weight": 0.09,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/naver-ai-mode",
        "name": "Naver AI Tab",
        "provider": "Naver",
        "weight": 0.08,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/naver-ai-overview",
        "name": "Naver AI Briefing",
        "provider": "Naver",
        "weight": 0.23,
        "web_search": true,
        "collection": "api"
      }
    ],
    "responses": [
      {
        "model_id": "anthropic/claude-haiku-5.5",
        "status": "ok",
        "response_text": "5만원 이하에서 고를 만한 모델을 용도별로 정리했습니다. 가격은 시기와 판매처에 따라 자주 바뀌니 구매 전에 최신 가격을 꼭 확인하세요.\n\n**1인 가구·자취생 (2~5L)**\n- **홈플래닛 5L (약 4만 원):** 39,990원으로 4만 원을 넘기지 않으면서 5L를 확보해, 리터당 단가로는 이 목록에서 가장 유리하다는 평가가 있고, 로켓배송이라 받기도 빠른 편입니다(쿠팡 가성비 TOP 5 중 1위).\n- **OYEAH 저소음 4.5L (3만 원대):** 소음이 적어 늦은 밤에도 쓰기 편하다는 평이 많고, 즉시발열 기능으로 예열 시간을 줄일 수 있다는 후기가 있습니다.\n- **홈플래닛 2L (2만 원대):** 가장 저렴한 입문용입니다. 다만 용량이 작아서 한 번에 많은 양을 조리하기는 어려워요.\n- **재원전자 버디쿡 3.9L (4만 원대 초반):** 닭 한 마리 통조리가 가능할 만큼 바스켓이 깊다는 평가가 있습니다.\n\n**2~3인 가구 (5~6.5L)**\n- **샤오미 미 에어프라이어 6.5L:** 앱 제어와 레시피 기능이 강점입니다. 다만 가격이 출처마다 달라서(한 곳은 약 5만 원, 다른 곳은 약 8만 9천 원으로 표기) 실제 최저가를 직접 비교해 보세요.\n- **코스오리 5.5L (약 7만 원):** 5만 원을 조금 넘지만 리뷰가 많은 베스트셀러입니다.\n\n**대용량·오븐형 (5만 원대)**\n- **Munjjing 오븐 에어프라이어 18L (최저 약 5만 5천 원):** 5만원대 가격에 18L 대용량을 제공하고 로켓배송으로 빠르게 받아볼 수 있어 넓은 오븐형을 저렴하게 찾는 분께 맞습니다. 다만 오븐형은 바스켓형보다 부피가 크니 주방 공간도 함께 고려하세요.\n\n**고를 때 참고할 점**\n- 1~2인이라면 3~5L 정도가 적당하고, 3~4인이라면 5~6L 정도를 권장하는 편입니다.\n- 저가 모델은 열이 고르지 않거나 코팅 내구성이 아쉽다는 평이 있으니, 세척이 쉬운 분리형 바스켓인지 확인하면 좋습니다.\n- 통닭처럼 큰 요리를 자주 한다면 용량이 넉넉한 모델을 고르세요.\n\n**요약하면:** 혼자 쓴다면 **홈플래닛 5L**이나 **OYEAH 4.5L**, 3~4인 가족이라면 **샤오미 6.5L**, 대용량 오븐형을 원하면 **Munjjing 18L**이 가성비 측면에서 무난한 선택입니다. 제품 목록은 블로그와 판매 사이트 정보를 바탕으로 한 것이라, 최종 결정 전에 실구매 후기와 현재 가격을 한 번 더 확인해 보시길 권합니다.",
        "entities": [
          {
            "id": "af1e6e8a-a55b-47d7-afd5-d0e384742fd7",
            "slug": "홈플래닛-5l-에어프라이어",
            "name": "홈플래닛 5L 에어프라이어",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "f5a9f27a-fcef-4562-995e-d5859505cc97",
            "slug": "oyeah-저소음-에어프라이어-4-5l",
            "name": "OYEAH 저소음 에어프라이어 4.5L",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "8f6a7ca9-abb9-443e-a330-2bd762347f92",
            "slug": "홈플래닛-2l",
            "name": "홈플래닛 2L",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "ab622c74-440c-4435-8815-cbb09cfe70f9",
            "slug": "재원전자-버디쿡-에어프라이어-3-9l",
            "name": "재원전자 버디쿡 에어프라이어 3.9L",
            "rank": 4,
            "role": "answer"
          },
          {
            "id": "3dd63baf-3ef1-4ad4-b343-69748c4690ea",
            "slug": "샤오미-6-5l",
            "name": "샤오미 6.5L",
            "rank": 5,
            "role": "answer"
          },
          {
            "id": "0c16dc49-4dfa-4b31-8247-5d7f5759b144",
            "slug": "코스오리-5-5l",
            "name": "코스오리 5.5L",
            "rank": 6,
            "role": "answer"
          },
          {
            "id": "03ac9071-8a26-4d9e-b8c7-fbbf5073633c",
            "slug": "munjjing-오븐-에어프라이어-18l",
            "name": "Munjjing 오븐 에어프라이어 18L",
            "rank": 7,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://honeyranking.com/2026-09-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4/",
            "domain": "honeyranking.com",
            "title": "2026년 09월 에어프라이어 추천 TOP 10 가격 비교",
            "type": "other"
          },
          {
            "url": "https://news.jkn.co.kr/post/1075758",
            "domain": "news.jkn.co.kr",
            "title": "2026 에어프라이어 추천 가성비 용량별 비교 가이드 : 소비자 : 재경일보",
            "type": "media"
          },
          {
            "url": "https://hometex.co.kr/%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4/",
            "domain": "hometex.co.kr",
            "title": "에어프라이어 비교 BEST 10 실구매 후기 장단점 분석 - 홈택스",
            "type": "other"
          },
          {
            "url": "https://news.jkn.co.kr/post/1050021",
            "domain": "news.jkn.co.kr",
            "title": "2026 에어프라이어 추천 가성비 용량별 비교 가이드 : 소비자 : 재경일보",
            "type": "media"
          }
        ]
      },
      {
        "model_id": "google/gemini-3.5-flash-lite",
        "status": "ok",
        "response_text": "5만원 이하의 예산으로 구매할 수 있는 가성비 에어프라이어는 주로 **1~2인 가구에 적합한 3L~4L 용량의 바스켓형 제품**이 주를 이룹니다. 직관적인 조작과 뛰어난 가성비로 평이 좋은 베스트셀러 제품들을 추천해 드립니다.\n\n---\n\n### 1. 홈플래닛 에어프라이어 3.5L\n* **가격대:** 약 4만 원대\n* **특징:** \n  * 쿠팡 등에서 꾸준히 상위권을 차지하고 있는 대표적인 스테디셀러 제품입니다.\n  * 1400W의 고속 열풍 순환 화력으로 냉동식품이나 삼겹살 등을 겉바속촉하게 잘 구워냅니다.\n  * 아날로그 방식의 **듀얼 다이얼(온도/시간)**로 조작이 매우 직관적이라 기계치나 부모님들도 쉽게 쓸 수 있습니다.\n  * 바스켓이 분리되어 세척하기 편하다는 평이 많습니다.\n\n### 2. 재원전자 버디쿡 에어프라이어 (3.9L 등 소형 라인)\n* **가격대:** 약 4만~5만 원대\n* **특징:**\n  * 가성비 가전 브랜드로 유명한 버디쿡의 소형 라인업입니다.\n  * 동급 가격대 대비 살짝 더 여유 있는 용량(약 3.9L)을 제공하여 1인 가구가 배달 음식 남은 것 데우기나 간단한 요리를 해 먹기에 최적입니다.\n  * 마감이나 성능 면에서 기본기에 충실하여 평점과 랭킹 점수가 높습니다.\n\n### 3. 리빙센스 에어프라이어 (3.5L 급)\n* **가격대:** 약 4만~4만 8천 원대\n* **특징:**\n  * 주방 가전으로 인지도 있는 리빙센스의 보급형 모델입니다.\n  * 세라믹 등 위생적인 코팅 방식을 적용하거나, 깔끔한 디자인으로 자취방 인테리어와 잘 어울리는 것이 장점입니다.\n  * 크기가 아담하여 주방 공간을 많이 차지하지 않습니다.\n\n### 4. 대웅모닝컴 에어프라이어 (3.5L ~ 4L 급)\n* **가격대:** 약 3만~4만 원대\n* **특징:**\n  * 가성비의 대명사 브랜드답게 가격이 매우 저렴합니다.\n  * 화려한 부가 기능은 없지만 에어프라이어 본연의 기능(열풍 조리)에 충실하여, 예산을 최대한 아끼고 싶은 자취생들에게 추천합니다.\n\n---\n\n### 💡 5만원 이하 에어프라이어 구매 및 사용 팁\n1. **용량 선택:** 5만원 이하 제품은 대부분 3~4L(바스켓형)입니다. 닭 한 마리를 통째로 넣는 등 대용량 요리보다는 **간편식, 냉동식품, 삼겹살 구이, 1~2인분 조리**에 알맞습니다.\n2. **조작 방식:** 이 가격대에서는 터치 패널보다 고장 위험이 적고 직관적인 **다이얼(기계식) 방식**이 내구성 면에서 더 무난하게 오래 쓰는 경우가 많습니다.\n3. **세척 편의성:** 바스켓과 내부 트레이가 완전히 분리되는지, 코팅 처리가 잘 되어 있어 기름때가 잘 닦이는지(논스틱 코팅 여부) 확인하고 구매하시는 것이 좋습니다.",
        "entities": [
          {
            "id": "de3cfda2-1110-476a-b7da-c3acea6c10f5",
            "slug": "홈플래닛-af-611",
            "name": "홈플래닛 AF-611",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "ab622c74-440c-4435-8815-cbb09cfe70f9",
            "slug": "재원전자-버디쿡-에어프라이어-3-9l",
            "name": "재원전자 버디쿡 에어프라이어 3.9L",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "0da96429-b542-4afb-abe6-1d59edf12955",
            "slug": "리빙센스-에어프라이어",
            "name": "리빙센스 에어프라이어",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "9fc2e9cb-cec2-425a-b90a-733f21228a10",
            "slug": "대웅모닝컴-에어프라이어",
            "name": "대웅모닝컴 에어프라이어",
            "rank": 4,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://pickreview.co.kr/best-budget-air-fryer-2025/",
            "domain": "pickreview.co.kr",
            "title": "pickreview.co.kr",
            "type": "other"
          },
          {
            "url": "https://nosearch.com/recommendation/ranking/kitchen/air_fryer/%EC%9E%90%EC%B7%A8%EC%9A%A9-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4",
            "domain": "nosearch.com",
            "title": "nosearch.com",
            "type": "other"
          },
          {
            "url": "https://www.youtube.com/watch?v=gvP8Lt51-kc",
            "domain": "youtube.com",
            "title": "youtube.com",
            "type": "social"
          },
          {
            "url": "https://www.ajd.co.kr/contents/basic-tip/detail/%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4_%EC%B6%94%EC%B2%9C_TOP_5_:__%EC%9D%B8%EA%B8%B0_%EC%98%A4%EB%B8%90%ED%98%95_%EC%9A%94%EB%A6%AC_%EC%84%B1%EB%8A%A5,_%EA%B0%80%EA%B2%A9_%EB%B9%84%EA%B5%90_%EC%95%84%EC%9D%B4%EB%8B%89,_%ED%92%80%EB%AC%B4%EC%9B%90,_%EC%9B%90%EB%8D%94%EC%8A%A4%EB%A6%AC%EB%B9%99,_%ED%95%B4%ED%94%BC%EC%BD%9C,_%EC%98%A4%EC%BF%A0-44811",
            "domain": "ajd.co.kr",
            "title": "ajd.co.kr",
            "type": "other"
          },
          {
            "url": "https://pickreview.co.kr/oyeah-airfryer-5l-review/",
            "domain": "pickreview.co.kr",
            "title": "pickreview.co.kr",
            "type": "other"
          }
        ]
      },
      {
        "model_id": "openai/gpt-6-luna",
        "status": "ok",
        "response_text": "**가성비만 보면 무표 4L 에어프라이어를 추천해요.** 확인 시 오늘의집에서 **37,900원·무료배송**이고, 4L라 1~2인 가구가 쓰기 무난합니다. 온도·시간을 다이얼로 조절하는 기본형이며, 상품 정보상 소비전력은 1,300~1,500W입니다. ([store.ohou.se](https://store.ohou.se/goods/3617410?affect_type=ProductCategoryIndex&utm_source=openai))\n\n| 추천 | 확인 가격 | 이런 경우에 잘 맞아요 |\n|---|---:|---|\n| **무표 4L** | **37,900원** | 가격과 용량을 우선할 때 |\n| **라쿠진 에센셜 3L** | **약 48,900~49,900원** | 작은 주방이나 1인 가구, 비교적 컴팩트한 제품을 원할 때 |\n\n라쿠진은 3L·1200W 제품으로, 온도는 최대 200℃까지 조절됩니다. 판매처에 따라 가격 차이가 있어 **배송비 포함 5만 원 이하인지** 확인하고 구매하세요. ([store.ohou.se](https://store.ohou.se/goods/922908?utm_source=openai))\n\n**한 줄 결론:** 특별히 작은 제품이 필요한 게 아니라면 **무표 4L**가 가격 대비 용량이 좋아 보여요. 가격과 리뷰 수는 판매처·시점에 따라 달라질 수 있습니다. ([store.ohou.se](https://store.ohou.se/goods/3617410?affect_type=ProductCategoryIndex&utm_source=openai))",
        "entities": [
          {
            "id": "1d6fea84-b3ca-48a6-8df2-af2b0aa931bd",
            "slug": "라쿠진-에센셜-3l",
            "name": "라쿠진 에센셜 3L",
            "rank": 2,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://store.ohou.se/goods/3617410?affect_type=ProductCategoryIndex",
            "domain": "store.ohou.se",
            "title": "무표 [오늘의집 단독] 2인가구 가성비 에어프라이어 4L",
            "type": "shopping"
          },
          {
            "url": "https://store.ohou.se/goods/922908",
            "domain": "store.ohou.se",
            "title": "에어프라이어·튀김기 > 시그니처 에어프라이어 3L | 오늘의집 쇼핑",
            "type": "shopping"
          }
        ]
      },
      {
        "model_id": "serpapi/google-ai-overview",
        "status": "ok",
        "response_text": "5만 원 이하 예산에서는\n\n## 추천 제품 (바스켓형 5만 원 이하 라인업)\n\n- 재원전자 버디쿡 BD8002S: 3.9L 일체형 바스켓에 불소 코팅과 1,300W 화력을 갖춘 실속형 모델입니다. 노써치 1인용 소형 랭킹과 PickReview 리뷰에서 4만~5만 원대 가성비 선택지로 꼽혔으며, 기계식 타이머 특유의 째깍거림과 시간 되돌림 뻑뻑함은 감안해야 합니다.\n\n- 홈플래닛 에어프라이어 3.5L : 1,400W 고속 열풍과 듀얼 다이얼 조작을 내세운 입문용 스테디셀러입니다. PickReview 리뷰 기준으로 냉동식품·삼겹살 조리력이 무난하지만, 전원 코드가 짧은 편이라 콘센트 위치나 멀티탭 배치를 확인하는 게 좋습니다.\n\n- 홍진테크 아토만 AT-3520AF: 3.5L 용량에 1,500W 소비전력, 테프론 코팅을 적용한 소형 모델입니다. 노써치 1인용 소형 랭킹에서 3만 원대 후반~4만 원대 중반 구간으로 소개되었습니다.\n\n- 대웅모닝컴 KN-AF401 : 3.5L 용량과 1,300W 출력, 불소 코팅을 갖춘 국내 브랜드 계열 소형 바스켓 모델입니다. 노써치 1인용 소형 랭킹 기준 4만 원대 가격대로 분류됩니다.\n\n## 구매 전 체크포인트\n\n- 용량·조작 방식: 1인 식사 위주면 3.5~4.5L가 자리 차지가 적고, 다이얼식은 단순하지만 중간 취소나 눈금 미세 조절이 불편할 수 있습니다.\n\n- 대용량 대안: 5만 원대 초반부터는 오븐형·5L급 제품도 검색되므로, 통닭이나 여러 재료를 한 번에 굽고 싶다면 예산을 조금만 넓히는 편이 유리합니다.\n\n- 가격 변동: 온라인몰 프로모션과 판매처에 따라 5만 원을 넘길 수 있으니 장바구니 기준 최종가와 코팅·AS 조건을 함께 확인하세요.\n\n자세한 비교는 노써치 에어프라이어 1인용 소형 랭킹 _cKoma9rPEIGv5NoP0q_YgQg_31 과 PickReview 가성비 에어프라이어 비교 _cKoma9rPEIGv5NoP0q_YgQg_32 에서 확인할 수 있습니다.",
        "entities": [
          {
            "id": "45040092-fa60-4703-85b3-573667ac64dc",
            "slug": "재원전자-버디쿡-bd8002s",
            "name": "재원전자 버디쿡 BD8002S",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "de3cfda2-1110-476a-b7da-c3acea6c10f5",
            "slug": "홈플래닛-af-611",
            "name": "홈플래닛 AF-611",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "8a03d46c-dfd4-44ea-ad8d-80114388ab78",
            "slug": "홍진테크-아토만-at-3520af",
            "name": "홍진테크 아토만 AT-3520AF",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "4cb031d1-80f0-498e-a770-6a20160d0e98",
            "slug": "대웅모닝컴-kn-af401",
            "name": "대웅모닝컴 KN-AF401",
            "rank": 4,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://nosearch.com/recommendation/ranking/kitchen/air_fryer/%EC%9E%90%EC%B7%A8%EC%9A%A9-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4",
            "domain": "nosearch.com",
            "title": "에어프라이어 1인용 소형 순위(랭킹)! TOP6 (2026년)",
            "type": "other"
          },
          {
            "url": "https://pickreview.co.kr/best-budget-air-fryer-2025/",
            "domain": "pickreview.co.kr",
            "title": "가성비 에어프라이어 추천 TOP 5 | 2025년 실사용 리뷰 비교 분석",
            "type": "other"
          },
          {
            "url": "https://m.blog.naver.com/forgoodlife_/224054722976",
            "domain": "m.blog.naver.com",
            "title": "2026년 최신 디시 추천 TOP7 \"에어프라이어\" 총정리",
            "type": "portal"
          },
          {
            "url": "https://m.blog.naver.com/policesmk/222601783755",
            "domain": "m.blog.naver.com",
            "title": "4만원대부터 6만원대까지 가성비 에어프라이어 3종 추천!",
            "type": "portal"
          },
          {
            "url": "https://nosearch.com/recommendation/pick/kitchen/air_fryer",
            "domain": "nosearch.com",
            "title": "에어프라이어 추천 : 인기 TOP 5 리뷰&비교 (2026년)",
            "type": "other"
          },
          {
            "url": "https://ekdma5247.tistory.com/51",
            "domain": "ekdma5247.tistory.com",
            "title": "연말 홈파티·선물로 좋은 가성비 에어프라이어 3종 비교 추천 (5만~9만 원대) - 생활정보 보따리",
            "type": "portal"
          }
        ]
      },
      {
        "model_id": "serpapi/naver-ai-mode",
        "status": "ok",
        "response_text": "5만 원 이하에서는 **재원전자 대용량 바스켓형**이 3.9L 용량에 43,900원, **매직쉐프 MEA-B50DB**가 5L 용량에 44,900원입니다. 더 큰 용량과 오븐형을 원한다면 **재원전자 이지클린 감성 오븐형**이 14L에 49,900원이에요. [1, 2, 3]\n\n### 용량 및 형태별 주요 특징\n\n| 제품 | 용량 | 형태 | 조작 방식 |\n|---|---:|---|---|\n| 재원전자 대용량 바스켓형 | 3.9L | 바스켓형 | 다이얼식 |\n| 매직쉐프 MEA-B50DB | 5L | 바스켓형 | 터치식 |\n| 재원전자 이지클린 감성 오븐형 | 14L | 오븐형 | 다이얼식 |\n\n [1, 2, 3]\n\n바스켓형은 **바스켓을 빼서 재료를 넣고 빼기 편한** 형태예요. 오븐형은 **3단 트레이와 내부 조명**이 있어 여러 층에 재료를 놓고 조리 상태를 확인하기 좋습니다. [1, 2, 3]\n\n### 재원전자 대용량 바스켓형 에어프라이어\n- [[네이버 1등 국민에어프라이어] 재원전자 대용량 바스켓형 에어프라이어](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11359595220&tr=aitab)\n\n**바스켓을 빼면 전원이 자동으로 차단**돼요. 타이머는 30분이고, 무상 보증 기간은 3년입니다. [1]\n\n### 매직쉐프 대용량 에어프라이어\n- [매직쉐프 에어프라이어 MEA-B50DB 대용량 에어프라이어 튀김기 5L 대용량](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=4813921128&tr=aitab)\n\n**터치식 화면과 자동요리 모드**가 있어 다이얼보다 화면 조작을 선호할 때 잘 맞아요. 타이머는 60분이고, 무상 보증 기간은 1년입니다. [2]\n\n### 재원전자 감성 오븐형 에어프라이어\n- [[연말세일혜택가] 이지클린 감성 오븐형 에어프라이어 14L 실속형 오븐](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11102449046&tr=aitab)\n\n**베이킹 트레이와 그릴, 에어프라이어망**이 포함돼요. 과일이나 식품을 말리는 기능도 있어 튀김 외에 건조 용도로도 쓸 수 있습니다. [3]\n\n### 그 외 추천 에어프라이어\n- [이놀 보이는 스텐 에어프라이어 2L 미니 소형 1인가구 에어프라이기 투명 에어후라이기](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12838664547&tr=aitab)\n- [히커 소형 에어프라이어 미니 캠핑용 1인용 군밤 고구마 감자](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=9348450802&tr=aitab)\n- [키친아트 보이는 에어프라이어 소형 투명 내열 에어프라이기 에어후라이](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11955884791&tr=aitab)\n\n**혼자 살면서 조리 상태를 자주 확인하고 싶다면** 이놀 2L가 투명창과 분리형 받침대를 갖췄어요. **군밤이나 고구마를 소량으로 조리한다면** 히커 1.5L가 가볍고, **4L급 바스켓형을 원한다면** 키친아트 4.2L가 조리 확인창과 분리형 바스켓을 갖췄습니다. [4, 5, 6]\n\n주로 어떤 요리를 하실 예정인가요? (냉동식품, 통삼겹, 베이킹) 용도에 따라 적합한 크기와 기능의 제품으로 좁혀 드릴게요.\n\n[1] [[네이버 1등 국민에어프라이어] 재원전자 대용량 바스켓형 에어프라이어](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11359595220&tr=aitab)\n[2] [매직쉐프 에어프라이어 MEA-B50DB 대용량 에어프라이어 튀김기 5L 대용량](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=4813921128&tr=aitab)\n[3] [[연말세일혜택가] 이지클린 감성 오븐형 에어프라이어 14L 실속형 오븐](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11102449046&tr=aitab)\n[4] [이놀 보이는 스텐 에어프라이어 2L 미니 소형 1인가구 에어프라이기 투명 에어후라이기](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12838664547&tr=aitab)\n[5] [히커 소형 에어프라이어 미니 캠핑용 1인용 군밤 고구마 감자](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=9348450802&tr=aitab)\n[6] [키친아트 보이는 에어프라이어 소형 투명 내열 에어프라이기 에어후라이](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11955884791&tr=aitab)\n\nAI 답변으로 정확하지 않은 정보가 포함될 수 있어요.",
        "entities": [
          {
            "id": "ac82b621-ede3-46e0-94de-ab89ed4875af",
            "slug": "재원전자-대용량-실속형-바스켓-에어프라이어",
            "name": "재원전자 대용량 실속형 바스켓 에어프라이어",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "596edf5a-f55c-4d94-8f04-bfbc27997aad",
            "slug": "매직쉐프-에어프라이어-mea-b50db",
            "name": "매직쉐프 에어프라이어 MEA-B50DB",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "6d625dc3-db39-4ec0-9222-c547518931cb",
            "slug": "재원전자-이지클린-감성-오븐형",
            "name": "재원전자 이지클린 감성 오븐형",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "f8a76150-9df6-460c-be24-fdac1a390616",
            "slug": "이놀-보이는-스텐-에어프라이어-2l",
            "name": "이놀 보이는 스텐 에어프라이어 2L",
            "rank": 4,
            "role": "answer"
          },
          {
            "id": "9dd2f0e9-94c3-49d7-b6ce-69960cec326e",
            "slug": "히커-소형-에어프라이어",
            "name": "히커 소형 에어프라이어",
            "rank": 5,
            "role": "answer"
          },
          {
            "id": "294b0440-8908-49fd-a818-914b23de543d",
            "slug": "키친아트-4-2l-에어프라이어",
            "name": "키친아트 4.2L 에어프라이어",
            "rank": 6,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11359595220&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[네이버 1등 국민에어프라이어] 재원전자 대용량 바스켓형 에어프라이어",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=4813921128&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "매직쉐프 에어프라이어 MEA-B50DB 대용량 에어프라이어 튀김기 5L 대용량",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11102449046&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[연말세일혜택가] 이지클린 감성 오븐형 에어프라이어 14L 실속형 오븐",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12838664547&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "이놀 보이는 스텐 에어프라이어 2L 미니 소형 1인가구 에어프라이기 투명 에어후라이기",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=9348450802&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "히커 소형 에어프라이어 미니 캠핑용 1인용 군밤 고구마 감자",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=11955884791&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "키친아트 보이는 에어프라이어 소형 투명 내열 에어프라이기 에어후라이",
            "type": "shopping"
          }
        ]
      },
      {
        "model_id": "serpapi/naver-ai-overview",
        "status": "ok",
        "response_text": "5만원 이하의 가성비 에어프라이어로는 1\\~2인 가구의 소량 조리나 냉동식품 데우기에 적합한 미니 사이즈 제품들이 추천됩니다.\n\n### 5만원 이하 가성비 에어프라이어 추천 제품 비교[4] [10]\n\n| 제품명 | 용량 | 가격대 | 주요 특징 | 추천 대상 |\n|---|---|---|---|---|\n| 홈플래닛 미니 에어프라이어 | 2L | 2만 원대 중후반 | 아주 직관적인 다이얼 방식 조작, 초가성비 | 냉동식품만 빠르게 데워 먹을 원룸러 |\n| 이놀 투명창 소형 미니 에어프라이어 | 2L | 2만 원대 후반 | 전면 투명창 탑재, 요리 과정 실시간 확인 가능 | 요리 초보자 |\n| 쿠쿠 미니 원터치 에어프라이어 | 3L | 5만 원대 | 대기업 브랜드의 깔끔함, 디지털 터치 조작 | 깔끔한 디지털 조작과 쉬운 설거지를 원하는 실속파 |\n\n### 기타 고려할 만한 제품 및 정보\n\n*   재원전자 버디쿡 에어프라이어 3.9L는 4만원대에서 찾아볼 수 있으며, 가성비가 좋은 제품으로 언급됩니다.[3] [7]\n*   OYEAH 저소음 에어프라이어 4.5L는 용량 대비 가격이 착하고 저소음 기능이 장점입니다.[5] [8]\n*   키친아트 KAF-3153 투명도어바스켓 에어프라이어 4.2L는 3만원대에서 투명창을 갖춘 가성비 제품으로 언급됩니다.[10]",
        "entities": [
          {
            "id": "b1b51944-4be5-4f17-98e0-f8347a28b7fb",
            "slug": "홈플래닛-미니-에어프라이어",
            "name": "홈플래닛 미니 에어프라이어",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "6c79227f-ae17-42a1-b7bc-9cd8429568f8",
            "slug": "이놀-투명창-소형-미니-에어프라이어",
            "name": "이놀 투명창 소형 미니 에어프라이어",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "313476b0-a021-4ff2-93e6-23d72bc29183",
            "slug": "쿠쿠-미니-에어프라이어",
            "name": "쿠쿠 미니 에어프라이어",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "ab622c74-440c-4435-8815-cbb09cfe70f9",
            "slug": "재원전자-버디쿡-에어프라이어-3-9l",
            "name": "재원전자 버디쿡 에어프라이어 3.9L",
            "rank": 4,
            "role": "answer"
          },
          {
            "id": "f5a9f27a-fcef-4562-995e-d5859505cc97",
            "slug": "oyeah-저소음-에어프라이어-4-5l",
            "name": "OYEAH 저소음 에어프라이어 4.5L",
            "rank": 5,
            "role": "answer"
          },
          {
            "id": "294b0440-8908-49fd-a818-914b23de543d",
            "slug": "키친아트-4-2l-에어프라이어",
            "name": "키친아트 4.2L 에어프라이어",
            "rank": 6,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://nosearch.com/recommendation/ranking/air_fryer/air_fryer/%EC%9E%90%EC%B7%A8%EC%9A%A9-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4",
            "domain": "nosearch.com",
            "title": "에어프라이어 1인용 소형 순위(랭킹)! TOP6 (2026년)",
            "type": "other"
          },
          {
            "url": "https://blog.naver.com/jjangse8994/224375309095",
            "domain": "blog.naver.com",
            "title": "가성비 미니 에어프라이어 3종 비교",
            "type": "portal"
          },
          {
            "url": "https://www.genrank.com/ko-kr/e/oyeah-%EC%A0%80%EC%86%8C%EC%9D%8C-%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4-4-5l",
            "domain": "genrank.com",
            "title": "OYEAH 저소음 에어프라이어 4.5L: GenRank.com 순위 | GenRank.com",
            "type": "other"
          },
          {
            "url": "https://unnisallim.pages.dev/guides/air-fryer",
            "domain": "unnisallim.pages.dev",
            "title": "에어프라이어 추천 2026 — 식구 수별 용량 고르는 법",
            "type": "other"
          },
          {
            "url": "https://bowling-cp.gloria27.com/%EC%97%90%EC%96%B4%ED%94%84%EB%9D%BC%EC%9D%B4%EC%96%B4-%EC%B6%94%EC%B2%9C-%EB%AD%90%EA%B0%80-%EB%8B%A4%EB%A5%B8%EC%A7%80-%EB%AA%A8%EB%A5%B4%EA%B2%A0%EB%8B%A4%EB%A9%B4-%EC%9D%B4%EA%B2%83%EB%A7%8C-2/",
            "domain": "bowling-cp.gloria27.com",
            "title": "에어프라이어 추천 뭐가 다른지 모르겠다면 이것만 보세요",
            "type": "other"
          },
          {
            "url": "https://cafe.naver.com/directwedding/9523783?art=ZXh0ZXJuYWwtc2VydmljZS1uYXZlci1haS1icmllZmluZw.eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJjYWZlVHlwZSI6IkNBRkVfVVJMIiwiYXJ0aWNsZUlkIjo5NTIzNzgzLCJjYWZlVXJsIjoiZGlyZWN0d2VkZGluZyIsImlzc3VlZEF0IjoxNzk3Njk2MTEzMTM2fQ.FMm4JnFRX1TCjNq80aDfDDaShHfBenDldJiLzdWt5F4&tc=naver_search_aib",
            "domain": "cafe.naver.com",
            "title": "키친아트 KAF-3153 투명도어바스켓 에어프라이어 4.2L 후기",
            "type": "community"
          }
        ]
      }
    ]
  },
  "beauty-masks-best-general-2": {
    "week_start": "2026-12-20",
    "methodology_version": "7.2",
    "question": {
      "id": "6c797901-7826-4513-8a7b-6fced09829c3",
      "slug": "beauty-masks-best-general-2",
      "text": "피부 진정에 좋은 마스크팩 추천해 줘",
      "status": "active",
      "intent": "best",
      "topic": "",
      "categories": [
        "products-beauty-masks"
      ],
      "categoryNames": [
        "뷰티 및 퍼스널케어"
      ],
      "week_start": "2026-12-20",
      "week": "2026-52",
      "methodology_version": "7.2",
      "url": "https://www.genrank.com/ko-kr/q/beauty-masks-best-general-2",
      "category_url": "https://www.genrank.com/ko-kr/c/products-beauty-masks"
    },
    "models": [
      {
        "model_id": "anthropic/claude-haiku-5.5",
        "name": "Claude Haiku 5.5",
        "provider": "Anthropic",
        "weight": 0.19,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "google/gemini-3.5-flash-lite",
        "name": "Gemini 3.5 Flash-Lite",
        "provider": "Google",
        "weight": 0.16,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "openai/gpt-6-luna",
        "name": "GPT-6 Luna",
        "provider": "OpenAI",
        "weight": 0.25,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/google-ai-overview",
        "name": "Google AI Overviews",
        "provider": "Google",
        "weight": 0.09,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/naver-ai-mode",
        "name": "Naver AI Tab",
        "provider": "Naver",
        "weight": 0.08,
        "web_search": true,
        "collection": "api"
      },
      {
        "model_id": "serpapi/naver-ai-overview",
        "name": "Naver AI Briefing",
        "provider": "Naver",
        "weight": 0.23,
        "web_search": true,
        "collection": "api"
      }
    ],
    "responses": [
      {
        "model_id": "anthropic/claude-haiku-5.5",
        "status": "ok",
        "response_text": "피부 진정용 마스크팩은 국내 사용자 리뷰 랭킹에서 자주 보이는 제품 위주로 골라봤어요. 순위는 시기마다 바뀌니 구매 전에 최신 순위를 확인하세요.\n\n**국내 리뷰 랭킹 상위 제품 (시트 마스크)**\n- **프리메이 올리브 시카 카밍 앰플 마스크**: 화해 시트마스크 랭킹 1위예요. 리뷰 4.73점, 5,747개 리뷰가 달려 있습니다. \n- **비플레인 시카풀 카밍 마스크**: 진정이 필요할 때 응급용으로 쓰는 마스크로 불리며, 강한 진정감과 넉넉한 앰플 에센스에 대한 후기가 반복해서 나와요.\n- **메디힐 티트리 에센셜 마스크 진정 수분**: 올리브영 마스크/팩 랭킹 1위예요. 수분과 진정을 함께 원하는 분께 맞아요.\n- **다자연 어성초 마스크팩**: 리뷰 수가 2만 6천 개 이상으로 많고, 어성초 진정 계열을 찾는다면 후보예요.\n- **나드 티트리 진정 수분 마스크팩**: 화해 랭킹에 꾸준히 올라 있는 티트리 계열 제품이에요.\n\n**가성비 제품 (다이소)**\n- **VT 시카 카밍 마스크팩**: 다이소 진정 마스크 랭킹에서 상위권에 있어요. 일부 사용자는 진정 효과가 좋았다고 평가했지만, 한 번 써 보고는 효과를 잘 못 느꼈다는 후기도 있어요.\n- **제이엠솔루션 릴리프 핏 어성초 마스크팩**: 1,000원대라 부담이 적고, 어성초 진정 목적이라면 시도해 볼 만해요.\n\n**열감·홍조가 심할 때 (쿨링 계열)**\n- **포테놀 카밍 워시오프팩**: 화해 워시오프 팩 랭킹 상위권이에요. 열감 쿨링과 진정 케어를 내세운 제품입니다.\n- **Dr. Jart+ Cryo Rubber Firming Face Mask (해외)**: CNN 테스트에서 수분감이 뚜렷했고 쿨링되며 진정되는 느낌이 있었다고 평가됐어요.\n- **Rael Cryo + Soothing Hydrogel Mask (해외)**: 홍조가 잘 생기는 피부를 위한 추천으로 소개되어 있어요. 버섯 추출물이 닿을 때 시원한 느낌을 주는 성분입니다.\n\n**고르는 팁**\n- 진정 성분으로는 시카(병풀), 어성초, 티트리, 판테놀 등이 자주 쓰여요.\n- 민감성이 높거나 처음 써 보는 제품이라면 팔 안쪽에 먼저 패치 테스트를 해 보세요.\n- 피부가 붉고 따갑거나 진정이 잘 안 되는 상태가 오래가면 피부과 상담을 권해요.\n\n피부 타입(건성, 지성, 민감성)이나 예산을 알려주시면 더 좁혀서 추천해 드릴게요.",
        "entities": [
          {
            "id": "1c820aab-b185-494d-a83a-9072462a342f",
            "slug": "프리메이-올리브-시카-카밍-앰플-마스크",
            "name": "프리메이 올리브 시카 카밍 앰플 마스크",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "b682c911-bbc5-4d02-b8b6-cf8608d835bc",
            "slug": "비플레인-시카풀-마스크",
            "name": "비플레인 시카풀 마스크",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "6bacaaac-c679-4137-be73-58a515db5733",
            "slug": "메디힐-티트리-에센셜-마스크",
            "name": "메디힐 티트리 에센셜 마스크",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "c06b17e4-b03e-4581-ab0a-e747dac54069",
            "slug": "다자연-어성초-마스크팩",
            "name": "다자연 어성초 마스크팩",
            "rank": 4,
            "role": "answer"
          },
          {
            "id": "cc605778-9d70-4ca3-b383-5d37f182230d",
            "slug": "나드-티트리-진정-수분-마스크팩",
            "name": "나드 티트리 진정 수분 마스크팩",
            "rank": 5,
            "role": "answer"
          },
          {
            "id": "11d94f03-f428-4cb1-8d49-649e486f47e2",
            "slug": "vt-시카-카밍-마스크팩",
            "name": "VT 시카 카밍 마스크팩",
            "rank": 6,
            "role": "answer"
          },
          {
            "id": "1fde8b81-3f2c-48ce-b266-ce7f495b9e42",
            "slug": "제이엠솔루션-릴리프-핏-어성초-마스크팩",
            "name": "제이엠솔루션 릴리프 핏 어성초 마스크팩",
            "rank": 7,
            "role": "answer"
          },
          {
            "id": "dd850f3a-a35e-4846-825a-9346a4d6bc79",
            "slug": "니얼지-워시오프팩-포테놀카밍",
            "name": "니얼지 워시오프팩 [포테놀카밍]",
            "rank": 8,
            "role": "answer"
          },
          {
            "id": "7d9a40fa-1597-469d-920f-fd0254713a44",
            "slug": "dr-jart-cryo-rubber-firming-face-mask-2",
            "name": "Dr. Jart+ Cryo Rubber Firming Face Mask",
            "rank": 9,
            "role": "answer"
          },
          {
            "id": "bd9b3e6d-1c09-44f4-8499-55a626413ba2",
            "slug": "rael-cryo-soothing-hydrogel-mask",
            "name": "Rael Cryo + Soothing Hydrogel Mask",
            "rank": 10,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://www.hwahae.co.kr/rankings?english_name=category&theme_id=4219",
            "domain": "hwahae.co.kr",
            "title": "진정 시트마스크 추천 BEST",
            "type": "directory"
          },
          {
            "url": "https://www.hwahae.com/blog/2026/03/12/top-rated-soothing-sheet-mask-2026/",
            "domain": "hwahae.com",
            "title": "Best Korean Sheet Mask: Top Soothing Masks (4.5★ Reviews)",
            "type": "other"
          },
          {
            "url": "https://www.glowpick.com/stores/42?cate1Id=8&cate2Id=37&cate3Ids=129&monthTerm=24",
            "domain": "glowpick.com",
            "title": "다이소 진정마스크 추천 제품 TOP20 ㅣ 소비자가 직접 뽑는 뷰티 랭킹, 글로우픽",
            "type": "directory"
          },
          {
            "url": "https://us.cnn.com/cnn-underscored/reviews/best-sheet-masks",
            "domain": "us.cnn.com",
            "title": "The best sheet masks in 2026, tested by editors",
            "type": "media"
          }
        ]
      },
      {
        "model_id": "google/gemini-3.5-flash-lite",
        "status": "ok",
        "response_text": "피부 진정에 효과적이기로 소문난, 올리브영 및 뷰티 어워드 등에서 꾸준히 사랑받는 대표적인 진정 마스크팩들을 추천해 드립니다. 본인의 피부 타입과 고민에 맞춰 선택해 보세요!\n\n---\n\n### 1. 아비브 (Abib) - 껌딱지 시트 마스크 어성초 스티커 / 약산성 pH 시트 마스크 어성초 핏\n* **주요 특징:** 민감성 피부 구원투수로 유명한 어성초 추출물이 함유되어 있어, 울긋불긋 성난 피부나 트러블 진정에 탁월합니다. \n* **추천 이유:** \n  * '껌딱지 스티커' 라인은 초극세사 시트가 피부에 완벽하게 밀착되어 에센스의 유효 성분을 깊숙이 전달해 줍니다. \n  * 저자극 약산성 포뮬러라 피부가 극도로 예민해졌을 때 부담 없이 쓰기 좋은 데일리 진정 팩입니다.\n\n### 2. 메디힐 (MEDIHEAL) - 티트리 에센셜 마스크 / 마데카소사이드 에센셜 마스크 흔적 리페어\n* **주요 특징:** 마스크팩 스테디셀러의 명가 메디힐의 대표 진정 라인입니다.\n* **추천 이유:**\n  * **티트리 에센셜:** 산뜻한 티트리 성분이 들어가 있어 과도한 유분기와 열감을 잡고 홍조와 트러블을 빠르게 진정시켜 줍니다. 지성·복합성 피부에 특히 추천합니다.\n  * **마데카소사이드:** 피부 흔적과 손상된 장벽 케어에 도움을 주어, 트러블이 지나간 자리를 케어하고 싶을 때 좋습니다.\n\n### 3. 토리든 (Torriden) - 밸런스풀 시카 마스크\n* **주요 특징:** 수분 장인이 만든 시카 진정 팩으로, 알란토인과 저분자 시카 성분이 복합적으로 작용합니다.\n* **추천 이유:** \n  * 수분감 넘치는 가벼운 에센스가 듬뿍 들어 있어 끈적임 없이 촉촉하게 흡수됩니다. \n  * 트러블 피부나 피지 분비로 인해 번들거리면서도 속건조가 있는 피부에 유수분 밸런스를 맞춰주며 산뜻하게 진정시켜 줍니다.\n\n### 4. 듀이트리 (DEWYTREE) - AC 딥 열감 진정 마스크\n* **주요 특징:** 자외선이나 외부 자극으로 인해 얼굴에 **‘열감’**이 올랐을 때 즉각적인 쿨링과 진정을 도와주는 마스크팩입니다.\n* **추천 이유:** \n  * 피부 온도를 빠르게 낮춰주어 붉은 기(홍조)를 잡는 데 효과적입니다. \n  * 여름철이나 야외 활동 후 화끈거리는 피부를 급속 냉각·진정시키고 싶을 때 제격입니다.\n\n### 5. 바이오던스 (BIODANCE) - 하이드로 딥 세라 마스크 (겔 마스크)\n* **주요 특징:** 에센스를 굳혀 만든 도톰한 고밀도 콜라겐·겔 마스크팩입니다.\n* **추천 이유:** \n  * 시트가 마르면서 에센스가 날아가는 일반 시트팩과 달리, 유효 성분이 피부에 흡수되면서 투명해지는 겔 타입입니다. \n  * 피부 컨디션이 완전히 무너졌거나 극도로 건조하고 예민할 때 스페셜 장벽 진정 케어용으로 붙이고 자거나 오래 방치하기 좋습니다.\n\n---\n\n💡 **Tip:** 피부에 열감이 심할 때는 마스크팩을 **냉장고에 살짝 넣어두었다가 시원하게 사용**하시면 진정 및 쿨링 효과를 훨씬 더 극대화할 수 있습니다!",
        "entities": [
          {
            "id": "27394ed9-443c-4d5b-9a99-647ef434f64c",
            "slug": "아비브-어성초-스티커-마스크팩",
            "name": "아비브 어성초 스티커 마스크팩",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "cb25e251-32f5-4e4c-a230-aaa119458775",
            "slug": "아비브-약산성-ph-시트-마스크-어성초-핏",
            "name": "아비브 약산성 pH 시트 마스크 어성초 핏",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "6bacaaac-c679-4137-be73-58a515db5733",
            "slug": "메디힐-티트리-에센셜-마스크",
            "name": "메디힐 티트리 에센셜 마스크",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "9c84d712-e0bf-43c2-8d55-646397ad0a51",
            "slug": "메디힐-마데카소사이드-에센셜-마스크",
            "name": "메디힐 마데카소사이드 에센셜 마스크",
            "rank": 4,
            "role": "answer"
          },
          {
            "id": "3e0996f2-2741-4d7e-b4ce-36676d772720",
            "slug": "토리든-밸런스풀-시카-시트-마스크",
            "name": "토리든 밸런스풀 시카 시트 마스크",
            "rank": 5,
            "role": "answer"
          },
          {
            "id": "a6476a28-7668-4308-ac2b-a42b0f3decd9",
            "slug": "듀이트리-ac-열감-진정-마스크",
            "name": "듀이트리 AC 열감 진정 마스크",
            "rank": 6,
            "role": "answer"
          },
          {
            "id": "42551c0e-ad92-4c26-883d-0f77e21f7c45",
            "slug": "바이오던스-하이드로-세라놀-리얼-딥-마스크",
            "name": "바이오던스 하이드로 세라놀 리얼 딥 마스크",
            "rank": 7,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://www.glowpick.com/awards/v2/37?categoryIdFirst=5491",
            "domain": "glowpick.com",
            "title": "glowpick.com",
            "type": "directory"
          },
          {
            "url": "https://www.youtube.com/shorts/ZN4IF_e2CD8",
            "domain": "youtube.com",
            "title": "youtube.com",
            "type": "social"
          },
          {
            "url": "https://www.pickdailynews.com/news/articleView.html?idxno=371",
            "domain": "pickdailynews.com",
            "title": "pickdailynews.com",
            "type": "other"
          },
          {
            "url": "https://www.haniseoul.com/ko/travels/korea/kbeauty-mask-sheet-soothing",
            "domain": "haniseoul.com",
            "title": "haniseoul.com",
            "type": "other"
          }
        ]
      },
      {
        "model_id": "openai/gpt-6-luna",
        "status": "ok",
        "response_text": "피부 진정용으로는 **향이 강하거나 각질·미백 기능이 강조된 제품보다, 시카·어성초 계열의 순한 시트팩**부터 골라보세요.\n\n- **아비브 약산성 pH 시트 마스크 핏 — 어성초**: 붉고 예민해진 피부에 무난한 선택지예요. 올리브영에서 어성초 옵션으로 판매 중입니다. ([oliveyoung.co.kr](https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?dispCatNo=90000010009&goodsNo=A000000120688&t_click=%ED%8C%90%EB%A7%A4%EB%9E%AD%ED%82%B9_%EB%A7%88%EC%8A%A4%ED%81%AC%ED%8C%A9_%EC%83%81%ED%92%88%EC%83%81%EC%84%B8&t_number=100&t_page=%EB%9E%AD%ED%82%B9&trackingCd=Best_Sellingbest&utm_source=openai))  \n- **메디힐 마데카소사이드 에센셜 마스크**: 부담 없이 써볼 가성비 제품을 찾는다면 추천해요. 올리브영에서 현재 기획 상품으로 판매 중입니다. ([oliveyoung.co.kr](https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?dispCatNo=100000100090001&goodsNo=A000000239095&t_click=%EC%8B%9C%ED%8A%B8%ED%8C%A9_%EC%A0%84%EC%B2%B4__%EC%83%81%ED%92%88%EC%83%81%EC%84%B8&t_number=39&t_page=%EC%B9%B4%ED%85%8C%EA%B3%A0%EB%A6%AC%EA%B4%80&utm_source=openai))  \n- **셀리맥스 더 리얼 시카 카밍 앰플 마스크**: 여러 장 묶음보다 한 장으로 먼저 테스트하고 싶을 때 좋아요. ([oliveyoung.co.kr](https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?dispCatNo=500000101050030&goodsNo=A000000140306&t_click=%EC%83%81%ED%92%88%EC%83%81%EC%84%B8&t_disp_cat_no=500000101050030&t_number=10&t_page=%EA%B8%B0%ED%9A%8D%EC%A0%84%EC%83%81%EC%84%B8&t_plan_name=%ED%94%BC%EB%B6%80+%EA%B3%A0%EB%AF%BC%EB%B3%84+%EB%A7%88%EC%8A%A4%ED%81%AC%ED%8C%A9%F0%9F%99%8C&utm_source=openai))  \n\n**하나만 고르라면:** 무난한 진정용으로는 아비브 어성초, 저렴하게 먼저 써볼 제품은 메디힐 마데카소사이드를 권할게요. 다만 마스크팩이 피부 트러블을 치료하는 건 아니고, 민감한 피부는 성분에 따라 따가울 수도 있어요. 처음이면 작은 부위에 먼저 시험하고, 사용 중 화끈거리거나 가렵다면 바로 떼어내세요. 권장 사용 시간도 넘기지 않는 게 좋습니다. ([aad.org](https://www.aad.org/public/everyday-care/skin-care-secrets/routine/facial-masks-and-skin-care?utm_source=openai))",
        "entities": [
          {
            "id": "cb25e251-32f5-4e4c-a230-aaa119458775",
            "slug": "아비브-약산성-ph-시트-마스크-어성초-핏",
            "name": "아비브 약산성 pH 시트 마스크 어성초 핏",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "9c84d712-e0bf-43c2-8d55-646397ad0a51",
            "slug": "메디힐-마데카소사이드-에센셜-마스크",
            "name": "메디힐 마데카소사이드 에센셜 마스크",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "0d2a963a-de94-4ef5-a4a2-b09c2fa9f74e",
            "slug": "셀리맥스-더-리얼-시카-카밍-앰플-마스크",
            "name": "셀리맥스 더 리얼 시카 카밍 앰플 마스크",
            "rank": 3,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?dispCatNo=90000010009&goodsNo=A000000120688&t_click=%ED%8C%90%EB%A7%A4%EB%9E%AD%ED%82%B9_%EB%A7%88%EC%8A%A4%ED%81%AC%ED%8C%A9_%EC%83%81%ED%92%88%EC%83%81%EC%84%B8&t_number=100&t_page=%EB%9E%AD%ED%82%B9&trackingCd=Best_Sellingbest",
            "domain": "oliveyoung.co.kr",
            "title": "[1매/5종] 아비브 약산성 pH 시트 마스크 핏 1매 (어성초/부활초/아쿠아/글루타치온좀/허니) | 올리브영",
            "type": "shopping"
          },
          {
            "url": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?dispCatNo=100000100090001&goodsNo=A000000239095&t_click=%EC%8B%9C%ED%8A%B8%ED%8C%A9_%EC%A0%84%EC%B2%B4__%EC%83%81%ED%92%88%EC%83%81%EC%84%B8&t_number=39&t_page=%EC%B9%B4%ED%85%8C%EA%B3%A0%EB%A6%AC%EA%B4%80",
            "domain": "oliveyoung.co.kr",
            "title": "[2026 어워즈] 메디힐 마데카소사이드 에센셜 마스크 흔적 리페어 10+1매 기획 | 올리브영",
            "type": "shopping"
          },
          {
            "url": "https://www.oliveyoung.co.kr/store/goods/getGoodsDetail.do?dispCatNo=500000101050030&goodsNo=A000000140306&t_click=%EC%83%81%ED%92%88%EC%83%81%EC%84%B8&t_disp_cat_no=500000101050030&t_number=10&t_page=%EA%B8%B0%ED%9A%8D%EC%A0%84%EC%83%81%EC%84%B8&t_plan_name=%ED%94%BC%EB%B6%80+%EA%B3%A0%EB%AF%BC%EB%B3%84+%EB%A7%88%EC%8A%A4%ED%81%AC%ED%8C%A9%F0%9F%99%8C",
            "domain": "oliveyoung.co.kr",
            "title": "[수분/진정] 셀리맥스 더 리얼 시카 카밍 앰플 마스크 1매입 | 올리브영",
            "type": "shopping"
          },
          {
            "url": "https://www.aad.org/public/everyday-care/skin-care-secrets/routine/facial-masks-and-skin-care",
            "domain": "aad.org",
            "title": "Do facial masks work, and should I add one to my skin care routine?",
            "type": "other"
          }
        ]
      },
      {
        "model_id": "serpapi/google-ai-overview",
        "status": "ok",
        "response_text": "피부 진정용 마스크팩은 [강조 표시 시작] 티트리·어성초·병풀(시카) 계열 중에서 현재 피부 컨디션에 맞춰 고르는 게 가장 무난 [강조 표시 끝] 합니다. 국내 올리브영이나 화해 진정 시트마스크 랭킹\n\n## 진정 마스크팩 추천\n\n- 메디힐 에센셜 마스크 티트리 이 제품의 상세 페이지로 이동합니다. : 트러블이나 붉은기가 올라올 때 가볍게 쓰기 좋은 대표 진정템으로, 산뜻한 마무리감을 찾는 수부지·지성 피부에 자주 꼽힙니다.\n\n- 메디힐 마데카소사이드 에센셜 마스크: 장벽 케어와 수분 보충을 함께 노릴 때 무난하며, 바쁜 아침 퀵 케어나 데일리용으로 활용하기 좋다는 후기가 많습니다.\n\n- 아비브 껌딱지 시트 마스크 어성초 스티커: 밀착력이 좋은 시트와 어성초 성분 조합으로, 끈적임 없이 예민해진 피부를 다독일 때 많이 선택됩니다.\n\n- 토리든 밸런스풀 시카 마스크: 자극을 줄인 시카 계열 수분 진정 라인으로, 실사용자 랭킹에서도 꾸준히 언급되는 편입니다.\n\n- 듀이트리 AC 컨트롤 딥 그린 카밍 마스크: 열감이나 트러블 고민이 있을 때 병풀·진정 성분 위주로 접근하기 좋은 제품입니다.\n\n## 고를 때 체크할 포인트\n\n- 유·수분 밸런스: 유분이 돌고 뾰루지가 올라오면 티트리·어성초 위주, 속건조와 장벽 약화가 주원인이면 마데카소사이드·시카 계열이 맞기 쉽습니다.\n\n- 사용 시간: 에센스가 마르기 전에 떼어내는 게 기본이고, 1일 1팩처럼 자주 쓸 거라면 향·자극 성분이 적은 라인을 우선으로 보세요.\n\n진정 마스크팩과 함께 쓰기 좋은 올리브영 스킨케어 조합이나 루틴이 궁금하다면 아래 영상을 참고해 보세요:\n\n피부 타입과 고민에 맞춰 더 좁혀 드릴게요:\n\n- 피부 타입 (지성, 건성, 복합성, 민감성)\n\n- 주된 진정 포인트 (열감·홍조, 트러블, 속건조·장벽)\n\n- 선호하는 구매 방식 (올리브영 매장 픽업, 온라인 대용량)",
        "entities": [
          {
            "id": "6bacaaac-c679-4137-be73-58a515db5733",
            "slug": "메디힐-티트리-에센셜-마스크",
            "name": "메디힐 티트리 에센셜 마스크",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "9c84d712-e0bf-43c2-8d55-646397ad0a51",
            "slug": "메디힐-마데카소사이드-에센셜-마스크",
            "name": "메디힐 마데카소사이드 에센셜 마스크",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "27394ed9-443c-4d5b-9a99-647ef434f64c",
            "slug": "아비브-어성초-스티커-마스크팩",
            "name": "아비브 어성초 스티커 마스크팩",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "3e0996f2-2741-4d7e-b4ce-36676d772720",
            "slug": "토리든-밸런스풀-시카-시트-마스크",
            "name": "토리든 밸런스풀 시카 시트 마스크",
            "rank": 4,
            "role": "answer"
          },
          {
            "id": "5a13b69a-d80a-4088-a774-a336c1332200",
            "slug": "듀이트리-ac-컨트롤-딥-그린-카밍-마스크",
            "name": "듀이트리 AC 컨트롤 딥 그린 카밍 마스크",
            "rank": 5,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://www.hwahae.co.kr/rankings?english_name=category&srsltid=AY6E960v905PwVQTsMTrsxNEFKwPMJocJYCxAi53Kh3cR-r55-J8b4u6&theme_id=4219",
            "domain": "hwahae.co.kr",
            "title": "진정 시트마스크 추천 BEST | 1000만 화해 실사용자 104만 리뷰 기반",
            "type": "directory"
          },
          {
            "url": "https://m.blog.naver.com/pparksomin/223766473256",
            "domain": "m.blog.naver.com",
            "title": "마스크팩추천 수분 진정케어 선택 - 네이버 블로그",
            "type": "portal"
          },
          {
            "url": "https://m.kin.naver.com/qna/dirs/5030101/docs/462316456?qb=65",
            "domain": "m.kin.naver.com",
            "title": "진정팩 추천 - 네이버 지식iN",
            "type": "community"
          },
          {
            "url": "https://blog.naver.com/msshosi/222317498180",
            "domain": "blog.naver.com",
            "title": "올리브영마스크팩추천 메디힐 티트리라인업 수부지 위한 진정최강템 - Naver Blog",
            "type": "portal"
          },
          {
            "url": "https://m.blog.naver.com/ruha_thanks/223990273392",
            "domain": "m.blog.naver.com",
            "title": "미백 마스크팩 1일1팩 마스크팩 추천 진정 마스크팩 찾았어요! - 네이버 블로그",
            "type": "portal"
          }
        ]
      },
      {
        "model_id": "serpapi/naver-ai-mode",
        "status": "ok",
        "response_text": "피부 진정과 수분 공급을 원한다면 **바이옴 액티베이트 에센스 시트마스크**, **아비브 데일리 픽**, **듀이트리 픽앤퀵**을 추천해요. 아비브는 뽑아 쓰는 타입이고, 듀이트리는 건성·중건성 피부용으로 안내돼 있습니다. [1, 2, 3]\n\n### 바이옴 액티베이트 바액 에센스 시트마스크\n- [[바액] 에센스 시트마스크 [10매] 수분공급 피부진정 윤기부여 피부결관리](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=7058206719&tr=aitab)\n\n수분 공급과 피부결 정돈을 내세운 **10매 구성**이에요. 피부결이 거칠어 보일 때 진정과 함께 관리하고 싶다면 살펴볼 만합니다. [1]\n\n### 아비브 뽑아쓰는 시트 마스크 데일리 픽\n- [아비브 뽑아쓰는 시트 마스크 데일리 픽](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12651546135&tr=aitab)\n\n**원터치형 용기**에 들어 있어 한 장씩 꺼내 쓰기 편해요. 시트가 얼굴에 잘 붙는 편이고, 사용 후 시원한 느낌을 원할 때도 잘 맞습니다. [2]\n\n### 듀이트리 픽앤퀵 보습 진정 수분케어 마스크팩\n- [[1+1] 듀이트리 픽앤퀵 뽑아쓰는 보습 진정 수분케어 마스크팩, 2개](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12780241004&tr=aitab)\n\n**뚜껑형 용기**에 담긴 시트팩으로, 건성·중건성 피부용으로 안내돼 있어요. 각질 관리와 피부 탄력 관리도 내세운 제품입니다. [3]\n\n### 김정문알로에 피토그린 세럼 마스크팩\n- [[슈퍼적립] [김정문알로에] 피토그린 세럼 마스크팩](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13754918506&tr=aitab)\n\n수분 공급과 함께 **시원한 사용감**을 원할 때 살펴볼 만해요. 피부 탄력과 모공 관리도 제품 특징으로 안내돼 있습니다. [4]\n\n### 쥬베룩 PDLLA 콜라겐 부스팅 마스크\n- [[슈퍼적립] 쥬베룩 PDLLA 콜라겐 부스팅 마스크](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13189637896&tr=aitab)\n\n**콜라겐을 주요 성분**으로 내세운 시트팩이에요. 건성·민감성 피부용으로 안내되며, 수분 공급과 영양 공급을 함께 강조합니다. [5]\n\n### 메디힐 에센스 마스크\n- [메디힐 에센셜 마스크](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13720701181&tr=aitab)\n\n**한국비건인증원의 비건 인증**을 받은 제품이에요. 수분 공급과 함께 시원한 사용감을 내세우며, 피부결 정돈도 제품 특징으로 안내돼 있습니다. [6]\n\n### 더마초이스 프로젝트라이프 아쿠아 카밍 마스크팩\n- [[피부전문가용] 프로젝트라이프 아쿠아 카밍 마스크팩](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=9713755405&tr=aitab)\n\n수분 공급과 함께 **영양 공급**을 강조한 제품이에요. 피부 탄력 관리도 제품 특징으로 안내돼 있어, 보습과 탄력 관리를 함께 고려할 때 살펴볼 만합니다. [7]\n\n### 자연의벗 다자연 어성초 마스크팩\n- [자연의벗 다자연 어성초 마스크팩 피부진정 수분 보습 케어 장벽관리 데일리 시트팩 30매](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13155972779&tr=aitab)\n\n**어성초·알로에·히알루론산**을 주요 성분으로 내세운 30매 구성이에요. 수분 공급과 함께 피부 장벽 관리를 강조합니다. [8]\n\n### 리브나 챕터3 밸런스 율무 시카 진정 마스크팩\n- [리브나 챕터3 밸런스 율무 시카 진정 마스크팩 5매 좁쌀 여드름 트러블 홍조 피부결](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13778792036&tr=aitab)\n\n**판테놀과 마데카소사이드**를 주요 성분으로 내세운 5매 구성이에요. 수분 공급과 함께 트러블 관리와 시원한 사용감을 강조합니다. [9]\n\n### 비플레인 시카풀 카밍 마스크\n- [[고농축병풀 진정케어] 비플레인 시카풀 카밍 마스크](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5292532687&tr=aitab)\n\n**고농축 병풀 진정 케어**를 내세운 제품이에요. 수분 공급과 함께 영양 공급을 강조합니다. [10]\n\n### 선택 시 고려할 점\n\n건성 피부라면 **듀이트리 픽앤퀵**처럼 피부 타입이 명시된 제품을 먼저 살펴보세요. 민감성 피부라면 **쥬베룩 PDLLA 콜라겐 부스팅 마스크**처럼 민감성 피부용으로 안내된 제품이 후보입니다. 다만 ‘저자극’ 표기만으로 특정 성분에 대한 알레르기 반응까지 피할 수 있는 건 아니에요. 처음 쓰는 제품이라면 얼굴 전체에 붙이기 전에 작은 부위에 먼저 테스트해 보세요. [3, 5]\n\n현재 피부 상태가 어떠신가요? (건성, 지성, 민감성) 피부 타입에 따라 진정 성분이 다른 제품을 추천해 드릴 수 있어요.\n\n[1] [[바액] 에센스 시트마스크 [10매] 수분공급 피부진정 윤기부여 피부결관리](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=7058206719&tr=aitab)\n[2] [아비브 뽑아쓰는 시트 마스크 데일리 픽](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12651546135&tr=aitab)\n[3] [[1+1] 듀이트리 픽앤퀵 뽑아쓰는 보습 진정 수분케어 마스크팩, 2개](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12780241004&tr=aitab)\n[4] [[슈퍼적립] [김정문알로에] 피토그린 세럼 마스크팩](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13754918506&tr=aitab)\n[5] [[슈퍼적립] 쥬베룩 PDLLA 콜라겐 부스팅 마스크](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13189637896&tr=aitab)\n[6] [메디힐 에센셜 마스크](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13720701181&tr=aitab)\n[7] [[피부전문가용] 프로젝트라이프 아쿠아 카밍 마스크팩](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=9713755405&tr=aitab)\n[8] [자연의벗 다자연 어성초 마스크팩 피부진정 수분 보습 케어 장벽관리 데일리 시트팩 30매](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13155972779&tr=aitab)\n[9] [리브나 챕터3 밸런스 율무 시카 진정 마스크팩 5매 좁쌀 여드름 트러블 홍조 피부결](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13778792036&tr=aitab)\n[10] [[고농축병풀 진정케어] 비플레인 시카풀 카밍 마스크](https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5292532687&tr=aitab)\n\nAI 답변으로 정확하지 않은 정보가 포함될 수 있어요.",
        "entities": [
          {
            "id": "fa7bc069-4835-4150-8080-13021a60b099",
            "slug": "바액-에센스-시트마스크",
            "name": "바액 에센스 시트마스크",
            "rank": 1,
            "role": "answer"
          },
          {
            "id": "946cd599-c69d-4420-9a0b-3513b0643de6",
            "slug": "아비브-뽑아쓰는-시트-마스크-데일리-픽",
            "name": "아비브 뽑아쓰는 시트 마스크 데일리 픽",
            "rank": 2,
            "role": "answer"
          },
          {
            "id": "b5923407-529d-43f6-aa25-1658fd7b72a0",
            "slug": "듀이트리-1-1-픽앤퀵-뽑아쓰는-보습-진정-수분케어-마스크-기획세트",
            "name": "듀이트리 1+1 픽앤퀵 뽑아쓰는 보습 진정 수분케어 마스크 기획세트",
            "rank": 3,
            "role": "answer"
          },
          {
            "id": "d1995d4f-a677-47be-90e4-86d6074bc30b",
            "slug": "김정문알로에-피토그린-세럼-마스크",
            "name": "김정문알로에 피토그린 세럼 마스크",
            "rank": 4,
            "role": "answer"
          },
          {
            "id": "6dda283c-92fd-4f2d-a09f-44aa44fd7173",
            "slug": "쥬베룩-pdlla-콜라겐-부스팅-마스크",
            "name": "쥬베룩 PDLLA 콜라겐 부스팅 마스크",
            "rank": 5,
            "role": "answer"
          },
          {
            "id": "4029b41d-4403-4a98-8a3d-22a8ed143ef0",
            "slug": "메디힐-에센셜-마스크",
            "name": "메디힐 에센셜 마스크",
            "rank": 6,
            "role": "answer"
          },
          {
            "id": "fb000053-d4c7-4719-9172-0351d63ffd5d",
            "slug": "프로젝트라이프-아쿠아-카밍",
            "name": "프로젝트라이프 아쿠아 카밍",
            "rank": 7,
            "role": "answer"
          },
          {
            "id": "c06b17e4-b03e-4581-ab0a-e747dac54069",
            "slug": "다자연-어성초-마스크팩",
            "name": "다자연 어성초 마스크팩",
            "rank": 8,
            "role": "answer"
          },
          {
            "id": "6247215d-468e-4769-8c7e-fc3d3f603ee4",
            "slug": "리브나-챕터3-밸런스-율무-시카-진정-마스크팩",
            "name": "리브나 챕터3 밸런스 율무 시카 진정 마스크팩",
            "rank": 9,
            "role": "answer"
          },
          {
            "id": "b682c911-bbc5-4d02-b8b6-cf8608d835bc",
            "slug": "비플레인-시카풀-마스크",
            "name": "비플레인 시카풀 마스크",
            "rank": 10,
            "role": "answer"
          }
        ],
        "citations": [
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=7058206719&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[바액] 에센스 시트마스크 [10매] 수분공급 피부진정 윤기부여 피부결관리",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12651546135&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "아비브 뽑아쓰는 시트 마스크 데일리 픽",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=12780241004&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[1+1] 듀이트리 픽앤퀵 뽑아쓰는 보습 진정 수분케어 마스크팩, 2개",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13754918506&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[슈퍼적립] [김정문알로에] 피토그린 세럼 마스크팩",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13189637896&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[슈퍼적립] 쥬베룩 PDLLA 콜라겐 부스팅 마스크",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13720701181&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "메디힐 에센셜 마스크",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=9713755405&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[피부전문가용] 프로젝트라이프 아쿠아 카밍 마스크팩",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13155972779&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "자연의벗 다자연 어성초 마스크팩 피부진정 수분 보습 케어 장벽관리 데일리 시트팩 30매",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=13778792036&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "리브나 챕터3 밸런스 율무 시카 진정 마스크팩 5매 좁쌀 여드름 트러블 홍조 피부결",
            "type": "shopping"
          },
          {
            "url": "https://product.shopping.naver.com/inflow/outlink/ai-tab?p=5292532687&tr=aitab",
            "domain": "product.shopping.naver.com",
            "title": "[고농축병풀 진정케어] 비플레인 시카풀 카밍 마스크",
            "type": "shopping"
          }
        ]
      },
      {
        "model_id": "serpapi/naver-ai-overview",
        "status": "ok",
        "response_text": "피부 진정에 좋은 마스크팩을 선택할 때는 피부의 현재 상태를 고려하여 진정 성분이 포함된 제품을 사용하는 것이 중요합니다.\n\n### 피부 진정 마스크팩 선택 가이드\n*   붉고 예민한 피부에는 병풀(시카), 알로에, 판테놀 성분이 들어간 진정 팩이 적합하며, 냉장 보관 후 사용하면 시원한 느낌을 더할 수 있습니다.[1]\n*   피부가 예민해졌을 때 진정 관리를 원한다면 쑥과 시카 성분을 중심으로 피부 진정과 수분 밸런스를 맞추는 제품을 고려해 볼 수 있습니다.[5]\n*   피부가 열감이나 자극을 느낄 때는 시카와 쿨링 콘셉트를 가진 마스크팩이 도움이 될 수 있으며, 사용 전 성분 테스트가 권장됩니다.[4]\n*   진정 팩 사용 후에는 각질 제거제나 레티놀 같은 자극성 관리는 하루 쉬어주는 것이 좋습니다.[1]\n\n### 진정 및 수분 케어 추천 성분 및 제품 특징\n| 구분 | 주요 성분 | 특징 | 추천 대상 |\n| :--- | :--- | :--- | :--- |\n| 진정/수분 | 병풀(시카), 알로에, 판테놀 | 붉고 예민한 피부에 진정 및 수분 공급 | 피부가 붉어지거나 화끈거리는 날 |\n| 진정/수분 | 쑥, 시카 | 피부 진정 및 수분 밸런스 맞추기 | 외부 자극으로 컨디션이 떨어진 피부 |\n| 수분/진정 | 히알루론산, 판테놀 | 수분 공급과 보습을 함께 관리하며 피부 당김 완화 | 건조하고 푸석해 보이는 피부 |\n| 진정/순한 | 어성초 | 피부 예민 진정 관리에 초점을 맞춘 밀착 시트 마스크 | 피부 컨디션이 흔들릴 때 |\n\n마스크팩 사용 시에는 시트가 마르기 전에 떼어내고, 남은 에센스는 목이나 건조한 부위에 두드려 흡수시킨 후 보습 크림으로 마무리하는 것이 좋습니다.[1] [6]",
        "entities": [],
        "citations": [
          {
            "url": "https://blog.naver.com/doview/224500084902",
            "domain": "blog.naver.com",
            "title": "지금 필요한 마스크팩 추천, 상황별 마스크팩 추천해요!  |  수분 팩, 진정 쿨링 팩, 피지조절&모공 팩, 화이트닝 ....",
            "type": "portal"
          },
          {
            "url": "https://blog.naver.com/insightera8/224519521518",
            "domain": "blog.naver.com",
            "title": "마스크팩 추천 순위 TOP 6｜2026년 올리브영 인기 제품부터 수분·진정·탄력 관리까지",
            "type": "portal"
          },
          {
            "url": "https://blog.naver.com/jiyeon9957/224520053815",
            "domain": "blog.naver.com",
            "title": "메디힐 데일리 솔루션 마스크3종후기",
            "type": "portal"
          },
          {
            "url": "https://blog.naver.com/cooolca/224518461814",
            "domain": "blog.naver.com",
            "title": "마스크팩 추천 제로이드 수딩 세럼 마스크 내돈내산 후기",
            "type": "portal"
          }
        ]
      }
    ]
  }
};
  return {
    meta: {
  "kind": "demo",
  "label": "실측 스크리닝 스냅샷",
  "edition": "2026-52주",
  "measured_at": "2026-12-20",
  "screened_at": "2026-12-23",
  "methodology": "v7.2",
  "source": "GenRank.com",
  "source_url": "https://www.genrank.com/ko-kr/sources",
  "note": "GenRank.com API v2 실응답(측정 주 2026-12-20, 방법론 v7.2)으로 고른 소비자 구매 직결 질문 3개와, 상위 인용 원문 8곳을 실제 HTTP로 열어 읽은 실측 결과입니다. API 키를 연결하면 지금의 GenRank API 실응답으로 갱신합니다."
},
    baseline: baseline,
    prevSnapshots: prevSnapshots,
    audits: audits,
    screening: screening,
    order: ["health-vitamins-best-multivitamin-2","home-appliances-small-transactional-air-fryer","beauty-masks-best-general-2"],
    questions: questions
  };
});
