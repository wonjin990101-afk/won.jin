/* =====================================================================
   Kiyo 3D Models — data & cluster-tool scene builder
   Lam Research 2300 Kiyo family (Versys Kiyo / Kiyo45 / C / E / F / GX)
   Pure procedural geometry, labels drawn on offscreen canvas.
   ===================================================================== */
(function (global) {
  'use strict';

  const E = global.KiyoEngine;
  const { Geo, mat, hex, clamp, lerp, smooth, DEG } = E;

  /* ---------- palette ---------- */
  const P = {
    white: '#e9ecef', white2: '#dadee3', ivory: '#e7e3d9', lightGrey: '#c6cbd2', grey: '#9ba3ac', midGrey: '#737b85',
    darkGrey: '#3c424b', graphite: '#262b32', black: '#101216', rubber: '#0b0c0f',
    alu: '#b7bec6', aluLight: '#d3d8de', aluDark: '#79828c', steel: '#a8b1bb', steelDark: '#5d6773', anodized: '#2c3138',
    copper: '#c6783f', copperBright: '#e09454', brass: '#c7a04c', gold: '#d7ae54',
    ceramic: '#e4dfd2', ceramicDark: '#908c81', ceramicAl: '#cfd3d6', quartz: '#cbe4f4', silicon: '#8c98a7', wafer: '#9bb0c8',
    navy: '#1c3664', teal: '#1597a3', orange: '#de8a2c', violet: '#7a5cff', magenta: '#b45cff',
    maroon: '#7c302b', redPipe: '#9a3a2f', pipeSteel: '#b6bec7', bellows: '#c9cfd7',
    ledGreen: '#2ee87a', ledAmber: '#ffb020', ledRed: '#ff3b30', ledCyan: '#35d6f5', ledBlue: '#3b82f6',
    glassTint: '#8fc4e8', foupTint: '#9db5c8', dark: '#14171c', yellow: '#f0c020', beige: '#d8d2c2'
  };

  /* ---------- versions ---------- */
  const VERSIONS = [
    {
      id: 'kiyo', chip: '2300 Kiyo', name: '2300® Versys® Kiyo®', short: 'Versys Kiyo', badge: '2300 Versys Kiyo',
      era: '2004–2006', node: '65 nm~', platform: '2300 · 4-PM', mark: '2300',
      pm: 4, lp: 3, efem: 'classic', top: 'classic', gas: 'rack', rfpp: 4, tower: 3,
      accent: '#2a4a8f', accent2: '#1c3664', stripe: 'navy',
      panels: 'ivory', chamberPanel: 'ivory', rfppColor: 'ivory',
      coil: 'single', escZones: 1, injector: 'center', matchSize: 'std', gasLines: 4,
      year: 2006,
      blurb: 'Lam의 1세대 2300 Kiyo. 200/300mm 겸용 브릿지 세대(65nm급)로 대칭형 TCP 챔버와 3 로드포트·4 챔버 구성을 갖춘 초기형.',
      apps: ['STI', 'Poly-Si 게이트', '하드마스크 오픈', 'HK/MG'],
      samsung: '2000년대 후반 DRAM·낸드·로직 라인의 65nm급 도체 식각 초기 투입 세대.',
      sig: ['아이보리 패널 + 네이비 수평 띠', '3-wide EFEM · 낮은 클래식 매치박스', '분리형 RFPP 랙 4기 · 3색 타워램프'],
      extras: []
    },
    {
      id: 'k45', chip: 'Versys Kiyo45', name: '2300® Versys® Kiyo45™', short: 'Versys Kiyo45', badge: '2300 Versys Kiyo45',
      era: '2006–2007', node: '45 nm~', platform: '2300e4 · 4-PM', mark: '2300 e4', strip: 3,
      pm: 4, lp: 3, efem: 'classic', top: 'k45', gas: 'rack', rfpp: 4, tower: 3,
      accent: '#263f7d', accent2: '#152a58', stripe: 'navy',
      panels: 'ivory', chamberPanel: 'ivory', rfppColor: 'ivory',
      coil: 'single', escZones: 2, injector: 'center-edge', matchSize: 'std', gasLines: 5,
      year: 2007,
      blurb: '45nm 대응으로 대칭 배기(Symmetrical Pumping)를 강화한 모델. 200/300mm를 모두 지원한 마지막 세대. 스텝 튜닝형 코일과 2-zone ESC.',
      apps: ['STI', '게이트', '하드마스크', '메탈 게이트'],
      samsung: '45nm급 DRAM·로직 라인의 대칭 배기 개선형. 200mm 잔존 라인에도 폭넓게 투입.',
      sig: ['아이보리 패널 + 네이비 띠 (Kiyo45 배지)', '2-zone ESC · center+edge 인젝터', 'e4 메인프레임 · Kiyo45/STRIP45 혼합 구성(NNFC AEP10)'],
      extras: []
    },
    {
      id: 'c', chip: 'Kiyo C', name: '2300® Kiyo® C Series', short: 'Kiyo C Series', badge: '2300 Kiyo C',
      era: '2008~', node: '3x nm~', platform: '2300e4 · 4-PM', mark: '2300 e4',
      pm: 4, lp: 3, efem: 'classic', top: 'c', gas: 'rack', rfpp: 4, tower: 3,
      accent: '#1597a3', accent2: '#0f6e78', stripe: 'teal',
      panels: 'lightGrey', chamberPanel: 'white', rfppColor: 'lightGrey',
      coil: 'dual', escZones: 2, injector: 'center-edge', matchSize: 'std', gasLines: 6,
      year: 2008,
      blurb: '4세대 Kiyo("C" = Control/CD). 1nm CDU·Radial Tuning을 위해 내외측 TCP 코일 전류비(TCU) 제어와 Center/Edge 듀얼존 가스 분배를 표준화.',
      apps: ['더블 패터닝', 'HK/MG', '하드마스크', 'STI'],
      samsung: '3x nm DRAM 커패시터·게이트 리세스와 낸드 하드마스크 식각의 주력 세대.',
      sig: ['라이트그레이 + 청록(Teal) 스트라이프', '노출형 동심 코일 커버 · TCU 박스', '듀얼 코일 · 2-zone ESC'],
      extras: ['tcu']
    },
    {
      id: 'e', chip: 'Kiyo E', name: '2300® Kiyo® E Series', short: 'Kiyo E Series', badge: '2300 Kiyo E',
      era: '2010~', node: '32/22 nm~', platform: '2300e4 · 4-PM', mark: '2300 e4',
      pm: 4, lp: 3, efem: 'classic', top: 'e', gas: 'rack', rfpp: 4, tower: 3,
      accent: '#2aa3c9', accent2: '#17718f', stripe: 'teal',
      panels: 'lightGrey', chamberPanel: 'white', rfppColor: 'lightGrey',
      coil: 'dual', escZones: 4, injector: 'center-edge', matchSize: 'tall', gasLines: 8,
      year: 2010,
      blurb: '4세대 "Enhanced". 32/22nm 멀티패터닝(SADP/SAQP) 대응으로 펄스 플라즈마와 고속 매칭 네트워크(대형 매처박스), 고속 가스 스위칭용 직결 인젝터를 도입.',
      apps: ['멀티패터닝', 'FinFET 초기', '게이트', 'STI'],
      samsung: '28/20nm DRAM·낸드 세대의 멀티패터닝 스페이서·게이트 식각에 широко 투입.',
      sig: ['청록 스트라이프 + 대형(1.5×) 매처박스', '아치형 RF 동축 케이블 하네스', '4-zone ESC · 돔 윈도우'],
      extras: ['coax']
    },
    {
      id: 'f', chip: 'Kiyo F', name: '2300® Kiyo® F Series', short: 'Kiyo F (FT/FX)', badge: '2300 Kiyo F',
      era: '2014~', node: '1x nm~ · 3D NAND', platform: '2300e4 / e5 · 4-PM', mark: '2300 e4',
      pm: 4, lp: 3, efem: 'classic', top: 'f', gas: 'jets', rfpp: 4, tower: 3,
      accent: '#e08a2e', accent2: '#9a5a16', stripe: 'orange',
      panels: 'lightGrey', chamberPanel: 'white', rfppColor: 'lightGrey',
      coil: 'dual', escZones: 4, injector: 'center-edge', matchSize: 'std', gasLines: 12,
      year: 2015,
      blurb: '3D NAND·DRAM 메모리 부흥의 주력기. Hydra™ Uniformity System(마이크로존 보정) + MMP(Mixed-Mode Pulsing) + ALE. 3D NAND 스태어케이스·HAR 마스크 오픈, DRAM HAR 게이트·메탈 리세스 Tool of Record.',
      apps: ['3D NAND 스태어케이스', 'HAR 채널 마스크 오픈', 'DRAM HAR 게이트', '메탈 리세스', 'ALE'],
      samsung: '모든 주요 메모리 업체의 3D NAND 스태어케이스·HAR 마스크 오픈과 DRAM HAR 게이트에 Tool of Record로 대량 투입.',
      sig: ['Hydra™ 스파이더 하네스(8소 히터 커넥터)', '4-zone ESC 컬러 코드 히터 블록', 'JetStream 가스박스 · 오렌지/청록 상태등'],
      extras: ['hydra', 'spider']
    },
    {
      id: 'gx', chip: 'Kiyo G · GX', name: '2300® Kiyo® GX', short: 'Kiyo GX (ARIA Presto)', badge: '2300 Kiyo GX',
      era: '2018~2021', node: '5/7/10 nm · FinFET', platform: '2300e6 · 6-PM', mark: '2300 e6',
      pm: 6, lp: 4, efem: 'n2', top: 'gx', gas: 'jts2', rfpp: 6, tower: 4,
      accent: '#8a7dff', accent2: '#4a3fc4', stripe: 'violet',
      panels: 'white', chamberPanel: 'white', rfppColor: 'white',
      coil: 'dual', escZones: 8, injector: 'hdc', matchSize: 'presto', gasLines: 16,
      year: 2019,
      blurb: '2300e6 6-챔버 고생산성 아키텍처의 최상위 모델. ARIA Presto TCP·EPC 온도제어 윈도우, Hydra G ESC, Corvus T 에지링, Aegis(BTBAS), JetStream 2(SHB 16+1), 통합 2700 L/s TMP.',
      apps: ['FinFET 핀/게이트', 'SAC', 'DRAM 1a/1b', '3D NAND 고생산성'],
      samsung: '파운드리 5/7/10nm FinFET 핀·더미게이트 식각과 메모리 최신 노드의 고생산성 라인에 투입.',
      sig: ['4-wide N2 Purge EFEM + 로드포트 4기', '6-챔버(좌2·우2·후2) + ARIA Presto 방열핀·팬 플리넘', 'R-O-G-B 4색 타워램프 ×2 · JetStream 2 · Aegis'],
      extras: ['aria', 'corvus', 'aegis', 'jets2']
    }
  ];

  /* ---------- shared part catalogue ---------- */
  const PARTS = {
    /* ---- cluster ---- */
    carrier: { ko: 'Carrier (FOUP) ×3', en: '300 mm Wafer Carrier — 1 Lot = 25 wafers',
      role: '25매 웨이퍼를 1 Lot 단위로 밀폐 반송하는 캐리어. 대기압 예비 Loading부에 올려지며 에어커튼으로 파티클 유입을 막는다.',
      specs: [['수량', '25매 = 1 Lot'], ['웨이퍼', '300 mm'], ['인터페이스', 'SEMI E47.1 / E84'], ['재질', '폴리카보네이트']], tag: '예비 Loading (a)' },
    loadport: { ko: 'Load Port (TDK TAS300 계열)', en: 'Load Port Module ×3',
      role: 'Carrier 도어를 열고 Slot 스캔·Robot 인출을 위한 스테이지. 전면 상태 LED로 투입 상태를 표시한다.',
      specs: [['대상', '300 mm FOUP'], ['제어', 'SEMI E84/E87 PIO'], ['표시', '운전·대기·알람 LED'], ['도어', '오프너 + 매핑']], tag: '예비 Loading (a)' },
    airCurtain: { ko: '에어커튼 (Air Curtain)', en: 'Clean Air Curtain',
      role: '예비 Loading부(대기압) 개구부에 하향 청정 기류를 만들어 미세 파티클이 내부로 들어오지 못하게 한다.',
      specs: [['방식', '대기압 상향/하향 기류'], ['여과', 'FFU 연동'], ['목적', '파티클 차단'], ['전원', 'CDA/FFU']], tag: '예비 Loading (a)' },
    efem: { ko: 'EFEM (Equipment Front End Module)', en: 'Atmospheric Mini-Environment',
      role: '대기압 예비 Loading부 외함. Carrier 3기와 Aligner, Slot 스캔 로봇이 들어 있으며 FFU 하향 기류로 청정을 유지한다.',
      specs: [['환경', 'ISO Class 1~3 (FFU)'], ['구성', 'Load Port + Robot + Aligner'], ['기능', 'Carrier 반송·인식'], ['용도', '진공 Load Lock 투입']], tag: '예비 Loading (a)' },
    ffu: { ko: 'FFU (Fan Filter Unit)', en: 'Fan Filter Unit ×3',
      role: 'EFEM 상단 팬 필터 유닛. ULPA 필터로 하향 청정 기류를 만든다.',
      specs: [['여과', 'ULPA 99.999% @0.1µm'], ['풍속', '0.3–0.5 m/s'], ['수량', '×3 (EFEM 폭)'], ['감시', '차압 센서']], tag: '예비 Loading (a)' },
    efemRobot: { ko: 'ATM Robot Arm + Slot 광센서', en: 'Atmospheric SCARA Robot & Optical Slot Scanner',
      role: 'Carrier 에서 웨이퍼를 꺼내 Aligner → Load Lock 순서로 옮긴다. 암에 부착된 광센서로 Carrier 를 상하 스캔해 빈 Slot 을 미리 인식한다.',
      specs: [['축', '4축 SCARA'], ['스캔', '광센서 Slot 매핑'], ['반복정밀도', '±0.1 mm'], ['엔드이펙터', '1~2 매']], tag: '예비 Loading (a)' },
    aligner: { ko: 'Aligner (광센서 정렬)', en: 'Wafer Aligner — Notch / Flat Zone',
      role: 'Notch 또는 Flat zone 을 광센서로 인식해 웨이퍼 방향을 항상 동일하게 정렬한 뒤 챔버로 보낸다.',
      specs: [['인식', 'Notch / Flat 광센서'], ['정렬도', '±0.1°'], ['방식', '회전 + 광센서'], ['위치', 'EFEM 내부']], tag: '예비 Loading (a)' },
    loadlock: { ko: 'Elevator Load Lock ×2 (+ Adixen 펌프)', en: 'Dual Elevator Load Lock & Adixen Dry Pumps',
      role: '대기압↔진공을 전환하는 승강식 로드락 2기. 스테이지(Elevator)로 높이를 맞추고, 하부 Adixen 드라이 펌프로 배기한다. TC 게이트는 닫힌 상태로 Pumping 후 개방한다.',
      specs: [['구조', 'Elevator 식 ×2 (A/B)'], ['하부 펌프', 'Adixen 드라이 펌프 ×2'], ['진공도', '< 10⁻² Torr (전환)'], ['게이트', '프론트/백 게이트 밸브']], tag: '진공 Loading (b)' },
    gateValve: { ko: 'VAT Gate Valve (게이트 밸브)', en: 'VAT® Gate Valve — Slit Valve',
      role: '로드락·TC·각 챔버 연결부의 웨이퍼 통로를 진공 차단하는 게이트 밸브. 웨이퍼가 지나갈 때만 열린다.',
      specs: [['제조', 'VAT 계열 게이트 밸브'], ['방식', '수평 슬라이드 밸브'], ['씰', '금속/엘라스토머 (Kalrez)'], ['통로', '300 mm 슬릿']], tag: '진공 Loading (b) / Transfer (c)' },
    vtm: { ko: 'Transfer Chamber (TC) + 전용 펌프', en: 'Vacuum Transfer Module & TC Pump',
      role: '중앙 팔각형 진공 이송 챔버. 상단 뷰포트로 내부가 보이며, 하부 TC 전용 펌프 1기로 베이스 압력을 유지한다.',
      specs: [['베이스 압력', '< 10⁻⁴ Torr'], ['포트', 'PM 4~6 + LL 2'], ['전용 펌프', 'TC Pump ×1'], ['상단', '뷰포트 + 매니폴드']], tag: 'Transfer (c)' },
    tmRobot: { ko: 'Transfer Arm (진공 로봇)', en: 'Vacuum Transfer Robot — Dual Arm',
      role: 'TC 중앙의 듀얼 암 진공 로봇. 로드락에서 웨이퍼를 받아 회전·신장해 각 챔버의 Lift Pin 위로 넘긴다.',
      specs: [['구조', '듀얼 암 (독립 회전)'], ['반송', '300 mm 웨이퍼'], ['자유도', '3축 + 승강'], ['진공', '고진공용']], tag: 'Transfer (c)' },
    kiyo: { ko: 'Kiyo ICP Chamber (PM)', en: 'Lam Research Kiyo® ICP Process Chamber',
      role: '사각 외곽 하우징 안에 원통형 Kiyo ICP 챔버가 들어 있다. 상부 Antenna(TCP 코일)+Window 로 RF를 유도 결합해 고밀도 플라즈마를 만든다.',
      specs: [['소스', 'TCP 13.56 MHz (ICP)'], ['바이어스', '13.56 MHz / 400 kHz'], ['압력', '2–100 mTorr'], ['웨이퍼', '300 mm']], tag: 'Chamber' },
    antenna: { ko: 'Antenna (TCP 코일) + Window', en: 'TCP Antenna Coil & Dielectric Window',
      role: '유전체 Window 위의 평면 나선 코일(내측/외측). Window 는 진공을 밀폐하면서 RF 전자계를 챔버 안 플라즈마로 전달한다.',
      specs: [['주파수', '13.56 MHz'], ['코일', '내측+외측 동심 이중 코일'], ['윈도우', '알루미나 (Al₂O₃)'], ['전력', '2–3 kW 급']], tag: 'Chamber' },
    matchbox: { ko: 'RF Power / Matchbox', en: 'TCP RF Match Network (13.56 MHz)',
      role: 'TCP 소스 RF 임피던스를 챔버 부하에 맞춰 반사 전력을 최소화하는 자동 매칭 네트워크. 가변 커패시터와 동축 급전이 들어 있다.',
      specs: [['주파수', '13.56 MHz'], ['임피던스', '50 Ω'], ['소자', '진공 가변 커패시터 ×2'], ['제어', '자동 튜닝 (E/F/V)']], tag: 'Chamber' },
    controlBoards: { ko: 'Control Boards (제어 보드)', en: 'Chamber Control Boards & Power Supplies',
      role: '챔버 I/O·히터·RF·센서를 제어하는 보드 랙과 전원장치. 챔버 하우징 측면 랙에 장착된다.',
      specs: [['구성', 'I/O·히터·RF 제어 보드'], ['전원', 'DC Power Supply'], ['통신', 'EtherCAT / RS-232'], ['위치', '챔버 측면 랙']], tag: 'Chamber' },
    gasCabinet: { ko: 'Gas Cabinet (MFC · Regulator)', en: 'Gas Cabinet — MFC / Regulator / Double Containment',
      role: '공정 가스를 유량 제어해 챔버로 보내는 가스 캐비닛. MFC(Hitachi 등)와 Regulator 로 유량을 맞추고, 유독가스는 이중 배관(Double Containment)으로 공급한다.',
      specs: [['MFC', 'Hitachi 계열 디지털 MFC'], ['가스', 'Cl₂·HBr·CF₄·O₂·Ar·SF₆ 등'], ['배관', '유독가스 이중 배관'], ['교체', 'Pumping/Purge 후 정비']], tag: 'Chamber' },
    epd: { ko: 'EPD + Gauge / Manometer', en: 'Endpoint Detector & Capacitance Manometer',
      role: '식각 종료 시점을 검출하는 EPD(광학/간섭계)와 챔버 압력을 측정하는 Gauge·Manometer. APC 밸브 제어의 피드백이 된다.',
      specs: [['EPD', 'OES(광학) / 간섭계'], ['압력계', '정전용량 마노미터 (mTorr)'], ['제어', 'APC 밸브 피드백'], ['온도', '가열식 80 °C']], tag: 'Chamber' },
    chamberPump: { ko: 'Chamber Pump (Adixen + TMP)', en: 'Chamber Exhaust — Adixen Dry Pump & Edwards STP TMP',
      role: '챔버 배기 계통. APC 아래 터보분자펌프(Edwards STP)와 Adixen 드라이 펌프가 직렬로 연결되어 고진공을 만든다.',
      specs: [['TMP', 'Edwards STP (GX: 2700 L/s)'], ['드라이 펌프', 'Adixen (백킹)'], ['베이스 압력', '< 10⁻⁶ Torr'], ['포라인', '드라이 펌프 연결']], tag: 'Chamber' },
    apc: { ko: 'APC Valve (압력 제어)', en: 'Automatic Pressure Control — Pendulum / Throttle Valve',
      role: '챔버 압력을 mTorr 단위로 실시간 제어하는 스로틀/펜듈럼 밸브. 챔버 배기구와 TMP 사이에 위치한다.',
      specs: [['제어', '2–100 mTorr'], ['방식', '펜듈럼 / 스로틀'], ['위치', '챔버–TMP 상류'], ['응답', '< 1 s']], tag: 'Chamber' },
    controlPanel: { ko: 'Control Panel (PC · 모니터 · 키보드)', en: 'Operator Control Panel & Power Supply',
      role: '오퍼레이터가 설비를 조작하는 제어 패널. 모니터 아래 PC·키보드, 위쪽에 전원장치(Power Supply)가 있으며 전면 E-stop 버튼이 있다.',
      specs: [['표시', '레시피·알람·상태 HMI'], ['입력', '터치 + 키보드'], ['상단', 'Power Supply'], ['안전', 'E-stop (노랑/빨강)']], tag: 'Control' },
    tower: { ko: 'Signal Tower (신호 타워)', en: 'Signal Tower Lamp — R-O-G-B',
      role: '설비 상태를 표시하는 다단 신호등. 운전(녹)·경고(황)·알람(적)·통신(청)으로 상태를 알린다.',
      specs: [['표시', 'R-O-G-B 4단 (GX)'], ['위치', 'EFEM 상단'], ['점등', '운전/대기/알람'], ['버저', '내장']], tag: 'Control' },
    rfpp: { ko: 'RF Power Panel (RFPP)', en: 'RF Power Delivery & Distribution Cabinet',
      role: '챔버별 RF 제너레이터를 수용한 RFPP 캐비닛. 냉각팬·차단기·온도 표시(180°C)와 E-stop 이 있으며 상단에서 동축 케이블로 매치박스로 급전한다.',
      specs: [['채널', '챔버당 1기 (4~6기)'], ['위치', '설비 후면'], ['냉각', '강제 공랭 팬'], ['표시', '온도계·차단기·E-stop']], tag: 'RF' },
    biasmatch: { ko: 'Bias Match (RF Bias 매칭 네트워크)', en: 'RF Bias Matching Network — 13.56 MHz / 400 kHz',
      role: 'Cb 하부 오픈 프레임 안에서 GEN(바깥 인출형 제너레이터)과 챔버 하부 전극(ESC) 사이에 자리한 Bias RF 매칭 네트워크. 진공 가변 캐패시터 2기와 고전류 구리 스트랩으로 50 Ω 제너레이터 출력을 플라즈마 부하에 정합한다. 전력 흐름: GEN(LVBP/HVBP) → Bias Match → 하부 전극(ESC).',
      specs: [['전력 흐름', 'GEN(LVBP/HVBP) → Bias Match → ESC 하부 전극'], ['주파수', '13.56 MHz 또는 400 kHz (버전별)'], ['구성', '진공 가변 캐패시터 ×2 · 고전류 구리 스트랩'], ['위치', 'Cb 하부 오픈 프레임 (GEN 바로 뒤 · ESC 아래)']], tag: 'RF / Bias' },
    gencover: { ko: 'Generator 보호 커버 (탈착식)', en: 'Removable Generator Cover — L-cutout, U-handles',
      role: '제너레이터 바깥의 흰색 L자형 컷아웃 보호 커버. 양옆 은색 U자 손잡이로 바닥 슬라이드 레일 위에서 잡아당겨 탈착한다. 커버를 떼면(‘GEN 커버’ 버튼) 안쪽의 실제 금속 섀시 제너레이터(LVBP 또는 HVBP)가 드러난다.',
      specs: [['형태', '흰색 L자형 컷아웃 커버 · 상단 뒤쪽 개방'], ['손잡이', '은색 U자 손잡이 양옆 2개'], ['장착', '바닥 슬라이드 레일 브래킷 위 인출식'], ['내부', '커버 탈착 시 LVBP / HVBP 본체 노출']], tag: 'RF / Bias' },
    biasgen: { ko: 'Bias Generator (LVBP / HVBP)', en: 'Pull-out Bias RF / ESC Generator — LVBP vs HVBP',
      role: 'Cb 타워 앞쪽 하부 바닥 슬라이드 레일에 인출 가능한 Bias 제너레이터. 양옆 은색 U자 손잡이로 당겨 정비한다. LVBP는 콤팩트한 표준 인출형 하우징 + 표준 동축 케이블, HVBP는 더 깊고 높은 고전압 절연 섀시 + 상단 냉각 핀 · 바이패스 캐패시터 · 고압 DIN 커넥터 · 강화 수냉 호스다.',
      specs: [['종류', 'LVBP (저전압) / HVBP (고전압)'], ['위치', 'Cb 앞쪽 하부 · 바닥 슬라이드 레일'], ['인출', 'U자형 은색 손잡이 양옆 2개'], ['용도', 'Logic/Conductor 식각 ↔ HAR 3D NAND/DRAM 펄스 바이어스']], tag: 'RF / Bias' },
    jets: { ko: 'Gas Box (JetStream) / 가스 타워', en: 'JetStream Gas Delivery Box',
      role: '챔버 옆에 밀착된 가스박스 타워. MFC 라인을 다수 탑재하고 각 챔버 상부 인젝터로 배관을 보낸다.',
      specs: [['방식', 'JetStream'], ['라인', '챔버당 4~12 라인'], ['MFC', '디지털 MFC'], ['배관', '가열·이중 배관']], tag: 'Gas' },
    aria: { ko: 'ARIA Presto TCP · EPC Window', en: 'ARIA Presto TCP Source & Temperature-Controlled Window',
      role: 'GX의 신형 TCP 소스. 윈도우 상부 방열핀과 대형 팬 플리넘으로 EPC Window 온도를 제어해 고전력에서도 윈도우를 안정시킨다.',
      specs: [['소스', 'ARIA Presto TCP'], ['윈도우', 'EPC 온도제어 (-385)'], ['냉각', '방열핀 + 팬 플리넘'], ['매치', 'ARIA Presto Match']], tag: 'GX' },
    corvus: { ko: 'Corvus T 에지링 어셈블리', en: 'Corvus T Plasma Sheath Tuning & Robot Edge Ring',
      role: '웨이퍼 외곽의 플라즈마 시스를 조정하는 Corvus T 링. 로봇이 챔버를 열지 않고 소모성 에지링을 교체한다.',
      specs: [['에지링', 'Corvus T (TES 2.5)'], ['기능', '에지 시스 튜닝'], ['교체', '로봇 자동 교체'], ['효과', '외곽 다이 수율 ↑']], tag: 'GX' },
    aegis: { ko: 'Aegis (BTBAS) 모듈', en: 'Aegis Process Module — BTBAS',
      role: 'GX 챔버 측면의 소형 전구체 공급 모듈. BTBAS 가스를 선택비 보호막 형성에 공급한다.',
      specs: [['전구체', 'BTBAS'], ['가열', '비가열 웰드먼트'], ['위치', '챔버 측면 상단'], ['제어', 'EtherCAT']], tag: 'GX' },
    n2efem: { ko: 'N2 Purge EFEM (4-wide)', en: 'N2 Purge EFEM — 4-Wide Front Fascia',
      role: 'N2 퍼지가 적용된 4-wide EFEM. 로드포트 4기와 하부 25-slot 버퍼·Aligner 를 수용한다.',
      specs: [['로드포트', '×4 (J1)'], ['퍼지', 'N2 Purge'], ['버퍼', '25-slot (Lower)'], ['정렬', 'Advanced Aligner']], tag: 'GX' },
    /* ---- chamber ---- */
    coil: { ko: 'TCP 안테나 코일', en: 'TCP Antenna Coil (Inner / Outer)',
      role: '유전체 윈도우 위 평면 이중 나선 코일. 13.56 MHz RF를 유도 결합해 고밀도 토로이달 플라즈마를 만든다. 내외측 코일 전류비로 균일도를 튜닝한다.',
      specs: [['주파수', '13.56 MHz'], ['형태', '평면 이중 나선 (내/외측)'], ['전력', '2–3 kW 급'], ['냉각', '수랭 구리']], tag: 'Source' },
    window: { ko: 'Window (진공 밀폐 유전체)', en: 'Dielectric Power Window (Al₂O₃ / Quartz)',
      role: '코일과 챔버 사이의 유전체 창. 진공을 밀폐하면서 RF 전자계를 통과시킨다. 온도 제어(히터/블로어)로 안정적인 유전율을 유지한다.',
      specs: [['재질', '알루미나 (Al₂O₃) / 쿼츠'], ['두께', '15–25 mm'], ['유전율', 'εr ≈ 9.8'], ['기능', 'RF 투과 + 진공 격벽']], tag: 'Source' },
    gasInjector: { ko: 'Gas Injector (Center / Edge)', en: 'Multi-Zone Gas Injector — Center & Edge',
      role: '중앙 노즐이 코일 중앙 홀을 지나 윈도우 중앙을 관통하고, 외곽 링 노즐이 상부 라이너 둘레에서 분사한다. Center/Edge 유량으로 패턴 로딩을 보정한다.',
      specs: [['존', 'Center + Edge (버전별 2~8존)'], ['가스', 'Cl₂·HBr·CF₄·O₂·Ar·SF₆'], ['분사', '중앙 노즐 + 외곽 링 홀'], ['공급', 'Gas Cabinet MFC']], tag: 'Gas' },
    plasma: { ko: 'Plasma Confinement Zone', en: 'Toroidal High-Density Plasma Zone',
      role: '웨이퍼 위 토로이달 고밀도 플라즈마. 이온과 라디칼이 표면과 반응해 이방성 식각이 진행된다.',
      specs: [['밀도', '10¹¹–10¹² cm⁻³'], ['압력', '2–100 mTorr'], ['화학종', '이온 + 중성 라디칼'], ['식각', '이방성 · 선택비 제어']], tag: 'Process' },
    wafer: { ko: '300 mm Silicon Wafer', en: '300 mm Silicon Wafer',
      role: '300mm 실리콘 웨이퍼. ESC에 정전 흡착되어 식각 대상 표면을 이룬다.',
      specs: [['직경', '300 mm'], ['두께', '~775 µm'], ['노치', '300mm 표준 노치'], ['온도', 'ESC 냉각 제어']], tag: 'Process' },
    confinementRing: { ko: 'Confinement Ring (에지링)', en: 'Confinement / Focus Ring + Cover & Insulator Ring',
      role: '웨이퍼 외곽의 플라즈마를 가두고 시스를 평탄하게 만드는 소모성 링. 2~3단(Confinement · Cover · Insulator)으로 구성되며 균일도(Uniformity)의 핵심이다.',
      specs: [['재질', 'Si / 쿼츠 / SiC'], ['구조', '2~3단 스텝 링'], ['기능', '시스 평탄화 · ESC 보호'], ['수명', '소모품 (마모 보정)']], tag: 'Process' },
    esc: { ko: 'ESC (세라믹 정전척 · 하부 전극)', en: 'Electrostatic Chuck — Ceramic Surface Lower Electrode',
      role: '세라믹 표면의 정전척(하부 전극). 웨이퍼를 정전력으로 고정하고, He 백사이드 냉각과 바이어스 RF(13.56 MHz / 400 kHz)를 인가한다. 캔틸레버 암 위에 지지된다.',
      specs: [['표면', '세라믹 (Johnsen–Rahbek)'], ['바이어스', '13.56 MHz / 400 kHz'], ['온도', '-20 ~ 60 °C (다존 히터)'], ['냉각', 'He 백사이드 (수 Torr)']], tag: 'Process' },
    liftPin: { ko: 'Lift Pin ×3', en: 'Wafer Lift Pins — 3 Pin',
      role: 'ESC 안에 있는 핀 3개가 상승해 웨이퍼를 받아주고, 로봇 암이 빠진 뒤 하강해 ESC 위에 웨이퍼를 내려놓는다.',
      specs: [['수량', '3개 (120° 간격)'], ['동작', '상승 → 인수 → 하강'], ['구동', 'Actuator (ADVCI)'], ['재질', '세라믹/알루미나']], tag: 'Process' },
    chamberBody: { ko: 'Chamber Body · Liner · 외곽 하우징', en: 'Symmetric Al Chamber, ACC Coated Liner & Square Outer Housing',
      role: '대칭형 알루미늄 진공 챔버와 ACC 코팅 라이너, 그리고 이를 감싸는 네모난 외곽 하우징. 플루오린/염소 플라즈마 내식성과 벽 온도 제어가 핵심이다.',
      specs: [['재질', 'Al 합금 + ACC/Y₂O₃ 코팅 라이너'], ['진공', '< 10⁻⁶ Torr (베이스)'], ['벽 온도', '60–80 °C 제어'], ['하우징', '사각 클린 커버']], tag: 'Chamber' },
    heaterZones: { ko: 'Hydra™ 마이크로존 히터', en: 'Hydra Uniformity System — Micro-Zone Heaters',
      role: '웨이퍼를 여러 미세 구역(방사형·방위각)으로 나눠 온도를 국부 제어하는 Hydra™ 시스템. 인입 패턴 편차를 보정해 CD 균일도를 높인다.',
      specs: [['구역', '방사형 + 방위각 마이크로존'], ['목적', 'CD 균일도 보정'], ['배선', '8소 스파이더 하네스'], ['제어', '구역별 독립']], tag: 'F/G' },
    controlBoards: { ko: 'Control Boards (제어 보드)', en: 'Chamber Control Boards & Power Supplies',
      role: '챔버 I/O·히터·RF·센서를 제어하는 보드 랙과 전원장치.',
      specs: [['구성', 'I/O·히터·RF 보드'], ['전원', 'DC Power Supply'], ['통신', 'EtherCAT'], ['위치', '챔버 측면 랙']], tag: 'Chamber' }
  };

  /* ---------- helpers ---------- */
  function addShadowNode(sc, x, z, rx, rz, op) {
    const m = mat({ mode: 2, alpha: op === undefined ? 0.5 : op, blend: 1, depthWrite: false, pick: false, spec: 0 });
    addN(sc, 'shadow_' + (sc._shadowN = (sc._shadowN || 0) + 1), null, m, (g) => {
      g.place([x, 0.004, z], [0, 0, 0], [rx, 1, rz]);
      g.disc(1, 0, 24, true);
    }, { pick: false });
  }
  function Scene() {
    this.nodes = [];
    this.pickMap = {};
    this._names = new Set();
    this.particles = [];
    this.lines = null;
    this.view = null;
  }
  Scene.prototype.add = function (n) {
    if (this._names.has(n.name)) throw new Error('duplicate node: ' + n.name);
    this._names.add(n.name);
    n.pos = n.pos || [0, 0, 0];
    n.rot = n.rot || [0, 0, 0];
    n.scale = n.scale || [1, 1, 1];
    n.parent = n.parent || null;
    n.basePos = (n.basePos || n.pos).slice();
    n.baseRot = n.rot.slice();
    n.explode = n.explode || [0, 0, 0];
    if (n.pick === undefined) n.pick = true;
    if (n.geo && !n.mat) n.mat = null;
    this.nodes.push(n);
    return n;
  };
  Scene.prototype.root = function (name, pos, rot) {
    return this.add({ name, geo: null, mat: null, pos: pos || [0, 0, 0], rot: rot || [0, 0, 0], pick: false, root: true });
  };
  Scene.prototype.node = function (name) { return this.nodes.find((n) => n.name === name) || null; };

  function addN(sc, name, part, material, build, opts) {
    opts = opts || {};
    const g = new Geo();
    build(g);
    return sc.add({
      name, part: part || null, geo: g, mat: material,
      pos: opts.pos || [0, 0, 0], rot: opts.rot || [0, 0, 0], scale: opts.scale || [1, 1, 1],
      parent: opts.parent || null, pick: opts.pick !== false, explode: opts.explode || [0, 0, 0],
      visibleFn: opts.visibleFn || null, visible: opts.visible !== false, tag: opts.tag || null
    });
  }

  function makeLabels(ctx) {
    const cache = new Map();
    return {
      get(key, spec) {
        if (cache.has(key)) return cache.get(key);
        const tex = ctx.makeLabel(spec);
        const m = mat({ mode: 4, tex, blend: 1, depthWrite: false, pick: false, alpha: spec.alpha === undefined ? 1 : spec.alpha, glow: spec.glow || 1 });
        cache.set(key, m);
        return m;
      }
    };
  }

  /* label decal (local XY plane facing +Z) */
  function addLabel(sc, ctx, name, part, key, spec, pos, rot, w, h, opts) {
    const m = ctx.labels.get(key, spec);
    return addN(sc, name, part, m, (g) => g.decal(w, h), Object.assign({ pos, rot: rot || [0, 0, 0], pick: false }, opts || {}));
  }

  /* ---------- materials ---------- */
  function makeMaterials() {
    const st = (o) => (o && o.state) || {};
    const plasmaVal = (o) => { const s = st(o); return s.plasma === undefined ? 1 : s.plasma; };
    const M = {};
    M.paint = mat({ spec: 0.10, shin: 14, rim: 0.10, rimColor: [0.62, 0.72, 0.86] });
    M.paintGloss = mat({ spec: 0.26, shin: 38, rim: 0.16, rimColor: [0.62, 0.72, 0.86] });
    M.metal = mat({ spec: 0.55, shin: 60, rim: 0.30, rimColor: [0.62, 0.78, 0.95] });
    M.metalDark = mat({ spec: 0.45, shin: 50, rim: 0.28, rimColor: [0.5, 0.65, 0.9] });
    M.copper = mat({ spec: 0.72, shin: 72, rim: 0.32, rimColor: [1.0, 0.62, 0.35], emissive: [0.35, 0.16, 0.42],
      glow: (t, o) => 1 + plasmaVal(o) * (1.55 + 0.25 * Math.sin(t * 9.0)) });
    M.rubber = mat({ spec: 0.05, shin: 8, rim: 0.05 });
    M.glass = mat({ spec: 0.9, shin: 90, rim: 0.55, rimColor: [0.65, 0.85, 1.0], alpha: 0.15, blend: 1, depthWrite: false });
    M.foup = mat({ spec: 0.75, shin: 70, rim: 0.5, rimColor: [0.75, 0.88, 1.0], alpha: 0.58, blend: 1, depthWrite: false });
    M.viewport = mat({ spec: 0.85, shin: 100, rim: 0.6, rimColor: [0.7, 0.86, 1.0], alpha: 0.22, blend: 1, depthWrite: false });
    M.window = mat({ spec: 0.5, shin: 70, rim: 0.42, rimColor: [0.62, 0.86, 1.0], alpha: 0.5, blend: 1, depthWrite: false });
    M.plasma = mat({ mode: 1, alpha: 0.95, blend: 2, depthWrite: false, glow: plasmaVal, pick: false });
    M.plasmaSoft = mat({ mode: 1, alpha: 0.42, blend: 2, depthWrite: false, glow: plasmaVal, pick: false });
    M.plasmaCore = mat({ mode: 1, alpha: 0.75, blend: 2, depthWrite: false, glow: plasmaVal, pick: false });
    M.shadow = mat({ mode: 2, alpha: 0.58, blend: 1, depthWrite: false, pick: false, spec: 0 });
    const led = (r, g, b, fn) => mat({ emissive: [r, g, b], glow: fn, spec: 0.3, shin: 30, rim: 0.12 });
    M.ledGreen = led(0.10, 0.85, 0.35, (t) => 0.85 + 0.22 * Math.sin(t * 2.2));
    M.ledAmber = led(0.95, 0.55, 0.05, (t, o) => (st(o).transfer ? (0.5 + 0.5 * Math.sin(t * 9)) * 1.5 : 0.55));
    M.ledRed = led(0.95, 0.12, 0.08, () => 0.85);
    M.ledCyan = led(0.10, 0.70, 0.95, (t) => 0.88 + 0.2 * Math.sin(t * 3.1));
    M.ledBlue = led(0.15, 0.40, 0.95, (t) => 0.8 + 0.15 * Math.sin(t * 1.7));
    M.ledOff = mat({ emissive: [0.02, 0.02, 0.02], spec: 0.2, shin: 20 });
    M.screen = (tex) => mat({ mode: 4, tex, blend: 0, depthWrite: true, pick: false, glow: 1, spec: 0 });
    M.unlit = (tex) => mat({ mode: 4, tex, blend: 1, depthWrite: false, pick: false, glow: 1 });
    return M;
  }

  /* ---------- grid lines ---------- */
  function makeGrid(size, step, y) {
    const pos = [], col = [];
    const major = [0.32, 0.55, 0.75], minor = [0.16, 0.28, 0.42];
    const n = Math.floor(size / step);
    for (let i = -n; i <= n; i++) {
      const v = i * step;
      const isMajor = i % 4 === 0;
      const c = isMajor ? major : minor;
      pos.push([v, y, -size], [v, y, size]);
      col.push(c, c);
      pos.push([-size, y, v], [size, y, v]);
      col.push(c, c);
    }
    return { pos, col };
  }

  /* ================================================================== *
   *  CLUSTER TOOL BUILDER
   * ================================================================== */
  function buildCluster(ver, ctx, M) {
    const sc = new Scene();
    const R = (name, pos, rot) => sc.root(name, pos, rot);
    const panelCol = ver.panels === 'ivory' ? P.ivory : (ver.panels === 'lightGrey' ? P.lightGrey : P.white);
    const panelCol2 = ver.panels === 'ivory' ? P.beige : (ver.panels === 'lightGrey' ? P.white2 : P.white2);
    const accent = ver.accent, accent2 = ver.accent2;
    const isN2 = ver.efem === 'n2';
    const LP = ver.lp, PM = ver.pm;
    const lpSpacing = 0.70;
    const lpX = [];
    for (let i = 0; i < LP; i++) lpX.push((i - (LP - 1) / 2) * lpSpacing);
    const lpMid = lpX[Math.floor(LP / 2)];
    const Wefem = LP * lpSpacing + 0.24;
    const Z_EFEM_BACK = 1.02, Z_EFEM_FRONT = 1.66, Z_EFEM_C = 1.34;
    const Y_WAFER = 1.02;
    const efemBaseY = 0.90;

    /* ---------- floor & shadows ---------- */
    sc.lines = makeGrid(7, 0.5, 0.002);
    addN(sc, 'floor', null, mat({ spec: 0.12, shin: 20, rim: 0, tint: [1, 1, 1] }), (g) => {
      g.color('#0d1219');
      g.quadN([-12, 0, -12], [12, 0, -12], [12, 0, 12], [-12, 0, 12], 0, 1, 0);
    }, { pick: false, name: 'floor' });

    // We'll add shadows as horizontal discs with radial uv (mode 2 uses disk uv 0..1)
    const addShadow = (x, z, rx, rz, op) => addShadowNode(sc, x, z, rx, rz, op);

    /* ---------- VTM (Transfer Chamber) ---------- */
    const R_VTM = ver.id === 'gx' ? 0.74 : 0.70;
    const APO = R_VTM * Math.cos(22.5 * DEG);
    const vtmRoot = R('vtm_root', [0, 0, 0], [0, 0, 0]);
    const octPts = (r, s) => {
      const pts = [];
      for (let k = 0; k < 8; k++) {
        const a = k * 45 * DEG;
        pts.push([r * Math.cos(a), r * Math.sin(a)]);
      }
      return pts.map((p) => [p[0] * (s ? s[0] : 1), p[1] * (s ? s[1] : 1)]);
    };
    const vtmY0 = 0.62, vtmY1 = 1.24;
    // VTM body (octagonal prism)
    addN(sc, 'vtm_body', 'vtm', M.metal, (g) => {
      g.color(P.alu); g.prism(octPts(R_VTM), vtmY0, vtmY1);
      g.color(P.aluDark); g.prism(octPts(R_VTM * 0.985), vtmY1, vtmY1 + 0.03);
    }, { parent: 'vtm_root' });
    // VTM top lid + viewport + clamps + manifold
    addN(sc, 'vtm_lid', 'vtm', M.metal, (g) => {
      g.color(P.aluDark);
      for (let k = 0; k < 8; k++) {
        const a = (22.5 + 45 * k) * DEG;
        g.place([Math.cos(a) * APO * 0.93, vtmY1 + 0.055, Math.sin(a) * APO * 0.93], [0, -a + Math.PI / 2, 0], [1, 1, 1]);
        g.box(0.10, 0.05, 0.05, 0.008);
        g.pop();
      }
      g.color(P.steel); g.cyl(0.27, 0.035, 32); // flange ring (will be under glass)
    }, { parent: 'vtm_root', pos: [0, vtmY1 + 0.03, 0] });
    addN(sc, 'vtm_viewport_frame', 'vtm', M.metal, (g) => {
      g.color(P.aluDark); g.annulus(0.25, 0.20, 0.035, 36);
    }, { parent: 'vtm_root', pos: [0, vtmY1 + 0.06, 0] });
    addN(sc, 'vtm_viewport_glass', 'vtm', M.viewport, (g) => {
      g.color(P.glassTint); g.disc(0.202, 0.012, 36, true);
    }, { parent: 'vtm_root', pos: [0, vtmY1 + 0.075, 0] });

    // VTM manifold pipes on top
    addN(sc, 'vtm_pipes', 'vtm', M.metal, (g) => {
      g.color(P.pipeSteel);
      g.tube([[0.20, vtmY1 + 0.08, -0.20], [0.30, vtmY1 + 0.16, -0.26], [0.38, vtmY1 + 0.14, -0.42], [0.36, vtmY1 - 0.30, -0.52]], 0.022, 8, false);
      g.tube([[-0.21, vtmY1 + 0.08, 0.18], [-0.33, vtmY1 + 0.15, 0.22], [-0.42, vtmY1 + 0.10, 0.06], [-0.44, vtmY1 - 0.30, 0.02]], 0.02, 8, false);
      g.color(P.aluDark); g.cyl(0.05, 0.10, 16);
    }, { parent: 'vtm_root', pos: [0, vtmY1 + 0.055, 0], part: 'vtm' });

    // VTM label on top lid
    addLabel(sc, ctx, 'vtm_label', 'vtm', 'vtm', { w: 256, h: 72, lines: [{ text: 'TRANSFER CHAMBER', font: '700 30px "Barlow Condensed", sans-serif', color: '#26303c' }], bg: '#c9ced4' },
      [0, vtmY1 + 0.058, 0.40], [-Math.PI / 2, 0, 0], 0.30, 0.085, { parent: 'vtm_root' });

    // TC pump under VTM
    addN(sc, 'vtm_pump', 'vtm', M.metalDark, (g) => {
      g.color(P.steelDark); g.cyl(0.13, 0.26, 20);
      g.color(P.aluDark);
      for (let i = 0; i < 3; i++) g.annulus(0.155, 0.125, 0.018, 20).translate(0, 0.04 + i * 0.06, 0);
      g.color(P.steelDark); g.cyl(0.05, 0.5, 12);
    }, { parent: 'vtm_root', pos: [0, 0.10, -0.30], part: 'vtm' });
    addN(sc, 'vtm_pump_stand', 'vtm', M.paint, (g) => {
      g.color(P.darkGrey); g.box(0.62, 0.05, 0.42, 0.01);
    }, { parent: 'vtm_root', pos: [0, vtmY0 - 0.03, 0], part: 'vtm' });

    /* ---------- Load Locks (Elevator LL A/B) ---------- */
    const LL_DEFS = [
      { key: 'A', ang: 67.5, side: 1 },
      { key: 'B', ang: 112.5, side: -1 }
    ];
    const llInfo = [];
    for (const ll of LL_DEFS) {
      const a = ll.ang * DEG;
      const nx = Math.cos(a), nz = Math.sin(a);
      const cx = nx * (APO + 0.22), cz = nz * (APO + 0.22);
      llInfo.push({ cx, cz, yaw: Math.PI / 2 - a, nx, nz, ang: ll.ang, key: ll.key, side: ll.side });
      const rn = 'll' + ll.key;
      R(rn, [cx, 0, cz], [0, Math.PI / 2 - a, 0]);
      // LL chamber box 0.44 (x) x 0.50 (y) x 0.44 (z) centered y 0.98
      addN(sc, rn + '_body', 'loadlock', M.paintGloss, (g) => {
        g.color(P.alu); g.box(0.44, 0.46, 0.44, 0.03);
        g.color(P.aluDark); g.box(0.46, 0.04, 0.46, 0.01); // band
      }, { parent: rn, pos: [0, 0.98, 0] });
      // top window
      addN(sc, rn + '_win_frame', 'loadlock', M.metal, (g) => {
        g.color(P.aluDark); g.cyl(0.135, 0.02, 24);
      }, { parent: rn, pos: [0, 1.21, 0] });
      addN(sc, rn + '_win', 'loadlock', M.viewport, (g) => {
        g.color(P.glassTint); g.cyl(0.105, 0.008, 24);
      }, { parent: rn, pos: [0, 1.225, 0] });
      // door frame front (-Z toward VTM) and back (+Z toward EFEM) with slit
      addN(sc, rn + '_slit_front', 'gateValve', M.metalDark, (g) => {
        g.color(P.aluDark); g.box(0.36, 0.075, 0.035, 0.008);
        g.color(P.glassTint); g.box(0.30, 0.03, 0.02, 0.004);
        g.color(P.aluDark); g.box(0.36, 0.075, 0.035, 0.008).translate(0, 0, 0.003);
      }, { parent: rn, pos: [0, Y_WAFER, -0.225] });
      addN(sc, rn + '_slit_back', 'gateValve', M.metalDark, (g) => {
        g.color(P.aluDark); g.box(0.36, 0.075, 0.035, 0.008);
        g.color(P.aluDark); g.cyl(0.02, 0.10, 10);
      }, { parent: rn, pos: [0, Y_WAFER, 0.225] });
      // Elevator stage under LL + Adixen pump
      addN(sc, rn + '_elev', 'loadlock', M.metalDark, (g) => {
        g.color(P.steelDark); g.cyl(0.09, 0.42, 16);
        g.color(P.steel); g.cyl(0.13, 0.02, 16);
        g.color(P.steel); g.cyl(0.13, 0.02, 16);
      }, { parent: rn, pos: [0, 0.32, 0] });
      addN(sc, rn + '_adixen', 'loadlock', M.paint, (g) => {
        g.color(P.white2); g.box(0.40, 0.26, 0.34, 0.03);
        g.color(P.darkGrey); g.box(0.42, 0.03, 0.36, 0.006);
        g.color(P.steelDark); g.cyl(0.07, 0.05, 16).translate(-0.11, 0.26, -0.05);
      }, { parent: rn, pos: [0, 0.20, 0] });
      addLabel(sc, ctx, rn + '_lbl', 'loadlock', 'll_' + ll.key, { w: 220, h: 90, lines: [{ text: 'LL ' + ll.key, font: '700 44px "Barlow Condensed", sans-serif', color: '#1d2630' }], bg: '#d7dbe0', radius: 6 },
        [0, 1.10, 0.221], [0, 0, 0], 0.16, 0.065, { parent: rn });
      // status LED
      addN(sc, rn + '_led', 'loadlock', M.ledCyan, (g) => { g.cyl(0.014, 0.012, 10); }, { parent: rn, pos: [ll.side * 0.17, 1.12, 0.221] });
      addShadow(cx, cz, 0.36, 0.36, 0.42);
    }

    /* ---------- Process Chambers (Kiyo PM) ---------- */
    const PM_ANGLES_4 = [[22.5, 0], [-22.5, 1], [157.5, 2], [202.5, 3]];
    const PM_ANGLES_6 = [[22.5, 0], [-22.5, 1], [157.5, 2], [202.5, 3], [-112.5, 4], [-67.5, 5]];
    const pmDefs = (PM === 6 ? PM_ANGLES_6 : PM_ANGLES_4).map(([ang, idx]) => ({ ang, idx }));
    const pmInfo = [];
    const D_PM = APO + 0.32; // axis distance from VTM centre
    for (const pm of pmDefs) {
      const a = pm.ang * DEG;
      const px = Math.cos(a) * D_PM, pz = Math.sin(a) * D_PM;
      const yaw = Math.PI / 2 - a;
      const rn = 'pm' + (pm.idx + 1);
      pmInfo.push({ x: px, z: pz, yaw, ang: pm.ang, name: 'PM' + (pm.idx + 1), idx: pm.idx });
      R(rn, [px, 0, pz], [0, yaw, 0]);
      buildChamberTop(sc, ctx, M, ver, rn, pm.idx, { isCluster: true });
      // open square frame containing the cylindrical Kiyo ICP chamber (skin OFF view)
      addN(sc, rn + '_housing', 'kiyo', M.paint, (g) => {
        // square frame: 4 posts + top/bottom frame
        g.color(P.darkGrey);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.05, 0.66, 0.05, 0.008).translate(sx * 0.33, 0.0, sz * 0.33);
        g.color(P.steelDark);
        g.box(0.70, 0.04, 0.05, 0.008).translate(0, 0.33, 0.33);
        g.box(0.70, 0.04, 0.05, 0.008).translate(0, 0.33, -0.33);
        g.box(0.05, 0.04, 0.70, 0.008).translate(0.33, 0.33, 0);
        g.box(0.05, 0.04, 0.70, 0.008).translate(-0.33, 0.33, 0);
        g.box(0.70, 0.04, 0.70, 0.012).translate(0, -0.33, 0);
        // cylindrical Kiyo chamber + flange + liner ring
        g.color(P.alu); g.cyl(0.30, 0.64, 32).translate(0, -0.32, 0);
        g.color(P.aluDark); g.annulus(0.325, 0.29, 0.03, 32).translate(0, 0.265, 0);
        g.color(P.ceramic); g.annulus(0.30, 0.262, 0.028, 32).translate(0, 0.30, 0);
        // white sheet-metal side panels with warning sticker area
        g.color(P.white2); g.box(0.012, 0.52, 0.56, 0.004).translate(-0.362, 0.0, 0);
        g.color(P.white2); g.box(0.012, 0.52, 0.56, 0.004).translate(0.362, 0.0, 0);
        g.color(P.steelDark); g.box(0.014, 0.05, 0.56, 0.003).translate(0.362, 0.275, 0);
        g.color(P.steelDark); g.box(0.014, 0.05, 0.56, 0.003).translate(-0.362, 0.275, 0);
        // copper RF bus strap to matchbox
        g.color(P.copper); g.box(0.05, 0.18, 0.012, 0.002).translate(0.08, 0.37, -0.10);
      }, { parent: rn, pos: [0, 1.04, 0] });
      addLabel(sc, ctx, rn + '_lbl', 'kiyo', 'pm' + (pm.idx + 1), { w: 256, h: 90, lines: [{ text: 'PM ' + (pm.idx + 1), font: '700 50px "Barlow Condensed", sans-serif', color: '#202831' }], bg: '#dfe3e7', radius: 6 },
        [0.14, 0.322, 0.358], [0, 0, 0], 0.15, 0.052, { parent: rn });
      // warning sticker on left sheet-metal panel
      addLabel(sc, ctx, rn + '_warn', 'kiyo', 'warn' + pm.idx, { w: 128, h: 128, bg: '#f2c21a', radius: 8, border: '#111', lines: [{ text: '⚠', font: '700 60px sans-serif', color: '#111' }] },
        [-0.369, 0.02, 0.10], [0, -Math.PI / 2, 0], 0.085, 0.085, { parent: rn });
      // E-stop on right sheet-metal panel
      addN(sc, rn + '_estop', 'kiyo', M.paint, (g) => {
        g.color(P.yellow); g.box(0.095, 0.095, 0.03, 0.008);
        g.color(P.ledRed); g.cyl(0.03, 0.03, 16);
      }, { parent: rn, pos: [0.362, 0.08, 0.12], rot: [0, Math.PI / 2, 0], part: 'kiyo' });

      // Gate valve to VTM (local -Z side, y wafer plane)
      addN(sc, rn + '_gate', 'gateValve', M.metalDark, (g) => {
        g.color(P.aluDark); g.box(0.30, 0.085, 0.07, 0.012);
        g.color(P.steelDark); g.box(0.34, 0.03, 0.05, 0.008).translate(0, 0.06, -0.01);
        g.color(P.steel); g.cyl(0.022, 0.09, 12).translate(0.12, 0.05, -0.05);
      }, { parent: rn, pos: [0, Y_WAFER, -0.36] });

      // gas cabinet / MFC rack on side (local +X) or rear
      buildGasRack(sc, ctx, M, ver, rn, pm.idx);

      // control boards rack (local -X side upper)
      addN(sc, rn + '_boards', 'controlBoards', M.metalDark, (g) => {
        g.color(P.darkGrey); g.box(0.16, 0.34, 0.40, 0.015);
        g.color(P.steel); g.box(0.01, 0.05, 0.30, 0.002);
        for (let i = 0; i < 5; i++) {
          g.color(P.steelDark); g.box(0.02, 0.035, 0.055, 0.004).translate(-0.08, 0.11 - i * 0.055, -0.12 + (i % 2) * 0.18);
        }
        g.color(P.ledGreen); g.cyl(0.009, 0.01, 8).translate(-0.086, 0.12, 0.14);
        g.color(P.ledAmber); g.cyl(0.009, 0.01, 8).translate(-0.086, 0.085, 0.14);
      }, { parent: rn, pos: [-0.42, 1.02, 0.02] });

      // lower stand legs + chamber pump + APC
      addN(sc, rn + '_stand', 'kiyo', M.metalDark, (g) => {
        g.color(P.darkGrey);
        const leg = (x, z) => { g.box(0.05, 0.66, 0.05, 0.008).translate(x, 0, z); };
        leg(-0.29, -0.29); leg(0.29, -0.29); leg(-0.29, 0.29); leg(0.29, 0.29);
        g.color(P.graphite); g.box(0.64, 0.03, 0.64, 0.006).translate(0, 0.66, 0);
        g.box(0.64, 0.03, 0.64, 0.006).translate(0, 0.05, 0);
      }, { parent: rn, pos: [0, 0, 0], part: 'kiyo' });
      // APC + pump below chamber (inside stand)
      addN(sc, rn + '_apc', 'apc', M.metalDark, (g) => {
        g.color(P.aluDark); g.cyl(0.145, 0.09, 20);
        g.color(P.brass); g.box(0.10, 0.10, 0.14, 0.01).translate(0.15, 0.02, 0);
      }, { parent: rn, pos: [0, 0.60, 0] });
      addN(sc, rn + '_pump', 'chamberPump', M.metalDark, (g) => {
        const big = ver.id === 'gx';
        g.color(P.steelDark); g.cyl(big ? 0.135 : 0.11, big ? 0.24 : 0.20, 20);
        g.color(P.alu); g.cyl(big ? 0.16 : 0.135, 0.025, 20).translate(0, 0.02, 0);
        g.color(P.aluDark); g.annulus(big ? 0.155 : 0.13, big ? 0.125 : 0.10, 0.02, 20).translate(0, 0.14, 0);
        // Adixen dry pump (box at floor side)
        g.color(P.white2); g.box(0.30, 0.22, 0.34, 0.025).translate(0.26, -0.22, 0.02);
        g.color(P.darkGrey); g.box(0.32, 0.025, 0.36, 0.006).translate(0.26, -0.33, 0.02);
        g.color(P.steelDark); g.cyl(0.05, 0.05, 12).translate(0.38, -0.12, 0.02);
        g.color(P.pipeSteel); g.tube([[0.12, 0.24, 0], [0.20, 0.10, 0.01], [0.26, 0.0, 0.02], [0.30, -0.10, 0.02]], 0.02, 8, false);
      }, { parent: rn, pos: [0, 0.36, -0.02] });
      // Bias Match (RF Bias Matching Network) in the lower open frame: GEN -> Bias Match -> ESC lower electrode
      addN(sc, rn + '_biasmatch', 'biasmatch', M.metalDark, (g) => {
        // round stacked Bias Match assembly right below the chamber (seen through the open frame)
        g.color(P.aluDark); g.cyl(0.185, 0.05, 28).translate(0, 0.29, 0.04);
        for (let k = 0; k < 3; k++) {
          g.color(k % 2 ? P.maroon : P.graphite); g.annulus(0.195, 0.125, 0.045, 28).translate(0, 0.335 + k * 0.052, 0.04);
        }
        g.color(P.aluLight); g.cyl(0.12, 0.15, 24).translate(0, 0.34, 0.04);
        g.color(P.copper); g.annulus(0.128, 0.120, 0.022, 24).translate(0, 0.435, 0.04);
        // high-current copper strap up to the ESC bias feed (centre of chamber underside)
        g.color(P.copper); g.box(0.06, 0.16, 0.014, 0.003).translate(0, 0.55, 0.02);
        g.box(0.10, 0.028, 0.09, 0.004).translate(0, 0.615, 0.01);
        // vacuum variable capacitors ×2 beside the stack
        for (const cx of [-0.225, 0.235]) {
          g.color(P.aluLight); g.cyl(0.036, 0.12, 14).translate(cx, 0.30, 0.10);
          g.color(P.copper); g.annulus(0.040, 0.034, 0.012, 14).translate(cx, 0.375, 0.10);
          g.color(P.brass); g.cyl(0.014, 0.025, 8).translate(cx, 0.42, 0.10);
        }
        // junction box + coax from the generator side (front) + status LEDs
        g.color(P.steelDark); g.box(0.15, 0.12, 0.10, 0.012).translate(0.19, 0.33, 0.18);
        g.color(P.ledGreen); g.cyl(0.008, 0.008, 8).translate(0.23, 0.37, 0.233);
        g.color(P.ledAmber); g.cyl(0.008, 0.008, 8).translate(0.205, 0.37, 0.233);
        g.color(P.rubber); g.tube([[0.12, 0.31, 0.20], [0.06, 0.28, 0.28], [0.01, 0.25, 0.34], [-0.02, 0.20, 0.40]], 0.022, 8, false);
      }, { parent: rn, pos: [0, 0, 0], part: 'biasmatch' });
      addLabel(sc, ctx, rn + '_biasmatch_lbl', 'biasmatch', 'biasmatch_lbl', {
        w: 384, h: 92, bg: '#1a2029', radius: 5,
        lines: [{ text: 'BIAS MATCH · 13.56/400 kHz', font: '700 30px "Barlow Condensed", sans-serif', color: '#e7eef7' }]
      }, [0, 0.47, 0.247], [0, -0.1, 0], 0.21, 0.05, { parent: rn, part: 'biasmatch' });
      // EPD + manometer on chamber side (local -Z? put on outer back-left)
      addN(sc, rn + '_epd', 'epd', M.metal, (g) => {
        g.color(P.steelDark); g.box(0.10, 0.10, 0.08, 0.01);
        g.color(P.ledGreen); g.cyl(0.012, 0.01, 8);
        g.color(P.steel); g.cyl(0.03, 0.10, 12).translate(0.08, 0.0, 0.0);
        g.color(P.aluDark); g.box(0.06, 0.05, 0.05, 0.006).translate(0.08, 0.05, 0);
      }, { parent: rn, pos: [0.42, 1.26, -0.18], part: 'epd' });

      addShadow(px, pz, 0.50, 0.50, 0.5);
    }

    /* ---------- EFEM : cleanroom-white cuboid front (NNFC field-photo style) ---------- */
    const efemRoot = R('efem_root', [0, 0, Z_EFEM_C], [0, 0, 0]);
    const ezB = -0.32, ezF = 0.32;
    const W_skin = Wefem + 0.30;
    // lower body behind the load-port columns (always visible)
    addN(sc, 'efem_base', 'efem', M.paint, (g) => {
      g.color(hex(panelCol)); g.box(Wefem, 0.88, 0.60, 0.02).translate(0, -0.01, -0.02);
      g.color(P.lightGrey); g.box(Wefem + 0.01, 0.035, 0.62, 0.008).translate(0, -0.42, -0.02);
      g.color(P.graphite); g.box(Wefem - 0.04, 0.10, 0.56, 0.01).translate(0, -0.50, -0.02);
      g.color(P.midGrey);
      const nP = Math.max(3, Math.round(Wefem / 0.62));
      for (let i = 1; i < nP; i++) g.box(0.008, 0.5, 0.006, 0.002).translate(-Wefem / 2 + (Wefem / nP) * i, -0.04, 0.283);
      g.color(accent); g.box(Wefem + 0.012, 0.035, 0.605, 0.008).translate(0, 0.30, -0.02);
    }, { parent: 'efem_root', pos: [0, 0.45, 0] });

    // interior structure (visible when the cleanroom skin is OFF)
    addN(sc, 'efem_frame', 'efem', M.metalDark, (g) => {
      g.color(P.darkGrey);
      const H = 0.60, y = 0.30;
      g.box(0.05, H, 0.05, 0.008).translate(-Wefem / 2 + 0.03, y, ezB + 0.03);
      g.box(0.05, H, 0.05, 0.008).translate(Wefem / 2 - 0.03, y, ezB + 0.03);
      g.box(0.05, H, 0.05, 0.008).translate(-Wefem / 2 + 0.03, y, ezF - 0.03);
      g.box(0.05, H, 0.05, 0.008).translate(Wefem / 2 - 0.03, y, ezF - 0.03);
      g.box(Wefem, 0.04, 0.05, 0.008).translate(0, y + H / 2, ezF - 0.025);
      g.box(Wefem, 0.04, 0.05, 0.008).translate(0, y - H / 2, ezF - 0.025);
      g.box(Wefem, 0.04, 0.05, 0.008).translate(0, y + H / 2, ezB + 0.025);
      for (let i = 0; i <= LP; i++) {
        const x = -Wefem / 2 + 0.12 + i * ((Wefem - 0.24) / LP);
        g.box(0.04, H, 0.04, 0.006).translate(x, y, ezF - 0.02);
      }
      g.color(P.steelDark); g.box(Wefem - 0.06, 0.02, 0.60, 0.004).translate(0, y - H / 2 + 0.02, 0);
    }, { parent: 'efem_root', pos: [0, 0.82, 0] });

    // interior floor plate + robot rail
    addN(sc, 'efem_rail', 'efemRobot', M.metal, (g) => {
      g.color(P.steelDark); g.box(Wefem - 0.10, 0.03, 0.58, 0.006).translate(0, -0.115, 0);
      g.color(P.steel); g.box(Wefem - 0.5, 0.035, 0.08, 0.006).translate(0, 0.0, 0.10);
      g.color(P.darkGrey); g.box(Wefem - 0.5, 0.012, 0.02, 0.003).translate(0, 0.024, 0.10);
    }, { parent: 'efem_root', pos: [0, 0.905, 0], part: 'efemRobot' });

    // EFEM internal ATM robot: rail carriage + two-link arm with fork paddle (animated for wafer transfer)
    addN(sc, 'efem_base_carriage', 'efemRobot', M.metal, (g) => {
      g.color(P.aluDark); g.box(0.34, 0.06, 0.26, 0.012).translate(0, 0.04, 0);
      g.color(P.steel); g.box(0.20, 0.02, 0.10, 0.004).translate(0, 0.01, 0);
      g.color(P.graphite); g.cyl(0.075, 0.06, 20).translate(0, 0.10, 0);
    }, { parent: 'efem_root', pos: [0, 0.90, 0.10], part: 'efemRobot' });
    R('efem_hub', [0, 0.99, Z_EFEM_C + 0.10], [0, 0, 0]);
    addN(sc, 'efem_hub_body', 'efemRobot', M.metal, (g) => {
      g.color(P.aluDark); g.cyl(0.07, 0.05, 20).translate(0, -0.035, 0);
      g.color(P.steel); g.cyl(0.085, 0.02, 20).translate(0, -0.01, 0);
    }, { parent: 'efem_hub', part: 'efemRobot' });
    addN(sc, 'efem_arm1', 'efemRobot', M.metal, (g) => {
      g.color(P.aluLight); g.box(0.075, 0.035, 0.34, 0.012).translate(0, 0.01, 0.17);
      g.color(P.steelDark); g.cyl(0.05, 0.05, 18).translate(0, 0.005, 0);
      g.color(P.graphite); g.cyl(0.035, 0.06, 14).translate(0, 0.02, 0);
    }, { parent: 'efem_hub', part: 'efemRobot' });
    addN(sc, 'efem_arm2', 'efemRobot', M.metal, (g) => {
      g.color(P.aluLight); g.box(0.06, 0.03, 0.34, 0.01).translate(0, 0.012, 0.17);
      g.color(P.steelDark); g.cyl(0.042, 0.05, 16).translate(0, 0.006, 0);
      // fork paddle (holds a 300 mm wafer)
      g.color(P.graphite); g.box(0.20, 0.012, 0.06, 0.004).translate(0, 0.028, 0.37);
      g.color(P.aluDark); g.box(0.035, 0.012, 0.15, 0.004).translate(-0.115, 0.028, 0.42);
      g.box(0.035, 0.012, 0.15, 0.004).translate(0.115, 0.028, 0.42);
      g.box(0.26, 0.012, 0.03, 0.004).translate(0, 0.028, 0.485);
    }, { parent: 'efem_arm1', pos: [0, 0, 0.34], part: 'efemRobot' });

    // Aligner at center back
    addN(sc, 'aligner', 'aligner', M.metal, (g) => {
      g.color(P.steelDark); g.cyl(0.115, 0.03, 24);
      g.color(P.steel); g.cyl(0.095, 0.012, 24).translate(0, 0.03, 0);
      g.color(P.glassTint); g.cyl(0.09, 0.006, 24).translate(0, 0.042, 0);
      g.color(P.ledCyan); g.cyl(0.008, 0.02, 8).translate(0.10, 0.02, 0.04);
    }, { parent: 'efem_root', pos: [0, 0.835, -0.20], part: 'aligner' });

    // air curtain boxes over each load port opening
    addN(sc, 'air_curtain', 'airCurtain', M.metal, (g) => {
      g.color(P.aluDark);
      for (let i = 0; i < LP; i++) {
        g.box(0.36, 0.035, 0.05, 0.006).translate(lpX[i], 0.50, ezF - 0.055);
        g.box(0.36, 0.02, 0.05, 0.004).translate(lpX[i], 0.10, ezF - 0.055);
      }
    }, { parent: 'efem_root', pos: [0, 0.82, 0], part: 'airCurtain' });
    addN(sc, 'air_curtain_light', 'airCurtain', M.ledCyan, (g) => {
      g.color(P.ledCyan);
      for (let i = 0; i < LP; i++) g.box(0.30, 0.008, 0.012, 0.002).translate(lpX[i], 0.482, ezF - 0.04);
    }, { parent: 'efem_root', pos: [0, 0.82, 0], part: 'airCurtain' });

    addN(sc, 'efem_glass_front', 'efem', M.glass, (g) => {
      g.color(P.glassTint);
      g.box(Wefem - 0.08, 0.50, 0.006, 0.0).translate(0, 0.30, ezF - 0.012);
    }, { parent: 'efem_root', pos: [0, 0.82, 0] });
    addN(sc, 'efem_glass_side', 'efem', M.glass, (g) => {
      g.color(P.glassTint);
      g.box(0.006, 0.50, 0.56, 0).translate(-Wefem / 2 + 0.012, 0.30, 0);
      g.box(0.006, 0.50, 0.56, 0).translate(Wefem / 2 - 0.012, 0.30, 0);
    }, { parent: 'efem_root', pos: [0, 0.82, 0] });

    // internal FFU plenum (visible with skin off)
    addN(sc, 'ffu_body', 'ffu', M.paint, (g) => {
      g.color(hex(panelCol2)); g.box(Wefem, 0.24, 0.56, 0.025);
      g.color(P.lightGrey); g.box(Wefem + 0.01, 0.02, 0.58, 0.006).translate(0, -0.13, 0);
      const nf = LP + 1;
      for (let i = 0; i < nf; i++) {
        const x = -Wefem / 2 + (Wefem / nf) * (i + 0.5);
        g.color(P.darkGrey); g.cyl(0.105, 0.012, 24).translate(x, 0.12, 0);
        g.color(P.midGrey); g.annulus(0.105, 0.085, 0.02, 24).translate(x, 0.12, 0);
        g.color(P.graphite); g.cyl(0.03, 0.026, 12).translate(x, 0.12, 0);
        g.color(P.darkGrey);
        for (let b = 0; b < 4; b++) { g.place([x, 0.135, 0], [0, b * Math.PI / 2, 0]); g.box(0.075, 0.008, 0.022, 0.002).translate(0.05, 0, 0); g.pop(); }
      }
    }, { parent: 'efem_root', pos: [0, 1.42 + 0.12, 0] });

    /* ---- cleanroom skin: tall white cuboid front (skin ON) ---- */
    addN(sc, 'skin_efem_body', 'efem', M.paint, (g) => {
      g.color(P.white); g.box(W_skin, 1.16, 0.66, 0.035).translate(0, 0, 0.03);
      g.color(P.white2); g.box(W_skin + 0.012, 0.04, 0.675, 0.008).translate(0, -0.585, 0.03);
      g.color(P.lightGrey); g.box(W_skin + 0.012, 0.03, 0.675, 0.006).translate(0, 0.585, 0.03);
      // panel seams + service handle
      g.color(P.grey); g.box(0.006, 1.08, 0.006, 0.002).translate(-W_skin / 2 + 0.74, 0.0, 0.363);
      g.box(0.006, 1.08, 0.006, 0.002).translate(W_skin / 2 - 0.34, 0.0, 0.363);
      g.color(P.steelDark); g.box(0.022, 0.26, 0.03, 0.006).translate(W_skin / 2 - 0.16, -0.06, 0.374);
      // bottom-right vent slots
      g.color(P.midGrey);
      for (let i = 0; i < 4; i++) g.box(0.26, 0.012, 0.006, 0.002).translate(W_skin / 2 - 0.56, -0.40 - i * 0.028, 0.363);
      // left small status display recess
      g.color(P.graphite); g.box(0.20, 0.10, 0.014, 0.004).translate(-W_skin / 2 + 0.30, 0.30, 0.367);
      // top recessed service panel
      g.color(P.white2); g.box(W_skin - 0.6, 0.02, 0.36, 0.006).translate(0, 0.582, 0.02);
    }, { parent: 'efem_root', pos: [0, 1.46, 0] });

    addLabel(sc, ctx, 'skin_efem_grille', 'efem', 'ffu_grille', {
      w: 900, h: 300, bg: '#e7eaed', border: '#c3c8ce', borderW: 6, radius: 10,
      custom: (c, w, h) => {
        /* wide rectangular perforated FFU intake grille */
        c.fillStyle = '#dfe3e7'; c.fillRect(10, 10, w - 20, h - 20);
        const cols = 34, rows = 9, mx = 34, my = 30;
        const cw = (w - mx * 2) / cols, ch = (h - my * 2) / rows;
        for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
          c.fillStyle = '#2a3138';
          const x = mx + q * cw + cw * 0.18, y = my + r * ch + ch * 0.18;
          c.fillRect(x, y, cw * 0.64, ch * 0.62);
          c.fillStyle = 'rgba(255,255,255,0.10)';
          c.fillRect(x, y, cw * 0.64, ch * 0.16);
        }
      }
    }, [-0.04, 0.34, 0.365], [0, 0, 0], 1.02, 0.34, { parent: 'efem_root' });

    addLabel(sc, ctx, 'skin_efem_logo', 'efem', 'lam_logo', {
      w: 620, h: 260,
      custom: (c, w, h) => {
        /* Lam Research blue triangle + wordmark */
        c.fillStyle = '#1f5fa8';
        c.beginPath(); c.moveTo(16, h - 20); c.lineTo(150, 24); c.lineTo(300, h - 20); c.closePath(); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.moveTo(86, h - 26); c.lineTo(150, 92); c.lineTo(222, h - 26); c.closePath(); c.fill();
        c.fillStyle = '#1f5fa8';
        c.beginPath(); c.moveTo(132, h - 26); c.lineTo(150, 136); c.lineTo(174, h - 26); c.closePath(); c.fill();
        c.fillStyle = '#1f5fa8';
        c.font = '700 128px "Barlow Condensed", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText('Lam', 318, h * 0.40);
        c.font = '600 52px "Barlow Condensed", sans-serif';
        c.fillStyle = '#2a6cb5';
        c.fillText('R E S E A R C H', 322, h * 0.74, 270);
      }
    }, [-W_skin / 2 + 0.44, 0.42, 0.365], [0, 0, 0], 0.50, 0.21, { parent: 'efem_root' });

    addLabel(sc, ctx, 'skin_efem_mark', 'efem', 'efem_mark_' + ver.id, {
      w: 640, h: 150, align: 'left', padX: 8,
      lines: [{ text: ver.mark, font: '700 104px "Barlow Condensed", sans-serif', color: '#5c6673', align: 'left' }]
    }, [-W_skin / 2 + 0.44, 0.185, 0.365], [0, 0, 0], 0.42, 0.10, { parent: 'efem_root' });
    addLabel(sc, ctx, 'skin_efem_sub', 'efem', 'efem_sub_' + ver.id, {
      w: 760, h: 90, align: 'left', padX: 6,
      lines: [{ text: 'TCP® CONDUCTOR ETCH  ·  ' + ver.badge.toUpperCase(), font: '600 44px "Barlow Condensed", sans-serif', color: '#8d97a3', align: 'left' }]
    }, [-W_skin / 2 + 0.45, 0.095, 0.365], [0, 0, 0], 0.50, 0.06, { parent: 'efem_root' });

    // N2 purge conduits on top of the white body (GX)
    if (isN2) {
      addN(sc, 'efem_n2_pipes', 'n2efem', M.metal, (g) => {
        g.color(P.pipeSteel);
        g.tube([[-W_skin / 2 + 0.10, 2.09, Z_EFEM_C + 0.20], [0, 2.14, Z_EFEM_C + 0.24], [W_skin / 2 - 0.10, 2.09, Z_EFEM_C + 0.20]], 0.02, 8, false);
        g.tube([[-W_skin / 2 + 0.24, 2.10, Z_EFEM_C + 0.04], [0, 2.15, Z_EFEM_C + 0.08], [W_skin / 2 - 0.24, 2.10, Z_EFEM_C + 0.04]], 0.015, 8, false);
        g.color(P.lightGrey); g.cyl(0.05, 0.06, 14).translate(0, 2.07, Z_EFEM_C + 0.14);
      }, { pos: [0, 0, 0], part: 'n2efem' });
    }

    /* ---- swing-arm monitor (left side) ---- */
    addN(sc, 'swing_arm', 'controlPanel', M.metal, (g) => {
      g.color(P.steelDark); g.cyl(0.036, 0.12, 12).translate(-W_skin / 2 - 0.02, 1.46, Z_EFEM_C + 0.18);
      g.color(P.steel);
      g.tube([[-W_skin / 2, 1.62, Z_EFEM_C + 0.18], [-W_skin / 2 - 0.14, 1.67, Z_EFEM_C + 0.28], [-W_skin / 2 - 0.24, 1.66, Z_EFEM_C + 0.44]], 0.022, 8, false);
      g.color(P.darkGrey); g.box(0.46, 0.34, 0.04, 0.012).translate(-W_skin / 2 - 0.26, 1.65, Z_EFEM_C + 0.47);
      g.color(P.black); g.box(0.40, 0.27, 0.012, 0.004).translate(-W_skin / 2 - 0.26, 1.65, Z_EFEM_C + 0.494);
      g.color(P.ledGreen); g.cyl(0.010, 0.01, 8).translate(-W_skin / 2 - 0.09, 1.495, Z_EFEM_C + 0.495);
      g.color(P.ledAmber); g.cyl(0.010, 0.01, 8).translate(-W_skin / 2 - 0.12, 1.495, Z_EFEM_C + 0.495);
    }, { pos: [0, 0, 0], part: 'controlPanel' });
    addLabel(sc, ctx, 'swing_screen', 'controlPanel', 'swing_screen_' + ver.id, {
      w: 512, h: 360, bg: '#0b1220', border: '#1f3a5c', borderW: 6,
      lines: [
        { text: ver.badge.toUpperCase(), font: '700 46px "Barlow Condensed", sans-serif', color: '#7fdcff', size: 0.9 },
        { text: 'RECIPE  POLY-ETCH-3  ▶ RUN', font: '600 26px "JetBrains Mono", monospace', color: '#c8f07a', size: 0.7 },
        { text: 'PM 4/4 READY   PRESS 12 mTorr', font: '500 24px "JetBrains Mono", monospace', color: '#9fb6c9', size: 0.6 },
        { text: 'RF 13.56 MHz · TCP 1800 W · BIAS 300 W', font: '500 22px "JetBrains Mono", monospace', color: '#c9a3ff', size: 0.55 }
      ]
    }, [-W_skin / 2 - 0.26, 1.65, Z_EFEM_C + 0.502], [0, 0, 0], 0.37, 0.245);

    /* ---------- Load Ports (white columns) + black Carriers (FOUP) + acrylic safety doors ---------- */
    for (let i = 0; i < LP; i++) {
      const x = lpX[i];
      const rn = 'lp' + (i + 1);
      R(rn, [x, 0, 1.84], [0, 0, 0]);
      addN(sc, rn + '_col', 'loadport', M.paint, (g) => {
        // white vertical column pedestal
        g.color(P.white); g.box(0.50, 0.86, 0.42, 0.02).translate(0, 0.43, 0);
        g.color(P.lightGrey); g.box(0.52, 0.035, 0.44, 0.008).translate(0, 0.02, 0);
        g.color(P.graphite); g.box(0.46, 0.08, 0.38, 0.01).translate(0, 0.06, -0.01);
        // stainless top plate (stage)
        g.color(P.steel); g.box(0.53, 0.03, 0.45, 0.008).translate(0, 0.875, 0);
        g.color(P.aluLight); g.box(0.44, 0.012, 0.34, 0.004).translate(0, 0.895, 0.0);
        // front face: slot-scan window + LED strip recess
        g.color(P.graphite); g.box(0.28, 0.05, 0.012, 0.004).translate(0, 0.68, 0.212);
        g.color(P.darkGrey); g.box(0.26, 0.045, 0.012, 0.006).translate(0, 0.48, 0.212);
        g.color(P.grey); g.box(0.008, 0.60, 0.006, 0.002).translate(-0.20, 0.46, 0.2115);
      }, { parent: rn });
      addN(sc, rn + '_led', 'loadport', i === Math.floor(LP / 2) ? M.ledAmber : M.ledGreen, (g) => {
        g.box(0.04, 0.02, 0.012, 0.004).translate(-0.055, 0.48, 0.222);
        g.box(0.04, 0.02, 0.012, 0.004).translate(0.0, 0.48, 0.222);
      }, { parent: rn });
      addLabel(sc, ctx, rn + '_lbl', 'loadport', 'lp' + (i + 1), { w: 200, h: 76, lines: [{ text: 'LP ' + (i + 1), font: '700 46px "Barlow Condensed", sans-serif', color: '#27303b' }], bg: '#e4e7ea', radius: 5 },
        [0.145, 0.60, 0.2135], [0, 0, 0], 0.12, 0.045, { parent: rn });

      /* Carrier / FOUP — black cassette, 25 wafers (1 lot) */
      const fr = rn + '_foup';
      R(fr, [x, 0, 1.84], [0, 0, 0]);
      addN(sc, fr + '_tray', 'carrier', M.metalDark, (g) => {
        g.color(P.darkGrey); g.box(0.42, 0.035, 0.36, 0.012).translate(0, 0.91, 0);
        g.color(P.steelDark); g.box(0.38, 0.012, 0.28, 0.004).translate(0, 0.932, 0.01);
      }, { parent: fr });
      addN(sc, fr + '_wafers', 'carrier', M.metal, (g) => {
        g.color(P.wafer);
        for (let k = 0; k < 13; k++) g.cyl(0.146, 0.004, 24).translate(0, 0.955 + k * 0.0205, 0.01);
      }, { parent: fr });
      addN(sc, fr + '_shell', 'carrier', M.foup, (g) => {
        g.color('#2a2f37');
        g.box(0.40, 0.30, 0.35, 0.035).translate(0, 1.09, 0);
        g.color('#3a4049'); g.box(0.40, 0.045, 0.35, 0.02).translate(0, 1.255, 0);
        g.color(P.graphite); g.box(0.19, 0.024, 0.05, 0.012).translate(0, 1.288, 0);
        g.box(0.034, 0.055, 0.034, 0.01).translate(-0.08, 1.268, 0);
        g.box(0.034, 0.055, 0.034, 0.01).translate(0.08, 1.268, 0);
      }, { parent: fr });
      addN(sc, fr + '_door', 'carrier', M.paintGloss, (g) => {
        g.color(P.graphite); g.box(0.34, 0.26, 0.02, 0.01).translate(0, 1.09, -0.178);
        g.color(P.darkGrey); g.box(0.10, 0.022, 0.028, 0.008).translate(0, 1.21, -0.19);
        g.color(P.steelDark); g.box(0.20, 0.02, 0.02, 0.004).translate(0, 0.97, -0.19);
      }, { parent: fr });
      addLabel(sc, ctx, fr + '_lbl', 'carrier', 'foup_lbl', { w: 256, h: 80, lines: [{ text: '300 mm · 25 SLOT', font: '700 30px "Barlow Condensed", sans-serif', color: '#dfe6ee' }], bg: '#1d2229', radius: 6 },
        [0, 1.235, 0.1775], [0, 0, 0], 0.17, 0.05, { parent: fr });
      addShadow(x, 1.86, 0.42, 0.42, 0.5);
    }

    /* ---------- transparent acrylic safety doors flanking the load ports ---------- */
    const doorW = 0.34;
    const doorX = Math.abs(lpX[lpX.length - 1]) + 0.50;
    for (const sd of [-1, 1]) {
      const dn = 'acrylic_door_' + (sd < 0 ? 'L' : 'R');
      addN(sc, dn, 'efem', M.glass, (g) => {
        g.color('#bfe2f5');
        g.box(doorW, 1.26, 0.016, 0.004).translate(sd * doorX, 0.69, 1.80);
      }, { pos: [0, 0, 0], part: 'efem' });
      addN(sc, dn + '_frame', 'efem', M.metal, (g) => {
        g.color(P.aluLight);
        g.box(0.022, 1.30, 0.03, 0.006).translate(sd * doorX - sd * doorW / 2, 0.69, 1.80);
        g.box(0.022, 1.30, 0.03, 0.006).translate(sd * doorX + sd * doorW / 2, 0.69, 1.80);
        g.box(doorW + 0.02, 0.022, 0.03, 0.006).translate(sd * doorX, 1.34, 1.80);
        g.color(P.steelDark); g.cyl(0.022, 0.10, 12).translate(sd * (doorX + doorW / 2), 1.14, 1.80);
        g.cyl(0.022, 0.10, 12).translate(sd * (doorX + doorW / 2), 0.30, 1.80);
        g.color(P.steel); g.box(0.022, 0.16, 0.04, 0.006).translate(sd * (doorX - sd * (doorW / 2 - 0.05)), 0.78, 1.825);
      }, { pos: [0, 0, 0], part: 'efem' });
    }

    /* ---------- Control rack cabinet (standalone 19" rack, left side) ---------- */
    const cabX = -(W_skin / 2 + 0.46);
    addN(sc, 'hmi_cab', 'controlPanel', M.paint, (g) => {
      g.color(P.ivory); g.box(0.60, 1.96, 0.60, 0.025).translate(0, 1.00, 0);
      g.color(P.beige); g.box(0.62, 0.04, 0.62, 0.008).translate(0, 0.04, 0);
      g.color(P.graphite); g.box(0.56, 0.10, 0.52, 0.01).translate(0, 0.07, 0);
      // top breaker panel: row of breakers + yellow tags
      g.color(P.darkGrey); g.box(0.50, 0.13, 0.03, 0.008).translate(0, 1.86, 0.295);
      for (let k = 0; k < 9; k++) {
        g.color(k % 3 === 0 ? P.ledGreen : P.black); g.box(0.028, 0.06, 0.02, 0.004).translate(-0.20 + k * 0.05, 1.86, 0.315);
        g.color(P.yellow); g.box(0.026, 0.014, 0.006, 0.002).translate(-0.20 + k * 0.05, 1.815, 0.315);
      }
      // eye-level monitor bezel
      g.color(P.black); g.box(0.42, 0.30, 0.03, 0.01).translate(0, 1.50, 0.305);
      // EMO (red button on yellow plate) at eye level right
      g.color(P.yellow); g.box(0.12, 0.12, 0.03, 0.012).translate(0.18, 1.28, 0.305);
      g.color(P.ledRed); g.cyl(0.042, 0.04, 18).translate(0.18, 1.28, 0.318);
      g.color(P.ledGreen); g.cyl(0.020, 0.02, 12).translate(-0.19, 1.28, 0.31);
      g.color(P.steelDark); g.cyl(0.020, 0.02, 12).translate(-0.12, 1.28, 0.31);
      // keyboard drawer (fold-down door with keyboard)
      g.color(P.beige); g.box(0.46, 0.05, 0.30, 0.01).translate(0, 1.10, 0.44);
      g.color(P.black); g.box(0.36, 0.015, 0.13, 0.004).translate(0, 1.13, 0.42);
      g.color(P.darkGrey); g.box(0.46, 0.22, 0.02, 0.006).translate(0, 0.92, 0.305);
      g.color(P.steel); g.box(0.10, 0.014, 0.02, 0.004).translate(0, 1.01, 0.318);
      // vents + accent stripe
      g.color(P.midGrey);
      for (let i = 0; i < 4; i++) g.box(0.34, 0.012, 0.006, 0.002).translate(0, 0.74 - i * 0.028, 0.302);
      g.color(accent); g.box(0.605, 0.03, 0.012, 0.003).translate(0, 1.68, 0.302);
    }, { pos: [cabX, 0, 1.36] });
    addLabel(sc, ctx, 'hmi_screen', 'controlPanel', 'hmi_screen_' + ver.id, {
      w: 512, h: 360, bg: '#0b1220', border: '#1f3a5c', borderW: 6,
      lines: [
        { text: ver.badge.toUpperCase(), font: '700 46px "Barlow Condensed", sans-serif', color: '#7fdcff', size: 0.9 },
        { text: 'RECIPE  POLY-ETCH-3  ▶ RUN', font: '600 26px "JetBrains Mono", monospace', color: '#c8f07a', size: 0.7 },
        { text: 'PM ' + ver.pm + '/' + ver.pm + ' READY   PRESS 12 mTorr', font: '500 24px "JetBrains Mono", monospace', color: '#9fb6c9', size: 0.6 },
        { text: 'RF 13.56 MHz  ·  TCP 1800 W  ·  BIAS 300 W', font: '500 22px "JetBrains Mono", monospace', color: '#c9a3ff', size: 0.55 }
      ]
    }, [cabX, 1.50, 1.36 + 0.322], [0, 0, 0], 0.37, 0.26);
    addShadow(cabX, 1.36, 0.44, 0.42, 0.48);

    /* ---------- Signal tower(s) on top of the EFEM body ---------- */
    const towerCols = ver.tower === 4
      ? [['red', M.ledRed], ['amber', M.ledAmber], ['green', M.ledGreen], ['blue', M.ledBlue]]
      : [['red', M.ledRed], ['amber', M.ledAmber], ['green', M.ledGreen]];
    const addTower = (rootName, tx, tz) => {
      R(rootName, [tx, 2.04, tz], [0, 0, 0]);
      addN(sc, rootName + '_pole', 'tower', M.metal, (g) => { g.color(P.steelDark); g.cyl(0.018, 0.20, 12); }, { parent: rootName, pos: [0, 0, 0] });
      towerCols.forEach((tc, i) => {
        addN(sc, rootName + '_' + tc[0], 'tower', tc[1], (g) => { g.color(tc[0] === 'green' ? P.ledGreen : P.ledAmber); g.cyl(0.048, 0.06, 18); }, {
          parent: rootName, pos: [0, 0.20 + i * 0.066, 0]
        });
      });
      addN(sc, rootName + '_cap', 'tower', M.paint, (g) => { g.color(P.darkGrey); g.cyl(0.052, 0.028, 18); }, { parent: rootName, pos: [0, 0.20 + towerCols.length * 0.066, 0] });
    };
    addTower('tower_root', W_skin / 2 - 0.26, Z_EFEM_C + 0.22);
    if (ver.tower === 4) addTower('tower2_root', -(W_skin / 2 - 0.26), Z_EFEM_C + 0.22);

    /* ---------- RFPP cabinets behind tool ---------- */
    const rfZ = ver.id === 'gx' ? -1.92 : -1.46;
    for (let i = 0; i < ver.rfpp; i++) {
      const n = ver.rfpp;
      const rxf = (i - (n - 1) / 2) * 0.58;
      const rn = 'rfpp' + (i + 1);
      R(rn, [rxf, 0, rfZ], [0, Math.PI, 0]); // front faces -Z (rear); rotate so label side faces back
      addN(sc, rn + '_cab', 'rfpp', M.paint, (g) => {
        g.color(hex(ver.rfppColor === 'ivory' ? P.ivory : (ver.rfppColor === 'lightGrey' ? P.lightGrey : P.white)));
        g.box(0.54, 1.78, 0.50, 0.025).translate(0, 0.92, 0);
        g.color(P.lightGrey); g.box(0.56, 0.035, 0.52, 0.008).translate(0, 0.03, 0);
        g.color(P.graphite); g.box(0.50, 0.10, 0.44, 0.01).translate(0, 0.06, 0);
        // 3 fans at bottom
        for (let f = 0; f < 3; f++) {
          g.color(P.darkGrey); g.cyl(0.062, 0.02, 18).translate(-0.15 + f * 0.15, 0.52, 0.245);
          g.color(P.midGrey); g.annulus(0.062, 0.048, 0.03, 18).translate(-0.15 + f * 0.15, 0.52, 0.243);
        }
        // breaker row + vents
        g.color(P.midGrey);
        for (let v = 0; v < 6; v++) g.box(0.40, 0.012, 0.008, 0.002).translate(0, 1.68 - v * 0.028, 0.252);
        g.color(P.darkGrey); g.box(0.34, 0.05, 0.02, 0.006).translate(0, 1.30, 0.255);
        g.color(P.darkGrey); g.box(0.30, 0.14, 0.02, 0.006).translate(0, 1.05, 0.256);
        // E-stop
        g.color(P.yellow); g.box(0.10, 0.10, 0.03, 0.008).translate(0.15, 0.95, 0.255);
        g.color(P.ledRed); g.cyl(0.032, 0.03, 14).translate(0.15, 0.95, 0.27);
        g.color(accent); g.box(0.545, 0.03, 0.012, 0.003).translate(0, 1.50, 0.252);
      }, { parent: rn });
      addLabel(sc, ctx, rn + '_lbl', 'rfpp', 'rfpp' + (i + 1), { w: 256, h: 90, lines: [{ text: 'RFPP ' + (i + 1), font: '700 46px "Barlow Condensed", sans-serif', color: '#232c36' }], bg: '#dde1e5', radius: 6 },
        [0, 1.42, 0.251], [0, 0, 0], 0.18, 0.063, { parent: rn });
      addShadow(rxf, rfZ, 0.40, 0.38, 0.45);
      // short top cable gland only — no overhead arch cable reaching across the Cb tops
      addN(sc, rn + '_gland', 'rfpp', M.metalDark, (g) => {
        g.color(P.steelDark); g.cyl(0.032, 0.045, 12).translate(0, 1.815, 0.02);
        g.color(P.steel); g.cyl(0.038, 0.016, 12).translate(0, 1.80, 0.02);
      }, { parent: rn, part: 'rfpp' });
    }

    /* ---------- Gas tower / rack (version specific) ---------- */
    buildGasTower(sc, ctx, M, ver, pmInfo, { x: Wefem / 2 + 0.48, z: 1.80 }); // right-front beside EFEM — outside every Cb outward view cone and clear of the PM1 GEN tray

    /* ---------- Chiller pipes (maroon) along top rear ---------- */
    addN(sc, 'chiller_pipes', null, M.rubber, (g) => {
      g.color(P.maroon);
      const x0 = -Wefem / 2 + 0.2, x1 = Wefem / 2 - 0.1;
      g.tube([[x0, 1.58, 0.95], [x0, 1.80, 0.60], [x0 + 0.3, 1.86, -0.2], [x1 - 0.3, 1.86, -0.2], [x1, 1.80, 0.60], [x1, 1.58, 0.95]], 0.035, 8, false);
      g.color(P.redPipe);
      g.tube([[x0 + 0.10, 1.56, 0.90], [x0 + 0.10, 1.74, 0.58], [x0 + 0.36, 1.80, -0.28], [x1 - 0.36, 1.80, -0.28], [x1 - 0.10, 1.74, 0.58], [x1 - 0.10, 1.56, 0.90]], 0.028, 8, false);
    }, { pick: false });

    /* ---------- Transfer Arm (VTM robot) ---------- */
    addN(sc, 'tm_base', 'tmRobot', M.metalDark, (g) => {
      g.color(P.steelDark); g.cyl(0.15, 0.28, 24);
      g.color(P.aluDark); g.cyl(0.19, 0.04, 24).translate(0, -0.02, 0);
      g.color(P.steel); g.cyl(0.10, 0.10, 20).translate(0, 0.26, 0);
    }, { pos: [0, 0.62, 0], part: 'tmRobot' });
    for (const arm of ['A', 'B']) {
      const yy = arm === 'A' ? Y_WAFER + 0.012 : Y_WAFER - 0.012;
      R('tm_hub' + arm, [0, yy, 0], [0, arm === 'A' ? 0.6 : -0.6, 0]);
      addN(sc, 'tm_arm' + arm, 'tmRobot', M.metal, (g) => {
        g.color(P.steel); g.box(0.055, 0.022, 0.50, 0.008).translate(0, 0, 0.25);
        g.color(P.steelDark); g.cyl(0.042, 0.03, 16);
      }, { parent: 'tm_hub' + arm, pos: [0, 0, 0], rot: [0, 0, 0] });
      addN(sc, 'tm_fore' + arm, 'tmRobot', M.metal, (g) => {
        g.color(P.steel); g.box(0.05, 0.02, 0.50, 0.008).translate(0, 0, 0.25);
        g.color(P.steelDark); g.cyl(0.036, 0.026, 14);
        g.color(P.aluDark); g.box(0.13, 0.010, 0.16, 0.004).translate(0, 0, 0.50 + 0.035);
        g.color(P.steel); g.box(0.11, 0.005, 0.12, 0.002).translate(0, 0.008, 0.50 + 0.05);
      }, { parent: 'tm_arm' + arm, pos: [0, 0, 0.48], rot: [0, 0, 0] });
    }

    /* ---------- transfer wafer (animated) ---------- */
    addN(sc, 'xfer_wafer', null, mat({ spec: 0.85, shin: 80, rim: 0.45, rimColor: [0.65, 0.85, 1.0], emissive: [0.15, 0.3, 0.55], glow: 1 }), (g) => {
      g.color(P.wafer); g.cyl(0.15, 0.006, 32);
      g.color(P.steel); g.cyl(0.152, 0.002, 32).translate(0, 0.002, 0);
    }, { pos: [lpMid, 1.03, 1.9], pick: false, visible: false });

    /* ---------- particles (cluster plasma embers when ON) ---------- */
    // (emissive glow only; particles kept for chamber view)

    /* ---------- cleanroom skin: tall Kiyo Process Module towers (toggle) ---------- */
    for (let i = 0; i < pmDefs.length; i++) {
      const rn = 'pm' + (pmDefs[i].idx + 1);
      addPmTower(sc, ctx, M, ver, rn, pmDefs[i].idx, {});
    }
    // central mainframe skin (VTM + load locks) + vertical lift column
    const skinZ1 = 1.07, skinZ0 = -(APO + 0.06), skinZc = (skinZ1 + skinZ0) / 2, skinZd = skinZ1 - skinZ0;
    addN(sc, 'skin_main', 'vtm', M.paint, (g) => {
      g.color(P.white); g.box(1.34, 1.50, skinZd, 0.035).translate(0, 0.85, skinZc);
      g.color(P.graphite); g.box(1.38, 0.14, skinZd + 0.04, 0.01).translate(0, 0.07, skinZc);
      g.color(P.white2); g.box(1.35, 0.035, skinZd + 0.01, 0.008).translate(0, 1.60, skinZc);
      g.color(P.lightGrey); g.box(0.92, 0.02, skinZd - 0.32, 0.006).translate(0, 1.62, skinZc);
      g.color(P.steelDark);
      for (let k = 0; k < 4; k++) g.box(0.06, 0.012, skinZd - 0.42, 0.003).translate(-0.30 + k * 0.2, 1.635, skinZc);
      g.color(P.grey); g.box(0.008, 1.30, 0.008, 0.002).translate(0.675, 0.88, skinZc + 0.35);
      g.color(accent); g.box(0.012, 0.032, skinZd, 0.003).translate(0.672, 1.50, skinZc);
      // VTM vertical cylinder lift column at rear (hoist)
      g.color(P.lightGrey); g.cyl(0.075, 0.62, 20).translate(0, 1.58, skinZ0 + 0.22);
      g.color(P.aluDark); g.cyl(0.10, 0.05, 20).translate(0, 2.17, skinZ0 + 0.22);
      g.color(P.steelDark); g.cyl(0.028, 0.66, 12).translate(-0.10, 1.56, skinZ0 + 0.22);
      g.color(accent); g.annulus(0.08, 0.074, 0.03, 20).translate(0, 1.80, skinZ0 + 0.22);
    }, { pos: [0, 0, 0], part: 'vtm' });
    addLabel(sc, ctx, 'skin_main_lbl', 'vtm', 'skinmain', { w: 512, h: 84, lines: [{ text: '2300 KIYO MAINFRAME · VTM', font: '700 40px "Barlow Condensed", sans-serif', color: '#4a5563' }], bg: '#e6e9ec', radius: 5 },
      [0, 1.635, skinZc + 0.62], [-Math.PI / 2, 0, 0], 0.56, 0.09);

    /* skin visibility wiring: skin ON = cleanroom white covers, OFF = internal modules */
    const skinOn = (o) => !o.state || o.state.skin !== false;
    for (const n of sc.nodes) {
      if (!n.geo) continue;
      if (n.name.startsWith('skin_')) { n.visibleFn = (t, o) => skinOn(o); n.skin = true; }
      else if ((/^pm\d+_/.test(n.name) && !/^pm\d+_(pump|biasmatch)/.test(n.name)) || /^(vtm_|ll[AB]_|efem_glass|efem_frame|efem_rail|aligner|air_curtain|efem_arm|efem_hub|efem_base_carriage|ffu_body)/.test(n.name)) {
        if (!n.visibleFn) n.visibleFn = (t, o) => !skinOn(o);
      }
    }

    /* ---------- view & transfer metadata ---------- */
    const scope = {
      lpX, lpMid, Wefem, efemBase: [0, efemBaseY + 0.14, Z_EFEM_C + 0.10], align: [0, 1.185],
      ll: llInfo.map((l) => ({ key: l.key, cx: l.cx, cz: l.cz })),
      pm: pmInfo.map((p) => ({ name: p.name, x: p.x, z: p.z, yaw: p.yaw, ang: p.ang }))
    };
    sc.transfer = scope;
    sc.view = {
      target: [0, 1.12, 0.10],
      dist: ver.id === 'gx' ? 9.8 : 8.4,
      yaw: -0.92, pitch: 0.40,
      presets: { front: { yaw: 0, pitch: 0.14 }, iso: { yaw: -0.92, pitch: 0.40 }, top: { yaw: 0.0, pitch: 1.28 } }
    };
    sc.bbox = { x: Wefem / 2 + 0.85, y: 2.55, zMin: rfZ - 0.4, zMax: 2.15 };
    return sc;
  }

  /* ---------- Kiyo Process Module tower exterior — Cb 3-stack (kiyo-cb-gen-2d.png) ----------
     Local +Z = radial outward = Cb front (maintenance face).
       y 0.85 .. 2.05 : Cb 3-stack — bottom chamber box (0.85..1.36) / middle boards box (1.36..1.75)
                        / top TCP Match box (1.75..2.05, clean flat rectangle, no fan or hoses)
       y 0.00 .. 0.85 : open-front lower frame — white perforated column cabinets left & right,
                        dark chamber lower + turbo pump + Bias Match visible inside, no front panel
       right side     : twin-rail vertical lift column (floor .. 2.10) + white carriage blocks
       floor in front : pull-out GEN on slide tray, rear wall 5.5 cm ahead of the Cb front plane
                        (stays below y 0.60 → can never intersect the 3-stack). */
  function addPmTower(sc, ctx, M, ver, rn, pidx, opt) {
    const isStrip = ver.strip === pidx;
    const num = pidx + 1;
    const isGx = ver.id === 'gx';
    const accent = isStrip ? P.orange : ver.accent;
    const OFF = ver.panels === 'ivory' ? P.ivory : P.white, OFF2 = ver.panels === 'ivory' ? P.beige : P.white2;

    /* 3-stack vertical bands (brief: y 0.85 .. 2.05 only) */
    const Y0 = 0.85, Y1 = 1.36, Y2 = 1.75, Y3 = 2.05;
    const FW = 0.76, FD = 0.72;      // bottom chamber box (front face z = 0.36)
    const MW = 0.80, MD = 0.78;      // middle box          (front face z = 0.39)
    const TW = 0.68, TD = 0.68;      // TCP Match box       (front face z = 0.34)

    const lamText = isStrip ? 'Lam STRIP 45 Series' : ('Lam Kiyo ' + (ver.id === 'gx' ? 'GX Series' : (ver.id === 'e' ? 'E Series' : (ver.id === 'f' ? 'F Series' : (ver.id === 'c' ? 'C Series' : (ver.id === 'k45' ? '45 Series' : 'Series'))))));

    /* ---------- (1) lower open frame  y 0 .. 0.85 ---------- */
    addN(sc, 'skin_' + rn + '_base', 'kiyo', M.metalDark, (g) => {
      /* rear posts + under-frame steel — the front stays completely open */
      g.color(P.steelDark);
      for (const sx of [-1, 1]) g.box(0.055, 0.80, 0.055, 0.008).translate(sx * 0.30, 0.40, -0.29);
      g.box(0.72, 0.055, 0.06, 0.01).translate(0, 0.815, -0.30);
      g.box(0.06, 0.055, 0.38, 0.01).translate(0.30, 0.815, -0.14);
      g.box(0.06, 0.055, 0.38, 0.01).translate(-0.30, 0.815, -0.14);
      g.color(P.darkGrey); g.box(0.76, 0.035, 0.70, 0.008).translate(0, 0.832, 0);  // ceiling plate under the 3-stack
      g.color(P.steelDark);
      for (const sx of [-1, 1]) g.box(0.05, 0.04, 0.62, 0.008).translate(sx * 0.30, 0.03, -0.02);
      g.box(0.66, 0.04, 0.05, 0.008).translate(0, 0.03, -0.30);

      /* dark chamber lower body (seen through the open front) + teal collar */
      g.color('#2a2f36'); g.cyl(0.22, 0.27, 32).translate(0, 0.57, 0);
      g.color('#35635c'); g.annulus(0.232, 0.205, 0.035, 32).translate(0, 0.795, 0);
      g.color(P.graphite); g.cyl(0.165, 0.04, 24).translate(0, 0.545, 0);

      /* grey insulated jacket pipes (left inside) */
      g.color('#8a9098');
      g.tube([[-0.19, 0.80, 0.05], [-0.245, 0.62, 0.10], [-0.255, 0.36, 0.12], [-0.225, 0.09, 0.18]], 0.036, 10, false);
      g.tube([[-0.14, 0.79, -0.05], [-0.205, 0.55, 0.00], [-0.215, 0.28, 0.06], [-0.19, 0.08, 0.13]], 0.030, 10, false);
      g.color('#6f767e');
      for (let k = 0; k < 3; k++) g.annulus(0.039, 0.031, 0.022, 12).translate(-0.245, 0.52 - k * 0.10, 0.115 + k * 0.018);

      /* black harness bundle from pump / Bias Match out toward the GEN */
      g.color(P.rubber);
      g.tube([[0.05, 0.30, 0.16], [0.02, 0.17, 0.26], [-0.02, 0.10, 0.34], [-0.06, 0.09, 0.42]], 0.022, 8, false);
      g.tube([[0.10, 0.22, 0.20], [0.08, 0.12, 0.30], [0.05, 0.08, 0.38], [0.02, 0.08, 0.42]], 0.016, 6, false);
    }, { parent: rn, part: 'kiyo' });

    /* white perforated lower column cabinets — right & left of the open frame */
    addN(sc, 'skin_' + rn + '_colR', 'kiyo', M.paint, (g) => {
      const x = 0.335, w = 0.16, h = 0.80, d = 0.24, zc = 0.20, yc = 0.04 + h / 2;
      g.color(OFF); g.box(w, h, d, 0.018).translate(x, yc, zc);
      g.color(P.lightGrey); g.box(w + 0.008, 0.022, d + 0.008, 0.006).translate(x, 0.826, zc);
      g.color(P.grey); g.box(0.008, h - 0.06, 0.008, 0.002).translate(x + 0.04, yc, zc + d / 2 + 0.002);
      // perforated vent slots (upper front)
      g.color(P.midGrey);
      for (let k = 0; k < 7; k++) g.box(w - 0.045, 0.008, 0.010, 0.001).translate(x, 0.745 - k * 0.026, zc + d / 2 + 0.002);
      // small dark service panel + LEDs
      g.color(P.graphite); g.box(0.085, 0.12, 0.012, 0.003).translate(x, 0.42, zc + d / 2 + 0.002);
      g.color(P.ledGreen); g.cyl(0.006, 0.006, 8).translate(x - 0.02, 0.455, zc + d / 2 + 0.010);
      g.color(P.ledAmber); g.cyl(0.006, 0.006, 8).translate(x + 0.015, 0.455, zc + d / 2 + 0.010);
      g.color(P.steelDark); g.box(w + 0.03, 0.035, d + 0.05, 0.006).translate(x, 0.022, zc + 0.015);
    }, { parent: rn, part: 'kiyo' });
    addN(sc, 'skin_' + rn + '_colL', 'kiyo', M.paint, (g) => {
      const x = -0.335, w = 0.16, h = 0.80, d = 0.24, zc = 0.20, yc = 0.04 + h / 2;
      g.color(OFF); g.box(w, h, d, 0.018).translate(x, yc, zc);
      g.color(P.lightGrey); g.box(w + 0.008, 0.022, d + 0.008, 0.006).translate(x, 0.826, zc);
      g.color(P.grey); g.box(0.008, h - 0.06, 0.008, 0.002).translate(x - 0.042, yc, zc + d / 2 + 0.002);
      // perforated slots (lower front) + hinge + latch
      g.color(P.midGrey);
      for (let k = 0; k < 5; k++) g.box(w - 0.05, 0.008, 0.010, 0.001).translate(x, 0.30 - k * 0.026, zc + d / 2 + 0.002);
      g.color(P.steelDark); g.box(0.016, 0.09, 0.022, 0.004).translate(x + 0.085, yc, zc + d / 2 - 0.02);
      g.color(P.steel); g.box(0.030, 0.020, 0.018, 0.004).translate(x + 0.02, 0.50, zc + d / 2 + 0.012);
      g.color(P.steelDark); g.box(w + 0.03, 0.035, d + 0.05, 0.006).translate(x, 0.022, zc + 0.015);
    }, { parent: rn, part: 'kiyo' });

    /* ---------- (2) 3-stack: bottom chamber box  y 0.85 .. 1.36 ---------- */
    addN(sc, 'skin_' + rn + '_lower', 'kiyo', M.paint, (g) => {
      g.color(OFF); g.box(FW, Y1 - Y0, FD, 0.028).translate(0, (Y0 + Y1) / 2, 0);
      g.color(P.lightGrey); g.box(FW + 0.008, 0.024, FD + 0.008, 0.006).translate(0, Y1 - 0.012, 0);
      g.color(P.grey); g.box(0.012, (Y1 - Y0) - 0.05, 0.010, 0.002).translate(0.17, (Y0 + Y1) / 2, FD / 2 + 0.001);
      g.color(P.grey); g.box(0.010, 0.30, 0.010, 0.002).translate(-0.33, 1.05, FD / 2 + 0.001);
      // mesh vent patch (left-centre)
      g.color('#b0b7bf'); g.box(0.24, 0.13, 0.008, 0.002).translate(-0.15, 1.16, FD / 2 + 0.001);
      g.color(P.midGrey);
      for (let r = 0; r < 5; r++) g.box(0.22, 0.007, 0.010, 0.001).translate(-0.15, 1.205 - r * 0.022, FD / 2 + 0.004);
      // corner gusset brackets with bolts (top-left / top-right / bottom-right)
      for (const [bx, by] of [[-0.325, Y1 - 0.052], [0.325, Y1 - 0.052], [0.325, Y0 + 0.052]]) {
        g.color(P.lightGrey); g.box(0.075, 0.075, 0.016, 0.004).translate(bx, by, FD / 2 + 0.004);
        g.color(P.steelDark); g.cyl(0.010, 0.012, 8).translate(bx, by, FD / 2 + 0.012);
      }
      g.color(P.steel); g.box(0.020, 0.13, 0.022, 0.004).translate(FW / 2 - 0.012, 1.10, FD / 2 + 0.008);
    }, { parent: rn, part: 'kiyo' });
    addLabel(sc, ctx, 'skin_' + rn + '_lamlbl', 'kiyo', 'lamkiyo_lbl_' + (isStrip ? 'strip' : ver.id), {
      w: 560, h: 84, align: 'left', padX: 6,
      lines: [{ text: lamText, font: '600 48px "Barlow Condensed", sans-serif', color: '#5f6975', align: 'left' }]
    }, [-0.19, 0.925, FD / 2 + 0.006], [0, 0, 0], 0.34, 0.05, { parent: rn });
    addLabel(sc, ctx, 'skin_' + rn + '_warnA', 'kiyo', 'warn_danger', {
      w: 300, h: 170, bg: '#f4f4f2', border: '#222', borderW: 4, radius: 4,
      lines: [
        { text: 'DANGER', font: '700 46px "Barlow Condensed", sans-serif', color: '#c21d14', size: 0.55 },
        { text: 'HIGH VOLTAGE', font: '700 30px "Barlow Condensed", sans-serif', color: '#161616', size: 0.42 },
        { text: 'RF RADIATION', font: '600 24px "Barlow Condensed", sans-serif', color: '#161616', size: 0.34 }
      ]
    }, [0.075, 1.20, FD / 2 + 0.006], [0, 0, 0], 0.16, 0.105, { parent: rn });
    addLabel(sc, ctx, 'skin_' + rn + '_warnA2', 'kiyo', 'warn_sticker', {
      w: 340, h: 190, bg: '#f2c21a', border: '#1a1a1a', borderW: 6, radius: 6,
      lines: [
        { text: '▲ CAUTION', font: '700 46px "Barlow Condensed", sans-serif', color: '#161616', size: 0.5 },
        { text: 'HOT SURFACE · RF', font: '700 28px "Barlow Condensed", sans-serif', color: '#161616', size: 0.34 },
        { text: 'READ MANUAL', font: '600 24px "Barlow Condensed", sans-serif', color: '#161616', size: 0.3 }
      ]
    }, [0.075, 1.10, FD / 2 + 0.006], [0, 0, 0], 0.15, 0.085, { parent: rn });

    /* ---------- (3) 3-stack: middle box  y 1.36 .. 1.75 ---------- */
    addN(sc, 'skin_' + rn + '_mid', 'kiyo', M.paint, (g) => {
      g.color(OFF); g.box(MW, Y2 - Y1, MD, 0.030).translate(0, (Y1 + Y2) / 2, 0);
      g.color(P.lightGrey); g.box(MW + 0.008, 0.024, MD + 0.008, 0.006).translate(0, Y1 + 0.012, 0);
      g.color(P.grey); g.box(0.012, (Y2 - Y1) - 0.045, 0.010, 0.002).translate(0.10, (Y1 + Y2) / 2, MD / 2 + 0.001);
      g.color(P.grey); g.box(MW - 0.06, 0.010, 0.010, 0.002).translate(0, Y2 - 0.035, MD / 2 + 0.001);
      // right-edge latch handle
      g.color(P.steelDark); g.box(0.024, 0.14, 0.032, 0.006).translate(MW / 2 - 0.006, 1.50, MD / 2 + 0.012);
      g.color(P.steel); g.box(0.012, 0.10, 0.016, 0.003).translate(MW / 2 + 0.008, 1.50, MD / 2 + 0.016);
      // corner gusset plates with bolts
      for (const [bx, by] of [[-0.355, Y2 - 0.055], [0.355, Y2 - 0.055], [0.355, Y1 + 0.055], [-0.355, Y1 + 0.055]]) {
        g.color(P.lightGrey); g.box(0.075, 0.075, 0.016, 0.004).translate(bx, by, MD / 2 + 0.004);
        g.color(P.steelDark); g.cyl(0.010, 0.012, 8).translate(bx, by, MD / 2 + 0.012);
      }
      // small EMO button (lower right)
      g.color(P.yellow); g.box(0.085, 0.085, 0.012, 0.005).translate(0.285, 1.44, MD / 2 + 0.001);
      g.color(P.ledRed); g.cyl(0.030, 0.030, 16).translate(0.285, 1.44, MD / 2 + 0.004);
    }, { parent: rn, part: 'kiyo' });
    addLabel(sc, ctx, 'skin_' + rn + '_warnB', 'kiyo', 'warn_sticker', null, [-0.285, 1.60, MD / 2 + 0.006], [0, 0, 0], 0.125, 0.11, { parent: rn });
    addLabel(sc, ctx, 'skin_' + rn + '_warnC', 'kiyo', 'warn_danger', null, [-0.03, 1.61, MD / 2 + 0.006], [0, 0, 0], 0.17, 0.105, { parent: rn });
    addLabel(sc, ctx, 'skin_' + rn + '_warnC2', 'kiyo', 'warn_amber', {
      w: 340, h: 150, bg: '#f2c21a', border: '#1a1a1a', borderW: 6, radius: 6,
      lines: [
        { text: '⚠ WARNING', font: '700 48px "Barlow Condensed", sans-serif', color: '#161616', size: 0.55 },
        { text: 'RF POWER · HOT SURFACE', font: '700 26px "Barlow Condensed", sans-serif', color: '#161616', size: 0.42 }
      ]
    }, [-0.03, 1.475, MD / 2 + 0.006], [0, 0, 0], 0.17, 0.075, { parent: rn });
    addLabel(sc, ctx, 'skin_' + rn + '_warnC3', 'kiyo', 'warn_small', {
      w: 300, h: 160, bg: '#f4f4f2', border: '#222', borderW: 4, radius: 4,
      lines: [
        { text: 'NOTICE', font: '700 44px "Barlow Condensed", sans-serif', color: '#161616', size: 0.5 },
        { text: 'INTERLOCK · GROUND', font: '600 24px "Barlow Condensed", sans-serif', color: '#161616', size: 0.4 }
      ]
    }, [-0.165, 1.545, MD / 2 + 0.006], [0, 0, 0], 0.11, 0.06, { parent: rn });
    addLabel(sc, ctx, 'skin_' + rn + '_pm', 'kiyo', 'pmblue_' + (isStrip ? 'strip' : num), {
      w: 256, h: 96, bg: isStrip ? '#d77a1e' : '#1f5fa8', radius: 8,
      lines: [{ text: isStrip ? 'STRIP 45' : ('PM ' + num), font: '700 50px "Barlow Condensed", sans-serif', color: '#ffffff' }]
    }, [0.28, 1.70, MD / 2 + 0.006], [0, 0, 0], 0.15, 0.056, { parent: rn });
    if (isGx) {
      addLabel(sc, ctx, 'skin_' + rn + '_corvus', 'corvus', 'corvus_tag', {
        w: 460, h: 84, bg: '#2a2140', radius: 6, border: '#7a5cff', borderW: 4,
        lines: [{ text: 'CORVUS T · EDGE SHEATH', font: '700 36px "Barlow Condensed", sans-serif', color: '#d9ccff' }]
      }, [0.03, 1.722, MD / 2 + 0.006], [0, 0, 0], 0.30, 0.054, { parent: rn });
    }

    /* ---------- (4) 3-stack: TCP Match box  y 1.75 .. 2.05  (clean flat top) ---------- */
    const topPart = isStrip ? 'kiyo' : 'matchbox';
    addN(sc, 'skin_' + rn + '_top', topPart, M.metal, (g) => {
      g.color(OFF); g.box(TW, Y3 - Y2, TD, 0.024).translate(0, (Y2 + Y3) / 2, 0);
      g.color(P.lightGrey); g.box(TW + 0.008, 0.022, TD + 0.008, 0.006).translate(0, Y2 + 0.011, 0);
      g.color(OFF2); g.box(TW - 0.03, 0.016, TD - 0.03, 0.005).translate(0, Y3 + 0.006, 0);  // flat lid
      g.color(P.grey); g.box(TW - 0.05, 0.008, 0.008, 0.002).translate(0, Y2 + 0.045, TD / 2 + 0.001);
      // top corner latch plates with bolts
      for (const bx of [-0.235, 0.235]) {
        g.color(P.lightGrey); g.box(0.09, 0.016, 0.07, 0.004).translate(bx, Y3 + 0.016, TD / 2 - 0.05);
        g.color(P.steelDark); g.cyl(0.009, 0.012, 8).translate(bx, Y3 + 0.024, TD / 2 - 0.05);
      }
      // front bottom corner gussets
      for (const bx of [-0.30, 0.30]) {
        g.color(P.lightGrey); g.box(0.065, 0.065, 0.014, 0.004).translate(bx, Y2 + 0.048, TD / 2 + 0.004);
        g.color(P.steelDark); g.cyl(0.009, 0.012, 8).translate(bx, Y2 + 0.048, TD / 2 + 0.012);
      }
      if (isGx) { g.color(P.orange); g.box(TW + 0.004, 0.026, 0.012, 0.003).translate(0, Y2 + 0.10, TD / 2 + 0.006); }
    }, { parent: rn, part: topPart });
    addLabel(sc, ctx, 'skin_' + rn + '_warnT', 'kiyo', 'warn_danger', null, [-0.02, 1.90, TD / 2 + 0.006], [0, 0, 0], 0.17, 0.105, { parent: rn });

    /* ---------- (5) right-side twin vertical lift rail column (floor .. 2.10) ---------- */
    const colX = 0.492;
    addN(sc, 'skin_' + rn + '_col', 'kiyo', M.paint, (g) => {
      g.color(OFF); g.box(0.095, 1.99, 0.12, 0.016).translate(colX, 1.08, 0);
      // twin dark vertical lift rails
      for (const rx of [-0.027, 0.027]) { g.color(P.graphite); g.box(0.016, 1.86, 0.020, 0.003).translate(colX + rx, 1.08, 0.062); }
      // white carriage blocks riding on the rails
      g.color(P.lightGrey); g.box(0.125, 0.30, 0.055, 0.010).translate(colX, 1.45, 0.078);
      g.box(0.125, 0.11, 0.055, 0.010).translate(colX, 1.97, 0.078);
      // top cap + floor plinth + accent band
      g.color(P.aluDark); g.box(0.115, 0.05, 0.14, 0.010).translate(colX, 2.10, 0);
      g.box(0.115, 0.05, 0.14, 0.010).translate(colX, 0.045, 0);
      g.color(accent); g.box(0.099, 0.026, 0.124, 0.004).translate(colX, 0.86, 0);
    }, { parent: rn, part: 'kiyo' });

    /* ---------- (6) pull-out Bias RF / ESC Generator on floor slide tray (LVBP / HVBP) ---------- */
    addGenerator(sc, ctx, M, ver, rn);
  }

  /* ---------- Cb front-bottom pull-out generator: LVBP vs HVBP ----------
     The white housing with side U-handles that sits on the floor slide tray is a removable
     protective COVER with an L-shaped open cut-out on top. With the cover OFF the real
     metallic generator chassis is revealed: LVBP = compact single-deck bias RF module
     (AE Apex style) vs HVBP = tall HV-insulated chassis with cooling fins, bypass capacitors,
     HV DIN connector and dual water-cooling lines. The cover's rear wall sits 5.5 cm ahead of
     the Cb front plane and everything stays under y 0.60, inside the open-frame height band,
     so the GEN never intersects the 3-stack or the open frame. */
  function addGenerator(sc, ctx, M, ver, rn) {
    const gx = -0.14;             // left-of-centre on the tower front
    const gz0 = 0.36;             // Cb front plane (local +Z = radial outward)
    const genOf = (o) => (o.state && o.state.gen) || 'lvbp';
    const coverOn = (o) => !o.state || o.state.genCover === undefined ? true : !!o.state.genCover;

    for (const kind of ['lvbp', 'hvbp']) {
      const isH = kind === 'hvbp';
      const W = isH ? 0.56 : 0.50, H = isH ? 0.44 : 0.38, D = isH ? 0.62 : 0.54;
      const zBack = gz0 + 0.055;        // rear wall of the cover — 5.5 cm clear of the Cb front
      const zc = zBack + D / 2;         // cover centre z
      const zF = zc + D / 2;            // cover front face z
      const yTray = 0.07, yBase = yTray + 0.032;
      const nm = 'gen_' + kind + '_' + rn + '_';
      const part = 'biasgen';
      const coverPart = 'gencover';
      const visCover = (t, o) => genOf(o) === kind && coverOn(o);
      const visCore = (t, o) => genOf(o) === kind && !coverOn(o);
      const xL = gx - W / 2, xR = gx + W / 2;

      /* (a) floor telescoping slide rails + L-brackets + pull-out tray (always present) */
      addN(sc, nm + 'rail', part, M.metal, (g) => {
        const zRail0 = gz0 + 0.01, zRail1 = zF + 0.06, zLen = zRail1 - zRail0, zMid = (zRail0 + zRail1) / 2;
        g.color(P.steelDark);
        for (const sx of [-1, 1]) g.box(0.045, 0.030, zLen, 0.008).translate(gx + sx * (W / 2 - 0.05), 0.022, zMid);
        g.color(P.steel);
        for (const sx of [-1, 1]) g.box(0.030, 0.018, zLen - 0.10, 0.004).translate(gx + sx * (W / 2 - 0.05), 0.045, zMid);
        g.color(P.steelDark);
        for (const sx of [-1, 1]) for (const dz of [-0.18, 0.16]) g.box(0.020, 0.05, 0.035, 0.004).translate(gx + sx * (W / 2 - 0.05), 0.062, zc + dz);
        g.color(P.aluLight); g.box(W + 0.05, 0.030, D + 0.07, 0.008).translate(gx, yTray, zc + 0.005);
        g.color(P.steelDark); g.box(W + 0.02, 0.020, 0.04, 0.006).translate(gx, yTray + 0.02, zBack - 0.01);
      }, { parent: rn, part });

      /* (b) removable white protective COVER — L-shaped top cut-out + side U-handles */
      addN(sc, nm + 'cover', part, M.paint, (g) => {
        const t = 0.014, topY = yBase + H + t / 2;
        g.color(P.white);
        g.box(t, H, D, 0.004).translate(xL, yBase + H / 2, zc);
        g.box(t, H, D, 0.004).translate(xR, yBase + H / 2, zc);
        g.box(W, H, t, 0.004).translate(gx, yBase + H / 2, zF);
        g.box(W, H, t, 0.004).translate(gx, yBase + H / 2, zBack);
        // L-shaped top deck: full-width rear strip + left strip → open cut-out at the front-right
        g.color(P.white2);
        const rearD = D * 0.46, leftW = W * 0.52, frontD = D - rearD;
        g.box(W + 0.012, t, rearD, 0.004).translate(gx, topY, zBack + rearD / 2);
        g.box(leftW, t, frontD, 0.004).translate(xL + leftW / 2, topY, zF - frontD / 2);
        // folded rim around the cut-out
        g.color(P.grey);
        g.box(0.012, t + 0.006, frontD, 0.003).translate(xL + leftW, topY + 0.002, zF - frontD / 2);
        g.box(leftW, t + 0.006, 0.012, 0.003).translate(xL + leftW / 2, topY + 0.002, zF - frontD);
        // inner dark lining (visible through the top cut-out)
        g.color('#171a20'); g.box(W - 0.03, 0.012, D - 0.05, 0.002).translate(gx, yBase + 0.016, zc);
        // front folded seam
        g.color(P.grey); g.box(W - 0.06, 0.008, 0.008, 0.002).translate(gx, yBase + H * 0.58, zF + 0.008);
        // silver U-handles on both sides (vertical loops sticking out sideways)
        g.color(P.steel);
        for (const sd of [-1, 1]) {
          const hx = sd < 0 ? xL : xR;
          const hx2 = hx + sd * (isH ? 0.065 : 0.058);
          const hy = yBase + H * 0.42, hz = zc + D * 0.16, hh = 0.065;
          g.tube([[hx, hy + hh, hz], [hx2, hy + hh, hz], [hx2, hy - hh, hz], [hx, hy - hh, hz]], 0.013, 8, false);
        }
      }, { parent: rn, part: coverPart, visibleFn: visCover });
      addLabel(sc, ctx, nm + 'cover_lbl', coverPart, 'gen_cover_lbl', {
        w: 360, h: 96, bg: '#eef0f2', border: '#c2c8ce', borderW: 4, radius: 6,
        lines: [{ text: 'RF GENERATOR · PULL-OUT', font: '600 26px "Barlow Condensed", sans-serif', color: '#5a6572' }]
      }, [gx, yBase + H * 0.74, zF + 0.010], [0, 0, 0], 0.24, 0.06, { parent: rn, visibleFn: visCover });

      /* (c) internals: the actual metallic generator chassis (cover OFF) */
      if (!isH) {
        /* ---- LVBP: compact single-deck bias RF module (AE Apex style) ---- */
        addN(sc, nm + 'core', part, M.metal, (g) => {
          const chH = 0.115, yc = yBase + 0.02 + chH / 2;
          g.color(P.aluLight); g.box(W - 0.05, chH, D - 0.08, 0.012).translate(gx, yc, zc);
          g.color(P.aluDark); g.box(W - 0.03, 0.018, D - 0.06, 0.005).translate(gx, yBase + 0.012, zc); // skid plate
          const zf = zc + (D - 0.08) / 2;
          g.color(P.graphite); g.box(W - 0.08, chH - 0.02, 0.014, 0.004).translate(gx, yc, zf + 0.004);
          // breaker
          g.color(P.black); g.box(0.045, 0.05, 0.022, 0.004).translate(gx - W / 2 + 0.10, yc + 0.012, zf + 0.018);
          g.color(P.steel); g.box(0.016, 0.03, 0.016, 0.003).translate(gx - W / 2 + 0.10, yc + 0.02, zf + 0.032);
          // status LEDs (PWR / RF ON / FAULT)
          g.color(P.ledGreen); g.cyl(0.007, 0.01, 8).translate(gx - W / 2 + 0.155, yc + 0.03, zf + 0.018);
          g.color(P.ledCyan); g.cyl(0.007, 0.01, 8).translate(gx - W / 2 + 0.18, yc + 0.03, zf + 0.018);
          g.color(P.ledAmber); g.cyl(0.007, 0.01, 8).translate(gx - W / 2 + 0.205, yc + 0.03, zf + 0.018);
          // small LCD
          g.color('#0b1626'); g.box(0.10, 0.045, 0.012, 0.003).translate(gx - 0.02, yc + 0.022, zf + 0.014);
          // 208 V AC input connector block
          g.color(P.darkGrey); g.box(0.06, 0.05, 0.03, 0.006).translate(gx - 0.02, yc - 0.028, zf + 0.02);
          g.color(P.brass);
          for (let k = 0; k < 3; k++) g.cyl(0.004, 0.02, 6).translate(gx - 0.04 + k * 0.02, yc - 0.028, zf + 0.035);
          // RF OUT DIN connector (round, brass) + coax cable
          g.color(P.brass); g.cyl(0.030, 0.035, 14).translate(gx + W / 2 - 0.10, yc + 0.012, zf + 0.028);
          g.color(P.steel); g.cyl(0.020, 0.022, 12).translate(gx + W / 2 - 0.10, yc + 0.012, zf + 0.05);
          // water cooling quick-disconnect fittings (blue supply / red return)
          g.color(P.ledBlue); g.cyl(0.013, 0.04, 10).translate(gx + W / 2 - 0.17, yc - 0.025, zf + 0.03);
          g.color(P.ledRed); g.cyl(0.013, 0.04, 10).translate(gx + W / 2 - 0.21, yc - 0.025, zf + 0.03);
          // top heat-sink strip + name rail
          g.color(P.aluDark);
          for (let k = 0; k < 6; k++) g.box(0.012, 0.03, D - 0.16, 0.003).translate(gx - 0.12 + k * 0.045, yc + chH / 2 + 0.015, zc - 0.02);
          g.color(P.steelDark); g.box(0.12, 0.016, 0.03, 0.004).translate(gx + 0.10, yc + chH / 2 + 0.01, zf - 0.07);
        }, { parent: rn, part, visibleFn: visCore });
        addLabel(sc, ctx, nm + 'core_lbl', part, 'gen_lvbp_core', {
          w: 420, h: 110, bg: '#f0f1f2', border: '#b9bec4', borderW: 5, radius: 8,
          lines: [{ text: 'LVBP', font: '700 56px "Barlow Condensed", sans-serif', color: '#1f5fa8', size: 0.6 }, { text: 'BIAS RF MODULE · SINGLE-DECK · 208V', font: '600 22px "Barlow Condensed", sans-serif', color: '#3c4652', size: 0.36 }]
        }, [gx - W / 2 + 0.10, yBase + 0.02 + 0.115 + 0.035, zc - 0.02], [-Math.PI / 2, 0, 0], 0.24, 0.06, { parent: rn, visibleFn: visCore });
        addN(sc, nm + 'cables', part, M.rubber, (g) => {
          const chH = 0.115, yc = yBase + 0.02 + chH / 2, zf = zc + (D - 0.08) / 2;
          // standard RF coax: DIN -> into the Cb open frame
          g.color(P.rubber);
          g.tube([[gx + W / 2 - 0.10, yc + 0.012, zf + 0.06], [gx + W / 2 - 0.06, 0.30, gz0 + 0.10], [gx + W / 2 - 0.04, 0.60, gz0 + 0.04], [gx + W / 2 - 0.02, 0.78, gz0 - 0.08]], 0.024, 8, false);
          // 208V power cable + control lead
          g.color(P.darkGrey);
          g.tube([[gx - 0.02, yc - 0.028, zf + 0.04], [gx - 0.04, 0.26, gz0 + 0.10], [gx - 0.05, 0.50, gz0 + 0.03], [gx - 0.05, 0.72, gz0 - 0.06]], 0.019, 6, false);
          g.color(P.steelDark);
          g.tube([[gx + 0.10, yc + 0.04, zc - (D - 0.08) / 2], [gx + 0.12, 0.34, gz0 + 0.02], [gx + 0.12, 0.60, gz0 - 0.04], [gx + 0.12, 0.78, gz0 - 0.10]], 0.011, 6, false);
          // slim water hoses
          g.color('#2b8fa8');
          g.tube([[gx + W / 2 - 0.17, yc - 0.025, zf + 0.05], [gx + W / 2 - 0.20, 0.28, gz0 + 0.12], [gx + W / 2 - 0.22, 0.48, gz0 + 0.03], [gx + W / 2 - 0.22, 0.66, gz0 - 0.06]], 0.012, 6, false);
          g.color('#a2463b');
          g.tube([[gx + W / 2 - 0.21, yc - 0.025, zf + 0.05], [gx + W / 2 - 0.25, 0.27, gz0 + 0.09], [gx + W / 2 - 0.27, 0.46, gz0 + 0.01], [gx + W / 2 - 0.27, 0.64, gz0 - 0.08]], 0.012, 6, false);
        }, { parent: rn, part, visibleFn: visCore });
      } else {
        /* ---- HVBP: tall HV-insulated chassis + fins + bypass capacitors + HV DIN + dual water lines ---- */
        const chH = 0.20, yc = yBase + 0.02 + chH / 2;
        const zf = zc + (D - 0.08) / 2;
        addN(sc, nm + 'core', part, M.metal, (g) => {
          g.color(P.steel); g.box(W - 0.04, chH, D - 0.06, 0.012).translate(gx, yc, zc);
          g.color(P.aluDark); g.box(W - 0.02, 0.018, D - 0.04, 0.005).translate(gx, yBase + 0.012, zc);
          // front panel: HV breaker + interlock key + LEDs + LCD + 208V inlet + HV DIN + fittings
          g.color(P.graphite); g.box(W - 0.07, chH - 0.03, 0.014, 0.004).translate(gx, yc, zf + 0.004);
          g.color(P.black); g.box(0.055, 0.07, 0.026, 0.004).translate(gx - W / 2 + 0.10, yc + 0.02, zf + 0.02);
          g.color(P.steel); g.box(0.02, 0.042, 0.018, 0.003).translate(gx - W / 2 + 0.10, yc + 0.03, zf + 0.036);
          // key interlock + LEDs
          g.color(P.ledRed); g.cyl(0.010, 0.012, 10).translate(gx - W / 2 + 0.165, yc + 0.055, zf + 0.018);
          g.color(P.ledGreen); g.cyl(0.007, 0.01, 8).translate(gx - W / 2 + 0.195, yc + 0.055, zf + 0.018);
          g.color(P.ledAmber); g.cyl(0.007, 0.01, 8).translate(gx - W / 2 + 0.22, yc + 0.055, zf + 0.018);
          g.color('#0b1626'); g.box(0.12, 0.055, 0.012, 0.003).translate(gx - 0.03, yc + 0.03, zf + 0.014);
          // 208V inlet
          g.color(P.darkGrey); g.box(0.07, 0.06, 0.03, 0.006).translate(gx - 0.04, yc - 0.045, zf + 0.02);
          g.color(P.brass);
          for (let k = 0; k < 4; k++) g.cyl(0.0045, 0.02, 6).translate(gx - 0.06 + k * 0.015, yc - 0.045, zf + 0.036);
          // HV output DIN connector (big brass + red collar)
          g.color('#b8291f'); g.annulus(0.048, 0.03, 0.03, 16).translate(gx + W / 2 - 0.11, yc + 0.01, zf + 0.03);
          g.color(P.brass); g.cyl(0.032, 0.05, 14).translate(gx + W / 2 - 0.11, yc + 0.01, zf + 0.05);
          // dual water fittings
          g.color(P.ledBlue); g.cyl(0.016, 0.045, 10).translate(gx + W / 2 - 0.20, yc - 0.05, zf + 0.035);
          g.color(P.ledRed); g.cyl(0.016, 0.045, 10).translate(gx + W / 2 - 0.25, yc - 0.05, zf + 0.035);
          // HV insulation deck (epoxy top) + cooling fin stack
          g.color('#8ec5cf'); g.box(W - 0.08, 0.026, D - 0.10, 0.006).translate(gx, yc + chH / 2 + 0.015, zc);
          g.color(P.aluDark);
          for (let k = 0; k < 7; k++) g.box(W - 0.16, 0.026, 0.012, 0.003).translate(gx, yc + chH / 2 + 0.05, zc - 0.10 + k * 0.036);
          g.color(P.steelDark); g.box(W - 0.18, 0.012, D - 0.24, 0.004).translate(gx, yc + chH / 2 + 0.032, zc - 0.01);
          // bypass capacitors ×2 (blue cans) at the rear, rising through the cover cut-out
          for (const cx of [-0.12, 0.06]) {
            g.color(P.ledBlue); g.cyl(0.038, 0.13, 16).translate(gx + cx, yc + chH / 2 + 0.045, zc - D / 2 + 0.10);
            g.color(P.aluLight); g.cyl(0.042, 0.02, 16).translate(gx + cx, yc + chH / 2 + 0.175, zc - D / 2 + 0.10);
            g.color(P.copper); g.tube([[gx + cx, yc + chH / 2 + 0.19, zc - D / 2 + 0.10], [gx + cx, yc + chH / 2 + 0.22, zc - D / 2 + 0.03], [gx + cx * 0.4, yc + chH / 2 + 0.13, zc - D / 2 - 0.01]], 0.008, 6, false);
          }
          // HV DIN block at the rear-top
          g.color(P.graphite); g.box(0.13, 0.10, 0.10, 0.015).translate(gx + 0.17, yc + chH / 2 + 0.06, zc - D / 2 + 0.09);
          g.color(P.brass); g.cyl(0.028, 0.04, 12).translate(gx + 0.17, yc + chH / 2 + 0.06, zc - D / 2 + 0.02);
        }, { parent: rn, part, visibleFn: visCore });
        addLabel(sc, ctx, nm + 'core_lbl', part, 'gen_hvbp_core', {
          w: 420, h: 110, bg: '#f0f1f2', border: '#b9bec4', borderW: 5, radius: 8,
          lines: [{ text: 'HVBP', font: '700 56px "Barlow Condensed", sans-serif', color: '#c21d14', size: 0.6 }, { text: 'HV BIAS CHASSIS · BYPASS CAP ×2 · DUAL H₂O', font: '600 22px "Barlow Condensed", sans-serif', color: '#3c4652', size: 0.36 }]
        }, [gx - W / 2 + 0.10, yBase + 0.02 + chH + 0.032, zc - 0.02], [-Math.PI / 2, 0, 0], 0.25, 0.062, { parent: rn, visibleFn: visCore });
        addLabel(sc, ctx, nm + 'hvwarn', part, 'warn_hv_gen', {
          w: 300, h: 300, bg: '#f2c21a', border: '#1a1a1a', borderW: 8, radius: 10,
          custom: (c, w, h) => {
            c.fillStyle = '#161616'; c.beginPath(); c.moveTo(150, 40); c.lineTo(262, 240); c.lineTo(38, 240); c.closePath(); c.fill();
            c.fillStyle = '#f2c21a'; c.beginPath(); c.moveTo(150, 84); c.lineTo(228, 218); c.lineTo(72, 218); c.closePath(); c.fill();
            c.fillStyle = '#161616'; c.font = '700 40px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.fillText('HIGH', 150, 170);
            c.fillText('VOLTAGE', 150, 208);
            c.font = '700 30px "Barlow Condensed", sans-serif'; c.fillText('HV BIAS', 150, 278);
          }
        }, [gx + W / 2 - 0.08, yc + chH / 2 - 0.085, zf + 0.016], [0, 0, 0], 0.085, 0.085, { parent: rn, visibleFn: visCore });
        addN(sc, nm + 'cables', part, M.rubber, (g) => {
          // thick HV output cable from HV DIN into the Cb open frame
          g.color('#3a1f1f');
          g.tube([[gx + 0.17, yc + chH / 2 + 0.06, zc - D / 2 + 0.02], [gx + 0.18, 0.52, gz0 + 0.08], [gx + 0.18, 0.72, gz0 + 0.02], [gx + 0.20, 0.82, gz0 - 0.06]], 0.034, 10, false);
          // second HV lead
          g.color(P.darkGrey);
          g.tube([[gx + 0.09, yc + chH / 2 + 0.04, zc - D / 2 + 0.02], [gx + 0.06, 0.50, gz0 + 0.10], [gx + 0.04, 0.70, gz0 + 0.03], [gx + 0.02, 0.80, gz0 - 0.06]], 0.028, 8, false);
          // dual reinforced water lines (teal supply / red return) with couplings
          g.color('#1e8f9c');
          g.tube([[gx + W / 2 - 0.20, yc - 0.05, zf + 0.06], [gx + W / 2 - 0.26, 0.40, gz0 + 0.12], [gx + W / 2 - 0.32, 0.60, gz0 + 0.04], [gx + W / 2 - 0.34, 0.76, gz0 - 0.06]], 0.030, 8, false);
          g.color('#9b3a2f');
          g.tube([[gx + W / 2 - 0.25, yc - 0.05, zf + 0.06], [gx + W / 2 - 0.32, 0.38, gz0 + 0.09], [gx + W / 2 - 0.38, 0.58, gz0 + 0.01], [gx + W / 2 - 0.40, 0.74, gz0 - 0.08]], 0.030, 8, false);
          g.color(P.steel);
          g.cyl(0.038, 0.05, 12).translate(gx + W / 2 - 0.20, yc - 0.05, zf + 0.05);
          g.cyl(0.038, 0.05, 12).translate(gx + W / 2 - 0.25, yc - 0.05, zf + 0.05);
        }, { parent: rn, part, visibleFn: visCore });
      }
    }
  }

  /* ---------- chamber top assembly (cluster) ---------- */
  function buildChamberTop(sc, ctx, M, ver, rn, idx, opt) {
    const topY = 1.38; // top of square housing
    // coil shroud on top of housing
    const shroudR = 0.30;
    addN(sc, rn + '_shroud', 'antenna', M.paint, (g) => {
      g.color(P.alu); g.cyl(shroudR, 0.12, 32);
      g.color(P.aluDark); g.annulus(shroudR + 0.015, shroudR - 0.02, 0.02, 32).translate(0, 0.11, 0);
    }, { parent: rn, pos: [0, topY, 0] });
    // coil visible on top (small spiral) or glass
    if (ver.top === 'c' || ver.top === 'e') {
      addN(sc, rn + '_shroud_glass', 'antenna', M.viewport, (g) => { g.color(P.glassTint); g.disc(0.24, 0.008, 28); }, { parent: rn, pos: [0, topY + 0.125, 0] });
    }
    addN(sc, rn + '_coil', 'antenna', M.copper, (g) => {
      const spiral = (r0, r1, turns, y, rad) => {
        const pts = [];
        const n = 56;
        for (let k = 0; k <= n; k++) {
          const t = k / n, a = t * (Math.PI * 2) * turns + 0.6, r = r0 + t * (r1 - r0);
          pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
        }
        g.tube(pts, rad, 6, false);
      };
      if (ver.coil === 'dual') {
        g.color(P.copperBright); spiral(0.062, 0.135, 1.7, 0.128, 0.011);   // inner coil
        g.color(P.copper); spiral(0.158, 0.252, 2.1, 0.136, 0.012);        // outer coil
        // busbars
        g.color(P.copperBright); g.box(0.022, 0.012, 0.16, 0.003).translate(0.035, 0.143, -0.09);
        g.color(P.copper); g.box(0.022, 0.012, 0.20, 0.003).translate(0.185, 0.148, -0.14);
      } else {
        g.color(P.copperBright); spiral(0.065, 0.252, 2.7, 0.133, 0.012);
      }
    }, { parent: rn, pos: [0, topY, 0], part: 'antenna' });
    // cross-shaped ceramic standoffs + 8 vertical RF feedthroughs (upper TCP antenna)
    addN(sc, rn + '_cross', 'antenna', M.metal, (g) => {
      g.color(P.ceramic);
      g.box(0.54, 0.034, 0.05, 0.01).translate(0, 0.165, 0);
      g.box(0.05, 0.034, 0.54, 0.01).translate(0, 0.170, 0);
      g.color(P.ceramicAl); g.cyl(0.08, 0.045, 18).translate(0, 0.150, 0);
      g.color(P.steelDark); g.cyl(0.03, 0.02, 12).translate(0, 0.20, 0);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + Math.PI / 8;
        const cx = Math.cos(a) * 0.258, cz = Math.sin(a) * 0.258;
        g.color(P.steel); g.cyl(0.012, 0.17, 10).translate(cx, 0.115, cz);
        g.color(P.ceramic); g.cyl(0.022, 0.05, 10).translate(cx, 0.118, cz);
        g.color(P.copper); g.cyl(0.017, 0.028, 10).translate(cx, 0.138, cz);
        g.color(P.steelDark); g.cyl(0.020, 0.016, 10).translate(cx, 0.268, cz);
      }
    }, { parent: rn, pos: [0, topY, 0], part: 'antenna' });
    // matchbox on standoffs
    const mSize = ver.matchSize;
    const mbox = mSize === 'tall' ? [0.34, 0.40, 0.26] : (mSize === 'presto' ? [0.40, 0.34, 0.30] : [0.30, 0.28, 0.24]);
    const mY = topY + 0.14 + 0.14 + mbox[1] / 2;
    // thick black RF coaxial feed cable from matchbox to rear
    addN(sc, rn + '_rfcable', 'matchbox', M.rubber, (g) => {
      const z0 = -mbox[2] / 2, y0 = topY + 0.30;
      g.color(P.rubber);
      g.tube([[0, y0, z0], [0, y0 + 0.10, z0 - 0.16], [0.04, y0 - 0.06, z0 - 0.36], [0.04, topY + 0.08, z0 - 0.50]], 0.030, 8, false);
      g.color(P.steel); g.cyl(0.040, 0.06, 12).translate(0, y0, z0 - 0.01);
    }, { parent: rn, pos: [0, 0, 0], part: 'matchbox' });
    addN(sc, rn + '_match', 'matchbox', M.metal, (g) => {
      // standoffs
      g.color(P.aluDark);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.cyl(0.016, 0.14, 10).translate(sx * (mbox[0] / 2 - 0.03), -0.14 - mbox[1] / 2 + 0.02, sz * (mbox[2] / 2 - 0.03));
      g.color(P.alu); g.box(mbox[0], mbox[1], mbox[2], 0.02);
      // fins on top
      g.color(P.aluDark);
      for (let i = 0; i < 5; i++) g.box(mbox[0] - 0.06, 0.035, 0.012, 0.003).translate(0, mbox[1] / 2 + 0.012, -mbox[2] / 2 + 0.05 + i * ((mbox[2] - 0.10) / 4));
      // front panel
      g.color(P.graphite); g.box(mbox[0] - 0.08, mbox[1] - 0.10, 0.012, 0.004).translate(0, 0, mbox[2] / 2 + 0.004);
      g.color(P.ledGreen); g.cyl(0.011, 0.012, 8).translate(mbox[0] / 2 - 0.055, mbox[1] / 2 - 0.05, mbox[2] / 2 + 0.014);
      g.color(P.ledAmber); g.cyl(0.011, 0.012, 8).translate(mbox[0] / 2 - 0.085, mbox[1] / 2 - 0.05, mbox[2] / 2 + 0.014);
    }, { parent: rn, pos: [0, mY, 0] });
    addLabel(sc, ctx, rn + '_matchlbl', 'matchbox', 'match_' + mSize, {
      w: 320, h: 110, bg: '#1a1f26', radius: 6,
      lines: [{ text: mSize === 'presto' ? 'ARIA PRESTO' : 'RF MATCH', font: '700 36px "Barlow Condensed", sans-serif', color: '#dfe7f1', size: 0.62 }, { text: '13.56 MHz · 50 Ω', font: '600 28px "JetBrains Mono", monospace', color: '#7fdcff', size: 0.5 }]
    }, [0, mY + 0.01, mbox[2] / 2 + 0.012], [0, 0, 0], 0.20, 0.07, { parent: rn });

    // version-specific signatures
    if (ver.top === 'f') {
      // Hydra spider: 8 heater connector cables radiating
      addN(sc, rn + '_hydra_ring', 'antenna', M.metal, (g) => {
        g.color(P.aluDark); g.annulus(0.27, 0.22, 0.035, 32);
      }, { parent: rn, pos: [0, topY + 0.12, 0] });
      addN(sc, rn + '_hydra_spider', 'antenna', M.copper, (g) => {
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4 + Math.PI / 8;
          const c = Math.cos(a), s = Math.sin(a);
          g.color(k % 2 ? P.orange : P.steelDark);
          g.tube([[c * 0.10, topY + 0.16, s * 0.10], [c * 0.20, topY + 0.30, s * 0.20], [c * 0.30, topY + 0.22, s * 0.30], [c * 0.35, topY + 0.08, s * 0.35]], 0.010, 6, false);
          g.color(P.steel); g.cyl(0.016, 0.03, 10).translate(c * 0.35, topY + 0.075, s * 0.35);
        }
        g.color(P.aluDark); g.cyl(0.06, 0.05, 16).translate(0, topY + 0.15, 0);
      }, { parent: rn, part: 'antenna' });
    }
    if (ver.top === 'gx') {
      // ARIA Presto: radial heatsink fins + dual fan plenum
      addN(sc, rn + '_aria_fins', 'aria', M.metal, (g) => {
        g.color(P.aluDark);
        for (let k = 0; k < 12; k++) {
          g.place([0, topY + 0.20, 0], [0, k * Math.PI / 6, 0]);
          g.box(0.20, 0.11, 0.012, 0.003).translate(0.20, 0, 0);
          g.pop();
        }
        g.color(P.aluDark); g.cyl(0.31, 0.025, 32).translate(0, topY + 0.13, 0);
        g.cyl(0.31, 0.025, 32).translate(0, topY + 0.275, 0);
      }, { parent: rn, part: 'aria' });
      addN(sc, rn + '_aria_fans', 'aria', M.paint, (g) => {
        for (const sx of [-1, 1]) {
          g.color(P.darkGrey); g.cyl(0.11, 0.09, 24).translate(sx * 0.15, topY + 0.30, 0);
          g.color(P.midGrey); g.annulus(0.11, 0.092, 0.02, 24).translate(sx * 0.15, topY + 0.38, 0);
          g.color(P.aluDark); g.cyl(0.032, 0.02, 12).translate(sx * 0.15, topY + 0.39, 0);
          g.color(P.graphite);
          for (let b = 0; b < 5; b++) { g.place([sx * 0.15, topY + 0.395, 0], [0, b * Math.PI * 2 / 5, 0]); g.box(0.075, 0.008, 0.022, 0.002).translate(0.05, 0, 0); g.pop(); }
        }
      }, { parent: rn, part: 'aria' });
    }
    return null;
  }

  /* ---------- gas rack attached to each chamber (cluster) ---------- */
  function buildGasRack(sc, ctx, M, ver, rn, idx) {
    if (ver.gas === 'jts2' || ver.gas === 'jets') {
      // slim gas box module behind housing outer side
      addN(sc, rn + '_gas', 'gasCabinet', M.paint, (g) => {
        g.color(P.white2); g.box(0.26, 0.56, 0.36, 0.02);
        g.color(P.darkGrey); g.box(0.28, 0.03, 0.38, 0.006).translate(0, -0.265, 0);
        // MFC slots
        const n = ver.gas === 'jts2' ? 8 : 6;
        for (let i = 0; i < n; i++) {
          g.color(P.steelDark); g.box(0.06, 0.045, 0.012, 0.004).translate(-0.07, -0.20 + i * 0.052, 0.181);
          g.color(P.ledGreen); g.cyl(0.007, 0.008, 8).translate(-0.03, -0.20 + i * 0.052, 0.187);
        }
        // tubes up to top
        g.color(P.pipeSteel);
        g.tube([[-0.02, 0.28, 0.0], [-0.05, 0.46, 0.02], [-0.12, 0.56, 0.05], [-0.20, 0.62, 0.06]], 0.012, 6, false);
        g.tube([[0.04, 0.28, -0.06], [0.06, 0.44, -0.10], [0.0, 0.56, -0.14], [-0.10, 0.60, -0.12]], 0.010, 6, false);
      }, { parent: rn, pos: [0.50, 1.00, 0.0], part: 'gasCabinet' });
    } else {
      addN(sc, rn + '_gas_rack', 'gasCabinet', M.metal, (g) => {
        g.color(P.steelDark); g.box(0.14, 0.42, 0.34, 0.015);
        for (let i = 0; i < 4; i++) {
          g.color(P.alu); g.box(0.05, 0.05, 0.08, 0.006).translate(0.07, 0.15 - i * 0.085, -0.06 + (i % 2) * 0.14);
          g.color(P.ledGreen); g.cyl(0.007, 0.008, 8).translate(0.097, 0.15 - i * 0.085, -0.06 + (i % 2) * 0.14);
        }
        g.color(P.pipeSteel);
        g.tube([[0.05, 0.20, -0.05], [0.10, 0.36, -0.02], [0.06, 0.52, 0.04], [-0.06, 0.58, 0.06]], 0.011, 6, false);
      }, { parent: rn, pos: [0.45, 0.92, 0.0], part: 'gasCabinet' });
    }
    if (ver.id === 'gx') {
      addN(sc, rn + '_aegis', 'aegis', M.paint, (g) => {
        g.color(P.lightGrey); g.box(0.22, 0.24, 0.28, 0.02);
        g.color(P.orange); g.box(0.225, 0.025, 0.285, 0.004).translate(0, 0.10, 0);
        g.color(P.steelDark); g.box(0.14, 0.05, 0.012, 0.004).translate(0, 0.02, 0.141);
        g.color(P.ledCyan); g.cyl(0.009, 0.01, 8).translate(0.07, 0.055, 0.145);
        g.color(P.copper); g.tube([[0.0, 0.12, 0.0], [-0.06, 0.26, 0.02], [-0.16, 0.30, 0.06]], 0.012, 6, false);
      }, { parent: rn, pos: [-0.50, 1.22, -0.02], part: 'aegis' });
    }
  }

  /* ---------- gas tower at side of tool ---------- */
  function buildGasTower(sc, ctx, M, ver, pmInfo, pos) {
    const accent = ver.accent;
    if (ver.gas === 'jts2') {
      const rn = 'gastower';
      sc.root(rn, [pos.x, 0, pos.z], [0, -Math.PI / 2, 0]);
      addN(sc, rn + '_body', 'jets', M.paint, (g) => {
        g.color(P.white); g.box(1.05, 1.80, 0.48, 0.025).translate(0, 0.94, 0);
        g.color(P.lightGrey); g.box(1.07, 0.04, 0.50, 0.008).translate(0, 0.04, 0);
        g.color(P.graphite); g.box(1.0, 0.10, 0.44, 0.01).translate(0, 0.07, 0);
        // 16 MFC line slots
        for (let i = 0; i < 16; i++) {
          g.color(P.steelDark); g.box(0.05, 0.07, 0.014, 0.004).translate(-0.44 + (i % 8) * 0.125, 1.10 + Math.floor(i / 8) * 0.075, 0.243);
          g.color(i === 0 || i === 1 ? P.orange : P.ledGreen); g.cyl(0.007, 0.008, 8).translate(-0.42 + (i % 8) * 0.125, 1.125 + Math.floor(i / 8) * 0.075, 0.25);
        }
        g.color(P.darkGrey); g.box(0.70, 0.06, 0.02, 0.006).translate(0, 1.38, 0.247);
        g.color(P.midGrey);
        for (let v = 0; v < 5; v++) g.box(0.90, 0.012, 0.008, 0.002).translate(0, 1.68 - v * 0.028, 0.243);
        g.color(accent); g.box(1.045, 0.03, 0.012, 0.003).translate(0, 1.50, 0.243);
      }, { parent: rn });
      addLabel(sc, ctx, rn + '_lbl', 'jets', 'jets2', { w: 512, h: 100, lines: [{ text: 'JetStream 2 · SHB 16+1', font: '700 40px "Barlow Condensed", sans-serif', color: '#232c36' }], bg: '#dde1e5', radius: 6 },
        [0, 1.44, 0.251], [0, 0, 0], 0.50, 0.10, { parent: rn });
      addShadowNode(sc, pos.x, pos.z, 0.60, 0.36, 0.45);
    } else if (ver.gas === 'jets') {
      const rn = 'gastower';
      sc.root(rn, [pos.x, 0, pos.z], [0, -Math.PI / 2, 0]);
      addN(sc, rn + '_body', 'jets', M.paint, (g) => {
        g.color(P.lightGrey); g.box(0.80, 1.70, 0.46, 0.025).translate(0, 0.89, 0);
        g.color(P.graphite); g.box(0.76, 0.10, 0.42, 0.01).translate(0, 0.07, 0);
        for (let i = 0; i < 10; i++) {
          g.color(P.steelDark); g.box(0.055, 0.06, 0.014, 0.004).translate(-0.32 + (i % 5) * 0.16, 1.12 + Math.floor(i / 5) * 0.075, 0.233);
          g.color(P.ledGreen); g.cyl(0.007, 0.008, 8).translate(-0.30 + (i % 5) * 0.16, 1.14 + Math.floor(i / 5) * 0.075, 0.24);
        }
        g.color(accent); g.box(0.795, 0.03, 0.012, 0.003).translate(0, 1.42, 0.233);
        g.color(P.midGrey);
        for (let v = 0; v < 5; v++) g.box(0.66, 0.012, 0.008, 0.002).translate(0, 1.62 - v * 0.028, 0.233);
      }, { parent: rn });
      addLabel(sc, ctx, rn + '_lbl', 'jets', 'jets1', { w: 512, h: 100, lines: [{ text: 'JetStream · GAS BOX', font: '700 40px "Barlow Condensed", sans-serif', color: '#232c36' }], bg: '#dde1e5', radius: 6 },
        [0, 1.36, 0.241], [0, 0, 0], 0.40, 0.08, { parent: rn });
      addShadowNode(sc, pos.x, pos.z, 0.52, 0.34, 0.42);
    } else {
      const rn = 'gasracks';
      sc.root(rn, [pos.x, 0, pos.z], [0, -Math.PI / 2, 0]);
      addN(sc, rn + '_body', 'gasCabinet', M.paint, (g) => {
        g.color(P.lightGrey); g.box(0.60, 1.10, 0.40, 0.02).translate(0, 0.96, 0);
        g.color(P.steelDark); g.box(0.56, 0.50, 0.38, 0.015).translate(0, 0.32, 0);
        for (let i = 0; i < 4; i++) {
          g.color(P.alu); g.box(0.06, 0.06, 0.10, 0.008).translate(-0.20 + i * 0.13, 1.25, 0.18);
          g.color(P.ledGreen); g.cyl(0.008, 0.008, 8).translate(-0.20 + i * 0.13, 1.29, 0.186);
        }
        g.color(accent); g.box(0.605, 0.03, 0.012, 0.003).translate(0, 1.42, 0.193);
      }, { parent: rn });
      addLabel(sc, ctx, rn + '_lbl', 'gasCabinet', 'gasgrp', { w: 400, h: 90, lines: [{ text: 'GAS CABINET · MFC', font: '700 36px "Barlow Condensed", sans-serif', color: '#232c36' }], bg: '#dde1e5', radius: 6 },
        [0, 1.36, 0.201], [0, 0, 0], 0.34, 0.075, { parent: rn });
      addShadowNode(sc, pos.x, pos.z, 0.42, 0.30, 0.42);
    }
  }

  /* ---------- expose ---------- */
  global.KiyoModels = {
    P, VERSIONS, PARTS, makeMaterials, makeLabels, Scene, addN, addLabel, buildCluster, makeGrid, hex,
    runtime: { gen: 'lvbp' }
  };
})(window);
