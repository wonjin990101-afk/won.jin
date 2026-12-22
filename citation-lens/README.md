# 한 달 뒤 고지서 — GenRank.com 개발 트랙 공모전 출품작 (참가번호 0378 · v2.1)

## 모바일 실측 화면 (390×844 · Playwright Chromium `deviceScaleFactor: 1`)

<img src="docs/mobile-home.png" width="260" alt="한 달 뒤 고지서 390×844 첫 화면 — H1·슬라이더 1개·영수증 카드(+19,990원/월, 1년 누적 +239,880원)"> <img src="docs/mobile-bill.png" width="260" alt="한 달 뒤 고지서 390×844 영수증 카드·버튼·A/B/C 1년 고지서 맞대결">

| 좌: `docs/mobile-home.png` (390×844 · 96,727 bytes) | 우: `docs/mobile-bill.png` (390×844 · 66,982 bytes) |
| --- | --- |
| `GET /` 첫 화면. 상태줄 → H1(4줄, `clamp(1.25rem, 4.8vw, 1.85rem)`) → 서브 → 슬라이더 1개 → 영수증 카드 `.receipt-card`의 **월 추가 청구액 +19,990원/월 · 1년 누적 +239,880원**이 844px 안에 모두 보입니다. | 영수증 카드의 `.receipt-num` 수치(73,220 → 93,210원, `font-variant-numeric: tabular-nums`)와 `.cliff-tag` `[400kWh 누진 3구간 돌파]`, 액션 버튼 4개, A/B/C 맞대결 3열 시작(모바일 1열 스택). |

**실측치 (캡처 스크립트 `scripts/capture_mobile.mjs` — viewport 390×844 · `deviceScaleFactor: 1` · `page.screenshot({path})`, 결과 PNG는 `tests/verify.py`가 IHDR 로 390×844 단언)**
- 좌우 여백 16px(`main { padding: 0 var(--space-md) }` — `--space-md: 16px`) · 본문 15px · `line-height: 1.55` · H1 `clamp(1.25rem, 4.8vw, 1.85rem)` (≤390px 구간 `clamp(1.25rem, 4.8vw, 1.5rem)`, 실측 20px)
- 슬라이더 썸 48×48px(`input[type="range"]::-webkit-slider-thumb { width: 48px; height: 48px }`) · input 높이 48px · 링크·summary·버튼 `min-height: 44px`(버튼 48px) · `overflow-x: clip`(가로 스크롤 0px, `scrollWidth` 390) · `footer { padding-bottom: calc(20px + env(safe-area-inset-bottom)) }`
- 영수증 수치 `font-variant-numeric: tabular-nums`(`.receipt-num`, `.breakdown dd`, `.delta-line`, `.gap-line`) · 토큰 `--paper #F2EEE5` · `--ink #191C1D` · `--accent #C94A26`(대비 14.80:1) · `--space-xs 8px / --space-sm 12px / --space-md 16px / --space-lg 28px` · `@media` 390px · 768px(compare 3열) · 1024px(45%/55% 그리드) · 1280px(`main` 1160px) 실분기
- 첫 뷰포트 실측: H1 하단 y=204px · `#deltaVal` 하단 y=656px · `#annualDelta` 하단 y=708px · `#receiptCard` 하단 y=808px < 844px

> 한 줄: GenRank 주간 판(edition) 응답의 AI 추천 엔티티 × 한국에너지공단 효율등급 공시 4,650모델 × 한국전력 주택용(저압) 누진 요금표(2026년 4분기) → **AI 1위 브랜드 평균·같은 브랜드 최저·품목 최저의 1년 고지서 차이**와 **AI 언급 커버리지·등급 격차·주간 순위 변동**을 사용량(kWh) 슬라이더 하나로 보여 줍니다.
> 배포: https://citation-lens.onrender.com · 소스: https://github.com/wonjin990101-afk/won.jin/tree/citation-lens (고아 브랜치 단일 커밋) · 시연 영상: https://youtu.be/KuDKS0dChlU (2:30 · `docs/demo-video/citation-lens-demo-v10.mp4` · 나레이션 `audio/s1~s8.mp3` · 녹화 `record_demo.py`)

