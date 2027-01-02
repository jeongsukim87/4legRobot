import { h } from './dom.js';

const find = sel => document.querySelector(sel);
const step = (sel, txt, done, tab) => ({ sel, txt, done, tab });
const mine = step('.seg button:first-child', '«🎵 내 곡»에서 연습할 곡을 골라요.', () => find('[data-pick=examples]'), 'songs');
const examples = step('[data-pick=examples]', '«🎵 기존 곡»을 열어요. 음악과 시차도 함께 들어 있어요. 시차는 음악과 춤이 시작하는 시간 차이예요.', () => find('[data-pick=examples].on'));
const take = step('.cards.tall button[aria-label$=" 가져오기"]', '마음에 드는 곡 옆에서 «가져오기»를 눌러요.', (_, state) => state.imported);
const play = step('#tlPlay', '주변을 비우고 «▶ 재생»을 눌러요. 연결한 로봇도 움직일 수 있어요.', (_, state) => state.playing);
const pause = step('#tlPlay', '춤을 잠깐 보고 «⏸ 멈춤»을 눌러요.', (_, state) => !state.playing);
const emergency = step('#liveStop', '위험하면 «⛔ 비상 멈춤»을 눌러요. 무선이라 모두 멈췄는지 눈으로 확인해요.');
const gallery = step('[data-pick=gallery]', '«🖼 갤러리»를 열어요. 공연만 나와서 올라온 공연이 없으면 비어 있어요.', null, 'songs');
const share = step('.seg button:last-child', '«👀 학생 곡»을 열어요. 학생이 만든 곡을 모두 볼 수 있어요.', () => find('.seg button:last-child[aria-pressed=true]'));
const friends = { ...share, txt: '«👀 친구 곡»을 열어요. 친구가 보여 준 곡만 나와요.' };
const ctrl = '컨트롤러는 컴퓨터에 꽂아 로봇에 무선 신호를 보내는 마이크로비트예요.';
const code = step('#bCode', '«👝 코드 주머니»에서 블록으로 춤을 바꿔요. 닫혀 있으면 이 단추를 눌러 열어요.');
const section = step('#codeSec select[aria-label="구간"]', '구간은 곡을 짧게 나눈 한 부분이에요. 여기 목록이나 아래 시간표에서 바꿀 구간을 골라요. «📜 전체 코드 (보기만)»는 고칠 수 없어요.');
const edit = step('#codeEditorModes', '«🧩 블록»에서 왼쪽의 동작 종류나 맨 아래 «＋ 블록 넣기»를 눌러요. 글로 고치려면 «{ } 자바스크립트»를 눌러요.');
const save = step('#codeFoot', '춤을 고치면 코드 주머니 아래에 «💾 저장»이 나와요. 눌러야 바꾼 춤이 남아요.');
const editing = [code, section, edit, save];
const robots = step('.modeTabs button:nth-child(2)', '«🤖 로봇»을 눌러요.', el => el?.getAttribute('aria-current') === 'page');
const connect = step('.hub .row button.big:first-child + button.big:last-child', '«🎮 가짜 로봇으로 연습»을 눌러요. 화면 속 로봇이 연결돼요.', (_, state) => state.connected);
const show = step('.modeTabs button:nth-child(3)', '«🎪 공연»을 눌러요.', el => el?.getAttribute('aria-current') === 'page');
const add = step('#qAdd summary', '«＋ 공연할 곡 넣기»를 펼쳐요.', () => find('#qAdd[open]'));
const put = step('#qAdd .card button:enabled', '공연할 곡 옆에서 «＋ 넣기»를 눌러요. 위에서부터 차례로 공연해요.', () => find('.mv'));
const appendSong = { ...put, done: (_, state) => state.added };
const run = step('#qGo', '주변을 비우고 «▶ 처음부터 공연»을 눌러요. 연결한 로봇도 움직일 수 있어요.', (_, state) => state.running);
const finish = step('#qGo', '«⏹ 공연 끝내기»를 눌러요.', (_, state) => !state.queued);
const moving = '연결된 진짜 로봇이 움직일 수 있어요.';
const warning = ctrl + ' ' + moving;
const addRobot = '.kids .stack > .row > button:first-child';
const group = step(addRobot, '보정은 로봇의 기본 자세를 맞추는 일이에요. «＋ 로봇 추가»에서 모두 몇 대인지 골라 한 번에 만들고, 하나씩 눌러 보정해요.');
const hub = step('.hub h2, .hubLine', ctrl);
const controller = step('.hub .row button.big:first-child', '로봇에 끼우지 않은 다른 마이크로비트 V2를 USB로 꽂아요. «🔌 컨트롤러 연결»을 눌러 그 기기를 골라요.');
const team = step('.hub .row.small', '팀 번호는 컨트롤러와 로봇이 함께 쓰는 번호예요. 보통 0번 그대로 둬요. 옆 반과 신호가 섞여서 바꾸면 로봇마다 프로그램을 다시 넣어요.');
const support = '다리가 걸리지 않게 몸통을 받쳐요. 다리 관절에서 손가락을 떼고 배터리를 켜요. 다리가 꺾이거나 떨리면 바로 배터리를 꺼요.';
const power = step('.kids h2', '컨트롤러를 연결한 뒤에 해요. ' + support);
const battery = step('.calSteps', '연결과 프로그램 넣기를 마쳐요. ' + support);
const ready = step('.kids .cards', '자세가 안정되면 다리가 서로 닿지 않게 넓은 바닥에 놓아요. 로봇마다 «준비됨»이 뜨는지 확인해요.');
const robotName = step('#view section:first-of-type input', '«로봇 이름 (예: 1모둠)»을 적어요. 번호는 서로 다르게 골라요. 다른 춤을 출 로봇만 B로 바꾸면 선생님이 «🎪 공연»에서 B의 춤을 골라요.');
const robotLink = step('#view section:nth-of-type(2) summary', '로봇 배터리는 끈 채로 로봇에 끼운 마이크로비트를 USB로 꽂아요. «🔌 로봇 연결»을 눌러요.');
const calibrate = step('.calSteps', '보정은 로봇의 기본 자세를 맞추는 일이에요. «더 보기»에서 «화면 로봇도 같이 움직이기 (방향 확인용)»를 끄면 목표 모양이 고정돼요.');
const stand = step('.calSay .big', '몸통을 받치고 다리 관절에서 손가락을 떼요. «🤖 기본 자세로 세우기»를 눌러요. 다리가 꺾이거나 떨리면 바로 배터리를 꺼요.');
const adjust = step('.calSteps', '«다음 ▶»으로 허리, 허벅지, 무릎 순서로 맞춰요. Shift를 누르고 다리를 끌면 조금씩 움직여요.');
const joints = [
  '허벅지 위 나사에서 무릎 아래 나사로 봐요. 오른쪽은 몸통과 직각, 왼쪽은 앞뒤로 45°씩 벌려요.',
  '허벅지 위 나사와 무릎 아래 나사가 같은 높이가 되게 해요.',
  '아랫다리가 바닥과 수직이고 네 발이 모두 바닥에 닿게 해요.'
];
const check = step('.calSteps button:last-child', '몸통을 받치고 다리 관절에서 손가락을 떼요. «5. 점검»에서 «▶ 점검 자세 보기»를 눌러요. 다리가 꺾이거나 떨리면 바로 배터리를 꺼요.');
const putRobot = step('#view section:nth-of-type(4) .stack button:first-child', '«💾 저장하고 로봇에 넣기»를 눌러요. 안에 있던 프로그램은 지워져요. 끝날 때까지 USB 케이블을 빼지 않아요.');
const back = step('.botHead button', '넣기가 끝나면 로봇 배터리를 꺼요. «← 로봇들»을 누른 뒤 로봇의 USB 케이블을 빼요. 곡만 바꾸면 다시 넣지 않아도 돼요.');
const choose = step('.card .t[aria-pressed]', '보고 싶은 곡을 골라요. 내 곡으로 남기려면 «📥 내 곡으로 복사»를 눌러요.');
const file = step('.tiles .file', '받은 곡 파일은 «📂 파일»에서 골라요.');
const paste = step('[data-pick=paste]', '«📋 붙여 넣기»를 열어요. 전체 코드를 붙이고 «내 곡에 넣기»를 눌러요.');
const studio = step('[data-pick=studio]', '«🕷 스튜디오»를 열어요. 이 브라우저에 저장한 공연 옆에서 «가져오기»를 눌러요.');
const music = step('.tlBar button:last-child', '음악이 들리는지 확인해요. «음원 없음»이면 «🎵 음원 넣기»를 눌러요.');
const delay = step('[aria-label="로봇 시차 (밀리초)"]', '시차는 음악과 춤이 시작하는 시간 차이예요. 로봇이 빠르면 ＋로, 늦으면 −로 맞춰요. 1000은 1초예요.');
export const TOURS = {
  first: [
    step('.modeTabs', '로봇 없이 5분이면 공연까지 해 볼 수 있어요.', null, 'songs'),
    mine, examples, take, play, pause, robots, connect, show, add, put, run, emergency, finish,
    step('.modeTabs', '여기까지가 공연의 전체 흐름이에요. 진짜 로봇은 «📖 그림 사용법»을 보며 준비해요.')
  ],
  others: [mine, gallery, step('.cards.tall .card button.pri', '원하는 공연 옆에서 «가져오기»를 눌러요.'),
    share, choose, mine, file, paste, studio, play, music, pause, show, add,
    appendSong, step('.mv', '공연 순서에 넣은 곡을 확인해요.')],
  songs: [mine, examples, take, gallery, step('#view section:last-of-type h2', '내 곡에서 제목을 골라요. 직접 만들려면 «＋ 새 곡»을 눌러요.'), play],
  code: editing,
  timeline: [step('.tlScroll canvas', '시간표를 누르거나 끌어 빨간 선을 옮겨요. 빨간 선이 지금 자리예요. 시간표를 누른 뒤에는 좌우 화살표 키로 1초씩 옮길 수 있어요.'), play,
    step('.tlBar [aria-pressed]', '같은 춤을 다시 보려면 «🔁 구간 반복»을 눌러요. 구간은 곡을 짧게 나눈 한 부분이에요.'),
    music, delay],
  robots: [group, step('.kids .row button[title^="USB"]', '번호를 모르면 로봇 배터리를 끄고 USB로 꽂아요. «🔍 꽂은 로봇 찾기»를 누르면 그 로봇의 화면이 열려요.'),
    step('.kids .card .t, ' + addRobot, '로봇 이름을 하나씩 눌러 연결해요. 없으면 «＋ 로봇 추가»를 눌러요. 역할은 로봇이 어떤 춤을 출지 정하는 표시예요. 같은 춤이면 모두 A로 둬요.'),
    hub, team, controller, power, ready, emergency],
  bot: [robotName, robotLink, calibrate, battery, stand, adjust, check, putRobot, back],
  show: [hub, controller, add, appendSong,
    step('.card .more select', '역할은 로봇이 어떤 춤을 출지 정하는 표시예요. «B 역할 로봇의 춤»에서 곡을 골라요. 모두 같은 춤이면 «A와 같은 춤»을 그대로 둬요.'),
    step('#qSet select', '«곡 사이»에서 쉬는 시간을 골라요. 직접 시작하려면 «내가 누르면 시작»을 골라요.'),
    step('.mv', '«↑»와 «↓»로 순서를 바꿔요. 곡이 두 개 이상이면 옮길 수 있어요.'),
    step('.hub .tune summary', '«음악과 로봇이 어긋나면»을 펼쳐요. 로봇이 빠르면 오른쪽으로, 늦으면 왼쪽으로 옮겨요.'),
    step('#qStored summary', '무선이 약하면 «컴퓨터 없이 공연하기 (선택)»로 춤을 미리 넣어요. 컨트롤러의 A~G 단추로 1~7번 곡을 시작할 수 있어요.'), emergency, run],
  room: [step('.classWay', '학생들과 함께하려면 선생님의 갤러리 시트에서 방을 열어요. 이 차례대로 해요.'), step('#view form', '학생마다 별명으로 «＋ 학생 만들기»를 눌러요. 방 주소와 아이디, 비밀번호는 그 학생에게만 알려 줘요.'),
    step('#view .cards', '함께할 학생이 명단에 있는지 봐요. «🎵 곡»에서 «👀 학생 곡»을 열면 만든 춤이 모여요.')],
  student: [mine, examples, take, play, pause, ...editing,
    step('#codeClose', '저장했으면 «✕»를 눌러 코드 주머니를 닫아요.', () => find('#pouchBox[hidden]')),
    step('.more input[type=checkbox]', '친구에게 보여 주려면 «친구에게 이 곡 보여 주기»를 켜요. 선생님은 내 곡을 볼 수 있어요.'), friends]
};

