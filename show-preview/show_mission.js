/* 🎯 공연 미션 — «축하 공연» 이야기를 따라 공연 탭을 익힌다 (시나리오: 안티그래비티 초안, 판정 연결: 클로드 · 2026-12-17)
   · 점수 없이 완료 ✓ 와 장별 진행만 센다. 4장(진짜 로봇)은 선택이라 안 해도 1~3장으로 수료한다.
   · perform_editor.js 가 보내는 'show:event'(split·edge·merge·offset·play·lintblock·save·bscore)와 ShowCtl.view() 를 읽기만 한다. */
(function () {
  const $ = id => document.getElementById(id), main = $('main');
  if (!main) return;
  const MIS = [
 {
  "id": "beat",
  "chapter": "1장 무대 열기",
  "title": "연습 박자 틀기",
  "story": "건물에서 사람을 구해 낸 거미봇 구조대가 마을 광장에서 감사 축하 공연을 열어요. 안무 감독이 되어 먼저 음악 파일 없이도 나오는 연습 박자부터 틀어 봐요.",
  "goal": "연습 박자를 불러오고 재생해 무대 박자를 확인해요.",
  "checks": [
   "연습 박자 불러오기",
   "▶ 재생 단추 누르기"
  ],
  "hints": [
   "왼쪽 ① 음악 칸에서 연습 박자를 꺼내고 아래에서 재생해 봐요.",
   "왼쪽 ① 음악 칸의 박자만 30초 단추를 누른 뒤 아래 ▶ 재생 단추를 눌러 박자 소리를 들어요."
  ],
  "done": "광장에 신나는 박자 소리가 울려 퍼졌으니, 이제 시간표를 구간으로 나누어 볼까요!"
 },
 {
  "id": "split",
  "chapter": "1장 무대 열기",
  "title": "시간표 나누기",
  "story": "공연은 인사, 신나는 춤, 마무리처럼 차례대로 나뉘어야 멋져요. 긴 시간표를 여러 토막으로 나누어 안무를 넣을 자리를 만들어요.",
  "goal": "시간표를 나누어 구간을 3개 이상 만들어요.",
  "checks": [
   "구간 3개 이상 만들기"
  ],
  "hints": [
   "화면 아래 시간표에서 나누고 싶은 곳의 메뉴를 열어 봐요.",
   "화면 아래 시간표를 마우스 오른쪽 단추로 누르거나 길게 눌러 메뉴에서 여기서 구간 나누기를 골라 구간을 3개 이상 만들어요."
  ],
  "done": "시간표를 알맞게 나누어 무대 자리를 만들었으니, 이제 각 구간의 길이를 다듬어 볼까요!"
 },
 {
  "id": "edge",
  "chapter": "1장 무대 열기",
  "title": "경계선 옮기기",
  "story": "인사 구간이 너무 짧거나 길면 다음 춤으로 넘어갈 때 어색해져요. 구간 사이의 경계선을 움직여 박자에 맞게 길이를 조절해요.",
  "goal": "시간표의 경계선을 끌어 옮겨 구간 길이를 바꿔요.",
  "checks": [
   "경계선 끌어 옮기기"
  ],
  "hints": [
   "화면 아래 시간표에서 두 구간이 만나는 세로 선을 찾아 움직여 봐요.",
   "화면 아래 시간표에서 구간 사이 경계선에 마우스를 대고 옆으로 끌어 원하는 위치에 놓아요."
  ],
  "done": "경계선을 옮겨 구간 길이를 조절했으니, 이제 나눈 구간을 다시 합치는 방법도 익혀 봐요!"
 },
 {
  "id": "merge",
  "chapter": "1장 무대 열기",
  "title": "두 구간 합치기",
  "story": "안무를 떠올려 보니 앞뒤 두 구간을 하나로 이어서 길게 춤추는 편이 더 신나겠어요. 나뉜 구간을 앞 구간과 합쳐 하나로 만들어 봐요.",
  "goal": "구간 하나를 골라 앞 구간과 합쳐 하나로 만들어요.",
  "checks": [
   "앞 구간과 합치기"
  ],
  "hints": [
   "둘째 이후 구간에서 메뉴를 열어 합치기 항목을 찾아봐요.",
   "합치고 싶은 뒤쪽 구간을 마우스 오른쪽 단추로 누르거나 길게 눌러 메뉴에서 앞 구간과 합치기를 선택해요."
  ],
  "done": "시간표를 자유롭게 나누고 합치게 되었으니, 이제 2장에서 거미봇의 첫 안무를 채워 넣어요!"
 },
 {
  "id": "first",
  "chapter": "2장 안무 채우기",
  "title": "첫 동작 채우기",
  "story": "무대 시간표가 준비되자 거미봇이 반짝이며 첫 춤을 기다려요. 첫 구간에 멋진 동작을 넣고 음악에 맞춰 움직이는 모습을 확인해요.",
  "goal": "첫 구간에 동작을 넣고 음악과 함께 재생해 봐요.",
  "checks": [
   "첫 구간에 동작 넣기",
   "음악과 함께 재생하기"
  ],
  "hints": [
   "시간표에서 첫 구간을 고른 뒤 동작을 넣고 아래 재생 단추를 눌러 봐요.",
   "첫 구간을 눌러 코드 입력칸에 동작 코드를 쓰거나 코드 주머니에서 동작 블록을 가져온 뒤 ▶ 재생 단추를 눌러요."
  ],
  "done": "거미봇이 박자에 맞춰 첫 춤을 멋지게 췄으니, 이제 구간 길이에 꼭 맞게 안무를 다듬어 볼까요!"
 },
 {
  "id": "fit",
  "chapter": "2장 안무 채우기",
  "title": "구간에 딱 맞추기",
  "story": "동작이 너무 길면 다음 구간으로 넘치고, 너무 짧으면 거미봇이 중간에 멈춰 서요. 맞춤 상자를 보면서 구간 길이에 딱 맞는 안무를 완성해요.",
  "goal": "동작을 조절해 맞춤 상자에 ✓ 맞아요가 나오게 만들어요.",
  "checks": [
   "맞춤 상자 ✓ 맞아요"
  ],
  "hints": [
   "맞춤 상자에 시간이 넘는지 남는지 확인하면서 동작을 줄이거나 늘려 봐요.",
   "맞춤 상자에 몇 초 넘어요가 뜨면 동작을 줄이고 몇 초 남아요가 뜨면 동작을 더 넣어 ✓ 맞아요가 되게 맞춰요."
  ],
  "done": "안무 길이가 구간에 딱 들어맞았으니, 이제 한 구간을 느리게 반복하며 꼼꼼히 살펴봐요!"
 },
 {
  "id": "repeat",
  "chapter": "2장 안무 채우기",
  "title": "느리게 반복 보기",
  "story": "진짜 안무 감독님은 어려운 동작을 천천히 여러 번 돌려 보며 점검해요. 지금 구간만 반복해서 틀고 절반 속도로 거미봇의 발걸음을 살펴봐요.",
  "goal": "🔁 구간 반복 단추와 ½ 단추를 켜고 동작을 자세히 확인해요.",
  "checks": [
   "🔁 구간 반복 켜기",
   "½ 단추로 느리게 보기"
  ],
  "hints": [
   "한 구간만 계속 돌려 보는 단추와 절반 속도로 보는 단추를 함께 켜 봐요.",
   "🔁 구간 반복 단추와 ½ 단추를 둘 다 누른 뒤 ▶ 재생 단추를 눌러 절반 속도로 반복되는 모습을 봐요."
  ],
  "done": "느린 반복으로 거미봇의 움직임을 꼼꼼히 점검했으니, 이제 클립 시작 위치도 딱 맞게 맞춰 볼까요!"
 },
 {
  "id": "offset",
  "chapter": "2장 안무 채우기",
  "title": "시작 위치 맞추기",
  "story": "거미봇의 동작이 박자보다 살짝 일찍 시작하거나 늦게 나오면 호흡이 어긋나요. 클립 시작 위치를 조금씩 움직여 박자와 딱 맞아떨어지게 맞춰요.",
  "goal": "여기서 시작 단추나 클립 시작 ±로 클립 시작 위치를 바꿔요.",
  "checks": [
   "클립 시작 위치 바꾸기"
  ],
  "hints": [
   "동작이 시작하는 위치를 앞뒤로 조금씩 옮기는 단추를 찾아 눌러 봐요.",
   "원하는 곳에서 여기서 시작 단추를 누르거나 클립 시작 ±를 눌러 클립 시작 위치를 조금씩 맞춰요."
  ],
  "done": "박자에 맞춰 시작 순간을 멋지게 맞췄으니, 이제 둘째 구간에도 새로운 동작을 이어서 채워 봐요!"
 },
 {
  "id": "second",
  "chapter": "2장 안무 채우기",
  "title": "둘째 동작 넣기",
  "story": "첫 번째 춤이 끝났는데 둘째 구간이 비어 있으면 관객들이 아쉬워할 거예요. 둘째 구간에도 신나는 동작을 넣어 안무가 자연스럽게 이어지게 만들어요.",
  "goal": "둘째 구간을 고르고 동작을 넣어 첫 구간과 이어지는 안무를 만들어요.",
  "checks": [
   "둘째 구간에 동작 넣기"
  ],
  "hints": [
   "시간표에서 두 번째 구간을 먼저 누른 뒤 동작을 채워 봐요.",
   "화면 아래 시간표에서 둘째 구간을 누르고 코드 입력칸에 동작 코드를 쓰거나 코드 주머니에서 동작 블록을 가져와 넣어요."
  ],
  "done": "두 구간이 자연스럽게 이어지는 멋진 춤이 완성됐으니, 이제 3장 리허설에서 실수 없이 점검해 봐요!"
 },
 {
  "id": "fix",
  "chapter": "3장 리허설",
  "title": "막힌 코드 고치기",
  "story": "리허설에서는 공연 중 코드가 막혔을 때 침착하게 고치는 연습도 필요해요. 공연에서 쓸 수 없는 로고 누르기나 소리 기다리기 블록을 일부러 넣어 보고, 막힌 알림이 뜨면 직접 지워 고쳐 봐요.",
  "goal": "입력 블록을 넣어 막힌 코드 알림을 본 뒤 지워서 다시 재생해요.",
  "checks": [
   "막힌 코드 알림 보기",
   "고쳐서 다시 재생하기"
  ],
  "hints": [
   "먼저 로고 누르기나 소리 기다리기 블록을 넣어 재생해 본 뒤, 알려 주는 곳을 지워 봐요.",
   "코드 주머니에서 로고 누르기나 소리 기다리기 블록을 넣고 ▶ 재생 단추를 눌러 막힌 알림을 확인한 뒤, 그 블록을 지우고 다시 ▶ 재생 단추를 눌러요."
  ],
  "done": "막힌 코드를 척척 찾아 고쳐 냈으니, 이제 정성껏 만든 작품을 목록에 안전하게 저장해 둬요!"
 },
 {
  "id": "save",
  "chapter": "3장 리허설",
  "title": "내 작품 저장하기",
  "story": "열심히 짠 거미봇 구조대의 축하 공연 안무가 사라지면 너무 아깝겠지요. 작품에 멋진 이름을 붙여서 목록에 차곡차곡 저장해 둬요.",
  "goal": "작업 이름 칸에 이름을 적고 📌 목록에 저장 단추를 눌러 저장해요.",
  "checks": [
   "작품 목록에 저장하기"
  ],
  "hints": [
   "작품 이름을 먼저 적은 뒤 압정 모양의 저장 단추를 눌러 봐요.",
   "작업 이름 칸에 공연 작품 이름을 적고 📌 목록에 저장 단추를 눌러 목록에 저장해요."
  ],
  "done": "소중한 공연 작품이 안전하게 저장됐으니, 이제 무대 시작 신호에 맞춰 B를 누르는 연습을 해 봐요!"
 },
 {
  "id": "bpractice",
  "chapter": "3장 리허설",
  "title": "B 누르기 연습",
  "story": "무대 조명이 켜지는 순간 음악과 거미봇이 한꺼번에 출발해야 공연이 빛나요. 숫자 세기에 딱 맞춰 B를 누르는 연습으로 감독의 호흡을 맞춰 봐요.",
  "goal": "🎯 B 누르기 연습 단추를 누르고 안내에 맞춰 B를 눌러 봐요.",
  "checks": [
   "B 누르기 연습하기"
  ],
  "hints": [
   "과녁 모양의 B 누르기 연습 단추를 누르고 숫자를 끝까지 지켜봐요.",
   "🎯 B 누르기 연습 단추를 누른 뒤 3, 2, 1, 0 지금 B! 신호에 딱 맞춰 B를 눌러요."
  ],
  "done": "리허설까지 완벽하게 마쳤으니, 진짜 거미봇이 있다면 4장 진짜 무대에도 도전해 봐요!"
 },
 {
  "id": "robot",
  "chapter": "4장 진짜 무대",
  "title": "진짜 로봇 춤추기",
  "story": "화면 속에서 연습하던 안무를 이제 책상 위 진짜 거미봇이 펼칠 차례예요. 거미봇을 USB로 연결해 화면의 음악에 맞춰 실제로 춤추게 해 봐요.",
  "goal": "로봇을 USB로 연결하고 연결된 로봇도 함께 재생으로 춤추게 해요.",
  "checks": [
   "연결된 로봇도 함께 재생"
  ],
  "hints": [
   "거미봇을 컴퓨터에 USB로 먼저 연결한 뒤 함께 재생 기능을 켜 봐요.",
   "로봇을 USB로 연결한 뒤 연결된 로봇도 함께 재생을 켜고 ▶ 재생 단추를 눌러 거미봇이 함께 움직이는지 봐요."
  ],
  "done": "진짜 거미봇이 음악에 맞춰 멋지게 춤췄으니, 이제 공연 조종기로 마지막 합동 공연을 열어 볼까요!"
 },
 {
  "id": "concert",
  "chapter": "4장 진짜 무대",
  "title": "광장 합동 공연",
  "story": "드디어 마을 광장에 사람들이 모이고 거미봇 구조대의 감사 축하 합동 공연이 시작돼요. 공연 조종기를 연결해 번호를 맞추고 신호를 보내 신나는 무대를 열어 봐요.",
  "goal": "공연 조종기를 연결해 같은 번호로 맞춘 뒤 공연 시작으로 합동 공연을 해요.",
  "checks": [
   "공연 조종기로 합동 공연"
  ],
  "hints": [
   "공연 조종기 마이크로비트를 연결하고 거미봇과 번호가 같은지 확인해 봐요.",
   "공연 조종기 마이크로비트를 연결해 로봇과 같은 번호로 맞춘 뒤 공연 시작을 눌러 합동 공연을 펼쳐요."
  ],
  "done": "마을 광장의 감사 축하 공연을 대성공으로 마쳤으니, 이제 감독님만의 새로운 음악과 안무도 자유롭게 만들어 봐요!"
 }
];
  const OPTIONAL = new Set(['robot', 'concert']);
  const KEY = 'show_mission_done';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) { return []; } };
  const doneSet = new Set(load()), save = () => { try { localStorage.setItem(KEY, JSON.stringify([...doneSet])); } catch (_) { } };
  const view = () => { try { return window.ShowCtl?.view?.() || null; } catch (_) { return null; } };
  // 미션마다: 이번 미션을 시작한 뒤 일어난 알림(flag)과 지금 화면 상태(v)로 체크 칸을 켠다. 한 번 켜지면 유지한다.
  const CHECK = {
    beat: (v, f) => [v.song, f.play && v.song],
    split: (v, f) => [v.secs.length >= 3 && f.split],
    edge: (v, f) => [f.edge],
    merge: (v, f) => [f.merge],
    first: (v, f) => [!!v.secs[0]?.has, !!v.secs[0]?.has && f.playAfterFirst],
    fit: v => [v.secs.some(s => s.has && s.fit)],
    repeat: v => [v.repeat, v.rate < 1],
    offset: (v, f) => [f.offset],
    second: v => [v.secs.filter(s => s.has).length >= 2],
    fix: (v, f) => [f.lintblock, f.lintblock && f.playAfterLint],
    save: (v, f) => [f.save],
    bpractice: (v, f) => [f.bscore],
    robot: (v, f) => [f.robot],
    concert: (v, f) => [f.concert],
  };
  const css = document.createElement('style');
  css.textContent = `#shMis{display:none;position:absolute;right:14px;top:64px;z-index:26;width:min(360px,46%);padding:10px 14px;border-radius:14px;background:#101626f2;border:1px solid #4f9cff;color:#e6edff;font-size:13px;line-height:1.5;box-shadow:0 6px 24px #0008}
#shMis .hd{display:flex;gap:8px;align-items:center;margin-bottom:4px}#shMis .hd b{font-size:14px;color:#ffd166;flex:1}#shMis .hd small{color:#9aa6c4}
#shMis .ch{font-size:11px;color:#8fe9d6;margin-bottom:2px}#shMis .st{color:#bcd4ef}#shMis .go{margin:4px 0;font-weight:700}
#shMis .need{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}#shMis .need span{padding:2px 8px;border-radius:10px;background:#1b2540;border:1px solid #3a4a6e;font-size:12px}#shMis .need span.ok{background:#16603f;border-color:#54debb}
#shMis .hint{margin:4px 0;padding:5px 8px;border-radius:8px;background:#2a2616;color:#ffe9a8}#shMis .okm{color:#8fe9d6;font-weight:700}
#shMis .row{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}#shMis button{padding:4px 10px;font-size:12px}
#shMisBtn{white-space:nowrap}body:not([data-mode="show"]) #shMisBtn,body:not([data-mode="show"]) #shMis{display:none!important}#shMisBtn.on{background:#4f9cff;color:#071427}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'shMis'; main.appendChild(box);
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'shMisBtn'; btn.title = '축하 공연을 준비하며 공연 탭 사용법을 익히는 미션이에요';
  const tour = $('bTabTour'); if (tour) tour.parentElement.insertBefore(btn, tour.nextSibling); else main.appendChild(btn);
  let cur = -1, got = [], flags = {}, hintN = 0, finished = false, timer = 0;
  const core = () => MIS.filter(m => !OPTIONAL.has(m.id));
  const refreshBtn = () => { btn.textContent = cur >= 0 ? '🎯 미션 닫기' : '🎯 미션 (' + core().filter(m => doneSet.has(m.id)).length + '/' + core().length + ')'; btn.classList.toggle('on', cur >= 0); };
  function draw() {
    refreshBtn();
    if (cur < 0) { box.style.display = 'none'; return; }
    const m = MIS[cur]; box.style.display = 'block';
    const need = m.checks.map((c, i) => '<span class="' + (got[i] ? 'ok' : '') + '">' + (got[i] ? '✓ ' : '') + c + '</span>').join('');
    let h = '<div class="ch">' + m.chapter + (OPTIONAL.has(m.id) ? ' · 선택' : '') + '</div><div class="hd"><b>🎯 ' + m.title + '</b><small>' + (cur + 1) + ' / ' + MIS.length + '</small></div>';
    if (finished) {
      h += '<div class="okm">✅ ' + m.done + '</div><div class="row">' + (cur + 1 < MIS.length ? '<button data-a="next" class="pri">다음 미션 ▶</button>' : '') + '<button data-a="close">닫기</button></div>';
    } else {
      h += '<div class="st">' + m.story + '</div><div class="go">' + m.goal + '</div><div class="need">' + need + '</div>';
      if (hintN) h += '<div class="hint">💡 ' + m.hints.slice(0, hintN).join('<br>💡 ') + '</div>';
      h += '<div class="row"><button data-a="hint">💡 힌트</button><button data-a="skip">건너뛰기</button><button data-a="close">닫기</button></div>';
    }
    box.innerHTML = h;
  }
  function evaluate() {
    if (cur < 0 || finished) return;
    const v = view(); if (!v) return;
    const m = MIS[cur], res = CHECK[m.id](v, flags);
    let changed = false;
    res.forEach((ok, i) => { if (ok && !got[i]) { got[i] = true; changed = true; } });
    if (got.length && got.every(Boolean)) { finished = true; doneSet.add(m.id); save(); changed = true; }
    if (changed) draw();
  }
  function start(i) { cur = i; got = i >= 0 ? MIS[i].checks.map(() => false) : []; flags = {}; hintN = 0; finished = false; clearInterval(timer); if (i >= 0) timer = setInterval(evaluate, 600); draw(); evaluate(); }
  window.addEventListener('show:event', e => {
    if (cur < 0 || finished) return; const d = e.detail || {}, v = view(); if (!v) return;
    if (d.type === 'play') { flags.play = true; if (v.secs[0]?.has) flags.playAfterFirst = true; if (flags.lintblock) flags.playAfterLint = true; if (d.robot) flags.robot = true; if (d.concert) flags.concert = true; }
    else flags[d.type] = true;
    setTimeout(evaluate, 0);
  });
  box.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'hint') { hintN = Math.min(2, hintN + 1); draw(); }
    else if (a === 'skip' || a === 'next') start(cur + 1 < MIS.length ? cur + 1 : -1);
    else if (a === 'close') start(-1);
  });
  btn.addEventListener('click', () => { if (cur >= 0) return start(-1); const first = MIS.findIndex(m => !doneSet.has(m.id) && !OPTIONAL.has(m.id)); start(first < 0 ? 0 : first); });
  new MutationObserver(() => { if (document.body.dataset.mode !== 'show' && cur >= 0) start(-1); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  refreshBtn();
})();
