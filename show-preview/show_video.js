/* 공연 탭 전용. 영상 시각은 초 단위, 시간표에는 선택 범위 안의 상대 시각만 전달한다. */
window.showVideo = function ({loadApi, apply, update, play, seek, stop}) {
  const $ = id => document.getElementById(id);
  const dialog = $('ytRange'), msg = $('ytNotice'), note = $('ytStatus');
  const fmt = t => Math.floor(Math.round(t*100)/6000) + ':' + (Math.round(t*100)%6000/100).toFixed(2).padStart(5,'0');
  function seconds(v) {
    const m = /^(?:(\d+):([0-5]?\d(?:\.\d+)?)|(\d+(?:\.\d+)?))$/.exec(v.trim());
    return m ? (+m[1]||0)*60 + Number(m[2]||m[3]) : NaN;
  }
  function videoId(value) {
    try {
      const u = new URL(value.trim()), parts = u.pathname.split('/');
      if (!['https:','http:'].includes(u.protocol)) return '';
      let id = '';
      if (u.hostname==='youtu.be') id=parts[1];
      else if (/^(?:(?:www|m|music)\.)?youtube\.com$/.test(u.hostname))
        id = parts[1]==='watch' ? u.searchParams.get('v') : ['shorts','embed','live'].includes(parts[1]) ? parts[2] : '';
      return /^[\w-]{11}$/.test(id||'') ? id : '';
    } catch { return ''; }
  }
  function valid(v) {
    return v && typeof v.id==='string' && /^[\w-]{11}$/.test(v.id) &&
      Number.isFinite(v.start) && Number.isFinite(v.end) && v.start>=0 &&
      v.end-v.start>=1 && v.end-v.start<=180.00001;
  }
  const mount = (root,id,events) => {
    const slot=document.createElement('div');
    root.replaceChildren(slot);
    return new YT.Player(slot,{host:'https://www.youtube-nocookie.com', width:'100%',height:'100%',videoId:id,
      playerVars:{playsinline:1,origin:location.origin},events});
  };
  const unavailable = '이 영상을 열 수 없어요. 인터넷 연결과 다른 사이트에서 재생 가능한 영상인지 확인해 주세요.';
  function errorText(code){
    const reasons={2:'영상 주소를 다시 확인해 주세요.',5:'이 브라우저에서 영상을 재생할 수 없어요.',100:'영상을 찾을 수 없거나 비공개 영상이에요.',101:'영상 소유자가 다른 사이트에서의 재생을 허용하지 않았어요.',150:'영상 소유자가 다른 사이트에서의 재생을 허용하지 않았어요.',153:'유튜브가 접속한 사이트를 확인하지 못했어요. Chrome에서 공개 주소로 다시 열어 주세요.'};
    return (reasons[code]||unavailable)+' (YouTube '+code+')';
  }
  let previewStart=null;
  let demo, token=0, preview=false, draftId='', ready=false;
  function range() {
    const v={id:draftId,start:seconds($('ytIn').value),end:seconds($('ytOut').value)};
    return ready && valid(v) && v.end<=demo.getDuration()+.01 ? v : null;
  }
  function feedback() {
    const v=range();
    msg.textContent=v ? '선택한 길이 '+fmt(v.end-v.start) : '시작과 끝을 분:초로 입력해요. 1초부터 3분까지 고를 수 있어요.';
    $('ytApply').disabled=$('ytListen').disabled=!v;
  }
  let autoOpen;
  function closeDemo(){
    clearTimeout(autoOpen);
    token++; preview=ready=false; demo?.destroy(); demo=null; draftId='';
    $('ytApply').disabled=$('ytListen').disabled=true;
  }
  async function openVideo(v){
    closeDemo();
    const key=token, id=videoId($('ytUrl').value);
    if(!id){msg.textContent='유튜브 영상 주소를 확인해 주세요.';return;}
    msg.textContent='영상을 준비하고 있어요…';
    try{
      await loadApi();
      if(key!==token)return;
      demo=mount($('ytPreview'),id,{
        onError:({data})=>{if(key===token){closeDemo();msg.textContent=errorText(data);}},
        onReady:()=>{
          if(key!==token)return;
          draftId=id; ready=true;
          $('ytIn').value=fmt(v?.start||0);
          $('ytOut').value=demo.getDuration() ? fmt(v?.end||Math.min(180,demo.getDuration())) : '';
          feedback();
        },
        onStateChange:()=>{if(key===token && ready && !$('ytOut').value && demo.getDuration()) {
          $('ytOut').value=fmt(Math.min(180,demo.getDuration()));feedback();
        }}
      });
    }catch{if(key===token)msg.textContent=unavailable;}
  }
  $('ytChoose').onclick=()=>{
    stop(); dialog.showModal(); msg.textContent='유튜브에서 곡을 찾아 주소를 복사한 뒤, 위 칸에 붙여 넣으세요.';
    if(active){$('ytUrl').value='https://youtu.be/'+active.id;openVideo(active);}
    else if(videoId($('ytUrl').value))openVideo();
  };
  dialog.onclose=closeDemo;
  $('ytUrl').oninput=()=>{
    closeDemo();
    const value=$('ytUrl').value.trim();
    if(!videoId(value)){
      msg.textContent=value?'유튜브 영상 주소를 끝까지 입력해 주세요.':'유튜브에서 곡을 찾아 주소를 복사한 뒤, 위 칸에 붙여 넣으세요.';
      return;
    }
    msg.textContent='영상을 준비하고 있어요…';
    autoOpen=setTimeout(()=>{if(dialog.open)openVideo()},320);
  };
  $('ytOpen').onclick=()=>openVideo();
  for(const k of ['In','Out']){
    $('yt'+k).oninput=()=>{preview=false;feedback();};
    $('ytMark'+k).onclick=()=>{if(ready){preview=false;$('yt'+k).value=fmt(demo.getCurrentTime());feedback();}};
  }
  // 미세 조정 — 시작·끝을 정한 간격만큼 앞뒤로 밀고, 영상이 열려 있으면 그 자리로 가서 멈춘다 (프리미어처럼 한 칸씩 확인)
  const stepSize=()=>Number($('ytStep')?.value)||0.1;
  function nudge(k,dir){
    const cur=seconds($('yt'+k).value);
    const base=Number.isFinite(cur)?cur:(ready?demo.getCurrentTime():0);
    let t=Math.max(0,Math.round((base+dir*stepSize())*100)/100);
    const dur=ready&&demo.getDuration?demo.getDuration():0; if(dur>0)t=Math.min(t,dur);
    $('yt'+k).value=fmt(t); preview=false; feedback();
    if(ready){try{demo.seekTo(t,true);demo.pauseVideo();}catch(_){}}
  }
  document.querySelectorAll('#ytRange [data-yt]').forEach(b=>{b.onclick=()=>nudge(b.dataset.yt,+b.dataset.d);});
  for(const k of ['In','Out'])$('yt'+k).addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();nudge(k,e.key==='ArrowUp'?1:-1);}});
  /* 자판: 스페이스 멈춤·재생, ← → 영상을 한 칸씩. 단추를 누른 뒤에도 스페이스는 늘 멈춤·재생이다 */
  const typing=el=>/^(INPUT|TEXTAREA)$/.test(el?.tagName)&&el.type!=='checkbox';
  function toggle(){if(demo.getPlayerState()===1)demo.pauseVideo();else demo.playVideo();}
  function shift(dir){preview=false;demo.pauseVideo();demo.seekTo(Math.max(0,Math.min(demo.getDuration()||1e9,Math.round((demo.getCurrentTime()+dir*stepSize())*100)/100)),true);}
  dialog.tabIndex=-1;dialog.style.outline='none';
  dialog.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.target===$('ytUrl'))return;
    if(e.key===' '){e.preventDefault();e.stopPropagation();if(ready&&!e.repeat)toggle();}
    else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&ready&&!typing(e.target)&&e.target!==$('ytStep')){e.preventDefault();e.stopPropagation();shift(e.key==='ArrowRight'?1:-1);}
  });
  dialog.addEventListener('keyup',e=>{if(e.key===' '&&e.target!==$('ytUrl'))e.preventDefault();});      // 단추 위에서 스페이스를 떼면 그 단추가 눌린다
  $('ytStep').addEventListener('change',()=>dialog.focus());
  dialog.addEventListener('pointermove',()=>{if(document.activeElement?.tagName==='IFRAME')dialog.focus();});      // 영상을 누른 뒤에도 자판이 듣게
  setInterval(()=>{if(dialog.open)$('ytNow').textContent=ready?'지금 '+fmt(demo.getCurrentTime()||0):'';},100);
  $('ytListen').onclick=()=>{const v=range();if(v){preview=true;previewStart=v.start;demo.seekTo(v.start,true);demo.playVideo();}};
  $('ytApply').onclick=()=>{
    const v=range(); if(!v)return;
    v.title=demo.getVideoData?.().title||v.id;
    if(apply(v))dialog.close();
  };
  let seekAt=0;
  let active=null, player=null, generation=0, loaded=false, position=0, running=false, pending=null;
  // USB 공연은 요청 시각이 아닌 플레이어의 실제 진행을 보고 한 번만 출발한다.
  let concert=null,holdPlayback=false;
  function cancelConcert(reason){
    const c=concert;if(!c)return;
    concert=null;holdPlayback=true;
    c.cancel(reason);
    note.textContent=reason+' · 다시 하려면 ⏮ 다음 ▶ 재생을 눌러요.';
  }
  // 출발 전에 영상 위치가 어긋나면 취소하지 않고 앞으로 되돌려 다시 잰다 (세 번까지)
  function concertAgain(reason){
    const c=concert;
    if(c.sent || c.again>=3)return cancelConcert(reason);
    c.again++;c.prev=null;c.last=undefined;c.seen=false;c.progress=c.samples=0;
    player.seekTo(c.origin,true);
    note.textContent='영상 위치를 다시 맞춰요.';
  }
  function concertTick(state,t){
    const c=concert, now=performance.now();
    if(!c.ready() || document.hidden)return cancelConcert('공연 준비가 바뀌어 중단했어요');
    if(!c.sent && now-c.created>120000)return cancelConcert('영상 준비가 길어져 출발을 취소했어요');
    const id=player.getVideoData?.()?.video_id;
    if(state!==1 || !Number.isFinite(t) || (id && id!==active.id)){
      // seekTo can briefly report the previous pause before playback starts.
      if(c.sent || (state===2 && (c.seen || now-c.created>1000)))return cancelConcert('영상 재생이 멈췄어요');
      c.prev=null;c.progress=c.samples=0;
      note.textContent='영상 시작을 기다려요. 광고가 나오면 끝날 때까지 기다려 주세요.';
      return;
    }
    if(media.playbackRate!==1)return cancelConcert('실제 공연은 1배로 재생해요');
    if(c.prev===null){
      if(Math.abs(t-(c.last??c.origin))>.6){
        if(!c.seen && now-c.created<120000){note.textContent='선택한 영상 위치를 기다려요.';return;}
        return concertAgain('영상 시작 위치를 확인해 주세요');
      }
      c.last=c.prev=t;c.at=now;c.seen=true;return;
    }
    const dt=t-c.prev, wall=(now-c.at)/1000;
    if(dt<-.02 || dt>wall+.25 || dt>0 && wall-dt>.4){
      // 유튜브는 위치를 옮긴 직후 제 시각을 조금 고친다. 출발 전이면 다시 재고, 바로 재생은 0.6초까지 스스로 따라잡는다.
      if(!c.sent && Math.abs(dt)<=.6){c.last=t;c.prev=null;c.progress=c.samples=0;return;}
      if(!(c.sent && c.live && Math.abs(dt-wall)<=.6))return concertAgain('영상 위치가 바뀌었어요');
      c.last=c.prev=t;c.at=now;return;
    }
    if(dt<=0){
      if(wall>.45 && c.sent)cancelConcert('영상 진행이 멈췄어요');
      if(wall>.45 && !c.sent){c.prev=null;c.progress=c.samples=0;note.textContent='영상 재생을 기다려요.';}
      return;
    }
    c.last=c.prev=t;c.at=now;c.progress+=dt;c.samples++;
    if(t>=active.end){finish();return;}
    if(!c.sent){
      note.textContent='USB 공연 준비 · '+Math.max(0,active.start-t).toFixed(1)+'초';
      if(c.samples>=2 && c.progress>=.09 && t>=c.fire){
        if(t>Math.max(c.fire,c.origin+.15)+(c.live?1.2:.45))return concertAgain('출발 시점을 지났어요');
        c.sent=true;
        note.textContent='USB 로봇과 함께 공연 중';
        c.launch().catch(()=>{if(concert===c)cancelConcert('로봇 출발을 확인하지 못했어요');});
      }
    }
    position=Math.max(0,t-active.start);
    update();
  }
  const media={
    get beatTime(){return player.getCurrentTime()-active.start;},
    get concert(){return !!concert;},
    get duration(){return active.end-active.start;},
    get paused(){return !running;},
    get ended(){return position>=this.duration;},
    get src(){return active.id;},
    getAttribute(k){return k==='src'?this.src:null;},
    get seeking(){return pending!==null;},
    get currentTime(){return position;},
    set currentTime(t){
      position=Math.max(0,Math.min(this.duration,t));
      pending=active.start+position;seekAt=performance.now();
      if(loaded && (running || player.getPlayerState()!==-1 && player.getPlayerState()!==5))player.seekTo(pending,true);
    },
    get playbackRate(){return loaded?player.getPlaybackRate():1;},
    set playbackRate(r){if(loaded)player.setPlaybackRate(r);},
    rates(){return loaded?player.getAvailablePlaybackRates():[];},
    pause(){if(concert){holdPlayback=true;note.textContent='USB 공연을 멈췄어요. 다시 하려면 ⏮ 다음 ▶ 재생을 눌러요.';}concert=null;running=false;if(loaded)player.pauseVideo();},
    async play(plan){
      if(!loaded){note.textContent='영상이 준비되면 다시 재생해 주세요.';throw Error('waiting');}
      $('shSecMusic').open=true;
      holdPlayback=false;running=true;
      if(plan){
        const origin=Math.max(0,active.start-2);
        concert={...plan,origin,fire:active.start+plan.offset,prev:null,created:performance.now(),sent:false,again:0,progress:0,samples:0};
        position=0;pending=null;
        player.seekTo(origin,true);
      }else if(this.ended)this.currentTime=0;
      else this.currentTime=position;
      player.playVideo();note.textContent='영상 시작을 기다리고 있어요.';
    }
  };
  function reset(){
    holdPlayback=false;concert=null;generation++; running=loaded=false; pending=null; position=0; active=null;
    player?.destroy();player=null;
    $('ytLive').hidden=true;$('edAudio').hidden=false;
    $('ytChoose').textContent='▶ YouTube 불러오기';
  }
  async function connect(v){
    reset();active=v;
    const key=generation;
    $('ytLive').hidden=false;$('edAudio').hidden=true;$('shSecMusic').open=true;
    $('ytChoose').textContent='▶ YouTube 구간 변경';
    note.textContent='영상 준비 중…';
    try{
      await loadApi();if(key!==generation)return;
      player=mount($('ytPlayer'),v.id,{
        onReady:()=>{
          if(key!==generation)return;
          loaded=true;note.textContent=fmt(v.start)+' ~ '+fmt(v.end)+' · 아래 재생을 눌러요.';
        },
        onError:({data})=>{if(key===generation){cancelConcert('영상을 열 수 없어요');loaded=running=false;update();note.textContent=errorText(data);}},
        onAutoplayBlocked:()=>{if(key===generation){cancelConcert('영상 재생이 차단됐어요');running=false;update();note.textContent='영상 안의 ▶를 눌러 주세요.';}},
        onStateChange:({data})=>{
          if(key!==generation||!loaded)return;
          if(concert){
            if(data===0 && concert.sent){finish();return;}
            if((data===2 && (concert.seen||performance.now()-concert.created>1000)) || (data!==1 && concert.sent)){cancelConcert('영상이 멈추거나 다시 로딩 중이에요');return;}
            if(data!==1){concert.prev=null;concert.progress=concert.samples=0;}
            return;
          }
          if(data===1){
            if(holdPlayback){player.pauseVideo();return;}
            if(!running){if(pending===null)position=Math.max(0,player.getCurrentTime()-v.start);if(document.body.dataset.mode!=='show'||play()===false)player.pauseVideo();return;}      // 코드에 고칠 곳이 있어 시작하지 않으면 영상도 멈춘다
            note.textContent='공연 구간 '+fmt(v.start)+' ~ '+fmt(v.end);
          }else if(data===3)note.textContent='영상을 기다리고 있어요…';
          else if(data===2 && running && player.getPlayerState()===2){running=false;update();}
          else if(data===0 && running)finish();
        }
      });
    }catch{if(key===generation)note.textContent=unavailable;}
  }
  function finish(){
    if(concert){position=media.duration;cancelConcert('공연이 끝났어요');return;}
    position=media.duration;pending=null;running=false;update(true);
    if(!running&&loaded)player.pauseVideo();
  }
  setInterval(()=>{
    if(preview&&ready){
      const v=range();
      if(previewStart!==null && Math.abs(demo.getCurrentTime()-previewStart)<.6)previewStart=null;
      if(v && previewStart===null && demo.getCurrentTime()>=v.end){
        if($('ytLoop').checked){previewStart=v.start;demo.seekTo(v.start,true);demo.playVideo();}
        else{preview=false;demo.pauseVideo();}
      }
    }
    if(!loaded)return;
    const state=player.getPlayerState(), t=player.getCurrentTime();
    if(concert){concertTick(state,t);return;}
    if(!Number.isFinite(t)||![1,2].includes(state)){
      if(!running&&pending!==null&&performance.now()-seekAt>=3500)pending=null;
      return;
    }
    if(pending!==null){
      if(Math.abs(t-pending)>.6){
        if(performance.now()-seekAt<3500)return;
        pending=null;
        if(state===1 && (t<active.start || t>=active.end)){
          media.pause();update();note.textContent='영상 위치를 확인한 뒤 재생을 다시 눌러 주세요.';return;
        }
      }
      pending=null;
    }
    if(t<active.start-.05){if(running)media.currentTime=0;else position=0;return;}
    if(t>=active.end){if(running)finish();else if(!media.ended){position=media.duration;update();}return;}
    const next=Math.max(0,t-active.start);
    if(Math.abs(position-next)>.65){position=next;seek(next);return;}
    if(position!==next){position=next;update();}
  },40);
  return {media,reset,connect,valid};
};
