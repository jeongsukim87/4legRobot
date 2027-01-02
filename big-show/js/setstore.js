import { SheetStore } from './store.js';

const SESSION = 'bigshow.set';
const WEB_APP_URL = /^https:\/\/script\.google\.com\/(?:macros\/s\/|a\/macros\/[a-z0-9.-]+\/s\/|a\/[a-z0-9.-]+\/macros\/s\/)[\w-]+\/exec$/i;
const validKey = key => typeof key === 'string' && /^[a-f0-9]{64}$/.test(key);
const newSeat = () => [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, '0')).join('');
function checkApi(api, hostname) {
  if (typeof api === 'string' && WEB_APP_URL.test(api)) return;
  const local = ['localhost', '127.0.0.1'].includes(hostname);
  if (local && /^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(api) && +api.split(':').pop() <= 65535) return;
  throw new Error('빅 공연 링크의 주소를 확인해요.');
}

// 스튜디오에서처럼 gal과 ban이 물음표 뒤에 있어도 읽는다. 열쇠는 검사보다 먼저 지운다.
export function readSetLink(page = location, nav = history, storage) {
  const url = new URL(page.href), hash = new URLSearchParams(url.hash.slice(1)), q = url.searchParams;
  const host = hash.has('host'), student = hash.has('gkey');
  if (host || student) {
    url.hash = '';
    if (student) {
      for (const name of ['gal', 'ban']) {
        if (!hash.has(name) && q.has(name)) hash.set(name, q.get(name));
        q.delete(name);
      }
    }
    nav.replaceState(nav.state, '', url.href);
  }
  if (q.has('practice')) return null;
  let saved;
  try { saved = JSON.parse((storage ?? localStorage).getItem(SESSION)); } catch { /* 저장된 링크가 없다 */ }
  const api = host ? hash.get('api') : student ? hash.get('gal') : saved?.api;
  if (!host && !student && !saved) return null;
  checkApi(api, url.hostname);
  if (host) {
    if (student || !validKey(hash.get('host'))) throw new Error('방장 링크를 다시 확인해요.');
    return { api, host: hash.get('host') };
  }
  if (!student && saved.token && !saved.ban) return { api, token: saved.token, room: saved.room };
  const ban = student ? hash.get('ban')?.trim() : saved.ban, key = student ? hash.get('gkey') : saved.key;
  if (!ban || !validKey(key)) throw new Error('선생님에게 반 링크를 다시 받아요.');
  const same = saved?.api === api && saved.ban === ban;
  const seat = same && /^[a-f0-9]{32,64}$/.test(saved.seat) ? saved.seat : newSeat();
  return { api, ban, key, seat, ...(same && saved.key === key ? { room: saved.room, nick: saved.nick, token: saved.token } : {}) };
}

export function studentLink(showUrl, api, { ban, key }) {
  return showUrl.split('#')[0] + '#' + new URLSearchParams({ gal: api, ban, gkey: key });
}