## 구현 및 데이터 검증 증거 인덱스
1. **GenRank 주간 판(edition) 영속 캐시·SSR:** `lib/genrank_cache.js` (`/runs?language=ko&weeks=1` 로 최신 완료 주 확인 — 최대 1시간에 1회 `RUNS_CHECK_TTL_MS = 60*60*1000` → `data/genrank-editions/2026-12-20.json` 존재 시 즉시 로드 HIT(API 재호출 0) → 새 주 완료 시 `/runs?language=ko&weeks=2` + 3개 질문 × 현재·전주 6회 순차 수집 → tmp 파일 → `rename` 원자적 저장 REFRESHED_NEW_WEEK → API 오류 시 마지막 저장 판 STALE_CACHE). 첫 저장 파일 `data/genrank-editions/2026-12-20.json` 커밋(edition·prevEdition·fetchedAt·runsCheckedAt·questions[slug].current/prev). `/api/status` 에 `cacheEdition`·`fetchedAt`·`cacheFile`·`cacheStatus`·`latestRunWeek`·`keaModelCount: 4650`·`cacheTtlMs: null`·`editionStore: true`.
2. **한전 2026년 4분기 주택용(저압) 누진 계산 엔진:** `lib/kepco_tariff.js` (7~8월 300/450kWh·그 외 200/400kWh, 7·8·12·1·2월 1,000kWh 초과 736.2원, 기후 9원, 2026 Q4 연료비 +5원, 부가세 10%, 기금 2.7% · `calcKepcoBill`·`deltaForProduct`·`effectiveRate`·`nextCliff` · 단위 52개).
3. **한국에너지공단 공시 소비전력 인덱스:** `data/kea_power_index.json` (eep.energy.or.kr 효율등급 공시 엑셀 실측 — 제습기 2,009 · 공기청정기 2,342 · 전기진공청소기 299 = 4,650모델, 브랜드 평균 131·228·24개; 빌더 `tests/build_kea_index.py`, 수집일 2026-12-23). 로딩 시 `KEA_CROSS[cat]` 계산(1등급 범위·배수·중간값, 5·4등급 저전력 비율, 브랜드 평균 1.75배, 최근 24개월 최저 모델).
4. **교차 통계 `computeCrossStats()` · A/B/C · H1 3세트:** `server.js` (`computeCrossStats` — GenRank `responses[].entities[]` 순위 행 전체를 `matchKea` 로 KEA 브랜드에 조인한 언급 커버리지, `KEA_CROSS` 등급 격차, 전주 대비 `rankDelta = prevPos − currPos`); `buildQuestionCopy()` 가 질문별 H1·서브·`<title>`·`og:title`·`og:image:alt`·`twitter:title`·`twitter:description`·한 줄 공유 카드를 실측값으로 생성; `bModelFor()`·`pickLowestModel()` 이 B열·C열 계산.
5. **첫 화면 단선형·모바일·시각 증거:** `server.js` 인라인 `<style>`(토큰 `--paper/#F2EEE5` · `--ink/#191C1D` · `--accent/#C94A26`, `overflow-x: clip`, `tabular-nums`, 44/48px, `safe-area-inset-bottom`, 390/768/1024/1280 `@media`) · `.receipt-card` · `.receipt-num` · `.cliff-tag` · `<details class="bill-accordion">` · `docs/mobile-home.png`·`docs/mobile-bill.png` · `scripts/capture_mobile.mjs` · `tests/verify.py` PNG IHDR 390×844 단언 · 1440×900 45/55 그리드(좌: 히어로·슬라이더·교차 카드 / 우: 영수증·A/B/C).
6. **GenRank.com 딥링크 12곳+ · 검색 메타 · 오류 분기:** `server.js` — 첫 HTML에 `/ko-kr/q/{slug}`(질문 배지 3·푸터) · `/ko-kr/e/{slug}`(1위 브랜드·상위 1~5위 각 행·교차 카드 급변 항목) · `/ko-kr/c/{key}`(상태줄 기준주 배지·교차 카드) 를 `encodeURIComponent` 로 바인딩(`data-genrank-link`, `target="_blank" rel="noopener noreferrer"`); 질문별 고유 `<title>`·`description`·`canonical`(정규 URL `/q/{slug}`)·`og:*`·`twitter:*`·`BreadcrumbList` + `FAQPage` JSON-LD; `/states` 10블록(정상·400kWh 절벽·슈퍼유저·하계·비가전·API 오류·빈 응답·KEA 폴백·404·STALE_CACHE) · `/design` · `tests/verify.py` 240+ 검사.

**강조 문장 (첫 HTML·README 동일)**
1. (모바일) "이 문서는 390px 모바일 뷰포트 기준 단일 열 지로 레이아웃, 가로 스크롤 차단(overflow-x: clip), 좌우 여백 16px, 본문 15px(line-height 1.55), H1 clamp(1.25rem, 4.8vw, 1.85rem), 슬라이더 썸 48×48px, 링크·summary min-height 44px, padding-bottom: env(safe-area-inset-bottom), 영수증 수치 font-variant-numeric: tabular-nums 및 네이티브 `<details>` 영수증 접기를 첫 HTML에 인라인 구현했습니다."
2. (후속 행동) "[1등급 대안 모델명 복사] 버튼으로 에너지공단 1등급 최저 전력 모델코드를 클립보드에 즉시 복사해 쇼핑몰 검색창에 붙여넣거나, [보유 가전 합산] 링크로 다음 달 예상 고지서를 누적 계산할 수 있습니다. [한 줄 판정 복사] 버튼은 현재 사용량 기준 한 줄 공유 카드를 클립보드에 복사합니다."
3. (라벨·실단가) "산업통상자원부 고시 「효율관리기자재 운용규정」 별표 1의 라벨 환산단가는 160원/kWh이지만, 한전 주택용(저압) 2026년 4분기 요금표상 400kWh 초과 구간 실단가는 세후 약 363원/kWh(2.27배)로 뛰어 라벨 표시액과 실제 고지서 사이에 매달 수천~수만 원의 격차가 발생합니다."