const setRoom = [
  step('#classCopy', '«🔗 링크 복사»를 눌러요. 이 반 학생에게만 보내요. 학생은 그림을 보고 방을 골라요.'),
  step('#participants', '들어온 학생의 별명을 확인해요. 명단은 15초마다 다시 받아요.'),
  step('#assignments', '곡 옆에서 맡을 사람을 골라요. 곡이 없으면 «🎵 곡»에서 먼저 넣어요.'),
  step('#roomActions', '«방 닫기»를 누르면 새로 들어올 수 없어요. «다시 열기»로 방을 열어요. 옮길 때는 «다른 방으로»를 눌러요. «방 지우기»는 되돌릴 수 없어요.')
];
const allSongs = { ...share, txt: '«👀 방의 모든 곡»을 열어요. 이 방의 춤을 모두 볼 수 있어요.' };
const claim = step('.cards .card button.pri', '아직 아무도 맡지 않은 곡에서 «🙋 내가 맡기»를 눌러요. 맡은 곡은 «그만 맡기»로 돌려줘요.');

/* 접힌 칸 안에 있는 것도 자리는 있다고 나오므로 checkVisibility 로 한 번 더 본다 */
const visible = el => el?.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && el.checkVisibility?.() !== false;
function reveal(el) {
  for (let d = el?.closest?.('details'); d; d = d.parentElement?.closest?.('details')) {
    if (d.hidden) break;
    const sum = d.firstElementChild?.tagName === 'SUMMARY' ? d.firstElementChild : null;
    if (!d.open && sum !== el && !sum?.contains?.(el)) d.open = true;
  }
}

