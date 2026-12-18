/* 🎯 보정 미션 — 로봇을 연결하고 기본 자세를 맞춰 저장·굽기까지 익힌다 (2026-12-18)
   · 카드·단추·장 클리어 축하는 공통 mission_card.js 가 맡는다. 여기서는 «무엇이 되면 성공인가» 만 안다.
   · robot_ui.js 는 건드리지 않는다 — 화면(DOM)과 저장 값(localStorage)을 읽기만 한다.
   · 첫 미션(왜 맞출까요?)은 로봇 없이도 되고, 나머지는 로봇이 필요하다. 마지막 장은 선택. */
(function () {
  const $ = id => document.getElementById(id);
  if (!window.MissionCard || !$('calSec')) return;
  const MIS = [
    { id: 'link', badge: '로봇 필요', chapter: '로봇 연결하고 맞추기', title: '로봇 깨우기', story: '새 로봇 «거미봇»이 연구소에 도착했어요. 먼저 컴퓨터와 이야기가 통해야 해요.',
      goal: '마이크로비트를 USB로 연결하고, 로봇 프로그램이 들어 있는지 확인해요.',
      checks: ['USB 연결', '로봇 프로그램 확인'], hints: ['«🔌 로봇 연결»을 누르고 «BBC micro:bit»를 골라요.', '프로그램이 없다고 나오면 «⬇ 로봇 프로그램 넣기»를 눌러요. 몇 초 걸려요.'], done: '연결됐고 프로그램도 있어요! 이제 다리를 맞출 차례예요.' },
    { id: 'wiz', badge: '로봇 필요', chapter: '로봇 연결하고 맞추기', title: '순서대로 맞춰 보기', story: '연구소 선배가 말해요. «허리, 허벅지, 무릎 순서로 하나씩 맞추면 돼.»',
      goal: '«▶ 순서대로 보정하기»를 누르고 안내를 따라 끝까지 가 봐요.',
      checks: ['보정 시작', '끝까지 마치기'], hints: ['«순서대로 보정하기» 단추를 눌러요. 안 보이면 로봇을 먼저 연결해요.', '화면 안내대로 값을 맞추고 «다음»을 끝까지 눌러요. 로봇 이름이 적혀 있어야 마무리돼요.'], done: '다리 12개를 한 번 훑었어요.' },
    { id: 'num', badge: '로봇 필요', chapter: '로봇 연결하고 맞추기', title: '3° 바꿨다 되돌리기', story: '왼쪽 앞다리가 아직 살짝 떠 있어요. 숫자를 바꿔 다리가 따라 움직이는지 볼까요?',
      goal: '서보 값 하나를 3° 이상 바꿔 보고, 다시 원래 값으로 돌려놔요.',
      checks: ['3° 이상 바꾸기', '원래 값으로 되돌리기'], hints: ['«🔢 숫자로 맞추기 (눌러서 펼치기)»를 열고 +5 단추를 눌러요.', '−5 단추를 누르거나 숫자를 직접 고쳐 원래 값으로 맞춰요. 로봇 다리가 바로 따라 움직여요.'], done: '숫자 하나가 다리 각도 1°예요. 바꿨다가 되돌릴 수 있어요.' },
    { id: 'save', chapter: '저장하고 굽기', title: '저장하고 다시 불러오기', story: '잘 맞춘 값을 잃어버리면 아까워요. 이름을 붙여 두었다가 다시 꺼내 봐요.',
      goal: '로봇 이름(예: 1모둠)으로 값을 저장하고, 목록에서 다시 불러와 봐요.',
      checks: ['이름 붙여 저장', '목록에서 불러오기'], hints: ['«로봇 이름» 칸에 이름을 적고 «✔ 이 로봇 값 저장»을 눌러요.', '«저장한 자세 관리»의 목록에서 이름을 고르고 «불러오기»를 눌러요.'], done: '이제 목록에서 언제든 불러올 수 있어요.' },
    { id: 'burn', badge: '로봇 필요', chapter: '저장하고 굽기', title: '로봇에 굽기', story: '전원을 껐다 켜도 이 자세로 서게 하고 싶어요.',
      goal: '«🤖 로봇에 굽기»를 눌러 기본 자세를 로봇 안에 넣어요. (몇 초 걸려요. 끝날 때까지 USB를 빼지 마요)',
      checks: ['굽기 누르기', '✅ 저장 성공'], hints: ['로봇이 연결돼 있어야 눌려요.', '«✅ 로봇에 저장했어요!»가 나올 때까지 기다려요.'], done: '로봇이 이 자세를 기억했어요!' },
    { id: 'share', chapter: '친구와 나누기', optional: true, title: '친구 값 주고받기', story: '옆 모둠 로봇은 값이 잘 맞는대요. 나눠 받아 볼까요?',
      goal: '«🔁 다른 로봇 값 가져오기 · 보내기»에서 «값 12개 복사»를 눌러 보고, 친구 값을 붙여넣어 «가져오기»를 눌러 봐요.',
      checks: ['값 12개 복사', '값 가져오기'], hints: ['«🔁 다른 로봇 값 가져오기 · 보내기»를 펼쳐요.', '복사한 값을 붙여넣는 칸에 넣고 가져오기 단추를 눌러요. (같은 값을 붙여넣어도 돼요)'], done: '나눠 쓰면 보정이 빨라져요.' },
  ];
  let flags = {}, snap = {}, timer = 0;
  const ls = k => { try { return (window.WorkStorage ? WorkStorage.storage(k) : localStorage).getItem(k) || ''; } catch (_) { return ''; } };      // robot_ui.js 와 같은 저장소에서 읽는다
  const calNow = () => { try { const w = JSON.parse(ls('robot_cal_working')); return Array.isArray(w?.cal) ? w.cal.map(Number) : null; } catch (_) { return null; } };
  const connected = () => !/연결되지 않음|미연결/.test($('rbStatus')?.textContent || '미연결');
  const progOk = () => $('rbSteps')?.querySelector('li')?.classList.contains('done');
  const CHECK = {
    link: () => [connected(), !!progOk()],
    wiz: () => [!!flags.wiz, !!flags.wiz && flags.wizShown && $('calWiz')?.style.display === 'none'],
    num: () => { const c = calNow(), c0 = snap.c; if (!c || !c0) return [false, false]; const far = c.some((v, k) => Math.abs(v - c0[k]) >= 3); if (far) flags.moved = true; return [!!flags.moved, !!flags.moved && c.every((v, k) => v === c0[k])]; },
    save: () => { const n = $('calName')?.value.trim(); const ok = !!n && ls('robot_cal_saved') !== snap.s && ls('robot_cal_saved').includes(JSON.stringify(n).slice(0, -1)); if (ok) flags.saved = true; return [!!flags.saved, !!flags.saved && !!flags.load]; },
    burn: () => [!!flags.burn, /로봇에 저장했어요/.test($('calSaveMsg')?.textContent || '')],
    share: () => [!!flags.copy, /12개 값을 채웠어요/.test($('calPasteMsg')?.textContent || '')],
  };
  const mc = MissionCard.create({ mode: 'robot', key: 'cal_mission_done', btnId: 'calMisBtn', cardId: 'calMis', heading: '보정 미션', missions: MIS,
    title: '로봇을 연결하고 기본 자세를 맞춰 저장·굽기까지 익히는 미션이에요',
    onStart: () => { flags = {}; snap = { w: ls('robot_cal_working'), s: ls('robot_cal_saved'), c: calNow() }; clearInterval(timer); timer = setInterval(evaluate, 500); evaluate(); },
    onStop: () => clearInterval(timer) });
  function evaluate() { const i = mc.current(); if (i < 0 || mc.finished()) return; if ($('calWiz')?.style.display === 'block' || $('calWiz')?.style.display === '') flags.wizShown = flags.wizShown || $('calWiz')?.offsetParent !== null; mc.update(CHECK[MIS[i].id]()); }
  document.addEventListener('click', e => {
    if (mc.current() < 0) return; const t = e.target;
    if (t.closest?.('#calLoad')) flags.load = true;
    if (t.closest?.('#calWizBtn')) flags.wiz = true;
    if (t.closest?.('#calSaveRobot')) flags.burn = true;
    if (t.closest?.('#calCopyNums')) flags.copy = true;
    setTimeout(evaluate, 150);
  }, true);
})();
