/* 실시간 공연의 신호 만들기·읽기 (19바이트 한 묶음). 받는 쪽은 firmware/show_live.ts — 약속은 docs/메시지.md */
import { poseAt } from './timeline.js';
export const BIAS = 2000, MAXSEQ = 4096;
/* 한 번에 함께하는 로봇 수. 로봇의 보고에 번호 자리가 4비트라 15가 끝이다. ALL = 모두 참여(번호마다 한 비트) */
export const MOST = 15, ALL = (1 << MOST) - 1;
/* 네 핀(P1·P2·P8·P13)의 불빛을 모두 켜고, 밝기는 곡에 더 크게 적혀 있어도 40까지만 쓴다. 로봇이 켜질 때 값은 firmware/show_tail.ts */
export const ALLPINS = 15, BRIGHT = 40, dim = v => Math.max(0, Math.min(BRIGHT, Math.round(v)));
const HX = '0123456789ABCDEF';
export const toHex = b => { let s = ''; for (const v of b) s += HX[v >> 4] + HX[v & 15]; return s; };
export const fromHex = s => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));
/** 16진수 + 확인값: USB 에서 글자가 빠진 줄을 컨트롤러가 알아채고 버린다 */
export const signed = b => { let s = 0; for (const v of b) s = (s * 7 + v) & 255; return toHex(b) + HX[s >> 4] + HX[s & 15]; };
const head = (kind, no, run, track, ms) => { const b = new Uint8Array(19), t = Math.max(0, Math.min(65535, Math.round((ms + BIAS) / 4))); b[0] = kind << 6 | run << 2 | track << 1; b[1] = no & 255; b[2] = no >> 8 & 15; b[4] = t & 255; b[5] = t >> 8; return b; };
/* 13번째 숫자는 255까지 담긴다. 더 긴 동작은 같은 빠르기로 나눠 보낸다 */
const cut = s => { const n = Math.ceil((s.sp + 1) / 250), sp = Math.floor((s.sp + 1) / n) - 1; return Array.from({ length: n }, (_, i) => ({ ms: (s.at + s.dur * i / n) * 1000, pose: n === 1 ? s.to : s.from.map((v, k) => v + (s.to[k] - v) * (i + 1) / n), sp: n === 1 ? s.sp : sp, delay: s.delay })); };
export const LONGEST = 260;      // 시각을 담을 수 있는 가장 긴 곡(초)
const put = (b, at, v, n) => { for (let i = 0; i < n; i++) b[at + i] = Math.floor(v / 2 ** (8 * i)) & 255; };

/** 자세 하나: pose = 기본 자세에서 벗어난 각도 12개, sp = Work 의 13번째 숫자 */
export function motionBytes({ ms, pose, sp, delay }, no, run, track) {
  const b = head(1, no, run, track, ms); let hi = 0; if (+delay === 25) b[0] |= 1; b[6] = Math.max(1, Math.min(255, Math.floor(+sp) || 1));
  pose.forEach((v, i) => { const n = Math.max(0, Math.min(511, Math.round(v) + 256)); b[7 + i] = n & 255; hi |= (n >> 8) << i; }); b[3] = hi & 255; b[2] |= hi >> 8 << 4; return b;
}
export function lightBytes({ ms, sub, data }, no, run, track) { const b = head(2, no, run, track, ms); b[2] |= sub << 4; b.set(data, 6); return b; }
/** 시계: 역할·참여 표(로봇 번호마다 한 비트)와 지금까지 보낸 개수를 함께 싣는다. 곡 시각은 컨트롤러가 채운다 */
export function clockBytes({ run, ms = 0, last = [0, 0], roles = 0, part = ALL, on = false, stored = 0 }) { const b = new Uint8Array(19); b[0] = 192 | run << 2; put(b, 1, Math.max(0, Math.round(ms) + 10000), 3); put(b, 4, last[0], 2); put(b, 6, last[1] || 0, 2); put(b, 8, roles, 2); put(b, 10, part, 2); b[12] = (on ? 1 : 0) | (stored ? 2 : 0) | 8; b[13] = stored; return b; }
/** 로봇의 보고 */
export function readReport(b) {
  if (b.length !== 19 || b[0] >> 6 !== 3 || (b[0] & 3) !== 1) return null; const last = b[5] | b[6] << 8, got = [];
  for (let i = 0; i < 40; i++) if (b[7 + (i >> 3)] >> (i & 7) & 1) got.push(last - 1 - i);
  return { run: b[0] >> 2 & 15, no: b[1] & 15, role: b[1] >> 4 & 1, part: b[1] >> 5 & 1, state: b[2] & 7, rest: b[2] >> 3 & 1, proto: b[2] >> 4, done: (b[3] | b[4] << 8) - 1, last, got: new Set(got), late: b[12] * 4, skipped: b[13] | b[14] << 8, print: b[15] | b[16] << 8, up: b[17], songs: b[18] };
}

