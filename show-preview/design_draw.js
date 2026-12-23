function DesignDraw(panel,view,base,setDrawing,download,scene){
 const $=s=>panel.querySelector(s)||document.querySelector("#dzDesk "+s), gen=DesignGen.create(base), key='design_draft_v2';
 const win=DesignGeom.mount(base).win;
 const [left,right,bottom,upper]=gen.limits,mid=(left+right)/2;
 const mount=DesignGeom.mount(base);
 let d,step=1,flat=false,selected=1,drag=null;
 try{
   d=JSON.parse(localStorage.getItem(key))||DesignDoc.create(gen,JSON.parse(localStorage.getItem('design_draft_v1')));
 }catch{}
 function validDraft(doc){
   const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
   if(!Array.isArray(doc?.objects)||doc.objects[0]?.type!=='blade'||
      !Array.isArray(doc.selection)||!Number.isFinite(doc.snap)||!Number.isFinite(doc.thickness))return false;
   const points=doc.objects[0].params?.points;
   return Array.isArray(points)&&points.length>=3&&points.every(p=>vector(p,2))&&
     doc.objects.every(o=>o?.id&&o.type&&o.params&&vector(o.size,3)&&vector(o.pos,3)&&vector(o.rot,3)&&
       (o.type!=='stl'||Array.isArray(o.params.vertices)));
 }
 if(!validDraft(d))d=DesignDoc.create(gen);
 const history=DesignDoc.history(d),points=()=>d.objects[0].params.points;
 const cards=[...panel.querySelectorAll('article')], settings=$('#settingsD');
 const names=['설계','점검','끼워 보기','출력'];
 const button=(id,label)=>'<button type="button" data-dz="'+id+'">'+label+'</button>';
 const btn=id=>$('[data-dz="'+id+'"]');
 const range=(id,label,min,max,value,step=1)=>'<label>'+label+' <span></span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 panel.replaceChildren();
 panel.innerHTML=`<style>
 #designPanel [hidden],#main .dzOverlay[hidden]{display:none!important}
 #designPanel [aria-pressed=true]{background:#225486;outline:2px solid #8edfff}
 #designPanel #warnD{color:#ff9898}
 body:not([data-mode=design]) .dzOverlay{display:none!important}
 </style><nav></nav>${names.map((_,i)=>'<div id="dzStep'+(i+1)+'"></div>').join('')}
 <div class="dzRow">${button('prev','이전')} ${button('next','다음')}</div>
 <div id="saveNote">이 컴퓨터에만 저장돼요</div>${button('clear','처음부터 다시')}`;
 const stages=names.map((_,i)=>$('#dzStep'+(i+1)));
 $('nav').innerHTML=names.map((n,i)=>button('step'+(i+1),n)).join('');
 stages[0].innerHTML=`<button type="button" data-dz="import-model" class="dzPrimary">📂 다른 사이트에서 만든 모델 가져오기</button>
 <details><summary>가져오는 방법 · STL / OBJ (20MB 이하)</summary>틴커캐드에서 만든 모델 선택 → 오른쪽 위 «내보내기» → .STL 또는 .OBJ 받기 → 여기로 가져오기. Onshape, Fusion, SketchUp에서도 단위는 mm로 내보내세요. 가져온 모델은 날(윤곽)과 별개의 도형으로 들어가요. 파일은 브라우저에서만 읽어요.</details>
 모양을 골라 끌어 보세요. Shift로 여러 개를 고르고 Alt를 누른 채 끌면 돌아가요.
 <div class="dzRow">${button('inspect','점검하기')}</div>
 <article id="toolsD"><label>시작 모양 <select id="presetD">${['기본 삼각날','거미 곡선날','뭉툭한 발','넓은 주걱','갈고리 날'].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')}</select></label>
 점을 끌거나 선을 두 번 눌러요. 한 칸은 5 mm예요(끌면 격자에 딱 붙고, Alt를 누르면 자유롭게). 위 두 점은 고정이에요. 기본형을 편집하면 안쪽도 채워져요.
 <label><input type="checkbox" id="symD"> 좌우 대칭</label>
 <label>점 선택 <select id="pointD"></select></label>
 방향키로 0.5 mm, Shift와 함께 0.1 mm씩 움직여요.
 <div class="dzRow">${button('add-point','다음 선에 점 추가')} ${button('delete-point','점 삭제')}</div>
 ${range('thickD','날 두께 (mm)',3,6,4.5,.1)}
 <button type="button" data-dz="outline-done" class="dzPrimary" style="width:100%;margin-top:10px;padding:10px;font-size:15px;background:#185f95;color:#fff">✔ 완료 — 3D로 돌아가기</button>
 <div style="margin-top:6px;font-size:12px;opacity:.8">바뀐 모양은 바로 반영되고 이 컴퓨터에 자동 저장돼요. 마음에 안 들면 ↶ 되돌리기를 눌러요.</div>
 </article><details id="uploadD"><summary>기본 모델과 STL · OBJ 파일</summary></details>`;
 btn('import-model').onclick=()=>$('#uploadD input[type=file]').click();
 $('#uploadD').append(...cards.slice(0,3));
 stages[1].append(cards[3],cards[4]);
 $('#checkD').dataset.dz='check';
 stages[3].innerHTML=`<article><h3>출력</h3>오른쪽 위 내보내기에서도 받을 수 있어요<div class="dzRow">${button('stl','내 다리 STL 받기')} ${button('mirror','거울 짝 STL 받기')} ${button('plate','한 판에 4개(왼쪽 2·오른쪽 2) 배치 STL 받기')}</div>
 <output id="fitD"></output>PLA를 쓰고 선생님 안내에 따라 설정해요. 미리 보기에서 겹친 곳이 합쳐졌는지 확인해요. 바닥에 도형이 있거나 공중에 뜬 곳은 서포트가 필요할 수 있어요.</article>
 <label>설계 메모<textarea id="memoD" rows="2"></textarea></label>`;
 stages[2].innerHTML=`<article><h3>네 다리에 내 모양 끼우기</h3>
 <button type="button" class="dzPrimary" data-dz="apply-leg">내 다리로 바꾸기</button>
 <div class="dzRow">${button('refit','다시 끼우기')}</div>새로고침하면 원래 다리로 돌아가요.
 </article><article><h3>부딪히나 볼까요?</h3>
 <div class="dzRow">${button('fit','서기와 걷기 점검')} ${button('cancel-fit','취소')}</div>
 <output id="fitResult" aria-live="polite"></output>
 원래도 맞닿는 곳을 빼고 약 1 mm 간격으로 살펴봐요. 작은 부분은 놓칠 수 있어요.
 시뮬레이션은 참고용이에요. 여기서 움직임을 확인한 뒤 ④ 출력으로 넘어가세요. 출력한 뒤에는 실제로 끼워 보세요.</article>
 <article><h3>원래 다리 vs 내 다리</h3>
 <div class="dzRow">${button('walk','걷기 보기')} ${button('dance','춤 보기')}</div>
 실험 탭에서 물리 모드로 직접 걸어 보세요. 같은 ‘앞으로 걷기’로 거리와 방향, 미끄러짐을 비교해요.
 <div class="dzRow">${button('walk-compare','물리 실험')}</div><hr>
 헐렁/빡빡하거나 부딪히면 ① 설계로 돌아가 고쳐요. <div class="dzRow">${button('edit-leg','① 로 가기')}</div></article>`;
 panel.append(settings);
 $('nav').insertAdjacentHTML('afterend','<output role="alert" id="warnD"></output>');
 const canvas=document.createElement('canvas'),toggle=document.createElement('button');
 canvas.className=toggle.className='dzOverlay';
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none;z-index:6;background:#101827';
 toggle.style.cssText='position:absolute;right:12px;top:12px;z-index:7';
 toggle.dataset.dz='toggle-view';
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','날 윤곽 편집. 점 목록에서 고른 뒤 방향키로 이동하고 Delete로 지워요.');
 const menu=document.createElement('div');
 menu.className='dzOverlay';
 menu.style.cssText='position:absolute;right:12px;top:12px;z-index:8;text-align:right';
 menu.innerHTML='<button data-dz="export" aria-expanded="false">⬇ 내보내기 ▾</button><div hidden style="background:#182236;padding:10px;border-radius:10px;width:210px"><output style="color:#ff9898"></output></div>';
 const popup=menu.lastElementChild, trigger=menu.firstElementChild;
 function openMenu(open){
   popup.hidden=!open;
   trigger.setAttribute('aria-expanded',open);
 }
 trigger.onclick=()=>openMenu(popup.hidden);
 document.addEventListener('click',e=>{if(!menu.contains(e.target))openMenu(false);});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')openMenu(false);});
 for(const [k,title] of Object.entries({stl:'내 다리 STL',mirror:'거울 짝 STL',plate:'한 판에 4개 STL'})){
   const b=document.createElement('button');
   b.textContent=title;b.dataset.kind=k;b.style.width='100%';
   b.onclick=()=>exportShape(k);
   popup.append(b);
 }
 view.after(canvas,toggle,menu);
 function label(b){b.title=b.textContent;b.setAttribute('aria-label',b.title);}
 panel.querySelectorAll('button').forEach(label);
 /* 큰 STL 을 넣은 설계는 localStorage(약 5MB)에 안 들어간다 → IndexedDB 에 둔다. key_big 표시가 있으면 그쪽이 최신이다. */
 const bigKey=key+'_big';
 let loadingBig=false,bigTimer=0,bigJob=Promise.resolve();
 try{loadingBig=!!localStorage.getItem(bigKey);}catch{}
 function bigStore(mode,run){
   return new Promise((ok,no)=>{
     const open=indexedDB.open('robot_design',1);
     open.onupgradeneeded=()=>open.result.createObjectStore('draft');
     open.onerror=()=>no(open.error);
     open.onsuccess=()=>{
       const db=open.result,tx=db.transaction('draft',mode),req=run(tx.objectStore('draft'));
       tx.oncomplete=()=>{db.close();ok(req.result);};
       tx.onerror=tx.onabort=()=>{db.close();no(tx.error);};
     };
   });
 }
 const note=text=>{$('#saveNote').textContent=text;};
 function saveBig(){
   clearTimeout(bigTimer);bigTimer=0;
   const copy=DesignDoc.copy(d);
   bigJob=bigJob.catch(()=>{}).then(()=>bigStore('readwrite',s=>s.put(copy,'now'))).then(()=>{
     localStorage.removeItem(key);localStorage.setItem(bigKey,'1');
     note('이 컴퓨터에만 저장돼요');
   }).catch(()=>note('⚠ 저장하지 못했어요. 파일 크기와 브라우저 저장 공간을 확인해 주세요.'));
 }
 function save(){
   if(loadingBig)return;      // 큰 설계를 불러오기 전에 빈 설계로 덮어쓰지 않게
   clearTimeout(bigTimer);bigTimer=0;
   if(d.objects.reduce((n,o)=>n+(o.params.vertices?.length||0),0)<250000)try{
     localStorage.setItem(key,JSON.stringify(d));localStorage.removeItem(bigKey);
     note('이 컴퓨터에만 저장돼요');return;
   }catch{}
   note('저장 중…');bigTimer=setTimeout(saveBig,400);
 }
 addEventListener('pagehide',()=>{if(bigTimer)saveBig();});
 async function loadBig(){
   if(!loadingBig)return;
   note('큰 설계를 불러오는 중…');
   let doc;
   try{doc=await bigStore('readonly',s=>s.get('now'));}catch{}
   loadingBig=false;
   if(!validDraft(doc)){note('⚠ 저장한 설계를 불러오지 못했어요.');return;}
   for(const k of Object.keys(d))delete d[k];
   Object.assign(d,doc);history.reset();init();goStep(step);
 }
 const hasHoles=()=>d.objects.some(o=>o.hole&&!o.hidden);
 let ticket=0;
 async function goStep(n){
   if(!Number.isInteger(n)||n<1||n>names.length)return;
   const token=++ticket;
   if(hasHoles()&&n!==1&&step===1){
     $('#warnD').textContent='구멍 계산 중…';
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     if(token!==ticket)return false;
   }
   const rebuild=hasHoles()&&(n===1||step===1);
   step=n;
   stages.forEach((el,i)=>{
     el.hidden=i+1!==n;
     const b=btn('step'+(i+1));
     b.textContent='①②③④'[i]+' '+names[i];
     b.setAttribute('aria-pressed',!el.hidden);label(b);
     b.onclick=()=>goStep(i+1);
   });
   btn('prev').disabled=n===1;btn('next').disabled=n===names.length;
   if(n!==1)flat=false;
   $('#toolsD').hidden=!flat;
   menu.hidden=n===1||n===3;openMenu(false);
   toggle.hidden=n!==1;canvas.hidden=!flat;
   toggle.textContent=flat?'3D로 돌아가기':'윤곽 고치기';label(toggle);
   settings.hidden=flat;
   desk.show(n===1,flat);
   if(rebuild||d.objects.some(o=>o.hidden))refresh();      // 숨긴 도형 알림은 단계마다 다르다
   window.DesignTab?.syncMode?.();
   paint();
 }
 toggle.onclick=()=>{if(!flat&&d.objects[0].locked)return;flat=!flat;goStep(1);};
 btn('prev').onclick=()=>goStep(step-1);btn('next').onclick=()=>goStep(step+1);
 function exportShape(k){
   const message=popup.querySelector('output');
   message.textContent=$('#warnD').textContent;
   $('#fitD').textContent='';
   try{download(k);openMenu(false);}
   catch(e){$('#fitD').textContent=message.textContent=e.message;}
 }
 function output(valid){
   popup.querySelector('output').textContent=$('#warnD').textContent;
   for(const b of popup.querySelectorAll('button'))b.disabled=!valid;
   for(const k of ['stl','mirror','plate']){
     btn(k).disabled=!valid;
     btn(k).onclick=()=>exportShape(k);
   }
   $('#fitD').textContent='';
 }
 function refresh(){
   const p=points();
   DesignDoc.syncBlade(d);
   {const i=gen.presets.findIndex(q=>JSON.stringify(q)===JSON.stringify(p)),sel=$('#presetD');let o=sel.querySelector('[value=custom]');
   if(!o){o=new Option('내가 고친 모양','custom');o.hidden=true;sel.add(o);}
   sel.value=i<0?'custom':String(i);}
   $('#pointD').replaceChildren(...p.map(([x,y],i)=>new Option((i+1)+'번 ('+x.toFixed(1)+', '+y.toFixed(1)+')',i)));
   $('#pointD').selectedIndex=selected;
   $('#toolsD').querySelectorAll('input[type=range]').forEach(r=>r.previousElementSibling.textContent=r.value);
   let result;
   try{
     result=DesignShapes.build(d,gen,mount,step===1);
     $('#warnD').textContent=result.mesh.intrusion?'❌ 보호 구역을 침범했어요. STL을 받기 전에 창과 나사 구멍을 확인하세요.':'';
     const away=d.objects.filter(o=>o.hidden);
     if(step!==1&&away.length)$('#warnD').textContent+=($('#warnD').textContent?'\n':'')+'👁 숨긴 도형('+[...new Set(away.map(o=>o.name))].join(', ')+')은 끼워 보기와 STL에서 빠져요. 넣으려면 ① 설계에서 «모두 표시»를 눌러요.';
   }catch(e){$('#warnD').textContent='⚠ '+e.message;}
   const warning=scene.checkServo(result);
   if(warning)$('#warnD').textContent+=$('#warnD').textContent?'\n'+warning:warning;
   if(!live&&drag===null){const pending=step===1&&hasHoles();setDrawing(pending?undefined:result?.mesh,pending?()=>DesignShapes.build(d,gen,mount).mesh:null);output(!pending&&!!result&&!result.mesh.intrusion);}
   if(drag===null&&!live){history.commit();save();}
   desk.render(result?.parts||[],live);paint();
 }
 function init(){
   selected=1;
   $('#memoD').value=d.memo||'';
   $('#symD').checked=d.sym;$('#thickD').value=d.thickness;
   refresh();
 }
 let live=false;
 const desk=DesignEditor({scene,view,d,history,mount,tools:$('#toolsD'),toggle,
   refresh(preview=false){live=preview;refresh();live=false;},
   restore(redo){history.restore(redo);init();if(d.objects[0].locked)flat=false;goStep(step);},
   upload:btn('import-model').onclick});
 $('#memoD').onchange=e=>{d.memo=e.target.value;history.commit();save();desk.buttons();};
 btn('inspect').onclick=async()=>{if(await goStep(2)===false)return;if(!$('#checkD').disabled)$('#checkD').click();};
 btn('clear').onclick=()=>{
   if(!confirm('설계와 메모를 처음부터 다시 할까요?'))return;
   Object.assign(d,DesignDoc.create(gen));flat=false;desk.clearPlane();init();goStep(1);
 };
 $('#presetD').onchange=e=>{d.objects[0].params.points=structuredClone(gen.presets[e.target.value]);selected=1;refresh();};
 $('#symD').onchange=e=>{d.sym=e.target.checked;refresh();};
 $('#thickD').oninput=e=>{d.thickness=+e.target.value;live=true;refresh();live=false;};
 $('#thickD').onchange=()=>refresh();
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function move(x,y){
   const p=points(),i=selected,j=p.length-1-i;
   if(!i||!j)return;
   x=clamp(x,left,right);y=clamp(y,bottom,upper);
   p[i]=[x,y];
   if(d.sym)p[j]=[i===j?mid:2*mid-x,y];
   refresh();
 }
 function add(i,x,y){
   const p=points(),j=p.length-2-i;
   if(i>p.length-2)return;
   y=clamp(y,bottom,upper);
   // 좌우 대칭이 켜져 있어도 지금 선이 대칭이 아니면(기본 삼각날) 고른 선에만 넣는다 — 가운데로 끌어가 선이 꼬였다
   const twin=(a,b)=>Math.abs(a[0]+b[0]-2*mid)<.05&&Math.abs(a[1]-b[1])<.05;
   const sym=d.sym&&twin(p[i],p[j+1])&&twin(p[i+1],p[j]);
   if(sym&&i!==j)p.splice(j+1,0,[2*mid-x,y]);
   selected=i+1+Number(sym&&j<i);
   p.splice(selected,0,[sym&&i===j?mid:x,y]);
   refresh();
 }
 btn('add-point').onclick=()=>{
   const p=points();
   let i=Math.min(selected,p.length-2);
   if(Math.hypot(...p[i].map((v,k)=>v-p[i+1][k]))<4)i=Math.max(0,i-1);
   const a=p[i],b=p[i+1];
   add(i,(a[0]+b[0])/2,(a[1]+b[1])/2);
 };
 function remove(){
   const p=points(),j=p.length-1-selected;
   if(!selected||!j||p.length<=3)return;
   const ids=d.sym&&j!==selected&&p.length>4?[selected,j]:[selected];
   ids.sort((a,b)=>b-a).forEach(i=>p.splice(i,1));selected=1;refresh();
 }
 btn('delete-point').onclick=remove;
 btn('outline-done').onclick=()=>{if(flat)toggle.onclick();};
 window.addEventListener('keydown',e=>{   // 윤곽 편집 중에는 어디에 초점이 있어도 Delete/Backspace 로 고른 점 삭제
   if(!flat||document.body.dataset.mode!=='design'||e.defaultPrevented||e.ctrlKey||e.metaKey)return;
   if(e.key!=='Delete'&&e.key!=='Backspace')return;
   if(e.target.closest?.('textarea,input:not([type=range]):not([type=checkbox]),[contenteditable]'))return;
   e.preventDefault();remove();
 });
 $('#pointD').onchange=e=>{selected=+e.target.value;paint();};
 canvas.onkeydown=$('#pointD').onkeydown=e=>{
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
   if(!delta&&e.key!=='Delete')return;
   e.preventDefault();e.stopPropagation();
   if(!delta)return remove();
   move(...points()[selected].map((v,i)=>v+delta[i]*(e.shiftKey ? .1 : .5)));
 };
 let scale,ox,oy;
 function paint(){
   if(!canvas.clientWidth||!canvas.clientHeight)return;
   const w=canvas.width=canvas.clientWidth,h=canvas.height=canvas.clientHeight,c=canvas.getContext('2d');
   scale=Math.min(w/44,h/134);ox=w/2-mid*scale;oy=h/2+20*scale;
   c.setTransform(scale,0,0,-scale,ox,oy);
   c.lineWidth=1/scale;c.strokeStyle='#293b56';c.beginPath();
   for(let x=left-5;x<=right+5;x+=5){c.moveTo(x,-45);c.lineTo(x,85);}
   for(let y=-45;y<=85;y+=5){c.moveTo(left-5,y);c.lineTo(right+5,y);}
   c.stroke();c.fillStyle='#83bfff55';c.fillRect(left+5,47,20,35);
   c.clearRect(...win.min.slice(0,2),...win.size.slice(0,2));
   {c.save();c.beginPath();gen.presets[0].forEach(v=>c.lineTo(...v));c.closePath();
   c.fillStyle='#9fd0ff26';c.fill();c.setLineDash([4/scale,3/scale]);c.lineWidth=1.5/scale;c.strokeStyle='#9fd0ffaa';c.stroke();c.restore();}
   c.beginPath();points().forEach(v=>c.lineTo(...v));c.closePath();
   c.strokeStyle=$('#warnD').textContent?'#ff5757':'#ffac58';c.lineWidth=2/scale;
   c.fillStyle='#ff852755';c.fill();c.stroke();
   if($('#presetD').value==='0'){c.beginPath();c.moveTo(-71,47);c.lineTo(-59.686,47);c.lineTo(-71,4.773);c.closePath();c.fillStyle='#101827';c.fill();c.stroke();}
   c.save();c.setTransform(1,0,0,1,0,0);c.font='12px sans-serif';c.fillStyle='#9fd0ffcc';c.fillText('┈ 점선 = 원래 다리 모양',8,h-8);c.restore();
   points().forEach(([x,y],i)=>{
     c.beginPath();c.arc(x,y,(i===selected?7:5)/scale,0,7);
     c.fillStyle=i===selected?'white':'#ffac58';c.fill();
   });
 }
 new ResizeObserver(paint).observe(canvas);
 const pos=e=>[(e.offsetX-ox)/scale,(oy-e.offsetY)/scale];
 let tap;
 canvas.onpointerdown=e=>{
   const [x,y]=pos(e),p=points();
   const near=p.map(([a,b])=>Math.hypot(x-a,y-b)),min=Math.min(...near);
   if(min*scale<9){
     selected=near.indexOf(min);$('#pointD').selectedIndex=selected;
     drag=e.pointerId;canvas.setPointerCapture(drag);paint();tap=null;return;
   }
   if(tap&&e.timeStamp-tap.time<450&&Math.hypot(x-tap.x,y-tap.y)*scale<15){
     for(let i=0;i<p.length-1;i++){
       const [a,b]=p[i],u=p[i+1][0]-a,v=p[i+1][1]-b,k=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1);
       if(Math.hypot(x-a-k*u,y-b-k*v)*scale<10){add(i,a+k*u,b+k*v);break;}
     }
     tap=null;
   }else tap={time:e.timeStamp,x,y};
 };
 canvas.onpointermove=e=>{if(drag!==e.pointerId)return;let [x,y]=pos(e);if(!e.altKey){x=left+Math.round((x-left)/5)*5;y=Math.round(y/5)*5;}move(x,y);};
 canvas.onlostpointercapture=()=>{drag=null;refresh();};
 init();goStep(1);loadBig();
 window.DesignTab={custom:()=>d.objects.length>1||d.thickness!==gen.thickness||JSON.stringify(points())!==JSON.stringify(gen.presets[0]),goStep,step:()=>step,draft:()=>structuredClone(d)};
 return {uploaded(p){
   const o=DesignDoc.fromMesh(p);
   o.params.origin=o.pos.slice();
   desk.placeNew(o);
   d.objects.push(o);d.selection=[o.id];flat=false;refresh();goStep(1);$('#uploadD').open=true;
 }};
}