**방어 문장 (첫 HTML `data-defense` 3개)**
- API·주간 판: "표시된 비교 대상, 추천 순위(1~N위), 주간 순위 변동(cells_4w)은 GenRank API(/questions/{slug}/results) 응답을 주간 판(edition)으로 저장하고(data/genrank-editions/{week}.json), /runs?language=ko&weeks=1 로 새 주 판이 완료된 것을 확인하면 자동으로 다시 받아 갱신합니다. 같은 주 안에서는 숫자가 바뀌지 않습니다(GenRank 문서 기준)."
- 비중복·교차: "이 서비스는 금융·카드·쇼핑 할인이 아닌 한국전력 주택용(저압) 누진 구간 경계(200/400kWh, 하계 300/450kWh)와 한국에너지공단 효율관리제도 공시 전력량(kWh)만을 결합해 가전 구매 전 월간 전기요금 변동폭을 산출합니다. 이 서비스의 수치는 요금표 계산이 아닌 GenRank 응답 엔티티(responses[].entities[]) × 한국에너지공단 공시의 교차 통계(언급 커버리지·등급 격차·주간 순위 변동)입니다."
- 새로움: "에너지효율 라벨의 표시 금액은 법정 환산단가(160원/kWh) 기준이지만, 실제 고지서는 기존 사용량에 얹혀 400kWh 문턱을 넘는 순간 세후 약 363원/kWh(2.27배)와 기본요금 +5,700원이 함께 청구됩니다. GenRank 1위 브랜드조차 최근 1등급 최저 모델이 자사 평균보다 전력을 더 쓰는 사례(공기청정기 9.38kWh > 8.18kWh)와 1등급 내 8~32배 전력 격차가 교차 계산에서 나옵니다."

## Quick Start

```bash
cd monetization/genrank-citation-lens
export GENRANK_API_KEY=...          # 서버 환경변수에만. HTML·JS·응답 어디에도 출력하지 않음
node server.js                      # http://127.0.0.1:8787/  (첫 HTML이 기본 질문 360kWh 결과)
node tests/kepco_tariff.test.js     # 한전 요금 엔진 단위 검증 52개
python3 tests/build_kea_index.py    # KEA 공시 엑셀 재수집 → data/kea_power_index.json
python3 tests/verify.py             # 로컬 E2E 검사 (모의 GenRank + Playwright + 주간 판 캐시 3경로)
python3 scripts/capture_mobile.py   # (Node playwright 있으면 node scripts/capture_mobile.mjs) → docs/mobile-home.png·docs/mobile-bill.png
```

- 요구: Node 18+ (외부 패키지 0), Python 3 + Playwright(테스트·캡처용)
- 환경변수: `GENRANK_API_KEY`(필수) · `GENRANK_API_BASE`(기본 `https://www.genrank.com/api/v2`) · `GENRANK_TIMEOUT_MS`(기본 8000) · `GENRANK_EDITIONS_DIR`(기본 `data/genrank-editions`) · `GENRANK_RUNS_CHECK_TTL_MS`(기본 3600000 = 1시간) · `GENRANK_COLLECT_DELAY_MS`(기본 250) · `SITE_ORIGIN`(기본 `https://citation-lens.onrender.com`)
- 첫 화면: `GET /` = 기본 질문 `/q/home-air-best-humidity?kwh=360&month=12` 를 **200 OK SSR**(리다이렉트 없음)

## GenRank 실시간 연동·주간 판 (edition)

1. `GET /runs?language=ko&weeks=1` 로 `status === 'completed'` 인 최신 완료 주를 확인합니다(최대 1시간에 1회, `RUNS_CHECK_TTL_MS = 3600000`).
2. `data/genrank-editions/{week_start}.json` 이 있으면 즉시 로드합니다 — **같은 주 안에서는 숫자가 바뀌지 않습니다**(`cacheStatus: 'HIT'`, 질문 결과 API 재호출 0).
3. 새 주가 완료되면 `GET /runs?language=ko&weeks=2` 로 전주를 확인하고 3개 데모 질문의 `/questions/{slug}/results?language=ko` + `?week={prevWeek}` 6회를 순차 수집 → tmp 파일에 쓰고 `rename` 하는 **원자적 저장** (`cacheStatus: 'REFRESHED_NEW_WEEK'`).
4. 저장된 현재·전주 순위를 비교해 `rankDelta = prevPos − currPos` (전주 순위 − 이번 주 순위)를 계산하고, 질문별 상위 15위 ∩ 전주 순위에서 |변동| 내림차순 3개를 「이번 주 순위 급변 × 고지서」 카드에 표시합니다.
5. API 오류(타임아웃·429·5xx·네트워크) 시 마지막 저장 edition 으로 렌더하고(`cacheStatus: 'STALE_CACHE'`) 상태줄에 `오프라인 캐시 기준 {edition}` 을 표시합니다. 화면 상태줄은 `GenRank 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 4,650모델` + `data-cache-edition` · `data-fetched-at` 이며 `/api/status` 에 `cacheEdition` · `fetchedAt` · `cacheFile` · `cacheStatus` · `latestRunWeek` 를 노출합니다.

첫 저장 파일: `data/genrank-editions/2026-12-20.json` (2026-12-23 수집 · edition 2026-12-20 · prevEdition 2026-12-13 · 질문 3개 × current/prev 응답 6개 모델). API 호출은 주간 6회 + `/runs` 시간당 1회로 묶여 일·분 한도 안에서 안전합니다.

## A/B/C 1년 고지서 맞대결 (360kWh · 12월 · 2026 Q4 기준)

첫 HTML의 `<section class="compare">` 에 3열로 SSR 됩니다. A = AI 1위 브랜드 공시 평균(표본 N=브랜드 공시 모델 수, n=1 브랜드) · B = 같은 브랜드 최근 24개월 1등급 최저(없거나 A보다 높으면 같은 브랜드 최저 전력 모델, 등급·공시 연도 병기) · C = 품목 전체 최저 전력 모델(동률이면 1등급 우선).

