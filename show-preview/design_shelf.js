/* 📸 설계 모아 두기 · 📄 설계 카드
   고치기 전 모양을 사진과 함께 모아 두고 다시 꺼내 견준다. 설계 카드는 그림 한 장(PNG)으로 받아 과제로 내거나 인쇄한다.
   모두 이 컴퓨터(IndexedDB)에만 있고, 왼쪽 위 «저장» 파일에 함께 들어간다. */
function DesignShelf({validDraft,d,box,gen,mount,colorOf,store,load,changed}){
 const T=THREE,MAX=8,$=s=>box.querySelector(s);
 let list=[];
 const levels=['서포트 없음','서포트 조금','서포트 많음'];
 function measure(){
   const built=DesignShapes.build(d,gen,mount),s=DesignCheck.stats(built.mesh),g=DesignGeom.bounds(built.mesh);
   const support=DesignSupport.compute(built.parts);
   if(!support.rows.length)throw Error("도형을 다리 가까이 옮겨 주세요");
   return {parts:built.parts,length:g.size[1],thick:d.thickness,weight:s.weight,support:support.level,strong:window.DesignTab?.strong?.(support)||0};
 }
 // 화면의 3D 와 따로 작은 장면을 만들어 찍는다. 다 찍으면 바로 치운다
 function snap(parts,views){
   const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),scene=new T.Scene(),light=new T.DirectionalLight(0xffffff,.75);
   scene.add(new T.AmbientLight(0xffffff,.55),light);
   for(const {mesh,o} of parts){
     if(o?.hole)continue;
     const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(mesh,3));g.computeVertexNormals();
     scene.add(new T.Mesh(g,new T.MeshLambertMaterial({color:o?colorOf(o):0xe9edf5,side:T.DoubleSide})),
       new T.LineSegments(new T.EdgesGeometry(g,35),new T.LineBasicMaterial({color:0x3b4560})));
   }
   const b=DesignGeom.bounds(DesignGen.join(parts.filter(p=>!p.o?.hole).map(p=>p.mesh))),center=new T.Vector3(...b.center);
   const out=views.map(([dir,w,h])=>{
     r.setSize(w,h,false);
     const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,900),v=new T.Vector3(...dir).normalize();
     cam.up.set(0,0,1);if(Math.abs(v.z)>.99)cam.up.set(0,1,0);
     cam.position.copy(center).addScaledVector(v,400);cam.lookAt(center);cam.updateMatrixWorld();
     const span=[0,1].map(i=>new T.Vector3().setFromMatrixColumn(cam.matrixWorld,i).toArray().reduce((s,x,k)=>s+Math.abs(x)*b.size[k],0));
     cam.zoom=.9*Math.min(w/span[0],h/span[1]);cam.updateProjectionMatrix();
     light.position.copy(cam.position).add(new T.Vector3(60,-40,160));
     r.render(scene,cam);return r.domElement.toDataURL('image/png');
   });
   scene.traverse(x=>{x.geometry?.dispose();x.material?.dispose();});r.dispose();r.forceContextLoss();
   return out;
 }
 const words=s=>'⚖ '+s.weight.toFixed(1)+' g · 길이 '+Math.round(s.length)+' mm · '+levels[s.support]+(s.strong?' · 튼튼함 '+s.strong.toFixed(1)+'배':'');
 function button(parent,text,fn,title,id){
   const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);if(id)b.dataset.dz=id;b.onclick=fn;parent.append(b);return b;
 }
 const notify=()=>document.dispatchEvent(new Event('design-shelf'));
 function draw(){
   notify();
   tell();$('.count').textContent=list.length?list.length+'개':'';
   const rows=$('.rows');rows.replaceChildren();$('.empty').hidden=!!list.length;
   for(const it of list){
     const row=document.createElement('div');row.className='kept';
     const img=new Image();img.src=it.pic;img.alt='';
     const name=document.createElement('input');name.value=it.name;name.maxLength=20;name.setAttribute('aria-label','모아 둔 설계 이름');
     name.onchange=()=>{it.name=name.value.trim()||it.name;name.value=it.name;save();tell();notify();};
     const info=document.createElement('small');info.textContent=words(it.stats);
     const mid=document.createElement('div');mid.append(name,info);
     const act=document.createElement('div');act.className='act';
     button(act,'꺼내기',()=>{load({...it.doc,from:it.id});tell();toast('📸 «'+it.name+'» 꺼냈어요. ↶ 를 누르면 되돌아가요');},it.name+' 꺼내기','take-kept');
     button(act,'✕',()=>{if(!confirm('«'+it.name+'» 지울까요?'))return;list=list.filter(x=>x!==it);save();draw();},it.name+' 지우기','drop-kept');
     row.append(img,mid,act);rows.append(row);
   }
 }
 /* 설계 메모 머리에 지금 설계의 이름을 보인다. 모양이 그대로면 메모도 모아 둔 설계에 같이 적는다 */
 const shape=x=>JSON.stringify(x,(k,v)=>['vertices','selection','from','memo','animal','snap'].includes(k)||k==='tag'&&!v?undefined:v);
 const mine=()=>list.find(x=>x.id===d.from);
 function tell(){
   const it=mine(),el=document.getElementById('memoOf'),t=!it?'아직 안 모아 둔 모양':'📸 '+it.name+(shape(it.doc)===shape(d)?'':' 고치는 중');
   if(el&&el.textContent!==t){el.textContent=el.title=t;el.classList.toggle('no',!it);}
 }
 function memo(key){const it=mine();if(it&&shape(it.doc)===shape(d)){it.doc[key]=d[key];save();}}
 function save(){
   changed();
   return store(list).catch(()=>toast('⚠ 모아 두지 못했어요. 브라우저 저장 공간을 확인해 주세요.'));
 }
 function keep(){
   if(list.length>=MAX)return toast('📸 '+MAX+'개까지 모을 수 있어요. 안 쓰는 것을 지워 주세요');
   let s;try{s=measure();}catch(e){return toast('⚠ '+e.message);}
   const {parts,...stats}=s,n=Math.max(0,...list.map(x=>+/^(\d+)번째/.exec(x.name)?.[1]||0))+1;
   const id=Date.now();d.from=id;list.push({id,name:n+'번째 설계',doc:DesignDoc.copy(d),pic:snap(parts,[[[1,-1.25,1.15],220,150]])[0],stats});
   save();draw();toast('📸 모아 뒀어요. 이제 마음껏 고쳐 봐요!');
 }
 /* 설계 카드: 가로 A4 비율, 흰 바탕(인쇄용) */
 async function report(){
   let s;try{s=measure();}catch(e){return toast('⚠ '+e.message);}
   const W=1400,H=990,c=document.createElement('canvas');c.width=W;c.height=H;
   const g=c.getContext('2d'),font=(size,weight=500)=>{g.font=weight+' '+size+'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';};
   const image=src=>new Promise(done=>{const i=new Image();i.onload=()=>done(i);i.onerror=()=>done(null);i.src=src;});
   const shots=await Promise.all(snap(s.parts,[[[1,-1.25,1.15],1160,760],[[0,0,1],380,300],[[1,0,.0001],380,300],[[0,-1,.0001],380,300]]).map(image));
   const text=(t,x,y,size,color='#1b2436',weight)=>{font(size,weight);g.fillStyle=color;g.fillText(t,x,y);};
   const card=(x,y,w,h,fill='#f4f7fc')=>{g.fillStyle=fill;g.strokeStyle='#c9d4e8';g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,14):g.rect(x,y,w,h);g.fill();g.stroke();};
   function wrap(t,x,y,width,lines,size){
     font(size);g.fillStyle='#1b2436';let line='',n=0;
     for(const ch of t.replace(/\s+/g,' ')){
       if(g.measureText(line+ch).width>width){if(++n>=lines){g.fillText(line.slice(0,-1)+'…',x,y);return;}g.fillText(line,x,y);line='';y+=size*1.5;}
       line+=ch;
     }
     g.fillText(line,x,y);
   }
   const fit=(im,x,y,w,h)=>{if(!im)return;const k=Math.min(w/im.width,h/im.height);g.drawImage(im,x+(w-im.width*k)/2,y+(h-im.height*k)/2,im.width*k,im.height*k);};
   g.fillStyle='#fff';g.fillRect(0,0,W,H);g.textBaseline='alphabetic';
   text('🦿 내 다리 설계 카드',40,66,38,'#17365f',800);
   text('로봇 이름  '+(window.RobotIdentity?.name?.()||'스피봇'),470,64,22,'#4b5c7c',600);
   text('모둠 ____________   이름 ________________',870,64,22,'#4b5c7c');
   card(40,92,620,420);fit(shots[0],50,102,600,400);
   ['위에서','옆에서','발끝 쪽에서'].forEach((n,i)=>{const x=40+i*210;card(x,528,200,170);fit(shots[i+1],x+8,556,184,134);text(n,x+12,552,16,'#4b5c7c',700);});
   const foot=d.objects.find(o=>o.type==='foot'&&!o.hidden),rows=[['길이',s.length.toFixed(1)+' mm'],['뼈대 두께',s.thick.toFixed(1)+' mm'],['무게',s.weight.toFixed(1)+' g (속을 꽉 채웠을 때)'],['튼튼함',s.strong?'원래 다리의 '+s.strong.toFixed(1)+'배':'—'],['서포트',levels[s.support]],['끼운 발',foot?DesignFeet.STYLES[foot.params.style].name:'없음']];
   card(690,92,670,216);
   rows.forEach(([k,v],i)=>{const x=714+(i%2)*330,y=142+(i>>1)*62;text(k,x,y,18,'#4b5c7c',700);text(v,x,y+27,i===2?18:21,'#1b2436',700);});
   card(690,324,670,90,'#eef9f2');text('🐾 참고한 동물 (생체모방)',714,358,18,'#2c6b48',700);wrap(d.animal||'—',714,394,620,1,22);
   card(690,430,670,268,'#fff8ec');text('✏️ 왜 이 모양으로 만들었나요?',714,464,18,'#8a5a12',700);wrap(d.memo||'—',714,502,620,6,21);
   text('📸 지나온 설계',40,742,22,'#17365f',800);
   const past=list.slice(-5),pics=await Promise.all(past.map(x=>image(x.pic)));
   if(!past.length){card(40,760,1320,170);text('고치기 전 모양을 «설계 모아 두기»에 모아 두면 여기에 나와요.',70,852,20,'#6b7a96');}
   past.forEach((x,i)=>{const X=40+i*266;card(X,760,254,190);fit(pics[i],X+10,768,234,118);text(x.name.slice(0,14),X+14,908,17,'#1b2436',700);text('⚖ '+x.stats.weight.toFixed(1)+' g · '+levels[x.stats.support],X+14,934,15,'#4b5c7c');});
   text('4Leg Spider Robot Studio · '+new Date().toLocaleDateString('ko-KR'),40,976,14,'#8592ab');
   const blob=await new Promise(done=>c.toBlob(done,'image/png')),a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download='내다리_설계카드.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
   toast('📄 설계 카드를 받았어요. 과제로 내거나 인쇄할 수 있어요');
 }
 box.innerHTML='<summary>📸 설계 모아 두기 <small class="count"></small></summary><p class="empty">고치기 전에 모아 두면 언제든 다시 꺼내 견줄 수 있어요.</p><div class="rows"></div><div class="do"></div>';
 button($('.do'),'📸 지금 모양 모아 두기',keep,'지금 모양을 사진과 함께 모아 둬요','keep').className='pri';
 button($('.do'),'📄 설계 카드 받기',report,'그림·숫자·메모를 한 장으로 받아요 (PNG)','report');
 const css=document.createElement('style');
 css.textContent=`#side #memoD{height:110px;white-space:pre-wrap;font:14px/1.55 inherit;font-family:inherit}#memoBox summary{display:flex;align-items:center;gap:6px}#memoBox summary::before{content:'▶';font-size:10px}#memoBox[open] summary::before{content:'▼'}#memoOf{margin-left:auto;min-width:0;max-width:52%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 8px;border-radius:9px;background:#24406e;color:#dbe8ff;font-size:12px;font-weight:700}#memoOf.no{background:none;color:#8ea0c4;font-weight:400}#shelfBox p{margin:4px 0 8px;color:#a9b8d8;font-size:13px}#shelfBox .do{display:grid;grid-template-columns:1fr 1fr;gap:6px}#shelfBox .do button{min-height:36px;padding:4px 6px;font-size:13px}
 #shelfBox .kept{display:grid;grid-template-columns:84px minmax(0,1fr) auto;gap:8px;align-items:center;margin-bottom:6px;padding:5px;border:1px solid #3a4a6e;border-radius:8px;background:#111a2c}
 #shelfBox .kept img{width:84px;height:58px;object-fit:contain;border-radius:6px;background:#22304d}#shelfBox .kept input{box-sizing:border-box;width:100%;padding:2px 5px;border:1px solid transparent;border-radius:5px;background:none;color:#fff;font-weight:700;font-size:13px}#shelfBox .kept input:hover,#shelfBox .kept input:focus{border-color:#53668d;background:#0f1726}
 #shelfBox .kept small{display:block;padding-left:5px;color:#a9b8d8;font-size:11.5px;line-height:1.4}#shelfBox .kept .act{display:grid;gap:4px}#shelfBox .kept .act button{padding:3px 8px;font-size:12px}`;
 document.head.append(css);draw();
 return {report,memo,name:tell,list:()=>list,set(v){list=(Array.isArray(v)?v:[]).filter(x=>validDraft(x?.doc)&&Number.isFinite(x.stats?.weight)&&Number.isFinite(x.stats.length)&&(!x.stats.strong||Number.isFinite(x.stats.strong))&&/^data:image\//.test(x.pic)).slice(0,MAX);draw();}};
}

/* 작업 파일에서만 같은 좌표를 공유한다. 브라우저 복구 기록은 건드리지 않는다. */
DesignShelf.toFile=function(data){
 const meshes=[];
 function pack(doc){
   if(!doc)return doc;
   return {...doc,objects:doc.objects.map(o=>{
     const {vertices,...params}=o.params;
     if(!Array.isArray(vertices))return o;
     let ref=meshes.findIndex(a=>a===vertices||a.length===vertices.length&&a.every((x,i)=>x===vertices[i]));
     if(ref<0)ref=meshes.push(vertices)-1;
     return {...o,params:{...params,meshRef:ref}};
   })};
 }
 const doc=pack(data.doc),shelf=data.shelf.map(it=>({...it,doc:pack(it.doc)}));
 return meshes.length?{doc,shelf,meshes}:data;
};