// 연결과 파일 선택이 끝나면 같은 단계에서도 단추와 설명이 함께 바뀐다.
function musicHint(current, el) {
  const song = find(music.sel);
  if (song?.disabled && (current === music || !visible(el))) return [song, '공연을 끝낸 뒤 음악을 고를 수 있어요.'];
  if (song?.textContent === '⬇ 음악 받는 중…') return [song, '음악을 다 받을 때까지 기다려요.'];
  if (song?.classList.contains('warn'))
    return [song, '음악 파일이 없어요. 이 단추를 누른 뒤 «📂 파일 고르기»로 음악 파일을 골라요.'];
  if (current === delay && !visible(el))
    return [song, '시차는 음악과 춤이 시작하는 시간 차이예요. «🎵 음원 넣기»로 음악을 넣으면 «로봇 시차» 칸이 나와요.'];
  if (current === music && song?.textContent !== '🎵 음원 넣기')
    return [song, '음악이 들리는지 확인해요. 음악을 바꾸려면 시간표 끝의 음악 이름을 눌러요.'];
  return [el, current.txt];
}

function hubHint(current, el, state) {
  const title = find(hub.sel);
  if (current === emergency) return visible(el) ? [el, emergency.txt] :
    [title, '컨트롤러를 연결하면 위에 빨간 «⛔ 비상 멈춤»이 나와요. 위험하면 눌러요. 무선이라 모두 멈췄는지 눈으로 확인해요.'];
  if (state.opening) return [title, '연결하는 중이에요. 잠시 기다려요.'];
  if (find('.hub p[role=status]') && !state.connected)
    return [title, '컨트롤러 프로그램을 넣고 있어요. 끝날 때까지 USB 케이블을 빼지 않아요.'];
  if (current === connect) {
    if (el?.textContent === '🎮 가짜 로봇으로 연습') return [el, connect.txt];
    return [title, '화면 속 로봇으로 연습하려면 먼저 «연결 끊기»를 눌러요.'];
  }
  if (state.connected) return [title, state.real ? '컨트롤러가 연결됐어요. 공연이 끝날 때까지 USB 케이블을 꽂아 둬요.' :
    '가짜 로봇으로 연습 중이에요. 진짜 로봇을 쓰려면 먼저 «연결 끊기»를 눌러요.'];
  if (el?.textContent === '🔌 다른 것 고르기')
    return [el, '«🔌 다른 것 고르기»로 이번만 이 기기를 목록에서 빼요. 컨트롤러로 바꾸면 로봇 프로그램과 보정값이 지워져요.'];
  if (el?.textContent === '⬇ 컨트롤러 프로그램 넣기')
    return [el, '안에 있던 프로그램이 지워져요. 로봇을 고르면 보정값도 지워져요. 기기가 맞으면 «⬇ 컨트롤러 프로그램 넣기»를 눌러요. 끝날 때까지 USB 케이블을 빼지 않아요.'];
  return [el, controller.txt];
}

