/* 서포트가 필요한 곳 찾기.
   도형을 0.5 mm 칸으로 쌓아 보고, 바로 아래층이 비어 있는 칸(45°보다 더 누운 곳)을 찾는다.
   짧게 건너가는 곳(양쪽이 받쳐진 5 mm 이하)은 서포트 없이도 뽑히므로 뺀다. */
const DesignSupport=(()=>{
 const G=typeof module==='undefined'?DesignGeom:require('./design_geom');
 const BRIDGE=5,SMALL=1.5;
 // 세로줄마다 도형 안에 든 구간을 알려 준다
 function scan(mesh,g,visit){
   const n=g.nx*g.ny,head=new Int32Array(n).fill(-1),next=[],zs=[],sign=[];
   for(let i=0;i<mesh.length;i+=9){
     const ax=mesh[i],ay=mesh[i+1],az=mesh[i+2],bx=mesh[i+3],by=mesh[i+4],bz=mesh[i+5],cx=mesh[i+6],cy=mesh[i+7],cz=mesh[i+8];
     const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
     if(Math.abs(area)<1e-9)continue;
     const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-g.x)/g.cell)),i1=Math.min(g.nx-1,Math.floor((Math.max(ax,bx,cx)-g.x)/g.cell));
     const j0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-g.y)/g.cell)),j1=Math.min(g.ny-1,Math.floor((Math.max(ay,by,cy)-g.y)/g.cell));
     for(let q=j0;q<=j1;q++)for(let p=i0;p<=i1;p++){
       const x=g.x+p*g.cell,y=g.y+q*g.cell;
       const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/area,v=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/area;
       if(u<0||v<0||u+v>1)continue;
       const at=q*g.nx+p;
       zs.push(az+u*(bz-az)+v*(cz-az));sign.push(area<0?1:-1);next.push(head[at]);head[at]=zs.length-1;
     }
   }
   for(let at=0;at<n;at++){
     if(head[at]<0)continue;
     const list=[];
     for(let e=head[at];e>=0;e=next[e])list.push(e);
     list.sort((a,b)=>zs[a]-zs[b]);
     let inside=0;
     for(let e=0;e+1<list.length;e++){
       inside+=sign[list[e]];
       if(!inside)continue;
       const lo=Math.max(0,Math.ceil((zs[list[e]]-g.z)/g.cell-.5)),hi=Math.min(g.nz,Math.ceil((zs[list[e+1]]-g.z)/g.cell-.5));
       if(hi>lo)visit(at,lo,hi);
     }
   }
 }
 // parts: [{mesh, o}] — o 가 없으면 서보 자리(고정), o.hole 이면 구멍
 function compute(parts){
   const solids=parts.filter(p=>!p.o?.hole&&p.mesh.length),holes=parts.filter(p=>p.o?.hole&&p.mesh.length);
   const none={area:0,volume:0,level:0,columns:[],patches:[],owners:new Map(),cell:.5,rows:[]};
   if(!solids.length)return none;
   const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
   for(const p of solids){
     const b=G.bounds(p.mesh);
     for(let k=0;k<3;k++){min[k]=Math.min(min[k],b.min[k]);max[k]=Math.max(max[k],b.max[k]);}
   }
   let cell=.5;
   while((max[0]-min[0])*(max[1]-min[1])*(max[2]-min[2])/cell**3>4e6)cell*=1.3;
   // 칸 한가운데가 도형의 모서리와 겹치지 않게 가로·세로를 조금씩 다르게 민다
   const g={cell,x:min[0]+cell*.4871,y:min[1]+cell*.5137,z:min[2],nx:Math.ceil((max[0]-min[0])/cell),ny:Math.ceil((max[1]-min[1])/cell),nz:Math.ceil((max[2]-min[2])/cell)};
   const layer=g.nx*g.ny,size=layer*g.nz,full=new Uint8Array(size),owner=new Int16Array(size).fill(-1);
   const masks=new Map();
   for(const h of holes){
     const key=h.o.group||'';
     if(!masks.has(key))masks.set(key,new Uint8Array(size));
     const mask=masks.get(key);
     scan(h.mesh,g,(at,lo,hi)=>{for(let k=lo;k<hi;k++)mask[k*layer+at]=1;});
   }
   solids.forEach((p,index)=>{
     // 구멍은 서보 자리를 파지 않는다. 그룹 안의 구멍은 그 그룹만 판다.
     const cuts=p.o?[masks.get(''),p.o.group&&masks.get(p.o.group)].filter(Boolean):[];
     scan(p.mesh,g,(at,lo,hi)=>{
       for(let k=lo;k<hi;k++){
         const v=k*layer+at;
         if(cuts.some(m=>m[v]))continue;
         full[v]=1;if(owner[v]<0||p.o)owner[v]=index;
       }
     });
   });
   /* 다리 길이 방향으로 자른 단면들: 넓이와 휨에 버티는 정도(단면계수) */
   const rows=[];
   for(let j=0;j<g.ny;j++){
     let n=0,sx=0,sz=0,xx=0,zz=0,x0=1e9,x1=-1,z0=1e9,z1=-1;
     for(let k=0;k<g.nz;k++)for(let i=0,at=k*layer+j*g.nx;i<g.nx;i++,at++)if(full[at]===1){
       n++;sx+=i;sz+=k;xx+=i*i;zz+=k*k;
       if(i<x0)x0=i;if(i>x1)x1=i;if(k<z0)z0=k;if(k>z1)z1=k;
     }
     if(!n)continue;
     const cx=sx/n,cz=sz/n,w=(sum,c,lo,hi)=>(sum-n*c*c+n/12)/(Math.max(hi-c,c-lo)+.5)*cell**3;
     rows.push({y:g.y+j*cell,area:n*cell*cell,wx:w(xx,cx,x0,x1),wz:w(zz,cz,z0,z1)});
   }
   const {nx,ny,nz}=g,bridge=Math.round(BRIDGE/cell),few=SMALL/cell**2;
   const mark=new Uint8Array(layer),columns=[],patches=[],owners=new Map();
   let area=0,volume=0;
   for(let k=1;k<nz;k++){
     const now=k*layer,below=now-layer,open=[];
     for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
       const at=j*nx+i;
       mark[at]=0;
       if(full[now+at]!==1)continue;
       let held=false;
       for(let q=Math.max(0,j-1);q<=Math.min(ny-1,j+1)&&!held;q++)for(let p=Math.max(0,i-1);p<=Math.min(nx-1,i+1);p++)
         if(full[below+q*nx+p]===1){held=true;break;}
       if(held)mark[at]=1;else{mark[at]=2;open.push(at);}
     }
     if(!open.length)continue;
     // 양쪽 받침까지의 거리. 둥근 구멍의 천장처럼 가운데가 아직 빈 곳도 좁으면 건너간다
     const reach=(at,step,room)=>{
       let n=0;
       while(room-->0&&n<bridge){at+=step;n++;if(mark[at]===1)return n;}
       return 1e6;
     };
     const loose=new Set(open.filter(at=>{
       const i=at%nx,j=(at-i)/nx;
       return reach(at,-1,i)+reach(at,1,nx-1-i)>bridge&&reach(at,-nx,j)+reach(at,nx,ny-1-j)>bridge;
     }));
     while(loose.size){
       const patch=[loose.values().next().value];loose.delete(patch[0]);
       for(let e=0;e<patch.length;e++){
         const at=patch[e],i=at%nx;
         for(const to of [i?at-1:-1,i<nx-1?at+1:-1,at-nx,at+nx])if(loose.delete(to))patch.push(to);
       }
       if(patch.length<few)continue;
       area+=patch.length*cell*cell;
       const posts=[];
       for(const at of patch){
         let low=k;
         while(low>0&&!full[(low-1)*layer+at])full[(--low)*layer+at]=2;
         volume+=(k-low)*cell**3;
         const o=solids[owner[now+at]]?.o,i=at%nx,j=(at-i)/nx,x=g.x+i*cell,y=g.y+j*cell;
         owners.set(o?.id??null,(owners.get(o?.id??null)||0)+1);
         patches.push([x,y,g.z+k*cell]);
         if(!posts.some(([p,q])=>Math.abs(p-i)<3&&Math.abs(q-j)<3)){
           posts.push([i,j]);columns.push([x,y,g.z+low*cell,g.z+k*cell]);
         }
       }
     }
   }
   return {area,volume,level:!area?0:area<120&&volume<250?1:2,columns,patches,owners,cell,rows};
 }
 /* 발끝을 땅에 대고 서 있을 때 어디가 가장 힘든지 어림한다. 위에서 누르는 힘 1, 옆으로 미는 힘 0.35 씩.
    서보 자리는 단단히 잡혀 있다고 보고, 뾰족한 발끝 4 mm 는 뺀다. 숫자는 견줄 때만 뜻이 있다 */
 function stress(rows,top){
   if(!rows.length)return {list:[],max:0,y:0};
   const foot=rows[0].y,list=rows.filter(r=>r.y>foot+4&&r.y<top).map(r=>({y:r.y,s:1/r.area+.35*(r.y-foot)*(1/r.wx+1/r.wz)}));
   const worst=list.reduce((a,b)=>b.s>a.s?b:a,{s:0,y:foot});
   return {list,max:worst.s,y:worst.y};
 }
 return {compute,stress};
})();
if(typeof module!=='undefined')module.exports=DesignSupport;
