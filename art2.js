/* SJPT 실전 연습 스튜디오 — 파라미터 SVG 일러스트 (문제 은행용) */
(function () {
  const C = {
    bg: "var(--art-bg)", floor: "var(--art-floor)", paper: "var(--art-paper)",
    line: "var(--art-line)", skin: "var(--art-skin)", cloth: "var(--art-cloth)",
    cloth2: "var(--art-cloth2)", soft: "var(--art-soft)", accent: "var(--art-accent)"
  };
  const S = (inner, label, h) =>
    `<svg class="art-svg" viewBox="0 0 400 ${h || 240}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  /* ── 사람 ─────────────────────────────── */
  function person(x, y, cloth, o) {
    o = o || {};
    const hair = o.hair || C.line;
    let arms = `<path d="M-13,-56 L-24,-30" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>
      <path d="M13,-56 L24,-30" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    if (o.arm === "up") arms = `<path d="M-13,-56 L-26,-86" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>
      <path d="M13,-56 L24,-30" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    if (o.arm === "phone") arms = `<path d="M-13,-56 L-22,-32" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>
      <path d="M13,-56 L24,-70" stroke="${cloth}" stroke-width="8" stroke-linecap="round" fill="none"/>`;
    const phone = o.arm === "phone" ? `<rect x="22" y="-86" width="11" height="18" rx="3" fill="${C.line}"/><rect x="24" y="-83" width="7" height="11" rx="1.5" fill="${C.soft}"/>` : "";
    const tie = o.tie ? `<path d="M0,-56 l-4,10 l4,14 l4,-14 z" fill="${C.accent}"/>` : "";
    const apron = o.apron ? `<path d="M-12,-52 l24,0 l2,22 l-28,0 z" fill="${C.paper}" opacity=".85"/>` : "";
    const coat = o.coat ? `<path d="M-15,-58 l8,34 M15,-58 l-8,34" stroke="${C.paper}" stroke-width="3" opacity=".9"/>` : "";
    const cap = o.cap ? `<path d="M-14,-80 a14,10 0 0 1 28,0 z" fill="${o.cap}"/>` : "";
    const glasses = o.glasses ? `<path d="M-8,-73 h6 M3,-73 h6" stroke="${C.line}" stroke-width="1.6"/>` : "";
    return `<g transform="translate(${x},${y})">
      <path d="M-13,-72 a13,13 0 0 1 26,0 q-13,-9 -26,0 z" fill="${hair}"/>
      <circle cx="0" cy="-72" r="12.5" fill="${C.skin}"/>
      <path d="M-15,-58 q15,-7 30,0 l4,34 q-19,5 -38,0 z" fill="${cloth}"/>
      ${tie}${apron}${coat}${arms}${phone}${cap}
      <path d="M-7,-24 L-7,0 M7,-24 L7,0" stroke="${C.line}" stroke-width="7" stroke-linecap="round"/>
      ${glasses}
      <circle cx="-4.5" cy="-73" r="1.4" fill="${C.line}"/><circle cx="4.5" cy="-73" r="1.4" fill="${C.line}"/>
    </g>`;
  }

  const floor = (y) => `<rect x="0" y="${y}" width="400" height="${240 - y}" fill="${C.floor}"/>`;
  const ground = (y) => `<rect x="0" y="${y}" width="400" height="${240 - y}" fill="${C.floor}"/>`;
  const sky = (kind) => {
    if (kind === "night") return `<rect width="400" height="240" fill="${C.bg}"/><circle cx="330" cy="44" r="16" fill="${C.soft}"/><circle cx="322" cy="38" r="14" fill="${C.bg}"/>`;
    let s = `<rect width="400" height="240" fill="${C.bg}"/>`;
    if (kind === "sun") s += `<circle cx="332" cy="44" r="20" fill="${C.accent}" opacity=".85"/>`;
    if (kind === "cloud" || kind === "rain") s += `<path d="M40,52 q14,-22 34,-10 q12,-18 34,-6 q20,-4 20,16 z" fill="${C.soft}" opacity=".7"/><path d="M250,40 q12,-18 30,-8 q14,-12 26,4 q14,2 10,14 z" fill="${C.soft}" opacity=".5"/>`;
    if (kind === "rain") for (let i = 0; i < 14; i++) s += `<line x1="${12 + (i % 7) * 56}" y1="${70 + Math.floor(i / 7) * 62}" x2="${4 + (i % 7) * 56}" y2="${88 + Math.floor(i / 7) * 62}" stroke="${C.cloth}" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`;
    if (kind === "snow") for (let i = 0; i < 12; i++) s += `<circle cx="${20 + (i % 6) * 60}" cy="${80 + Math.floor(i / 6) * 60}" r="3" fill="${C.paper}" opacity=".9"/>`;
    return s;
  };

  /* ── 사물 ─────────────────────────────── */
  const apple = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="${C.accent}"/><path d="M${x},${y - 12} q1,-5 4,-7" stroke="${C.line}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const fish = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="9" fill="${C.cloth2}"/><path d="M${x + 13},${y} l10,-7 v14 z" fill="${C.cloth2}"/><circle cx="${x - 7}" cy="${y - 2}" r="1.8" fill="${C.line}"/>`;
  const pencil = (x, y) => `<g transform="translate(${x},${y}) rotate(-18)"><rect x="-4" y="-16" width="8" height="30" rx="2" fill="${C.accent}"/><path d="M-4,14 l4,7 l4,-7 z" fill="${C.skin}"/><rect x="-4" y="-20" width="8" height="5" fill="${C.soft}"/></g>`;
  const flower = (x, y) => `<path d="M${x},${y} v-22" stroke="${C.cloth2}" stroke-width="2.4"/><circle cx="${x}" cy="${y - 26}" r="6" fill="${C.accent}"/><circle cx="${x - 7}" cy="${y - 30}" r="5" fill="${C.accent}" opacity=".8"/><circle cx="${x + 7}" cy="${y - 30}" r="5" fill="${C.accent}" opacity=".8"/><circle cx="${x}" cy="${y - 34}" r="5" fill="${C.accent}" opacity=".8"/>`;
  const book = (x, y) => `<rect x="${x - 13}" y="${y - 9}" width="26" height="18" rx="2" fill="${C.cloth}"/><rect x="${x - 13}" y="${y - 9}" width="5" height="18" fill="${C.line}" opacity=".25"/><path d="M${x - 5},${y - 4} h14" stroke="${C.paper}" stroke-width="2" opacity=".7"/>`;
  const chair = (x, y) => `<rect x="${x - 11}" y="${y - 26}" width="22" height="8" rx="2" fill="${C.cloth}"/><rect x="${x - 11}" y="${y - 18}" width="22" height="6" rx="2" fill="${C.cloth2}"/><path d="M${x - 8},${y - 12} v12 M${x + 8},${y - 12} v12" stroke="${C.line}" stroke-width="2.6" stroke-linecap="round"/>`;
  const cake = (x, y) => `<rect x="${x - 13}" y="${y - 12}" width="26" height="14" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="1.5"/><path d="M${x - 13},${y - 12} q13,-7 26,0" fill="${C.accent}" opacity=".85"/><circle cx="${x}" cy="${y - 18}" r="3.5" fill="${C.accent}"/>`;
  const miniPerson = (x, y) => `<circle cx="${x}" cy="${y - 30}" r="7" fill="${C.skin}"/><path d="M${x - 8},${y - 22} q8,-4 16,0 l2,16 q-10,4 -20,0 z" fill="${C.cloth}"/>`;
  const umbrella = (x, y, col) => `<path d="M${x - 34},${y} q34,-42 68,0 z" fill="${col || C.cloth2}"/><path d="M${x},${y} v30 q0,8 8,8 q6,0 7,-6" stroke="${C.line}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  const phoneIcon = (x, y) => `<rect x="${x - 9}" y="${y - 18}" width="18" height="30" rx="3" fill="${C.line}"/><rect x="${x - 7}" y="${y - 14}" width="14" height="20" rx="2" fill="${C.soft}"/>`;
  const wallet = (x, y) => `<rect x="${x - 16}" y="${y - 10}" width="32" height="20" rx="3" fill="${C.cloth}"/><rect x="${x + 2}" y="${y - 4}" width="14" height="8" rx="2" fill="${C.paper}"/>`;
  const bag = (x, y) => `<rect x="${x - 16}" y="${y - 12}" width="32" height="24" rx="5" fill="${C.cloth}"/><path d="M${x - 8},${y - 12} q8,-12 16,0" stroke="${C.line}" stroke-width="3" fill="none"/>`;
  const suitcase = (x, y) => `<rect x="${x - 18}" y="${y - 16}" width="36" height="30" rx="4" fill="${C.cloth}"/><path d="M${x - 8},${y - 16} v-6 h16 v6" stroke="${C.line}" stroke-width="2.6" fill="none"/><path d="M${x - 18},${y - 6} h36" stroke="${C.line}" stroke-width="1.6" opacity=".4"/>`;
  const shoe = (x, y) => `<path d="M${x - 18},${y - 8} q6,-8 16,-6 q10,2 18,8 q4,6 -2,7 h-30 q-4,-2 -2,-9 z" fill="${C.cloth}"/><path d="M${x - 20},${y - 1} h40" stroke="${C.line}" stroke-width="3"/>`;
  const clockIcon = (x, y, r, h, m) => {
    const hh = (h % 12) * 30 + m * 0.5, mm = m * 6;
    return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${C.paper}" stroke="${C.line}" stroke-width="3"/>
      <line x1="${x}" y1="${y}" x2="${x}" y2="${y - r * 0.55}" stroke="${C.line}" stroke-width="${r * 0.09}" stroke-linecap="round" transform="rotate(${hh} ${x} ${y})"/>
      <line x1="${x}" y1="${y}" x2="${x}" y2="${y - r * 0.8}" stroke="${C.accent}" stroke-width="${r * 0.06}" stroke-linecap="round" transform="rotate(${mm} ${x} ${y})"/>
      <circle cx="${x}" cy="${y}" r="3" fill="${C.line}"/></g>`;
  };
  const desk = (x, y, w) => `<rect x="${x}" y="${y}" width="${w || 150}" height="10" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>
    <path d="M${x + 14},${y + 10} v36 M${x + (w || 150) - 14},${y + 10} v36" stroke="${C.line}" stroke-width="4" stroke-linecap="round"/>`;
  const counter = (x, y, w) => `<rect x="${x}" y="${y}" width="${w || 200}" height="12" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>
    <rect x="${x}" y="${y + 12}" width="${w || 200}" height="40" fill="${C.soft}" opacity=".4"/>`;
  const boxes = (x, y) => `<rect x="${x - 20}" y="${y - 18}" width="40" height="18" rx="2" fill="${C.cloth2}" opacity=".8"/><rect x="${x - 12}" y="${y - 34}" width="28" height="16" rx="2" fill="${C.cloth2}" opacity=".55"/><path d="M${x - 20},${y - 27} h40 M${x},${y - 34} v16" stroke="${C.line}" stroke-width="1.4" opacity=".4"/>`;
  const door = (x, y) => `<rect x="${x}" y="${y - 96}" width="66" height="96" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2.4"/><circle cx="${x + 54}" cy="${y - 48}" r="3.4" fill="${C.line}"/><path d="M${x + 8},${y - 88} h50" stroke="${C.soft}" stroke-width="2"/>`;
  const bed = (x, y) => `<rect x="${x}" y="${y - 26}" width="120" height="26" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><rect x="${x + 6}" y="${y - 44}" width="44" height="20" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M${x},${y - 46} v46 M${x + 120},${y - 20} v20" stroke="${C.line}" stroke-width="4" stroke-linecap="round"/>`;
  const car = (x, y) => `<rect x="${x - 70}" y="${y - 46}" width="140" height="40" rx="10" fill="${C.cloth}"/><path d="M${x - 48},${y - 46} q10,-22 44,-22 q32,0 44,22 z" fill="${C.soft}"/><circle cx="${x - 42}" cy="${y}" r="12" fill="${C.line}"/><circle cx="${x + 42}" cy="${y}" r="12" fill="${C.line}"/><circle cx="${x - 42}" cy="${y}" r="5" fill="${C.soft}"/><circle cx="${x + 42}" cy="${y}" r="5" fill="${C.soft}"/>`;
  const plane = (x, y) => `<path d="M${x - 60},${y} l40,-12 l30,-30 q4,-6 8,0 l-6,28 l34,10 q6,2 0,6 l-34,6 l-2,26 q-2,6 -6,0 l-14,-26 l-40,-4 q-6,-1 -10,-4 z" fill="${C.cloth}"/>`;
  const dog = (x, y) => `<g><ellipse cx="${x}" cy="${y - 11}" rx="15" ry="9" fill="${C.skin}"/><circle cx="${x + 14}" cy="${y - 22}" r="9" fill="${C.skin}"/><path d="M${x + 8},${y - 30} l-4,-8 l8,4 z" fill="${C.line}" opacity=".6"/><path d="M${x + 18},${y - 30} l4,-8 l-8,4 z" fill="${C.line}" opacity=".6"/><path d="M${x - 12},${y - 2} v8 M${x - 2},${y - 2} v8 M${x + 8},${y - 2} v8" stroke="${C.line}" stroke-width="3" stroke-linecap="round"/><path d="M${x - 15},${y - 14} q-10,-8 -2,-14" stroke="${C.skin}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="${x + 17}" cy="${y - 24}" r="1.6" fill="${C.line}"/></g>`;
  const paper = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w || 54}" height="${h || 66}" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="1.8"/><path d="M${x + 8},${y + 16} h${(w || 54) - 16} M${x + 8},${y + 28} h${(w || 54) - 16} M${x + 8},${y + 40} h${(w || 54) - 26}" stroke="${C.soft}" stroke-width="3" stroke-linecap="round"/>`;
  const tree = (x, y, s) => `<rect x="${x - 4}" y="${y - (s || 30)}" width="8" height="${s || 30}" fill="${C.line}" opacity=".5"/><circle cx="${x}" cy="${y - (s || 30) - 10}" r="${(s || 30) * 0.62}" fill="${C.cloth2}" opacity=".7"/>`;
  const bench = (x, y) => `<rect x="${x - 34}" y="${y - 18}" width="68" height="7" rx="2" fill="${C.cloth}"/><rect x="${x - 34}" y="${y - 30}" width="68" height="6" rx="2" fill="${C.cloth}" opacity=".8"/><path d="M${x - 26},${y - 11} v11 M${x + 26},${y - 11} v11" stroke="${C.line}" stroke-width="3" stroke-linecap="round"/>`;
  const storeFront = (x, y, label) => `<rect x="${x}" y="${y - 96}" width="150" height="96" rx="5" fill="${C.paper}" stroke="${C.line}" stroke-width="2.4"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${x + i * 19},${y - 96} l9,16 h9 z" fill="${i % 2 ? C.cloth2 : C.paper}" opacity=".85" stroke="${C.line}" stroke-width=".8"/>`).join("")}
    <rect x="${x + 18}" y="${y - 66}" width="114" height="52" rx="3" fill="${C.soft}" opacity=".5"/>
    <text x="${x + 75}" y="${y - 34}" text-anchor="middle" font-size="12" fill="${C.line}" font-family="Pretendard, sans-serif">${esc(label || "店")}</text>`;

/*************** count ***************/
function countArt(kind, n) {
  const obj = { apple, fish, pencil, flower, book, chair, cake, person: miniPerson }[kind] || apple;
  const cols = Math.min(n, n > 5 ? 6 : n);
  const rows = Math.ceil(n / cols);
  const gapX = 320 / (cols + 0.4), gapY = 46;
  let items = "";
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = Math.min(cols, n - r * cols);
    const x = 200 - ((inRow - 1) * gapX) / 2 + c * gapX;
    const y = 132 - (rows - 1) * gapY / 2 + r * gapY;
    items += obj(x, y);
  }
  const surface = kind === "fish"
    ? `<rect x="54" y="52" width="292" height="112" rx="10" fill="${C.soft}" opacity=".35" stroke="${C.line}" stroke-width="2.4"/><path d="M64,150 q30,-10 60,0 q30,8 60,0 q30,-8 60,0 q30,8 50,0" stroke="${C.cloth2}" stroke-width="2" fill="none" opacity=".5"/>`
    : `<rect x="46" y="${120 + rows * gapY / 2 - 4}" width="308" height="12" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>`;
  return S(`${C.bg ? `<rect width="400" height="240" fill="${C.bg}"/>` : ""}${floor(184)}
    <rect x="30" y="34" width="340" height="116" rx="8" fill="${C.soft}" opacity=".22"/>
    ${surface}${items}`, "그림 속 사물의 개수를 묻는 그림");
}

/*************** clock ***************/
function clockArt(h, m) {
  const hh = (h % 12) * 30 + m * 0.5;
  return S(`<rect width="400" height="240" fill="${C.bg}"/>${floor(190)}
    <circle cx="200" cy="104" r="68" fill="${C.paper}" stroke="${C.line}" stroke-width="4"/>
    <circle cx="200" cy="104" r="57" fill="none" stroke="${C.soft}" stroke-width="1.6"/>
    ${[...Array(12)].map((_, i) => `<line x1="200" y1="50" x2="200" y2="${i % 3 === 0 ? 58 : 55}" stroke="${C.line}" stroke-width="${i % 3 === 0 ? 3 : 1.5}" transform="rotate(${i * 30} 200 104)"/>`).join("")}
    <text x="200" y="62" text-anchor="middle" font-size="10" fill="${C.line}" font-family="JetBrains Mono, monospace">12</text>
    <text x="248" y="108" text-anchor="middle" font-size="10" fill="${C.line}" font-family="JetBrains Mono, monospace">3</text>
    <text x="200" y="158" text-anchor="middle" font-size="10" fill="${C.line}" font-family="JetBrains Mono, monospace">6</text>
    <text x="152" y="108" text-anchor="middle" font-size="10" fill="${C.line}" font-family="JetBrains Mono, monospace">9</text>
    <line x1="200" y1="104" x2="200" y2="74" stroke="${C.line}" stroke-width="6" stroke-linecap="round" transform="rotate(${hh} 200 104)"/>
    <line x1="200" y1="104" x2="200" y2="58" stroke="${C.accent}" stroke-width="3.4" stroke-linecap="round" transform="rotate(${m * 6} 200 104)"/>
    <circle cx="200" cy="104" r="5" fill="${C.line}"/>
    <rect x="300" y="150" width="70" height="36" rx="6" fill="${C.cloth2}" opacity=".18"/>`, "지금 몇 시인지 묻는 시계 그림");
}

/*************** calendar ***************/
function calArt(kind, a, b) {
  const WD = ["月", "火", "水", "木", "金", "土", "日"];
  if (kind === "w") {
    const idx = Math.max(0, WD.indexOf(a));
    return S(`<rect width="400" height="240" fill="${C.bg}"/>${floor(196)}
      <rect x="44" y="46" width="312" height="128" rx="8" fill="${C.paper}" stroke="${C.line}" stroke-width="3"/>
      <text x="200" y="76" text-anchor="middle" font-size="14" fill="${C.line}" font-family="Pretendard, sans-serif">今週の予定</text>
      ${WD.map((d, i) => {
        const x = 74 + i * 40, on = i === idx;
        return `<rect x="${x - 15}" y="92" width="32" height="34" rx="5" fill="${on ? C.accent : C.soft}" opacity="${on ? 1 : .45}"/>
          <text x="${x + 1}" y="115" text-anchor="middle" font-size="15" fill="${on ? "#fff" : C.line}" font-family="Pretendard, sans-serif">${d}</text>
          ${on ? `<text x="${x + 1}" y="146" text-anchor="middle" font-size="10" fill="${C.accent}" font-family="Pretendard, sans-serif">今日</text>` : ""}`;
      }).join("")}
      <text x="200" y="164" text-anchor="middle" font-size="10" fill="${C.line}" opacity=".6" font-family="Pretendard, sans-serif">カレンダー</text>`, "오늘 무슨 요일인지 묻는 달력 그림");
  }
  const mon = a, day = b;
  const first = new Date(2026, mon - 1, 1).getDay(); // 0=일
  const offset = (first + 6) % 7;
  const last = new Date(2026, mon, 0).getDate();
  let cells = "";
  for (let i = 0; i < offset + last; i++) {
    const r = Math.floor(i / 7), c = i % 7;
    const d = i - offset + 1;
    const x = 62 + c * 40, y = 92 + r * 26;
    const on = d === day;
    if (d > 0) cells += `<text x="${x}" y="${y}" text-anchor="middle" font-size="11" fill="${on ? C.accent : C.line}" font-weight="${on ? 700 : 400}" font-family="Pretendard, sans-serif">${d}</text>`;
    if (on) cells += `<circle cx="${x}" cy="${y - 4}" r="11" fill="none" stroke="${C.accent}" stroke-width="2.4"/>`;
  }
  return S(`<rect width="400" height="240" fill="${C.bg}"/>${floor(206)}
    <rect x="36" y="40" width="328" height="166" rx="10" fill="${C.paper}" stroke="${C.line}" stroke-width="3"/>
    <text x="200" y="70" text-anchor="middle" font-size="18" fill="${C.accent}" font-family="Pretendard, sans-serif">${mon}月</text>
    ${["月", "火", "水", "木", "金", "土", "日"].map((d, i) => `<text x="${62 + i * 40}" y="86" text-anchor="middle" font-size="9" fill="${C.line}" opacity=".7" font-family="Pretendard, sans-serif">${d}</text>`).join("")}
    ${cells}`, "오늘 몇 월 며칠인지 묻는 달력 그림");
}

/*************** phone ***************/
function phoneArt(num) {
  return S(`<rect width="400" height="240" fill="${C.bg}"/>${floor(186)}
    <rect x="54" y="56" width="292" height="126" rx="8" fill="${C.paper}" stroke="${C.line}" stroke-width="3"/>
    <path d="M54,84 h292" stroke="${C.line}" stroke-width="2.4"/>
    ${[...Array(8)].map((_, i) => `<path d="M${54 + i * 36.5},56 l18,28 h18 z" fill="${i % 2 ? C.cloth2 : C.paper}" stroke="${C.line}" stroke-width="1.2"/>`).join("")}
    <text x="200" y="50" text-anchor="middle" font-size="13" fill="${C.line}" font-family="Pretendard, sans-serif">カフェ ひかり</text>
    <rect x="88" y="96" width="224" height="56" rx="6" fill="${C.paper}" stroke="${C.line}" stroke-width="2.4"/>
    <text x="200" y="118" text-anchor="middle" font-size="10" fill="${C.line}" opacity=".7" font-family="Pretendard, sans-serif">お問い合わせ</text>
    <text x="200" y="142" text-anchor="middle" font-size="18" fill="${C.line}" letter-spacing="1" font-family="JetBrains Mono, monospace">${esc(num)}</text>
    <rect x="150" y="166" width="100" height="54" rx="4" fill="${C.cloth}" opacity=".85"/>
    <rect x="162" y="176" width="76" height="38" rx="3" fill="${C.soft}" opacity=".5"/>
    <circle cx="200" cy="196" r="4" fill="${C.paper}"/>`, "가게 간판의 전화번호를 묻는 그림");
}

/*************** price ***************/
function priceArt(price, item) {
  const it = item === "bag" ? bag(140, 150) : item === "shoe" ? shoe(140, 152)
    : item === "book" ? book(140, 150)
    : item === "cake" ? cake(140, 152)
    : item === "apple" ? apple(140, 150)
    : item === "umbrella" ? umbrella(140, 112, C.cloth)
    : `<rect x="120" y="128" width="44" height="26" rx="4" fill="${C.cloth}"/>`;
  const bigItem = item === "bag" ? `<g transform="translate(128,146) scale(1.7)"><rect x="-16" y="-12" width="32" height="24" rx="5" fill="${C.cloth}"/><path d="M-8,-12 q8,-12 16,0" stroke="${C.line}" stroke-width="2.4" fill="none"/></g>`
    : item === "shoe" ? `<g transform="translate(128,150) scale(1.7)"><path d="M-18,-8 q6,-8 16,-6 q10,2 18,8 q4,6 -2,7 h-30 q-4,-2 -2,-9 z" fill="${C.cloth}"/><path d="M-20,-1 h40" stroke="${C.line}" stroke-width="3"/></g>`
    : item === "book" ? `<g transform="translate(128,146) scale(2.0)">${book(0, 0)}</g>`
    : item === "cake" ? `<g transform="translate(128,156) scale(2.0)">${cake(0, 0)}</g>`
    : item === "apple" ? `<g transform="translate(128,146) scale(2.2)">${apple(0, 0)}</g>`
    : item === "umbrella" ? `<g transform="translate(128,110) scale(1.5)">${umbrella(0, 0, C.cloth)}</g>`
    : `<rect x="96" y="112" width="64" height="40" rx="6" fill="${C.cloth}"/>`;
  return S(`<rect width="400" height="240" fill="${C.bg}"/>${floor(188)}
    <rect x="58" y="40" width="284" height="136" rx="10" fill="${C.paper}" stroke="${C.line}" stroke-width="3"/>
    ${bigItem}
    <g><path d="M214,96 h96 l16,26 l-16,26 h-96 z" fill="${C.accent}" opacity=".92"/>
    <circle cx="226" cy="122" r="4" fill="${C.paper}"/>
    <text x="272" y="130" text-anchor="middle" font-size="24" fill="#fff" font-family="JetBrains Mono, monospace">${price}円</text></g>
    <path d="M198,122 h16" stroke="${C.line}" stroke-width="2" stroke-dasharray="3 3"/>`, "상품 가격을 묻는 그림");
}

/*************** floor ***************/
function floorArt(n) {
  let rows = "";
  for (let i = 6; i >= 1; i--) {
    const y = 60 + (6 - i) * 24;
    const on = i === n;
    rows += `<rect x="120" y="${y}" width="160" height="20" rx="3" fill="${on ? C.accent : C.soft}" opacity="${on ? 1 : .6}"/>
      <text x="200" y="${y + 15}" text-anchor="middle" font-size="11" fill="${on ? "#fff" : C.line}" font-family="Pretendard, sans-serif">${i}F ${on ? "受付" : ""}</text>`;
  }
  return S(`<rect width="400" height="240" fill="${C.bg}"/>${ground(206)}
    <rect x="112" y="52" width="176" height="152" rx="6" fill="${C.paper}" stroke="${C.line}" stroke-width="2.6"/>
    ${rows}
    <rect x="188" y="204" width="24" height="2" fill="${C.line}" opacity=".4"/>
    <path d="M292,120 l16,0 M300,112 l8,8 l-8,8" stroke="${C.accent}" stroke-width="3" fill="none" stroke-linecap="round"/>`, "몇 층인지 묻는 건물 그림");
}

