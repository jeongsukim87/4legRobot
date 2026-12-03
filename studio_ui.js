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
    '#sbTop .modeTabs button{padding:7px 2px;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden}',
    '#sbTop{container-type:inline-size}@container (min-width:470px){#sbTop .modeTabs{grid-template-columns:repeat(7,1fr);gap:3px}#sbTop .modeTabs button{padding:7px 0;font-size:13.5px}}',      // 기본은 깔끔한 2줄(4+3) — 사이드바를 꽤 넓게 늘렸을 때만 1줄
    '#sbTop #cnBox{margin:0 0 5px;padding:3px 8px}',
    '#sbTop #wkBar{display:flex;align-items:center;gap:5px;padding:3px 6px;border:1px solid #2f3b5c;border-radius:8px;background:#141b2e;font-size:12px}',
    '#wkBar .wkNm{flex:1;min-width:0;display:flex;gap:6px;align-items:baseline;overflow:hidden;white-space:nowrap}#wkBar #wkName{overflow:hidden;text-overflow:ellipsis;font-weight:700}',
    '#wkBar #wkState{font-size:0}#wkBar #wkState::before{content:"미저장";font-size:11px;color:#9fb0d4}#wkBar #wkState.wkDirty::before{content:"● 저장 안 함";color:#ffd37a}#wkBar #wkState.wkOk::before{content:"✓ 저장됨";color:#8fd19e}',
    '#wkBar button{padding:4px 8px;font-size:12px;white-space:nowrap}',
    '#wkBox .wkTitle,#wkBox .wkBtns{display:none!important}#wkBox{padding:3px 8px!important;margin:0 0 8px!important}#wkBox .wkSub{margin:0!important}',
    '#pRun2,#pStop2{display:none!important}',
    'body[data-mode="show"] #pcode #slotDet,body[data-mode="show"] #pcode #toolsDet,body[data-mode="show"] #pcode .sbHintRun,body[data-mode="show"] #pcode #pDelay,body[data-mode="show"] #pcode .sbOpt{display:none!important}',
    'body[data-mode="show"] #pcode #neoRow{display:flex!important}',      // 공연 탭에서도 네오픽셀(LED) 켜기는 보이게 (2026-12-03 선생님: 공연에 LED 켜는 곳이 없다)      // 공연 탭의 코드 칸은 «클립 코드» 만 — 동작 칸·도구는 코딩 탭에서

    '.sbHintRun{font-size:12px;color:#9fb0d4;margin:2px 0 4px}',
    '#side .sbRunNear{display:flex;flex-wrap:wrap;align-items:flex-start}#side .sbRunNear .sbHintRun,#side .sbRunNear #runMsg{flex:1 1 100%;min-width:0;margin-left:0;writing-mode:horizontal-tb;word-break:keep-all}',      // «크게 보기» 에서 글자가 세로로 쪼개지지 않게
    '#pbTarget{font-size:11.5px;color:#9fd0ff;padding:0 4px;white-space:nowrap}',
    'body[data-mode="lab"] #pPhys{display:none}',
    '#ctNav{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 8px;position:sticky;top:calc(var(--sbTopH,150px) - 4px);z-index:25;padding:4px 0;background:var(--panel,#11161f)}#ctNav button{padding:5px 9px;font-size:12.5px;border-radius:14px}',
    '#calWiz .sbRow:last-child{position:sticky;bottom:0;z-index:25;padding:6px 4px;background:#141b2e;border-top:1px solid #2f3b5c}',      // 보정 안내의 이전/다음은 스크롤해도 아래에 붙어 있다
    '#pPhOff{display:none!important}',      // 물리 끄기는 사이드바(실험 탭)·위쪽 줄(다른 탭)의 단추 한 곳에서만
    '#exBox[open] .sbExIn{max-height:24vh;overflow:auto}',      // 예시 목록이 길어도 코딩창을 아래로 밀어내지 않는다

    '@media (max-height:700px){#side .sbTitle{display:none}}'
  ].join('\n');
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const stickyH = () => { const t = $('sbTop'); return t ? t.offsetHeight : 0; };
  window.studioStickyH = stickyH;
  const goTo = el => {      // 고정 메뉴에 가리지 않게 맞춰서 스크롤
    if (!el) return; if (el.tagName === 'DETAILS') el.open = true;
    const sr = sd.getBoundingClientRect(), tr = el.getBoundingClientRect();
    const nav = $('ctNav'), extra = (nav && nav.offsetParent !== null) ? nav.offsetHeight + 4 : 0;
    sd.scrollTo({ top: Math.max(0, sd.scrollTop + (tr.top - sr.top) - stickyH() - extra - 6), behavior: 'smooth' });
  };

  /* 1) 고정 메뉴 */
  let done = false;
  function build() {
    if (done) return true;
    const tabs = $('modeTabs'), cn = $('cnBox'), wk = $('wkBox'), op = $('wkOpen'), sv = $('wkSave'), nm = $('wkName'), stt = $('wkState');
    if (!(tabs && cn && wk && op && sv && nm && stt)) return false;
    const top = document.createElement('div'); top.id = 'sbTop'; tabs.before(top); top.append(tabs, cn);
    const bar = document.createElement('div'); bar.id = 'wkBar';
    const lab = document.createElement('span'); lab.className = 'wkNm'; lab.append('📄 ', nm, stt);
    bar.append(lab, op, sv); top.append(bar);
    document.documentElement.style.setProperty('--sbTopH', top.offsetHeight + 'px');
    sd.style.scrollPaddingTop = (top.offsetHeight + 8) + 'px';
    done = true; return true;
  }

  /* 2) 코딩 탭 */
  function codeTab() {
    const ex = $('exBox'), ta = $('pText'); if (!ex || !ta || ex.dataset.moved) return;
    const wrap = ta.parentElement; if (!wrap) return;
    wrap.before(ex); ex.dataset.moved = '1';
    const rm = $('runMsg');
    if (rm && !document.querySelector('.sbHintRun')) { const h = document.createElement('div'); h.className = 'sbHintRun'; h.textContent = '▶ 실행 · ⏸ 일시정지 · ■ 중지는 3D 화면 아래 막대에 있어요 (Ctrl+Enter 로도 실행돼요)'; rm.before(h); }
    const bar = $('playBar');
    if (bar && !$('pbTarget')) { const s = document.createElement('span'); s.id = 'pbTarget'; bar.appendChild(s); }
  }
  function paintTarget() {
    const s = $('pbTarget'); if (!s) return;
    const cb = document.querySelector('#rbPlayLb input'), lb = $('rbPlayLb');
    const usb = !!(cb && cb.checked && lb && lb.style.display !== 'none');
    s.textContent = usb ? '실행 대상: 🖥 화면 + 🔌 USB 로봇' : '실행 대상: 🖥 화면 (로봇 연결 안 함)';
  }

  /* 3) 보정 탭: «🔌 진짜 로봇 연결 확인 · 프로그램 넣기» → «🎚 기본 자세 맞추기 · 저장 · 굽기» 순서 (2026-12-03 선생님: 저장·굽기가 연결 확인보다 위에 있어서
        아래로 내려가 «로봇 프로그램 넣기» 를 누른 뒤 다시 올라와 저장해야 했다). 예전에는 기본 자세 맞추기를 맨 위에 올렸었다 */
  function calTab() {
    const cal = $('calSec'), rob = $('robotSec'), why = $('whySec'); if (!cal || !rob || cal.dataset.moved) return;
    if (why) why.after(rob); rob.after(cal);      // 📖 안내(접힘) → 🔌 연결 확인 → 🎚 기본 자세·저장 cal.dataset.moved = '1'; cal.open = true;
  }

  /* 4) 조종 탭 바로가기 */
  function ctrlTab() {
    const s1 = $('ctSec1'); if (!s1 || $('ctNav')) return;
    const nav = document.createElement('div'); nav.id = 'ctNav'; nav.dataset.mode = 'ctrl';
    [['🔢 번호 맞추기', 'ctSec1'], ['🚶 걷기', 'ctSec2'], ['⚡ 기능 키 A~G', 'ctSec3'], ['🛠 안 움직일 때', 'ctSec4']].forEach(([t, id]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => goTo($(id)); nav.appendChild(b);
    });
    s1.before(nav); nav.style.display = (document.body.dataset.mode === 'ctrl') ? '' : 'none';      // 조종 탭에서만 보인다
  }

  /* 5) 문구 */
  function labels() {
    const set = $('calSetBtn'); if (set && !/목록/.test(set.textContent)) set.textContent = '✔ 이 로봇 값 저장 (이 브라우저 목록)';
    const burn = $('calSaveRobot'); if (burn && !/적용/.test(burn.textContent)) burn.textContent = '🤖 로봇에 굽기 (로봇에 적용 · 전원을 꺼도 유지)';
  }

  /* 6) 예시를 고르면 목록을 접고 코딩창이 바로 보이게 */
  function exFlow() {
    const ex = $('exBox'), ta = $('pText'); if (!ex || !ta || ex.dataset.flow) return; ex.dataset.flow = '1';
    const settle = () => setTimeout(() => { if ($('exPick')) return; ex.open = false; goTo(ta.parentElement); }, 120);
    const mac = $('pMacros'); if (mac) mac.addEventListener('click', e => { if (e.target.closest('button')) settle(); });
    const song = $('songSel'); if (song) song.addEventListener('change', () => { if (song.value) settle(); });
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#exPick button[data-a]'); if (b) setTimeout(() => { ex.open = false; goTo(ta.parentElement); }, 150); }, true);
  }
  /* 7) 과학 실험실이 열리면 물리 상태창을 접어서 접기 단추가 가려지지 않게 (닫으면 원래대로) */
  let autoFold = false;
  function labFold() {
    const lb = $('labBox'), tab = $('pPhTab'); if (!tab || typeof PH === 'undefined') return;
    const open = !!(lb && lb.offsetParent !== null);
    if (open && !autoFold && !PH.hidePanel) { tab.click(); autoFold = true; }
    else if (!open && autoFold) { if (PH.hidePanel) tab.click(); autoFold = false; }
  }
  /* 8) 보정 «따라 하기» 를 시작하면 안내가 보이게 */
  function calFlow() {
    const b = $('calWizBtn'); if (!b || b.dataset.flow) return; b.dataset.flow = '1';
    b.addEventListener('click', () => setTimeout(() => { const w = $('calWiz'); if (w && w.offsetParent !== null) goTo(w); }, 150));
  }

  /* 9) 공연 탭: 클립 코드를 쓰는 코드 칸을 ② 섹션 · 클립 바로 아래에 둔다 (다른 탭에서는 원래 자리) */
  let pcHome = null;
  function showCodeBox() {
    const pc = $('pcode'), ed = $('shSecEd'); if (!pc || !ed) return;
    if (!pcHome) pcHome = pc.nextElementSibling;
    const show = document.body.dataset.mode === 'show';
    if (show && pc.previousElementSibling !== ed) ed.after(pc);
    else if (!show && pcHome && pc.nextElementSibling !== pcHome && pc.previousElementSibling === ed) pcHome.before(pc);
  }
  function tick() { try { build(); codeTab(); calTab(); ctrlTab(); labels(); paintTarget(); exFlow(); calFlow(); labFold(); showCodeBox(); } catch (e) { } }
  let n = 0; const iv = setInterval(() => { tick(); if (++n > 50 && done) clearInterval(iv); }, 200);
  tick(); setInterval(paintTarget, 500); setInterval(() => { try { labFold(); showCodeBox(); } catch (e) { } }, 300);
  if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { const t = $('sbTop'); if (t) { sd.style.scrollPaddingTop = (t.offsetHeight + 8) + 'px'; document.documentElement.style.setProperty('--sbTopH', t.offsetHeight + 'px'); } }); const wait = setInterval(() => { const t = $('sbTop'); if (t) { ro.observe(t); clearInterval(wait); } }, 300); }      // 사이드바를 끌어 늘리면 고정 영역 높이도 따라간다
  addEventListener('resize', () => { const t = $('sbTop'); if (t) sd.style.scrollPaddingTop = (t.offsetHeight + 8) + 'px'; });
  /* 10) 브라우저가 «저장 공간이 모자랄 때 지우는 대상» 에서 빠지도록 한 번 부탁해 둔다 (지원하는 브라우저에서만) */
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
  window.studioGoTo = goTo;
  const tb = $('modeTabs'); if (tb) tb.addEventListener('click', e => { if (e.target.closest('button[data-m]')) sd.scrollTop = 0; }, true);      // 탭을 바꾸면 그 탭의 맨 위부터
})();
