const DesignGen=(()=>{
 const G=typeof module==='undefined'?DesignGeom:require('./design_geom');
 const C=typeof module==='undefined'?DesignCheck:require('./design_check');
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const pairs=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function crosses(a,b,c,d){
   return [0,1].every(i=>Math.max(a[i],b[i])>=Math.min(c[i],d[i])&&Math.max(c[i],d[i])>=Math.min(a[i],b[i])) &&
    cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
 }
 // Clip in the solid strip between the triangular opening and first screw.
 function block(base,y,x,t){
   const out=[];
   for(let i=0;i<base.length;i+=9){
     const poly=[];
     for(const [a,b] of pairs([0,3,6].map(j=>Array.from(base.slice(i+j,i+j+3))))){
       if(a[1]>=y)poly.push(a);
       if((a[1]>=y)!==(b[1]>=y)){
         const [l,h]=a[1]<y?[a,b]:[b,a];
         poly.push(l.map((v,k)=>k===1?y:Math.fround(v+(h[k]-v)*(y-l[1])/(h[1]-l[1]))));
       }
     }
     for(let j=2;j<poly.length;j++)out.push(...poly[0],...poly[j-1],...poly[j]);
     for(const [a,b] of pairs(poly))if(a[1]===y&&b[1]===y)out.push(...b,...a,x,y,t/2);
   }
   return new Float32Array(out);
 }
 /* root: 마지막 변(위쪽)에서 서보 자리 안으로 들어가는 꽂이 {depth, high}. 겉은 딱 맞닿고 속에서 이어진다 */
 function plate(p,t,hole,root){
   const out=[];
   for(const loop of [p,hole||[]]){
     const edges=pairs(loop);
     if(root&&loop===p)edges.pop();
     for(const [a,b] of edges)out.push(...a,0,...b,0,...b,t,...a,0,...b,t,...a,t);
   }
   if(root){
     const [r,y]=p.at(-1),l=p[0][0],e=.2,top=y+root.depth,high=root.high-e;
     const outer=[[r,0],[l,0],[l,t],[r,t]],inner=[[r-e,e],[l+e,e],[l+e,high],[r-e,high]],at=([x,z],v)=>[x,v,z];
     for(let i=0;i<4;i++){
       const j=(i+1)%4,[a,b,c,q]=[at(outer[i],y),at(outer[j],y),at(inner[j],y),at(inner[i],y)];
       out.push(...a,...b,...c,...a,...c,...q);
       out.push(...q,...c,...at(inner[j],top),...q,...at(inner[j],top),...at(inner[i],top));
     }
     const cap=inner.map(v=>at(v,top));
     out.push(...cap[0],...cap[1],...cap[2],...cap[0],...cap[2],...cap[3]);
   }
   // Bridge the clockwise opening to the outer loop for ear clipping.
   const q=hole?[p[0],...hole,hole[0],...p]:p.slice();
   while(q.length>2){
     const i=q.findIndex((b,i)=>{
       const a=q.at(i-1),c=q[(i+1)%q.length];
       if(cross(a,b,c)<=1e-8||q.some(v=>v!==a&&v!==b&&v!==c&&
         cross(a,b,v)>=0&&cross(b,c,v)>=0&&cross(c,a,v)>=0))return false;
       out.push(...c,0,...b,0,...a,0,...a,t,...b,t,...c,t);
       return true;
     });
     if(i<0)throw Error('선을 나눌 수 없어요. 점을 옮겨 주세요.');
     q.splice(i,1);
   }
   return new Float32Array(out);
 }
 function stamp(type,r,width){
   if(type===2)return C.prism([[-width/2,-.5],[width/2,-.5],[width/2,.5],[-width/2,.5]],-.6,r);
   const rings=[[r,-.6],[r,0]],out=[];
   if(type===0)for(let i=1;i<8;i++)rings.push([r*Math.cos(i*Math.PI/16),r*Math.sin(i*Math.PI/16)]);
   if(type===3)rings.push([r,1]);
   const point=([s,z],i)=>[s*Math.cos(i%24*Math.PI/12),s*Math.sin(i%24*Math.PI/12),z];
   for(let i=0;i<24;i++){
     out.push(0,0,-.6,...point(rings[0],i+1),...point(rings[0],i));
     for(let j=1;j<rings.length;j++){
       const a=rings[j-1],b=rings[j];
       out.push(...point(a,i),...point(a,i+1),...point(b,i+1),...point(a,i),...point(b,i+1),...point(b,i));
     }
     out.push(...point(rings.at(-1),i),...point(rings.at(-1),i+1),0,0,type===3?1:r);
   }
   return out;
 }
 function join(parts){
   const p=new Float32Array(parts.reduce((n,a)=>n+a.length,0));
   let i=0;
   for(const a of parts){p.set(a,i);i+=a.length;}
   Object.defineProperty(p,"solids",{value:parts.slice()});
   return p;
 }
 function create(base){
   const {min:[l,end],max:[r],center:[x]}=G.bounds(base);
   const thickness=G.section(base,end+1,1).loops[0].size[1];
   const cut=47.125,top=cut+1;
   const mount=block(base,cut,x,thickness);
   // Limit extension to 30 mm and sideways growth to 12 mm per side (room to bend the leg).
   const limits=[l-12,r+12,end-30,cut-1];
   const presets=[
     [[l,end],[l+4,end]],
     [[-72,25],[-68,6],[-60,-12],[-55,-10],[-61,8],[-60,27]],
     [[-71,1],[-68,-3],[-62,-3],[-59,1]],
     [[-74,10],[-80,-9],[-50,-9],[-56,10]],
     [[-74,4],[-68,-10],[-53,-17],[-61,-5],[-64,6],[-59,22]]
   ].map(q=>[[l,top],...q,[r,top]]);
   function build({points:p,thickness:h,stamps=[]}){
     if(!(h>=3&&h<=6)||p.length<3||dist(p[0],presets[0][0])||dist(p.at(-1),presets[0].at(-1)))throw Error('붙는 자리와 두께를 확인해 주세요.');
     const edges=pairs(p);
     p.forEach(([a,b],i)=>{
       if(i&&i<p.length-1&&!(a>=limits[0]&&a<=limits[1]&&b>=limits[2]&&b<=limits[3]))throw Error('점이 범위를 벗어났어요.');
       for(let j=0;j<i;j++){
         if(dist(p[i],p[j])<2)throw Error('점 사이를 2 mm 이상 띄워 주세요.');
         if(i-j>1&&i-j<p.length-1&&crosses(...edges[i],...edges[j]))throw Error('선이 꼬였어요. '+(j+2)+'번, 이 점을 옮겨 주세요.');
       }
     });
     const hole=JSON.stringify(p)===JSON.stringify(presets[0])?[[-71,47],[-59.686,47],[-71,4.773]]:null;
     // 저장된 점은 서보 자리 1 mm 안쪽까지 가지만, 겉모양은 서보 자리 바닥에서 딱 끝낸다
     const flush=p.map((v,i)=>i&&i<p.length-1?v:[v[0],cut]);
     const shells=[mount,plate(flush,h,hole,{depth:top-cut,high:Math.min(h,thickness)})];
     const tip=Math.min(...p.map(v=>v[1]));
     for(const {type,size,count,side,distance} of stamps){
       if(!(size>=1&&size<=6&&Number.isInteger(count)&&count>=1&&count<=5&&distance>=0&&[0,1,2,3].includes(type)))throw Error('도장 크기와 개수를 확인해 주세요.');
       for(let i=0;i<count;i++){
         const y=tip+distance+i*(type===2?2:2*size+1);
         if(y+size>cut-1)throw Error('도장이 블록에 가까워요. 개수나 거리를 줄여 주세요.');
         const xs=edges.concat(pairs(hole||[])).filter(([a,b])=>(a[1]<=y)!==(b[1]<=y))
           .map(([a,b])=>a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])).sort((a,b)=>a-b);
         if(xs.length<2||xs[1]-xs[0]<1)throw Error('도장을 붙일 곳이 좁아요. 끝에서 거리를 바꿔 주세요.');
         const w=xs.at(-1)-xs[0],cx=type===2?xs[0]+w/2:(xs[0]+xs[1])/2;
         const a=stamp(type,size,side?h:w);
         for(let j=0;j<a.length;j+=3){
           const [u,v,z]=a.slice(j,j+3);
           a.splice(j,3,...(side?[xs[0]-z,y+v,h/2+u]:[cx+u,y-v,-z]));
         }
         shells.push(new Float32Array(a));
       }
     }
     const mesh=join(shells);
     // Only generated shells have guaranteed contact. Imported STL still uses vertex connectivity.
     mesh.connectedShells=true;
     return {mesh,shells};
   }
   return {presets,limits,top,thickness,build};
 }
 // right: 뒤집기 전 오른쪽 다리 (글자가 있으면 왼쪽과 다르다)
 function arrange(p,x,right=p){
   const [w,h]=G.bounds(p).size.map((v,k)=>Math.max(v,G.bounds(right).size[k]));
   const cols=[4,2,1].find(n=>n*(w+5)<=255&&4/n*(h+5)<=255);
   if(!cols)throw Error('5 mm씩 띄우면 판에 들어가지 않아요.');
   return Array.from({length:4},(_,i)=>{
     const a=i<2?p:C.mirror(right,x),{min}=G.bounds(a);
     return C.transform(a,[1,1,1],[i%cols*(w+5)-min[0],Math.floor(i/cols)*(h+5)-min[1],-min[2]]);
   });
 }
 return {create,arrange,join,plate};
})();
if(typeof module!=='undefined')module.exports=DesignGen;