| 품목 | A. AI 1위 브랜드 공시 평균 | B. 같은 브랜드 최근 24개월 1등급 최저 (없으면 같은 브랜드 최저) | C. 품목 전체 최저 전력 모델 |
| --- | --- | --- | --- |
| 제습기 | LG전자 48.70kWh (N=195) → +19,990원/월 · 연 239,880원 | **DQ136MWRA 31.25kWh (1등급, 2026-04-27 공시) → +7,980원/월 · 연 95,760원 · 연 144,120원 절감** · 각주: 브랜드 전체 최저 DQ100PBS 25.70kWh(2015-04-20, 1등급) → 연 159,480원 절감 | 뉴페이스인터내셔널 SCF-1A-12L 18.75kWh (1등급, 2025-05-27 공시) → +4,900원/월 · 연 58,800원 · **연 181,080원 절감** · 같은 18.75kWh 대우컴프레셔 SLCB-A03AWCA(2등급, 2026-10-01, 브랜드 14개 모델 평균 18.75kWh) 각주 |
| 공기청정기 | 위닉스 8.18kWh (N=187) → +2,060원/월 · 연 24,720원 | **AT5W200-MWK 2.60kWh (2등급, 2023-10-24 공시) → +770원/월 · 연 9,240원 · 연 15,480원 절감** · 최근 1등급 최저 ATTG116-OWK 9.38kWh(2025-01-13)는 자사 평균보다 14.7% 더 써서 같은 브랜드 최저 전력 모델로 대체 | 헬스앤바이오 서울지점 Air Cube One 0.52kWh (1등급, 2025-12-30 공시) → +260원/월 · 연 3,120원 · 연 21,600원 절감 |
| 전기진공청소기 | LG전자 6.91kWh (N=23) → +1,800원/월 · 연 21,600원 | LG전자 최저 전력 모델 6.77kWh → +1,800원/월 · **브랜드 내 전 모델 동일 구간(연간 차이 0원)** (1등급 모델 0개) | 일렉트로룩스코리아 CJ99 800-100 3.12kWh (4등급, 2016-01-14 공시) → +770원/월 · 연 9,240원 · **연 12,360원 절감** · 각주: 최근 24개월 최저 삼성전자 VC33M7142LW 5.73kWh(2026-01-26, 4등급) → +1,550원/월 |

- B는 월 절감액 > 0이면 `연 OOO,OOO원 절감`, == 0이면 `브랜드 내 전 모델 동일 구간(연간 차이 0원)`을 자동 출력합니다. C는 공시 연도를 반드시 병기합니다(2016년 모델 반론 차단).
- 공식: `월 추가 청구액 = deltaForProduct(baseKwh, 공시 월 전력량, month).deltaBill`, `1년 = 월 차액 × 12`, `절감액 = (A 월 − B/C 월) × 12`.

## 교차 발견 3카드 (GenRank 응답 엔티티 × KEA 공시)

1. **AI 언급 커버리지 (`data-cross-fact="coverage"`)** — GenRank 2026-12-20 응답 6개 모델의 `responses[].entities[]` 순위 행 전체를 `matchKea` 로 KEA 브랜드에 조인해 계산. 산식: 언급 브랜드수 ÷ KEA 공시 브랜드수.
   - 제습기 **7/131 (5.3%)** · n≥3 미언급 **72개 브랜드** · 최저 미언급 브랜드 대우컴프레셔 18.75kWh(14개 모델) · 최저 미언급 모델 뉴페이스인터내셔널 SCF-1A-12L(1등급, 18.75kWh, 2025-05-27)
   - 공기청정기 **8/228 (3.5%)** · 103개 · 한성시스코 2.6kWh(3개 모델)
   - 전기진공청소기 **6/24 (25%)** · 6개 · 이마트 4.52kWh(3개 모델)
2. **등급 라벨의 격차 (`data-cross-fact="grade"`)** — KEA 단독 등급 분포 + GenRank 1위 브랜드 교차.
   - 제습기 1등급 712개(35.4%) 18.75~150.00kWh = **8배**, 5등급 189개 중 **146개(77.2%)** 가 1등급 중간값 56.25kWh보다 저전력(4등급 476개 중 361개=75.8%)
   - 공기청정기 1등급 391개(16.7%) 0.52~16.67kWh = **32배**, 5등급 168개 중 75개(44.6%) < 중간값 7.81kWh. **위닉스 최근 1등급 최저 ATTG116-OWK 9.38kWh > 자사 평균 8.18kWh (+14.7%)** · 최저 AT5W200-MWK 2.60kWh(2등급, 2023-10-24) · AI 추천 상위 삼성전자 1등급 5/128(3.9%)·LG전자 13/343(3.8%) vs 전체 16.7%
   - 전기진공청소기 **1등급 0/299 (0%)** · 5등급 125개(41.8%) · 브랜드 평균 4.27(신일전자)~7.48kWh(필립스코리아)=**1.75배** · 모델 3.12~9.38kWh=**3.01배**
