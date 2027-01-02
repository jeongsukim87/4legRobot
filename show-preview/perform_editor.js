/* ==========================================================================
   ✂ 공연 편집기 (🎭 공연 탭) — 프리미어 프로처럼 «음악 → 구간 → 클립» 순서로 쌓는다
   · 구간 = 음악을 의미 단위로 쪼갠 구간. 경계를 끌어서 늘이고 줄인다 (가능하면 로봇 자세의 합이 0 으로 돌아오는 곳에)
   · 클립 = 구간 하나를 채우는 코드 덩어리. 화면 로봇으로 시간을 계산해서 구간의 몇 %가 찼는지·얼마나 더 채워야 하는지 게이지로 보여 준다
     클립은 구간 길이를 넘을 수 없다(넘으면 빨갛게 경고, 경계를 줄이려 해도 막는다)
   · 재생하면 음악과 화면 로봇이 같이 돈다 (음악이 시계). 멈춰서 구간별 시작 위치와 시뮬레이션 시간 배율로 미세 조정한다
   · 코드 시간 = 음악 시간 + 곡 지연값(공연 탭 ②).  구간 클립은 앞 클립이 끝난 자세에서 이어진다(Work 는 변화량이니까)
   · 작업 저장: 자동 저장(이 브라우저의 IndexedDB, 음악 파일 포함) · 이름 저장 · 파일 내보내기/가져오기
   ========================================================================== */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), main = $('main'), ta = $('pText'), audio = $('edAudio');
  let au = audio;
  const video = window.showVideo({
    loadApi:()=>musApi(), stop:()=>setPlay(false), play:()=>{setPlay(true);return starting||!!S.playing;}, seek:t=>seek(t),
    update(ended){checkRepeat(!!ended);if(S.playing===au.paused || ended)syncPlay();},
    apply(v){
      if(asHeld||S.loading||window.CoopUI?.stay())return false;
      const len=v.end-v.start;
      if(S.secs.some((s,i)=>s.end>len+.01||sectionFallsAfterSong(s,i,len))&&!confirm('음악이 짧아 뒤쪽 구간이 줄어요. 바꿀까요?'))return false;
      setVideo(v,0);ensureSections();draw();autosaveSoon();return true;
    }
  });
  function setVideo(v,delayMs){
    if(!video.valid(v))throw Error('유튜브 주소와 구간을 확인해 주세요.');
    clearSong(delayMs);
    const title=String(v.title||v.id).replace(/[<>]/g,'').replace(/[\r\n]/g,' ').slice(0,120);
    const youtube={id:v.id,start:v.start,end:v.end,title};
    au=video.media;
    S.song={youtube,name:'YouTube · '+title,duration:v.end-v.start,delayMs:Number(delayMs)||0};
    S.dur=S.song.duration;S.bad=false;
    $('edSongName').textContent=S.song.name;
    $('edRobotOn').checked=false;
    video.connect(youtube);syncUI();
  }
  function localMode(){
    video.reset();au=audio;$('edRobotOn').disabled=false;$('edRobotOn').parentElement.hidden=false;
  }
  if (!main || !ta || !au || !$('shSecEd')) return;
  const css = document.createElement('style');
  css.textContent = `
#shTl{display:none;position:absolute;left:12px;right:12px;bottom:12px;z-index:22;background:#10151fee;border:1px solid #3a4a78;border-radius:10px;padding:6px 8px}
body[data-mode="show"] #shTl{display:block}
#shTl .tlGrip{height:12px;margin:-6px -8px 2px;cursor:ns-resize;display:flex;align-items:center;justify-content:center;touch-action:none}#shTl .tlGrip::after{content:'';width:54px;height:4px;border-radius:2px;background:#4a5a88}#shTl .tlGrip:hover::after{background:#4f9cff}
#shTl .tlHead{display:flex;gap:10px;align-items:center;font-size:12.5px;color:#cfe0ff;margin-bottom:4px;flex-wrap:wrap}
#shTl .tlTools{display:flex;gap:4px;align-items:center;flex-wrap:wrap}#shTl #tlFine{display:flex;gap:3px;align-items:center;margin-right:10px}#shTl #tlFine i{font-style:normal;color:#9fb3d3;margin-left:7px}@media(max-width:520px){#shTl #tlFine{margin-right:0}#shTl #tlFine>:not(#tlCut){display:none}}#shTl .tlHead b{color:#ffd166}#shTl .tlHead button{padding:2px 9px;font-size:12.5px}
#shTl .tlBar{display:flex;gap:6px;align-items:center;margin-top:5px;flex-wrap:wrap}#shTl .tlBar button{padding:6px 12px;font-size:13px;white-space:nowrap}#shTl .tlBar .pri{background:#4f9cff;border-color:#4f9cff;color:#fff;font-weight:700}#shTl .tlBar .on{background:#26407a;border-color:#4f9cff}#shTl .tlBar small{color:#9aa6c4;font-size:11.5px;margin-left:6px}
#tlMenu{display:none;position:fixed;z-index:80;min-width:230px;padding:4px;background:#101626;border:1px solid #4f9cff;border-radius:9px;box-shadow:0 6px 22px #000a}#tlMenu button{display:block;width:100%;text-align:left;padding:7px 10px;border:0;background:none;color:#e8ecf5;font-size:13px;border-radius:6px;cursor:pointer}#tlMenu button:hover:not(:disabled){background:#26407a}#tlMenu button:disabled{color:#6b7591;cursor:default}#tlMenu .sep{height:1px;background:#2c3a63;margin:4px 6px}
#shTl .tlScroll{overflow-x:auto;overflow-y:hidden;border-radius:6px;background:#0b0f18}
#shTl canvas{display:block;cursor:pointer;touch-action:none}
#shTl .tlEmpty{display:none}#shTl.noSong .tlEmpty{display:inline}#shTl.noSong .tlGrip,#shTl.noSong .tlScroll,#shTl.noSong .tlBar,#shTl.noSong #tlTime,#shTl.noSong #tlSel,#shTl.noSong .tlHead>span[style]{display:none}#shTl.noSong .tlHead{margin:0}
#shTl .edUsbChoices{display:grid;white-space:nowrap;font-size:12px}#shTl .edUsbChoices label{cursor:pointer;margin:0!important}
#shTl .edLiveDim{opacity:.5}#shTl .edPlayGroup,#edReady:not([hidden]){display:inline-flex;align-items:center;gap:3px}
#shTl #edReady button{padding:4px;font-size:12px;font-weight:700;color:var(--dim);border-color:currentColor;background:var(--bg)}
#shTl #edReady [data-ready="yes"]{color:var(--ok)}#shTl #edReady [data-ready="no"]{color:var(--danger,#ff9187)}
#shTl #edReady button:hover{background:var(--line)}#shTl #edLiveResult{font-size:12px;color:var(--fg);white-space:nowrap;max-width:100%;overflow:auto}
#shTl #edLiveResult:empty,#shTl #edRobotLag:empty,#shTl #edLag:empty{display:none}
@media(max-width:1280px){#shTl .tlBar{gap:4px}#shTl .tlBar button{padding:5px 6px;font-size:12px}#edReady span{display:none}}
#side .edSteps button{cursor:pointer;border:1px solid transparent}
#side .edSteps button:hover,#side .edSteps button:focus-visible{border-color:#4f9cff;color:#fff}
#side .edClipNav{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin:5px 6px}
#side .edClipNav [aria-disabled="true"]{opacity:.55;cursor:default}
#side .edClipNav[hidden],body:not([data-mode="show"]) #side .edClipNav{display:none}
body[data-mode="show"] #playBar{display:none!important}
body[data-mode="show"] #side{display:flex;flex-direction:column}body[data-mode="show"] #side>*{order:0}body[data-mode="show"] #libSec{order:20}body[data-mode="show"] #bigSec{order:21}body[data-mode="show"] #side>.sbFoot{order:22}
body[data-mode="show"] #shSecMusic{order:1}body[data-mode="show"] #shSecEd{order:2}body[data-mode="show"] #pcode,body[data-mode="show"] #compactTools{order:3}body[data-mode="show"] #shSecSave{order:4}body[data-mode="show"] #shSecSend{order:5}body[data-mode="show"] #shSecMulti{order:6}body[data-mode="show"] #slotDet{display:none}
#side .edInfo{margin:4px 8px;font-size:12.5px;line-height:1.55;color:#cfe0ff}
#side .edRow{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin:5px 6px}#side .edRow button{padding:6px 9px;font-size:12.5px}#side .edRow input[type=text]{flex:1;min-width:0;padding:4px 6px}
#side .edGauge{margin:4px 8px;height:14px;border-radius:7px;background:#1f2a44;overflow:hidden;border:1px solid #33406a}#side .edGauge i{display:block;height:100%;width:0;background:#2fa36a}#side .edGauge.over i{background:#e05252}
#side .edOk{color:#9be3b8}#side .edWarn{color:#ffb084}
#side .edSteps{display:flex;gap:6px;margin:4px 6px;font-size:12px}#side .edSteps :is(span,button){flex:1;padding:4px 6px;border-radius:6px;background:#171e2f;color:#9aa6c4;text-align:center}#side .edSteps .on{background:#1b2a4d;color:#fff;border:1px solid #4f9cff}
#side .edProj select{flex:1;min-width:0}
#shTl #edRepeat:disabled{opacity:.5}#side .edClipNav .edNoMotion{border:1px solid #ffb084;color:#ffb084;padding:2px 6px;font-size:11px;white-space:nowrap}
#edBPractice{width:min(320px,calc(100% - 32px));box-sizing:border-box;text-align:center;background:var(--panel);color:var(--fg);border:1px solid var(--acc);border-radius:10px}#edBPractice::backdrop{background:#000a}#edBPractice h2{font-size:18px;margin:0}#edBCount{font-size:56px;font-weight:700;line-height:1.2;color:#ffd166}#edBResult{min-height:1.5em;margin:4px 0 10px}#edBKey{display:block;margin:0 auto 12px;min-width:100px;font-size:32px}
`;
  document.head.appendChild(css);
  const tl = document.createElement('div'); tl.id = 'shTl';
  tl.innerHTML = '<div class="tlGrip" id="tlGrip" title="위아래로 끌어 높이 조절 · 두 번 눌러 기본 높이"></div><div class="tlHead"><span class="tlEmpty">🎵 먼저 왼쪽 <b>① 음악</b>에서 음악 파일을 골라요 — 그러면 여기에 시간표가 생겨요</span><span id="tlTime"><b>0.00</b> / 0.00 초</span><span id="tlSel"></span><span class="tlTools" style="margin-left:auto"><span id="tlFine"><i>빨간 선</i><button type="button" data-go="-1" title="빨간 선을 한 칸(0.05초) 앞으로 (← · Shift 와 같이 누르면 5칸)" aria-label="빨간 선 한 칸 앞으로">◀</button><button type="button" data-go="1" title="빨간 선을 한 칸(0.05초) 뒤로 (→ · Shift 와 같이 누르면 5칸)" aria-label="빨간 선 한 칸 뒤로">▶</button><button type="button" id="tlCut" title="빨간 선 자리에서 구간 나누기 (C)">✂ 나누기 (C)</button><i>경계</i><button type="button" data-edge="-1" title="빨간 선에서 가까운 구간 경계를 한 칸(0.05초) 앞으로 (Ctrl + ←)" aria-label="구간 경계 한 칸 앞으로">◀</button><button type="button" data-edge="1" title="빨간 선에서 가까운 구간 경계를 한 칸(0.05초) 뒤로 (Ctrl + →)" aria-label="구간 경계 한 칸 뒤로">▶</button></span> <button id="tlZoomOut" type="button" title="여러 구간을 한눈에 볼 때 시간표를 축소해요 (－).">－</button> <button id="tlZoomIn" type="button" title="구간 경계를 자세히 볼 때 시간표를 확대해요 (＋).">＋</button> <button id="tlAll" type="button" title="곡 전체가 한눈에 보이게 돌아가요 (\\)">전체</button> <label><input type="checkbox" id="tlFollow" checked> 따라가기</label></span></div><div class="tlScroll" id="tlScroll"><canvas id="tlCv" height="150"></canvas></div><div class="tlBar"><button id="edStart" type="button" title="곡을 처음부터 다시 볼 때 재생 위치를 0초로 옮겨요(Home).">⏮</button><button id="edPlay" class="pri" type="button" title="공연을 확인할 때 재생하거나 일시정지해요(스페이스바).">▶ 재생</button><button id="edOne" class="on" type="button" title="실제 공연 속도로 확인할 때 음악을 원래 속도로 재생해요.">1배</button><button id="edThree" type="button">¾배</button><button id="edHalf" type="button" title="화면에서 음악과 동작이 맞는지 자세히 볼 때 절반 속도로 재생해요.">½배</button><button id="edPhys" type="button" aria-describedby="physTip">⚖️ 물리 모드</button><label style="margin-left:8px;font-size:12px;cursor:pointer" title="켜면 ▶ 를 누를 때 USB 로 연결한 진짜 로봇도 같이 시작해요 (코드를 바꾸면 먼저 로봇에 공연코드를 넣어요)"><input type="checkbox" id="edRobotOn"> 🔌 연결된 로봇도 함께</label><span id="edRobotLag" style="margin-left:6px;font-size:12px"></span><span id="edLag" class="dev" style="margin-left:6px;font-size:12px;color:#9aa6c4"></span></div>';      // 긴 안내는 마우스를 올리면 (공통검토 #76)
  main.appendChild(tl);
  const speedLabel=document.createElement('label');
  speedLabel.style.cssText='display:inline-flex;align-items:center;gap:4px;font-size:12px';
  speedLabel.innerHTML='로봇 속도 <select id="edServoDelay" style="width:auto" title="모터가 한 단계 움직일 때 기다리는 시간"><option value="20">20ms (빠르게)</option><option value="25">25ms (보통)</option></select>';
  $('edHalf').after(speedLabel);
  const speed=$('edServoDelay');
  speed.onchange=()=>{ if(starting||!au.paused)return; $('pDelay').value=speed.value; S.servoDelay=speed.value; $('pDelay').dispatchEvent(new Event('change')); autosaveSoon(); };
  const repeatButton = document.createElement('button'); repeatButton.id = 'edRepeat'; repeatButton.type = 'button'; repeatButton.textContent = '🔁 구간 반복'; $('edPlay').after(repeatButton);
  const robotOn=$('edRobotOn'), robotLabel=robotOn.parentElement, usbChoices=document.createElement('span');
  usbChoices.className='edUsbChoices';
  robotLabel.before(usbChoices);
  usbChoices.append(robotLabel);
  usbChoices.insertAdjacentHTML('beforeend','<label class="edLiveDim"><input type="checkbox" id="edLive" disabled> ⚡ 굽지 않고 바로</label>');
  const liveBox=$('edLive'), liveResult=document.createElement('div'), robotTitle=robotLabel.title;
  liveResult.id='edLiveResult';
  tl.append(liveResult);
  try { liveBox.checked=localStorage.getItem('robot_show_live')==='1'; } catch (_) {}
  liveBox.onchange=()=>{
    try { localStorage.setItem('robot_show_live',liveBox.checked?'1':'0'); } catch (_) {}
    liveResult.textContent='';
    syncReady();
  };
  const playGroup=document.createElement('span'), lights=document.createElement('span');
  playGroup.className='edPlayGroup';
  lights.id='edReady'; lights.hidden=true;
  $('edPlay').before(playGroup);
  playGroup.append($('edPlay'),lights);
  function readyButton(icon,name,action){
    const b=document.createElement('button');
    b.type='button'; b.onclick=action;
    b.innerHTML=icon+'<span> '+name+'</span> <b></b>';
    lights.append(b);
    return (state,why,mark)=>{
      const sign=mark || (state==='yes'?'✓':state==='no'?'!':'…');
      b.dataset.ready=state;
      b.lastElementChild.textContent=sign;
      b.title=name+' · '+why;
      b.setAttribute('aria-label',b.title);
    };
  }
  function showButton(panel,id){
    $(panel).open=true;
    $(id).focus({preventScroll:true});
    $(id).scrollIntoView({block:'nearest'});
  }
  const musicLight=readyButton('🎵','음악',()=>showButton('shSecMusic','edFileBtn'));
  const linkLight=readyButton('🔌','연결',()=>{
    $('cnBox')?.scrollIntoView({block:'nearest'});
    if(!window.RobotUI?.connected() && !starting && au.paused)$('cnBtn')?.click();
    else if($('cnText')){ $('cnText').tabIndex=-1; $('cnText').focus(); }
  });
  const codeLight=readyButton('🤖','코드',()=>showButton('shSecSend','edSendE'));
  const emptyLabel = '동작 없음', emptyButton = document.createElement('button'); emptyButton.type = 'button'; emptyButton.className = 'edNoMotion'; emptyButton.textContent = emptyLabel; emptyButton.hidden = true; $('edClipPosition').after(emptyButton);
  const cv = $('tlCv'), sc = $('tlScroll'), g = cv.getContext('2d');
  /* 시간표 높이: 위쪽 손잡이를 끌어서 키운다 (기억해 둔다) */
  const HK = 'show_tl_height', H0 = 150, minH=106; let tall = H0; try { const h = Number(localStorage.getItem(HK)); if (h >= minH && h <= 900) tall = h; } catch (_) { } const upright=matchMedia('(max-width:900px) and (orientation:portrait)'); const visibleHeight = () => upright.matches ? minH : Math.min(tall, Math.max(H0, main.clientHeight - 170));      // 세운 휴대폰은 낮은 시간표로
  let timelineWidth=300, timelineHeight=visibleHeight(), drawnDpr=0; cv.style.height=timelineHeight+"px";      // tall: 소리 모양 줄까지 넣은 높이
  function fitPouch(){
    const box=$('pouchBox');
    if(!box||!tl.offsetHeight||!box.offsetHeight||!main.contains(box))return;
    const bottom=tl.getBoundingClientRect().top-6;
    let top=box.getBoundingClientRect().top;
    if(top>bottom-136 && box.style.top){
      box.style.top=Math.max(0,box.offsetTop+bottom-136-top)+'px';
      top=box.getBoundingClientRect().top;
    }
    const height=Math.max(36,Math.floor(bottom-top))+'px';
    if(box.style.getPropertyValue('--showRoom')!==height)box.style.setProperty('--showRoom',height);
  }
  const observer=new ResizeObserver(fitPouch);
  observer.observe(tl);observer.observe(main);
  function watchPouch(){
    const box=$('pouchBox');if(!box)return;
    observer.observe(box);
    new MutationObserver(fitPouch).observe(box,{attributes:true,attributeFilter:['style','class']});
  }
  watchPouch();
  let gripD = null; const grip = $('tlGrip');
  grip.addEventListener('pointerdown', e => { gripD = { y0: e.clientY, h0: visibleHeight() }; try { grip.setPointerCapture(e.pointerId); } catch (_) { } });
  grip.addEventListener('pointermove', e => { if (!gripD) return; const mx = Math.max(H0, main.clientHeight - 170); tall = Math.round(Math.max(minH, Math.min(mx, gripD.h0 + (gripD.y0 - e.clientY)))); S.dirty = true; draw(); });
  grip.addEventListener('pointerup', () => { if (!gripD) return; gripD = null; try { localStorage.setItem(HK, String(tall)); } catch (_) { } });
  grip.addEventListener('dblclick', () => { tall = H0; try { localStorage.removeItem(HK); } catch (_) { } S.dirty = true; draw(); });

  /* ---------- 상태 ---------- */
  const S = { song: null, missingAudio: null, secs: [], cur: null, dur: 0, pps: 40, peaks: null, playing: false, repeat: false, dirty: true, scale: 1, name: '', nextId: 1, loading: false };
  const f2 = v => (Math.round(v * 100) / 100).toFixed(2), f1 = v => (Math.round(v * 10) / 10).toFixed(1), ZERO = () => new Array(12).fill(0);
  const delaySec = () => (Number((S.song || S.missingAudio)?.delayMs) || 0) / 1000;
  let firstShow = false;
  function showTerms() {
    if (firstShow || document.body.dataset.mode !== 'show') return;
    firstShow = true;
    try { if (localStorage.getItem('show_terms_seen') === '1') return; } catch (_) {}
    try { localStorage.setItem('show_terms_seen', '1'); } catch (_) {}
  }
  const song = () => S.song;
  const dur = () => Math.max(S.dur || au.duration || 0, 1);
  const curSec = () => S.secs.find(s => s.id === S.cur) || null;
  window.currentShowClip = curSec;
  const info = (id, t) => { const el = $(id); if (el) el.innerHTML = t; };
  const emitShow = (type, d) => { try { window.dispatchEvent(new CustomEvent('show:event', { detail: Object.assign({ type }, d || {}) })); } catch (_) { } };      // 공연 미션이 듣는 읽기 전용 알림 (동작에는 영향 없음)
  const newSec = (name, start, end, code) => ({ id: 's' + (S.nextId++), name, start, end, code: code || '', off: 0, steps: [], clipDur: 0, startD: ZERO(), endD: ZERO(), zero: true });

  /* ---------- 클립 시간 계산 (코드 → 동작별 시각) ---------- */
  function compute(rows=S.secs) {
    if (typeof parseMotion !== 'function') return;
    let delay = Number($('pDelay') && $('pDelay').value) || 25, D = ZERO();
    rows.forEach(sec => {
      sec.startDelay=delay;
      let steps = []; try { steps = parseMotion(sec.code || '', delay, S.scale); } catch (e) { steps = []; }
      sec.hasMotion = steps.some(st => st.t === 'work' || st.t === 'home');      // 주석·쉼·불빛만 있으면 로봇 동작은 비어 있다
      delay=steps.endDelay??delay;
      let t = 0; sec.startD = D.slice(); sec.steps = steps.map(st => {
        const o = { t: st.t, start: t, dur: 0, ln: st.ln, from: D.slice(), to: D.slice() };
        o.dur = motionStepMs(st,S.scale) / 1000;
        if (st.t === 'work') o.to = D.map((v, i) => v + st.d[i]);
        else if (st.t === 'home') o.to = ZERO();
        D = o.to.slice(); t += o.dur; return o;
      });
      sec.clipDur = t; sec.endD = D.slice(); sec.zero = sec.endD.every((v, i) => Math.abs(v - sec.startD[i]) < .6);       // 클립 처음과 끝의 자세가 같으면 «합이 0»
      sec.leds = []; steps.forEach((st, i) => { if (displayEvent(st)) sec.leds.push({ t: sec.steps[i].start, s: st }); });      // 네오픽셀 색 바꾸기 (클립 안 시각)
    });
  }
  function ledList() {      // 공연 전체(음악 시각) 네오픽셀 색 목록 — 물리 모드가 꺼진 «시간표 보기» 에서 3D 막대 색을 켠다 (2026-12-03). 클립을 끌어 옮겨도 맞게 매번 만든다(클립 몇 개라 가볍다)
    const l = []; S.secs.forEach(sec => (sec.leds || []).forEach(e => l.push({ t: clipStart(sec) + e.t, s: e.s }))); l.sort((a, b) => a.t - b.t); return l;
  }
  const hasMatrix = () => S.secs.some(sec=>sec.leds?.some(({s})=>s.t==='matrix'));
  const clipStart = sec => sec.start + sec.off / 1000, clipEnd = sec => clipStart(sec) + sec.clipDur;
  /* 공연 탭에서 재생 중인 코드 줄 — 코드 탭처럼 입력창에서 «지금 실행 중인 줄» 을 따라가게 한다 (물리 모드와 상관없이 시간표 시각으로 찾는다) */
  window.showPlayLine = code => {
    if (!inShow() || !S.playing) return null;
    const t = simT(), sec = S.secs.find(q => t >= clipStart(q) && t < clipEnd(q));
    if (!sec || !sec.steps.length) return null;
    const lt = t - clipStart(sec); let lo = 0, hi = sec.steps.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (sec.steps[m].start <= lt) lo = m; else hi = m - 1; }
    const ln = sec.steps[lo]?.ln; if (!Number.isInteger(ln)) return null;
    if (code === sec.code) return ln;
    const at = sec.code ? code.indexOf(sec.code) : -1;      // «전체 코드 보기» 일 때는 구간 코드가 시작하는 줄만큼 밀린다
    return at < 0 ? null : code.slice(0, at).split('\n').length - 1 + ln;
  };
  function poseAt(tc) {                                              // tc: 코드 시간이 아니라 «음악 시간» 기준 시계(편집기 안에서는 음악 시간으로 계산하고 지연값은 로봇 신호에만 쓴다)
    let pose = ZERO();
    for (const sec of S.secs) {
      const st = clipStart(sec); if (tc < st) { pose = sec.startD.slice(); break; }
      const lt = tc - st; if (lt >= sec.clipDur) { pose = sec.endD.slice(); continue; }
      let lo = 0, hi = sec.steps.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (sec.steps[m].start <= lt) lo = m; else hi = m - 1; }
      const o = sec.steps[lo]; if (!o) return sec.startD.slice();
      if (o.t !== 'work' && o.t !== 'home' || o.dur <= 0) return o.to.slice(); const k = Math.max(0, Math.min(1, (lt - o.start) / o.dur)); return o.from.map((v, i) => v + (o.to[i] - v) * k);
    }
    return pose;
  }
  /* ---------- 물리 모드 (공연 탭에서도 쓴다) ----------
     물리 모드가 켜져 있으면 로봇은 «시간표 자세»가 아니라 «합친 공연 코드를 물리 계산으로 실행한 모습»이다.
     · 음악이 시계: 재생 중에는 음악 시간(au.currentTime)이 물리 실행의 시계다 (index.html musClock 이 window.EXTCLK 를 먼저 본다)
     · 시간표를 옮기거나 코드가 바뀌면: 처음부터 빠르게 계산해서 그 시각까지 가고 거기서 기다린다 (물리는 되감을 수 없어서) */
  const physOn = () => typeof PH !== 'undefined' && !!PH.on && !!PH.world;
  const PHS = { code: '', busy: false, tok: 0 };
  const physCode = () => program(true).text;
  const clk = { on: false, t: 0, a: 0 };      // 재생 시작 순간의 (벽시계, 음악 위치)
  const rebase = () => { clk.t = performance.now(); clk.a = au.currentTime; clk.on = true; };
  const simT = () => Math.max(0, au.currentTime - delaySec());
  window.EXTCLK = () => (document.body.dataset.mode === 'show' && physOn() && PH.run && !au.paused && !PHS.busy ? simT() : null);
  async function physSeek(T) {            // 물리 실행을 지금 공연 코드로 준비하고 음악 시각 T 에서 멈춰 둔다
    if (!physOn() || typeof phRun !== 'function' || document.body.dataset.mode!=='show') return false; const tok = ++PHS.tok;
    if (PH.dt < 0.0019) { PH.dt = 0.002; try { PH.world.timestep = 0.002; } catch (e) { } PHS.dtRaised = true; }      // 공연 탭의 물리는 처음부터 계산 간격 2ms (음악·로봇 제어와 함께 돌려도 여유가 있게). 이 탭을 나가면 1ms 로 돌려 놓는다
    PHS.busy = true;
    try {
      const dl = Number($('pDelay') && $('pDelay').value) || 25, code = physCode(), key = code + '|' + dl; PH.seeking = true; PH.paused = true;
      // Restore a visited pose or rehearse from neutral without simulating the whole song.
      PH.showLite=true;
      phRun(code,dl,S.scale);
      PHS.code=key+'|'+S.scale;
      if (!PH.run) return false;
      PH.seeking=true;PH.paused=true;
      const rehearsal=showJump(T);
      if(rehearsal)toast('처음 보는 구간이라 기본 자세에서 연습해요. 전체 이동은 처음부터 재생해요.');
      if (PH.run && typeof phSync === 'function') phSync(); return true;
    } finally { if (tok === PHS.tok) { PH.seeking = false; PHS.busy = false; PH.paused = starting || au.paused; syncUI(); } }
  }
  async function autoPhys() {
    if(document.body.dataset.mode!=='show')return;
    PH.showLite=true;
    let on=true;try{on=localStorage.getItem('show_phys_on')!=='0';}catch{}
    try { if (on && !physOn() && typeof phOn === 'function') { PH.userOff = false; await phOn(true); } else if (!on && physOn()) { PH.userOff = true; phOff(true); } } catch (e) { }
    if(document.body.dataset.mode!=='show')return;
    if(physOn() && PH.dt<.0019){PH.dt=.002;PH.world.timestep=PH.dt;PHS.dtRaised=true;}
    if (physOn() && au.paused && !starting && curSec()?.clipDur) physSeekSoon(simT());
  }
  /* 컴퓨터가 물리 계산을 따라가지 못하면(시뮬이 음악보다 0.35초 넘게 2초 동안 늦으면) 스스로 가볍게 한다:
     ① 계산 간격을 1ms → 2ms (비용이 절반) ② 그래도 늦으면 물리 모드를 끄고 «부드러운 보기»(시간표 자세)로 — 음악과 정확히 맞는다. */
  let lagBad = 0;
  setInterval(() => {
    if (document.body.dataset.mode !== 'show' || !S.playing || !physOn() || !PH.run || PHS.busy || physT || PH.paused || PH.seeking) { lagBad = 0; return; }
    const lag = simT() - (PH.sim - PH.run.t0); lagBad = lag > 0.35 ? lagBad + 1 : Math.max(0, lagBad - 1);
    if (lagBad < 4) return; lagBad = 0;
    try {
      if (PH.dt < 0.0019) { PH.dt = 0.002; try { PH.world.timestep = 0.002; } catch (e) { } if (typeof toast === 'function') toast('컴퓨터가 물리 계산을 따라가지 못해서 계산을 가볍게 바꿨어요'); }
      else if(window.PERF && PERF.lvl<PERF.maxLevel){
        if(PHS.oldQuality?.generation!==PERF.generation)PHS.oldQuality={generation:PERF.generation,lvl:PERF.lvl};
        PERF.set(PERF.lvl+1,true);
      }
      else { PH.userOff = true; phOff(true); if (typeof toast === 'function') toast('물리 계산이 너무 느려서 물리 모드를 껐어요 — 시간표 자세로 음악에 맞춰 보여 줘요 (⚖️ 단추로 다시 켤 수 있어요)'); S.dirty = true; }
    } catch (e) { }
  }, 500);

  let physT = 0; function physSeekSoon(T) { clearTimeout(physT); physT = 0; physT = setTimeout(() => { physT = 0; if (physOn() && !starting && !au.concert && document.body.dataset.mode === 'show') physSeek(au.paused ? T : simT()).catch(() => { }); }, 150); }      // 재생 중에 시간표를 옮기면 음악만 가고 3D 로봇이 멈춰 있었다 — 새 시각에 맞춰 이어 간다
  async function physPlay() {                // ▶ 를 누르기 전에: 지금 시각까지 물리를 맞춰 둔다
    clearTimeout(physT); physT = 0;if (!physOn()) return; const T = simT(), code = physCode();
    const off = !PH.run || PHS.code !== code + '|' + (Number($('pDelay') && $('pDelay').value) || 25)+'|'+S.scale || Math.abs((PH.sim - PH.run.t0) - T) > 0.35;
    if (off) await physSeek(T);
  }
  let lastD = null;
  function render() {
    if(starting)return;
    if (physOn()) {
      const leds=PH.run?.leds||ledList();
      if(!PH.run)neoAt(leds,simT());
      if(au.ended&&!StudioMatrix.holds(leds._matrix?.s))StudioMatrix.cancel();
      lastD = null; return;
    }
    try {
      if (typeof ensureRobot === 'function' && !ensureRobot()) return; if (typeof ensureFlat === 'function') ensureFlat();
      const leds=ledList();
      if (typeof neoAt === 'function') neoAt(leds, simT());
      if(au.ended&&!StudioMatrix.holds(leds._matrix?.s))StudioMatrix.cancel();      // 네오픽셀 색 (자세가 그대로여도 색은 바뀔 수 있어서 먼저)
      const D = poseAt(simT()); if (lastD && D.length === lastD.length && D.every((v, i) => Math.abs(v - lastD[i]) < 1e-6) && typeof curD !== 'undefined' && curD.length === D.length && curD.every((v, i) => Math.abs(v - D[i]) < 1e-6)) return;      // 자세가 그대로(쉬는 구간 등)면 3D 부품을 다시 놓지 않는다
      lastD = D.slice(); if (typeof applyD === 'function') applyD(D);
    } catch (e) { }
  }

  /* ---------- 소리 모양 ---------- */
  let peakTok = 0;      // 곡을 빨리 바꾸면 늦게 끝난 앞 곡 파형이 새 곡을 덮었다 (공통검토 #115)
  async function loadPeaks() {
    const tok = ++peakTok; S.peaks = null; S.bad = false; draw(); const e = song(); if (!e || e.youtube) return; let ac = null;
    try {
      const buf = await (await fetch(e.url)).arrayBuffer(), Ctx = window.AudioContext || window.webkitAudioContext; ac = new Ctx(); const dec = await new Promise((ok, no) => ac.decodeAudioData(buf, ok, no));
      if (tok !== peakTok) return;
      const ch = dec.getChannelData(0), per = Math.max(1, Math.floor(dec.sampleRate / 100)), n = Math.ceil(ch.length / per), pk = new Float32Array(n);
      for (let i = 0; i < n; i++) { let m = 0; const a = i * per, b = Math.min(ch.length, a + per); for (let j = a; j < b; j += 4) { const v = Math.abs(ch[j]); if (v > m) m = v; } pk[i] = m; }
      S.peaks = pk; S.dur = e.duration || dec.duration; ensureSections(); draw();
    } catch (err) { if (tok !== peakTok) return; S.peaks = null; S.dur = e.duration || au.duration || 0; if (!(S.dur > 0)) { audioBad(); return; } ensureSections(); draw(); }
    finally { try { if (ac) ac.close(); } catch (_) { } }      // 읽지 못한 음악에서도 닫는다 (공통검토 #115)
  }
  /* 읽을 수 없는 음악 파일 — «소리 모양을 읽는 중…» 에서 멈춰 있던 것을 이유와 할 일로 바꾼다 (공통검토 #46) */
  const audioReadError = '⚠ 이 음악 파일은 읽을 수 없어요 — ① 에서 MP3·WAV·M4A 파일을 다시 골라 주세요';
  function audioBad() { S.peaks = null; S.bad = true; draw(); info('edSecInfo', audioReadError); if (typeof toast === 'function') toast(audioReadError); }      // 읽지 못한 곡이면 전송 칸도 숨겨요.
  const sectionFallsAfterSong = (sec, index, duration) => index > 0 && sec.start >= duration - 0.05;
  function ensureSections() {                                          // 음악이 들어오면 처음엔 구간 하나(전체) — 지금 입력창 코드를 그 클립으로
    if (S.loading) return;
    const known = [S.dur, au.duration].some(v => isFinite(v) && v > 0);      // 곡 길이를 아직 모르면(0·NaN) 1초로 보고 구간을 자르고 자동 저장까지 했다 → 알 때까지 기다린다 (공통검토 #14)
    if (window.CoopUI?.guest() || !known && S.secs.length) { compute(); syncUI(); if (inShow()) loadTa(); return; }
    const d = dur(); if (!S.secs.length) { S.secs = [newSec('구간 1', 0, d, S.looseCode)]; S.cur = S.secs[0].id; }
    else {
      /* 더 짧은 곡으로 바꾸면(2026-12-03): 새 곡 끝보다 뒤에서 시작하는 구간은 없앤다 — «8초~5초» 처럼 뒤집히지 않게.
         그 구간에 쓴 코드는 버리지 않고 남는 마지막 구간 클립 끝에 주석과 함께 옮겨 두고, 무엇을 했는지 알려 준다 */
      const out = S.secs.filter((s, i) => sectionFallsAfterSong(s, i, d));
      if (out.length) {
        S.secs = S.secs.filter(s => !out.includes(s)); const keep = S.secs[S.secs.length - 1], moved = out.filter(s => String(s.code || '').trim());
        if (moved.length) keep.code = String(keep.code || '').replace(/\s+$/, '') + moved.map(s => '\n\n// ↓ 곡이 짧아져서 옮겨 온 «' + s.name + '» (' + f1(s.start) + '~' + f1(s.end) + '초) 코드 — 필요 없으면 지워요\n' + String(s.code).replace(/\s+$/, '')).join('');
        if (!S.secs.some(s => s.id === S.cur)) S.cur = keep.id;
        const t = '⚠ 새 곡(' + f1(d) + '초)이 더 짧아서 ' + out.map(s => '«' + s.name + '»').join(', ') + ' 구간을 없앴어요' + (moved.length ? ' — 그 코드는 «' + keep.name + '» 클립 끝으로 옮겨 두었어요' : '') + '. 시간표에서 구간을 다시 나눠 주세요';
        S.trimNote = t; if (typeof toast === 'function') toast(t); autosaveSoon();      // 구간 정보 맨 위에 남겨 둔다 (구간을 다시 나누거나 다른 곡을 고르면 지운다)
      }
      const last = S.secs[S.secs.length - 1]; if (last.end < d - .01 || last.end > d + .01) last.end = d;
    }
    compute(); syncUI(); if (inShow()) loadTa();
  }

  /* ---------- 그리기 ---------- */
  /* 줄 배치: 맨 위 눈금 · 소리 모양 · 구간 줄 · 클립 줄. 시간표 높이를 늘리면 소리 모양·구간 줄·클립 줄이 같이 커진다 */
  const lay = () => { const H = visibleHeight(), av = H - 24, AH = Math.max(17, Math.round(av * .17)), CH = Math.max(18, Math.round(av * .23)), LH = Math.max(18, Math.round(av * .21)), AY = H - 6 - AH, CY = AY - 5 - CH, LY = CY - 5 - LH, no = song()?.youtube ? LY - 18 : 0; return { H: H - no, AH, CH, LH, AY: AY - no, CY: CY - no, LY: LY - no }; };      // 유튜브는 소리 모양이 없으니 그 줄을 접는다
  const LYv = () => lay().LY, CYv = () => lay().CY, LH_ = () => lay().LH, CH_ = () => lay().CH;
  const ALL = '__all__';      // «전체 클립» 줄을 고른 상태 — 모든 클립이 합쳐진 코드(미세 조정한 basic.pause 포함)를 읽기 전용으로 보여 준다
  function size() {                                                  // S.pps(1초가 몇 칸인지)는 항상 «실제 칸 수». 가장 작게는 화면에 꽉 차게, 가장 크게는 1초 1200칸(또는 캔버스 한계)
    const d = dur(), fit = Math.max(1, (sc.clientWidth - 2) / d), mx = Math.max(fit, Math.min(1200, 30000 / d)); S.pps = Math.max(fit, Math.min(mx, S.pps)); const w = Math.max(1, Math.ceil(d * S.pps)); timelineWidth=w; timelineHeight=lay().H; return d;
  }
  function emptyBadge(sec, pps) { const w = (sec.end - sec.start) * pps, inset = w >= 22 ? 7 : 1; return { x: sec.start * pps + inset, y: CYv() + (CH_() - 17) / 2, w: Math.max(0, Math.min(58, w - inset * 2)), h: 17 }; }
  function draw() {
    const d = size(), W = timelineWidth, H = timelineHeight, pps = W / d;
    cv.style.width=W+"px"; cv.style.height=H+"px";
    drawnDpr=devicePixelRatio;
    screen2D(cv,W,H,null,W,H); g.clearRect(0, 0, W, H); g.fillStyle = '#0b0f18'; g.fillRect(0, 0, W, H);
    const vx0 = Math.max(0, sc.scrollLeft - 4), vx1 = Math.min(W, sc.scrollLeft + sc.clientWidth + 4), L = lay(), fs = Math.max(11, Math.min(17, Math.round(L.LH * .46)));
    const step = pps > 700 ? .1 : pps > 250 ? .5 : pps > 80 ? 1 : pps > 30 ? 5 : 10; g.fillStyle = '#8f9cc0'; g.font = '11px sans-serif'; g.strokeStyle = '#1d2740'; g.lineWidth = 1;
    for (let k = Math.max(0, Math.floor(vx0 / pps / step)); k * step <= Math.min(d, vx1 / pps + step); k++) { const sv = k * step, x = Math.round(sv * pps) + .5, major = Math.abs(sv - Math.round(sv)) < 1e-6; g.strokeStyle = major ? '#26324f' : '#18203a'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); if (major || step >= 1) g.fillText((Math.round(sv * 10) / 10) + '초', x + 3, 11); }
    if(cv.dataset.sectionTop!==String(L.LY))cv.dataset.sectionTop=L.LY;
    const wTop = 18, wBot = LYv() - 6, wMid = (wTop + wBot) / 2, wAmp = (wBot - wTop) / 2 * .95;
    if (song()?.quiet) { g.fillStyle = '#8f9cc0'; g.fillText(song().gift ? '🔇 음악은 따로 골라요' : '🔇 음악은 방장 컴퓨터에 있어요' + (song().cut ? '' : ' — 같은 음악 파일을 ① 에서 고르면 여기서도 들려요'), vx0 + 12, wMid); }
    else if (S.peaks) { g.fillStyle = '#3f568a'; for (let x = Math.floor(vx0); x < vx1; x++) { const i = Math.floor(x / pps * 100), v = S.peaks[Math.min(S.peaks.length - 1, i)] || 0, h = Math.max(1, v * wAmp); g.fillRect(x, wMid - h, 1, h * 2); } }
    else { g.fillStyle = '#8f9cc0'; g.fillText(song()?.youtube ? '' : au.src ? (S.bad ? '⚠ 음악 파일을 읽을 수 없어요 — ① 에서 MP3·WAV 파일을 다시 골라 주세요' : '소리 모양을 읽는 중…') : '① 에서 음악을 골라 주세요', 8, wMid); }
    S.secs.forEach((sec, i) => {
      const x = sec.start * pps, w = Math.max(2, (sec.end - sec.start) * pps), on = sec.id === S.cur, over = sec.clipDur + sec.off / 1000 > sec.end - sec.start + .01;
      const co = window.CoopUI?.look(sec); g.fillStyle = co ? co.fill : on ? '#2d4f9c' : '#26344f'; g.fillRect(x, LYv(), w - 1, LH_()); g.strokeStyle = on ? '#ffd166' : '#4a5a88'; g.lineWidth = on ? 2 : 1; g.strokeRect(x + .5, LYv() + .5, w - 2, LH_() - 1);
      g.fillStyle = '#fff'; g.font = fs + 'px sans-serif';
      const inBox = (y, h, txt, tx) => { if (w < 26) return; g.save(); g.beginPath(); g.rect(x + 1, y, w - 3, h); g.clip(); g.fillText(txt, tx, y + h / 2 + fs * .35); g.restore(); };      /* 칸 밖으로 넘친 글씨가 옆 구간과 겹쳤다 — 칸 안에서만, 좁으면 생략 (2026-12-05) */
      inBox(LYv(), LH_(), (co ? co.text : sec.name) + '  ' + f1(sec.end - sec.start) + '초', x + 5);
      const cs = clipStart(sec) * pps, cw = Math.max(0, sec.clipDur * pps);                      // 클립: 칠한 부분(초록/빨강) + 남은 칸(점선 테두리)
      g.fillStyle = 'rgba(80,100,150,.18)'; g.fillRect(x, CYv(), w - 1, CH_());
      if (cw > 0) { g.fillStyle = over ? '#d94a4a' : sec.zero ? '#2fa36a' : '#3b9a9a'; g.fillRect(cs, CYv(), Math.min(cw, W - cs), CH_()); }
      g.setLineDash([3, 3]); g.strokeStyle = '#5a6a98'; g.strokeRect(x + .5, CYv() + .5, w - 2, CH_() - 1); g.setLineDash([]);
      let labelX = Math.max(x, cs) + 4;
      if (!sec.hasMotion) { const b = emptyBadge(sec, pps); if (b.w > 0) { g.fillStyle = '#171e2f'; g.fillRect(b.x, b.y, b.w, b.h); g.strokeStyle = '#ffb084'; g.lineWidth = 1; g.strokeRect(b.x + .5, b.y + .5, Math.max(0, b.w - 1), b.h - 1); g.fillStyle = '#ffb084'; g.font = '11px sans-serif'; if (b.w >= 58) g.fillText(emptyLabel, b.x + 5, b.y + 12); else if (b.w >= 12) g.fillText('!', b.x + 4, b.y + 12); g.font = fs + 'px sans-serif'; labelX = Math.max(labelX, b.x + b.w + 4); } }
      g.fillStyle = '#fff'; inBox(CYv(), CH_(), sec.clipDur > 0 ? f1(sec.clipDur) + '초' + (over ? ' ⚠ 넘침' : '') : sec.leds?.length ? '💡 불빛만' : '', labelX);
      if (w < 26 && over) { g.fillStyle = '#ff5c5c'; g.fillRect(x, LYv(), w - 1, 4); }      // 좁아서 «⚠ 넘침» 글씨를 못 쓰면 칸 위에 빨간 줄 — 마우스를 올리면 이름·시간이 나온다 (공통검토 #155)
    });
    { const AY = L.AY, AH = L.AH, on = S.cur === ALL, tot = S.secs.reduce((m, q) => Math.max(m, q.clipDur > 0 ? clipStart(q) + q.clipDur : m), 0);      // 전체 클립 줄: 모든 구간의 클립이 한 줄로 깔린다
      g.fillStyle = on ? '#4a3d10' : '#262238'; g.fillRect(0, AY, W, AH);
      S.secs.forEach((q, i) => { const x = q.start * pps, w = (q.end - q.start) * pps; if (i % 2) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, AY, w, AH); } if (i) { g.strokeStyle = '#4a4470'; g.beginPath(); g.moveTo(Math.round(x) + .5, AY); g.lineTo(Math.round(x) + .5, AY + AH); g.stroke(); } });
      g.strokeStyle = on ? '#ffd166' : '#5a4f8a'; g.lineWidth = on ? 2 : 1; g.strokeRect(.5, AY + .5, W - 1, AH - 1); g.lineWidth = 1;
      g.fillStyle = '#fff'; g.font = fs + 'px sans-serif'; g.fillText('📜 전체 코드' + (tot > 0 ? '  ' + f1(tot) + '초' : '') + (on ? '  (읽기 전용)' : '  · 눌러서 합쳐 보기'), Math.max(8, vx0 + 8), AY + AH / 2 + fs * .35); }
    const px = au.currentTime * pps; g.strokeStyle = '#ff4d4d'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, H); g.stroke(); g.lineWidth = 1;
    const tm = $('tlTime'); if (tm) tm.innerHTML = '<b>' + f2(au.currentTime) + '</b> / ' + f2(d) + ' 초' + (delaySec() ? ' · 지연값 ' + Math.round(delaySec() * 1000) + 'ms' : '');
    S.dirty = false;
  }
  function follow() { if (!$('tlFollow').checked || !S.playing) return; const x = au.currentTime / size() * timelineWidth; if (x < sc.scrollLeft + 20 || x > sc.scrollLeft + sc.clientWidth - 60) sc.scrollLeft = Math.max(0, x - sc.clientWidth * .3); }

  /* ---------- 사이드 화면 ---------- */
  const fitBox=document.createElement('details');
  fitBox.id='edFitLength';

  fitBox.innerHTML='<summary><span>⏱ 구간에 맞추기</span><small></small></summary><div id="fitPanel">'+
    '<div class="fitChoices"><button type="button" data-fit="pause" title="쉬는 시간만 바꿔요">⏸ 쉬기만</button>'+
    '<button type="button" data-fit="work" title="동작의 빠르기만 바꿔요">🏃 속도만</button>'+
    '<button type="button" data-fit="both" title="동작과 쉬기를 같은 비율로 조절해요">⚖️ 함께</button></div>'+
    '<div class="edInfo" role="status"></div><button type="button" hidden>↶ 맞추기 취소</button></div>';
  $('tlSel').after(fitBox);
  const fitPanel=$('fitPanel');
  document.addEventListener('pointerdown',e=>{
    if(fitBox.open&&!fitBox.contains(e.target)&&!e.target.closest?.("#coach"))fitBox.open=false;
  },true);
  document.addEventListener('keydown',e=>{
    if(fitBox.open&&e.key==='Escape'){fitBox.open=false;fitBox.querySelector('summary').focus();e.stopPropagation()}
  },true);
  const choices=[...fitBox.querySelectorAll('[data-fit]')], revert=fitPanel.lastElementChild;
  const fitNote=fitBox.querySelector('[role=status]'), fitDiff=fitBox.querySelector('small');
  const fitCss=document.createElement('style');
  fitCss.textContent=`
    #shTl .tlHead{position:relative;gap:5px 8px}
    #shTl #tlSel{max-width:22%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #shTl.noSong #edFitLength{display:none}
    #shTl.fitOpen:not(#_){z-index:180}
    #edFitLength{margin:0;padding:0;background:none;border:0;position:static}
    #edFitLength summary{display:flex;align-items:center;cursor:pointer;white-space:nowrap;list-style:none;padding:0}
    #edFitLength summary::-webkit-details-marker{display:none}
    #edFitLength summary span{border:1px solid #48678c;border-radius:6px;padding:4px 7px;background:#223550;color:#e3f1ff}
    #edFitLength summary span::after{content:' ▴'}
    #edFitLength[open] summary span::after{content:' ▾'}
    #edFitLength summary:hover span,#edFitLength[open] summary span{background:#315685}
    #edFitLength small{font-size:12px;font-weight:600}
    #fitPanel{position:absolute;bottom:calc(100% + 6px);left:clamp(0px,15%,max(0px,100% - 315px));width:min(315px,100%);box-sizing:border-box;background:#182439;border:1px solid #577ba6;border-radius:9px;padding:5px 10px 10px;box-shadow:0 6px 22px #0007;z-index:2}
    #fitPanel .edInfo{margin:5px 0;font-size:12px;line-height:1.5}
    @media(max-width:1150px){#shTl .tlHead{gap:4px}#shTl .tlHead button{padding:3px 6px}#shTl #tlSel{max-width:14%}}
  `+'#edFitLength .fitChoices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:6px 0}'+
    '#edFitLength .fitChoices button{min-width:0;padding:6px 0;white-space:nowrap;font-size:clamp(11px,calc(1vw / var(--z)),13px)}'+
    '#edFitLength small{color:#91d6ff;margin-left:4px}#edFitLength [hidden],#edFitLength[hidden]{display:none!important}'+
    '.fitNumber{background:#ffda70!important;color:#142034!important;border-radius:3px;animation:fitBlink .65s ease-in-out 3}'+
    '@keyframes fitBlink{50%{background-color:#fff5d2;box-shadow:0 0 7px #ffbf42}}'+
    '@media(prefers-reduced-motion:reduce){.fitNumber{animation:none}}';
  document.head.append(fitCss);
  let previousFit=null;
  function syncFit(){
    const sec=curSec();
    fitBox.hidden=!sec?.clipDur || ta.readOnly;
    revert.hidden=!previousFit || previousFit.sec!==sec || previousFit.after!==ta.value;
    revert.disabled=!au.paused || starting;
    if(fitBox.hidden){fitBox.open=false;return}
    const diff=sec.clipDur-(sec.end-clipStart(sec));
    const matched=Math.abs(diff)<.005;
    fitDiff.textContent=matched?'✓ 맞아요':f2(Math.abs(diff))+'초 '+(diff>0?'넘어요':'남아요');
    fitDiff.style.color=matched?'#71efac':diff>0?'#ffbd75':'#91d6ff';
    const work=sec.steps.some(s=>s.t==='work'), pause=sec.steps.some(s=>s.t==='pause');
    const short=diff>sec.steps.reduce((sum,s)=>sum+(s.t==='pause'?s.dur:0),0)+.00001;
    for(const b of choices)b.disabled=revert.disabled || (b.dataset.fit==='pause'?!pause||short:b.dataset.fit==='work'?!work:!work||!pause);
    fitNote.textContent=!work&&!pause?'조절할 동작이나 쉬기가 없어요.':!pause?'쉬기가 없어서 속도만 바꿀 수 있어요.':!work?'쉬는 시간만 바꿀 수 있어요.':short?'쉬기만 줄여서는 시간이 부족해요. 속도만 또는 함께를 골라요.':'선택한 구간의 코드 숫자가 바뀌어요.';
  }
  // Count every execution of a source line, but edit the line only once.
  function fitCode(sec,mode){
    const source=sec.code, originalLines=source.split('\n'), lines=originalLines.slice(), rows=new Map();
    const target=Math.round((sec.end-clipStart(sec))*1000);
    const parse=code=>parseMotion(code,sec.startDelay,S.scale);
    const duration=st=>motionStepMs(st,S.scale);
    const steps=parse(source);
    if(target<=0 || steps.cutLine || lintMotion(source,sec.startDelay).some(x=>x.level==='error'))
      throw Error('구간의 시작 위치와 코드 오류를 먼저 확인해 주세요.');
    let fixed=0;
    for(const st of steps){
      const work=st.t==='work', ln=st.ln, line=lines[ln]||'';
      const match=work ? /^(\s*(?:await\s+)?Work\s*\()([^)]*)\)/.exec(line)
        : st.t==='pause' && !st.neoWait && /^(\s*(?:await\s+)?(?:basic\s*\.\s*)?pause\s*\(\s*)(\d*\.?\d+)\s*\)/.exec(line);
      if(!match || (mode!=='both' && mode!==st.t)){fixed+=duration(st);continue;}
      const args=match[2].split(','), implicit=work && args.length===12;
      const raw=implicit?'':args.at(-1).trim();
      const start=match[1].length+match[2].trimEnd().length-raw.length;
      if(!rows.has(ln))rows.set(ln,{ln,work,start,raw,implicit,units:work?Math.floor(st.sp)+1:st.ms,ms:0,cost:0});
      const row=rows.get(ln);
      row.ms+=duration(st);
      row.cost+=work?st.ms/row.units*S.scale:1;
    }
    const all=[...rows.values()], moves=all.filter(r=>r.work), rests=all.filter(r=>!r.work);
    const sum=list=>list.reduce((n,r)=>n+r.ms,0);
    const budget=target-fixed, original=sum(all);
    if(!original || budget<0 || (mode==='both'&&(!moves.length||!rests.length)))
      throw Error('이 방법으로는 맞출 수 없어요. 다른 방법을 골라 주세요.');
    const ratio=budget/original;
    if(moves.length && (ratio<.25 || ratio>10))throw Error('속도 차이가 너무 커요. 동작 수나 구간 길이를 바꿔 주세요.');
    // Distribute integer-step rounding over different commands without expanding loops.
    function distribute(list,amount,min){
      const base=sum(list);
      let left=amount;
      for(const r of list){
        const ideal=base?r.ms*amount/base:amount/list.length;
        r.value=Math.max(min,Math.floor(ideal/r.cost));
        r.fraction=ideal/r.cost-r.value;
        left-=r.value*r.cost;
      }
      for(const r of [...list].sort((a,b)=>b.fraction-a.fraction)){
        if(left+1e-5>=r.cost){r.value++;left-=r.cost;}
      }
      return left;
    }
    const remainder=distribute(moves,sum(moves)*ratio,2);
    if(rests.length)distribute(rests,budget-sum(moves)*ratio+remainder,0);
    const changed=[];
    for(const r of all){
      const value=r.value-Number(r.work);
      if(value===r.units-Number(r.work))continue;
      const line=lines[r.ln], prefix=r.implicit?', ':'';
      lines[r.ln]=line.slice(0,r.start)+prefix+value+line.slice(r.start+r.raw.length);
      changed.push({...r,start:r.start+prefix.length,value:String(value)});
    }
    if(!changed.length)throw Error('지금 값이 구간 길이에 가장 가까워요.');
    // Keep a named block's visible speed in sync with its Work arguments.
    const stack=[], headers=new Map();
    lines.forEach((line,i)=>{
      if(/^\s*\/\/ ▼ /.test(line))stack.push(i);
      if(!/^\s*\/\/ ▲\s*$/.test(line)||!stack.length)return;
      const open=stack.pop();
      const subset=moves.filter(r=>r.ln>open&&r.ln<i);
      if(!subset.length || !subset.some(r=>r.value!==r.units) || lines.slice(open+1,i).some(x=>/^\s*(?:\/\/ ▼ |for\s*\()/.test(x)))return;
      const meta=lines[open+1].match(/^\s*\/\/ @clip-speed (.*)$/);
      const body=originalLines.slice(open+(meta?2:1),i).join('\n');
      let speed=1, base=body;
      if(meta){
        try{[speed,base]=JSON.parse(meta[1]);}catch{return;}
        if(typeof base!=='string'||!Number.isFinite(speed))return;
      }
      const rate=Math.round(100*speed*sum(subset)/subset.reduce((n,r)=>n+r.cost*r.value,0))/100;
      if(rate<.25 || rate>3)throw Error('블록 속도는 0.25배에서 3배까지예요. 구간 길이를 바꿔 주세요.');
      const header='// @clip-speed '+JSON.stringify([rate,base]);
      if(meta)lines[open+1]=header;
      else headers.set(open,header);
    });
    const after=lines.flatMap((line,i)=>headers.has(i)?[line,headers.get(i)]:[line]).join('\n');
    for(const r of changed)r.ln+=[...headers.keys()].filter(i=>i<r.ln).length;
    const result=parse(after), actual=result.reduce((n,st)=>n+duration(st),0);
    if(result.cutLine || actual>target+.01 || target-actual>100 || Math.abs(actual-target)>=Math.abs(sec.clipDur*1000-target))
      throw Error('이 방법으로는 구간에 맞추기 어려워요. 다른 방법이나 구간 길이를 선택해 주세요.');
    return {after,changed};
  }
  function flashFit(changed){
    const highlighted=new Set();
    if(document.body.classList.contains('codeCanvasAvailable')){
      for(const work of [true,false]){
        const rows=changed.filter(r=>r.work===work);
        for(const face of window.motorBlockFaces(rows.map(r=>r.ln))){
          const row=face.closest('.codeBlockRow');
          const input=row?.querySelector(work?'.clipSpeed input':'.clipWaitField input');
          if(input)highlighted.add(input);
          else{
            const r=rows.find(r=>window.motorBlockFaces([r.ln]).includes(face));
            if(!r)continue;
            const badge=document.createElement('span');
            badge.textContent=work?r.value+'단계':Number(r.value)/1000+'초';
            face.append(badge);highlighted.add(badge);
          }
        }
      }
    }else{
      const pre=$('pHl'), walker=document.createTreeWalker(pre,NodeFilter.SHOW_TEXT);
      const offsets=[0];
      for(const line of ta.value.split('\n'))offsets.push(offsets.at(-1)+line.length+1);
      const queue=changed.map(r=>({...r,pos:offsets[r.ln]+r.start})).sort((a,b)=>a.pos-b.pos);
      const ranges=[];
      let pos=0,node;
      while((node=walker.nextNode())&&queue.length){
        const end=pos+node.length;
        while(queue.length&&queue[0].pos<end){
          const r=queue.shift(), start=r.pos-pos;
          if(node.data.slice(start,start+r.value.length)!==r.value)continue;
          const range=new Range();
          range.setStart(node,start);range.setEnd(node,start+r.value.length);
          ranges.push(range);
        }
        pos=end;
      }
      for(const range of ranges.reverse()){
        const span=document.createElement('span');range.surroundContents(span);highlighted.add(span);
      }
      const first=[...highlighted].at(-1);
      if(first){
        const a=first.getBoundingClientRect(), b=pre.getBoundingClientRect();
        if(a.right>b.right||a.left<b.left)ta.scrollLeft+=a.right-b.right+18;
        if(a.bottom>b.bottom||a.top<b.top)ta.scrollTop+=a.top-b.top-18;
      }
    }
    for(const el of highlighted)el.classList.add('fitNumber');
    setTimeout(()=>{
      for(const el of highlighted){
        if(el.matches('input'))el.classList.remove('fitNumber');
        else if(el.closest('#pHl'))el.replaceWith(...el.childNodes);
        else el.remove();
      }
    },2100);
  }
  revert.onclick=()=>{
    if(previousFit?.sec===curSec() && previousFit.after===ta.value && au.paused && !starting){
      const old=previousFit.before;
      previousFit=null;
      window.applyCodeEditorText(old);
    }
  };
  document.addEventListener('keydown',event=>{
    if(!inShow()||event.defaultPrevented||event.altKey||
       !(event.ctrlKey||event.metaKey)||window.studioPopup?.()||
       event.target.closest?.('input,textarea,select,[contenteditable],#pouchBox.editingMine'))return;
    const key=event.key.toLowerCase();
    if(key!=='z'&&key!=='y')return;
    const redo=key==='y'||event.shiftKey;
    if(secsStep(redo)||window.canvasHistory?.(redo)){
      if(!au.paused||starting)setPlay(false);
      event.preventDefault();event.stopPropagation();
    }
  });
  for(const button of choices)button.onclick=()=>{
    const sec=curSec();
    if(!sec || !au.paused || starting || ta.readOnly || sec.code!==ta.value)return;
    try{
      const before=sec.code,{after,changed}=fitCode(sec,button.dataset.fit);
      previousFit={sec,before,after};
      if(!window.applyCodeEditorText(after))return;
      emitShow('fit',{id:sec.id});
      fitNote.textContent='숫자 '+changed.length+'곳 변경 · '+f2(sec.clipDur)+'초 · Ctrl+Z로 되돌리기';
      // The editor can be below the fold on a tablet. Echo one example per type.
      const sample=document.createElement('div');
      for(const work of [true,false]){
        const r=changed.find(item=>item.work===work);
        if(!r)continue;
        const number=document.createElement('span');
        number.className='fitNumber';
        number.textContent=r.value;
        sample.append(work?'단계 수 ':'쉬기 ',(r.raw||'10')+' → ',number,work?'　':'ms');
        setTimeout(()=>number.classList.remove('fitNumber'),2100);
      }
      fitNote.append(sample);
      requestAnimationFrame(()=>{if(curSec()===sec&&ta.value===after)flashFit(changed);});
    }catch(error){fitNote.textContent=error.message;}
  };
  function syncUI() {
    speed.value=$('pDelay').value;
    syncFit();
    const sec = curSec(), set = (id, v) => { const el = $(id); if (el) el.disabled = v; };
    syncRepeat(sec); emptyButton.hidden = !sec || !!sec.hasMotion;
    const no = !sec || !!window.CoopUI?.locked(sec); set('edName', no || !!window.CoopUI?.guest()); ['edOffM1', 'edOffM2', 'edOffP2', 'edOffP1', 'edOffHere'].forEach(i => set(i, no));
    showTerms();
    tl.classList.toggle('noSong', !au.getAttribute('src')); document.body.classList.toggle('songOpen', !!au.getAttribute('src'));      // 곡이 없을 때 빈 시간표가 3D 로봇을 가렸다 (공통검토 #62)
    const host=tl.classList.contains('noSong')?tl.querySelector('.tlHead'):playGroup;
    if(lights.parentElement!==host)host.append(lights);
    const hasMusic = Boolean(au.getAttribute('src')) && !S.bad;
    const yt=!!song()?.youtube;
    $('musicName').title=$('musicName').textContent;
    $('multiNotice').hidden=!yt;
    $('edCut').hidden=!song()?.blob || !!song()?.youtube || !hasMusic;
    $('shSecSend').hidden = false;      // ④ 는 번호가 비지 않게 늘 보여 준다 (음악·코드가 없어도) — 선생님 요청 2026-12-16
    $('edFileBtn').classList.toggle('pri', !hasMusic);
    const steps = $('edSteps');
    if (steps) {
      if (!steps.firstElementChild) {
        steps.innerHTML = '<span>✂ 구간 나누기</span><button type="button" data-go="code" title="구간에 동작을 넣거나 고칠 때 코드 입력칸을 열어요.">🧩 클립 채우기</button>';
      }
      steps.children[0].classList.toggle('on', hasMusic && S.secs.length < 2);
      steps.children[1].classList.toggle('on', hasMusic && S.secs.length > 1);
    }
    const index = S.secs.indexOf(sec), count = S.secs.length;
    $('edClipNav').hidden = !count; $('edGauge').hidden=!sec?.clipDur;
    const position = $('edClipPosition');
    const label = index < 0 ? '전체 코드 · 구간 ' + count + '개' : '구간 '+(index+1)+' / '+count;
    if (position.textContent !== label) position.textContent = label;
    $('edClipPrev').setAttribute('aria-disabled', String(!count || index === 0));
    $('edClipNext').setAttribute('aria-disabled', String(!count || index === count - 1));
    eUpdate();
    if (S.cur === ALL) { showAll(); const gg = $('edGauge'); if (gg) { gg.className = 'edGauge'; gg.firstElementChild.style.width = '0%'; } info('edSecInfo', '📜 <b>전체 코드</b> (읽기 전용) — 클립을 시간 순서대로 이어 붙였어요. 고치려면 구간을 눌러요.'); $('tlSel') && ($('tlSel').innerHTML = '선택: <b>📜 전체 코드</b>'); return; }
    if (!sec) { info('edSecInfo', ''); const gg = $('edGauge'); if (gg) { gg.className = 'edGauge'; gg.firstElementChild.style.width = '0%'; } return; }
    const len = sec.end - sec.start, use = sec.clipDur + sec.off / 1000, pct = len > 0 ? Math.min(100, use / len * 100) : 0, over = use > len + .01;
    $('edName').value = sec.name; const gg = $('edGauge'); gg.className = 'edGauge' + (over ? ' over' : ''); gg.firstElementChild.style.width = pct.toFixed(0) + '%';
    info('edSecInfo', (S.trimNote ? '<span class="edWarn">' + escH(S.trimNote) + '</span><br>' : '') + '<b>' + escH(sec.name) + '</b> · ' + f1(sec.start) + ' ~ ' + f1(sec.end) + '초 (길이 ' + f1(len) + '초)<br>클립 ' + f1(sec.clipDur) + '초 · ' + (over ? '<span class="edWarn">⚠ 구간보다 ' + f1(use - len) + '초 길어요 — 코드를 줄이거나 구간을 늘려요</span>' : sec.clipDur <= 0 ? (sec.leds?.length ? '<span class="edOk">💡 불빛만 있는 클립이에요</span>' : '<span class="edWarn"><span class="blockPrompt">코드 주머니에서 동작을 골라요.</span><span class="textPrompt">입력창에 코드를 써요.</span></span>')      /* 불빛·표정만 있는 클립을 빈 클립이라 하던 것 (공통검토 #271) */ : '<span class="edOk">' + pct.toFixed(0) + '% 찼어요 · 남은 ' + f1(len - use) + '초</span>') + '<br>' + (sec.clipDur <= 0 ? '' : sec.zero ? '<span class="edOk">✔ 끝 자세가 시작 자세와 같아요 (합 0)</span>' : '<span class="edWarn">끝 자세가 시작과 달라요 — 다음 클립이 이 자세에서 이어져요</span>') + (sec.off ? '<br>시작 미세 조정 ' + (sec.off > 0 ? '+' : '') + sec.off + 'ms' : ''));
    $('tlSel').title=sec.name;
    $('tlSel').innerHTML='<b>'+escH(sec.name)+'</b>';
    window.CoopUI?.foot();
  }
  const editorTargets=new WeakMap();
  let editorTargetIndex=0;
  function allView(on) {
    const selected=curSec();
    if(selected&&!editorTargets.has(selected))editorTargets.set(selected,++editorTargetIndex);
    const key=on?'all':selected?String(editorTargets.get(selected)):'draft';
    if(ta.dataset.studioClip!==key)ta.dataset.studioClip=key;
    ta.readOnly=Boolean(on)||!!window.CoopUI?.locked(selected);
    ta.parentElement?.classList.toggle('allView',Boolean(on));
  }
  const inShow = () => document.body.dataset.mode === 'show';      // 입력창은 코딩 탭과 같이 쓰므로, 공연 탭에 있을 때만 클립을 입력창에 넣는다 (코딩 초안을 덮지 않게)
  function loadTa() { if (!inShow()) return; if (S.cur === ALL && S.secs.length) { showAll(); return; } allView(false); const sec = curSec(), v = sec ? sec.code || '' : S.looseCode || ''; if (ta.value !== v) { S.loading = true; ta.value = v; ta.dispatchEvent(new Event('input')); S.loading = false; } }
  function showAll() { if (!inShow()) return; allView(true); const t = program().text; if (ta.value !== t) { S.loading = true; ta.value = t; ta.dispatchEvent(new Event('input')); S.loading = false; } }
  function select(id, jump=true) {
    if (id === ALL) { if (!S.secs.length) return; S.cur = ALL; showAll(); syncUI(); S.dirty = true; if (inShow()) ta.scrollTop = 0; return; }
    const sec = S.secs.find(s => s.id === id); if (!sec) return; S.cur = id; if(jump && au!==audio && inShow() && au.paused && !S.loading)seek(sec.start); if (inShow()) { allView(false); S.loading = true; ta.value = sec.code || ''; ta.dispatchEvent(new Event('input')); S.loading = false; } syncUI(); S.dirty = true;
  }
  function fillClip() {
    if (!S.secs.length) { noMusic(); return; }
    if (!curSec()) select(S.secs[0].id);
    const editor = $('pcode'); if (editor) editor.open = true;
    ta.focus();
  }
  function noMusic() { info('edSecInfo', '먼저 ① 음악에서 음악 파일을 골라 주세요.'); if (typeof toast === 'function') toast('먼저 ① 음악에서 음악 파일을 골라 주세요.'); }
  ta.addEventListener('input', () => { if (S.loading || !inShow()) return; const sec = curSec(); if (!sec) { S.looseCode = ta.value; autosaveSoon(); return; } if (window.CoopUI?.locked(sec)) { loadTa(); return; } sec.code = ta.value; compute(); syncUI(); S.dirty = true; autosaveSoon(); window.CoopUI?.edited(sec.id); });
  function useSongTempo() {
    if (!inShow() || S.loading) return;
    const hint = ta.value.match(/delay\s*(20|25)\s*ms/i)?.[1];
    if (!hint) return;
    S.servoDelay = hint;
    if (pd.value !== hint) { pd.value = hint; pd.dispatchEvent(new Event('change')); }
  }
  ta.addEventListener('input', () => { if (!S.servoDelay) useSongTempo(); });
  /* 예제 곡을 불러오면 delay 만 곡 코드에 적힌 값으로 맞춘다. 클립 시작 위치(+0.85초 같은 곡별 시작 차이)와 «끝 맞춤» 배율은 넣지 않는다 —
     선생님이 진짜 로봇·음악으로 확인했을 때 «아무것도 안 넣은 상태(0ms, 배율 1)» 가 정확했다 (2026-12-01). 어긋나면 «클립 시작 미세 조정» 으로 직접 맞춘다. */
  $('songSel')?.addEventListener('change', () => setTimeout(useSongTempo, 80));
  addEventListener('timemodel', () => { try { compute(); syncUI(); S.dirty = true; } catch (e) { } });      // 로봇 시간을 새로 쟀으면 클립 시간을 다시 계산
  const pd = $('pDelay'); if (pd) pd.addEventListener('change', () => { compute(); syncUI(); S.dirty = true; });

  sc.addEventListener('scroll', () => { S.dirty = true; draw(); });
  /* ---------- 포인터 (구간 선택 · 경계 끌기 · 재생 머리 · 길게 누르기) ---------- */
  let drag = null, lp = 0, lpAt = 0;
  const clearLp = () => { if (lp) { clearTimeout(lp); lp = 0; } };
  function hit(x, y, edgeTol = 6) {
    const d = dur(), pps = timelineWidth / d;
    if (y >= lay().AY && y <= lay().AY + lay().AH) return { kind: 'all', t: x / pps };
    if (y >= LYv() - 4 && y <= CYv() + CH_()) for (let i = 0; i < S.secs.length - 1; i++) if (Math.abs(S.secs[i].end * pps - x) < edgeTol) return { kind: 'edge', i };
    if (y >= LYv() && y <= CYv() + CH_()) { const t = x / pps, sec = S.secs.find(s => t >= s.start && t < s.end) || S.secs[S.secs.length - 1]; if (sec) return { kind: 'sec', sec, t }; }
    return { kind: 'time', t: x / pps };
  }
  function hitEmpty(x, y) {
    if (y < CYv() || y > CYv() + CH_()) return null;
    const pps = timelineWidth / dur(), sec = S.secs.find(s => x >= s.start * pps && x < s.end * pps);
    if (!sec || sec.hasMotion) return null;
    const b = emptyBadge(sec, pps); return x >= b.x && x < b.x + b.w && y >= b.y && y <= b.y + b.h ? sec : null;
  }
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { cv.setPointerCapture(e.pointerId); } catch (_) { }
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = hit(x, y, e.pointerType === 'touch' ? 12 : 6), empty = hitEmpty(x, y);
    const sx = e.clientX, sy = e.clientY, pid = e.pointerId;
    clearLp();
    lp = setTimeout(() => {
      lp = 0; lpAt = Date.now(); drag = null;
      try { cv.releasePointerCapture(pid); } catch (_) { }
      openContextMenu(sx, sy);
    }, 600);
    if (h.kind === 'edge') { drag = { kind: 'edge', i: h.i, id: pid, sx, sy, moved: false }; return; }
    if (h.kind === 'sec') { select(h.sec.id,false); seek(h.t); drag = { kind: 'time', id: pid, sx, sy, moved: false, fill: empty }; return; }
    if (h.kind === 'all') { select(ALL); seek(h.t); drag = { kind: 'time', id: pid, sx, sy, moved: false }; return; }
    seek(h.t); drag = { kind: 'time', id: pid, sx, sy, moved: false };
  });
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect();
    if (!drag) {
      const x = e.clientX - r.left, y = e.clientY - r.top, h = hit(x, y), empty = h.kind === 'sec' && hitEmpty(x, y);
      cv.style.cursor = h.kind === 'edge' ? 'col-resize' : 'pointer';
      let tip = '';
      if (h.kind === 'sec' && h.sec) { const q = h.sec, ov = q.clipDur + q.off / 1000 > q.end - q.start + .01; tip = q.name + ' · ' + f1(q.start) + '~' + f1(q.end) + '초 (' + f1(q.end - q.start) + '초)' + ' · 클립 ' + (q.clipDur > 0 ? f1(q.clipDur) + '초' : '없음') + (ov ? ' · ⚠ 넘침 — 클립이 칸보다 길어요' : ''); }      // 좁은 칸도 이름·시간을 볼 수 있게 (공통검토 #155)
      if (empty) tip = emptyLabel + ' · 눌러서 클립 채우기';
      else if (h.sec && !h.sec.hasMotion) tip += ' · ' + emptyLabel;
      if (cv.title !== tip) cv.title = tip;
      return;
    }
    if (drag.id !== e.pointerId) return;
    if (!drag.moved) {
      const tol = e.pointerType === 'touch' ? 10 : 4;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < tol) return;
      drag.moved = true; clearLp();
    }
    const t = (e.clientX - r.left) / (timelineWidth / dur());
    if (drag.kind === 'time') { seek(Math.max(0, t)); return; }
    moveEdge(drag.i, t, drag);
  });
  function moveEdge(i, t, gesture) {
    const a = S.secs[i], b = S.secs[i + 1]; if (!a || !b || window.CoopUI && !CoopUI.edge(gesture)) return;
    const minA = Math.min(a.end - a.start, Math.max(.2, a.clipDur + a.off / 1000)), minB = Math.min(b.end - b.start, Math.max(.2, b.clipDur + b.off / 1000));       // 클립보다 작게는 못 줄인다
    const nb = Math.max(a.start + minA, Math.min(b.end - minB, t));
    if (nb !== t && !gesture.told && typeof toast === 'function') { gesture.told = true; toast('구간 안 코드가 다 들어가야 해서 더 줄일 수 없어요'); }      // 한계에서 말없이 멈추던 것 (공통검토 #57)
    if (nb === a.end) return;
    const last = secsUndo.at(-1), extend = last && (gesture.nudge ? last.edge === i : gesture.entry === last) && last.at === secsSig();
    const was = extend ? null : secsNow();
    a.end = nb; b.start = nb;
    if (extend) { last.at = secsSig(); secsRedo.length = 0; }
    else { secsDid(was); gesture.entry = secsUndo.at(-1); if (gesture.nudge) gesture.entry.edge = i; }
    S.dirty = true; syncUI(); autosaveSoon(); emitShow('edge');
  }
  /* 미세 조정: 한 칸 0.05초. 프리미어처럼 ← → 는 빨간 선, Ctrl + ← → 는 빨간 선에서 가까운 경계 */
  const STEP = .05, edges = () => S.secs.slice(0, -1).map(s => s.end);
  function stepBy(n) { if (!au.src) return; if (S.playing) setPlay(false); seek(au.currentTime + n * STEP); }
  function hop(dir) { if (S.playing) setPlay(false); if (!dir) return seek(dur()); const at = au.currentTime, all = [0, ...edges(), dur()], to = dir < 0 ? all.filter(t => t < at - .02).pop() : all.find(t => t > at + .02); if (to != null) seek(to); }
  function nudgeEdge(n) {
    const all = edges(); if (!all.length) { window.toast?.('✂ 먼저 구간을 나눠요 (C 키)'); return; }
    if (window.CoopUI && !CoopUI.edge()) return; if (S.playing) setPlay(false);
    const at = au.currentTime, i = all.reduce((best, t, k) => Math.abs(t - at) < Math.abs(all[best] - at) ? k : best, 0);
    moveEdge(i, all[i] + n * STEP, { nudge: true }); seek(S.secs[i].end);
  }
  const endDrag = e => { if (drag && (!e || e.pointerId == null || drag.id === e.pointerId)) { clearLp(); drag = null; } };
  cv.addEventListener('pointerup', e => { const fill = drag?.id === e.pointerId && !drag.moved && drag.fill; endDrag(e); if (fill && curSec() === fill) fillClip(); });
  cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('lostpointercapture', endDrag);
  function seek(a) { if (au.concert || robotRun || robotTried || starting || robotWait) { setPlay(false); rLag('■ 음악을 멈췄어요. 로봇의 정지 응답을 기다려요 — 다시 ▶ 재생을 누르면 처음부터 시작해요'); } au.currentTime = Math.max(0, Math.min(a, au.duration || a)); if (S.repeat && previewRun && !au.paused) rebase(); S.dirty = true; render(); draw(); if (physOn()) { if (PH.run) PH.paused = true; physSeekSoon(simT()); } }

  /* ---------- 오른쪽 클릭 / 길게 누르기 메뉴 (시간표) ---------- */
  const menu = document.createElement('div'); menu.id = 'tlMenu'; document.body.appendChild(menu);
  const hideMenu = () => { menu.style.display = 'none'; };
  function showMenu(x, y, items) {
    menu.innerHTML = ''; items.forEach(it => { if (it === '-') { const h = document.createElement('div'); h.className = 'sep'; menu.appendChild(h); return; } const b = document.createElement('button'); b.type = 'button'; b.textContent = it.t; b.disabled = !!it.off; b.onclick = () => { hideMenu(); it.fn(); }; menu.appendChild(b); });
    menu.style.display = 'block'; const w = menu.offsetWidth, h = menu.offsetHeight; menu.style.left = Math.max(4, Math.min(innerWidth - w - 4, x)) + 'px'; menu.style.top = Math.max(4, Math.min(innerHeight - h - 4, y)) + 'px';
  }
  function openContextMenu(clientX, clientY) {
    const r = cv.getBoundingClientRect(), x = clientX - r.left, y = clientY - r.top, h = hit(x, y), d = dur(), t = Math.max(0, Math.min(d, x / (timelineWidth / d)));
    const inSec = S.secs.find(s2 => t > s2.start + .2 && t < s2.end - .2), items = [];
    items.push({ t: '✂ 여기서 구간 나누기  (' + f2(t) + '초)', off: !inSec || !!window.CoopUI?.taken(inSec), fn: () => split(t) });
    items.push({ t: '▶ 여기서부터 재생', off: !au.src, fn: () => { seek(t); setPlay(true); } });
    items.push({ t: '📍 재생 머리를 여기로', off: !au.src, fn: () => seek(t) });
    if (h.kind === 'edge') { const nxt = S.secs[h.i + 1]; items.push('-');
      for(const step of [-.1,.1])items.push({t:'경계 이동 '+(step<0?'−':'+')+'0.1초',fn:()=>moveEdge(h.i,S.secs[h.i].end+step,{})});
      items.push({ t: '🗑 이 경계 지우기 (두 구간 합치기)', fn: () => { select(nxt.id); merge(nxt); } }); }
    else if (h.kind === 'sec') {
      const sec = h.sec, i = S.secs.indexOf(sec); select(sec.id); items.push('-');
      items.push({ t: '📌 이 클립을 여기서 시작  (' + f2(t) + '초)', off: !!window.CoopUI?.locked(sec), fn: () => offHere(t) });
      items.push({ t: '↩ 앞 구간과 합치기', off: i <= 0, fn: () => merge(sec) });
      items.push({ t: '🧹 이 구간의 클립 코드 지우기', off: !String(sec.code).trim() || !!window.CoopUI?.locked(sec), fn: () => { if (confirm('«' + sec.name + '» 의 클립 코드를 모두 지울까요?')) { const was = secsNow(); sec.code = ''; select(sec.id); compute(); secsDid(was); syncUI(); S.dirty = true; autosaveSoon(); } } });
    }
    items.push('-'); items.push({ t: '📜 전체 코드 보기 (모든 클립 합치기)', off: !S.secs.length, fn: () => select(ALL) });
    items.push({ t: '🔍 곡 전체 보기', fn: () => { S.pps = 0; size(); draw(); sc.scrollLeft = 0; } });
    showMenu(clientX, clientY, items);
  }
  document.addEventListener('pointerdown', e => { if (!menu.contains(e.target)) hideMenu(); }, true); addEventListener('keydown', e => { if (e.key === 'Escape') hideMenu(); }); addEventListener('blur', hideMenu); sc.addEventListener('scroll', hideMenu);
  cv.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (Date.now() - lpAt < 500) return;
    openContextMenu(e.clientX, e.clientY);
  });

  /* ---------- 편집 동작 ---------- */
  /* 구간 나누기·합치기·클립 지우기도 Ctrl+Z 로 되돌린다. 그 뒤에 다른 것을 고쳤으면(모습이 다르면) 코드 되돌리기가 먼저 */
  const secsNow = () => ({ secs: S.secs.map(s => ({ ...s })), cur: S.cur, nextId: S.nextId });
  const secsSig = () => JSON.stringify(S.secs.map(s => [s.id, s.name, s.start, s.end, s.code || '', s.off || 0]));
  const secsUndo = [], secsRedo = [];
  const secsDid = before => { secsUndo.push({ to: before, at: secsSig() }); if (secsUndo.length > 30) secsUndo.shift(); secsRedo.length = 0; };
  function secsStep(redo) {
    const from = redo ? secsRedo : secsUndo, last = from[from.length - 1]; if (!last || window.CoopUI?.on() || last.at !== secsSig()) return false;
    if (!au.paused || starting) setPlay(false);
    from.pop(); const now = secsNow(); S.secs = last.to.secs.map(s => ({ ...s })); S.nextId = Math.max(S.nextId, last.to.nextId); compute(); select(S.secs.some(s => s.id === last.to.cur) ? last.to.cur : S.secs[0].id); syncUI(); S.dirty = true; autosaveSoon();
    (redo ? secsUndo : secsRedo).push({ to: now, at: secsSig() }); window.toast?.(redo ? '구간을 다시 바꿨어요' : '구간을 되돌렸어요'); return true;
  }
  function split(t0) {
    const t = t0 == null ? au.currentTime : t0; if (window.CoopUI?.guest()) return CoopUI.cut(t);
    const at = S.secs.find(s => t >= s.start && t < s.end); if (at && window.CoopUI?.taken(at)) { const m = '🔒 친구가 맡은 구간은 나눌 수 없어요.'; info('edSecInfo', m); window.toast?.(m); return 'lock'; }
    const sec = S.secs.find(s => t > s.start + .2 && t < s.end - .2); if (!sec) { info('edSecInfo', '⚠ 자를 위치가 구간 한가운데(양 끝에서 0.2초 이상)여야 해요.'); return 'edge'; }
    S.trimNote = ''; const was = secsNow(), i = S.secs.indexOf(sec), nb = newSec('구간 ' + (S.nextId), t, sec.end, ''); sec.end = t; S.secs.splice(i + 1, 0, nb); renumber(); compute(); select(nb.id); secsDid(was); S.dirty = true; autosaveSoon(); emitShow('split');      // 새로 생긴 뒤쪽 구간을 고른다 — 앞 구간이 골라져 있어 이름·코드를 덮어썼다 (공통검토 #50)
    if (document.activeElement?.closest?.('#pouchBox')) document.activeElement.blur();
    info('edSecInfo', '✂ ' + f1(t) + '초에서 나눴어요. <b>새 구간(뒤쪽)</b>을 골라 두었어요 — 입력창에 이 구간 코드를 써요.');
    return 'ok';
  }
  function merge(target) {
    if (window.CoopUI?.guest()) return CoopUI.uncut(target && S.secs[S.secs.indexOf(target) - 1]?.id + 'b' !== target.id ? null : target || curSec());      // 누른 경계가 내가 나눈 자리일 때만
    const sec = target || curSec(), i = S.secs.indexOf(sec); if (!sec || i <= 0) return; const prev = S.secs[i - 1]; if (window.CoopUI && !CoopUI.join(prev, sec)) return;
    if (!confirm('«' + sec.name + '» 을 앞 구간 «' + prev.name + '» 과 합칠까요?\n두 클립의 코드가 이어 붙고, 경계가 사라져요.')) return;
    const was = secsNow(); glue(prev, sec); select(prev.id); secsDid(was); S.dirty = true; autosaveSoon(); emitShow('merge');
  }
  function glue(prev, sec) {
    const gap = Math.round((clipStart(sec) - clipEnd(prev)) * 1000);
    prev.code = [prev.code, gap > 0 && sec.code.trim() ? 'basic.pause(' + gap + ')' : '', sec.code].filter(x => String(x).trim()).join('\n'); prev.end = sec.end; S.secs.splice(S.secs.indexOf(sec), 1); renumber(); compute();
  }
  /* 맡은 구간을 한 번 더 나눈 것: 뒤쪽 번호는 앞쪽 번호 + 'b' 이고 이름은 «구간 2-1 · 구간 2-2» */
  const half = s => S.secs[S.secs.indexOf(s) + 1]?.id === s?.id + 'b' ? S.secs[S.secs.indexOf(s) + 1] : null;
  const renumber = () => { let n = 0; S.secs.forEach((s, i) => { const back = i && half(S.secs[i - 1]) === s; if (!back) n++; if (/^(?:구간|섹션) \d+(-[12])?$/.test(s.name)) s.name = '구간 ' + n + (back ? '-2' : half(s) ? '-1' : ''); }); };
  function offBy(ms) {
    const sec = curSec(); if (!sec || window.CoopUI?.locked(sec)) return;
    if (!sec.hasMotion && !sec.leds?.length && !sec.clipDur) { info('edSecInfo', '먼저 이 구간에 동작을 넣은 뒤 시작 위치를 맞춰요.'); emitShow('offset', { changed: false, empty: true }); return; }
    if (ms < 0 && sec.off <= 0) { info('edSecInfo', '클립 시작이 이미 구간 처음(0초)이에요. 더 앞으로 당기려면 시간표에서 <b>구간 경계를 왼쪽으로 끌어요</b>.'); emitShow('offset', { changed: false }); return; }      // 아무 반응이 없었다 (공통검토 #57)
    const next = Math.max(0, Math.round(sec.off + ms));
    if (next === sec.off) return;
    sec.off = next; compute(); syncUI(); S.dirty = true; autosaveSoon(); emitShow('offset', { changed: true });
  }
  function offHere(t0) {
    const sec = curSec(); if (!sec || window.CoopUI?.locked(sec)) return;
    if (!sec.hasMotion && !sec.leds?.length && !sec.clipDur) { info('edSecInfo', '먼저 이 구간에 동작을 넣은 뒤 시작 위치를 맞춰요.'); emitShow('offset', { changed: false, empty: true }); return; }
    const tt = t0 == null ? au.currentTime : t0, next = Math.max(0, Math.round((tt - sec.start) * 1000));
    if (next === sec.off) { info('edSecInfo', '클립 시작이 이미 ' + f2(tt) + '초예요. 재생선을 다른 위치로 옮긴 뒤 눌러 보세요.'); emitShow('offset', { changed: false }); return; }
    sec.off = next; compute(); syncUI(); S.dirty = true; autosaveSoon(); emitShow('offset', { changed: true }); info('edSecInfo', '✅ 이 클립이 <b>' + f2(tt) + '초</b>에서 시작하도록 맞췄어요 (구간 시작 +' + sec.off + 'ms).');
  }

  /* ---------- 재생 ---------- */
  let robotRun = false, previewRun = false, robotWait = false;      // robotWait: 음악은 나오고 로봇 출발 시각을 기다리는 중
  let ourPlay = false; const auPlay = () => { ourPlay = au===audio && au.paused; const p = au.play(); if (p && p.catch) p.catch(() => { ourPlay = false; }); return p; };      // 이 편집기가 직접 튼 재생 (왼쪽 플레이어로 튼 것과 가르려고)
  let startTok = 0, starting = false, robotTried = false;      // startTok: 시작 번호표(정지하면 올라가서 대기 중이던 시작이 취소된다) · starting: 시작 준비·대기 중 · robotTried: 로봇에 시작 신호를 보냈거나 보내는 중
  function syncRepeat(sec = curSec()) { if (!sec) S.repeat = false; repeatButton.disabled = !sec; repeatButton.title = sec ? '고른 구간만 화면에서 반복해요' : '시간표에서 구간을 먼저 골라요'; repeatButton.classList.toggle('on', S.repeat); repeatButton.setAttribute('aria-pressed', String(S.repeat)); }
  function repeatRange() { const sec = S.repeat && curSec(), end = sec && Math.min(sec.end, au.duration); return sec && end > sec.start ? { start: sec.start, end } : null; }
  function checkRepeat(ended = false) {      // 화면 미리보기에서만 음악 시계를 되감고 화면 로봇도 그 시각으로 맞춘다
    if (!previewRun || robotRun || robotTried || !inShow() || (ended ? !au.ended : au.paused || au.seeking)) return;
    const range = repeatRange(); if (!range || (au.currentTime >= range.start && au.currentTime < range.end)) return;
    au.currentTime = range.start; rebase(); S.dirty = true;
    if (physOn()) { clearTimeout(physT); physT = 0; physSeek(simT()).catch(() => {}); }
    if (ended) auPlay().catch(() => {});
  }
  const stopWarning = '⚠ 로봇이 멈췄는지 확인할 수 없어요. 실제 로봇을 확인해 주세요.';
  let usbStopping=false, waitingForAudio=0;
  function cancelUSB(){
    if(robotRun || robotTried || robotWait || au.concert || (starting && (au!==audio || liveBox.checked && robotOn.checked)))setPlay(false);
  }
  window.addEventListener('studio:usbGone',()=>{if(liveBox.checked && robotOn.checked)cancelUSB();});
  for(const event of ['waiting','pause','seeking','ratechange','ended']){
    audio.addEventListener(event,()=>{
      if(event==='waiting' && waitingForAudio && waitingForAudio===startTok)return;
      if(au===audio && (robotRun||robotTried||robotWait) && (event!=='ratechange'||audio.playbackRate!==1) &&
        (event!=='pause'||audio.paused) && (event!=='seeking'||audio.seeking))cancelUSB();
    });
  }
  audio.addEventListener('playing',()=>{waitingForAudio=0;});
  window.addEventListener('pagehide',cancelUSB);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelUSB();});
  robotOn.addEventListener('change',()=>{
    if(!robotOn.checked){
      if(liveBox.checked && starting)setPlay(false);
      else cancelUSB();
    }
    syncReady();
  });
  function stopRobotToo() {
    if (!robotRun && !robotTried) return;
    robotRun = robotTried = false;
    rLag('로봇이 멈췄는지 확인 중이에요…');
    const token = startTok;
    usbStopping=true;
    Promise.resolve(window.RobotUI?.stopRobot?.()).catch(() => false).then(ok => {usbStopping=false;if(ok&&token===startTok)rLag('USB 로봇 정지 확인');if(!ok){$('edRobotOn').checked=false;if(token===startTok)rLag(stopWarning);}syncReady();});
  }
  const rLag = t => { const e = $('edRobotLag'); if (e) { e.textContent = t || ''; } };
  const sleepMs = ms => new Promise(res => setTimeout(res, ms));
  function robotDiff(compiled) {          // 로봇에 마지막으로 넣은 E 칸 코드와 지금 공연 코드를 견줘서, 같으면 '' 다르면 이유를 돌려준다
    try {
      const R0 = window.RobotUI, dev = R0 && R0.deviceId && R0.deviceId(), sd = R0 && R0.slotDev && R0.slotDev();
      if (sd && dev && sd !== dev) return '지금 연결한 로봇이 아니라 다른 로봇에 넣은 기록이에요';      // A 로봇에 넣은 기록으로 B 로봇을 «같다» 고 보지 않는다
      const sent = JSON.parse(localStorage.getItem('robot_slot_sent') || '{}').E || ''; if (!sent) return '로봇에 넣은 E 칸 코드가 없어요';
      const now = compiled ?? RobotUI.slotCompile(program().text).text; if (sent === now) return '';
      const a = sent.split(';'), b = now.split(';'); let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
      return '로봇에 넣은 코드와 ' + (i + 1) + '번째 동작부터 달라요 (로봇 ' + a.length + '단계 · 지금 ' + b.length + '단계)';      // 내부 압축 글자(W10:1=20…)는 학생이 읽을 수 없어서 뺐다 (공통검토 #76)
    } catch (e) { return '비교하지 못했어요'; }
  }
  /* 로봇 E 칸이 지금 공연 코드와 같은지: 로봇에게 직접 물어보고, 못 물으면(예전 로봇 프로그램 · 다른 일 중) 이 컴퓨터의 «마지막으로 넣은 기록» 으로 본다.
     돌려주는 값 {state: 'same' | 'diff' | 'unknown', why} */
  async function eState() {
    const R = window.RobotUI; let now; try { now = R.slotSum(R.slotCompile(program().text).text); } catch (e) { return { state: 'unknown', why: '코드를 해석하지 못했어요' }; }
    try { if (R.wake) await Promise.race([R.wake(), sleepMs(2500)]); } catch (e) { }      // 앞 공연이 끝나거나 A+B 로 멈추면 로봇은 대기(park) 중 — 깨우는 데만 1.5초쯤 걸려 아래 1.2초 기다림을 넘기고 «확인할 수 없어요» 로 로봇이 안 움직였다 (2026-12-05 진짜 로봇 시험)
    let rv; try { rv = await Promise.race([R.slotQuery(), sleepMs(1200).then(() => undefined)]); } catch (e) { rv = null; }
    if (rv && typeof rv === 'object') { eRemote.val = rv; return rv.len === now.len && rv.sum === now.sum ? { state: 'same' } : { state: 'diff', why: rv.len === 0 ? '로봇 E 칸이 비어 있어요' : '로봇 ' + rv.len + '글자 / 지금 ' + now.len + '글자' }; }
    /* 로봇에게 물어보지 못한 경우: 기록과 같아도 «확인됨» 으로 보지 않는다. 다만 예전 로봇 프로그램(물어보는 기능이 없는 것)이고 같은 로봇에 넣은 기록이 같을 때만 같다고 본다 */
    const d = robotDiff(), fw = R.fwState ? R.fwState() : 'unknown';
    if (!d) return { state: 'unknown', why: fw === 'old' ? '로봇 프로그램이 예전 버전이라 E 칸을 물어볼 수 없어요 — 로봇 프로그램을 새로 넣어 주세요' : '로봇이 E 칸 조회에 답하지 않았어요 (시간 초과)' };      // 기록이 같아도 «지금 연결한 로봇이 확인해 준 것» 이 아니면 시작하지 않는다
    if (/넣은 E 칸 코드가 없어요/.test(d)) return { state: 'unknown', why: '이 컴퓨터에서 로봇에 넣은 기록이 없어요' };
    if (/다른 로봇에 넣은 기록/.test(d)) return { state: 'unknown', why: d };
    return { state: 'diff', why: d };
  }
  function showLiveTiming(parts){
    const median=values=>{
      if(!values.length)return '-';
      values.sort((a,b)=>a-b);
      const mid=values.length>>1, ms=(values[mid]+values[(values.length-1)>>1])/2;
      const sec=(Math.abs(ms)/1000).toFixed(2);
      return (Number(sec)===0?'':ms>0?'+':'−')+sec+'초';
    };
    liveResult.textContent='⏱ 음악과 차이 · '+['처음','가운데','끝'].map((name,i)=>name+' '+median(parts[i])).join(' · ');
  }
  async function startAll(tok,usb) {      // 음악 · (물리) 시뮬 · 연결된 로봇을 같이 시작한다 (로봇은 처음부터만). tok: 시작 번호표 — 기다리는 동안 정지를 누르면 번호가 바뀌어 여기서 멈춘다
    /* 물리 시뮬은 «음악이 실제로 나오기 시작하는 순간» 에 풀어 준다. 로봇에게 시작 신호를 보내고 기다리는 동안(0.5초 안팎) 먼저 풀어 두면,
       음악이 멈춰 있는 사이 시뮬이 혼자 앞서 가서 «시뮬이 음악보다 빠르고 버벅거리는» 문제가 생긴다. */
    const alive = () => tok === startTok && document.body.dataset.mode === 'show';      // 공연 탭을 떠났으면 늦게 끝난 준비가 있어도 시작하지 않는다 (2026-12-03)
    const go = async () => { if (!alive()) return; previewRun = !robotRun && !robotTried; await auPlay(); if(!alive())return; starting = false; checkRepeat(); syncPlay(); };
    if (physOn() && PH.run) PH.paused = true;
    const youtube=au!==audio, live=robotOn.checked && liveBox.checked;
    const atStart=()=>youtube?au.currentTime<=.05:au.currentTime===0;      // 유튜브는 ⏮ 뒤에도 위치를 0.003초처럼 살짝 다르게 알려 준다
    liveResult.textContent='';
    if(live && (S.repeat || !atStart() || au.playbackRate!==1 || youtube && !usb)){
      rLag('화면만 재생해요. 반복을 끄고 1배 · ⏮ · ▶ 를 눌러요.');
      return go();
    }
    const use = (!youtube || (usb && atStart() && au.playbackRate===1 && !usbStopping)) && !S.repeat && $('edRobotOn') && $('edRobotOn').checked && window.RobotUI && RobotUI.connected && RobotUI.connected();
    if (!use) {
      rLag(live?'화면만 재생해요. 로봇을 연결해 주세요.':youtube && $('edRobotOn').checked?'화면만 재생해요. USB 공연은 «④ 로봇에 공연코드 넣기» 후 반복을 끄고 1배 · ⏮ · ▶ 재생을 눌러요.':'');
      return go();
    }
    const initialCode=program().text, device=RobotUI.deviceId?.();
    if(live && !RobotUI.supportsConcert()){
      setPlay(false);rLag('⚡ 로봇 프로그램을 새로 넣어 주세요. (26121601 이상)');return;
    }
    if(youtube && !S.secs.some(sec=>sec.hasMotion)){rLag('로봇 동작을 먼저 넣어 주세요. 화면으로만 재생해요.');return go();}
    const duringWarning=RobotUI.duringSlotWarning?.(program().text);
    if(duringWarning){rLag(duringWarning); return go();}
    if (hasMatrix() && !RobotUI.supportsMatrix()) {
      rLag('5×5 표정·LED를 실물에서 쓰려면 로봇 프로그램을 새로 넣어요. 이번에는 화면에서 재생해요.');
      return go();
    }
    if (au.currentTime > 0.05) { rLag('🔌 진짜 로봇은 쉬고 화면 로봇만 움직여요 — 같이 하려면 ⏮ 처음으로 → ▶'); return go(); }
    if (au.playbackRate !== 1) { au.playbackRate = 1; try { $('edOne').classList.add('on'); $('edHalf').classList.remove('on'); } catch (e) { } }      // 로봇은 느리게 움직일 수 없으니 1배로 맞춘다
    const state=live?null:await eState();
    if(!alive())return;
    const valid=()=>alive() && device===RobotUI.deviceId?.() && $('edRobotOn').checked &&
      !document.hidden && initialCode===program().text && RobotUI.connected();
    if(!live && (state.state!=='same'||!valid())){
      setPlay(false);
      rLag(state.state==='unknown'?'로봇의 공연 코드를 확인하지 못했어요. 연결을 확인해 주세요.':'④ 로봇에 공연코드 넣기를 먼저 눌러 주세요.');
      return;
    }
    const media=au, ms=Math.round(delaySec()*1000), length=(S.dur || media.duration)*1000;
    const parts=live?[[],[],[]]:null;
    let leadStart;
    const clock=()=>!alive() || media!==au || document.hidden || !robotOn.checked || media.playbackRate!==1
      ? NaN : leadStart!=null ? performance.now()-leadStart : media.paused ? NaN : (youtube?media.beatTime:media.currentTime)*1000-ms;
    let robotEmitted=false;
    const cb = r => {
      if(live){
        if(r.end){
          if(!robotEmitted && alive() && !r.stopped && !r.failed && !r.unconfirmed){robotEmitted=true;emitShow('robot');}
          if(tok===startTok || usbStopping)showLiveTiming(parts);
        }else{
          if(!robotEmitted && alive()){robotEmitted=true;emitShow('robot');}
          const now=clock(), at=r.plannedMs;
          if(Number.isFinite(now) && at>=0 && at<=length && length>0)
            parts[Math.min(2,Math.floor(3*at/length))].push(now-at);
          return;
        }
      }
      if (r.end) { if (tok !== startTok && (starting || robotRun || robotTried)) return; robotRun = false; robotTried = false; if (r.unconfirmed) { if (alive()) setPlay(false); rLag(r.failed ? '⚠ 로봇에 동작을 다 보내지 못했고 멈췄는지도 확인할 수 없어요. 실제 로봇을 확인해 주세요.' : stopWarning); return; } if (r.failed) { if (alive()) setPlay(false); rLag('⚠ 로봇에 동작을 다 보내지 못해 멈췄어요 (정지 확인). 연결을 확인하고 다시 ▶ 재생을 눌러요.'); return; } if (r.stopped && !r.requested) { if (S.playing || starting) setPlay(false); seek(0); } rLag(r.requested && r.stopped ? '🔌 로봇이 멈췄어요' : r.stopped ? '🛑 로봇 A+B 로 멈췄어요 — 처음으로 돌려 놓았어요. ▶ 를 누르면 로봇과 같이 다시 시작해요' : '🔌 로봇 끝남'); return; }      // 로봇만 멈추고 화면은 계속 돌았다 (2026-12-05 진짜 로봇 시험)
      if (!alive()) return;
      const lag = simT() - r.ms / 1000;
      rLag('🔌 로봇이 화면 로봇보다 ' + (lag >= 0 ? Math.round(lag * 1000) + 'ms 늦음' : Math.round(-lag * 1000) + 'ms 빠름') + ' (시뮬은 로봇 시차 ' + Math.round(delaySec() * 1000) + 'ms 반영)');
    };
    const launchRobot=async()=>{
      if(!valid() || media!==au || S.repeat)throw Error('공연 설정이 바뀌었어요');
      if(live){
        const score=S.secs.filter(sec=>sec.hasMotion || String(sec.code||'').trim()).map(sec=>({code:sec.code,delay:sec.startDelay,scale:S.scale,at:Math.round(clipStart(sec)*1000)}));      // 구간마다 음악 시각에 다시 맞춘다 — 조금씩 늦어져도 쌓이지 않게
        if(media.playbackRate!==1 || !RobotUI.supportsConcert())throw Error('공연 설정이 바뀌었어요');
        const beforeGo=youtube || ms<0 ? undefined : async()=>{
          if(!valid() || media!==au || S.repeat || media.currentTime!==0 || media.playbackRate!==1)throw Error('공연 설정이 바뀌었어요');
          waitingForAudio=tok;
          await go();
          if(ms>0 && alive())await sleepMs(ms);
          if(!valid() || !Number.isFinite(clock()))throw Error('재생 중단');
        };
        const now='⚡ USB로 바로 재생해요'+(youtube && (song()?.youtube?.start||0)<.45?' · 영상 시작을 0:00.50 뒤로 잡으면 첫 동작부터 딱 맞아요':'');
        rLag(now);
        await RobotUI.runConcert(score,clock,left=>rLag(left<-80?'앞 구간이 '+(-left/1000).toFixed(2)+'초 길어요 — 구간을 조금 늘려 주세요':now),cb,beforeGo);
        return;
      }
      await RobotUI.runE(cb,{skipCal:true});
    };
    try {
      rLag('🔌 USB 로봇 준비 중…');
      if(usbStopping||document.hidden){setPlay(false);return;}
      if(live){
        await RobotUI.wake();
        if(!alive())return;
        if(!valid() || media!==au || S.repeat || !atStart() || media.playbackRate!==1 || !RobotUI.supportsConcert()){setPlay(false);return;}
      }
      if(youtube){
        if(!live)await RobotUI.prepE();
        if(!alive())return;
        const ready=()=>alive() && au===video.media && !S.repeat && $('edRobotOn').checked &&
          RobotUI.connected() && device===RobotUI.deviceId?.() && au.playbackRate===1;
        if(!ready() || initialCode!==program().text){setPlay(false);return;}
        previewRun=false;
        const offset=(ms-(live?0:RobotUI.startLatency?.()??80))/1000;
        if(!Number.isFinite(offset)){setPlay(false);return;}
        /* 영상은 선택한 시작보다 최대 2초 앞에서 틀어 준비한다. 그 여유보다 로봇이 더 일찍 떠나야 하면 맞출 수 없다 */
        const room=Math.min(2,song()?.youtube?.start||0);
        if(-offset-room>.3){
          setPlay(false);
          rLag('⚠ 영상 앞부분이 모자라서 로봇을 '+f1(-ms/1000)+'초 먼저 출발시킬 수 없어요. 로봇 시차를 줄이거나 영상 시작을 조금 뒤로 옮겨요.');return;
        }
        // 출발 신호가 로봇에 닿는 시간(약 0.04초)만큼 먼저 보낸다. 더 일찍 보내면 구간 앞에 기다림이 없는 곡은 로봇이 먼저 움직인다
        const fireAt=live?offset-.04:offset;
        const plan={live,offset:fireAt,ready,cancel:reason=>{
          if(!alive())return;
          setPlay(false);
          if(!usbStopping)rLag(reason);
        },launch:async()=>{
          if(!ready() || initialCode!==program().text || Math.round(delaySec()*1000)!==ms)throw Error();
          rLag('🔌 USB 로봇 출발');robotTried=true;
          await launchRobot();
          if(alive() && robotTried){robotRun=true;if(!live)emitShow('robot');}
        }};
        rLag('🔌 영상 준비 중 · 최대 2초 전부터 재생해요');
        await au.play(plan);
        if(alive()){starting=false;syncPlay();}
        return;
      }
      {
        if(!live)await RobotUI.prepE();
        if(!alive())return;
        if(!$('edRobotOn').checked||media!==au||document.hidden){setPlay(false);return;}
        // 바로 재생은 E 칸의 출발 지연을 빼지 않는다. 음악이 먼저라면 beforeGo에서 시작한다.
        const shift=ms-(live?0:RobotUI.startLatency?.()??350);
        if(!live && shift>=0){
          waitingForAudio=tok;
          await go();
          if(!alive())return;
          robotWait=true;previewRun=false;
          if(shift)await sleepMs(shift);
          if(!alive())return;
          if(media.paused)throw Error('재생 중단');
        }
        robotTried=true;robotWait=false;
        const sent=performance.now();
        if(live && shift<0)leadStart=sent;
        await launchRobot();
        if(!alive())return;
        if(robotTried){robotRun=true;if(!live)emitShow('robot');}
        if(shift<0){
          await sleepMs(Math.max(0,-shift-(performance.now()-sent)));
          if(!alive())return;
          if(!valid())throw Error('공연 설정이 바뀌었어요');
          waitingForAudio=tok;      // 첫 버퍼링은 멈춘 것으로 보지 않는다
          await go();
          leadStart=null;      // 음악이 실제로 나온 뒤에 음악 시계로 넘긴다
        }
        return;
      }
    } catch (e) {
      if(alive()){setPlay(false);rLag('음악과 USB 연결을 확인한 뒤 다시 재생해 주세요.');}
    }
  }
  if (/mockrobot/.test(location.search)) window.__perf = () => ({ eState, startAll, setPlay, program, S, au, MC, mTok: () => mTok, st: () => ({ startTok, starting, robotTried, robotRun }) });      // 모의 테스트용 (주소에 ?mockrobot=1 이 있을 때만)
  /* 재생 전 코드 검사 (2026-12-03): 클립에 «오류»(오타·괄호 등)가 있으면 그 줄을 건너뛰고 재생해 버리지 않게, 재생을 멈추고 어디를 고칠지 알려 준다.
     빈 클립(음악만 흐르는 구간)과 «주의»(warn)는 막지 않는다 */
  function lintErrors() { if (typeof lintMotion !== 'function') return []; const out = []; S.secs.forEach(sec => { try { lintMotion(sec.code || '',sec.startDelay).forEach(x => { if (x.level === 'error') out.push({ sec, x }); }); if (typeof hasInputCommands === 'function' && hasInputCommands(sec.code || '')) out.push({ sec, x: { ln: 1, level: 'error', msg: '공연에서는 입력 블록(로고·소리)을 쓸 수 없어요 — 코드 탭에서 실행해요' } }); } catch (e) { } }); return out; }
  function setPlay(on,usb=false) {
    if (on && !starting) {
      const bad = lintErrors();
      if (bad.length) {
        emitShow('lintblock', { n: bad.length });
        const a = bad[0]; try { if (S.cur !== a.sec.id) select(a.sec.id); } catch (e) { }
        info('edSecInfo', '<span class="edWarn">⚠ 코드에 고칠 곳이 있어서 재생하지 않았어요 (' + bad.length + '곳)</span><br><small>· ' + escH(a.sec.name || '구간') + ' <b>' + a.x.ln + '번째 줄</b>: ' + escH(a.x.msg) + (a.x.fix ? ' → ' + escH(a.x.fix) : '') + '</small>' + (bad.length > 1 ? '<br><small>외 ' + (bad.length - 1) + '곳 — ④ 아래 «고칠 곳» 에서 볼 수 있어요</small>' : '') + '<br><small>고친 뒤 다시 ▶ 재생을 눌러요</small>');
        if (typeof toast === 'function') toast('⚠ ' + (a.sec.name || '구간') + ' ' + a.x.ln + '번째 줄을 고친 뒤 재생해요 — ' + a.x.msg);
        return;
      }
    }
    if (on) { if (starting || usbStopping) return; mCancel(); previewRun = false; const range = repeatRange(); if (range && (au.currentTime < range.start || au.currentTime >= range.end)) { au.currentTime = range.start; clearTimeout(physT); physT = 0; } const tok = ++startTok; emitShow('play', { usb, concert: !!au.concert }); starting = true; if(physOn()&&PH.run)PH.paused=true; syncPlay(); { const x = au.currentTime / size() * timelineWidth; if (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - 60) sc.scrollLeft = Math.max(0, x - sc.clientWidth * .3); } S.dirty = true; Promise.resolve().then(() => prepareNeoForCode(program().text)).then(() => (tok === startTok && physOn() ? physPlay() : null)).then(() => (tok === startTok ? startAll(tok,usb) : null)).catch(() => { if (tok === startTok) { starting = false; syncPlay(); } }); }
    else { if(au.concert&&!robotRun&&!robotTried)rLag('USB 공연을 멈췄어요.'); robotWait=false; waitingForAudio=0; startTok++; mCancel(); starting = previewRun = false; au.pause(); stopRobotToo(); if (physOn() && PH.run) PH.paused = true; syncPlay(); }      // 정지: 대기 중이던 시작도 취소하고, 로봇에 시작 신호를 보냈으면 정지 신호도 보낸다
  }
  /* 재생해도 확대는 그대로 두고 빨간 선만 화면 안으로 — 확대해서 박자를 맞추다가 재생할 때마다 곡 전체로 돌아갔다. 전체 보기는 «전체» 단추 (공통검토 #48, 선생님 결정 2026-12-04) */
  function togglePlay(usb=false) { setPlay(starting ? false : !S.playing,usb); }      // ▶ 단추와 스페이스바가 같은 길로 — 시작 준비 중에 누르면 취소 (2026-12-03)
  let lastDraw = 0;
  function loop() { if (document.body.dataset.mode === 'show' && (S.playing || S.dirty || drawnDpr!==devicePixelRatio)) { checkRepeat(); const now = performance.now(); if (drawnDpr!==devicePixelRatio || !S.playing || now - lastDraw > (physOn() || (window.PERF && PERF.lvl) ? 66 : 30)) { lastDraw = now; render(); draw(); follow(); } else { render(); } } requestAnimationFrame(loop); }      // 물리 모드로 재생 중에는 시간표 그림을 초당 15번만 (물리 계산에 힘을 몰아 준다)
  requestAnimationFrame(loop);

  /* ---------- 합친 공연 코드 ---------- */
  function program(noDelay) {
    const ds = 0, L = ['// 공연 코드 — ' + ((song() && song().name) || '곡') + '  (구간 ' + S.secs.length + '개 · 로봇 시차 ' + Math.round(delaySec() * 1000) + 'ms는 시작 시각에만 쓰여요 · 시뮬 시간 ×' + S.scale + ')', '// 로봇이 PLAY 신호를 받은 순간이 0초예요. 아래 basic.pause 가 각 구간 시작 시각에 맞춰 줘요.'];
    L.push('delay = ' + (Number($('pDelay') && $('pDelay').value) || 25));      // 로봇이 시뮬과 «같은 delay» 로 돌게 (이 줄이 없으면 로봇은 자기 기본값 20ms 로 돌아서 시뮬보다 빨랐어요)
    let cursor = 0, warn = 0;
    S.secs.forEach(sec => {
      const startMs = Math.round((clipStart(sec) + ds) * 1000), gap = startMs - Math.round(cursor * 1000);
      L.push('', '// ===== ' + sec.name + ' (' + f1(sec.start) + ' ~ ' + f1(sec.end) + '초) =====');
      if (gap > 0) L.push('basic.pause(' + gap + ')'); else if (gap < -30) { L.push('// ⚠ 앞 클립이 ' + (-gap) + 'ms 길어서 이 구간이 늦게 시작해요'); warn++; }
      if (String(sec.code).trim()) L.push(String(sec.code).replace(/\s+$/, '').replace(/^(\s*)pause\s*\(/gm, '$1basic.pause(').replace(/^(\s*)await\s+/gm, '$1'));
      cursor = Math.max(cursor, startMs / 1000) + sec.clipDur;      // 앞 클립이 길어 늦게 시작하면 그 늦은 시각부터 클립 길이만큼 — 괄호가 틀려 다음 구간 쉼이 두 배로 나왔다 (공통검토 #13)
    });
    return { text: L.join('\n'), warn };
  }

  /* ---------- 저장 (자동 · 이름 · 파일) ---------- */
  const idb = () => WorkStorage.getShowDb();
  const idbDo = async (store, mode, fn) => { const db = await idb(); if (!db) return WorkStorage.showInMemory(store, fn); return new Promise((ok, no) => { const tx = db.transaction(store, mode), st = tx.objectStore(store), req = fn(st); const end = () => { try { db.close(); } catch (_) { } }; tx.oncomplete = () => { end(); ok(req && req.result); }; tx.onerror = () => { end(); no(tx.error); }; tx.onabort = () => { end(); no(tx.error || new Error('저장이 중단됐어요 (저장 공간이 모자랄 수 있어요)')); }; }); };      // onabort 가 없어 용량이 차면 영원히 기다렸다 (공통검토 #117)
  /* 음악은 «파일 이름 + 내용 지문» 으로 저장한다 (2026-12-03) — 이름만으로 저장하면 이름이 같은 다른 음악이 앞 공연의 음악을 덮어썼다.
     예전에 이름만으로 저장한 공연은 audioKey 가 없어서 이름으로 찾는다 */
  async function audioKey(e) {
    if (!e || !e.blob || e.gift) return ''; if (e.key) return e.key;
    try { const h = new Uint8Array(await crypto.subtle.digest('SHA-1', await e.blob.arrayBuffer())); e.key = e.name + '#' + Array.from(h.slice(0, 8), b => b.toString(16).padStart(2, '0')).join(''); }
    catch (_) { e.key = e.name + '#' + e.blob.size; }      // file:// 처럼 지문 기능이 없을 때는 크기로
    return e.key;
  }
  async function getAudio(st) {
    if (!st || st.gift || !st.songName || st.audioCut) return null; let a = null;      // 방장이 잘라 쓴 음악: 자르기 전 원본을 대신 틀지 않는다
    if (st.audioKey) a = await idbDo('audio', 'readonly', s => s.get(st.audioKey)).catch(() => null);
    else a = await idbDo('audio', 'readonly', s => s.get(st.songName)).catch(() => null);
    return a || null;
  }
  // Keep the performance's speed independent of the code tab and restore legacy songs from their notes.
  function showTempo(st) {
    const saved = String(st.tempo ?? st.servoDelay ?? '');
    if (saved === '20' || saved === '25') return saved;
    const text = st.secs.map(q => q.code).concat(st.looseCode || '').join('\n');
    return text.match(/delay\s*(20|25)\s*ms/i)?.[1] || '20';
  }
  const state = () => ({ tempo:Number(showTempo(S)), gift:song()?.gift, musicEdit:(song()||S.missingAudio)?.edit, youtube:song()?.youtube, name: S.name, looseCode: S.secs.length ? '' : S.looseCode || '', songName: song()?.youtube ? '' : (song() || S.missingAudio)?.name || '', audioKey: (song() || S.missingAudio)?.key || '', audioOmitted: !!S.missingAudio || !!song()?.quiet, audioCut: song()?.quiet && song().cut || S.missingAudio?.cut || undefined, delayMs: Math.round(delaySec() * 1000), scale: S.scale, cur: S.cur, nextId: S.nextId, secs: S.secs.map(s => ({ id: s.id, name: s.name, start: s.start, end: s.end, code: s.code, off: s.off })) });
  const AUTO = '(자동 저장)';
  const projectKey = name => name === AUTO ? [name] : name;
  async function saveAs(name, automatic = false) {
    const snapshot = state();
    const e = song(); let audioOk = true; if (e && e.blob && !e.quiet) { const k = await audioKey(e); await idbDo('audio', 'readwrite', st => st.put(e.blob, k)).catch(() => { audioOk = false; }); }      // 음악을 못 넣어도 «음악 포함» 이라고 했다 (공통검토 #117)
    snapshot.audioKey = e?.key || snapshot.audioKey;
    if (!audioOk && snapshot.songName) snapshot.audioOmitted = !(await getAudio(snapshot));
    const rec = { name: automatic ? AUTO : projectKey(name), namedDraft: automatic, updated: Date.now(), state: Object.assign(snapshot, { name }) };
    await idbDo('projects', 'readwrite', st => st.put(rec));
    await gcAudio();
    if (!automatic) window.__markWorkDirty?.();
    return Object.assign({ audioOk }, rec);
  }
  const AUDIO_FAIL = '⚠ 음악은 브라우저 저장 공간이 모자라 저장하지 못했어요 — 맨 위 «💾 저장»으로 파일을 만들어 두세요';
  async function gcAudio(strictProjects) {      // 어느 작품도 쓰지 않는 음악을 지운다 — 작품을 지워도 음악이 남아 저장 공간이 찼다 (공통검토 #117)
    try {
      const ps = await idbDo('projects', 'readonly', st => st.getAll()) || [];
      const ks = await idbDo('audio', 'readonly', st => st.getAllKeys()) || [];
      const existing = new Set(ks), keep = new Set();
      ps.forEach(p => {
        const s = p && p.state || {};
        if (s.audioKey && existing.has(s.audioKey)) keep.add(s.audioKey);
        else if (s.songName && existing.has(s.songName)) keep.add(s.songName);
      });
      if (!strictProjects) {
        const c = song();
        if (c) {
          if (c.key && existing.has(c.key)) keep.add(c.key);
          else if (!c.key && c.name && existing.has(c.name)) keep.add(c.name);
        }
      }
      const drop = ks.filter(k => !keep.has(k));
      if (drop.length) await idbDo('audio', 'readwrite', st => { drop.forEach(k => st.delete(k)); });
    } catch (_) { }
  }
  /* 자동 저장 — 한 번에 하나씩 차례로 (앞 저장이 음악 지문을 만드는 동안 다음 저장이 끼어들지 않게).
     asDirty: 마지막 자동 저장 뒤에 바뀐 것이 있음 (저장을 «시작할 때» 내려놓아서, 저장 도중에 바뀐 것은 다음 저장에 들어간다) */
  let asT = 0, asP = Promise.resolve(), asDirty = false, asHeld = false;
  const autoStatus = document.createElement('div');
  autoStatus.setAttribute('role', 'status');
  $('edSaveMsg').before(autoStatus);
  function runAuto() {
    clearTimeout(asT); asT = 0;
    if (asHeld) return asP;
    autoStatus.textContent = '저장 중';
    asP = asP.catch(() => {}).then(async () => {
      asDirty = false;
      try {
        const result = await saveAs(S.name, true);
        if (!result.audioOk) throw Object.assign(new Error(AUDIO_FAIL), { code: 'SHOW_AUDIO_STORAGE' });
        if (!asDirty) autoStatus.textContent = WorkStorage.temporary ? '현재 탭에서만 유지돼요 — 작업 파일을 저장해 주세요' : '자동 저장됨';
      } catch (err) {
        if (!asDirty) {
          autoStatus.textContent = '⚠ 저장 안 됨 — 파일로 내보내기를 해 두세요 ';
          const retry = document.createElement('button');
          retry.type = 'button'; retry.textContent = '다시 저장';
          retry.onclick = () => runAuto().catch(() => {});
          autoStatus.append(retry);
        }
        asDirty = true;
        throw err;
      }
    });
    return asP;
  }
  function autosaveSoon() {
    if (asHeld) return;
    asDirty = true; autoStatus.textContent = '저장 중';
    try { if (window.__markWorkDirty) window.__markWorkDirty(); } catch (_) {}
    clearTimeout(asT); asT = setTimeout(() => runAuto().catch(() => {}), 1200);
  }
  /* 1.2초 기다리는 사이에 새로고침·창 닫기를 하면, 기다리던 저장을 바로 시작한다 (공통검토 #4 — 표시는 위에서 이미 올려 두어 떠나기 전 경고가 뜬다) */
  const flushSoon = () => { if (asT && !asHeld) runAuto().catch(() => { }); };
  /* «📂 열기»·«📄 새 작업» 이 브라우저 저장소를 바꾸기 직전에 부른다 — 기다리던 자동 저장을 버리고 진행 중인 것은 끝까지 기다린 뒤,
     새로고침할 때까지 더는 저장하지 않는다. 안 그러면 새로고침 직전에 옛 공연이 다시 저장됐다 (공통검토 #30) */
  window.__releaseShow = () => { if (!asHeld) return; asHeld = false; if (heldDirty) autosaveSoon(); heldDirty = false; };      // 멈출 때 바뀐 게 있었을 때만 다시 저장 (공통검토 #104)      // 열기가 실패하면 다시 자동 저장 (안 그러면 새로고침 전까지 저장이 멈췄다 — 공통검토 #98)
  let heldDirty = false; window.__holdShow = async () => { heldDirty = asDirty || !!asT; asHeld = true; clearTimeout(asT); asT = 0; asDirty = false; await asP.catch(() => { }); };
  addEventListener('pagehide', flushSoon); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSoon(); });
  /* 상단 «💾 저장»(work_backup.js) 이 파일을 만들기 전에 부른다 — 하고 있던 자동 저장을 끝까지 기다리고, 그 뒤에 바뀐 것이 있으면 한 번 더 저장해서
     방금 고친 클립·바꾼 음악이 파일에 들어가게 (2026-12-03 · 진행 중이던 저장도 기다리도록 보강) */
  /* 브라우저에 저장하지 못했을 때: 화면의 공연을 그대로 작업 파일에 담는다 */
  window.__liveShow = async () => {
    const e = song(), st = state(), audio = e?.blob && !e.quiet ? { key: await audioKey(e), value: e.blob } : null; if (audio) Object.assign(st, { audioKey: audio.key, audioOmitted: false });
    return { row: { key: AUTO, value: { name: AUTO, namedDraft: true, updated: Date.now(), state: st } }, audio };
  };
  window.__flushShow = async ({ includeAudio = true } = {}) => {
    clearTimeout(asT); asT = 0; await asP.catch(() => {});
    if (asDirty) {
      try { await runAuto(); }
      catch (error) { if (includeAudio || error.code !== 'SHOW_AUDIO_STORAGE') throw error; }
    }
    await gcAudio(true);
  };
  async function applyState(st, audioBlob) {
    if (!st || !Array.isArray(st.secs) || st.secs.some(s => !s || typeof s !== 'object')) throw new Error('공연 내용(구간)이 망가진 파일이에요');      // 음악을 바꾸기 «전에» 본다 — 망가진 파일이면 지금 음악이 날아갔다 (공통검토 #136)
    const sid = v => typeof v === 'number' ? 's' + v : v; st = Object.assign({}, st, { cur: sid(st.cur), secs: st.secs.map(s => Object.assign({}, s, { id: sid(s.id) })) });      // 갤러리에서 온 공연은 구간 번호가 숫자다
    S.loading = true;
    try {
      if(st.youtube)setVideo(st.youtube,st.delayMs);
      else if (st.gift) {
        const dur = st.secs.at(-1)?.end;
        if (!Number.isFinite(dur) || dur < 1 || dur > 180.01) throw Error();
        setSong(quietWav(dur),'음악은 따로 골라요',st.delayMs,dur);
        S.song.quiet = S.song.gift = true;
      }
      else if (audioBlob) { const playBlob=st.musicEdit?await ShowCut.rebuild(audioBlob,st.musicEdit):audioBlob;
        setSong(audioBlob, st.songName || '곡.mp3', st.delayMs,0,playBlob,st.musicEdit); if (st.audioKey && S.song) S.song.key = st.audioKey; await new Promise(r => setTimeout(r, 400)); }
      else if (st.songName) clearSong(st.delayMs, { name: st.songName, key: st.audioKey,edit:st.musicEdit,cut:st.audioCut });
      else clearSong(st.delayMs);
      secsUndo.length = secsRedo.length = 0;
      S.scale = Number(st.scale) || 1; $('edScale').value = S.scale; S.nextId = st.nextId || (st.secs.length + 1);
      S.secs = st.secs.map(s => Object.assign(newSec(typeof s.name === 'string' ? s.name.replace(/^섹션 (?=\d+$)/, '구간 ') : s.name, s.start, s.end, s.code), { id: s.id, off: s.off || 0 })); S.cur = st.cur && S.secs.some(s => s.id === st.cur) ? st.cur : (S.secs[0] && S.secs[0].id);
      S.servoDelay = showTempo(st);
      if (inShow()) speed.value = $('pDelay').value = S.servoDelay;
      S.looseCode = st.looseCode || ''; S.name = st.name || ''; $('edProjName').value = S.name;
    } finally { S.loading = false; }
    compute(); const c = curSec(); if (st.cur === ALL && S.secs.length) { S.cur = ALL; loadTa(); } else if (c) select(c.id); else loadTa(); syncUI(); S.dirty = true;
  }
  /* 학생이 쓴 이름(구간·작품)을 화면 글자 그대로 — «<후렴>» 이 태그로 읽혀 사라졌다 (공통검토 #43) */
  function escH(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  async function listProjects() {
    const sel = $('edProjList'); if (!sel) return;
    const all = await idbDo('projects', 'readonly', st => st.getAll()).catch(() => []);
    sel.replaceChildren(new Option('저장한 작업…',''));
    for (const r of all) if (r.name !== AUTO) {
      const option = document.createElement('option');
      option.value = String(r.name);
      option.textContent = r.name + ' · ' + new Date(r.updated).toLocaleDateString('ko-KR');
      sel.append(option);
    }
  }
  function content(st) {
    return JSON.stringify([showTempo(st),st.musicEdit,st.youtube,st.songName || '', st.audioKey || '', st.delayMs || 0, st.scale || 1, st.looseCode || '',
      st.secs.map(s => [s.name, s.start, s.end, s.code || '', s.off || 0])]);
  }
  function askOpen() {
    const dlg = document.createElement('dialog');
    dlg.setAttribute('aria-label', '지금 작업을 어떻게 할까요?');
    dlg.innerHTML = '<form method="dialog"><p>지금 작업을 어떻게 할까요?</p><button value="save">지금 작업을 이름 붙여 저장하고 열기</button> <button value="open">저장 안 하고 열기</button> <button value="cancel" autofocus>취소</button></form>';
    document.body.append(dlg);
    return new Promise(resolve => {
      dlg.onclose = () => { const choice = dlg.returnValue; dlg.remove(); resolve(choice); };
      dlg.showModal();
    });
  }
  const guessType = n => ({ wav: 'audio/wav', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', webm: 'audio/webm', flac: 'audio/flac' })[String(n || '').split('.').pop().toLowerCase()] || 'audio/mpeg';
  const b64 = blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.readAsDataURL(blob); });
  async function exportFile() {
    const e = song(), name = (S.name || '공연작업').replace(/[\\/:*?"<>|]/g, '_');
    const snapshot = state();
    if (e?.blob) snapshot.audioKey = await audioKey(e);
    const audio = window.WorkBackup?.includesAudio() && !e?.quiet ? e?.blob : null;
    if (snapshot.songName && !audio) snapshot.audioOmitted = true;
    const data = { format: 'robot-show', version: 1, state: snapshot, audioName: snapshot.songName, audioType: audio?.type || '', audio: audio ? await b64(audio) : '' };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })), a = document.createElement('a'); a.href = url; a.download = name + '.공연.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
    $('edSaveMsg').textContent = '📤 파일로 저장했어요: ' + name + '.공연.json' + (data.audio ? ' (음악 포함)' : '');
  }
  async function importFile(f) {
    if (window.CoopUI?.stay()) return;
    const done = window.studioBusy?.('음악 받는 중…');
    try {
      const d = JSON.parse(await f.text()); if (d.format !== 'robot-show') throw new Error('공연 작업 파일이 아니에요'); let blob = null;
      if (d.audio) { const bin = atob(d.audio), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); blob = new File([u], d.audioName || '곡.mp3', { type: d.audioType || guessType(d.audioName) }); }      // 음악 종류(wav·m4a·ogg)를 지킨다 (공통검토 #136)
      else blob = await getAudio(d.state);
      await applyState(d.state, blob); autosaveSoon(); $('edSaveMsg').textContent = '📥 «' + (d.state.name || f.name) + '» 를 불러왔어요';
    } catch (e) { $('edSaveMsg').textContent = '⚠ 파일을 읽지 못했어요: ' + (e && e.message || e); }
    finally { done?.(); }
  }

  /* ---------- 음악 (이 탭 전용: 한 곡) ---------- */
  let songPickId = 0;
  function setSong(blob, name, delayMs, duration = 0,playBlob=blob,edit=null) {
    songPickId++; peakTok++;
    S.repeat = previewRun = false;
    if (starting || S.playing || robotRun || robotTried) setPlay(false); else mCancel(); S.trimNote = '';      // 음악을 바꾸면 앞 음악으로 예약된 시작(로봇 신호 포함)을 모두 취소 (2026-12-03)
    if (S.song && S.song.url) { try { URL.revokeObjectURL(S.song.url); } catch (_) { } }
    S.missingAudio = null;
    localMode(); S.song = { name, blob, edit, url: URL.createObjectURL(playBlob), delayMs: Number(delayMs) || 0, duration }; au.src = S.song.url; S.pps = 0;      // 0 = 꽉 채우기에서 시작
    const nm = $('edSongName'); if (nm) nm.textContent = ''; { const sec = $('shSecMusic'), sm = $('musicName'); if (sm) sm.textContent = '🎵 ① 음악 — ' + name; if (sec) sec.open = false; }      /* 곡을 고르면 접고 곡 이름을 제목에 (공통검토 #69) */ const fb = $('edFileBtn'); if (fb) fb.textContent = '다른 음악으로'; const dl = $('edDelay'); if (dl) dl.value = S.song.delayMs; S.peaks = null; S.bad = false; S.dur = duration; S.dirty = true; syncUI();
  }
  /* 음악 없는 공연을 열 때 — 앞 작품의 음악·재생 주소가 남지 않게 비운다 (공통검토 #2, 2026-12-04) */
  function clearSong(delayMs, missing = null) {
    songPickId++; peakTok++;
    S.repeat = previewRun = false;
    if (starting || S.playing || robotRun || robotTried) setPlay(false); else mCancel(); S.trimNote = '';
    if (S.song && S.song.url) { try { URL.revokeObjectURL(S.song.url); } catch (_) { } }
    localMode(); S.song = null;
    S.missingAudio = missing && { ...missing, delayMs: Number(delayMs) || 0 };
    au.removeAttribute('src'); try { au.load(); } catch (_) { } S.pps = 0;
    const nm = $('edSongName'); if (nm) nm.textContent = missing ? '저장된 곡: ' + missing.name + (missing.cut ? ' · 방장이 잘라 쓴 음악이라 소리는 방장 컴퓨터에 있어요' : ' · 같은 음원 파일을 골라 주세요') : ''; { const sec = $('shSecMusic'), sm = $('musicName'); if (sm) sm.textContent = '🎵 ① 음악'; if (sec) sec.open = true; } const fb = $('edFileBtn'); if (fb) fb.textContent = '음악 파일'; const dl = $('edDelay'); if (dl) dl.value = Number(delayMs) || 0; S.peaks = null; S.dur = 0; S.dirty = true; syncUI();
  }
  /* ---------- 로봇에 넣기 (코드 칸 E) ---------- */
  const sentKey = () => { try { return (localStorage.getItem('robot_slot_sent') || '') + '|' + (localStorage.getItem('robot_slot_dev') || '') + '|' + (window.RobotUI && RobotUI.deviceId ? RobotUI.deviceId() : ''); } catch (e) { return ''; } };
  const eRemote = { key: '', val: undefined };      // 로봇에게 직접 물어본 E 칸 {len,sum} · null = 예전 로봇 프로그램이라 못 물어봄
  function syncReady(){
    const R=window.RobotUI, enabled=robotOn.checked && !robotOn.disabled && !robotLabel.hidden && !robotOn.hidden;
    robotLabel.title=liveBox.checked?'▶ 를 누르면 지금 코드를 USB로 보내요':robotTitle;
    liveBox.parentElement.hidden=robotLabel.hidden || robotOn.hidden;
    liveBox.disabled=!enabled || starting || !au.paused || robotTried || robotRun || usbStopping;
    liveBox.parentElement.classList.toggle('edLiveDim',liveBox.disabled);
    lights.hidden=!enabled;
    if(!enabled)return;
    if(!song() || S.bad || song().quiet || au===audio && audio.error)musicLight('no','음악을 골라 주세요');
    else if(au===audio ? !audio.readyState : !au.rates().length)musicLight('wait','음악을 준비하고 있어요');
    else musicLight('yes','음악이 준비됐어요');
    const connected=R?.connected();
    if(connected)linkLight('yes','로봇이 연결됐어요');
    else if(!R || R.kind().k==='checking' || R.link?.status==='Connecting')linkLight('wait','연결 확인 중');
    else linkLight('no','USB로 로봇을 연결해 주세요');
    if(liveBox.checked)return codeLight('yes','지금 코드를 바로 보내요','⚡');
    if(!connected)return codeLight('wait','연결하면 확인해요');
    const rv=eRemote.val, now=eUpdate.info;
    if(!eUpdate.last || !now)return codeLight('wait','코드 확인 중');
    if(now.errors?.length)return codeLight('no','코드를 고쳐 주세요');
    if(rv)return now.len && now.len===rv.len && now.sum===rv.sum
      ? codeLight('yes','로봇에 같은 코드가 있어요') : codeLight('no','지금 코드를 로봇에 넣어 주세요');
    const diff=robotDiff(now.text);
    if(diff.includes('번째 동작'))return codeLight('no','지금 코드를 로봇에 넣어 주세요');
    codeLight('wait',rv===undefined?'코드 확인 중':'로봇이 답하지 않았어요');
  }
  new MutationObserver(syncReady).observe(robotLabel,{subtree:true,attributes:true,attributeFilter:['hidden','disabled']});
  function refreshRemote() {
    try {
      const R = window.RobotUI; if (!R || !R.slotQuery || !R.connected || !R.connected() || S.playing || !au.paused || starting || robotTried || robotRun || usbStopping || liveBox.checked && robotOn.checked) return;
      const key = R.deviceId() + '|' + sentKey(); if (eRemote.key === key && eRemote.val !== undefined) return; if (eRemote.key !== key) eRemote.val = undefined; eRemote.key = key;      // 로봇이나 넣은 코드가 바뀌었으면 예전 답(«로봇 3713글자») 을 버리고 다시 묻는다
      R.slotQuery().then(v => { if(eRemote.key!==key)return; if (v === undefined) { eRemote.key = ''; return; } eRemote.val = v; eUpdate.last = null; eUpdate(); });
    } catch (e) { }
  }
  function eUpdate() {
    const R = window.RobotUI, gg = $('eGauge'), inf = $('eInfo'); if (!R || !R.slotInfo || !gg || !inf) return syncReady();
    const p = program(), conn = R.connected && R.connected() ? 1 : 0; if (eUpdate.last === p.text && eUpdate.conn === conn && eUpdate.key === sentKey()) return syncReady(); eUpdate.last = p.text; eUpdate.conn = conn; eUpdate.key = sentKey();      // 코드와 로봇 연결이 그대로면 다시 계산하지 않는다
    const i = R.slotInfo('E', p.text), pct = Math.min(100, i.len / Math.max(1, i.max) * 100);
    eUpdate.info=i;
    syncReady();
    gg.className = 'edGauge' + (i.len > i.max ? ' over' : ''); gg.firstElementChild.style.width = pct.toFixed(0) + '%';
    const num=n=>n.toLocaleString('ko-KR'), left=i.max-i.len;
    inf.innerHTML='<span>공연 코드 용량 · '+num(i.len)+' / '+num(i.max)+'자</span> '+
      (left<0?'<b class="edWarn">'+num(-left)+'자 초과</b>':'<span>'+num(left)+'자 남음</span>');
    gg.hidden=false;
    gg.title='로봇에 저장할 형태로 변환한 코드 기준 · '+inf.textContent;
    gg.setAttribute('role','meter');
    gg.setAttribute('aria-label','공연 코드 용량');
    gg.setAttribute('aria-valuenow',String(pct));
    gg.setAttribute('aria-valuetext',inf.textContent);
    { const sb = $('edSendE'); if (sb) sb.classList.remove('rbHot'); }      // 넣어야 할 때만 «로봇에 넣기» 를 빛나게
  }
  /* 로봇에 맞추기: 로봇이 E 칸 코드를 한 번 끝까지 실행한 «실제 시간» 을 재서, 화면 로봇의 동작 시간 배율(S.scale)을 그에 맞춘다.
     쉬기는 시간 그대로이고 동작(Work·복귀)만 늘리거나 줄이는 값이라, 로봇과의 차이가 곡 전체에 고르게 쌓이는 경우에 잘 맞는다. */
  const paintScale = () => { const e = $('edScaleTxt'); if (!e) return; e.textContent = S.scale === 1 ? '화면 속도 보정: 없음 (그대로)' : '화면 속도 보정: 동작을 ×' + S.scale + ' 로 맞췄어요 (이 공연 작품에 저장돼요)'; };
  let fitting = false;
  async function fitToRobot() {
    const msg = t => { const e = $('edSaveMsg') || $('edRobotLag'); if (e) e.textContent = t; rLag(t); }, R = window.RobotUI;
    if (fitting) return; if (!R || !R.connected || !R.connected()) { msg('먼저 로봇을 연결해 주세요'); return; }
    if (S.playing) { msg('재생을 멈춘 뒤에 눌러 주세요'); return; }
    const duringWarning=R.duringSlotWarning?.(program().text);
    if(duringWarning){msg(duringWarning);return;}
    if(hasMatrix() && !R.supportsMatrix()){msg('5×5 표정·LED를 쓰려면 로봇 프로그램을 새로 넣어요.');return;}
    const p = program(), now = R.slotSum(R.slotCompile(p.text).text), rv = eRemote.val;
    if (rv && typeof rv === 'object' ? !(rv.len === now.len && rv.sum === now.sum) : !!robotDiff()) { msg('이전 안무가 저장돼 있어요 — «🤖 로봇에 공연코드 넣기» 를 먼저 눌러 주세요'); return; }
    const delay = Number($('pDelay') && $('pDelay').value) || 25; let sim = 0, wk = 0;
    try { parseMotion(p.text, delay).forEach(st => { const ms = st.ms || 0; sim += ms; if (st.t === 'work' || st.t === 'home') wk += ms; }); } catch (e) { }
    if (!(wk > 0)) { msg('움직임이 없어서 맞출 수 없어요'); return; }
    if (!confirm('로봇이 곡 끝까지 한 번 움직여요 (약 ' + Math.round(sim / 1000) + '초) — 끝나면 화면 로봇 속도가 진짜 로봇에 맞춰져요.\n⚠ 평평하고 넓은 바닥에 놓고 서보 전원(건전지)을 켜 주세요')) { msg('취소했어요'); return; }
    fitting = true; const b = $('edFitRobot'), oldLabel = b ? b.textContent : ''; let abortFit = null;
    if (b) { b.textContent = '■ 맞추기 멈추기'; b.onclick = () => { if (abortFit) abortFit(); }; }      // 곡 끝까지 기다리는 동안 멈출 길 (공통검토 #52)
    try {
      msg('🤖 로봇이 처음부터 끝까지 한 번 움직여요… (' + Math.round(sim / 1000) + '초쯤 걸려요)');
      let cancelled = false; const prevAbort = abortFit; abortFit = () => { cancelled = true; }; await R.prepE(); abortFit = prevAbort; if (cancelled) { msg('맞추기를 멈췄어요 — 속도는 그대로예요'); return; } const done = new Promise(res => {
        abortFit = () => { cancelled = true; msg('로봇이 멈췄는지 확인 중이에요…'); R.stopRobot().then(ok => res(ok ? -1 : null)).catch(() => res(null)); };
        R.runE(r => { if (r.end) res(r.unconfirmed ? null : r.stopped || cancelled ? -1 : r.ms); }, { skipCal: true }).catch(() => res(null));
      });
      const ms = await done; if (ms === -1) { msg('로봇이 중간에 멈춰서 맞추기를 취소했어요 — 속도는 그대로예요'); return; }      // A+B 로 멈춘 시간을 끝난 시간으로 알던 것 (공통검토 #129)
      if (!(ms > 0)) { msg(stopWarning); return; }
      const sc = Math.max(0.5, Math.min(2, 1 + (ms - sim) / wk)), old = S.scale;
      S.scale = Math.round(sc * 10000) / 10000; $('edScale').value = S.scale; compute(); syncUI(); S.dirty = true; autosaveSoon();
      msg('✅ 로봇 ' + (ms / 1000).toFixed(2) + '초 / 화면 로봇 ' + (sim * (old || 1) / 1000).toFixed(2) + '초 → 시뮬레이션 시간 ×' + S.scale + ' 로 맞췄어요 (이 작업에 저장돼요)' + (S.secs.length > 1 ? ' · ⚠ 구간 사이 쉬는 시간이 바뀌어서 «🤖 로봇에 공연코드 넣기» 를 다시 눌러 주세요' : ''));
    } catch (e) { msg('⚠ ' + (e && e.message || e)); } finally { fitting = false; abortFit = null; if (b) { b.textContent = oldLabel; b.onclick = fitToRobot; } }
  }
  function toE() {
    const R = window.RobotUI, m = $('edSendMsg'); if (!R || !R.slotPut) { m.textContent = '로봇 기능을 불러오지 못했어요. 새로고침해 주세요.'; return false; }
    const bad = lintErrors();
    if (bad.length) { const a = bad[0]; m.textContent = '⚠ 코드에 고칠 곳이 있어서 넣지 않았어요 — «' + (a.sec.name || '구간') + '» ' + a.x.ln + '번째 줄: ' + a.x.msg + (bad.length > 1 ? ' (외 ' + (bad.length - 1) + '곳)' : ''); if (S.cur !== a.sec.id) select(a.sec.id); return false; }
    const p = program(), i = R.slotInfo('E', p.text); if (!String(p.text).replace(/\/\/.*$/gm, '').trim() || i.len === 0) { m.textContent = '⚠ 넣을 코드가 없어요. 클립에 코드를 써 주세요.'; return false; }
    if (i.len > i.max) { m.textContent = '⚠ 너무 길어서 넣을 수 없어요 (' + i.len + '/' + i.max + '글자). 클립을 줄여 주세요.'; return false; }
    R.slotPut('E', p.text); m.textContent = '✅ 칸 E 에 넣었어요 (' + i.len + '/' + i.max + '글자)' + (p.warn ? ' · ⚠ 겹치는 구간 ' + p.warn + '곳' : '') + '. 이제 «🤖 로봇에 공연코드 넣기» 를 눌러 로봇에 넣어요.'; return true;
  }
  /* ---------- ⑤ 여러 대 함께 공연하기 (자동: 조종기를 USB 로 / 수동: 3초 세기) ----------
     모든 로봇이 같은 번호(라디오 그룹)이면 조종기의 «기능 E» 신호를 동시에 받아서 같이 움직인다.
     자동: 컴퓨터가 조종기에 FN:13 을 보내고(조종기가 로봇들에게 전파로 E 를 보냄) 같은 순간 음악을 튼다. 음악 지연(ms)만큼 순서를 바꾼다. */
  const MC = { c: null, ok: false, ready: false, buf: '', busy: false, team: -1 };
  const teamNo = () => (window.TeamNo ? window.TeamNo.get() : (Number(($('mTeam') || {}).value) || 0));
  function mTeamInfo() {
    const el = $('mTeamInfo'); if (!el) return; const n = teamNo();
    el.innerHTML = '로봇은 «🤖 로봇에 공연코드 넣기» 할 때 <b>' + n + ' 번</b>이 들어가요.' + (MC.ok ? (MC.team === n ? ' ✅ 조종기도 ' + n + ' 번' : ' 조종기는 ' + (MC.team >= 0 ? MC.team + ' 번' : '확인 안 됨') + ' — «조종기에 넣기»') : '');
  }
  async function mTeamSend() {            // 조종기에 번호를 넣고 같은 번호가 돌아오는지 본다 (새 조종기 hex 가 있어야 한다)
    if (!MC.ok) { mMsg('먼저 «🔌 조종기 연결»을 눌러요.'); return; }
    MC.team = -1; await mSend('GROUP:' + teamNo()); for (let i = 0; i < 15 && MC.team < 0; i++) await new Promise(r => setTimeout(r, 100));
    mTeamInfo(); if (MC.team < 0) mMsg('⚠ 조종기가 번호를 받았다고 답하지 않아요. 조종기 hex 를 최신으로 다시 넣거나, 조종기에서 직접 맞춰요 (B 로 +1 · A+B 확정).');
  }
  const mMsg = t => { const el = $('mMsg'); if (el) el.textContent = t || ''; };
  function mStat() {
    const el = $('mStat'), go = $('mGo'); if (!el) return;
    if (!MC.ok) { el.className = 'shStat off'; el.textContent = '● 조종기 연결되지 않음 — 조종기를 USB 로 꽂으면 저절로 이어져요'; }
    else if (!MC.ready) { el.className = 'shStat wait'; el.textContent = '● 조종기 연결됨 · 응답 확인 중…'; }
    else { el.className = 'shStat ok'; el.textContent = '● 🎮 조종기 연결됨 · 공연 준비 완료'; }
    { const b = $('mCtlConn'); if (b) b.textContent = MC.ok ? '🔌 조종기 다시 연결' : '🔌 조종기 연결'; }
    if (go) go.disabled = !(MC.ok && MC.ready) || MC.busy;
  }
  const mSend = async cmd => { if (!MC.c || MC.c.status !== 'Connected') throw new Error('조종기가 연결되지 않았어요'); await StudioUSB.bounded(MC.c.serialWrite(cmd + '\n'), 3000); };
  /* 시험용(?mockrobot): 진짜 USB 대신 «가짜 조종기» — CHECK 에 READY, GROUP:n 에 같은 번호로 답한다 */
  function mockCtl() {
    const h = {}, c = { status: 'NoAuthorizedDevice', deviceSelectionMode: 'AlwaysAsk', addEventListener: (k, f) => { (h[k] = h[k] || []).push(f); }, fire: (k, d) => (h[k] || []).forEach(f => f(d)),
      async connect() { if (globalThis.__mockKind !== 'ctrl') throw new Error('조종기가 아니에요 (가짜)'); c.status = 'Connected'; c.fire('status', { status: 'Connected' }); },
      async disconnect() { c.status = 'Disconnected'; c.fire('status', { status: 'Disconnected' }); },
      async serialWrite(t) { if (globalThis.__mockKind !== 'ctrl') return; t = t.trim(); setTimeout(() => { if (t === 'CHECK') c.fire('serialdata', { data: 'READY\n' }); else if (t.startsWith('GROUP:')) c.fire('serialdata', { data: t + '\n' }); }, 20); } };
    const removed = e => { if (e.detail?.type === 'gone' && c.status === 'Connected') { c.status = 'NoAuthorizedDevice'; c.fire('status', { status: 'NoAuthorizedDevice' }); } };
    addEventListener('mbchange', removed);
    c.dispose = () => removeEventListener('mbchange', removed);
    return c;
  }
  const MOCKC = /mockrobot/.test(location.search);
  async function mConnect(silent) {
    silent = silent === true;      // 저절로 잇기(꽂혀 있는 조종기를 선택창 없이) — 실패해도 겁주는 글을 띄우지 않는다
    if (MC.connecting) return; MC.connecting = true;
    try {
      if (!silent) mMsg('조종기를 고르는 창이 열려요…'); else mMsg('🎮 꽂혀 있는 조종기에 이어 보는 중…');
      const mod = MOCKC ? null : await import('../microbit-connection.js');
      if (!inShow()) return;
      if (!silent && MC.c) await mRelease();
      if (!inShow()) return;
      if (!MC.c) {
        const connection = MC.c = MOCKC ? mockCtl() : mod.createUSBConnection({ pauseOnHidden: false });
        await connection.initialize?.();
        if (MC.c !== connection) { connection.dispose?.(); return; }
        connection.addEventListener('status', d => {
          if (MC.c !== connection) return;
          const wasConnected = MC.ok;
          MC.ok = d.status === 'Connected';
          if (!MC.ok) { MC.ready = false; if (wasConnected) {mCancel();void mRelease();} }
          mStat();
        });
        connection.addEventListener('serialdata', p => { if (MC.c !== connection) return; MC.buf += typeof p.data === 'string' ? p.data : String(p.data == null ? '' : p.data); const L = MC.buf.split(/\r?\n/); MC.buf = L.pop() || ''; L.forEach(l => { l = l.trim(); if (l === 'READY') { MC.ready = true; mStat(); } else if (l.startsWith('GROUP:')) { MC.team = Number(l.slice(6)); mTeamInfo(); } }); });
      }
      if(!MOCKC && !MC.c.lease){
        const c=MC.c;
        const lease=await StudioUSB.acquire(c,{
          idle:()=>MC.c===c && !MC.connecting && !MC.busy && !S.playing && !starting,
          disconnect:mRelease
        },silent,!silent);
        if(MC.c!==c){await StudioUSB.release(lease);return;}
        c.lease=lease;
      }
      MC.c.deviceSelectionMode = silent ? 'UseAnyAllowed' : 'AlwaysAsk';      // 저절로 이을 때는 이미 허용한 기기로 (선택창 없이)
      const connection = MC.c;
      let timer;
      try {
        const pending = connection.connect().then(async () => {
          if (MC.c !== connection) { await connection.disconnect(); throw new Error('연결을 취소했어요'); }
        });
        void pending.catch(() => {});
        await Promise.race([pending, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('연결 시간이 초과되었어요')), 15000); })]);
      } finally { clearTimeout(timer); }
      if (MC.c !== connection) return;
      MC.ok = connection.status === 'Connected'; mStat(); MC.ready = false; await mSend('CHECK');
      for (let i = 0; i < 20 && MC.c === connection && !MC.ready; i++) await new Promise(r => setTimeout(r, 100)); if (MC.c !== connection) return; if (!MC.ready) await mSend('CHECK');
      for (let i = 0; i < 15 && MC.c === connection && !MC.ready; i++) await new Promise(r => setTimeout(r, 100)); if (MC.c !== connection) return; mStat();
      if (MC.ready) { if(!silent && !MOCKC)StudioUSB.manualOnly(connection.lease,false); await mTeamSend(); }
      else { try { if (MC.c.clearDevice) await MC.c.clearDevice(); else await MC.c.disconnect(); } catch (e) { } await mRelease(); }      // 응답 없는 기기(로봇 마이크로비트·예전 조종기)를 붙든 채 두어 맨 위 연결 단추가 사라지고, 다시 눌러도 고르는 창이 안 떴다 — 놓아 준다 (공통검토 #86)
      mMsg(MC.ready ? '✅ 조종기가 ' + (silent ? '꽂혀 있어서 저절로 연결했어요' : '응답했어요') + '. «▶ 공연 시작» 을 쓸 수 있어요.' + (MC.team === teamNo() ? ' 조종기 번호도 ' + teamNo() + ' 번으로 맞췄어요.' : ' (조종기 번호 확인은 아래 «공연 번호»)') : '⚠ 조종기가 대답하지 않아 연결을 풀었어요 — 꽂은 것이 조종기인지 보고 다시 «🔌 조종기 연결» (그동안은 아래 «수동»)\n조종기가 맞으면 새 조종기 프로그램(hex)을 넣어야 할 수 있어요');
    } catch (e) { await mRelease(); if(e?.usbConflict){mMsg(e.message);return;} if (silent) mMsg('조종기를 저절로 잇지 못했어요 — 아래 «🔌 조종기 연결» 을 눌러 주세요.'); else mMsg('조종기에 연결하지 못했어요 (잘못하신 게 아니에요) — MakeCode 탭을 닫고 USB 를 다시 꽂은 뒤 다시 눌러요\n그래도 안 되면: 주소창 맨 왼쪽 아이콘(🔒·⚙·가로 막대 모양) → «BBC micro:bit» 의 «권한 재설정» → 새로고침(F5) 뒤 다시 눌러요\n(' + (e && (e.message || e.code) || e) + ')'); }
    finally { MC.connecting = false; }
  }
  /* 공연 탭에 들어왔을 때 · 조종기를 꽂았을 때: 맨 위 연결이 «조종기» 라고 알아보면 이 탭의 조종기 연결로 저절로 잇는다 (2026-12-03 선생님: 조종기 연결을 또 누르는 게 번거롭다) */
  function mAuto() { const R = window.RobotUI; if (document.body.dataset.mode !== 'show' || MC.ok || MC.connecting) return; if (R && R.lastKind && R.lastKind() === 'ctrl') mConnect(true); }
  async function mRelease() {
    const connection = MC.c;
    MC.c = null; MC.ok = false; MC.ready = false; MC.buf = '';
    if (connection) {
      connection.dispose?.();
      await StudioUSB.bounded(connection.disconnect(), 1500).catch(() => {});
      if(connection.lease)await StudioUSB.release(connection.lease);
    }
    mStat();
  }
  /* 코드 탭 «🎭 공연에 쓰기»: 기존 공연은 그대로 두고, 마지막 구간 클립이 끝나는 곳에 새 구간으로 이어 붙인다 */
  function appendCode(code) {
    code = String(code || '').replace(/\r/g, '').replace(/\s+$/, '');
    if (!code.trim()) return { ok: false, msg: '보낼 코드가 없어요' };
    if (!S.secs.length) {      // 아직 음악을 안 골랐다: 입력창(구간 1이 될 코드)에 이어 둔다
      const was = (S.looseCode || '').replace(/\s+$/, ''); S.looseCode = (was ? was + '\n' : '') + code;
      loadTa(); if (!S.servoDelay) useSongTempo(); autosaveSoon();
      return { ok: true, msg: '코드를 담아 뒀어요 — ① 에서 음악을 고르면 첫 구간이 돼요' };
    }
    if (window.CoopUI?.on()) {      // 같이 만들 때는 내가 맡아 고른 구간에만 넣는다
      const s = curSec(); if (!s || CoopUI.locked(s)) return { ok: false, msg: '먼저 내가 맡은 구간을 골라 주세요' };
      s.code = String(s.code || '').replace(/\s+$/, '') + (String(s.code || '').trim() ? '\n' : '') + code; select(s.id); compute(); syncUI(); S.dirty = true; autosaveSoon(); return { ok: true, msg: '«' + s.name + '» 에 넣었어요' };
    }
    compute();
    const last = S.secs[S.secs.length - 1];
    if (!String(last.code || '').trim()) { last.code = code; compute(); select(last.id); S.dirty = true; autosaveSoon(); return { ok: true, msg: '«' + last.name + '» 에 넣었어요 (' + f1(last.start) + '초부터)' }; }
    const t = Math.ceil(clipEnd(last) * 10 - 1e-6) / 10;      // 시작 미세 조정(off)까지 넣고, 반올림으로 앞 클립 끝보다 앞서지 않게 (공통검토 #266)
    if (t < last.end - .2 && t >= last.start + .2) {      // 앞 구간이 0초가 되지 않게 (주석만 있는 구간 등)
      const nb = newSec('구간 ' + S.nextId, t, last.end, code); last.end = t; S.secs.push(nb); renumber(); compute(); select(nb.id); S.dirty = true; autosaveSoon();
      return { ok: true, msg: '맨 끝 «' + nb.name + '» 에 넣었어요 (' + f1(t) + '초부터)' };
    }
    last.code = String(last.code).replace(/\s+$/, '') + '\n// ▼ 코드 탭에서 가져옴\n' + code; compute(); select(last.id); S.dirty = true; autosaveSoon();
    return { ok: true, msg: '음악 끝까지 자리가 없어 마지막 구간 «' + last.name + '» 끝에 이어 붙였어요' };
  }
  async function receiveShow(st,title){
    if(asHeld || S.loading || !inShow() || window.CoopUI?.stay()) return false;
    const named=(await idbDo('projects','readonly',db=>db.getAll())).filter(r=>r.name!==AUTO);
    await audioKey(song()?.quiet ? null : song());
    const current=state();
    if((current.youtube || current.songName || current.secs.length || current.looseCode) &&
       !named.some(r=>content(r.state)===content(current)) &&
       !confirm('저장하지 않은 공연이 있어요. 저장하지 않고 받을까요?')) return false;
    const base='🎁 '+title;
    let name=base;
    for(let i=2;named.some(r=>r.name===name);i++) name=base+' ('+i+')';
    setPlay(false);
    await applyState({...st,name},null);
    autosaveSoon();
    await saveAs(name);
    await listProjects();
    $('edProjList').value=name;
    toast(st.gift?'받았어요 ✔ 음악은 따로 골라요':'받았어요 ✔');
    return true;
  }
  async function copyShow(st,title){
    if(asHeld||S.loading||window.CoopUI?.stay())return;
    const existing=!!(S.song||S.secs.length||S.looseCode||S.missingAudio);
    if(existing){
      if(!confirm('현재 공연은 이 브라우저의 작품 목록에 따로 저장하고 새 복사본을 열까요?'))return;
      const backup=await saveAs('가져오기 전 '+Date.now());
      if(!backup.audioOk)throw Error('audio');
      await listProjects();
    }
    document.querySelector('#modeTabs [data-m="show"]').click();
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(!inShow())return;
    setPlay(false);

    await applyState({...st,name:(String(title||'').trim().slice(0,12)||'공연')+' 복사본'},null);
    window.__markWorkDirty?.();autosaveSoon();
    toast('공연을 복사했어요. 시간표에서 고칠 구간을 골라요.');
  }
  /* «🤝 같이 만들기»(coop_ui.js)가 쓰는 손잡이. body = 한 구간에서 맡은 사람이 고치는 것(코드·시작 위치), about = 방장만 바꾸는 것(곡·구간 자리) */
  const coBody = s => JSON.stringify([s.code || '', s.off || 0]), coNum = (v, or) => Number.isFinite(Number(v)) ? Number(v) : or;
  function coMeta(a) {      // 방장의 속도·배율·지연
    const t = String(a.t) === '25' ? '25' : '20', sc = coNum(a.sc, 1) || 1, ms = coNum(a.ms, 0); if (S.servoDelay === t && S.scale === sc && (!S.song || S.song.delayMs === ms)) return;
    S.servoDelay = t; S.scale = sc; $('edScale').value = sc; if (S.song) S.song.delayMs = ms; if ($('edDelay')) $('edDelay').value = ms; if (inShow()) speed.value = $('pDelay').value = t; compute(); syncUI(); S.dirty = true;
  }
  function coWrite(rows, whole) {      // rows: [{id, name, start, end, body}] — body 가 없으면 코드는 그대로. whole 이면 구간의 수와 순서까지 맞춘다
    let ch = false;
    if (whole) {
      const old = new Map(S.secs.map(s => [s.id, s])), next = rows.map(r => {
        const s = old.get(r.id) || Object.assign(newSec('', 0, 0, ''), { id: String(r.id) }), v = { name: String(r.name), start: coNum(r.start, 0), end: coNum(r.end, 1) };
        for (const k in v) if (s[k] !== v[k]) { s[k] = v[k]; ch = true; } return s;
      });
      if (next.length !== S.secs.length || next.some((s, i) => s !== S.secs[i])) { S.secs = next; ch = true; }
    }
    for (const r of rows) { const s = r.body == null ? null : S.secs.find(x => x.id === r.id); if (!s || coBody(s) === r.body) continue; const [c, o] = JSON.parse(r.body); s.code = String(c ?? ''); s.off = Math.max(0, coNum(o, 0)); ch = true; }
    if (!ch) return false; if (S.cur !== ALL && !curSec()) S.cur = S.secs[0]?.id;
    compute(); loadTa(); syncUI(); S.dirty = true; autosaveSoon(); return true;
  }
  function quietWav(sec) {      // 음악이 없는 컴퓨터에서도 재생·시간표가 되도록, 길이만 같은 소리 없는 음악
    const n = Math.ceil(Math.max(1, Math.min(1800, sec)) * 8000), u = new Uint8Array(44 + n).fill(128), v = new DataView(u.buffer), w = (o, t) => { for (let i = 0; i < 4; i++) u[o + i] = t.charCodeAt(i); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
    return new Blob([u], { type: 'audio/wav' });
  }
  const PRACTICE = { '캉캉 신나게': 'songs/kankan_remix.wav', '터키 행진곡 신나게': 'songs/turkish_remix.wav', '박자만 30초': '' };
  async function coBackup(name) {      // 만들던 곡을 «저장한 작업» 목록에 남긴다. 음악까지 못 남기면 멈춘다
    if (S.playing || starting) setPlay(false); await audioKey(song()?.quiet ? null : song()); const st = state();
    if (!(st.youtube || st.songName || st.secs.length || st.looseCode)) return null;
    const r = await saveAs(name); if (!r.audioOk) throw Object.assign(new Error(AUDIO_FAIL), { say: '지금 만들던 곡의 음악을 이 컴퓨터에 남기지 못했어요. 맨 위 «💾 저장»으로 파일을 만든 뒤 다시 들어와 주세요.' });
    await listProjects(); return { name, state: st, audio: song()?.quiet ? null : song()?.blob || null };
  }
  window.ShowCoop = {
    secs: () => S.secs, cur: curSec, select, redraw: () => { S.dirty = true; }, refresh: () => { loadTa(); syncUI(); S.dirty = true; },
    body: coBody, write: coWrite, meta: coMeta, backup: coBackup, snapshot: state,
    /* 대원이 맡은 구간을 한 번 더 나누기·다시 합치기. 방장 컴퓨터에서 한다 */
    half, canCut: (s, t) => !!s && !/b$/.test(s.id) && !S.secs.some(x => x.id === s.id + 'b') && t > s.start + .2 && t < s.end - .2,
    cut(id, t) {
      const s = S.secs.find(x => x.id === id); if (!Number.isFinite(t) || !ShowCoop.canCut(s, t)) return null;
      const b = Object.assign(newSec('구간 0', t, s.end, ''), { id: id + 'b' }); if (!/^(?:구간|섹션) \d+$/.test(s.name)) b.name = s.name + ' 2'; s.end = t; S.secs.splice(S.secs.indexOf(s) + 1, 0, b); renumber(); compute(); syncUI(); S.dirty = true; autosaveSoon(); return b;
    },
    join(s) { const b = half(s); if (!b) return false; const at = S.cur === b.id; glue(s, b); if (at) select(s.id); else { loadTa(); syncUI(); } S.dirty = true; autosaveSoon(); return true; },
    about() { const e = song() || S.missingAudio; return { n: S.name, t: showTempo(S), sc: S.scale, ms: Math.round(delaySec() * 1000), d: Math.max(S.dur || 0, S.secs[S.secs.length - 1]?.end || 0), song: e && { name: e.name, key: e.key || '', yt: e.youtube, cut: e.edit ? 1 : 0 }, s: S.secs.map(s => [s.id, s.name, s.start, s.end]) }; },
    key: () => audioKey(song()?.quiet ? null : song()),
    /* 대원이 들어갈 때: 방장의 곡을 펼친다. 같은 음악이 있으면 그 음악으로, 없으면 소리 없이 */
    async open(a, rows) {
      const st = { tempo: a.t, scale: a.sc, delayMs: coNum(a.ms, 0), name: '', nextId: 1 + Math.max(0, ...rows.map(r => parseInt(String(r.id).replace(/^\D+/, '')) || 0)), secs: rows.map(r => { const [code, off] = JSON.parse(r.body); return { id: String(r.id), name: String(r.name), start: coNum(r.start, 0), end: coNum(r.end, 1), code: String(code ?? ''), off: coNum(off, 0) }; }) }, m = a.song || {}; let blob = null, quiet = false;
      if (m.yt && video.valid(m.yt)) st.youtube = m.yt;
      else {
        st.songName = String(m.name || '음악'); st.audioKey = String(m.key || '');
        if (!m.cut) { blob = st.audioKey ? await getAudio(st) : null; if (!blob && Object.hasOwn(PRACTICE, st.songName)) try { if (!PRACTICE[st.songName]) blob = new Blob([makeBeatWav()], { type: 'audio/wav' }); else { const r = await fetch(PRACTICE[st.songName]); if (r.ok) blob = await r.blob(); } } catch (_) { } }
        if (!blob) { blob = quietWav(coNum(a.d, 30)); quiet = true; }
      }
      await applyState(st, blob);
      if (quiet && S.song) { S.song.quiet = true; S.song.cut = !!m.cut; $('musicName').textContent = '🔇 ① 음악 — ' + st.songName + ' (소리는 방장 컴퓨터에서)'; }
      else await audioKey(song());
      coMeta(a); autosaveSoon();
    },
    /* 저장해 둔 곡으로 돌아가기. before 가 없으면 빈 공연 */
    async back(before) {
      if (S.playing || starting) setPlay(false); let st = before?.state, audio = before?.audio || null;
      if (before && !st) { st = (await idbDo('projects', 'readonly', x => x.getAll()).catch(() => [])).find(r => String(r.name) === before.name)?.state; if (!st) return false; }
      if (st && !audio) audio = await getAudio(st); await applyState(st || { secs: [], name: '' }, audio); await runAuto();
      return true;
    },
    async forget(name) { await idbDo('projects', 'readwrite', st => st.delete(projectKey(name))); await gcAudio(); await listProjects(); },
    same: st => { const sig = x => JSON.stringify([showTempo(x), Number(x.scale) || 1, Number(x.delayMs) || 0, x.songName || '', x.audioKey || '', x.youtube ? [x.youtube.id, x.youtube.start, x.youtube.end, x.youtube.title || ''] : null, x.musicEdit || null, x.secs.length ? '' : x.looseCode || '', x.secs.map(s => [s.id, s.name, s.start, s.end, s.code || '', s.off || 0])]); return !!st && Array.isArray(st.secs) && sig(st) === sig(state()); }
  };
  window.ShowCtl = { view: () => ({ teamMatched: !MOCKC && MC.ok && MC.ready && MC.team === teamNo(), song: !!S.song, playing: !!S.playing, repeat: !!S.repeat, rate: au.playbackRate, lint: lintErrors().length, secs: S.secs.map(x => ({ id: x.id, has: !!x.hasMotion, off: x.off || 0, fit: !!x.clipDur && Math.abs(x.clipDur - (x.end - clipStart(x))) < .005 })) }), usbBusy:()=>!!(starting||robotRun||robotTried||S.playing||MC.busy), snapshot:state,receiveShow,copyShow, pause:()=>setPlay(false), ok: () => MC.ok, ready: () => MC.ready, appendCode };
  /* 여러 대 공연의 시작 번호표 (2026-12-03): ■ 정지 · 공연 탭 떠나기 · 음악 바꾸기 · 한 대 재생 시작 때 번호가 바뀌어,
     기다리던 «기능 E» 신호와 3초 세기 뒤 음악 시작이 취소된다 */
  let mTok = 0; const hud = t => { const h = $('ctrlHud'); if (h) { h.textContent = t || ''; h.style.display = t ? 'block' : 'none'; } };
  function mCancel() { mTok++; hud(''); }
  /* 여러 대 공연 시작 전: 1배로 되돌리고(로봇은 느리게 못 움직인다), 물리 모드면 3D 로봇도 0초로 맞춰 둔다 (공통검토 #183) */
  async function mPrep() {
    if (au.playbackRate !== 1) { au.playbackRate = 1; try { $('edOne').classList.add('on'); $('edHalf').classList.remove('on'); } catch (e) { } }
    au.pause(); au.currentTime = 0;
    if (physOn()) { try { await physPlay(); } catch (e) { } if (PH.run) PH.paused = true; }
  }
  const mUnpause = () => { if (physOn() && PH.run) PH.paused = false; };
  const mBeat = 1000;      // 수동 시작과 B 연습은 둘 다 1초씩 센다
  async function mGo() {
    if(au!==audio){mMsg('유튜브 공연은 USB 로봇 한 대만 지원해요.');return;} if (!au.src) { mMsg('먼저 ① 에서 음악을 골라 주세요.'); return; }
    if (S.bad) { mMsg(audioReadError); return; }
    if (lintErrors().length) { setPlay(true); return; }      // 오타가 있으면 한 대 재생과 같은 안내를 보여 주고 시작하지 않는다
    if (MC.team !== teamNo()) {      // 조종기 번호가 다르면 다른 모둠 로봇이 움직인다
      MC.busy = true; mStat(); try { await mTeamSend(); } catch (e) { } finally { MC.busy = false; mStat(); }
      if (!inShow()) return;
      if (MC.team >= 0 && MC.team !== teamNo()) { mMsg('⚠ 조종기 번호(' + MC.team + ' 번)가 우리 번호(' + teamNo() + ' 번)와 달라요 — «조종기에 넣기» 를 누른 뒤 다시 시작해요.'); return; }
      if (MC.team < 0 && !confirm('조종기 번호를 확인하지 못했어요.\n조종기 화면의 번호가 ' + teamNo() + ' 번이 맞나요? 맞으면 «확인» 을 눌러 시작해요.')) return;
    }
    const tok = ++mTok, alive = () => tok === mTok && document.body.dataset.mode === 'show', sleep = t => new Promise(r => setTimeout(r, t));
    setPlay(false); mTok = tok;      // 한 대 재생·준비 중이던 것은 멈춘다 (setPlay 가 번호표를 바꾸지 않게 다시 맞춘다)
    const ms = Math.round(delaySec() * 1000); MC.busy = true; mStat();
    try {
      await mPrep(); if (!alive()) return;
      /* 조종기 → 로봇은 신호를 받고 LED 모양(0.3초) + 전파로 약 0.4초 뒤에 출발한다고 본다(아직 재지 못한 값 — «로봇 시차» 로 맞춘다).
         로봇이 «음악 시작 + 시차» 에 출발하도록: 신호는 그보다 Lc 일찍 보낸다. */
      const Lc = (() => { try { const x = Number(localStorage.getItem('robot_start_ctl_ms')); return x > 0 ? x : 400; } catch (e) { return 400; } })(), d = ms - Lc, t0 = performance.now(), left = () => Math.max(0, Math.abs(d) - (performance.now() - t0));
      if (d >= 0) { mUnpause(); rebase(); const pl = auPlay(); let at0 = null; pl.then(() => { at0 = performance.now() - au.currentTime * 1000; }).catch(() => { }); await sleep(left()); if (!alive()) { au.pause(); return; }
        if (au.paused || (at0 !== null && Math.abs(au.currentTime - (performance.now() - at0) / 1000) > .4)) { setPlay(false); mMsg('■ 기다리는 동안 음악을 멈추거나 옮겨서 출발 신호를 보내지 않았어요 — ▶ 공연 시작을 다시 눌러요.'); return; }
        await mSend('FN:13'); if (!alive()) { au.pause(); mMsg('■ 정지했지만 신호가 이미 나갔어요 — 로봇은 하던 동작이 끝나야 멈춰요.'); return; } await pl; }
      else { await mSend('FN:13'); await sleep(left()); if (!alive()) { mMsg('■ 정지했어요 — 신호는 이미 나가서 로봇은 하던 동작이 끝나야 멈춰요. 음악은 틀지 않았어요.'); return; } mUnpause(); rebase(); await auPlay(); }
      if (!alive()) { au.pause(); return; }
      emitShow('groupStart');
      mMsg('▶ 공연 중! 음악 · 3D 로봇(코드) · 로봇 신호(기능 E, ' + teamNo() + ' 번)를 함께 시작했어요 · 음악 지연 ' + ms + 'ms');
    } catch (e) { if (alive()) { setPlay(false); mMsg('⚠ 시작하지 못했어요 — 음악과 화면 로봇도 멈췄어요: ' + (e && e.message || e)); } }
    finally { MC.busy = false; mStat(); }
  }
  async function mManual() {
    if(au!==audio){mMsg('유튜브 공연은 USB 로봇 한 대만 지원해요.');return;} if (!au.src) { mMsg('먼저 ① 에서 음악을 골라 주세요.'); return; }
    if (S.bad) { mMsg(audioReadError); return; }
    if (lintErrors().length) { setPlay(true); return; }
    const tok = ++mTok, alive = () => tok === mTok && document.body.dataset.mode === 'show';
    setPlay(false); mTok = tok;
    await mPrep(); for (let k = 3; k >= 1; k--) { if (!alive()) return; hud('⏱ ' + k); mMsg('조종기 B 를 짧게 2번 누를 준비… ' + k); await sleepMs(mBeat); }
    if (!alive()) { hud(''); return; }
    hud('0 — 지금 B 를 2번 눌러요!'); mUnpause(); rebase(); await auPlay(); emitShow('groupStart'); mMsg('▶ 음악을 시작했어요. 조종기 B 를 짧게 2번 눌렀다면 로봇들이 함께 움직여요.'); setTimeout(() => { if (tok === mTok) hud(''); }, 1500);
  }
  function initBPractice() {
    const launch = document.createElement('button'), dlg = document.createElement('dialog');
    launch.type = 'button'; launch.textContent = '🎯 B 누르기 연습'; $('mManual').after(launch);
    dlg.id = 'edBPractice'; dlg.setAttribute('aria-labelledby', 'edBTitle');
    dlg.innerHTML = '<h2 id="edBTitle">B 누르기 연습</h2><div id="edBCount" aria-live="polite"></div><p id="edBResult" role="status"></p><button type="button" id="edBKey" class="pri">B</button><button type="button" id="edBAgain">다시 하기</button> <button type="button" id="edBClose">닫기</button>';
    document.body.appendChild(dlg);
    const count = $('edBCount'), result = $('edBResult'), key = $('edBKey'), again = $('edBAgain');
    let frame = 0, deadline = 0, zero = null, press = null;
    function score() { emitShow('bscore'); const ms = press - zero; result.textContent = Math.abs(ms) <= 50 ? '딱 맞았어요' : f2(Math.abs(ms) / 1000) + (ms > 0 ? '초 늦었어요' : '초 빨랐어요'); }
    function tick(now) {
      const n = Math.ceil((deadline - now) / mBeat), text = n > 0 ? String(n) : '0 · 지금 B!';
      if (count.textContent !== text) count.textContent = text;
      if (n > 0) { frame = requestAnimationFrame(tick); return; }
      frame = 0; zero = now; if (press !== null) score();
    }
    function start() { cancelAnimationFrame(frame); zero = press = null; result.textContent = '0이 되면 B를 눌러요'; deadline = performance.now() + 3 * mBeat; count.textContent = '3'; frame = requestAnimationFrame(tick); key.disabled = false; key.focus(); }
    function tap() { if (!dlg.open || press !== null) return; press = performance.now(); key.disabled = true; again.focus(); if (zero !== null) score(); else result.textContent = '눌렀어요'; }
    launch.onclick = () => { if (!au.paused || starting || MC.busy) { mMsg('음악을 멈춘 뒤 B를 연습해요.'); return; } mCancel(); dlg.showModal(); start(); };
    key.onclick = tap; again.onclick = start; $('edBClose').onclick = () => dlg.close();
    dlg.addEventListener('keydown', e => { if ((e.code !== 'KeyB' && e.key.toLowerCase() !== 'b') || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) tap(); });
    dlg.addEventListener('close', () => { if (!dlg.open) cancelAnimationFrame(frame); });      // Esc 도 같은 방법으로 연습을 끝낸다
  }
  function mInit() {
    if (!$('mCtlConn')) return; const ts = $('mTeam'); if (ts && !ts.options.length) { for (let i = 0; i <= 50; i++) ts.add(new Option(i + ' 번', i)); ts.value = String(teamNo()); ts.onchange = () => { try { WorkStorage.setItem('team_no', ts.value); } catch (e) { } }; }
    if (window.TeamNo) window.TeamNo.onChange(() => { mTeamInfo(); if (MC.ok && MC.ready) mTeamSend().catch(() => { }); });
    else if (ts) ts.addEventListener('change', () => { mTeamInfo(); if (MC.ok && MC.ready) mTeamSend().catch(() => { }); });
    $('mTeamSet').onclick = () => mTeamSend().catch(e => mMsg('⚠ ' + (e && e.message || e))); mTeamInfo();
    $('mCtlConn').onclick = () => mConnect();
    addEventListener('mbchange', e => { const t = e.detail && e.detail.type;      // 마이크로비트를 뽑거나 바꿔 꽂으면 앞 조종기의 «준비 완료 · 응답했어요» 를 지우고, 새로 꽂은 것이 조종기면 저절로 잇는다
      if (t === 'gone' || t === 'new') { if (!(MC.c && MC.c.status === 'Connected')) { MC.ok = false; MC.ready = false; } mMsg(''); mStat(); eRemote.key = ''; eRemote.val = undefined; eUpdate.last = null; }
      if (t === 'ctrl') setTimeout(mAuto, 300); }); $('mGo').onclick = mGo; $('mStop').onclick = () => { mCancel(); setPlay(false); au.currentTime = 0; mMsg('음악을 멈췄어요. 기다리던 시작도 취소했어요. 이미 신호를 받은 로봇은 하던 동작이 끝나야 멈춰요.'); }; $('mManual').onclick = mManual; initBPractice(); mStat();
  }

  /* ---------- 연결 ---------- */
  audio.addEventListener('loadedmetadata',syncReady);
  audio.addEventListener('error',syncReady);
  au.addEventListener('loadedmetadata', () => { if(au!==audio)return; S.dur = song()?.duration || au.duration; S.pps = 0; S.dirty = true; loadPeaks(); });      // 길이를 읽기 전(1초로 본 배율)의 확대가 남아 처음부터 12배로 열렸다 — 곡 길이를 안 뒤 전체에 맞춘다 (공통검토 #77)
  au.addEventListener('error', () => { if (au===audio && au.getAttribute('src')) audioBad(); });      // 브라우저가 못 여는 파일(.wma·깨진 파일) (공통검토 #46)
  /* 왼쪽 음악 막대를 직접 끌면 seek() 를 거치지 않아 로봇만 옛 시각에 남았다 — 물리 시계가 어긋났거나 동작이 이미 끝났을 때 새 시각으로 옮긴다 */
  const seekedOutside = () => {
    if (au !== audio || starting || au.concert || document.body.dataset.mode !== 'show') return;
    render();
    if (physOn() && !PHS.busy && /Work/.test(physCode()) && (!PH.run || Math.abs(PH.sim - PH.run.t0 - simT()) > .35)) { if (PH.run) PH.paused = true; physSeekSoon(simT()); }
  };
  au.addEventListener('seeked', () => { S.dirty = true; if (!au.paused) rebase(); seekedOutside(); }); au.addEventListener('ratechange', () => { if (!au.paused) rebase(); }); au.addEventListener('pause', () => { clk.on = false; });
  const syncPlay = () => {
    syncReady();
    speed.disabled=starting||!au.paused; speed.value=$('pDelay').value;
    for(const id of ['edDelay','beatEarly','beatLate'])$(id).disabled=starting||!au.paused;
    syncFit(); const started = !starting && !S.playing && !au.paused && !au.ended; S.playing = !starting && !au.paused && !au.ended; window.EDPLAYING = S.playing; if (started) document.dispatchEvent(new Event('studio:performance-play')); if (physOn() && PH.run && !PHS.busy && !physT) PH.paused = starting || au.paused; const b = $('edPlay'); if (b) b.textContent = starting && !S.playing ? '⏳ 시작 중… (누르면 취소)' : S.playing ? '⏸ 일시정지' : '▶ 재생'; S.dirty = true; };
  au.addEventListener('play', () => { if (ourPlay) { ourPlay = false; return; } if (starting || S.bad) { au.pause(); return; } au.pause(); setPlay(true); });      // 준비 중(starting)에는 음악만 먼저 나가지 않게 (공통검토 #103)      // 왼쪽 음악 플레이어의 ▶ 는 코드 검사를 건너뛰었다 — 같은 ▶ 재생 길로 보낸다 (공통검토 #61)
  au.addEventListener('play', syncPlay); au.addEventListener('pause', syncPlay); au.addEventListener('ended', syncPlay); au.addEventListener('playing', syncPlay);
  au.addEventListener('timeupdate', () => checkRepeat()); au.addEventListener('ended', () => checkRepeat(true));

  async function readSongDuration(file) {
    const probe = new Audio(), url = URL.createObjectURL(file);
    let timer;
    try {
      return await new Promise(resolve => {
        probe.preload = 'metadata';
        probe.onloadedmetadata = () => resolve(probe.duration);
        probe.onerror = () => resolve(0);
        timer = setTimeout(() => resolve(0), 10000);
        probe.src = url;
      });
    } finally {
      clearTimeout(timer);
      probe.removeAttribute('src'); probe.load();
      URL.revokeObjectURL(url);
    }
  }
  async function pickSong(file, name, delayMs, id) {
    if (id !== songPickId || window.CoopUI?.stay(true)) return;
    const duration = await readSongDuration(file);
    if (id !== songPickId || asHeld || S.loading) return;
    if (!Number.isFinite(duration) || duration <= 0) {
      if (typeof toast === 'function') toast(audioReadError);
      return;
    }
    if ((file.size >= 32 * 1024 * 1024 || duration >= 600) && !confirm('큰 음악 파일이에요 (약 ' + Math.ceil(file.size / 1048576) + 'MB, ' + Math.ceil(duration / 60) + '분). 태블릿에서는 열거나 저장할 때 앱이 멈출 수 있어요. 계속할까요?')) return;
    if(S.missingAudio?.edit){
      const missing=S.missingAudio;
      if(missing.key && await audioKey({name:missing.name,blob:file})!==missing.key){
        if(!confirm('이 공연에서 편집한 원본 음악이 아니에요.\n이 곡으로 바꾸면 전에 한 음악 편집은 없어져요 (구간과 코드는 남아요). 바꿀까요?'))return;
        if(id!==songPickId||asHeld||S.loading)return;
        S.missingAudio=null;
      }
    }
    if(S.missingAudio?.edit){
      const missing=S.missingAudio;
      const playback=await ShowCut.rebuild(file,missing.edit);
      if(id!==songPickId||asHeld||S.loading)return;
      setSong(file,missing.name,delayMs,0,playback,missing.edit);
      autosaveSoon();return;
    }
    const timelineEnd = S.secs.reduce((end, sec) => Math.max(end, sec.end), 0);
    const newEnd = Math.max(1, duration);
    const guest = !!window.CoopUI?.guest();      // 같이 만들기 대원: 구간은 방장 것이라 음악만 바꾼다
    const trims = !guest && timelineEnd > newEnd + .01 || !guest && S.secs.some((s, i) => sectionFallsAfterSong(s, i, newEnd));
    if (trims && !confirm(`지금 시간표는 ${Number(f2(timelineEnd))}초까지 있어요. 이 곡은 ${Number(f2(duration))}초라 뒤쪽 구간이 줄어요. 바꿀까요?`)) return;
    setSong(file, name, delayMs, duration);
    ensureSections();
    draw();
    autosaveSoon();
    runAuto().catch(() => { });
  }

  function makeBeatWav() {
    const rate = 22050, seconds = 30, bpm = 120;
    const samples = new Float32Array(rate * seconds);
    const beatLength = rate * 60 / bpm;
    let previousNoise = 0, kickPhase = 0;
    for (let i = 0; i < samples.length; i++) {
      const beat = Math.floor(i / beatLength);
      const beatSample = i % beatLength;
      const t = beatSample / rate;
      const hatTime = (i % (beatLength / 2)) / rate;
      const noise = Math.random() * 2 - 1;
      const highNoise = (noise - previousNoise) * .5;
      previousNoise = noise;

      if (beatSample === 0) kickPhase = 0;
      samples[i] = .65 * Math.sin(kickPhase) * Math.exp(-18 * t);
      kickPhase += 2 * Math.PI * (45 + 110 * Math.exp(-26 * t)) / rate;
      samples[i] += .16 * highNoise * Math.exp(-65 * hatTime);
      if (beat % 2 === 1) {
        samples[i] += (.25 * noise + .09 * Math.sin(2 * Math.PI * 180 * t)) * Math.exp(-23 * t);
      }
    }

    const dataSize = samples.length * 2;
    const wav = new DataView(new ArrayBuffer(44 + dataSize));
    // RIFF/WAVE header for 16-bit mono PCM.
    wav.setUint32(0, 0x52494646); // RIFF
    wav.setUint32(4, 36 + dataSize, true);
    wav.setUint32(8, 0x57415645); // WAVE
    wav.setUint32(12, 0x666d7420); // fmt (including trailing space)
    wav.setUint32(16, 16, true);
    wav.setUint16(20, 1, true);
    wav.setUint16(22, 1, true);
    wav.setUint32(24, rate, true);
    wav.setUint32(28, rate * 2, true);
    wav.setUint16(32, 2, true);
    wav.setUint16(34, 16, true);
    wav.setUint32(36, 0x64617461); // data
    wav.setUint32(40, dataSize, true);
    for (let i = 0; i < samples.length; i++) {
      const sample = Math.max(-1, Math.min(1, samples[i]));
      wav.setInt16(44 + i * 2, Math.round(sample * 32767), true);
    }
    return wav.buffer;
  }

  const init = async () => {
    $('edFileBtn') && ($('edFileBtn').onclick = () => $('edFile').click());      // 파일 칸은 고른 뒤 비워 두어서(같은 곡 다시 고르기) «선택된 파일 없음» 이 실패처럼 보였다 — 단추로 바꿈 (공통검토 #65)
    $('practiceSong').onchange=e=>{
      const button=$(e.target.value);e.target.value='';button?.click();
    };
    $('edCut').onclick=e=>{
      e.preventDefault();e.stopPropagation();
      const src=song();
      if(!src?.blob || src.youtube || S.loading || !S.dur || !S.secs.length || window.CoopUI?.stay())return;
      if(starting || S.playing || robotRun || robotTried || !au.paused){
        alert('먼저 공연을 멈춰 주세요.');return;
      }
      compute();
      if(lintErrors().length){alert('동작 코드의 오류를 먼저 고쳐 주세요.');return}
      const snapshot=state();
      const measure=rows=>{
        const copy=rows.map(r=>({...r}));
        compute(copy);
        return copy;
      };
      ShowCut.open({song:src,rows:measure(snapshot.secs),base:src.edit?.base||snapshot.secs,measure,
        commit(rows,edit,playBlob,length){
          if(song()!==src || S.playing || starting || robotRun || !au.paused)throw Error('공연이 바뀌었어요. 편집을 다시 열어 주세요.');
          const selected=rows.find(r=>r.id===S.cur)||rows[0];
          setSong(src.blob,src.name,src.delayMs,length,playBlob,edit);
          S.song.key=src.key;S.secs=rows;S.cur=selected.id;
          S.nextId=Math.max(S.nextId,...rows.map(r=>parseInt(String(r.id).replace(/^\D+/,''))+1||1));
          compute();select(selected.id,false);S.dirty=true;autosaveSoon();
          $('shSecMusic').open=true;
          if(typeof toast==='function')toast('음악과 동작을 함께 옮겼어요. 연결 부분을 확인해요.');
        }
      });
    };
    $('edFile').onchange = async ev => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      ev.target.value = '';
      const done = window.studioBusy?.('음악 받는 중…');
      try { await pickSong(file, file.name, S.missingAudio?.delayMs || 0, ++songPickId); } catch (_) {
        if (typeof toast === 'function') toast(audioReadError);
      } finally { done?.(); }
    };
    const defaultSongs = [
      { button: $('edDefKankan'), name: '캉캉 신나게', url: 'songs/kankan_remix.wav' },
      { button: $('edDefTurkish'), name: '터키 행진곡 신나게', url: 'songs/turkish_remix.wav' },
      { button: $('edDefBeat'), name: '박자만 30초' },
    ];
    for (const { button, name, url } of defaultSongs) {
      button.onclick = async () => {
        const id = ++songPickId;
        $('practiceSong').disabled=true;
        for (const song of defaultSongs) song.button.disabled = true;
        const done = window.studioBusy?.('음악 받는 중…');
        try {
          let wav;
          if (url) {
            const response = await fetch(url);
            if (!response.ok) throw new Error('HTTP ' + response.status);
            wav = await response.blob();
          } else {
            wav = makeBeatWav();
          }
          const file = new File([wav], name + '.wav', { type: 'audio/wav' });
          await pickSong(file, name, 0, id);
        } catch (err) {
          if (id === songPickId && typeof toast === 'function') toast('곡을 불러오지 못했어요 — 인터넷 연결을 확인해요');
        } finally {
          $('practiceSong').disabled=false;
          for (const song of defaultSongs) song.button.disabled = false;
          done?.();
        }
      };
    }
    const timing=$('shTimeDet'), timingPanel=$('shTimePanel'), timingToggle=timing.querySelector('summary');
    function fitTimingMenu(){
      if(!timing.open)return;
      const anchor=timing.getBoundingClientRect(), side=$('side').getBoundingClientRect();
      timingPanel.style.left=Math.max(side.left+6-anchor.left,
        Math.min(anchor.width-timingPanel.offsetWidth,side.right-8-anchor.left-timingPanel.offsetWidth))+'px';
      timingPanel.style.right='auto';
      timingPanel.scrollIntoView({block:'nearest'});      // 아래로 넘쳐 안 보이지 않게
    }
    timing.addEventListener('toggle',fitTimingMenu);
    new ResizeObserver(fitTimingMenu).observe($('side'));
    timing.addEventListener('keydown',event=>{
      if(event.key==='Escape' && timing.open){
        event.preventDefault();
        timing.open=false;
        timingToggle.focus();
      }
    });
    document.addEventListener('pointerdown',event=>{
      if(timing.open && !timing.contains(event.target)&&!event.target.closest?.("#coach"))timing.open=false;
    });
    for(const [id,delta] of [['beatEarly',-100],['beatLate',100]]){
      $(id).onclick=()=>{
        $('edDelay').value=Number($('edDelay').value)+delta;
        $('edDelay').onchange();
      };
    }
    $('edDelay').onchange = () => {
      const source = S.song || S.missingAudio;
      if (!source) { $('edDelay').value = 0; noMusic(); return; }
      const value = Math.round(Number($('edDelay').value) || 0);
      source.delayMs = Math.max(-2000, Math.min(2000, value));
      $('edDelay').value = source.delayMs;
      S.dirty = true; syncUI(); autosaveSoon();
    };
    $('edToE').onclick = toE;
    $('edRobotConn').onclick = () => { const R = window.RobotUI; if (R && R.connect) R.connect(); };
    $('edSendE').onclick = () => {
      const R = window.RobotUI, m = $('edSendMsg'); if (!R) return;
      if (!(R.connected && R.connected())) { m.textContent = '먼저 맨 위 «연결» 을 눌러 로봇을 연결해 주세요.'; return; }
      { const why = R.movingWhy?.(); if (why) { m.textContent = '⚠ ' + why; return; } }      // 넣지 못하는데 «넣었어요» 만 보였다
      if (!toE()) return; const sb = $('slotSend'); if (sb) sb.click();
    };
    setInterval(() => { if (document.body.dataset.mode === 'show' && !S.playing) { refreshRemote(); eUpdate(); } }, 1500); mInit();
    addEventListener('keydown', e => {      // 영상 편집처럼: 스페이스 재생·정지, 방향키로 미세 이동
      if (e.defaultPrevented || document.body.dataset.mode !== 'show') return; const tg = e.target, tag = tg && tg.tagName; if (tg && tg.closest && tg.closest('[role=tablist]')) return; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable)) return;
      const side = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0, many = e.shiftKey ? 5 : 1;
      if (e.altKey || e.metaKey || e.ctrlKey && !side || tag === 'AUDIO' || modalOpen()) return; if (e.code === 'Space' && (tag === 'BUTTON' || tag === 'SUMMARY' || tag === 'A')) return;      // 단추·접기 제목은 스페이스로 눌리게, 팝업 뒤에서는 재생 안 되게 (공통검토 #100 #116)
      if (document.querySelector('dialog[open]')) return;
      if (!au.src) { if (e.code === 'Space' && tag !== 'BUTTON') { e.preventDefault(); if (!e.repeat) noMusic(); } return; }      // 음악이 없으면 스페이스바도 안내 (공통검토 #27 보충)
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) togglePlay(); }
      else if (side) { e.preventDefault(); (e.ctrlKey ? nudgeEdge : stepBy)(side * many); }
      else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); hop(e.code === 'ArrowUp' ? -1 : 1); }
      else if (e.code === 'End') { e.preventDefault(); hop(0); }
      else if (/^(Minus|NumpadSubtract)$/.test(e.code)) $('tlZoomOut').click(); else if (/^(Equal|NumpadAdd)$/.test(e.code)) $('tlZoomIn').click(); else if (e.code === 'Backslash') $('tlAll').click();
      else if (e.code === 'Home') { e.preventDefault(); seek(0); }
      else if (e.code === 'KeyC' && !e.shiftKey && !e.repeat) { e.preventDefault(); cutHere(); }
    });
    const modalOpen = () => window.ShowGuide?.running?.() || ['privacyModal', 'dlg', 'codeView', 'coach', 'exPick', 'fbBack', 'galWin'].some(id => { const m = document.getElementById(id); return m && !m.hidden && m.getClientRects().length > 0 && getComputedStyle(m).display !== 'none' && getComputedStyle(m).visibility !== 'hidden'; });
    $('edSteps')?.addEventListener('click', e => { if (e.target.closest('[data-go]')) fillClip(); });
    emptyButton.onclick = fillClip;
    repeatButton.onclick = () => { cancelUSB(); if (!curSec()) return; S.repeat = !S.repeat; syncRepeat(); checkRepeat(); };
    function moveClip(step) {
      const index = S.secs.indexOf(curSec());
      const target = index < 0 && step < 0 ? S.secs.at(-1) : S.secs[index + step];
      if (target) select(target.id);
    }
    $('edClipPrev').onclick = () => moveClip(-1);
    $('edClipNext').onclick = () => moveClip(1);
    $('edPlay').onclick = () => { if (!au.src) { noMusic(); return; } if (S.bad) { audioBad(); return; } togglePlay(true); };
    $('edStart').onclick = () => seek(0);
    function cutHere() { const r = split(); if (r === 'ok') window.toast?.('✂ ' + f2(curSec().start) + '초에서 나눴어요'); else if (r === 'edge') window.toast?.('✂ 구간 끝에서 0.2초 넘게 떨어진 곳에서 눌러요'); }
    $('tlCut').onclick = cutHere;
    for (const b of $('tlFine').querySelectorAll('[data-go],[data-edge]')) b.onclick = e => (b.dataset.go ? stepBy : nudgeEdge)((b.dataset.go || b.dataset.edge) * (e.shiftKey ? 5 : 1));
    $('edName').onchange = () => { const s = curSec(); if (s) { s.name = $('edName').value.trim() || s.name; S.dirty = true; syncUI(); autosaveSoon(); } };
    $('edOffM1').onclick = () => offBy(-100); $('edOffM2').onclick = () => offBy(-20); $('edOffP2').onclick = () => offBy(20); $('edOffP1').onclick = () => offBy(100); $('edOffHere').onclick = () => offHere();
    $('edPhys').onclick = async () => { if (starting || !au.paused) return; const was = physOn();      // 재생 중에 켜면 시뮬이 음악·로봇과 어긋나서, 일시정지한 뒤에만 켜고 끈다
      try { localStorage.setItem('show_phys_on', was ? '0' : '1'); } catch (e) { } const b = document.getElementById('pPhys'); if (b) b.click(); await new Promise(r => setTimeout(r, 900)); if (physOn()) physSeekSoon(simT()); S.dirty = true; };      // 켜고 끄는 건 이 컴퓨터에 기억
    setInterval(() => { const g = $('edLag'); if (g) { if (physOn() && PH.run && S.playing) { const lag = au.currentTime - (PH.sim - PH.run.t0); g.textContent = '⏱ 로봇이 음악보다 ' + (lag >= 0 ? lag.toFixed(1) + '초 느림' : (-lag).toFixed(1) + '초 빠름'); g.style.color = Math.abs(lag) > 0.3 ? '#ff9a8a' : '#7CFC9a'; } else g.textContent = ''; } }, 300);
    setInterval(() => { try { paintScale(); } catch (e) { } }, 700);

    let robotWas = false; setInterval(() => { try { const c = !!(window.RobotUI && RobotUI.connected && RobotUI.connected()), cb = $('edRobotOn'); if (c && !robotWas && cb && au===audio) { cb.checked = true; cb.dispatchEvent(new Event('change')); } robotWas = c; } catch (e) { } }, 500);      // 로봇이 연결되면 «로봇도 함께» 가 저절로 켜진다 (끄고 싶으면 직접 끈다 — 다시 연결될 때까지 유지)
    setInterval(() => { const b = $('edPhys'); if (b) { const on = physOn(), run = starting || !au.paused; b.disabled = run; b.title = run ? '재생 중에는 바꿀 수 없어요 — 일시정지한 뒤에 켜고 꺼 주세요 (중간에 켜면 음악·로봇과 어긋나요)' : ''; b.classList.toggle('on', on); b.textContent = on ? '⚖️ 물리 모드 켜짐' : '⚖️ 물리 모드 꺼짐'; } }, 400);
    for(const [id,rate] of [['edOne',1],['edThree',.75],['edHalf',.5]]){
      const b=$(id);
      b.onclick=()=>{if(!starting&&au.paused)au.playbackRate=rate;};
      setInterval(()=>{
        b.disabled=starting || !au.paused || (au!==audio && !au.rates().includes(rate));
        b.classList.toggle('on',au.playbackRate===rate);
        b.title=starting||!au.paused?'멈춘 뒤 속도를 바꿔요':b.disabled?'이 영상에서 지원하지 않는 속도예요':'연습 재생 속도';
      },250);
    }
    if ($('edFitRobot')) $('edFitRobot').onclick = fitToRobot;
    if ($('edScaleOne')) $('edScaleOne').onclick = () => { S.scale = 1; $('edScale').value = 1; compute(); syncUI(); S.dirty = true; autosaveSoon(); paintScale(); };
    $('edScale').onchange = () => { const v = Number($('edScale').value); S.scale = v > 0.2 && v < 5 ? v : 1; $('edScale').value = S.scale; compute(); syncUI(); S.dirty = true; autosaveSoon(); };
    $('tlAll').onclick = () => { S.pps = 0; size(); draw(); sc.scrollLeft = 0; };      // 곡 전체 보기 — 오른쪽 클릭 메뉴에만 있었다 (공통검토 #48)
    $('tlZoomIn').onclick = () => zoomAt(1.5, Math.max(0, au.currentTime / size() * timelineWidth - sc.scrollLeft)); $('tlZoomOut').onclick = () => zoomAt(1 / 1.5, Math.max(0, au.currentTime / size() * timelineWidth - sc.scrollLeft));
    function zoomAt(f, mx) {                                         // 커서 아래의 시간이 제자리에 있도록 확대·축소
      const d = size(), t = (sc.scrollLeft + mx) / (timelineWidth / d); S.pps = (timelineWidth / d) * f; size(); draw(); sc.scrollLeft = Math.max(0, t * S.pps - mx);
    }
    sc.addEventListener('wheel', e => { e.preventDefault(); if (e.shiftKey) { sc.scrollLeft += e.deltaY; return; } const r = sc.getBoundingClientRect(); zoomAt(Math.max(.5, Math.min(2, Math.exp(-e.deltaY * .0018))), e.clientX - r.left); }, { passive: false });
    $('edProgBtn').onclick = async () => { const p = program(); $('edProgText').value = p.text; $('edProgBox').open = true; try { await navigator.clipboard.writeText(p.text); $('edProgMsg').textContent = '📋 복사했어요' + (p.warn ? ' · ⚠ 겹치는 구간 ' + p.warn + '곳' : '') + '. MakeCode 공연 코드에 붙여 넣어요.'; } catch (_) { $('edProgMsg').textContent = '아래 글을 선택해서 복사해 주세요' + (p.warn ? ' · ⚠ 겹치는 구간 ' + p.warn + '곳' : ''); } };
    $('edSave').onclick = async () => { const n = $('edProjName').value.trim(); if (!n) { $('edSaveMsg').textContent = '작업 이름을 적어 주세요 (예: 1번 곡 시연)'; return; }
      if (n !== S.name && [...$('edProjList').options].some(o => o.value === n) && !confirm('«' + n + '» 이라는 작품이 이미 있어요.\n덮어쓸까요? (취소하면 이름을 바꿔 저장할 수 있어요)')) { $('edSaveMsg').textContent = '저장하지 않았어요 — 다른 이름을 적어 주세요'; return; }      // 같은 이름이면 묻는다 (공통검토 #43)
      const withAudio = song()?.youtube ? '유튜브 주소 포함' : song()?.blob ? '음악 포함' : S.missingAudio ? '⚠ 음악 파일은 빠져 있어요' : '음악은 아직 없어요';
      try { const r = await saveAs(n); S.name = n; emitShow('save', { name: n }); if (r.audioOk !== false) await runAuto().catch(() => { }); await listProjects(); $('edProjList').value = n; $('edSaveMsg').textContent = r.audioOk === false ? '📌 «' + n + '» 를 저장했어요. ' + AUDIO_FAIL : '📌 «' + n + '» 로 이 브라우저 작품 목록에 저장했어요 (' + withAudio + ') — 파일로 남기려면 맨 위 «💾 저장»'; } catch (e) { $('edSaveMsg').textContent = '⚠ 저장하지 못했어요: ' + (e && e.message || e); } };
    const list = $('edProjList'), msg = $('edSaveMsg'), nameBox = $('edProjName');
    const undo = document.createElement('button');
    undo.type = 'button'; undo.hidden = true; undo.textContent = '↶ 방금 작업으로 돌아가기';
    msg.before(undo);
    let previous = null;
    undo.onclick = async () => {
      if (!previous || list.disabled || window.CoopUI?.stay()) return;
      list.disabled = undo.disabled = true;
      try {
        await audioKey(song());
        const back = previous, now = { state: state(), audio: song() && song().blob, label: nameBox.value };      // 새로 연 작품에서 고친 것도 버리지 않는다
        await applyState(back.state, back.audio);
        nameBox.value = back.label; list.value = S.name;
        previous = now; autosaveSoon(); msg.textContent = '방금 작업으로 돌아왔어요 — 한 번 더 누르면 조금 전 작품으로 다시 가요';
      } finally { list.disabled = undo.disabled = false; }
    };
    list.onchange = async () => {
      const n = list.value;
      if (!n || list.disabled) return;
      if (window.CoopUI?.stay()) { list.value = S.name; return; }
      list.disabled = true;
      try {
        const records = await idbDo('projects', 'readonly', st => st.getAll());
        const named = records.filter(r => r.name !== AUTO);
        const target = named.find(r => String(r.name) === n);
        if (!target) throw new Error();
        const audio = await getAudio(target.state);
        await audioKey(song());
        const current = state();
        if ((current.youtube || current.songName || current.secs.length || current.looseCode) &&
            !named.some(r => content(r.state) === content(current))) {
          const choice = await askOpen();
          if (choice === 'save') {
            const name = (prompt('지금 작업의 이름을 적어 주세요', nameBox.value) || '').trim();
            if (!name) return;
            if (named.some(r => String(r.name) === name) && !confirm('«' + name + '»에 덮어쓸까요?')) return;
            try {
              const saved = await saveAs(name);
              if (!saved.audioOk) { msg.textContent = AUDIO_FAIL; return; }
              S.name = nameBox.value = name;
              await listProjects();
              if (name === n) { list.value = n; msg.textContent = '지금 작업을 저장했어요'; return; }
            } catch (_) { msg.textContent = '지금 작업을 저장하지 못했어요'; return; }
          } else if (choice !== 'open') return;
        }
        const before = { state: state(), audio: song() && song().blob, label: nameBox.value };
        await applyState(target.state, audio);
        previous = before; undo.hidden = false; autosaveSoon();
        msg.textContent = '📂 «' + n + '» 를 불러왔어요';
      } catch (_) {
        msg.textContent = '그 작품을 찾지 못했어요'; await listProjects();
      } finally { list.value = S.name; list.disabled = false; }
    };
    $('edDel').onclick = async () => { const n = $('edProjList').value; if (!n) { $('edSaveMsg').textContent = '지울 작품을 먼저 목록에서 골라 주세요'; return; } if (!confirm('«' + n + '» 저장을 지울까요?')) return; await idbDo('projects', 'readwrite', st => st.delete(projectKey(n))); await gcAudio(); await listProjects(); window.__markWorkDirty?.(); $('edSaveMsg').textContent = '지웠어요'; };
    $('edExport').onclick = exportFile; $('edImport').onchange = ev => { const f = ev.target.files && ev.target.files[0]; if (f) importFile(f); ev.target.value = ''; };
    /* 이 탭에서는 «실제 로봇 속도(delay)» 기본값을 20ms 로 — 나갈 때는 원래 값으로 돌려 놓는다 */
    /* 공연 탭에서는 «내 코드를 로봇 동작 칸에 넣기» 의 칸도 기본으로 E(창작 · 1곡 모드) 로 — 나갈 때는 원래 칸으로 */
    let prevSlot = null; const setSlot = on => { const sl = $('slotSel'); if (!sl) return; if (on) { if (prevSlot === null) prevSlot = sl.value; if (sl.value !== 'E') { sl.value = 'E'; sl.dispatchEvent(new Event('change')); } const d = $('slotDet'); if (d) d.open = true; } else if (prevSlot !== null) { if (sl.value !== prevSlot) { sl.value = prevSlot; sl.dispatchEvent(new Event('change')); } prevSlot = null; } };
    let prevDelay = null; const setDelay = on => { const sel = $('pDelay'); if (!sel) return; if (on) { if (prevDelay === null) prevDelay = sel.value; const w = showTempo(S); if (sel.value !== w) { sel.value = w; sel.dispatchEvent(new Event('change')); } } else if (prevDelay !== null) { sel.value = prevDelay; prevDelay = null; sel.dispatchEvent(new Event('change')); } };
    new MutationObserver(() => { { const ss = $('songSel'); if (ss && ss.value) ss.value = ''; }      /* 탭을 옮기면 «춤 예제» 선택을 비운다 — 같은 곡을 다시 골라도 «바뀜» 이 안 일어나 코드가 안 들어왔다 (2026-12-16 선생님) */
      if (document.body.dataset.mode === 'show') { lastD = null; eUpdate.last = null; loadTa(); setTimeout(mAuto, 200); setDelay(true); setSlot(true); compute(); syncUI(); loadPeaks(); render(); autoPhys(); } else { PH.showLite=false;clearTimeout(physT); physT = 0;showCache=null;
      if(PHS.oldQuality!=null){if(PHS.oldQuality.generation===PERF.generation)PERF.set(PHS.oldQuality.lvl,true);PHS.oldQuality=null;}if (physOn() && PH.run) PH.paused = true; if (PHS.dtRaised && typeof PH !== 'undefined') { PH.dt = 0.001; try { PH.world.timestep = 0.001; } catch (e) { } PHS.dtRaised = false; } setDelay(false); setSlot(false); if (!au.paused || starting || robotRun || robotTried) setPlay(false); mCancel(); mRelease(); } }).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
    if (document.body.dataset.mode === 'show') { loadTa(); setDelay(true); setTimeout(() => setSlot(true), 600); setTimeout(mAuto, 2500); setTimeout(autoPhys, 1500); }
    addEventListener('resize', () => { S.dirty = true; });
    await listProjects(); syncUI();
    try { const rec = await idbDo('projects', 'readonly', st => st.get('(자동 저장)')); if (rec && rec.state && Array.isArray(rec.state.secs)) { const audio = await getAudio(rec.state); await applyState(Object.assign({}, rec.state, { name: rec.state.name === AUTO && !rec.namedDraft ? '' : rec.state.name }), audio); $('edSaveMsg').textContent = '이전 작업(자동 저장)을 불러왔어요'; } } catch (e) { }
  };
  init();
})();
