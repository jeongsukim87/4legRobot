/* 마이크로비트마다 다른 고유번호(USB serial) → 마지막으로 넣은 로봇 번호. 이 브라우저에만 적는다.
   안에 든 프로그램이 번호를 말해 주면 그것을 먼저 믿고, 다른 프로그램으로 덮였을 때 이 기록을 본다. */
const KEY = 'bigshow.chips', all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const chipOf = serial => all()[serial] || null;
/** v = { no, team } 로봇 · { ctrl: true } 컨트롤러 */
export const keepChip = (serial, v) => { if (serial) try { localStorage.setItem(KEY, JSON.stringify({ ...all(), [serial]: { ...v, at: Date.now() } })); } catch { /* 자리가 없으면 적지 않는다 */ } };
export const allChips = all;
/** 파일에서 불러온 기록을 보탠다. 이 브라우저의 기록이 더 새것이면 그대로 둔다 */
export function addChips(more) {
  const now = all(); for (const [s, v] of Object.entries(more || {}).slice(0, 500)) if (/^\w{8,64}$/.test(s) && v && +v.at > (+now[s]?.at || 0)) now[s] = v.ctrl ? { ctrl: true, at: +v.at } : { no: +v.no || 0, team: +v.team || 0, at: +v.at };
  try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* 자리가 없으면 적지 않는다 */ }
}
/** 같은 번호를 넣어 둔 다른 마이크로비트가 있는가 */
export const twinOf = (serial, no, team) => Object.entries(all()).some(([s, v]) => s !== serial && v.no === no && v.team === team);
