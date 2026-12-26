/* 공연 파일(.빅공연.json): 곡·음원·공연 순서·로봇·설정을 파일 하나에 담고, 다시 불러온다.
   학생 별명과 누가 맡았는지는 담지 않는다. 불러올 때는 지금 있는 곡을 지우지 않는다. */
import * as music from './music.js'; import { okCal } from './generate.js';

const FORMAT = 'big-show', VERSION = 1, LIMIT = 250 * 1048576;
const text = (v, n) => String(v ?? '').slice(0, n), num = v => Number.isFinite(+v) ? +v : 0, clamp = (v, a, b) => Math.max(a, Math.min(b, num(v)));
const RESTS = ['3', '5', '10', '20', 'hand'];
const sectionsOf = list => (Array.isArray(list) ? list : []).filter(s => s && typeof s === 'object').slice(0, 80).map(s => ({ name: text(s.name, 40), start: num(s.start), end: num(s.end), off: num(s.off), code: text(s.code, 300000) }));
const songOf = s => ({ title: text(s?.title, 40) || '이름 없는 곡', tempo: +s?.tempo === 25 ? 25 : 20, audioName: music.pack(music.parse(text(s?.audioName, 80))), sections: sectionsOf(s?.sections) });
const same = s => JSON.stringify([s.title, s.tempo, s.audioName, sectionsOf(s.sections)]);
const to64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
const from64 = (t, type) => new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))], { type });

/** 음악을 뺀 내용. songs 의 번호 대신 몇 번째 곡인지로 순서를 적는다 */
export function plain({ songs, show, robots, rest, adjust }) {
  const at = new Map(songs.map((s, i) => [s.id, i])), slot = id => at.has(id) ? at.get(id) : null;
  return {
    show: { title: text(show.title, 40), team: num(show.team), rest: String(rest), adjust: num(adjust), slots: show.slots.map(x => ({ a: slot(x.a), b: slot(x.b) })).filter(x => x.a !== null) },
    songs: songs.map(songOf),
    robots: robots.map(r => ({ no: r.no, name: r.name, role: r.role === 'B' ? 'B' : 'A', cal: r.cal.map(Number) })),
  };
}
/** 저장한 뒤 바뀌었는지 보는 짧은 값 */
export function stamp(now) { let n = 5381; const songs = [...now.songs].sort((a, b) => a.id < b.id ? -1 : 1), robots = [...now.robots].sort((a, b) => a.no - b.no); for (const c of JSON.stringify(plain({ ...now, songs, robots }))) n = (n * 33 ^ c.charCodeAt(0)) >>> 0; return n.toString(36); }

/** 파일 내용 만들기 → { text, missing: 음악을 못 담은 곡 이름, music: 담은 음악 수 } */
export async function make(now, memory = {}, find = music.find) {
  const data = plain(now), files = new Map(), missing = []; let size = 0;
  for (const [i, s] of now.songs.entries()) {
    const m = music.parse(s.audioName); if (m?.kind !== 'file') continue;
    const got = await find(s); if (!got?.blob) { missing.push(s.title); continue; }
    const key = (await music.sha(got.blob)).slice(0, 16); data.songs[i].audioName = music.pack({ ...m, key, delay: got.delay ?? m.delay ?? 0 });
    if (files.has(key)) continue;
    if ((size += got.blob.size) > LIMIT) throw new Error('음악 파일이 모두 250MB를 넘어 파일 하나에 담지 못해요. 안 쓰는 곡의 음원을 빼 주세요.');
    files.set(key, { key, name: m.name, type: got.blob.type, data: await to64(got.blob) });
  }
  return { text: JSON.stringify({ format: FORMAT, version: VERSION, savedAt: new Date().toISOString(), ...data, memory, music: [...files.values()] }), missing, music: files.size };
}

/** 이 글이 빅 공연 파일이면 내용을, 아니면 null 을 준다 */
export function read(body) {
  let d; try { d = JSON.parse(body); } catch { return null; }
  if (d?.format !== FORMAT) return null;
  if (!(d.version <= VERSION)) throw new Error('더 새로운 빅 공연에서 만든 파일이에요. 화면을 새로 고친 뒤 다시 열어 주세요.');
  if (!Array.isArray(d.songs) || !Array.isArray(d.robots) || !Array.isArray(d.show?.slots)) throw new Error('공연 파일이 깨졌어요. 다른 파일을 골라 주세요.');
  const songs = d.songs.slice(0, 200).map(songOf), ok = i => Number.isInteger(i) && i >= 0 && i < songs.length, nos = new Set();
  return {
    savedAt: Date.parse(d.savedAt) || 0, songs,
    show: { title: text(d.show.title, 40) || '우리 공연', team: Math.round(clamp(d.show.team, 0, 50)), rest: RESTS.includes(d.show.rest) ? d.show.rest : '5', adjust: Math.round(clamp(d.show.adjust, -400, 400)), slots: d.show.slots.filter(x => ok(x?.a)).slice(0, 12).map(x => ({ a: x.a, b: ok(x.b) ? x.b : null })) },
    robots: d.robots.filter(r => Number.isInteger(r?.no) && r.no >= 1 && r.no <= 10 && okCal(r.cal) && !nos.has(r.no) && nos.add(r.no)).map(r => ({ no: r.no, name: text(r.name, 30) || r.no + '번 로봇', role: r.role === 'B' ? 'B' : 'A', cal: r.cal.map(Number) })),
    memory: d.memory && typeof d.memory === 'object' ? d.memory : {},
    music: (Array.isArray(d.music) ? d.music : []).filter(m => /^[0-9a-f]{16}$/.test(m?.key) && typeof m.data === 'string').map(m => ({ key: m.key, name: text(m.name, 60) || '음악', type: /^(audio|video)\/[\w.+-]+$/.test(m.type) ? m.type : 'audio/mpeg', data: m.data })),
  };
}

/** 불러오기. 똑같은 곡은 다시 넣지 않고, 이름만 같은 곡은 «(불러옴)»을 붙여 따로 넣는다 → { added, robots, broken } */
export async function load(store, file, { robots = true, keep = music.keepFile } = {}) {
  let broken = 0;
  for (const m of file.music) { try { const got = await keep(new File([from64(m.data, m.type)], m.name, { type: m.type })); if (got.key !== m.key) broken++; } catch { broken++; } }
  const have = await store.songs(), ids = [], add = [], names = new Set(have.map(s => s.title)), byText = new Map(have.map(s => [same(s), s.id]));
  file.songs.forEach((s, i) => { const copy = { ...s, title: s.title.slice(0, 33) + ' (불러옴)' }, old = byText.get(same(s)) || byText.get(same(copy)); if (old) { ids[i] = old; return; } add.push({ i, song: names.has(s.title) ? copy : s }); });
  if (add.length) (await store.addSongs(add.map(x => x.song))).forEach((id, k) => { ids[add[k].i] = id; });
  const now = await store.show();
  await store.saveShow({ ...now, title: file.show.title, team: robots ? file.show.team : now.team, slots: file.show.slots.map(x => ({ a: ids[x.a], b: x.b === null ? '' : ids[x.b] })) }); await store.flush?.();
  if (robots && file.robots.length) { const old = new Map((await store.robots()).map(r => [r.no, r.id])); await store.saveRobots(file.robots.map(r => ({ ...r, id: old.get(r.no) }))); }
  return { added: add.length, robots: robots ? file.robots.length : 0, broken };
}
