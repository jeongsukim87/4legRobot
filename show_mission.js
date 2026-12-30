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
  "story": "스피봇 구조대가 광장에서 감사 축하 공연을 열어요. 먼저 연습 박자부터 틀어 봐요.",
  "goal": "«연습곡»에서 박자를 고르고 «▶ 재생»을 눌러요.",
  "checks": [
   "연습 박자 불러오기",
   "▶ 재생 누르기"
  ],
  "hints": [
   "왼쪽 «🎵 ① 음악»에서 «연습곡» 목록을 열어 봐요.",
   "«🥁 박자만 30초»를 고른 뒤 아래 «▶ 재생»을 눌러요."
  ],
  "done": "신나는 박자가 울렸어요! 이제 시간표를 구간으로 나눠 볼까요?"
 },
 {
  "id": "split",
  "art": "split",
  "chapter": "무대 열기",
  "title": "시간표 나누기",
  "story": "인사, 춤, 마무리처럼 공연을 여러 구간으로 나눠요.",
  "goal": "시간표를 나눠 구간을 3개 이상 만들어요.",
  "checks": [
   "구간 3개 이상 만들기"
  ],
  "hints": [
   "음악을 듣다가 바뀌는 곳에서 C 키를 눌러요.",
   "시간표를 오른쪽 클릭(길게 누르기)해 «✂ 여기서 구간 나누기»를 골라도 돼요."
  ],
  "done": "무대 자리를 나눴어요! 이제 구간 길이를 조절해 볼까요?"
 },
 {
  "id": "edge",
  "art": "edge",
  "chapter": "무대 열기",
  "title": "경계선 옮기기",
  "story": "구간이 너무 짧거나 길면 어색해요. 세로선을 옮겨 길이를 조절해요.",
  "goal": "구간 사이 세로선을 옆으로 끌어 길이를 바꿔요.",
  "checks": [
   "경계선 끌어 옮기기"
  ],
  "hints": [
   "구간이 1개뿐이면 시간표를 오른쪽 클릭해 «✂ 여기서 구간 나누기»로 먼저 나눠요.",
   "두 구간 사이 세로선에 마우스를 대고 옆으로 끌어요."
  ],
  "done": "구간 길이를 바꿨어요! 이제 두 구간을 합쳐 볼까요?"
 },
 {
  "id": "merge",
  "chapter": "무대 열기",
  "title": "두 구간 합치기",
  "story": "앞뒤 두 구간을 하나로 이어 길게 춤춰 봐요.",
  "goal": "뒤 구간을 골라 앞 구간과 하나로 합쳐요.",
  "checks": [
   "앞 구간과 합치기"
  ],
  "hints": [
   "구간이 1개뿐이면 시간표를 오른쪽 클릭해 «✂ 여기서 구간 나누기»로 먼저 나눠요.",
   "둘째 이후 구간을 오른쪽 클릭해 «↩ 앞 구간과 합치기»를 눌러요."
  ],
  "done": "구간을 마음대로 다루게 됐어요! 이제 2장에서 첫 안무를 채워요."
 },
 {
  "id": "first",
  "chapter": "안무 채우기",
  "title": "첫 동작 채우기",
  "story": "무대가 준비됐어요. 첫 구간에 멋진 동작을 넣어 봐요.",
  "goal": "첫 구간에 다리 동작을 넣고 «▶ 재생»을 눌러요.",
  "checks": [
   "첫 구간에 동작 넣기",
   "음악과 함께 재생하기"
  ],
  "hints": [
   "시간표에서 첫 구간을 누르고 코드 주머니에서 다리 동작을 넣어요.",
   "걷기·인사 같은 다리 움직임을 넣은 뒤 «▶ 재생»을 눌러요. (불빛·쉬기만 넣으면 안 돼요)"
  ],
  "done": "스피봇이 박자에 맞춰 첫 춤을 췄어요! 이제 구간 길이에 딱 맞춰 봐요."
 },
 {
  "id": "fit",
  "art": "fit",
  "note": "먼저 동작을 넣으면 시간표 위에 «⏱ 구간에 맞추기»가 나타나요.",
  "chapter": "안무 채우기",
  "title": "구간에 딱 맞추기",
  "story": "동작이 구간보다 길거나 짧으면 박자가 어긋나요. 자동 맞춤으로 딱 맞춰 봐요.",
  "goal": "«⏱ 구간에 맞추기»로 «✓ 맞아요»를 만들어요.",
  "checks": [
   "«⏱ 구간에 맞추기» ✓ 맞아요"
  ],
  "hints": [
   "반짝이는 «⏱ 구간에 맞추기»를 눌러 열어 봐요.",
   "«⏸ 쉬기만», «🏃 속도만», «⚖️ 함께» 중 하나를 골라 «✓ 맞아요»로 맞춰요."
  ],
  "done": "안무가 구간에 딱 맞았어요! 이제 느리게 반복하며 살펴봐요."
 },
 {
  "id": "repeat",
  "chapter": "안무 채우기",
  "title": "느리게 반복 보기",
  "story": "어려운 동작은 느리게 여러 번 보며 점검해요.",
  "goal": "«🔁 구간 반복»과 «½배»를 켜고 동작을 살펴봐요.",
  "checks": [
   "🔁 구간 반복 켜기",
   "½배로 느리게 보기"
  ],
  "hints": [
   "음악이 나오고 있으면 먼저 멈추고 두 단추를 눌러요.",
   "«🔁 구간 반복»과 «½배»를 켠 뒤 «▶ 재생»을 눌러 봐요."
  ],
  "done": "느리게 꼼꼼히 살펴봤어요! 이제 동작 시작 위치도 맞춰 봐요."
 },
 {
  "id": "offset",
  "chapter": "안무 채우기",
  "title": "시작 위치 맞추기",
  "story": "동작이 박자보다 살짝 어긋날 때는 구간 안 동작 묶음(클립)의 시작 위치를 옮겨요.",
  "goal": "«클립 시작 미세 조정» 단추로 시작 위치를 바꿔요.",
  "checks": [
   "클립 시작 위치 바꾸기"
  ],
  "hints": [
   "«클립 시작 미세 조정»의 «−0.1초»·«−0.02초»·«+0.02초»·«+0.1초»를 눌러요. (0초에선 «+»부터)",
   "시간표에서 재생선을 옮긴 뒤 «여기서 시작»을 눌러도 돼요."
  ],
  "done": "시작 순간을 딱 맞췄어요! 이제 둘째 구간도 채워 볼까요?"
 },
 {
  "id": "second",
  "chapter": "안무 채우기",
  "title": "둘째 동작 넣기",
  "story": "첫 춤이 끝나고 둘째 구간이 비어 있으면 아쉬워요. 이어지는 춤을 넣어요.",
  "goal": "첫 구간과 둘째 구간 모두에 동작을 넣어요.",
  "checks": [
   "둘째 구간에 동작 넣기"
  ],
  "hints": [
   "구간이 1개뿐이면 시간표를 오른쪽 클릭해 «✂ 여기서 구간 나누기»로 먼저 나눠요.",
   "첫 구간에 동작이 있는지 보고, 둘째 구간을 눌러 동작을 넣어요."
  ],
  "done": "두 구간이 이어지는 멋진 춤이 됐어요! 이제 3장에서 작품을 저장해요."
 },
 {
  "id": "save",
  "chapter": "리허설",
  "title": "내 작품 저장하기",
  "story": "열심히 짠 축하 공연 안무가 사라지면 아까워요. 작품 목록에 저장해 둬요.",
  "goal": "«💾 ③ 공연 작품»을 펴고 작품 이름을 저장해요.",
  "checks": [
   "작품 목록에 저장하기"
  ],
  "hints": [
   "왼쪽 «💾 ③ 공연 작품 (이름으로 저장)»을 먼저 눌러 펼쳐요.",
   "«작업 이름» 칸에 이름을 적고 «💾 목록에 저장»을 눌러요."
  ],
  "done": "작품을 저장했어요! 로봇이 있다면 4장 진짜 무대에도 도전해 봐요!"
 },
 {
  "id": "showSend",
  "art": "showcode",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "로봇에 공연 코드 넣기",
  "story": "화면 안무를 진짜 로봇이 기억하도록 공연 코드를 넣어요.",
  "goal": "«🤖 로봇에 공연코드 넣기»로 코드를 보내요.",
  "checks": [
   "공연 코드 보내기"
  ],
  "hints": [
   "구간에 동작을 넣고 왼쪽 맨 위 «연결»로 로봇을 연결해요.",
   "«🤖 ④ 로봇에 공연코드 넣기»에서 «🤖 로봇에 공연코드 넣기»를 눌러요."
  ],
  "done": "로봇에 공연 코드를 넣었어요! 이제 화면 음악에 맞춰 춤추게 해 봐요.",
  "optional": true
 },
 {
  "id": "robot",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "진짜 로봇 춤추기",
  "story": "공연 코드를 넣은 스피봇이 책상 위에서 음악에 맞춰 춤출 차례예요.",
  "goal": "«🔌 연결된 로봇도 함께»를 켜고 처음부터 재생해요.",
  "checks": [
   "연결된 로봇도 함께 재생"
  ],
  "hints": [
   "로봇을 USB로 연결하고 «🔌 연결된 로봇도 함께»를 켜요.",
   "구간 반복을 끄고 «1배»·«⏮»(처음)에서 «▶ 재생»을 눌러요."
  ],
  "done": "진짜 스피봇이 춤췄어요! 여러 대 공연 방법도 3D로 봐요.",
  "optional": true
 },
 {
  "id": "multiGuide",
  "chapter": "진짜 무대",
  "title": "여러 대 공연을 3D로 보기",
  "story": "로봇 여러 대가 어떻게 맞춰 춤출까요? 3D 안내로 미리 봐요.",
  "goal": "«⑤ 여러 대 함께 공연하기»에서 «🎬 여러 대 공연 방법 보기»를 눌러요.",
  "checks": [
   "3D 안내 열기"
  ],
  "hints": [
   "왼쪽 «🤖🤖 ⑤ 여러 대 함께 공연하기»를 먼저 펼쳐요.",
   "«🎬 여러 대 공연 방법 보기»를 누르고 끝까지 봐요."
  ],
  "done": "여러 대 공연 흐름을 봤어요! 이제 조종기를 준비해요.",
  "optional": true
 },
 {
  "id": "multiTeam",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "조종기와 번호 맞추기",
  "story": "같은 «우리 번호»를 쓰는 로봇들이 조종기 신호를 함께 받아요.",
  "goal": "조종기를 연결해 «📡 우리 번호»를 맞춰요.",
  "checks": [
   "조종기 연결과 번호 일치"
  ],
  "hints": [
   "조종기를 컴퓨터에 꽂고 «🤖🤖 ⑤ 여러 대 함께 공연하기»를 펼쳐요.",
   "«🔌 조종기 연결»을 눌러요. 번호가 다르면 «조종기에 넣기»를 눌러요."
  ],
  "done": "번호가 같아요! 이제 합동 공연을 시작해요.",
  "optional": true
 },
 {
  "id": "concert",
  "badge": "로봇 필요",
  "chapter": "진짜 무대",
  "title": "여러 대 함께 출발하기",
  "story": "드디어 광장 축하 공연이에요! 음악과 로봇을 함께 출발시켜요.",
  "goal": "«▶ 공연 시작»을 눌러 음악과 로봇을 출발시켜요.",
  "checks": [
   "공연 시작 또는 로봇과 재생"
  ],
  "hints": [
   "«⑤ 여러 대 함께 공연하기»에서 «▶ 공연 시작»을 눌러요.",
   "손으로 시작할 때는 «조종기를 손으로 눌러 시작»을 펴고 «⏱ 3초 뒤 음악 시작»을 눌러요. 로봇 1대와 함께 재생해도 돼요."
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
    fit: (v, f) => {
      const motion = v.secs.filter(s => s.has), allFit = motion.length > 0 && motion.every(s => s.fit);
      return [v.secs.some(s => s.has && s.fit && (f.fitIds?.has(s.id) || f.changedIds?.has(s.id))) || (allFit && !!f.play)];
    },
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
    body.fitAsk:not(#_) #shMis .missionNote { display:none }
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
      const prevById = new Map(before.map(s => [s.id, s]));
      flags.changedIds ||= new Set();
      secs.forEach(sec => {
        const old = prevById.get(sec.id);
        if (!old || ['code', 'start', 'end', 'off'].some(k => sec[k] !== old[k])) flags.changedIds.add(sec.id);
      });
      if (secs[1]?.code !== before[1]?.code && v.secs[1]?.has) flags.secondEdited = true;
      previous = secs;
    }
    mc.update(CHECK[id](v, flags));
    if (id === 'fit' && !mc.finished()) {
      const motion = v.secs.filter(s => s.has), allFit = motion.length > 0 && motion.every(s => s.fit);
      if (allFit) mc.say('이미 모두 «✓ 맞아요» 상태예요. «▶ 재생»으로 확인하거나 다른 구간을 맞춰 보세요.');
      else if (flags.play && motion.some(s => s.fit)) mc.say('아직 맞지 않는 구간을 골라 «⏱ 구간에 맞추기»로 맞춰 보세요.');
      else mc.say('');
    }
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
    else if (d.type === 'fit') { (flags.fitIds ||= new Set()).add(d.id); }
    else if (d.type === 'offset') {
      if (d.changed) { flags.offset = true; mc.say(''); }
      else if (MIS[mc.current()]?.id === 'offset') mc.say(d.empty ? '먼저 이 구간에 동작을 넣은 뒤 시작 위치를 바꿔 보세요.' : '재생선을 다른 자리로 옮기거나 «+0.1초»를 눌러 시작 위치를 바꿔 보세요.');
    }
    else flags[d.type] = true;
    setTimeout(evaluate, 0);
  });
})();
