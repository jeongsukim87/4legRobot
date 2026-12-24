/* 🎯 조종 미션 — 3D 조종기를 끌어 보며 조종법을 익힌다 (시나리오: 안티그래비티 초안, 2026-12-17)
   · 카드·단추·장 클리어 축하는 공통 mission_card.js 가 맡는다. 여기서는 «무엇이 되면 성공인가» 만 안다.
   · ctrl_tab.js 가 끌기·누르기를 끝낼 때 'ctrl:act' 이벤트(A끌기:N · B끌기:E · B연타:2)를 보낸다. */
(function () {
  if (!window.MissionCard || !document.getElementById('ctPad')) return;
  const MIS = [
 {
  "id": "step",
  "title": "입구로 들어가기",
  "story": "무너진 건물 입구에 도착했어요. 스피봇을 안으로 들여보내요.",
  "goal": "3D 조종기의 A를 누른 채 위로 기울여 앞으로 걸어요.",
  "hints": [
   "3D 조종기 왼쪽의 A 버튼을 찾아보세요.",
   "A를 누른 채 위(↑)로 끌면 조종기가 기울어져요. 놓으면 앞으로 걸어요."
  ],
  "done": "첫 걸음을 떼었어요! 이제 돌무더기를 피해 가 봐요.",
  "chapter": "A로 걷기",
  "checks": [
   "A 기울이기 → 앞"
  ]
 },
 {
  "id": "dodge",
  "title": "돌무더기 피하기",
  "story": "복도 한가운데에 돌무더기가 막고 있어요. 양옆으로 피해 가요.",
  "goal": "A를 누른 채 왼쪽·오른쪽으로 한 번씩 기울여 옆으로 걸어요.",
  "hints": [
   "A를 누른 채 왼쪽(←)으로 끌어 기울였다 놓아 봐요.",
   "이어서 오른쪽(→)으로도 기울였다 놓으면 성공이에요."
  ],
  "done": "양옆으로 거뜬히 피했어요! 이제 비스듬한 좁은 틈을 지나가요.",
  "chapter": "A로 걷기",
  "checks": [
   "A 기울이기 → 왼쪽",
   "A 기울이기 → 오른쪽"
  ]
 },
 {
  "id": "slant",
  "title": "좁은 틈 지나기",
  "story": "기둥 사이로 비스듬한 좁은 틈이 나 있어요. 비스듬히 빠져나가요.",
  "goal": "A를 누른 채 오른쪽 위(↗)·왼쪽 위(↖)로 한 번씩 기울여요.",
  "hints": [
   "조종기 안내엔 4방향만 보이지만 A는 비스듬한 4방향(↖ ↗ ↙ ↘)도 돼요.",
   "A를 누른 채 ↗로 끌어 기울였다 놓고, ↖로도 한 번 더 해요."
  ],
  "done": "좁은 틈을 빠져나왔어요! 이제 B 버튼으로 구조 기능을 써 봐요.",
  "chapter": "A로 걷기",
  "checks": [
   "A 기울이기 → 오른쪽 앞",
   "A 기울이기 → 왼쪽 앞"
  ]
 },
 {
  "id": "skill",
  "title": "구조 기능 켜기",
  "story": "장애물을 피하고 넘어가야 해요. B로 기능 A와 기능 B를 써 봐요.",
  "goal": "B를 누른 채 위·오른쪽으로 기울여 기능 A·B를 실행해요.",
  "hints": [
   "B를 누른 채 한 방향으로 쭉 끌어 기울여요. 비스듬히 놓으면 취소돼요.",
   "위로 기울이면 기능 A(옆으로 비켜가기), 오른쪽은 기능 B(장애물 넘어가기)예요."
  ],
  "done": "장애물을 멋지게 넘었어요! 이제 구조 대원에게 신호를 보내요.",
  "chapter": "B로 기능",
  "checks": [
   "B 기울이기 → 기능 A",
   "B 기울이기 → 기능 B"
  ]
 },
 {
  "id": "signal",
  "title": "반갑게 신호 보내기",
  "story": "구조 대원에게 반갑게 손을 흔들어요. B를 짧게 연달아 눌러 봐요.",
  "goal": "B를 짧게 2번·3번 눌러 기능 E·F를 실행해요.",
  "hints": [
   "기울이지 말고 B를 짧고 빠르게 톡톡 눌러 보세요.",
   "2번 누르면 기능 E(창작 · 1곡 모드), 3번 누르면 기능 F(일어나 만세)예요."
  ],
  "done": "신호를 보냈어요! 이제 로봇과 연결할 «우리 번호»를 맞춰 봐요.",
  "chapter": "B로 기능",
  "checks": [
   "B 2번 누르기",
   "B 3번 누르기"
  ]
 },
 {
  id: 'blank', optional: true, chapter: '내 동작', title: '빈 칸 체험',
  story: '점선 칸에는 내 동작을 넣어 둘 수 있어요.',
  goal: '왼쪽 «🚶 걷기 · 화면에서 눌러 보기»의 점선 칸을 눌러요.',
  hints: ['점선 대각선 칸(↖ ↗ ↙ ↘) 중 하나를 눌러요.', '이미 동작이 있으면 그대로 실행해도 돼요.'],
  checks: ['대각선 칸 누르기'], done: '이제 «우리 번호»를 맞춰 봐요.'
 },
 {
  id: 'number', art: 'number', chapter: '우리 번호', title: '우리 번호 맞추기',
  story: '번호는 0~50이에요. 3D 조종기에서 버튼으로 번호를 고쳐 봐요.',
  goal: '3D 조종기 B로 +1 → −1 → +1 후 노란 «A+B»를 눌러요.',
  hints: ['단계마다 8초 안에 해요. 3D 조종기 B를 1번 → 빠르게 5번 → 1번 눌러요.', '마지막으로 조종기 아래 뜨는 노란 «A+B» 단추를 눌러 확정해요. (왼쪽 «▶ 3D로 시범 보기» 참고)'],
  checks: ['B 1번 → 번호 +1', 'B 5번 → 번호 −1', 'B 1번 → 번호 +1', 'A+B → 확정'],
  done: '번호를 확정했어요!'
 }
];
  const NEED = { step: ['A끌기:N'], dodge: ['A끌기:W', 'A끌기:E'], slant: ['A끌기:NE', 'A끌기:NW'], skill: ['B끌기:N', 'B끌기:E'], signal: ['B연타:2', 'B연타:3'], blank: ['대각선'], number: ['+1', '-1', '+1', '확정'] };
  const GUIDE = {
    step: { btn: 'A', arrows: [{ act: 'A끌기:N', dx: 0, dy: -1, tag: '↑' }] },
    dodge: { btn: 'A', arrows: [{ act: 'A끌기:W', dx: -1, dy: 0, tag: '←' }, { act: 'A끌기:E', dx: 1, dy: 0, tag: '→' }] },
    slant: { btn: 'A', arrows: [{ act: 'A끌기:NE', dx: 0.707, dy: -0.707, tag: '↗' }, { act: 'A끌기:NW', dx: -0.707, dy: -0.707, tag: '↖' }] },
    skill: { btn: 'B', arrows: [{ act: 'B끌기:N', dx: 0, dy: -1, tag: '↑ A' }, { act: 'B끌기:E', dx: 1, dy: 0, tag: '→ B' }] },
    signal: { btn: 'B', taps: [{ act: 'B연타:2', tag: '×2' }, { act: 'B연타:3', tag: '×3' }] }
  };
  const ovCss = document.createElement('style');
  ovCss.textContent = `body.ctMisLit:not(#_) #ctOv{opacity:.2}
#ctMisOv{position:fixed;inset:0;z-index:25;pointer-events:none;display:none}
#ctMisOv .cmRing,#ctMisOv .cmPulse{position:absolute;transform:translate(-50%,-50%);width:36px;height:36px;border:3px solid #ffd166;border-radius:50%}
#ctMisOv .cmRing{box-shadow:0 0 12px #ffd16699}
#ctMisOv .cmPulse{opacity:0}
#ctMisOv .cmTag{position:absolute;transform:translate(-50%,-50%);padding:2px 7px;border-radius:10px;background:#ffd166;color:#1b1400;font:800 12px/1.2 sans-serif;white-space:nowrap;box-shadow:0 0 10px #ffd166aa}
#ctMisOv svg{position:fixed;inset:0;width:100%;height:100%;overflow:visible}
@keyframes cmGlow{50%{box-shadow:0 0 18px 6px #ffd166cc}}
@keyframes cmFlow{to{stroke-dashoffset:-28}}
@keyframes cmTap{0%{transform:translate(-50%,-50%) scale(.9);opacity:.95}100%{transform:translate(-50%,-50%) scale(2.1);opacity:0}}
@media(prefers-reduced-motion:no-preference){
#ctMisOv .cmRing{animation:cmGlow 1s ease-in-out infinite}
#ctMisOv .cmLine{animation:cmFlow .9s linear infinite}
#ctMisOv .cmPulse{animation:cmTap 1.1s ease-out infinite}}`;
  document.head.appendChild(ovCss);
  const ov = document.createElement('div');
  ov.id = 'ctMisOv';
  ov.setAttribute('aria-hidden', 'true');
  const ctOv = document.getElementById('ctOv');
  if (ctOv) ctOv.after(ov);
  else document.getElementById('main')?.appendChild(ov);
  let raf = 0;
  function stopGuide() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    ov.style.display = 'none';
    if (ov._h) { ov.replaceChildren(); ov._h = ''; }
  }
  function coachOpen() { const c = document.getElementById('coach'); return !!c && c.getClientRects().length > 0; }
  function drawGuide() {
    raf = 0;
    const i = mc.current(), id = i >= 0 ? MIS[i].id : '', g = GUIDE[id];
    if (document.body.dataset.mode !== 'ctrl' || !g || mc.finished()) return stopGuide();
    raf = requestAnimationFrame(drawGuide);
    const pos = !document.getElementById('ctTourModel') && !coachOpen() ? window.CtrlAsm?.control?.buttons?.() : null;
    const p = pos?.[g.btn];
    if (!p) { ov.style.display = 'none'; return; }
    const x = Math.round(p.x), y = Math.round(p.y);
    const parts = ['<i class="cmRing" style="left:' + x + 'px;top:' + y + 'px"></i>'];
    if (g.arrows) {
      const todo = g.arrows.filter(a => !seen.has(a.act));
      if (!todo.length) { ov.style.display = 'none'; return; }
      let svg = '';
      for (const a of todo) {
        const x0 = Math.round(x + a.dx * 20), y0 = Math.round(y + a.dy * 20);
        const x1 = Math.round(x + a.dx * 60), y1 = Math.round(y + a.dy * 60);
        const lx = x1 - a.dx * 10, ly = y1 - a.dy * 10;
        const p1 = Math.round(lx - a.dy * 6) + ',' + Math.round(ly + a.dx * 6);
        const p2 = Math.round(lx + a.dy * 6) + ',' + Math.round(ly - a.dx * 6);
        svg += '<line class="cmLine" stroke="#ffd166" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 8" x1="' + x0 + '" y1="' + y0 + '" x2="' + Math.round(lx) + '" y2="' + Math.round(ly) + '"/>';
        svg += '<polygon fill="#ffd166" points="' + x1 + ',' + y1 + ' ' + p1 + ' ' + p2 + '"/>';
        parts.push('<div class="cmTag" style="left:' + Math.round(x + a.dx * 78) + 'px;top:' + Math.round(y + a.dy * 78) + 'px">' + a.tag + '</div>');
      }
      parts.unshift('<svg>' + svg + '</svg>');
    } else if (g.taps) {
      const todo = g.taps.filter(t => !seen.has(t.act));
      if (!todo.length) { ov.style.display = 'none'; return; }
      parts.push('<i class="cmPulse" style="left:' + x + 'px;top:' + y + 'px"></i>');
      parts.push('<div class="cmTag" style="left:' + x + 'px;top:' + (y - 34) + 'px">톡톡 ' + todo.map(t => t.tag).join(' · ') + '</div>');
    }
    const html = parts.join('');
    ov.style.display = 'block';
    if (ov._h !== html) { ov.innerHTML = html; ov._h = html; }
  }
  function startGuide() { stopGuide(); raf = requestAnimationFrame(drawGuide); }
  const seen = new Set();
  let step = 0;
  const mc = MissionCard.create({ mode: 'ctrl', key: 'ctrl_mission_done', btnId: 'ctMisBtn', cardId: 'ctMis', heading: '조종 미션', missions: MIS,
    title: '3D 조종기로 연습해요', optionalTip: ' ★ 는 선택 미션이에요.',
    onStart(i) {
      if (MIS[i].id === 'blank') document.getElementById('ctSec2').open = true;
      seen.clear();
      step = 0;
      if (MIS[i].id === 'number') window.dispatchEvent(new Event('ctrl:resetNumber'));
      if (GUIDE[MIS[i].id]) startGuide();
      else stopGuide();
    },
    onStop: stopGuide
  });
  const card = document.getElementById('ctMis'), hud = document.getElementById('ctrlHud');
  new ResizeObserver(() => {
    card.style.top = Math.max(56, hud.offsetTop + hud.offsetHeight + 8) + 'px';
  }).observe(hud);
  window.addEventListener('ctrl:act', e => {
    const i = mc.current();
    if (i < 0 || mc.finished()) return;
    const id = MIS[i].id, need = NEED[id];
    if (id === 'number') {
      if (!need.includes(e.detail) && e.detail !== '복귀') return;
      if (need[step] !== e.detail) {
        mc.start(i);
        mc.say?.(e.detail === '복귀' ? '8초가 지나 처음부터 다시 해요.' : '순서가 달라 처음부터 다시 해요.');
        return;
      }
      step++;
      mc.update(need.map((_, j) => j < step));
    } else {
      seen.add(e.detail);
      mc.update(need.map(n => seen.has(n)));
      if (mc.finished()) stopGuide();
    }
  });
})();
