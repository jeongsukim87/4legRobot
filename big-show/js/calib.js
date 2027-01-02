/* 🎚 보정(로봇 한 대 화면) — 스튜디오 보정 탭과 같은 순서·같은 말로 기본 자세를 맞추고, 맞춘 값을 로봇 프로그램과 함께 넣는다.
   로봇 쪽 약속은 firmware/show_cal.ts. 스튜디오 프로그램이 든 로봇을 꽂으면 그 안의 보정값을 읽어 온다. */
import { confirmIdle, $, h, btn, toast } from './dom.js'; import { UsbLink, readyHex } from './concert.js'; import { FakeBot } from './fake_robots.js'; import { okCal } from './generate.js'; import { robotHex } from './hex.js'; import { chipOf, keepChip, twinOf } from './chips.js';
import { prefs } from './store.js'; import { Overlay, Level } from './calib_aid.js';
const LEGS = [['앞왼쪽', [3, 2, 1]], ['앞오른쪽', [6, 5, 4]], ['뒤왼쪽', [9, 8, 7]], ['뒤오른쪽', [12, 11, 10]]], JOINT = ['허리', '허벅지', '무릎'], HORN = 18, KEEP = 'bigshow.cal', PUT = 'bigshow.put', FW = 3;      // 서보 혼 한 칸 = 18° (MG90S 20톱니)
/* 이 컴퓨터에서 확인한 «로봇 안에 든 것». 번호·역할·팀·보정값이 지금과 다르면 다시 넣어야 한다 */
const stamp = r => [FW, r.no, r.role, r.team, ...r.cal.map(Math.round)].join(), putAll = () => { try { return JSON.parse(prefs.getItem(PUT)) || {}; } catch { return {}; } };
export const putDone = r => prefs.setItem(PUT, JSON.stringify({ ...putAll(), [r.no]: stamp(r) }));
/** 'same' 그대로 들어 있음 · 'old' 다시 넣어야 함 · '' 모름 */
export const putState = r => { const p = putAll()[r.no]; return !p ? '' : p === stamp(r) ? 'same' : 'old'; };
const zero = Array(12).fill(0), nameOf = i => { const [n, s] = LEGS.find(([, s]) => s.includes(i + 1)); return `${n} ${JOINT[s.indexOf(i + 1)]}`; }, sleep = ms => new Promise(r => setTimeout(r, ms)), same = (a, b) => a.every((v, i) => Math.round(v) === Math.round(b[i]));
/* 점검 자세: 앉기 · 앞다리 하나씩 들기 (스튜디오와 같은 숫자) */
const CHECK = [['앉기', [20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0]], ['앞오른쪽 다리 들기', [0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0]], ['앞왼쪽 다리 들기', [20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]];
const STEPS = [
  ['준비', null, 'iso', '몸통을 받치고 관절에서 손을 뗀 뒤 배터리를 켜요. 로봇이 기본 자세로 서요. 다리가 꺾이거나 떨리면 바로 꺼요.'],
  ['허리', 0, 'top', '위에서 보며 주황색 허리 4개를 화면과 똑같이 맞춰요.'],
  ['허벅지', 1, 'side', '옆에서 보며 주황색 허벅지 4개를 화면과 똑같이 맞춰요.'],
  ['무릎', 2, 'side', '옆에서 보며 주황색 무릎 4개를 화면과 똑같이 맞춰요.'],
  ['점검', null, 'iso', '몸통을 받치고 관절에서 손을 떼요. 앉기와 앞다리 들기가 화면과 같은지 봐요. 다르면 앞 단계에서 다시 맞춰요.'],
];

export class Calib {
  constructor({ stage, concert, std, store, redraw, view, fake }) {
    Object.assign(this, { undos: [], redos: [], need: null, saved: null, focusLeg: null, nameOf, tools: h('div', { class: 'row', hidden: true }), savedBox: h('div', { class: 'row', hidden: true }), stage, concert, std, store, redraw, view, fake, state: 'off', link: null, step: 0, joint: null, follow: true, stood: false, extra: zero, busy: Promise.resolve(), head: h('div', { class: 'stack' }), chip: h('span', { role: 'status' }), steps: h('div', { class: 'stack', style: 'scroll-margin-top:22px' }), grid: h('div', { class: 'calGrid' }), warn: h('div', { class: 'stack' }) });
    this.fold = h('details', { class: 'tune' }, h('summary', {}, '관절 숫자 12개 보기'), this.grid);
    this.numbers = h('div', { hidden: true });
    this.nav = h('div', { class: 'row' });
    this.motion = h('p', { class: 'small', hidden: true }, '값을 바꾸면 진짜 로봇이 바로 움직여요.');
    this.grid.append(this.motion);
    this.followBox = h('label', { class: 'row small', title: '끄면 화면 로봇은 목표 모양 그대로 있어요' }, h('input', { type: 'checkbox', checked: this.follow, onchange: e => { this.follow = e.target.checked; this.show(); } }), '화면 로봇도 같이 움직이기 (방향 확인용)');
    let k = null; try { k = JSON.parse(prefs.getItem(KEEP)); } catch { /* 없음 */ } const { from, ...was } = k || {}; this.from = from; this.robot = okCal(was.cal) ? was : this.fresh(); this.rows = [];
    this.undoB = btn('↶ 되돌리기', () => this.undo(), 'small', { title: 'Ctrl+Z' }); this.redoB = btn('↷ 다시 하기', () => this.undo(true), 'small', { title: 'Ctrl+Y' }); this.tools.append(this.undoB, this.redoB);
    this.savedBox.append(h('p', { class: 'small grow' }, '저장한 값과 달라요.'), btn('저장한 값으로', () => { if (this.replace(this.saved)) toast('저장한 값을 불러왔어요'); }, 'small'));
    this.pullB = btn('🤖 로봇에 있던 값 가져오기', () => { if (this.replace(this.had)) toast('로봇에 있던 값을 가져왔어요. 저장해야 남아요'); }, 'small', { hidden: true, title: '이 로봇을 연결했을 때 들어 있던 보정값이에요' });
    this.level = new Level(this);
    for (const [leg, servos] of LEGS) this.grid.append(h('div', { class: 'calLeg' }, h('b', {}, leg + ' 다리'), servos.map((s, j) => this.#row(s - 1, j)))); setInterval(() => this.#ping(), 1500);
  }
  fresh() { return { no: null, name: '', role: 'A', cal: this.std.slice(), dirty: false }; }
  get cal() { return this.robot.cal; }
  get active() { return document.body.dataset.tab === 'cal'; }
  get ready() { return this.state === 'on'; }
  /** 지금 화면에서 값을 바꿔도 되는가 */
  get touchable() { return this.active && !this.asking && !this.flashing && !this.checking; }
  get place() { return (this.store?.mode || '') + ':' + (this.store?.roomId || ''); }
  keep() { this.from = this.place; prefs.setItem(KEEP, JSON.stringify({ ...this.robot, from: this.from })); }
  /** 다른 방에 들어왔으면 앞 방에서 맞추던 값을 이어 쓰지 않는다 */
  moved() { if (this.from && this.from !== this.place) this.take(this.fresh()); }
  /** 화면 로봇의 자세 — player 가 그릴 때마다 묻는다 */
  pose() { return { D: this.extra.map((v, i) => v + (this.follow || this.hold != null ? this.cal[i] - this.std[i] : 0)), ...(this.hold != null && { z: this.hold }) }; }
  show() { if (this.active) this.stage.pose?.([{ ...this.pose(), idle: true }]); }

  /* ---- 숫자 칸 ---- */
  #row(i, j) {
    const input = h('input', { type: 'number', min: 0, max: 180, step: 1, 'aria-label': `${nameOf(i)} (서보 ${i + 1}) 각도`, onfocus: () => { this.focusLeg = Math.floor((this.#linkOf(i) - 1) / 3); this.stage.mark?.([this.#linkOf(i)]); }, onblur: () => { this.focusLeg = null; this.#mark(); }, onchange: () => { if (input.value.trim() === '') this.paint(); else this.type(i, +input.value); } }), diff = h('span', { class: 'calDiff', title: '표준값과 차이' }), bar = h('i'), need = h('span', { class: 'calNeed', hidden: true }), by = d => h('button', { type: 'button', 'aria-label': `${nameOf(i)} ${d > 0 ? '+' : '−'}${Math.abs(d)}도`, onclick: () => this.set(i, this.cal[i] + d) }, (d > 0 ? '+' : '−') + Math.abs(d));
    const el = h('div', { class: 'calRow' }, h('span', { class: 'calJ' }, JOINT[j], h('small', {}, ' ' + (i + 1))), by(-5), by(-1), input, by(1), by(5), diff, h('div', { class: 'calBar', title: '흰 막대는 0°~180° 가운데 지금 자리, 초록은 공연 곡이 움직이는 범위예요. 표준값과 달라져서 끝을 넘으면 빨강이에요' }, need, bar)); this.rows[i] = { el, j, input, diff, bar, need }; return el;
  }
  #linkOf(i) { const leg = LEGS.findIndex(([, s]) => s.includes(i + 1)); return leg * 3 + LEGS[leg][1].indexOf(i + 1) + 1; }
  #mark() { this.stage.mark?.(this.active && this.joint != null ? [0, 1, 2, 3].map(l => l * 3 + this.joint + 1) : []); }
  #pull() { this.pullB.hidden = !this.had || !!this.asking || !!this.flashing || !!this.spare && !this.robot.dirty || same(this.had, this.cal); }
  /* ---- 되돌리기 · 다시 하기 ---- */
  remember() { this.undos.push(this.cal.slice()); if (this.undos.length > 100) this.undos.shift(); this.redos = []; }
  #fill(cal) { this.robot.cal = cal.map(Number); this.robot.dirty = true; this.drop(); this.extra = zero; this.keep(); this.paint(); this.push(); }
  undo(redo) {
    if (this.dragging || this.flashing) return; if (this.asking) return toast('먼저 위에서 어떤 값으로 맞출지 골라 주세요', true);
    const from = redo ? this.redos : this.undos, was = this.cal.slice(); if (!from.length) return toast(redo ? '다시 할 것이 없어요' : '되돌릴 것이 없어요');
    if (!this.#jump(from.at(-1))) return;
    (redo ? this.undos : this.redos).push(was); this.#fill(from.pop());
    const d = this.cal.flatMap((v, i) => Math.round(v) === Math.round(was[i]) ? [] : [i]); toast((redo ? '다시 했어요' : '되돌렸어요') + (d.length === 1 ? ` · ${nameOf(d[0])} ${Math.round(was[d[0]])}° → ${Math.round(this.cal[d[0]])}°` : d.length ? ` · 관절 ${d.length}개` : ''));
  }
  /** Ctrl+Z · Ctrl+Y · Ctrl+Shift+Z. 한글 입력 상태에서도 되게 글자가 아니라 자판 자리를 본다 */
  key(e) {
    const y = e.code === 'KeyY', el = document.activeElement; if (!(e.ctrlKey || e.metaKey) || e.altKey || !y && e.code !== 'KeyZ' || !this.active || $('side').inert || document.querySelector('dialog[open]')) return;
    const mine = el?.getAttribute?.('data-cal'); if (mine == null && /INPUT|TEXTAREA/.test(el?.tagName) && el.type !== 'checkbox') return;      // 이름 칸·붙여넣기 칸은 그 칸의 되돌리기를 쓴다
    e.preventDefault(); if (mine != null && el.value !== mine) { el.value = mine; return; }      // 치다 만 숫자부터 지운다
    this.undo(y || e.shiftKey);
  }
  /** 로봇이 연결돼 있을 때 한꺼번에 크게 바뀌면 먼저 묻는다 */
  #jump(cal) { const d = Math.round(Math.max(...cal.map((v, i) => Math.abs(v - this.cal[i])))); return !this.ready || d <= 15 || confirmIdle(`한 번에 ${d}° 바뀌어요. 로봇이 크게 움직이니 몸통을 받치고 손가락을 떼요. 계속할까요?`); }
  #blockEdit() {
    if (!this.flashing) return false;
    this.paint();
    toast('프로그램을 넣는 중이에요. 끝난 뒤 바꿔 주세요.', true);
    return true;
  }
  /** 12개를 한꺼번에 바꾼다. 그만두면 false */
  replace(cal, ask = true) { if (this.#blockEdit()) return false; if (this.asking) { toast('먼저 위에서 어떤 값으로 맞출지 골라 주세요', true); return false; } if (ask && !this.#jump(cal)) return false; if (!same(cal, this.cal)) this.remember(); this.#fill(cal); return true; }
  /** 숫자를 쳐서 바꾼다 */
  type(i, v) { if (this.#blockEdit()) return; const next = this.cal.slice(); next[i] = Math.max(0, Math.min(180, Math.round(v))); if (!this.asking && Number.isFinite(v) && !this.#jump(next)) { this.rows[i].input.value = Math.round(this.cal[i]); return this.paint(); } this.set(i, v); }
  set(i, v, joined) { if (this.#blockEdit()) return; if (!Number.isFinite(v)) return this.paint(); const want = Math.round(v); v = Math.max(0, Math.min(180, want)); if (want !== v) toast('서보 각도는 0~180° 까지예요'); if (this.asking) { this.paint(); return toast('먼저 위에서 어떤 값으로 맞출지 골라 주세요', true); } if (!joined && v !== this.cal[i]) this.remember(); this.cal[i] = v; this.robot.dirty = true; this.drop(); this.extra = zero; this.keep(); this.paint(); this.push(); }
  /** 공연 곡이 이 서보를 끝까지 밀어 넣는가. 표준값에서도 넘으면 곡이 일부러 그러는 것이라 알리지 않는다 */
  #over(i) { const n = this.need, out = v => v + n.lo[i] < 0 || v + n.hi[i] > 180; return !!n && out(this.cal[i]) && !out(this.std[i]); }
  paint() {
    this.cal.forEach((v, i) => { const r = this.rows[i], d = Math.round(v - this.std[i]), m = Math.min(v, 180 - v); if (document.activeElement !== r.input || r.input.value !== '' && +r.input.value !== v) r.input.value = Math.round(v); r.input.setAttribute('data-cal', Math.round(v)); r.input.className = m < 15 ? 'red' : m < 30 ? 'yel' : ''; r.diff.textContent = d ? (d > 0 ? '+' : '−') + Math.abs(d) : ''; r.bar.style.left = v / 1.8 + '%'; r.el.hidden = this.joint != null && r.j !== this.joint;
      const a = v + (this.need?.lo[i] || 0), b = v + (this.need?.hi[i] || 0); r.need.hidden = a === b; r.need.className = 'calNeed' + (this.#over(i) ? ' bad' : ''); r.need.style.left = Math.max(0, a) / 1.8 + '%'; r.need.style.width = (Math.min(180, b) - Math.max(0, a)) / 1.8 + '%'; });
    this.#pull(); this.tools.hidden = !this.undos.length && !this.redos.length; this.undoB.disabled = !this.undos.length; this.redoB.disabled = !this.redos.length; this.savedBox.hidden = !this.saved || !!this.asking || same(this.saved, this.cal);
    const near = this.cal.map((v, i) => [i, v]).filter(([i, v]) => Math.min(v, 180 - v) < 30 || this.#over(i)); this.warn.replaceChildren(...(near.length ? [h('details', { class: 'calNear tune', open: this.warn.firstChild?.open }, h('summary', {}, `⚠ 끝에 가까운 서보 ${near.length}개`), near.map(([i, v]) => h('p', { class: 'small' }, Math.min(v, 180 - v) >= 30 ? `${nameOf(i)}(서보 ${i + 1}): 공연 곡에서 ${Math.round(Math.max(0, -v - this.need.lo[i], v + this.need.hi[i] - 180))}° 모자라 끝에서 멈춰요. 표준값 ${Math.round(this.std[i])}°에 가깝게 서보 혼을 옮겨 끼워요.` : `${nameOf(i)}(서보 ${i + 1}): 한쪽으로 ${Math.min(v, 180 - v)}° 밖에 못 움직여요. 같은 자세에서 값이 ${v}° → ${v < 90 ? v + HORN : v - HORN}° 가 되는 쪽으로 서보 혼을 한 칸 옮겨 끼워요.`)), h('p', { class: 'small dim' }, '전원을 끄고 옮겨요. 한 칸은 18°예요.'))] : [])); this.show();
  }

  /* ---- 로봇과 말하기: 한 번에 하나씩, 답을 받고 다음 것 ---- */
  // HELLO는 프로그램에 넣은 값 대신 마지막 CALH 값을 답할 수 있다.
  #temporary = new Set();
  #line(l) { if (/^(OK|ERR|ACC,|HB,|HI,|H,BIGSHOW)/.test(l)) this.answer?.(l); }
  ask(text, want, wait = 1500) {
    const link = this.link, stops = this.stops;
    const job = this.busy.then(() => {
      if (!link || link !== this.link) return null;
      if (stops !== this.stops && /^(CALH|POSE)/.test(text)) return 'ERR,STOP';
      return new Promise(ok => {
        const done = l => { clearTimeout(t); this.answer = null; ok(l); };
        const t = setTimeout(() => done(null), wait);
        this.answer = l => { if (l === null || want.test(l)) done(l); };
        if (link.serial && text.startsWith('CALH,') && this.info && text !== 'CALH,' + this.info.cal.map(Math.round).join(',')) this.#temporary.add(link.serial);
        link.send(text);
      });
    });
    this.busy = job.catch(() => null); return job;
  }
  #stopped(stops) {
    this.again = false;
    this.endDrag?.();
    if (this.checking) { this.checking = null; this.frame(); }
    if (stops === this.stops) toast('로봇에서 멈춤을 눌러 그 자리에 서 있어요. 다리를 다시 끌거나 숫자를 바꾸면 움직여요.', true);
  }
  /** 지금 값을 로봇에 보낸다. 끄는 동안 여러 번 불려도 마지막 값만 간다 */
  async push() {
    if (!this.ready || this.asking) return; this.again = true; if (this.pushing) return; this.pushing = true;
    try { while (this.again && this.ready) { this.again = false; const stops = this.stops, cal = this.cal.map(Math.round), r = await this.ask('CALH,' + cal.join(','), /^(OK|ERR)/, 6000); if (r === 'ERR,STOP') return this.#stopped(stops); if (r === 'ERR,BUSY') toast('로봇이 공연 중이에요. 공연을 멈추고 다시 해 주세요.', true); else if (!r && this.ready) this.#lost('로봇이 대답하지 않아요. 케이블을 보고 다시 연결해 주세요.'); } } finally { this.pushing = false; }
  }
  async #ping() { if (!this.ready || !this.active || this.flashing || this.pinging) return; this.pinging = true; try { const ok = await this.ask('PING', /^(OK|ERR)/); this.silent = ok ? 0 : (this.silent || 0) + 1; if (this.silent > 2 && this.ready) this.#lost('로봇이 대답하지 않아요. 케이블을 보고 다시 연결해 주세요.'); } finally { this.pinging = false; } }
  #lost(m) { toast(m, true); this.close(); }

  /* ---- 연결 ---- */
  /** still = 값을 묻지 않고 연결만 (바로 프로그램을 넣을 때) */
  async open(still) {
    if (this.state === 'opening' || this.flashing) return;
    const fake = this.fake();
    this.still = still;
    const closing = this.close();
    this.state = 'opening';
    this.frame();
    await closing;
    if (this.state !== 'opening') return;
    if (!fake && ['robot', 'empty'].includes(this.concert?.state)) {
      await this.concert.close();
      if (this.state !== 'opening') return;
    }
    const at = { line: l => this.#line(l), gone: m => this.#lost(m), who: '로봇', stuck: '로봇이 멈췄어요' };
    const link = this.link = fake ? new FakeBot({ ...at, cal: this.robot.id ? this.cal : null }) : new UsbLink({
      ...at, idle: () => !this.flashing && !this.checking && (this.concert?.idle ?? true)
    });
    try {
      await link.open();
      if (this.link !== link) return;
      await this.hello(3000);
      if (this.link !== link) return;
      if (still) this.frame(); else await this.meet();
      return this.link === link;
    } catch (e) {
      if (this.link !== link) return;
      await this.close();
      throw e;
    }
  }
  /** 꽂은 것이 무엇인지 알아본다 → on(공연 프로그램) · studio(스튜디오 프로그램) · none */
  async hello(wait) {
    const link = this.link, end = Date.now() + wait; let l = null; while (!l && Date.now() < end && link && link === this.link) l = await this.ask('HELLO', /^(HB,|HI,|H,BIGSHOW)/, 500);
    if (!link || this.link !== link) return null;
    this.wasCtrl = !!l?.startsWith('H,'); if (this.wasCtrl && this.still) throw new Error('이건 컨트롤러로 쓰던 마이크로비트예요. 로봇으로 바꾸려면 «② 연결»에서 먼저 연결해 주세요.');
    const a = (l || '').split(','), cal = a[0] === 'HB' ? a.slice(5) : a.slice(-12); this.info = l && okCal(cal) ? { cal: cal.map(Number), ...(a[0] === 'HB' && { fw: +a[1], no: +a[2], role: a[3] === '1' ? 'B' : 'A', team: +a[4] }) } : null; if (!this.flashing) this.had = this.info?.cal.slice() || null;      // 프로그램을 새로 넣어도 연결할 때 있던 값은 남겨 둔다
    if (this.flashing) this.#temporary.delete(link.serial);
    if (this.info?.fw === FW && this.info.no && !this.#temporary.has(link.serial) && !(this.link instanceof FakeBot)) putDone(this.info); if (this.info?.no) keepChip(this.link.serial, { no: this.info.no, team: this.info.team }); const no = this.info?.no || chipOf(this.link.serial)?.no; this.past = no ? { no, robot: (await this.store.robots().catch(() => [])).find(r => r.no === no) } : null; if (this.link !== link) return null; this.silent = 0; this.state = !this.info ? 'none' : a[0] === 'HB' ? 'on' : a[0] === 'HI' ? 'studio' : 'none'; return this.info;
  }
  /** 연결한 로봇의 값과 화면의 값이 다르면 어느 쪽을 쓸지 묻는다 — 마이크로비트를 다른 몸에 끼웠을 수도 있다 */
  async meet() {
    const i = this.info; this.asking = this.spare = false;
    if (i) { const list = await this.store.robots(), mine = i.no && list.find(r => r.no === i.no); if (!this.robot.dirty && mine && this.robot.id === mine.id) this.take(mine); else if (!this.robot.dirty && !this.robot.id) this.take({ ...this.fresh(), cal: (i.no && !mine ? i.cal : this.std).slice(), no: i.no && !mine ? i.no : this.robot.no, role: i.role || 'A' });
      /* 처음 맞추는 로봇은 늘 기본 자세 값에서 시작한다. 마이크로비트에 남은 값은 다른 로봇의 것일 수 있어, 쓰겠다고 눌러야만 가져온다 */
      const first = !this.robot.dirty && same(this.robot.cal, this.std) && i.no !== this.robot.no && !(this.robot.no && this.robot.id && putAll()[this.robot.no]);
      this.spare = first && !same(i.cal, this.std);
      this.asking = !first && (!same(i.cal, this.cal) || !!(i.no && this.robot.no && i.no !== this.robot.no)); }
    await this.redraw(); if (this.ready && !this.asking) this.push();
  }
  /** 고르는 것은 보정값뿐이다. 번호는 지금 보고 있는 로봇의 것 그대로 — 여기서 번호까지 바꾸면 두 대가 같은 번호가 된다 */
  async choose(robotSide) { if (this.choosing) return; this.choosing = true; try { await this.#choose(robotSide); } finally { this.choosing = false; } }
  async #choose(robotSide) { const i = this.info; if ((!robotSide || this.spare) && !this.#jump(i.cal)) return; if (robotSide) { if (!same(i.cal, this.cal)) this.remember(); const kept = (await this.store.robots()).find(r => r.id === this.robot.id); this.robot.cal = i.cal.slice(); this.robot.dirty ||= !kept || !same(kept.cal, i.cal); this.keep(); } this.asking = this.spare = false; await this.redraw(); this.push(); }
  /** 로봇 안의 값과 화면의 값이 어디가 다른지 */
  #gap(i) { const d = i ? i.cal.map((v, k) => [k, v, this.cal[k]]).filter(([, v, w]) => Math.round(v) !== Math.round(w)) : []; return d.length > 0 && (this.gap = h('details', { class: 'tune', open: this.gap?.open }, h('summary', {}, `값이 다른 관절 ${d.length}개`), h('p', { class: 'small' }, '로봇 → 화면: ' + d.map(([k, v, w]) => `${nameOf(k)} ${Math.round(v)}° → ${Math.round(w)}°`).join(', ')))); }
  async close() { const l = this.link; this.link = null; this.state = 'off'; this.asking = this.spare = false; this.stood = this.checked = false; this.gap = this.had = null; this.wasCtrl = false; this.level.reset(); this.answer?.(null); this.extra = zero; clearTimeout(this.checkT); this.checking = null; this.frame(); this.show(); await l?.close(); }
  /** 넣기 전에 묻는다: 컨트롤러 · 다른 번호 로봇 · 같은 번호를 넣은 다른 마이크로비트 */
  async sure() {
    const no = this.robot.no, was = this.info?.no; if (this.wasCtrl) return confirmIdle('컨트롤러로 쓰던 마이크로비트예요. 컨트롤러 프로그램이 지워지고 로봇 프로그램이 들어가요. 바꿀까요?');
    if (was && was !== no && this.past?.robot && !confirmIdle(`지금 꽂은 마이크로비트에는 ${was}번 로봇이 들어 있어요. ${no}번으로 바꿀까요? 다른 로봇을 꽂으려던 것이면 «취소»를 누르고 케이블을 바꿔 꽂아 주세요.`)) return false;
    return was === no || !this.link?.serial || !twinOf(this.link.serial, no, (await this.store.show()).team) || confirmIdle(`${no}번은 다른 마이크로비트에도 넣었어요. 두 대를 함께 켜면 번호가 겹쳐요. ${no}번을 이 마이크로비트로 바꿔 쓸까요?`);
  }
  /** 곡까지 담은 프로그램 넣기: 꽂은 것이 이 로봇이 맞는지 보고 넣은 뒤, 로봇에게 다시 물어 확인한다. 그만두면 false */
  async putShow(r, make) {
    if (this.putting || this.flashing || this.state === 'opening') return false;
    const kept = this.robot; this.robot = { ...r, cal: r.cal.slice(), dirty: false }; this.putting = true;
    try { if (!await this.open(true) || !await this.sure()) return false; await this.flash(make); return true; }
    finally { this.robot = kept; this.putting = false; await this.close(); }
  }
  /** 공연 프로그램에 이 로봇의 번호·역할·보정값을 넣어 굽고, 로봇에게 다시 물어 확인한다 */
  async flash(make) {
    if (this.flashing) throw new Error('이미 프로그램을 넣는 중이에요.');
    const link = this.link;
    const r = { ...this.robot, cal: this.cal.map(Math.round), team: (await this.store.show()).team };
    if (this.flashing || !link || this.link !== link) throw new Error('로봇을 다시 연결해 주세요.');
    if (!r.no) throw new Error('먼저 로봇 번호를 골라 주세요');
    this.stopCheck();
    this.flashing = true;
    this.asking = this.spare = false;
    this.state = 'flash';
    this.stage.dirty = true;      // 3D 위의 각도 칸을 바로 치운다
    this.frame();
    try {
      const { RobotLink } = await import('../vendor/studio/robot_link.js');
      await this.busy;
      await link.flash(await (make ? make() : robotHex(await readyHex('robot'), r, RobotLink)), toast);
      toast('로봇을 다시 켜는 중…');
      await sleep(300);
      if (this.link !== link) throw new Error('로봇을 다시 연결해 주세요.');
      const i = await this.hello(10000);
      if (this.state !== 'on') throw new Error('프로그램은 넣었는데 로봇이 대답하지 않아요. USB 를 뽑았다 꽂고 다시 연결해 주세요.');
      if (i.no !== r.no || i.role !== r.role || i.team !== r.team || !same(i.cal, r.cal)) throw new Error('로봇에 들어간 값이 화면과 달라요. 다시 한 번 넣어 주세요.');
      this.level.reset();      // 새 프로그램은 기울기에 답한다
    } catch (e) {
      if (this.link === link) await this.close();
      throw e;
    } finally {
      this.flashing = false;
      this.frame();
    }
  }
  /** still = 같은 로봇을 저장만 한 것이라 되돌리기 기록을 남긴다 */
  take(r, still) { if (!still && !(r.id && r.id === this.robot?.id && same(r.cal, this.cal))) { this.undos = []; this.redos = []; } this.robot = { id: r.id, updated: r.updated, no: r.no, name: r.name || '', role: r.role || 'A', cal: r.cal.map(Number), dirty: false }; this.stood = false; this.extra = zero; this.keep(); }

  /* ---- 따라 하기 ---- */
  go(n) { if (n !== this.step) this.checked = false; this.step = Math.max(0, Math.min(STEPS.length - 1, n)); this.stopCheck(); this.joint = STEPS[this.step][1];
    this.fold.hidden = this.joint != null;
    const parent = this.joint == null ? this.fold : this.numbers;
    if (this.grid.parentNode !== parent) parent.append(this.grid);
    this.view(STEPS[this.step][2]); this.frame(); this.#mark(); this.paint(); }
  /** 단계를 눌러 넘기면 숫자 칸까지 보이게 창을 올린다 */
  turn(n) { this.go(n); if (n) this.steps.scrollIntoView({ block: 'start' }); }
  stopCheck() { this.checking = null; if (this.extra !== zero) { this.extra = zero; this.push(); this.show(); } }
  /** 값을 손대기 시작하면 하던 점검은 그만둔다 */
  drop() { if (this.checking || this.checked) { this.checked = false; this.checking = null; this.frame(); } }
  /** 멈춤: 점검을 그만두고, 움직이던 로봇은 그 자리에 세운다. 차례를 기다리던 동작도 보내지 않는다 */
  halt() { const was = this.checking; this.checking = null; this.again = false; this.stops = (this.stops || 0) + 1; if (this.ready) this.link.send('STOP'); if (was) { toast(this.ready ? '점검을 멈췄어요. 로봇은 그 자리에 서 있어요' : '점검을 멈췄어요', this.ready); this.frame(); } }
  /** 점검 자세를 3초씩. 로봇이 없으면 화면에서만 */
  async check() {
    if (this.#blockEdit()) return;
    if (this.asking) throw new Error('먼저 위에서 어떤 보정값으로 시작할지 골라 주세요'); this.checked = false; const run = this.checking = {}, say = m => { if (this.checking === run) toast(m); }; this.frame(); if (this.ready) await this.push();
    for (const [name, D] of [...CHECK, ['기본 자세', zero]]) { if (this.checking !== run) return; this.extra = D; this.show(); say(name); if (this.ready) { const r = await this.ask('POSE,' + D.join(',') + ',14', /^(OK|ERR)/, 6000); if (this.checking !== run) return; if (r === 'ERR,STOP') { this.checking = null; this.frame(); toast('멈춤을 눌러서 점검을 그만뒀어요. 로봇은 그 자리에 서 있어요', true); return; } if (r !== 'OK') { this.stopCheck(); this.frame(); throw new Error('로봇이 움직이지 못했어요. 연결과 배터리를 봐 주세요.'); } } if (D !== zero) await sleep(3000); }
    if (this.checking === run) { this.checking = null; this.checked = true; this.frame(); toast('끝났어요. 화면과 같은 모양이었나요?'); }
  }

  /* ---- 다리를 끌어서 맞추기 ---- */
  bind(cv) {
    let drag = null, over = 0; const hit3 = i => LEGS.findIndex(([, s]) => s.includes(i + 1)); const tip = this.tip = h('div', { class: 'calTip', hidden: true }); $('main').append(tip); const over3d = new Overlay(this, LEGS, JOINT); this.level.mount($('main')); this.stage.onDraw = () => over3d.paint(); let lit = null; const light = link => { if (link === lit || this.joint != null && link == null) return; lit = link; if (link == null) this.#mark(); else if (this.joint == null) this.stage.mark([link]); };
    const label = (e, i, more = '') => { const r = $('main').getBoundingClientRect(), z = this.stage.uiZoom; tip.textContent = `${nameOf(i)} (서보 ${i + 1}) · ${Math.round(this.cal[i])}°${more}`; tip.hidden = false; tip.style.left = Math.max(8, Math.min((e.clientX - r.left) / z + 14, r.width / z - tip.offsetWidth - 8)) + 'px'; tip.style.top = Math.max(8, Math.min((e.clientY - r.top) / z + 16, r.height / z - tip.offsetHeight - 8)) + 'px'; }, on = () => this.touchable;
    cv.addEventListener('pointerdown', e => { if (e.button !== 0 || !on()) return; const D = this.pose().D, hit = this.stage.pick(e.clientX, e.clientY, D); if (!hit) return; e.stopImmediatePropagation(); e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* 가짜 이벤트 */ } this.extra = zero; this.hold = this.stage.z; this.show(); const i = hit.m; this.dragging = true; over3d.hover(hit.leg); drag = { i, from: this.cal[i], move: this.stage.grab(hit, e.clientX, e.clientY, this.pose().D, -this.cal[i], 180 - this.cal[i]) }; this.stage.mark([hit.link]); label(e, i); }, true);
    cv.addEventListener('pointermove', e => { if (drag) { const v = Math.max(0, Math.min(180, Math.round(drag.from + drag.move(e.clientX, e.clientY, e.shiftKey ? .25 : 1)))), d = v - this.std[drag.i]; if (v !== this.cal[drag.i]) { this.set(drag.i, v, drag.moved); drag.moved = true; } over3d.hover(hit3(drag.i)); label(e, drag.i, d ? ` (표준에서 ${d > 0 ? '+' : '−'}${Math.abs(d)})` : ''); return; } if (e.buttons || !on()) { tip.hidden = true; light(null); return; } const now = performance.now(); if (now - over < 80) return; over = now; const hit = this.stage.pick(e.clientX, e.clientY, this.pose().D); cv.style.cursor = hit ? 'grab' : ''; light(hit?.link ?? null); over3d.hover(hit ? hit.leg : null); if (hit) label(e, hit.m); else tip.hidden = true; });
    const end = this.endDrag = () => { if (!drag) return; drag = null; this.dragging = false; lit = null; this.hold = null; tip.hidden = true; this.#mark(); this.show(); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', () => { if (!drag) { tip.hidden = true; cv.style.cursor = ''; light(null); over3d.hover(null); } });
  }

  /* ---- 화면 ---- */
  /** 사용자가 펼쳐 둔 칸은 연결 상태나 단계가 달라질 때만 바꾼다. */
  arrange() {
    if (!this.parts || this.flashing || this.state === 'flash') return;
    const adjust = this.ready && !this.asking, off = this.state === 'off' || this.state === 'opening';
    const layout = [this.state, !!this.asking, adjust && this.step].join();
    if (layout === this.layout) return;
    this.layout = layout;
    const open = [off && !this.robot.id, true, adjust, adjust && this.step === STEPS.length - 1];
    this.parts.forEach((part, n) => { if (part.open !== open[n]) part.open = open[n]; });
  }
  /** 저장하거나 넣는 일은 한 번에 하나만 */
  async alone(work) {
    if (this.working || this.flashing) return;
    this.working = true; this.#lock();
    try { await work(); } finally { this.working = false; this.#lock(); }
  }
  #lock() { for (const b of [this.saveButton, this.keepButton]) if (b) b.disabled = !!(this.working || this.flashing); }
  frame() {
    this.#lock(); this.arrange(); this.#pull();
    const active = this.ready && !this.asking && !this.flashing;
    const s = this.state, r = this.robot, i = this.info, usb = () => btn(s === 'opening' ? '연결하는 중…' : this.fake() ? '🔌 가짜 로봇 연결' : '🔌 로봇 연결', () => this.open(), 'pri big', { disabled: s === 'opening' }), put = () => btn(`⬇ ${r.no ? r.no + '번 로봇으로 ' : ''}공연 프로그램 넣기`, async () => { if (!await this.sure()) return; await this.flash(); toast('공연 프로그램을 넣었어요. 이제 맞춰요'); }, 'pri big');
    const disconnect = () => btn('연결 끊기', () => this.close(), 'small');
    const line = (dot, text) => h('div', { class: 'row', 'data-studio': s === 'studio' }, h('span', { class: 'dot ' + dot }), h('b', { class: 'grow' }, text), disconnect());
    const linked = i?.no ? i.no === r.no ? `${i.no}번 로봇과 연결됐어요` : `연결됐어요 — 지금은 ${i.no}번이 들어 있어요` : '로봇과 연결됐어요';
    const studio = '스튜디오 프로그램이 든 로봇이에요.';
    const status = this.ready ? linked : s === 'studio' ? studio : s === 'none' ? '공연 프로그램 없음' : '';
    const word = { off: '연결 안 됨', opening: '연결하는 중…', flash: '프로그램 넣는 중' }[s] || '연결됨';
    this.chip.className = 'linkChip' + (word === '연결됨' ? ' on' : s === 'off' ? '' : ' wait');
    if (this.chip.textContent !== word) this.chip.textContent = word;
    this.brief?.replaceChildren(...(status ? ['—', h('span', { class: this.ready ? 'dot ok' : 'dot wait' }), status, disconnect()] :
      s === 'flash' ? ['— 넣는 중이에요. USB를 빼지 않아요.'] : []));
    this.head.replaceChildren(...{
      off: [h('div', { class: 'row' }, h('span', { class: 'dot no' }), h('b', {}, '연결 안 됨')), h('p', { class: 'small dim' }, '배터리를 끄고, 로봇에 끼운 마이크로비트를 USB로 꽂아요.'), h('div', { class: 'row' }, usb())], opening: [h('div', { class: 'row' }, usb())], flash: [h('p', { role: 'status' }, '프로그램을 넣는 동안 USB를 빼지 않아요.')],
      none: [line('wait', this.wasCtrl ? '컨트롤러로 쓰던 마이크로비트예요. 로봇에 끼울 것이 맞나요?' : '빅 공연 프로그램이 없는 마이크로비트예요'), h('p', { class: 'small dim' }, '안에 있던 프로그램은 지워져요. 끝날 때까지 USB를 빼지 않아요.'), put()],
      studio: [line('wait', studio), !this.asking && put()],
      on: [line('ok', linked), ...(i?.fw < FW ? [h('p', { class: 'small' }, '예전 로봇 프로그램이에요. 새로 넣어야 배터리를 켤 때 로봇이 바로 서요.'), put()] : [])],
    }[s].filter(Boolean), ...(['studio', 'on'].includes(s) ? [this.pullB] : []), ...(['none', 'studio', 'on'].includes(s) && this.past && this.past.no !== r.no ? [h('div', { class: 'row' }, h('p', { class: 'small grow' }, `${i?.no ? '' : '예전에 '}${this.past.no}번${this.past.robot ? ` «${this.past.robot.name}»` : ''}${i?.no ? '이 들어 있는' : '으로 쓰던'} 마이크로비트예요.`), this.past.robot && btn(`${this.past.no}번 화면으로`, () => this.goTo(this.past.robot)))] : []), ...(this.spare && !r.dirty && ['studio', 'on'].includes(s) ? [h('div', { class: 'row' }, h('p', { class: 'small grow' }, '기본 자세 값으로 시작해요. 전에 이 로봇을 맞췄다면 그 값을 쓸 수 있어요.'), btn('전에 맞춘 값 쓰기', () => this.choose(true)))] : []), ...(this.asking ? [h('div', { class: 'sbSec hint' }, h('b', {}, '어느 값으로 시작할까요?'), i?.no && r.no && i.no !== r.no && h('p', { class: 'small' }, `마이크로비트에는 ${i.no}번이 들어 있어요. 어느 값을 골라도 ④에서 넣으면 `, h('b', {}, `${r.no}번`), '이 돼요.'), h('p', { class: 'small dim' }, '같은 로봇이면 «로봇 안의 값», 마이크로비트를 옮겨 끼웠으면 «화면의 값»을 골라요.'), this.#gap(i), h('div', { class: 'row' }, btn('로봇 안의 값', () => this.choose(true), 'big'), btn('화면의 값', () => this.choose(false), 'big')))] : []));
    const [, joint, , body] = STEPS[this.step], last = this.step === STEPS.length - 1;
    if (this.saveButton) this.saveButton.classList.toggle('pri', active && last && !!this.checked);
    this.motion.hidden = !active || this.fake();
    this.numbers.hidden = joint == null;
    this.steps.replaceChildren(h('div', { class: 'calSteps' }, STEPS.map(([t], n) => h('button', { type: 'button', class: n === this.step ? 'on' : null, 'aria-current': n === this.step ? 'step' : null, onclick: () => this.turn(n) }, `${n + 1}. ${t}`))), h('div', { class: 'calSay' }, h('p', {}, body),
      this.step === 0 && btn('🤖 기본 자세로 세우기', async () => { if (!this.ready) throw new Error('먼저 위에서 로봇을 연결하고 공연 프로그램을 넣어 주세요'); if (this.asking) throw new Error('먼저 위에서 어떤 보정값으로 시작할지 골라 주세요'); await this.push(); this.stood = true; this.frame(); }, active && !this.stood ? 'pri big' : 'big', { disabled: !active, title: this.ready ? '' : '먼저 위에서 로봇을 연결해요' }), last && (this.checking ? btn('⏹ 점검 멈추기', () => this.halt(), 'warn big') : btn('▶ 점검 자세 보기', () => { this.check().catch(e => { console.error(e); toast(e.message, true); }); }, active && !this.checked ? 'pri big' : 'big')), joint != null && h('p', { class: 'small dim' }, '화면의 다리를 끌거나 숫자를 바꿔요.')));
    this.nav.replaceChildren(btn('◀ 이전', () => this.turn(this.step - 1), '', { disabled: !this.step }), h('span', { class: 'grow' }), last ? '' : btn('다음 ▶', () => this.turn(this.step + 1), active && (this.step || this.stood) ? 'pri' : ''));
  }
}