3. **이번 주 순위 급변 × 고지서 (`data-cross-fact="movers"`)** — 전주 2026-12-13 → 2026-12-20, 현재 상위 15위 ∩ 전주 순위, `rankDelta = prevPos − currPos`, |변동| 내림차순 3개 + KEA 매칭 월 고지서 반영.
   - 제습기: LG 휘센 ▼4 (1→5위, +19,990원/월) · 신일 ▲2 (11→9위, +20,710원/월) · 위니드 ▼2 (10→12위, KEA 미매칭)
   - 공기청정기: 삼성 블루스카이 5500 ▲20 (27→7위, +3,090원/월) · 위닉스 타워엣지 컴팩트 AT5M200-MWK ▲16 (21→5위, +770원/월) · 위닉스 제로 S ▲12 (13→1위, +2,060원/월)
   - 전기진공청소기: 로보락 ▲6 (8→2위) · 아이닉 ▼5 (6→11위) · Shark ▼4 (3→7위) — 모두 KEA 미매칭
   - 질문 nav 아래 「질문별 이번 주 순위 급변」 블록이 3개 질문의 급변을 질문 링크로 연결합니다.

## 질문별 확정 카피 (H1 · 서브 · 제목 · 공유 카드 — 금지어 0건)

| 질문 (슬러그) | H1 (360kWh · 12월 SSR) | `<title>` |
| --- | --- | --- |
| 제습기 `home-air-best-humidity` (기본 `/`) | 우리 집 360kWh 기준, AI 1위 LG전자 제습기 평균(48.70kWh)은 400kWh 문턱을 넘어 미언급 최저 모델(18.75kWh)과 1년 181,080원 차이 | 제습기 1년 전기요금 실측 \| AI 1위 LG전자 평균 vs 미언급 최저 모델 연 181,080원 차이 — 한 달 뒤 고지서 |
| 공기청정기 `air-purifiers-offer-value-money-ko` | 우리 집 360kWh 기준, AI 추천 1위 위닉스의 최근 1등급 최저 모델(9.38kWh)이 자사 평균(8.18kWh)보다 전력을 14.7% 더 씀 | 공기청정기 1년 전기요금 실측 \| 위닉스 평균 8.18kWh vs 최근 1등급 최저 9.38kWh 전력 격차 — 한 달 뒤 고지서 |
| 전기진공청소기 `home-vacuums-best-general` | 우리 집 360kWh 기준, AI 1위 LG전자 청소기 평균(6.91kWh)은 공시 최저 모델(CJ99 800-100, 3.12kWh)과 1년 12,360원 차이 — 공시 299개 모델 중 1등급은 0개 | 진공청소기 1년 전기요금 실측 \| AI 1위 LG전자 평균 vs 공시 최저 모델 연 12,360원 차이 — 한 달 뒤 고지서 |

- 슬라이더를 움직이면 `app.js` 의 `buildH1()`·`buildShare()` 가 `page-data.h1`·`page-data.compare` 값을 읽어 같은 템플릿으로 H1·연 누적(`#annualDelta`)·A/B/C(`#compareAMonth`·`#compareBMonth`·`#compareBSave`·`#compareCMonth`·`#compareCSave`)·한 줄 공유(`#shareText` data-share)를 다시 씁니다.
- 질문별 고유 메타: `<title>` · `description` · `canonical`(정규 URL `origin/q/{slug}`) · `og:title` · `og:image`(`/og/{slug}.svg?kwh=&month=` 절대 URL 1200×630) · `og:image:alt` · `twitter:title` · `twitter:description` · `BreadcrumbList` JSON-LD 2단계 + `FAQPage` JSON-LD.

## 앱이 호출하는 GenRank API v2 경로

| 경로 | 파라미터 | 쓰는 곳 |
| --- | --- | --- |
| `GET /runs` | `language=ko` · `weeks=1` / `weeks=2` | `lib/genrank_cache.js` — 완료된 최신 측정 주(2026-12-20)와 전주(2026-12-13) 확인 (시간당 1회) |
| `GET /questions/{slug}/results` | `language=ko` · `week={주}` | 주간 판 수집 6회(질문 3 × 현재·전주) · 주간 판에 없는 질문의 실시간 폴백 · `/og/:slug.svg` |
| `GET /categories/{key}/questions` | `language=ko` | `/c/:key` 카테고리 허브 — 질문 목록·카테고리 이름 |
| `GET /entities/search` | `language=ko&q={slug}&limit=20` | `/e/:slug` — 엔티티 slug → id 조회(없으면 질문 응답의 엔티티 목록으로 폴백) |
| `GET /entities/{id}/overview` | `language=ko` | `/e/:slug` — 카테고리 순위·4주 언급·주간 추이·질문 목록 |
| `GET /api/genrank/*` (자체 프록시) | 화이트리스트 | 키 비노출 프록시(스모크용) |

