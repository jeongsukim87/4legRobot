/* 재생: 3D 로봇 + 시간표 + 코드 주머니 + 음악(파일·유튜브) + 진짜 로봇(실시간). 단추·색·자리는 스튜디오 공연 탭과 같다. */
import { confirmIdle, $, h, act, btn, toast, copyText } from './dom.js'; import { timeline, wholeCode, poseAt, lineAt, Lights, barsOf } from './timeline.js'; import * as music from './music.js'; import { YtMedia } from './youtube.js';
const f1 = v => (Math.round(v * 10) / 10).toFixed(1), f2 = v => v.toFixed(2), LH = 16.8, still = new Array(12).fill(0), copy = s => s.map(x => ({ ...x }));

export class Player {
  constructor(stage, M) {
    Object.assign(this, { stage, M, t: 0, playing: false, rate: 1, tracks: [], neoOn: null, cur: 0, track: 0, codeOpen: {}, drafts: [], turn: 0 }); this.file = new Audio(); this.file.preload = 'auto'; this.audio = this.file;
    stage.onTick = () => this.tick(); this.build(); this.editor();
    addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter' && e.target?.tagName === 'BUTTON') e.preventDefault(); });      // 단추 위에서 Enter 를 길게 눌러도 한 번만
    addEventListener('keydown', e => { if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey && this.tracks.length && !/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY/.test(document.activeElement?.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); if (e.repeat) return;      /* 길게 눌러도 한 번만 */ Promise.resolve(this.toggle()).catch(x => { console.error(x); toast(x.message || String(x), true); }); } });
  }
  build() {
    const speed = v => [v, h('button', { type: 'button', class: v === 1 ? 'on' : null, 'aria-pressed': v === 1, onclick: () => this.setRate(v) }, { 1: '1배', .75: '¾배', .5: '½배' }[v])];
    this.speeds = [1, .75, .5].map(speed); this.time = h('span', { id: 'tlTime' }); this.name = h('span', { id: 'tlSel' }); this.cv = h('canvas', { tabIndex: 0, role: 'slider', 'aria-label': '재생 위치 — 화살표로 1초씩 옮겨요' }); this.playB = h('button', { type: 'button', id: 'tlPlay', class: 'pri', onclick: () => { Promise.resolve(this.toggle()).catch(x => { console.error(x); toast(x.message || String(x), true); }); } }, '▶ 재생'); this.loopB = h('button', { type: 'button', 'aria-pressed': false, title: '고른 구간만 되풀이해요', onclick: () => this.setLoop(!this.loop) }, '🔁 구간 반복');
    this.songB = btn('🎵 음원 넣기', () => this.onMusic?.(), '', { title: '유튜브 또는 내 음악 파일을 골라요' });
    this.delay = h('input', { type: 'number', step: 50, min: -5000, max: 5000, title: '로봇이 음악보다 빠르면 +, 늦으면 − 로 맞춰요 (1000 = 1초)', 'aria-label': '로봇 시차 (밀리초)', oninput: () => { if (!this.music || this.delay.value === '' || Math.abs(+this.delay.value) > 5000) return; this.music.delay = (+this.delay.value || 0) / 1000; this.redraw = true; this.apply(); clearTimeout(this.delayT); const p = this.p, m = this.music; this.delayRun = () => p?.saveMusic?.(m, true); this.delayT = setTimeout(() => this.flushDelay(), 900); this.onDelay?.(); }, onchange: () => this.flushDelay(), onblur: () => {
      if (this.delay.value === '' || Math.abs(+this.delay.value) > 5000) {
        this.delay.value = Math.round((this.music?.delay || 0) * 1000);
        toast('로봇 시차는 −5000부터 5000까지예요. 마지막으로 맞춘 값을 표시해요.', true);
      }
      this.flushDelay();
    } });
    this.delayBox = h('label', { class: 'row small', hidden: true }, '로봇 시차', this.delay, 'ms', h('span', { class: 'dim delayHint' }, '로봇이 빠르면 ＋, 늦으면 − (1000=1초)'));
    $('shTl').append(h('div', { class: 'tlHead' }, this.time, this.name, h('button', { type: 'button', class: 'coachHelp', 'data-tour': 'timeline', 'aria-label': '시간표 따라 하기' }, '?')), h('div', { class: 'tlScroll' }, this.cv), h('div', { class: 'tlBar' }, btn('⏮', () => { this.go(this.loop && this.section() ? this.section().from + this.gap : 0); }, '', { title: '처음으로', 'aria-label': '처음으로' }), this.playB, this.loopB, this.speeds.map(x => x[1]), h('span', { class: 'grow' }), this.delayBox, this.songB));
    const at = e => { const r = this.cv.getBoundingClientRect(); return Math.max(0, Math.min(this.dur, (e.clientX - r.left) / r.width * this.dur)); };
    const rowY = e => (e.clientY - this.cv.getBoundingClientRect().top) / this.stage.uiZoom;
    this.cv.onpointerdown = e => { this.cv.setPointerCapture(e.pointerId); this.drag = true; const y = rowY(e), all = y >= this.allY, sec = !all && y >= this.secY; if (all || sec) this.setWhole(all); this.go(at(e)); if (all) this.openCode(true); }; this.cv.onpointermove = e => { if (this.drag) this.go(at(e)); else if (rowY(e) >= this.allY) this.cv.title = '구간을 모두 이어 붙인 코드를 봐요'; else { const s = this.sections[this.sectionAt(at(e) - this.gap)]; this.cv.title = s ? `${s.name} · ${f1(s.start)}초부터` : ''; } }; this.cv.onpointerup = this.cv.onpointercancel = () => { this.drag = false; };
    this.cv.onkeydown = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const d = { ArrowLeft: -1, ArrowRight: 1, Home: -this.t, End: this.dur - this.t }[e.key]; if (d !== undefined) { e.preventDefault(); this.go(this.t + d); } };      // 스페이스는 위의 keydown 하나가 맡는다
    new ResizeObserver(() => { this.redraw = true; }).observe($('shTl'));
  }
  setRate(v) { if (v !== 1 && this.live?.on) { toast('진짜 로봇과 함께할 때는 1배로만 움직여요'); return; } this.rate = v; this.file.playbackRate = v; this.yt && (this.yt.playbackRate = v); this.mark(); this.speeds.forEach(([n, x]) => { x.classList.toggle('on', n === v); x.setAttribute('aria-pressed', n === v); }); }
  syncLive(on) { if (on && this.rate !== 1) this.setRate(1); this.speeds.forEach(([n, x]) => { x.disabled = !!(on && n !== 1); x.title = on && n !== 1 ? '진짜 로봇과 함께할 때는 1배로만 움직여요' : ''; }); }
  flushDelay() {
    if (!this.delayT) return this.delaySave;      // 창을 눌러 입력이 끝나면서 이미 보내기 시작했을 수 있다
    clearTimeout(this.delayT); this.delayT = null;
    const run = this.delayRun; this.delayRun = null;
    const saving = this.delaySave = (this.delaySave || Promise.resolve()).then(run, run);
    saving.catch(e => { console.error(e); toast('로봇 시차를 저장하지 못했어요. ' + (e.message || e), true); }).finally(() => {
      if (saving === this.delaySave) { this.delaySave = null; this.onDelay?.(); }
    });
    return saving;
  }
  flushDraft() { if (!this.wait) return; clearTimeout(this.wait); this.wait = null; this.typed(this.ta.value); }
  setLoop(on) { this.loop = on; this.loopB.classList.toggle('on', on); this.loopB.setAttribute('aria-pressed', on); }
  get dur() { const m = this.music && !this.music.missing ? this.audio.duration + this.lag : 0; return Math.max(.1, ...this.tracks.map(t => t.tl.dur + this.gap), m > 0 && isFinite(m) ? m : 0); }
  /** 로봇 시차: 음악이 시작하고 gap 초 뒤에 코드가 시작한다. 시차가 − 면 코드가 먼저, lag 초 뒤에 음악이 나온다 */
  get gap() { return Math.max(0, this.music?.delay || 0); }
  get lag() { return Math.max(0, -(this.music?.delay || 0)); }
  get sections() { return this.tracks[this.track]?.tl.sections || []; }
  section() { return this.sections[this.cur]; }
  get draft() { return this.drafts.some(Boolean); }
  drop() { this.drafts = []; }
  /** { key, title, tracks:[{ song, label, save(sections), saveLabel }], robots:[{ no, tag, track }], saveMusic(음원, 조용히) } — 같은 key 면 보던 자리에서 이어 본다 */
  async load(p) {
    const same = p && this.key === p.key; if (!same) this.flushDelay(); this.key = p?.key; if (!same) { this.pause(); this.t = 0; this.cur = 0; this.track = 0; this.whole = false; this.drafts = []; this.neoOn = null; this.peeking = null; } this.p = p; $('main').classList.toggle('idle', !p?.tracks?.length);
    this.tracks = (p?.tracks || []).map((t, i) => ({ ...t, song: this.drafts[i] ? { ...t.song, sections: this.drafts[i] } : t.song })); this.tracks.forEach(t => this.plan(t)); if (this.track >= this.tracks.length) this.track = 0; this.cur = Math.max(0, Math.min(this.cur, this.sections.length - 1)); this.robots();
    this.openCode(null, true); this.showCode(); this.redraw = true; this.apply(); if (!p?.tracks?.length) { this.turn++; this.musicText = null; this.setMusic(null); return; }
    const text = this.tracks[0].song.audioName || ''; if (same && text === this.musicText) return; const n = ++this.turn, key = this.key;
    this.musicText = null;
    this.coming = true;
    /* 드라이브에서 받는 동안 앞 곡의 음악이 나오지 않게 비워 둔다 */
    const slow = setTimeout(() => { if (n === this.turn) { this.setMusic(null); this.coming = true; this.songB.textContent = '⬇ 음악 받는 중…'; } }, 300), m = await music.find(this.tracks[0].song).catch(() => null); clearTimeout(slow); if (m?.why && n === this.turn) toast(m.why, true); if (n === this.turn && key === this.key) { this.musicText = text; this.setMusic(m); }
  }
  plan(t) { t.tl = timeline(t.song, this.M); t.light = new Lights(t.tl, this.M); t.bars = barsOf(t.song, window.NeoPalette); }
  robots() { const list = this.p?.robots?.length ? this.p.robots : [{}]; this.stage.setRobots?.(list.map(r => ({ ...r, track: this.tracks[r.track] ? r.track : 0, bars: this.neoOn === false ? [] : (this.tracks[r.track] || this.tracks[0])?.bars.length ? (this.tracks[r.track] || this.tracks[0]).bars : this.neoOn ? [0, 1, 2, 3] : [] }))); this.last = null; this.neoButton(); }
  neoButton() { const on = this.neoOn ?? this.tracks.some(t => t.bars.length), b = $('bNeo'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '💡 네오픽셀 켜짐' : '💡 네오픽셀'; }
  toggleNeo() { this.neoOn = !(this.neoOn ?? this.tracks.some(t => t.bars.length)); this.robots(); this.apply(); }
  /* ---- 음원 ---- */
  setMusic(m) {
    this.coming = false; if (this.playing || this.starting) this.pause(); this.yt?.destroy(); this.yt = null; this.file.pause(); this.music = m; this.wave = null; this.audio = this.file; const yt = m?.kind === 'yt', ready = !!m && !m.missing; $('ytBox').hidden = !yt; document.body.classList.toggle('hasYt', yt); this.fit?.();
    if (ready && !yt) { this.file.src = m.url; this.file.playbackRate = this.rate; this.file.onloadedmetadata = () => { this.redraw = true; }; music.peaks(m).then(p => { if (this.music === m) { this.wave = p; this.redraw = true; } }).catch(() => {}); } else this.file.removeAttribute('src');
    if (yt) { this.yt = this.audio = new YtMedia($('ytBox').firstElementChild, m, toast); this.yt.onstop = () => { if (this.playing) this.pause(); }; if (this.rate !== 1) this.yt.playbackRate = this.rate; if (this.t > this.lag) this.yt.currentTime = this.t - this.lag; }
    const name = m ? m.name.replace(/\.[^.]{2,4}$/, '') : ''; this.songB.textContent = m ? (yt ? '▶ ' : '🎵 ') + (name.length > 15 ? name.slice(0, 14) + '…' : name) + (m.missing ? ' — 파일 고르기' : '') : '🎵 음원 넣기'; this.songB.classList.toggle('warn', !!m?.missing); this.songB.title = m ? `${m.name} — 눌러서 바꿔요` : '유튜브 또는 내 음악 파일을 골라요';
    this.delayBox.hidden = !ready; this.delay.value = Math.round((m?.delay || 0) * 1000); this.redraw = true; this.fit?.();
  }
  get sound() { return !!this.music && !this.music.missing; }
  /** 음악이 준비됐는가 (유튜브는 영상이 열릴 때까지) */
  async musicReady(current = () => true) { while (current() && this.tracks.length && this.musicText !== (this.tracks[0]?.song.audioName || '')) await new Promise(r => setTimeout(r, 40)); if (!current()) return;
    if (this.yt?.failed) this.setMusic(this.music);
    await this.yt?.ready;
  }
  /* 음악이 실제로 흐르는가. 유튜브 광고·버퍼링 동안은 거짓 */
  get moving() { return this.yt ? this.yt.moving : !this.file.paused && !this.file.seeking && this.file.readyState > 2; }
  /* ---- 시계 ---- */
  mark() { this.base = this.t; this.clock = performance.now(); }
  async play() {
    if (!this.tracks.length || this.playing || this.starting) return; if (this.coming) { toast('음악을 받는 중이에요. 잠깐 뒤에 눌러 주세요'); return; } if (this.t >= this.dur - .05) this.seek(0); if (this.yt?.failed) this.setMusic(this.music); const n = this.starting = {}, live = this.live?.on ? this.live : null, withMusic = this.sound && this.t - this.lag < (this.yt ? this.yt.duration : this.file.duration || Infinity) - .05;
    if (withMusic && this.yt) { this.playB.textContent = '⏳ 여는 중…'; try { await this.yt.ready; } catch (e) { if (this.starting === n) { this.starting = null; this.playB.textContent = '▶ 재생'; } throw e; } } if (this.starting !== n) return;
    this.playing = true; this.playB.textContent = '⏸ 멈춤'; this.hold = null; this.peek(null);
    if (live) { if (this.rate !== 1) this.setRate(1); let at; try { at = live.begin(this.t - this.gap); } catch (e) { this.pause(); throw e; } this.hold = at; this.mark(); await new Promise(r => setTimeout(r, Math.max(0, at - performance.now() - (withMusic && !this.lag ? 60 : 0)))); if (this.starting !== n || !this.playing) return; this.hold = null; }
    this.mark(); if (withMusic) {
      /* 기다리는 동안 배속이 바뀔 수 있으니 조금씩 다시 잰다 */
      for (let left; (left = (this.lag - this.base) / this.rate * 1000 - (performance.now() - this.clock)) > 1;) { await new Promise(r => setTimeout(r, Math.min(100, left))); if (this.starting !== n || !this.playing) return; }
      this.audio.currentTime = Math.max(0, this.t - this.lag); try { await this.audio.play(); } catch (e) { if (this.starting !== n || !this.playing) return; if (e.name === 'NotAllowedError') { toast('브라우저가 소리를 막았어요. 화면에서 ⏸ 멈춤을 누른 뒤 ▶ 재생을 눌러 주세요.', true); return; } toast(this.yt ? e.message : '이 음악 파일은 재생할 수 없어요. 소리 없이 움직여요.', true); this.music = { ...this.music, missing: true }; } this.mark(); }
  }
  pause(end) {
    this.starting = null; if (this.playing && this.sound && !this.audio.paused && !this.audio.ended && this.audio.currentTime + this.lag > this.t) this.t = Math.min(this.dur, this.audio.currentTime + this.lag);
    if (this.playing) this.live?.[end ? 'finish' : 'pause'](); this.playing = false; this.hold = null; this.audio.pause(); this.redraw = true; this.playB.textContent = '▶ 재생';
  }
  /** onToggle 이 참을 돌려주면 재생을 대신 맡은 것이다 (공연에서 다음 곡을 기다리는 동안) */
  toggle() { if (!this.playing && !this.starting && this.onToggle?.()) return; return this.playing || this.starting ? this.pause() : this.play(); }
  seek(t) {
    const again = this.starting === this.moved && !!this.moved || this.playing && (this.live?.on || this.sound && (this.lag > 0 || this.audio.ended && t < this.audio.duration)); if (again) this.pause(); this.t = Math.max(0, Math.min(this.dur, t)); if (this.sound) this.audio.currentTime = Math.max(0, Math.min(this.t - this.lag, this.audio.duration || this.t)); this.mark(); this.redraw = true; this.apply();
    if (!again) return; const n = this.starting = this.moved = {}; this.playB.textContent = '⏸ 멈춤';      // 옮긴 자리에서 이어서 재생. 그 사이 멈춤·비상 멈춤을 누르면(pause) 없던 일이 된다
    const go = () => { if (this.starting !== n) return; if (this.drag) { setTimeout(go, 100); return; } this.starting = null; Promise.resolve(this.play()).catch(x => { console.error(x); toast(x.message || String(x), true); }); }; setTimeout(go, this.live?.on ? 350 : 60);
  }
  /* 사람이 옮길 때: 고른 구간과 코드도 그 자리로 따라간다 */
  go(t) { this.seek(t); const i = this.sectionAt(this.t - this.gap); if (i >= 0) this.pick(i); this.apply(); }
  home() { this.pause(); this.go(0); }
  tick() {
    if (this.dpr !== devicePixelRatio) { this.dpr = devicePixelRatio; this.redraw = true; this.fit?.(); }      // 창 크기 그대로 모니터만 바뀔 때
    if (this.peeking) this.peekTick();
    if (this.playing && !this.drag && this.hold === null) {
      const heard = this.sound && !this.audio.paused && !this.audio.ended; let t = heard ? this.audio.currentTime + this.lag : this.base + (performance.now() - this.clock) / 1000 * this.rate; const s = this.loop && this.section(), g = this.gap;
      const end = s && s === this.sections.at(-1) && s.end === s.start ? this.dur : s && s.end + g;
      if (s && end > s.from + g && (t >= end || t < s.from + g - .05)) { this.seek(s.from + g); return; }
      if (this.live?.on) this.live.follow(t - this.gap - (heard && !this.moving ? .25 : 0));      // 음악이 아직 안 흐르면 로봇 시계를 조금 앞에 세워 둔다
      if (t >= this.dur) { this.t = this.dur; this.pause(true); this.apply(); this.onEnd?.(); } else { if (heard) { this.base = t; this.clock = performance.now(); } this.t = t; this.apply(); } this.redraw = true;
    }
    if (this.redraw && !document.hidden) { this.redraw = false; this.draw(); }
  }
  apply() {
    if (this.peeking) return; if (!this.tracks.length) { this.stage.pose?.([{ D: still, idle: true, ...this.p?.pose?.() }]); return; } const t = this.t - this.gap, idle = !this.playing && this.t === 0;
    this.stage.pose?.(this.tracks.map(k => { const l = k.light.at(Math.max(0, t)); return { D: poseAt(k.tl, t), neo: t < 0 ? null : l.neo, bits: l.bits, idle }; }));
    const at = lineAt(this.tracks[this.track].tl, t); if (at && this.playing && !this.loop && at.no !== this.cur) this.pick(at.no); this.running(at && (this.playing || this.t > 0) && at.no === this.cur ? at : null);
  }
  /** 동작 하나(코드)나 갤러리의 공연 하나(곡)를 3D 로 미리 본다. null = 그만 */
  peek(code) { if (!code || this.playing || this.starting) { if (this.peeking) { this.peeking = null; this.apply(); } return; } const tl = timeline(code.sections ? code : { tempo: this.tracks[0]?.song.tempo || 20, sections: [{ code, start: 0 }] }, this.M); this.peeking = { tl, light: new Lights(tl, this.M), at: performance.now() }; }
  peekTick() { const k = this.peeking, t = (performance.now() - k.at) / 1000 % (k.tl.dur + .5), l = k.light.at(Math.min(t, k.tl.dur)), one = { D: poseAt(k.tl, t), neo: l.neo, bits: l.bits }; this.stage.pose?.((this.tracks.length ? this.tracks : [0]).map(() => one)); }
  sectionAt(t) { const s = this.sections; let i = 0; while (i < s.length - 1 && s[i + 1].start <= t) i++; return i; }
  /** 📜 전체 코드 보기(읽기 전용) ↔ 구간 고치기 */
  setWhole(on) { if (!!this.whole === on) return; this.flushDraft(); this.whole = on; this.shown = null; this.redraw = true; this.showCode(); }
  step(d) { this.setWhole(false); const i = Math.max(0, Math.min(this.sections.length - 1, this.cur + d)); if (i !== this.cur) { this.pick(i); this.seek(this.sections[i].from + this.gap); } }
  pick(i) { if (this.whole) { if (i !== this.cur) { this.cur = i; this.redraw = true; } return; } if (i === this.cur && this.shown === this.key + i + ':' + this.track) return; this.flushDraft(); this.cur = i; this.redraw = true; this.showCode(); }
  /* ---- 시간표 ---- */
  draw() {
    if (!this.tracks.length) return; const box = this.cv.parentElement, W = box.clientWidth, d = this.dur, wave = this.wave ? 34 : this.yt ? 16 : 0, RH = 21, CH = 19, AY = 16 + wave + this.tracks.length * (RH + CH + 4), H = AY + RH, dpr = Math.min(devicePixelRatio, 2) * this.stage.uiZoom, g = this.cv.getContext('2d'); if (!W) return;
    if (this.cv.style.width !== W + 'px' || this.cv.style.height !== H + 'px' || this.cv.width !== Math.round(W * dpr) || this.cv.height !== Math.round(H * dpr)) { this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px'; this.fit?.(); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0b0f18'; g.fillRect(0, 0, W, H); const pps = W / d, step = [.5, 1, 2, 5, 10, 20, 30, 60].find(s => s * pps > 46) || 60; g.font = '11px sans-serif'; g.lineWidth = 1;
    let labelEnd = 0;
    for (let s = 0; s <= d; s += step) { const x = Math.round(s * pps) + .5; g.strokeStyle = '#26324f'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillStyle = '#8f9cc0'; const say = +s.toFixed(1) + '초', sw = g.measureText(say).width; const left = Math.min(x + 3, W - sw - 2); if (left >= labelEnd) { g.fillText(say, left, 11); labelEnd = left + sw + 5; } }
    if (this.wave) { g.fillStyle = '#3f568a'; const mid = 16 + wave / 2; for (let x = 0; x < W; x++) { const v = this.wave[Math.min(this.wave.length - 1, Math.max(0, Math.floor((x / pps - this.lag) * 100)))] || 0, y = Math.max(1, v * wave / 2 * .95), at = (x / pps - this.lag) * 100; if (at >= 0 && at < this.wave.length) g.fillRect(x, mid - y, 1, y * 2); } }
    const text = (t, x, y, w, hh) => { if (w < 24) return; g.save(); g.beginPath(); g.rect(x + 1, y, w - 3, hh); g.clip(); g.fillStyle = '#fff'; g.font = '12px "Malgun Gothic",sans-serif'; g.fillText(t, x + 5, y + hh / 2 + 4); g.restore(); };
    if (this.yt) { const w = this.yt.duration * pps; g.fillStyle = '#5a2330'; g.fillRect(this.lag * pps, 17, w, 13); text('▶ ' + this.music.name, this.lag * pps, 16, w, 14); }
    this.tracks.forEach((k, n) => { const y = 16 + wave + n * (RH + CH + 4), dl = this.gap;
      k.tl.sections.forEach((s, i) => { const end = s.end > s.start ? s.end : k.tl.sections[i + 1]?.start ?? Math.max(s.to, d - dl), x = (s.start + dl) * pps, w = Math.max(2, (end - s.start) * pps), on = n === this.track && i === this.cur && (!this.whole || this.loop), over = s.to - end > .05 || s.late;
        g.fillStyle = on ? '#2d4f9c' : '#26344f'; g.fillRect(x, y, w - 1, RH); g.strokeStyle = on ? '#ffd166' : '#4a5a88'; g.lineWidth = on ? 2 : 1; g.strokeRect(x + .5, y + .5, w - 2, RH - 1); text((this.tracks.length > 1 && !i ? k.label + ' · ' : '') + s.name + (w > 92 ? '  ' + f1(end - s.start) + '초' : ''), x, y, w, RH);
        g.fillStyle = 'rgba(80,100,150,.18)'; g.fillRect(x, y + RH, w - 1, CH); const cx = (s.from + dl) * pps, cw = (s.to - s.from) * pps, st = k.tl.steps.filter(q => q.no === i), back = st.length && st[0].from.every((v, j) => Math.abs(v - st.at(-1).to[j]) < .05);
        if (cw > 0) { g.fillStyle = over ? '#d94a4a' : back ? '#2fa36a' : '#3b9a9a'; g.fillRect(cx, y + RH, Math.max(1, cw), CH); } g.setLineDash([3, 3]); g.strokeStyle = '#5a6a98'; g.lineWidth = 1; g.strokeRect(x + .5, y + RH + .5, w - 2, CH - 1); g.setLineDash([]); text(cw > 0 ? f1(s.to - s.from) + '초' + (over ? ' ⚠ 넘침' : '') : '비어 있어요', Math.max(x, cx), y + RH, w, CH); }); });
    /* 맨 아래 «📜 전체 코드» 줄 (스튜디오 시간표와 같은 자리·색) */
    { const k = this.tracks[this.track], tot = k.tl.works ? Math.max(...k.tl.sections.map(s => s.to)) : 0; this.secY = 16 + wave; this.allY = AY; g.fillStyle = this.whole ? '#4a3d10' : '#262238'; g.fillRect(0, AY, W, RH);
      k.tl.sections.forEach((s, i) => { if (!i) return; const x = Math.round((s.start + this.gap) * pps) + .5; g.strokeStyle = '#4a4470'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, AY); g.lineTo(x, AY + RH); g.stroke(); });
      g.strokeStyle = this.whole ? '#ffd166' : '#5a4f8a'; g.lineWidth = this.whole ? 2 : 1; g.strokeRect(.5, AY + .5, W - 1, RH - 1); text('📜 전체 코드' + (this.tracks.length > 1 ? ' · ' + k.label : '') + (tot ? '  ' + f1(tot) + '초' : '') + (this.whole ? '  (읽기 전용)' : '  · 눌러서 합쳐 보기'), 3, AY, W - 3, RH); }
    const px = this.t * pps; g.strokeStyle = '#ff4d4d'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke();
    this.time.replaceChildren(h('b', {}, f2(this.t)), ' / ' + f2(d) + ' 초'); const s = this.section(); this.name.textContent = (this.p.title || '') + (this.whole ? ' › 📜 전체 코드' : s ? ' › ' + s.name : ''); this.cv.setAttribute('aria-valuemin', 0); this.cv.setAttribute('aria-valuemax', f1(d)); this.cv.setAttribute('aria-valuenow', f1(this.t)); this.cv.setAttribute('aria-valuetext', f1(this.t) + '초');
  }
  /* ---- 코드 주머니: 스튜디오의 블록 편집기(vendor/studio/blocks.js)가 #pText 를 블록으로 보여 주고 고친다 ---- */
  editor() {
    window.__flushDraft = () => queueMicrotask(() => this.flushDraft());      // 블록 편집기가 글을 다 넣은 바로 뒤에 — 도중에 구간이 바뀌면 블록 화면이 못 따라온다
    const ta = this.ta = $('pText'), box = ta.parentElement; this.pre = box.querySelector('.hl'); this.gut = box.querySelector('.gut'); this.bar = box.querySelector('.runLineBar'); $('codeClose').onclick = () => this.openCode(false); $('pRun').onclick = act(() => this.toggle());
    this.secSel = h('select', { 'aria-label': '구간', onchange: e => { if (e.target.value === 'all') { this.setWhole(true); return; } const i = +e.target.value; this.setWhole(false); this.pick(i); this.seek((this.sections[i]?.from ?? 0) + this.gap); } }); this.trackSel = h('select', { 'aria-label': '역할', onchange: e => { this.flushDraft(); this.track = +e.target.value; this.cur = Math.min(this.cur, this.sections.length - 1); this.showCode(); this.redraw = true; } });
    const b = (label, title, fn) => h('button', { type: 'button', class: 'pcWinB', title, 'aria-label': title, onclick: fn }, label); this.moreB = b('⋯', '구간 고치기 (이름·시작·나누기·지우기)', () => { this.more = !this.more; this.showMore(); }); this.moreBox = h('div', { class: 'codeMore', hidden: true });
    $('codeSec').append(this.trackSel, b('‹', '앞 구간', () => this.step(-1)), this.secSel, b('›', '다음 구간', () => this.step(1)), this.moreB, this.moreBox);
    ta.onscroll = () => this.scrolled(); ta.addEventListener('input', () => { if (this.filling) return; this.paint(); clearTimeout(this.wait); this.wait = setTimeout(() => this.flushDraft(), 150); }); ta.addEventListener('blur', () => this.flushDraft());
    addEventListener('studio:block-view', () => { this.footer(); setTimeout(() => { this.live_ = null; this.running(this.raw); }); });      // 글자 칸이 나타난 뒤라야 실행 줄로 굴러간다
    window.BlocksHost.say = toast; window.BlocksHost.peek = code => this.peek(code);
    /* 왼쪽 도구 상자: 고른 블록 다음(없으면 맨 끝)에 넣을 블록을 고른다 */
    const lib = window.robotClipLibrary; $('toolCats').append(...lib.paletteCategories.map(c => { const x = h('button', { type: 'button', title: c, 'aria-label': c, onclick: () => { const list = $('codeBlockList'), on = list.querySelector('.codeBlock.is-active'), top = list.querySelector(':scope > .codeBlockItems'); const slot = on?.nextElementSibling?.matches('.codeClipSlot') ? on.nextElementSibling : top?.lastElementChild, plus = slot?.querySelector('.clipSlotButton'); if (!plus) return; if (plus.getAttribute('aria-expanded') !== 'true') plus.click(); const m = slot.querySelector('.clipPicker'); m?.classList.add('fromBox'); [...m?.querySelectorAll('.clipCategory') || []].find(q => q.dataset.blockCategory === c)?.click(); (m?.querySelector('.clipChoices button:not(:disabled)') || m?.querySelector('button:not(:disabled)'))?.focus(); } }, c); lib.decorateCategoryButton(x, c); return x; }));
  }
  /** 코드 주머니를 열고 닫는다. 곡 탭과 공연 탭은 따로 기억한다 — 공연에서는 닫힌 채로 시작해 로봇들이 가려지지 않는다 */
  openCode(on, quiet) { const at = this.p?.code === false ? 'show' : 'edit'; if (!quiet) this.codeOpen[at] = on; const show = !!this.tracks.length && (this.codeOpen[at] ?? (at === 'edit' && innerWidth / this.stage.uiZoom > 900 && !this.tracks[0].readOnly)); if (!show && !quiet) this.flushDraft(); $('pouchBox').hidden = !show; document.body.dataset.mode = show ? 'code' : ''; $('bCode').classList.toggle('on', show); $('bCode').setAttribute('aria-pressed', show); this.fit?.(); if (show) this.showCode(); }
  showCode() {
    const k = this.tracks[this.track]; if (!k || $('pouchBox').hidden) return; const S = k.song.sections, s = S[this.cur] || S[0], all = this.whole ? wholeCode(k.song, k.tl) : null, id = this.key + (all ? 'all' : this.cur) + ':' + this.track; this.live_ = null; this.from = all?.at; this.moreB.disabled = !!all || !!k.readOnly;
    this.trackSel.hidden = this.tracks.length < 2; this.trackSel.replaceChildren(...this.tracks.map((t, i) => h('option', { value: i, selected: i === this.track }, t.label))); this.secSel.replaceChildren(...S.map((x, i) => h('option', { value: i, selected: !all && i === this.cur }, `${i + 1}. ${x.name || '구간'} (${f1(+x.start || 0)}초)`)), h('option', { value: 'all', selected: !!all }, '📜 전체 코드 (보기만)'));
    const code = all ? all.text : s?.code || ''; const readOnly = !!all || !!k.readOnly; if (this.shown !== id || this.ta.value !== code || this.ta.readOnly !== readOnly) { this.shown = id; clearTimeout(this.wait); this.wait = null; const fire = v => { this.ta.value = v; this.ta.dispatchEvent(new Event('input', { bubbles: true })); }; this.filling = true; this.ta.readOnly = readOnly; if (this.ta.value === code) fire('//'); fire(code); this.filling = false; this.ta.scrollTop = 0; $('codeBlockList').scrollTop = 0; }      // 구간이 바뀌면 편집기의 되돌리기도 새로 시작한다
    this.paint(); this.footer(); this.showMore(); this.running(this.raw);
  }
  paint() {
    const L = this.ta.value.split('\n'), k = this.tracks[this.track]; this.bad = new Map((this.p?.bad?.(this.whole ? '전체' : k?.song.sections[this.cur]?.name || '구간', this.ta.value) || []).map(b => [b.line - 1, b.why]));
    this.pre.innerHTML = L.map(l => '<span>' + this.M.paint(l) + '</span>').join('\n') + '\n '; this.bad.forEach((_, i) => { this.pre.children[i]?.classList.add('pErr'); }); this.gut.textContent = L.map((_, i) => i + 1).join('\n') + '\n\n '; this.ta.parentElement.style.setProperty('--gw', Math.max(2, String(L.length).length) * 7 + 16 + 'px'); this.scrolled();
  }
  scrolled() { this.pre.scrollTop = this.gut.scrollTop = this.ta.scrollTop; this.pre.scrollLeft = this.ta.scrollLeft; this.place(); }
  typed(code) { if (this.whole || this.tracks[this.track]?.readOnly) return; const k = this.tracks[this.track], s = k?.song.sections[this.cur]; if (!s || s.code === code) return; const S = copy(k.song.sections); S[this.cur].code = code; this.change(S); }
  /* 고친 구간들을 화면에 먼저 보인다. 저장은 «저장» 을 눌러야 된다 */
  change(S, cur = this.cur) { const k = this.tracks[this.track], kept = this.p.tracks[this.track].song.sections; this.drafts[this.track] = JSON.stringify(S) === JSON.stringify(kept) ? null : S; k.song = { ...k.song, sections: S }; this.plan(k); this.robots(); this.redraw = true; if (cur !== this.cur || this.shown === null) { this.cur = cur; this.showCode(); } this.apply(); this.footer(); this.onDraft?.(); }
  showMore() {
    const k = this.tracks[this.track], S = k?.song.sections, s = S?.[this.cur]; this.moreBox.hidden = !this.more || !s || !!this.whole || !!k?.readOnly; this.moreB.classList.toggle('on', !!this.more); this.moreB.setAttribute('aria-expanded', !this.moreBox.hidden); if (this.moreBox.hidden || this.moreBox.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    const now = () => Math.max(0, Math.round((this.t - this.gap) * 100) / 100), put = (list, i) => { list.sort((a, b) => a.start - b.start); list.forEach((x, n) => { const next = list[n + 1]; if (next && (x.end > next.start || x.end <= x.start)) x.end = next.start; }); this.shown = null; this.change(list, Math.max(0, Math.min(list.length - 1, i))); };
    const current = () => { this.flushDraft(); return copy(k.song.sections); };
    const move = v => { if (!(v >= 0)) return; const list = current(), x = list[this.cur], prev = list[this.cur - 1]; if (prev && Math.abs(prev.end - x.start) < .05) prev.end = v; x.start = v; put(list, 0); this.pick(this.tracks[this.track].song.sections.indexOf(x)); };
    this.moreBox.replaceChildren(h('label', { class: 'f' }, '구간 이름', h('input', { value: s.name, maxLength: 40, onchange: e => { const list = current(); list[this.cur].name = e.target.value; e.target.blur(); this.shown = null; this.change(list); } })), h('label', { class: 'f' }, '시작 (초)', h('input', { type: 'number', min: 0, step: .1, value: +(+s.start).toFixed(2), onchange: e => { const v = +e.target.value; e.target.blur(); move(v); } })),
      h('div', { class: 'row' }, btn('⏱ 지금 자리에서 시작', () => move(now()), '', { title: '빨간 선이 있는 시각을 이 구간의 시작으로 해요' }), btn('＋ 지금 자리에 새 구간', () => { const t = now(), list = current(); if (list.some(x => Math.abs(x.start - t) < .1)) throw new Error('이 자리에는 이미 구간이 있어요. 시간표에서 빨간 선을 옮긴 뒤 눌러 주세요.'); const x = { name: '새 구간', start: t, end: 0, off: 0, code: '' }, i = list.filter(y => y.start < t).length; if (list[i - 1]) { x.end = list[i - 1].end > t ? list[i - 1].end : list[i]?.start || 0; list[i - 1].end = t; } list.splice(i, 0, x); put(list, i); }), btn('🗑 구간 지우기', () => { const list = current(); if (list.length < 2) throw new Error('구간은 하나 이상 있어야 해요'); if (list[this.cur].code.trim() && !confirmIdle(`«${s.name || '구간'}»을 지울까요? 저장하기 전에는 «버리기»로 돌아올 수 있어요.`)) return; const [x] = list.splice(this.cur, 1), prev = list[this.cur - 1]; if (prev && Math.abs(prev.end - x.start) < .05) prev.end = x.end > x.start ? x.end : 0; put(list, this.cur - 1); }, 'warn')));
  }
  footer() {
    const k = this.tracks[this.track]; if (!k) return; const d = this.drafts[this.track], bad = this.bad?.size ? [...this.bad][0] : null, blocks = !$('codeBlocks').hidden, loose = blocks && $('codeBlockList').querySelectorAll(':scope > .codeBlockItems > .codeBlock:not([data-kind="bundle"]):not([data-kind="repeat"])').length > 14, note = k.readOnly ? k.note : this.whole ? '보기만 해요. 고치려면 시간표에서 구간을 눌러요' : k.note;
    $('codeFoot').replaceChildren(...[bad && h('div', { class: 'issue' }, `${bad[0] + 1}번째 줄 — ${bad[1]}`), h('div', { class: 'row' },
      d && [btn(k.saveLabel || '💾 저장', async () => {
        if (this.saving) return;
        clearTimeout(this.wait); this.typed(this.ta.value); this.saving = true; this.footer();
        try { await k.save(this.drafts[this.track]); } finally { this.saving = false; this.footer(); }
      }, 'pri', { disabled: !!this.saving }), btn('버리기', () => { if (!confirmIdle('이 곡에서 고친 코드를 버리고 저장된 코드로 돌아갈까요?')) return; this.drafts[this.track] = null; k.song = this.p.tracks[this.track].song; this.cur = Math.min(this.cur, k.song.sections.length - 1); this.plan(k); this.robots(); this.shown = null; this.showCode(); this.apply(); this.redraw = true; this.onDraft?.(); }, 'warn', { disabled: !!this.saving, title: '고친 것을 버리고 저장된 곡으로 돌아가요' })],
      (this.whole || !d) && note && h('span', { class: 'small dim' }, note), h('span', { class: 'grow' }), loose && btn('🧺 동작끼리 묶기', () => { window.applyCodeEditorText(window.groupSongExample({ n: '', t: this.ta.value })); }, '', { title: 'Work 여러 줄을 동작 하나로 묶어 짧게 보여 줘요. 움직임은 그대로예요' }), blocks && [btn('↶', () => { window.canvasHistory(false); }, '', { title: '되돌리기 (Ctrl+Z)', 'aria-label': '되돌리기' }), btn('↷', () => { window.canvasHistory(true); }, '', { title: '다시 하기 (Ctrl+Y)', 'aria-label': '다시 하기' })],
      btn('📋', async () => { await copyText(this.ta.value); toast(`${this.whole ? '전체' : '이 구간의'} 코드를 복사했어요. 스튜디오에 붙여 넣을 수 있어요`); }, '', { title: this.whole ? '전체 코드 복사' : '이 구간의 코드 복사', 'aria-label': '코드 복사' }))].filter(Boolean));
  }
  running(at) {
    this.raw = at; if (at && this.whole && this.from) at = { ...at, ln: at.ln + this.from[at.no] }; this.at = at; const key = at ? at.ln + '|' + JSON.stringify(at.rep || '') : ''; if (key === this.live_) return; this.live_ = key; if ($('pouchBox').hidden) return;
    if (!$('codeBlocks').hidden) { window.syncPlayingCodeClip(at ? at.ln : null); window.syncLoopRounds(at?.rep || null); return; }
    this.bar.hidden = !at; if (at) { const y = at.ln * LH; if (document.activeElement !== this.ta && (y < this.ta.scrollTop + LH || y > this.ta.scrollTop + this.ta.clientHeight - 2 * LH)) this.ta.scrollTop = y - this.ta.clientHeight * .3; this.place(); }
  }
  place() { if (this.at) this.bar.style.transform = `translateY(${this.at.ln * LH + 6 - this.ta.scrollTop}px)`; }
}
