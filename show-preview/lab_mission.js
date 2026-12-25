(function () {
  const $ = id => document.getElementById(id);
  if (!window.MissionCard || !$('labSec')) return;
  const chapter = '구조 훈련 — 화면 속에서 먼저 해 보기';
  const missions = [
    { id: 'lift', chapter, title: '한 발을 들면 어떻게 될까?',
      story: '스피봇이 돌무더기를 넘으려면 다리를 들어야 해요.',
      goal: '«다리를 들면 넘어질까?»를 누르고 다리를 하나 들어요.', checks: ['다리 하나 들기'],
      hints: ['왼쪽 «무엇이 궁금해요?»에서 «다리를 들면 넘어질까?» 그림을 눌러요.', '오른쪽 창의 «앞왼쪽» 막대를 끝까지 밀어 봐요.'], done: '● 무게중심이 발 사이 모양 밖으로 나가면 넘어져요.' },
    { id: 'ice', chapter, title: '미끄러운 다리 건너기',
      story: '비에 젖은 다리는 미끄러워요. 바닥마다 얼마나 가는지 알아봐요.',
      goal: '«얼음 위도 걸을 수 있을까?»에서 «한 번에 다 견주기»를 눌러요.', checks: ['한 번에 다 견주기'],
      hints: ['왼쪽 «무엇이 궁금해요?»에서 ❄ 얼음 그림을 눌러요.', '오른쪽 창 «2 해 보기»에 단추가 있어요.'], done: '바닥이 미끄러우면 같은 걸음도 덜 나아가요.' },
    { id: 'hot', chapter, title: '힘든 다리 찾아 주기',
      story: '출동 전 마지막 점검! 스피봇의 어느 다리가 힘든지 살펴요.',
      goal: '«내 동작, 어느 다리가 힘들까?»를 누르고 «🔥 가장 힘든 순간 보기»를 눌러요.', checks: ['가장 힘든 순간 보기'],
      hints: ['코드가 비어 있으면 «⌨ 코드» 탭에서 블록을 하나 넣고 돌아와요.', '힘을 다 재면 화면 아래에 단추가 나와요.'], done: '훈련 끝! 동그라미가 크고 붉을수록 힘든 모터예요.' }
  ];
  let timer;
  const mc = MissionCard.create({
    mode: 'lab', key: 'lab_mission_done', btnId: 'labMisBtn', cardId: 'labMis',
    heading: '실험 미션', title: '스피봇과 구조 훈련을 해요', missions,
    onStart() { clearInterval(timer); timer = setInterval(evaluate, 250); },
    onStop() { clearInterval(timer); }
  });
  function evaluate() {
    if (mc.finished() || mc.current() < 0) return;
    const id = missions[mc.current()].id;
    const ok = id === 'lift' ? LAB.open && LAB.exp === 'com' && LAB.lifts.some(v => v >= 50)
      : id === 'ice' ? new Set(LAB.rows.filter(r => r.exp === 'mu').map(r => r.tag)).size > 1
      : !!LD.view?.hotSeen;
    if (ok) mc.update([true]);
  }
})();
