/* robot_ui.js — 로봇 스튜디오 «🔌 로봇» 탭: 연결 · 로봇 프로그램 넣기 · 보정 · «진짜 로봇도 같이 실행»
   robot_link.js(USB 연결)를 처음 쓸 때 불러온다. 설계: 설계_로봇실시간연결.md
   주소 끝에 ?mockrobot=1 을 붙이면 마이크로비트 없이 «가짜 로봇»으로 같은 화면을 시험할 수 있다. */
(function () {
  'use strict';
  /* 크롬이 예전 연결 허락을 붙잡고 있으면 꽂아도 연결이 안 된다 — 주소창 왼쪽 아이콘 → «권한 재설정» → 새로고침 으로 풀린다 (2026-12-05 연수) */
  const USB_RESET = '<ol style="margin:4px 0 0 18px;padding:0"><li>MakeCode 탭을 닫고 USB 케이블을 뽑았다 다시 꽂아요</li>'
    + '<li>주소창 맨 왼쪽 아이콘(<b>🔒</b>·<b>⚙</b> 또는 <b>가로 막대</b> 모양)을 눌러요 → «BBC micro:bit» 아래 <b>«권한 재설정»</b>(또는 ✕)을 눌러요</li>'
    + '<li><b>새로고침(F5)</b> 한 뒤 다시 «연결» → 목록에서 «BBC micro:bit» 를 골라요</li></ol>';
  const STD = (typeof SIM !== 'undefined' && SIM.ui && SIM.ui.length === 12) ? SIM.ui.slice() : [144, 83, 78, 45, 100, 58, 38, 95, 103, 136, 82, 119];   // 기본 자세의 서보 값 (로봇 스튜디오 SIM.ui 와 같게)
  const LEGS = [['앞왼쪽', [3, 2, 1]], ['앞오른쪽', [6, 5, 4]], ['뒤왼쪽', [9, 8, 7]], ['뒤오른쪽', [12, 11, 10]]];   // 허리·허벅지·무릎 의 서보 번호
  const JOINT = ['허리', '허벅지', '무릎'];
  const MOCK = /[?&]mockrobot=(1|ctrl)/.test(location.search);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const el = id => document.getElementById(id);
  let link = null, info = null, cal = STD.slice(), calTimer = 0, hbTimer = 0, calInFlight = null, busy = false, parked = false;
  let writingFirmware = false, calPending = false;
  const chooseCal = '기본 자세를 확인하고 있어요. 창이 뜨면 어느 자세로 시작할지 골라 주세요.';
  function lockFlash(on) {
    writingFirmware = on;
    if(!on && !link?.ready)void link?.dropLease();
    for (const id of ['cnOff','cnBtn','cnReload','rbConnect','rbDisconnect','hwDisconnect','lvlMapBtn']) if (el(id)) el(id).disabled = on;
    window.WorkBackup?.refreshLocks?.();
  }
  const workBusy = () => window.WorkBackup?.switching?.();
  let startScreen = null, active = false, anchor = null, Tn = [], pendingStart = false, passthrough = false, lateCount = 0, nSteps = 0;
  let Fe = [], AN = { rep: [], delay: 25 };      // 시간 어긋남 분석: 단계별 특징(Fe)과 로봇이 알려 준 시작 시각(AN.rep)

  /* ---------- 기록·표시 ---------- */
  const logLines = [];
  function log(msg) {
    const t = new Date().toLocaleTimeString(); logLines.push('[' + t + '] ' + msg); if (logLines.length > 150) logLines.shift();
    const p = el('rbLogPre'); if (p) { p.textContent = logLines.join('\n'); p.scrollTop = p.scrollHeight; }
  }
  function stat(text, cls) { const s = el('rbStatus'); if (s) { s.textContent = text; s.className = 'rbStat ' + (cls || ''); } try { cnPaint(); } catch (e) { } }
  const connectedStat = () => stat('● 연결됨 · micro:bit ' + link.board + ' · 로봇 프로그램', 'ok');      // 연결 상태는 버전 번호 없이 보여 준다
  /* 맨 위 «로봇 연결» 줄 — 어느 탭에서든 같은 곳에서 연결하고 상태를 본다 (자동 재연결이 있어서 처음 한 번만 누르면 된다) */
  /* 로봇 프로그램 버전: 8자리 날짜+순서(26121603) → «261216-3» (연월일-순서) */
  function verShort(v) { const t = String(v || ''); return /^\d{8}$/.test(t) && +t < 99999999 ? t.slice(0, 6) + '-' + (+t.slice(6)) : ''; }
  let otherUSB=false, usbOccupied=false, slowCheck=false, usbCheck=0;
  const usbHelp = '마이크로비트를 쓰는 다른 창(로봇 스튜디오·빅 공연·MakeCode)을 닫고 «다시 연결»을 눌러요.';
  const retryHelp = '다른 창에서 쓰고 있으면 그 창을 닫고 «다시 연결»을 눌러요.';
  const silentHelp = retryHelp + ' 처음 쓰면 보정 탭에서 «로봇 프로그램 넣기»를 눌러요.';
  function occupied(e) {
    return [e,e?.cause].some(x=>x?.usbConflict || x?.code==='device-in-use' ||
      /unable to claim interface|claimInterface|access (?:is )?denied|NetworkError|already in use/i.test(String(x?.name)+' '+(x?.message || x)));
  }
  function connectionFailed(e) {
    usbOccupied = occupied(e);
    if(e?.usbConflict) otherUSB=true;
    needReload=false;
    noResponse=!usbOccupied;
    stat(usbOccupied ? '● 다른 창에서 사용 중' : '● 로봇 응답 없음','warn');
    note(usbOccupied ? usbHelp : silentHelp);
    updateSteps(); fwPaint(); devTell(noResponse ? 'none' : 'gone');
  }
  async function refreshUSB(){
    if(MOCK || !window.StudioUSB)return;
    const id=++usbCheck;
    const other=await StudioUSB.elsewhere().catch(()=>false);
    if(id!==usbCheck)return;
    if(otherUSB!==other){otherUSB=other;cnPaint();}
  }
  function cnPaint() {
    const box = el('cnBox'); if (!box) return; const ok = !!(link && link.ready), s = el('rbStatus'), txt = el('cnText'), b = el('cnBtn');
    const nm = (el('calName') && el('calName').value || '').trim();
    const robot = ok && !!info;      // USB 로 꽂힌 것만으로는 «로봇» 이 아니다 — 로봇 프로그램이 인사(HI)에 답해야 로봇
    const show = document.body.dataset.mode === 'show', SC = window.ShowCtl, ctlOk = !!(SC && SC.ok && SC.ok());      // 공연 탭: 조종기를 꽂아 두면 아래 «공연 조종기» 가 저절로 잇는다
    b.title='USB로 연결한 마이크로비트를 사용해요.';
    b.textContent = noResponse || usbOccupied ? '다시 연결' : '연결';
    const stage = s?.textContent || '', connecting = /연결 중|다시 연결|확인 중/.test(stage);
    let status = '로봇 미연결', help = '';
    if (checking) { status = '로봇 확인하는 중…'; if(slowCheck) help=retryHelp; }
    else if (usbOccupied && !ok && !ctlOk) { status='다른 창에서 사용 중'; help=usbHelp; }
    else if (noResponse) {
      status = '로봇 응답 없음';
      help = silentHelp;
    } else if (robot) status = (MOCK ? '🧪 가짜 로봇 연결됨' : '로봇 연결됨') + (nm && !calPending && baseGet()?.name === nm ? ' · ' + (nm.length > 8 ? nm.slice(0, 7) + '…' : nm) : '');      // 어느 탭에서든 몇 번 로봇인지 보이게
    else if (ctlOk) status = '조종기 연결됨';
    else if (connecting) status = '연결 중…';
    else if (needReload) {
      status = '연결 실패';
      help = '로봇 스튜디오가 다른 창에도 열려 있으면 닫고, 새로고침해요.';
    } else if (seenCtrl) {
      status = '조종기 감지됨';
      if (!show) help = '로봇의 micro:bit를 꽂고 «연결»을 눌러요.';
    } else if (cnProblem) {
      status = '연결 실패';
      help = cnProblem;
    } else if (s?.classList.contains('bad') || stage.includes('데이터용 USB')) {
      help = stage.replace(/^●\s*/, '');
    }
    /* 연습 주소(?mockrobot=1)에서 진짜 로봇이 연결된 줄 알았다 (2026-12-10 선생님) */
    if (MOCK && !help) help = '연습 화면이에요. 진짜 로봇은 움직이지 않아요 — 진짜로 쓰려면 주소 끝의 «?mockrobot=1»을 지우고 Enter.';
    if(otherUSB && !ok && !ctlOk && !checking && !busy){
      status='다른 창에서 사용 중';
      b.title='기존 창의 연결을 끊고 이 창에서 사용해요.';
      b.textContent='이 창에서 연결';
      help=usbHelp;
    }
    const hint = el('cnHelpText'), practice = el('cnHelp').querySelector('[data-screen-practice]');
    if (txt.textContent !== status) txt.textContent = status;
    txt.title = robot && nm ? '보정 «' + nm + '»' : stage.replace(/^●\s*/, '');
    if (hint.textContent !== help) hint.textContent = help;
    el('cnHelp').hidden = !help;
    if (practice) practice.hidden = !help || checking || robot || ctlOk || !(noResponse || needReload || cnProblem || s?.classList.contains('bad') || stage.includes('데이터용 USB'));
    txt.className = (robot && !MOCK) || ctlOk ? 'cnOk' : help ? 'cnWarn' : '';
    b.style.display = checking || ctlOk || (ok && !noResponse) ? 'none' : '';
    el('cnOff').style.display = ok && !checking ? '' : 'none'; box.dataset.on = robot ? '1' : '0'; document.body.classList.toggle('rbLinked', !!robot);
    el('cnReload').style.display = needReload && !ok ? '' : 'none';
    /* 받을 기록이 있을 때만 보인다. 실패 안내 줄에 같은 단추가 있으면 그것 하나만 */
    let old = null; try { old = localStorage.getItem('preview_usb_failure'); } catch (_) { }
    if (el('cnLog')) el('cnLog').hidden = !(window.__lastUsbTrace || link?.watch || old) || !el('usbReport').hidden;
  }
  function cnInit() {
    const tabs = document.getElementById('modeTabs'); if (!tabs || el('cnBox')) return;
    const st = document.createElement('style'); st.textContent = '#cnBox{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 8px;padding:5px 8px;border:1px solid #2f3b5c;border-radius:8px;background:#141b2e;font-size:12.5px}#cnBox #cnText{flex:1;min-width:0}#cnBox #cnHelp{flex:0 0 100%;color:#ffd27a;font-size:11.5px}#cnBox #cnHelp[hidden]{display:none}#cnBox .cnWarn{color:#ffd27a}#cnBox .cnOk{color:#8fd19e}#cnBox button{padding:4px 10px;font-size:12px}'
      + '#cnBox #cnGuideBtn{flex:none;width:26px;height:26px;padding:0;border-radius:50%;font-weight:bold}'; document.head.appendChild(st);
    const box = document.createElement('div'); box.id = 'cnBox'; box.innerHTML = '<span aria-hidden="true">🔌</span><span id="cnText" role="status">로봇 미연결</span><button id="cnBtn" type="button" title="USB 로 꽂은 마이크로비트(V2)를 연결해요. 처음 한 번만 누르면 다음부터는 저절로 연결돼요">연결</button><button id="cnOff" type="button" style="display:none" title="로봇 연결을 끊어요 (끊으면 저절로 다시 연결하지 않아요)">끊기</button><button id="cnReload" type="button" style="display:none" title="페이지를 새로 불러와요. 작업은 이 브라우저에 저장돼 있어서 사라지지 않아요">새로고침</button><div id="cnHelp" hidden><div id="cnHelpText" role="status"></div></div>';
    tabs.after(box);
    const report = document.createElement('div');
    report.id = 'usbReport';
    report.style.cssText = 'flex-basis:100%;font-size:12px;color:#ffc887;white-space:normal';
    report.hidden = true;
    box.append(report);
    function showReport(item, previous = false) {
      report.replaceChildren();
      report.hidden = !item?.failed;
      if (!item) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = '통신 기록 받기';
      button.onclick = () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([item.text], {type:'text/plain;charset=utf-8'}));
        a.download = 'robot-usb.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      };
      const stamp = item.date ? new Date(item.date).toLocaleString('ko-KR') : '';
      const label = previous ? '지난 USB 기록' : 'USB 실행 기록';
      report.append(label + ' ' + stamp + ' · ' + item.summary + ' ', button);
      if (item.notSaved) report.append(' 이 기기에 저장하지 못했어요. 창을 닫기 전에 기록을 받아 주세요.');
      const hide = document.createElement('button');
      hide.textContent = '닫기';
      hide.type = 'button';
      hide.onclick = () => {
        report.hidden = true;
        try { localStorage.removeItem('preview_usb_failure'); } catch (_) {}
      };
      report.append(hide);
      el('rbLog')?.querySelector('button[data-usb]')?.remove();
      const copy = button.cloneNode(true);
      copy.dataset.usb = '1';
      copy.onclick = button.onclick;
      el('rbLog')?.append(copy);
    }
    { /* 언제든 누를 수 있는 «통신 기록» — 오류가 나지 않아도 마지막 USB 실행 기록을 받는다 */
      const logBtn = document.createElement('button');
      logBtn.id = 'cnLog'; logBtn.type = 'button'; logBtn.textContent = '📄 통신 기록 받기';
      logBtn.title = '마지막 USB 실행(또는 지금 하는 실행)의 통신 기록을 파일로 받아요';
      logBtn.onclick = () => {
        const item = link?.watch ? link._traceItem(link.watch, '기록 받기 요청') :
          window.__lastUsbTrace || (() => { try { return JSON.parse(localStorage.getItem('preview_usb_failure')); } catch (_) { return null; } })();
        if (!item) { tst('아직 기록이 없어요. 로봇으로 공연이나 코드를 한 번 실행한 뒤 눌러 주세요.'); return; }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([item.text], {type:'text/plain;charset=utf-8'}));
        a.download = 'robot-usb.txt'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      };
      box.append(logBtn);
    }
    try { showReport(JSON.parse(localStorage.getItem('preview_usb_failure')), true); } catch (_) {}
    window.addEventListener('robot-usb-report', e => showReport(e.detail));
    el('cnBtn').onclick = () => {
      if (!otherUSB && !(link?.ready && info) && ++connectPresses >= 2) window.ConnectHelp?.hint();
      return connectClick();
    };
    el('cnOff').onclick = () => disconnectClick(); el('cnReload').onclick = () => location.reload();
    const guide = el('cnGuide');
    if (guide) box.insertBefore(guide.content.cloneNode(true), el('cnHelp'));
    addPracticeButton(el('cnHelp'));      // 도움말 팝오버와 별개로 «화면 로봇으로 연습» 단추는 그대로
    setInterval(() => { try { cnPaint(); } catch (e) { } }, 1500); cnPaint();
  }
  function practiceOnScreen() {
    el('rbOn').checked = false;
    showPlay.done = true;      // 자동 연결이 돼도 화면 연습 중에는 실행을 로봇에 보내지 않는다
    document.querySelector('#modeTabs button[data-m="code"]').click();
    tst('연습 모드에서는 진짜 로봇이 안 움직여요. 연결이 되면 같은 코드를 그대로 보내요');
  }
  function addPracticeButton(parent) {
    const button = el('cnPractice').content.querySelector('[data-screen-practice]').cloneNode(true);
    button.onclick = practiceOnScreen;
    parent.append(button);
  }
  function warn(html, practice = false) {
    const w = el('rbWarn');
    if (!w) return;
    w.innerHTML = html || ''; w.style.display = html ? '' : 'none';
    if (practice) { w.append(document.createElement('br')); addPracticeButton(w); }
  }
  function note(text) { const n = el('rbFlashMsg'); if (n) n.textContent = text || ''; }
  const tst = t => { try { toast(t); } catch (_) { } };
  const RESET_TIP = ' 💡 USB 에 꽂은 채로 로봇 몸통에 옮겨 꽂았는데 모터가 움직이지 않으면, 마이크로비트 뒷면의 «리셋 버튼» 을 한 번 눌러요.';      // 켜질 때 한 번 보내는 «기본 자세» 신호가 서보 전원이 들어오기 전에 지나가 버린다 (2026-12-03 선생님)
  let cnProblem = '';
  let connectPresses = 0;
  let noResponse = false, checking = false;
  let needReload = false;      // 연결이 막혀서 새로고침이 필요한 상태 — 맨 위 연결 줄에 «새로고침» 을 띄운다

  const RL_URL = './robot_link.js?v=rb0102';
  let ecWait = null;
  const slotSum = t => { let h = 0; t = String(t || ''); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 65521; return { len: t.length, sum: t.length ? h : 0 }; };      // 로봇 프로그램의 SLOTCHK 와 같은 계산
  /* 로봇의 코드 칸 E 가 어떤 코드인지 로봇에게 직접 묻는다. 돌려주는 값: {len,sum} · 로봇 프로그램이 예전 것이면 null · 다른 일을 하는 중이면 undefined */
  let ecP = null;      // 묻는 중인 «SLOTCHK» — 겹쳐 부르면 앞 질문의 답 기다림을 덮어써 공연 재생이 거부됐다 (공통검토 #84)
  function slotQuery() { if (ecP) return ecP; ecP = slotQuery_().finally(() => { ecP = null; }); return ecP; }
  async function slotQuery_() {
    if (!link || !link.ready) return null; if (busy || active || slotRun) return undefined;
    try { const got = new Promise(res => { ecWait = res; setTimeout(() => { if (ecWait === res) { ecWait = null; res(null); } }, 3000); }); await link.send('SLOTCHK'); return await got; } catch (_) { ecWait = null; return null; }
  }
  async function getLink() {
    if (link) return link;
    const m = await import(RL_URL); link = new m.RobotLink({ mock: MOCK });
    link.keepLease=()=>writingFirmware;
    link.owner={
      idle:()=>link.ready && !(busy || checking || writingFirmware || active || pendingStart ||
        slotRun || calTimer || calInFlight || link.active || link.queue.length || window.ShowCtl?.usbBusy?.()),
      disconnect:()=>disconnectClick('handoff')
    };
    { const origSend = link.send.bind(link); link.send = async function (t, ...a) { if (parked && !/^(RUNE|STOP)/.test(String(t))) await wake(); return origSend(t, ...a); }; }      // 대기 중이면 먼저 깨운다
    link.on('status', s => {
      if (s === 'Disconnected' || s === 'Paused') onGone();
      else if (s === 'Connected' && !busy && !info) {
        busy = true;
        afterConnect().finally(() => { busy = false; cnPaint(); });
      }
    });
    link.on('trace', item => {
      window.__lastUsbTrace = item;
      log(item.summary);
      if (item.failed) {
        try { localStorage.setItem('preview_usb_failure', JSON.stringify(item)); }
        catch (_) { item.notSaved = true; }
      }
      if (item.failed) window.dispatchEvent(new CustomEvent('robot-usb-report', {detail:item}));
    });
    link.on('progressTimeout', () => {
      if (slotRun?.stream) { slotRun.failed = true; finishE(true, false); }
      if (active || pendingStart) {
        try { stopLinkedPlayback(); } finally { finishLocal(); }
      }
      warn('로봇의 진행 신호가 끊겨 정지를 요청했어요. 맨 위 «로봇 연결» 칸의 «📄 통신 기록 받기»를 눌러 기록을 받아 주세요.');
    });
    link.on('log', m2 => log(m2));
    link.on('rx', l => { if (ecWait && l.slice(0, 3) === 'EC,') { const a = l.split(','); const w = ecWait; ecWait = null; w({ len: +a[1], sum: +a[2] }); } });      // «SLOTCHK» 답
    let nRun = 0;
    link.on('tx', l => { if (!/^(W|P|C|H),/.test(l)) log('→ ' + l); });
    link.on('rx', l => { if (/^ACC/.test(l)) return; if (/^RUN/.test(l)) { if (++nRun <= 3) log('← ' + l + (nRun === 3 ? ' …' : '')); } else { if (/^END|^STOPPED/.test(l)) nRun = 0; if (!/^OK,/.test(l)) log('← ' + l); } });
    link.on('run', r=>{
      const run=slotRun;
      if(!run?.stream)return onRun(r);
      if(run.stop || r.n<=run.n || !run.frames[r.n])return;
      run.track(r);
      slotCb?.({...r,plannedMs:run.frames[r.n].plannedMs});
    });
    link.on('armed', () => { if(liveInput){armInput(liveInput);stat('● 로봇이 듣는 중','wait');} });
    link.on('input', onRobotInput);
    link.on('end', () => { if(slotRun?.stream){finishE(false,true);return;} if(liveInput){endInputPhase();return;} try { analyze(); } catch (e) { log('분석 실패: ' + (e && e.message || e)); } onFinish('로봇 실행이 끝났어요'); }); link.on('stopped', () => { if (slotRun) finishE(true); stopLinkedPlayback(); onFinish('로봇이 멈췄어요'); });      // SX 를 놓쳐도 공연 쪽에 «멈춤» 을 알린다      // 로봇 A+B 비상 정지면 화면 로봇도 멈춘다 (공통검토 #81)
    link.on('late', () => {
      if(slotRun?.stream){
        const run=slotRun, n=run.n;
        setTimeout(()=>{if(slotRun===run && run.n===n && !run.stop){run.failed=true;stopRobot();}},2000);
        return;
      }
      lateCount++; log('⚠ 로봇이 다음 단계를 기다렸어요 (시간이 조금 밀림)'); stat('● 실행 중 ⚠ 밀림 ' + lateCount + '번', 'warn'); });
    link.on('error', l => log('⚠ ' + l));
    link.on('stopUnsure', () => warn('⚠ 로봇이 멈춤 신호에 답하지 않았어요. 로봇이 계속 움직이면 <b>로봇 전원</b>을 꺼 주세요.'));
    return link;
  }
  /* ---------- 마이크로비트를 바꿔 꽂았을 때 (2026-12-03 선생님 시험) ----------
     뽑거나 새로 꽂으면 앞 마이크로비트에서 나온 «넣었어요 · 준비 완료» 같은 글을 지우고, 새로 꽂은 것이 무엇인지(로봇 · 조종기 · 코드 없음) 확인한 뒤 다시 알린다.
     다른 화면(조립 탭 상자 · 공연 탭 조종기 · 보정 탭)은 «mbchange» 소식을 듣고 저마다 고친다. 굽는 중에도 USB 가 잠깐 끊겼다 이어지므로 그때는 하지 않는다 */
  const CDK = 'robot_cal_dev';      // 로봇 이름 → 그 값을 저장할 때 꽂혀 있던 마이크로비트
  function devTell(kind) { lastKind = kind; try { calNewPaint(); } catch (e) { } try { window.dispatchEvent(new CustomEvent('mbchange', { detail: { type: kind, id: (link && link.deviceId) || '' } })); } catch (e) { } }
  let lastKind = '';
  function devEvent(type) {
    if (busy && type !== 'reset') return;
    note(''); warn(''); needReload = false; ['calSaveMsg', 'slotMsg', 'edSendMsg', 'calPasteMsg'].forEach(i => { const m = el(i); if (m) m.textContent = ''; }); if(!calPending)closeCal();
    devTell(type); cnPaint();
  }
  let foundCal=null;
  function calNewPaint() {
    const box = el('calNew'); if (!box) return; const nm = (el('calName') && el('calName').value || '').trim(), q = nm.replace(/</g, '&lt;'), id = (link && link.deviceId) || '', was = nm ? (devAll()[nm] || '') : '';
    let h = '';
    if (noResponse) h = silentHelp;
    else if (foundCal?.name!==nm && lastKind === 'robot' && nm && was && id && was !== id) h = '🔁 <b>«' + q + '» 를 저장할 때와 다른 마이크로비트예요</b><br><small>새 로봇이면 새 이름(예: 로봇3)으로 저장 · 마이크로비트만 바꿨으면 그대로 써도 돼요</small>';
    box.innerHTML = h; box.style.display = h ? '' : 'none';
    box.classList.toggle('calFound',!h);      // 알아봤다는 소식은 경고색이 아니다
    if(h || !info || !link?.ready || foundCal?.name!==nm)return;
    box.style.display='';
    box.textContent='🤖 «'+nm+'» ';
    if(foundCal.sent){
      box.append('자세를 넣었어요. 화면과 같은 모양인가요? 같으면 «🤖 로봇에 굽기»를 눌러 남겨요. ');
    }
    const btn=document.createElement('button');
    btn.type='button'; btn.textContent=foundCal.sent?'모양이 달라요 · 다시 고르기':'다른 로봇이에요';
    btn.onclick=()=>{
      if(!info || !link?.ready || calPending)return;
      if(busy || moving() || calInFlight || calTimer){tst('동작을 마친 뒤 다시 눌러 주세요.');return;}
      retryPick();
    };
    if(!foundCal.sent)box.append('로봇이네요! ');
    box.append(btn);
  }
  const devAll = () => Object.assign(Object.create(null),lsGet(CDK, {}));
  function devRemember(name) {
    const id=link?.ready && link.deviceId;
    if(!name || !id)return;
    const m=devAll(); m[name]=id; lsSet(CDK,m);
  }
  function stopLinkedPlayback() {
    if (!active && !pendingStart) return;
    try { if (typeof stopMotion === 'function') stopMotion(false); } catch (_) {}
    if (typeof PH !== 'undefined' && PH) { PH.run = null; PH.paused = false; }
    if (typeof RUNLN !== 'undefined') RUNLN = null;
    if (typeof MUS !== 'undefined' && MUS.active && typeof musStop === 'function') {
      musStop();
      if (typeof musMsg === 'function') musMsg('로봇과 함께 음악도 멈췄어요.');
    }
  }
  function onGone() {
    padFinish("USB 연결이 끊어졌어요.");
    window.dispatchEvent(new Event("studio:usbGone"));
    stopLinkedPlayback();
    foundCal=null; closeCal();
    runTok++;
    cancelLiveInput();
    setTimeout(updateSteps, 0); active = false; anchor = null; pendingStart = false; info = null; clearInterval(hbTimer); hbTimer = 0; clearTimeout(calTimer); calTimer=0;
    noResponse = false; fwProbe = null; fwSt = 'unknown'; fwPaint();
    if (slotRun) finishE();      // 로봇과 함께 실행하던 중에 끊기면 «작업 중»·타이머를 바로 푼다 — 안 그러면 최대 7분 동안 연결·굽기가 막혔다 (공통검토 #12)
    parked = false;      // finishE 뒤에 — 대기 표시가 남으면 다음에 꽂은 조종기 확인(CHECK)이 «깨우기» 에 묶여 늘 실패했다 (공통검토 #10)
    if (!checking) stat('● 연결되지 않음', '');
    el('rbPlayLb').style.display = 'none'; el('rbChip').style.display = ''; el('rbFlash').classList.remove('rbHot'); setCalEnabled(false); calNewPaint();
  }

  /* ---------- 🎮 조종기용 마이크로비트에 조종기 코드 넣기 (조립 설명서 «조종기 코드 넣기» 단계) ----------
     로봇과 달리 넣고 나면 «연결을 이어 두지 않고» 끊는다 — 조종기 프로그램은 로봇 명령(HELLO)에 답하지 않기 때문이다.
     한 번에 마이크로비트 하나만 꽂게 하고, 넣기 전에 한 번 더 확인을 받는다(로봇용과 섞이지 않게) */
  /* 굽는 동안 화면 위 가운데에 뜨는 녹색 창 (빅 공연과 같은 모양). open 으로 열고, 끝나면 결과를 잠깐 보여 준 뒤 닫힌다 */
  const pop = {
    t: 0, live: false,
    show(cls) { const p = el('flashPop'); if (p) p.className = cls; },
    open(to = '로봇') { clearTimeout(this.t); this.live = true; this.percent = 0; this.to = to; this.say('프로그램을 준비하는 중…'); },
    say(html, kind) {
      const p = el('flashPop'); if (!p || !this.live) return;
      const d = document.createElement('div'); d.innerHTML = String(html); d.querySelectorAll('details').forEach(x => x.remove());
      const text = d.textContent.trim(), bad = kind === 'bad' || kind === 'warn' || text.startsWith('⚠'), ok = kind === 'ok' || text.startsWith('✅'), n = /굽는 중… (\d+)%/.exec(text);
      const fill = p.lastElementChild, bar = n && !bad && !ok;
      let label = text.split(/(?<=[!.])\s/)[0];
      if (bar) {
        this.percent = Math.min(100, Math.max(this.percent, Number(n[1])));
        label = this.to + '에 넣는 중 ' + this.percent + '%';
      }
      p.firstElementChild.textContent = label;
      fill.firstElementChild.textContent = bar ? label : '';
      fill.style.width = bar ? this.percent + '%' : '';
      this.show('show' + (bad ? ' bad' : '') + (bar ? ' bar' : ''));
      if (ok || bad) { this.live = false; clearTimeout(this.t); this.t = setTimeout(() => this.show(''), bad ? 8000 : 4000); }
    },
    end() { if (this.live) { this.live = false; this.show(''); } }
  };
  function flashProgress(p) {
    const percent = Number.isFinite(p) && p >= 0 && p <= 1 ? ' ' + Math.round(p * 100) + '%' : '';
    return '굽는 중…' + percent + '  (USB 케이블을 뽑지 마세요)';
  }
  /* 로봇이 움직이거나 확인·굽기 중이면 새로 굽지 않는다 — 같은 USB 로 동작과 프로그램이 함께 나가면 둘 다 깨진다. 굽는 단추는 모두 이것을 본다 */
  let preparing = 0;      // ▶ 를 누르고 실제로 보내기까지(지난 줄 비우기 0.7초 등)도 «움직이는 중» 으로 본다
  const moving = () => active || pendingStart || preparing > 0 || !!slotRun || !!padJob || checkBusy || checking || writingFirmware;
  const stopFirst = '로봇이 움직이고 있어요. 동작이 끝나거나 ■ 중지로 멈춘 뒤 다시 눌러 주세요.';
  const movingWhy = () => !moving() ? '' : checking || writingFirmware ? '작업이 끝날 때까지 기다려 주세요.' : stopFirst;
  async function flashController(say) {
    if (active || pendingStart || preparing || slotRun || padJob || checkBusy || writingFirmware) {
      say('실행이나 프로그램 넣기가 끝난 뒤 다시 눌러 주세요.', 'warn');
      return;
    }
    if (workBusy() || checking) { say('작업이 끝날 때까지 기다려 주세요.', 'warn'); return; }
    if (busy) { say('다른 작업이 진행 중이에요. 잠시 뒤에 다시 눌러 주세요', 'warn'); return; }
    if (location.protocol === 'file:' && !MOCK) { say('파일을 더블클릭해서 열면 USB 연결이 안 돼요. «로봇스튜디오_열기.bat» 로 열어 주세요.', 'bad'); return; }
    const reuse = !!(link && link.ready);       // 이미 연결해 둔 마이크로비트가 있으면 그것에 바로 넣는다 (사이드바 «연결하기» 다음 순서)
    const question = reuse && info
      ? '연결한 마이크로비트에 로봇 프로그램이 들어 있어요.\n나중에 이 기기를 로봇에 쓰려면 로봇 프로그램을 다시 넣어야 해요.\n\n조종기 프로그램으로 바꿀까요?'
      : '이 마이크로비트에 조종기 프로그램을 넣을까요?\n기존 프로그램은 교체돼요. 사용할 마이크로비트 한 대만 연결해 주세요.';
    if (!confirm(question)) return;
    const device = reuse ? link.usbDevice : null, tell = say; say = (h, c) => { tell(h, c); pop.say(h, c); }; pop.open('조종기');
    busy = true; lockFlash(true);
    if (reuse) { lvl.hold = true; clearInterval(hbTimer); for (let i = 0; i < 20 && lvl.reading; i++) await sleep(100); }      // 굽는 동안에는 수평 읽기·«나 여기 있어요» 신호를 멈춘다
    try {
      if (!reuse) { say('연결 중… USB 장치 선택창에서 «BBC micro:bit» 를 골라 «연결» 을 눌러 주세요', 'wait'); const l0 = await getLink(); l0.autoMode = false; await l0.connect(); }      // 새 조종기는 늘 선택창으로 고른다 — 로봇 굽기 뒤 autoMode 가 남아 선택창이 안 떴다 (공통검토 #29)
      const l = link; log('조종기용 연결: ' + l.board + ' · ' + l.deviceId);
      if (l.board === 'V1') { say('<b>V1 마이크로비트는 지원하지 않아요.</b> V2(뒷면에 «V2» 표시, 작은 스피커 구멍이 있는 것)를 꽂아 주세요.', 'bad'); await l.disconnect().catch(() => 0); return; }
      say('조종기 프로그램 파일을 불러오는 중…', 'wait');
      const TNN = window.TeamNo ? window.TeamNo.get() : 0;
      const hex = window.TeamNo ? await window.TeamNo.fetchPatched('controller_firmware.hex', TNN) : await (async () => { const rs = await fetch('controller_firmware.hex?' + Date.now()); if (!rs.ok) throw new Error('controller_firmware.hex 파일을 찾지 못했어요'); return rs.text(); })(); const t0 = performance.now();
      if (!l.ready || l !== link || (reuse && l.usbDevice !== device)) {
        say('연결이 바뀌었어요. 사용할 마이크로비트를 다시 연결해 주세요.', 'warn');
        return;
      }
      if (MOCK) globalThis.__mockFlashKind = 'ctrl';
      await l.flash(hex, p => say(flashProgress(p), 'wait'));
      await sleep(800); await l.disconnect().catch(() => 0); seenCtrl = true; onGone(); setTimeout(() => devTell('ctrl'), 0);      // 꽂혀 있는 것은 이제 조종기 — 자동 연결이 다시 붙잡지 않게
      log('조종기 코드 굽기 끝 ' + ((performance.now() - t0) / 1000).toFixed(1) + '초');
      say('✅ 조종기 코드가 들어갔어요! 마이크로비트 화면에 <b>숫자 ' + TNN + '</b> 이 보이면 성공이에요 (우리 번호). 같은 번호의 로봇과 바로 통해요 — 확정만 <b>A+B</b> 를 눌러요. USB 를 뽑고 다음 단계로 가요.', 'ok');
    } catch (e) {
      log('조종기 코드 넣기 실패: ' + (e && e.message || e));
      say('<b>넣지 못했어요</b> (잘못하신 게 아니에요) — MakeCode 탭을 닫고 USB 를 다시 꽂은 뒤 다시 눌러요<details><summary>그래도 안 되면</summary>' + USB_RESET + '그래도 안 되면 아래 «.hex 받기» 로 받아 MICROBIT 드라이브에 끌어다 놓아요 (크롬·엣지에서만 돼요)<br><small>' + String(e && e.message || e).replace(/</g, '&lt;') + '</small></details>', 'bad');
      try { if (link && link.ready) await link.disconnect(); } catch (_) { }
    } finally { busy = false; lvl.hold = false; lockFlash(false); pop.end(); }
  }

  /* ---------- 단계 안내(체크리스트) ---------- */
  const DONE = 'robot_cal_done';
  const storageHelp = () => tst('저장 공간이 꽉 찼거나 저장할 수 없어요. ⬇ 파일로 받아 두세요.');
  function markDone(name) {
    if (!name) { tst('보정한 로봇의 이름을 적어 주세요'); return false; }
    if (lsSet(DONE + ':' + name, true)) return true;
    storageHelp(); return false;
  }
  function updateSteps() {
    const conn = !!(link && link.ready), prog = conn && !!info, name = el('calName').value.trim();
    const knownDevice = devAll()[name];
    const matches = prog && name && !(knownDevice && link.deviceId && knownDevice !== link.deviceId);
    let calOk = matches && lsGet(DONE + ':' + name, false);
    if (matches && lsGet(DONE, false) === true && lsSet(DONE, name)) calOk = true;
    if (matches && lsGet(DONE, false) === name) calOk = true;
    const st = [prog, prog, prog && calOk, false, !!updateSteps.hex]; let cur = st.findIndex(v => !v); if (cur < 0) cur = 3;
    document.querySelectorAll('#rbSteps li').forEach((li, i) => { li.className = st[i] ? 'done' : i === cur ? 'cur' : ''; });
    { const sb = el('calSaveRobot'); if (sb) sb.disabled = !prog; }
    { const wb = el('calWizBtn'); if (wb) wb.hidden = !prog; }      // 연결하면 «순서대로 보정하기» 가 나온다
    const f = el('rbFlash'); if (f) f.textContent = prog ? '🤖 로봇 프로그램 다시 넣기' : '🤖 로봇 프로그램 넣기 (처음 한 번)';
  }

  /* ---------- 연결 ---------- */
  function resetStuck() { try { if (slotRun) { clearTimeout(slotRun.to); clearTimeout(slotRun.first); } } catch (e) { } slotRun = null; slotCb = null; busy = false; active = false; pendingStart = false; lvl.hold = false; }
  let autoAfter = 0, seenCtrl = false;      // seenCtrl: 방금 이은 것이 조종기였다 → 새 USB 가 꽂힐 때까지 자동 연결하지 않는다
  async function probeCtrl(l) {
    if (!l.ready) return false;
    let timer, onRx;
    const got = new Promise(resolve => {
      onRx = line => { if (String(line).trim() === 'READY') resolve(true); };
      l.on('rx', onRx);
      timer = setTimeout(() => resolve(false), 1500);
    });
    try { await l.send('CHECK', false); return await got && l.ready; }
    catch (e) { if(occupied(e) || e?.usbTimeout) throw e; return false; }
    finally { clearTimeout(timer); l.off('rx', onRx); }
  }
  async function connectClick(silent) {
    silent = silent === true;      // 클릭 이벤트가 넘어오는 경우(객체)는 소리 내서 한다
    if (checking || writingFirmware) return;
    if (busy) { if (link && link.ready) { tst('로봇이 다른 일을 하고 있어요'); return; } if (silent) return; resetStuck(); }      // 연결이 없는데 «작업 중» 으로 남아 있으면 풀고 다시 연결한다
    if (!silent && link && link.status === 'Connecting') { try { await Promise.race([link.disconnect(), sleep(1500)]); } catch (_) { } resetStuck(); }      // 저절로 잇던 것이 멈춰 있으면 접고 새로 (바꿔 꽂은 뒤 «연결» 이 안 먹던 것)
    const retry = noResponse;
    if (!silent) usbOccupied = false;
    noResponse = false; cnProblem = ''; busy = true; el('rbConnect').disabled = true; warn(''); note(''); calNewPaint();
    try {
      if (location.protocol === 'file:' && !MOCK) throw new Error('파일을 더블클릭해서 열면 USB 연결이 안 돼요. «로봇스튜디오_열기.bat» 로 열거나 웹 주소(깃허브 페이지)로 들어오세요.');
      const l = await getLink(); stat(silent ? '● 다시 연결하는 중…' : '● 연결 중… (USB 장치 선택창에서 «BBC micro:bit» 를 고르세요)', 'wait');
      if (!silent) seenCtrl = false;
      l.autoMode = silent;
      const reopen = retry && l.ready;
      if (!reopen) await l.connect(undefined,!silent && otherUSB);
      otherUSB=usbOccupied=false;
      autoAfter = 0; needReload = false;
      log('USB 인식: ' + l.board + ' · ' + l.deviceId);
      await afterConnect(reopen);
    } catch (e) {
      if(e?.usbWaiting){stat('● 연결되지 않음','');return;}
      if(occupied(e) || e?.usbTimeout || e?.code==='timeout' || e?.name==='TimeoutError'){
        connectionFailed(e);
        return;
      }
      log('연결 실패: ' + (e && e.message || e)); stat('● 연결되지 않음', ''); if (link && link.ready) await link.disconnect().catch(() => 0);
      const msg = String(e && e.message || e), cancel = (e && e.name === 'NotFoundError') || /No device selected|선택/.test(msg);
      if (!silent && cancel) { stat('● 연결하지 않았어요 — 목록에 «BBC micro:bit» 가 없었다면 데이터용 USB 케이블로 바꿔 꽂아요', ''); warn('<b>목록에 «BBC micro:bit» 가 없었나요?</b> (잘못하신 게 아니에요)<details><summary>이렇게 해 봐요</summary><ol style="margin:4px 0 0 18px;padding:0"><li>충전만 되는 케이블이면 목록에 안 나와요 — 데이터용 USB 케이블로 바꿔 꽂아요</li></ol>' + USB_RESET + '</details>', true); }      // (공통검토 #60)
      else if (!silent) { needReload = !/파일을 더블클릭|지원하지 않아요/.test(msg); cnProblem = needReload ? '' : msg; cnPaint(); warn('<b>연결하지 못했어요</b> (잘못하신 게 아니에요)<br>' + (needReload ? '1. 로봇 스튜디오·빅 공연·MakeCode가 <b>다른 창</b>에도 열려 있으면 닫아요<br>2. <b>새로고침(F5)</b> 뒤 다시 «연결» (작업은 저장돼 있어요) <button type="button" onclick="location.reload()">🔄 지금 새로고침</button><details><summary>그래도 안 되면</summary>' + USB_RESET + '<small>' + msg.replace(/</g, '&lt;') + '</small></details>' : msg.replace(/</g, '&lt;')), true); }
      if (!silent && !cancel) window.ConnectHelp?.hint();
    } finally { busy = false; el('rbConnect').disabled = false; cnPaint(); }
  }
  async function afterConnect(retry = false) {
    const l = link, device = l.usbDevice;
    if (info) onGone();
    checking = true; usbOccupied = noResponse = false;
    const hintTimer = setTimeout(()=>{ slowCheck=true; cnPaint(); },5000);
    // 다시 열기와 구형 BOARD,2(15초)를 포함한 전체 확인 시간.
    const deadline = performance.now()+45000;
    const check = (promise, limit=45000) =>
      StudioUSB.bounded(promise, Math.min(limit, Math.max(0,deadline-performance.now())));
    stat('● USB 장치 인식 · 로봇을 확인하는 중…', 'wait');
    let hs, failure, ctrl = false;
    try {
      if (l.board === 'V1') {
        await l.disconnect();
        stat('● 이 마이크로비트는 V1 이에요', 'bad');
        warn('<b>V1 마이크로비트는 지원하지 않아요.</b> 뒷면에 «V2» 표시가 있는 것을 쓰세요.', true);
        return;
      }
      // 부팅과 직렬 읽기가 시작될 때까지 기다립니다.
      for (let pass = retry ? 1 : 0; pass < 2 && !hs?.ok && !ctrl; pass++) {
        if (pass === 1) {
          stat('● 직렬 연결을 다시 열어 로봇을 확인하는 중…', 'wait');
          await check(l.reopen(device));
        }
        const tries = pass === 0 ? 2 : 3;
        for (let i = 0; i < tries && l.ready; i++) {
          await check(sleep(i === 0 ? 700 : 450));
          hs = await check(l.handshake()).catch(e => { if (occupied(e) || (pass === 1 && e?.usbTimeout)) throw e; log('응답 확인 실패: ' + (e?.message || e)); return null; });      /* 한 번 어긋난 대답으로 포기하지 않는다 */
          if (hs?.ok) break;
          if ((pass === 0 && i === 0) || (pass === 1 && i === tries - 1)) ctrl = await check(probeCtrl(l),5000);
          if (ctrl) break;
        }
      }
      if (ctrl) seenCtrl = true;
    } catch (e) { failure=e; log('응답 확인 실패: ' + (e?.message || e)); }
    finally {
      try { if (l.board !== 'V1' && (!hs?.ok || !l.ready)) await l.disconnect(); }
      finally { clearTimeout(hintTimer); slowCheck = checking = false; cnPaint(); }
    }
    if (hs?.ok && l.ready) {
      info = hs.info; await ready(); if(info===hs.info) devTell('robot'); return;
    }
    if (ctrl) {
      stat('● 꽂힌 것은 🎮 조종기예요 — 로봇 마이크로비트를 꽂고 «연결»을 눌러요', 'warn');
      devTell('ctrl'); return;
    }
    connectionFailed(failure);
    if(noResponse) window.ConnectHelp?.hint();
  }
  async function ready() {
    connectPresses = 0;
    noResponse = false; note(''); el('rbFlash').classList.remove('rbHot');
    lvl.old = false; lvl.buf = []; lvl.last = null;
    connectedStat(); window.ConnectHelp?.connected(); log('대기열 ' + link.limit + '칸');
    showPlay(true); const connectedRobot = info; await reconcile(info.cal); if (!info || info !== connectedRobot || !link?.ready) return; setCalEnabled(true); updateSteps();
    startHb(); fwProbe = null; fwCheck().then(fwProbeRun).catch(() => 0);
  }
  let hbTick;
  function startHb() {
    clearInterval(hbTimer); let miss = 0, pending = false; parked = false;
    const ping = hbTick = async () => {
      if (timer !== hbTimer || !link?.ready || !info || pending || parked || active || busy) return;
      pending = true;
      const r = await link.hello(900).catch(() => null);
      pending = false;
      if (timer !== hbTimer || !link.ready || !info || busy || active || parked) return;
      miss = r ? 0 : miss + 1;
      if (miss >= 3) {
        clearInterval(timer); hbTimer = 0; busy = true;
        try { await afterConnect(true); } finally { busy = false; cnPaint(); }
      }
    };
    const timer = hbTimer = setInterval(ping, 3000);
  }
  /* 대기(park): «나 여기 있어요» 신호를 멈추면 로봇은 조종기 신호를 받는 모드로 돌아간다.
     컴퓨터가 다시 로봇에게 말을 걸 때(send)는 자동으로 깨운다(wake) — 그래서 «전송» 뒤에 다시 맨 위 «연결» 을 누르지 않아도 된다. */
  function park() { if (!link || !link.ready) return; clearInterval(hbTimer); parked = true; if (info) stat('● 연결됨 · 대기 중 (로봇은 조종기·공연으로 움직여요) · micro:bit ' + link.board, 'ok'); }
  let wakeP = null;
  function wake() { if (wakeP) return wakeP; if (!parked) return Promise.resolve(); wakeP = wake1().finally(() => { wakeP = null; }); return wakeP; }      // 둘이 동시에 깨워도 같은 «hello» 를 함께 기다린다 (공통검토 #131)
  async function wake1() {
    const robot = info;
    try { await link.hello(1500); } catch (_) { }
    if (!parked || robot !== info) return; parked = false;
    startHb(); if (info && link && link.ready) connectedStat();
  }
  function showPlay(on) { const lb = el('rbPlayLb'); lb.style.display = on ? '' : 'none'; el('rbChip').style.display = on ? 'none' : ''; if (on && !showPlay.done) { showPlay.done = true; el('rbOn').checked = true; } }
  async function disconnectClick(reason) {
    if(writingFirmware && reason!=='firmware')return;
    if(reason==='handoff' || reason==='firmware')autoAfter=Date.now()+3000;
    else if(link?.lease)StudioUSB.manualOnly(link.lease,true);
    const target = link;
    if (padJob && padJob.target === target) await padCancel();
    else if (target && target === link && target.ready && (active || pendingStart || slotRun)) {      // 그냥 끊으면 로봇이 받아 둔 동작을 끝까지 한다 — 먼저 멈춘다
      runTok++;
      await Promise.race([(slotRun ? stopRobot() : target.stop()).catch(() => {}), sleep(2600)]);
    }
    if(target && target === link)await target.disconnect();
    onGone(); log('연결 해제');
  }
  /* 한 번 «연결» 을 눌러 허용한 마이크로비트는 크롬이 기억해 둔다 — 선택창 없이 그 기기로 다시 이을 수 있다.
     중간에 끊기거나(전원·케이블 순간 끊김) 페이지를 새로 열었을 때 몇 초 안에 스스로 다시 잇는다. (연결 해제를 직접 눌렀거나 굽는 중에는 하지 않는다) */
  let autoBusy = false, pluggedWhileChecking = false;
  async function autoConnect() {
    if (otherUSB || document.hidden || window.ShowCtl?.ok?.() || autoBusy || busy || Date.now()<autoAfter || (noResponse && !pluggedWhileChecking) || seenCtrl || MOCK || !navigator.usb || location.protocol === 'file:') return;
    if (link && (link.ready || link.status === 'Connecting')) return;
    pluggedWhileChecking = false;
    autoBusy = true;
    try { if (await StudioUSB.autoDevice()) await connectClick(true); } catch (_) { } finally { autoBusy = false; }
  }

  /* ---------- 로봇 프로그램 넣기 (hex 굽기) ---------- */
  async function flashClick(mode) {              // saveCal === true → «기본 자세를 로봇에 저장»: 지금 보정값을 로봇 프로그램 속 «보정문자» 에 넣어 굽는다 (전원을 껐다 켜도 유지)
    if (calPending || workBusy()) { tst(calPending ? chooseCal : '작업을 마친 뒤 다시 눌러 주세요.'); return; }
    const saveCal = mode === true, slotsMode = mode === 'slots'; const N = t => { note(t); pop.say(t); if (!saveCal && !slotsMode) return; const m = el(saveCal ? 'calSaveMsg' : 'slotMsg'); if (m) m.textContent = t; const m2 = slotsMode ? el('edSendMsg') : null; if (m2) m2.textContent = t; };
    if (busy) { N('⚠ 로봇이 다른 일을 하고 있어요 (프로그램 넣기 · 시간 재기 · 함께 움직이기 등). 끝난 뒤에 눌러 주세요. 계속 안 되면 맨 위 «끊기» 후 다시 연결해요.'); tst('로봇이 다른 일을 하고 있어요'); return; }
    if (moving()) { const m = movingWhy(); N('⚠ ' + m); tst(m); return; }
    const relink = !saveCal && !slotsMode && (seenCtrl || noResponse) && !(link && link.ready);      // 조종기로 확인돼 연결을 놓아 준 마이크로비트에 로봇 프로그램을 넣을 때는 다시 잇고 넣는다 (공통검토 #23)
    if (!relink && (!link || !link.ready)) { N('⚠ 로봇이 연결되어 있지 않아요 — 맨 위 «연결» 을 먼저 눌러 주세요.'); tst('먼저 맨 위 «연결» 을 눌러 주세요'); return; }
    if (!confirm(slotsMode ? '저장한 코드 칸(1~8·A~G)을 진짜 로봇에 저장해요 (몇 초 · 전원을 꺼도 남아요).\n기본 자세 값은 지금 그대로 유지돼요' : saveCal ? '맞춘 기본 자세를 로봇에 저장해요 (몇 초).\nUSB 를 뽑고 전원을 껐다 켜도 이 자세로 시작해요' : '마이크로비트에 «로봇 프로그램» 을 넣어요 (들어 있던 프로그램은 바뀌어요).\n⚠ 새 표준값으로 돌아가요. 기존 로봇에서 혼을 옮기지 않았다면 다섯 관절이 틀어지니 취소하세요.')) return;      // 보정 탭의 저장 버튼 이름에 맞춰요.
    const flashName=el('calName').value.trim(), flashCal=cal.slice();
    const resumeHeartbeat = !parked; let flashing = false; pop.open();
    busy = true; lockFlash(true); el('rbFlash').disabled = true; if (el('calSaveRobot')) el('calSaveRobot').disabled = true; if (el('slotSend')) el('slotSend').disabled = true; warn(''); lvl.hold = true; clearInterval(hbTimer);      // 굽는 동안에는 수평 읽기·«나 여기 있어요» 신호를 멈춘다
    for (let i = 0; i < 20 && lvl.reading; i++) await sleep(100);
    try {
      if (relink) { N('연결 중… USB 장치 선택창에서 «BBC micro:bit» 를 골라 «연결» 을 눌러 주세요'); const l0 = await getLink(); l0.autoMode = false; await l0.connect(); seenCtrl = false; log('로봇 프로그램을 넣으려고 다시 연결: ' + l0.board + ' · ' + l0.deviceId); if (l0.board === 'V1') { await l0.disconnect().catch(() => 0); throw new Error('V1 마이크로비트는 지원하지 않아요'); } }
      N(slotsMode ? '내 코드를 진짜 로봇 프로그램에 넣는 중…' : saveCal ? '기본 자세 값을 로봇 프로그램에 넣는 중…' : '로봇 프로그램 파일을 불러오는 중…');
      if (slotsMode) await settleCal();
      lastSent = null; const usedCal = saveCal ? cal.slice() : !slotsMode ? STD : (info && Array.isArray(info.cal) && info.cal.length === 12 ? info.cal.slice() : null);
      if (saveCal) log('기본 자세 저장: ' + calLine()); else if (slotsMode && usedCal) log('로봇의 지금 기본 자세를 그대로 유지');
      let hex, slotSkip = false; try { const b = await buildHex(usedCal); hex = b.hex; lastSent = b.sl; log('코드 칸 넣음: ' + (Object.keys(b.sl).join(' ') || '없음')); } catch (e) { if (slotsMode) throw e;
        if (saveCal && !confirm('저장해 둔 동작을 넣지 못했어요. 기본 동작으로 바꿔도 될까요?')) {
          N('취소했어요. 로봇에 아무것도 굽지 않았어요.');
          return;
        }
        slotSkip = true; log('코드 칸 건너뜀: ' + (e && e.message || e)); const rr = await fetch('show-preview/robot_firmware.hex?' + Date.now()); if (!rr.ok) throw new Error('robot_firmware.hex 파일을 찾지 못했어요'); hex = await rr.text(); lastFwHash = fwHash(hex); if (usedCal) hex = link.constructor.patchCal(hex, usedCal.map(v => Math.max(0, Math.min(180, Math.round(+v)))));
        if (window.TeamNo) { try { hex = await window.TeamNo.patch(hex); log('팀 번호 ' + window.TeamNo.get() + ' 번으로 시작하게 넣음'); } catch (e2) { log('팀 번호 넣기 건너뜀: ' + (e2 && e2.message || e2)); } } }      // 코드 칸이 틀려 기본 프로그램으로 넣을 때도 우리 번호를 넣는다 — 0번으로 구워져 조종기와 끊겼다 (공통검토 #198)
      log('hex ' + (hex.length / 1024 / 1024).toFixed(2) + 'MB'); const t0 = performance.now();
      log('V2 부분만 추려 보냄: ' + link.constructor.v2Only(hex).length + '글자 (프로그램 v20261129b)'); flashing = true; await link.flash(hex, p => N(flashProgress(p)));
      if (slotsMode && lastSent?.E && document.body.dataset.mode === 'show')
        window.dispatchEvent(new CustomEvent('show:event', { detail: { type: 'showSent' } }));
      if (lastFwHash) { lsSet(fwKey(), lastFwHash); fwSt = 'new'; fwProbe = 'new'; }
      if (lastSent) { lsSet(SLSENT, lastSent); try { lsSet('robot_slot_dev', link.deviceId || ''); } catch (_) { } }      // 굽기가 끝났으면 «로봇에 넣은 코드» 로 바로 기록한다 (그 뒤 로봇 응답 확인이 늦거나 실패해도 비교가 맞게)
      N('다 넣었어요. 로봇이 켜지는 중… (' + ((performance.now() - t0) / 1000).toFixed(0) + '초 걸림)'); log('굽기 끝 ' + ((performance.now() - t0) / 1000).toFixed(1) + '초');
      /* 굽고 나면 USB 글자 통로(시리얼)가 멈춰 있어서, 로봇이 하트로 응답해도 컴퓨터가 못 받는다 (2026-11-29 실제 로봇) — 연결을 한 번 끊었다 같은 장치로 다시 이어 준다 */
      N('로봇이 켜질 때까지 기다리는 중…'); await sleep(2500);
      const reconnect = async () => { N('연결을 다시 이어 보는 중…'); try { await link.disconnect(); } catch (_) { } await sleep(900); link.autoMode = true; try { await link.connect(); } finally { link.autoMode = false; } log('굽고 난 뒤 다시 연결'); };      // 굽고 난 뒤에는 클릭이 없어 선택창을 못 띄운다 → 이미 허용한 기기로 다시 잇는다 (공통검토 #9)
      let hs = null;
      for (let i = 0; i < 8 && !(hs && hs.ok); i++) {
        try { if (i === 0 || i === 4) await reconnect(); } catch (e) { log('다시 연결 실패: ' + (e && e.message || e)); }
        N('로봇 응답을 기다리는 중… (' + (i + 1) + '/8)');
        let heard = false;
        hs = await Promise.race([link.handshake(() => { heard = true; }).catch(() => null), sleep(5000).then(() => heard ? sleep(13000) : 0).then(() => null)]);       // 글자를 못 보내 멈춰도 다음 시도로 넘어간다. 대답한 로봇은 준비(BOARD, 최대 15초)를 기다린다
        if (!(hs && hs.ok)) await sleep(1000);
      }
      if (hs && hs.ok) {
        info = hs.info; el('rbFlash').classList.remove('rbHot'); await ready(); if(info===hs.info) devTell('robot');      // 굽고 난 뒤에도 «프로그램이 없는 마이크로비트» 안내가 남아 «최신이에요» 와 엇갈렸다 (2026-12-05 진짜 로봇 시험)
        if (lastSent) { lsSet(SLSENT, lastSent); try { lsSet('robot_slot_dev', link.deviceId || ''); } catch (_) { } lastSent = null; slotCardRefresh(); }
        if (saveCal) {
          const want = flashCal.map(v => Math.max(0, Math.min(180, Math.round(+v)))), got = (hs.info.cal || []).map(Math.round), same = want.length === got.length && want.every((v, i) => v === got[i]);
          if(same && info===hs.info && flashName){
            devRemember(flashName); usedCal(flashName,combined()[flashName]);
          }
          N(same ? '✅ 로봇에 저장했어요! 전원을 껐다 켜도 이 기본 자세로 시작해요.' + (slotSkip ? ' (※ 저장해 둔 코드 칸에 고칠 곳이 있어 코드 칸은 빼고 넣었어요)' : '') : '⚠ 저장은 했는데 로봇이 알려 준 값이 달라요 (로봇: ' + got.join(' ') + '). 한 번 더 눌러 보세요.'); log('로봇이 알려 준 값: ' + got.join(' ')); }
        else if (slotsMode) { park(); N(document.body.dataset.mode === 'show' ? '✅ 공연 코드를 로봇에 넣었어요! 이제 «▶ 재생»을 누르면 돼요.' : '✅ 내 코드를 진짜 로봇에 넣었어요! 15초쯤 뒤부터 조종기로 움직일 수 있어요 (컴퓨터로 움직일 때는 저절로 이어져요).'); }      // 리셋 안내는 아래 💡 줄 하나로 (중복 정리)
        else N('✅ 로봇 프로그램이 들어갔어요.' + (slotSkip ? ' (※ 저장해 둔 코드 칸에 고칠 곳이 있어 코드 칸은 빼고 넣었어요)' : ''));
      }
      else { N('⚠ 프로그램을 넣었지만 로봇이 응답하지 않아요 — «끊기» → USB 다시 꽂기 → «연결» (로봇에 하트가 보이면 들어간 거예요)'); }
    } catch (e) { log('굽기 실패: ' + (e && e.message || e)); N('⚠ 로봇 프로그램을 넣지 못했어요 — 케이블을 다시 꽂고 다시 눌러요'); warn((slotsMode && /코드 칸/.test(String(e && e.message)) ? '<b>이 로봇 프로그램에는 «코드 칸» 이 아직 없어요.</b> 새로 만든 robot_firmware.hex 로 바꿔 넣어야 해요.<br>' : '') + '<b>로봇 프로그램을 넣지 못했어요</b> (잘못하신 게 아니에요)<br>MakeCode 탭을 닫고 케이블을 다시 꽂은 뒤 «연결» → «로봇 프로그램 넣기»<details><summary>그래도 안 되면</summary>' + USB_RESET + '<small>' + String(e && e.message || e).replace(/</g, '&lt;') + '</small></details>'); }
    finally { busy = false; lockFlash(false); lvl.hold = false; pop.end(); if (!flashing && resumeHeartbeat && link?.ready && info) startHb(); el('rbFlash').disabled = false; if (el('calSaveRobot')) el('calSaveRobot').disabled = !(link && link.ready && info); if (el('slotSend')) el('slotSend').disabled = false; }
  }

  /* ---------- 코드 칸 (1~8 · A~G) ----------
     내가 짠 코드를 «칸» 에 저장해 두고(💾 이 컴퓨터) «전송» 로 로봇 프로그램 속 그 칸에 구워 넣는다. 칸이 비어 있으면 로봇은 원래 동작을 한다.
     글자 규칙은 로봇펌웨어/main.ts [코드 칸] 과 같다 — W속도:서보=변화량,…  P쉬기  H복귀  C r,g,b  D속도  L횟수 … E */
  const SLOT_KEYS = '12345678ABCDEFG', SLK = 'robot_slot_code', SLOT_LEN = { E: 20000 }, slotMax = k => (SLOT_LEN[k] || 600) - 5;      // 칸 글자 자리: 기본 600자, E(1곡 모드 · 약 3분 반)는 4000자
  const SLOT_NAME = { 1: '앞으로 걷기', 2: '뒤로 걷기', 3: '왼쪽으로 걷기', 4: '오른쪽으로 걷기', 5: '빈 칸 · A + ↖ 기울이기', 6: '빈 칸 · A + ↗ 기울이기', 7: '빈 칸 · A + ↙ 기울이기', 8: '빈 칸 · A + ↘ 기울이기', A: '옆으로 비켜가기', B: '장애물 넘어가기', C: '낮은 터널 통과하기', D: '높은 곳 잔해물 치우기', E: '창작 · 1곡 모드', F: '일어나 만세', G: '속도 조절 (비우면)' };
  function slotCompile(code) {
    const delay=Number($('#pDelay')?.value)||25;
    const errors=typeof lintErrors==='function'?lintErrors(code,delay):[];
    if(!hasInputCommands(code))return {...compileSlotBody(code,delay),errors};
    const {start,handlers}=splitMotionInputs(code);
    const result=compileSlotBody(start,delay);
    const handlerDelay=parseMotionBody(start,delay).endDelay;
    for(const h of handlers){
      const body=compileSlotBody(h.code,handlerDelay);
      result.text=[result.text,'V'+inputToken(h),body.text].filter(Boolean).join(';');
      result.un.push(...body.un);
      result.notes.push(...body.notes);
      result.round||=body.round;
    }
    return {...result,errors};
  }
  const inputToken=s=>s.input==='logo'?'L':'S'+s.thr;
  function compileSlotBody(code,delay) {
    const out = [], un = [], notes = [], displayWaits = new Set(); let depth = 0, skip = 0, round = false, inactive = false; let D = new Array(12).fill(0), pend = false; const lst = [];      /* D: 지금까지 쌓인 각도 변화(미리보기와 같은 계산) · pend: «WorkLst = […]» 뒤 첫 Work */
    const R = v => { if (Math.abs(v - Math.round(v)) > 0.001) round = true; return Math.round(v); };
    lowerDuring(noBlockCmt(code),delay).forEach(({line:raw,ln,display:resolved}) => {      // 블록 주석 /* */ 안의 Work 가 로봇으로 나갔다 — 줄 번호는 그대로 두고 지운다 (공통검토 #91)
      if(resolved&&!skip){
        if(resolved.t==='led')out.push('C'+resolved.c.join(','));
        else if(resolved.t==='neoanim')out.push('N'+NeoPalette.packet(resolved.animation).join(','));
        else out.push((resolved.loopMs?'R':'M')+StudioMatrix.packet(resolved).join(','));
        return;
      }
      const l = raw.replace(/\/\/.*$/, '').trim(); if (!l) return;
      const light=NeoPalette.command(l);
      if(light){out.push(NeoPalette.packetLight(light));return;}
      let m = l.match(/^for\s*\(\s*(?:let|var|const)?\s*\w+\s*=\s*(\d+)\s*;\s*\w+\s*(<=|<)\s*(\d+)\s*;\s*\w+\s*(?:\+\+|\+=\s*1)\s*\)\s*\{$/);
      if (m) { const n = Number(m[3]) - Number(m[1]) + (m[2] === '<=' ? 1 : 0); if (skip || n < 1) { if (!skip) inactive = true; skip++; return; } out.push('L' + n); depth++; lst.push({ n, D0: D.slice(), homes: false }); return; }
      if (l === '}') { if (skip) { skip--; return; } if (depth > 0) { out.push('E'); depth--; const f = lst.pop(); if (f.homes) { if (lst.length) lst.at(-1).homes = true; } else for (let k = 0; k < 12; k++) D[k] = f.D0[k] + f.n * (D[k] - f.D0[k]); } return; }
      if (skip) return;
      const input=readMotionInput(l);
      if(input?.type==='wait'&&!Number.isNaN(input.thr)){out.push('U'+inputToken(input));return;}
      const neo=NeoPalette.read(l), display=neo||StudioMatrix.read(l);
      if(display){
        const api=neo?NeoPalette:StudioMatrix;
        out.push((neo?'N':'M')+api.packet(display).join(','));
        if(display.wait){
          displayWaits.add(out.length);
          out.push('P'+api.duration(display));
        }
        return;
      }
      m = l.match(/^(?:await\s+)?Work\s*\(([^)]*)\)/);
      if (m) { const a = m[1].split(',').map(x => { const q = x.trim(); return q === '' ? NaN : Number(q); }); if (a.length >= 12 && a.slice(0, 12).every(isFinite)) { const sp = a[12] !== undefined && isFinite(a[12]) ? Math.max(1, Math.floor(a[12] + 1e-9)) : 10, pr = [];
          let d12 = a.slice(0, 12);
          if (pend) { pend = false; if (depth === 0) d12 = d12.map((v, i) => v - D[i]); else notes.push({ ln: ln + 1, msg: '반복문 안에서는 «WorkLst» 뒤의 자세를 로봇에서 맞추지 못해요' }); }      /* 로봇 코드 칸에는 «WorkLst 되돌리기» 가 없어서, 미리보기처럼 다음 Work 의 변화량에서 쌓인 값을 미리 빼 둔다 → 끝 자세가 같다 */
          for (let k = 0; k < 12; k++) D[k] += d12[k];
          d12.forEach((v, i) => { const q = R(v); if (q) pr.push((i + 1) + '=' + q); }); out.push('W' + sp + ':' + pr.join(',')); } else un.push(ln + 1); return; }
      if (/^WorkLst\s*=\s*\[/.test(l)) { if (depth === 0) pend = true; else { un.push(ln + 1); notes.push({ ln: ln + 1, msg: '반복문 안의 «WorkLst» 는 로봇에서 처리하지 못해요' }); } return; }
      m = l.match(/(?:basic\.)?pause\s*\(\s*(\d+(?:\.\d+)?|\.\d+)\s*\)/); if (m) { out.push('P' + R(+m[1])); return; }      // 1.2.3 은 숫자가 아니다 — 로봇에 PNaN 이 갔다 (공통검토 #92)
      m = l.match(/strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)\s*\)/); if (m) { out.push('C' + m[1] + ',' + m[2] + ',' + m[3]); return; }
      m = l.match(/strip\.setBrightness\s*\(\s*(\d+)\s*\)/); if (m) { out.push('B' + Math.min(255, +m[1])); return; }      /* 불빛 밝기 — 로봇 코드 26121002 부터 (예전 로봇은 이 글자를 건너뛴다) */
      m = l.match(/^delay\s*=\s*(\d+)\s*;?$/); if (m) { out.push('D' + m[1]); return; }
      if (/복귀\s*\(/.test(l)) { out.push('H'); D.fill(0); if (lst.length) lst.at(-1).homes = true; pend = false; return; }
      un.push(ln + 1);
    });
    while (depth-- > 0) out.push('E');
    /* 코드 칸은 글자를 읽는 시간(단계마다 1~2ms)이 더 걸려서, 원본(컴파일된) 코드보다 곡이 길어진다 (4번 곡 432단계 → 약 +1초).
       그 시간만큼 «쉬기(P)» 를 미리 줄여 둔다 — 직전 쉬기 이후 지나온 단계들의 읽는 시간 합(단계 종류마다 다름: window.TOKEN_COST). 반복 안에서는 근사치다. */
    { const TC = window.TOKEN_COST || { W: 2.1, H: 2.1, P: 2.1, E: 2.1, L: 2.1, D: 2.1, C: 2.1 }, cost = k => (TC[k] != null ? TC[k] : 2.1), stk = [], sums = new Map();
      let acc = 0, i = 0, g = 0;      /* 로봇이 실제로 실행하는 순서(반복문을 도는 만큼)대로 따라가며, 쉬기마다 «직전 쉬기 이후 읽은 시간» 을 모은다. 같은 쉬기가 여러 번 실행되면 평균을 쓴다 */
      while (i < out.length && g++ < 200000) {
        const k = out[i].charAt(0);
        if(k==='U'){acc=0;i++;}
        else if (k === 'P') { acc += TC.P; const s = sums.get(i) || { a: 0, n: 0 }; s.a += acc; s.n++; sums.set(i, s); acc = 0; i++; }
        else if (k === 'L') { acc += TC.L; stk.push({ at: i + 1, left: Number(out[i].slice(1)) || 1 }); i++; }
        else if (k === 'E') { acc += TC.E; const top = stk[stk.length - 1]; if (top) { top.left--; if (top.left > 0) { i = top.at; continue; } stk.pop(); } i++; }
        else { acc += cost(k); i++; }
      }
      sums.forEach((s, idx) => { if(displayWaits.has(idx))return; const ms = Number(out[idx].slice(1)); out[idx] = 'P' + Math.max(0, Math.round(ms - s.a / s.n)); }); }
    const iD = out.findIndex(x => x.charAt(0) === 'D'), iW = out.findIndex(x => x.charAt(0) === 'W' || x === 'H'); if (iW >= 0 && (iD < 0 || iD > iW)) {      /* 중간에만 delay 가 있어도 맨 앞 속도를 붙인다 (공통검토 #97) */ out.unshift('D' + delay); }      // 코드에 delay 줄이 없으면 시뮬과 같은 delay 로 (로봇 기본값 20ms 와 어긋나지 않게)
    return { text: out.join(';'), un, round, inactive, notes };
  }
  const SLSENT = 'robot_slot_sent'; let lastSent = null, slotCardRefresh = () => { };      // SLSENT: 마지막으로 로봇에 구워 넣은 칸 글자
  let slotRefreshExt = () => { };      // 🎭 공연 탭이 칸을 바꾼 뒤 목록·카드를 다시 그리게
  const slotSaved = () => lsGet(SLK, {});
  function slotPut(k, code) { const all = slotSaved(); if (code && String(code).trim()) all[k] = code; else delete all[k]; lsSet(SLK, all); slotRefreshExt(); }
  function slotInfo(k, code) { const t = slotCompile(code || ''); return { ...slotSum(t.text), text:t.text, errors:t.errors, max: slotMax(k), un: t.un }; }
  function slotAllCompiled(all = slotSaved()) {      // 저장해 둔 칸을 모두 글자로 — 너무 길면 오류
    const res = {};
    SLOT_KEYS.split('').forEach(k => { const c = all[k]; if (!c || !c.trim()) return; const t = slotCompile(c); if (t.errors && t.errors.length) throw new Error('코드 칸 ' + k + ' 에 고칠 곳이 있어요 (' + t.errors[0].ln + '번째 줄: ' + t.errors[0].msg + ') — 고친 뒤에 다시 넣어 주세요'); if (!t.text && !t.inactive) return; if (t.text.length > slotMax(k)) throw new Error('코드 칸 ' + k + ' 가 너무 길어요 (' + t.text.length + '/' + slotMax(k) + '글자)'); res[k] = t.text || 'P0'; });
    return res;
  }
  /* ---------- hex 안의 원본 코드(MakeCode 가 열었을 때 보이는 코드)도 내 코드로 바꾸기 ----------
     «전송» 하면 로봇에는 짧은 글자로 들어가지만, MakeCode 로 이 hex 를 열면 칸 함수 안에 학생이 쓴 Work 코드가 그대로 보이고,
     거기서 다시 컴파일해도 똑같이 움직인다(칸 글자는 비어 있고 함수 몸통에 코드가 있는 모양). */
  const SLOT_FN = { 1: '앞으로', 2: '뒤로', 3: '왼쪽으로', 4: '오른쪽으로', 5: '칸5동작', 6: '칸6동작', 7: '칸7동작', 8: '칸8동작', A: '기능A동작', B: '기능B동작', C: '기능C동작', D: '기능D동작', E: '기능E동작', F: '기능F동작' };
  function tsBlockEnd(ts, i) {      // ts[i] 가 '{' — 짝이 맞는 '}' 자리 (주석·글자 안의 괄호는 건너뛴다)
    let d = 0;
    for (; i < ts.length; i++) {
      const c = ts[i], n = ts[i + 1];
      if (c === '/' && n === '/') { i = ts.indexOf('\n', i); if (i < 0) return -1; continue; }
      if (c === '/' && n === '*') { i = ts.indexOf('*/', i + 2); if (i < 0) return -1; i++; continue; }
      if (c === '"' || c === "'" || c === '`') { for (i++; i < ts.length && ts[i] !== c; i++) if (ts[i] === '\\') i++; continue; }
      if (c === '{') d++; else if (c === '}') { d--; if (d === 0) return i; }
    }
    return -1;
  }
  function codeToTs(code,loopMatrix=false) {      // 로봇 스튜디오 코드 → MakeCode 가 컴파일하는 모양 (pause( → basic.pause( , await 빼기)
    const delay=Number($('#pDelay')?.value)||25;
    const L = lowerDuring(code,delay).flatMap(({line,display,indent:resolvedIndent})=>{
      if(display){
        if(display.t==='led')return resolvedIndent+'strip.showColor(neopixel.rgb('+display.c.join(', ')+'))';
        if(display.t==='neoanim')return resolvedIndent+'neoStart('+NeoPalette.packet(display.animation).join(', ')+')';
        const [interval,...frames]=StudioMatrix.packet({...display,loopMs:0});
        const loop=display.loopMs?', '+StudioMatrix.packet(display)[0]:loopMatrix?', 0':'';
        return resolvedIndent+'matrixStart('+interval+', ['+frames.join(', ')+']'+loop+')';
      }
      const command=line.replace(/\/\/.*$/,'').trim(), neo=NeoPalette.read(command);
      const light=NeoPalette.command(command);
      if(light){
        const cmd=light.mask?'strip.configure('+light.mask+')':light.t==='led'?'strip.showColor(neopixel.rgb('+light.c.join(', ')+'), false, '+light.target+')':'불빛밝기('+light.v+', '+light.target+')';
        return line.match(/^\s*/)[0]+cmd;
      }
      if(neo){
        const indent=/^\s*/.exec(line)[0];
        const output=[indent+'neoStart('+NeoPalette.packet(neo).join(', ')+')'];
        if(neo.wait)output.push(indent+'basic.pause('+NeoPalette.duration(neo)+')');
        return output;
      }
      const s=StudioMatrix.read(command);
      if(!s)return line.replace(/\s+$/, '').replace(/^(\s*)await\s+/, '$1').replace(/^(\s*)pause\s*\(/, '$1basic.pause(');
      const indent=/^\s*/.exec(line)[0], [interval,...frames]=StudioMatrix.packet(s);
      const output=[indent+'matrixStart('+interval+', ['+frames.join(', ')+']'+(loopMatrix?', 0':'')+')'];
      if(s.wait)output.push(indent+'basic.pause('+StudioMatrix.duration(s)+')');
      return output;
    });
    while (L.length && !L[0].trim()) L.shift(); while (L.length && !L[L.length - 1].trim()) L.pop();
    return L.map(l => (l.trim() ? '    ' + l : '')).join('\n');
  }
  function srcEdit(files, calUsed, sv = slotSaved()) {      // files['main.ts'] 를 고친다 (hex 안 원본)
    let ts = files['main.ts']; if (typeof ts !== 'string') return;
    Object.keys(SLOT_FN).forEach(k => {
      const code = sv[k]; if (code == null || !String(code).trim()) return;
      const m = new RegExp('function ' + SLOT_FN[k] + '\\(\\) \\{').exec(ts); if (!m) return;
      const open = m.index + m[0].length - 1, end = tsBlockEnd(ts, open); if (end < 0) return;
      const nl = ts.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
      const endDisplay = code.split('\n').some(line=>StudioMatrix.isCommand(line.trim())) ? '\n    matrixFinish(정지요청)' : '';
      const body = '\n    if (슬롯실행(' + SLOT_KEYS.indexOf(k) + ')) { return } /* 코드 칸 ' + k + ' 에 전송한 코드가 있으면 그것을 실행 */\n    // ▼ 로봇 스튜디오에서 만든 내 코드 (칸 ' + k + ')\n' + codeToTs(code,/function\s+matrixStart\s*\([^)]*\bloopMs\b/.test(ts)) + endDisplay + '\n';
      ts = ts.slice(0, open + 1) + body.replace(/\n/g, nl) + ts.slice(end);
    });
    ts = srcCal(ts, calUsed);
    files['main.ts'] = ts;
  }
  function srcCal(ts, calUsed) {      // hex 안 원본(main.ts)의 «보정문자» 줄만 바꾼다 — 보정 탭 «hex 파일로 저장» 도 같이 쓴다 (공통검토 #173)
    if (!calUsed || calUsed.length !== 12) return ts;
    const txt = calUsed.map(v => String(Math.max(0, Math.min(999, Math.round(+v)))).padStart(3, '0')).join(' ');
    return ts.replace(/let 보정문자 = "[^"]*"/, 'let 보정문자 = "' + txt + '"').replace(/let 미세보정문자 = "[^"]*"/, 'let 미세보정문자 = "+00 +00 +00 +00 +00 +00 +00 +00 +00 +00 +00 +00"');
  }
  /* 지금 상태(보정 값 + 저장해 둔 칸)를 반영한 hex 글자를 만든다 — 굽기와 내려받기가 같이 쓴다 */
  /* ---------- 로봇 프로그램이 «최신» 인지 ----------
     이 컴퓨터에서 로봇에 마지막으로 구워 넣은 robot_firmware.hex 의 지문(해시)을 로봇 장치마다 기억해 두고, 지금 폴더의 robot_firmware.hex 와 견준다.
     (다른 컴퓨터·MakeCode 로 넣었으면 «알 수 없음» — 한 번 «🤖 로봇에 넣기» 를 하면 최신이 된다) */
  const fwHash = t => { let h = 2166136261 >>> 0; for (let i = 0; i < t.length; i += 7) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return t.length + ':' + h.toString(16); };
  let fwNow = null, fwSt = 'unknown', lastFwHash = null, fwProbe = null;
  const fwKey = () => 'robot_fw_' + ((link && link.deviceId) || 'x');
  async function fwCheck() {
    try { const r0 = await fetch('show-preview/robot_firmware.hex?' + Date.now()); if (!r0.ok) return; const tx = await r0.text(); fwLatest = hexCodeDate(tx); fwNow = fwHash(tx); const mine = lsGet(fwKey(), null); fwSt = !mine ? 'unknown' : mine === fwNow ? 'new' : 'old'; } catch (e) { return; }
    if (fwProbe === 'old') fwSt = 'old'; else if (fwProbe === 'new' && fwSt === 'unknown') fwSt = 'new';      // 이 컴퓨터에 기록이 없어도 로봇에게 직접 물어본 답을 쓴다
    fwPaint();
  }
  /* 로봇 프로그램이 최신인지는 «코드 날짜» 로 가린다 — 로봇은 인사(HI)에 날짜(예 26120201)를 실어 보내고,
     웹은 robot_firmware.hex 안의 «CODEDATE=26120201» 을 읽어 비교한다. 날짜는 main.ts 맨 위 한 곳에서만 바꾼다.
     (날짜 표시가 없는 예전 hex·로봇은 1·2 같은 작은 숫자를 보낸다) */
  let fwLatest = null;
  function hexCodeDate(text) {
    let s = ''; text.split(/\r?\n/).forEach(x => { const t = x.substr(7, 2); if (t !== '00' && t !== '0D') return; const n = parseInt(x.substr(1, 2), 16); for (let k = 0; k < n; k++) s += String.fromCharCode(parseInt(x.substr(9 + 2 * k, 2), 16)); });
    const m = s.match(/CODEDATE=(\d{8})/); return m ? +m[1] : 2;
  }
  const fwUpdateHint='이 기능을 쓰려면 🎚 보정 탭에서 «🤖 로봇에 굽기»를 눌러요. 새 프로그램이 지금 보정값과 함께 들어가요.';      // 버전 번호 대신 다음에 할 일을 알려 준다
  const INPUT_FW=26121009;
  const slotNeedsInput=text=>/(?:^|;)[UV][LS]/.test(text);
  const BRIGHT_FW = 26121002;      /* 불빛 밝기 명령(B)을 아는 로봇 코드 날짜 */
  const supportsMatrix = () => Number(info?.ver)>=StudioMatrix.firmwareVersion;
  const slotNeedsDuringFirmware=text=>text.split(';').some(token=>/^R\d/.test(token)||
    /^N\d+(?:,\d+){5}$/.test(token)&&Number(token.split(',')[4])>60000);
  const duringSlotWarning=code=>!hasDuringCommands(code)||Number(info?.ver)>=NeoPalette.duringFirmwareVersion?'':
    slotNeedsDuringFirmware(slotCompile(code).text)?fwUpdateHint:'';
  const fmtVer = v => { if (MOCK && +v >= 99999999) return '연습 모드 가짜 로봇 — 진짜 마이크로비트가 아니에요'; /* 2099-99-99 로 보여 진짜 로봇처럼 헷갈렸다 */ return verShort(v) || 'v' + v; };
  function fwProbeRun() {
    if (!info || fwLatest == null) return; fwProbe = info.ver >= fwLatest ? 'new' : 'old';
    log('로봇 코드 ' + fmtVer(info.ver) + (fwProbe === 'new' ? ' (최신)' : ' (예전 — 최신은 ' + fmtVer(fwLatest) + ')'));
    fwSt = fwProbe; fwPaint();
  }
  function fwPaint() {
    const e = el('rbFw'); if (e) { e.textContent = !(link?.ready && info && !checking) ? '' : fwSt === 'new' ? '✅ 로봇 프로그램: 최신이에요' : fwSt === 'old' ? '⚠ 로봇 프로그램이 예전 버전이에요 — «🤖 로봇에 굽기»를 누르면 지금 보정값과 함께 새 버전이 들어가요' : '로봇 프로그램: 최신인지 알 수 없어요 — «🤖 로봇에 굽기»를 한 번 누르면 최신이 돼요'; e.style.color = fwSt === 'old' ? '#ffcf6a' : fwSt === 'new' ? '#7CFC9a' : '#9aa6c4'; }
  }
  async function buildHex(calUsed, saved = slotSaved()) {
    const r = await fetch('show-preview/robot_firmware.hex?' + Date.now()); if (!r.ok) throw new Error('robot_firmware.hex 파일을 찾지 못했어요');
    let hex = await r.text(); lastFwHash = fwHash(hex); const LK = link ? link.constructor : (await import(RL_URL)).RobotLink;
    if (calUsed) hex = LK.patchCal(hex, calUsed.map(v => Math.max(0, Math.min(180, Math.round(+v)))));
    const sl = slotAllCompiled(saved);
    if(Object.values(sl).some(slotNeedsInput)&&hexCodeDate(hex)<INPUT_FW)throw new Error(fwUpdateHint);
    if(Object.values(sl).some(t=>/(?:^|;)(?:J\d+|B\d+,\d+|C\d+,\d+,\d+,\d+)(?:;|$)/.test(t))&&hexCodeDate(hex)<26121503)throw new Error(fwUpdateHint);
    if(Object.values(sl).some(slotNeedsDuringFirmware)&&hexCodeDate(hex)<NeoPalette.duringFirmwareVersion)throw new Error(fwUpdateHint);
    if(Object.values(sl).some(slot=>/(?:^|;)M\d/.test(slot))&&hexCodeDate(hex)<StudioMatrix.firmwareVersion){
      throw new Error('5×5 표정·LED용 로봇 프로그램을 불러오지 못했어요. 페이지를 새로고침해 주세요.');
    }
    if(Object.values(sl).some(slot=>/(?:^|;)N[789],/.test(slot))&&hexCodeDate(hex)<26121008){
      throw new Error(fwUpdateHint);
    }
    if(Object.values(sl).some(slot=>/(?:^|;)N6,/.test(slot))&&hexCodeDate(hex)<NeoPalette.glowFirmwareVersion){
      throw new Error(fwUpdateHint);
    }
    if(Object.values(sl).some(slot=>/(?:^|;)N\d+(?:,\d+){5}(?:;|$)/.test(slot))&&hexCodeDate(hex)<NeoPalette.timingFirmwareVersion){
      throw new Error(fwUpdateHint);
    }
    if(Object.values(sl).some(slot=>/(?:^|;)N\d/.test(slot))&&hexCodeDate(hex)<NeoPalette.firmwareVersion){
      throw new Error(fwUpdateHint);
    }
    hex = LK.patchSlots(hex, sl, SLOT_LEN);
    try { const p = await LK.patchSource(hex, f => srcEdit(f, calUsed, saved)); if (p) hex = p; } catch (e) { log('원본 코드 반영 건너뜀: ' + (e && e.message || e)); }
    if (window.TeamNo) { try { hex = await window.TeamNo.patch(hex); log('팀 번호 ' + window.TeamNo.get() + ' 번으로 시작하게 넣음'); } catch (e) { log('팀 번호 넣기 건너뜀: ' + (e && e.message || e)); } }
    return { hex, sl };
  }
  function slotStartingDelay(code) {
    const first = code.replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g, x => x[1] === '/' ? x : x.replace(/[^\n]/g, ' ')).split('\n').map(x => x.replace(/\/\/.*$/, '').trim()).find(x => x);
    return /^delay\s*=\s*\d+\s*;?$/.test(first || '') ? 0 : Number($('#pDelay')?.value) || 25;
  }
  const withSlotDelay = (code, delay) => delay ? 'delay = ' + delay + '\n' + code : code;
  const slotSame = (sv, txt) => sv === txt || sv != null && sv === withSlotDelay(txt, slotStartingDelay(txt));      // 칸에는 맨 위에 속도 줄을 붙여 담는다
  const slotOpen = code => { const m = /^delay = (\d+)\n/.exec(code); return m && +m[1] === (Number($('#pDelay')?.value) || 25) ? code.slice(m[0].length) : code; };      // 지금 속도와 같으면 그 줄은 빼고 보여 준다
  function slotInit() {
    const sel = el('slotSel'), ta = $('#pText'); if (!sel || !ta) return;
    let cur = '';
    const say = t => { const m = el('slotMsg'); if (m) m.textContent = t; };
    const optLabel = k => k === 'G' ? 'G 코드 짜기 불가 (속도 조절)' : k + ' · ' + SLOT_NAME[k] + (slotSaved()[k] ? ' ●' : '');
    let refreshOpts = () => { SLOT_KEYS.split('').forEach(k => { const o = sel.querySelector('option[value="' + k + '"]'); if (o) o.textContent = optLabel(k); }); };
    const sync = () => { const has = !!cur; ['slotSave', 'slotLoad', 'slotDef'].forEach(i => { if (el(i)) el(i).disabled = !has; }); if (el('slotSend')) el('slotSend').disabled = !!busy; };      // 연결 안 됐을 때도 눌려야 «연결하러 갈까요?» 가 뜬다
    const info2 = () => {
      if (!cur) { say(''); return; }
      const t = slotCompile(ta.value), n = t.text.length, sv = slotSaved()[cur]; let s = '칸 ' + cur + ' · 입력창 코드는 진짜 로봇에 ' + n + ' / ' + slotMax(cur) + '글자' + (n > slotMax(cur) ? '  ⚠ 너무 길어요 — 반복문(for)을 써서 줄여 보세요' : '') + (slotSame(sv, ta.value) ? '  · 저장돼 있어요' : sv != null ? '  · (저장된 것과 달라요)' : '');
      if (t.un.length) s += '  · 로봇이 모르는 줄(건너뜀): ' + t.un.slice(0, 4).join(', ') + '번'; if (t.round) s += '  · 소수는 반올림돼요';
      if(slotNeedsInput(t.text)&&info&&Number(info.ver)<INPUT_FW)s+=' · ⚠ '+fwUpdateHint;
      say(s);
    };
    sel.onchange = () => { cur = sel.value; sync(); info2(); };
    ta.addEventListener('input', () => { clearTimeout(slotInit.t); slotInit.t = setTimeout(info2, 300); });
    const save = () => {
      if (!cur) { tst('먼저 칸(1~8·A~F)을 골라 주세요'); return false; }
      if (!ta.value.trim()) { tst('입력창이 비어 있어요 — 코드를 먼저 만들어 주세요'); return false; }
      const addDl = slotStartingDelay(ta.value), code = withSlotDelay(ta.value, addDl);
      const t = slotCompile(code); if (t.errors && t.errors.length) { const x = t.errors[0]; say('⚠ 고칠 곳이 있어서 칸에 담을 수 없어요 — ' + x.ln + '번째 줄: ' + x.msg + (x.fix ? ' → ' + x.fix : '') + (t.errors.length > 1 ? ' (외 ' + (t.errors.length - 1) + '곳)' : '')); return false; }
      if (t.text.length > slotMax(cur)) { say('⚠ 너무 길어서 저장할 수 없어요 (' + t.text.length + '/' + slotMax(cur) + '글자) — 반복문(for)을 써서 줄여 보세요'); return false; }
      const all = slotSaved(); all[cur] = code;
      if (!lsSet(SLK, all)) { tst('이 브라우저에서는 저장할 수 없어요 (시크릿 창이면 일반 창에서 열어 주세요)'); return false; }
      refreshOpts(); say('💾 칸 ' + cur + ' 에 저장했어요 (' + t.text.length + '/' + slotMax(cur) + '글자)' + (addDl ? ' · 지금 속도(delay ' + addDl + ')도 같이 담았어요' : '') + '. «로봇에 넣기»로 저장한 모든 칸을 진짜 로봇에 보내요.'); tst('칸 ' + cur + ' 저장했어요'); return true;
    };
    el('slotSave').onclick = save;
    el('slotLoad').onclick = () => {
      if (!cur) return; const sv = slotSaved()[cur], code = sv != null ? sv : (SLOTEX[cur] || '');
      if (ta.value.trim() && !slotSame(code, ta.value) && !confirm('입력창의 코드가 칸 ' + cur + ' 의 ' + (sv != null ? '저장한' : '기본 동작') + ' 코드로 바뀌어요.\n계속할까요?')) return;
      ta.value = slotOpen(code); ta.dispatchEvent(new Event('input')); ta.scrollTop = 0; tst('칸 ' + cur + ' 의 ' + (sv != null ? '저장한' : '기본 동작') + ' 코드를 입력창에 불러왔어요');
    };
    el('slotDef').onclick = () => {
      if (!cur) return; const all = slotSaved(); delete all[cur]; lsSet(SLK, all); refreshOpts(); info2();
      say('칸 ' + cur + ' 의 저장을 지웠어요(입력창은 그대로). 진짜 로봇에도 기본 동작으로 되돌리려면 «🤖 로봇에 넣기» 를 누르세요.');
    };
    el('slotSend').onclick = async () => {
      if (!(link && link.ready && info)) {
        if (confirm('로봇이 연결(페어링)되어 있지 않아요.\n\n맨 위 «연결» 단추로 이동할까요?')) {
          if (typeof setMode === 'function') setMode('robot', true);
          const b = el('cnBtn') || el('rbConnect'); if (b) { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); b.classList.add('rbHot'); setTimeout(() => b.classList.remove('rbHot'), 6000); }
        }
        return;
      }
      if (moving()) { say('⚠ ' + movingWhy()); return; }
      try { const sl = slotAllCompiled(), ks = Object.keys(sl); if (!ks.length && !confirm('저장해 둔 코드 칸이 하나도 없어요.\n로봇의 모든 칸을 기본 동작으로 되돌립니다. 계속할까요?')) return; }
      catch (e) { say('⚠ ' + e.message); return; }
      await flashClick('slots');
    };
    /* 바꾼 코드 카드 — 3D 화면 오른쪽에 «내가 바꾼 칸» 목록. 누르면 그 칸으로 가서 코드를 입력창에 불러온다 */
    const main = document.getElementById('main'), card = document.createElement('div'); card.id = 'slotCard'; card.hidden = true;
    if (main) main.appendChild(card);
    const go = k => {
      if (!document.body.dataset.mode || !/^(code|robot)$/.test(document.body.dataset.mode)) { if (typeof setMode === 'function') setMode('code', true); }
      const det = el('slotDet'); if (det) det.open = true; const pc = el('pcode'); if (pc) pc.open = true;
      sel.value = k; sel.dispatchEvent(new Event('change'));
      const sv = slotSaved()[k]; if (sv != null && !slotSame(sv, ta.value) && (!ta.value.trim() || confirm('입력창의 코드가 칸 ' + k + ' 에 저장한 코드로 바뀌어요.\n계속할까요?'))) { ta.value = slotOpen(sv); ta.dispatchEvent(new Event('input')); ta.scrollTop = 0; }
      (det || ta).scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    slotCardRefresh = () => {
      const sv = slotSaved(), sent = lsGet(SLSENT, {}), rows = [];
      SLOT_KEYS.split('').forEach(k => {
        const has = sv[k] != null && String(sv[k]).trim(), t = has ? slotCompile(sv[k]).text : '', inRobot = sent[k] != null;
        if (!has && !inRobot) return;
        const st = has ? (inRobot && sent[k] === t ? ['ok', '✓ 진짜 로봇에 들어감'] : ['wait', '● 진짜 로봇에 넣어야 해요']) : ['wait', '↺ «로봇에 넣기»를 누르면 기본 동작으로 돌아가요'];
        rows.push('<button type="button" class="scRow ' + st[0] + '" data-k="' + k + '" title="누르면 칸 ' + k + ' 로 가서 코드를 불러와요"><b>' + k + '</b><span>' + SLOT_NAME[k] + '<small>' + st[1] + '</small></span></button>');
      });
      card.hidden = !rows.length; if (!rows.length) return;
      const wait = card.querySelectorAll ? rows.filter(x => /class="scRow wait"/.test(x)).length : 0;
      card.innerHTML = '<div class="scHead" title="끌어서 옮기고, 눌러서 접고, 두 번 누르면 제자리로">📝 내가 바꾼 코드 <small>' + rows.length + '개' + (wait ? ' · 진짜 로봇에 넣을 변경 ' + wait + '개' : ' · 모두 진짜 로봇에 있어요') + '</small></div>' + rows.join('');
    };
    card.addEventListener('click', e => { const b = e.target.closest('.scRow'); if (b) go(b.dataset.k); });
    /* 카드를 끌어서 옮기고(시간표를 가릴 때), 제목을 누르면 접는다. 두 번 누르면 제자리로 */
    const POSK = 'robot_slot_card_pos', MINK = 'robot_slot_card_min'; let dragC = null;
    try { const p = lsGet(POSK, null); if (p) { card.style.left = p.x + 'px'; card.style.top = p.y + 'px'; card.style.right = 'auto'; card.style.bottom = 'auto'; } if (lsGet(MINK, false)) card.classList.add('min'); } catch (_) { }
    card.addEventListener('pointerdown', e => { const h = e.target.closest('.scHead'); if (!h) return; const r = card.getBoundingClientRect(); dragC = { dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moved: false }; try { card.setPointerCapture(e.pointerId); } catch (_) { } });
    card.addEventListener('pointermove', e => {
      if (!dragC) return; if (!dragC.moved && Math.hypot(e.clientX - dragC.x0, e.clientY - dragC.y0) < 4) return; dragC.moved = true;
      const m = card.parentElement.getBoundingClientRect(); let x = e.clientX - dragC.dx - m.left, y = e.clientY - dragC.dy - m.top;
      x = Math.max(0, Math.min(m.width - card.offsetWidth, x)); y = Math.max(0, Math.min(m.height - 34, y)); card.style.left = x + 'px'; card.style.top = y + 'px'; card.style.right = 'auto'; card.style.bottom = 'auto';
    });
    card.addEventListener('pointerup', () => { if (!dragC) return; const moved = dragC.moved; dragC = null; if (moved) lsSet(POSK, { x: parseFloat(card.style.left), y: parseFloat(card.style.top) }); else { card.classList.toggle('min'); lsSet(MINK, card.classList.contains('min')); } });
    card.addEventListener('dblclick', e => { if (!e.target.closest('.scHead')) return; card.style.left = card.style.top = ''; card.style.right = ''; card.style.bottom = ''; try { WorkStorage.removeItem(POSK); } catch (_) { } card.classList.remove('min'); lsSet(MINK, false); });
    const _ro = refreshOpts; refreshOpts = () => { _ro(); slotCardRefresh(); };
    async function downloadSlots(saved) {
      if (link?.ready && info && !busy && !active) await settleCal();
      const calibration = info && Array.isArray(info.cal) && info.cal.length === 12 ? info.cal : cal;
      const { hex } = await buildHex(calibration, saved);
      const a = document.createElement('a');
      const url = URL.createObjectURL(new Blob([hex], { type: 'application/octet-stream' }));
      a.href = url; a.download = '로봇_내코드.hex';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    const currentHex = el('slotHexCurrent'), hexStatus = el('slotHexStatus');
    if (currentHex) currentHex.onclick = async () => {
      if (!cur) {
        hexStatus.textContent = '파일에 넣을 로봇 동작 칸을 먼저 골라 주세요.';
        sel.focus();
        return;
      }
      const slot = cur, code = ta.value;
      if (!code.trim()) { hexStatus.textContent = '입력창에 동작 코드를 먼저 써 주세요.'; return; }
      const parsed = slotCompile(code);
      if (parsed.errors.length) {
        const error = parsed.errors[0];
        hexStatus.textContent = error.ln + '번째 줄을 먼저 고쳐 주세요. ' + error.msg;
        return;
      }
      const rows = code.split('\n');
      const unsupported = parsed.un.filter(n => !/^(?:(?:const|let|var)\s+)?strip\s*=\s*neopixel\.create\s*\([^)]*\)\s*;?\s*(?:\/\/.*)?$/.test(rows[n - 1].trim()));
      if (unsupported.length || (!parsed.text && !parsed.inactive)) {
        hexStatus.textContent = unsupported.length
          ? '로봇 파일에 넣을 수 없는 명령이 있어요. ' + unsupported.slice(0, 4).join(', ') + '번째 줄을 확인해 주세요.'
          : '동작·쉬기·불빛 같은 실행할 블록을 먼저 넣어 주세요.';
        return;
      }
      const startDelay = /(?:^|;)(?:W|H)/.test(parsed.text) ? slotStartingDelay(code) : 0;
      const prepared = withSlotDelay(code, startDelay);
      const finalText = slotCompile(prepared).text;
      if (finalText.length > slotMax(slot)) {
        hexStatus.textContent = '⚠ 코드가 너무 길어서 ' + slot + ' 칸에 담을 수 없어요 (' + finalText.length + '/' + slotMax(slot) + '글자). 반복문(for)으로 줄여 보세요.';
        return;
      }
      const otherValid = Object.fromEntries(Object.entries(slotSaved()).filter(([k, v]) => {   // 다른 칸의 깨진 코드가 지금 받기를 막지 않게
        if (k === slot || !v || !v.trim()) return false;
        const t = slotCompile(v);
        return !(t.errors && t.errors.length) && t.text.length <= slotMax(k);
      }));
      const saved = { ...otherValid, [slot]: prepared };
      currentHex.disabled = true;
      hexStatus.textContent = slot + ' 칸에 지금 코드를 담은 파일을 만들고 있어요…';
      try {
        await downloadSlots(saved);
        hexStatus.textContent = '✅ ' + slot + ' 칸에 지금 코드를 담은 «로봇_내코드.hex» 다운로드를 시작했어요.';
      } catch (error) {
        hexStatus.textContent = '⚠ .hex 파일을 만들지 못했어요. ' + (error?.message || error);
      } finally { currentHex.disabled = false; }
    };
    if (el('slotHex')) el('slotHex').onclick = async () => {
      try {
        say('hex 를 만드는 중… (몇 초 걸려요)');
        await downloadSlots(slotSaved());
        say('📥 «로봇_내코드.hex» 를 저장했어요 — MakeCode 에서 «가져오기» 로 열면 내 코드가 보여요');
      } catch (e) { say('⚠ hex 를 만들지 못했어요: ' + (e && e.message || e)); }
    };
    slotRefreshExt = () => { refreshOpts(); info2(); };
    refreshOpts(); sync(); info2(); setInterval(sync, 1500);
  }

  /* ---------- 공연 hex 굽기 (🎭 공연 탭) ----------
     MakeCode 로 만든 «공연 hex» 에 지금 화면의 보정 값을 넣어 로봇에 굽는다. 공연 프로그램은 컴퓨터와 말하는 규칙(HELLO)이 없어서, 굽고 나면 연결을 끊는다. */
  async function flashPlain(text, say) {
    say = say || (() => { });
    if (calPending || workBusy()) { say(calPending ? chooseCal : '작업을 마친 뒤 다시 눌러 주세요.'); return false; }
    if (moving()) { say(movingWhy()); return false; }
    if (busy || !link || !link.ready) { say('먼저 맨 위 «연결» 을 눌러 주세요 (로봇을 USB 로 꽂고요)'); return false; }
    const resumeHeartbeat = !parked, tell = say; let flashing = false; say = t => { tell(t); pop.say(t); }; pop.open();
    busy = true; lockFlash(true); lvl.hold = true; clearInterval(hbTimer); warn(''); for (let i = 0; i < 20 && lvl.reading; i++) await sleep(100);
    try {
      let hex = text; const used = cal.map(v => Math.max(0, Math.min(180, Math.round(+v))));
      try { hex = link.constructor.patchCal(hex, used); log('공연 hex 에 보정 값 넣음: ' + used.join(' ')); }
      catch (e) { throw new Error('이 hex 에는 보정문자 줄이 없어요. 공연 코드에 let 보정문자 = "144 083 078 …" 한 줄이 있어야 로봇마다 값을 넣을 수 있어요. (' + (e && e.message || e) + ')'); }
      if (window.TeamNo) { try { hex = await window.TeamNo.patch(hex); } catch (e) { } }
      try { hex = link.constructor.v2Only(hex) && hex; } catch (e) { throw new Error('이 hex 는 마이크로비트 V2 용이 아니에요 (' + (e && e.message || e) + ')'); }
      const t0 = performance.now(); say('굽는 중… 0%  (USB 케이블을 뽑지 마세요)');
      flashing = true; await link.flash(hex, p => say(flashProgress(p))); log('공연 hex 굽기 끝 ' + ((performance.now() - t0) / 1000).toFixed(1) + '초');
      await sleep(1500); try { await disconnectClick('firmware'); } catch (_) { }
      say('✅ 공연 파일을 넣었어요! 이 로봇의 보정 값(' + used.join(' ') + ')도 같이 들어갔어요. 컴퓨터 연결은 끊었어요 — 다음 로봇을 꽂고 맨 위 «연결» 후 다시 굽거나, 공연을 시작해요.');
      return true;
    } catch (e) { log('공연 hex 굽기 실패: ' + (e && e.message || e)); say('⚠ 굽지 못했어요. 잘못하신 게 아니에요.\n' + String(e && e.message || e)); return false; }
    finally { busy = false; lockFlash(false); lvl.hold = false; pop.end(); if (!flashing && resumeHeartbeat && link?.ready && info) startHb(); }
  }

  /* ---------- 보정 ---------- */
  /* 저장 방식: ① «작업 중 값» 은 바꿀 때마다 자동으로 이 브라우저에 저장 → 새로고침해도 남는다
               ② «이름으로 저장» 은 로봇 몸체별(1모둠·2모둠 …) 목록 — 마이크로비트가 아니라 로봇 몸에 따라 값이 다르므로 이름으로 고른다
               (저장은 이 컴퓨터의 이 브라우저 안에만 — 다른 사람·다른 컴퓨터와는 따로. 파일로 내보내 둘 수 있다) */
  const WK = 'robot_cal_working', SK = 'robot_cal_saved', HORN_V2 = 'robot_cal_horn_v2';
  const lsGet = (k, d) => { try { const v = WorkStorage.storage(k).getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
  const lsSet = (k, v) => { try { WorkStorage.storage(k).setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.01);
  const pad3 = v => String(Math.round(v)).padStart(3, '0');
  const calLine = () => 'let 보정문자 = "' + cal.map(pad3).join(' ') + '"';
  const servoName = s => { for (const [nm, sv] of LEGS) { const j = sv.indexOf(s); if (j >= 0) return nm + ' ' + JOINT[j]; } return '서보 ' + s; };
  // 기기 연결 기록은 작품 파일과 분리한다. 전원을 다시 켜면 굽기 전 값으로 돌아올 수 있다.
  const recentKey = 'robot_cal_recent_usb_v1';
  const calDevice = () => link?.mock ? 'mock:' + link.deviceId : link?.usbDevice?.serialNumber || link?.deviceId;
  function rememberCal() {
    if (!info?.calBase || !link?.ready || !calDevice()) return;
    try {
      localStorage.setItem(recentKey, JSON.stringify({id:calDevice(), base:info.calBase,
        sent:info.cal, recent:cal, name:el('calName').value.trim()}));
    } catch (_) {}
  }
  const persist = () => {
    if (!calPending) rememberCal();
    // 빈 작업은 첫 보정 저장 때 표시해야 이전 기록만 있는 작업이 생기지 않는다.
    if (!lsGet(HORN_V2, false) && !lsSet(HORN_V2, true)) storageHelp();
    if (!lsSet(WK, { cal: cal.slice(), name: el('calName') ? el('calName').value : '' })) { if (!persist.warned) { persist.warned = true; tst('이 브라우저에서는 보정값을 저장할 수 없어요 (시크릿 창이면 일반 창에서 열어 주세요)'); } } };
  // 작업 파일에는 이 작업에서 저장한 로봇만 넣는다.
  const savedAll = () => Object.assign(Object.create(null), lsGet(SK, {}));
  const knownKey = 'robot_known_v1';
  const validCal = a => Array.isArray(a) && a.length===12 &&
    a.every(v=>Number.isFinite(v) && v>=0 && v<=180);
  function knownAll() {
    let data;
    try { data=JSON.parse(localStorage.getItem(knownKey)); } catch (_) {}
    return mergeCal(Object.create(null),data);
  }
  function mergeCal(all,data) {
    for(const [name,v] of Object.entries(data||{})){
      if(!name.trim() || !validCal(v?.cal))continue;
      const saved=Number.isFinite(v.saved)?v.saved:0;
      if(all[name] && all[name].saved>=saved)continue;
      all[name]={cal:v.cal,saved,used:Number.isFinite(v.used)?v.used:saved,
        dev:typeof v.dev==='string'?v.dev:''};
    }
    return all;
  }
  const combined = () => mergeCal(knownAll(),savedAll());
  const recentNames = all => Object.keys(all).sort((a,b)=>all[b].used-all[a].used);
  function writeKnown(all) {
    recentNames(all).slice(60).forEach(name=>delete all[name]);
    try { localStorage.setItem(knownKey,JSON.stringify(all)); } catch (_) {}
  }
  function usedCal(name,entry,keepDev=false) {
    if(!name || !validCal(entry?.cal))return;
    const all=knownAll();
    all[name]={cal:entry.cal,saved:entry.saved,used:Date.now(),
      dev:keepDev?entry.dev:(link?.ready && calDevice())||''};
    writeKnown(all);
  }
  let Dext = null;                                                   // 지금 코드가 각 서보를 «기본 자세에서 얼마나» 움직이는지 (최소·최대)
  function needExt() {
    if (Dext) return Dext;
    try {
      const steps = parseMotion($('#pText').value, 25); let D = new Array(12).fill(0); const lo = new Array(12).fill(0), hi = new Array(12).fill(0);
      steps.forEach(s => { if (s.t === 'home' || s.t === 'reset') D.fill(0); else if (s.t === 'work') { D = D.map((v, i) => v + s.d[i]); D.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); } });
      Dext = steps.length ? { lo, hi } : { none: true };
    } catch (_) { Dext = { none: true }; }
    return Dext;
  }

  function buildGrid() {
    const g = el('calGrid'); if (!g) return;
    g.innerHTML = LEGS.map(([nm, sv]) => '<div class="calLeg"><div class="calLegH">' + nm + ' 다리</div>' + sv.map((s, j) =>
      '<div class="calRow" data-j="' + j + '"><span class="calJ" title="서보 ' + s + '번">' + JOINT[j] + ' <small>' + s + '</small></span>' +
      '<button type="button" data-i="' + (s - 1) + '" data-d="-5">−5</button><button type="button" data-i="' + (s - 1) + '" data-d="-1">−1</button>' +
      '<input type="number" min="0" max="180" step="1" id="calIn' + (s - 1) + '" data-i="' + (s - 1) + '">' +
      '<button type="button" data-i="' + (s - 1) + '" data-d="1">+1</button><button type="button" data-i="' + (s - 1) + '" data-d="5">+5</button><span class="calDiff" id="calDf' + (s - 1) + '"></span></div>' +
      '<div class="calBar" data-j="' + j + '" id="calBar' + (s - 1) + '" title="0° ~ 180° 중 지금 값(흰 막대)과 이 코드가 움직이는 범위(초록)"><i class="calNeed"></i><b class="calMark"></b></div>').join('') + '</div>').join('');
    g.querySelectorAll('[data-i]').forEach(control => control.setAttribute('aria-describedby', 'calGuideInstruction'));
    g.addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (b) setCal(+b.dataset.i, cal[+b.dataset.i] + +b.dataset.d); });
    g.addEventListener('change', e => { const i = e.target.dataset && e.target.dataset.i; if (i != null && e.target.tagName === 'INPUT') { const t = e.target.value.trim(); if (t === '') e.target.value = Math.round(cal[i]); else setCal(+i, +t); } });      // 빈칸을 0° 로 읽지 않는다
    const cr = el('calRange'); if (cr) cr.addEventListener('click', e => { const b = e.target.closest('button[data-more]'); if (b) { cr._open = b.dataset.more === '1'; paintCal(); } });
    const ta = $('#pText'); if (ta) { let t = 0; ta.addEventListener('input', () => { Dext = null; clearTimeout(t); t = setTimeout(paintCal, 500); }); }
    paintCal();
  }
  const HORN_STEP = 18; // MG90S 20톱니
  function hornAdvice(i, ext) {
    const v = cal[i], lo = ext.none ? 0 : ext.lo[i], hi = ext.none ? 0 : ext.hi[i];
    // 동작이 범위를 넘으면 그쪽에 여유를 만들고, 기본값만 끝에 가까우면 가운데로 옮긴다.
    const up = v + lo < 0 || (v + hi <= 180 && v < 90);
    const next = v + (up ? HORN_STEP : -HORN_STEP);
    if (next < 0 || next > 180 || next + lo < 0 || next + hi > 180)
      return '한 칸 옮기면 동작 범위가 0~180°를 벗어나요. 혼을 옮기기 전에 코드의 움직임을 줄여요.';
    return '같은 자세에서 값이 <b>' + v + '° → ' + next + '°</b> (' + (up ? '+' : '−') + HORN_STEP + '°)가 되는 방향으로 혼을 한 칸 옮겨요.';
  }
  function paintCal() {
    const ext = needExt(), room = [], info = [];
    cal.forEach((v, i) => {
      const inp = el('calIn' + i); if (inp && document.activeElement !== inp) inp.value = Math.round(v);
      const d = el('calDf' + i); if (d) { const x = Math.round(v - STD[i]); d.textContent = x ? (x > 0 ? '+' : '') + x : ''; }
      const bar = el('calBar' + i); if (!bar) return;
      bar.querySelector('.calMark').style.left = 'calc(' + (v / 180 * 100) + '% - 1px)';
      const nd = bar.querySelector('.calNeed');
      if (ext.none) nd.style.display = 'none';
      else {
        const a = cal[i] + ext.lo[i], b = cal[i] + ext.hi[i], bad = a < 0 || b > 180; nd.style.display = '';
        nd.style.left = Math.max(0, a) / 180 * 100 + '%'; nd.style.width = Math.max(1, (Math.min(180, b) - Math.max(0, a))) / 180 * 100 + '%'; nd.className = 'calNeed' + (bad ? ' bad' : '');
        if (bad) { if (ext.hi[i] - ext.lo[i] > 180) info.push({ i, a: Math.round(a), b: Math.round(b), w: Math.round(ext.hi[i] - ext.lo[i]) }); else room.push({ i, why: 'need', a: Math.round(a), b: Math.round(b) }); }
      }
      const m = Math.min(v, 180 - v); if (inp) inp.className = m < 15 ? 'calRed' : m < 30 ? 'calYel' : '';
      if (m < 30 && !room.some(r => r.i === i) && !info.some(r => r.i === i)) room.push({ i, why: 'edge', m: Math.round(m), v: Math.round(v) });
    });
    baseMsg(); followScreen();
    const l = el('calLine'); if (l) l.value = calLine();
    /* 서보가 움직이는 길(0°~180°)을 막대로 보여 준다: 초록 = 코드가 쓰는 범위, 빨강 = 길 밖으로 나가는 쪽 */
    const gbar = (a, b) => { const L = Math.max(0, Math.min(180, a)) / 180 * 100, R = Math.max(0, Math.min(180, b)) / 180 * 100; return '<span class="rgBar" title="서보가 움직이는 길 0°~180° 중 이 코드가 쓰는 범위"><i class="g" style="left:' + L + '%;width:' + Math.max(1.5, R - L) + '%"></i>' + (a < 0 ? '<i class="r" style="left:0"></i>' : '') + (b > 180 ? '<i class="r" style="right:0"></i>' : '') + '</span>'; };
    let ib = el('calSpan'); if (!ib && el('calRange')) { ib = document.createElement('details'); ib.id = 'calSpan'; ib.className = 'sbSub'; el('calRange').after(ib); }
    if (ib) {
      if (!info.length) { ib.style.display = 'none'; ib.innerHTML = ''; }
      else {
        const was = ib.open; ib.style.display = '';
        ib.innerHTML = '<summary>ℹ 서보 ' + info.length + '개는 끝까지 갔다가 멈춰요 — 코드가 일부러 그렇게 쓴 거예요 (눌러서 보기)</summary><div class="rbNote" style="padding:0 6px">'
          + info.map(r => '· <b>' + servoName(r.i + 1) + '</b> <small>(서보 ' + (r.i + 1) + ')</small> ' + gbar(r.a, r.b) + '<small>' + r.a + '°~' + r.b + '°</small>').join('<br>')
          + '<br>🟩 코드가 쓰는 길 · 🟥 길 밖으로 나가는 쪽. 이 코드는 서보가 끝까지 가는 동작을 써서 로봇이 끝에서 멈춰요. <b>고장이 아니에요</b> — 그대로 두세요.</div>';
        ib.open = was;
      }
    }
    const box = el('calRange'); if (!box) return;
    if (!room.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.style.display = '';
    const nm = r => '<b>' + servoName(r.i + 1) + '(서보 ' + (r.i + 1) + ')</b>';
    const line = r => r.why === 'edge'
      ? '· ' + nm(r) + ' <small>(' + r.v + '°)</small> ' + gbar(r.v, r.v) + ' 끝에 가까워서 한쪽으로 <b>' + r.m + '°</b> 밖에 못 움직여요.'
      : '· ' + nm(r) + ' ' + gbar(r.a, r.b) + ' <small>' + r.a + '°~' + r.b + '°</small> 길 밖으로 나가는 쪽은 끝에서 멈춰요.';
    const open=!!box._open;
    let h='<button type="button" class="calMore" data-more="'+(open?'0':'1')+'" aria-expanded="'+open+'">'+(open?'▲':'▼')+' 서보 각도 주의 ('+room.length+'개)</button>';
    if(open){
      h+='<br><small>🟩 코드가 쓰는 길 · 🟥 길 밖</small><br>'+room.map(line).join('<br>');
      h += '<br><br>👉 <b>고치는 방법</b> · 서보 혼 한 칸 = ' + HORN_STEP + '°<br>'
        + room.map(r => '· ' + nm(r) + ' ' + hornAdvice(r.i, ext)).join('<br>')
        + '<br>혼을 옮길 때는 전원을 끄고 다시 끼운 뒤 화면 값을 맞춰요. 목표 자세와 비교해 확인하세요.';
    }
    box.innerHTML = h;
  }
  function setCal(i, v) {
    if(calPending){paintCal();return;}
    if (!isFinite(v)) return; const want = Math.round(v); v = Math.max(0, Math.min(180, want));
    if (want !== v) tst('서보 각도는 0 ~ 180° 까지예요');
    if (link && link.ready && Math.abs(v - cal[i]) > 15 && !confirm('한 번에 ' + Math.round(Math.abs(v - cal[i])) + '° 바뀌어요. 로봇이 갑자기 움직여요. 계속할까요?')) { paintCal(); return; }
    cal[i] = v; paintCal(); persist(); sendCalSoon();
  }
  function applyCal(move, choosing = false) {
    if (calPending && !choosing) return Promise.reject(new Error(chooseCal));
    const target = link, robot = info, values = cal.slice();
    const sent = target.setCal(values, move).then(() => {
      if (target === link && target.ready && robot && robot === info) { robot.cal = values; rememberCal(); }
    }).finally(() => { if (calInFlight === sent) calInFlight = null; });
    calInFlight = sent;
    return sent;
  }
  async function settleCal() {
    if (calTimer || pushAgain) {
      clearTimeout(calTimer); calTimer = 0; pushAgain = false;
      await applyCal(false);
    } else if (calInFlight) await calInFlight;
  }
  function sendCalSoon() {
    clearTimeout(calTimer);
    calTimer = setTimeout(async () => {
      calTimer = 0;
      if (!link || !link.ready || !info || active || busy) return;
      try { await applyCal(true); } catch (e) { log('보정값 보내기 실패: ' + e.message); }
    }, 150);
  }
  function setCalEnabled(on) { const wz = el('calWiz'); if (wz) wz.dataset.live = on ? '1' : '0'; const g = el('calGrid'); if (g) g.classList.toggle('calOff', !on); const m = el('calMsg'); if (m) m.textContent = on ? '값을 바꾸면 진짜 로봇이 바로 움직여요. 전원을 꺼도 남기려면 «🤖 로봇에 굽기»를 눌러요.' : ''; }
  function closeCal() {
    el('calAsk')?.close();
    el('calPick')?.close();
    calPending=false;
  }
  function syncName() {
    persist(); updateSteps(); calNewPaint(); cnPaint();
  }
  function takeCal(values,name='',sent=false) {
    closeCal();
    cal=values.slice();
    el('calName').value=name;
    if(!name && foundCal?.sent)lsSet(BASE,{name,cal:cal.slice(),at:Date.now()});
    foundCal=name?{name,sent}:null;
    if(name){
      lsSet(BASE,{name,cal:cal.slice(),at:Date.now()});
      markDone(name); devRemember(name);
      usedCal(name,combined()[name]); refreshList(name);
    }
    syncName(); paintCal();
    if(name && !sent)tst('🤖 «'+name+'» 로봇이네요! 맞춰 둔 자세로 시작해요');
  }
  function usedWhen(ms) {
    const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
    const days=(day(new Date())-day(new Date(ms)))/86400000;
    return (days<=0?'오늘':days===1?'어제':days+'일 전에')+' 씀';
  }
  // 반 목록은 메모리에만 두고, 알아보거나 고른 것만 이 컴퓨터에 옮긴다.
  let classList=new Map(), readAt=0, saveId=0;
  async function saveClass(name,values,known,force=false) {      // known: 이 컴퓨터가 알던 값 — 시트도 그 값이면 다시 묻지 않고 바꾼다
    if(!window.classLink?.())return;
    const id=++saveId, msg=el('calCloud');
    msg.hidden=false;
    msg.textContent='☁ 우리 반 목록에 저장하는 중…';
    try {
      const r=await window.classRobot({act:'robotSave',name,cal:values,prev:classList.get(name)||known,force});
      if(!window.classLink() || id!==saveId)return;
      if(!r.ok && /알 수 없는 요청|반과 주소를 확인/.test(r.msg)){
        msg.textContent='선생님 시트가 아직 옛 판이라 이 컴퓨터에만 저장했어요';
        return;
      }
      if(!r.ok)throw Object.assign(new Error(),{galleryMessage:r.msg});
      if(r.conflict){
        if(!force && confirm('우리 반 목록에 다른 값의 «'+name+'»이 있어요. 지금 값으로 바꿀까요?'))
          return saveClass(name,values,known,true);
        readAt=0;
        msg.textContent='이 컴퓨터에만 저장했어요';
        return;
      }
      classList.set(name,values);
      msg.textContent='☁ 우리 반 목록에 저장했어요';
    } catch(err){
      if(id!==saveId)return;
      msg.textContent=err?.galleryMessage || '☁ 우리 반 목록에 저장 못 했어요 ';
      const btn=document.createElement('button');
      btn.type='button'; btn.textContent='다시';
      btn.onclick=()=>saveClass(name,values,known);
      msg.append(btn);
    }
  }
  async function findClass(robot) {
    if(Date.now()-readAt<60000)return;
    calPending=true;
    note('우리 반 목록에서 찾는 중…');
    const id=saveId;
    let timer;
    try {
      const r=await Promise.race([window.classRobot({act:'robots'}),
        new Promise(resolve=>{timer=setTimeout(resolve,3000);})]);
      if(robot!==info || !link?.ready || !window.classLink() || !r?.ok || id!==saveId)return;
      classList=new Map(r.items.filter(v=>typeof v.name==='string' && v.name.trim() && validCal(v.cal)).map(v=>[v.name,v.cal]));
      readAt=Date.now();
    } catch(_){} finally {
      clearTimeout(timer);
      if(robot===info){calPending=false; note('');}
    }
  }
  function choices(all) {
    const list=recentNames(all).map(name=>({name,...all[name]}));
    if(window.classLink?.() && Date.now()-readAt<60000){
      for(const [name,values] of classList){
        if(!all[name] || !same(all[name].cal,values))list.push({name,cal:values,cloud:true});
      }
    }
    return list;
  }
  async function retryPick(){
    const robot=info;
    if(window.classLink?.())await findClass(robot);
    if(robot===info && link?.ready)pickCal(choices(combined()),true);
  }
  function takeChoice(entry,sent){
    if(entry.cloud)usedCal(entry.name,{cal:entry.cal,saved:Date.now()});
    takeCal(entry.cal,entry.name,sent);
  }
  function pickCal(entries,retry=false) {
    const robot=info, pick=el('calPick'), list=el('calPickList');
    const error=el('calPickError'), exit=el('calPickExit');
    const live=()=>robot===info && link?.ready && calPending && pick.open;
    const lock=value=>pick.querySelectorAll('button').forEach(b=>b.disabled=value);
    calPending=true;
    document.body.append(pick);
    pick.oncancel=e=>e.preventDefault();
    pick.onclose=()=>{ if(calPending && robot===info && link?.ready && !pick.open && !el('calAsk').open)pick.showModal(); };
    error.textContent='';
    list.replaceChildren();
    entries.forEach((entry,i)=>{
      const btn=document.createElement('button'), small=document.createElement('small');
      btn.type='button';
      btn.textContent='🤖 '+entry.name;
      small.textContent=entry.cloud?'우리 반':(i?'':'최근 · ')+usedWhen(entry.used);
      btn.append(small); list.append(btn);
      btn.onclick=()=>choose(btn,entry);
    });
    async function choose(btn,entry){
        if(!live() || btn.disabled)return;
        lock(true);
        error.textContent='자세를 로봇에 보내고 있어요…';
        const before=cal;
        try{
          // applyCal이 복사한 뒤 바로 복원한다. USB가 빠져도 작업값은 그대로다.
          let sending;
          try { cal=entry.cal.slice(); sending=applyCal(true,true); }
          finally { cal=before; }
          await sending;
        }catch(e){
          if(!live())return;
          lock(false);
          error.textContent='값을 보내지 못했어요. USB 연결을 확인하고 다시 골라 주세요.';
          log('보정값 보내기 실패: '+e.message);
          return;
        }
        if(live())takeChoice(entry,true);
    }
    el('calPickNew').onclick=()=>{
      if(!live())return;
      if(retry && foundCal?.sent && !same(robot.cal,robot.calBase))return choose(el('calPickNew'),{cal:robot.calBase});
      takeCal(robot.cal);
    };
    exit.textContent=retry?'취소':'연결 끊기';
    exit.onclick=()=>retry?closeCal():disconnectClick();
    lock(false); pick.showModal(); list.scrollTop=0;
  }
  /* 연결했을 때: 이 브라우저에 있던 값과 로봇 안의 값을 맞춘다 (마이크로비트를 다른 로봇에 끼웠을 수 있어서 마음대로 덮어쓰지 않는다) */
  async function reconcile(robotCal) {
    const ask=el('calAsk'), robot=info;
    closeCal(); foundCal=null;
    clearTimeout(calTimer); calTimer=0; pushAgain=false;
    clearTimeout(angHook.t); angPend=null; dr=null;
    let last;
    try { last=JSON.parse(localStorage.getItem(recentKey)); } catch (_) {}
    const matches = values => Array.isArray(values) && same(values,robotCal);
    const known = calDevice() && last?.id===calDevice() && Array.isArray(last.base)
      && (matches(last.base) || matches(last.sent));
    robot.calBase=known ? last.base : robotCal.slice();
    const working=lsGet(WK,null), equal=same(cal,robotCal);
    const name=el('calName').value.trim();
    const auto=working && !equal && known && last.name===name &&
      Array.isArray(last.recent) && same(cal,last.recent) &&
      cal.length===12 && cal.every(v=>Number.isFinite(v)&&v>=0&&v<=180);
    if(auto){
      calPending=true;
      try {
        await applyCal(false,true);
        if(robot!==info)return;
        calPending=false;
        tst('이 컴퓨터에서 마지막으로 맞춘 기본 자세를 적용했어요.');
        return;
      } catch(e) {
        if(robot!==info)return;
        log('최근 보정값 적용 실패: '+e.message);
      }
    }
    const all=combined(), names=recentNames(all), standard=matches(STD);
    if(window.classLink?.() && (standard || !names.some(n=>matches(all[n].cal)))){
      await findClass(robot);
      if(robot!==info || !link?.ready)return;
    }
    const entries=choices(all);
    let pairs=standard?[]:entries.filter(v=>matches(v.cal));
    if(pairs.length>1){
      const byDev=pairs.filter(v=>calDevice() && v.dev===calDevice());
      if(byDev.length)pairs=byDev;
      if(pairs.some(v=>v.name===name))pairs=pairs.filter(v=>v.name===name);
    }
    const match=pairs.length===1?pairs[0].name:'';
    const dirty=working && !same(cal,STD) && !same(cal,baseGet()?.cal||[]) &&
      !names.some(n=>same(cal,all[n].cal));
    function useInside(){
      if(pairs.length>1){
        ask.close(); pickCal(pairs);
      }else if(pairs[0]?.cloud){
        takeChoice(pairs[0],false);
      }else{
        takeCal(robotCal,match);
        if(!match && !standard)tst('처음 보는 로봇이에요. 로봇 안의 자세를 쓸게요');
      }
    }
    if(dirty && equal){
      if(pairs.length===1 && pairs[0].cloud)useInside();
      else rememberCal();
      return;
    }
    if(!auto && !dirty){
      if(match && equal && name===match && !pairs[0].cloud){
        foundCal={name,sent:false};
        usedCal(name,all[name],true); rememberCal(); calNewPaint();
        return;
      }
      if(pairs.length || !standard){useInside();return;}
      if(!working){cal=robotCal.slice();persist();paintCal();}
      if(entries.length){pickCal(entries);return;}
      if(!working)return;
      if(equal){rememberCal();return;}
    }
    calPending=true;
    document.body.append(ask);
    const useRobot=el('calUseRobot'), useWeb=el('calUseWeb'), error=el('calChoiceError');
    useRobot.querySelector('small').textContent=match?'«'+match+'»':'잘 모르겠으면 이걸 눌러요';
    el('calWebHint').textContent=(name?'«'+name+'» 로봇을 ':'이 로봇을 ')+'여기서 맞추던 중이면 이걸 눌러요';
    error.textContent=auto?'자동으로 적용하지 못했어요. USB 연결을 확인해 주세요.':'';
    useRobot.disabled=useWeb.disabled=false;
    ask.oncancel=e=>e.preventDefault();
    ask.onclose=()=>{ if(calPending && robot===info && link?.ready && !ask.open && !el('calPick').open)ask.showModal(); };      // 크롬은 Esc 를 두 번 누르면 막아도 닫는다 — 고르기 전이면 다시 연다
    el('calChoiceDisconnect').onclick=()=>disconnectClick();
    useRobot.onclick=()=>{
      if(robot!==info||!calPending)return;
      useInside();
    };
    useWeb.onclick=async()=>{
      if(robot!==info||!calPending)return;
      useRobot.disabled=useWeb.disabled=true;
      error.textContent='자세를 로봇에 보내고 있어요…';
      try{
        await applyCal(false,true);
        if(robot===info){closeCal();log('이 컴퓨터의 보정값을 로봇에 보냈어요');}
      }catch(e){
        if(robot!==info)return;
        useRobot.disabled=useWeb.disabled=false;
        error.textContent='값을 보내지 못했어요. USB 연결을 확인하고 다시 골라 주세요.';
        log('보정값 보내기 실패: '+e.message);
      }
    };
    ask.showModal();
  }
  function refreshList(sel) {
    const all = combined(), names = Object.keys(all).sort(), box = el('calList');
    box.innerHTML = names.length ? '' : '<option value="">(저장된 로봇 없음)</option>';
    names.forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; box.appendChild(o); });      // 이름에 & 가 있어도 그대로 (공통검토 #136)
    if (sel && names.includes(sel)) box.value = sel;
  }
  function saveNamed() {
    const name = (el('calName').value || '').trim(); if (!name) { tst('로봇 이름을 먼저 적어 주세요 (예: 1모둠)'); el('calName').focus(); return; }
    const all = savedAll(), old = combined()[name]; if (old && !same(old.cal, cal) && !confirm('«' + name + '» 이(가) 이미 있어요 — 덮어쓸까요?\n⚠ 새 로봇이면 [취소] 를 누르고 새 이름을 적어요')) return;
    all[name] = { cal: cal.slice(), saved: Date.now() };
    if (!lsSet(SK, all)) { storageHelp(); return; }
    usedCal(name,all[name]); devRemember(name);
    saveClass(name,all[name].cal,old?.cal);
    if (!markDone(name)) { refreshList(name); return; }
    syncName(); refreshList(name); tst('«' + name + '» 로 저장했어요'); log('보정값 저장: ' + name);
  }
  function loadNamed() {
    const name = el('calList').value, all = combined(); if (!name || !all[name]) { tst('불러올 로봇을 골라 주세요'); return; }
    cal = all[name].cal.map(Number); el('calName').value = name; lsSet(BASE, { name, cal: cal.slice(), at: Date.now() });      // 불러온 로봇이 이제 기준이다
    foundCal=null; syncName(); paintCal(); sendCalSoon(); tst('«' + name + '» 값을 불러왔어요');
  }
  function delNamed() {
    const name = el('calList').value, all = savedAll(); if (!name || !combined()[name]) { tst('지울 저장을 목록에서 먼저 골라 주세요'); return; } if (!confirm('«' + name + '» 저장을 지울까요?')) return;
    if(all[name]){delete all[name]; lsSet(SK, all);}
    const local=knownAll(); delete local[name]; writeKnown(local);
    if(foundCal?.name===name)foundCal=null;
    const sameName = v => typeof v === 'string' && (v === name || v.trim() === name);
    try { WorkStorage.removeItem(DONE + ':' + name); } catch (_) { }
    const dn = lsGet(DONE, null);
    if (sameName(dn)) { try { WorkStorage.removeItem(DONE); } catch (_) { } }
    else if (dn && typeof dn === 'object' && !Array.isArray(dn) && name in dn) { delete dn[name]; lsSet(DONE, dn); }
    const devMap = lsGet(CDK, {});
    if (name in devMap) { delete devMap[name]; lsSet(CDK, devMap); }
    const b = baseGet();
    if (b && sameName(b.name)) { try { WorkStorage.removeItem(BASE); } catch (_) { } }      // 지운 로봇의 자세가 기준으로 남지 않게
    const w = lsGet(WK, null);
    if (w && sameName(w.name)) { w.name = ''; lsSet(WK, w); }
    if (el('calName') && sameName(el('calName').value)) { el('calName').value = ''; persist(); }
    refreshList(); updateSteps(); paintCal(); calNewPaint(); cnPaint(); tst('지웠어요');
  }
  function resetCal() {
    if (!confirm('보정값을 표준값(' + STD.slice(0, 3).join(', ') + ' …)으로 되돌릴까요?\n(이름으로 저장해 둔 값은 그대로 있어요)')) return;
    cal = STD.slice(); paintCal(); persist(); sendCalSoon(); tst('표준값으로 되돌렸어요');
  }
  function exportCal() {
    const data = JSON.stringify({ kind: 'robot-cal', working: { cal, name: el('calName').value || '' }, saved: savedAll() }, null, 1);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = '로봇_보정값.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function importCal(file) {
    try {
      const d = JSON.parse(await file.text()); if (d.kind !== 'robot-cal') throw new Error('보정값 파일이 아니에요');
      const ok12 = a => Array.isArray(a) && a.length === 12 && a.every(x => typeof x !== 'boolean' && x !== '' && x !== null && Number(x) >= 0 && Number(x) <= 180);      // 숫자 12개, 0~180 만 (공통검토 #136 — «📋 붙여 넣기» 와 같은 검사)
      const all=savedAll(), existing=combined(), add=Object.create(null);
      let skip=0;
      for(const [k,v] of Object.entries(d.saved||{})){
        if(!k.trim() || !validCal(v?.cal)){skip++;continue;}
        add[k]={cal:v.cal.map(Math.round),saved:Number.isFinite(v.saved)?v.saved:Date.now()};
      }
      const clash = Object.keys(add).filter(k => existing[k] && !same(existing[k].cal, add[k].cal));
      if (clash.length && !confirm('같은 이름인데 값이 다른 로봇이 ' + clash.length + '개 있어요: ' + clash.slice(0, 5).join(', ') + (clash.length > 5 ? ' …' : '') + '\n파일의 값으로 바꿀까요?\n(취소하면 지금 값을 지키고 새 이름만 더해요)')) clash.forEach(k => { delete add[k]; });
      if (!lsSet(SK, Object.assign(all, add))) { storageHelp(); return; }
      const local=knownAll();
      for(const name of Object.keys(add))delete local[name];
      writeKnown(mergeCal(local,add)); refreshList();
      if (d.working && Array.isArray(d.working.cal)) {
        if (!ok12(d.working.cal)) skip++;
        else { const nv = d.working.cal.map(x => Math.round(Number(x))), jump = Math.max(...nv.map((x, i) => Math.abs(x - cal[i])));
          if (!(link && link.ready && jump > 15) || confirm('로봇이 연결되어 있어요. 값이 한꺼번에 바뀌면 로봇이 갑자기 움직여요 (가장 큰 변화 ' + jump + '°). 지금 값으로 바꿀까요?\n(취소해도 저장된 로봇 목록은 불러와요)')) { cal = nv; el('calName').value = d.working.name || ''; foundCal=null; paintCal(); syncName(); sendCalSoon(); } }
      }
      if (skip) { tst('⚠ 값이 0~180 숫자 12개가 아닌 ' + skip + '개는 건너뛰었어요'); return; }
      tst('보정값 파일을 불러왔어요');
    } catch (e) { tst('파일을 읽지 못했어요: ' + e.message); }
  }
  async function copyLine() {
    const t = calLine(); try { await navigator.clipboard.writeText(t); tst('복사했어요. MakeCode main.ts 맨 위 «보정문자» 줄에 붙여 넣으세요'); }
    catch (_) { const i = el('calLine'); i.focus(); i.select(); tst('줄을 선택했어요. Ctrl+C 로 복사하세요'); }
  }

  /* ---------- 진짜 로봇도 같이 실행 ---------- */
  const fmt = v => String(Math.round(v * 100) / 100);
  const OKLINE = [/^matrix\s*\./, /^neo\s*\.\s*(?:play|done)\b/, /^delay\s*=\s*\d+\s*;?$/, /^for\s*\(/, /^}$/, /^(await\s+)?Work\s*\(/, /pause\s*\(/, /strip\./, /^let\s+strip/, /복귀\s*\(/, /^WorkLst\s*=/, /^[\d\s,\-.\]\[]+$/, /^\]$/, /neopixel/, /^\/\*/, /^\*/, /\*\/$/];
  function unsupported(code) {
    const out = []; code.split('\n').forEach((raw, i) => { const l = raw.replace(/\/\/.*$/, '').trim(); if (l && !NeoPalette.command(l) && !OKLINE.some(r => r.test(l))) out.push(i + 1); }); return out;
  }
  function precheck(code, steps) {
    const msgs = [], un = unsupported(code);
    if (un.length) msgs.push('이 줄은 진짜 로봇에 보내지 않아요(화면 로봇도 실행하지 않는 줄): ' + un.slice(0, 6).join(', ') + '번' + (un.length > 6 ? ' 외 ' + (un.length - 6) + '줄' : ''));
    let D = new Array(12).fill(0); const bad = [];
    steps.forEach(s => { if (s.t === 'home' || s.t === 'reset') D.fill(0); else if (s.t === 'work') { D = D.map((v, i) => v + s.d[i]); D.forEach((v, i) => { const a = cal[i] + v; if (a < 0 || a > 180) bad.push((s.ln + 1) + '번 줄 서보 ' + (i + 1) + ' → ' + Math.round(a) + '°'); }); } });
    if (bad.length) msgs.push('목표 각도가 0~180°를 벗어나요. 해당 모터는 0° 또는 180°까지만 움직이고 다음 동작은 계속돼요: ' + bad.slice(0, 3).join(' / ') + (bad.length > 3 ? ' 외 ' + (bad.length - 3) + '곳' : ''));
    return msgs;
  }
  /* ---------- ⏱ 로봇 시간 재기 (동기화) ----------
     로봇 스튜디오의 시간 계산(index.html parseMotion): 한 동작 = (속도+1)번 × (delay + A + 움직이는 서보 수 × B) ms.
     A(반복마다 붙는 시간)·B(서보 1개 쓰는 시간)를 이 로봇에서 직접 재서 저장한다 → 모든 시뮬 시간(코딩·공연 탭)이 실제 로봇과 맞는다.
     방법: 실시간 연결(RUN 보고)로 몇 가지 동작을 실행시켜, 로봇이 «n번 단계 시작» 이라고 알린 시각의 차이를 잰다. */
  async function measureTime() {
    if (calPending) { tst(chooseCal); return false; }
    const msg = t => { const m = el('rbMeasureMsg'); if (m) m.innerHTML = t; };
    if (busy || active) { msg('다른 작업이 진행 중이에요. 끝난 뒤에 다시 눌러 주세요.'); return; }
    if (!link || !link.ready || !info) { msg('먼저 «🔌 로봇 연결» 을 눌러 주세요 (로봇 프로그램이 들어 있어야 해요).'); return; }
    if (!confirm('로봇이 바닥에서 약 10초 동안 다리를 움직여 이 로봇의 시간을 재요.\n⚠ 평평한 바닥에 놓고 서보 전원(배터리)을 켜 주세요')) return;
    busy = true; lvl.hold = true; clearInterval(hbTimer); for (let i = 0; i < 20 && lvl.reading; i++) await sleep(100);
    const D = 20, AMP = 25, ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], THI = [1, 4, 7, 10], TK = [0, 1, 3, 4, 6, 7, 9, 10];
    const tests = [[ALL, 10], [ALL, 30], [THI, 10], [THI, 30], [TK, 20], [ALL, 20], [THI, 20]];
    const lines = ['H,1'], meta = [null]; let n = 1;
    tests.forEach(([idx, sp]) => { const d = new Array(12).fill(0); idx.forEach((k, j) => { d[k] = (j % 2 ? -AMP : AMP); }); [d, d.map(v => -v)].forEach(v => { n++; lines.push('W,' + n + ',' + v.join(',') + ',' + sp); meta.push({ it: Math.floor(sp) + 1, act: idx.length }); }); });
    n++; lines.push('P,' + n + ',0'); meta.push(null);
    const T = {}; const onr = r => { if (measuring) T[r.n] = r.ms; }; let measuring = true; link.on('run', onr);
    let done = false, one = null; const fin = new Promise(res => { one = () => { if (measuring) { done = true; res(); } }; link.on('end', one); setTimeout(res, 40000); });
    try {
      msg('⏱ 재는 중… 로봇이 다리를 움직여요 (약 10초)'); await applyCal(false); await link.send('DELAY,' + D);
      await link.runProgram(lines); await fin; await sleep(300);
      const X = [], Y = [];            // 풀이: (측정시간 − it×delay) = A×it + B×(it×act) + C   (C = 단계마다 붙는 보고·큐 시간, 실시간 연결에서만 생김)
      meta.forEach((m, k) => { if (!m || k < 1) return; const t0 = T[k + 1], t1 = T[k + 2]; if (t0 == null || t1 == null) return; X.push([m.it, m.it * m.act, 1]); Y.push(t1 - t0 - m.it * D); });
      if (X.length < 6) throw new Error('측정값이 모자라요 (' + X.length + '개). 로봇 연결과 배터리를 확인해요');
      const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], Bv = [0, 0, 0]; X.forEach((x, i) => { for (let r = 0; r < 3; r++) { Bv[r] += x[r] * Y[i]; for (let c = 0; c < 3; c++) A[r][c] += x[r] * x[c]; } });
      const sol = (() => { const M = A.map((r, i) => r.concat(Bv[i])); for (let i = 0; i < 3; i++) { let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-9) return null; for (let r = 0; r < 3; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c]; } } return M.map((r, i) => r[3] / r[i]); })();
      if (!sol) throw new Error('값을 계산하지 못했어요');
      const a = Math.max(0, Math.min(10, sol[0])), b = Math.max(0, Math.min(3, sol[1])), res = X.map((x, i) => Math.abs(Y[i] - (sol[0] * x[0] + sol[1] * x[1] + sol[2] * x[2])));
      const err = res.reduce((s, v) => s + v, 0) / res.length;
      if (typeof window.setTimeModel === 'function') window.setTimeModel(a, b);
      const old = typeof window.getTimeModel === 'function' ? window.getTimeModel(true) : { a: 2.1, b: 0.6 };
      log('시간 측정: A=' + a.toFixed(2) + ' B=' + b.toFixed(2) + ' (C=' + sol[2].toFixed(1) + ', 오차 평균 ' + err.toFixed(1) + 'ms, 측정 ' + X.length + '개)');
      msg('✅ 측정했어요 — 한 번 반복마다 <b>+' + a.toFixed(1) + 'ms</b>, 서보 1개당 <b>+' + b.toFixed(2) + 'ms</b> (기본값 ' + old.a + ' / ' + old.b + '). <b>시뮬 시간에 적용됐어요</b>. (측정 오차 평균 ' + err.toFixed(1) + 'ms)');
    } catch (e) { log('시간 측정 실패: ' + (e && e.message || e)); msg('⚠ 재지 못했어요: ' + String(e && e.message || e).replace(/</g, '&lt;')); }
    finally { measuring = false; try { if (link.off) { link.off('run', onr); link.off('end', one); } await link.stop(); } catch (_) { } busy = false; lvl.hold = false; park(); }      /* 심장박동을 끈 채 두어 15초 뒤 로봇이 연결 모드를 벗어났다 — 대기로 두고 다음 명령 때 깨운다 (공통검토 #170) */
  }
  /* ---------- 📊 시간 어긋남 분석: 로봇이 알려 준 단계 시작 시각 ↔ 로봇 스튜디오 계산 시각 ----------
     어느 종류의 동작(쉬기·속도·서보 수·움직임 크기)에서 시간이 얼마나 어긋나는지 모아서 보여 준다. */
  function analyze() {
    const R = AN.rep.slice().sort((a, b) => a.n - b.n), rows = [];
    for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1], f = Fe[a.n]; if (!f || Tn[a.n] == null || Tn[b.n] == null) continue; const real = b.ms - a.ms, sim = (Tn[b.n] - Tn[a.n]) * 1000, k = Math.max(0, Math.floor(f.sp || 0)) + 1; rows.push({ n: a.n, f, real, sim, err: real - sim, it: f.t === 'work' ? k : 1 }); }
    if (rows.length < 3) return;
    const sum = (arr, g) => arr.reduce((s, x) => s + g(x), 0), mean = (arr, g) => (arr.length ? sum(arr, g) / arr.length : 0), fmt = v => (v >= 0 ? '+' : '') + v.toFixed(1);
    const totReal = sum(rows, x => x.real) / 1000, totSim = sum(rows, x => x.sim) / 1000, L = [];
    L.push('시간 어긋남 분석 — delay ' + AN.delay + 'ms · 단계 ' + rows.length + '개');
    L.push('전체: 로봇 ' + totReal.toFixed(1) + '초 / 시뮬 ' + totSim.toFixed(1) + '초 → 로봇이 ' + (totReal - totSim >= 0 ? '' : '-') + Math.abs(totReal - totSim).toFixed(1) + '초 ' + (totReal >= totSim ? '느림' : '빠름') + ' (' + ((totReal / Math.max(.001, totSim) - 1) * 100).toFixed(1) + '%)');
    const group = (title, arr, key) => { const m = {}; arr.forEach(x => { const k = key(x); (m[k] = m[k] || []).push(x); }); L.push('', '[' + title + ']  개수 · 평균 오차/단계 · 평균 오차/반복 · 합계 오차'); Object.keys(m).sort().forEach(k => { const a = m[k]; L.push(' ' + k + ' · ' + a.length + '개 · ' + fmt(mean(a, x => x.err)) + 'ms · ' + fmt(mean(a, x => x.err / x.it)) + 'ms · ' + fmt(sum(a, x => x.err)) + 'ms'); }); };
    const W = rows.filter(x => x.f.t === 'work'), P = rows.filter(x => x.f.t === 'pause'), H = rows.filter(x => x.f.t === 'home');
    if (P.length) { L.push('', '쉬기(basic.pause) ' + P.length + '개: 평균 오차 ' + fmt(mean(P, x => x.err)) + 'ms · 합계 ' + fmt(sum(P, x => x.err)) + 'ms'); }
    if (H.length) { L.push('복귀 ' + H.length + '개: 평균 오차 ' + fmt(mean(H, x => x.err)) + 'ms · 합계 ' + fmt(sum(H, x => x.err)) + 'ms'); }
    if (W.length) {
      group('속도(Work 마지막 숫자)', W, x => String(Math.floor(x.f.sp || 0)).padStart(3, '0'));
      group('움직이는 서보 수', W, x => String(x.f.act).padStart(2, '0') + '개');
      group('가장 큰 각도 변화', W, x => x.f.mag <= 20 ? '1) 20° 이하' : x.f.mag <= 60 ? '2) 21~60°' : '3) 60° 넘음');
    }
    const worst = rows.slice().sort((a, b) => Math.abs(b.err) - Math.abs(a.err)).slice(0, 8); L.push('', '어긋남이 가장 큰 단계 8개 (줄 번호 · 종류 · 속도 · 서보 수 · 각도 · 시뮬 → 로봇)');
    worst.forEach(x => L.push(' ' + ((x.f.ln != null ? x.f.ln + 1 : '?') + '번 줄') + ' · ' + x.f.t + ' · 속도 ' + (x.f.sp != null ? x.f.sp : '-') + ' · 서보 ' + x.f.act + ' · ' + x.f.mag.toFixed(0) + '° · ' + x.sim.toFixed(0) + ' → ' + x.real.toFixed(0) + 'ms (' + fmt(x.err) + ')'));
    let cum = 0; const mile = []; rows.forEach((x, i) => { cum += x.err; if ((i + 1) % Math.max(1, Math.floor(rows.length / 8)) === 0) mile.push((i + 1) + '단계 ' + fmt(cum / 1000) + '초'); }); L.push('', '쌓인 어긋남(+ = 로봇이 늦음): ' + mile.join(' · '));
    AN.rows = rows; const txt = L.join('\n'), pre = el('rbAnaPre'), box = el('rbAnaBox'); AN.txt = txt; if (pre) pre.textContent = txt; if (box) box.style.display = ''; { const adv = el('rbAdv'); if (adv) adv.open = true; }
    if (AN.done) { const f = AN.done; AN.done = null; f(rows); }
    log('시간 어긋남 분석 완료: 로봇 ' + totReal.toFixed(1) + '초 / 시뮬 ' + totSim.toFixed(1) + '초');
  }
  /* ---------- 🤖 자동 시험: 여러 종류의 동작을 로봇에서 차례로 돌려 시간 어긋남을 한꺼번에 모은다 ----------
     (선생님 대신 Claude 가 크롬에서 RobotUI.autoTest() 를 불러 결과 글자를 읽는다. 로봇을 바닥에 놓고 연결해 둔 상태에서 쓴다)
     동작은 작은 각도만 쓴다(넘어지지 않게). 끝나면 {text, rows} 를 돌려준다. */
  async function autoTest(opt) {
    if (calPending) throw new Error(chooseCal);
    opt = opt || {};
    if (!link || !link.ready || !info) throw new Error('로봇이 연결되어 있지 않아요');
    if (busy || active) throw new Error('다른 작업이 진행 중이에요');
    const ord = [1, 4, 7, 10, 0, 3, 6, 9, 2, 5, 8, 11];
    const vec = (k, amp, order) => { const d = new Array(12).fill(0); (order || ord).slice(0, k).forEach((i, j) => { d[i] = j % 2 ? -amp : amp; }); return d; };
    const W = (d, sp) => 'Work(' + d.join(', ') + ', ' + sp + ')';
    const back = d => d.map(v => -v);
    const progs = [];
    progs.push({ name: '쉬기만', delay: 25, code: [100, 200, 500, 1000, 2000].map(m => 'basic.pause(' + m + ')').join('\n') });
    progs.push({ name: '속도별(서보 12개 ±20°)', delay: 25, code: [1, 3, 6, 10, 20, 40].map(sp => { const d = vec(12, 20); return W(d, sp) + '\n' + W(back(d), sp) + '\nbasic.pause(100)'; }).join('\n') });
    progs.push({ name: '서보 수별(속도 10 ±25°)', delay: 25, code: [1, 2, 4, 6, 8, 12].map(k => { const d = vec(k, 25); return W(d, 10) + '\n' + W(back(d), 10) + '\nbasic.pause(100)'; }).join('\n') });
    progs.push({ name: '각도별(서보 4개 속도 10)', delay: 25, code: [10, 20, 30, 45].map(a => { const d = vec(4, a); return W(d, 10) + '\n' + W(back(d), 10) + '\nbasic.pause(100)'; }).join('\n') });
    progs.push({ name: 'delay 20 · 속도별', delay: 20, code: [3, 10, 20].map(sp => { const d = vec(12, 20); return W(d, sp) + '\n' + W(back(d), sp) + '\nbasic.pause(100)'; }).join('\n') });
    if (typeof SLOTEX !== 'undefined' && SLOTEX['1']) progs.push({ name: '앞으로 걷기(예시 코드 1)', delay: 25, code: SLOTEX['1'] });
    if (opt.extra) opt.extra.forEach(p => progs.push(p));
    const out = [], allRows = [];
    for (const p of progs) {
      if (opt.only && !new RegExp(opt.only).test(p.name)) continue;
      const rows = await new Promise(async (res, no) => {
        let dead = false; const tm = setTimeout(() => { dead = true; AN.done = null; no(new Error(p.name + ': 시간이 너무 오래 걸려요')); }, 150000);
        try { await beginRun({ code: p.code, delay: p.delay, screen: () => { } }); } catch (e) { clearTimeout(tm); return no(e); }
        if (!active) { clearTimeout(tm); return no(new Error(p.name + ': 실행을 시작하지 못했어요')); }
        AN.done = r2 => { clearTimeout(tm); if (!dead) res(r2); };
      }).catch(e => { out.push('[' + p.name + '] 실패: ' + (e && e.message || e)); return null; });
      await sleep(600);
      if (rows) { rows.forEach(x => allRows.push(Object.assign({ prog: p.name, delay: p.delay }, x))); out.push('### ' + p.name + '\n' + (AN.txt || '')); }
    }
    /* 전체에서 모델 맞추기: Work 실제시간 − it×delay = A×it + B×(it×서보수) + C×(it×각도/100) + D */
    const Wk = allRows.filter(x => x.f.t === 'work'), solve = (X, Y) => { const n = X[0].length, A = Array.from({ length: n }, () => new Array(n + 1).fill(0)); X.forEach((x, i) => { for (let r1 = 0; r1 < n; r1++) { A[r1][n] += x[r1] * Y[i]; for (let c = 0; c < n; c++) A[r1][c] += x[r1] * x[c]; } }); for (let i = 0; i < n; i++) { let p = i; for (let r1 = i + 1; r1 < n; r1++) if (Math.abs(A[r1][i]) > Math.abs(A[p][i])) p = r1; [A[i], A[p]] = [A[p], A[i]]; if (Math.abs(A[i][i]) < 1e-9) return null; for (let r1 = 0; r1 < n; r1++) if (r1 !== i) { const f = A[r1][i] / A[i][i]; for (let c = i; c <= n; c++) A[r1][c] -= f * A[i][c]; } } return A.map((r1, i) => r1[n] / r1[i]); };
    let fit = '';
    if (Wk.length >= 8) {
      const Y = Wk.map(x => x.real - x.it * x.delay), s3 = solve(Wk.map(x => [x.it, x.it * x.f.act, 1]), Y), s4 = solve(Wk.map(x => [x.it, x.it * x.f.act, x.it * x.f.mag / 100, 1]), Y);
      const rms = (sol, F) => sol ? Math.sqrt(Wk.reduce((s2, x, i) => s2 + Math.pow(Y[i] - F(x).reduce((a, v, j) => a + v * sol[j], 0), 2), 0) / Wk.length) : NaN;
      fit = '\n### 전체 맞춤 (Work ' + Wk.length + '개)\n' + (s3 ? '모델1: 반복당 A=' + s3[0].toFixed(2) + 'ms · 서보당 B=' + s3[1].toFixed(2) + 'ms · 단계 고정 C=' + s3[2].toFixed(1) + 'ms · 남는 오차 ' + rms(s3, x => [x.it, x.it * x.f.act, 1]).toFixed(1) + 'ms\n' : '') + (s4 ? '모델2(각도 포함): A=' + s4[0].toFixed(2) + ' B=' + s4[1].toFixed(2) + ' 각도항=' + s4[2].toFixed(2) + 'ms/100° · C=' + s4[3].toFixed(1) + 'ms · 남는 오차 ' + rms(s4, x => [x.it, x.it * x.f.act, x.it * x.f.mag / 100, 1]).toFixed(1) + 'ms\n' : '') + '(지금 시뮬 모델: A=' + (typeof STEP_OVERHEAD_MS !== 'undefined' ? STEP_OVERHEAD_MS : '2.1') + ' B=' + (typeof SERVO_WRITE_MS !== 'undefined' ? SERVO_WRITE_MS : '0.6') + ')';
    }
    const text = out.join('\n\n') + fit; AN.txt = text; const pre = el('rbAnaPre'); if (pre) pre.textContent = text; const bx = el('rbAnaBox'); if (bx) bx.style.display = ''; { const adv = el('rbAdv'); if (adv) adv.open = true; }
    return { text, rows: allRows.map(x => ({ prog: x.prog, delay: x.delay, t: x.f.t, sp: x.f.sp, act: x.f.act, mag: Math.round(x.f.mag), real: Math.round(x.real), sim: Math.round(x.sim), it: x.it })) };
  }
  /* ---------- ⏱ E 칸 시간 재기 (공연 코드가 로봇 안에서 실제로 걸리는 시간) ----------
     로봇 프로그램의 «RUNE» 명령: 코드 칸 E 를 한 번 실행하며 8단계마다 «ST,단계 수,지난 ms», 끝에 «SE,칸,단계 수,총 ms» 를 알려 준다.
     컴퓨터는 마지막으로 로봇에 넣은 E 글자를 같은 순서로 펼쳐서(반복 포함) 시뮬 계산 시간과 단계별로 비교한다. */
  let opt_skipConfirm = false;
  async function measureSlot() {
    if (calPending) { tst(chooseCal); return false; }
    const msg = h => { const m = el('rbMeasureMsg'); if (m) m.innerHTML = h; };
    if (busy || active) { msg('다른 작업이 진행 중이에요.'); return; }
    if (!link || !link.ready || !info) { msg('먼저 «🔌 로봇 연결» 을 눌러 주세요.'); return; }
    const sent = lsGet(SLSENT, {}) || {}, body = String(sent.E || '');
    if (!body.trim()) { msg('로봇에 넣은 E 칸 코드가 없어요. 공연 탭 ④ 에서 «🤖 로봇에 공연코드 넣기» 를 먼저 눌러 주세요 (이 컴퓨터에서 보낸 코드를 기준으로 비교해요).'); return; }
    const has = await slotQuery(), want = slotSum(body);      // 다른 로봇에 보낸 코드로 재지 않게, 지금 로봇의 칸을 직접 묻는다
    if (busy || active || !link?.ready || !info) return;
    if (has && (has.len !== want.len || has.sum !== want.sum)) { msg('지금 연결한 로봇의 E 칸 코드가 이 컴퓨터에서 보낸 코드와 달라요. 공연 탭 ④ 에서 «🤖 로봇에 공연코드 넣기» 를 먼저 눌러 주세요.'); return; }
    if (!opt_skipConfirm && !confirm('로봇이 E 칸 공연 코드를 끝까지 한 번 움직여요 (곡 길이만큼 · 앞으로 걸어갈 수 있어요).\n⚠ 평평하고 넓은 바닥에 놓고 서보 전원을 켜 주세요')) return;
    /* 실행 순서대로 펼치기 (로봇 글자 읽기와 같은 규칙) */
    const tk = body.split(';'); if (tk.length && tk[tk.length - 1] === '') tk.pop();
    const A = typeof STEP_OVERHEAD_MS !== 'undefined' ? STEP_OVERHEAD_MS : 2.1, Bw = typeof SERVO_WRITE_MS !== 'undefined' ? SERVO_WRITE_MS : 0.6;
    let dl = 20, i = 0, guard = 0; const stack = [], seq = [];
    while (i < tk.length && guard++ < 200000) {
      const t = tk[i], k = t.charAt(0); let ms = (window.TOKEN_COST && window.TOKEN_COST[k]) || 0, kind = 'o';
      if (k === 'W') { const p = t.slice(1).split(':'), sp = parseFloat(p[0]) || 1, it = Math.floor(Math.max(0, sp)) + 1; let act = 0; (p[1] || '').split(',').forEach(q => { const kv = q.split('='); if (kv.length > 1 && (parseFloat(kv[1]) || 0) !== 0) act++; }); ms = it * (window.iterMs ? window.iterMs(dl, act) : dl + A + act * Bw) + ((window.TOKEN_COST && window.TOKEN_COST.W) || 0); kind = 'W'; }
      else if (k === 'P') { ms = (parseFloat(t.slice(1)) || 0) + ((window.TOKEN_COST && window.TOKEN_COST.P) || 0); kind = 'P'; }
      else if (k === 'H') { ms = 5 * (window.iterMs ? window.iterMs(dl, 12) : dl + A + 12 * Bw) + ((window.TOKEN_COST && window.TOKEN_COST.H) || 0); kind = 'H'; }
      else if (k === 'D') { dl = parseFloat(t.slice(1)) || dl; }
      else if (k === 'L') { stack.push({ at: i + 1, left: parseFloat(t.slice(1)) || 1 }); }
      else if (k === 'E') { const top = stack[stack.length - 1]; if (top) { top.left--; if (top.left > 0) { seq.push({ kind, ms }); i = top.at; continue; } else stack.pop(); } }
      seq.push({ kind, ms }); i++;
    }
    const cumM = [0], cumW = [0], cumP = [0];
    seq.forEach(x => { cumM.push(cumM[cumM.length - 1] + x.ms); cumW.push(cumW[cumW.length - 1] + (x.kind === 'W' || x.kind === 'H' ? x.ms : 0)); cumP.push(cumP[cumP.length - 1] + (x.kind === 'P' ? x.ms : 0)); });
    const totalModel = cumM[cumM.length - 1] / 1000;
    busy = true; lvl.hold = true; clearInterval(hbTimer); for (let q = 0; q < 20 && lvl.reading; q++) await sleep(100);
    const reports = []; let endInfo = null, finished = false;
    const onrx = l => { if (finished) return; const p = l.split(','); if (p[0] === 'ST') reports.push({ n: +p[1], ms: +p[2] }); else if (p[0] === 'SE') { endInfo = { n: +p[2], ms: +p[3] }; reports.push({ n: +p[2], ms: +p[3] }); } else if (p[0] === 'SX') { endInfo = { n: +p[2], ms: +p[3], stopped: true }; } };      // SX: 중간에 멈춤 — 시간 재기 값으로 쓰지 않는다 (공통검토 #82)
    link.on('rx', onrx);
    try {
      msg('⏱ 재는 중… 로봇이 E 칸 코드를 실행해요 (약 ' + Math.round(totalModel) + '초 · 모델 기준)');
      await applyCal(false);
      try { await link.send('RUNE'); } catch (e) { throw new Error('이 로봇 프로그램에는 시간 재기 기능이 없어요. 새 로봇 hex(RUNE 명령이 들어 있는 것)를 넣어 주세요.'); }
      const t0 = performance.now();
      while (!endInfo && performance.now() - t0 < (totalModel * 1.6 + 40) * 1000) await sleep(500);
      if (endInfo && endInfo.stopped) throw new Error('로봇이 중간에 멈춰서(A+B 비상 정지) 시간을 재지 못했어요 — 다시 해 주세요');
      if (!endInfo) throw new Error('로봇이 끝났다고 알리지 않았어요 (' + reports.length + '번 보고를 받음). 배터리나 연결을 확인해 주세요.');
      finished = true;
      const segs = []; let prev = { n: 0, ms: 0 };
      reports.forEach(rp => { if (rp.n > prev.n && rp.n <= seq.length) { segs.push({ n0: prev.n, n1: rp.n, real: rp.ms - prev.ms, model: cumM[rp.n] - cumM[prev.n], w: cumW[rp.n] - cumW[prev.n], p: cumP[rp.n] - cumP[prev.n], cnt: rp.n - prev.n, ms1: rp.ms }); prev = rp; } });
      const sum = (a, g) => a.reduce((s2, x) => s2 + g(x), 0), totReal = endInfo.ms / 1000;
      const L = ['E 칸 시간 재기 — 실행한 단계 ' + endInfo.n + '개 (펼친 단계 ' + seq.length + '개)', '전체: 로봇 ' + totReal.toFixed(1) + '초 / 시뮬 계산 ' + totalModel.toFixed(1) + '초 → 로봇이 ' + Math.abs(totReal - totalModel).toFixed(1) + '초 ' + (totReal >= totalModel ? '느림' : '빠름') + ' (' + ((totReal / Math.max(0.001, totalModel) - 1) * 100).toFixed(1) + '%)'];
      /* 풀이: 실제 = kW×(Work·복귀 모델) + kP×(쉬기) + τ×(단계 수) */
      const X = segs.map(x => [x.w, x.p, x.cnt]), Y = segs.map(x => x.real);
      const sol = (() => { const n = 3, M = Array.from({ length: n }, () => new Array(n + 1).fill(0)); X.forEach((x, q) => { for (let a = 0; a < n; a++) { M[a][n] += x[a] * Y[q]; for (let b = 0; b < n; b++) M[a][b] += x[a] * x[b]; } }); for (let a = 0; a < n; a++) { let pv = a; for (let b = a + 1; b < n; b++) if (Math.abs(M[b][a]) > Math.abs(M[pv][a])) pv = b; [M[a], M[pv]] = [M[pv], M[a]]; if (Math.abs(M[a][a]) < 1e-6) return null; for (let b = 0; b < n; b++) if (b !== a) { const f = M[b][a] / M[a][a]; for (let c = a; c <= n; c++) M[b][c] -= f * M[a][c]; } } return M.map((rw, a) => rw[n] / rw[a]); })();
      L.push(sol ? '맞춤: Work 시간 ×' + sol[0].toFixed(3) + ' · 쉬기 ×' + sol[1].toFixed(3) + ' · 단계마다 +' + sol[2].toFixed(1) + 'ms  (단계 ' + sum(segs, x => x.cnt) + '개 · 구간 ' + segs.length + '개)' : '(구간이 모자라서 맞춤 계산은 못 했어요)');
      let cum = 0; const rows = []; segs.forEach(x => { cum += x.real - x.model; rows.push({ t: x.ms1 / 1000, d: cum / 1000 }); });
      const step = Math.max(1, Math.floor(rows.length / 10)); L.push('', '쌓인 어긋남 (로봇 시각 → 로봇이 시뮬보다 늦은 초, + = 늦음):');
      rows.forEach((x, q) => { if ((q + 1) % step === 0 || q === rows.length - 1) L.push(' ' + x.t.toFixed(1) + '초 지점: ' + (x.d >= 0 ? '+' : '') + x.d.toFixed(2) + '초'); });
      const worst = segs.map(x => Object.assign({ err: x.real - x.model }, x)).sort((a, b) => Math.abs(b.err) - Math.abs(a.err)).slice(0, 8);
      L.push('', '구간(8단계)별 어긋남이 가장 큰 곳 8개 (단계 번호 · 시뮬 → 로봇):');
      worst.forEach(x => L.push(' ' + x.n0 + '~' + x.n1 + '단계 · ' + x.model.toFixed(0) + ' → ' + x.real.toFixed(0) + 'ms (' + (x.err >= 0 ? '+' : '') + x.err.toFixed(0) + ') · Work모델 ' + x.w.toFixed(0) + 'ms · 쉬기 ' + x.p.toFixed(0) + 'ms'));
      const txt = L.join('\n'); AN.txt = txt; const pre = el('rbAnaPre'), bx = el('rbAnaBox'); if (pre) pre.textContent = txt; if (bx) bx.style.display = ''; { const adv = el('rbAdv'); if (adv) adv.open = true; }
      log('E 칸 시간 재기: 로봇 ' + totReal.toFixed(1) + '초 / 시뮬 ' + totalModel.toFixed(1) + '초');
      msg('✅ 끝났어요 — 로봇 <b>' + totReal.toFixed(1) + '초</b> / 시뮬 <b>' + totalModel.toFixed(1) + '초</b>. 아래 «📊 시간 어긋남 분석» 을 «📋 결과 복사» 해서 채팅에 붙여 주세요.');
      return { text: txt, totReal, totalModel, sol };
    } catch (e) { log('E 칸 시간 재기 실패: ' + (e && e.message || e)); msg('⚠ ' + String(e && e.message || e).replace(/</g, '&lt;')); return null; }
    finally { finished = true; busy = false; lvl.hold = false; park(); }      // E 칸을 실행하는 동안 로봇은 «컴퓨터 연결 모드» 를 벗어난다 → 다시 연결 모드로
  }
  /* ---------- ▶ 연결된 로봇도 함께 (공연 탭) ----------
     «RUNE» 로 로봇에 넣어 둔 코드 칸 E 를 USB 로 시작시킨다 (조종기 없이). 로봇은 도는 동안 8단계마다 «ST» 로 지난 시간을 알려 줘서 음악과의 차이를 볼 수 있다.
     끝나면(SE) 다시 컴퓨터 연결 모드로 돌아온다. 도는 중에는 USB 로 멈출 수 없다(전원을 끄거나 끝날 때까지). */
  let slotCb = null, slotRun = null, slotHooked = false;
  function finishE(stopped, confirmed = !!stopped) {
    if (!slotRun) return;
    const run = slotRun, cb = slotCb; if (run.stream && run.pairs >= 40) lsSet('robot_live_over', run.over.toFixed(2));      // 어떻게 끝나든 «단계 하나당 늦는 시간» 을 다음 재생에 쓴다 (코드 탭과 같은 값)
    clearTimeout(run.to); clearTimeout(run.first); clearTimeout(run.stopTimer);
    slotRun = slotCb = null; busy = false; lvl.hold = false;
    run.resolveStop?.(confirmed);
    if (cb) { try { cb({ end: true, stopped: !!stopped, requested: !!run.stop, failed: !!run.failed, unconfirmed: !confirmed }); } catch (e) { } }
    park();
  }
  async function stopRobot() {
    cancelLiveInput();
    const run = slotRun;
    if (run?.stop) return run.stop;
    if (run) {
      run.stop = new Promise(resolve => { run.resolveStop = resolve; });
      run.stopTimer = setTimeout(() => { if (slotRun === run) finishE(); }, 3000);
    }
    if (!run) {
      if (!link?.ready || !link.firmware) return false;
      try { await StudioUSB.bounded(link.stop(), 3500); return true; } catch (_) { return false; }
    }
    try { if (link?.ready) link.stop().catch(() => { if (slotRun === run) finishE(); }); }
    catch (_) { if (slotRun === run) finishE(); }
    return run.stop;
  }
  /* 로봇이 «RUNE» 을 받고 실제로 첫 동작을 시작하기까지 걸리는 시간(ms): LED 모양을 보여 주는 0.3초 + 통신. 진짜 로봇 3번 재서 338~377ms (2026-12-01).
     음악·시뮬은 이만큼 늦게 시작해서 로봇과 같은 순간에 출발하게 한다. 컴퓨터마다 달라서 숫자를 바꿔 쓸 수 있다(RobotUI.startLatency(숫자)). */
  const startLatency = v => { if (v != null) { try { localStorage.setItem('robot_start_ms', String(Math.max(0, Math.min(1500, Math.round(+v) || 0)))); } catch (e) { } } try { const x = localStorage.getItem('robot_start_ms'); return x == null || x === '' ? 80 : Math.max(0, +x); } catch (e) { return 80; } };      // 새 로봇 프로그램: 신호 → 출발 약 0.1초 이내(LED 모양을 건너뜀). 매번 «SS» 보고로 재서 조금씩 고쳐 간다
  const startLatencyFor = () => (fwSt === 'new' ? startLatency() : 650);      // 예전 로봇 프로그램은 LED 모양(0.3초) + 루프로 0.5~0.65초
  async function prepE() { if (!link || !link.ready || !info) throw new Error('로봇이 연결되어 있지 않아요'); await applyCal(false); }      // 깨우기 + 보정값 보내기를 미리 해 둔다 (시작 신호는 빨리 나가도록)
  async function runE(cb, opt) {
    if (calPending) throw new Error(chooseCal);
    if (!link || !link.ready || !info) throw new Error('로봇이 연결되어 있지 않아요');
    if (busy || active || slotRun) throw new Error('로봇이 다른 일을 하고 있어요');
    if (!slotHooked) { link.on('rx', l => { if (slotRun?.stream) return; const p = l.split(','); if (p[0] === 'SS' && slotRun) slotRun.seen = true; if (p[0] === 'SS' && slotRun && slotRun.sent) { const lat = performance.now() - slotRun.sent; slotRun.ss = lat; if (lat > 0 && lat < 1500 && fwSt === 'new') startLatency(Math.round(Math.abs(lat - startLatency()) > 120 ? lat : 0.5 * startLatency() + 0.5 * lat)); return; } if (p[0] !== 'ST' && p[0] !== 'SE' && p[0] !== 'SX') return; if (slotRun) slotRun.seen = true; const end = p[0] !== 'ST', stopped = p[0] === 'SX'; const cb = slotCb; if (end) slotCb = null; if (cb) { try { cb({ end, stopped, requested: !!slotRun?.stop, n: +(end ? p[2] : p[1]), ms: +(end ? p[3] : p[2]) }); } catch (e) { } } if (end) finishE(stopped, true); }); slotHooked = true; }      // SX = 로봇에서 멈춤 (공통검토 #82) · 끝(SE·SX)은 한 번만 알린다 — finishE 가 또 부르던 것 (공통검토 #131)
    busy = true; lvl.hold = true; clearInterval(hbTimer); slotCb = cb || null;
    try { if (!(opt && opt.skipCal)) await applyCal(false); } catch (e) { busy = false; lvl.hold = false; slotCb = null; throw e; }
    const run = slotRun = { t0: performance.now(), sent: performance.now(), seen: false, to: 0, first: 0 };      // RUNE 을 보내기 «전에» 만든다 — OK 와 SS 가 한꺼번에 오면 SS 를 놓쳐 15초 뒤 끝난 것으로 처리됐다 (공통검토 #83)
    try { await link.send('RUNE'); } catch (e) { if (slotRun === run) finishE(); throw new Error('로봇이 시작 신호에 답하지 않았어요. 실제 로봇을 확인해 주세요.'); }
    run.t0 = performance.now(); if (slotRun !== run) return run.t0;      // 보내는 사이 벌써 끝났으면(빈 E 칸·USB 뽑힘) 타이머를 걸지 않는다 (공통검토 #131)
    slotRun.to = setTimeout(finishE, 420000); slotRun.first = setTimeout(() => { if (slotRun && !slotRun.seen) finishE(); }, 15000); return slotRun.t0;      // 15초 안에 로봇이 아무 보고도 안 하면(E 칸이 비어 있는 등) 붙잡고 있지 않는다
  }
  let runTok = 0;      /* 시작 번호표 — 정지 완료를 기다리는 사이 ■ 중지·다시 실행을 누르면 앞 시작은 버린다 (공통검토 #168) */
  let liveInput=null;
  let inputHelloPending=false;
  function armInput(session){
    if(session.armed)return;
    session.armed=true;
    let last=Date.now(), missed=0;
    const timer=session.hb=setInterval(async()=>{
      if(session!==liveInput||!session.armed||inputHelloPending)return;
      inputHelloPending=true;
      const now=Date.now();
      try{
        if(now-last<8000 && await session.target.hello(900) && Date.now()-last<8000){last=now;missed=0;return;}
      }catch(_){}
      finally{inputHelloPending=false;}
      if(++missed<2 && Date.now()-last<8000)return;      /* 한 번 늦은 대답으로 기다리기를 끝내지 않는다 */
      if(session.armed && session.hb===timer)inputFailure(session,new Error("입력 대기 연결이 끊겼어요. 다시 실행해 주세요."));
    },2500);
  }
  function stopLiveInput(){
    if(!liveInput)return;
    const target=liveInput.target;
    runTok++;
    finishLocal();
    target.stop().catch(()=>{});
  }
  function cancelLiveInput(){
    if(!liveInput)return;
    clearInterval(liveInput.hb);
    liveInput.cancelled=true;
    liveInput=null;
    stopMotion(false);
  }
  function inputFailure(session,error){
    if(session!==liveInput)return;
    session.target.stop().catch(()=>{});
    stopLinkedPlayback(); finishLocal();
    warn('진짜 로봇에 보내다가 멈췄어요: '+String(error.message).replace(/</g,'&lt;'));
  }
  function endInputPhase(){
    const session=liveInput;
    session.phase.ended=true;
    if(!session.handlers.length){
      // Let the screen consume the final END before releasing the input session.
      session.screen.then(()=>{if(session===liveInput){liveInput=null;onFinish('로봇 실행이 끝났어요');}});
      return;
    }
    const sound=session.handlers.find(h=>h.input==='sound');
    const logo=session.handlers.some(h=>h.input==='logo');
    const command='ARM,'+(logo?'L':'')+(sound?'S,'+sound.thr:'');
    const target=session.target;
    target.send(command,true,1500,target.tok).catch(error=>inputFailure(session,error));
  }
  function onRobotInput(key){
    const session=liveInput;
    if(!session?.armed)return;
    const h=session.handlers.find(h=>h.input===(key==='L'?'logo':'sound'));
    if(!h)return;
    session.armed=false;
    clearInterval(session.hb);
    const phase={input:h.input,n:0,ended:false};
    session.events.push(phase);
    session.phase=phase;
    session.target.runTimedProgram(h.program,null,false,session.pins).catch(error=>inputFailure(session,error));
  }
    function buildProgram(list,initialDelay,home,longLines){
      const program=[{delay:initialDelay,lines:home?['H,0']:[],ms:home?5*(initialDelay+15):0}];
      let group=program[0], t=0;
      const times=[0], frames=[null];
      list.forEach((s,k)=>{

      const n = k + 1; times[n] = t; let l = null;
      frames[n] = { t: s.t, sp: s.sp, act: s.d ? s.d.filter(v => v !== 0).length : 0, mag: s.d ? Math.max(0, ...s.d.map(Math.abs)) : 0, ln: s.ln, ms: s.ms, delay: s.delay };
      if(s.neoWait)frames[n].neoWait=true;
      if (s.t === 'work') { l = 'W,' + n + ',' + s.d.map(fmt).join(',') + ',' + fmt(s.sp != null ? s.sp : 10); t += Math.max(s.ms, 30) / 1000; }
      else if (s.t === 'pause') { l = 'P,' + n + ',' + Math.round(s.ms); t += s.ms / 1000; }
      else if(s.t==='wait')l='U,'+n+','+(s.input==='logo'?'L':'S,'+s.thr);
      else if (s.t === 'home') { l = 'H,' + n; t += s.ms / 1000; }
      else if(s.mask||s.target){
        const packet=NeoPalette.packetLight(s);
        l=packet[0]+','+n+','+packet.slice(1);
      }
      else if (s.t === 'led') l = 'C,' + n + ',' + s.c.join(',');
      else if (s.t === 'bright' && Number(info?.ver) >= BRIGHT_FW) l = 'B,' + n + ',' + Math.min(255, Math.round(s.v));      /* 예전 로봇 코드는 B 를 모르니 보내지 않는다 (화면에서만 밝기가 바뀜) */
      else if (s.t === 'matrix') l = (s.loopMs?'R,':'M,') + n + ',' + StudioMatrix.packet(s).join(',');
      else if (s.t === 'neoanim') l = 'N,' + n + ',' + NeoPalette.packet(s.animation).join(',');
      if (l) {
        if (l.length > 88) longLines.push(s.ln + 1);
        if (s.delay != null && s.delay !== group.delay) {
          group = { delay: s.delay, lines: [], ms: 0 };
          program.push(group);
        }
        frames[n].group = program.length - 1;
        if(s.t==='wait')group.waits=true;
        (group.durations ??= {})[n] = s.ms || 0;
        group.lines.push(l);
        group.ms += s.ms || 0;
      }
    });
      times[list.length+1]=t;
      return {program,t,times,frames};
    }
  // USB 공연은 한 번에 E를 돌리지 않고 RUN을 기준으로 다음 구간의 빈 시간만 다시 계산한다.
  /* 로봇 프로그램 26121601 부터는 명령 사이에 20ms 를 쉬지 않는다 — 예전 프로그램은 명령마다 약 20ms 늦다 (2026-12-16 진짜 로봇 기록) */
  const fwNew = () => Number(info?.ver) >= 26121601;
  async function runConcert(clips, clock, report, cb, beforeGo) {
    if (busy || active || slotRun || calPending || !link?.ready || !info) throw Error('USB 준비를 확인해 주세요');
    const target=link, longLines=[], steps=[], boundaries=new Map();
    let estMs=0;
    for(const clip of clips){
      const part=parseMotion(clip.code,clip.delay,clip.scale);
      if(part.some(s=>s.mask||s.target)&&!(Number(info?.ver)>=26121503))throw Error(fwUpdateHint);
      if(part.cutLine || part.inputIssues?.length || part.duringIssues?.length)throw Error('공연 코드를 확인해 주세요');
      if(!part.length)continue;
      if(part.handlers?.length || part.some(s=>s.t==='wait'))throw Error('입력 대기는 공연에서 쓸 수 없어요');
      if(steps.length || clip.at>0){
        // 짧은 표식의 RUN이 도착해야 그 다음 대기 명령을 전송한다.
        const delay=part[0].delay??clip.delay;
        steps.push({t:'pause',ms:12,delay},{t:'pause',ms:Math.max(1,Math.round(clip.at-estMs-12)),delay});
        boundaries.set(steps.length,clip.at);
        estMs=Math.max(estMs+13,clip.at);
      }
      steps.push(...part.map(s=>({...s})));
      estMs+=part.reduce((sum,s)=>sum+(s.ms||0),0);
    }
    if(!steps.length)throw Error('공연 동작이 없어요');
    const {program,times,frames}=buildProgram(steps,steps[0].delay??clips[0].delay,false,longLines);
    if(longLines.length || program.some(g=>!g.lines.length || !Number.isInteger(g.delay)||g.delay<1||g.delay>100))
      throw Error('동작 길이와 속도를 확인해 주세요');
    // Use a fresh timeline for each clip, independent of earlier gaps.
    let shift=0;
    for(let i=1;i<=steps.length;i++){
      if(boundaries.has(i-1))shift=boundaries.get(i-1)-times[i]*1000;
      frames[i].plannedMs=times[i]*1000+shift;
    }
    /* 코드 탭의 «음악에 맞추기»(paceNew)와 같은 방법. 로봇은 단계마다 몇 ms 씩 더 써서 440단계인 Red Red 는 끝에서 1초쯤 늦었다 (2026-12-27 선생님).
       4초 앞까지만 보내 두고, 로봇이 «n번 시작» 을 알릴 때마다 음악과 견주어 아직 안 보낸 쉬기와 긴 동작을 조금씩 줄이거나 늘린다. */
    /* 첫 재생부터 맞아야 한다 — 배운 값이 없으면 진짜 로봇에서 본 값으로 시작한다 (Red Red 440단계 끝에서 약 1초 = 단계당 2.3ms). 8ms 로 어림잡으면 처음에 0.1초 앞서 갔다. */
    const prior=Math.max(0,Math.min(60,Number(lsGet('robot_live_over',''))||0))||(fwNew()?2.3:20), cut=[];
    const sumCut=(a,b)=>{let t=0;for(let i=a;i<b;i++)t+=cut[i]||0;return t;};
    const run=slotRun={stream:true,n:0,stamp:0,times,frames,lag:null,over:prior,raw:0,pairs:0,ms:0};
    run.track=r=>{
      const n=r.n, before=run.n, step=r.ms-run.ms;
      // 구간 사이의 기다림과 속도가 바뀌는 곳은 «단계 하나당 늦는 시간» 에 넣지 않는다.
      if(before && n===before+1 && !boundaries.has(before) && frames[n].group===frames[before].group){
        const extra=step+(cut[before]||0)-(times[n]-times[before])*1000;
        if(Math.abs(extra)<200){run.raw+=extra;run.pairs++;run.over=Math.max(0,Math.min(60,(run.raw+prior*10)/(run.pairs+10)));}
      }
      run.n=n;run.ms=r.ms;run.stamp=performance.now();
      const now=clock();
      // 구간 경계의 쉬기는 이미 음악에 맞춘 길이라, 앞 구간이 넘친 만큼만 늦은 것으로 본다.
      run.lag=!Number.isFinite(now)?null:boundaries.has(n)?Math.max(0,now-boundaries.get(n)):now-frames[n].plannedMs;
    };
    busy=true;lvl.hold=true;clearInterval(hbTimer);slotCb=cb;
    const current=()=>slotRun===run && !run.stop && target===link && target.ready;
    const fail=()=>{if(current()){run.failed=true;stopRobot();}};
    const pace={
      // 첫 색상과 동작을 함께 준비하되 구간 보정은 RUN이 도착한 뒤 계산한다.
      beforeGo,
      goAfter(lines){
        if(!beforeGo)return 1;
        const i=lines.findIndex(line=>boundaries.has(Number(line.split(',')[1])));
        return i<0?8:Math.min(8,i);
      },
      room(line){
        const n=Number(line.split(',')[1]);
        if(boundaries.has(n))return run.n===n-1;
        for(const k of boundaries.keys())if(k>run.n&&k<=n)return false;
        return n-run.n<12 || (times[n]-times[run.n||1])<PACE_AHEAD;
      },
      line(line){
        const n=Number(line.split(',')[1]);
        if(!current())throw Error('USB 중단');
        if(!boundaries.has(n)){
          const p=line.split(','), f=frames[n], from=run.n||1;
          if(p[0]!=='P' && p[0]!=='W' || f.neoWait || boundaries.has(n+1) || run.n && run.lag==null)return line;
          const behind=(run.lag||0)-sumCut(from,n)+run.over*(n-from+1);
          if(Math.abs(behind)>PACE_GIVEUP)return line;
          if(p[0]==='P'){      // 쉬기는 절반까지만(많이 밀렸으면 80%까지) 줄인다
            const ms=Number(p[2]), c=Math.round(Math.max(-ms*.5,Math.min(ms*(behind>300?.8:.5),behind)));
            if(Math.abs(c)<4)return line;
            cut[n]=c;return 'P,'+n+','+(ms-c);
          }
          const sp=Math.floor(Number(p[14])), tick=window.iterMs(f.delay||25,f.act);
          // 긴 동작은 한 칸(약 0.025초)만 바꿔도 눈에 띄지 않아 일찍 맞추고, 짧은 동작은 많이 밀렸을 때만 줄인다.
          const turn=sp>=8 && Math.abs(behind)>1.2*tick ? Math.sign(behind) : sp>=3 && behind>3*tick ? 1 : 0;
          if(!turn || !f.act)return line;
          cut[n]=turn*tick;return p.slice(0,14).join(',')+','+(sp-turn);
        }
        if(run.n!==n-1)throw Error('진행 신호 누락');
        const now=clock();
        if(!Number.isFinite(now))throw Error('음악 중단');
        const remaining=Math.round(boundaries.get(n)-now-Math.max(0,12-(performance.now()-run.stamp)));
        report(remaining);
        return 'P,'+n+','+Math.max(1,remaining);
      }
    };
    target.runTimedProgram(program,pace).then(ok=>{if(!ok)fail();},fail);
  }
  // Manual controls use the normal compiler and USB execution clock, without the
  // code editor's stop/restart sequence. Hold the lock through END, not just FIN.
  let padJob = null;
  function padReady() {
    if (!link?.ready || !info || checking) return '먼저 위에서 로봇을 연결해 주세요.';
    if (calPending) return chooseCal;
    if (busy || active || slotRun || checkBusy || writingFirmware || calInFlight || padJob)
      return '진행 중인 작업이 끝나면 다시 눌러 주세요.';
    return '';
  }
  function padFinish(message) {
    const job = padJob;
    if (!job) return;
    padJob = null;
    job.done(message);
  }
  function padCancel() {
    if (!padJob) return;
    runTok++;
    const sent = active && padJob.target === link && link.ready ? link.stop().catch(()=>{}) : null;
    stopLinkedPlayback();
    finishLocal();
    return sent;
  }
  async function padPlay(job) {
    const reason = padReady();
    if (reason || job.target !== link || !job.valid()) return job.done(reason || '연결을 다시 확인해 주세요.');
    if (hasInputCommands(job.code)) return job.done('입력을 기다리는 동작은 코드 탭에서 실행해 주세요.');
    padJob = job;
    try {
      if (!await beginRun({code:job.code, delay:job.delay || 20, screen:job.screen, pad:job}) && padJob === job)
        padFinish('동작을 시작하지 못했어요. 코드와 연결을 확인해 주세요.');
    } catch (e) {
      if (padJob === job) { padCancel(); tst(e.message); }
    }
  }
  async function beginRun(opt) { preparing++; try { return await beginRunNow(opt); } finally { preparing--; } }
  async function beginRunNow(opt) {
    if (padJob && opt?.pad !== padJob) return false;
    if (calPending) { tst(chooseCal); return false; }
    if (busy) { tst('로봇이 다른 일(프로그램 넣기·시간 재기·공연)을 하고 있어요 — 끝난 뒤에 다시 눌러 주세요'); return false; }      // 같은 USB 로 STOP·CAL·W 를 끼워 보내 진행 중인 일을 망가뜨렸다 (공통검토 #197)
    const my = ++runTok;
    opt = opt || {}; startScreen = opt.screen || null;
    const code = opt.code != null ? opt.code : $('#pText').value, delay = opt.delay || Number($('#pDelay').value) || 25, steps = parseMotion(code, delay);
    if (typeof lintBlock === 'function' && lintBlock(code,false,delay)) return false;
    const handlers=steps.handlers||[], hasInput=hasInputCommands(code), startMode=document.body.dataset.mode;
    const video = !hasInput && opt.code == null && musicOn() ? musVideo() : null;
    const request = video && musicRequest;
    if(hasInput&&!PH.userOff&&PH.on&&typeof phOff==='function')phOff(true);      /* 물리 모드가 기본이라 막으면 입력 블록을 못 돌렸다 — 물리 없이 실행 */
    if(hasInput&&Number(info?.ver)<INPUT_FW){warn(fwUpdateHint);return false;}
    if(!steps.length&&!handlers.length) { tst('실행할 동작이 아직 없어요. «⌨ 코드» 탭에서 블록을 넣은 뒤 다시 눌러요'); return false; }
    const allSteps=[...steps,...handlers.flatMap(h=>h.steps)];
    if(allSteps.some(s=>s.mask||s.target)&&!(Number(info?.ver)>=26121503)){warn(fwUpdateHint);return false;}
    if(allSteps.some(s=>s.loopMs||s.t==='neoanim'&&s.animation.ms>60000)&&!(Number(info?.ver)>=NeoPalette.duringFirmwareVersion)) {
      warn(fwUpdateHint); return false;
    }
    if (allSteps.some(s=>s.t==='matrix')&&!supportsMatrix()) { warn('5×5 표정·LED를 쓰려면 «보정»에서 로봇 프로그램을 새로 넣어요. 화면에서 먼저 보려면 실행 막대의 로봇 연결 실행을 꺼 주세요.'); return false; }
    const neoSteps=allSteps.filter(s=>s.t==='neoanim');
    { const need=Math.max(0,...neoSteps.map(s=>s.animation.k==='glow'?NeoPalette.glowFirmwareVersion:NeoPalette.animations[s.animation.k]?.fw||0)); if (need&&!(Number(info?.ver)>=need)) { warn(fwUpdateHint); return false; } }
    if (neoSteps.some(s=>NeoPalette.hasTiming(s.animation))&&!(Number(info?.ver)>=NeoPalette.timingFirmwareVersion)) { warn(fwUpdateHint); return false; }
    if (neoSteps.length&&!(Number(info?.ver)>=NeoPalette.firmwareVersion)) { warn(fwUpdateHint); return false; }
    if (parked) { try { await wake(); } catch (_) { } if (my !== runTok) return false; }      // 대기 중이면 먼저 깨운다 — «나 여기 있어요» 신호도 다시 켠다 (공통검토 #197)
    cancelLiveInput();
    if (opt.pad) {
      if (padJob !== opt.pad || !opt.pad.valid() || opt.pad.target !== link || active || slotRun || busy) return false;
    } else try { await link.stop(); } catch (_) { return false; }      // 지난번 실행이 남긴 줄(대기열)을 비운다 — 안 그러면 «ERR,FULL» 로 멈춘다
    if (my !== runTok || !link || !link.ready || (hasInput && document.body.dataset.mode!==startMode)) return false;
    const msgs = opt.code != null ? [] : precheck(code, steps); warn(''); if(msgs.length)tst(msgs[0]);
    const firstDelay = steps.find(s => s.delay != null)?.delay ?? delay;
    const validDelay = d => Number.isInteger(d) && d >= 1 && d <= 100;
    if (!validDelay(firstDelay) || allSteps.some(s => s.delay != null && !validDelay(s.delay))) {
      warn('진짜 로봇에서 delay는 1~100ms로 입력해 주세요.');
      return false;
    }
    const longLines=[];
    const {program,t,times,frames}=buildProgram(steps,firstDelay,true,longLines);
    const liveHandlers=handlers.map(h=>({...h,program:buildProgram(h.steps,h.steps.find(s=>s.delay!=null)?.delay??steps.endDelay,false,longLines).program}));
    Tn=times; Fe=frames; nSteps=steps.length; AN={rep:[],delay};
    AN.delay = program.map(segment => segment.delay).filter((value, i, values) => values.indexOf(value) === i).join(' / ');
    if (longLines.length) { warn('이 줄은 글자가 너무 길어서 진짜 로봇에 보낼 수 없어요: ' + longLines.slice(0, 5).join(', ') + '번 (숫자를 정수로 써 보세요)'); return false; }
    if (opt.pad) opt.pad.frames = frames;
    try { await applyCal(false); } catch (e) { warn('로봇이 응답하지 않아요: ' + String(e.message).replace(/</g, '&lt;')); return false; }       // 화면의 보정값 = 로봇이 쓸 값
    if (my !== runTok || (hasInput && document.body.dataset.mode!==startMode)) return false;
    if (opt.pad && (opt.pad !== padJob || !opt.pad.valid() || opt.pad.target !== link || slotRun || busy || active || calPending)) return false;
    if (!opt.pad && opt.code == null) {
      stopMotion(false);
      PH.run = null; PH.paused = false; RUNPOS.active = false; RUNLN = null;
    }
    active = true; anchor = null; pendingStart = true; lateCount = 0; stat('● 진짜 로봇에 보내는 중… (' + steps.length + '단계)', 'wait'); log('실행 시작: ' + steps.length + '단계, 예상 ' + t.toFixed(1) + '초, delay ' + delay);
    const target = link;
    SY = null;
    const pins={mask:3};
    if(hasInput){
      const phase={n:0,ended:false};
      const session=liveInput={target,pins,handlers:liveHandlers,start:phase,phase,events:[],armed:false,
        trigger(input){
          if(target.mock)return target.mockRobot.trigger(input==='logo'?'L':'S')||(!session.armed&&inputRun?.inHandler?false:undefined);
          tst(input==='logo'?'로봇의 로고를 눌러 주세요':'로봇 가까이에서 큰 소리를 내 주세요');
        }};
      pendingStart=false;
      session.screen=runInputMotion(code,steps,session);
      session.screen.catch(error=>inputFailure(session,error));
    }
    const pace = video ? paceNew() : null;
    if(pace){
      pace.beforeGo=async()=>{
        const lead=await window.waitMusicStart(video,()=>request===musicRequest && my===runTok && target===link && target.ready && active && el('pText').value===code);
        if(!(lead>0))return;
        const check=()=>{
          if(my!==runTok || target!==link || !active || SY!==pace || !el('musOn').checked ||
             MUS.vidOn || MUS.kPaused || MUS.screenStart?.paused || (PH.run && PH.paused))return;
          try{ if(MUS.yt.getPlayerState()===1 && MUS.yt.getCurrentTime()>0 && MUS.yt.getVideoData?.()?.video_id===video.id)return; }catch(e){}
          el('pStop').click();
          const msg='음악이 늦어서 멈췄어요. 다시 «실행»을 눌러요';
          musMsg(msg,true); tst(msg);
        };
        const fallback=setTimeout(check,lead+5*(program[0].delay+15)+3000);
        pace.onLeadPlay=()=>{ clearTimeout(fallback); setTimeout(check,800); };
      };
    }
    target.runTimedProgram(program, pace, !!opt.pad, pins).then(ok => { if (ok) log('모든 단계를 로봇에 보냈어요'); }).catch(e => {
      if (my !== runTok || target !== link) return;
      target.stop().catch(() => {});
      log('보내기 실패: ' + e.message); stopLinkedPlayback(); finishLocal();
      warn('진짜 로봇에 보내다가 멈췄어요: ' + String(e.message).replace(/</g, '&lt;'));
    });
    return true;
  }
  /* ---------- 🎵 유튜브 음악에 맞추기 (코드 탭 «진짜 로봇도 함께») ----------
     로봇은 단계를 하나 할 때마다 몇 ms 씩 늦어져서 뒤로 갈수록 유튜브보다 밀렸다 (2026-12-10 선생님, Red Red).
     로봇이 «n번 단계 시작» 이라고 알릴 때 음악 시각과 견주고, 아직 안 보낸 쉬기를 그만큼 줄인다(로봇이 빠르면 늘린다).
     쉬기가 없는 곳에서 많이 밀렸으면 긴 동작을 한 칸 빠르게 한다. 음악이 없으면 아무것도 바꾸지 않는다. */
  let SY = null, musRef = null;
  const PACE_AHEAD = 4, PACE_GIVEUP = 3000;      /* 앞서 보내는 시간(초) · 이보다 크게(ms) 어긋나면(광고 등) 따라가지 않는다 */
  function musicOn() { try { return document.body.dataset.mode === 'code' && !!musVideo() && MUS.badId!==musVideo().id && $('#musOn').checked && (window.PLAYSPEED || 1) === 1 && /^https?:$/.test(location.protocol); } catch (_) { return false; } }
  function paceNew() {
    const over = Number(lsGet('robot_live_over', '')) || 0;      /* 지난번에 잰 «단계 하나당 늦는 시간»(ms) */
    SY = { cut: [], over: Math.max(0, Math.min(60, over)), n: 0, lag: null, t0: null, first: null };
    const prior = SY.over || 8, me = SY, sumCut = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += me.cut[i] || 0; return s; };
    me.done = n => sumCut(1, n);
    me.run = n => {
      const now = performance.now(); if (me.t0 == null) { me.t0 = now; me.first = n; }
      me.n = n; me.lag = null;
      const raw = now - me.t0 + sumCut(me.first, n) - (Tn[n] - Tn[me.first]) * 1000, k = n - me.first;      /* 고치지 않았다면 밀렸을 시간 */
      me.over = Math.max(0, Math.min(60, (raw + prior * 20) / (k + 20)));      /* 처음 몇 단계만 보고 크게 잡지 않게 */
      let ref = null; try { if (MUS.active && musRef) { ref = musRef(); if (!MUS.vidOn) ref = null; } } catch (_) { ref = null; }
      if (ref != null) me.lag = (ref - Tn[n]) * 1000;
    };
    me.room = l => { const n = +l.split(',')[1]; return !Number.isFinite(n) || n - me.n < 12 || Tn[n] - Tn[me.n || 1] < PACE_AHEAD; };
    me.line = l => {
      const p = l.split(','), n = +p[1]; if (p[0] !== 'P' && p[0] !== 'W') return l;
      if (Fe[n]?.neoWait) return l;
      if (me.n && me.lag == null) return l;      /* 음악이 아직 안 나오거나 끊겼으면 그대로 */
      const behind = (me.lag || 0) - sumCut(me.n || 1, n) + me.over * (n - (me.n || 1) + 1);
      if (Math.abs(behind) > PACE_GIVEUP) return l;
      if (p[0] === 'P') {
        const ms = +p[2], c = Math.round(Math.max(-ms * .5, Math.min(ms * (behind > 300 ? .8 : .5), behind))); if (Math.abs(c) < 4) return l;      /* 쉬기는 절반까지만(많이 밀렸으면 80%까지) 줄인다 */
        me.cut[n] = c; return 'P,' + n + ',' + (ms - c);
      }
      const sp = Math.floor(+p[14]), act = p.slice(2, 14).filter(v => +v !== 0).length, it = window.iterMs ? window.iterMs(Fe[n]?.delay || 25, act) : 28;
      if (sp >= 3 && behind > 3 * it) { me.cut[n] = it; return p.slice(0, 14).join(',') + ',' + (sp - 1); }
      return l;
    };
    return me;
  }
  function onRun(r) {
    if(liveInput){
      if(r.n===0)return;
      liveInput.phase.n=r.n;
      stat('● 로봇 실행 중','ok');
      return;
    }
    if (active && r.n >= 1) {
      const group = Fe[r.n]?.group;
      if (group !== AN.group) {
        const start = performance.now() - r.ms;
        AN.start ??= start;
        AN.offset = start - AN.start;
        AN.group = group;
      }
      AN.rep.push({ n: r.n, ms: r.ms + (AN.offset || 0) + (SY ? SY.done(r.n) : 0) });      /* 음악에 맞추려고 줄인 만큼은 되돌려 «원래 늦는 정도» 를 잰다 */
    }
    if (!active || r.n < 1) return;
    anchor = { n: r.n, t: performance.now() };
    stat('● 로봇 실행 중 ' + r.n + '/' + nSteps + (lateCount ? ' ⚠ 밀림 ' + lateCount + '번' : ''), 'ok');
    if (pendingStart && r.n >= 1) { pendingStart = false; if (startScreen) { const f = startScreen; startScreen = null; f(); } else { passthrough = true; try { el('pRun').click(); } finally { passthrough = false; } } }   // 로봇이 첫 단계를 시작하면 화면 로봇도 시작
    if (padJob) padJob.line(padJob.frames?.[r.n]?.ln);
    if (SY) SY.run(r.n);
  }
  function finishLocal(message) { padFinish(message || "동작이 중단됐어요."); cancelLiveInput(); active = false; anchor = null; pendingStart = false; if (info) connectedStat(); updateSteps(); }
  function onFinish(msg) { if (!active && !pendingStart) return; if (SY && SY.n - SY.first >= 40) lsSet('robot_live_over', SY.over.toFixed(2)); finishLocal(msg); tst(msg); log(msg + (lateCount ? ' (밀림 ' + lateCount + '번)' : '')); }
  /* 화면 로봇이 따라가는 시계: 로봇이 «n번 단계 시작» 이라고 알려 준 시각 + 그 뒤 흐른 시간 */
  function clock() {
    if (!active || !anchor) return null; const a = Tn[anchor.n], b = Tn[anchor.n + 1], cut = (SY?.cut[anchor.n] || 0) / 1000, e = (performance.now() - anchor.t) / 1000 * (cut && b - a > cut ? (b - a) / (b - a - cut) : 1);      /* 줄이거나 늘린 단계는 화면도 그 빠르기로 */

    return b != null ? Math.min(a + e, b) : a + e;
  }

  /* ---------- 따라 하기(마법사): 허리 → 허벅지 → 무릎 → 점검 자세 → 저장 ---------- */
  const JIDX = { 0: [2, 5, 8, 11], 1: [1, 4, 7, 10], 2: [0, 3, 6, 9] };            // 관절별 서보 번호(0부터): 허리·허벅지·무릎
  let wiz = -1; const hl = new Map();
  function unhighlight() { hl.forEach((o, m) => { m.emissive.setHex(o.e); m.emissiveIntensity = o.i; }); hl.clear(); }
  window.__calRehl = () => { hl.forEach((o, m) => { m.emissive.setHex(0xff9500); m.emissiveIntensity = 0.95; }); };      // 색을 바꾸면(applyLook) 강조가 지워져서 다시 켠다 (공통검토 #144)
  function highlight(j) {                                                              // 화면 로봇에서 이번에 맞추는 관절을 노랗게 빛나게
    unhighlight(); if (j == null || j === 'all' || typeof items === 'undefined') return;
    items.forEach(it => { if (!legTagOf(it.name) || legGroup(it.name) !== j) return;
      it.obj.traverse(c => { const m = c.isMesh && c.material; if (m && m.emissive && !hl.has(m)) { hl.set(m, { e: m.emissive.getHex(), i: m.emissiveIntensity }); m.emissive.setHex(0xff9500); m.emissiveIntensity = 0.95; } }); });
  }
  function setView(v) { const vs = el('viewSel'); if (vs) { vs.value = v; vs.dispatchEvent(new Event('change')); } }
  const followOn = () => { const f = el('calFollow'); return !!(f && f.checked); };
  const refCal = () => { const b = typeof baseGet === 'function' ? baseGet() : null; return b ? b.cal.map(Number) : STD; };    // 화면 로봇의 «기본 자세» 기준 = 지정해 둔 값(없으면 표준값)
  const calD = () => { const r = refCal(); return cal.map((v, i) => v - r[i]); };                                    // 지금 서보 값 → 화면 로봇 자세(Work 변화값)
  function showBase() { try { if (typeof stopMotion === 'function') stopMotion(); if ((typeof PH === 'undefined' || !PH.on) && typeof applyD === 'function') applyD(followOn() ? calD() : new Array(12).fill(0)); } catch (_) { } }
  /* 물리 모드는 화면 로봇의 자세를 붙잡는다 — 탭을 옮긴 뒤 늦게 켜진 경우까지 보정 탭에서는 끈다 */
  function physRelease() { try { if (!active && typeof MODE !== 'undefined' && MODE.cur === 'robot' && typeof PH !== 'undefined' && PH.on) { stopMotion(); phOff(true); PH.run = null; } } catch (_) { } }
  function followScreen() { physRelease(); if (!followOn() || active || typeof applyD !== 'function' || typeof MODE === 'undefined' || MODE.cur !== 'robot' || (typeof PH !== 'undefined' && PH.on)) return; try { applyD(calD()); } catch (_) { } }
  const CHECK_CODE = () => {                                                           // 점검 자세: 앉기 · 앞다리 하나씩 들기 · 벌려 서기 — 3초씩 멈춰 줌
    const up = (a, b) => a + '\nbasic.pause(3000)\n' + b + '\nbasic.pause(800)\n';
    return up('Work(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 10)', 'Work(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 10)')
      + up('Work(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 5)', 'Work(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 5)')
      + up('Work(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5)', 'Work(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5)')
      + (typeof MACROS !== 'undefined' && MACROS['서서 벌리기'] ? MACROS['서서 벌리기'] + '\nbasic.pause(800)\n' : '');
  };
  const WIZ = [
    { t: '준비', joint: null, view: 'iso', html: '화면의 3D 로봇이 <b>목표 모양(기본 자세)</b>이에요. 진짜 로봇을 이 모양과 똑같이 맞춰요.<br>① 서보 전원(배터리) 켜기 ② 로봇을 <b>손으로 받치거나 다리가 걸리지 않는 곳</b>에 두기 ③ 아래 단추 누르기<br><small>허리·허벅지·무릎 규칙은 다음 단계에서 하나씩 알려 줘요 · 서보 혼 한 칸은 18°예요. 목표에 가깝게 끼우고 화면에서 보정해요</small><br><button id="calWizGo" type="button">🤖 로봇을 기본 자세로 서게 하기</button>', enter: () => showBase() },
    { t: '허리 맞추기', joint: 0, view: 'top', html: '노랗게 빛나는 <b>허리</b>(4개)를 맞춰요 — <b>위에서 본</b> 화면과 비교<br>• 오른쪽 다리 2개: 몸통과 <b>직각</b> · 왼쪽 다리 2개: <b>45°씩 벌려</b> 앞·뒤로<br><small>다리 방향 = 허벅지 서보 위 나사 → 무릎 서보 아래 나사 · <span class="wOn">다리를 끌거나 숫자를 바꾸면 로봇이 바로 움직여요</span><span class="wOff">⚠ 로봇이 연결되어 있지 않아요. 맨 위 «연결»을 눌러요</span></small>', enter: () => showBase() },
    { t: '허벅지 맞추기', joint: 1, view: 'side', html: '노랗게 빛나는 <b>허벅지</b>(4개)를 맞춰요 — <b>옆에서 보기</b><br>허벅지 서보 <b>위쪽 나사</b>와 무릎 서보 <b>아래쪽 나사</b>가 <b>같은 높이</b>가 되게', enter: () => showBase() },
    { t: '무릎 맞추기', joint: 2, view: 'side', html: '노랗게 빛나는 <b>무릎</b>(4개)을 맞춰요 — <b>옆에서 보기</b><br>아랫다리가 바닥과 <b>수직</b>, 발 4개가 모두 바닥에 닿게<br><small>오른쪽 위 수평계가 «수평이에요 ✔»(±3°)면 합격</small>', enter: () => showBase() },
    { t: '점검 자세 보기', joint: null, view: 'iso', html: '로봇이 <b>앉기 → 앞다리 들기 → 벌려 서기</b>를 3초씩 해요. 화면 로봇과 <b>같은 모양인지</b> 봐요.<br><small>다르면 «◀ 이전»으로 돌아가 그 관절을 다시 맞춰요</small><br><button id="calWizCheck" type="button">▶ 점검 자세 보기</button> <span id="calWizCheckMsg"></span>', enter: () => showBase() },
    { t: '저장하기', joint: 'all', view: 'iso', html: '아래 칸에 <b>로봇 이름</b>을 적어요.<br>«💾 이 로봇 값 저장» → <b>«🤖 로봇에 굽기»</b><br><small>전원을 껐다 켜도 이 자세로 시작해요 · 다음은 «⌨ 코드» 탭</small>', enter: () => { const n = el('calName'); if (n) n.focus(); } },      // 저장 칸의 위치와 버튼 이름을 알려 줘요.
  ];
  function wizShow() {
    const S = WIZ[wiz]; el('calWiz').style.display = '';
    el('calWizT').textContent = '(' + (wiz + 1) + '/' + WIZ.length + ') ' + S.t; el('calWizB').innerHTML = S.html;
    document.querySelectorAll('#calGrid [data-j]').forEach(n => { n.style.display = S.joint === 'all' || +n.dataset.j === S.joint ? '' : 'none'; });
    document.querySelectorAll('#calGrid .calLegH').forEach(h => { h.style.display = S.joint == null ? 'none' : ''; });
    document.querySelectorAll('#calGrid .calLeg').forEach(g => { g.style.display = S.joint == null ? 'none' : ''; });
    highlight(S.joint); if (S.view) setView(S.view); if (S.enter) S.enter();
    el('calWizPrev').disabled = wiz === 0; el('calWizNext').textContent = wiz === WIZ.length - 1 ? '끝내기 ✔' : '다음 ▶';
    const go = el('calWizGo'); if (go) go.onclick = () => { if (link && link.ready && info) { applyCal(true).then(() => tst('로봇이 기본 자세로 섰어요')).catch(e => tst('로봇이 응답하지 않아요')); } else tst('먼저 맨 위 «연결» 을 해 주세요 (연결 없이도 숫자는 바꿔 볼 수 있어요)'); };
    const ck = el('calWizCheck'); if (ck) ck.onclick = runCheck;
  }
  function wizStart() { const nb = el('calNumBox'); if (nb) nb.open = true; wiz = 0; delete el('calWiz').dataset.done; el('calWizBtn').style.display = 'none'; wizShow(); }
  function wizEnd(done) { if (checkTimer || checkBusy) el('pStop').click();      // 점검 자세가 뒤에서 계속 움직여 보정이 막혔다
    clearInterval(checkTimer); checkTimer = 0; if (done && wiz === WIZ.length - 1) { if (link?.ready && info) el('calWiz').dataset.done = '1'; markDone(el('calName').value.trim()); updateSteps(); } wiz = -1; unhighlight(); el('calWiz').style.display = 'none'; el('calWizBtn').style.display = ''; document.querySelectorAll('#calGrid [data-j],#calGrid .calLegH,#calGrid .calLeg').forEach(n => { n.style.display = ''; }); }
  let checkBusy = false, checkTimer = 0;
  async function runCheck() {
    if (!link || !link.ready || !info) { tst('먼저 맨 위 «연결» 을 해 주세요'); return; }
    if (active || busy || checkBusy) { tst('이미 실행 중이에요'); return; }      // 0.7초 준비 동안 연타하면 두 번 들어갔다 (공통검토 #197)
    checkBusy = true; clearInterval(checkTimer); const m0 = el('calWizCheckMsg'); if (m0) m0.textContent = '실행 준비 중…';
    try { const code = CHECK_CODE();
      const ok = await beginRun({ code, delay: 20, screen: () => { if (typeof runMotion === 'function') runMotion(code, 20); } });
      if (!ok) { if (m0) m0.textContent = '실행을 시작하지 못했어요 — 연결과 배터리를 확인하고 다시 눌러 주세요'; return; }      // 못 움직였는데 «끝났어요» 가 떴다 (공통검토 #197)
      if (m0) m0.textContent = '실행 중…';
      checkTimer = setInterval(() => { if (!active) { clearInterval(checkTimer); checkTimer = 0; const m = el('calWizCheckMsg'); if (m) m.textContent = '끝났어요. 화면과 같은 모양이었나요?'; } }, 500); }
    finally { checkBusy = false; }
  }

  /* ---------- 화면 로봇의 관절을 끌어서 맞추기 (화면 로봇은 기준으로 고정, 끌면 진짜 로봇의 그 서보 값이 바뀐다) ---------- */
  const BASE = 'robot_cal_base';                                                      // «이 컴퓨터의 기본 자세로 지정» 한 값
  const baseGet = () => { const b = lsGet(BASE, null); return b && Array.isArray(b.cal) && b.cal.length === 12 ? b : null; };
  let dr = null, pushing = false, pushAgain = false, hovT = 0, lab = null;
  const dragOn = () => { return !calPending && typeof MODE !== 'undefined' && MODE.cur === 'robot' && !active && !(typeof DEV !== 'undefined' && DEV); };
  async function pushCal() {                                                           // 진짜 로봇에 지금 값을 보낸다 — 앞의 것이 끝나야 다음 것을 보내서 저절로 간격이 생긴다
    if (!link || !link.ready || !info || active || busy) return;
    if (pushing) { pushAgain = true; return; }
    pushing = true;
    try { do { pushAgain = false; await applyCal(true); } while (pushAgain && !busy && link?.ready); }
    catch (e) { log('보정값 보내기 실패: ' + (e && e.message || e)); }
    finally { pushing = false; }
  }
  function highlightLeg(tag, j) {
    unhighlight(); if (typeof items === 'undefined') return;
    items.forEach(it => { if (legTagOf(it.name) !== tag || legGroup(it.name) !== j) return;
      it.obj.traverse(c => { const m = c.isMesh && c.material; if (m && m.emissive && !hl.has(m)) { hl.set(m, { e: m.emissive.getHex(), i: m.emissiveIntensity }); m.emissive.setHex(0xff9500); m.emissiveIntensity = 0.95; } }); });
  }
  function pickJoint(e) {
    if (typeof items === 'undefined' || typeof camera === 'undefined' || typeof THREE === 'undefined') return null;
    const cv = renderer.domElement, r = cv.getBoundingClientRect(), rc = new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const objs = items.filter(i => i.obj.visible && legTagOf(i.name)).map(i => i.obj);
    const h = rc.intersectObjects(objs, true).find(x => x.object.userData.item && legTagOf(x.object.userData.item.name)); if (!h) return null;
    const nm = h.object.userData.item.name, tag = legTagOf(nm), j = legGroup(nm); return { tag, j, i: JAXES[tag].m[j], hit: h };
  }
  function labelShow(e, p, extra) {
    if (!lab) { lab = document.createElement('div'); lab.style.cssText = 'position:fixed;z-index:60;pointer-events:none;background:#101726ee;border:1px solid #ff9500;color:#fff;border-radius:7px;padding:4px 8px;font-size:13px;white-space:nowrap'; document.body.appendChild(lab); }
    lab.innerHTML = '<b>' + p.tag + ' ' + JOINT[p.j] + '</b> (서보 ' + (p.i + 1) + ') · ' + Math.round(cal[p.i]) + '°' + (extra ? ' ' + extra : '');
    lab.style.display = '';
    lab.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - lab.offsetWidth - 8)) + 'px';
    lab.style.top = Math.max(8, Math.min(e.clientY + 14, innerHeight - lab.offsetHeight - 8)) + 'px';
  }
  function labelHide() { if (lab) lab.style.display = 'none'; }
  /* 마우스 끌기 → 서보 각도: index.html 의 legDragStart 를 코드 탭과 같이 쓴다 (잡은 곳이 화면에서 마우스를 따라온다) */
  function dragInit() {
    const cvs = renderer && renderer.domElement; if (!cvs) return;
    cvs.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !dragOn()) return;
      if (typeof PH !== 'undefined' && PH.on) followScreen();      // 끌기 전에 물리를 놓고 지금 보정 자세로
      if (!followOn() && typeof curD !== 'undefined' && curD.some(v => Math.abs(v) > 1e-6) && (typeof PH === 'undefined' || !PH.on)) showBase();   // 끌기 전에 화면 로봇을 기준 자세로
      const p = pickJoint(e); if (!p) return;
      e.stopImmediatePropagation(); e.preventDefault(); try { cvs.setPointerCapture(e.pointerId); } catch (_) { }
      hintFollow(); const rot = legDragStart(p.i, p.hit, e.clientX, e.clientY, -cal[p.i], 180 - cal[p.i]); if (!rot) return; dr = { p, v0: cal[p.i], rot }; highlightLeg(p.tag, p.j); labelShow(e, p, '잡은 곳이 마우스를 따라와요');
      if (!(link && link.ready && info)) tst('로봇이 연결돼 있지 않아서 값만 바뀌어요');
    }, true);
    cvs.addEventListener('pointermove', e => {
      if (dr) {
        if (typeof angFocus !== 'undefined') angFocus = { tag: dr.p.tag, t: performance.now() };
        const k = e.shiftKey ? 0.25 : 1; let v = Math.round(dr.v0 + dr.rot.move(e.clientX, e.clientY, k)); v = Math.max(0, Math.min(180, v));
        if (v !== cal[dr.p.i]) { cal[dr.p.i] = v; paintCal(); persist(); pushCal(); }
        labelShow(e, dr.p, (v - STD[dr.p.i] ? '(기본 ' + STD[dr.p.i] + '° 에서 ' + (v > STD[dr.p.i] ? '+' : '') + (v - STD[dr.p.i]) + ')' : '')); return;
      }
      if (e.buttons || !dragOn()) { labelHide(); return; }
      const now = performance.now(); if (now - hovT < 60) return; hovT = now;
      const p = pickJoint(e); cvs.style.cursor = p ? 'grab' : '';
      if (p) { labelShow(e, p, '— 끌어서 바꾸기'); if (wiz < 0) highlightLeg(p.tag, p.j); } else { labelHide(); if (wiz < 0) unhighlight(); }
    });
    const end = () => { if (!dr) return; dr = null; groundRelease(); labelHide(); if (wiz < 0) unhighlight(); persist(); pushCal(); };
    cvs.addEventListener('pointerup', end); cvs.addEventListener('pointercancel', end); cvs.addEventListener('pointerleave', () => { if (!dr) { labelHide(); if (wiz < 0) unhighlight(); } });
    el('calFollow').onchange = () => { if (typeof stopMotion === 'function') stopMotion(); showBase(); tst(followOn() ? '화면 로봇도 같이 움직여요 (방향 확인용)' : '화면 로봇은 목표 모양으로 고정돼요'); };
  }

  async function downloadHex() {
    const b = el('calHex'); if (b.dataset.busy) return; b.dataset.busy = '1';
    try {
      const m = await import(RL_URL); const r = await fetch('show-preview/robot_firmware.hex?' + Date.now()); if (!r.ok) throw new Error('robot_firmware.hex 파일을 찾지 못했어요');
      const cr = cal.map(v => Math.max(0, Math.min(180, Math.round(+v)))); let out = m.RobotLink.patchCal(await r.text(), cr);
      try { const p = await m.RobotLink.patchSource(out, f => { if (typeof f['main.ts'] === 'string') f['main.ts'] = srcCal(f['main.ts'], cr); }); if (p) out = p; } catch (e) { log('원본 코드에 보정값 넣기 건너뜀: ' + (e && e.message || e)); }      // MakeCode 로 열어도 맞춘 보정값이 보이게 — 코드 칸은 건드리지 않는다 (공통검토 #173)
      if (window.TeamNo) out = await window.TeamNo.patch(out);
      const nm = ((el('calName').value || '').trim() || '내로봇').replace(/[^0-9A-Za-z가-힣_-]/g, '_');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out], { type: 'application/octet-stream' })); a.download = '로봇프로그램_' + nm + '.hex'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      updateSteps.hex = true; updateSteps(); tst('«로봇프로그램_' + nm + '.hex» 를 내려받았어요'); log('보정값이 들어간 hex 내려받음: ' + calLine());
    } catch (e) { tst('hex 를 만들지 못했어요: ' + (e && e.message || e)); log('hex 만들기 실패: ' + (e && e.message || e)); }
    finally { delete b.dataset.busy; }
  }

  /* ---------- «기본 자세로 지정» ---------- */
  function baseMsg() {
    const box = el('calBase'); if (!box) return; const b = baseGet();
    if (!b) { box.innerHTML = '아직 저장한 기본 자세가 없어요.'; return; }
    const nm = String(b.name || '내 로봇').replace(/</g, '&lt;');
    if (same(cal, b.cal)) box.innerHTML = '<b style="color:#9be3b8">✔ «' + nm + '» 이름으로 저장돼 있어요</b>';      // 저장 경고는 맨 위 한 줄로 모았다 (공통검토 #68)
    else box.innerHTML = '<b style="color:#ffcf6a">⚠ 저장해 둔 값(«' + nm + '»)과 달라졌어요.</b> <button id="calBaseUndo" type="button" title="저장한 자세로 돌아갈 때 값을 불러와 연결된 로봇에도 적용해요.">저장한 자세로 돌아가기</button>';
    const u = el('calBaseUndo'); if (u) u.onclick = () => { cal = b.cal.map(Number); if (b.name) { el('calName').value = b.name; } foundCal=null; paintCal(); syncName(); pushCal(); tst('저장한 기본 자세를 불러왔어요'); };
  }
  function setBase() {
    let name = (el('calName').value || '').trim(); const old = baseGet();
    if (!name) { name = (prompt('이 로봇의 이름을 적어 주세요 (예: 1모둠)', old && old.name || '') || '').trim(); if (!name) { tst('이름을 적어야 저장할 수 있어요'); return; } el('calName').value = name; syncName(); }
    const all = savedAll(), existing=combined()[name];
    if (existing && !same(existing.cal, cal)) {      // 같은 이름에 다른 값 — 새 로봇을 예전 로봇 이름에 덮어쓰는 실수를 막는다 (2026-12-03)
      const was = devAll()[name], id = (link && link.ready && link.deviceId) || '', other = was && id && was !== id;
      if (!confirm('«' + name + '» 로봇 값이 이미 있어요' + (other ? ' (그때와 다른 마이크로비트)' : '') + ' — 지금 값으로 덮어쓸까요?\n⚠ 새 로봇이면 [취소] 를 누르고 이름 칸에 새 이름(예: 로봇3)을 적어요')) { tst('저장하지 않았어요 — 새 로봇이면 이름 칸에 새 이름을 적어요'); try { el('calName').focus(); el('calName').select(); } catch (e) { } return; }
    }
    all[name] = { cal: cal.slice(), saved: Date.now() }; if (!lsSet(SK, all)) { storageHelp(); return; }
    usedCal(name,all[name]); refreshList(name); devRemember(name); calNewPaint();
    saveClass(name,all[name].cal,existing?.cal);
    if (!lsSet(BASE, { name, cal: cal.slice(), at: Date.now() })) { storageHelp(); return; } if (!markDone(name)) return; updateSteps(); persist(); paintCal();
    tst('«' + name + '» 이름으로 저장했어요' + (window.classLink?.()?'':' (이 브라우저에만 있어요 — 파일은 맨 위 «💾 저장»)') + ' · 화면 로봇도 기본 자세로 돌아와요'); log('기본 자세 지정: ' + name);
  }

  /* ---------- 각도 상자(화면 로봇 위 «M# Δ 값 °») — «연결» 탭에서는 진짜 로봇 서보 각도를 보이고 바꾼다 ---------- */
  let angPend = null;
  const hintFollow = () => { if (!hintFollow.done && !followOn()) { hintFollow.done = true; tst('화면 로봇은 고정돼 있어요. 같이 움직이게 하려면 «🔄 화면 로봇도 같이 움직이기» 를 켜세요'); } };
  const angApply = () => { if (calPending || !angPend) return; const { m, v } = angPend; angPend = null; cal[m] = v; hintFollow(); paintCal(); persist(); pushCal(); };
  const angHook = {
    on: () => typeof MODE !== 'undefined' && MODE.cur === 'robot',
    refresh(boxes, force) {                                                            // 상자 = 기본 각도(표준값)에서 바뀐 정도(Δ). 진짜 각도는 숫자 칸에 있다
      if (force) angApply();
      boxes.forEach(b => {
        const d = Math.round(cal[b.m] - refCal()[b.m]);
        if (force || document.activeElement !== b.inp) b.inp.value = String(d);
        b.w.classList.toggle('on', d !== 0);
        const t = '서보 ' + (b.m + 1) + '번 · 기본 ' + Math.round(refCal()[b.m]) + '° 에서 바뀐 정도 (지금 ' + Math.round(cal[b.m]) + '°) · 숫자를 바꾸면 진짜 로봇이 움직여요';
        if (b.w.title !== t) b.w.title = t;
      });
    },
    restore(boxes) { boxes.forEach(b => { const t = 'M' + (b.m + 1) + ' 각도 변화값 · 직접 입력하거나 다리를 끌어 보세요'; if (b.w.title !== t) b.w.title = t; }); },
    input(m, inp) { if(calPending)return; clearTimeout(angHook.t); angPend = null; const t = inp.value.trim(), v = Number(t); if (t === '' || !isFinite(v)) return; angPend = { m, v: Math.max(0, Math.min(180, Math.round(refCal()[m] + v))) }; angHook.t = setTimeout(angApply, 700); }    // 타자 치는 중간 값이 로봇을 움직이지 않게 잠깐 기다린다
  };

  /* ---------- 수평 확인 (마이크로비트 가속도 센서) ----------
     센서는 «위쪽» 방향을 알려 준다(가만히 있을 때 위를 향한 축이 +1g). 마이크로비트가 몸통에 어느 방향으로 붙었는지 모르니,
     «앞쪽을 들어 올린 값» 한 번으로 앞 방향을 알아낸다 → 앞뒤 기울기(pitch) · 좌우 기울기(roll) */
  const LVM = 'robot_lvl_map', LVZ = 'robot_lvl_zero';
  const lvl = { map: lsGet(LVM, null), zero: lsGet(LVZ, [0, 0]), buf: [], old: false, last: null, lastAt: 0, timer: 0, step: 0, host: null };
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit3 = a => { const m = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / m, a[1] / m, a[2] / m]; };
  const acosDeg = v => Math.acos(Math.max(-1, Math.min(1, v))) * 180 / Math.PI;
  const asinDeg = v => Math.asin(Math.max(-1, Math.min(1, v))) * 180 / Math.PI;
  function lvlAngles(r) {                                                              // r = [x,y,z] mg → {p: 앞이 높으면 +, r: 왼쪽이 높으면 +} (영점 뺀 값)
    const m = lvl.map; if (!m) return null; const u = unit3(r), f = m.f, l = cross3(m.n, m.f);
    return { p: asinDeg(dot3(u, f)) - lvl.zero[0], r: asinDeg(dot3(u, l)) - lvl.zero[1] };
  }
  const lvlOn = () => { const c = el('lvlOn'); return !!(c && c.checked) && !lvl.hold && link && link.ready && info && !lvl.old && !active && !busy && !pushing && typeof MODE !== 'undefined' && MODE.cur === 'robot'; };
  async function lvlTick() {
    if (parked) { lvlPaint(); return; }
    if (!lvlOn() || lvl.reading) return;      // 대기 중에 ACC 를 보내면 로봇이 «컴퓨터가 있다» 고 보고 조종기 모드로 못 돌아갔다 (공통검토 #89)
    lvl.reading = true;
    try {
      const v = await link.acc(700);
      if (v === 'old') { lvl.old = true; lvlPaint(); return; }
      if (!v) return;
      lvl.lastAt = Date.now(); lvl.last = [v.x, v.y, v.z]; lvl.buf.push(lvl.last); if (lvl.buf.length > 4) lvl.buf.shift(); lvlPaint();
    } catch (_) { } finally { lvl.reading = false; }
  }
  const lvlAvg = () => { const n = lvl.buf.length || 1, s = [0, 0, 0]; lvl.buf.forEach(b => { s[0] += b[0]; s[1] += b[1]; s[2] += b[2]; }); return [s[0] / n, s[1] / n, s[2] / n]; };
  function lvlHost() {
    if (lvl.host) return lvl.host;
    const main = document.getElementById('main'); if (!main) return null;
    const d = document.createElement('div'); d.id = 'lvlCard'; d.style.cssText = 'position:absolute;right:12px;top:104px;z-index:6;width:132px;padding:8px;border-radius:10px;background:#101726ee;border:1px solid #3a4766;color:#e5e7eb;font-size:12px;text-align:center;pointer-events:none;display:none';
    d.innerHTML = '<div style="font-weight:700;margin-bottom:4px">⚖ 수평</div><svg id="lvlSvg" width="114" height="114" viewBox="-57 -57 114 114"><circle r="52" fill="#0c1220" stroke="#3a4766"/><circle id="lvlOk" r="9" fill="none" stroke="#2f8a58" stroke-width="2"/><line x1="-52" y1="0" x2="52" y2="0" stroke="#2a3552"/><line x1="0" y1="-52" x2="0" y2="52" stroke="#2a3552"/><text x="0" y="-42" fill="#7c89aa" font-size="9" text-anchor="middle">앞</text><text x="-44" y="3" fill="#7c89aa" font-size="9" text-anchor="middle">왼</text><text x="44" y="3" fill="#7c89aa" font-size="9" text-anchor="middle">오</text><circle id="lvlDot" r="7" cx="0" cy="0" fill="#7c89aa"/></svg><div id="lvlTxt" style="margin-top:3px;line-height:1.35"></div>';
    main.appendChild(d); lvl.host = d; return d;
  }
  function lvlPaint() {
    const card = lvlHost(), on = !!(link && link.ready && info) && typeof MODE !== 'undefined' && MODE.cur === 'robot' && el('lvlOn') && el('lvlOn').checked;
    if (card) card.style.display = on ? '' : 'none'; if (!on) return;
    const st = el('lvlStat'), dotEl = el('lvlDot'), txt = el('lvlTxt');
    if (lvl.old) { if (txt) txt.innerHTML = '로봇 프로그램이<br>예전 버전이에요'; if (st) st.innerHTML = '⚠ 로봇 프로그램이 예전 버전이라 수평 값을 못 읽어요. «🤖 로봇에 굽기» 를 눌러 주세요.'; if (dotEl) dotEl.setAttribute('fill', '#7c89aa'); return; }
    card.style.pointerEvents = parked ? 'auto' : 'none'; card.style.cursor = parked ? 'pointer' : '';
    if (parked) { card.onclick = () => { lvl.buf = []; lvl.last = null; wake(); lvlPaint(); }; if (txt) txt.innerHTML = '⏸ 대기 중<br><small>눌러서 다시 읽기</small>'; return; }      // 대기 중에는 묻지 않는다(#89) — 그대로 두면 «읽는 중…» 에서 멈춰 보였다 (2026-12-05 진짜 로봇 시험)
    if (!lvl.last || Date.now() - lvl.lastAt > 2000) {
      lvl.last = null; lvl.buf = [];
      if (txt) txt.textContent = '측정값을 기다리는 중';
      if (st) st.textContent = '측정값을 기다리는 중';
      if (dotEl) dotEl.style.visibility = 'hidden';
      return;
    }
    dotEl.style.visibility = '';
    /* 몸통의 수평 기준은 ±3°이며 서보 혼의 톱니 간격과 별개다.
       숫자 대신 말로 보여 주고, 각도는 사이드바의 작은 글씨로만 둔다 */
    const OKD = 3, WARND = 5, colOf = w => w <= OKD ? '#3ddc84' : w <= WARND ? '#ffcf6a' : '#ff6b6b';
    const r = lvlAvg(), a = lvlAngles(r), u = unit3(r), au = u.map(Math.abs), k = au.indexOf(Math.max(...au));
    const redHelp = '<small>나사 규칙대로 맞췄는지, 네 발이 모두 바닥에 닿는지 다시 봐요.</small>';
    if (!a) {                                                                          // 방향을 아직 모르면: 어느 쪽인지는 몰라도 «얼마나 기울었나» 는 알 수 있다
      const ax = [0, 1, 2].filter(i => i !== k), tilt = acosDeg(au[k]), col = colOf(tilt);                // 중력이 걸린 축(= 위쪽)을 빼고 남은 두 축으로 점을 그린다 — 마이크로비트가 세로로 꽂혀 있어도 점이 두 방향으로 움직인다
      dotEl.setAttribute('cx', Math.max(-46, Math.min(46, -asinDeg(u[ax[0]]) * 10)).toFixed(1)); dotEl.setAttribute('cy', Math.max(-46, Math.min(46, asinDeg(u[ax[1]]) * 10)).toFixed(1)); dotEl.setAttribute('fill', col); el('lvlOk').setAttribute('r', String(OKD * 10));
      txt.innerHTML = tilt <= OKD ? '<b style="color:#3ddc84">수평이에요 ✔</b>' : tilt <= WARND ? '<b style="color:#ffcf6a">조금 기울었어요</b>' : '<b style="color:#ff6b6b">많이 기울었어요</b><br>' + redHelp;
      if (st) st.innerHTML = (tilt <= OKD ? '<b style="color:#3ddc84">✔ 괜찮아요</b>' : '<b style="color:' + col + '">' + (tilt <= WARND ? '조금 기울었어요' : '많이 기울었어요') + '</b><br>' + redHelp) + '<br><small>기울기 ' + tilt.toFixed(1) + '° · 어느 쪽이 높은지는 «선생님 설정» 의 «방향 알려주기» 를 하면 알려 줘요.</small>'; return;
    }
    const K = 10, cx = Math.max(-46, Math.min(46, -a.r * K)), cy = Math.max(-46, Math.min(46, -a.p * K));   // 점은 높은 쪽으로
    const worst = Math.max(Math.abs(a.p), Math.abs(a.r)), col = colOf(worst);
    dotEl.setAttribute('cx', cx.toFixed(1)); dotEl.setAttribute('cy', cy.toFixed(1)); dotEl.setAttribute('fill', col); el('lvlOk').setAttribute('r', String(OKD * K));
    const side = [Math.abs(a.p) > OKD ? (a.p > 0 ? '앞이 높아요' : '뒤가 높아요') : '', Math.abs(a.r) > OKD ? (a.r > 0 ? '왼쪽이 높아요' : '오른쪽이 높아요') : ''].filter(Boolean).join(' · ');
    txt.innerHTML = worst <= OKD ? '<b style="color:#3ddc84">수평이에요 ✔</b>' : '<b style="color:' + col + '">' + (worst <= WARND ? '조금 기울었어요' : '많이 기울었어요') + '</b><br>' + side + (worst > WARND ? '<br>' + redHelp : '');
    if (st) st.innerHTML = (worst <= OKD ? '<b style="color:#3ddc84">✔ 괜찮아요 (기울기 3° 이내)</b>' : '<b style="color:' + col + '">' + (worst <= WARND ? '조금 기울었어요' : '많이 기울었어요') + ' · ' + side + '</b><br>' + redHelp + '<br><small>고치려면 높은 쪽 다리의 허벅지·무릎 값을 화면에서 1°씩 조절해서 점이 가운데 원 안으로 오게 해요.</small>') + '<br><small>앞뒤 ' + a.p.toFixed(1) + '° · 좌우 ' + a.r.toFixed(1) + '°' + (lvl.zero[0] || lvl.zero[1] ? ' (영점 적용)' : '') + '</small>';
  }
  async function lvlMapClick() {
    const b = el('lvlMapBtn'), m = el('lvlMapMsg');
    if (!(link && link.ready && info)) { tst('먼저 맨 위 «연결» 을 해 주세요'); return; }
    if (lvl.old) { tst('로봇 프로그램이 예전 버전이에요 — 새 hex 로 다시 넣어 주세요'); return; }
    if (lvl.step === 0) { lvl.step = 1; b.textContent = '📍 읽기 (앞쪽을 든 채로)'; m.innerHTML = '① 로봇을 바닥에 놓고 <b>앞쪽을 손으로 4~5cm 들어 올린 채</b> 가만히 잡으세요. ② 그 상태에서 이 단추를 한 번 더 눌러요. <button id="lvlMapCancel" type="button">취소</button>'; el('lvlMapCancel').onclick = lvlMapReset; return; }
    b.disabled = true; m.textContent = '읽는 중… 그대로 잡고 계세요'; const got = [];
    for (let i = 0; i < 6; i++) { const v = await link.acc(700).catch(() => null); if (v && v !== 'old') got.push([v.x, v.y, v.z]); await sleep(120); }
    b.disabled = false; if (got.length < 3) { m.textContent = '값을 읽지 못했어요. 다시 눌러 주세요'; return; }
    const r = got.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]).map(x => x / got.length);
    const ax = [Math.abs(r[0]), Math.abs(r[1]), Math.abs(r[2])], k = ax.indexOf(Math.max(...ax)), n = [0, 0, 0]; n[k] = r[k] < 0 ? -1 : 1;     // 평평할 때 위를 향하는 센서 축
    const u = unit3(r), perp = [u[0] - dot3(u, n) * n[0], u[1] - dot3(u, n) * n[1], u[2] - dot3(u, n) * n[2]], pm = Math.hypot(perp[0], perp[1], perp[2]);
    if (pm < 0.14) { m.innerHTML = '기울기가 너무 작아요(' + asinDeg(pm).toFixed(0) + '°). <b>앞쪽을 더 들어 올리고</b> 다시 눌러 주세요.'; return; }
    lvl.map = { n, f: unit3(perp) }; lsSet(LVM, lvl.map); lvl.zero = [0, 0]; lsSet(LVZ, lvl.zero); lvl.buf = []; lvlMapReset(true); lvlPaint(); tst('방향을 기억했어요. 이제 로봇을 내려놓으세요'); log('수평계 방향 기억');
  }
  function lvlMapReset(done) { lvl.step = 0; const b = el('lvlMapBtn'), m = el('lvlMapMsg'); if (b) b.textContent = '🧭 방향 알려주기 (앞쪽 들어 올리기)'; if (m) m.textContent = done === true ? '✔ 방향을 기억했어요 (이 컴퓨터의 이 브라우저에 저장)' : ''; }
  function lvlInit() {
    if (!el('lvlOn')) return;
    el('lvlOn').onchange = () => { if (el('lvlOn').checked && parked) wake(); lvlPaint(); };      // 수평계를 켜면 대기에서 깨운다
    el('lvlMapBtn').onclick = lvlMapClick;
    el('lvlZero').onclick = () => { if (!lvl.map) { tst('먼저 «방향 알려주기» 를 해 주세요'); return; } if (!lvl.last) { tst(link && link.ready ? '«화면에 수평계 보이기» 를 켜고 잠시 기다린 뒤 다시 눌러 주세요' : '먼저 맨 위 «연결» 로 로봇을 이어 주세요'); return; } lvl.zero = [0, 0]; const a = lvlAngles(lvlAvg()); lvl.zero = [a.p, a.r]; lsSet(LVZ, lvl.zero); lvlPaint(); tst('지금 자세를 수평(영점)으로 정했어요'); };      // 이미 한 단계를 다시 하라고 했다 (공통검토 #56)
    el('lvlClr').onclick = () => { lvl.zero = [0, 0]; lsSet(LVZ, lvl.zero); lvlPaint(); tst('영점을 지웠어요'); };
    if (lvl.map) { const m = el('lvlMapMsg'); if (m) m.textContent = '✔ 방향을 기억하고 있어요 (다시 하려면 위 단추)'; }
    clearInterval(lvl.timer); lvl.timer = setInterval(() => { lvlTick(); lvlPaint(); }, 400);
  }

  /* ---------- 카메라 겹쳐 보기 (웹캠 영상 위에 화면 로봇을 겹쳐서 비교) ---------- */
  let camStream = null;
  function camHost() { return renderer && renderer.domElement && renderer.domElement.parentElement; }
  let camBusy = false, camRequest = 0;
  async function camOn() {
    if (camBusy) return; const request = ++camRequest; camBusy = true;      // 켜는 중에 또 누르면 카메라가 두 번 열렸다 (공통검토 #113)
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('이 브라우저는 카메라를 지원하지 않아요');
      const sel = el('camSel'), dev = sel && sel.value; const stream = await navigator.mediaDevices.getUserMedia({ video: dev ? { deviceId: { exact: dev } } : { facingMode: 'environment' }, audio: false });
      if (request !== camRequest) { stream.getTracks().forEach(track => track.stop()); return; }
      camStream = stream;
      let v = el('camVid'); const host = camHost();
      if (!v) { v = document.createElement('video'); v.id = 'camVid'; v.muted = true; v.playsInline = true; v.autoplay = true; host.appendChild(v); }
      Object.assign(v.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none', zIndex: 6 });
      v.srcObject = camStream; await v.play().catch(() => 0); if (request !== camRequest) return; camStyle();
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      if (request !== camRequest) return;
      if (sel) { sel.innerHTML = devs.map((d, i) => '<option value="' + d.deviceId + '">' + (d.label || '카메라 ' + (i + 1)).replace(/</g, '&lt;') + '</option>').join(''); if (dev) sel.value = dev; }      // 고른 카메라를 그대로 — 1번으로 돌아가 다시 고를 수 없었다 (공통검토 #113)
      el('camBtn').textContent = '📷 카메라 끄기'; el('camCtl').style.display = ''; log('카메라 켬'); if (el('camMsg')) el('camMsg').style.display = 'none';
    } catch (e) {      // 카메라 칸 안에, 이유별로 (위쪽 연결 칸에 떠서 안 보였다 · 공통검토 #56)
      if (request !== camRequest) return;
      camOff();
      const nm = e && e.name, why = nm === 'NotAllowedError' ? '카메라가 막혀 있어요. 주소창 왼쪽 자물쇠(🔒)를 눌러 «카메라 허용» 으로 바꾸고 다시 눌러 주세요.' : nm === 'NotFoundError' || nm === 'OverconstrainedError' ? '이 컴퓨터에서 카메라를 찾지 못했어요. 카메라를 꽂고 다시 눌러 주세요.' : nm === 'NotReadableError' ? '다른 프로그램(화상 수업·카메라 앱)이 카메라를 쓰고 있어요. 그 프로그램을 닫고 다시 눌러 주세요.' : '브라우저 위쪽의 «카메라 허용» 을 눌러 주세요.';
      const m = el('camMsg'); const h = '<b>카메라를 켜지 못했어요.</b> ' + why + '<br><small>' + String(e && e.message || e).replace(/</g, '&lt;') + '</small>'; if (m) { m.innerHTML = h; m.style.display = ''; } else warn(h);
    } finally { if (request === camRequest) camBusy = false; }
  }
  function camOff() { ++camRequest; camBusy = false; if (camStream) camStream.getTracks().forEach(t => t.stop()); camStream = null; const v = el('camVid'); if (v) v.remove(); el('camBtn').textContent = '📷 카메라 켜기'; el('camCtl').style.display = 'none'; }
  function camStyle() { const v = el('camVid'); if (!v) return; v.style.opacity = (el('camOp').value / 100); v.style.transform = el('camMirror').checked ? 'scaleX(-1)' : ''; }

  /* ---------- 붙이기 ---------- */
  function migrateHornCal() {
    if (lsGet(HORN_V2, false) || ![WK, BASE, SK].some(k => lsGet(k, null))) return;
    const old = [144, 65, 60, 45, 100, 58, 38, 95, 85, 136, 64, 83];
    for (const k of [WK, BASE, SK]) {
      const data = lsGet(k, null);
      if (!data) continue;
      let changed = false;
      for (const entry of k === SK ? Object.values(data) : [data]) {
        const a = entry?.cal;
        if (Array.isArray(a) && a.length === old.length && old.every((v, i) => a[i] === v)) {
          entry.cal = STD.slice();
          changed = true;
        }
      }
      if (changed && !lsSet(k, data)) return storageHelp();
    }
    if (!lsSet(HORN_V2, true)) storageHelp();
  }
  function init() {
    if (!el('rbConnect')) return;
    migrateHornCal();
    writeKnown(combined());
    { const w = lsGet(WK, null); if (w && Array.isArray(w.cal) && w.cal.length === 12) { cal = w.cal.map(Number); el('calName').value = w.name || ''; } }   // 새로고침해도 마지막 보정값이 남아 있다
    buildGrid(); setCalEnabled(false); refreshList(); updateSteps();
    el('calWizBtn').onclick = wizStart; el('calWizPrev').onclick = () => { if (wiz > 0) { wiz--; wizShow(); } }; el('calWizNext').onclick = () => { if (wiz < WIZ.length - 1) { wiz++; wizShow(); } else wizEnd(true); }; el('calWizEnd').onclick = () => wizEnd();      // «그만하기» 는 다 맞춘 것으로 적지 않는다
    el('camBtn').onclick = () => (camStream ? camOff() : camOn()); el('camOp').oninput = camStyle; el('camMirror').onchange = camStyle; el('camSel').onchange = () => { if (camStream) { camOff(); camOn(); } };
    document.querySelectorAll('#camViews button[data-v]').forEach(b => { b.onclick = () => { showBase(); setView(b.dataset.v); }; });
    el('rbChip').onclick = () => connectClick();
    window.addEventListener('studio-usb-change',refreshUSB);
    if(!MOCK){void refreshUSB();setInterval(refreshUSB,2500);}
    cnInit(); el('rbConnect').onclick = () => connectClick(); setTimeout(autoConnect, 800); setInterval(autoConnect, 4000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) hbTick?.(); });
    if (navigator.usb && navigator.usb.addEventListener) {
      navigator.usb.addEventListener('connect', e => {
        if (e.device && e.device.vendorId !== 0x0d28) return;
        if (busy) { if (checking) pluggedWhileChecking = true; return; }
        seenCtrl = usbOccupied = noResponse = false; devEvent('new'); setTimeout(autoConnect, 1200);
      });
      navigator.usb.addEventListener('disconnect', e => { if (e && e.device && e.device.vendorId !== 0x0d28) return; if (busy) return; seenCtrl = usbOccupied = noResponse = false; devEvent('gone'); });      // 뽑으면 «넣었어요 · 준비 완료» 같은 앞 글을 지운다
    }
    el('calName').addEventListener('input', () => { foundCal=null; syncName(); });      // USB 를 새로 꽂으면 (조종기 → 로봇으로 바꿔 꽂기 등) 곧바로 다시 이어 본다
    el('rbConnect').onclick = () => connectClick(); if (el('rbMeasure')) el('rbMeasure').onclick = measureTime; if (el('rbSlotTime')) el('rbSlotTime').onclick = measureSlot; if (el('rbAuto')) el('rbAuto').onclick = async () => { const m = el('rbMeasureMsg'); const say = h => { if (m) m.innerHTML = h; }; if (!link || !link.ready || !info) { say('먼저 «🔌 로봇 연결» 을 눌러 주세요.'); return; } if (!confirm('로봇이 바닥에서 약 2분 동안 여러 동작을 해요 (앞으로 조금 걸어요).\n⚠ 평평한 바닥에 놓고 서보 전원을 켜 주세요')) return; say('🤖 자동 시험 중… 로봇이 여러 동작을 해요 (약 2분). 끝나면 아래에 결과가 나와요.'); try { const R = await autoTest(); say('✅ 끝났어요 — 아래 «📊 시간 어긋남 분석» 의 «📋 결과 복사» 를 눌러 채팅에 붙여 주세요. (' + R.rows.length + '단계 측정)'); } catch (e) { say('⚠ 시험하지 못했어요: ' + String(e && e.message || e).replace(/</g, '&lt;')); } }; if (el('rbAnaCopy')) el('rbAnaCopy').onclick = async () => { try { await navigator.clipboard.writeText(AN.txt || ''); tst('분석 결과를 복사했어요 — 채팅에 붙여 넣어 주세요'); } catch (e) { tst('복사하지 못했어요 — 글자를 직접 선택해서 복사해 주세요'); } }; if (el('rbMeasureReset')) el('rbMeasureReset').onclick = () => { if (window.setTimeModel) window.setTimeModel(null); const m = el('rbMeasureMsg'); if (m) m.textContent = '기본값(2.1 / 0.6)으로 되돌렸어요.'; }; el('rbDisconnect').onclick = disconnectClick; el('rbFlash').onclick = flashClick;
    { /* 다른 사람의 로봇 값 12개를 붙여넣어 내 로봇 목록에 넣기: 12개를 칸에 채운 뒤 이름을 정해 «컴퓨터에 저장» 하면 목록과 «내 작업» 파일에 들어간다 */
      const nums = s => (String(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number), pm = t => { const m = el('calPasteMsg'); if (m) m.textContent = t; };
      el('calPasteGo').onclick = () => {
        const v = nums(el('calPaste').value);
        if (v.length !== 12) { pm('⚠ 숫자가 ' + v.length + '개예요 — 서보 1번~12번 순서로 12개가 필요해요'); return; }
        const bad = v.findIndex(x => !(x >= 0 && x <= 180)); if (bad >= 0) { pm('⚠ ' + (bad + 1) + '번째 값(' + v[bad] + ')이 0~180 범위를 벗어났어요'); return; }
        const nv = v.map(x => Math.round(x)), jump = Math.max(...nv.map((x, i) => Math.abs(x - cal[i])));
        if (link && link.ready && jump > 15 && !confirm('로봇이 연결되어 있어요. 값이 한꺼번에 바뀌면 로봇이 갑자기 움직여요 (가장 큰 변화 ' + jump + '°). 계속할까요?')) return;
        cal = nv; paintCal(); persist(); sendCalSoon(); el('calPaste').value = '';
      pm('✅ 12개 값을 채웠어요. 위에 로봇 이름을 적고 «💾 이 로봇 값 저장»을 눌러요.'); try { el('calName').focus(); } catch (e) { }      // 새 저장 버튼 이름으로 안내해요.
      };
      el('calPaste').onkeydown = e => { if (e.key === 'Enter') el('calPasteGo').click(); };
      el('calCopyNums').onclick = async () => { const t = cal.map(Math.round).join(', '); try { await navigator.clipboard.writeText(t); tst('각도 12개를 복사했어요: ' + t); } catch (_) { el('calPaste').value = t; el('calPaste').select(); tst('값을 위 칸에 넣었어요. Ctrl+C 로 복사하세요'); } };
    }
    el('calStd').onclick = resetCal; el('calSave').onclick = saveNamed; el('calLoad').onclick = loadNamed; el('calDel').onclick = delNamed; el('calCopy').onclick = copyLine;
    el('calExport').onclick = exportCal; el('calImport').onclick = () => el('calFile').click(); el('calFile').onchange = e => { if (e.target.files[0]) importCal(e.target.files[0]); e.target.value = ''; };
    el('calName').addEventListener('change', updateSteps);
    { let was = document.body.dataset.mode; new MutationObserver(() => { const now = document.body.dataset.mode; if (now === was) return; const left = was === 'robot'; was = now;      // 탭 단추 클릭만 보면 키보드로 옮길 때를 놓쳤다 — 화면 모드로 본다 (공통검토 #113)
        if (now === 'robot') { setTimeout(followScreen, 60); if (wiz >= 0) wizShow(); return; }
        if (!left) return; camOff(); unhighlight();      // 보정 탭을 떠나면 카메라를 끄고 주황 표시를 지운다 (돌아오면 따라 하기 단계는 다시 보여 준다)
        setTimeout(() => { if (followOn() && !active && typeof applyD === 'function' && (typeof PH === 'undefined' || !PH.on)) { try { applyD(new Array(12).fill(0)); } catch (_) { } } }, 60); }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] }); }
    setTimeout(followScreen, 400);
    lvlInit(); dragInit(); if (el('calSaveRobot')) el('calSaveRobot').onclick = () => flashClick(true); el('calHex').onclick = downloadHex; el('calHex').onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); downloadHex(); } }; el('calSetBtn').onclick = setBase; baseMsg(); try { slotInit(); } catch (e) { log('코드 칸 준비 실패: ' + e.message); }
    if (MOCK) { el('rbMockNote').style.display = ''; stat('● 연습 모드(가짜 로봇) — 맨 위 «연결» 을 눌러 보세요', ''); }
    const run = el('pRun');
    run.addEventListener('click', e => {                         // 켜져 있으면 «처음부터 실행» 을 가로채서 로봇에 먼저 보내고, 로봇이 시작하면 화면을 시작한다
      if (passthrough || !link || !link.ready || !info || !el('rbOn').checked || window.hasPocketPreview?.()) return;
      e.stopImmediatePropagation(); e.preventDefault(); beginRun();
    }, true);
    el('pPause').addEventListener('click', e => { if (active) { e.stopImmediatePropagation(); e.preventDefault(); tst('진짜 로봇이 실행 중일 때는 일시정지가 안 돼요. ■ 중지를 누르세요'); } }, true);
    el('pStop').addEventListener('click', () => { runTok++; if (active || pendingStart) { finishLocal(); if (link) link.stop().catch(() => 0); log('중지'); } });
    if (typeof window.musClock === 'function') { const orig = window.musClock; musRef = orig; window.musClock = function () { const t = clock(); if (t == null) return orig.apply(this, arguments); if (SY && MUS.active) orig(); return t; }; }      /* 로봇 시계를 따라가는 동안에도 음악 시각은 계속 잰다 */
    if (typeof window.runMotion === 'function' && typeof window.musKinematic === 'function') {      // 물리 모드가 꺼진 «단순 재생» 도 로봇 시계를 따라가게
      const rm = window.runMotion; window.runMotion = function (code, delay) { if (active && anchor && (typeof PH === 'undefined' || !PH.on)) return window.musKinematic(code, delay); return rm.apply(this, arguments); };
    }
    window.RobotUI = { stopLiveInput, padReady, movingWhy, padPlay, padCancel, runConcert, supportsMatrix, duringSlotWarning, get leadPlay(){ return passthrough && SY?.onLeadPlay; }, screenOnly: () => passthrough, willTake: () => !passthrough && !!(link && link.ready && info && el('rbOn').checked), kind: () => { const ok = !!(link && link.ready); return ok && info ? { k: 'robot', fw: fwProbe || '', ver: fmtVer(info.ver) } : seenCtrl && !ok ? { k: 'ctrl' } : checking || (ok && busy) ? { k: 'checking' } : noResponse ? { k: 'noresponse' } : { k: '' }; }, slotQuery, wake: () => wake(), slotSum, deviceId: () => (link && link.deviceId) || '', slotDev: () => lsGet('robot_slot_dev', ''), startLatency: () => startLatencyFor(), setStartLatency: startLatency, prepE, fwState: () => fwSt, fwCheck, markFwCurrent: async () => { const r0 = await fetch('show-preview/robot_firmware.hex?' + Date.now()); lsSet(fwKey(), fwHash(await r0.text())); await fwCheck(); }, flashing: () => writingFirmware, stopRobot, runE, stopRunE: finishE, autoTest, measureSlot: o => { opt_skipConfirm = !!(o && o.noConfirm); return measureSlot().finally(() => { opt_skipConfirm = false; }); }, slotPut, slotInfo, connected: () => !!(link && link.ready && info), connect: () => connectClick(), resetTip: RESET_TIP, lastKind: () => lastKind,
      supportsConcert: fwNew,
      __sim: MOCK ? async (kind, dev) => { if (link && link.ready) await link.disconnect(); onGone(); seenCtrl = false; devEvent('gone'); await sleep(300); globalThis.__mockKind = kind; globalThis.__mockDev = dev || 'MOCK-0001'; devEvent('new'); await connectClick(true); } : undefined, /* 시험용(가짜 로봇): 마이크로비트를 바꿔 꽂은 흉내 */ flashPlain, calName: () => (el('calName') ? el('calName').value : ''), slotCompile, slotAllCompiled, srcEdit, buildHex, flashController, angHook, clock, pace: () => SY, active: () => active, get link() { return link; }, get cal() { return cal; }, beginRun };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
