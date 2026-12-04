/* 🎓 튜토리얼 — «전체 안내» 1개 + «탭별 안내» 7개(조립·보정·조종·코딩·공연·실험·자료)
   · 단계: { sel: 가리킬 요소(CSS 선택자), mode: 먼저 이동할 탭, open: 펼칠 상자(선택자 배열), txt: 말풍선 글, center / w / last / demo / skipIfHidden }
   · 3D 화면 위쪽 줄의 «🎓 전체 안내» · «❓ (탭) 안내» 단추로 시작하고, 처음 들어간 탭에는 «💡 처음이세요?» 알림이 한 번 떠요.
   · 가리킬 요소가 숨어 있거나 없으면 그 단계만 건너뛴다(안내 전체가 끝나지 않는다). */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const TABS = { asm: '조립', robot: '보정', ctrl: '조종', code: '코딩', show: '공연', lab: '실험', lib: '자료' };
  const seenKey = n => 'robot_tut_' + n;
  const getSeen = n => { try { return localStorage.getItem(seenKey(n)) === '1'; } catch (e) { return false; } };
  const setSeen = n => { try { localStorage.setItem(seenKey(n), '1'); } catch (e) { } };
  const tabBtn = m => '#modeTabs button[data-m="' + m + '"]';

  /* ---------------- 안내 내용 ---------------- */
  const TOURS = {};

  TOURS.all = [
    { sel: '#cv', center: true, w: 400, txt: '<b>🎓 4Leg Spider Robot Studio에 오신 걸 환영해요!</b><br>이 화면에서 <b>로봇을 만들고, 코드로 움직이고, 음악에 맞춰 공연</b>까지 해 봐요. 순서는 이래요.<br>① 🔧 <b>조립</b> — 3D 설명서를 따라 로봇을 만들어요<br>② 🎯 <b>보정</b> — 진짜 로봇의 기본 자세를 화면과 똑같이 맞춰요<br>③ 🎮 <b>조종</b> — 조종기로 로봇을 걷게 해요<br>④ ⌨ <b>코딩</b> — 코드로 동작을 만들어요<br>⑤ 🎭 <b>공연</b> — 음악에 맞춰 춤을 춰요<br>⑥ 🔬 <b>실험</b> — 물리·부하를 과학으로 살펴봐요<br>⑦ 📁 <b>자료</b> — 파일과 링크를 모아 뒀어요' },
    { sel: '#modeTabs', txt: '<b>왼쪽 위의 탭 7개</b>가 단계예요. <b>윗줄 왼쪽부터 아랫줄까지</b> 차례로 따라가면 돼요. 아무 때나 눌러서 오갈 수 있어요.' },
    { sel: '#cnBox', txt: '<b>🔌 로봇 연결</b><br>로봇 몸속 <b>마이크로비트(V2)</b>를 USB로 꽂고 «연결»을 눌러요. <b>처음 한 번만</b> 누르면 다음부터는 저절로 다시 연결돼요. 로봇이 없어도 화면 속 로봇으로 연습할 수 있어요.' },
    { sel: '#wkBar', w: 340, txt: '<b>💾 내 작업 — 꼭 저장해 두세요!</b><br>보정값·공연·내 코드는 이 <b>브라우저</b>에 자동으로 저장돼요. 새로고침해도 남아요. 하지만 브라우저는 <b>기억을 잃을 수 있어요.</b> <u>같은 컴퓨터에서도</u> 시크릿 창이나 다른 브라우저로 열었을 때, 사이트 데이터를 지웠을 때, 학교 컴퓨터가 초기화될 때 사라져요.<br>그러니 <b>끝나기 전에 «💾 저장»으로 파일</b>을 만들어 두고, 다음에는 «📂 열기»로 이어 써요. 글 쓰는 프로그램에서 저장하고 여는 것과 같아요.' },
    { sel: '#cv', center: true, w: 380, txt: '<b>🖱 3D 화면</b><br>마우스 <b>오른쪽 버튼을 끌면</b> 돌려 볼 수 있고, <b>휠</b>로 확대·축소해요. 위쪽 줄에서 시점과 자세를 바꿔요.<br>화면 속 로봇이 먼저 움직이고, 로봇을 연결했다면 <b>진짜 로봇도 같이</b> 움직여요.' },
    { sel: '#manBox', mode: 'asm', txt: '<b>① 🔧 조립</b><br>🎮 조종기와 🤖 로봇의 <b>조립 설명서와 영상</b>이 있어요. 단계마다 3D 애니메이션이 나와요. 조립 중간에 마이크로비트에 프로그램을 넣는 단계도 있어요.' },
    { sel: '#hwSec .teamSel', mode: 'asm', w: 350, txt: '<b>📡 우리 번호 = 라디오 그룹 (아주 중요해요!)</b><br>🎮 조종기와 🤖 로봇은 <b>무선(라디오)</b>으로 대화해요. <b>같은 번호(0~50)</b>를 쓰는 조종기와 로봇끼리만 말이 통해요.<br>• 번호가 <b>다르면</b> 서로 듣지 못해요 → 조종기를 눌러도 로봇이 안 움직여요<br>• 다른 모둠과 번호가 <b>같으면</b> 서로 섞여요 → <b>모둠마다 다른 번호</b>를 써요 (출석번호 추천)<br>프로그램을 넣을 때 이 번호가 같이 들어가고, 🎮 조종 탭에서 <b>A+B</b>로 확정해요.' },
    { sel: '#calSec', mode: 'robot', txt: '<b>② 🎯 보정</b><br>로봇마다 몸이 조금씩 달라서, 진짜 로봇의 <b>기본 자세</b>를 화면의 로봇과 똑같이 맞춰요. «▶ 따라 하기»가 순서대로 안내해요. 맞춘 값은 로봇 이름으로 저장해 둬요.' },
    { sel: '#ctSec1', mode: 'ctrl', txt: '<b>③ 🎮 조종</b><br>조종기와 로봇의 <b>번호(라디오 그룹)</b>를 맞추고(출석번호 추천), 조종기로 로봇을 걷게 하고 기능 키를 쓰는 법을 3D 조종기로 보여 줘요.' },
    { sel: '#pcode', mode: 'code', txt: '<b>④ ⌨ 코딩</b><br>코드를 쓰고 «▶ 처음부터 실행»을 누르면 화면 로봇이 움직여요. 연결했다면 <b>진짜 로봇도 같이</b> 움직여요. 예시를 가져다 쓰거나 다리를 끌어서 코드를 만들 수도 있어요.' },
    { sel: '#bLib', mode: 'code', txt: '<b>«라이브러리 ↗» — 동작 라이브러리</b><br>걷기·앉기·춤처럼 <b>동작 영상과 코드</b>가 곡·동작별로 모여 있어요. 마음에 드는 동작의 <b>코드를 복사</b>해 와서 입력창에 붙이면 바로 실행해 볼 수 있어요. 새 창으로 열려요. 내 동작을 만들 때 <b>먼저 비슷한 동작이 있는지</b> 찾아보세요.' },
    { sel: '#shSecMusic', mode: 'show', txt: '<b>⑤ 🎭 공연</b><br>음악을 고르고, 음악을 <b>섹션</b>으로 나눠 구간마다 <b>동작 코드(클립)</b>를 채워요. ▶ 재생하면 음악·화면 로봇·진짜 로봇이 같이 움직여요.' },
    { sel: '#labSec', mode: 'lab', open: ['#labSec'], txt: '<b>⑥ 🔬 실험</b><br>물리 모드, 부하 분석, 과학 실험실이에요. 무게·마찰·경사에 따라 로봇이 어떻게 달라지고 서보모터에 얼마나 큰 힘이 걸리는지 확인해 봐요.' },
    { sel: '#libSec', mode: 'lib', open: ['#libSec'], txt: '<b>⑦ 📁 자료</b><br>조종기·로봇 프로그램 파일(.hex), 조립 영상, 동작 라이브러리 링크를 모아 둔 곳이에요.' },
    { sel: '#bTabTour', mode: 'asm', last: true, w: 330, txt: '<b>막히면 이 단추를 눌러요 ❓</b><br>탭마다 <b>그 탭의 순서</b>를 알려 주는 안내가 따로 있어요. 위쪽 «❓ 안내»를 누르면 지금 보고 있는 탭의 안내가 시작돼요.<br>처음 들어가는 탭에는 알림도 떠요. 🔧 <b>조립 탭의 «로봇 조립 설명서»</b>부터 시작해 볼까요?' }
  ];

  TOURS.asm = [
    { sel: '#manBox', mode: 'asm', txt: '<b>🔧 ① 조립 설명서</b><br>만들 것을 골라요: 🎮 <b>조종기</b> 또는 🤖 <b>로봇</b>. «▶ 조종기 조립 설명서»·«▶ 로봇 조립 설명서»를 누르면 단계마다 3D 애니메이션이 나오고, «… 조립 영상»을 누르면 영상을 볼 수 있어요.<br><b>※ 조립 중간에 «마이크로비트 연결하고 기본 코드 넣기» 단계가 있어요</b> (🤖 로봇은 2단계, 🎮 조종기는 첫 단계). 그 단계에서 아래 «🔌 마이크로비트 · 코드»를 써요.' },
    { sel: '#hwSec', mode: 'asm', txt: '<b>🔌 ② 마이크로비트에 프로그램 넣기</b><br>조립 설명서가 «마이크로비트 연결하고 기본 코드 넣기» 단계에 오면 여기서 해요. <b>조립을 시작할 때 먼저</b> 넣어 두면, 나중에 보드에 꽂기만 하면 돼요 (처음 한 번만).<br>(1) 마이크로비트를 <b>하나만</b> 꽂고 (2) 맨 위 <b>«🔌 연결»</b>을 누르고 (3) <b>우리 번호</b>를 고르고 (4) «조종기 프로그램 넣기» 또는 «로봇 프로그램 넣기»를 눌러요. 조종기용과 로봇용은 마이크로비트를 <b>따로</b> 써요.' },
    { sel: '#hwSec .teamSel', mode: 'asm', w: 340, txt: '<b>📡 ③ 우리 번호 고르기 (라디오 그룹)</b><br>프로그램을 넣기 <b>전에</b> 번호를 골라요. 🎮 조종기용과 🤖 로봇용을 <b>같은 번호</b>로 넣어야 서로 말이 통해요 (같은 번호끼리만 무선으로 연결돼요).<br>다른 모둠과는 <b>다른 번호</b>를 써요 — 출석번호를 추천해요.' },
    { sel: '#cnBox', mode: 'asm', txt: '<b>🔌 연결은 여기서</b><br>모든 탭 맨 위에 같은 연결 줄이 있어요. 연결되면 «로봇 연결됨»으로 바뀌고, 처음 한 번만 연결하면 다음부터는 저절로 연결돼요.' },
    { sel: tabBtn('robot'), mode: 'asm', last: true, w: 320, txt: '<b>다음은 🎯 보정</b><br>로봇이 완성되고 프로그램을 넣었다면, 보정 탭에서 기본 자세를 화면과 똑같이 맞춰요.' }
  ];

  TOURS.robot = [
    { sel: '#whySec', mode: 'robot', open: ['#whySec'], txt: '<b>📖 안내 — 왜 맞출까요?</b><br>진짜 로봇의 <b>기본 자세</b>가 화면의 로봇과 똑같아야 동작이 정확해요. 이유(무게중심·발 높이·각도)가 여기에 짧게 적혀 있어요.' },
    { sel: '#cnBox', mode: 'robot', txt: '<b>① 로봇 연결</b><br>맨 위 줄에서 «연결»을 눌러요. 이미 연결됐다면 «로봇 연결됨»이 보여요. 연결해 두어야 로봇이 화면과 함께 움직여요.' },
    { sel: '#rbFlash', mode: 'robot', skipIfHidden: true, txt: '<b>② 로봇 프로그램 넣기 (처음 한 번)</b><br>이 로봇에 프로그램이 아직 없다면 눌러요. 이미 넣었다면 건너뛰어요. 몇 초 걸려요.' },
    { sel: '#calWizBtn', mode: 'robot', txt: '<b>③ ▶ 따라 하기</b><br><b>허리 → 허벅지 → 무릎 → 점검</b> 순서로 하나씩 안내해요. 화면 로봇과 진짜 로봇의 같은 관절이 같은 모양이 되도록 맞추면 돼요. 처음이라면 여기부터 눌러요.' },
    { sel: '#calFollow', mode: 'robot', ring: 'label', txt: '<b>④ 맞추는 방법</b><br>화면 로봇의 다리를 <b>마우스로 끌면</b> 진짜 로봇이 따라 움직여요 (Shift를 누르고 끌면 아주 조금씩). 이 칸을 켜 두면 화면 로봇도 같이 움직여요.' },
    { sel: '#calNumBox', mode: 'robot', open: ['#calNumBox'], txt: '<b>숫자로 맞추기</b><br>각 서보의 각도를 <b>−5 / −1 / +1 / +5</b> 버튼이나 숫자로 직접 고쳐요. <br><b>막대</b>는 서보가 움직이는 길(0°~180°)이에요. <b>흰 표시</b> = 지금 각도, <b>초록</b> = 이 코드가 쓰는 범위, <b>빨강</b> = 코드가 0°~180° 밖까지 가려 해서 끝에서 멈춘다는 뜻이에요.' },
    { sel: '#calName', mode: 'robot', txt: '<b>⑤ 이름을 정하고 저장</b><br>로봇 이름(예: 1모둠)을 쓰고 <b>«✔ 이 로봇 값 저장»</b>을 눌러요. 로봇마다 몸이 달라서 이름으로 목록에 모아 두면 «불러오기»로 바로 쓸 수 있어요. (이 브라우저에만 저장돼요 — 오래 남기려면 맨 위 «💾 저장»)' },
    { sel: '#calSaveRobot', mode: 'robot', txt: '<b>⑥ 🤖 로봇에 굽기</b><br>맞춘 자세를 <b>로봇 안에 넣어요.</b> 그러면 USB를 뽑고 전원을 껐다 켜도 이 자세로 시작해요. (로봇 연결이 필요해요)' },
    { sel: '#calShare', mode: 'robot', open: ['#calShare'], txt: '<b>🔁 다른 로봇의 값 쓰기</b><br>친구가 보내 준 값 12개를 붙여넣고 이름을 붙여 저장할 수 있어요. 내 값을 보낼 때는 «📋 값 12개 복사»를 눌러요.' },
    { sel: '#lvlSec', mode: 'robot', open: ['#lvlSec'], skipIfHidden: true, txt: '<b>⚖ 수평 확인 (선택)</b><br>마지막 점검이에요. 로봇을 평평한 바닥에 놓고 «화면에 수평계 보이기»를 켜 두면, 연결된 로봇의 몸통이 <b>±3° 안</b>인지 알려 줘요. <small>(«방향 알려주기»·«영점» 은 🧑‍🏫 선생님 설정이에요)</small>' },
    { sel: tabBtn('ctrl'), also: [tabBtn('code')], mode: 'robot', last: true, w: 330, txt: '<b>보정이 끝났어요 👏</b><br>이제 <b>🎮 조종</b>이나 <b>⌨ 코딩</b>으로 가서 로봇을 움직여 봐요. 보정값은 «💾 저장»으로 파일에도 남겨 두세요.' }
  ];

  TOURS.ctrl = [
    { sel: '#ctSec1', mode: 'ctrl', txt: '<b>🔢 ① 우리 번호 확인하고 맞추기</b><br>조립 탭에서 넣은 번호(라디오 그룹)가 <b>조종기와 로봇에서 같은지</b> 확인해요. 다르면 여기서 맞춰요. 출석번호를 쓰면 편해요. «▶ 3D로 보기»를 누르면 조종기 버튼을 누르는 순서를 보여 줘요.' },
    { sel: '#ctSec2', mode: 'ctrl', txt: '<b>🚶 ② 조종기로 걷게 하기</b><br><b>A 버튼을 누른 채</b> 조종기를 기울이면 그 방향으로 걸어요. 3D 조종기로 어느 방향으로 기울이는지 볼 수 있어요.' },
    { sel: '#ctSec3', mode: 'ctrl', txt: '<b>⚡ ③ 기능 키 (특별한 동작)</b><br>조종기의 B 버튼으로 특별한 동작(기능)을 불러요. 코딩 탭에서 내 코드를 넣은 칸도 여기서 불러 쓸 수 있어요.' },
    { sel: '#ctSec4', mode: 'ctrl', open: ['#ctSec4'], txt: '<b>🛠 ④ 안 움직일 때</b><br>번호가 맞는지, 마이크로비트와 배터리가 연결됐는지 차례로 확인하는 곳이에요.' },
    { sel: tabBtn('code'), mode: 'ctrl', last: true, w: 330, txt: '<b>다음은 ⌨ 코딩</b><br>조종기 말고 <b>내가 만든 코드</b>로 로봇을 움직여 봐요.' }
  ];

  TOURS.code = [
    { sel: '#pText', mode: 'code', example: '앉았다 서기', txt: '<b>① 코드 쓰기</b><br><b>Work(…)</b> 한 줄이 한 동작이고, <b>basic.pause(500)</b>은 쉬기예요. 틀린 줄이 있으면 입력창 아래에 <b>몇 번째 줄이 왜 틀렸는지</b>와 고치는 방법이 나와요.' },
    { sel: '#pRun', mode: 'code', txt: '<b>② ▶ 실행</b><br>3D 화면 아래 막대의 «▶ 처음부터 실행»을 눌러요 (Ctrl+Enter 도 돼요). 화면 로봇이 움직여요. 로봇을 연결해 두었다면 <b>진짜 로봇도 같이</b> 움직여요. «■ 중지»로 멈춰요.' },
    { sel: '#pDelay', mode: 'code', txt: '<b>③ 실제 로봇 속도</b><br><b>25ms(보통)</b>와 <b>20ms(빠르게)</b> 중에서 골라요. 진짜 로봇 코드와 같은 값을 골라야 화면과 로봇의 동작 시간이 같아요.' },
    { sel: '#pMacros', mode: 'code', open: ['#exBox'], txt: '<b>④ 📚 예시 가져오기</b><br>동작 예시와 예제 음악이 있어요. 내 코드가 있으면 뒤에 <b>이어 붙이거나</b> 미리 보기만 할 수 있어요.' },
    { sel: '#bLib', mode: 'code', txt: '<b>⑤ «라이브러리 ↗» — 동작 라이브러리</b><br>걷기·앉기·춤처럼 <b>동작 영상과 코드</b>가 곡·동작별로 모여 있어요. 마음에 드는 동작의 <b>코드를 복사</b>해 와서 입력창에 붙이면 바로 실행해 볼 수 있어요. 새 창으로 열려요. 내 동작을 만들 때 <b>먼저 비슷한 동작이 있는지</b> 찾아보세요.' },
    { sel: '#cv', mode: 'code', center: true, txt: '<b>⑥ 다리를 끌어서 만들기</b><br>3D 로봇의 다리를 마우스로 끌면, 사이드바 «다리를 끌어 만든 Work»에 코드가 생겨요.' },
    { sel: '#bAppendWork', mode: 'code', demo: 'append', txt: '<b>⑦ 여러 줄에 추가</b><br>다리를 끌어 만든 자세가 <b>Work 한 줄</b>이 되었어요. «여러 줄에 추가»를 누르면 입력창에 한 줄이 더해져요. <small>(지금 눌러 볼게요…)</small>' },
    { sel: '#slotDet', mode: 'code', open: ['#slotDet'], txt: '<b>⑧ 🤖 내 코드를 로봇 동작 칸에</b><br>① 칸을 고르고 ② <b>«칸에 담기»</b> ③ <b>«🤖 로봇에 넣기»</b>를 누르면, 조종기로 부르는 그 동작이 <b>내 코드</b>로 바뀌어요. 전원을 껐다 켜도 남아요.' },
    { sel: '#toolsDet', mode: 'code', open: ['#toolsDet'], txt: '<b>⑨ 🛠 도구</b><br>자세 초기화, 입력 지우기, <b>복귀() 추가</b>(처음 자세로 돌아오기), 보정 Work 추가 같은 작은 도구가 모여 있어요.' },
    { sel: tabBtn('show'), mode: 'code', last: true, w: 330, txt: '<b>코드가 잘 되면 🎭 공연으로!</b><br>내 코드를 음악에 맞춰 로봇과 함께 공연해 봐요.' }
  ];

  TOURS.show = [
    { sel: '#shSecMusic', mode: 'show', txt: '<b>🎵 ① 음악</b><br>음악 파일을 골라요 (약 3분까지). 아래 플레이어로 들어 볼 수 있어요.' },
    { sel: '#shSecEd', mode: 'show', txt: '<b>✂ ② 섹션 · 클립</b><br>음악을 <b>구간(섹션)</b>으로 나누고, 구간마다 <b>동작 코드(클립)</b>를 채워요.<br>순서: <b>🎵 음악 넣기 → ✂ 섹션 나누기 → 🧩 클립 채우기</b>. «클립 시작 미세 조정»으로 음악과 박자를 맞춰요.' },
    { sel: '#shTl', mode: 'show', txt: '<b>⏱ 시간표</b><br>빨간 선이 지금 위치예요. 눌러서 옮기고, 구간 경계는 끌어서 바꿔요. 아래 <b>▶ 재생</b>을 누르면 음악과 화면 로봇이 같이 움직여요.' },
    { sel: '#pText', mode: 'show', txt: '<b>🧩 클립 코드 쓰기</b><br>시간표에서 구간을 누르면 <b>그 구간의 동작 코드</b>가 이 입력창에 나와요. 여기서 고치면 그 구간의 클립이 바뀌어요. 코드를 쓰는 법은 ⌨ 코딩 탭과 같아요.' },      // 클립을 실제로 쓰는 곳 (공통검토 #39)
    { sel: '#shSecSave', mode: 'show', open: ['#shSecSave'], txt: '<b>💾 ③ 공연 작품</b><br>이름을 붙여 저장해 두면 다음에 불러올 수 있어요. 다만 <b>이 브라우저에만</b> 저장돼서 사라질 수 있으니, 오래 남기려면 맨 위 «💾 저장»으로 파일을 만들어요.' },
    { sel: '#shSecSend', mode: 'show', txt: '<b>🤖 ④ 로봇에 넣기</b><br>«🤖 로봇에 넣기»를 누르면 공연 코드가 로봇에 들어가요. 아래 표시가 <b>«✅ 같아요»</b>가 되면 준비 끝!<br>시간표 아래의 «연결된 로봇도 함께»를 켜고 ▶ 재생하면 음악·화면·로봇이 <b>같이</b> 움직여요.' },
    { sel: '#shTimeDet', mode: 'show', open: ['#shTimeDet'], txt: '<b>⏱ 음악·로봇이 어긋날 때 (고급)</b><br><b>① 처음부터 어긋나면</b> 로봇이 음악보다 먼저 움직일 때 «로봇 출발을 늦추기» 숫자를 키워요 (보통 100~200).<br><b>② 곡 끝으로 갈수록 어긋나면</b> (화면 로봇이 진짜 로봇보다 먼저 끝날 때) «🤖 로봇에 맞추기»를 눌러요. 진짜 로봇이 한 번 끝까지 움직여 보고 화면 로봇의 속도를 자동으로 맞춰 줘요.' },
    { sel: '#shSecMulti', mode: 'show', open: ['#shSecMulti'], txt: '<b>🤖🤖 ⑤ 여러 대 함께 공연하기</b><br>조종기 한 대로 로봇 여러 대를 같은 음악에 맞춰 움직여요. 로봇마다 보정 값을 불러와 «로봇에 넣기»를 해 두면 돼요.' },
    { sel: tabBtn('lab'), mode: 'show', last: true, w: 330, txt: '<b>공연 준비 끝!</b><br>다음은 <b>🔬 실험</b> — 로봇이 왜 넘어지고 어디에 힘이 걸리는지 과학으로 살펴봐요.' }
  ];

  TOURS.lab = [
    { sel: '#bPhys2', mode: 'lab', open: ['#labSec'], txt: '<b>🔬 ① 물리 모드</b><br>중력과 마찰을 계산해서 로봇이 <b>넘어지거나 미끄러지는지</b> 보여 줘요. 켜고 코드를 ▶ 실행해 봐요.' },
    { sel: '#pLoad', mode: 'lab', txt: '<b>② 부하 분석</b><br>동작할 때 <b>서보모터마다 얼마나 큰 힘(토크)이 걸리는지</b>를 표로 보여 줘요. 힘이 큰 곳은 붉게 표시돼요.' },
    { sel: '#bLab', mode: 'lab', txt: '<b>③ 과학 실험실</b><br>무게중심·중력·바닥 재질·로봇 무게를 바꿔 가며 결과를 표로 비교해요. <b>가설을 세우고 확인</b>하는 활동에 써요.' },
    { sel: '#pSafe', mode: 'lab', open: ['#pSafe'], skipIfHidden: true, txt: '<b>④ 안전하게 줄이기</b><br>위험선을 넘는 동작의 각도를 자동으로 줄여 코드를 고쳐 줘요. 마음에 안 들면 «줄이기 되돌리기»로 원래 코드로 돌아가요. («부하 분석 설정» 안에 있어요)' },
    { sel: '#pcode', mode: 'lab', txt: '<b>분석할 코드</b><br>분석하는 코드는 이 입력창의 코드예요. 코드를 고치고 다시 분석하면 어떻게 달라지는지 비교할 수 있어요.' }
  ];

  TOURS.lib = [
    { sel: '#libSec', mode: 'lib', open: ['#libSec'], txt: '<b>📁 자료</b><br>수업에 쓰는 것을 한곳에 모아 두었어요.<br>🎮 <b>조종기 프로그램(.hex)</b>, 🤖 <b>로봇 프로그램(.hex)</b>, 조립 영상, <b>동작 라이브러리</b> 링크가 있어요. 항목을 누르면 열리거나 내려받아져요.' }
  ];

  /* ---------------- 안내 실행 ---------------- */
  let activeBox = null, activeEnd = null;      // activeEnd: 열려 있는 안내의 데모를 되돌리는 함수 — 새 안내를 켤 때 먼저 부른다 (공통검토 #20)
  function openParents(el) { for (let p = el && el.parentElement; p; p = p.parentElement) { if (p.tagName === 'DETAILS' && !p.open) p.open = true; } }
  const shown = el => !!(el && (el.offsetParent !== null || el.getClientRects().length));

  function start(name) {
    const steps = TOURS[name]; if (!steps) return;
    const startMode = (typeof MODE !== 'undefined' && MODE.cur) || document.body.dataset.mode;
    if (activeBox) { try { if (activeEnd) activeEnd(); } catch (e) { } activeBox.remove(); activeBox = null; activeEnd = null; }
    document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing'));
    const opener = document.activeElement;      // 안내를 닫으면 키보드 초점을 여기로 돌려준다 (공통검토 #25)
    const box = document.createElement('div'); box.id = 'coach'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '사용 안내'); document.body.appendChild(box); activeBox = box;
    const keep = { code: $('#pText') ? $('#pText').value : '', demo: false };
    const restore = () => { if (!keep.demo) return; keep.demo = false; window.__tourDemo = false; try { const ta = $('#pText'); ta.value = keep.code; ta.dispatchEvent(new Event('input')); ta.scrollTop = 0; POSE.base = null; POSE.insertW = null; ensureFlat(); applyD(new Array(12).fill(0)); angRefresh(true); poseOutput(); } catch (e) { } };
    let k = 0, dir = 1; const skipped = new Set();      // 건너뛴 숨은 단계 — 번호가 3/11 → 5/11 로 뛰지 않게 (공통검토 #39)      // dir: 숨은 단계를 건너뛸 방향 (◀ 이전이면 뒤로) — 늘 앞으로 건너뛰어서 숨은 단계 앞으로 못 돌아갔다 (공통검토 #19)
    activeEnd = restore;
    const finish = done => {
      const ae = document.activeElement, back = !ae || ae === document.body || box.contains(ae);
      box.remove(); activeBox = null; activeEnd = null; document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing')); restore();
      setSeen(name === 'all' ? 'all' : name); if (name === 'all') { try { localStorage.setItem('robot_coach', '1'); } catch (e) { } }
      if (name !== 'all') setSeen(name);
      if (typeof setMode === 'function') setMode(name === 'all' ? (done ? 'asm' : startMode) : (TABS[name] ? name : startMode), true);
      paintBanner();
      if (back && opener && opener !== document.body && document.contains(opener) && opener.offsetParent !== null) { try { opener.focus({ preventScroll: true }); } catch (e) { } }
    };
    const demoAppend = () => {
      try {
        if (!ensureRobot()) return; stopMotion(); ensureFlat(); applyD(new Array(12).fill(0)); POSE.base = curD.slice(); if (!keep.demo) keep.code = $('#pText') ? $('#pText').value : keep.code; keep.demo = true; window.__tourDemo = true;      // 시연 직전 코드를 보관 — 안내를 열 때 것으로 되돌려서 안내를 따라 쓴 코드가 사라졌다 (공통검토 #24)
        const d = curD.slice(); d[1] += 14; d[2] -= 10; d[4] += 14; d[5] -= 10; applyD(d); angRefresh(true); poseOutput();
        const myTok = demoTok; setTimeout(() => { if (activeBox !== box || !keep.demo || myTok !== demoTok) return; const b = $('#bAppendWork'); if (b && !b.disabled) { b.click(); const t = box.querySelector('.cTxt'); if (t) t.innerHTML = '<b>여러 줄에 추가</b><br>입력창에 <b>Work 한 줄</b>이 더해졌어요! 이렇게 자세를 만들고 «추가»를 반복하면 동작이 한 줄씩 쌓여요.<br><small>(안내가 끝나면 원래 코드로 돌아가요)</small>'; } }, 1500);      // 단계를 옮길 때마다 바뀌는 표 — «이전» 뒤 «다음» 으로 같은 단계에 돌아와도 앞 예약은 무효 (공통검토 #24 보충)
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
      demoTok++;
      document.querySelectorAll('.coachRing').forEach(e => e.classList.remove('coachRing'));
      if (keep.demo && !steps[k].demo) restore();      // 데모 단계에서 «◀ 이전» 으로 나가도 되돌린다 — 다음 쪽만 보던 때는 가짜 Work 줄이 남고 자동 저장이 멈췄다 (공통검토 #20)
      const S = steps[k];
      if (S.mode && typeof MODE !== 'undefined' && MODE.cur !== S.mode) setMode(S.mode, true);
      (S.open || []).forEach(s => { const e = $(s); if (e && e.tagName === 'DETAILS') e.open = true; else if (e) openParents(e); });
      let el = $(S.sel);
      if (el) openParents(el);
      if (!el || (!shown(el) && !S.center)) { if (S.skipIfHidden || !el || !shown(el)) { skipped.add(k); k += dir; if (k < 0) { dir = 1; k = 0; } if (k < steps.length) show(); else finish(true); return; } }
      skipped.delete(k); const nTot = steps.length - skipped.size, nNow = k + 1 - [...skipped].filter(i => i < k).length;
      if (S.demo === 'append') demoAppend();
      let ringEl = el; if (S.ring === 'label') ringEl = el.closest('label') || el.parentElement || el;
      const my = ++seq; box.style.opacity = '0'; box.style.pointerEvents = 'none'; if (!S.center) ringEl.classList.add('coachRing'); (S.also || []).forEach(s => { const e2 = $(s); if (e2) e2.classList.add('coachRing'); });
      const dots = steps.map((_, i) => '<i class="' + (i === k ? 'on' : '') + '"></i>').join('');
      box.innerHTML = '<div class="cTxt">' + S.txt + '</div><div class="cBtn"><span>' + nNow + ' / ' + nTot + '</span><button type="button" class="cSkip">건너뛰기</button>' + (k > 0 ? '<button type="button" class="cPrev">◀ 이전</button>' : '') + '<button type="button" class="pri cNext">' + (k < steps.length - 1 ? '다음 ▶' : '끝내기') + '</button></div>';
      box.querySelector('.cSkip').onclick = () => finish(false);
      const pv = box.querySelector('.cPrev'); if (pv) pv.onclick = () => { dir = -1; k = Math.max(0, k - 1); show(); };
      box.querySelector('.cNext').onclick = () => { dir = 1; k++; k < steps.length ? show() : finish(true); };
      /* 입력창이 비어 있을 때만 바로 실행해 볼 예시 한 줄 — 빈 채로 따라가면 ② 실행에서 «Work 코드를 찾지 못했어요» 로 첫 실행이 실패했다 (공통검토 #26)
         코드가 이미 있으면 단추를 보이지 않고, 눌러도 비어 있을 때만 넣는다 */
      const exTa = $('#pText'), exCode = S.example && typeof MACROS !== 'undefined' && MACROS[S.example];
      if (exCode && exTa && !exTa.value.trim()) {
        const eb = document.createElement('button'); eb.type = 'button'; eb.className = 'cEx'; eb.style.cssText = 'display:block;margin-top:8px';
        eb.textContent = '📋 예시 한 줄 넣기 (' + S.example + ')';
        eb.onclick = () => { if (exTa.value.trim()) return; exTa.value = '// 예시: ' + S.example + ' — 숫자 하나를 바꿔서 다시 실행해 봐요\n' + exCode; exTa.dispatchEvent(new Event('input')); eb.disabled = true; eb.textContent = '✓ 넣었어요 — «다음 ▶» 에서 실행해 봐요'; };
        box.querySelector('.cTxt').appendChild(eb);
      }
      if (!S.center) await scrollToTarget(ringEl); else await new Promise(r => setTimeout(r, 60));
      if (my !== seq || !document.body.contains(box)) return;
      const bw = S.w || 320; box.style.width = bw + 'px';
      const target = (S.ring === 'label' ? ringEl : el), rs = [target].concat((S.also || []).map(s => $(s)).filter(Boolean)).map(e => e.getBoundingClientRect());
      const r = { left: Math.min(...rs.map(a => a.left)), top: Math.min(...rs.map(a => a.top)), right: Math.max(...rs.map(a => a.right)), bottom: Math.max(...rs.map(a => a.bottom)) }; r.width = r.right - r.left; r.height = r.bottom - r.top;      // 가리킬 요소가 여럿이면 모두 감싼 네모를 기준으로 말풍선을 놓는다
      const bh = box.offsetHeight || 120; let x, y;
      if (S.center) { x = r.left + r.width / 2 - bw / 2; y = r.top + r.height * 0.55 - (S.last ? 80 : 0); box.className = 'cCenter'; }
      else { x = r.right + 12; y = r.top + r.height / 2 - bh / 2; box.className = 'cRight'; if (x + bw > innerWidth - 8) { x = Math.max(8, r.left); y = r.bottom + 10; box.className = 'cBelow'; if (y + bh > innerHeight - 8 && r.top - bh - 10 >= 8) y = r.top - bh - 10; } }      // 아래에 자리가 없으면 위로 — 공연 시간표처럼 큰 것을 가리지 않게 (공통검토 #39)
      box.style.left = Math.max(8, Math.min(innerWidth - bw - 8, x)) + 'px'; box.style.top = Math.max(8, Math.min(innerHeight - bh - 8, y)) + 'px';
      box.style.opacity = '1'; box.style.pointerEvents = '';
      const ae = document.activeElement;      // 키보드로 따라가는 중이면(초점이 말풍선·시작 단추·빈 곳에 있으면) «다음» 으로 옮긴다 — 입력창에서 쓰는 중이면 빼앗지 않는다 (공통검토 #25)
      if (!ae || ae === document.body || (ae === opener && !/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) || box.contains(ae)) { const nb = box.querySelector('.cNext'); if (nb) try { nb.focus({ preventScroll: true }); } catch (e) { } }
    };
    show();
  }
  window.coachStart = name => start(name || 'all');
  window.TOURS = TOURS;

  /* ---------------- 단추 · 알림 ---------------- */
  const curTab = () => (typeof MODE !== 'undefined' && MODE.cur) || document.body.dataset.mode || 'asm';
  function paintBanner() {
    const m = curTab(), b = $('#tutBanner'), tb = $('#bTabTour'); if (tb) tb.textContent = '❓ ' + (TABS[m] || '이 탭') + ' 안내';
    if (!b) return; const show = !getSeen(m) && getSeen('all') && !$('#coach') && TOURS[m];      /* getSeen 은 늘 참/거짓이라 «!== undefined» 가 늘 참이었다 → 전체 안내를 본 뒤에만 (공통검토 #38) */
    const wb = $('#wkBox'); if (wb && wb.nextElementSibling !== b) wb.after(b);      // 저장 줄(💾)과 «다른 이름으로 · 새 작업» 줄 사이에 끼지 않게 그 아래로 (#38)
    b.style.display = show ? 'block' : 'none'; if (show) b.querySelector('b').textContent = TABS[m] + ' 탭이 처음이세요?';
  }
  function init() {
    const st = document.createElement('style');
    st.textContent = '#tutBanner{display:none;margin:0 0 8px;padding:6px 8px;border:1px solid #6b5a1f;border-radius:8px;background:#2b2610;font-size:12.5px;line-height:1.45}#tutBanner .tbRow{display:flex;gap:6px;margin-top:5px}#tutBanner button{padding:4px 8px;font-size:12px;cursor:pointer}#coach{transition:opacity .18s}#coach .cBtn button{white-space:nowrap;padding:5px 9px}.coachRing{animation:coachPulse 1.2s ease-out 2}@keyframes coachPulse{0%{box-shadow:0 0 0 0 rgba(79,156,255,.85)}100%{box-shadow:0 0 0 16px rgba(79,156,255,0)}}#coach .cBtn{flex-wrap:wrap;gap:6px}#bTour,#bTabTour{white-space:nowrap}';
    document.head.appendChild(st);
    const bt = $('#bTour'); if (bt) bt.onclick = () => start('all');
    const tt = $('#bTabTour'); if (tt) tt.onclick = () => start(curTab());
    const bc = $('#bCoach'); if (bc) bc.onclick = () => start('all');
    const tabs = $('#modeTabs');
    if (tabs && !$('#tutBanner')) {
      const nb = document.createElement('div'); nb.id = 'tutBanner'; nb.innerHTML = '<b>💡 처음이세요?</b><div>이 탭에서 할 일을 순서대로 알려 드릴게요.</div><div class="tbRow"><button type="button" class="pri" id="tutGo">❓ 안내 보기</button><button type="button" id="tutNo">괜찮아요</button></div>';
      tabs.after(nb);
      $('#tutGo').onclick = () => start(curTab()); $('#tutNo').onclick = () => { setSeen(curTab()); paintBanner(); };
    }
    if (tabs) tabs.addEventListener('click', () => setTimeout(paintBanner, 120));
    setInterval(paintBanner, 800); paintBanner();
    let seen = false; try { seen = localStorage.getItem('robot_coach') === '1'; } catch (e) { }
    if (!seen) setTimeout(() => { if (!activeBox) start('all'); }, 1200);      // 그사이 직접 연 안내가 있으면 덮어쓰지 않는다 (공통검토 #38)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