/*************** weather ***************/
function weatherArt(kind) {
  const rain = kind === "rain" ? [...Array(16)].map((_, i) => `<line x1="${10 + (i % 8) * 50}" y1="${60 + Math.floor(i / 8) * 54}" x2="${2 + (i % 8) * 50}" y2="${80 + Math.floor(i / 8) * 54}" stroke="${C.cloth}" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>`).join("") : "";
  const sun = kind === "sun" ? `<circle cx="86" cy="62" r="22" fill="${C.accent}" opacity=".9"/>` : "";
  return S(`<rect width="400" height="240" fill="${C.bg}"/>${ground(190)}
    ${sun}${rain}
    <path d="M250,58 q14,-24 38,-12 q14,-18 36,-4 q22,-2 20,18 z" fill="${C.soft}" opacity=".55"/>
    ${person(190, 190, C.cloth, { arm: "up" })}
    ${umbrella(196, 96, C.accent)}
    <rect x="300" y="150" width="74" height="40" rx="4" fill="${C.cloth2}" opacity=".18"/>`, "오늘 날씨를 묻는 그림");
}

/*************** hours ***************/
function hoursArt(o, c) {
  return S(`<rect width="400" height="240" fill="${C.bg}"/>${floor(196)}
    <rect x="52" y="34" width="296" height="160" rx="8" fill="${C.paper}" stroke="${C.line}" stroke-width="3"/>
    <text x="200" y="62" text-anchor="middle" font-size="16" fill="${C.line}" font-family="Pretendard, sans-serif">図 書 館</text>
    <path d="M60,72 h280" stroke="${C.soft}" stroke-width="2"/>
    ${clockIcon(120, 112, 30, o, 0)}
    ${clockIcon(280, 112, 30, c, 0)}
    <text x="120" y="162" text-anchor="middle" font-size="14" fill="${C.cloth2}" font-family="JetBrains Mono, monospace">${o}:00 開館</text>
    <text x="280" y="162" text-anchor="middle" font-size="14" fill="${C.accent}" font-family="JetBrains Mono, monospace">${c}:00 閉館</text>
    <path d="M156,112 h88" stroke="${C.line}" stroke-width="1.6" stroke-dasharray="4 4" opacity=".5"/>`, "도서관 운영 시간을 묻는 그림");
}

