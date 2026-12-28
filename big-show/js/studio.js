/* 로봇 스튜디오 ↔ 빅 공연: 스튜디오가 저장한 곡·보정값을 그대로 읽는다. 스튜디오 쪽 자료는 읽기만 하고 고치지 않는다. */
import { okCal } from './generate.js'; import { pack } from './music.js';

const text = v => typeof v === 'string' ? v : '';
/** 스튜디오 공연(state) → 빅 공연 곡 */
export function songFromState(st, updated, audio) {
  if (!st || !Array.isArray(st.secs)) return null;
  const num = v => Number.isFinite(+v) ? +v : 0, title = text(st.name) || text(st.songName).replace(/\.[^.]+$/, '');
  let sections = st.secs.filter(s => s && typeof s === 'object').map(s => ({ name: text(s.name).slice(0, 40), start: num(s.start), end: num(s.end), off: num(s.off), code: text(s.code) }));
  if (!sections.some(s => s.code.trim())) { if (!text(st.looseCode).trim()) return null; sections = [{ name: '전체', start: 0, end: 0, off: 0, code: st.looseCode }]; }
  sections.sort((a, b) => a.start - b.start);
  const yt = st.youtube, delay = num(st.delayMs) / 1000, music = yt && /^[\w-]{11}$/.test(yt.id) && num(yt.end) > num(yt.start) ? { kind: 'yt', id: yt.id, start: num(yt.start), end: num(yt.end), delay, name: text(yt.title) || title } : text(st.songName) ? { kind: 'file', name: st.songName, delay } : null;
  const saved = +(st.tempo ?? st.servoDelay), tempo = [20, 25].includes(saved) ? saved : +(/delay\s*(20|25)\s*ms/i.exec(st.secs.map(s => s?.code).concat(st.looseCode).join('\n'))?.[1] || 20);
  const song = { title: (title || '이름 없는 곡').slice(0, 40), tempo, audioName: pack(music), sections, updated: updated || 0 };
  if (music?.kind === 'file') {
    const key = st.audioKey || st.songName;
    song.studioAudio = { key, edit: st.musicEdit, cut: st.audioCut, value: Array.isArray(audio) ? audio.find(a => a.key === key)?.value : audio };
  }
  return song;
}
/** 붙여 넣은 코드 → 곡 */
export function songFromCode(code, title) {
  const tempo = /delay\s*=?\s*(20|25)\b/i.exec(code)?.[1];
  return { title: (title || '붙여 넣은 곡').slice(0, 40), tempo: +tempo === 25 ? 25 : 20, audioName: '', sections: [{ name: '전체', start: 0, end: 0, off: 0, code }], updated: 0 };
}
export function calsFrom(saved) {
  return Object.entries(saved || {}).filter(([, v]) => v && okCal(v.cal)).map(([name, v]) => ({ name: name.slice(0, 30), cal: v.cal.map(x => Math.round(+x)), updated: +v.saved || 0 }));
}
const json = t => { try { return JSON.parse(t); } catch { return null; } };
const fromLs = ls => { const cals = calsFrom(json(ls?.robot_cal_saved)), w = json(ls?.robot_cal_working); if (w && okCal(w.cal) && !cals.some(c => c.name === w.name)) cals.push({ name: w.name || '지금 맞추던 로봇', cal: w.cal.map(x => Math.round(+x)), updated: 0 }); return cals; };
const fromProjects = (rows, audio) => (rows || []).map(r => r?.value ?? r).map(p => songFromState(p?.state, p?.updated, audio)).filter(Boolean);

/** 스튜디오에서 받은 파일 하나 → { songs, cals }.  .공연.json · 내작업.json · 로봇_보정값.json · 코드 .txt */
export function readFile(name, body) {
  const d = json(body);
  if (!d || typeof d !== 'object') { if (/\bWork\s*\(/.test(body)) return { songs: [songFromCode(body, name.replace(/\.[^.]+$/, ''))], cals: [] }; throw new Error('스튜디오에서 저장한 파일이 아니에요: ' + name); }
  if (d.format === 'robot-show') { const s = songFromState(d.state, 0, d.audio && { __blob: true, type: d.audioType, data: d.audio }); if (!s) throw new Error('이 공연 파일에는 코드가 없어요: ' + name); return { songs: [s], cals: [] }; }
  if (d.format === '4leg-work') return { songs: fromProjects(d.idb?.projects, d.idb?.audio), cals: fromLs(d.ls) };
  if (d.kind === 'robot-cal') { const cals = calsFrom(d.saved), w = d.working; if (w && okCal(w.cal) && !cals.some(c => c.name === w.name)) cals.push({ name: w.name || '지금 맞추던 로봇', cal: w.cal.map(x => Math.round(+x)), updated: 0 }); return { songs: [], cals }; }
  throw new Error('스튜디오에서 저장한 파일이 아니에요: ' + name);
}

const openDb = name => new Promise((ok, no) => { const q = indexedDB.open(name); q.onupgradeneeded = () => q.transaction.abort(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const ask = (db, store, fn, none) => new Promise((ok, no) => { if (!db.objectStoreNames.contains(store)) return ok(none); const q = fn(db.transaction(store, 'readonly').objectStore(store)); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
export const all = (db, store) => ask(db, store, s => s.getAll(), []), getOne = (db, store, key) => ask(db, store, s => s.get(key), undefined);
/** 스튜디오의 저장소를 하나씩 열어 fn(db, 'library' 저장한 작업들 | 'show' 열어 둔 작업) 을 부른다. 읽기만 한다 */
export async function eachStudioDb(fn) {
  for (const { name: n } of await indexedDB.databases?.() || []) { if (!n || !(n === 'robot_work_library' || n === 'robot_show' || n.startsWith('robot_show_workspace_'))) continue;
    let db; try { db = await openDb(n); } catch { continue; } try { await fn(db, n === 'robot_work_library' ? 'library' : 'show'); } finally { db.close(); } }
}
/** 이 컴퓨터·이 브라우저의 스튜디오에 있는 곡과 보정값 (빅 공연이 스튜디오와 같은 주소에 있을 때만 보인다) */
export async function readHere() {
  const songs = [], cals = [];
  await eachStudioDb(async (db, kind) => {
    if (kind === 'library') for (const w of await all(db, 'works')) { songs.push(...fromProjects(w.idb?.projects, w.idb?.audio).map(s => ({ ...s, from: w.name || '저장한 작업' }))); cals.push(...fromLs(w.ls)); }
    else songs.push(...(await all(db, 'projects')).map(p => songFromState(p?.state, p?.updated, { db: db.name })).filter(Boolean).map(s => ({ ...s, from: '열어 둔 스튜디오' })));
  });
  try { cals.push(...fromLs(Object.fromEntries(['robot_cal_saved', 'robot_cal_working'].map(k => [k, localStorage.getItem(k)])))); } catch { /* 저장소가 막힌 브라우저 */ }
  const newest = (list, key) => [...list.sort((a, b) => a.updated - b.updated).reduce((m, x) => m.set(key(x), x), new Map()).values()].reverse();
  return { songs: newest(songs, s => JSON.stringify([s.title, s.tempo, s.audioName, s.sections, s.studioAudio?.key, s.studioAudio?.edit?.parts, s.studioAudio?.cut])), cals: newest(cals, c => c.name) };
}
