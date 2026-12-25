/* =====================================================================
   Kiyo 3D — App (Three.js r128 PBR renderer, modes, UI, interaction)
   ===================================================================== */
(function () {
  'use strict';
  const K = window.KiyoKit, M = K.M;
  const $ = function (id) { return document.getElementById(id); };
  const state = {
    mode: 'cluster', verIndex: 3, gen: 'lvbp', cover: true, plasma: false, explode: 0, callouts: true, autoRotate: false, selected: null,
    inspect: null, inspectHood: false, gasBoxType: 'igs16'
  };

  /* ---------- part info ---------- */
  const PARTS = {
    efem: { ko: 'EFEM (Equipment Front End Module)', en: 'Atmospheric wafer-handling front-end module', role: 'FOUP에 담긴 300 mm 웨이퍼를 대기압에서 꺼내 프리알라인먼트(Aligner)한 뒤 로드락으로 넘기는 전면 반송 모듈. 내부 ATM 로봇이 로드포트와 로드락 사이를 오가며, 상부 FFU와 타공 그릴이 하향 청정 기류를 만든다. Kiyo~F는 3 로드포트, G·GX는 4 로드포트(4-wide) 구성이다.', specs: [['역할', 'FOUP ↔ 로드락 웨이퍼 반송'], ['내부', 'ATM 로봇 + 웨이퍼 Aligner + FFU'], ['로드포트', '3기(Kiyo~F) / 4기(G·GX)'], ['청정', '상부 FFU + 타공 그릴 하향 기류']], tag: 'Cluster' },
    loadport: { ko: 'Load Port (FOUP 도킹 스테이션)', en: 'FOUP load port / docking stage', role: 'FOUP을 도킹해 전면 도어를 열고 25개 슬롯의 웨이퍼 위치를 매핑하는 스테이션. SEMI E47.1(FIMS) 도킹과 E84 병렬 통신을 지원해 반송 시스템과 웨이퍼 투입 상태를 주고받는다.', specs: [['수량', '3기(Kiyo~F) / 4기(G·GX)'], ['기능', 'FOUP 도킹 · 도어 오픈 · 슬롯 매핑'], ['통신', 'SEMI E47.1(FIMS) / E84'], ['표시', '투입 상태 LED']], tag: 'EFEM' },
    foup: { ko: 'FOUP (300 mm 웨이퍼 캐리어)', en: 'Front Opening Unified Pod — 25 wafers', role: '300 mm 웨이퍼 25매(1 Lot)를 밀폐 상태로 반송하는 폴리카보네이트 캐리어. 전면 도어가 열리면 웨이퍼가 로드포트를 통해 인입되며, 내부는 N2 퍼지로 청정·저습 상태를 유지한다.', specs: [['용량', '25매 = 1 Lot'], ['웨이퍼', '300 mm'], ['재질', '폴리카보네이트'], ['퍼지', 'N2 purge port']], tag: 'EFEM' },
    gui: { ko: '오퍼레이터 HMI 콘솔 (터치스크린 · 키보드)', en: 'Operator HMI console', role: '레시피 선택, 장비 상태, 알람을 확인하고 조작하는 오퍼레이터용 HMI 콘솔. 컬러 터치스크린과 키보드로 조작하며 EFEM 좌측 콘솔 암에 장착된다.', specs: [['화면', '컬러 터치 HMI'], ['입력', '터치 + 키보드'], ['위치', 'EFEM 좌측 콘솔 암']], tag: 'Control' },
    emo: { ko: 'EMO (비상정지)', en: 'Emergency Off — red mushroom button', role: '비상 시 RF 전원과 구동 전원을 즉시 차단하는 안전 스위치. 노란 하우징의 빨간 머시룸 버튼을 누르면 잠기고, 비틀어서 해제(push-lock)하며 세이프티 릴레이 회로에 연결된다.', specs: [['형식', 'Push-lock 머시룸 버튼'], ['위치', 'EFEM 좌측 상단'], ['회로', 'Safety relay']], tag: 'Safety' },
    loadlock: { ko: 'Load Lock A / B', en: 'Vacuum load-lock chambers ×2', role: '대기압 EFEM과 진공 VTM 사이에서 웨이퍼를 중계하는 진공 버퍼 챔버 2기(LL-A/LL-B). 교대로 운용해 VTM을 대기로 열지 않고 웨이퍼를 넣고 빼며, EFEM 쪽 슬릿 밸브와 VTM 쪽 게이트 밸브로 진공을 유지한다. 상부에는 리드 플레이트·뷰포트·N2 벤트 밸브가 있다.', specs: [['수량', '2기 (LL-A / LL-B)'], ['기능', '대기압 ↔ 진공 웨이퍼 중계·버퍼링'], ['밸브', '슬릿 밸브 + 게이트 밸브'], ['상부', '리드 플레이트 · 뷰포트 · N2 벤트']], tag: 'Cluster' },
    vtm: { ko: 'VTM (Vacuum Transfer Module)', en: 'Vacuum transfer chamber with central robot', role: '진공 상태에서 웨이퍼를 로드락과 PM(공정 챔버) 사이로 이송하는 클러스터의 중심 챔버. 내부 듀얼 엔드이펙터 진공 로봇이 각 면의 게이트 밸브를 통해 웨이퍼를 주고받으며, LL 2면에 PM 4면(4-PM) 또는 6면(G·GX)이 붙는다.', specs: [['형상', '금속 다면체 진공 챔버'], ['로봇', '중앙 듀얼 엔드이펙터 진공 로봇'], ['포트', 'LL 2면 + PM 4면(4-PM) / 6면(G·GX)'], ['압력', '고진공 (10⁻⁶ Torr 급)'], ['상부', '원형 로봇 리드 · 뷰포트 · N2 퍼지']], tag: 'Cluster' },
    acRack: { ko: 'AC Rack (배전·제어 캐비닛)', en: 'AC distribution & control rack', role: 'EFEM 운영자 좌측 옆면에 직결되는 배전·제어 캐비닛. 메인 차단기와 CB 서브 차단기, 상태 LED, 콘솔 트레이를 수납하고 상부 케이블 컨디트를 통해 클러스터 각부에 AC 전원과 제어 신호를 공급한다.', specs: [['위치', 'EFEM 운영자 좌측 옆면'], ['전면', '메인 차단기 + CB 서브패널 + 상태 LED'], ['상판', '콘솔 트레이 · 통풍 그릴'], ['연결', 'EFEM 직결 + 상부 케이블 컨디트']], tag: 'Cluster' },
    cb: { ko: 'CB (3-Stack Chamber)', en: 'Kiyo process chamber 3-tier cover stack', role: 'TCP 식각 챔버 상부의 3단 적층 구조. 1단 TCP Match(소스 RF 정합), 2단 TCP Coil Box(TCP 코일·Bias Match·CDA 히터), 3단 하부 CB 커버(진공 포트·압력계·EMO) 순으로 쌓인다. 좌측에 배선·진공 플랜지가 모이고, 우측에는 승강용 리프트 레일과 함께 Lam 853-002336-002 REV. B AC Enclosure(베이지 도어·명판 1002685-0212), CM2 압력계, 센서 하우징, SSR 파워 박스, R1 스크러버 배기 덕트, 하부 하네스·배관 베이가 붙는다. 우측 설비는 종류별 개별 부품(AC Enclosure · SSR 파워 박스 · 인터록 PCB · 공압 어큐뮬레이터 · 센서 하우징 · R1 스크러버 배기 · 우측 하네스)으로 나눠 설명한다. 최상단 TCP Match 위에는 0.14 m 띄운 지지 프레임 위에 GAS BOX가 장착된다 — 기본 16라인 IGS(571-033051-003 · IGS Block · 2×8 뱅크)이고, CB 모드에서 Jetstream All-in-1(571-065780-703 · 16+SHB+TG 18채널) 또는 CDSO IGS(853-046893-003 · 17라인) 타입으로 바꿔 볼 수 있다. 16개 가스 라인을 제어하고, 하단 피드 튜브 2가닥이 열린 지지 프레임 틈을 지나 TCP Match 상단 리드 피팅으로 내려가 챔버 Center/Edge 인젝터로 공급한다. 바로 아래에 TGV·TMP·포라인과 GEN 커버가 매달린다.', specs: [['구성', 'GAS BOX → TCP Match → TCP Coil Box → CB 하부 커버'], ['1단', 'TCP Match (13.56 MHz 소스 RF 정합)'], ['상부', 'GAS BOX (16-Line IGS 기본 · Jetstream All-in-1 · CDSO IGS 타입 선택) — 리드 위 0.14 m 지지 프레임 장착 → 하단 피드 튜브 2가닥 → 챔버 인젝터'], ['2단', 'TCP 코일 + Bias Match + CDA 히터 ×2'], ['3단', 'CB 하부 커버 · 진공 포트 · 압력계 · EMO'], ['우측 배전', 'Lam 853-002336-002 REV. B AC Enclosure · AC ENCL 1002685-0212'], ['우측 설비', '전원·제어(AC Enclosure · SSR 파워 박스 · 인터록 PCB) / 기구·공압(리프트 레일 · 공압 어큐뮬레이터) / 계측(CM2 · 센서 하우징) / 배기(R1 덕트) / 배선(우측 하네스)'], ['우측 계측', 'CM2 MKS Baratron E27H 10 Torr · 45°C 가열'], ['하부', 'VAT TGV · Edwards TMP · 히터 재킷 포라인']], tag: 'CB' },
    tcpMatch: { ko: 'TCP Match', en: 'TCP source RF matching network', role: 'TCP 소스 RF(13.56 MHz) 제너레이터와 TCP 코일 사이의 임피던스를 자동 정합해 반사 전력을 최소화하는 최상단 매처. 1단 베이에 수납되며 냉각 팬, 리프팅 클램프, 배기 덕트를 갖추고, 상면에는 0.14 m 띄운 지지 프레임 위에 GAS BOX(기본 16-Line IGS 571-033051-003, CB 모드에서 Jetstream All-in-1 · CDSO IGS 타입 선택)가 장착되고, 하단 피드 튜브 2가닥이 열린 틈을 지나 상단 리드 벌크헤드 피팅으로 들어온다.', specs: [['기능', 'TCP 소스 RF 자동 임피던스 정합'], ['주파수', '13.56 MHz'], ['위치', 'CB 3단 스택 최상단 (1단)'], ['부속', '쿨링 팬 · 리프팅 클램프 · 배기구'], ['상면', 'GAS BOX를 리드 위 0.14 m 지지 프레임에 장착 (16-Line IGS / Jetstream All-in-1 / CDSO IGS — 타입 선택) · 피드 튜브 2가닥 → 리드 벌크헤드 피팅']], tag: 'CB' },
    biasMatch: { ko: 'Bias Match (Lam 832-038915-101)', en: 'Bias RF matching network', role: 'TCP Coil Box(2단) 전면 베이에 내장된 바이어스 RF 매처. ESC(하부 전극)로 공급되는 RF 전기의 흐름을 자동 정합해 이온이 웨이퍼에 부딪히는 힘을 일정하게 조절한다. 도어를 열면 은색 서랍 안의 진공 가변 커패시터(VVC) 2개, 황동 스파이럴 인덕터, 흰 세라믹 구동 샤프트 2개, 녹색 Lam 제어 PCB가 드러난다.', specs: [['파트 번호', 'Lam 832-038915-101'], ['기능', '바이어스 RF 자동 정합'], ['주요 소자', '진공 가변 커패시터(VVC) ×2 · 황동 인덕터'], ['구동', '제어 PCB + 세라믹 샤프트 ×2 + 커플링'], ['냉각', '수냉 IN/OUT 튜브'], ['위치', 'TCP Coil Box(2단) 전면 베이']], tag: 'CB' },
    heaters: { ko: 'CDA 히터 (내장형)', en: 'Built-in CDA heater with hinged cover', role: '청정 건조 공기(CDA)를 가열해 퍼지·공압 계통으로 보내는 인라인 히터. TCP Coil Box 좌·우 옆면의 ∪자형 판금 커버 안에 핀 알루미늄 히터 블록과 Watlow Firerod 카트리지 히터(Lam 853-131420-701, 208 V 1100 W), CDA 가스 포트·튜브, 세라믹 터미널·열전대가 내장되어 있으며, 가열된 CDA로 온도 유지와 부산물 응축 방지를 돕는다. 208 V 3상 전원은 우측 SSR 파워 박스에서 공급한다.', specs: [['기능', 'CDA 가열 공급 (온도 유지·응축 방지)'], ['구성', '핀 알루미늄 히터 블록 + 카트리지 히터 + ∪자형 커버'], ['부품', 'Lam 853-131420-701 / Watlow Firerod 2045-6115 (208 V 1100 W)'], ['내부', '핀 블록 · 카트리지 단자 · CDA 가스 피팅 · TC/써모스탯'], ['전원', '우측 SSR 파워 박스 (208 V 3~)'], ['위치', 'TCP Coil Box(2단) 좌·우 옆면']], tag: 'CB' },
    genCover: { ko: 'GEN Cover (제너레이터 커버)', en: 'Bias RF generator bay cover', role: 'CB 하부의 바이어스 RF 제너레이터(LVBP/HVBP)와 전원·제어 부품을 감싸는 탈착식 판금 커버. 전면 통풍 컷아웃과 내부 팬으로 발열을 식히고 캐스터·레벨링 풋으로 이동·고정한다. 세대별로 카트(Apex 1513 1대)부터 풀폭 랙(G·GX 듀얼 랙)까지 형상이 다르다. 카트형(GEN wheeled)은 데크 아래에 TMP 컨트롤러가 함께 수납된다.', specs: [['역할', 'Bias RF 제너레이터 수납·보호·냉각'], ['내부', 'LVBP(Apex 1513) / HVBP(Paramount 3013) · 데크 하부 TMP 컨트롤러'], ['형식', '세대별 카트·섀시·랙 커버'], ['이동', '캐스터 + 레벨링 풋']], tag: 'GEN' },
    lvbp: { ko: 'GEN · LVBP (Low Power Bias RF Generator)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014', role: 'ESC로 저출력 바이어스 RF를 공급하는 RF 제너레이터(1.5 kW · 13.56 MHz · 208 V 3상, AE Apex 1513 / Lam P/N 660-032596-014). 전면 LCD·상태 LED·차단기·AC 입력·N형 RF 출력·D-Sub/CEX·수냉 피팅이 있고, RF 동축과 냉각 호스가 CB 하부 프레임으로 이어진다.', specs: [['모델', 'Advanced Energy Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['냉각', '수냉 IN/OUT 퀵디스커넥트'], ['커넥터', 'N형 RF OUT · D-Sub 25/9 · CEX · AC 4핀']], tag: 'GEN' },
    hvbp: { ko: 'GEN · HVBP (High Power Bias RF Generator)', en: 'Advanced Energy Paramount 3013 / Lam 660-078399-105', role: 'ESC로 고전력 바이어스 RF를 공급하는 RF 제너레이터(3 kW · 13.56 MHz · 208 V 3상, AE Paramount 3013 / Lam P/N 660-078399-105). 실버 루버 전면 패널과 LCD·상태 LED·서비스 포트를 갖추고, 상단 커넥터 데크에 AC 입력·RF 출력·수냉·CEX/DIP 스위치가 모여 있다.', specs: [['모델', 'Advanced Energy Paramount 3013'], ['Lam P/N', '660-078399-105'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['커넥터', 'N형 RF OUT · AC 4핀 · D-Sub 25/9 · CEX ×4 · DIP ×8']], tag: 'GEN' },
    liftRail: { ko: '수직 리프트 레일', en: 'Vertical lift rail / cover lift mechanism', role: 'CB 우측 앞 모서리에 붙은 승강 장치. 무거운 상부 커버·챔버 어셈블리를 가이드 채널과 마스트를 따라 수직으로 올리고 내려 정비 접근을 돕는다. 가이드 채널(2열 홈), 폴리시드 사각 마스트(상단 2.91 m), 후방 스테인리스 튜브, 구동박스·롤러 실린더, 슬라이드 캐리지, 흰 타공 하부 컬럼으로 구성된다. 인터록 PCB · 공압 어큐뮬레이터/매니폴드 · AC Enclosure는 각각 별도 부품으로 분리해 설명한다.', specs: [['기능', '상부 커버/어셈블리 승강 (정비용)'], ['구성', '가이드 채널 · 폴리시드 사각 마스트 · 구동박스/롤러 · 스테인리스 튜브 · 캐리지 · 흰 타공 하부 컬럼'], ['구동', '구동박스(고정밀 y 2.06) + 세로 폴리시드 롤러 실린더 + 케이블'], ['별도 부품', '인터록 PCB · 공압 어큐뮬레이터 · AC Enclosure · 센서 하우징'], ['위치', 'CB 우측 앞 모서리 (z +0.30~0.72)']], tag: 'CB' },
    tcpCoil: { ko: 'TCP 코일 (동심 이중 코일)', en: 'Transformer Coupled Plasma (TCP) source coil', role: '유전체 윈도우 위에서 13.56 MHz RF를 유도 결합해 고밀도 플라즈마를 만드는 Lam TCP(Transformer Coupled Plasma) 소스 코일. 안쪽·바깥쪽 동심 구리 코일의 전류비를 조절해 웨이퍼 중심부와 가장자리 플라즈마 균일도를 독립적으로 튜닝한다.', specs: [['방식', 'TCP 유도 결합 플라즈마'], ['주파수', '13.56 MHz'], ['구조', '내측 + 외측 동심 코일 (구리)'], ['역할', '고밀도 플라즈마 생성 · 방사형 균일도 튜닝']], tag: 'Chamber' },
    window: { ko: '유전체 윈도우', en: 'Dielectric window', role: 'TCP 코일이 있는 대기측과 진공 챔버를 분리하는 고순도 유전체 창(Al₂O₃ 또는 쿼츠). RF 전력의 자기장은 플라즈마로 통과시키고 챔버 진공은 유지하며, 온도 제어로 부산물 증착과 파티클을 억제한다.', specs: [['재질', 'Al₂O₃ (알루미나) / Quartz'], ['역할', 'RF 투과 + 진공 경계'], ['냉각', '온도 제어 (히터/냉각)'], ['위치', 'TCP 코일 하부']], tag: 'Chamber' },
    injector: { ko: '가스 인젝터 (Center + Edge)', en: 'Multi-zone gas injector', role: '공정 가스를 챔버로 균일하게 공급하는 다구역 인젝터. 중앙 노즐(Center)과 가장자리 링(Edge)의 MFC 유량을 독립 제어해 반경 방향 가스 분포를 보정한다. Cl₂, HBr, SF₆, CF₄, O₂, Ar 등 도체 식각 가스를 공급한다.', specs: [['구역', 'Center / Edge 독립 제어'], ['가스', 'Cl₂ · HBr · SF₆ · CF₄ · O₂ · Ar 등'], ['유량 제어', 'MFC (sccm)'], ['재질', '세라믹 / 스테인리스']], tag: 'Chamber' },
    plasma: { ko: '플라즈마 (TCP 유도 결합)', en: 'High-density inductively coupled plasma', role: 'TCP 코일의 유도 결합 RF로 형성되는 고밀도 플라즈마. 이온과 라디칼이 웨이퍼 표면 막을 선택적으로 식각하며, 바이어스 RF가 이온 입사 에너지를 따로 조절해 이방성 식각 프로파일을 만든다.', specs: [['방전', 'TCP 유도 결합 고밀도 플라즈마'], ['압력', 'mTorr 급 저압'], ['발광', '토로이달 글로우'], ['역할', '이온·라디칼 생성 → 선택적 식각']], tag: 'Chamber' },
    esc: { ko: 'ESC (정전 척)', en: 'Electrostatic chuck (multi-zone)', role: '정전력으로 웨이퍼를 고정하는 세라믹 정전 척. 구역별 히터/냉각 제어와 후면 He 가스 열전도로 웨이퍼 온도를 정밀하게 맞추며, 바이어스 RF가 인가되는 하부 전극 역할도 한다. Lam은 대칭 챔버와 함께 업계 최고 수준의 ESC를 Kiyo 핵심 기술로 꼽는다.', specs: [['기능', '정전 척킹 · 구역별 온도 제어'], ['존', '4-zone 동심 히터 (모델 기준)'], ['척킹', '정전 척 (Johnsen-Rahbek 형)'], ['냉각', '후면 He 가스 열전도 + 구역별 냉각'], ['전기', '바이어스 RF 인가 (하부 전극)']], tag: 'Chamber' },
    wafer: { ko: '300 mm 실리콘 웨이퍼', en: '300 mm silicon wafer', role: '식각 공정으로 무늬를 새기는 300 mm 실리콘 웨이퍼(두께 775 µm). ESC에 정전 척킹되어 플라즈마에 노출되고, 공정 전후에는 Lift Pin으로 승하강해 진공 로봇 블레이드와 주고받는다.', specs: [['크기', '300 mm (Ø)'], ['두께', '775 µm'], ['정렬', '노치(Notch) 기준'], ['반송', '진공 로봇 + Lift Pin ×3']], tag: 'Chamber' },
    edgering: { ko: '에지링 (포커스 링)', en: 'Focus / edge ring', role: '웨이퍼 외곽을 둘러싸는 소모성 포커스 링. 가장자리에서 플라즈마 시스를 평탄하게 유지해 이온을 수직으로 입사시키고 에지 다이 수율을 높인다. Lam의 Corvus™ 플라즈마 시스 튜닝 기술이 이 영역의 시스 제어를 통해 에지 수율을 극대화한다.', specs: [['역할', '에지 시스 평탄화 · 이온 입사 방향 제어'], ['재질', '단결정 Si / 쿼츠 등'], ['관리', '소모품 — 두께·마모 주기 관리'], ['관련 기술', 'Lam Corvus™ plasma sheath tuning']], tag: 'Chamber' },
    lifpin: { ko: 'Lift Pin ×3', en: 'Wafer lift pins', role: '웨이퍼를 ESC에서 들어 올려 진공 로봇 블레이드와 주고받게 하는 세라믹 리프트 핀 3개. 공정 중에는 ESC 아래로 내려가고 반송 시에만 약 10~15 mm 상승한다.', specs: [['수량', '3개'], ['재질', '세라믹'], ['승강', '약 10 ~ 15 mm'], ['역할', '웨이퍼 승하강 (로봇 이송)']], tag: 'Chamber' },
    apc: { ko: 'APC 밸브 (TGV · 펜듈럼 스로틀 게이트 밸브)', en: 'Automatic pressure control — pendulum throttle gate valve', role: '챔버 출구와 TMP 입구 사이에 직결된 자동 압력 제어(스로틀) 밸브. 펜듈럼 원판의 개도를 0~100% 조절해 배기 컨덕턴스를 바꾸고 챔버 압력을 공정 설정값에 맞춘다. 모델은 VAT Series 65.3(65340-JHUH) 펜듈럼 TGV로 상·하 ISO-F 플랜지와 공압 실링 구조를 가지며, TGV 옆(+X)에는 VAT 65.3 CAD 기준의 다이아몬드형 드라이브 + 일체형 압력 컨트롤러 스텝퍼 액추에이터(ACT)가 붙어 원판을 구동한다.', specs: [['형식', 'VAT Series 65.3 (65340-JHUH) 펜듈럼 스로틀·아이솔레이션 (TGV)'], ['기능', '챔버 압력 자동 제어 (개도 0~100 %)'], ['액추에이터 (ACT)', 'TGV 옆(+X) VAT 65.3 CAD 기반 · 드라이브 110×160.5 mm + 일체형 컨트롤러 107×140×94.5 mm'], ['구동', '스텝퍼 모터(ACT) + 엔코더 · 공압 실링'], ['연결', 'ISO-F 플랜지 (챔버 ↔ TMP)']], tag: 'Chamber' },
    tmp: { ko: 'TMP (터보분자펌프)', en: 'Edwards STP-iXA3306C magnetically levitated turbomolecular pump', role: '챔버 하부 APC에 직결된 마그네틱 베어링 터보분자펌프 Edwards STP-iXA3306C. 5축 자기베어링으로 27,700 rpm 회전하며 N₂ 기준 3,200 L/s로 챔버를 고진공(10⁻⁷ Pa 급)까지 배기한다. 워터쿨링과 KF40 배기 포트로 히터 재킷 포라인에 연결된다. TMP 컨트롤러는 펌프 하단이 아니라 GEN 카트 하부에 수납된다.', specs: [['모델', 'Edwards STP-iXA3306C'], ['방식', '마그네틱 베어링 TMP (5축)'], ['배기속도', '3,200 L/s (N₂)'], ['회전수', '27,700 rpm'], ['냉각', '워터쿨링'], ['궁극압', '10⁻⁷ Pa 급'], ['컨트롤러', 'GEN 카트 하부 수납']], tag: 'Chamber' },
    chamber: { ko: '프로세스 챔버 바디', en: 'Process chamber body', role: 'TCP 소스와 ESC가 만나 플라즈마 식각이 일어나는 진공 챔버. 양극산화 알루미늄 바디에 Y₂O₃ 세라믹 라이너를 적용했고, 내벽을 가열해 부산물 증착과 파티클을 억제한다. Lam Kiyo는 대칭형 챔버 설계와 독립 공정 튜닝으로 웨이퍼 전면 균일도와 반복성을 확보한다.', specs: [['재질', '양극산화 Al + Y₂O₃ 라이너'], ['구조', '대칭형 챔버 설계'], ['압력', 'mTorr 급 저압 플라즈마'], ['온도', '내벽 가열 (부산물 억제)'], ['연결', 'APC/TGV → TMP · 슬릿/게이트 밸브']], tag: 'Chamber' },
    pipe: { ko: '보온 배관 (히터 재킷 포라인)', en: 'Thermal-insulated / heated process line', role: '챔버 하부에서 TMP 배기 포트로 이어지는 보온 배관. 실리콘 폼 단열과 히터 재킷으로 배관을 데워 두어, 식각 부산물이 식으면서 내벽에 응축·증착되는 것을 막는다.', specs: [['기능', '배기 배관 보온·가열 (응축 방지)'], ['구성', '실리콘 폼 랩 + 히터 재킷'], ['연결', '챔버 하부 ↔ TMP KF40 배기 포트']], tag: 'CB' },
    turbopump: { ko: '진공 펌핑 스택 (TGV + TMP + 포라인)', en: 'Vacuum pumping stack — VAT TGV, Edwards TMP, foreline, roughing bypass', role: 'CB 하부 오픈 프레임에 수직으로 매달린 진공 펌핑 스택. 위에서부터 VAT 펜듈럼 TGV(스로틀·아이솔레이션) → Edwards STP-iXA3306C TMP(5축 마그네틱 베어링 · 27,700 rpm · 3,200 L/s N₂) → TMP 후면(-Z) KF40 배기 포트 → 테라코타 히터 재킷 포라인 순이며, 챔버 러핑 포트에서 공압 러핑 밸브(ROUGHING VLV) 바이패스가 합류한다. 포라인에는 VAT 스타일 격리 게이트 밸브, EXHAUST 매니폴드 티, KF10 N2 퍼지 밸브, CM3 임펄스 라인이 붙는다. 포라인 밸브 3종(격리 게이트 밸브·러핑 밸브·N2 퍼지 밸브)은 별도 포라인 밸브 부품에서 자세히 설명한다.', specs: [['구성', 'VAT TGV → Edwards STP-iXA3306C TMP → 후면(-Z) KF40 배기 포트 → 벨로우즈 → MKS 히터 재킷 포라인 → 격리 GV → EXHAUST 매니폴드 티 → 후면 레일 드롭'], ['TGV', 'VAT Series 65.3 (65340-JHUH) 펜듈럼 스로틀·아이솔레이션 (TMP 위 직결)'], ['TMP', 'Edwards STP-iXA3306C · 5축 마그네틱 베어링 · 3,200 L/s (N₂) · 27,700 rpm · 10⁻⁷ Pa 급'], ['격리 게이트 밸브', 'VAT 스타일 공압 · 104×98×112 mm · 상부 실린더 Ø88×112 mm + 노란 위치 표시기 + 2코일 솔레노이드'], ['러핑 밸브', '공압 앵글 밸브 ROUGHING VLV · 98×84×92 mm · 전면 실린더 Ø100×112 mm + OPEN-CLOSE 표시기'], ['퍼지', 'KF10 N2 퍼지 밸브(50×62×44 mm) + 스테인리스 퍼지 라인'], ['매니폴드 티', 'SS 3방향 블록 · EXHAUST 명판 · 바닥 드롭 플랜지로 서브팹 러핑 펌프 연결'], ['TMP 컨트롤러', 'GEN 카트 하부 수납 · 전면 tmpPanel 커넥터 패널'], ['공압 공급', 'CDA · 상부 프레임(천장)에서 공급']], tag: 'CB' },
    forelineValves: { ko: '포라인 밸브 (Foreline Valves)', en: 'Foreline isolation gate valve · pneumatic roughing valve · N2 purge valve', role: '챔버 배기 라인(포라인)에 달린 밸브 3종. ① 포라인 격리 게이트 밸브(VAT 스타일 공압): TMP 후면(-Z) KF40 포트에서 내려온 MKS 히터 재킷 배관과 EXHAUST 매니폴드 티 사이에 수평으로 붙어 TMP와 후단 러핑 펌프를 차단한다. 알루미늄 바디(104×98×112 mm) 양쪽에 볼트 플랜지, 상부에 대형 공압 실린더 액추에이터(Ø88×112 mm)·4개 타이로드·노란 위치 표시기, +Z 옆면에 2코일 솔레노이드 매니폴드와 파란 에어 튜브(상부 프레임의 CDA 공급)가 있다. ② 러핑 밸브(ROUGHING VLV, 공압 앵글 밸브): 챔버 러핑 포트에서 내려오는 테라코타 히터 재킷 우회관(y 0.474~0.574)에 달려 초기 감압·러핑 시 가스를 매니폴드 티로 보낸다. 다크 알루미늄 바디 98×84×92 mm, 전면(+Z) 실버 공압 실린더(Ø100×112 mm)와 OPEN-CLOSE 표시기, 솔레노이드·파란 에어 튜브, 노란 ROUGHING VLV 라벨(전면·+X 면)이 있다. ③ N2 퍼지 밸브: TMP 좌하단 KF10 포트(y 0.470)에서 나오는 가는 스테인리스 라인에 붙은 소형 솔레노이드 밸브(50×62×44 mm)로, 수동 노브·N2 PURGE 라벨이 있고 퍼지 N2를 TMP로 보낸다.', specs: [['격리 게이트 밸브', 'VAT 스타일 공압 · 바디 104×98×112 mm · 좌우 볼트 플랜지'], ['격리 GV 구동', '상부 공압 실린더(Ø88×112 mm) + 타이로드 4개 + 노란 위치 표시기'],       ['격리 GV 솔레노이드', '2코일 매니폴드 + 파란 에어 튜브 (공급: CDA · 상부 프레임 천장)'], ['격리 GV 위치', 'TMP 후면(-Z) KF40 포트 → 벨로우즈 → MKS 히터 재킷 → 수평 포라인(y 0.150) → 격리 GV → EXHAUST 매니폴드 티(후면 레일 z -0.450)'], ['러핑 밸브', '공압 앵글 밸브 ROUGHING VLV · 바디 98×84×92 mm'], ['러핑 밸브 구동', '전면(+Z) 실버 공압 실린더 Ø100×112 mm + OPEN-CLOSE 표시기'], ['러핑 밸브 위치', '챔버 러핑 포트(CB 천장) → 히터 재킷 우회관 → 밸브(y 0.474~0.574) → 매니폴드 티 +X'], ['N2 퍼지 밸브', 'TMP 좌하단 KF10 포트(y 0.470) · 소형 솔레노이드 밸브 50×62×44 mm · 수동 노브 + N2 PURGE 라벨'], ['EXHAUST 매니폴드 티', 'SS 3방향 블록(메인·러핑·드롭) · EXHAUST 명판 · 후면 흰색 레일 위 드롭 플랜지(8볼트)']], tag: 'CB' },
    manometers: { ko: 'CM1 · CM2 · CM3 (가열 용량성 압력계)', en: 'MKS Baratron E27H heated capacitance manometers', role: '챔버와 포라인 압력을 재는 MKS Baratron E27H 가열식 용량성 압력계 3기. CM1(1 Torr)은 좌측 챔버, CM2(10 Torr)는 우측 챔버, CM3(1000 Torr)는 하부 포라인을 담당한다. 각 측정점의 격리 밸브로 센서를 분리·교정할 수 있고 45°C 가열로 부산물 응축을 막는다.', specs: [['모델', 'MKS Baratron E27H (가열식 CDG)'], ['CM1', '좌측 챔버 · 1 Torr (저압 공정 제어)'], ['CM2', '우측 챔버 · 10 Torr (중간 범위)'], ['CM3', '하부 포라인 · 1000 Torr (대기압·러핑 확인)'], ['가열', '45 °C (응축 방지)'], ['연결', '15핀 D-Sub · 격리 밸브']], tag: 'CB' },
    /* ---------- v46: right-side equipment split by type (전원·제어 / 기구·공압 / 계측 / 배기 / 배선) ---------- */
    acEnclosure: { ko: 'AC Enclosure (Lam 853-002336-002 REV. B)', en: 'AC enclosure door on the right lower lift-column switch box', role: '우측 리프트 컬럼 상단 스위치박스에 장착된 Lam AC 엔클로저 도어. 리셀러 실물 사진(tesequip "LAM 2300 KIY03X AC Enclosure") 기준으로 크림/베이지 도장 도어, 중앙 수평 리세스 seam 밴드(어두운 슬롯 + 하단 브라이트 립), 상부 KIYO3X 스텐실, 실버 명판 "853-002336-002 REV. B AC ENCL 1002685-0212", 좌하단 원형 커넥터 포트 2개(하단으로 케이블 드롭), 우하단 1/4-turn 래치, +Z 힌지 블록 2개, 모서리 나사 4개로 구성된다.', specs: [['파트 번호', 'Lam 853-002336-002 REV. B'], ['명판', '853-002336-002 REV. B · AC ENCL · 1002685-0212'], ['마킹', 'KIYO3X 스텐실'], ['도어', '베이지 도장 · 수평 리세스 seam · 1/4-turn 래치 · 힌지 ×2 · 모서리 나사 ×4'], ['포트', '원형 커넥터 ×2 + 하단 케이블 드롭'], ['위치', '우측 리프트 컬럼 상단 스위치박스 (+X 면)']], tag: 'CB' },
    powerBox: { ko: 'CDA 히터 SSR 파워 박스', en: 'Solid-state relay power box for the CDA heaters (208 V 3-phase)', role: 'TCP Coil Box 좌·우 CDA 히터에 208 V 3상 전원을 스위칭·보호하는 티어-3 우측 벽면 파워 박스. 상단 옐로 헤더 "SSR BREAKER · 208V 3~", "CDA HEATER POWER" 태그, 후면 방열핀 6매 히트싱크 + SSR 모듈, 전면 3극 MAIN 브레이커(파란 토글 3개 + 동시 결선 바), 하단 글랜드 2개에서 유연 전선관이 하부 우측 서비스 베이로 내려간다.', specs: [['헤더', 'SSR BREAKER · 208V 3~ · CDA HEATER POWER'], ['구성', 'SSR 히트싱크(핀 6매) + SSR 모듈 + 3극 MAIN 브레이커'], ['전원', '208 V 3상'], ['하부', '케이블 글랜드 ×2 + 유연 전선관 → 하부 우측 서비스 베이'], ['위치', '티어-3 우측 벽 · CM2 아래 (y ≈ 1.075)']], tag: 'CB' },
    interlockPcb: { ko: '인터록 PCB (리프트 안전 제어 보드)', en: 'Lift-safety interlock PCB on the right lift-rail backplate spine', role: '리프트 레일 백플레이트 스파인 상부(z 0.10~0.30, y 1.76~2.00)에 노출된 초록색 인터록 제어 보드. 브러시드 스틸 브래킷 + 알루미늄 캐리어에 실장되고, IC·릴레이·흰 멀티핀 헤더 3개·상태 LED(녹/황)·DIN 커넥터가 있으며, 하단 리드선이 어큐뮬레이터/캐리지로 내려간다. "LIFT INTERLOCK" 태그가 하단 브래킷에 붙는다.', specs: [['기능', '리프트 승강 안전 인터록 (인터록 루프 감시)'], ['구성', 'PCB + IC · 릴레이 · 멀티핀 헤더 ×3 · LED(녹/황) · DIN 커넥터'], ['장착', '스틸 브래킷 + 알루미늄 캐리어 (백플레이트 스파인)'], ['표시', '"LIFT INTERLOCK" 태그'], ['위치', '리프트 레일 뒤 스파인 상부 (y ≈ 1.875)']], tag: 'CB' },
    pneumatics: { ko: '공압 어큐뮬레이터 · 밸브 매니폴드', en: 'CDA pneumatic accumulator tank, FRL and valve manifold with mini cylinder', role: '리프트 레일 뒷면의 스테인리스 공압 어큐뮬레이터 탱크(y 1.17~1.50, 스트랩 2개), 백플레이트의 압력계(manoGauge)와 FRL 필터·레귤레이터(파란 보울 + "CDA SUPPLY" 태그), 하부 리프트 컬럼 상단의 솔레노이드 밸브 매니폴드(2코일) + 미니 공압 실린더 모듈로 구성된다. 파란/노란 CDA 튜브가 하부 하네스로 이어진다.', specs: [['탱크', '스테인리스 실린더 어큐뮬레이터 (y 1.17~1.50) + 스트랩 ×2'], ['FRL', '필터·레귤레이터(파란 보울) + 백플레이트 압력계 + "CDA SUPPLY" 태그'], ['매니폴드', '2코일 솔레노이드 밸브 매니폴드 + 미니 공압 실린더 모듈'], ['배관', '파란/노란 CDA 튜브 → 하부 하네스'], ['위치', '리프트 레일 뒷면(탱크) + 하부 컬럼 상단(매니폴드)']], tag: 'CB' },
    sensorUnit: { ko: '우측 센서 하우징 (틸트 센서 유닛)', en: 'Tilted right-side sensor housing on the aluminium shelf bracket', role: '티어-3 우측 벽 알루미늄 선반 브래킷(y ≈ 1.33) 위에 기울어(-0.24 rad) 장착된 회색 센서 하우징. 전면 알루미늄 플레이트에 쿨링 슬릿 5줄, 상·후면 원형 커넥터 홀 2개, 상태 LED(녹/황), "SENSOR UNIT" 태그, 측면 커넥터와 파란 공압 튜브가 있고, 선반은 삼각 거셋 2개와 볼트 4개로 벽에 고정된다.', specs: [['형식', '틸트 센서 하우징 (기울기 -0.24 rad)'], ['전면', '알루미늄 플레이트 · 쿨링 슬릿 ×5 · 상태 LED(녹/황)'], ['커넥터', '상·후면 원형 커넥터 홀 ×2 + 측면 커넥터 + 파란 공압 튜브'], ['선반', '알루미늄 선반 + 삼각 거셋 ×2 + 볼트 ×4'], ['위치', '티어-2/3 우측 벽 (x 0.56 · y 1.425 · z -0.15)']], tag: 'CB' },
    scrubberExhaust: { ko: 'R1 스크러버 배기 덕트', en: 'R1 scrubber exhaust — L-shaped stainless duct on the tier-1 right wall', role: 'TCP Match(티어-1) 우측 벽 전면쪽의 원형 플랜지(Ø 216 mm, 볼트 6개)에서 +X로 뻗은 스텁이 90° 구형 엘보를 거쳐 수직으로 상승하는 스테인리스 배기 덕트. 상단에 넓어진 커프(칼라)와 개구부가 있고, 관 중간에 "SCRUBBER EXHAUST" 랩 스텐실 밴드와 새들 밴드 2개, 벽면 지지 스트랩이 있다. 배기 가스를 스크러버(후처리 설비)로 보내는 라인이다.', specs: [['형식', 'L자 스테인리스 원형 덕트 (스텁 → 90° 엘보 → 수직관)'], ['플랜지', 'Ø 216 mm 원형 플랜지 + 볼트 6개'], ['관경', 'Ø 172 mm (r 0.086) · 상단 커프 Ø 208 mm'], ['마킹', '"SCRUBBER EXHAUST" 랩 스텐실 밴드 + 새들 밴드 ×2'], ['높이', '수직관 상단 ≈ 2.43 m (TCP Match 상부 돌출)'], ['위치', '티어-1 우측 벽 · z -0.005 · y 2.130']], tag: 'CB' },
    rightHarness: { ko: '우측 하네스 · 배관 서비스 베이', en: 'Right-side cable harness bundle, hoses, copper loops and valve manifold bay', role: '티어-3 우측 벽 아래에서 하부 섀시로 이어지는 우측 서비스 베이. 멀티스트랜드 하네스 번들(그레이 슬리브·블랙·흰색·적색·노랑 케이블, POWER/SENSOR/PNEUM 랩 태그), 코루게이티드 호스(회색·검정), 구리 루프, 밸브 매니폴드(블랙 솔레노이드 코일 4 + 청동 피팅), 정션박스·커넥터, 흰 케이블 타이로 구성된다. 하단 후면의 배기·포라인 계통과 상부 우측 설비를 잇는다.', specs: [['구성', '하네스 번들 + 코루게이티드 호스 ×3 + 구리 루프 ×3'], ['태그', 'POWER · SENSOR · PNEUM 랩 태그'], ['밸브 매니폴드', '솔레노이드 코일 ×4 + 청동/파란 피팅 + 보조 블록'], ['접속', '정션박스 ×2 + 커넥터 + 케이블 타이'], ['위치', '티어-3 우측 아래 ~ 하부 섀시 우측 (x ≈ 0.50~0.74 · y 0.30~1.10)']], tag: 'CB' },
    /* ---------- v49: GAS BOX — Lam 571-033051-003 16-Line IGS Gas Box (Block, GIB V2) ---------- */
    gasBox: { ko: 'GAS BOX (16-Line IGS 가스 박스)', en: 'Lam 16-Line IGS Gas Box (Block type, GIB V2) on a riser frame above the TCP Match', role: 'CB 3단 스택 최상단(TCP Match) 위에 지지 프레임으로 0.14 m 띄워 장착된 16라인 IGS 가스 박스(571-033051-003, GIB V2 · Type Block). 백색 분체도장 캐비닛의 전면 서비스 도어(우측 힌지, 열림) 안에 IGS 블록 가스 스틱 16열이 2×8 뱅크(55 mm 피치)로 나란히 있다. 각 스틱은 상단 3포트 Veriflo 블록 밸브(빨간 액추에이터) → 필터 → 압력 트랜스듀서(틸 커넥터) → STEC SEC-Z313M MFC(가스 태그·유량 표시·LED) → 하단 격리 2포트 밸브(파란 액추에이터) → 드롭 튜브 → 뱅크 콜렉터 매니폴드(알루미늄 블록 ×2) 순으로 내려간다. 상단 후면에 설비 공급 가스 스텁 16개(컬러 유니언 너트, Line 01~16), 상단에 TOP 배기 칼라가 있고, 도어 안쪽에는 가스 라인 도면·제어 PCB·솔레노이드 뱅크 2개(내부 우측 벽에 1개 더)가 붙는다. 캐비닛은 TCP Match 리드에 직접 붙어 있지 않고 사각관 포스트 4개·크래들 채널·측면 X 브레이스로 이뤄진 오픈 스틸 지지 프레임 위에 0.14 m 띄워져 있어, 그 틈으로 리드 상면과 리프팅 클램프가 드러나 보인다. 하단 콜렉터에서 나온 피드 튜브 2가닥은 캐비닛 바닥 글랜드를 지나 이 열린 틈으로 내려가 TCP Match 상단 리드의 황동 벌크헤드 피팅에 연결되고 챔버 Center/Edge 인젝터로 이어진다. 도어 바깥면에는 Lam 로고, "GIB · 16-LINE IGS GAS BOX", P/N 명판, 바코드 라벨, 노란 CAUTION/INTERLOCKED 스티커가 붙는다.', specs: [['모델', 'Lam 571-033051-003 · 16-Line IGS Gas Box · GIB V2 (Type: Block)'], ['위치', 'TCP Match(1단) 위 지지 프레임 장착 · x ±0.49 · y 2.45~3.05 · z -0.50~0.00 (리드 위 0.14 m 띄움, 뒤면은 1단 뒤판과 일직선)'], ['가스 라인', '16라인 = 2×8 뱅크 (55 mm 피치) — O₂·NF₃·CF₄·SF₆·HBr·CH₂F₂·SiCl₄·CHF₃·Ar·N₂·Cl₂·BCl₃ 등 (CAE 9152530 16채널 기준)'], ['스틱 구성', '3포트 블록 밸브 → 필터(WGSLNFCIL) → 압력 트랜스듀서 → MFC(STEC SEC-Z313M) → 2포트 격리 밸브'], ['매니폴드', '뱅크 콜렉터 알루미늄 블록 ×2 (8라인씩) → 하단 피드 튜브 2가닥'], ['지지 프레임', 'TCP Match 상단 리드(y 2.294)에서 0.14 m 띄운 오픈 스틸 프레임 — 사각관 포스트 4개 + 베이스 플레이트/볼트 + 캐비닛 바닥 크래들 채널 4개 + 측면 X 브레이스 (TCP Match와 캐비닛은 직접 맞닿지 않음)'], ['챔버 연결', '피드 튜브 2가닥(캐비닛 바닥 글랜드 → 열린 지지 프레임 틈 → 리드) → TCP Match 상단 리드 벌크헤드 피팅(x ±0.22, z 0.06) → Center/Edge 인젝터'], ['설비 공급', '상단 후면 공급 스텁 16개 (컬러 유니언 너트 + VCR 캡) → 각 스틱 상단 3포트 밸브'], ['배기', '상단 TOP 배기 칼라 (Ø 132 mm 파이프) + 아이볼트 ×2'], ['도어', '우측 힌지 서비스 도어(열림) — Lam 로고 · GIB 16-LINE IGS GAS BOX · P/N 명판 · 바코드 · CAUTION/INTERLOCKED · 안쪽 가스 라인 도면/PCB/솔레노이드 뱅크'], ['제어', 'GAS BOX CTRL 정션박스(우측면) + 케이블 3가닥이 지지 프레임 틈으로 내려가 리드 글랜드로 연결'], ['중량', '실물 16라인 IGS 가스 박스 84~115 kg (j316 571-033051-002/003 실측)']], tag: 'CB' }
  };

  /* ---------- v27: per-generation GEN UI (toggle labels, chips, part sheets) ---------- */
  const GEN_V = {
    kiyo: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: null },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: null },
      genName: 'LVBP — AE Apex 1513 ×1',
      parts: {
        genCover: {
          ko: 'GEN Cover (2300 Kiyo 단층 RF 카트)', en: 'Single-deck RF generator cart · 4 casters',
          role: '2300 Kiyo 초기형의 바이어스 RF 제너레이터 카트. 매끈한 흰 판금 단층 커버가 캐스터 4기 위에 올라가고 전면에 U자 손잡이·루버 흡기 그릴, 상판·옆면 타공 통풍 밴드가 있다. 커버를 들어내면 AE Apex 1513(LVBP) 1대와 RF 동축·수냉·전원 배선이 드러난다.',
          specs: [['형식', '단층 흰 판금 RF 카트 + 캐스터 ×4'], ['전면', 'U자 손잡이 · 루버 흡기 그릴 ×2'], ['통풍', '상판/옆면 타공 밴드'], ['내부', 'AE Apex 1513 (LVBP) ×1 + RF/수냉/전원 배선']]
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · 2300 Kiyo)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: '2300 Kiyo 카트에 단일로 탑재된 바이어스 RF 제너레이터. Advanced Energy Apex 1513(1.5 kW · 13.56 MHz · 208 V 3상)이며, LCD·상태 LED·차단기·AC 입력·N형 RF 출력·D-Sub/CEX·수냉 피팅이 전면 패널에 있다. RF 동축과 냉각 호스가 카트 오른쪽으로 나와 CB 하부 프레임으로 이어진다.',
          specs: [['모델', 'Advanced Energy Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['냉각', '수냉 피팅 ×2'], ['표시', 'LCD · 상태 LED · 멤브레인 키']]
        }
      }
    },
    k45: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: null },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: null },
      genName: 'LVBP — AE Apex 1513 (소형 카트)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Versys Kiyo45 좌·우 AC 타워 + 소형 RF 카트)', en: 'Twin AC/power towers + low RF cart',
          role: 'Versys Kiyo45의 하부 전원·제너레이터 구성. 좌·우에 수직 AC/배전 타워 2기가 서고, 가운데 열린 공간에 소형 바퀴형 RF 카트가 들어간다. AC 타워는 브레이커 베이·컨택터·AC DIST/POWER 명판을 갖고, RF 카트는 낮은 단층 커버와 루버 흡기 그릴·캐스터 4기로 굴러간다.',
          specs: [['구성', '좌·우 수직 AC/배전 타워 ×2 + 중앙 소형 RF 카트'], ['AC 타워', '브레이커 베이 · 컨택터 · 터미널 · AC DIST/POWER 명판'], ['RF 카트', '낮은 단층 커버 · 루버 그릴 · 캐스터 ×4'], ['내부', 'AE Apex 1513 + AC/배전 모듈']]
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo45)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo45 중앙 소형 카트에 탑재된 바이어스 RF 제너레이터. AE Apex 1513(1.5 kW · 13.56 MHz · 208 V 3상)으로 LCD·상태 LED·차단기·AC 입력·N형 RF 출력·D-Sub/CEX·수냉 피팅을 갖추고, RF 동축·냉각 호스·전원/제어 하네스가 카트 오른쪽과 AC 타워 사이로 빠져나가 CB 하부로 이어진다.',
          specs: [['모델', 'AE Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['위치', 'Kiyo45 중앙 소형 RF 카트']]
        }
      }
    },
    c: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen — HVBP', '초기형 Paramount (HVBP)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: 'HVBP' },
      genName: 'Apex 1513 / 초기형 Paramount',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo C 경사 카트 + 수직 제어 랙)', en: 'Sloped-front RF cart + vertical control rack',
          role: 'Kiyo C / CX의 하부 제너레이터 구성. 앞면이 위로 갈수록 뒤로 기우는 경사 전면 흰 판금 카트가 캐스터 4기 위에 놓이고, 오른쪽에 분리된 얇은 수직 제어 랙(XPV559)이 서서 상태 LED·차단기 열·통풍 벤트를 수납한다. 커버 안에는 AE Apex 1513(LVBP) 또는 초기형 AE Paramount(HVBP)가 들어 있다.',
          specs: [['카트', '경사 전면 흰 판금 커버 + 캐스터 ×4'], ['제어 랙', '분리형 수직 제어 랙 (XPV559) · LED/차단기 열'], ['내부', 'AE Apex 1513 (LVBP) / 초기형 AE Paramount (HVBP)'], ['위치', '하부 앞 모서리 (EMO 인접) + 우측 제어 랙']]
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo C)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo C 경사 카트 안에 들어간 바이어스 RF 제너레이터. AE Apex 1513(1.5 kW · 13.56 MHz · 208 V 3상)으로, LCD·상태 LED·차단기·AC 입력·N형 RF 출력·D-Sub/CEX·수냉 피팅이 경사 커버 안쪽에서 보인다. RF 동축·냉각 호스·전원/제어 하네스가 오른쪽으로 정돈되어 CB 하부로 이어진다.',
          specs: [['모델', 'AE Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['위치', 'Kiyo C 경사 카트 내부']]
        },
        hvbp: {
          ko: 'GEN · HVBP (초기형 AE Paramount)', en: 'Early Advanced Energy Paramount bias RF generator',
          role: 'Kiyo C 후기 / CX 구성에 쓰인 초기형 고전력 바이어스 RF 제너레이터. AE Paramount 계열로, 실버 판금 전면 패널에 가로 루버 통풍구와 Paramount 로고판, 상태 LED·서비스 D-Sub가 있다. RF 동축·수냉·전원/제어 배선이 카트 뒤쪽과 오른쪽으로 빠져나가 CB 하부로 이어진다.',
          specs: [['모델', 'Advanced Energy Paramount (초기형)'], ['출력', '13.56 MHz · 208 V 3상'], ['전면', '실버 판금 패널 · 루버 통풍구 · Paramount 로고'], ['표시', '상태 LED · 서비스 D-Sub'], ['위치', 'Kiyo C 경사 카트 내부']]
        }
      }
    },
    e: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen — HVBP', 'HVBP (Lam RF Gen)'] },
      chip: {},
      genName: 'LVBP Apex 1513 / HVBP Paramount 3013',
      parts: {}
    },
    f: {
      toggle: { lvbp: ['Bias Gen — LVBP', 'LVBP (Apex 1513)'], hvbp: ['Bias Gen — HVBP', 'HVBP (Paramount 3013)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'LVBP', hvbp: 'HVBP' },
      genName: 'Paramount 3013 / Apex 1513 (통합 섀시)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo F 통합 하부 섀시 853-038269-624)', en: 'Integrated perforated lower chassis',
          role: 'Kiyo F / FX의 통합 하부 섀시 겸 제너레이터 커버(853-038269-624). 분리형 카트 대신 챔버 하부를 받치는 대형 흰색 타공 판금 섀시가 캐스터 6기 위에 올라가며, 전면·측면·상판에 원형 타공 통풍구가 촘촘히 배치된다. 전면 원형 케이블 컷아웃·좌측 접근 창·루버 흡기 그릴이 있고, 안에 AE Paramount 3013 또는 Apex 1513과 통합 Bias Match 섀시가 들어 있다.',
          specs: [['P/N', '853-038269-624 (통합 하부 섀시/커버)'], ['형식', '대형 흰색 타공 판금 섀시 + 캐스터 ×6'], ['통풍', '전면·측면·상판 원형 타공 통풍구 + 루버 그릴'], ['내부', 'Paramount 3013 / Apex 1513 + 통합 Bias Match 섀시']]
        },
        lvbp: {
          ko: 'GEN · LVBP (AE Apex 1513 · Kiyo F)', en: 'Advanced Energy Apex 1513 / Lam 660-032596-014',
          role: 'Kiyo F 통합 하부 섀시 왼쪽 베이에 들어간 바이어스 RF 제너레이터. AE Apex 1513(1.5 kW · 13.56 MHz · 208 V 3상)으로 LCD·상태 LED·차단기·AC 입력·N형 RF 출력·D-Sub/CEX·수냉 피팅을 갖춘다. RF 동축과 냉각 호스가 오른쪽 통합 Bias Match 섀시와 CB 하부로 이어진다.',
          specs: [['모델', 'AE Apex 1513'], ['Lam P/N', '660-032596-014'], ['출력', '1.5 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['위치', 'Kiyo F 통합 하부 섀시 왼쪽 베이']]
        },
        hvbp: {
          ko: 'GEN · HVBP (AE Paramount 3013 · Kiyo F)', en: 'Advanced Energy Paramount 3013 / Lam 660-078399-105',
          role: 'Kiyo F 통합 하부 섀시 왼쪽 베이에 들어간 고전력 바이어스 RF 제너레이터. AE Paramount 3013(3 kW · 13.56 MHz · 208 V 3상)으로, 실버 루버 전면 패널·Paramount 3013 로고판·상태 LED·상단 커넥터 데크(AC 입력·수냉·N형 RF 출력·D-Sub·CEX·DIP 스위치)를 갖춘다. RF 동축과 냉각 호스가 오른쪽 통합 Bias Match 섀시와 CB 하부로 이어진다.',
          specs: [['모델', 'AE Paramount 3013'], ['Lam P/N', '660-078399-105'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상'], ['전면', '실버 루버 패널 · Paramount 3013 배지'], ['위치', 'Kiyo F 통합 하부 섀시 왼쪽 베이']]
        }
      }
    },
    gx: {
      toggle: { lvbp: ['Bias Gen 1', 'Bias Gen 1'], hvbp: ['Bias Gen 1+2', 'Bias Gen 1+2 (듀얼)'] },
      chip: { genCover: 'GEN Cover', lvbp: 'Bias Gen 1', hvbp: 'Bias Gen 2' },
      genName: 'Bias Gen 1 · Bias Gen 2 (듀얼 랙)',
      parts: {
        genCover: {
          ko: 'GEN Cover (Kiyo G·GX 풀폭 랙 섀시)', en: 'Full-width rack chassis · breaker panel',
          role: 'Kiyo G·GX의 풀폭 랙 섀시형 제너레이터부. 바퀴 카트 대신 바닥에 밀착된 다크 랙 섀시 정면에 원형 쿨링 팬 그릴 3열이 있고, 상판·좌측면에 CB11~CB15 차단기 패널과 3D 차단기 핸들·AC PWR 스위치·경고 라벨이 붙는다. 정면 도어를 열면 3U 랙 마운트 Bias Gen 1·2(Paramount 3013 계열)가 나란히 있다.',
          specs: [['형식', '바닥 밀착 풀폭 다크 랙 섀시'], ['쿨링', '정면 원형 쿨링 팬 그릴 ×3열'], ['차단기 패널', 'CB11~CB15 + 측면 CB1~CB5'], ['도어', '정면 도어 (힌지·래치)'], ['내부', '3U 랙 마운트 Bias Gen 1 · Bias Gen 2']]
        },
        lvbp: {
          ko: 'GEN · Bias Gen 1 (AE Paramount 3013 · 듀얼 랙)', en: 'Rack-mount bias RF generator 1 — Paramount 3013 class',
          role: 'Kiyo G·GX 풀폭 랙 섀시의 첫 번째 바이어스 RF 제너레이터. AE Paramount 3013 계열(3 kW · 13.56 MHz · 208 V 3상)의 3U 랙 마운트 모듈로, 루버 통풍 전면 패널·LCD·상태 LED·상단 커넥터 데크(AC 입력·수냉·N형 RF 출력·D-Sub/CEX)를 갖춘다. RF 동축과 냉각 호스가 CB 하부로 이어진다.',
          specs: [['모델', 'AE Paramount 3013 계열 랙 모듈'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상 (4핀 AC 입력)'], ['형식', '3U 랙 마운트 · 루버 전면 패널'], ['커넥터', 'N형 RF OUT · 수냉 · D-Sub/CEX']]
        },
        hvbp: {
          ko: 'GEN · Bias Gen 2 (AE Paramount 3013 · 듀얼 랙)', en: 'Rack-mount bias RF generator 2 — Paramount 3013 class',
          role: 'Kiyo G·GX 풀폭 랙 섀시의 두 번째 바이어스 RF 제너레이터. Bias Gen 1과 같은 AE Paramount 3013 계열(3 kW · 13.56 MHz · 208 V 3상) 3U 랙 마운트 모듈로, 듀얼 바이어스 구성에서 추가 RF 채널을 담당한다. 루버 전면 패널·LCD·상태 LED·상단 커넥터 데크를 갖추고 RF 동축·냉각 호스가 CB 하부로 이어진다.',
          specs: [['모델', 'AE Paramount 3013 계열 랙 모듈'], ['출력', '3 kW · 13.56 MHz'], ['전원', '208 V 3상 (4핀 AC 입력)'], ['형식', '3U 랙 마운트 · 루버 전면 패널'], ['위치', '풀폭 랙 섀시 Bias Gen 1 옆']]
        }
      }
    }
  };
  /* ---- v51: GAS BOX type variants (CB mode selector: 16-Line IGS default · Jetstream All-in-1 · CDSO IGS).
     Model geometry/labels live in KiyoCb.gasBoxTypes (cb.js GB_TYPES); this is the sheet text. ---- */
  const GASBOX_TYPES = {
    igs16: null,   // base PARTS.gasBox
    jetstream: {
      ko: 'GAS BOX (Jetstream All-in-1 가스 박스)',
      en: 'Lam Jetstream All-in-1 Gas Box (16 Lines + SHB + TG, 571-065780-703) on the riser frame above the TCP Match',
      role: 'CB 최상단 TCP Match 위 0.14 m 지지 프레임에 오는 가스 박스의 Jetstream(All-in-1) 타입. Lam 표기 "JETSTREAM GAS BOX Assy 16Lines+1SHB+1TG 571-065780-703"(-702/-704/-705/-67140C 동일 계열)로, 16개 공정 가스 라인에 SHB·TG 2채널을 더한 18채널을 2×9 뱅크(49 mm 피치)로 배치한다. 스틱 구성(3포트 블록 밸브 → 필터 → 트랜스듀서 → MFC → 2포트 격리 밸브 → 뱅크 콜렉터)과 캐비닛·지지 프레임·피드 튜브 2가닥은 16-Line IGS와 같은 외형을 유지하고, MFC 모델(LINE01~14 D219-SCT ×14, LINE15 SEC-Z719JX, LINE16·SHB·TG D517MG ×3), 도어 라벨(571-065780-703), 바코드, 메인보드 P/N(810-073479-005)이 달라진다. 공개 치수 도면이 없어 캐비닛 외형(0.98×0.60×0.50 m)·도어·지지 프레임은 16-Line IGS와 동일하다고 가정해 모델링했다.',
      specs: [
        ['모델', 'Lam Jetstream Gas Box · All-in-1 (571-065780-703 · 16Lines+1SHB+1TG)'],
        ['동일 계열 P/N', '571-065780-702 (MFC D219-SCT ×14 · SEC-Z719JX · D517MG ×3) / 571-065780-704 (실물 사진) / 571-065780-705 (매물) / 571-065780-67140C'],
        ['위치', 'TCP Match(1단) 위 지지 프레임 장착 · 16-Line IGS와 동일 엔벨로프(가정) · x ±0.49 · y 2.45~3.05 · z -0.50~0.00'],
        ['가스 채널', '18채널 = LINE01~16 + SHB + TG · 2×9 뱅크 (49 mm 피치)'],
        ['MFC', 'LINE01~14 D219-SCT ×14 · LINE15 SEC-Z719JX · LINE16/SHB/TG D517MG ×3 (33407 = -702 기준; 33408 = -703은 D219-SCT ×14 + D219-VCT 표기)'],
        ['제어 PCB', '810-135227-010 · 810-240888-002 · 가스박스 메인보드 810-073479-005 (JETSTREAM GAS BOX MB)'],
        ['지지 프레임', '16-Line IGS와 동일 — TCP Match 리드(y 2.294) 위 0.14 m 오픈 스틸 프레임'],
        ['챔버 연결', '피드 튜브 2가닥 → TCP Match 리드 벌크헤드 → Center/Edge 인젝터 (동일)'],
        ['도어', 'JETSTREAM · ALL-IN-1 GAS BOX · P/N 571-065780-703 · 16 LINES + SHB + TG · 안쪽 차트/PCB/솔레노이드 뱅크'],
        ['비고', 'SHB·TG 약어 의미와 실물 외형 치수는 공개 자료에서 확인되지 않음 (외형은 16-Line IGS 기준 가정)']
      ],
      tag: 'GAS BOX'
    },
    cdso: {
      ko: 'GAS BOX (CDSO IGS 가스 박스)',
      en: 'Lam CDSO IGS Gas Box (853-046893-003, 17 lines) — reference type on the riser frame above the TCP Match',
      role: 'CB 최상단 TCP Match 위 지지 프레임에 오는 가스 박스의 CDSO IGS 참고 타입. Lam "CDSO IGS Gas Box 853-046893-003" 실물 조사 기준으로 17개 가스 라인을 뱅크 9+8(52 mm 피치)로 배치하고, MFC 14× UFC-8561 + 3× GF125C, 압력 트랜스듀서 2271Z02PCE5ZZZZFT2 ×17, 솔레노이드 V114-5FU-X17 ×120 + V100-97-11A ×4, 공압 밸브 45800757NC2P ×47 / 4580077NC3P ×40, PCB 810-035270-003 · 810-034344-003 ×2 · 810-802799-115로 구성된다. 2300 Kiyo 실장착 여부는 확인되지 않아 참고 타입으로만 제공하며, 캐비닛·지지 프레임·피드 튜브는 16-Line IGS와 같은 엔벨로프를 가정했다.',
      specs: [
        ['모델', 'Lam 853-046893-003 · CDSO IGS Gas Box (j316 34343 실물 조사 기준)'],
        ['탑재 여부', '2300 Kiyo 실장착 미확인 — 참고 타입 (외형 치수는 16-Line IGS 캐비닛 기준 가정)'],
        ['위치', 'TCP Match(1단) 위 지지 프레임 장착 · x ±0.49 · y 2.45~3.05 · z -0.50~0.00 (가정)'],
        ['가스 채널', '17라인 = 뱅크 9 + 8 (52 mm 피치) · LINE01~16 + AUX'],
        ['MFC', 'UFC-8561 ×14 · GF125C ×3 (LINE15~17)'],
        ['계측·밸브', '트랜스듀서 2271Z02PCE5ZZZZFT2 ×17 · 솔레노이드 V114-5FU-X17 ×120 + V100-97-11A ×4 · 밸브 45800757NC2P ×47 / 4580077NC3P ×40'],
        ['제어 PCB', '810-035270-003 · 810-034344-003 ×2 · 810-802799-115'],
        ['도어', 'CDSO · IGS GAS BOX · P/N 853-046893-003 · 17 LINE · IGS · 안쪽 차트/PCB/솔레노이드 뱅크'],
        ['비고', '2300 Kiyo 장착 여부·외형 치수는 공개 자료에서 확인되지 않음']
      ],
      tag: 'GAS BOX'
    }
  };
  function partInfo(id) {
    if (id === 'gasBox' && GASBOX_TYPES[state.gasBoxType]) return GASBOX_TYPES[state.gasBoxType];
    const G = GEN_V[V().id];
    if (G && G.parts && G.parts[id]) return G.parts[id];
    return PARTS[id];
  }

  /* ---------- renderer / scene ---------- */
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = (function () {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#141b23'); g.addColorStop(0.55, '#202a34'); g.addColorStop(1, '#2c3742');
    x.fillStyle = g; x.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  })();

  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 120);
  camera.position.set(5.6, 4.6, -7.2);
  scene.fog = new THREE.Fog(0x1a222b, 16, 40);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 1.0; controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.autoRotateSpeed = 1.1;
  controls.target.set(0, 1.25, 0.8);
  controls.addEventListener('start', function () { tween = null; });

  /* ---------- lights (rig rotates 180° for Cb/Chamber modes) ---------- */
  const lightRig = new THREE.Group(); scene.add(lightRig);
  const hemi = new THREE.HemisphereLight(0xdde4ee, 0x3c4248, 0.17); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff6ea, 0.5);
  key.position.set(5.0, 9.5, -5.0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1; key.shadow.camera.far = 30;
  key.shadow.camera.left = -6.2; key.shadow.camera.right = 6.2; key.shadow.camera.top = 6.2; key.shadow.camera.bottom = -6.2;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 3;
  lightRig.add(key); lightRig.add(key.target); key.target.position.set(0, 1.0, 0.5);
  const fill = new THREE.DirectionalLight(0xdbe9ff, 0.15); fill.position.set(-7, 5, 4.5); lightRig.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.13); rim.position.set(0.5, 4, 8.5); lightRig.add(rim);
  // v24: small interior fill lights for the open Bias Match drawer (Cb bay + chamber cutaway)
  const bmLight = new THREE.PointLight(0xfff0dc, 0, 2.2, 2.0); bmLight.position.set(0.02, 1.82, 0.74);
  const chBmLight = new THREE.PointLight(0xfff0dc, 0, 2.2, 2.0); chBmLight.position.set(0.86, 1.86, 0.78);
  // v25: interior fill lights for the open C-cover CDA heater cavity (left side wall)
  const heatLight = new THREE.PointLight(0xfff0e4, 0, 2.0, 1.8); heatLight.position.set(-0.705, 1.800, -0.350);
  const chHeatLight = new THREE.PointLight(0xfff0e4, 0, 2.0, 1.8); chHeatLight.position.set(-0.660, 1.800, -0.290);
  if (window.innerWidth < 700) { key.shadow.mapSize.set(1024, 1024); }

  /* ---------- procedural cleanroom environment (PMREM) ---------- */
  (function buildEnv() {
    const pm = new THREE.PMREMGenerator(renderer);
    const es = new THREE.Scene();
    const roomMat = new THREE.MeshBasicMaterial({ color: 0x1c2024, side: THREE.BackSide });
    const room = new THREE.Mesh(new THREE.BoxGeometry(40, 16, 40), roomMat); room.position.y = 6; es.add(room);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x2a2d31 }));
    fl.rotation.x = -Math.PI / 2; fl.position.y = 0.0; es.add(fl);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x14171a }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = 13.5; es.add(ceil);
    const lm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = -4; i <= 4; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 30), lm);
      s.rotation.x = Math.PI / 2; s.position.set(i * 3.4, 13.2, 0); es.add(s);
    }
    for (let i = -2; i <= 2; i++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.7), lm);
      w.position.set(0, 5.5, -19.8); es.add(w);
      const w2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.7), lm);
      w2.position.set(0, 5.5, 19.8); w2.rotation.y = Math.PI; es.add(w2);
    }
    // warm wall bounce
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ color: 0x3c352a }));
    wm.position.set(19.8, 5, 0); wm.rotation.y = -Math.PI / 2; es.add(wm);
    const rt = pm.fromScene(es, 0.035);
    scene.environment = rt.texture;
    pm.dispose();
  })();

  /* ---------- roots ---------- */
  K.init();
  const bigFloor = window.KiyoCluster.buildFloor(); scene.add(bigFloor);
  const modeFloor = new THREE.Group(); scene.add(modeFloor);
  (function () {
    const pf = new THREE.Mesh(K.bevelBox(2.3, 0.06, 2.9, { r: 0.05, b: 0.02, seg: 2 }), M.greyPanel);
    pf.position.set(0, -0.03, 0.25); pf.receiveShadow = true; modeFloor.add(pf);
    const tex = K.tex('floorTile').clone(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 5); tex.needsUpdate = true;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 2.84), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.7 }));
    top.rotation.x = -Math.PI / 2; top.position.set(0, 0.002, 0.25); top.receiveShadow = true; modeFloor.add(top);
  })();
  const clusterRoot = new THREE.Group(); scene.add(clusterRoot);
  const cbRoot = new THREE.Group(); scene.add(cbRoot);
  const chamberRoot = new THREE.Group(); scene.add(chamberRoot);
  cbRoot.add(bmLight); cbRoot.add(heatLight); chamberRoot.add(chBmLight); chamberRoot.add(chHeatLight);

  let clusterState = null, cbState = null, chamberState = null;
  let tween = null;

  function disposeObj(o) {
    o.traverse(function (c) {
      if (c.geometry) c.geometry.dispose();
    });
  }
  function clearGroup(g) {
    for (let i = g.children.length - 1; i >= 0; i--) { const c = g.children[i]; g.remove(c); disposeObj(c); }
  }

  function V() { return window.KiyoCluster.VERSIONS[state.verIndex]; }

  /* v51: clear the CB root but keep the shared interior fill lights (bmLight / heatLight) alive */
  function clearCbRoot() {
    for (let i = cbRoot.children.length - 1; i >= 0; i--) {
      const c = cbRoot.children[i];
      if (c === bmLight || c === heatLight) continue;
      cbRoot.remove(c); disposeObj(c);
    }
  }
  /* ---------- v51: GAS BOX type switch (CB mode: igs16 default | jetstream | cdso) ---------- */
  function syncGasBoxButtons() {
    document.querySelectorAll('[data-gbt]').forEach(function (b) {
      const on = b.getAttribute('data-gbt') === state.gasBoxType;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function setGasBoxType(id) {
    const T = window.KiyoCb && window.KiyoCb.gasBoxTypes;
    if (!T || !T[id]) return false;
    if (state.gasBoxType === id && cbState && cbState.gasBoxType === id) { syncGasBoxButtons(); return true; }
    state.gasBoxType = id;
    if (cbState && cbState.group) { cbRoot.remove(cbState.group); disposeObj(cbState.group); }
    cbState = window.KiyoCb.build(V(), { overheadCables: true, gasBoxType: id });
    cbRoot.add(cbState.group);
    cbRoot.rotation.y = 0;
    applyToggles();
    buildCallouts();
    syncGasBoxButtons();
    if (state.selected === 'gasBox') showPart('gasBox');
    return true;
  }

  function rebuild() {
    const v = V();
    clearGroup(clusterRoot); clearCbRoot(); clearGroup(chamberRoot);
    clusterState = window.KiyoCluster.build(v); clusterRoot.add(clusterState.group);
    cbState = window.KiyoCb.build(v, { overheadCables: true, gasBoxType: state.gasBoxType }); cbRoot.add(cbState.group);
    chamberState = window.KiyoChamber.build(v); chamberRoot.add(chamberState.group);
    // soft contact shadows (AO blobs) so the machines sit firmly on the floor
    if (!K._aoMat) K._aoMat = new THREE.MeshBasicMaterial({ map: K.tex('ao'), transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    function aoPlane(parent, w, d, x, z) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), K._aoMat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.007, z); m.renderOrder = 1; parent.add(m); return m;
    }
    aoPlane(clusterRoot, 10.6, 10.6, 0, 0.7);
    aoPlane(cbRoot, 1.95, 2.95, 0.05, 0.42);
    aoPlane(chamberRoot, 2.35, 2.35, 0.0, 0.1);
    cbRoot.rotation.y = 0;
    // top-level part tags
    clusterState.group.traverse(function (c) { /* per-mesh userData set at build */ });
    applyToggles();
    buildChips();
    applyGenUI();
    buildCallouts();
    updateHeader();
  }

  /* ---------- v27: per-generation GEN toggle labels / hidden toggles ---------- */
  function applyGenUI() {
    const G = GEN_V[V().id];
    const t = G && G.toggle;
    ['lvbp', 'hvbp'].forEach(function (k) {
      const def = t ? t[k] : undefined;
      document.querySelectorAll('[data-tgl="' + k + '"]').forEach(function (b) {
        if (t && def === null) { b.style.display = 'none'; return; }
        b.style.display = '';
        if (def) {
          const row = b.closest('.ctrl-row');
          const isCb = row && row.getAttribute('data-formode') === 'cb';
          b.textContent = isCb ? def[1] : def[0];
        }
      });
    });
  }

  /* ---------- toggles ---------- */
  function allGen(objs) {
    const arr = [];
    clusterState.towers.forEach(function (t) { arr.push(t); });
    arr.push(cbState);
    return arr;
  }
  function applyToggles() {
    if (!clusterState) return;
    allGen().forEach(function (o) {
      if (o.genLvbp) o.genLvbp.visible = state.gen === 'lvbp';
      if (o.genHvbp) o.genHvbp.visible = state.gen === 'hvbp';
      if (o.cover) o.cover.visible = state.cover;
    });
    if (chamberState) {
      chamberState.plasma.visible = state.plasma;
      if (chamberState.plasmaLight) chamberState.plasmaLight.intensity = state.plasma ? 1.4 : 0;
      if (chamberState.bmDrawer && chamberState.bmDrawer.hood) chamberState.bmDrawer.hood.visible = false;
    }
    // Bias Match hood: the tier-2 front hatch stays on with the cover ON and is
    // removed when GEN cover is OFF or Bias Match is focused (internals exposed in situ).
    if (cbState && cbState.bmHood) cbState.bmHood.visible = state.cover && state.selected !== 'biasMatch';
    if (cbState && cbState.genRoot) cbState.genRoot.visible = true;
    // v25: C-cover heater hoods swing open on 'CDA 히터 커버' focus, GEN cover OFF, or chamber cutaway
    const cbHeatOpen = (state.mode === 'cb' && (state.selected === 'heaters' || !state.cover)) ? 1 : 0;
    setHeaterOpen(cbState, cbHeatOpen);
    setHeaterOpen(chamberState, state.mode === 'chamber' ? 1 : 0);
    setHeaterOpen(clusterState, 0);
    applyInspect();
    // v24/v25: hide callouts while a part is selected (Bias Match / CDA heater open focus) or in inspect views
    const selHide = state.selected === 'biasMatch' || state.selected === 'heaters';
    const cl = $('callouts');
    if (cl) cl.style.display = (state.mode === 'cb' && state.callouts && !state.inspect && !selHide) ? '' : 'none';
    // v24: gentle interior fill light so the open Bias Match drawer internals read clearly
    if (bmLight) bmLight.intensity = (cbState && cbState.bmHood && !cbState.bmHood.visible && state.mode === 'cb') ? 0.85 : 0;
    if (chBmLight) chBmLight.intensity = (state.mode === 'chamber') ? 0.55 : 0;
    // v25: interior fill light for the open CDA heater cavity
    if (heatLight) heatLight.intensity = cbHeatOpen ? 0.95 : 0;
    if (chHeatLight) chHeatLight.intensity = (state.mode === 'chamber') ? 0.90 : 0;
    controls.autoRotate = state.autoRotate;
    document.querySelectorAll('[data-tgl]').forEach(function (b) {
      const k = b.getAttribute('data-tgl');
      const on = k === 'cover' ? state.cover : k === 'callouts' ? state.callouts : k === 'plasma' ? state.plasma : k === 'rotate' ? state.autoRotate : k === 'lvbp' ? state.gen === 'lvbp' : k === 'hvbp' ? state.gen === 'hvbp' : false;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    syncGasBoxButtons();
  }

  /* ---------- v25: CDA heater hood open/close target (smoothed in animate) ---------- */
  function setHeaterOpen(st, k) {
    if (!st || !st.group) return;
    st.group.traverse(function (o) {
      if (o.userData && o.userData.isCdaHeater) o.userData.openTarget = k;
    });
  }

  /* ---------- v23: per-tier isolation / inspection (standalone part views) ---------- */
  function applyInspect() {
    if (!cbState || !cbState.group) return;
    const ins = state.inspect;
    const byName = function (n) { return cbState.group.getObjectByName(n); };
    const vis = { Tier1_TCPMatch: true, Tier2_TCPCoil: true, Tier3_CbLower: true, LiftRail: true, LowerFrame: true, GEN: true, Neck: true };
    const hide = function (arr) { arr.forEach(function (n) { vis[n] = false; }); };
    if (ins === 'tier1') hide(['Tier2_TCPCoil', 'Tier3_CbLower', 'LiftRail', 'LowerFrame', 'GEN', 'Neck']);
    else if (ins === 'tier2' || ins === 'tier2-cut' || ins === 'tier2-closed') hide(['Tier1_TCPMatch', 'Tier3_CbLower', 'LiftRail', 'LowerFrame', 'GEN', 'Neck']);
    else if (ins === 'tier3') hide(['Tier1_TCPMatch', 'Tier2_TCPCoil', 'LiftRail', 'LowerFrame', 'GEN', 'Neck']);
    else if (ins === 'upper') hide(['LowerFrame', 'GEN', 'Neck']);
    Object.keys(vis).forEach(function (n) { const o = byName(n); if (o) o.visible = vis[n]; });
    const sh = byName('T2_Shell'), fr = byName('T2_Frame'), co = byName('T2_Core');
    if (sh && fr && co) {
      const cut = ins === 'tier2-cut';
      sh.visible = !cut; fr.visible = cut; co.visible = cut;
    }
    if (cbState.bmHood) {
      if (ins === 'tier2' || ins === 'tier2-cut') cbState.bmHood.visible = !!state.inspectHood;
      else if (ins === 'tier2-closed') cbState.bmHood.visible = true;
      else if (ins === 'tier1' || ins === 'tier3' || ins === 'upper') cbState.bmHood.visible = state.cover;
      else cbState.bmHood.visible = state.cover && state.selected !== 'biasMatch' && state.selected !== 'heaters';
    }
    // cutaway: slide the Bias Match drawer forward to reveal the TCP coil core behind it
    if (cbState.bmDrawer && cbState.bmDrawer.group) {
      cbState.bmDrawer.group.position.z = (ins === 'tier2-cut') ? 0.80 : 0.30;
      cbState.bmDrawer.group.position.x = (ins === 'tier2-cut') ? -0.10 : 0;
    }
    // upper-only view: drop the lower lift column / floor pedestal parts
    const llc = cbState.group.getObjectByName('LowerLiftColumn');
    if (llc) llc.visible = (ins !== 'upper');
    // isolated part views float on the dark backdrop (no floor tile / contact-shadow blob)
    if (typeof modeFloor !== 'undefined') modeFloor.visible = (state.mode !== 'cluster') && !ins;
    if (cbRoot) cbRoot.children.forEach(function (ch) { if (ch.isMesh) ch.visible = !ins; });
  }

  const INSPECT_DIRS = {
    tier1: [-0.50, 0.34, 1.0],
    tier2: [-0.92, 0.42, 1.0],
    'tier2-closed': [-0.60, 0.32, 1.0],
    'tier2-cut': [-0.42, 0.72, 1.0],
    tier3: [-0.34, 0.16, 1.0],
    upper: [-0.70, 0.10, 1.0],
    upperRight: [0.72, 0.18, 1.0]
  };

  const INSPECT_BOX = {
    tier1: [-0.54, 1.95, -0.44, 0.44, 2.58, 0.29],
    tier2: [-0.89, 1.49, -0.54, 0.57, 2.02, 0.53],
    'tier2-closed': [-0.89, 1.49, -0.54, 0.57, 2.02, 0.53],
    'tier2-cut': [-0.89, 1.49, -0.54, 0.57, 2.04, 1.04],
    tier3: [-0.54, 0.92, -0.54, 0.66, 1.56, 0.59],
    upper: [-0.90, 0.93, -0.58, 0.60, 2.42, 0.59],
    upperRight: [-0.90, 0.93, -0.58, 0.78, 2.42, 0.59]
  };

  function frameInspect(name, instant) {
    const box = new THREE.Box3();
    const fb = INSPECT_BOX[name];
    if (fb) {
      box.set(new THREE.Vector3(fb[0], fb[1], fb[2]), new THREE.Vector3(fb[3], fb[4], fb[5]));
    } else {
      cbRoot.updateMatrixWorld(true);
      cbState.group.traverse(function (o) {
        if (o.isMesh && o.geometry) {
          let p = o, vis = true;
          while (p && p !== cbRoot) { if (!p.visible) { vis = false; break; } p = p.parent; }
          if (vis) {
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
            box.union(b);
          }
        }
      });
    }
    if (box.isEmpty()) return;
    const ctr = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const D = INSPECT_DIRS[name] || INSPECT_DIRS.upper;
    const dir = new THREE.Vector3(D[0], D[1], D[2]).normalize();
    if (camera.fov !== 30) { camera.fov = 30; camera.updateProjectionMatrix(); }
    const aspect = camera.aspect || 1;
    const vHalf = camera.fov * Math.PI / 360;
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    const fwd = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const upv = new THREE.Vector3().crossVectors(right, fwd).normalize();
    let wEx = 0, hEx = 0, dEx = 0;
    [[-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]].forEach(function (c) {
      const v = new THREE.Vector3(size.x * c[0] / 2, size.y * c[1] / 2, size.z * c[2] / 2);
      wEx = Math.max(wEx, Math.abs(v.dot(right)));
      hEx = Math.max(hEx, Math.abs(v.dot(upv)));
      dEx = Math.max(dEx, Math.abs(v.dot(dir)));
    });
    const dist = Math.max(hEx / Math.tan(vHalf), wEx / Math.tan(hHalf)) * 1.16 + dEx;
    // shift the framing down a little so the part sits above the bottom dock
    const shift = Math.tan(vHalf) * dist * (window.innerWidth < 1000 ? 0.26 : 0.20);
    const toT = ctr.clone().add(upv.clone().multiplyScalar(-shift));
    const toP = toT.clone().add(dir.clone().multiplyScalar(dist));
    if (instant) { camera.position.copy(toP); controls.target.copy(toT); controls.update(); return; }
    tween = { t0: performance.now(), dur: 420, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
  }

  function setInspect(name, opts) {
    opts = opts || {};
    if (name && state.mode !== 'cb') { state.inspect = null; setMode('cb', true); }
    state.inspect = name || null;
    state.inspectHood = !!opts.hood;
    if (name) {
      state.autoRotate = false;
      state.callouts = false;
      $('callouts').style.display = 'none';
      applyToggles();
      frameInspect(name, opts.instant !== false);
    } else {
      $('callouts').style.display = (state.mode === 'cb' && state.callouts) ? '' : 'none';
      applyToggles();
    }
  }

  /* ---------- explode ---------- */
  function applyExplode() {
    if (!chamberState) return;
    const L = chamberState.layers, e = state.explode;
    L.tcp.position.y = 1.05 * e;
    L.coil.position.y = 0.74 * e;
    L.window.position.y = 0.42 * e;
    L.esc.position.y = -0.34 * e;
    L.tmp.position.y = -0.62 * e;
    if (chamberState.plinth) chamberState.plinth.position.y = -0.62 * e;
    if (chamberState.pins) chamberState.pins.forEach(function (p) { p.position.y = p.userData.baseY + 0.16 * e; });
    const el = $('explodeVal'); if (el) el.textContent = Math.round(e * 100) + '%';
  }

  /* ---------- camera presets ---------- */
  const PRESETS = {
    cluster: {
      front: { p: [0, 1.9, -10.4], t: [0, 1.35, 0.35] },
      iso: { p: [4.6, 10.2, -7.6], t: [0.05, 0.6, 0.15] },
      rear: { p: [-5.2, 4.8, 8.8], t: [0, 1.2, 0.9] },
      top: { p: [0.02, 13.8, 0.3], t: [0, 0.4, 0.3] }
    },
    cb: {
      front: { p: [0.06, 1.42, 7.35], t: [0.06, 1.08, 0.3] },
      photo: { p: [-2.54, 3.68, 5.46], t: [0.00, 1.16, 0.44] },
      iso: { p: [-2.78, 3.90, 5.85], t: [0.00, 1.05, 0.35] },
      top: { p: [0.03, 8.10, 1.06], t: [0, 0.85, 0.3] },
      bias: { p: [0.52, 1.98, 1.76], t: [0.000, 1.700, 0.320] },
      heater: { p: [-1.51, 2.03, -0.54], t: [-0.575, 1.79, -0.285] },
      gen: { p: [-1.28, 0.94, 2.52], t: [-0.34, 0.30, 0.95] },
      tcp: { p: [1.62, 3.02, 4.52], t: [0.02, 1.82, 0.30] },
      tmp: { p: [1.20, 1.10, -2.10], t: [0.12, 0.48, -0.08] },
      fv: { p: [0.95, 0.82, -1.35], t: [0.28, 0.30, -0.33] },
      cm: { p: [-1.75, 2.05, 3.6], t: [-0.02, 0.98, 0.05] },
      /* v46: right-side (+X) views — default presets look from the left front, so the right-hand
         equipment types get dedicated camera poses (right = overview, others = per-type focus). */
      right: { p: [3.35, 2.45, 2.85], t: [0.36, 1.28, 0.22] },
      ac: { p: [1.70, 1.22, 1.42], t: [0.68, 0.96, 0.50] },
      pwr: { p: [1.55, 1.32, 1.18], t: [0.55, 1.05, 0.35] },
      ilk: { p: [1.62, 2.02, 1.02], t: [0.74, 1.88, 0.43] },
      pneu: { p: [1.82, 1.58, 1.25], t: [0.66, 1.32, 0.47] },
      sen: { p: [1.42, 1.66, 0.62], t: [0.58, 1.37, -0.10] },
      exh: { p: [1.95, 2.62, 1.30], t: [0.66, 2.18, 0.04] },
      harn: { p: [1.72, 1.18, -0.98], t: [0.62, 0.62, -0.14] },
      lift: { p: [2.05, 2.20, 1.80], t: [0.62, 1.70, 0.44] },
      /* v48/v50: gas box on its riser frame above the CB (TCP Match) — front-left elevated view */
      gas: { p: [-0.78, 3.24, 1.58], t: [0.02, 2.72, -0.24] }
    },
    chamber: {
      iso: { p: [2.15, 2.2, 3.05], t: [0.05, 1.15, 0] },
      front: { p: [0.0, 1.62, 3.65], t: [0.05, 1.15, 0] },
      top: { p: [0.02, 5.5, 0.75], t: [0, 1.0, 0] }
    }
  };
  const CAM_LABELS = {
    cluster: [['front', '정면'], ['iso', '등각'], ['rear', '후면'], ['top', '상단']],
    cb: [['photo', '현장 각도'], ['front', '정면'], ['right', '우측'], ['gas', '가스 박스'], ['tcp', 'TCP·Bias·Heater'], ['iso', '도면 각도'], ['top', '상단']],
    chamber: [['iso', '등각'], ['front', '정면'], ['top', '상단']]
  };
  /* v46/v48: CB equipment types with dedicated focus camera presets (see PRESETS.cb)
     — right-side (+X) equipment + the gas box on top of the TCP Match */
  const FOCUS_PRESET = { acEnclosure: 'ac', powerBox: 'pwr', interlockPcb: 'ilk', pneumatics: 'pneu', sensorUnit: 'sen', scrubberExhaust: 'exh', rightHarness: 'harn', liftRail: 'lift', gasBox: 'gas' };

  function framePreset(name, instant) {
    const P = PRESETS[state.mode][name]; if (!P) return;
    const wantFov = state.mode === 'cb' ? 34 : 42;
    if (camera.fov !== wantFov) { camera.fov = wantFov; camera.updateProjectionMatrix(); }
    const aspect = camera.aspect || 1;
    let k = 1;
    if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;   // pull back on portrait phones
    if (state.mode === 'cluster' && aspect < 0.9) k = 1 + (0.9 - aspect) * 1.65;
    // v29: the 30°/-30° PM towers pushed the top-down footprint wider — pull back a bit more on portrait
    if (state.mode === 'cluster' && name === 'top' && aspect < 0.9) k *= 1.15;
    const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
    const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
    const off = toP.clone().sub(toT).multiplyScalar(k);
    toP.copy(toT).add(off);
    if (instant) { camera.position.copy(toP); controls.target.copy(toT); controls.update(); return; }
    tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
  }

  function buildCamBar() {
    const bar = $('camBar'); bar.innerHTML = '';
    CAM_LABELS[state.mode].forEach(function (c) {
      const b = document.createElement('button'); b.textContent = c[1]; b.setAttribute('data-cam', c[0]);
      b.addEventListener('click', function () {
        state.autoRotate = false;
        if (state.inspect) { state.inspect = null; state.inspectHood = false; state.callouts = true; $('callouts').style.display = (state.mode === 'cb' && state.selected !== 'biasMatch') ? '' : 'none'; }
        applyToggles(); framePreset(c[0]);
      });
      bar.appendChild(b);
    });
    const r = document.createElement('button'); r.textContent = '⟳ 회전'; r.setAttribute('data-tgl', 'rotate');
    r.addEventListener('click', function () { state.autoRotate = !state.autoRotate; applyToggles(); });
    bar.appendChild(r);
  }

  /* ---------- modes ---------- */
  function setMode(mode, instant) {
    state.mode = mode;
    if (state.inspect) { state.inspect = null; state.inspectHood = false; }
    camera.fov = mode === 'cb' ? 34 : 42; camera.updateProjectionMatrix();
    clusterRoot.visible = mode === 'cluster';
    cbRoot.visible = mode === 'cb';
    chamberRoot.visible = mode === 'chamber';
    bigFloor.visible = mode === 'cluster';
    modeFloor.visible = mode !== 'cluster';
    document.querySelectorAll('[data-mode]').forEach(function (b) {
      const on = b.getAttribute('data-mode') === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.ctrl-row').forEach(function (r) { r.hidden = r.getAttribute('data-formode') !== mode; });
    $('callouts').style.display = (mode === 'cb' && state.callouts) ? '' : 'none';
    lightRig.rotation.y = mode === 'cluster' ? 0 : Math.PI;
    state.selected = null; hideSheet();
    buildCamBar(); buildChips();
    framePreset(mode === 'cluster' ? 'iso' : (mode === 'cb' ? 'photo' : 'iso'), instant);
  }

  /* ---------- version strip / header ---------- */
  function buildVersionStrip() {
    const strip = $('verStrip'); strip.innerHTML = '';
    window.KiyoCluster.VERSIONS.forEach(function (v, i) {
      const b = document.createElement('button'); b.className = 'ver' + (i === state.verIndex ? ' on' : '');
      b.innerHTML = '<b>' + v.chip + '</b><span>' + v.sub + '</span>';
      b.addEventListener('click', function () {
        if (state.verIndex === i) return;
        state.verIndex = i;
        // v27: jump to the version's default generator and close any open part sheet
        state.gen = v.gen || 'lvbp'; state.selected = null; $('sheet').hidden = true;
        rebuild(); buildVersionStrip();
        if (!$('infoSheet').hidden) fillInfo();
      });
      strip.appendChild(b);
    });
  }
  function updateHeader() {
    const v = V();
    $('verLine').textContent = v.name + ' · ' + v.era;
  }

  /* ---------- callouts (Cb precision mode) ---------- */
  let calloutEls = [];
  function buildCallouts() {
    const box = $('callouts'); box.innerHTML = ''; calloutEls = [];
    if (!cbState || !cbState.callouts) return;
    cbState.callouts.forEach(function (c) {
      const d = document.createElement('div'); d.className = 'callout' + (c.left ? ' left' : '');
      d.innerHTML = '<em></em><div><b>' + c.t + '</b><span>' + c.s + '</span></div>';
      box.appendChild(d);
      calloutEls.push({ el: d, anchor: new THREE.Vector3(c.p[0], c.p[1], c.p[2]), left: !!c.left });
    });
  }
  const _v = new THREE.Vector3();
  function updateCallouts() {
    if (state.mode !== 'cb' || !state.callouts) return;
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    calloutEls.forEach(function (c) {
      _v.copy(c.anchor).project(camera);
      const sx = (_v.x * 0.5 + 0.5) * w, sy = (-_v.y * 0.5 + 0.5) * h;
      const vis = _v.z < 1 && sx > -40 && sx < w + 40 && sy > -20 && sy < h + 20;
      c.el.style.display = vis ? '' : 'none';
      c.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)';
      if (c.left) c.el.classList.toggle('rt', sx < Math.min(230, w * 0.46));
    });
  }

  /* ---------- part chips ---------- */
  const CHIPS = {
    cluster: [['efem', 'EFEM'], ['loadport', 'Load Port'], ['foup', 'FOUP'], ['loadlock', 'Load Lock'], ['vtm', 'VTM'], ['acRack', 'AC 랙'], ['cb', 'CB 챔버'], ['tcpMatch', 'TCP Match'], ['biasMatch', 'Bias Match'], ['genCover', 'GEN Cover'], ['lvbp', 'LVBP'], ['hvbp', 'HVBP'], ['liftRail', '리프트 레일']],
    /* v46: CB chips are grouped by equipment type — ['_g', label] renders a non-clickable group label */
    cb: [
      ['_g', '챔버 · 가스 · RF'], ['gasBox', 'GAS BOX'], ['tcpMatch', 'TCP Match'], ['cb', 'CB 3-Stack'], ['biasMatch', 'Bias Match'], ['heaters', 'CDA 히터'], ['turbopump', 'TGV + TMP'], ['forelineValves', '포라인 밸브'], ['manometers', 'CM1·2·3'],
      ['_g', '제너레이터'], ['genCover', 'GEN Cover'], ['lvbp', 'LVBP'], ['hvbp', 'HVBP'],
      ['_g', '우측 · 전원/제어'], ['acEnclosure', 'AC Enclosure'], ['powerBox', 'SSR 파워 박스'], ['interlockPcb', '인터록 PCB'],
      ['_g', '우측 · 기구/공압'], ['liftRail', '리프트 레일'], ['pneumatics', '공압 어큐뮬레이터'], ['sensorUnit', '센서 하우징'],
      ['_g', '우측 · 배기/배선'], ['scrubberExhaust', '스크러버 배기 (R1)'], ['rightHarness', '우측 하네스']
    ],
    chamber: [['tcpCoil', 'TCP 코일'], ['window', '유전체 윈도우'], ['injector', '가스 인젝터'], ['plasma', '플라즈마'], ['esc', 'ESC'], ['edgering', '에지링'], ['wafer', '웨이퍼'], ['lifpin', 'Lift Pin'], ['apc', 'APC 밸브'], ['tmp', 'TMP'], ['biasMatch', 'Bias Match'], ['chamber', '챔버 바디']]
  };
  function buildChips() {
    const box = $('partChips'); box.innerHTML = '';
    const G = GEN_V[V().id];
    (CHIPS[state.mode] || []).forEach(function (c) {
      if (c[0] === '_g') {
        const g = document.createElement('span'); g.className = 'chip-grp'; g.textContent = c[1]; box.appendChild(g);
        return;
      }
      let lab = c[1];
      if (G && G.chip && G.chip[c[0]] !== undefined) {
        if (G.chip[c[0]] === null) return;   // this generation has no such generator
        lab = G.chip[c[0]];
      }
      const b = document.createElement('button'); b.className = 'chip' + (state.selected === c[0] ? ' on' : ''); b.textContent = lab;
      b.dataset.part = c[0];
      b.addEventListener('click', function () {
        showPart(c[0]);
        // Bias Match / CDA heater chip: dedicated close-up focus (internals exposed)
        if ((c[0] === 'biasMatch' || c[0] === 'heaters') && state.mode === 'cb') focusSelected();
        // v26: GEN cover / LVBP / HVBP chip: dedicated GEN cart close-up
        if ((c[0] === 'genCover' || c[0] === 'lvbp' || c[0] === 'hvbp') && state.mode === 'cb') focusGen();
        // v38/v40: TGV + TMP chip: dedicated lower-stack (TGV · TMP · foreline) close-up
        if ((c[0] === 'turbopump' || c[0] === 'forelineValves') && state.mode === 'cb') focusSelected();
        // v44: CM1·2·3 chip: wide 3/4 view of the distributed CM1 (left) · CM2 (right) · CM3 (foreline) manometers
        if (c[0] === 'manometers' && state.mode === 'cb') focusSelected();
        // v46/v48: equipment chips with a dedicated focus preset (right +X types / gas box on top)
        if (FOCUS_PRESET[c[0]] && state.mode === 'cb') focusSelected();
      });
      box.appendChild(b);
    });
  }

  /* ---------- inspector sheet ---------- */
  function showPart(id) {
    const p = partInfo(id); if (!p) return;
    state.selected = id;
    document.querySelectorAll('.chip').forEach(function (b) { b.classList.toggle('on', b.dataset.part === id); });
    $('sheetTag').textContent = p.tag || ''; $('sheetKo').textContent = p.ko; $('sheetEn').textContent = p.en;
    $('sheetRole').textContent = p.role;
    const sp = $('sheetSpecs'); sp.innerHTML = '';
    (p.specs || []).forEach(function (s) { const d = document.createElement('div'); d.innerHTML = '<span>' + s[0] + '</span><b>' + s[1] + '</b>'; sp.appendChild(d); });
    $('sheet').hidden = false;
    applyToggles();
  }
  function hideSheet() { $('sheet').hidden = true; state.selected = null; applyToggles(); }
  $('sheetClose').addEventListener('click', hideSheet);
  $('btnDeselect').addEventListener('click', hideSheet);
  function focusSelected() {
    if (!state.selected) return;
    // v46/v48: equipment types with a dedicated focus pose (right-side AC enclosure · SSR power box ·
    // interlock PCB · pneumatics · sensor housing · R1 exhaust · right harness, + gas box on top)
    const rk = FOCUS_PRESET[state.selected];
    if (state.mode === 'cb' && rk) {
      const P = PRESETS.cb[rk], aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // dedicated close-up for the Bias Match drawer in Cb mode
    if (state.mode === 'cb' && state.selected === 'biasMatch') {
      const P = PRESETS.cb.bias, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // v25: dedicated close-up for the open C-cover CDA heater on the left tier-2 side wall
    if (state.mode === 'cb' && state.selected === 'heaters') {
      const P = PRESETS.cb.heater, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // v26: dedicated close-up for the GEN cart (cover + casters / LVBP / HVBP internals)
    if (state.mode === 'cb' && (state.selected === 'genCover' || state.selected === 'lvbp' || state.selected === 'hvbp')) { focusGen(); return; }
    // v45: dedicated rear close-up for the foreline valves behind the TMP (gate valve · roughing valve · N2 purge · tee)
    if (state.mode === 'cb' && state.selected === 'forelineValves') {
      const P = PRESETS.cb.fv, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // v38/v40: dedicated close-up for the lower stack (VAT TGV · Edwards STP TMP · rear MKS-jacket foreline · gauges)
    if (state.mode === 'cb' && state.selected === 'turbopump') {
      const P = PRESETS.cb.tmp, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // v44: wide 3/4 view for the distributed CM1 (L3) · CM2 (R3) · CM3 (foreline) capacitance manometers
    if (state.mode === 'cb' && state.selected === 'manometers') {
      const P = PRESETS.cb.cm, aspect = camera.aspect || 1;
      let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
      const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
      const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
      const off = toP.clone().sub(toT).multiplyScalar(k);
      toP.copy(toT).add(off);
      tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
      return;
    }
    // generic focus: union bounding box of every mesh tagged with the selected part
    const root = state.mode === 'cluster' ? clusterRoot : state.mode === 'cb' ? cbRoot : chamberRoot;
    const box = new THREE.Box3(); let found = false;
    root.updateMatrixWorld(true);
    root.traverse(function (c) {
      if (c.isMesh && c.userData.part === state.selected && c.visible) {
        let vis = true, p = c; while (p && p !== root) { if (!p.visible) { vis = false; break; } p = p.parent; }
        if (vis) { box.expandByObject(c); found = true; }
      }
    });
    if (!found) return;
    const ctr = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const dist = Math.max(1.0, size * 1.55);
    const dir = camera.position.clone().sub(controls.target).normalize();
    const tp = ctr.clone().add(dir.clone().multiplyScalar(dist));
    // lift the object into the upper part of the screen (the inspector sheet sits low-centre)
    const fwd = ctr.clone().sub(tp).normalize();
    const upW = new THREE.Vector3(0, 1, 0);
    const camUp = upW.clone().sub(fwd.clone().multiplyScalar(fwd.dot(upW)));
    if (camUp.lengthSq() > 1e-4) {
      camUp.normalize();
      const halfH = dist * Math.tan((camera.fov * Math.PI / 180) / 2);
      const shiftK = window.innerWidth < 1000 ? 0.34 : 0.10;
      ctr.add(camUp.multiplyScalar(-halfH * shiftK));
    }
    tween = { t0: performance.now(), dur: 600, fp: camera.position.clone(), tp: tp, ft: controls.target.clone(), tt: ctr };
  }
  function focusGen() {
    const P = (cbState && cbState.genFocus) || PRESETS.cb.gen, aspect = camera.aspect || 1;
    let k = 1; if (aspect < 0.9) k = 1 + (0.9 - aspect) * 1.15;
    const toT = new THREE.Vector3(P.t[0], P.t[1], P.t[2]);
    const toP = new THREE.Vector3(P.p[0], P.p[1], P.p[2]);
    const off = toP.clone().sub(toT).multiplyScalar(k);
    toP.copy(toT).add(off);
    tween = { t0: performance.now(), dur: 650, fp: camera.position.clone(), tp: toP, ft: controls.target.clone(), tt: toT };
  }
  $('btnFocus').addEventListener('click', focusSelected);

  /* ---------- info sheet ---------- */
  function fillInfo() {
    const v = V();
    $('infoEra').textContent = v.era; $('infoName').textContent = v.name; $('infoEn').textContent = v.chip + ' · ' + v.model;
    $('infoSummary').textContent = v.blurb;
    $('infoKv').innerHTML = '';
    [['플랫폼', v.model], ['PM 챔버', '×' + v.pmAngles.length], ['로드포트', '×' + v.lp], ['시그널 타워', v.tower + '색'], ['대표 GEN', (GEN_V[v.id] && GEN_V[v.id].genName) || (state.gen === 'lvbp' ? 'LVBP (AE Apex 1513)' : 'HVBP (Lam RF Gen)')], ['외관 포인트', v.accentHex]].forEach(function (kv) {
      const d = document.createElement('div'); d.innerHTML = '<span>' + kv[0] + '</span><b>' + kv[1] + '</b>'; $('infoKv').appendChild(d);
    });
    $('infoTags').innerHTML = v.apps.map(function (a) { return '<span>' + a + '</span>'; }).join('');
    $('infoSig').innerHTML = v.sig.map(function (s) { return '<li>' + s + '</li>'; }).join('');
    $('infoSamsung').textContent = v.samsung;
  }
  $('btnInfo').addEventListener('click', function () { fillInfo(); $('infoSheet').hidden = false; });
  $('infoClose').addEventListener('click', function () { $('infoSheet').hidden = true; });

  /* ---------- pointer picking ---------- */
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  let down = { x: 0, y: 0, t: 0 };
  canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', function (e) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (dx * dx + dy * dy > 49 || performance.now() - down.t > 600) return;
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const root = state.mode === 'cluster' ? clusterRoot : state.mode === 'cb' ? cbRoot : chamberRoot;
    const hits = ray.intersectObjects(root.children, true);
    for (let i = 0; i < hits.length; i++) {
      const o = hits[i].object;
      if (o.userData && o.userData.part && PARTS[o.userData.part]) {
        // ignore hidden cover etc.
        if (state.mode === 'cluster' && (o.userData.part === 'genCover' || o.userData.part === 'lvbp' || o.userData.part === 'hvbp') && !state.cover && o.userData.part === 'genCover') continue;
        showPart(o.userData.part); return;
      }
    }
  });

  /* ---------- UI wiring ---------- */
  document.querySelectorAll('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });
  document.querySelectorAll('[data-tgl]').forEach(function (b) {
    b.addEventListener('click', function () {
      const k = b.getAttribute('data-tgl');
      if (k === 'cover') state.cover = !state.cover;
      else if (k === 'callouts') state.callouts = !state.callouts;
      else if (k === 'plasma') state.plasma = !state.plasma;
      else if (k === 'rotate') state.autoRotate = !state.autoRotate;
      else if (k === 'lvbp') state.gen = 'lvbp';
      else if (k === 'hvbp') state.gen = 'hvbp';
      applyToggles();
      $('callouts').style.display = (state.mode === 'cb' && state.callouts && !state.inspect && state.selected !== 'biasMatch' && state.selected !== 'heaters') ? '' : 'none';
    });
  });
  document.querySelectorAll('[data-gbt]').forEach(function (b) {
    b.addEventListener('click', function () { setGasBoxType(b.getAttribute('data-gbt')); });
  });
  const ex = $('explode');
  if (ex) ex.addEventListener('input', function () { state.explode = parseFloat(ex.value) / 100; applyExplode(); });

  /* ---------- resize ---------- */
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta(), t = clock.elapsedTime;
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.t0) / tween.dur), e = ease(k);
      camera.position.lerpVectors(tween.fp, tween.tp, e);
      controls.target.lerpVectors(tween.ft, tween.tt, e);
      if (k >= 1) tween = null;
    }
    // plasma flicker
    if (chamberState && chamberState.plasma.visible) {
      const p = 0.82 + 0.18 * Math.sin(t * 9.0) * Math.sin(t * 3.1);
      chamberState.plasmaMats[0].opacity = 0.5 * p;
      chamberState.plasmaMats[1].opacity = 0.42 * (1.6 - p * 0.8);
      chamberState.plasmaMats[2].opacity = 0.8 * p;
      chamberState.plasmaMats[3].opacity = 0.72 * p;
      chamberState.plasma.children[0].scale.setScalar(0.97 + 0.05 * p);
      if (chamberState.plasmaLight) chamberState.plasmaLight.intensity = 1.3 * p;
    }
    // v25: smooth C-cover hinge swing (CDA heater hoods)
    [cbState, chamberState, clusterState].forEach(function (st) {
      if (!st || !st.group) return;
      st.group.traverse(function (o) {
        const u = o.userData;
        if (u && u.isCdaHeater && u.coverPivot) {
          const tgt = u.openTarget || 0;
          u.openK += (tgt - u.openK) * Math.min(1, dt * 9);
          if (Math.abs(tgt - u.openK) < 0.002) u.openK = tgt;
          u.coverPivot.rotation.y = u.openAngle * u.openK;
        }
      });
    });
    controls.update();
    updateCallouts();
    renderer.render(scene, camera);
  }

  /* ---------- boot ---------- */
  window.addEventListener('error', function (e) { const f = $('fatal'); if (f) { f.hidden = false; f.textContent = '오류: ' + (e.message || e.error); } });
  resize();
  rebuild();
  buildVersionStrip();
  setMode('cluster', true);
  applyExplode();
  animate();
  window.__kiyo = { state: state, scene: scene, camera: camera, renderer: renderer, controls: controls, setMode: setMode, framePreset: framePreset, rebuild: rebuild, setGasBoxType: setGasBoxType, applyToggles: applyToggles, applyExplode: applyExplode, showPart: showPart, V: V, setInspect: setInspect, frameInspect: frameInspect };
  // ?inspect=tier1 | tier2 | tier2-cut | tier2-closed | tier3 | upper (standalone part views)
  // QA hooks (v40): ?mode=cb|cluster|chamber  ?sel=<partId> (opens part sheet / focus)
  //   ?cam=px,py,pz,tx,ty,tz (explicit camera + target, for review screenshots)
  try {
    const qs = new URLSearchParams(window.location.search);
    const insp = qs.get('inspect');
    if (insp) { setMode('cb', true); setInspect(insp, { hood: qs.get('hood') === '1', instant: true }); }
    const qm = qs.get('mode');
    if (qm === 'cb' || qm === 'cluster' || qm === 'chamber') setMode(qm, true);
    // v51: ?gbt=igs16|jetstream|cdso — GAS BOX type variant
    const qgbt = qs.get('gbt');
    if (qgbt && GASBOX_TYPES[qgbt] !== undefined) setGasBoxType(qgbt);
    const qsel = qs.get('sel');
    if (qsel && PARTS[qsel]) { showPart(qsel); if (state.mode === 'cb' && (qsel === 'turbopump' || qsel === 'manometers' || FOCUS_PRESET[qsel]) && !qs.get('cam')) focusSelected(); }
    const qcam = qs.get('cam');
    if (qcam) {
      const a = qcam.split(',').map(Number);
      if (a.length === 6 && a.every(function (x) { return isFinite(x); })) {
        camera.position.set(a[0], a[1], a[2]); controls.target.set(a[3], a[4], a[5]); controls.update();
      }
    }
  } catch (e) {}
})();
