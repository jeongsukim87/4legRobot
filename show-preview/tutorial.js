/* 🎓 튜토리얼 — «전체 안내» 1개 + «탭별 안내» 8개(조립·보정·조종·코딩·공연·갤러리·실험·자료)
   · 단계: { sel: 가리킬 요소(CSS 선택자), mode: 먼저 이동할 탭, open: 펼칠 상자(선택자 배열), txt: 말풍선 글, center / w / last / demo / skipIfHidden }
   · 3D 화면 위쪽 줄의 «🧭 전체 안내» · «(탭) 안내» 단추로 시작하고, 처음 들어간 탭에는 «💡 처음이세요?» 알림이 한 번 떠요.
   · 가리킬 요소가 숨어 있거나 없으면 그 단계만 건너뛴다(안내 전체가 끝나지 않는다). */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const TABS = { asm: '조립', robot: '보정', ctrl: '조종', code: '코드', show: '공연', gallery: '갤러리', lab: '실험', design: '설계', lib: '자료' };
  const seenKey = n => 'robot_tut_' + n;
  const getSeen = n => { try { if (localStorage.getItem(seenKey(n)) === '1') return true; return n === 'all' && localStorage.getItem('robot_coach') === '1'; } catch (e) { return false; } };
  const setSeen = n => { try { localStorage.setItem(seenKey(n), '1'); } catch (e) { } };
  const tabBtn = m => m==='lib' && document.getElementById('libTab') ? '#libTab' : '#modeTabs button[data-m="' + m + '"]';

  /* ---------------- 등장인물(도트 그림) · 내 로봇 ---------------- */
  const PAL = { p: '#2b2140', P: '#6b54a8', o: '#1a1420', h: '#e3e6ee', H: '#8a90a0', s: '#f6c9a3', S: '#d99c78', c: '#f19a8a', g: '#2a3346', e: '#5ef0ff', k: '#1b2230', m: '#a8463a',
    w: '#ffffff', W: '#c9d3e2', b: '#3b82f6', B: '#1e4fae', d: '#3a4a66', D: '#5b7099', n: '#253049', y: '#ffd166', Y: '#fff5cc', r: '#ff5a5a', R: '#ff9b9b', l: '#8aa0c0', L: '#5d6f8f', a: '#7cf0c0' };
  const FACES = {      // 24×24 도트 — 왼쪽 반을 그려 좌우 대칭으로 펼쳤다
    dr: ['......oooooooooooo......', '....oohhhhhhhhhhhhoo....', '...ohhHhhhhhhhhhhHhho...', '..ohhHhhhhHhhHhhhhHhho..', '..ohHhhhhHhhhhHhhhhHho..', '..ohhhhhhhhhhhhhhhhhho..', '..ohssssssssssssssssho..', '..oSssssssssssssssssSo..', '..oSssssssssssssssssSo..', '..oSssHHHssssssHHHssSo..', '..oSsggggggggggggggsSo..', '..oSsgekeegssgeekegsSo..', '..oSsgggggssssgggggsSo..', '..oSsssssssSSsssssssSo..', '...oSssssssssssssssSo...', '...oSssshhhhhhhhsssSo...', '....oSssssmmmmssssSo....', '.....ooSSSSSSSSSSoo.....', '...owwwwonnnnnnowwwwo...', '..owwwwwWonnnnoWwwwwwo..', '..owwawwwonnnnowwwwwwo..', '.owwwawwwonnnnowwwwwwwo.', '.owWwwwwwonnnnowwwwwWwo.', 'owwWwwwwwonnnnowwwwwWwwo'],      // 은발 수석 연구원
    bot: ['........................', '...........aa...........', '...........oo...........', '.......oooooooooo.......', '.....ooDDDDDDDDDDoo.....', '....oDDddddddddddDDo....', '...oDddddddddddddddDo...', '...oDdoooddddddooodDo...', '...oddoYyoddddoyYoddo...', '...oddoyyoddddoyyoddo...', '...oddoooddddddoooddo...', '...oddddddddddddddddo...', '...odnnnnnnnnnnnnnndo...', '...odnrRrRrrrrRrRrndo...', '...odnnnnnnnnnnnnnndo...', '...oDddddddddddddddDo...', '..LloooooooooooooooolL..', '.Ll...l..........l...lL.', 'Ll...Ll..........lL...lL', 'l....l............l....l', 'l...Ll............lL...l', 'o...o..............o...o', '........................', '........................']
  };
  const face = who => { const rows = FACES[who] || FACES.dr; let r = '';
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (PAL[c]) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + PAL[c] + '"/>'; }));
    return '<svg class="pxFace" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">' + r + '</svg>'; };
  window.PixelFace = face;
  const ID_KEY = 'robot_identity';
  const getId = () => { try { return JSON.parse(localStorage.getItem(ID_KEY) || '{}') || {}; } catch (e) { return {}; } };
  const setId = v => { try { localStorage.setItem(ID_KEY, JSON.stringify(Object.assign(getId(), v))); } catch (e) { } };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const jo = (w, a, b) => { const ch = String(w).replace(/[^0-9A-Za-z가-힣]+$/, '').slice(-1), c = ch ? ch.charCodeAt(0) : 0; return w + ((c >= 0xAC00 && c <= 0xD7A3) ? ((c - 0xAC00) % 28 ? a : b) : (ch >= '0' && ch <= '9' && '013678'.includes(ch) ? a : b)); };      // 받침 따라 을/를·이/가·은/는
  window.josa = jo;
  const rname = () => esc((getId().name || '').trim() || '스피봇');
  window.RobotIdentity = { get: getId, plain: () => !!getId().plain, name: () => (getId().name || '').trim() || '스피봇', mission: () => getId().mission || '' };
  const MISSION2 = ['🌾 농사 도우미', '🔭 탐사 로봇', '🎉 공연 로봇', '🏥 병원 도우미', '🧹 청소 로봇', '📦 배달 로봇'];
  const plain = () => !!getId().plain;      // «이야기 없이» — 캐릭터·일지를 빼고 설명만
  const say = (who, html) => plain() ? html : '<div class="cWho' + (html.includes('class="cLog"') ? ' isLog' : '') + '">' + face(who) + '<div><div class="nm">' + (who === 'bot' ? '🕷 «' + rname() + '»' : '🧑‍🔬 연구소장 박사님') + '</div>' + html + '</div></div>';
  const log = (n, title, line) => plain() ? '' : say('dr', '<div class="cLog">📓 엔지니어 일지 #' + n + ' · ' + title + '</div>') + (line ? '<div class="cLogLine">' + line + '</div>' : '');
  const idForm = () => { const id = getId(), m = id.mission || '';
    return '<div class="cId"><label>🕷 내 로봇 이름 <small>(안 써도 돼요)</small> <input id="cIdName" maxlength="12" placeholder="스피봇" value="' + esc(id.name || '') + '"></label></div>'
      + '<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12.5px;color:#a8ceff">더 설정하기 (임무 · 이야기 · 교사용)</summary><div class="cId">'
      + '<label>🎯 구조 말고 또 하고 싶은 임무 <select id="cIdMis"><option value="">(나중에 정할래요)</option>'
      + MISSION2.concat(m && !MISSION2.includes(m) ? [m] : []).map(o => '<option' + (o === m ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '<option value="__own">✏️ 직접 쓰기…</option></select></label>'
      + '<label class="cPlain"><input type="checkbox" id="cIdPlain"' + (id.plain ? '' : ' checked') + '> 📖 이야기·캐릭터 보이기 <small>(끄면 설명만 나와요)</small></label>'
      + '<div><button type="button" class="cTeacher" data-coach-teacher>교사용 갤러리 설정 안내</button></div></div></details>'; };
  const bindId = box => { const n = box.querySelector('#cIdName'), m = box.querySelector('#cIdMis'); if (!n || !m) return;
    n.oninput = () => setId({ name: n.value.trim().slice(0, 12) });
    const pl = box.querySelector('#cIdPlain'); if (pl) pl.onchange = () => setId({ plain: !pl.checked });
    m.onchange = () => { if (m.value === '__own') { const t = (prompt('내 로봇의 두 번째 임무를 적어 주세요 (예: 🐟 바닷속 탐사)') || '').trim().slice(0, 20); if (t) { setId({ mission: t }); const o = document.createElement('option'); o.textContent = t; m.insertBefore(o, m.lastElementChild); m.value = t; } else m.value = getId().mission || ''; } else setId({ mission: m.value }); }; };

  function paintIdLine() {
    const tabs = $('#modeTabs'); if (!tabs) return;
    let line = $('#stageLine');
    if (!line) { line = document.createElement('button'); line.type = 'button'; line.id = 'stageLine'; line.title = '내 로봇 이름·임무·이야기 보이기를 바꿔요'; line.onclick = () => start('all'); tabs.after(line); }
    const txt = plain() ? '📖 이야기 켜기 · 내 로봇 이름 정하기' : '🕷 내 로봇 «' + window.RobotIdentity.name() + '» · ✏️ 바꾸기';
    if (line.textContent !== txt) line.textContent = txt;
  }

  /* ---------------- 안내 내용 ---------------- */
  const TOURS = {};
  const teacherGalleryButton = '<br><button type="button" class="cTeacher" data-coach-teacher>교사용 갤러리 설정 안내</button>';
  const gallerySetupLink = '<a href="gallery-setup/index.html" target="_blank" rel="noopener">갤러리 설치 안내 열기</a>';

  TOURS.all = [
    { sel: '#cv', center: true, w: 410, onShow: bindId, txt: () => say('dr', '<b>🚨 스피봇 연구소에 온 걸 환영해요!</b><br>좁은 틈을 넘어 사람을 구하는 <b>네 발 구조 로봇</b>을 만들어요.') + idForm() },
    { sel: '#cv', center: true, w: 400, example: 'layout', txt: '<b>🗺 화면은 네 곳이에요</b><br>탭 · 왼쪽 도구 · 가운데 3D 로봇 · 위쪽 줄(안내·자세, 탭마다 미션·자랑)이에요.' },
    { sel: '#modeTabs', w: 360, txt: () => say('dr', '<b>개발 순서</b><br>🔧 조립 → 🎚 보정 → 🎮 조종 → ⌨ 코드 → 🎭 공연 순서예요.<br>다 해 봤으면 📐 설계에서 내 다리를 만들어요.<br><small>🖼 갤러리 · 🔬 실험 · 📁 자료는 필요할 때 써요.</small>') },
    { sel: '#cnBox', txt: '<b>🔌 로봇 연결</b><br>로봇 마이크로비트(V2)를 USB로 꽂고 «연결»을 눌러요. 로봇이 없어도 화면에서 연습할 수 있어요.' },
    { sel: '#wkBar', w: 340, txt: '<b>💾 내 작업 저장하기</b><br>«💾 저장»으로 파일을 만들고 다음에 «📂 열기»로 이어 가요.<br><small>⚠ 브라우저 기록을 지우면 작업이 사라질 수 있어요.</small>' },
    { sel: '#cv', center: true, w: 410, example: 'mouse3d', txt: '<b>🖱 3D 화면 조작</b><br>오른쪽 버튼을 누르고 끌면 화면이 돌아가요. 휠을 굴리면 커지거나 작아져요.<br><small>휠을 누르고 끌면 화면이 옮겨져요.</small>' },
    { sel: '#cv', center: true, w: 400, example: 'homePose', txt: '<b>기본 자세가 출발점</b><br>로봇은 어떤 동작을 하고 나면 기본 자세로 돌아와야 다음 동작을 할 수 있어요. 그래서 동작 사이에 «기본 자세»가 필요해요.' },
    { sel: '#pPhys', mode: 'code', always: true, w: 380, example: 'floor', txt: '<b>⚖️ 물리 모드</b><br>켜면 로봇이 진짜처럼 무거워지고, 넘어지고, 미끄러져요. 바닥에는 발을 이은 선과 무게중심 점이 그려져요.' },
    { sel: '#bFeedback', always: true, txt: '<b>💬 후기 보내기</b><br>여러분의 후기가 더 좋은 로봇 스튜디오를 만들어요.' },
    { sel: '#bTabTour', mode: 'asm', last: true, w: 340, go: { label: '🔧 로봇 만들러 가기', run: () => start('asm') }, txt: () => say('dr', '<b>막히면 이 단추를 눌러요 💡</b><br>지금 탭에서 할 일을 순서대로 알려 줘요.<br>자, 이제 ' + jo('«' + rname() + '»', '을', '를') + ' 만들러 가 볼까요?') }
  ];

  TOURS.asm = [
    { sel: '#bManC', also: ['#bMan'], pulse: true, mode: 'asm', txt: () => log(1, '로봇 탄생', '') + '<b>🔧 ① 조립 설명서</b><br>«▶ 조종기 조립 설명서»나 «▶ 로봇 조립 설명서»를 눌러요. 3D로 보며 직접 조립해 봐요.' },
    { sel: '#cnBox', mode: 'asm', txt: '<b>🔌 ② 마이크로비트 연결</b><br>마이크로비트를 USB로 <b>하나만</b> 꽂고 «연결»을 눌러요. 한 번 연결하면 다음부터는 저절로 이어져요.' },
    { sel: '#hwSec .teamSel', mode: 'asm', w: 340, txt: '<b>📡 ③ 우리 번호(모둠 번호) 고르기</b><br>우리 조종기와 로봇은 <b>같은 번호</b>, 옆 모둠과는 <b>다른 번호</b>로 정해요. 프로그램을 넣기 <b>전에</b> 골라요.' },
    { sel: '#hwFlashCtrl', also: ['#hwFlashRobot'], pulse: true, mode: 'asm', art: 'oneboard', txt: '<b>🔌 ④ 프로그램 넣기</b><br>한 번에 하나씩 꽂아 연결한 뒤, 조종기용은 «🎮 조종기 프로그램 넣기», 로봇용은 «🤖 로봇 프로그램 넣기»를 따로 눌러요.' },
    { sel: tabBtn('robot'), mode: 'asm', last: true, w: 320, go: { label: '▶ 로봇 조립 설명서 열기', click: '#bMan' }, txt: '<b>이제 로봇을 만들어요</b><br>아직 조립 전이면 아래 단추로 설명서를 열어요. 조립하고 프로그램까지 넣었으면 위쪽 «🎚 보정» 탭으로 가요.' }
  ];

  TOURS.robot = [
    { sel: '#whySec', mode: 'robot', open: ['#whySec'], txt: () => log(2, '첫 시운전', '') + '<b>❓ 왜 맞출까요?</b><br>' + jo('«' + rname() + '»', '이', '가') + ' 반듯하게 서도록, 실제 로봇과 화면 로봇의 기본 자세를 같게 맞춰요.' },
    { sel: '#cnBox', mode: 'robot', txt: '<b>🔌 로봇 연결 확인</b><br>«로봇 연결됨»이 보이면 준비 끝이에요.' },
    { sel: '#rbFlash', mode: 'robot', skipIfHidden: true, txt: '<b>🤖 로봇 프로그램은 «알아듣는 귀»예요</b><br>처음 한 번만 넣으면 돼요.' },
    { sel: '#calFollow', mode: 'robot', ring: 'label', example: 'calDrag', w: 360, txt: '<b>🦿 다리 맞추기</b><br>화면에서 로봇의 허리·허벅지·무릎을 끌면 연결한 진짜 로봇이 움직여요. 여기 표시된 칸을 켜면 화면 로봇도 함께 움직여요.' },
    { sel: '#calSaved', mode: 'robot', w: 360, txt: '<b>💾 저장과 🤖 굽기는 달라요</b><br>다 맞췄으면 <b>«🤖 로봇에 굽기»</b>까지 눌러요.' },
    { sel: '#calShare', mode: 'robot', open: ['#calShare'], w: 360, txt: '<b>🔁 로봇 값 옮기기</b><br>이 로봇을 <b>다른 컴퓨터</b>에 연결할 때 써요. 값은 로봇마다 달라서, 친구 로봇의 값은 내 로봇에 맞지 않아요.' },
    { sel: '#lvlSec', mode: 'robot', open: ['#lvlSec'], skipIfHidden: true, txt: '<b>⚖ 수평 확인 (참고용)</b><br>몸통이 <b>±3° 안</b>이면 충분해요.' },
    { sel: '#calMisBtn', mode: 'robot', last: true, w: 330, txt: '<b>설명은 여기까지예요</b><br>이제 위쪽 <b>🎯 미션</b>에서 직접 해 봐요. 다 맞춘 뒤에는 <b>🎮 조종</b>이나 <b>⌨ 코드</b>로 가서 로봇을 움직여요.' }
  ];

  TOURS.ctrl = [
    { sel: '#cv', mode: 'ctrl', txt: '<span id="ctTourModel">3D 조종기로 로봇을 조종해요. 진짜 로봇을 연결하면 같은 조작으로 진짜 로봇도 움직여요.</span>' },
    { sel: '#ctSec1', mode: 'ctrl', example: 'number', txt: () => log(3, '현장 테스트', '') + '<b>🔢 번호 맞추기</b><br>조종기와 로봇 번호가 같아야 해요. 다르면 조립 탭에서 프로그램을 다시 넣어요.' },
    { sel: '#ctDirs', mode: 'ctrl', open: ['#ctSec2', '#ctSec3'], w: 380, txt: '<span id="ctTourGrid">3D 조종기뿐 아니라 이 버튼을 직접 눌러도 조종할 수 있어요. 점선 칸은 내가 채우는 빈 칸이에요.</span>' },
    { sel: '#ctSec4', mode: 'ctrl', open: ['#ctSec4'], example: 'trouble', txt: '<b>🛠 안 움직일 때</b><br>위에서부터 하나씩 확인해요.' },
    { sel: '#ctMisBtn', mode: 'ctrl', last: true, w: 330, txt: '<b>설명은 여기까지예요</b><br>이제 위쪽 <b>🎯 미션</b>에서 조종기를 직접 기울여 봐요. 다 해 보면 <b>⌨ 코드</b>에서 내 코드로 로봇을 움직여요.' }
  ];

  // 두 편집기에서 같은 기준으로 설명한다. 비어 있는 작업에서도 실행 정보 줄은 보인다.
  // 실제 편집 영역에만 시범을 겹친다. 클릭이나 편집 이벤트를 보내지 않는다.
  function paintExample(el,source){
    el.innerHTML=window.paintStudioCode(source);
    return el;
  }
  function homePoseDemo(box) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:5px;text-align:center;margin-top:10px;font-size:13px';
    for (const label of ['기본 자세', '동작', '기본 자세']) {
      if (row.childElementCount) row.append('→');
      const cell = document.createElement('div');
      cell.style.cssText = 'flex:1;background:#203654;color:white;border-radius:8px;padding:5px 0';
      cell.innerHTML = '<svg viewBox="0 0 60 36" height="36" style="display:block;margin:auto" aria-hidden="true"><path stroke="#ffd166" stroke-width="4" stroke-linecap="round" fill="none" d="' +
        (label === '동작' ? 'M6 32L17 14L43 24L54 32M22 16L27 32M38 22L49 7' : 'M6 32L17 14H43L54 32M21 14L24 32M39 14L36 32') +
        '"/></svg>' + label;
      row.append(cell);
    }
    box.querySelector('.cTxt').append(row);
    return () => row.remove();
  }
  function showExample(box,kind,sample) {
    if(kind==='showTimeline'){
      const strip=box.querySelector('.tourTimeline');
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
      const animations=[strip.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],650)];
      Array.from(strip.children).forEach((cell,i)=>{
        animations.push(cell.animate([{opacity:0},{opacity:1}],{duration:300,delay:650+i*250,fill:'backwards'}));
      });
      return ()=>animations.forEach(a=>a.cancel());
    }
    if (kind === 'homePose') return homePoseDemo(box);
    const layer=document.createElement('div'); layer.dataset.demo=kind;
    layer.className='tourMotion'; layer.inert=true;
    layer.setAttribute('aria-hidden','true');
    document.body.append(layer);
    const pointer=document.createElement('div');
    pointer.className='tourPointer';
    pointer.innerHTML='<svg width="27" height="32" viewBox="0 0 27 32"><path d="M2 2L23 18L14 19L19 28L14 30L9 21L2 27Z" fill="white" stroke="#102240" stroke-width="2"/></svg>';
    const hidePointer=['type','insert','error','play'].includes(kind);
    pointer.style.visibility='hidden';      // 시범에는 마우스 커서 모양을 보이지 않는다 (끌리는 블록·클릭 동그라미로 충분하다). 클릭 동그라미 위치 계산에만 쓴다
    pointer.hidden=true;      // 시범이 움직이기 전에는 숨겨 둔다 — «애니메이션 줄이기» 설정이면 시범이 안 돌아서 커서가 왼쪽 위 구석에 계속 떠 있었다
    if(!hidePointer)layer.append(pointer);
    const abort=new AbortController(), signal=abort.signal;
    let timer, previous; const timers = new Set();      /* 시범이 여러 개 겹쳐 돌아도 «끝내기» 때 타이머를 전부 지운다 */
    function reset(){
      clearTimeout(timer);
      if(hidePointer)layer.replaceChildren();else layer.replaceChildren(pointer);
      pointer.hidden=true;
      pointer.getAnimations().forEach(a=>a.cancel());
      previous=null;
    }
    const rect=e=>e.getBoundingClientRect();
    function move(x,y,duration=650){
      if(hidePointer)return;
      pointer.hidden=false;
      const to='translate('+x+'px,'+y+'px)';
      pointer.style.transform=to;
      if(previous) pointer.animate([{transform:previous},{transform:to}],{duration,easing:'ease-in-out'});
      else pointer.animate([{opacity:0},{opacity:1}],{duration:350,easing:'ease-out'});      // 반복이 다시 시작할 때 커서가 허공에서 갑자기 튀어나오지 않고 서서히 나타나게
      previous=to;
    }
    function tap(){
      if(hidePointer)return;
      pointer.animate([{scale:'1'},{scale:'.72'},{scale:'1'}],{duration:320});
      const pos=rect(pointer);const ring=part('tourClick',pos.left-13,pos.top-13);
      ring.animate([{transform:'scale(.3)',opacity:1},{transform:'scale(1.7)',opacity:0}],{duration:450}).onfinish=()=>ring.remove();
    }
    /* 설명 그림 자리: 말풍선 위 → 아래 → 옆. 좁은 화면에서는 그림을 줄여 잘리지 않게 한다 (공통검토 #492) */
    function floorSpot(W,H){
      const br=rect(box), k=Math.min(1,(innerWidth-16)/W), fw=Math.round(W*k), fh=Math.round(H*k);
      let left=br.left+(br.width-fw)/2, top=br.top-fh-10;
      if(top<8)top=br.bottom+10;
      if(top+fh>innerHeight-8){
        if(br.right+10+fw<=innerWidth-8)left=br.right+10;
        else if(br.left-10-fw>=8)left=br.left-10-fw;
        top=innerHeight-fh-8;
      }
      return {left:Math.max(8,Math.min(innerWidth-fw-8,left)),top:Math.max(8,top),fw,fh};
    }
    function part(cls,x,y,text=''){
      const e=document.createElement('div');
      e.className=cls; e.textContent=text;
      Object.assign(e.style,{left:x+'px',top:y+'px'});
      layer.append(e);
      return e;
    }
    function aim(el){
      const r=rect(el);
      move(r.left+r.width*.56,r.top+r.height*.55);
    }
    const lines={read:[1,2,3],args:[1,3,3],loop:[0,0,0,0,4],wait:[1,2,3],home:[0,1,2],rgb:[1,2,5]}[kind];
    const marks=sample?[...sample.querySelectorAll('mark')]:[];
    let step=0;
    async function highlight(){
      if(signal.aborted)return;
      const i=lines[step];
      marks.forEach((m,k)=>m.style.background=i===k?'#164c68':'transparent');
      if(kind==='loop') paintExample(marks[0],'for (let r = 0; r < 4; r++) {  // r = '+step);
      const pre=sample;
      if(pre && marks[i]){
        pre.scrollTop+=rect(marks[i]).top-rect(pre).top-pre.clientHeight/2+10;
        pointer.hidden=true;
      }
      if(step===lines.length-1){
        const change={
          read:[2,'basic.pause(500)','','// '],
          wait:[2,'1000','1000','500'],
          loop:[0,'4','4','2'],
          rgb:[1,'0, 200, 255','0, 200, 255','0, 0, 0']
        }[kind];
        if(change){
          await wait(900);if(signal.aborted)return;
          const [target,search,old,replacement]=change;
          const line=marks[target],original=line.textContent;
          const pos=original.indexOf(search);
          if(pos>=0){
            marks.forEach(m=>m.style.background=m===line?'#164c68':'transparent');
            const token=document.createElement('span');
            token.textContent=old||'\u200b';
            paintExample(line,original.slice(0,pos));
            line.append(token);
            line.insertAdjacentHTML('beforeend',window.paintStudioCode(original.slice(pos+old.length)));
            pre.scrollTop+=rect(token).top-rect(pre).top-pre.clientHeight/2+10;
            await spotlight(token);
            token.style.background='#315f9a';await wait(350);if(signal.aborted)return;
            token.style.background='';token.style.color='#ffda76';
            token.textContent='';
            for(const c of replacement){token.textContent+=c;await wait(130);if(signal.aborted)return}
            paintExample(line,line.textContent);await wait(1100);if(signal.aborted)return;paintExample(line,original);
          }
        }
      }
      step=(step+1)%lines.length;
      if(!signal.aborted)timer=setTimeout(highlight,kind==='wait'?1000:1650);
    }
    const wait=ms=>new Promise(resolve=>{if(signal.aborted)return;const t=setTimeout(()=>{timers.delete(t);resolve()},ms);timers.add(t);timer=t});
    // 시범 포인터만 이동한다. 편집기와 실행 버튼에는 이벤트를 전달하지 않는다.
    const press=async el=>{
      if(hidePointer){
        await wait(320);
        if(signal.aborted||!el?.isConnected)return;
        const r=rect(el);
        const glow=part('tourFocus',r.left,r.top);
        Object.assign(glow.style,{position:'absolute',width:r.width+'px',height:r.height+'px',borderRadius:'6px',outline:'2px solid #ffd461',background:'#ffd46122',zIndex:3});
        await wait(720);glow.remove();return;
      }
      if(!el||!rect(el).height)return;
      const a=rect(el);
      if(!previous){move(a.left+12,Math.max(10,a.top-56));await wait(180)}
      aim(el);await wait(710);tap();await wait(380);
    };
    function label(el,text,above=false){
      const a=rect(el), b=part('tourGhost',a.left,a.bottom+4,text);
      b.style.left=Math.max(4,Math.min(a.left,innerWidth-rect(b).width-8))+'px';
      if(above||rect(b).bottom>innerHeight)b.style.top=Math.max(4,a.top-rect(b).height-5)+'px';
      return b;
    }
    async function rightClick(el){
      await press(el);
      const hint=label(el,'오른쪽 클릭',true);
      await wait(640);hint.remove();
    }
    let sheet;
    async function spotlight(el){
      el.style.outline='2px solid #ffda76';
      el.style.background='#664917';
      await wait(1150);
      el.style.outline=el.style.background='';
    }
    async function motorDemo(){
      const ta=$('#pText');
      sheet=document.createElement('div');
      sheet.className='motorDemo';
      sheet.setAttribute('aria-hidden','true');
      ta.parentElement.append(sheet);
      sheet.style.fontSize=Math.min(14,Math.max(10,(ta.clientWidth-32)/26))+'px';
      const work=(v,n=10)=>'Work(0,0,0,0,'+v+',0,0,0,0,0,0,0,'+n+')';
      const fast=window.scaleClipText(work(-60),2).match(/(\d+)\s*\)$/)[1];
      const row=(v)=>{
        const line=document.createElement('div');
        line.innerHTML=window.paintStudioCode('Work(0,0,0,0,')+'<b>'+v+'</b>,0,0,0,0,0,0,0,<b>10</b>)';
        sheet.append(line);return line;
      };
      const note=t=>{const e=document.createElement('div');e.textContent=t;sheet.append(e);return e};
      while(!signal.aborted){
        sheet.replaceChildren();pointer.hidden=true;previous=null;
        if(kind==='args'){
          const a=row(-60),b=row(60);
          const info=note('M5　−60° → +60°');
          await spotlight(a.querySelector('b:not([class])'));await spotlight(b.querySelector('b:not([class])'));
          const speed=note('동작 속도　');
          const input=document.createElement('b');input.textContent='1배';speed.append(input);
          const n=a.lastElementChild;
          await spotlight(n);info.textContent='같은 −60° 동작 · 마지막 숫자 10';
          await spotlight(input);
          input.textContent='2배';n.textContent=fast;
          info.textContent='첫 동작만 2배 · 10단계 → '+fast+'단계';
          const tracks=[10,Number(fast)].map((count,i)=>{
            const track=note((i+1)+'배　');
            const bar=document.createElement('span');track.append(bar);
            return bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:count*240,easing:'steps('+count+')',fill:'forwards'});
          });
          await wait(3450);
        }else{
          const zero=kind==='returnCode';
          const a=row(60),b=row(zero?-60:40);
          const info=note(zero?'M5　합계 +60°':'M5　90° + 60° = 150°');
          b.style.visibility='hidden';await spotlight(a.querySelector('b:not([class])'));
          b.style.visibility='visible';await spotlight(b.querySelector('b:not([class])'));
          info.textContent=zero?'M5　60° − 60° = 0° · 기본 자세':'M5　150° + 40° = 190° → 실제 180°';
          if(zero){
            await wait(1350);await spotlight(b);
            b.style.background='#285c94';await wait(550);b.style.background='';
            for(const v of ['복','복귀','복귀()']){paintExample(b,v+'▏');await wait(320)}
            paintExample(b,'복귀()');info.textContent='복귀()로도 모든 모터가 기본 자세로 돌아와요.';
          }
          await wait(2300);
        }
      }
    }
    async function playback(){
      const start=$('#pRun'), pause=$('#pPause');
      await press(start);
      function over(el,text){
        const a=rect(el), b=part('tourButton',a.left,a.top,text);
        Object.assign(b.style,{width:a.width+'px',height:a.height+'px'});
        return b;
      }
      const restart=over(start,'▶ 다시 실행');
      await wait(650);await press(pause);
      restart.textContent='▶ 처음부터 실행';
      const resume=over(pause,'▶ 계속');
      await wait(680);await press(resume);
      restart.textContent='▶ 다시 실행';resume.remove();
      await wait(500);await press(restart);restart.remove();
    }
    async function dragFoot(){
      const cv=$('#cv'),a=rect(cv);
      if(typeof JAXES==='undefined')return;
      for(const tag of Object.keys(JAXES)){
        const f=jointFrame(JAXES[tag].m[2]),p=f&&legTip(tag,f.p)?.project(camera);
        if(!p)continue;
        const x=a.left+(1+p.x)*a.width/2,y=a.top+(1-p.y)*a.height/2;
        if(document.elementFromPoint(x,y)!==cv)continue;
        const dx=x>innerWidth-80?-38:38;
        const dot=part('tourFoot',x-7,y-7);
        move(x-34,y+25);await wait(200);move(x,y);await wait(700);tap();
        await wait(250);move(x+dx,y-30,920);
        dot.animate([{transform:'none'},{transform:'translate('+dx+'px,-30px)'}],{duration:920,easing:'ease-in-out',fill:'forwards'});
        await wait(1080);tap();return;
      }
    }
    function coverEditor(){
      $('#pText').closest('.taWrap').classList.add('tourSimulating');
      const a=rect($('#pText'));
      const mask=part('tourMask',a.left+3,a.top+3);
      Object.assign(mask.style,{width:a.width-6+'px',height:a.height-6+'px'});
    }
    async function editorDemo(){
      coverEditor();
      const a=rect($('#pText')), left=a.left+16,top=Math.max(4,a.top+6);
      const row=(i,t)=>paintExample(part('tourTyping',left,top+i*31),t);
      if(kind==='error'){
        const code=['Work(0,0,0,0,60,0,0,0,0,0,0,0,10)','basic.pause(500','복귀()'];
        const rows=code.map((text,i)=>{
          const item=row(i,text);
          item.dataset.line=String(i+1);
          item.style.fontSize=Math.min(14,(a.width-50)/22)+'px';
          return item;
        });
        const bad=rows[1];
        bad.style.borderBottom='2px solid #ff8877';
        const err=part('tourGhost',a.left+3,a.bottom+4,'오류 2번째 줄 · 닫는 괄호가 빠졌어요');
        err.style.color='#ffd28b';
        await wait(950);
        bad.style.background='#315889';await wait(700);
        const caret=document.createElement('span');
        caret.textContent='▏';bad.append(caret);
        const pos=rect(caret);
        move(pos.left,pos.top+pos.height/2);
        await wait(740);tap();bad.style.background='';
        await wait(550);
        paintExample(bad,code[1]+')');
        bad.style.borderBottom='2px solid #60dda6';
        err.textContent='✓ 실행할 수 있어요.';err.style.color='#7befc4';
        pointer.hidden=true;previous=null;
        await wait(1400);await playback();return;
      }
      const line=row(0,'▏');
      pointer.hidden=true;
      for(const c of ['b▏','ba▏']){line.textContent=c;await wait(360)}
      const option=label(line,'basic.pause');
      const r=rect(line);
      move(r.right-6,r.top+r.height/2);await wait(240);
      await press(option);option.remove();
      paintExample(line,'basic.pause(500)');await wait(720);
      const area=document.createRange();
      area.selectNodeContents(line);
      const b=area.getBoundingClientRect(),cy=b.top+b.height/2;
      move(b.left,cy);await wait(750);tap();
      line.style.backgroundImage='linear-gradient(#295691,#295691)';
      line.style.backgroundRepeat='no-repeat';
      line.style.backgroundOrigin='content-box';
      line.style.backgroundSize='0% 100%';
      const selection=line.animate([{backgroundSize:'0% 100%'},{backgroundSize:'100% 100%'}],{duration:1150,easing:'ease-in-out',fill:'forwards'});
      move(b.right,cy,1150);await wait(1500);
      async function menuAt(x,y,title){
        tap();await wait(240);
        const item=part('tourGhost',x+5,y+12,title);
        item.style.left=Math.min(x+5,a.right-rect(item).width-6)+'px';
        await press(item);item.remove();
      }
      await menuAt(b.right,cy,'복사');
      selection.cancel();line.style.backgroundImage='';
      const blank=row(1,'▏'),p=rect(blank);
      move(b.left,p.top+p.height/2);await wait(800);
      await menuAt(b.left,p.top+p.height/2,'붙여넣기');
      paintExample(blank,line.textContent);
      pointer.hidden=true;
    }
    async function putDemo(){
      const tray=$('#pouchTray'),ta=$('#pText'),a=rect(ta),b=rect(tray);
      if(!b.width)return;
      coverEditor();
      const top=Math.max(b.top+8,tray.closest('#side')?rect($('#modeTabs')).bottom+15:0);
      const mask=part('tourMask',b.left+2,Math.max(b.top+2,top-12));
      Object.assign(mask.style,{width:b.width-4+'px',height:Math.max(0,b.bottom-rect(mask).top-2)+'px'});
      const card=part('tourBlock',b.left+8,top,'⠿ 쉬기　0.5초');card.style.width=b.width-16+'px';
      // 주머니의 실제 버튼 모양과 배치를 사용한다. 시범에는 클릭 동작이나 중복 ID를 붙이지 않는다.
      const actions=$('#pouchTrayActions'), area=rect(actions);
      const bar=part('tourActions',area.width?area.left:b.left+8,0);
      Object.assign(bar.style,{display:'flex',gap:'4px',position:'absolute',width:(area.width||b.width-16)+'px'});
      let putCopy;
      for(const original of actions.querySelectorAll('button')){
        const copy=original.cloneNode(true), css=getComputedStyle(original);
        copy.removeAttribute('id');copy.removeAttribute('title');copy.disabled=false;
        for(const attr of ['padding','font','backgroundColor','border','borderRadius','color','lineHeight','whiteSpace'])copy.style[attr]=css[attr];
        Object.assign(copy.style,{flex:'1',minWidth:'0',boxSizing:'border-box',opacity:1});
        if(original.id==='pouchPut')putCopy=copy;
        bar.append(copy);
      }
      bar.style.top=(area.height?area.top:b.bottom-rect(bar).height-6)+'px';
      const trigger=putCopy||bar.lastElementChild;
      const filled=!!ta.value.trim();
      const start='Work(0,0,0,0,60,0,0,0,0,0,0,0,10)';
      const src=part('tourTyping',a.left+6,a.top+6);
      src.style.fontSize=Math.min(14,(a.width-26)/22)+'px';
      src.style.lineHeight='1.6';
      for(const cursor of filled?[false,true]:[false]){
        paintExample(src,filled?start+'\n\n복귀()':'');
        if(cursor){
          const caret=document.createElement('span');caret.textContent='▏';
          src.replaceChildren();
          paintExample(src,start+'\n');src.append(caret);
          src.insertAdjacentHTML('beforeend',window.paintStudioCode('\n복귀()'));
          caret.style.visibility='hidden';
          const target=rect(caret);
          move(target.left+1,target.top+target.height/2,900);
          await wait(1050);tap();caret.style.visibility='visible';await wait(900);
        }
        await press(trigger);
        if(filled){
          const end=label(trigger,'뒤에 붙이기',true),place=label(end,'커서 위치에 넣기',true);
          await press(cursor?place:end);place.remove();end.remove();
        }
        pointer.hidden=true;previous=null;
        const pause='basic.pause(500)';
        paintExample(src,filled?start+(cursor?'\n'+pause+'\n복귀()':'\n\n복귀()\n'+pause):pause);
        const added=src.querySelector('.hP');
        if(added)await spotlight(added);
        await wait(800);
        if(!cursor&&filled)await wait(400);
      }
    }
    // 실제 재생이나 USB 전송 없이 현재 설정에 맞춰 조작할 곳만 가리킨다.
    async function showRehearsal(){
      const visit=async (selector,click,text)=>{
        const el=$(selector);
        if(!el || !rect(el).height || signal.aborted)return;
        if(click && !el.disabled)await press(el);
        else {aim(el);await wait(720)}
        if(text){
          const hint=label(el,text,true);
          await wait(1050);hint.remove();
        }
      };
      while(!signal.aborted){
        reset();
        if(kind==='showSplit'||kind==='showSelect'){
          const r=rect($('#tlScroll')), y=Number($('#tlCv').dataset.sectionTop)||r.height*.42;
          const x=Math.min(r.right,rect($('#tlCv')).right)-Math.min(r.width,rect($('#tlCv')).width)*.4;
          const split=kind==='showSplit';
          const point=part('tourPoint',x,r.top+(split?(18+y-6)/2:y+9));
          point.style.cssText+=';width:2px;height:2px';
          if(split){
            const choice=part('tourGhost',Math.min(x,innerWidth-190),rect(point).top+5,'⌨ C 키 · 구간 나누기');
            await press(choice);choice.remove();
            const line=part('tourPoint',x,r.top);
            Object.assign(line.style,{width:'3px',height:(y+20)+'px',background:'#ffd166'});
            label(point,'구간 경계',true);
          }else{
            await press(point);
            await visit('#edPlay',true,'선택한 구간부터 재생');
          }
        }else if(kind==='showPause'){
          if(shown($('#codeBlocks'))){
            const r=rect($('#codeBlockList')),x=r.left+6,y=r.top+6;
            const bg=part('tourPoint',r.left,r.top);
            Object.assign(bg.style,{width:r.width+'px',height:Math.min(r.height,innerHeight-r.top)+'px',background:'#101927'});
            for(const [i,category,name] of [[0,'자세','앉았다 서기'],[1,'쉬기','쉬기'],[2,'이동','앞으로 걷기']]){
              const cat=$('#pouchMotionCategories [data-block-category="'+category+'"]');
              await press(cat);
              if(i!==1){
                const tile=part('tourGhost',x,Math.min(rect(cat).top,r.bottom-40),name);
                await press(tile);tile.remove();
              }
              const row=part('tourBlock',x,y+i*38,'⠿ '+name);
              row.style.width=(r.width-12)+'px';
              if(i===1)row.innerHTML+=' <span>0.5</span>초';
            }
            const field=bg.parentNode.querySelector('.tourBlock span');
            await press(field);field.style.background='#196da3';await wait(450);field.textContent='1';
          }else{
            const r=rect($('#pText')), code=part('tourPoint',r.left,r.top);
            Object.assign(code.style,{background:'#0d131c',width:r.width+'px',height:r.height+'px',font:'13px/24px monospace',padding:'8px',whiteSpace:'pre',overflow:'hidden'});
            paintExample(code,'Work(0,0,0,0,-30,0,0,0,0,0,0,0,10)\nbasic.pause(500)\n복귀()');
            code.innerHTML=code.innerHTML.replace('(500)','(<span>500</span>)');
            const field=code.querySelector('span');
            await press(field);field.style.background='#196da3';await wait(450);
            for(const value of ['1','10','100','1000']){
              field.textContent=value;await wait(140);
            }
            field.style.background='transparent';
          }
        }else if(kind==='showLoop'){
          await visit('#edRepeat',!$('#edRepeat').classList.contains('on'),'구간 반복 켜기');
          await visit('#edPlay',true,'반복 재생');
        }else if(kind==='showSlow'){
          if(!$('#edHalf').disabled)await visit('#edHalf',true,'절반 속도');
          else if(!$('#edThree').disabled)await visit('#edThree',true,'¾배');
          await visit('#edPlay',true,'천천히 재생');
        }else if(kind==='showSave'){
          await press($('#edProjName'));
          const title=label($('#edProjName'),'나의 첫 공연',true);
          await visit('#edSave',true);title.remove();
        }else if(kind==='showSend'){
          await visit('#edSendE',false,'바꾼 공연코드를 로봇에 저장');
        }else if(kind==='showMulti'){
          await visit('#mGuideBtn',false,'연결 순서를 3D로 보기');
        }else if(kind==='showFit'){
          for(const [key,msg] of [['pause','쉬는 시간'],['work','동작 속도'],['both','시간과 속도']]){
            const sel='#edFitLength [data-fit="'+key+'"]';
            if($(sel) && !$(sel).disabled)await visit(sel,false,msg);
          }
        }else if(kind==='showUsb'){
          await visit('#edRobotOn',!$('#edRobotOn').checked,'☑ 연결된 로봇도 함께');
        }else if(kind==='showStart'){
          await visit('#edRepeat',$('#edRepeat').classList.contains('on'),'구간 반복 끄기');
          await visit('#edOne',!$('#edOne').classList.contains('on'),'1배');
          await visit('#edStart',true,'처음으로');
          await visit('#edPlay',true,'시범 · 처음부터 재생');
        }else if(kind==='showSync'){
          await visit('#edDelay',false,'로봇 출발 시간');
          await visit('#beatEarly',false,'로봇이 늦게 출발할 때');
          await visit('#beatLate',false,'로봇이 빨리 출발할 때');
        }else{
          const on=$('#edPhys').classList.contains('on');
          await visit('#edPhys',!on,on?'물리 모드 켜짐':'물리 모드 켜기');
        }
        await wait(2100);
      }
    }
    async function run(){
      while(!signal.aborted){
        reset();
        const list=$('#codeBlockList'), cat=$('#pouchMotionCategories [data-block-category="이동"]');
        const r=rect(list||box), x=r.left+10, y=Math.max(r.top+10,rect($('#modeTabs')).bottom+8), w=Math.min(325,r.width-22);
        function block(top,name){
          const b=part('tourBlock',x,top,'⠿　'+name);
          b.style.width=w+'px';
          return b;
        }
        if(kind==='range'||kind==='zero'){
          for(const number of box.querySelectorAll('.cTxt .tourNumber'))await spotlight(number);
        } else if(kind==='edit' && w>0){
          const h=Math.min(46,(r.height-20)/3);
          const row=(i,name,value)=>{
            const b=block(y+i*h,name);
            b.style.height=(h-6)+'px';
            const speed=document.createElement('span'), close=document.createElement('span');
            speed.textContent=value;close.textContent='×';
            b.append(speed,close);
            return [b,speed,close];
          };
          const [,speed]=row(0,'앞으로 걷기','1배');
          const [pose]=row(1,'앉았다 서기','1배');
          const [pause,,del]=row(2,'쉬기','0.5초');
          const px=x+w*.35,py=y+2.5*h;
          move(x+w*.75,y+h);
          await wait(400);move(px,py);await wait(700);tap();
          pause.style.zIndex='1';pause.style.outline='2px solid #77c5ff';
          await wait(250);
          pause.animate([{transform:'translate(0,0)'},{transform:'translate(6px,-'+h+'px)'}],{duration:950,easing:'ease-in-out',fill:'forwards'});
          move(px+6,py-h,950);
          await wait(320);
          pose.animate([{transform:'none'},{transform:'translateY('+h+'px)'}],{duration:380,fill:'forwards'});
          const line=part('tourInsert',x,y+h-5);line.style.width=w+'px';
          await wait(980);line.remove();pause.style.outline='';
          pause.getAnimations().forEach(a=>a.cancel());pause.style.top=(y+h)+'px';
          await wait(650);aim(speed);await wait(700);tap();
          speed.style.background='#276bc2';speed.style.outline='2px solid #ffd56d';
          await wait(450);
          for(const v of ['0','0.','0.5']){speed.textContent=v+'▏';await wait(320);}
          speed.textContent='0.5';speed.style.background='';
          await wait(1100);speed.style.outline='';aim(del);await wait(700);
          del.style.background='#b93042';await wait(400);tap();
          pause.animate([{opacity:1},{opacity:0,transform:'translateX(15px)'}],{duration:250,fill:'forwards'});
          await wait(270);pause.remove();
          pose.animate([{transform:'translateY('+h+'px)'},{transform:'none'}],{duration:350,fill:'forwards'});
          move(x+w*.6,y+h*2.4);
        } else if(kind==='pick' && cat && w>0){
          const c=rect(cat);
          move(x+Math.min(w/2,125),y+Math.min(130,r.height*.6));
          await wait(350);aim(cat);await wait(700);tap();
          const menu=part('tourChoices',r.left,Math.max(r.top,c.top));
          menu.style.width=(r.width-4)+'px';
          menu.style.maxHeight=(r.height-4)+'px';
          window.robotClipLibrary.fill('이동',menu,({name})=>{
            const item=document.createElement('span');item.textContent=name;return item;
          });
          const tile=[...menu.children].find(e=>e.textContent==='앞으로 걷기');
          if(!tile)return;
          await wait(420);aim(tile);await wait(710);tap();
          const t=rect(tile), dest=y+Math.min(r.height-62,Math.max(66,r.height*.42));
          const ghost=part('tourGhost',t.left,t.top,tile.textContent);
          menu.style.opacity='.18';
          await wait(260);
          const dx=x+Math.min(40,w*.15)-t.left, dy=dest-t.top;
          ghost.animate([{transform:'translate(0,0)'},{transform:'translate('+dx+'px,'+dy+'px)'}],{duration:1150,easing:'ease-in-out',fill:'forwards'});
          move(t.left+dx+t.width*.56,dest+t.height*.55,1150);
          await wait(450);menu.remove();
          const line=part('tourInsert',x,dest-4);
          line.style.width=w+'px';
          await wait(900);tap();ghost.remove();line.remove();
          const placed=block(dest,'앞으로 걷기');
          placed.animate([{transform:'scale(.94)'},{transform:'scale(1)'}],{duration:240});
          await wait(350);move(x+w*.84,dest+37);
        } else if((kind==='copy'||kind==='undo') && w>0){
          const first=block(y,'앞으로 걷기');
          move(x+w-20,y+80);await wait(350);
          if(kind==='copy'){
            await rightClick(first);
            const menu=part('tourChoices',x+w*.28,y+40);
            menu.style.cssText+=';flex-direction:column;flex-wrap:nowrap;gap:3px;width:150px;padding:6px';
            let choice;
            ['동작 바꾸기','내 블록으로 저장','복사','복제하기','붙여넣기','모두 지우기'].forEach(n=>{const it=document.createElement('span');it.textContent=n;menu.append(it);if(n==='복제하기')choice=it});
            await wait(500);aim(choice);await wait(710);choice.style.outline='2px solid #ffda76';choice.style.background='#664917';tap();await wait(350);menu.remove();
            block(y+44,'앞으로 걷기');
            await wait(800);await rightClick(first);
            const save=label(first,'내 블록으로 저장');await press(save);save.remove();
            const field=label(first,'블록 이름 ▏');await press(field);
            for(const c of ['내','내 걸','내 걸음']){field.textContent=c+'▏';await wait(360)}
            const ok=label(field,'저장');await press(ok);field.remove();ok.remove();
            await press($('#pouchMyBlocks'));
            label(first,'🧩 내 걸음');
          }else{
            const other=block(y+44,'앉았다 서기');
            aim($('#pouchUndo'));await wait(740);tap();other.hidden=true;
            await wait(700);aim($('#pouchRedo'));await wait(740);tap();other.hidden=false;
          }
        } else if(kind==='type'||kind==='error')await editorDemo();
        else if(kind==='insert')await putDemo();
        else if(kind==='play')await playback();
        else if(kind==='pose'){
          await dragFoot();await press($('#pocketAddPose'));block(y,'내 자세');
          await wait(600);await press($('#pocketAddHome'));block(y+43,'기본 자세 담기');

        } else return;
        await wait(1550);
      }
    }
    // 조종 탭: «안 움직일 때» 확인 순서(번호·A+B·건전지·USB)를 위에서부터 하나씩 확인하는 모습
    // 전체 안내: 화면이 어떤 구역으로 나뉘는지 하나씩 짚어 준다
    async function layoutDemo(){
      const W=360, H=200, {left,top,fw,fh}=floorSpot(W,H);
      const pn=part('tourFloor',left,top);
      pn.style.cssText+=';width:'+fw+'px;height:'+fh+'px;background:#141d30;border:2px solid #5a86d6;border-radius:12px;box-shadow:0 8px 24px #000a;overflow:hidden';
      const zone=(id,x,y,w,h,label,extra)=>'<g class="z'+id+'"><rect class="zr" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" fill="#1d2944" stroke="#3b4d78" stroke-width="2"/>'
        +'<text x="'+(x+w/2)+'" y="'+(id===3?y+22:y+h/2+5)+'" text-anchor="middle" fill="#cfe0ff" font-size="13" font-weight="700">'+label+'</text>'+(extra||'')+'</g>';
      const chips=['🧭','🎮','🎯','📤'].map((c,i)=>'<text x="'+(150+i*40)+'" y="31" font-size="15">'+c+'</text>').join('');
      pn.innerHTML='<svg width="'+fw+'" height="'+fh+'" viewBox="0 0 '+W+' '+H+'" style="display:block">'
        +zone(1,10,10,100,40,'🔧 🎚 🎮 ⌨ …')
        +zone(2,10,56,100,106,'왼쪽 도구')
        +zone(3,120,40,230,122,'3D 로봇','<g transform="translate(235,118)"><rect x="-24" y="-12" width="48" height="24" rx="6" fill="#2b4a86"/><g stroke="#9fb7e6" stroke-width="4" stroke-linecap="round"><line x1="-22" y1="-10" x2="-36" y2="-22"/><line x1="22" y1="-10" x2="36" y2="-22"/><line x1="-22" y1="10" x2="-36" y2="22"/><line x1="22" y1="10" x2="36" y2="22"/></g></g>')
        +zone(4,120,10,230,26,'','')+chips
        +'<rect x="0" y="166" width="'+W+'" height="34" fill="#0b1222cc"/><text class="cap" x="'+(W/2)+'" y="188" text-anchor="middle" fill="#fff" font-size="15" font-weight="700"></text></svg>';
      const q=c=>pn.querySelector(c), cap=q('.cap');
      const lit=id=>{for(let i=1;i<=4;i++){const r=q('.z'+i+' .zr');r.setAttribute('stroke',i===id?'#ffd166':'#3b4d78');r.setAttribute('fill',i===id?'#2a3b63':'#1d2944')}};
      const steps=[[1,'① 위쪽 왼쪽 — 탭: 할 일을 골라요'],[2,'② 왼쪽 — 그 탭의 도구예요'],[3,'③ 가운데 — 3D 로봇이에요'],[4,'④ 위쪽 줄 — 안내·자세·미션·자랑']];
      while(!signal.aborted){
        for(const [id,t] of steps){if(signal.aborted)break;lit(id);cap.textContent=t;await wait(1900)}
        lit(0);cap.textContent='';await wait(500);
      }
    }
    // 자바스크립트 안내: for 반복 — r 이 0,1,2,3 으로 늘어나며 한 번씩 돈다
    async function loopDemo(){
      const W=360, H=200, {left,top,fw,fh}=floorSpot(W,H);
      const pn=part('tourFloor',left,top);
      pn.style.cssText+=';width:'+fw+'px;height:'+fh+'px;background:#141d30;border:2px solid #5a86d6;border-radius:12px;box-shadow:0 8px 24px #000a;overflow:hidden';
      let slots='';for(let i=0;i<4;i++)slots+='<g transform="translate('+(34+i*78)+',100)"><rect class="sl'+i+'" width="64" height="44" rx="10" fill="#1d2944" stroke="#3b4d78" stroke-width="2"/><text class="sn'+i+'" x="32" y="29" text-anchor="middle" font-size="16" font-weight="800" fill="#6b7ba0">'+(i+1)+'번째</text></g>';
      pn.innerHTML='<svg width="'+fw+'" height="'+fh+'" viewBox="0 0 '+W+' '+H+'" style="display:block">'
        +'<text x="'+(W/2)+'" y="30" text-anchor="middle" fill="#cfe0ff" font-size="14" font-family="monospace">for (let r = 0; r &lt; 4; r++)</text>'
        +'<rect x="125" y="42" width="110" height="38" rx="10" fill="#27324d" stroke="#6e86b8" stroke-width="2"/><text class="rv" x="'+(W/2)+'" y="68" text-anchor="middle" fill="#ffd166" font-size="22" font-weight="800">r = 0</text>'
        +slots
        +'<rect x="0" y="166" width="'+W+'" height="34" fill="#0b1222cc"/><text class="cap" x="'+(W/2)+'" y="188" text-anchor="middle" fill="#fff" font-size="15" font-weight="700"></text></svg>';
      const q=c=>pn.querySelector(c), cap=q('.cap'), rv=q('.rv');
      while(!signal.aborted){
        for(let i=0;i<4;i++){q('.sl'+i).setAttribute('fill','#1d2944');q('.sl'+i).setAttribute('stroke','#3b4d78');q('.sn'+i).setAttribute('fill','#6b7ba0')}
        rv.textContent='r = 0';cap.textContent='r 이 0 부터 시작해요';await wait(1200);
        for(let r=0;r<4&&!signal.aborted;r++){
          rv.textContent='r = '+r;cap.textContent='4보다 작아요 → { } 안을 실행!';
          q('.sl'+r).setAttribute('fill','#215a3c');q('.sl'+r).setAttribute('stroke','#4ade80');q('.sn'+r).setAttribute('fill','#eafff2');
          await wait(1100);
          if(r<3){cap.textContent='r++ → 1 이 더해져요';await wait(700)}
        }
        rv.textContent='r = 4';cap.textContent='4는 4보다 작지 않아요 → 끝! (총 4번)';await wait(2000);
      }
    }
    // 자바스크립트 안내: neo.color 세 숫자가 빨강·초록·파랑 밝기
    async function rgbDemo(){
      const W=360, H=200, {left,top,fw,fh}=floorSpot(W,H);
      const pn=part('tourFloor',left,top);
      pn.style.cssText+=';width:'+fw+'px;height:'+fh+'px;background:#141d30;border:2px solid #5a86d6;border-radius:12px;box-shadow:0 8px 24px #000a;overflow:hidden';
      const bars=[['빨강','#ff5a5f'],['초록','#4ade80'],['파랑','#5aa8ff']].map((b,i)=>'<g transform="translate(18,'+(46+i*34)+')"><text x="0" y="14" fill="#cfe0ff" font-size="13" font-weight="700">'+b[0]+'</text><rect x="46" y="2" width="150" height="16" rx="8" fill="#1d2944"/><rect class="b'+i+'" x="46" y="2" width="0" height="16" rx="8" fill="'+b[1]+'"/></g>').join('');
      pn.innerHTML='<svg width="'+fw+'" height="'+fh+'" viewBox="0 0 '+W+' '+H+'" style="display:block">'
        +'<text class="code" x="'+(W/2)+'" y="30" text-anchor="middle" fill="#cfe0ff" font-size="14" font-family="monospace"></text>'
        +bars+'<circle class="sw" cx="290" cy="92" r="40" fill="#0b1222" stroke="#6e86b8" stroke-width="3"/>'
        +'<rect x="0" y="166" width="'+W+'" height="34" fill="#0b1222cc"/><text class="cap" x="'+(W/2)+'" y="188" text-anchor="middle" fill="#fff" font-size="15" font-weight="700"></text></svg>';
      const q=c=>pn.querySelector(c), cap=q('.cap');
      const set=(r,g,b,t)=>{[r,g,b].forEach((v,i)=>q('.b'+i).setAttribute('width',String(150*v/255)));q('.sw').setAttribute('fill','rgb('+r+','+g+','+b+')');q('.code').textContent='neo.color('+r+', '+g+', '+b+')';cap.textContent=t};
      const list=[[255,0,0,'빨강만 켜면 빨간 불'],[0,255,0,'초록만 켜면 초록 불'],[0,0,255,'파랑만 켜면 파란 불'],[0,200,255,'섞으면 하늘색이에요'],[255,255,255,'모두 255 면 하양'],[0,0,0,'모두 0 이면 꺼져요']];
      while(!signal.aborted){
        for(const x of list){if(signal.aborted)break;set(...x);await wait(1500)}
      }
    }
    async function troubleDemo(){
      const W=360, H=200, {left,top,fw,fh}=floorSpot(W,H);
      const pn=part('tourFloor',left,top);
      pn.style.cssText+=';width:'+fw+'px;height:'+fh+'px;background:#141d30;border:2px solid #5a86d6;border-radius:12px;box-shadow:0 8px 24px #000a;overflow:hidden';
      const rows=[['🔢','LED 에 같은 번호'],['🅰🅱','A+B 로 확정 ✓'],['🔋','건전지는 새것'],['🔌','USB 는 끊기']];
      let g='';rows.forEach((r,i)=>{const y=14+i*38;
        g+='<g transform="translate(0,'+y+')"><rect x="14" y="0" width="332" height="32" rx="8" fill="#1d2944"/><text x="30" y="22" font-size="18">'+r[0]+'</text>'
         +'<text x="76" y="22" fill="#e6eeff" font-size="15" font-weight="700">'+r[1]+'</text>'
         +'<circle class="st'+i+'" cx="322" cy="16" r="11" fill="#39465f"/><text class="mk'+i+'" x="322" y="22" text-anchor="middle" font-size="16" font-weight="800" fill="#fff"></text></g>';});
      pn.innerHTML='<svg width="'+fw+'" height="'+fh+'" viewBox="0 0 '+W+' '+H+'" style="display:block">'+g
        +'<rect x="0" y="166" width="'+W+'" height="34" fill="#0b1222cc"/><text class="cap" x="'+(W/2)+'" y="188" text-anchor="middle" fill="#fff" font-size="15" font-weight="700"></text></svg>';
      const q=c=>pn.querySelector(c), cap=q('.cap');
      const mark=(i,col,t)=>{q('.st'+i).setAttribute('fill',col);q('.mk'+i).textContent=t};
      while(!signal.aborted){
        rows.forEach((_,i)=>mark(i,'#39465f',''));
        cap.textContent='위에서부터 하나씩 확인해요';await wait(900);
        for(let i=0;i<rows.length&&!signal.aborted;i++){
          mark(i,'#ffd166','…');await wait(700);
          if(i===0){mark(i,'#ff5a5f','✕');cap.textContent='번호가 다르면 프로그램을 다시 넣어요';await wait(1500);mark(i,'#ffd166','…');await wait(500);cap.textContent='위에서부터 하나씩 확인해요';}
          mark(i,'#4ade80','✓');await wait(500);
        }
        cap.textContent='모두 ✓ 이면 움직여요!';await wait(2200);
      }
    }
    // 처음 안내: 마우스로 3D 화면을 돌리고·옮기고·확대하는 모습
    async function mouse3dDemo(){
      const W=360, H=200, {left,top,fw,fh}=floorSpot(W,H);
      const pn=part('tourFloor',left,top);
      pn.style.cssText+=';width:'+fw+'px;height:'+fh+'px;background:#141d30;border:2px solid #5a86d6;border-radius:12px;box-shadow:0 8px 24px #000a;overflow:hidden';
      let grid='';for(let g=0;g<=W;g+=30)grid+='<line x1="'+g+'" y1="0" x2="'+g+'" y2="'+H+'"/>';for(let g=0;g<=H;g+=30)grid+='<line x1="0" y1="'+g+'" x2="'+W+'" y2="'+g+'"/>';
      pn.innerHTML='<svg width="'+fw+'" height="'+fh+'" viewBox="0 0 '+W+' '+H+'" style="display:block">'
        +'<g stroke="#1f2b45" stroke-width="1">'+grid+'</g>'
        // 마우스
        +'<g transform="translate(40,28)"><rect width="76" height="112" rx="36" fill="#27324d" stroke="#6e86b8" stroke-width="2"/>'
        +'<path class="bl" d="M2 40 V36 A36 36 0 0 1 36 2 V44 Z" fill="#33415f"/><path class="br" d="M74 40 V36 A36 36 0 0 0 40 2 V44 Z" fill="#33415f"/>'
        +'<rect class="bw" x="33" y="12" width="10" height="26" rx="5" fill="#33415f" stroke="#6e86b8" stroke-width="1.5"/>'
        +'<line x1="2" y1="44" x2="74" y2="44" stroke="#6e86b8" stroke-width="1.5"/></g>'
        // 3D 화면
        +'<rect x="150" y="22" width="190" height="130" rx="10" fill="#0d1424" stroke="#3b4d78" stroke-width="2"/>'
        +'<g class="ob"><g transform="translate(245,87)"><rect x="-26" y="-14" width="52" height="28" rx="7" fill="#2b4a86"/>'
        +'<g stroke="#9fb7e6" stroke-width="5" stroke-linecap="round"><line x1="-24" y1="-12" x2="-38" y2="-24"/><line x1="24" y1="-12" x2="38" y2="-24"/><line x1="-24" y1="12" x2="-38" y2="24"/><line x1="24" y1="12" x2="38" y2="24"/></g></g></g>'
        +'<g class="ar" opacity="0"><path d="M170 50 A80 40 0 0 1 320 50" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/><polygon points="320,42 322,58 308,52" fill="#ffd166"/></g>'
        +'<rect x="0" y="166" width="'+W+'" height="34" fill="#0b1222cc"/><text class="cap" x="'+(W/2)+'" y="188" text-anchor="middle" fill="#fff" font-size="15" font-weight="700"></text></svg>';
      const q=c=>pn.querySelector(c), ob=q('.ob'), cap=q('.cap'), ar=q('.ar');
      const hot=(el,on)=>el.setAttribute('fill',on?'#ffd166':'#33415f');
      const say=t=>{cap.textContent=t}, lerp=(a,b,t)=>a+(b-a)*t;
      const tween=async(ms,fn)=>{const n=Math.max(2,Math.round(ms/40));for(let k=1;k<=n&&!signal.aborted;k++){const f=k/n;fn(f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2);await wait(ms/n)}};
      const view=(rot,dx,dy,sc)=>ob.setAttribute('transform','translate('+(245+dx)+','+(87+dy)+') rotate('+rot+') scale('+sc+') translate(-245,-87)');
      const bl=q('.bl'), br_=q('.br'), bw=q('.bw');
      while(!signal.aborted){
        view(0,0,0,1);[bl,br_,bw].forEach(e=>hot(e,false));ar.setAttribute('opacity','0');
        say('오른쪽 버튼을 누르고 끌면 돌아가요');hot(br_,true);ar.setAttribute('opacity','1');
        await wait(500);await tween(1500,t=>view(lerp(0,55,t),0,0,1));await tween(1200,t=>view(lerp(55,-30,t),0,0,1));await tween(700,t=>view(lerp(-30,0,t),0,0,1));
        hot(br_,false);ar.setAttribute('opacity','0');await wait(500);
        say('휠을 누르고 끌면 옮겨져요');hot(bw,true);
        await wait(400);await tween(1200,t=>view(0,lerp(0,40,t),lerp(0,-14,t),1));await tween(1400,t=>view(0,lerp(40,-40,t),lerp(-14,14,t),1));await tween(700,t=>view(0,lerp(-40,0,t),lerp(14,0,t),1));
        hot(bw,false);await wait(500);
        say('휠을 굴리면 커지고 작아져요');
        for(let r=0;r<2&&!signal.aborted;r++){hot(bw,true);await tween(700,t=>view(0,0,0,lerp(1,1.6,t)));hot(bw,false);await wait(250);hot(bw,true);await tween(900,t=>view(0,0,0,lerp(1.6,.6,t)));hot(bw,false);await wait(250);}
        await tween(500,t=>view(0,0,0,lerp(.6,1,t)));
        await wait(900);
      }
    }
    // 조종 탭: 조종기와 로봇의 «우리 번호» 가 같아야 명령이 전해지는 모습
    async function numberDemo(){
      const W=360, H=200, {left,top,fw,fh}=floorSpot(W,H);
      const pn=part('tourFloor',left,top);
      pn.style.cssText+=';width:'+fw+'px;height:'+fh+'px;background:#141d30;border:2px solid #5a86d6;border-radius:12px;box-shadow:0 8px 24px #000a;overflow:hidden';
      const dev=(x,name,cls)=>'<g transform="translate('+x+',34)"><rect width="100" height="84" rx="12" fill="#222c44" stroke="#5a6f9c" stroke-width="2"/>'
        +'<rect x="14" y="12" width="72" height="42" rx="6" fill="#0a0f1c"/><text class="'+cls+'" x="50" y="46" text-anchor="middle" fill="#ff4d5e" font-size="34" font-weight="800" font-family="ui-monospace,Consolas,monospace">5</text>'
        +'<circle class="'+cls+'A" cx="26" cy="68" r="10" fill="#39465f"/><circle class="'+cls+'B" cx="74" cy="68" r="10" fill="#39465f"/>'
        +'<g font-size="13" font-weight="800" text-anchor="middle" fill="#fff" stroke="#0b1222" stroke-width="3" paint-order="stroke" font-family="system-ui,sans-serif"><text x="26" y="73">A</text><text x="74" y="73">B</text></g>'
        +'<text x="50" y="106" text-anchor="middle" fill="#cfe0ff" font-size="14" font-weight="700">'+name+'</text></g>';
      pn.innerHTML='<svg width="'+fw+'" height="'+fh+'" viewBox="0 0 '+W+' '+H+'" style="display:block">'
        +dev(20,'🎮 조종기','nc')+dev(240,'🤖 로봇','nr')
        +'<g class="msg" opacity="0"><line x1="124" y1="76" x2="236" y2="76" stroke="#5cc8ff" stroke-width="4" stroke-dasharray="8 6" stroke-linecap="round"/><polygon points="236,68 252,76 236,84" fill="#5cc8ff"/></g>'
        +'<g class="no" opacity="0"><text x="180" y="86" text-anchor="middle" font-size="40" fill="#ff5a5f" font-weight="800">✕</text></g>'
        +'<g class="ok" opacity="0"><text x="180" y="62" text-anchor="middle" font-size="26" fill="#4ade80" font-weight="800">✓</text></g>'
        +'<rect x="0" y="166" width="'+W+'" height="34" fill="#0b1222cc"/><text class="cap" x="'+(W/2)+'" y="188" text-anchor="middle" fill="#fff" font-size="15" font-weight="700"></text></svg>';
      const q=c=>pn.querySelector(c), nc=q('.nc'), nr=q('.nr'), cap=q('.cap'), msg=q('.msg'), no=q('.no'), ok=q('.ok');
      const set=(el,o)=>el.setAttribute('opacity',o), say=t=>{cap.textContent=t};
      const press=async el=>{el.setAttribute('fill','#ffd166');await wait(350);el.setAttribute('fill','#39465f')};
      while(!signal.aborted){
        nc.textContent='5';nr.textContent='3';[msg,no,ok].forEach(e=>set(e,0));
        say('조종기 5번, 로봇 3번 — 번호가 달라요');await wait(1600);
        set(msg,1);await wait(700);set(no,1);say('다르면 명령이 전해지지 않아요');await wait(1800);
        set(msg,0);set(no,0);say('로봇 번호를 5번으로 맞춰요');
        for(const v of ['4','5']){nr.textContent=v;await wait(650)}
        await wait(500);say('둘 다 A+B 를 눌러 확정해요');
        await Promise.all([press(q('.ncA')),press(q('.ncB')),press(q('.nrA')),press(q('.nrB'))]);
        await wait(500);
        say('번호가 같으면 말이 통해요!');set(msg,1);set(ok,1);await wait(2600);
      }
    }
    // 조종 탭: 바닥에 그려지는 선·점(안정 영역·무게중심·미끄러짐·이동선)을 위에서 본 그림으로 차례로 보여 준다
    async function floorDemo(){
      const W=360, H=200, {left,top,fw,fh}=floorSpot(W,H);
      const pn=part('tourFloor',left,top);
      pn.style.cssText+=';width:'+fw+'px;height:'+fh+'px;background:#141d30;border:2px solid #5a86d6;border-radius:12px;box-shadow:0 8px 24px #000a;overflow:hidden';
      let grid='';for(let g=0;g<=W;g+=30)grid+='<line x1="'+g+'" y1="0" x2="'+g+'" y2="'+H+'"/>';for(let g=0;g<=H;g+=30)grid+='<line x1="0" y1="'+g+'" x2="'+W+'" y2="'+g+'"/>';
      pn.innerHTML='<svg width="'+fw+'" height="'+fh+'" viewBox="0 0 '+W+' '+H+'" style="display:block"><g stroke="#243250" stroke-width="1">'+grid+'</g>'
        +'<polyline class="tr" fill="none" stroke="#5cc8ff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" points="" opacity="0"/>'
        +'<g class="rb"><rect x="-30" y="-24" width="60" height="48" rx="10" fill="#2b4a86" opacity=".85"/>'
        +'<polygon class="pg" points="" fill="#4ade8030" stroke="#4ade80" stroke-width="3" opacity="0"/>'
        +'<circle class="f0" r="6" fill="#4ade80" opacity="0"/><circle class="f1" r="6" fill="#4ade80" opacity="0"/><circle class="f2" r="6" fill="#4ade80" opacity="0"/><circle class="f3" r="6" fill="#4ade80" opacity="0"/>'
        +'<circle class="cg" r="10" fill="#ffe08a" stroke="#fff" stroke-width="2" opacity="0"/></g>'
        +'<rect x="0" y="166" width="'+W+'" height="34" fill="#0b1222cc"/><text class="cap" x="'+(W/2)+'" y="188" text-anchor="middle" fill="#fff" font-size="15" font-weight="700"></text></svg>';
      const q=c=>pn.querySelector(c), rb=q('.rb'), pg=q('.pg'), cg=q('.cg'), tr=q('.tr'), cap=q('.cap');
      const F=[[-62,-34],[62,-34],[-62,34],[62,34]].map((v,k)=>({v,e:q('.f'+k)}));
      F.forEach(f=>{f.e.setAttribute('cx',f.v[0]);f.e.setAttribute('cy',f.v[1])});
      pg.setAttribute('points',[0,1,3,2].map(k=>F[k].v.join(',')).join(' '));
      const GREEN='#4ade80',YEL='#ffd166',RED='#ff5a5f';
      const tint=c=>{pg.setAttribute('stroke',c);pg.setAttribute('fill',c+'30')};
      const at=(tx)=>rb.setAttribute('transform','translate('+tx+',90)');
      const dot=(x,y)=>{cg.setAttribute('cx',x);cg.setAttribute('cy',y)};
      const say=t=>{cap.textContent=t};
      const tween=async(ms,fn)=>{const n=Math.max(2,Math.round(ms/40));for(let k=1;k<=n&&!signal.aborted;k++){const f=k/n;fn(f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2);await wait(ms/n)}};
      const lerp=(a,b,t)=>a+(b-a)*t;
      while(!signal.aborted){
        at(180);tint(GREEN);dot(0,0);tr.setAttribute('opacity','0');tr.setAttribute('points','');
        pg.setAttribute('opacity','0');cg.setAttribute('opacity','0');F.forEach(f=>{f.e.setAttribute('opacity','0');f.e.setAttribute('fill',GREEN)});
        say('① 발이 땅에 닿은 곳');
        for(const f of F){f.e.setAttribute('opacity','1');await wait(280)}
        await wait(300);say('초록 도형 = 안전 구역(안정 영역)');pg.setAttribute('opacity','1');await wait(1700);
        say('② 큰 점 = 몸의 중심(무게중심)');cg.setAttribute('opacity','1');
        await tween(900,t=>dot(lerp(0,34,t),lerp(0,10,t)));await tween(1000,t=>dot(lerp(34,-30,t),lerp(10,-12,t)));await tween(700,t=>dot(lerp(-30,0,t),lerp(-12,0,t)));
        say('도형 안에 있으면 안전해요');await wait(1300);
        say('도형 밖으로 나가면 위험!');
        await tween(1900,t=>{dot(lerp(0,8,t),lerp(0,-62,t));const d=Math.abs(lerp(0,-62,t));tint(d>38?RED:d>26?YEL:GREEN)});
        await wait(900);
        await tween(800,t=>{dot(lerp(8,0,t),lerp(-62,0,t));const d=Math.abs(lerp(-62,0,t));tint(d>38?RED:d>26?YEL:GREEN)});tint(GREEN);
        say('③ 발의 작은 점이 빨강 = 미끄러져요');
        for(let r=0;r<3&&!signal.aborted;r++){F[1].e.setAttribute('fill',RED);F[1].e.setAttribute('r','9');await wait(380);F[1].e.setAttribute('fill',YEL);F[1].e.setAttribute('r','7');await wait(260)}
        F[1].e.setAttribute('fill',RED);F[1].e.setAttribute('r','9');await wait(900);
        F[1].e.setAttribute('fill',GREEN);F[1].e.setAttribute('r','6');await wait(500);
        say('④ 하늘색 선 = 로봇이 지나온 길');
        await tween(600,t=>at(lerp(180,70,t)));
        const pts=[];tr.setAttribute('opacity','1');
        await tween(2600,t=>{const x=lerp(70,290,t),y=90+Math.sin(t*6.5)*14;at(x);pts.push(x.toFixed(1)+','+y.toFixed(1));tr.setAttribute('points',pts.join(' '));rb.setAttribute('transform','translate('+x+','+y+')');});
        await wait(1500);
      }
    }
    // 보정 탭: 화면 로봇의 다리를 좌우로 끌어 서보 값이 바뀌는 모습 (실제 값은 건드리지 않는다)
    async function calDragDemo(joint=0){
      const cv=$('#cv'); if(!cv)return;
      const cr=rect(cv);
      let x=cr.left+cr.width*.55, y=cr.top+cr.height*.45, nm=['허리','허벅지','무릎'][joint], base=70, idx=-1;
      let D0=null;
      try{ D0=curD.slice(); }catch(e){}
      try{
        const it=items.find(i=>i.obj.visible&&legTagOf(i.name)&&legGroup(i.name)===joint);
        if(it){ try{ idx=JAXES[legTagOf(it.name)].m[joint]; }catch(e){}const c=new THREE.Box3().setFromObject(it.obj).getCenter(new THREE.Vector3()).project(camera);
          x=cr.left+(c.x+1)/2*cr.width; y=cr.top+(1-c.y)/2*cr.height;}
      }catch(e){}
      const dot=part('tourGhost',x-14,y-14);
      dot.style.cssText+=';width:28px;height:28px;padding:0;border-radius:50%;border:3px solid #ffd166;background:#ffd16655;box-shadow:0 0 12px #ffd166aa;opacity:0';
      const tag=part('tourGhost',x+26,y-52,'');
      tag.style.opacity='0';
      const show=v=>{tag.textContent=nm+' 서보 · '+v+'°'};
      // 화면 로봇의 다리도 실제로 같이 움직인다 (끝나면 원래 자세로)
      const pose=v=>{ if(idx<0||!D0)return; try{ const D=D0.slice(); D[idx]=D0[idx]+(v-base)*2.4; applyD(D); }catch(e){} };
      const restore=()=>{ if(D0){ try{ applyD(D0); }catch(e){} } };
      signal.addEventListener('abort',restore,{once:true});
      const slide=async(from,to,v0,v1,ms)=>{
        const n=Math.max(2,Math.round(ms/60));
        for(let k=1;k<=n&&!signal.aborted;k++){
          const f=k/n,e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2;
          dot.style.transform=(joint===0?'translateX(':'translateY(')+(from+(to-from)*e)+'px)';
          tag.style.transform=(joint===0?'translateX(':'translateY(')+(from+(to-from)*e)+'px)';
          const v=v0+(v1-v0)*e; show(Math.round(v)); pose(v); await wait(ms/n);
        }
      };
      if(!signal.aborted){
        dot.style.transform='';tag.style.transform='';show(base);
        dot.style.opacity='1';tag.style.opacity='1';
        await wait(600);
        const ring=part('tourClick',x-13,y-13);
        ring.animate([{transform:'scale(.3)',opacity:1},{transform:'scale(1.7)',opacity:0}],{duration:450}).onfinish=()=>ring.remove();
        await wait(400);
        await slide(0,-70,base,base-6,900); await wait(350);
        await slide(-70,70,base-6,base+6,1300); await wait(350);
        await slide(70,0,base+6,base,800); await wait(500);
        dot.style.opacity='0';tag.style.opacity='0';restore();
        await wait(900);
        dot.remove(); tag.remove();
        signal.removeEventListener('abort',restore);
        if(!signal.aborted) calDragDemo((joint+1)%3);
      }
    }
    {      // «애니메이션 줄이기» 설정이어도 시범은 보여 준다 — 안내가 시범 없이 글만 나오면 어떤 동작인지 알기 어렵다
      if(kind==='loop')loopDemo();else if(kind==='rgb')rgbDemo();if(kind==='layout')layoutDemo();else if(kind==='trouble')troubleDemo();else if(kind==='mouse3d')mouse3dDemo();else if(kind==='number')numberDemo();else if(kind==='floor')floorDemo();else if(kind==='calDrag')calDragDemo();else if(kind.startsWith('show'))showRehearsal();else if(['args','returnCode','rangeCode'].includes(kind))motorDemo();else if(lines)highlight();else run();
    }
    const stop=()=>{$('#pText').closest('.taWrap').classList.remove('tourSimulating');abort.abort();timers.forEach(clearTimeout);timers.clear();reset();sheet?.remove();sample?.remove();layer.remove();};
    // 실제 입력을 시작하면 시범이 학생 작업을 가리지 않게 즉시 치운다.
    const keepOnTouch=['mouse3d','layout','number','trouble'].includes(kind);      // 그림 칸만 쓰는 시범은 학생이 화면을 직접 만져 봐도 계속 보여 준다 (3D 돌려 보며 따라 하기)
    const interrupt=e=>{if(keepOnTouch&&!(e.type==='input'&&e.target===$('#pText')))return;if((e.type==='input'&&e.target===$('#pText'))||(e.isTrusted&&!box.contains(e.target)))stop()};
    for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,interrupt,{capture:true,signal});
    return stop;
  }
  const angleGuide = textMode => [
    { example:textMode?'rangeCode':'range', exampleText:textMode?'Work(0,0,0,0,60,0,0,0,0,0,0,0,10)\nWork(0,0,0,0,40,0,0,0,0,0,0,0,10)':null, sel: textMode?'#pText':'.runInfoRow', mode: 'code', w: 375,
      txt: '<b>모터 각도 계산하기</b><br>로봇 모터는 0°~180°까지만 돌 수 있어요.<br>' +
        (textMode ? '지금 각도에 Work 숫자를 더했을 때' : '지금 각도에 블록 각도를 더했을 때') +
        ' 그 범위를 넘지 않게 정해요.' },
    { example:textMode?'returnCode':null, art:textMode?'':'basepose', snippet:textMode?'Work(0,0,0,0,60,0,0,0,0,0,0,0,10)\nWork(0,0,0,0,-60,0,0,0,0,0,0,0,10)':null, sel: textMode?'#pText':'.runInfoRow', mode: 'code', w: 375,
      txt: '<b>기본 자세로 돌아가기</b><br>' +
        (textMode
          ? '움직인 각도의 합이 0이 돼야 기본 자세로 돌아와요(+60° 뒤엔 −60°).<br><small>한 번에 돌아가려면 <code>복귀()</code>를 써요.</small>'
          : '움직인 각도를 0으로 되돌려야 기본 자세가 돼요.<br>코드에 넣으려면 «↺ 기본 자세 담기»를 눌러요. <small>(위 «↺ 기본 자세»는 화면만 되돌려요.)</small>') }
  ];

  TOURS.code = [
    { example: "pick", sel: '#pouchBox', mode: 'code', pouch: true,
      txt: () => log(4, '실전 출동', '') + '<b>코드 주머니</b><br>«이동»을 눌러 «앞으로 걷기»를 오른쪽으로 끌어 놓아요. 로봇은 위에서 아래로 차례로 움직여요.' },
    ...[
      [['이동','자세','표현','묘기','안무','미션'], '로봇 움직이기', '걷기부터 인사, 춤까지 여러 동작이 있어요. «구조 동작»에는 임무에 쓰는 동작이 모여 있어요.'],
      [['불빛','표정·LED'], '빛과 표정으로 표현하기', '«불빛»은 로봇의 조명 색을 바꿔요. «표정·LED»는 얼굴에 표정이나 그림을 보여 줘요.'],
      [['쉬기','반복','입력'], '움직임 조절하기', '«쉬기»는 잠시 멈추고, «반복»은 같은 동작을 되풀이해요. «입력»으로 소리나 터치에 반응하게 할 수 있어요.'],
      [['내 블록','동작 사전'], '동작 저장하고 활용하기', '«내 블록»에서 저장한 동작을 꺼내요. «동작 사전»에서 미리 보고 주머니에 담아요.']
    ].map(([names,title,body])=>{
      const [sel,...also]=names.map(name=>'#pouchMotionCategories button[data-block-category="'+name+'"]');
      return {sel,also,mode:'code',pouch:true,category:true,txt:'<b>'+title+'</b><br>'+body};
    }),
    { sel: '#codeBlockList', mode: 'code', pouch: true, example:"edit",
      txt: '<b>블록 하나가 동작 하나예요</b><br>블록을 끌어 순서를 바꾸고, 숫자로 속도를 바꾸거나 ×로 지워요. «🎯 미션»에서 직접 연습해요.' },
    { sel:'#slotBox', mode:'code', open:['#slotDet'], txt:'<b>내 코드를 진짜 로봇에 넣기</b><br>코드 칸을 고르고 «⬇ 칸에 담기»로 컴퓨터에 저장해요. «🤖 로봇에 넣기»를 누르면 저장한 모든 칸이 진짜 로봇에 들어가요.' },
    { example:'play', sel: '#pRun', mode: 'code', txt: '<b>실행과 일시정지</b><br>«▶ 실행»을 누르면 맨 위 블록부터 시작해요. «⏸ 일시정지»로 멈춘 뒤 «▶ 계속»을 누르면 이어서 움직여요.' },
    { sel: '#codeEditorModes [data-editor="text"]', mode: 'code',
      txt: () => '<b>글자 코드로도 고칠 수 있어요</b>' +
        '<br>«자바스크립트»를 눌러 글자 코드로 다리 각도와 쉬는 시간을 바꿔요.' +
        (window.RobotMissions?.active?.() ? '<br><small>미션 중에 전환하면 자유 작업으로 돌아가요.</small>' : '') },
    { sel: '#msnBtn', mode: 'code', last: true, pulse: true,
      txt: () => plain() ? '<b>미션에 도전해요!</b><br>위쪽 «🎯 미션»에서 문제를 하나씩 해결하며 블록 사용법을 익혀요.' : '<b>스피봇 구조대에 합류해요!</b><br>위쪽 «🎯 미션»에서 구조 임무를 하나씩 해결하며 블록 사용법을 익혀요.' }
  ];

  const canEdit = ta => document.body.dataset.mode === 'code' && ta && !ta.readOnly && !ta.disabled;
  TOURS.fixCode = [{ sel:'#pText', mode:'code', w:390,
    txt:'<b>오류가 난 줄 고치기</b><br>오류가 있으면 입력창 아래에 알려 줘요. 괄호 <code>( )</code>와 중괄호 <code>{ }</code>가 짝이 맞는지 보고 고친 뒤 다시 실행해요.' }];
  TOURS.signalCode = [{ sel:'#pText', mode:'code', w:390,
    txt:'<b>불빛을 켠 채 움직이기 (neo.play)</b><br><code>neo.play</code>로 불빛 효과를 켜고 그 아래에 동작을 넣어요. 끝나면 <code>neo.done("끄기")</code>로 꺼요.' }];
  TOURS.poseCode = [{ sel: '#pocketAddPose', pulse: true, also: ['#pocketAddHome'], mode: 'code', pouch: true, w: 400,
    txt: '<b>내가 만든 자세와 복귀()</b><br>화면 로봇의 네 발끝을 바깥으로 끌어요. «📸 자세 담기» 뒤에 «↺ 기본 자세 담기»를 누르면 돌아오는 동작(<code>복귀()</code>)이 담겨요.<br><small>자바스크립트에서는 «📥 넣기»로 입력창에 넣어요.</small>' }];
  TOURS.joinCode = [{ sel: '#pouchBox', mode: 'code', pouch: true, w: 400,
    txt: () => {
      const state = window.pouchGuideState?.();
      if (state?.inserted) return '<b>담은 동작이 입력창에 있어요</b><br>다시 넣으면 동작이 중복돼요. 실행해서 순서를 확인해요.';
      return '<b>동작을 이어 붙이기</b><br>' + (state?.filled ? '담은 동작의 순서를 확인해요.' : '코드 주머니에서 필요한 동작을 골라요.') +
        ($('#pText').value.trim() ? ' «📥 넣기» → «뒤에 붙이기»를 누르면 기존 코드 뒤에 이어져요.' : ' «📥 넣기»로 글자 코드를 확인해요.');
    } }];
  TOURS.pro = [
    { example: "read", sel: '#pText', also: ['#codeEditorModes'], mode: 'code', w: 400, snippet: `// 앉았다가 0.5초 쉬고 일어나요
Work(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 10)
basic.pause(500)
Work(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 10)`,
      txt: '<b>블록을 자바스크립트로 읽기</b><br>한 블록이 여러 줄이어도 위에서 아래로 실행해요. <code>//</code> 뒤는 그 줄의 메모라서 건너뛰어요.' },
    { example: "args", sel: '#pText', also: ['#sumBadge'], mode: 'code', w: 410, snippet: `// 앞오른 다리를 들었다가(5번째 숫자) 다시 내려요
Work(0, 0, 0, 0, -60, 0, 0, 0, 0, 0, 0, 0, 10)
basic.pause(500)
Work(0, 0, 0, 0, 60, 0, 0, 0, 0, 0, 0, 0, 10)`,
      txt: '<b>Work의 숫자 13개</b><br>앞 12개는 모터 12개가 움직일 각도예요(0은 그대로). 마지막 숫자는 동작을 나눌 조각 수라 클수록 천천히 움직여요.' },
    ...angleGuide(true),
    { example: "loop", sel: '#pText', mode: 'code', w: 420, focusLine: 0, snippet: `for (let r = 0; r < 4; r++) {
  Work(0, 0, 0, 0, -30, 0, 0, 0, 0, 0, 0, 0, 10)
  Work(0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 10)
  basic.pause(300)
}`,
      txt: '<b>반복 블록은 for문이에요</b><br><code>r</code>은 몇 번째인지 세는 숫자예요(0, 1, 2, 3 → 총 4번). 횟수를 바꾸려면 4만 다른 숫자로 고쳐요.' },
    { example: "wait", sel: '#pText', mode: 'code', w: 390, focusLine: 2, snippet: `// 앞다리를 든 채 1초 쉬고 내려요
Work(0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 10)
basic.pause(1000)
Work(0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 10)`,
      txt: '<b>쉬는 동안 자세가 유지돼요</b><br><code>basic.pause(1000)</code>은 앞다리를 든 채 1초 쉬어요. 500으로 바꾸면 0.5초 쉬어요.' },
    { example: "home", sel: '#pText', mode: 'code', w: 400, focusLine: 2, snippet: `Work(0, 0, 0, 0, -30, 0, 0, 0, 0, 0, 0, 0, 10)
basic.pause(500)
복귀()`,
      txt: '<b>Work와 복귀()</b><br><code>Work</code>는 지금 자세에서 정한 각도만큼 움직여요. <code>복귀()</code>는 모든 모터를 기본 자세로 돌려요.' },
    { example: "rgb", sel: '#pText', mode: 'code', w: 410, snippet: `// 불빛을 켜고 다리를 들었다가 불을 꺼요
neo.color(0, 200, 255)
Work(0, 0, 0, 0, -60, 0, 0, 0, 0, 0, 0, 0, 8)
basic.pause(500)
Work(0, 0, 0, 0, 60, 0, 0, 0, 0, 0, 0, 0, 8)
neo.color(0, 0, 0)`,
      txt: '<b>불빛 색을 정하는 세 숫자</b><br><code>neo.color</code>의 세 숫자는 차례로 빨강, 초록, 파랑의 밝기예요. 각각 0~255로 정하고 모두 0이면 꺼져요.' },
    { example: "type", sel: '#pText', mode: 'code', w: 400,
      txt: '<b>자동완성과 오른쪽 클릭</b><br><code>ba</code>를 쓰고 <code>basic.pause</code>를 고르면 괄호와 숫자도 채워져요. 오른쪽 클릭으로 «복사»와 «붙여넣기»를 해요.' },
    { get example(){return !window.pouchGuideState?.().inserted ? 'insert' : null}, sel: '#pText', mode: 'code', pouch: true, w: 405,
      txt: () => {
        const state = window.pouchGuideState?.();
        const intro = state?.inserted ? '' : '«📥 넣기»로 블록을 글자 코드로 옮겨요.';
        const insert = state?.inserted ? '이미 입력창에 있어요. 또 넣으면 같은 동작이 하나 더 생겨요.' :
          $('#pText').value.trim() ? '«뒤에 붙이기»는 맨 끝에, «커서 위치에 넣기»는 누른 줄 아래에 넣어요.' :
          '입력창이 비어 있으면 바로 들어가요.';
        return '<b>주머니에서 입력창으로</b><br>' + (intro ? intro + '<br>' : '') + insert;
      } },
    { sel:'#slotBox', mode:'code', open:['#slotDet'], txt:'<b>내 코드를 진짜 로봇에 넣기</b><br>코드 칸을 고르고 «⬇ 칸에 담기»로 컴퓨터에 저장해요. «🤖 로봇에 넣기»를 누르면 저장한 모든 칸이 진짜 로봇에 들어가요.' },
    { example: "error", sel: '#pRun', mode: 'code', last: true, w: 395,
      txt: '<b>오류를 고치고 실행하기</b><br>오류가 있으면 입력창 아래에 알려 줘요. 예: <code>basic.pause(500</code> → 끝에 <code>)</code>가 빠졌어요.' }
  ];

  const videoSong = () => $('#ytLive')?.hidden === false;
  const hasSong = () => videoSong() || (!!$('#edAudio')?.src && !$('#edAudio').error);
  const musicChoice = [
    {sel:'#shSecMusic',mode:'show',open:['#shSecMusic'],
      txt:'<b>공연할 음악을 골라요</b><br>«음악 파일»이나 «연습곡»에서 곡을 골라요. 유튜브에서 곡의 일부만 쓰려면 다음으로 넘어가요.',
      go:{label:'음악 파일',click:'#edFileBtn'}},
    {sel:'#ytChoose',mode:'show',open:['#shSecMusic'],
      txt:'<b>유튜브 구간 고르기</b><br>① 영상 주소를 붙여 넣고 재생해요. ② 원하는 시작과 끝에서 각각 «현재 위치로»를 눌러요(최대 3분). ③ «불러오기»를 눌러요.',
      go:{label:'▶ YouTube 불러오기',click:'#ytChoose'}}
  ];
  function showTour(){
    if(!hasSong())return [
      ...musicChoice,
      {sel:'#practiceSong',mode:'show',open:['#shSecMusic'],pulse:true,
        txt:'<b>🥁 연습 박자 불러오기</b><br>곡이 없어도 «연습곡 → 박자만 30초»로 연습할 수 있어요.'},
      {sel:'#shSecEd',mode:'show',open:['#shSecEd'],
        txt:'<b>구간과 클립이란?</b><br><b>구간</b>은 노래를 나눈 한 토막, <b>클립</b>은 그 구간에 넣는 동작 코드예요.'},
      {sel:'#shSecEd',tip:'#cutWhy',mode:'show',open:['#shSecEd'],
        txt:'<b>왜 나눌까요?</b>'},
      {sel:'#shSecMusic',mode:'show',example:'showTimeline',last:true,
        txt:'<b>음악을 불러오면 시간표가 생겨요</b><br>한 칸이 한 구간이에요.'+
          '<div class="tourTimeline" style="display:flex;background:#233e65;border-radius:6px;overflow:hidden;margin-top:8px">'+
          ['걷기','점프','인사'].map(label=>'<span style="flex:1;text-align:center;padding:6px;background:#21655f;color:white;border:1px solid #a2efe0">'+label+'</span>').join('')+'</div>'}
    ];
    const video=videoSong();
    const steps=TOURS.show.filter(step=>!video || !['#shSecSend','#shTimeDet','#shSecMulti'].includes(step.sel));
    if(video){
      const split=steps.find(st=>st.example==='showSplit');
      if(split)steps[steps.indexOf(split)]={...split,txt:'<b>✂ 구간과 클립</b><br>영상에는 소리 모양(파형)이 없어요. 음악을 듣다가 바뀌는 곳에서 <kbd>C</kbd> 키를 누르면 구간이 나뉘어요. 오른쪽 클릭으로도 나눌 수 있어요.'};
      steps[0]={sel:'#ytChoose',mode:'show',open:['#shSecMusic'],
        txt:'<b>공연의 시작점</b><br>영상에서 고른 시작점이 시간표의 0초예요. «YouTube 구간 변경»에서 시작과 끝을 다시 정해요.'};
      steps[steps.findIndex(step=>step.sel==='#shSecSave')]={sel:'#shSecSave',mode:'show',open:['#shSecSave'],
        txt:'<b>공연 저장하기</b><br>«💾 목록에 저장»을 누르면 영상 주소와 구간, 동작 코드가 남아요. 다음에 음악을 들으려면 인터넷이 필요해요.'};
    }
    if(steps.some(step=>step.sel==='#edRepeat')){
      const after=steps.findIndex(step=>step.sel==='#edRepeat')+1;
      steps.splice(after,0,{sel:'#shTl',mode:'show',example:'showSlow',txt:'<b>천천히 듣기</b><br>재생을 멈추고 ¾배나 ½배로 들어 봐요. 코드는 그대로예요.'+(video?'<br>영상에서 지원하는 속도만 선택할 수 있어요.':'')});
      const fit=$('#edFitLength');
      const timing=[
        {sel:'#edOffM1',mode:'show',open:['#shSecEd','#edOffHere'],pulse:true,
          also:['#edOffM2','#edOffP2','#edOffP1','#edOffHere'],
          txt:'<b>클립 시작 미세 조정</b><br>−를 누르면 조금 일찍, +를 누르면 조금 늦게 시작해요.'}
      ];
      if(fit && !fit.hidden)timing.push(
        {sel:'#edFitLength',mode:'show',pulse:true,
          txt:'<b>⏱ 구간에 맞추기</b><br>여기를 눌러 동작 길이를 구간에 맞춰요.'},
        {sel:'#fitPanel',mode:'show',open:['#edFitLength'],example:'showFit',
          txt:'<b>어떻게 맞출까요?</b><br>«쉬기만»은 쉬는 시간, «속도만»은 동작 속도를 바꿔요. «함께»는 둘 다 바꿔요.'});
      else timing.push({sel:'#shTl',mode:'show',
        txt:'<b>⏱ 구간에 맞추기</b><br>구간에 먼저 동작을 넣으면 나타나요.'});
      steps.splice(after+1,0,...timing);
    }
    const play=steps.findIndex(step=>step.sel==='#edPlay');
    const rehearsal=steps.findIndex(step=>step.sel==='#shMisBtn');
    steps.splice(play>=0?play:(rehearsal>=0?rehearsal:steps.length),play>=0?1:0,
      {sel:'#edRobotOn',mode:'show',ring:'label',example:'showUsb',
        txt:'<b>USB로 한 대와 공연하기</b><br>USB로 로봇을 꽂고 «연결»을 눌러요. «④ 로봇에 공연코드 넣기» 안의 «🤖 로봇에 공연코드 넣기»를 누른 뒤 «🔌 연결된 로봇도 함께»를 켜요.'},
      {sel:'#edPlay',mode:'show',example:'showStart',w:360,
        txt:'<b>음악에 맞춰 출발하기</b><br>«🔁 구간 반복»을 끄고 «1배»를 골라요. «⏮»를 누른 뒤 «▶ 재생»을 눌러요.'+
          (video?'<br><small>영상이 최대 2초 먼저 나올 수 있어요.</small>':'')},
      {sel:'#edDelay',mode:'show',open:['#shSecSend','#shTimeDet'],example:'showSync',
        txt:'<b>로봇 출발 시간을 맞춰요</b><br>첫 동작부터 늦으면 «0.1초 먼저», 빠르면 «0.1초 늦게»를 눌러요.'},
      {sel:'#edPhys',mode:'show',example:'showPhysics',
        txt:'<b>로봇이 균형을 잘 잡나요?</b><br>재생을 멈추고 «⚖️ 물리 모드»를 켜요. 화면에서 발이 미끄러지거나 몸이 기우는지 살펴봐요.'});
    if(video){
      steps.push({sel:'#galSend',mode:'show',txt:'<b>친구들과 공연 나누기</b><br>반 링크로 들어가 «📤 자랑»에서 작품 제목을 적고 «작품 보내기»를 눌러요.<br><small>선생님 승인이 필요할 수 있어요.</small>'},
        {sel:tabBtn('gallery'),mode:'show',last:true,txt:'<b>친구의 공연 바꿔 보기</b><br>«갤러리 → 우리 반 → 공연»에서 «가져와서 편집»을 눌러요. 복사본을 바꿔도 원래 작품은 그대로예요.'});
    }
    return steps;
  }
  TOURS.show = [
    { sel: '#shSecMusic', mode: 'show', open: ['#shSecMusic'], txt: '<b>🎵 음악에 어울리는 동작</b><br>음악을 들으며 로봇이 어떻게 움직일지 떠올려요. 북소리에 맞춰 한 걸음씩 걷는 건 어때요?' },
    { sel: '#tlScroll', mode: 'show', example:'showSplit', txt: '<b>✂ 구간과 클립</b><br>음악을 듣다가 바뀌는 곳에서 <kbd>C</kbd> 키를 누르면 구간이 나뉘어요. 오른쪽 클릭으로도 나눌 수 있어요. 구간에 넣는 로봇 동작을 클립이라고 해요.' },
    { sel: '#tlFine', mode: 'show', w: 400, txt: '<b>🔎 조금씩 맞추기</b><br><kbd>←</kbd> <kbd>→</kbd> 빨간 선을 한 칸(0.05초)씩 옮겨요.<br><kbd>↑</kbd> <kbd>↓</kbd> 앞뒤 구간 경계로 가요.<br><kbd>Ctrl</kbd>+<kbd>←</kbd> <kbd>→</kbd> 구간 경계를 한 칸씩 옮겨요.<br><small>Shift를 같이 누르면 다섯 칸씩 움직여요.</small>' },
    { sel: '#shTl', mode: 'show', example:'showSelect', txt: '<b>시간표 읽는 법</b><br>가로는 시간이고 한 칸이 한 구간이에요. 구간을 고르고 «▶ 재생»을 누르면 그곳부터 들려요.' },
    { sel: '#pText', mode: 'show', w: 390, example:'showPause', blockTxt: '<b>동작 사이의 쉬기</b><br>«쉬기» 블록의 0.5초를 1초로 바꿔요. 다음 동작이 0.5초 늦게 시작돼요.', txt: '<b>동작 사이의 쉬기를 바꿔요</b><br>코드 주머니의 «쉬기»를 «📥 넣기»로 넣어요.<br><code>basic.pause(500)</code>의 500을 1000으로 바꾸면 다음 동작이 0.5초 늦어져요.' },
    { sel: '#edRepeat', mode: 'show', example:'showLoop', txt: '<b>🔁 구간 반복</b><br>고른 구간을 계속 들려줘요.<br>• 동작이 노래보다 늦으면 앞의 «쉬기»를 줄여요.<br>• 동작이 노래보다 빠르면 앞의 «쉬기»를 늘려요.' },
    { sel: '#shSecSave', mode: 'show', example:'showSave', open: ['#shSecSave'], txt: '<b>💾 공연 저장하기</b><br>공연 이름을 적어 «💾 목록에 저장»을 누르면 다음에 불러올 수 있어요. 곡까지 파일에 담으려면 위쪽 «💾 저장» 옆 «▾»에서 «음원도 함께 저장»을 확인하고 «💾 저장»을 눌러요.' },
    {sel:'#shSecSend',mode:'show',open:['#shSecSend'],example:'showSend',txt:'<b>공연 준비</b><br>«🤖 로봇에 공연코드 넣기»로 안무를 먼저 저장해요. 재생하면 로봇이 음악에 맞춰 스스로 움직여요.'},
    { sel: '#shSecMulti', mode: 'show', example:'showMulti', open: ['#shSecMulti'], txt: '<b>🤖🤖 여러 대 공연</b><br>로봇마다 같은 공연 코드를 넣어요.<br>① USB로 시작: 조종기를 꽂아 번호를 맞춘 뒤 «▶ 공연 시작»을 눌러요.<br>② 손으로 시작: «조종기를 손으로 눌러 시작»을 열고 «⏱ 3초 뒤 음악 시작» 뒤 0초에 B를 2번 눌러요.' },
    { sel: '#shMisBtn', mode: 'show', last: true, w: 350, txt: '<b>마지막 리허설</b><br>위쪽 «🎯 미션»에서 안무를 만들어요. «🔁 구간 반복»을 끄고 «⏮»와 «▶ 재생»을 차례로 눌러 전체를 확인해요.' }
  ];

  TOURS.gallery = [
    {sel:'#galTabs',mode:'gallery',txt:'<b>누구의 작품을 볼까요?</b><br>우리 반과 우리 학교 작품은 선생님이 알려 준 링크로 들어오면 볼 수 있어요.'},
    {sel:'#galKinds',mode:'gallery',skipIfHidden:true,txt:'<b>🤖 동작 · 🎭 공연</b>'},
    {sel:'#galList',mode:'gallery',skipIfHidden:true,txt:'<b>마음에 드는 작품을 써 봐요</b><br>친구의 원래 작품은 그대로예요.'},
    {sel:'#galDevice',mode:'gallery',txt:'<b>💾 내 공연 보관함</b>'},
    {sel:'#galBrag',mode:'gallery',last:true,txt:'<b>✨ 내 작품 자랑하기</b><br>우리 반 갤러리로 보내요.<br><small>선생님이 확인한 뒤에 보일 수 있어요.</small>'}
  ];

  TOURS.lab = [
    { sel: '#labAsk', mode: 'lab', open: ['#labSec'], txt: '<b>🔬 궁금한 그림을 눌러요</b><br>진짜 로봇 없이 화면 속에서 마음껏 실험해요.' },
    { sel: '#pcode', mode: 'lab', txt: '<b>⌨ 살펴볼 동작</b><br>코드 탭에서 만든 동작이 여기에 보여요. 비어 있으면 코드 탭에서 만들거나 예제로 해 봐요.' },
    { sel: '#pLoad', mode: 'lab', txt: '<b>🩺 내 동작 살펴보기</b><br>누르면 어느 모터가 가장 힘든지 로봇 몸에 표시해 줘요. 동작을 고치고 다시 재면 달라져요.' }
  ];

  if ($('#libTab')) TOURS.all.splice(TOURS.all.findIndex(s=>s.sel==='#bFeedback'),0,{sel:'#libTab',always:true,txt:'<b>📁 자료</b><br>조립 영상과 프로그램은 여기서 받아요.'});
  /* 설계 안내: 긴 문장 대신 움직이는 그림과 한 줄씩 (그림은 design_show.js 의 DesignPics) */
  const dzPics = (...list) => '<div class="dzTour' + (list.length > 3 ? ' four' : '') + '">' + list.map(([name, words]) => '<figure>' + (typeof DesignPics === 'undefined' ? '' : DesignPics.pic(name)) + '<figcaption>' + words + '</figcaption></figure>').join('') + '</div>';
  const dzLines = (...list) => '<div class="dzLines">' + list.map(([key, words]) => '<b>' + key + '</b><span>' + words + '</span>').join('') + '</div>';
  if ($('#designPanel') && window.DESIGN_TAB_OFF!==true) TOURS.design = [
    {sel:'#dzDesk',mode:'design',txt:()=>'<b>🧰 모양 주머니</b><br>여기서 모양을 꺼내 로봇 다리를 만들어요.'+dzPics(['take','모양을 누르고<br>판에 놓아요'],['sketch','손으로 그려도<br>돼요'])+'<small>왼쪽의 «발끝», «꾸미기»를 누르면 다른 모양이 나와요.</small>'},
    {sel:'#dzMine',mode:'design',skipIfHidden:true,txt:()=>'<b>🦿 내 다리</b><br>꺼낸 모양이 여기에 모여요.'+dzLines(['이름','누르면 그 모양을 골라요'],['👁','잠깐 숨겨요'],['🔓','안 움직이게 잠가요'])},
    {sel:'#dzView',mode:'design',txt:()=>'<b>✋ 모양 바꾸기</b><br>먼저 모양을 한 번 눌러요. 그다음 끌어 봐요.'+dzPics(['size','<b>흰 점</b><br>가로·세로'],['high','<b>하늘색 점</b><br>높이'],['lift','<b>주황 화살표</b><br>위로 띄우기'],['turn','<b>굽은 화살표</b><br>돌리기'])+'<small>다른 쪽에서 보려면 글자가 적힌 <b>방향 상자</b>를 끌어요.</small>'},
    {sel:'#dzLook',mode:'design',skipIfHidden:true,txt:()=>'<b>👀 보이는 것 고르기</b><br>비쳐 보이는 서보모터와 원래 다리는 견주어 보라고 있는 거예요.<br>가려서 안 보이면 여기를 눌러 <b>«내 다리만 보기»</b>를 골라요.'},
    {sel:'#dzEditBar',mode:'design',skipIfHidden:true,txt:()=>'<b>🧩 한 번에 하기</b><br>모양을 고르면 단추가 켜져요.'+dzLines(['복제','똑같은 것을 하나 더'],['그룹','두 개를 골라 하나로 묶기'],['거울','좌우·앞뒤·위아래로 뒤집기'],['정렬','줄 맞추기'])+'<small>빈 곳에서 끌면 여러 개를 한꺼번에 골라요. 자 모양 단추로는 길이를 재요.</small>'},
    {sel:'#dzProps',mode:'design',skipIfHidden:true,txt:()=>'<b>🎛 고른 모양 바꾸기</b>'+dzPics(['bore','<b>구멍</b><br>파내기'],['many','<b>여러 개 놓기</b><br>줄지어 늘리기'])+'<small>모서리를 둥글게 깎거나, 크기를 숫자로 적을 수도 있어요.</small>'},
    {sel:'#supD',mode:'design',skipIfHidden:true,txt:()=>'<b>🏗 서포트 표시</b><br>공중에 뜬 곳은 기둥(서포트)으로 받쳐야 뽑을 수 있어요.'+dzPics(['prop','기둥이 생겨요'],['scar','떼면 자국이 남아요'])+'그래서 <b>서포트가 안 생기게</b> 만드는 게 중요해요.<br>여기가 <b>초록</b>이면 잘하고 있는 거예요!'},
    {sel:'#liveD',mode:'design',skipIfHidden:true,txt:()=>'<b>⚖ 무게와 💪 튼튼함</b><br>고칠 때마다 숫자가 바로 바뀌어요.'+dzPics(['strong','발끝을 밀면 휘어요'],['small','구멍은 작게 여러 개'])+'<b>가벼우면서 튼튼하게!</b> 누르면 힘든 곳이 노랗거나 붉게 보여요.'},
    {sel:'#shelfBox',mode:'design',skipIfHidden:true,txt:()=>'<b>📸 설계 모아 두기</b><br>모양을 바꾸기 전에 사진처럼 모아 둬요. 언제든 다시 꺼내 견줄 수 있어요.'+dzLines(['꺼내기','그 설계로 돌아가기'],['설계 카드 받기','과제로 낼 한 장'])},
    {sel:'#dzFlow',mode:'design',txt:()=>'<b>➡ 이 순서로 해요</b>'+dzLines(['① 설계','모양 만들기'],['② 점검','잘 맞고 튼튼한지 보기'],['③ 끼워 보기','로봇에 달고 걸어 보기'],['④ 출력','3D 프린터 파일 받기'])+'<b>파란 단추</b>를 누르면 다음으로 가요.'}
  ];
  TOURS.lib = [
    { sel: '#libSec', mode: 'lib', open: ['#libSec'], txt: '<b>📁 자료</b><br>조립 영상과 프로그램(.hex)을 받아요.<br>우리 모둠 조종기의 신호를 받도록 모둠 번호가 든 프로그램을 로봇에 넣어요.' + teacherGalleryButton },
    { sel: '#libList a[data-team-hex="show-preview/robot_firmware.hex"]', mode: 'lib', txt: '<b>로봇 프로그램 (.hex)</b>을 눌러 받아요.<br>① 로봇용 마이크로비트를 USB로 꽂아요.<br>② «내 PC»에 뜨는 MICROBIT 폴더에 받은 .hex 파일을 끌어다 놓아요.' },
    { sel: '#libHexTeam', mode: 'lib', txt: '<b>모둠 번호를 확인해요.</b><br>번호가 바뀌면 조종기와 로봇 프로그램을 다시 받아 각각 넣어요.' },
    ...(navigator.serviceWorker && window.isSecureContext ? [
      { sel: '#libOffline', mode: 'lib', txt: '<b>📶 인터넷 없이 쓰게 담아 두기</b><br>인터넷이 될 때 눌러 화면 파일을 이 브라우저에 담아 둬요.<br>다운로드 폴더에는 파일이 생기지 않아요.' }
    ] : [])
  ];

  TOURS.teacherGallery = [
    { sel: '#cv', center: true, w: 410, txt: '<b>선생님용 갤러리 준비</b><br><b>① 교사용 시트 만들고 웹 앱 배포</b><br>수업 전에 설치 안내를 열어 주세요. 구글 시트에 코드를 한 번 붙여 넣고 웹 앱으로 배포해요.<br>' + gallerySetupLink + '<br><a href="gallery-setup/gallery-manual.pdf" target="_blank" rel="noopener">교사용 매뉴얼 PDF</a>' },
    { sel: '#cv', center: true, w: 410, txt: '<b>② 반별 링크로 학생 화면 확인</b><br>1) 시트에 반을 등록하고 «갤러리 → 반별 링크·QR»을 열어요.<br>2) 링크는 해당 반에만 전달해요.<br>3) 시크릿 창에서 열어 «우리 반»과 «우리 학교»를 확인해요.' },
    { sel: '#cv', center: true, w: 410, txt: '<b>③ 작품을 반·학교에 공개</b><br>1) «갤러리 → 관리 화면 열기»에서 🤖 동작과 🎭 공연 접수를 확인해요.<br>2) «반에 보이기» 또는 «학교에 보이기»를 선택해요.<br>3) 학생 화면에서 선택한 범위에 작품이 보이는지 확인해요.<br>' + gallerySetupLink }
  ];

  /* ---------------- 안내 실행 ---------------- */
  let activeBox = null, activeEnd = null, activeOpener = null;      // activeEnd: 열려 있는 안내의 리스너 해제·데모 되돌리기 함수 — 새 안내를 켤 때 먼저 부른다 (공통검토 #20)
  function openParents(el) { for (let p = el && el.parentElement; p; p = p.parentElement) { if (p.tagName === 'DETAILS' && !p.open) p.open = true; } }
  const shown = el => !!(el && !el.closest('[inert]') && getComputedStyle(el).visibility !== 'hidden' && (el.offsetParent !== null || el.getClientRects().length));
  const stepTarget = S => {
    if (S.blockTxt && document.body.classList.contains('codeCanvasAvailable') && !shown($('#codeBlocks')) && $('#pouchBox')?.hidden !== false) $('#pouchDock')?.click();      // 닫아 둔 주머니(블록 편집기)를 열어 안내
    return S.blockTxt && shown($('#codeBlocks')) ? $('#codeBlocks') : $(S.sel);
  };
  function canShow(S) {
    const el = stepTarget(S);
    if (!el) return false;
    if (S.center || S.pouch || S.always) return true;      // 글자 화면·주머니 창은 이 단계에서 우리가 열어 주므로 지금 숨어 있어도 건너뛰지 않는다
    const cm = curTab(), diffMode = !!(S.mode && S.mode !== cm);
    const collapsedSide = Boolean(el.closest('#side') && $('#app').classList.contains('sideClosed'));
    if (!diffMode && shown(el)) return true;
    for (let p = el; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      if (diffMode) {
        if (p.dataset && p.dataset.mode && p.dataset.mode.split(' ').includes(S.mode)) continue;
        if (S.mode === 'gallery' && (p.id === 'galWin' || (p.id === 'galBody' && $('#galWin') && $('#galWin').classList.contains('fold')))) continue;
        if (S.mode === 'show' && p.id === 'shTl') continue;
        if (p.id === 'playBar' && /^(code|lab|gallery)$/.test(S.mode)) continue;
        if (p.id === 'bar' && S.mode !== 'lib') continue;
      } else {
        if (S.mode === 'gallery' && (p.id === 'galWin' || (p.id === 'galBody' && $('#galWin') && $('#galWin').classList.contains('fold')))) continue;
      }
      if (p.hidden) return false;
      const cs = getComputedStyle(p);
      if (cs.display === 'none' || (cs.visibility === 'hidden' && !(collapsedSide && p.closest('#side')))) return false;
    }
    return true;
  }

  const textEditor = () => $('#codeEditorModes [data-editor="text"]')?.getAttribute('aria-pressed') === 'true';
  const guideFor = tab => tab === 'code' && textEditor() ? 'pro' : tab;
  function start(name, at) {
    window.dispatchEvent(new Event('studio:guide'));
    name = guideFor(name);
    if (!TOURS[name]) name = 'all';
    const reading = name === 'pro' && window.RobotMissions?.active?.();
    const steps = reading ? TOURS.pro.map(step => ({...step, go:null, snippet:null,
      exampleText: step.snippet||step.exampleText
    })) : name === 'show' ? showTour() : TOURS[name];
    if (!steps) return;
    const startMode = (typeof MODE !== 'undefined' && MODE.cur) || document.body.dataset.mode;
    const previousOpener = activeBox && activeOpener;
    if (activeBox) { try { if (activeEnd) activeEnd(); } catch (e) { } activeBox.remove(); activeBox = null; activeEnd = null; }
    document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing', 'coachPulse'));
    const opener = activeOpener = previousOpener?.isConnected ? previousOpener : document.activeElement;      // 안내를 닫으면 키보드 초점을 여기로 돌려준다 (공통검토 #25)
    const box = document.createElement('div'); box.id = 'coach'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '사용 안내'); document.body.appendChild(box); activeBox = box;
    let openedSide = false, openedFold = false, restorePouch = null;
    const keep = { code: $('#pText') ? $('#pText').value : '', after: null, demo: false };
    const studentCode = cur => {
      if (keep.after == null || cur === keep.code) return cur;
      if (cur === keep.after) return keep.code;
      const rows = cur.split('\n'), i = rows.indexOf(keep.line);
      if (i >= 0) rows.splice(i, 1);
      return rows.join('\n');
    };
    const restore = () => { if (!keep.demo) return; keep.demo = false; window.__tourDemo = false; window.__studentCode = null;
      try { if (keep.mode && typeof MODE !== 'undefined' && MODE.cur !== keep.mode && typeof setMode === 'function') setMode(keep.mode, true); } catch (e) { }      // 시연한 탭(코딩)으로 먼저 돌아가서 되돌린다 — 공연 탭에서 누르면 공연 클립을 덮어썼다 (공통검토 #138)
      try { const ta = $('#pText');
        if (ta) {
          const cur = ta.value;
          if (keep.after != null) ta.value = studentCode(cur);
          if (keep.after != null || cur !== keep.code) ta.dispatchEvent(new Event('input'));
        }
        keep.after = null; if (typeof POSE !== 'undefined') { POSE.base = null; POSE.insertW = null; } ensureFlat(); applyD(new Array(12).fill(0)); angRefresh(true); poseOutput(); } catch (e) { } };
    let k = Math.max(0, Math.min(steps.length - 1, at | 0)), dir = 1, busy = false, curPlace = null; const skipped = new Set();      // 건너뛴 숨은 단계 · 전환 중(busy) 플래그
    const place = () => {
      if (!curPlace || !document.body.contains(box)) return;
      const { S, el, ringEl } = curPlace;
      const bw = Math.max(0, Math.min(S.w || 320, innerWidth - 16));
      box.style.width = bw + 'px';
      box.style.maxHeight = Math.max(80, innerHeight - 16) + 'px';
      const target = S.example==='pose' ? $('#pouchBox') : (S.ring === 'label' ? ringEl : el);
      const els = [target].concat((S.also || []).map(s => $(s)).filter(Boolean)).filter(e => e && document.contains(e));
      if (!els.length) return;
      const rs = els.map(e => e.getBoundingClientRect());
      const r = { left: Math.min(...rs.map(a => a.left)), top: Math.min(...rs.map(a => a.top)), right: Math.max(...rs.map(a => a.right)), bottom: Math.max(...rs.map(a => a.bottom)) }; r.width = r.right - r.left; r.height = r.bottom - r.top;      // 가리킬 요소가 여럿이면 모두 감싼 네모를 기준으로 말풍선을 놓는다
      const bh = box.offsetHeight || 120;
      const pb = !S.center && target.closest ? target.closest('#playBar, .playBar') : null;
      if(S.example==='insert' && !$('#side').contains($('#pouchTray')))r.right=Math.max(r.right,$('#pouchTray').getBoundingClientRect().right);
      let x, y;
      if (S.center) { x = r.left + r.width / 2 - bw / 2; y = r.top + r.height * 0.55 - (S.last ? 80 : 0); box.className = 'cCenter'; }
      else if (pb) { const pbTop = Math.min(r.top, pb.getBoundingClientRect().top); x = r.left + r.width / 2 - bw / 2; y = pbTop - bh - 12; box.className = 'cAbove'; }
      else { const fold = $('#sideFold')?.getBoundingClientRect(); x = r.right + 12; if (fold?.width && $('#side').contains(target)) x = Math.max(x, fold.right + 8);      /* 왼쪽 창 접기 단추를 가리지 않게 */ y = r.top + r.height / 2 - bh / 2; box.className = 'cRight'; if (x + bw > innerWidth - 8) { x = Math.max(8, r.left); y = r.bottom + 10; box.className = 'cBelow'; if (y + bh > innerHeight - 8 && r.top - bh - 10 >= 8) { y = r.top - bh - 10; box.className = 'cAbove'; } } }      // 아래에 자리가 없으면 위로 — 공연 시간표처럼 큰 것을 가리지 않게 (공통검토 #39)
      box.style.left = Math.max(8, Math.min(innerWidth - bw - 8, x)) + 'px'; box.style.top = Math.max(8, Math.min(innerHeight - bh - 8, y)) + 'px';
    };
    const sideEl = $('#side');
    const onMove = e => { if (!busy && curPlace) { if(e.type==="resize")fitGuidePouch(); place(); } };
    const onPageHide = () => { clearExample(); if (!keep.demo) return; restore(); try { if (typeof window.__flushDraft === 'function') window.__flushDraft(); } catch (e) { } };
    addEventListener('resize', onMove);
    if (sideEl) sideEl.addEventListener('scroll', onMove, { passive: true });
    addEventListener('pagehide', onPageHide, true);
    let stopExample, restoreExample, sample, closeTourPanel;
    const edits=new Map();
    function clearExample(){
      $('#pouchBox .pcBody')?.style.removeProperty('max-height');
      sample?.remove();sample=null;
      restoreExample?.();
    }
    const cleanup = () => {
      stopExample?.(); stopExample=null; clearExample(); closeTourPanel?.(); closeTourPanel=null;

      removeEventListener('studio:editor-change', onEditorChange); removeEventListener('studio:show-guide', onEditorChange);
      removeEventListener('click', onTabClick, true); modeWatch.disconnect();
      busy = false; curPlace = null;
      removeEventListener('resize', onMove);
      if (sideEl) sideEl.removeEventListener('scroll', onMove);
      removeEventListener('pagehide', onPageHide, true);
      restore();
      if (openedSide && !$('#app').classList.contains('sideClosed') && !$('#layoutSideToggle')?.hidden) $('#layoutSideToggle')?.click();
      if (openedFold && !$('#app').classList.contains('sideFolded')) $('#sideFold')?.click();
      restorePouch?.();
    };
    const onEditorChange = () => finish(false);
    addEventListener('studio:editor-change', onEditorChange); addEventListener('studio:show-guide', onEditorChange);
    /* 탭별 안내는 선생님·학생이 위쪽 탭을 직접 눌러 다른 탭으로 가면 끝낸다 (전체 안내는 단계가 탭을 옮기니 제외) */
    const onTabClick = e => { const b = e.target.closest?.('#modeTabs button[data-m],#libTab'); if (b && name !== 'all' && b.dataset.m !== curTab()) finish(false); };
    if (name !== 'all') addEventListener('click', onTabClick, true);
    /* 탭 단추 말고 «공연에 쓰기»·화살표 키로 탭이 바뀌어도 끝낸다 — 앞 탭의 말풍선이 남았다 (공통검토 #492) */
    const tourModes = new Set(steps.map(s => s.mode).filter(Boolean)); if (!tourModes.size) tourModes.add(startMode);
    const modeWatch = new MutationObserver(() => { if (activeBox === box && !tourModes.has(document.body.dataset.mode)) finish(false); });
    if (name !== 'all') modeWatch.observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
    activeEnd = cleanup;
    const finish = done => {
      const ae = document.activeElement, back = !ae || ae === document.body || box.contains(ae);
      box.remove(); activeBox = null; activeEnd = null; activeOpener = null; document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing', 'coachPulse')); cleanup();
      setSeen(name); if (name === 'all') { try { localStorage.setItem('robot_coach', '1'); } catch (e) { } }
      if (typeof setMode === 'function') setMode(done ? (name === 'all' ? 'asm' : (TABS[name] ? name : startMode)) : (curTab() || startMode), true);      // 건너뛰기·닫기는 지금 보던 탭에 그대로 둔다 (안내 도중 탭을 옮겨도 처음 화면으로 끌려가지 않게)
      paintBanner();
      if (back && opener && opener !== document.body && document.contains(opener) && opener.offsetParent !== null) { try { opener.focus({ preventScroll: true }); } catch (e) { } }
    };
    const demoAppend = () => {
      try {
        if (!ensureRobot() || window.RobotMissions?.active?.()) return;      // 미션 중에는 시연 줄을 넣지 않는다 — 학생 코드·채점이 꼬인다
        if (typeof PH !== 'undefined' && PH.on && typeof phOff === 'function') phOff(true); stopMotion(); ensureFlat(); if (!keep.demo) keep.mode = (typeof MODE !== 'undefined' && MODE.cur) || document.body.dataset.mode;      /* 물리 모드면 다리가 바로 되돌아가 시범이 안 보였다 (공통검토 #138) — // 였을 때 뒤 5문장이 주석이 돼 시연이 멈췄다 (#164) */ applyD(new Array(12).fill(0)); POSE.base = curD.slice(); if (typeof POSE !== 'undefined' && POSE.insertW != null) POSE.insertW = null; if (!keep.demo) { keep.code = $('#pText') ? $('#pText').value : keep.code; keep.after = null; } keep.demo = true; window.__tourDemo = true; window.__studentCode = studentCode;      // 시연 직전 코드를 보관 — 안내를 열 때 것으로 되돌려서 안내를 따라 쓴 코드가 사라졌다 (공통검토 #24)
        const d = curD.slice(); d[1] += 14; d[2] -= 10; d[4] += 14; d[5] -= 10; applyD(d); angRefresh(true); poseOutput();
        const myTok = demoTok; setTimeout(() => { if (activeBox !== box || !keep.demo || myTok !== demoTok) return; const b = $('#bAppendWork'); if (b && !b.disabled) { const ta2 = $('#pText'); if (!canEdit(ta2)) return; keep.code = ta2.value; keep.line = workLine() + ' // 안내 시연'; window.__tourLine = keep.line; try { b.click(); } finally { window.__tourLine = null; } keep.after = ta2 ? ta2.value : null; const t = box.querySelector('.cTxt'); if (t) { t.innerHTML = '<b>입력창에 한 줄 넣기</b><br>입력창에 <b>Work 한 줄</b>이 더해졌어요! 자세를 바꿀 때마다 «입력창에 한 줄 넣기»를 누르면 동작이 한 줄씩 쌓여요.<br><small>(안내가 끝나면 이 시연 줄만 지워져요 — 내가 쓴 줄은 남아요)</small>'; if (!busy && curPlace) place(); } } }, 1500);      // 단계를 옮길 때마다 바뀌는 표 — «이전» 뒤 «다음» 으로 같은 단계에 돌아와도 앞 예약은 무효 (공통검토 #24 보충)
      } catch (e) { }
    };
    let seq = 0, demoTok = 0;
    /* 사이드바가 길어서 목표가 화면 밖에 있으면, 부드럽게 스크롤해서 위쪽의 눈에 잘 띄는 자리로 데려온다 (스크롤이 끝난 뒤에 말풍선이 나타난다) */
    // 좁은 화면에서는 고정 메뉴 아래에 주머니 전체를 맞춘다.
    const fitGuidePouch = () => {
      const pouch=$('#compactPouch #pouchBox'), side=$('#side');
      if(!pouch || !side || name!=='code' || !steps[k]?.pouch)return false;
      const pane=side.getBoundingClientRect();
      const top=Math.max(pane.top+(window.studioStickyH?.()||0),$('#modeTabs').getBoundingClientRect().bottom);
      const body=pouch.querySelector('.pcBody');
      const chrome=pouch.offsetHeight-body.offsetHeight;
      body.style.maxHeight=Math.max(240,Math.floor(pane.bottom-top-chrome-24))+'px';
      const r=pouch.getBoundingClientRect();
      side.scrollTo({top:side.scrollTop+r.top-top-12,behavior:'instant'});
      return true;
    };
    const scrollToTarget = async el => {
      if(fitGuidePouch())return;
      const sd = $('#side'); if (!sd || !sd.contains(el)) return;
      const sr = sd.getBoundingClientRect(), tr = el.getBoundingClientRect();
      const nav = $('#ctNav'), stk = (typeof window.studioStickyH === 'function' ? window.studioStickyH() : 0) + (nav && nav.offsetParent !== null ? nav.offsetHeight + 4 : 0), margin = Math.max(stk + 14, tr.height > sr.height * 0.6 ? 70 : Math.max(60, sr.height * 0.26));
      let want = Math.max(0, sd.scrollTop + (tr.top - sr.top) - margin);
      if(steps[k].example==='pose')want=Math.max(0,sd.scrollTop+tr.bottom-sr.bottom+38);
      if(el.id==='pText' && steps[k].example==='insert' && sd.contains($('#pouchTray'))){
        const bottom=$('#pouchTray').getBoundingClientRect().bottom;
        want=Math.max(0,sd.scrollTop+tr.bottom-sr.bottom+12,Math.min(want,sd.scrollTop+bottom-sr.top-stk-155));
      }
      if (Math.abs(want - sd.scrollTop) < 8) return;
      sd.scrollTo({ top: want, behavior: 'smooth' });
      let last = -1, same = 0;
      for (let i = 0; i < 24 && same < 3; i++) { await new Promise(r => setTimeout(r, 50)); const cur = sd.scrollTop; same = Math.abs(cur - last) < 1 ? same + 1 : 0; last = cur; }
    };
    const show = async () => {
      stopExample?.(); stopExample=null; clearExample(); closeTourPanel?.(); closeTourPanel=null;

      const my = ++seq;
      busy = true; curPlace = null;
      box.style.visibility = 'hidden'; box.style.opacity = '0'; box.style.pointerEvents = 'none';
      demoTok++;
      document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing', 'coachPulse'));
      if (keep.demo && !steps[k].demo) restore();      // 데모 단계에서 «◀ 이전» 으로 나가도 되돌린다 — 다음 쪽만 보던 때는 가짜 Work 줄이 남고 자동 저장이 멈췄다 (공통검토 #20)
      const S = steps[k];
      if (S.mode && typeof MODE !== 'undefined' && MODE.cur !== S.mode) setMode(S.mode, true);
      if (S.blockTxt) await Promise.resolve(); // Let the editor update after a tab switch.
      if (S.pouch && window.openTourPouch) { const undo = window.openTourPouch(); restorePouch ||= undo; await new Promise(r => setTimeout(r, 120)); }
      if (activeBox !== box) return;
      if (S.mode === 'gallery') {
        await Promise.resolve();
        if (my !== seq || !document.body.contains(box)) return;
        const gw = $('#galWin'), t0 = $(S.sel);
        if (gw && t0 && gw.contains(t0) && (gw.hidden || gw.classList.contains('fold'))) { const gb = $('#galPanel .galOpenBtn'); if (gb) gb.click(); }
      }
      const panel=S.example==='showFit'?$('#edFitLength'):S.example==='showSync'?$('#shTimeDet'):null;
      if(panel && !panel.open)closeTourPanel=()=>{panel.open=false};
      (S.open || []).forEach(s => { const e = $(s); if (e && e.tagName === 'DETAILS') e.open = true; else if (e) openParents(e); });
      let el = stepTarget(S);
      if (!S.center && el?.closest('#side') && $('#app').classList.contains('sideFolded') && $('#sideFold') && !openedFold) { $('#sideFold').click(); openedFold = true; }
      if (!S.center && el?.closest('#side') && $('#app').classList.contains('sideClosed')) {
        $('#layoutSideToggle')?.click();
        openedSide = true;
      }
      if (el) openParents(el);
      if (!el || (!shown(el) && !S.center)) {
        skipped.add(k); k += dir;
        if (k < 0) { const first = steps.findIndex((_, i) => !skipped.has(i)); if (first < 0) { finish(true); return; } dir = 1; k = first; }
        if (k < steps.length) show(); else finish(true);
        return;
      }
      skipped.delete(k);
      const visIdx = steps.map((st, i) => (i === k || (!skipped.has(i) && canShow(st))) ? i : -1).filter(i => i >= 0);
      const pos = visIdx.indexOf(k), nTot = visIdx.length, nNow = pos + 1;
      const hasPrev = pos > 0, hasNext = pos < visIdx.length - 1;
      if (S.demo === 'append') demoAppend();
      let ringEl = el; if (S.ring === 'label') ringEl = el.closest('label') || el.parentElement || el;
      curPlace = { S, el, ringEl };
      if (S.category) {
        const rail = $('#pouchMotionCategories');
        const r = el.getBoundingClientRect(), bar = rail.getBoundingClientRect();
        const last = $(S.also[S.also.length-1])?.getBoundingClientRect() || r;
        if (r.top < bar.top || last.bottom > bar.bottom) rail.scrollTop += r.top - bar.top - (bar.height-(last.bottom-r.top))/2;
      }
      if (S.pulse) ringEl.classList.add('coachPulse');
      if (!S.center) ringEl.classList.add('coachRing'); (S.also || []).forEach(s => { const e2 = $(s); if (e2) { e2.classList.add('coachRing'); if (S.pulse) e2.classList.add('coachPulse'); } });
      const val = t => typeof t === 'function' ? t() : t;
      const words = val(el.id === 'codeBlocks' ? S.blockTxt : S.txt);
      const art = S.example ? '' : S.art ? (window.MissionArt?.html?.(S.art) || '') : window.HowStrip?.tip(name || 'all', S.tip || S.sel) || '';
      box.innerHTML = '<div class="cTxt">' + words + art + (S.go ? '<div><button type="button" class="cGo">' + S.go.label + '</button></div>' : '') + '</div><div class="cBtn"><span>' + nNow + ' / ' + nTot + '</span><button type="button" class="cSkip">건너뛰기</button>' + (hasPrev ? '<button type="button" class="cPrev">◀ 이전</button>' : '') + '<button type="button" class="pri cNext">' + (hasNext ? '다음 ▶' : '끝내기') + '</button></div>';
      if(S.example==='range'||S.example==='zero'){
        const body=box.querySelector('.cTxt');
        body.innerHTML=body.innerHTML.replace(/[+−]?\d+°/g,v=>'<span class="tourNumber">'+v+'</span>');
      }
      if (S.exampleText || S.snippet) {
        const ta=$('#pText');
        const source=S.exampleText||S.snippet;
        const demo=reading||S.example==='rangeCode'||!canEdit(ta)||!textEditor();
        if(!demo){
          const saved=ta.value, start=ta.selectionStart, end=ta.selectionEnd, top=ta.scrollTop, left=ta.scrollLeft;
          const wasDemo=window.__tourDemo, student=window.__studentCode;
          window.__tourDemo=true;
          window.__studentCode=()=>saved;
          restoreExample=()=>{
            restoreExample=null;
            delete window.restoreTourBeforeMode;
            if(ta.value!==source)edits.set(kExample,ta.value);else edits.delete(kExample);
            ta.value=saved;
            ta.dispatchEvent(new Event('input',{bubbles:true}));
            ta.setSelectionRange(start,end);
            ta.scrollTop=top;ta.scrollLeft=left;
            window.__tourDemo=wasDemo;window.__studentCode=student;
          };
          window.restoreTourBeforeMode=restoreExample;
          const kExample=k;
          ta.value=edits.get(k)??source;
          ta.dispatchEvent(new Event('input',{bubbles:true}));
          ta.setSelectionRange(0,0);ta.scrollTop=ta.scrollLeft=0;
        }
        if(S.example==='rangeCode'){
          const hint=document.createElement('small');
          hint.textContent='예: 90°+60°=150°에서 +40°를 더하면 180°에서 멈춰요. 나머지 10°는 못 돌아요.';
          box.querySelector('.cTxt').append(document.createElement('br'),hint);
        }
        if(!demo){
          const run=document.createElement('button');
          run.type='button';run.className='pri';run.textContent='▶ 실행';
          run.onclick=()=>{stopExample?.();$('#pRun').click()};
          box.querySelector('.cTxt').append(document.createElement('br'),run);
        }
        if(!edits.has(k)){
          sample=document.createElement('pre');
          sample.className='editorTourSample';
          sample.setAttribute('aria-hidden','true');
          source.split('\n').forEach(line=>{
            const mark=document.createElement('mark');
            paintExample(mark,line);sample.append(mark);
          });
          if(!['args','returnCode','rangeCode'].includes(S.example))ta.parentElement.append(sample);
        }
      }
      if (S.onShow) S.onShow(box);
      const goB = box.querySelector('.cGo');
      if (goB) goB.onclick = () => { if (busy) return; const G = S.go; finish(true);
        setTimeout(() => { try { if (G.run) G.run(); else { const t = $(G.click); if (t) { openParents(t); t.scrollIntoView({ block: 'center' }); t.click(); } } } catch (e) { } }, 60); };
      const teacherButton = box.querySelector('[data-coach-teacher]');
      if (teacherButton) teacherButton.onclick = () => { if (!busy) start('teacherGallery'); };
      box.querySelector('.cSkip').onclick = () => { if (busy) return; finish(false); };
      const pv = box.querySelector('.cPrev'); if (pv) pv.onclick = () => { if (busy) return; const prev = steps.findLastIndex((step, i) => i < k && canShow(step)); if (prev < 0) return; dir = -1; k = prev; show(); };
      box.querySelector('.cNext').onclick = () => {
        if (busy) return;
        const next = steps.findIndex((step, i) => i > k && canShow(step));
        if (next < 0) { finish(true); return; }
        dir = 1; k = next; show();
      };
      if (!S.center) await scrollToTarget(S.example==='error'||S.example==='insert'?$('#pText'):ringEl); else await new Promise(r => setTimeout(r, 60));
      if (!S.center && S.example!=='insert' && !(name==='code' && S.pouch && $('#compactPouch #pouchBox'))) { const r0 = ringEl.getBoundingClientRect(); if (r0.bottom < 8 || r0.top > innerHeight - 8) { try { ringEl.scrollIntoView({ block: 'center' }); } catch (e) { } await new Promise(r => setTimeout(r, 120)); } }      // 사이드바 밖·안쪽 스크롤 상자에 있어 화면 위·아래로 벗어난 강조 링 (공통검토 #139)
      if (my !== seq || !document.body.contains(box)) return;
      if(S.example==='showSync'){
        const menu=$('#shTimePanel'),side=$('#side').getBoundingClientRect();
        const bounds=menu.getBoundingClientRect();
        const shift=Math.max(side.left+8-bounds.left,Math.min(0,side.right-12-bounds.right));
        if(shift){
          const old=menu.style.left;
          menu.style.left=(menu.offsetLeft+shift)+'px';
          const restore=closeTourPanel;
          closeTourPanel=()=>{menu.style.left=old;restore?.()};
        }
      }
      place();

      if(S.example&&!edits.has(k)) stopExample=showExample(box,S.example,sample);
      busy = false; box.style.visibility = 'visible'; box.style.opacity = '1'; box.style.pointerEvents = '';
      const ae = document.activeElement;
      // 안내 버튼을 누른 방향으로 이동할 수 있게 초점을 이어 주고, 입력 중에는 그대로 둔다.
      if (!ae || ae === document.body || (ae === opener && !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) || box.contains(ae)) {
        const guideButton = (dir < 0 && pv) || box.querySelector('.cNext');
        guideButton?.focus({ preventScroll: true });
      }
    };
    show();
  }
  window.coachStart = (name, at) => start(name || 'all', at);
  window.TOURS = TOURS;

  /* ---------------- 단추 · 알림 ---------------- */
  const curTab = () => (typeof MODE !== 'undefined' && MODE.cur) || document.body.dataset.mode || 'asm';
  function paintBanner() {
    const m = curTab(), b = $('#tutBanner'), tb = $('#bTabTour'); if (tb) { const g = guideFor(m) === 'pro' ? 'pro' : m, IC = { asm: '🔧', robot: '🎚', ctrl: '🎮', code: '🧩', pro: '{ }', show: '🎭', design: '📐', gallery: '🖼', lab: '🔬', lib: '📁' };      /* 탭 단추와 같은 그림을 쓴다 */
      tb.textContent = (IC[g] || '💡') + ' ' + (g === 'pro' ? '자바스크립트' : m === 'code' ? '블록' : TABS[m] || '이 탭') + ' 안내'; }
    if (!b) return; const show = !getSeen(guideFor(m)) && getSeen('all') && !$('#coach') && TOURS[m];      /* getSeen 은 늘 참/거짓이라 «!== undefined» 가 늘 참이었다 → 전체 안내를 본 뒤에만 (공통검토 #38) */
    const wb = $('#wkBox'); if (wb && wb.nextElementSibling !== b) wb.after(b);      // 저장 줄(💾)과 «다른 이름으로 · 새 작업» 줄 사이에 끼지 않게 그 아래로 (#38)
    const how = $('#tutHow'), strip = window.HowStrip?.html(m) || '이 탭에서 할 일을 순서대로 알려 드릴게요.'; if (show && how.dataset.m !== m) { how.dataset.m = m; how.innerHTML = strip; }
    b.style.display = show ? 'block' : 'none'; document.body.classList.toggle('firstGuide', !!show); if (show) b.querySelector('b').textContent = guideFor(m) === 'pro' ? '블록으로 만든 동작을 자바스크립트로 읽어 볼까요?' : m === 'code' ? '블록으로 코드를 만들어 볼까요?' : TABS[m] + ' 탭이 처음이세요?';
  }
  function init() {
    const st = document.createElement('style');
    document.head.appendChild(st);
    const bt = $('#bTour'); if (bt) bt.onclick = () => start('all');
    const tt = $('#bTabTour'); if (tt) tt.onclick = () => start(curTab());
    const bc = $('#bCoach'); if (bc) bc.onclick = () => start('all');
    const tabs = $('#modeTabs');
    if (tabs && !$('#tutBanner')) {
      const nb = document.createElement('div'); nb.id = 'tutBanner'; nb.innerHTML = '<b>처음이세요?</b><div id="tutHow"></div><div class="tbRow"><button type="button" id="tutGo">❓ 안내 보기</button><button type="button" id="tutNo" title="바로 시작하고 싶을 때 이 탭의 안내 알림을 닫아요.">닫기</button></div>';
      tabs.after(nb);
      $('#tutGo').onclick = () => start(curTab()); $('#tutNo').onclick = () => { setSeen(guideFor(curTab())); paintBanner(); };
    }
    /* 자료 탭은 위쪽 줄(❓ 안내 단추)을 숨겨서, 배너를 닫으면 안내를 다시 열 곳이 없었다 (공통검토 #139) */
    const ls = $('#libSec'); if (ls && !$('#libTourBtn')) { const d = document.createElement('div'); d.className = 'rbNote'; d.innerHTML = '❓ 이 탭 쓰는 법 다시 보기 <button type="button" id="libTourBtn">❓ 자료 안내</button>'; d.querySelector('button').onclick = () => start('lib'); const sm = ls.querySelector('summary'); if (sm) sm.after(d); else ls.prepend(d); }
    addEventListener('studio:editor-change', paintBanner);
    for (const button of [tabs, $('#libTab')]) button?.addEventListener('click', () => setTimeout(paintBanner, 120));
    setInterval(() => { paintBanner(); paintIdLine(); }, 800); paintBanner(); paintIdLine();
    if (!getSeen('all')) setTimeout(() => { if (!activeBox) start('all'); }, 1200);      // 그사이 직접 연 안내가 있으면 덮어쓰지 않는다 (공통검토 #38)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
