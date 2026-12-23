/* 🎯 공연 미션 — «축하 공연» 이야기를 따라 공연 탭을 익힌다 (시나리오: 안티그래비티 초안, 판정 연결: 클로드 · 2026-12-17)
   · 카드·단추·장 클리어 축하는 공통 mission_card.js 가 맡는다. 점수 없이 완료 ✓ 와 장 배지만 센다.
   · 4장(진짜 로봇)은 선택이라 n/N 에 넣지 않는다.
   · perform_editor.js 가 보내는 'show:event'(split·edge·merge·offset·play·save)와 ShowCtl.view() 를 읽기만 한다. */
(function () {
  if (!window.MissionCard || !document.getElementById('main')) return;
  const MIS = [
 {
  "id": "beat",
  "chapter": "무대 열기",
  "title": "연습 박자 틀기",
  "story": "건물에서 사람을 구해 낸 스피봇 구조대가 마을 광장에서 감사 축하 공연을 열어요. 안무 감독이 되어 먼저 음악 파일 없이도 나오는 연습 박자부터 틀어 봐요.",
  "goal": "연습 박자를 불러오고 재생해 무대 박자를 확인해요.",
  "checks": [
   "연습 박자 불러오기",
   "▶ 재생 단추 누르기"
  ],
  "hints": [
   "왼쪽 ① 음악 칸에서 연습 박자를 꺼내고 아래에서 재생해 봐요.",
   "왼쪽 ① 음악 칸의 박자만 30초 단추를 누른 뒤 아래 ▶ 재생 단추를 눌러 박자 소리를 들어요."
  ],
  "done": "광장에 신나는 박자 소리가 울려 퍼졌으니, 이제 시간표를 구간으로 나누어 볼까요!"
 },
 {
  "id": "split",
  "chapter": "무대 열기",
  "title": "시간표 나누기",
  "story": "공연은 인사, 신나는 춤, 마무리처럼 차례대로 나뉘어야 멋져요. 긴 시간표를 여러 토막으로 나누어 안무를 넣을 자리를 만들어요.",
  "goal": "시간표를 나누어 구간을 3개 이상 만들어요.",
  "checks": [
   "구간 3개 이상 만들기"
  ],
  "hints": [
   "화면 아래 시간표에서 나누고 싶은 곳의 메뉴를 열어 봐요.",
   "화면 아래 시간표를 마우스 오른쪽 단추로 누르거나 길게 눌러 메뉴에서 여기서 구간 나누기를 골라 구간을 3개 이상 만들어요."
  ],
  "done": "시간표를 알맞게 나누어 무대 자리를 만들었으니, 이제 각 구간의 길이를 다듬어 볼까요!"
 },
 {
  "id": "edge",
  "chapter": "무대 열기",
  "title": "경계선 옮기기",
  "story": "인사 구간이 너무 짧거나 길면 다음 춤으로 넘어갈 때 어색해져요. 구간 사이의 경계선을 움직여 박자에 맞게 길이를 조절해요.",
  "goal": "시간표의 경계선을 끌어 옮겨 구간 길이를 바꿔요.",
  "checks": [
   "경계선 끌어 옮기기"
  ],
  "hints": [
   "화면 아래 시간표에서 두 구간이 만나는 세로 선을 찾아 움직여 봐요.",
   "화면 아래 시간표에서 구간 사이 경계선에 마우스를 대고 옆으로 끌어 원하는 위치에 놓아요."
  ],
  "done": "경계선을 옮겨 구간 길이를 조절했으니, 이제 나눈 구간을 다시 합치는 방법도 익혀 봐요!"
 },
 {
  "id": "merge",
  "chapter": "무대 열기",
  "title": "두 구간 합치기",
  "story": "안무를 떠올려 보니 앞뒤 두 구간을 하나로 이어서 길게 춤추는 편이 더 신나겠어요. 나뉜 구간을 앞 구간과 합쳐 하나로 만들어 봐요.",
  "goal": "구간 하나를 골라 앞 구간과 합쳐 하나로 만들어요.",
  "checks": [
   "앞 구간과 합치기"
  ],
  "hints": [
   "둘째 이후 구간에서 메뉴를 열어 합치기 항목을 찾아봐요.",
   "합치고 싶은 뒤쪽 구간을 마우스 오른쪽 단추로 누르거나 길게 눌러 메뉴에서 앞 구간과 합치기를 선택해요."
  ],
  "done": "시간표를 자유롭게 나누고 합치게 되었으니, 이제 2장에서 스피봇의 첫 안무를 채워 넣어요!"
 },
 {
  "id": "first",
  "chapter": "안무 채우기",
  "title": "첫 동작 채우기",
  "story": "무대 시간표가 준비되자 스피봇이 반짝이며 첫 춤을 기다려요. 첫 구간에 멋진 동작을 넣고 음악에 맞춰 움직이는 모습을 확인해요.",
  "goal": "첫 구간에 동작을 넣고 음악과 함께 재생해 봐요.",
  "checks": [
   "첫 구간에 동작 넣기",
   "음악과 함께 재생하기"
  ],
  "hints": [
   "시간표에서 첫 구간을 고른 뒤 동작을 넣고 아래 재생 단추를 눌러 봐요.",
   "첫 구간을 눌러 코드 입력칸에 동작 코드를 쓰거나 코드 주머니에서 동작 블록을 가져온 뒤 ▶ 재생 단추를 눌러요."
  ],
  "done": "스피봇이 박자에 맞춰 첫 춤을 멋지게 췄으니, 이제 구간 길이에 꼭 맞게 안무를 다듬어 볼까요!"
 },
 {
  "id": "fit",
  "note": "먼저 동작을 넣으면 시간표 위에 «⏱ 구간에 맞추기»가 나타나요",
  "chapter": "안무 채우기",
  "title": "구간에 딱 맞추기",
  "story": "동작이 너무 길면 다음 구간으로 넘치고, 너무 짧으면 스피봇이 중간에 멈춰 서요. «⏱ 구간에 맞추기»를 보면서 구간 길이에 딱 맞는 안무를 완성해요.",
  "goal": "동작을 조절해 «⏱ 구간에 맞추기»에 ✓ 맞아요가 나오게 만들어요.",
  "checks": [
   "«⏱ 구간에 맞추기» ✓ 맞아요"
  ],
  "hints": [
   "«⏱ 구간에 맞추기»에서 시간이 넘는지 남는지 확인하면서 동작을 줄이거나 늘려 봐요.",
   "«⏱ 구간에 맞추기»에 몇 초 넘어요가 뜨면 동작을 줄이고 몇 초 남아요가 뜨면 동작을 더 넣어 ✓ 맞아요가 되게 맞춰요."
  ],
  "done": "안무 길이가 구간에 딱 들어맞았으니, 이제 한 구간을 느리게 반복하며 꼼꼼히 살펴봐요!"
 },
 {
  "id": "repeat",
  "chapter": "안무 채우기",
  "title": "느리게 반복 보기",
  "story": "진짜 안무 감독님은 어려운 동작을 천천히 여러 번 돌려 보며 점검해요. 지금 구간만 반복해서 틀고 절반 속도로 스피봇의 발걸음을 살펴봐요.",
  "goal": "🔁 구간 반복 단추와 ½ 단추를 켜고 동작을 자세히 확인해요.",
  "checks": [
   "🔁 구간 반복 켜기",
   "½ 단추로 느리게 보기"
  ],
  "hints": [
   "한 구간만 계속 돌려 보는 단추와 절반 속도로 보는 단추를 함께 켜 봐요.",
   "🔁 구간 반복 단추와 ½ 단추를 둘 다 누른 뒤 ▶ 재생 단추를 눌러 절반 속도로 반복되는 모습을 봐요."
  ],
  "done": "느린 반복으로 스피봇의 움직임을 꼼꼼히 점검했으니, 이제 클립 시작 위치도 딱 맞게 맞춰 볼까요!"
 },
 {
  "id": "offset",
  "chapter": "안무 채우기",
  "title": "시작 위치 맞추기",
  "story": "스피봇의 동작이 박자보다 살짝 일찍 시작하거나 늦게 나오면 호흡이 어긋나요. 클립 시작 위치를 조금씩 움직여 박자와 딱 맞아떨어지게 맞춰요.",
  "goal": "여기서 시작 단추나 클립 시작 ±로 클립 시작 위치를 바꿔요.",
  "checks": [
   "클립 시작 위치 바꾸기"
  ],
  "hints": [
   "동작이 시작하는 위치를 앞뒤로 조금씩 옮기는 단추를 찾아 눌러 봐요.",
   "원하는 곳에서 여기서 시작 단추를 누르거나 클립 시작 ±를 눌러 클립 시작 위치를 조금씩 맞춰요."
  ],
  "done": "박자에 맞춰 시작 순간을 멋지게 맞췄으니, 이제 둘째 구간에도 새로운 동작을 이어서 채워 봐요!"
 },
 {
  "id": "second",
  "chapter": "안무 채우기",
  "title": "둘째 동작 넣기",
  "story": "첫 번째 춤이 끝났는데 둘째 구간이 비어 있으면 관객들이 아쉬워할 거예요. 둘째 구간에도 신나는 동작을 넣어 안무가 자연스럽게 이어지게 만들어요.",
  "goal": "둘째 구간을 고르고 동작을 넣어 첫 구간과 이어지는 안무를 만들어요.",
  "checks": [
   "둘째 구간에 동작 넣기"
  ],
  "hints": [
   "시간표에서 두 번째 구간을 먼저 누른 뒤 동작을 채워 봐요.",
   "화면 아래 시간표에서 둘째 구간을 누르고 코드 입력칸에 동작 코드를 쓰거나 코드 주머니에서 동작 블록을 가져와 넣어요."
  ],
  "done": "두 구간이 자연스럽게 이어지는 멋진 춤이 완성됐으니, 이제 3장 리허설에서 실수 없이 점검해 봐요!"
 },
 {
  "id": "save",
  "chapter": "리허설",
  "title": "내 작품 저장하기",
  "story": "열심히 짠 스피봇 구조대의 축하 공연 안무가 사라지면 너무 아깝겠지요. 작품에 멋진 이름을 붙여서 목록에 차곡차곡 저장해 둬요.",
  "goal": "작업 이름 칸에 이름을 적고 📌 목록에 저장 단추를 눌러 저장해요.",
  "checks": [
   "작품 목록에 저장하기"
  ],
  "hints": [
   "작품 이름을 먼저 적은 뒤 압정 모양의 저장 단추를 눌러 봐요.",
   "작업 이름 칸에 공연 작품 이름을 적고 📌 목록에 저장 단추를 눌러 목록에 저장해요."
  ],
  "done": "작품을 저장했어요! 로봇이 있다면 4장 진짜 무대에도 도전해 봐요!"
 },
 {
  "id": "robot",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "진짜 로봇 춤추기",
  "story": "화면 속에서 연습하던 안무를 이제 책상 위 진짜 스피봇이 펼칠 차례예요. 스피봇을 USB로 연결해 화면의 음악에 맞춰 실제로 춤추게 해 봐요.",
  "goal": "로봇을 USB로 연결하고 연결된 로봇도 함께 재생으로 춤추게 해요.",
  "checks": [
   "연결된 로봇도 함께 재생"
  ],
  "hints": [
   "스피봇을 컴퓨터에 USB로 먼저 연결한 뒤 함께 재생 기능을 켜 봐요.",
   "로봇을 USB로 연결한 뒤 연결된 로봇도 함께 재생을 켜고 ▶ 재생 단추를 눌러 스피봇이 함께 움직이는지 봐요."
  ],
  "done": "진짜 스피봇이 음악에 맞춰 멋지게 춤췄으니, 이제 공연 조종기로 마지막 합동 공연을 열어 볼까요!",
  "optional": true
 },
 {
  "id": "showSend",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "로봇마다 공연 코드 넣기",
  "story": "광장에 모인 로봇들에게 같은 춤을 알려 줘요.",
  "goal": "클립에 동작을 넣고 «로봇에 공연코드 넣기»를 눌러요.",
  "checks": [
   "공연 코드 보내기"
  ],
  "hints": [
   "로봇을 한 대씩 연결해 같은 코드를 보내요."
  ],
  "done": "한 대에 넣었어요! 나머지 로봇에도 넣어 주세요.",
  "optional": true
 },
 {
  "id": "multiGuide",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "여러 대 공연을 3D로 보기",
  "story": "로봇들이 어떻게 함께 움직일까요?",
  "goal": "«여러 대 공연»을 펼치고 «여러 대 공연 방법 보기»를 눌러요.",
  "checks": [
   "3D 안내 열기"
  ],
  "hints": [
   "안내 그림과 설명을 끝까지 봐요."
  ],
  "done": "이제 조종기를 준비해요!",
  "optional": true
 },
 {
  "id": "multiTeam",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "조종기와 번호 맞추기",
  "story": "같은 번호의 로봇들이 신호를 받아요.",
  "goal": "조종기를 노트북에 꽂고 공연 번호가 같은지 봐요.",
  "checks": [
   "조종기 연결과 번호 일치"
  ],
  "hints": [
   "«조종기 연결»을 눌러요. 번호가 다르면 «조종기에 넣기»를 눌러요."
  ],
  "done": "번호가 같아요! 이제 출발해요.",
  "optional": true
 },
 {
  "id": "concert",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "여러 대 함께 출발하기",
  "story": "광장 축하 공연이 시작돼요!",
  "goal": "조종기의 B를 2번 눌러 함께 출발해요.",
  "checks": [
   "공연 시작 또는 로봇과 재생"
  ],
  "hints": [
   "화면에서는 «공연 시작»을 눌러요. 로봇을 연결해 함께 재생해도 돼요."
  ],
  "done": "축하 공연을 마쳤어요!",
  "optional": true
 }
];
  const view = () => { try { return window.ShowCtl?.view?.() || null; } catch (_) { return null; } };
  // 미션마다: 이번 미션을 시작한 뒤 일어난 알림(f)과 지금 화면 상태(v)로 체크 칸을 켠다. 한 번 켜지면 카드가 유지한다.
  const CHECK = {
    beat: (v, f) => [v.song, f.play && v.song],
    split: (v, f) => [v.secs.length >= 3 && f.split],
    edge: (v, f) => [f.edge],
    merge: (v, f) => [f.merge],
    first: (v, f) => [!!v.secs[0]?.has, !!v.secs[0]?.has && f.playAfterFirst],
    fit: (v, f) => [v.secs.some((s, i) => s.has && s.fit && (f.play || f.changed.has(i)))],
    repeat: (v, f) => [v.repeat && f.edRepeat, v.rate === .5 && f.edHalf],
    offset: (v, f) => [f.offset],
    second: (v, f) => [v.secs[0]?.has && v.secs[1]?.has && f.secondEdited],
    save: (v, f) => [f.save],
    robot: (v, f) => [f.robot],
    showSend: (v, f) => [f.showSent],
    multiGuide: (v, f) => [f.guide],
    multiTeam: v => [v.teamMatched],
    concert: (v, f) => [f.groupStart || f.robot],
  };
  const style = document.createElement('style');
  style.textContent = `
    @keyframes missionGlow { to { box-shadow:0 0 10px 3px #ffd166 } }
    body.missionFit #edFitLength summary span, body.missionOffset button[id^="edOff"] {
      outline:2px solid #ffd166; animation:missionGlow .8s ease-in-out infinite alternate;
    }
    body:has(#shTl:not(.noSong) #edFitLength:not([hidden])) #shMis .missionNote { display:none }
    @media (prefers-reduced-motion:reduce) {
      body.missionFit #edFitLength summary span, body.missionOffset button[id^="edOff"] { animation:none }
    }`;
  document.head.appendChild(style);
  let flags = {}, timer = 0, previous;
  function stop() {
    clearInterval(timer);
    document.body.classList.remove('missionFit', 'missionOffset');
  }
  function begin(i) {
    stop();
    flags = {};
    const id = MIS[i].id;
    if (id === 'fit') document.body.classList.add('missionFit');
    if (id === 'offset') {
      const panel = document.getElementById('edOffHere')?.closest('details');
      if (panel) panel.open = true;
      document.body.classList.add('missionOffset');
    }
    previous = window.ShowCtl?.snapshot()?.secs;
    timer = setInterval(evaluate, 600);
    evaluate();
  }
  const mc = MissionCard.create({ mode: 'show', key: 'show_mission_done', btnId: 'shMisBtn', cardId: 'shMis', heading: '공연 미션', missions: MIS,
    title: '축하 공연을 준비하며 공연 탭 사용법을 익히는 미션이에요',
    onStart: begin, onStop: stop });
  function evaluate() {
    const i = mc.current();
    if (i < 0 || mc.finished()) return;
    const v = view();
    if (!v) return;
    const id = MIS[i].id;
    if (id === 'fit' || id === 'second') {
      const secs = window.ShowCtl.snapshot().secs;
      const before = previous || secs;
      flags.changed = new Set();
      secs.forEach((sec, j) => {
        if (['code', 'start', 'end', 'off'].some(k => sec[k] !== before[j]?.[k])) flags.changed.add(j);
      });
      if (secs[1]?.code !== before[1]?.code && v.secs[1]?.has) flags.secondEdited = true;
      previous = secs;
    }
    mc.update(CHECK[id](v, flags));
    if (mc.finished()) stop();
  }
  document.addEventListener('click', e => {
    if (MIS[mc.current()]?.id === 'multiGuide' && e.target.closest('#shSecMulti[open] #mGuideBtn')) {
      flags.guide = true;
      evaluate();
    }
    if (MIS[mc.current()]?.id !== 'repeat' || mc.finished()) return;
    const id = e.target.closest('button')?.id;
    if (id === 'edRepeat' || id === 'edHalf') {
      flags[id] = true;
      evaluate();
    }
  });
  window.addEventListener('show:event', e => {
    if (mc.current() < 0 || mc.finished()) return; const d = e.detail || {}, v = view(); if (!v) return;
    if (d.type === 'play') { flags.play = true; if (v.secs[0]?.has) flags.playAfterFirst = true; }      // flags.robot 은 로봇이 실제로 출발했을 때 «robot» 알림으로
    else flags[d.type] = true;
    setTimeout(evaluate, 0);
  });
})();
