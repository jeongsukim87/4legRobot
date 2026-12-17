/* 🎯 조종 미션 — 3D 조종기를 끌어 보며 조종법을 익힌다 (시나리오: 안티그래비티 초안, 2026-12-17)
   · ctrl_tab.js 가 끌기·누르기를 끝낼 때 'ctrl:act' 이벤트(A끌기:N · B끌기:E · B연타:2)를 보낸다. 여기서는 그 이벤트와 «우리 번호» 칸 변경만 듣는다.
   · 실제 로봇이 없어도 된다. 건너뛰기·다시 하기 가능, 진행은 이 컴퓨터에 보관한다. */
(function () {
  const $ = id => document.getElementById(id), main = $('main'), pad = $('ctPad');
  if (!main || !pad) return;
  const MIS = [
 {
  "id": "step",
  "title": "입구로 들어가기",
  "story": "무너진 건물 입구에 도착했어요. 조종기로 거미봇을 건물 안으로 들여보내요.",
  "goal": "A 버튼을 누른 채 위로 끌어 거미봇을 앞으로 걷게 하세요.",
  "need": [
   "A끌기:N"
  ],
  "hints": [
   "화면 속 조종기에서 왼쪽에 있는 A 버튼을 찾아보세요.",
   "A 버튼을 마우스로 누른 채 위쪽으로 끌었다가 놓으면 거미봇이 앞으로 걸어요."
  ],
  "done": "멋지게 첫 걸음을 떼었으니 이제 복도를 막은 돌무더기를 피해 가 봐요."
 },
 {
  "id": "dodge",
  "title": "돌무더기 피하기",
  "story": "복도 한가운데에 커다란 돌무더기가 길을 막고 있어요. 왼쪽과 오른쪽으로 옮겨 다니며 지나갈 길을 찾아야 해요.",
  "goal": "A 버튼을 왼쪽과 오른쪽으로 한 번씩 끌어 거미봇을 양옆으로 걷게 하세요.",
  "need": [
   "A끌기:W",
   "A끌기:E"
  ],
  "hints": [
   "아까처럼 A 버튼을 누른 채 이번에는 옆 방향으로 끌어 보세요.",
   "A 버튼을 왼쪽으로 끌었다가 놓고, 이어서 오른쪽으로도 끌었다가 놓으면 둘 다 성공해요."
  ],
  "done": "양옆으로 거뜬히 길을 살폈으니 다음에는 비스듬한 좁은 틈을 빠져나가 봐요."
 },
 {
  "id": "slant",
  "title": "좁은 틈 지나기",
  "story": "쓰러진 기둥들 사이로 비스듬한 좁은 틈이 나 있어요. 똑바로 가면 부딪히니 비스듬히 움직여 빠져나가야 해요.",
  "goal": "A 버튼을 오른쪽 위와 왼쪽 위로 비스듬히 한 번씩 끌어 좁은 틈을 지나가세요.",
  "need": [
   "A끌기:NE",
   "A끌기:NW"
  ],
  "hints": [
   "A 버튼은 앞뒤양옆뿐 아니라 비스듬한 네 방향으로도 끌 수 있어요.",
   "A 버튼을 누른 채 오른쪽 위쪽으로 끌었다가 놓고, 왼쪽 위쪽으로도 한 번 더 끌었다가 놓아 보세요."
  ],
  "done": "좁은 틈도 척척 빠져나왔으니 이제 B 버튼으로 특별한 구조 기능을 써 봐요."
 },
 {
  "id": "skill",
  "title": "구조 기능 켜기",
  "story": "어두운 방 안에서 도움이 필요한 사람을 찾았어요. 이제 B 버튼을 끌어 거미봇의 기능 A와 기능 B를 써 볼 차례예요.",
  "goal": "B 버튼을 위와 오른쪽으로 한 번씩 끌어 기능 A와 기능 B를 실행하세요.",
  "need": [
   "B끌기:N",
   "B끌기:E"
  ],
  "hints": [
   "조종기 오른쪽의 B 버튼을 똑바로 끌어 보세요. 비스듬히 놓으면 취소돼요.",
   "B 버튼을 누른 채 위로 끌었다 놓으면 기능 A, 오른쪽으로 끌었다 놓으면 기능 B가 켜져요."
  ],
  "done": "기능 A와 기능 B를 깔끔하게 해냈으니 이제 더 빠른 긴급 신호를 보내 봐요."
 },
 {
  "id": "signal",
  "title": "긴급 신호 보내기",
  "story": "밖에 있는 구조 대원들에게 위치를 빨리 알려야 해요. B 버튼을 짧게 연달아 누르면 기능 E와 기능 F를 바로 켤 수 있어요.",
  "goal": "B 버튼을 짧게 2번, 이어서 짧게 3번 연달아 눌러 기능 E와 기능 F를 실행하세요.",
  "need": [
   "B연타:2",
   "B연타:3"
  ],
  "hints": [
   "이번에는 끌지 말고 B 버튼을 짧고 빠르게 톡톡 눌러 보세요.",
   "B 버튼을 짧게 연달아 2번 누르면 기능 E, 3번 누르면 기능 F가 실행돼요."
  ],
  "done": "긴급 신호를 멋지게 보냈으니 이제 실제 로봇과 연결할 «우리 번호»를 맞춰 봐요."
 },
 {
  "id": "number",
  "title": "우리 번호 맞추기",
  "story": "이제 실제 거미봇과 함께 출동할 마지막 준비예요. 조종기와 로봇은 0부터 50 사이에서 같은 «우리 번호»여야 서로 말이 통해요.",
  "goal": "화면의 «우리 번호» 칸에서 숫자를 바꿔 조종기와 로봇의 번호를 정해 보세요.",
  "need": [
   "번호바꾸기"
  ],
  "hints": [
   "화면에서 «우리 번호»가 적힌 숫자 칸을 찾아 0부터 50 사이의 다른 숫자로 바꿔 보세요.",
   "실제 조종기와 로봇을 켤 때도 불빛에 뜬 번호가 같은지 확인하고, 같으면 두 기기에서 각각 A+B를 같이 눌러 확정해요."
  ],
  "done": "모든 조종 훈련을 훌륭하게 마쳤으니 이제 실제 거미봇의 불빛 번호를 맞춰 구조 현장에 출동해 봐요."
 }
];
  const KEY = 'ctrl_mission_done';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) { return []; } };
  const doneSet = new Set(load()), save = () => { try { localStorage.setItem(KEY, JSON.stringify([...doneSet])); } catch (_) { } };
  const css = document.createElement('style');
  css.textContent = `#ctMis{display:none;position:absolute;left:14px;top:64px;z-index:26;width:min(360px,46%);padding:10px 14px;border-radius:14px;background:#101626f2;border:1px solid #4f9cff;color:#e6edff;font-size:13px;line-height:1.5;box-shadow:0 6px 24px #0008}
#ctMis .hd{display:flex;gap:8px;align-items:center;margin-bottom:4px}#ctMis .hd b{font-size:14px;color:#ffd166;flex:1}#ctMis .hd small{color:#9aa6c4}
#ctMis .st{color:#bcd4ef}#ctMis .go{margin:4px 0;font-weight:700}
#ctMis .need{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}#ctMis .need span{padding:2px 8px;border-radius:10px;background:#1b2540;border:1px solid #3a4a6e;font-size:12px}#ctMis .need span.ok{background:#16603f;border-color:#54debb}
#ctMis .hint{margin:4px 0;padding:5px 8px;border-radius:8px;background:#2a2616;color:#ffe9a8}
#ctMis .ok{color:#8fe9d6;font-weight:700}
#ctMis .row{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}#ctMis button{padding:4px 10px;font-size:12px}
#ctMisBtn{white-space:nowrap}body:not([data-mode="ctrl"]) #ctMisBtn,body:not([data-mode="ctrl"]) #ctMis{display:none!important}
#ctMisBtn.on{background:#4f9cff;color:#071427}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'ctMis'; main.appendChild(box);
  // 다른 탭의 «🎯 미션» 처럼 맨 위 안내 줄에 둔다 (조종 탭에서만 보인다)
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'ctMisBtn'; btn.title = '3D 조종기를 끌어 보며 조종법을 익히는 미션이에요';
  const tour = $('bTabTour'); if (tour) tour.parentElement.insertBefore(btn, tour.nextSibling); else pad.appendChild(btn);
  let cur = -1, got = new Set(), hintN = 0, finished = false;
  const label = m => ({ 'A끌기': 'A 끌기', 'B끌기': 'B 끌기', 'B연타': 'B 연타' }[m.split(':')[0]] || '번호 바꾸기');
  const DIRN = { N: '앞', S: '뒤', W: '왼쪽', E: '오른쪽', NE: '오른쪽 앞', NW: '왼쪽 앞', SE: '오른쪽 뒤', SW: '왼쪽 뒤' };
  const FNN = { N: '기능 A', E: '기능 B', S: '기능 C', W: '기능 D' };
  const nm = n => { const [k, v] = n.split(':'); return k === 'A끌기' ? 'A → ' + DIRN[v] : k === 'B끌기' ? 'B → ' + FNN[v] : k === 'B연타' ? 'B ' + v + '번 누르기' : '번호 바꾸기'; };
  const refreshBtn = () => { btn.textContent = cur >= 0 ? '🎯 미션 닫기' : '🎯 미션 (' + doneSet.size + '/' + MIS.length + ')'; btn.classList.toggle('on', cur >= 0); };
  function draw() {
    refreshBtn();
    if (cur < 0) { box.style.display = 'none'; return; }
    const m = MIS[cur]; box.style.display = 'block';
    const need = m.need.map(n => '<span class="' + (got.has(n) ? 'ok' : '') + '">' + (got.has(n) ? '✓ ' : '') + nm(n) + '</span>').join('');
    let h = '<div class="hd"><b>🎯 ' + (cur + 1) + '. ' + m.title + '</b><small>' + (cur + 1) + ' / ' + MIS.length + '</small></div>';
    if (finished) {
      h += '<div class="ok">✅ ' + m.done + '</div><div class="row">' + (cur + 1 < MIS.length ? '<button data-a="next" class="pri">다음 미션 ▶</button>' : '<button data-a="close" class="pri">마치기</button>') + '</div>';
    } else {
      h += '<div class="st">' + m.story + '</div><div class="go">' + m.goal + '</div><div class="need">' + need + '</div>';
      if (hintN) h += '<div class="hint">💡 ' + m.hints.slice(0, hintN).join('<br>💡 ') + '</div>';
      h += '<div class="row"><button data-a="hint">💡 힌트</button><button data-a="skip">건너뛰기</button><button data-a="close">닫기</button></div>';
    }
    box.innerHTML = h;
  }
  function start(i) { cur = i; got = new Set(); hintN = 0; finished = false; draw(); }
  function act(a) {
    if (cur < 0 || finished) return;
    const m = MIS[cur]; if (!m.need.includes(a) || got.has(a)) return;
    got.add(a);
    if (m.need.every(n => got.has(n))) { finished = true; doneSet.add(m.id); save(); }
    draw();
  }
  window.addEventListener('ctrl:act', e => act(e.detail));
  $('ctAtt')?.addEventListener('change', () => act('번호바꾸기'));
  $('ctAtt')?.addEventListener('input', () => act('번호바꾸기'));
  box.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'hint') { hintN = Math.min(2, hintN + 1); draw(); }
    else if (a === 'skip' || a === 'next') { if (cur + 1 < MIS.length) start(cur + 1); else start(-1); }
    else if (a === 'close') start(-1);
  });
  btn.addEventListener('click', () => { if (cur >= 0) return start(-1); const first = MIS.findIndex(m => !doneSet.has(m.id)); start(first < 0 ? 0 : first); });
  new MutationObserver(() => { if (document.body.dataset.mode !== 'ctrl' && cur >= 0) start(-1); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  refreshBtn();
})();