function botHint(current, el, state) {
  const head = '#view section:nth-of-type(2)';
  const action = find(head + ' .pri.big');
  const fake = state.connected && !state.real;
  if (find(head + ' p[role=status]'))
    return [find(robotLink.sel), '프로그램을 넣고 있어요. 끝날 때까지 USB 케이블을 빼지 않아요.'];
  if (find(head + ' .hint'))
    return [find(head + ' .hint'), '같은 로봇이면 «로봇 안의 값», 마이크로비트를 옮겨 끼웠으면 «화면의 값»을 골라요. 먼저 골라야 보정하고 저장할 수 있어요.'];
  const stop = find('.calSay .warn');
  if (stop) return [stop, '점검을 멈추려면 «⏹ 점검 멈추기»를 눌러요. 몸통을 받치고 다리 관절에서 손가락을 떼요. 다리가 꺾이거나 떨리면 바로 배터리를 꺼요.'];
  if (current === robotLink || current === calibrate) {
    const label = action?.textContent;
    if (label === '🔌 가짜 로봇 연결') return [action, '«🔌 가짜 로봇 연결»을 눌러요. 화면 속 로봇으로 연습해요.'];
    if (label === '🔌 로봇 연결') return [action, current === robotLink ? robotLink.txt : '보정은 로봇의 기본 자세를 맞추는 일이에요. 먼저 «② 연결»에서 배터리를 끈 채 «🔌 로봇 연결»을 눌러요.'];
    if (label === '연결하는 중…') return [action, '로봇을 연결하는 중이에요. 배터리는 꺼 둬요.'];
    if (label?.startsWith('⬇ ') && find(head + ' [data-studio]'))
      return [action, '안에 있던 프로그램이 지워져요. 끝날 때까지 USB를 빼지 않아요. 되돌리려면 스튜디오 보정 탭에서 «로봇에 굽기»를 눌러요.'];
    if (label?.startsWith('⬇ ')) return [action, fake ? `«${label}»를 눌러요. 가짜 로봇에 넣는 연습이에요.` :
      `안에 있던 프로그램이 지워져요. 번호를 확인하고 «${label}»를 눌러요. 끝날 때까지 USB 케이블을 빼지 않아요.`];
    if (current === robotLink) return [el, fake ? '가짜 로봇과 연결됐어요.' : '연결됐어요. 값을 바꾸면 로봇이 바로 움직일 수 있어요.'];
  }
  if (current === calibrate || current === adjust) {
    const n = parseInt(find('.calSteps .on')?.textContent, 10);
    if (joints[n - 2]) return [el, joints[n - 2] + ' Shift를 누르고 다리를 끌면 조금씩 움직여요.'];
    if (n === 5) return [el, '숫자를 고치려면 «더 보기»에서 «관절 숫자 12개 보기»를 펼쳐요.'];
  }
  if (current === battery && fake) return [el, '진짜 로봇을 쓸 때는 이렇게 해요. ' + support];
  if (current === stand && el?.textContent !== '🤖 기본 자세로 세우기')
    return [find('.calSteps button:first-child'), '기본 자세로 세우는 단추는 «1. 준비»에 있어요. 이미 세웠다면 다음 단계로 넘어가요.'];
  if (current === stand && el.disabled) return [find(robotLink.sel), '먼저 «② 연결»에서 로봇을 연결하고 공연 프로그램을 넣어요.'];
  if (fake && current === putRobot) return [el, '«💾 저장하고 로봇에 넣기»를 누르면 화면에 저장하고 가짜 로봇에 넣어요.'];
  if (fake && current === back) return [el, '넣기가 끝나면 «← 로봇들»을 눌러요.'];
  if (current === check && find('.calSay .big')?.textContent === '▶ 점검 자세 보기') return [find('.calSay .big'), check.txt];
  return [el, current.txt];
}

