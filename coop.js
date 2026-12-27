/* 공연 «같이 만들기» — 인터넷 웹으로 파트를 주고받는 규칙 (설계_같이만들기.md 4장)
   원본은 방장 컴퓨터. 길은 둘이고 규칙은 하나다.
     직접  : 크롬끼리 바로 (빠름)        우편함: 구글이 잠깐 맡아 둠 (어디서나 됨)
   직접이 끊기면 그 자리에서 우편함으로 간다.

   1. 칸마다 쓰는 사람이 한 명 → 둘이 같은 곳에 써서 덮는 일이 없다
   2. 글마다 커지는 번호 → 다른 길로 늦게 온 옛 글이 새 글을 덮지 못한다
   3. 목차와 파트가 한 칸에 → 반만 바뀐 곡을 보는 일이 없다
   4. 방장이 저장한 것이 확인돼야 «저장됨»
   5. 자리 주인은 방장이 기억한다 → 우편함이 비워져도 남의 파트를 물려받지 않는다
   slim(모두의 우편함): 우편함은 서로 찾는 데만 쓴다. 곡 이름·코드·부탁은 직접 이어졌을 때만 간다. hello = 그때 우편함에 적는 전부 */
(function (root) {
  const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n >>> 0; });
  const crc = s => { let c = ~0; for (let i = 0; i < s.length; i++) { const x = s.charCodeAt(i); c = TAB[(c ^ x) & 255] ^ c >>> 8; c = TAB[(c ^ x >> 8) & 255] ^ c >>> 8; } return (~c >>> 0).toString(36); };
  const mark = (id, code) => crc(id + '\n' + code) + '.' + code.length, SEATS = 7, BOSS = 7;      // 자리: 방장 0 + 대원 1~6. 파트 주인: 0 없음 · 1~6 대원 · BOSS 방장

  /* ── 우편함 (구글 스크립트에 그대로 들어간다). store = {getAll(이름들), put(이름, 글자)} */
  function mailbox(store, p, now) {
    const key = i => 'coop.' + p.room + '.' + i, keys = []; for (let i = 0; i < 7; i++) keys.push(key(i), key(i) + 't');
    const all = store.getAll(keys), box = i => all[key(i)] ? JSON.parse(all[key(i)]) : null;
    if (p.k && p.d !== undefined) for (let i = 1; i < 7; i++) { const b = i !== p.k && box(i); if (b && b.who === p.who) { if (b.n > p.n) return { busy: true }; store.put(key(i), ''); } }      // 한 사람은 한 칸만: 옮기기 전 칸은 비우고, 늦게 온 옛 편지는 받지 않는다
    let mine = box(p.k), prev = mine && mine.prev; if (mine && mine.who !== p.who) {
      if (!p.k || !mine.free || p.d === undefined) return { busy: true };
      prev = mine.free; store.put(key(p.k) + 'b', JSON.stringify({ id: prev, n: mine.n, d: mine.d })); mine = null;      // 방장이 아직 못 읽은 나가기 편지도 먼저 전한다
    }
    if (p.d !== undefined && (!mine || p.n > mine.n)) { mine = { who: p.who, n: p.n, d: p.d, free: p.free, prev: prev }; store.put(key(p.k), JSON.stringify(mine)); }
    store.put(key(p.k) + 't', String(now)); const age = {}; for (let i = 0; i < 7; i++) if (i !== p.k && (p.k === 0 || i === 0) && all[key(i) + 't']) age[i] = Math.round((now - all[key(i) + 't']) / 1000);      // 마지막으로 다녀간 지 몇 초
    const out = {}; for (let i = 0; i < 7; i++) {
      const b = i === p.k || (p.k !== 0 && i !== 0) ? null : box(i); if (!b) continue;
      const seen = (p.seen || {})[i], tag = b.prev ? b.prev + '.' + b.n : b.n; if (tag === seen) continue;
      out[i] = { n: b.n, d: b.d, tag: tag }; if (b.prev && !String(seen).startsWith(b.prev + '.')) { const k = key(i) + 'b'; out[i].before = JSON.parse(store.getAll([k])[k] || 'null'); }
    }
    return { n: mine ? mine.n : 0, out: out, age: age, prev: prev, free: mine && mine.free };
  }

  class Side {
    constructor(o, k) { Object.assign(this, { k, slim: !!o.slim, hn: 0, hs: '', heard: {}, mail: o.mail, now: o.now, room: o.room, who: o.who, id: crc('자리' + o.who), n: 0, sent: '', last: {}, saving: null }); this.ways = { mail: { seen: {}, there: -1 }, fast: { seen: {}, there: -1 } }; }
    box() { const d = JSON.stringify(this.pack()); if (d !== this.sent) { this.n = Math.max(this.n + 1, this.now()); this.sent = d; } return d; }
    greeting() { const d = JSON.stringify(this.hello()); if (d !== this.hs) { this.hn = Math.max(this.hn + 1, this.now()); this.hs = d; } return d; }
    letter(way) { if (this.slim && way === this.ways.mail) { const d = this.greeting(); return { room: this.room, k: this.k, who: this.who, seen: way.seen, ...(this.drops?.size ? { drop: [...this.drops] } : {}), ...(this.bye ? { free: this.id } : {}), ...(way.there !== this.hn ? { n: this.hn, d } : {}) }; } const d = this.box(); return { room: this.room, k: this.k, who: this.who, seen: way.seen, ...(this.bye ? { free: this.id } : {}), ...(way.there !== this.n ? { n: this.n, d } : {}) }; }
    read(way, r) {
      if (this.slim && way === this.ways.mail) {
        way.there = r.n; if (r.n > this.hn || r.n === this.hn && r.free && !this.bye) { this.hn = r.n; this.hs = ''; } this.prev = r.prev; this.drops?.clear();
        /* 길이 하나라 순서가 바뀌지 않는다 → 번호가 «같은» 편지만 건너뛴다(시계가 뒤로 가도 막히지 않는다). 받아들이지 않은 편지는 읽은 것으로 치지 않는다 */
        const k = this.k, hear = (i, n, d) => { let v; try { v = JSON.parse(d); if (n === this.heard[i] && (!i || v.id === this.people[i]?.id)) return true; if (this.greet(i, v, n) === false || k !== this.k) return false; } catch { return true; } this.heard[i] = n; this.quiet = this.now(); return true; };
        for (const [i, b] of Object.entries(r.out)) { if (b.before && this.people[i]?.id === b.before.id) hear(+i, b.before.n, b.before.d); if (hear(+i, b.n, b.d)) way.seen[i] = b.tag ?? b.n; }
        return;
      }
      way.there = r.n; if (r.n > this.n || r.n === this.n && r.free && !this.bye) { this.n = r.n; this.sent = ''; }      // 내 시계가 뒤로 갔거나 나가기와 번호가 겹치면 다시 보낸다
      this.prev = r.prev;
      for (const [i, b] of Object.entries(r.out)) {
        if (b.before && this.people[i]?.id === b.before.id) this.open(+i, b.before.n, b.before.d, b.before.id);
        if (this.open(+i, b.n, b.d) !== false) way.seen[i] = b.tag ?? b.n;
      }
    }
    open(i, n, d, id) { let v; try { v = JSON.parse(d); } catch { return false; } if (id && v.id !== id) return false; const k = this.k; if (n <= (this.last[i] || 0) && !(i && this.people[i]?.bye && this.people[i].id !== v.id)) return true; if (this.take(i, v) === false || k !== this.k) return false; this.last[i] = n; this.quiet = this.now(); return true; }      // 같은 사람의 늦게 온 옛 글만 버린다
    async byMail() { await this.saving; if (this.unsaved && !this.over) return false; const k = this.k, r = await this.mail(this.letter(this.ways.mail)); this.miss = r ? 0 : Math.min((this.miss || 0) + 1, 4); if (!r || this.dead || k !== this.k) return false; if (r.busy) { this.busy?.(); return false; } this.drop = undefined; this.age = r.age || {}; this.read(this.ways.mail, r); return true; }
    get dirty() { if (this.slim) { this.greeting(); return this.ways.mail.there !== this.hn; } this.box(); return this.ways.mail.there !== this.n; }
    /* 구글이 붐벼 자꾸 실패하면 2·4·8·16초로 물러났다가, 한 번 되면 바로 제 속도로 */
    slow(ms) { return this.miss > 1 ? Math.max(ms, 1000 * 2 ** this.miss) : ms; }
    calm() { return this.now() - (this.quiet ||= this.now()) < 60000 ? 2500 : 6000; }
  }

  /* ── 방장 */
  class Host extends Side {
    constructor(o) { super(o, 0); Object.assign(this, { people: o.people || {}, alts: o.alts || [], onsave: o.onsave || (() => { }), oncut: o.oncut, busy: o.busy, about: o.about, over: 0, sig: {}, near: new Set(), drops: new Map(), spoke: Object.fromEntries(Object.keys(o.people || {}).map(k => [k, o.now()])), n: o.n ? o.n + 1000 : 0, parts: new Map(o.parts.map(p => [p.id, { rev: 1, owner: 0, author: 0, ...p, h: mark(p.id, p.code) }])) }); }
    /* about: 곡 이름·구간 자리처럼 방장만 바꾸는 것 · over: 방장이 방을 닫았다 */
    pack() { return { id: this.id, about: this.about, over: this.over, people: this.people, sig: this.sig, parts: [...this.parts].map(([id, p]) => [id, p.rev, p.owner, p.h, p.code, p.done || 0]) }; }
    hello() { return { id: this.id, over: this.over, people: Object.fromEntries(Object.entries(this.people).map(([k, p]) => [k, { id: p.id, bye: p.bye }])), sig: this.over ? {} : this.sig }; }
    greet(k, v, n) {
      if (typeof v.id !== 'string' || this.foreign(v)) { this.drops.set(k, n); return false; } const j = +Object.keys(this.people).find(i => +i !== k && this.people[i].id === v.id), at = this.people[k]; if (at && at.id !== v.id && !at.bye) { this.drops.set(k, n); return false; }      // 주인 있는 자리를 두드린 편지는 치워 달라고 한다
      this.spoke[k] = this.now(); if (j) { if (at) this.shift(k, 0); this.shift(j, k); } return this.take(k, { ...v, mine: [], asks: [] });
    }
    /* slim: 기다리다 그냥 간 사람이 자리를 차지하지 않게 — 이어져 있지 않고, 맡은 구간도 없고, 90초 동안 소식이 없으면 비운다 */
    sweep() { for (const k of Object.keys(this.people).map(Number)) if (!this.near.has(k) && !(this.age?.[k] < 90) && this.now() - (this.spoke[k] || 0) > 90000 && ![...this.parts.values()].some(p => p.owner === k)) { this.drops.set(k, this.heard[k]); this.shift(k, 0); } }
    /* 다른 방장에게 쓴 편지(같은 번호를 다시 쓴 방)는 받지 않는다 */
    foreign(v) { return !!v.boss && v.boss !== this.id; }
    keep(id, code, alt = false) { const s = this.onsave(id, code, alt); this.unsaved = s === false; if (s?.then) this.saving = Promise.all([this.saving, s]); }
    set(id, code, author = 0) { const p = this.parts.get(id), h = mark(id, code); if (p.h !== h) { Object.assign(p, { code, h, author, rev: p.rev + 1, done: 0 }); this.keep(id, code); } }
    add(id, code) { this.parts.set(id, { rev: 1, owner: 0, author: 0, code, h: mark(id, code) }); }
    give(id, k) { const p = this.parts.get(id); if (p.owner !== k) p.done = 0; p.owner = k; }
    /* 자리를 비운다. to 가 있으면 그 사람과 맡은 구간을 새 자리로 옮긴다 */
    shift(k, to) {
      for (const [id, p] of this.parts) { if (p.owner === k) { if (to) p.owner = to; else this.give(id, 0); } if (p.author === k) p.author = to; }
      for (const a of this.alts) { if (a.k === k) a.k = to || SEATS; if (a.was?.k === k) a.was.k = to || SEATS; }      // SEATS = 나간 친구
      if (to) this.people[to] = this.people[k]; delete this.people[k]; delete this.last[k]; delete this.sig[k]; delete this.heard[k]; this.near.delete(k);
    }
    /* 한 사람은 한 자리만: 다른 자리에서 온 새 글이면 그 자리로 옮기고, 옛 자리의 늦은 글은 버린다 */
    open(i, n, d, id) {
      let v; try { v = JSON.parse(d); } catch { return false; } if (this.foreign(v)) return true; const j = +Object.keys(this.people).find(k => +k !== i && this.people[k].id === v.id), at = this.people[i];
      if (j) { if (n <= (this.last[j] || 0)) return true; if (at && !at.bye) return false; if (at) this.shift(i, 0); this.shift(j, i); }
      return super.open(i, n, d, id);
    }
    take(k, v) {
      const old = this.people[k]; if (old && old.id !== v.id) {
        if (!old.bye) return false;
        this.shift(k, 0);
      }
      const me = this.people[k] ||= { id: v.id, name: v.name, ask: 0, got: {} }; me.bye = v.bye ? 1 : 0;
      for (const [id, base, h, code, e] of v.mine) {
        const p = this.parts.get(id); if (mark(id, code) !== h || (me.got[id] || 0) >= e) continue; me.got[id] = e; if (p?.h === h) continue;
        if (p && p.owner === k && (p.author === k || p.h === base)) this.set(id, code, k); else { this.alts.push({ id, k, code }); this.keep(id, code, true); }                  // 덮어쓰지 않고 «다른 안» 으로
      }
      /* 부탁: 1 맡기 · 0 놓기 · 2 다 했어요 · 3 다시 할게요 · 4 맡은 구간을 t초에서 한 번 더 나누기 · 5 나눈 것을 다시 합치기. 고친 글 다음에 본다 — «다 했어요» 뒤에 또 고쳤으면 다시 «만드는 중» */
      for (const [id, on, no, t] of v.asks) {
        if (me.ask >= no) continue; me.ask = no; const p = this.parts.get(id); if (!p) continue;
        if (on === 1) { if (!p.owner) this.give(id, k); } else if (p.owner === k) { if (on === 0) this.give(id, 0); else if (on > 3) this.oncut?.(id, k, on === 4 ? Number(t) : null); else p.done = +(on === 2 && no > (me.got[id] || 0)); }
      }
      if (v.sig) this.onsig?.(k, v.sig);
    }
    /* 직접 이어진 대원이 말을 걸면: 받고 → 저장하고 → 새 곡을 바로 답한다 */
    async serve(k, p) { const who = this.people[k], id = crc('자리' + p.who); if (!who || who.id !== id && (!who.bye || p.d === undefined)) return null; this.spoke[k] = this.now(); if (p.d !== undefined && !this.open(k, p.n, p.d, id)) return null; await this.saving; if (this.unsaved && !this.over) return null; const d = this.box(); return { n: this.last[k] || 0, out: p.seen[0] === this.n ? {} : { 0: { n: this.n, d } } }; }
    async sync() { const ok = await this.byMail(); if (ok && this.slim) this.sweep(); return ok; }
    /* 모두 직접이면 우편함은 사본만 남기러 뜸하게. 이어져 있어도 3초 말이 없으면 끊긴 친구다 — 곧 우편함으로 다시 두드린다 */
    next() { if (this.unsaved) return 2500; const here = Object.keys(this.people).filter(k => !this.people[k].bye), far = !here.length || here.some(k => !this.near.has(+k) || this.now() - (this.spoke[k] || 0) > 3000); return this.slow(far ? this.dirty ? 50 : this.calm() : 8000); }
  }

  /* ── 대원 */
  class Member extends Side {
    constructor(o) { super(o, o.k || 1 + Math.floor((o.rnd || Math.random)() * 6)); Object.assign(this, { name: o.name || '', parts: new Map(), mine: new Map(o.mine || []), asks: o.asks || [], ask: o.ask || 0, alts: 0, note: {}, rejected: new Map(), boss: o.boss || '', sure: !!o.k, sig: null, fast: null }); }
    pack() { return { id: this.id, boss: this.boss, name: this.name, bye: this.bye, asks: this.asks, sig: this.sig, mine: [...this.mine].map(([id, m]) => [id, m.base, m.h, m.code, m.e]) }; }
    hello() { return { id: this.id, boss: this.boss, bye: this.bye, sig: this.sig }; }
    /* 처음 만난 방장만 따른다: 같은 번호로 다른 사람이 연 방에 내 것을 보내지 않는다 */
    alien(v) { this.met = true; if (v.id && this.boss && v.id !== this.boss) return this.other = true; this.boss ||= v.id || ''; return false; }
    greet(i, v) {
      if (!v.people || !v.sig || this.alien(v)) return; this.people = v.people; this.over = v.over; const me = v.people[this.k]; if (!me) { this.hs = ''; return; }
      if (me.id !== this.id) { this.sure = false; if (!me.bye && me.id !== this.prev) this.busy(); else this.held ||= this.now(); return; }
      this.rejected.clear(); this.held = 0; this.sure = true; if (v.sig[this.k]) this.onsig?.(v.sig[this.k]);
    }
    stamp() { return this.ask = Math.max(this.ask + 1, this.now()); }
    edit(id, code) { const old = this.mine.get(id); this.mine.set(id, { base: old ? old.base : this.parts.get(id)?.h, h: mark(id, code), code, e: this.stamp() }); }
    /* 학생에게 보여 줄 말: 내 파트가 지금 어디까지 갔나 */
    state(id) {
      const n = this.note[id]; if (!this.mine.has(id)) return n ? n.ok ? 'done' : 'alt' : 'same';      // 반영됨 · 다른 안으로 보관 · 고친 것 없음
      if (this.fast) return 'send'; if (this.slim || this.miss > 1) return 'offline'; if (this.age?.[0] > 25) return 'away';                  // 보내는 중 · 인터넷 끊김 · 방장이 자리를 비움
      return this.ways.mail.there === this.n && !this.dirty ? 'box' : 'send';                                                                          // 우편함에 도착해 방장을 기다림
    }
    claim(id, on = 1, t) { this.asks.push([id, on, this.stamp(), ...(t == null ? [] : [t])]); }
    move(taken) { const free = [1, 2, 3, 4, 5, 6].map(i => (this.k + i - 1) % 6 + 1).find(i => i !== this.k && !(this.now() - this.rejected.get(i) < 60000) && !taken(i)); this.full = !free; if (!free) { this.people = {}; return; }      // 다음에는 옛 명단을 믿지 않고 다시 두드려 본다
      this.k = free; this.sent = ''; this.sure = false; this.last = {}; this.heard = {}; this.hs = ''; for (const w of Object.values(this.ways)) { w.there = -1; w.seen = {}; } this.fast = null; }      // 방장 편지도 새 자리에서 다시 읽는다
    busy() { if (this.bye) return; this.sure = false; this.held = 0; this.rejected.set(this.k, this.now()); this.move(i => this.people?.[i] && !this.people[i].bye && this.people[i].id !== this.id); }
    take(i, v) {
      if (this.alien(v)) return true; const prev = this.parts, next = new Map(); for (const [id, rev, owner, h, code, done] of v.parts) { if (mark(id, code) !== h) return false; next.set(id, { rev, owner, h, code, done }); }      // 하나라도 깨졌으면 통째로 다시
      this.parts = next; this.people = v.people; this.about = v.about; this.over = v.over; const me = v.people[this.k];
      if (me && me.id !== this.id) { this.sure = false; if (!me.bye && me.id !== this.prev) this.busy(); else this.held ||= this.now(); return true; } if (!me) { this.sent = ''; return true; }      // 방장 명단에 내가 없으면 편지를 다시 보낸다
      this.rejected.clear(); this.held = 0; this.sure = true;
      const joined = new Set(); for (const [id, on, no] of this.asks) if (on === 5 && no <= me.ask && next.get(id)?.owner === this.k && !next.has(id + 'b') && (!prev.size || prev.has(id + 'b'))) { joined.add(id); joined.add(id + 'b'); }      // 합치기로 함께 처리된 두 구간
      this.ask = Math.max(this.ask, me.ask); this.asks = this.asks.filter(a => a[2] > me.ask);
      for (const [id, m] of this.mine) if ((me.got[id] || 0) >= m.e) { const put = next.get(id)?.h === m.h || joined.has(id); if (!put) this.alts++; if (next.has(id)) this.note[id] = { ok: put, at: this.now() }; else if (put) { delete this.note[id]; this.note[id.slice(0, -1)] = { ok: true, at: this.now() }; } else this.note[id] = { ok: false, at: this.now() }; this.mine.delete(id); }                    // 방장이 저장한 것을 확인
      for (const id of joined) if (!next.has(id)) { if (this.note[id]?.ok) this.note[id.slice(0, -1)] = { ok: true, at: this.now() }; delete this.note[id]; }
      if (v.sig[this.k]) this.onsig?.(v.sig[this.k]);
    }
    /* 직접이 되면 직접, 대답이 없으면 그 자리에서 우편함으로 */
    async sync() {
      if (this.full && this.now() - this.rejected.get(this.k) > 60000) this.busy();      // 가득 찼던 방은 1분마다 다시 두드려 본다
      if (this.held && this.age?.[0] < 15 && this.now() - this.held > 20000) this.busy();      // 나갔던 주인이 같은 순간에 돌아왔으면 다른 자리로
      if (this.fast) { const f = this.fast, r = await f(this.letter(this.ways.fast)); if (this.dead) return false; if (r) { this.read(this.ways.fast, r); if (!this.bye) return 'fast'; } if (this.fast === f) this.fast = null; }
      return await this.byMail() && 'mail';
    }
    /* slim 은 한 계정을 여럿이 쓰니 막 이으려 할 때만 자주 간다. tough = 두 번 넘게 못 이었다 */
    next() { if (this.slim && !this.fast) return this.slow(this.dirty || this.sig && !this.tough && this.now() - this.sig.no < 12000 ? 1000 : this.tough ? 6000 : this.calm()); return this.fast ? 300 : this.slow(this.mine.size || this.asks.length || this.sig || !this.sure ? 1000 : this.calm()); }
  }
  const api = { Host, Member, mailbox, mark, SEATS, BOSS }; if (typeof module !== 'undefined') module.exports = api; else root.Coop = api;
})(typeof window !== 'undefined' ? window : globalThis);
