/* 음악: 유튜브 구간 또는 이 컴퓨터의 파일. 곡에는 «무엇을 트는지» 만 적힌다(audioName).
   파일은 이 브라우저에 두고, 구글 시트로 쓸 때는 선생님 드라이브에도 둔다(app.js 의 syncMusic). 번호(key) = 내용으로 만든 값의 앞 16글자. */
import { eachStudioDb, all, getOne } from './studio.js';
const kept = new Map(), script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const isAudio = b => b instanceof Blob && b.size > 1000;

/** 곡에 적힌 글(80자 안) ↔ 음원.  yt|영상|시작|끝|시차ms|제목  ·  file|시차ms|#번호|파일 이름  ·  (예전) file|시차ms|파일 이름, 파일 이름만 */
export function parse(text) {
  const s = String(text || ''); let m = /^yt\|([\w-]{11})\|([\d.]+)\|([\d.]+)\|(-?\d+)\|(.*)$/.exec(s); if (m && +m[3] > +m[2]) return { kind: 'yt', id: m[1], start: +m[2], end: +m[3], delay: m[4] / 1000, name: m[5] || '유튜브 음악' };
  m = /^file\|(-?\d+)\|(?:#([0-9a-f]{16}|\?)\|)?(.+)$/.exec(s); if (m) return { kind: 'file', delay: m[1] / 1000, name: m[3], ...(m[2] === '?' ? { unlinked: true } : m[2] ? { key: m[2] } : {}) }; return s && !s.startsWith('yt|') ? { kind: 'file', delay: null, name: s } : null;
}
const ms = v => Math.max(-9999, Math.min(9999, Math.round((v || 0) * 1000)));
export const pack = m => !m ? '' : (m.kind === 'yt' ? `yt|${m.id}|${+(+m.start).toFixed(2)}|${+(+m.end).toFixed(2)}|${ms(m.delay)}|${m.name || ''}` : `file|${ms(m.delay)}|${m.key ? `#${m.key}|` : m.unlinked ? '#?|' : ''}${m.name}`).slice(0, 80);

/* ---- 내 파일을 이 브라우저에 두기 ---- */
let dbP; const db = () => dbP ??= new Promise((ok, no) => { const q = indexedDB.open('bigshow_audio', 1); q.onupgradeneeded = () => q.result.createObjectStore('files', { keyPath: 'name' }); q.onsuccess = () => ok(q.result); q.onerror = () => { dbP = null; no(q.error); }; });
/* 쓰기는 끝까지 들어가야 끝난 것이다 — 자리가 모자라면 q 가 된 뒤에도 취소(abort)될 수 있다 */
const file = async (mode, fn) => { const t = (await db()).transaction('files', mode); return new Promise((ok, no) => { const q = fn(t.objectStore('files')); q.onsuccess = () => { if (mode === 'readonly') ok(q.result); }; q.onerror = () => no(q.error); t.oncomplete = () => ok(q.result); t.onabort = () => no(t.error || new Error('저장하지 못했어요')); }); };
const cut = name => String(name).slice(0, 60), idOf = m => m.unlinked ? null : m.key ? '#' + m.key : cut(m.name);
export const sha = async blob => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
/** 드라이브에서 받는 길 (app.js 가 채운다). has(번호) · get(번호) → Blob */
export const remote = { has: () => false, get: async () => null, full: () => {} }; const coming = new Map();
/** 고른 파일을 기억한다 → 곡에 적을 음원 */
export async function keepFile(f, delay = 0) { const m = { kind: 'file', name: cut(f.name), key: (await sha(f)).slice(0, 16), delay }; await store(idOf(m), f); return m; }
const store = async (id, blob) => { await file('readwrite', s => s.put({ name: id, blob, at: Date.now() })).catch(e => { console.error(e); remote.full(); }); return kept.get(id) || hold(id, blob, 0); };
export const hasFile = async m => !m.unlinked && (kept.has(idOf(m)) || !!await file('readonly', s => s.getKey(idOf(m))).catch(() => null));
const hold = (name, blob, delay) => { const v = { url: URL.createObjectURL(blob), blob, delay }; kept.set(name, v); return v; };

async function edited(blob, edit) {
  if (!edit?.parts) return blob;
  if (!window.ShowCut) await script('vendor/studio/music_cut.js');
  return window.ShowCut.rebuild(blob, edit);
}
/** 고른 공연의 음악만 빅 공연에 저장해요. #?는 파일을 다시 골라야 해요. */
async function prepareStudio(song) {
  const { key, edit, cut, value } = song.studioAudio, m = parse(song.audioName);
  let blob = value; song.audioName = pack({ ...m, unlinked: true }); if (cut) return;
  try {
    if (value?.__blob) blob = new Blob([Uint8Array.from(atob(value.data), c => c.charCodeAt(0))], { type: value.type || '' });
    if (!blob?.size) blob = (await studioFile(m, key, value?.db))?.blob;
    if (!blob?.size) return;
    const play = await edited(blob, edit);
    song.audioName = pack(await keepFile(new File([play], m.name, { type: play.type }), m.delay));
  } catch (e) { console.warn('음악은 빼고 곡만 가져와요', e); }
}

/** 곡의 음악 → { kind, name, delay(로봇 시차, 초), url·blob | id·start·end } · 파일이 이 컴퓨터에 없으면 { …, missing:true } · 정하지 않았으면 null */
export async function find(song) {
  if (song?.studioAudio) { await prepareStudio(song); delete song.studioAudio; }
  const m = parse(song?.audioName); if (!m || m.kind === 'yt') return m; const name = idOf(m), use = v => ({ ...v, ...m, delay: m.delay ?? v.delay ?? 0 });
  if (m.unlinked) return { ...m, missing: true };
  if (kept.has(name)) return use(kept.get(name)); const mine = await file('readonly', s => s.get(name)).catch(() => null); if (mine) return use(hold(name, mine.blob, 0));
  if (m.key) {      // 이 컴퓨터에 없으면 드라이브에서 한 번만 받아 둔다
    if (!remote.has(m.key)) return { ...m, missing: true };
    if (!coming.has(m.key)) coming.set(m.key, (async () => { const b = await remote.get(m.key); if ((await sha(b)).slice(0, 16) !== m.key) throw new Error('음악을 받다가 깨졌어요. 다시 해 주세요'); return store(name, b); })().finally(() => coming.delete(m.key)));
    try { return use(await coming.get(m.key)); } catch (e) { return { ...m, missing: true, why: e.message }; }
  }
  const hit = await studioFile(m);
  if (hit) { try { hit.blob = await edited(hit.blob, hit.edit); } catch { return { ...m, missing: true }; } }
  return hit ? use(hold(name, hit.blob, hit.delay)) : { ...m, delay: m.delay || 0, missing: true };
}
// 원곡 번호가 없던 때의 자료는 이름이 같아도 내용이 다르면 다시 골라요.
async function studioFile(m, wanted, dbName) {
  let hit = null, ambiguous = false;
  await eachStudioDb(async (d, kind) => {
    if (dbName && dbName !== d.name) return;
    const look = async (projects, take) => {
      const states = wanted ? [{ songName: m.name, audioKey: wanted }] : projects.map(p => (p?.value ?? p)?.state);
      for (const st of states) {
        if (ambiguous || st?.songName !== m.name || st.audioCut) continue;
        const key = st.audioKey || m.name, blob = await take(key); if (!isAudio(blob)) continue;
        const edit = st.musicEdit;
        if (hit && (hit.key !== key || JSON.stringify(hit.edit?.parts) !== JSON.stringify(edit?.parts) ||
          key === m.name && hit.blob !== blob && await sha(hit.blob) !== await sha(blob))) ambiguous = true;
        else hit = { key, blob, edit, delay: (+st.delayMs || 0) / 1000 };
      }
    };
    if (kind === 'library') for (const w of await all(d, 'works')) await look(w.idb?.projects || [], k => w.idb?.audio?.find(a => a.key === k)?.value);
    else await look(wanted ? [] : await all(d, 'projects'), k => getOne(d, 'audio', k));
  });
  return ambiguous ? null : hit;
}
/** 이 컴퓨터에 있는 음악 파일의 길이(초). 아직 재 보지 않았으면 0 */
const spans = new Map(); export const span = m => m?.kind === 'file' && spans.get(idOf(m)) || 0;
export async function readSpan(song) {
  const m = parse(song?.audioName); if (m?.kind !== 'file' || spans.has(idOf(m))) return; const got = await find(song); if (!got?.url) return;
  spans.set(idOf(m), await new Promise(ok => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => ok(isFinite(a.duration) ? a.duration : 0); a.onerror = () => ok(0); a.src = got.url; }));
}
/** 소리 모양 (1초에 100칸) */
export async function peaks(m) {
  if (m.peaks) return m.peaks; const b = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await m.blob.arrayBuffer()), d = b.getChannelData(0), n = Math.ceil(b.duration * 100), step = b.sampleRate / 100, out = new Float32Array(n); let top = .01;
  for (let i = 0; i < n; i++) { let v = 0; for (let j = Math.floor(i * step), e = Math.min(d.length, j + step); j < e; j += 4) v = Math.max(v, Math.abs(d[j])); out[i] = v; top = Math.max(top, v); }
  const saved = kept.get(idOf(m)); m.peaks = out.map(v => v / top); if (saved) saved.peaks = m.peaks; return m.peaks;
}
