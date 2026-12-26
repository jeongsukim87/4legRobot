/* 로봇마다 다른 값(보정값·팀 번호·로봇 번호·역할)을 만들어진 hex 안에서 바꾼다. 글자 길이가 같아서 나머지는 그대로다. */
import { cal12 } from './generate.js';
const hx = v => v.toString(16).toUpperCase().padStart(2, '0');
export const marksOf = r => [
  [/\d{3}(?: \d{3}){11}/g, cal12(r.cal)],
  [/TEAM=\d\d/g, 'TEAM=' + String(r.team).padStart(2, '0')],
  [/RN=\d\d/g, 'RN=' + String(r.no).padStart(2, '0')],
  [/ROLE=[AB]/g, 'ROLE=' + (r.role === 'B' ? 'B' : 'A')],
];
/** hex 에 담긴 프로그램 글자 (시험·가짜 로봇이 읽는다) */
export const textOf = hex => hex.split(/\r?\n/).filter(l => l[0] === ':' && /^(00|0D)$/.test(l.slice(7, 9))).map(l => { let s = ''; for (let i = 9; i < l.length - 2; i += 2) s += String.fromCharCode(parseInt(l.substr(i, 2), 16)); return s; }).join('');
export function patchHex(text, marks) {
  const L = text.split(/\r?\n/), at = [], chunk = []; let n = 0;
  L.forEach((l, i) => { const t = l.slice(7, 9); if (l[0] !== ':' || (t !== '00' && t !== '0D')) return; const c = parseInt(l.slice(1, 3), 16); let s = ''; for (let k = 0; k < c; k++) s += String.fromCharCode(parseInt(l.substr(9 + 2 * k, 2), 16)); at.push([n, i]); chunk.push(s); n += c; });
  const flat = chunk.join(''), dirty = new Set();
  const lineAt = p => { let a = 0, b = at.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (at[m][0] <= p) a = m; else b = m - 1; } return at[a]; };
  for (const [re, want] of marks) {
    const hits = [...flat.matchAll(re)]; if (hits.length !== 1) throw new Error(`hex 에서 «${want.slice(0, 8)}…» 자리를 ${hits.length ? '여러 곳에서 찾았어요' : '찾지 못했어요'}`);
    if (hits[0][0].length !== want.length) throw new Error('바꿔 넣을 글자 길이가 달라요');
    for (let k = 0; k < want.length; k++) { const p = hits[0].index + k, [from, li] = lineAt(p), o = 9 + 2 * (p - from); L[li] = L[li].slice(0, o) + hx(want.charCodeAt(k)) + L[li].slice(o + 2); dirty.add(li); }
  }
  for (const i of dirty) { const l = L[i]; let s = 0; for (let k = 1; k < l.length - 2; k += 2) s += parseInt(l.substr(k, 2), 16); L[i] = l.slice(0, -2) + hx(-s & 255); }
  return L.join('\n');
}
/** 원본 코드(main.ts)도 같은 값으로 — MakeCode 에서 열어 다시 내려받아도 그 로봇 값이 남는다 */
export const patchMain = (ts, marks) => marks.reduce((t, [re, want]) => t.replace(new RegExp(re.source), want), ts);

/** USB 로 구울 줄만 남긴다. 원본 코드 줄(0E)은 파일로 내려받을 때만 쓴다 — 굽는 도구가 읽지 못한다. 스튜디오 v2Only 는 겸용 hex 에서만 이 줄을 뺀다 */
export const boardHex = (hex, RobotLink) => RobotLink.v2Only(hex).split(/\r?\n/).filter(l => l && l.slice(7, 9) !== '0E').join('\n') + '\n';

/** 로봇 한 대의 hex. RobotLink 는 스튜디오의 robot_link.js */
export async function robotHex(hex, robot, RobotLink) {
  const marks = marksOf(robot), out = patchHex(hex, marks);
  return await RobotLink.patchSource(out, f => { f['main.ts'] = patchMain(f['main.ts'], marks); }) || out;
}
