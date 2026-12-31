/* 곡들 → 로봇 프로그램(main.ts). Work 는 압축하지 않고 쓴 그대로 넣는다.
   화면과 시험(node)이 같이 쓴다. 스튜디오의 불빛·표정 해석기(NeoPalette·StudioMatrix)는 밖에서 받는다. */

import { dim } from './signal.js';
const NUM = String.raw`-?(?:\d+(?:\.\d+)?|\.\d+)`;
const WORK = new RegExp(String.raw`^Work\s*\(\s*(${NUM}(?:\s*,\s*${NUM}){11,12})\s*\)\s*;?$`);
const FOR = /^for\s*\(\s*(?:let|var|const)\s+([A-Za-z_]\w*)\s*=\s*(\d+)\s*;\s*\1\s*(<=?)\s*(\d+)\s*;\s*\1\s*(?:\+\+|\+=\s*1)\s*\)\s*\{$/;

/* 줄 끝 주석을 떼어 낸다 (글자 "…" 안의 // 는 건드리지 않는다) */
function splitComment(line) {
  let q = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; }
    else if (c === '"' || c === "'") q = c;
    else if (c === '/' && line[i + 1] === '/') return [line.slice(0, i).trimEnd(), line.slice(i)];
  }
  return [line.trimEnd(), ''];
}
/* 여러 줄 주석은 지운다 (줄 번호는 그대로) */
const dropBlocks = code => String(code).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ''));

/** 스튜디오 코드 한 덩어리 → 로봇 프로그램 줄들. 모르는 줄은 bad 에 담는다(넣지 않는다). */
export function convert(code, studio = {}) {
  const out = [], bad = [], use = { neo: false, matrix: false }; let works = 0, depth = 0;
  const put = (s, note) => out.push('    '.repeat(depth + 1) + s + (note ? '  ' + note : ''));
  dropBlocks(code).replace(/[\u2028\u2029]/g, ' ').split(/\r?\n/).forEach((raw, i) => {
    let [line, note] = splitComment(raw.trim()); line = line.trim();
    if (!line) { if (note) put(note); return; }
    line = line.replace(/^await\s+/, '');
    let m;
    if ((m = WORK.exec(line))) {
      const a = m[1].split(',').map(x => x.trim()); if (a.length === 12) a.push('10');
      works++; put(`Work(${a.join(', ')})`, note); return;
    }
    if ((m = /^(?:basic\.)?pause\s*\(\s*(\d+(?:\.\d+)?|\.\d+)\s*\)\s*;?$/.exec(line))) { put(`basic.pause(${m[1]})`, note); return; }
    if ((m = /^delay\s*=\s*(\d+)\s*;?$/.exec(line)) && +m[1] > 0 && +m[1] <= 100) { put(`delay = ${+m[1]}`, note); return; }
    if (/^복귀\s*\(\s*\)\s*;?$/.test(line)) { put('복귀()', note); return; }
    if ((m = FOR.exec(line))) { put(`for (let ${m[1]} = ${m[2]}; ${m[1]} ${m[3]} ${m[4]}; ${m[1]}++) {`, note); depth++; return; }
    if (line === '}') { if (!depth) { bad.push({ line: i + 1, text: raw.trim(), why: '짝이 없는 } 예요' }); return; } depth--; put('}', note); return; }
    if ((m = /^WorkLst\s*=\s*\[([^\]]*)\]\s*;?$/.exec(line))) {
      const a = m[1].split(',').map(x => x.trim());
      if (a.length === 12 && a.every(x => new RegExp(`^${NUM}$`).test(x))) { put(`WorkLst = [${a.join(', ')}]`, note); return; }
    }
    if (/^(?:let|const|var)\s+strip\s*=\s*neopixel\.create\s*\(.*\)\s*;?$/.test(line)) return;      // 불빛 준비는 로봇 프로그램이 이미 한다
    if ((m = /^strip\.setBrightness\s*\(\s*(\d+)\s*\)\s*;?$/.exec(line))) { put(`strip.setBrightness(${dim(+m[1])})`, note); return; }
    if ((m = /^strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)\s*\)\s*;?$/.exec(line))) { put(`strip.showColor(neopixel.rgb(${m[1]}, ${m[2]}, ${m[3]}))`, note); return; }
    const { NeoPalette: neo, StudioMatrix: matrix } = studio;
    const light = neo?.command(line);
    if (light) {
      put(light.mask ? `strip.configure(${light.mask})` : light.t === 'led' ? `strip.showColor(neopixel.rgb(${light.c.join(', ')}), false, ${light.target})` : `불빛밝기(${dim(light.v)}, ${light.target})`, note); return;
    }
    const n = neo?.read(line), x = n || matrix?.read(line);
    if (x && !x.during) {
      if (n) { use.neo = true; put(`neoStart(${neo.packet(n).join(', ')})`, note); if (n.wait) put(`basic.pause(${neo.duration(n)})`); }
      else { use.matrix = true; const [ms, ...f] = matrix.packet(x); put(`matrixStart(${ms}, [${f.join(', ')}])`, note); if (x.wait) put(`basic.pause(${matrix.duration(x)})`); }
      return;
    }
    bad.push({ line: i + 1, text: raw.trim(), why: x?.during ? '«동안» 불빛·표정은 아직 공연에 못 넣어요' : /^Work\s*\(/.test(line) ? 'Work 의 숫자는 13개여야 해요' : '공연에서 쓸 수 없는 줄이에요' });
  });
  if (depth) bad.push({ line: 0, text: '', why: '반복문의 } 가 모자라요' });
  return { lines: out, bad, use, works };
}

