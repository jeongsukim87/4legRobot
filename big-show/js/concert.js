/* 컨트롤러 하나가 로봇들을 움직인다: 컨트롤러(USB) 연결 · 실시간으로 보내기 · 로봇 상황판. 보내는 방법은 live.js, 컨트롤러 프로그램은 firmware/controller.ts */
import { confirmIdle, $, h, act, btn, toast } from './dom.js'; import { Live } from './live.js'; import { ALL } from './signal.js'; import { FakeLink } from './fake_robots.js'; import { boardHex } from './hex.js'; import { clockWorker, steadyTimers } from './steady.js'; import { keepChip } from './chips.js';
import { prefs } from './store.js';
const sleep = ms => new Promise(r => setTimeout(r, ms)), connect = async () => { if (!navigator.usb) throw new Error('이 브라우저는 USB 를 쓸 수 없어요. 크롬이나 엣지에서 열어 주세요.'); steadyTimers(); const { createUSBConnection } = await import('../vendor/studio/microbit-connection.js'), c = createUSBConnection({ pauseOnHidden: false }); await c.initialize(); return c; };
/* 장치 고르기 창을 열고 잇는다. V1 은 이 프로그램이 돌아가지 않는다 */
const join = async (c, link, used) => {
  try {
    if (globalThis.StudioUSB && navigator.locks) {
      const device = await c.chooseDevice();
      if (link.closed) return;
      const owner = {
        idle: () => link.up && !link.closed && !link.flashing && !link.busy && link.idle(),
        disconnect: async () => {
          link.lost('다른 창에서 이 마이크로비트를 쓰기 시작했어요.');
          await link.closing;
        }
      };
      link.lease = await StudioUSB.acquire(c, owner, false, true, device);
      if (link.closed) return;
    }
    await c.connect();
  } catch (e) {
    if (e.usbConflict) throw e;
    const reason = [e.code, e.name, e.message].join(' ');
    if (/no-device|not.?found|cancel|선택/i.test(reason)) {
      if (used) throw new Error('연결해 둔 마이크로비트는 목록에 안 나와요. 그것을 쓰려면 먼저 «연결 끊기»를 눌러요.');
      throw new Error('마이크로비트를 고르지 않았어요. USB 로 꽂고 다시 눌러 주세요.');
    }
    if (/claim|busy|in-use|reconnect/i.test(reason)) throw new Error('이미 쓰고 있는 마이크로비트예요. 컨트롤러와 로봇을 바꿔 고르지 않았는지 보고, 다른 창(스튜디오·MakeCode)이 쓰고 있으면 그 창을 닫아 주세요.');
    throw e;
  }
  if (c.status !== 'Connected') throw new Error('마이크로비트에 연결하지 못했어요. 케이블을 뺐다 꽂고 다시 눌러 주세요.');
  if (c.getBoardVersion?.() === 'V1') throw new Error('마이크로비트 V2 만 쓸 수 있어요. 이건 V1 이에요.');
};
/* 굽기 도구는 (단계, 0~1) 로 알려 준다. 숫자가 없는 단계도 있다 */
const part = fn => (_, p) => { if (typeof p === 'number') fn(Math.round(p * 100)); };
const links = () => import('../vendor/studio/robot_link.js').then(m => m.RobotLink);
export const readyHex = async name => { const r = await fetch(`firmware/ready/${name}.hex`); if (!r.ok) throw new Error('미리 만든 프로그램 파일을 읽지 못했어요: ' + name); return r.text(); };

