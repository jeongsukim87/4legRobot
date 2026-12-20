const DesignGeom = (() => {
  const maxBytes = 20 * 1024 * 1024, limit = 500000;
  function count(n) {
    if (n > limit) throw Error('삼각형이 50만 개를 넘어요.');
    if (!n) throw Error('삼각형이 없어요.');
  }
  function read(buf) {
    if (buf.byteLength > maxBytes) throw Error('20MB 이하의 파일을 골라 주세요.');
    const d = new DataView(buf), n = buf.byteLength >= 84 && d.getUint32(80,true);
    let p;
    if (n && 84 + n*50 === buf.byteLength) {
      count(n);
      p = new Float32Array(n*9);
      for (let i=0;i<n;i++) for(let j=0;j<9;j++) p[i*9+j]=d.getFloat32(96+i*50+j*4,true);
    } else {
      const s = new TextDecoder().decode(buf);
      const bad = () => { throw Error('STL 파일인지 확인해 주세요.'); };
      if (!/^\s*solid\b/i.test(s) || !/\bendsolid\b/i.test(s)) bad();
      const values = [];
      let facets=0, start=-1;
      for(const m of s.matchAll(/\b(?:facet\b|endfacet\b|vertex\s+(\S+)\s+(\S+)\s+(\S+))/gi)){
        if(m[1]){
          if(start<0 || values.length-start>=9) bad();
          values.push(+m[1],+m[2],+m[3]);
        } else if(m[0].toLowerCase()==='facet'){
          if(start>=0) bad();
          count(++facets);
          start=values.length;
        } else {
          if(start<0 || values.length-start!==9) bad();
          start=-1;
        }
      }
      if(start>=0) bad();
      count(facets);
      p=new Float32Array(values);
    }
    if(!p.every(Number.isFinite)) throw Error('좌표를 읽을 수 없어요.');
    return p;
  }
  function readObj(text) {
    if(new TextEncoder().encode(text).length>maxBytes) throw Error('20MB 이하의 파일을 골라 주세요.');
    const vertices=[], values=[];
    function bad(){throw Error('OBJ 파일의 꼭짓점과 면을 확인해 주세요.');}
    function index(token){
      const raw=token.split('/')[0];
      if(!/^[+-]?\d+$/.test(raw)) bad();
      const n=Number(raw), i=n<0?vertices.length+3*n:3*(n-1);
      if(i<0||i>=vertices.length) bad();
      return i;
    }
    for(const line of text.matchAll(/[^\r\n]+/g)){
      const fields=line[0].split('#',1)[0].trim().split(/\s+/);
      if(fields[0]==='v'){
        if(fields.length<4) bad();
        for(let j=1;j<=3;j++){
          const v=Math.fround(Number(fields[j]));
          if(!Number.isFinite(v)) bad();
          vertices.push(v);
        }
      }else if(fields[0]==='f'){
        if(fields.length<4) bad();
        count(values.length/9+fields.length-3);
        const face=fields.slice(1).map(index);
        const emit=(a,b,c)=>{
          for(const i of [a,b,c])values.push(vertices[i],vertices[i+1],vertices[i+2]);
        };
        if(face.length>3){
          // Signed projected areas are the components of the face normal.
          const normal=[0,1,2].map(k=>{
            const x=(k+1)%3,y=(k+2)%3;
            return face.reduce((sum,a,i)=>{
              const b=face[(i+1)%face.length];
              return sum+vertices[a+x]*vertices[b+y]-vertices[b+x]*vertices[a+y];
            },0);
          });
          const axis=normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
          const x=(axis+1)%3,y=(axis+2)%3,sign=Math.sign(normal[axis]);
          const turn=(a,b,c)=>sign*((vertices[b+x]-vertices[a+x])*(vertices[c+y]-vertices[a+y])
            -(vertices[b+y]-vertices[a+y])*(vertices[c+x]-vertices[a+x]));
          const prev=i=>face[(i+face.length-1)%face.length],next=i=>face[(i+1)%face.length];
          if(face.some((b,i)=>turn(prev(i),b,next(i))<0)){
            while(face.length>3){
              const ear=face.findIndex((b,i)=>{
                const a=prev(i),c=next(i);
                return turn(a,b,c)>0&&!face.some(p=>p!==a&&p!==b&&p!==c&&
                  turn(a,b,p)>=0&&turn(b,c,p)>=0&&turn(c,a,p)>=0);
              });
              if(ear<0)bad();
              emit(prev(ear),face[ear],next(ear));
              face.splice(ear,1);
            }
          }
        }
        for(let i=2;i<face.length;i++)emit(face[0],face[i-1],face[i]);
      }
    }
    count(values.length/9);
    return new Float32Array(values);
  }
  function write(p, mirror=false,header='Derived from regishsu Spider robot (GPL) — 4Leg Spider Robot Studio') {
    const buf=new ArrayBuffer(84+p.length/9*50), d=new DataView(buf);
    new Uint8Array(buf).set(new TextEncoder().encode(header).subarray(0,80));
    d.setUint32(80,p.length/9,true);
    for(let i=0,o=84;i<p.length;i+=9,o+=50){
      const v=Array.from(p.subarray(i,i+9));
      if(mirror){
        for(let j=0;j<3;j++) [v[j+3],v[j+6]]=[v[j+6],v[j+3]];
        for(let j=0;j<9;j+=3) v[j]*=-1;
      }
      const [x,y,z,a,b,c,l,m,n]=v;
      const normal=[(b-y)*(n-z)-(c-z)*(m-y),(c-z)*(l-x)-(a-x)*(n-z),(a-x)*(m-y)-(b-y)*(l-x)];
      const len=Math.hypot(...normal)||1;
      normal.map(t=>t/len).concat(v).forEach((t,j)=>d.setFloat32(o+j*4,t,true));
    }
    return buf;
  }
  function bounds(p, floor=-Infinity){
    const min=[Infinity,Infinity,Infinity], max=min.map(x=>-x);
    for(let i=0;i<p.length;i+=3) if(p[i+2]>=floor) for(let j=0;j<3;j++){
      min[j]=Math.min(min[j],p[i+j]); max[j]=Math.max(max[j],p[i+j]);
    }
    return {min,max,size:max.map((x,j)=>x-min[j]),center:max.map((x,j)=>(x+min[j])/2)};
  }
  function volume(p){
    let sum=0;
    for(let i=0;i<p.length;i+=9){
      const [x,y,z,a,b,c,l,m,n]=p.subarray(i,i+9);
      sum+=x*(b*n-c*m)+y*(c*l-a*n)+z*(a*m-b*l);
    }
    return Math.abs(sum/6);
  }
  // 삼각형의 두 교점을 같은 감김 방향으로 이어 단면을 만든다.
  function section(p,h,axis=2){
    const edges=[], next=new Map(), key=a=>a.map(x=>Math.round(x*1e5)).join();
    let area=0;
    for(let i=0;i<p.length;i+=9){
      let a,b;
      for(let j=0;j<9;j+=3){
        const u=i+j,v=i+(j+3)%9,l=p[u+axis],r=p[v+axis];
        if((l>h)===(r>h))continue;
        const point=[0,3-axis].map(k=>p[u+k]+(p[v+k]-p[u+k])*(h-l)/(r-l));
        if(l>h)a=point;else b=point;
      }
      if(!a)continue;
      area+=(a[0]*b[1]-a[1]*b[0])/2;
      if(key(a)===key(b))continue;
      edges.push([a,b]); next.set(key(a),b);
    }
    const loops=[];
    for(const [start] of edges){
      let a=start,points=[];
      while(next.has(key(a))){
        points.push(a);
        const k=key(a);a=next.get(k);next.delete(k);
      }
      if(points.length<3||key(a)!==key(start))continue;
      const box=bounds(points.flatMap(([x,y])=>[x,y,h]));
      loops.push({...box,points});
    }
    return {loops,edges,area:Math.abs(area)};
  }
  // 기본판 z=0~4.5 단면에서 계산한 외접 범위(mm)
  // 창 x=-71.503~-58.498 y=52.748~77.203 (어깨 y=76.253)
  // 나사 중심 (-64.9505,50.4505), (-64.9505,78.5505), 지름 2.105
  function opening(loops){
    return loops.find(l=>l.size[0]>9&&l.size[0]<17&&l.size[1]>19&&l.size[1]<30&&
      l.points.every(([x,y])=>Math.min(x-l.min[0],l.max[0]-x,y-l.min[1],l.max[1]-y)<1.6));
  }
  function mount(p){
    const planes=new Map();
    for(let i=0;i<p.length;i+=9){
      const z=p[i+2];
      if(z!==p[i+5]||z!==p[i+8])continue;
      const area=Math.abs((p[i+3]-p[i])*(p[i+7]-p[i+1])-(p[i+4]-p[i+1])*(p[i+6]-p[i]));
      planes.set(z,(planes.get(z)||0)+area);
    }
    const levels=[...planes].sort((a,b)=>b[1]-a[1]).slice(0,10);
    for(const [z] of levels){
      const top=levels.find(([t])=>t-z>3&&t-z<6);
      if(!top)continue;
      const {loops}=section(p,(z+top[0])/2),win=opening(loops);
      if(win)return {win,loops,z,top:top[0],origin:[...win.center.slice(0,2),z]};
    }
  }
  function anchor(p,m=mount(p)){
    if(m)return m.origin;
    const z=bounds(p).max[2], [x,y]=bounds(p,z-.01).center;
    return [x,y,z];
  }
  function align(base,p){
    const a=anchor(p);
    return anchor(base).map((x,j)=>x-a[j]);
  }
  return {read,readObj,write,bounds,volume,align,anchor,maxBytes,section,mount,opening};
})();
if(typeof module!=='undefined') module.exports=DesignGeom;
