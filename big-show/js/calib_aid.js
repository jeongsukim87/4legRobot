/* 보정을 돕는 것들 — 나사 맞춤 안내선 · 3D 위의 각도 칸 · 수평계. 스튜디오 보정 탭과 같은 방법이다. */
import { $, h, btn, toast } from './dom.js';
import { prefs } from './store.js';

/* 다리마다 서보 나사 셋 [마디, 자리]: 안쪽 · 바깥 아래 · 바깥 위 (robot3d.json 의 나사 머리 자리) */
export const SCREWS = [
  [[1, [-45.39, -57.54, 14.82]], [3, [-45.39, -123.5, 6.22]], [3, [-45.39, -95.5, 6.22]]],
  [[4, [-45.86, 58.6, 15.31]], [6, [-45.86, 124.56, 6.71]], [6, [-45.86, 96.56, 6.71]]],
  [[7, [45.94, -56.86, 15.31]], [9, [45.94, -122.82, 6.71]], [9, [45.94, -94.82, 6.71]]],
  [[10, [45.47, 59.28, 14.82]], [12, [45.47, 125.24, 6.22]], [12, [45.47, 97.24, 6.22]]],
];

/* ---- 화면 로봇 위: 마우스를 올리거나 숫자를 고치는 다리 하나에만 ---- */
export class Overlay {
  /** legs = [[이름, [허리·허벅지·무릎 서보 번호]] × 4] */
  constructor(calib, legs, joints) {
    this.c = calib; this.legs = legs; this.over = null; this.shown = null;
    this.root = h('div', { class: 'calOver', hidden: true });
    this.root.innerHTML = '<svg aria-hidden="true"><line/><line/><circle r="9"/><circle r="9"/><circle r="9"/></svg>';
    this.svg = this.root.firstChild; this.lines = [...this.svg.querySelectorAll('line')]; this.dots = [...this.svg.querySelectorAll('circle')];
    this.boxes = joints.map((name, j) => {
      const input = h('input', { type: 'number', step: 1, onfocus: () => input.select(), onkeydown: e => { if (e.key === 'Enter') input.blur(); }, onchange: () => { if (this.shown == null) return; const i = this.servo(j); if (input.value.trim() !== '') calib.type(i, calib.std[i] + +input.value); const d = String(Math.round(calib.cal[i] - calib.std[i])); input.value = d; input.setAttribute('data-cal', d); this.paint(); } });
      const no = h('b'), el = h('label', { class: 'calBox' }, no, 'Δ', input, '°');
      el.addEventListener('pointerenter', () => this.hover(this.shown)); el.addEventListener('pointerleave', () => this.hover(null));
      return { el, input, no };
    });
    this.root.append(...this.boxes.map(b => b.el), h('p', { class: 'calGuide' }, '가로 두 나사는 같은 높이, 세로 두 나사는 위아래로 나란히 맞춰요.'));
    $('main').append(this.root);
  }
  servo(j) { return this.legs[this.shown][1][j] - 1; }
  /** 마우스가 다리를 벗어나도 옆의 각도 칸까지 갈 틈을 준다 */
  hover(leg) { clearTimeout(this.wait); if (leg != null) { if (this.over !== leg) { this.over = leg; this.c.stage.dirty = true; } } else this.wait = setTimeout(() => { this.over = null; this.c.stage.dirty = true; }, 1800); }
  get leg() {
    const box = this.boxes.find(b => b.input === document.activeElement);
    return (box && this.shown) ?? this.over ?? this.c.focusLeg ?? null;      // 숫자 칸을 누른 동안에는 마우스가 스쳐도 다른 다리로 옮겨 가지 않는다
  }
  paint() {
    const { c, legs } = this, s = c.stage, leg = c.touchable && s.rig ? this.leg : null;
    this.root.hidden = leg == null; if (leg == null) { this.shown = null; return; }
    if (this.shown !== leg) { this.shown = leg; this.boxes.forEach((b, j) => { const i = this.servo(j); b.no.textContent = 'M' + (i + 1); b.input.setAttribute('aria-label', `${c.nameOf(i)} 표준에서 바뀐 각도`); }); }
    this.root.classList.toggle('flat', c.joint === 0);      // 허리는 위에서 보며 맞춰서 나사 높이를 볼 수 없다
    const links = s.rig.links(c.pose().D), px = p => s.screen(p), at = ([link, p]) => s.world(links, link, p);
    const [inner, low, up] = SCREWS[leg].map(at), dx = inner[0] - low[0], dy = inner[1] - low[1], n = Math.hypot(dx, dy) || 1, far = Math.max(18, n) + 6;
    const ends = [[-6, far].map(k => [low[0] + dx / n * k, low[1] + dy / n * k, low[2]]), [-6, Math.max(18, Math.abs(up[2] - low[2])) + 6].map(k => [low[0], low[1], low[2] + k])];
    ends.forEach((pair, k) => pair.map(px).forEach((q, e) => { this.lines[k].setAttribute('x' + (e + 1), q.x); this.lines[k].setAttribute('y' + (e + 1), q.y); }));
    [inner, low, up].map(px).forEach((q, k) => { this.dots[k].setAttribute('cx', q.x); this.dots[k].setAttribute('cy', q.y); });
    this.boxes.forEach((b, j) => {
      const i = this.servo(j), d = String(Math.round(c.cal[i] - c.std[i])), q = px(at([leg * 3 + j + 1, s.rig.joints[leg][j]]));
      if (document.activeElement !== b.input || b.input.value === b.input.getAttribute('data-cal')) b.input.value = d;
      b.input.setAttribute('data-cal', d); b.el.classList.toggle('on', d !== '0');
      b.el.title = `${c.nameOf(i)} · 표준에서 바뀐 각도 (지금 ${Math.round(c.cal[i])}°)`;
      b.el.style.left = q.x + 10 + 'px'; b.el.style.top = q.y - 12 + 'px';
    });
  }
}