/*************** scene (3부) ***************/
function sceneArt(setting, rel) {
  const set = {
    cafe: `${sky("sun")}<rect x="0" y="0" width="400" height="240" fill="${C.bg}"/><rect x="250" y="44" width="110" height="80" rx="6" fill="${C.soft}" opacity=".45"/><path d="M305,44 v80 M250,84 h110" stroke="${C.paper}" stroke-width="3"/>${floor(190)}<ellipse cx="160" cy="150" rx="62" ry="12" fill="${C.paper}" stroke="${C.line}" stroke-width="2.2"/><path d="M112,150 v34 M208,150 v34" stroke="${C.line}" stroke-width="4" stroke-linecap="round"/><rect x="140" y="132" width="14" height="16" rx="3" fill="${C.cloth2}"/><rect x="170" y="132" width="14" height="16" rx="3" fill="${C.accent}"/>`,
    office: `<rect width="400" height="240" fill="${C.bg}"/>${floor(190)}<rect x="232" y="42" width="132" height="84" rx="6" fill="${C.paper}" stroke="${C.line}" stroke-width="2.2"/><path d="M244,104 l30,-28 l22,16 l26,-32 l24,44 z" fill="${C.cloth2}" opacity=".4"/>${desk(60, 148, 160)}<rect x="86" y="118" width="42" height="30" rx="3" fill="${C.line}" opacity=".8"/><rect x="90" y="122" width="34" height="20" rx="2" fill="${C.soft}"/>`,
    shop: `<rect width="400" height="240" fill="${C.bg}"/>${floor(200)}${counter(58, 150, 284)}<rect x="70" y="52" width="120" height="76" rx="5" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M80,72 h100 M80,90 h100 M80,108 h70" stroke="${C.soft}" stroke-width="3"/>`,
    school: `<rect width="400" height="240" fill="${C.bg}"/>${floor(196)}<rect x="180" y="40" width="190" height="104" rx="5" fill="${C.cloth2}" opacity=".85"/><path d="M198,66 h150 M198,88 h120 M198,110 h140" stroke="${C.paper}" stroke-width="3" opacity=".9"/><rect x="60" y="150" width="100" height="10" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>`,
    park: `${sky("cloud")}${ground(180)}${tree(60, 180, 42)}${tree(350, 180, 36)}${bench(210, 182)}`,
    station: `<rect width="400" height="240" fill="${C.bg}"/>${floor(196)}<rect x="40" y="46" width="320" height="66" rx="6" fill="${C.cloth}" opacity=".2"/><text x="200" y="88" text-anchor="middle" font-size="20" fill="${C.line}" font-family="Pretendard, sans-serif">東 京 駅</text><path d="M40,112 h320" stroke="${C.line}" stroke-width="3" opacity=".4"/>`,
    home: `<rect width="400" height="240" fill="${C.bg}"/>${floor(190)}<rect x="238" y="150" width="120" height="40" rx="10" fill="${C.cloth}" opacity=".7"/><rect x="250" y="128" width="96" height="26" rx="8" fill="${C.cloth}" opacity=".9"/><rect x="56" y="52" width="84" height="64" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2.2"/><path d="M66,102 l22,-26 l18,16 l14,-14" stroke="${C.cloth2}" stroke-width="2.4" fill="none"/>`,
    hospital: `<rect width="400" height="240" fill="${C.bg}"/>${floor(196)}${bed(60, 190)}<rect x="286" y="52" width="66" height="56" rx="6" fill="${C.paper}" stroke="${C.line}" stroke-width="2.4"/><path d="M319,66 v28 M305,80 h28" stroke="${C.accent}" stroke-width="5"/>`,
    taxi: `<rect width="400" height="240" fill="${C.bg}"/>${ground(206)}${car(200, 170)}<rect x="150" y="128" width="34" height="26" rx="3" fill="${C.soft}" opacity=".8"/><text x="167" y="146" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">TAXI</text>`,
    hotel: `<rect width="400" height="240" fill="${C.bg}"/>${floor(200)}${counter(60, 152, 280)}<rect x="250" y="58" width="90" height="66" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><text x="295" y="84" text-anchor="middle" font-size="11" fill="${C.line}" font-family="Pretendard, sans-serif">HOTEL</text><path d="M266,96 h58 M266,108 h40" stroke="${C.soft}" stroke-width="3"/>`,
    restaurant: `<rect width="400" height="240" fill="${C.bg}"/>${floor(186)}<ellipse cx="200" cy="146" rx="86" ry="14" fill="${C.paper}" stroke="${C.line}" stroke-width="2.2"/><path d="M132,146 v40 M268,146 v40" stroke="${C.line}" stroke-width="4" stroke-linecap="round"/><ellipse cx="168" cy="140" rx="20" ry="5" fill="${C.paper}" stroke="${C.line}" stroke-width="1.6"/><ellipse cx="232" cy="140" rx="20" ry="5" fill="${C.paper}" stroke="${C.line}" stroke-width="1.6"/><rect x="196" y="128" width="10" height="16" rx="2" fill="${C.cloth2}"/>`,
    street: `${sky("cloud")}${ground(184)}<rect x="24" y="60" width="80" height="124" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><rect x="116" y="84" width="64" height="100" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><rect x="300" y="72" width="76" height="112" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M0,184 h400" stroke="${C.line}" stroke-width="2" opacity=".3"/>`,
    library: `<rect width="400" height="240" fill="${C.bg}"/>${floor(200)}<rect x="40" y="46" width="130" height="120" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><rect x="240" y="46" width="120" height="120" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>${[0, 1, 2, 3].map((i) => `<path d="M40,${74 + i * 26} h130 M240,${74 + i * 26} h120" stroke="${C.soft}" stroke-width="4"/>`).join("")}`
  }[setting] || `<rect width="400" height="240" fill="${C.bg}"/>${floor(190)}`;

  const cues = {
    boss: { cloth: C.cloth, tie: true, hair: C.line },
    senior: { cloth: C.cloth, tie: true },
    clerk: { cloth: C.cloth2, apron: true },
    prof: { cloth: C.cloth, glasses: true, hair: C.soft },
    doctor: { cloth: C.paper, coat: false },
    driver: { cloth: C.cloth2, cap: C.line },
    staff: { cloth: C.cloth2, tie: true },
    friend: { cloth: C.cloth2 },
    neighbor: { cloth: C.cloth2 },
    customer: { cloth: C.cloth2 }
  };
  return S(`${set}
    ${person(128, 196, C.cloth)}
    ${person(276, 196, (cues[rel] || cues.friend).cloth, cues[rel] || {})}`, "대화 상대와 상황이 보이는 그림");
}

