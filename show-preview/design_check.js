const DesignCheck=(()=>{
  const GOOD=.3, WARN=.6;
  const G=typeof module==='undefined'?DesignGeom:require('./design_geom');
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function holes(m){
    return m.loops.filter(l=>l.size[0]>1&&l.size[0]<4&&l.size[1]<4&&
      Math.abs(l.center[0]-m.origin[0])<4).sort((a,b)=>a.center[1]-b.center[1]);
  }
  function transform(p,scale,shift){
    const q=p.map((x,i)=>x*scale[i%3]+shift[i%3]);
    if(scale[0]*scale[1]<0)for(let i=0;i<q.length;i+=9)
      for(let j=i+3;j<i+6;j++) [q[j],q[j+3]]=[q[j+3],q[j]];
    return q;
  }
  const mirror=(p,x)=>transform(p,[-1,1,1],[2*x,0,0]);
  function prism(points,z,t){
    const out=[],n=points.length;
    for(let i=0;i<n;i++){
      const a=points[i],b=points[(i+1)%n];
      out.push(...a,z,...b,z,...b,t,...a,z,...b,t,...a,t);
      if(i&&i<n-1)out.push(...points[0],z,...b,z,...a,z,...points[0],t,...a,t,...b,t);
    }
    return out;
  }
  function profile(w){
    const lip=w.points.filter(a=>a[1]===w.max[1]).map(a=>a[0]);
    const shoulder=Math.max(...w.points.filter(a=>a[0]===w.max[0]).map(a=>a[1]));
    return {lip,shoulder};
  }
  function template(m,inset=0){
    const w=m.win,z=m.z+inset,top=m.top-inset;
    const [x,y]=w.min.map(n=>n+inset),[u,v]=w.max.map(n=>n-inset);
    const profileData=profile(w),shoulder=profileData.shoulder-inset;
    const lip=profileData.lip.map(n=>n+Math.sign(w.center[0]-n)*inset);
    // 가운데 턱까지 한 덩어리로 만들기 위해 가운데에서 삼각형을 펼친다.
    const ring=[[x,y],[u,y],[u,shoulder],[Math.max(...lip),shoulder],[Math.max(...lip),v],
      [Math.min(...lip),v],[Math.min(...lip),shoulder],[x,shoulder]];
    const out=[];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],c=w.center.slice(0,2);
      out.push(...c,z,...b,z,...a,z,...c,top,...a,top,...b,top,
        ...a,z,...b,z,...b,top,...a,z,...b,top,...a,top);
    }
    for(const h of holes(m))out.push(...prism(Array.from({length:64},(_,i)=>{
      const a=i*Math.PI/32,r=h.size[0]/2-inset;
      return [h.center[0]+r*Math.cos(a),h.center[1]+r*Math.sin(a)];
    }),z,top));
    return new Float32Array(out);
  }
  function sizeWarning(base,p){
    const b=G.bounds(base).size,size=G.bounds(p).size,r=size.map((x,i)=>x/b[i]);
    const score=f=>r.reduce((s,x)=>s+Math.abs(Math.log(x*f)),0);
    const f=[1,25.4,1/25.4,10,.1,1000,.001].sort((a,b)=>score(a)-score(b))[0];
    if(score(f)<.6&&f!==1){
      const n=Math.max(f,1/f);
      return '⚠️ 단위가 '+(n===25.4?'inch':n===10?'cm':'m')+' 같아요('+n+'배). 지금 '+(f>1?'작아요':'커요');
    }
    const longest=Math.max(...size);
    if(longest<1||longest>1000)return "⚠️ 가장 긴 변이 1 mm 미만이거나 1000 mm를 넘어요. 내보내기 단위가 mm인지 확인해 주세요.";
    if(r.some(x=>x<.5||x>2))return '⚠️ 너무 크거나 작아요';
    const longer=size[1]-b[1];      // 옆으로 넓은 것은 괜찮다. 길이가 다르면 로봇 키가 달라진다
    if(Math.abs(r[1]-1)>.05)return '⚠️ 다리가 원래보다 '+Math.abs(longer).toFixed(1)+' mm '+(longer>0?'길어요':'짧아요');
    return Math.abs(r[2]-1)>.05?'⚠️ 다리 높이가 달라요':'크기 좋아요 ✅';
  }
  function pieces(p,split=false){
    if(p.checkPieces)return p.checkPieces();
    if(p.connectedShells)return {count:1};
    const seen=new Map(),parent=Int32Array.from({length:p.length/9},(_,i)=>i);
    function root(i){
      while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}
      return i;
    }
    for(let i=0;i<p.length;i+=3){
      const k=[0,1,2].map(j=>Math.round(p[i+j]*1000)).join(),t=Math.floor(i/9);
      if(seen.has(k))parent[root(t)]=root(seen.get(k));else seen.set(k,t);
    }
    const groups=new Map();
    for(let i=0;i<p.length;i+=9){
      const k=root(i/9);
      if(!groups.has(k))groups.set(k,[]);
      const a=groups.get(k);
      for(let j=0;j<9;j++)a.push(p[i+j]);
    }
    if(split)return Array.from(groups.values(),a=>new Float32Array(a));
    let small;
    for(const a of groups.values()){
      const b=G.bounds(a);
      if(!small||Math.hypot(...b.size)<Math.hypot(...small.size))small=b;
    }
    return {count:groups.size,small};
  }
  // Sum only material left after removing all earlier solids.
  function material(p){
    const parts=p.solids;
    if(!parts||parts.length<2)return [p];
    const boxes=parts.map(a=>G.bounds(a)),out=[];
    const deadline=performance.now()+60;
    try{
      for(let i=0;i<parts.length;i++){
        let mesh=parts[i];
        const a=boxes[i];
        for(let j=0;j<i&&mesh.length;j++){
          const b=boxes[j];
          if(a.min.some((v,k)=>v>=b.max[k]||a.max[k]<=b.min[k]))continue;
          if(mesh.length+parts[j].length>3500*9||performance.now()>deadline)return null;
          const csg=typeof module==='undefined'?DesignCSG:require('./design_csg');
          mesh=csg.subtract(mesh,parts[j]);
          if(performance.now()>deadline)return null;
        }
        out.push(mesh);
      }
      return out;
    }catch{return null;}
  }
  function stats(p){
    const solids=material(p);
    const {size,min}=G.bounds(p),moment=[0,0,0];
    let sum=0,area=0,down=0;
    for(const mesh of solids||p.solids||[p]){
      const start=sum,prior=moment.slice();
      for(let i=0;i<mesh.length;i+=9){
        const [x,y,z,a,b,c,l,m,n]=mesh.subarray(i,i+9);
        const v=x*(b*n-c*m)+y*(c*l-a*n)+z*(a*m-b*l);
        sum+=v;
        moment[0]+=v*(x+a+l);moment[1]+=v*(y+b+m);moment[2]+=v*(z+c+n);
      }
      if(sum<start){ // 뒤집힌 STL도 다른 부품의 무게를 빼지 않도록 한다
        sum=2*start-sum;
        for(let k=0;k<3;k++)moment[k]=2*prior[k]-moment[k];
      }
    }
    for(let i=0;i<p.length;i+=9){
      const [x,y,z,a,b,c,l,m,n]=p.subarray(i,i+9);
      const nz=(a-x)*(m-y)-(b-y)*(l-x);
      const s=Math.hypot((b-y)*(n-z)-(c-z)*(m-y),(c-z)*(l-x)-(a-x)*(n-z),nz);
      area+=s;
      // 바닥판에 그대로 닿는 면(가장 낮은 면)은 서포트가 필요 없어요.
      const onBed=Math.max(z,c,n)<=min[2]+.02;
      if(!onBed&&-nz>s*Math.SQRT1_2)down+=s;
    }
    const volume=Math.abs(sum/6);
    return {approximate:!solids,size,volume,weight:volume*.00124,center:moment.map(x=>sum?x/(4*sum):NaN),
      fits:[1,2,4].some(n=>n*(size[0]+5)<=255&&4/n*(size[1]+5)<=255),over:100*down/area,
      prints:[1,3].map(d=>{      // 겹친 도형은 한 번만 센다
        const cut=G.section(p,min[1]+d,1);
        if(solids?.length>1)cut.area=solids.reduce((s,m)=>s+G.section(m,min[1]+d,1).area,0);
        return cut;
      })};
  }

  function inspect(m,p){
    const screws=holes(m),errors=[0,0,0,0],bolt=[[0,0],[0,0]];
    const bad=p.blocked?.slice()||[false,false,false],w=m.win;
    const {lip,shoulder}=profile(w);
    const half=(Math.max(...lip)-Math.min(...lip))/2,step=w.max[1]-shoulder;
    // 0.4 mm 간격에 더해 얇은 막의 위아래도 자른다.
    const cuts=new Set([m.z+.01,m.top-.01]);
    for(let z=m.z+.2;z<m.top;z+=.4)cuts.add(z);
    for(let i=0;i<p.length;i+=9){
      const z=p[i+2];
      if(z>m.z&&z<m.top&&z===p[i+5]&&z===p[i+8]&&cuts.size<80){
        cuts.add(z-.0001);cuts.add(z+.0001);
      }
    }
    for(const z of cuts){
      const {loops,edges}=G.section(p,z),l=G.opening(loops);
      if(!l)bad[0]=true;
      else for(let j=0;j<4;j++){
        const k=j<2?'min':'max';
        errors[j]=Math.max(errors[j],Math.abs(w[k][j%2]-l[k][j%2]));
      }
      screws.forEach((s,i)=>{
        const h=loops.find(a=>a.size[0]<5&&a.size[1]<5&&distance(s.center,a.center)<2);
        if(!h){bad[i+1]=true;return;}
        bolt[i][0]=Math.max(bolt[i][0],distance(s.center,h.center));
        bolt[i][1]=Math.max(bolt[i][1],...h.size.slice(0,2).map(d=>Math.abs(s.size[0]-d)));
        if(h.points.some(a=>distance(a,h.center)<Math.min(...h.size.slice(0,2))/2-.1))bad[i+1]=true;
      });
      if(l&&edges.some(([a,b])=>[a,b,[(a[0]+b[0])/2,(a[1]+b[1])/2]].some(([x,y])=>
        x>l.min[0]+.02&&x<l.max[0]-.02&&y>l.min[1]+.02&&
        y<l.max[1]-(Math.abs(x-l.center[0])<half-.02 ? .02 : step+.02))))bad[0]=true;
    }
    return [errors,...bolt].map((values,i)=>{
      const max=Math.max(...values);
      return {values,blocked:bad[i],signal:bad[i]||max>WARN+1e-5?'❌':max>GOOD+1e-5?'⚠️':'✅'};
    });
  }
  function servoParts(m,plate){
    const [a,b]=holes(m);
    const [x,y]=a.center.map((v,i)=>(v+b.center[i])/2);
    // makeServo local +X follows the cable notch (+Y), +Z points out (-Z).
    const z=m.z+6-2.5/2;
    const parts=[
      {center:[x,y,z-.525],size:[12.2,22.8,25.95]},      // 뒤쪽 끝은 뒷부품이 앉는 높이(17.2)까지
      {center:[x,y,m.z-1.25],size:[12.2,32.5,2.5]},
      {center:[x,y+5.4,z-14.65],size:[8.8,8.8,2.3],round:true},
      {center:[x,y+5.4,z-18],size:[4.4,4.4,4.4],round:true},
      {center:[x,y+14.4,z+9.5],size:[4,6,1.6],cable:true},
      ...[a,b].map(h=>({center:[...h.center.slice(0,2),m.z-1.25],size:[2.1,2.1,2.7],round:true,screw:true}))
    ];
    // LEGV.h.EG: L local X,Y,Z -> Y,-X,Z.
    // 나사 기둥(윗면 17.2) 위에 가장자리를 맞춰 앉힌다. 서보 축에 맞추면 0.45 뜨고 옆으로 0.2 비켜 보였다 (2026-12-25)
    const bounds=G.bounds(plate),boss=G.bounds(plate,bounds.max[2]-.01).center;
    const mesh=plate.map((v,i)=>i%3===0?x-.07+boss[1]-plate[i+1]:
      i%3===1?y+5.2+plate[i-1]-boss[0]:m.z+17.2+v-bounds.min[2]);
    return [...parts,{...G.bounds(mesh),mesh,back:true}];
  }
  // Clip each candidate triangle against the six box planes.
  function intersectsBox(mesh,lo,hi){
    triangles:for(let i=0;i<mesh.length;i+=9){
      for(let k=0;k<3;k++){
        const j=i+k;
        if(Math.max(mesh[j],mesh[j+3],mesh[j+6])<lo[k]||
           Math.min(mesh[j],mesh[j+3],mesh[j+6])>hi[k])continue triangles;
      }
      let poly=[0,3,6].map(j=>mesh.subarray(i+j,i+j+3));
      for(let k=0;k<3;k++)for(const sign of [1,-1]){
        const limit=sign>0?lo[k]:hi[k],out=[];
        let a=poly[poly.length-1];
        for(const b of poly){
          const inside=sign*(b[k]-limit)>=0;
          if(inside!==(sign*(a[k]-limit)>=0)){
            const t=(limit-a[k])/(b[k]-a[k]);
            out.push([0,1,2].map(d=>a[d]+t*(b[d]-a[d])));
          }
          if(inside)out.push(b);
          a=b;
        }
        if(!out.length)continue triangles;
        poly=out;
      }
      return true;
    }
    return false;
  }
  function servoHits(parts,assembly){
    const hits=[];
    for(const {o,mesh} of parts){
      if(!o||o.hole||o.hidden||!mesh.length)continue;
      const b=G.bounds(mesh);
      for(const {center,size,back,screw,cable} of assembly){
        if(screw)continue;
        // Sweep the servo from below and the rear plate from above. The cable bends into its notch, so it only needs its own space.
        const lo=center.map((v,i)=>i===2&&!back&&!cable?b.min[i]:Math.max(b.min[i],v-size[i]/2));
        const hi=center.map((v,i)=>i===2&&back?b.max[i]:Math.min(b.max[i],v+size[i]/2));
        if(hi.every((v,i)=>v>lo[i]+1e-5)&&intersectsBox(mesh,lo,hi))
          hits.push({id:o.id,back,center:hi.map((v,i)=>(v+lo[i])/2),size:hi.map((v,i)=>v-lo[i])});
      }
    }
    return hits;
  }
  return {servoParts,servoHits,inspect,stats,pieces,sizeWarning,mirror,transform,template,prism,holes};
})();
if(typeof module!=='undefined')module.exports=DesignCheck;