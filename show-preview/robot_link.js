/* robot_link.js — 시뮬레이터 ↔ 마이크로비트 (USB, WebUSB)
   · RobotLink: 연결 · 굽기 · 한 줄 명령 보내고 OK 받기 · 대기열 앞서 채우기 · RUN/END 보고 받기
   · 연습용 «가짜 로봇»(?mockrobot=1): 마이크로비트 없이 같은 약속(프로토콜)으로 움직이는 흉내 — 화면 시험용
   통신 약속은 설계_로봇실시간연결.md §5, 로봇 쪽은 로봇펌웨어/main.ts [7구역] */
import { createUSBConnection } from '../microbit-connection.js';

const STOP_ACK_FW = 26122401;      /* 이 날짜부터 로봇이 STOP 을 받자마자 답한다 */
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 가짜 로봇 (펌웨어 main.ts 의 [7구역]을 그대로 흉내) ---------- */
class MockRobot {
  constructor(emit) {
    this.emit = l => setTimeout(() => emit(l), 3); this.cal = [144, 83, 78, 45, 100, 58, 38, 95, 103, 136, 82, 119];
    this.tilt = [1.8, -2.4];      // 가짜 기울기(도): [앞이 높으면 +, 왼쪽이 높으면 +] — 시험할 때 바꿔 볼 수 있다
    this.ver = /[?&]mockold=1/.test(location.search) ? 1 : 99999999;      // 시험용: ?mockold=1 이면 예전 로봇 코드(1) — 굽고 나면 최신(가장 큰 날짜로 흉내)
    this.slotE = ''; this.limit = 30; this.q = []; this.running = false; this.fin = false; this.delay = 20; this.t0 = 0; this.busy = false; this.stopFlag = false;
  }
  trigger(input) {
    if(input==='S'&&performance.now()<(this.soundReady||0))return false;
    if(this.waitInput===input){
      this.waitInput=null; this.busy=false;
      this.due=performance.now();
      this.next();
      return true;
    }
    if(!this.running&&!this.q.length&&this.armed?.includes(input)){
      this.armed=null;
      this.emit('EV,'+input);
      return true;
    }
    return false;
  }
  free() { return this.limit - this.q.length; }
  receive(line) {
    const p = line.trim().split(','), c = p[0], num = i => parseFloat(p[i]);
    const mk = globalThis.__mockKind || (/[?&]mockrobot=ctrl/.test(location.search) ? 'ctrl' : 'robot');      // 시험용: 'ctrl' = 가짜 조종기 · 'none' = 코드 없는 마이크로비트 (바꿔 꽂기 시험은 RobotUI.__sim)
    if (mk === 'none') return;
    if (mk === 'ctrl') { if (c === 'CHECK') this.emit('READY'); return; }      // «가짜 조종기»: HELLO 에는 답하지 않고 CHECK 에만 READY      // 시험용 «가짜 조종기»: HELLO 에는 답하지 않고 CHECK 에만 READY
    if (!(c.length === 1 || c === 'SLOTCHK' || c === 'ACC')) this.lastLine = '';
    else if (this.lastLine && this.ver >= 26122301 && line.trim() === this.lastLine) return this.emit('OK,' + num(1) + ',' + this.free());      // 진짜 로봇처럼: 다시 온 줄은 대답만 한다
    if (c === 'HELLO') this.emit('HI,' + this.ver + ',' +      // 시험용: ?mockold=1 이면 예전 로봇 프로그램(버전 1)
       this.limit + ',' + this.cal.join(','));
    else if (c === 'SLOTCHK') {
      let sum = 0;
      for (const ch of this.slotE) sum = (sum * 31 + ch.charCodeAt(0)) % 65521;
      this.emit('EC,' + this.slotE.length + ',' + sum);
      this.emit('OK,0,' + this.free() + ',' + c);
    }
    else if (c === 'RUNE') {
      this.emit('OK,0,' + this.free());
      clearTimeout(this.slotTimer);
      this.slotRun = null;
      const steps = this.slotE.split(';').filter(Boolean).length;
      if (!steps) return;
      const run = this.slotRun = { n: 0, start: performance.now() };
      const advance = () => {
        run.n++;
        const elapsed = Math.round(performance.now() - run.start);
        if (run.n % 8 === 0) this.emit('ST,' + run.n + ',' + elapsed);
        if (run.n === steps) {
          this.emit('SE,12,' + run.n + ',' + elapsed);
          this.slotRun = null;
        } else this.slotTimer = setTimeout(advance, this.delay);
      };
      this.slotTimer = setTimeout(advance, this.delay);
    }
    else if (c === 'BOARD') { if (!this.running) { this.limit = num(1) === 2 ? 200 : 30; this.q = []; } this.emit('OK,0,' + this.free()); }
    else if (c === 'CAL' || c === 'CALH') {
      if (p.length < 13) return this.emit('ERR,CAL');
      if (this.running && c === 'CALH') return this.emit('ERR,BUSY');
      for (let i = 0; i < 12; i++) this.cal[i] = Math.max(0, Math.min(180, num(i + 1)));
      if (c === 'CALH') setTimeout(() => this.emit('OK,0,' + this.free()), 5 * (this.delay + 9.3)); else this.emit('OK,0,' + this.free());
    }
    else if (c === 'DELAY') { const v = num(1); if (v >= 1 && v <= 100) this.delay = v; this.emit('OK,0,' + this.free()); }
    else if(c==='ARM'){
      if(this.ver<26121009)return this.emit('ERR,CMD');
      if(!/^(?:ARM,(?:L|0)|ARM,(?:S|LS),\d+)$/.test(line)||num(2)>255)return this.emit('ERR,ARM');
      this.armed=p[1]==='0'?null:p[1];
      this.emit('ARMED,'+p[1]);
    }
    else if (['W', 'P', 'C', 'B', 'J', 'H', 'M', 'N', 'R', 'U'].includes(c)) {
      if(c==='U'){
        if(this.ver<26121009)return this.emit('ERR,CMD');
        if(!/^U,\d+,(?:L|S,\d+)$/.test(line)||num(3)>255)return this.emit('ERR,U,'+num(1));
      }
      if(c==='M'&&this.ver<26120901)return this.emit('ERR,CMD');
      if(c==='R'){
        if(this.ver<26121006)return this.emit('ERR,CMD');
        const [loop,interval,...frames]=p.slice(2).map(Number);
        if(p.length<5||p.length>9||p.slice(2).some(v=>!/^\d+$/.test(v))||
          loop<1||loop>600000||interval<1||interval>600000||frames.some(v=>v>0x1ffffff))return this.emit('ERR,R,'+num(1));
      }
      if(c==='N'){
        if(this.ver<(p.length===8?26121005:26121004))return this.emit('ERR,CMD');
        if(p.length!==6&&p.length!==8)return this.emit('ERR,N,'+num(1));
      }
      if (this.q.length >= this.limit) return this.emit('ERR,FULL,' + num(1));
      if (c === 'W' && p.length < 15) return this.emit('ERR,W,' + num(1));
      this.q.push({ c, n: num(1), v: p.slice(2).map(Number), input:p[2] }); this.lastLine = line.trim(); this.emit('OK,' + num(1) + ',' + this.free());
      if (this.running && !this.busy) this.next();
    }
    else if (c === 'GO') { if (!this.running) { this.running = true; this.fin = false; this.late = false; this.t0 = performance.now(); this.due = 0; this.next(); } this.emit('OK,0,' + this.free() + ',' + c); }
    else if (c === 'FIN') { this.fin = true; this.emit('OK,0,' + this.free() + ',' + c); if (this.running && !this.busy && !this.q.length) this.next(); }
    else if (c === 'STOP') {
      if (this.slotRun) {
        clearTimeout(this.slotTimer);
        this.emit('SX,12,' + this.slotRun.n + ',' + Math.round(performance.now() - this.slotRun.start));
        this.slotRun = null;
      }
      this.emit('OK,0,' + this.free() + ',STOP');
      this.armed=null; this.waitInput=null;
      this.stopFlag = true; this.q = []; this.running = false; this.busy = false; clearTimeout(this.timer); setTimeout(() => this.emit('STOPPED'), 5 * (this.delay + 9.3)); }
    else if (c === 'ACC') {                    // 가짜 센서: 앞 = -y, 위 = -z (마이크로비트가 얼굴을 위로 놓였을 때), 왼쪽 = -x
      const P = this.tilt[0] * Math.PI / 180, Rr = this.tilt[1] * Math.PI / 180, n = () => Math.round((Math.random() - .5) * 8);
      const f = Math.sin(P), l = Math.sin(Rr), up = Math.cos(P) * Math.cos(Rr);
      this.emit('ACC,' + Math.round(-l * 1000 + n()) + ',' + Math.round(-f * 1000 + n()) + ',' + Math.round(-up * 1000 + n()));
    }
    else if (c === 'SPD') {                    // 가짜 로봇의 속도 단계 (기능 G 와 같은 값)
      const n = parseInt(p[1]); if (n >= 0 && n <= 2) { this.spdStep = n; this.delay = [20, 10, 5][n]; }
      this.emit('SPD,' + (this.spdStep || 0));
    }
    else this.emit('ERR,CMD');
  }
  next() {
    if (!this.running) return;
    if (!this.q.length) { if (this.fin) { this.running = false; this.emit('END'); } else { this.busy = false; if (!this.late) { this.late = true; this.emit('LATE'); } } return; }
    this.late = false; const e = this.q.shift(); this.busy = true;
    this.emit('RUN,' + e.n + ',' + Math.round(performance.now() - this.t0) + ',' + this.free());
    if(e.c==='U'){this.waitInput=e.input;return;}
    let ms = 0; const iter = n => globalThis.iterMs ? globalThis.iterMs(this.delay, n) : this.delay + 2.1 + n * 0.6;      // 화면과 같은 시간표
    if (e.c === 'W') { const sp = Math.max(1, e.v[12]); ms = (Math.floor(sp) + 1) * iter(e.v.slice(0, 12).filter(x => x).length); }
    else if (e.c === 'P') ms = e.v[0]; else if (e.c === 'H') ms = 5 * iter(12);
    ms += globalThis.__mockLag || 0;      /* 시험용: 단계마다 이만큼(ms) 늦는 로봇 흉내 */
    const now = performance.now(); this.due = Math.max(this.due || 0, now - 60) + ms;      /* 브라우저 타이머가 늦는 만큼은 다음 단계에서 되찾는다 (진짜 로봇 시계처럼) */
    this.timer = setTimeout(() => { if(e.c==='W'||e.c==='H')this.soundReady=performance.now()+300; this.busy = false; this.next(); }, Math.max(0, this.due - now));
  }
}

