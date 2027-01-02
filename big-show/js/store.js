/* 곡·로봇·공연·학생 계정을 담는 곳. 화면은 이 파일의 함수만 부른다.
   · SheetStore — 구글 시트 서버(server/Code.gs). 여러 컴퓨터가 함께 쓴다. 권한은 서버가 확인한다.
   · LocalStore — 연습 모드. 이 브라우저 안에만 저장한다. 서버 주소가 없거나 주소 끝에 ?practice=1 을 붙였을 때.
   두 가지는 같은 이름의 함수를 가진다. */
import { MOST } from './signal.js';
const KEY = 'bigshow.v1', ME = 'bigshow.me', TICKET = 'bigshow.ticket';
const uid = () => crypto.randomUUID().slice(0, 13);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
/* 음악 조각 ↔ 글자 (한 번에 3MB — server/Code.gs 의 CHUNK 와 같다) */
const CHUNK = 3 * 1048576, MAXMUSIC = 20 * 1048576;
const to64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const from64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function digest(pin, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256)); }
/* 로그인 표를 두는 곳: 보통은 탭을 닫으면 사라지고, «로그인 유지»를 켰으면 이 브라우저에 남는다 */
const ticket = {
  held: '',      // 브라우저가 저장을 막으면 이 창에서만 쓴다
  read(where) { try { return globalThis[where].getItem(TICKET) || ''; } catch { return ''; } },
  get() { return this.held || this.read('sessionStorage') || this.read('localStorage'); },
  kept() { return !this.read('sessionStorage') && !!this.read('localStorage'); },
  clear() { this.held = ''; for (const where of ['sessionStorage', 'localStorage']) try { globalThis[where].removeItem(TICKET); } catch { /* 막혀 있으면 남은 것도 없다 */ } },
  set(t, keep) { this.clear(); try { globalThis[keep ? 'localStorage' : 'sessionStorage'].setItem(TICKET, t); } catch { this.held = t; } },
};
const no = m => { throw new Error(m); };
const READS = new Set(['pull', 'hello', 'host', 'rooms', 'lobby', 'links', 'getMusic']);
const longPin = pin => String(pin).length >= 4 || no('비밀번호는 4글자 이상으로 해 주세요');

/* 설정은 저장 공간이 없어도 이 창에서 계속 써요. */
const temporary = new Map();
export const prefs = {
  getItem(k) { if (temporary.has(k)) return temporary.get(k); try { return localStorage.getItem(k); } catch { return null; } },
  setItem(k, v) {
    try { localStorage.setItem(k, v); temporary.delete(k); }
    catch { temporary.set(k, String(v)); this.onFull?.(); }
  },
  removeItem(k) { temporary.delete(k); try { localStorage.removeItem(k); } catch { this.onFull?.(); } },
};

