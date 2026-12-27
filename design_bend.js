/* 설계 탭: 뼈대 휘기 · 떨어진 조각 찾아 붙이기 (계산만 한다)
   휘기 — 서보 자리는 그대로 두고 발끝으로 갈수록 더 많이 옆으로 민다. 휘기 전 윤곽을 함께 적어 두어 언제든 0으로 돌아간다. */
const DesignBend=(()=>{
 const node=typeof module!=='undefined',G=node?require('./design_geom'):DesignGeom,S=()=>node?require('./design_shapes'):DesignShapes,J=node?require('./design_gen'):DesignGen;
 const MOST=15,STEP=6,GAP=2.6,r2=v=>Math.round(v*100)/100;
 const sway=(from,gen)=>{const top=gen.limits[3],tip=Math.min(...from.map(p=>p[1]));return y=>Math.min(1,Math.max(0,(top-y)/(top-tip||1)))**2;};
 // 긴 선을 나눠야 부드럽게 휜다. 점끼리는 2 mm 넘게 떨어져 있어야 한다
 function fine(from,gen){
   const [left,right,bottom,top]=gen.limits;
   const all=from.map(p=>p.slice()),out=[];
   from.forEach((a,i)=>{
     out.push(a.slice());
     const b=from[i+1];if(!b)return;
     const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/STEP);
     for(let k=1;k<n;k++){
       const p=a.map((v,j)=>r2(v+(b[j]-v)*k/n));
       if(p[0]<left||p[0]>right||p[1]<bottom||p[1]>top)continue;
       if(all.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=GAP)){all.push(p);out.push(p);}
     }
   });
   return out;
 }
 function curve(from,gen,mm){
   if(!mm)return from.map(p=>p.slice());
   const s=sway(from,gen),[left,right]=gen.limits;
   return fine(from,gen).map(([x,y])=>{const k=s(y);return [k?Math.max(left,Math.min(right,r2(x+mm*k))):x,y];});
 }
 const blade=doc=>doc.objects[0].params,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 // 휜 뒤에 윤곽을 손으로 고쳤으면 그 모양이 새 출발점이다
 const bent=(doc,gen)=>{const p=blade(doc);return p.bent&&same(curve(p.bent.from,gen,p.bent.mm),p.points)?p.bent:null;};
 const amount=(doc,gen)=>bent(doc,gen)?.mm||0;
 function range(doc,gen){
   const from=bent(doc,gen)?.from||blade(doc).points,s=sway(from,gen);let lo=-MOST,hi=MOST;
   for(const [x,y] of from){const k=s(y);if(k<.02)continue;hi=Math.min(hi,(gen.limits[1]-x)/k);lo=Math.max(lo,(gen.limits[0]-x)/k);}
   return [Math.min(0,Math.ceil(lo*2)/2),Math.max(0,Math.floor(hi*2)/2)];
 }
 const within=(poly,[x,y])=>poly.reduce((on,a,i)=>{const b=poly[(i+1)%poly.length];return (a[1]>y)!==(b[1]>y)&&x<a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])?!on:on;},false);
 /* 뼈대 위에 놓인 구멍·장식은 함께 옮긴다. 그룹은 한 덩어리로. 발은 DesignFeet.sync 가 따로 맞춘다 */
 function ride(doc,poly,by){
   const done=new Set();
   for(const o of doc.objects.slice(1)){
     const key=o.group||o.id;
     if(o.type==='foot'||done.has(key))continue;
     done.add(key);
     const items=o.group?doc.objects.filter(q=>q.group===o.group):[o];
     if(items.some(q=>q.locked||q.type==='blade'||q.type==='foot'))continue;
     const mid=[0,1].map(k=>items.reduce((n,q)=>n+q.pos[k],0)/items.length);
     if(within(poly,mid)){const move=by(mid);for(const q of items)for(const k of [0,1])q.pos[k]+=move[k];}
   }
 }
 function set(doc,gen,mm){
   const p=blade(doc),old=bent(doc,gen),from=old?.from||p.points,was=old?.mm||0,[lo,hi]=range(doc,gen);
   mm=Math.max(lo,Math.min(hi,Math.round(mm*2)/2));
   if(mm===was)return false;
   const next=curve(from,gen,mm);
   try{gen.build({points:next,thickness:doc.thickness});}catch{return false;}
   const s=sway(from,gen);
   ride(doc,p.points,mid=>[(mm-was)*s(mid[1]),0]);
   const sym=old?old.sym:doc.sym;
   p.points=next;
   if(mm){p.bent={from:from.map(q=>q.slice()),mm,sym};doc.sym=false;}else{delete p.bent;doc.sym=sym;}
   return true;
 }
 /* 길이만 다른 다리: 서보 자리 아래를 세로로 늘이거나 줄인 사본. 만들 수 없는 길이면 null */
 function stretch(doc,gen,mm){
   const copy=(node?require('./design_doc'):DesignDoc).copy(doc),p=copy.objects[0].params,top=gen.limits[3],tip=Math.min(...p.points.map(v=>v[1]));
   if(tip-mm<gen.limits[2])return null;
   const k=1+mm/(top-tip),to=y=>y<top?r2(top-(top-y)*k):y;
   ride(copy,p.points,mid=>[0,to(mid[1])-mid[1]]);
   p.points=p.points.map(([x,y])=>[x,to(y)]);delete p.bent;
   try{gen.build({points:p.points,thickness:copy.thickness});}catch{return null;}
   return copy;
 }
 /* 다리와 이어지지 않은 도형. 늘어놓은 것 가운데 하나라도 붙어 있으면 넣지 않는다 */
 function strays(parts){
   const solid=parts.filter(p=>p.mesh.length&&!p.o?.hole),on=new Set(solid.filter(p=>!p.o||p.o.type==='blade')),touch=S().touches;
   for(let more=true;more;){more=false;for(const p of solid)if(!on.has(p)&&[...on].some(q=>touch(p.mesh,q.mesh))){on.add(p);more=true;}}
   const joined=new Set([...on].map(p=>p.o?.id));
   return [...new Set(solid.map(p=>p.o).filter(o=>o&&!joined.has(o.id)))];
 }
 /* 떨어진 조각(그룹은 통째로)을 판에 내려놓고 가장 가까운 뼈대 쪽으로 밀어 1 mm 겹친다. 서보 자리를 막는 곳은 건너뛴다 */
 function attach(doc,ids,gen,mount){
   const done=new Set();let moved=0;
   for(const o of doc.objects){
     const key=o.group||o.id;
     if(!ids.includes(o.id)||done.has(key))continue;
     done.add(key);
     const items=(o.group?doc.objects.filter(q=>q.group===o.group):[o]);
     if(items.some(q=>q.locked||q.type==='blade'))continue;
     const keep=items.map(q=>q.pos.slice()),solid=items.filter(q=>!q.hole),shells=()=>solid.flatMap(q=>S().shells(q));
     const back=()=>items.forEach((q,i)=>{q.pos=keep[i].slice();});
     const box=G.bounds(J.join(shells())),leg=gen.build({points:blade(doc).points,thickness:doc.thickness}).shells[1],{min,max}=G.bounds(leg),pts=blade(doc).points,goals=[];
     for(let y=min[1]+2;y<Math.min(max[1],gen.limits[3])-1;y+=3){
       const xs=pts.map((a,i)=>[a,pts[(i+1)%pts.length]]).filter(([a,b])=>(a[1]>y)!==(b[1]>y)).map(([a,b])=>a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])).sort((a,b)=>a-b);
       for(let i=0;i+1<xs.length;i+=2)goals.push([(xs[i]+xs[i+1])/2,y]);
     }
     const far=g=>Math.hypot(g[0]-box.center[0],g[1]-box.center[1]);
     let ok=false;
     for(const g of goals.sort((a,b)=>far(a)-far(b)).slice(0,10)){
       const len=far(g)||1,dir=[0,1].map(k=>(g[k]-box.center[k])/len),put=n=>items.forEach((q,i)=>{q.pos=[keep[i][0]+dir[0]*n,keep[i][1]+dir[1]*n,keep[i][2]-box.min[2]];});
       const hits=n=>{put(n);return shells().some(m=>S().touches(m,leg));};
       let n=0;while(n<len&&!hits(n))n+=1;
       if(!hits(Math.min(n,len)))continue;
       put(Math.min(len,n+1));
       const now=S().build(doc,gen,mount,true);
       if(!now.mesh.intrusion&&!strays(now.parts).some(q=>items.includes(q))){ok=true;break;}
     }
     if(ok)moved++;else back();
   }
   return moved;
 }
 return {amount,range,set,stretch,strays,attach,curve};
})();
if(typeof module!=='undefined')module.exports=DesignBend;
