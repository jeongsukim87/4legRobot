// Source ranges use 44.1 kHz sample frames. Never re-encode a previous edit.
window.ShowCut=(()=>{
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
    d.setAttribute('aria-label','음악 편집');d.id='musicCut';
    d.innerHTML=`<header><strong>✂ 음악 편집</strong><button data-id="close" aria-label="닫기">×</button></header>
      <div data-id="title"></div>
      <p>파형을 끌거나 아래 구간을 눌러 <b>뺄 부분</b>을 골라요.</p>
      <canvas width="1400" height="210" aria-label="음악 파형"></canvas>
      <div class="cuts" data-id="rows"></div>
      <div class="cutLine"><label>시작 <input type="number" min="0" step="0.01" data-id="a"> 초</label>
      <label>끝 <input type="number" min="0" step="0.01" data-id="b"> 초</label>
      <label><input type="checkbox" data-id="snap" checked> 구간에 붙이기</label><button data-id="clear">선택 해제</button></div>
      <div class="cutLine"><button data-id="listen">▶ 선택 듣기</button><button data-id="join">▶ 연결 듣기</button><button data-id="stop">■ 정지</button></div>
      <div role="status" data-id="status">원본 음악을 읽고 있어요…</div>
      <div class="cutLine"><button data-id="remove">✂ 선택 부분 빼기</button><button data-id="undo">↶ 되돌리기</button><button data-id="original">편집 전으로 복원</button></div>
      <footer><button data-id="cancel">취소</button><button data-id="apply" class="pri">편집 적용</button></footer>`;
    document.body.append(d);
    const $=k=>d.querySelector('[data-id="'+k+'"]'),canvas=d.querySelector('canvas');
    let ctx,source,raf,head=-1,busy=false;
    function stop(){cancelAnimationFrame(raf);if(source){source.onended=null;source.stop();source=null}head=-1}
    d.onclose=()=>{stop();ctx?.close();d.remove()};
    d.oncancel=e=>{if(busy)e.preventDefault()};
    d.onkeydown=e=>e.stopPropagation();
    $('cancel').onclick=$('close').onclick=()=>{if(!busy)d.close()};
    for(const button of d.querySelectorAll('button:not([data-id=cancel]):not([data-id=close])'))button.disabled=true;
    d.showModal();
    try{
      const original=await decode(song.blob);
      if(!d.open)return;
      const parts=song.edit?.parts||[[0,original.length]],history=[{parts,rows}];
      if(Math.abs(rows.at(-1).end-sec(size(parts)))>.05)throw Error('음악 길이를 확인한 뒤 다시 열어 주세요.');
      const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
      let current,buf,n,a,b,proposal,peaks,anchor;
      function paint(){
        g.fillStyle='#101827';g.fillRect(0,0,W,H);
        g.fillStyle='#60bdf9';peaks.forEach((v,i)=>g.fillRect(i,H/2-v,1,v*2));
        g.fillStyle='#ff626254';g.fillRect(a/n*W,0,(b-a)/n*W,H);
        g.fillStyle='#b9cee7';current.rows.forEach(r=>g.fillRect(frame(r.start)/n*W,0,2,H));
        g.fillStyle='#ff978e';for(const t of [a,b])g.fillRect(t/n*W-2,0,4,H);
        if(head>=0){g.fillStyle='white';g.fillRect(head/n*W,0,4,H)}
      }
      function update(fields=true){
        stop();proposal=null;
        if(!Number.isFinite(a)||!Number.isFinite(b)){
          $('apply').disabled=$('listen').disabled=$('join').disabled=$('remove').disabled=true;
          $('status').textContent='시작과 끝 시간을 모두 적어 주세요.';return;
        }
        if(fields){$('a').value=+sec(a).toFixed(6);$('b').value=+sec(b).toFixed(6)}
        $('title').textContent=song.name+' · '+clock(sec(n))+(a>=0&&b>a&&b<=n?' → '+clock(sec(n-b+a)):'');
        try{
          const p=plan(current.rows,a,b,n);
          const adjusted=measure(p.keep);
          if(adjusted.some((r,i)=>r.startDelay!==p.keep[i].startDelay && r.code.trim()))throw Error('앞 구간의 속도 설정이 뒤 동작에 필요해요. 속도 설정을 먼저 확인해요.');
          const gone=p.gone.filter(r=>r.code.trim());
          $('status').textContent=(gone.length?'함께 빠질 코드 · '+gone.map(r=>r.name+' ('+r.code.trim().split('\n').length+'줄)').join(', '):'남은 동작도 음악과 함께 이동해요.')+(p.notes.length?'\n⚠ '+p.notes.join(' · '):'');
          proposal={...p,keep:adjusted};
        }catch(e){$('status').textContent=e.message}
        $('join').disabled=$('remove').disabled=!proposal;
        $('listen').disabled=!(a>=0&&b>a&&b<=n);
        $('apply').disabled=history.length===1 || a!==b;
        if(history.length>1 && a!==b)$('status').textContent+='\n더 빼려면 «선택 부분 빼기», 그대로 적용하려면 «선택 해제»를 눌러요.';
        $('undo').disabled=history.length===1;
        paint();
      }
      function refresh(){
        current=history.at(-1);buf=render(original,current.parts);n=buf.length;
        a=b=0;
        const ch=buf.getChannelData(0);peaks=new Float32Array(W).fill(1);
        for(let i=0;i<n;i+=4){const j=Math.floor(i*W/n);peaks[j]=Math.max(peaks[j],Math.abs(ch[i])*H*.48)}
        $('rows').replaceChildren();
        for(const r of current.rows){
          const button=document.createElement('button');button.textContent=r.name+' · '+clock(r.start);
          button.onclick=()=>{a=frame(r.start);b=Math.min(n,frame(r.end));update()};
          $('rows').append(button);
        }
        update();
        $('status').textContent=history.length===1?'원본은 남아 있어요. 구간 전체나 빈 시간을 뺄 수 있어요.':'편집 결과를 들어 보고 «편집 적용»을 눌러요. 더 빼려면 다시 골라요.';
        $('join').disabled=history.length===1;
        $('original').disabled=!song.edit&&history.length===1;
      }
      $('clear').onclick=()=>{a=b=0;update();$('join').disabled=history.length===1;$('status').textContent='선택을 풀었어요.'};
      function pos(e){
        const r=canvas.getBoundingClientRect();
        let t=Math.min(n,Math.max(0,Math.round((e.clientX-r.left)/r.width*n)));
        if($('snap').checked){
          const nearest=[n,...current.rows.map(x=>frame(x.start))].sort((x,y)=>Math.abs(x-t)-Math.abs(y-t))[0];
          if(Math.abs(nearest-t)<n*9/r.width)t=nearest;
        }
        return t;
      }
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);anchor=pos(e);a=b=anchor;update()};
      canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){const t=pos(e);a=Math.min(t,anchor);b=Math.max(t,anchor);update()}};
      $('a').oninput=$('b').oninput=()=>{a=frame($('a').valueAsNumber);b=frame($('b').valueAsNumber);update(false)};
      function play(join){
        stop();
        ctx??=new AudioContext();ctx.resume();
        const cut=join && proposal;
        const pivot=cut?a:(current.pivot??0);
        const start=join?Math.max(0,pivot-3*rate):a;
        const end=join?Math.min(n-(cut?b-a:0),pivot+3*rate):b;
        const clip=cut?render(original,[...slice(current.parts,start,pivot),...slice(current.parts,b,b+end-pivot)]):buf;
        source=ctx.createBufferSource();source.buffer=clip;source.connect(ctx.destination);
        const zero=ctx.currentTime;
        source.onended=()=>{source=null;cancelAnimationFrame(raf);head=-1;paint()};
        source.start(0,cut?0:sec(start),sec(end-start));
        function tick(){head=start+frame(ctx.currentTime-zero);if(cut&&head>=pivot)head+=b-a;paint();raf=requestAnimationFrame(tick)}
        tick();
      }
      $('listen').onclick=()=>play(false);$('join').onclick=()=>play(true);$('stop').onclick=()=>{stop();paint()};
      $('remove').onclick=()=>{
        if(!proposal)return;
        if((proposal.notes.length||proposal.gone.some(r=>r.code.trim()))&&!confirm($('status').textContent+'\n선택한 부분을 뺄까요?'))return;
        history.push({parts:[...slice(current.parts,0,a),...slice(current.parts,b,n)],rows:proposal.keep,pivot:a});
        refresh();
      };
      $('undo').onclick=()=>{history.pop();refresh()};
      $('original').onclick=()=>{
        if(!confirm('첫 음악 편집 전의 음악과 안무로 돌아갈까요? 그 뒤에 추가한 동작도 되돌아가요.'))return;
        history.push({parts:[[0,original.length]],rows:measure(base),restore:true});refresh();
      };
      $('apply').onclick=()=>{
        if(busy||history.length<2||a!==b)return;
        stop();busy=true;
        try{
          const edit=current.restore?null:{parts:current.parts,base};
          commit(current.rows,edit,edit?wav(buf):song.blob,sec(n));
          d.close();
        }catch(e){$('status').textContent=e.message;busy=false}
      };
      $('clear').disabled=false;$('original').disabled=false;$('stop').disabled=false;
      refresh();
    }catch(e){$('status').textContent='음악을 열지 못했어요. '+e.message}
  }
  return {open,rebuild};
})();