**GenRank.com 딥링크 12곳+ (첫 HTML에 직접 `<a href>` · `data-genrank-link` · `target="_blank" rel="noopener noreferrer"`)**
1. 상태줄 기준주 배지 → `/ko-kr/c/products-home-air` (현재 질문 카테고리)
2. 질문 nav 제습기 배지 → `/ko-kr/q/home-air-best-humidity`
3. 질문 nav 공기청정기 배지 → `/ko-kr/q/air-purifiers-offer-value-money-ko`
4. 질문 nav 청소기 배지 → `/ko-kr/q/home-vacuums-best-general`
5. A열·상위 목록 1위 LG전자 → `/ko-kr/e/lg%EC%A0%84%EC%9E%90`
6. 공기청정기 A열 위닉스(브랜드) → `/ko-kr/e/%EC%9C%84%EB%8B%89%EC%8A%A4` · 1위 제품 위닉스 제로 S → `/ko-kr/e/%EC%9C%84%EB%8B%89%EC%8A%A4-%EC%A0%9C%EB%A1%9C-s`
7. 상위 3위 삼성전자 블루스카이 3100 → `/ko-kr/e/%EC%82%BC%EC%84%B1%EC%A0%84%EC%9E%90-%EB%B8%94%EB%A3%A8%EC%8A%A4%EC%B9%B4%EC%9D%B4-3100`
8. 상위 1~5위 각 행 엔티티 → `/ko-kr/e/{entities[].slug}` (URL 인코딩, `ranking.rows[i].slug` 바인딩)
9. 교차 카드 ① → `/ko-kr/c/products-home-air` (제습기·공기청정기) / `/ko-kr/c/products-home-vacuums` (청소기)
10. 교차 카드 ② → 1위 브랜드 엔티티 `/ko-kr/e/{brandSlug}`
11. 교차 카드 ③ 급변 항목 → 각 엔티티 `/ko-kr/e/{slug}` (예: `/ko-kr/e/lg-%ED%9C%98%EC%84%BC`, `/ko-kr/e/%EC%8B%A0%EC%9D%BC`)
12. 상태줄·질문 nav 카테고리 링크 → `/ko-kr/c/products-home-air` · `/ko-kr/c/products-home-vacuums` · 하단 출처 푸터 → 현재 질문 `/ko-kr/q/{slug}` · 「GenRank 원문 확인」 버튼 → `/ko-kr/q/{slug}`

## 데이터 출처와 기준일

| 기관 | 데이터 | URL | 기준일 |
| --- | --- | --- | --- |
| 한국전력공사 | 주택용(저압) 전기요금표 · 2026 Q4 연료비조정단가(+5.0원/kWh) | https://cyber.kepco.co.kr | 2026-10~12 (`<time>2026년 4분기 기준</time>`) |
| 한국에너지공단 | 효율등급 공시 목록 엑셀(제습기 145 · 공기청정기 121 · 전기진공청소기 115) | https://eep.energy.or.kr/certification/certi_list_145.aspx | 수집 2026-12-23 · 제습기 최신 2026-12-10 · 공기청정기 2026-12-18 · 청소기 2026-01-26 |
| 산업통상자원부 | 「효율관리기자재 운용규정」 별표 1 — 에너지비용 환산단가 160원/kWh | 국가법령정보센터 | 현행 고시 |
| GenRank.com | API v2 `/runs` · `/questions/{slug}/results` · 주간 판 | https://www.genrank.com/api/v2 | 측정주 2026-12-20 (전주 2026-12-13) |

**KEA 정규화(공시 값 → 월간 kWh, 160원/kWh 환산단가 기준)** — `data/kea_power_index.json.normalization_formulas`
- 제습기: 월간에너지비용(원) ÷ 160 = 월간 소비전력량(kWh/월). 예: DE16LE 4,000원 → 25.0kWh/월
- 공기청정기: 연간에너지비용(원) ÷ 160 ÷ 12 · 전기진공청소기: 연간에너지비용(원) ÷ 160 ÷ 12

## 한전 요금 엔진 검증값 (lib/kepco_tariff.js · tests/kepco_tariff.test.js 52개)

| 항목 | 값 |
| --- | --- |
| 350kWh · 12월 | **70,640원** (기본 1,600 · 전력량 56,190 · 기후 3,150 · 연료 1,750 → 62,690 · 부가세 6,269 · 기금 1,690) |
| 400 → 401kWh | **+6,780원** (83,530 → 90,310원, 2구간 → 3구간) |
| 200 → 201kWh | **+1,040원** (31,220 → 32,260원, 1구간 → 2구간) |
| 7~8월 450 → 451kWh | **+6,790원** (하계 300/450kWh 완화) |
| 1,000kWh 초과 | 7·8·12·1·2월만 슈퍼유저 736.2원/kWh (5월·11월은 307.3원) |
| 세후 한계 실단가 | 1구간 151.4원 · 2구간 258.3원 · 3구간 363.0원 (3구간/1구간 2.4배 · 라벨 160원의 2.27배) |
| 360kWh + 48.7kWh(LG전자 제습기 평균) | 409kWh → **+19,990원/월** (73,220 → 93,210원 · 기본 +5,700 · 전력량 +11,350 · 기후 +441 · 연료 +245 · 부가세 +1,773 · 기금 +480) · 연 239,880원 |
| 360kWh + 18.75kWh(SCF-1A-12L) | 379kWh → **+4,900원/월** · 연 58,800원 → 1년 차이 **181,080원** |
| 360kWh + 31.25kWh(DQ136MWRA) | 391kWh → **+7,980원/월** · 연 95,760원 → 절감 **144,120원** |
| 360kWh + 8.18kWh(위닉스 공기청정기 평균) | 368kWh → **+2,060원/월** · 400kWh 문턱까지 32kWh 남음 |
| 360kWh + 2.60kWh(AT5W200-MWK) | 363kWh → **+770원/월** · 연 9,240원 → 절감 **15,480원** |
| 360kWh + 0.52kWh(Air Cube One) | 361kWh → **+260원/월** · 연 3,120원 → 절감 21,600원 |
| 360kWh + 6.91kWh(LG전자 청소기 평균) | 367kWh → **+1,800원/월** · 33kWh 남음 |
| 360kWh + 3.12kWh(CJ99 800-100) | 363kWh → **+770원/월** · 연 9,240원 → 절감 **12,360원** |
| 360kWh + 5.73kWh(VC33M7142LW · 최근 24개월 최저) | 366kWh → **+1,550원/월** |

