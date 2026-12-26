// Source ranges use 44.1 kHz sample frames. Never re-encode a previous edit.
window.ShowCut=(()=>{
  const workerURL=new URL("mp3-worker.js",document.currentScript.src);
  const rate=44100,frame=t=>Math.round(t*rate),sec=n=>n/rate;
  async function decode(file){
    return new OfflineAudioContext(2,1,rate).decodeAudioData(await file.arrayBuffer());
  }
  function size(parts){return parts.reduce((n,[a,b])=>n+b-a,0)}
  function slice(parts,start,end){
    const out=[];let pos=0;
    for(const [a,b] of parts){
      const left=Math.max(a,a+start-pos),right=Math.min(b,a+end-pos);
      if(right>left)out.push([left,right]);
      pos+=b-a;
    }
    return out;
  }
  function render(buffer,parts){
    const n=size(parts),channels=Math.min(2,buffer.numberOfChannels);
    if(!n||n>buffer.length||parts.length>10000)throw Error('편집 길이를 확인해 주세요.');
    const out=new AudioBuffer({numberOfChannels:channels,length:n,sampleRate:rate});
    let pos=0,last=0;
    for(const [a,b] of parts){
      if(!Number.isInteger(a)||!Number.isInteger(b)||a<last||b<=a||b>buffer.length)throw Error('원본 음악과 편집 위치가 맞지 않아요.');
      for(let c=0;c<channels;c++){
        const x=out.getChannelData(c);
        x.set(buffer.getChannelData(c).subarray(a,b),pos);
        const fade=Math.min(132,(b-a)>>1);
        for(let i=0;i<fade;i++){
          if(a)x[pos+i]*=i/fade;
          if(b<buffer.length)x[pos+b-a-1-i]*=i/fade;
        }
      }
      pos+=b-a;last=b;
    }
    return out;
  }
  function wav(buf){
    const ch=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i));
    const bytes=buf.length*ch.length*2,v=new DataView(new ArrayBuffer(44+bytes));
    const word=(p,x)=>v.setUint16(p,x,true),dword=(p,x)=>v.setUint32(p,x,true);
    v.setUint32(0,0x52494646);dword(4,bytes+36);v.setUint32(8,0x57415645);
    v.setUint32(12,0x666d7420);dword(16,16);word(20,1);word(22,ch.length);
    dword(24,rate);dword(28,rate*2*ch.length);word(32,ch.length*2);word(34,16);
    v.setUint32(36,0x64617461);dword(40,bytes);
    let p=44;
    for(let i=0;i<buf.length;i++)for(const x of ch){v.setInt16(p,Math.round(Math.max(-1,Math.min(1,x[i]))*32767),true);p+=2}
    return new Blob([v.buffer],{type:'audio/wav'});
  }
  async function rebuild(file,edit){return wav(render(await decode(file),edit.parts))}
  function plan(rows,a,b,n){
    const keep=[],gone=[],notes=[],delta=Array(12).fill(0);
    const shift=t=>t<=a?t:t>=b?t-(b-a):a;
    if(!(0<=a&&a<b&&b<=n&&n-b+a>=rate))throw Error('뺄 부분을 고르고 음악을 1초 이상 남겨 주세요.');
    for(const r of rows){
      const l=frame(r.start),h=Math.min(n,frame(r.end)),u=l+frame(r.off/1000),v=u+frame(r.clipDur);
      const code=r.code.trim();
      const whole=l>=a&&h<=b;
      if(code && !whole && (u<b && (v>a || u>=a))){
        throw Error('«'+r.name+'»의 코드가 잘려요. 동작 전체를 남기거나 아래에서 구간 전체를 골라 주세요.');
      }
      if(whole){
        if(code && v>b+44)throw Error('«'+r.name+'» 동작이 선택 끝을 넘어요. 끝을 더 뒤로 옮겨요.');
        gone.push(r);
        r.endD.forEach((d,i)=>delta[i]+=d-r.startD[i]);
        continue;
      }
      const start=shift(l),end=shift(h);
      if(end<=start)throw Error('구간 길이를 확인해 주세요.');
      keep.push({...r,start:sec(start),end:sec(end),off:Math.round(sec(shift(u)-start)*1000)});
    }
    if(!keep.length)throw Error('구간을 하나 이상 남겨 주세요.');
    const tail=keep.at(-1);      // 시간표는 0.05초 이하 마지막 구간을 못 둔다 — 여기서 미리 앞 구간에 합쳐 편집 결과와 같게
    if(keep.length>1 && tail.end-tail.start<=.051){
      if(tail.code.trim())throw Error('«'+tail.name+'»이 너무 짧아져요. 조금 더 남기거나 구간 전체를 골라 주세요.');
      keep.pop();keep.at(-1).end=tail.end;
    }
    const motors=delta.flatMap((d,i)=>Math.abs(d)>.01?['M'+(i+1)+' '+Math.abs(d)+'°']:[]);
    if(motors.length)notes.push('자세 차이 · '+motors.join(', '));
    if(gone.some(r=>r.leds.length))notes.push('불빛이나 표정이 달라질 수 있어요.');
    if(keep.some(r=>r.code.trim() && r.start+r.off/1000+r.clipDur>r.end+.001))notes.push('구간보다 긴 동작이 있어요.');
    return {keep,gone,notes};
  }
  const clock=t=>Math.floor(Math.round(t*100)/6000)+':'+(Math.round(t*100)%6000/100).toFixed(2).padStart(5,'0');
  async function open({song,rows,base,commit,measure}){
    if(document.getElementById('musicCut'))return;
    const d=document.createElement('dialog');
    d.id='musicCut';d.setAttribute('aria-label','음악 편집');
    d.innerHTML=`<header><strong>✂ 음악 편집</strong><button data-id="close" title="취소하고 닫기">×</button></header>
      <div data-id="title"></div>
      <p>파형에서 시작과 끝을 각각 <b>✂</b>로 자른 뒤, 뺄 조각을 누르고 <b>Delete</b>를 눌러요.</p>
      <div class="cutLine"><button data-id="play" title="재생 / 일시정지 (Space)">▶</button><button data-id="stop" title="정지">■</button>
      <input type="number" data-id="time" step="0.01" min="0" aria-label="재생 위치(초)">초 <span data-id="duration"></span>
      <button data-id="split" title="자르기 (S)">✂</button><button data-id="delete" title="선택한 조각 삭제 (Delete)">🗑</button>
      <button data-id="undo" title="되돌리기 (Ctrl+Z)">↶</button>
      <label><input type="checkbox" data-id="snap" checked> 구간에 붙이기</label></div>
      <canvas width="1600" height="260" tabindex="0" aria-label="음악 파형과 재생 위치"></canvas>
      <div data-id="pieces" class="cuts"></div>
      <div data-id="status" role="status">음악을 읽고 있어요…</div>
      <footer><button data-id="original">편집 전으로 복원</button><select data-id="format" title="MP3 192kbps · LAME (@breezystack/lamejs 1.2.7, LGPL-3.0) · lame.sourceforge.net" aria-label="음악 파일 형식"><option value="mp3">MP3</option><option value="wav">WAV</option></select><button data-id="export">↓ 음악 내보내기</button>
      <button data-id="cancel">취소</button><button data-id="apply" class="pri">편집 적용</button></footer>
      <div data-id="menu" hidden></div>`;
    document.body.append(d);
    const $=k=>d.querySelector('[data-id="'+k+'"]'),canvas=d.querySelector('canvas'),menu=$('menu');
    let ctx,source,raf,cursor=0,started=0,origin=0;
    function stop(){
      cancelAnimationFrame(raf);
      if(source){source.onended=null;source.stop();source.disconnect();source=null}
      $('play').textContent='▶';$('play').setAttribute('aria-label','재생');
    }
    let worker;
    d.onclose=()=>{worker?.terminate();stop();ctx?.close();d.remove()};
    d.onkeydown=e=>e.stopPropagation();
    $('cancel').onclick=$('close').onclick=()=>d.close();
    for(const button of d.querySelectorAll('button:not([data-id=cancel]):not([data-id=close])')){
      button.disabled=true;if(button.title)button.setAttribute('aria-label',button.title);
    }
    d.showModal();
    try{
      const original=await decode(song.blob);
      if(!d.open)return;
      const parts=song.edit?.parts||[[0,original.length]];
      if(Math.abs(rows.at(-1).end-sec(size(parts)))>.05)throw Error('음악 길이를 확인한 뒤 다시 열어 주세요.');
      const history=[];
      let current={parts,rows,cuts:song.edit?.cuts||[],restore:false},buf,n,peaks,selected=-1;
      const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
      const boundaries=()=>[0,...current.cuts,n];
      const clamp=x=>Math.max(0,Math.min(n,x));
      function paint(){
        g.fillStyle='#0e1829';g.fillRect(0,0,W,H);
        const bounds=boundaries(),x=t=>t/n*W;
        for(let i=0;i<bounds.length-1;i++){
          g.fillStyle=i===selected?'#78502d':i%2?'#264468':'#1b3656';
          g.fillRect(x(bounds[i]),48,x(bounds[i+1]-bounds[i]),H-48);
        }
        g.font='23px sans-serif';g.fillStyle='#c7ddfa';
        for(let i=0;i<8;i++)g.fillText(clock(sec(n)*i/8),W*i/8+6,32);
        g.fillStyle='#75caf8';peaks.forEach((v,i)=>g.fillRect(i,H/2+24-v,1,v*2));
        g.fillStyle='#c6d9ff';for(const t of current.cuts)g.fillRect(x(t)-2,44,4,H);
        g.fillStyle='#ff6e78';g.fillRect(Math.min(W-4,x(cursor)),0,4,H);g.fillRect(x(cursor)-9,0,21,10);
        if(document.activeElement!==$('time'))$('time').value=sec(cursor).toFixed(2);
      }
      function report(msg){$('status').textContent=msg}
      function selection(){
        const b=boundaries(),i=selected;
        $('delete').disabled=i<0||!current.cuts.length;
        [...$('pieces').children].forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)));
        report(i<0?'파형을 눌러 위치를 고르세요. 경계에서 오른쪽 클릭하면 다시 이을 수 있어요.':
          '조각 '+(i+1)+'  ·  '+clock(sec(b[i]))+' — '+clock(sec(b[i+1]))+'  ·  '+sec(b[i+1]-b[i]).toFixed(2)+'초');
        paint();
      }
      function refresh(markersOnly=false){
        stop();selected=-1;menu.hidden=true;
        if(!markersOnly){
          if(worker)cancelExport();
        buf=render(original,current.parts);n=buf.length;cursor=clamp(cursor);
        const ch=buf.getChannelData(0);peaks=new Float32Array(W).fill(1);
        for(let i=0;i<n;i+=4){const j=Math.floor(i*W/n);peaks[j]=Math.max(peaks[j],Math.abs(ch[i])*(H-52)*.47)}
        }
        $('title').textContent=song.name+'  ·  원본 '+clock(original.duration)+'  →  편집 '+clock(sec(n));
        $('duration').textContent='/ '+clock(sec(n));$('time').max=sec(n);
        $('undo').disabled=!history.length;$('apply').disabled=!history.length;
        $('original').disabled=!song.edit&&!history.length;
        $('pieces').replaceChildren();
        boundaries().slice(0,-1).forEach((t,i)=>{
          const button=document.createElement('button');button.textContent=(i+1)+' · '+clock(sec(t));
          button.onclick=()=>{stop();selected=i;cursor=t;selection()};
          $('pieces').append(button);
        });
        selection();
      }
      function change(next,at=cursor){
        history.push({current,cursor});current=next;cursor=at;
        refresh(history.at(-1).current.parts===next.parts);
      }
      function split(){
        stop();
        if(cursor<=0||cursor>=n||current.cuts.includes(cursor))return report('조각 안쪽에 빨간 선을 놓고 잘라요.');
        change({...current,cuts:[...current.cuts,cursor].sort((a,b)=>a-b)});
        report('경계를 만들었어요. 잘못 자른 경계는 오른쪽 클릭으로 이을 수 있어요.');
      }
      function remove(){
        if(selected<0||!current.cuts.length)return;
        stop();
        const bounds=boundaries(),a=bounds[selected],b=bounds[selected+1];
        try{
          const p=plan(current.rows,a,b,n),keep=measure(p.keep);
          if(keep.some((r,i)=>r.startDelay!==p.keep[i].startDelay&&r.code.trim()))throw Error('뒤 동작에 필요한 속도 설정이 있어요. 먼저 확인해 주세요.');
          const gone=p.gone.filter(r=>r.code.trim());
          const warnings=[...p.notes];
          if(gone.length)warnings.unshift('함께 빠질 코드 · '+gone.map(r=>r.name+' ('+r.code.trim().split('\n').length+'줄)').join(', '));
          if(warnings.length&&!confirm(warnings.join('\n')+'\n이 조각을 삭제할까요?'))return;
          const cuts=[...new Set(current.cuts.map(t=>t>=b?t-(b-a):t))].filter(t=>t>0&&t<n-(b-a));
          change({parts:[...slice(current.parts,0,a),...slice(current.parts,b,n)],rows:keep,cuts},a);
          report('조각을 뺐어요. 재생해서 확인하거나 Ctrl+Z로 되돌려요.');
        }catch(e){report(e.message)}
      }
      function undo(){
        const prev=history.pop();if(!prev)return;
        current=prev.current;cursor=prev.cursor;refresh();
      }
      function tick(){
        if(!source)return;
        cursor=clamp(origin+frame(ctx.currentTime-started));paint();raf=requestAnimationFrame(tick);
      }
      function toggle(){
        if(source){stop();return}
        try{
          ctx??=new AudioContext();ctx.resume().catch(()=>{stop();report('재생할 수 없어요. 브라우저 소리 설정을 확인해 주세요.')});
          if(cursor>=n)cursor=0;
          source=ctx.createBufferSource();source.buffer=buf;source.connect(ctx.destination);
          source.onended=()=>{stop();cursor=n;paint()};
          origin=cursor;started=ctx.currentTime;source.start(0,sec(cursor));$('play').innerHTML='<span class="pauseIcon" aria-hidden="true"></span>';$('play').setAttribute('aria-label','일시정지');tick();
        }catch(e){stop();report('재생 실패 · '+e.message)}
      }
      function pos(e){
        const r=canvas.getBoundingClientRect(),t=clamp(Math.round((e.clientX-r.left)/r.width*n));
        const edge=current.cuts.find(k=>Math.abs(k-t)<=6*n/r.width);
        if(edge!==undefined)return edge;
        if($('snap').checked){
          const nearest=[n,...current.rows.map(x=>frame(x.start))].sort((x,y)=>Math.abs(x-t)-Math.abs(y-t))[0];
          if(Math.abs(nearest-t)<n*7/r.width)return nearest;
        }
        return t;
      }
      function locate(e){
        cursor=pos(e);selected=boundaries().findIndex(t=>t>cursor)-1;
        if(selected<0)selected=current.cuts.length;
        selection();
      }
      canvas.onpointerdown=e=>{
        if(e.button!==0)return;
        stop();canvas.setPointerCapture(e.pointerId);locate(e);
      };
      canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))locate(e)};
      canvas.oncontextmenu=e=>{
        e.preventDefault();stop();locate(e);
        menu.replaceChildren();menu.hidden=false;
        const add=(text,fn)=>{
          const b=document.createElement('button');b.textContent=text;
          b.onclick=()=>{menu.hidden=true;fn()};menu.append(b);
        };
        const at=cursor;
        if(current.cuts.includes(at))add('경계 잇기',()=>change({...current,cuts:current.cuts.filter(t=>t!==at)}));
        else {add('✂ 자르기',split);if(current.cuts.length)add('조각 삭제',remove)}
        const r=d.getBoundingClientRect();
        menu.style.left=Math.min(d.clientWidth-menu.offsetWidth-6,e.clientX-r.left)+'px';
        menu.style.top=d.scrollTop+Math.min(d.clientHeight-menu.offsetHeight-6,e.clientY-r.top)+'px';
      };
      d.onpointerdown=e=>{if(!menu.contains(e.target))menu.hidden=true};
      $('time').oninput=()=>{      // 숫자로 옮겨도 그 시각의 조각을 고른다 — 앞에 고른 조각이 지워졌다
        stop();cursor=clamp(frame(Number($('time').value)||0));
        selected=boundaries().findIndex(t=>t>cursor)-1;if(selected<0)selected=current.cuts.length;
        selection();
      };
      $('time').onblur=()=>{$('time').value=sec(cursor).toFixed(2)};
      $('play').onclick=toggle;$('stop').onclick=()=>{stop();cursor=0;paint()};
      $('split').onclick=split;$('delete').onclick=remove;$('undo').onclick=undo;
      $('original').onclick=()=>{
        if(confirm('처음 편집하기 전의 음악과 안무로 돌아갈까요? 이후 추가한 동작도 되돌아가요.'))
          change({parts:[[0,original.length]],rows:measure(base),restore:true,cuts:[]},0);
      };
        function cancelExport(){
          worker?.terminate();worker=null;
          $('export').disabled=$('format').disabled=false;
          $('export').textContent='↓ 음악 내보내기';
        }
      $('export').onclick=()=>{
        const format=$('format').value;
        const button=$('export');
        function download(blob){
          cancelExport();
          if(!d.open)return;
          const link=document.createElement('a');
          link.href=URL.createObjectURL(blob);
          link.download=song.name.replace(/\.[^.]+$/,'')+'-편집.'+format;
          d.append(link);link.click();link.remove();
          setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        }
        function failed(){
          cancelExport();
          report('MP3로 저장하지 못했어요. WAV를 선택해 다시 내보내세요.');
        }
        if(format==='wav')return download(wav(buf));
        button.disabled=$('format').disabled=true;
        button.textContent='MP3 변환 중…';
        try{
          worker=new Worker(workerURL,{type:'module'});
          const job=worker;
          worker.onmessage=e=>{if(worker===job)download(e.data)};
          worker.onerror=worker.onmessageerror=()=>{if(worker===job)failed()};
          const channels=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i).slice());
          worker.postMessage({channels,rate},channels.map(x=>x.buffer));
        }catch(e){failed()}
      };
      $('apply').onclick=()=>{
        stop();
        try{
          const edit=current.restore&&!current.cuts.length?null:{parts:current.parts,base,cuts:current.cuts};
          commit(current.rows,edit,edit?wav(buf):song.blob,sec(n));d.close();
        }catch(e){report(e.message)}
      };
      const shortcut=e=>{
        if(!d.open)return;
        e.stopImmediatePropagation();
        if(e.key==='Escape'&&!menu.hidden){e.preventDefault();menu.hidden=true;return}
        if(e.target===$('time')&&e.key==='Enter'){canvas.focus();return}
        if(e.code==='Space'&&e.target.closest?.('button,input,select,a'))return;
        if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.target!==$('time')&&e.code==='KeyZ'){e.preventDefault();undo();return}
        if(e.target===$('format')||e.target===$('time')||e.ctrlKey||e.metaKey||e.altKey)return;
        const fn={Space:toggle,Delete:remove,KeyS:split}[e.code];
        if(fn){e.preventDefault();if(!e.repeat)fn()}
      };
      window.addEventListener('keydown',shortcut,true);
      d.addEventListener('close',()=>window.removeEventListener('keydown',shortcut,true),{once:true});
      for(const k of ['play','stop','export','split'])$(k).disabled=false;
      refresh();
    }catch(e){$('status').textContent='음악을 열지 못했어요. '+e.message}
  }
  return {open,rebuild};
})();
