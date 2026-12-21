/* 🎯 조종 미션 — 3D 조종기를 끌어 보며 조종법을 익힌다 (시나리오: 안티그래비티 초안, 2026-12-17)
   · 카드·단추·장 클리어 축하는 공통 mission_card.js 가 맡는다. 여기서는 «무엇이 되면 성공인가» 만 안다.
   · ctrl_tab.js 가 끌기·누르기를 끝낼 때 'ctrl:act' 이벤트(A끌기:N · B끌기:E · B연타:2)를 보낸다. */
(function () {
  if (!window.MissionCard || !document.getElementById('ctPad')) return;
  const MIS = [
 {
  "id": "step",
  "title": "입구로 들어가기",
  "story": "무너진 건물 입구에 도착했어요. 조종기로 스피봇을 건물 안으로 들여보내요.",
  "goal": "A 버튼을 누른 채 위로 끌어 스피봇을 앞으로 걷게 하세요.",
  "hints": [
   "화면 속 조종기에서 왼쪽에 있는 A 버튼을 찾아보세요.",
   "A 버튼을 마우스로 누른 채 위쪽으로 끌었다가 놓으면 스피봇이 앞으로 걸어요."
  ],
  "done": "멋지게 첫 걸음을 떼었으니 이제 복도를 막은 돌무더기를 피해 가 봐요.",
  "chapter": "A로 걷기",
  "checks": [
   "A 끌기 → 앞"
  ]
 },
 {
  "id": "dodge",
  "title": "돌무더기 피하기",
  "story": "복도 한가운데에 커다란 돌무더기가 길을 막고 있어요. 왼쪽과 오른쪽으로 옮겨 다니며 지나갈 길을 찾아야 해요.",
  "goal": "A 버튼을 왼쪽과 오른쪽으로 한 번씩 끌어 스피봇을 양옆으로 걷게 하세요.",
  "hints": [
   "아까처럼 A 버튼을 누른 채 이번에는 옆 방향으로 끌어 보세요.",
   "A 버튼을 왼쪽으로 끌었다가 놓고, 이어서 오른쪽으로도 끌었다가 놓으면 둘 다 성공해요."
  ],
  "done": "양옆으로 거뜬히 길을 살폈으니 다음에는 비스듬한 좁은 틈을 빠져나가 봐요.",
  "chapter": "A로 걷기",
  "checks": [
   "A 끌기 → 왼쪽",
   "A 끌기 → 오른쪽"
  ]
 },
 {
  "id": "slant",
  "title": "좁은 틈 지나기",
  "story": "쓰러진 기둥들 사이로 비스듬한 좁은 틈이 나 있어요. 똑바로 가면 부딪히니 비스듬히 움직여 빠져나가야 해요.",
  "goal": "A 버튼을 오른쪽 위와 왼쪽 위로 비스듬히 한 번씩 끌어 좁은 틈을 지나가세요.",
  "hints": [
   "A 버튼은 앞뒤양옆뿐 아니라 비스듬한 네 방향으로도 끌 수 있어요.",
   "A 버튼을 누른 채 오른쪽 위쪽으로 끌었다가 놓고, 왼쪽 위쪽으로도 한 번 더 끌었다가 놓아 보세요."
  ],
  "done": "좁은 틈도 척척 빠져나왔으니 이제 B 버튼으로 특별한 구조 기능을 써 봐요.",
  "chapter": "A로 걷기",
  "checks": [
   "A 끌기 → 오른쪽 앞",
   "A 끌기 → 왼쪽 앞"
  ]
 },
 {
  "id": "skill",
  "title": "구조 기능 켜기",
  "story": "어두운 방 안에서 도움이 필요한 사람을 찾았어요. 이제 B 버튼을 끌어 스피봇의 기능 A와 기능 B를 써 볼 차례예요.",
  "goal": "B 버튼을 위와 오른쪽으로 한 번씩 끌어 기능 A와 기능 B를 실행하세요.",
  "hints": [
   "조종기 오른쪽의 B 버튼을 똑바로 끌어 보세요. 비스듬히 놓으면 취소돼요.",
   "B 버튼을 누른 채 위로 끌었다 놓으면 기능 A, 오른쪽으로 끌었다 놓으면 기능 B가 켜져요."
  ],
  "done": "기능 A와 기능 B를 깔끔하게 해냈으니 이제 더 빠른 긴급 신호를 보내 봐요.",
  "chapter": "B로 기능",
  "checks": [
   "B 끌기 → 기능 A",
   "B 끌기 → 기능 B"
  ]
 },
 {
  "id": "signal",
  "title": "긴급 신호 보내기",
  "story": "밖에 있는 구조 대원들에게 위치를 빨리 알려야 해요. B 버튼을 짧게 연달아 누르면 기능 E와 기능 F를 바로 켤 수 있어요.",
  "goal": "B 버튼을 짧게 2번, 이어서 짧게 3번 연달아 눌러 기능 E와 기능 F를 실행하세요.",
  "hints": [
   "이번에는 끌지 말고 B 버튼을 짧고 빠르게 톡톡 눌러 보세요.",
   "B 버튼을 짧게 연달아 2번 누르면 기능 E, 3번 누르면 기능 F가 실행돼요."
  ],
  "done": "긴급 신호를 멋지게 보냈으니 이제 실제 로봇과 연결할 «우리 번호»를 맞춰 봐요.",
  "chapter": "B로 기능",
  "checks": [
   "B 2번 누르기",
   "B 3번 누르기"
  ]
 },
 {
  id: 'blank', optional: true, chapter: '내 동작', title: '빈 칸 체험',
  story: '점선 칸에는 내 동작을 넣을 수 있어요.',
  goal: '«눌러 보기»에서 대각선 칸을 눌러 보세요.',
  hints: ['↖, ↗, ↙, ↘ 중 하나를 눌러요.', '이미 동작이 있으면 실행해도 돼요.'],
  checks: ['대각선 칸 누르기'], done: '이제 우리 번호를 맞춰 봐요.'
 },
 {
  id: 'number', chapter: '우리 번호', title: '우리 번호 맞추기',
  story: '번호는 0부터 50까지예요. 50 다음은 0이에요.',
  goal: '번호가 바뀔 때마다 8초 안에 다음 단계를 해요.',
  hints: ['B를 한 번 누르고 번호가 바뀌면 빠르게 다섯 번 눌러요.', '다시 한 번 눌러 번호가 오르면 A+B로 확정해요.'],
  checks: ['B 1번 → 번호 +1', 'B 5번 → 번호 −1', 'B 1번 → 번호 +1', 'A+B → 확정'],
  done: '번호를 확정했어요!'
 }
];
  const NEED = { step: ['A끌기:N'], dodge: ['A끌기:W', 'A끌기:E'], slant: ['A끌기:NE', 'A끌기:NW'], skill: ['B끌기:N', 'B끌기:E'], signal: ['B연타:2', 'B연타:3'], blank: ['대각선'], number: ['+1', '-1', '+1', '확정'] };
  const seen = new Set();
  let step = 0;
  const mc = MissionCard.create({ mode: 'ctrl', key: 'ctrl_mission_done', btnId: 'ctMisBtn', cardId: 'ctMis', heading: '조종 미션', missions: MIS,
    title: '3D 조종기로 연습해요', optionalTip: ' ★ 는 선택 미션이에요.',
    onStart(i) {
      if (MIS[i].id === 'blank') document.getElementById('ctSec2').open = true;
      seen.clear();
      step = 0;
      if (MIS[i].id === 'number') window.dispatchEvent(new Event('ctrl:resetNumber'));
    }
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
      if (need[step] !== e.detail) return mc.start(i);
      step++;
      mc.update(need.map((_, j) => j < step));
    } else {
      seen.add(e.detail);
      mc.update(need.map(n => seen.has(n)));
    }
  });
})();
