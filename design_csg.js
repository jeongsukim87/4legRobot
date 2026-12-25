const DesignCSG=(()=>{
 const EPS=1e-5;
 const sub=(a,b)=>a.map((x,k)=>x-b[k]);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const fail=()=>{throw Error('닫힌 모양으로 구멍을 만들 수 없어요. 위치나 크기를 조절해 주세요.');};
 class Plane{
   constructor(n,w){this.n=n;this.w=w;}
   flip(){return new Plane(this.n.map(x=>-x),-this.w);}
   splitPolygon(p,same,opposite,front,back){
     const v=p.v,d=v.map(x=>dot(this.n,x)-this.w);
     const f=d.some(x=>x>EPS),b=d.some(x=>x< -EPS);
     if(!f||!b){
       (f?front:b?back:dot(this.n,p.plane.n)>0?same:opposite).push(p);
       return;
     }
     const a=[],c=[];
     v.forEach((x,i)=>{
       const j=(i+1)%v.length;
       if(d[i]>=-EPS)a.push(x);
       if(d[i]<=EPS)c.push(x);
       if(Math.min(d[i],d[j])< -EPS&&Math.max(d[i],d[j])>EPS){
         const t=d[i]/(d[i]-d[j]),q=x.map((u,k)=>u+t*(v[j][k]-u));
         a.push(q);c.push(q);
       }
     });
     front.push(new Polygon(a,p.plane));back.push(new Polygon(c,p.plane));
   }
 }
 class Polygon{
   constructor(v,plane){this.v=v;this.plane=plane;}
   flip(){this.v.reverse();this.plane=this.plane.flip();}
 }
 class Node{
   constructor(list){this.faces=[];this.build(list);}
   build(list){
     if(!list.length)return;
     this.plane??=list[list.length>>1].plane;
     const front=[],back=[];
     for(const p of list)this.plane.splitPolygon(p,this.faces,this.faces,front,back);
     for(const [key,a] of [['front',front],['back',back]])if(a.length){
       if(this[key])this[key].build(a);else this[key]=new Node(a);
     }
   }
   invert(){
     for(const p of this.faces)p.flip();
     this.plane=this.plane.flip();
     this.front?.invert();this.back?.invert();
     [this.front,this.back]=[this.back,this.front];
   }
   clip(list){
     if(!list.length)return [];
     const f=[],b=[];
     for(const p of list)this.plane.splitPolygon(p,f,b,f,b);
     return (this.front?this.front.clip(f):f).concat(this.back?this.back.clip(b):[]);
   }
   clipTo(tree){
     this.faces=tree.clip(this.faces);
     this.front?.clipTo(tree);this.back?.clipTo(tree);
   }
   all(out=[]){
     for(const p of this.faces)out.push(p);
     this.front?.all(out);this.back?.all(out);return out;
   }
 }
 function toPolys(mesh){
   const out=[];
   let volume=0;
   for(let i=0;i<mesh.length;i+=9){
     const [a,b,c]=[0,3,6].map(j=>Array.from(mesh.slice(i+j,i+j+3)));
     const n=cross(sub(b,a),sub(c,a)),len=Math.hypot(...n);
     if(len<1e-12)continue;
     volume+=dot(a,n);
     out.push(new Polygon([a,b,c],new Plane(n.map(x=>x/len),dot(a,n)/len)));
   }
   if(volume<0)for(const p of out)p.flip();
   return out;
 }
 // 꼭짓점을 합치는 간격 EPS 는 바깥에서 정한다 — 다리 좌표(-75 근처)의 Float32 오차와 비슷한 값 하나로는 구 같은 둥근 구멍이 자주 실패했다.
 function fromPolys(polys,EPS=1e-5){
   // Weld nearby vertices, including neighbours across cell boundaries.
   const cells=new Map(),points=[],out=[],edges=new Map();
   function weld(v){
     const [x,y,z]=v.map(n=>Math.floor(n/EPS));
     for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let k=z-1;k<=z+1;k++){
       for(const p of cells.get([i,j,k].join())||[])if(Math.hypot(...sub(p,v))<=EPS)return p;
     }
     const p=v.map(Math.fround);p.id=points.length;points.push(p);
     const at=[x,y,z].join();if(cells.has(at))cells.get(at).push(p);else cells.set(at,[p]);return p;
   }
   const loops=polys.map(p=>[...new Set(p.v.map(weld))]).filter(v=>v.length>=3);
   const axes=[0,1,2].map(k=>points.slice().sort((a,b)=>a[k]-b[k]));
   function tri(a,b,c){
     if(Math.hypot(...cross(sub(b,a),sub(c,a)))<1e-12)fail();
     out.push(...a,...b,...c);
     for(const [u,v] of [[a,b],[b,c],[c,a]]){
       const key=Math.min(u.id,v.id)+','+Math.max(u.id,v.id);
       edges.set(key,(edges.get(key)||0)+(u.id<v.id?1:1000000));
     }
   }
   // Insert T-junctions on both sides before triangulating convex fragments.
   for(const loop of loops){
     // 합치고 나니 실처럼 납작해진 조각은 버린다 (양옆 조각이 그 모서리를 서로 나눠 가진다)
     let far=0,wide=0,tip=loop[0];
     for(const p of loop){const d=Math.hypot(...sub(p,loop[0]));if(d>far){far=d;tip=p;}}
     const along=sub(tip,loop[0]);
     for(const p of loop)wide=Math.max(wide,Math.hypot(...cross(sub(p,loop[0]),along))/(far||1));
     if(wide<=EPS)continue;
     const ring=[];
     loop.forEach((a,i)=>{
       const b=loop[(i+1)%loop.length],d=sub(b,a),len=dot(d,d);
       const k=d.map(Math.abs).indexOf(Math.max(...d.map(Math.abs))),axis=axes[k];
       let l=0,r=axis.length;
       while(l<r){const m=(l+r)>>1;if(axis[m][k]<Math.min(a[k],b[k])-EPS)l=m+1;else r=m;}
       const inside=[];
       for(;l<axis.length&&axis[l][k]<=Math.max(a[k],b[k])+EPS;l++){
         const p=axis[l];if(p===a||p===b)continue;
         const v=sub(p,a),t=dot(v,d)/len;
         if(t>0&&t<1&&Math.hypot(...cross(v,d))<=EPS*Math.sqrt(len))inside.push([t,p]);
       }
       ring.push(a,...inside.sort((x,y)=>x[0]-y[0]).map(x=>x[1]));
     });
     if(ring.length===3)tri(...ring);
     else{
       const center=[0,1,2].map(k=>Math.fround(loop.reduce((s,p)=>s+p[k],0)/loop.length));
       center.id=points.length;points.push(center);
       ring.forEach((p,i)=>tri(center,p,ring[(i+1)%ring.length]));
     }
   }
   // 모서리마다 오가는 면의 수가 같으면 닫힌 모양이다 (겹쳐 있던 덩어리는 한 모서리를 네 면이 나눠 쓰기도 한다)
   for(const count of edges.values())if(count%1000000!==Math.floor(count/1000000))fail();
   return new Float32Array(out);
 }
 // 합치는 간격을 조금씩 넓혀 보고, 그래도 안 닫히면 구멍을 눈에 안 보일 만큼(0.002 mm 안팎) 옮겨 다시 해 본다.
 function subtract(mesh,hole){
   if(!mesh.length||!hole.length)return mesh;
   let error;
   for(const move of [0,.0013,-.0021]){
     const h=move?hole.map((v,i)=>v+move*[1,.7,-.6][i%3]):hole;
     try{return cut(mesh,h);}catch(e){if(e instanceof RangeError)throw e;error=e;}
   }
   throw error;
 }
 function cut(mesh,hole){
   const a=new Node(toPolys(mesh)),b=new Node(toPolys(hole));
   if(!a.plane||!b.plane)fail();
   a.invert();a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();
   a.build(b.all());a.invert();
   const polys=a.all();
   let error;
   for(const eps of [1e-5,3e-5,1e-4,3e-4,1e-3])try{return fromPolys(polys,eps);}catch(e){error=e;}
   throw error;
 }
 return {subtract,toPolys,fromPolys};
})();
if(typeof module!=='undefined')module.exports=DesignCSG;