/* 연결 중인 기기만 기억한다. «다른 것 고르기»의 제외 목록은 그 한 번만 쓴다. */
const inUse = new Set();
/** USB 로 꽂은 마이크로비트와 글자 줄을 주고받는다 */
export class UsbLink {
  constructor({ line, gone, who = '컨트롤러', stuck = '컨트롤러가 멈췄어요', hide = [], idle = () => true }) { Object.assign(this, { line, gone, idle, who, stuck, hide, out: [], buf: '', busy: false }); }
  async open() {
    const c = await connect(); if (this.closed) { c.dispose?.(); return; }
    c.addEventListener('serialdata', e => { if (this.closed) return; this.buf += e.data; const L = this.buf.split('\n'); this.buf = L.pop().slice(-300); for (const l of L) if (l.trim()) this.line(l.trim()); }); c.addEventListener('serialreset', () => { this.buf = ''; });
    c.addEventListener('status', e => { if (this.up && !this.flashing && (e.status === 'Disconnected' || e.status === 'Paused')) this.lost(this.who + ' 연결이 끊겼어요. 케이블을 보고 다시 연결해 주세요.'); });
    c.setRequestDeviceExclusionFilters([...new Set([...inUse, ...this.hide])].map(serialNumber => ({ serialNumber })));
    try {
      await join(c, this, inUse.size);
      if (this.closed) return;
      this.serial = c.getDevice()?.serialNumber;
      if (this.serial) inUse.add(this.serial);
      this.up = true;
    } finally {
      this.c = c;
      if (!this.up) await this.close();
    }
  }
  lost(m) {
    if (!this.up) return;
    this.up = false;
    this.close();
    this.gone?.(m);
  }
  send(s, stopping = false) { if (!this.up || this.flashing) return; if (this.out.length > 60) this.out = this.out.filter(x => x[0] !== 'T').slice(-40); if (s === 'S') this.out = []; this.out.push(s); if (!this.busy) this.writing = this.pump();
    // 멈춤 신호를 다 쓰기 전에 연결을 끊을 수 있어요.
    if (stopping || s === 'S') this.stopWrite = this.writing;
  }
  async pump() { this.busy = true; while (this.out.length && this.up && !this.flashing) { let t; try { await Promise.race([this.c.serialWrite(this.out.splice(0, 3).join('\n') + '\n'), new Promise((_, no) => { t = setTimeout(() => no(new Error(this.stuck + '. USB 를 뽑았다 다시 꽂고 연결해 주세요.')), 3000); })]); } catch (e) { this.lost(e.message); } finally { clearTimeout(t); } } this.busy = false; }
  async flash(hex, say) {
    this.flashing = true;
    this.out = [];
    try {
      const one = boardHex(hex, await links());
      if (this.closed) throw new Error('연결이 끊겼어요.');
      this.transfer = this.c.flash(async () => one, {
        partial: true, progress: part(n => say(`${this.who}에 넣는 중 ${n}%`))
      });
      await this.transfer;
    } finally {
      this.flashing = false;
      this.buf = '';
    }
  }
  async close(waitForStop) {
    this.closed = true;
    if ((waitForStop || this.stopWrite === this.writing) && this.up && this.busy) {
      // 남은 동작은 빼고 비상 멈춤과 팀 번호, 마지막 시계는 보내요.
      const clock = this.out.findLast(s => s[0] === 'C');
      this.out = this.out.filter(s => s === 'S' || s[0] === 'G' || s === clock);
      await Promise.race([this.writing, sleep(300)]);
      if (this.busy || !this.up) toast('멈춤 신호를 확인하지 못했어요. 로봇이 멈췄는지 봐 주세요.', true);
    }
    this.up = false;
    if (!this.c) return;
    inUse.delete(this.serial);
    this.closing = this.disconnect(this.c);
    this.c = null;
    // 다음 고르기 창은 빨리 열되, USB를 놓기 전에는 다른 창에 넘기지 않는다.
    await Promise.race([this.closing, sleep(300)]);
  }
  async disconnect(c) {
    if (this.flashing && this.transfer) await this.transfer.catch(() => {});
    try { await c.disconnect(); } catch { /* 이미 끊김 */ }
    try { c.dispose?.(); }
    finally { if (this.lease) await StudioUSB.release(this.lease); }
  }
}

