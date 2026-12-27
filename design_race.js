/* 🏁 누가 멀리 갈까? — 설계 탭 «끼워 보기» 안에서 다리만 바꿔 같은 걸음을 시키고 간 거리를 견준다 (2026-12-25)
   · 길이만 / 모양만 / 모아 둔 설계끼리. 원래 다리와 지금 내 다리는 늘 함께 달린다.
   · 물리 계산은 실험 탭과 같은 함수(phBuild·phControl)를 쓴다. 달리는 동안만 다리를 바꿔 끼우고, 멈추면 바로 원래대로 돌린다. */
function DesignRace({box,d,gen,names,kept,legs,wear,show,cancelFit,changed}){
 const COLORS=['#5fd0ff','#7ee2a8','#ff8fc7','#c9a2ff','#ffe066','#ff8a70','#9be15d','#6fa8ff'],WALK='앞으로 걷기',FPS=50;
 const KINDS={
   len:['📏 길이','길이만 바꾼 다리끼리 걸어요','💭 길면 멀리 갈까요? 이 걸음은 다리를 옆으로 저어서 가요. 키와 무게가 어떻게 달라지는지도 봐요.'],
   shape:['🦿 모양','기본 뼈대 다섯 가지와 걸어요','💭 걸음은 같은데 왜 달라질까요? 3D에서 발끝을 봐요.'],
   kept:['📸 모아 둔 설계','고치기 전 모양들과 걸어요','💭 무엇을 고쳤을 때 가장 달라졌나요?']};
 let kind='len',lanes=[],token=0,undo=null,wasOn=false,raf=0,marks=null,moved=0,busy=false;
 box.innerHTML='<h3>🏁 누가 멀리 갈까?</h3><div class="seg" role="group" aria-label="무엇을 바꿔 견줄까요">'+Object.entries(KINDS).map(([k,v])=>'<button type="button" data-race="'+k+'">'+v[0]+'</button>').join('')+'</div>'+
   '<p class="ask"></p><div class="lanes"></div><p class="win" aria-live="polite" hidden></p><button type="button" class="pri" data-dz="race-go"></button>';
 const q=s=>box.querySelector(s),go=q('[data-dz=race-go]');
 const num=n=>Math.round(n);
 function entrants(){
   const list=[{name:'원래 다리',color:'#a9b6d3',doc:null},{name:'지금 내 다리',color:'#ffb04f',doc:DesignDoc.copy(d),me:true}];
   const add=(name,doc)=>doc&&list.push({name,doc,color:COLORS[(list.length-2)%COLORS.length]});
   if(kind==='len')for(const mm of [-10,10,20])add('내 다리보다 '+Math.abs(mm)+' mm '+(mm<0?'짧게':'길게'),DesignBend.stretch(d,gen,mm));
   if(kind==='shape')gen.presets.forEach((p,i)=>{const doc=DesignDoc.create(gen);doc.thickness=d.thickness;doc.objects[0].params.points=structuredClone(p);add(names[i],doc);});
   if(kind==='kept')for(const it of kept())add(it.name,DesignDoc.copy(it.doc));
   return list;
 }
 function draw(){
   for(const b of box.querySelectorAll('[data-race]')){b.setAttribute('aria-pressed',b.dataset.race===kind);b.disabled=busy;}
   const done=lanes.length&&lanes.every(e=>e.at),none=kind==='kept'&&!kept().length;
   q('.ask').textContent=none?'📸 아래 «설계 모아 두기»에 모양을 모아 두면 여기서 함께 걸어요.':done?'줄을 누르면 그 다리로 걷는 모습을 3D로 봐요.':KINDS[kind][1]+'. 걸음과 바닥은 모두 같아요.';
   go.textContent=busy?'■ 멈추기':done?'🔄 다시 출발':'🏁 출발!';go.classList.toggle('pri',!busy&&!done);go.title=go.textContent;go.setAttribute('aria-label',go.textContent);
   const most=Math.max(50,...lanes.map(e=>e.far||0)),scale=Math.ceil(most/50)*50,wrap=q('.lanes');
   wrap.style.setProperty('--n',scale/50);wrap.replaceChildren();
   for(const e of lanes){
     const b=document.createElement('button');b.type='button';b.className='lane'+(e.me?' me':'');b.disabled=!e.frames||busy;b.style.setProperty('--c',e.color);b.setAttribute('aria-pressed',marks?.on===e);
     b.innerHTML='<b></b><em></em><span class="track"><i>🕷️</i></span><small></small>';
     b.children[0].textContent=e.name;b.children[1].textContent=e.why?'—':e.at?(e.fell?'🙃 ':'')+num(e.far)+' mm 갔어요':busy&&e.now?'계산 중…':'';
     b.children[3].textContent=e.why?'⚠ '+e.why:e.size?'다리 길이 '+num(e.size)+' mm · 무게 '+e.weight.toFixed(1)+' g'+(e.fell?' · 넘어졌어요':e.drag?' · 배가 끌려요':e.turn>15?' · 옆으로 휘어 갔어요':''):'';
     b.setAttribute('aria-label',b.innerText.replace(/\s+/g,' '));b.onclick=()=>play(e);
     e.dot=b.querySelector('i');e.put=far=>{e.dot.style.left=Math.max(0,Math.min(100,far/scale*100))+'%';};e.put(e.at?e.far:0);wrap.append(b);
   }
   const win=q('.win');win.hidden=!done;
   if(done){
     const ok=lanes.filter(e=>e.frames&&!e.fell),best=ok.reduce((a,b)=>b.far>(a?.far??-1e9)?b:a,null),stock=lanes[0];
     const gap=ok.length?best.far-Math.min(...ok.map(e=>e.far)):0;      // 5 mm 안쪽은 우연히도 달라진다
     win.textContent=best&&ok.length>1&&gap<5?'🤝 거의 똑같이 갔어요 (차이 '+num(gap)+' mm)':best&&best!==stock&&stock.frames&&best.far-stock.far<5?'🏆 '+best.name+' · 원래 다리와 거의 같아요':!best?'모두 넘어졌어요. 다리를 조금 짧게 해 봐요.':'🏆 '+best.name+(best===stock?'가 가장 멀리 갔어요. 더 고쳐 볼까요?':' · 원래 다리보다 '+num(best.far-stock.far)+' mm 더 갔어요');
     win.append(document.createElement('br'),KINDS[kind][2]);
   }
 }
 /* 부품 자리를 통째로 적어 두었다가 그대로 다시 보여 준다 */
 function snap(){
   phSync();const f=new Float32Array(items.length*7);
   items.forEach((it,i)=>{const p=it.obj.position,r=it.obj.quaternion;f.set([p.x,p.y,p.z-PH.floorMm,r.x,r.y,r.z,r.w],i*7);});
   return f;
 }
 function pose(f){items.forEach((it,i)=>{const k=i*7;it.obj.position.set(f[k],f[k+1],f[k+2]);it.obj.quaternion.set(f[k+3],f[k+4],f[k+5],f[k+6]);});}
 const rest=()=>{flatten();resetFlatCache();ensureFlat();applyD(new Array(12).fill(0));};
 async function measure(e,mine,times=2){
   wear(e.parts);phBuild();
   const sc=phSchedule(Array(times).fill(MACROS[WALK]).join('\n'),25),dt=PH.dt;
   const tick=to=>{PH.joints.forEach((J,i)=>{J.target=to[i];});phControl(dt);PH.world.step();PH.sim+=dt;};
   for(let i=0;i<300;i++)tick(sc.seq[0].from);
   const p0=phPos(PH.body.rb),yaw=phYaw(phRot(PH.body.rb)),base=PH.sim,every=Math.round(1/FPS/dt),end=sc.end+.3,last=sc.seq.at(-1);
   const frames=[snap()],at=[0],asked=[Array(12).fill(0)];Object.assign(e,{frames,at,asked});let n=0,k=0,low=0,seen=0,fell=false,clock=performance.now();
   while(PH.sim-base<end&&!fell){
     const t=PH.sim-base;while(k<sc.seq.length-1&&t>=sc.seq[k].t1)k++;
     const s=sc.seq[k],a=Math.max(0,Math.min(1,(t-s.t0)/(s.t1-s.t0)));tick(t<sc.end?s.from.map((v,i)=>v+(s.to[i]-v)*a):last.to);
     if(++n%every)continue;
     const was=sc.seq[k-1]?.D||asked[0];frames.push(snap());asked.push(s.D.map((v,i)=>was[i]+(v-was[i])*a));at.push((p0.x-phPos(PH.body.rb).x)*10);
     if(n%(every*5)===0){const m=phMeasure();seen++;if(m.bodyTouch)low++;fell=m.tilt>=60;}
     if(performance.now()-clock>28){if(e.view)e.view();else{pose(frames.at(-1));e.put?.(at.at(-1));}await new Promise(requestAnimationFrame);if(mine!==token)return false;clock=performance.now();}
   }
   let turn=Math.abs(phYaw(phRot(PH.body.rb))-yaw)%360;if(turn>180)turn=360-turn;
   Object.assign(e,{frames,at,far:at.at(-1),fell,drag:low/Math.max(1,seen)>.3,turn,x0:p0.x*10,y0:p0.y*10});
   return true;
 }
 /* 물리 계산을 쓸 준비. 끝나면 undo() 가 다리와 자세를 돌려놓는다 */
 async function physics(mine){
   if(PH.starting)await PH.starting.catch(()=>{});
   if(mine!==token)return false;
   if(PH.on){wasOn=true;phOff(true);}
   if(!await phLoad())throw Error('물리 계산 파일을 읽지 못했어요. 새로고침해 주세요.');
   if(mine!==token)return false;
   stopMotion();musStop();
   const old=PH.dt,back=wear();PH.dt=1/1000;LD.mu=PH.mu;
   undo=()=>{PH.dt=old;try{PH.world?.free();}catch{}PH.world=null;PH.run=null;PH.log=[];back();rest();};
   return true;
 }
 /* 다리 하나로 진짜처럼 앞으로 걷는다. 계산하면서 바로 보여 주고, 계산이 늦으면 그만큼 기다린다.
    look(다리 각도): 화면에 보이는 순간의 자세를 알려 준다. 끝까지 걸으면 {far, fell} 을 준다 */
 async function solo(parts,look){
   stop();
   if(!DesignTab.quiet()||!ensureRobot())return null;
   const mine=++token,e={parts,me:true,color:'#ffb04f'};busy=true;changed();
   let shown=-1,clock=0,full=false;
   const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
   e.view=()=>{
     const now=performance.now(),ready=e.frames.length-1;if(shown<0){shown=0;clock=now;}
     shown=calm?ready:Math.min(ready,shown+Math.min(4,(now-clock)/1000*FPS));clock=now;
     const k=Math.floor(shown);pose(e.frames[k]);look(e.asked[k]);
     const dx=-e.at[k]-moved;camera.position.x+=dx;orbit.target.x+=dx;moved+=dx;
     return full&&k>=ready;
   };
   marks=new THREE.Group();moved=0;
   try{
     if(!await physics(mine)||!await measure(e,mine,4))return null;
     undo();undo=null;show(parts);full=true;busy=false;
     lanes=[e];scene.remove(marks);lines();lanes=[];changed();
     while(!e.view()){await new Promise(requestAnimationFrame);if(mine!==token)return null;}
     return {far:e.far,fell:e.fell};
   }catch(x){if(mine===token)stop();throw x;}
 }
 async function start(){
   if(busy)return stop();
   stop();cancelFit();
   if(!DesignTab.quiet())return;
   if(!ensureRobot())return;
   const mine=++token;busy=true;changed();
   lanes=entrants();draw();
   try{
     if(!await physics(mine))return;
     for(const e of lanes){
       e.now=true;draw();await new Promise(requestAnimationFrame);if(mine!==token)return;
       try{Object.assign(e,legs(e.doc));}catch(x){e.why=x.message;e.at=[0];e.far=0;continue;}
       if(!await measure(e,mine))return;
       e.now=false;
     }
     undo();undo=null;busy=false;changed();
     lines();draw();play(lanes[1].frames?lanes[1]:lanes[0],true);
   }catch(x){if(mine===token){stop();toast('⚠ '+x.message);}}
 }
 /* 바닥에 다리마다 도착한 자리를 색 줄로 긋는다 */
 function lines(){
   marks=new THREE.Group();const x0=lanes[0].x0,y=lanes[0].y0,far=Math.max(50,...lanes.map(e=>e.far));
   const line=(x,w,color,thick,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(thick,w),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.9}));m.position.set(x,y,z);marks.add(m);};
   line(x0,240,0xffffff,2.5,.3);
   lanes.forEach((e,i)=>{if(e.frames)line(e.x0-e.far,240,new THREE.Color(e.color),e.me?4:2.5,.4+i*.05);});
   marks.far=far;scene.add(marks);
 }
 /* all: 모두 함께 달리는 모습(위 줄)까지. 아니면 고른 다리만 3D 로 */
 function play(e,all=false){
   if(!e.frames||busy)return;
   cancelAnimationFrame(raf);unfollow();cancelFit();
   const t0=performance.now(),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,mine=token;
   marks.on=e;show(e.parts);for(const b of box.querySelectorAll('.lane'))b.setAttribute('aria-pressed',b.contains(e.dot));
   moved=0;
   const step=()=>{
     if(mine!==token)return;
     const i=calm?1e9:Math.floor((performance.now()-t0)/1000*FPS),k=Math.min(i,e.frames.length-1);
     pose(e.frames[k]);
     const dx=-e.at[k]*.6-moved;camera.position.x+=dx;orbit.target.x+=dx;moved+=dx;      // 로봇을 따라간다
     for(const o of lanes)if(o.frames&&(all||o===e))o.put(o.at[Math.min(i,o.at.length-1)]);
     if(i<Math.max(...(all?lanes:[e]).map(o=>o.at.length)))raf=requestAnimationFrame(step);
   };
   step();
 }
 function unfollow(){if(moved){camera.position.x-=moved;orbit.target.x-=moved;}moved=0;}
 /* 어디서 불러도 그 자리에서 다리·자세·화면을 모두 돌려놓는다 */
 function stop(){
   token++;cancelAnimationFrame(raf);
   const was=busy||marks;busy=false;
   if(undo){undo();undo=null;}else if(marks&&!PH.on)rest();
   if(marks){unfollow();scene.remove(marks);marks.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});marks=null;show(undefined);}
   for(const e of lanes)if(e.drop)e.drop();
   lanes=[];
   if(wasOn){wasOn=false;phOn(true);}
   if(was)changed();
   preview();
 }
 function preview(){if(!busy&&box.offsetParent){lanes=[];try{lanes=entrants();}catch{}draw();lanes=[];}}
 document.addEventListener('design-shelf',()=>{if(kind==='kept'){if(lanes.length)stop();else preview();}});
 for(const b of box.querySelectorAll('[data-race]'))b.onclick=()=>{if(busy)return;kind=b.dataset.race;stop();};
 go.onclick=start;
 return {start,stop,solo,preview,get busy(){return busy;},get on(){return !!marks;},results:()=>lanes.map(({name,far,fell,size,weight,why,turn,drag})=>({name,far,fell,size,weight,why,turn,drag}))};
}