## 데모 질문 3개 (모두 측정주 2026-12-20 · KEA 3품목)

| # | 질문 | 슬러그 · 카테고리 | KEA 품목 | AI 추천 1위 (1순위/언급/평균) | A 공시 매칭 | 360kWh · 12월 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (기본) | 제습기 어디 브랜드가 좋아? | `home-air-best-humidity` · products-home-air | 제습기(145) | **LG전자** (4/6 · 5/6 · 1.4위) ← 지난주 2위 ▲1계단 | 브랜드 공시 모델 평균 195개 모델 · 48.7kWh/월 | 400kWh 문턱 돌파 **+19,990원/월** |
| 2 | 가성비 좋은 공기청정기는? | `air-purifiers-offer-value-money-ko` · products-home-air | 공기청정기(121) | **위닉스 제로 S** (1/6 · 3/6 · 2.0위) ← 지난주 13위 ▲12계단 | 브랜드 공시 모델 평균 187개 모델 · 8.18kWh/월 | 미돌파 +2,060원/월 (32kWh 남음) |
| 3 | 청소기 어디 브랜드가 제일 좋아? | `home-vacuums-best-general` · products-home-vacuums | 전기진공청소기(115) | **LG전자** (2/6 · 5/6 · 2.2위) ← 지난주 1위 유지 | 브랜드 공시 모델 평균 23개 모델 · 6.91kWh/월 | 미돌파 +1,800원/월 (33kWh 남음) |

- 순위 규칙: ① 1순위(rank 1)로 꼽힌 모델 수 ↓ ② 추천 목록에 오른 모델 수 ↓ ③ 평균 순위 ↑ ④ 이름 (`rankEntities`)
- 3단계 매칭: ① 모델코드 정규화 완전 일치(예: `AT5M200-MWK`·`AS183HWFS`·`AP70F06103RTD`·`APRM833-JWK`·`AC0650`) → ①.5 접두사 7자리 이상 일치 → ② 브랜드 공시 모델 평균(`브랜드 공시 모델 평균(N개 모델)` 뱃지) → 둘 다 없으면 비가전/미커버 안내 + 가전 질문 3개 추천

## 화면·라우트

| 경로 | 동작 |
| --- | --- |
| `GET /` | 기본 질문 200 OK SSR (리다이렉트 없음) — H1 1줄 결론 → 사용량 슬라이더 1개(150~600, 기본 360) → 영수증 카드(월·연·스탬프) → A/B/C 맞대결 → 교차 카드 3종 → 근거 |
| `GET /q/:slug` | `?kwh`(150~600 clamp) · `?month`(1~12, 기본 12) · `?added`(kWh 누적) · `?week`(현재/전주 판) → 주간 판 응답 → 순위 → KEA 매칭 → `calcKepcoBill` → H1·영수증·A/B/C·교차 카드 SSR |
| `GET /c/:key` | `/categories/{key}/questions` → 질문 목록 + 미리보기 · 카테고리 헤더에 `/ko-kr/c/{key}` 딥링크 · 질문 배지에 `/ko-kr/q/{slug}` |
| `GET /e/:slug` | 엔티티 → `/entities/{id}/overview` → AI 추천 순위·주간 추이·질문 목록 + KEA 제원표(공시 연도·교차 통계 라인) + 200/300/360/400/500kWh 추가 청구액 표 |
| `GET /og/:slug.svg` | 질문·kWh별 동적 영수증 카드 SVG 1200×630 (`1년 181,080원 차이` 등 새 H1 요약, 2줄 이내) |
| `GET /states` | 10개 상태: 정상 · 400kWh 절벽 · 1,000kWh 슈퍼유저 · 하계 완화 · 비가전 · API 지연/오류(TIMEOUT/UPSTREAM/RATE_LIMITED) · 빈 응답(EMPTY) · KEA 미매칭(브랜드 평균 폴백) · 404 · 오프라인 캐시 폴백(STALE_CACHE) |
| `GET /design` | 토큰·대비·타이포·간격 토큰·브레이크포인트(390/768/1024/1280)·390×844 규격·시각 증거·금지 패턴 0건 |
| `GET /recheck.ics` | `?slug=&kwh=&month=` 계절별 누진 구간 알림 — 매월 1일 09:00 KST · 12회 · VALARM · URL |
| `GET /sitemap.xml` · `/robots.txt` | `/q/` 3 · `/c/` 2 · `/e/` 3 · `/states` · `/design` |
| `GET /api/status` · `/api/kepco` | 상태(connected·keySource·cacheEdition·fetchedAt·cacheFile·cacheStatus·latestRunWeek·keaModelCount·cacheTtlMs:null·editionStore:true) · 요금 계산 응답 |

**첫 HTML에 직접 들어 있는 것**: 인라인 `<style>`(토큰·모바일 분기) · 상태줄(`GenRank 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 4,650모델`) · `<h1>` 새 결론 · 서브 1줄 · `<input type="range">` 정확히 1개 · 영수증 `.receipt-card`(스탬프 `.cliff-tag`·월 추가 청구액 `#deltaVal`·1년 누적 `#annualDelta`·`.receipt-num`) · `<details class="bill-accordion">`(접힘) 6행 명세·계절 전환·누적·.ics·대안·상위 1~5위 · A/B/C 3열 `.compare-grid` · 교차 카드 3종 · `data-fact` 3줄 · `data-defense` 3개 · `data-evidence` 3개 · 딥링크 12곳+ · 질문별 메타 & `BreadcrumbList`·`FAQPage` JSON-LD · `page-data` JSON · 프리셋 `<details>`.