/* ---------- 연결 ---------- */
export class RobotLink {
  constructor(opt = {}) {
    this.mock = !!opt.mock; this.conn = null; this.status = 'Disconnected'; this.board = null; this.deviceId = null; this.buf = '';
    this.handlers = {}; this.waitAck = null; this.waitHello = null; this.waitRun = []; this.queue = []; this.active = null; this.attempt = 0; this.needsHello = false;
    this.free = 0; this.limit = 30; this.tok = 0; this.firmware = null;
  }
  on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); return this; }
  off(ev, fn) { const a = this.handlers[ev]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } return this; }
  /* 끊기면 기다리던 응답을 모두 풀어 준다 — 안 그러면 케이블을 뽑아도 화면이 최대 15초 매달렸다 (공통검토 #169) */
  _flushWaits() {
    this.finishTimedGroup?.resolve(false);
    const a = this.waitAck; this.waitAck = null; if (a) a.rej(new Error('로봇 연결이 끊겼어요'));
    const h = this.waitHello; this.waitHello = null; if (h) h(null);
    const c = this.waitAcc; this.waitAcc = null; if (c) c(null);
    const sp = this.waitSpd; this.waitSpd = null; if (sp) sp(null);
    const w = this.waitRun; this.waitRun = []; w.forEach(f => f());
  }
  emit(ev, d) { (this.handlers[ev] || []).forEach(f => { try { f(d); } catch (e) { console.error(e); } }); }
  setStatus(s) { this.status = s; if (s === 'Disconnected' || s === 'Paused') {
      if(!this.keepLease?.()) void this.dropLease();
      this.writing = null; this.tok++; this.buf = ''; this.firmware = null; this.needsHello = false;
      this._finishTrace("USB 연결 끊김",true); this._flushWaits();
      const err = new Error('로봇 연결이 끊겼어요');
      for (const job of this.queue.splice(0)) { clearTimeout(job.timer); job.reject(err); }
      if (this.active) this.active.reject(err);
      this.active = null;
    } this.emit('status', s); }
  get ready() { return this.status === 'Connected'; }
  get usbDevice() { return this.conn?.getDevice(); }

  async connect(device, transfer=false) {
    if (this.ready) return;
    if (this.conn) void this.disconnect();
    const attempt = ++this.attempt;
    this.setStatus('Connecting');
    try {
      await this.closing;
      if (attempt !== this.attempt) throw new Error('연결을 취소했어요');
      if (this.mock) {
        const robot = new MockRobot(l => { if (this.mockRobot === robot && this.ready) this._onLine(l); });
        if (this.mockRobot) {
          robot.cal = this.mockRobot.cal.slice(); robot.ver = this.mockRobot.ver; robot.slotE = this.mockRobot.slotE;
        }
        this.mockRobot = robot; this.board = 'V2'; this.deviceId = globalThis.__mockDev || 'MOCK-0001';
        await sleep(200); if (attempt !== this.attempt) throw new Error('연결을 취소했어요'); this.setStatus('Connected'); return;
      }
      if (!navigator.usb) throw new Error('이 브라우저는 USB 연결을 지원하지 않아요. 크롬이나 엣지에서 열어 주세요.');
      {
        const conn = this.conn = createUSBConnection({ pauseOnHidden: false });
        // 같은 USB 장치로 다시 엽니다.
        if (device) conn.usbDevice = device;
        await StudioUSB.bounded(conn.initialize());
        if (attempt !== this.attempt || this.conn !== conn) { conn.dispose(); throw new Error('연결을 취소했어요'); }
        conn.addEventListener('status', e => {
          if (conn !== this.conn) return;
          const s = e.status;
          if (s === 'Connected') { if (this.deviceId && (this.status === 'Disconnected' || this.status === 'Paused')) this.setStatus('Connected'); return; }   // 굽기 중 잠깐 끊겼다 라이브러리가 다시 이은 경우
          // 라이브러리는 쓰기 오류를 돌려주기 직전에 Disconnected를 보낸다.
          // 먼저 원래 오류가 명령에 전달돼야 점유 오류를 구별할 수 있다.
          if (s === 'Disconnected' && this.active && this.writing) {
            setTimeout(() => {
              if (this.conn === conn && conn.status === s) this.setStatus(s);
            }, 0);
            return;
          }
          if (this.status !== 'Connecting' || s === 'Disconnected' || s === 'Paused') this.setStatus(s === 'Paused' ? 'Paused' : 'Disconnected');
        });
        conn.addEventListener('serialdata', e => { if (this.conn === conn) this._onData(e.data); });
        conn.addEventListener('serialreset', () => {
          if (this.conn !== conn) return;
          this.buf = '';
          this.emit('log', '직렬 통신 읽기가 끝났어요');
        });
        conn.addEventListener('backgrounderror', e => this.conn === conn && this.emit('log', '백그라운드 오류: ' + (e.error && (e.error.message || e.error.code) || e.error)));
      }
      const selected=this.conn;
      if(this.lease) {
        selected.usbDevice=await StudioUSB.reconnect(this.lease);
        if(attempt!==this.attempt || selected!==this.conn)throw Error('연결을 취소했어요');
      }
      else {
        const lease=await StudioUSB.acquire(selected,this.owner,this.autoMode,transfer,device);
        if(attempt!==this.attempt || selected!==this.conn){
          await StudioUSB.release(lease);
          throw Error('연결을 취소했어요');
        }
        lease.device=selected.usbDevice;
        this.lease=lease;
      }
      this.conn.deviceSelectionMode = this.autoMode ? 'UseAnyAllowed' : 'AlwaysAsk';      // 자동 재연결일 때는 «이미 허용한 기기» 로 선택창 없이 잇는다
      const conn = this.conn;
      const pending = conn.connect().then(() => {
        if (attempt !== this.attempt) return StudioUSB.bounded(conn.disconnect(),1500);
      });
      await StudioUSB.bounded(pending,15000);
      if (attempt !== this.attempt || this.conn !== conn) throw new Error('연결을 취소했어요');
      if (conn.status !== 'Connected') throw new Error('연결 후 상태: ' + conn.status);
      this.board = conn.getBoardVersion(); this.deviceId = conn.getDeviceId();
      if(!this.autoMode && !device)StudioUSB.manualOnly(this.lease,false);
      this.setStatus('Connected');
    } catch (e) {
      if (attempt === this.attempt) await this.disconnect();
      throw e;
    }
  }
  async dropLease() {
    const lease = this.lease;
    this.lease=null;
    if(lease) await StudioUSB.release(lease);
  }
  async disconnect() {
    this.attempt++;
    const conn = this.conn; this.conn = null;
    const lease = this.keepLease?.() ? null : this.lease;
    if(lease)this.lease=null;
    this.setStatus('Disconnected');
    if (conn) {
      try { conn.dispose(); } catch (_) {}
      this.closing = (async () => {
        try { await StudioUSB.bounded(conn.disconnect(),1500); }
        catch (_) { /* 닫기가 멈춰도 다음 연결을 막지 않는다. */ }
        finally { if(lease)await StudioUSB.release(lease); }
      })();
    } else if (lease) await StudioUSB.release(lease);
    await this.closing;
  }

  async reopen(device = this.usbDevice) {
    const closing = this.disconnect(), attempt = this.attempt;
    await closing;
    if (!this.mock && !device) throw new Error('USB 장치를 다시 찾아 주세요');
    await sleep(350);
    if (attempt !== this.attempt) throw new Error('연결을 취소했어요');
    await this.connect(device);
  }

  /* ---------- 받기 ---------- */
  _onData(text) {
    this.buf += String(text ?? '');
    const lines = this.buf.split(/\r?\n/); this.buf = lines.pop() ?? '';
    lines.map(l => l.trim()).filter(Boolean).forEach(l => this._onLine(l));
  }
  _onLine(line) {
    if (this._progress(line) === false) return;
    this.emit('rx', line);
    const p = line.split(','), c = p[0];
    if (c === 'HI') {
      const info = { ver: +p[1], limit: +p[2], cal: p.slice(3, 15).map(Number) };
      this.firmware = info; this.limit = info.limit; if (this.waitHello) { this.waitHello(info); this.waitHello = null; }
    } else if (c === 'OK') {
      const named = this.firmware?.ver >= STOP_ACK_FW && /^(STOP|GO|FIN|SLOTCHK)$/.test(this.waitAck?.cmd);
      if (/^\d+$/.test(p[1]) && this.waitAck && !this.waitAck.armed && this.waitAck.n === Number(p[1]) && ((!named && !p[3]) || !this.waitAck.cmd || p[3] === this.waitAck.cmd)) {      /* 새 로봇 코드는 번호 없는 명령에 이름도 붙여 답한다 — 늦게 온 GO 의 답을 FIN 의 답으로 보지 않는다 */
        if (this.waitAck.cmd === 'STOP') { this.waitAck.received = true; return; }
        this.free = +p[2]; const w = this.waitAck; this.waitAck = null; w.res({ n: +p[1], free: this.free }); }
    } else if (/^ARMED,(?:L|S|LS|0)$/.test(line)) {
      if(this.waitAck?.armed===p[1]){
        const w=this.waitAck; this.waitAck=null; w.res(p[1]);
        this.emit('armed',p[1]);
      }
    } else if (/^EV,[LS]$/.test(line)) {
      this.emit('input',p[1]);
    } else if (c === 'RUN') {
      this.free = +p[3]; this.emit('run', { n: +p[1], ms: +p[2], free: this.free });
      const w = this.waitRun; this.waitRun = []; w.forEach(f => f());
    } else if (c === 'END' || c === 'LATE' || c === 'STOPPED') {
      if (c === 'STOPPED' && this.waitAck?.cmd === 'STOP' && (this.waitAck.received || this.firmware?.ver < STOP_ACK_FW)) {
        const w = this.waitAck; this.waitAck = null; w.res(null);
      }
      if (c === 'STOPPED') this.tok++;      // 로봇 A+B 비상 정지 뒤에도 남은 단계를 계속 보내 다시 움직였다 (공통검토 #81)
      if (c === 'END' && this.finishTimedGroup?.tok === this.tok) this.finishTimedGroup.resolve(true);
      else {
        if (c === 'STOPPED') this.finishTimedGroup?.resolve(false);
        this.emit(c.toLowerCase(), null);
      }
      if (c !== 'LATE') { const w = this.waitRun; this.waitRun = []; w.forEach(f => f()); }
    } else if (c === 'SPD') {
      if (this.waitSpd) { const w = this.waitSpd; this.waitSpd = null; w(+p[1]); }
    } else if (c === 'ACC') {
      if (this.waitAcc) { const w = this.waitAcc; this.waitAcc = null; w({ x: +p[1], y: +p[2], z: +p[3] }); }
    } else if (c === 'ERR') {
      if (this.waitSpd && p[1] === 'CMD') { const w = this.waitSpd; this.waitSpd = null; w('old'); return; }      // 속도 명령을 모르는 예전 로봇 프로그램
      if (this.waitAcc && p[1] === 'CMD') { const w = this.waitAcc; this.waitAcc = null; w('old'); return; }      // 예전 로봇 프로그램은 ACC 를 모른다
      if (this.waitAck) { const w = this.waitAck; this.waitAck = null; w.rej(new Error(line)); } else this.emit('error', line);
    }
  }

  /* ---------- 보내기: 한 줄 보내고 OK 를 기다린다 (수신 버퍼가 작아서 한 줄씩) ---------- */
  /* 새 로봇 코드(26122301 부터)에는 줄 끝에 검사값을 붙인다 — 글자가 빠진 줄을 로봇이 알아채고 버린다 */
  _sign(text) {
    if (!text || !(this.firmware?.ver >= 26122301)) return text;
    let v = 0; for (let i = 0; i < text.length; i++) v = (v * 31 + text.charCodeAt(i)) % 65521;
    return text + '*' + v;
  }
  /* 여러 곳에서 동시에 보내면 글자가 섞이므로 한 번에 하나씩 */
  _write(text, retry = false) {
    const out = (retry ? '\n' : '') + this._sign(text);      // 다시 보낼 때는 줄바꿈을 먼저 — 반만 도착한 줄을 끊어 낸다
    if (this.mock) return this._writeNow(out);
    const conn = this.conn, attempt = this.attempt;
    const previous = this.writing ? StudioUSB.bounded(this.writing,3000) : Promise.resolve();
    const run = previous.then(() => {
      if (this.conn !== conn || attempt !== this.attempt || !this.ready) throw Error('로봇 연결이 끊겼어요');
      return this._writeNow(out);
    }, error => {
      if (this.conn === conn && attempt === this.attempt) void this.disconnect();
      throw error;
    });
    this.writing = run.catch(() => {});
    return run;
  }
  async _writeNow(text) {
    if (this.mock) { this.mockRobot.receive(text.replace(/^\n/, '').replace(/\*\d+$/, '')); return; }
    const conn = this.conn;
    let timer;
    try {
      await Promise.race([conn.serialWrite(text + '\n'), new Promise((_, reject) => {
        timer = setTimeout(() => {
          const message = '로봇 연결이 멈췄어요. 다시 연결해 주세요';
          if (this.conn === conn) {
            if (this.active) this.active.reject(Object.assign(new Error(message), {usbTimeout:true}));
            void this.disconnect();
            this.emit('error', message);
          }
          reject(new Error(message));
        }, 3000);
      })]);
    } finally { clearTimeout(timer); }
  }
  _enqueue(run, first = false) {
    return new Promise((resolve, reject) => {
      const job = { run, resolve, reject };
      // BOARD,2 응답 대기(15초)보다 길게, 줄에서 기다리는 시간만 잰다.
      if (this.active) job.timer = setTimeout(() => {
        if (!this.queue.includes(job)) return;
        reject(Object.assign(Error('로봇 명령 대기 시간이 다 됐어요'), {usbTimeout:true}));
        void this.disconnect();
      }, 20000);
      if (first) this.queue.unshift(job); else this.queue.push(job);
      this._drain();
    });
  }
  async _drain() {
    if (this.active || !this.queue.length) return;
    const job = this.active = this.queue.shift();
    clearTimeout(job.timer);
    try { job.resolve(await job.run()); } catch (err) { job.reject(err); }
    finally { if (this.active === job) { this.active = null; this._drain(); } }
  }
  send(text, ack = true, timeout = 1500, tok) {
    return this._enqueue(async () => {
      if (!this.ready) throw new Error('로봇이 연결되어 있지 않아요');
      if (tok !== undefined && tok !== this.tok) return null;
      const n = /^[WPCBJHMNRU],/.test(text) ? Number(text.split(',')[1]) : 0;
      if (text !== 'STOP' && ack && n === 0 && this.needsHello) {
        const info = await this._hello(1500, tok);
        if (tok !== undefined && tok !== this.tok) return null;
        if (!info) throw new Error('로봇이 대답하지 않아요. 다시 연결해 주세요');
        this.needsHello = false;
      }
      let p = null, timer = null;
      let mine = null;      /* 자기 것만 지운다 — 앞 명령의 타이머가 다음 명령의 대기를 지웠다 (공통검토 #169) */
      if (ack) p = new Promise((res, rej) => { mine = { res, rej, n, tok, cmd: n === 0 ? text.split(',')[0] : null, armed:text.startsWith('ARM,')?text.split(',')[1]:null }; this.waitAck = mine; timer = setTimeout(() => { if (this.waitAck === mine) { this.waitAck = null; if (n === 0) this.needsHello = true; if (mine.received) return res(null); rej(new Error('로봇이 응답하지 않아요: ' + text.slice(0, 30))); } }, timeout); });
      if (p) p.catch(() => {});
      this._traceTx(text);
      this.emit('tx', text);
      const trace = n > 0 && this.watch?.tok === tok ? this.watch : null;
      try {
        await this._write(text);
        if (trace && trace === this.watch) trace.record('USB write complete ' + n + ' bytes=' + (text.length + 1));
      } catch (e) { clearTimeout(timer); if (mine && this.waitAck === mine) this.waitAck = null; if (p) p.catch(() => {}); throw e; }
      if (!p) return null;
      /* 새 로봇 코드: 대답이 늦으면 같은 줄을 다시 보낸다. 로봇은 방금 받은 줄이면 대답만 하고 또 움직이지 않는다.
         예전 로봇 코드: 다시 보내면 두 번 움직이므로, 빈 줄만 보내 묵은 줄을 읽게 한다 (2026-12-23 통신 기록). */
      let kicks = 0, nudge = null;
      const safe = this.firmware?.ver >= 26122301 && (/^[WPCBJHMNRU],/.test(text) || /^(GO|FIN|SLOTCHK)$/.test(text) || (text === 'STOP' && this.firmware.ver >= STOP_ACK_FW));
      const waits = [300, 400, 600, 1000, 1500];
      const kick = () => {
        if (this.waitAck !== mine || mine.received || ++kicks > (safe ? 6 : 50) || (tok !== undefined && tok !== this.tok)) return;
        if (trace && trace === this.watch && (safe || kicks === 1)) trace.record((safe ? 'resend ' : 'nudge ') + n);
        this._write(safe ? text : '', safe).catch(() => {});
        nudge = setTimeout(kick, safe ? waits[kicks] || 1500 : 60);      /* 묵은 줄이 여러 개일 수 있어, 처음 한 번 기다린 뒤에는 빠르게 */
      };
      /* 예전 코드는 한 번 밀리면 다음 줄도 계속 밀린다 — 그때는 바로 밀어 준다 */
      if (safe) nudge = setTimeout(kick, waits[0]);
      else if (!this.mock && !(this.firmware?.ver >= 26122301)) nudge = setTimeout(kick, this.lagging ? 20 : 180);
      try { const r = await p; this.lagging = !safe && kicks > 0;
        if (safe && kicks && n === 0 && this.firmware?.ver < STOP_ACK_FW) await sleep(250);      /* 이름 없이 답하는 코드: 다시 보낸 줄의 늦은 답이 다음 명령에 섞이지 않게 */
        return r; } finally { clearTimeout(timer); clearTimeout(nudge); }
    }, text === 'STOP');
  }

  /* 가속도 센서값 한 번 읽기(mg): {x,y,z} · 못 읽으면 null · 로봇 프로그램이 예전 것이면 'old'. 다른 명령과 섞이지 않게 줄을 선다 */
  acc(timeout = 700) {
    return this._enqueue(async () => {
      if (!this.ready) return null;
      const p = new Promise(res => { this.waitAcc = res; setTimeout(() => { if (this.waitAcc === res) { this.waitAcc = null; res(null); } }, timeout); });
      await this._write('ACC'); return p;
    });

  }

  /* 로봇의 속도 단계(0 느림 · 1 빠름 · 2 더 빠름) 읽기/바꾸기: n 을 주면 바꾼다. 못 하면 null · 예전 로봇 프로그램이면 'old' */
  spd(n, timeout = 900) {
    return this._enqueue(async () => {
      if (!this.ready) return null;
      const p = new Promise(res => { this.waitSpd = res; setTimeout(() => { if (this.waitSpd === res) { this.waitSpd = null; res(null); } }, timeout); });
      await this._write(Number.isInteger(n) ? 'SPD,' + n : 'SPD'); return p;
    });
  }

  /* ---------- 확인 ---------- */
  hello(timeout = 1500) {      // 다른 명령(수평계 ACC 등)과 줄을 선다 — 섞여 보내지면 ERR,CMD 를 «예전 로봇» 으로 잘못 알아 수평계가 꺼졌다 (공통검토 #85)
    return this._enqueue(() => this._hello(timeout));
  }
  async _hello(timeout, tok) {
    if (!this.ready) return null;
    let mine, timer;
    const p = new Promise(resolve => {
      mine = this.waitHello = resolve;
      mine.tok = tok;
      timer = setTimeout(() => resolve(null), timeout);
    });
    try { await this._write('HELLO'); this.emit('tx', 'HELLO'); return await p; }
    finally { clearTimeout(timer); if (this.waitHello === mine) this.waitHello = null; }
  }
  /* 연결 직후: 제어 코드가 있는지 보고, V2 인지 알려 준다. 반환: {ok, info} 또는 {ok:false, why} */
  async handshake(onHello) {
    if (this.board === 'V1') return { ok: false, why: 'v1' };
    const info = await this.hello(); if (!info) return { ok: false, why: 'noresponse' }; onHello?.();
    if (info.limit < 200) await this.send('BOARD,2', true, 15000);     // 200칸을 만드는 데 몇 초 걸려서 넉넉히 기다린다 (이미 200칸이면 다시 보내지 않는다)
    this.limit = 200; info.limit = 200; return { ok: true, info };   // V2 는 200칸
  }
  async setCal(cal, move) { return this.send((move ? 'CALH,' : 'CAL,') + cal.map(v => +v).join(','), true, move ? 2500 : 1500); }

  /* ---------- 굽기 ---------- */
  /* 로봇 프로그램(hex) 속의 «보정문자»(세 자리씩 12개, 예 "144 083 078 …")를 내 값으로 바꾼 hex 글자를 돌려준다.
     같은 길이(47글자)로 제자리에서 바꾸므로 프로그램 모양은 그대로이고 줄 검산값만 다시 계산한다. 못 찾거나 여러 곳이면 실패(잘못된 곳을 고치지 않으려고). */
  static patchCal(text, cal) {
    if (!Array.isArray(cal) || cal.length !== 12) throw new Error('보정값이 12개가 아니에요');
    const nl = text.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    const L = text.split(/\r?\n/); const ents = []; let sec = 0, ela = 0;
    L.forEach((x, li) => {
      if (x.length < 11) return; const n = parseInt(x.substr(1, 2), 16), a = parseInt(x.substr(3, 4), 16), t = x.substr(7, 2);
      if (t === '0A') { sec++; return; } if (t === '04') { ela = parseInt(x.substr(9, 4), 16) * 65536; return; }
      if (t === '00' || t === '0D') for (let k = 0; k < n; k++) ents.push({ sec, addr: ela + a + k, li, pos: 9 + 2 * k, ch: String.fromCharCode(parseInt(x.substr(9 + 2 * k, 2), 16)) });
    });
    const txt = ents.map(e => e.ch).join(''), touched = new Set();
    /* 한 줄 글자(re 에 맞는 12개짜리)를 같은 길이로 want 로 바꾼다 — 한 곳이 아니면 null/오류 */
    const patch = (re, want, must) => {
      const hits = []; let m; re.lastIndex = 0;
      while ((m = re.exec(txt))) { const run = ents.slice(m.index, m.index + m[0].length); if (run.every((e, i) => i === 0 || (e.sec === run[0].sec && e.addr === run[i - 1].addr + 1))) hits.push(run); }
      const okN = hits.length === 1 || (hits.length === 2 && hits[0][0].sec !== hits[1][0].sec);      // V1·V2 겸용 hex 는 칸마다 1곳씩 2곳 — 같은 칸에 2곳이면 어느 쪽인지 몰라 멈춘다 (공통검토 #87)
      if (!okN) { if (must) throw new Error('이 hex 에서 보정문자를 ' + (hits.length ? '여러 곳에서 찾았어요' : '찾지 못했어요')); return false; }
      hits.forEach(run => run.forEach((e, i) => { const b = want.charCodeAt(i).toString(16).toUpperCase().padStart(2, '0'); L[e.li] = L[e.li].substr(0, e.pos) + b + L[e.li].substr(e.pos + 2); touched.add(e.li); }));
      return true;
    };
    patch(/\d{3}( \d{3}){11}/g, cal.map(v => String(Math.max(0, Math.min(999, Math.round(+v)))).padStart(3, '0')).join(' '), true);       // 보정문자
    patch(/[+-]\d{2}( [+-]\d{2}){11}/g, '+00 +00 +00 +00 +00 +00 +00 +00 +00 +00 +00 +00', false);                                         // 미세보정문자 — 오차는 보정문자에 합쳐졌으니 0 으로 (새 로봇 프로그램에만 있다)
    touched.forEach(li => { const x = L[li]; let sum = 0; for (let i = 1; i < x.length - 2; i += 2) sum += parseInt(x.substr(i, 2), 16); L[li] = x.substr(0, x.length - 2) + ((256 - (sum & 255)) & 255).toString(16).toUpperCase().padStart(2, '0'); });
    return L.join(nl);
  }
  /* 코드 칸(1~8·A~G) 15개의 글자를 hex 속 «#칸#.» 자리에 같은 길이(600자)로 끼워 넣는다. slots = { '1': 'W4:2=80;…', …, 'A': '' } — 없는 칸·빈 칸은 비워 둔다(원래 동작) */
  static patchSlots(text, slots, lens = { E: 20000 }) {      // lens: 칸마다 자리 크기(기본 600자, E 는 20000자)
    const nl = text.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    const L = text.split(/\r?\n/); const ents = []; let sec = 0, ela = 0;
    L.forEach((x, li) => {
      if (x.length < 11) return; const n = parseInt(x.substr(1, 2), 16), a = parseInt(x.substr(3, 4), 16), t = x.substr(7, 2);
      if (t === '0A') { sec++; return; } if (t === '04') { ela = parseInt(x.substr(9, 4), 16) * 65536; return; }
      if (t === '00' || t === '0D') for (let k = 0; k < n; k++) ents.push({ sec, addr: ela + a + k, li, pos: 9 + 2 * k, ch: String.fromCharCode(parseInt(x.substr(9 + 2 * k, 2), 16)) });
    });
    const txt = ents.map(e => e.ch).join(''), touched = new Set();
    for (const k of '12345678ABCDEFG') {
      const mark = '#' + k + '#.', at = txt.indexOf(mark);
      if (at < 0 || txt.indexOf(mark, at + 1) >= 0) throw new Error('이 로봇 프로그램에는 코드 칸 ' + k + ' 가 ' + (at < 0 ? '없어요 (예전 버전이에요)' : '여러 곳 있어요'));
      let LEN = (lens && lens[k]) || 600; if (k === 'E' && !/^ *$/.test(txt.substr(at + 4, LEN - 4)) && /^ *$/.test(txt.substr(at + 4, 4000 - 4))) LEN = 4000;      /* 예전 로봇 프로그램(E 칸 4000자)도 그대로 쓴다 */ if (!/^ *$/.test(txt.substr(at + 4, LEN - 4))) throw new Error('이 로봇 프로그램의 코드 칸 ' + k + ' 자리가 달라요 (예전 버전이에요)'); const run = ents.slice(at, at + LEN); if (run.length < LEN || !run.every((e, i) => i === 0 || (e.sec === run[0].sec && e.addr === run[i - 1].addr + 1))) throw new Error('코드 칸 ' + k + ' 자리가 끊겨 있어요');
      const body = String(slots[k] || ''); if (/[^ -~]|\./.test(body)) throw new Error('코드 칸 ' + k + ' 에 쓸 수 없는 글자가 있어요');
      let want = '#' + k + '#' + body + '.'; if (want.length > LEN) throw new Error('코드 칸 ' + k + ' 가 너무 길어요 (' + body.length + '글자, 최대 ' + (LEN - 4) + ')'); want = want.padEnd(LEN, ' ');
      run.forEach((e, i) => { const b = want.charCodeAt(i).toString(16).toUpperCase().padStart(2, '0'); L[e.li] = L[e.li].substr(0, e.pos) + b + L[e.li].substr(e.pos + 2); touched.add(e.li); });
    }
    touched.forEach(li => { const x = L[li]; let sum = 0; for (let i = 1; i < x.length - 2; i += 2) sum += parseInt(x.substr(i, 2), 16); L[li] = x.substr(0, x.length - 2) + ((256 - (sum & 255)) & 255).toString(16).toUpperCase().padStart(2, '0'); });
    return L.join(nl);
  }
  /* MakeCode 가 hex 끝(0x0E 레코드)에 넣어 둔 «원본 코드»(LZMA 압축)를 읽어 edit(files) 로 고친 뒤 다시 써 넣는다.
     → 이 hex 를 MakeCode 에서 열면 고친 코드가 그대로 보인다. files = { 'main.ts': '…', … } (edit 가 직접 바꾼다)
     구조: 매직 8바이트 · JSON 길이(u16) · 압축 길이(u16) · 0 4바이트 · 머리글 JSON · LZMA 덩어리 · 0 채움 (16바이트 줄)
     전역 LZMA(lzma.js)가 필요하다. 원본이 없으면 null 을 돌려준다(코드는 안 바뀐다). */
  static async patchSource(text, edit, level = 3) {
    const LZ = globalThis.LZMA; if (!LZ) throw new Error('lzma.js 를 불러오지 못했어요');
    const nl = text.indexOf('\r\n') >= 0 ? '\r\n' : '\n', L = text.split(/\r?\n/);
    const idx = []; L.forEach((x, i) => { if (x.length > 9 && x.substr(7, 2) === '0E') idx.push(i); });
    if (!idx.length || idx[idx.length - 1] - idx[0] + 1 !== idx.length) return null;
    const bytes = []; idx.forEach(i => { const x = L[i], n = parseInt(x.substr(1, 2), 16); for (let k = 0; k < n; k++) bytes.push(parseInt(x.substr(9 + 2 * k, 2), 16)); });
    const MAGIC = [0x41, 0x14, 0x0e, 0x2f, 0xb8, 0x2f, 0xa2, 0xbb]; if (MAGIC.some((v, i) => bytes[i] !== v)) return null;
    const jl = bytes[8] | (bytes[9] << 8), cl = bytes[10] | (bytes[11] << 8), dec = new TextDecoder();
    const hdr = JSON.parse(dec.decode(Uint8Array.from(bytes.slice(16, 16 + jl)))), comp = bytes.slice(16 + jl, 16 + jl + cl);
    const sg = a => a.map(v => (v > 127 ? v - 256 : v)), un = a => a.map(v => v & 255);
    const full = await new Promise((ok, no) => LZ.decompress(sg(comp), (r, e) => (e ? no(e) : ok(typeof r === 'string' ? r : dec.decode(Uint8Array.from(un(r)))))));
    const meta = full.slice(0, hdr.headerSize), files = JSON.parse(full.slice(hdr.headerSize));
    edit(files); const proj = JSON.stringify(files); hdr.textSize = proj.length;
    const out = await new Promise((ok, no) => LZ.compress(Array.from(new TextEncoder().encode(meta + proj)), level, (r, e) => (e ? no(e) : ok(un(Array.from(r))))));
    const js = Array.from(new TextEncoder().encode(JSON.stringify(hdr)));
    if (out.length > 0xffff || js.length > 0xffff) throw new Error('원본 코드가 너무 커서 hex 에 넣을 수 없어요');
    const pay = MAGIC.concat([js.length & 255, js.length >> 8, out.length & 255, out.length >> 8, 0, 0, 0, 0], js, out);
    while (pay.length % 16) pay.push(0);
    const hx = v => v.toString(16).toUpperCase().padStart(2, '0'), recs = [];
    for (let o = 0; o < pay.length; o += 16) {
      const row = pay.slice(o, o + 16), a = [16, (o >> 8) & 255, o & 255, 0x0e].concat(row); let sum = 0; a.forEach(v => (sum += v));
      recs.push(':' + a.map(hx).join('') + hx((256 - (sum & 255)) & 255));
    }
    L.splice(idx[0], idx.length, ...recs); return L.join(nl);
  }
  /* 유니버설 hex(V1·V2 두 덩어리, 0x0A 표시줄 포함)에서 V2 덩어리만 꺼내 보통 hex 로 바꾼다 — 연결 라이브러리는 보통 hex 만 읽는다 */
  static v2Only(text) {
    const L = text.split(/\r?\n/).filter(x => x.length);
    if (!L.some(x => x.substr(7, 2) === '0A')) return text;
    let at = -1; L.forEach((x, i) => { if (x.substr(7, 2) === '0A' && /^99(03|04|05)/i.test(x.substr(9, 4))) at = i; });
    if (at < 0) throw new Error('이 hex 에는 V2 용 프로그램이 없어요');
    let from = at; if (at > 0 && L[at - 1].substr(7, 2) === '04') from = at - 1;
    const fix = x => { const t = x.substr(7, 2); if (t !== '0D' && t !== '0E') return x;   // 유니버설 hex 의 V2 데이터 줄(0D·0E)을 보통 데이터 줄(00)로
      const body = x.substr(1, 6) + '00' + x.substring(9, x.length - 2); let sum = 0; for (let i = 0; i < body.length; i += 2) sum += parseInt(body.substr(i, 2), 16);
      return ':' + body + ((256 - (sum & 255)) & 255).toString(16).toUpperCase().padStart(2, '0'); };
    // 0E = MakeCode 가 덧붙인 «프로젝트 원본» 칸(굽는 데이터가 아니라 주소가 겹친다), 0A·0B·0C = 구분·빈칸 줄
    return L.slice(from).filter(x => { const t = x.substr(7, 2); return t !== '0A' && t !== '0B' && t !== '0C' && t !== '0E'; }).map(fix).join('\n') + '\n';
  }
  async flash(hexText, onProgress) {
    hexText = RobotLink.v2Only(hexText);
    if (this.mock) { for (let i = 1; i <= 10; i++) { await sleep(150); onProgress && onProgress(i / 10); } globalThis.__mockKind = globalThis.__mockFlashKind || 'robot';      /* 가짜: 굽고 나면 그 코드가 든 마이크로비트 */ globalThis.__mockFlashKind = null; const bytes = hexText.split(/\r?\n/).filter(row => row.slice(7, 9) === '00')
        .map(row => String.fromCharCode(...(row.slice(9, -2).match(/../g) || []).map(hex => parseInt(hex, 16)))).join('');
      this.mockRobot.slotE = /#E#([^.]*)\./.exec(bytes)?.[1] || '';
      this.mockRobot.ver = 99999999; this.firmware = { ver: 99999999, limit: 30, cal: this.mockRobot.cal.slice() }; return; }
    this.firmware = null;
    await this.conn.flash(async () => hexText, { partial: true, progress: p => onProgress && p != null && onProgress(p) });
  }

  /* ---------- 프로그램 실행: 앞서 채우고 로봇 시계로 돈다 ---------- */
  _nextRun(ms) { return new Promise(res => { const f = () => { const i = this.waitRun.indexOf(f); if (i >= 0) this.waitRun.splice(i, 1); res(); }; this.waitRun.push(f); setTimeout(f, ms); }); }      /* 시간이 다 된 것은 목록에서 뺀다 (공통검토 #169) */
  // RUN means execution started. An OK only confirms receipt, never progress.
  _finishTrace(reason, failed = false) {
    const w = this.watch;
    if (!w) return;
    this.watch = null;
    clearInterval(this.waitPing);
    clearTimeout(w.timer);
    this.emit('trace', this._traceItem(w, reason, failed));
  }
  _traceItem(w, reason, failed = false) {
    const summary = reason + ' · 보낸 단계 ' + w.tx + ' · 수신 확인 ' + w.ack + ' · 시작 확인 ' + w.run;
    // A command can be queued hundreds of messages before its RUN report.
    const ids = [...w.times.keys()];
    const at = w.run === '-' ? 0 : ids.indexOf(w.run);
    const focus = ids.slice(Math.max(0, at - 10), at + 11).map(n => {
      const step = w.steps.get(n);
      return (n === w.run ? '▶ ' : '  ') + n + ' | ' + (step?.tx || '전송 기록 없음') +
        ' | ' + (step?.ok || '수신 미확인') + ' | ' + (step?.run || '시작 미확인');
    });
    const text = [w.date, 'FW ' + w.version, summary,
      '', w.run === '-' ? '[첫 단계부터 · 시작 보고 없음]' : '[마지막 시작 확인 단계 앞뒤 최대 10단계]',
      '단계 | 전송 시도 | 수신 확인 | 시작 보고 (완료 여부는 알 수 없음)', ...focus,
      '', '[마지막 시작 보고 전후 통신 각 10건]', ...w.around,
      '', '[최근 통신 최대 120건]', ...w.rows].join('\n');
    return { date:w.date, failed, summary, text };
  }
  _armProgress(w, ms) {
    clearTimeout(w.timer);
    w.timer = null;
    clearInterval(this.waitPing);
    this.waitPing = null;
    const timeout = () => {
      if (this.watch !== w || this.tok !== w.tok) return;
      this._finishTrace('USB 진행 응답 없음 · 정지 요청', true);
      this.stop().catch(() => this.emit('error', 'USB 정지 요청 실패'));
      this.emit('progressTimeout');
    };
    if (ms === Infinity) {
      // 입력 자체는 무기한 기다리되 통신이 연속으로 끊기면 정지한다.
      let missed = 0;
      const ping = this.waitPing = setInterval(async () => {
        if (this.watch !== w || this.tok !== w.tok) { clearInterval(ping); return; }
        const reply = await this.hello(900).catch(() => null);
        if (this.waitPing !== ping) return;
        if (reply) missed = 0;
        else if (++missed >= 2) timeout();
      }, 2500);
      return;
    }
    w.timer = setTimeout(timeout, Math.min(2147483647, 10000 + Math.ceil(ms * 2)));
  }
  _traceTx(text) {
    const w = this.watch;
    if (!w || w.tok !== this.tok) return;
    const [cmd, id, value] = text.split(',');
    if (cmd === 'GO') this._armProgress(w, 0);
    else if (/^[WPCBJHMNRU]$/.test(cmd)) {
      w.tx = Number(id); w.sentAt = performance.now();
      if (cmd === 'P') w.times.set(w.tx, Number(value));
    } else if (cmd !== 'FIN') return;
    const row = w.record('TX ' + cmd + ' ' + (id || ''));
    if (id) w.steps.set(w.tx, { tx: row });
  }
  _progress(line) {
    const w = this.watch;
    if (!w || w.tok !== this.tok) return;
    const [cmd, id, ms, free] = line.split(',');
    if (cmd === 'RUN') {
      // RUN numbers increase within one group. Stale reports must not rewind
      // the screen clock, queue capacity or progress deadline.
      if (!/^\d+$/.test(id) || !w.steps.has(Number(id)) || w.tx === '-' ||
          Number(id) > w.tx || (w.run !== '-' && Number(id) <= w.run) ||
          !/^\d+$/.test(ms) || !/^\d+$/.test(free)) {
        w.record('ignored RUN ' + Number(id));
        return false;
      }
      w.run = Number(id);
      w.runAt = performance.now();
      w.runFree = Number(free);
      // Keep queued steps and the ten most recent predecessors, even across skipped IDs.
      const position = w.positions.get(w.run);
      const pending = this.waitAck;
      if (pending && pending.n === w.tx && w.tx > 0) {
        if (w.run === w.tx) {
          // RUN proves receipt even if the OK frame was lost. Never repeat a relative move.
          w.record('RUN confirms ' + w.tx);
          w.ack = w.tx;
          this.waitAck = null;
          pending.res({ n:w.tx, free:Number(free) });
        } else if (w.checkable === w.tx && performance.now() - w.sentAt >= Math.min(5000, Math.max(350, (Number(w.times.get(w.run)) || 0) + 800)) &&   /* 로봇이 긴 동작 중이면 OK 가 그만큼 늦는다 — 그 동안은 «잃어버렸나?» 하지 않는다 */

                   this.limit - Number(free) === w.positions.get(w.tx) - position - 1 &&
                   Number(free) < this.limit) {
          // One step short while older steps are still queued. Verify via a FIFO read first.
          w.record('queue check ' + w.tx + ' after ' + w.run);
          this.waitAck = null;
          pending.res({ checkQueue:true });
        }
      }
      for (const key of w.steps.keys()) {
        if (w.positions.get(key) >= position - 10) break;
        w.steps.delete(key);
      }
      w.around = w.rows.slice(-10);
      w.follow = 11;
      w.steps.get(w.run).run = w.record('RUN ' + id + ' robotMs=' + Number(ms) + ' free=' + Number(free));
      this._armProgress(w, w.times.get(w.run) || 0);
    } else if (cmd === 'OK' && Number(id) === w.tx) {
      w.ack = Number(id);
      w.steps.get(w.ack).ok = w.record('OK ' + w.ack + ' free=' + Number(ms));
    } else if (['END','STOPPED','ERR','LATE'].includes(cmd)) {
      w.record(cmd + (cmd === 'ERR' ? ' ' + String(id).replace(/[^A-Z]/g,'').slice(0,12) : ''));
      if (cmd === 'LATE' && w.timer === null && w.times.get(w.run) === Infinity) this._armProgress(w, 0);
      if (cmd === 'END' || cmd === 'STOPPED') this._finishTrace(cmd === 'STOPPED' ? '로봇 정지 신호' : '실행 완료', cmd === 'STOPPED');
    }
  }
  async runProgram(lines, { group, queueFree, drive = false, goAfter = 40, tok = ++this.tok, pace = null } = {}) {
    if (tok !== this.tok) return false; let started = false;
    this._finishTrace('새 전송');
    const times = new Map();
    for (const line of lines) {
      const [cmd, id] = line.split(',');
      const estimate = group?.durations?.[id] ?? (cmd === 'W' ? Number(line.split(',')[14]) * 125 : 0);
      times.set(Number(id), cmd === 'U' ? Infinity : estimate);
    }
    const start = performance.now();
    const w = this.watch = {
      steps: new Map(), positions: new Map([...times.keys()].map((id, i) => [id, i])), around: [], follow: 0,
      tok, times, tx: '-', ack: '-', run: '-', rows: [], date: new Date().toISOString(),
      version: this.firmware?.ver || '?',
      record(row) {
        const entry = Math.round(performance.now() - start) + 'ms ' + row;
        if (this.follow > 0) { this.around.push(entry); this.follow--; }
        this.rows.push(entry);
        if (this.rows.length > 700) this.rows.shift();
        return entry;
      }
    };
    try {
      // DELAY already reports the actual queue space. A prior USB session
      // may have queued commands without ever reaching GO.
      if (drive) w.record('manual control steps=' + lines.length + ' preload=3 ahead=8');
      const available = queueFree === undefined
        ? (await this.send('SLOTCHK', true, 1500, tok))?.free : queueFree;
      if (tok !== this.tok || this.watch !== w) return false;
      w.record('queue before start free=' + available + '/' + this.limit);
      if (!Number.isInteger(available) || available < 0 || available > this.limit)
        throw new Error('로봇의 대기열을 확인할 수 없어요. 다시 연결해 주세요.');
      if (available !== this.limit) {
        // BOARD resets only an idle queue. Never start on top of a running queue.
        if (this.limit !== 200 || this.board === 'V1') throw new Error('로봇을 다시 연결해 주세요.');
        const cleared = await this.send('BOARD,2', true, 3000, tok);
        if (tok !== this.tok || this.watch !== w) return false;
        w.record('queue after BOARD free=' + cleared?.free + '/' + this.limit);
        if (cleared?.free !== this.limit || this.free !== this.limit)
          throw new Error('로봇에 이전 동작이 남아 있어요. 멈춘 뒤 다시 눌러 주세요.');
      }
      for (let i = 0; i < lines.length; i++) {
        if (tok !== this.tok) return false;
        while (this.free <= 0) { await this._nextRun(2000); if (tok !== this.tok) return false; if (this.free <= 0 && !started) break; }
        // Manual control: three packets before GO. Follow actual RUN reports
        // rather than filling the queue with the entire action on a single press.
        while (drive && started && (w.run === '-' || i - w.positions.get(w.run) > 8)) {
          await this._nextRun(1000);
          if (tok !== this.tok || this.watch !== w) return false;
        }
        while (pace && started && !pace.room(lines[i])) { await this._nextRun(2000); if (tok !== this.tok) return false; }      /* 음악에 맞출 때는 조금만 앞서 보낸다 — 너무 앞서 보내면 밀린 것을 고칠 수 없다 */
        // Avoid overlapping serial writes with a burst of NeoPixel updates.
        // Only defer if there is a backlog; never alter the robot's motion timings.
        if (started && w.run !== '-' && this.limit - this.free >= 8) {
          const pos = w.positions.get(w.run);
          const shortPause = lines[pos].startsWith('P,') && w.times.get(w.run) <= 100;
          if (lines[pos].startsWith('C,') || (shortPause && lines[pos + 1]?.startsWith('C,'))) {
            const until = performance.now() + 150;
            w.record('LED guard at ' + w.run);
            while (this.limit - this.free >= 8 && performance.now() < until &&
                   (w.positions.get(w.run) === pos || lines[w.positions.get(w.run)]?.startsWith('C,'))) {
              await this._nextRun(Math.max(1, until - performance.now()));
              if (tok !== this.tok || this.watch !== w) return false;
            }
          }
        }
        const packet = pace ? pace.line(lines[i]) : lines[i];
        const id = Number(packet.split(',')[1]);
        w.checkable = started && times.size === lines.length && this.firmware?.ver >= 26121604 ? id : null;
        const reply = await this.send(packet, true, started ? 6000 : 1500, tok);
        w.checkable = null;
        if (reply?.checkQueue && tok === this.tok && this.watch === w) {
          // SLOTCHK reads the saved slot without playing it. OK,0 also reports queue space.
          let probe, late = false;
          try { probe = await this.send('SLOTCHK', true, 6000, tok); }
          catch (e) {
            /* 긴 동작 중이라 질문에 늦게 답하는 것일 수 있다 — 시작 보고가 계속 오면 로봇은 살아 있으니 끊지 않고 더 기다린다 */
            if (!String(e?.message).startsWith('로봇이 응답') || !(performance.now() - (w.runAt || 0) < 4000)) throw e;
            late = true; w.record('SLOTCHK late, robot alive');
          }
          if (tok !== this.tok || this.watch !== w) return false;
          if (w.ack !== id && w.run !== id) {
            // Only a new RUN after the read barrier gives an atomic ID + free count.
            // If a RUN was dropped, a free count alone could cause duplicate motion.
            const before = w.run;
            if (late || (Number.isInteger(probe?.free) && probe.free >= 0 && probe.free < this.limit))
              await this._nextRun(late ? 6000 : 3000);
            if (tok !== this.tok || this.watch !== w) return false;
            const ahead = i - w.positions.get(w.run);
            const queued = this.limit - w.runFree;
            if (w.ack === id || w.run === id || (before !== w.run && queued === ahead && ahead > 0)) {
              w.record('queue confirms ' + id);
              w.ack = id;
            } else if (before !== w.run && queued === ahead - 1 && queued > 0) {
              w.record('retry missing ' + id + ' queued=' + queued);
              await this.send(packet, true, 6000, tok);
            } else {
              throw new Error('로봇의 실행 순서를 확인할 수 없어 멈췄어요.');
            }
          }
        }      /* 로봇은 긴 동작(예: 앉았다 서기 1.5초) 중에는 USB 응답이 늦다 — 달리는 중에는 넉넉히 기다린다 */
        if (tok !== this.tok) return false;
        if (!started && i + 1 >= Math.min(goAfter, lines.length, this.limit - 5)) { if(pace?.beforeGo){const wait=pace.beforeGo;pace.beforeGo=null;await wait();if(tok!==this.tok)return false;} await this.send('GO', true, 1500, tok); if (tok !== this.tok) return false; started = true; }
      }
      if (tok !== this.tok) return false;
      if (!started) { if(pace?.beforeGo){const wait=pace.beforeGo;pace.beforeGo=null;await wait();if(tok!==this.tok)return false;} await this.send('GO', true, 1500, tok); if (tok !== this.tok) return false; }
      await this.send('FIN', true, 1500, tok); return tok === this.tok;
    } catch (error) {
      if (this.watch === w) this._finishTrace('USB 전송 실패 · ' + (error.message?.startsWith('로봇이 응답') ? '수신 확인 시간 초과' : '전송 중단'), true);
      throw error;
    }
  }
  async runTimedProgram(program, pace = null, drive = false, pins = {mask:3}) {
    const tok = ++this.tok;
    for (let i = 0; i < program.length; i++) {
      const group = program[i];
      // GO resets pins. Reserve RUN 0 for setup so source step numbers stay unchanged.
      const lines = pins.mask === 3 ? group.lines : ['J,0,' + pins.mask, ...group.lines];
      for (const line of group.lines) if (line.startsWith('J,')) pins.mask = Number(line.split(',')[2]);
      const goAfter = drive ? 3 : typeof pace?.goAfter === 'function' ? pace.goAfter(lines) : pace?.goAfter ?? (pace ? 16 : 40);
      if (tok !== this.tok) return false;
      const delayAck = await this.send('DELAY,' + group.delay, true, 1500, tok);
      if (tok !== this.tok) return false;
      const queueFree = delayAck?.free;
      if (i === program.length - 1) return this.runProgram(lines, { group, queueFree, tok, pace, drive, goAfter });
      // Firmware applies DELAY immediately. Wait for the previous queue to drain.
      let timer, wait;
      const drained = new Promise(resolve => { wait = this.finishTimedGroup = { tok, resolve }; });
      try {
        if (!(await this.runProgram(lines, { group, queueFree, tok, pace, drive, goAfter }))) return false;
        const timeout = new Promise(resolve => {
          if(!group.waits)timer = setTimeout(() => resolve(null), Math.min(2147483647, group.ms * 2 + 10000));
        });
        const finished = await Promise.race([drained, timeout]);
        if (finished == null) throw new Error('로봇의 앞 동작이 끝났는지 확인하지 못했어요');
        if (!finished) return false;
      } finally {
        clearTimeout(timer);
        if (this.finishTimedGroup === wait) this.finishTimedGroup = null;
      }
    }
    return false;
  }
  async stop() { this._finishTrace('정지 요청'); this.tok++; this.finishTimedGroup?.resolve(false); this.waitRun.splice(0).forEach(wake => wake()); 
    if (!this.ready) return;
    /* 답을 기다리던 앞 명령은 그만 기다린다 — 답이 사라졌을 때 STOP 이 최대 6초 뒤에 나갔다 */
    if (this.waitHello?.tok !== undefined) this.waitHello(null);
    const w = this.waitAck; if (w && w.tok !== undefined) { if (w.n === 0) this.needsHello = true; this.waitAck = null; w.res(null); }
    const sure = !!this.firmware;      // 구형은 STOP 응답 없이 STOPPED만 보낸다.
    try { await this.send('STOP', sure, 2500); }
    catch (e) {
      if (!sure || !this.ready) throw e;
      this.emit('stopUnsure');      /* 여러 번 보내도 답이 없다 — 화면이 «전원을 꺼 주세요» 라고 알린다 */
      throw e;
    }
  }
}