function hint(current, student, state, inSet) {
  const el = find(current.sel);
  if (inSet) {
    if (current === mine) return [el, '«🎵 내가 맡은 곡»에서 연습할 곡을 골라요.'];
    if (current === choose) return [el, '보고 싶은 곡을 눌러요. 맡은 사람과 방장만 고칠 수 있어요.'];
    if (current === claim && !visible(el)) return !allSongs.done() ? [find(share.sel), '먼저 «👀 방의 모든 곡»을 눌러요. 아직 아무도 맡지 않은 곡에 «🙋 내가 맡기»가 있어요.'] :
      [find(share.sel), '지금은 맡을 수 있는 곡이 없어요. «🎵 내가 맡은 곡»에서 «🎵 기존 곡»이나 «＋ 새 곡»으로 곡을 넣어도 돼요.'];
    if (current === TOURS.songs[4]) return [el, '곡 제목을 골라요. 직접 만들려면 «＋ 새 곡»을 눌러요.'];
    if (student && find(music.sel)?.disabled && (editing.includes(current) || current === music || current === delay))
      return [find(share.sel), '맡은 곡만 고칠 수 있어요. «👀 방의 모든 곡»에서 맡을 곡을 골라요.'];
    if (current === save) return [find('#codeFoot .pri') || el, save.txt];
  }
  if (current === music || current === delay) return musicHint(current, el);
  if (current === hub && find(connect.sel)?.textContent === '🎮 가짜 로봇으로 연습')
    return [el, ctrl + ' 로봇이 없으면 «🎮 가짜 로봇으로 연습»을 눌러요.'];
  if (current === emergency || current === controller || current === connect) return hubHint(current, el, state);
  if (current === team && student)
    return [el, '팀 번호는 컨트롤러와 로봇이 함께 쓰는 번호예요. 선생님이 정해요. 바뀌면 로봇마다 프로그램을 다시 넣어요.'];
  if (TOURS.bot.includes(current) && current !== robotName) return botHint(current, el, state);
  if (current === play && !visible(el) && find(examples.sel))
    return [find(take.sel) || find(examples.sel), '«🎵 기존 곡»에서 곡 옆의 «가져오기»를 눌러요. 아래에 «▶ 재생»이 나와요.'];
  if (editing.includes(current) && !visible(el)) return [find(code.sel), code.txt];
  if (current === edit && find('#pText[readonly]')) return [find(section.sel), section.txt];
  if (current === save) {
    const shared = find(share.sel + '[aria-pressed=true]');
    const button = find('#codeFoot .pri');
    if (student && shared) return [button || el, '친구 곡을 고치면 «📥 내 곡으로 저장»이 나와요. 누르면 내 곡으로 남아요. 친구 곡은 그대로예요.'];
    if (!student && (shared || document.body.dataset.tab === 'show'))
      return [button || el, '학생 곡에서 «💾 저장»을 누르면 학생의 원래 곡이 바뀌어요. 바꾼 춤을 남기려면 곡을 고친 뒤 저장해요.'];
    return [button || el, save.txt];
  }
  if (current === run && !el) return [find(add.sel), '먼저 공연할 곡을 골라요. 곡 옆에서 «＋ 넣기»를 눌러요.'];
  if (current === run && el.textContent === '▶ 화면에서만 공연')
    return [el, '«▶ 화면에서만 공연»을 눌러요. 화면 속 로봇만 춤춰요.'];
  return [el, current.txt];
}

