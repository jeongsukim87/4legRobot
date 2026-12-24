(function () {
  const $ = id => document.getElementById(id);
  if (!window.MissionCard || !$('labSec')) return;
  const chapter = '물리 모드로 실험하기';
  const missions = [
    { id: 'physics', chapter, title: '구조 훈련 시작',
      story: '스피봇이 비 오는 날 출동해요. 먼저 훈련장에서 연습해 봐요.',
      goal: '«물리 모드 켜기 / 끄기»를 눌러 켜요.', checks: ['물리 모드 켜기'],
      hints: ['왼쪽 실험 칸에서 «물리 모드 켜기 / 끄기»를 눌러요.'], done: '이제 스피봇이 바닥에서 미끄러지거나 넘어질 수 있어요.' },
    { id: 'stand', art: 'physbox', chapter, title: '네 발로 서기',
      story: '출동 전에 스피봇이 잘 서 있는지 살펴봐요.',
      goal: '오른쪽 위 «물리 모드» 창에서 «서 있음»을 보고 창을 눌러요.', checks: ['서 있음'],
      hints: ['창이 접혀 있으면 오른쪽 «◀»을 눌러 펼쳐요. «서 있음»이 보이면 창을 눌러요.', '로봇이 넘어졌으면 창 안의 «처음 자세로»를 눌러요.'], done: '스피봇이 잘 서 있어요!' },
    { id: 'grip', art: 'physbox', chapter, title: '바닥 바꿔 보기',
      story: '비에 젖은 다리는 미끄러워요. 바닥 미끄럼(μ)을 바꿔 봐요.',
      goal: '오른쪽 위 «물리 모드» 창의 미끄럼(μ) 값을 바꿔요.', checks: ['미끄럼(μ) 값 바꾸기'],
      hints: ['왼쪽이 아니라 오른쪽 위 «물리 모드» 창의 «미끄럼 막는 정도 μ» 칸을 바꿔요.', '창이 접혀 있으면 «◀»을 눌러 펼쳐요. 0.05~1.2 숫자를 넣고 Enter나 바깥을 눌러요.'], done: '훈련 성공! 미끄럼(μ) 값이 클수록 덜 미끄러워요.' }
  ];
  let timer, original, clicked = false;
  const mc = MissionCard.create({
    mode: 'lab', key: 'lab_mission_done', btnId: 'labMisBtn', cardId: 'labMis',
    heading: '실험 미션', title: '스피봇과 물리 모드를 실험해요', missions,
    onStart() {
      clearInterval(timer);
      clicked = false;
      original = ($('pPhMu') || $('pMu')).valueAsNumber;
      timer = setInterval(evaluate, 250);
    },
    onStop() { clearInterval(timer); }
  });
  function evaluate() {
    if (mc.finished() || mc.current() < 0) return;
    if (!$('bPhys2').classList.contains('on')) return;
    const id = missions[mc.current()].id;
    if (id === 'stand' && (!clicked || $('pPhDyn')?.querySelector('b')?.textContent !== '서 있음')) return;
    if (id === 'grip') return;
    mc.update([true]);
  }
  document.addEventListener('click', e => { if (e.target.closest?.('#pPhBox')) clicked = true; });
  document.addEventListener('change', e => {
    if (e.target.id !== 'pPhMu' || missions[mc.current()]?.id !== 'grip' || mc.finished()) return;
    const value = e.target.valueAsNumber;
    if (Number.isFinite(value) && value !== original && $('bPhys2').classList.contains('on')) mc.update([true]);
  });
})();