/** 불빛·표정 명령 하나 → 신호 조각들 */
export function lightParts(s, { NeoPalette: neo, StudioMatrix: matrix }) {
  if (s.t === 'bright') return s.mask ? [{ sub: 0, data: [s.mask] }] : [{ sub: 2, data: [dim(s.v), s.target || 0] }];
  if (s.t === 'led') return [{ sub: 1, data: [...s.c, s.target || 0] }];
  if (s.t === 'neoanim') { const [k, r, g, b, ms = 0, s10 = 10] = neo.packet(s.animation), d = new Uint8Array(8); d.set([k, r, g, b]); put(d, 4, ms, 3); d[7] = s10; return [{ sub: 3, data: d }]; }
  if (s.t === 'matrix') {
    const p = matrix.packet(s), loop = s.loopMs ? p.shift() : 0, [ms, ...f] = p, out = [];
    for (let i = 1; i < Math.min(5, f.length); i += 3) { const d = new Uint8Array(13); d[0] = i; for (let k = 0; k < 3; k++) put(d, 1 + k * 4, f[i + k] || 0, 4); out.push({ sub: 4, data: d }); }
    const d = new Uint8Array(10); put(d, 0, ms, 2); put(d, 2, loop, 3); d[5] = Math.min(5, f.length); put(d, 6, f[0], 4); return [...out, { sub: 5, data: d }];
  }
  return [];
}
/** 곡 하나(시간표) → 시각 순서의 할 일. from(초)부터: 그때의 자세와 불빛을 먼저 맞춘 뒤 이어 간다 */
export function jobs(tl, from, studio, { lead = 600, tail = true } = {}) {
  const out = [], start = from * 1000; out.push({ ms: start - lead, pose: poseAt(tl, from), sp: 14, delay: 20 });
  const now = {}; for (const e of tl.lights) if (e.t < from) now[e.s.mask ? 'pins' : e.s.t === 'neoanim' ? 'led' : e.s.t] = e;
  const face = now.matrix, rest = face?.s.loopMs ? Math.round(face.t * 1000 + face.s.loopMs - start) : 0; if (rest > 0) now.face = { s: { ...face.s, loopMs: rest + 50 } };      // 반복하는 표정은 남은 만큼만 이어 한다
  if (tl.lights.length) { now.pins ||= { s: { t: 'bright', mask: ALLPINS } }; now.bright ||= { s: { t: 'bright', v: BRIGHT } }; }      // 앞 곡의 핀·밝기가 남지 않게
  for (const k of ['pins', 'bright', 'led', 'face']) if (now[k]) for (const p of lightParts(now[k].s, studio)) out.push({ ms: start - 50, ...p });
  const half = tl.steps.find(s => s.move && s.at < from - .001 && s.at + s.dur > from + .001), left = half && Math.round((half.sp + 1) * (half.at + half.dur - from) / half.dur);      // 동작 한가운데서 시작하면 남은 만큼을 마저 한다
  const mine = [...(left ? cut({ ...half, at: from, sp: left - 1, dur: half.at + half.dur - from, from: poseAt(tl, from) }) : []), ...tl.steps.filter(s => s.move && s.at >= from - .001).flatMap(cut), ...tl.lights.filter(e => e.t >= from - .001).flatMap(e => lightParts(e.s, studio).map(p => ({ ms: e.t * 1000, ...p })))].sort((a, b) => a.ms - b.ms);
  out.push(...mine); if (tail) { const end = Math.max(start, Math.min(LONGEST * 1000, Math.max(tl.dur, tl.moveEnd) * 1000) + 100); out.push({ ms: end, pose: new Array(12).fill(0), sp: 20, delay: 20 }, { ms: end, sub: 1, data: [0, 0, 0, 0] }, { ms: end, sub: 6, data: [] }); }
  if (out.length > MAXSEQ) throw new Error('이 곡은 동작이 너무 많아 실시간으로 보낼 수 없어요'); if (mine.some(x => x.ms > LONGEST * 1000) || tl.moveEnd > LONGEST) throw new Error('진짜 로봇과 함께하는 곡은 코드가 4분 20초까지예요. 곡을 둘로 나눠 주세요.'); return out;
}