/* ---- 수평계: 로봇 마이크로비트의 기울기 센서 ---- */
const KEY = 'bigshow.level', OK = 3, WARN = 5;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const m = Math.hypot(...a) || 1; return a.map(v => v / m); }, clip = (v, m) => Math.max(-m, Math.min(m, v)), deg = f => v => f(clip(v, 1)) * 180 / Math.PI, asin = deg(Math.asin), acos = deg(Math.acos);
const upAxis = r => { const a = r.map(Math.abs), k = a.indexOf(Math.max(...a)); return [0, 1, 2].map(i => i === k ? Math.sign(r[k]) || 1 : 0); };
/** 앞쪽을 든 채 잰 값에서 마이크로비트의 «위»와 «앞»을 알아낸다. 너무 조금 들었으면 null */
export function facing(r) { const n = upAxis(r), u = unit(r), f = u.map((v, i) => v - dot(u, n) * n[i]); return Math.hypot(...f) < .14 ? null : { n, f: unit(f) }; }
/** 센서값 → 기울기. 방향을 알면 p(앞이 높으면 +)·r(왼쪽이 높으면 +), 모르면 얼마나 기울었는지만. x·y 는 동그라미 안의 점(높은 쪽) */
export function tilt(r, map, zero = [0, 0]) {
  const u = unit(r);
  if (map) { const p = asin(dot(u, map.f)) - zero[0], q = asin(dot(u, cross(map.n, map.f))) - zero[1]; return { p, r: q, worst: Math.max(Math.abs(p), Math.abs(q)), x: -q, y: -p }; }
  const n = upAxis(r), [a, b] = [0, 1, 2].filter(i => !n[i]); return { worst: acos(Math.abs(dot(u, n))), x: -asin(u[a]), y: asin(u[b]) };
}
export class Level {
  constructor(calib) {
    this.c = calib; let k = null; try { k = JSON.parse(prefs.getItem(KEY)); } catch { /* 없음 */ }
    this.set = { on: true, map: null, zero: [0, 0], ...k }; this.reset();
    this.say = h('p', { class: 'small', role: 'status' });
    this.mapBtn = btn('🧭 방향 알려주기', () => this.learn(), 'small');
    this.fold = h('details', { class: 'tune' }, h('summary', {}, '⚖ 수평 확인'), h('div', { class: 'stack' },
      h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: this.set.on, onchange: e => { this.set.on = e.target.checked; this.keep(); this.paint(); } }), '화면에 수평계 보이기'),
      this.say, h('div', { class: 'row' }, this.mapBtn, btn('지금을 수평으로', () => this.level0(), 'small', { title: '마이크로비트가 기울어 붙었을 때 눌러요' }), btn('영점 지우기', () => { this.set.zero = [0, 0]; this.keep(); this.paint(); toast('영점을 지웠어요'); }, 'small'))));
    setInterval(() => { this.tick(); }, 400);
  }
  keep() { prefs.setItem(KEY, JSON.stringify(this.set)); }
  reset() { this.buf = []; this.at = 0; this.miss = 0; this.old = false; this.lift = false; }
  get live() { const c = this.c; return c.ready && c.touchable && !this.old; }
  async read() { const l = await this.c.ask('ACC', /^ACC,/, 700), v = l && l.split(',').slice(1).map(Number); return v?.length === 3 && v.every(Number.isFinite) && v.some(Boolean) ? v : null; }
  async tick() {
    if (!this.live || !this.set.on || this.c.pushing || this.reading || document.hidden) return this.paint();
    this.reading = true;
    try {
      const link = this.c.link, v = await this.read(); if (link !== this.c.link) return;
      if (v) { this.miss = 0; this.at = Date.now(); this.buf.push(v); if (this.buf.length > 4) this.buf.shift(); } else if (++this.miss > 1 && !this.at) this.old = true;
    } finally { this.reading = false; this.paint(); }
  }
  get now() { return this.buf.length && Date.now() - this.at < 2000 ? [0, 1, 2].map(k => this.buf.reduce((s, b) => s + b[k], 0) / this.buf.length) : null; }
  async learn() {
    if (!this.live) throw new Error(this.old ? '«④ 저장»에서 로봇 프로그램을 다시 넣은 뒤 할 수 있어요' : '먼저 로봇을 연결해 주세요');
    if (!this.lift) { this.lift = true; return this.paint(); }
    const got = []; for (let i = 0; i < 6; i++) { const v = await this.read(); if (v) got.push(v); }
    if (got.length < 3) throw new Error('값을 읽지 못했어요. 다시 눌러 주세요');
    const map = facing([0, 1, 2].map(k => got.reduce((s, b) => s + b[k], 0) / got.length)); if (!map) throw new Error('앞쪽을 조금 더 들고 다시 눌러 주세요');
    this.lift = false; Object.assign(this.set, { map, zero: [0, 0] }); this.keep(); this.buf = []; this.paint(); toast('방향을 기억했어요. 로봇을 내려놓아요');
  }
  level0() { const now = this.now; if (!this.set.map) throw new Error('먼저 «🧭 방향 알려주기»를 해 주세요'); if (!now) throw new Error('수평계가 보일 때 눌러 주세요'); const a = tilt(now, this.set.map); this.set.zero = [a.p, a.r]; this.keep(); this.paint(); toast('지금 자세를 수평으로 정했어요'); }
  /** 3D 화면 오른쪽 위의 동그란 수평계 */
  mount(host) {
    this.card = h('div', { class: 'calLevel', hidden: true }); this.card.innerHTML = '<b>⚖ 수평</b><svg viewBox="-57 -57 114 114" aria-hidden="true"><circle r="52" class="rim"/><circle r="30" class="ok"/><path d="M-52 0H52M0-52V52"/><g class="dir"><text y="-42">앞</text><text x="-44" y="3">왼</text><text x="44" y="3">오</text></g><circle r="7" class="dot"/></svg><span></span>';
    this.dot = this.card.querySelector('.dot'); this.dir = this.card.querySelector('.dir'); this.word = this.card.querySelector('span'); host.append(this.card);
  }
  paint() {
    const on = this.live && this.set.on, now = on && this.now, a = now && tilt(now, this.set.map, this.set.zero), put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
    const side = a && this.set.map ? [Math.abs(a.p) > OK && (a.p > 0 ? '앞' : '뒤'), Math.abs(a.r) > OK && (a.r > 0 ? '왼쪽' : '오른쪽')].filter(Boolean).join('·') : '';
    const word = !a ? '재는 중…' : a.worst <= OK ? '수평이에요 ✔' : (a.worst <= WARN ? '조금 기울었어요' : '많이 기울었어요') + (side && ` — ${side}이 높아요`);
    put(this.mapBtn, this.lift ? '📍 앞쪽을 든 채로 읽기' : '🧭 방향 알려주기');
    put(this.say, this.lift ? '로봇 앞쪽을 4~5cm 들고 가만히 잡은 뒤 한 번 더 눌러요.' : this.old ? '로봇 프로그램을 다시 넣으면 수평계가 보여요.' : !this.live ? '로봇을 연결하면 화면에 보여 줘요. ±3° 안이면 충분해요.' : !this.set.on ? '' : a ? `${word} (${a.worst.toFixed(1)}°)` : word);
    if (!this.card) return; this.card.hidden = !on; if (!on) return;
    put(this.word, word); this.card.className = 'calLevel' + (!a ? '' : a.worst <= OK ? ' good' : a.worst <= WARN ? ' soso' : ' bad'); this.dir.style.display = this.set.map ? '' : 'none';
    this.dot.style.display = a ? '' : 'none'; if (a) { this.dot.setAttribute('cx', clip(a.x * 10, 46)); this.dot.setAttribute('cy', clip(a.y * 10, 46)); }
  }
}