const paths = { first: 'path-look', others: 'path-others', bot: 'path-one', robots: 'path-many', room: 'path-class', student: 'student' };
const link = path => h('a', { href: 'guide/' + path, target: '_blank', rel: 'noopener' }, '📖 그림 사용법');
const button = (txt, onclick, props) => h('button', { type: 'button', onclick, ...props }, txt);
export function coach({ goTab, say = () => {}, blocked, screen, practice, alone = () => practice, inSet, status }) {
  const panel = h('div', { id: 'coach', role: 'region', 'aria-label': '따라 하기 안내' });
  const menu = h('div', { class: 'coachMenu', hidden: true });
  const welcome = h('div', { class: 'coachWelcome' }, h('span', {}, '처음이에요? 5분만 따라 해 봐요'),
    button('따라 하기', () => { dismiss(); tour('first', find('#help')); }, { class: 'pri' }), button('혼자 볼게요', dismiss));
  let active, origin, target, frame, student, imports = 0, seen = false;
  try { seen = !!localStorage.getItem('bigshow.coach'); } catch {}
  function dismiss() {
    seen = true; welcome.remove();
    try { localStorage.setItem('bigshow.coach', '1'); } catch {}
  }
  function clear() {
    cancelAnimationFrame(frame); target?.classList.remove('coachRing'); target = null;
    menu.hidden = true; find('#help')?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove("coaching"); panel.remove(); active = null;
  }
  function close() {
    clear();
    const replacement = origin?.dataset.tour && find('[data-tour="' + origin.dataset.tour + '"][data-index="' + origin.dataset.index + '"]');
    (origin?.isConnected ? origin : replacement || find('#help'))?.focus({ preventScroll: true });
  }
  const oneList = () => !student && (inSet || alone());
  function tour(name, from, index = 0, direction = 1) {
    clear();
    if (blocked()) return;
    origin = from;
    if (student && name === 'first') name = 'student';
    const skip = oneList() ? [mine, share, choose] : [];
    const steps = (inSet && name === 'room' ? setRoom : TOURS[name]).filter(s => !skip.includes(s));
    if (!inSet && name === 'room') practice ? steps.splice(1) : steps.shift();
    if (inSet && name === 'student') steps.splice(-2, 2, allSongs, claim);
    if (student && name === 'others') {
      steps.splice(steps.indexOf(show));
      steps[steps.indexOf(share)] = inSet ? allSongs : friends;
    }
    const last = steps.length - 1;
    const before = imports;
    const count = () => document.querySelectorAll('#view .mv').length;
    const slots = count();
    const visit = active = {};
    async function move(i) {
      const current = steps[i];
      const { sel, tab, done } = current;
      if (tab && document.body.dataset.tab !== tab) await goTab(tab);
      if (active !== visit) return;
      if (blocked() || (tab && document.body.dataset.tab !== tab)) return close();
      const complete = () => done?.(find(sel), { ...status(), imported: imports > before, added: current === appendSong && count() > slots });
      if ((current === power || current === ready) && status().connected && !status().real) return move(i + direction);
      if (direction > 0 && name === 'first' && current === add && find('.mv')) return move(steps.indexOf(run));
      if (current === choose && find('[data-pick=examples]')) return move(i + direction);
      const already = !!complete();
      if (direction > 0 && already && i < last) return move(i + 1);
      const next = () => tour(name, from, i + 1);
      const prev = button('◀ 이전', () => tour(name, from, i - 1, -1), { disabled: !i });
      const end = button('닫기', close);
      const final = name === 'first' && i === last;
      const message = h('div', { class: 'cTxt', 'aria-live': 'polite' });
      let shown;
      function describe(txt) {
        if (shown === txt) return;
        shown = txt;
        const [task, ...notes] = txt.split(/(?<=요\.) /);
        message.replaceChildren(h('b', {}, task), notes.join(' '));
        if (final && practice) message.append(h('div', {}, '만든 것은 이 브라우저에만 저장돼요. 다른 컴퓨터로 옮기거나 보관하려면 «💾 파일로 저장»을 눌러요.'));
        if (i === last) message.append(link('#' + (paths[name] || 'screen-' + name)));
      }
      panel.replaceChildren(
        h('progress', { value: i + 1, max: steps.length, 'aria-label': '따라 하기 진행률', style: 'width:100%;height:4px' }),
        message, h('div', { class: 'cBtn', style: 'justify-content:flex-end' }, prev, i < last && button('다음 ▶', next), end));
      document.body.classList.add('coaching'); document.body.append(panel);
      end.focus({ preventScroll: true });
      let hintAt = name === 'first' && current === play ? performance.now() + 6000 : null, openedEl = null;
      function track() {
        if (blocked()) return close();
        if (name === 'robots' && document.body.dataset.tab === 'cal') return tour('bot', from);
        if (name === 'bot' && document.body.dataset.tab === 'robots') return tour('robots', from, TOURS.robots.indexOf(hub));
        if (name === 'others' && i < steps.indexOf(play) && imports > before)
          return tour(name, from, steps.indexOf(play));
        if (!already && done && i < last && complete()) return next();
        const state = status();
        let [el, txt] = hint(current, student, state, inSet);
        if (name === 'bot' || current === team) {
          const fold = el?.closest?.('details.tune');
          if (fold && !fold.open && el !== fold.firstElementChild) fold.open = true;
        }
        if (name === 'others' && current === gallery && direction > 0 &&
            find('[data-pick=gallery].on') && find('.cards.tall .card button.pri')) return next();
        if (direction > 0 && current === choose && state.playing) return tour(name, from, steps.indexOf(music));
        if (name === 'others' && i === last && !student && !el)
          txt = '«🎵 곡»에서 춤이 있는 곡을 먼저 가져와요.';
        if (el?.closest?.('#side') && document.body.classList.contains('folded')) find('#fold')?.click();      // 접어 둔 왼쪽 창 안의 단추를 알려 줄 때는 창을 편다
        if (el && !visible(el) && el !== openedEl) { openedEl = el; reveal(el); }
        if (!visible(el)) {
          if (steps[i + direction]) return move(i + direction);
          el = find('.modeTabs');
          if (!el) return close();
        }
        const warn = state.real && (!index || current === play || current === run);
        const notice = txt.startsWith(ctrl) || txt.startsWith('컨트롤러') ? moving : warning;
        describe(warn ? notice + ' ' + txt : txt);
        if (hintAt !== null && performance.now() >= hintAt && !state.playing && visible(find(play.sel))) {
          message.append(h('div', {}, '음악이 안 나오면 다른 곡을 골라도 돼요. «다음 ▶»으로 넘어가도 돼요.'));
          hintAt = null;
        }
        if (target !== el) {
          target?.classList.remove('coachRing'); target = el; el.classList.add('coachRing');
          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
        place(panel, el);
        frame = requestAnimationFrame(track);
      }
      track();
    }
    move(index);
  }

  const busy = () => { const on = blocked(); if (on) say('진짜 로봇이 공연 중이에요. 공연을 끝낸 뒤 안내를 눌러요'); return on; };
  function toggle(e) {
    if (busy()) return;
    if (!menu.hidden) return close();
    clear(); origin = e.currentTarget;
    const item = (txt, name) => button(txt, () => tour(name, origin));
    menu.replaceChildren(item('👉 이 화면 따라 하기', screen()), item('🧭 처음부터 따라 하기', 'first'),
      item('📥 다른 사람의 춤 틀어 보기', 'others'), link(student ? '#student' : ''));
    origin.setAttribute('aria-expanded', 'true'); menu.hidden = false; menu.firstChild.focus();
    function watch() { if (blocked()) close(); else frame = requestAnimationFrame(watch); }
    watch();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && (active || !menu.hidden)) close(); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tour]');
    if (b) { if (!busy()) tour(b.dataset.tour, b, +b.dataset.index || 0); }
    else if (!menu.hidden && !e.target.closest('#help,.coachMenu')) clear();
  });
  return {
    imported() { imports++; },
    button: () => button('❓ 안내', toggle, { id: 'help', 'aria-expanded': false }),
    draw(me) {
      if (!me || blocked()) clear();
      if (!menu.hidden) find('#help')?.setAttribute('aria-expanded', 'true');
      if (!me) return;
      find('#top').append(menu);
      student = me.role !== 'teacher';
      if (!seen && !blocked()) find('#top').append(welcome);
      const titles = screen() === 'bot' ? '#view .calPart > summary' : '#view .sbSec:not(.hint) > h2';
      for (const title of document.querySelectorAll(titles)) {
        const name = title.textContent.startsWith('👀') ? 'others' : screen();
        const n = '①②③④'.indexOf(title.textContent[0]);
        const second = n === 1 || /^(내 곡|내가 맡은 곡|방의 모든 곡)/.test(title.textContent);
        const index = name === 'bot' ? TOURS.bot.indexOf([robotName, robotLink, calibrate, putRobot][n]) :
          name === 'robots' && title.closest('.hub') ? TOURS.robots.indexOf(hub) :
          name === 'others' ? TOURS.others.indexOf(choose) : name === 'room' ? Math.max(n, 0) : name === 'show' ? TOURS.show.indexOf(add) :
          name === 'student' && second ? TOURS.student.indexOf(find(inSet ? '.card.sel' : '.more input[type=checkbox]') ? play : examples) :
          second ? (oneList() ? 3 : 4) : 0;
        title.append(button('?', name === 'bot' ? e => e.preventDefault() : null, { class: 'coachHelp', 'data-tour': name, 'data-index': index,
          'aria-label': title.textContent + ' 따라 하기' }));
      }
    }
  };
}

