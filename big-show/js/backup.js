/* 공연 파일(.빅공연.json): 곡·음원·공연 순서·로봇·설정을 파일 하나에 담고, 다시 불러온다.
   학생 별명과 누가 맡았는지는 담지 않는다. 불러올 때는 지금 있는 곡을 지우지 않는다. */
import * as music from './music.js'; import { okCal } from './generate.js'; import { MOST as BOTS } from './signal.js';

const FORMAT = 'big-show', VERSION = 1, LIMIT = 250 * 1048576, MOST = 500, CODE = 300000;      // MOST = 한 곡의 구간 수
const text = (v, n) => String(v ?? '').slice(0, n), num = v => Number.isFinite(+v) ? +v : 0, clamp = (v, a, b) => Math.max(a, Math.min(b, num(v)));
const RESTS = ['3', '5', '10', '20', 'hand'];
const sectionsOf = (list, limit) => (Array.isArray(list) ? list : []).filter(s => s && typeof s === 'object').map(s => ({ name: text(s.name, 40), start: num(s.start), end: num(s.end), off: num(s.off), code: text(s.code, limit) }));
/* 이름은 서버와 똑같이 다듬어야 같은 곡을 알아본다 */
const name = (v, n) => String(v ?? '').trim().slice(0, n);
const songOf = (s, limit) => ({ title: name(s?.title, 40) || '이름 없는 곡', tempo: +s?.tempo === 25 ? 25 : 20, audioName: music.pack(music.parse(text(s?.audioName, 80))), sections: sectionsOf(s?.sections, limit) });
const same = s => JSON.stringify([name(s.title, 40), s.tempo, s.audioName, sectionsOf(s.sections)]);
const to64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
const from64 = (t, type) => new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))], { type });

/** 음악을 뺀 내용. songs 의 번호 대신 몇 번째 곡인지로 순서를 적는다 */
export function plain({ songs, show, robots, rest, adjust }) {
  const at = new Map(songs.map((s, i) => [s.id, i])), slot = id => at.has(id) ? at.get(id) : null;
  return {
    show: { title: name(show.title, 40), team: num(show.team), rest: String(rest), adjust: num(adjust), slots: show.slots.map(x => ({ a: slot(x.a), b: slot(x.b) })).filter(x => x.a !== null) },
    songs: songs.map(s => songOf(s)),
    robots: robots.map(r => ({ no: r.no, name: name(r.name, 30), role: r.role === 'B' ? 'B' : 'A', cal: r.cal.map(Number) })),
  };
}
/** 저장한 뒤 바뀌었는지 보는 짧은 값 */
export function stamp(now) { let n = 5381; const songs = [...now.songs].sort((a, b) => a.id < b.id ? -1 : 1), robots = [...now.robots].sort((a, b) => a.no - b.no); for (const c of JSON.stringify(plain({ ...now, songs, robots }))) n = (n * 33 ^ c.charCodeAt(0)) >>> 0; return n.toString(36); }