/*************** sit (6부) ***************/
function sitArt(kind) {
  const base = `<rect width="400" height="240" fill="${C.bg}"/>`;
  const M = {
    noorder: `${base}${floor(186)}${counter(40, 150, 320)}<ellipse cx="150" cy="142" rx="26" ry="7" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><ellipse cx="250" cy="142" rx="26" ry="7" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M244,136 q6,-10 14,-6" stroke="${C.soft}" stroke-width="2.4" fill="none"/>${person(120, 196, C.cloth2)}${person(300, 196, C.cloth, { apron: true })}<rect x="286" y="112" width="30" height="12" rx="3" fill="${C.accent}" opacity=".2"/><text x="301" y="121" text-anchor="middle" font-size="8" fill="${C.accent}" font-family="Pretendard, sans-serif">店員</text>`,
    hotel: `${base}${floor(198)}${counter(56, 152, 288)}<rect x="256" y="54" width="86" height="60" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><text x="299" y="80" text-anchor="middle" font-size="11" fill="${C.line}" font-family="Pretendard, sans-serif">HOTEL</text><path d="M270,94 h58" stroke="${C.soft}" stroke-width="3"/>${person(130, 198, C.cloth, { tie: true })}${person(300, 198, C.cloth2, { arm: "phone" })}`,
    exchange: `${base}${floor(198)}${counter(50, 150, 300)}<rect x="96" y="112" width="34" height="30" rx="3" fill="${C.cloth2}" opacity=".8"/><text x="113" y="106" text-anchor="middle" font-size="8" fill="${C.accent}" font-family="Pretendard, sans-serif">穴</text>${person(120, 198, C.cloth2)}${person(300, 198, C.cloth, { apron: true })}<rect x="270" y="118" width="30" height="20" rx="2" fill="${C.paper}" stroke="${C.line}" stroke-width="1.6"/>`,
    hospital: `${base}${floor(198)}${bed(50, 192)}<rect x="288" y="50" width="60" height="52" rx="6" fill="${C.paper}" stroke="${C.line}" stroke-width="2.4"/><path d="M318,62 v28 M304,76 h28" stroke="${C.accent}" stroke-width="5"/>${person(200, 198, C.paper, { glasses: true })}${person(330, 198, C.cloth2)}<rect x="238" y="96" width="34" height="44" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="1.8"/>`,
    office: `${base}${floor(190)}${desk(180, 150, 170)}${paper(214, 112, 44, 34)}<rect x="286" y="52" width="70" height="56" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M296,92 l18,-20 l14,12 l10,-14" stroke="${C.cloth2}" stroke-width="2.2" fill="none"/>${person(110, 196, C.cloth2)}${person(320, 196, C.cloth, { tie: true })}<rect x="86" y="104" width="40" height="18" rx="3" fill="${C.accent}" opacity=".15"/><text x="106" y="117" text-anchor="middle" font-size="9" fill="${C.accent}" font-family="Pretendard, sans-serif">部長</text>`,
    station: `${base}${floor(198)}${counter(50, 152, 300)}<rect x="60" y="54" width="180" height="56" rx="5" fill="${C.cloth}" opacity=".2"/><text x="150" y="88" text-anchor="middle" font-size="14" fill="${C.line}" font-family="Pretendard, sans-serif">忘れ物・案内</text>${person(130, 198, C.cloth, { cap: C.line })}${person(300, 198, C.cloth2)}${bag(300, 130)}`,
    neighbor: `${base}${floor(196)}${door(70, 196)}${door(270, 196)}${person(180, 196, C.cloth2)}${person(320, 196, C.cloth2, { hair: C.soft })}<rect x="150" y="112" width="60" height="26" rx="12" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M162,125 h10 M182,125 h10" stroke="${C.line}" stroke-width="2.6" stroke-linecap="round"/>`,
    taxi: `${base}${ground(200)}${car(200, 168)}<rect x="150" y="124" width="36" height="26" rx="3" fill="${C.soft}" opacity=".9"/><text x="168" y="142" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">TAXI</text>${person(112, 196, C.cloth2)}${person(300, 196, C.cloth, { cap: C.line })}<circle cx="272" cy="126" r="10" fill="none" stroke="${C.line}" stroke-width="2.4"/>`,
    store: `${base}${floor(198)}${counter(50, 150, 300)}<rect x="70" y="54" width="120" height="70" rx="5" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M84,80 h92 M84,96 h64" stroke="${C.soft}" stroke-width="3"/>${person(120, 198, C.cloth2)}${person(300, 198, C.cloth, { apron: true })}${bag(130, 120)}`,
    friend: `${base}${floor(196)}${boxes(320, 190)}${boxes(272, 190)}${person(120, 196, C.cloth2)}${person(300, 196, C.cloth, { arm: "phone" })}<rect x="60" y="120" width="46" height="34" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M68,132 h30 M68,142 h20" stroke="${C.soft}" stroke-width="2.4"/>`,
    absence: `${base}${floor(196)}${bed(220, 190)}<rect x="60" y="54" width="96" height="70" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M72,80 h72 M72,96 h52" stroke="${C.soft}" stroke-width="3"/>${person(130, 196, C.cloth2, { arm: "phone" })}<rect x="296" y="60" width="60" height="48" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M326,70 v24 M314,82 h24" stroke="${C.accent}" stroke-width="4"/>`,
    reserve: `${base}${floor(190)}<ellipse cx="180" cy="150" rx="80" ry="13" fill="${C.paper}" stroke="${C.line}" stroke-width="2.2"/><path d="M116,150 v38 M244,150 v38" stroke="${C.line}" stroke-width="4" stroke-linecap="round"/><rect x="270" y="52" width="90" height="76" rx="5" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><text x="315" y="78" text-anchor="middle" font-size="10" fill="${C.line}" font-family="Pretendard, sans-serif">予約表</text><path d="M282,92 h66 M282,102 h46 M282,112 h56" stroke="${C.soft}" stroke-width="2.6"/>${person(120, 196, C.cloth, { arm: "phone" })}`
  }[kind] || `${base}${floor(190)}`;
  return S(M, "상황을 나타내는 그림");
}

