/* 🎓 튜토리얼 — «전체 안내» 1개 + «탭별 안내» 8개(조립·보정·조종·코딩·공연·갤러리·실험·자료)
   · 단계: { sel: 가리킬 요소(CSS 선택자), mode: 먼저 이동할 탭, open: 펼칠 상자(선택자 배열), txt: 말풍선 글, center / w / last / demo / skipIfHidden }
   · 3D 화면 위쪽 줄의 «🎓 전체 안내» · «❓ (탭) 안내» 단추로 시작하고, 처음 들어간 탭에는 «💡 처음이세요?» 알림이 한 번 떠요.
   · 가리킬 요소가 숨어 있거나 없으면 그 단계만 건너뛴다(안내 전체가 끝나지 않는다). */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const TABS = { asm: '조립', robot: '보정', ctrl: '조종', code: '코드', show: '공연', gallery: '갤러리', lab: '실험', lib: '자료' };
  const seenKey = n => 'robot_tut_' + n;
  const getSeen = n => { try { if (localStorage.getItem(seenKey(n)) === '1') return true; return n === 'all' && localStorage.getItem('robot_coach') === '1'; } catch (e) { return false; } };
  const setSeen = n => { try { localStorage.setItem(seenKey(n), '1'); } catch (e) { } };
  const tabBtn = m => '#modeTabs button[data-m="' + m + '"]';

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
  const rname = () => esc((getId().name || '').trim() || '거미봇');
  window.RobotIdentity = { get: getId, plain: () => !!getId().plain, name: () => (getId().name || '').trim() || '거미봇', mission: () => getId().mission || '' };
  const MISSION2 = ['🌾 농사 도우미', '🔭 탐사 로봇', '🎉 공연 로봇', '🏥 병원 도우미', '🧹 청소 로봇', '📦 배달 로봇'];
  const plain = () => !!getId().plain;      // «이야기 없이» — 캐릭터·일지를 빼고 설명만
  const say = (who, html) => plain() ? html : '<div class="cWho">' + face(who) + '<div><div class="nm">' + (who === 'bot' ? '🕷 «' + rname() + '»' : '🧑‍🔬 연구소장 박사님') + '</div>' + html + '</div></div>';
  const log = (n, title, line) => plain() ? '' : say('dr', '<div class="cLog">📓 엔지니어 일지 #' + n + ' · ' + title + '</div><br>' + line);
  const idForm = () => { const id = getId(), m = id.mission || '';
    return '<div class="cId"><label>🕷 내 로봇 이름 <small>(안 써도 돼요)</small> <input id="cIdName" maxlength="12" placeholder="거미봇" value="' + esc(id.name || '') + '"></label>'
      + '<label>🎯 구조 말고 또 하고 싶은 임무 <select id="cIdMis"><option value="">(나중에 정할래요)</option>'
      + MISSION2.concat(m && !MISSION2.includes(m) ? [m] : []).map(o => '<option' + (o === m ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '<option value="__own">✏️ 직접 쓰기…</option></select></label><label class="cPlain"><input type="checkbox" id="cIdPlain"' + (id.plain ? '' : ' checked') + '> 📖 이야기·캐릭터 보이기 <small>(끄면 설명만 나와요)</small></label></div>'; };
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
  const gallerySetupLink = '<a href="gallery-setup/index.html" target="_blank" rel="noopener">설치 파일과 배포 안내 열기</a>';

  TOURS.all = [
    { sel: '#cv', center: true, w: 430, onShow: bindId, txt: () => say('dr', '<b>🚨 거미봇 연구소에 온 걸 환영해요!</b><br>지진으로 무너진 건물에는 사람이 들어갈 수 없어요. 좁은 틈과 잔해를 넘어 다닐 <b>네 발 구조 로봇</b>이 필요해요.<br>오늘부터 여러분은 <b>신입 로봇 엔지니어</b>예요!') + idForm() + '<small>이름과 임무는 나중에 왼쪽 위 «🕷 내 로봇» 줄을 눌러 바꿀 수 있어요</small>' + teacherGalleryButton },
    { sel: '#modeTabs', w: 360, txt: () => say('dr', '<b>개발은 이 순서로 해요</b><br>🔧 조립 <small>로봇 탄생</small> → 🎯 보정 <small>첫 시운전</small> → 🎮 조종 <small>현장 테스트</small> → ⌨ 코드 <small>실전 출동</small> → 🎭 공연 <small>완성 발표회</small><br>🖼 갤러리 · 🔬 실험 · 📁 자료는 필요할 때 써요.') },
    { sel: '#cnBox', txt: '<b>🔌 로봇 연결</b><br>로봇 마이크로비트(V2)를 USB 로 꽂고 «연결» — <b>처음 한 번만</b> 누르면 돼요.<br><small>로봇이 없어도 화면 로봇으로 연습할 수 있어요</small>' },
    { sel: '#wkBar', w: 340, txt: '<b>💾 내 작업 — 꼭 저장해 두세요!</b><br>끝나기 전에 <b>«💾 저장»</b>으로 파일을 만들고, 다음에는 «📂 열기»로 이어 써요.<br>⚠ 브라우저에만 두면 다른 브라우저·기록 지우기·컴퓨터 초기화 때 사라져요.' },
    { sel: '#cv', center: true, w: 410, txt: '<b>🖱 3D 화면 조작</b><br><b>마우스</b> 오른쪽 버튼으로 끌면 화면이 돌아가요. 휠을 누른 채 끌면 옮겨지고, 휠을 굴리면 확대·축소돼요.<br><b>태블릿</b> 한 손가락으로 끌면 화면이 돌아가요. 두 손가락을 모으거나 벌려 확대·축소하고, 두 손가락을 함께 움직여 화면을 옮겨요.' },
    { sel: '#bTabTour', mode: 'asm', last: true, w: 340, go: { label: '🔧 로봇 만들러 가기', run: () => start('asm') }, txt: () => say('dr', '<b>막히면 이 단추를 눌러요 ❓</b><br>지금 탭에서 할 일을 순서대로 알려 줘요.<br>자, 이제 ' + jo('«' + rname() + '»', '을', '를') + ' 만들러 가 볼까요?') }
  ];

  TOURS.asm = [
    { sel: '#manBox', mode: 'asm', txt: () => log(1, '로봇 탄생', '설계도대로 «' + rname() + '»의 몸통·다리·두뇌(마이크로비트)를 하나씩 조립해요.') + '<b>🔧 ① 조립 설명서</b><br>«▶ 조종기 조립 설명서» 또는 «▶ 로봇 조립 설명서»를 눌러 단계마다 3D 로 봐요.<br>⚠ 중간의 «코드 넣기» 단계(🎮 첫 단계 · 🤖 2단계)에서는 아래 «🔌 마이크로비트 · 코드»를 써요.' },
    { sel: '#hwSec', mode: 'asm', txt: '<b>🔌 ② 마이크로비트에 프로그램 넣기</b><br>마이크로비트를 <b>하나만</b> 꽂고 → 맨 위 «🔌 연결» → <b>우리 번호</b> 고르기 → «… 프로그램 넣기».<br>⚠ 조종기용과 로봇용은 마이크로비트를 <b>따로</b> 써요.' },
    { sel: '#hwSec .teamSel', mode: 'asm', w: 340, txt: '<b>📡 ③ 우리 번호 고르기 (라디오 그룹)</b><br>프로그램을 넣기 <b>전에</b> 골라요 — 조종기·로봇을 <b>같은 번호</b>로.<br>⚠ 다른 모둠과는 다른 번호 (선생님이 정한 모둠 번호)' },
    { sel: '#cnBox', mode: 'asm', txt: '<b>🔌 연결은 여기서</b><br>모든 탭 맨 위에 같은 연결 줄이 있어요. 연결되면 «로봇 연결됨»으로 바뀌고, 처음 한 번만 연결하면 다음부터는 저절로 연결돼요.' },
    { sel: tabBtn('robot'), mode: 'asm', last: true, w: 320, go: { label: '▶ 로봇 조립 설명서 열기', click: '#bMan' }, txt: '<b>다음은 🎯 보정</b><br>로봇이 완성되고 프로그램을 넣었다면, 보정 탭에서 기본 자세를 화면과 똑같이 맞춰요.' }
  ];

  TOURS.robot = [
    { sel: '#whySec', mode: 'robot', open: ['#whySec'], txt: () => log(2, '첫 시운전', '갓 태어난 ' + jo('«' + rname() + '»', '이', '가') + ' 네 발로 똑바로 서도록 관절을 맞춰요.') + '<b>📖 안내 — 왜 맞출까요?</b><br>진짜 로봇의 <b>기본 자세</b>가 화면의 로봇과 똑같아야 동작이 정확해요. 이유(무게중심·발 높이·각도)가 여기에 짧게 적혀 있어요.' },
    { sel: '#cnBox', mode: 'robot', txt: '<b>① 로봇 연결</b><br>맨 위 줄에서 «연결»을 눌러요. 이미 연결됐다면 «로봇 연결됨»이 보여요. 연결해 두어야 로봇이 화면과 함께 움직여요.' },
    { sel: '#rbFlash', mode: 'robot', skipIfHidden: true, txt: '<b>② 로봇 프로그램 넣기 (처음 한 번)</b><br>이 로봇에 프로그램이 아직 없다면 눌러요. 이미 넣었다면 건너뛰어요. 몇 초 걸려요.' },
    { sel: '#calWizBtn', mode: 'robot', txt: '<b>③ ▶ 따라 하기</b><br><b>허리 → 허벅지 → 무릎 → 점검</b> 순서로 안내해요. 처음이라면 여기부터!' },
    { sel: '#calFollow', mode: 'robot', ring: 'label', txt: '<b>④ 🔄 화면 로봇도 같이 움직이기</b><br>화면 로봇의 다리를 끌어 진짜 로봇을 맞출 때, 이 칸을 켜면 <b>화면 로봇도 같이 움직여</b> 방향을 확인하기 쉬워요.<br><small>끄면 화면 로봇이 기본 자세로 가만히 있어서 진짜 로봇과 비교하기 좋아요 (Shift + 끌기 = 아주 조금씩)</small>' },
    { sel: '#calNumBox', mode: 'robot', open: ['#calNumBox'], txt: '<b>숫자로 맞추기</b><br><b>−5 / −1 / +1 / +5</b> 단추나 숫자로 서보 각도를 고쳐요.<br><small>막대: 흰 표시 = 지금 각도 · 초록 = 코드가 쓰는 범위 · 빨강 = 0~180° 밖이라 끝에서 멈춰요</small>' },
    { sel: '#calName', mode: 'robot', txt: '<b>⑤ 이름을 정하고 저장</b><br>로봇 이름(예: 1모둠)을 쓰고 <b>«✔ 이 로봇 값 저장»</b>을 눌러요.<br><small>다음에 목록에서 «불러오기»로 바로 써요 · 오래 남기려면 맨 위 «💾 저장»</small>' },
    { sel: '#calSaveRobot', mode: 'robot', txt: '<b>⑥ 🤖 로봇에 굽기</b><br>맞춘 자세를 <b>로봇 안에 넣어요.</b> 그러면 USB를 뽑고 전원을 껐다 켜도 이 자세로 시작해요. (로봇 연결이 필요해요)' },
    { sel: '#calShare', mode: 'robot', open: ['#calShare'], txt: '<b>🔁 다른 로봇의 값 쓰기</b><br>친구가 보내 준 값 12개를 붙여넣고 이름을 붙여 저장할 수 있어요. 내 값을 보낼 때는 «📋 값 12개 복사»를 눌러요.' },
    { sel: '#lvlSec', mode: 'robot', open: ['#lvlSec'], skipIfHidden: true, txt: '<b>⚖ 수평 확인 (선택)</b><br>평평한 바닥에서 «화면에 수평계 보이기»를 켜면 몸통이 <b>±3° 안</b>인지 알려 줘요.<br><small>«방향 알려주기»·«영점»은 🧑‍🏫 선생님 설정이에요</small>' },
    { sel: tabBtn('ctrl'), also: [tabBtn('code')], mode: 'robot', last: true, w: 330, go: { label: '▶ 따라 하기 시작', click: '#calWizBtn' }, txt: '<b>보정이 끝났어요 👏</b><br>이제 <b>🎮 조종</b>이나 <b>⌨ 코드</b>로 가서 로봇을 움직여 봐요. 보정값은 «💾 저장»으로 파일에도 남겨 두세요.' }
  ];

  TOURS.ctrl = [
    { sel: '#ctSec1', mode: 'ctrl', txt: () => log(3, '현장 테스트', '직접 조종하며 ' + jo('«' + rname() + '»', '이', '가') + ' 잘 걷는지 시험해요.') + '<b>🔢 ① LED 에 우리 번호가 뜨는지 봐요</b><br>켜자마자 프로그램에 넣은 번호가 떠요. 다르면 위 <b>우리 번호</b>를 고르고 <b>조립 → 마이크로비트 · 코드</b>에서 해당 기기에 프로그램을 다시 넣어요. 맞으면 조종기와 로봇에서 각각 <b>A+B</b> 를 같이 눌러요.<br><small>다시 넣기 어렵다면 «4. 비상 — 버튼으로 번호를 고쳐요»를 펼쳐요.</small>' },
    { sel: '#ctSec2', mode: 'ctrl', txt: '<b>🚶 ② 조종기로 걷게 하기</b><br><b>A 버튼을 누른 채</b> 조종기를 기울이면 그 방향으로 걸어요. 3D 조종기로 어느 방향으로 기울이는지 볼 수 있어요.' },
    { sel: '#ctSec3', mode: 'ctrl', txt: '<b>⚡ ③ 기능 키 (특별한 동작)</b><br>조종기의 B 버튼으로 특별한 동작(기능)을 불러요. 코드 탭에서 내 코드를 넣은 칸도 여기서 불러 쓸 수 있어요.' },
    { sel: '#ctSec4', mode: 'ctrl', open: ['#ctSec4'], txt: '<b>🛠 ④ 안 움직일 때</b><br>번호가 맞는지, 마이크로비트와 배터리가 연결됐는지 차례로 확인하는 곳이에요.' },
    { sel: tabBtn('code'), mode: 'ctrl', last: true, w: 330, go: { label: '▶ 번호 확인과 확정 3D 로 보기', click: '#ctPlayNum' }, txt: '<b>다음은 ⌨ 코드</b><br>조종기 말고 <b>내가 만든 코드</b>로 로봇을 움직여 봐요.' }
  ];

  TOURS.code = [
    { sel: '#pText', mode: 'code', example: '앉았다 서기', blockTxt: () => log(4, '실전 출동', '이제 사람이 조종하지 않아도 ' + jo('«' + rname() + '»', '이', '가') + ' 스스로 구조 임무를 해내게 코드를 짜요.') + '<b>① 블록으로 코드 쓰기</b><br>코드 주머니에서 고른 블록이 차곡차곡 놓여요. 블록을 끌어 순서를 바꾸고, «자바스크립트»를 누르면 같은 코드가 글자로 보여요.', txt: () => log(4, '실전 출동', '이제 사람이 조종하지 않아도 ' + jo('«' + rname() + '»', '이', '가') + ' 스스로 구조 임무를 해내게 코드를 짜요.') + '<b>① 코드 쓰기</b><br><b>Work(…)</b> 한 줄 = 한 동작 · <b>basic.pause(500)</b> = 쉬기<br><small>틀린 줄은 입력창 아래에 이유와 고치는 법이 나와요</small>' },
    { sel: '#pRun', mode: 'code', txt: '<b>② ▶ 실행</b><br>«▶ 처음부터 실행»(Ctrl+Enter) — 화면 로봇이 움직여요. «■ 중지»로 멈춰요.' },
    { sel: '#pDelay', mode: 'code', txt: '<b>③ 실제 로봇 속도</b><br><b>25ms(보통)</b>와 <b>20ms(빠르게)</b> 중에서 골라요. 진짜 로봇 코드와 같은 값을 골라야 화면과 로봇의 동작 시간이 같아요.' },
    { sel: '#pouchDock', mode: 'code', blockTxt: '<b>④ 👝 코드 주머니</b><br>이 창이 블록 편집기예요. 왼쪽 목록에서 분류를 누르고 동작을 고르면 블록이 아래에 차곡차곡 놓여요.', txt: '<b>④ 👝 코드 주머니</b><br>꾸러미에서 동작을 골라 담고 순서와 반복을 정해요. «입력창에 넣기»를 누르면 코드가 입력창에 들어가요.<br><small>«🎵 춤 예제 코드»에서 노래에 맞춘 춤 코드를 불러올 수 있어요.</small>' },
    { sel: '#pouchDock', mode: 'code', txt: '<b>⑤ 주머니 안 «📚 동작 사전»</b><br>같은 화면의 갤러리 창에서 곡별 동작을 보고 <b>«👝 담기»</b>·<b>«✏️ 가져오기»</b>로 바로 써요.<br><small>내 동작을 만들기 전에 비슷한 동작을 찾아봐요</small>' },
    { sel: '#cv', mode: 'code', center: true, txt: '<b>⑥ 다리를 끌어서 자세 만들기</b><br>3D 로봇의 다리를 마우스로 끌어 자세를 만든 뒤, 코드 주머니의 <b>«📸 자세 담기»</b>를 누르면 그 자세가 블록으로 들어와요.' },
    { sel: '#bAppendWork', mode: 'code', demo: 'append', txt: '<b>⑦ 여러 줄에 추가</b><br>다리를 끌어 만든 자세가 <b>Work 한 줄</b>이 되었어요. «여러 줄에 추가»를 누르면 입력창에 한 줄이 더해져요. <small>(지금 눌러 볼게요…)</small>' },
    { sel: '#slotDet', mode: 'code', open: ['#slotDet'], txt: '<b>⑧ 🤖 내 코드를 로봇 동작 칸에</b><br>칸 고르기 → «칸에 담기» → «🤖 로봇에 넣기»<br><small>조종기로 부르는 그 동작이 내 코드로 바뀌고, 전원을 꺼도 남아요</small>' },
    { sel: '#toolsDet', mode: 'code', open: ['#toolsDet'], txt: '<b>⑨ 🛠 도구</b><br><b>GIF 저장</b>(움직임을 그림 파일로) 같은 작은 도구가 모여 있어요.<br><small>3D 로봇에 불빛 막대를 다는 «💡» 단추는 위쪽 줄에 있어요</small>' },
    { sel: '#msnBtn', also: [tabBtn('show')], mode: 'code', last: true, w: 340, go: { label: '🎯 출동 미션 시작', run: () => window.RobotMissions?.next?.() }, txt: () => say('dr', '<b>장비 점검 끝! 이제 실전 출동이에요</b><br>«🎯 미션»에 출동 미션 16개가 있어요. 막히면 미션 카드의 «❓ 안내»로 이 설명을 다시 볼 수 있어요.<br><small>임무를 마치면 🎭 공연(완성 발표회)으로!</small>') }
  ];

  /* 🧪 숙련자 안내 — 글자 코드(자바스크립트 화면)와 코드 주머니를 연구용으로 쓰는 법. 이야기·캐릭터 없이 규격 위주.
     · editor:'text' = 이 단계에서 «자바스크립트» 화면으로 바꿔 둔다 · pouch:true = 코드 주머니 창을 열어 둔다(안내가 끝나면 우리가 연 것만 닫는다)
     · snippet = «입력창 뒤에 붙이기» 단추(내 코드는 그대로 두고 뒤에 더한다) · copy = «클립보드로 복사» 단추 */
  const PRO_LOOP = ['// 앞왼 다리 8주기 진동 — 상수 횟수 반복', 'for (let i = 0; i < 8; i++) {', '  Work(-20, -40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)', '  Work(20, 40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)', '}'].join('\n');
  const PRO_DELTA = ['// 앞왼 다리 무릎·허벅지 ±(20, 40)° — 누적 Δ 가 0 으로 돌아와요', 'Work(20, 40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)', 'Work(-20, -40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)'].join('\n');
  const canEdit = ta => document.body.dataset.mode === 'code' && ta && !ta.readOnly && !ta.disabled;
  function sineCode() {
    let prev = 0; const out = [];
    for (let k = 1; k <= 20; k++) {
      const a = Math.round(40 * Math.sin(2 * Math.PI * k / 20)), d = a - prev; prev = a;
      out.push('Work(' + d + ', ' + 2 * d + ', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2)');
    }
    return out.join('\n');
  }
  const PRO_GEN = ["(() => {", sineCode.toString(), "const ta = document.querySelector('#pText');", "if (!(" + canEdit + ")(ta) || !confirm('지금 코드와 자동 저장본을 사인파로 바꿀까요?')) return;", "const prev = ta.value; ta.value = sineCode(); ta.dispatchEvent(new Event('input')); window.exUndoShow?.(prev);", '})();'].join('\n');
  const escPre = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  TOURS.pro = [
    { sel: '#pText', mode: 'code', editor: 'text', w: 410, txt: '<b>🧪 숙련자 안내 ① 입력창은 «줄 패턴 해석기»</b><br>JS 엔진이 아니라서 <b>알아보는 줄만</b> 동작이 돼요.<br>· <code>Work(Δ1…Δ12, 속도)</code> — 숫자 상수만<br>· <code>basic.pause(ms)</code> · <code>delay = 20 | 25</code> · <code>복귀()</code> · <code>WorkLst = […]</code><br>· <code>for (let i = 0; i &lt; N; i++) { … }</code> — N 은 상수, <code>&lt;=</code> · 중첩 가능<br>· 불빛 · 표정 · 입력(로고·소리) 줄<br><small>변수·식(<code>10*2</code>)·변수 반복 횟수는 «고칠 곳이 있어요»로 표시돼요. 함수는 호출되지 않고 본문이 그 자리에서 한 번 실행돼요. 진짜 로봇 코드(MakeCode)는 TypeScript 라서 이 한계가 없어요 — 차이는 ⑤에서 다뤄요.</small>' },
    { sel: '#pText', mode: 'code', editor: 'text', w: 410, snippet: PRO_DELTA, txt: '<b>② 값의 뜻 — 누적 Δ</b><br>Work 의 12개 숫자는 <b>지금 각도에 더할 변화량(°)</b>이고 줄마다 쌓여요. 화면은 <code>clamp(기준 + ΣΔ, 0, 180)</code>, 로봇 펌웨어는 ΣΔ 를 그대로 쌓고 <b>출력만</b> 0~180 으로 잘라요.<br>서보 번호: 1–3 앞왼 · 4–6 앞오른 · 7–9 뒤왼 · 10–12 뒤오른 (각 다리 무릎·허벅지·허리 순). 13번째 숫자는 <b>속도</b> — (속도+1)번에 나눠 움직여요. 0처럼 1보다 작은 값은 1로 처리해요. 숫자가 클수록 천천히 움직여요.<br><code>복귀()</code> 는 ΣΔ 를 0 으로, <code>WorkLst = […]</code> 바로 뒤의 Work 는 기준 자세에서 잰 값으로 읽혀요.' },
    { sel: '#pDelay', mode: 'code', w: 400, txt: '<b>③ 시간 모델</b><br>Work 1회 = (속도+1) × <b>반복 1번</b>. 20·25 ms에서는 직접 잰 시간표를 먼저 써요. 대략 계산하려면 <code>delay + 움직이는 서보 수 × 0.74 ms</code> 를 <b>4 ms 단위로 올림</b>해요 (25 ms 에서 서보 4개 → 28 ms, 12개 → 36 ms).<br>예) 서보 4개 · 속도 9 · 25 ms → 10 × 28 = <b>280 ms</b>. 값이 0 인 서보는 세지 않아요.<br><small>20 / 25 ms 는 로봇 코드의 delay 와 <b>같게</b> 골라요. 곡마다 남는 0.3 % 안팎의 오차는 공연 탭 «🤖 로봇에 맞추기»로 맞춰요.</small>' },
    { sel: '#pText', mode: 'code', editor: 'text', w: 410, snippet: PRO_LOOP, txt: '<b>④ 반복과 규모</b><br>반복은 <b>상수 횟수</b>만 돼요 (<code>i &lt; N</code> · <code>i &lt;= N</code>). N 자리에 8처럼 숫자를 써요. 변수를 쓰면 고칠 때까지 전체 실행이 막혀요.<br>미리 보기는 <b>4000 단계</b>까지 펼쳐 계산하고, 넘으면 그 줄에서 잘라요 — 긴 곡은 구간으로 나눠 확인해요.<br><small>아래 단추는 내 코드는 그대로 두고 예시를 <b>뒤에 붙여요</b>.</small>' },
    { sel: '#pText', mode: 'code', editor: 'text', w: 470, snippet: sineCode(), copy: { label: '📋 생성 스크립트 복사', text: PRO_GEN }, txt: '<b>⑤ 식이 필요하면 «줄을 생성»해서 넣어요</b><br>해석기에는 변수·함수가 없어요. 아래 «뒤에 붙이기»로 사인파 20줄을 더해요. 먼저 화면 로봇으로 확인해요.<details><summary>콘솔용 코드 보기 (확인하면 입력창 전체가 바뀌어요)</summary><pre>' + escPre(PRO_GEN) + '</pre></details>' },
    { sel: '#pouchBox', mode: 'code', editor: 'text', pouch: true, w: 430, txt: '<b>⑥ 👝 코드 주머니 = 같은 코드를 카드로 보기</b><br>· <b>📤 입력창 코드 불러오기</b> 글자 → 카드 · <b>📥 입력창에 넣기</b> 카드 → 글자 (돌아올 때 카드 경계가 <code>// ▼ … // ▲</code> 주석으로 붙고 반복 변수는 r, r2 등으로 바뀔 수 있어요. WorkLst가 있으면 반복이 여러 줄로 풀릴 수도 있어요)<br>· 카드 <b>▾</b> 로 12개 Δ·속도 편집 · <b>▲▼</b> 순서 · 반복 카드의 횟수를 <b>0</b> 으로 두면 내용은 남기고 실행만 건너뛰어요 — 한 구간을 껐다 켜며 비교(A/B)할 때 편해요.<br>· <b>▶ 미리 보기</b> 는 주머니의 카드만, 위쪽 <b>▶ 실행</b> 은 입력창 전체를 실행해요. 입력창이 비면 주머니 카드를 대신 실행해요.<br><small>식을 쓰는 부분은 글자로, 순서·반복 구조를 바꾸는 부분은 카드로 — 번갈아 쓰는 것이 편해요.</small>' },
    { sel: '#pouchBox', mode: 'code', editor: 'text', pouch: true, w: 430, txt: '<b>⑦ 주머니의 연구용 도구</b><br>· <b>📸 자세 담기</b> — 3D 로봇의 다리를 끌어 만든 자세가 <b>Δ 가 계산된 Work 줄</b>이 돼요. 손으로 각도를 구하지 않고 목표 자세를 만들 수 있어요.<br>· <b>↺ 기본 자세로</b> — 화면 로봇을 기본 자세로 돌리고 돌아오는 동작을 붙여요.<br>· <b>내 블록</b> — 카드를 우클릭 → «내 블록으로 저장». 검증한 보행 주기를 재사용해요.<br>· <b>동작 사전</b> — 곡별 동작 구간을 담거나 가져와 변형해요.' },
    { sel: '#pRun', mode: 'code', editor: 'text', snippet: 'Work(0, 65, 0, 0, 65, 0, 0, 65, 0, 0, 65, 0, 9)\n복귀()', w: 420, txt: '<b>⑧ 검증 루프</b><br><b>▶ 처음부터 실행</b>(Ctrl+Enter)으로 동작을 보고, <b>🔬 실험</b> 탭에서 같은 입력창 코드를 분석해요.<br>· <b>물리 모드</b> — 중력·마찰에서 넘어지거나 미끄러지는지<br>· <b>부하 분석</b> — 서보마다 걸리는 토크(붉을수록 큼)<br>· <b>안전하게 줄이기</b> — 위험선을 넘는 각도를 자동으로 줄이고 되돌릴 수 있어요. ④처럼 반복문이 있으면 줄일 수 없어요. 내 코드를 파일에 저장한 뒤 빈 입력창에 아래 예시를 붙여 화면에서만 시험해요.<br>코드를 고치고 다시 분석해 <b>수치로 비교</b>해요.' },
    { sel: '#slotDet', mode: 'code', open: ['#slotDet'], last: true, w: 420, go: { label: '🔬 실험 탭에서 부하 분석', click: tabBtn('lab') }, txt: '<b>⑨ 진짜 로봇으로</b><br>칸 고르기 → «칸에 담기» → <b>«🤖 로봇에 넣기»</b>. «지금 코드로 .hex 받기»로 파일을 받아 쓸 수도 있어요. 전원을 껐다 켜도 남아요.<br>MakeCode 에서 .hex 를 열면 동작 칸 함수를 <b>변수·함수·센서</b>까지 써서 더 고칠 수 있어요. 고친 뒤 화면과 비교하려면 <b>delay 값을 같게</b> 맞춰요.<br><small>실물 확인은 «🎯 보정» 탭 아래쪽의 «⚖ 수평 확인»과 보정을 먼저 해 두면 화면 결과와 비교하기 쉬워요.</small>' }
  ];

  TOURS.show = [
    { sel: '#shSecMusic', mode: 'show', open: ['#shSecMusic'], txt: () => log(5, '완성 발표회', '구조에 성공한 ' + jo('«' + rname() + '»', '을', '를') + ' 사람들 앞에서 음악에 맞춰 선보여요.') + '<b>🎵 ① 음악</b><br>음악 파일을 골라요 (약 3분까지). 아래 플레이어로 들어 볼 수 있어요.' },
    { sel: '#shSecEd', mode: 'show', txt: '<b>✂ ② 구간 · 클립</b><br>음악을 골랐다면 ✂ 구간을 나누고 🧩 구간마다 동작 코드(클립)를 채워요.' },
    { sel: '#shTl', mode: 'show', txt: '<b>⏱ 시간표</b><br>빨간 선이 지금 위치예요. 눌러서 옮기고, 구간 경계는 끌어서 바꿔요. 아래 <b>▶ 재생</b>을 누르면 음악과 화면 로봇이 같이 움직여요.<br><small>음악을 아직 안 골랐다면 시간표와 ▶ 재생은 ① 에서 음악을 고른 뒤에 나타나요.</small>' },      // 곡이 없으면 안 보이는 것을 가리키던 것 (공통검토 #139)
    { sel: '#pText', mode: 'show', blockTxt: '<b>🧩 클립 코드 쓰기</b><br>시간표에서 구간을 누르면 그 구간 블록이 여기 나와요. 고치면 클립이 바뀌어요.', txt: '<b>🧩 클립 코드 쓰기</b><br>시간표에서 구간을 누르면 그 구간 코드가 여기 나와요. 고치면 클립이 바뀌어요.' },      // 클립을 실제로 쓰는 곳 (공통검토 #39)
    { sel: '#shSecSave', mode: 'show', open: ['#shSecSave'], txt: '<b>💾 ③ 공연 작품</b><br>이름을 붙여 저장하면 다음에 불러올 수 있어요.<br><small>오래 남기려면 맨 위 «💾 저장»으로 파일도 만들어요.<br>파일에 곡도 넣으려면 공연 탭에서 «음원도 함께 저장»을 켜고 저장해요.</small>' },
    { sel: '#shSecSend', mode: 'show', txt: '<b>🤖 ④ 로봇에 넣기</b><br>«🤖 로봇에 넣기» → 아래가 <b>«✅ 같아요»</b>면 준비 끝!<br><small>«연결된 로봇도 함께»를 켜고 ▶ 하면 로봇도 같이 춤춰요</small>' },
    { sel: '#shTimeDet', mode: 'show', open: ['#shTimeDet'], txt: '<b>⏱ 음악·로봇이 어긋날 때 (고급)</b><br>처음부터 로봇이 먼저 움직이면 «⋯» 안의 «시작 시차 (ms)»를 키워요 (보통 100~200).' },
    { sel: '#shSecMulti', mode: 'show', open: ['#shSecMulti'], txt: '<b>🤖🤖 ⑤ 여러 대 함께 공연하기</b><br>조종기 한 대로 로봇 여러 대를 같은 음악에 맞춰 움직여요. 로봇마다 보정 값을 불러와 «로봇에 넣기»를 해 두면 돼요.' },
    { sel: '#shSecMusic', mode: 'show', last: true, w: 340, go: { label: '🎵 발표회 음악 고르기', click: '#edFileBtn' }, txt: () => say('bot', '<b>발표회 준비 끝! 🎉</b><br>음악을 고르고 구간마다 춤을 채워 주세요. 제가 멋지게 출게요!') + '<small>더 알고 싶으면 🔬 실험 — 로봇이 왜 넘어지고 어디에 힘이 걸리는지 살펴봐요.</small>' }
  ];

  TOURS.gallery = [
    { sel: '#galBody .galRow', mode: 'gallery', txt: '<b>🖼 ① 우리 반 · 우리 학교 · 모두의 갤러리</b><br>우리 반과 우리 학교, 다른 학교 친구들이 만든 동작을 구경하는 곳이에요.<br><small>선생님이 준 우리 반 링크로 열면 우리 반·우리 학교 작품도 보여요</small>' },
    { sel: '#galCat', mode: 'gallery', txt: '<b>🔎 ② 갈래로 찾아보기</b><br><b>걷기 · 춤 · 인사 · 묘기</b> 갈래를 골라 보고 싶은 동작을 찾아요. 많이 담은 순으로도 볼 수 있어요. 곡별 예제 동작은 <b>📚 동작 사전</b> 탭에 있어요.' },
    { sel: '#galPanel', mode: 'gallery', txt: '<b>👝 ③ 담기 · 크게 보기 · 가져오기</b><br>작품을 누르면 3D 화면에서 <b>▶ 크게 보기</b>가 돼요. 마음에 드는 동작은 <b>👝 담기</b>로 주머니에 모으거나 <b>✏️ 가져오기</b>로 고쳐 써요.' },
    { sel: tabBtn('code'), mode: 'gallery', last: true, w: 330, txt: '<b>📤 ④ 자랑하기는 ⌨ 코드 탭에서!</b><br>내가 만든 동작을 올리고 싶으면 <b>⌨ 코드</b> 탭 입력창에 코드를 두고, 3D 화면 위쪽의 <b>«📤 자랑»</b>을 눌러요.<br><small>이름 대신 별명이 붙고, 선생님이 확인하면 갤러리에 나와요</small>' }
  ];

  TOURS.lab = [
    { sel: '#bPhys2', mode: 'lab', open: ['#labSec'], txt: '<b>🔬 ① 물리 모드</b><br>중력과 마찰을 계산해서 로봇이 <b>넘어지거나 미끄러지는지</b> 보여 줘요. 켜고 코드를 ▶ 실행해 봐요.' },
    { sel: '#pLoad', mode: 'lab', txt: '<b>② 부하 분석</b><br>동작할 때 <b>서보모터마다 얼마나 큰 힘(토크)이 걸리는지</b>를 표로 보여 줘요. 힘이 큰 곳은 붉게 표시돼요.' },
    { sel: '#bLab', mode: 'lab', txt: '<b>③ 과학 실험실</b><br>무게중심·중력·바닥 재질·로봇 무게를 바꿔 가며 결과를 표로 비교해요. <b>가설을 세우고 확인</b>하는 활동에 써요.' },
    { sel: '#pSafe', mode: 'lab', open: ['#pSafe'], skipIfHidden: true, txt: '<b>④ 안전하게 줄이기</b><br>위험선을 넘는 각도를 자동으로 줄여 줘요.<br><small>«줄이기 되돌리기»로 원래대로 · «부하 분석 설정» 안에 있어요</small>' },
    { sel: '#pcode', mode: 'lab', txt: '<b>분석할 코드</b><br>분석하는 코드는 이 입력창의 코드예요. 코드를 고치고 다시 분석하면 어떻게 달라지는지 비교할 수 있어요.' }
  ];

  TOURS.lib = [
    { sel: '#libSec', mode: 'lib', open: ['#libSec'], txt: '<b>📁 자료</b><br>조종기·로봇 프로그램(.hex), 조립 영상, 동작 사전을 모아 두었어요.' + teacherGalleryButton }
  ];

  TOURS.teacherGallery = [
    { sel: '#cv', center: true, w: 410, txt: '<b>선생님용 갤러리 준비</b><br><b>① 교사용 시트 만들고 웹 앱 배포</b><br>수업 전에 설치 ZIP을 받으세요. 안내에 따라 교사용 스프레드시트에 파일을 넣고 웹 앱으로 배포하세요.<br>' + gallerySetupLink + '<br><a href="gallery-setup/gallery-manual.pdf" target="_blank" rel="noopener">교사용 매뉴얼 PDF</a>' },
    { sel: '#cv', center: true, w: 410, txt: '<b>② 반별 링크로 학생 화면 확인</b><br>교사용 시트에서 반 목록을 등록한 뒤 «갤러리 → 반별 링크·QR»을 여세요. 링크는 해당 반에만 전달하세요. 로그인하지 않은 시크릿 창에서 열어 «우리 반»과 «우리 학교»를 확인하세요. 학교 로그인이 필요한 갤러리는 로그인 안내가 나와요.' },
    { sel: '#cv', center: true, w: 410, txt: '<b>③ 작품을 반·학교에 공개</b><br>테스트 작품이 접수되면 교사용 «관리 화면 열기»에서 «반에 보이기» 또는 «학교에 보이기»를 선택하세요. 학생 화면에서 선택한 범위에 작품이 보이는지 확인하세요.<br>' + gallerySetupLink }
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
    if (S.center || S.editor || S.pouch) return true;      // 글자 화면·주머니 창은 이 단계에서 우리가 열어 주므로 지금 숨어 있어도 건너뛰지 않는다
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

  function start(name, at) {
    if (!TOURS[name]) name = 'all';
    const steps = TOURS[name]; if (!steps) return;
    const startMode = (typeof MODE !== 'undefined' && MODE.cur) || document.body.dataset.mode;
    const previousOpener = activeBox && activeOpener;
    if (activeBox) { try { if (activeEnd) activeEnd(); } catch (e) { } activeBox.remove(); activeBox = null; activeEnd = null; }
    document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing'));
    const opener = activeOpener = previousOpener?.isConnected ? previousOpener : document.activeElement;      // 안내를 닫으면 키보드 초점을 여기로 돌려준다 (공통검토 #25)
    const box = document.createElement('div'); box.id = 'coach'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '사용 안내'); document.body.appendChild(box); activeBox = box;
    let openedSide = false, openedFold = false, restorePouch = null, openedText = false;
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
      const target = (S.ring === 'label' ? ringEl : el);
      const els = [target].concat((S.also || []).map(s => $(s)).filter(Boolean)).filter(e => e && document.contains(e));
      if (!els.length) return;
      const rs = els.map(e => e.getBoundingClientRect());
      const r = { left: Math.min(...rs.map(a => a.left)), top: Math.min(...rs.map(a => a.top)), right: Math.max(...rs.map(a => a.right)), bottom: Math.max(...rs.map(a => a.bottom)) }; r.width = r.right - r.left; r.height = r.bottom - r.top;      // 가리킬 요소가 여럿이면 모두 감싼 네모를 기준으로 말풍선을 놓는다
      const bh = box.offsetHeight || 120;
      const pb = !S.center && target.closest ? target.closest('#playBar, .playBar') : null;
      let x, y;
      if (S.center) { x = r.left + r.width / 2 - bw / 2; y = r.top + r.height * 0.55 - (S.last ? 80 : 0); box.className = 'cCenter'; }
      else if (pb) { const pbTop = Math.min(r.top, pb.getBoundingClientRect().top); x = r.left + r.width / 2 - bw / 2; y = pbTop - bh - 12; box.className = 'cAbove'; }
      else { x = r.right + 12; y = r.top + r.height / 2 - bh / 2; box.className = 'cRight'; if (x + bw > innerWidth - 8) { x = Math.max(8, r.left); y = r.bottom + 10; box.className = 'cBelow'; if (y + bh > innerHeight - 8 && r.top - bh - 10 >= 8) { y = r.top - bh - 10; box.className = 'cAbove'; } } }      // 아래에 자리가 없으면 위로 — 공연 시간표처럼 큰 것을 가리지 않게 (공통검토 #39)
      box.style.left = Math.max(8, Math.min(innerWidth - bw - 8, x)) + 'px'; box.style.top = Math.max(8, Math.min(innerHeight - bh - 8, y)) + 'px';
    };
    const sideEl = $('#side');
    const onMove = () => { if (!busy && curPlace) place(); };
    const onPageHide = () => { if (!keep.demo) return; restore(); try { if (typeof window.__flushDraft === 'function') window.__flushDraft(); } catch (e) { } };
    addEventListener('resize', onMove);
    if (sideEl) sideEl.addEventListener('scroll', onMove, { passive: true });
    addEventListener('pagehide', onPageHide, true);
    const cleanup = () => {
      busy = false; curPlace = null;
      removeEventListener('resize', onMove);
      if (sideEl) sideEl.removeEventListener('scroll', onMove);
      removeEventListener('pagehide', onPageHide, true);
      restore();
      if (openedSide && !$('#app').classList.contains('sideClosed') && !$('#layoutSideToggle')?.hidden) $('#layoutSideToggle')?.click();
      if (openedFold && !$('#app').classList.contains('sideFolded')) $('#sideFold')?.click();
      if (openedText) $('#codeEditorModes [data-editor="blocks"]')?.click();      // 안내가 바꾼 글자 화면은 원래 블록 화면으로
      restorePouch?.();
    };
    activeEnd = cleanup;
    const finish = done => {
      const ae = document.activeElement, back = !ae || ae === document.body || box.contains(ae);
      box.remove(); activeBox = null; activeEnd = null; activeOpener = null; document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing')); cleanup();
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
        const myTok = demoTok; setTimeout(() => { if (activeBox !== box || !keep.demo || myTok !== demoTok) return; const b = $('#bAppendWork'); if (b && !b.disabled) { const ta2 = $('#pText'); if (!canEdit(ta2)) return; keep.code = ta2.value; keep.line = workLine() + ' // 안내 시연'; window.__tourLine = keep.line; try { b.click(); } finally { window.__tourLine = null; } keep.after = ta2 ? ta2.value : null; const t = box.querySelector('.cTxt'); if (t) { t.innerHTML = '<b>여러 줄에 추가</b><br>입력창에 <b>Work 한 줄</b>이 더해졌어요! 이렇게 자세를 만들고 «추가»를 반복하면 동작이 한 줄씩 쌓여요.<br><small>(안내가 끝나면 이 시연 줄만 지워져요 — 내가 쓴 줄은 남아요)</small>'; if (!busy && curPlace) place(); } } }, 1500);      // 단계를 옮길 때마다 바뀌는 표 — «이전» 뒤 «다음» 으로 같은 단계에 돌아와도 앞 예약은 무효 (공통검토 #24 보충)
      } catch (e) { }
    };
    let seq = 0, demoTok = 0;
    /* 사이드바가 길어서 목표가 화면 밖에 있으면, 부드럽게 스크롤해서 위쪽의 눈에 잘 띄는 자리로 데려온다 (스크롤이 끝난 뒤에 말풍선이 나타난다) */
    const scrollToTarget = async el => {
      const sd = $('#side'); if (!sd || !sd.contains(el)) return;
      const sr = sd.getBoundingClientRect(), tr = el.getBoundingClientRect();
      const nav = $('#ctNav'), stk = (typeof window.studioStickyH === 'function' ? window.studioStickyH() : 0) + (nav && nav.offsetParent !== null ? nav.offsetHeight + 4 : 0), margin = Math.max(stk + 14, tr.height > sr.height * 0.6 ? 70 : Math.max(60, sr.height * 0.26));
      const want = Math.max(0, sd.scrollTop + (tr.top - sr.top) - margin);
      if (Math.abs(want - sd.scrollTop) < 8) return;
      sd.scrollTo({ top: want, behavior: 'smooth' });
      let last = -1, same = 0;
      for (let i = 0; i < 24 && same < 3; i++) { await new Promise(r => setTimeout(r, 50)); const cur = sd.scrollTop; same = Math.abs(cur - last) < 1 ? same + 1 : 0; last = cur; }
    };
    const show = async () => {
      const my = ++seq;
      busy = true; curPlace = null;
      box.style.visibility = 'hidden'; box.style.opacity = '0'; box.style.pointerEvents = 'none';
      demoTok++;
      document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing'));
      if (keep.demo && !steps[k].demo) restore();      // 데모 단계에서 «◀ 이전» 으로 나가도 되돌린다 — 다음 쪽만 보던 때는 가짜 Work 줄이 남고 자동 저장이 멈췄다 (공통검토 #20)
      const S = steps[k];
      if (S.mode && typeof MODE !== 'undefined' && MODE.cur !== S.mode) setMode(S.mode, true);
      if (S.blockTxt) await Promise.resolve(); // Let the editor update after a tab switch.
      if (S.editor === 'text') { const tx = $('#codeEditorModes [data-editor="text"]'); if (tx && tx.getAttribute('aria-pressed') !== 'true') { openedText = true; tx.click(); await new Promise(r => setTimeout(r, 80)); } }      // «자바스크립트» 화면으로
      if (S.pouch && window.openTourPouch) { const undo = window.openTourPouch(); restorePouch ||= undo; await new Promise(r => setTimeout(r, 120)); }
      if (S.mode === 'gallery') {
        await Promise.resolve();
        if (my !== seq || !document.body.contains(box)) return;
        const gw = $('#galWin'), t0 = $(S.sel);
        if (gw && t0 && gw.contains(t0) && (gw.hidden || gw.classList.contains('fold'))) { const gb = $('#galPanel button'); if (gb) gb.click(); }
      }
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
      if (!S.center) ringEl.classList.add('coachRing'); (S.also || []).forEach(s => { const e2 = $(s); if (e2) e2.classList.add('coachRing'); });
      const val = t => typeof t === 'function' ? t() : t;
      box.innerHTML = '<div class="cTxt">' + val(el.id === 'codeBlocks' ? S.blockTxt : S.txt) + (S.go ? '<div><button type="button" class="cGo">' + S.go.label + '</button></div>' : '') + '</div><div class="cBtn"><span>' + nNow + ' / ' + nTot + '</span><button type="button" class="cSkip">건너뛰기</button>' + (hasPrev ? '<button type="button" class="cPrev">◀ 이전</button>' : '') + '<button type="button" class="pri cNext">' + (hasNext ? '다음 ▶' : '끝내기') + '</button></div>';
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
      /* 입력창이 비어 있을 때만 바로 실행해 볼 예시 한 줄 — 빈 채로 따라가면 ② 실행에서 «Work 코드를 찾지 못했어요» 로 첫 실행이 실패했다 (공통검토 #26)
         코드가 이미 있으면 단추를 보이지 않고, 눌러도 비어 있을 때만 넣는다 */
      const exTa = $('#pText'), exCode = S.example && typeof MACROS !== 'undefined' && MACROS[S.example];
      if (exCode && exTa && !exTa.value.trim()) {
        const eb = document.createElement('button'); eb.type = 'button'; eb.className = 'cEx'; eb.style.cssText = 'display:block;margin-top:8px';
        eb.textContent = '📋 예시 한 줄 넣기 (' + S.example + ')';
        eb.onclick = () => { if (!canEdit(exTa) || exTa.value.trim()) return; exTa.value = '// 예시: ' + S.example + ' — 숫자 하나를 바꿔서 다시 실행해 봐요\n' + exCode; exTa.dispatchEvent(new Event('input')); eb.disabled = true; eb.textContent = '✓ 넣었어요 — «다음 ▶» 에서 실행해 봐요'; const nb = box.querySelector('.cNext'); if (nb) try { nb.focus({ preventScroll: true }); } catch (e) { } };      // (공통검토 #122)
        box.querySelector('.cTxt').appendChild(eb);
      }
      if (S.snippet && exTa) {      // 숙련자 안내: 내 코드는 그대로 두고 예시를 뒤에 붙인다
        const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'cEx'; sb.style.cssText = 'display:block;margin-top:8px'; sb.textContent = '📋 예시를 입력창 뒤에 붙이기';
        sb.onclick = () => { if (!canEdit(exTa)) { sb.textContent = '코딩 탭에서 입력창을 열고 다시 눌러요'; return; } const cur = exTa.value.replace(/\s+$/, ''); exTa.value = (cur ? cur + '\n\n' : '') + S.snippet; exTa.dispatchEvent(new Event('input')); sb.disabled = true; sb.textContent = '✓ 붙였어요 — 위쪽 ▶ 실행으로 확인해 봐요'; };
        box.querySelector('.cTxt').appendChild(sb);
      }
      if (S.copy) {
        const cb = document.createElement('button'); cb.type = 'button'; cb.className = 'cEx'; cb.style.cssText = 'display:block;margin-top:8px'; cb.textContent = S.copy.label;
        cb.onclick = async () => { try { await navigator.clipboard.writeText(S.copy.text); cb.textContent = '✓ 복사했어요 — F12 → 콘솔에 붙여 넣어요'; } catch (e) { cb.textContent = '복사하지 못했어요 — 위 글자를 직접 골라 복사해요'; } };
        box.querySelector('.cTxt').appendChild(cb);
      }
      if (!S.center) await scrollToTarget(ringEl); else await new Promise(r => setTimeout(r, 60));
      if (!S.center) { const r0 = ringEl.getBoundingClientRect(); if (r0.bottom < 8 || r0.top > innerHeight - 8) { try { ringEl.scrollIntoView({ block: 'center' }); } catch (e) { } await new Promise(r => setTimeout(r, 120)); } }      // 사이드바 밖·안쪽 스크롤 상자에 있어 화면 위·아래로 벗어난 강조 링 (공통검토 #139)
      if (my !== seq || !document.body.contains(box)) return;
      place();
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
    const m = curTab(), b = $('#tutBanner'), tb = $('#bTabTour'); if (tb) tb.textContent = '❓ ' + (TABS[m] || '이 탭') + ' 안내';
    const pbt = $('#bProTour'); if (pbt) pbt.style.display = m === 'code' ? '' : 'none';
    if (!b) return; const show = !getSeen(m) && getSeen('all') && !$('#coach') && TOURS[m];      /* getSeen 은 늘 참/거짓이라 «!== undefined» 가 늘 참이었다 → 전체 안내를 본 뒤에만 (공통검토 #38) */
    const wb = $('#wkBox'); if (wb && wb.nextElementSibling !== b) wb.after(b);      // 저장 줄(💾)과 «다른 이름으로 · 새 작업» 줄 사이에 끼지 않게 그 아래로 (#38)
    b.style.display = show ? 'block' : 'none'; if (show) b.querySelector('b').textContent = TABS[m] + ' 탭이 처음이세요?';
  }
  function init() {
    const st = document.createElement('style');
    st.textContent = '#coach .cWho{display:flex;gap:9px;align-items:flex-start}#coach .cWho .nm{font-size:11px;color:#9fb3d9;margin-bottom:2px}.pxFace{flex:none;width:58px;height:58px;background:#1d2638;border:2px solid #4a5a7a;border-radius:6px;image-rendering:pixelated}#coach .cLog{display:inline-block;margin-bottom:3px;padding:1px 6px;border-radius:4px;background:#3a2f12;color:#ffd166;font-size:11.5px;font-weight:700}#coach .cId{display:grid;gap:5px;margin:8px 0 4px}#coach .cId label{display:flex;flex-direction:column;gap:2px;font-size:12px}#coach .cId label.cPlain{flex-direction:row;align-items:center;gap:5px}#coach .cId input,#coach .cId select{padding:3px 6px;border-radius:5px;border:1px solid #4a5a7a;background:#141b29;color:#fff}#coach .cGo{margin-top:8px;padding:5px 10px;border-radius:6px;border:0;background:#2f7cf6;color:#fff;font-weight:700;cursor:pointer}#stageLine{display:block;width:100%;margin:4px 0 6px;padding:3px 8px;border:1px solid #3a4a66;border-radius:6px;background:#161e2c;color:#cfe0ff;font-size:12px;text-align:left;cursor:pointer}#tutBanner{display:none;margin:0 0 8px;padding:6px 8px;border:1px solid #6b5a1f;border-radius:8px;background:#2b2610;font-size:12.5px;line-height:1.45}#tutBanner .tbRow{display:flex;gap:6px;margin-top:5px}#tutBanner button{padding:4px 8px;font-size:12px;cursor:pointer}#coach{transition:opacity .18s;max-height:calc(100vh - 16px);overflow:auto}#coach .cBtn button{white-space:nowrap;padding:5px 9px}.coachRing{animation:coachPulse 1.2s ease-out 2}@keyframes coachPulse{0%{box-shadow:0 0 0 0 rgba(79,156,255,.85)}100%{box-shadow:0 0 0 16px rgba(79,156,255,0)}}#coach .cBtn{flex-wrap:wrap;gap:6px}#coach .cTeacher{margin-top:8px}#coach .cTxt a{color:#a9d7ff;text-decoration:underline}#bTour,#bTabTour,#bProTour{white-space:nowrap}#coach pre{margin:6px 0;padding:6px 8px;background:#10161f;border:1px solid #33425e;border-radius:6px;font-size:11px;line-height:1.45;white-space:pre-wrap;overflow-x:auto;user-select:text}#coach code{padding:0 3px;border-radius:3px;background:#10161f;font-size:11.5px}';
    document.head.appendChild(st);
    const bt = $('#bTour'); if (bt) bt.onclick = () => start('all');
    const tt = $('#bTabTour'); if (tt) tt.onclick = () => start(curTab());
    if (tt && !$('#bProTour')) { const pb = document.createElement('button'); pb.type = 'button'; pb.id = 'bProTour'; pb.textContent = '🧪 숙련자 안내'; pb.title = '글자 코드와 코드 주머니를 연구용으로 쓰는 법 — 해석기가 읽는 줄 · 시간 모델 · 줄 생성 · 검증 루프'; pb.style.display = 'none'; pb.onclick = () => start('pro'); tt.after(pb); }      // 코드 탭에서만 보인다
    const bc = $('#bCoach'); if (bc) bc.onclick = () => start('all');
    const tabs = $('#modeTabs');
    if (tabs && !$('#tutBanner')) {
      const nb = document.createElement('div'); nb.id = 'tutBanner'; nb.innerHTML = '<b>💡 처음이세요?</b><div>이 탭에서 할 일을 순서대로 알려 드릴게요.</div><div class="tbRow"><button type="button" id="tutGo">❓ 안내 보기</button><button type="button" id="tutNo" title="바로 시작하고 싶을 때 이 탭의 안내 알림을 닫아요.">안내 닫기</button></div>';
      tabs.after(nb);
      $('#tutGo').onclick = () => start(curTab()); $('#tutNo').onclick = () => { setSeen(curTab()); paintBanner(); };
    }
    /* 자료 탭은 위쪽 줄(❓ 안내 단추)을 숨겨서, 배너를 닫으면 안내를 다시 열 곳이 없었다 (공통검토 #139) */
    const ls = $('#libSec'); if (ls && !$('#libTourBtn')) { const d = document.createElement('div'); d.className = 'rbNote'; d.innerHTML = '❓ 이 탭 쓰는 법 다시 보기 <button type="button" id="libTourBtn">❓ 자료 안내</button>'; d.querySelector('button').onclick = () => start('lib'); const sm = ls.querySelector('summary'); if (sm) sm.after(d); else ls.prepend(d); }
    if (tabs) tabs.addEventListener('click', () => setTimeout(paintBanner, 120));
    setInterval(() => { paintBanner(); paintIdLine(); }, 800); paintBanner(); paintIdLine();
    if (!getSeen('all')) setTimeout(() => { if (!activeBox) start('all'); }, 1200);      // 그사이 직접 연 안내가 있으면 덮어쓰지 않는다 (공통검토 #38)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
