/* 학번 넣기: 서보 자리 위쪽 끝, 나사 구멍 양옆 윗면(학생이 바꾸지 않는 곳)에 학번을 파서 새긴다.
   위를 보는 면이라 서포트가 필요 없고, 서보 날개는 아래쪽에 붙어 조립한 뒤에도 보인다. 다리 모양은 그대로다. 설계 파일에는 d.tag 로 남는다 */
const DesignName=(()=>{
 // 두께 4.5 mm 에서 0.6 mm 만 판다. 구멍(지름 2.1)과 가장자리에서 0.5 mm 넘게 떨어뜨린다
 const LIMIT=5,DEPTH=.6,TOP=4.5,TALL=3.9,MID=79.3,HOLE=-64.95,ROOM=[[-74.4,-66.7],[-63.2,-55.6]],WIDE=1.15;
 const tidy=text=>String(text??'').toUpperCase().replace(/\s/g,'');
 const fits=text=>/^(?=.*[0-9A-Z])[0-9A-Z-]{1,5}$/.test(text);      // 한글은 획이 많아 4 mm 높이로는 읽히지 않는다
 const kept=new Map();
 function once(key,make){if(!kept.has(key)){if(kept.size>30)kept.clear();kept.set(key,make());}return kept.get(key);}
 /* 글자 테두리를 윗면 좌표 [x, y] 로. 앞 글자들은 구멍 왼쪽, 나머지는 오른쪽. 덩어리마다 {바깥·안쪽 섬 테두리, 앞면 삼각형} */
 function shapes(text,flip){
   const half=Math.ceil(text.length/2);
   return [text.slice(0,half),text.slice(half)].flatMap((part,side)=>{
     if(!part)return [];
     const {vertices:v,cuts,aspect}=DesignText.make(part),[x0,x1]=ROOM[side],w=Math.min(x1-x0,TALL*aspect*WIDE);
     const at=i=>{const x=(x0+x1)/2+v[i]*w;return [Math.fround(flip?2*HOLE-x:x),Math.fround(MID+v[i+1]*TALL)];};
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
   });
 }
 const area=r=>r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0)/2;
 const inside=([x,y],r)=>r.reduce((on,p,i)=>{const q=r[(i+1)%r.length];return (p[1]>y)!==(q[1]>y)&&x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0]?!on:on;},false);
 /* 윗면(z = 4.5)만 떼어 글자 모양으로 다시 짠다. 구멍 계산보다 훨씬 빠르고 면도 거의 늘지 않는다 */
 const carve=(block,text,flip)=>once(['판 것',text,flip].join(),()=>{
   const face=Math.fround(TOP),out=[],deep=face-DEPTH,V=p=>new THREE.Vector2(...p),spots=new Map(),edges=new Map(),mark=p=>spots.set(p.join(),p);
   for(let i=0;i<block.length;i+=9){
     const p=[0,3,6].map(k=>[block[i+k],block[i+k+1]]);
     if([2,5,8].every(k=>block[i+k]===face)&&area(p)>0)p.forEach((a,k)=>{
       const b=p[(k+1)%3],back=b.join()+'|'+a.join();mark(a);
       if(!edges.delete(back))edges.set(a.join()+'|'+b.join(),[a,b]);      // 두 삼각형이 나눠 가진 변은 지우고 테두리만 남긴다
     });
     else for(let k=0;k<9;k++)out.push(block[i+k]);
   }
   /* 변 한가운데에 놓인 점이 있으면 거기서 삼각형을 나눈다. 안 그러면 실 같은 틈이 생긴다 */
   const put=(z,a,b,c)=>{
     if(z===face)for(const [p,q,r] of [[a,b,c],[b,c,a],[c,a,b]])for(const s of spots.values()){
       const u=q[0]-p[0],v=q[1]-p[1],n=u*u+v*v,t=((s[0]-p[0])*u+(s[1]-p[1])*v)/n;
       if(t>1e-6&&t<1-1e-6&&Math.abs((s[0]-p[0])*v-(s[1]-p[1])*u)/Math.sqrt(n)<2e-6&&s!==r){put(z,p,s,r);put(z,s,q,r);return;}
     }
     if(area([a,b,c])<0)[b,c]=[c,b];
     out.push(...a,z,...b,z,...c,z);      // 위를 보는 삼각형
   };
   const fill=(z,outer,holes)=>{const all=[outer,...holes].flat();for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(outer.map(V),holes.map(h=>h.map(V))))put(z,all[i],all[j],all[k]);};
   const next=new Map();for(const [a,b] of edges.values()){const k=a.join();next.has(k)?next.get(k).push([a,b]):next.set(k,[[a,b]]);}
   const loops=[];
   for(const [k,list] of next)while(list.length){
     const ring=[];let step=list.pop();
     while(step){ring.push(step[0]);step=step[1].join()===k?null:next.get(step[1].join())?.pop();}
     loops.push(ring);
   }
   const list=shapes(text,flip),holes=[...loops.filter(r=>area(r)<0),...list.map(s=>s.rings[0])];
   for(const s of list)s.rings.flat().forEach(mark);
   for(const outer of loops.filter(r=>area(r)>0))fill(face,outer,holes.filter(h=>inside(h[0],outer)));
   for(const {rings,tris} of list){
     rings.slice(1).forEach(r=>fill(face,r,[]));      // 0 의 가운데처럼 남는 섬
     for(const t of tris)put(deep,...t);
     for(const r of rings)r.forEach((a,i)=>{
       const b=r[(i+1)%r.length],[p,q]=flip?[a,b]:[b,a];
       out.push(...p,deep,...q,deep,...q,face,...p,deep,...q,face,...p,face);
     });
   }
   return new Float32Array(out);
 });
 /* 새긴 바닥에 칠할 어두운 면 (화면에만) */
 const ink=(block,text)=>once(['칠',text].join(),()=>new Float32Array(shapes(text,false).flatMap(s=>s.tris.flatMap(t=>t.flatMap(p=>[...p,TOP-DEPTH+.02])))));
 const of=doc=>fits(doc.tag||'')?doc.tag:'';
 return {LIMIT,tidy,fits,of,ink,carve};
})();
