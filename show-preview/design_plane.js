(function(root,T){
 const up=new T.Vector3(0,0,1),rad=Math.PI/180;
 function align(normal){
   return new T.Quaternion().setFromUnitVectors(up,normal.clone().normalize());
 }
 // DesignShapes mirrors world X after rotation. Conjugate by that reflection.
 function reflected(q,mirror){
   if(mirror){q.y=-q.y;q.z=-q.z;}
   return q;
 }
 function attach(items,{point,normal},center=false){
   if(!items.length)return [];
   const n=normal.clone().normalize();
   const rotations=items.map(o=>reflected(new T.Quaternion().setFromEuler(
     new T.Euler(...o.rot.map(a=>a*rad),'ZYX')),o.mirror));
   const pivot=new T.Vector3();
   for(const o of items)pivot.add(new T.Vector3(...o.pos));
   pivot.divideScalar(items.length);
   // Rotate the whole selection from the first member's current up direction.
   const delta=new T.Quaternion().setFromUnitVectors(up.clone().applyQuaternion(rotations[0]),n);
   const anchor=center?point.clone():pivot.clone().addScaledVector(n,point.clone().sub(pivot).dot(n));
   let bottom=Infinity;
   const poses=items.map((o,i)=>{
     const offset=new T.Vector3(...o.pos).sub(pivot).applyQuaternion(delta);
     const q=rotations[i].premultiply(delta);
     const local=n.clone().applyQuaternion(q.clone().invert());
     const reach=o.size.reduce((s,v,k)=>s+Math.abs(local.getComponent(k)*v)/2,0);
     bottom=Math.min(bottom,offset.dot(n)-reach);
     const angles=new T.Euler().setFromQuaternion(reflected(q.normalize(),o.mirror),'ZYX');
     return {offset,rot:[angles.x,angles.y,angles.z].map(a=>a/rad)};
   });
   anchor.addScaledVector(n,-bottom);
   return poses.map(({offset,rot})=>({pos:offset.add(anchor).toArray(),rot}));
 }
 root.DesignPlane={align,attach};
})(typeof window==='undefined'?globalThis:window,THREE);