/*************** story (7부 4컷) ***************/
function storyArt(n) {
  const frame = (x, y, idx, inner, label) => `
    <g transform="translate(${x},${y})">
      <rect x="0" y="0" width="190" height="132" rx="8" fill="${C.bg}" stroke="${C.line}" stroke-width="2.5"/>
      <clipPath id="sc${n}_${idx}"><rect x="1.5" y="1.5" width="187" height="129" rx="7"/></clipPath>
      <g clip-path="url(#sc${n}_${idx})">${inner}</g>
      <circle cx="20" cy="20" r="11" fill="${C.cloth}"/>
      <text x="20" y="25" text-anchor="middle" font-size="12" fill="#fff" font-family="JetBrains Mono, monospace">${idx}</text>
    </g>`;
  const stories = {
    1: [ // 늦잠 → 택시 → 지각 → 사과
      `${sky("sun")}${ground(104)}<rect x="112" y="46" width="60" height="58" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M120,56 v40 M142,76 h22" stroke="${C.soft}" stroke-width="2"/>${person(70, 118, C.cloth2)}`,
      `${sky("cloud")}${ground(104)}${car(96, 96)}<text x="150" y="66" font-size="10" fill="${C.line}" font-family="Pretendard, sans-serif">急いで!</text>`,
      `${sky("cloud")}${ground(104)}<rect x="24" y="34" width="86" height="70" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><text x="67" y="60" text-anchor="middle" font-size="10" fill="${C.line}" font-family="Pretendard, sans-serif">会議中</text>${person(136, 118, C.cloth2)}`,
      `${sky("sun")}${ground(104)}${person(110, 118, C.cloth2)}${person(160, 118, C.cloth, { tie: true })}<path d="M96,74 q14,-10 26,0" stroke="${C.accent}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
    ],
    2: [ // 요리 → 태움 → 배달 → 함께 식사
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="30" y="86" width="130" height="8" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><rect x="76" y="66" width="34" height="20" rx="4" fill="${C.cloth}"/><path d="M80,66 q13,-8 26,0" stroke="${C.soft}" stroke-width="4" fill="none"/>${person(160, 118, C.cloth2)}`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="60" y="78" width="52" height="26" rx="5" fill="${C.line}" opacity=".7"/>${[0, 1, 2, 3].map((i) => `<circle cx="${74 + i * 10}" cy="${64 - i * 6}" r="${6 + i}" fill="${C.soft}" opacity=".5"/>`).join("")}${person(150, 118, C.cloth2, { arm: "up" })}`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="40" y="30" width="62" height="92" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><text x="71" y="56" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">ピザ</text><circle cx="71" cy="84" r="18" fill="${C.accent}" opacity=".7"/>${person(140, 118, C.cloth2, { arm: "phone" })}`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="26" y="78" width="140" height="8" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><circle cx="96" cy="72" r="16" fill="${C.accent}" opacity=".8"/>${person(56, 118, C.cloth2)}${person(146, 118, C.cloth)}`
    ],
    3: [ // 게임 → 밤샘 → 시험 막힘 → 다짐
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="98" y="26" width="64" height="42" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><text x="130" y="52" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">GAME</text>${person(60, 118, C.cloth2, { arm: "up" })}`,
      `${sky("night")}${ground(104)}${person(70, 104, C.cloth2)}${clockIcon(146, 44, 22, 3, 0)}<text x="146" y="84" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">3:00</text>`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="42" y="30" width="70" height="72" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M54,52 h46 M54,66 h46 M54,80 h30" stroke="${C.soft}" stroke-width="2.6"/>${person(130, 118, C.cloth2)}<path d="M142,66 q10,6 0,12" stroke="${C.accent}" stroke-width="2.4" fill="none"/>`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="26" y="40" width="80" height="60" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M36,58 h60 M36,72 h40 M36,86 h52" stroke="${C.cloth2}" stroke-width="2.6"/>${person(132, 118, C.cloth2)}<path d="M150,60 l14,-14 M150,46 l14,14" stroke="${C.accent}" stroke-width="2.6" stroke-linecap="round"/>`
    ],
    4: [ // 지갑 발견 → 경찰서 → 전화 → 감사
      `${sky("sun")}${ground(104)}${bench(70, 104)}${wallet(70, 80)}${person(130, 118, C.cloth2)}`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="24" y="34" width="92" height="70" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><text x="70" y="62" text-anchor="middle" font-size="10" fill="${C.line}" font-family="Pretendard, sans-serif">交番</text>${wallet(48, 90)}${person(120, 118, C.cloth, { cap: C.line })}`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/>${person(70, 118, C.cloth2, { arm: "phone" })}${person(140, 118, C.cloth, { arm: "phone" })}<path d="M92,50 q18,-16 34,4" stroke="${C.accent}" stroke-width="2.4" fill="none" stroke-dasharray="4 4"/>`,
      `${sky("sun")}${ground(104)}${person(60, 118, C.cloth2)}${person(140, 118, C.cloth)}<path d="M96,86 q18,-8 34,0" stroke="${C.cloth2}" stroke-width="3" fill="none"/><circle cx="113" cy="80" r="4" fill="${C.accent}"/>`
    ],
    5: [ // 짐싸기 → 공항 줄 → 비행기 떠남 → 다음 표
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/>${suitcase(70, 92)}${person(130, 118, C.cloth2)}<rect x="26" y="30" width="60" height="46" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M36,46 h40 M36,58 h26" stroke="${C.soft}" stroke-width="2.4"/>`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="24" y="26" width="140" height="30" rx="4" fill="${C.cloth}" opacity=".2"/><text x="94" y="46" text-anchor="middle" font-size="10" fill="${C.line}" font-family="Pretendard, sans-serif">空港カウンター</text>${suitcase(60, 100)}${person(130, 118, C.cloth2)}<path d="M0,104 h190" stroke="${C.line}" stroke-width="2" opacity=".2"/>`,
      `${sky("sun")}${ground(104)}${plane(90, 50)}<rect x="18" y="86" width="50" height="20" rx="3" fill="${C.soft}" opacity=".6"/><text x="43" y="100" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">出発</text>${person(150, 118, C.cloth2)}`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="42" y="40" width="106" height="52" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><text x="95" y="62" text-anchor="middle" font-size="10" fill="${C.line}" font-family="Pretendard, sans-serif">次の便</text><path d="M58,74 h74 M58,84 h48" stroke="${C.soft}" stroke-width="2.6"/>${person(150, 118, C.cloth2)}`
    ],
    6: [ // 신발 사기 → 헬스장 → 근육통 → 다시
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/>${shoe(80, 84)}${person(140, 118, C.cloth2)}<rect x="24" y="30" width="54" height="34" rx="3" fill="${C.paper}" stroke="${C.line}" stroke-width="1.8"/><text x="51" y="52" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">SHOP</text>`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="110" y="52" width="50" height="52" rx="4" fill="${C.cloth}" opacity=".6"/><path d="M120,64 h30 M120,76 h20" stroke="${C.paper}" stroke-width="3"/><text x="135" y="46" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">GYM</text>${person(50, 118, C.cloth2)}`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/>${person(80, 104, C.cloth2)}<path d="M92,86 q10,10 4,18" stroke="${C.accent}" stroke-width="2.6" fill="none"/><text x="128" y="70" font-size="10" fill="${C.accent}" font-family="Pretendard, sans-serif">いたい…</text>`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="104" y="52" width="56" height="52" rx="4" fill="${C.cloth}" opacity=".6"/><text x="132" y="46" text-anchor="middle" font-size="9" fill="${C.line}" font-family="Pretendard, sans-serif">GYM</text>${person(48, 118, C.cloth2)}<path d="M150,66 l14,-14 M150,52 l14,14" stroke="${C.cloth2}" stroke-width="2.4" stroke-linecap="round"/>`
    ],
    7: [ // 산책 → 목줄 풀림 → 발견 → 귀가
      `${sky("sun")}${ground(104)}${tree(40, 104, 26)}${person(100, 118, C.cloth2)}${dog(150, 116)}<path d="M118,102 q16,-6 24,4" stroke="${C.line}" stroke-width="2" fill="none"/>`,
      `${sky("cloud")}${ground(104)}${dog(140, 116)}${person(60, 118, C.cloth2, { arm: "up" })}<text x="150" y="60" font-size="10" fill="${C.accent}" font-family="Pretendard, sans-serif">あっ!</text>`,
      `${sky("sun")}${ground(104)}${tree(120, 104, 30)}${dog(120, 116)}${person(56, 118, C.cloth2)}<path d="M70,84 q24,-14 44,0" stroke="${C.cloth2}" stroke-width="0" fill="none"/>`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><rect x="104" y="40" width="70" height="64" rx="4" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><path d="M116,60 h46 M116,74 h30" stroke="${C.soft}" stroke-width="2.6"/>${dog(70, 116)}${person(40, 118, C.cloth2)}`
    ],
    8: [ // 비 → 우산 빌려줌 → 반납 → 커피
      `${sky("rain")}${ground(104)}${person(70, 118, C.cloth2)}${person(140, 118, C.cloth)}<path d="M96,70 q14,-10 28,0" stroke="${C.accent}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
      `${sky("rain")}${ground(104)}${person(110, 118, C.cloth)}${umbrella(120, 52, C.accent)}${person(50, 118, C.cloth2)}<path d="M86,74 q14,-8 26,0" stroke="${C.cloth2}" stroke-width="2.4" fill="none"/>`,
      `${sky("sun")}${ground(104)}${person(100, 118, C.cloth2)}${umbrella(130, 66, C.accent)}${person(160, 118, C.cloth)}`,
      `<rect width="190" height="132" fill="${C.bg}"/><rect x="0" y="104" width="190" height="28" fill="${C.floor}"/><ellipse cx="96" cy="86" rx="44" ry="8" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/><rect x="74" y="72" width="10" height="12" rx="2" fill="${C.cloth2}"/><rect x="106" y="72" width="10" height="12" rx="2" fill="${C.accent}"/>${person(40, 118, C.cloth2)}${person(150, 118, C.cloth)}`
    ]
  };
  const fs = stories[n] || stories[1];
  return S(`<rect width="400" height="290" fill="transparent"/>
    ${frame(6, 6, 1, fs[0])}${frame(204, 6, 2, fs[1])}
    ${frame(6, 150, 3, fs[2])}${frame(204, 150, 4, fs[3])}`,
    "4컷 만화로 이야기를 만드는 그림", 290);
}

/* ── 스펙 문자열 해석 ── */
window.SJPT_ART2 = function (spec) {
  if (!spec) return "";
  const p = String(spec).split(":");
  try {
    switch (p[0]) {
      case "c": return countArt(p[1], Math.max(1, parseInt(p[2], 10) || 1));
      case "clock": return clockArt(parseInt(p[1], 10) || 0, parseInt(p[2], 10) || 0);
      case "cal": return calArt(p[1], p[2], parseInt(p[3], 10));
      case "phone": return phoneArt(p.slice(1).join(":"));
      case "price": return priceArt(parseInt(p[1], 10) || 0, p[2]);
      case "floor": return floorArt(parseInt(p[1], 10) || 1);
      case "weather": return weatherArt(p[1]);
      case "hours": return hoursArt(parseInt(p[1], 10) || 9, parseInt(p[2], 10) || 18);
      case "scene": return sceneArt(p[1], p[2]);
      case "sit": return sitArt(p[1]);
      case "story": return storyArt(parseInt(p[1], 10) || 1);
      default: return "";
    }
  } catch (e) { return ""; }
};
})();
