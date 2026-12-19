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
  function write(p, mirror=false) {
    const buf=new ArrayBuffer(84+p.length/9*50), d=new DataView(buf);
    new Uint8Array(buf).set(new TextEncoder().encode('Derived from regishsu Spider robot (GPL) — 4Leg Spider Robot Studio'));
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
  // G → base ≈ (-65, +37.386, +8.576) mm. 날은 두 모델 모두 -Y 쪽으로 뻗는다.
  function anchor(p){
    const z=bounds(p).max[2], [x,y]=bounds(p,z-.01).center;
    return [x,y,z];
  }
  function align(base,p){
    const a=anchor(p);
    return anchor(base).map((x,j)=>x-a[j]);
  }
  return {read,write,bounds,volume,align,anchor,maxBytes};
})();
if(typeof module!=='undefined') module.exports=DesignGeom;
