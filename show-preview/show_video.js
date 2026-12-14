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
  function closeDemo(){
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
    stop(); dialog.showModal(); msg.textContent='주소를 붙여 넣고 열기를 눌러요.';
    if(active){$('ytUrl').value='https://youtu.be/'+active.id;openVideo(active);}
  };
  dialog.onclose=closeDemo;
  $('ytUrl').oninput=closeDemo;
  $('ytOpen').onclick=()=>openVideo();
  for(const k of ['In','Out']){
    $('yt'+k).oninput=()=>{preview=false;feedback();};
    $('ytMark'+k).onclick=()=>{if(ready){preview=false;$('yt'+k).value=fmt(demo.getCurrentTime());feedback();}};
  }
  $('ytListen').onclick=()=>{const v=range();if(v){preview=true;previewStart=v.start;demo.seekTo(v.start,true);demo.playVideo();}};
  $('ytApply').onclick=()=>{
    const v=range(); if(!v)return;
    v.title=demo.getVideoData?.().title||v.id;
    if(apply(v))dialog.close();
  };
  let seekAt=0;
  let active=null, player=null, generation=0, loaded=false, position=0, running=false, pending=null;
  const media={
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
    pause(){running=false;if(loaded)player.pauseVideo();},
    async play(){
      if(!loaded){note.textContent='영상이 준비되면 다시 재생해 주세요.';throw Error('waiting');}
      $('shSecMusic').open=true;
      running=true;
      if(this.ended)this.currentTime=0;
      else this.currentTime=position;
      player.playVideo();note.textContent='영상 시작을 기다리고 있어요.';
    }
  };
  function reset(){
    generation++; running=loaded=false; pending=null; position=0; active=null;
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
        onError:({data})=>{if(key===generation){loaded=running=false;update();note.textContent=errorText(data);}},
        onAutoplayBlocked:()=>{if(key===generation){running=false;update();note.textContent='영상 안의 ▶를 눌러 주세요.';}},
        onStateChange:({data})=>{
          if(key!==generation||!loaded)return;
          if(data===1){
            if(!running){if(pending===null)position=Math.max(0,player.getCurrentTime()-v.start);if(document.body.dataset.mode==='show')play();else player.pauseVideo();return;}
            note.textContent='공연 구간 '+fmt(v.start)+' ~ '+fmt(v.end);
          }else if(data===3)note.textContent='영상을 기다리고 있어요…';
          else if(data===2 && running && player.getPlayerState()===2){running=false;update();}
          else if(data===0 && running)finish();
        }
      });
    }catch{if(key===generation)note.textContent=unavailable;}
  }
  function finish(){
    position=media.duration;pending=null;media.pause();update(true);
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
    if(!Number.isFinite(t)||![1,2].includes(state))return;
    if(pending!==null){
      if(Math.abs(t-pending)>.6){
        if(state!==1 || performance.now()-seekAt<3500)return;
        if(t<active.start || t>=active.end){
          media.pause();update();note.textContent='영상 위치를 확인한 뒤 재생을 다시 눌러 주세요.';return;
        }
      }
      pending=null;
    }
    if(t<active.start-.05){media.currentTime=0;return;}
    if(t>=active.end){if(running)finish();else if(!media.ended){position=media.duration;update();}return;}
    const next=Math.max(0,t-active.start);
    if(Math.abs(position-next)>.65){position=next;seek(next);return;}
    if(position!==next){position=next;update();}
  },40);
  return {media,reset,connect,valid};
};
