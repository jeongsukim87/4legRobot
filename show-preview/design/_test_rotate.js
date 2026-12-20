const assert=require('node:assert/strict');
const T=require('../../three.min.js');
const {designRotate}=require('../design_editor.js');
const center=new T.Vector3(3,4,5);
const initial={pos:[5,4,5],rot:[21,-35,63]};
const axis=new T.Vector3(0,0,1);
assert.deepEqual(designRotate(T,initial,center,axis,0),initial);
const quarter=designRotate(T,initial,center,axis,90);
assert.ok(new T.Vector3(...quarter.pos).distanceTo(new T.Vector3(3,6,5))<1e-10);
// 반전까지 적용한 꼭짓점이 그룹 중심을 기준으로 함께 움직여야 한다.
function vertex(p,mirror){
 const v=new T.Vector3(1,2,3).applyEuler(new T.Euler(...p.rot.map(a=>a*Math.PI/180),'ZYX'));
 if(mirror)v.x*=-1;
 return v.add(new T.Vector3(...p.pos));
}
for(const mirror of [true,false])for(let k=0;k<3;k++){
 const n=new T.Vector3().setComponent(k,1);
 const result=designRotate(T,initial,center,n,-47,mirror);
 const expected=vertex(initial,mirror).sub(center).applyAxisAngle(n,-47*Math.PI/180).add(center);
 assert.ok(vertex(result,mirror).distanceTo(expected)<1e-9);
}