**디자인**: 종이 `--paper #F2EEE5` · 잉크 `--ink #191C1D` · 주홍 `--accent #C94A26` · 대비 14.80:1(`styles/tokens.css`) · 그라데이션 0 · backdrop-filter 0 · border-radius 0 · 이모지 0 · 웹폰트 0(시스템 폰트) · 390×844 단일 열 · `overflow-x: clip` · 터치 44px/썸 48×48px.

## v2.1 「한 달 뒤 고지서」 개선 내역 (10차 제출 · 2026-12-23)

1. **H1 3세트 — '요금표 계산'에서 'AI 추천 × KEA 교차 발견 + 1년 고지서 차이'로** — 제습기 `AI 1위 LG전자 제습기 평균(48.70kWh)은 400kWh 문턱을 넘어 미언급 최저 모델(18.75kWh)과 1년 181,080원 차이` · 공기청정기 `위닉스의 최근 1등급 최저 모델(9.38kWh)이 자사 평균(8.18kWh)보다 전력을 14.7% 더 씀` · 청소기 `LG전자 청소기 평균(6.91kWh)은 공시 최저 모델(CJ99 800-100, 3.12kWh)과 1년 12,360원 차이 — 공시 299개 모델 중 1등급은 0개`.
2. **교차 발견 3카드 SSR** — ① AI 언급 커버리지(제습기 7/131·5.3%, 공기청정기 8/228·3.5%, 청소기 6/24·25%) ② 등급 라벨 격차(제습기 1등급 내 8배·5등급 77.2% 저전력 / 공기청정기 1등급 내 32배·위닉스 9.38>8.18 +14.7% / 청소기 1등급 0개·1.75배·3.01배) ③ 이번 주 GenRank 순위 변동 × 고지서(전주 대비 자동 계산, `rankDelta = prevPos − currPos`).
3. **A/B/C 1년 고지서 맞대결 3열** — 표본(N·n)·공시 연도·등급 병기, B열은 '같은 브랜드 최근 24개월 1등급 최저(없거나 평균 이상이면 같은 브랜드 최저)'. 절감 0원은 `브랜드 내 전 모델 동일 구간(연간 차이 0원)` 자동 치환.
4. **주간 판(edition) 영속 캐시** `lib/genrank_cache.js` — `/runs?language=ko&weeks=1`(1시간 1회) → `data/genrank-editions/2026-12-20.json` HIT → 새 주 6회 순차 수집 → 원자적 저장 → API 오류 시 STALE_CACHE 폴백. `/api/status` 확장.
5. **모바일 시각 증거 3중화** — `docs/mobile-home.png`·`docs/mobile-bill.png`(390×844, `scripts/capture_mobile.mjs`) 커밋 + README 최상단 나란히(`width="260"`) + 실측 캡션 + `tests/verify.py` PNG IHDR 390×844 단언. 토큰 `--space-*`·`tabular-nums`·44px·썸 48×48px·`overflow-x: clip`·`safe-area-inset-bottom`·390/768/1024/1280 `@media`, 1440×900 45/55 그리드.
6. **GenRank.com 딥링크 12곳+** — `/ko-kr/q/{slug}`·`/ko-kr/e/{slug}`(URL 인코딩)·`/ko-kr/c/{key}` 를 상태줄·질문 배지·A열·상위 1~5위·교차 카드·푸터에 직접 배치.
7. **검색 노출** — 질문별 고유 `<title>`·`description`·`canonical`(정규 URL)·`og:title`·`og:image:alt`·`twitter:title`·`twitter:description`·`BreadcrumbList` JSON-LD.
8. **계속 유지** — 한전 2026 Q4 누진 엔진(52개 단위 검증) · KEA 공시 4,650모델 · 슬라이더 1개 단선형 · 1등급 대안/자사 최저 모델명 복사 · 고지서 링크 공유 · 한 줄 판정 복사 · 보유 가전 누적 담기(`?added=`) · 계절 전환(`?month=7`) · `.ics` · `/states` 10분기 · `/design` · 오류 분기 표.
9. **검증** — `tests/verify.py` 전수 통과(정적·단위·주간 판 캐시 3경로·HTTP·브라우저 1440×900 & 390×844) · 금지어 0건.

## 이전 버전 이력 (요약)

- **v2.0 (9차 제출 · 2026-12-23 06:44 KST · 69.7/80)** — 전기요금 프레임으로 전면 개편(「한 달 뒤 고지서」), 한전 누진 엔진·KEA 공시 실측 4,650모델·GenRank 실시간 SSR·단선형 첫 화면·영수증 카드·1등급 대안 복사·누적 담기·계절 전환·.ics·/states 9분기·/design.
- **v1.6 (8차 · 62.0/80)** — 원문 광고 표기 필터. **v1.5 (7차 · 59.6/80)** · v1.4 55.6 · v1.3 56.7 · v1.2 52.0 · v1.1 49.6 · v1.0 38.3 · 1차 28.5.
- 전체 제출·심사 기록: `docs/SUBMISSION.md` (저장소 사본에서는 제외).
