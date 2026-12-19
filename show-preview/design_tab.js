(() => {
  if (window.DESIGN_TAB_OFF === true) return;
  const panel=document.getElementById('designPanel'), find=s=>panel.querySelector(s);
  const style=document.createElement('style');
  style.textContent=`
    #designPanel{font-size:14px;color:#eaf1ff;line-height:1.6}
    #designPanel article{padding:12px;background:#182236;border:1px solid #384960;border-radius:12px;margin-bottom:9px}
    #designPanel h3{font-size:15px;color:#aad5ff;margin:0 0 5px}
    #designPanel button{padding:7px;margin:3px 0;white-space:normal;height:auto}
    #designPanel [data-file],#designPanel input[type=file]{width:100%}
    #designPanel label{display:block;margin:6px 0}
    #designPanel input[type=range]{width:100%;vertical-align:middle}
    #designPanel a{color:#9cd7ff}
    #designPanel fieldset{min-width:0;border:1px solid #536683;border-radius:8px;margin:8px 0}
    #designPanel output{display:block;white-space:pre-line;color:#ffe2b2}
    #dzView{display:none}
    body[data-mode=design] #dzView{display:block;position:absolute;inset:0;touch-action:none;z-index:5;cursor:grab}
    body[data-mode=design] #main>#cv{height:100%}
    body[data-mode=design] #main>:is(#info,#mBadge,#pLoadBox,#pStabBox,#playBar){display:none!important}
    body[data-mode=design] #bar>:not(#layoutSideToggle){display:none!important}
  `;
  document.head.append(style);
  panel.innerHTML=`
    <article><h3>어떤 발끝을 만들까요?</h3>도마뱀의 돌기, 고양이의 발톱, 개구리의 넓은 발을 떠올려 보세요.<label>내 가설<textarea id="goalD" style="width:100%" placeholder="발끝을 뾰족하게 하면 덜 미끄러질 것이다"></textarea></label></article>
    <article><h3>기본 파일 받기</h3>
      <button data-file="base">⬇ 아랫다리 편집용 기본 모델 (.stl)</button>
      <button data-file="G">⬇ 거미다리 원형 (참고용 .stl)</button>
      <button data-file="H">⬇ 거울 짝 H (참고용 .stl)</button>
      <button data-file="holes">⬇ 구멍 틀 (.stl)</button>
      틴커캐드에서 틀을 ‘구멍’으로 바꾸고 모양을 겹쳐 그룹으로 묶어요.
    </article>
    <article><h3>틴커캐드</h3>
      <a href="https://www.tinkercad.com/" target="_blank" rel="noopener noreferrer">틴커캐드 열기 ↗</a> → 새 디자인 → 가져오기에서 lowerleg_base.stl을 골라요. mm, 100%로 열고 모터가 들어갈 창과 나사 구멍은 그대로 두세요. 발끝을 바꾼 뒤 내보내기에서 STL을 골라요.</article>
    <article><h3>내 STL 겹쳐 보기</h3>
      <span style="color:#84c4ff">파랑 · 기본</span>　<span style="color:#ffb775">주황 · 내 모양</span><br>
      파일은 이 컴퓨터에서만 열어요. 어디에도 보내지 않아요.
      <label>여기나 3D 화면에 끌어 놓기 (20MB 이하)<input type="file" accept=".stl"></label>
      <output id="infoD" aria-live="polite"></output>
      <details id="settingsD"><summary>3D 보기 설정</summary><label><input type="checkbox" id="blueD"> 파랑 · 기본</label><label><input id="shadowG" type="checkbox" checked> 회색 · 참고 그림자</label>
      <label><input id="wireD" type="checkbox"> 선으로 보기</label>
      <label>투명도 <input id="alphaD" type="range" min="0" max="95" value="45"></label>
      <label>단면 높이 <span id="cutValue"></span><input id="cutD" type="range" min="0" max="17.3" step=".1" value="17.3"></label>
      화면을 끌어 돌리고 휠로 확대해요.<br>
      <button id="resetD">위에서 보기</button> <button id="sideD">옆에서 보기</button>
      <button id="zoomInD">확대</button> <button id="zoomOutD">축소</button></details>
      <fieldset disabled><legend>내 모양 맞추기</legend>
      ${['X','Y','Z'].map(a=>`<label>${a} 이동 <span>0 mm</span><input type="range" min="-100" max="100" step=".1" value="0"></label>`).join('')}
      <button id="turnD">180° 돌리기</button> <button id="flipD">좌우 뒤집기</button> <button id="alignD">다시 맞추기</button></fieldset>
      <label><input type="checkbox" id="saveD" checked> 지금 맞춘 위치로 저장 (끄면 자동 정렬만)</label>
      <button disabled id="mirrorD">내 모양의 거울 짝 받기</button>
    </article>
    <article><h3>점검</h3>
      <button disabled id="checkD">점검하기</button>
      <output aria-live="polite" id="reportD"></output>
      참고용입니다. 최종 확인은 출력물을 끼워 보는 것!</article>
    <article><h3>비교하고 생각하기</h3>
      <b>내 발도장</b> · 발끝에서 1 mm와 3 mm 안쪽을 잘랐어요. 바닥에 닿는 모양이에요. 넓다고 덜 미끄러지는 건 아니에요 — 실험으로 확인해요.
      <div style="overflow:auto"><table id="tableD" style="width:100%;table-layout:fixed;min-width:290px;text-align:center;font-size:12px"></table></div>
      길이와 무게의 %는 원형 대비예요.<hr>
    </article><article><b>마찰 실험 기록기</b> · 경사판을 천천히 기울여 로봇(또는 다리 조각)이 미끄러지기 시작한 각도를 적어요. 이건 경사판 실험으로만 알 수 있어요. 사이트가 예측하지 않아요.
      <div id="frictionD">${['원형','내 것'].map(name=>`<div class="angleD">${name}
        ${[1,2,3].map(i=>`<input type="number" autocomplete="off" aria-label="${name} ${i}회 각도" min="0" max="90" step="any" style="width:23%">`).join('')}°
        <output></output><div style="background:#72ceff;height:7px;width:0"></div></div>`).join('')}</div>
      <output id="deltaD" aria-live="polite"></output>출력해서 끼워 보세요.</article>`;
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
  function current(adjust=true){
    if(drawn)return drawn;
    return C.transform(mine.geometry.attributes.position.array,adjust?mine.scale.toArray():[1,1,1],
      adjust?mine.position.toArray():offset);
  }
  find('#mirrorD').onclick=()=>download('my_leg_mirror',G.write(
    C.mirror(current(find('#saveD').checked),mount.origin[0]),false,'Mirrored by 4Leg Spider Robot Studio'));
  find('#checkD').onclick=()=>{
    const p=current(),s=C.stats(p),parts=C.pieces(p);
    const lines=C.inspect(mount,p).map(({values,blocked,signal},i)=>
      signal+' '+(i?'나사 '+i+' 중심·지름':'창 왼쪽·아래·오른쪽·위')+' 차이 '+xyz(values)+' mm'+
      (blocked?' · 막혔거나 구멍을 못 찾았어요':signal==='⚠️'?' · 조금 어긋나요, 헐렁/빡빡할 수 있어요':signal==='❌'?' · 다시 맞춰 주세요':''));
    lines.push(parts.count===1?'✅ 한 덩어리예요':'❌ 떨어진 조각이 '+parts.count+'개 있어요(공중에 떠 있는 부분?)\n가장 작은 조각 크기 '+xyz(parts.small.size)+' mm · 중심 '+xyz(parts.small.center)+' mm',
      (s.fits?'✅ 4개 한 판 OK':'❌ 4개 한 판 안 돼요')+' (250 × 250 mm, 날을 눕혀 계산)',
      'PLA 무게 '+fmt(s.weight)+' g (꽉 찼을 때 최대치)',
      '아래로 45° 넘게 기운 면 '+fmt(s.over)+'% · 지금 방향에서 −Z가 아래예요. 서포트가 필요할 수 있어요.');
    find('#reportD').textContent=lines.join('\n');
  };
  function drawPrint(canvas,cut,scale){
    const ctx=canvas.getContext('2d');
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
    const data=mine?[...refs,C.stats(current())]:refs;
    const names=['원형 G','기본','내 것'];
    const relative=(x,y)=>fmt(x)+'<br>'+(x>=y?'+':'')+fmt(100*(x/y-1))+'%';
    const row=(title,fn)=>'<tr><th>'+title+'</th>'+data.map((s,i)=>'<td>'+fn(s,i)+'</td>').join('')+'</tr>';
    find('#tableD').innerHTML=row('모델',(_,i)=>names[i])+
      [1,3].map((d,j)=>row('발도장 '+d+' mm<br>(mm²)',(s,i)=>
        '<canvas width="140" height="84" style="width:100%;display:block" aria-label="'+names[i]+' '+d+' mm"></canvas>'+fmt(s.prints[j].area))).join('')+
      row('길이 mm',s=>relative(s.size[1],refs[0].size[1]))+row('부피 mm³',s=>fmt(s.volume))+
      row('무게 g',s=>relative(s.weight,refs[0].weight))+row('무게중심 x y z (mm)',s=>s.center.map(fmt).join('<br>'));
    const scale=Math.min(...data.map(s=>Math.min(130/s.size[0],76/s.size[2])));
    panel.querySelectorAll('#tableD canvas').forEach((c,i)=>drawPrint(c,data[i%data.length].prints[Math.floor(i/data.length)],scale));
  }
  let onShapeChange=()=>{};
  function changed(){
    onShapeChange();
    find('#reportD').textContent='';
    compare();
  }
  find('#frictionD').oninput=()=>{
    const rows=[...panel.querySelectorAll('.angleD')];
    const values=rows.map(row=>{
      const inputs=[...row.querySelectorAll('input')];
      const ok=inputs.every(r=>r.value!==''&&r.validity.valid);
      const avg=inputs.reduce((s,r)=>s+Number(r.value),0)/3;
      const mu=avg===90?Infinity:Math.tan(avg*Math.PI/180);
      row.querySelector('output').textContent=ok?'평균 '+fmt(avg)+'° · 정지마찰계수 ≈ '+fmt(mu):'0~90°로 세 번 적어 주세요';
      return ok&&Number.isFinite(mu)?mu:null;
    });
    rows.forEach((r,i)=>r.querySelector('div').style.width=100*values[i]/(Math.max(...values)||1)+'%');
    const [a,b]=values;
    find('#deltaD').textContent=values.includes(null)||!a?'비율을 계산할 수 없어요':a===b?'두 값이 같아요':
      '내 것이 원형보다 '+fmt(Math.abs(b/a-1)*100)+'% '+(b>a?'높아요':'낮아요');
  };
  const view=document.createElement('div');
  view.id='dzView';
  document.getElementById('main').append(view);
  const world=new THREE.Scene(), cam=new THREE.OrthographicCamera(-60,60,60,-60,.1,5000);
  world.background=new THREE.Color(0x101827);
  const controls=new THREE.OrbitControls(cam,view);
  const target=new THREE.Vector3(...box.center);
  function look(side){
    cam.position.copy(target).add(new THREE.Vector3(side?200:0,0,side?0:200));
    controls.target.copy(target); cam.zoom=1; controls.update(); cam.updateProjectionMatrix();
  }
  find('#resetD').onclick=()=>look(false);
  find('#sideD').onclick=()=>look(true);
  function zoom(factor){
    cam.zoom=Math.max(.1,Math.min(100,cam.zoom*factor));
    cam.updateProjectionMatrix();
  }
  find('#zoomInD').onclick=()=>zoom(1.25);
  find('#zoomOutD').onclick=()=>zoom(.8);
  look(false);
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
  let mine, drawn, offset, serial=0;
  function update(){
    blue.visible=find('#blueD').checked;
    ref.visible=find('#shadowG').checked;
    plane.constant=+find('#cutD').value;
    find('#cutValue').textContent=plane.constant>box.max[2]?'전체':plane.constant+' mm';
    for(const mesh of [ref,blue,mine]) if(mesh){
      mesh.material.opacity=(1-find('#alphaD').value/100)*(mesh===ref ? .55 : 1);
      mesh.material.wireframe=find('#wireD').checked;
    }
    if(mine&&!drawn) panel.querySelectorAll('fieldset input').forEach((r,j)=>{
      r.previousElementSibling.textContent=r.value+' mm';
      mine.position.setComponent(j,offset[j]+Number(r.value));
    });
  }
  panel.oninput=update;
  panel.addEventListener('keydown',e=>{
    if(e.target.type==='range'||e.target.type==='number') e.stopPropagation();
  });
  update();
  compare();
  window.drawDesign=renderer=>{
    const aspect=view.clientWidth/(view.clientHeight||1);
    if(!aspect)return;
    const h=Math.max(60,25/aspect);
    cam.left=-h*aspect; cam.right=h*aspect; cam.top=h; cam.bottom=-h;
    cam.updateProjectionMatrix();
    const old=renderer.localClippingEnabled;
    renderer.localClippingEnabled=true;
    try{renderer.render(world,cam);}finally{renderer.localClippingEnabled=old;}
  };
  function info(p,label){
    const size=G.bounds(p).size;
    const dims=v=>v.map(x=>x.toFixed(1)).join(' × ');
    find('#infoD').textContent=label+' · 삼각형 '+(p.length/9).toLocaleString()+'개\n크기 '+dims(size)+' mm\n부피 '+G.volume(p).toFixed(1)+' mm³'+(p===base?'':'\n기본과 차이 '+dims(size.map((x,i)=>x-box.size[i]))+' mm');
  }
  info(base,'기본');
  const sliders=panel.querySelectorAll('fieldset input');
  function align(){
    mine.scale.set(1,1,1);
    sliders.forEach(r=>r.value=0);
    update();changed();
  }
  sliders.forEach(r=>r.oninput=()=>{update();changed();});
  find('#alignD').onclick=align;
  find('#turnD').onclick=()=>{mine.scale.x*=-1; mine.scale.y*=-1;changed();};
  find('#flipD').onclick=()=>{mine.scale.x*=-1;changed();};
  function disposeMine(){
    if(mine){world.remove(mine);mine.geometry.dispose();mine.material.dispose();mine=null;}
  }
  function setDrawing(p){
    serial++;
    disposeMine();
    drawn=p;
    if(p)mine=model(p,0xff781c,2);
    find('fieldset').disabled=find('#mirrorD').disabled=true;
    find('#checkD').disabled=!p;
    update();changed();
  }
  const editor=DesignDraw(panel,view,base,setDrawing,kind=>{
    const p=current(),x=mount.origin[0];
    const mesh=kind==='plate'?DesignGen.join(DesignGen.arrange(p,x)):kind==='mirror'?C.mirror(p,x):p;
    download(kind==='stl'?'my_leg':'my_leg_'+kind,G.write(mesh,false,'Designed with 4Leg Spider Robot Studio'));
  });
  const F=DesignFit, btn=id=>find('[data-dz="'+id+'"]');
  const stock={G:original,H:new Float32Array(decode(window.PARTS.find(p=>p.id==='H').data).buffer)};
  const shapes=()=>{
    const p=current();
    return {G:F.place(p,base,stock.G),H:F.place(p,base,stock.H,true)};
  };
  const badge=document.createElement('button');
  badge.dataset.dz='restore-leg';
  badge.textContent='🦿 내 다리 적용 중 — 되돌리기';
  badge.style.cssText='position:absolute;bottom:84px;right:12px;z-index:12;background:#854210;border-radius:8px;padding:6px 10px;color:white;white-space:nowrap';
  view.parentNode.append(badge);
  const result=find('#fitResult');
  let job=0;
  function cancel(){
    job++;
    btn('cancel-fit').hidden=true;
    result.textContent='';
  }
  function sync(dirty=false){
    badge.hidden=!fittedLegs;
    btn('apply-leg').disabled=!mine&&!fittedLegs;
    btn('fit').disabled=!mine;
    btn('refit').hidden=!(dirty&&mine&&fittedLegs);
    const b=btn('apply-leg');
    b.title=b.textContent=fittedLegs?'원래 다리로 되돌리기':'내 다리로 바꾸기';
    b.setAttribute('aria-label',b.title);
    b.setAttribute('aria-pressed',!!fittedLegs);
  }
  function swap(next){
    const old=fittedLegs;
    fittedLegs=next;
    for(const it of items){
      if(!/^P_[GH]$/.test(it.key))continue;
      const part=studioPart(it.key.slice(2));
      it.obj.children[0].geometry=stlGeo(part);
      it.obj.children[1].geometry=part._e;
    }
    if(old)for(const part of Object.values(old)){part._g.dispose();part._e.dispose();}
    sync();
    phAnTok++;
    pcStop(); PC.run=null; PC.snaps=[]; showCache=null; PH.at=null;
    ldM=null;
    if(PH.on)phReset(true);
    else if(groundOn&&items.every(it=>it._flat)&&MODE.cur!=='asm')applyD(curD);
    if(ldOv?.visible)ldOverlayOn();
    return true;
  }
  function applyLeg(){
    if(!mine)return false;
    const next={};
    for(const [id,p] of Object.entries(shapes())){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(p,3));
      g.computeVertexNormals();
      const edges=p.length<450000?new THREE.EdgesGeometry(g,35):new THREE.BufferGeometry();
      g.userData.shared=edges.userData.shared=true;
      next[id]={id,vol:G.volume(p),_g:g,_e:edges};
    }
    return swap(next);
  }
  function restoreLeg(){return fittedLegs?swap(null):true;}
  badge.onclick=restoreLeg;
  btn('apply-leg').onclick=()=>fittedLegs?restoreLeg():applyLeg();
  btn('refit').onclick=applyLeg;
  btn('edit-leg').onclick=()=>DesignTab.goStep(2);
  for(const [id,mode] of [['walk','code'],['dance','show'],['walk-compare','lab']])
    btn(id).onclick=()=>setMode(mode,true);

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
        meshes.push({id,tag,group,local,points:cache.get(key)});
      });
    }
    return meshes;
  }
  async function fit(){
    cancel();
    if(!mine)return;
    const token=job;
    btn('cancel-fit').hidden=false;
    try{
      const parts=shapes(), meshes=fitScene(parts),legs=meshes.filter(x=>x.id&&x.tag);
      if(LEGTAGS.some(t=>!legs.some(x=>x.tag===t)||!jointPoints(t)))throw Error('조립 탭에서 네 다리를 먼저 완성해 주세요.');
      const solids={},refs={};
      for(const id of ['G','H']){
        solids[id]=F.solid(parts[id]); refs[id]=F.solid(stock[id]);
      }
      let pose=Array(12).fill(0);
      const frames=[pose];
      for(const s of ldSteps(MACROS['앞으로 걷기'])){
        const end=pose.map((x,i)=>x+s.d[i]);
        frames.push(pose.map((x,i)=>(x+end[i])/2),end);
        pose=end;
      }
      let standing='',height='',count=0,worst=0;
      const hit=new Set();
      for(const [i,d] of frames.entries()){
        result.textContent='걷기 점검 중 '+i+' / '+(frames.length-1);
        await new Promise(requestAnimationFrame);
        if(token!==job)return;
        const fk=phFK(d),tags=new Set();
        for(const x of meshes)x.world=x.tag?fk[x.tag].G[x.group].clone().multiply(x.local):x.local;
        for(const leg of legs){
          const inv=leg.world.clone().invert();
          for(const other of meshes){
            if(leg===other)continue;
            const mat=inv.clone().multiply(other.world);
            const depth=F.overlap(other.points,mat.elements,solids[leg.id],refs[leg.id]);
            if(depth){tags.add(leg.tag);worst=Math.max(worst,depth);}
          }
        }
        if(i===0){
          standing=tags.size?'❌ 서 있을 때 겹쳐요 · '+[...tags].join(', '):'✅ 서 있을 때 새 겹침을 찾지 못했어요.';
          const low=(t,p)=>Math.min(...legs.filter(x=>x.tag===t).map(x=>F.bottom(p[x.id],x.world.elements)));
          const z=LEGTAGS.map(t=>low(t,parts)),diff=z.map((v,k)=>v-low(LEGTAGS[k],stock));
          const gap=Math.max(...z)-Math.min(...z);
          height=(gap>1?'⚠️':'✅')+' 네 발 높이 차이 '+fmt(gap)+' mm'+(gap>1?' · 몸이 기울 수 있어요':'')+'\n원래 발끝보다 '+diff.map((v,k)=>LEGTAGS[k]+' '+fmt(Math.abs(v))+' mm '+(v<0?'낮음':'높음')).join(', ');
        }else if(tags.size){count++;tags.forEach(t=>hit.add(t));}
      }
      result.textContent=[standing,(count?'❌':'✅')+' 걸을 때 '+count+'/'+(frames.length-1)+'장 겹침 '+[...hit].join(', '),'가장 깊이 겹친 곳 약 '+fmt(worst)+' mm',height].join('\n');
      return {count,worst,standing,height};
    }catch(e){result.textContent='⚠️ '+e.message;}
    finally{if(job===token)btn('cancel-fit').hidden=true;}
  }
  btn('fit').onclick=fit;
  btn('cancel-fit').onclick=cancel;
  Object.assign(DesignTab,{applyLeg,restoreLeg,fit});
  onShapeChange=()=>{cancel();sync(true);};
  cancel();sync();
  async function load(file){
    if(!file)return;
    const id=++serial;
    try{
      if(file.size>G.maxBytes) throw Error('20MB 이하의 파일을 골라 주세요.');
      const buf=await file.arrayBuffer();
      if(id!==serial)return;
      const p=G.read(buf), m=G.mount(p), a=G.anchor(p,m||null);
      info(p,'내 모양');
      find('#infoD').textContent+='\n'+C.sizeWarning(base,p)+(m?'':'\n자동으로 못 맞췄어요, 직접 맞춰 주세요');
      offset=m?mount.origin:G.anchor(base,null);
      find('#mirrorD').disabled=find('#checkD').disabled=false;
      for(let i=0;i<p.length;i++) p[i]-=a[i%3];
      disposeMine();
      drawn=null;
      mine=model(p,0xff781c,2);
      mine.position.set(...offset);
      find('fieldset').disabled=false;
      align();
      editor.uploaded();
    }catch(e){find('#infoD').textContent=e.message;}
  }
  find('input[type=file]').onchange=e=>{load(e.target.files[0]); e.target.value='';};
  for(const el of [panel,view]){
    el.ondragover=e=>e.preventDefault();
    el.ondrop=e=>{e.preventDefault(); e.stopPropagation(); load(e.dataTransfer.files[0]);};
  }
})();
