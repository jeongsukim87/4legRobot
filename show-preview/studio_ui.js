/* studio_ui.js — 사이드바 고정 메뉴 · 중복 버튼 정리 · 탭별 바로가기 (2026-12-02)
   · 탭 7개 · 연결 상태 · 작업 파일 열기/저장 을 위쪽에 «고정» — 아래 내용만 스크롤한다
   · 코딩: 실행/일시정지/중지는 3D 화면 아래 막대 한 곳에만 둔다 (실행 대상 표시) · 예시 불러오기를 코딩창 바로 위로
   · 실험: «물리 모드» 단추는 탭마다 한 곳만 (실험 탭은 사이드바의 큰 단추, 다른 탭은 위쪽 줄)
   · 보정: «기본 자세 맞추기 · 따라 하기» 가 첫 화면에 · 조종: 번호/걷기/기능 키/안 움직일 때 바로가기
   기존 단추·번호(id)는 그대로 두고 자리만 옮긴다 — 안내(튜토리얼)와 저장 기능은 그대로 동작한다. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const sd = $('side'); if (!sd) return;
  const css = [
    '#side{scroll-padding-top:150px}',
    '#side .sbTitle{margin:0 0 6px;padding:6px 10px}#side .sbTitle small{display:none}#side .sbTitle .tt{font-size:14px}',
    '#sbTop{position:sticky;top:0;z-index:30;margin:0 0 8px;padding:4px 0 6px;background:var(--panel,#11161f);border-bottom:1px solid #2b3550;box-shadow:0 6px 8px -6px #000a}',
    '#sbTop .modeTabs{grid-template-columns:repeat(4,1fr);gap:4px;margin:0 0 5px;padding:4px}',
    '#sbTop .modeTabs button{padding:7px 2px;font-size:14px;font-weight:700;min-width:0;min-height:28px;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}',
    '#sbTop{container-type:inline-size}@container (min-width:540px){#sbTop .modeTabs{grid-template-columns:repeat(8,1fr);gap:3px}#sbTop .modeTabs button{padding:7px 0;font-size:13.5px}}',      // 기본은 깔끔한 2줄(4+3) — 사이드바를 꽤 넓게 늘렸을 때만 1줄
    '#sbTop #cnBox{margin:0 0 5px;padding:2px 6px}',
    '#sbTop #cnBox button{min-height:27px}',
    '#wkAudioMenu,#wkMore{position:relative;flex:none}',
    '#wkAudioMenu summary,#wkMore summary{display:grid;place-items:center;min-width:25px;min-height:28px;border:1px solid #445577;border-radius:6px;background:#252e40;color:#e6edff;cursor:pointer;list-style:none;font-size:13px}',
    '#wkAudioMenu summary::-webkit-details-marker,#wkMore summary::-webkit-details-marker{display:none}',
    '#wkAudioMenu .topOptions,#wkMore .topOptions{position:absolute;right:0;top:calc(100% + 4px);z-index:2;min-width:max-content;padding:6px;border:1px solid #445577;border-radius:7px;background:#192235;box-shadow:0 5px 14px #0009}',
    '#wkAudioMenu{display:none}body[data-mode="show"] #wkAudioMenu{display:block}#wkAudioMenu label{display:flex;align-items:center;gap:5px}',
    '#wkBar .wkSaveControl{display:flex;align-items:stretch;gap:3px;min-width:0}#wkBar .wkSaveControl>button{flex:1}',
    '#sbTop #wkBar{display:flex;flex-direction:column;gap:4px;padding:4px 6px;border:1px solid #2f3b5c;border-radius:8px;background:#141b2e;font-size:12px}',
    '#wkBar .wkNm{min-width:0;display:flex;gap:6px;align-items:baseline;overflow:hidden;white-space:nowrap}#wkBar #wkName{overflow:hidden;text-overflow:ellipsis;font-weight:700}',
    '#wkBar #wkState{flex-shrink:0;font-size:0}#wkBar #wkState::before{content:"미저장";font-size:11px;color:#9fb0d4}#wkBar #wkState.wkDirty::before{content:"● 저장 안 함";color:#ffd37a}#wkBar #wkState.wkOk::before{content:"✓ 저장됨";color:#8fd19e}',
    '#wkBar .wkActions{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:4px}',
    '#wkMore .topOptions{display:grid;gap:4px}',
    '#wkBar button{min-width:0;min-height:28px;margin:0;padding:3px 4px;font-size:12px;white-space:normal}',
    '#wkSave.wkNeedSave:not(:disabled){border-color:var(--acc);box-shadow:0 0 0 1px color-mix(in srgb,var(--acc) 35%,transparent),0 0 7px color-mix(in srgb,var(--acc) 28%,transparent)}',
    '#wkBox.none:not(#_){display:none}#wkBox .wkTitle,#wkBox .wkBtns,#wkBox .wkSub:empty{display:none!important}#wkBox{padding:3px 8px!important;margin:0 0 8px!important}#wkBox .wkSub{margin:0!important}',
    '#pRun2,#pStop2{display:none!important}',
    'body[data-mode="show"] #pcode #slotDet,body[data-mode="show"] #pcode #toolsDet,body[data-mode="show"] #pcode #pDelay,body[data-mode="show"] #pcode .sbOpt,body[data-mode="show"] #pcode #musBox{display:none!important}',
    '',      // 네오픽셀 켜기는 3D 화면 위 💡 버튼으로 옮김 (2026-12-03)      // 공연 탭의 코드 칸은 «클립 코드» 만 — 동작 칸·도구는 코딩 탭에서

    '#side .sbRunNear{display:flex;flex-wrap:wrap;align-items:flex-start}#side .sbRunNear #runMsg{flex:1 1 100%;min-width:0;margin-left:0;writing-mode:horizontal-tb;word-break:keep-all}',      // «크게 보기» 에서 글자가 세로로 쪼개지지 않게
    '#pbTarget{font-size:11.5px;color:#9fd0ff;padding:0 4px;white-space:nowrap}',
    'body[data-mode="lab"] #pPhys,body[data-mode="show"] #pPhys,body[data-mode="asm"] #pPhys,body[data-mode="lib"] #pPhys{display:none}',      // 공연은 시간표의 🧱 단추가 따로 있고(둘이 어긋났다), 조립에서 누르면 설명서가 닫혔다 (공통검토 #70)
    'body:not([data-mode="lab"]) #labWrap,body:not([data-mode="code"]):not([data-mode="lab"]) #pLoadBox,body:not([data-mode="code"]):not([data-mode="lab"]) #pStabBox,body[data-mode="asm"] #slotCard,body[data-mode="lib"] #slotCard,body[data-mode="asm"] #pPhBox,body[data-mode="lib"] #pPhBox{display:none!important}',      // 다른 탭으로 가도 3D 위 창들이 남아 가렸다 — 그 탭에서만 보이고 돌아오면 다시 보인다 (공통검토 #71)
    'body:is([data-mode="ctrl"],[data-mode="robot"],[data-mode="gallery"]) :is(#pPhBox,#pPhys,#slotCard){display:none!important}',
    '#ctNav{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px;position:sticky;top:calc(var(--sbTopH,150px) - 4px);z-index:25;padding:4px 0;background:var(--panel,#11161f);overflow-x:auto;scrollbar-width:thin}#ctNav button{min-height:28px;flex:0 0 auto;padding:4px 7px;font-size:12px;border-radius:14px;white-space:nowrap}',
    '@keyframes wkFlash{0%,100%{box-shadow:none}50%{box-shadow:0 0 0 3px #ffd37a;background:#5a4a1c}}#wkSave.wkFlash{animation:wkFlash .7s ease-in-out 2}',      // 처음 열 때 «💾 저장» 을 한 번 반짝 (공통검토 #68)
    'body[data-mode="lab"] #pcode #slotDet,body[data-mode="lab"] [aria-controls="exBox"],body[data-mode="lab"] #exBox,body[data-mode="lab"] #pcode #pouchDock,body[data-mode="lab"] #pcode #musBox,body[data-mode="lab"] #pcode #toolsDet,body[data-mode="lab"] #pcode .sbFileBox{display:none!important}',      // 실험실은 코드 입력창만 — 칸·예시·도구는 코딩 탭에서 (공통검토 #69)
    '#side .ctFns{grid-template-columns:1fr 1fr!important}#side .ctFns button{padding:6px 7px!important;font-size:12.5px!important}',      // 기능 키 A~G 를 2칸으로 (공통검토 #69)
    '#side button small.btnSub{display:block;font-size:11px;font-weight:400;opacity:.85;margin-top:1px;white-space:normal}',
    '#hwSec .hwRow>b,#hwSec .hwRow>label,#mCtrlCode label{white-space:nowrap}#side .teamSel{min-width:64px}',      // 조립 탭 «코드 넣기»·«1 번» 이 글자 중간에서 꺾이지 않게 (공통검토 #73)
    'body[data-mode="lib"] #bar{display:none!important}body[data-mode="asm"] #bar .angLbl:not(#_),body[data-mode="asm"] #bar .followLbl:not(#_),body[data-mode="robot"] #bar .followLbl:not(#_),body[data-mode="ctrl"] #bar .followLbl:not(#_){display:none!important}',      // 탭마다 쓰지 않는 3D 도구는 숨긴다 — 1024×768 에서 1~2줄 (공통검토 #70)
    '#wkBox .sbLink,#calGrid button[data-d],#side button[id^="edOff"]{min-height:28px}#calGrid button[data-d]{min-width:30px}',      // 작은 단추도 누르기 쉽게 28px 이상 (공통검토 #74)
    '#libList .libPack{margin:6px 0}#libList .libPack>summary{cursor:pointer;padding:5px 6px;font-weight:700;color:#cfe0ff}',
    '#calWiz .sbRow:last-child{position:sticky;bottom:0;z-index:25;padding:6px 4px;background:#141b2e;border-top:1px solid #2f3b5c}',      // 보정 안내의 이전/다음은 스크롤해도 아래에 붙어 있다
    '#exBox .sbExIn{white-space:normal;line-height:1.5;padding:6px}#exBox #songSel{display:block;width:100%;min-width:0;margin-top:6px}',

    '@container (max-width:350px){#sbTop .modeTabs{gap:2px;padding:3px}#sbTop .modeTabs button{padding:7px 0;font-size:13px;letter-spacing:-.4px}}',      // 창이 좁거나 화면을 키워도 «갤러리» 가 잘리지 않게
    // 화면을 110% 넘게 키우거나 창이 낮으면 제목을 숨기지 않고 얇게 만든다 (휴대폰을 눕힌 만큼 낮을 때만 숨김)
    '@media (max-height:700px){#side .sbTitle{margin:0 0 4px;padding:2px 8px;border-radius:9px}#side .sbTitle .tt{font-size:12.5px;line-height:1.5}}@media (max-height:430px){#side .sbTitle{display:none}}'
  ].join('\n');
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const stickyH = () => { const t = $(document.body.classList.contains('compactScr') ? 'modeTabs' : 'sbTop'); return t ? t.offsetHeight : 0; };
  window.studioStickyH = stickyH;
  const goTo = el => {      // 고정 메뉴에 가리지 않게 맞춰서 스크롤
    if (!el || !sd.contains(el)) return; if (el.tagName === 'DETAILS') el.open = true;
    const sr = sd.getBoundingClientRect(), tr = el.getBoundingClientRect();
    const nav = $('ctNav'), extra = (nav && nav.offsetParent !== null) ? nav.offsetHeight + 4 : 0;
    sd.scrollTo({ top: Math.max(0, sd.scrollTop + (tr.top - sr.top) - stickyH() - extra - 6), behavior: 'smooth' });
  };

  /* 1) 고정 메뉴 */
  let done = false;
  function build() {
    if (done) return true;
    const tabs = $('modeTabs'), cn = $('cnBox'), nm = $('wkName'), stt = $('wkState');
    const buttons = ['wkOpen', 'wkSave', 'wkSaveAs', 'wkNew'].map($);
    const audio = $('wkAudioOption'), seat = $('wkSeat');
    if (!(tabs && cn && nm && stt && audio && seat && buttons.every(Boolean))) return false;
    const top = document.createElement('div'); top.id = 'sbTop'; tabs.before(top); top.append(tabs, cn);
    const bar = document.createElement('section'); bar.id = 'wkBar';
    bar.setAttribute('aria-label', '작업 파일');
    const label = document.createElement('div'); label.className = 'wkNm'; label.append('📄 ', nm, stt);
    const actions = document.createElement('div'); actions.className = 'wkActions';
    const [open, save, saveAs, fresh] = buttons;
    for (const button of buttons) button.classList.remove('sbLink');
    const disclosure = (id, glyph, name, ...items) => {
      const menu = document.createElement('details'); menu.id = id;
      const summary = document.createElement('summary');
      summary.textContent = glyph;
      summary.title = name;
      summary.setAttribute('aria-label', name);
      const content = document.createElement('div'); content.className = 'topOptions';
      content.append(...items);
      menu.append(summary, content);
      return menu;
    };
    const audioMenu = disclosure('wkAudioMenu', '▾', '저장 옵션', audio);
    audioMenu.querySelector('summary').title = '공연 파일에 음악도 담을지 정할 때 저장 옵션을 열어요.';
    seat.classList.remove('sbLink');
    const saveControl = document.createElement('div'); saveControl.className = 'wkSaveControl';
    saveControl.append(save, audioMenu);
    const workMenu = disclosure('wkMore', '⋯', '작업 더 보기', saveAs, fresh, seat);
    workMenu.querySelector('.topOptions').addEventListener('click', event => {
      if (!event.target.closest('button')) return;
      workMenu.open = false;
      workMenu.querySelector('summary').focus();
    });
    actions.append(open, saveControl, workMenu);
    bar.append(label, actions); top.append(bar);
    for (const menu of [audioMenu, workMenu]) {
      document.addEventListener('pointerdown', event => {
        if (menu.open && !menu.contains(event.target)) menu.open = false;
      });
      menu.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !menu.open) return;
        event.stopPropagation();
        menu.open = false;
        menu.querySelector('summary').focus();
      });
    }
    new MutationObserver(() => {
      if (document.body.dataset.mode !== 'show') audioMenu.open = false;
    }).observe(document.body, {attributes:true, attributeFilter:['data-mode']});
    setTimeout(() => { save.classList.add('wkFlash'); setTimeout(() => save.classList.remove('wkFlash'), 1600); }, 1200);
    const syncTop = () => {
      const height = stickyH();
      document.documentElement.style.setProperty('--sbTopH', height + 'px');
      sd.style.scrollPaddingTop = (height + 8) + 'px';
    };
    syncTop();
    const topObserver = new ResizeObserver(syncTop);
    topObserver.observe(top);
    topObserver.observe(tabs);
    new MutationObserver(syncTop).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    done = true; return true;
  }

  /* 2) 코딩 탭 */
  function codeTab() {
    const bar = $('playBar');
    if (bar && !$('pbTarget')) { const s = document.createElement('span'); s.id = 'pbTarget'; bar.appendChild(s); }
  }
  function paintTarget() {
    const s = $('pbTarget'); if (!s) return;
    const cb = document.querySelector('#rbPlayLb input'), lb = $('rbPlayLb');
    const usb = !!(cb && cb.checked && lb && lb.style.display !== 'none');
    s.classList.toggle('usb', usb);
    s.textContent = usb ? '실행 대상: 🖥 화면 + 🔌 USB 로봇' : '실행 대상: 🖥 화면 (로봇 연결 안 함)';
  }

  /* 3) 보정 탭: «🔌 진짜 로봇 연결 확인 · 프로그램 넣기» → «🎚 기본 자세 맞추기 · 저장 · 굽기» 순서 (2026-12-03 선생님: 저장·굽기가 연결 확인보다 위에 있어서
        아래로 내려가 «로봇 프로그램 넣기» 를 누른 뒤 다시 올라와 저장해야 했다). 예전에는 기본 자세 맞추기를 맨 위에 올렸었다 */
  function calTab() {
    const cal = $('calSec'), rob = $('robotSec'), why = $('whySec'); if (!cal || !rob || cal.dataset.moved) return;
    if (why) why.after(rob); rob.after(cal);      // 📖 안내(접힘) → 🔌 연결 확인 → 🎚 기본 자세·저장
    cal.dataset.moved = '1'; cal.open = true;
  }

  /* 4) 조종 탭 바로가기 */
  function ctrlTab() {
    const s1 = $('ctSec1'); if (!s1 || $('ctNav')) return;
    const nav = document.createElement('div'); nav.id = 'ctNav'; nav.dataset.mode = 'ctrl';
    [['🔢 번호', 'ctSec1'], ['🚶 걷기', 'ctSec2'], ['⚡ 기능 키', 'ctSec3'], ['🛠 안 될 때', 'ctSec4']].forEach(([t, id]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => goTo($(id)); nav.appendChild(b);
    });
    s1.before(nav); nav.style.display = (document.body.dataset.mode === 'ctrl') ? '' : 'none';      // 조종 탭에서만 보인다
  }

  /* 5) 문구 */
  function labels() {
    const set = $('calSetBtn'); if (set) { set.textContent = '💾 이 로봇 값 저장'; if (!/목록/.test(set.title)) set.title = '이 브라우저의 로봇 목록에 저장해요 — ' + set.title; }      // 짧게, 괄호 설명은 마우스를 올리면 (공통검토 #73)
    const burn = $('calSaveRobot'); if (burn && !burn.querySelector('small')) { burn.innerHTML = '🤖 로봇에 굽기<small class="btnSub">전원을 꺼도 유지</small>'; }      // 아래 한 줄은 늘 보이게 (공통검토 #73)
  }

  /* 6) 예시를 고르면 코딩창이 바로 보이게 */
  function exFlow() {
    const ex = $('exBox'), ta = $('pText'); if (!ex || !ta || ex.dataset.flow) return; ex.dataset.flow = '1';
    $('songSel')?.addEventListener('change', event => {
      if(!event.currentTarget.value)return;
      goTo(document.body.classList.contains('codeCanvasAvailable')?$('codeBlocks'):ta.parentElement);
    });
  }
  /* 8) 보정 «따라 하기» 를 시작하면 안내가 보이게 */
  function calFlow() {
    const b = $('calWizBtn'); if (!b || b.dataset.flow) return; b.dataset.flow = '1';
    b.addEventListener('click', () => setTimeout(() => { const w = $('calWiz'); if (w && w.offsetParent !== null) goTo(w); }, 150));
  }

  /* 9) 공연 탭: 클립 코드를 쓰는 코드 칸을 ② 섹션 · 클립 바로 아래에 둔다 (다른 탭에서는 원래 자리) */
  function showCodeBox() {
    const pc = $('pcode'), ed = $('shSecEd'), music = $('shSecMusic');
    if (pc && ed && music && pc.previousElementSibling !== ed) pc.before(music, ed);
  }
  function tick() { try { build(); codeTab(); calTab(); ctrlTab(); labels(); paintTarget(); exFlow(); calFlow(); showCodeBox(); } catch (e) { } }
  let n = 0; const iv = setInterval(() => { tick(); if (++n > 50 && done) clearInterval(iv); }, 200);
  tick(); setInterval(paintTarget, 500);
  if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { const h = stickyH(); if (h) { sd.style.scrollPaddingTop = (h + 8) + 'px'; document.documentElement.style.setProperty('--sbTopH', h + 'px'); } }); const wait = setInterval(() => { const t = $('sbTop'), m = $('modeTabs'); if (t && m) { ro.observe(t); ro.observe(m); clearInterval(wait); } }, 300); }      // 사이드바를 끌어 늘리면 고정 영역 높이도 따라간다
  addEventListener('resize', () => { const h = stickyH(); if (h) { sd.style.scrollPaddingTop = (h + 8) + 'px'; document.documentElement.style.setProperty('--sbTopH', h + 'px'); } });
  /* 10) 브라우저가 «저장 공간이 모자랄 때 지우는 대상» 에서 빠지도록 한 번 부탁해 둔다 (지원하는 브라우저에서만) */
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
  const offlineSection = $('libSec');
  if (offlineSection && !location.pathname.endsWith('/show-preview.html') && navigator.serviceWorker && window.isSecureContext) {
    const prepare = document.createElement('button');
    const status = document.createElement('p');
    prepare.type = 'button';
    prepare.id = 'libOffline';
    prepare.textContent = '📶 인터넷 없이 쓰게 담아 두기';
    status.setAttribute('role', 'status');
    const feedback = $('fbLibBtn');
    const actions = feedback?.parentElement || document.createElement('div');
    if (!feedback) { actions.className = 'rbNote'; offlineSection.append(actions); }
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    if (feedback) {
      feedback.style.flex = '1 0 auto';
      row.append(feedback);
    }
    prepare.style.cssText = 'flex:1 0 auto;max-width:100%;white-space:normal';
    row.append(prepare);
    const note = document.createElement('small');
    note.textContent = '학교 인터넷이 불안할 때를 위해 화면 파일을 이 브라우저에 미리 담아 둬요. 바탕화면이나 다운로드 폴더에는 아무것도 생기지 않아요. 처음 한 번은 인터넷이 필요해요.';
    actions.replaceChildren(row, note, status);
    const readyText = '담아 두었어요 ✓ 인터넷 없이도 코딩·시뮬레이션·작업 파일 저장을 할 수 있어요.';
    const offlineRoot = new URL('./', document.baseURI);
    const cacheName = 'robot-studio-offline-v1:' + offlineRoot.pathname;
    async function hasOfflineFiles(matchCurrent = true, includeSongs = true) {
      const page = await caches.match(new URL('index.html', offlineRoot), { cacheName });
      if (!page) return false;
      const html = new DOMParser().parseFromString(await page.text(), 'text/html');
      const localScripts = doc => {
        const scripts = [...doc.querySelectorAll('script[src]')].map(script => script.getAttribute('src'));
        const map = doc.querySelector('script[type="importmap"]');
        const imports = map ? Object.values(JSON.parse(map.textContent).imports ?? {}) : [];
        return [...new Set([...scripts, ...imports].map(path => new URL(path, offlineRoot).href)
          .filter(url => url.startsWith(offlineRoot.href)))];
      };
      const scripts = localScripts(html), current = localScripts(document);
      if (!scripts.length || (matchCurrent && (current.length !== scripts.length || current.some(url => !scripts.includes(url))))) return false;
      const extra = ['microbit-connection.js', 'robot_link.js', 'mp3-worker.js', 'lamejs/dist/lamejs.js'];
      if (includeSongs) extra.push('songs/kankan_remix.wav', 'songs/turkish_remix.wav');
      const files = [...scripts, ...extra.map(path => new URL(path, offlineRoot).href)];
      return (await Promise.all(files.map(url => caches.match(url, { cacheName })))).every(Boolean);
    }
    const partialText = '화면은 담았어요. 연습 음악은 다시 담아 주세요.';
    async function offlineStatus(matchCurrent = true) {
      if (await hasOfflineFiles(matchCurrent)) return readyText;
      return await hasOfflineFiles(matchCurrent, false) ? partialText : '';
    }
    const serviceWorkers = navigator.serviceWorker;
    const workerUrl = new URL('offline-worker.js', offlineRoot);
    const isControlled = () => serviceWorkers.controller?.scriptURL === workerUrl.href;
    function waitForControl() {
      if (isControlled()) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          serviceWorkers.removeEventListener('controllerchange', checkControl);
          reject(new Error('Offline worker did not take control'));
        }, 10000);
        function checkControl() {
          if (!isControlled()) return;
          clearTimeout(timer);
          serviceWorkers.removeEventListener('controllerchange', checkControl);
          resolve();
        }
        serviceWorkers.addEventListener('controllerchange', checkControl);
        checkControl();
      });
    }
    if (isControlled()) offlineStatus().then(message => {
      if (message && !prepare.disabled) status.textContent = message;
    }).catch(() => {});
    prepare.onclick = async () => {
      prepare.disabled = true;
      status.textContent = '담고 있어요… (인터넷이 느리면 몇 분 걸려요)';
      try {
        const registration = await serviceWorkers.register(workerUrl);
        /* 처음 설치 중이면 그 설치가 곧 파일 받기다 — update() 를 부르면 설치가 끝날 때까지 붙잡혔다가
           같은 파일을 한 번 더 받아, 느린 인터넷에서 «마치지 못했어요» 가 됐다 (공통검토 #273) */
        const first = registration.installing;
        if (!first) await registration.update().catch(() => {});
        const worker = first || registration.installing || registration.waiting;
        registration.waiting?.postMessage('skipWaiting');
        if (worker && worker.state !== 'activated') {
          await new Promise((resolve, reject) => {
            const finish = error => {
              clearTimeout(timer); worker.removeEventListener('statechange', changed);
              if (error) reject(error); else resolve();
            };
            const changed = () => {
              if (worker.state === 'installed') worker.postMessage('skipWaiting');
              if (worker.state === 'activated') finish();
              else if (worker.state === 'redundant') finish(new Error('Installation failed'));
            };
            const timer = setTimeout(() => finish(new Error('Activation timed out')), 180000);
            worker.addEventListener('statechange', changed); changed();
          });
        }
        if (!worker && registration.active) {
          await new Promise((resolve, reject) => {
            const channel = new MessageChannel();
            const timer = setTimeout(() => { channel.port1.close(); reject(new Error('Preparation timed out')); }, 180000);
            channel.port1.onmessage = event => {
              clearTimeout(timer);
              channel.port1.close();
              if (event.data) resolve();
              else reject(new Error('Preparation failed'));
            };
            registration.active.postMessage('prepareOffline', [channel.port2]);
          });
        }
        await waitForControl();
        const message = await offlineStatus(false);
        if (!message) throw new Error('Offline files unavailable');
        status.textContent = message + (await hasOfflineFiles(true, false) ? '' : ' 새로고침하면 최신 화면을 열 수 있어요.');
      } catch (error) {
        // 서비스워커가 화면을 제어하고 지금 화면의 파일이 다 저장돼 있으면 준비는 된 것
        const message = isControlled() && await offlineStatus().catch(() => '');
        status.textContent = message || '다 담지 못했어요. 인터넷에 연결한 뒤 다시 눌러 주세요.';
      } finally {
        prepare.disabled = false;
      }
    };
  }
  window.studioGoTo = goTo;
  const tabY = {};
  let mode = document.body.dataset.mode;
  sd.addEventListener('scroll', () => {
    if (mode === document.body.dataset.mode) tabY[mode] = sd.scrollTop;
  }, { passive: true });
  new MutationObserver(() => {
    const next = document.body.dataset.mode;
    if (next === mode) return;
    mode = next;
    sd.scrollTop = tabY[next] || 0;
  }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
})();
