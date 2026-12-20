function designGroup(items,clear,id){
 const list=items.filter(o=>o.type!=='blade');
 if(!clear&&list.length<2)return;
 for(const p of list)if(clear)delete p.group;else p.group=id;
 return list.map(p=>p.id);
}
// 시작 자세에 월드 축 회전을 합성한다. 좌우 반전은 도형 회전 뒤에 적용된다.
function designRotate(T,initial,center,axis,degrees,mirror){
 if(!degrees)return {pos:initial.pos.slice(),rot:initial.rot.slice()};
 const rad=Math.PI/180;
 const delta=new T.Quaternion().setFromAxisAngle(axis,degrees*rad);
 const pos=new T.Vector3(...initial.pos).sub(center).applyQuaternion(delta).add(center).toArray();
 if(mirror){delta.y*=-1;delta.z*=-1;}
 const q=new T.Quaternion().setFromEuler(new T.Euler(...initial.rot.map(v=>v*rad),'ZYX'));
 const a=new T.Euler().setFromQuaternion(q.premultiply(delta),'ZYX');
 return {pos,rot:[a.x,a.y,a.z].map(v=>v/rad)};
}
if(typeof module!=='undefined')module.exports=Object.assign(designGroup,{designRotate});
function DesignEditor({scene,view,d,history,mount,tools,toggle,refresh,restore,upload}){
 const {world,cam,controls,model,update}=scene,T=THREE,G=DesignGeom;
 let builtZoom=0;
 const desk=document.createElement('section'),mini=document.createElement('div');
 desk.id='dzDesk';mini.id='dzMini';
 desk.className=mini.className='dzOverlay';
 view.after(desk,mini);
 desk.innerHTML=`<style>
 #dzDesk,#dzMini{position:absolute;z-index:9;color:#eef6ff;background:#172538;border:1px solid #476281;border-radius:12px;box-shadow:0 8px 28px #0006;font:14px/1.6 sans-serif}
 #dzMini{top:8px;left:8px;right:130px;padding:4px;display:flex;flex-wrap:wrap;align-items:center;gap:3px;container-type:inline-size}
 #dzMini button{display:inline-flex;align-items:center;gap:3px;padding:3px;margin:0;min-width:0;font-size:12px;white-space:nowrap}
 #dzMini svg{width:24px;height:24px;pointer-events:none}
 #dzMini .group{display:flex;flex-wrap:wrap;gap:2px}
 #dzMini .group+.group{border-left:1px solid #66819e;padding-left:4px}
 #dzMini .views{margin-left:auto}
 #dzMini [hidden]{display:none!important}
 #dzMini [aria-pressed=true]{background:#126ba2;outline:1px solid cyan}
 @container (max-width:1250px){#dzMini button span{display:none}}
 #dzDesk .list,#dzDesk .props{overflow:auto;max-height:180px}
 #dzDesk .actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
 #dzDesk .normal>label{display:inline-block;margin-right:6px}
 #dzDesk .actions label{white-space:nowrap}
 #dzDesk{right:12px;top:var(--toolsTop,60px);width:310px;height:520px;max-width:98%;max-height:calc(100% - var(--toolsTop,60px) - 6px);min-width:min(260px,96%);resize:both;overflow:hidden;display:flex;flex-direction:column}
 #dzDesk.fold{height:auto!important;resize:none}
 #dzDesk.fold .inside,#dzDesk [hidden]{display:none!important}
 #dzDesk .inside{overflow:auto;padding:10px}
 #dzDesk header{background:#254265;cursor:move;touch-action:none;padding:6px 10px;display:flex;align-items:center;justify-content:space-between}
 #dzDesk button[aria-pressed=true]{background:#126ba2;outline:1px solid cyan}
 #dzDesk input[type=number]{width:62px}
 #dzDesk label{display:block;margin:4px 0}
 #dzDesk h3{margin:10px 0 3px;font-size:14px;color:#9ad9ff}
 #dzDesk .drawer{display:grid;grid-template-columns:repeat(4,minmax(0,56px));justify-content:center;gap:6px}
 #dzDesk .drawer button{display:grid;place-items:center;box-sizing:border-box;width:100%;min-width:0;height:56px;padding:0;margin:0}
 #dzDesk .drawer svg{width:34px;height:34px;pointer-events:none;fill:#49c8fa}
 #dzDesk .drawer .light{fill:#a2f4ff}
 #dzDesk .drawer .shade{fill:#2586d6}
 @media(max-width:900px){#main #dzDesk{inset:auto 0 0!important;width:100%!important;max-width:100%;max-height:min(42%,calc(100% - var(--toolsTop,60px)));resize:none}}
 </style><header>📐 설계 도구</header><div class="inside">
 <div class="normal"><h3>기본 도형</h3><div class="drawer"></div><div class="actions"></div>
 <h3>내 도형</h3>🔒 보호 구역 · 고정<div class="list"></div><div class="props"></div></div></div>`;
 const get=s=>desk.querySelector(s),head=get('header'),normal=get('.normal');
 get('.inside').append(tools);
 const small=matchMedia('(max-width:900px)'),parent=view.parentElement;
 let state={};
 try{state=JSON.parse(localStorage.dzWindow||'{}');}catch{}
 function remember(){
   try{localStorage.dzWindow=JSON.stringify(state);}catch{}
 }
 function moveDesk(x,y){
   desk.style.left=Math.max(0,Math.min(x,parent.clientWidth-desk.offsetWidth))+'px';
   desk.style.top=Math.max(toolbarBottom(),Math.min(y,parent.clientHeight-desk.offsetHeight))+'px';
 }
 function toolbarBottom(){return Math.max(60,mini.offsetHeight+16);}
 new ResizeObserver(()=>{
   desk.style.setProperty('--toolsTop',toolbarBottom()+'px');
   fit();
 }).observe(mini);
 function fit(){
   if(!desk.offsetWidth||small.matches)return;
   if(state.x!=null)moveDesk(state.x,state.y);
   if(!state.fold){state.w=desk.offsetWidth;state.h=desk.offsetHeight;remember();}
 }
 if(state.w){desk.style.width=state.w+'px';desk.style.height=state.h+'px';}
 new ResizeObserver(fit).observe(desk);
 new ResizeObserver(fit).observe(parent);
 head.onpointerdown=e=>{
   if(small.matches||e.target!==head)return;
   const x=e.clientX-desk.offsetLeft,y=e.clientY-desk.offsetTop;
   head.setPointerCapture(e.pointerId);
   head.onpointermove=e=>{moveDesk(e.clientX-x,e.clientY-y);state.x=desk.offsetLeft;state.y=desk.offsetTop;};
   head.onlostpointercapture=()=>{head.onpointermove=null;remember();};
 };
 function button(el,text,fn,title=text,id){
   const b=document.createElement('button');
   b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);
   if(id)b.dataset.dz=id;
   b.onclick=fn;el.append(b);return b;
 }
 function fold(){
   desk.classList.toggle('fold',!!state.fold);
   foldButton.textContent=state.fold?'펼치기':'접기';remember();
 }
 const foldButton=button(head,'접기',()=>{state.fold=!state.fold;fold();},'도구 창 접기 또는 펼치기');
 fold();
 const chosen=o=>d.selection.includes(o.id)&&!o.locked&&!o.hidden;
 const selected=()=>d.objects.filter(chosen);
 const movable=()=>selected().filter(o=>o.type!=='blade');
 const tip=()=>d.objects[0].params.points.reduce((a,b)=>a[1]<b[1]?a:b);
 const hole=document.createElement('input');hole.type='checkbox';
 const expanded=new Set();
 const members=o=>o.group?d.objects.filter(p=>p.group===o.group):[o];
 const leaders=list=>list.filter(o=>members(o)[0]===o);
 function group(clear){
   if(flat)return;
   const ids=designGroup(selected(),clear,DesignDoc.object('group').id);
   if(ids){d.selection=ids;refresh();}
 }
 function select(o,shift){
   const ids=o?members(o).map(p=>p.id):[];
   d.selection=!o?[]:!shift?ids:chosen(o)?d.selection.filter(id=>!ids.includes(id)):[...d.selection,...ids];
   history.select();render(parts);
 }
 function duplicate(mirror){
   const groups=new Map();
   const copies=movable().map(o=>{
     const c=DesignDoc.copy({...d,objects:[o]}).objects[0];
     c.id=DesignDoc.object(o.type).id;c.name+=' 복사';
     if(o.group){
       if(!groups.has(o.group))groups.set(o.group,'g'+c.id);
       c.group=groups.get(o.group);
     }
     if(mirror){c.pos[0]=2*mount.origin[0]-o.pos[0];c.mirror=!o.mirror;}
     else c.pos[0]+=d.snap;
     return c;
   });
   if(copies.length){d.objects.push(...copies);d.selection=copies.map(o=>o.id);refresh();}
 }
 function remove(){
   if(!movable().length)return;
   d.objects=d.objects.filter(o=>!chosen(o)||o.type==='blade');d.selection=[];refresh();
 }
 const commands=[
   button(mini,'↶',()=>restore(false),'되돌리기 Ctrl+Z','undo'),
   button(mini,'↷',()=>restore(true),'다시 하기 Ctrl+Shift+Z','redo'),
   button(mini,'복제',()=>duplicate(false),'복제 Ctrl+D','duplicate'),
   button(mini,'삭제',remove,'삭제 Delete','delete'),
   button(mini,'그룹',()=>group(false),'그룹 Ctrl+G'),
   button(mini,'그룹 풀기',()=>group(true),'그룹 풀기 Ctrl+Shift+G')];
 function buttons(){
   const count=d.objects.filter(o=>o.hidden).length;
   counter.hidden=!count;counter.textContent='숨긴 도형 '+count+'개';
   hideButton.disabled=!selected().length;
   reveal.disabled=!count;
   pick.setAttribute('aria-pressed',picking);
   pick.querySelector('span').textContent=picking?'면 또는 바닥 클릭 (취소)':'작업 평면';
   attachButton.disabled=!movable().length||movable().some(o=>members(o).some(p=>!chosen(p)));
   {
     const [u,r,c,x,g,a]=commands;
     g.disabled=flat||movable().length<2;a.disabled=flat||!movable().some(o=>o.group);
     u.disabled=!history.past.length;r.disabled=!history.future.length;
     c.disabled=x.disabled=!movable().length||!tools.hidden;
   }
 }
 const drawer=get('.drawer'),actions=get('.actions');
 let plane=null,picking=false;
 function hide(){
   if(!selected().length)return;
   for(const o of selected().flatMap(members))o.hidden=true;
   d.selection=[];refresh();
 }
 function showAll(){
   if(!d.objects.some(o=>o.hidden))return;
   for(const o of d.objects)if(o.hidden)o.hidden=false;
   refresh();
 }
 const hideButton=button(actions,'숨기기(H)',hide,undefined,'hide');
 const reveal=button(actions,'모두 보이기(Alt+H)',showAll,undefined,'show-all');
 const counter=document.createElement('span');get('.list').before(counter);
 const pick=button(actions,'작업 평면',()=>{picking=!picking;buttons();},undefined,'workplane');
 function place(items,center=false){
   const target=plane||{point:new T.Vector3(),normal:new T.Vector3(0,0,1)};
   DesignPlane.attach(items,target,center).forEach((pose,i)=>Object.assign(items[i],pose));
 }
 function placeNew(o){if(plane)place([o],true);}
 const attachButton=button(actions,'선택한 도형을 작업 평면에 붙이기',()=>{
   for(const o of leaders(movable()))place(members(o));
   refresh();
 },undefined,'to-workplane');
 const reset=button(mini,'작업 평면 해제(바닥으로)',()=>setPlane(null),undefined,'reset-workplane');
 const cube='<path d="M3 9l13-6 13 6v14l-13 7-13-7Z"/><path class="light" d="M3 9l13-6 13 6-13 7Z"/><path class="shade" d="M16 16l13-7v14l-13 7Z"/>';
 const relief=path=>`<path class="shade" transform="translate(0 3)" d="${path}"/><path d="${path}" stroke="#a2f4ff" stroke-width=".8"/>`;
 const SHAPE_ICONS={
   box:cube,
   cyl:'<path d="M5 8h22v16a11 5 0 0 1-22 0Z"/><path class="shade" d="M21 8h6v16q0 3-6 4Z"/><ellipse class="light" cx="16" cy="8" rx="11" ry="5"/>',
   sphere:'<circle class="shade" cx="16" cy="16" r="14"/><circle cx="14" cy="14" r="12"/><ellipse class="light" cx="10" cy="10" rx="4" ry="3"/>',
   cone:'<path d="M16 2L3 24a13 5 0 0 0 26 0Z"/><path class="shade" d="M16 2l13 22q0 3-8 5Z"/><path class="light" d="M16 2L6 23l4 2Z"/>',
   wedge:'<path d="M3 9l11-6 15 19-11 7-15-6Z"/><path class="light" d="M3 9l11-6 15 19-11 7Z"/><path class="shade" d="M3 9l15 20-15-6Z"/>',
   ribs:cube+'<path fill="none" stroke="#172538" stroke-width="1.5" d="M4 13q4 1 7 4l5 2 12-6M4 17l12 6 5-3q3-3 7-3M4 21q5 4 8 4l4 2 12-6"/>',
   star:relief('M16 2l4 8 10 1-7 7 2 9-9-5-9 5 2-9-7-7 10-1Z'),
   heart:relief('M16 27C12 23 2 17 2 10A8 8 0 0 1 16 6A8 8 0 0 1 30 10C30 17 20 23 16 27Z'),
   hex:relief('M9 3h14l7 12-7 12H9L2 15Z'),
   bolt:relief('M15 2h11l-9 10h9L9 28l5-12H6Z'),
   ring:'<ellipse cx="16" cy="18" rx="11" ry="8" fill="none" stroke="#2586d6" stroke-width="6"/><ellipse cx="16" cy="15" rx="11" ry="8" fill="none" stroke="#49c8fa" stroke-width="6"/><path d="M5 14Q7 5 19 6" fill="none" stroke="#a2f4ff" stroke-width="2" stroke-linecap="round"/>'
 };
 for(const type of ['box','cyl','sphere','cone','wedge','ribs',...Object.keys(DesignDoc.decorations)]){
   const tile=button(drawer,DesignDoc.names[type],()=>{
     const [x,y]=tip(),rib=type==='ribs';
     const o=DesignDoc.object(type,[x+1.5,y+3,0],DesignDoc.decorations[type]?[12,12,3]:rib?[6,1,2]:[5,5,4],rib?{count:3,spacing:2}:{});
     placeNew(o);
     o.hole=hole.checked;d.objects.push(o);d.selection=[o.id];refresh();
   },DesignDoc.names[type]+' 추가',type);
   if(SHAPE_ICONS[type])tile.innerHTML=`<svg viewBox="0 0 32 32" aria-hidden="true">${SHAPE_ICONS[type]}</svg>`;
 }
 const mode=document.createElement('label');mode.append(hole,' 구멍 도형');drawer.after(mode);
 button(actions,'📂 STL · OBJ 가져오기',upload).className='dzPrimary';
 const mirror=button(mini,'좌우 거울 복제',()=>duplicate(true));
 const align=[];
 for(const [name,k] of [['가운데 맞추기',0],['날 끝 맞추기',1],['바닥에 붙이기',2]]){
   align.push(button(mini,name,()=>{
     for(const o of leaders(movable())){
       const b=G.bounds(DesignGen.join(members(o).flatMap(p=>DesignShapes.shells(p))));
       for(const p of members(o))p.pos[k]+=k===0?mount.origin[0]-b.center[0]:(k===1?tip()[1]:0)-b.min[k];
     }
     refresh();
   }));
 }
 const snap=document.createElement('select');
 for(const n of [.1,.5,1,5])snap.add(new Option(n+' mm',n));
 snap.setAttribute('aria-label','스냅 간격');
 const snapLabel=document.createElement('label');snapLabel.append('스냅 ',snap);actions.append(snapLabel);
 snap.onchange=()=>{d.snap=+snap.value;refresh();};
 function look(dir){
   const b=parts.length?G.bounds(DesignGen.join(parts.map(p=>p.mesh))):null;
   if(!b)return;
   controls.target.set(...b.center);
   cam.position.copy(controls.target).add(dir.clone().normalize().multiplyScalar(300));
   controls.update();cam.updateMatrixWorld();
   const span=[0,1].map(i=>new T.Vector3().setFromMatrixColumn(cam.matrixWorld,i).toArray()
     .reduce((s,v,k)=>s+Math.abs(v)*b.size[k],0));
   cam.zoom=.84*Math.min(2*cam.right/span[0],2*cam.top/span[1]);cam.updateProjectionMatrix();
 }
 const views=[];
 for(const [name,dir] of [['위에서 보기',[0,0,1]],['옆에서 보기',[1,0,0]],['앞에서 보기',[0,-1,.00001]],['3D',[1,-1,1]],['모두 보기',null]])
   views.push(button(mini,name,()=>look(dir?new T.Vector3(...dir):cam.position.clone().sub(controls.target))));
 function strip(entries){
   const group=document.createElement('div');
   group.className='group';
   for(const [b,label,path] of entries){
     b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
     if(label){
       const span=document.createElement('span');span.textContent=label;b.append(span);
     }
     group.append(b);
   }
   mini.append(group);return group;
 }
 const eye='M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0';
 const planeIcon='M2 18l5-9h15l-5 9ZM5 14h14M12 9l-5 9M17 9l-5 9';
 strip([[commands[0],'되돌리기','M9 4L3 10l6 6M3 10h11q7 0 7 9'],
        [commands[1],'다시','M15 4l6 6-6 6M21 10H10q-7 0-7 9']]);
 strip([[commands[2],'복제','M8 8h13v13H8ZM5 16H3V3h13v2'],
        [commands[3],'삭제','M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'],
        [hideButton,'숨기기',eye+'M3 3l18 18'],[reveal,'모두 표시',eye]]);
 const spatial=[
   strip([[commands[4],'그룹','M2 2h20v20H2ZM6 6h7v7H6ZM13 10h5v8h-8v-5'],
          [commands[5],'풀기','M2 2h8v8H2ZM14 14h8v8h-8ZM15 9l6-6m-5 0h5v5M9 15l-6 6m5 0H3v-5']]),
   strip([[mirror,'거울 복제','M12 2v20M9 5L2 19h7ZM15 5l7 14h-7Z'],
          [align[0],'가운데','M12 2v20M3 6h18v4H3ZM7 14h10v4H7Z'],
          [align[1],'날 끝','M3 2v20M6 5h15v5H6ZM6 14h9v5H6Z'],
          [align[2],'바닥','M2 21h20M12 3v13m-5-5 5 5 5-5']]),
   strip([[pick,'작업 평면',planeIcon],[attachButton,'붙이기',planeIcon+'M14 2v10m-4-4 4 4 4-4'],
          [reset,'해제',planeIcon+'M3 3l18 18']]),
   strip([[views[0],'','M3 9l6-5h12l-6 5ZM3 12v8h12v-8m3 6 3-3V8'],
          [views[2],'','M3 10h12v10H3ZM4 7l5-4h12l-5 4M18 18l3-3V7'],
          [views[1],'','M15 9l6-5v11l-6 5ZM12 10H3v10h9M4 7l5-4h8'],
          [views[3],'','M12 2l9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10'],
          [views[4],'','M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8Z']])
 ];
 spatial[3].classList.add('views');
 const clearance=o=>o.pos[2]-o.size[2]/2;
 function setClearance(o,mm){
   o.pos[2]=o.size[2]/2+Math.max(0,mm);
 }
 function properties(){
   const list=get('.list'),props=get('.props');
   list.replaceChildren();props.replaceChildren();snap.value=d.snap;
   function rowFor(o,header){
     const items=header?members(o):[o],open=expanded.has(o.group);
     const row=document.createElement('div');list.append(row);
     if(o.hidden)row.style.opacity='.5';
     if(header)button(row,open?'▾':'▸',()=>{if(open)expanded.delete(o.group);else expanded.add(o.group);properties();});
     const b=button(row,(chosen(o)?'✓ ':'')+(items.some(p=>p.hole)?'⊖ 구멍 ':'')+(header?'그룹 '+items.length+'개':o.name),e=>select(o,e.shiftKey));
     b.disabled=!!(o.hidden||o.locked);b.setAttribute('aria-pressed',chosen(o));
     for(const [key,icon,title] of [['hidden',o.hidden?'숨김':'👁','보이기 또는 숨기기'],['locked',o.locked?'🔒':'🔓','잠금 또는 풀기']])
       button(row,icon,()=>{
         const targets=key==='hidden'?members(o):items,value=!o[key];
         for(const p of targets)p[key]=value;
         d.selection=d.selection.filter(id=>!targets.some(p=>p.id===id));refresh();
       },o.name+' '+title);
   }
   for(const p of leaders(d.objects)){
     rowFor(p,!!p.group);
     if(p.group&&expanded.has(p.group))for(const q of members(p))rowFor(q,false);
   }
   const o=selected().at(-1);
   if(!o)return;
   const label=document.createElement('h3');label.textContent='■ '+o.name;label.style.color='#ffb55c';props.append(label);
   if(o.type!=='blade'){
     const items=members(o);
     const ghost=document.createElement('input'),caption=document.createElement('label');
     ghost.type='checkbox';ghost.dataset.dz='transparent';
     ghost.setAttribute('aria-label','투명하게 보기');
     ghost.checked=items.every(p=>p.ghost);
     ghost.indeterminate=!ghost.checked&&items.some(p=>p.ghost);
     ghost.onchange=()=>{
       for(const p of items)p.ghost=ghost.checked;
       refresh();
     };
     caption.append(ghost,' 투명하게 보기');props.append(caption);
     const solid=items.every(p=>p.hole);
     button(props,solid?'단단하게 바꾸기':'구멍으로 바꾸기',()=>{
       for(const p of members(o))p.hole=!solid;
       refresh();
     });
   }
   if(o.group){
     const b=G.bounds(DesignGen.join(members(o).flatMap(p=>DesignShapes.shells(p))));
     label.textContent='그룹 '+members(o).length+'개';
     b.center.forEach((v,k)=>{
       props.append('XYZ'[k]);
       field(props,'그룹 위치 '+'XYZ'[k],+v.toFixed(3),n=>{for(const p of members(o))p.pos[k]+=n-v;});
     });
     props.append('크기 '+b.size.map(n=>n.toFixed(2)).join(' × ')+' mm');
     return;
   }
   function field(el,name,value,set,type='number'){
     const input=document.createElement('input');input.type=type;input.value=value;input.step='any';
     input.setAttribute('aria-label',name);el.append(input);
     input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
     input.onchange=()=>{
       if(type==='text')set(input.value.trim()||o.name);
       else if(input.value&&Math.abs(+input.value)<=10000)set(+input.value);
       refresh();
     };
   }
   props.append('이름 ');field(props,'이름',o.name,v=>o.name=v,'text');
   const meshes=parts.filter(p=>p.o===o).map(p=>p.mesh);
   if(meshes.length){
     const dims=document.createElement('div');
     dims.textContent='전체 크기 '+G.bounds(DesignGen.join(meshes)).size.map(n=>n.toFixed(1)).join(' × ')+' mm';
     props.append(dims);
   }
   if(o.type==='blade'){button(props,'윤곽 고치기',()=>toggle.click());return;}
   for(const [key,title] of [['pos','위치 mm'],['size','크기 mm'],['rot','회전 °']]){
     if(o.type==='stl'&&key==='rot')continue;
     const row=document.createElement('div');props.append(row);row.append(title,document.createElement('br'));
     o[key].forEach((v,k)=>{
       if(key==='pos'&&k===2&&o.type!=='stl'){
         const label='바닥에서 높이 (mm)';
         row.append(document.createElement('br'),label);
         field(row,label,+clearance(o).toFixed(3),n=>setClearance(o,n));
         return;
       }
       const axis='XYZ'[k];row.append(axis);
       field(row,title+axis,+v.toFixed(3),n=>o[key][k]=key==='size'?Math.max(.1,n):n);
     });
   }
   if(o.type==='stl'){
     props.append('현재 크기 대비 확대 (%) ');
     field(props,'현재 크기 대비 확대 (%)',100,n=>{
       if(n>0)o.size=o.size.map(v=>v*n/100);
     });
     const transforms=document.createElement('div');transforms.className='dzRow';props.append(transforms);
     button(transforms,'180° 돌리기',()=>{o.rot[2]=(o.rot[2]+180)%360;refresh();});
     button(transforms,'좌우 뒤집기',()=>{o.mirror=!o.mirror;refresh();});
     button(transforms,'다시 맞추기',()=>{o.size=o.params.baseSize.slice();o.pos=o.params.origin.slice();o.rot=[0,0,0];o.mirror=false;refresh();});
   }
   if(o.params.vertices)return;
   if(o.type==='sphere')button(props,o.params.half?'구로 바꾸기':'반구로 바꾸기',()=>{o.params.half=!o.params.half;refresh();});
   if(o.type==='ribs'){
     props.append('개수');field(props,'개수',o.params.count,n=>o.params.count=Math.max(1,Math.min(30,Math.round(n))));
     props.append('간격 mm');field(props,'간격',o.params.spacing,n=>o.params.spacing=Math.max(.1,n));
   }
 }
 const grid=new T.Group(),overlay=new T.Group();
 world.add(grid,overlay);
 const board=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshBasicMaterial({
   color:0x208cff,transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 const lattice=new T.GridHelper(100,20,0x006aff,0x409aff);
 lattice.rotation.x=Math.PI/2;lattice.position.z=.02;
 lattice.material.transparent=true;lattice.material.opacity=.6;
 board.add(lattice);board.visible=false;grid.add(board);
 function setPlane(value){
   plane=value;picking=false;board.visible=!!plane;
   if(plane){
     board.position.copy(plane.point);
     board.quaternion.copy(DesignPlane.align(plane.normal));
   }
   buttons();
 }
 function line(group,coords,color,dashed=false){
   const material=dashed?new T.LineDashedMaterial({color,dashSize:1,gapSize:.6,depthTest:false}):new T.LineBasicMaterial({color});
   const path=new T.Line(new T.BufferGeometry().setFromPoints(coords.map(a=>new T.Vector3(...a))),material);
   if(dashed){path.computeLineDistances();path.renderOrder=10;material.transparent=true;}
   group.add(path);
 }
 for(let y=-25;y<=110;y+=5){
   const major=y%25===0;
   line(grid,[[-115,y,0],[-15,y,0]],major?0x395774:0x22354c);
   if(major){
     const c=document.createElement('canvas');c.width=160;c.height=48;
     const ctx=c.getContext('2d');ctx.fillStyle='#aed9fa';ctx.font='34px sans-serif';ctx.textAlign='right';ctx.fillText(y+' mm',156,36);
     const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}));
     sprite.position.set(-123,y,.1);sprite.scale.set(11,3.3,1);grid.add(sprite);
   }
 }
 for(let x=-115;x<=-15;x+=5)line(grid,[[x,-25,0],[x,110,0]],(x+115)%25?0x22354c:0x395774);
 for(const loop of [mount.win,...DesignCheck.holes(mount)])
   line(grid,[...loop.points,loop.points[0]].map(([x,y])=>[x,y,mount.top+.1]),0xff4242,true);
 let active=false,flat=false,parts=[],hits=[],handles=[];
 function show(on,outline){
   active=on;flat=outline;desk.hidden=mini.hidden=!on;
   normal.hidden=outline;
   for(const group of spatial)group.hidden=outline;
   hideButton.hidden=reveal.hidden=outline;
   if(outline&&state.fold){state.fold=false;fold();}
   grid.visible=on&&!outline;overlay.visible=!outline;
   if(!grid.visible)picking=false;
   buttons();fit();
 }
 function render(next,preview=false){
   parts=next;

   overlay.children.slice().forEach(m=>{
     overlay.remove(m);
     if(m.isSprite)m.material.map.dispose();
     else m.geometry.dispose();
     m.material.dispose();
   });
   hits=[];handles=[];world.userData.edit=[];
   for(const {mesh,o,bad} of parts){
     const color=!o?0xadb7c5:bad?0xff2339:chosen(o)?0xffc462:[0xff8524,0xffa240,0xf76b23][d.objects.indexOf(o)%3];
     const m=model(mesh,color,2);overlay.add(m);world.userData.edit.push(m);
     if(o&&o.type!=='blade'&&!o.hole){
       m.userData.shapeOpacity=o.ghost ? .45 : 1;
       m.material.transparent=!!o.ghost;
       m.material.depthWrite=!o.ghost;
     }
     if(o?.hole){
       m.userData.hole=true;m.material.color.setHex(0x919ba7);
       const edge=new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineDashedMaterial({
         color:chosen(o)?0xffa523:0x20ffff,dashSize:1,gapSize:.45,transparent:true,depthTest:false}));
       edge.computeLineDistances();edge.renderOrder=5;overlay.add(edge);
     }
     if(!o||o.locked)continue;
     m.userData.object=o;hits.push(m);
   }
   update();
   for(const first of (active||!d.objects.some(p=>p.hole&&!p.hidden))?leaders(selected()):[]){
     const items=members(first);
     const meshes=parts.filter(p=>items.includes(p.o)).map(p=>p.mesh);
     if(!meshes.length)continue;
     const b=G.bounds(DesignGen.join(meshes));
     const o=first.group?{...first,type:'group',pos:b.center,size:b.size,rot:[0,0,0],mirror:false}:first;
     const editable=o.type!=='blade';
     const size=editable?o.size.slice():b.size;
     if(o.type==='ribs'&&!o.params.vertices)size[1]+=(o.params.count-1)*o.params.spacing;
     const frame=new T.Group();
     frame.position.set(...(editable?o.pos:b.center));
     if(editable){
       frame.rotation.set(...o.rot.map(a=>a*Math.PI/180),'ZYX');
       if(o.mirror)frame.scale.x=-1;
     }
     const box=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...size)),new T.LineBasicMaterial({color:0x69f6ff}));
     box.applyMatrix4((frame.updateMatrix(),frame.matrix));
     overlay.add(box);
     if(!editable)continue;
     const r=3.5*2*cam.top/(cam.zoom*Math.max(300,view.clientHeight)); builtZoom=cam.zoom; // 화면에서 늘 같은 크기(약 7px)
     const [x,y]=o.pos,mm=clearance(o),orange=0xff8c18;
     const lift=new T.Mesh(new T.ConeGeometry(2.8*r,8*r,24),   // 틴커캐드처럼 도형 위에 떠 있는 뿔 모양 화살표(끝이 위)
       new T.MeshBasicMaterial({color:orange,depthTest:false,transparent:true}));
     lift.rotation.x=Math.PI/2;
     lift.position.set(x,y,b.max[2]+13*r);
     line(overlay,[[x,y,b.max[2]],[x,y,b.max[2]+9*r]],orange,false);   // 도형 위에서 화살표까지 짧은 줄기
     lift.renderOrder=13;lift.userData={object:o,lift:true};
     handles.push(lift);overlay.add(lift);
     if(items.every(p=>!p.locked&&p.type!=='blade'&&p.type!=='stl')){
       const turning=drag?.h?.axis&&drag.h.object.id===o.id;
       const center=turning?drag.h.center:new T.Vector3(...o.pos);
       const radius=turning?drag.h.radius:Math.max(10*r,Math.hypot(...size)/2+6*r);
       [0xff4545,0x24d66b,0x398aff].forEach((color,k)=>{
         if(drag?.h?.axis&&(!turning||drag.h.k!==k))return;
         const axis=new T.Vector3().setComponent(k,1);
         const span=turning?2*Math.PI:Math.PI/3;
         const paint=()=>new T.MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false});
         const ring=new T.Mesh(new T.TorusGeometry(radius,.19*r,8,turning?96:24,span),paint());
         ring.position.copy(center);
         const base=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis);
         ring.quaternion.copy(base);
         ring.renderOrder=10;overlay.add(ring);
         if(turning)return;
         // 선보다 넓게 잡히도록 투명한 호만 선택 검사에 넣는다.
         const hit=new T.Mesh(new T.TorusGeometry(radius,2.4*r,8,24,span),
           new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
         hit.position.copy(center);
         const tips=[0,span].map(()=>{
           const tip=new T.Mesh(new T.ConeGeometry(1.1*r,2.8*r,16),paint());
           tip.renderOrder=11;overlay.add(tip);return tip;
         });
         hit.userData={object:o,axis,center,radius,k};
         hit.placeArc=(v,used)=>{
           const point=a=>new T.Vector3(Math.cos(a),Math.sin(a),0).applyQuaternion(base).multiplyScalar(radius).add(center);
           // 화면에 투영한 호와 손잡이 사이의 최소 거리가 가장 큰 방향을 고른다.
           let best=-Infinity,start=0,samples;
           for(let i=0;i<24;i++){
             const a=i*Math.PI/12;
             const pts=Array.from({length:9},(_,j)=>point(a+j*span/8).projectOnPlane(v));
             let gap=radius;
             for(const p of pts)for(const q of used)gap=Math.min(gap,p.distanceTo(q));
             const score=gap+.4*pts[0].distanceTo(pts[8]);
             if(score>best){best=score;start=a;samples=pts;}
           }
           used.push(...samples);
           ring.quaternion.copy(base);ring.rotateZ(start);hit.quaternion.copy(ring.quaternion);
           tips.forEach((tip,i)=>{
             const a=start+i*span;
             tip.position.copy(point(a));
             tip.quaternion.copy(base);tip.rotateZ(a+(i?0:Math.PI));
           });
         };
         overlay.add(hit);handles.push(hit);
       });
     }
     if(mm>.05){
       line(overlay,[[x,y,0],[x,y,mm]],orange,true);
       const c=document.createElement('canvas');c.width=384;c.height=64;
       const ctx=c.getContext('2d');
       ctx.fillStyle='#172338';ctx.fillRect(0,0,c.width,c.height);
       ctx.fillStyle='#ffb455';ctx.font='bold 40px sans-serif';ctx.textAlign='center';
       ctx.fillText('바닥에서 '+(+mm.toFixed(2))+' mm',192,47,364);
       const label=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false}));
       label.center.set(-.05,.5);label.position.set(x,y,mm/2);
       label.scale.set(36*r,6*r,1);label.renderOrder=11;overlay.add(label);
     }
     // 틴커캐드와 같게: 바닥 네 모서리·네 변 가운데에 흰 점, 위쪽 가운데에 높이 점
     if(o.group&&items.some(p=>p.rot.some(Boolean)))continue;
     const spots=[[-1,-1],[1,-1],[-1,1],[1,1],[-1,0],[1,0],[0,-1],[0,1]].map(v=>[v[0],v[1],0]).concat([[0,0,1]]);
     spots.forEach((sign,i)=>{
       const top=i===8;
       const h=new T.Mesh(new T.BoxGeometry(2*r,2*r,2*r),new T.MeshBasicMaterial({color:top?0x59faff:0xffffff,depthTest:false,transparent:true}));
       h.renderOrder=12;h.position.set(...size.map((v,k)=>top?(k===2?v/2:0):(k===2?-v/2:sign[k]*v/2))).applyMatrix4(frame.matrix);
       h.userData={object:o,sign,height:top,corner:!top&&sign[0]&&sign[1]};handles.push(h);overlay.add(h);
     });
   }
   topHide();
   if(!preview){properties();buttons();}
 }
 const ray=new T.Raycaster();
 // 위에서 내려다볼 때는 높이 점이 도형 가운데를 가리니 숨긴다
 function topHide(){
   const v=cam.position.clone().sub(controls.target).normalize();
   const down=Math.abs(v.z)>.93;
   handles.forEach(h=>{if(h.userData.height||h.userData.lift)h.visible=!down;});
   const used=handles.filter(h=>h.visible&&!h.placeArc).map(h=>h.position.clone().projectOnPlane(v));
   handles.forEach(h=>h.placeArc?.(v,used));
 }
 controls.addEventListener('change',()=>{
   topHide();
   // 확대·축소하면 손잡이·화살표를 지금 배율에 맞게 다시 만든다(안 그러면 확대할 때 커져 버린다)
   if(builtZoom&&!drag&&Math.abs(cam.zoom/builtZoom-1)>.03)render(parts);
 });
 function pointer(e){
   const r=view.getBoundingClientRect();
   cam.updateMatrixWorld();overlay.updateMatrixWorld(true);
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam);
   return ray.ray.origin.clone();
 }
 // 잡아서 끌 때는 작업 평면(x·y)에서만 움직인다: 잡은 점의 높이에 수평면을 두고 시선과 만나는 점을 쓴다
 function planePoint(e,z){
   pointer(e);
   const o=ray.ray.origin,dir=ray.ray.direction;
   if(Math.abs(dir.z)<.12)return null;      // 거의 옆에서 보면 평면이 선처럼 보여 계산 불가
   return o.clone().add(dir.clone().multiplyScalar((z-o.z)/dir.z));
 }
 const angleLabel=document.createElement('output');
 angleLabel.style.cssText='position:fixed;pointer-events:none;z-index:100;background:#172538;color:white;padding:4px 9px;border-radius:6px';
 angleLabel.hidden=true;view.after(angleLabel);
 // 고리를 거의 옆에서 볼 때는 평면 교점 대신 가로 이동량을 쓴다.
 function ringVector({axis,center}){
   if(Math.abs(ray.ray.direction.dot(axis))<.12)return null;
   const plane=new T.Plane().setFromNormalAndCoplanarPoint(axis,center);
   return ray.ray.intersectPlane(plane,new T.Vector3())?.sub(center);
 }
 let drag;
 view.addEventListener('pointerdown',e=>{
   if(!active||flat||e.button||drag)return;
   const start=pointer(e);
   if(picking){
     e.stopImmediatePropagation();
     const face=ray.intersectObjects(world.userData.edit,false)[0];
     if(face){
       const normal=face.face.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(face.object.matrixWorld)).normalize();
       setPlane({point:face.point,normal});
     }else{
       const normal=new T.Vector3(0,0,1);
       const point=ray.ray.intersectPlane(new T.Plane(normal,0),new T.Vector3());
       if(point)setPlane({point,normal});
     }
     return;
   }
   const picks=ray.intersectObjects(handles.filter(x=>x.visible),false);
   const h=(picks.find(p=>!p.object.userData.axis)||picks[0])?.object;
   const hit=ray.intersectObjects(hits,false)[0];
   const o=(h||hit?.object)?.userData.object;
   const grabZ=hit?hit.point.z:0;
   if(!o){select(null);return;}
   e.stopImmediatePropagation();view.setPointerCapture(e.pointerId);document.activeElement?.blur?.();
   if(!h&&(e.shiftKey||!chosen(o)))select(o,e.shiftKey);

   if(!chosen(o)||o.type==='blade')return;
   drag={id:e.pointerId,start,grabZ,grab:hit&&!h?planePoint(e,grabZ):null,h:h?.userData,alt:e.altKey,x:e.clientX,y:e.clientY,
     objects:(h?members(o):movable()).map(obj=>[obj,{spacing:obj.params.spacing,pos:obj.pos.slice(),size:obj.size.slice(),rot:obj.rot.slice()}])};
   if(drag.h?.axis){drag.last=ringVector(drag.h);drag.angle=0;render(parts,true);}
 },true);
 view.addEventListener('dblclick',e=>{
   if(!active||flat)return;
   pointer(e);
   if(ray.intersectObjects(hits,false)[0]?.object.userData.object.type==='blade')toggle.click();
 });
 view.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const {start,h,alt,x,y,objects}=drag;
   const movement=pointer(e).sub(start);
   if(h?.axis){
     const next=ringVector(h);
     if(next&&drag.last){
       if(!next.lengthSq())return;
       const cross=new T.Vector3().crossVectors(drag.last,next);
       drag.angle+=Math.atan2(h.axis.dot(cross),drag.last.dot(next))*180/Math.PI;
       drag.last=next;
     }else drag.angle=e.clientX-x;
     const degrees=e.altKey?drag.angle:15*Math.round(drag.angle/15);
     for(const [o,initial] of objects)
       Object.assign(o,designRotate(T,initial,h.center,h.axis,degrees,o.mirror));
     angleLabel.hidden=false;
     angleLabel.style.left=e.clientX+14+'px';angleLabel.style.top=e.clientY+14+'px';
     angleLabel.textContent='XYZ'[h.k]+'축 '+(+degrees.toFixed(1))+'°';
     if(objects.length===1)objects[0][0].rot.forEach((v,k)=>{
       const field=desk.querySelector('[aria-label="회전 °'+'XYZ'[k]+'"]');
       if(field)field.value=+v.toFixed(3);
     });
     drag.moved=true;refresh(true);return;
   }
   const round=n=>Math.round(n/d.snap)*d.snap;
   for(const [o,initial] of objects){
     const dz=(y-e.clientY)*2*cam.top/(cam.zoom*view.clientHeight);
     if(h?.lift){
       if(o.group)o.pos[2]=initial.pos[2]+Math.max(-clearance(h.object),round(dz));
       else setClearance(o,clearance(initial)+round(dz));
     }else if(h&&o.group){
       const {size,pos}=h.object,delta=movement.toArray();
       if(h.height)delta[2]=dz;
       let scale=size.map((v,k)=>v?Math.max(.1,v+round(delta[k]*h.sign[k]*(e.altKey?2:1)))/v:1);
       if(e.shiftKey)scale.fill(Math.max(...scale.filter((v,k)=>h.sign[k])));
       o.size=initial.size.map((v,k)=>v*scale[k]);
       if(initial.spacing)o.params.spacing=initial.spacing*scale[1];
       o.pos=initial.pos.map((v,k)=>{
         const anchor=pos[k]-(e.altKey?0:(h.sign[k]||(k===2?1:0))*size[k]/2);
         return anchor+(v-anchor)*scale[k];
       });
     }else if(h){
       // Convert the screen displacement to the object's local axes.
       const rotation=new T.Quaternion().setFromEuler(new T.Euler(...o.rot.map(a=>a*Math.PI/180),'ZYX'));
       const local=movement.clone();
       if(o.mirror)local.x*=-1;
       const delta=local.applyQuaternion(rotation.clone().invert()).toArray();
       if(h.height)delta[2]=dz;
       // Alt = 가운데 기준, Shift = 비율 유지 (틴커캐드와 같게)
       const mid=e.altKey,sg=h.sign;
       let ns=initial.size.map((v,k)=>Math.max(.1,v+round(delta[k]*sg[k]*(mid?2:1))));
       if(e.shiftKey){
         const f=Math.max(...ns.map((v,k)=>sg[k]&&initial.size[k]?v/initial.size[k]:0));
         ns=initial.size.map(v=>Math.max(.1,Math.round(v*f*100)/100));
       }
       o.size=ns;
       const shift=new T.Vector3(...ns.map((v,k)=>{
         const dv=v-initial.size[k];
         if(mid)return k===2?dv/2:0;
         if(sg[k])return sg[k]*dv/2;
         return k===2&&e.shiftKey?dv/2:0;
       })).applyQuaternion(rotation);
       if(o.mirror)shift.x*=-1;
       o.pos=initial.pos.map((v,k)=>v+shift.getComponent(k));
     }else if(alt&&!o.group&&o.type!=='stl')o.rot[2]=initial.rot[2]+e.clientX-x;
     else {
       const now=drag.grab?planePoint(e,drag.grabZ):null;
       const mv=now?now.sub(drag.grab):movement.clone();
       o.pos=initial.pos.map((v,k)=>k===2?v:v+round(mv.getComponent(k)));   // 높이(z)는 그대로
       if(!o.group&&o.type!=='stl'&&clearance(o)<0)setClearance(o,0);
     }
   }
   drag.moved=true;refresh(true);
 },true);
 view.addEventListener('lostpointercapture',e=>{
   if(drag?.id!==e.pointerId)return;
   angleLabel.hidden=true;
   const moved=drag.moved,turning=drag.h?.axis;
   drag=null;if(moved)refresh();else if(turning)render(parts,true);
 });
 window.addEventListener('keydown',e=>{
   if(document.body.dataset.mode!=='design'||drag||e.defaultPrevented||e.isComposing||
     e.target.isContentEditable||e.target.closest?.('textarea,dialog,#pouch,input:not([type=range]):not([type=checkbox]):not([type=button])')||document.querySelector('dialog[open]'))return;
   const field=e.target.closest?.('select,input[type=range]');  // 목록·슬라이더에 초점이 있어도 지우기는 되게(화살표는 그 칸이 쓴다)
   const key=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
   const delta={arrowleft:[0,-1],arrowright:[0,1],arrowup:[1,1],arrowdown:[1,-1],pageup:[2,1],pagedown:[2,-1]}[key];
   let action;
   if(ctrl&&['z','y'].includes(key))action=()=>restore(key==='y'||e.shiftKey);
   else if(active&&!flat){
     if(!ctrl&&(key==='h'||e.code==='KeyH')&&!e.target.closest?.('input,select'))action=e.altKey?showAll:hide;
     else if(ctrl&&key==='g')action=()=>group(e.shiftKey);
     else if(ctrl&&key==='d')action=()=>duplicate(false);
     else if(!ctrl&&(key==='delete'||key==='backspace'))action=remove;
     else if(!ctrl&&delta&&!field&&movable().length)action=()=>{
       for(const o of movable()){
         const step=delta[1]*(e.shiftKey?.1:d.snap);
         if(delta[0]===2&&!o.group&&o.type!=='stl')setClearance(o,clearance(o)+step);
         else o.pos[delta[0]]+=step;
       }
       refresh();
     };
   }
   if(action){e.preventDefault();e.stopImmediatePropagation();action();}
 },true);
 return {show,render,buttons,placeNew};
}
