/* 설계 탭의 손 도구 두 가지.
   ✏️ 그리기: 판 위에 그은 선에 높이를 주어 도형으로 만든다 (스케치 → 밀어 올리기)
   📏 재기: 두 곳을 누르면 거리를 알려 준다. 모서리 가까이 가면 저절로 붙는다 */
const DesignSketch=(()=>{
 const HIGH=6,LEAST=.4;
 const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 function trail(x,p,close){      // 손떨림이 보이지 않게 점과 점의 가운데를 둥글게 잇는다
   x.beginPath();
   if(close){
     const from=mid(p.at(-1),p[0]);x.moveTo(...from);
     p.forEach((a,i)=>x.quadraticCurveTo(...a,...mid(a,p[(i+1)%p.length])));x.closePath();return;
   }
   x.moveTo(...p[0]);
   for(let i=1;i<p.length-1;i++)x.quadraticCurveTo(...p[i],...mid(p[i],p[i+1]));
   x.lineTo(...p.at(-1));
 }
 /* strokes: [{fill, pen, p:[[x,y],…]}] (mm) → 도형의 자리·크기와 점 */
 function solid(strokes){
   const all=strokes.flatMap(s=>s.p),pad=Math.max(...strokes.map(s=>s.pen))/2+1;
   const lo=[0,1].map(k=>all.reduce((m,p)=>Math.min(m,p[k]),Infinity)-pad),hi=[0,1].map(k=>all.reduce((m,p)=>Math.max(m,p[k]),-Infinity)+pad);
   const s=Math.min(12,900/Math.max(hi[0]-lo[0],hi[1]-lo[1])),c=document.createElement('canvas');
   const w=c.width=Math.ceil((hi[0]-lo[0])*s)+2,h=c.height=Math.ceil((hi[1]-lo[1])*s)+2,x=c.getContext('2d',{willReadFrequently:true});
   x.fillStyle=x.strokeStyle='#fff';x.lineCap=x.lineJoin='round';
   for(const {fill,pen,p} of strokes){
     const q=p.map(([a,b])=>[(a-lo[0])*s+1,h-1-(b-lo[1])*s]);
     x.lineWidth=(fill?1:pen)*s;
     if(q.length<2){x.beginPath();x.arc(...q[0],pen*s/2,0,7);x.fill();continue;}
     trail(x,q,fill&&q.length>2);if(fill)x.fill();x.stroke();
   }
   const data=x.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);
   for(let i=0;i<a.length;i++)a[i]=data[i*4+3];
   const made=DesignText.solid({a,w,h},s*s*.5);
   if(!made)return null;
   const at=(v,k)=>lo[k]+(v-(k?0:1))/s,size=[0,1].map(k=>(made.hi[k]-made.lo[k])/s);
   return {vertices:made.vertices,cuts:made.cuts,size,pos:[0,1].map(k=>(at(made.lo[k],k)+at(made.hi[k],k))/2)};
 }
 /* 옮기거나 키운 뒤에 이어 그려도 먼저 그린 선이 따라오게 지금 자리로 바꾼다 */
 function current(o){
   const {strokes,at}=o.params;
   return strokes.map(s=>({...s,p:s.p.map(p=>p.map((v,k)=>o.pos[k]+(v-at.pos[k])*o.size[k]/at.size[k]))}));
 }
 function shape(strokes,old){
   const made=solid(strokes);
   if(!made)return null;
   const {vertices,cuts,size,pos}=made,params={strokes,at:{pos,size},vertices,cuts};
   if(old){Object.assign(old,{pos:[...pos,old.pos[2]],size:[...size,old.size[2]]});old.params={...old.params,...params};return old;}
   return DesignDoc.object('draw',[...pos,HIGH/2],[...size,HIGH],params);
 }
 return {solid,shape,current,LEAST};
})();