/** 파일 내용 만들기 → { text, missing: 음악을 못 담은 곡 이름, music: 담은 음악 수 } */
export async function make(now, memory = {}, find = music.find) {
  for (const s of now.songs) {
    if (s.sections.length > MOST) throw new Error(`«${s.title}»의 구간이 500개를 넘어요. 곡을 나눠 주세요.`);
    const i = s.sections.findIndex(x => x.code.length > CODE);
    if (i >= 0) throw new Error(`«${s.title}»의 ${i + 1}번째 구간이 30만 자를 넘어요. 구간을 나눠 주세요.`);
  }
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
export function read(body, multiple = false) {
  let d; try { d = JSON.parse(body); } catch { return null; }
  if (d?.format !== FORMAT) return null;
  if (multiple) throw new Error('빅 공연 파일은 하나만 따로 골라 주세요.');
  if (!(d.version <= VERSION)) throw new Error('더 새로운 빅 공연에서 만든 파일이에요. 화면을 새로 고친 뒤 다시 열어 주세요.');
  if (!Array.isArray(d.songs) || !Array.isArray(d.robots) || !Array.isArray(d.show?.slots)) throw new Error('공연 파일이 깨졌어요. 다른 파일을 골라 주세요.');
  const ok = i => Number.isInteger(i) && i >= 0 && i < d.songs.length, nos = new Set();
  if (d.songs.some(s => typeof s?.title !== 'string' || !Array.isArray(s.sections) || s.sections.length > MOST ||
      s.sections.some(x => typeof x?.code !== 'string')) ||
      d.show.slots.length > 12 || d.show.slots.some(x => !ok(x?.a) || (x.b != null && !ok(x.b))))
    throw new Error('공연 파일의 곡이나 순서가 깨졌어요. 다른 파일을 골라요.');
  return {
    savedAt: Date.parse(d.savedAt) || 0, songs: d.songs.map(s => songOf(s, CODE)),
    show: { title: name(d.show.title, 40) || '우리 공연', team: Math.round(clamp(d.show.team, 0, 50)), rest: RESTS.includes(d.show.rest) ? d.show.rest : '5', adjust: Math.round(clamp(d.show.adjust, -400, 400)), slots: d.show.slots.map(x => ({ a: x.a, b: x.b ?? null })) },
    robots: d.robots.filter(r => Number.isInteger(r?.no) && r.no >= 1 && r.no <= BOTS && okCal(r.cal) && !nos.has(r.no) && nos.add(r.no)).map(r => ({ no: r.no, name: name(r.name, 30) || r.no + '번 로봇', role: r.role === 'B' ? 'B' : 'A', cal: r.cal.map(Number) })),
    memory: d.memory && typeof d.memory === 'object' ? d.memory : {},
    music: (Array.isArray(d.music) ? d.music : []).filter(m => /^[0-9a-f]{16}$/.test(m?.key) && typeof m.data === 'string').map(m => ({ key: m.key, name: text(m.name, 60) || '음악', type: /^(audio|video)\/[\w.+-]+$/.test(m.type) ? m.type : 'audio/mpeg', data: m.data })),
  };
}

/** 같은 내용의 곡도 파일에서 한 번씩만 짝짓고, 음악을 저장하기 전에 남은 자리를 확인한다. */
export async function plan(store, file) {
  const have = await store.songs(), ids = [], add = [], names = new Set(have.map(s => s.title)), byText = new Map();
  for (const s of have) {
    const key = same(s);
    if (!byText.has(key)) byText.set(key, []);
    byText.get(key).push(s.id);
  }
  // 수정 시각이 바뀌어도 같은 내용의 두 곡이 A와 B를 맞바꾸지 않게 한다.
  const show = have.length ? await store.show() : { slots: [] };
  file.show.slots.forEach((slot, i) => {
    for (const role of ['a', 'b']) {
      const n = slot[role], id = show.slots[i]?.[role];
      if (n == null || ids[n] || !id) continue;
      const list = byText.get(same(file.songs[n]));
      const at = list?.indexOf(id);
      if (at >= 0) ids[n] = list.splice(at, 1)[0];
    }
  });
  file.songs.forEach((s, i) => {
    if (ids[i]) return;
    const copy = { ...s, title: s.title.slice(0, 33) + ' (불러옴)' };
    const old = byText.get(same(s))?.shift() || byText.get(same(copy))?.shift();
    if (old) ids[i] = old;
    else add.push({ i, song: names.has(s.title) ? copy : s });
  });
  if (add.length && (store.mode === 'set' || store.mode === 'sheet')) {
    const long = add.filter(({ song: s }) => s.sections.length > 80 || JSON.stringify(s.sections).length > 6 * 45000).map(x => `«${x.song.title}»`);
    if (long.length) throw new Error(`곡이 너무 길어서 방에 넣을 수 없어요: ${long.join(', ')}. 한 곡은 구간 80개까지예요. 연습 모드에서 곡을 나눈 뒤 다시 파일로 저장해 주세요. 아직 아무것도 바뀌지 않았어요.`);
    const me = await store.me(), set = store.mode === 'set', limit = set ? 200 : 600;
    if (have.length + add.length > limit) throw new Error(`한 방에는 ${limit}곡까지 넣을 수 있어요. 새 곡 ${add.length}개를 넣을 자리가 모자라요.`);
    if (!set || me.role !== 'teacher') {
      const mine = have.filter(s => set ? s.author === me.nick : s.owner === me.id).length;
      if (mine + add.length > 60) throw new Error(`한 사람은 60곡까지 만들 수 있어요. 새 곡 ${add.length}개 중 ${60 - mine}개만 넣을 수 있어서 불러오지 않았어요.`);
    }
  }
  return { ids, add };
}

/** 불러오기 → { added, robots, broken } */
export async function load(store, file, { robots = true, keep = music.keepFile } = {}, prepared) {
  const { ids, add } = prepared || await plan(store, file), old = new Map((await store.robots()).map(r => [r.no, r])), room = store.roomId;
  const stay = () => { if (store.roomId !== room) throw new Error('방이 바뀌어서 불러오기를 멈췄어요.'); };
  let broken = 0;
  for (const m of file.music) { try { const got = await keep(new File([from64(m.data, m.type)], m.name, { type: m.type })); if (got.key !== m.key) broken++; } catch { broken++; } }
  stay();
  if (add.length) (await store.addSongs(add.map(x => x.song))).forEach((id, k) => { ids[add[k].i] = id; });
  stay();
  const now = await store.show();
  await store.saveShow({ ...now, title: file.show.title, team: robots ? file.show.team : now.team, slots: file.show.slots.map(x => ({ a: ids[x.a], b: x.b === null ? '' : ids[x.b] })) }); await store.flush?.();
  stay();
  if (robots && file.robots.length) await store.saveRobots(file.robots.map(r => { const was = old.get(r.no); return { ...r, ...(was && { id: was.id, updated: was.updated }) }; }));
  return { added: add.length, robots: robots ? file.robots.length : 0, broken };
}

/** 음악 파일이 파일에도 이 컴퓨터에도 없는 곡 이름 */
export async function noMusic(songs, has = music.hasFile, remote = () => false) {
  const out = [];
  for (const s of songs) { const m = music.parse(s.audioName); if (m?.kind === 'file' && !remote(m.key) && !await has(m)) out.push(s.title); }
  return out;
}

/** 저장소는 수정 시각순으로 곡을 주므로 파일 순서로 되돌려 비교한다. */
export function matches(now, file, ids) {
  const byId = new Map(now.songs.map(s => [s.id, s]));
  if (now.songs.length !== file.songs.length || !ids.every(id => byId.has(id))) return false;
  const actual = plain({ ...now, songs: ids.map(id => byId.get(id)) });
  return JSON.stringify(actual) === JSON.stringify({ show: file.show, songs: file.songs, robots: file.robots });
}