export class LocalStore {
  mode = 'local'; onBusy = () => {}; hasMusic() { return false; }
  async refresh() { return false; }      // 이 브라우저에만 있으니 새로 받을 것이 없다
  #problem;
  #read() {
    const empty = { users: [], songs: [], robots: [], show: null }; this.#problem = '';
    try {
      const raw = localStorage.getItem(KEY); if (raw == null) return empty;
      const d = JSON.parse(raw);
      if (Array.isArray(d?.users) && Array.isArray(d.songs) && Array.isArray(d.robots)) return d;
    } catch { /* 아래에서 알려요 */ }
    this.#problem = '연습 방을 읽지 못했어요. 브라우저 저장 설정과 자료를 확인해 주세요.';
    return empty;
  }
  #d = this.#read();
  constructor() { addEventListener('storage', e => { if (e.key === KEY || e.key === null) this.#d = this.#read(); }); }      // 창을 두 개 열어도 서로 덮어쓰지 않게
  #save() { try { localStorage.setItem(KEY, JSON.stringify(this.#d)); } catch { this.#d = this.#read(); no('브라우저 저장 공간이 모자라요. 안 쓰는 곡을 지워 주세요.'); } }
  #me() { return this.#d.users.find(u => u.id === sessionStorage.getItem(ME)) || no('먼저 로그인해 주세요'); }
  #teacher() { const m = this.#me(); return m.role === 'teacher' ? m : no('선생님만 할 수 있어요'); }
  #open = u => ({ id: u.id, nick: u.nick, role: u.role });

  async hasRoom() { return this.#d.users.length > 0; }
  async me() { try { return this.#open(this.#me()); } catch { return null; } }
  async #add(id, nick, pin, role) {
    if (this.#problem) no(this.#problem);
    id = String(id).trim().toLowerCase(); nick = String(nick).trim();
    if (!/^[a-z0-9_-]{2,20}$/.test(id)) no('아이디는 영어·숫자 2~20글자로 해 주세요'); if (!nick || nick.length > 12) no('별명은 1~12글자로 해 주세요');
    longPin(pin); if (this.#d.users.some(u => u.id === id)) no('이미 있는 아이디예요');
    const salt = uid(), hash = await digest(pin, salt); if (role === 'teacher' && this.#d.users.length) no('이미 공연 방이 있어요');
    if (this.#d.users.some(u => u.id === id)) no('이미 있는 아이디예요');
    if (role === 'student') { const was = `${id}#${uid()}`; this.#d.songs.forEach(s => { if (s.owner === id) s.owner = was; }); }      // 지운 학생의 아이디를 다시 만들어도 예전 곡은 넘어가지 않는다
    this.#d.users.push({ id, nick, role, salt, hash }); this.#save(); return id;
  }
  async openRoom(id, nick, pin) { if (this.#d.users.length) no('이미 공연 방이 있어요'); id = await this.#add(id, nick, pin, 'teacher'); sessionStorage.setItem(ME, id); }
  async login(id, pin) { const u = this.#d.users.find(x => x.id === String(id).trim().toLowerCase()); if (!u || u.hash !== await digest(pin, u.salt)) no('아이디나 비밀번호가 맞지 않아요'); sessionStorage.setItem(ME, u.id); }
  async logout() { sessionStorage.removeItem(ME); }
  /* 연습 방은 이 브라우저에만 있으니 비밀번호 없이 들어간다. id 가 없으면 선생님으로 — 방이 없으면 새로 만든다 */
  people() { return this.#d.users.map(this.#open); }
  async enter(id) {
    if (!this.#d.users.length) await this.#add('teacher', '선생님', uid(), 'teacher');
    const u = this.#d.users.find(x => id ? x.id === id : x.role === 'teacher') || no('없는 아이디예요'); sessionStorage.setItem(ME, u.id);
  }
  async members() { this.#teacher(); return this.#d.users.map(this.#open); }
  async addMember(id, nick, pin) { this.#teacher(); await this.#add(id, nick, pin, 'student'); }
  async resetPin(id, pin) { this.#teacher(); longPin(pin); const u = this.#d.users.find(x => x.id === id) || no('없는 아이디예요'); u.salt = uid(); u.hash = await digest(pin, u.salt); this.#save(); }
  async removeMember(id) { if (this.#teacher().id === id) no('내 계정은 지울 수 없어요'); this.#d.users = this.#d.users.filter(u => u.id !== id); this.#save(); }      // 만든 곡은 남는다

  /** 내 곡 + 함께 보기로 켠 곡 (선생님은 모두) */
  async songs() { const m = this.#me(); return structuredClone(this.#d.songs.filter(s => m.role === 'teacher' || s.owner === m.id || s.shared)).sort((a, b) => b.updated - a.updated); }
  #mine(id) { const m = this.#me(), s = this.#d.songs.find(x => x.id === id) || no('없는 곡이에요'); return s.owner === m.id || m.role === 'teacher' ? s : no('내가 만든 곡만 고칠 수 있어요'); }
  async addSong(s) { const m = this.#me(), n = { id: uid(), owner: m.id, author: m.nick, title: s.title, tempo: s.tempo, audioName: s.audioName || '', sections: s.sections, shared: false, copyOf: s.copyOf || '', updated: Date.now() }; this.#d.songs.push(n); this.#save(); return n.id; }
  async addSongs(list) { const ids = []; for (const x of list) ids.push(await this.addSong(x)); return ids; }
  async updateSong(id, f) { const s = this.#mine(id); for (const k of ['title', 'tempo', 'sections', 'shared', 'audioName']) if (k in f) s[k] = f[k]; s.updated = Date.now(); this.#save(); }
  async removeSong(id) { this.#mine(id); this.#d.songs = this.#d.songs.filter(s => s.id !== id); this.#save(); }

  /** 로봇 보정값은 모두가 보고 고친다 — 누가 언제 고쳤는지 남긴다 */
  async robots() { this.#me(); return structuredClone(this.#d.robots).sort((a, b) => a.no - b.no); }
  get most() { return MOST; }
  async saveRobot(r) {
    const m = this.#me(), old = this.#d.robots.find(x => x.id === r.id), no_ = +r.no; if (!(no_ >= 1 && no_ <= MOST)) no(`로봇 번호는 1~${MOST}번이에요`);
    if (this.#d.robots.some(x => x.no === no_ && x.id !== r.id)) no(no_ + '번 로봇이 이미 있어요');
    const n = { id: old?.id || uid(), no: no_, name: String(r.name || no_ + '번 로봇').slice(0, 30), cal: r.cal.map(Number), role: r.role === 'B' ? 'B' : 'A', by: m.nick, updated: Date.now() };
    this.#d.robots = this.#d.robots.filter(x => x.id !== n.id).concat(n); this.#save(); return n.id;
  }
  async saveRobots(list) { for (const x of list) await this.saveRobot(x); }
  async removeRobot(id) { this.#teacher(); this.#d.robots = this.#d.robots.filter(r => r.id !== id); this.#save(); }

  async show() { this.#me(); return structuredClone(this.#d.show) || { title: '우리 공연', team: 0, slots: [] }; }
  async saveShow(s) { this.#teacher(); this.#d.show = { title: String(s.title).slice(0, 40), team: Math.max(0, Math.min(50, +s.team || 0)), slots: s.slots.map(x => ({ a: x.a, b: x.b || '' })), updated: Date.now() }; this.#save(); }
}

export class SheetStore {
  mode = 'sheet'; onBusy = () => {}; #url; #d = null; #at = 0; #busy = 0; #late = null; #sent = null;
  constructor(url) { this.#url = url; }

  // 한 세트는 링크에서 받은 표와 방 번호를 쓴다. 전송과 저장 순서는 두 모드가 함께 쓴다.
  _token() { return ticket.get(); }
  _clearTicket() { ticket.clear(); }
  _request(act, body) { return { ...body, act, token: this._token() }; }
  get roomInfo() { return this.#d?.room; }
  /** 이 방에 둘 수 있는 로봇 수. 시트 프로그램이 알려 주지 않으면 10대까지 받는 것이다 */
  get most() { return Math.min(MOST, this.#d?.most || 10); }
  get busy() { return this.#busy > 0; }
  #writes = 0;      // 끝난 저장의 수
  #turn = Promise.resolve();
  #songTurn = Promise.resolve();
  #session = 0;

  /* 글(text/plain)로 보내야 구글 서버가 다른 주소의 화면을 받아 준다 */
  async _post(act, body = {}, wait = 45000, again = 3) {
    this.onBusy(++this.#busy > 0);
    try { return await this.#send(JSON.stringify(this._request(act, body)), wait, again, this.#session); }
    finally { if (!READS.has(act)) this.#writes++; this.onBusy(--this.#busy > 0); }
  }
  async #send(body, wait, again, session) {
    const check = () => { if (session !== this.#session) no('방을 나가서 이전 요청을 멈췄어요.'); };
    check();
    let r;
    try {
      const res = await fetch(this.#url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body, signal: AbortSignal.timeout(wait) }), t = await res.text();
      try { r = JSON.parse(t); } catch { no('구글 시트 서버가 아직 켜지지 않았거나 잠시 바빠요. 조금 뒤 다시 해 주세요.'); }
    } catch (e) { if (e.name === 'TimeoutError') no('구글 시트가 답하지 않아요. 잠시 뒤 다시 해 주세요.'); if (e instanceof TypeError) no('인터넷 연결을 확인해 주세요. 구글 시트에 닿지 못했어요.'); throw e; }
    check();
    if (r.busy && again > 0) { await new Promise(done => setTimeout(done, 1000 + Math.random() * 4000)); return this.#send(body, wait, again - 1, session); }      // 잠그기 전에 돌아온 답이라 다시 보내도 두 번 저장되지 않는다
    if (r.ok) return r.data; if (r.login) { const had = !!this.#d; this.#out(); if (had) this.onLogin?.(); const e = new Error(r.msg); e.login = true; e.told = had; throw e; } if (r.msg === '방을 찾을 수 없어요.') this._gone?.(); no(r.msg || '서버에서 문제가 생겼어요');
  }
  #out(leaving) { this._reset(); this._clearTicket(leaving); }
  _reset() { this.#session++; this.#d = null; this.#at = 0; clearTimeout(this.#late?.t); this.#late = this.#sent = null; }
  /* 이미 가진 곡은 서버가 코드를 빼고 보낸다 → 가지고 있던 코드를 채운다 */
  _take(d) { const had = new Map((this.#d?.songs || []).map(s => [s.id, s])); for (const s of d.songs) s.sections ??= had.get(s.id)?.sections || []; if (this.pendingShow && this.#d) d.show = this.#d.show; this.#d = d; this.#at = Date.now(); }
  #enter(r, keep) { ticket.set(r.token, keep); this._take(r.data); }
  async #data() { if (!this.#d) { if (!this._token()) no('먼저 로그인해 주세요'); await this.refresh(true); } return this.#d; }
  /** 다른 사람이 바꾼 것을 받는다. 바뀐 것이 있으면 true. force 가 아니면 15초 안에는 다시 받지 않는다 */
  async refresh(force, accept) {
    if (!this._token() || (!force && Date.now() - this.#at < 15000)) return false;
    await this.flush();
    const before = this.#d, have = Object.fromEntries((before?.songs || []).map(s => [s.id, s.updated]));
    if (before?.ver) have.ver = before.ver;
    let data;
    // 기다리는 사이 저장이 끝났으면 이 응답에는 그 내용이 없을 수 있다. 다시 받는다.
    for (let left = 5, wrote; left > 0 && wrote !== this.#writes; left--) {
      wrote = this.#writes;
      data = await this._post('pull', { have });
      if (before !== this.#d || (accept && !accept())) return false;
    }
    if (data.same) { this.#at = Date.now(); return false; }
    const old = this.#look();
    this._take(data);
    return this.#look() !== old;
  }
  #look() { return this.#d && JSON.stringify({ ...this.#d, ver: undefined, songs: [...this.#d.songs].sort((a, b) => a.id < b.id ? -1 : 1) }); }
  #put(s) { if (!this.#d) return; const old = this.#d.songs.find(x => x.id === s.id); this.#d.songs = this.#d.songs.filter(x => x !== old).concat({ ...old, ...s }); }

  async hasRoom() { return (await this._post('hello')).room; }
  async me() { if (!this._token()) return null; try { return (await this.#data()).me; } catch (e) { if (e.login) return null; throw e; } }
  async openRoom(id, nick, pin, code, keep = false) { this.#enter(await this._post('openRoom', { id, nick, code, keep, pw: await this.#pw(id, pin) }), keep); }
  async login(id, pin, keep = false) { this.#enter(await this._post('login', { id, keep, pw: await this.#pw(id, pin) }), keep); }
  async logout(force) { if (!force) await this._settle(); this.#out(true); }
  #pw(id, pin) { longPin(pin); return digest(String(pin), 'bigshow:' + String(id).trim().toLowerCase()); }      // 비밀번호 글자는 이 컴퓨터를 떠나지 않는다
  async members() { return (await this.#data()).members || no('선생님만 할 수 있어요'); }
  async addMember(id, nick, pin) { const list = await this._post('addMember', { id, nick, pw: await this.#pw(id, pin) }); this.#d.members = list; }
  async resetPin(id, pin) { const keep = ticket.kept(), r = await this._post('resetPin', { id, keep, pw: await this.#pw(id, pin) }); if (r.token) ticket.set(r.token, keep); }
  async removeMember(id) { const list = await this._post('removeMember', { id }); this.#d.members = list; }

  async songs() { return structuredClone((await this.#data()).songs).sort((a, b) => b.updated - a.updated); }
  async addSongs(list) {
    const add = list.map(s => ({ id: uid(), title: s.title, tempo: s.tempo, audioName: s.audioName || '', copyOf: s.copyOf || '', sections: s.sections }));
    for (let i = 0; i < add.length; i += 10) { const part = add.slice(i, i + 10); (await this._post('addSongs', { songs: part })).forEach((s, k) => this.#put({ ...s, sections: part[k].sections })); } return add.map(s => s.id);
  }
  async addSong(s) { return (await this.addSongs([s]))[0]; }
  /* 시차와 코드를 거의 함께 저장하면 둘째가 «먼저 고친 곡»으로 막힌다 → 앞 저장이 끝난 뒤의 판으로 보낸다 */
  updateSong(id, f) {
    const session = this.#session, job = this.#songTurn.then(async () => {
      if (session !== this.#session) no('방을 나가서 이전 요청을 멈췄어요.');
      await this.#data(); const base = this.#d.songs.find(s => s.id === id)?.updated;
      this.#put({ ...await this._post('updateSong', { id, f, base }), ...('sections' in f ? { sections: structuredClone(f.sections) } : {}) });
    });
    this.#songTurn = job.catch(() => {}); return job;
  }
  async removeSong(id) { await this._post('removeSong', { id }); this.#d.songs = this.#d.songs.filter(s => s.id !== id); }

  /** 음악 파일: 선생님 드라이브의 «빅 공연 음악» 폴더. 권한은 서버가 확인한다 */
  hasMusic(key) { return !!this.#d?.music?.includes(key); }
  async sendMusic(blob, name, hash, say = () => {}) {
    if (blob.size > MAXMUSIC) no('음악 파일이 20MB보다 커서 드라이브에는 못 올려요. 이 컴퓨터에서는 그대로 쓸 수 있어요.'); const key = hash.slice(0, 16), n = Math.ceil(blob.size / CHUNK);
    for (let part = 0; part < n; part++) { say(part, n); const data = to64(new Uint8Array(await blob.slice(part * CHUNK, (part + 1) * CHUNK).arrayBuffer())); if ((await this._post('addMusic', { hash, name, type: blob.type, size: blob.size, part, data }, 180000)).done) break; }
    if (this.#d && !this.hasMusic(key)) this.#d.music = [...this.#d.music || [], key].sort();
  }
  async getMusic(key) {
    const one = part => this._post('getMusic', { key, part }, 120000), again = part => one(part).catch(e => { if (e.login) throw e; return one(part); });
    const first = await again(0), rest = []; for (let i = 1; i < first.parts; i++) rest.push(await again(i)); return new Blob([first, ...rest].map(r => from64(r.data)), { type: first.type });
  }

  async robots() { return structuredClone((await this.#data()).robots).sort((a, b) => a.no - b.no); }
  /* 답이 늦게 온 앞 저장이 새 목록을 되돌리지 않게 한 번에 하나씩 보낸다 */
  #robotJob(act, body) {
    const session = this.#session, job = this.#turn.then(async () => {
      if (session !== this.#session) no('방을 나가서 이전 요청을 멈췄어요.');
      const list = await this._post(act, body); this.#d.robots = list;      // 기다리는 사이 #d 가 새것으로 바뀔 수 있다
    });
    this.#turn = job.catch(() => {}); return job;
  }
  async saveRobots(robots) { await this.#robotJob('saveRobots', { robots }); }
  async saveRobot(r) { await this.saveRobots([r]); }
  async removeRobot(id) { await this.#robotJob('removeRobot', { id }); }

  async show() { return structuredClone((await this.#data()).show) || { title: '우리 공연', team: 0, slots: [] }; }
  /* 순서를 바꿀 때마다 기다리지 않게: 화면은 바로 바꾸고, 잠깐 모아서 보낸다 */
  async saveShow(s) {
    (await this.#data()).me.role === 'teacher' || no('선생님만 할 수 있어요'); this.#d.show = structuredClone(s); clearTimeout(this.#late?.t);
    this.#late = this.#later(1200);
  }
  #later(ms) { return { t: setTimeout(() => this.flush().catch(e => this.onError?.(e)), ms) }; }
  /** 아직 안 보낸 공연 순서를 보낸다. 못 보냈으면 15초 뒤에 다시 보낸다 */
  get pendingShow() { return !!(this.#late || this.#sent); }
  async flush() {
    if (this.#late) {
      clearTimeout(this.#late.t); this.#late = null; const show = structuredClone(this.#d.show);
      const session = this.#session;
      const sent = this.#sent = Promise.resolve(this.#sent).catch(() => {}).then(() => {
        if (session === this.#session) return this._post('saveShow', { show });
      }).then(r => {
        if (this.#sent !== sent || this.#late) return;
        this.#d.show = r;
        if (JSON.stringify(r.slots) !== JSON.stringify(show.slots)) this.onShowChange?.();
      }).catch(e => {
        if (session !== this.#session) return;
        if (this.#sent === sent) this.#late ??= this.#later(15000);
        throw e;
      }).finally(() => { if (this.#sent === sent) this.#sent = null; });
    }
    await this.#sent;
  }
  /** 보내는 사이에 또 바꾼 순서까지 모두 보낸다 */
  async _settle() { do await this.flush(); while (this.pendingShow); }
}