/* host: {view,main,cam,T,d,floor(e)→판 위의 점,cast(e)→맞은 면,add(o),refresh(),undo(),leave(),enter()} */
function DesignHands(host){
 const {view,main,cam,T,d}=host,NS='http://www.w3.org/2000/svg';
 const ink=document.createElementNS(NS,'svg');ink.id='dzInk';ink.setAttribute('class','dzOverlay');ink.hidden=true;ink.style.display='none';
 const bar=document.createElement('div');bar.id='dzPen';bar.className='dzOverlay';bar.hidden=true;
 bar.innerHTML=`<style>
 #dzInk{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none;overflow:visible}
 #dzPen{position:absolute;z-index:20;left:calc(50% + var(--dzPad,0px)/2);transform:translateX(-50%);top:calc(var(--toolsTop,56px) + 4px);display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid #7fb8ff;border-radius:12px;background:#141a2bf5;box-shadow:0 5px 16px #000a;color:#e8ecf5;font-size:13.5px;white-space:nowrap}
 #dzPen .kinds{display:flex;gap:4px}#dzPen .kinds button{display:grid;justify-items:center;gap:1px;width:66px;padding:4px 2px;font-size:12px;border-radius:8px}
 #dzPen svg{width:44px;height:28px;fill:none;stroke:#ffc58a;stroke-linecap:round;stroke-linejoin:round}
 #dzPen button[aria-pressed=true]{background:#2a5a96;border-color:#7fb8ff;font-weight:700}
 #dzPen label{display:flex;align-items:center;gap:6px}#dzPen input{width:84px}#dzPen i{display:block;width:16px;height:16px;border-radius:50%;background:#ffc58a}
 #dzPen span.how{color:#b9c8e6}
 #dzPen[hidden]{display:none}
 .dzSketching #dzView,.dzGauge #dzView{cursor:crosshair!important}.dzSketching #dzDims,.dzSketching #dzProps,.dzGauge #dzDims{visibility:hidden}.dzSketching #dzDims *{pointer-events:none!important}
 @media(prefers-reduced-motion:no-preference){#dzPen .kinds path{stroke-dasharray:90;animation:dzInk 2.6s ease-in-out infinite}}
 @keyframes dzInk{0%{stroke-dashoffset:90}55%,100%{stroke-dashoffset:0}}
 @media(max-width:900px){#dzPen{flex-wrap:wrap;justify-content:center;width:max-content;max-width:94%}}
 </style><div class="kinds"><button type="button" data-dz="pen-line" title="그은 선이 그대로 도톰한 막대가 돼요"><svg viewBox="0 0 44 28" aria-hidden="true"><path stroke-width="5" d="M5 21C12 3 19 3 22 14s10 11 17-7"/></svg>굵은 선</button><button type="button" data-dz="pen-fill" title="그린 선의 안쪽을 채워요"><svg viewBox="0 0 44 28" aria-hidden="true"><path stroke-width="2" fill="#ffc58a55" d="M8 16C6 4 20 2 24 7s14 0 13 9-10 9-16 7S9 24 8 16Z"/></svg>안쪽 채우기</button></div>
 <label title="선의 굵기 (mm)"><i></i><input type="range" min="2" max="10" step="1" value="4" aria-label="선 굵기 (mm)"><b></b></label>
 <button type="button" data-dz="pen-undo" title="마지막에 그린 선 지우기 (Ctrl+Z)">↶</button><button type="button" data-dz="pen-done" class="pri" title="그리기를 마쳐요 (Enter)">✔ 다 그렸어요</button>`;
 view.after(ink,bar);
 const by=k=>bar.querySelector('[data-dz=pen-'+k+']'),wide=bar.querySelector('input'),dot=bar.querySelector('i');
 let mode=null,fill=false,id=null,stroke=null,base=0;
 const mine=()=>d.objects.find(o=>o.id===id&&o.type==='draw');
 const fresh=()=>(mine()?.params.strokes.length||0)>base;      // 이번에 그은 선이 있을 때만 되돌린다 (없으면 앞서 놓은 다른 모양이 사라졌다)
 function paint(){
   const n=+wide.value;
   by('line').setAttribute('aria-pressed',!fill);by('fill').setAttribute('aria-pressed',fill);
   wide.parentElement.style.visibility=fill?'hidden':'';dot.style.transform='scale('+(.25+n*.075)+')';bar.querySelector('label b').textContent=n+' mm';
   by('undo').disabled=!fresh();by('done').textContent=mine()?'✔ 다 그렸어요':'✕ 그만두기';by('done').title=mine()?'그리기를 마쳐요 (Enter)':'그리지 않고 돌아가요 (Esc)';
 }
 wide.oninput=paint;by('line').onclick=()=>{fill=false;paint();};by('fill').onclick=()=>{fill=true;paint();};
 by('undo').onclick=()=>{if(fresh())host.undo();paint();};by('done').onclick=()=>stop();
 // 그리거나 재다가 다른 모양·작업 평면을 누르면 하던 것을 끝내고 그 일을 한다
 document.addEventListener('click',e=>{if(mode&&e.target.closest?.('#dzDrawer button:not([data-dz=draw]),#dzMine button,[data-dz=workplane]'))stop();},true);
 const show=on=>{ink.style.display=on?'':'none';ink.replaceChildren();};
 function start(o){
   stop();mode='draw';id=o?.id||null;base=o?.params.strokes?.length||0;main.classList.add('dzSketching');bar.hidden=false;bar.style.setProperty('--dzPad',host.pad()+'px');show(true);host.enter();paint();
 }
 function stop(){
   if(!mode)return;
   const was=mode;mode=null;stroke=null;first=second=near=null;
   main.classList.remove('dzSketching','dzGauge');bar.hidden=true;show(false);
   host.leave(was,mine()||null);id=null;
 }
 const client=e=>{const r=view.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
 const perMm=()=>cam.zoom*view.clientHeight/(2*cam.top);
 function draft(){
   if(!stroke)return ink.replaceChildren();
   ink.innerHTML='<polyline fill="'+(fill?'#ffc58a40':'none')+'" stroke="#ffc58a" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+Math.max(2,(fill?1:+wide.value)*perMm()).toFixed(1)+'" points="'+stroke.screen.map(p=>p.map(v=>v.toFixed(1)).join()).join(' ')+'"/>';
 }
 function finish(){
   const p=stroke.p;stroke=null;ink.replaceChildren();
   const line={fill:fill&&p.length>3,pen:+wide.value,p},old=mine(),free=old&&!old.rot.some(Boolean)&&!old.mirror;
   const o=DesignSketch.shape(free?[...DesignSketch.current(old),line]:[line],free?old:null);
   if(o&&o!==old){id=o.id;host.add(o);}
   host.refresh();paint();
 }
 /* ── 재기 ── */
 let first=null,second=null,near=null;
 function spotOf(e){
   const hit=host.cast(e),[x,y]=client(e);
   if(!hit)return host.floor(e);
   const pos=hit.object.geometry.attributes.position,face=hit.face;let best=null;
   for(const i of [face.a,face.b,face.c]){
     const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(hit.object.matrixWorld),q=v.clone().project(cam);
     const far=Math.hypot((q.x+1)*view.clientWidth/2-x,(1-q.y)*view.clientHeight/2-y);
     if(far<14&&(!best||far<best.far))best={far,v};
   }
   return Object.assign(best?best.v:hit.point.clone(),{corner:!!best});
 }
 function gauge(){
   if(mode==='gauge')return stop();
   stop();mode='gauge';main.classList.add('dzGauge');show(true);host.enter(true);
 }
 function tick(){
   if(mode!=='gauge')return;
   const at=v=>{const q=v.clone().project(cam);return [(q.x+1)*view.clientWidth/2,(1-q.y)*view.clientHeight/2];};
   const ring=(v,c)=>{const [x,y]=at(v);return '<circle cx="'+x+'" cy="'+y+'" r="'+(v.corner?7:4.5)+'" fill="'+c+'" stroke="#141a2b" stroke-width="2"/>';};
   let html='';
   const end=second||(first&&near);
   if(first&&end){
     const [a,b]=[at(first),at(end)],far=first.distanceTo(end),parts=['x','y','z'].map((k,i)=>['↔','↕','⬆'][i]+' '+Math.abs(first[k]-end[k]).toFixed(1));
     const x=Math.max(90,Math.min(view.clientWidth-90,(a[0]+b[0])/2)),y=Math.max(110,Math.min(view.clientHeight-110,Math.min(a[1],b[1])-34));      // 두 점보다 위에 두어 선을 가리지 않는다
     html+='<path d="M'+a+'L'+b+'" stroke="#141a2b" stroke-width="6"/><path d="M'+a+'L'+b+'" stroke="#ffe066" stroke-width="3" stroke-dasharray="'+(second?'none':'7 5')+'"/>'+
       '<g transform="translate('+x+' '+y+')"><rect x="-82" y="-25" width="164" height="46" rx="10" fill="#141a2bf2" stroke="#ffe066"/><text text-anchor="middle" y="-4" fill="#ffe066" font-size="18" font-weight="700">'+far.toFixed(1)+' mm</text><text text-anchor="middle" y="14" fill="#cfdcf5" font-size="12">'+parts.join('  ')+'</text></g>';
   }else{
     html+='<g transform="translate('+(view.clientWidth+host.pad())/2+' '+(view.clientHeight-140)+')"><rect x="-150" y="-20" width="300" height="34" rx="10" fill="#141a2bf2" stroke="#ffe066"/><text text-anchor="middle" y="3" fill="#ffe066" font-size="14.5" font-weight="700">📏 잴 곳 두 군데를 차례로 눌러요</text></g>';
   }
   if(first)html+=ring(first,'#ffe066');if(second)html+=ring(second,'#ffe066');else if(near)html+=ring(near,near.corner?'#7ee2a8':'#ffffffaa');
   if(ink.dataset.now!==html){ink.dataset.now=html;ink.innerHTML=html;}
 }
 const over=e=>e.target===view||view.contains(e.target);
 window.addEventListener('pointerdown',e=>{
   if(!mode||e.button||!over(e))return;
   e.preventDefault();e.stopImmediatePropagation();document.activeElement?.blur?.();
   if(mode==='gauge'){
     const v=spotOf(e);if(!v)return;
     if(first&&!second)second=v;else{first=v;second=null;near=null;}
     return;
   }
   if(stroke)return;
   const p=host.floor(e);if(!p)return;
   stroke={id:e.pointerId,p:[[p.x,p.y]],screen:[client(e)]};view.setPointerCapture(e.pointerId);draft();
 },true);
 window.addEventListener('pointermove',e=>{
   if(mode==='gauge'){if(!e.buttons)near=over(e)?spotOf(e):null;return;}
   if(!stroke||stroke.id!==e.pointerId)return;
   e.stopImmediatePropagation();
   for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){
     const p=host.floor(q),last=stroke.p.at(-1);
     if(!p||Math.hypot(p.x-last[0],p.y-last[1])<DesignSketch.LEAST)continue;
     stroke.p.push([p.x,p.y].map(v=>Math.round(v*100)/100));stroke.screen.push(client(q));
   }
   draft();
 },true);
 const lift=e=>{if(!stroke||stroke.id!==e.pointerId)return;e.stopImmediatePropagation();if(e.type==='pointercancel'){stroke=null;draft();}else finish();};
 window.addEventListener('pointerup',lift,true);window.addEventListener('pointercancel',lift,true);
 window.addEventListener('keydown',e=>{
   if(!mode||document.body.dataset.mode!=='design'||e.target.closest?.('dialog,textarea'))return;
   if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();if(stroke){stroke=null;draft();}else stop();}
   else if(mode==='draw'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){if(!e.shiftKey&&!fresh()){e.preventDefault();e.stopImmediatePropagation();}else setTimeout(paint);}
 },true);
 new MutationObserver(()=>{if(document.body.dataset.mode!=='design')stop();}).observe(document.body,{attributes:true,attributeFilter:['data-mode']});      // 다른 탭의 Enter 를 가로채지 않는다
 return {start,stop,gauge,tick,mode:()=>mode};
}
