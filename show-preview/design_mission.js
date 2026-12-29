/* 🎯 설계 미션 — 모양 놓기부터 점검·끼워 보기까지, 기능을 하나씩 직접 해 보며 익힌다 (2026-12-25)
   · 카드·목록·축하는 공통 mission_card.js 가 맡는다. 여기서는 «무엇이 되면 성공인가» 만 안다.
   · 설계를 바꾸지 않는다 — DesignTab.peek() 로 읽기만 한다. 미션을 시작할 때와 견주어 새로 한 일만 센다.
   · 카드는 3D 와 모양 주머니를 가리지 않게 왼쪽 창 맨 위에 둔다. 왼쪽 창을 접으면 3D 위로 옮긴다. */
(function () {
  if (!window.MissionCard || !window.DesignTab?.peek || !document.getElementById('designPanel')) return;
  const $ = id => document.getElementById(id), q = s => document.querySelector(s);
  const A = '모양 만들기', B = '파고 묶기', C = '발 실험실', D = '서포트 없이 만들기', E = '진짜로 뽑기';
  const tile = (cat, id) => ['[data-dz="' + id + '"]', '[data-dz="cat-' + cat + '"]'];
  const MIS = [
    { id: 'look', art: 'dz-look', chapter: A, title: '다리 둘러보기', story: '스피봇에게 새 다리를 만들어 줄 거예요. 먼저 지금 다리를 요리조리 살펴봐요.',
      goal: '방향 상자를 끌어 화면을 돌리고, «위»를 눌러 위에서 봐요.', checks: ['화면 돌리기', '위에서 보기'], point: [['#dzCube .box'], ['#dzCube .box']],
      hints: ['오른쪽 아래 방향 상자를 잡고 끌어요. 마우스 오른쪽 단추로 빈 곳을 끌어도 돌아가요.', '방향 상자의 «위»를 짧게 눌러요. 🏠을 누르면 처음 방향으로 돌아와요.'],
      done: '위에서 보면 윤곽이, 옆에서 보면 두께가 잘 보여요.' },
    { id: 'place', art: 'dz-take', chapter: A, title: '모양 꺼내 놓기', story: '모양 주머니에는 다리를 꾸밀 조각이 가득해요.',
      goal: '모양을 하나 골라 판에 놓고, 끌어서 다른 자리로 옮겨요.', checks: ['판에 놓기', '끌어서 옮기기'], point: [tile('base', 'box'), ['#dzView', 'canvas']],
      hints: ['«기본»에서 상자를 누르면 마우스에 붙어 와요. 판 위를 한 번 더 누르면 놓여요.', '놓은 모양을 누른 채 끌어요. 방향키로 조금씩 옮겨도 돼요.'],
      done: '모양은 판을 따라 움직여서 공중에 뜨지 않아요.' },
    { id: 'size', art: 'dz-flat', chapter: A, title: '납작한 판 만들기', story: '발바닥에 붙일 얇은 판이 필요해요.',
      goal: '점을 끌어 가로 20 mm, 높이 3 mm로 만들어요.', checks: ['가로 20 mm', '높이 3 mm'], point: [['#dzDims', '#dzProps'], ['#dzProps']],
      hints: ['옆의 흰 점을 끌면 가로가, 위의 하늘색 점을 끌면 높이가 바뀌어요. 하늘색 점이 안 보이면 방향 상자를 조금 돌려요.', '오른쪽 «크기 mm» 칸에 숫자를 써도 돼요.'],
      done: '얇으면 가볍지만 잘 휘어요. 알맞은 두께를 찾는 것도 설계예요.' },
    { id: 'turn', art: 'dz-turn45', chapter: A, title: '45° 돌리기', story: '비스듬한 발은 어떻게 만들까요? 모양을 돌려 봐요.',
      goal: '굽은 화살표를 끌어 모양을 45° 돌려요.', checks: ['돌리기', '45°에 맞추기'], point: [['#dzView', 'canvas'], ['#dzProps']],
      hints: ['모양을 누르면 둘레에 색이 다른 굽은 화살표가 세 개 나와요. 하나를 잡고 끌어요.', 'Shift를 누른 채 끌면 45°씩 딱딱 맞아요.'],
      done: '각도를 정해서 돌리면 똑같은 모양을 몇 번이고 다시 만들 수 있어요.' },
    { id: 'hole', art: 'dz-bore', chapter: B, title: '구멍으로 가볍게', story: '다리가 가벼우면 모터가 덜 힘들어요.',
      goal: '구멍 모양을 뼈대에 겹치고 «다음 ▶»을 눌러 뚫린 다리를 봐요.', checks: ['뼈대에 구멍 겹치기', '뚫린 다리 보기'], point: [tile('hole', 'hole-cyl'), ['[data-dz=next]']],
      hints: ['«구멍»에서 하나를 골라 노란 뼈대 위에 놓아요. 구멍 모양은 회색으로 비쳐 보여요.', '아래쪽 «다음 ▶»을 누르면 구멍이 뚫려요. 단단한 모양도 오른쪽에서 «구멍»으로 바꿀 수 있어요.'],
      done: '빈 곳만큼 가벼워져요. 너무 많이 파면 약해지니 조심해요.' },
    { id: 'row', art: 'dz-row', chapter: B, title: '구멍을 줄지어 뚫기', story: '큰 구멍 하나보다 작은 구멍 여러 개가 튼튼해요.',
      goal: '작은 구멍을 하나 놓고, «여러 개 놓기»로 4개로 늘려요.', checks: ['구멍 놓기', '4개로 늘리기'], point: [tile('hole', 'hole-cyl'), ['#dzProps .ways', '#dzProps']],
      hints: ['«구멍»에서 하나를 골라 뼈대 위에 놓아요.', '오른쪽 «여러 개 놓기»에서 «앞뒤로»를 누르고 개수를 4까지 밀어요. 간격도 바꿀 수 있어요.'],
      done: '개수와 간격은 언제든 다시 바꿀 수 있어요.' },
    { id: 'group', art: 'dz-group', chapter: B, title: '둘을 하나로 묶기', story: '여러 조각을 한꺼번에 옮기고 싶을 때가 있어요.',
      goal: '모양을 하나 복제한 뒤, 두 개를 그룹으로 묶어요.', checks: ['복제하기', '그룹으로 묶기'], point: [['[data-dz=duplicate]'], ['[data-dz=group]']],
      hints: ['모양을 고르고 위쪽 복제 단추(겹친 네모)를 눌러요. Ctrl+D도 돼요.', '새로 생긴 모양은 이미 골라져 있어요. Shift를 누른 채 원래 모양을 누르고, 그룹 단추(네모와 동그라미)를 눌러요.'],
      done: '묶으면 같이 움직이고 같이 돌아가요. 다시 누르면 풀려요.' },
    { id: 'mirror', art: 'dz-mirror', chapter: B, title: '왼쪽 오른쪽 똑같이', story: '한쪽만 무거우면 로봇이 비틀거려요. 양쪽을 똑같이 맞춰요.',
      goal: '모양을 다리 한쪽에 놓고 정렬로 줄을 맞춰요. 그다음 거울에서 «반대쪽에 하나 더»를 눌러요.', checks: ['정렬 써 보기', '거울로 하나 더'], point: [['#dzAlign summary'], ['[data-dz=mirror-copy]', '#dzFlip summary']],
      hints: ['모양을 다리 한쪽으로 옮기고, 정렬 단추(줄 맞춘 막대)를 누르고, 3D에 뜬 색 점을 눌러요.', '위쪽 거울 단추(마주 본 세모)를 누르고 «반대쪽에 하나 더»를 눌러요.'],
      done: '눈짐작보다 정확하게 맞췄어요.' },
    { id: 'plane', art: 'dz-plane', chapter: B, title: '다른 면에 붙이기', story: '뼈대 위쪽 면에도 조각을 올릴 수 있어요.',
      goal: '작업 평면을 뼈대 윗면으로 바꾸고, 그 위에 모양을 놓아요.', checks: ['면 고르기', '그 위에 놓기'], point: [['[data-dz=workplane]'], tile('base', 'box')],
      hints: ['위쪽 작업 평면 단추(판과 화살표)를 누르고 노란 뼈대의 윗면을 눌러요.', '분홍 판이 생기면 모양 주머니에서 모양을 꺼내 그 위에 놓아요. «✕»를 누르면 바닥으로 돌아와요.'],
      done: '면을 바꾸면 비스듬한 곳에도 딱 붙일 수 있어요.' },
    { id: 'foot', art: 'dz-foot', chapter: C, title: '발 갈아 끼우기', story: '모래밭, 자갈길, 미끄러운 바닥. 땅마다 어울리는 발이 달라요.',
      goal: '«발끝»에서 서로 다른 발을 두 가지 끼워 봐요.', checks: ['발 끼우기', '다른 발로 바꾸기'], point: [tile('foot', 'foot-flat'), tile('foot', 'foot-claw')],
      hints: ['«발끝»에서 발을 하나 누르면 다리 끝에 저절로 붙어요.', '다른 발을 누르면 갈아 끼워져요. 오른쪽에서 너비와 길이도 바꿔 봐요.'],
      done: '넓은 발은 푹신한 땅에 덜 빠지고, 뾰족한 발은 땅을 파고들어요. 어디에서 쓸지 정하고 골라요.' },
    { id: 'outline', art: 'dz-outline', chapter: C, title: '뼈대 고치기', story: '뼈대는 서보 자리와 발끝을 잇는 부분이에요. 내 마음대로 그려 봐요.',
      goal: '다른 뼈대를 고르고, «윤곽 고치기»에서 점을 하나 옮겨요.', checks: ['다른 뼈대 고르기', '점 옮기기'], point: [tile('blade', 'preset-1'), ['[data-dz=edit-outline]', '[data-dz="cat-blade"]']],
      hints: ['«뼈대»에서 지금과 다른 모양을 눌러요.', '«✏️ 윤곽 고치기»를 누르고 주황 점을 끌어요. 다 하면 «✔ 윤곽 완료»를 눌러요.'],
      done: '이 뼈대는 나만의 모양이에요!' },
    { id: 'draw', art: 'dz-draw', chapter: C, title: '손으로 그려서 만들기', story: '상자와 원기둥으로 만들기 어려운 모양은 직접 그려요.',
      goal: '«✏️ 그려서 만들기»로 판에 그림을 그려 입체로 만들어요.', checks: ['그리기 켜기', '그려서 만들기'], point: [tile('base', 'draw'), ['#dzPen']],
      hints: ['«기본» 맨 아래 «✏️ 그려서 만들기»를 눌러요. 위에서 본 모습으로 바뀌어요.', '판 위에서 누른 채 끌어 그려요. «✔ 다 그렸어요»를 누르면 입체로 보여요.'],
      done: '나뭇잎, 물갈퀴, 깃털… 동물의 발을 보고 따라 그려도 좋아요.' },
    { id: 'text', art: 'dz-text', chapter: C, title: '학번 새기기', story: '누구의 다리인지 알아볼 수 있게 학번을 새겨요.',
      goal: '«학번 넣기»에 학번을 쓰고, 새긴 자리를 돌려 봐요.', checks: ['학번 쓰기', '돌려 보기'], point: [['#dzDrawer .tag input', '[data-dz="cat-name"]'], ['#dzCube']],
      hints: ['«학번 넣기»를 누르고 칸에 숫자를 써요.', '방향 상자를 끌어 서보 자리 위쪽 나사 구멍 옆을 봐요.'],
      done: '뽑은 다리가 섞여도 주인을 찾을 수 있어요.' },
    { id: 'support', art: 'dz-down', chapter: D, title: '서포트 없애기', story: '공중에 뜬 곳은 받침 기둥(서포트)이 있어야 뽑혀요. 재료도 더 들고 자국도 남아요.',
      goal: '모양을 하나 공중에 띄워 서포트를 만들어 보고, 다시 없애요.', checks: ['서포트 생기게 하기', '«서포트 없음» 만들기'], point: [['#supD'], ['#dzAlign summary', '#supD']],
      hints: ['모양 위의 주황 화살표를 위로 끌면 떠올라요. 아래쪽 «서포트» 표시를 누르면 기둥이 보여요.', '정렬 단추에서 «바닥에 붙이기»를 골라요. 분홍 판이 켜져 있으면 위쪽 ✕로 먼저 꺼요.'],
      done: '서포트가 없으면 빨리 뽑히고 겉도 매끈해요.' },
    { id: 'strong', art: 'dz-strong', chapter: D, title: '튼튼한 다리', story: '걸을 때마다 발끝이 바닥을 밀어요. 약한 다리는 그때 부러져요.',
      goal: '점검의 «튼튼함»이 원래 다리의 1.5배 이상이 되게 고쳐요.', checks: ['튼튼함 보기', '1.5배 이상'], point: [['[data-card=strong]', '[data-dz=step2]'], ['#dzCards [data-card=strong]', '[data-dz=step2]']],
      hints: ['아래쪽 «② 점검»을 누르고 «튼튼함» 카드를 눌러요. 노랗거나 붉은 곳이 힘을 많이 받아요.', '①로 돌아가 그곳에 모양을 덧대거나 뼈대를 넓혀요. 다 고치면 다시 점검해요.'],
      done: '무게도 같이 늘었나요? 가벼우면서 튼튼한 모양을 찾는 게 진짜 실력이에요.' },
    { id: 'try', art: 'dz-walk', chapter: D, title: '끼워서 걸어 보기', story: '다 만들었으면 로봇에 끼워 봐야죠!',
      goal: '점검한 다리를 로봇에 끼우고, 걸으면서 부딪히는지 봐요.', checks: ['점검하기', '끼워 보기', '걸으면서 부딪히나 보기'], point: [['[data-dz=step2]'], ['[data-dz=step3]'], ['[data-dz=fit]']],
      hints: ['아래쪽 «② 점검»을 눌러요. 빨간 카드가 있으면 눌러서 까닭을 봐요.', '«③ 끼워 보기»에서 «🚶 걸으면서 부딪히나 보기»를 눌러요.'],
      done: '부딪히는 곳이 있으면 ①로 돌아가 고쳐요. 고치고 다시 해 보는 게 엔지니어의 일이에요.' },
    { id: 'memo', art: '', chapter: D, title: '설계 이야기 쓰기', story: '엔지니어는 왜 이렇게 만들었는지 꼭 적어 둬요.',
      goal: '참고한 동물을 쓰고, 이렇게 만든 까닭을 한 문장으로 적어요.', checks: ['참고한 동물', '만든 까닭 한 문장'], point: [['#animalD'], ['#memoD']],
      hints: ['왼쪽 «📝 설계 메모 · 참고한 동물»을 펼쳐 동물 이름을 써요.', '예: «고양이 발처럼 넓게 만들었다. 바닥에 닿는 곳이 넓어야 덜 흔들릴 것 같아서.»'],
      done: '다음에 고칠 때 이 메모가 큰 도움이 돼요.' },
    { id: 'print', art: 'dz-spool', optional: true, badge: '3D 프린터', chapter: E, title: '뽑아서 끼워 보기', story: '이제 진짜 다리로 만들 차례예요.',
      goal: '«④ 출력»에서 다리 파일을 받아 3D 프린터로 뽑아요.', checks: ['다리 파일 받기'], point: [['[data-dz=stl]', '[data-dz=step4]']],
      hints: ['아래쪽 «④ 출력»에서 «⬇ 왼쪽 다리 1개»를 먼저 받아요. 받은 파일을 출력 프로그램에서 열어 뽑아요.'],
      done: '끼워 보고 잘 맞으면 «⬇ 한 판에 4개»를 받아 나머지를 한꺼번에 뽑아요.' },
  ];
  /* 미션 그림: 점검·안내에 쓰는 그림(DesignPics)을 같이 쓰고, 없는 것만 여기서 그린다 */
  const more = {
    look: '<g class="dmCube"><path d="M60 12l24 12v24L60 60 36 48V24Z" fill="#26324e" stroke="#7fa4ff" stroke-width="2"/><path d="M36 24l24 12 24-12M60 36v24" fill="none" stroke="#7fa4ff" stroke-width="2"/></g><path class="arc" d="M22 50a44 18 0 0 0 76 0"/><path class="tip" d="M99 42l3 11-11-3Z"/>',
    group: '<path class="sheet" d="M8 58h104v5H8Z"/><g class="dmCopy"><path d="M66 32h24v26H66Z" fill="#ffd08f"/></g><path d="M34 32h24v26H34Z" fill="#ffb76b"/><path class="dmBox" d="M28 26h68v38H28Z" fill="none" stroke="#7fd0ff" stroke-width="2" stroke-dasharray="5 3"/>',
    flat: '<path class="sheet" d="M8 60h104v4H8Z"/><g class="dmFlat"><path d="M44 28h32v32H44Z" fill="#ffb76b"/></g><g class="dmBox" fill="none" stroke="#7fd0ff" stroke-width="1.5"><path d="M30 44h60M30 40v8M90 40v8M99 51v9M96 51h6M96 60h6"/></g><g class="dmBox" fill="#cfe6ff" font-size="12" font-weight="700" text-anchor="middle"><text x="60" y="38">20 mm</text><text x="110" y="60">3</text></g>',
    turn45: '<g class="dmTurn45"><path d="M42 20h36v30H42Z" fill="#ffb76b"/></g><path class="arc" d="M88 18a34 34 0 0 1 2 32"/><path class="tip" d="M84 12l9 3-5 8ZM86 56l8-3-1-8Z"/><text class="dmBox" x="22" y="40" text-anchor="middle" font-size="15" font-weight="800" fill="#ffd23c">45°</text>',
    mirror: '<path d="M52 16v42H18Z" fill="#ffb76b"/><path class="dmFlip" d="M68 16v42h34Z" fill="#8cc8ff"/><path d="M60 6v60" stroke="#cfdcf5" stroke-width="1.5"/>',
    plane: '<path d="M20 58h60l20-18H40Z" fill="#ffb76b"/><path class="dmPlane" d="M34 42h56l12-12H46Z" fill="#ff2fd055" stroke="#ff7be5" stroke-width="1.5"/><path class="dmDrop" d="M60 14h16v16H60Z" fill="#8cc8ff"/>',
    foot: '<path d="M52 4h16l-3 34h-10Z" fill="#ffb76b"/><path class="dmF1" d="M55 36h10l16 20H39Z" fill="#63dfb2"/><path class="dmF2" d="M54 36h12l12 10-6 14-5-10-7 12-7-12-5 10-6-14Z" fill="#63dfb2"/>',
    outline: '<path class="dmLine" d="M42 8h36L70 60H50Z" fill="#ff852755" stroke="#ffac58" stroke-width="2"/><g fill="#ff8a1f" stroke="#fff" stroke-width="1.2"><circle cx="50" cy="60" r="4"/><circle class="dmDot" cx="70" cy="60" r="4"/></g>',
    row: '<path d="M10 20h100v30H10Z" fill="#ffb76b"/><g fill="#141a2b"><circle cx="26" cy="35" r="7"/><circle class="dmN n1" cx="48" cy="35" r="7"/><circle class="dmN n2" cx="70" cy="35" r="7"/><circle class="dmN n3" cx="92" cy="35" r="7"/></g>',
    draw: '<path class="sheet" d="M14 6h92v58H14Z"/><path class="dmInk" pathLength="100" d="M30 48C34 18 48 18 56 36s20 14 32-16" fill="none" stroke="#ffb76b" stroke-width="8" stroke-linecap="round"/>',
    text: '<path d="M18 22h84v32H18Z" fill="#ffb76b"/><text x="60" y="46" text-anchor="middle" font-size="22" font-weight="800" fill="#4a2c10">1모둠</text>',
  };
  const css = document.createElement('style');
  css.textContent = `
#side #dzMis{position:static;transform:none;width:auto;margin:0 0 10px;box-shadow:none;background:#17213a}#side #dzMis.win{background:#173528}
#side #dzMis .body{max-height:none;overflow:visible}
#dzMis .dzArt{display:flex;justify-content:center;border-radius:8px;background:#101a30}#dzMis .dzArt .dzPic{width:auto;height:84px;max-width:100%}
#dzMis .dmBox{opacity:0}
@media (prefers-reduced-motion:no-preference){
 .dmCube{animation:dmTurn 3.4s ease-in-out infinite;transform-origin:60px 36px}@keyframes dmTurn{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.62)}}
 .dmCopy,.dmFlat,.dmTurn45,.dmLine,.dmBox,.dmFlip,.dmDrop,.dmF1,.dmF2,.dmDot{animation:dmCopy 3.4s infinite}
 @keyframes dmCopy{0%,15%{transform:translateX(-32px)}45%,100%{transform:none}}.dmFlat{animation-name:dmFlat;transform-origin:60px 60px}@keyframes dmFlat{0%,15%{transform:none}55%,100%{transform:scale(1.85,.28)}}
 .dmTurn45{animation-name:dmTurn45;transform-origin:60px 35px}@keyframes dmTurn45{0%,15%{transform:none}55%,100%{transform:rotate(45deg)}}.dmLine{animation-name:dmLine}@keyframes dmLine{0%,30%{d:path("M42 8h36L70 60H50Z")}60%,100%{d:path("M42 8h36L82 50L50 60Z")}}
 .dmBox{animation-name:dmShow}@keyframes dmShow{0%,55%{opacity:0}70%,100%{opacity:1}}
 .dmFlip{animation-name:dmFlip}@keyframes dmFlip{0%,20%{opacity:0}45%,100%{opacity:1}}
 .dmDrop{animation-name:dmDrop}@keyframes dmDrop{0%,20%{transform:translateY(-10px)}50%,100%{transform:translateY(9px)}}
 .dmN{animation:dmFlip 3.4s infinite}.dmN.n2{animation-delay:.25s}.dmN.n3{animation-delay:.5s}.dmInk{stroke-dasharray:100;animation:dmInk 3.4s infinite}@keyframes dmInk{0%,10%{stroke-dashoffset:100}65%,100%{stroke-dashoffset:0}}
 .dmF1{animation-name:dmF1}.dmF2{animation-name:dmF2}@keyframes dmF1{0%,45%{opacity:1}50%,95%{opacity:0}}@keyframes dmF2{0%,45%{opacity:0}50%,95%{opacity:1}}
 .dmDot{animation-name:dmDot}@keyframes dmDot{0%,30%{transform:none}60%,100%{transform:translate(12px,-10px)}}
}
@media (prefers-reduced-motion:reduce){.dmF2{opacity:0}#dzMis .dmBox{opacity:1}.dmFlat{transform:scale(1.85,.28);transform-origin:60px 60px}.dmTurn45{transform:rotate(45deg);transform-origin:60px 35px}}
.dzPulse{outline:3px solid #ffd166!important;outline-offset:3px;border-radius:8px;animation:dzPulse .8s ease-in-out 4}@keyframes dzPulse{50%{outline-color:#ffd16622;outline-offset:8px}}`;
  document.head.append(css);
  const art = window.MissionArt?.html;
  if (art) window.MissionArt.html = name => {
    if (!String(name).startsWith('dz-')) return art(name);
    const k = name.slice(3);
    return '<div class="dzArt">' + (more[k] ? '<svg class="dzPic" viewBox="0 0 120 70" aria-hidden="true">' + more[k] + '</svg>' : DesignPics.pic(k)) + '</div>';
  };

  let base, seen, first, flags, timer = 0;
  const near = (a, b, e = .3) => Math.abs(a - b) < e, same = (a, b) => a.every((v, i) => near(v, b[i], .05));
  const fresh = s => s.d.objects.filter(o => !base.ids.has(o.id));
  const own = s => s.d.objects.slice(1).filter(o => !o.hidden);
  const outline = s => JSON.stringify(s.d.objects[0].params.points);
  const CHECK = {
    look: s => { const a = Math.acos(Math.max(-1, Math.min(1, s.dir.reduce((t, v, i) => t + v * base.dir[i], 0)))); if (a > .3 && s.dir[2] < .97) flags.turn = true; return [!!flags.turn, s.dir[2] > .98]; },
    place: s => { const list = fresh(s); return [list.length > 0, list.some(o => !same(o.pos, seen[o.id].pos))]; },
    size: s => [own(s).some(o => near(o.size[0], 20)), own(s).some(o => near(o.size[0], 20) && near(o.size[2], 3))],
    turn: s => { const list = own(s).filter(o => !same(o.rot, seen[o.id].rot)); return [list.length > 0, list.some(o => o.rot.some(v => near(Math.abs(v) % 90, 45, .5)))]; },
    hole: s => {
      if (s.step === 1) {
        const blade = s.built.find(p => p.o?.type === 'blade');
        flags.bore = !!blade && s.built.some(p => p.o?.hole && !p.bad && DesignShapes.touches(p.mesh, blade.mesh));
      } else if (!s.d.objects.some(o => o.hole && !o.hidden)) flags.bore = false;
      const done = !!flags.bore && s.step === 2 && s.built.length > 0;
      if (s.step === 2 && !done) mc.say('구멍이 뼈대에 겹쳐 있어야 뚫려요. ① 설계에서 구멍을 뼈대 위에 놓고 다시 «다음 ▶»을 눌러요.');
      else mc.say('');
      return [!!flags.bore, done];
    },
    group: s => [!!flags.copy || fresh(s).some(o => / 복사$/.test(o.name)), own(s).some(o => o.group && !base.groups.has(o.group))],
    mirror: () => [!!flags.align, !!flags.twin],
    plane: s => [!!s.plane, fresh(s).some(o => seen[o.id].plane)],
    foot: s => { const f = own(s).find(o => o.type === 'foot'); if (f) flags['foot-' + f.params.style] = true; const n = Object.keys(flags).filter(k => k.startsWith('foot-')).length; return [n > 0, n > 1]; },
    row: s => { const list = own(s).filter(o => o.hole); return [list.length > 0, list.some(o => (o.params.rep?.n || 1) >= 4)]; },
    draw: s => { if (!$('dzPen').hidden) flags.pen = true; const made = fresh(s).some(o => o.type === 'draw'); return [!!flags.pen, made && $('dzPen').hidden]; },
    strong: s => { if (s.step === 2 && s.strong) flags.seen = true; return [!!flags.seen, s.strong >= 1.5]; },
    outline: s => { const now = outline(s), preset = s.presets.some(p => JSON.stringify(p) === now); if (preset && now !== base.outline) flags.preset = true; return [!!flags.preset, !!flags.preset && !preset && now !== base.outline]; },
    text: s => { const a = Math.acos(Math.max(-1, Math.min(1, s.dir.reduce((t, v, i) => t + v * base.dir[i], 0)))); if (s.d.tag && a > .3) flags.turn = true; return [!!s.d.tag, !!s.d.tag && !!flags.turn]; },
    support: s => { if (s.support && s.support !== 'ok') flags.post = true; return [!!flags.post, !!flags.post && s.support === 'ok']; },
    try: s => { if (s.step === 2) flags.check = true; if (s.step === 3) flags.wear = true; return [!!flags.check, !!flags.wear, !!flags.walk]; },
    memo: s => [(s.d.animal || '').trim().length > 0, (s.d.memo || '').trim().length > 4],
    print: () => [!!flags.stl],
  };
  const peek = () => window.DesignTab.peek();
  function look(s) { for (const o of s.d.objects) seen[o.id] ||= { pos: o.pos.slice(), rot: o.rot.slice(), plane: !!s.plane }; }
  const card = () => $('dzMis');
  function seat() {      // 왼쪽(휴대폰은 아래) 칸이 보이면 그 안에, 접혔거나 낮은 가로 화면이면 3D 위에
    const inside = matchMedia('(max-width:900px) and (orientation:portrait)').matches || !$('app').classList.contains('sideFolded') && !document.body.classList.contains('compactScr') && innerWidth > 900, host = inside ? $('designPanel') : $('main');
    if (card().parentElement !== host) host.prepend(card());
  }
  function evaluate() {
    const i = mc.current(); if (i < 0) return;
    seat(); if (mc.finished() || q('.dzCarrying')) return;      // 마우스에 붙어 다니는 동안은 아직 놓은 게 아니다
    const s = peek(); look(s); mc.update(CHECK[MIS[i].id](s));
  }
  const mc = window.MissionCard.create({ mode: 'design', key: 'design_mission_done', btnId: 'dzMisBtn', cardId: 'dzMis', heading: '설계 미션', missions: MIS,
    title: '모양 놓기부터 점검까지, 기능을 하나씩 해 보는 미션이에요', optionalTip: ' ★ 는 3D 프린터가 있을 때 하는 선택 미션이에요.',
    onStart(i) {
      if (peek().step !== 1 && !['strong', 'try', 'memo', 'print'].includes(MIS[i].id)) window.DesignTab.goStep(1);
      const s = peek();
      flags = {}; seen = {}; look(s);
      base = { ids: new Set(s.d.objects.map(o => o.id)), groups: new Set(s.d.objects.map(o => o.group).filter(Boolean)), dir: s.dir, outline: outline(s) };
      if (MIS[i].id === 'memo') $('memoBox').open = true;
      seat(); if (card().closest('#side')) card().scrollIntoView({ block: 'nearest' });
      clearInterval(timer); timer = setInterval(evaluate, 300);
    },
    onStop() { clearInterval(timer); } });
  /* 💡 힌트를 누르면 지금 눌러야 할 곳이 노랗게 깜빡인다 */
  function pulse() {
    const m = MIS[mc.current()], left = [...card().querySelectorAll('.need span')].findIndex(e => !e.classList.contains('ok'));
    const el = (m?.point[Math.max(0, left)] || []).map(q).find(e => e?.offsetWidth);
    if (!el) return;
    el.classList.remove('dzPulse'); void el.offsetWidth; el.classList.add('dzPulse'); setTimeout(() => el.classList.remove('dzPulse'), 3400);
  }
  document.addEventListener('design-align', () => { if (flags) flags.align = true; });
  document.addEventListener('click', e => {
    if (mc.current() < 0) return;
    const t = e.target.closest?.('button,summary'); if (!t) return;
    if (t.closest('#dzMis') && t.textContent.startsWith('💡')) setTimeout(pulse, 60);
    if (t.dataset.dz === 'duplicate') flags.copy = true;
    if (t.dataset.dz === 'mirror-copy') flags.twin = true;
    if (t.dataset.dz === 'fit') flags.walk = true;
    if (t.dataset.dz === 'step2') flags.check = true;
    if (MIS[mc.current()]?.id === 'hole' && (t.dataset.dz === 'next' || t.dataset.dz === 'step2') && peek().step === 1) evaluate();
    if (['plate', 'stl', 'mirror'].includes(t.dataset.dz) || t.dataset.dz === 'next' && peek().step === 4) flags.stl = true;
  }, true);
})();
