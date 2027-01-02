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
function DesignEditor({scene,view,d,gen,history,mount,tools,toggle,refresh,restore,bend,library,settings,presets,setPreset}){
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
 #dzDrawer button[aria-pressed=true]{border:2px solid var(--cat);background:color-mix(in srgb,var(--cat) 28%,#161e30);font-weight:700}
 #dzDrawer button.wide{grid-column:1/-1;min-height:36px;display:block;cursor:pointer;touch-action:auto}
 .dzIcon{width:36px;height:36px;pointer-events:none;fill:var(--cat)}
 .dzIcon .light{fill:color-mix(in srgb,var(--cat) 52%,white)}.dzIcon .shade{fill:color-mix(in srgb,var(--cat) 66%,#0a1020)}
 .dzIcon .line{fill:none;stroke:var(--cat)}.dzIcon .line.light{stroke:color-mix(in srgb,var(--cat) 52%,white)}.dzIcon .line.shade{stroke:color-mix(in srgb,var(--cat) 66%,#0a1020)}
 .dzIcon.hole{opacity:.8;stroke:#e8ecf5;stroke-width:.7}
 #dzDrawer .tag{grid-column:1/-1;display:grid;gap:7px}
 #dzDrawer .tag input{width:100%;box-sizing:border-box;padding:8px;font-size:16px;font-weight:700;text-align:center;border:2px solid var(--cat);border-radius:8px;background:#0f1726;color:#fff}
 #dzDrawer .tag.no input{border-color:#ff6b6b}
 #dzDrawer .tag output{white-space:pre-line;font-size:12px;color:#cfe0ff}#dzDrawer .tag.no output{color:#ffb0b0}
 #dzDrawer .tag button{display:block;min-height:30px;padding:4px 6px;cursor:pointer}#dzDrawer .tag button[hidden]{display:none}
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
 #dzMine small{font-weight:400;color:#9fb0cd}#dzMine>div:first-child b{white-space:nowrap}#dzMine{container-type:inline-size}@container (max-width:190px){#dzMine small i{display:none}#dzMine .row button.name .dzIcon{display:none}}
 #dzProps{position:absolute;right:10px;top:var(--toolsTop,56px);z-index:9;box-sizing:border-box;width:248px;max-height:calc(100% - var(--toolsTop,56px) - 200px);overflow:auto;padding:9px 11px;background:#171c28f2;border:1px solid #3a4560;border-radius:10px;box-shadow:0 4px 14px #0007;font-size:13px;line-height:1.5;color:#e8ecf5}
 #dzProps.outline{max-height:calc(100% - var(--toolsTop,56px) - 90px)}
 #dzProps .title .min{flex:none;padding:2px 8px}#dzProps .title .bin{flex:none;margin-left:auto;padding:4px 6px;line-height:0;color:#ffb3b3;background:none}#dzProps .title .bin:hover{background:#6b2730;color:#fff}
 .ln{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;vertical-align:-4px}.ln .fill{fill:currentColor;stroke:none}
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
 #dzProps .mini{margin-top:3px;flex-wrap:nowrap}#dzProps .mini button{flex:1 1 0;padding:2px 0;font-size:11.5px;min-height:0}
 #dzProps .last{align-items:center;padding-top:7px;border-top:1px solid #2f3b57}#dzProps .last label{flex:1 0 auto;font-size:12.5px}
 #dzProps .spot{margin-bottom:7px;border:1px solid #2f3b57;border-radius:7px}#dzProps .spot summary{padding:4px 8px;color:#a9b8d4;font-size:12px;cursor:pointer}#dzProps .spot .nums{margin:2px 8px 7px}
 #dzProps article{margin:0;padding:0;border:0;background:none}
 #bar .dzBar{position:relative}
 #bar .dzBar button,#bar .dzBar summary{white-space:nowrap}
 #bar .dzBar button .ln+span{margin-left:6px}#bar .dzBar summary i{margin-left:4px;font-style:normal;font-size:11px}
 #bar .dzBar label{display:flex;align-items:center;gap:5px;color:#cfdcf5}
 #bar .dzBar [data-tip]{position:relative}
 #bar .dzBar [data-tip]::after{content:attr(data-tip);position:absolute;z-index:40;top:calc(100% + 9px);left:50%;transform:translateX(-50%);width:max-content;max-width:230px;padding:6px 10px;border:1px solid #6b8cc7;border-radius:8px;background:#101828;color:#e8ecf5;font-size:12.5px;font-weight:500;line-height:1.5;white-space:pre-line;text-align:left;box-shadow:0 4px 12px #0009;opacity:0;visibility:hidden;pointer-events:none}
 #bar .dzBar [data-tip]:hover::after,#bar .dzBar [data-tip]:focus-visible::after{opacity:1;visibility:visible;transition:opacity .12s .15s}
 #bar .dzBar [data-tip]::first-line{font-weight:700}#bar #dzMoreBar [data-tip]::after{left:auto;right:0;transform:none}
 #bar .dzPop[open]>summary::after{display:none}
 #bar .dzBar button:disabled{opacity:1;color:#e8ecf559;cursor:default}
 #bar .dzBar button[aria-pressed=true]{background:#2a5a96;border-color:#7fb8ff}
 #bar .dzPop{position:relative}
 #bar .dzPop>summary{list-style:none;cursor:pointer;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:#2a3242;font-size:13px;line-height:20px}
 #bar .dzPop>summary::-webkit-details-marker{display:none}
 #bar .dzPop[open]>summary{background:#344e72;border-color:#80b1f5}
 #bar .dzPop.off>summary{color:#e8ecf559;cursor:default}
 #bar .dzPop>div{position:absolute;z-index:30;top:calc(100% + 8px);left:0;width:236px;padding:10px;border:1px solid #526688;border-radius:8px;background:#1c2638;box-shadow:0 4px 12px #0009;font-size:13px;line-height:1.5;color:#e8ecf5}
 #bar .dzPop .cells{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:7px}
 #bar #dzMore>div{left:auto;right:0}
 #bar .dzSnap{display:flex;align-items:center;gap:4px}#bar .dzSnap[hidden]{display:none}#bar .dzSnap.off select{opacity:.45}
 #bar #dzMore label{display:block;margin:7px 0;white-space:nowrap}#bar #dzMore label[hidden]{display:none}#dzMore input[type=range]{display:block;width:100%;margin-top:3px}
 #dzCube{position:absolute;right:18px;bottom:calc(var(--dzFlow,60px) + 24px);z-index:8;display:flex;align-items:flex-end;gap:10px}
 #dzCube .box{width:62px;height:62px;perspective:260px;margin:12px}
 #dzCube .box,#dzCube .spin button{cursor:grab;touch-action:none}#dzCube .box.held,#dzCube .box.held button{cursor:grabbing}
 #dzCube .spin{position:relative;width:100%;height:100%;transform-style:preserve-3d}
 #dzCube .spin button{position:absolute;inset:0;padding:0;border:1px solid #6b82b5;border-radius:5px;background:#26324ee8;color:#dbe6ff;font-size:15px;font-weight:700;backface-visibility:hidden}
 #dzCube .spin button:hover{background:#4f9cff;color:#fff}
 #dzCube .side{display:grid;gap:4px}#dzCube .side button{width:32px;height:30px;padding:0;font-size:15px;background:#1f2430eb}
 #bar #dzFlip>div{width:max-content}#bar #dzFlip [data-dz=mirror-copy]{width:100%;padding:6px}
 #bar :is(#dzAlign,#dzFlip) p{margin:0 0 6px}#bar :is(#dzAlign,#dzFlip) p i{display:inline-block;width:10px;height:10px;margin-right:3px;border-radius:50%;background:#ff4545}#bar :is(#dzAlign,#dzFlip) p i+i{background:#24d66b}#bar :is(#dzAlign,#dzFlip) p i+i+i{background:#398aff}#bar :is(#dzAlign,#dzFlip) p b{display:inline-block;width:14px;height:10px;border:2px solid #ffd23c;vertical-align:-1px}
 #bar #dzAlign [data-dz=to-workplane]{width:100%;margin-top:8px;padding:6px}
 #bar .dzPop button.key:not(:focus-visible){position:absolute;width:1px;height:1px;padding:0;clip-path:inset(50%);pointer-events:none}
 #bar .dzPop button.key:focus-visible{display:block;width:100%;outline:2px solid #ffd23c}
 #bar #dzLook>div{width:158px;padding:6px;display:grid;gap:3px}
 #bar #dzLook>div button,#bar #dzLook>div button[aria-pressed=true]{width:100%;padding:5px 8px;border-color:transparent;background:none;text-align:left;font-size:13px}
 #bar #dzLook>div button:hover{background:#33456a}#bar #dzLook>div button[aria-pressed=false]:not([data-dz=parts]){color:#8f9bb5}
 #bar #dzLook [data-dz=parts]{border-bottom:1px solid #41527a!important;border-radius:6px 6px 0 0;font-weight:700}
 #bar #dzLook.some>summary{border-color:#7fb8ff;background:#2a5a96}
 #dzProps .smooth{display:grid;gap:2px;margin-top:7px}#dzProps .smooth input{width:100%}
 #dzProps .foot small{display:block;margin:6px 0;padding:6px 9px;border-radius:7px;background:#17362c;color:#c9f3e0;font-size:12.5px;line-height:1.45}#dzProps .foot button{width:100%;margin-top:8px}
 #dzProps .rep{margin-top:9px;padding-top:7px;border-top:1px solid #2f3b57}#dzProps .rep>b{color:#a9b8d4;font-size:12px;font-weight:400}#dzProps .rep .wide{width:100%;margin-top:7px}
 #dzProps .ways{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:4px}#dzProps .ways button{display:grid;justify-items:center;padding:3px 0 4px;font-size:11px;line-height:1.2}#dzProps .ways button[aria-pressed=true]{background:#2a5a96;border-color:#7fb8ff;font-weight:700}
 #dzProps .ways svg{width:36px;height:28px;fill:#8fb8ee;stroke:#172033;stroke-width:.8}#dzProps .ways svg>:first-child{fill:#ffc872}
 @media(prefers-reduced-motion:no-preference){#dzProps .ways button:hover svg>*{animation:dzPopIn 1.2s calc(var(--i)*.13s) both}}@keyframes dzPopIn{0%{opacity:0;transform:translateY(3px)}25%,100%{opacity:1;transform:none}}
 #dzProps .words{display:grid;gap:4px;margin:7px 0;font-weight:700}#dzProps .words input{box-sizing:border-box;width:100%;min-height:38px;padding:4px 9px;border:2px solid #7fb8ff;border-radius:8px;background:#fff;color:#111;font-size:18px}
 #dzDims{position:absolute;inset:0;z-index:7;overflow:hidden;pointer-events:none}
 #dzDims button,#dzDims input{position:absolute;left:0;top:0;box-sizing:border-box;min-width:0;padding:1px 6px;border:1px solid #7fb8ff;border-radius:6px;background:#141a2be8;color:#fff;font-size:12px;line-height:18px;pointer-events:auto}
 #dzBend{position:absolute;left:0;top:0;display:flex;align-items:center;gap:7px;padding:5px 9px;border:2px solid #ffb76b;border-radius:16px;background:#33220f;color:#ffe2b8;font-size:13px;line-height:18px;white-space:nowrap;cursor:ew-resize;touch-action:none;user-select:none;pointer-events:auto}
 #dzBend[hidden]{display:none}#dzBend i{font-style:normal;color:#ffb76b}#dzBend:hover,#dzBend.on{background:#7a4a12;color:#fff}#dzBend:focus-visible{outline:2px solid #fff}.dzCarrying #dzBend{display:none}
 @media(prefers-reduced-motion:no-preference){#dzBend:hover i{animation:dzSway .7s ease-in-out infinite alternate}#dzBend:hover i:last-child{animation-direction:alternate-reverse}}@keyframes dzSway{to{transform:translateX(-3px)}}
 #dzDims button:disabled{border-color:#53668d;pointer-events:none}
 #dzDims input{width:62px;background:#fff;color:#111;z-index:1}
 #dzAngle b{display:block;font-size:20px;line-height:1.2}#dzAngle small{color:#b9c8e6;font-size:11.5px}
 #dzCarry{position:fixed;z-index:120;display:flex;align-items:center;gap:7px;padding:4px 10px 4px 6px;border:1px solid #7fb8ff;border-radius:9px;background:#141a2bf0;color:#e8ecf5;font-size:13px;line-height:1.35;pointer-events:none}#dzCarry[hidden]{display:none}#dzCarry small{display:block;color:#9fb0cd}
 #dzCarry.over .dzIcon{display:none}#dzCarry.over{padding-left:10px;opacity:.85}.dzCarrying #dzView{cursor:copy}.dzCarrying #dzDims,.dzCarrying #dzProps{visibility:hidden}.dzCarrying #dzDims *{pointer-events:none}
 #dzAlarm{position:absolute;z-index:19;transform:translate(-50%,calc(-100% - 20px));width:max-content;max-width:290px;padding:9px 14px;border:2px solid #ff6b6b;border-radius:10px;background:#5b1420f2;color:#fff;text-align:center;pointer-events:none;box-shadow:0 5px 16px #000a}
 #dzAlarm[hidden],body:not([data-mode=design]) #dzAlarm{display:none}#dzAlarm b{display:block;font-size:15.5px}#dzAlarm small{color:#ffd7d2;font-size:12.5px}
 #dzAlarm::after{content:'';position:absolute;left:50%;bottom:-11px;margin-left:-10px;border:10px solid transparent;border-top-color:#ff6b6b;border-bottom:0}
 @media(prefers-reduced-motion:no-preference){#dzAlarm{animation:dzWarn .35s ease-out 2}}@keyframes dzWarn{50%{transform:translate(-50%,calc(-100% - 26px)) scale(1.05)}}
 #dzMarquee{position:absolute;z-index:7;border:1px dashed #7fb8ff;background:#4f9cff22;pointer-events:none}
 @media(max-width:900px){
  #main #dzDesk{inset:auto 0 calc(var(--dzFlow,60px) + 14px)!important;width:100%!important;max-width:100%;height:36%!important;min-height:0;resize:none}
  #main #dzDesk.fold{height:auto!important}
  #dzCats button{min-height:32px}#dzWork{overflow:auto}#dzDrawer{grid-template-columns:repeat(6,minmax(0,1fr))}#dzMine{flex:none}#dzMine .list{overflow:visible}
  #dzProps{width:200px;max-height:calc(64% - var(--toolsTop,56px) - var(--dzFlow,60px) - 24px)}#dzCube{bottom:auto;right:auto;left:10px;top:var(--toolsTop,56px)}#dzCube .box{display:none}#dzCube{align-items:flex-start}
 }
 /* 휴대폰(세로): 주머니를 3D 아래 칸으로 내린다 — 코드 주머니와 같은 방식 */
 #side #dzDesk{position:relative!important;inset:auto!important;width:100%!important;max-width:none;height:330px!important;min-width:0;min-height:0;margin:0 0 9px;resize:none;box-shadow:none}
 @media(max-width:900px) and (orientation:portrait){#dzCube{flex-direction:row-reverse;gap:0}#dzCube .box{display:block;margin:0;transform:scale(.66);transform-origin:0 0;translate:8px 6px}}
 #side #dzProps{position:relative;inset:auto;width:100%;max-height:none;margin:0 0 9px;box-shadow:none}
 #side #dzDesk.fold{height:auto!important}#side #dzDrawer{grid-template-columns:repeat(3,minmax(0,1fr))}#side #dzDesk>header{cursor:default}
`;
 document.head.append(style);
 const desk=make('section','dzDesk',`<header title="끌어서 옮겨요 · 두 번 누르면 제자리로"><span>🧰 모양 주머니</span></header>
 <div class="inside"><div id="dzCats"></div><div id="dzWork"><div id="dzDrawer"></div><p id="dzHint"></p><div id="dzLibrary" hidden></div>
 <div id="dzMine"><div><b>🦿 내 다리</b><small title="서보모터가 끼워지는 흰 부분과 나사 구멍은 바꿀 수 없어요">🔒 <i style="font-style:normal">서보 자리 고정</i></small></div><div class="list"></div></div></div></div>`);
 const props=make('section','dzProps'),info=document.createElement('div');
 const cube=make('div','dzCube','<div class="box"><div class="spin"></div></div><div class="side"></div>'),dims=make('div','dzDims');
 desk.setAttribute('aria-label','모양 주머니');props.setAttribute('aria-label','고른 도형');
 props.append(info,tools);
 view.after(dims,cube,desk,props);
 const stacked=matchMedia('(max-width:900px) and (orientation:portrait)');
 const seatDesk=()=>{
   const win=document.getElementById('dzWin'),list=[desk,props,win].filter(Boolean);      // 폰에서는 고른 모양 창도 3D 아래로 — 3D 위에 두면 눌려서 한 줄만 보였다
   if(stacked.matches)document.getElementById('designPanel').prepend(...list);else cube.after(...list);
 };
 stacked.addEventListener('change',()=>{seatDesk();setTimeout(()=>{if(parts.length&&view.offsetWidth)home();},300);});seatDesk();setTimeout(seatDesk,0);      // 점검 창은 뒤에 만들어진다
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
   state={fold:state.fold,off:state.off};desk.style.cssText='';fit();remember();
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
 const selectable=o=>!o.hidden&&(!o.locked||!!o.group);
 const chosen=o=>d.selection.includes(o.id)&&selectable(o);
 const selected=()=>d.objects.filter(chosen);
 const tip=()=>d.objects[0].params.points.reduce((a,b)=>a[1]<b[1]?a:b);
 const expanded=new Set();
 const members=o=>o.group?d.objects.filter(p=>p.group===o.group):[o];
 const locked=o=>members(o).some(p=>p.locked);
 const movable=()=>selected().filter(o=>o.type!=='blade'&&!locked(o));
 const leaders=list=>{const seen=new Set();return list.filter(o=>!o.group||!seen.has(o.group)&&seen.add(o.group));};
 const boundsOf=list=>G.bounds(DesignGen.join(list.flatMap(p=>DesignShapes.shells(p))));
 function group(clear){
   if(flat)return;
   // 뼈대는 서보 자리에 붙어 못 움직인다. 같이 묶으면 다른 모양까지 못 움직이게 되니 빼고, 까닭을 알려 준다
   const blade=!clear&&chosen(d.objects[0]),ids=designGroup(movable(),clear,DesignDoc.object('group').id);
   if(blade&&movable().length)toast(ids?'🔗 뼈대만 빼고 묶었어요. 뼈대는 닿기만 하면 저절로 한 몸이에요':'🦿 뼈대는 묶지 않아도 돼요. 닿아 있으면 저절로 한 몸으로 뽑혀요');
   if(ids){d.selection=ids;refresh();}
 }
 function select(o,shift){
   anchor=null;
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
/* ── 거울 ── 고른 것을 그 자리에서 뒤집는다. k: 0 좌우, 1 앞뒤, 2 위아래 */
 // 뒤집어도 똑같은 모양인지: 꼭짓점을 비춰 봤을 때 모두 제 짝이 있는지 본다
 function evenOn(list,k){
   const meshes=[false,true].map(hole=>DesignGen.join(list.filter(o=>!!o.hole===hole).flatMap(o=>DesignShapes.shells(o))));
   const b=G.bounds(DesignGen.join(meshes)),cell=v=>Math.round(v*50);
   for(const m of meshes){
     const near=new Set();
     for(let i=0;i<m.length;i+=3)near.add([0,1,2].map(j=>cell(m[i+j])).join());
     for(let i=0;i<m.length;i+=3){
       const p=[0,1,2].map(j=>cell(j===k?b.min[k]+b.max[k]-m[i+j]:m[i+j]));
       let found=false;
       for(let n=0;n<27&&!found;n++)found=near.has([p[0]+n%3-1,p[1]+(n/3|0)%3-1,p[2]+(n/9|0)-1].join());
       if(!found)return false;
     }
   }
   return true;
 }
 function singles(o,preview=false){
   return DesignShapes.poses(o).map((q,i)=>{
     const c=DesignDoc.copy({...d,objects:[o]}).objects[0];delete c.params.rep;
     if(i&&!preview){c.id=DesignDoc.object(o.type).id;c.name=o.name+' '+(i+1);}
     c.pos=q.pos.slice();c.rot=q.rot.slice();if(o.mirror)c.pos[0]=2*o.pos[0]-c.pos[0];
     return c;
   });
 }
 // 저장하는 뒤집기는 좌우뿐이라, 앞뒤·위아래는 «좌우 뒤집기 + 반 바퀴»로 나타낸다. 짝이 맞는 모양은 자리만 비춘다
 function flipped(o,k,mid){
   const next={...o,pos:o.pos.slice()},b=boundsOf([o]);
   if(!evenOn([o],k)){
     next.mirror=!o.mirror;
     if(k&&!(k===1&&o.params.rep?.way==='o'&&DesignShapes.repeats(o)))      // 짝수 고리는 반 바퀴 건너편에 짝이 있다
       next.rot=designRotate(T,o,new T.Vector3(),new T.Vector3().setComponent(3-k,1),180,false).rot.map(v=>+v.toFixed(6)||0);
   }
   const now=boundsOf([next]);
   for(let j=0;j<3;j++)next.pos[j]+=(j===k?2*mid-b.max[j]:b.min[j])-now.min[j];
   return next;
 }
 function flipAll(k,preview=false){
   const list=movable(),mid=boundsOf(list).center[k];
   return list.map(o=>{
     const ring=k===1&&o.params.rep?.way==='o'&&DesignShapes.repeats(o);
     const items=ring&&DesignShapes.poses(o).length%2?singles(o,preview):[o];
     return [o,items.map(p=>flipped(p,k,mid))];
   });
 }
 function flip(k){
   const list=movable();if(!list.length)return;
   if(evenOn(list,k))return toast('🪞 '+FLIPS[k]+'를 해도 똑같은 모양이에요');
   for(const [o,items] of flipAll(k)){
     d.objects.splice(d.objects.indexOf(o),1,...items);
     d.selection.push(...items.slice(1).map(p=>p.id));
   }
   hint=null;refresh();
 }
 const duplicate=mirror=>clone(movable(),mirror,Math.max(d.snap,2));
 let clipboard=[];
 function copy(){clipboard=DesignDoc.copy({...d,objects:movable()}).objects;}
 function paste(){clone(clipboard,false,3);clipboard=DesignDoc.copy({...d,objects:movable()}).objects;}
 function remove(){
   const list=movable();if(!list.length)return;
   d.objects=d.objects.filter(o=>!list.includes(o));d.selection=[];refresh();
 }
 function hide(){
   if(!selected().length)return;
   for(const o of selected())if(!locked(o))o.hidden=true;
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
 /* ── 정렬 ── 기준은 가만히 있고 나머지가 맞춰 움직인다.
    기준: 누른 모양 → 없으면 뼈대(하나만 골랐거나 뼈대도 같이 골랐을 때) → 고른 것 전체. 뼈대는 언제나 안 움직인다 */
 let anchor=null,hint=null;
 function aligned(){
   const key=anchor&&d.objects.find(o=>o.id===anchor),all=leaders(movable()),stay=key&&key.type!=='blade'?members(key):[];
   const list=all.filter(o=>!stay.includes(o)),blade=boundsOfBlade();
   const ref=stay.length?boundsOf(stay):all.length>1&&!key&&!chosen(d.objects[0])?boundsOf(movable()):
     {min:blade.min,max:blade.max,center:[mount.origin[0],blade.center[1],blade.center[2]]};
   return {list,ref};
 }
 const alignShift=(o,ref,k,side)=>{
   const key=side<0?'min':side>0?'max':'center',b=boundsOf(members(o)),by=ref[key][k]-b[key][k];
   return k===2&&members(o).some(p=>!p.hole)?Math.max(by,-b.min[2]):by;      // 바닥 아래로는 내려가지 않는다 (구멍은 뚫고 지나가도 된다)
 };
 function align(k,side){
   const {list,ref}=aligned();
   if(!list.length)return;
   for(const o of list){const by=alignShift(o,ref,k,side);for(const p of members(o))p.pos[k]+=by;}
   hint=null;refresh();document.dispatchEvent(new Event('design-align'));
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
   e.firstChild.addEventListener('click',x=>{if(e.classList.contains('off'))x.preventDefault();});
   /* 펼친 메뉴는 3D 화면 안으로 밀어 넣고, 다른 창보다 앞에 둔다 — 좁은 화면에서 가장자리가 잘리고 아래 막대에 가렸다 (공통검토 #490·#491) */
   const fitPop=()=>{
     topbar.classList.toggle('dzPopOpen',!!topbar.querySelector('.dzPop[open]'));
     const p=e.lastChild;p.style.translate=p.style.maxHeight=p.style.overflowY='';
     if(!e.open)return;
     const r=p.getBoundingClientRect(),m=main.getBoundingClientRect(),dx=r.left<m.left+4?m.left+4-r.left:Math.min(0,m.right-4-r.right);
     if(dx)p.style.translate=Math.round(dx)+'px 0';
     if(r.bottom>m.bottom-4){p.style.maxHeight=Math.max(120,Math.floor(m.bottom-r.top-4))+'px';p.style.overflowY='auto';}
   };
   e.addEventListener('toggle',fitPop);addEventListener('resize',fitPop);
   document.addEventListener('pointerdown',x=>{if(!e.contains(x.target)&&!((id==='dzAlign'||id==='dzFlip')&&x.target.closest?.('#dzView,#dzCube')))e.open=false;});      // 정렬은 3D 의 점을 누르는 동안 열려 있다
   return e;
 }
 /* 단추는 색 없는 선 그림만 두고, 이름·단축키·쓰는 법은 마우스를 올리면 나온다 */
 const LINES={
   copy:'<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M4.5 13H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v.5"/>',
   group:'<rect x="3" y="3" width="9" height="9" rx="1"/><circle cx="12.5" cy="12.5" r="4.5"/><path class="fill" d="M12 8.03V12H8.03A4.5 4.5 0 0 1 12 8.03Z"/>',
   ungroup:'<rect x="2" y="2" width="7" height="7" rx="1"/><circle cx="14" cy="14" r="4"/><path d="M12 5h3m0 0V8M5 12v3m0 0h3"/>',
   mirror:'<path d="M8 4v12H2.5Z"/><path d="M12 4v12h5.500Z"/><path d="M10 2v2.500m0 2V9m0 2v2.500m0 2V18" stroke-width="1.200"/>',
   align:'<path d="M3 2v16"/><rect x="6" y="4" width="11" height="4" rx="1"/><rect x="6" y="12" width="7" height="4" rx="1"/>',
   plane:'<path d="M6 11h12l-4 6H2Z"/><path d="M8.300 11l-4 6M13.700 11l-4 6" stroke-width=".9"/><path d="M11 2v5.500m0 0L8.700 5.200M11 7.500l2.300-2.300"/>',
   ruler:'<rect x="1.500" y="6.500" width="17" height="7" rx="1"/><path d="M5 6.500v3M8.300 6.500v4M11.700 6.500v3M15 6.500v4"/>',
   snap:'<path d="M4 3v7a6 6 0 0 0 12 0V3h-4v7a2 2 0 0 1-4 0V3Z"/><path d="M4 6.500h4M12 6.500h4"/>',
   eye:'<path d="M1.500 10S4.500 4.500 10 4.500 18.500 10 18.500 10 15.500 15.500 10 15.500 1.500 10 1.500 10Z"/><circle cx="10" cy="10" r="2.500"/>',
   eyeOff:'<path d="M1.500 10S4.500 4.500 10 4.500 18.500 10 18.500 10 15.500 15.500 10 15.500 1.500 10 1.500 10Z"/><path d="M3.500 17l13-14"/>',
   trash:'<path d="M3 5.500h14M7.500 5.500V3h5v2.500M5 5.500l1 12h8l1-12M8.300 8.500v6M11.700 8.500v6"/>'
 };
 const drawn=(k,after='')=>'<svg class="ln" viewBox="0 0 20 20" aria-hidden="true">'+LINES[k]+'</svg>'+after;
 function explain(b,name,words){b.dataset.tip=name+(words?'\n'+words:'');b.setAttribute('aria-label',name);b.removeAttribute('title');}
 function lineButton(parent,icon,fn,id,name,words){const b=button(parent,'',fn,name,id);b.innerHTML=drawn(icon);explain(b,name,words);return b;}
 const copyButton=lineButton(barEdit,'copy',()=>duplicate(false),'duplicate');
 const groupButton=lineButton(barEdit,'group',()=>group(false),'group');
 const freeButton=lineButton(barEdit,'ungroup',()=>group(true),'ungroup','그룹 풀기 · Ctrl+Shift+G','묶은 모양을 다시 따로 써요');
 const flipPop=pop(barEdit,'','dzFlip');
 flipPop.lastChild.innerHTML='<p><i></i><i></i><i></i> 화살표를 누르면 뒤집혀요</p>';
 flipPop.firstChild.innerHTML=drawn('mirror','<i>▾</i>');
 const mirrorButton=button(flipPop.lastChild,'⧉ 반대쪽에 하나 더',()=>duplicate(true),'다리 반대쪽 같은 자리에 뒤집힌 모양을 하나 더 만들기','mirror-copy');
 const alignPop=pop(barEdit,'','dzAlign');
 const SIDES=[['왼쪽 끝','좌우 가운데','오른쪽 끝'],['발끝 쪽','앞뒤 가운데','서보 쪽'],['아랫면','높이 가운데','윗면']];
 alignPop.lastChild.innerHTML='<p><i></i><i></i><i></i> 색 점을 누르면 줄이 맞아요</p><p><b></b> 노란 테두리가 기준이에요. 다른 모양을 누르면 기준이 바뀌어요</p>';
 for(const [pop,other] of [[alignPop,flipPop],[flipPop,alignPop]])pop.addEventListener('toggle',()=>{
   if(pop.open){picking=false;other.open=false;}
   anchor=hint=null;angleLabel.hidden=true;view.style.cursor='';if(parts.length)render(parts);
 });
 const pick=lineButton(barPlane,'plane',()=>{picking=!picking;if(picking)alignPop.open=flipPop.open=false;buttons();},'workplane','작업 평면 · W','모양을 붙일 면을 골라요. 비스듬한 면에도 붙일 수 있어요');
 alignPop.firstChild.innerHTML=drawn('align','<i>▾</i>');
 const attachButton=button(alignPop.lastChild,'면에 붙이기',drop,'고른 도형을 작업 평면(없으면 바닥)에 붙이기 (D)','to-workplane');
 const gaugeButton=lineButton(barPlane,'ruler',()=>{hands.gauge();buttons();},'measure','재기 · M','두 곳을 차례로 누르면 거리를 알려 줘요');
 const reset=button(barPlane,'✕',()=>setPlane(null),'작업 평면 해제(바닥으로)','reset-workplane');
 const lookPop=pop(barMore,'','dzLook');explain(lookPop.firstChild,'보기','서보모터·부품·원래 다리를 숨기거나 보여요');
 const more=pop(barMore,'⋯','dzMore');explain(more.firstChild,'보기 설정','비치는 정도와 자른 면을 바꿔요');more.lastChild.append(settings);
 const snap=document.createElement('select');
 for(const n of [.1,.5,1,5])snap.add(new Option(n+' mm',n));
 snap.setAttribute('aria-label','스냅 간격');
 /* 자석(스냅): 누르면 켜고 끈다. 끄면 0.01 mm 로 두어 자유롭게 움직인다 */
 const FREE=.01;let step1=1;const magnet=document.createElement('span');magnet.className='dzSnap';barMore.prepend(magnet);
 const magnetButton=button(magnet,'',()=>{d.snap=d.snap<.1?step1:FREE;refresh();},'자석','snap');magnetButton.innerHTML=drawn('snap');magnet.append(snap);
 function showSnap(){
   const on=d.snap>=.1;if(on)step1=d.snap;
   snap.value=step1;magnet.classList.toggle('off',!on);magnetButton.setAttribute('aria-pressed',on);magnetButton.removeAttribute('title');
   explain(magnetButton,on?'자석 켜짐':'자석 꺼짐',on?'끌면 '+step1+' mm씩 움직이고, 옆 모양에 가까우면 딱 붙어요. Alt를 누르면 안 붙어요':'자유롭게 움직여요. 누르면 다시 켜져요');
 }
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
   draw:'<path class="line shade" stroke-width="6" stroke-linecap="round" d="M4 26C8 12 13 12 16 19s8 4 9-3"/><path class="line light" stroke-width="6" stroke-linecap="round" d="M4 23C8 9 13 9 16 16s8 4 9-3"/><path d="M19 13L26 2l4 3-8 10-4 2Z"/><path class="shade" d="M19 13l3 2-4 2Z"/>',
   text:'<text x="16" y="25" text-anchor="middle" font-size="25" font-weight="800" font-family="sans-serif">가</text>',
   blade:leg('M9 8h14l-3 6-9 16-2-3Z'),
   p0:leg('M9 8h14L13 30H9Z'),p1:leg('M9 8h14q-1 12-9 22-4-1-3-4 4-9-2-18Z'),p2:leg('M9 8h14l-3 17q-4 5-8 0Z'),
   p3:leg('M9 8h14l-3 9 6 12H6l6-12Z'),p4:leg('M9 8h14l-7 12 5 9q-12 1-11-10Z')
 };
 const icon=(name,extra='')=>`<svg class="dzIcon${extra}" viewBox="0 0 32 32" aria-hidden="true">${ICONS[name]||cubeIcon}</svg>`;
 const iconOf=o=>icon(o.type==='sphere'&&o.params.half?'half':o.type==='foot'?'foot-'+o.params.style:o.type,o.hole?' hole':'');
 // 발 그림은 진짜 윤곽으로 그린다
 for(const [k,s] of Object.entries(DesignFeet.STYLES)){
   const f=26/Math.max(s.w,s.l+8),at=([x,y])=>(16+x*f).toFixed(1)+' '+(29-y*f).toFixed(1);
   ICONS['foot-'+k]='<path class="shade" d="M'+[[-2,s.l-1],[2,s.l-1],[4,s.l+8],[-2,s.l+8]].map(at).join('L')+'Z"/><path d="M'+DesignFeet.outline(k,s.w,s.l,s.n,5).map(at).join('L')+'Z"/>';
 }
 ICONS['foot-none']='<path class="shade" d="M12 3h12l-7 24h-5Z"/>';
 const COLORS={base:'#6fb6ff',foot:'#63dfb2',deco:'#ff9fd3',hole:'#b9c6dc',blade:'#ffc872',name:'#b5e36b',file:'#c3b0ff'};
 const footTypes=['ribs'],kindOf=o=>o.hole?'hole':o.type==='blade'?'blade':o.type==='stl'?'file':
   o.kind||(footTypes.includes(o.type)?'foot':DesignDoc.decorations[o.type]?'deco':'base');
 function shape(type,size,params={},more={}){
   const [x,y]=tip();
   return Object.assign(DesignDoc.object(type,[x+1.5,y+3,0],size,params),more);
 }
 // 글자: 높이 10 mm, 뼈대보다 두꺼워 위로 도드라진다
 function wordShape(words){
   const {vertices,cuts,aspect,text:said}=DesignText.make(words);
   return shape('text',[10*aspect,10,6],{text:said,vertices,cuts,aspect},{name:said,kind:'deco'});
 }
 function setWords(o,words){
   const made=DesignText.make(words);
   if(!made)return;
   const stretch=o.size[0]/(o.size[1]*o.params.aspect);      // 옆으로 늘려 둔 정도는 그대로
   if(o.name===o.params.text)o.name=made.text;
   o.params={...o.params,...made};
   o.size[0]=o.size[1]*made.aspect*stretch;
 }
 const flatDeco=type=>()=>[shape(type,[12,12,6])];
 const SETS={
   base:{icon:'🧊',name:'기본',hint:'모양을 누르면 마우스에 붙어 와요. 판 위를 눌러 놓아요.',tiles:[
     ['box','상자',()=>[shape('box',[8,8,6])]],['cyl','원기둥',()=>[shape('cyl',[8,8,6])]],['sphere','구',()=>[shape('sphere',[8,8,8])]],
     ['half','반구',()=>[shape('sphere',[8,8,6],{half:true},{name:'반구'})]],['cone','원뿔',()=>[shape('cone',[8,8,8])]],['wedge','쐐기',()=>[shape('wedge',[8,8,6])]],['draw','✏️ 그려서 만들기']]},
   foot:{icon:'🐾',name:'발끝',hint:'누르면 다리 끝에 저절로 붙어요. 다른 발을 누르면 갈아 끼워져요.',tiles:[]},
   deco:{icon:'⭐',name:'꾸미기',hint:'글자나 무늬로 우리 모둠 표시를 해요.',tiles:[['text','글자',()=>[wordShape('로봇')]],...Object.entries(DesignDoc.decorations).map(([k,n])=>[k,n,flatDeco(k)])]},
   hole:{icon:'⭕',name:'구멍',hint:'겹친 곳에 구멍을 뚫어요. 서보 자리에는 못 뚫어요.',tiles:
     [['cyl','둥근 구멍',[5,5,12]],['box','네모 구멍',[5,5,12]],['hex','육각 구멍',[6,6,12]],['star','별 구멍',[8,8,12]],['heart','하트 구멍',[8,8,12]],['wedge','쐐기 구멍',[6,6,12]]]
       .map(([k,n,s])=>[k,n,()=>[shape(k,s,{},{name:n,hole:true})]])},
   blade:{icon:'🦿',name:'뼈대',hint:'서보 자리와 발끝을 잇는 뼈대예요. 하나 고른 뒤 «윤곽 고치기»로 내 모양을 그려도 돼요.',tiles:[]},
   name:{icon:'🏷️',name:'학번 넣기',hint:'',tiles:[]},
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
     if(tile[0]==='draw'){button(drawer,tile[1],()=>{dropCarry(false);if(hands.mode()==='draw')hands.stop();else hands.start();},'판 위에 손으로 그려서 만들기','draw').className='wide';continue;}
     const b=button(drawer,'',e=>{if(b.dataset.dragged){delete b.dataset.dragged;return;}if(e.detail&&b.dataset.by!=='touch')return pickUp(tile,e);spawn(tile);refresh();typeWords(tile);},tile[1]+' 추가',(k==='hole'?'hole-':'')+tile[0]);
     b.innerHTML=icon(tile[0],k==='hole'?' hole':'')+'<span></span>';b.lastChild.textContent=tile[1];
     dragOut(b,tile);
   }
   if(k==='foot')for(const [style,name] of [['','발 없음'],...Object.entries(DesignFeet.STYLES).map(([q,v])=>[q,v.name])]){
     const b=button(drawer,'',()=>{const foot=DesignFeet.worn(d);if(foot&&locked(foot))return toast('🔒 발이 잠겨 있어요. 아래 «내 다리»에서 🔒을 누르면 바꿀 수 있어요');DesignFeet.wear(d,style);refresh();},style?name+' 끼우기':'발 빼기','foot-'+(style||'none'));
     b.innerHTML=icon('foot-'+(style||'none'))+'<span></span>';b.lastChild.textContent=name;b.style.cursor='pointer';
   }
   if(k==='name')tagCard();
   markFoot();
   if(k==='blade'){
     presets.forEach((name,i)=>{
       const b=button(drawer,'',()=>{if(d.objects[0].locked)return toast('🔒 뼈대가 잠겨 있어요. 아래 «내 다리»에서 🔒을 누르면 바꿀 수 있어요');setPreset(i);d.selection=[d.objects[0].id];refresh();},name+'로 바꾸기','preset-'+i);
       b.innerHTML=icon('p'+i)+'<span></span>';b.lastChild.textContent=name;b.style.cursor='pointer';
     });
     button(drawer,'✏️ 윤곽 고치기',()=>toggle.click(),'뼈대의 윤곽을 점으로 고치기','edit-outline').className='wide';
   }
 }
 // 지금 끼운 발을 주머니에 표시
 function markFoot(){
   const now='foot-'+(DesignFeet.worn(d)?.params.style||'none');
   for(const b of drawer.querySelectorAll('[data-dz^="foot-"]'))b.setAttribute('aria-pressed',b.dataset.dz===now);
 }
 /* 학번 넣기: 치는 대로 서보 자리 윗면에 새겨진다 */
 let tagPending=false;
 function tagCard(){
   const box=document.createElement('div');box.className='tag';
   box.innerHTML='<input type="text" inputmode="text" autocomplete="off" spellcheck="false" maxlength="'+DesignName.LIMIT+'" aria-label="새길 학번" placeholder="예: 10110"><output></output>';
   drawer.append(box);
   const input=box.firstChild;input.value=d.tag||'';
   input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')input.blur();};
   input.oninput=()=>{
     const t=DesignName.tidy(input.value);
     if(!t||DesignName.fits(t)){d.tag=t;tagPending=true;refresh(true);}
     tagSay(true);
   };
   input.onblur=()=>{if(tagPending)refresh();else tagSay();};
   button(box,'✕ 빼기',()=>{d.tag=input.value='';refresh();},'학번 빼기','tag-off');
   tagSay();
 }
 window.addEventListener('pagehide',()=>{if(tagPending)refresh();},true);
 function tagSay(typing=false){
   const box=drawer.querySelector('.tag');if(!box)return;
   const input=box.firstChild;if(!typing){input.value=d.tag||'';tagPending=false;}
   const t=DesignName.tidy(input.value),bad=!!t&&!DesignName.fits(t);
   box.classList.toggle('no',bad);
   box.querySelector('output').textContent=bad?'✋ 숫자와 영어만 새길 수 있어요. 한글은 너무 작아서 안 읽혀요':t?'✅ 나사 구멍 양옆에 새겼어요. 서포트가 필요 없어요':'서보 자리의 나사 구멍 양옆에 새겨요 (5글자까지)';
   box.querySelector('button').hidden=!d.tag;
 }
 let hands=null;
 const typeWords=tile=>{if(tile[0]==='text')props.querySelector('.words input')?.select();};      // 놓자마자 글자를 쓸 수 있게
 /* 틴커캐드처럼: 모양을 누르면 마우스에 붙어 다니고, 판 위를 누르면 놓인다. Esc 는 취소 (터치와 자판은 바로 놓는다) */
 let carry=null;
 const chip=document.createElement('div');chip.id='dzCarry';chip.hidden=true;document.body.append(chip);
 /* ── 🧲 딱 붙이기 ── 자석이 켜져 있으면 옆 모양의 면·가운데·같은 간격·같은 크기에 붙는다. Alt 를 누르는 동안은 붙지 않는다 */
 let guides=[];
 const reach=()=>Math.min(3,9*2*cam.top/(cam.zoom*Math.max(300,view.clientHeight)));      // 화면에서 9px 안
 function around(moving){
   const nearby=new Map();
   for(const {mesh,o} of parts)if(!moving.includes(o)){const key=o?o.group||o.id:'mount';nearby.has(key)?nearby.get(key).list.push(mesh):nearby.set(key,{list:[mesh],o});}
   return [...nearby.values()].map(({list,o})=>DesignMagnet.scan(DesignGen.join(list),o?3:20));
 }
 const moved=(b,shift)=>({min:b.min.map((v,k)=>v+shift[k]),max:b.max.map((v,k)=>v+shift[k])});
 /* 가고 싶은 만큼(want)을 받아 모눈이나 옆 모양에 맞춘 만큼을 돌려준다 */
 function magnetize(box,near,want,axes,e){
   const out=want.map((v,k)=>axes.includes(k)?Math.round(v/d.snap)*d.snap:v);guides=[];
   if(e.altKey)return want.map(v=>Math.round(v*100)/100);      // 모눈에도 안 붙고 자유롭게
   if(d.snap<.1)return out;
   let at=moved(box,out);
   for(const k of axes){
     const raw=out.slice();raw[k]=want[k];
     const hit=DesignMagnet.move(moved(box,raw),near,k,reach());
     if(hit){out[k]=want[k]+hit.shift;guides.push(...hit.guides);}
   }
   at=moved(box,out);guides=guides.map(g=>({...g,box:at}));
   return out;
 }
 function follow(held,p,e){
   const {center}=held.box,now=boundsOf(held.list).center,go=magnetize(held.box,held.near,[p.x-center[0],p.y-center[1],0],[0,1],e);
   for(const o of held.list)for(const k of [0,1])o.pos[k]+=center[k]+go[k]-now[k];
   refresh(true);
 }
 /* 맞은 곳을 분홍 줄로: 맞닿은 면은 만나는 테두리만(가려진 쪽은 안 보인다), 나란한 선·같은 간격·같은 크기는 줄 */
 function drawGuides(){
   const r=3.5*2*cam.top/(cam.zoom*Math.max(300,view.clientHeight)),pink=0xff5fb0;
   const paint=opacity=>new T.MeshBasicMaterial({color:pink,transparent:true,opacity,depthTest:false,depthWrite:false,side:T.DoubleSide});
   const slab=(lo,hi,opacity,thick,hide)=>{const m=new T.Mesh(new T.BoxGeometry(...lo.map((v,k)=>Math.max(thick,hi[k]-v))),paint(opacity));m.material.depthTest=!!hide;m.position.set(...lo.map((v,k)=>(v+hi[k])/2));m.renderOrder=14;m.raycast=()=>{};overlay.add(m);};
   const span=(k,from,to,b,z)=>{      // 양 끝에 턱이 있는 줄
     const j=1-k,lo=[0,0,z],hi=[0,0,z],c=(b.min[j]+b.max[j])/2;lo[k]=from;hi[k]=to;lo[j]=hi[j]=c;slab(lo,hi,1,.5*r);
     for(const at of [from,to]){const p=lo.slice(),q=lo.slice();p[k]=q[k]=at;p[j]=c-1.6*r;q[j]=c+1.6*r;slab(p,q,1,.5*r);}
   };
   for(const g of guides){
     const {k,box,it}=g;
     if(g.kind==='gap'){for(const [a,b] of g.spans)span(k,a,b,box,box.max[2]);continue;}
     if(g.kind==='size'){
       if(k===2)for(const b of [box,it]){const x=b.max[0]+1.5*r,y=b.min[1];slab([x,y,b.min[2]],[x,y,b.max[2]],1,.5*r);}
       else for(const b of [box,it])span(k,b.min[k],b.max[k],{min:b.max.map(v=>v+2*r),max:b.max.map(v=>v+2*r)},b.max[2]);
       continue;
     }
     if(g.touch){
       const lo=box.min.map((v,j)=>j===k?g.at:Math.max(v,g.face.min[j])),hi=box.max.map((v,j)=>j===k?g.at:Math.min(v,g.face.max[j]));
       for(const j of [0,1,2])if(j!==k){const n=3-j-k;for(const at of [lo[n],hi[n]]){const p=lo.slice(),q=hi.slice();p[n]=q[n]=at;slab(p,q,1,1.2*r,true);}}
       continue;
     }
     const ends=j=>[Math.max(box.min[j]-30*r,Math.min(box.min[j],it.min[j])-3*r),Math.min(box.max[j]+30*r,Math.max(box.max[j],it.max[j])+3*r)],[y0,y1]=ends(k?0:1);
     if(k===2)for(const y of [box.min[1],box.max[1]])slab([y0,y,g.at],[y1,y,g.at],.95,.45*r);
     else{const z=Math.max(box.max[2],g.kind==='mid'?it.max[2]:0),lo=[g.at,g.at,z],hi=[g.at,g.at,z];lo[1-k]=ends(1-k)[0];hi[1-k]=ends(1-k)[1];slab(lo,hi,.95,.45*r);}
   }
 }
 function pickUp(tile,e){
   dropCarry(false);
   carry={tile,list:null};main.classList.add('dzCarrying');
   chip.innerHTML=icon(tile[0],category==='hole'?' hole':'')+'<span>판 위를 누르면 놓여요<small>Esc 취소</small></span>';
   chip.style.setProperty('--cat',COLORS[category]);chip.hidden=false;followMouse(e);
 }
 function followMouse(e){
   chip.style.left=e.clientX+16+'px';chip.style.top=e.clientY+18+'px';
   const over=e.target===view||view.contains(e.target),p=over&&planePoint(e,plane?plane.point.z:0);
   chip.classList.toggle('over',!!p);
   if(!p){
     if(carry.list&&!over){d.objects=d.objects.filter(o=>!carry.list.includes(o));d.selection=[];carry.list=null;refresh(true);}
     return;
   }
   if(!carry.list){carry.list=spawn(carry.tile,true);carry.near=around(carry.list);carry.box=boundsOf(carry.list);}
   follow(carry,p,e);
 }
 function dropCarry(put){
   if(!carry)return;
   const {tile,list}=carry;carry=null;guides=[];chip.hidden=true;main.classList.remove('dzCarrying');
   if(!list)return;
   if(!put){d.objects=d.objects.filter(o=>!list.includes(o));d.selection=[];}
   refresh();if(put)typeWords(tile);
 }
 window.addEventListener('pointermove',e=>{if(carry&&!e.buttons)followMouse(e);},true);
 window.addEventListener('pointerdown',e=>{
   if(!carry||e.button)return;      // 오른쪽 버튼으로 돌려 보는 것은 그대로
   const over=e.target===view||view.contains(e.target);
   if(over){e.preventDefault();e.stopImmediatePropagation();if(!carry.list)followMouse(e);if(carry.list)dropCarry(true);}
   else dropCarry(false);
 },true);
 window.addEventListener('keydown',e=>{
   if(!carry)return;
   if(!['Escape','Enter'].includes(e.key)){
     if(['Shift','Control','Alt','Meta'].includes(e.key))return;
     dropCarry(false);
     if(['Delete','Backspace'].includes(e.key)||(e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(e.key)){e.preventDefault();e.stopImmediatePropagation();}      // 들고 있던 것만 내려놓는다
     return;
   }
   e.preventDefault();e.stopImmediatePropagation();
   if(e.key==='Escape')dropCarry(false);else if(e.key==='Enter'&&carry.list)dropCarry(true);
 },true);
 window.addEventListener('blur',()=>dropCarry(false));
 new MutationObserver(()=>{if(document.body.dataset.mode!=='design')dropCarry(false);}).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
 // 틴커캐드처럼 주머니에서 끌어다 판 위에 놓는다
 function dragOut(b,tile){
   let from=null,list=null,held=null;
   b.onpointerdown=e=>{if(e.button)return;b.dataset.by=e.pointerType;delete b.dataset.dragged;from=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId);};
   b.onpointermove=e=>{
     if(!from||!active||flat)return;
     if(!list){
       if(Math.hypot(e.clientX-from[0],e.clientY-from[1])<8)return;
       const r=desk.getBoundingClientRect(),v=view.getBoundingClientRect();
       if(e.clientX<v.left||e.clientX>v.right||e.clientY<v.top||e.clientY>v.bottom)return;
       if(e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom)return;
       list=spawn(tile,true);b.dataset.dragged='1';held={list,near:around(list),box:boundsOf(list)};
     }
     const p=planePoint(e,plane?plane.point.z:0);
     if(!p)return;
     follow(held,p,e);
   };
   const end=cancel=>{
     from=null;guides=[];if(!list)return;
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
   reveal.hidden=!count;tagSay();
   pick.setAttribute('aria-pressed',picking);gaugeButton.setAttribute('aria-pressed',hands?.mode()==='gauge');
   pick.innerHTML=drawn('plane',picking?'<span>붙일 면을 눌러요</span>':'');
   reset.hidden=!plane;
   attachButton.disabled=!many.length||many.some(o=>members(o).some(p=>!chosen(p)));
   attachButton.textContent=plane?'⤓ 작업 평면에 붙이기 (D)':'⤓ 바닥에 붙이기 (D)';
   const one=many.length>1&&many[0].group&&many.every(o=>o.group===many[0].group);      // 그룹 하나만 골랐으면 «그룹» 자리에 «그룹 풀기»
   const withBlade=chosen(d.objects[0]);
   groupButton.disabled=many.length<2&&!(withBlade&&many.length);groupButton.hidden=!!one;freeButton.hidden=!one;
   explain(groupButton,'그룹 · Ctrl+G',withBlade&&many.length?'뼈대는 묶지 않아도 저절로 한 몸이에요':many.length<2?'Shift를 누르고 모양을 두 개 이상 골라요':'고른 모양을 하나로 묶어 같이 움직여요');
   const first=many.length?'':'먼저 모양을 골라요';
   explain(copyButton,'복제 · Ctrl+D',first||'똑같은 모양을 하나 더 만들어요');explain(flipPop.firstChild,'거울',first||'좌우·앞뒤·위아래로 뒤집어요');explain(alignPop.firstChild,'정렬 · L',first||'색 점을 눌러 끝이나 가운데에 맞춰요. 뼈대는 안 움직여요');
   undoButton.disabled=!history.past.length;redoButton.disabled=!history.future.length;
   copyButton.disabled=mirrorButton.disabled=!many.length;
   for(const p of [alignPop,flipPop]){p.classList.toggle('off',!many.length);if(!many.length)p.open=false;}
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
   const tall=small.matches?Math.max(.4,(main.clientHeight-toolbarBottom()-(document.getElementById('dzFlow')?.offsetHeight||60)-20)/main.clientHeight):1;      // 위아래 막대 사이 빈 높이
   cam.zoom=Math.min(2.2,.74*Math.min(wide/span[0],2*cam.top*tall/span[1]));cam.updateProjectionMatrix();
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
 /* 틴커캐드처럼 방향 상자를 잡고 끌면 화면이 같이 돈다. 짧게 누르면 그 면에서 본다 */
 {
   const box=cube.querySelector('.box');let from=null,moved=false;
   box.title='끌면 돌려 보고, 누르면 그쪽에서 봐요';
   box.addEventListener('pointerdown',e=>{if(e.button)return;from=[e.clientX,e.clientY,e.pointerId];moved=false;});
   box.addEventListener('pointermove',e=>{
     if(!from||e.pointerId!==from[2])return;
     const dx=e.clientX-from[0],dy=e.clientY-from[1];
     if(!moved){if(Math.hypot(dx,dy)<4)return;moved=true;box.setPointerCapture(e.pointerId);box.classList.add('held');}
     from[0]=e.clientX;from[1]=e.clientY;
     // 바로 위에서 볼 때도 방향을 잃지 않게 화면의 오른쪽 방향에서 각도를 얻는다
     const off=cam.position.clone().sub(controls.target),far=off.length(),right=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),top=Math.PI/2-.002;
     const around=Math.atan2(-right.x,right.y)-dx*.012,up=Math.max(-top,Math.min(top,Math.asin(off.z/far)+dy*.012));
     cam.position.set(Math.cos(up)*Math.cos(around),Math.cos(up)*Math.sin(around),Math.sin(up)).multiplyScalar(far).add(controls.target);
     controls.update();cam.updateMatrixWorld();
   });
   const end=()=>{from=null;box.classList.remove('held');};
   box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
   box.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false;}},true);
 }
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
       if(ok&&v>0&&v<=1000&&d.objects.includes(o)&&Math.abs(v-o.size[k])>1e-6){const low=clearance(o);o.size[k]=v;if(k===2&&o.type!=='stl'&&!o.hole)setClearance(o,low);refresh();}
     };
     input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')end(true);if(e.key==='Escape')end(false);};
     input.onblur=()=>end(true);
   },['가로','세로','높이'][k]+' — 눌러서 고쳐요');
   b.hidden=true;return b;
 });
 /* 〰 뼈대 휘기: 발끝의 손잡이를 좌우로 끌면 부드럽게 휜다. 서보 자리는 움직이지 않는다 */
 const bendOn=()=>{const o=d.objects.find(q=>q.id===d.selection[0]);return active&&!flat&&d.selection.length===1&&o?.type==='blade'&&!o.locked&&!o.hidden;};
 const bendWords=n=>n?'〰 '+(n<0?'왼쪽':'오른쪽')+'으로 '+Math.abs(n)+' mm 휨':'〰 곧은 다리';
 const bender=document.createElement('div');bender.id='dzBend';bender.tabIndex=0;bender.hidden=true;
 bender.innerHTML='<i>◀</i><b>〰 휘기</b><i>▶</i>';bender.title='좌우로 끌면 다리가 휘어요 (방향키 ← →)';
 bender.setAttribute('role','slider');bender.setAttribute('aria-label','다리 휘기 mm');dims.append(bender);
 const setBend=(n,live)=>{const go=bend.set(n);if(go||!live)refresh(live);return go;};
 let pull=null;
 bender.onpointerdown=e=>{
   e.preventDefault();e.stopPropagation();const at=planePoint(e,d.thickness/2);if(!at)return;
   bender.setPointerCapture(e.pointerId);bender.focus({preventScroll:true});pull={x:at.x,from:bend.amount()};bender.classList.add('on');
 };
 bender.onpointermove=e=>{
   if(!pull)return;const at=planePoint(e,d.thickness/2);if(!at)return;
   const [lo,hi]=bend.range();setBend(Math.max(lo,Math.min(hi,pull.from+at.x-pull.x)),true);placeDims();
 };
 bender.onlostpointercapture=()=>{if(!pull)return;pull=null;bender.classList.remove('on');refresh();};
 bender.onkeydown=e=>{
   const n={ArrowLeft:-1,ArrowRight:1}[e.key];if(!n)return;
   e.preventDefault();e.stopPropagation();const [lo,hi]=bend.range();setBend(Math.max(lo,Math.min(hi,bend.amount()+n*(e.shiftKey?.5:1))),false);
 };
 function placeBend(){
   bender.hidden=!bendOn();if(bender.hidden)return;
   const p=d.objects[0].params.points,low=p.reduce((a,b)=>b[1]<a[1]?b:a),foot=DesignFeet.worn(d),y=foot&&!foot.hidden?Math.min(low[1],foot.pos[1]-foot.size[1]/2):low[1];
   const v=new T.Vector3(low[0],y,d.thickness/2).project(cam),w=view.clientWidth,h=view.clientHeight,mm=bend.amount();
   bender.style.transform=`translate(${((v.x+1)*w/2).toFixed(1)}px,${((1-v.y)*h/2+26).toFixed(1)}px) translate(-50%,-50%)`;
   bender.children[1].textContent=pull||mm?bendWords(mm):'〰 휘기';bender.setAttribute('aria-valuenow',mm);bender.setAttribute('aria-valuetext',bendWords(mm));
 }
 /* 치수 글자 세 개가 놓일 화면 자리(px). 똑바로 보여 숨길 것은 null */
 function dimSpots(){
   const w=view.clientWidth,h=view.clientHeight,v=new T.Vector3();
   const screen=(x,y,z)=>{v.set(x,y,z).applyMatrix4(sized.matrix).project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2];};
   return [0,1,2].map(k=>{
     const s=sized.size.map(n=>n/2),mid=screen(0,0,0),ends=[-1,1].map(t=>{const a=[0,0,0];a[k]=t*s[k];return screen(...a);});
     if(Math.hypot(ends[0][0]-ends[1][0],ends[0][1]-ends[1][1])<9)return null;      // 그 방향에서 똑바로 보면 숨긴다
     let best=null;
     for(const p of [-1,1])for(const q of [-1,1]){
       if(k<2&&q>0)continue;
       const at=k===0?[0,p*s[1],q*s[2]]:k===1?[p*s[0],0,q*s[2]]:[p*s[0],q*s[1],0];
       const [x,y]=screen(...at),far=Math.hypot(x-mid[0],y-mid[1])+(k<2?y*.02:-x*.02);
       if(!best||far>best[0])best=[far,x,y];
     }
     const len=Math.hypot(best[1]-mid[0],best[2]-mid[1])||1,push=22;
     return [best[1]+(best[1]-mid[0])/len*push,best[2]+(best[2]-mid[1])/len*push];
   });
 }
 function placeDims(){
   if(dims.hidden)return;
   placeBend();
   const spots=sized?dimSpots():[];
   dimButtons.forEach((b,k)=>{
     b.hidden=!spots[k];if(!spots[k])return;
     b.textContent=+sized.size[k].toFixed(1)+' mm';b.disabled=sized.group;
     b.style.transform=`translate(${spots[k][0].toFixed(1)}px,${spots[k][1].toFixed(1)}px) translate(-50%,-50%)`;
   });
 }
 // 돌린 도형은 실제 가장 낮은 점으로 잰다
 const clearance=o=>o.type==='group'?o.pos[2]-o.size[2]/2:G.bounds(DesignGen.join(DesignShapes.shells(o))).min[2];
 function setClearance(o,mm){
   o.pos[2]+=Math.max(0,mm)-clearance(o);
 }
 /* 내가 만든 모양이 아닌 것들: 서보모터·뒷부품·원래 다리 그림자를 보이거나 숨긴다 */
 const PARTS=[['[data-dz="show-servo"]','서보모터'],['[data-dz="show-servo-back"]','뒷부품'],['#shadowG','원래 다리']];
 const partOn=q=>settings.querySelector(q).checked;
 function showPart(q,on){
   for(const e of [].concat(q))settings.querySelector(e).checked=on;
   state.off=PARTS.map(p=>!partOn(p[0]));remember();update();
 }
 PARTS.forEach((p,i)=>{if(state.off?.[i])settings.querySelector(p[0]).checked=false;});      // 지난번에 숨긴 대로
 /* 위쪽 «👁 보기 ▾»: 내 다리만 보기, 또는 서보·부품과 원래 다리를 따로 끄고 켜기 */
 const all=PARTS.map(p=>p[0]),both=all.slice(0,2),lookBox=lookPop.lastChild;
 const partsButton=button(lookBox,'',()=>showPart(all,!all.some(partOn)),'내 다리만 보기','parts');
 const chips=[[both,'서보모터·부품','look-parts'],[all.slice(2),'원래 다리','look-stock']].map(([q,name,id])=>
   [button(lookBox,'',()=>showPart(q,!q.some(partOn)),name,id),q,name]);
 let partState='';
 world.userData.partsChanged=()=>{
   const on=all.some(partOn),now=PARTS.map(p=>partOn(p[0])).join();
   if(now===partState)return;
   partState=now;
   const some=!all.every(partOn);lookPop.classList.toggle('some',some);lookPop.firstChild.innerHTML=drawn(some?'eyeOff':'eye','<i>▾</i>');      // 숨긴 것이 있으면 단추에 표시
   partsButton.textContent=on?'🦿 내 다리만 보기':'👁 모두 보기';partsButton.setAttribute('aria-pressed',!on);
   partsButton.title=on?'서보모터·부품·원래 다리를 모두 숨겨요':'서보모터·부품·원래 다리를 다시 보여요';partsButton.setAttribute('aria-label',partsButton.title);
   for(const [b,q,name] of chips){
     const shown=q.some(partOn);
     b.textContent=(shown?'👁 ':'🙈 ')+name;b.setAttribute('aria-pressed',shown);b.title=name+(shown?' 숨기기':' 보이기');b.setAttribute('aria-label',b.title);
   }
 };
 /* 늘어놓기 그림: 첫 번째(진한 색)를 두고 나머지가 하나씩 나타난다 */
 const WAYS=(()=>{
   const sq=(x,y,i)=>'<rect x="'+x+'" y="'+y+'" width="8" height="8" rx="1.5" style="--i:'+i+'"/>',svg=s=>'<svg viewBox="0 0 40 32" aria-hidden="true">'+s+'</svg>';
   return {'':svg(sq(16,12,0)),x:svg([3,16,29].map((x,i)=>sq(x,12,i)).join('')),y:svg([22,12,2].map((y,i)=>sq(16,y,i)).join('')),
     z:svg([20,12,4].map((y,i)=>'<path d="M20 '+y+'l11 4.500-11 4.500L9 '+(y+4.5)+'Z" style="--i:'+i+'"/>').join('')),
     o:svg([0,1,2,3,4,5].map(i=>'<circle cx="'+(20+11*Math.sin(i*Math.PI/3)).toFixed(1)+'" cy="'+(16-11*Math.cos(i*Math.PI/3)).toFixed(1)+'" r="3.600" style="--i:'+i+'"/>').join(''))};
 })();
 function properties(){
   const list=get('.list');
   list.replaceChildren();info.replaceChildren();showSnap();markFoot();
   function rowFor(o,header,inner){
     const items=header?members(o):[o],open=expanded.has(o.group);
     const row=document.createElement('div');list.append(row);
     row.className='row'+(chosen(o)?' on':'')+(inner?' in':'')+(o.hidden?' off':'');
     row.style.setProperty('--cat',COLORS[kindOf(o)]);
     if(header)button(row,open?'▾':'▸',()=>{if(open)expanded.delete(o.group);else expanded.add(o.group);properties();},'그룹 펼치기 / 접기');
     const label=header?'그룹 '+items.length+'개':o.name;
     const b=button(row,'',e=>select(o,e.shiftKey),label+' 고르기');
     b.className='name';b.innerHTML=iconOf(o)+'<span></span>';b.lastChild.textContent=label;
     b.disabled=!selectable(o);b.setAttribute('aria-pressed',chosen(o));
     const fixed=items.some(p=>p.locked);
     for(const [key,mark,title] of [['hidden',o.hidden?'🙈':'👁','보이기 또는 숨기기'],['locked',fixed?'🔒':'🔓','잠금 또는 풀기']])
       button(row,mark,()=>{
         const targets=key==='hidden'?members(o):items,value=key==='hidden'?!o.hidden:!fixed;
         for(const p of targets)p[key]=value;
         if(!inner||key==='hidden')d.selection=d.selection.filter(id=>!targets.some(p=>p.id===id));
         refresh();
       },label+' '+title);
   }
   for(const p of leaders(d.objects)){
     rowFor(p,!!p.group);
     if(p.group&&expanded.has(p.group))for(const q of members(p))rowFor(q,false,true);
   }
   const o=selected().at(-1);
   props.hidden=!active||!flat&&!o;props.classList.toggle('outline',flat);
   if(!o||flat)return;
   props.style.setProperty('--cat',COLORS[kindOf(o)]);
   const items=members(o),title=document.createElement('div');title.className='title';info.append(title);
   title.innerHTML=iconOf(o);
   function field(el,name,value,set,type='number'){
     const input=document.createElement('input');input.type=type;input.value=value;input.step='any';
     input.setAttribute('aria-label',name);el.append(input);
     input.onkeydown=e=>{
       if(e.key==='Enter')input.blur();
       if(e.key!=='Tab')return;
       const cells=[...info.querySelectorAll('input[aria-label]:not([type=range])')].filter(q=>q.checkVisibility()),next=cells[cells.indexOf(input)+(e.shiftKey?-1:1)]?.getAttribute('aria-label');
       if(next){e.preventDefault();input.blur();const q=info.querySelector('input[aria-label="'+next+'"]');q?.focus();q?.select();}      // 값을 바꾸면 창을 다시 그려 다음 칸을 잃었다
     };
     input.onchange=()=>{
       if(type==='text')set(input.value.trim()||o.name);
       else if(input.value&&Math.abs(+input.value)<=10000)set(+input.value);
       refresh();
     };
   }
   /* 자리와 각도는 끌어서 맞추는 일이 많다. 숫자 칸은 접어 두고 필요할 때 편다 */
   let into=info;
   function numbers(heading,cells){
     const box=document.createElement('div');box.className='nums';into.append(box);
     box.append(Object.assign(document.createElement('b'),{textContent:heading}));
     for(const [caption,name,value,set] of cells){
       const label=document.createElement('label');label.textContent=caption;box.append(label);
       field(label,name,+value.toFixed(2),set);
     }
   }
   const row=()=>{const e=document.createElement('div');e.className='more';info.append(e);return e;};
   if(o.group)title.append('그룹 '+items.length+'개');
   else field(title,'이름',o.name,v=>o.name=v,'text');
   if(selected().some(locked))info.append('🔒 잠근 도형은 움직이지 않아요');
   if(locked(o))return;
   if(o.type!=='blade'){const b=lineButton(title,'trash',remove,'delete','지우기');b.className='bin';b.title='지우기 (Delete)';delete b.dataset.tip;}
   const small=button(title,state.smallProps?'▢':'─',()=>{state.smallProps=!state.smallProps;remember();properties();},state.smallProps?'펼치기':'접기','props-fold');small.className='min';
   if(state.smallProps)return;
   if(o.type==='blade'){
     const size=boundsOfBlade();
     info.append('길이 '+(size.max[1]-size.min[1]).toFixed(1)+' mm · 두께 '+d.thickness.toFixed(1)+' mm');
     const e=row();
     button(e,'✏️ 윤곽 고치기',()=>toggle.click(),'뼈대의 윤곽을 점으로 고치기').className='pri';
     button(e,'다른 뼈대',()=>{state.fold=false;fold();openCategory('blade');});
     if(!o.locked){
       const [lo,hi]=bend.range(),now=bend.amount(),box=slider('bend','다리 휘기 mm',lo,hi,now,bendWords,n=>bend.set(n),.5);
       info.append(box);
       const back=button(info,'↺ 곧게 펴기',()=>setBend(0,false),'휘기 전 모양으로 돌아가요','bend-0');back.disabled=!now;
     }
     return;
   }
   if(o.type==='text'&&!o.group){
     const box=document.createElement('label');box.className='words';box.textContent='글자 쓰기';info.append(box);
     field(box,'글자',o.params.text,v=>setWords(o,v),'text');
     const input=box.querySelector('input');input.maxLength=DesignText.LIMIT;
     if(o.size[1]<8)info.append(Object.assign(document.createElement('small'),{textContent:'⚠ 높이(세로)가 8 mm보다 작으면 흐릿하게 뽑혀요'}));
   }
   const seg=document.createElement('div'),solid=items.every(p=>!p.hole);seg.className='seg';if(o.type!=='foot'||o.group||o.hole)info.append(seg);
   for(const [name,value] of [['🧊 단단하게',false],['⭕ 구멍',true]])
     button(seg,name,()=>{for(const p of members(o))p.hole=value;refresh();},value?'구멍으로 바꾸기':'단단하게 바꾸기').setAttribute('aria-pressed',solid!==value);
   if(o.group){
     const b=boundsOf(items);
     numbers('위치 mm',b.center.map((v,k)=>['XYZ'[k],'그룹 위치 '+'XYZ'[k],v,n=>{for(const p of members(o))p.pos[k]+=n-v;}]));
     info.append('크기 '+b.size.map(n=>n.toFixed(1)).join(' × ')+' mm');
   }else{
     const stl=o.type==='stl';
     numbers('크기 mm',o.size.map((v,k)=>[['가로','세로','높이'][k],'크기 mm'+'XYZ'[k],v,n=>{const low=k===2&&!stl&&!o.hole?clearance(o):null;o.size[k]=Math.max(.1,n);if(low!==null)setClearance(o,low);}]));
     into=document.createElement('details');into.className='spot';into.open=!!state.spot;into.innerHTML='<summary>🔢 자리와 각도를 숫자로</summary>';info.append(into);
     {const box=into;box.ontoggle=()=>{state.spot=box.open;remember();};}
     numbers('위치 mm',o.pos.map((v,k)=>k===2&&!stl?['바닥에서','바닥에서 높이 (mm)',clearance(o),n=>setClearance(o,n)]:['XYZ'[k],'위치 mm'+'XYZ'[k],v,n=>o.pos[k]=n]));
     if(!stl)numbers('회전 °',o.rot.map((v,k)=>['XYZ'[k]+'축','회전 °'+'XYZ'[k],v,n=>o.rot[k]=n]));
     into=info;
     if(stl){
       numbers('크기 한꺼번에',[['확대 %','현재 크기 대비 확대 (%)',100,n=>{if(n>0)o.size=o.size.map(v=>v*n/100);}]]);
       const e=row();
       button(e,'180° 돌리기',()=>{o.rot[2]=(o.rot[2]+180)%360;refresh();});
       button(e,'다시 맞추기',()=>{if(o.params.baseSize)o.size=o.params.baseSize.slice();if(o.params.origin)o.pos=o.params.origin.slice();o.rot=[0,0,0];o.mirror=false;refresh();});
     }else if(!o.params.vertices&&o.type==='ribs')numbers('결',[
       ['개수','개수',o.params.count,n=>o.params.count=Math.max(1,Math.min(30,Math.round(n)))],
       ['간격','간격',o.params.spacing,n=>o.params.spacing=Math.max(.1,n)]]);
   }
   function slider(id,name,min,max,value,words,set,step=1){
     const box=document.createElement('label'),bar=document.createElement('input'),head=document.createElement('b');
     box.className='smooth';head.textContent=words(value);
     Object.assign(bar,{type:'range',min,max,step,value});bar.dataset.dz=id;bar.setAttribute('aria-label',name);
     bar.oninput=()=>{set(+bar.value);if(id==='bend')bar.value=bend.amount();head.textContent=words(+bar.value);refresh(true);};
     let byKey=false;bar.onkeydown=()=>{byKey=true;};bar.onpointerdown=()=>{byKey=false;};
     bar.onchange=()=>{refresh();if(byKey)info.querySelector('input[data-dz="'+id+'"]')?.focus();};      // 창을 다시 그려도 방향키가 이 슬라이더에 남는다 (아니면 도형이 움직인다)
     box.append(head,bar);return box;
   }
   if(o.type==='foot'&&!o.group){
     const s=DesignFeet.STYLES[o.params.style],L=DesignFeet.LIMITS,box=document.createElement('div');box.className='foot';
     box.append(Object.assign(document.createElement('small'),{textContent:'🔬 '+s.ask}),
       slider('foot-w','발 너비',...L.w,Math.round(o.size[0]),n=>'너비 '+n+' mm',n=>o.size[0]=n),
       slider('foot-l','발 길이',...L.l,Math.round(o.size[1]),n=>'길이 '+n+' mm',n=>o.size[1]=n));
     if(s.n)box.append(slider('foot-n',s.count+' 개수',...L.n,o.params.n,n=>s.count+' '+n+'개',n=>o.params.n=n));
     if(DesignFeet.free(o)||o.rot.some(Boolean))button(box,'🦶 발끝에 딱 맞추기',()=>{o.rot=[0,0,0];delete o.params.at;refresh();},'발을 다리 끝에 다시 맞추기','foot-fit').className='pri';
     title.after(box);
   }
   if(!o.group&&!o.params.vertices&&['cyl','sphere','cone'].includes(o.type)){
     const e=row(),word=n=>'◯ 곡면 '+n+'면'+(o.type==='cyl'&&n<=8?' · 각진 기둥':'');e.classList.add('mini');
     e.before(slider('sides','곡면을 나눈 수',o.type==='sphere'?8:3,64,Math.min(64,o.params.sides||64),word,n=>o.params.sides=n));
     for(const [name,n] of [['각지게',o.type==='sphere'?12:6],['조금 각지게',o.type==='sphere'?24:16],['매끈하게',64]])button(e,name,()=>{o.params.sides=n;refresh();},name+' (곡면 '+n+'면)','sides-'+n);
   }
   /* 모서리 둥글게 · 이어 그리기 · 여러 개 늘어놓기 */
   if(!o.group&&!o.params.vertices&&['box','cyl'].includes(o.type)){
     const most=Math.max(1,Math.floor(Math.min(o.size[0],o.size[1])/2*2)/2);
     info.append(slider('round','모서리 둥글게 (mm)',0,most,Math.min(most,o.params.round||0),n=>'◜ 모서리 '+(n?n+' mm 둥글게':'각지게'),n=>{if(n)o.params.round=n;else delete o.params.round;},.5));
   }
   if(o.type==='draw'&&!o.group&&!o.rot.some(Boolean)&&!o.mirror)button(row(),'✏️ 이어 그리기',()=>hands.start(o),'이 모양에 선을 더 그려 넣기','draw-more').className='pri';
   if(!o.group&&!['foot','stl','ribs'].includes(o.type)){
     const rep=o.params.rep?.n>1?o.params.rep:null,box=document.createElement('div');box.className='rep';
     box.innerHTML='<b>여러 개 놓기</b><div class="ways"></div>';info.append(box);
     for(const [way,name] of [['','하나'],['x','옆으로'],['y','앞뒤로'],['z','위로'],['o','둥글게']]){
       const b=button(box.lastChild,'',()=>{
         const wide=Math.max(o.size[0],o.size[1]);
         if(way)o.params.rep={n:rep?.n||(way==='o'?6:3),way,gap:Math.ceil((way==='z'?o.size[2]:way==='o'?wide*1.3:o.size['xy'.indexOf(way)]+2)*2)/2};else delete o.params.rep;
         refresh();
       },way?name+' 여러 개 늘어놓기':'하나만 두기','rep-'+(way||'one'));
       b.innerHTML=WAYS[way]+'<span>'+name+'</span>';b.setAttribute('aria-pressed',(rep?.way||'')===way);
     }
     if(rep){
       const wide=rep.way==='o';
       box.append(slider('rep-n','개수',2,12,rep.n,n=>'개수 '+n+'개',n=>o.params.rep={...o.params.rep,n}),
         slider('rep-gap',wide?'둥근 크기 (mm)':'간격 (mm)',1,Math.max(30,Math.ceil(rep.gap)),rep.gap,n=>(wide?'둥근 크기 ':'간격 ')+n+' mm',n=>o.params.rep={...o.params.rep,gap:n},.5));
       button(box,'✂️ 낱개로 나누기',()=>{
         const made=singles(o);
         d.objects.splice(d.objects.indexOf(o),1,...made);d.selection=made.map(c=>c.id);refresh();
       },'하나씩 따로 옮기고 고칠 수 있게 나누기','rep-split').className='wide';
     }
   }
   const caption=document.createElement('label'),ghost=document.createElement('input');
   ghost.type='checkbox';ghost.dataset.dz='transparent';ghost.setAttribute('aria-label','투명하게 보기');
   ghost.checked=items.every(p=>p.ghost);ghost.indeterminate=!ghost.checked&&items.some(p=>p.ghost);
   ghost.onchange=()=>{for(const p of items)p.ghost=ghost.checked;refresh();};
   caption.append(ghost,' 투명하게 보기');
   const e=row();e.classList.add('last');e.append(caption);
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
 /* 돌리는 동안: 처음 잡은 곳을 0°로 두고 스냅 눈금, 돌린 만큼의 부채꼴, 45°마다 숫자를 그린다 */
 function dial(center,axis,radius,r,color){
   const u=(drag.first?.lengthSq()?drag.first.clone():new T.Vector3().setComponent((drag.h.k+1)%3,1)).normalize(),v=new T.Vector3().crossVectors(axis,u);
   const step=drag.step||15,now=drag.degrees||0,at=(deg,far)=>u.clone().multiplyScalar(Math.cos(deg*Math.PI/180)*far).addScaledVector(v,Math.sin(deg*Math.PI/180)*far).add(center);
   const flat={transparent:true,depthTest:false,depthWrite:false};
   const add=(mesh,order)=>{mesh.renderOrder=order;overlay.add(mesh);return mesh;};
   if(now%360){
     const pie=new T.Mesh(new T.CircleGeometry(radius,64,0,(now%360)*Math.PI/180),new T.MeshBasicMaterial({color,opacity:.26,side:T.DoubleSide,...flat}));
     pie.applyMatrix4(new T.Matrix4().makeBasis(u,v,axis).setPosition(center));add(pie,9);
   }
   const ticks=(list,shade,opacity)=>add(new T.LineSegments(new T.BufferGeometry().setFromPoints(list.flatMap(([deg,len])=>[at(deg,radius),at(deg,radius+len*r)])),new T.LineBasicMaterial({color:shade,opacity,...flat})),11);
   ticks(Array.from({length:24},(_,i)=>i*15).filter(a=>a%step).map(a=>[a,1.4]),0xffffff,.28);
   ticks(Array.from({length:360/step},(_,i)=>i*step).map(a=>[a,a%45?2.2:3.6]),0xffffff,.95);
   ticks([[0,-radius/r]],0xffffff,.5);ticks([[now,-radius/r],[now,5]],0xffd23c,1);
   for(let a=-135;a<=180;a+=45){
     const c=document.createElement('canvas');c.width=128;c.height=56;
     const x=c.getContext('2d'),hit=Math.abs(((now-a)%360+540)%360-180)<.5;
     x.font='bold 40px sans-serif';x.textAlign='center';x.fillStyle=hit?'#ffd23c':'#dbe6ff';x.lineWidth=8;x.strokeStyle='#141a2b';
     x.strokeText(a+'°',64,42);x.fillText(a+'°',64,42);
     const label=add(new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false})),12);
     label.position.copy(at(a,radius+7*r));label.scale.set(12*r,5.25*r,1);
   }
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
 // 발끝을 고를 때: 누워 있는 다리의 어느 쪽이 땅에 닿는지 보여 준다
 const soil=new T.Group();grid.add(soil);
 line(soil,[[-86,0,.05],[-28,0,.05]],0x63dfb2);text(soil,'⬇ 땅에 닿는 쪽',-28,-4,4.5,'right','#7ee2a8');
 for(const loop of [mount.win,...DesignCheck.holes(mount)])
   line(grid,[...loop.points,loop.points[0]].map(([x,y])=>[x,y,mount.top+.1]),0xff6b6b,true);
 let active=false,flat=false,parts=[],hits=[],handles=[],seen=false;
 function show(on,outline,visible=true){
   const changed=active!==on;
   if(!on||outline){dropCarry(false);hands.stop();alignPop.open=flipPop.open=false;}
   active=on;flat=outline;
   desk.hidden=!on||outline;dims.hidden=!on||outline;cube.hidden=!visible||outline;
   for(const e of [barEdit,barPlane])e.hidden=!on||outline;
   barMore.hidden=!visible||outline;magnet.hidden=!on;      // ① 설계에서만 (그림만 남아 있었다)
   barFlat.hidden=!on||!outline;tools.hidden=!outline;
   grid.visible=overlay.visible=!outline;
   if(!on||outline)picking=false;
   if(changed&&parts.length)render(parts,true);
   buttons();properties();fit();
 }
 function openFiles(){state.fold=false;fold();openCategory('file');}
 function render(next,preview=false){
   parts=next;sized=null;
   const shoe=DesignFeet.worn(d);
   soil.visible=active&&!flat&&category==='foot';soil.position.y=(shoe?shoe.pos[1]-shoe.size[1]/2:tip()[1])-.6;
   overlay.children.slice().forEach(m=>{
     overlay.remove(m);
     if(m.isSprite)m.material.map.dispose();
     else m.geometry.dispose();
     m.material.dispose();
   });
   hits=[];handles=[];world.userData.edit=[];
   const tag=DesignName.of(d),seat=parts.find(p=>p.block);
   if(tag&&seat){      // 새긴 글자 바닥을 어둡게 칠해 잘 보이게
     const ink=model(DesignName.ink(seat.block,tag),0x141d33,2);ink.raycast=()=>{};overlay.add(ink);
   }
   for(const {mesh,o,bad} of parts){
     const color=!o?0xadb7c5:bad?0xff2339:COLORS[kindOf(o)];
     const m=model(mesh,color,2);overlay.add(m);world.userData.edit.push(m);
     if(active&&chosen(o||{})&&!bad)m.material.emissive.setHex(0x0c1a2c);
     if(o&&o.type!=='blade'&&!o.hole){
       m.userData.shapeOpacity=o.ghost ? .45 : 1;
     }
     if(o?.hole){
       m.userData.hole=true;m.material.color.setHex(0x919ba7);
       const edge=new T.LineSegments(new T.EdgesGeometry(m.geometry,35),new T.LineBasicMaterial({      // 모서리만 가늘게 (둥근 옆면에는 줄이 없다)
         color:chosen(o)?0xffc266:0xd5dcea,transparent:true,opacity:.75,depthTest:false}));
       edge.renderOrder=5;overlay.add(edge);
     }
     m.userData.part=o;
     if(!o||!selectable(o))continue;
     m.userData.object=o;hits.push(m);
     if(o.type!=='blade')Object.assign(m.material,{polygonOffset:true,polygonOffsetFactor:-1-hits.length*.25,polygonOffsetUnits:-1-hits.length});      // 뼈대와 같은 높이로 겹친 면이 얼룩지지 않게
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
     if(!editable||locked(first)||alignPop.open||flipPop.open)continue;
     const turning=drag?.h?.axis&&drag.h.object.id===o.id;      // 돌리는 동안에는 각도 눈금만 보이게
     if(firsts.length===1&&!turning)sized={o:first,size,matrix:frame.matrix.clone(),group:!!first.group||size[1]!==o.size[1]};
     const r=3.5*2*cam.top/(cam.zoom*Math.max(300,view.clientHeight)); builtZoom=cam.zoom; // 화면에서 늘 같은 크기(약 7px)
     const [x,y]=o.pos,mm=clearance(o),orange=0xff8c18;
     const lift=new T.Mesh(new T.ConeGeometry(2.8*r,8*r,24),   // 틴커캐드처럼 도형 위에 떠 있는 뿔 모양 화살표(끝이 위)
       new T.MeshBasicMaterial({color:orange,depthTest:false,transparent:true}));
     lift.rotation.x=Math.PI/2;
     lift.position.set(x,y,b.max[2]+13*r);
     if(!turning)line(overlay,[[x,y,b.max[2]],[x,y,b.max[2]+9*r]],orange,false);   // 도형 위에서 화살표까지 짧은 줄기
     lift.renderOrder=13;lift.userData={object:o,lift:true};
     handles.push(lift);overlay.add(lift);
     if(items.every(p=>!p.locked&&p.type!=='blade'&&p.type!=='stl')){
       const center=turning?drag.h.center:new T.Vector3(...o.pos);
       const radius=turning?Math.max(17*r,drag.h.radius):Math.max(10*r,Math.hypot(...size)/2+6*r);
       [0xff4545,0x24d66b,0x398aff].forEach((color,k)=>{
         if(drag?.h?.axis&&(!turning||drag.h.k!==k))return;
         const axis=new T.Vector3().setComponent(k,1);
         const bend=turning?radius:9*r,span=turning?2*Math.PI:10*r/bend,pad=1.5*r/bend;      // 도형이 커도 화살표는 화면에서 늘 짧고 둥글게(약 35px)
         const paint=()=>new T.MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false});
         const ring=new T.Mesh(new T.TorusGeometry(bend,.19*r,8,turning?96:24,span),paint());
         ring.position.copy(center);
         const base=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis);
         ring.quaternion.copy(base);
         ring.renderOrder=10;overlay.add(ring);
         if(turning){dial(center,axis,radius,r,color);return;}
         // 선보다 넓게 잡히도록 투명한 호만 선택 검사에 넣는다.
         const hit=new T.Mesh(new T.TorusGeometry(bend,2.4*r,8,24,span+2*pad),
           new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
         hit.position.copy(center);
         const tips=[0,span].map(()=>{
           const tip=new T.Mesh(new T.ConeGeometry(1.1*r,2.4*r,16),paint());
           tip.renderOrder=11;overlay.add(tip);return tip;
         });
         hit.userData={object:o,axis,center,radius,k};
         hit.placeArc=(v,used)=>{
           const ray=(a,far)=>new T.Vector3(Math.cos(a),Math.sin(a),0).applyQuaternion(base).multiplyScalar(far);
           const heart=a=>ray(a+span/2,radius-bend).add(center),point=(start,a)=>ray(a,bend).add(heart(start));      // 작은 호의 가운데가 고리 위에 오게
           // 화면에 투영한 호와 손잡이 사이의 최소 거리가 가장 큰 방향을 고른다.
           let best=-Infinity,start=0,samples;
           for(let i=0;i<24;i++){
             const a=i*Math.PI/12;
             const pts=Array.from({length:9},(_,j)=>point(a,a+j*span/8).projectOnPlane(v));
             let gap=radius;
             for(const p of pts)for(const q of used)gap=Math.min(gap,p.distanceTo(q));
             const score=gap+.4*pts[0].distanceTo(pts[8]);
             if(score>best){best=score;start=a;samples=pts;}
           }
           used.push(...samples);
           ring.position.copy(heart(start));hit.position.copy(ring.position);ring.quaternion.copy(base);ring.rotateZ(start);hit.quaternion.copy(ring.quaternion);hit.rotateZ(-pad);      // 화살촉까지 잡힌다
           tips.forEach((tip,i)=>{
             const a=start+i*span;
             tip.position.copy(point(start,a));
             tip.quaternion.copy(base);tip.rotateZ(a+(i?0:Math.PI));
           });
         };
         overlay.add(hit);handles.push(hit);
       });
     }
     if(turning)continue;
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
   if(active&&!flat&&alignPop.open)alignDots();
   if(active&&!flat&&flipPop.open)flipArrows();
   topHide();if(guides.length)drawGuides();
   if(!preview){properties();buttons();}
 }
 /* 정렬 점: 축마다 끝·가운데·끝 세 개. 빨강 = 좌우, 초록 = 앞뒤, 파랑 = 높이 (돌리기 화살표와 같은 색) */
 let facing='';
 const sides=()=>{const v=cam.position.clone().sub(controls.target);return [v.x<0?-1:1,v.y<0?-1:1];};
 function alignDots(){
   const {list,ref}=aligned(),r=3.5*2*cam.top/(cam.zoom*Math.max(300,view.clientHeight));
   if(!list.length)return;
   const frame=(b,color,order)=>{const m=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...b.max.map((v,k)=>v-b.min[k]+.3))),new T.LineBasicMaterial({color,depthTest:false,transparent:true}));m.position.set(...b.max.map((v,k)=>(v+b.min[k])/2));m.renderOrder=order;overlay.add(m);};
   frame(ref,0xffd23c,12);
   const boxes=list.map(o=>boundsOf(members(o))),lo=[0,1,2].map(k=>Math.min(ref.min[k],...boxes.map(b=>b.min[k]))),hi=[0,1,2].map(k=>Math.max(ref.max[k],...boxes.map(b=>b.max[k])));
   const [sx,sy]=sides(),x=sx<0?lo[0]:hi[0],y=sy<0?lo[1]:hi[1],far=7*r;facing=sx+','+sy;
   const spot=(k,v)=>k===0?[v,y+sy*far,lo[2]]:k===1?[x+sx*far,v,lo[2]]:[x+sx*far,y+sy*far,v];
   const all=[[],[],[]];
   for(const k of [0,1,2]){
     const color=[0xff4545,0x24d66b,0x398aff][k],mid=(ref.min[k]+ref.max[k])/2,gap=Math.max((ref.max[k]-ref.min[k])/2,(k===2?9:7)*r),at=[mid-gap,Math.max(mid-gap*.5,Math.min(mid+gap*.5,ref.center[k])),mid+gap];      // 얇은 모양에서도 점끼리 겹치지 않게 벌린다
     const bar=new T.Line(new T.BufferGeometry().setFromPoints([at[0],at[2]].map(v=>new T.Vector3(...spot(k,v)))),new T.LineBasicMaterial({color,depthTest:false,transparent:true}));
     bar.renderOrder=12;overlay.add(bar);all[k].push(bar);
     at.forEach((v,i)=>{
       const done=list.every(o=>Math.abs(alignShift(o,ref,k,i-1))<.02),on=hint===k+','+i;
       const dot=new T.Mesh(new T.SphereGeometry((on?2.7:1.9)*r,20,14),new T.MeshBasicMaterial({color:done?0x6f7c99:color,depthTest:false,transparent:true}));      // 이미 맞았으면 회색
       const hit=new T.Mesh(new T.SphereGeometry(3.6*r,8,6),new T.MeshBasicMaterial({visible:false}));
       dot.position.set(...spot(k,v));hit.position.copy(dot.position);dot.renderOrder=13;
       hit.userData={align:true,k,side:i-1,done};overlay.add(dot,hit);handles.push(hit);all[k].push(dot,hit);
       if(on&&!done)list.forEach((o,n)=>{const by=alignShift(o,ref,k,i-1),b=boxes[n],go=v=>v.map((w,j)=>j===k?w+by:w);frame({min:go(b.min),max:go(b.max)},0xff5fb0,14);});      // 누르면 갈 자리
     });
   }
   alignBars=all;
 }
 let alignBars=null;
 /* 거울 화살표: 축마다 양쪽 화살표 하나. 올리면 뒤집힌 모습이 분홍으로 비친다. 뒤집어도 똑같은 쪽은 회색 */
 const FLIPS=['좌우 뒤집기','앞뒤 뒤집기','위아래 뒤집기'];
 SIDES.forEach((names,k)=>names.forEach((name,i)=>button(alignPop.lastChild,name,()=>align(k,i-1)).className='key'));
 FLIPS.forEach((name,k)=>button(flipPop.lastChild,name,()=>flip(k)).className='key');
 function flipArrows(){
   const list=movable();if(!list.length)return;
   const r=3.5*2*cam.top/(cam.zoom*Math.max(300,view.clientHeight)),b=boundsOf(list),mid=[0,1,2].map(k=>(b.min[k]+b.max[k])/2);
   const [sx,sy]=sides(),far=6*r,half=7*r,x=(sx<0?b.min[0]:b.max[0])+sx*far,y=(sy<0?b.min[1]:b.max[1])+sy*far;facing=sx+','+sy;
   alignBars=[0,1,2].map(k=>{
     const same=evenOn(list,k),on=hint==='flip'+k,color=same?0x6f7c99:[0xff4545,0x24d66b,0x398aff][k],axis=new T.Vector3().setComponent(k,1);
     const at=new T.Vector3(...(k===0?[mid[0],y,b.min[2]]:k===1?[x,mid[1],b.min[2]]:[x,(sy<0?b.max[1]:b.min[1])-sy*far,Math.max(mid[2],b.min[2]+half)]));      // 위아래 화살표는 모양을 가리지 않게 옆 모서리 바깥에
     const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis),big=on&&!same?1.35:1;
     const put=(geometry,shift,back,material)=>{const m=new T.Mesh(geometry,material||new T.MeshBasicMaterial({color,depthTest:false,transparent:true}));m.position.copy(at).addScaledVector(axis,shift);m.quaternion.copy(turn);if(back)m.rotateX(Math.PI);m.renderOrder=13;overlay.add(m);return m;};
     const all=[put(new T.CylinderGeometry(.55*r*big,.55*r*big,2*half,12),0),put(new T.ConeGeometry(1.9*r*big,4*r*big,20),half),put(new T.ConeGeometry(1.9*r*big,4*r*big,20),-half,true)];
     const hit=put(new T.CylinderGeometry(3*r,3*r,2*half+6*r,8),0,false,new T.MeshBasicMaterial({visible:false}));
     hit.userData={flip:true,k,same};handles.push(hit);
     if(on&&!same){
       const m=DesignGen.join(flipAll(k,true).flatMap(([,items])=>items.flatMap(o=>DesignShapes.shells(o)))),ghost=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(m),3)),new T.MeshLambertMaterial({color:0xff5fb0,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide}));
       ghost.geometry.computeVertexNormals();ghost.renderOrder=9;overlay.add(ghost);
     }
     return [...all,hit];
   });
 }
 const flipHit=()=>ray.intersectObjects(handles.filter(x=>x.visible&&x.userData.flip),false)[0]?.object.userData;
 function flipOver(e){
   pointer(e);const h=flipHit(),now=h?'flip'+h.k:null;
   view.style.cursor=h?'pointer':'';
   if(now!==hint){hint=now;render(parts,true);}
   angleLabel.hidden=!h;
   if(h){angleLabel.innerHTML='<b>'+FLIPS[h.k]+'</b><small>'+(h.same?'뒤집어도 똑같은 모양이에요':'누르면 뒤집혀요')+'</small>';angleLabel.style.left=Math.min(innerWidth-190,e.clientX+16)+'px';angleLabel.style.top=e.clientY+14+'px';}
 }
 function flipPress(e,hit){
   const h=flipHit(),o=hit?.object.userData.object;
   if(h){angleLabel.hidden=true;flip(h.k);}
   else if(o&&o.type!=='blade')select(o,e.shiftKey);
   else flipPop.open=false;
 }
 const nearDot=l=>l.length?l.reduce((a,b)=>ray.ray.distanceToPoint(b.object.position)<ray.ray.distanceToPoint(a.object.position)?b:a).object.userData:null;
 function alignOver(e){
   pointer(e);const h=nearDot(ray.intersectObjects(handles.filter(x=>x.visible&&x.userData.align),false)),now=h?h.k+','+(h.side+1):null;
   view.style.cursor=h?'pointer':'';
   if(now!==hint){hint=now;render(parts,true);}
   angleLabel.hidden=!h;
   if(h){angleLabel.innerHTML='<b>'+SIDES[h.k][h.side+1]+'</b><small>'+(h.done?'이미 맞았어요':'누르면 맞춰요')+'</small>';angleLabel.style.left=Math.min(innerWidth-150,e.clientX+16)+'px';angleLabel.style.top=e.clientY+14+'px';}
 }
 function alignPress(e,h,hit){
   if(h){angleLabel.hidden=true;align(h.k,h.side);return;}
   const body=hit?.object.userData.object||(world.userData.edit&&ray.intersectObjects(world.userData.edit,false)[0]?((m)=>m.userData.part||d.objects[0])(ray.intersectObjects(world.userData.edit,false)[0].object):null);
   if(!body){alignPop.open=false;return;}
   const lead=body.type==='blade'?body:members(body)[0],rest=leaders(movable()).filter(o=>!members(lead).includes(o));
   if(!rest.length)return;      // 혼자 남으면 맞출 것이 없다
   anchor=lead.id;hint=null;render(parts,true);
 }
 const ray=new T.Raycaster();
 // 위에서 내려다볼 때는 높이 점이 도형 가운데를 가리니 숨긴다
 function topHide(){
   const v=cam.position.clone().sub(controls.target).normalize();
   const down=Math.abs(v.z)>.93;
   handles.forEach(h=>{if(h.userData.height||h.userData.lift)h.visible=!down&&!drag?.h?.axis;});
   if((alignPop.open||flipPop.open)&&alignBars)alignBars.forEach((l,k)=>l.forEach(m=>{m.visible=Math.abs(v.getComponent(k))<.95;}));      // 그 방향에서 똑바로 보면 세 점이 겹치니 숨긴다
   const used=handles.filter(h=>h.visible&&!h.placeArc).map(h=>h.position.clone().projectOnPlane(v));
   if(!handles.some(h=>h.placeArc))return;
   // 돌리기 화살표는 주황 화살표와 치수 글자도 비켜 간다
   cam.updateMatrixWorld();
   const px=2*cam.top/(cam.zoom*Math.max(300,view.clientHeight));
   for(const h of handles)if(h.userData.lift&&h.visible)for(const z of [-28,-14,14])used.push(h.position.clone().setZ(h.position.z+z*px).projectOnPlane(v));
   if(sized)for(const s of dimSpots())if(s)for(const dx of [-24,0,24])used.push(new T.Vector3((s[0]+dx)/view.clientWidth*2-1,1-s[1]/view.clientHeight*2,0).unproject(cam).projectOnPlane(v));
   handles.forEach(h=>h.placeArc?.(v,used));
 }
 controls.addEventListener('change',()=>{
   if((alignPop.open||flipPop.open)&&active&&!flat&&facing!==sides().join())render(parts,true);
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
 angleLabel.style.cssText='position:fixed;pointer-events:none;z-index:100;background:#141a2b;border:1px solid #4a5d94;color:white;padding:5px 11px;border-radius:8px;text-align:center';angleLabel.id='dzAngle';
 angleLabel.hidden=true;view.after(angleLabel);
 // 고리를 거의 옆에서 볼 때는 평면 교점 대신 가로 이동량을 쓴다.
 function ringVector({axis,center}){
   if(Math.abs(ray.ray.direction.dot(axis))<.12)return null;
   const plane=new T.Plane().setFromNormalAndCoplanarPoint(axis,center);
   return ray.ray.intersectPlane(plane,new T.Vector3())?.sub(center);
 }
 let before=null;      // 그리는 동안에는 위에서 보고, 마치면 보던 방향으로 돌아온다
 hands=DesignHands({view,main,cam,T,d,refresh:()=>refresh(),undo:()=>restore(false),
   pad:aspectPad,floor:e=>planePoint(e,plane?plane.point.z:0),
   cast:e=>{pointer(e);return ray.intersectObjects(world.userData.edit,false)[0]||null;},
   add(o){if(plane){place([o]);o.params.at={pos:o.pos.slice(0,2),size:o.size.slice(0,2)};}d.objects.push(o);},
   enter(still){
     picking=false;select(null);buttons();if(still)return;
     before={p:cam.position.clone(),t:controls.target.clone(),z:cam.zoom};look(new T.Vector3(0,0,1));
   },
   leave(was,o){
     if(was==='draw'){
       if(o)d.selection=[o.id];
       if(before){cam.position.copy(before.p);controls.target.copy(before.t);cam.zoom=before.z;cam.updateProjectionMatrix();controls.update();}
       before=null;
     }
     if(parts.length)render(parts);buttons();
   }});
 let drag,band=null;
 // 빈 곳을 끌면 네모 안에 걸린 도형을 한꺼번에 고른다
 function bandSelect(){
   const w=view.clientWidth,h=view.clientHeight,ids=[],{x0,x1,y0,y1}=band.box;
   for(const {o,mesh} of parts){
     if(!o||!selectable(o)||ids.includes(o.id))continue;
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
       setPlane(Math.abs(face.point.z)<.05&&Math.abs(normal.z)>.99?null:{point:face.point,normal});
     }else{
       const normal=new T.Vector3(0,0,1);
       const point=ray.ray.intersectPlane(new T.Plane(normal,0),new T.Vector3());
       if(point)setPlane(null);      // 바닥은 원래 놓이는 곳이라 색을 바꾸지 않는다
     }
     return;
   }
   const picks=ray.intersectObjects(handles.filter(x=>x.visible),false);
   const h=(picks.find(p=>!p.object.userData.axis)||picks[0])?.object;
   const hit=ray.intersectObjects(hits,false)[0];
   const o=(h||hit?.object)?.userData.object;
   const grabZ=hit?hit.point.z:0;
   if(flipPop.open){e.stopImmediatePropagation();flipPress(e,hit);return;}
   if(alignPop.open){e.stopImmediatePropagation();alignPress(e,nearDot(picks),hit);return;}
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

   if(!chosen(o)||locked(o)||o.type==='blade')return;
   // 크기 점은 점이 놓인 높이의 평면에서 재야 면이 마우스를 그대로 따라온다
   const level=h&&h.userData.sign&&!h.userData.height&&!o.rot[0]&&!o.rot[1]?h.position.z:null;
   drag={id:e.pointerId,start,grabZ:level??grabZ,grab:level!==null?planePoint(e,level):hit&&!h?planePoint(e,grabZ):null,h:h?.userData,x:e.clientX,y:e.clientY,
     near:around(h?members(o):movable()),box:boundsOf(h?members(o):movable()),
     objects:(h?members(o):movable()).map(obj=>[obj,{spacing:obj.params.spacing,rep:obj.params.rep,pos:obj.pos.slice(),size:obj.size.slice(),rot:obj.rot.slice()}])};
   if(drag.h?.axis){drag.last=drag.first=ringVector(drag.h);drag.angle=drag.degrees=0;drag.step=15;render(parts,true);}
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
   if(!drag&&!e.buttons&&active&&!flat){if(alignPop.open)alignOver(e);else if(flipPop.open)flipOver(e);}
   if(!drag||drag.id!==e.pointerId)return;
   const {start,h,x,y,objects}=drag;
   const movement=pointer(e).sub(start);
   if(h?.sign&&drag.grab){const now=planePoint(e,drag.grabZ);if(now)movement.copy(now.sub(drag.grab));}
   if(h?.axis){
     const next=ringVector(h);
     if(next&&drag.last){
       if(!next.lengthSq())return;
       const cross=new T.Vector3().crossVectors(drag.last,next);
       drag.angle+=Math.atan2(h.axis.dot(cross),drag.last.dot(next))*180/Math.PI;
       drag.last=next;
     }else drag.angle=e.clientX-x;
     // 15°씩, Shift 나 Ctrl 을 누르면 45°씩, Alt 는 자유롭게
     const step=drag.step=e.altKey?0:e.shiftKey||e.ctrlKey||e.metaKey?45:15;
     const degrees=drag.degrees=step?step*Math.round(drag.angle/step):drag.angle;
     for(const [o,initial] of objects)
       Object.assign(o,designRotate(T,initial,h.center,h.axis,degrees,o.mirror));
     angleLabel.hidden=false;
     // 눈금 고리 바로 오른쪽에 둔다 (마우스를 따라다니면 눈금을 가린다)
     const mid=h.center.clone().project(cam),box=view.getBoundingClientRect(),reach=(Math.max(h.radius,17*7*cam.top/(cam.zoom*Math.max(300,view.clientHeight)))*view.clientHeight*cam.zoom/(2*cam.top));
     angleLabel.style.left=Math.min(innerWidth-230,box.left+(mid.x+1)/2*box.width+reach+52)+'px';angleLabel.style.top=box.top+(1-mid.y)/2*box.height-28+'px';
     angleLabel.innerHTML='<b>'+(+degrees.toFixed(1))+'°</b><small>'+(step===15?'15°씩 · Shift 누르면 45°씩':step?'45°씩':'자유롭게')+'</small>';
     if(objects.length===1)objects[0][0].rot.forEach((v,k)=>{
       const field=props.querySelector('[aria-label="회전 °'+'XYZ'[k]+'"]');
       if(field)field.value=+v.toFixed(3);
     });
     drag.moved=true;refresh(true);return;
   }
   const round=n=>Math.round(n/d.snap)*d.snap,dz=(y-e.clientY)*2*cam.top/(cam.zoom*view.clientHeight);
   let go=[0,0,0];guides=[];
   if(h?.lift)go=magnetize(drag.box,drag.near,[0,0,Math.max(-drag.box.min[2],dz)],[2],e);
   else if(!h){
     const now=drag.grab?planePoint(e,drag.grabZ):null,mv=now?now.sub(drag.grab):movement;
     go=magnetize(drag.box,drag.near,[mv.x,mv.y,0],[0,1],e);
   }
   /* 크기 손잡이: 끄는 면이 옆 모양의 면에 닿거나 크기가 같아지면 붙는다. 돌린 모양·비율 유지(Shift)는 모눈만 */
   const grown=(k,length,delta,sign,mirror)=>{
     const mid=e.altKey,plain=Math.max(.1,length+round(delta*sign*(mid?2:1)));
     if(!sign||mid||e.shiftKey||d.snap<.1)return plain;
     const side=k===0&&mirror?-sign:sign,edge=(side>0?drag.box.max:drag.box.min)[k]+delta*sign*side,raw=length+delta*sign;
     const hit=DesignMagnet.size(drag.box,drag.near,k,edge,side,raw,1,reach());
     if(!hit||raw+hit.shift*side<.1)return plain;
     const at={min:drag.box.min.slice(),max:drag.box.max.slice()};(side>0?at.max:at.min)[k]=edge+hit.shift;
     guides.push(...hit.guides.map(g=>({...g,box:at})));return raw+hit.shift*side;
   };
   for(const [o,initial] of objects){
     if(h?.lift){
       if(o.group)o.pos[2]=initial.pos[2]+Math.max(-drag.box.min[2],go[2]);
       else{o.pos[2]=initial.pos[2];setClearance(o,Math.max(0,clearance(o)+go[2]));}
     }else if(h&&o.group){
       const {size,pos}=h.object,delta=movement.toArray();
       if(h.height)delta[2]=dz;
       guides=[];let scale=size.map((v,k)=>v?grown(k,v,delta[k],h.sign[k])/v:1);
       if(e.shiftKey)scale.fill(Math.max(...scale.filter((v,k)=>h.sign[k])));
       o.size=initial.size.map((v,k)=>v*scale[k]);
       if(initial.spacing)o.params.spacing=initial.spacing*scale[1];
       if(initial.rep)o.params.rep={...initial.rep,gap:initial.rep.gap*scale[Math.max(0,'xyz'.indexOf(initial.rep.way))]};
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
       const straight=!o.rot.some(a=>a%360)&&!initial.rep&&o.type!=='ribs';
       let ns=initial.size.map((v,k)=>straight?grown(k,v,delta[k],sg[k],o.mirror):Math.max(.1,v+round(delta[k]*sg[k]*(mid?2:1))));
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
     }else{
       o.pos=initial.pos.map((v,k)=>k===2?v:v+go[k]);   // 높이(z)는 그대로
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
   angleLabel.hidden=true;guides=[];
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
     else if(ctrl&&(key==='a'||e.code==='KeyA'))action=()=>{getSelection().removeAllRanges();d.selection=d.objects.filter(o=>o.type!=='blade'&&selectable(o)).map(o=>o.id);history.select();render(parts);};
     else if(!ctrl&&!e.altKey&&!field&&e.code==='KeyW')action=()=>pick.click();
     else if(!ctrl&&!e.altKey&&!field&&e.code==='KeyM')action=()=>gaugeButton.click();
     else if(!ctrl&&!e.altKey&&!field&&e.code==='KeyD')action=()=>{if(!attachButton.disabled)drop();};
     else if(!ctrl&&!e.altKey&&!field&&e.code==='KeyF')action=home;
     else if(!ctrl&&!e.altKey&&!field&&e.code==='KeyL')action=()=>{if(movable().length){alignPop.open=!alignPop.open;alignPop.firstChild.focus();}};
     else if(key==='escape'&&(alignPop.open||flipPop.open))action=()=>{alignPop.open=flipPop.open=false;};
     else if(key==='escape'&&(picking||d.selection.length))action=()=>{if(picking){picking=false;buttons();}else select(null);};
     else if(ctrl&&key==='g')action=()=>group(e.shiftKey);
     else if(ctrl&&key==='d')action=()=>duplicate(false);
     else if(!ctrl&&(key==='delete'||key==='backspace'))action=remove;
     else if(!ctrl&&delta&&!field&&movable().length)action=()=>{
       for(const o of movable()){
         const step=delta[1]*(e.shiftKey?.1:d.snap<.1?step1:d.snap);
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
 /* 서보모터·뒷부품 자리에 두면 그 자리에 큰 경고를 띄운다 */
 const alarm=document.createElement('output');alarm.id='dzAlarm';alarm.hidden=true;alarm.setAttribute('role','alert');view.after(alarm);
 let alarmSpot=null;
 function setAlarm(clash){
   alarmSpot=clash?new T.Vector3(...clash.spot):null;alarm.hidden=!clash;
   const words=clash?'⚠ 여기는 '+clash.place:'';
   if(clash&&alarm.dataset.words!==words){alarm.dataset.words=words;alarm.innerHTML='<b>'+words+'</b><small>로봇에 끼울 수 없으니 다른 곳에 놓아요</small>';}
 }
 function placeAlarm(){
   if(!alarmSpot)return;
   const p=alarmSpot.clone().project(cam),w=main.clientWidth,h=main.clientHeight,half=alarm.offsetWidth/2+8;
   const right=w-half-(props.offsetWidth&&getComputedStyle(props).visibility!=='hidden'?props.offsetWidth+16:0);
   const x=Math.max(Math.min(aspectPad()+half,right),Math.min(right,(p.x+1)/2*view.clientWidth)),y=Math.max(toolbarBottom()+alarm.offsetHeight+22,Math.min(h-90,(1-p.y)/2*view.clientHeight));
   alarm.style.left=x+'px';alarm.style.top=y+'px';
 }
 scene.pad=aspectPad;scene.look=look;scene.layers={overlay,grid};scene.colorOf=o=>o?COLORS[kindOf(o)]:0xadb7c5;
 scene.tick=()=>{
   if(!seen&&parts.length&&desk.offsetWidth){seen=true;home();}      // 탭을 처음 열 때 비스듬히 본다
   tick();hands.tick();placeAlarm();
 };
 return {alarm:setAlarm,show,render,buttons,placeNew,openFiles,clearPlane:()=>{hands.stop();setPlane(null);},plane:()=>plane,colorOf:o=>COLORS[kindOf(o)]};
}
