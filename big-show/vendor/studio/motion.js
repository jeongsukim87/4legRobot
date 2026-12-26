/* 로봇 스튜디오의 index.html · code_blocks.js · pouch.js 에서 그대로 잘라 온 부분 — 여기서 고치지 않아요 (tools/sync_studio.py) */
(function(window){
const SIM={core:[110,70,90,110,70,90,110,70,90,110,70,90],ui:[144,83,78,45,100,58,38,95,103,136,82,119],dir:[1,1,1,1,1,1,1,-1,1,-1,1,1]};
const D_REF=[-127,-37,45,127,37,0,127,37,-45,-127,-37,0];   // 조립도 수평 자세 = 로봇 스튜디오 Work(D_REF). 기본 자세(Work 0)에서 왼쪽 다리 2개 ±45°(앞다리 앞으로·뒤다리 뒤로), 오른쪽 다리 2개 수평·평행, 정강이 수직. /* 2026-11-29 기본 자세 변경: 허벅지·무릎을 ±5° 옮겨 «허벅지 서보 위 나사와 무릎 서보 아래 나사가 수평 · 아랫다리는 바닥에 수직» 이 되게 함(이전: ui 149,70,60,40,95,58,33,90,85,141,69,83 · D_REF -132,-42,45,132,42,0,132,42,-45,-132,-42,0). 백업: 백업_20261129_기본자세변경전/ */
const JAXES={"앞왼쪽":{"m":[2,1,0],"axis":[[0,0,1],[-1,0,0],[1,0,0]]},"앞오른쪽":{"m":[5,4,3],"axis":[[0,0,1],[-1,0,0],[1,0,0]]},"뒤왼쪽":{"m":[8,7,6],"axis":[[0,0,1],[-1,0,0],[-1,0,0]]},"뒤오른쪽":{"m":[11,10,9],"axis":[[0,0,1],[1,0,0],[1,0,0]]}};

const simVisible=(i,w)=>{const off=SIM.ui[i]-SIM.core[i];return Math.max(0,Math.min(180,w+off))-off;};
const simAngle=(i,D)=>(simVisible(i,SIM.core[i]+D[i])-SIM.core[i])*SIM.dir[i];       // 도

let STEP_OVERHEAD_MS=0, SERVO_WRITE_MS=0.74;      /* 2026-12-02 서보 1~12개 · delay 20/25 를 로봇에서 하나씩 재서 맞춤: 한 번 도는 시간 = 4ms 단위로 올림(delay + 서보 수×0.74). 예전 값(0.35 + 서보×0.65)은 delay 20·서보 11개, delay 25·서보 10개에서 4ms 짧았다 */ const TICK_MS=4, TOKEN_MS=2.1;      /* TOKEN_MS: 코드 칸(E)에서 단계 하나를 읽고 해석하는 시간 — 원본(컴파일된) 코드에는 없는 시간이라 시뮬 계산에는 넣지 않고, 로봇에 코드를 보낼 때 쉬기에서 미리 빼 준다(robot_ui slotCompile) — 4번 곡(432단계, 단계당 2.45ms)과 10번 곡(228단계, 1.75ms)의 평균 약 2.1ms (2026-12-01 실측) */
/* Work 한 번 도는 시간(ms) — 서보 1~12개를 로봇에서 재서 만든 표: 4ms 단위로 올린 값(delay 20 · 서보 6·11개 / delay 25 · 서보 10개는 두 값이 섞여 중간값). 다른 delay 는 식으로 계산. (2026-12-02)
   «반복 하나당 더 걸리는 시간» 은 곡마다 -0.1 ~ +0.5ms 로 달라서 넣지 않았다. 곡마다 남는 0.3% 안팎의 차이는 공연 탭 «🤖 로봇에 맞추기» 로 맞춘다. */
const ITER_EXTRA=0;
const ITER_TABLE={20:[0,24,24,24,24,24,26.3,28,28,28,28,30.3,32],25:[0,28,28,28,28,32,32,32,32,32,34.42,36,36]};
const iterMs=(delay,act)=>{ const tb=ITER_TABLE[delay]; if(tb) return tb[Math.max(1,Math.min(12,Math.round(act)))]+ITER_EXTRA; return TICK_MS*Math.ceil((delay+STEP_OVERHEAD_MS+act*SERVO_WRITE_MS)/TICK_MS-1e-9)+ITER_EXTRA; };
/* 코드 칸(E)에서 단계(글자 덩어리) 하나를 읽고 해석하는 시간(ms) — 위와 같은 계산으로 구한 값. 쉬기 2.35 · 반복끝 1.95 (구간 자료로 잰 값) · Work·복귀 2.1 (곡마다 달라 예전 값 유지) · 반복시작·delay·불빛 2.0 (재지 못해 가정) */
window.TOKEN_COST={W:2.1,H:2.1,P:2.35,E:1.95,L:2.0,D:2.0,C:2.0};
window.iterMs=iterMs; window.TOKEN_MS=TOKEN_MS; window.getTimeModel=()=>({a:STEP_OVERHEAD_MS,b:SERVO_WRITE_MS,tick:TICK_MS}); window.setTimeModel=function(){};
       /* 실제 로봇 한 스텝 = delay + 2.1ms(반복마다) + 움직이는 서보 수 × 0.6ms. 2·3·5·7번 유튜브 영상 속 로봇이 멈췄다 다시 움직이는 순간 4구간을 재서 최소제곱으로 맞춘 값(오차 ±0.3초 안), 6번으로 검증 (2026-11-22) */
function noBlockCmt(s){ return String(s||'').replace(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g,m=>m[1]==='/'?m:m.replace(/[^\n]/g,' ')); }      // 블록 주석(슬래시 별표 … 별표 슬래시)을 지운다 — 줄 번호가 그대로이게 줄바꿈은 남긴다 (공통검토 #91)
window.noBlockCmt=noBlockCmt;
const motionFor=/^for\s*\(\s*(?:(?:let|var|const)\s+)?(\w+)\s*=\s*(\d+)\s*;\s*(\w+)\s*(<=|<)\s*(\d+)\s*;\s*(\w+)\s*(?:\+\+|\+=\s*1)\s*\)\s*\{$/;
const motionReset=/^WorkLst\s*=\s*\[\s*(?:[+-]?\d+(?:\.\d+)?(?:\s*,\s*[+-]?\d+(?:\.\d+)?)*\s*,?\s*)?\]\s*;?$/;
const hasDuringCommands=code=>/\b(?:neo|matrix)\s*\.\s*(?:play(?:Pattern)?\b[^\n]*["']동안["']|done\b)/.test(code);
const motionInputs=[
  {input:'logo',type:'wait',label:'👆 로고를 누르면 이어서',code:()=> 'pauseUntil(() => input.logoIsPressed())'},
  {input:'sound',type:'wait',label:'👏 큰 소리가 나면 이어서',code:(thr=128)=> 'pauseUntil(() => input.soundLevel() > '+thr+')'},
  {input:'logo',type:'handler',label:'👆 로고를 누를 때마다',code:()=> 'input.onLogoEvent(TouchButtonEvent.Pressed, function () {'},
  {input:'sound',type:'handler',label:'👏 큰 소리가 날 때마다',code:(thr=128)=> 'input.setSoundThreshold(SoundThreshold.Loud, '+thr+')\ninput.onSound(DetectedSound.Loud, function () {'}
];
const inputSyntax=/^(?:pauseUntil\b|input\s*\.\s*(?:onLogoEvent|onSound|setSoundThreshold)\b)/;
const inputClose=/^}\s*\)\s*;?$/;
const inputLine=raw=>raw.replace(/\/\/.*$/,'').trim();
const hasInputCommands=code=>noBlockCmt(code).split('\n').some(raw=>inputSyntax.test(inputLine(raw)));
function readMotionInput(l){
  if(/^pauseUntil\s*\(\s*\(\s*\)\s*=>\s*input\s*\.\s*logoIsPressed\s*\(\s*\)\s*\)\s*;?$/.test(l))return {...motionInputs[0]};
  if(/^input\s*\.\s*onLogoEvent\s*\(\s*TouchButtonEvent\.Pressed\s*,\s*function\s*\(\s*\)\s*\{$/.test(l))return {...motionInputs[2]};
  if(/^input\s*\.\s*onSound\s*\(\s*DetectedSound\.Loud\s*,\s*function\s*\(\s*\)\s*\{$/.test(l))return {...motionInputs[3],thr:128};
  const wait=/^pauseUntil\s*\(\s*\(\s*\)\s*=>\s*input\s*\.\s*soundLevel\s*\(\s*\)\s*>\s*(.*?)\s*\)\s*;?$/.exec(l);
  const threshold=/^input\s*\.\s*setSoundThreshold\s*\(\s*SoundThreshold\.Loud\s*,\s*(.*?)\s*\)\s*;?$/.exec(l);
  if(wait||threshold){
    const value=(wait||threshold)[1], thr=/^\d+$/.test(value)&&+value<=255?+value:NaN;
    return {...motionInputs[wait?1:3],type:wait?'wait':'threshold',thr};
  }
  return null;
}
function splitMotionInputs(code){
  const raw=code.split('\n'), lines=noBlockCmt(code).split('\n').map(inputLine);
  const handlers=[], issues=[], seen=new Set(), syntax=new Set(), scopes=[[]], open=[];
  let startEnd=lines.length;
  const error=(i,msg)=>issues.push({ln:i+1,level:'error',msg});
  for(let i=0;i<lines.length;i++){
    const l=lines[i];
    if(!l)continue;
    const cmd=readMotionInput(l), scope=scopes.at(-1);
    if(inputSyntax.test(l))syntax.add(i);
    if(inputClose.test(l)&&open.length){
      syntax.add(i);
      const h=open.pop();
      if(scopes.length!==h.depth||scope.length!==h.during)error(i,'때마다 블록을 닫기 전에 안쪽 블록을 먼저 닫아요');
      h.end=i;
      continue;
    }
    if(cmd?.type==='threshold'){
      const next=readMotionInput(lines[i+1]||'');
      if(!Number.isFinite(cmd.thr))error(i,'소리 기준을 고쳐요 — 0~255 사이의 정수로 써요');
      if(next?.type!=='handler'||next.input!=='sound')error(i,'소리 기준 바로 아래에 큰 소리가 날 때마다 블록을 놓아요');
      continue;
    }
    if(cmd?.type==='handler'){
      const name=cmd.label.slice(3), prev=readMotionInput(lines[i-1]||'');
      const header=i-Number(cmd.input==='sound'&&prev?.type==='threshold');
      if(open.length||scopes.length!==1||scope.length)error(i,name+' 블록은 맨 끝에 놓아요');
      if(seen.has(cmd.input))error(i,name+'는 하나만 놓아요');
      seen.add(cmd.input);
      const h={input:cmd.input,thr:header===i?cmd.thr:prev.thr,ln:i,end:lines.length,depth:scopes.length,during:scope.length};
      if(!open.length&&scopes.length===1){startEnd=Math.min(startEnd,header);handlers.push(h);}
      open.push(h);
      continue;
    }
    if(startEnd<lines.length&&!open.length)error(i,'이 줄을 때마다 블록 위로 옮겨요');
    if(cmd?.type==='wait'){
      if(Number.isNaN(cmd.thr))error(i,'소리 기준을 고쳐요 — 0~255 사이의 정수로 써요');
      if(scopes.some(active=>active.length))error(i,'하는 동안 블록 안에서는 입력을 기다릴 수 없어요');
    }else if(inputSyntax.test(l))error(i,'입력 블록을 다시 넣어요 — «입력»에서 골라 넣어요');
    if(motionFor.test(l))scopes.push([]);
    else if(l==='}'&&scopes.length>1)scopes.pop();
    else {
      const done=NeoPalette.readDone(l);
      if(done){ const index=scope.lastIndexOf(done[1]); if(index>=0)scope.splice(index,1); }
      else if(NeoPalette.read(l)?.during)scope.push('neo');
      else if(StudioMatrix.read(l)?.during)scope.push('matrix');
    }
  }
  for(const h of open)error(h.ln,'때마다 블록 끝에 }) 를 붙여요');
  const section=(from,to)=>raw.map((line,i)=>i>=from&&i<to?line:'').join('\n');
  return {syntax,issues,start:section(0,startEnd),handlers:handlers.map(({input,thr,ln,end})=>({input,thr,ln,code:section(ln+1,end)}))};
}
function parseMotion(code,delay,moveScale=1){
  if(!hasInputCommands(code))return parseMotionBody(code,delay,moveScale);
  const input=splitMotionInputs(code);
  const steps=parseMotionBody(input.start,delay,moveScale);
  steps.handlers=input.handlers.map(({input,thr,ln,code})=>({input,thr,ln,steps:parseMotionBody(code,steps.endDelay,moveScale)}));
  steps.inputIssues=input.issues;
  return steps;
}
function parseMotionBody(code,delay,moveScale=1){
  // for (let i = 0; i < 3; i++) { ... } 는 안의 줄을 반복 횟수만큼 펼친다(중첩 가능). 각 단계에 원래 줄 번호 ln 을 붙인다.
  const root={n:1,items:[]}, stack=[root], MAXS=4000, MAX_TIMING_STEPS=200000; let cur=root;
  const add=o=>cur.items.push(o);
  const duringRows=new Map(), duringIssues=new Map(), trace=[];
  const hasDuringSyntax=hasDuringCommands(code);
  const issue=(ln,level,msg)=>duringIssues.set(ln+':'+level,{ln:ln+1,level,msg});
  const missing=({ln,track})=>issue(ln,'error','하는 동안 블록의 끝('+track+'.done)이 없어요');
  function closeDuringScope(scope){
    for(const opens of scope.during?.values()||[])opens.forEach(missing);
  }
  noBlockCmt(code).split(/\n/).forEach((raw,ln)=>{
    const l=raw.replace(/\/\/.*$/,'').trim(); if(!l)return;
    const input=readMotionInput(l);
    if(input?.type==='wait'&&!Number.isNaN(input.thr)){add({t:'wait',input:input.input,thr:input.thr,ms:0,ln});return;}
    let m=l.match(motionFor);
    if(m){
      const n=Math.max(0,Number(m[5])-Number(m[2])+(m[4]==='<='?1:0));
      cur={n,ln,items:[]}; stack.push(cur); return;
    }
    if(l==='}'){ if(stack.length>1)closeLoop(); return; }
    const light=NeoPalette.command(l);
    if(light){add({...light,ln});return;}
    const done=NeoPalette.readDone(l), neo=NeoPalette.read(l), display=neo?null:StudioMatrix.read(l);
    if(done||neo?.during||display?.during){
      const track=done?.[1]||(neo?'neo':'matrix');
      const indent=/^[ \t]*/.exec(raw)[0];
      cur.during??=new Map();
      duringRows.set(ln,[]);
      if(done){
        const opens=cur.during.get(track), open=opens?.at(-1);
        if(!open||open.indent!==indent)issue(ln,'error',track+'.done과 짝이 되는 동안 시작 줄이 없어요');
        else{
          opens.pop();
          if(!opens.length)cur.during.delete(track);
          if(!open.invalid){
            open.matched=true;
            add({t:'duringDone',track,ln,end:done[3]});
          }
        }
      }else{
        const invalid=stack.some(scope=>scope.during?.has(track));
        if(invalid)issue(ln,'error','같은 종류의 동안 블록을 안에 넣을 수 없어요');
        const open={t:'duringStart',track,indent,ln,display:neo||display,invalid};
        const opens=cur.during.get(track)||[];
        opens.push(open);
        cur.during.set(track,opens);
        if(!invalid)add(open);
      }
      return;
    }
    m=l.match(/^delay\s*=\s*(\d+)\s*;?$/); if(m){ if(+m[1])add({t:'delay',v:+m[1],ln}); return; }
    m=l.match(/^(?:await\s+)?Work\s*\(([^)]*)\)/);
    if(m){const a=m[1].split(',').map(x=>{ const q=x.trim(); return q===''?NaN:Number(q); }); if(a.length>=12&&a.slice(0,12).every(isFinite)){ const sp=Math.max(1,(a[12]!==undefined&&isFinite(a[12]))?a[12]:10);
      add({t:'work',d:a.slice(0,12),sp,ln}); } return;}
    m=l.match(/(?:basic\.)?pause\s*\(\s*(\d+(?:\.\d+)?|\.\d+)\s*\)/); if(m){add({t:'pause',ms:Number(m[1]),ln});return;}      // 1.2.3 같은 값은 숫자가 아니라 시간이 NaN 이 됐다 (공통검토 #92)
    m=l.match(/strip\.showColor\s*\(\s*neopixel\.rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)\s*\)/); if(m){add({t:'led',c:[+m[1],+m[2],+m[3]],ms:0,ln});return;}      // 네오픽셀 색
    if(neo){
      add({t:'neoanim',animation:neo,ms:0,ln});
      if(neo.wait)add({t:'pause',ms:NeoPalette.duration(neo),neoWait:true,ln});
      return;
    }
    if(display){
      add({...display,t:'matrix',ms:0,ln});
      if(display.wait)add({t:'pause',ms:StudioMatrix.duration(display),ln,displayWait:true});
      return;
    }
    m=l.match(/strip\.setBrightness\s*\(\s*(\d+)\s*\)/); if(m){add({t:'bright',v:+m[1],ms:0,ln});return;}
    if(/복귀\s*\(/.test(l))add({t:'home',ln});
    else if(motionReset.test(l))add({t:'reset',ms:0,ln});       // 실제 로봇 코드의 «WorkLst = [기본 각도]» : 서보 기준값을 처음 자세로 되돌린다
    else if(hasDuringSyntax)add({t:'source',ln});
  });
  function closeLoop(){
    const loop=stack.pop(); cur=stack[stack.length-1];
    closeDuringScope(loop);
    loop.items=loop.items.filter(o=>o.t!=='duringStart'||o.matched);
    if(!loop.n||!loop.items.length)return;
    // 설정만 있는 반복은 마지막 설정을 한 번 적용하면 된다.
    if(loop.items.every(o=>o.t==='delay'||o.t==='reset'||o.t==='source')){
      const lastDelay=loop.items.filter(o=>o.t==='delay').pop();
      if(lastDelay)add(lastDelay);
      const lastReset=loop.items.findLast(o=>o.t==='reset');
      if(lastReset)add(lastReset);
    }else add(loop);
  }
  while(stack.length>1)closeLoop();
  closeDuringScope(root);
  const out=[], frames=[{loop:root,index:0,round:0}];
  let D=new Array(12).fill(0), pend=false, lastLoop, previewCut;
  const limit=duringRows.size?MAX_TIMING_STEPS:MAXS;
  while(frames.length){
    const f=frames[frames.length-1];
    if(f.index===f.loop.items.length){
      if(++f.round<f.loop.n)f.index=0;
      else frames.pop();
      continue;
    }
    const o=f.loop.items[f.index++];
    if(o.items){ frames.push({loop:o,index:0,round:0}); continue; }
    if(o.t==='duringStart'&&!o.matched)continue;
    const row=duringRows.size&&o.ln!=null&&!o.neoWait&&!o.displayWait?{ln:o.ln}:null;
    if(row)trace.push(row);
    if(o.t==='source')continue;
    if(o.t==='delay'){delay=o.v; continue;}
    if(o.t==='reset'){pend=true; continue;}
    if(out.length===limit){out.cutLine=(f.loop.ln??lastLoop??o.ln)+1; break;}
    if(out.length===MAXS)previewCut=(f.loop.ln??lastLoop??o.ln)+1;
    lastLoop=f.loop.ln;
    const rep=frames.length>1?frames.slice(1).map(x=>[x.loop.ln,x.round+1,x.loop.n]):null;      // 반복 안이면 [반복 줄, 몇 번째, 모두 몇 번] — 실행 중 «2/3» 표시용
    const before=out.length;
    if(o.t==='work'){
      const ms=(Math.floor(o.sp)+1)*iterMs(delay,o.d.filter(v=>v!==0).length);
      const d=pend?o.d.map((v,k)=>v-D[k]):o.d;
      pend=false; D=D.map((v,k)=>v+d[k]); out.push({...o,d,ms,delay});
    }else if(o.t==='home'){
      D.fill(0); pend=false; out.push({...o,ms:5*iterMs(delay,12),delay});
    }else out.push(row?{...o,row}:{...o});
    if(rep&&out.length>before)out[out.length-1].rep=rep;
  }
  out.endDelay=delay;
  if(!duringRows.size)return out;
  const resolved=resolveDuring(out,moveScale,duringRows,issue), steps=resolved.slice(0,MAXS);
  steps.endDelay=delay;
  if(resolved.length>MAXS)steps.cutLine=previewCut??resolved[MAXS].ln+1;
  if(out.cutLine)issue(out.cutLine-1,'error','동작 단계 수를 줄여요 — 동안 블록의 시간을 계산할 수 없어요');
  steps.duringIssues=[...duringIssues.values()];
  steps.duringRows=duringRows;
  steps.sourceTrace=trace;
  return steps;
}
function motionStepMs(step,moveScale=1){
  if(step.t==='work'||step.t==='home')return Math.max(step.ms,30)*moveScale;
  return step.t==='pause'?step.ms:0;
}
function resolveDuring(steps,moveScale,duringRows,issue){
  const active=new Map(), result=[];
  for(const step of steps){
    const {track,ln,row}=step;
    if(step.t==='duringStart'){
      const marker={index:result.length,step,ms:0,baseMs:0,overridden:false};
      active.set(track,marker);
      result.push(null);
      continue;
    }
    if(step.t==='duringDone'){
      const open=active.get(track);
      if(!open)continue;
      active.delete(track);
      const {baseMs}=open, {display}=open.step;
      const rounded=Math.round(open.ms), ms=rounded>0&&Math.abs(open.ms-rounded)<1e-7?rounded:open.ms;
      let start=null, end=null;
      if(ms===0)issue(open.step.ln,'warn','안에 동작을 넣어 주세요');
      else if(baseMs-NeoPalette.duringMaxMs>1e-7)issue(open.step.ln,'error','동안 블록의 시간을 줄여요 — 10분을 넘을 수 없어요');
      else {
        if(track==='neo'){
          const {k,c,speed}=display;
          start={t:'neoanim',animation:{k,c,wait:false,ms,speed},ms:0,ln:open.step.ln};
          if(!open.overridden&&(step.end==='끄기'||k!=='rainbow'))end={t:'led',c:step.end==='끄기'?[0,0,0]:c,ms:0,ln};
        }else{
          const {during,...pattern}=display;
          start={...pattern,t:'matrix',loopMs:ms,ms:0,ln:open.step.ln};
          if(!open.overridden&&step.end==='끄기')end={t:'matrix',frames:[StudioMatrix.blank],duringEnd:true,ms:0,ln};
        }
      }
      result[open.index]=start;
      if(end)result.push(end);
      duringRows.get(open.step.ln).push(start);
      duringRows.get(ln).push(end);
      open.step.row.display=start;
      row.display=end;
      continue;
    }
    const displayTrack=step.t==='matrix'?'matrix':step.t==='led'||step.t==='neoanim'?'neo':null;
    if(active.has(displayTrack))active.get(displayTrack).overridden=true;
    const {row:sourceRow,...plain}=step;
    result.push(plain);
    const baseMs=motionStepMs(step), ms=motionStepMs(step,moveScale);
    for(const open of active.values()){
      open.baseMs+=baseMs;
      open.ms+=ms;
    }
  }
  return result.filter(Boolean);
}

const neoSolid=c=>Array(8).fill(c);
const neoState=()=>({individual:{},pixels:neoSolid([0,0,0]),b:NeoPalette.BRIGHT,paintBrightness:NeoPalette.BRIGHT,anim:null});

function neoAdvance(state,time){
  const anim=state.anim;
  if(!anim)return false;
  const {animation}=anim, elapsed=time-anim.start+1e-6;
  const done=elapsed>=NeoPalette.duration(animation);
  const index=NeoPalette.frameIndex(animation,elapsed);
  if(done)state.anim=null;
  if(index===anim.index)return false;
  anim.index=index;
  state.pixels=NeoPalette.frame(animation,elapsed);
  state.paintBrightness=state.b;
  return true;
}
function neoApply(state,step,time){
  if(step.mask)return;
  if(step.target){
    const prev=state.individual[step.target]||state;
    const bar={...prev,individual:{},anim:null};
    neoApply(bar,{...step,target:0},time);
    if(step.t==='led')state.anim=null;
    state.individual={...state.individual,[step.target]:bar};
    return;
  }
  if(step.t==='neoanim')state.individual={};
  else if(Object.keys(state.individual).length){
    state.individual=Object.fromEntries(Object.entries(state.individual).map(([key,bar])=>{
      const copy={...bar};neoApply(copy,step,time);return [key,copy];
    }));
  }
  if(step.t==='neoanim'){
    state.anim={animation:step.animation,start:time,index:-1};
    neoAdvance(state,time);
  }else if(step.t==='led'){
    state.anim=null;
    state.pixels=neoSolid(step.c);
    state.paintBrightness=state.b;
  }else if(step.t==='bright'){
    state.b=Math.max(0,Math.min(255,step.v));
    if(!state.anim)state.paintBrightness=state.b;
  }
}

function displayEvent(step){ return step.t==='led'||step.t==='bright'||step.t==='matrix'||step.t==='neoanim'; }

function ledEvents(steps){   // 물리 없이(각도만) 재생·GIF 할 때: 코드의 시각별 색 목록
  const ev=[]; let t=0; steps.forEach(s=>{ if(displayEvent(s)){ ev.push({t,s}); return; } t+=(s.t==='pause'?s.ms:Math.max(s.ms,30))/1000; }); return ev;
}

const studioViewDirections={
  iso:[-.85,-.45,.45], top:[-.001,0,1], front:[-1,0,.08], side:[0,-1,.08]
};

  const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const paint=line=>{ const i=line.indexOf('//'), code=i>=0?line.slice(0,i):line, com=i>=0?line.slice(i):'';
    const c=esc(code).replace(/\b(Work)(\s*\()/g,'<b class="hW">$1</b>$2').replace(/(basic\.pause|\bpause)(\s*\()/g,'<b class="hP">$1</b>$2').replace(/(복귀)(\s*\()/g,'<b class="hH">$1</b>$2')
      .replace(/\b(for|let|while|if|else)\b/g,'<b class="hK">$1</b>').replace(/\b((?:strip|neopixel|neo)\.\w+)/g,'<span class="hN">$1</span>');
    return c+(com?'<span class="hC">'+esc(com)+'</span>':''); };

  const number = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
  const lines = source => source.match(/[^\n]*\n|[^\n]+$/g) || [];
  const trail = '[ \\t]*;?[ \\t]*(?://[^\\n]*)?(?:\\n|$)';
  const call = (start, end = '') => new RegExp('^([ \\t]*' + start + '[ \\t]*)([^()\\n]*?)(' + end + trail + ')$');
  const syntax = {
    work: call('(?:await[ \\t]+)?Work[ \\t]*\\(', '\\)'),
    pause: call('(?:await[ \\t]+)?(?:basic\\.)?pause[ \\t]*\\(', '\\)'),
    light: call('strip\\.showColor[ \\t]*\\([ \\t]*neopixel\\.rgb[ \\t]*\\(', '\\)[ \\t]*\\)'),
    bright: call('strip\\.setBrightness[ \\t]*\\(', '\\)'),
  };
  const loopSyntax = /^([ \t]*for\s*\(\s*(?:(?:let|var|const)\s+)?(\w+)\s*=\s*(\d+)\s*;\s*\2\s*(<=|<)\s*)(\d+)(\s*;\s*\2\s*(?:\+\+|\+=\s*1)\s*\)\s*\{[ \t]*(?:\/\/[^\n]*)?(?:\n|$))$/;
  const endLoop = /^[ \t]*}[ \t]*(?:\/\/[^\n]*)?(?:\n|$)$/;
  const home = /^[ \t]*(?:await[ \t]+)?복귀\s*\(\s*\)[ \t]*;?[ \t]*(?:\/\/[^\n]*)?(?:\n|$)$/;
  const stripInitializer = /^\s*(?:(?:let|const|var)\s+)?strip\s*=\s*neopixel\.create\s*\([^()\n]+\)\s*;?\s*(?:\/\/[^\n]*)?$/;
  const isLightSetup = node => node.kind === 'text' && stripInitializer.test(node.raw.trim());
  const kinds = { matrix:'표정·LED', neoanim:'불빛', work: '동작', pause: '쉬기', light: '불빛', bright: '밝기', home: '기본 자세 담기', repeat: '반복' };
  const emptyRepeat = 'for (let i = 0; i < 1; i++) {\n}';
  function readCall(line, input) {
    const command=line.replace(/\/\/.*$/m,'').trim();
    if(input?.type==='wait'&&!Number.isNaN(input.thr))return {kind:'inputWait',raw:line,input};
    const done=NeoPalette.readDone(command);
    if(done)return {kind:"duringDone",raw:line,track:done[1],end:done[3]};
    const matrix=StudioMatrix.read(command);
    if(matrix)return {kind:'matrix',raw:line,matrix};
    const neoanim=NeoPalette.read(command);
    if(neoanim)return {kind:'neoanim',raw:line,neoanim};
    const light=NeoPalette.command(command);
    if(light){
      if(light.mask || /^neo\.off/.test(command))return {kind:'text',raw:line};
      const m=line.match(/^(\s*neo\.\w+\s*\()([^)]*)(\)[\s\S]*)$/);
      if(m){
        const args=m[2].split(','),tail=light.target?','+args.pop():'';
        return {kind:light.t==='led'?'light':'bright',raw:line,args,prefix:m[1],suffix:tail+m[3],pin:light.target?NeoPalette.pins[Math.log2(light.target)]:0};
      }
    }
    for (const [kind, pattern] of Object.entries(syntax)) {
      const match = line.match(pattern);
      if (!match) continue;
      const args = match[2].split(',');
      if (!args.every(arg => number.test(arg.trim()) && Number.isFinite(Number(arg)))) continue;
      const argsOK = kind === 'work' ? args.length === 12 || args.length === 13
        : kind === 'pause' ? args.length === 1 && /^[0-9.]+$/.test(args[0].trim())
        : kind === 'bright' ? args.length === 1 && /^\d+$/.test(args[0].trim()) && Number(args[0]) <= 255
        : args.length === 3 && args.every(arg => /^\d+$/.test(arg.trim()) && Number(arg) <= 255);
      if (argsOK) return { kind, raw: line, args, prefix: match[1], suffix: match[3] };
    }
    return home.test(line) ? { kind: 'home', raw: line } : null;
  }
  function decode(source) {
    const sourceLines = lines(source), masked = lines(noBlockCmt(source));
    const stack = [{ children: [] }];
    let opaqueDepth = 0;
    for (const [i, line] of sourceLines.entries()) {
      const parent = stack.at(-1);
      // Keep comments, unsupported syntax and unfinished constructs as exact source.
      if (line !== masked[i]) {
        parent.children.push({ kind: 'text', raw: line });
        continue;
      }
      const loop = line.match(loopSyntax);
      const command = inputLine(line.trimEnd());
      const parsedInput = readMotionInput(command);
      const previous = parent.children.at(-1);
      const threshold = parsedInput?.type==='handler' && parsedInput.input==='sound' &&
        previous?.kind==='text' && previous.raw===sourceLines[i-1] &&
        readMotionInput(inputLine(previous.raw.trimEnd()));
      const handler = parsedInput?.type==='handler' &&
        !(threshold?.type==='threshold' && Number.isNaN(threshold.thr));
      const uncommented = line.replace(/(["'`])(?:\\.|(?!\1).)*\1|\/\/[^\n]*/g, '');
      const opens = (uncommented.match(/\{/g) || []).length, closes = (uncommented.match(/\}/g) || []).length;
      if (opaqueDepth > 0 || (opens > closes && ((!loop && !handler) || stack.length > 24))) {
        opaqueDepth = Math.max(0, opaqueDepth + opens - closes);
        parent.children.push({ kind: 'text', raw: line });
      } else if (loop && stack.length <= 24) {
        const node = { kind: 'repeat', raw: line, loop, start: Number(loop[3]), end: Number(loop[5]), children: [] };
        stack.push(node);
      } else if (handler && stack.length <= 24) {
        const hasThreshold=threshold?.type==='threshold';
        const raw=(hasThreshold?parent.children.pop().raw:'')+line;
        const input=hasThreshold?{...parsedInput,thr:threshold.thr}:parsedInput;
        stack.push({kind:'inputHandler',raw,input,children:[]});
      } else if (stack.length > 1 && (parent.kind==='inputHandler' ? inputClose.test(command) : endLoop.test(line))) {
        parent.close = line;
        stack.pop();
        stack.at(-1).children.push(parent);
      } else {
        parent.children.push(readCall(line, parsedInput) || { kind: 'text', raw: line });
      }
    }
    while (stack.length > 1) {
      const unclosed = stack.pop();
      stack.at(-1).children.push({ kind: 'text', raw: unclosed.raw + encode(unclosed.children) });
    }
    function group(nodes) {
      const root = [], parents = [root];
      for (const node of nodes) {
        const open = node.kind === 'text' && node.raw.match(/^[ \t]*\/\/ ▼ ([^\r\n]+)(?:\r?\n|$)$/);
        const close = node.kind === 'text' && /^[ \t]*\/\/ ▲[ \t]*(?:\r?\n|$)$/.test(node.raw);
        if (open) {
          const packet = {kind:'bundle', name:open[1], raw:node.raw, close:'', children:[]};
          parents.at(-1).push(packet);
          parents.push(packet.children);
        } else if (close && parents.length > 1) {
          parents.pop();
          parents.at(-1).at(-1).close = node.raw;
        } else {
          if (node.children) node.children = group(node.children);
          const list = parents.at(-1), previous = list.at(-1);
          const metadata = node.kind === 'text' && /^[ \t]*\/\/ @clip-speed (.+?)[ \t]*(?:\n|$)$/.exec(node.raw);
          const bundle = parents.length > 1 && parents.at(-2).at(-1);
          if(metadata && bundle && !list.length){
            try{
              const [speed,base] = JSON.parse(metadata[1]);
              if(typeof base==='string' && Number.isFinite(speed) && speed>=.25 && speed<=3){
                bundle.speed={value:speed,base};
                bundle.raw+=node.raw;
                continue;
              }
            }catch(_){}
          }

          if (node.kind === 'text' && previous?.kind === 'text' && !isLightSetup(node) && !isLightSetup(previous)) previous.raw += node.raw;
          else list.push(node);
        }
      }
      // Older card exports have a heading without an end marker. Treat each such
      // heading as a new card so consecutive older exports stay independently editable.
      function closeLegacy(list) {
        for (let i = 0; i < list.length; i++) {
          const packet = list[i];
          if (packet.kind !== 'bundle' || packet.close) continue;
          const firstNext = packet.children.findIndex(child => child.kind === 'bundle');
          if (firstNext >= 0) {
            const next = packet.children.splice(firstNext);
            list.splice(i + 1, 0, ...next);
          }
        }
      }
      closeLegacy(root);
      return root;
    }
    function groupDuring(children){
      const root={children:[]}, scopes=[root];
      for(const node of children){
        if(node.children)node.children=groupDuring(node.children);
        const parent=scopes.at(-1);
        if(node.neoanim?.during||node.matrix?.during){
          scopes.push({...node,kind:'during',track:node.neoanim?'neo':'matrix',children:[]});
        }else if(node.kind==='duringDone'&&parent.track===node.track&&margin(parent.raw)===margin(node.raw)){
          parent.end=node.end;
          parent.close=node.raw;
          scopes.pop();
          scopes.at(-1).children.push(parent);
        }else parent.children.push(node.kind==="duringDone"?{kind:"text",raw:node.raw}:node);
      }
      while(scopes.length>1){
        const unclosed=scopes.pop();
        scopes.at(-1).children.push({kind:'text',raw:unclosed.raw},...unclosed.children);
      }
      return root.children;
    }
    const result = groupDuring(group(stack[0].children));
    // 이전 안내가 저장한 예시만 묶는다. 학생이 수정한 줄과 원문은 보존한다.
    const oldHint = '// 예시: 앉았다 서기 — 숫자 하나를 바꿔서 다시 실행해 봐요';
    if (result[0]?.raw.trim() === oldHint && typeof MACROS !== 'undefined') {
      const original = MACROS['앉았다 서기']?.trim();
      const count = original?.split('\n').length;
      if (count && result.slice(1, count + 1).map(n => n.raw).join('').trim() === original) {
        const [hint,...children] = result.splice(0, count + 1);
        result.unshift({kind:'bundle', name:'앉았다 서기', raw:hint.raw, children, close:''});
      }
    }
    return result;
  }
  function encode(nodes, onSpan, startLine = 0) {
    let out = '', line = startLine;
    function append(source) {
      out += source;
      if (onSpan) line += (source.match(/\n/g) || []).length;
    }
    for (const node of nodes) {
      if (out && !out.endsWith('\n')) append('\n');
      const first = line;
      append(node.raw);
      if (node.children) {
        const inner = encode(node.children, onSpan, line);
        append(inner + (inner && node.close && !inner.endsWith('\n') ? '\n' : '') + node.close);
      }
      if (onSpan) onSpan(node, first, line - Number(out.endsWith('\n')));
    }
    return out;
  }

  const repeatCount = node => Math.max(0, node.end - node.start + (node.loop[4] === '<=' ? 1 : 0));
  const repeatOf = node => node.kind === 'repeat' ? node :
    node.kind === 'bundle' && node.children.length === 1 && node.children[0].kind === 'repeat' ? node.children[0] : null;
  const duringOf = node => node.kind === "during" ? node :
    node.kind === "bundle" && node.children.length === 1 && node.children[0].kind === "during" ? node.children[0] : null;
  const handlerOf = node => node.kind==='inputHandler' ? node :
    node.kind==='bundle' && node.children.length===1 ? handlerOf(node.children[0]) : null;
  const groupOf = node => repeatOf(node)||duringOf(node)||handlerOf(node);
  const inputOf = node => handlerOf(node)?.input ||
    (node.kind==='bundle' && node.children.length===1 ? node.children[0].input : node.input);
  const margin = line => /^[ \t]*/.exec(line)[0];
  const neoAnimName = ({k}) => '✨ '+NeoPalette.animations[k].label;
  const neoAnimDetail = ({ms,speed,wait}) => [
    ms ? ms/1000+'초' : '',
    speed!==1 ? speed+'배' : '',
    wait ? '끝까지 대기' : '동작과 함께',
  ].filter(Boolean).join(' · ');
  const duringName = node => (node.neoanim?neoAnimName(node.neoanim):'🙂 '+node.matrix.label)+' 하는 동안';
  const blockName = node => {
    const during=duringOf(node);
    return inputOf(node)?.label || (during?duringName(during):node.name || (node.kind === 'neoanim' ? neoAnimName(node.neoanim) : node.kind === 'repeat' ? '반복 묶음' : kinds[node.kind]) || '텍스트');
  };

  const hexColor = node => '#' + node.args.map(value => Number(value).toString(16).padStart(2, '0')).join('').toUpperCase();

  const motionCategories = {
    이동: ['앞으로 걷기', '뒤로 걷기', '왼쪽 돌기', '오른쪽 돌기', '앞으로 기어가기', '왼쪽으로 이동', '오른쪽으로 이동', '옆으로 비켜가기'],
    자세: ['앉았다 서기', '앉아 벌리기', '기본 자세로 돌아가기'],
    표현: ['손인사 1', '손인사 2'],
    묘기: ['서서 벌리기', '일어나 만세'],
    안무: [],
    미션: ['장애물 넘어가기', '장애물 연속 넘기', '높은 곳 잔해물 치우기', '창작 예시']
  };

  const categoryColors={이동:'#79b7ff', 자세:'#69e2d0', 표현:'#ffa8d9', 묘기:'#ffd174', 안무:'#b9a8ff', '춤 예제':'#b9a8ff', 미션:'#e2e984',
    불빛:'#ff967e', 쉬기:'#c1cadb', 반복:'#87e889', '표정·LED':'#f5a3ff', 입력:'#7fdac7', '내 블록':'#83d6ff', '동작 사전':'#ddbd9a'};
globalThis.StudioMotion={SIM,D_REF,JAXES,simAngle,iterMs,parseMotion,motionStepMs,displayEvent,neoState,neoAdvance,neoApply,studioViewDirections,paint,decode,encode,blockName,neoAnimDetail,repeatCount,repeatOf,duringOf,handlerOf,inputOf,isLightSetup,hexColor,motionCategories,categoryColors,noBlockCmt,motionInputs,inputLine,inputClose,readMotionInput,hasInputCommands,splitMotionInputs,motionReset,motionFor};
})({});
