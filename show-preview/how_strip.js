/* 🖼 탭마다 «이 순서로 해요» 그림 띠.
   긴 설명 대신 움직이는 작은 그림 서너 장으로 할 일을 보여 준다. 처음 안내 상자와 왼쪽 창 설명이 같이 쓴다.
   HowStrip.html(탭) · HowStrip.row([[그림, 글], …]) · HowStrip.pic(그림) */
(function () {
  'use strict';
  if (window.HowStrip) return;
  const W = '#e9eef8', B = '#4c82f0', O = '#ffb76b', G = '#7ee2a8', D = '#26324e', L = '#7fa4ff', R = '#ff7a6b';
  /* 자주 쓰는 조각 */
  const leg = (d, c = '') => `<path class="${c}" d="${d}" fill="none" stroke="${W}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
  const legs = [leg('M24 20L15 13L10 30', 'a'), leg('M28 22L21 18L18 34', 'b'), leg('M44 22L51 18L54 34', 'b'), leg('M48 20L57 13L62 30', 'a')];
  const body = `<rect x="23" y="15" width="26" height="11" rx="3" fill="${B}"/><rect x="31" y="11" width="10" height="8" rx="1.5" fill="#141a2b" stroke="${L}"/>`;
  const robot = (skip = -1) => legs.filter((_, i) => i !== skip).join('') + body;
  const at = (x, y, s, inner, c = '') => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${c}">${inner}</g></g>`;
  const floor = `<path d="M6 41h60" stroke="#4a5f8f" stroke-width="2"/>`;
  const bit = `<rect width="24" height="19" rx="3" fill="#141a2b" stroke="${L}" stroke-width="1.5"/><circle cx="4.5" cy="10" r="1.8" fill="${O}"/><circle cx="19.5" cy="10" r="1.8" fill="${O}"/><path d="M9 6h1.5M11.3 6h1.5M13.6 6h1.5M9 9.5h1.5M13.6 9.5h1.5M9 13h1.5M11.3 13h1.5M13.6 13h1.5" stroke="${R}" stroke-width="1.6"/>`;
  const pad = (a = O, b = O) => `<path d="M8 8h32q6 0 8 7l3 13q1 6-4 6-4 0-7-6l-2-4H10l-2 4q-3 6-7 6-5 0-4-6l3-13q2-7 8-7Z" transform="translate(4)" fill="${W}"/><rect x="18" y="9" width="20" height="13" rx="2" fill="#141a2b"/><circle cx="14" cy="17" r="3.4" fill="${a}"/><circle cx="42" cy="17" r="3.4" fill="${b}"/>`;
  const laptop = `<rect x="3" y="3" width="26" height="17" rx="2" fill="${D}" stroke="${L}" stroke-width="1.5"/><path d="M0 23h32" stroke="${L}" stroke-width="3" stroke-linecap="round"/>`;
  const waves = `<g class="blink" fill="none" stroke="${G}" stroke-width="2" stroke-linecap="round"><path d="M33 20q3 4 0 8"/><path d="M37 17q5 7 0 14"/></g>`;
  const block = (x, y, c, w = 26) => `<path d="M${x} ${y}h5l2 2h4l2-2h${w - 13}v9h-${w - 13}l-2 2h-4l-2-2h-5Z" fill="${c}"/>`;
  const note = (x, y, c = '') => `<g transform="translate(${x} ${y})"><g class="${c}"><path d="M4 12V0l8-2v11" fill="none" stroke="${O}" stroke-width="2"/><ellipse cx="2" cy="12.5" rx="2.8" ry="2.1" fill="${O}"/><ellipse cx="10" cy="9.5" rx="2.8" ry="2.1" fill="${O}"/></g></g>`;
  const arrow = (d, c = '') => `<path class="${c}" d="${d}" fill="${G}"/>`;
  const tick = `<g class="late"><circle cx="61" cy="9" r="6" fill="#2f9e63"/><path d="M58 9l2 2.4 4-4.6" fill="none" stroke="#fff" stroke-width="1.8"/></g>`;
  const card = (x, y, c = D) => `<rect x="${x}" y="${y}" width="17" height="15" rx="2" fill="${c}" stroke="${L}"/>`;
  const say = `<path d="M3 4h24q2 0 2 2v9q0 2-2 2H14l-4 4v-4H3q-2 0-2-2V6q0-2 2-2Z" fill="${W}"/><text x="15" y="13.500" style="font:800 9px 'Malgun Gothic',sans-serif;fill:#141a2b;text-anchor:middle">걸어!</text>`;
  const ear = (x, y) => `<g class="late"><text x="${x}" y="${y}" style="font-size:16px;text-anchor:middle">👂</text></g>`;
  const power = `<g class="pw" fill="none" stroke="${O}" stroke-width="2.200" stroke-linecap="round"><path d="M32.500 3.500a6 6 0 1 0 7 0M36 1v6"/></g>`;
  const nums = `<rect x="11" y="3" width="50" height="12" rx="2.500" fill="${D}" stroke="${O}"/><text x="36" y="12" style="font:700 7.500px system-ui,sans-serif;fill:${O};text-anchor:middle">90 65 60…</text>`;
  const PICS = {
    pad: `<g class="fromL"><path d="M34 8H18q-6 0-8 7L7 28q-1 6 4 6 4 0 7-6l2-4h14Z" fill="${W}"/></g><g class="fromR"><path d="M38 8h16q6 0 8 7l3 13q1 6-4 6-4 0-7-6l-2-4H38Z" fill="${W}"/></g><g class="late">${at(25, 7, .92, bit)}</g>`,
    robot: robot(3) + leg('M48 20L57 13L62 30', 'fromR') + floor,
    flash: at(2, 8, 1, laptop) + at(43, 11, 1, bit) + `<path d="M34 24h9" stroke="#8fa3cf" stroke-width="2"/><g class="go"><rect x="27" y="20" width="8" height="8" rx="1.5" fill="${G}"/></g>` + tick,
    number: at(0, 14, .52, pad()) + `<text x="14.5" y="24" class="n">1</text>` + waves + at(38, 11, .5, robot()) + `<text x="56" y="13" class="n big">1</text>`,
    plug: at(38, 13, 1.15, bit) + `<g class="fromL"><path d="M2 24h16" stroke="#8fa3cf" stroke-width="3"/><rect x="17" y="18" width="12" height="12" rx="2" fill="${W}"/><rect x="29" y="20.5" width="7" height="7" fill="#8fa3cf"/></g>` + tick,
    pose: `<g transform="translate(6 2)"><rect x="2" y="12" width="20" height="12" rx="3" fill="${B}"/><path d="M22 16L38 9L43 36" fill="none" stroke="${G}" stroke-width="2.5" stroke-dasharray="4 3"/><path class="swing" d="M22 16L38 9L43 36" fill="none" stroke="${W}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></g>`,
    burn: `<g class="sink"><rect x="31" y="1" width="11" height="10" rx="1.5" fill="${G}"/><path d="M34 1h5v3.500h-5Z" fill="#177245"/></g>` + at(2, 13, .95, robot()) + tick,
    link: `<g class="press"><rect x="8" y="13" width="40" height="19" rx="5" fill="${B}"/><text x="28" y="26.500" class="n" style="fill:#fff">연결</text></g><circle cx="59" cy="22" r="5" fill="#5a6684"/><circle class="late" cx="59" cy="22" r="5" fill="${G}"/>`,
    taps: at(3, 13, .56, pad('#8fa3cf', G)) + `<g class="n"><text class="n s1" x="10" y="10">B</text><text class="n s2" x="20" y="10">B</text><text class="n s3" x="30" y="10">B</text></g>` + at(35, 12, .5, `<g class="bob">${robot()}</g>`) + `<path d="M36 33h32" stroke="#4a5f8f" stroke-width="2"/>`,
    walk: at(3, 10, .56, `<g class="tip2">${pad(G, '#8fa3cf')}</g>`) + `<text x="9" y="9" class="n">A</text>` + `<g class="stroll">${at(34, 12, .5, robot())}</g><path d="M36 36h30" stroke="#4a5f8f" stroke-width="2"/>`,
    func: at(3, 10, .56, `<g class="tip2">${pad('#8fa3cf', G)}</g>`) + `<text x="26" y="9" class="n">B</text>` + at(35, 12, .5, legs.slice(0, 3).join('') + body + `<g class="wave">${legs[3]}</g>`) + `<path d="M36 33h32" stroke="#4a5f8f" stroke-width="2"/>`,
    both: at(2, 6, 1, laptop) + at(7, 9, .3, `<g class="bob">${robot()}</g>`) + `<path d="M34 20h5" stroke="${G}" stroke-width="2" stroke-dasharray="2 2"/>` + at(38, 12, .5, `<g class="bob">${robot()}</g>`) + `<path d="M38 33h32" stroke="#4a5f8f" stroke-width="2"/>`,
    pick: `<rect x="4" y="4" width="15" height="38" rx="2" fill="${D}"/><path d="M7 10h9M7 18h9M7 26h9M7 34h9" stroke="${L}" stroke-width="3"/><rect x="23" y="4" width="45" height="38" rx="2" fill="none" stroke="${L}" stroke-dasharray="3 3"/><g class="take">${block(30, 14, O)}<path d="M50 22l1 10 3-3 5 0Z" fill="#fff" stroke="#222" stroke-width=".7"/></g>`,
    stack: `<rect x="10" y="3" width="52" height="40" rx="2" fill="none" stroke="${L}" stroke-dasharray="3 3"/>${block(20, 8, O, 32)}<g class="s2">${block(20, 18, B, 32)}</g><g class="s3">${block(20, 28, G, 32)}</g>`,
    run: `<g class="press"><rect x="2" y="13" width="22" height="16" rx="4" fill="${B}"/><path d="M10 16.500l7 4.500-7 4.500Z" fill="#fff"/></g>` + at(28, 9, .62, `<g class="bob">${robot()}</g>`) + `<path d="M28 34h40" stroke="#4a5f8f" stroke-width="2"/>`,
    song: note(6, 12, 'bob') + `<g fill="${G}">${[0, 1, 2, 3, 4, 5].map(i => `<rect class="bar" style="animation-delay:${-i * .37}s" x="${26 + i * 7}" y="10" width="4.500" height="28" rx="1.500"/>`).join('')}</g>`,
    cut: `<g class="halfL"><rect x="5" y="16" width="31" height="16" rx="3" fill="${B}"/></g><g class="halfR"><rect x="36" y="16" width="31" height="16" rx="3" fill="${B}"/></g><path class="line" d="M36 6v36" stroke="${O}" stroke-width="2.500"/>`,
    join: `<g class="fromL"><rect x="9" y="16" width="27" height="16" rx="3" fill="${O}"/></g><g class="fromR"><rect x="36" y="16" width="27" height="16" rx="3" fill="${G}"/></g>`,
    clip: `<rect x="4" y="22" width="30" height="16" rx="3" fill="${D}" stroke="${L}"/><rect x="38" y="22" width="30" height="16" rx="3" fill="${D}" stroke="${L}"/><g class="s2">${block(7, 25, O, 24)}</g><g class="s3">${block(41, 25, G, 24)}</g>`,
    dance: at(14, 9, .62, `<g class="bob">${robot()}</g>`) + note(3, 8, 'bob') + note(57, 10, 'bob') + `<path d="M12 34h48" stroke="#4a5f8f" stroke-width="2"/>`,
    make: `<path d="M36 22l28 10-28 11L8 32Z" fill="${D}" stroke="${L}"/><g class="drop"><path d="M36 8l11 5v11l-11 5-11-5V13Z" fill="${O}"/><path d="M25 13l11 5 11-5M36 18v11" fill="none" stroke="#a8642a"/></g>`,
    check: `<path d="M8 28L46 12l14 0v12H48L16 34Z" fill="${O}"/><rect x="48" y="15" width="8" height="6" fill="#141a2b"/><g class="scan"><circle cx="24" cy="24" r="9" fill="#7fd0ff33" stroke="${W}" stroke-width="2.500"/><path d="M31 31l7 8" stroke="${W}" stroke-width="3.500" stroke-linecap="round"/></g>`,
    wear: at(-2, 4, 1, robot(3)) + `<path class="fromR" d="M46 24L55 17L60 34" fill="none" stroke="${O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>` + floor,
    print: `<path d="M8 41h56" stroke="${L}" stroke-width="3"/><g class="grow"><path d="M18 39h36v-5H18ZM18 33h36v-5H18ZM18 27h36v-5H18Z" fill="${O}"/></g><g class="nozzle"><path d="M30 4h12v7l-4 5h-4l-4-5Z" fill="${W}"/></g>`,
    invite: `<g class="bob"><path d="M10 14h36v24H10Z" fill="${W}"/><path d="M10 14l18 14 18-14" fill="none" stroke="#8fa3cf" stroke-width="2"/></g><g class="late"><rect x="48" y="4" width="20" height="20" rx="3" fill="${W}"/><path d="M51 7h5v5h-5ZM60 7h5v5h-5ZM51 16h5v5h-5ZM60 15h3v3h-3ZM63 19h2v2h-2Z" fill="${D}"/></g>`,
    frame: `<rect x="12" y="4" width="48" height="38" rx="3" fill="${D}" stroke="${O}" stroke-width="3"/><g class="blink">${at(13.7, 9, .62, robot())}</g>`,
    stage: `<path d="M4 38h64" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path class="blink" d="M36 2L16 37h40Z" fill="${O}22"/>${at(12.2, 13.5, .66, `<g class="bob">${robot()}</g>`)}`,
    offline: `<path d="M20 34a9 9 0 0 1 1-18 13 13 0 0 1 25-2 10 10 0 0 1 6 20Z" fill="${D}" stroke="${L}" stroke-width="2"/><path class="blink" d="M30 20l12 10M42 20L30 30" stroke="${R}" stroke-width="3" stroke-linecap="round"/>`,
    lift: `<g class="lean">${legs.slice(0, 3).join('') + body}<g class="wave">${leg('M48 20L58 14L66 24')}</g></g>` + floor + `<path d="M10 41h42" stroke="${G}" stroke-width="3"/><circle class="outR" cx="36" cy="41" r="4" fill="${O}"/>`,
    cargo: at(8, 11, .8, robot()) + `<g class="shift"><rect x="29" y="7" width="15" height="12" rx="2" fill="${O}"/><path d="M36.500 7v12" stroke="#a8642a" stroke-width="2"/></g><path d="M8 41h56" stroke="#4a5f8f" stroke-width="2"/><circle class="shift half" cx="36.500" cy="41" r="3.500" fill="${G}"/>`,
    moon: `<circle cx="36" cy="70" r="34" fill="#7d88a8"/><circle cx="22" cy="42" r="3" fill="#66708e"/><circle cx="52" cy="43" r="2.500" fill="#66708e"/><path d="M8 8v4M6 10h4M62 14v4M60 16h4" stroke="${W}"/><g class="hopUp">${at(15, 13, .58, robot())}</g>`,
    ice: `<path d="M4 38h64" stroke="#9fe3ff" stroke-width="6" stroke-linecap="round"/><g class="slipIn">${at(2, 12, .62, `<g class="rock">${robot()}</g>`)}</g><path class="blink" d="M56 8v12M51 11l10 6M61 11l-10 6" stroke="#9fe3ff" stroke-width="2" stroke-linecap="round"/>`,
    hill: `<g class="tiltUp"><path d="M5 42H67" stroke="${L}" stroke-width="4" stroke-linecap="round"/><g class="slideDown">${at(9, 24.500, .45, robot())}</g></g><path d="M4 44.500h64" stroke="#4a5f8f" stroke-width="2"/>`,
    tabs3: [2, 26, 50].map((x, i) => `<rect x="${x}" y="8" width="20" height="13" rx="4" fill="${D}" stroke="${L}"/><text x="${x + 10}" y="17.500" style="font:700 7px 'Malgun Gothic',sans-serif;fill:${W};text-anchor:middle">${['반', '학교', '모두'][i]}</text>`).join('') + `<rect class="hop3" x="2" y="8" width="20" height="13" rx="4" fill="${G}44" stroke="${G}" stroke-width="2"/><path d="M4 27h64v15H4Z" fill="none" stroke="#4a5f8f"/>` + [8, 24, 40, 56].map(x => `<rect x="${x}" y="31" width="9" height="8" rx="1.500" fill="${D}" stroke="${L}"/>`).join(''),
    zoom: card(3, 5) + card(3, 25) + card(23, 5) + `<g class="zoomIn"><rect x="22" y="4" width="47" height="38" rx="3" fill="${D}" stroke="${O}" stroke-width="2.500"/>${at(24, 9, .6, robot())}</g>`,
    moves: `<g class="stroll2">${at(8, 8, .72, `<g class="rock">${robot()}</g>`)}</g><path d="M4 34h64" stroke="#4a5f8f" stroke-width="2"/>`,
    shelf: [[8, ''], [28, 's2'], [48, 's3']].map(([x, c]) => `<g class="${c}"><rect x="${x}" y="12" width="16" height="20" rx="2" fill="${D}" stroke="${O}"/>${at(x + 3.500, 17, .7, note(0, 0))}</g>`).join('') + `<path d="M4 34h64" stroke="${L}" stroke-width="4" stroke-linecap="round"/>`,
    inPc: `<rect x="15" y="4" width="42" height="28" rx="3" fill="${D}" stroke="${L}" stroke-width="2"/><path d="M9 38h54" stroke="${L}" stroke-width="4" stroke-linecap="round"/>` + [[20, ''], [31, 's2'], [42, 's3']].map(([x, c]) => `<g class="${c}"><rect x="${x}" y="10" width="9" height="15" rx="1.500" fill="#141a2b" stroke="${O}"/>${at(x + 2, 14, .42, note(0, 0))}</g>`).join(''),
    linkPad: `<g class="press"><rect x="2" y="13" width="54" height="19" rx="5" fill="${B}"/><text x="29" y="26" class="n" style="fill:#fff;font-size:9.500px">조종기 연결</text></g><circle cx="64" cy="22" r="5" fill="#5a6684"/><circle class="late" cx="64" cy="22" r="5" fill="${G}"/>`,
    simu: `<rect x="7" y="2" width="58" height="34" rx="3" fill="${D}" stroke="${L}" stroke-width="2"/><path d="M36 36v7M26 43h20" stroke="${L}" stroke-width="3" stroke-linecap="round"/>${at(16, 5, .56, legs.slice(0, 3).join('') + body + `<g class="wave">${legs[3]}</g>`)}<path d="M13 28h46" stroke="#4a5f8f" stroke-width="2"/>`,
    film: `<rect x="8" y="3" width="56" height="40" rx="4" fill="${D}" stroke="${L}" stroke-width="1.500"/>${at(14, 8, .62, `<g class="bob">${robot()}</g>`)}<g class="late"><rect x="40" y="31" width="22" height="10" rx="2" fill="${G}"/><text x="51" y="39" style="font:800 8px system-ui;fill:#0f3d26;text-anchor:middle">GIF</text></g>`,
    diag: at(2, 13, .56, `<g class="tip2">${pad(G, '#8fa3cf')}</g>`) + `<text x="8" y="12" class="n">A</text><g class="blink"><path d="M40 38L59 15" stroke="${G}" stroke-width="4" stroke-linecap="round"/><path d="M64 8l-1.500 12-9-7Z" fill="${G}"/></g>`,
    liftF: `<g class="nose">${at(10, 9, .8, robot())}</g><path d="M6 41h60" stroke="#4a5f8f" stroke-width="2"/><path class="blink" d="M9 30V16M4.500 20.500L9 15l4.500 5.500" fill="none" stroke="${G}" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    edit: `${block(12, 9, O, 42)}${block(12, 20, B, 42)}${block(12, 31, G, 42)}<g class="scan"><path d="M22 40l2-8 13-13 6 6-13 13Z" fill="${W}" stroke="#222" stroke-width="1"/><path d="M22 40l2-8 6 6Z" fill="#ffd9a8" stroke="#222" stroke-width="1"/></g>`,
    wind: `<g class="pushed">${at(15, 9, .72, robot())}</g><path d="M12 39h56" stroke="#4a5f8f" stroke-width="2"/><g class="gust" fill="none" stroke="#bfe6ff" stroke-width="2.500" stroke-linecap="round"><path d="M3 12h14q5 0 5-4t-4-4"/><path d="M3 20h20"/><path d="M3 28h13"/></g>`,
    spread: `<g class="fromR">${leg('M28 22L17 14L6 30')}</g><g class="fromL">${leg('M44 22L55 14L66 30')}</g>` + body + floor + `<path class="blink" d="M20 36h32M24 32l-5 4 5 4M48 32l5 4-5 4" fill="none" stroke="${O}" stroke-width="2.500"/>`,
    foot: `<path d="M34 2L26 20L34 34" fill="none" stroke="${W}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><path class="s2" d="M20 33h28v6H20Z" fill="${O}"/><path d="M8 41h56" stroke="#4a5f8f" stroke-width="2"/>`,
    heavy: at(8, 13, .8, `<g class="sag">${robot()}</g>`) + `<g class="kg"><path d="M28 3h17l4 13H24Z" fill="#8fa3cf"/><text x="36.500" y="13" style="font:800 8px system-ui;fill:#141a2b;text-anchor:middle">kg</text></g><path d="M8 43h56" stroke="#4a5f8f" stroke-width="2"/>`,
    motor: `<rect x="8" y="15" width="30" height="24" rx="3" fill="${B}"/><path d="M5 20h36" stroke="${L}" stroke-width="3"/><circle cx="30" cy="13" r="5" fill="${W}"/><g class="turnR"><path d="M14 13h32" stroke="${W}" stroke-width="5" stroke-linecap="round"/></g><path class="blink" d="M58 10l-7 14h7l-3 14 11-18h-7l4-10Z" fill="${O}"/>`,
    fast: `<g class="stroll">${at(6, 11, .62, robot())}</g><path class="blink" d="M2 16h9M2 24h6M2 32h9" stroke="${O}" stroke-width="2.500" stroke-linecap="round"/><path d="M6 38h60" stroke="#4a5f8f" stroke-width="2"/>`,
    /* 배터리 안전: 빨간 선은 가운데 핀 · 어른과 충전 · 부푼 배터리 · 드라이버가 닿으면 불꽃 */
    batMid: `<rect x="14" y="33" width="44" height="11" rx="2" fill="#141a2b" stroke="${L}"/><path d="M26 24v10M36 24v10M46 24v10" stroke="#d9c27a" stroke-width="2.500"/><text x="26" y="42" style="font:800 9px system-ui;fill:#aab6d3;text-anchor:middle">−</text><text x="36" y="42" style="font:800 9px system-ui;fill:#ff6b6b;text-anchor:middle">+</text><text x="46" y="42" style="font:800 9px system-ui;fill:#aab6d3;text-anchor:middle">−</text><g class="drop"><path d="M26 14V-8" stroke="#8fa3cf" stroke-width="5"/><path d="M26 14V-8" stroke="#0b0d12" stroke-width="3"/><path d="M36 14V-8" stroke="#ff4d4d" stroke-width="4"/><rect x="20.500" y="12" width="21" height="13" rx="2" fill="${W}"/><path d="M26 16v6" stroke="#0b0d12" stroke-width="2.500"/><path d="M36 16v6" stroke="#ff4d4d" stroke-width="2.500"/></g>` + tick,
    batCharge: `<rect x="4" y="15" width="27" height="17" rx="3" fill="none" stroke="${W}" stroke-width="2.500"/><rect x="31.500" y="20" width="3.500" height="7" rx="1" fill="${W}"/><path d="M7.500 18.500h5v10h-5Z" fill="${G}"/><path class="s2" d="M14.500 18.500h5v10h-5Z" fill="${G}"/><path class="s3" d="M21.500 18.500h5v10h-5Z" fill="${G}"/><path class="blink" d="M19 1l-6 8h4l-2 6 7-8h-4Z" fill="${O}"/><path d="M17 32v9h20" fill="none" stroke="${L}" stroke-width="2"/><circle cx="49" cy="12" r="5.500" fill="${W}"/><path d="M40 42V28q0-8 9-8t9 8v14Z" fill="${B}"/><circle cx="64" cy="22" r="4.500" fill="${W}"/><path d="M57.500 42v-7q0-6 6.500-6t6.500 6v7Z" fill="${O}"/>`,
    batPuff: `<path d="M56 18h9M56 28h9" stroke="#8fa3cf" stroke-width="2.500"/><path d="M57 18h8" stroke="#ff4d4d" stroke-width="2.500"/><g class="pBefore"><rect x="12" y="14" width="44" height="18" rx="2" fill="${B}" stroke="${L}"/></g><g class="pAfter"><path d="M12 15Q34 -3 56 15V31Q34 49 12 31Z" fill="#b7603f" stroke="${O}" stroke-width="1.500"/><path d="M24 13l20 20M44 13L24 33" stroke="${R}" stroke-width="5" stroke-linecap="round"/><path d="M24 13l20 20M44 13L24 33" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/></g>`,
    batShort: `<rect x="2" y="12" width="21" height="22" rx="2.500" fill="${B}" stroke="${L}"/><path d="M23 18h13" stroke="#ff4d4d" stroke-width="3"/><path d="M23 28h13" stroke="#8fa3cf" stroke-width="4.500"/><path d="M23 28h13" stroke="#0b0d12" stroke-width="2.500"/><g class="fromR"><path d="M36.500 15v17" stroke="#c4cede" stroke-width="3"/><path d="M36.500 23.500H52" stroke="#c4cede" stroke-width="3"/><rect x="51" y="19" width="19" height="9" rx="4" fill="${O}"/></g><g class="late"><path class="blink" d="M37 4l2 6 6-2-4 5 5 4-6 1-2 5-3-5-6 0 4-4-3-5 5 1Z" fill="#ffd166"/><circle cx="60" cy="9" r="6.500" fill="${R}"/><path d="M57.500 6.500l5 5M62.500 6.500l-5 5" stroke="#fff" stroke-width="2"/></g>`,
    battery: `<rect x="10" y="12" width="46" height="24" rx="4" fill="none" stroke="${W}" stroke-width="3"/><rect x="57" y="19" width="5" height="10" rx="1.500" fill="${W}"/><path d="M15 17h9v14h-9Z" fill="${R}"/><path class="out3" d="M15 17h9v14h-9Z" fill="${G}"/><path class="out2" d="M27 17h9v14h-9Z" fill="${G}"/><path class="out1" d="M39 17h9v14h-9Z" fill="${G}"/>`,
    guess: at(-4, 10, .82, robot()) + `<path d="M2 41h48" stroke="#4a5f8f" stroke-width="2"/><g class="bob"><circle cx="57" cy="14" r="12" fill="${W}"/><text x="57" y="20" style="font:800 17px system-ui;fill:${B};text-anchor:middle">?</text></g>`,
    look: card(5, 6) + card(27, 6) + card(49, 6) + card(5, 26) + card(27, 26) + card(49, 26) + `<rect class="hop" x="5" y="6" width="17" height="15" rx="2" fill="${G}55" stroke="${G}" stroke-width="2"/>`,
    bag: `<g class="into">${card(8, 4, B)}</g><path d="M35 25q-5 6-5 11 0 7 8 7h20q8 0 8-7 0-5-5-11Z" fill="${O}"/><path d="M34 25h28" stroke="#a8642a" stroke-width="3.500" stroke-linecap="round"/><circle cx="45.500" cy="21" r="3" fill="#ffd9a8"/><circle cx="50.500" cy="21" r="3" fill="#ffd9a8"/>`,
    share: `<circle cx="57" cy="20" r="6" fill="${W}"/><path d="M46 43v-6q0-9 11-9t11 9v6Z" fill="${B}"/><g class="send"><rect x="3" y="15" width="24" height="18" rx="2.500" fill="${D}" stroke="${O}" stroke-width="1.500"/>${at(5, 17, .28, robot())}</g><path class="late" d="M57 11q-7-4-4-7.500 2.500-2 4 1 1.500-3 4-1 3 3.500-4 7.500Z" fill="${R}"/>`,
    fall: `<g class="topple">${at(8, 5, .8, robot())}</g>` + arrow('M62 34l-6-8h4V12h4v14h4Z', 'blink') + `<path d="M6 36h46" stroke="#4a5f8f" stroke-width="2"/>`,
    load: `<path d="M8 41h56" stroke="${L}" stroke-width="2"/><rect x="12" y="26" width="9" height="14" fill="${G}"/><rect x="25" y="20" width="9" height="20" fill="${G}"/><rect class="tall" x="38" y="8" width="9" height="32" fill="${R}"/><rect x="51" y="24" width="9" height="16" fill="${G}"/><path d="M8 15h56" stroke="${O}" stroke-width="1.500" stroke-dasharray="3 3"/>`,
    compare: `<path d="M8 9h56" stroke="#8fa3cf" stroke-width="3" stroke-linecap="round"/><circle class="slide" cx="16" cy="9" r="5" fill="${W}"/><path d="M8 41h56" stroke="${L}" stroke-width="2"/><rect x="18" y="24" width="12" height="16" fill="#8fa3cf"/><rect class="vary" x="42" y="20" width="12" height="20" fill="${G}"/>`,
    light: at(6.5, 9, .82, robot()) + `<g class="hue"><circle cx="14" cy="37" r="4.500" fill="${R}"/><circle cx="58" cy="37" r="4.500" fill="${R}"/></g>`,
    face: `<rect x="17" y="2" width="38" height="41" rx="4" fill="#141a2b" stroke="${L}" stroke-width="1.500"/><g fill="${R}"><rect x="26" y="12" width="5" height="5"/><rect x="41" y="12" width="5" height="5"/><g class="smile"><path d="M21 24h5v5h-5ZM46 24h5v5h-5ZM26 30h5v5h-5ZM31 30h5v5h-5ZM36 30h5v5h-5ZM41 30h5v5h-5Z"/></g><g class="oh"><path d="M31 23h10v4H31ZM31 33h10v4H31ZM27 27h4v6h-4ZM41 27h4v6h-4Z"/></g></g>`,
    rest: at(0, 9, .62, `<g class="stopgo">${robot()}</g>`) + `<path d="M4 34h38" stroke="#4a5f8f" stroke-width="2"/><circle cx="56" cy="20" r="10" fill="none" stroke="${W}" stroke-width="2.500"/><path class="hand" d="M56 20v-7" stroke="${O}" stroke-width="2.500" stroke-linecap="round"/>`,
    again: `<g class="turnR"><path d="M21 23a15 15 0 1 1 5 11" fill="none" stroke="${G}" stroke-width="3.500"/><path d="M31 41l-8-3 6-6Z" fill="${G}"/></g>${block(25, 18, O, 22)}`,
    trio: at(1, 2, .5, pad()) + `<g class="blink" fill="none" stroke="${G}" stroke-width="2"><path d="M30 9q4 3 4 7M33 5q7 5 7 11"/></g>` + [2, 25, 48].map(x => at(x, 23, .33, `<g class="bob">${robot()}</g>`)).join('') + `<path d="M4 37h64" stroke="#4a5f8f" stroke-width="2"/>`,
    padUp: at(5, 11, .85, pad('#8fa3cf', G)) + `<text x="61" y="26" class="n big2">+1</text>`,
    padDown: at(5, 11, .85, pad('#8fa3cf', G)) + `<text x="41" y="10" class="n blink">B×5</text><text x="61" y="26" class="n big2">−1</text>`,
    botUp: at(6, 7, 1.5, bit) + `<circle class="blink" cx="35.200" cy="22" r="4.500" fill="${G}"/><text x="58" y="27" class="n big2">+1</text>`,
    botDown: at(6, 7, 1.5, bit) + `<circle class="blink" cx="12.700" cy="22" r="4.500" fill="${G}"/><text x="58" y="27" class="n big2">−1</text>`,
    /* 왜 기본 자세를 맞출까요 */
    center: `<path d="M12 40L26 18h20l14 22" fill="none" stroke="${W}" stroke-width="3.500" stroke-linejoin="round"/><rect x="25" y="13" width="22" height="10" rx="3" fill="${B}"/><path d="M36 23v17" stroke="${O}" stroke-width="2" stroke-dasharray="3 2"/><circle class="blink" cx="36" cy="18" r="4" fill="${O}"/><path d="M12 42h48" stroke="${G}" stroke-width="3"/>`,
    feet: `<g class="rock">${at(8, 6, .8, robot())}</g><path d="M6 36h60" stroke="#4a5f8f" stroke-width="2"/>`,
    angle: `<path d="M14 40V8" stroke="${G}" stroke-width="2.500" stroke-dasharray="4 3"/><path d="M14 40Q18 20 52 10" fill="none" stroke="${R}" stroke-width="2.500" stroke-dasharray="4 3"/><g class="bend">${at(4, 30, .3, robot())}</g>`,
    /* 알아듣는 귀 · 저장과 굽기 · 각도 12개 */
    deaf: at(0, 23, .72, laptop) + say + `<g class="go"><circle cx="28" cy="30" r="2.500" fill="${O}"/></g>` + at(36, 17, .5, `<g opacity=".5">${robot()}</g>`) + `<path d="M36 38h32" stroke="#4a5f8f" stroke-width="2"/><text x="63" y="16" class="n big2 blink" style="fill:${O}">?</text>`,
    ears: at(22, 20, 1.2, bit) + `<g class="sink"><rect x="17" y="1" width="38" height="12" rx="2.500" fill="${G}"/><text x="36" y="10" style="font:800 8px 'Malgun Gothic',sans-serif;fill:#0f3d26;text-anchor:middle">프로그램</text></g><g transform="translate(12 0) scale(-1 1)">${ear(0, 38)}</g>${ear(61, 38)}`,
    hear: at(0, 23, .72, laptop) + say + `<g class="go"><circle cx="28" cy="30" r="2.500" fill="${G}"/></g><g class="stroll">${at(36, 17, .5, robot())}<text x="46" y="21" style="font-size:12px;text-anchor:middle">👂</text></g><path d="M34 38h36" stroke="#4a5f8f" stroke-width="2"/>` + tick,
    saveTo: at(0, 14, .46, robot()) + `<g class="go"><circle cx="28" cy="22" r="3" fill="${O}"/></g>` + at(41, 11, .95, laptop) + `<g class="late">${at(47, 15, .27, robot())}</g>`,
    burnTo: at(0, 11, .95, laptop) + at(6, 15, .27, robot()) + `<g class="go"><circle cx="32" cy="22" r="3" fill="${G}"/></g>` + at(37, 12, .48, robot()) + `<g class="late"><circle cx="54.300" cy="19" r="6.500" fill="none" stroke="${G}" stroke-width="2"/></g><path d="M37 33h32" stroke="#4a5f8f" stroke-width="2"/>`,
    backOld: `<g class="pBefore">${at(8, 8, .78, robot())}</g><g class="pAfter"><g transform="translate(8 9) scale(.78) rotate(9 36 22)">${['M24 20L12 19L7 32', 'M28 22L19 21L15 35', 'M44 22L53 15L60 27', 'M48 20L58 11L67 22'].map(d => leg(d).replace(W, O)).join('')}${body}</g></g><path d="M6 41h60" stroke="#4a5f8f" stroke-width="2"/>` + power,
    keepNew: `<g class="pDim">${at(8, 8, .78, robot())}</g><path d="M6 41h60" stroke="#4a5f8f" stroke-width="2"/>` + power + `<g class="pAfter"><circle cx="63" cy="9" r="6" fill="#2f9e63"/><path d="M60 9l2 2.400 4-4.600" fill="none" stroke="#fff" stroke-width="1.800"/></g>`,
    twelve: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y], i) => { const p = [[13, 8], [20, 13], [28, 17]].map(([a, b]) => [36 + x * a, 23 + y * b]); return `<path d="M${36 + x * 7} ${23 + y * 4}L${p.map(q => q.join(' ')).join('L')}" fill="none" stroke="${W}" stroke-width="2.500"/>` + p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="3" fill="#5a6684"/>`).join('') + `<g class="q${i + 1}">${p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="3.400" fill="${O}"/>`).join('')}</g>`; }).join('') + `<rect x="25" y="14" width="22" height="18" rx="4" fill="${B}"/>` + [3, 6, 9, 12].map((v, i) => `<text x="36" y="28" class="n c${i + 1}" style="font-size:13px;fill:#fff">${v}</text>`).join(''),
    send12: at(20, 20, 1, laptop) + `<g class="up">${nums}</g>`,
    take12: at(3, 21, .95, laptop.split(L).join(O)) + `<path d="M34 36h8" stroke="#8fa3cf" stroke-width="2"/>` + at(39, 20, .46, robot()) + `<g class="drop"><g transform="translate(-16 0)">${nums}</g></g>` + tick,
    gauge: `<g class="tiltin">${at(0, 14, .56, robot())}</g><path d="M2 37h36" stroke="#4a5f8f" stroke-width="2"/><circle cx="56" cy="23" r="13" fill="${D}" stroke="${L}" stroke-width="1.500"/><circle cx="56" cy="23" r="5.500" fill="none" stroke="${G}" stroke-width="1.500"/><circle class="toMid" cx="56" cy="23" r="3" fill="${G}"/>`,
    lvlBad: `<g transform="rotate(-9 20 37)">${at(0, 14, .56, robot())}</g><path d="M2 37h36" stroke="#4a5f8f" stroke-width="2"/><circle cx="56" cy="23" r="13" fill="${D}" stroke="${L}" stroke-width="1.500"/><circle cx="56" cy="23" r="5.500" fill="none" stroke="${G}" stroke-width="1.500"/><circle class="blink" cx="48" cy="26" r="3" fill="${R}"/>`,
    land: `<g class="drop">${at(6, 2, .84, robot())}</g><path d="M4 42h64" stroke="${G}" stroke-width="3" stroke-linecap="round"/>`,
    turnOn: `<g class="press"><rect x="5" y="15" width="16" height="16" rx="3" fill="${B}"/><path class="late" d="M9 23l3 4 6-8" fill="none" stroke="#fff" stroke-width="2.500"/></g><g class="late"><circle cx="48" cy="23" r="14" fill="${D}" stroke="${L}" stroke-width="1.500"/><circle cx="48" cy="23" r="6" fill="none" stroke="${G}" stroke-width="1.500"/><circle cx="42" cy="26" r="3" fill="${O}"/></g>`,
    mouse: at(4, 8, .95, `<g class="tip2">${pad(G, '#8fa3cf')}</g>`) + `<g class="dragUp"><path d="M19 25l1 13 3.500-3.500 3 5.500 3-1.500-3-5.500h5Z" fill="#fff" stroke="#222" stroke-width=".8"/></g>`,
    numNo: at(0, 14, .52, pad()) + `<text x="14.500" y="24" class="n">1</text>` + at(38, 11, .5, `<g opacity=".5">${robot()}</g>`) + `<text x="56" y="13" class="n big">2</text><path class="blink" d="M31 18l7 8M38 18l-7 8" stroke="${R}" stroke-width="2.500" stroke-linecap="round"/>`,
    btns: [[12, 6], [2, 17], [22, 17], [12, 28]].map(([x, y], i) => `<g class="${i ? '' : 'press'}"><rect x="${x}" y="${y}" width="9" height="9" rx="2" fill="${i ? D : G}" stroke="${L}"/></g>`).join('') + `<g class="stroll">${at(36, 12, .5, robot())}</g><path d="M36 33h33" stroke="#4a5f8f" stroke-width="2"/>`,
    mine: `<rect x="18" y="19" width="36" height="20" rx="3" fill="none" stroke="${L}" stroke-width="1.500" stroke-dasharray="4 3"/><g class="drop">${block(22, 19, O, 28)}</g>`,
    slots: [4, 27, 50].map((x, i) => `<rect x="${x}" y="14" width="18" height="20" rx="3" fill="none" stroke="${L}" stroke-width="1.500"/><g class="${['', 's2', 's3'][i]}">${block(x + 2, 20, [O, B, G][i], 14)}</g>`).join(''),
    slip: `<g class="skid">${at(0, 11, .6, robot())}</g><path d="M4 37h64" stroke="#8fe0ff" stroke-width="4" stroke-linecap="round"/><path class="blink" d="M2 18h7M1 24h6" stroke="${W}" stroke-width="2" stroke-linecap="round"/>`,
    hot: at(0, 0, 1, robot()) + `<circle class="blink" cx="57" cy="13" r="6" fill="${R}"/><circle cx="57" cy="13" r="2.500" fill="${R}"/>` + floor,
  };
  const TABS = {
    asm: [['pad', '조종기<br>조립하고'], ['robot', '로봇<br>조립하고'], ['number', '번호를<br>같게 하고'], ['flash', '프로그램을<br>넣어요']],
    robot: [['plug', 'USB로<br>연결하고'], ['flash', '프로그램<br>넣고'], ['pose', '다리를<br>맞추고'], ['burn', '로봇에<br>구워요']],
    ctrl: [['number', '번호를<br>같게 하고'], ['walk', 'A 누르고<br>걷고'], ['func', 'B 누르고<br>기능 쓰고'], ['both', '진짜 로봇도<br>같이!']],
    code: [['pick', '블록을<br>꺼내고'], ['stack', '차례대로<br>쌓고'], ['run', '실행해<br>보고'], ['flash', '로봇에<br>넣어요']],
    show: [['song', '음악을<br>고르고'], ['cut', '구간을<br>나누고'], ['clip', '동작을<br>채우고'], ['dance', '함께<br>재생해요']],
    design: [['make', '모양을<br>만들고'], ['check', '점검<br>하고'], ['wear', '로봇에<br>끼워 보고'], ['print', '3D로<br>뽑아요']],
    gallery: [['look', '작품을<br>구경하고'], ['bag', '담아서<br>써 보고'], ['share', '내 것도<br>자랑해요']],
    lab: [['guess', '먼저<br>짐작하고'], ['simu', '화면 속에서<br>해 보고'], ['compare', '결과를<br>견줘요']],
  };
  /* 왼쪽 창 설명 칸에 넣는 그림: <div data-how="이름"> */
  const SETS = {
    level: [['land', '평평한 바닥에<br>세우고'], ['liftF', '처음 한 번은<br>앞쪽을 들어 방향 알려주기'], ['gauge', '점이 가운데면<br>수평이에요']],
    team: [['plug', '공연 조종기를<br>꽂고'], ['linkPad', '«조종기 연결»<br>누르면'], ['trio', '여러 대가<br>함께 춤춰요']],
    gif: [['dance', '로봇 춤을'], ['film', '움직이는 그림<br>(GIF)으로 만들어'], ['share', '친구에게<br>보내요']],
    slot: [['mine', '점선 칸에<br>내 코드 넣기'], ['diag', '<b>A</b> 누르고<br>대각선으로 기울이면'], ['dance', '내 동작이<br>나와요!']],
    usb: [['flash', '④ 공연코드<br>넣기'], ['both', '«로봇도 함께»<br>켜기'], ['run', '⏮ → ▶<br>재생']],
    put: [['plug', '하나만<br>꽂고'], ['link', '맨 위<br>«연결»'], ['number', '우리 번호<br>고르고'], ['flash', '프로그램<br>넣기']],
    ctrl: [['walk', '<b>A</b> 누르고<br>기울이면 걷기'], ['func', '<b>B</b> 누르고<br>기울이면 기능 A~D'], ['taps', '<b>B</b> 연달아<br>누르면 기능 E~G']],
    fix: [['padUp', '조종기 <b>B</b><br>한 번'], ['padDown', '조종기 <b>B</b><br>빠르게 5번'], ['botUp', '로봇 <b>B</b><br>한 번'], ['botDown', '로봇 <b>A</b><br>한 번']],
    lvl: [['lvlBad', '점이 밖이면<br>기울었어요'], ['gauge', '점이 가운데면<br>수평이에요']],
    share12: [['twelve', '다리 4 × 모터 3<br>= 각도 <b>12개</b>'], ['send12', '이 컴퓨터에서<br>복사하고'], ['take12', '다른 컴퓨터에<br>붙여 넣어요']],
    bat: [['batMid', '빨간 선은<br>가운데'], ['batCharge', '충전은<br>어른과 함께,<br>지켜보며'], ['batPuff', '부풀면<br>쓰지 않기'], ['batShort', '금속에<br>닿지 않게']],
    phys: [['heavy', '진짜처럼<br>무거워지고'], ['fall', '균형을 잃으면<br>넘어지고'], ['slip', '바닥이 미끄러우면<br>미끄러져요']],
    why: [['center', '몸 가운데가 발 안에<br>있어야 안 넘어져요'], ['feet', '네 발이 다 닿아야<br>안 흔들려요'], ['angle', '첫 각도가 틀리면<br>옆으로 휘어요'], ['both', '화면에서 본 춤이<br>그대로 나와요']],
  };
  const pic = name => PICS[name] ? '<svg class="hsPic" viewBox="0 0 72 46" aria-hidden="true">' + PICS[name] + '</svg>' : '';
  /* 말풍선 안내의 단계마다 붙는 그림 (tutorial.js) */
  const TIPS = {
    all: { '#cnBox': [['plug', 'USB로<br>꽂고'], ['link', '«연결»을<br>눌러요']] },
    asm: { '#cnBox': [['plug', '하나만<br>꽂고'], ['link', '«연결»을<br>눌러요']], '#hwSec .teamSel': [['numNo', '번호가 다르면<br>안 움직여요'], ['number', '번호가 같으면<br>움직여요']] },
    robot: { '#cnBox': [['plug', 'USB로<br>꽂고'], ['link', '«연결»을<br>누르면'], ['both', '로봇이<br>따라 해요']], '#rbFlash': [['deaf', '그냥은<br>못 알아듣고'], ['ears', '프로그램을<br>넣으면'], ['hear', '알아듣고<br>움직여요!']],
      '#calSaved': [['saveTo', '💾 저장<br>컴퓨터에 남아요'], ['backOld', '껐다 켜면<br>옛 자세로 돌아가요'], ['burnTo', '🤖 굽기<br>로봇에 남아요'], ['keepNew', '껐다 켜도<br>그대로예요']],
      '#calShare': [['twelve', '다리 4 × 모터 3<br>= 각도 <b>12개</b>'], ['send12', '이 컴퓨터에서<br>복사하고'], ['take12', '다른 컴퓨터에<br>붙여 넣어요']], '#lvlSec': [['land', '평평한 바닥에<br>세우고'], ['turnOn', '수평계를<br>켜요'], ['gauge', '점이 가운데에<br>오면 수평!']] },
    ctrl: { '#cv': [['mouse', '화면에서는<br>누른 채 끌면'], ['walk', '조종기가 기울어<br>로봇이 걸어요']], '#ctDirs': [['btns', '버튼을 눌러도<br>움직이고'], ['mine', '점선 칸에는<br>내 코드를 넣어요']] },
    code: { '[data-block-category="이동"]': [['run', '실행하면<br>로봇이 움직여요']], '[data-block-category="불빛"]': [['light', '«불빛»은<br>조명 색'], ['face', '«표정·LED»는<br>얼굴 그림']], '[data-block-category="쉬기"]': [['rest', '«쉬기»는<br>잠깐 멈춤'], ['again', '«반복»은<br>되풀이']], '[data-block-category="내 블록"]': [['bag', '담아 두고<br>꺼내 써요']], '#slotBox': [['slots', '칸마다<br>담아 두고'], ['flash', '한꺼번에<br>로봇에 넣어요']] },
    show: { '#practiceSong': [['song', '박자에 맞춰<br>연습해요']], '#shSecEd': [['cut', '노래를<br>구간으로 나누고'], ['clip', '구간마다<br>클립을 넣어요']], '#cutWhy': [['clip', '구간마다<br>동작을 넣고'], ['join', '이어<br>붙인 뒤'], ['dance', '노래에<br>맞춰 봐요']] },
    gallery: { '#galTabs': [['tabs3', '우리 반·학교·모두<br>중에서 골라요'], ['look', '친구들 작품이<br>펼쳐져요']], '#galKinds': [['moves', '🤖 동작은<br>로봇 움직임'], ['song', '🎭 공연은<br>음악과 함께']], '#galList': [['zoom', '그림을 누르면<br>크게 보여요'], ['bag', '«담기»는<br>코드 주머니에 넣기'], ['edit', '«가져오기»는<br>내 코드로 고치기']], '#galDevice': [['shelf', '내가 만든 공연을<br>모아 둬요'], ['inPc', '이 컴퓨터에만<br>저장돼요']], '#galBrag': [['share', '친구들에게<br>보내요']] },
    lab: { '#labAsk': [['guess', '짐작하고'], ['lift', '해 보고'], ['compare', '견줘요']], '#pLoad': [['load', '모터마다<br>힘을 재고'], ['hot', '힘들수록<br>크고 붉어져요']] },
  };
  const tip = (tour, sel) => { const k = Object.keys(TIPS[tour] || {}).find(k => String(sel).endsWith(k)); if (!k) return ''; const list = TIPS[tour][k]; return list.length === 4 ? row(list).replace('hsRow', 'hsRow two cmp') : row(list); };
  /* 미션 카드에 넣는 작은 그림 (미션에 따로 그림이 없을 때) */
  const MISSION = {
    robot: { link: 'plug link', save: 'pose saveTo', burn: 'burnTo keepNew' },
    ctrl: { blank: 'pick walk' },      // 나머지는 3D 조종기가 화살표로 시범을 보인다
    lab: { lift: 'lift', ice: 'ice', hot: 'hot' },
    show: { beat: 'song run', merge: 'join', first: 'pick clip run', repeat: 'again', offset: 'clip', second: 'cut clip', save: 'bag', robot: 'plug both', multiGuide: 'trio', multiTeam: 'number trio', concert: 'song trio' }
  };
  const mission = (tab, id) => MISSION[tab]?.[id] ? '<div class="hsTip">' + MISSION[tab][id].split(' ').map(pic).join('') + '</div>' : '';
  const row = list => '<div class="hsRow" style="--n:' + list.length + '">' + list.map(([name, words]) => '<figure>' + pic(name) + '<figcaption>' + words + '</figcaption></figure>').join('') + '</div>';
  const st = document.createElement('style');
  st.textContent = `
.hsRow{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:5px;margin:7px 0}.hsRow.two{grid-template-columns:1fr 1fr}.hsRow[style="--n:1"]{max-width:170px;margin-inline:auto}
.hsRow.cmp{gap:6px 18px}.hsRow.cmp figure{position:relative;border-color:${O}88}.hsRow.cmp figure:nth-child(n+3){border-color:${G}88}.hsRow.cmp figure:nth-child(odd)::after{content:'▶';position:absolute;right:-16px;top:32%;color:${O};font-size:12px}.hsRow.cmp figure:nth-child(3)::after{color:${G}}
.hsRow figure{margin:0;padding:4px 2px 5px;border:1px solid #33425f;border-radius:8px;background:#101a30;text-align:center}
.hsRow figcaption{margin-top:3px;color:#dbe5fb;font-size:12px;line-height:1.3;word-break:keep-all}
.hsPic{display:block;width:100%;height:auto;max-height:62px;overflow:hidden}.hsPic *{transform-box:fill-box}.hsPic [transform]{transform-box:view-box}.hsPic .tiltUp{transform-box:view-box;transform-origin:67px 42px;transform:rotate(20deg)}
.hsPic .n.big2{font-size:15px;fill:${G}}.hsTip{display:flex;justify-content:center;gap:8px;margin:0 0 7px;padding:6px;border-radius:8px;background:#101a30}.hsTip .hsPic{width:118px;max-height:none}
.hsPic .n{fill:${O};font:800 11px "Malgun Gothic",system-ui,sans-serif;text-anchor:middle}
@media (prefers-reduced-motion:no-preference){
 .hsPic :is(.fromL,.fromR,.late,.go,.drop,.sink,.swing,.stroll,.take,.s2,.s3,.press,.halfL,.halfR,.line,.scan,.grow,.nozzle,.hop,.into,.up,.topple,.tall,.slide,.vary,.tip2,.bend){animation:hsIn 3.6s ease-in-out infinite}
 .hsPic .fromL{animation-name:hsL}.hsPic .fromR{animation-name:hsR}.hsPic .go{animation-name:hsGo}.hsPic .drop{animation-name:hsDrop}.hsPic .sink{animation-name:hsSink}
 .hsPic .swing{animation-name:hsSwing;transform-origin:0 25%}.hsPic .stroll{animation-name:hsStroll}.hsPic .take{animation-name:hsTake}
 .hsPic .s2{animation-name:hsS2}.hsPic .s3{animation-name:hsS3}.hsPic .press{animation-name:hsPress;transform-origin:center}
 .hsPic .halfL{animation-name:hsHL}.hsPic .halfR{animation-name:hsHR}.hsPic .line{animation-name:hsLine}.hsPic .scan{animation-name:hsScan}
 .hsPic .grow{animation-name:hsGrow;transform-origin:bottom}.hsPic .nozzle{animation-name:hsNoz}.hsPic .hop{animation-name:hsHop;animation-timing-function:steps(1)}
 .hsPic .into{animation-name:hsInto;transform-origin:center}.hsPic .up{animation-name:hsUp}.hsPic .topple{animation-name:hsTopple;transform-origin:80% 100%}
 .hsPic .tall{animation-name:hsTall;transform-origin:bottom}.hsPic .slide{animation-name:hsSlide}.hsPic .vary{animation-name:hsVary;transform-origin:bottom}
 .hsPic .tip2{animation-name:hsTip;transform-origin:center}.hsPic .bend{animation-name:hsBend}
 .hsPic :is(.pw,.pBefore,.pAfter,.pDim){animation:hsPw 5.4s ease-in-out infinite}.hsPic .pBefore{animation-name:hsBefore}.hsPic .pAfter{animation-name:hsAfter}.hsPic .pDim{animation-name:hsDim}
 .hsPic :is(.q2,.q3,.q4,.c1,.c2,.c3,.c4){animation:hsQ2 4.8s steps(1) infinite}.hsPic .q3{animation-name:hsQ3}.hsPic .q4,.hsPic .c4{animation-name:hsQ4}.hsPic .c1{animation-name:hsC1}.hsPic .c2{animation-name:hsC2}.hsPic .c3{animation-name:hsC3}
 .hsPic .tiltin{animation:hsTiltin 3.6s ease-in-out infinite;transform-origin:center bottom}.hsPic .toMid{animation:hsMid 3.6s ease-in-out infinite}.hsPic .dragUp{animation:hsDrag 3.6s ease-in-out infinite}.hsPic .skid{animation:hsSkid 2.8s ease-out infinite}
 .hsPic :is(.sag,.kg,.lean,.outR,.slipIn,.pushed,.gust,.zoomIn,.stroll2){animation:hsSag 3.6s ease-in-out infinite}.hsPic .sag{transform-origin:50% 100%}.hsPic .kg{animation-name:hsKg}.hsPic .lean{animation-name:hsLean;transform-origin:60% 100%}.hsPic .outR{animation-name:hsOutR}.hsPic .slipIn{animation-name:hsSlipIn}.hsPic .pushed{animation-name:hsPushed;transform-origin:100% 100%}.hsPic .gust{animation-name:hsGust}.hsPic .zoomIn{animation-name:hsZoom;transform-origin:15% 20%}.hsPic .stroll2{animation-name:hsStroll2}.hsPic .hop3{animation:hsHop3 3.6s steps(1) infinite}
 .hsPic :is(.out1,.out2,.out3){animation:hsOut1 4.8s infinite}.hsPic .out2{animation-name:hsOut2}.hsPic .out3{animation-name:hsOut3}
 .hsPic .shift{animation:hsShift 5.4s ease-in-out infinite}.hsPic .shift.half{animation-name:hsShiftHalf}.hsPic .send{animation:hsSend 3.6s ease-in-out infinite}
 .hsPic .tiltUp{animation:hsTiltUp 4.8s ease-in-out infinite}.hsPic .slideDown{animation:hsSlideDown 4.8s ease-in infinite}.hsPic .nose{animation:hsNose 3.6s ease-in-out infinite;transform-origin:100% 100%}
 .hsPic .hopUp{animation:hsHopUp 2.6s ease-in-out infinite}@keyframes hsHopUp{0%,12%,88%,100%{transform:none}50%{transform:translateY(-9px)}}
 .hsPic .bob{animation:hsBob 1.1s ease-in-out infinite;transform-origin:center}.hsPic .wave{animation:hsWave 1.1s ease-in-out infinite;transform-origin:0 41%}
 .hsPic .hue{animation:hsHue 3.6s linear infinite}.hsPic .smile{animation:hsSmile 2.4s steps(1) infinite}.hsPic .oh{animation:hsOh 2.4s steps(1) infinite}.hsPic .stopgo{animation:hsGoStop 3.6s infinite}.hsPic .hand{animation:hsHand 3.6s linear infinite;transform-origin:50% 100%}.hsPic .turnR{animation:hsHand 3.6s linear infinite;transform-origin:center}
 .hsPic .blink{animation:hsBlink 1.4s infinite}.hsPic .bar{animation:hsBar 1.3s ease-in-out infinite;transform-origin:center}.hsPic .rock{animation:hsRock 1.2s ease-in-out infinite;transform-origin:50% 100%}
}
@keyframes hsSag{0%,42%,100%{transform:none}60%,92%{transform:scale(1.08,.78)}}@keyframes hsKg{0%,8%{transform:translateY(-9px);opacity:0}18%{opacity:1}42%{transform:translateY(4px)}60%,92%{transform:translateY(8px);opacity:1}100%{transform:translateY(8px);opacity:0}}
@keyframes hsLean{0%,30%,100%{transform:none}60%,85%{transform:rotate(9deg)}}@keyframes hsOutR{0%,20%,100%{transform:none}60%,85%{transform:translateX(24px)}}
@keyframes hsSlipIn{0%{transform:none}20%{transform:translateX(7px)}35%{transform:translateX(3px)}55%{transform:translateX(11px)}70%{transform:translateX(6px)}90%{transform:translateX(12px)}100%{transform:none}}
@keyframes hsPushed{0%,25%,100%{transform:none}70%,88%{transform:translateX(8px) rotate(5deg)}}@keyframes hsGust{0%,10%{transform:translateX(-10px);opacity:0}30%,75%{transform:none;opacity:1}100%{transform:translateX(8px);opacity:0}}
@keyframes hsZoom{0%,20%{transform:scale(.35);opacity:.5}55%,90%{transform:none;opacity:1}100%{transform:scale(.35);opacity:0}}@keyframes hsStroll2{0%{transform:translateX(-6px)}90%{transform:translateX(13px)}100%{transform:translateX(-6px)}}@keyframes hsHop3{0%{transform:none}33%{transform:translateX(24px)}66%{transform:translateX(48px)}}
@keyframes hsOut1{0%,22%{opacity:1}26%,96%{opacity:0}100%{opacity:1}}@keyframes hsOut2{0%,46%{opacity:1}50%,96%{opacity:0}100%{opacity:1}}@keyframes hsOut3{0%,70%{opacity:1}74%,96%{opacity:0}100%{opacity:1}}
@keyframes hsShift{0%,16%,100%{transform:translateX(-12px)}40%,56%{transform:none}78%,92%{transform:translateX(12px)}}@keyframes hsShiftHalf{0%,16%,100%{transform:translateX(-6px)}40%,56%{transform:none}78%,92%{transform:translateX(6px)}}
@keyframes hsSend{0%,15%{transform:none;opacity:1}55%{transform:translateX(17px);opacity:1}66%,94%{transform:translateX(21px);opacity:0}100%{transform:none;opacity:0}}
@keyframes hsTiltUp{0%,8%,100%{transform:none}60%,92%{transform:rotate(22deg)}}@keyframes hsSlideDown{0%,58%,100%{transform:none}86%,94%{transform:translateX(24px)}}@keyframes hsNose{0%,15%,100%{transform:none}45%,75%{transform:rotate(13deg)}}
@keyframes hsIn{0%,45%{opacity:0}60%,100%{opacity:1}}
@keyframes hsL{0%,12%{transform:translateX(-13px)}50%,100%{transform:none}}@keyframes hsR{0%,12%{transform:translateX(13px)}50%,100%{transform:none}}
@keyframes hsGo{0%,10%{transform:none;opacity:0}20%{opacity:1}55%,100%{transform:translateX(19px);opacity:0}}
@keyframes hsDrop{0%,8%{transform:translateY(-9px);opacity:0}20%{opacity:1}50%,100%{transform:translateY(5px);opacity:1}}
@keyframes hsSink{0%,10%{transform:none;opacity:1}48%{transform:translateY(17px);opacity:1}54%,92%{transform:translateY(17px);opacity:0}100%{transform:none;opacity:0}}
@keyframes hsSwing{0%,12%{transform:rotate(-22deg)}55%,100%{transform:none}}
@keyframes hsStroll{0%,20%{transform:translateX(-4px)}90%,100%{transform:translateX(5px)}}
@keyframes hsTake{0%,10%{transform:translateX(-24px)}55%,100%{transform:none}}
@keyframes hsS2{0%,18%{transform:translateY(-12px);opacity:0}38%,100%{transform:none;opacity:1}}@keyframes hsS3{0%,45%{transform:translateY(-12px);opacity:0}65%,100%{transform:none;opacity:1}}
@keyframes hsPress{0%,8%,24%,100%{transform:none}16%{transform:scale(.86)}}
@keyframes hsHL{0%,40%{transform:none}65%,100%{transform:translateX(-2px)}}@keyframes hsHR{0%,40%{transform:none}65%,100%{transform:translateX(2px)}}@keyframes hsLine{0%,10%{transform:translateY(-34px)}40%,60%{transform:none;opacity:1}75%,100%{opacity:0}}
@keyframes hsScan{0%,100%{transform:none}50%{transform:translate(24px,-7px)}}
@keyframes hsGrow{0%,8%{transform:scaleY(.05)}80%,100%{transform:none}}@keyframes hsNoz{0%{transform:translate(-10px,16px)}20%{transform:translate(10px,12px)}40%{transform:translate(-10px,8px)}60%{transform:translate(10px,4px)}80%,100%{transform:none}}
@keyframes hsHop{0%{transform:none}25%{transform:translateX(22px)}50%{transform:translate(22px,20px)}75%{transform:translate(44px,20px)}}
@keyframes hsInto{0%,12%{transform:none;opacity:1}60%{transform:translate(31px,20px) scale(.5);opacity:1}70%,100%{transform:translate(31px,24px) scale(.4);opacity:0}}
@keyframes hsUp{0%,12%{transform:translateY(9px);opacity:.4}60%,100%{transform:none;opacity:1}}
@keyframes hsTopple{0%,30%{transform:none}60%,85%{transform:rotate(17deg)}100%{transform:none}}
@keyframes hsTall{0%,10%{transform:scaleY(.4)}60%,100%{transform:none}}@keyframes hsSlide{0%,12%,100%{transform:none}50%,75%{transform:translateX(38px)}}@keyframes hsVary{0%,12%,100%{transform:scaleY(.4)}50%,75%{transform:none}}
@keyframes hsTip{0%,15%,100%{transform:none}40%,80%{transform:rotate(-11deg)}}@keyframes hsBend{0%,10%{transform:none}75%,100%{transform:translate(36px,-24px)}}
@keyframes hsBob{0%,100%{transform:translateY(1.5px)}50%{transform:translateY(-2.5px)}}@keyframes hsWave{0%,100%{transform:none}50%{transform:rotate(-24deg)}}
@keyframes hsHue{to{filter:hue-rotate(360deg)}}@keyframes hsSmile{50%{opacity:0}}@keyframes hsOh{0%{opacity:0}50%{opacity:1}}@keyframes hsHand{to{transform:rotate(360deg)}}@keyframes hsGoStop{0%{transform:none}8%{transform:translateY(-4px)}16%{transform:none}24%{transform:translateY(-4px)}32%,100%{transform:none}}
@media (prefers-reduced-motion:reduce){.hsPic :is(.oh,.pBefore,.c1,.c2,.c3,.sink){opacity:0}}
@keyframes hsPw{0%,20%,58%,100%{opacity:.12}28%,46%{opacity:1}}@keyframes hsBefore{0%,42%{opacity:1}52%,97%{opacity:0}100%{opacity:1}}@keyframes hsAfter{0%,42%{opacity:0}52%,97%{opacity:1}100%{opacity:0}}@keyframes hsDim{0%,22%,56%,100%{opacity:1}32%,46%{opacity:.12}}
@keyframes hsQ2{0%{opacity:0}20%{opacity:1}}@keyframes hsQ3{0%{opacity:0}40%{opacity:1}}@keyframes hsQ4{0%{opacity:0}60%{opacity:1}}@keyframes hsC1{0%{opacity:1}20%{opacity:0}}@keyframes hsC2{0%{opacity:0}20%{opacity:1}40%{opacity:0}}@keyframes hsC3{0%{opacity:0}40%{opacity:1}60%{opacity:0}}
@keyframes hsTiltin{0%,15%{transform:rotate(-10deg)}55%,100%{transform:none}}@keyframes hsMid{0%,15%{transform:translate(-8px,3px)}55%,100%{transform:none}}@keyframes hsDrag{0%,15%,100%{transform:none}40%,80%{transform:translate(2px,-7px)}}@keyframes hsSkid{0%,10%{transform:none}70%,100%{transform:translateX(26px)}}
@keyframes hsBlink{0%,100%{opacity:.25}50%{opacity:1}}@keyframes hsBar{0%,100%{transform:scaleY(.3)}50%{transform:none}}@keyframes hsRock{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
#physTip{position:fixed;z-index:1400;width:min(374px,calc(100vw - 16px));box-sizing:border-box;padding:9px 11px 5px;border:1px solid #4a5f8f;border-radius:10px;background:#1c283c;color:#dbe5fb;font-size:13px;line-height:1.5;word-break:keep-all;box-shadow:0 8px 24px #0009;pointer-events:none}#physTip[hidden]{display:none}#physTip b{color:#ffd166;margin-right:4px}#pPhBox .phHead b{cursor:help}
#ctPad .hsRow{margin:5px 6px}@media (max-height:820px){body[data-mode=show] #shMis .hsTip{display:none}}body.runBusy :is(#side,.mCard) .hsPic *{animation-play-state:paused!important}.gifHelp{margin:4px 0;padding:2px 6px;font-size:13px;line-height:1.5;color:#b9c8e6}.gifHelp>summary{cursor:pointer;font-size:13px;font-weight:400}body.bannerOn:not(#_) #side #ctPad .hsRow{display:none}#ctState[hidden]{display:none}
#tutBanner{margin:0 0 8px;padding:9px 10px;border:1px solid #3a4a78;border-radius:9px;background:#1c283c}#tutBanner .tbRow{display:flex;gap:6px}#tutBanner .tbRow button{flex:1 1 0;min-width:0}`;
  document.head.append(st);
  for (const e of document.querySelectorAll('[data-how]')) { e.innerHTML = row(SETS[e.dataset.how]); if (e.dataset.how === 'why') e.firstChild.classList.add('two'); }
  /* «물리 모드» 가 무슨 뜻인지: 이름에 마우스를 올리거나(키보드로 고르거나) 휴대폰에서 켜면 그림으로 보여 준다 */
  (() => {
    const SEL = '#pPhys,#edPhys,#pPhBox .phHead b', box = document.createElement('div'); let at = null, timer = 0, touch = false;
    box.id = 'physTip'; box.setAttribute('role', 'tooltip'); box.hidden = true;
    box.innerHTML = '<b>물리 모드</b> 진짜처럼 무거워지고, 넘어지고, 미끄러져요' + row(SETS.phys); document.body.append(box);
    const hide = () => { clearTimeout(timer); at = null; box.hidden = true; };
    const show = (e, wait, stay) => { clearTimeout(timer); at = e; timer = setTimeout(() => {
      if (at !== e || !e.getClientRects().length) return hide();
      box.hidden = false; const r = e.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
      box.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; box.style.top = (r.bottom + h + 14 < innerHeight ? r.bottom + 8 : Math.max(8, r.top - h - 8)) + 'px';
      if (stay) timer = setTimeout(hide, stay); }, wait); };
    const hit = ev => ev.target.closest?.(SEL);
    document.addEventListener('pointerover', ev => { if (ev.pointerType === 'touch') return; const e = hit(ev); if (e ? e !== at : at) e ? show(e, 250) : hide(); });
    document.addEventListener('pointerdown', ev => { touch = ev.pointerType === 'touch'; if (at && !hit(ev)) hide(); }, true);
    document.addEventListener('click', ev => { const e = touch && hit(ev); if (e) show(e, 60, 6000); });
    document.addEventListener('focusin', ev => { const e = hit(ev); if (e?.matches(':focus-visible')) show(e, 0); }); document.addEventListener('focusout', ev => { if (hit(ev)) hide(); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape') hide(); }); addEventListener('blur', hide);
    document.getElementById('pPhys')?.setAttribute('aria-describedby', 'physTip');
  })();
  window.HowStrip = { pic, row, tip, mission, tabs: TABS, html: tab => TABS[tab] ? row(TABS[tab]) : '' };
})();
