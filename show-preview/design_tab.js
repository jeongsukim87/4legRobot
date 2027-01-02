(() => {
  if (window.DESIGN_TAB_OFF === true) return;
  const panel=document.getElementById('designPanel'), find=s=>panel.querySelector(s)||document.querySelector('#main '+s);
  const style=document.createElement('style');
  style.textContent=`
    #designPanel{font-size:13px;line-height:1.6}
    #designPanel article{padding:8px 10px;background:#1a1f2b;border:1px solid var(--line);border-radius:8px;margin:8px 0}
    #designPanel h3{font-size:14px;margin:0 0 5px}
    :is(#dzLibrary,#designPanel) :is([data-file],input[type=file]){width:100%;box-sizing:border-box}
    :is(#designPanel,#toolsD,#dzLibrary) label{display:block;margin:6px 0}
    :is(#designPanel,#toolsD) input[type=range]{width:100%;vertical-align:middle}
    :is(#designPanel,#dzLibrary) a{color:#9cc8ff}
    :is(#designPanel,#dzLibrary) output{display:block;white-space:pre-line;color:#ffe2b2}
    #bar #dzLegSwitch[aria-pressed=true]{background:#854210;color:white}
    #bar #dzLegSwitch[hidden],body[data-mode=design] #dzView[hidden]{display:none!important}
    #dzView{display:none}
    body[data-mode=design] #main>[data-dz=restore-leg]{right:190px!important;bottom:calc(var(--dzFlow,60px) + 24px)!important}
    @media(max-width:900px){body[data-mode=design] #main>[data-dz=restore-leg]{right:10px!important;bottom:auto!important;top:calc(var(--barB,50px) + 6px)}}
    body[data-mode=design] #dzView{display:block;position:absolute;inset:0;touch-action:none;z-index:5;cursor:grab}
    body[data-mode=design] #main>#cv{height:100%}
    body[data-mode=design] #main>:is(#info,#mBadge,#pLoadBox,#pStabBox,#playBar){display:none!important}
    body[data-mode=design] #bar{z-index:10}body[data-mode=design] #bar.dzPopOpen{z-index:35}
    body[data-mode=design] #bar>:not(#layoutSideToggle,.dzBar,.tourGrp){display:none!important}
    body:not([data-mode=design]) #bar>.dzBar{display:none!important}
  `;
  style.textContent+=DesignPics.css;
  document.head.append(style);
  panel.innerHTML=`
    <article><h3>기본 파일 받기</h3>
      <div class="dzRow"><button data-file="base">⬇ 아랫다리 편집용 기본 모델 (.stl)</button>
      <button data-file="G">⬇ 거미다리 원형 (참고용 .stl)</button>
      <button data-file="H">⬇ 거울 짝 H (참고용 .stl)</button>
      <button data-file="holes">⬇ 구멍 틀 (.stl)</button></div>
      틴커캐드에서 틀을 ‘구멍’으로 바꾸고 모양을 겹쳐 그룹으로 묶어요.
    </article>
    <article><h3>틴커캐드</h3>
      <a href="https://www.tinkercad.com/" target="_blank" rel="noopener noreferrer">틴커캐드 열기 ↗</a> → 새 디자인 → 가져오기에서 lowerleg_base.stl을 골라요. mm, 100%로 열고 모터가 들어갈 창과 나사 구멍은 그대로 두세요. 발끝을 바꾼 뒤 내보내기에서 STL이나 OBJ를 골라요.</article>
    <article>
      파일은 이 컴퓨터에서만 열어요. 어디에도 보내지 않아요.
      파일을 여기나 3D 화면에 끌어 놓아도 돼요 (20MB 이하).<input type="file" accept=".stl,.obj" hidden>
      <output id="infoD" aria-live="polite"></output>
      <details id="settingsD"><summary>3D 보기 설정</summary><label><input type="checkbox" id="blueD"> 기본 모델 겹쳐 보기 (파랑)</label>
      <!-- 위쪽 «👁 보기» 가 켜고 끄는 값. 여기서는 보이지 않게 둔다 -->
      <label hidden><input id="shadowG" type="checkbox" checked></label><label hidden><input type="checkbox" data-dz="show-servo" checked></label><label hidden><input type="checkbox" data-dz="show-servo-back" checked></label>
      <label><input id="wireD" type="checkbox"> 선으로 보기</label>
      <label>내 다리 투명하게 <input id="alphaD" type="range" min="0" max="95" value="0"></label>
      <label>단면 높이 <span id="cutValue"></span><input id="cutD" type="range" min="0" max="17.3" step=".1" value="17.3"></label>
      오른쪽 버튼을 누른 채 끌면 시점이 돌아가고, 휠로 확대해요 (휠 누르고 끌면 옮겨져요).</details>
    </article>
    <article><button disabled id="checkD">🔄 다시</button><output aria-live="polite" id="reportD"></output></article>
    <article><h3>⚖ 원래 다리와 견주기</h3>
      <div id="dzBars"></div>
      <details><summary>🔢 표로 보기</summary><div style="overflow:auto"><table id="tableD" style="width:100%;table-layout:fixed;min-width:290px;text-align:center;font-size:12px"></table></div>
      발도장은 발끝에서 1 mm·3 mm 안쪽을 자른 모양이에요. %는 원형과 견준 값이에요.</details>
    </article>`;
  panel.querySelectorAll('button').forEach(b=>{b.type='button'; b.title=b.textContent; b.setAttribute('aria-label',b.title);});
  const G=DesignGeom, decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const bytes=decode(window.DESIGN_BASE), base=G.read(bytes.buffer);
  const original=new Float32Array(decode(window.PARTS.find(p=>p.id==='G').data).buffer);
  const box=G.bounds(base);
  const C=DesignCheck,mount=G.mount(base),fmt=x=>Number.isFinite(x)?x.toFixed(2):'—';
  const xyz=a=>a.map(fmt).join(', ');
  function download(name,data){
    const a=document.createElement('a');
    a.download=name+'.stl';
    a.href=URL.createObjectURL(new Blob([data],{type:'model/stl'}));
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  for(const b of panel.querySelectorAll('[data-file]')) b.onclick=()=>{
    const k=b.dataset.file;
    download('lowerleg_'+k,k==='base'?bytes:k==='holes'?
      G.write(C.template(mount),false,'4Leg Spider Robot Studio hole template'):G.write(original,k==='H'));
  };
  function current(){solid();return drawn;}
  let usual=0;      // 원래 다리가 가장 힘든 곳의 값 (견주는 기준)
  function strength(support){
    if(!usual)usual=DesignSupport.stress(DesignSupport.compute([{mesh:C.transform(original,[1,1,1],G.align(base,original))}]).rows,mount.win.min[1]-1.5).max;
    const mine=DesignSupport.stress(support.rows,mount.win.min[1]-1.5);
    return {...mine,stock:usual,ratio:mine.max?usual/mine.max:0};
  }
  const ratioText=r=>(r>=1.45&&r<1.5)||(r>=.85&&r<.9)?(Math.floor(r*100)/100).toFixed(2):r.toFixed(1);
  const grade=a=>a.some(x=>x.signal==='❌')?'bad':a.some(x=>x.signal==='⚠️')?'warn':'ok';
  find('#checkD').onclick=()=>{
    const p=current();
    if(!p)return;
    const s=C.stats(p),parts=C.pieces(p),fits=C.inspect(mount,p),support=DesignSupport.compute(lastParts),strong=strength(support);
    if(!support.rows.length)return toast("도형을 다리 가까이 옮겨 주세요");
    const lines=fits.map(({values,blocked,signal},i)=>
      signal+' '+(i?'나사 '+i+' 중심·지름':'창 왼쪽·아래·오른쪽·위')+' 차이 '+xyz(values)+' mm'+(blocked?' · 막혔거나 구멍을 못 찾았어요':''));
    lines.push(parts.count===1?'✅ 한 덩어리예요':'❌ 떨어진 조각 '+parts.count+'개 · 가장 작은 조각 '+xyz(parts.small.size)+' mm',
      (s.fits?'✅':'❌')+' 4개 한 판 (250 × 250 mm)',
      (support.level?'⚠️':'✅')+' 서포트가 받칠 넓이 '+Math.round(support.area)+' mm² · 부피 '+Math.round(support.volume)+' mm³',
      (strong.ratio>=.9?'✅':'⚠️')+' 튼튼함은 원래 다리의 '+ratioText(strong.ratio)+'배 · 가장 힘든 곳은 발끝에서 '+Math.round(strong.y-support.rows[0]?.y)+' mm (어림한 값)',
      'PLA 무게 '+fmt(s.weight)+' g (꽉 찼을 때 최대치)');
    if(s.approximate)lines.push('겹친 부분이 있어 무게가 조금 크게 나올 수 있어요');
    if(p.servoBlocked)lines.unshift(servoWarning);
    lines.push('계산으로 살펴본 값이에요. 마지막 확인은 출력해서 끼워 보는 것!');
    find('#reportD').textContent=lines.join('\n');
    editor.report({mesh:p,parts:lastParts,support,strong,fits:s.fits,small:parts.count>1?parts.small:null,servoIds:hitIds,
      screws:fits.slice(1).map(x=>grade([x])),
      state:{servo:p.servoBlocked?'bad':grade(fits.slice(0,1)),screw:grade(fits.slice(1)),piece:parts.count===1?'ok':'bad',plate:s.fits?'ok':'bad',strong:strong.ratio>=.9?'ok':strong.ratio>=.55?'warn':'bad',support:support.level?'warn':'ok'}});
  };
  function drawPrint(canvas,cut,scale){
    canvas.style.aspectRatio='140 / 84';
    const ctx=screen2D(canvas,140,84,()=>drawPrint(canvas,cut,scale));
    ctx.clearRect(0,0,140,84);
    if(!cut.edges.length)return;
    const center=G.bounds(cut.edges.flat(1).flatMap(a=>[...a,0])).center;
    ctx.translate(70,42);ctx.scale(scale,-scale);ctx.translate(-center[0],-center[1]);
    ctx.strokeStyle='#90daff';ctx.lineWidth=1.6/scale;
    ctx.beginPath();
    for(const [a,b] of cut.edges){ctx.moveTo(...a);ctx.lineTo(...b);}
    ctx.stroke();
  }
  const refs=[C.stats(C.transform(original,[1,1,1],G.align(base,original))),C.stats(base)];
  function compare(){
    const data=drawn?[...refs,C.stats(current())]:refs;
    const names=['원형 G','기본','내 것'];
    const relative=(x,y)=>fmt(x)+'<br>'+(x>=y?'+':'')+fmt(100*(x/y-1))+'%';
    const row=(title,fn)=>'<tr><th>'+title+'</th>'+data.map((s,i)=>'<td>'+fn(s,i)+'</td>').join('')+'</tr>';
    find('#tableD').innerHTML=row('모델',(_,i)=>names[i])+
      [1,3].map((d,j)=>row('발도장 '+d+' mm<br>(mm²)',(s,i)=>
        '<canvas width="140" height="84" style="width:100%;display:block" aria-label="'+names[i]+' '+d+' mm"></canvas>'+fmt(s.prints[j].area))).join('')+
      row('길이 mm',s=>relative(s.size[1],refs[0].size[1]))+row('부피 mm³',s=>fmt(s.volume))+
      row('무게 g',s=>relative(s.weight,refs[0].weight))+row('무게중심 x y z (mm)',s=>s.center.map(fmt).join('<br>'));
    const own=data[2]||null,bar=(name,unit,value)=>{
      const a=value(refs[0]),b=own?value(own):0,max=Math.max(a,b)||1,row=(v,cls,who)=>'<div><i class="'+cls+'" style="width:'+(100*v/max)+'%"><em>'+who+' '+(+v.toFixed(1))+unit+'</em></i></div>';
      return '<div class="bar"><span>'+name+'</span>'+row(a,'','원래')+(own?row(b,'me','내 것'):'<div></div>')+'</div>';
    };
    find('#dzBars').innerHTML=bar('📏 길이',' mm',s=>s.size[1])+bar('⚖ 무게',' g',s=>s.weight)+bar('👣 발바닥',' mm²',s=>s.prints[0].area);
    const scale=Math.min(...data.map(s=>Math.min(130/s.size[0],76/s.size[2])));
    panel.querySelectorAll('#tableD canvas').forEach((c,i)=>drawPrint(c,data[i%data.length].prints[Math.floor(i/data.length)],scale));
  }
  let onShapeChange=()=>{};
  function changed(){
    onShapeChange();
    find('#reportD').textContent='';
    compare();
  }
  const view=document.createElement('div');
  view.id='dzView';
  document.getElementById('main').append(view);
  const world=new THREE.Scene(), cam=new THREE.OrthographicCamera(-60,60,60,-60,.1,5000);
  world.background=new THREE.Color(0x1b2030);      // 다른 탭의 3D 화면과 같은 바탕
  cam.up.set(0,0,1);
  const controls=new THREE.OrbitControls(cam,view);
  controls.mouseButtons={LEFT:-1,MIDDLE:THREE.MOUSE.PAN,RIGHT:THREE.MOUSE.ROTATE}; controls.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};  // 다른 탭과 같게: 오른쪽 끌기=돌리기 · 휠 누르고 끌기=옮기기 · 휠=확대 · 왼쪽=선택·이동
  controls.target.set(...box.center);cam.position.set(box.center[0]+100,box.center[1]-125,box.center[2]+115);controls.update();      // 처음 보는 방향은 design_editor 가 잡는다
  world.add(new THREE.HemisphereLight(0xffffff,0xaabbdd,1));
  const light=new THREE.DirectionalLight(0xffffff,.8);
  light.position.set(1,2,4); world.add(light);
  const plane=new THREE.Plane(new THREE.Vector3(0,0,-1),17.3);
  function model(p,color,order){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(p,3));
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color,transparent:true,side:THREE.DoubleSide,depthWrite:false,clippingPlanes:[plane]}));
    mesh.renderOrder=order;
    world.add(mesh); return mesh;
  }
  const ref=model(original,0x959ca8,0), blue=model(base,0x238cff,1);
  ref.position.set(...G.align(base,original));
  Object.assign(ref.material,{polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2});      // 내 다리와 겹친 면이 얼룩지지 않게
  let drawn, offset, loads=0, lazy=null;
  // 구멍 도형은 ① 설계에서는 계산을 미룬다. 다른 탭에서 내 다리를 쓸 때 그때 뚫는다.
  function solid(){
    if(drawn||!lazy)return;
    try{drawn=lazy();lazy=null;checkServoOf(drawn);}catch(e){toast('⚠ '+e.message);}
  }
  const checkServoOf=p=>{if(marks.length)p.servoBlocked=true;};
  const servoWarning='❌ 서보가 들어갈 길에 도형이 걸려요';
  const assembly=C.servoParts(mount,new Float32Array(decode(window.PARTS.find(p=>p.id==='L').data).buffer));
  const servo=new THREE.Group(),backPlate=new THREE.Group();
  world.add(servo,backPlate);
  const cube=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(.5,.5,1,32);
  round.rotateX(Math.PI/2);
  const red=new THREE.MeshBasicMaterial({color:0xff001c,transparent:true,opacity:.52,
    depthWrite:false,depthTest:false,clippingPlanes:[plane]});
  function guide(part,warning=false){
    const geometry=part.mesh?new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(part.mesh,3)):
      part.round?round:cube;
    if(part.mesh)geometry.computeVertexNormals();
    const obj=new THREE.Mesh(geometry,warning?red:new THREE.MeshLambertMaterial({
      color:part.back?0xff942e:part.screw?0x1a2740:0x7d93b8,transparent:true,
      opacity:part.screw ? .8 : .32,depthWrite:false,clippingPlanes:[plane]}));
    if(!part.mesh){obj.position.set(...part.center);obj.scale.set(...part.size);}
    obj.renderOrder=warning?8:part.screw?4:3;
    obj.raycast=()=>{};
    (part.back?backPlate:servo).add(obj);
    return obj;
  }
  assembly.forEach(p=>guide(p));
  let marks=[],lastParts=[],hitIds=[],hitServo=false,hitBack=false;
  function checkServo(result){
    for(const mark of marks)mark.parent.remove(mark);
    const hits=C.servoHits(result?.parts||[],assembly);
    marks=hits.map(hit=>guide(hit,true));
    lastParts=result?.parts||[];hitIds=[...new Set(hits.map(h=>h.id))];
    if(result)result.mesh.servoBlocked=!!hits.length;
    hitBack=hits.some(h=>h.back);hitServo=hits.some(h=>!h.back);
    // 걸린 자리 이름과 그 위치 (3D 화면의 경고 말풍선이 쓴다). 나사 구멍만 막은 때는 도형 자리를 알려 준다
    const bad=lastParts.find(p=>p.bad),place=hitServo&&hitBack?'서보모터와 뒷부품 자리예요':hitServo?'서보모터 자리예요':hitBack?'뒷부품 자리예요':bad?'서보와 나사가 들어갈 자리예요':'';
    stage.clash=place?{place,spot:hits.length?hits.reduce((a,h)=>h.size[0]*h.size[1]*h.size[2]>a.size[0]*a.size[1]*a.size[2]?h:a).center:G.bounds(bad.mesh).center}:null;
    return hits.length?'❌ 여기는 '+place+' — 비워 주세요':'';
  }
  function update(){
    for(const [group,id] of [[servo,'show-servo'],[backPlate,'show-servo-back']]){
      const on=find('[data-dz="'+id+'"]').checked||(group===servo?hitServo:hitBack);      // 숨겨도 걸리면 보여 준다
      group.visible=true;
      for(const part of group.children)part.visible=on||marks.includes(part);      // 걸리는 자리(빨강)는 부품을 숨겨도 보인다
    }
    blue.visible=find('#blueD').checked;
    ref.visible=find('#shadowG').checked;
    plane.constant=+find('#cutD').value;
    find('#cutValue').textContent=plane.constant>box.max[2]?'전체':plane.constant+' mm';
    if(plane.constant>box.max[2])plane.constant=1e6;
    for(const mesh of [ref,blue,...(world.userData.edit||[])]) if(mesh){
      const m=mesh.material,solid=1-find('#alphaD').value/100;
      m.opacity=mesh.userData.hole||mesh===ref ? .34*solid : Math.min(solid,mesh.userData.shapeOpacity??1);
      m.transparent=m.opacity<1;m.depthWrite=!m.transparent;      // 속이 찬 모양은 뒤가 비치지 않게
      m.wireframe=find('#wireD').checked;
    }
    world.userData.partsChanged?.();

  }
  const settingsBox=find('#settingsD'),fileInput=find('input[type=file]'),uploadCard=fileInput.closest('article');
  panel.oninput=settingsBox.oninput=update;
  for(const el of [panel,settingsBox])el.addEventListener('keydown',e=>{
    if(e.target.type==='range'||e.target.type==='number') e.stopPropagation();
  });
  update();
  compare();
  window.drawDesign=(renderer,scene,camera)=>{
    if(view.hidden){
      const w=view.parentElement.clientWidth,h=view.parentElement.clientHeight,pad=stage.pad?.()||0;
      if(pad)camera.setViewOffset(w,h,-pad/2,0,w,h);      // 왼쪽 창에 로봇이 가리지 않게 옆으로 민다
      const seen=race.busy?undefined:racing??preview;
      try{if(seen!==undefined)displayLegs(seen);renderer.render(scene,camera);}
      finally{if(seen!==undefined)displayLegs(fittedLegs);if(pad)camera.clearViewOffset();}
      return;
    }
    const aspect=view.clientWidth/(view.clientHeight||1);
    if(!aspect)return;
    const h=Math.max(60,25/aspect);
    // 왼쪽 주머니가 가린 만큼 화면 가운데를 오른쪽으로 옮긴다
    const middle=-(stage.pad?.()||0)*h/(view.clientHeight||1)/cam.zoom;
    cam.left=middle-h*aspect; cam.right=middle+h*aspect; cam.top=h; cam.bottom=-h;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();      // 재기 선·치수 글자가 지금 방향으로 그려지게 (한 박자 늦어 튀었다)
    stage.tick?.();stage.film.tick();
    const old=renderer.localClippingEnabled;
    renderer.localClippingEnabled=true;
    try{renderer.render(world,cam);}finally{renderer.localClippingEnabled=old;}
  };
  function info(p,label){
    const size=G.bounds(p).size;
    const dims=v=>v.map(x=>x.toFixed(1)).join(' × ');
    find('#infoD').textContent=label+' · 삼각형 '+(p.length/9).toLocaleString()+'개\n크기 '+dims(size)+' mm\n부피 '+(p.solids?C.stats(p).volume:G.volume(p)).toFixed(1)+' mm³'+(p===base?'':'\n기본과 차이 '+dims(size.map((x,i)=>x-box.size[i]))+' mm');
  }
  let makeRight=null,rightLeg=null;
  // 글자가 있으면 오른쪽 다리는 따로 만든다 (뒤집었을 때 글자가 바로 읽히게)
  function right(){
    if(!makeRight)return current();
    rightLeg??=makeRight();
    if(rightLeg.intrusion)throw Error('오른쪽 다리에서는 글자가 서보 자리에 걸려요. 글자를 조금 옮겨 주세요.');
    return rightLeg;
  }
  function setDrawing(p,make=null,twin=null){
    drawn=p;lazy=make;makeRight=twin;rightLeg=null;
    find('#checkD').disabled=!p;
    changed();
  }
  const stage={world,cam,controls,model,update,checkServo,combined:current,right};
  stage.film=DesignShow({scene:stage,view,mount,servo,backPlate,ghosts:[ref,blue],marks:()=>marks,red});
  const editor=DesignDraw(panel,view,base,setDrawing,kind=>{
    const p=current(),x=mount.origin[0];
    const mesh=kind==='plate'?DesignGen.join(DesignGen.arrange(p,x,right())):kind==='mirror'?C.mirror(right(),x):p;
    download(kind==='stl'?'my_leg':'my_leg_'+kind,G.write(mesh,false,'Designed with 4Leg Spider Robot Studio'));
  },stage);
  window.DesignTab.strong=support=>strength(support).ratio;
  const F=DesignFit, btn=id=>find('[data-dz="'+id+'"]');
  const stock={G:original,H:new Float32Array(decode(window.PARTS.find(p=>p.id==='H').data).buffer)};
  /* 어떤 설계든 두 짝의 다리로 만든다 (달리기 시합용) */
  function pairOf(doc){
    if(!doc)return {mesh:null,G:stock.G,H:stock.H};
    DesignDoc.syncBlade(doc);DesignFeet.sync(doc);
    const make=x=>{const p=DesignShapes.build(x,editor.gen,editor.mount).mesh;if(p.intrusion)throw Error('서보 자리에 걸려요');return p;};
    const mesh=make(doc);
    return {mesh,G:F.place(mesh,base,stock.G),H:F.place(DesignShapes.hasText(doc)?make(DesignShapes.twin(doc)):mesh,base,stock.H,true)};
  }
  const shapes=()=>{
    const p=current();
    return {G:F.place(p,base,stock.G),H:F.place(right(),base,stock.H,true)};
  };
  const badge=document.createElement('button');
  badge.dataset.dz='restore-leg';
  badge.textContent='🦿 내 다리 적용 중 — 되돌리기';
  badge.style.cssText='position:absolute;bottom:84px;right:12px;z-index:12;background:#854210;color:white;white-space:nowrap';
  badge.title=badge.textContent;badge.setAttribute('aria-label',badge.title);
  view.parentNode.append(badge);
  const result=find('#fitResult');
  let job=0;
  const nums=find('#fitNums'),progress=find('#fitBar'),map=find('#dzMap');
  let painted=[];
  function paint(tags){      // 부딪힌 다리를 빨갛게
    for(const [mesh,old] of painted){mesh.material.dispose();mesh.material=old;}
    painted=[];
    for(const it of items)if(/^P_[GH]$/.test(it.key)&&tags.has(legTagOf(it.name))){
      const mesh=it.obj.children[0],old=mesh.material;
      mesh.material=new THREE.MeshLambertMaterial({color:0xff4040,side:THREE.DoubleSide});painted.push([mesh,old]);
    }
  }
  function cancel(){
    job++;
    btn('cancel-fit').hidden=progress.hidden=true;btn('fit').hidden=false;
    result.textContent='';delete result.parentElement.dataset.s;nums.textContent='';nums.parentElement.hidden=true;
    map.querySelectorAll('g').forEach(g=>{delete g.dataset.s;});
    paint(new Set());
  }
  const race=DesignRace({box:find('#dzRace'),d:editor.d,gen:editor.gen,names:editor.names,kept:editor.kept,cancelFit:()=>cancel(),
    legs(doc){const two=pairOf(doc),parts=makeLegs(two),s=C.stats(two.mesh||original);return {parts,size:G.bounds(two.mesh||original).size[1],weight:s.weight,drop:()=>dispose(parts)};},
    /* 인자 없이 부르면 지금 다리로 돌아가는 함수를 준다 */
    wear(parts){if(!arguments.length){const old=fittedLegs;return ()=>{fittedLegs=old;displayLegs(old);};}fittedLegs=parts;displayLegs(parts);},
    show(parts){racing=parts;},changed:()=>sync()});
  // undefined follows the global selection, null previews stock legs.
  const legSwitch=document.getElementById('dzLegSwitch');
  let made=false;
  try{made=localStorage.getItem('dzLegMade')==='1';}catch{}
  let preview, fitting=false, outdated=false;
  function dispose(parts){
    if(parts)for(const part of Object.values(parts)){part._g.dispose();part._e.dispose();}
  }
  let racing;      // 달리기 시합에서 3D 로 보고 있는 다리
  function clearPreview(){dispose(preview);preview=undefined;}
  function reason(){
    return !drawn?'유효한 설계가 없어요':drawn.intrusion?'보호 구역을 침범했어요':'';
  }
  function ready(){
    if(!DesignTab.quiet())return false;
    stopMotion();musStop();return true;
  }
  function syncMode(){
    const active=MODE.cur==='design'&&DesignTab.step()===3;
    if(active!==fitting){
      fitting=active;
      view.hidden=active;
      clearPreview();
      if(active){
        orbit.enabled=true;
        if(!PH.run)ensureRobot();
        if(!fittedLegs&&!reason()&&ready())preview=tryLegs();
        race.preview();
      }else{race.stop();cancel();}
    }
    sync();
  }
  function compareLegs(){
    if(reason()||!ready())return;
    race.stop();cancel();      // 다른 다리의 결과가 남아 있지 않게
    if(preview!==undefined)clearPreview();
    else preview=fittedLegs?null:tryLegs();
    sync();
  }
  function refit(){
    if(fittedLegs)return applyLeg();
    if(reason()||!ready())return;
    const next=tryLegs();if(!next)return;
    clearPreview();preview=next;sync();
  }
  const mine=()=>preview===undefined?!!fittedLegs:!!preview;
  btn('leg-stock').onclick=()=>{if(mine())compareLegs();};
  btn('leg-mine').onclick=()=>{if(!mine())compareLegs();};
  function sync(dirty=false){
    const blocked=reason();
    if(dirty&&fittedLegs)outdated=true;
    btn('leg-stock').setAttribute('aria-pressed',!mine());btn('leg-mine').setAttribute('aria-pressed',mine());
    btn('leg-stock').disabled=btn('leg-mine').disabled=!!blocked||race.busy;
    if(!made&&!blocked&&(fitting||fittedLegs||DesignTab.custom())){
      made=true;
      try{localStorage.setItem('dzLegMade','1');}catch{}
    }
    legSwitch.hidden=!(fittedLegs||made&&(!blocked||lazy))||!['code','show','lab','ctrl'].includes(MODE.cur);
    legSwitch.setAttribute('aria-pressed',!!fittedLegs);
    legSwitch.textContent=fittedLegs?'↶ 원래 다리로 바꾸기':'🦿 내 다리로 바꾸기';
    legSwitch.title=fittedLegs?'지금은 내 다리예요. 원래 다리로 되돌려요':'설계 탭에서 만든 다리로 바꿔 끼워요';
    badge.hidden=fitting||!legSwitch.hidden||!fittedLegs;
    btn('apply-leg').disabled=!!blocked&&!fittedLegs||race.busy;
    btn('fit').disabled=btn('ask-fit').disabled=!drawn||race.busy;
    btn('refit').hidden=!!blocked||!fittedLegs||!outdated;
    const b=btn('apply-leg');
    b.title=b.textContent=fittedLegs?'↶ 원래 다리로 되돌리기':'✔ 다른 탭에서도 이 다리 쓰기';
    b.setAttribute('aria-label',b.title);
    b.setAttribute('aria-pressed',!!fittedLegs);
  }
  function displayLegs(parts){
    for(const it of items){
      if(!/^P_[GH]$/.test(it.key))continue;
      const id=it.key[2],part=parts?.[id]||PARTS.find(p=>p.id===id);
      it.obj.children[0].geometry=stlGeo(part);
      it.obj.children[1].geometry=part._e;
    }
  }
  function swap(next){
    race.stop();clearPreview();
    const old=fittedLegs;
    fittedLegs=next;outdated=false;
    displayLegs(next);
    dispose(old);
    sync();
    phAnTok++;
    pcStop(); PC.run=null; PC.snaps=[]; showCache=null; PH.at=null;
    ldM=null;
    if(PH.on)phReset(true);
    else if(groundOn&&items.every(it=>it._flat)&&MODE.cur!=='asm')applyD(curD);
    if(ldOv?.visible)ldOverlayOn();
    return true;
  }
  function makeLegs(two=shapes()){
    const next={};
    for(const id of ['G','H']){
      const p=two[id];
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(p,3));
      g.computeVertexNormals();
      const edges=p.length<450000?new THREE.EdgesGeometry(g,35):new THREE.BufferGeometry();
      g.userData.shared=edges.userData.shared=true;
      next[id]={id,vol:G.volume(p),_g:g,_e:edges};
    }
    return next;
  }
  function tryLegs(){
    try{return makeLegs();}catch(e){toast('⚠ '+e.message);return undefined;}
  }
  function applyLeg(){
    solid();
    if(reason()||!ready())return false;
    const next=tryLegs();
    return !!next&&swap(next);
  }
  function restoreLeg(){return fittedLegs?ready()&&swap(null):true;}
  badge.onclick=restoreLeg;
  legSwitch.onclick=btn('apply-leg').onclick=()=>fittedLegs?restoreLeg():applyLeg();
  btn('refit').onclick=refit;
  btn('edit-leg').onclick=()=>DesignTab.goStep(1);
  for(const [id,mode] of [['walk','code'],['dance','show']])
    btn(id).onclick=()=>{race.stop();if(fittedLegs||applyLeg())setMode(mode,true);};      // 내 다리를 끼운 채로 간다
  btn('ask-fit').onclick=()=>btn('fit').click();
  btn('walk-compare').onclick=()=>{find('#dzRace').scrollIntoView({block:'start',behavior:'smooth'});if(!race.busy)race.start();};

  // Sample obstacle surfaces once, then move samples into each leg's local frame.
  function samples(geo){
    const p=geo.attributes.position, idx=geo.index?.array, n=idx?.length||p.count;
    const out=[], stride=3*Math.max(1,Math.ceil(n/6000));
    const v=i=>new THREE.Vector3().fromBufferAttribute(p,idx?idx[i]:i);
    for(let i=0;i+2<n;i+=stride){
      const a=v(i),b=v(i+1),c=v(i+2);
      const steps=Math.min(12,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/3))||1;
      for(let j=0;j<=steps;j++)for(let k=0;k<=steps-j;k++){
        const u=j/steps,w=k/steps,r=1-u-w;
        out.push(a.x*r+b.x*u+c.x*w,a.y*r+b.y*u+c.y*w,a.z*r+b.z*u+c.z*w);
      }
    }
    return new Float32Array(out);
  }
  function fitScene(parts){
    ensureFlat();
    const meshes=[],cache=new Map();
    for(const it of items){
      const tag=legTagOf(it.name),group=legGroup(it.name);
      const flat=new THREE.Matrix4().compose(it._flat.p,it._flat.q,it.obj.scale);
      it.obj.updateWorldMatrix(true,true);
      const inv=it.obj.matrixWorld.clone().invert();
      it.obj.traverse(c=>{
        if(!c.isMesh||c.userData.labVis||c.userData.bar||!c.geometry.attributes.position)return;
        const id=c===it.obj.children[0]&&/^P_[GH]$/.test(it.key)?it.key[2]:null;
        const key=id||c.geometry;
        if(!cache.has(key))cache.set(key,samples(id?{attributes:{position:new THREE.BufferAttribute(parts[id],3)}}:c.geometry));
        const local=flat.clone().multiply(inv).multiply(c.matrixWorld);
        meshes.push({id,tag,group,local,points:cache.get(key),geometry:c.geometry});
      });
    }
    return meshes;
  }
  const GRAZE=1.5;      // 약 1 mm 간격으로 살피니 그보다 얕게 스치는 것은 부딪힌 것으로 세지 않는다 (기본 뼈대도 옆 부품에 0.9 mm 스친다)
  async function fit(){
    race.stop();cancel();
    if(!drawn)return;
    const own=mine();
    const token=job;
    btn('cancel-fit').hidden=progress.hidden=false;btn('fit').hidden=true;
    const poses=[];let walking=false;      // 자세마다 부딪힌 다리. 걷는 모습에 빨갛게 칠한다
    try{
      const parts=own?shapes():stock, meshes=fitScene(parts),legs=meshes.filter(x=>x.id&&x.tag);
      if(LEGTAGS.some(t=>!legs.some(x=>x.tag===t)||!jointPoints(t)))throw Error('조립 탭에서 네 다리를 먼저 완성해 주세요.');
      const solids={},refs={};
      for(const id of ['G','H']){
        solids[id]=F.solid(parts[id],false,DesignGeom.bounds(stock[id]).min); refs[id]=F.solid(stock[id]);
      }
      const added={},bounds={},obstacles=new Map();
      if(own)for(const {id,points} of legs)if(!added[id]){
        added[id]=F.additions(points,refs[id]);
        bounds[id]=new THREE.Box3().setFromArray(added[id]);
      }
      let pose=Array(12).fill(0);
      const frames=[pose];
      for(const s of ldSteps(MACROS['앞으로 걷기'])){
        const end=pose.map((x,i)=>x+s.d[i]);
        frames.push(pose.map((x,i)=>(x+end[i])/2),end);
        pose=end;
      }
      let standing='',height='',count=0,worst=0,gap=0,clock=0;
      const hit=new Set();
      progress.max=frames.length-1;
      for(const [i,d] of frames.entries()){
        progress.value=i;
        if(performance.now()-clock>24){await new Promise(requestAnimationFrame);clock=performance.now();}
        if(token!==job)return;
        const fk=phFK(d),tags=new Set();
        for(const x of meshes)x.world=x.tag?fk[x.tag].G[x.group].clone().multiply(x.local):x.local;
        for(const leg of legs){
          const inv=leg.world.clone().invert();
          for(const other of meshes){
            if(leg===other)continue;
            const mat=inv.clone().multiply(other.world);
            let depth=F.overlap(other.points,mat.elements,solids[leg.id],refs[leg.id]);
            // 얇은 판은 두께의 절반보다 깊게 잴 수 없어 상대 부품 안으로 들어간 깊이도 잰다.
            if(added[leg.id]?.length&&!other.id){
              const g=other.geometry;
              if(!g.boundingBox)g.computeBoundingBox();
              if(bounds[leg.id].intersectsBox(g.boundingBox.clone().applyMatrix4(mat))){
                if(!obstacles.has(g))obstacles.set(g,F.solid((g.index?g.toNonIndexed():g).attributes.position.array,true));
                depth=Math.max(depth,F.overlap(added[leg.id],mat.invert().elements,obstacles.get(g)));
              }
            }
            if(depth>=GRAZE){tags.add(leg.tag);worst=Math.max(worst,depth);}
          }
        }
        poses.push({d,tags});tags.forEach(t=>hit.add(t));
        map.querySelectorAll('g').forEach(g=>{g.dataset.s=hit.has(g.dataset.leg)?'bad':'ok';});
        if(i===0){
          standing=tags.size?'❌ 서 있을 때 겹쳐요 · '+[...tags].join(', '):'✅ 서 있을 때 새 겹침을 찾지 못했어요.';
          const low=(t,p)=>Math.min(...legs.filter(x=>x.tag===t).map(x=>F.bottom(p[x.id],x.world.elements)));
          const z=LEGTAGS.map(t=>low(t,parts)),diff=z.map((v,k)=>v-low(LEGTAGS[k],stock));
          gap=Math.max(...z)-Math.min(...z);
          height=(gap>1?'⚠️':'✅')+' 네 발 높이 차이 '+fmt(gap)+' mm'+(gap>1?' · 몸이 기울 수 있어요':'')+'\n원래 발끝보다 '+diff.map((v,k)=>LEGTAGS[k]+' '+fmt(Math.abs(v))+' mm '+(v<0?'낮음':'높음')).join(', ');
        }else if(tags.size)count++;
      }
      result.textContent=(own?'내 다리: ':'원래 다리: ')+(hit.size?(hit.size===LEGTAGS.length?'네':[...hit].join(', '))+' 다리가 부딪혀요':gap>1?'안 부딪혀요. 다리 길이가 달라 몸이 기울 수 있어요':'부딪히지 않고 잘 걸어요!');
      result.parentElement.dataset.s=hit.size?'bad':gap>1?'warn':'ok';
      nums.parentElement.hidden=false;
      nums.textContent=[standing,(count?'❌':'✅')+' 걸을 때 '+count+'/'+(frames.length-1)+'장 겹침 '+[...hit].join(', '),'가장 깊이 겹친 곳 약 '+fmt(worst)+' mm',height,'원래도 맞닿는 곳과 '+GRAZE+' mm보다 얕게 스치는 곳은 빼고, 약 1 mm 간격으로 살펴봤어요.'].join('\n');
      walking=true;walk(token,own,parts,poses,hit);
      return {count,worst,standing,height};
    }catch(e){result.textContent='⚠️ '+e.message;}
    finally{if(job===token&&!walking){btn('cancel-fit').hidden=progress.hidden=true;btn('fit').hidden=false;}}
  }
  /* 살펴본 다리로 진짜처럼 앞으로 걷는다. 부딪히는 순간에는 그 다리가 빨갛다 */
  async function walk(token,own,parts,poses,hit){
    const said=result.textContent,legs=makeLegs(own?parts:stock);let last='';
    const look=d=>{
      let best=null,least=Infinity;
      for(const p of poses){const n=p.d.reduce((s,v,i)=>s+Math.abs(v-d[i]),0);if(n<least){least=n;best=p;}}
      const now=[...best.tags].join();if(now!==last){last=now;paint(best.tags);}
    };
    progress.hidden=true;result.textContent=said+' 🚶';
    let got=null;
    try{got=await race.solo(legs,look);}catch(e){if(job===token)toast('⚠ '+e.message);}
    if(job===token){
      btn('cancel-fit').hidden=true;btn('fit').hidden=false;
      result.textContent=got?.fell?'🙃 걷다가 넘어졌어요. 다리 길이와 발 모양을 살펴봐요':said+(got?' '+Math.round(Math.abs(got.far))+' mm '+(got.far<0?'뒤로':'앞으로')+' 걸었어요':'');
      if(got?.fell)result.parentElement.dataset.s='bad';
      paint(hit);
    }
    if(walked)dispose(walked);walked=legs;
  }
  let walked=null;
  btn('fit').onclick=fit;
  btn('cancel-fit').onclick=()=>{race.stop();cancel();};
  Object.assign(DesignTab,{applyLeg,restoreLeg,fit,syncMode});
  onShapeChange=()=>{race.stop();clearPreview();cancel();sync(true);editor.stale();};
  cancel();syncMode();
  async function load(file){
    if(!file)return;
    const id=++loads;      // 읽는 동안 도형을 만져도 가져오기는 이어진다
    try{
      if(file.size>G.maxBytes) throw Error('20MB 이하의 파일을 골라 주세요.');
      const buf=await file.arrayBuffer();
      if(id!==loads)return;
      const p=/\.obj$/i.test(file.name)?G.readObj(new TextDecoder().decode(buf)):G.read(buf);
      const m=G.mount(p), a=G.anchor(p,m||null);
      info(p,'내 모양');
      find('#infoD').textContent+='\n'+C.sizeWarning(base,p)+(m?'':'\n자동으로 못 맞췄어요, 직접 맞춰 주세요');
      offset=m?mount.origin:G.anchor(base,null);
      for(let i=0;i<p.length;i++) p[i]-=a[i%3];
      editor.uploaded(C.transform(p,[1,1,1],offset));
    }catch(e){if(id!==loads)return; DesignTab.goStep(1); editor.openFiles(); find('#infoD').textContent=e.message;}
  }
  fileInput.onchange=e=>{load(e.target.files[0]); e.target.value='';};
  for(const el of [panel,view,uploadCard]){
    el.ondragover=e=>e.preventDefault();
    el.ondrop=e=>{e.preventDefault(); e.stopPropagation(); load(e.dataTransfer.files[0]);};
  }
})();