function place(panel, el) {
  const z = +getComputedStyle(document.body).zoom || 1;
  const rect = node => {
    const r = node.getBoundingClientRect();
    return z === 1 ? r : new DOMRect(r.x / z, r.y / z, r.width / z, r.height / z);
  };
  const r = rect(el), w = panel.offsetWidth, h = panel.offsetHeight;
  const phone = innerWidth / z <= 560, bottom = innerHeight / z - h - 8;
  const left = phone ? 8 : r.right + w + 20 <= innerWidth / z ? r.right + 12 : Math.max(8, r.left - w - 12);
  let top = phone ? bottom : Math.max(8, Math.min(bottom, r.top));
  if (phone && el.closest('#pouchBox') && r.bottom > top - 8) top = Math.max(8, r.top - h - 12);
  const side = phone && el.closest('#side') && rect(find('#side')).top;
  if (side && top - side < r.height + 16) top = Math.max(8, side - h - 12);      // 아래 창이 낮으면 말풍선을 그 위로 올려 단추를 비워 둔다
  if (!phone && left + w > r.left && left < r.right) top = r.top > h + 16 ? r.top - h - 12 : Math.min(bottom, r.bottom + 12);
  const stop = rect(find('#liveStop'));
  if (stop.width && left < stop.right && left + w > stop.left && top < stop.bottom && top + h > stop.top)
    top = stop.top > h + 12 ? stop.top - h - 8 : stop.bottom + 8;
  panel.style.left = left + 'px'; panel.style.top = top + 'px';
  if (phone && el.closest('#side') && r.bottom > top - 8 && r.height < top - rect(find('#side')).top)
    find('#side').scrollTop += r.bottom - top + 8;
}
