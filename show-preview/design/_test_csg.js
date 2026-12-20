const assert=require('node:assert/strict');
const G=require('../design_geom'),D=require('../design_gen'),Doc=require('../design_doc');
const S=require('../design_shapes'),CSG=require('../design_csg');
const shape=(size,pos=[0,0,0],type='box')=>S.shells(Doc.object(type,pos,size))[0];
const box=shape([10,10,10]);
function check(tool,expected){
 const mesh=CSG.subtract(box,tool),edges=new Map();
 for(let i=0;i<mesh.length;i+=9){
   const v=[0,3,6].map(j=>mesh.slice(i+j,i+j+3).join());
   for(let j=0;j<3;j++){
     const a=v[j],b=v[(j+1)%3],key=[a,b].sort().join('|');
     edges.set(key,(edges.get(key)||'')+(a<b?'+':'-'));
   }
 }
 for(const count of edges.values())assert.ok(count==='+-'||count==='-+');
 assert.ok(Math.abs(G.volume(mesh)-expected)<.0001,G.volume(mesh)+' vs '+expected);
}
check(shape([4,4,4]),936);
const cyl=shape([4,4,20],[0,0,0],'cyl');
check(cyl,1000-G.volume(cyl)/2);
check(shape([4,4,4],[20,0,0]),1000);
check(shape([20,20,20]),0);
const base=G.read(Uint8Array.from(require('fs').readFileSync(__dirname+'/base_lowerleg.stl')).buffer);
const gen=D.create(base),m=G.mount(base),d=Doc.create(gen);
const original=CSG.subtract;
CSG.subtract=()=>assert.fail('unexpected CSG');
const before=S.build(d,gen,m).mesh;
CSG.subtract=original;
const p=d.objects[0].pos;
const hole=Doc.object('cyl',p.slice(),[2,2,30]);
hole.hole=true;d.objects.push(hole);
assert.ok(G.volume(S.build(d,gen,m).mesh)<G.volume(before));
hole.group='local';
assert.equal(G.volume(S.build(d,gen,m).mesh),G.volume(before));
d.objects[0].group='local';
assert.ok(G.volume(S.build(d,gen,m).mesh)<G.volume(before));
delete d.objects[0].group;
delete hole.group;
const largeHole=Doc.fromMesh(box);
largeHole.hole=true;
largeHole.pos=[200,200,200];
largeHole.params.vertices=Array(2501).fill(largeHole.params.vertices).flat();
assert.throws(()=>S.build({...d,objects:[d.objects[0],largeHole]},gen,m),/복잡/);
for(let i=0;i<8;i++)d.objects.push({...hole,id:'hole'+i});
assert.throws(()=>S.build(d,gen,m),/복잡/);
d.objects.length=2;
hole.pos=[...m.win.center.slice(0,2),2];
assert.throws(()=>S.build(d,gen,m),/보호 구역/);
hole.pos=p.slice();
const solid=Doc.fromMesh(box);
solid.pos=[200,200,200];
d.objects.push(solid);
const history=Doc.history(d);
solid.group=hole.group='pair';
history.commit();
const saved=JSON.parse(JSON.stringify(d));
assert.equal(saved.objects[1].group,saved.objects[2].group);
assert.equal(saved.objects[1].hole,true);
history.restore();
assert.equal(d.objects[1].group,undefined);
history.restore(true);
assert.equal(d.objects[2].group,'pair');
d.objects[2].params.vertices=Array.from({length:2501},()=>solid.params.vertices).flat();
assert.throws(()=>S.build(d,gen,m),/복잡/);
console.log('CSG OK');