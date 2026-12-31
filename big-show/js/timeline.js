/* 곡 → 시간표. 코드 해석·걸리는 시간은 스튜디오의 parseMotion 그대로 쓰고, 구간을 잇는 방법은 로봇 프로그램의 구간() 과 같다:
   구간은 정한 시각에 시작하고, 앞 구간이 길면 끝나자마자 시작한다. */
const ZERO = () => new Array(12).fill(0);
export function timeline(song, M) {
  const steps = [], lights = [], sections = []; let t = 0, D = ZERO(), base = D, delay = [20, 25].includes(+song.tempo) ? +song.tempo : 20, works = 0;
  (song.sections || []).forEach((s, no) => {
    const plan = Math.max(0, (+s.start || 0) + (+s.off || 0) / 1000), from = Math.max(t, plan); t = from;
    // 대입은 기준만 바꿔요. 반복 안에서도 그 줄을 찾도록 0초 쉬기로 표시해요.
    const resets = new Map(); let code = s.code || '';
    if (code.includes('WorkLst')) code = M.noBlockCmt(code).split('\n').map((line, ln) => {
      const m = /^WorkLst\s*=\s*\[([^\]]+)\]\s*;?$/.exec(line.split('//')[0].trim());
      if (!m) return line;
      const a = m[1].split(',').map(Number); if (a.length !== 12 || !a.every(Number.isFinite)) return line;
      resets.set(ln, a.map((v, i) => v - M.SIM.ui[i])); return 'pause(0)';
    }).join('\n');
    const list = M.parseMotion(code, delay); delay = list.endDelay ?? delay; let moves = 0;
    for (const st of list) {
      if (resets.has(st.ln)) { base = resets.get(st.ln); continue; }
      if (M.displayEvent(st)) { lights.push({ t, s: st, ln: st.ln, no }); continue; }
      const dur = M.motionStepMs(st) / 1000; let from = D, to = D;
      if (st.t === 'work') {
        // 펌웨어는 변화량이 0인 서보에 쓰지 않아요.
        if (base !== D) from = D.map((v, i) => st.d[i] ? base[i] : v);
        to = from.map((v, i) => v + st.d[i]);
        base = base === D ? to : base.map((v, i) => v + st.d[i]);
      } else if (st.t === 'home') base = to = ZERO();
      if (st.t === 'work' || st.t === 'home') moves++;
      steps.push({ at: t, dur, from, to, ln: st.ln, no, rep: st.rep, move: to !== D, sp: st.t === 'work' ? st.sp : 4, delay: st.delay }); D = to; t += dur;
    }
    works += moves; sections.push({ name: s.name || '구간', no, start: +s.start || 0, end: Math.max(+s.end || 0, +s.start || 0), from, to: t, late: from - plan > .03, moves, cut: !!list.cutLine });
  });
  /* 마지막 불빛·표정이 끝날 때까지 보여 준다 */
  const NP = globalThis.NeoPalette, SM = M.matrix, tail = lights.reduce((m, e) => Math.max(m, e.t + (e.s.t === 'neoanim' ? NP?.duration(e.s.animation) || 0 : e.s.t === 'matrix' ? SM?.duration(e.s) || 0 : 0) / 1000), 0);
  return { steps, lights, sections, works, moveEnd: t, dur: Math.max(t, tail, ...sections.map(s => s.end), .1) };
}
/** 구간들을 시간 순서대로 이어 붙인 전체 코드. 구간 사이 쉬는 시간은 basic.pause 로 채워 한 덩어리로 돌려도 때가 같다. at = 구간마다 코드가 시작하는 줄 */
export function wholeCode(song, tl) {
  const L = [`delay = ${+song.tempo === 25 ? 25 : 20}`], at = []; let t = 0;
  (song.sections || []).forEach((s, i) => {
    const q = tl.sections[i], gap = Math.round((q.from - t) * 1000); L.push('', `// ===== ${String(s.name || '구간').replace(/[\r\n]+/g, ' ')} (${q.start.toFixed(1)}초) =====`); if (gap > 0) { L.push(`basic.pause(${gap})`); t += gap / 1000; }
    at.push(L.length); const code = String(s.code || '').trimEnd(); if (code) L.push(...code.split('\n')); t += q.to - q.from;
  });
  return { text: L.join('\n'), at };
}
const find = (list, t, key) => { let lo = 0, hi = list.length - 1; if (hi < 0 || t < list[0][key]) return -1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (list[m][key] <= t) lo = m; else hi = m - 1; } return lo; };
/** t초의 서보 변화값 12개 */
export function poseAt(tl, t) { const o = tl.steps[find(tl.steps, t, 'at')]; if (!o) return ZERO(); if (!o.move || t >= o.at + o.dur) return o.to; const k = (t - o.at) / o.dur; return o.from.map((v, i) => v + (o.to[i] - v) * k); }
/** t초에 실행하는 코드 줄 { no: 구간, ln: 줄, rep } — 구간 사이 쉬는 때는 null */
export function lineAt(tl, t) { const o = tl.steps[find(tl.steps, t, 'at')]; return o && t < o.at + o.dur + 1e-6 ? { no: o.no, ln: o.ln, rep: o.rep } : null; }
/** 불빛·표정: 앞으로 가면 이어서, 되감으면 처음부터 다시 셈한다 (스튜디오 neoAt 과 같은 방법) */
export class Lights {
  constructor(tl, M) { this.list = tl.lights; this.M = M; this.reset(); }
  reset() { this.i = 0; this.last = 0; this.neo = this.M.neoState(); this.mat = null; }
  at(t) {
    if (t < this.last) this.reset(); this.last = t;
    while (this.i < this.list.length && this.list[this.i].t <= t + 1e-9) { const e = this.list[this.i++]; this.M.neoAdvance(this.neo, e.t * 1000); if (e.s.t === 'matrix') this.mat = e; else this.M.neoApply(this.neo, e.s, e.t * 1000); }
    this.M.neoAdvance(this.neo, t * 1000);
    return { neo: this.neo, bits: this.mat ? this.M.matrix.frame(this.mat.s, (t - this.mat.t) * 1000) : null };
  }
}
/** 이 곡이 쓰는 네오픽셀 막대 번호 (0 앞왼쪽 · 1 앞오른쪽 · 2 뒤왼쪽 · 3 뒤오른쪽). 핀을 고르지 않은 곡은 네 막대 모두. 불빛 코드가 없으면 [] */
export function barsOf(song, NP) {
  const lines = (song.sections || []).flatMap(s => String(s.code || '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n')).map(l => l.replace(/\/\/.*$/, '').trim()), conf = lines.map(l => NP.command(l)).find(x => x?.pins);
  if (conf) return conf.pins.map(p => NP.pins.indexOf(p)).filter(i => i >= 0);
  return lines.some(l => NP.read(l) || NP.command(l) || /^strip\s*\.\s*(?:showColor|setBrightness)/.test(l)) ? [0, 1, 2, 3] : [];
}
