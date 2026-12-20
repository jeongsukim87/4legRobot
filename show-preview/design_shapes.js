const DesignShapes=(()=>{
 const G=typeof module==='undefined'?DesignGeom:require('./design_geom');
 const C=typeof module==='undefined'?DesignCheck:require('./design_check');
 const D=typeof module==='undefined'?DesignGen:require('./design_gen');
 const square=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
 function round(type,half){
   const out=[],sphere=type==='sphere',n=sphere?(half?8:16):1;
   let prev;
   for(let j=0;j<=n;j++){
     const angle=Math.PI*(half?j/2/n:j/n-.5);
     const z=sphere?(half?Math.sin(angle)-.5:Math.sin(angle)/2):j-.5;
     const radius=sphere?Math.cos(angle)/2:type==='cone'&&j?0:.5;
     const ring=Array.from({length:32},(_,i)=>{
       const a=i*Math.PI/16,r=radius<1e-8?0:radius;
       return [r*Math.cos(a),r*Math.sin(a),z];
     });
     ring.forEach((a,i)=>{
       const k=(i+1)%32,b=ring[k];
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
 function shells(o){
   const {params:p,type,size,pos,rot}=o;
   let arrays;
   // Imported vertices are already divided by baseSize, including in old drafts.
   if(p.vertices)arrays=[p.vertices];
   else if(ornaments[type])arrays=[ornaments[type]];
   else if(type==='box'||type==='ribs'){
     const n=type==='box'?1:p.count||3;
     arrays=Array.from({length:n},(_,j)=>C.prism(square,-.5,.5).map((v,i)=>
       i%3===1?v+(j-(n-1)/2)*(p.spacing||2)/size[1]:v));
   }else if(type==='wedge')arrays=[C.prism([[-.5,-.5],[.5,-.5],[-.5,.5]],-.5,.5)
     .map((v,i,a)=>i%3===1?-a[i+1]:i%3===2?a[i-1]:v)];
   else arrays=[round(type,p.half)];
   return arrays.map(a=>{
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
     return o.mirror?C.mirror(q,pos[0]):q;
   });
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
   let parts=[{mesh:block},...blade.hidden?[]:[{o:blade,mesh:plate}]];
   // Keep a small clearance so touching the opening wall does not block it.
   const zones=C.pieces(C.template(mount,.03),true);
   const blocked=zones.map(()=>false);
   for(const o of others)if(!o.hidden)for(const mesh of shells(o)){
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
     for(const p of solids){
       let mesh=p.mesh;
       for(const h of holes){
         if(h.o.group&&h.o.group!==p.o.group)continue;
         if(!mesh.length)break;
         const a=G.bounds(mesh),b=G.bounds(h.mesh);
         if(a.min.some((v,k)=>v>=b.max[k]||a.max[k]<=b.min[k]))continue;
         try{mesh=csg.subtract(mesh,h.mesh);}
         catch(error){
           if(error instanceof RangeError)throw Error('도형이 너무 복잡해서 구멍을 뚫지 못했어요');
           throw error;
         }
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
 return {shells,build,touches};
})();
if(typeof module!=='undefined')module.exports=DesignShapes;