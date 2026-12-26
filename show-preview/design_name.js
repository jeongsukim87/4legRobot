/* 학번 넣기: 서보 끼우는 부분의 옆면(학생이 바꾸지 않는 곳)에 학번을 파서 새긴다. 다리 모양은 그대로다. 설계 파일에는 d.tag 로 남는다 */
const DesignName=(()=>{
 // 옆면은 길이 35, 높이 4.5 mm. 깊이 0.6 mm 로 파도 벽이 2.9 mm 남는다
 const LIMIT=5,DEPTH=.6,TALL=3.3,LONG=29,WIDE=1.7,HIGH=4.5;
 const tidy=text=>String(text??'').toUpperCase().replace(/\s/g,'');
 const fits=text=>/^(?=.*[0-9A-Z])[0-9A-Z-]{1,5}$/.test(text);      // 한글은 획이 많아 3 mm 높이로는 읽히지 않는다
 const kept=new Map();
 function once(key,make){if(!kept.has(key)){if(kept.size>30)kept.clear();kept.set(key,make());}return kept.get(key);}
 /* 글자 테두리를 옆면 좌표 [y, z] 로. 덩어리마다 {바깥, 안쪽 섬들, 앞면 삼각형} */
 function shapes(text,block,flip){
   const {vertices:v,cuts,aspect}=DesignText.make(text),b=DesignGeom.bounds(block),w=Math.min(LONG,TALL*aspect*WIDE);
   const at=i=>[Math.fround(b.center[1]+v[i]*(flip?-1:1)*w),Math.fround(HIGH/2+v[i+1]*TALL)];
   let from=0;
   return cuts.map(n=>{
     const rings=[],tris=[],end=from+n;let ring=null,first='';
     for(let i=from;i<end;i+=9){
       if(v[i+2]>0&&v[i+5]>0&&v[i+8]>0){tris.push([at(i),at(i+3),at(i+6)]);continue;}
       if(v[i+2]>0||v[i+5]>0||!(v[i+8]>0))continue;      // 옆벽 네모의 첫 삼각형만 테두리로 읽는다
       if(!ring){ring=[];rings.push(ring);first=v[i]+','+v[i+1];}
       ring.push(at(i));
       if(v[i+3]+','+v[i+4]===first)ring=null;
     }
     from=end;
     return {rings,tris};
   });
 }
 /* 옆면(평평한 네모)만 떼어 글자 모양으로 다시 짠다. 구멍 계산보다 훨씬 빠르고 면도 거의 늘지 않는다 */
 const carve=(block,text,flip)=>once(['판 것',text,flip].join(),()=>{
   const face=DesignGeom.bounds(block).max[0],out=[],deep=face-DEPTH,V=p=>new THREE.Vector2(...p);
   const spots=new Map(),mark=p=>spots.set(p.join(),p);let y0=Infinity,y1=-Infinity;
   for(let i=0;i<block.length;i+=9){
     if([0,3,6].every(k=>block[i+k]===face)){for(const k of [1,4,7]){mark([block[i+k],block[i+k+1]]);y0=Math.min(y0,block[i+k]);y1=Math.max(y1,block[i+k]);}}
     else for(let k=0;k<9;k++)out.push(block[i+k]);
   }
   /* 변 한가운데에 놓인 점이 있으면 거기서 삼각형을 나눈다. 안 그러면 실 같은 틈이 생긴다 */
   const put=(x,a,b,c)=>{
     if(x===face)for(const [p,q,r] of [[a,b,c],[b,c,a],[c,a,b]])for(const s of spots.values()){
       const u=q[0]-p[0],v=q[1]-p[1],n=u*u+v*v,t=((s[0]-p[0])*u+(s[1]-p[1])*v)/n;
       if(t>1e-6&&t<1-1e-6&&Math.abs((s[0]-p[0])*v-(s[1]-p[1])*u)/Math.sqrt(n)<2e-6&&s!==r){put(x,p,s,r);put(x,s,q,r);return;}
     }
     tri(x,a,b,c);
   };
   const tri=(x,a,b,c)=>{      // 바깥(+x)을 보는 삼각형
     if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)[b,c]=[c,b];
     out.push(x,...a,x,...b,x,...c);
   };
   const fill=(x,outer,holes)=>{const all=[outer,...holes].flat();for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(outer.map(V),holes.map(h=>h.map(V))))put(x,all[i],all[j],all[k]);};
   const list=shapes(text,block,flip);for(const s of list)s.rings.flat().forEach(mark);
   fill(face,[[y0,0],[y1,0],[y1,HIGH],[y0,HIGH]],list.map(s=>s.rings[0]));
   for(const {rings,tris} of list){
     rings.slice(1).forEach(r=>fill(face,r,[]));      // 0 의 가운데처럼 남는 섬
     for(const t of tris)put(deep,...t);
     for(const r of rings)r.forEach((a,i)=>{
       const b=r[(i+1)%r.length],[p,q]=flip?[a,b]:[b,a];
       out.push(deep,...p,deep,...q,face,...q,deep,...p,face,...q,face,...p);
     });
   }
   return new Float32Array(out);
 });
 /* 새긴 바닥에 칠할 어두운 면 (화면에만) */
 const ink=(block,text)=>once(['칠',text].join(),()=>{
   const x=DesignGeom.bounds(block).max[0]-DEPTH+.02;
   return new Float32Array(shapes(text,block,false).flatMap(s=>s.tris.flatMap(t=>t.flatMap(p=>[x,...p]))));
 });
 const of=doc=>fits(doc.tag||'')?doc.tag:'';
 return {LIMIT,tidy,fits,of,ink,carve};
})();
