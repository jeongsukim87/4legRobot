const DesignShapes=(()=>{
 const G=typeof module==='undefined'?DesignGeom:require('./design_geom');
 const C=typeof module==='undefined'?DesignCheck:require('./design_check');
 const D=typeof module==='undefined'?DesignGen:require('./design_gen');
 const Feet=typeof module==='undefined'?DesignFeet:require('./design_feet');
 const square=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
 // sides: 둘레를 몇 면으로 나눌지. 많을수록 매끄럽고, 6이면 육각기둥이 된다
 function round(type,half,sides=64){
   const out=[],sphere=type==='sphere',n=sphere?Math.max(2,Math.round(sides/(half?4:2))):1;
   let prev;
   for(let j=0;j<=n;j++){
     const angle=Math.PI*(half?j/2/n:j/n-.5);
     const z=sphere?(half?Math.sin(angle)-.5:Math.sin(angle)/2):j-.5;
     const radius=sphere?Math.cos(angle)/2:type==='cone'&&j?0:.5;
     const ring=Array.from({length:sides},(_,i)=>{
       const a=i*2*Math.PI/sides,r=radius<1e-8?0:radius;
       return [r*Math.cos(a),r*Math.sin(a),z];
     });
     ring.forEach((a,i)=>{
       const k=(i+1)%sides,b=ring[k];
       if(prev){
         if(prev[i][2]!==-.5||!sphere||half)out.push(...prev[i],...prev[k],...b);
         if(radius>1e-8)out.push(...prev[i],...b,...a);
       }
       if((!j||j===n)&&radius>1e-8)out.push(0,0,z,...(j?a:b),...(j?b:a));
     });
     prev=ring;
   }
   return out;
 }
 const rounds=new Map();      // 끌 때마다 다시 만들지 않게
 function smooth(type,half,sides=64){
   sides=Math.max(type==='sphere'?8:3,Math.min(64,Math.round(sides)||64));      // 128면은 구멍 계산이 서너 배 느리고 눈으로는 구별되지 않는다
   const key=[type,!!half,sides].join();
   if(!rounds.has(key))rounds.set(key,round(type,half,sides));
   return rounds.get(key);
 }
 /* 모서리 둥글게(params.round): 옆 모서리와 윗모서리만 둥글린다. 바닥은 반듯해야 판에 잘 붙고 서포트도 안 생긴다 */
 const softs=new Map();
 function softened(type,[w,l,h],round,sides=64){
   sides=Math.max(3,Math.min(64,Math.round(sides)||64));
   const key=[type,w,l,h,round,sides].join();
   if(softs.has(key))return softs.get(key);
   const half=Math.min(w,l)/2,R=Math.min(round,half*.98),top=Math.min(R*.85,h*.9),N=6;
   const ring=d=>type==='cyl'?Array.from({length:sides},(_,i)=>{const a=i*2*Math.PI/sides;return [(w/2-d)*Math.cos(a),(l/2-d)*Math.sin(a)];}):
     [[1,1],[-1,1],[-1,-1],[1,-1]].flatMap(([x,y],q)=>Array.from({length:9},(_,i)=>{
       const a=(q+i/8)*Math.PI/2;
       return [x*(w/2-R)+(R-d)*Math.cos(a),y*(l/2-R)+(R-d)*Math.sin(a)];
     }));
   const rows=[[0,0]];
   for(let k=0;k<=N;k++){const a=k/N*Math.PI/2;rows.push([top*(1-Math.cos(a)),h-top+top*Math.sin(a)]);}
   const out=[],put=(...points)=>{for(const [x,y,z] of points)out.push(x/w,y/l,z/h-.5);};
   let prev;
   rows.forEach(([d,z],j)=>{
     const now=ring(d).map(([x,y])=>[x,y,z]);
     now.forEach((a,i)=>{
       const k=(i+1)%now.length,b=now[k];
       if(prev)put(prev[i],prev[k],b,prev[i],b,a);
       if(!j)put([0,0,z],b,a);else if(j===rows.length-1)put([0,0,z],a,b);
     });
     prev=now;
   });
   if(softs.size>200)softs.clear();
   softs.set(key,out);return out;
 }
 /* 여러 개 늘어놓기(params.rep): 첫 번째는 제자리에 두고, 나머지를 줄지어(x·y·z) 또는 둥글게(o) 놓는다 */
 const repeats=o=>o.params.rep?.n>1&&!['blade','foot','stl','ribs'].includes(o.type);
 function poses(o){
   if(!repeats(o))return [o];
   const {n,gap,way}=o.params.rep;
   return Array.from({length:Math.min(12,Math.round(n))},(_,i)=>{
     const pos=o.pos.slice(),rot=o.rot.slice(),k='xyz'.indexOf(way);
     if(k>=0)pos[k]+=i*gap;
     else{const deg=360*i/Math.min(12,Math.round(n)),a=deg*Math.PI/180;pos[0]-=gap*Math.sin(a);pos[1]+=gap*(Math.cos(a)-1);rot[2]+=deg;}
     return {pos,rot};
   });
 }
 const radial=(n,radius,start=0)=>Array.from({length:n},(_,i)=>{
   const a=start+i*2*Math.PI/n,r=radius(i);
   return [r*Math.cos(a),r*Math.sin(a)];
 });
 function decoration(points,hole){
   // Center the outline so the handle frame matches its actual bounds.
   for(let k=0;k<2;k++){
     const values=points.map(p=>p[k]),lo=Math.min(...values),span=Math.max(...values)-lo;
     for(const p of points)p[k]=(p[k]-lo)/span-.5;
   }
   return D.plate(points,1,hole).map((v,i)=>i%3===2?v-.5:v);
 }
 const ornaments={
   star:decoration(radial(10,i=>i%2 ? .43 : 1,Math.PI/2)),
   hex:decoration(radial(6,()=>1)),
   bolt:decoration([[0,0],[4,7],[1,7],[6,14],[4,9],[8,9]].reverse()),
   ring:decoration(radial(40,()=>.5),radial(40,()=>.32).map(([x,y])=>[x,-y])),
   heart:decoration(Array.from({length:48},(_,i)=>{
     const a=-i*Math.PI/24;
     return [16*Math.sin(a)**3,13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)];
   }))
 };
 const feet=new Map();
 function foot({style,n,neck},[w,l]){
   const key=[style,n,w,l,neck].join();
   if(!feet.has(key)){
     if(feet.size>200)feet.clear();
     feet.set(key,decoration(Feet.outline(style,w,l,n,neck)));
   }
   return feet.get(key);
 }
 // 글자는 획마다 떨어져 있을 수 있어 덩어리별로 나눈다. 점 목록은 바뀌지 않으니 한 번만 나눈다.
 const pieceCache=new WeakMap();
 function split(p){
   if(!p.cuts)return [p.vertices];
   if(!pieceCache.has(p.vertices)){let at=0;pieceCache.set(p.vertices,p.cuts.map(n=>p.vertices.slice(at,at+=n)));}
   return pieceCache.get(p.vertices);
 }
 /* 오른쪽 다리는 왼쪽을 거울처럼 뒤집어 만든다. 글자만 제자리에서 미리 뒤집어 두면 자리와 기울기는 거울처럼 가고 글은 바로 읽힌다 */
 const hasText=doc=>!!doc.tag||doc.objects.some(o=>o.type==='text'&&!o.hidden);
 const twin=doc=>({...doc,tagFlip:true,objects:doc.objects.map(o=>o.type==='text'?{...o,flip:true}:o)});
 function shells(o){
   const {params:p,type,size}=o;
   let arrays;
   // Imported vertices are already divided by baseSize, including in old drafts.
   if(p.vertices)arrays=split(p);
   else if(type==='foot')arrays=[foot(p,size)];
   else if(ornaments[type])arrays=[ornaments[type]];
   else if(p.round>0&&(type==='box'||type==='cyl'))arrays=[softened(type,size,p.round,p.sides)];
   else if(type==='box'||type==='ribs'){
     const n=type==='box'?1:p.count||3;
     arrays=Array.from({length:n},(_,j)=>C.prism(square,-.5,.5).map((v,i)=>
       i%3===1?v+(j-(n-1)/2)*(p.spacing||2)/size[1]:v));
   }else if(type==='wedge')arrays=[C.prism([[-.5,-.5],[.5,-.5],[-.5,.5]],-.5,.5)
     .map((v,i,a)=>i%3===1?-a[i+1]:i%3===2?a[i-1]:v)];
   else arrays=[smooth(type,p.half,p.sides)];
   if(o.flip)arrays=arrays.map(a=>C.mirror(Float32Array.from(a),0));
   return poses(o).flatMap(({pos,rot})=>arrays.map(a=>{
     const q=new Float32Array(a.length);
     for(let i=0;i<a.length;i+=3){
       const v=size.map((s,k)=>s*a[i+k]);
       rot.forEach((deg,k)=>{
         if(!deg)return;
         const r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r),u=(k+1)%3,w=(k+2)%3;
         [v[u],v[w]]=[c*v[u]-s*v[w],s*v[u]+c*v[w]];
       });
       for(let k=0;k<3;k++)q[i+k]=v[k]+pos[k];
     }
     return o.mirror?C.mirror(q,o.pos[0]):q;
   }));
 }
 // Test edges against triangles in both directions. Odd crossings detect containment.
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function hit(a,b){
   const v=(p,i)=>p.subarray(i,i+3);
   // Index the longest axis. Assign each pair to its first shared bin.
   const {min,size}=G.bounds(a),axis=size.indexOf(Math.max(...size));
   const n=Math.min(64,Math.max(1,Math.ceil(Math.sqrt(a.length/9))));
   const bin=x=>Math.max(0,Math.min(n-1,Math.floor((x-min[axis])/(size[axis]||1)*n)));
   const bins=Array.from({length:n},()=>[]),first=new Uint8Array(a.length/9);
   for(let j=0;j<a.length;j+=9){
     const l=j+axis,start=bin(Math.min(a[l],a[l+3],a[l+6])),end=bin(Math.max(a[l],a[l+3],a[l+6]));
     first[j/9]=start;
     for(let k=start;k<=end;k++)bins[k].push(j);
   }
   let crossings=0;
   for(let i=0;i<b.length;i+=9){
     const t=v(b,i),u=sub(v(b,i+3),t),w=sub(v(b,i+6),t),normal=cross(u,w);
     function ray(x,d){
       const det=dot(normal,d);
       if(Math.abs(det)<1e-10)return Infinity;
       const r=sub(t,x),h=cross(r,d),s=dot(h,w)/det,l=-dot(h,u)/det;
       return s>=-1e-7&&l>=-1e-7&&s+l<=1.0000001?dot(normal,r)/det:Infinity;
     }
     const distance=ray(v(a,0),[1,.37219,.19771]);
     if(Number.isFinite(distance)&&distance>0)crossings++;
     const lo=[0,1,2].map(k=>Math.min(b[i+k],b[i+k+3],b[i+k+6]));
     const hi=[0,1,2].map(k=>Math.max(b[i+k],b[i+k+3],b[i+k+6]));
     const start=bin(lo[axis]),end=bin(hi[axis]);
     for(let cell=start;cell<=end;cell++)triangles:for(const j of bins[cell]){
       if(cell>start&&first[j/9]<cell)continue;
       for(let k=0;k<3;k++){
         const l=j+k;
         if(Math.min(a[l],a[l+3],a[l+6])>hi[k]||Math.max(a[l],a[l+3],a[l+6])<lo[k])continue triangles;
       }
       for(let k=0;k<9;k+=3){
       const x=v(a,j+k),y=v(a,j+(k+3)%9);
       const r=ray(x,sub(y,x));
       if(r>=-1e-7&&r<=1.0000001)return true;
       }
     }
   }
   return crossings%2===1;
 }
 function touches(a,b){
   const x=G.bounds(a),y=G.bounds(b);
   return !x.min.some((m,i)=>m>y.max[i]||x.max[i]<y.min[i])&&(hit(a,b)||hit(b,a));
 }
 function pieces(parts){
   const groups=[];
   for(const p of parts){
     const g=[p];
     for(let i=groups.length-1;i>=0;i--)if(groups[i].some(a=>touches(a,p)))g.push(...groups.splice(i,1)[0]);
     groups.push(g);
   }
   const bounds=groups.map(g=>G.bounds(D.join(g)));
   return {count:groups.length,small:bounds.sort((a,b)=>Math.hypot(...a.size)-Math.hypot(...b.size))[0]};
 }
 function build(doc,gen,mount,preview=false){
   const [blade,...others]=doc.objects;
   const [block,plate]=gen.build({points:blade.params.points,thickness:doc.thickness}).shells;
   const tag=typeof DesignName==='undefined'?'':DesignName.of(doc);      // 학번은 서보 자리 옆면에만 새긴다
   let parts=[{mesh:tag?DesignName.carve(block,tag,!!doc.tagFlip):block,block},...blade.hidden?[]:[{o:blade,mesh:plate}]];
   // Keep a small clearance so touching the opening wall does not block it.
   const zones=C.pieces(C.template(mount,.03),true);
   const blocked=zones.map(()=>false);
   // 구멍을 파는 계산은 면이 많은 구에서 아주 느려진다. 여러 개로 늘어놓은 기둥도 그렇다. 그때만 32면으로 (10 mm 구에서 0.02 mm 차이)
   const cutting=!preview&&others.some(o=>o.hole&&!o.hidden);
   const light=o=>cutting&&(o.type==='sphere'||repeats(o)&&['cyl','cone'].includes(o.type))&&!o.params.vertices&&(o.params.sides||64)>32?{...o,params:{...o.params,sides:32}}:o;
   for(const o of others)if(!o.hidden)for(const mesh of shells(light(o))){
     const conflicts=zones.map(zone=>touches(mesh,zone));
     conflicts.forEach((v,i)=>{if(v)blocked[i]=true;});
     parts.push({o,mesh,bad:conflicts.includes(true)});
   }
   const holes=parts.filter(p=>p.o?.hole);
   if(holes.length&&!preview){
     if(holes.some(p=>p.bad))throw Error('보호 구역은 뚫을 수 없어요');
     const solids=parts.slice(1).filter(p=>!p.o.hole);
     if(new Set(holes.map(p=>p.o)).size>8||parts.slice(1).reduce((n,p)=>n+p.mesh.length/9,0)>30000)
       throw Error('도형이 너무 복잡해서 구멍을 뚫지 못했어요');
     const csg=typeof module==='undefined'?DesignCSG:require('./design_csg');
     parts=[parts[0]];
     // 가져온 파일은 여러 덩어리가 서로 겹쳐 있기도 하다. 한꺼번에 파면 실패하니 덩어리마다 판다
     const lumps=solids.flatMap(p=>{
       if(p.o.type!=='stl')return [p];
       const list=C.pieces(p.mesh,true);
       return list.length>1&&list.length<=40?list.map(mesh=>({...p,mesh})):[p];
     });
     for(const p of lumps){
       let mesh=p.mesh;
       const box=G.bounds(mesh),apart=(a,b)=>a.min.some((v,k)=>v>=b.max[k]||a.max[k]<=b.min[k]);
       const near=holes.filter(h=>!h.o.group||h.o.group===p.o.group).map(h=>({mesh:h.mesh,box:G.bounds(h.mesh)})).filter(h=>!apart(box,h.box));
       // 서로 떨어진 구멍은 한 번에 판다. 하나씩 파면 앞에서 잘게 나뉜 면을 또 자르느라 느리고 자주 실패했다
       const rounds=[];
       for(const h of near){const r=rounds.find(r=>r.every(q=>apart(q.box,h.box)));if(r)r.push(h);else rounds.push([h]);}
       const cut=list=>{for(const m of list)if(mesh.length)mesh=csg.subtract(mesh,m);};
       try{
         try{cut(rounds.map(r=>D.join(r.map(h=>h.mesh))));}
         catch(error){
           if(error instanceof RangeError||near.length===rounds.length)throw error;
           mesh=p.mesh;cut(near.map(h=>h.mesh));
         }
       }catch(error){
         if(error instanceof RangeError)throw Error('도형이 너무 복잡해서 구멍을 뚫지 못했어요');
         throw error;
       }
       if(mesh.length)parts.push({...p,mesh});
     }
   }
   const list=parts.map(a=>a.mesh),mesh=D.join(list);
   mesh.intrusion=parts.some(a=>a.bad);
   mesh.blocked=blocked;
   mesh.checkPieces=()=>pieces(parts.flatMap(p=>(p.o?.type==='stl'||holes.length&&p.o)?C.pieces(p.mesh,true):[p.mesh]));
   return {mesh,parts};
 }
 return {shells,build,touches,hasText,twin,poses,repeats};
})();
if(typeof module!=='undefined')module.exports=DesignShapes;