const safe = t => String(t ?? '').replace(/[\r\n\u2028\u2029]+/g, ' ').replace(/\*\//g, '* /').slice(0, 60);

/** 곡 하나 → { lines, bad, works, use } */
export function songBody(song, studio) {
  const lines = [], bad = [], use = { neo: false, matrix: false }; let works = 0;
  lines.push(`    delay = ${[20, 25].includes(+song.tempo) ? +song.tempo : 20}`);
  for (const s of song.sections || []) {
    const c = convert(s.code || '', studio);
    lines.push(`    구간(${Math.max(0, Math.round((+s.start || 0) * 1000 + (+s.off || 0)))})  // ${safe(s.name) || '구간'}`, ...c.lines);
    c.bad.forEach(b => bad.push({ ...b, section: s.name || '구간' }));
    works += c.works; use.neo ||= c.use.neo; use.matrix ||= c.use.matrix;
  }
  return { lines, bad, works, use };
}

export function fingerprint(text) { let s = 0; for (const ch of text) s = (s * 31 + ch.codePointAt(0)) % 65521; return s; }

/** 공연(곡 순서대로) → main.ts.  slots = [{ a: song, b?: song }] · parts = 펌웨어 조각 글자들 */
export function generate(slots, parts, { studio = {}, cal, title = '빅 공연' } = {}) {
  const use = { neo: false, matrix: false }, bad = [], fns = [], calls = []; let works = 0;
  const add = (name, song, no, role) => {
    const b = songBody(song, studio); works += b.works; use.neo ||= b.use.neo; use.matrix ||= b.use.matrix;
    b.bad.forEach(x => bad.push({ ...x, song: song.title, no }));
    fns.push(`// ===== ${no}번 곡${role} · ${safe(song.title)} · 만든 사람 ${safe(song.author) || '?'} =====\nfunction ${name}() {\n${b.lines.join('\n')}\n}\n`);
  };
  slots.forEach(({ a, b }, i) => {
    const no = i + 1; add(`곡${no}`, a, no, b ? ' A' : '');
    if (b) add(`곡${no}B`, b, no, ' B');
    calls.push(`    ${i ? 'else ' : ''}if (번호 == ${no}) { ${b ? `if (역할 == 1) { 곡${no}B() } else { 곡${no}() }` : `곡${no}()`} }`);
  });
  const songs = fns.join('\n');
  const main = [
    parts.head.replace('@@CAL@@', cal12(cal)), parts.core, 'let strip = new 앞다리불빛()\n',
    parts.matrix, parts.neo,
    `/* ${safe(title)} */\nconst 곡개수 = ${slots.length}\nconst 공연지문 = ${fingerprint(songs)}      // 곡 내용이 같은지 확인하는 숫자\n`,
    songs, `function 곡실행(번호: number) {\n${calls.join('\n') || '    basic.pause(1)'}\n    matrixFinish(true)\n}\n`, parts.live, parts.cal, parts.tail,
  ].filter(Boolean).join('\n');
  return { main, works, bad, use, fingerprint: fingerprint(songs) };
}

export const okCal = a => Array.isArray(a) && a.length === 12 && a.every(v => v !== '' && v !== null && typeof v !== 'boolean' && Number(v) >= 0 && Number(v) <= 180);
export function cal12(cal) {
  if (!okCal(cal)) throw new Error('보정값은 0~180 숫자 12개여야 해요');
  return cal.map(v => String(Math.round(+v)).padStart(3, '0')).join(' ');
}

export const PROJECT = {
  name: 'big-show', description: '', dependencies: {
    core: '*', radio: '*',
    'pxt-kitronik-I2C-16-servo': 'github:kitronikltd/pxt-kitronik-i2c-16-servo#v0.9.2',
    neopixel: 'github:microsoft/pxt-neopixel#v0.7.6',
  },
  files: ['main.blocks', 'main.ts', 'README.md'], preferredEditor: 'tsprj', disablesVariants: ['mbdal'],      // 마이크로비트 V2 전용
};