const STATE = { 1: ['ok', '준비됨'], 2: ['ok', '넣어 둔 곡'], 3: ['go', '공연 중'] };
export class Concert {
  constructor({ studio, player, roster }) {
    Object.assign(this, { studio, player, roster, link: null, live: null, state: 'off', with: true, out: new Set(), cells: new Map(), el: h('div', { class: 'stack' }), strip: h('div', { class: 'stack' }), board: h('div', { class: 'board' }), adjust: Math.max(-400, Math.min(400, +prefs.getItem('bigshow.adjust') || 0)) });
    this.tune = this.#tune();
    /* 창이 뒤로 가도 멈추지 않는 시계 */
    const w = clockWorker(globalThis, 'setInterval(()=>postMessage(0),40)'), tick = () => { if (!this.live) return; this.live.tick(); if (document.hidden) player.tick(); };
    if (w) { w.onmessage = tick; w.onerror = () => { w.terminate(); setInterval(tick, 40); }; }
    else setInterval(tick, 40);
    setInterval(() => { if (this.live) this.paint(); }, 500); addEventListener('pagehide', () => { if (this.live?.on) this.live.pause(); }); player.live = this; this.paint();
  }
  /** 재생하면 로봇도 움직이는가 */
  get on() { return this.with && !!this.live?.ready; }
  get idle() {
    if (this.live?.on || this.live?.quiet > performance.now()) return false;
    return this.state !== 'flash' && !this.player.playing && !this.player.starting;
  }
  get fake() { return this.link instanceof FakeLink; }
  #line(l) { if (l.startsWith('H,BIGSHOW') && this.hello) this.hello('ctrl'); else if (/^H[BI],/.test(l)) this.hello?.(l); else this.live?.receive(l); }
  async open(fake, hide = []) {
    if (this.state === 'opening') return;
    const closing = this.close(); this.state = 'opening'; this.paint(); await closing; if (this.state !== 'opening') return;
    const line = l => this.#line(l);
    const link = this.link = fake ? new FakeLink({
      line, nos: this.roster().length ? this.roster().map(r => r.no) : [1, 2, 3, 4]
    }) : new UsbLink({
      line, hide, idle: () => this.idle,
      gone: m => {
        if (this.link !== link) return;
        toast(m, true);
        this.close();
        this.onLost?.();
      }
    });
    try { await link.open(); if (this.link === link) await this.#start(3000); } catch (e) { if (this.link !== link) return; await this.close(); throw e; }
  }
  async #start(wait) {
    const link = this.link; if (!link) return;
    const hi = new Promise(ok => { this.hello = ok; }), end = Date.now() + wait; let found = null; while (!found && Date.now() < end && this.link === link) { link.send('HELLO'); found = await Promise.race([hi, sleep(400).then(() => null)]); }
    if (this.link !== link) return; this.hello = null;
    if (found !== 'ctrl') { this.state = found ? 'robot' : 'empty'; if (found) { const a = found.split(','); this.other = { no: a[0] === 'HB' ? +a[2] : 0, cal: a.slice(-12).join(', ') }; } this.paint(); return; } keepChip(this.link.serial, { ctrl: true }); this.link.send('G' + 4 * this.team); const live = this.live = new Live({ link: this.link, studio: this.studio, group: 4 * this.team }); live.adjust = this.adjust; live.part = this.part; live.own = this.roles; live.onButton = b => this.onButton?.(b); live.onRest = no => { this.out.add(no); toast(`${no}번 로봇을 로봇 단추로 멈췄어요. 다시 부르려면 «깨우기»나 그 로봇 칸을 눌러요`, true); this.paint(); };
    for (const end = Date.now() + 3000; !live.ready && this.live === live && Date.now() < end;) await sleep(30);      // 시계를 맞춘 다음에야 «연결됨» — 그 전에 공연을 누르면 화면에서만 움직인다
    if (this.live !== live) return; if (!live.ready) throw new Error('컨트롤러가 대답하지 않아요. USB 를 뽑았다 꽂고 다시 연결해 주세요.'); this.state = 'on'; this.paint(); toast(this.fake ? '가짜 로봇으로 연습해요' : '컨트롤러를 연결했어요');
  }
  async close() {
    const l = this.link, moving = !!this.live?.on;
    if (this.player.playing || this.player.starting) this.player.pause();
    if (this.live?.on) this.pause();
    this.link = this.live = null; this.state = 'off'; this.paint(); await l?.close(moving);
  }
  byTeam = new Map();
  get team() { return this.team_ || 0; }
  set team(v) {
    if (v === this.team_) return;
    this.byTeam.set(this.team, this.out); this.team_ = v; this.out = this.byTeam.get(v) || new Set();
    if (this.live) {
      if (this.live.on) this.pause();
      this.live.robots.clear(); this.live.resting = 0; this.live.part = this.part; this.live.group = 4 * v;
    }
    this.link?.send?.('G' + 4 * v); this.live?.pause();
  }
  /* ---- 재생기가 부르는 것 ---- */
  get roles() { return this.roster().reduce((m, r) => m | (r.role === 'B' ? 1 << (r.no - 1) : 0), 0); }
  begin(t) { const roles = this.player.tracks.length > 1 ? this.roles : 0; clearTimeout(this.endT); this.live.load(this.player.tracks.map(k => k.tl), { roles, part: this.part }); return this.live.begin(t); }
  get part() { let p = ALL; for (const n of this.out) p &= ~(1 << (n - 1)); return p; }
  follow(t) { this.live?.follow(t); } pause() { clearTimeout(this.endT); this.live?.pause(); }
  finish() { const run = this.live?.run; this.endT = setTimeout(() => { if (this.live && this.live.run === run && !this.player.playing) this.live.pause(); }, 1800); }      // 끝난 뒤 기본 자세로 돌아갈 때까지 조금 더
  stop() { this.live?.stop(); if (this.player.playing || this.player.starting) this.player.pause(); toast('비상 멈춤은 무선이에요. 모두 멈췄는지 눈으로 확인해요', true); }
  home() { if (this.player.playing || this.player.starting) this.player.pause(); this.live?.home(); if (this.state === 'on') toast('로봇들이 기본 자세로 서요. 손가락을 떼요'); }
  toggle(no) { this.out.has(no) ? this.out.delete(no) : this.out.add(no); if (this.live) { this.live.part = this.part; } this.paint(); }
  /* ---- 상황판 ---- */
  robots() { const now = performance.now(), roster = this.roster(), seen = this.live?.robots || new Map(), nos = [...new Set([...roster.map(r => r.no), ...seen.keys()])].sort((a, b) => a - b); return nos.map(no => { const r = seen.get(no), here = r && now - r.seen < 2500, L = this.live, name = roster.find(x => x.no === no)?.name || '';
    const [cls, say] = this.out.has(no) ? ['rest', '쉬어요'] : !here ? ['bad', r ? '응답 끊김' : '응답 없음'] : r.twins ? ['bad', '번호 겹침'] : !r.part ? ['rest', '쉬어요'] : L.on && r.run !== L.run ? ['wait', '따라오는 중'] : STATE[r.state] || ['wait', '켜는 중']; return { no, name, here, cls, say, r }; }); }
  /** 같은 번호가 든 로봇이 두 대면 춤은 같이 추지만 대답이 섞여, 놓친 동작을 다시 보내 줄 수 없다 */
  get twins() { const no = this.robots().filter(b => b.here && b.r.twins).map(b => b.no + '번'); return no.length ? `${no.join(', ')}이 든 로봇이 두 대예요. 로봇 화면에 나온 숫자를 보고, 한 대에 다른 번호를 넣어 주세요` : ''; }
  /** 공연을 시작하기 전에 알려 줄 것. 없으면 '' */
  get before() { if (this.state !== 'on') return '컨트롤러가 연결되지 않아 화면에서만 움직여요'; const bots = this.robots(); if (!this.with) return `화면 위쪽 «🤖 ${bots.filter(b => b.here).length}/${bots.length}대» 단추가 꺼져 있어 화면에서만 움직여요`; if (this.twins) return this.twins; const off = bots.filter(b => !b.here && !this.out.has(b.no)).map(b => b.no + '번'); if (off.length) return `${off.join(', ')} 로봇이 응답하지 않아요. 전원을 봐 주세요`; const list = this.roster(), more = list.length ? bots.filter(b => b.here && !this.out.has(b.no) && !list.some(r => r.no === b.no)).map(b => b.no + '번') : []; return more.length ? `등록하지 않은 ${more.join(', ')} 로봇도 함께 움직여요. 빼려면 그 로봇 칸을 눌러 쉬게 해요` : ''; }
  /** 이 로봇에서 눈여겨볼 것 */
  note({ r }) { return !r ? '' : [r.lost && `놓침 ${r.lost}`, r.worst > 80 && `늦음 ${Math.round(r.worst / 50) * 50}ms`, r.rssi < -85 && '신호 약함', r.restarts && `다시 켜짐 ${r.restarts}`].filter(Boolean).join(' · '); }
  paint() {
    if (this.live) this.live.own = this.roles;
    const on = this.state === 'on', bots = on ? this.robots() : [], here = bots.filter(b => b.here).length;
    const status = [this.state, here, bots.length, this.with, this.fake, this.on].join();
    if (status !== this.status) {
      this.status = status;
      $('liveGrp').hidden = !on;
      if (on) { $('liveSay').textContent = `🤖 ${here}/${bots.length}대`; $('liveSay').classList.toggle('on', this.with); $('liveSay').setAttribute('aria-pressed', this.with); $('liveSay').setAttribute('aria-label', `로봇 ${here}/${bots.length}대 — ${this.with ? `${this.fake ? '가짜' : '진짜'} 로봇도 함께 움직임` : '화면에서만 움직임'}`); }
      this.player?.syncLive?.(this.on);
    }
    const key = this.state + (this.state === 'off' && !this.roster().length ? ':empty' : ''); if (key !== this.key) { this.key = key; this.frame(); } this.onPaint?.();
    const line = on ? `${this.fake ? '가짜 로봇' : '로봇'} ${here}/${bots.length}대 응답` + (this.with ? '' : ' · 화면에서만 재생') : this.state === 'opening' ? '연결하는 중…' : this.state === 'flash' ? '프로그램을 넣는 중…' : '연결 안 됨 · 지금은 화면에서만 움직여요'; if (this.lineEl.textContent !== line) this.lineEl.textContent = line; if (!on) return;
    const say = this.twins ? '⚠ ' + this.twins : !bots.length ? '로봇을 켜면 아래에 나타나요.' : `로봇 ${here}/${bots.length}대가 응답해요` + (here === bots.length && bots.some(b => b.r?.lost) ? ' · 놓친 동작은 건너뛰고 다음 동작부터 저절로 이어가요' : ''); if (this.sayEl.textContent !== say) this.sayEl.textContent = say;
    const list = this.roster(), registered = bots.filter(b => list.some(r => r.no === b.no));
    const next = this.onShow && list.length && registered.every(b => b.cls === 'ok') ? 'show' :
      !this.fake && registered.some(b => !b.here && b.cls === 'bad') ? 'power' : '';
    if (next !== this.next) {
      this.next = next;
      this.nextEl.hidden = !next;
      this.nextEl.replaceChildren(...(next === 'show' ? [btn('🎪 공연하러 가기', () => this.onShow(), 'pri big')] :
        next === 'power' ? [h('p', { class: 'small' }, '몸통을 받치고 관절에서 손을 뗀 뒤 배터리를 켜요. 다리가 꺾이거나 떨리면 바로 꺼요.')] : []));
    }
    const kids = bots.map(b => { let c = this.cells.get(b.no); if (!c) { const el = h('button', { type: 'button', class: 'bot', onclick: () => this.toggle(b.no) }); this.cells.set(b.no, c = { el }); } const out = this.out.has(b.no), note = this.note(b), text = JSON.stringify([b.cls, b.say, b.name, note, out]);
      if (c.text !== text) { c.text = text; c.el.className = 'bot ' + b.cls; c.el.setAttribute('aria-pressed', out); const why = out ? '눌러서 다시 공연에 넣기' : '눌러서 이 로봇만 쉬게 하기'; c.el.title = `${b.no}번 ${b.name} — ${why}`; c.el.setAttribute('aria-label', `${b.no}번 ${b.name || '로봇'} ${b.say}${note ? ', ' + note : ''} — ${why}`); c.el.replaceChildren(h('span', { class: 'no' }, b.no), h('span', { class: 'say' }, b.say), note ? h('small', {}, note) : ''); } return c.el; });
    if (kids.length !== this.board.children.length || kids.some((k, i) => this.board.children[i] !== k)) this.board.replaceChildren(...kids);
  }
  /** 파일에서 불러온 «음악과 로봇 어긋남» */
  setAdjust(v) { this.adjust = v; prefs.setItem('bigshow.adjust', v); if (this.live) this.live.adjust = v; const open = this.tune.open; this.tune = this.#tune(); this.tune.open = open; this.frame(); }
  #tune() {
    const out = h('span', { style: 'min-width:48px' }, this.adjust + 'ms'), bar = h('input', { type: 'range', min: -400, max: 400, step: 10, value: this.adjust, 'aria-label': '음악과 로봇 어긋남', style: 'flex:1;min-width:90px', oninput: () => { this.adjust = +bar.value; prefs.setItem('bigshow.adjust', this.adjust); if (this.live) this.live.adjust = this.adjust; out.textContent = this.adjust + 'ms'; this.onAdjust?.(); } });
    return h('details', { class: 'tune' }, h('summary', {}, '음악과 로봇이 어긋나면'), h('div', { class: 'row small' }, bar, out), h('p', { class: 'small dim' }, '로봇이 음악보다 빠르면 오른쪽, 늦으면 왼쪽으로 옮겨요. 공연장 스피커에 맞춰 한 번만 맞추면 모든 곡에 똑같이 쓰여요.'));
  }
  /* 컨트롤러 칸(로봇 탭)과 한 줄 상태(공연 탭) */
  frame() {
    const on = this.state === 'on', noUsb = !navigator.usb, usb = (cls = 'big') => btn(this.state === 'opening' ? '연결하는 중…' : '🔌 컨트롤러 연결', () => this.open(), cls, { disabled: this.state === 'opening' || noUsb }); this.cells.clear(); this.board.replaceChildren(); this.sayEl = h('p', { class: 'small', role: 'status' }); this.lineEl = h('span', { class: 'grow small' });
    if (this.addRobot) this.addRobot.classList.toggle('pri', !this.roster().length && !['empty', 'robot'].includes(this.state));
    this.next = '';
    this.nextEl = h('div', { class: 'stack', hidden: true });
    this.practice ||= h('details', { class: 'tune' }, h('summary', {}, '연습 도구'),
      btn('📵 1번을 4초 끊어 보기', () => { this.link.cut(this.link.bots[0].no); toast('1번 로봇의 무선을 4초 끊었어요. 다시 들리면 다음 동작부터 이어가요.'); }));
    const put = (label, cls) => btn(label, async () => {
      if (this.state === 'robot' && !confirmIdle('이 마이크로비트의 로봇 프로그램과 보정값이 지워져요. 컨트롤러로 바꿀까요?')) return;
      const link = this.link;
      this.state = 'flash';
      this.paint();
      try {
        await link.flash(await readyHex('controller'), toast);
        if (this.link !== link) return;
        toast('컨트롤러를 다시 켜는 중…');
        await sleep(1500);
        if (this.link !== link) return;
        await this.#start(7000);
        if (this.link === link && this.state !== 'on') throw new Error('컨트롤러가 대답하지 않아요. USB 를 뽑았다 꽂고 다시 연결해 주세요.');
      } catch (e) {
        if (this.link === link) await this.close();
        throw e;
      }
    }, cls), o = this.other;
    const panel = short => ({ off: [(!short || noUsb) && h('p', { class: 'small dim' }, noUsb ? 'USB 연결은 컴퓨터 크롬·엣지에서만 돼요. 여기서는 가짜 로봇으로 연습할 수 있어요.' : '로봇에 끼우지 않은 마이크로비트를 USB로 꽂고 눌러요.'), h('div', { class: 'row' }, usb((!noUsb && (short || this.roster().length)) ? 'pri big' : 'big'), btn('🎮 가짜 로봇으로 연습', () => this.open(true), noUsb && (short || this.roster().length) ? 'pri big' : 'big'))], opening: [h('div', { class: 'row' }, usb())], flash: [h('p', { role: 'status' }, '컨트롤러 프로그램을 넣는 동안 USB를 빼지 않아요.')],
      empty: [h('p', {}, '컨트롤러로 쓸 마이크로비트가 맞나요? 프로그램을 넣으면 안에 있던 프로그램은 지워져요.'), h('div', { class: 'row' }, put('⬇ 컨트롤러 프로그램 넣기', 'pri big'), btn('연결 끊기', () => this.close(), 'big'))],
      robot: this.state === 'robot' ? [h('p', {}, h('b', {}, o.no ? `${o.no}번 로봇이에요.` : '스튜디오 로봇 프로그램이 들어 있어요.'), ' 컨트롤러로 쓸 다른 마이크로비트를 골라요.'), h('details', { class: 'tune' }, h('summary', {}, '이 안의 보정값'), o.cal), h('div', { class: 'row' }, btn('🔌 다른 것 고르기', () => this.open(false, [this.link.serial].filter(Boolean)), 'pri big'), put('이것을 컨트롤러로 바꾸기', 'big'), btn('연결 끊기', () => this.close(), 'big'))] : [],
      on: [h('div', { class: 'row' }, h('span', { class: 'dot ok' }), h('b', { class: 'grow' }, this.fake ? '가짜 로봇으로 연습 중' : '컨트롤러 연결됨'), btn('연결 끊기', () => this.close(), 'small')), this.sayEl, this.nextEl,
        h('div', { class: 'row' }, btn('↺ 로봇 기본 자세', () => this.home(), '', { title: '연결된 진짜 로봇들을 기본 자세로 세워요' })), this.fake && this.practice] }[this.state].filter(Boolean)); this.el.replaceChildren(...panel());      // 공연 탭에서도 바로 연결한다 — 공연 중에 끊겨도 그 자리에서 다시 잇는다
    this.strip.replaceChildren(...[h('button', { type: 'button', class: 'hubLine', title: '컨트롤러와 로봇 보러 가기', onclick: act(async () => this.onVisit?.()) }, h('span', { class: 'dot' + (on ? ' ok' : '') }), h('b', {}, '컨트롤러'), this.lineEl, h('span', { 'aria-hidden': 'true' }, '›')), ...(on ? [this.board, this.tune] : panel(true))].filter(Boolean));
  }
}
