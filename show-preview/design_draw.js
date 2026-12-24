function DesignDraw(panel,view,base,setDrawing,download,scene){
 const $=s=>panel.querySelector(s)||document.querySelector("#main "+s), gen=DesignGen.create(base), key='design_draft_v2';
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
 const button=(id,label,cls='')=>'<button type="button" data-dz="'+id+'"'+(cls&&' class="'+cls+'"')+'>'+label+'</button>';
 const btn=id=>$('[data-dz="'+id+'"]');
 const range=(id,label,min,max,value,step=1)=>'<label>'+label+' <span></span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 const shapeNames=['기본 삼각날','거미 곡선날','뭉툭한 발','넓은 주걱','갈고리 날'];
 panel.replaceChildren();
 panel.innerHTML=`<style>
 #designPanel [hidden],#main .dzOverlay[hidden]{display:none!important}
 body:not([data-mode=design]) .dzOverlay{display:none!important}
 #designPanel ol,#designPanel ul{margin:4px 0;padding-left:20px}
 #dzFlow{container-type:normal;bottom:12px;z-index:21;flex-direction:column;flex-wrap:nowrap;gap:5px;width:max-content;max-width:calc(100% - 16px)}
 #dzFlow .steps{display:flex;border:1px solid #3a4560;border-radius:8px;overflow:hidden}
 #dzFlow .steps button{border:0;border-radius:0;padding:7px 12px;background:#1b2232;color:#9aa6c4}
 #dzFlow .steps button+button{border-left:1px solid #3a4560}
 #dzFlow .steps button[aria-pressed=true]{background:#2a3a5c;color:#fff;font-weight:700}
 #dzFlow .row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px}
 #dzFlow #warnD{max-width:640px;max-height:84px;overflow:auto;color:#ffb0a8;font-size:13px;line-height:1.45;white-space:pre-line;text-align:center}
 #dzFlow #warnD:empty{display:none}
 #dzFlow #saveNote{white-space:normal}
 @media(max-width:900px){#dzFlow .steps button{padding:6px 7px;font-size:12px}}
 </style>
 ${names.map((_,i)=>'<div id="dzStep'+(i+1)+'"></div>').join('')}
 <details class="sbSec" id="memoBox"><summary>📝 설계 메모</summary><textarea id="memoD" rows="3" aria-label="설계 메모" placeholder="왜 이 모양으로 만들었나요?"></textarea></details>
 ${button('clear','↺ 처음부터 다시')}`;
 const stages=names.map((_,i)=>$('#dzStep'+(i+1)));
 const flow=document.createElement('div');
 flow.id='dzFlow';flow.className='playBar dzOverlay';
 flow.innerHTML='<output role="alert" id="warnD"></output><div class="row"><div class="steps" role="group" aria-label="설계 순서">'+names.map((n,i)=>button('step'+(i+1),'①②③④'[i]+' '+n)).join('')+'</div>'+button('next','','runBtn')+'<span class="pbTxt" id="saveNote">이 컴퓨터에만 저장돼요</span></div>';
 stages[0].innerHTML=`<details class="sbSec" open><summary>📐 이렇게 만들어요</summary><ol>
 <li>왼쪽 <b>🧰 모양 주머니</b>에서 모양을 꺼내요. 판 위로 끌어다 놓아도 돼요.</li>
 <li><b>흰 점</b>을 끌면 크기, <b>주황 화살표</b>는 높이, <b>굽은 화살표</b>는 회전이에요. 크기 숫자를 눌러 고칠 수도 있어요.</li>
 <li><b>⭕ 구멍</b>을 겹치면 그만큼 파여요.</li>
 <li>다 됐으면 아래 <b>점검하기</b>를 눌러요.</li></ol></details>
 <details class="sbSec"><summary>⌨️ 마우스와 단축키</summary><ul>
 <li>오른쪽 끌기: 돌려 보기 · 휠: 확대 · 휠 누르고 끌기: 옮겨 보기</li>
 <li>빈 곳 끌기 · Shift 클릭: 여러 개 고르기</li>
 <li>크기 바꿀 때 Shift: 비율 그대로 · Alt: 가운데 기준</li>
 <li>방향키: 옮기기 · Page Up/Down: 올리고 내리기</li>
 <li>Ctrl+Z 되돌리기 · Ctrl+D 복제 · Ctrl+C/V 복사·붙이기 · Ctrl+G 그룹 · Delete 삭제</li>
 <li>D 바닥에 붙이기 · W 작업 평면 · H 숨기기 · F 처음 보는 방향</li></ul></details>`;
 // 윤곽을 고칠 때만 오른쪽 설명 상자에 나온다
 const tools=document.createElement('article');tools.id='toolsD';
 tools.innerHTML=`<div class="title">✏️ 날 윤곽 고치기</div>
 <label>시작 모양 <select id="presetD">${shapeNames.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')}</select></label>
 ${range('thickD','날 두께 (mm)',3,6,4.5,.1)}
 <label><input type="checkbox" id="symD"> 좌우 대칭</label>
 점을 끌면 모양이 바뀌고, 선을 두 번 누르면 점이 생겨요. 위 두 점은 고정이에요.
 <label>점 선택 <select id="pointD"></select></label>
 <div class="more">${button('add-point','＋ 점 추가')} ${button('delete-point','점 삭제')}</div>
 <div class="more">${button('outline-done','✔ 완료 — 3D로 돌아가기','pri')}</div>
 <details><summary>더 알아보기</summary>한 칸은 5 mm예요. 끌면 격자에 붙고 Alt를 누르면 자유롭게 움직여요. 방향키로 0.5 mm, Shift와 함께 0.1 mm씩 움직여요. 기본형을 고치면 안쪽도 채워져요.</details>`;
 const library=document.createElement('div');library.id='uploadD';
 library.innerHTML=button('import-model','📂 STL · OBJ 파일 가져오기','pri')+'<details><summary>틴커캐드에서 만들어 오기</summary></details>';
 library.append(cards[2]);
 library.querySelector('details').append(cards[1],cards[0]);
 library.querySelector('button').onclick=()=>cards[2].querySelector('input[type=file]').click();
 stages[1].append(cards[3],cards[4]);
 $('#checkD').dataset.dz='check';
 stages[3].innerHTML=`<article><h3>🖨 출력 파일 받기</h3><div class="dzRow">${button('stl','⬇ 내 다리 STL','pri')} ${button('mirror','⬇ 거울 짝 STL')} ${button('plate','⬇ 한 판에 4개 STL (왼쪽 2 · 오른쪽 2)')}</div>
 <output id="fitD"></output>로봇 한 대에는 왼쪽 2개, 오른쪽(거울 짝) 2개가 필요해요.</article>
 <article><h3>출력하기 전에</h3><ul><li>PLA를 쓰고 선생님 안내에 따라 설정해요.</li><li>슬라이서 미리 보기에서 겹친 곳이 합쳐졌는지 확인해요.</li><li>공중에 뜬 곳이 있으면 서포트가 필요할 수 있어요.</li></ul></article>`;
 stages[2].innerHTML=`<article><h3>🦿 네 다리에 끼우기</h3>
 <div class="dzRow">${button('apply-leg','내 다리로 바꾸기','pri')} ${button('refit','다시 끼우기')}</div>새로고침하면 원래 다리로 돌아가요.
 </article><article><h3>🚶 부딪히나 볼까요?</h3>
 <div class="dzRow">${button('fit','서기와 걷기 점검')} ${button('cancel-fit','취소')}</div>
 <output id="fitResult" aria-live="polite"></output>
 원래도 맞닿는 곳을 빼고 약 1 mm 간격으로 살펴봐요. 작은 부분은 놓칠 수 있으니 출력한 뒤 실제로 끼워 보세요.</article>
 <article><h3>🔬 원래 다리와 견주기</h3>
 <div class="dzRow">${button('walk','걷기 보기')} ${button('dance','춤 보기')} ${button('walk-compare','물리 실험')}</div>
 같은 «앞으로 걷기»로 거리와 방향, 미끄러짐을 비교해요. 부딪히면 <b>① 설계</b>로 돌아가 고쳐요. <div class="dzRow">${button('edit-leg','✏️ 다시 고치기')}</div></article>`;
 settings.open=true;settings.firstElementChild.hidden=true;
 const canvas=document.createElement('canvas'),toggle=document.createElement('button');
 canvas.className='dzOverlay';
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none;z-index:6;background:#1b2030';
 toggle.type='button';toggle.dataset.dz='toggle-view';
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','날 윤곽 편집. 점 목록에서 고른 뒤 방향키로 이동하고 Delete로 지워요.');
 view.after(canvas,flow);
 new ResizeObserver(()=>{if(flow.offsetHeight)view.parentElement.style.setProperty('--dzFlow',flow.offsetHeight+'px');}).observe(flow);
 function label(b){b.title=b.textContent;b.setAttribute('aria-label',b.title);}
 for(const box of [panel,flow,tools,library])box.querySelectorAll('button').forEach(label);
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
     b.setAttribute('aria-pressed',!el.hidden);
     b.onclick=()=>goStep(i+1);
   });
   if(n!==1)flat=false;
   canvas.hidden=!flat;
   toggle.textContent=flat?'✔ 완료 — 3D로 돌아가기':'윤곽 고치기';label(toggle);
   const go=btn('next');
   go.textContent=flat?'✔ 윤곽 완료':['🔍 점검하기','🦿 끼워 보기','🖨 출력하러 가기','⬇ 내 다리 STL 받기'][n-1];label(go);
   desk.show(n===1,flat,n!==3);
   if(rebuild||d.objects.some(o=>o.hidden))refresh();      // 숨긴 도형 알림은 단계마다 다르다
   window.DesignTab?.syncMode?.();
   paint();
 }
 toggle.onclick=()=>{if(!flat&&d.objects[0].locked)return;flat=!flat;goStep(1);};
 btn('next').onclick=async()=>{
   if(flat)return toggle.onclick();
   if(step===4)return exportShape('stl');
   if(await goStep(step+1)===false)return;
   if(step===2&&!$('#checkD').disabled)$('#checkD').click();
 };
 let ready=false;
 function exportShape(k){
   $('#fitD').textContent='';
   if(!ready){$('#fitD').textContent=$('#warnD').textContent||'아직 받을 수 없어요.';return;}
   try{download(k);}catch(e){$('#fitD').textContent=e.message;}
 }
 function output(valid){
   ready=valid;
   for(const k of ['stl','mirror','plate']){
     btn(k).disabled=!valid;
     btn(k).onclick=()=>exportShape(k);
   }
   btn('next').disabled=step===4&&!valid;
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
     if(step!==1&&away.length)$('#warnD').textContent+=($('#warnD').textContent?'\n':'')+'👁 숨긴 도형('+[...new Set(away.map(o=>o.name))].join(', ')+')은 끼워 보기와 STL에서 빠져요. 넣으려면 ① 설계에서 «👁 모두 보이기»를 눌러요.';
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
 const desk=DesignEditor({scene,view,d,history,mount,tools,toggle,library,settings,presets:shapeNames,
   setPreset(i){d.objects[0].params.points=structuredClone(gen.presets[i]);selected=1;},
   refresh(preview=false){live=preview;refresh();live=false;},
   restore(redo){history.restore(redo);init();if(d.objects[0].locked)flat=false;goStep(step);}});
 $('#memoD').onchange=e=>{d.memo=e.target.value;history.commit();save();desk.buttons();};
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
   scale=Math.min(w/44,(h-90)/134);ox=w/2-mid*scale;oy=(h-60)/2+20*scale+8;
   c.setTransform(scale,0,0,-scale,ox,oy);
   c.lineWidth=1/scale;c.strokeStyle='#323c52';c.beginPath();
   for(let x=left-5;x<=right+5;x+=5){c.moveTo(x,-45);c.lineTo(x,85);}
   for(let y=-45;y<=85;y+=5){c.moveTo(left-5,y);c.lineTo(right+5,y);}
   c.stroke();c.fillStyle='#83bfff55';c.fillRect(left+5,47,20,35);
   c.clearRect(...win.min.slice(0,2),...win.size.slice(0,2));
   {c.save();c.beginPath();gen.presets[0].forEach(v=>c.lineTo(...v));c.closePath();
   c.fillStyle='#9fd0ff26';c.fill();c.setLineDash([4/scale,3/scale]);c.lineWidth=1.5/scale;c.strokeStyle='#9fd0ffaa';c.stroke();c.restore();}
   c.beginPath();points().forEach(v=>c.lineTo(...v));c.closePath();
   c.strokeStyle=$('#warnD').textContent?'#ff5757':'#ffac58';c.lineWidth=2/scale;
   c.fillStyle='#ff852755';c.fill();c.stroke();
   if($('#presetD').value==='0'){c.beginPath();c.moveTo(-71,47);c.lineTo(-59.686,47);c.lineTo(-71,4.773);c.closePath();c.fillStyle='#1b2030';c.fill();c.stroke();}
   c.save();c.setTransform(1,0,0,1,0,0);c.font='12px sans-serif';c.fillStyle='#9fd0ffcc';c.fillText('┈ 점선 = 원래 다리 모양',14,h-14);c.restore();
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
   d.objects.push(o);d.selection=[o.id];flat=false;refresh();goStep(1);desk.openFiles();
 }};
}
