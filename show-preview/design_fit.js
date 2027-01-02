const DesignFit=(()=>{
  const G=typeof module==='undefined'?DesignGeom:require('./design_geom');
  const C=typeof module==='undefined'?DesignCheck:require('./design_check');
  function place(p,base,stock,h=false){
    // Assembly H faces the other way along Y. Keep the servo seat at its own origin.
    const scale=[1,h?-1:1,1], shift=G.align(base,stock).map(x=>-x);
    if(h)shift[1]+=2*G.anchor(base)[1];
    return C.transform(p,scale,shift);
  }
  function bottom(p,m){
    let z=Infinity;
    for(let i=0;i<p.length;i+=3)z=Math.min(z,m[2]*p[i]+m[6]*p[i+1]+m[10]*p[i+2]+m[14]);
    return z;
  }
  // Rasterize triangle intersections with vertical rays in leg-local millimetres.
  // origin 을 주면 모눈을 그 점에 맞춘다. 발을 붙여 크기가 바뀌어도 원래 다리와 같은 자리를 재야 꼭 맞는 서보를 겹쳤다고 보지 않는다.
  function solid(p,closedOnly=false,origin=null){
    const {min:low,size}=G.bounds(p), step=Math.max(1,...size.map(x=>x/300));
    const min=origin?low.map((v,i)=>origin[i]-Math.ceil((origin[i]-v)/step-1e-6)*step):low;
    const cols=new Map(), key=(x,y)=>x+512*y;
    for(let i=0;i<p.length;i+=9){
      const x=p[i],y=p[i+1],u=p[i+3]-x,v=p[i+4]-y,s=p[i+6]-x,t=p[i+7]-y,d=u*t-v*s;
      if(Math.abs(d)<1e-9)continue;
      const a=(x-min[0])/step-.501,b=(y-min[1])/step-.503;
      for(let j=Math.ceil(a+Math.min(0,u,s)/step);j<=a+Math.max(0,u,s)/step;j++){
        for(let k=Math.ceil(b+Math.min(0,v,t)/step);k<=b+Math.max(0,v,t)/step;k++){
          const r=step*((j-a)*t-(k-b)*s)/d,q=step*((k-b)*u-(j-a)*v)/d;
          if(r<0||q<0||r+q>1)continue;
          const id=key(j,k);
          if(!cols.has(id))cols.set(id,[]);
          cols.get(id).push([p[i+2]+r*(p[i+5]-p[i+2])+q*(p[i+8]-p[i+2]),d<0?1:-1]);
        }
      }
    }
    // 짝·홀로 세면 겹친 도형 안쪽을 빈 곳으로 본다 — 들어가고(+1) 나간(-1) 횟수로 실제 속이 찬 구간을 만든다.
    for(const [id,hits] of cols){
      hits.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
      if(hits.reduce((n,h)=>n+h[1],0)!==0){cols.set(id,closedOnly?[]:hits.map(h=>h[0]));continue;}      // 닫히지 않은 모양은 예전 방식으로
      const spans=[];let w=0;
      for(const [z,s] of hits){if(w===0)spans.push(z);w+=s;if(w===0)spans.push(z);}
      cols.set(id,spans);
    }
    function inside(x,y,z){
      if(x<0||x>301||y<0||y>301)return 0;
      const zs=cols.get(key(x,y));
      if(zs)for(let i=1;i<zs.length;i+=2)if(z>zs[i-1]&&z<zs[i])return Math.min(z-zs[i-1],zs[i]-z);
      return 0;
    }
    return (x,y,z)=>{
      const a=(x-min[0])/step,b=(y-min[1])/step,j=Math.floor(a),k=Math.floor(b);
      let depth=inside(j,k,z);
      for(const sign of [-1,1])for(let n=1;(n-1)*step<depth;n++){
        if(!inside(j+n*sign,k,z))depth=Math.min(depth,(n-.5+sign*(.5-a+j))*step);
        if(!inside(j,k+n*sign,z))depth=Math.min(depth,(n-.5+sign*(.5-b+k))*step);
      }
      return depth;
    };
  }
  // 반대 방향은 원래 다리 표면과 그 주변(격자 한 칸)을 뺀 점만 검사한다.
  function additions(points,stock){
    const out=[];
    outer:for(let i=0;i<points.length;i+=3){
      const x=points[i],y=points[i+1],z=points[i+2];
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
        if(stock(x+a,y+b,z+c)>0)continue outer;
      }
      out.push(x,y,z);
    }
    return new Float32Array(out);
  }
  function overlap(points,m,solid,stock=()=>0){
    let max=0;
    for(let i=0;i<points.length;i+=3){
      const x=points[i],y=points[i+1],z=points[i+2];
      const a=m[0]*x+m[4]*y+m[8]*z+m[12],b=m[1]*x+m[5]*y+m[9]*z+m[13],c=m[2]*x+m[6]*y+m[10]*z+m[14];
      const d=solid(a,b,c);
      if(d>Math.max(.8,max)&&d>stock(a,b,c)+.8)max=d;
    }
    return max;
  }
  return {place,bottom,solid,additions,overlap};
})();
if(typeof module!=='undefined')module.exports=DesignFit;
