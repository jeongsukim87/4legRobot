/* 곡 가져오기: 스튜디오의 예제 곡 · 갤러리(모두/우리 반/우리 학교/내 공연 보관함) → 빅 공연 곡. 갤러리는 읽기만 한다. */
import { timeline } from './timeline.js'; import { pack } from './music.js';
const WORLD = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ6C7HcLRfK1vi_11IUKEJywVTHTf4SQTjiNJGZhLZgkd0LzsXyuHNd0Px-jOnATLR9rQIEdgl-im5y/pub?gid=2121750750&single=true&output=csv';
const home = D => D.every(v => Math.abs(v) < .05);

/** 긴 코드 하나 → 구간 여러 개. 기본 자세로 돌아온 자리에서만 자르므로 움직임은 그대로다. [{ code, at(초) }] */
export function split(code, tempo, M, every = 12) {
  const L = code.replace(/\r\n?/g, '\n').split('\n'); while (L.length && /^\s*(\/\/.*)?$/.test(L[0])) L.shift();      // 맨 앞 안내 글은 뺀다
  const src = L.join('\n'), tl = timeline({ tempo, sections: [{ code: src, start: 0 }] }, M), first = new Map(); for (const s of tl.steps) if (!first.has(s.ln)) first.set(s.ln, s);
  const cuts = [{ line: 0, at: 0 }]; let depth = 0, open = 0, from = null;
  L.forEach((l, i) => { const t = l.replace(/(["'`])(?:\\.|(?!\1).)*\1|\/\/.*$/g, ''); if (!depth && t.trim()) from = i; const was = depth; for (const c of t) depth += c === '{' ? 1 : c === '}' ? -1 : 0; if (!was) open = from ?? i; if (depth) return;
    const step = [...Array(i - open + 1)].map((_, k) => first.get(open + k)).filter(Boolean).sort((a, b) => a.at - b.at)[0]; if (!step || !home(step.from) || step.at - cuts.at(-1).at < every || tl.dur - step.at < every / 2) return;
    let at = open; while (at > cuts.at(-1).line + 1 && !first.has(at - 1) && !/[{}]/.test(L[at - 1])) at--; if (!cuts.some(c => c.line === at)) cuts.push({ line: at, at: step.at }); });      // 바로 앞의 불빛·설명 줄은 다음 구간으로
  return cuts.map((c, i) => ({ at: c.at, code: L.slice(c.line, cuts[i + 1]?.line).join('\n').replace(/\s+$/, '') }));
}
const grouped = code => { try { return globalThis.window?.groupSongExample?.({ n: '', t: code }) || code; } catch { return code; } };      // 블록에서 보기 좋게 동작끼리 묶는다

let songsP; const loadSongs = () => window.StudioSongs ? null : songsP ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/studio/songs.js'; s.onload = ok; s.onerror = () => { songsP = null; no(new Error('곡 묶음을 읽지 못했어요. 새로 고침해 주세요.')); }; document.head.append(s); });      // 230KB — 열 때만 읽는다
export const examples = async () => (await loadSongs(), window.StudioSongs.SONGS.map((s, i) => ({ i, no: +/^\d+/.exec(s.n)?.[0] || 0, title: s.n.replace(/^\d+\.\s*/, ''), tempo: +/delay\s*(20|25)/.exec(s.t.slice(0, 900))?.[1] || 25, code: s.t })));
/** 예제 곡 하나 → 곡. 유튜브 음악과 선생님이 귀로 맞춘 시차까지 함께 */
export function exampleSong(x, M, { SONG_YT, SONG_LEAD, SONG_END, MEDLEY_TIMING } = window.StudioSongs) {
  const parts = split(x.code, x.tempo, M), total = timeline({ tempo: x.tempo, sections: [{ code: x.code, start: 0 }] }, M).dur, slow = 1 + (SONG_END[x.no] || 0) / total;
  const when = t => { if (x.no !== 8) return t * slow; const i = MEDLEY_TIMING.findIndex(p => p[1] >= t); if (i <= 0) return i ? t : 0; const [a, b] = [MEDLEY_TIMING[i - 1], MEDLEY_TIMING[i]]; return a[0] + (b[0] - a[0]) * (b[1] > a[1] ? (t - a[1]) / (b[1] - a[1]) : 0); };
  const cut = v => Math.round(v * 1000) / 1000, sections = parts.map((p, i) => ({ name: `구간 ${i + 1}`, start: cut(when(p.at)), end: cut(when(parts[i + 1]?.at ?? total)), off: 0, code: grouped(p.code) })), delay = -(SONG_LEAD[x.no] || 0), id = SONG_YT[x.no];
  return { title: x.title.slice(0, 40), tempo: x.tempo, audioName: id ? pack({ kind: 'yt', id, start: 0, end: Math.ceil(when(total) + Math.max(0, delay) + 1), delay, name: x.title }) : '', sections, updated: 0 };
}

/* ---- 갤러리 ---- */
const csv = text => { const rows = []; let row = [], f = '', q = false; for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '"') { if (q && text[i + 1] === '"') { f += '"'; i++; } else q = !q; } else if (!q && c === ',') { row.push(f); f = ''; } else if (!q && (c === '\n' || c === '\r')) { if (c === '\r' && text[i + 1] === '\n') i++; rows.push([...row, f]); row = []; f = ''; } else f += c; } rows.push([...row, f]); return rows.slice(1).map(([name, cat, nick, code]) => ({ name, cat, nick, code })); };
const fetchText = async (url, how) => { let r; try { r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20000) }); } catch { throw new Error('갤러리에 닿지 못했어요. 인터넷 연결을 확인해 주세요.'); } if (!r.ok) throw new Error('갤러리를 읽지 못했어요. 잠시 뒤 다시 해 주세요.'); return r[how](); };
// 방 밖(undefined)에서만 브라우저의 연결을 써요. 방 정보가 없으면(null) 기다려요.
let own; export const useRoom = r => { own = r; };
const room = () => { if (own !== undefined) return own; try { const r = JSON.parse(localStorage.getItem('robot_gallery')), u = new URL(r.url); return u.origin === 'https://script.google.com' && r.ban && r.key ? r : null; } catch { return null; } };
export const galleryKey = () => {
  const r = room();
  return r && !r.localOnly ? JSON.stringify([r.url, r.ban, r.key]) : null;
};
export const hasRoom = () => { const r = room(); return !!r && !r.localOnly; };
/** where: world 모두 · class 우리 반 · school 우리 학교 · mine 내 공연 보관함 → 공연만 [{ name, nick, show }] */
export async function gallery(where) {
  let rows;
  if (where === 'mine') { try { rows = JSON.parse(localStorage.getItem('studio_show_gallery_v1')); if (!Array.isArray(rows)) return []; } catch { rows = []; } }
  else if (where === 'world') rows = csv(await fetchText(WORLD, 'text'));
  else { const r = room(); if (!r || r.localOnly) return []; const u = new URL(r.url); for (const [k, v] of Object.entries({ act: 'list', ban: r.ban, key: r.key, ...(where === 'school' ? { scope: 'school' } : {}) })) u.searchParams.set(k, v); const d = await fetchText(u, 'json').catch(() => null); if (!d?.ok || !Array.isArray(d.items)) throw new Error('반 갤러리를 읽지 못했어요. 스튜디오에서 갤러리가 열리는지 먼저 봐 주세요.'); rows = d.items; }
  return rows.filter(r => r && typeof r.code === 'string' && r.code.trim()).map(r => { const name = String(r.name || '이름 없는 작품').slice(0, 40), nick = String(r.nick || '').slice(0, 20), show = unpack(r.code, name); return show && { name, nick, show }; }).filter(Boolean);
}
/** 갤러리의 공연 작품(음악 + 구간들) → 곡. 영상 번호가 없으면 노래 없는 공연 */
export function unpack(code, name) {
  if (!code.startsWith('{"format":"show1",')) return null;
  try {
    const { id, start, end, delay, sections, tempo } = JSON.parse(code), n = Number.isFinite; if (id && !/^[\w-]{11}$/.test(id) || !n(start) || !n(end) || start < 0 || end - start < 1 || end - start > 180.01 || !n(delay) || Math.abs(delay) > 2000 || !Array.isArray(sections) || !sections.length || sections.length > 80) return null; let from = 0;
    const list = sections.map(([to, off, text], i) => { if (!n(to) || to <= from || typeof text !== 'string') throw 0; const s = { name: '구간 ' + (i + 1), start: from, end: to, off: n(off) ? off : 0, code: text }; from = to; return s; });
    return { title: name.slice(0, 40), tempo: tempo === 25 ? 25 : 20, audioName: id ? pack({ kind: 'yt', id, start, end, delay: delay / 1000, name }) : '', sections: list, updated: 0 };
  } catch { return null; }
}
