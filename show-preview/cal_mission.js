/* 🎚 보정 미션 — 로봇을 연결하고 기본 자세를 맞춰 저장·굽기까지 익힌다 (2026-12-18)
   · 카드·단추·장 클리어 축하는 공통 mission_card.js 가 맡는다. 여기서는 «무엇이 되면 성공인가» 만 안다.
   · robot_ui.js 는 건드리지 않는다 — 화면(DOM)과 저장 값(localStorage)을 읽기만 한다.
   · 첫 미션(왜 맞출까요?)은 로봇 없이도 되고, 나머지는 로봇이 필요하다. */
(function () {
  const $ = id => document.getElementById(id);
  if (!window.MissionCard || !$('calSec')) return;
  const MIS = [
    { id: 'link', badge: '로봇 필요', chapter: '로봇 연결하고 맞추기', title: '로봇 깨우기', story: '새 로봇 «스피봇»이 도착했어요. 먼저 컴퓨터와 USB로 연결해요.',
      goal: 'USB로 로봇을 연결하고 프로그램을 확인해요.',
      checks: ['USB 연결', '로봇 프로그램 확인'], hints: ['왼쪽 맨 위 «연결»을 누르고 «BBC micro:bit»를 골라요.', '프로그램이 없다고 나오면 «🤖 로봇 프로그램 넣기 (처음 한 번)»을 눌러요.'], done: '연결됐고 프로그램도 있어요! 이제 다리를 맞출 차례예요.' },
    { id: 'wiz', art: 'basepose', badge: '로봇 필요', chapter: '로봇 연결하고 맞추기', title: '순서대로 맞춰 보기', story: '연구소 박사님이 말해요. «허리, 허벅지, 무릎 순서로 하나씩 맞추면 돼요.»',
      goal: '«순서대로 보정하기»를 눌러 끝까지 맞춰요.',
      checks: ['보정 시작', '끝까지 마치기'], hints: ['«순서대로 보정하기»를 눌러요. 안 보이면 로봇을 먼저 연결해요.', '안내대로 값을 맞추며 «다음 ▶»을 누르고, 마지막에 «끝내기 ✔»를 눌러요.'], done: '다리 4개의 관절(모터) 12개를 한 번 훑었어요.' },
    { id: 'save', chapter: '저장하고 굽기', title: '저장하고 다시 불러오기', story: '잘 맞춘 값을 잃어버리면 아까워요. 이름을 붙여 저장했다가 꺼내 봐요.',
      goal: '로봇 이름(예: 1모둠)으로 저장하고 불러와요.',
      checks: ['이름 붙여 저장', '목록에서 불러오기'], hints: ['«로봇 이름» 칸에 이름(예: 1모둠)을 적고 «💾 이 로봇 값 저장»을 눌러요.', '«저장한 자세 관리» 목록에서 고르고 «불러오기»를 눌러요.'], done: '이제 목록에서 언제든 불러올 수 있어요.' },
    { id: 'burn', badge: '로봇 필요', chapter: '저장하고 굽기', title: '로봇에 기본 자세 심기', story: '전원을 껐다 켜도 이 자세로 서게 로봇 안에 저장해요.',
      goal: '«🤖 로봇에 굽기»로 기본 자세를 로봇에 저장해요.',
      checks: ['«로봇에 굽기» 누르기', '✅ 저장 성공'], hints: ['로봇이 연결돼 있어야 눌려요. 끝날 때까지 USB를 빼지 마요.', '«✅ 로봇에 저장했어요!»가 나올 때까지 잠깐 기다려요.'], done: '로봇이 기본 자세를 기억했어요!' }
  ];
  let flags = {}, snap = {}, timer = 0;
  const ls = k => { try { return (window.WorkStorage ? WorkStorage.storage(k) : localStorage).getItem(k) || ''; } catch (_) { return ''; } };      // robot_ui.js 와 같은 저장소에서 읽는다
  const calNow = () => { try { const w = JSON.parse(ls('robot_cal_working')); return Array.isArray(w?.cal) ? w.cal.map(Number) : null; } catch (_) { return null; } };
  const connected = () => !/연결되지 않음|미연결/.test($('rbStatus')?.textContent || '미연결');
  const progOk = () => $('rbSteps')?.querySelector('li')?.classList.contains('done');
  const CHECK = {
    link: () => [connected(), !!progOk()],
    wiz: () => [!!flags.wiz, !!flags.wiz && $('calWiz')?.dataset.done === '1'],
    save: () => { const n = $('calName')?.value.trim(); const ok = !!n && ls('robot_cal_saved') !== snap.s && ls('robot_cal_saved').includes(JSON.stringify(n).slice(0, -1)); if (ok) flags.saved = true; return [!!flags.saved, !!flags.saved && !!flags.load]; },
    burn: () => [!!flags.burn, !!flags.burn && /로봇에 저장했어요/.test($('calSaveMsg')?.textContent || '')],
  };
  const mc = MissionCard.create({ mode: 'robot', key: 'cal_mission_done', btnId: 'calMisBtn', cardId: 'calMis', heading: '보정 미션', missions: MIS,
    title: '로봇을 연결하고 기본 자세를 맞춰 저장·굽기까지 익히는 미션이에요',
    onStart: () => { flags = {}; snap = { w: ls('robot_cal_working'), s: ls('robot_cal_saved'), c: calNow() }; clearInterval(timer); timer = setInterval(evaluate, 500); evaluate(); },
    onStop: () => clearInterval(timer) });
  function evaluate() { const i = mc.current(); if (i < 0 || mc.finished()) return; if ($('calWiz')?.style.display === 'block' || $('calWiz')?.style.display === '') flags.wizShown = flags.wizShown || $('calWiz')?.offsetParent !== null; mc.update(CHECK[MIS[i].id]()); }
  document.addEventListener('click', e => {
    if (mc.current() < 0) return; const t = e.target;
    if (t.closest?.('#calLoad') && flags.saved && $('calList')?.value) flags.load = true;      // 고른 것이 없으면 불러온 것이 아니다
    if (t.closest?.('#calWizBtn')) flags.wiz = true;
    if (t.closest?.('#calSaveRobot')) { flags.burn = true; const m = $('calSaveMsg'); if (m) m.textContent = ''; }      // 지난번 성공 글로 통과하지 않게
    setTimeout(evaluate, 150);
  }, true);
})();
