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
    <article><h3>1 · 아이디어</h3>어떤 발끝이 잘 걸을까요? 바꾸고 싶은 모양을 그려 보세요.</article>
    <article><h3>2 · 기본 파일 받기</h3>
      <button data-file="base">⬇ 아랫다리 편집용 기본 모델 (.stl)</button>
      <button data-file="G">⬇ 거미다리 원형 (참고용 .stl)</button>
      <button data-file="H">⬇ 거울 짝 H (참고용 .stl)</button>
    </article>
    <article><h3>3 · 틴커캐드</h3>
      <a href="https://www.tinkercad.com/" target="_blank" rel="noopener noreferrer">틴커캐드 열기 ↗</a> → 새 디자인 → 가져오기에서 lowerleg_base.stl을 골라요. mm, 100%로 열고 모터가 들어갈 창과 나사 구멍은 그대로 두세요. 발끝을 바꾼 뒤 내보내기에서 STL을 골라요.</article>
    <article><h3>4 · 내 STL 겹쳐 보기</h3>
      <span style="color:#84c4ff">파랑 · 기본</span>　<span style="color:#ffb775">주황 · 내 모양</span><br>
      파일은 이 컴퓨터에서만 열어요. 어디에도 보내지 않아요.
      <label>여기나 3D 화면에 끌어 놓기 (20MB 이하)<input type="file" accept=".stl"></label>
      <output aria-live="polite"></output>
      <label><input id="shadowG" type="checkbox" checked> 회색 · 참고 그림자</label>
      <label><input id="wireD" type="checkbox"> 선으로 보기</label>
      <label>투명도 <input id="alphaD" type="range" min="0" max="95" value="45"></label>
      <label>단면 높이 <span id="cutValue"></span><input id="cutD" type="range" min="0" max="17.3" step=".1" value="17.3"></label>
      화면을 끌어 돌리고 휠로 확대해요.<br>
      <button id="resetD">위에서 보기</button> <button id="sideD">옆에서 보기</button>
      <button id="zoomInD">확대</button> <button id="zoomOutD">축소</button>
      <fieldset disabled><legend>내 모양 맞추기</legend>
      ${['X','Y','Z'].map(a=>`<label>${a} 이동 <span>0 mm</span><input type="range" min="-100" max="100" step=".1" value="0"></label>`).join('')}
      <button id="turnD">180° 돌리기</button> <button id="flipD">좌우 뒤집기</button> <button id="alignD">다시 맞추기</button></fieldset>
    </article>
    <article aria-disabled="true"><h3>5 · 점검</h3>다음 업데이트에서 열려요.</article>
    <article aria-disabled="true"><h3>6 · 출력·결합</h3>다음 업데이트에서 열려요.</article>`;
  panel.querySelectorAll('button').forEach(b=>{b.type='button'; b.title=b.textContent; b.setAttribute('aria-label',b.title);});
  const G=DesignGeom, decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const bytes=decode(window.DESIGN_BASE), base=G.read(bytes.buffer);
  const original=new Float32Array(decode(window.PARTS.find(p=>p.id==='G').data).buffer);
  const box=G.bounds(base);
  for(const b of panel.querySelectorAll('[data-file]')) b.onclick=()=>{
    const key=b.dataset.file, a=document.createElement('a');
    a.download='lowerleg_'+key+'.stl';
    a.href=URL.createObjectURL(new Blob([key==='base'?bytes:G.write(original,key==='H')],{type:'model/stl'}));
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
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
  let mine, offset, serial=0;
  function update(){
    ref.visible=find('#shadowG').checked;
    plane.constant=+find('#cutD').value;
    find('#cutValue').textContent=plane.constant>box.max[2]?'전체':plane.constant+' mm';
    for(const mesh of [ref,blue,mine]) if(mesh){
      mesh.material.opacity=(1-find('#alphaD').value/100)*(mesh===ref ? .55 : 1);
      mesh.material.wireframe=find('#wireD').checked;
    }
    if(mine) panel.querySelectorAll('fieldset input').forEach((r,j)=>{
      r.previousElementSibling.textContent=r.value+' mm';
      mine.position.setComponent(j,offset[j]+Number(r.value));
    });
  }
  panel.oninput=update;
  panel.addEventListener('keydown',e=>{
    if(e.target.type==='range') e.stopPropagation();
  });
  update();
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
    find('output').textContent=label+' · 삼각형 '+(p.length/9).toLocaleString()+'개\n크기 '+dims(size)+' mm\n부피 '+G.volume(p).toFixed(1)+' mm³'+(p===base?'':'\n기본과 차이 '+dims(size.map((x,i)=>x-box.size[i]))+' mm');
  }
  info(base,'기본');
  const sliders=panel.querySelectorAll('fieldset input');
  function align(){
    mine.scale.set(1,1,1);
    sliders.forEach(r=>r.value=0);
    update();
  }
  find('#alignD').onclick=align;
  find('#turnD').onclick=()=>{mine.scale.x*=-1; mine.scale.y*=-1;};
  find('#flipD').onclick=()=>{mine.scale.x*=-1;};
  async function load(file){
    if(!file)return;
    const id=++serial;
    try{
      if(file.size>G.maxBytes) throw Error('20MB 이하의 파일을 골라 주세요.');
      const buf=await file.arrayBuffer();
      if(id!==serial)return;
      const p=G.read(buf), a=G.anchor(p);
      info(p,'내 모양');
      // 윗면 중심을 회전축으로 두어 뒤집어도 창 위치가 유지된다.
      offset=G.anchor(base);
      for(let i=0;i<p.length;i++) p[i]-=a[i%3];
      if(mine){ world.remove(mine); mine.geometry.dispose(); mine.material.dispose(); }
      mine=model(p,0xff781c,2);
      mine.position.set(...offset);
      find('fieldset').disabled=false;
      align();
    }catch(e){find('output').textContent=e.message;}
  }
  find('input[type=file]').onchange=e=>{load(e.target.files[0]); e.target.value='';};
  for(const el of [panel,view]){
    el.ondragover=e=>e.preventDefault();
    el.ondrop=e=>{e.preventDefault(); e.stopPropagation(); load(e.dataTransfer.files[0]);};
  }
})();