export class SetStore extends SheetStore {
  mode = 'set';
  #storage;
  #link;
  #hostKey;
  #waiting = false;
  #gallery = null;
  constructor(link, storage) {
    super(link.api);
    try { this.#storage = storage ?? localStorage; } catch { this.unsaved = true; }
    const { host, ...rest } = link;
    this.#hostKey = host;
    this.#link = rest;
    if (rest.ban) this.#keep();
  }
  get isHost() { return !this.#link.ban; }
  get ban() { return this.#link.ban; }
  get roomId() { return this.#waiting ? undefined : this.#link.room; }
  get connected() { return !!this.#link.token; }
  /** 들어가 있던 방이 닫혀 다시 열리기를 기다리는 중 */
  get waiting() { return this.#waiting && !!this.#link.room; }
  #keep(first) {
    // 다른 탭에서 나간 방장을 이 탭이 되살리지 않게 한다.
    if (this.isHost && !first && this.#kept()?.token !== this.#link.token) return;
    try { this.#storage?.setItem(SESSION, JSON.stringify(this.#link)); }
    catch { this.unsaved = true; }
  }
  #kept() { try { return JSON.parse(this.#storage?.getItem(SESSION) || 'null'); } catch { return null; } }
  _token() { return this.#link.token; }
  _request(act, body) { return { big: 1, room: this.roomId, ...super._request(act, body) }; }
  _clearTicket(leaving) {
    const previous = this.#link.token;
    if (leaving && !this.isHost) this.#link.seat = newSeat();
    delete this.#link.token;
    delete this.#link.room;
    delete this.#link.nick;
    // 다른 탭에서 연 새 링크는 지우지 않는다.
    if (this.#kept()?.token !== previous) return;
    if (this.isHost) { try { this.#storage.removeItem(SESSION); } catch { this.unsaved = true; } }
    else this.#keep();
  }
  async saveRobots(robots) {
    const known = await this.robots();
    await super.saveRobots(robots.map(r => ({ ...r, base: r.updated ?? known.find(x => x.id === r.id)?.updated })));
  }
  hasMusic() { return false; }
  async me() { return this.roomId ? super.me() : null; }
  async start() {
    if (this.#hostKey) {
      const { token } = await this._post('host', { host: this.#hostKey });
      this.#hostKey = null;
      this.#link.token = token;
      this.#keep(true);
    } else if (this.roomId) {
      const room = this.roomId;
      if (this.isHost) {
        if (!(await this.rooms()).some(r => r.room === room)) return this.otherRoom();
        await this.enter(room);
      } else await this.resume(await this.lobby());
    }
  }
  async resume(rooms) {
    const { room, nick, token } = this.#link;
    if (!room || this.isHost) return false;
    // 선생님이 다시 열 때까지 지난 방을 기억하되, 닫힌 방의 내용은 받지 않는다.
    this.#waiting = !rooms.some(r => r.room === room);
    if (this.#waiting) return false;
    // 표가 남아 있으면 먼저 명단을 확인한다. 내보낸 학생을 자동으로 다시 넣지 않는다.
    if (+token?.split('.')[1] > Date.now()) return !!(await this.me());
    await this.join(room, nick);
    return true;
  }
  /* 반 링크를 새로 만들면 열쇠가 바뀐다 → 방에 들어가거나 다시 읽을 때 새로 받는다 */
  forgetGallery() { this.#gallery = null; }
  _reset() { super._reset(); this.forgetGallery(); }
  rooms() { return this._post('rooms'); }
  links() { return this._post('links'); }
  /** 이 방 반의 갤러리 주소. 방장은 방의 반, 학생은 들어온 링크의 반 */
  async gallery() {
    const { api, ban, key } = this.#link;
    if (!this.isHost) return { url: api, ban, key };
    const mine = this.roomInfo?.ban, room = this.roomId;
    if (this.#gallery?.ban !== mine || this.#gallery?.room !== room) {
      const group = (await this.links()).classes.find(c => c.ban === mine);
      if (room !== this.roomId || mine !== this.roomInfo?.ban) return null;
      this.#gallery = group ? { room, ban: mine, link: { url: api, ban: mine, key: group.key } } : null;
    }
    return this.#gallery?.link ?? null;
  }
  async linkFor(ban) {
    const { classes, showUrl } = await this.links(), group = classes.find(c => c.ban === ban);
    if (!group) throw new Error('반 목록을 확인해요.');
    return studentLink(showUrl, this.#link.api, group);
  }
  async openRoom(title, ban) {
    const info = await this._post('openRoom', { title, ban });
    await this.enter(info.room);
    return info;
  }
  async enter(room) {
    await this._settle();
    const d = await this._post('pull', { room, have: {} });
    this._reset();
    this.#link.room = room;
    this._take(d);
    this.#keep();
  }
  async otherRoom() {
    await this._settle();
    this.#leaveRoom();
  }
  // 다른 창에서 방을 지웠으면 못 보낸 순서를 붙들지 않고 방 고르기로 돌아간다.
  _gone() {
    if (!this.roomId) return;
    this.#leaveRoom();
    this.onGone?.();
  }
  #leaveRoom() {
    this._reset();
    delete this.#link.room;
    if (!this.isHost) delete this.#link.token;
    this.#keep();
  }
  lobby() {
    const { ban, key } = this.#link;
    return this._post('lobby', { ban, key });
  }
  async join(room, nick) {
    const { ban, key, seat } = this.#link;
    const { token, data } = await this._post('join', { ban, key, seat, room, nick });
    this._reset();
    this.#waiting = false;
    Object.assign(this.#link, { room, token, nick: data.me.nick });
    this._take(data);
    this.#keep();
  }
  async removeRoom() {
    await this._post('removeRoom');
    this.#leaveRoom();
  }
  // 맡은 사람이 바뀌는 사이에 다른 사람이 고친 본문도 함께 받는다.
  async #change(act, body) {
    await this.flush();
    const result = await this._post(act, body);
    await this.refresh(true);
    return result;
  }
  closeRoom() { return this.#change('closeRoom'); }
  reopenRoom() { return this.#change('reopenRoom'); }
  kick(id) { return this.#change('kick', { id }); }
  removeMember(id) { return this.kick(id); }
  claim(id) { return this.#change('claim', { id }); }
  release(id) { return this.#change('release', { id }); }
  assign(id, to) { return this.#change('assign', { id, to }); }
  removeSong(id) { return this.#change('removeSong', { id }); }
}
