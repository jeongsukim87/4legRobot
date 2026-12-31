/* 연습용 가짜 컨트롤러와 로봇: USB 없이 상황판과 «놓치면 다시 보내기» 를 눈으로 본다. 신호 약속은 진짜와 같다(docs/메시지.md) */
import { fromHex, toHex } from './signal.js'; import { textOf } from './hex.js';
export class FakeLink {
  constructor({ line, nos = [1, 2, 3, 4], loss = .08 }) { this.line = line; this.loss = loss; this.zero = performance.now() - 4000; this.c = null; this.start = 0; this.bots = nos.map(no => ({ no, run: 0, got: new Map(), role: 0, part: 1, last: 0, born: performance.now() - 5000 - no * 700, late: 0, skipped: 0, mute: 0 })); this.timer = setInterval(() => this.report(), 500); }
  get clock() { return performance.now() - this.zero; }
  say(s, wait = 6) { setTimeout(() => this.timer && this.line(s), wait + Math.random() * 6); }
  async open() {} async close() { clearInterval(this.timer); this.timer = null; }
  hears(b) { return performance.now() > b.mute && Math.random() >= this.loss; }
  /** 이 로봇의 무선을 잠깐 끊어 본다 */
  cut(no, ms = 4000) { const b = this.bots.find(x => x.no === no); if (b) b.mute = performance.now() + ms; }
  send(s) {
    const k = s[0]; if (s === 'HELLO') return this.say('H,BIGSHOW,1,' + Math.round(this.clock)); if (k === 'T') return this.say(`T,${s.slice(1)},${Math.round(this.clock)}`);
    if (k === 'S') { for (const b of this.bots) { b.run = 0; b.got.clear(); b.born = performance.now(); b.last = 0; } this.c = null; return; }
    if (k === 'C') { this.start = +s.slice(1, 13); this.c = fromHex(s.slice(13, 51)); for (const b of this.bots) if (this.hears(b)) this.tick(b); }
    if (k === 'P') { const p = fromHex(s.slice(1, 39)), run = p[0] >> 2 & 15, role = p[0] >> 1 & 1, no = p[1] | (p[2] & 15) << 8, ms = (p[4] | p[5] << 8) * 4 - 2000; for (const b of this.bots) if (this.hears(b) && b.run === run && b.role === role && b.part && !b.got.has(no)) { b.got.set(no, ms); const late = this.clock - this.start - ms; if (p[0] >> 6 === 1 && late > 0 && no) { b.late = Math.max(b.late, late); if (late > 300) b.skipped++; } } }
  }
  tick(b) { const c = this.c, run = c[0] >> 2 & 15; if (run !== b.run) { b.run = run; b.got.clear(); b.skipped = 0; } b.on = c[12] & 1; b.role = (c[8] | c[9] << 8) >> (b.no - 1) & 1; b.part = (c[10] | c[11] << 8) >> (b.no - 1) & 1; b.last = b.role ? c[6] | c[7] << 8 : c[4] | c[5] << 8; }
  report() {
    for (const b of this.bots) {
      if (!this.hears(b)) continue; if (this.c) this.tick(b); const r = new Uint8Array(19), at = this.clock - this.start; let done = 0; for (const [n, ms] of b.got) if (ms <= at) done = Math.max(done, n + 1);
      r[0] = 193 + b.run * 4; r[1] = b.no + b.role * 16 + b.part * 32; r[2] = 16 + (b.on && b.part && b.run ? 3 : 1); r[3] = done & 255; r[4] = done >> 8; r[5] = b.last & 255; r[6] = b.last >> 8; for (let i = 0; i < 40; i++) if (b.last - 1 - i >= 0 && b.got.has(b.last - 1 - i)) r[7 + (i >> 3)] |= 1 << (i & 7);
      r[12] = Math.min(255, b.late / 4); b.late = 0; r[13] = b.skipped & 255; r[17] = Math.min(255, (performance.now() - b.born) / 1000); this.say(`R,${toHex(r)},${-50 - b.no * 2 - Math.round(Math.random() * 4)}`, b.no * 12);
    }
  }
}

/** 연습용 가짜 로봇 한 대(USB). 처음에는 스튜디오 프로그램이 들어 있고, 구우면 hex 안의 값을 그대로 쓴다 */
export class FakeBot {
  constructor({ line, cal }) { this.line = line; this.cal = cal ? cal.slice() : [149, 73, 67, 48, 104, 61, 38, 90, 103, 131, 82, 124]; this.prog = null; }
  async open() { this.up = true; } async close() { this.up = false; }
  say(s, wait = 15) { setTimeout(() => this.up && !this.off && this.line(s), wait); }
  send(s) { if (!this.up || this.off) return; const [k, ...v] = s.split(','), p = this.prog;
    if (k === 'HELLO') this.say(p ? ['HB', 3, p.no, p.role, p.team, ...this.cal].join() : ['HI', 26122301, 200, ...this.cal].join()); else if (!p) this.say('ERR,CMD'); else if (k === 'PING') this.say('OK'); else if (k === 'ACC') this.say(['ACC', 20, -30, -1020].map(x => typeof x === 'number' ? Math.round(x + Math.random() * 8 - 4) : x).join());
    else if (k === 'CALH' || k === 'POSE') { if (k === 'CALH') this.cal = v.map(Number); this.say('OK', k === 'POSE' ? 400 : 120); } }
  async flash(hex, say) { this.off = true; for (let i = 0; i <= 10; i++) { say(`로봇에 넣는 중 ${i * 10}%`); await new Promise(r => setTimeout(r, 120)); } const t = textOf(hex), of = re => re.exec(t)[1]; this.cal = of(/(\d{3}(?: \d{3}){11})/).split(' ').map(Number); this.prog = { no: +of(/RN=(\d\d)/), team: +of(/TEAM=(\d\d)/), role: of(/ROLE=([AB])/) === 'B' ? 1 : 0 }; this.off = false; }
}
