/* 🧲 딱 붙이기: 끌고 있는 모양을 옆 모양의 면·가운데·같은 간격에, 크기를 바꿀 때는 옆 모양의 면·같은 크기에 맞춘다.
   화면을 모르는 셈만 한다. box = {min,max}, item = {min,max,planes:[x,y,z 마다 [{at,side,lo,hi}]]} (mm) */
const DesignMagnet=(()=>{
 /* 삼각형 뭉치에서 가로·세로·높이 방향으로 반듯한 면을 찾는다. 작은 면(least mm² 미만)은 붙을 곳으로 치지 않는다 */
 function scan(mesh,least=3){
   const min=[1/0,1/0,1/0],max=[-1/0,-1/0,-1/0],found=[new Map(),new Map(),new Map()];
   for(let i=0;i<mesh.length;i+=9){
     const p=[0,3,6].map(j=>[mesh[i+j],mesh[i+j+1],mesh[i+j+2]]);
     for(const v of p)for(let k=0;k<3;k++){if(v[k]<min[k])min[k]=v[k];if(v[k]>max[k])max[k]=v[k];}
     const [u,w]=[1,2].map(j=>p[j].map((v,k)=>v-p[0][k]));
     const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],len=Math.hypot(...n);
     if(len<1e-9)continue;
     const k=n.findIndex(v=>Math.abs(v)/len>.9999);if(k<0)continue;
     const side=Math.sign(n[k]),key=Math.round(p[0][k]*50)+'/'+side;
     let f=found[k].get(key);if(!f)found[k].set(key,f={at:p[0][k],side,area:0,lo:[1/0,1/0,1/0],hi:[-1/0,-1/0,-1/0]});
     f.area+=len/2;
     for(const v of p)for(let j=0;j<3;j++){if(v[j]<f.lo[j])f.lo[j]=v[j];if(v[j]>f.hi[j])f.hi[j]=v[j];}
   }
   const planes=found.map((m,k)=>{
     // 끝에서 0.5 mm 안쪽의 얕은 턱(모서리 다듬은 자리)은 붙을 곳에서 뺀다
     const list=[...m.values()].filter(f=>f.area>=least&&!(Math.min(f.at-min[k],max[k]-f.at)<.5&&Math.min(f.at-min[k],max[k]-f.at)>.02));
     for(const [at,side] of [[min[k],-1],[max[k],1]])if(!list.some(f=>Math.abs(f.at-at)<.02))list.push({at,side,lo:min.slice(),hi:max.slice()});      // 둥근 모양의 끝
     return list;
   });
   return {min,max,planes};
 }
 const mid=(b,k)=>(b.min[k]+b.max[k])/2,over=(a,b,k)=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]);
 const others=k=>[0,1,2].filter(j=>j!==k);
 function pick(list,reach){
   const near=list.filter(c=>Math.abs(c.shift)<=reach);if(!near.length)return null;
   const score=c=>Math.abs(c.shift)-(c.touch||c.seat?.35*reach:0)+(c.kind==='gap'?.1*reach:0),best=near.reduce((a,c)=>score(c)<score(a)?c:a);
   // 한 방향에 한 가지만 보여 준다: 맞닿은 면 → 같은 크기 → 같은 간격 → 가운데 → 나란한 면
   const hit=near.filter(c=>Math.abs(c.shift-best.shift)<.02),touch=hit.filter(c=>c.touch);
   const kind=['size','gap','mid','line'].find(k=>hit.some(c=>c.kind===k));
   return {shift:best.shift,guides:touch.length?touch:hit.filter(c=>c.kind===kind).slice(0,kind==='line'?2:1)};
 }
 /* 옮길 때. 돌려주는 shift 만큼 더 옮기면 딱 맞는다 */
 function move(box,items,k,reach){
   const list=[],[a,b]=others(k);
   for(const it of items){
     for(const f of it.planes[k])for(const side of [-1,1]){
       const shift=f.at-(side<0?box.min[k]:box.max[k]),face={min:f.lo,max:f.hi};
       list.push({k,at:f.at,shift,it,face,kind:'line',touch:f.side===-side&&over(box,face,a)>.2&&over(box,face,b)>.2});
     }
     list.push({k,at:mid(it,k),shift:mid(it,k)-mid(box,k),it,kind:'mid'});
     // 맞닿으려는 면이 있으면 그 면의 가운데·양 끝에도 맞춘다 (다리 끝 아래에 발끝을 놓을 때)
     for(const j of [a,b])for(const f of it.planes[j]){
       const face={min:f.lo,max:f.hi},n=a+b-j;
       if(Math.abs(f.at-(f.side>0?box.min[j]:box.max[j]))>reach||over(box,face,k)<=.2||over(box,face,n)<=.2)continue;
       list.push({k,at:mid(face,k),shift:mid(face,k)-mid(box,k),it:face,kind:'mid',seat:true});
       for(const [p,q] of [[f.lo[k],box.min[k]],[f.hi[k],box.max[k]]])list.push({k,at:p,shift:p-q,it:face,kind:'line',seat:true});
     }
   }
   if(k<2){      // 같은 간격: 두 모양의 한가운데, 또는 나란한 두 모양과 같은 간격
     const j=1-k,row=items.filter(it=>over(box,it,j)>.2&&over(box,it,2)>.2),slack=reach;
     const low=row.filter(it=>it.max[k]<=box.min[k]+slack).sort((p,q)=>q.max[k]-p.max[k]),high=row.filter(it=>it.min[k]>=box.max[k]-slack).sort((p,q)=>p.min[k]-q.min[k]);
     const size=box.max[k]-box.min[k];
     if(low[0]&&high[0]){const free=high[0].min[k]-low[0].max[k]-size;if(free>1)list.push({k,shift:low[0].max[k]+free/2-box.min[k],kind:'gap',spans:[[low[0].max[k],low[0].max[k]+free/2],[high[0].min[k]-free/2,high[0].min[k]]]});}
     for(const [near,s] of [[low,1],[high,-1]]){
       const p=near[0],q=p&&near.find(it=>it!==p&&(s>0?p.min[k]-it.max[k]:it.min[k]-p.max[k])>.5);if(!q)continue;
       const g=s>0?p.min[k]-q.max[k]:q.min[k]-p.max[k];
       if(s>0)list.push({k,shift:p.max[k]+g-box.min[k],kind:'gap',spans:[[q.max[k],p.min[k]],[p.max[k],p.max[k]+g]]});
       else list.push({k,shift:p.min[k]-g-box.max[k],kind:'gap',spans:[[p.min[k]-g,p.min[k]],[p.max[k],q.min[k]]]});
     }
   }
   return pick(list,reach);
 }
 /* 크기를 바꿀 때. at = 끌고 있는 면의 자리, side = 그 면이 보는 쪽, grow = 면이 1 움직일 때 크기가 느는 만큼(가운데 기준이면 2) */
 function size(box,items,k,at,side,length,grow,reach){
   const list=[],[a,b]=others(k);
   for(const it of items){
     for(const f of it.planes[k]){const face={min:f.lo,max:f.hi};list.push({k,at:f.at,shift:f.at-at,it,face,kind:'line',touch:f.side===-side&&over(box,face,a)>.2&&over(box,face,b)>.2});}
     const same=it.max[k]-it.min[k];if(same>.5)list.push({k,shift:(same-length)/grow*side,it,kind:'size'});
   }
   return pick(list,reach);
 }
 return {scan,move,size};
})();
if(typeof module!=='undefined')module.exports=DesignMagnet;
