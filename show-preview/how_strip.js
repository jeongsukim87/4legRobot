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
    cut: `<g class="halfL"><rect x="5" y="16" width="31" height="16" rx="3" fill="${B}"/></g><g class="halfR"><rect x="36" y="16" width="31" height="16" rx="3" fill="${G}"/></g><path class="line" d="M36 6v36" stroke="${O}" stroke-width="2.500"/>`,
    join: `<g class="fromL"><rect x="9" y="16" width="27" height="16" rx="3" fill="${B}"/></g><g class="fromR"><rect x="36" y="16" width="27" height="16" rx="3" fill="${G}"/></g>`,
    clip: `<rect x="4" y="22" width="30" height="16" rx="3" fill="${D}" stroke="${L}"/><rect x="38" y="22" width="30" height="16" rx="3" fill="${D}" stroke="${L}"/><g class="s2">${block(7, 25, O, 24)}</g><g class="s3">${block(41, 25, G, 24)}</g>`,
    dance: at(14, 9, .62, `<g class="bob">${robot()}</g>`) + note(3, 8, 'bob') + note(57, 10, 'bob') + `<path d="M12 34h48" stroke="#4a5f8f" stroke-width="2"/>`,
    make: `<path d="M36 22l28 10-28 11L8 32Z" fill="${D}" stroke="${L}"/><g class="drop"><path d="M36 8l11 5v11l-11 5-11-5V13Z" fill="${O}"/><path d="M25 13l11 5 11-5M36 18v11" fill="none" stroke="#a8642a"/></g>`,
    check: `<path d="M8 28L46 12l14 0v12H48L16 34Z" fill="${O}"/><rect x="48" y="15" width="8" height="6" fill="#141a2b"/><g class="scan"><circle cx="24" cy="24" r="9" fill="#7fd0ff33" stroke="${W}" stroke-width="2.500"/><path d="M31 31l7 8" stroke="${W}" stroke-width="3.500" stroke-linecap="round"/></g>`,
    wear: at(-2, 4, 1, robot(3)) + `<path class="fromR" d="M46 24L55 17L60 34" fill="none" stroke="${O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>` + floor,
    print: `<path d="M8 41h56" stroke="${L}" stroke-width="3"/><g class="grow"><path d="M18 39h36v-5H18ZM18 33h36v-5H18ZM18 27h36v-5H18Z" fill="${O}"/></g><g class="nozzle"><path d="M30 4h12v7l-4 5h-4l-4-5Z" fill="${W}"/></g>`,
    look: card(5, 6) + card(27, 6) + card(49, 6) + card(5, 26) + card(27, 26) + card(49, 26) + `<rect class="hop" x="5" y="6" width="17" height="15" rx="2" fill="${G}55" stroke="${G}" stroke-width="2"/>`,
    bag: `<g class="into">${card(8, 6, B)}</g><path d="M34 24h28l-3 18H37Z" fill="${O}"/><path d="M41 24q0-9 7-9t7 9" fill="none" stroke="${O}" stroke-width="3"/>`,
    share: `<g class="up">${card(27, 17, B)}${arrow('M35.500 4l7 8h-4v4h-6v-4h-4Z')}</g><path d="M14 30v11h43V30" fill="none" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>`,
    fall: `<g class="topple">${at(8, 5, .8, robot())}</g>` + arrow('M62 34l-6-8h4V12h4v14h4Z', 'blink') + `<path d="M6 36h46" stroke="#4a5f8f" stroke-width="2"/>`,
    load: `<path d="M8 41h56" stroke="${L}" stroke-width="2"/><rect x="12" y="26" width="9" height="14" fill="${G}"/><rect x="25" y="20" width="9" height="20" fill="${G}"/><rect class="tall" x="38" y="8" width="9" height="32" fill="${R}"/><rect x="51" y="24" width="9" height="16" fill="${G}"/><path d="M8 15h56" stroke="${O}" stroke-width="1.500" stroke-dasharray="3 3"/>`,
    compare: `<path d="M8 9h56" stroke="#8fa3cf" stroke-width="3" stroke-linecap="round"/><circle class="slide" cx="16" cy="9" r="5" fill="${W}"/><path d="M8 41h56" stroke="${L}" stroke-width="2"/><rect x="18" y="24" width="12" height="16" fill="#8fa3cf"/><rect class="vary" x="42" y="20" width="12" height="20" fill="${G}"/>`,
    light: at(4, 9, .82, robot()) + `<g class="hue"><circle cx="14" cy="37" r="4.500" fill="${R}"/><circle cx="58" cy="37" r="4.500" fill="${R}"/></g>`,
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
  };
  const TABS = {
    asm: [['pad', '조종기<br>조립하고'], ['robot', '로봇<br>조립하고'], ['number', '번호를<br>같게 하고'], ['flash', '프로그램을<br>넣어요']],
    robot: [['plug', 'USB로<br>연결하고'], ['flash', '프로그램<br>넣고'], ['pose', '다리를<br>맞추고'], ['burn', '로봇에<br>구워요']],
    ctrl: [['number', '번호를<br>같게 하고'], ['walk', 'A 누르고<br>걷고'], ['func', 'B 누르고<br>기능 쓰고'], ['both', '진짜 로봇도<br>같이!']],
    code: [['pick', '블록을<br>꺼내고'], ['stack', '차례대로<br>쌓고'], ['run', '실행해<br>보고'], ['flash', '로봇에<br>넣어요']],
    show: [['song', '음악을<br>고르고'], ['cut', '구간을<br>나누고'], ['clip', '동작을<br>채우고'], ['dance', '함께<br>재생해요']],
    design: [['make', '모양을<br>만들고'], ['check', '점검<br>하고'], ['wear', '로봇에<br>끼워 보고'], ['print', '3D로<br>뽑아요']],
    gallery: [['look', '작품을<br>구경하고'], ['bag', '담아서<br>써 보고'], ['share', '내 것도<br>자랑해요']],
    lab: [['fall', '물리를<br>켜고'], ['load', '힘든 곳을<br>찾고'], ['compare', '값을 바꿔<br>견줘요']],
  };
  /* 왼쪽 창 설명 칸에 넣는 그림: <div data-how="이름"> */
  const SETS = {
    level: [['feet', '평평한 바닥에<br>세우고'], ['angle', '처음 한 번<br>방향 알려주기'], ['center', '점이 가운데면<br>수평이에요']],
    team: [['plug', '공연 조종기를<br>꽂고'], ['link', '«조종기 연결»<br>누르면'], ['trio', '여러 대가<br>함께 춤춰요']],
    gif: [['dance', '로봇 춤을'], ['bag', 'GIF 그림으로<br>담아'], ['share', '친구에게<br>자랑해요']],
    slot: [['pick', '점선 칸에<br>내 코드 넣기'], ['walk', '<b>A</b> 누르고<br>대각선으로'], ['dance', '내 동작<br>실행!']],
    usb: [['flash', '④ 공연코드<br>넣기'], ['plug', '«로봇도 함께»<br>켜기'], ['song', '⏮ → ▶<br>재생']],
    put: [['plug', '하나만<br>꽂고'], ['link', '맨 위<br>«연결»'], ['number', '우리 번호<br>고르고'], ['flash', '프로그램<br>넣기']],
    ctrl: [['walk', '<b>A</b> 누르고 끌기<br>걷기'], ['func', '<b>B</b> 누르고 끌기<br>기능 A~D'], ['taps', '<b>B</b> 연달아<br>기능 E~G']],
    fix: [['padUp', '조종기 <b>B</b><br>한 번'], ['padDown', '조종기 <b>B</b><br>빠르게 5번'], ['botUp', '로봇 <b>B</b><br>한 번'], ['botDown', '로봇 <b>A</b><br>한 번']],
    why: [['center', '몸 가운데가 발 안에<br>있어야 안 넘어져요'], ['feet', '네 발이 다 닿아야<br>안 흔들려요'], ['angle', '첫 각도가 틀리면<br>옆으로 휘어요'], ['both', '화면에서 본 춤이<br>그대로 나와요']],
  };
  const pic = name => PICS[name] ? '<svg class="hsPic" viewBox="0 0 72 46" aria-hidden="true">' + PICS[name] + '</svg>' : '';
  /* 말풍선 안내의 단계마다 붙는 그림 (tutorial.js) */
  const TIPS = {
    all: { '#cnBox': 'plug link' },
    asm: { '#cnBox': 'plug link', '#hwSec .teamSel': 'number' },
    robot: { '#cnBox': 'plug link', '#rbFlash': 'flash' },
    ctrl: { '#ctDirs': 'walk func' },
    code: { '[data-block-category="이동"]': 'run', '[data-block-category="불빛"]': 'light face', '[data-block-category="쉬기"]': 'rest again', '[data-block-category="내 블록"]': 'bag', '#codeBlockList': 'stack', '#slotBox': 'flash' },
    show: { '#shSecEd': 'cut clip', '#practiceSong': 'song' },
    gallery: { '#galTabs': 'look', '#galMotion': 'bag', '[data-m="show"]': 'share' },
    lab: { '#bPhys2': 'fall', '#pLoad': 'load', '#bLab': 'compare' },
  };
  const tip = (tour, sel) => { const k = Object.keys(TIPS[tour] || {}).find(k => String(sel).endsWith(k)); return k ? '<div class="hsTip">' + TIPS[tour][k].split(' ').map(pic).join('') + '</div>' : ''; };
  /* 미션 카드에 넣는 작은 그림 (미션에 따로 그림이 없을 때) */
  const MISSION = {
    robot: { link: 'plug link', save: 'pose bag', burn: 'burn' },
    ctrl: { blank: 'pick walk' },      // 나머지는 3D 조종기가 화살표로 시범을 보인다
    lab: { physics: 'fall' },
    show: { beat: 'song run', merge: 'join', first: 'pick clip run', repeat: 'again', offset: 'clip', second: 'cut clip', save: 'bag', robot: 'plug both', multiGuide: 'trio', multiTeam: 'number trio', concert: 'song trio' }
  };
  const mission = (tab, id) => MISSION[tab]?.[id] ? '<div class="hsTip">' + MISSION[tab][id].split(' ').map(pic).join('') + '</div>' : '';
  const row = list => '<div class="hsRow" style="--n:' + list.length + '">' + list.map(([name, words]) => '<figure>' + pic(name) + '<figcaption>' + words + '</figcaption></figure>').join('') + '</div>';
  const st = document.createElement('style');
  st.textContent = `
.hsRow{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:5px;margin:7px 0}.hsRow.two{grid-template-columns:1fr 1fr}
.hsRow figure{margin:0;padding:4px 2px 5px;border:1px solid #33425f;border-radius:8px;background:#101a30;text-align:center}
.hsRow figcaption{margin-top:3px;color:#dbe5fb;font-size:12px;line-height:1.3;word-break:keep-all}
.hsPic{display:block;width:100%;height:auto;max-height:62px;overflow:hidden}.hsPic *{transform-box:fill-box}.hsPic [transform]{transform-box:view-box}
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
 .hsPic .bob{animation:hsBob 1.1s ease-in-out infinite;transform-origin:center}.hsPic .wave{animation:hsWave 1.1s ease-in-out infinite;transform-origin:0 41%}
 .hsPic .hue{animation:hsHue 3.6s linear infinite}.hsPic .smile{animation:hsSmile 2.4s steps(1) infinite}.hsPic .oh{animation:hsOh 2.4s steps(1) infinite}.hsPic .stopgo{animation:hsGoStop 3.6s infinite}.hsPic .hand{animation:hsHand 3.6s linear infinite;transform-origin:50% 100%}.hsPic .turnR{animation:hsHand 3.6s linear infinite;transform-origin:center}
 .hsPic .blink{animation:hsBlink 1.4s infinite}.hsPic .bar{animation:hsBar 1.3s ease-in-out infinite;transform-origin:center}.hsPic .rock{animation:hsRock 1.2s ease-in-out infinite;transform-origin:50% 100%}
}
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
@media (prefers-reduced-motion:reduce){.hsPic .oh{opacity:0}}
@keyframes hsBlink{0%,100%{opacity:.25}50%{opacity:1}}@keyframes hsBar{0%,100%{transform:scaleY(.3)}50%{transform:none}}@keyframes hsRock{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
#ctPad .hsRow{margin:5px 6px}@media (max-height:820px){body[data-mode=show] #shMis .hsTip{display:none}}.gifHelp.sbSec{padding:8px 10px;font-size:13px;line-height:1.5}#side:has(#tutBanner[style*=block]) #ctPad .hsRow{display:none}#ctState[hidden]{display:none}
#tutBanner{margin:0 0 8px;padding:9px 10px;border:1px solid #3a4a78;border-radius:9px;background:#1c283c}#tutBanner .tbRow{display:flex;gap:6px}#tutBanner .tbRow button{flex:1 1 0;min-width:0}`;
  document.head.append(st);
  for (const e of document.querySelectorAll('[data-how]')) { e.innerHTML = row(SETS[e.dataset.how]); if (e.dataset.how === 'why') e.firstChild.classList.add('two'); }
  window.HowStrip = { pic, row, tip, mission, tabs: TABS, html: tab => TABS[tab] ? row(TABS[tab]) : '' };
})();
