(function () {
  const $ = id => document.getElementById(id);
  if (!window.MissionCard || !$('labSec')) return;
  const chapter = '물리 모드로 실험하기';
  const missions = [
    { id: 'physics', chapter, title: '구조 훈련 시작',
      story: '구조대 스피봇이 비 오는 날 출동해요. 먼저 훈련장에서 연습해 봐요.',
      goal: '물리 모드를 켜요.', checks: ['물리 모드 켜기'],
      hints: ['실험 탭에서 «물리 모드 켜기»를 눌러요.'], done: '이제 스피봇이 바닥에서 미끄러질 수도 있어요.' },
    { id: 'stand', chapter, title: '네 발로 서기',
      story: '다리를 건너기 전에 스피봇이 잘 서 있는지 살펴봐요.',
      goal: '물리 표에서 «서 있음»을 찾고, 표를 눌러 확인해요.', checks: ['서 있음'],
      hints: ['물리 모드를 켜고 물리 표에서 «처음 자세로»를 눌러 봐요.'], done: '스피봇이 잘 서 있어요!' },
    { id: 'grip', chapter, title: '바닥 바꿔 보기',
      story: '비에 젖은 다리는 미끄러워요. 스피봇과 다른 바닥에서도 연습해 봐요.',
      goal: '물리 표에서 «미끄럼 막는 정도 μ» 값을 바꿔요.', checks: ['μ 값 바꾸기'],
      hints: ['물리 모드를 켜고 μ 옆 숫자를 바꾼 뒤 Enter를 눌러요.'], done: '훈련 성공! μ가 클수록 덜 미끄러워요.' }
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
