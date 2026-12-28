/* 🎯 코딩 미션 — «무너진 건물에서 사람을 구하는 스피봇» 이야기를 따라 블록 기능을 하나씩 익힌다 (2026-12-11 선생님)
   · 어느 미션이든 골라서 시작할 수 있다(건너뛰기). 고르면 시작 코드가 블록으로 들어오고, ▶ 실행이 끝나면 저절로 채점한다.
   · 고르는 곳은 작은 팝업 하나, 진행 중인 미션은 3D 화면 위의 얇은 카드 하나(접을 수 있음).
   · 진행 상황은 작업별로 보관한다. */
(function () {
  const $ = id => document.getElementById(id);
  const ta = $('pText'), bar = $('bTabTour')?.parentElement;
  if (!ta || !bar || typeof MACROS === 'undefined') return;

  // ---------- 시작 코드 재료 ----------
  const blk = (name, body) => '// ▼ ' + name + '\n' + body + '\n// ▲';
  const M = name => blk(name, name === '기본 자세로 돌아가기' ? '복귀()' : MACROS[name]);
  const COLORS = { 빨강: [255, 0, 0], 노랑: [255, 255, 0], 흰색: [255, 255, 255], 초록: [0, 255, 0], 파랑: [0, 0, 255], 끄기: [0, 0, 0] };
  const C = name => { const [r, g, b] = COLORS[name]; return blk(name, 'neo.color(' + r + ', ' + g + ', ' + b + ')  // #' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase()); };
  const P = ms => blk('쉬기', 'basic.pause(' + ms + ')');
  const ind = s => s.split('\n').map(l => '    ' + l).join('\n');
  const R = (n, inner) => blk('🔁 ' + n + '번 반복', 'for (let i = 0; i < ' + n + '; i++) {\n' + ind(inner) + '\n}');
  const lines = (...a) => a.join('\n');

  // ---------- 코드 읽기 ----------
  const bare = code => code.replace(/\/\/.*$/gm, '');
  const heads = code => [...code.matchAll(/^[ \t]*\/\/ ▼ (.+?)\s*$/gm)].map(m => m[1].trim());
  const motions = code => heads(code).filter(n => MACROS[n] || n === '기본 자세로 돌아가기' || window.robotClipLibrary?.has?.(n));
  function walksInLoop(c,min,withPause=false){
    const steps=parseMotion(c,25);
    return steps.some(s=>moves(s) && s.rep?.some(([line,round,n])=>
      round===1 && n>=min && playedBlocks(c,[s]).some(walked) &&
      (!withPause || steps.some(p=>rest(1)(p) && p.rep?.some(([ln])=>ln===line)))));
  }
  function logoWalk(c,again=false){
    const steps=parseMotion(c,25), logo=s=>s.t==='wait' && s.input==='logo';
    const first=steps.findIndex(moves);
    return first>=0 && steps.slice(0,first).some(logo) && playedBlocks(c,steps).some(walked) &&
      (!again || steps.slice(steps.findLastIndex(moves)+1).some(logo));
  }
  const has = (code, re) => re.test(bare(code));
  const ok = (cond, why) => cond ? null : why;
  const ME = () => window.RobotIdentity?.name?.() || '스피봇', MIS2 = () => window.RobotIdentity?.mission?.() || '';
  const josa = (w, a, b) => window.josa ? window.josa(w, a, b) : (() => { const ch = String(w).replace(/[^0-9A-Za-z가-힣]+$/, '').slice(-1), c = ch ? ch.charCodeAt(0) : 0; return w + ((c >= 0xAC00 && c <= 0xD7A3) ? ((c - 0xAC00) % 28 ? a : b) : (ch >= '0' && ch <= '9' && '013678'.includes(ch) ? a : b)); })();
  const mustKeep = (c, name) => ok(motions(c).includes(name), '«' + name + '»는 지우지 말고 그대로 둬요 (↺ 처음 코드로 되살릴 수 있어요)');
  // 블록 이름만 남아 있거나 반복 횟수가 0인 동작은 실행 순서에 포함하지 않는다.
  const realPause=s=>s.t==='pause'&&!s.neoWait&&!s.displayWait&&!s.neoTail;
  function playedBlocks(code, steps = parseMotion(code,25)) {
    const rows=code.split('\n'), stack=[], labels=[];
    rows.forEach((row,i)=>{
      const head=row.match(/^\s*\/\/ ▼ (.+?)\s*$/);
      if(head) stack.push({name:head[1], i});
      else if(/^\s*\/\/ ▲/.test(row)) stack.pop();
      labels[i]=stack.at(-1);
    });
    const result=[];
    for(const step of steps) {
      if(moves(step)) {
        const label=labels[step.ln];
        if(label && result.at(-1)!==label)result.push(label);
      } else if(realPause(step))result.push({ms:step.ms});
    }
    return result;
  }
  // 같은 블록 이름끼리 움직임(숫자·속도)이 서로 다른 게 있는지 — 복제한 걸음을 0.5배로 바꿨는지 본다
  function walkVaries(c) {
    const labels=[], stack=[];
    c.split('\n').forEach((row,i)=>{
      const head=row.match(/^\s*\/\/ ▼ (.+?)\s*$/);
      if(head) stack.push({name:head[1], i}); else if(/^\s*\/\/ ▲/.test(row)) stack.pop();
      labels[i]=stack.at(-1);
    });
    const sigs=new Map();
    for(const s of parseMotion(c,25)) {
      const b=labels[s.ln];
      if(!b || b.name!=='앞으로 걷기' || !(s.t==='work' && s.d?.some(v=>v!==0))) continue;
      sigs.set(b.i,(sigs.get(b.i)||'')+JSON.stringify([s.d,s.sp])+';');
    }
    return new Set(sigs.values()).size>=2;
  }
  const greeting = b => b.name?.startsWith('손인사');
  const walked = b => b.name==='앞으로 걷기';
  const poseCount = c => {
    const blocks=playedBlocks(c),at=blocks.findIndex(walked);
    return at<0 ? 0 : new Set(blocks.slice(at+1).filter(b=>/^모션 \d+$/.test(b.name)).map(b=>b.i)).size;
  };
  function soundActions(c){
    return (parseMotion(c,25).handlers || []).filter(h=>h.input==='sound' && playedBlocks(c,h.steps).some(greeting));
  }
  function restBetween(c) {
    return ordered(playedBlocks(c),walked,b=>b.ms>=2000,b=>b.name==='왼쪽 돌기');
  }
  function litWalk(c) {
    const steps=parseMotion(c,25),at=steps.findIndex(moves);
    return at>=0 && playedBlocks(c,steps).some(walked) && lit(steps.slice(0,at).findLast(s=>s.t==='led') || {});
  }


  function walkDuring(code,track) {
    const steps=parseMotion(code,25);
    if(steps.duringIssues?.length)return false;
    const rows=bare(noBlockCmt(code)).split('\n');
    const start=track==='neo'?/neo\.play\(/:/matrix\.playPattern\(/;
    const end=track==='neo'?/neo\.done\(/:/matrix\.done\(/;
    let from=-1;
    for(const [i,row] of rows.entries()){
      if(start.test(row)&&/["']동안["']/.test(row)) from=i;
      if(end.test(row)&&from>=0){
        if(playedBlocks(code,steps.filter(step=>step.ln>from && step.ln<i)).some(walked))return true;
        from=-1;
      }
    }
    return false;
  }
  function clears(c,name){
    return ordered(playedBlocks(c), b=>b.name==='높은 곳 잔해물 치우기', b=>b.name===name);
  }
  function partyCheck(c,bonus=false) {
    const steps=parseMotion(c,25);
    const dances=steps.filter(s=>moves(s)&&s.rep?.some(([, ,n])=>n>=(bonus?3:2)));
    if(!dances.length)return '반복 블록에 동작을 넣고 2번 이상 반복해요.';
    if(!steps.some(s=>lit(s)||s.t==='neoanim'))return '불빛을 켜요.';
    if(!steps.some(face))return '표정 블록으로 얼굴을 보여 줘요.';
    if(bonus&&!steps.some(s=>rest(1)(s)&&s.rep?.some(([ln])=>dances.some(dance=>dance.rep.some(([line,,n])=>line===ln&&n>=3)))))return '같은 반복 안에 쉬기를 넣어요.';
    return null;
  }
  function inputResponded(c,r){
    const steps=parseMotion(c,25);
    const pressed=k=>k==='logo'?r.logo:k==='sound'&&r.sound;
    return steps.handlers?.some(h=>pressed(h.input)&&h.steps.length>0) ||
      (r.done && steps.some((s,i)=>s.t==='wait'&&pressed(s.input)&&i<steps.length-1));
  }

  // ---------- 미션 ----------
  // check(code, run) → null(성공) 또는 아직인 이유. run = {done, logo, sound} — 이번 실행에서 끝까지 갔는지·입력 단추를 눌렀는지
  const BLOCKS = [
    { name: '출동 준비', missions: [
      { id: 'wake', title: '스피봇 깨우기', learn: '실행',
        get story() { return '«' + ME() + '»의 첫 출동! 건물이 무너졌다는 신고가 들어왔어요. 로봇을 깨워요.'; },
        goal: '«▶ 실행»을 눌러 로봇이 인사를 끝까지 하는지 봐요.',
        start: () => M('손인사 1'),
        check: (c, r) => ok(playedBlocks(c).some(greeting), '손인사 블록이 있어야 해요.') || ok(r.done, '«▶ 실행»을 눌러 끝까지 봐요.'),
        hints: ['로봇 아래에 있는 파란 «▶ 실행» 버튼을 찾아요.', '화면에 «손인사 1» 블록이 보이면 파란 «▶ 실행»을 누르고 끝날 때까지 기다려요.'],
        bonus: '손인사 2를 넣어 다시 실행해 봐요.', bonusCheck: (c, r) => playedBlocks(c).some(b=>b.name==='손인사 2') && r.done },
      { id: 'order', title: '순서 바로잡기', learn: '순서',
        get story() { return josa('«' + ME() + '»', '이', '가') + ' 대원들에게 먼저 인사하고 출발해야 하는데, 순서가 뒤죽박죽이에요.'; },
        goal: '손인사가 맨 먼저 오도록 순서를 바꾸고 «▶ 실행»해요.',
        start: () => lines(M('앉았다 서기'), M('앞으로 걷기'), M('손인사 1')),
        check: (c,r) => { const m=playedBlocks(c); return ok(m.some(walked) && m.some(b=>b.name==='앉았다 서기'), '걷기와 앉았다 서기도 남겨요.') || ok(greeting(m[0]),'손인사 블록을 맨 위로 끌어 올려요.') || ok(r.done,'바꾼 뒤 실행해요.'); },
        hints: ['블록을 마우스로 잡고 위로 끌어요.', '손인사를 맨 위에 놓아요. «앞으로 걷기»와 «앉았다 서기»도 그 아래에 있어야 해요.'],
        bonus: '인사는 맨 앞에 두고, «앉았다 서기»를 맨 마지막으로 보내 실행해 봐요.', bonusCheck: (c, r) => { const m = playedBlocks(c).map(b=>b.name).filter(Boolean); return m.includes('앞으로 걷기') && m[0]?.startsWith('손인사') && m[m.length - 1] === '앉았다 서기' && r.done; } },
      { id: 'dup', title: '대원 복제', learn: '복제',
        get story() { return '현장이 넓어서 ' + josa('«' + ME() + '»', '이', '가') + ' 같은 걸음을 한 번 더 해야 해요. 블록을 처음부터 또 만들 필요는 없어요.'; },
        goal: '«앞으로 걷기»를 오른쪽 클릭해 «복제하기»로 하나 더 만들고 실행해요.',
        start: () => M('앞으로 걷기'),
        check: (c, r) => ok(playedBlocks(c).filter(walked).length >= 2, '앞으로 걷기가 두 번 나오게 «복제하기»를 써요.') || ok(r.done, '▶ 실행해요'),
        hints: ['«앞으로 걷기» 블록 위에서 마우스 오른쪽 버튼을 눌러요.', '메뉴에서 «복제하기»를 고르면 블록이 하나 더 생겨요. 잘못 눌렀다면 주머니 위쪽 «↶»(되돌리기)를 눌러요.'],
        bonus: '복제한 블록 오른쪽 숫자 칸을 0.5로 바꿔 한 걸음은 천천히 걷게 해 봐요.', bonusCheck: (c, r) => playedBlocks(c).filter(walked).length >= 2 && walkVaries(c) && r.done },
      { id: 'rest', title: '숨 고르기', learn: '쉬기',
        get story() { return '걷고 나서 바로 돌면 ' + josa('«' + ME() + '»', '이', '가') + ' 비틀거려요. 잠깐 숨을 골라야 해요.'; },
        goal: '앞으로 걸은 뒤 2초 이상 멈췄다가 왼쪽으로 돌아요.',
        start: () => lines(M('앞으로 걷기'), P(500), M('왼쪽 돌기')),
        check: (c,r) => ok(restBetween(c), '앞으로 걷기와 왼쪽 돌기 사이에 2초 이상 쉬어야 해요.') || ok(r.done,'▶ 실행해요'),
        hints: ['걷기와 왼쪽 돌기 사이에 «쉬기»가 있나요? 없으면 그 사이에 넣어요.', '숫자 칸에 2를 넣으면 2초예요.'],
        bonus: '쉬기를 하나 더 넣어 0.5초 쉬기와 2초 이상 쉬기를 둘 다 써 봐요.', bonusCheck: (c, r) => restBetween(c) && playedBlocks(c).some(b=>b.ms===500) && r.done }
    ] },
    { name: '건물 안으로', missions: [
      { id: 'light', title: '어두운 방', learn: '불빛',
        story: '전기가 끊긴 방이에요. 앞이 안 보여요!',
        goal: '걷기 전에 불빛을 켜서 앞을 밝혀요. 검은 점은 불을 끄는 색이에요.',
        start: () => M('앞으로 걷기'),
        check: (c,r) => mustKeep(c,'앞으로 걷기') || ok(litWalk(c),'걷기 직전까지 불빛이 켜져 있어야 해요.') || ok(r.done,'▶ 실행해요'),
        hints: ['주머니의 «💡 불빛»에서 검은 점 말고 다른 색을 골라요.', '새로 들어온 불빛 블록을 «앞으로 걷기» 위로 끌어 올려요.'],
        bonus: '«💡 불빛»에서 «✨ 움직이는 불빛»을 펴고 «☀ 밝기»로 밝기를 바꿔 봐요.', bonusCheck: (c, r) => litWalk(c) && parseMotion(c,25).some(s=>s.t==='bright') && r.done },
      { id: 'loop', title: '긴 복도', learn: '반복',
        story: '입구에서 구조 현장까지 긴 복도가 있어요. 같은 걸음을 여러 번 해야 해요.',
        goal: '반복 블록으로 «앞으로 걷기»를 3번 이상 하게 만들어요.',
        start: () => M('앞으로 걷기'),
        check: (c, r) => ok(walksInLoop(c,3), '반복 블록 안에 앞으로 걷기를 넣고 3번 이상으로 해요') || ok(r.done, '▶ 실행해요'),
        hints: ['주머니의 🔁 반복을 눌러 반복 블록을 넣어요.', '앞으로 걷기를 반복 블록 안으로 끌어 넣고, 횟수를 3으로 바꿔요. 실행하면 블록에 «1/3» «2/3»이 보여요.'],
        bonus: '반복 안에 쉬기 블록도 넣어 걸음 사이에 쉬게 해 봐요.', bonusCheck: (c, r) => walksInLoop(c,3,true) && r.done },
      { id: 'during', title: '길 밝히며 걷기', learn: '하는 동안',
        get story() { return '걷는 동안 반짝이는 불빛이 있으면 사람들이 ' + josa('«' + ME() + '»', '을', '를') + ' 알아볼 수 있어요.'; },
        goal: '«💡 불빛»에서 «✨ 움직이는 불빛»을 펴요. «✨ ○○ 하는 동안»에 «앞으로 걷기»를 넣어요.',
        start: () => lines(M('앞으로 걷기'), M('왼쪽 돌기')),
        check: (c,r) => ok(walkDuring(c,'neo'),'불빛의 «✨ ○○ 하는 동안» 안에 앞으로 걷기를 넣어요.') || ok(r.done,'▶ 실행해요'),
        hints: ['«💡 불빛»에서 «✨ 움직이는 불빛»을 펴고 «✨ ○○ 하는 동안»을 눌러요.', '앞으로 걷기를 «하는 동안» 블록 안으로 끌어 넣어요.'],
        bonus: '«🙂 표정·LED» → «애니메이션»의 «🙂 ○○ 하는 동안»에도 걷기를 넣어 앞 불빛 화면(5×5 LED)이 같이 움직이게 해요.', bonusCheck: (c,r) => r.done && walkDuring(c,'neo') && walkDuring(c,'matrix') }
    ] },
    { name: '잔해 치우기', missions: [
      { id: 'clear', title: '길 막은 잔해', learn: '미션 블록',
        story: '높은 곳의 잔해를 치우고, 바닥의 장애물을 넘어가야 사람에게 갈 수 있어요.',
        goal: '«높은 곳 잔해물 치우기» 다음에 «장애물 넘어가기»가 오게 해요.',
        start: () => M('높은 곳 잔해물 치우기'),
        check: (c,r) => ok(clears(c,'장애물 넘어가기'),'코드 주머니의 «🚨 구조 동작»에서 «장애물 넘어가기»를 골라 «높은 곳 잔해물 치우기» 아래에 둬요.') || ok(r.done,'▶ 실행해요'),
        hints: ['코드 주머니의 «🚨 구조 동작»을 열어요.', '«장애물 넘어가기»를 눌러 넣고, 잔해물 치우기 아래에 있는지 봐요.'],
        bonus: '«장애물 넘어가기»를 «장애물 연속 넘기»로 바꿔 실행해 봐요.', bonusCheck: (c,r) => clears(c,'장애물 연속 넘기') && r.done },
      { id: 'pose', title: '나만의 자세', learn: '자세 담기',
        get story() { return '좁은 틈을 지나려면 ' + josa('«' + ME() + '»', '이', '가') + ' 몸을 낮춰야 해요.'; },
        goal: '로봇 다리를 끌어 자세를 만들고 «📸 자세 담기»로 «앞으로 걷기» 뒤에 넣어요.',
        start: () => M('앞으로 걷기'),
        check: (c, r) => mustKeep(c, '앞으로 걷기') || ok(poseCount(c) >= 1, '다리를 끌어 «📸 자세 담기»를 누르고, 새 자세 블록을 «앞으로 걷기» 뒤에 둬요.') || ok(r.done, '▶ 실행해요'),
        hints: ['3D 화면에서 로봇 다리(허벅지·무릎)를 마우스로 잡고 끌어요.', '코드 주머니의 «📸 자세 담기»를 누르면 지금 자세가 블록으로 들어와요.'],
        bonus: '«📸 자세 담기»를 한 번 더 해 자세 블록을 2개 만들고 실행해요.', bonusCheck: (c, r) => poseCount(c) >= 2 && r.done }
    ] },
    { name: '사람을 찾아라', missions: [
      { id: 'face', title: '괜찮아요?', learn: '표정·LED',
        story: '사람을 찾았어요! 겁먹지 않게 다정한 얼굴을 보여 줘요.',
        goal: '로봇 앞 불빛 화면(5×5 LED)에 웃음이나 하트를 띄운 뒤 손인사를 해요.',
        start: () => M('손인사 1'),
        check: (c,r) => {
          const steps=parseMotion(c,25), at=steps.findIndex(moves);
          const icon=steps.slice(0,at).findLast(s=>s.t==='matrix');
          return ok(playedBlocks(c,steps).some(greeting),'손인사 블록을 남겨요.') || ok(['smile','heart'].includes(icon?.key),'손인사 앞에 웃음이나 하트를 놓아요.') || ok(r.done,'▶ 실행해요');
        },
        hints: ['주머니의 🙂 표정·LED를 열어요.', '아이콘에서 웃음이나 하트를 누르고, 손인사 위로 옮겨요.'],
        bonus: '🙂 표정·LED의 LED 패턴으로 나만의 그림을 그려 봐요.', bonusCheck: (c, r) => playedBlocks(c).some(greeting) && parseMotion(c,25).some(s=>face(s) && s.action==='showLeds') && r.done },
      { id: 'logo', title: '구조 신호', learn: '입력',
        get story() { return '안쪽에 또 다른 사람이 있대요! 신호를 줄 때까지 ' + josa('«' + ME() + '»', '은', '는') + ' 기다려야 해요.'; },
        goal: '«앞으로 걷기» 앞에 «👆 로고를 누르면 이어서»를 넣어요. 실행 후 «👆 로고 눌러 보기»를 눌러요.',
        start: () => M('앞으로 걷기'),
        check: (c, r) => mustKeep(c, '앞으로 걷기') || ok(logoWalk(c), '걷기 앞에 «👆 로고를 누르면 이어서»를 넣어요.') || ok(r.logo, '실행 중 «👆 로고 눌러 보기»를 눌러요.') || ok(r.done, '끝까지 실행해요.'),
        hints: ['주머니의 «👂 입력»에서 «👆 로고를 누르면 이어서»를 골라요.', '로고 블록을 «앞으로 걷기» 위로 올려요. «▶ 실행» 뒤 아래 «👆 로고 눌러 보기»를 눌러요.'],
        bonus: '걷기 뒤에도 «👆 로고를 누르면 이어서»를 하나 더 넣어 봐요.', bonusCheck: (c, r) => logoWalk(c,true) && r.done },
      { id: 'sound', title: '도와주세요!', learn: '입력 반복',
        get story() { return '무너진 벽 너머에서 소리가 들려요. 소리가 날 때마다 ' + josa('«' + ME() + '»', '이', '가') + ' 대답해야 해요.'; },
        goal: '«👏 큰 소리가 날 때마다» 안에 손인사를 넣어요. 실행 후 «👏 큰 소리 내 보기»를 눌러요.',
        start: () => M('손인사 1'),
        check: (c,r) => ok(soundActions(c).length,'«👏 큰 소리가 날 때마다» 안에 손인사를 넣어요.') || ok(r.sound,'실행 중 «👏 큰 소리 내 보기»를 눌러요.'),
        hints: ['«👂 입력»에서 «👏 큰 소리가 날 때마다»를 골라요.', '손인사를 안에 끌어 넣고 실행한 뒤 «👏 큰 소리 내 보기»를 눌러요. «■ 중지»로 끝내요.'],
        bonus: '«👏 큰 소리가 날 때마다» 안에 표정 블록도 넣어 봐요.', bonusCheck: (c,r) => r.sound && soundActions(c).some(h=>h.steps.some(face)) }
    ] },
    { name: '고장 수리', missions: [
      { id: 'bug0', title: '🐞 멈춘 스피봇', learn: '고치기',
        get story() { return '잔해에 부딪힌 뒤 ' + josa('«' + ME() + '»', '이', '가') + ' 움직이지 않아요! 코드 어딘가가 잘못됐어요.'; },
        goal: '반복 블록의 횟수를 고쳐 로봇이 다시 앞으로 걷게 해요.',
        start: () => R(0, M('앞으로 걷기')),
        check: (c,r) => ok(walksInLoop(c,1),'반복 안에 앞으로 걷기를 넣고 횟수를 1 이상으로 바꿔요.') || ok(r.done,'▶ 실행해요'),
        hints: ['«앞으로 걷기»를 감싼 반복 블록이 있는지 확인해요.', '반복 옆 숫자가 0이면 건너뛰어요. 1 이상으로 바꾸고 실행해요.'],
        bonus: '반복을 2번 이상으로 바꿔 두 번 이상 걷게 해 봐요.', bonusCheck: (c, r) => walksInLoop(c,2) && r.done },
      { id: 'bug1', title: '🐞 꺼지는 불빛', learn: '고치기',
        story: '마지막 구조 구역은 어두워요. 걷는 동안 불빛이 켜져 있어야 하는데, 출발하자마자 꺼져요.',
        goal: '노란불을 켠 채 앞으로 걸어요. 불빛 블록 두 개의 색 점을 살펴봐요.',
        start: () => lines(C('노랑'), C('끄기'), M('앞으로 걷기')),
        check: (c, r) => ok(litWalk(c),'앞으로 걷기 직전까지 불빛이 켜져 있어야 해요.') || ok(r.done,'▶ 실행해요'),
        hints: ['위에서부터 한 줄씩 따라가며 불빛이 어떻게 바뀌는지 봐요.', '검은 점이 있는 «불빛»은 불을 꺼요. 걷기 앞에는 노란 점만 남겨요.'],
        bonus: '걷기가 끝나면 불이 꺼지게 해요. 이미 그렇게 했다면 다시 실행해요.', bonusCheck: (c,r) => { const steps=parseMotion(c,25), last=steps.findLast(s=>s.t==='led'); return r.done && litWalk(c) && !!last && !lit(last) && steps.indexOf(last)>steps.findLastIndex(moves); } }
    ] },
    { name: '구조 완료', missions: [
      { id: 'party', title: '구조 성공!', learn: '모아 쓰기',
        get story() { return '모두 무사히 구했어요! «' + ME() + '»의 축하 춤을 만들어요.'; },
        goal: '동작을 2번 이상 반복하고 불빛과 표정을 넣어 축하 춤을 실행해요.',
        start: () => M('일어나 만세'),
        check: (c,r) => partyCheck(c) || ok(r.done,'▶ 실행해요'),
        hints: ['지금까지 배운 분류: 🔁 반복, 💡 불빛, 🙂 표정·LED.', '예: 하트 → 무지개 불빛 → 일어나 만세를 2번 반복.'],
        bonus: '반복을 3번 이상으로 하고, 반복 안에 쉬기도 넣어 봐요.', bonusCheck: (c,r) => r.done && !partyCheck(c,true) },
      { id: 'mine', title: '내가 정한 임무', learn: '내 생각',
        get story() { const m = MIS2(); return m ? '구조를 마친 «' + ME() + '»의 두 번째 임무는 «' + m + '»! 어떤 모습일지 정말 궁금해요!' : josa('«' + ME() + '»', '은', '는') + ' 구조 말고 또 어떤 일을 할 수 있을까요?'; },
        goal: '내가 정한 임무를 블록 4개 이상으로 만들고 «▶ 실행»해요.',
        start: null,
        check: (c, r) => ok(window.countMissionBlocks(c) >= 4, '블록을 4개 이상 써서 임무를 표현해요') || ok(r.done, '▶ 실행해요'),
        hints: ['왼쪽 위 «🕷 내 로봇»에서 임무를 고를 수 있어요. 동작에 뜻을 붙여 표현해요.', '반복·«하는 동안»·표정·쉬기를 섞어 봐요. «내 블록으로 저장»도 좋아요.'],
        bonus: '로고를 누르거나 큰 소리가 나면 임무를 시작하게 만들어 봐요.', bonusCheck: (c,r) => window.countMissionBlocks(c)>=4 && inputResponded(c,r) },
      { id: 'share', title: '대원들에게 자랑 (선택)', learn: '자랑하기',
        story: '여러분이 만든 축하 춤이나 임무를 다른 대원들에게도 보여 줘요.',
        get goal() { return window.hasClassGallery?.() ? '작품을 골라 «📤 자랑»으로 반 갤러리에 보내요.' : '반 링크 없이 연습 중이에요. «✓ 미션 완료»를 눌러요.'; },
        start: null,
        check: () => ok(sentCount() > sent0, window.hasClassGallery?.() ? '«📤 자랑»을 눌러 보내요.' : '반 링크 없이 연습 중이에요. 아래 «✓ 미션 완료»를 눌러요.'),
        get hints() { return window.hasClassGallery?.() ? ['작품을 한 번 실행해 동작을 확인해요.', '위쪽 «📤 자랑»을 눌러 작품을 보내요.'] : ['작품 공유는 선택이에요. 지금은 보내지 않아도 돼요.', '카드 아래 «✓ 미션 완료»를 눌러요.']; },
        bonus: '작품을 하나 더 만들어 한 번 더 자랑해 봐요.', bonusCheck: () => sentCount() >= sent0 + (shareDone0 ? 1 : 2) }      // 이미 성공해 둔 뒤 다시 열었으면 한 번만 더
    ] }
  ];
  // 판정은 입력한 글자 모양 대신 실행 순서와 실제 반복 정보(rep)를 본다.
  const moves = s => s.t === 'work' && s.d.some(v => v !== 0);
  const lit = s => s.t === 'led' && s.c.some(v => v > 0);
  const face = s => s.t === 'matrix' && s.frames.some(frame => frame.includes('1'));
  const rest = ms => s => realPause(s) && s.ms >= ms;
  function ordered(steps, ...tests) {
    let i = 0;
    return steps.some(s => tests[i](s) && ++i === tests.length);
  }
  const sitPose = sign => step => moves(step) && [1,1,0,-1,-1,0,-1,-1,0,1,1,0].every((v,i)=>Math.sign(step.d[i])===v*sign);
  function repeated(steps, count, pause = null, between = false, sit = false) {
    const groups = new Map();
    for (const step of steps) {
      for (const [line, round, n] of step.rep || []) {
        if (n < count || round !== 1) continue;
        if (!groups.has(line)) groups.set(line, []);
        groups.get(line).push(step);
      }
    }
    const pose = sign => sit ? sitPose(sign) : moves;
    const sequence = [pose(1), pose(-1)];
    if (pause !== null) sequence.splice(between ? 1 : 2, 0, rest(pause));
    return [...groups.values()].some(group => ordered(group,...sequence));
  }
  function signal(steps, bonus=false) {
    let brightness, stage=0, elapsed=0;
    for (const s of steps) {
      if (s.t==='bright') { brightness=s.v; if(bonus && brightness!==150) stage=0; }
      if (realPause(s)) elapsed+=s.ms;
      if (s.t==='neoanim') stage=0;
      if (s.t!=='led') continue;
      const [r,g,b]=s.c;
      if (stage===(bonus?2:1) && elapsed>=300 && r<=80 && g>=180 && b<=80) return true;
      if (stage===1 && elapsed>=300 && r>=180 && g>=150 && b<=80) stage=bonus?2:1;
      else stage=(!bonus || brightness===150) && r>=180 && g<=80 && b<=80 ? 1 : 0;
      elapsed=0;
    }
    return false;
  }
  function blinkDuring(steps, bonus = false) {
    if (steps.duringIssues?.length) return false;
    let active = false, moved = false, startLine, looped = false;
    for (const s of steps) {
      if (s.t === 'neoanim') {
        active = steps.duringRows?.has(s.ln) && s.animation.k === 'blink' && s.animation.c.some(Boolean);
        moved = looped = false; startLine = s.ln;
      } else if (s.t === 'led') {
        if (moved && steps.duringRows?.has(s.ln) && !lit(s) && (!bonus || looped)) return true;
        active = moved = false;
      } else if (active && moves(s)) {
        moved = true;
        // 경광등까지 감싼 바깥 반복은 한 번 켜진 동안의 반복이 아니다.
        if (s.rep?.some(([line,,n]) => line > startLine && n >= 3)) looped = true;
      }
    }
    return false;
  }
  // 배속과 줄 간격은 달라도 앞으로 걷기의 모터 변화 순서는 같아야 한다.
  function forwardWalk(work) {
    const ref = parseMotion(MACROS['앞으로 걷기'], 25).filter(moves);
    return ref.length > 0 && work.some((_, i) => i + ref.length <= work.length &&
      ref.every((step, j) => step.d.every((v, k) => v === work[i + j].d[k])));
  }
  // 로고를 누른 뒤의 불빛부터 센다. 기본과 덤은 반복 횟수만 다르다.
  function rescue(steps, min) {
    const lightIdx = steps.findIndex(s => lit(s) ||
      (s.t === 'neoanim' && (s.animation.k === 'rainbow' || s.animation.c.some(Boolean))));
    if (lightIdx < 0) return false;
    let hasIcon = false, hasRepMove = false;
    for (const s of steps.slice(lightIdx + 1)) {
      if (face(s)) hasIcon = true;
      if (moves(s) && s.rep?.some(([, round, n]) => round === 1 && n >= min)) hasRepMove = true;
      if (hasIcon && hasRepMove) return true;
    }
    return false;
  }
  function proMission(m) {
    function judge(code, run, bonus) {
      const delay = Number($('pDelay')?.value) || 25;
      if (lintErrors(code, delay).length) return '입력창 아래에 나온 오류부터 고쳐요.';
      const steps = parseMotion(code, delay);
      const handler = steps.handlers?.find(h => h.input === 'logo');
      const wait = steps.some(s => s.t === 'wait' && s.input === 'logo');
      if (m.id === 'pro_rescue_all') {
        if (!(wait || handler)) return '로고 입력 줄이 없어요. «👂 입력»에서 다시 넣거나 «↺ 처음 코드»를 눌러요.';
        if (!run.logo) return '실행한 뒤 «👆 로고 눌러 보기»를 눌러요.';
        if (wait) steps.splice(0, steps.findIndex(s=>s.t==='wait' && s.input==='logo') + 1);
        else steps.splice(0,steps.length,...handler.steps);
      }
      if (!run.done && !(m.id === 'pro_rescue_all' && handler && !wait)) return '끝까지 실행해 봐요.';
      const d = Array(12).fill(0);
      for (const s of steps) {
        if (s.t === 'home') d.fill(0);
        if (s.t === 'work') s.d.forEach((v, i) => d[i] += v);
      }
      const work = steps.filter(moves), before = steps.slice(0, steps.findIndex(moves));
      const result = { code, steps, work, before, home: d.every(v => Math.abs(v) < 0.05) };
      return ok(m.pass(result) && (!bonus || m.extra(result)), m.retry);
    }
    return { ...m, check: (c, r) => judge(c, r, false), bonusCheck: (c, r) => judge(c, r, true) === null };
  }

  const PRO = [
    { name: '글자 코드 첫걸음', missions: [
      proMission({ id: 'pro_speed', title: '신속 출동!', learn: '빠르기', guide: 1,
        story: '여진이 났어요! 지하 대피소로 가려면 준비 운동을 빨리 끝내야 해요.',
        goal: '두 움직임 줄(Work)의 맨 끝 숫자(단계 수)를 1~5로 줄여요.',
        start: () => `// 앉았다가 일어나기 — 맨 끝 숫자가 클수록 천천히 움직여요
Work(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 20)
Work(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 20)`,
        hints: ["같은 각도를 더 적은 단계로 나누면 동작이 빨라져요. 두 Work 줄의 맨 끝을 비교해요.","각 줄의 13번째 숫자가 단계 수예요. 앞의 12개는 그대로 두고 두 줄 모두 1~5 중 하나를 골라요. 예를 들어 끝이 0, 20)이면 0, 4)로 바꿔요."],
        pass: ({ code, steps, work, home }) => {
          // 실행기가 0을 1로 올리기 전에 학생이 입력한 값을 확인한다.
          const rows = noBlockCmt(code).split('\n');
          return home && ordered(work, sitPose(1), sitPose(-1)) && steps.every(s => {
            if (s.t !== 'work') return true;
            const args = rows[s.ln]?.match(/Work\s*\(([^)]*)\)/)?.[1];
            return s.sp <= 5 && Number(args?.split(',')[12]) >= 1;
          });
        },
        retry: '두 Work 줄의 마지막 숫자를 각각 1~5로 바꾸고 처음 자세로 돌아와요.',
        bonus: "앉은 채 1초 쉬었다 일어나요.",
        bonusHints: ["어느 Work가 끝났을 때 로봇이 앉아 있을까요? 그다음 줄에 쉬기가 필요해요.","쉬기는 basic.pause(시간)으로 써요. 1초는 1000밀리초예요."],
        extra: ({ steps }) => ordered(steps, sitPose(1), rest(1000), sitPose(-1)) }),
      proMission({ id: 'pro_comment', title: '잠든 불빛 깨우기', learn: '메모', guide: 0,
        story: '입구가 캄캄해요. 손전등을 켜는 줄이 메모가 됐어요!',
        goal: '첫 동작 전에 불을 켜고 두 동작이 끝날 때까지 켜 둬요.',
        start: () => `// neo.color(0, 150, 255)
Work(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 8)
Work(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 8)`,
        hints: ["첫 동작 전에 neo.color가 있나요? // 뒤에 적은 명령은 실행되지 않아요.","첫 Work 위에 // neo.color가 보이면 앞의 //만 지워요. 줄이 없다면 neo.color(255, 0, 0)을 넣어요."],
        pass: ({ steps, before, work }) => work.length >= 2 && before.some(lit) && lit(before.findLast(s => s.t === 'led')) &&
          !steps.slice(before.length, steps.findLastIndex(moves)).some(s => s.t === 'led' && !lit(s)),
        retry: '첫 동작 전에 불을 켜고 두 동작이 끝날 때까지 켜 둬요.',
        bonus: "두 동작이 끝나면 노란불로 바꿔요.",
        bonusHints: ["처음 불빛을 켠 줄은 남겨 두고, 마지막 Work 아래에서 색을 한 번 더 정해요.","neo.color의 세 숫자는 빨강, 초록, 파랑 순서예요. 노랑은 (255, 220, 0)으로 만들어요."],
        extra: ({ steps }) => { const c = steps.slice(steps.findLastIndex(moves) + 1).findLast(s => s.t === 'led')?.c; return !!c && c[0] >= 230 && c[1] >= 190 && c[1] <= 255 && c[2] <= 60; } }),
      proMission({ id: 'pro_home', title: '다리 바로 세우기', learn: '복귀', guide: 6,
        story: '문턱을 살핀 로봇이 오른쪽 앞다리를 든 채 멈췄어요.',
        goal: '들었던 앞다리를 내려 처음 자세(«모든 모터 합계 0 👍»)로 맞춘 뒤 실행해요.',
        start: () => `// 오른쪽 앞다리를 들어 문턱을 살펴요
Work(0, 0, 0, 0, -60, 0, 0, 0, 0, 0, 0, 0, 10)
basic.pause(600)`,
        hints: ["다리를 든 Work에서 0이 아닌 숫자는 몇 번째인가요? 합계 표시에서도 모터를 찾을 수 있어요.","-60을 움직인 모터에 60을 더하면 0이 돼요. 마지막 줄에 복귀()를 쓰면 모든 다리가 기본 자세로 돌아와요."],
        pass: ({ work, home }) => home && work.some(s => s.d[4] <= -30),
        retry: '다리를 드는 줄은 남겨요. 끝에 복귀()를 쓰거나 «🛠 도구»에서 «보정 Work 추가»를 눌러요.',
        bonus: "이번엔 복귀() 대신 Work의 마지막 숫자(단계 수)를 15로 써서 앞다리를 천천히 내려요.",
        bonusHints: ["다리를 들 때 쓴 Work를 참고해 내려오는 줄을 만들어요. 복귀()를 썼다면 그 줄을 대신해요.","다섯째 값의 부호를 바꿔요. 예를 들어 -60이면 60이에요. 내려오는 Work의 마지막 숫자는 15로 정해요."],
        extra: ({ steps, work }) => !steps.some(s => s.t === 'home') && ordered(work, s=>s.d[4]<=-30, s=>s.d[4]>0 && s.sp===15) })
    ] },
    { name: '반복과 빛 신호', missions: [
      proMission({ id: 'pro_for', title: '비상 신호 4번 보내기', learn: '반복', guide: 4, art: 'repeat',
        story: '구조대가 볼 수 있게 앉았다 일어나며 신호를 보내요.',
        goal: '주머니에서 «앉았다 서기»를 4번 반복하게 묶어 «📥 넣기» 후 실행해요.',
        start: () => '',
        hints: ["먼저 코드 주머니에 «🔁 반복»을 넣어요. 반복할 동작은 초록색 테두리 안에 있어야 해요.","«자세»의 «앉았다 서기»를 «여기에 블록 놓기»로 끌어요. 4번으로 맞추고 «📥 넣기»를 누르면 반복문(for)이 생겨요."],
        pass: ({ steps, home }) => home && repeated(steps, 4, null, false, true),
        retry: '반복 안에 «앉았다 서기»를 넣고 횟수를 4번으로 맞춰요. (for 줄 숫자가 4인지 확인해요)',
        bonus: "신호를 6번 보내고 매번 일어선 뒤 0.3초 쉬어요.",
        bonusHints: ["for 줄의 < 뒤 숫자는 반복 횟수예요. 매번 쉬려면 쉬기 줄이 중괄호 안에 있어야 해요.","반복 횟수를 6으로 맞춰요. 반복 안에서 일어나는 Work 아래에 basic.pause(300)을 넣어요."],
        extra: ({ steps }) => repeated(steps, 6, 300, false, true) }),
      proMission({ id: 'pro_rgb', title: '구조 신호등 만들기', learn: '불빛 색', guide: 7,
        story: '빨강은 멈춤, 초록은 출발이에요. 대원들이 볼 수 있게 신호를 보내요.',
        goal: '빨간불을 켜고 0.3초 이상 쉰 뒤 초록불로 바꿔 실행해요.',
        start: () => `neo.brightness(80)
// 빨간불을 켜고 움직여요. 맨 끝에 쉬기와 초록(0, 255, 0)을 붙여요
neo.color(255, 0, 0)
Work(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 8)
Work(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 8)`,
        hints: ["빨간불을 켠 뒤 초록불로 바꾸기 전에 잠깐 기다려요.","맨 아래에 basic.pause(300)을 넣고, 다음 줄에 초록불 neo.color(0, 255, 0)을 써요."],
        pass: ({ steps }) => signal(steps),
        retry: '빨강 → 쉬기 → 초록 순서로 넣어요.',
        bonus: "빨간불 앞 밝기를 150으로 바꾸고, 빨강(0.3초) → 노랑(0.3초) → 초록 순서로 켜요.",
        bonusHints: ["neo.brightness는 전체 밝기를 정해요. 빨간불 뒤에 쉬고 초록불 바로 앞에 노란불과 쉬기를 넣어요.","빨간불 앞에 neo.brightness(150)이 필요해요. 초록불 줄을 복사해 위에 놓고 neo.color(255, 220, 0)으로 고친 뒤 그 아래에 basic.pause(300)을 넣어요."],
        extra: ({ steps }) => signal(steps,true) }),
    ] },
    { name: '주머니와 자세 담기', missions: [
      proMission({ id: 'pro_pouch', title: '주머니로 작전 합치기', learn: '이어 붙이기', guide: 9,
        story: '거미 표정과 불빛으로 길을 밝히며 대피소 문까지 걸어가요.',
        goal: '불빛과 거미 표정을 남기고 👝 코드 주머니에서 앞으로 걷기를 이어 붙여 실행해요.',
        start: () => `neo.color(255, 221, 0)
matrix.showIcon("spider")`,
        hints: ["불빛과 거미 표정이 먼저 나와야 해요. 그다음 동작은 «이동»의 «앞으로 걷기»예요.","걷기가 없다면 주머니에 담고 «📥 넣기»에서 «뒤에 붙이기»를 고르면 표정 아래로 이어져요."],
        pass: ({ before, work, home }) => home && forwardWalk(work) && lit(before.findLast(s=>s.t==='led') || {}) && before.findLast(s=>s.t==='matrix')?.key==='spider',
        retry: '불빛과 거미 표정 뒤에 «앞으로 걷기»를 다 넣고 처음 자세로 돌아와요.',
        bonus: "불빛과 표정을 0.5초 보여 준 뒤 출발해요.",
        bonusHints: ["표정은 matrix.showIcon에서 나오고 걷기는 첫 Work에서 시작해요. 그 사이에 쉬어야 해요.","첫 Work 바로 위에 basic.pause(시간)을 써요. 0.5초는 500밀리초예요."],
        extra: ({ before }) => before.some((s,i)=>rest(500)(s) && before.slice(0,i).some(lit) && before.slice(0,i).some(t=>t.key==='spider')) }),
      proMission({ id: 'pro_pose', title: '낮은 틈 통과하기', learn: '자세 담기', guide: 6, art: 'poselow',
        story: '다리를 옆으로 벌려 몸을 낮췄다가 다시 일어나요.',
        goal: '네 발끝을 바깥으로 끌어 몸을 낮추고, 자세와 기본 자세를 붙여 실행해요.',
        start: () => `// 놀란 표정이에요. 이 줄 아래의 코드는 그대로 둬요.
matrix.showIcon("surprised")`,
        hints: ["네 발끝을 하나씩 바깥으로 끌어요. 몸이 낮아졌을 때 «📸 자세 담기»를 눌러요.","이어서 «↺ 기본 자세 담기»를 누른 뒤 «📥 넣기»에서 «뒤에 붙이기»를 골라요."],
        pass: ({ code, steps, home }) => {
          // 자세 담기가 만든 모션 안의 실제 Work를 찾는다. 이전 걷기나 빈 카드만으로는 통과하지 않는다.
          const rows = noBlockCmt(code).split('\n');
          let inPose = false;
          const poseLines = new Set();
          rows.forEach((row, i) => {
            if (/^\s*\/\/\s*[▼▲]/.test(row)) inPose = /^\s*\/\/\s*▼\s*모션\s+\d+/.test(row);
            else if (inPose) poseLines.add(i);
          });
          // 이름을 바꾼 카드도 주머니에 저장된 자세와 각도가 일치하면 인정한다.
          const poses = window.missionPouch?.poses() || [];
          return home && ordered(steps, s => face(s) && s.key === 'surprised',
            s => moves(s) && (poseLines.has(s.ln) || poses.some(d => d.every((v,i) => v === s.d[i]))),
            s => s.t === 'home' || moves(s));
        },
        retry: '놀란 표정 뒤에 다리를 벌려 «📸 자세 담기» → «↺ 기본 자세 담기» → «📥 넣기»(뒤에 붙이기) 순서로 넣어요.',
        bonus: "낮춘 자세로 0.5초 멈춘 뒤 일어나요.",
        bonusHints: ["다리를 벌린 상태가 끝나는 줄을 찾아요. 기본 자세로 돌아가기 전에 멈춰야 해요.","복귀() 또는 돌아오는 Work 바로 위에 basic.pause(500)을 넣어요."],
        extra: ({ steps }) => ordered(steps, moves, rest(500), s => moves(s) || s.t === 'home') }),
      proMission({ id: 'pro_during', title: '경광등 켜고 구조 행진', learn: '동안', guide: 7,
        story: '사람들을 밖으로 안내해요. 움직이는 동안만 경광등을 깜빡여요.',
        goal: '깜빡임 시작(neo.play)과 끄기(neo.done) 사이에 움직임을 넣어 실행해요.',
        start: () => `// 아래 두 줄 사이에 동작이 있어야 움직이는 동안 불빛이 깜빡여요
neo.play("blink", 255, 221, 0, "동안")
neo.done("끄기")
for (let i = 0; i < 2; i++) {
    Work(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 8)
    Work(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 8)
}`,
        hints: ["neo.play에서 깜빡이기 시작하고 neo.done에서 꺼져요. 두 줄 사이에 움직임이 있나요?", "첫 동작 위에 neo.play를, 마지막 동작 아래에 neo.done을 둬요. 반복문이 있다면 닫는 중괄호 } 다음에 불을 꺼요."],
        pass: ({ steps }) => blinkDuring(steps),
        retry: '깜빡임 시작(neo.play)과 끄기(neo.done("끄기")) 사이에 동작을 넣어요.',
        bonus: "경광등을 켜고 반복문(for)으로 동작만 3번 이상 반복한 뒤 불을 꺼요.",
        bonusHints: ["불을 켜고 끄는 두 줄은 반복문 밖에 둬요. «앞으로 걷기»는 Work 여러 줄이 모여 동작 한 번이에요.", "동작 묶음 위에 for (let i = 0; i < 3; i++) { 를, 묶음 아래에 } 를 써요. 이미 for문이 있다면 반복 횟수만 3으로 바꿔요."],
        extra: ({ steps }) => blinkDuring(steps, true) })
    ] },
    { name: '수리와 마지막 출동', missions: [
      proMission({ id: 'pro_debug', title: '고장 난 구조 코드 고치기', learn: '오류 찾기', guide: 10,
        story: '여진으로 구조 코드 세 곳이 망가졌어요!',
        goal: '입력창 아래 오류를 고쳐요. 앉고 0.5초 쉬고 일어나기를 2번 반복해요.',
        start: () => `// 🐞 틀린 곳이 3군데 있어요 — 입력창 아래 점검 상자를 봐요!
matrix.showIcon("heart")
for (let i = 0; i < 2; i++) {
    Wrok(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 8)
    basic.pause(500
    Work(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 8)`,
        hints: ["입력창 아래 오류가 남아 있나요? 오류를 다 고쳤다면 반복 안의 동작 순서를 확인해요.","Wrok이 보이면 Work로 고쳐요. 0.5초 쉬기는 basic.pause(500)으로 써요. 반복문 끝에 닫는 }가 있는지도 확인해요."],
        pass: ({ steps, home }) => home && repeated(steps, 2, 500, true, true),
        retry: '반복 안에 앉기 → 0.5초 쉬기 → 일어나기 순서로 넣고 2번 반복해요.',
        bonus: "두 번 모두 일어난 뒤 마지막에 웃는 얼굴을 한 번 보여 줘요.",
        bonusHints: ["웃는 얼굴을 반복 안에 넣으면 매번 나와요. 반복이 끝나는 기호를 찾아요.","닫는 } 다음 줄에 표정 명령을 써요. 웃는 얼굴은 matrix.showIcon(\"smile\")이에요."],
        extra: ({ steps }) => steps.slice(steps.findLastIndex(moves) + 1).some(s => !s.rep && s.t === 'matrix' && s.key === 'smile') }),
      proMission({ id: 'pro_rescue_all', title: '지하 대피소 구조 완료!', learn: '모아 쓰기', guide: 4, art: 'rescue',
        story: '마지막 작전이에요! 로고로 신호를 보내 모두를 출구로 안내해요.',
        goal: '불빛 뒤에 표정과 2번 이상 반복을 붙여요. 실행 후 «👆 로고 눌러 보기»를 눌러요.',
        start: () => `// 1) 로고를 누를 때까지 기다려요 (실행 후 «👆 로고 눌러 보기» 클릭!)
pauseUntil(() => input.logoIsPressed())
// 2) 아래에 표정·반복·동작을 자유롭게 채워 구조 작전을 완성해요
neo.color(0, 204, 68)`,
        hints: ["로고 입력과 불빛 다음에 표정과 반복 동작이 필요해요. 주머니에 웃음 표정과 «🔁 반복»을 담아요.","«앉았다 서기»를 반복 안에 끌어 넣고 2번으로 맞춰요. «📥 넣기» → «뒤에 붙이기» → «▶ 실행» → «👆 로고 눌러 보기» 순서예요."],
        pass: ({ steps, home }) => home && rescue(steps, 2),
        retry: '불빛을 먼저 켜고 그 뒤에 표정과 두 번 이상 반복하는 동작을 넣어요. 마지막에는 처음 자세로 돌아와요.',
        bonus: "구조 동작을 3번 이상 반복해요.",
        bonusHints: ["로고를 여러 번 누를 필요는 없어요. 한 번 누른 뒤 동작이 몇 번 반복되는지 살펴봐요.","for 줄에서 < 뒤의 숫자를 3 이상으로 바꿔요. 다시 실행하고 로고를 눌러요."],
        extra: ({ steps }) => rescue(steps, 3) })
    ] }
  ];

  let pro = false, CH = BLOCKS, ALL;
  const numbered = chapters => chapters.flatMap((ch, ci) => ch.missions.map((m, mi) => Object.assign(m, { ch: ci, no: chapters.slice(0, ci).reduce((s, c) => s + c.missions.length, 0) + mi + 1 })));
  // 보낸 목록은 20개까지만 남아서 개수로는 새로 보낸 것을 모른다 → 누적 횟수로 센다
  const sentCount = () => { try { const total = Number(localStorage.getItem('robot_gallery_total')); if (total > 0) return total; return Object.values(JSON.parse(localStorage.getItem('robot_gallery_sent') || '{}')).flat().length; } catch (_) { return 0; } };
  let sent0 = sentCount(), shareDone0 = false;
  const GUIDE = {
    // tutorial.js 의 TOURS.code 순서: 0 주머니 · 1 움직임 · 2 불빛·표정 · 3 쉬기·반복·입력 · 4 내 블록 · 5 블록 고치기 · 7 실행
    wake: ['code',0], order: ['code',5], dup: ['code',5], rest: ['code',3], light: ['code',2],
    loop: ['code',3], during: ['code',2], clear: ['code',1], pose: ['poseCode',0],
    face: ['code',2], logo: ['code',3], sound: ['code',3], bug0: ['code',3],
    bug1: ['code',2], party: ['code',3], mine: ['code',4], share: ['gallery',4]
  };

  // 단추가 접혀 있으면 가까운 열기 단추부터 찾는다.
  const POUCH = ['#pouchMin', '#pouchDock'];
  const TOOLBOX = ['#pouchCategoryToggle', ...POUCH];
  const LIGHTS = ['#pouchShowColor', ...TOOLBOX];
  const ANIM_LIGHTS = ['#pouchColorSlot .pcAnimations > summary', ...LIGHTS];
  const REPEAT = ['#repeatTool', ...TOOLBOX];
  const WAIT = ['#pouchShowWait', ...TOOLBOX];
  const MATRIX = ['#pouchMatrixTool', ...TOOLBOX];
  const MATRIX_ICONS = '#pouchMatrixBox .matrixTabs > button[data-action="showIcon"]';
  const MATRIX_ANIM = '#pouchMatrixBox .matrixTabs > button[data-action="playPattern"]';
  const MATRIX_TILES = '#pouchMatrixBox .matrixTabs:has(> [data-action="showIcon"][aria-pressed="true"]) ~ .matrixTiles';
  const INPUT = ['#pouchInputTool', ...TOOLBOX];
  const RUN = ['#pRun', '#pRun2'];
  const MISSION_BLOCKS = '#pouchMotionCategories > button[data-block-category="미션"]';
  const MISSION_TILES = '#pouchBasicMotions > button[data-block-category="미션"]';
  const GLOW_MAP = {
    '입력창에 넣기': ['#pouchPut', ...POUCH],
    '📥 넣기': ['#pouchPut', ...POUCH],
    '기본 자세 담기': ['#pocketAddHome', ...POUCH],
    '«반복»': REPEAT,
    '▶ 실행': RUN,
    '순서를 바꾸고 실행': RUN,
    '반복 블록의 횟수': REPEAT,
    '■ 중지': ['#pStop', '#pStop2'],
    '↺ 처음 코드': ['#msnCard .acts button[title="이 미션의 시작 코드로 되돌려요"]'],
    '💡 불빛': LIGHTS,
    '불빛 색': LIGHTS,
    '불빛 블록': LIGHTS,
    '검은 점': LIGHTS,
    '불빛이 꺼지게': LIGHTS,
    '움직이는 불빛': ANIM_LIGHTS,
    '☀ 밝기': ['#pouchColorSlot button.pcBrightTile', ...ANIM_LIGHTS],
    '🔁 반복': REPEAT,
    '반복 블록으로': REPEAT,
    '반복 블록 안': REPEAT,
    '쉬기 블록': WAIT,
    '쉬기를 하나 더': WAIT,
    '쉬기도 넣어': WAIT,
    '✨ ○○ 하는 동안': ['#pouchColorSlot button[aria-label="✨ ○○ 하는 동안"]', ...ANIM_LIGHTS],
    '🙂 표정·LED': MATRIX,
    '표정 블록': MATRIX,
    'LED 패턴': ['#pouchMatrixBox .matrixTabs > button[data-action="showLeds"]', ...MATRIX],
    '웃음이나 하트': [MATRIX_TILES + ' > button:is(:first-child, :nth-child(4))', MATRIX_ICONS, ...MATRIX],
    '🙂 ○○ 하는 동안': ['#pouchMatrixBox button[aria-label="🙂 ○○ 하는 동안"]', MATRIX_ANIM, ...MATRIX],
    '미션 분류': [MISSION_BLOCKS, ...TOOLBOX],
    '🎯 미션': [MISSION_BLOCKS, ...TOOLBOX],
    '높은 곳 잔해물 치우기': [MISSION_TILES + ':nth-child(3)', MISSION_BLOCKS, ...TOOLBOX],
    '장애물 넘어가기': [MISSION_TILES + ':first-child', MISSION_BLOCKS, ...TOOLBOX],
    '장애물 연속 넘기': [MISSION_TILES + ':nth-child(2)', MISSION_BLOCKS, ...TOOLBOX],
    '📥 입력창에 넣기': ['#pouchPut', ...POUCH],
    '↺ 기본 자세 담기': ['#pocketAddHome', ...POUCH],
    '입력창에 한 줄 넣기': ['#bAppendWork'],
    '자세 담기': ['#pocketAddPose', ...POUCH],
    '👂 입력': INPUT,
    '로고를 누르면 이어서': ['#pouchInputBox button[aria-label="👆 로고를 누르면 이어서"]', ...INPUT],
    '큰 소리가 날 때마다': ['#pouchInputBox button[aria-label="👏 큰 소리가 날 때마다"]', ...INPUT],
    '👆 로고 눌러 보기': ['#inputLogo'],
    '로고 단추': ['#inputLogo'],
    '👏 큰 소리 내 보기': ['#inputSound'],
    '소리 단추': ['#inputSound'],
    '반복·불빛·표정': [REPEAT, LIGHTS, MATRIX],
    '내가 정한 임무': ['#stageLine', '#layoutSideToggle[aria-expanded="false"]'],
    '내 블록으로 저장': ['.codeClearMenu[aria-label="코드 주머니 메뉴"] > button:first-child:not(:disabled)'],
    '📤 자랑': ['#galSend'],
    '«자랑»': ['#galSend'],
    '자랑해 봐요': ['#galSend']
  };

  // ---------- 저장 ----------
  let KEY = 'robot_missions';
  const load = () => { try { return JSON.parse(WorkStorage.getItem(KEY) || '{}') || {}; } catch (_) { return {}; } };
  const save = o => { try { WorkStorage.setItem(KEY, JSON.stringify(Object.assign(load(), o))); } catch (_) {} };
  function savedHintCount(m) {
    const n = load().hintCounts?.[m.id];
    return Number.isInteger(n) ? Math.max(0, Math.min(n, m.hints.length)) : 0;
  }
  const doneSet = () => new Set(load().done || []);
  const bonusSet = () => new Set(load().bonus || []);
  // 점수: 미션 성공 10점 + 힌트 없이 풀면 5점 · 덤 과제 5점 (2026-12-11 선생님)
  // 뒤 미션일수록 조금씩 커진다: 1번 10점 → 15번 38점, 덤 과제는 그 절반 (2026-12-11 선생님)
  const PT = { nohint: 5 };
  // 미션 점수는 어려운 정도로만 (2026-12-11 선생님: 번호 따라 점점 커지는 건 취소) — 쉬움 10 · 보통 15 · 어려움 20, 덤 과제는 모두 5
  const LEVEL = { pro_for: 15, pro_rgb: 15, pro_pouch: 15, pro_pose: 15, pro_during: 20, pro_debug: 20, pro_rescue_all: 20, loop: 15, during: 15, logo: 15, clear: 15, pose: 15, bug0: 15, sound: 20, bug1: 20, party: 20, mine: 20 };
  const winPts = m => LEVEL[m.id] || 10, bonusPts = () => 5;
  const nohintSet = () => { const s = load(); return new Set(s.nohint || Object.keys(s.pts || {}).filter(id => s.pts[id] > 10)); };      // 예전 저장(pts)도 읽는다
  const earned = m => doneSet().has(m.id) ? winPts(m) + (nohintSet().has(m.id) ? PT.nohint : 0) : 0;
  const total = () => ALL.reduce((sum, m) => sum + earned(m) + (bonusSet().has(m.id) ? bonusPts(m) : 0), 0);

  // ---------- 화면 ----------
  const css = document.createElement('style');
  css.textContent = `
#msnBtn{white-space:nowrap}body:not([data-mode="code"]) #msnBtn,body:not([data-mode="code"]) #msnCard,body:not([data-mode="code"]) #msnScore{display:none!important}
#msnScore{position:absolute;z-index:22;top:10px;right:12px;padding:5px 12px;border-radius:16px;border:1px solid #806a2a;background:#2a2410e6;color:#ffe08a;font-weight:800;font-size:14px;transition:transform .2s,box-shadow .2s}
#msnScore[hidden]{display:none}
@keyframes msnLead{0%,100%{box-shadow:0 0 0 0 #ffd16600}50%{box-shadow:0 0 0 3px #ffd166,0 0 16px #ffd166cc}}
.msnLead{animation:msnLead 1.2s ease-in-out infinite!important;position:relative;z-index:2}
.msnGlow{outline:2px solid #ffd166!important;outline-offset:2px;box-shadow:0 0 0 3px #ffd16655,0 0 14px 4px #ffd166aa!important;animation:msnGlowPulse 1.2s ease-in-out infinite;position:relative;z-index:2}
@keyframes msnGlowPulse{50%{box-shadow:0 0 0 5px #ffd16633,0 0 22px 8px #ffd166cc;outline-offset:4px}}
@media (prefers-reduced-motion:reduce){.msnLead,.msnGlow{animation:none!important}}
@media (prefers-reduced-motion:reduce){.msnLead{box-shadow:0 0 0 3px #ffd166!important}}
#msnBoard{position:fixed;z-index:65;width:min(320px,calc(96vw / var(--z)));box-sizing:border-box;background:#17213a;border:1px solid #806a2a;border-radius:10px;padding:9px 11px;font-size:12.5px;color:#d7def0;box-shadow:0 10px 30px #000a}
#msnBoard h4{margin:0 0 2px;font-size:18px;color:#ffe08a}#msnBoard .sum{color:#a9b8d8;margin-bottom:6px}
#msnBoard .ch{display:grid;grid-template-columns:minmax(0,118px) 1fr 62px;align-items:center;gap:6px;margin:3px 0}#msnBoard .nm{text-align:left;color:#cfe0ff;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#msnBoard .bar{height:8px;border-radius:5px;background:#26324f;overflow:hidden}#msnBoard .bar i{display:block;height:100%;background:linear-gradient(90deg,#ffd166,#ffb347)}
#msnBoard .pt{font-variant-numeric:tabular-nums;text-align:right;font-size:11px;color:#ffe08a}#msnBoard .go{width:100%;margin-top:8px;padding:5px;font-size:12px}#msnBoard .tip{color:#96a5c9;font-size:11px;margin-top:6px}#msnScore.up{transform:scale(1.18);box-shadow:0 0 14px #ffd16699}
#msnReset{position:fixed;z-index:70;width:250px;background:#17213a;border:1px solid #a05050;border-radius:10px;padding:9px 10px;font-size:12.5px;color:#d7def0;box-shadow:0 10px 30px #000a}
#msnReset b{display:block;margin-bottom:4px;color:#ffb0b0}#msnReset .row{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}#msnReset .danger{background:#7a2626;border-color:#c05050;color:#fff}
#msnPick{position:fixed;z-index:60;width:min(320px,calc(92vw / var(--z)));max-height:min(calc(70vh / var(--z)),520px);overflow:auto;background:#17213a;border:1px solid #3b4d7a;border-radius:10px;padding:8px 10px;box-shadow:0 10px 30px #000a;font-size:13px}
#msnPick h4{margin:0 0 6px;font-size:13px;color:#cfe0ff}#msnPick .row{display:flex;align-items:center;gap:6px;margin:5px 0}
#msnPick .row b{flex:none;width:92px;color:#9fb3da;font-weight:600;font-size:12px}#msnPick .chips{display:flex;flex-wrap:wrap;gap:4px}
#msnPick .chips button{min-width:30px;padding:3px 7px;border-radius:14px;font-size:12px}#msnPick .chips button.done{background:#1f5a3a;border-color:#3fbf7a}
#msnPick .chips button.cur{outline:2px solid #ffd166}#msnPick .tip{color:#8fa0c4;font-size:11.5px;margin-top:6px}
#msnCard{position:absolute;z-index:30;top:56px;left:50%;transform:translateX(-50%);width:min(380px,calc(100% - 24px));background:#17213aee;border:1px solid #4a63a0;border-radius:10px;padding:8px 10px;font-size:13px;box-shadow:0 6px 18px #0008}
#msnCard.win{border-color:#3fbf7a;background:#173528ee}#msnCard.win.bonus{border-color:#7dffb0;background:#0d5a2cf2;box-shadow:0 0 0 2px #3fbf7a66,0 6px 18px #0008}#msnCard .top{display:flex;align-items:center;gap:6px}#msnCard .top b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#msnCard .top button{padding:1px 7px}#msnCard .story{color:#a9b8d8;margin:4px 0 2px;font-size:12px}#msnCard .story.who{display:flex;gap:7px;align-items:flex-start}#msnCard .story .pxFace{width:36px;height:36px;border-width:1px}#missionHand,#missionRing{position:fixed;pointer-events:none;z-index:99998}
#missionHand{font:30px/1 sans-serif;filter:drop-shadow(0 2px 3px #111)}
@media(prefers-reduced-motion:no-preference){#missionHand{transition:left .45s ease,top .45s ease}}
#missionRing{outline:3px solid #ffda64;outline-offset:2px;border-radius:5px;background:#ffd85220;box-shadow:0 0 14px #ffbb38}
.walkHintTarget{outline:3px solid #ffda64!important;outline-offset:1px;box-shadow:0 0 12px #ffbb38!important}
#msnCard .goal{font-weight:700;color:#fff}
#msnCard .goal{white-space:pre-line}#msnCard .art{margin-top:6px}#msnCard .why,#msnCard .hint{margin-top:5px;font-size:12px}#msnCard .why{color:#ffd27a}#msnCard .hint{color:#bfe3ff}#msnCard .acts{display:flex;gap:5px;margin-top:6px;flex-wrap:wrap}
#msnBtn.on{background:#4f9cff;color:#071427}#msnCard .acts{gap:4px}#msnCard .acts button{padding:3px 6px;font-size:11.5px;white-space:nowrap;flex:none}#msnCard .acts .list{margin-left:auto}#msnCard.fold .body{display:none}#msnCard .learn{font-size:11px;color:#9fd4ff;border:1px solid #3d5d8f;border-radius:9px;padding:0 6px;flex:none}`;
  document.head.append(css);

  const btn = document.createElement('button');
  btn.id = 'msnBtn'; btn.type = 'button'; btn.textContent = '🎯 미션';
  btn.title = '스피봇 구조 이야기를 따라 미션을 풀며 코딩을 익혀요. 아무 미션이나 골라 시작할 수 있어요.';
  bar.insertBefore(btn, $('bTabTour').nextSibling);

  let baseH = 0, undoCode = null, pick = null, card = null, cur = null, hintAt = 0, run = { done: false, logo: false, sound: false }, lastWhy = '';
  let glowText = '', glowing = new Map();
  const dismissedGlow = new Set();

  function refreshGlow() {
    const want = new Map();
    if (card && document.body.dataset.mode === 'code' && !card.classList.contains('fold')) {
      for (const [name, targets] of Object.entries(GLOW_MAP)) {
        if (!glowText.includes(name)) continue;
        const paths = Array.isArray(targets[0]) ? targets : [targets];
        for (const selectors of paths) {
          if (dismissedGlow.has(selectors[0])) continue;
          for (const selector of selectors) {
            const buttons = [...document.querySelectorAll(selector)].filter(button =>
              button.offsetParent !== null && !button.matches('details:not([open]) *:not(summary)') &&
              (name !== '내 블록으로 저장' || button.textContent.includes(name)));
            if (!buttons.length) continue;
            if (!dismissedGlow.has(selector)) {
              for (const button of buttons) {
                if (!want.has(button)) want.set(button, new Set());
                want.get(button).add(selector);
              }
            }
            break;
          }
        }
      }
    }
    for (const button of glowing.keys()) {
      if (!want.has(button)) button.classList.remove('msnGlow');
    }
    for (const button of want.keys()) {
      if (!glowing.has(button)) {
        button.classList.remove('msnLead');
        button.classList.add('msnGlow');
      }
    }
    glowing = want;
  }

  document.addEventListener('click', e => {
    if (!cur) return;
    const button = e.target.closest?.('button, summary');
    const selectors = glowing.get(button);
    if (selectors) {
      for (const selector of selectors) dismissedGlow.add(selector);
      button.classList.remove('msnGlow', 'msnLead');
      glowing.delete(button);
    }
    // 단추가 먼저 새로 그려지거나 접힌 메뉴가 열린 뒤 다시 찾는다.
    requestAnimationFrame(refreshGlow);
  }, true);
  document.addEventListener('contextmenu', () => { if (cur) requestAnimationFrame(refreshGlow); }, true);

  function closePick() { pick?.remove(); pick = null; document.removeEventListener('pointerdown', outside, true); }
  let anchor = btn;
  function outside(e) { if (pick && !pick.contains(e.target) && !anchor.contains(e.target)) closePick(); }
  function saveBeforeLeaving() {
    if (!cur) return true;
    if (!keep(cur.id, document.body.dataset.mode === 'show' ? CODEDRAFT.v : ta.value)) {
      toast?.('저장 공간이 부족해 미션을 닫지 않았어요.'); return false;
    }
    return switchBag('_free');
  }
  function closeMission() {
    if (!saveBeforeLeaving()) return;
    cur = null; undoCode = null; keep('_active', null); draw();
    const free = codes()._free;
    if (typeof free === 'string' && free !== ta.value) { setCode(free); toast?.('미션 전에 쓰던 코드로 돌아왔어요'); }
  }
  btn.onclick = () => {
    closePick();
    closeBoard();
    if (cur) return closeMission();
    window.RobotMissions.next();
  };
  function openPick(from) {
    if (pick) { const same = anchor === from; closePick(); if (same) return; }
    anchor = from;
    const done = doneSet();
    pick = document.createElement('div'); pick.id = 'msnPick'; pick.setAttribute('role', 'dialog'); pick.setAttribute('aria-label', '미션 고르기');
    const bon = bonusSet();
    pick.innerHTML = '<h4>🕷 ' + (pro ? '지하 대피소 구조대' : '스피봇 구조대') + ' · ' + done.size + ' / ' + ALL.length + ' 완료 · ⭐ ' + total() + '점</h4>';
    CH.forEach((ch, ci) => {
      const row = document.createElement('div'); row.className = 'row';
      row.innerHTML = '<b>' + (ci + 1) + '. ' + ch.name + '</b>';
      const chips = document.createElement('div'); chips.className = 'chips';
      ch.missions.forEach(m => {
        const b = document.createElement('button'); b.type = 'button';
        b.textContent = (bon.has(m.id) ? '★' : done.has(m.id) ? '✓' : m.no); b.className = (done.has(m.id) ? 'done' : '') + (cur === m ? ' cur' : '');
        b.title = m.no + '. ' + m.title + ' — ' + m.learn + ' · ⭐ ' + winPts(m) + '점 (덤 +' + bonusPts(m) + ')' + (bon.has(m.id) ? ' (덤 과제까지 완료)' : done.has(m.id) ? ' (완료)' : '');
        b.onclick = () => { closePick(); start(m); };
        chips.append(b);
      });
      row.append(chips); pick.append(row);
    });
    const tip = document.createElement('div'); tip.className = 'tip'; tip.textContent = '번호에 마우스를 올리면 무엇을 배우는지 보여요. 순서대로 안 해도 돼요.';
    pick.append(tip);
    document.body.append(pick);
    const r = from.getBoundingClientRect();
    pick.style.left = Math.max(6, Math.min(innerWidth - pick.offsetWidth - 6, r.left)) + 'px';
    pick.style.top = Math.max(6, Math.min(innerHeight - pick.offsetHeight - 6, r.bottom + 6)) + 'px';
    setTimeout(() => document.addEventListener('pointerdown', outside, true));
  }

  function setCode(code) {
    ta.value = code; ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // 미션마다 하던 코드를 이 컴퓨터에 기억한다 — 미션을 옮겨 다녀도 «저장하세요» 확인창 없이 잃지 않게 (2026-12-11 선생님)
  // '_free' = 미션을 열기 전에 쓰던 내 코드. 미션 카드를 ✕ 로 닫으면 돌아온다
  let CKEY = 'robot_mission_code';
  const codes = (storage = WorkStorage) => { try { return JSON.parse(storage.getItem(CKEY) || '{}') || {}; } catch (_) { return {}; } };
  const keep = (id, value) => { try { const c = codes(); c[id] = value; WorkStorage.setItem(CKEY, JSON.stringify(c)); return true; } catch (_) { return false; } };
  try {
    if (!localStorage.getItem('robot_missions_migrated')) {
      const previous = localStorage.getItem(KEY);
      if (previous && !WorkStorage.getItem(KEY)) WorkStorage.setItem(KEY, previous);
      localStorage.setItem('robot_missions_migrated', '1');
    }
    const migrated = 'robot_mission_code_migrated';
    if (!localStorage.getItem(migrated)) {
      const previous = { ...codes(localStorage), ...codes() }, active = load().cur;
      if (active && !Object.hasOwn(previous, '_active')) previous._active = active;
      if (Object.keys(previous).length) WorkStorage.setItem(CKEY, JSON.stringify(previous));
      localStorage.setItem(migrated, '1');
    }
  } catch (_) {}
  // 현재 카드만 robot_pouch에 두고, 다른 작업의 카드는 미션 초안과 함께 보관한다.
  function switchBag(next) {
    if (!pro || !window.missionPouch) return true;
    const from = cur?.id || '_free';
    if (from === next) return true;
    const data = codes(), pockets = data._pockets || {};
    const incoming = pockets[next] || [];
    pockets[from] = window.missionPouch.snapshot();
    delete pockets[next];
    try { WorkStorage.setItem(CKEY, JSON.stringify({...data, _pockets:pockets})); }
    catch (_) { toast('저장 공간이 부족해 주머니를 바꾸지 못했어요.'); return false; }
    window.missionPouch.restore(incoming);
    return true;
  }
  const stash = () => keep(cur?.id || '_free', ta.value);
  function start(m) {
    if (m === cur) return;
    // 쓰던 코드를 못 맡기면 미션 코드로 덮어쓰지 않는다
    if (!stash()) { toast?.('저장 공간이 부족해서 미션을 열지 않았어요. 맨 위 «💾 저장»으로 파일을 만든 뒤 다시 해 주세요.'); return; }
    if (!switchBag(m.id)) return;
    const from = cur ? '' : '_free', free = ta.value;
    const saved = codes()[m.id], initial = m.start ? m.start() : null;
    const resume = typeof saved === 'string' && (!m.start || saved.trim());
    cur = m; dismissedGlow.clear(); hintAt = savedHintCount(m); lastWhy = ''; undoCode = null; run = { done: false, logo: false, sound: false }; sent0 = sentCount(); shareDone0 = doneSet().has('share');
    if (resume || initial !== null) setCode(resume ? saved : initial);
    if (m.start && resume && saved !== initial) toast?.('지난번에 하던 코드로 이어서 해요 (↺ 처음 코드로 새로 시작)');
    if (from === '_free' && free.trim() && free !== ta.value) toast?.('쓰던 코드는 따로 보관했어요. «🎯 미션 닫기»를 누르면 돌아와요');
    keep('_active', m.id);
    draw();
  }
  const blockBonusHints = {
  "wake": [
    "다른 인사도 «표현»에 있어요.",
    "«손인사 2»가 실행되도록 놓고 끝까지 확인해요."
  ],
  "order": [
    "인사는 먼저, 앉기는 마지막이에요.",
    "«앉았다 서기»를 «앞으로 걷기» 아래로 끌어요."
  ],
  "dup": [
    "블록 오른쪽 숫자 칸을 바꾸면 빠르기가 달라져요.",
    "복제한 «앞으로 걷기» 오른쪽 숫자 칸(1)을 0.5로 바꾸고 실행해요."
  ],
  "rest": [
    "길게 멈추는 곳 외에 잠깐 쉴 곳을 정해요.",
    "2초 이상 쉬는 블록은 남기고 새 «쉬기»의 시간을 0.5초로 맞춰요."
  ],
  "light": [
    "같은 색도 밝기를 바꾸면 다르게 보여요.",
    "«💡 불빛»에서 «✨ 움직이는 불빛»을 펴고 «☀ 밝기»를 색 앞에 놓아요."
  ],
  "loop": [
    "걸을 때마다 쉬려면 쉬기도 반복해야 해요.",
    "«쉬기»를 반복 테두리 안의 걷기 바로 아래에 놓아요."
  ],
  "during": [
    "불빛과 표정은 따로 움직일 수 있어요.",
    "«표정·LED»의 애니메이션에서 «하는 동안»을 골라 안에 걷기를 넣어요. 불빛을 켜며 걷는 동작도 남겨요."
  ],
  "clear": [
    "장애물을 여러 번 넘는 동작을 찾아요.",
    "«구조 동작»에서 «장애물 연속 넘기»를 골라 잔해 치우기 뒤에 놓아요."
  ],
  "pose": [
    "첫 자세와 두 번째 자세를 다르게 만들어요.",
    "첫 자세를 남기고 다리를 더 움직인 뒤 «자세 담기»를 다시 눌러요."
  ],
  "face": [
    "이번에는 준비된 얼굴 대신 점을 직접 켜요.",
    "«표정·LED»에서 «LED 패턴»을 열고 칸을 눌러 그림을 만들어요. 손인사는 남겨요."
  ],
  "logo": [
    "출발과 도착에서 각각 기다려요.",
    "걷기 뒤에도 «로고를 누르면 이어서»를 넣어요. 실행하고 기다릴 때마다 로고를 눌러요."
  ],
  "sound": [
    "소리가 날 때 인사와 표정이 함께 나와야 해요.",
    "«큰 소리가 날 때마다» 안에 손인사와 표정을 나란히 놓고 소리로 확인해요."
  ],
  "bug0": [
    "걷기 블록을 복사하지 않고 횟수만 바꿔요.",
    "반복 횟수를 2 이상으로 바꾸고 걷기가 그 안에 있는지 봐요."
  ],
  "bug1": [
    "걷는 중에는 불을 켜 두고 도착할 때 꺼요.",
    "검은 점이 있는 «불빛»을 «앞으로 걷기» 아래에 놓아요."
  ],
  "party": [
    "춤 사이에 쉬는 박자를 만들어요.",
    "반복 횟수를 3 이상으로 하고 그 안에 동작과 쉬기를 함께 넣어요."
  ],
  "mine": [
    "어떤 신호로 임무를 시작할지 정해요.",
    "«입력»에서 로고를 기다리거나 큰 소리에 반응하는 블록을 골라요. 실행 후 신호를 보내요."
  ],
  "share": [
    "두 번째 작품에서 달라진 부분을 확인해요.",
    "새 작품을 실행해 본 뒤 반 링크가 있을 때만 «📤 자랑»에서 직접 보내요."
  ]
};
  // 시범은 실제 컨트롤을 따라가되 작업 변경이나 실행·제출은 학생이 한다.
  const routes = {
    wake:['#pRun'],order:[':손인사',':앉았다 서기'],rest:['.clipWaitField input'],
    light:['#pouchShowColor','#pouchColorSlot .pcSwatch',':앞으로 걷기'],loop:['#repeatTool',':앞으로 걷기'],
    during:['#pouchShowColor','#pouchColorSlot .pcAnimations summary','?하는 동안',':앞으로 걷기'],clear:['@미션','?장애물 넘어가기'],
    pose:['foot','#pocketAddPose'],face:['#pouchMatrixTool','?웃음',':손인사'],
    logo:['#pouchInputTool','?로고를 누르면',':앞으로 걷기'],
    sound:['#pouchInputTool','?큰 소리가 날 때마다',':손인사'],
    bug0:['.repeatCountField input'],bug1:[':끄기',':앞으로 걷기'],
    party:['#repeatTool','#pouchShowColor','#pouchMatrixTool'],mine:['@자세','#pouchShowColor'],
    share:['#galSend'],pro_pose:['foot','#pocketAddPose','#pocketAddHome','#pouchPut'],
    pro_for:['#repeatTool','@자세','?앉았다 서기','.pocketGap','#pouchPut'],pro_rescue_all:['#pouchMatrixTool','?웃음','#repeatTool','@자세','?앉았다 서기','#pouchPut','#pRun']
  };
  const extraRoutes = {
    wake:['@표현','?손인사 2'],order:[':앉았다 서기',':앞으로 걷기'],rest:['#pouchShowWait',':쉬기'],
    light:['#pouchShowColor','#pouchColorSlot .pcAnimations summary','?밝기'],loop:['#pouchShowWait',':반복'],during:['#pouchMatrixTool','?애니메이션'],
    clear:['@미션','?장애물 연속 넘기'],face:['#pouchMatrixTool','?LED 패턴'],logo:['#pouchInputTool','?로고를 누르면'],
    sound:['#pouchMatrixTool',':큰 소리'],party:[':반복','#pouchShowWait'],mine:['#pouchInputTool']
  };
  // 정답을 쓰지 않고 학생이 작성한 줄에서 바꿀 부분을 찾는다.
  // 처음 코드의 필수 동작을 지웠다면 없는 줄 대신 다시 찾을 곳을 짚는다.
  function missingPart(id, code) {
    const src=bare(noBlockCmt(code));
    const need=(label, path, help)=>({label,path,help});
    if (['order','rest','light','loop','during','pose','logo','bug0','bug1'].includes(id) &&
        !heads(code).includes('앞으로 걷기'))
      return need('앞으로 걷기',['@이동','?앞으로 걷기'],'«이동»에서 «앞으로 걷기»를 찾아요.');
    if (['order','wake','sound','face'].includes(id) && !heads(code).some(n=>n.startsWith('손인사')))
      return need('손인사',['@표현','?손인사'],'«표현»에서 손인사를 골라요.');
    if (id==='rest' && !heads(code).includes('왼쪽 돌기'))
      return need('왼쪽 돌기',['@이동','?왼쪽 돌기'],'«이동»에서 «왼쪽 돌기»를 찾아 쉬기 뒤에 놓아요.');
    if (id==='clear' && !heads(code).includes('높은 곳 잔해물 치우기'))
      return need('잔해 치우기',['@미션','?높은 곳 잔해물 치우기'],'«🚨 구조 동작»의 «높은 곳 잔해물 치우기»를 «장애물 넘어가기» 앞에 둬요.');
    if (id==='pro_pouch' && !/matrix\.showIcon\s*\(\s*"spider"/.test(src))
      return need('거미 표정',['#pouchMatrixTool','?거미'],'«🙂 표정·LED»에서 거미를 골라 걷기 전에 보여 줘요.');
    if (id==='pro_pose' && !/matrix\.showIcon\s*\(\s*"surprised"/.test(src))
      return need('놀란 표정',['#pouchMatrixTool','?놀람'],'주머니의 «🙂 표정·LED»에서 «놀람»을 골라 자세 코드 위에 넣어요.');
    if (id==='pro_rescue_all' && !/logoIsPressed|onLogoEvent/.test(src))
      return need('로고 입력',['#pouchInputTool','?로고를 누르면'],'«👂 입력»에서 «👆 로고를 누르면 이어서»를 찾아 불빛 앞에 놓아요.');
    if (['pro_rgb','pro_pouch','pro_rescue_all'].includes(id) && !/(?:strip\.showColor|neo\.color)|neo\.play/.test(src))
      return need('불빛',['#pouchShowColor'],'«💡 불빛»에서 색을 골라요. 빨간불은 neo.color(255, 0, 0)이에요.');
    if (id==='pro_during' && !/neo\.play/.test(src))
      return need('경광등',['#pouchShowColor','?하는 동안'],'«💡 불빛»에서 «✨ 움직이는 불빛»을 펴 «✨ ○○ 하는 동안»을 골라 그 안에 움직임을 넣어요.');
    if (id==='pro_during' && !/neo\.done/.test(src))
      return need('경광등 끄기',['#pText'],'마지막 동작 뒤에 neo.done("끄기")를 써요. 반복문이 있다면 } 아래예요.');
    if (id==='pro_home' && !/^\s*Work\s*\(/m.test(src))
      return need('앞다리 들기',['#pText'],'Work의 다섯째 값에 -60을 넣어 앞다리를 들어요. 원래 예시는 «↺ 처음 코드»에서 볼 수 있어요.');
    if (['pro_speed','pro_debug'].includes(id) && !/^\s*(Work|Wrok)\s*\(/m.test(src))
      return need('앉았다 서기',['@자세','?앉았다 서기'],'«자세»에서 «앉았다 서기»를 담고 «📥 넣기»를 누르면 두 Work 줄이 생겨요.');
  }
  function codeDemo(id, bonus, code) {
    const rows = [];
    let start = 0;
    for (const raw of noBlockCmt(code).split('\n')) {
      rows.push({ raw, line: bare(raw), start });
      start += raw.length + 1;
    }
    const path = [];
    const work = /^\s*Work\s*\(/, loop = /^\s*for\s*\(.*?<\s*(\d+)/;
    const works = rows.filter(r => work.test(r.line));
    function point(row, re, comment=false) {
      if (!row) return;
      const match = re.exec(comment ? row.raw : row.line);
      if (!match) return;
      const part = match[1] || match[0].trim();
      const from = row.start + match.index + match[0].lastIndexOf(part);
      if (part) path.push({from, to:from+part.length});
    }
    const first = (re, list=rows) => point(list.find(r=>re.test(r.line)), re);
    const color = /^\s*(?:strip\.showColor|neo\.color)/, face = /^\s*matrix\.showIcon/;
    switch (id) {
      case 'pro_speed':
        for (const row of works.slice(0,2)) point(row,bonus?work:/,\s*(-?\d+)\s*\)/);
        break;
      case 'pro_comment':
        if (!bonus) point(rows.find(r=>/^\s*\/\/\s*(?:strip\.showColor|neo\.color)/.test(r.raw)),/^\s*(\/\/)/,true);
        if (!path.length) first(color);
        point(bonus?works.at(-1):works[0],work);
        break;
      case 'pro_home':
        for (const r of works) point(r,/Work\s*\((?:[^,]*,){4}\s*(-?[1-9]\d*)/);
        first(/^\s*복귀/);
        break;
      case 'pro_for': case 'pro_rescue_all':
        if (!bonus) break;
        first(loop,id==='pro_for'?rows:rows.slice(Math.max(0,rows.findIndex(r=>color.test(r.line)))));
        if (id==='pro_for') point(works.at(-1),work);
        if (!path.length) path.push('#repeatTool');
        break;
      case 'pro_rgb':
        if (bonus) first(/(?:setBrightness|brightness)\s*\(\s*(\d+)/);
        first(color);
        first(/basic\.pause/);
        first(/(?:rgb|color)\s*\(\s*0\s*,\s*255/);
        break;
      case 'pro_pouch': first(color); first(face); first(work); break;
      case 'pro_pose':
        if (bonus) { first(work); point(works.at(-1),work); first(/^\s*복귀/); }
        break;
      case 'pro_during': {
        const a=rows.findIndex(r=>/^\s*neo\.play/.test(r.line));
        const b=rows.findIndex((r,i)=>i>a && /^\s*neo\.done/.test(r.line));
        first(/^\s*neo\.play/);
        const inside=rows.slice(a+1,b<0?rows.length:b);
        if (bonus && inside.some(r=>loop.test(r.line))) first(loop,inside);
        else { first(work); point(works.at(-1),work); }
        point(rows[b],/neo\.done/);
        break;
      }
      case 'pro_debug':
        if (!bonus) {
          first(/^\s*Wrok/);
          first(/basic\.pause\s*\(\s*\d+\s*$/);
          if (!rows.some(r=>/^\s*}/.test(r.line))) first(/for .*?(\{)/);
        }
        if (!path.length) { first(loop); first(/basic\.pause/); first(/^\s*}/); }
        break;
    }
    return path.filter((t,i)=>typeof t==='string'||path.findIndex(u=>u.from===t.from)===i);
  }
  const blockSources = {
    '손인사':['@표현','?손인사'], '앉았다 서기':['@자세','?앉았다 서기'],
    '앞으로 걷기':['@이동','?앞으로 걷기'], '쉬기':['#pouchShowWait'],
    '반복':['#repeatTool'], '끄기':['#pouchShowColor'], '큰 소리':['#pouchInputTool','?큰 소리']
  };
  function tokenBox(token){
    const pre=$('pHl'), walker=document.createTreeWalker(pre,NodeFilter.SHOW_TEXT);
    const r=document.createRange();
    let n=0,node;
    while((node=walker.nextNode())){
      const end=n+node.length;
      if(n<=token.from && token.from<end)r.setStart(node,token.from-n);
      if(n<token.to && token.to<=end){
        r.setEnd(node,token.to-n);
        const a=r.getBoundingClientRect(), b=pre.getBoundingClientRect();
        ta.scrollTop+=a.top-b.top-b.height/2;
        ta.scrollLeft+=a.left-b.left-b.width/2;
        ta.scrollIntoView({block:'nearest'});
        pre.scrollTop=ta.scrollTop; pre.scrollLeft=ta.scrollLeft;
        return r.getBoundingClientRect();
      }
      n=end;
    }
  }
  function footBox(){
    const canvas=$('cv').getBoundingClientRect();
    for(const tag of Object.keys(JAXES)){
      const frame=jointFrame(JAXES[tag].m[2]);
      const p=frame && legTip(tag,frame.p)?.project(camera);
      if(!p || Math.abs(p.x)>1 || Math.abs(p.y)>1)continue;
      const x=canvas.left+(1+p.x)*canvas.width/2, y=canvas.top+(1-p.y)*canvas.height/2;
      if(document.elementFromPoint(x,y)===$('cv'))return {left:x-15,top:y-15,width:30,height:30};
    }
  }
  let stopDemo=()=>{};
  async function demonstrate(bonus){
    stopDemo();
    if(!bonus && cur.id==='pro_pouch' && !missingPart(cur.id,ta.value) && !/^\s*Work\s*\(/m.test(bare(ta.value)) && /matrix\.showIcon/.test(bare(ta.value)) && /(?:strip\.showColor|neo\.color)/.test(bare(ta.value)))return demonstrateWalk();
    const mission=cur, source=card.querySelector('[data-action="demo"]'), before=ta.value;
    let path=cur.id==='share' && !window.hasClassGallery?.() ? ['#msnCard [data-action=finish]'] : missingPart(cur.id,before)?.path || (pro ? codeDemo(cur.id,bonus,before) : []);
    if (!path.length) path=bonus && extraRoutes[cur.id] || routes[cur.id] || [];
    if (!path.length) path=['#pText'];
    const findCard=name=>name==='끄기' ? [...document.querySelectorAll('.codeBlockFace')].find(e=>e.getClientRects().length && e.querySelector('.codeBlockBadge')?.style.getPropertyValue('--block-light')==='#000000') : [...document.querySelectorAll('.codeBlockFace,.pcClipFace')].find(b=>
      b.getClientRects().length && [b.innerText,b.title,b.getAttribute('aria-label')].some(t=>t?.includes(name)));
    path=path.flatMap(x=>typeof x==='string' && x.startsWith(':') && !findCard(x.slice(1))
      ? blockSources[x.slice(1)] || [x] : [x]);
    const ctrl=new AbortController(), hand=document.createElement('span'), ring=document.createElement('span');
    hand.id='missionHand';hand.textContent='👆';ring.id='missionRing';
    for(const el of [hand,ring])el.setAttribute('aria-hidden','true');
    ring.hidden=true;
    let restore;
    const stop=event=>{ctrl.abort();hand.remove();ring.remove();if(event?.type!=='pointerdown')restore?.();restore=null;};
    stopDemo=stop;
    for(const type of ['keydown','pointerdown','wheel','input','resize'])window.addEventListener(type,stop,{capture:true,signal:ctrl.signal});
    const live=()=>!ctrl.signal.aborted && mission===cur && source?.isConnected && document.body.dataset.mode==='code' && before===ta.value;
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    const move=r=>{
      hand.style.left=Math.max(6,Math.min(innerWidth-35,r.left+r.width/2-12))+'px';
      hand.style.top=Math.min(innerHeight-35,r.top+r.height*.65)+'px';
    };
    try{
      if(path.some(x=>typeof x==='string' && /^(@|#pouch|#pocket|#repeatTool|foot)/.test(x))){
        restore=window.missionPouch?.previewTools?.();
      }
      document.body.append(ring,hand);move(source.getBoundingClientRect());await sleep(180);
      for(const item of path){
        if(!live())return;
        ring.hidden=true;
        let rect, el;
        if(typeof item==='object')rect=tokenBox(item);
        else if(item==='foot')rect=footBox();
        else{
          if(item.startsWith(':') || item.startsWith('?')){
            if(item[0]===':') el=findCard(item.slice(1));
            else el=[...document.querySelectorAll('#pouchOptions button')].find(b=>b.getClientRects().length &&
              (b.innerText+' '+b.title+' '+b.getAttribute('aria-label')).includes(item.slice(1)));
          } else el=item.startsWith('@')?document.querySelector('#pouchMotionCategories [data-block-category="'+item.slice(1)+'"]'):document.querySelector(item);
          if(!el?.getClientRects().length)continue;
          el.scrollIntoView({block:'nearest',inline:'nearest'});
          await sleep(120);if(!live())return;
          rect=el.getBoundingClientRect();
        }
        if(!rect?.width)continue;
        move(rect);await sleep(490);if(!live())return;
        Object.assign(ring.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
        ring.hidden=false;
        await sleep(740);if(!live())return;
        if(el?.matches('.pcAnimations summary') && !el.parentElement.open){ el.click();await sleep(230); }
        if(el && (item.startsWith('@') || ['#pouchShowColor','#pouchMatrixTool','#pouchInputTool'].includes(item))
            && el.getAttribute('aria-expanded')!=='true'){
          el.click();await sleep(230);
        }
      }
    } finally{stop();}
  }
  function demonstrateWalk(){
    const mission=cur, source=card.querySelector('[data-action="demo"]');
    if(source)window.missionPouch?.walkHint(source,()=>cur===mission && pro && source.isConnected && !card.classList.contains('fold'));
  }
  let hintRefresh;
  ta.addEventListener('input',()=>{
    clearTimeout(hintRefresh);
    if (!cur || !card?.querySelector('.hint')) return;
    hintRefresh=setTimeout(()=>{
      if (!cur || !card?.querySelector('.hint') || ta.readOnly) return;
      const label=missingPart(cur.id,ta.value)?.label || '';
      if (label!==card.dataset.missingPart) draw();
    },250);
  });
  const paintBtn = () => { btn.textContent = cur ? '🎯 미션 닫기' : '🎯 미션 (' + ALL.filter(m => doneSet().has(m.id)).length + '/' + ALL.length + ')'; btn.classList.toggle('on', !!cur); };      // 다른 탭의 미션 단추와 같게
  function draw(win) {
    paintBtn();
    stopDemo();
    if (!cur) { card?.remove(); card = null; glowText = ''; refreshGlow(); return; }
    if (!card) { card = document.createElement('div'); card.id = 'msnCard'; card.setAttribute('aria-live', 'polite'); $('main').append(card); }
    const done = doneSet().has(cur.id), next = ALL[ALL.indexOf(cur) + 1], prev = ALL[ALL.indexOf(cur) - 1];
    card.className = (done ? 'win' : '') + (bonusSet().has(cur.id) ? ' bonus' : '') + (card.classList.contains('fold') ? ' fold' : '');
    const priorAction = card.contains(document.activeElement) && document.activeElement.dataset.action;
    card.innerHTML = '';
    const top = document.createElement('div'); top.className = 'top';
    top.innerHTML = '<span>' + (done ? '✅' : '🎯') + '</span><b></b><span class="learn"></span>';
    top.querySelector('b').textContent = cur.no + '. ' + cur.title;
    top.querySelector('.learn').textContent = cur.learn;
    const fold = document.createElement('button'); fold.type = 'button'; fold.textContent = card.classList.contains('fold') ? '▾' : '▴'; fold.title = '접기/펴기';
    fold.onclick = () => { card.classList.toggle('fold'); fold.textContent = card.classList.contains('fold') ? '▾' : '▴'; place(); refreshGlow(); };
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '✕'; x.title = '미션 닫기 (🎯 미션에서 다시 열 수 있어요)';
    x.onclick = closeMission;
    top.append(fold, x); card.append(top);
    const body = document.createElement('div'); body.className = 'body';
    glowText = '';
    const add = (cls, text, glow = true) => { if (!text) return; const d = document.createElement('div'); d.className = cls; d.textContent = text; body.append(d); if (glow) glowText += text + '\n'; };
    // 학생이 정한 이름과 임무가 단추 이름과 겹쳐도 이야기에서 빛나지 않게 한다.
    if (!window.RobotIdentity?.plain?.()) add('story', cur.story, false);
    const sd = body.querySelector('.story'); if (sd && window.PixelFace) { sd.insertAdjacentHTML('afterbegin', window.PixelFace('dr')); sd.classList.add('who'); }
    const bdone = bonusSet().has(cur.id);
    if (!done) add('goal', cur.goal + ' (⭐ ' + winPts(cur) + '점)');
    else if (bdone) add('goal', '🌟 덤 과제까지 성공! (+' + (earned(cur) + bonusPts(cur)) + '점)');
    else add('goal', '🎉 성공! +' + earned(cur) + '점 · 덤 과제(+' + bonusPts(cur) + '점): ' + cur.bonus);
    if (!done && cur.art) {
      const artHtml = window.MissionArt?.html?.(cur.art);
      if (artHtml) {
        const d = document.createElement('div');
        d.className = 'art';
        d.innerHTML = artHtml;
        body.append(d);
      }
    }
    if (!done && lastWhy) add('why', '아직이에요 — ' + lastWhy);
    const bonusKey = cur.id + '_bonus';
    const bonusAt = done && !bdone ? Math.min(2,load().hintCounts?.[bonusKey] || 0) : 0;
    const hintPair = (done ? (cur.bonusHints || blockBonusHints[cur.id]) : cur.hints) || [];
    const level = done ? bonusAt : hintAt;
    if (!bdone && level) {
      const missing=missingPart(cur.id,ta.value);
      card.dataset.missingPart=missing?.label || '';
      const shown=missing ? ['지금 코드에서 «'+missing.label+'»부터 확인해요.',missing.help] : hintPair;
      shown.slice(0,level).forEach((text,i)=>add('hint','💡 '+(i+1)+'단계 · '+text));
    }
    const acts = document.createElement('div'); acts.className = 'acts';
    const act = (key, label, title, fn) => { const b = document.createElement('button'); b.dataset.action = key; b.type = 'button'; b.textContent = label; b.title = title; b.onclick = fn; acts.append(b); };
    if (!bdone && level < hintPair.length) {
      const key = done ? bonusKey : cur.id;
      act('hint', '💡 '+(done?'덤 ':'')+'힌트 '+(level+1)+'/2',
        done ? '덤 힌트를 봐도 기본 미션 점수는 그대로예요.' : '힌트 없이 풀면 '+PT.nohint+'점 더 받아요.',
        () => {
          if(!done) hintAt=level+1;
          save({hintCounts:{...load().hintCounts,[key]:level+1}});
          draw();
          if(level===1 && cur && card)demonstrate(done);
        });
    }
    if(!done && level>=2){ const sb=window.Feedback?.stuckBtn?.('code:'+cur.id,cur.title); if(sb)acts.append(sb); }
    if(!bdone && level===2)act('demo','👆 시범 다시 보기','두 번째 힌트의 위치를 다시 짚어 줘요.',()=>{draw();demonstrate(done);});
    const guideName = { pro_pose:'poseCode', pro_pouch:'joinCode', pro_debug:'fixCode', pro_during:'signalCode' }[cur.id];
    const g = pro ? (guideName ? [guideName, 0] : ['pro', cur.guide]) : GUIDE[cur.id] || ['code', 0];
    if (!done && hintAt && window.coachStart) act('guide', '❓ 안내', '이 미션에 맞는 사용 안내를 다시 봐요', () => window.coachStart(g[0], g[1]));
    if (cur.start && undoCode === null && ta.value !== cur.start()) act('reset', '↺ 처음 코드', '이 미션의 시작 코드로 되돌려요', () => {
      const initial = cur.start(), same = ta.value === initial;
      if (!same) { undoCode = ta.value; setCode(initial); keep(cur.id, ta.value); }
      lastWhy = '';
      ta.scrollTop = ta.scrollLeft = 0;
      if (pro) ta.scrollIntoView({block:'nearest'});
      draw(same ? '이미 처음 상태예요.' : pro ? '입력창을 처음 코드로 돌렸어요. 주머니는 그대로예요.' : '블록을 처음 상태로 돌렸어요.');
     });
    else if (cur.start && undoCode !== null) act('reset', '↶ 되돌리기', '처음 코드로 바꾸기 전에 쓰던 코드로 돌아가요', () => { setCode(undoCode); keep(cur.id, ta.value); undoCode = null; draw("수정하던 코드로 돌아왔어요."); });
    if (prev) act('move', '◀ 이전 ' + prev.no, prev.no + '. ' + prev.title + ' (하던 코드는 미션마다 기억해요)', () => start(prev));
    if (next) act('move', (done ? '다음 미션 ▶ ' : '건너뛰기 ▶ ') + next.no, next.no + '. ' + next.title + ' (하던 코드는 미션마다 기억해요)', () => start(next));
    else act('finish', '✓ 미션 완료', '미션을 마치고 해결한 개수를 확인해요', () => {
      x.click();
      if (cur) return;
      closeBoard(); score.click();
      if (!board) return;
      const end = document.createElement('button');
      end.type = 'button'; end.className = 'go';
      end.textContent = pro ? '자유 작업으로 돌아가기' : '자바스크립트(글자 코드) 안내 보기';
      end.onclick = () => {
        closeBoard(); btn.focus();
        if (!pro) {
          document.querySelector('#codeEditorModes [data-editor="text"]')?.click();
          if (pro) window.coachStart?.('pro');
        }
      };
      board.append(end); end.focus();
    });
    const list = document.createElement('button'); list.type = 'button'; list.className = 'list'; list.textContent = '☰ 목록'; list.title = '다른 미션 고르기';
    list.onclick = () => openPick(list); acts.append(list);
    body.append(acts); card.append(body);
    // 카드 내부에서 시작한 조작만 이어 간다. 실행 버튼과 코드 편집창의 초점은 그대로 둔다.
    if (priorAction) {
      const heading = top.querySelector('b');
      heading.tabIndex = -1;
      const match = priorAction === 'move' ? null : [...acts.children].find(b => b.dataset.action === priorAction);
      const guide = priorAction === 'hint' && acts.querySelector('[data-action="guide"]');
      (match || guide || heading).focus({ preventScroll: true });
    }
    // 로봇 자리는 카드의 «기본 높이»로만 정한다 — 힌트·«아직이에요»가 붙어 길어져도 로봇이 밀리지 않게 (index.html viewDrop)
    place();      // 너비를 먼저 정해야 높이를 바르게 잰다
    if (!card.classList.contains('fold')) {
      const extra = [...card.querySelectorAll('.why,.hint')].reduce((h, e) => h + e.offsetHeight + 5, 0);
      baseH = Math.max(baseH, card.offsetHeight - extra); card.dataset.baseH = baseH;
    }
    if (win) { card.classList.remove('fold'); fold.textContent = '▴'; toast?.(win); }
    paintScore();
    refreshGlow();
  }
  // ---------- 오른쪽 위 점수 (오른쪽 단추 → 점수·미션 처음으로) ----------
  const score = document.createElement('button'); score.type = 'button'; score.id = 'msnScore';
  score.title = '미션 점수판 보기 · 마우스 오른쪽 단추: 점수 초기화';
  $('main').append(score);
  let shown = null, anim = 0;
  function paintScore() {
    const to = total(), n = doneSet().size;
    score.hidden = !cur && !n;
    score.dataset.n = n + '/' + ALL.length;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || shown === null || shown === to) { shown = to; score.textContent = '⭐ ' + to + '점'; return; }
    cancelAnimationFrame(anim); const from = shown, t0 = performance.now(), dur = Math.min(1500, 300 + Math.abs(to - from) * 40);
    score.classList.add('up');
    const step = t => { const k = Math.min(1, (t - t0) / dur), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      score.textContent = '⭐ ' + v + '점'; shown = v;
      if (k < 1) anim = requestAnimationFrame(step); else setTimeout(() => score.classList.remove('up'), 400); };
    anim = requestAnimationFrame(step);
  }
  // 점수판: 목록(🎯 미션·☰ 목록)과 겹치지 않게 «얼마나 모았나»만 보여 준다 (2026-12-11 선생님: 같은 창이 세 군데서 뜸)
  let board = null;
  let boardOff = null, menuOff = null;
  const closeBoard = () => { board?.remove(); board = null; if (boardOff) { document.removeEventListener('pointerdown', boardOff, true); boardOff = null; } };
  score.onclick = () => {
    if (board) return closeBoard();
    closePick(); closeMenu?.();
    const done = doneSet(), bon = bonusSet(), nh = nohintSet();
    board = document.createElement('div'); board.id = 'msnBoard'; board.setAttribute('role', 'dialog'); board.setAttribute('aria-label', '미션 점수판');
    const h = document.createElement('h4'); h.textContent = '⭐ ' + total() + '점'; board.append(h);
    const sum = document.createElement('div'); sum.className = 'sum';
    sum.textContent = '완료 ' + done.size + ' / ' + ALL.length + ' · 덤 과제 ' + bon.size + '개 · 힌트 없이 ' + [...nh].filter(id => done.has(id)).length + '개';
    board.append(sum);
    CH.forEach((ch, ci) => {
      const max = ch.missions.reduce((a, m) => a + winPts(m) + PT.nohint + bonusPts(m), 0);
      const got = ch.missions.reduce((a, m) => a + earned(m) + (bon.has(m.id) ? bonusPts(m) : 0), 0);
      const row = document.createElement('div'); row.className = 'ch';
      row.innerHTML = '<span class="nm"></span><span class="bar"><i></i></span><span class="pt"></span>';
      row.querySelector('.nm').textContent = (ci + 1) + '. ' + ch.name;
      row.querySelector('i').style.width = Math.round(got / max * 100) + '%';
      row.querySelector('.pt').textContent = got + '/' + max;
      board.append(row);
    });
    const next = ALL.find(m => !done.has(m.id));
    if (next) {
      const go = document.createElement('button'); go.type = 'button'; go.className = 'go';
      go.textContent = '▶ 다음 도전: ' + next.no + '. ' + next.title + ' (⭐ ' + winPts(next) + ')';
      go.onclick = () => { closeBoard(); start(next); };
      board.append(go);
    } else { const all = document.createElement('div'); all.className = 'sum'; all.textContent = '🎉 모든 미션 완료! 덤 과제도 도전해 봐요.'; board.append(all); }
    const tip = document.createElement('div'); tip.className = 'tip'; tip.textContent = '점수 단추를 마우스 오른쪽으로 누르면 처음부터 다시 할 수 있어요.'; board.append(tip);
    document.body.append(board);
    const r = (score.hidden ? btn : score).getBoundingClientRect();
    board.style.left = Math.max(6, r.right - board.offsetWidth) + 'px'; board.style.top = (r.bottom + 6) + 'px';
    setTimeout(() => { if (!board) return; boardOff = ev => { if (!board?.contains(ev.target) && ev.target !== score) closeBoard(); }; document.addEventListener('pointerdown', boardOff, true); });
  };
  let menu = null;
  const closeMenu = () => { menu?.remove(); menu = null; if (menuOff) { document.removeEventListener('pointerdown', menuOff, true); menuOff = null; } };
  score.addEventListener('contextmenu', e => {
    e.preventDefault(); closeMenu(); closePick(); closeBoard();
    menu = document.createElement('div'); menu.id = 'msnReset'; menu.setAttribute('role', 'dialog');
    menu.innerHTML = '<b>점수 초기화</b><div>⭐ 이 화면의 점수와 미션(완료 표시 · 미션마다 하던 코드)이 처음으로 돌아가요. 되돌릴 수 없어요.</div>';
    const go = document.createElement('button'); go.type = 'button'; go.textContent = '🗑 점수 초기화'; go.className = 'danger';
    const no = document.createElement('button'); no.type = 'button'; no.textContent = '취소';
    go.onclick = () => {
      if (cur && !switchBag('_free')) return;
      const free = codes()._free;
      try { WorkStorage.removeItem(KEY); WorkStorage.removeItem(CKEY); if (typeof free === 'string') keep('_free', free); } catch (_) {}
      if (cur && typeof free === 'string') setCode(free);
      cur = null; draw(); shown = null; paintScore(); closeMenu(); toast?.('점수와 미션을 처음으로 돌렸어요');
    };
    no.onclick = closeMenu;
    const row = document.createElement('div'); row.className = 'row'; row.append(no, go); menu.append(row);
    document.body.append(menu);
    const r = score.getBoundingClientRect();
    menu.style.left = Math.max(6, r.right - menu.offsetWidth) + 'px'; menu.style.top = (r.bottom + 6) + 'px';
    setTimeout(() => { if (!menu) return; menuOff = ev => { if (!menu?.contains(ev.target)) closeMenu(); }; document.addEventListener('pointerdown', menuOff, true); });
  });

  function placeScore() {      // 위 도구 줄과 겹치면 그 아래로
    const m = $('main').getBoundingClientRect(), bar = $('bar')?.getBoundingClientRect();
    const sw = score.offsetWidth || 90, clash = bar && bar.width && bar.right > m.right - sw - 20;
    score.style.top = (clash ? Math.round(bar.bottom - m.top + 6) : 10) + 'px';
    return clash ? score.getBoundingClientRect().bottom - m.top : 0;
  }
  function place() {      // 코드 주머니를 가리지 않게, 주머니 오른쪽에 남은 로봇 화면 가운데 위에 둔다 (2026-12-11 선생님: 카드가 코드를 가림)
    if (!card) return;
    if (window.PhoneSeat?.(card)) { if (!score.hidden) placeScore(); return; }
    const m = $('main').getBoundingClientRect(), cv = $('cv')?.getBoundingClientRect(), bar = $('bar')?.getBoundingClientRect();
    if (!cv || !cv.width) return;
    let L = cv.left, R = cv.right;
    const pb = $('pouchBox'), p = pb && pb.offsetParent && pb.parentElement === $('main') ? pb.getBoundingClientRect() : null;
    if (p && p.width) {      // 주머니 옆 넓은 쪽을 쓴다
      const right = R - Math.max(L, p.right + 8), left = Math.min(R, p.left - 8) - L;
      if (right >= left) L = Math.max(L, p.right + 8); else R = Math.min(R, p.left - 8);
    }
    const room = R - L, w = Math.max(220, Math.min(380, room - 16));
    card.style.width = w + 'px';
    card.style.left = Math.round((room >= w + 16 ? L + room / 2 : R - w / 2 - 8) - m.left) + 'px';
    const below = score.hidden ? 0 : placeScore();
    card.style.top = Math.round(Math.max(below, bar && bar.bottom > m.top ? bar.bottom - m.top : 0) + 8) + 'px';
    if (room < 236 && !card.dataset.autoFold) { card.dataset.autoFold = '1'; card.classList.add('fold'); const fb = card.querySelector('.top button[title="접기/펴기"]'); if (fb) fb.textContent = '▾'; }      // 자리가 모자라면 제목 줄만
    // 로봇은 index.html 의 viewDrop 이 카드 아래 빈 곳에 그린다 (화면은 꽉 채운 채)
  }
  addEventListener('resize', () => setTimeout(place, 50));
  function evaluate() {
    if (!cur) return;
    if (!doneSet().has(cur.id)) {
      const why = cur.check(ta.value, run);
      if (why !== null) { lastWhy = why; draw(); return; }
      const d = doneSet(); d.add(cur.id); const nh = nohintSet(); if (!hintAt) nh.add(cur.id);
      save({ done: [...d], nohint: [...nh] }); lastWhy = '';
      draw('🎉 미션 ' + cur.no + ' 성공! +' + earned(cur) + '점' + (hintAt ? '' : ' (힌트 없이 +' + PT.nohint + ' 포함)'));
      const chap = CH.find(c => c.missions.includes(cur));
      window.MissionCard?.cheer(chap?.missions.every(m => d.has(m.id)) ? chap.name : '미션 ' + cur.no, card, score);
      return;      // 덤 과제는 다음 실행부터 — 성공한 실행으로 덤까지 한꺼번에 받지 않게
    }
    if (!bonusSet().has(cur.id) && cur.bonusCheck?.(ta.value, run)) {
      const b = bonusSet(); b.add(cur.id); save({ bonus: [...b] });
      draw('🌟 덤 과제 성공! +' + bonusPts(cur) + '점');
      window.MissionCard?.cheer('덤 과제', card, score);
    }
  }

  // ---------- 실행 지켜보기 ----------
  // 두 모드 모두 실행한 코드의 완료 신호로 채점한다. 미리 보기나 이전 미션의 상태 문구는 사용하지 않는다.
  $('pRun')?.addEventListener('click', () => {
    if (!cur || document.body.dataset.mode !== 'code') return;
    run = { code: ta.value, done:false, logo:false, sound:false };
    if (lastWhy) { lastWhy=''; draw(); }
  }, true);
  function finished(code, input) {
    if (!cur || run.code !== code || ta.value !== code || document.body.dataset.mode !== 'code') return;
    if (input && input !== 'logo' && (pro || input !== 'sound')) return;
    run.done = !input;
    delete run.code;
    evaluate();
  }
  let placeTick = 0;
  setInterval(() => {
    if (cur?.id === 'share' && sentCount() > sent0) evaluate();
    if (++placeTick % 4 === 0) { if (card) { place(); refreshGlow(); } else if (!score.hidden) placeScore(); }      // 옆 패널·주머니를 끌어 넓히면 따라간다
  }, 250);
  document.addEventListener('click', e => {
    if (!cur || run.code === undefined) return;
    if (e.target.closest?.('#inputLogo')) run.logo = true;
    if (e.target.closest?.('#inputSound')) run.sound = true;
    if (e.target.closest?.('#pStop')) {
      // 소리 입력은 계속 기다리므로 학생이 직접 중지할 수 있다.
      if (!pro && run.sound && run.code===ta.value && ['sound','mine'].includes(cur.id)) evaluate();
      delete run.code;
    }
  }, true);

  function selectEditor(text) {
    pro = text;
    CH = pro ? PRO : BLOCKS;
    ALL = numbered(CH);
    KEY = pro ? 'robot_pro_missions' : 'robot_missions';
    CKEY = pro ? 'robot_pro_mission_code' : 'robot_mission_code';
    paintBtn();
  }
  // 예전 저장 자료는 위에서 항상 블록 쪽으로 옮긴 뒤 화면을 선택한다.
  selectEditor(document.querySelector('#codeEditorModes [data-editor="text"]')?.getAttribute('aria-pressed') === 'true');
  // 지난번에 하던 미션 이어 보이기
  const activeId = codes()._active;
  const was = ALL.find(m => m.id === activeId);
  if (was) { cur = was; hintAt = savedHintCount(was); sent0 = sentCount(); shareDone0 = doneSet().has('share'); draw(); }
  paintScore();
  // ---------- 멈춰 있으면 살짝 안내 (2026-12-11 선생님: 20초 → 힌트 단추, 40초 → 눌러야 할 곳) ----------
  // 반짝임만 보고 풀어도 «힌트 없이 +5» 는 그대로 — 힌트 단추를 직접 누를 때만 빠진다
  const LEAD = {
    wake: { sel: '.playBar .runBtn' }, loop: { cat: '반복' }, light: { cat: '불빛' }, during: { cat: '불빛', tile: '하는 동안' },
    face: { cat: '표정·LED' }, logo: { cat: '입력', tile: '로고를 누르면' }, sound: { cat: '입력', tile: '큰 소리가 날 때마다' },
    clear: { cat: '미션', tile: '장애물 넘어가기' }, pose: { sel: '#pocketAddPose' }, party: { cat: '반복' }, share: { sel: '#galSend' }
  };
  const NUDGE1 = 20000, NUDGE2 = 40000;
  let idleFrom = Date.now(), lastCode = '', lastStatN = '';
  const wake = () => { idleFrom = Date.now(); };
  // 누르기·글쇠는 시간을 다시 재되, 40초 안내가 시작된 뒤에는 코드가 바뀌어야 멈춘다 — 깜빡이는 분류를 눌렀을 때 안의 블록까지 이어서 안내하려고
  const touch = () => { if (Date.now() - idleFrom < NUDGE2) wake(); };
  for (const type of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(type, touch, { capture: true, passive: true });
  const clearLead = () => document.querySelectorAll('.msnLead').forEach(el => el.classList.remove('msnLead'));
  setInterval(() => {
    const code = ta.value, st = $('runStat')?.textContent || '';
    if (code !== lastCode || st !== lastStatN) { lastCode = code; lastStatN = st; wake(); }
    const idle = Date.now() - idleFrom, live = cur && card && !card.classList.contains('fold') && !doneSet().has(cur.id) && document.body.dataset.mode === 'code' && !/실행 중|기다려요/.test(st);
    const want = new Set();
    if (live && idle >= NUDGE1) {
      const hint = [...card.querySelectorAll('.acts button')].find(b => b.textContent.includes('힌트'));
      if (hint) want.add(hint);
    }
    const lead = LEAD[cur?.id];
    if (live && idle >= NUDGE2 && lead) {
      if (lead.sel) document.querySelectorAll(lead.sel).forEach(el => { if (el.offsetParent) want.add(el); });
      if (lead.cat) {
        const tiles = lead.tile && [...document.querySelectorAll('.blockPaletteChoice, .pocketLibraryTile')]
          .filter(el => el.offsetParent && !el.closest('.blockPaletteCategories, #codeBlocks') && el.textContent.includes(lead.tile));      // 이미 짜 놓은 블록 말고 꺼낼 블록만
        if (tiles?.length) tiles.forEach(el => want.add(el));      // 분류를 열었으면 그 안의 블록을
        else document.querySelectorAll('#pouchBox .blockPaletteCategories [data-block-category="' + lead.cat + '"]').forEach(el => want.add(el));
      }
    }
    document.querySelectorAll('.msnLead').forEach(el => { if (!want.has(el)) el.classList.remove('msnLead'); });
    want.forEach(el => {
      if (!glowing.has(el) && ![...dismissedGlow].some(selector => el.matches(selector))) el.classList.add('msnLead');
      else el.classList.remove('msnLead');
    });
  }, 500);

  // 탭을 옮기면(마우스든 키보드든) 열려 있던 미션 목록·점수판·초기화 창을 닫는다
  new MutationObserver(() => { closePick(); closeBoard(); closeMenu(); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });

  function resetForNewWork() {
    // 작업 저장소는 새 작업을 연 시점에 이미 비워졌어요.
    cur = null; undoCode = null; hintAt = 0; lastWhy = ''; baseH = 0;
    run = { done: false, logo: false, sound: false };
    cancelAnimationFrame(anim); shown = null; score.classList.remove('up');
    dismissedGlow.clear(); clearLead(); closePick(); closeBoard(); closeMenu(); draw(); paintScore();
  }
  addEventListener('studio:editor-change', ({ detail }) => {
    if (cur) {
      // 공연 탭에서는 입력창 대신 따로 맡긴 코딩 초안을 바꾼다.
      const show = document.body.dataset.mode === 'show';
      keep('_active', null);
      const free = codes()._free;
      if (typeof free === 'string') {
        if (show) CODEDRAFT.v = free;
        else setCode(free);
      }
    }

    selectEditor(detail === 'text');
    resetForNewWork();
  });
  function heard(input) { if (!cur || run.code === undefined) return; if (input === 'logo') run.logo = true; if (input === 'sound') run.sound = true; }
  window.RobotMissions = { get list() { return ALL; }, finished, heard, start: id => { const m = ALL.find(x => x.id === id); if (m) start(m); }, evaluate, active: () => !!cur, resetForNewWork, saveBeforeLeaving,
    next: () => { const d = doneSet(); start(ALL.find(m => !d.has(m.id)) || ALL[0]); } };
})();
