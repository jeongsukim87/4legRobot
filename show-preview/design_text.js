/* 글자를 입체 도형으로 바꾼다. 컴퓨터에 있는 글꼴로 그린 뒤 테두리를 따라 점을 뽑고 두께를 준다. */
const DesignText=(()=>{
 const FONT='"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","NanumGothic",sans-serif',EM=160,PAD=8,LIMIT=12;
 const clean=text=>[...String(text??'').replace(/\s+/g,' ').trim()].slice(0,LIMIT).join('');
 function pixels(text){
   const c=document.createElement('canvas');let x=c.getContext('2d',{willReadFrequently:true});
   const font='bold '+EM+'px '+FONT;x.font=font;
   const m=x.measureText(text),up=Math.ceil(m.actualBoundingBoxAscent),down=Math.ceil(m.actualBoundingBoxDescent),west=Math.ceil(m.actualBoundingBoxLeft);
   const w=c.width=west+Math.ceil(m.actualBoundingBoxRight)+2*PAD,h=c.height=up+down+2*PAD;
   if(!(w>2*PAD&&h>2*PAD&&w<8000))return null;
   x=c.getContext('2d',{willReadFrequently:true});x.font=font;x.fillStyle='#fff';x.fillText(text,PAD+west,PAD+up);
   const data=x.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);
   for(let i=0;i<a.length;i++)a[i]=data[i*4+3];
   return {a,w,h};
 }
 /* 네모 칸마다 경계선을 찾아 잇는다. 채워진 쪽이 늘 왼쪽이라 바깥 테두리는 반시계, 구멍은 시계 방향 */
 function loops({a,w,h}){
   const at=(x,y)=>a[(h-1-y)*w+x],next=new Map(),spot=new Map(),T=127.5;
   const cut=(x0,y0,x1,y1)=>{
     const p=at(x0,y0),t=(T-p)/(at(x1,y1)-p),key=x0+','+y0+','+(x1-x0);
     spot.set(key,[x0+(x1-x0)*t,y0+(y1-y0)*t]);return key;
   };
   for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
     const s=[at(x,y)>T,at(x+1,y)>T,at(x+1,y+1)>T,at(x,y+1)>T],n=s[0]+2*s[1]+4*s[2]+8*s[3];
     if(!n||n===15)continue;
     const B=()=>cut(x,y,x+1,y),R=()=>cut(x+1,y,x+1,y+1),U=()=>cut(x,y+1,x+1,y+1),L=()=>cut(x,y,x,y+1);
     const go=(p,q)=>next.set(p,q);
     if(n===1)go(B(),L());else if(n===2)go(R(),B());else if(n===3)go(R(),L());else if(n===4)go(U(),R());
     else if(n===5){go(B(),L());go(U(),R());}else if(n===6)go(U(),B());else if(n===7)go(U(),L());else if(n===8)go(L(),U());
     else if(n===9)go(B(),U());else if(n===10){go(R(),B());go(L(),U());}else if(n===11)go(R(),U());else if(n===12)go(L(),R());
     else if(n===13)go(B(),R());else if(n===14)go(L(),B());
   }
   const out=[];
   while(next.size){
     const loop=[];let k=next.keys().next().value;
     while(next.has(k)){loop.push(spot.get(k));const q=next.get(k);next.delete(k);k=q;}
     out.push(loop);
   }
   return out;
 }
 // 곧은 곳의 점을 덜어 낸다 (글자 높이의 0.4% 안쪽은 같은 선으로 본다)
 function slim(loop){
   const far=(p,a,b)=>{const u=b[0]-a[0],v=b[1]-a[1],n=Math.hypot(u,v);return n?Math.abs((p[0]-a[0])*v-(p[1]-a[1])*u)/n:Math.hypot(p[0]-a[0],p[1]-a[1]);};
   const keep=new Uint8Array(loop.length),mid=loop.reduce((m,p,i)=>Math.hypot(p[0]-loop[0][0],p[1]-loop[0][1])>Math.hypot(loop[m][0]-loop[0][0],loop[m][1]-loop[0][1])?i:m,0);
   keep[0]=keep[mid]=1;
   const work=[[0,mid],[mid,loop.length]];
   while(work.length){
     const [i,j]=work.pop(),a=loop[i],b=loop[j%loop.length];let worst=.6,k=-1;
     for(let n=i+1;n<j;n++){const f=far(loop[n],a,b);if(f>worst){worst=f;k=n;}}
     if(k>0){keep[k]=1;work.push([i,k],[k,j]);}
   }
   return loop.filter((p,i)=>keep[i]);
 }
 const area=l=>l.reduce((s,a,i)=>{const b=l[(i+1)%l.length];return s+a[0]*b[1]-a[1]*b[0];},0)/2;
 const inside=([x,y],l)=>l.reduce((c,a,i)=>{const b=l[(i+1)%l.length];return (a[1]>y)!==(b[1]>y)&&x<a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])?!c:c;},false);
 /* 채워진 칸의 테두리를 따라 두께 1짜리 도형을 만든다 (글자와 손그림이 같이 쓴다) */
 function solid(px,least=20){
   const all=loops(px).map(slim).filter(l=>l.length>2&&Math.abs(area(l))>least);
   const solids=all.filter(l=>area(l)>0).map(loop=>({loop,holes:[],size:area(loop)})).sort((a,b)=>a.size-b.size);
   for(const l of all)if(area(l)<0)solids.find(s=>inside(l[0],s.loop))?.holes.push(l);
   if(!solids.length)return null;
   const every=solids.flatMap(s=>s.loop),lo=[0,1].map(k=>every.reduce((m,p)=>Math.min(m,p[k]),Infinity)),hi=[0,1].map(k=>every.reduce((m,p)=>Math.max(m,p[k]),-Infinity));
   const fit=p=>p.map((v,k)=>Math.round(((v-lo[k])/(hi[k]-lo[k])-.5)*1e5)/1e5);
   const vertices=[],cuts=[];
   for(const {loop,holes} of solids){
     const from=vertices.length,rings=[loop,...holes].map(l=>l.map(fit)),flat=rings.flat();
     for(const ring of rings)ring.forEach((a,i)=>{
       const b=ring[(i+1)%ring.length];
       vertices.push(...a,-.5,...b,-.5,...b,.5,...a,-.5,...b,.5,...a,.5);
     });
     const V=p=>new THREE.Vector2(...p);
     for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(rings[0].map(V),rings.slice(1).map(r=>r.map(V)))){
       const [a,b,c]=[flat[i],flat[j],flat[k]],turn=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0,[p,q,r]=turn?[a,c,b]:[a,b,c];
       vertices.push(...p,.5,...q,.5,...r,.5,...r,-.5,...q,-.5,...p,-.5);
     }
     cuts.push(vertices.length-from);
   }
   return {vertices,cuts,lo,hi};
 }
 function make(words){
   const text=clean(words),px=text&&pixels(text),made=px&&solid(px);
   if(!made)return null;
   const {vertices,cuts,lo,hi}=made;
   return {text,vertices,cuts,aspect:(hi[0]-lo[0])/(hi[1]-lo[1])};
 }
 return {make,solid,clean,LIMIT};
})();
