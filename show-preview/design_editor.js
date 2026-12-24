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
function DesignEditor({scene,view,d,history,mount,tools,toggle,refresh,restore,library,settings,presets,setPreset}){
 const {world,cam,controls,model,update}=scene,T=THREE,G=DesignGeom;
 let builtZoom=0;
 const main=view.parentElement,topbar=document.getElementById('bar');
 function make(tag,id,html=''){
   const e=document.createElement(tag);e.id=id;e.className='dzOverlay';e.innerHTML=html;return e;
 }
 /* 화면 구성은 코드·공연 탭과 같다: 왼쪽 «주머니» 창 · 위 단추 묶음 · 오른쪽 위 설명 상자 · 아래 막대 */
 const style=document.createElement('style');
 style.textContent=`
 #dzDesk{position:absolute;left:8px;top:var(--toolsTop,56px);z-index:9;box-sizing:border-box;width:min(400px,42%);height:min(680px,calc(100% - var(--toolsTop,56px) - var(--dzFlow,60px) - 24px));min-width:270px;min-height:230px;max-width:98%;max-height:calc(100% - var(--toolsTop,56px) - 6px);resize:both;overflow:hidden;display:flex;flex-direction:column;background:#141a2b;border:1px solid #4a5d94;border-radius:10px;box-shadow:0 8px 26px #000b;font-size:13px;line-height:1.5;color:#e8ecf5}
 #dzDesk.fold{height:auto!important;min-height:0;resize:none}
 #dzDesk.fold .inside,#main .dzOverlay [hidden],#bar .dzBar[hidden]{display:none!important}
 #dzDesk header{display:flex;flex:none;align-items:center;gap:6px;padding:6px 6px 6px 10px;background:linear-gradient(#2a3658,#1f2944);border-bottom:1px solid #3a4a78;cursor:grab;user-select:none;touch-action:none;font-weight:700;color:#cfe0ff}
 #dzDesk header>span{flex:1;pointer-events:none}
 #dzDesk header button{width:24px;height:22px;min-height:22px;padding:0;border-radius:5px;border:1px solid #44557f;background:#1a2340;color:#cfe0ff;font-size:12px;line-height:1}
 #dzDesk .inside{display:grid;grid-template-columns:clamp(100px,28%,112px) minmax(0,1fr);gap:8px;flex:1;min-height:0;padding:8px}
 #dzCats{display:flex;flex-direction:column;gap:2px;padding-right:5px;border-right:1px solid #34415d;overflow:auto}
 #dzCats button{display:flex;align-items:center;gap:7px;min-height:40px;padding:0 6px 0 7px;border:0;border-left:7px solid var(--cat);border-bottom:1px solid #2b3855;border-radius:0;background:#161e30;color:var(--cat);font-size:13px;text-align:left;white-space:nowrap}
 #dzCats button:hover{background:color-mix(in srgb,var(--cat) 14%,#161e30)}
 #dzCats button[aria-pressed=true]{background:color-mix(in srgb,var(--cat) 26%,#161e30);font-weight:700}
 #dzWork{display:flex;flex-direction:column;gap:7px;min-width:0;min-height:0}
 #dzDrawer{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;flex:none}
 #dzDrawer button{display:grid;justify-items:center;gap:2px;min-height:68px;padding:6px 2px 4px;border:1px solid color-mix(in srgb,var(--cat) 34%,#2b3855);border-radius:8px;background:color-mix(in srgb,var(--cat) 9%,#161e30);color:#e8ecf5;font-size:12px;line-height:1.3;cursor:grab;touch-action:none}
 #dzDrawer button:hover{border-color:var(--cat);background:color-mix(in srgb,var(--cat) 20%,#161e30)}
 #dzDrawer button.wide{grid-column:1/-1;min-height:36px;display:block;cursor:pointer;touch-action:auto}
 .dzIcon{width:36px;height:36px;pointer-events:none;fill:var(--cat)}
 .dzIcon .light{fill:color-mix(in srgb,var(--cat) 52%,white)}.dzIcon .shade{fill:color-mix(in srgb,var(--cat) 66%,#0a1020)}
 .dzIcon .line{fill:none;stroke:var(--cat)}.dzIcon .line.light{stroke:color-mix(in srgb,var(--cat) 52%,white)}.dzIcon .line.shade{stroke:color-mix(in srgb,var(--cat) 66%,#0a1020)}
 .dzIcon.hole{opacity:.85;stroke:#e8ecf5;stroke-width:.7;stroke-dasharray:2 1.4}
 #dzHint{flex:none;margin:0;color:#a9b8d4;font-size:12px}
 #dzLibrary{overflow:auto;min-height:0;flex:0 1 auto}
 #dzMine{display:flex;flex-direction:column;flex:1;min-height:80px;border:1px dashed #53668d;border-radius:8px;background:#0f1726;padding:7px}
 #dzMine>div:first-child{display:flex;align-items:center;gap:6px;margin-bottom:5px;font-weight:700;color:#cfe0ff}
 #dzMine>div:first-child b{flex:1}
 #dzMine .list{overflow:auto;min-height:0;display:flex;flex-direction:column;gap:4px}
 #dzMine .row{display:flex;align-items:center;gap:3px;border-left:4px solid var(--cat);border-radius:6px;background:#1c283c}
 #dzMine .row.on{background:#2a4a78;outline:1px solid #7fb8ff}
 #dzMine .row.in{margin-left:16px}#dzMine .row.off>:first-child{opacity:.5}
 #dzMine .row button{min-height:30px;padding:3px 6px;border:0;background:none}
 #dzMine .row button.name{display:flex;align-items:center;gap:6px;flex:1;min-width:0;overflow:hidden;text-align:left;white-space:nowrap;text-overflow:ellipsis}
 #dzMine .row .dzIcon{width:20px;height:20px;flex:none}
 #dzMine .row.part{border-left-color:#7d93b8;background:none}#dzMine .row.part span{flex:1;padding-left:8px;color:#a9b8d4;font-size:12.5px}
 #dzMine .fixed{padding:5px 8px;color:#9fb0cd;font-size:12px}
 #dzProps{position:absolute;right:10px;top:var(--toolsTop,56px);z-index:9;box-sizing:border-box;width:248px;max-height:calc(100% - var(--toolsTop,56px) - 200px);overflow:auto;padding:9px 11px;background:#171c28f2;border:1px solid #3a4560;border-radius:10px;box-shadow:0 4px 14px #0007;font-size:13px;line-height:1.5;color:#e8ecf5}
 #dzProps.outline{max-height:calc(100% - var(--toolsTop,56px) - 90px)}
 #dzProps .title{display:flex;align-items:center;gap:7px;margin-bottom:7px;font-weight:700}
 #dzProps .title input{flex:1;min-width:0;font-weight:700}
 #dzProps .seg{display:flex;margin-bottom:8px;border:1px solid #3a4560;border-radius:8px;overflow:hidden}
 #dzProps .seg button{flex:1;border:0;border-radius:0;background:#1b2232;color:#9aa6c4}
 #dzProps .seg button[aria-pressed=true]{background:#4f9cff;color:#fff;font-weight:700}
 #dzProps .nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 6px;margin-bottom:7px}
 #dzProps .nums>b{grid-column:1/-1;color:#a9b8d4;font-size:12px;font-weight:400}
 #dzProps .nums label{display:block;font-size:11px;color:#8fa0c0}
 #dzProps .nums input{box-sizing:border-box;width:100%;padding:3px 5px;font-size:13px;appearance:textfield}
 #dzProps .more{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#dzProps .more button{flex:1 1 90px}
 #dzProps>div>label{display:block;margin-top:6px}
 #dzProps article{margin:0;padding:0;border:0;background:none}
 #bar .dzBar{position:relative}
 #bar .dzBar button,#bar .dzBar summary{white-space:nowrap}
 #bar .dzBar button:disabled{opacity:.42;cursor:default}
 #bar .dzBar button[aria-pressed=true]{background:#2a5a96;border-color:#7fb8ff}
 #bar .dzPop{position:relative}
 #bar .dzPop>summary{list-style:none;cursor:pointer;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:#2a3242;font-size:13px;line-height:20px}
 #bar .dzPop>summary::-webkit-details-marker{display:none}
 #bar .dzPop[open]>summary{background:#344e72;border-color:#80b1f5}
 #bar .dzPop.off>summary{opacity:.42;pointer-events:none}
 #bar .dzPop>div{position:absolute;z-index:30;top:calc(100% + 8px);left:0;width:236px;padding:10px;border:1px solid #526688;border-radius:8px;background:#1c2638;box-shadow:0 4px 12px #0009;font-size:13px;line-height:1.5;color:#e8ecf5}
 #bar .dzPop .cells{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:7px}
 #bar #dzMore>div{left:auto;right:0}
 #dzMore label{display:block;margin:6px 0}#dzMore input[type=range]{width:100%}
 #dzCube{position:absolute;right:18px;bottom:calc(var(--dzFlow,60px) + 24px);z-index:8;display:flex;align-items:flex-end;gap:10px}
 #dzCube .box{width:62px;height:62px;perspective:260px;margin:12px}
 #dzCube .spin{position:relative;width:100%;height:100%;transform-style:preserve-3d}
 #dzCube .spin button{position:absolute;inset:0;padding:0;border:1px solid #6b82b5;border-radius:5px;background:#26324ee8;color:#dbe6ff;font-size:15px;font-weight:700;backface-visibility:hidden}
 #dzCube .spin button:hover{background:#4f9cff;color:#fff}
 #dzCube .side{display:grid;gap:4px}#dzCube .side button{width:32px;height:30px;padding:0;font-size:15px;background:#1f2430eb}
 #dzDims{position:absolute;inset:0;z-index:7;overflow:hidden;pointer-events:none}
 #dzDims button,#dzDims input{position:absolute;left:0;top:0;box-sizing:border-box;min-width:0;padding:1px 6px;border:1px solid #7fb8ff;border-radius:6px;background:#141a2be8;color:#fff;font-size:12px;line-height:18px;pointer-events:auto}
 #dzDims button:disabled{border-color:#53668d;pointer-events:none}
 #dzDims input{width:62px;background:#fff;color:#111;z-index:1}
 #dzMarquee{position:absolute;z-index:7;border:1px dashed #7fb8ff;background:#4f9cff22;pointer-events:none}
 @media(max-width:900px){
  #main #dzDesk{inset:auto 0 calc(var(--dzFlow,60px) + 14px)!important;width:100%!important;max-width:100%;height:36%!important;min-height:0;resize:none}
  #main #dzDesk.fold{height:auto!important}
  #dzCats button{min-height:32px}#dzWork{overflow:auto}#dzDrawer{grid-template-columns:repeat(6,minmax(0,1fr))}#dzMine{flex:none}#dzMine .list{overflow:visible}
  #dzProps{width:200px;max-height:calc(64% - var(--toolsTop,56px) - var(--dzFlow,60px) - 24px)}#dzCube{bottom:auto;right:auto;left:10px;top:var(--toolsTop,56px)}#dzCube .box{display:none}
 }`;
 document.head.append(style);
 const desk=make('section','dzDesk',`<header title="끌어서 옮겨요 · 두 번 누르면 제자리로"><span>🧰 모양 주머니</span></header>
 <div class="inside"><div id="dzCats"></div><div id="dzWork"><div id="dzDrawer"></div><p id="dzHint"></p><div id="dzLibrary" hidden></div>
 <div id="dzMine"><div><b>🦿 내 다리</b></div><div class="list"></div></div></div></div>`);
 const props=make('section','dzProps'),info=document.createElement('div');
 const cube=make('div','dzCube','<div class="box"><div class="spin"></div></div><div class="side"></div>'),dims=make('div','dzDims');
 desk.setAttribute('aria-label','모양 주머니');props.setAttribute('aria-label','고른 도형');
 props.append(info,tools);
 view.after(dims,cube,desk,props);
 const get=s=>desk.querySelector(s),head=get('header'),drawer=get('#dzDrawer'),mine=get('#dzMine');
 get('#dzLibrary').append(library);
 const small=matchMedia('(max-width:900px)');
 let state={};
 try{state=JSON.parse(localStorage.dzPouch||'{}');}catch{}
 function remember(){
   try{localStorage.dzPouch=JSON.stringify(state);}catch{}
 }
 function toolbarBottom(){return Math.max(56,topbar.offsetHeight+16);}
 function moveDesk(x,y){
   desk.style.left=Math.max(0,Math.min(x,main.clientWidth-desk.offsetWidth))+'px';
   desk.style.top=Math.max(toolbarBottom(),Math.min(y,main.clientHeight-desk.offsetHeight))+'px';
 }
 function fit(){
   for(const e of [desk,props,cube,document.getElementById('dzWin')])e?.style.setProperty('--toolsTop',toolbarBottom()+'px');
   if(!desk.offsetWidth||small.matches)return;
   if(state.x!=null)moveDesk(state.x,state.y);
   if(!state.fold&&desk.style.width){state.w=desk.offsetWidth;state.h=desk.offsetHeight;remember();}
 }
 if(state.w){desk.style.width=state.w+'px';desk.style.height=state.h+'px';}
 for(const e of [topbar,desk,main])new ResizeObserver(fit).observe(e);
 head.onpointerdown=e=>{
   if(small.matches||e.target!==head)return;
   const x=e.clientX-desk.offsetLeft,y=e.clientY-desk.offsetTop;
   head.setPointerCapture(e.pointerId);
   head.onpointermove=e=>{moveDesk(e.clientX-x,e.clientY-y);state.x=desk.offsetLeft;state.y=desk.offsetTop;};
   head.onlostpointercapture=()=>{head.onpointermove=null;remember();};
 };
 head.ondblclick=e=>{
   if(e.target!==head)return;
   state={fold:state.fold};desk.style.cssText='';fit();remember();
 };
 function button(el,text,fn,title=text,id){
   const b=document.createElement('button');
   b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);
   if(id)b.dataset.dz=id;
   b.onclick=fn;el.append(b);return b;
 }
 function fold(){
   desk.classList.toggle('fold',!!state.fold);
   foldButton.textContent=state.fold?'▢':'─';remember();
 }
 const undoButton=button(head,'↶',()=>restore(false),'되돌리기 Ctrl+Z','undo');
 const redoButton=button(head,'↷',()=>restore(true),'다시 하기 Ctrl+Shift+Z','redo');
 const foldButton=button(head,'─',()=>{state.fold=!state.fold;fold();},'주머니 접기 / 펴기');
 fold();
 const chosen=o=>d.selection.includes(o.id)&&!o.locked&&!o.hidden;
 const selected=()=>d.objects.filter(chosen);
 const movable=()=>selected().filter(o=>o.type!=='blade');
 const tip=()=>d.objects[0].params.points.reduce((a,b)=>a[1]<b[1]?a:b);
 const expanded=new Set();
 const members=o=>o.group?d.objects.filter(p=>p.group===o.group):[o];
 const leaders=list=>list.filter(o=>members(o)[0]===o);
 const boundsOf=list=>G.bounds(DesignGen.join(list.flatMap(p=>DesignShapes.shells(p))));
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
 function clone(list,mirror,shift){
   const groups=new Map();
   const copies=list.map(o=>{
     const c=DesignDoc.copy({...d,objects:[o]}).objects[0];
     c.id=DesignDoc.object(o.type).id;if(!/ 복사$/.test(c.name))c.name+=' 복사';
     if(o.group){
       if(!groups.has(o.group))groups.set(o.group,'g'+c.id);
       c.group=groups.get(o.group);
     }
     if(mirror){c.pos[0]=2*mount.origin[0]-o.pos[0];c.mirror=!o.mirror;}
     else c.pos[0]+=shift;
     return c;
   });
   if(copies.length){d.objects.push(...copies);d.selection=copies.map(o=>o.id);refresh();}
 }
 const duplicate=mirror=>clone(movable(),mirror,Math.max(d.snap,2));
 let clipboard=[];
 function copy(){clipboard=DesignDoc.copy({...d,objects:movable()}).objects;}
 function paste(){clone(clipboard,false,3);clipboard=DesignDoc.copy({...d,objects:movable()}).objects;}
 function remove(){
   if(!movable().length)return;
   d.objects=d.objects.filter(o=>!chosen(o)||o.type==='blade');d.selection=[];refresh();
 }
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
 let plane=null,picking=false;
 function place(items,center=false){
   const target=plane||{point:new T.Vector3(),normal:new T.Vector3(0,0,1)};
   DesignPlane.attach(items,target,center).forEach((pose,i)=>Object.assign(items[i],pose));
 }
 function placeNew(o){if(plane)place([o],true);else if(o.type!=='stl')o.pos[2]=o.size[2]/2;}      // 바닥에 반쯤 묻혀 나왔다
 function drop(){
   if(!movable().length)return;
   for(const o of leaders(movable()))place(members(o));
   refresh();
 }
 /* 여러 개를 고르면 서로 맞추고, 하나면 다리(서보 자리·날)에 맞춘다 */
 function align(k,side){
   const list=leaders(movable());
   if(!list.length)return;
   const blade=boundsOfBlade(),ref=list.length>1?boundsOf(movable()):
     {min:blade.min,max:blade.max,center:[mount.origin[0],blade.center[1],blade.center[2]]};
   for(const o of list){
     const b=boundsOf(members(o)),key=side<0?'min':side>0?'max':'center';
     for(const p of members(o))if(!p.locked)p.pos[k]+=ref[key][k]-b[key][k];
   }
   refresh();
 }
 function boundsOfBlade(){
   const o=d.objects[0],half=o.size.map(v=>v/2);
   return {min:o.pos.map((v,k)=>v-half[k]),max:o.pos.map((v,k)=>v+half[k]),center:o.pos};
 }
 /* ── 위 단추 묶음 ── */
 function grp(id){
   const e=document.createElement('div');e.className='grp dzBar';if(id)e.id=id;topbar.append(e);return e;
 }
 const barEdit=grp('dzEditBar'),barPlane=grp('dzPlaneBar'),barMore=grp('dzMoreBar'),barFlat=grp('dzFlatBar');
 function pop(parent,label,id){
   const e=document.createElement('details');e.className='dzPop';e.id=id;
   e.innerHTML='<summary></summary><div></div>';e.firstChild.textContent=label;parent.append(e);
   document.addEventListener('pointerdown',x=>{if(!e.contains(x.target))e.open=false;});
   return e;
 }
 const copyButton=button(barEdit,'⧉ 복제',()=>duplicate(false),'복제 Ctrl+D','duplicate');
 const deleteButton=button(barEdit,'🗑 삭제',remove,'삭제 Delete','delete');
 const groupButton=button(barEdit,'🔗 그룹',()=>group(false),'그룹 Ctrl+G','group');
 const freeButton=button(barEdit,'🔗 풀기',()=>group(true),'그룹 풀기 Ctrl+Shift+G','ungroup');
 const mirrorButton=button(barEdit,'🪞 거울',()=>duplicate(true),'좌우 거울 복제 — 반대쪽에 하나 더 만들어요','mirror-copy');
 const alignPop=pop(barEdit,'📏 정렬 ▾','dzAlign'),cells=document.createElement('div');
 cells.className='cells';alignPop.lastChild.append(cells);
 for(const [k,names] of [[0,['왼쪽','가운데','오른쪽']],[1,['날 끝','중간','위쪽']],[2,['바닥','속 가운데','윗면']]])
   names.forEach((name,i)=>button(cells,name,()=>align(k,i-1),name+' 맞추기'));
 alignPop.lastChild.append('하나만 고르면 다리에 맞추고, 여러 개를 고르면 서로 맞춰요.');
 const pick=button(barPlane,'🎯 작업 평면',()=>{picking=!picking;buttons();},'작업 평면 — 도형을 붙일 면을 골라요 (W)','workplane');
 const attachButton=button(barPlane,'면에 붙이기',drop,'고른 도형을 작업 평면(없으면 바닥)에 붙이기 (D)','to-workplane');
 const reset=button(barPlane,'✕',()=>setPlane(null),'작업 평면 해제(바닥으로)','reset-workplane');
 const more=pop(barMore,'⋯','dzMore');more.firstChild.title='보기 설정';more.lastChild.append(settings);
 const snap=document.createElement('select');
 for(const n of [.1,.5,1,5])snap.add(new Option(n+' mm',n));
 snap.setAttribute('aria-label','스냅 간격');snap.title='끌 때 이 간격으로 딱딱 붙어요';
 barMore.prepend(Object.assign(document.createElement('b'),{textContent:'스냅'}),snap);
 snap.onchange=()=>{d.snap=+snap.value;refresh();};
 button(barFlat,'↶ 되돌리기',()=>restore(false),'되돌리기 Ctrl+Z');button(barFlat,'↷ 다시 하기',()=>restore(true),'다시 하기 Ctrl+Shift+Z');
 /* ── 주머니: 갈래와 도형 ── */
 const cubeIcon='<path d="M3 9l13-6 13 6v14l-13 7-13-7Z"/><path class="light" d="M3 9l13-6 13 6-13 7Z"/><path class="shade" d="M16 16l13-7v14l-13 7Z"/>';
 const relief=path=>`<path class="shade" transform="translate(0 3)" d="${path}"/><path class="light" d="${path}"/>`;
 const leg=path=>`<path class="shade" transform="translate(1.5 1)" d="${path}"/><path d="${path}"/><path class="light" d="M9 2h14v8H9Z"/>`;
 const ICONS={
   box:cubeIcon,
   cyl:'<path d="M5 8h22v16a11 5 0 0 1-22 0Z"/><path class="shade" d="M21 8h6v16q0 3-6 4Z"/><ellipse class="light" cx="16" cy="8" rx="11" ry="5"/>',
   sphere:'<circle class="shade" cx="16" cy="16" r="14"/><circle cx="14" cy="14" r="12"/><ellipse class="light" cx="10" cy="10" rx="4" ry="3"/>',
   half:'<path class="shade" d="M2 20a14 14 0 0 1 28 0Z"/><path d="M2 20a13 13 0 0 1 24-7l-3 7Z"/><ellipse class="light" cx="16" cy="21" rx="14" ry="5"/>',
   cone:'<path d="M16 2L3 24a13 5 0 0 0 26 0Z"/><path class="shade" d="M16 2l13 22q0 3-8 5Z"/><path class="light" d="M16 2L6 23l4 2Z"/>',
   wedge:'<path d="M3 9l11-6 15 19-11 7-15-6Z"/><path class="light" d="M3 9l11-6 15 19-11 7Z"/><path class="shade" d="M3 9l15 20-15-6Z"/>',
   ribs:'<path class="shade" d="M4 9h24v4H4zM4 18h24v4H4zM4 27h24v3H4z"/><path class="light" d="M4 5h24v4H4zM4 14h24v4H4zM4 23h24v4H4z"/>',
   star:relief('M16 2l4 8 10 1-7 7 2 9-9-5-9 5 2-9-7-7 10-1Z'),
   heart:relief('M16 27C12 23 2 17 2 10A8 8 0 0 1 16 6A8 8 0 0 1 30 10C30 17 20 23 16 27Z'),
   hex:relief('M9 3h14l7 12-7 12H9L2 15Z'),
   bolt:relief('M15 2h11l-9 10h9L9 28l5-12H6Z'),
   ring:'<ellipse class="line shade" cx="16" cy="18" rx="11" ry="8" stroke-width="6"/><ellipse class="line light" cx="16" cy="15" rx="11" ry="8" stroke-width="6"/>',
   pad:'<path d="M2 14h28v5a14 6 0 0 1-28 0Z"/><ellipse class="light" cx="16" cy="14" rx="14" ry="6"/>',
   claw:'<path d="M9 2h14L16 30Z"/><path class="shade" d="M18 2h5l-7 28Z"/><path class="light" d="M9 2h5l2 28Z"/>',
   bumps:'<path class="shade" d="M1 24a5 5 0 0 1 10 0ZM11 24a5 5 0 0 1 10 0ZM21 24a5 5 0 0 1 10 0Z"/><path class="light" d="M2 23a4 4 0 0 1 7-2ZM12 23a4 4 0 0 1 7-2ZM22 23a4 4 0 0 1 7-2Z"/><path d="M1 24h30v4H1Z"/>',
   stl:'<path d="M5 3h15l7 7v19H5Z"/><path class="light" d="M20 3v7h7Z"/><path class="shade" d="M10 16h12v3H10zM10 22h12v3H10z"/>',
   blade:leg('M9 8h14l-3 6-9 16-2-3Z'),
   p0:leg('M9 8h14L13 30H9Z'),p1:leg('M9 8h14q-1 12-9 22-4-1-3-4 4-9-2-18Z'),p2:leg('M9 8h14l-3 17q-4 5-8 0Z'),
   p3:leg('M9 8h14l-3 9 6 12H6l6-12Z'),p4:leg('M9 8h14l-7 12 5 9q-12 1-11-10Z')
 };
 const icon=(name,extra='')=>`<svg class="dzIcon${extra}" viewBox="0 0 32 32" aria-hidden="true">${ICONS[name]||cubeIcon}</svg>`;
 const COLORS={base:'#6fb6ff',foot:'#63dfb2',deco:'#ff9fd3',hole:'#b9c6dc',blade:'#ffc872',file:'#c3b0ff'};
 const footTypes=['ribs'],kindOf=o=>o.hole?'hole':o.type==='blade'?'blade':o.type==='stl'?'file':
   o.kind||(footTypes.includes(o.type)?'foot':DesignDoc.decorations[o.type]?'deco':'base');
 function shape(type,size,params={},more={}){
   const [x,y]=tip();
   return Object.assign(DesignDoc.object(type,[x+1.5,y+3,0],size,params),more);
 }
 const flatDeco=type=>()=>[shape(type,[12,12,6])];
 const SETS={
   base:{icon:'🧊',name:'기본',hint:'눌러서 꺼내거나, 끌어서 판 위에 놓아요.',tiles:[
     ['box','상자',()=>[shape('box',[8,8,6])]],['cyl','원기둥',()=>[shape('cyl',[8,8,6])]],['sphere','구',()=>[shape('sphere',[8,8,8])]],
     ['half','반구',()=>[shape('sphere',[8,8,6],{half:true},{name:'반구'})]],['cone','원뿔',()=>[shape('cone',[8,8,8])]],['wedge','쐐기',()=>[shape('wedge',[8,8,6])]]]},
   foot:{icon:'🐾',name:'발끝',hint:'바닥에 닿는 날 끝에 붙는 모양이에요. 덜 미끄러지는지 실험해 봐요.',tiles:[
     ['ribs','가로 결',()=>[shape('ribs',[6,1,2],{count:3,spacing:2})]],
     ['pad','넓은 발',()=>[shape('cyl',[16,16,3],{},{name:'넓은 발',kind:'foot'})],[0,2]],
     ['claw','발톱',()=>[shape('cone',[5,5,10],{},{name:'발톱',kind:'foot',rot:[90,0,0],tipY:-4})]],
     ['bumps','돌기 셋',()=>{const g='g'+DesignDoc.object('group').id;return [-4,0,4].map((dx,i)=>shape('sphere',[3,3,3],{},{name:'돌기 '+(i+1),kind:'foot',group:g,dx}));}],
     ['half','둥근 발',()=>[shape('sphere',[9,9,6],{},{name:'둥근 발',kind:'foot'})]],
     ['wedge','뒤꿈치',()=>[shape('wedge',[6,10,4],{},{name:'뒤꿈치',kind:'foot'})]]]},
   deco:{icon:'⭐',name:'꾸미기',hint:'우리 모둠만의 표시를 붙여요.',tiles:Object.entries(DesignDoc.decorations).map(([k,n])=>[k,n,flatDeco(k)])},
   hole:{icon:'⭕',name:'구멍',hint:'겹친 곳을 파내요. 서보 자리는 팔 수 없어요.',tiles:
     [['cyl','둥근 구멍',[5,5,12]],['box','네모 구멍',[5,5,12]],['hex','육각 구멍',[6,6,12]],['star','별 구멍',[8,8,12]],['heart','하트 구멍',[8,8,12]],['wedge','쐐기 구멍',[6,6,12]]]
       .map(([k,n,s])=>[k,n,()=>[shape(k,s,{},{name:n,hole:true})]])},
   blade:{icon:'🦿',name:'날 모양',hint:'다리의 뼈대예요. 고른 뒤 «윤곽 고치기»로 내 모양을 그려요.',tiles:[]},
   file:{icon:'📂',name:'가져오기',hint:'',tiles:[]}
 };
 let category='base';
 const cats=get('#dzCats');
 for(const [k,set] of Object.entries(SETS)){
   const b=button(cats,set.icon+' '+set.name,()=>openCategory(k),set.name+' 도형','cat-'+k);
   b.style.setProperty('--cat',COLORS[k]);
 }
 function spawn(tile,at){
   const list=tile[2](),[x,y]=tip(),same=d.objects.filter(o=>o.type===list[0].type).length;
   for(const o of list){
     o.pos[0]+=o.dx||0;o.pos[1]+=o.tipY||0;
     if(!at)o.pos[0]+=same%4*1.5;      // 같은 것을 여러 번 눌러도 겹쳐 숨지 않게
     delete o.dx;delete o.tipY;
     if(plane)continue;
     o.pos[2]=0;o.pos[2]=o.hole?0:-boundsOf([o]).min[2];
     if(o.hole)o.pos[2]=d.thickness/2;
   }
   if(plane)place(list,true);
   d.objects.push(...list);d.selection=list.map(o=>o.id);
   return list;
 }
 function openCategory(k){
   category=k;
   for(const b of cats.children)b.setAttribute('aria-pressed',b.dataset.dz==='cat-'+k);
   const set=SETS[k];
   drawer.replaceChildren();drawer.style.setProperty('--cat',COLORS[k]);
   get('#dzHint').textContent=set.hint;get('#dzHint').hidden=!set.hint;
   get('#dzLibrary').hidden=k!=='file';drawer.hidden=k==='file';
   for(const tile of set.tiles){
     const b=button(drawer,'',()=>{if(b.dataset.dragged){delete b.dataset.dragged;return;}spawn(tile);refresh();},tile[1]+' 추가',(k==='hole'?'hole-':'')+tile[0]);
     b.innerHTML=icon(tile[0],k==='hole'?' hole':'')+'<span></span>';b.lastChild.textContent=tile[1];
     dragOut(b,tile);
   }
   if(k==='blade'){
     presets.forEach((name,i)=>{
       const b=button(drawer,'',()=>{setPreset(i);d.selection=[d.objects[0].id];refresh();},name+'로 바꾸기','preset-'+i);
       b.innerHTML=icon('p'+i)+'<span></span>';b.lastChild.textContent=name;b.style.cursor='pointer';
     });
     button(drawer,'✏️ 윤곽 고치기',()=>toggle.click(),'날의 윤곽을 점으로 고치기','edit-outline').className='wide';
   }
 }
 // 틴커캐드처럼 주머니에서 끌어다 판 위에 놓는다
 function dragOut(b,tile){
   let from=null,list=null;
   b.onpointerdown=e=>{if(e.button)return;delete b.dataset.dragged;from=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId);};
   b.onpointermove=e=>{
     if(!from||!active||flat)return;
     if(!list){
       if(Math.hypot(e.clientX-from[0],e.clientY-from[1])<8)return;
       const r=desk.getBoundingClientRect(),v=view.getBoundingClientRect();
       if(e.clientX<v.left||e.clientX>v.right||e.clientY<v.top||e.clientY>v.bottom)return;
       if(e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom)return;
       list=spawn(tile,true);b.dataset.dragged='1';
     }
     const p=planePoint(e,plane?plane.point.z:0);
     if(!p)return;
     const c=boundsOf(list).center,round=n=>Math.round(n/d.snap)*d.snap;
     const shift=[round(p.x-c[0]),round(p.y-c[1])];
     for(const o of list){o.pos[0]+=shift[0];o.pos[1]+=shift[1];}
     refresh(true);
   };
   const end=cancel=>{
     from=null;if(!list)return;
     if(cancel){d.objects=d.objects.filter(o=>!list.includes(o));d.selection=[];}
     list=null;refresh();
   };
   b.onpointerup=()=>{end(false);};
   b.onpointercancel=()=>end(true);
 }
 openCategory('base');
 const reveal=button(mine.firstElementChild,'👁 모두 보이기',showAll,'숨긴 도형 모두 보이기 (Alt+H)','show-all');
 function buttons(){
   const count=d.objects.filter(o=>o.hidden).length,many=movable();
   reveal.hidden=!count;
   pick.setAttribute('aria-pressed',picking);
   pick.textContent=picking?'🎯 면을 눌러요':'🎯 작업 평면';
   reset.hidden=!plane;
   attachButton.disabled=!many.length||many.some(o=>members(o).some(p=>!chosen(p)));
   attachButton.textContent=plane?'면에 붙이기':'바닥에 붙이기';
   const one=many.length>1&&many[0].group&&many.every(o=>o.group===many[0].group);      // 그룹 하나만 골랐으면 «그룹» 자리에 «그룹 풀기»
   groupButton.disabled=many.length<2;groupButton.hidden=!!one;freeButton.hidden=!one;
   undoButton.disabled=!history.past.length;redoButton.disabled=!history.future.length;
   copyButton.disabled=deleteButton.disabled=mirrorButton.disabled=!many.length;
   alignPop.classList.toggle('off',!many.length);if(!many.length)alignPop.open=false;
 }
 /* ── 보기: 방향 상자 ── */
 const aspectPad=()=>{
   const side=desk.offsetWidth?desk:document.getElementById('dzWin');      // 왼쪽 창이 가린 너비
   return !side?.offsetWidth||small.matches||side.classList.contains('fold')||side.offsetLeft>=main.clientWidth*.2?0:Math.min(main.clientWidth*.6,side.offsetLeft+side.offsetWidth);
 };
 function look(dir,list){
   const b=list||(parts.length?G.bounds(DesignGen.join(parts.map(p=>p.mesh))):null);
   if(!b)return;
   controls.target.set(...b.center);
   cam.position.copy(controls.target).add(dir.clone().normalize().multiplyScalar(300));
   controls.update();cam.updateMatrixWorld();
   const span=[0,1].map(i=>new T.Vector3().setFromMatrixColumn(cam.matrixWorld,i).toArray()
     .reduce((s,v,k)=>s+Math.abs(v)*b.size[k],0));
   const wide=(cam.right-cam.left)*Math.max(.35,1-aspectPad()/(main.clientWidth||1));
   cam.zoom=Math.min(2.2,.74*Math.min(wide/span[0],2*cam.top/span[1]));cam.updateProjectionMatrix();
   if(parts.length)render(parts,true);      // 손잡이 크기를 새 배율에 맞춘다
 }
 const home=()=>look(new T.Vector3(1,-1.25,1.15));
 const spin=cube.querySelector('.spin'),side=cube.querySelector('.side');
 for(const [name,label,dir,css] of [['위','위에서 보기',[0,0,1],''],['밑','밑에서 보기',[0,0,-1],'rotateX(180deg)'],
   ['앞','앞에서 보기',[0,-1,.00001],'rotateX(-90deg)'],['뒤','뒤에서 보기',[0,1,.00001],'rotateZ(180deg) rotateX(-90deg)'],
   ['오른','옆에서 보기',[1,0,.00001],'rotateZ(-90deg) rotateX(-90deg)'],['왼','왼쪽에서 보기',[-1,0,.00001],'rotateZ(90deg) rotateX(-90deg)']])
   button(spin,name,()=>look(new T.Vector3(...dir)),label).style.transform=css+' translateZ(31px)';
 button(side,'🏠',home,'처음 보는 방향으로 (F)','view-home');
 const zoom=f=>{cam.zoom=Math.max(.1,Math.min(100,cam.zoom*f));cam.updateProjectionMatrix();if(parts.length)render(parts,true);};
 button(side,'＋',()=>zoom(1.25),'확대');button(side,'－',()=>zoom(.8),'축소');
 const lastTurn=new T.Quaternion(9,9,9,9),turn=new T.Matrix4();
 function tick(){
   if(!cube.hidden&&!lastTurn.equals(cam.quaternion)){
     lastTurn.copy(cam.quaternion);
     const e=turn.makeRotationFromQuaternion(cam.quaternion.clone().invert()).elements.slice();
     for(const i of [1,4,6,9])e[i]*=-1;
     spin.style.transform='matrix3d('+e.map(v=>+v.toFixed(5)).join()+')';
   }
   placeDims();
 }
 /* 고른 도형 옆에 크기를 바로 보여 주고, 누르면 숫자로 고친다 */
 let sized=null;
 const dimButtons=[0,1,2].map(k=>{
   const b=button(dims,'',()=>{
     const o=sized?.o;if(!o||sized.group)return;
     const input=document.createElement('input');input.type='number';input.step='any';input.value=+o.size[k].toFixed(2);
     input.setAttribute('aria-label',['가로','세로','높이'][k]+' 고치기');input.style.transform=b.style.transform;
     dims.append(input);input.focus();input.select();
     let done=false;
     const end=ok=>{
       if(done)return;done=true;input.remove();
       const v=+input.value;
       if(ok&&v>0&&v<=1000&&d.objects.includes(o)&&Math.abs(v-o.size[k])>1e-6){const low=clearance(o);o.size[k]=v;if(k===2&&o.type!=='stl')setClearance(o,low);refresh();}
     };
     input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')end(true);if(e.key==='Escape')end(false);};
     input.onblur=()=>end(true);
   },['가로','세로','높이'][k]+' — 눌러서 고쳐요');
   b.hidden=true;return b;
 });
 function placeDims(){
   const w=view.clientWidth,h=view.clientHeight,v=new T.Vector3();
   const screen=(x,y,z)=>{v.set(x,y,z).applyMatrix4(sized.matrix).project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2];};
   if(dims.hidden)return;
   dimButtons.forEach((b,k)=>{
     b.hidden=!sized;if(!sized)return;
     const s=sized.size.map(n=>n/2),mid=screen(0,0,0),ends=[-1,1].map(t=>{const a=[0,0,0];a[k]=t*s[k];return screen(...a);});
     if(Math.hypot(ends[0][0]-ends[1][0],ends[0][1]-ends[1][1])<9){b.hidden=true;return;}      // 그 방향에서 똑바로 보면 숨긴다
     let best=null;
     for(const p of [-1,1])for(const q of [-1,1]){
       if(k<2&&q>0)continue;
       const at=k===0?[0,p*s[1],q*s[2]]:k===1?[p*s[0],0,q*s[2]]:[p*s[0],q*s[1],0];
       const [x,y]=screen(...at),far=Math.hypot(x-mid[0],y-mid[1])+(k<2?y*.02:-x*.02);
       if(!best||far>best[0])best=[far,x,y];
     }
     const len=Math.hypot(best[1]-mid[0],best[2]-mid[1])||1,push=22;
     b.textContent=+sized.size[k].toFixed(1)+' mm';b.disabled=sized.group;
     b.style.transform=`translate(${(best[1]+(best[1]-mid[0])/len*push).toFixed(1)}px,${(best[2]+(best[2]-mid[1])/len*push).toFixed(1)}px) translate(-50%,-50%)`;
   });
 }
 // 돌린 도형은 실제 가장 낮은 점으로 잰다
 const clearance=o=>o.type==='group'?o.pos[2]-o.size[2]/2:G.bounds(DesignGen.join(DesignShapes.shells(o))).min[2];
 function setClearance(o,mm){
   o.pos[2]+=Math.max(0,mm)-clearance(o);
 }
 /* 내가 만든 모양이 아닌 것들: 서보모터·뒷부품·원래 다리 그림자를 보이거나 숨긴다 */
 const PARTS=[['[data-dz="show-servo"]','서보모터'],['[data-dz="show-servo-back"]','뒷부품'],['#shadowG','원래 다리 그림자']];
 const partOn=q=>settings.querySelector(q).checked;
 function showPart(q,on){for(const e of [].concat(q))settings.querySelector(e).checked=on;update();}
 function partRow(q,name){
   const row=document.createElement('div'),label=document.createElement('span');
   row.className='row part'+(partOn(q)?'':' off');label.textContent=name;row.append(label);
   button(row,partOn(q)?'👁':'🙈',()=>showPart(q,!partOn(q)),name+(partOn(q)?' 숨기기':' 보이기'),'part-'+PARTS.findIndex(p=>p[0]===q));
   return row;
 }
 const both=PARTS.slice(0,2).map(p=>p[0]);
 const partsButton=button(barMore,'',()=>showPart(both,!both.some(partOn)),'','parts');
 barMore.prepend(partsButton);
 let partState='';
 world.userData.partsChanged=()=>{
   const on=both.some(partOn),now=PARTS.map(p=>partOn(p[0])).join();
   if(now===partState)return;
   partState=now;
   partsButton.textContent=on?'🔩 부품 숨기기':'🔩 부품 보이기';partsButton.setAttribute('aria-pressed',!on);
   partsButton.title=on?'서보모터와 뒷부품을 숨기고 내 다리만 봐요':'서보모터와 뒷부품을 다시 보여요';partsButton.setAttribute('aria-label',partsButton.title);
   mine.querySelectorAll('.row.part').forEach((row,i)=>row.replaceWith(partRow(...PARTS[i])));
 };
 function properties(){
   const list=get('.list');
   list.replaceChildren();info.replaceChildren();snap.value=d.snap;
   function rowFor(o,header,inner){
     const items=header?members(o):[o],open=expanded.has(o.group);
     const row=document.createElement('div');list.append(row);
     row.className='row'+(chosen(o)?' on':'')+(inner?' in':'')+(o.hidden?' off':'');
     row.style.setProperty('--cat',COLORS[kindOf(o)]);
     if(header)button(row,open?'▾':'▸',()=>{if(open)expanded.delete(o.group);else expanded.add(o.group);properties();},'그룹 펼치기 / 접기');
     const label=header?'그룹 '+items.length+'개':o.name;
     const b=button(row,'',e=>select(o,e.shiftKey),label+' 고르기');
     b.className='name';b.innerHTML=icon(o.type==='sphere'&&o.params.half?'half':o.type,o.hole?' hole':'')+'<span></span>';b.lastChild.textContent=label;
     b.disabled=!!(o.hidden||o.locked);b.setAttribute('aria-pressed',chosen(o));
     for(const [key,mark,title] of [['hidden',o.hidden?'🙈':'👁','보이기 또는 숨기기'],['locked',o.locked?'🔒':'🔓','잠금 또는 풀기']])
       button(row,mark,()=>{
         const targets=key==='hidden'?members(o):items,value=!o[key];
         for(const p of targets)p[key]=value;
         d.selection=d.selection.filter(id=>!targets.some(p=>p.id===id));refresh();
       },label+' '+title);
   }
   for(const p of leaders(d.objects)){
     rowFor(p,!!p.group);
     if(p.group&&expanded.has(p.group))for(const q of members(p))rowFor(q,false,true);
   }
   const fixed=document.createElement('div');fixed.className='fixed';fixed.textContent='🔩 서보 자리와 나사 구멍은 고정이에요';list.append(fixed);
   for(const [id,name] of PARTS)list.append(partRow(id,name));
   const o=selected().at(-1);
   props.hidden=!active||!flat&&!o;props.classList.toggle('outline',flat);
   if(!o||flat)return;
   props.style.setProperty('--cat',COLORS[kindOf(o)]);
   const items=members(o),title=document.createElement('div');title.className='title';info.append(title);
   title.innerHTML=icon(o.type==='sphere'&&o.params.half?'half':o.type,o.hole?' hole':'');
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
   function numbers(heading,cells){
     const box=document.createElement('div');box.className='nums';info.append(box);
     box.append(Object.assign(document.createElement('b'),{textContent:heading}));
     for(const [caption,name,value,set] of cells){
       const label=document.createElement('label');label.textContent=caption;box.append(label);
       field(label,name,+value.toFixed(2),set);
     }
   }
   const row=()=>{const e=document.createElement('div');e.className='more';info.append(e);return e;};
   if(o.group)title.append('그룹 '+items.length+'개');
   else field(title,'이름',o.name,v=>o.name=v,'text');
   if(o.type==='blade'){
     const size=boundsOfBlade();
     info.append('길이 '+(size.max[1]-size.min[1]).toFixed(1)+' mm · 두께 '+d.thickness.toFixed(1)+' mm');
     const e=row();
     button(e,'✏️ 윤곽 고치기',()=>toggle.click(),'날의 윤곽을 점으로 고치기').className='pri';
     button(e,'다른 날 모양',()=>{state.fold=false;fold();openCategory('blade');});
     return;
   }
   const seg=document.createElement('div'),solid=items.every(p=>!p.hole);seg.className='seg';info.append(seg);
   for(const [name,value] of [['🧊 단단하게',false],['⭕ 구멍',true]])
     button(seg,name,()=>{for(const p of members(o))p.hole=value;refresh();},value?'구멍으로 바꾸기':'단단하게 바꾸기').setAttribute('aria-pressed',solid!==value);
   if(o.group){
     const b=boundsOf(items);
     numbers('위치 mm',b.center.map((v,k)=>['XYZ'[k],'그룹 위치 '+'XYZ'[k],v,n=>{for(const p of members(o))if(!p.locked)p.pos[k]+=n-v;}]));
     info.append('크기 '+b.size.map(n=>n.toFixed(1)).join(' × ')+' mm');
     if(items.some(p=>p.locked))info.append(document.createElement('br'),'🔒 잠근 도형은 움직이지 않아요');
   }else{
     numbers('크기 mm',o.size.map((v,k)=>[['가로','세로','높이'][k],'크기 mm'+'XYZ'[k],v,n=>o.size[k]=Math.max(.1,n)]));
     const stl=o.type==='stl';
     numbers('위치 mm',o.pos.map((v,k)=>k===2&&!stl?['바닥에서','바닥에서 높이 (mm)',clearance(o),n=>setClearance(o,n)]:['XYZ'[k],'위치 mm'+'XYZ'[k],v,n=>o.pos[k]=n]));
     if(!stl)numbers('회전 °',o.rot.map((v,k)=>['XYZ'[k]+'축','회전 °'+'XYZ'[k],v,n=>o.rot[k]=n]));
     if(stl){
       numbers('크기 한꺼번에',[['확대 %','현재 크기 대비 확대 (%)',100,n=>{if(n>0)o.size=o.size.map(v=>v*n/100);}]]);
       const e=row();
       button(e,'180° 돌리기',()=>{o.rot[2]=(o.rot[2]+180)%360;refresh();});
       button(e,'좌우 뒤집기',()=>{o.mirror=!o.mirror;refresh();});
       button(e,'다시 맞추기',()=>{o.size=o.params.baseSize.slice();o.pos=o.params.origin.slice();o.rot=[0,0,0];o.mirror=false;refresh();});
     }else if(!o.params.vertices&&o.type==='ribs')numbers('결',[
       ['개수','개수',o.params.count,n=>o.params.count=Math.max(1,Math.min(30,Math.round(n)))],
       ['간격','간격',o.params.spacing,n=>o.params.spacing=Math.max(.1,n)]]);
   }
   const caption=document.createElement('label'),ghost=document.createElement('input');
   ghost.type='checkbox';ghost.dataset.dz='transparent';ghost.setAttribute('aria-label','투명하게 보기');
   ghost.checked=items.every(p=>p.ghost);ghost.indeterminate=!ghost.checked&&items.some(p=>p.ghost);
   ghost.onchange=()=>{for(const p of items)p.ghost=ghost.checked;refresh();};
   caption.append(ghost,' 투명하게 보기');info.append(caption);
   const e=row();
   if(o.type==='sphere'&&!o.params.vertices&&!o.group)button(e,o.params.half?'구로 바꾸기':'반구로 바꾸기',()=>{o.params.half=!o.params.half;refresh();});
   button(e,'👁 숨기기',hide,'숨기기 (H)','hide');
 }
 /* ── 3D 바닥: 로봇이 서 있는 격자와 같은 모양 위에 작업판을 깐다 ── */
 const grid=new T.Group(),overlay=new T.Group();
 world.add(grid,overlay);
 const PLATE={x0:-116,x1:-16,y0:-30,y1:90},plateMid=[(PLATE.x0+PLATE.x1)/2,(PLATE.y0+PLATE.y1)/2];
 const floor=new T.GridHelper(400,40,0x3a4560,0x2c3446);floor.rotation.x=Math.PI/2;floor.position.set(plateMid[0],plateMid[1],-.12);grid.add(floor);
 const sheet=new T.Mesh(new T.PlaneGeometry(PLATE.x1-PLATE.x0,PLATE.y1-PLATE.y0),
   new T.MeshBasicMaterial({color:0x33507f,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}));
 sheet.position.set(plateMid[0],plateMid[1],-.08);grid.add(sheet);
 const board=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshBasicMaterial({
   color:0xff2fd0,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 const lattice=new T.GridHelper(100,20,0xff00b8,0xff7be5);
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
 function line(group,coords,color,dashed=false,opacity=1){
   const material=dashed?new T.LineDashedMaterial({color,dashSize:1,gapSize:.6,depthTest:false}):new T.LineBasicMaterial({color,transparent:opacity<1,opacity});
   const path=new T.Line(new T.BufferGeometry().setFromPoints(coords.map(a=>new T.Vector3(...a))),material);
   if(dashed){path.computeLineDistances();path.renderOrder=10;material.transparent=true;}
   group.add(path);
 }
 function text(group,words,x,y,height,align='center',color='#9fb3d9'){
   const c=document.createElement('canvas'),ctx=c.getContext('2d'),font='600 44px sans-serif';
   ctx.font=font;c.width=Math.ceil(ctx.measureText(words).width)+8;c.height=56;
   ctx.font=font;ctx.fillStyle=color;ctx.textBaseline='middle';ctx.fillText(words,4,30);
   const w=height*c.width/c.height,m=new T.Mesh(new T.PlaneGeometry(w,height),
     new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
   m.position.set(x+(align==='left'?w/2:align==='right'?-w/2:0),y,-.05);group.add(m);
 }
 for(let y=PLATE.y0;y<=PLATE.y1;y+=5)line(grid,[[PLATE.x0,y,-.06],[PLATE.x1,y,-.06]],y%10?0x35486e:0x4c66a0,false,y%10?.5:.8);
 for(let x=PLATE.x0;x<=PLATE.x1;x+=5)line(grid,[[x,PLATE.y0,-.06],[x,PLATE.y1,-.06]],(x-PLATE.x0)%10?0x35486e:0x4c66a0,false,(x-PLATE.x0)%10?.5:.8);
 line(grid,[[PLATE.x0,PLATE.y0,0],[PLATE.x1,PLATE.y0,0],[PLATE.x1,PLATE.y1,0],[PLATE.x0,PLATE.y1,0],[PLATE.x0,PLATE.y0,0]],0x7fa4ff);
 text(grid,'작업판 · 작은 한 칸 5 mm',PLATE.x1,PLATE.y0-5,5,'right');
 for(const loop of [mount.win,...DesignCheck.holes(mount)])
   line(grid,[...loop.points,loop.points[0]].map(([x,y])=>[x,y,mount.top+.1]),0xff6b6b,true);
 let active=false,flat=false,parts=[],hits=[],handles=[],seen=false;
 function show(on,outline,visible=true){
   const changed=active!==on;
   active=on;flat=outline;
   desk.hidden=!on||outline;dims.hidden=!on||outline;cube.hidden=!visible||outline;
   for(const e of [barEdit,barPlane])e.hidden=!on||outline;
   barMore.hidden=!visible||outline;snap.hidden=snap.previousElementSibling.hidden=!on;
   barFlat.hidden=!on||!outline;tools.hidden=!outline;
   grid.visible=overlay.visible=!outline;
   if(!on||outline)picking=false;
   if(changed&&parts.length)render(parts,true);
   buttons();properties();fit();
 }
 function openFiles(){state.fold=false;fold();openCategory('file');}
 function render(next,preview=false){
   parts=next;sized=null;
   overlay.children.slice().forEach(m=>{
     overlay.remove(m);
     if(m.isSprite)m.material.map.dispose();
     else m.geometry.dispose();
     m.material.dispose();
   });
   hits=[];handles=[];world.userData.edit=[];
   for(const {mesh,o,bad} of parts){
     const color=!o?0xadb7c5:bad?0xff2339:COLORS[kindOf(o)];
     const m=model(mesh,color,2);overlay.add(m);world.userData.edit.push(m);
     if(active&&chosen(o||{})&&!bad)m.material.emissive.setHex(0x0c1a2c);
     if(o&&o.type!=='blade'&&!o.hole){
       m.userData.shapeOpacity=o.ghost ? .45 : 1;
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
   const firsts=active?leaders(selected()):[];
   for(const first of firsts){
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
       // 도형은 돌린 뒤 뒤집는다. Three.js 는 뒤집은 뒤 돌리니 회전도 거울에 비춘 값으로 바꾼다
       if(o.mirror){const q=frame.quaternion;q.set(q.x,-q.y,-q.z,q.w);frame.scale.x=-1;}
     }
     const box=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...size)),new T.LineBasicMaterial({color:0x7fd0ff}));
     box.applyMatrix4((frame.updateMatrix(),frame.matrix));
     overlay.add(box);
     if(!editable)continue;
     if(firsts.length===1)sized={o:first,size,matrix:frame.matrix.clone(),group:!!first.group||size[1]!==o.size[1]};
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
   if(active&&builtZoom&&!drag&&Math.abs(cam.zoom/builtZoom-1)>.03)render(parts);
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
 angleLabel.style.cssText='position:fixed;pointer-events:none;z-index:100;background:#141a2b;border:1px solid #4a5d94;color:white;padding:4px 9px;border-radius:6px';
 angleLabel.hidden=true;view.after(angleLabel);
 // 고리를 거의 옆에서 볼 때는 평면 교점 대신 가로 이동량을 쓴다.
 function ringVector({axis,center}){
   if(Math.abs(ray.ray.direction.dot(axis))<.12)return null;
   const plane=new T.Plane().setFromNormalAndCoplanarPoint(axis,center);
   return ray.ray.intersectPlane(plane,new T.Vector3())?.sub(center);
 }
 let drag,band=null;
 // 빈 곳을 끌면 네모 안에 걸린 도형을 한꺼번에 고른다
 function bandSelect(){
   const w=view.clientWidth,h=view.clientHeight,ids=[],{x0,x1,y0,y1}=band.box;
   for(const {o,mesh} of parts){
     if(!o||o.locked||o.hidden||ids.includes(o.id))continue;
     const {min,max}=G.bounds(mesh),xs=[],ys=[];
     for(let i=0;i<8;i++){
       const v=new T.Vector3(i&1?max[0]:min[0],i&2?max[1]:min[1],i&4?max[2]:min[2]).project(cam);
       xs.push((v.x+1)*w/2);ys.push((1-v.y)*h/2);
     }
     if(Math.max(...xs)>x0&&Math.min(...xs)<x1&&Math.max(...ys)>y0&&Math.min(...ys)<y1)ids.push(...members(o).map(p=>p.id));
   }
   d.selection=[...new Set([...(band.keep||[]),...ids])];history.select();render(parts);
 }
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
   if(!o){
     const keep=e.shiftKey?d.selection.slice():[];
     if(!e.shiftKey)select(null);
     if(e.pointerType==='mouse'){
       document.activeElement?.blur?.();
       const r=view.getBoundingClientRect(),el=document.createElement('div');el.id='dzMarquee';el.hidden=true;view.after(el);
       band={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top,el,keep};view.setPointerCapture(e.pointerId);
     }
     return;
   }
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
   if(band?.id===e.pointerId){
     const r=view.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
     const box=band.box={x0:Math.min(x,band.x),x1:Math.max(x,band.x),y0:Math.min(y,band.y),y1:Math.max(y,band.y)};
     band.el.hidden=box.x1-box.x0+box.y1-box.y0<6;
     band.el.style.cssText=`left:${box.x0}px;top:${box.y0}px;width:${box.x1-box.x0}px;height:${box.y1-box.y0}px`;
     return;
   }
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
       const field=props.querySelector('[aria-label="회전 °'+'XYZ'[k]+'"]');
       if(field)field.value=+v.toFixed(3);
     });
     drag.moved=true;refresh(true);return;
   }
   const round=n=>Math.round(n/d.snap)*d.snap;
   for(const [o,initial] of objects){
     const dz=(y-e.clientY)*2*cam.top/(cam.zoom*view.clientHeight);
     if(h?.lift){
       if(o.group)o.pos[2]=initial.pos[2]+Math.max(-clearance(h.object),round(dz));
       else{o.pos[2]=initial.pos[2];setClearance(o,clearance(o)+round(dz));}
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
   if(band?.id===e.pointerId){
     band.el.remove();
     if(band.box&&!band.el.hidden)bandSelect();
     band=null;return;
   }
   if(drag?.id!==e.pointerId)return;
   angleLabel.hidden=true;
   const moved=drag.moved,turning=drag.h?.axis;
   drag=null;if(moved)refresh();else if(turning)render(parts,true);
 });
 window.addEventListener('keydown',e=>{
   if(document.body.dataset.mode!=='design'||drag||band||e.defaultPrevented||e.isComposing||
     e.target.isContentEditable||e.target.closest?.('textarea,dialog,#pouch,input:not([type=range]):not([type=checkbox]):not([type=button])')||document.querySelector('dialog[open]'))return;
   const field=e.target.closest?.('select,input[type=range]');  // 목록·슬라이더에 초점이 있어도 지우기는 되게(화살표는 그 칸이 쓴다)
   const key=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
   const delta={arrowleft:[0,-1],arrowright:[0,1],arrowup:[1,1],arrowdown:[1,-1],pageup:[2,1],pagedown:[2,-1]}[key];
   let action;
   if(ctrl&&['z','y'].includes(key))action=()=>restore(key==='y'||e.shiftKey);
   else if(active&&!flat){
     if(!ctrl&&(key==='h'||e.code==='KeyH')&&!e.target.closest?.('input,select'))action=e.altKey?showAll:hide;
     else if(ctrl&&(key==='c'||e.code==='KeyC')&&movable().length&&!String(getSelection()))action=copy;
     else if(ctrl&&(key==='v'||e.code==='KeyV')&&clipboard.length)action=paste;
     else if(!ctrl&&!e.altKey&&!field&&e.code==='KeyW')action=()=>pick.click();
     else if(!ctrl&&!e.altKey&&!field&&e.code==='KeyD')action=()=>{if(!attachButton.disabled)drop();};
     else if(!ctrl&&!e.altKey&&!field&&e.code==='KeyF')action=home;
     else if(key==='escape'&&(picking||d.selection.length))action=()=>{if(picking){picking=false;buttons();}else select(null);};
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
 /* ① 에서 보던 자리: 점검·출력 장면이 화면을 옮긴 뒤 돌아와도 그대로 */
 let spot=null;
 scene.keepView=()=>{spot={p:cam.position.clone(),t:controls.target.clone(),z:cam.zoom};};
 scene.backView=()=>{
   if(!spot)return;
   cam.position.copy(spot.p);controls.target.copy(spot.t);cam.zoom=spot.z;spot=null;
   cam.updateProjectionMatrix();controls.update();if(parts.length)render(parts,true);
 };
 scene.pad=aspectPad;scene.look=look;scene.layers={overlay,grid};scene.colorOf=o=>o?COLORS[kindOf(o)]:0xadb7c5;
 scene.tick=()=>{
   if(!seen&&parts.length&&desk.offsetWidth){seen=true;home();}      // 탭을 처음 열 때 비스듬히 본다
   tick();
 };
 return {show,render,buttons,placeNew,openFiles,clearPlane:()=>setPlane(null)};
}
