# SJPT 실전 연습 스튜디오 (PWA)

실제 SJPT(일본어 말하기) 시험과 같은 **7파트 26문항**을 풀고, **내 목소리를 실제로 녹음해 다시 들어 보는** 설치형 웹앱입니다.
빌드 도구 없이 동작하는 순수 정적 사이트이며, GitHub Pages에 그대로 올려 쓸 수 있습니다.

## 이 저장소의 다른 프로젝트

| 경로 | 프로젝트 | 주소 |
| --- | --- | --- |
| [`citation-lens/`](citation-lens/) | **Citation Lens** — GenRank.com 데이터로 질문별 AI 답변의 인용 출처를 해부하는 웹 앱 (GenRank.com 공모전 개발 트랙 출품작, Node 서버 포함) | 정적 체험판: <https://wonjin990101-afk.github.io/won.jin/citation-lens/> |
| [`calculator/`](calculator/) | 자취 가전·꿀템 본전 계산기 | <https://wonjin990101-afk.github.io/won.jin/calculator/> |
| [`sjpt-guide/`](sjpt-guide/) | SJPT 실전 가이드 & 2027 시험 정보 | <https://wonjin990101-afk.github.io/won.jin/sjpt-guide/> |

## 쓰는 법 (Android Chrome)
1. 이 저장소의 Pages 주소를 Chrome으로 엽니다.
2. 홈의 **📲 앱처럼 설치해서 쓰기 → 지금 설치** 를 누르거나, Chrome 오른쪽 위 **⋮ → 홈 화면에 추가(앱 설치)** 를 고릅니다.
3. 홈 화면의 **SJPT 연습** 아이콘으로 주소창 없이 실행합니다.

## 기능
- **문제 은행 129문항**: 1부 고정 4문항 + 2~7부 무작위 출제(모의고사 26문항), 유형이 몰리지 않게 균형 추출
- **실제 마이크 녹음**: 오리엔테이션 3초 테스트(레벨미터·다시 듣기), 답변 중 자동 녹음
- **문항별 다시 듣기**: 결과 리포트에서 내 답변을 재생·저장·공유(IndexedDB에 최근 60개 보관)
- **일본어 음성인식 자막(ja-JP)**: 실시간 자막·답변 초안, 미지원/권한 거부/마이크 충돌 시 조용히 녹음만
- **시험장 감각**: 파트 안내 음성, 준비·답변 타이머(절대시간 기준), 5초 전 경고음, 화면 꺼짐 방지(wakeLock)
- **오프라인**: Service Worker가 앱과 오디오 40개를 캐시, iOS용 Range(206) 응답 지원
- **피드백 받기**: 문항·내 답변·자막을 복사하거나 공유해 롱이/제미나이에게 채점 요청
- **학습 기록**: 모범 답안·문장 쪼개기·핵심 단어, 자가 평가, 북마크, 백업/복원

## 파일 구성
```
index.html      앱 셸
app.js          시험 진행·녹음·음성인식·설치·결과 로직
style.css       디자인(라이트/다크)
questions.js    기본 문항 + 파트 정의
bank.js         확장 문제 은행(합계 129문항)
art.js art2.js  인라인 SVG 일러스트
manifest.json   PWA 매니페스트
sw.js           오프라인 캐시 + Range 응답 + 업데이트
audio/          질문·안내 mp3 40개
icon-*.png      앱 아이콘(192/512/maskable)
```

녹음 파일은 기기 브라우저 저장소에만 남고 서버로 전송되지 않습니다.
