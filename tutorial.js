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
    { sel: '#calWizBtn', mode: 'robot', txt: '<b>③ ▶ 순서대로 보정하기</b><br><b>허리 → 허벅지 → 무릎 → 점검</b> 순서로 안내해요. 처음이라면 여기부터!' },
    { sel: '#calFollow', mode: 'robot', ring: 'label', txt: '<b>④ 🔄 화면 로봇도 같이 움직이기</b><br>화면 로봇의 다리를 끌어 진짜 로봇을 맞출 때, 이 칸을 켜면 <b>화면 로봇도 같이 움직여</b> 방향을 확인하기 쉬워요.<br><small>끄면 화면 로봇이 기본 자세로 가만히 있어서 진짜 로봇과 비교하기 좋아요 (Shift + 끌기 = 아주 조금씩)</small>' },
    { sel: '#calNumBox', mode: 'robot', open: ['#calNumBox'], txt: '<b>숫자로 맞추기</b><br><b>−5 / −1 / +1 / +5</b> 단추나 숫자로 서보 각도를 고쳐요.<br><small>막대: 흰 표시 = 지금 각도 · 초록 = 코드가 쓰는 범위 · 빨강 = 0~180° 밖이라 끝에서 멈춰요</small>' },
    { sel: '#calName', mode: 'robot', txt: '<b>⑤ 이름을 정하고 저장</b><br>로봇 이름(예: 1모둠)을 쓰고 <b>«✔ 보정값 목록에 저장»</b>을 눌러요.<br><small>다음에 목록에서 «불러오기»로 바로 써요 · 오래 남기려면 맨 위 «💾 저장»</small>' },
    { sel: '#calSaveRobot', mode: 'robot', txt: '<b>⑥ 🤖 로봇에 굽기</b><br><b>굽기</b>는 지금 맞춘 보정값을 로봇 프로그램에 담아 마이크로비트에 기록하는 거예요.<br>로봇을 USB로 연결하고 «로봇에 굽기»를 눌러요. 전원을 껐다 켜도 이 자세로 시작해요.' },
    { sel: '#calShare', mode: 'robot', open: ['#calShare'], txt: '<b>🔁 다른 로봇의 값 쓰기</b><br>친구가 보내 준 값 12개를 붙여넣고 이름을 붙여 저장할 수 있어요. 내 값을 보낼 때는 «📋 값 12개 복사»를 눌러요.' },
    { sel: '#lvlSec', mode: 'robot', open: ['#lvlSec'], skipIfHidden: true, txt: '<b>⚖ 수평 확인 (선택)</b><br>평평한 바닥에서 «화면에 수평계 보이기»를 켜면 몸통이 <b>±3° 안</b>인지 알려 줘요.<br><small>«방향 알려주기»·«영점»은 🧑‍🏫 선생님 설정이에요</small>' },
    { sel: tabBtn('ctrl'), also: [tabBtn('code')], mode: 'robot', last: true, w: 330, go: { label: '▶ 순서대로 보정하기', click: '#calWizBtn' }, txt: '<b>보정이 끝났어요 👏</b><br>이제 <b>🎮 조종</b>이나 <b>⌨ 코드</b>로 가서 로봇을 움직여 봐요. 보정값은 «💾 저장»으로 파일에도 남겨 두세요.' }
  ];

  TOURS.ctrl = [
    { sel: '#ctSec1', mode: 'ctrl', txt: () => log(3, '현장 테스트', '직접 조종하며 ' + jo('«' + rname() + '»', '이', '가') + ' 잘 걷는지 시험해요.') + '<b>🔢 ① LED에 우리 번호가 뜨는지 봐요</b><br>켜자마자 프로그램에 넣은 번호가 떠요. 다르면 위 <b>우리 번호</b>를 고르고 <b>조립 → 마이크로비트 · 코드</b>에서 해당 기기에 프로그램을 다시 넣어요. 맞으면 조종기와 로봇에서 각각 <b>A+B</b> 를 같이 눌러요.<br><small>다시 넣기 어렵다면 «4. 비상 — 버튼으로 번호를 고쳐요»를 펼쳐요.</small>' },
    { sel: '#ctSec2', mode: 'ctrl', txt: '<b>🚶 ② 조종기로 걷게 하기</b><br><b>A 버튼을 누른 채</b> 조종기를 기울이면 그 방향으로 걸어요. 3D 조종기로 어느 방향으로 기울이는지 볼 수 있어요.' },
    { sel: '#ctSec3', mode: 'ctrl', txt: '<b>⚡ ③ 기능 키 (특별한 동작)</b><br>조종기의 B 버튼으로 특별한 동작(기능)을 불러요. 코드 탭에서 내 코드를 넣은 칸도 여기서 불러 쓸 수 있어요.' },
    { sel: '#ctSec4', mode: 'ctrl', open: ['#ctSec4'], txt: '<b>🛠 ④ 안 움직일 때</b><br>번호가 맞는지, 마이크로비트와 배터리가 연결됐는지 차례로 확인하는 곳이에요.' },
    { sel: tabBtn('code'), mode: 'ctrl', last: true, w: 330, go: { label: '▶ 번호 정하기 시범 보기', click: '#ctPlayNum' }, txt: '<b>다음은 ⌨ 코드</b><br>조종기 말고 <b>내가 만든 코드</b>로 로봇을 움직여 봐요.' }
  ];

  const blockGuide = [
    ['이동', '앞뒤로 걷거나 옆으로 이동하는 동작이에요. 왼쪽이나 오른쪽으로 방향을 돌릴 수도 있어요.'],
    ['자세', '«앉았다 서기»처럼 몸의 높이나 다리 모양을 바꿔요. 앉고 일어나는 두 움직임이 한 블록에 들어 있어요.'],
    ['표현', '다리로 마음을 표현해요. «손인사 1»과 «손인사 2»는 다리를 흔드는 모습이 달라요.'],
    ['묘기', '«서서 벌리기»나 «일어나 만세»처럼 몸을 크게 움직이는 동작이에요.'],
    ['안무', '춤을 짧게 나눈 동작들이에요. 곡을 고르면 그 곡의 구간별 안무가 보여요.'],
    ['미션', '장애물 넘기나 잔해물 치우기처럼 여러 움직임을 묶은 동작이에요. 위쪽 «🎯 미션»은 문제를 고르는 곳이에요.'],
    ['불빛', '앞다리의 네오픽셀 막대에 색을 켜거나 깜빡이는 효과를 줘요.'],
    ['쉬기', '다음 동작까지 기다리는 시간이에요. 처음에는 0.5초이고, 블록의 숫자로 시간을 바꿀 수 있어요.'],
    ['반복', '안쪽에 담긴 블록을 위에서 아래로 한 묶음씩 반복해요. 숫자는 반복 횟수예요. 0이면 이 묶음을 건너뛰어요.'],
    ['표정·LED', '로봇 앞면의 작은 불빛 25개로 얼굴이나 그림을 표시해요. 여러 그림을 차례로 보여 주는 애니메이션도 있어요.'],
    ['입력', '마이크로비트 로고를 만지거나 큰 소리가 날 때 실행할 동작을 정해요.'],
    ['내 블록', '이름을 붙여 저장한 동작이 모여 있어요. 꺼낸 블록을 고쳐도 저장해 둔 원본은 그대로예요.'],
    ['동작 사전', '동작을 로봇의 움직임으로 미리 볼 수 있어요. «담기»는 고른 동작을 코드 주머니로 가져와요.']
  ];
  // 두 편집기에서 같은 기준으로 설명한다. 비어 있는 작업에서도 실행 정보 줄은 보인다.
  const angleGuide = textMode => [
    { sel: '.runInfoRow', mode: 'code', w: 375,
      txt: '<b>모터는 몇 도까지 움직일까요?</b><br>' +
        (textMode ? 'Work의 앞 12개 숫자는 각 모터의 변화값이에요.' : '동작 블록에는 모터별로 각도를 얼마나 바꿀지 들어 있어요.') +
        '<br>예를 들어 기본 각도가 90°인 모터에 +60°를 더하면 150°예요. 다시 +40°를 더하면 190°로 범위를 넘어요.' +
        '<br><b>기본 각도에 변화값을 차례로 더한 각도는 매번 0°~180° 안에 있어야 해요.</b>' },
    { sel: '.runInfoRow', mode: 'code', w: 375,
      txt: '<b>기본 자세로 돌아오려면?</b><br>12개 모터의 변화값을 <b>모터별로</b> 더했을 때 모두 0이어야 해요. 모터 각도 자체를 0°로 맞추는 건 아니에요.' +
        '<br>예를 들어 M5를 −60° 움직였다면 <b>같은 M5</b>를 +60° 움직여야 원래 각도로 돌아와요.' +
        (textMode ? '<br><code>복귀()</code>는 모든 모터를 한 번에 기본 자세로 돌려요.' : '<br>코드 주머니의 «복귀 담기»로 기본 자세로 돌아오는 동작을 추가할 수 있어요.') }
  ];

  TOURS.code = [
    { sel: '#pouchBox', mode: 'code', pouch: true,
      txt: () => log(4, '실전 출동', '블록을 이어 붙이면 로봇이 순서대로 움직여요.') +
        '<b>코드 주머니</b><br>왼쪽에는 블록이 종류별로 모여 있어요. 오른쪽은 고른 블록을 위에서 아래로 연결하는 곳이에요.' },
    ...blockGuide.map(([name, description]) => ({
      sel: '#pouchMotionCategories button[data-block-category="' + name + '"]',
      mode: 'code', pouch: true, category: name, txt: '<b>' + name + '</b><br>' + description
    })),
    { sel: '#codeBlockList', mode: 'code', pouch: true,
      txt: '<b>블록 편집</b><br>블록을 끌면 놓을 자리에 선이 보여요. 동작의 속도 칸에서 0.5는 절반 속도예요. ×는 블록 하나만 지워요.' },
    { sel: '#codeBlockList', mode: 'code', pouch: true,
      txt: '<b>블록의 오른쪽 클릭 메뉴</b><br>«복제하기»는 같은 블록을 하나 더 만들어요. «내 블록으로 저장»은 이름을 붙여 다른 곳에서도 쓸 수 있게 해요.' },
    { sel: '#pouchUndo', also: ['#pouchRedo'], mode: 'code', pouch: true,
      txt: '<b>되돌리기와 다시 하기</b><br>↶ 또는 Ctrl+Z로 방금 한 편집을 되돌려요. ↷ 또는 Ctrl+Shift+Z로 다시 적용해요.' },
    { sel: '#pocketAddPose', mode: 'code', pouch: true, pulse: true,
      txt: '<b>자세 담기</b><br>3D 로봇의 다리를 끌어 만든 자세를 새 블록으로 저장해요. «복귀 담기»는 기본 자세로 돌아오는 동작을 추가해요.' },
    ...angleGuide(false),
    { sel: '#pRun', mode: 'code', txt: '<b>실행과 일시정지</b><br>«실행»을 누르면 맨 위 블록부터 시작해요. 움직이는 중에 «다시 실행»을 누르면 처음부터 움직여요.<br>«일시정지»로 멈춘 뒤에는 «계속»으로 이어 가거나 «처음부터 실행»으로 다시 시작해요.' },
    { sel: '#codeEditorModes [data-editor="text"]', mode: 'code',
      txt: () => (plain() ? '<b>동작을 더 세밀하게 바꾸려면?</b>' : '<b>거미봇이 앞다리를 조금 더 높이 든다면?</b>') +
        '<br>«자바스크립트»를 누르면 블록으로 만든 코드를 글자로 고칠 수 있어요. 다리를 드는 각도와 멈추는 시간을 조금씩 바꿔 나만의 동작을 만들 수 있죠.' +
        '<br><b>블록이 익숙해지면 텍스트 코드에도 도전해 보세요!</b>' +
        (window.RobotMissions?.active?.() ? '<br><small>미션 중에 전환하면 자유 작업으로 돌아가요.</small>' : '') },
    { sel: '#msnBtn', mode: 'code', last: true, pulse: true,
      txt: () => plain() ? '<b>미션에 도전해요!</b><br>위쪽 «🎯 미션»에서 문제를 하나씩 해결하며 블록 사용법을 익혀요.' : '<b>거미봇 구조대에 합류해요!</b><br>어두운 복도를 밝히고 길을 막은 잔해를 넘어가요. 위쪽 «🎯 미션»에서 구조 임무를 하나씩 해결하며 블록 사용법을 익혀요.' }
  ];

  const canEdit = ta => document.body.dataset.mode === 'code' && ta && !ta.readOnly && !ta.disabled;
  TOURS.fixCode = [{ sel:'#pText', mode:'code', w:390,
    txt:'<b>오류가 난 줄을 하나씩 고쳐요</b><br>① 입력창 아래의 오류를 눌러 해당 줄을 찾아요.<br>② 동작 이름은 <code>Work</code>, 쉬기는 <code>basic.pause(500)</code>처럼 괄호를 닫아요.<br>③ 반복 묶음은 <code>{</code>로 열고 마지막 줄의 <code>}</code>로 닫아요. 고친 뒤 다시 실행해요.' }];
  TOURS.signalCode = [{ sel:'#pText', mode:'code', w:390,
    txt:'<b>«하는 동안» 블록을 글자로 읽어 봐요</b><br>① <code>neo.play</code>로 경광등을 켜요.<br>② 그 아래에 움직임을 넣어요. 반복하려면 동작 전체를 <code>for</code>문의 중괄호로 감싸요.<br>③ 동작이 모두 끝난 뒤 <code>neo.done("끄기")</code>로 불을 꺼요.' }];
  TOURS.poseCode = [{ sel: '#pocketAddPose', pulse: true, also: ['#pocketAddHome'], mode: 'code', pouch: true, w: 400,
    txt: '<b>내가 만든 자세와 복귀()</b><br>화면 로봇의 네 발끝을 하나씩 바깥으로 끌어요. «자세 담기»를 누른 뒤 «복귀 담기»를 누르면 그 뒤에 <code>복귀()</code>가 붙어요.' }];
  TOURS.joinCode = [{ sel: '#pouchBox', mode: 'code', pouch: true, w: 400,
    txt: () => {
      const state = window.pouchGuideState?.();
      if (state?.inserted) return '<b>담은 동작이 입력창에 있어요</b><br>다시 넣으면 동작이 중복돼요. 실행해서 순서를 확인해요.';
      return '<b>동작을 이어 붙이기</b><br>' + (state?.filled ? '담은 동작의 순서를 확인해요.' : '코드 주머니에서 필요한 동작을 골라요.') +
        ($('#pText').value.trim() ? ' «입력창에 넣기 → 뒤에 붙이기»를 누르면 기존 코드 뒤에 이어져요.' : ' «입력창에 넣기»로 글자 코드를 확인해요.');
    } }];
  TOURS.pro = [
    { sel: '#pText', also: ['#codeEditorModes'], mode: 'code', w: 400, snippet: `// 앉았다가 0.5초 쉬고 일어나요
Work(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 10)
basic.pause(500)
Work(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 10)`,
      txt: '<b>블록을 자바스크립트로 읽기</b><br>동작 블록 하나가 여러 줄이 될 수 있어요. 명령은 위에서 아래로 실행돼요.<br><code>//</code> 뒤는 그 줄의 메모예요. 명령 앞에 붙이면 그 줄을 건너뛰어요.' },
    { sel: '#pText', also: ['#sumBadge'], mode: 'code', w: 410, snippet: `// 앞오른 다리를 들었다가(5번째 숫자) 다시 내려요
Work(0, 0, 0, 0, -60, 0, 0, 0, 0, 0, 0, 0, 10)
basic.pause(500)
Work(0, 0, 0, 0, 60, 0, 0, 0, 0, 0, 0, 0, 10)`,
      txt: '<b>Work의 숫자 13개는 무슨 뜻일까요?</b><br>괄호 안의 값을 <b>인자</b>라고 해요. 앞 12개는 M1부터 M12까지 각 모터가 움직일 각도예요. 0은 그대로예요.<br>예시의 다섯째 값 −60과 60은 M5를 반대 방향으로 움직여요. 마지막 10은 동작을 10단계로 나눈다는 뜻이에요. 같은 각도라면 단계가 많을수록 느려져요. 블록에서 속도를 2배로 올리면 단계 수는 줄어요.' },
    ...angleGuide(true),
    { sel: '#pText', mode: 'code', w: 420, focusLine: 0, snippet: `for (let r = 0; r < 4; r++) {
  Work(0, 0, 0, 0, -30, 0, 0, 0, 0, 0, 0, 0, 10)
  Work(0, 0, 0, 0, 30, 0, 0, 0, 0, 0, 0, 0, 10)
  basic.pause(300)
}`,
      txt: '<b>반복 블록은 for문이에요</b><br><code>for (let r = 0; r &lt; 4; r++)</code><br>r은 0부터 시작해요. 4보다 작을 때만 <code>{ }</code> 안을 실행하고, 한 번 끝날 때마다 <code>r++</code>로 1을 더해요.<br>0, 1, 2, 3까지 총 4번이에요. 4를 2로 바꾸면 두 번이에요.' },
    { sel: '#pText', mode: 'code', w: 390, focusLine: 2, snippet: `// 앞다리를 든 채 1초 쉬고 내려요
Work(0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 10)
basic.pause(1000)
Work(0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 10)`,
      txt: '<b>쉬는 동안 자세가 유지돼요</b><br>첫 Work로 앞다리를 들고 <code>basic.pause(1000)</code>에서 1초 멈춘 뒤 다음 Work로 내려요. 1000을 500으로 바꾸면 0.5초만 쉬어요.' },
    { sel: '#pText', mode: 'code', w: 400, focusLine: 2, snippet: `Work(0, 0, 0, 0, -30, 0, 0, 0, 0, 0, 0, 0, 10)
basic.pause(500)
복귀()`,
      txt: '<b>Work와 복귀()는 어떻게 다를까요?</b><br><code>Work</code>는 지금 자세에서 지정한 각도만큼 움직여요. <code>복귀()</code>는 모든 모터를 기본 자세로 돌려요.<br>직접 각도를 정할 필요가 없어 괄호 안을 비워요. 코드 주머니의 «복귀 담기»와 같은 명령이에요.' },
    { sel: '#pText', mode: 'code', w: 410, snippet: `// 불빛을 켜고 다리를 들었다가 불을 꺼요
let strip = neopixel.create(DigitalPin.P1, 8, NeoPixelMode.RGB)
strip.showColor(neopixel.rgb(0, 200, 255))
Work(0, 0, 0, 0, -60, 0, 0, 0, 0, 0, 0, 0, 8)
basic.pause(500)
Work(0, 0, 0, 0, 60, 0, 0, 0, 0, 0, 0, 0, 8)
strip.showColor(neopixel.rgb(0, 0, 0))`,
      txt: '<b>불빛 색을 정하는 세 숫자</b><br><code>neopixel.rgb(0, 200, 255)</code>는 빨강, 초록, 파랑의 밝기를 순서대로 정해요. 각 값은 0부터 255까지예요.<br><code>strip.showColor</code>가 그 색을 켜요. 세 값이 모두 0이면 꺼져요. <code>strip.setBrightness(80)</code>은 불빛 전체의 밝기를 정해요.' },
    { sel: '#pText', mode: 'code', w: 400,
      txt: '<b>자동완성과 오른쪽 클릭</b><br>명령을 두 글자 정도 쓰면 목록이 떠요. 클릭하거나 ↑↓와 Enter로 골라요. 여는 괄호를 치면 닫는 괄호도 생겨요.<br>글자를 선택하고 오른쪽 버튼을 누르면 «복사»와 «잘라내기»를 쓸 수 있어요. 넣을 곳에서 오른쪽 버튼을 누르고 «붙여넣기»를 골라요.<br><small>Ctrl+C는 복사, Ctrl+V는 붙여넣기예요. «모두 지우기»는 입력창 전체를 비워요.</small>' },
    { sel: '#pouchBox', mode: 'code', pouch: true, w: 405,
      txt: () => {
        const state = window.pouchGuideState?.();
        const intro = state?.filled ? '카드를 마우스 오른쪽 버튼으로 누르면 «복사»나 «내 블록으로 저장»을 고를 수 있어요.' :
          '왼쪽에서 동작을 고르면 오른쪽에 카드가 생겨요. 카드를 오른쪽 클릭하면 «복사»도 할 수 있어요.';
        const insert = state?.inserted ? '담은 코드가 입력창에 이미 있어요. 다시 붙이면 같은 동작이 더 생겨요.' :
          $('#pText').value.trim() ? '«뒤에 붙이기»는 맨 끝에, «커서 위치에 넣기»는 클릭한 빈 줄에 넣어요. 명령 중간을 클릭하면 그 줄 아래에 들어가요.' :
          '«입력창에 넣기»는 담은 카드를 순서대로 텍스트 코드로 옮겨요.';
        return '<b>코드 주머니에서 쓸 수 있는 기능</b><br>' + intro + '<br>' + insert;
      } },
    { sel: '#pRun', mode: 'code', last: true, w: 395,
      txt: '<b>실행과 오류 확인</b><br>«실행»은 첫 줄부터 코드를 읽어요. 실행 중에는 «다시 실행»으로 바뀌어요.<br>잠시 멈춘 뒤에는 «계속»과 «처음부터 실행» 중에서 골라요.<br> 오류가 있으면 입력창 아래의 줄 번호를 누르세요. 해당 줄이 선택돼요.<br>명령 이름의 대소문자와 괄호 짝을 확인해요.' }
  ];

  const hasSong = () => !!$('#edAudio')?.src && !$('#edAudio').error;
  const musicChoice = { sel: '#shSecMusic', mode: 'show', last: true, open: ['#shSecMusic'],
    go: { label: '🎵 음악 파일 고르기', click: '#edFileBtn' },
    txt: '<b>🎵 음악에 어울리는 동작을 만들어요</b><br>음악 파일을 고르거나 «끝내기»를 누르고 «박자만 30초»로 연습해요. 이 연습곡은 한 박이 0.5초예요.<br>곡을 고른 뒤 «공연 안내»를 다시 눌러요.' };
  TOURS.show = [
    { sel: '#shSecMusic', mode: 'show', open: ['#shSecMusic'], txt: '<b>🎵 음악에 어울리는 동작을 떠올려요</b><br>고른 곡을 들어 봐요. 강한 박에 다리를 벌릴까요? 잠깐 멈춰 볼까요?' },
    { sel: '#shSecEd', mode: 'show', txt: '<b>✂ 음악을 구간으로 나눠요</b><br>음악의 분위기가 바뀌는 곳에 빨간 선을 놓고 «여기서 구간 나누기»를 눌러요. 구간에 넣는 로봇 동작을 클립이라고 해요.' },
    { sel: '#shTl', mode: 'show', txt: '<b>시간표에서 연습할 구간을 골라요</b><br>구간을 누르고 시간표의 «▶ 재생»으로 들어 봐요. 어느 박에 동작을 시작할까요?' },
    { sel: '#pText', mode: 'show', w: 390, blockTxt: '<b>동작 사이의 쉬기를 바꿔요</b><br>빈 구간에서 코드 주머니의 «자세 → 앉았다 서기», «쉬기», 다음 동작을 차례로 골라요.<br>쉬기를 0.5초에서 1초로 늘리면 다음 동작이 0.5초 늦어져요.', txt: '<b>동작 사이의 쉬기를 바꿔요</b><br>빈 구간에서 코드 주머니에 «앉았다 서기», «쉬기», 다음 동작을 담고 «입력창에 넣기»를 눌러요.<br><code>basic.pause(500)</code>의 500을 1000으로 바꾸면 다음 동작이 0.5초 늦어져요.' },
    { sel: '#edRepeat', mode: 'show', txt: '<b>박자에 맞춰 다시 들어 봐요</b><br>«구간 반복»을 켜고 «▶ 재생»을 눌러요. 동작이 박자보다 늦으면 바로 앞의 쉬기를 줄이고, 빠르면 늘려요.' },
    { sel: '#shSecSave', mode: 'show', open: ['#shSecSave'], txt: '<b>💾 공연 작품</b><br>이름을 붙여 저장하면 다음에 불러올 수 있어요.<br><small>오래 남기려면 맨 위 «💾 저장»으로 파일도 만들어요.<br>파일에 곡도 넣으려면 공연 탭에서 «음원도 함께 저장»을 켜고 저장해요.</small>' },
    { sel: '#shSecSend', mode: 'show', txt: '<b>🤖 로봇에 넣기</b><br>«🤖 로봇에 넣기» → 아래가 <b>«✅ 같아요»</b>면 준비 끝!<br><small>«연결된 로봇도 함께»를 켜고 ▶ 하면 로봇도 같이 춤춰요</small>' },
    { sel: '#shTimeDet', mode: 'show', open: ['#shTimeDet'], txt: '<b>⏱ 음악·로봇이 어긋날 때 (고급)</b><br>처음부터 로봇이 먼저 움직이면 «⋯» 안의 «시작 시차 (ms)»를 키워요 (보통 100~200).' },
    { sel: '#shSecMulti', mode: 'show', open: ['#shSecMulti'], txt: '<b>🤖🤖 여러 대 함께 공연하기</b><br>조종기 한 대로 로봇 여러 대를 같은 음악에 맞춰 움직여요. 로봇마다 보정 값을 불러와 «로봇에 넣기»를 해 두면 돼요.' },
    { sel: '#edPlay', mode: 'show', last: true, w: 350, txt: '<b>🎭 처음부터 끝까지 리허설해요</b><br>«구간 반복»을 끄고 시간표에서 «⏮» 다음 «▶ 재생»을 눌러요. 음악이 바뀔 때 동작도 자연스럽게 이어지나요?' }
  ];

  TOURS.gallery = [
    { sel: '#galBody .galRow', mode: 'gallery', txt: '<b>🖼 ① 우리 반 · 우리 학교 · 모두의 갤러리</b><br>우리 반과 우리 학교, 다른 학교 친구들이 만든 동작을 구경하는 곳이에요.<br><small>선생님이 준 우리 반 링크로 열면 우리 반·우리 학교 작품도 보여요</small>' },
    { sel: '#galCat', mode: 'gallery', txt: '<b>🔎 ② 갈래로 찾아보기</b><br><b>걷기 · 춤 · 인사 · 묘기</b> 갈래를 골라 보고 싶은 동작을 찾아요. 많이 담은 순으로도 볼 수 있어요. 곡별 예제 동작은 <b>📚 동작 사전</b> 탭에 있어요.' },
    { sel: '#galPanel', mode: 'gallery', txt: '<b>👝 ③ 담기 · 크게 보기 · 가져오기</b><br>작품을 누르면 3D 화면에서 <b>▶ 크게 보기</b>가 돼요. 마음에 드는 동작은 <b>👝 담기</b>로 주머니에 모으거나 <b>✏️ 가져오기</b>로 고쳐 써요.' },
    { sel: tabBtn('code'), mode: 'gallery', last: true, w: 330, txt: '<b>📤 ④ 자랑하기는 ⌨ 코드 탭에서!</b><br>내가 만든 동작을 올리고 싶으면 <b>⌨ 코드</b> 탭 입력창에 코드를 두고, 3D 화면 위쪽의 <b>«📤 자랑»</b>을 눌러요.<br><small>이름 대신 별명이 붙고, 선생님이 확인하면 갤러리에 나와요</small>' }
  ];

  TOURS.lab = [
    { sel: '#bPhys2', mode: 'lab', open: ['#labSec'], txt: '<b>🔬 ① 물리 모드</b><br>중력과 마찰을 계산해서 로봇이 <b>넘어지거나 미끄러지는지</b> 보여 줘요. 켜고 코드를 ▶ 실행해 봐요.' },
    { sel: '#pLoad', mode: 'lab', txt: '<b>② 부하 분석</b><br>동작할 때 <b>각 모터에 걸리는 회전력(토크)이 얼마나 큰지</b>를 표로 보여 줘요. 힘이 큰 곳은 붉게 표시돼요.' },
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
    if (S.center || S.pouch) return true;      // 글자 화면·주머니 창은 이 단계에서 우리가 열어 주므로 지금 숨어 있어도 건너뛰지 않는다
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
    name = guideFor(name);
    if (!TOURS[name]) name = 'all';
    const reading = name === 'pro' && window.RobotMissions?.active?.();
    const steps = reading ? TOURS.pro.map(step => ({...step, go:null, snippet:null,
      exampleText: step.snippet
    })) : name === 'show' && !hasSong() ? [musicChoice] : TOURS[name];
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
      removeEventListener('studio:editor-change', onEditorChange);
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
    addEventListener('studio:editor-change', onEditorChange);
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
      if (S.category) {
        const rail = $('#pouchMotionCategories');
        const r = el.getBoundingClientRect(), bar = rail.getBoundingClientRect();
        if (r.top < bar.top || r.bottom > bar.bottom) rail.scrollTop += r.top - bar.top - (bar.height-r.height)/2;
      }
      if (S.pulse) ringEl.classList.add('coachPulse');
      if (!S.center) ringEl.classList.add('coachRing'); (S.also || []).forEach(s => { const e2 = $(s); if (e2) e2.classList.add('coachRing'); });
      const val = t => typeof t === 'function' ? t() : t;
      box.innerHTML = '<div class="cTxt">' + val(el.id === 'codeBlocks' ? S.blockTxt : S.txt) + (S.go ? '<div><button type="button" class="cGo">' + S.go.label + '</button></div>' : '') + '</div><div class="cBtn"><span>' + nNow + ' / ' + nTot + '</span><button type="button" class="cSkip">건너뛰기</button>' + (hasPrev ? '<button type="button" class="cPrev">◀ 이전</button>' : '') + '<button type="button" class="pri cNext">' + (hasNext ? '다음 ▶' : '끝내기') + '</button></div>';
      if (S.exampleText || S.snippet) {
        const sample = document.createElement('pre');
        const source = S.exampleText || S.snippet;
        source.split('\n').forEach((line,i) => {
          if (i) sample.append('\n');
          if (i !== S.focusLine) { sample.append(line); return; }
          const mark = document.createElement('mark');
          mark.style.display = 'inline';
          mark.textContent = line;
          sample.append(mark);
        });
        sample.className = 'linkedCode';
        box.querySelector('.cTxt').append(sample);
        if (S.snippet && name === 'pro' && !window.RobotMissions?.active?.()) {
          const ta = $('#pText'), add = document.createElement('button');
          add.type = 'button'; add.className = 'cEx';
          add.textContent = ta.value.trim() ? '예시를 맨 뒤에 붙이기' : '예시 붙이기';
          add.onclick = () => {
            if (!canEdit(ta) || !textEditor() || window.RobotMissions?.active?.()) return;
            const prev = ta.value;
            const snippet = /(?:^|\n)\s*let strip\s*=/.test(prev) ? source.replace(/^let strip = neopixel\.create.*\n/m,'') : source;
            const start = prev.length + (prev ? 2 : 0);
            const full = prev + (prev ? '\n\n' : '') + snippet;
            if (!window.applyCodeEditorText?.(full)) {
              ta.value = full;
              ta.dispatchEvent(new Event('input',{bubbles:true}));
            }
            const focus = S.focusLine == null ? snippet : source.split('\n')[S.focusLine];
            const at = start + Math.max(0,snippet.indexOf(focus));
            ta.setSelectionRange(at,at+focus.length);
            ta.scrollTop = ta.scrollHeight;
            add.disabled = true; add.textContent = prev.trim() ? '✓ 뒤에 붙였어요' : '✓ 붙였어요';
            const run = document.createElement('button');
            run.type = 'button'; run.className = 'pri'; run.style.marginLeft = '6px';
            run.textContent = prev.trim() ? '▶ 전체 실행' : '▶ 실행';
            run.onclick = () => { if (canEdit(ta) && textEditor()) $('#pRun').click(); };
            add.after(run); box.querySelector('.cNext').focus({preventScroll:true}); place();
          };
          sample.after(add);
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
    const m = curTab(), b = $('#tutBanner'), tb = $('#bTabTour'); if (tb) tb.textContent = '❓ ' + (guideFor(m) === 'pro' ? '자바스크립트' : m === 'code' ? '블록' : TABS[m] || '이 탭') + ' 안내';
    if (!b) return; const show = !getSeen(guideFor(m)) && getSeen('all') && !$('#coach') && TOURS[m];      /* getSeen 은 늘 참/거짓이라 «!== undefined» 가 늘 참이었다 → 전체 안내를 본 뒤에만 (공통검토 #38) */
    const wb = $('#wkBox'); if (wb && wb.nextElementSibling !== b) wb.after(b);      // 저장 줄(💾)과 «다른 이름으로 · 새 작업» 줄 사이에 끼지 않게 그 아래로 (#38)
    b.style.display = show ? 'block' : 'none'; if (show) b.querySelector('b').textContent = guideFor(m) === 'pro' ? '블록으로 만든 동작을 자바스크립트로 읽어 볼까요?' : m === 'code' ? '블록으로 코드를 만들어 볼까요?' : TABS[m] + ' 탭이 처음이세요?';
  }
  function init() {
    const st = document.createElement('style');
    document.head.appendChild(st);
    const bt = $('#bTour'); if (bt) bt.onclick = () => start('all');
    const tt = $('#bTabTour'); if (tt) tt.onclick = () => start(curTab());
    const bc = $('#bCoach'); if (bc) bc.onclick = () => start('all');
    const tabs = $('#modeTabs');
    if (tabs && !$('#tutBanner')) {
      const nb = document.createElement('div'); nb.id = 'tutBanner'; nb.innerHTML = '<b>💡 처음이세요?</b><div>이 탭에서 할 일을 순서대로 알려 드릴게요.</div><div class="tbRow"><button type="button" id="tutGo">❓ 안내 보기</button><button type="button" id="tutNo" title="바로 시작하고 싶을 때 이 탭의 안내 알림을 닫아요.">안내 닫기</button></div>';
      tabs.after(nb);
      $('#tutGo').onclick = () => start(curTab()); $('#tutNo').onclick = () => { setSeen(guideFor(curTab())); paintBanner(); };
    }
    /* 자료 탭은 위쪽 줄(❓ 안내 단추)을 숨겨서, 배너를 닫으면 안내를 다시 열 곳이 없었다 (공통검토 #139) */
    const ls = $('#libSec'); if (ls && !$('#libTourBtn')) { const d = document.createElement('div'); d.className = 'rbNote'; d.innerHTML = '❓ 이 탭 쓰는 법 다시 보기 <button type="button" id="libTourBtn">❓ 자료 안내</button>'; d.querySelector('button').onclick = () => start('lib'); const sm = ls.querySelector('summary'); if (sm) sm.after(d); else ls.prepend(d); }
    addEventListener('studio:editor-change', paintBanner);
    if (tabs) tabs.addEventListener('click', () => setTimeout(paintBanner, 120));
    setInterval(() => { paintBanner(); paintIdLine(); }, 800); paintBanner(); paintIdLine();
    if (!getSeen('all')) setTimeout(() => { if (!activeBox) start('all'); }, 1200);      // 그사이 직접 연 안내가 있으면 덮어쓰지 않는다 (공통검토 #38)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
