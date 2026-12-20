const assert=require('node:assert/strict');
const T=global.THREE=require('../../three.min.js');
global.window={};
require('../design_plane.js');
const plane=window.DesignPlane,V=T.Vector3;
const near=x=>assert.ok(Math.abs(x)<1e-8,String(x));
const point=new V(2,3,4);
const box={pos:[8,9,10],size:[2,4,6],rot:[0,0,0]};
for(const normal of [new V(0,0,1),new V(1,0,0),new V(1,2,3).normalize(),new V(0,0,-1)]){
 const target={point,normal};
 near(new V(0,0,1).applyQuaternion(plane.align(normal)).distanceTo(normal));
 const [pose]=plane.attach([box],target,true);
 const e=new T.Euler(...pose.rot.map(a=>a*Math.PI/180),'ZYX');
 for(const x of [-1,1])for(const y of [-2,2]){
   near(new V(x,y,-3).applyEuler(e).add(new V(...pose.pos)).sub(point).dot(normal));
 }
 near(new V(...pose.pos).addScaledVector(normal,-3).distanceTo(point));
}
const target={point,normal:new V(1,0,0)};
const group=plane.attach([box,{...box,pos:[8,14,8]}],target);
near(group[1].pos[0]-3-point.x);
near(group[0].pos[1]-9);
near(new V(...group[0].pos).distanceTo(new V(...group[1].pos))-Math.sqrt(29));
plane.attach(group.map(p=>({...box,...p})),target).forEach((p,i)=>
 near(new V(...p.pos).distanceTo(new V(...group[i].pos))));
console.log('plane ok');
