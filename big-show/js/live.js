/* 실시간 공연: 곡 시각에 맞춰 1~2초 앞의 동작을 컨트롤러로 보내고, 로봇들의 보고를 모아 놓친 것을 다시 보낸다.
   시계(now)와 USB(link)는 밖에서 받는다 — 시험에서는 가짜 시계와 가짜 무선으로 돌린다. */
import { MOST, ALL, jobs, motionBytes, lightBytes, clockBytes, readReport, signed, fromHex } from './signal.js';
export const AHEAD = 2000, LEAD = 900;      // 얼마나 앞서 보내나 · 재생을 누르고 음악이 나오기까지 (ms)
const TWINS = 21;                           // 로봇은 0.5초에 한 번 대답한다(8초에 16번). 이보다 잦으면 같은 번호가 두 대다
const WINDOW = 38;                          // 로봇이 한 번에 보고할 수 있는 개수(40)보다 조금 적게

export class Live {
  /** link.send(글줄) · now() = 이 컴퓨터의 ms 시계 */
  constructor({ link, now = () => performance.now(), studio, group = 0 }) { Object.assign(this, { link, now, studio, group }); this.robots = new Map(); this.run = 0; this.on = false; this.tracks = []; this.roles = 0; this.own = null; this.resting = 0; this.part = ALL; this.adjust = 0; this.pings = []; this.pingNo = 0; this.offset = null; this.sentClock = 0; this.lastPing = -1e9; this.clockLine = ''; this.stats = { sent: 0, again: 0 }; this.quiet = 0; this.until = 0; }
  /* own = 공연하지 않는 동안 알려 줄 로봇마다의 역할. 스튜디오 조종기로 넣어 둔 곡을 시작할 때 쓴다 */
  /* ---- 시계 맞추기: 가장 빨리 돌아온 답을 믿는다 ---- */
  ping() { const n = this.pingNo = (this.pingNo + 1) % 1000; this.waitPing = { n, at: this.now() }; this.lastPing = this.now(); this.link.send('T' + n); }
  receive(line) {
    const p = line.split(',');
    if (p[0] === 'T' && p[1] && this.waitPing?.n === +p[1] && /^\d+$/.test(p[2])) { if (this.#fresh(+p[2])) this.pings = []; const at = this.now(), trip = at - this.waitPing.at; this.pings.push({ trip, off: +p[2] - (this.waitPing.at + trip / 2) }); if (this.pings.length > 20) this.pings.shift(); this.offset = this.pings.reduce((a, b) => b.trip < a.trip ? b : a).off; this.trip = trip; this.waitPing = null; if (this.reborn) this.#again(); }
    else if (p[0] === 'H' && p[1] === 'BIGSHOW' && /^\d+$/.test(p[3])) { if (this.#fresh(+p[3])) { this.pings = []; this.waitPing = null; this.offset = +p[3] - this.now(); this.#again(); } else this.link.send('G' + this.group); }
    else if (p[0] === 'R' && /^[\da-f]{38}$/i.test(p[1])) { const r = readReport(fromHex(p[1])); if (r && r.no >= 1 && r.no <= MOST) this.#report(r, /^-\d{1,3}$/.test(p[2]) ? +p[2] : this.robots.get(r.no)?.rssi ?? -60); }
    else if (p[0] === 'B') { if (p[1] === 'AB') this.#halt(); this.onButton?.(p[1]); }
  }
  /* 컨트롤러가 다시 켜졌는가(리셋 단추·전원): 그 시계가 있어야 할 자리보다 뒤에 있다 */
  #fresh(ms) { if (!this.ready || !(ms < this.now() + this.offset - 500)) return false; this.reborn = true; return true; }
  /* 다시 켜진 컨트롤러는 팀 번호도 시계도 잊었다 → 바로 다시 알려 주고 하던 공연을 이어 간다 */
  #again() { this.reborn = false; this.link.send('G' + this.group); this.#clock(true); }
  get ready() { return this.offset !== null; }
  /** 무대에 올린 곡: tls = [A 시간표, B 시간표?], roles·part = 로봇 번호마다 한 비트 */
  load(tls, { roles = 0, part = ALL } = {}) { this.tls = tls; this.roles = roles; this.part = part; if (this.on) this.pause(); }
  /** 곡 시각 t(초)부터 시작. 이 컴퓨터 시계로 «곡 시각 t 가 되는 순간» 을 돌려준다 */
  begin(t, lead = LEAD) {
    const at = this.#from() + lead; this.run = this.run % 15 + 1; this.zero = at - t * 1000; this.from = t; this.stored = 0;
    this.tracks = this.tls.map((tl, k) => ({ k, list: jobs(tl, Math.max(0, t), this.studio, { lead: lead - 250 }), sent: 0, at: [] })); this.on = true; this.lost = new Map(); this.#clock(true); this.tick(); return at;
  }
  /** 로봇에 넣어 둔 곡으로 시작 (컴퓨터는 시계만 알려 준다) */
  beginStored(no, lead = 1500) { const at = this.#from() + lead; this.run = this.run % 15 + 1; this.zero = at; this.stored = no; this.tracks = []; this.on = true; this.#clock(true); return at; }
  /** 음악이 실제로 흐르는 자리에 시계를 맞춘다. t = 지금 로봇이 있어야 할 곡 시각(초) */
  follow(t) { if (!this.on) return; const z = this.now() - t * 1000, d = z - this.zero; if (Math.abs(d) > 60) this.zero = z; else if (Math.abs(d) > 4) this.zero += d * .15; }
  pause() { const stopping = this.on; this.on = false; this.until = 0; this.#clock(true, stopping); }
  /* 새로 시작하는 때. 기본 자세로 가던 중이면 그 끝 시각을 잊고, 비상 멈춤 신호를 뿌리는 동안이면 그것이 끝난 뒤로 잡는다 */
  #from() { this.until = 0; this.late = this.quiet > this.now(); return Math.max(this.now(), this.quiet); }
  /** 기본 자세로 */
  home() { const at = this.#from(); this.on = false; this.run = this.run % 15 + 1; this.zero = at + 300; this.stored = 0; const list = [{ ms: 0, pose: new Array(12).fill(0), sp: 20, delay: 20 }, { ms: 0, sub: 1, data: [0, 0, 0, 0] }, { ms: 0, sub: 6, data: [] }]; this.tracks = [0, 1].map(k => ({ k, list, sent: 0, at: [] })); this.on = true; this.until = at + 1800; this.#clock(true); this.tick(); }
  /** 비상 멈춤: 로봇을 다시 켜서 어떤 동작 중이든 바로 멈춘다 */
  stop() { this.link.send('S'); this.#halt(); }
  #halt() { this.on = false; this.tracks = []; this.until = 0; this.halted = this.now(); this.quiet = this.halted + 1600; }
  get songMs() { return this.now() - this.zero; }
  #clock(force, stopping = false) {
    if (!this.ready || this.quiet > this.now()) return; const start = this.zero + this.offset + this.adjust, b = clockBytes({ run: this.run, ms: this.on ? 0 : this.songMs || 0, last: [this.tracks[0]?.sent || 0, this.tracks[1]?.sent || 0], roles: this.on || this.own === null ? this.roles : this.own, part: this.part & ~this.resting, on: this.on, stored: this.on ? this.stored || 0 : 0 });
    if (!this.on) b.fill(0, 1, 4); const line = 'C' + String(Math.round(this.on ? start : 0)).padStart(12) + signed(b); if (!force && line === this.clockLine && this.now() - this.sentClock < 500) return; this.clockLine = line; this.sentClock = this.now(); this.link.send(line, stopping);
  }
  #send(k, i) { const j = k.list[i], b = (j.pose ? motionBytes : lightBytes)(j, i, this.run, k.k); k.at[i] = this.now(); this.link.send('P' + signed(b)); }
  /** 50ms 마다 부른다 */
  tick() {
    const now = this.now(); if (now - this.lastPing > (this.pings.length < 8 ? 120 : 1000)) { if (this.waitPing && now - this.waitPing.at > 900) this.waitPing = null; if (!this.waitPing) this.ping(); }
    if (this.until && now > this.until) this.pause();
    if (this.quiet > now) return; if (this.late) { this.late = false; this.#clock(true); }      // 비상 멈춤을 뿌리는 동안 보낸 것은 버려진다
    if (this.on) { const ms = this.songMs; let room = 12, more = false;      // 한 번에 몰아 보내지 않는다
      for (const k of this.tracks) { let next = k.next || 0; while (next < k.list.length && k.list[next].ms < ms) next++; k.next = next;
        while (room > 0 && k.sent < k.list.length && k.list[k.sent].ms < ms + AHEAD && k.sent - next < WINDOW) { this.#send(k, k.sent++); room--; more = true; this.stats.sent++; } }
      if (more) this.sentClock = Math.min(this.sentClock, now - 400); }
    if (now - this.sentClock >= (this.on ? 400 : 500)) this.#clock();
  }
  #report(r, rssi) {
    const now = this.now(), old = this.robots.get(r.no), v = { ...r, rssi, seen: now, lost: old?.run === r.run ? old.lost : 0, restarts: (old?.restarts || 0) + (this.on && old && r.up < old.up && now - (this.halted ?? -1e9) > 5000 ? 1 : 0), worst: r.run === old?.run ? Math.max(old.worst, r.late) : r.late, skipped0: old && r.run === old.run && r.up >= old.up ? old.skipped0 : r.skipped, counted: old?.run === r.run ? old.counted : 0 };
    v.heard = [...(old?.heard || []).filter(t => now - t < 8000), now]; v.twins = v.heard.length >= TWINS;
    const bit = 1 << (r.no - 1); if (r.rest) this.resting |= bit; else this.resting &= ~bit;      // 쉰다고 하는 로봇에는 «빠짐»을 먼저 알려야 깨울 수 있다
    if (r.rest && !old?.rest && this.part & bit) { this.part &= ~bit; this.onRest?.(r.no); }      // 로봇의 A+B 로 멈췄다 → 사람이 깨울 때까지 뺀다
    if (this.on && r.run === this.run && !r.part) { const L = this.tracks[r.role]?.list || [], n = L.findIndex(x => x.ms > this.songMs + 1500); v.counted = n < 0 ? L.length : n; }      // 쉬는 동안과 깨어나 따라붙는 동안의 동작은 놓친 것이 아니다
    if (this.on && !this.stored && r.run === this.run && r.part) {
      const k = this.tracks[r.role]; if (k) for (let i = Math.max(0, r.last - WINDOW); i < Math.min(r.last, k.sent); i++) if (!r.got.has(i)) {
        const left = k.list[i].ms - this.songMs; if (left > 25) { if (now - (k.at[i] || 0) > 180) { this.#send(k, i); this.stats.again++; } } else if (i >= v.counted && k.list[i].pose && i > 0) v.lost++;      // 시각이 지났다 = 놓친 동작
      }
      if (k) { let c = v.counted; while (c < r.last && k.list[c]?.ms - this.songMs <= 25) c++; v.counted = c; }
    }
    this.robots.set(r.no, v); this.onRobots?.();
  }
  /** 모든 참여 로봇이 지금까지 보낸 것을 다 받았는가 */
  settled(nos) { return nos.every(n => { const r = this.robots.get(n), k = r && this.tracks[r.role]; return r && r.run === this.run && k && r.last >= k.sent && r.got.size >= Math.min(k.sent, 38); }); }
}
