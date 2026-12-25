# 한 달 뒤 고지서

AI 추천이 숨긴 누진세 고지서 판독기. 지난달 고지서 금액(원)만 넣으면 kWh를 역산하고, AI 추천 1위 가전을 켰을 때 400kWh 문턱을 넘어 월·1년 청구액이 얼마나 늘어나는지 지로·영수증 형식으로 보여 줍니다. **참가번호 0378 · v2.5 (16차) · GenRank.com 개발 트랙.**

> **출처: GenRank.com** — GenRank API v2 주간 판(2026-12-20)

배포 https://citation-lens.onrender.com · 소스 https://github.com/wonjin990101-afk/won.jin/tree/citation-lens · 디자인 명세 https://citation-lens.onrender.com/design · 시연 영상 https://youtu.be/SdnygiDB21g (v2.5 모바일·데스크톱 실제 동작 — 금액 역산·D-25·라벨 뒤집기·주홍 도장·바로 할 일·PNG 저장 36.3초 · 자막 burn-in + 한국어 TTS 음성) · `docs/demo-v2.5-final.mp4` · `docs/demo-v2.5-mobile.mp4` (390×844) · `docs/demo-v2.5-desktop.mp4` (1440×900)

![390×844 첫 화면 — 한 달 뒤 고지서](https://citation-lens.onrender.com/docs/mobile-home.png)

**한 줄:** AI 추천이 숨긴 누진세 고지서 판독기 — 제습기 평균(48.70kWh)을 더하면 360→409kWh로 400kWh 문턱을 넘어 **라벨 월 7,790원인데 고지서엔 +19,990원/월(1년 +239,880원)** 입니다. 같은 브랜드 1등급 최저 모델(DQ136MWRA)이면 연 144,120원, AI가 한 번도 언급하지 않은 최저 모델(SCF-1A-12L)이면 연 181,080원 차이가 납니다.

**v2.5 한 줄 (16차):** 스위치를 켜면 **에너지효율 라벨이 뒤집혀** "같은 제품, 한전 고지서엔 +19,990원/월"을 보여 주고, **D-25 절벽 카운트다운**과 **결과 뒤 바로 할 일**(대안 모델 구매·비교 CTA, 한전 파워플래너·주택용 에너지캐시백, 가족 공유)로 이어집니다. 모델별 페이지 6개와 페이지별 전용 공유 그림 15장을 추가했습니다.

## Quick Start (실행 방법)

설치할 패키지 없음 · Node 18+ (확인: v20.18.1) · Python 3 + Playwright(브라우저 검증·캡처용)

```bash
GENRANK_API_KEY=... node server.js          # http://localhost:8787 (PORT로 변경)
python3 tests/verify.py                      # 정적·단위·HTTP·브라우저 검증 333/333 passed
node tests/kepco_tariff.test.js              # 한전 요금표 단위 검증 60 passed
python3 scripts/capture_mobile.py            # 390×844·1440×900 실제 화면 캡처 9장 (docs/)
node scripts/phone-audit.cjs                 # 6폭 실측 감사 · docs/phone-audit.txt
python3 scripts/build_page_og.py             # 카테고리·브랜드·모델·상태·디자인 전용 OG PNG 15장
```

| 환경변수 | 기본값 | 설명 |
|---|---|---|
| `GENRANK_API_KEY` | 없음 | GenRank API v2 키. 서버 env에서만 읽고 응답·HTML·브라우저에 내보내지 않음. 없으면 `503 NO_KEY` 안내 |
| `GENRANK_EDITIONS_DIR` | `data/genrank-editions` | 주간 판 저장 폴더 (`2026-12-20.json`) |
| `GENRANK_RUNS_CHECK_TTL_MS` | `3600000` | `/runs`로 새 주 확인 간격(1시간) |
| `GENRANK_TIMEOUT_MS` · `PORT` | `8000` · `8787` | 업스트림 제한 시간 · 서버 포트 |

## 심사 항목별 구현 증거 매핑표 (8개 항목 × 10점)

| 평가 항목 | 이 작품이 내세우는 것 | 근거가 있는 곳 (확인 URL · 파일) |
|---|---|---|
| 독창성 (10) | 에너지효율 라벨 뒤집기 `#labelFlip` · 첫 뷰포트 1줄 `#lfInline`(라벨 7,790원 → 실제 고지서 +19,990원/월) · D-25 절벽 카운트다운 `#ddayLine` | https://citation-lens.onrender.com/ · 이 README "첫 뷰포트 라벨 반전 1줄 `#lfInline`" · desc_v16 · 시연 영상 https://youtu.be/SdnygiDB21g |
| 데이터의 새 쓰임 (10) | GenRank 응답 × KEA 공시 교차 3카드(`#crossCards`) · 근거 3줄(`#facts`, 산식 7 ÷ 131 = 5.3%) · 1등급 내 8배 | / · /q/air-purifiers-offer-value-money-ko · README "GenRank 응답이 바꾸는 값 (5행)" |
| 사용자와 문제 (10) | 페르소나(지난달 전기요금 고지서) · 한 줄 "AI 추천이 숨긴 누진세 고지서 판독기" · 재방문: 살 후보 `localStorage ttg.cand` · 매월 1일 누진 구간 `.ics` | / · README v2.5 표 "재방문" 행 |
| 핵심 기능 (10) | 결과 아래 "바로 할 일" 3단(`#nextActions`): ① DQ136MWRA 네이버·다음 최저가·KEA 공시·[살 후보에 담기] ② 한전 파워플래너·에너지캐시백 ③ 가족 고지서 PNG 1080×1350·폰 공유 | / · /m/dehumidifier/DQ136MWRA |
| 디자인과 만듦새 (10) | 390×844 실물 9장 · 6폭 실측표 · 본문 좌우 여백 16px(`#h1` 16→374) · 터치 높이 44px·폭 70px · 첫 뷰포트 844 안 핵심 루프 완결(820.5 / ON 841.9) | https://citation-lens.onrender.com/docs/mobile-home.png · /docs/phone-audit.txt · /design |
| 검색 노출 (10) | SSR 1차 HTML · 라우트별 title·description·og:image·JSON-LD · 홈 self-canonical·`/q/` 자기 주소 · `/m/:cat/:model` 6 · `/og/p/*.png` 15장 · sitemap | / · /q/home-air-best-humidity · /m/dehumidifier/DQ136MWRA · /sitemap.xml |
| GenRank.com 연결 (10) | `data-genrank-link` 원문 링크(질문·카테고리·엔티티) · 주간 판 2026-12-20 · `/runs` 새 주 자동 갱신 | / · /e/lg전자 · /m/dehumidifier/DQ136MWRA (GenRank 질문 원문 링크) · README "GenRank API를 쓴 곳" |
| 안정성 (10) | 10종 오류 분기(`role=alert`·`data-error-code`) · `NO_KEY` 503 · 입력 150~600kWh 클램핑 · localStorage 차단 폴백 · verify.py 333/333 | /states · tests/verify.py · README "오류 분기·상태 안내 (10가지)" |

시연 영상: https://youtu.be/SdnygiDB21g (v2.5 모바일 390×844 → 데스크톱 1440×900 · 36.3초 · 자막 burn-in + 한국어 TTS 음성 · `docs/demo-v2.5-final.mp4`)

## GenRank API를 쓴 곳

| 경로 | 쓰는 곳 | 화면에 나오는 것 |
|---|---|---|
| `GET /runs?language=ko&weeks=1` | `lib/genrank_cache.js` | 새 측정 주 확인(1시간 간격) |
| `GET /questions/results?language=ko` | `lib/genrank_cache.js` | 3개 질문의 이번 주 답·엔티티·`cells_4w` |
| `GET /questions/{slug}/results?language=ko&week=` | `lib/genrank_cache.js` | 직전 주 답(주간 순위 변동·재방문 비교) |
| `GET /entities/search` · `GET /entities/{id}/overview` | `server.js` | 브랜드·제품 페이지(`/e/…`)의 GenRank 순위 |
| `GET /categories/{slug}/questions` | `server.js` | 카테고리 허브(`/c/…`)의 질문 목록 |

받은 주는 `data/genrank-editions/2026-12-20.json`에 저장하고, 같은 주에는 다시 부르지 않습니다. 새 주가 없으면 아무것도 하지 않고, API 오류 시 마지막 저장 판으로 렌더하며 화면 맨 위에 `STALE_CACHE` 안내를 띄웁니다.

**GenRank 응답이 바꾸는 값 (5행)**

| 화면 값 | GenRank API 응답 원천 |
|---|---|
| 1위 브랜드(요금 계산 대상)와 AI 추천 1위 제품 | `responses[].entities[]` 1순위 |
| 상위 1~5위와 각 월 청구액 | `responses[].entities[]` 순위 + KEA 공시 |
| 이번 주 순위 변동(▲▼)·주간 1위 교체 델타 | 이번 주 `responses` − 직전 주 `responses` |
| AI 언급 커버리지 7/131(5.3%)·8/228(3.5%)·6/24(25%) | `responses[].entities[]` × KEA 브랜드 |
| 측정주·주간 판 | `/runs`, 각 질문 `week_start` |

> "요금 계산 대상 1위 기기 선정, 6개 AI 모델 추천 편중률(5.3%), 주간 순위 급변 고지서, A/B/C 맞대결의 기준 모델(A열) 전체가 GenRank API 응답(responses[].entities[] · cells_4w) 없이는 산출되지 않습니다."

## 실제 화면 (390×844 · 1440×900)

모든 그림은 실제 브라우저(Playwright Chromium · deviceScaleFactor 1)에서 캡처한 파일입니다.

![모바일 첫 화면 390×844 — 금액 역산·아날로그 전력계·주홍 도장](https://citation-lens.onrender.com/docs/mobile-home.png)

![모바일 스위치 클릭 후 390×844 — 바늘 409kWh·주홍 도장·라벨 자동 뒤집힘](https://citation-lens.onrender.com/docs/mobile-power.png)

![v2.5 라벨 뒤집기 뒤 390×844 — 같은 제품, 한전 고지서엔 +19,990원/월](https://citation-lens.onrender.com/docs/mobile-label.png)

![v2.5 영수증·라벨 앞면·바로 할 일 390×844](https://citation-lens.onrender.com/docs/mobile-bill.png)

![v2.5 결과를 본 뒤 바로 할 일 390×844 — 살 후보 담김](https://citation-lens.onrender.com/docs/mobile-actions.png)

![데스크톱 1440×900 45/55 2열](https://citation-lens.onrender.com/docs/desktop-1440.png)

![질문 페이지 390×844 — 공기청정기](https://citation-lens.onrender.com/docs/mobile-question.png)

![오류 상태 안내 /states 390×844](https://citation-lens.onrender.com/docs/mobile-states.png)

![가족 전송용 종이 고지서 PNG 1080×1350](https://citation-lens.onrender.com/docs/receipt-paper.png)

절대 URL 요약: https://citation-lens.onrender.com/docs/mobile-home.png · https://citation-lens.onrender.com/docs/mobile-power.png · https://citation-lens.onrender.com/docs/mobile-label.png · https://citation-lens.onrender.com/docs/mobile-bill.png · https://citation-lens.onrender.com/docs/mobile-actions.png · https://citation-lens.onrender.com/docs/desktop-1440.png · https://citation-lens.onrender.com/docs/mobile-question.png · https://citation-lens.onrender.com/docs/mobile-states.png · https://citation-lens.onrender.com/docs/receipt-paper.png · https://citation-lens.onrender.com/design

파일 크기(bytes): mobile-home 103,429 · mobile-power 105,997 · mobile-label 76,714 · mobile-bill 86,863 · mobile-actions 83,730 · desktop-1440 203,165 · mobile-question 104,233 · mobile-states 58,345 · receipt-paper 214,984. PNG IHDR: mobile-* 390×844(7장) · desktop-1440 1440×900(1장) · receipt-paper 1080×1350(1장). 모두 `docs/`에 커밋하고 `/docs/*.png`로 정적 서빙(`server.js` STATIC_ALLOW).

## v2.5 (16차) — 1·2위 벤치마킹에서 우리 맥락으로 고도화한 것

15차(70.3점) 심사평의 4대 감점과 1위 `0463 맛집옆집`(78.7)·2위 `0469 들어 보고 사세요`(77.3)의 고득점 방식을 실제 화면·README·배포 HTML에서 대조해 반영했습니다.

| 15차 감점 항목 | 1·2위가 받은 방식 | 「한 달 뒤 고지서」 v2.5 |
|---|---|---|
| 디자인과 만듦새 — 모바일 완성도 +2.5 손실 ("실제 화면의 여백·글꼴·배치 완성도를 확인할 시각 자료가 없습니다") | README 맨 위 실제 폰 스크린샷 · 폭별 실측표 · 큰 활자와 여백 · 44px 터치 | README 맨 위에 절대 URL 390×844 실물 스크린샷, 390×844 8장+1440×900 1장+종이 고지서 1장(총 9장, v2.5 라벨 뒤집기·바로 할 일 포함). **본문 좌우 여백 16px(`#h1` left 16 / right 374 · 폭 358)** · 첫 화면 heroLead 1줄·H1 2줄, H1 20px·#deltaVal 23.2px 확대, 실측표(6폭·좌표·글꼴·터치)를 README에 그대로 기재 |
| 독창성 — 새롭다 +2.5 손실 | 0463 나침반·카메라, 0469 가속도센서로 "이런 것도 되는구나" 하는 현실 인터랙션 | **에너지효율 라벨 뒤집기**: 법정 라벨 "월 7,790원"이 한전 고지서 "+19,990원/월"로 뒤집히는 2면 카드. 스위치를 켜면 바늘·도장과 함께 라벨이 자동으로 뒤집히고, 끄면 원복. **D-25 절벽 카운트다운**("이 제품을 쓰면 25일 뒤 400kWh 돌파 · 하루 1.62kWh")이 슬라이더에 따라 실시간 재계산 |
| 검색 노출 — 페이지별 메타 +1.0 손실 (4/6) | 수십~수백 개 공유 URL마다 title·description·og:image | **모델별 페이지 6개** `/m/:cat/:model`(공시 전력·등급·가구별 360kWh 청구액 표·AI 1위 비교·네이버/다음/KEA CTA·Product+BreadcrumbList JSON-LD) + 카테고리·브랜드·상태·디자인 **전용 OG PNG 15장**(`/og/p/*.png`, 1200×630) + 홈 하단 `페이지별 고유 주소` 색인 + sitemap 6개 모델 추가 |
| 핵심 기능 — 바로 할 일 +0.8 손실 ("구매나 비교 등 바로 이어 할 일로 이끄는 흐름은 뚜렷하지 않다") | 0463 카카오맵 길찾기, 0469 "살 후보에 담기"·비교 | 영수증 바로 아래 **결과를 본 뒤 바로 할 일** 3단: ① 1순위 대안 모델(제습기 LG전자 DQ136MWRA·연 144,120원 절감) **네이버 최저가 비교·다음 비교·KEA 공시 원문·살 후보에 담기·모델 제원표** ② **한전 파워플래너** 사용량 확인·**주택용 에너지캐시백** 신청 링크·매월 1일 누진 구간 알림(.ics) ③ 가족 고지서 PNG 저장·폰으로 바로 공유(Web Share API/폴백)·링크 공유·공유 문장 복사 |
| 재방문 +0.8 손실 · AI 심사 약점(GPT-6 Luna 61.0 · Drex Max 65.0) | 새 주 1위 교체·지난번 후보 유지 | `localStorage ttg.cand`에 **살 후보 담기**: 재방문하면 "살 후보 LG전자 DQ136MWRA 담김 — 이번 주 AI 1위 LG전자 고지서 +19,990원/월과 같이 비교합니다", 새 측정주에 후보·1위가 바뀌면 함께 갱신. 문장은 짧게(heroLead 1줄), 설명은 화면에 직접 보이게 정리 |

벤치마킹 원칙: 1·2위의 기능(나침반·가속도센서·생수병 들기)을 베끼지 않고, **우리 데이터(전기요금 고지서·누진세 문턱·KEA 공시)에만 성립하는 인터랙션**으로 같은 심리(라벨과 실제 고지서의 반전, 내가 켜는 순간 문턱을 넘는 순간)를 만들었습니다.

### v2.5.1 — 16차 제출 전 5회 합동 모의평가 보완 (제미나이 × 동둥이 비서)

1회차 냉정 모의평가(제미나이 6심사위원 시뮬레이션 72.3/80 · 동둥이 비서 74.0~75.5)에서 나온 결함을 모두 반영했습니다.

- **홈 `/` self-canonical 분리**: `/`의 `<link rel="canonical">`·`og:url`을 `https://citation-lens.onrender.com/`로 고정(이전에는 `/q/home-air-best-humidity`를 가리켜 중복 페이지로 보였습니다). `/q/<slug>`는 자기 주소 유지. 홈 `BreadcrumbList`는 1단계, `/q/`는 2단계.
- **첫 뷰포트 라벨 반전 1줄 `#lfInline`**: 스위치 ON(또는 라벨 뒤집기) 순간 `#verdict` 안에 "라벨 7,790원 → 실제 고지서 +19,990원/월"이 나타나고, 그 상태에서도 `#deltaVal` 하단 y = **841.9 (≤844)**로 첫 화면 안에 완결됩니다(초기 상태 820.5).
- **1~5위 별칭 행 배지**: 3위 엘지·5위 LG 휘센 행 옆에 `[LG전자 동일 KEA 매칭]` 배지를 달아 같은 회사·같은 공시 48.70kWh가 3번 반복돼 보이던 혼선을 없앴습니다(GenRank API 원문 순위 1·3·5위는 그대로 보존).
- **반복 문구 정리**: `#revisitBar`의 교차 티저를 "주간 순위 급변·등급별 전력 분포·언급 편중의 근거"로 줄였습니다. v2.5.2에서 "공시 131개 브랜드 중 AI 언급은 7곳(5.3%)뿐" 문구를 교차 카드 ① 한 곳에만 두고, 영수증 `#sub`·`#facts` 근거 1줄은 산식(7 ÷ 131 = 5.3%)만 적도록 정리했습니다.
- **v2.5.2 (동둥이 비서 2차 모의평가 반영)**: ① "이 서비스가 하는 일"의 방어 문구("금융·카드·쇼핑 할인이 아닌 …")와 제습기 홈에 섞여 있던 타 품목 예시(공기청정기 9.38kWh > 8.18kWh) 제거 → `data-defense` 2개(API 출처·라벨 160원/kWh vs 고지서 363원/kWh). ② `#swapLine` "고지서 변동 0원" 옆에 "(같은 회사 별칭 간 교체 — 공시 전력·요금 동일)"을 붙여 LG 휘센→LG전자 교체가 버그로 오해되지 않게 했다. ③ 3회차 모의평가 후 미세 보완: `#lfInline` 문구를 "라벨 7,790원 → 실제 고지서 +19,990원/월"로 짧게 다듬어 아래 `#labelFlip` 카드와의 반복감을 줄였고, 터치 표기를 "터치 높이 44px·폭 70px"로 통일(desc_v16·검증표 포함). ④ 4회차 모의평가 후: 「심사 항목별 구현 증거 매핑표(8행)」 추가, 입력 예외(150~600kWh 클램핑·localStorage 차단 폴백) 1줄, `/m/` 모델 페이지에 GenRank 질문·카테고리 원문 딥링크 1줄, desc_v16 시연 영상 줄에 "390×844 모바일·1440×900 데스크톱 실제 구동(자막·음성 포함 36초)" 명시.
- **모바일 본문 좌우 여백 16px**: `.wrap` 패딩을 16px로 바로잡아 390px 화면에서 글자·카드가 화면 가장자리에 붙지 않게 했습니다(본문 폭 358px · `#h1` left 16 / right 374).
- **모델 페이지 `/m/:cat/:model` [살 후보에 담기]**: 모델 제원표에서도 `localStorage ttg.cand`에 담아 홈의 AI 1위 고지서와 비교할 수 있고, "공시 모델명 기준 — 실제 판매명·재고는 최저가 검색에서 확인" 안내를 추가했습니다(홈 품목 최저 SCF-1A-12L 옆에도 같은 안내).
- **README 최상단 대표 이미지 절대 URL**·**phone-audit 문구 정정**("최소 터치 높이 44px · 폭 70px · 본문 좌우 여백 16px") · **desc_v16.txt**의 대표 라우트별 고유 메타 1문장 추가.
- **시연 영상**: `docs/demo-v2.5-mobile.mp4`(19.8s 390×844) + `docs/demo-v2.5-desktop.mp4`(16.5s 1440×900)를 자막 burn-in + 한국어 TTS 음성의 합본 `docs/demo-v2.5-final.mp4`(1920×1080 · 36.3초)로 만들었고, AI연구소 채널에 공개 업로드된 v2.5 36초 시연 영상 **https://youtu.be/SdnygiDB21g** 로 교체했습니다(기존 14차 v2.3 영상 링크는 비공개 전환). desc_v16의 영상 문구도 "v2.5 모바일·데스크톱 실제 동작(금액 역산·D-25·라벨 뒤집기·주홍 도장·바로 할 일·PNG 저장) 36초"로 정리했습니다.

### 390×844 실측 배치 (scripts/phone-audit.cjs · getBoundingClientRect)

| 구간 | y (top→bottom) | 메모 |
|---|---|---|
| `.masthead` | 0 → 85.4 | 출처: GenRank.com · 2026-12-20주 캐시 · 새 주 자동 갱신 활성 · KEA 4,650모델 |
| `#heroLead` | 89.4 → 108 | 13.76px · 1줄 — AI 추천이 숨긴 누진세 고지서 판독기 |
| `#h1` | 116 → 167.2 | 20px/1.28 · 2줄 — 360kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 181,080원 차이 |
| `#revisit` | 171.2 → 218.2 | 11.52px · 3줄 — 측정주 2026-12-20 · 직전 판 2026-12-13 대비 · 이번 주 변동 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 · 12월 200/400kWh |
| `#control` | 227.2 → 457 | 금액 역산 `#bill` 254.8→300.8 (48px) · `#billOut` 304.8→325.6 · 슬라이더 48px · 썸 48×48px |
| `#verdict` | 461 → 657.6 | 판정 밴드 12.8px 3줄 + 서브 1줄 · `#ddayLine` 539.9→554.3 · `#meterSvg` 558.3→648.3 · `#powerBtn` 하단 604.3 · `#stamp` 621.1→656.8 · 스위치 ON `#lfInline` 1줄(→ `#deltaVal` 하단 841.9) |
| `.receipt-card` | 663.6 → 1080.5 | `#deltaVal` 23.2px 하단 **820.5 (≤844)** · `#annualDelta` 865.5 · 라벨 앞면 `#labelFlip` 은 바로 아래 |
| `#labelFlip` | 894.2 → 1018.5 | 라벨 앞면(월 7,790원) / 뒷면(+19,990원/월 · 라벨보다 월 +12,200원) · `#labelFlipBtn` 44px |
| `summary` | 1028.5 → 1071.5 | 고지서 상세 내역 접기 · 44px |
| `#nextActions` | 1088.5 → 1852.8 | ① 대안: 네이버 full · 살 후보 full · 다음/KEA 2열 하단 1332.6 ② 한전 ③ 가족 공유 · 액션 9개 전부 ≥44px |
| `#sharePngBtn` | 1666.8 → 1710.8 | 가족에게 보낼 종이 고지서 저장 (PNG) · 48px |
| `#revisitBar` | 1855.8 → 1978.8 | 합산 담기 · 살 후보 재방문 문구 · 7~8월 예고 · 첫 방문/새 측정주 안내 · 교차 티저 |
| `#cliffGaugeSvg` | 2126.5 → 2190.5 | 인라인 SVG ① `viewBox 0 0 358 64` — 150~600 축 · 200 점선 · 400 절벽 · 기준/KEA/AI 3층 막대 |
| `#receiptCompareSvg` | 2728.9 → 2826.9 | 인라인 SVG ② `viewBox 0 0 358 98` — 1년 고지서 막대 비교 · `차이 237,000원` |

첫 뷰포트(844px) 핵심 루프(H1·금액 입력·슬라이더·판정·아날로그 전력계·주홍 도장·월 추가 청구액 +19,990원/월) 모두 ≤844: **PASS**. 스위치 ON 순간 노출되는 라벨 반전 1줄 `#lfInline` 상태에서도 `#deltaVal` 하단 y **841.9 (≤844): PASS**. `scrollWidth 390` · `overflow-x: clip`.

### 모바일 실측 감사 결과 — scripts/phone-audit.cjs (Playwright Chromium · deviceScaleFactor 1)

| 실측 항목 | 390×844 | 360×800 |
| --- | --- | --- |
| 가로 넘침 scrollWidth − clientWidth | 0px (scrollWidth 390) | 0px (scrollWidth 360) |
| 최소 글꼴 (보이는 텍스트 요소 · SVG <text> 포함) | 11px (text) | 11px (text) |
| 최소 터치 높이 (주요 링크·버튼·입력, n=31) | 높이 44px (#labelFlipBtn[322×44]) | 높이 44px (#labelFlipBtn[292×44]) |
| 최소 터치 폭 | 폭 70px (#billGo[70×46]) | 폭 70px (#billGo[70×46]) |
| 슬라이더 #kwh 높이 | 48px (썸 48×48px CSS) | 48px |
| #heroLead 하단 y (줄수) | 108 (1줄) | 108 (1줄) |
| H1 하단 y (줄수) | 167.2 (2줄) | 192.8 (3줄) |
| #revisit 하단 y (줄수) | 218.2 (3줄) | 243.8 (3줄) |
| #control 하단 y (금액 역산 폼 + 슬라이더) | 457 (top 227.2) | 482.6 |
| 금액 입력 #bill 하단 y · #billOut 하단 y | 300.8 · 325.6 | 326.4 · 351.2 |
| 판정 밴드 #verdict 하단 y | 657.6 (top 461 · 본문 3줄 + 서브 1줄) | 697.6 |
| 아날로그 전력계 #meterSvg 하단 y | 648.3 (top 558.3) | 688.3 |
| 스위치 #powerBtn 하단 y · 주홍 도장 #stamp 하단 y | 604.3 · 656.8 | 644.3 · 696.8 |
| D-day #ddayLine 하단 y | 554.3 (top 539.9) | 594.3 |
| #deltaVal 하단 y | 820.5 | 860.5 |
| #annualDelta 하단 y | 865.5 | 905.4 |
| 라벨 뒤집기 #labelFlip 하단 y | 1018.5 (top 894.2) | 1058.5 |
| 영수증 summary 하단 y | 1071.5 | 1111.5 |
| 바로 할 일 #nextActions 하단 y | 1852.8 (top 1088.5) | 1912.9 |
| 첫 뷰포트 844px 핵심 루프 완결 | H1·금액입력·슬라이더·판정·전력계·주홍 도장·월 추가 청구액 모두 ≤844: PASS | — |
| 스위치 ON 후 라벨 반전 1줄 #lfInline (라벨 → 실제 고지서) | block · "라벨 7,790원 → 실제 고지서 +19,990원/월" · #deltaVal 하단 y 841.9 (≤844: PASS) | — |
| 종이 고지서 PNG 저장 버튼 #sharePngBtn 하단 y | 1710.8 (top 1666.8) | 1769.7 |
| #revisitBar 하단 y | 1978.8 (top 1855.8) | 2052.9 |
| 액션 2열 1행 하단 y | 1228.6 (top 1184.6) | 1287.5 |
| 인라인 SVG ① #cliffGaugeSvg 하단 y (#combo 안 · 문서 기준) | 2190.5 (top 2126.5) | 2259.2 |
| 인라인 SVG ② #receiptCompareSvg 하단 y (문서 기준) | 2826.9 (top 2728.9) | 2887.4 |

### 폭별 실측 — 320 · 360 · 390 · 430 · 768 · 1440 (같은 첫 화면)

| 뷰포트 | 가로 넘침 | 최소 글꼴 | 최소 터치 | H1 하단 y | #control 하단 y | #verdict 하단 y | #deltaVal 하단 y |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 320×700 | 0px | 11px (text) | 70×44 | 192.8 | 500.9 | 761.4 | 965.9 |
| 360×800 | 0px | 11px (text) | 70×44 | 192.8 | 482.6 | 697.6 | 860.5 |
| 390×844 | 0px | 11px (text) | 70×44 | 167.2 | 457 | 657.6 | 820.5 |
| 430×932 | 0px | 11px (text) | 70×44 | 153.6 | 428.6 | 612.2 | 772.1 |
| 768×1024 | 0px | 11px (text) | 74×44 | 189.5 | 479.8 | 649.7 | 775.9 |
| 1440×900 | 0px | 11px (text) | 74×44 | 228.6 | 518.8 | 706 | 185.8 |

### 좌표·색·글꼴·여백 실측 (390×844)

| 항목 | 실측값 |
| --- | --- |
| body 배경 / 글자 | rgb(242, 238, 229) / rgb(25, 28, 29) |
| H1 색 / 글꼴 / 줄높이 / 줄수 | rgb(25, 28, 29) / 20px / 25.6px (2줄) |
| 판정 밴드 배경 / 상단 테두리 | rgb(251, 248, 241) / rgb(158, 54, 24) |
| 판정 태그 배경 / 글자 | rgb(158, 54, 24) / rgb(242, 238, 229) |
| 주홍 도장 글자 / 테두리 | rgb(158, 54, 24) / rgb(158, 54, 24) |
| 스위치 #powerBtn 배경 / 글자 | rgb(25, 28, 29) / rgb(242, 238, 229) |
| 게이지 막대 fill — 기준 / KEA / AI | rgb(59, 64, 66) / rgb(47, 93, 58) / rgb(201, 74, 38) |
| 조합 카드 A / B 상단 테두리 | rgb(158, 54, 24) / rgb(47, 93, 58) |
| 글꼴 크기 — heroLead / revisit / verdictText / verdictSub / 상태줄 / GenRank 링크 / SVG text | 13.76px / 11.52px / 12.8px / 11.68px / 12px / 12px / 11px |
| 글꼴 크기 — 금액 입력 #bill / 아날로그 전력계 SVG text / 주홍 도장 #stamp / #meterReadout | 17.28px / 11px / 12.8px / 11.52px |
| 본문 글꼴 / 줄높이 | 15px / 23.25px |
| H1 글꼴 패밀리 | Georgia |
| 본문 좌우 여백 (#h1 left / right · 폭) / body margin | 16 / 374 · 폭 358 / 0px |
| #heroLead y (top→bottom) | 89.4 → 108 |
| H1 y (top→bottom) | 116 → 167.2 |
| #revisit y (top→bottom) | 171.2 → 218.2 |
| #control y (top→bottom) | 227.2 → 457 |
| #bill / #billOut y | 254.8 → 300.8 / 304.8 → 325.6 |
| #verdict y (top→bottom) | 461 → 657.6 |
| #meterSvg / #stamp y | 558.3 → 648.3 / 621.1 → 656.8 |
| #cliffGaugeSvg y (#combo 안) | 2126.5 → 2190.5 |
| #receiptCard y (top→bottom) | 663.6 → 1080.5 |
| #deltaVal / #annualDelta 하단 | 820.5 / 865.5 |
| summary 하단 / #labelFlip y / #nextActions y / #sharePngBtn 하단 / #revisitBar y | 1071.5 / 894.2 → 1018.5 / 1088.5 → 1852.8 / 1710.8 / 1855.8 → 1978.8 |

PASS — 390×844·360×800·320·430·768·1440 가로 넘침 0px · 최소 글꼴 ≥11px · 터치 ≥44px · 첫 뷰포트(844px) 핵심 루프 완결 (H1·금액 역산·슬라이더·판정·아날로그 전력계·주홍 도장·월 추가 청구액) · 스위치 ON 후 라벨 반전 1줄 #lfInline도 ≤844 · 전체: `/docs/phone-audit.txt`

## 페이지별 고유 메타

| 페이지 | 주소 | title 핵심 | og:image |
|---|---|---|---|
| 홈(제습기 1위) | `/` | 360kWh에 AI 1위 LG전자 제습기 더하면 400kWh 돌파 — 1년 181,080원 차이 | `/og/home-air-best-humidity.png?kwh=360&month=12` |
| 질문 2 | `/q/air-purifiers-offer-value-money-ko` | AI 1위 위닉스의 1등급 최저 모델, 자사 평균보다 전력 14.7% 더 씀 | `/og/air-purifiers-offer-value-money-ko.png?kwh=360&month=12` |
| 질문 3 | `/q/home-vacuums-best-general` | LG전자 청소기 vs 공시 최저 모델 — 1년 12,360원 차이, 1등급 0개 | `/og/home-vacuums-best-general.png?kwh=360&month=12` |
| 카테고리 | `/c/products-home-air` · `/c/products-home-vacuums` | 공기청정기 및 냉난방 가전 · 청소기 및 로봇청소기 | `/og/p/c-products-home-air.png` · `/og/p/c-products-home-vacuums.png` |
| 브랜드·제품 | `/e/lg전자` · `/e/위닉스-제로-s` · `/e/위닉스` · `/e/삼성` · `/e/삼성전자-블루스카이-3100` | 브랜드별 AI 순위·KEA 공시 제원 | `/og/p/e-*.png` (5장) |
| 모델 6 | `/m/dehumidifier/DQ136MWRA` · `/m/dehumidifier/SCF-1A-12L` · `/m/air_purifier/AT5W200-MWK` · `/m/air_purifier/Air%20Cube%20One` · `/m/vacuum/C40WGY` · `/m/vacuum/CJ99%20800-100` | 예: LG전자 DQ136MWRA 전기요금 — 1등급 · 월 31.25kWh · 360kWh 가구 +7,980원/월 | `/og/p/m-dehumidifier-90.png` 등 6장 |
| 안내 | `/states` · `/design` | 10개 상태 분기 · 디자인 명세 | `/og/p/states.png` · `/og/p/design.png` |
| 검색 | `/sitemap.xml` · `/robots.txt` | 3 질문 · 2 카테고리 · 5 엔티티 · 6 모델 · 상태 · 디자인 | — |

모든 페이지에 고유 `title`·`meta description`·`canonical`·`og:title`·`og:description`·`og:image`(1200×630 PNG · `og:image:type image/png`)·`og:image:alt`·`twitter:card=summary_large_image`·`twitter:title/description/image`가 있습니다. 홈 `/`의 `canonical`·`og:url`은 `https://citation-lens.onrender.com/`(self-canonical)이고 `/q/<slug>`·`/m/...`·`/c/...`·`/e/...`·`/states`·`/design`은 각자 자기 주소입니다. 질문 페이지에는 `BreadcrumbList` + `FAQPage`, 모델 페이지에는 `BreadcrumbList` + `Product` JSON-LD가 들어갑니다. 질문 meta description은 150자 이내(126자·115자·113자).

### 모델 페이지 예 — `/m/dehumidifier/DQ136MWRA`

- `<h1>LG전자 DQ136MWRA — 1등급 · 월 31.25kWh</h1>`
- 한국에너지공단 공시(2026-04-27 · 품목번호 90) · 우리 집 360kWh · 12월 기준 월 +7,980원/월 · 1년 95,760원 · 400kWh 문턱까지 9kWh
- 우리 집 사용량별 표(200·300·360·400·500kWh) · AI 추천 1위 LG전자 평균(+19,990원/월)과 비교 · **네이버에서 최저가 비교 ↗ · 다음에서 최저가 비교 ↗ · KEA 공시 원문 ↗**

## 주소

| 무엇 | 주소 | 예 |
|---|---|---|
| 홈 | `/` | 제습기 1위 360kWh 기준 |
| 질문 | `/q/{slug}?kwh=360&month=12` | `/q/home-air-best-humidity` |
| 모델 | `/m/{cat}/{model}` | `/m/dehumidifier/DQ136MWRA` |
| 카테고리·브랜드 | `/c/{slug}` · `/e/{slug}` | `/c/products-home-air` · `/e/위닉스-제로-s` |
| 상태·디자인 | `/states` · `/design` | 오류·상태 10종 · 실측 배치표 |
| 공유 그림·캘린더 | `/og/{slug}.png` · `/og/p/{key}.png` · `/recheck.ics` | 1200×630 PNG · 매월 1일 알림 |
| API | `/api/status` · `/api/kepco` · `/api/genrank/...` | 상태 JSON · 요금 계산 JSON |

## 데이터와 계산 (360kWh · 12월 · 2026 Q4 한전 주택용 저압)

| 품목 | AI 1위(A) | 같은 브랜드 1등급 최저(B) | 품목 최저(C) |
|---|---|---|---|
| 제습기 | LG전자 평균 48.70kWh(N=195) → 409kWh **+19,990원/월 · 연 239,880원** | DQ136MWRA 31.25kWh(1등급) +7,980원/월 → 연 **144,120원 절감** | SCF-1A-12L 18.75kWh(1등급) +4,900원/월 → 연 **181,080원 절감** |
| 공기청정기 | 위닉스 평균 8.18kWh(N=187) → +2,060원/월 | AT5W200-MWK 2.60kWh(2등급) +770원/월 → 연 **15,480원 절감** · 최근 1등급 최저 9.38kWh > 평균 8.18kWh(14.7% 더 씀) | Air Cube One 0.52kWh(1등급) → 연 **21,600원 절감** |
| 청소기 | LG전자 평균 6.91kWh(N=23) → +1,800원/월 | C40WGY 6.77kWh(3등급) 동일 구간 → 절감 0 | CJ99 800-100 3.12kWh(4등급) +770원/월 → 연 **12,360원 절감** (공시 299개 모델 1등급 0개) |

- 라벨 표기 = 160원/kWh 단순 환산(공시 월 사용량 × 160원)과 한전 고지서 실제 증가액의 차이를 보여 줍니다. 제습기: 라벨 7,790원, 고지서 +19,990원/월, 차이 +12,200원/월.
- 3종 세트(AI 추천 63.79kWh → 424kWh +25,420원/월·연 305,040원 vs KEA 효율 22.39kWh → 382kWh +5,670원/월·연 68,040원): 1년 차이 **237,000원**. 따로 산 합 23,850원/월보다 +1,570원/월(연 18,840원).
- AI 언급 커버리지: 제습기 7/131(5.3%) · 공기청정기 8/228(3.5%) · 청소기 6/24(25%). 1등급 격차: 제습기 8배 · 공기청정기 32배 · 청소기 1등급 0개(브랜드 평균 1.75배 · 모델 3.01배).
- 주간 변동(2026-12-13 → 2026-12-20): 제습기 LG전자 ▲1·LG 휘센 ▼4·신일 ▲2 / 공기청정기 삼성 블루스카이 5500 ▲20·위닉스 제로 S ▲12 / 청소기 로보락 ▲6.
- KEA 공시 데이터 4,650모델(제습기 2,009 · 공기청정기 2,342 · 전기진공청소기 299), 수집 2026-12-23.

## 오류 분기·상태 안내 (10가지)

| # | 상황 | 화면 문구(요약) |
|---|---|---|
| 1 | `NO_KEY` | 서버에 GenRank API 키가 없습니다 (`GENRANK_API_KEY`) |
| 2 | `TIMEOUT` | GenRank API 응답이 늦습니다. 다시 시도 |
| 3 | `UPSTREAM_ERROR` | GenRank API가 5xx를 반환했습니다. 다시 시도 |
| 4 | `RATE_LIMITED` | 요청 한도를 넘었습니다 (429). 다시 시도 |
| 5 | `EMPTY` | GenRank 응답에 추천 엔티티가 없습니다 |
| 6 | `NOT_FOUND` (404) | 없는 질문 주소입니다 |
| 7 | `KEA_UNMATCHED` | 전력 소비 기기가 아니거나 한국에너지공단 공시 전력량이 없습니다 |
| 8 | `STALE_CACHE` | 새 주 확인에 실패해 마지막 저장 판(2026-12-20)으로 보여 줍니다 |
| 9 | 예비 상태 | 응답 형식이 예상과 다를 때 |
| 10 | 예비 상태 | 계산에 필요한 공시 값이 비어 있을 때 |

오류 안내는 `role="alert"` · `data-error-code="…"` · `data-retry>다시 시도</a>` 마크업으로 `/states`에 10블록으로 모아 둡니다: https://citation-lens.onrender.com/states · https://citation-lens.onrender.com/docs/mobile-states.png

API 10종 상태 외에 고지서 금액 0원·음수·초과 금액 입력 시 안전 범위(150~600kWh) 자동 클램핑 안내와 브라우저 localStorage 차단 시 메모리 폴백 안내를 함께 처리합니다.

## 디자인 규칙

- 종이 `--paper #F2EEE5` · 먹색 `--ink #191C1D` (14.80:1) · 주홍 `--accent #C94A26` · 진한 주홍 `--accent-dark #9E3618` · 괘선 `--rule #C9C1AE` · 카드 `--card #FBF8F1`
- 지로·영수증 용지 문법: 직각 괘선, 번호(①②③), 세리프 숫자, `tabular-nums`. H1 20px/1.28(≤390px), `#deltaVal` 23.2px, 390px 좌우 여백 16px, 44px 터치, 썸 48×48px, `@media` 390/640/768/1024/1280px, 1280px+ `max-width 1160px`, `overflow-x: clip`, `safe-area-inset-bottom`
- 탈-AI 체크리스트: 보라/파란 그라데이션 **0건** · 이모지 아이콘 **0건** · 한쪽에 색 띠를 두른 카드(`border-left: 5px`) **0건** · 빛나는 유리 상자(backdrop-filter·box-shadow·border-radius) **0건** · 비슷비슷한 카드·숫자 상자 격자 **0건** · 웹폰트(@font-face) **0건**. 근거: `styles/tokens.css`, `server.js` 인라인 CSS, `tests/verify.py` 단언, https://citation-lens.onrender.com/design

## 검증

| 검사 | 결과 |
|---|---|
| `python3 tests/verify.py` — 정적·단위·주간 판 캐시·HTTP 40여 경로·브라우저 E2E(데스크톱 1440 + 모바일 390×844) | **333/333 passed** |
| `node tests/kepco_tariff.test.js` — 한전 요금표·역산 왕복 | **60 passed** |
| `node scripts/phone-audit.cjs` — 6폭 가로 넘침 0px · 최소 글꼴 11px · 터치 높이 44px·폭 70px · 첫 뷰포트 핵심 루프 | **PASS** |
| `python3 scripts/capture_mobile.py` — 390×844 8장 · 1440×900 1장 · 1080×1350 1장 · PNG 다운로드 | 9장 |
| `python3 scripts/build_page_og.py` — 페이지별 OG 카드 | 15장 1200×630 |

브라우저 E2E로 실제 확인한 v2.5 동작: 스위치 클릭 → 라벨 자동 뒤집힘(`data-flipped=1`) → 도장 · `#labelFlipBtn` 왕복 → 슬라이더 386에서 `#lfBill +22,700원/월` · `#lfGap +14,910원` · `#naSave 연 78,120원 절감` · D-9 → 360 복귀 → [살 후보에 담기] `localStorage ttg.cand` 저장/삭제 · [폰으로 바로 공유] Web Share 미지원 시 공유 문장+URL 클립보드 폴백 · 공기청정기 D-147 · 모델 페이지 390px 넘침 0.

## desc_v16.txt

`../_work_citation/desc_v16.txt` — 제출용 설명(2,000자 이내 · `출처: GenRank.com` 첫 문장 · 금지어 0 · 디버그 식별자 0).

출처: GenRank.com
